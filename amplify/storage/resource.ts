import { defineStorage } from '@aws-amplify/backend';

// S3 bucket for pictures. Each user writes only to their own folder;
// all signed-in users can view.
export const storage = defineStorage({
  name: 'photoBucket',
  access: (allow) => ({
    'photos/{entity_id}/*': [
      allow.entity('identity').to(['read', 'write', 'delete']),
      allow.authenticated.to(['read']),
    ],
  }),
});
