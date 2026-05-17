import { SpotifyRepository } from '../services/spotifyRepository';
import {
	SpotifyConnectionHealth,
	SpotifyService,
} from '../services/spotifyService';

type ApiHealthStatus = 'ok' | 'degraded';

type HealthDetailsPayload = {
	status: ApiHealthStatus;
	service: string;
	timestamp: string;
	spotify: SpotifyConnectionHealth;
};

function jsonResponse(payload: unknown, status = 200): Response {
	return new Response(JSON.stringify(payload), {
		status,
		headers: { 'Content-Type': 'application/json' },
	});
}

export async function healthHandler(request: Request): Promise<Response> {
	if (request.method !== 'GET') {
		return new Response('Method Not Allowed', { status: 405 });
	}

	return jsonResponse({
		status: 'ok',
		service: 'spotify-worker',
		timestamp: new Date().toISOString(),
	});
}

export async function healthDetailsHandler(request: Request, env: Env): Promise<Response> {
	if (request.method !== 'GET') {
		return new Response('Method Not Allowed', { status: 405 });
	}

	const repository = new SpotifyRepository(env.spotifeed_tokens);
	const service = new SpotifyService();
	let spotify: SpotifyConnectionHealth;

	try {
		let token = await repository.getAccessToken();
		if (!token) {
			token = await service.fetchToken(repository, env);
		}
		const nowPlayingURI = `${env.spotifyAPI}/me/player/currently-playing`;
		spotify = await service.checkConnection(token, nowPlayingURI);
	} catch {
		spotify = {
			status: 'needs_attention',
			reachable: false,
			authorized: false,
			httpStatus: null,
			message: 'Unable to validate Spotify connection with the current configuration.',
			recommendedAction: 'Verify worker secrets, then refresh the Spotify token if needed.',
		};
	}

	const overallStatus: ApiHealthStatus = spotify.status === 'ok' ? 'ok' : 'degraded';
	const payload: HealthDetailsPayload = {
		status: overallStatus,
		service: 'spotify-worker',
		timestamp: new Date().toISOString(),
		spotify,
	};

	return jsonResponse(payload, overallStatus === 'ok' ? 200 : 503);
}
