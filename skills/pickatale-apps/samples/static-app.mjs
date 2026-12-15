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
