import { SpotifyRepository } from './spotifyRepository';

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

export class SpotifyService {
	// NEW: Helper method to fetch the album art and convert it to a Base64 Data URI
	private async convertImageUrlToBase64(url: string): Promise<string> {
		try {
			const response = await fetch(url);
			if (!response.ok) return url; // Fallback to original URL if fetch fails

			// Get the content type (e.g., image/jpeg or image/png)
			const contentType = response.headers.get('content-type') || 'image/jpeg';
			
			// Read response as ArrayBuffer
			const buffer = await response.arrayBuffer();
			
			// Convert ArrayBuffer to binary string, then to Base64 encoding
			const binary = String.fromCharCode(...new Uint8Array(buffer));
			const base64 = btoa(binary);

			return `data:${contentType};base64,${base64}`;
		} catch (error) {
			console.error('Failed to convert image to base64:', error);
			return url; // Fallback to original URL on network errors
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
		const base64Art = await this.convertImageUrlToBase64(rawArtUrl);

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
