---
name: pickatale-apps
description: "Build, register and debug apps for Pickatale, the reading platform for schools: Sign in with Pickatale over LTI 1.3 (with the @pickatale/apps-sdk package or any LTI 1.3 library), the bridge an app calls inside Pickatale's frame (classes, books, assignments, progress), the same data from the app's server (REST API, OpenAPI, LTI Advantage NRPS and AGS with a service token), Dynamic Registration, test and production registrations, and single-file HTML apps. Use it whenever the user wants to build or fix an app that teachers or pupils open from Apps in Pickatale, connect an LTI 1.3 tool to Pickatale, or debug a launch, a registration or a bridge call."
license: MIT
---

# Pickatale apps

Version 1.0.0, for `@pickatale/apps-sdk` 1.0.0. Teachers (and, when a teacher turns an app on for a
class, pupils) open an app from **Apps** in Pickatale, inside Pickatale's page (an iframe). Pickatale signs them in to
the app with LTI 1.3: no accounts, no passwords, no e-mail addresses.

These files are all you need. The person you work for has probably read none of this: decide what you can, build and
test before you involve them, and when only they can act give them the exact clicks (below).

## Pickatale's addresses

| What | Value |
| --- | --- |
| Pickatale's API: the LTI issuer, its endpoints, the browser SDK's host | `https://teacher-api.pickatale.com` |
| Pickatale's web origin: the page that frames apps (`frontendOrigin`, `frame-ancestors`) and the SDK package's host | `https://app.pickatale.com` |
| The SDK package | `npm install https://app.pickatale.com/sdk/pickatale-apps-sdk-1.0.0.tgz` |

Every file here writes these addresses. **If your prompt gives other values, the prompt wins**: use its value wherever a
file writes one of these. Keep them in environment variables, so the same app serves another Pickatale later.

## Before you start

If the person has not said what to build, ask, in one message: what the app does, who opens it (teachers, pupils or
both), what Pickatale should keep or show (results, books, assignments), and whether the app exists already. Ask
nothing else you can decide from the table.

Two things only they know, and you need them before they submit it, not before you write it. Ask for both at once: **the
public address** the app will have, if they have one, and **the name teachers should read as its maker** ("By …" on its
card: their own, their school's or their company's). **Never make that name up**, nor take it from a domain, a folder or
an account: until they give one leave it empty, the card then names nobody, and say so.

Build **An app on the web** by default. Pickatale hosts single HTML files only in some environments.
If **Submit an app** does not offer **An HTML app**, build an app on the web instead.

| What they want | What to build |
| --- | --- |
| To open an app they already have inside Pickatale | Adapt it, do not rewrite it: [references/existing-app.md](references/existing-app.md) |
| A quiz, game or page with nothing to save, in one file | An app on the web, or **An HTML app** only if offered: [references/html-apps.md](references/html-apps.md). The HTML option has no server, no storage and no scopes: it knows who opened it and can show a toast |
| Each pupil's result saved, or the class's | An app on the web with the scope `progress:write`: the page calls `progress.report`. In a pupil's launch it files that pupil's own result; a teacher reads them in Pickatale, on the app's card and on the class's page. An HTML app cannot do this |
| Classes, pupils, books or assignments of the teacher | An app on the web with the scope of each ([references/scopes.md](references/scopes.md)), through the bridge: [references/bridge.md](references/bridge.md) |
| The same data from the app's server, with no page open | A service token and the REST API, NRPS or AGS: [references/without-sdk.md](references/without-sdk.md) |
| An LTI 1.3 tool they already have | Register it as it is: [references/lti.md](references/lti.md) and [references/configuration.md](references/configuration.md) |

An app on the web signs in with the SDK on a Node server ([references/quickstart.md](references/quickstart.md); every option in
[references/sdk.md](references/sdk.md)), or with any LTI 1.3 library in another language ([references/lti.md](references/lti.md)). Ask only
for the scopes the app uses: the teacher sees each one in a consent dialog. Pupils never see it, have no name in their
launch, and may call only the methods [references/bridge.md](references/bridge.md) names for them.

## Steps

1. **Write the app** from the closest sample. Read the addresses, the Client ID, the Deployment ID, the session secret
   and the maker's name from the environment.
   **Leave a start that works as it is** (not for an HTML app): a `.env` file with every name the app reads, what you
   know filled in, a `SESSION_SECRET` you generate once and never change, and the two IDs empty; `.env` and `data/`
   in `.gitignore`; and a start command that loads it, `node --env-file=.env server.mjs` as `npm start`
   ([samples/install-and-run.sh](samples/install-and-run.sh) does all of it).
   Never print the secret. If the app already has a way to keep its settings, use that one.
2. **Run it and check it yourself**, before anyone registers it: its page opened directly asks to be opened from
   Pickatale; `GET` on its launch address answers 4xx; `/.well-known/jwks.json` answers a key;
   `/.well-known/lti-configuration.json` names its public address; its pages send `frame-ancestors` with Pickatale's
   web origin and no `X-Frame-Options`. Until it has its IDs, its sign-in answers 503 (`not_configured`): expected.
