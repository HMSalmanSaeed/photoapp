import { defineAuth, secret } from '@aws-amplify/backend';
import { postConfirmation } from './post-confirmation/resource';

// Amplify Hosting injects AWS_BRANCH and AWS_APP_ID during the build, so the live URL is
// computed automatically. Locally (sandbox) these are undefined and only localhost is used.
const liveUrl =
  process.env.AWS_BRANCH && process.env.AWS_APP_ID
    ? `https://${process.env.AWS_BRANCH}.${process.env.AWS_APP_ID}.amplifyapp.com/`
    : undefined;

const urls = ['http://localhost:5173/', ...(liveUrl ? [liveUrl] : [])];

export const auth = defineAuth({
  loginWith: {
    email: true,
    externalProviders: {
      google: {
        clientId: secret('GOOGLE_CLIENT_ID'),
        clientSecret: secret('GOOGLE_CLIENT_SECRET'),
        scopes: ['email', 'profile', 'openid'],
        attributeMapping: { email: 'email' },
      },
      callbackUrls: urls,
      logoutUrls: urls,
    },
  },
  groups: ['Admins', 'Users'],
  triggers: { postConfirmation },
  access: (allow) => [allow.resource(postConfirmation).to(['addUserToGroup'])],
});
