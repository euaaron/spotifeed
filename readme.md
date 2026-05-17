# Spotifeed

`API` `Cloudflare Worker` `Spotify Web API` `Typescript`

This repository was created as a personal project to create a bridge between my Spotify account, using the Spotify Web API, and my personal projects. This way I can display my Spotify data in different projects without having to rewrite it.

It was initially created as a node.js express server, but now I have fully converted  it to a Cloudflare Worker, a free serverless compute service, similar to Azure functions or AWS Lambda, provided by Cloudflare.

## Dependencies

- Typescript
- Wrangler

A Cloudflare account is also needed so you can deploy the worker.

## Preview

I have created a Now Playing SVG "badge" to preview the current song I am listening on Spotify, so I can display on Markdown files like this one.

> If you can't see the preview bellow, it is because I am not listening to anything at the moment.

The current available preview types are:

![Default](https://spotify.api.aaroncarneiro.com/now-playing/preview?v=4)
```md
![Default](https://<YOUR_DOMAIN>/now-playing/preview?v=1)
```
> This `?v=1` is a workaround to bypass GitHub image caching and display the badge with the newest data. Do it on websites that force caching images, so your badge is always updated. **- Variants don't need it because the query `?type=<variant>` is enough to do the trick.**

![Square](https://spotify.api.aaroncarneiro.com/now-playing/preview?type=square)
```md
![Square variant](https://<YOUR_DOMAIN>/now-playing/preview?type=square)
```

![Rounded](https://spotify.api.aaroncarneiro.com/now-playing/preview?type=rounded)
```md
![Rounded variant](https://<YOUR_DOMAIN>/now-playing/preview?type=rounded)
```


> Unfortunately, when displaying on GitHub's markdown, sometimes the badge may not render the album cover image... but you can still use this badge on html files, or create your own using the data from `/now-playing` route.

## Usage

### Environment Variables

Copy `wrangler.example.jsonc` to `wrangler.jsonc` and fill in your real values. Do not commit `wrangler.jsonc` — it is ignored by this repository. Check https://developers.cloudflare.com/workers/wrangler/configuration/#environment-variables for more information regarding how Cloudflare Worker variables work.

#### Local Variables

Before getting started you will need to setup a few environment variables on Cloudflare and create a Spotify app at https://developer.spotify.com/.

- `spotifyAPI`: base Spotify Web API URL (default: `https://api.spotify.com/v1`).
- `spotifyAuth`: Spotify auth token endpoint (default: `https://accounts.spotify.com/api/token`).

#### Cloudflare Secrets Store

Those are top secret environment variables that we should store at Cloudflare Secrets Store. The app will get the values async from there, avoiding exposing them publicly.

- `clientID`: Spotify client id.
- `clientSecret`: Spotify client secret.
- `redirectUri`: Redirect URI registered in your Spotify app.
- `refreshToken`: Spotify refresh token.

> To get the refresh token, simply fill all other environment variables, deploy the application and go to <YOUR_SPOTIFEED_URL>/refresh-token. Copy the refresh token value, go to Cloudflare Secrets Store, create a new secret with the name `refreshToken` and paste the value there.

#### Local config file

1. Copy `wrangler.example.jsonc` to `wrangler.jsonc`:

```
cp wrangler.example.jsonc wrangler.jsonc
```

2. Fill `wrangler.jsonc` with your real `kv` ids, `secrets_store_secrets.store_id` and any other sensitive values.

3. Never commit `wrangler.jsonc` — it's already added to `.gitignore`.

### Routes

- [x] /now-playing - return a json with the current track that I`m listening on Spotify.
- [x] /now-playing/preview - return a SVG image with 220x50 (width x height) containing the album cover, music name and artists name. Clicking the album image will open it on Spotify.
- [x] /most-played/tracks?year=2026&month=april - return my most played tracks ordered from most listened to less, filtered by year and/or month when provided.
- [x] /most-played/albums - return my most played albums ordered from most listened to less.
- [x] /most-played/artists - return my most played artists ordered from most listened to less.
- [x] /most-played/genres - return my most played genres ordered from most listened to less.


## Author
<a href="https://github.com/euaaron" target="_blank">
  <figure>
    <img src="https://github.com/euaaron.png" title="Aaron Carneiro" width="96" alt="An image of Aaron, a white brazilian man in black shirt, with black hair and a black background. A blue light touches the left side of his face and a red light the right side of his cheeks and neck. He has a short beard around his face and a gentle smile while with a serene expression showing confidence and determination." />
    <br/>
    <figcaption>Aaron Carneiro</figcaption>
  </figure>
</a>
