import { type ClientSchema, a, defineData } from '@aws-amplify/backend';

// GraphQL API (AppSync) - every operation requires a signed-in Cognito user
const schema = a.schema({
  Photo: a
    .model({
      caption: a.string(),
      s3Key: a.string().required(),
    })
    .authorization((allow) => [
      allow.owner(),
      allow.authenticated().to(['read']),
      allow.groups(['Admins']),
    ]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: { defaultAuthorizationMode: 'userPool' },
});
