# AaronCarneiro.com - Spotify Worker

This repository contains a microservice resposible to perform actions with my Spotify Account, using the Spotify Web API.
It runs as a Cloudflare Worker, that is a serverless compute service, similar to Azure functions or AWS Lambda.

# Preview

![If you are reading this, I'm not listening to anything at the moment, come back later and check again.](https://spotify.api.aaroncarneiro.com/now-playing/preview)

## Technologies

- Typescript
- Cloudflare KV
- Cloudflare Workers

## Features

- [x] /now-playing - return a json with the current track that I`m listening on Spotify.
- [x] /now-playing/preview - return a SVG image with 220x50 (width x height) containing the album cover, music name and artists name. Clicking the album image will open it on Spotify.
- [ ] /top-tracks - shows the top 10 tracks that I've listened most during the current MONTH.
- [ ] /top-tracks/<YEAR> - shows the top 10 tracks that I've listened most during the desired YEAR.

## Author
<a href="https://github.com/euaaron" target="_blank">
  <figure>
    <img src="https://github.com/euaaron.png" title="Aaron Carneiro" width="96" alt="An image of Aaron, a white brazilian man in black shirt, with black hair and a black background. A blue light touches the left side of his face and a red light the right side of his cheeks and neck. He has a short beard around his face and a gentle smile while with a serene expression showing confidence and determination." />
    <br/>
    <figcaption>Aaron Carneiro</figcaption>
  </figure>
</a>
