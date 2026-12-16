# An app you already have

Your app already runs somewhere, with or without accounts of its own, and should also open inside Pickatale with the person signed in. You keep the app: you add Pickatale's sign-in next to yours, one place that says who is asking, and permission for Pickatale's page to frame yours.

| Your app | What to do |
| --- | --- |
| A Node server (Express, Fastify, Koa, plain http) | Add the SDK to that server: the first sample below. |
| Next.js or another full-stack framework on Node | Give the SDK's routes one catch-all handler with Node's own request and response (in Next.js, a Pages Router API route, `pages/api/pickatale/[...route].js`, with `basePath: '/api/pickatale'`, whose handler does `if (!(await pickatale.handle(req, res))) res.status(404).end()`; it lives next to an App Router). Your other routes call `pickatale.readSession(token)` with the Bearer token. |
| Only files: a built single-page app, a static site | Put a small Node server in front of them: the second sample below. An app that is one .html file, needs no server and saves nothing can be an HTML app instead if Submit an app offers that option. |
| A server in another language (Python, PHP, Ruby, Java, .NET) | Use an LTI 1.3 library of that language with the addresses of the [LTI 1.3 reference](lti.md); the five changes are the same. For Pickatale's data from that server, see [Without the SDK](without-sdk.md). |
| A hosted builder or service where you cannot add server code | It cannot verify a sign-in, so it cannot be registered as it is. Export its files and serve them with the second sample, or host the sign-in on a small server of your own in front of it. |

## The five changes

1. **Add the sign-in routes** before your own routes, body parsers and sign-in wall (`handle`, or `middleware()` in Express). A `basePath` such as `/pickatale` keeps them away from a `/login` you already have.
2. **Link the person to an account.** A verified launch gives `user.id`, stable for your app: find the account linked to it or make one on the first launch, with no form and no password. Pickatale sends no e-mail address, so you cannot match people by e-mail; to join an account they already have with you, let them sign in to it once from inside the app and store the link. A pupil has no name.
3. **Carry the session in a header, not a cookie.** Browsers block your cookies inside Pickatale's frame. The launch lands on your page with its session; the page sends it with `pickatale.session.fetch` and your server reads it with `launchOf(req)`. Use that wherever your app calls its own server, web sockets and file downloads included, and hide your own sign-in form when `pickatale.session.signedIn()`.
4. **Let Pickatale frame your pages.** Send `Content-Security-Policy: frame-ancestors` with `https://app.pickatale.com`, and remove `X-Frame-Options`, which frameworks, proxies and hosts often add on their own.
5. **Check what a frame changes.** No pop-ups, camera or microphone; links that leave your app need your own page; the height is Pickatale's (`ui.resize` asks for more). A page that must run in its own tab can be opened from Pickatale's Open in new tab.

