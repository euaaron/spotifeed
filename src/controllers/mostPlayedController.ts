import { SpotifyRepository } from '../services/spotifyRepository';
import { SpotifyService } from '../services/spotifyService';
import {
	MostPlayedFilters,
	MostPlayedKind,
	SpotifyAnalyticsService,
} from '../services/spotifyAnalyticsService';
import { parseMonthParameter, parseYearParameter } from '../utils/validation';
import { badRequestResponse } from '../utils/http';

function normalizeKind(value: string | undefined): MostPlayedKind {
	const kind = (value ?? 'tracks').toLowerCase();
	if (kind === 'track' || kind === 'tracks') return 'tracks';
	if (kind === 'album' || kind === 'albums') return 'albums';
	if (kind === 'artist' || kind === 'artists') return 'artists';
	if (kind === 'genre' || kind === 'genres') return 'genres';
	return 'tracks';
}

async function getAccessToken(env: Env): Promise<string> {
	const repository = new SpotifyRepository(env.spotifeed_tokens);
	const service = new SpotifyService();

	let token = await repository.getAccessToken();

	if (!token) {
		token = await service.fetchToken(repository, env);
	}

	return token;
}

export async function mostPlayedHandler(request: Request, env: Env): Promise<Response> {
	const url = new URL(request.url);
	const segments = url.pathname.split('/').filter(Boolean);
	const kind = normalizeKind(segments[1]);

	const yearResult = parseYearParameter(url.searchParams.get('year'));
	if (!yearResult.valid) return badRequestResponse(yearResult.message);

	const monthResult = parseMonthParameter(url.searchParams.get('month'));
	if (!monthResult.valid) return badRequestResponse(monthResult.message);

	const filters: MostPlayedFilters = {};
	if (yearResult.value !== undefined) filters.year = yearResult.value;
	if (monthResult.value !== undefined) filters.month = monthResult.value;

	const token = await getAccessToken(env);
	const analytics = new SpotifyAnalyticsService(env);

	let items: unknown[] = [];
	switch (kind) {
		case 'tracks':
			items = await analytics.buildMostPlayedTracks(token, filters);
			break;
		case 'albums':
			items = await analytics.buildMostPlayedAlbums(token, filters);
			break;
		case 'artists':
			items = await analytics.buildMostPlayedArtists(token, filters);
			break;
		case 'genres':
			items = await analytics.buildMostPlayedGenres(token, filters);
			break;
	}

	return new Response(
		JSON.stringify({
			kind,
			window: analytics.buildWindowLabel(filters),
			filters,
			items,
		}),
		{
			headers: { 'Content-Type': 'application/json' },
			status: 200,
		},
	);
}
