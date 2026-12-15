// Without the SDK: your server calls Pickatale with Node 22 and nothing else.
import { createSign, randomUUID } from 'node:crypto';

const API = 'https://teacher-api.pickatale.com'; // the `iss` of your launches

const base64url = (value) =>
  Buffer.from(typeof value === 'string' ? value : JSON.stringify(value)).toString('base64url');

/** 1. A client assertion (RFC 7523): a JWT signed with the private key behind your registered JWKS. */
export function clientAssertion({ clientId, privateKey, kid, tokenUrl }) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url({ alg: 'RS256', typ: 'JWT', kid });
  const claims = base64url({
    iss: clientId,
    sub: clientId,
    aud: tokenUrl,
    iat: now,
    exp: now + 300, // at most 5 minutes
    jti: randomUUID(), // a new one every time
  });
  const signature = createSign('RSA-SHA256')
    .update(`${header}.${claims}`)
    .sign(privateKey, 'base64url');
  return `${header}.${claims}.${signature}`;
}

/** 2. A service token (an hour) for the scopes your registration declares. */
export async function serviceToken({ api = API, clientId, privateKey, kid, scopes }) {
  const tokenUrl = `${api}/lti/platform/token`;
  const response = await fetch(tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_assertion_type: 'urn:ietf:params:oauth:client-assertion-type:jwt-bearer',
      client_assertion: clientAssertion({ clientId, privateKey, kid, tokenUrl }),
      scope: scopes.join(' '),
    }),
  });
  const body = await response.json();
  if (!response.ok) {
    throw new Error(`${body.error}: ${body.error_description}`);
  }
  return body.access_token;
}

/**
 * 3. A bridge method from your server (the REST API), as the teacher whose launch
 * carried `sub`. assignments.create answers { requestId, expiresAt }: the teacher
 * confirms it in Pickatale the next time they open your app.
 */
export async function call(method, params, { api = API, token, teacher, classId }) {
  const response = await fetch(`${api}/apps/api/v1/${method}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'Pickatale-User': teacher,
      ...(classId ? { 'Pickatale-Class': classId } : {}),
    },
    body: JSON.stringify(params),
  });
  const body = await response.json();
  if (body.error) {
    throw Object.assign(new Error(body.error.message), {
      code: body.error.code,
      status: response.status,
    });
  }
  return body.result ?? body.pending;
}

/** 4. LTI Advantage NRPS: a class's members, from the launch's namesroleservice claim. */
export async function members(membershipsUrl, token) {
  const response = await fetch(membershipsUrl, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.ims.lti-nrps.v2.membershipcontainer+json',
    },
  });
  if (!response.ok) {
    throw new Error(`NRPS answered ${response.status}`);
  }
  return (await response.json()).members;
}

/** 5. LTI Advantage AGS: a line item in the class (the endpoint claim's lineitems URL). */
export async function lineItem(lineItemsUrl, token, { label, scoreMaximum }) {
  const response = await fetch(lineItemsUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/vnd.ims.lis.v2.lineitem+json',
    },
    body: JSON.stringify({ label, scoreMaximum }),
  });
  if (!response.ok) {
    throw new Error(`AGS answered ${response.status}`);
  }
  return (await response.json()).id; // the line item's URL
}

/** 6. A pupil's score on it (their user_id from NRPS, the sub of their own launch). */
export async function score(lineItemUrl, token, { userId, scoreGiven, scoreMaximum }) {
  const response = await fetch(`${lineItemUrl}/scores`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/vnd.ims.lis.v1.score+json',
    },
    body: JSON.stringify({
      userId,
      scoreGiven,
      scoreMaximum,
      activityProgress: 'Completed',
      gradingProgress: 'FullyGraded',
      timestamp: new Date().toISOString(),
    }),
  });
  if (!response.ok) {
    throw new Error(`AGS answered ${response.status}`);
  }
}
