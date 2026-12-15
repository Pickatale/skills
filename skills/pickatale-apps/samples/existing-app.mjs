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
