export async function imageUrlToBase64(url: string): Promise<string> {
	try {
		const response = await fetch(url);
		if (!response.ok) return url;

		const contentType = response.headers.get('content-type') || 'image/jpeg';
		const buffer = await response.arrayBuffer();
		const binary = String.fromCharCode(...new Uint8Array(buffer));
		const base64 = btoa(binary);

		return `data:${contentType};base64,${base64}`;
	} catch (error) {
		console.error('Failed to convert image to base64:', error);
		return url;
	}
}
