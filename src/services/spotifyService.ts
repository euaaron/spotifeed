import { SpotifyRepository } from './spotifyRepository';
import { imageUrlToBase64 } from '../utils/image';

export interface SpotifyCurrentSong {
	artists: {
		name: string;
		href: string;
	}[];
	title: string;
	album: {
		art: string;
		name: string;
	};
	isPlaying: boolean;
	progress: number;
	duration: number;
	previewUrl?: string | null;
	links: {
		href: string;
		spotify: string;
	};
}

interface SpotifyPayload {
	item: {
		preview_url: string | null;
		href: string;
		external_urls: { spotify: string };
		uri: string;
		duration_ms: number;
		artists: { name: string; external_urls: { spotify: string } }[];
		name: string;
		album: {
			name: string;
			images: { url: string }[];
		};
	};
	is_playing: boolean;
	progress_ms: number;
}

interface SpotifyAccessPayload {
	access_token: string;
	expires_in: number;
}

export type SpotifyConnectionHealth = {
	status: 'ok' | 'needs_attention';
	reachable: boolean;
	authorized: boolean;
	httpStatus: number | null;
	message: string;
	recommendedAction?: string;
};

export class SpotifyService {
	async checkConnection(accessToken: string, nowPlayingURI: string): Promise<SpotifyConnectionHealth> {
		try {
			const res = await fetch(nowPlayingURI, {
				headers: { Authorization: `Bearer ${accessToken}` },
			});

			if (res.status === 200 || res.status === 204) {
				return {
					status: 'ok',
					reachable: true,
					authorized: true,
					httpStatus: res.status,
					message: 'Spotify API is reachable and token is valid.',
				};
			}

			if (res.status === 401 || res.status === 403) {
				return {
					status: 'needs_attention',
					reachable: true,
					authorized: false,
					httpStatus: res.status,
					message: 'Spotify denied access for the current token.',
					recommendedAction: 'Refresh the token and verify granted scopes.',
				};
			}

			if (res.status >= 500) {
				return {
					status: 'needs_attention',
					reachable: false,
					authorized: true,
					httpStatus: res.status,
					message: 'Spotify API is temporarily unavailable.',
					recommendedAction: 'Retry shortly and check Spotify service status.',
				};
			}

			if (res.status === 429) {
				return {
					status: 'needs_attention',
					reachable: true,
					authorized: true,
					httpStatus: res.status,
					message: 'Spotify API rate limit reached.',
					recommendedAction: 'Reduce request rate and retry after backoff.',
				};
			}

			return {
				status: 'needs_attention',
				reachable: true,
				authorized: true,
				httpStatus: res.status,
				message: 'Spotify API responded unexpectedly.',
				recommendedAction: 'Review Spotify API docs and token configuration.',
			};
		} catch {
			return {
				status: 'needs_attention',
				reachable: false,
				authorized: false,
				httpStatus: null,
				message: 'Spotify API is unreachable.',
				recommendedAction: 'Check outbound network access and Spotify endpoint configuration.',
			};
		}
	}

	async fetchCurrentPlaying(accessToken: string, nowPlayingURI: string): Promise<SpotifyCurrentSong | null> {
		const res = await fetch(nowPlayingURI, {
			headers: { Authorization: `Bearer ${accessToken}` },
		});

		if (res.status === 204 || res.status >= 400) return null;

		const data = await res.json<SpotifyPayload>();
		
		// Get the raw CDN url from the payload
		const rawArtUrl = data.item.album.images[0].url;
		
		// CHANGED: Convert the URL to a Base64 data string before returning
		const base64Art = await imageUrlToBase64(rawArtUrl);

		return {
			artists: data.item.artists.map((a: any) => ({ name: a.name, href: a.external_urls.spotify })),
			title: data.item.name,
			album: {
				art: base64Art, // Embedded directly into the payload
				name: data.item.album.name,
			},
			isPlaying: data.is_playing,
			progress: data.progress_ms,
			duration: data.item.duration_ms,
			links: {
				href: data.item.external_urls.spotify,
				spotify: data.item.uri,
			},
			previewUrl: data.item.preview_url,
		};
	}

	private async refreshAccessToken(env: Env): Promise<{ token: string; expiresIn: number }> {
		const clientId = await env.clientID.get();
		const clientSecret = await env.clientSecret.get();

		const body = new URLSearchParams({
			grant_type: 'refresh_token',
			refresh_token: await env.refreshToken.get(),
		});

		const res = await fetch(env.spotifyAuth, {
			method: 'POST',
			headers: {
				Authorization: 'Basic ' + btoa(`${clientId}:${clientSecret}`),
				'Content-Type': 'application/x-www-form-urlencoded',
			},
			body,
		});

		const data = await res.json<SpotifyAccessPayload>();
		return { token: data.access_token, expiresIn: data.expires_in };
	}

	async fetchToken(repo: SpotifyRepository, env: Env): Promise<string> {
		const token = await this.refreshAccessToken(env);
		await repo.setAccessToken(token.token, token.expiresIn);
		return token.token;
	}
}
