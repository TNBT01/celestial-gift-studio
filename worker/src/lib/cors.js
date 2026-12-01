// worker/src/lib/cors.js

const ALLOWED_ORIGINS = new Set([
  "https://tnbt01.github.io",
  "http://localhost:5500",
  "http://127.0.0.1:5500"
]);

export function isAllowedOrigin(origin) {
  return Boolean(origin && ALLOWED_ORIGINS.has(origin));
}

export function corsHeaders(request) {
  const headers = new Headers({
    "Vary": "Origin"
  });

  const origin = request.headers.get("Origin");

  if (!isAllowedOrigin(origin)) {
    return headers;
  }

  headers.set("Access-Control-Allow-Origin", origin);
  headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  headers.set(
    "Access-Control-Allow-Headers",
"Content-Type, Range, If-Range, X-Turnstile-Token"
  );
  headers.set(
    "Access-Control-Expose-Headers",
    "Content-Length, Content-Range, Accept-Ranges"
  );
  headers.set("Access-Control-Max-Age", "86400");

  return headers;
}

export function applyCors(request, response) {
  const headers = new Headers(response.headers);
  const cors = corsHeaders(request);

  for (const [key, value] of cors.entries()) {
    headers.set(key, value);
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

export function handlePreflight(request) {
  return new Response(null, {
    status: 204,
    headers: corsHeaders(request)
  });
}