import type { APIGatewayProxyHandler } from 'aws-lambda';

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': '*',
  'Content-Type': 'application/json',
};

export const handler: APIGatewayProxyHandler = async (event) => {
  // Everything logged here lands in CloudWatch Logs automatically
  console.log('REST request', event.httpMethod, event.path);

  if (event.path.endsWith('/boom')) {
    // Intentional error used to demonstrate the CloudWatch alarm. Remove after the demo.
    throw new Error('Intentional demo error for CloudWatch alarm');
  }

  if (event.path.endsWith('/whoami')) {
    // Only reachable with a valid Cognito token (enforced by API Gateway authorizer)
    const claims = event.requestContext.authorizer?.claims ?? {};
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        message: 'Authenticated REST call succeeded',
        email: claims.email,
        groups: claims['cognito:groups'],
      }),
    };
  }

  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({ message: 'Public health check OK', time: new Date().toISOString() }),
  };
};
