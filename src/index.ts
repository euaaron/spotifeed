import { OpenAPI } from './routes/openapi';
import openapiSpec from './openapi.json';
import { mostPlayedHandler } from './controllers/mostPlayedController';
import { nowPlayingHandler, nowPlayingPreviewHandler } from './controllers/nowPlayingController';
import { refreshTokenHandler, callbackHandler } from './controllers/authController';
import { healthHandler, healthDetailsHandler } from './controllers/healthController';
import {
	applySecurityHeaders,
	isPublicPath,
	methodNotAllowedResponse,
	notFoundResponse,
} from './utils/http';

const KNOWN_PATHS = new Set([
	'/',
	'/health',
	'/health/details',
	'/openapi.json',
	'/most-played',
	'/most-played/tracks',
	'/most-played/albums',
	'/most-played/artists',
	'/most-played/genres',
	'/now-playing',
	'/now-playing/preview',
	'/refresh-token',
	'/callback',
]);

async function verifySsoToken(request: Request, env: Env): Promise<boolean> {
	const authorization = request.headers.get('authorization') ?? '';
	const url = new URL(request.url);
	const queryToken = url.searchParams.get('sso_token') ?? '';
	const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : queryToken;
	if (!token) return false;

	const ssoBase = await env.ssoUri.get();
	if (!ssoBase) return false;

	try {
		const response = await fetch(`${ssoBase.replace(/\/$/, '')}/api/userinfo`, {
			headers: { Authorization: `Bearer ${token}` },
		});
		return response.status === 200;
	} catch (error) {
		console.error('SSO verification failed', error);
		return false;
	}
}

async function routeRequest(request: Request, env: Env, pathname: string): Promise<Response> {
	switch (pathname) {
		case '/':
			return OpenAPI();
		case '/health':
			return healthHandler(request);
		case '/health/details':
			return healthDetailsHandler(request, env);
		case '/openapi.json':
			return new Response(JSON.stringify(openapiSpec), {
				headers: { 'Content-Type': 'application/json' },
			});
		case '/most-played':
		case '/most-played/tracks':
		case '/most-played/albums':
		case '/most-played/artists':
		case '/most-played/genres':
			return mostPlayedHandler(request, env);
		case '/now-playing/preview':
			return nowPlayingPreviewHandler(request, env);
		case '/now-playing':
			return nowPlayingHandler(request, env);
		case '/refresh-token': {
			if (env.enableSSO) {
				const verified = await verifySsoToken(request, env);
				if (!verified) {
					const ssoBase = await env.ssoUri.get();
					if (ssoBase) {
						const redirectTo = `${ssoBase.replace(/\/$/, '')}/login?redirect_uri=${encodeURIComponent(request.url)}`;
						return Response.redirect(redirectTo, 302);
					}
					return new Response('Unauthorized - SSO token required', { status: 401 });
				}
			}
			return refreshTokenHandler(request, env);
		}
		case '/callback':
			return callbackHandler(request, env);
		default:
			return notFoundResponse();
	}
}

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const url = new URL(request.url);
		const pathname = url.pathname;

		if (!KNOWN_PATHS.has(pathname)) {
			return applySecurityHeaders(notFoundResponse(), pathname);
		}

		const publicPath = isPublicPath(pathname);
		const allowedMethods = publicPath ? ['GET', 'OPTIONS'] : ['GET'];

		if (request.method === 'OPTIONS') {
			if (!publicPath) {
				return applySecurityHeaders(methodNotAllowedResponse(allowedMethods), pathname);
			}
			return applySecurityHeaders(new Response(null, { status: 204 }), pathname);
		}

		if (request.method !== 'GET') {
			return applySecurityHeaders(methodNotAllowedResponse(allowedMethods), pathname);
		}

		const response = await routeRequest(request, env, pathname);
		const headers = new Headers(response.headers);
		headers.set('Cache-Control', 'no-cache');
		headers.set('Pragma', 'no-cache');
		headers.set('Expires', '0');

		return applySecurityHeaders(
			new Response(response.body, {
				status: response.status,
				statusText: response.statusText,
				headers,
			}),
			pathname,
		);
	},
} satisfies ExportedHandler<Env>;
