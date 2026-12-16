export type ValidationResult<Value> =
	| { valid: true; value: Value }
	| { valid: false; message: string };

const MONTH_NAMES: Record<string, number> = {
	january: 1,
	february: 2,
	march: 3,
	april: 4,
	may: 5,
	june: 6,
	july: 7,
	august: 8,
	september: 9,
	october: 10,
	november: 11,
	december: 12,
};

export const PREVIEW_VARIANTS = ['default', 'rounded', 'square'] as const;
export type PreviewVariant = (typeof PREVIEW_VARIANTS)[number];

const MIN_YEAR = 2006;

export function parseYearParameter(rawValue: string | null): ValidationResult<number | undefined> {
	if (rawValue === null) return { valid: true, value: undefined };

	const maximumYear = new Date().getUTCFullYear() + 1;
	if (!/^\d{4}$/.test(rawValue)) {
		return { valid: false, message: 'Invalid year query parameter.' };
	}

	const year = Number(rawValue);
	if (year < MIN_YEAR || year > maximumYear) {
		return { valid: false, message: 'Invalid year query parameter.' };
	}

	return { valid: true, value: year };
}

export function parseMonthParameter(rawValue: string | null): ValidationResult<number | undefined> {
	if (rawValue === null) return { valid: true, value: undefined };

	const normalizedValue = rawValue.trim().toLowerCase();
	const namedMonth = MONTH_NAMES[normalizedValue];
	if (namedMonth !== undefined) return { valid: true, value: namedMonth };

	if (!/^(?:[1-9]|1[0-2])$/.test(normalizedValue)) {
		return { valid: false, message: 'Invalid month query parameter.' };
	}

	return { valid: true, value: Number(normalizedValue) };
}

export function parsePreviewVariant(
	rawValue: string | null,
): ValidationResult<PreviewVariant> {
	if (rawValue === null) return { valid: true, value: 'default' };

	const variant = PREVIEW_VARIANTS.find((candidate) => candidate === rawValue);
	if (variant === undefined) {
		return { valid: false, message: 'Invalid variant query parameter.' };
	}

	return { valid: true, value: variant };
}
