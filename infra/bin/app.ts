#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { TemQuaseTudoStack } from '../lib/tem-quase-tudo-stack';

const app = new cdk.App();
const ctx = (k: string) => app.node.tryGetContext(k);

new TemQuaseTudoStack(app, 'TemQuaseTudoStack', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION ?? 'us-east-1',
  },
  notifyEmail: ctx('notifyEmail'),
  adminEmail: ctx('adminEmail') ?? 'admin@temquasetudo.com',
  seedDemo: ctx('seedDemo') !== 'false',
  frontend: (['s3', 'externo'].includes(ctx('frontend')) ? ctx('frontend') : 'cloudfront') as 'cloudfront' | 's3' | 'externo',
  corsOrigemExterna: ctx('corsOrigin'),
  modeloTexto: ctx('modeloTexto'),
  modeloEmbedding: ctx('modeloEmbedding'),
});
