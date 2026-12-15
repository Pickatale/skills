# @pickatale/apps-sdk

Build apps that teachers open from **Apps** in Pickatale. Version 1.0.0, no runtime dependencies (Node ≥ 22 for the
server half; any browser for the client half). The guide, with every sample, is the
`pickatale-apps` skill at <https://github.com/Pickatale/skills>, for people and for AI coding agents; this file is the
package's own reference. MIT licensed ([LICENSE](../LICENSE), Copyright (c) 2026 Pickatale AS).

| Import | What |
| --- | --- |
| `@pickatale/apps-sdk/server` | **Sign in with Pickatale**: the tool side of an LTI 1.3 launch behind two calls, the id_token verifier, Dynamic Registration |
| `@pickatale/apps-sdk/client` | the browser SDK (`window.pickatale`): the [app bridge](bridge.md) and your session. Pickatale's API also serves it at `/apps/sdk/v1/pickatale-apps-sdk.js` |

## Sign in with Pickatale

```js
import { createPickataleApp } from '@pickatale/apps-sdk/server';

const pickatale = createPickataleApp({ appUrl, issuer, clientId, deploymentId, sessionSecret });

// One call sets up login and launch:
if (await pickatale.handle(req, res)) return;
// One call reads the verified user and class:
const launch = pickatale.launchOf(req); // { user: { id, name, role }, class: { id, name } | null, locale, ... } or null
```

The whole app (a server and a page) is the guide's Quickstart.

`handle` answers, under `basePath` (`''`):

| Route | |
| --- | --- |
| `GET\|POST /login` | LTI third-party initiated login: checks `iss`, `client_id`, `lti_deployment_id`, signs a state with the nonce, keeps it in Pickatale's page (LTI Platform Storage, when Pickatale gives `lti_storage_target`) and in a cookie, sends the browser to Pickatale's auth endpoint |
| `POST /launch` | Pickatale's `form_post`; reads the state back and posts it with the `id_token` to `/verify`. Opened any other way it refuses |
| `POST /verify` | same-origin only; the state must be this browser's and is used once; the `id_token` is verified (RS256 against Pickatale's JWKS, `kid`, `iss`, `aud`/`azp`, `exp`/`iat` with `clockToleranceSeconds` of skew, nonce, `deployment_id`, message type, version, `sub`, resource link). Then `303` to `appPath#pk_session=<session>`, or your `onLaunch` |
| `GET /.well-known/jwks.json` | your public key (with `toolKeyFile`) |
| `GET /.well-known/lti-configuration.json` | your configuration JSON (with `listing`) |
| `GET /register` | LTI Dynamic Registration (with `onRegistered`) |

The session is the verified launch signed with `sessionSecret` (HMAC-SHA256, 8 hours): no store, any instance reads it.
The page gets it in the address fragment (never sent to a server, removed by the client SDK at once) and sends it as
`Authorization: Bearer` with `pickatale.session.fetch()`: a third party's cookies are blocked in Pickatale's frame.

The launch `launchOf` answers:

```ts
{
  user: { id: string; name: string | null; role: 'teacher' | 'pupil' | 'admin' | 'unknown'; roles: string[] };
  class: { id: string; name: string } | null; // the class it was opened with
  locale: string | null;
  returnUrl: string | null;
  inFrame: boolean;
  platform: { issuer: string; clientId: string; deploymentId: string };
  resourceLinkId: string | null;
  path: string | null; // your own place Pickatale's address names (what ui.navigate set): reopen it there
  expiresAt: number; // seconds since the epoch
}
```

`user.id` is the LTI `sub` and `class.id` the LTI `context.id`: the ids the bridge's `context.get()` gives, stable for
your app and different for every other. Pupils come with no name.

### Options

