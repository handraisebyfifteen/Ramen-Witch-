import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { Aws, CfnOutput, Duration, RemovalPolicy, Stack, Tags, type StackProps } from 'aws-cdk-lib';
import * as apigw from 'aws-cdk-lib/aws-apigateway';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { NodejsFunction, OutputFormat, type NodejsFunctionProps } from 'aws-cdk-lib/aws-lambda-nodejs';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as wafv2 from 'aws-cdk-lib/aws-wafv2';
import type { Construct } from 'constructs';
import { parseModelId, type BackendConfig } from './config';

const BACKEND_ROOT = fileURLToPath(new URL('../..', import.meta.url));

/**
 * IAM statements that allow Converse on exactly the configured model.
 * - Foundation model ID: that model in this Region.
 * - Inference profile ID: the profile, plus the underlying model in any Region the profile routes to,
 *   but only when the call comes through this profile (bedrock:InferenceProfileArn).
 * Converse is authorized by bedrock:InvokeModel.
 */
export function bedrockInvokeStatements(modelId: string): iam.PolicyStatement[] {
  const { profilePrefix, foundationModelId } = parseModelId(modelId);
  if (profilePrefix === null) {
    return [
      new iam.PolicyStatement({
        sid: 'InvokeConfiguredModel',
        actions: ['bedrock:InvokeModel'],
        resources: [`arn:${Aws.PARTITION}:bedrock:${Aws.REGION}::foundation-model/${foundationModelId}`],
      }),
    ];
  }
  const profileArn = `arn:${Aws.PARTITION}:bedrock:${Aws.REGION}:${Aws.ACCOUNT_ID}:inference-profile/${modelId}`;
  const modelArns = [`arn:${Aws.PARTITION}:bedrock:*::foundation-model/${foundationModelId}`];
  // Global profiles name the model without a Region.
  if (profilePrefix === 'global') modelArns.push(`arn:${Aws.PARTITION}:bedrock:::foundation-model/${foundationModelId}`);
  return [
    new iam.PolicyStatement({ sid: 'InvokeConfiguredProfile', actions: ['bedrock:InvokeModel'], resources: [profileArn] }),
    new iam.PolicyStatement({
      sid: 'InvokeModelThroughProfile',
      actions: ['bedrock:InvokeModel'],
      resources: modelArns,
      conditions: { StringLike: { 'bedrock:InferenceProfileArn': profileArn } },
    }),
  ];
}

export interface BackendStackProps extends StackProps {
  config: BackendConfig;
}

