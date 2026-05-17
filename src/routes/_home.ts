export async function OpenAPI(): Promise<Response> {
	return new Response(
		`
		<!DOCTYPE html>
		<html lang="en">
			<head>
				<meta charset="UTF-8" />
				<meta name="viewport" content="width=device-width, initial-scale=1.0" />
				<title>Aaron's Spotify Worker</title>
				<style>
         	:root {
            font-family: Arial, sans-serif;
          }
          body {
            background-color: #14141b;
            color: #f1f1f1;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: space-between;
            height: 100vh;
            margin: 0;
					}
					a {
						color: #788cca;
						text-decoration: none;
					}
					a:hover, a:focus{
						text-decoration: underline;
					}
					header {
						padding: 2rem;
						gap: .5rem;
						text-align: center;
						display: flex;
						flex-direction: column;
						align-items: center;
					}
					section {
						flex: 1;
						gap: .5rem;
						padding: 1rem;
						display: flex;
						flex-direction: column;
						align-items: center;
						justify-content: flex-start;
						text-align: center;
					}
					ul {
						display: flex;
						flex-direction: column;
						gap: 1.5rem;
						padding: 1rem;
						margin: 0;
					}
					li {
						text-align: left;
						list-style: none;
						border: 1px solid #282a36;
						border-radius: 8px;
						padding: 1rem;
						background-color: #0d0d12;
					}
					li.disabled {
						position: relative;
						opacity: 0.5;
						pointer-events: none;
					}
					li.disabled a {
						text-decoration: line-through;
					}
					li.disabled::after {
						content: 'Comming Soon';
						position: absolute;
						right: -1rem;
						top: -20%;
						font-size: 0.9rem;
						background-color:rgb(107, 212, 112);
						color: #0d0d12;
						padding: 0.25rem 0.5rem;
						border-radius: 1rem;
						font-weight: bold;
						text-decoration: none;
					}

					h1, h2 { margin: 0; }
					h2 { border-bottom: 2px solid #788cca; padding-bottom: 0.25rem; margin-bottom: .5rem; }
					footer {
						padding: 1rem;
          }
				</style>
			</head>
			<body>
				<header>
					<h1>Aaron's Spotify Worker</h1>
					<small>Powered by Cloudflare Workers and Spotify Web API</small>
				</header>
        <img src="/now-playing/preview" width="220px" height="50px" alt="Now Playing" />
				<section>
					<h2>Available Routes</h2>
					<ul>
						<li>
							<a href="/now-playing">/now-playing</a> - Get my currently playing track on Spotify.
						</li>
            <li>
							<a href="/now-playing/preview">/now-playing/preview</a> - Displays an SVG with my currently playing track on Spotify.
						</li>
						<li class="disabled">
							<a href="/top-tracks">/top-tracks</a> - Get my top 10 tracks of the year.
						</li>
					</ul>
				</section>
				<footer>Made by <a href="https://github.com/euaaron">Aaron Carneiro</a> and hosted on <a href="cloudflare.com">Cloudflare Workers</a></footer>
			</body>
		</html>
		`,
		{ 
			status: 200, 
			headers: { 
				"Content-Type": "text/html", 
				"Access-Control-Allow-Headers": "Content-Type",
				"Access-Control-Allow-Origin": "*",
				"Access-Control-Allow-Methods": "GET"
			} 
		}
	);
}
