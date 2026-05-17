const DEFAULT_SPOTIFY_SCOPES = [
  'user-read-currently-playing',
  'user-read-playback-state',
  'user-read-recently-played',
];

async function getSpotifyScopes(env: Env): Promise<string[]> {
  const configuredScopes = await env.spotifeed_tokens.get('spotify_scopes');
  const scopes = (configuredScopes ?? '')
    .split(/[\s,]+/)
    .map((scope) => scope.trim())
    .filter(Boolean);

  return scopes.length ? [...new Set(scopes)] : DEFAULT_SPOTIFY_SCOPES;
}

export async function refreshTokenHandler(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'GET') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  const clientId = await env.clientID.get();
  const scopes = await getSpotifyScopes(env);

  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: await env.redirectUri.get(),
    scope: scopes.join(' '),
  });

  const authorizeUrl = `https://accounts.spotify.com/authorize?${params.toString()}`;

  return Response.redirect(authorizeUrl, 302);
}

interface SpotifyTokenResponse {
	refresh_token?: string;
	access_token?: string;
	scope?: string;
}

function escapeHtml(value: string): string {
	return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

export async function callbackHandler(request: Request, env: Env): Promise<Response> {
	if (request.method !== 'GET') {
		return new Response('Method Not Allowed', { status: 405 });
	}

	const url = new URL(request.url);
	const code = url.searchParams.get('code') ?? '';

	if (!code) {
		return new Response('No code received', { status: 400 });
	}

	try {
		const body = new URLSearchParams({
			grant_type: 'authorization_code',
			code,
			redirect_uri: await env.redirectUri.get(),
			client_id: await env.clientID.get(),
			client_secret: await env.clientSecret.get(),
		});

		const response = await fetch('https://accounts.spotify.com/api/token', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/x-www-form-urlencoded',
			},
			body,
		});

		const data = await response.json<SpotifyTokenResponse>();
		const refreshToken = escapeHtml(data.refresh_token ?? '');
		const accessToken = escapeHtml(data.access_token ?? '');
		const scope = escapeHtml(data.scope ?? '');

		const html = `
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Aaron's Spotify API | Access Control</title>
    <style>
      :root {
        color-scheme: dark;
        --bg: #08111f;
        --bg-2: #0f1b31;
        --panel: rgba(10, 18, 33, 0.78);
        --panel-border: rgba(255, 255, 255, 0.08);
        --text: #eef3ff;
        --muted: #9fb0d0;
        --accent: #1db954;
        --accent-2: #6ee7b7;
        --shadow: 0 24px 80px rgba(0, 0, 0, 0.35);
      }

      * {
        box-sizing: border-box;
      }

      body {
        margin: 0;
        min-height: 100vh;
        font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        color: var(--text);
        background:
          radial-gradient(circle at top left, rgba(29, 185, 84, 0.18), transparent 30%),
          radial-gradient(circle at top right, rgba(110, 231, 183, 0.12), transparent 26%),
          linear-gradient(160deg, var(--bg), var(--bg-2));
        display: grid;
        place-items: center;
        padding: 32px 18px;
      }

      .shell {
        width: min(920px, 100%);
      }

      .hero {
        margin-bottom: 18px;
        padding: 22px 24px;
        border: 1px solid var(--panel-border);
        border-radius: 24px;
        background: linear-gradient(180deg, rgba(255, 255, 255, 0.06), rgba(255, 255, 255, 0.03));
        backdrop-filter: blur(20px);
        box-shadow: var(--shadow);
      }

      .eyebrow {
        font-size: 12px;
        letter-spacing: 0.16em;
        text-transform: uppercase;
        color: var(--accent-2);
        margin: 0 0 12px;
      }

      h1 {
        margin: 0;
        font-size: clamp(2rem, 5vw, 3.5rem);
        line-height: 1.02;
      }

      .subtext {
        margin: 12px 0 0;
        max-width: 64ch;
        color: var(--muted);
        line-height: 1.6;
      }

      .grid {
        display: grid;
        gap: 16px;
      }

      .token-card {
        border: 1px solid var(--panel-border);
        border-radius: 20px;
        background: var(--panel);
        box-shadow: var(--shadow);
        overflow: hidden;
      }

      .token-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding: 18px 20px 12px;
      }

      .token-title {
        margin: 0;
        font-size: 1rem;
      }

      .token-desc {
        margin: 4px 0 0;
        color: var(--muted);
        font-size: 0.92rem;
      }

      .copy-button {
        appearance: none;
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.08);
        color: var(--text);
        font: inherit;
        padding: 10px 14px;
        cursor: pointer;
        transition: transform 120ms ease, background 120ms ease, border-color 120ms ease;
        flex: 0 0 auto;
      }

      .copy-button:hover {
        transform: translateY(-1px);
        background: rgba(255, 255, 255, 0.12);
        border-color: rgba(255, 255, 255, 0.2);
      }

      .copy-button:active {
        transform: translateY(0);
      }

      pre {
        margin: 0;
        padding: 0 20px 18px;
        overflow-x: auto;
        white-space: pre;
        scrollbar-width: thin;
        color: #d7e3ff;
      }

      code {
        display: block;
        padding: 16px 16px 18px;
        border-top: 1px solid rgba(255, 255, 255, 0.06);
        border-radius: 0 0 20px 20px;
        background: rgba(0, 0, 0, 0.16);
        line-height: 1.65;
        overflow-x: auto;
      }

      .empty {
        color: #ffb4b4;
      }

      @media (max-width: 640px) {
        .hero,
        .token-head {
          padding-left: 18px;
          padding-right: 18px;
        }

        .token-head {
          align-items: flex-start;
          flex-direction: column;
        }

        .copy-button {
          width: 100%;
        }
      }
    </style>
  </head>
  <body>
    <main class="shell">
      <section class="hero">
        <p class="eyebrow">Spotify OAuth</p>
        <h1>Authorization successful</h1>
        <p class="subtext">Your code was exchanged for tokens. Use the values below to update your worker secrets or local configuration.</p>
      </section>

      <section class="grid" aria-label="Token details">
        <article class="token-card">
          <div class="token-head">
            <div>
              <h2 class="token-title">Refresh token</h2>
              <p class="token-desc">Store this securely. It is used to obtain new access tokens.</p>
            </div>
            <button class="copy-button" type="button" data-copy-target="refresh-token">Copy</button>
          </div>
          <pre><code id="refresh-token"${refreshToken ? '' : ' class="empty"'}>${refreshToken || 'No refresh token returned.'}</code></pre>
        </article>

        <article class="token-card">
          <div class="token-head">
            <div>
              <h2 class="token-title">Access token</h2>
              <p class="token-desc">Use this token for API requests until it expires.</p>
            </div>
            <button class="copy-button" type="button" data-copy-target="access-token">Copy</button>
          </div>
          <pre><code id="access-token"${accessToken ? '' : ' class="empty"'}>${accessToken || 'No access token returned.'}</code></pre>
        </article>

        <article class="token-card">
          <div class="token-head">
            <div>
              <h2 class="token-title">Scopes</h2>
              <p class="token-desc">Confirmed scopes returned by Spotify for this authorization.</p>
            </div>
            <button class="copy-button" type="button" data-copy-target="scopes">Copy</button>
          </div>
          <pre><code id="scopes"${scope ? '' : ' class="empty"'}>${scope || 'No scope returned.'}</code></pre>
        </article>
      </section>
    </main>

    <script>
      const copyButtons = document.querySelectorAll('.copy-button');

      copyButtons.forEach((button) => {
        button.addEventListener('click', async () => {
          const targetId = button.getAttribute('data-copy-target');
          const target = targetId ? document.getElementById(targetId) : null;
          if (!target) return;

          const value = target.textContent || '';

          try {
            await navigator.clipboard.writeText(value);
            const originalText = button.textContent;
            button.textContent = 'Copied';
            setTimeout(() => {
              button.textContent = originalText;
            }, 1400);
          } catch (error) {
            console.error('Failed to copy token', error);
          }
        });
      });
    </script>
  </body>
</html>
        `;
		return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html' } });
	} catch (error) {
		console.error(error);
		return new Response('Error exchanging code for token', { status: 500 });
	}
}
