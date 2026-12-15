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