export class RamenWitchBackendStack extends Stack {
  constructor(scope: Construct, id: string, props: BackendStackProps) {
    super(scope, id, props);
    const { config } = props;
    const primaryOrigin = config.allowedOrigins[0];
    Tags.of(this).add('app', 'ramen-witch');

    // ── Data ────────────────────────────────────────────────────────────────
    // Generic, owner-curated ingredient knowledge. Re-creatable from backend/seed, so it is deleted with the stack.
    const catalogTable = new dynamodb.TableV2(this, 'IngredientCatalog', {
      partitionKey: { name: 'canonicalId', type: dynamodb.AttributeType.STRING },
      billing: dynamodb.Billing.onDemand(),
      pointInTimeRecoverySpecification: { pointInTimeRecoveryEnabled: true },
      encryption: dynamodb.TableEncryptionV2.dynamoOwnedKey(),
      removalPolicy: RemovalPolicy.DESTROY,
    });

    // ── Lambda functions: one role each, nothing shared ────────────────────
    const common = {
      runtime: lambda.Runtime.NODEJS_22_X,
      architecture: lambda.Architecture.ARM_64,
      // esbuild runs from here (backend/node_modules); it still reads ../schema, which the handlers import.
      projectRoot: BACKEND_ROOT,
      depsLockFilePath: join(BACKEND_ROOT, 'package-lock.json'),
      handler: 'handler',
      // Bundle the pinned AWS SDK instead of the runtime's copy, so outputConfig (Structured Outputs) is known.
      bundling: { externalModules: [], minify: true, sourceMap: false, target: 'node22', format: OutputFormat.CJS },
      loggingFormat: lambda.LoggingFormat.JSON,
      applicationLogLevelV2: lambda.ApplicationLogLevel.INFO,
      systemLogLevelV2: lambda.SystemLogLevel.WARN,
      tracing: lambda.Tracing.DISABLED,
    };

    const fn = (name: string, entry: string, extra: Partial<NodejsFunctionProps>) => {
      const logGroup = new logs.LogGroup(this, `${name}Logs`, {
        retention: logs.RetentionDays.TWO_WEEKS,
        removalPolicy: RemovalPolicy.DESTROY,
      });
      const role = new iam.Role(this, `${name}Role`, {
        assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
        description: `Ramen Witch ${name}: its own log group and the grants added below, nothing else`,
      });
      logGroup.grantWrite(role);
      const f = new NodejsFunction(this, `${name}Function`, {
        ...common,
        ...extra,
        entry: join(BACKEND_ROOT, entry),
        role,
        logGroup,
      });
      return { f, role };
    };

    const allowedOrigins = config.allowedOrigins.join(',');

    // Label reader: Bedrock only. No DynamoDB, S3 or file access is granted, so a label cannot reach shared data.
    const analyze = fn('Analyze', 'src/analyze/handler.ts', {
      memorySize: 512,
      // Structured Outputs can spend ~90 s compiling a new schema; API Gateway answers the browser after 29 s.
      timeout: Duration.seconds(120),
      reservedConcurrentExecutions: config.analyzeReservedConcurrency > 0 ? config.analyzeReservedConcurrency : undefined,
      environment: {
        BEDROCK_MODEL_ID: config.bedrockModelId,
        ALLOWED_ORIGINS: allowedOrigins,
        ...(config.bedrockRequestFields ? { BEDROCK_REQUEST_FIELDS: JSON.stringify(config.bedrockRequestFields) } : {}),
      },
    });
    for (const statement of bedrockInvokeStatements(config.bedrockModelId)) analyze.role.addToPolicy(statement);

    // Catalog reader: Scan on IngredientCatalog only.
    const catalog = fn('Catalog', 'src/catalog/handler.ts', {
      memorySize: 256,
      timeout: Duration.seconds(10),
      environment: { CATALOG_TABLE_NAME: catalogTable.tableName, ALLOWED_ORIGINS: allowedOrigins },
    });
    catalog.role.addToPolicy(new iam.PolicyStatement({ sid: 'ReadCatalog', actions: ['dynamodb:Scan'], resources: [catalogTable.tableArn] }));

    // ── API: REST API (WAF cannot attach to HTTP APIs; see docs/deploy-aws.md) ──
    const api = new apigw.RestApi(this, 'Api', {
      restApiName: 'ramen-witch-backend',
      description: 'Ramen Witch: Bedrock label reading, ingredient catalog, optional sync',
      endpointConfiguration: { types: [apigw.EndpointType.REGIONAL] },
      cloudWatchRole: false,
      deployOptions: {
        stageName: 'v1',
        throttlingRateLimit: config.throttleRateLimit,
        throttlingBurstLimit: config.throttleBurstLimit,
        methodOptions: {
          '/labels/analyze/POST': { throttlingRateLimit: config.analyzeRateLimit, throttlingBurstLimit: config.analyzeBurstLimit },
        },
        // No execution logs or data traces: they could hold request bodies.
        loggingLevel: apigw.MethodLoggingLevel.OFF,
        dataTraceEnabled: false,
        metricsEnabled: false,
        tracingEnabled: false,
      },
      defaultCorsPreflightOptions: {
        allowOrigins: config.allowedOrigins,
        allowMethods: ['GET', 'POST', 'PUT', 'OPTIONS'],
        allowHeaders: ['Content-Type', 'Authorization'],
        maxAge: Duration.minutes(10),
      },
    });

    // Errors API Gateway answers itself get the same { error, requestId } body as the Lambda errors.
    // statusCode undefined keeps API Gateway's own code (the DEFAULT_ types cover many codes).
    const gatewayError = (id: string, type: apigw.ResponseType, statusCode: string | undefined, error: string) =>
      api.addGatewayResponse(id, {
        type,
        statusCode,
        responseHeaders: { 'Access-Control-Allow-Origin': `'${primaryOrigin}'`, Vary: "'Origin'" },
        templates: { 'application/json': `{"error":"${error}","requestId":"$context.requestId"}` },
      });
    gatewayError('Throttled', apigw.ResponseType.THROTTLED, '429', 'rate_limited');
    gatewayError('TooLarge', apigw.ResponseType.REQUEST_TOO_LARGE, '413', 'image_too_large');
    gatewayError('Timeout', apigw.ResponseType.INTEGRATION_TIMEOUT, '504', 'manual_fallback');
    gatewayError('Unauthorized', apigw.ResponseType.UNAUTHORIZED, '401', 'unauthorized');
    gatewayError('Default4xx', apigw.ResponseType.DEFAULT_4XX, undefined, 'invalid_request');
    gatewayError('Default5xx', apigw.ResponseType.DEFAULT_5XX, undefined, 'internal_error');

    api.root
      .addResource('labels')
      .addResource('analyze')
      .addMethod('POST', new apigw.LambdaIntegration(analyze.f, { timeout: Duration.seconds(29) }));
    api.root.addResource('catalog').addMethod('GET', new apigw.LambdaIntegration(catalog.f));

    // ── Optional sync for signed-in users ──────────────────────────────────
    if (config.enableUserSync) {
      // Owners' own data: kept if the stack is deleted (delete by hand; see docs/deploy-aws.md).
      const userTable = new dynamodb.TableV2(this, 'UserData', {
        partitionKey: { name: 'sub', type: dynamodb.AttributeType.STRING },
        billing: dynamodb.Billing.onDemand(),
        pointInTimeRecoverySpecification: { pointInTimeRecoveryEnabled: true },
        encryption: dynamodb.TableEncryptionV2.dynamoOwnedKey(),
        removalPolicy: RemovalPolicy.RETAIN,
      });
      const userPool = new cognito.UserPool(this, 'UserPool', {
        selfSignUpEnabled: true,
        signInAliases: { email: true },
        autoVerify: { email: true },
        passwordPolicy: { minLength: 12, requireSymbols: false },
        accountRecovery: cognito.AccountRecovery.EMAIL_ONLY,
        removalPolicy: RemovalPolicy.RETAIN,
      });
      const client = userPool.addClient('WebClient', {
        generateSecret: false,
        authFlows: { userSrp: true },
        preventUserExistenceErrors: true,
      });

      const profiles = fn('Profiles', 'src/profiles/handler.ts', {
        memorySize: 256,
        timeout: Duration.seconds(10),
        environment: { USER_DATA_TABLE_NAME: userTable.tableName, ALLOWED_ORIGINS: allowedOrigins },
      });
      profiles.role.addToPolicy(
        new iam.PolicyStatement({ sid: 'OwnProfiles', actions: ['dynamodb:GetItem', 'dynamodb:PutItem'], resources: [userTable.tableArn] }),
      );

      const authorizer = new apigw.CognitoUserPoolsAuthorizer(this, 'UserPoolAuthorizer', { cognitoUserPools: [userPool] });
      const me = api.root.addResource('me').addResource('profiles');
      const integration = new apigw.LambdaIntegration(profiles.f);
      for (const method of ['GET', 'PUT']) {
        me.addMethod(method, integration, { authorizer, authorizationType: apigw.AuthorizationType.COGNITO });
      }

      new CfnOutput(this, 'UserPoolId', { value: userPool.userPoolId });
      new CfnOutput(this, 'UserPoolClientId', { value: client.userPoolClientId });
      new CfnOutput(this, 'UserDataTableName', { value: userTable.tableName });
    }

    // ── WAF: per-IP rate limit on the API stage ────────────────────────────
    const webAcl = new wafv2.CfnWebACL(this, 'WebAcl', {
      scope: 'REGIONAL',
      defaultAction: { allow: {} },
      // Sampled requests would store client IPs and headers; metrics are enough.
      visibilityConfig: { cloudWatchMetricsEnabled: true, metricName: 'RamenWitchApi', sampledRequestsEnabled: false },
      customResponseBodies: {
        rateLimited: { contentType: 'APPLICATION_JSON', content: '{"error":"rate_limited","requestId":"waf"}' },
      },
      rules: [
        {
          name: 'RateLimitPerIp',
          priority: 0,
          statement: { rateBasedStatement: { limit: config.wafRateLimitPer5Min, aggregateKeyType: 'IP', evaluationWindowSec: 300 } },
          action: {
            block: {
              customResponse: {
                responseCode: 429,
                customResponseBodyKey: 'rateLimited',
                responseHeaders: [{ name: 'Access-Control-Allow-Origin', value: primaryOrigin }],
              },
            },
          },
          visibilityConfig: { cloudWatchMetricsEnabled: true, metricName: 'RateLimitPerIp', sampledRequestsEnabled: false },
        },
      ],
    });
    new wafv2.CfnWebACLAssociation(this, 'WebAclAssociation', {
      resourceArn: api.deploymentStage.stageArn,
      webAclArn: webAcl.attrArn,
    });

    // ── Outputs ────────────────────────────────────────────────────────────
    // CDK's own "Endpoint" output ends in /v1/, which is not what the app wants; LabelApiUrl replaces it.
    api.node.tryRemoveChild('Endpoint');
    const base = `https://${api.restApiId}.execute-api.${Aws.REGION}.${Aws.URL_SUFFIX}`;
    new CfnOutput(this, 'LabelApiUrl', { value: base, description: 'Put this in VITE_LABEL_API_URL (no trailing slash).' });
    new CfnOutput(this, 'AnalyzeEndpoint', { value: `${base}/v1/labels/analyze` });
    new CfnOutput(this, 'CatalogTableName', { value: catalogTable.tableName, description: 'npm run seed writes here.' });
    new CfnOutput(this, 'BedrockModelId', { value: config.bedrockModelId });
  }
}
