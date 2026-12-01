// worker/src/lib/rate-limit.js

export async function checkGiftCreationLimit(request, env) {
  const ipAddress =
    request.headers.get("CF-Connecting-IP") || "unknown";

  const result = await env.CREATE_GIFT_LIMITER.limit({
    key: `create-gift:${ipAddress}`
  });

  if (!result.success) {
    return new Response(
      JSON.stringify({
        success: false,
        error: "Too many gifts created. Please try again in a minute."
      }),
      {
        status: 429,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
          "Retry-After": "60"
        }
      }
    );
  }

  return null;
}