import { App } from 'aws-cdk-lib';
import { readConfig } from '../lib/config';
import { RamenWitchBackendStack } from '../lib/stack';

const app = new App();
const config = readConfig((key) => app.node.tryGetContext(key));

// Environment-agnostic: the account and Region come from `aws configure` at deploy time,
// so `cdk synth` works with no AWS credentials.
new RamenWitchBackendStack(app, 'RamenWitchBackend', {
  config,
  description: 'Ramen Witch optional backend: Bedrock label reading, generic ingredient catalog, optional Cognito sync',
});
