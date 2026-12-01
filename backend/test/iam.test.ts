import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { App } from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { readConfig } from '../infra/lib/config';
import { RamenWitchBackendStack } from '../infra/lib/stack';

type Resource = { Type: string; Properties?: Record<string, any>; DeletionPolicy?: string };

function synth(context: Record<string, unknown> = {}) {
  const ctx: Record<string, unknown> = { bedrockModelId: 'amazon.example-vision-v1:0', allowedOrigins: 'https://handraisebyfifteen.github.io,http://localhost:5173', ...context };
  // Skip esbuild in unit tests; `npm run synth:offline` covers bundling.
  const app = new App({ context: { 'aws:cdk:bundling-stacks': [] } });
  const stack = new RamenWitchBackendStack(app, 'Test', { config: readConfig((k) => ctx[k]) });
  const template = Template.fromStack(stack);
  return { template, resources: template.toJSON().Resources as Record<string, Resource> };
}

/** All statements of the inline policies attached to the role whose logical ID starts with `prefix`. */
function statementsFor(resources: Record<string, Resource>, prefix: string) {
  const roleId = Object.keys(resources).find((id) => id.startsWith(`${prefix}Role`) && resources[id].Type === 'AWS::IAM::Role');
  expect(roleId, `${prefix} role`).toBeDefined();
  return Object.values(resources)
    .filter((r) => r.Type === 'AWS::IAM::Policy' && r.Properties?.Roles?.some((x: any) => x.Ref === roleId))
    .flatMap((r) => r.Properties!.PolicyDocument.Statement as any[]);
}

const actionsOf = (statements: any[]) => [...new Set(statements.flatMap((s) => [s.Action].flat()))].sort();
const json = (v: unknown) => JSON.stringify(v);

