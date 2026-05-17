
export type MostPlayedKind = 'tracks' | 'albums' | 'artists' | 'genres';

export type MostPlayedFilters = {
	year?: number;
	month?: number;
};

export type TrackHistoryItem = {
	artists: { name: string; href: string }[];
	title: string;
	album: {
		art: string;
		name: string;
	};
	duration: number;
	previewUrl?: string | null;
	links: {
		href: string;
		spotify: string;
	};
};

export type MostPlayedTrackItem = TrackHistoryItem & {
	playCount: number;
	firstPlayedAt: string;
	lastPlayedAt: string;
	popularity?: number;
};

export type MostPlayedAlbumItem = {
	name: string;
	art?: string;
	artists: { name: string; href: string }[];
	links?: { href: string; spotify: string };
	playCount: number;
	firstPlayedAt: string;
	lastPlayedAt: string;
	tracks: { title: string; href: string }[];
};

export type MostPlayedArtistItem = {
	name: string;
	href: string;
	genres: string[];
	art?: string;
	playCount: number;
	firstPlayedAt: string;
	lastPlayedAt: string;
};

export type MostPlayedGenreItem = {
	name: string;
	playCount: number;
	artists: { name: string; href: string }[];
	firstPlayedAt: string;
	lastPlayedAt: string;
};

type SpotifyRecentPlayTrack = {
	id: string;
	name: string;
	href: string;
	uri: string;
	preview_url: string | null;
	external_urls: { spotify: string };
	duration_ms: number;
	popularity?: number;
	artists: {
		id?: string;
		name: string;
		external_urls: { spotify: string };
	}[];
	album: {
		id?: string;
		name: string;
		href?: string;
		external_urls?: { spotify: string };
		images: { url: string }[];
	};
};

type SpotifyRecentPlay = {
	track: SpotifyRecentPlayTrack;
	played_at: string;
};

type SpotifyRecentlyPlayedResponse = {
	href: string;
	limit: number;
	next: string | null;
	cursors: { after?: string; before?: string };
	total: number;
	items: SpotifyRecentPlay[];
};

type SpotifyArtist = {
	id: string;
	name: string;
	href: string;
	external_urls: { spotify: string };
	genres: string[];
	images: { url: string }[];
};

type SpotifyArtistsResponse = {
	artists: SpotifyArtist[];
};

const recentlyPlayedURI = 'https://api.spotify.com/v1/me/player/recently-played';
const artistsByIdsURI = 'https://api.spotify.com/v1/artists';

function buildPlayWindowLabel(filters: MostPlayedFilters): string {
	const parts: string[] = [];
	if (filters.year) parts.push(String(filters.year));
	if (filters.month) parts.push(`month ${filters.month}`);
	return parts.length ? parts.join(' / ') : 'all time';
}

function toDate(playedAt: string): Date {
	return new Date(playedAt);
}

function matchesFilters(playedAt: string, filters: MostPlayedFilters): boolean {
	const date = toDate(playedAt);
	if (filters.year && date.getUTCFullYear() !== filters.year) return false;
	if (filters.month && date.getUTCMonth() + 1 !== filters.month) return false;
	return true;
}

function trackKey(track: SpotifyRecentPlayTrack): string {
	return track.id || track.uri || track.name;
}

function albumKey(track: SpotifyRecentPlayTrack): string {
	return track.album.id || track.album.href || track.album.external_urls?.spotify || track.album.name;
}

function artistKey(artist: { id?: string; name: string; external_urls: { spotify: string } }): string {
	return artist.id || artist.external_urls.spotify || artist.name;
}

async function fetchJson<T>(url: string, accessToken: string): Promise<T> {
	const response = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
	if (!response.ok) {
		throw new Error(`Spotify request failed with status ${response.status} for ${url}`);
	}
	return response.json<T>();
}

function mapTrack(track: SpotifyRecentPlayTrack): TrackHistoryItem {
	const firstImage = track.album.images?.[0]?.url;
	return {
		artists: track.artists.map((artist) => ({ name: artist.name, href: artist.external_urls.spotify })),
		title: track.name,
		album: {
			art: firstImage ? firstImage : '',
			name: track.album.name,
		},
		duration: track.duration_ms,
		links: {
			href: track.external_urls.spotify,
			spotify: track.uri,
		},
		previewUrl: track.preview_url,
	};
}

