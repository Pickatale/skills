# Configuration JSON

One document describes your app: an LTI Dynamic Registration client registration (OpenID Connect) with the LTI tool configuration, plus the Pickatale scopes it asks for. The SDK serves it at `/.well-known/lti-configuration.json` from your `listing`. You paste it into **My app submissions** (the document itself: the form does not fetch its URL); a Pickatale admin who adds your app can also read it from its URL. Canvas's LTI 1.3 JSON works too (`title`, `oidc_initiation_url`, `target_link_uri`, `public_jwk_url`).

lti-configuration.json:

```json
{
  "application_type": "web",
  "response_types": ["id_token"],
  "grant_types": ["implicit", "client_credentials"],
  "token_endpoint_auth_method": "private_key_jwt",
  "client_name": "Hello Pickatale",
  "initiate_login_uri": "https://hello.example.com/login",
  "redirect_uris": ["https://hello.example.com/launch"],
  "jwks_uri": "https://hello.example.com/.well-known/jwks.json",
  "logo_uri": "https://hello.example.com/icon.png",
  "policy_uri": "https://hello.example.com/privacy",
  "tos_uri": "https://hello.example.com/terms",
  "contacts": ["help@hello.example.com"],
  "developer_name": "Your company",
  "scope": "",
  "https://purl.imsglobal.org/spec/lti-tool-configuration": {
    "domain": "hello.example.com",
    "target_link_uri": "https://hello.example.com/launch",
    "description": "Says hello to the teacher who opens it, with their class.",
    "claims": ["iss", "sub", "name"],
    "messages": [
      {
        "type": "LtiResourceLinkRequest",
        "target_link_uri": "https://hello.example.com/launch"
      }
    ]
  },
  "https://pickatale.com/apps/scopes": ["books:read", "progress:write"]
}
```

| Field | Required | What Pickatale does with it |
| --- | --- | --- |
| `client_name` | Yes | The app’s name on its card. |
| `initiate_login_uri` | Yes | Where a launch starts (your /login). |
| `redirect_uris` | Yes | Where the id_token may go; the auth request must name one exactly. |
| `jwks_uri` | Yes | Your public keys. |
| `lti-tool-configuration.target_link_uri` | Yes | Your launch URL. |
| `lti-tool-configuration.description` | No | The card’s description. |
| `developer_name` | No | “By …” on the card. |
| `logo_uri` | No | The card’s icon (a square image, 512 px is best). |
| `policy_uri` | No | Your privacy policy, linked from the card. |
| `tos_uri` | No | Your terms. |
| `contacts` | No | The first e-mail address is your support address. |
| `https://pickatale.com/apps/scopes` | No | The bridge scopes the app asks for (see Scopes). None: context only. |
