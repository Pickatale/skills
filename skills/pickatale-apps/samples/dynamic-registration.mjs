// LTI Dynamic Registration: Pickatale's admin gives your /register URL, and your app registers itself.
import { createServer } from 'node:http';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createPickataleApp } from '@pickatale/apps-sdk/server';

const env = process.env;
const FILE = './registration.json';
const saved = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {};

const pickatale = createPickataleApp({
  appUrl: env.APP_URL,
  issuer: env.PICKATALE_ISSUER,
  frontendOrigin: env.PICKATALE_WEB_ORIGIN, // the only page that may frame your app
  clientId: () => saved.clientId, // read on every sign-in: empty until the app has registered
  deploymentId: () => saved.deploymentId,
  sessionSecret: env.SESSION_SECRET,
  toolKeyFile: './data/key.json',
  listing: {
    name: env.APP_NAME ?? 'Hello Pickatale',
    developer: env.APP_DEVELOPER, // the card's "By …": the name its owner gives, or nobody's
    scopes: ['books:read'],
  },
  // Kept once made: a second /register is refused, unless you start with allowReRegistration: true.
  onRegistered: ({ clientId, deploymentId }) => {
    Object.assign(saved, { clientId, deploymentId });
    writeFileSync(FILE, JSON.stringify(saved));
  },
});

const PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Hello Pickatale</title>
<script src="/pickatale-apps-sdk.js"></script></head><body><h1 id="hello">Open this app from Pickatale.</h1>
<script type="module">
  if (pickatale.session.signedIn()) {
    const me = await (await pickatale.session.fetch('/api/me')).json();
    document.getElementById('hello').textContent = \`Hello, \${me.user.name ?? 'there'}!\`;
  }
</script></body></html>`;

createServer(async (req, res) => {
  // Sign in with Pickatale, /register for Dynamic Registration, and the browser SDK.
  if (await pickatale.handle(req, res)) {
    return;
  }
  if (req.url === '/api/me') {
    const launch = pickatale.launchOf(req);
    res.writeHead(launch ? 200 : 401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(launch ?? { error: 'Open this app from Pickatale.' }));
    return;
  }
  // Your page: where a verified launch lands.
  if (req.url === '/' || req.url?.startsWith('/?')) {
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': `frame-ancestors ${env.PICKATALE_WEB_ORIGIN}`,
    });
    res.end(PAGE);
    return;
  }
  res.writeHead(404).end();
}).listen(Number(env.PORT ?? 8080));
