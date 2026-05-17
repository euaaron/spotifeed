import { SpotifyCurrentSong } from '../services/spotifyService';
import { truncateText } from '../utils/text';
import { NowPlaying } from './NowPlaying';

export async function NowPlayingPreview(env: Env): Promise<Response> {
	try {
		const data = await NowPlaying(env);

		if (data.status === 200) {
			const maxTextWidth = 215;
			const { title, artists, album, links }: SpotifyCurrentSong = await data.json();
			const titleTruncated = truncateText(title, maxTextWidth);
			const artistsTruncated = truncateText(artists.map((a) => a.name).join(', '), maxTextWidth);
			return new Response(
				`
					<svg width="220" height="50" xmlns="http://www.w3.org/2000/svg">
						<defs>
							<clipPath id="rounded-left">
								<path d="
									M8,0
									H50
									V50
									H8
									A8,8 0 0 1 0,42
									V8
									A8,8 0 0 1 8,0
									Z
								" />
							</clipPath>
						</defs>
						<rect width="220" height="50" fill="#010101" rx="8" ry="8"/>
						${links ? `<a href="${links.href}" target="_blank" rel="noopener noreferrer">
						${album.art ? `<image href="${album.art}" width="50" height="50" clip-path="url(#rounded-left)" /> </a>` : ''}` : ''}
						<text x="60" y="20" font-family="Arial" font-size="14" fill="#5c96e2" font-weight="bold">${titleTruncated}</text>
						<text x="60" y="36" font-family="Arial" font-size="10" fill="white">${artistsTruncated}</text>
						<rect width="220" height="50" fill="none" rx="8" ry="8" stroke-width="1" stroke="#282a36"/>
					</svg>
				`,
				{
					headers: { 'Content-Type': 'image/svg+xml' },
				}
			);
		}
	} catch (error) {}
	return new Response(
		`
		<svg width="220" height="50" xmlns="http://www.w3.org/2000/svg">
		</svg>
		`,
		{
			headers: { 
				"Content-Type": "image/svg+xml",
				"Access-Control-Allow-Headers": "Content-Type",
				"Access-Control-Allow-Origin": "*",
				"Access-Control-Allow-Methods": "GET"
			},
		}
	);
}
