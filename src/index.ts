/**
 * Welcome to Cloudflare Workers! This is your first worker.
 *
 * - Run `npm run dev` in your terminal to start a development server
 * - Open a browser tab at http://localhost:8787/ to see your worker in action
 * - Run `npm run deploy` to publish your worker
 *
 * Bind resources to your worker in `wrangler.jsonc`. After adding bindings, a type definition for the
 * `Env` object can be regenerated with `npm run cf-typegen`.
 *
 * Learn more at https://developers.cloudflare.com/workers/
 */

import { SpotifyRepository } from "./services/spotifyRepository";
import { SpotifyService } from "./services/spotifyService";

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const repository = new SpotifyRepository(env.aaroncarneiro_tokens);
		const service = new SpotifyService();

		let token = await repository.getAccessToken();

		if (!token) {
			const refreshedToken = await service.refreshAccessToken(env);
			token = refreshedToken.token;
			await repository.setAccessToken(refreshedToken.token, refreshedToken.expiresIn - 60);
		}

		let currentSong = await service.fetchCurrentPlaying(token, env.nowPlayingURI);

		if (!currentSong) {
			// Retry once if expired
			const refreshedToken = await service.refreshAccessToken(env);
			token = refreshedToken.token;
			await repository.setAccessToken(refreshedToken.token, refreshedToken.expiresIn - 60);
			currentSong = await service.fetchCurrentPlaying(token, env.nowPlayingURI);
		}

		return new Response(JSON.stringify(currentSong), {
			headers: { 'Content-Type': 'application/json' },
		});
	},
} satisfies ExportedHandler<Env>;
