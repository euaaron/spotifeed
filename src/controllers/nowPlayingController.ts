import { SpotifyRepository } from '../services/spotifyRepository';
import { SpotifyService, SpotifyCurrentSong } from '../services/spotifyService';
import { renderNowPlayingPreview } from '../views/preview/renderer';
import { imageUrlToBase64 } from '../utils/image';

async function getCurrentSong(env: Env): Promise<SpotifyCurrentSong | null> {
    const repository = new SpotifyRepository(env.spotifeed_tokens);
    const service = new SpotifyService();

    let token = await repository.getAccessToken();

    if (!token) {
        token = await service.fetchToken(repository, env);
    }

    const nowPlayingURI = `${env.spotifyAPI}/me/player/currently-playing`;
    let currentSong = await service.fetchCurrentPlaying(token, nowPlayingURI);

    if (!currentSong) {
        token = await service.fetchToken(repository, env);
        currentSong = await service.fetchCurrentPlaying(token, nowPlayingURI);
    }

    return currentSong ?? null;
}

export async function nowPlayingHandler(request: Request, env: Env): Promise<Response> {
    const currentSong = await getCurrentSong(env);

    if (!currentSong) {
        return new Response(
            JSON.stringify({
                message: 'No song currently playing or unable to fetch song details.',
                status: 404,
            }),
            { headers: { 'Content-Type': 'application/json' }, status: 404 },
        );
    }

    return new Response(JSON.stringify({ status: 'Success', ...currentSong }), {
        headers: {
            'Content-Type': 'application/json',
        },
        status: 200,
    });
}

export async function nowPlayingPreviewHandler(request: Request, env: Env): Promise<Response> {
    const currentSong = await getCurrentSong(env);

    if (!currentSong) {
        return new Response(
            `
            <svg width="220" height="50" xmlns="http://www.w3.org/2000/svg">
            </svg>
            `,
            { headers: { 'Content-Type': 'image/svg+xml' } },
        );
    }

    const qs = new URL(request.url).searchParams;
    const variant = qs.get('type') ?? qs.get('variant') ?? 'default';

    let previewSong = currentSong;
    const artUrl = currentSong.album?.art;
    if (artUrl && !artUrl.startsWith('data:')) {
        const dataUrl = await imageUrlToBase64(artUrl);
        if (dataUrl && dataUrl.startsWith('data:')) {
            previewSong = { ...currentSong, album: { ...(currentSong.album ?? {}), art: dataUrl } };
        }
    }

    const svg = renderNowPlayingPreview(previewSong, { variant });

    return new Response(svg, {
        headers: { 'Content-Type': 'image/svg+xml' },
    });
}
