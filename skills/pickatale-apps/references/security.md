# Security

- **A signed launch.** Every launch is an id_token Pickatale signs (RS256) for your Client ID, with the nonce your sign-in sent, valid 5 minutes, bound to the browser that pressed Open. Verify all of it (the SDK does) and use each state once.
- **No direct URL.** Your app opens only through a launch: a visit to its launch URL, or to its pages without a session, shows nothing of the app (with the SDK: “Open … from Pickatale”). Pickatale's automatic check refuses an app that opens for anyone with the link.
- **Frame only for Pickatale.** Send `Content-Security-Policy: frame-ancestors` with Pickatale's web origin (the SDK's `frontendOrigin`).
- **Least data.** Ids are pseudonyms for your app; a teacher's name, never an e-mail; a pupil's launch has no name; the roster has first names and last initials. Ask only for the scopes you use.
- **Your secrets.** Keep `sessionSecret` and your private key out of your code and the same on every instance; give the SDK a shared `store` (for example Redis `SET NX PX`) when you run more than one. Use HTTPS everywhere but on your own machine. Keep your server's clock in sync (NTP): a launch lives 5 minutes and the SDK allows 60 seconds of skew (`clockToleranceSeconds`).
- **Key rotation.** Pickatale's `kid` can change: fetch the JWKS again for a key you do not have (the SDK does, at most every 10 seconds).

## What is public

What your app and your tools read needs no sign-in: Pickatale's OpenID configuration (`https://teacher-api.pickatale.com/.well-known/openid-configuration`), its keys (`https://teacher-api.pickatale.com/lti/platform/jwks.json`), the LTI endpoints ([LTI 1.3 reference](lti.md)), the browser SDK (`https://teacher-api.pickatale.com/apps/sdk/v1/pickatale-apps-sdk.js`) and the SDK package (`https://app.pickatale.com/sdk/pickatale-apps-sdk-1.0.0.tgz`).
