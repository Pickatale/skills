# LTI 1.3 reference

Pickatale is an LTI 1.3 platform. Any LTI 1.3 tool, or a library such as ltijs or PyLTI1.3, works with the addresses below; the SDK does all of this for you.

## Endpoints

| What | Address |
| --- | --- |
| Issuer (iss) | `https://teacher-api.pickatale.com` |
| Auth (OIDC authorization) | `https://teacher-api.pickatale.com/lti/platform/auth` |
| Public keys (JWKS) | `https://teacher-api.pickatale.com/lti/platform/jwks.json` |
| OpenID configuration | `https://teacher-api.pickatale.com/.well-known/openid-configuration` |
| Dynamic Registration | `https://teacher-api.pickatale.com/lti/platform/register` |
| Browser SDK | `https://teacher-api.pickatale.com/apps/sdk/v1/pickatale-apps-sdk.js` |

The issuer is the address above for every app. Your Client ID and Deployment ID are on your app's page in **My app submissions**, panel **Identifiers** (see [Submitting your app](submission.md)).

## The launch

1. A teacher presses Open. Pickatale loads your login initiation URL in its frame with `iss`, `login_hint`, `lti_message_hint`, `client_id`, `lti_deployment_id`, `target_link_uri` and `lti_storage_target`.
2. Your tool sends the browser to the auth address with `scope=openid`, `response_type=id_token`, `response_mode=form_post`, `prompt=none`, `client_id`, a `redirect_uri` you registered (exactly), `login_hint`, `lti_message_hint`, a `state` and a `nonce`. Send them as a form POST where you can (a GET works too): a POST keeps the login hint and the nonce out of addresses that proxies and logs keep.
3. Pickatale checks the browser is the one that pressed Open, then posts `id_token` and `state` to your redirect URI. The login hint and the nonce work once.
4. Your tool checks the state is this browser's and verifies the id_token: RS256 with the key its `kid` names, `iss`, `aud` / `azp`, `exp` (5 minutes), the `nonce` it sent, `deployment_id`, message type `LtiResourceLinkRequest`, version `1.3.0`.

## What Pickatale sends

A teacher's launch, decoded. `sub` and the class's `context.id` are made for your app: stable for you, different for every other app. Pickatale never sends an e-mail address; a pupil's launch has no name at all.

id_token payload:

```json
{
  "iss": "https://teacher-api.pickatale.com",
  "aud": "1b3d5f7a-9c2e-4a6b-8d0f-2e4a6c8e0b12",
  "azp": "1b3d5f7a-9c2e-4a6b-8d0f-2e4a6c8e0b12",
  "sub": "a7f3c1e2-5b0d-4e8a-9c61-2f4d8b7e0a13",
  "iat": 1796904000,
  "exp": 1796904300,
  "nonce": "the-nonce-your-login-sent",
  "name": "Ada Lovelace",
  "https://purl.imsglobal.org/spec/lti/claim/message_type": "LtiResourceLinkRequest",
  "https://purl.imsglobal.org/spec/lti/claim/version": "1.3.0",
  "https://purl.imsglobal.org/spec/lti/claim/deployment_id": "6f0b2d4e-8a1c-4e3f-9b5d-7c2a4e6f8b10",
  "https://purl.imsglobal.org/spec/lti/claim/target_link_uri": "https://hello.example.com/launch",
  "https://purl.imsglobal.org/spec/lti/claim/resource_link": {
    "id": "e0c6713fb1cfc20087a90c88b4d51544"
  },
  "https://purl.imsglobal.org/spec/lti/claim/roles": [
    "http://purl.imsglobal.org/vocab/lis/v2/membership#Instructor",
    "http://purl.imsglobal.org/vocab/lis/v2/institution/person#Instructor"
  ],
  "https://purl.imsglobal.org/spec/lti/claim/context": {
    "id": "8550f109d35637fdc3c99dedc31c061b",
    "label": "Year 3 Robins",
    "title": "Year 3 Robins",
    "type": ["http://purl.imsglobal.org/vocab/lis/v2/course#CourseSection"]
  },
  "https://purl.imsglobal.org/spec/lti/claim/tool_platform": {
    "guid": "https://teacher-api.pickatale.com",
    "name": "Pickatale",
    "product_family_code": "pickatale"
  },
  "https://purl.imsglobal.org/spec/lti/claim/launch_presentation": {
    "document_target": "iframe",
    "locale": "en-GB",
    "return_url": "https://teacher-api.pickatale.com/lti/platform/return"
  }
}
```

| Who opens the app | roles | context |
| --- | --- | --- |
| A teacher | membership#Instructor, institution/person#Instructor | The class they chose |
| A pupil | membership#Learner, institution/person#Student | Their class the app is on for |
| A school admin | institution/person#Administrator | The class they chose, if any |
| A Pickatale admin previewing | system/person#Administrator, institution/person#Administrator | None |

## Inside Pickatale's frame

- Browsers block a third party's cookies in a frame. Keep the sign-in state in Pickatale's page with LTI Platform Storage: `lti.put_data` and `lti.get_data` posted to the frame `lti_storage_target` names, at the auth address's origin. Keep a cookie too, for a new tab. Test it on a real second domain before you ship: on `localhost` your app and Pickatale are one site, cookies work in the frame, and a broken Platform Storage never shows.
- The frame allows scripts, forms and your own origin's storage; no camera, microphone or pop-ups. If your app needs them, tell Pickatale (Contact support): it can open in a new tab instead.
- `launch_presentation.document_target` is `iframe` in Pickatale's frame and `window` when the teacher uses Open in new tab (the SDK's `launch.inFrame`).
- `launch_presentation.return_url` takes the teacher back to Apps.

## Let teachers choose an activity (Deep Linking)

Standard LTI Deep Linking 2.0. Register a deep linking URL (a `LtiDeepLinkingRequest` message with its `target_link_uri` in your configuration) and teachers get **Add an activity** on your app. That launch's `message_type` is `LtiDeepLinkingRequest`, with `deep_linking_settings`: answer it with one `ltiResourceLink` (none: nothing was chosen) in a JWT signed with your key, auto-posted as the form field `JWT` to `deep_link_return_url`, with its `data` unchanged. Pickatale checks it against your JWKS, asks the teacher for the class, and its pupils open the activity as a resource link to its `url` (on one of your registered origins), its `custom` parameters in the `custom` claim. Give it a `title`: the settings carry none, and an item without one takes your app's name. The SDK signs it with `signDeepLinkingResponse`; any LTI library does the same.

## Your own LTI library

If you sign in with your own LTI code, the SDK's verifier alone checks Pickatale's id_token:

verify.mjs:

```js
// Your own LTI 1.3 tool: only the id_token check, from the SDK.
import { createJwksClient, verifyIdToken } from '@pickatale/apps-sdk/server';

const ISSUER = 'https://teacher-api.pickatale.com';
const jwks = createJwksClient(`${ISSUER}/lti/platform/jwks.json`);

/** The claims of Pickatale's id_token, or an IdTokenError. `nonce` is the one your login sent. */
export async function verifyLaunch(idToken, nonce) {
  const { kid } = JSON.parse(Buffer.from(idToken.split('.')[0], 'base64url').toString());
  return verifyIdToken(idToken, {
    jwks: await jwks.keys(kid), // refetched when Pickatale rotates its key
    issuer: ISSUER,
    clientId: process.env.PICKATALE_CLIENT_ID,
    deploymentId: process.env.PICKATALE_DEPLOYMENT_ID,
    nonce,
  });
}
```
