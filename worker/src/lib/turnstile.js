// worker/src/lib/turnstile.js

const SITEVERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

const ALLOWED_HOSTNAMES = new Set([
  "tnbt01.github.io",
  "localhost",
  "127.0.0.1"
]);

export async function verifyTurnstile(token, request, env) {
  if (!env.TURNSTILE_SECRET) {
    return new Response(
      JSON.stringify({
        success: false,
        error: "Bot protection is not configured."
      }),
      {
        status: 503,
        headers: { "Content-Type": "application/json" }
      }
    );
  }

  if (
    typeof token !== "string" ||
    token.length === 0 ||
    token.length > 2048
  ) {
    return new Response(
      JSON.stringify({
        success: false,
        error: "Please complete the security check."
      }),
      {
        status: 403,
        headers: { "Content-Type": "application/json" }
      }
    );
  }

  const body = new FormData();

  body.append("secret", env.TURNSTILE_SECRET);
  body.append("response", token);

  const ip = request.headers.get("CF-Connecting-IP");

  if (ip) {
    body.append("remoteip", ip);
  }

  let result;

  try {
    const response = await fetch(SITEVERIFY_URL, {
      method: "POST",
      body,
      signal: AbortSignal.timeout(10000)
    });

    if (!response.ok) {
      throw new Error("Turnstile verification service unavailable.");
    }

    result = await response.json();
  } catch (error) {
    console.error("Turnstile verification failed:", error);

    return new Response(
      JSON.stringify({
        success: false,
        error: "Security verification is temporarily unavailable."
      }),
      {
        status: 503,
        headers: { "Content-Type": "application/json" }
      }
    );
  }

  const valid =
    result.success === true &&
    result.action === "create_gift" &&
    ALLOWED_HOSTNAMES.has(result.hostname);

  if (!valid) {
    return new Response(
      JSON.stringify({
        success: false,
        error: "Security verification failed. Please try again."
      }),
      {
        status: 403,
        headers: { "Content-Type": "application/json" }
      }
    );
  }

  return null;
}