describe('IAM: each Lambda role has only the actions it needs', () => {
  it('the label reader may only invoke the configured model and write its own logs', () => {
    const { resources } = synth();
    const statements = statementsFor(resources, 'Analyze');
    expect(actionsOf(statements)).toEqual(['bedrock:InvokeModel', 'logs:CreateLogStream', 'logs:PutLogEvents']);
    const bedrock = statements.filter((s) => s.Action === 'bedrock:InvokeModel');
    expect(bedrock).toHaveLength(1);
    expect(json(bedrock[0].Resource)).toContain('::foundation-model/amazon.example-vision-v1:0');
    expect(json(bedrock[0].Resource)).not.toContain('*');
    const logs = statements.find((s) => [s.Action].flat().includes('logs:PutLogEvents'));
    expect(logs.Resource['Fn::GetAtt'][0]).toMatch(/^AnalyzeLogs/);
    expect(json(statements)).not.toMatch(/dynamodb|s3:|IngredientCatalog/i);
  });

  it('with an inference profile: the profile, plus the model only when called through that profile', () => {
    const { resources } = synth({ bedrockModelId: 'jp.example.vision-model-v1:0' });
    const bedrock = statementsFor(resources, 'Analyze').filter((s) => s.Action === 'bedrock:InvokeModel');
    expect(bedrock).toHaveLength(2);
    const [profile, model] = bedrock;
    expect(json(profile.Resource)).toContain(':inference-profile/jp.example.vision-model-v1:0');
    expect(profile.Condition).toBeUndefined();
    expect(json(model.Resource)).toContain(':bedrock:*::foundation-model/example.vision-model-v1:0');
    expect(json(model.Condition.StringLike['bedrock:InferenceProfileArn'])).toContain(':inference-profile/jp.example.vision-model-v1:0');
  });

  it('the shipped cdk.json settings (Kimi K3.1, us profile, contest limits) pass and grant only that model', () => {
    const shipped = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../infra/cdk.json'), 'utf8')).context;
    const config = readConfig((k) => shipped[k]);
    expect(config).toMatchObject({
      bedrockModelId: 'us.moonshotai.kimi-k3.1',
      bedrockRequestFields: { reasoning: { effort: 'low' } },
      // Contest-sized (owner, 2026-12-02): 10 requests per IP per 5 minutes, one label read at a time.
      wafRateLimitPer5Min: 10,
      analyzeReservedConcurrency: 1,
    });
    const { resources } = synth({ bedrockModelId: shipped.bedrockModelId, bedrockRequestFields: shipped.bedrockRequestFields });
    const bedrock = statementsFor(resources, 'Analyze').filter((s) => s.Action === 'bedrock:InvokeModel');
    expect(bedrock).toHaveLength(2);
    expect(json(bedrock[0].Resource)).toContain(':inference-profile/us.moonshotai.kimi-k3.1');
    expect(json(bedrock[1].Resource)).toContain(':bedrock:*::foundation-model/moonshotai.kimi-k3.1');
    // A us. profile stays in US Regions: no Region-less (global) model ARN.
    expect(json(bedrock[1].Resource)).not.toContain(':bedrock:::foundation-model/');
    expect(json(bedrock[1].Condition.StringLike['bedrock:InferenceProfileArn'])).toContain(':inference-profile/us.moonshotai.kimi-k3.1');
  });

  it('with a global profile, the Region-less model ARN is included too', () => {
    const { resources } = synth({ bedrockModelId: 'global.example.vision-model-v1:0' });
    const model = statementsFor(resources, 'Analyze').find((s) => s.Condition)!;
    expect(json(model.Resource)).toContain(':bedrock:::foundation-model/example.vision-model-v1:0');
  });

  it('the catalog reader may only Scan IngredientCatalog', () => {
    const { resources } = synth();
    const statements = statementsFor(resources, 'Catalog');
    expect(actionsOf(statements)).toEqual(['dynamodb:Scan', 'logs:CreateLogStream', 'logs:PutLogEvents']);
    const scan = statements.find((s) => s.Action === 'dynamodb:Scan');
    expect(scan.Resource['Fn::GetAtt'][0]).toMatch(/^IngredientCatalog/);
  });

  it('profile sync may only GetItem and PutItem on UserData', () => {
    const { resources } = synth({ enableUserSync: true });
    const statements = statementsFor(resources, 'Profiles');
    expect(actionsOf(statements)).toEqual(['dynamodb:GetItem', 'dynamodb:PutItem', 'logs:CreateLogStream', 'logs:PutLogEvents']);
    const data = statements.find((s) => [s.Action].flat().includes('dynamodb:PutItem'));
    expect(data.Resource['Fn::GetAtt'][0]).toMatch(/^UserData/);
  });

  it('no role has a managed policy, a wildcard action or a "*" resource', () => {
    for (const context of [{}, { enableUserSync: true }, { bedrockModelId: 'jp.example.vision-model-v1:0' }]) {
      const { resources } = synth(context);
      for (const role of Object.values(resources).filter((r) => r.Type === 'AWS::IAM::Role')) {
        expect(role.Properties?.ManagedPolicyArns).toBeUndefined();
        expect(role.Properties?.Policies).toBeUndefined();
      }
      for (const policy of Object.values(resources).filter((r) => r.Type === 'AWS::IAM::Policy')) {
        for (const s of policy.Properties!.PolicyDocument.Statement) {
          for (const a of [s.Action].flat()) expect(a).not.toMatch(/\*/);
          expect(s.Resource).not.toBe('*');
          expect(s.Effect).toBe('Allow');
        }
      }
    }
  });

  it('there are exactly two Lambda roles without sync and three with it', () => {
    const count = (r: Record<string, Resource>) => Object.values(r).filter((x) => x.Type === 'AWS::IAM::Role').length;
    expect(count(synth().resources)).toBe(2);
    expect(count(synth({ enableUserSync: true }).resources)).toBe(3);
  });
});

