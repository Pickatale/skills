// Your own LTI 1.3 tool: only the id_token check, from the SDK.
import { createJwksClient, verifyIdToken } from '@pickatale/apps-sdk/server';

const ISSUER = 'https://teacher-api.pickatale.com';
const jwks = createJwksClient(`${ISSUER}/lti/platform/jwks.json`);

/** The claims of Pickatale's id_token, or an IdTokenError. `nonce` is the one your login sent. */
export async function verifyLaunch(idToken, nonce) {
  const { kid } = JSON.parse(Buffer.from(idToken.split('.')[0], 'base64url').toString());
  return verifyIdToken(idToken, {
    jwks: await jwks.keys(kid), // refetched when Pickatale rotates its key
    issuer: ISSUER,
    clientId: process.env.PICKATALE_CLIENT_ID,
    deploymentId: process.env.PICKATALE_DEPLOYMENT_ID,
    nonce,
  });
}
