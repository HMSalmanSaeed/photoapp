import { defineStorage } from '@aws-amplify/backend';

// S3 bucket for pictures.
// Users who belong to a Cognito group sign in with that group's IAM role, not the generic
// "authenticated" role, so the groups need their own access rules as well.
export const storage = defineStorage({
  name: 'photoBucket',
  access: (allow) => ({
    'photos/{entity_id}/*': [
      allow.entity('identity').to(['read', 'write', 'delete']),
      allow.groups(['Users', 'Admins']).to(['read', 'write', 'delete']),
      allow.authenticated.to(['read']),
    ],
  }),
});
