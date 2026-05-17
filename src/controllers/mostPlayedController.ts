import { SpotifyRepository } from '../services/spotifyRepository';
import { SpotifyService } from '../services/spotifyService';
import {
	MostPlayedFilters,
	MostPlayedKind,
	SpotifyAnalyticsService,
} from '../services/spotifyAnalyticsService';

function normalizeMonth(value: string | null): number | undefined {
	if (!value) return undefined;

	const trimmed = value.trim().toLowerCase();
	if (!trimmed) return undefined;

	const monthNames: Record<string, number> = {
		january: 1,
		february: 2,
		march: 3,
		april: 4,
		may: 5,
		june: 6,
		july: 7,
		august: 8,
		september: 9,
		october: 10,
		november: 11,
		december: 12,
	};

	if (monthNames[trimmed]) return monthNames[trimmed];

	const parsed = Number.parseInt(trimmed, 10);
	if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 12) return parsed;

	return undefined;
}

function normalizeKind(value: string | undefined): MostPlayedKind {
	const kind = (value ?? 'tracks').toLowerCase();
	if (kind === 'track' || kind === 'tracks') return 'tracks';
	if (kind === 'album' || kind === 'albums') return 'albums';
	if (kind === 'artist' || kind === 'artists') return 'artists';
	if (kind === 'genre' || kind === 'genres') return 'genres';
	return 'tracks';
}

async function getAccessToken(env: Env): Promise<string> {
	const repository = new SpotifyRepository(env.aaroncarneiro_tokens);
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
	const yearParam = url.searchParams.get('year');
	const monthParam = url.searchParams.get('month');

	const filters: MostPlayedFilters = {};
	if (yearParam) {
		const year = Number.parseInt(yearParam, 10);
		if (!Number.isInteger(year)) {
			return new Response(JSON.stringify({ message: 'Invalid year query parameter.' }), {
				status: 400,
				headers: { 'Content-Type': 'application/json' },
			});
		}
		filters.year = year;
	}

	const month = normalizeMonth(monthParam);
	if (monthParam && !month) {
		return new Response(JSON.stringify({ message: 'Invalid month query parameter.' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		});
	}
	if (month) filters.month = month;

	const token = await getAccessToken(env);
	const analytics = new SpotifyAnalyticsService();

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
