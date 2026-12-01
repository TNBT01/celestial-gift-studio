import {
  createGift,
  getGift,
  getGiftAudio
} from "./handlers/gifts.js";

import {
  applyCors,
  handlePreflight,
  isAllowedOrigin
} from "./lib/cors.js";

import {
  checkGiftCreationLimit
} from "./lib/rate-limit.js";

import {
  verifyTurnstile
} from "./lib/turnstile.js";

import {
  cleanupExpiredGifts
} from "./handlers/cleanup.js";


const MAX_REQUEST_BYTES = 21 * 1024 * 1024;


function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}


async function handleRequest(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  // HEALTH CHECK
  if (path === "/api/health" && method === "GET") {
    return json({
      success: true,
      service: "celestial-gift-api",
      status: "online"
    });
  }

  // CREATE A NEW GIFT
  if (path === "/api/gifts" && method === "POST") {
    const length = Number(
      request.headers.get("Content-Length") || 0
    );

    if (length > MAX_REQUEST_BYTES) {
      return json({ error: "Upload is too large." }, 413);
    }

    if (
      !request.headers.get("Content-Type")
        ?.startsWith("multipart/form-data;")
    ) {
      return json({
        error: "Expected a multipart form upload."
      }, 415);
    }

    const limited = await checkGiftCreationLimit(request, env);

    if (limited) return limited;

    // Verify Turnstile before processing the upload.
    const verification = await verifyTurnstile(
      request.headers.get("X-Turnstile-Token"),
      request,
      env
    );

    if (verification) return verification;

    // Parse the multipart form only once.
    const form = await request.formData();

    return createGift(form, env);
  }

  // PLAY GIFT MUSIC
  const audioMatch = path.match(
    /^\/api\/gifts\/([0-9a-f-]{36})\/audio$/i
  );

  if (audioMatch && method === "GET") {
    return getGiftAudio(audioMatch[1], request, env);
  }

  // GET GIFT INFORMATION
  const giftMatch = path.match(
    /^\/api\/gifts\/([0-9a-f-]{36})$/i
  );

  if (giftMatch && method === "GET") {
    return getGift(giftMatch[1], env);
  }

  // UNKNOWN ROUTE
  return json({
    success: false,
    error: "API endpoint not found."
  }, 404);
}


export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");

    // Check approved origins.
    if (origin && !isAllowedOrigin(origin)) {
      return json({
        success: false,
        error: "This website is not allowed to access the API."
      }, 403);
    }

    // Handle CORS preflight.
    if (request.method === "OPTIONS") {
      if (!origin || !isAllowedOrigin(origin)) {
        return new Response(null, { status: 403 });
      }

      return handlePreflight(request);
    }

    try {
      const response = await handleRequest(request, env);

      return applyCors(request, response);

    } catch (error) {
      console.error("API error:", error);

      const status =
        error.message?.includes("must") ||
        error.message?.includes("Please") ||
        error.message?.includes("Unsupported") ||
        error.message?.includes("does not match")
          ? 400
          : 500;

      return applyCors(
        request,
        json({
          success: false,
          error: status === 400
            ? error.message
            : "Something went wrong. Please try again."
        }, status)
      );
    }
  },

  // AUTOMATIC EXPIRED GIFT CLEANUP
  async scheduled(controller, env, ctx) {
    await cleanupExpiredGifts(env);
  }
};