async function embedTrackArt(item: TrackHistoryItem): Promise<TrackHistoryItem> {
	return item;
}

export class SpotifyAnalyticsService {
	async fetchAccessiblePlayHistory(accessToken: string): Promise<SpotifyRecentPlay[]> {
		const items: SpotifyRecentPlay[] = [];
		let cursorBefore: string | undefined;
		let pageCount = 0;

		while (pageCount < 200) {
			const url = new URL(recentlyPlayedURI);
			url.searchParams.set('limit', '50');
			if (cursorBefore) url.searchParams.set('before', cursorBefore);

			const response = await fetchJson<SpotifyRecentlyPlayedResponse>(url.toString(), accessToken);
			if (!response.items.length) break;

			items.push(...response.items);

			if (!response.next) break;

			const oldestItem = response.items[response.items.length - 1];
			const oldestPlayedAt = oldestItem?.played_at;
			if (!oldestPlayedAt) break;
			cursorBefore = String(Date.parse(oldestPlayedAt));
			pageCount += 1;
		}

		return items;
	}

	async fetchArtistsByIds(accessToken: string, artistIds: string[]): Promise<SpotifyArtist[]> {
		const uniqueIds = [...new Set(artistIds)].filter(Boolean);
		const artists: SpotifyArtist[] = [];

		for (let index = 0; index < uniqueIds.length; index += 50) {
			const batch = uniqueIds.slice(index, index + 50);
			if (!batch.length) continue;

			const url = new URL(artistsByIdsURI);
			url.searchParams.set('ids', batch.join(','));

			const response = await fetchJson<SpotifyArtistsResponse>(url.toString(), accessToken);
			artists.push(...response.artists.filter(Boolean));
		}

		return artists;
	}

	async buildMostPlayedTracks(accessToken: string, filters: MostPlayedFilters): Promise<MostPlayedTrackItem[]> {
		const plays = await this.fetchAccessiblePlayHistory(accessToken);
		const grouped = new Map<string, { item: TrackHistoryItem; playCount: number; firstPlayedAt: string; lastPlayedAt: string; popularity?: number }>();

		for (const play of plays) {
			if (!matchesFilters(play.played_at, filters)) continue;
			const key = trackKey(play.track);
			const existing = grouped.get(key);
			const item = await embedTrackArt(mapTrack(play.track));

			if (!existing) {
				grouped.set(key, {
					item,
					playCount: 1,
					firstPlayedAt: play.played_at,
					lastPlayedAt: play.played_at,
					popularity: play.track.popularity,
				});
				continue;
			}

			existing.playCount += 1;
			if (Date.parse(play.played_at) < Date.parse(existing.firstPlayedAt)) existing.firstPlayedAt = play.played_at;
			if (Date.parse(play.played_at) > Date.parse(existing.lastPlayedAt)) existing.lastPlayedAt = play.played_at;
		}

		return [...grouped.values()]
			.sort((left, right) => right.playCount - left.playCount || Date.parse(right.lastPlayedAt) - Date.parse(left.lastPlayedAt))
			.map((entry) => ({
				...entry.item,
				playCount: entry.playCount,
				firstPlayedAt: entry.firstPlayedAt,
				lastPlayedAt: entry.lastPlayedAt,
				popularity: entry.popularity,
			}));
	}

	async buildMostPlayedAlbums(accessToken: string, filters: MostPlayedFilters): Promise<MostPlayedAlbumItem[]> {
		const plays = await this.fetchAccessiblePlayHistory(accessToken);
		const grouped = new Map<string, MostPlayedAlbumItem>();

		for (const play of plays) {
			if (!matchesFilters(play.played_at, filters)) continue;
			const key = albumKey(play.track);
			const imageUrl = play.track.album.images?.[0]?.url;
			const existing = grouped.get(key);
			const currentTrack = {
				title: play.track.name,
				href: play.track.external_urls.spotify,
			};

			if (!existing) {
				grouped.set(key, {
					name: play.track.album.name,
					art: imageUrl,
					artists: play.track.artists.map((artist) => ({ name: artist.name, href: artist.external_urls.spotify })),
					links: {
						href: play.track.album.external_urls?.spotify || play.track.external_urls.spotify,
						spotify: play.track.album.external_urls?.spotify || play.track.uri,
					},
					playCount: 1,
					firstPlayedAt: play.played_at,
					lastPlayedAt: play.played_at,
					tracks: [currentTrack],
				});
				continue;
			}

			existing.playCount += 1;
			if (Date.parse(play.played_at) < Date.parse(existing.firstPlayedAt)) existing.firstPlayedAt = play.played_at;
			if (Date.parse(play.played_at) > Date.parse(existing.lastPlayedAt)) existing.lastPlayedAt = play.played_at;
			existing.tracks.push(currentTrack);
		}

		return [...grouped.values()]
			.sort((left, right) => right.playCount - left.playCount || Date.parse(right.lastPlayedAt) - Date.parse(left.lastPlayedAt));
	}

