export async function imageUrlToBase64(url: string): Promise<string> {
	try {
		const response = await fetch(url);
		if (!response.ok) return url;

		const contentType = response.headers.get('content-type') || 'image/jpeg';
		const buffer = await response.arrayBuffer();
		const uint8Array = new Uint8Array(buffer);

		let binary = '';
		const chunkSize = 8192;
		for (let i = 0; i < uint8Array.length; i += chunkSize) {
			binary += String.fromCharCode(...uint8Array.subarray(i, i + chunkSize));
		}

		const base64 = btoa(binary);
		return `data:${contentType};base64,${base64}`;
	} catch (error) {
		console.error('Failed to convert image to base64:', error);
		return url;
	}
}
