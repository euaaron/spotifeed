export function truncateText(text: string, maxWidthInPixels: number, approxCharWidth = 7) {
	const maxChars = Math.floor(maxWidthInPixels / approxCharWidth);
	return text.length > maxChars ? text.slice(0, maxChars - 1) + '…' : text;
}