	async buildMostPlayedArtists(accessToken: string, filters: MostPlayedFilters): Promise<MostPlayedArtistItem[]> {
		const plays = await this.fetchAccessiblePlayHistory(accessToken);
		const artistIds = plays
			.filter((play) => matchesFilters(play.played_at, filters))
			.flatMap((play) => play.track.artists.map((artist) => artist.id).filter((id): id is string => Boolean(id)));

		const artistDetails = await this.fetchArtistsByIds(accessToken, artistIds);
		const detailsById = new Map(artistDetails.map((artist) => [artist.id, artist]));
		const grouped = new Map<string, MostPlayedArtistItem>();

		for (const play of plays) {
			if (!matchesFilters(play.played_at, filters)) continue;
			for (const artist of play.track.artists) {
				const key = artistKey(artist);
				const detail = artist.id ? detailsById.get(artist.id) : undefined;
				const existing = grouped.get(key);

				if (!existing) {
					grouped.set(key, {
						name: detail?.name || artist.name,
						href: detail?.external_urls.spotify || artist.external_urls.spotify,
						genres: detail?.genres || [],
						art: detail?.images?.[0]?.url,
						playCount: 1,
						firstPlayedAt: play.played_at,
						lastPlayedAt: play.played_at,
					});
					continue;
				}

				existing.playCount += 1;
				if (Date.parse(play.played_at) < Date.parse(existing.firstPlayedAt)) existing.firstPlayedAt = play.played_at;
				if (Date.parse(play.played_at) > Date.parse(existing.lastPlayedAt)) existing.lastPlayedAt = play.played_at;
			}
		}

		return [...grouped.values()]
			.sort((left, right) => right.playCount - left.playCount || Date.parse(right.lastPlayedAt) - Date.parse(left.lastPlayedAt));
	}

	async buildMostPlayedGenres(accessToken: string, filters: MostPlayedFilters): Promise<MostPlayedGenreItem[]> {
		const plays = await this.fetchAccessiblePlayHistory(accessToken);
		const artistIds = plays
			.filter((play) => matchesFilters(play.played_at, filters))
			.flatMap((play) => play.track.artists.map((artist) => artist.id).filter((id): id is string => Boolean(id)));

		const artistDetails = await this.fetchArtistsByIds(accessToken, artistIds);
		const detailsById = new Map(artistDetails.map((artist) => [artist.id, artist]));
		const grouped = new Map<string, MostPlayedGenreItem>();

		for (const play of plays) {
			if (!matchesFilters(play.played_at, filters)) continue;
			for (const artist of play.track.artists) {
				const detail = artist.id ? detailsById.get(artist.id) : undefined;
				if (!detail?.genres?.length) continue;

				for (const genre of detail.genres) {
					const existing = grouped.get(genre);
					if (!existing) {
						grouped.set(genre, {
							name: genre,
							playCount: 1,
							artists: [{ name: detail.name, href: detail.external_urls.spotify }],
							firstPlayedAt: play.played_at,
							lastPlayedAt: play.played_at,
						});
						continue;
					}

					existing.playCount += 1;
					if (!existing.artists.some((entry) => entry.href === detail.external_urls.spotify)) {
						existing.artists.push({ name: detail.name, href: detail.external_urls.spotify });
					}
					if (Date.parse(play.played_at) < Date.parse(existing.firstPlayedAt)) existing.firstPlayedAt = play.played_at;
					if (Date.parse(play.played_at) > Date.parse(existing.lastPlayedAt)) existing.lastPlayedAt = play.played_at;
				}
			}
		}

		return [...grouped.values()]
			.sort((left, right) => right.playCount - left.playCount || Date.parse(right.lastPlayedAt) - Date.parse(left.lastPlayedAt));
	}

	buildWindowLabel(filters: MostPlayedFilters): string {
		return buildPlayWindowLabel(filters);
	}
}
