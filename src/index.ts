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

import { OpenAPI } from './routes/_home';
import { NowPlaying } from './routes/NowPlaying';
import { NowPlayingPreview } from './routes/NowPlayingPreview';

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const url = new URL(request.url);
		const path = url.pathname;

		switch (path) {
			case '/now-playing/preview':
				return await NowPlayingPreview(env);
			case '/now-playing':
				return await NowPlaying(env);
			default:
				return await OpenAPI();
		}
	},
} satisfies ExportedHandler<Env>;
