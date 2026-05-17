import { SpotifyRepository } from '../services/spotifyRepository';
import { SpotifyService, SpotifyCurrentSong } from '../services/spotifyService';
import { renderNowPlayingPreview } from '../views/preview/renderer';

async function getCurrentSong(env: Env): Promise<SpotifyCurrentSong | null> {
    const repository = new SpotifyRepository(env.aaroncarneiro_tokens);
    const service = new SpotifyService();

    let token = await repository.getAccessToken();

    if (!token) {
        token = await service.fetchToken(repository, env);
    }

    let currentSong = await service.fetchCurrentPlaying(token, env.nowPlayingURI);

    if (!currentSong) {
        token = await service.fetchToken(repository, env);
        currentSong = await service.fetchCurrentPlaying(token, env.nowPlayingURI);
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

    const svg = renderNowPlayingPreview(currentSong, { variant });

    return new Response(svg, {
        headers: { 'Content-Type': 'image/svg+xml' },
    });
}
