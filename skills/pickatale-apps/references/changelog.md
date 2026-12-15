# Changelog

`@pickatale/apps-sdk` is MIT licensed (Copyright (c) 2026 Pickatale AS): the licence is in the package, and the quickstart is MIT too. Use it, copy it and change it freely.

## `@pickatale/apps-sdk` 1.0.0 (10 December 2026)

- Sign in with Pickatale: createPickataleApp (handle, launchOf), LTI 1.3 login and launch with LTI Platform Storage and a cookie fallback, signed sessions, the id_token verifier, JWKS key rotation.
- Your app’s key pair and configuration JSON; LTI Dynamic Registration, the tool’s side.
- The browser SDK: the app bridge v1 and pickatale.session (token, signedIn, fetch).
- Refusals you can act on: clockToleranceSeconds (60 s by default), an expiry or a future iat says by how many seconds, one logged line per refusal with its code (logger), and a launch that does not verify, or names a registration the app was not given, says the app could not sign you in.
- registrations: one server for several registrations (your test and your production one), each sign-in checked against the one Pickatale names.
- launchOf(req).path: the place ui.navigate put in Pickatale’s address (the custom claim pickatale_path), so a reload or a shared address reopens it.
- Service tokens: serviceToken and signClientAssertion, OAuth 2.0 client_credentials with a client assertion signed with your tool key (RFC 7523), for the Names and Roles service, Assignment and Grade Services and the REST API.
