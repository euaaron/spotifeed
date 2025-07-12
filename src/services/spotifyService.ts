export interface SpotifyCurrentSong {
	artists: {
		name: string;
		link: string;
	}[];
	title: string;
	album: {
		art: string;
		name: string;
	};
	isPlaying: boolean;
	progress: number;
	duration: number;
	links: {
		web: string;
		spotify: string;
	};
}

interface SpotifyPayload {
	item: {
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
	async fetchCurrentPlaying(accessToken: string, nowPlayingURI: string): Promise<SpotifyCurrentSong | null> {
		const res = await fetch(nowPlayingURI, {
			headers: { Authorization: `Bearer ${accessToken}` },
		});

		if (res.status === 204 || res.status >= 400) return null;

		const data = await res.json<SpotifyPayload>();

		return {
			artists: data.item.artists.map((a: any) => ({ name: a.name, link: a.external_urls.spotify })),
			title: data.item.name,
			album: {
				art: data.item.album.images[0].url,
				name: data.item.album.name,
			},
			isPlaying: data.is_playing,
			progress: data.progress_ms,
			duration: data.item.duration_ms,
			links: {
				web: data.item.external_urls.spotify,
				spotify: data.item.uri,
			},
		};
	}

	async refreshAccessToken(env: Env): Promise<{ token: string; expiresIn: number }> {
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
}
