import { defineFunction } from '@aws-amplify/backend';

// Runs after a user is confirmed / first signs in (including Google sign-in)
export const postConfirmation = defineFunction({
  name: 'post-confirmation',
  environment: { GROUP_NAME: 'Users' },
  resourceGroupName: 'auth',
});
