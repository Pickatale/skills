# Quickstart

A Node app that greets the teacher who opens it, with their class: two calls on your server, one on your page. The SDK is `@pickatale/apps-sdk` 1.0.0, one package with no dependencies (Node 22 or later).

## 1. Write the server

`handle` answers Pickatale's sign-in (`/login`, `/launch`, `/verify`), your public key and your configuration JSON. `launchOf` gives the verified user and class of any request your page makes with the session.

server.mjs:

```js
// Sign in with Pickatale: the whole server of an app Pickatale opens from Apps.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createPickataleApp } from '@pickatale/apps-sdk/server';

const env = process.env;

const pickatale = createPickataleApp({
  appUrl: env.APP_URL, // your app's public URL, e.g. https://hello.example.com
  issuer: env.PICKATALE_ISSUER, // Pickatale's API address, the iss of its launches
  // Both from your app's page in My app submissions, panel Identifiers.
  clientId: env.PICKATALE_CLIENT_ID,
  deploymentId: env.PICKATALE_DEPLOYMENT_ID,
  sessionSecret: env.SESSION_SECRET, // 32 random characters or more
  frontendOrigin: env.PICKATALE_WEB_ORIGIN, // the only page that may frame your app
  toolKeyFile: env.KEY_FILE ?? './data/key.json', // your key pair, made on the first start
  // The card's "By …": the name its owner gives, or nobody's. Never one you made up.
  listing: { name: 'Hello Pickatale', developer: env.APP_DEVELOPER, scopes: [] },
});

createServer(async (req, res) => {
  // 1. Sign in with Pickatale: /login, /launch, /verify, your JWKS, your configuration JSON and
  //    /pickatale-apps-sdk.js (the browser SDK, talking to Pickatale's web origin only).
  if (await pickatale.handle(req, res)) return;

  // 2. The verified user and class, on every request your page makes with pickatale.session.fetch().
  if (req.url === '/api/me') {
    const launch = pickatale.launchOf(req);
    res.writeHead(launch ? 200 : 401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(launch ?? { error: 'Open this app from Pickatale.' }));
    return;
  }

  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Security-Policy': `frame-ancestors ${env.PICKATALE_WEB_ORIGIN}`,
  });
  res.end(await readFile(new URL('./index.html', import.meta.url)));
}).listen(Number(env.PORT ?? 8080));
```

## 2. Write the page

The browser half of the SDK takes the session from the address and sends it to your server. Opened any other way, the page has no session and asks to be opened from Pickatale.

index.html:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Hello Pickatale</title>
    <!-- The browser half of the SDK: Pickatale's bridge and your session. -->
    <script src="/pickatale-apps-sdk.js"></script>
  </head>
  <body>
    <h1 id="hello">Open this app from Pickatale.</h1>
    <p id="class"></p>
    <script type="module">
      if (pickatale.session.signedIn()) {
        const me = await (await pickatale.session.fetch('/api/me')).json();
        document.getElementById('hello').textContent = `Hello, ${me.user.name ?? 'there'}!`;
        document.getElementById('class').textContent = me.class
          ? `Class: ${me.class.name}`
          : 'No class chosen';
      }
    </script>
  </body>
</html>
```

## 3. Install and run

Shell:

```sh
# 1. Next to server.mjs and index.html: the SDK (one package, no dependencies; Node 22 or later) and `npm start`.
npm install https://app.pickatale.com/sdk/pickatale-apps-sdk-1.0.0.tgz
npm pkg set scripts.start="node --env-file=.env server.mjs"

# 2. The app's settings, in a file git never sees. It is written once and kept: a new SESSION_SECRET signs everyone out.
grep -qsx .env .gitignore || printf '%s\n' .env data/ node_modules/ >> .gitignore
[ -f .env ] || cat > .env <<EOF
# The app's public address: https://… once it has one.
APP_URL=http://localhost:8080
PORT=8080
PICKATALE_ISSUER=https://teacher-api.pickatale.com
PICKATALE_WEB_ORIGIN=https://app.pickatale.com
SESSION_SECRET=$(openssl rand -base64 32)
# Who makes the app: teachers read "By …" on its card. Empty, the card names nobody.
APP_DEVELOPER=
# From the app's page in My app submissions, panel Identifiers. Until both are here, sign-in answers 503.
PICKATALE_CLIENT_ID=
PICKATALE_DEPLOYMENT_ID=
EOF

# 3. Start it, now and after every change to .env.
npm start
```

It starts before it has its IDs: its configuration JSON is there to submit, and its sign-in answers 503 until you add them. Pickatale's checks reach your app from Pickatale's servers, so give it a public HTTPS address (`APP_URL`). A free temporary tunnel can take several minutes to resolve. Restarting it changes the address and breaks the registration. Use a fixed host after your first try. On a host, set the same names in its settings page instead of sending the file, and keep the same `SESSION_SECRET`.

## 4. Submit it

In Pickatale, open **Apps** → **My app submissions** → **Submit an app** → **An app on the web**, as [Submitting your app](submission.md) says. Paste the JSON your server answers at `https://<your app>/.well-known/lti-configuration.json` (open it and copy what it shows: the form does not fetch a URL), press **Fill the form** and **Save draft**. Your app's page then shows the test registration's Client ID and Deployment ID in its **Identifiers** panel: write both in `.env` and start your app again. Then press **Run checks** on that page, fix what fails, and press **Submit for review**.

## 5. Open it from Apps

Once Pickatale approves it for testing (status *Approved for testing*), press **Open in test** on its page. Your page says *Hello* with your name, and the class you opened it with (*No class chosen* without one: a test launch carries classes only for a teacher of a test school, see [Troubleshooting](troubleshooting.md)).

## What launchOf gives you

| Field | What it is |
| --- | --- |
| `user.id` | The LTI sub: stable for your app, different for every other app, never Pickatale’s own id. |
| `user.name` | The teacher’s name. Null for pupils: Pickatale never sends a pupil’s name. |
| `user.role` | teacher, pupil, admin (a Pickatale admin previewing your app) or unknown. |
| `class` | The class the app was opened with ({ id, name }), or null. Its id is the bridge’s class id. |
| `locale` | The user’s language, for example en-GB. |
| `returnUrl` | Where “back to Pickatale” goes. |
| `inFrame` | True when Pickatale shows your app in its frame (your registration’s launch mode). A teacher can still open it in a new tab from there, where there is no bridge (no_platform): check window.parent !== window in the page before calling it. |
| `platform` | The issuer, client ID and deployment ID the launch was verified against. |
| `path` | Your own place, as Pickatale’s address names it (what ui.navigate set): reopen it there. Null when none. |
| `expiresAt` | When the session ends (8 hours by default), in seconds since 1970. |

Every option of `createPickataleApp` (a path for the routes, your own pages, a shared store for several instances) is in the [SDK's reference](sdk.md).