Your app can keep working on its own site for everyone else. What opens from Pickatale must never ask for a second sign-in, and the launch address must refuse a visit that does not come from Pickatale (the SDK's does).

## An app with its own server

server.mjs of an app with its own accounts:

```js
// An app you already have, with its own accounts and cookie, that now opens from Pickatale too. Only the
// parts marked "Pickatale" are new: people who sign in on your own site keep doing so.
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { createPickataleApp } from '@pickatale/apps-sdk/server';

const env = process.env;

// Pickatale 1: its routes, under their own path so they never meet yours (/pickatale/login, /pickatale/launch…).
const pickatale = createPickataleApp({
  appUrl: env.APP_URL,
  issuer: env.PICKATALE_ISSUER,
  clientId: env.PICKATALE_CLIENT_ID,
  deploymentId: env.PICKATALE_DEPLOYMENT_ID,
  sessionSecret: env.SESSION_SECRET,
  frontendOrigin: env.PICKATALE_WEB_ORIGIN,
  toolKeyFile: env.KEY_FILE ?? './data/key.json',
  basePath: '/pickatale',
  appPath: '/', // the page of yours a launch lands on
  // The card's "By …": the name its owner gives, or nobody's. Never one you made up.
  listing: { name: 'Reading notes', developer: env.APP_DEVELOPER, scopes: [] },
});

// Your app, as it was: accounts, a session cookie, data per account (a database in real life).
const accounts = new Map(); // id -> { id, name }
const sessions = new Map(); // cookie -> account id
const notes = new Map(); // account id -> [note]
const cookieAccount = (req) => {
  const id = sessions.get(/(?:^|; )sid=([^;]+)/.exec(req.headers.cookie ?? '')?.[1]);
  return id ? accounts.get(id) : null;
};

// Pickatale 2: the account of whoever opened the app, made on their first launch. user.id is stable for your app;
// there is no e-mail, and a pupil has no name.
const launchAccount = (launch) => {
  const id = `pickatale:${launch.user.id}`;
  if (!accounts.has(id)) {
    accounts.set(id, { id, name: launch.user.name ?? 'Reader' });
  }
  return accounts.get(id);
};

// Pickatale 3: one place decides who is asking. Every route below stays as it was.
const accountOf = (req) => {
  const launch = pickatale.launchOf(req); // the session your page sends as Authorization: Bearer
  return launch ? launchAccount(launch) : cookieAccount(req);
};

const PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Reading notes</title>
<script src="/pickatale/pickatale-apps-sdk.js"></script></head>
<body><h1 id="who">Reading notes</h1>
<form id="sign-in" method="post" action="/sign-in"><button>Sign in</button></form>
<ul id="notes"></ul><button id="add" type="button">Add a note</button>
<script type="module">
  // Pickatale 4: opened from Pickatale, every call to your server carries the launch's session (a browser blocks
  // your cookie in Pickatale's frame). Opened on your own site, plain fetch and your cookie, as before.
  const fromPickatale = pickatale.session.signedIn();
  const api = fromPickatale ? pickatale.session.fetch : (url, init) => fetch(url, init);
  document.getElementById('sign-in').hidden = fromPickatale;
  const show = async () => {
    const answer = await api('/api/notes');
    if (!answer.ok) return;
    const { account, notes } = await answer.json();
    document.getElementById('who').textContent = 'Notes of ' + account.name;
    document.getElementById('notes').replaceChildren(
      ...notes.map((text) => Object.assign(document.createElement('li'), { textContent: text })),
    );
  };
  document.getElementById('add').addEventListener('click', async () => {
    await api('/api/notes', { method: 'POST' });
    await show();
  });
  await show();
</script></body></html>`;

createServer(async (req, res) => {
  // Pickatale 5: before your own routes, body parsers and sign-in wall.
  if (await pickatale.handle(req, res)) {
    return;
  }

  if (req.url === '/sign-in' && req.method === 'POST') {
    const account = { id: randomUUID(), name: 'Alex' };
    const sid = randomUUID();
    accounts.set(account.id, account);
    sessions.set(sid, account.id);
    res.writeHead(303, {
      Location: '/',
      'Set-Cookie': `sid=${sid}; Path=/; HttpOnly; SameSite=Lax`,
    });
    res.end();
    return;
  }
  if (req.url === '/api/notes') {
    const account = accountOf(req);
    if (account && req.method === 'POST') {
      notes.set(account.id, [...(notes.get(account.id) ?? []), `Note ${Date.now()}`]);
    }
    res.writeHead(account ? 200 : 401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(account ? { account, notes: notes.get(account.id) ?? [] } : {}));
    return;
  }
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    // Pickatale 6: let Pickatale's page frame yours (and remove X-Frame-Options wherever you set it).
    'Content-Security-Policy': `frame-ancestors 'self' ${env.PICKATALE_WEB_ORIGIN}`,
  });
  res.end(PAGE);
}).listen(Number(env.PORT ?? 8080));
```

## An app that is only files

server.mjs for a built app:

```js
// A built web app with no server of its own (the dist/ of Vite, Create React App, Lovable, a plain folder): this small
// server signs people in with Pickatale and serves the files. Add <script src="/pickatale-apps-sdk.js"></script>
// to your index.html, before your own scripts.
import { createServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { createPickataleApp } from '@pickatale/apps-sdk/server';

const env = process.env;
const DIST = await realpath(env.DIST ?? './dist');
const KEY_FILE = env.KEY_FILE ?? './data/key.json';
if (resolve(KEY_FILE).startsWith(resolve(env.DIST ?? './dist') + sep)) {
  throw new Error('DIST holds your private key: put the files to serve in a folder of their own.');
}
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
};

const pickatale = createPickataleApp({
  appUrl: env.APP_URL,
  issuer: env.PICKATALE_ISSUER,
  clientId: env.PICKATALE_CLIENT_ID,
  deploymentId: env.PICKATALE_DEPLOYMENT_ID,
  sessionSecret: env.SESSION_SECRET,
  frontendOrigin: env.PICKATALE_WEB_ORIGIN,
  toolKeyFile: KEY_FILE,
  // The card's "By …": the name its owner gives, or nobody's. Never one you made up.
  listing: { name: 'Your app', developer: env.APP_DEVELOPER, scopes: [] },
});

// The path of a request, decoded; null when it is not one (a request line is the sender's to write).
const pathOf = (address) => {
  try {
    return decodeURIComponent(new URL(address, 'http://app').pathname);
  } catch {
    return null;
  }
};

// A file of DIST, or null. What counts is where the file really is, links followed: never outside DIST, where your
// private key and your settings are, and never a hidden file (a .env left among the files).
const fileOf = async (path) => {
  try {
    const file = await realpath(join(DIST, path));
    const inside = file.startsWith(DIST + sep) && !file.slice(DIST.length).includes(`${sep}.`);
    return inside ? await readFile(file) : null;
  } catch {
    return null;
  }
};

const INDEX = await readFile(join(DIST, 'index.html'));

createServer(async (req, res) => {
  if (await pickatale.handle(req, res)) {
    return;
  }

  // Who opened it, for your page: await (await pickatale.session.fetch('/api/me')).json()
  if (req.url === '/api/me') {
    const launch = pickatale.launchOf(req);
    res.writeHead(launch ? 200 : 401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(launch ?? { error: 'Open this app from Pickatale.' }));
    return;
  }

  // Your files; any other address is your app's own route (index.html).
  const path = pathOf(req.url);
  if (path === null) {
    res.writeHead(400).end();
    return;
  }
  const type = TYPES[extname(path)];
  const body = type ? await fileOf(path) : INDEX;
  if (!body) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, {
    'Content-Type': type ?? TYPES['.html'],
    'Content-Security-Policy': `frame-ancestors ${env.PICKATALE_WEB_ORIGIN}`,
  });
  res.end(body);
}).listen(Number(env.PORT ?? 8080));
```

Install and start either as the [Quickstart](quickstart.md) does, with the same `.env` (add the names yours needs, such as `DIST`, and keep your own start command, with `--env-file=.env` in it). Then register it ([Submitting your app](submission.md)): its configuration JSON is at `/.well-known/lti-configuration.json`, under your `basePath` if you set one.
