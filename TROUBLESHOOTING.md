# Spotifeed Troubleshooting

## Refresh Token Flow

- If `/refresh-token` redirects to SSO, make sure `enableSSO` is set to `true` and `ssoUri` points at the live SSO worker.
- If the SSO login finishes but the browser does not return to Spotifeed, check the `redirect_uri` value passed to `/login`.
- A successful SSO sign-in should return a short-lived `sso_token` query parameter to the requesting app.

## Authorization Errors

- `401 unauthorized` on `/refresh-token` means the request did not include a valid SSO bearer token or `sso_token` query parameter.
- If the worker falls back to the direct Spotify authorization flow, verify that `enableSSO` is actually enabled in production.
- If Spotify returns an error after the callback, confirm that `clientID`, `clientSecret`, and `redirectUri` still match the Spotify developer app configuration.

## Callback Issues

- The OAuth callback handled by this worker is `/callback`.
- Make sure the redirect URI registered in the Spotify developer dashboard matches the worker callback exactly.
- If the callback route returns `No code received`, the browser did not arrive with a `code` query parameter.

## Health Checks

- `GET /health` only checks that the worker is up.
- `GET /health/details` also checks Spotify connectivity and may return `503` when the external connection needs attention.

## Local Development

- Prefer the same host name everywhere when testing locally; do not mix `localhost` and `127.0.0.1`.
- If generated types are stale after changing bindings, run `npm run cf-typegen`.
