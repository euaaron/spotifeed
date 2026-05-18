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

import { OpenAPI } from './routes/openapi';
import openapiSpec from './openapi.json';
import { mostPlayedHandler } from './controllers/mostPlayedController';
import { nowPlayingHandler, nowPlayingPreviewHandler } from './controllers/nowPlayingController';
import { refreshTokenHandler, callbackHandler } from './controllers/authController';
import { healthHandler, healthDetailsHandler } from './controllers/healthController';

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const url = new URL(request.url);
		const path = url.pathname;
		let response: Response = new Response('Not Found', { status: 404 });

		switch (path) {
			case '/health':
				response = await healthHandler(request);
				break;
			case '/health/details':
				response = await healthDetailsHandler(request, env);
				break;
			case '/openapi.json':
				response = new Response(JSON.stringify(openapiSpec), {
					headers: { 'Content-Type': 'application/json' },
				});
				break;
			case '/most-played':
			case '/most-played/tracks':
			case '/most-played/albums':
			case '/most-played/artists':
			case '/most-played/genres':
				response = await mostPlayedHandler(request, env);
				break;
			case '/now-playing/preview':
				response = await nowPlayingPreviewHandler(request, env);
				break;
			case '/now-playing':
				response = await nowPlayingHandler(request, env);
				break;
			case '/refresh-token':
				// Feature-flagged SSO protection: when enabled, require a valid SSO token
				const ssoEnabled = env.enableSSO;

				async function verifySsoToken(req: Request, env: Env): Promise<boolean> {
					const auth = req.headers.get('authorization') ?? '';
					const url = new URL(req.url);
					const queryToken = url.searchParams.get('sso_token') ?? '';
					const token = auth.startsWith('Bearer ') ? auth.slice(7) : queryToken;
					if (!token) return false;

					const ssoBase = await env.ssoUri.get();
					if (!ssoBase) return false;

					try {
						const resp = await fetch(`${ssoBase.replace(/\/$/, '')}/api/userinfo`, {
							headers: { Authorization: `Bearer ${token}` },
						});
						return resp.status === 200;
					} catch (e) {
						console.error('SSO verification failed', e);
						return false;
					}
				}

				if (ssoEnabled) {
					const ok = await verifySsoToken(request, env);
					if (!ok) {
						const ssoBase = await env.ssoUri.get();
						if (ssoBase) {
							// Redirect to SSO login to allow manual sign-in. Include a return URL so SSO can continue.
							const redirectTo = `${ssoBase.replace(/\/$/, '')}/login?redirect_uri=${encodeURIComponent(request.url)}`;
							return Response.redirect(redirectTo, 302);
						}
						return new Response('Unauthorized - SSO token required', { status: 401 });
					}
				}

				response = await refreshTokenHandler(request, env);
				break;
            case '/callback':
                response = await callbackHandler(request, env);
                break;
			default:
				response = await OpenAPI();
		}

		const headers = new Headers(response.headers);
		headers.set('Access-Control-Allow-Origin', '*');
		headers.set('Access-Control-Allow-Methods', 'GET');
		headers.set('Access-Control-Allow-Headers', 'Content-Type');
		headers.set('Cache-Control', 'no-cache');
		headers.set('Pragma', 'no-cache');
		headers.set('Expires', '0');

		if (request.method === 'OPTIONS') {
			return new Response(null, {
				headers,
			});
		}

		return new Response(response.body, {
			status: response.status,
			headers,
		});
	},
} satisfies ExportedHandler<Env>;
