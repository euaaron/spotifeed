# Spotifeed

`API` `Cloudflare Worker` `Spotify Web API` `TypeScript`

![GitHub](https://img.shields.io/github/license/euaaron/spotifeed?style=flat-square)

Spotifeed is a Cloudflare Worker that exposes Spotify data through a small HTTP API. It was built to bridge a Spotify account with other personal projects so the same data can be reused without reimplementing the Spotify integration each time.

## Overview

- API worker: exposes Spotify playback and history data for other apps.
- Standard routes: keeps the refresh-token flow and callback route simple and explicit.
- Optional SSO gate: can require a short-lived token from the SSO worker before opening the refresh-token flow.
- Storage: Cloudflare KV and Secrets Store bindings for tokens, client credentials, and configuration.
- Deployment target: Cloudflare Workers, not a traditional Node.js server.

## Quickstart

1. Install dependencies.

```bash
npm install
```

2. Copy the example worker config.

```bash
cp wrangler.example.jsonc wrangler.jsonc
```

3. Fill in the Cloudflare and Spotify values in `wrangler.jsonc`.

- KV namespace binding: `spotifeed_tokens`
- Secrets Store bindings: `clientID`, `clientSecret`, `refreshToken`, `redirectUri`
- Public vars: `spotifyAPI`, `spotifyAuth`

4. Configure the Spotify app redirect URI.

- The OAuth callback handled by this worker is `/callback`.

5. Keep the real `wrangler.jsonc` local.

- The example config is safe to commit.
- The real config should stay out of version control.

## Configuration

- `spotifeed_tokens`: KV namespace used for optional scope overrides and small bits of state.
- `clientID`, `clientSecret`, `refreshToken`, `redirectUri`: Spotify credential bindings.
- `spotifyAPI` and `spotifyAuth`: public configuration values.
- `ssoUri`: SSO base URL used when SSO protection is enabled.
- `enableSSO`: when `true`, `/refresh-token` requires an SSO token first.

## Authentication Flow

Spotifeed uses the Spotify authorization code flow to generate a refresh token.

1. Open `/refresh-token` after setting `clientID`, `clientSecret`, and `redirectUri`.
2. If SSO is enabled and no token is supplied, the worker sends the browser to `ssoUri/login?redirect_uri=<current_url>`.
3. After a successful SSO sign-in, the login page returns to the requesting app with a short-lived `sso_token` query parameter.
4. The `/callback` route exchanges the authorization code for tokens.
5. Copy the refresh token and store it in Cloudflare Secrets Store as `SPOTIFY_REFRESH_TOKEN`.

The worker requests the following Spotify scopes by default:

- `user-read-currently-playing`
- `user-read-playback-state`
- `user-read-recently-played`

If you want to override the requested scopes without changing code, set the `spotify_scopes` key in the `spotifeed_tokens` KV namespace to a space or comma-separated list of scopes before opening `/refresh-token`.

## API

The root path serves Swagger UI. The OpenAPI document is available at `/openapi.json`.

| Method | Route                      | Notes                                                                 |
| -----: | :------------------------- | :-------------------------------------------------------------------- |
|    GET | /health                    | Basic API availability check.                                         |
|    GET | /health/details            | Availability check plus Spotify connection status.                    |
|    GET | /now-playing               | Returns the current track as JSON, or `404` if nothing is playing.    |
|    GET | /now-playing/preview       | Returns an SVG badge for the current track.                           |
|    GET | /most-played               | Returns the most played tracks by default.                            |
|    GET | /most-played/tracks        | Returns the most played tracks.                                       |
|    GET | /most-played/albums        | Returns the most played albums.                                       |
|    GET | /most-played/artists       | Returns the most played artists.                                      |
|    GET | /most-played/genres        | Returns the most played genres.                                       |
|    GET | /refresh-token             | Starts the Spotify auth flow and optionally requires SSO first.       |
|    GET | /callback                  | Exchanges the authorization code for Spotify tokens.                  |

### Query Parameters

- `year`: optional integer filter for most-played routes.
- `month`: optional month filter for most-played routes. It accepts a month name such as `april` or a number from `1` to `12`.

### Now Playing Badge

The preview badge is meant for Markdown and HTML embeds.

```md
![Default](https://<YOUR_DOMAIN>/now-playing/preview?v=1)
![Square](https://<YOUR_DOMAIN>/now-playing/preview?type=square)
![Rounded](https://<YOUR_DOMAIN>/now-playing/preview?type=rounded)
```

The `?v=1` cache-busting query string is useful for hosts that aggressively cache images, such as GitHub README rendering.

## Notes

- If no track is currently playing, `/now-playing` returns `404` and `/now-playing/preview` returns an empty SVG.
- If SSO is enabled, `/refresh-token` accepts either `Authorization: Bearer <token>` or `?sso_token=`.

## Troubleshooting

See [TROUBLESHOOTING.md](TROUBLESHOOTING.md).

## Deploy

```bash
npm run deploy
```

## Notes

- The worker is built for Cloudflare Workers, not a traditional Node.js server.
- If no track is currently playing, `/now-playing` returns `404` and `/now-playing/preview` returns an empty SVG.

## License and Support

Spotifeed is licensed under the MIT License. See [LICENSE](LICENSE) for the full text.

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

This project is not affiliated with Spotify, but any contributions should respect Spotify's terms and conditions and the Spotify developer policy.

## Author

<table>
    <tr>
        <td align="center">
            <a href="https://github.com/euaaron">
                <img src="https://github.com/euaaron.png?size=100" alt="Aaron Carneiro"/>
            </a>
            <br/>
            <img src="https://spotify.api.aaroncarneiro.com/now-playing/preview?type=rounded&v=1" alt="Now Listening"/>
        </td>
    </tr>
</table>
