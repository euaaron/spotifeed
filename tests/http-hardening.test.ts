import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
	parseMonthParameter,
	parsePreviewVariant,
	parseYearParameter,
} from '../src/utils/validation.ts';
import { applySecurityHeaders, isPublicPath } from '../src/utils/http.ts';

describe('parseYearParameter', () => {
	it('accepts an absent or sane four-digit year', () => {
		assert.deepEqual(parseYearParameter(null), { valid: true, value: undefined });
		assert.deepEqual(parseYearParameter('2026'), { valid: true, value: 2026 });
	});

	it('rejects partial, zero, negative and huge years', () => {
		for (const rawYear of ['2026abc', '0', '-2026', '99999', '0999']) {
			assert.equal(parseYearParameter(rawYear).valid, false, rawYear);
		}
	});
});

describe('parseMonthParameter', () => {
	it('accepts month numbers and full month names', () => {
		assert.deepEqual(parseMonthParameter('1'), { valid: true, value: 1 });
		assert.deepEqual(parseMonthParameter('12'), { valid: true, value: 12 });
		assert.deepEqual(parseMonthParameter('December'), { valid: true, value: 12 });
	});

	it('rejects partial and out-of-range months', () => {
		for (const rawMonth of ['1abc', '0', '13', '-1', 'dec']) {
			assert.equal(parseMonthParameter(rawMonth).valid, false, rawMonth);
		}
	});
});

describe('parsePreviewVariant', () => {
	it('defaults when absent and accepts known variants', () => {
		assert.deepEqual(parsePreviewVariant(null), { valid: true, value: 'default' });
		assert.deepEqual(parsePreviewVariant('rounded'), { valid: true, value: 'rounded' });
		assert.deepEqual(parsePreviewVariant('square'), { valid: true, value: 'square' });
	});

	it('rejects unknown variants instead of falling back', () => {
		assert.equal(parsePreviewVariant('circle').valid, false);
	});
});

describe('applySecurityHeaders', () => {
	it('keeps CORS only on public data routes', () => {
		const publicResponse = applySecurityHeaders(new Response('ok'), '/now-playing');
		assert.equal(publicResponse.headers.get('Access-Control-Allow-Origin'), '*');
		assert.equal(
			publicResponse.headers.get('Access-Control-Allow-Headers'),
			'Content-Type',
		);

		const operationalResponse = applySecurityHeaders(new Response('ok'), '/callback');
		assert.equal(operationalResponse.headers.get('Access-Control-Allow-Origin'), null);
	});

	it('adds security headers everywhere, including the SVG preview', () => {
		const previewResponse = applySecurityHeaders(
			new Response('<svg />', { headers: { 'Content-Type': 'image/svg+xml' } }),
			'/now-playing/preview',
		);
		assert.equal(previewResponse.headers.get('X-Content-Type-Options'), 'nosniff');
		assert.equal(previewResponse.headers.get('Referrer-Policy'), 'no-referrer');
		assert.match(
			previewResponse.headers.get('Content-Security-Policy') ?? '',
			/frame-ancestors 'none'/,
		);
	});

	it('classifies operational routes as non-public', () => {
		assert.equal(isPublicPath('/health/details'), false);
		assert.equal(isPublicPath('/refresh-token'), false);
		assert.equal(isPublicPath('/most-played/tracks'), true);
	});
});
