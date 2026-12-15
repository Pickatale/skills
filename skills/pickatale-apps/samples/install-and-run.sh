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
