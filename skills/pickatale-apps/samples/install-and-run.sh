# 1. The SDK: one package, no dependencies (Node 22 or later).
npm install https://app.pickatale.com/sdk/pickatale-apps-sdk-1.0.0.tgz

# 2. Next to server.mjs and index.html, start your app with your registration's IDs.
export PICKATALE_CLIENT_ID="your Client ID" PICKATALE_DEPLOYMENT_ID="your Deployment ID"
export SESSION_SECRET="$(openssl rand -base64 32)"
APP_URL=http://localhost:8080 PICKATALE_ISSUER=https://teacher-api.pickatale.com PICKATALE_WEB_ORIGIN=https://app.pickatale.com \
  node server.mjs