| Option | Default | |
| --- | --- | --- |
| `appUrl` | (required) | your app's public URL |
| `issuer` | (required) | Pickatale's issuer: its API address (the guide's LTI 1.3 reference gives it) |
| `clientId`, `deploymentId` | (required, unless `registrations`) | your registration's pair (your app's page in My app submissions, panel Identifiers): strings, or functions read on each login (an app that registers itself) |
| `registrations` | none | `[{ clientId, deploymentId }, …]` in place of `clientId` and `deploymentId`: one server for several registrations (your test and your production one), each sign-in checked against the one Pickatale names; a function is read at every sign-in |
| `sessionSecret` | (required) | at least 32 characters |
| `authUrl`, `jwksUrl` | `<issuer>/lti/platform/auth`, `<issuer>/lti/platform/jwks.json` | |
| `frontendOrigin` | (required) | Pickatale's web origin: the only page that may frame your pages (`frame-ancestors`) and the only one the browser SDK at `routes.clientScript` (`/pickatale-apps-sdk.js`) talks to |
| `allowReRegistration` | `false` | let `/register` replace an existing registration (else 409) |
| `basePath` | `''` | where the routes live (`/stories` → `/stories/login`, …) |
| `appPath` | `/` | where a verified launch lands |
| `sessionTtlSeconds` | `28800` | |
| `clockToleranceSeconds` | `60` | clock skew allowed on the id_token's `exp` and `iat` (0 to 600): keep your server's clock in sync (NTP) rather than raising it |
| `logger` | `console` | `{ warn(message) }`: one line per refusal, with its code and reason |
| `toolKeyFile` | none | your key pair (made on first start, mode 600) |
| `listing` | none | `name`, `description`, `developer`, `iconUrl`, `privacyPolicyUrl`, `termsUrl`, `supportEmail`, `scopes` |
| `store` | memory | `{ claim(key, ttlMs) }`, true the first time: give a shared one (Redis `SET NX PX`) on several instances |
| `look` | plain | `title`, `css`, `header` (trusted HTML), `csp` (extra directives) of the SDK's own pages |
| `onLaunch(launch, { req, res, session, storage })` | redirect | render your app right after the launch |
| `onRefuse({ req, res, status, code, message })` | plain page | your own "Open … from Pickatale" |
| `onRegistered({ issuer, clientId, deploymentId, registration })` | `/register` off | keep the ids Dynamic Registration gives |

Refusals (`REFUSALS`): `not_configured` 503; `unknown_platform`, `unknown_client`, `unknown_deployment`,
`no_login_hint`, `not_a_launch`, `not_this_browser`, `expired`, `invalid_launch` 400; `failed` 500.

Also exported: `verifyIdToken`, `IdTokenError`, `LTI`, `readableRole`, `createJwksClient` (60 s cache, refetches on an unknown `kid`), `createSignedCodec`,
`generateToolKey`, `loadOrCreateToolKey`, `jwksOf`, `toolConfiguration`, `registerWithPlatform`, `SCOPES`.

### Let teachers choose an activity (LTI Deep Linking 2.0)

Standard LTI Deep Linking, nothing of Pickatale's own: register a deep linking URL (the configuration's
`messages: [{ type: 'LtiDeepLinkingRequest', target_link_uri }]`) and teachers get **Add an activity** on your app.
Verify the launch with `verifyIdToken(idToken, { ..., messageTypes: ['LtiResourceLinkRequest', 'LtiDeepLinkingRequest'] })`,
keep `deepLinkingRequestOf(claims)` while the teacher chooses, then answer:

```js
const response = signDeepLinkingResponse(toolKey, request, {
  items: [{ title: 'Digraphs', url: 'https://your.app/launch', custom: { activity: 'digraphs' } }],
});
res.end(deepLinkingResponseHtml(response, nonce)); // CSP: form-action <Pickatale's API origin>, script-src 'nonce-…'
```

One `ltiResourceLink` per answer (none: nothing was chosen), its `url` on one of your registered origins. Pickatale
verifies the JWT against your JWKS, adds the activity to the class the teacher picks, and its pupils open it as a
resource link launch to `url`, with `custom` in the `https://purl.imsglobal.org/spec/lti/claim/custom` claim and the
title in `resource_link`.

## More

The whole guide, with every sample (each one run by Pickatale's tests): <https://github.com/Pickatale/skills>.
