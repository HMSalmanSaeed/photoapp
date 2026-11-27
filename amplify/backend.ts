import { defineBackend } from '@aws-amplify/backend';
import { Stack } from 'aws-cdk-lib';
import {
  AuthorizationType,
  CognitoUserPoolsAuthorizer,
  Cors,
  LambdaIntegration,
  RestApi,
} from 'aws-cdk-lib/aws-apigateway';
import { Alarm, ComparisonOperator, Dashboard, GraphWidget } from 'aws-cdk-lib/aws-cloudwatch';
import { auth } from './auth/resource';
import { postConfirmation } from './auth/post-confirmation/resource';
import { data } from './data/resource';
import { storage } from './storage/resource';
import { restApiFunction } from './functions/rest-api/resource';

const backend = defineBackend({ auth, data, storage, postConfirmation, restApiFunction });

// ---------- REST API (API Gateway + Lambda) ----------
const apiStack = backend.createStack('rest-api-stack');

const api = new RestApi(apiStack, 'PhotoRestApi', {
  restApiName: 'photoRestApi',
  deploy: true,
  deployOptions: { stageName: 'dev' },
  defaultCorsPreflightOptions: {
    allowOrigins: Cors.ALL_ORIGINS,
    allowMethods: Cors.ALL_METHODS,
    allowHeaders: Cors.DEFAULT_HEADERS,
  },
});

const lambdaFn = backend.restApiFunction.resources.lambda;
const integration = new LambdaIntegration(lambdaFn);

const authorizer = new CognitoUserPoolsAuthorizer(apiStack, 'CognitoAuthorizer', {
  cognitoUserPools: [backend.auth.resources.userPool],
});

// Public route
api.root.addResource('health').addMethod('GET', integration);
// Protected route (Cognito)
api.root.addResource('whoami').addMethod('GET', integration, {
  authorizationType: AuthorizationType.COGNITO,
  authorizer,
});
// Demo route that throws, to trigger the CloudWatch alarm (remove after demo)
api.root.addResource('boom').addMethod('GET', integration);

// ---------- CloudWatch monitoring ----------
const dashboard = new Dashboard(apiStack, 'MonitoringDashboard', {
  dashboardName: 'PhotoApp-Monitoring',
});
dashboard.addWidgets(
  new GraphWidget({
    title: 'REST Lambda - Invocations & Errors',
    left: [lambdaFn.metricInvocations(), lambdaFn.metricErrors()],
  }),
  new GraphWidget({
    title: 'REST Lambda - Duration',
    left: [lambdaFn.metricDuration()],
  }),
);

new Alarm(apiStack, 'RestLambdaErrorAlarm', {
  alarmName: 'PhotoApp-RestLambda-Errors',
  metric: lambdaFn.metricErrors(),
  threshold: 1,
  evaluationPeriods: 1,
  comparisonOperator: ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
});

// Expose the REST API to the frontend via amplify_outputs.json
backend.addOutput({
  custom: {
    API: {
      [api.restApiName]: {
        endpoint: api.url,
        region: Stack.of(api).region,
        apiName: api.restApiName,
      },
    },
  },
});
