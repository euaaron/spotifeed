export async function OpenAPI(): Promise<Response> {
    // Serve a Swagger UI that consumes the local openapi.json
    const html = `
    <!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Aaron's Spotify API</title>
        <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist/swagger-ui.css" />
      </head>
      <body>
        <div id="swagger-ui"></div>
        <script src="https://unpkg.com/swagger-ui-dist/swagger-ui-bundle.js"></script>
        <script>
          window.onload = function() {
            const ui = SwaggerUIBundle({
              url: '/openapi.json',
              dom_id: '#swagger-ui',
            });
          };
        </script>
      </body>
    </html>
    `;

    return new Response(html, {
        status: 200,
        headers: { 'Content-Type': 'text/html' },
    });
}
