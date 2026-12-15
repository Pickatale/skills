# Without the SDK (REST, LTI Advantage)

Everything the SDK does is plain HTTP. Sign in with any LTI 1.3 library (the endpoints are in the LTI 1.3 reference), and from your server use a service token: the bridge's data methods over a REST API, and LTI Advantage's Names and Role Provisioning (NRPS) and Assignment and Grade Services (AGS). Each call acts for one teacher who opened your app and allowed the scope, with the same checks, limits and answers as the bridge.

## 1. A service token

Post `grant_type=client_credentials` to `https://teacher-api.pickatale.com/lti/platform/token` with a client assertion (RFC 7523): a JWT your server signs with a key of your registered JWKS, `iss` and `sub` your Client ID, `aud` the token URL, `exp` at most 5 minutes ahead and a new `jti` each time. Ask for the scopes you need, space-separated: Pickatale gives those your registration declares (NRPS needs `roster:read`, AGS `progress:write`). The token lasts an hour; ask again after. The SDK's `serviceToken()` does this for you.

## 2. The bridge's data methods (REST)

`POST https://teacher-api.pickatale.com/apps/api/v1/<method>` with the method's params as JSON, `Authorization: Bearer <token>`, `Pickatale-User: <sub>` (the teacher you act for: the `sub` of their launch) and, where a class matters, `Pickatale-Class: <context id>`. The answer is the bridge's: `{ result }` (200), or `{ error: { code, message } }` with the status below. The token must carry the method's scope (as written, such as `roster:read`), and the teacher must have allowed it. Calls count against the same 120 a minute per teacher as the bridge's.

| Method | Scope | Params (JSON body) |
| --- | --- | --- |
| `context.get` | none | `none` |
| `classes.list` | `classes:read` | `none` |
| `roster.list` | `roster:read` | `{ classId }` |
| `assignments.create` | `assignments:write` | `{ classId, bookIds, dueDate?, title?, pupilIds? }` |
| `assignments.list` | `assignments:read` | `{ classId }` |
| `progress.report` | `progress:write` | `{ activity, score, maxScore, completed, pupilId? }` |

`assignments.create` never assigns by itself: it answers 202 with `{ pending: { requestId, expiresAt } }`, and Pickatale asks the teacher in its own dialog the next time they open your app (within 24 hours; at most 5 requests wait at once, the same request twice is one). `assignments.list` shows the assignment once they press Assign. `books.search` and the page methods (the reader, toasts, the frame's size and address) run in the frame only: a search there judges the teacher's library with their own sign-in. The whole API, generated from the same contract, is an OpenAPI 3.1 document: `https://teacher-api.pickatale.com/apps/api/v1/openapi.json`.

| Status | Code | When |
| --- | --- | --- |
| 401 | `refused` | No service token, or one expired or unknown (with WWW-Authenticate). |
| 404 | `unknown_method` | No such method in this version. |
| 400 | `invalid_params` | The params do not fit the method: its row above says what it takes. |
| 403 | `scope_not_declared` | Your registration does not ask for the method’s scope. |
| 403 | `consent_required` | The teacher has not allowed the scope (yet): Pickatale asks again next time. |
| 429 | `rate_limited` | Too many calls this minute. |
| 404 | `not_found` | No such class, book or assignment for this teacher. |
| 403 | `refused` | Not now: a second request while one waits, a second rating in one visit, or a method a pupil's launch may not call (“Not for pupils”). |
| 502 | `failed` | Pickatale could not do it; try again later. |

## 3. LTI Advantage: NRPS and AGS

A teacher's launch carries the services' URLs for its class when your registration declares their scopes: the `namesroleservice` claim (`context_memberships_url`, scope `https://purl.imsglobal.org/spec/lti-nrps/scope/contextmembership.readonly`) and the AGS `endpoint` claim (`lineitems`, scopes `https://purl.imsglobal.org/spec/lti-ags/scope/lineitem`, `https://purl.imsglobal.org/spec/lti-ags/scope/lineitem.readonly`, `https://purl.imsglobal.org/spec/lti-ags/scope/score`). NRPS lists the class's teachers and pupils by your app's ids (each the `sub` of their own launch), pupils by first name and last initial, in pages (`limit`, `Link: rel="next"`). An AGS score files a pupil's result for the class, as `progress.report` does: teachers see it on your app's card and their class.

## Samples

Node 22 with no packages: a client assertion, a token, a REST method, NRPS members, an AGS line item and a score.

pickatale.mjs (Node 22, no packages):

```js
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
```

The same token and a method with curl and openssl:

Shell (curl and openssl):

```sh
# Without the SDK, with curl and openssl: a service token, then a bridge method as a teacher.
# KEY_FILE: your private key (PEM) behind your registered JWKS, KID its key id.
API='https://teacher-api.pickatale.com' # the iss of your launches
b64url() { openssl base64 -A | tr '+/' '-_' | tr -d '='; }

NOW=$(date +%s)
HEADER=$(printf '{"alg":"RS256","typ":"JWT","kid":"%s"}' "$KID" | b64url)
CLAIMS=$(printf '{"iss":"%s","sub":"%s","aud":"%s","iat":%s,"exp":%s,"jti":"%s"}' \
  "$CLIENT_ID" "$CLIENT_ID" "$API/lti/platform/token" "$NOW" "$((NOW + 300))" "$(openssl rand -hex 16)" | b64url)
SIGNATURE=$(printf '%s.%s' "$HEADER" "$CLAIMS" | openssl dgst -sha256 -sign "$KEY_FILE" -binary | b64url)

TOKEN=$(curl -sf "$API/lti/platform/token" \
  -d grant_type=client_credentials \
  -d client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer \
  -d client_assertion="$HEADER.$CLAIMS.$SIGNATURE" \
  --data-urlencode "scope=classes:read roster:read" |
  sed -E 's/.*"access_token":"([^"]+)".*/\1/')

# TEACHER_SUB: the sub of the teacher's launch of your app.
curl -s "$API/apps/api/v1/classes.list" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Pickatale-User: $TEACHER_SUB" \
  -H 'Content-Type: application/json' \
  -d '{}'
```

In Python, PyLTI1.3 signs teachers in and calls NRPS and AGS with this configuration (`ToolConfJsonFile`):

config.json for PyLTI1.3:

```json
{
  "https://teacher-api.pickatale.com": [
    {
      "default": true,
      "client_id": "your Client ID",
      "auth_login_url": "https://teacher-api.pickatale.com/lti/platform/auth",
      "auth_token_url": "https://teacher-api.pickatale.com/lti/platform/token",
      "key_set_url": "https://teacher-api.pickatale.com/lti/platform/jwks.json",
      "private_key_file": "private.key",
      "public_key_file": "public.key",
      "deployment_ids": ["your Deployment ID"]
    }
  ]
}
```
