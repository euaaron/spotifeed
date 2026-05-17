import { SpotifyRepository } from '../services/spotifyRepository';
import { SpotifyService } from '../services/spotifyService';

export async function NowPlaying(env: Env): Promise<Response> {
	const repository = new SpotifyRepository(env.aaroncarneiro_tokens);
	const service = new SpotifyService();

	let token = await repository.getAccessToken();

	if (!token) {
		token = await service.fetchToken(repository, env);
	}

	let currentSong = await service.fetchCurrentPlaying(token, env.nowPlayingURI);

	if (!currentSong) {
		token = await service.fetchToken(repository, env);
		currentSong = await service.fetchCurrentPlaying(token, env.nowPlayingURI);
	}

	if (!currentSong) {
		return new Response(
			JSON.stringify({
				message: 'No song currently playing or unable to fetch song details.',
				status: 'Not_Found',
			}),
			{
				status: 200,
			}
		);
	}

	return new Response(JSON.stringify({ status: 'Success', ...currentSong }), {
		headers: { 
			"Content-Type": "application/json",
			"Access-Control-Allow-Headers": "Content-Type",
			"Access-Control-Allow-Origin": "*",
			"Access-Control-Allow-Methods": "GET"
		 },
		status: 200,
	});
}
