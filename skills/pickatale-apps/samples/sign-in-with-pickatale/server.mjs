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