describe('stack settings that keep photos and bodies out of storage and logs', () => {
  it('creates no S3 bucket and no Bedrock logging configuration', () => {
    const types = new Set(Object.values(synth({ enableUserSync: true }).resources).map((r) => r.Type));
    expect([...types].filter((t) => /S3|Bedrock|KinesisFirehose|CloudTrail/.test(t))).toEqual([]);
  });

  it('API Gateway has no execution logging, data trace or tracing', () => {
    const { template } = synth();
    template.hasResourceProperties('AWS::ApiGateway::Stage', {
      StageName: 'v1',
      TracingEnabled: false,
      MethodSettings: Match.arrayWith([
        Match.objectLike({ DataTraceEnabled: false, LoggingLevel: 'OFF', ThrottlingRateLimit: 5, ThrottlingBurstLimit: 10 }),
      ]),
    });
    template.hasResourceProperties('AWS::ApiGateway::Stage', {
      MethodSettings: Match.arrayWith([
        Match.objectLike({ HttpMethod: 'POST', ResourcePath: '/~1labels~1analyze', ThrottlingRateLimit: 1, ThrottlingBurstLimit: 2 }),
      ]),
    });
    template.resourceCountIs('AWS::ApiGateway::Account', 0);
  });

  it('Lambda tracing is off, logs are JSON with two-week retention', () => {
    const { template } = synth();
    template.allResourcesProperties('AWS::Lambda::Function', {
      Runtime: 'nodejs22.x',
      Architectures: ['arm64'],
      TracingConfig: Match.absent(),
      LoggingConfig: Match.objectLike({ LogFormat: 'JSON' }),
    });
    template.allResourcesProperties('AWS::Logs::LogGroup', { RetentionInDays: 14 });
  });

  it('the label reader gets the model ID from the environment and nothing about tables', () => {
    const { template } = synth();
    template.hasResourceProperties('AWS::Lambda::Function', {
      Environment: { Variables: { BEDROCK_MODEL_ID: 'amazon.example-vision-v1:0', ALLOWED_ORIGINS: 'https://handraisebyfifteen.github.io,http://localhost:5173' } },
      Timeout: 120,
    });
  });

  it('bedrockRequestFields reaches the label reader as BEDROCK_REQUEST_FIELDS, only when set', () => {
    const { template } = synth({ bedrockRequestFields: { thinking: { type: 'between_tools' } } });
    template.hasResourceProperties('AWS::Lambda::Function', {
      Environment: { Variables: Match.objectLike({ BEDROCK_REQUEST_FIELDS: '{"thinking":{"type":"between_tools"}}' }) },
    });
    expect(json(synth().resources)).not.toContain('BEDROCK_REQUEST_FIELDS');
  });
});

describe('data, API and WAF', () => {
  it('DynamoDB tables are on demand with point-in-time recovery', () => {
    const { template, resources } = synth({ enableUserSync: true });
    const tables = Object.entries(resources).filter(([, r]) => r.Type === 'AWS::DynamoDB::GlobalTable');
    expect(tables.map(([id]) => id.replace(/[A-F0-9]{8}$/, '')).sort()).toEqual(['IngredientCatalog', 'UserData']);
    template.allResourcesProperties('AWS::DynamoDB::GlobalTable', {
      BillingMode: 'PAY_PER_REQUEST',
      Replicas: [Match.objectLike({ PointInTimeRecoverySpecification: { PointInTimeRecoveryEnabled: true } })],
    });
    expect(tables.find(([id]) => id.startsWith('UserData'))![1].DeletionPolicy).toBe('Retain');
    expect(tables.find(([id]) => id.startsWith('IngredientCatalog'))![1].DeletionPolicy).toBe('Delete');
  });

  it('Cognito and /v1/me exist only with enableUserSync', () => {
    synth().template.resourceCountIs('AWS::Cognito::UserPool', 0);
    const { template } = synth({ enableUserSync: true });
    template.resourceCountIs('AWS::Cognito::UserPool', 1);
    template.hasResourceProperties('AWS::Cognito::UserPoolClient', { GenerateSecret: false });
    template.resourceCountIs('AWS::ApiGateway::Authorizer', 1);
    template.hasResourceProperties('AWS::ApiGateway::Method', { HttpMethod: 'PUT', AuthorizationType: 'COGNITO_USER_POOLS' });
    template.hasResourceProperties('AWS::ApiGateway::Method', { HttpMethod: 'GET', AuthorizationType: 'COGNITO_USER_POOLS' });
  });

  it('the WAF web ACL has a per-IP rate rule and is attached to the stage', () => {
    const { template } = synth({ wafRateLimitPer5Min: 50 });
    template.hasResourceProperties('AWS::WAFv2::WebACL', {
      Scope: 'REGIONAL',
      Rules: [
        Match.objectLike({
          Statement: { RateBasedStatement: { Limit: 50, AggregateKeyType: 'IP', EvaluationWindowSec: 300 } },
          Action: { Block: Match.objectLike({ CustomResponse: Match.objectLike({ ResponseCode: 429 }) }) },
        }),
      ],
      VisibilityConfig: Match.objectLike({ SampledRequestsEnabled: false }),
    });
    template.resourceCountIs('AWS::WAFv2::WebACLAssociation', 1);
  });

  it('outputs exactly what the deploy guide lists', () => {
    expect(Object.keys(synth().template.toJSON().Outputs).sort()).toEqual(['AnalyzeEndpoint', 'BedrockModelId', 'CatalogTableName', 'LabelApiUrl']);
    expect(Object.keys(synth({ enableUserSync: true }).template.toJSON().Outputs).sort()).toEqual([
      'AnalyzeEndpoint', 'BedrockModelId', 'CatalogTableName', 'LabelApiUrl', 'UserDataTableName', 'UserPoolClientId', 'UserPoolId',
    ]);
  });

  it('CORS preflight allows only the configured origins', () => {
    const { resources } = synth();
    const options = Object.values(resources).filter((r) => r.Type === 'AWS::ApiGateway::Method' && r.Properties?.HttpMethod === 'OPTIONS');
    expect(options.length).toBeGreaterThan(0);
    const text = json(options);
    expect(text).toContain('https://handraisebyfifteen.github.io');
    expect(text).toContain('http://localhost:5173');
    expect(text).not.toContain("'*'");
  });
});