3. **Put it at a public HTTPS address**: Pickatale's checks reach it from Pickatale's servers. Any host that runs Node
   works. For a first try, a free temporary tunnel can take several minutes to resolve (one Cloudflare Quick Tunnel
   took about 20 minutes). Wait until the public address works before running checks. Restarting the tunnel changes
   its address and breaks the registration. Use a fixed host beyond the first try. A hosted HTML app skips this step.
4. **Register it** with the person (below), write the two IDs in `.env`, restart it, and have them run the checks until
   all five pass.
5. **Fix what fails** with [references/troubleshooting.md](references/troubleshooting.md), and go through [references/security.md](references/security.md)
   before they ask to publish it.

## When the person must act

Only a teacher signed in to Pickatale can register an app; you cannot do it for them. Give one step at a time, with the
words on the screen (the whole list, statuses included, is in [references/submission.md](references/submission.md)), and say what to
paste back to you.

1. **Submit it.** "Sign in to https://app.pickatale.com as a teacher. Press **Apps** in the menu, then **My app
   submissions**, then **Submit an app**. If it asks what you are sending, choose **An app on the web**. Paste this
   under *Start from your app's configuration*: (print the configuration JSON itself, the form does not fetch a URL).
   Press **Fill the form**, check the name under **Developer**, then **Save draft**." Only if offered: "choose **An
   HTML app**, give it a name, choose the file, press **Save draft**."
   If they have no **My app submissions**, their school does not have Pickatale's App submissions setting: they ask
   Pickatale to turn it on.
2. **Copy the IDs** (not for an HTML app). "On the app's page, under **Identifiers**, copy *Test: Client ID* and
   *Test: Deployment ID* and paste them here." Write both in `.env` (on a host, in its settings) and restart the app
   before the next step. If someone else restarts it, give them the exact command.
3. **Run the checks.** "Press **Run checks**. Tell me what each line that fails says."
4. **Send it.** "Press **Submit for review**." Pickatale reviews it; the status becomes *Approved for testing*.
5. **Try it.** "Press **Open in test**." It opens inside Pickatale with them signed in. The test version carries their
   classes only at a test school of Pickatale's; elsewhere `class` is null, and the app must work without one.
6. **Publish it.** "Press **Request publishing**, choose who gets it, press **Request**." Once it is live, they copy the
   *Production* pair from **Identifiers**: give the app both pairs and restart it (`registrations`,
   [references/environments.md](references/environments.md)).
7. **For pupils.** Once it is live, tell the teacher: "In **Apps**, press **Assign to class** on the app's card
   and tick your class." Use this same wording in any instructions your app shows teachers. Pupils then find it
   in their own **Apps**. The results your app saves show on that card and on the class's page.

## Files

- [references/quickstart.md](references/quickstart.md): Quickstart
- [references/existing-app.md](references/existing-app.md): An app you already have
- [references/configuration.md](references/configuration.md): Configuration JSON
- [references/lti.md](references/lti.md): LTI 1.3 reference
- [references/scopes.md](references/scopes.md): Scopes and what teachers see
- [references/bridge.md](references/bridge.md): The bridge API
- [references/without-sdk.md](references/without-sdk.md): Without the SDK (REST, LTI Advantage)
- [references/dynamic-registration.md](references/dynamic-registration.md): Dynamic Registration
- [references/environments.md](references/environments.md): Test and production
- [references/submission.md](references/submission.md): Submitting your app
- [references/html-apps.md](references/html-apps.md): HTML apps (made with Claude)
- [references/security.md](references/security.md): Security
- [references/troubleshooting.md](references/troubleshooting.md): Troubleshooting
- [references/changelog.md](references/changelog.md): Changelog
- [references/sdk.md](references/sdk.md): the SDK's reference, every option
- Samples, the very files Pickatale's tests run. The references show the same code: copy these, there is no need to
  read them again:
  - [samples/sign-in-with-pickatale/server.mjs](samples/sign-in-with-pickatale/server.mjs) (server.mjs)
  - [samples/sign-in-with-pickatale/index.html](samples/sign-in-with-pickatale/index.html) (index.html)
  - [samples/install-and-run.sh](samples/install-and-run.sh) (Shell)
  - [samples/configuration.json](samples/configuration.json) (lti-configuration.json)
  - [samples/launch-claims.json](samples/launch-claims.json) (id_token payload)
  - [samples/verify-id-token.mjs](samples/verify-id-token.mjs) (verify.mjs)
  - [samples/bridge.js](samples/bridge.js) (In your page)
  - [samples/dynamic-registration.mjs](samples/dynamic-registration.mjs) (server.mjs with Dynamic Registration)
  - [samples/existing-app.mjs](samples/existing-app.mjs) (server.mjs of an app with its own accounts)
  - [samples/static-app.mjs](samples/static-app.mjs) (server.mjs for a built app)
  - [samples/html-app.html](samples/html-app.html) (sound-quiz.html)
  - [samples/no-sdk.mjs](samples/no-sdk.mjs) (pickatale.mjs (Node 22, no packages))
  - [samples/no-sdk.sh](samples/no-sdk.sh) (Shell (curl and openssl))
  - [samples/pylti1p3-config.json](samples/pylti1p3-config.json) (config.json for PyLTI1.3)
