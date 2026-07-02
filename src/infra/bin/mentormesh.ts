import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { MentorMeshStack } from './lib/mentormesh-stack';

const app = new cdk.App();

new MentorMeshStack(app, 'MentorMeshStack-dev', {
  Stage: 'dev',
  env: { region: 'us-east-1' },
});

new MentorMeshStack(app, 'MentorMeshStack-prod', {
  Stage: 'prod',
  env: { region: 'us-east-1' },
});

app.synth();
