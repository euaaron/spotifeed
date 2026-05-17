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
		let response: Response = new Response('Not Found', { status: 404 });

		switch (path) {
			case '/now-playing/preview':
				response = await NowPlayingPreview(env);
				response.status = 200;
				break;
			case '/now-playing':
				response = await NowPlaying(env);
				break;
			default:
				response = await OpenAPI();
				response.status = 200;
		}

		response.headers.set('Access-Control-Allow-Origin', '*');
		response.headers.set('Access-Control-Allow-Methods', 'GET');
		response.headers.set('Access-Control-Allow-Headers', 'Content-Type');
		response.headers.set('Cache-Control', 'no-cache');
		response.headers.set('Pragma', 'no-cache');
		response.headers.set('Expires', '0');

		if (request.method === 'OPTIONS') {
			return new Response(null, {
				headers: {
					'Access-Control-Allow-Origin': '*',
					'Access-Control-Allow-Methods': 'GET',
					'Access-Control-Allow-Headers': 'Content-Type',
				},
			});
		}

		return response;
	},
} satisfies ExportedHandler<Env>;
