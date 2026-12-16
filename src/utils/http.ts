export function jsonErrorResponse(status: number, code: string, message: string): Response {
	return new Response(JSON.stringify({ error: { code, message } }), {
		status,
		headers: { 'Content-Type': 'application/json' },
	});
}

export function badRequestResponse(message: string): Response {
	return jsonErrorResponse(400, 'invalid_query_parameter', message);
}

export function notFoundResponse(): Response {
	return jsonErrorResponse(404, 'not_found', 'Not Found');
}

export function methodNotAllowedResponse(allowedMethods: readonly string[]): Response {
	const response = jsonErrorResponse(405, 'method_not_allowed', 'Method Not Allowed');
	response.headers.set('Allow', allowedMethods.join(', '));
	return response;
}

const PUBLIC_PATHS = new Set([
	'/health',
	'/openapi.json',
	'/most-played',
	'/most-played/tracks',
	'/most-played/albums',
	'/most-played/artists',
	'/most-played/genres',
	'/now-playing',
	'/now-playing/preview',
]);

export function isPublicPath(pathname: string): boolean {
	return PUBLIC_PATHS.has(pathname);
}

const SWAGGER_CONTENT_SECURITY_POLICY = [
	"default-src 'none'",
	"script-src 'unsafe-inline' https://unpkg.com",
	"style-src 'unsafe-inline' https://unpkg.com",
	"img-src data: https://unpkg.com",
	"font-src https://unpkg.com",
	"connect-src 'self'",
	"frame-ancestors 'none'",
	"base-uri 'none'",
	"form-action 'none'",
].join('; ');

const DEFAULT_CONTENT_SECURITY_POLICY = [
	"default-src 'none'",
	"frame-ancestors 'none'",
	"base-uri 'none'",
	"form-action 'none'",
].join('; ');

export function applySecurityHeaders(response: Response, pathname: string): Response {
	const headers = new Headers(response.headers);
	headers.set('X-Content-Type-Options', 'nosniff');
	headers.set('Referrer-Policy', 'no-referrer');
	headers.set(
		'Content-Security-Policy',
		pathname === '/' ? SWAGGER_CONTENT_SECURITY_POLICY : DEFAULT_CONTENT_SECURITY_POLICY,
	);

	if (isPublicPath(pathname)) {
		headers.set('Access-Control-Allow-Origin', '*');
		headers.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
		headers.set('Access-Control-Allow-Headers', 'Content-Type');
	} else {
		headers.delete('Access-Control-Allow-Origin');
		headers.delete('Access-Control-Allow-Methods');
		headers.delete('Access-Control-Allow-Headers');
	}

	return new Response(response.body, {
		status: response.status,
		statusText: response.statusText,
		headers,
	});
}
