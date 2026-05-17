# AaronCarneiro.com - Spotify API

This repository contains a microservice resposible to perform actions with my Spotify Account, using the Spotify Web API.
It runs as a Cloudflare Worker, that is a serverless compute service, similar to Azure functions or AWS Lambda.

# Preview

![Compact](https://spotify.api.aaroncarneiro.com/now-playing/preview?type=compact)
![Default](https://spotify.api.aaroncarneiro.com/now-playing/preview?v=4)
![Rounded](https://spotify.api.aaroncarneiro.com/now-playing/preview?type=rounded)

## Technologies

- Typescript
- Cloudflare KV
- Cloudflare Workers

## Features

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