describe('deploy settings are checked at synth time', () => {
  const get = (ctx: Record<string, unknown>) => (k: string) => ({ bedrockModelId: 'amazon.example-v1:0', allowedOrigins: 'https://example.github.io', ...ctx })[k];
  it('a model ID is required and must not be an ARN', () => {
    expect(() => readConfig(get({ bedrockModelId: '' }))).toThrow(/Set the Bedrock model first/);
    expect(() => readConfig(get({ bedrockModelId: 'arn:aws:bedrock:ap-northeast-1::foundation-model/x.y' }))).toThrow(/ARNs are not supported/);
  });
  it('origins must be exact', () => {
    for (const bad of ['*', 'https://example.github.io/Ramen-Witch-/', 'http://example.com', 'example.com', '']) {
      expect(() => readConfig(get({ allowedOrigins: bad })), bad).toThrow();
    }
  });
  it('numbers must be in range', () => {
    expect(() => readConfig(get({ wafRateLimitPer5Min: 5 }))).toThrow(/wafRateLimitPer5Min/);
    expect(() => readConfig(get({ throttleRateLimit: 'fast' }))).toThrow(/throttleRateLimit/);
    expect(() => readConfig(get({ enableUserSync: 'yes' }))).toThrow(/enableUserSync/);
  });
  it('defaults: 5 rps / burst 10 for the API, 1 / 2 for label reads, sync off, no extra model fields', () => {
    expect(readConfig(get({}))).toMatchObject({
      throttleRateLimit: 5, throttleBurstLimit: 10, analyzeRateLimit: 1, analyzeBurstLimit: 2, enableUserSync: false, analyzeReservedConcurrency: 0,
      bedrockRequestFields: undefined,
    });
  });
  it('model-specific fields are checked', () => {
    expect(() => readConfig(get({ bedrockRequestFields: '{"temperature":0}' }))).toThrow(/may only set thinking, output_config, reasoning/);
    expect(() => readConfig(get({ bedrockRequestFields: 'between_tools' }))).toThrow(/JSON object/);
    expect(readConfig(get({ bedrockRequestFields: '{"thinking":{"type":"between_tools"}}' })).bedrockRequestFields).toEqual({ thinking: { type: 'between_tools' } });
  });
  it('API Gateway waits 29 s for a label read, just under the 30 s the app waits', () => {
    const post = Object.values(synth().resources).find((r) => r.Type === 'AWS::ApiGateway::Method' && r.Properties?.HttpMethod === 'POST')!;
    expect(post.Properties!.Integration.TimeoutInMillis).toBe(29_000);
  });
});
