// worker/src/handlers/gifts.js

import {
  validateAudioFile,
  validateMessage,
  validateFloatingWords,
  validateTheme
} from "../lib/validation.js";

const GIFT_LIFETIME_SECONDS = 30 * 24 * 60 * 60;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

function validGiftId(id) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
}

function safeFilename(filename) {
  return String(filename || "song")
    .split(/[\\/]/)
    .pop()
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(0, 100);
}


// CREATE A NEW GIFT
export async function createGift(form, env) {

  const file = form.get("audio");

  const message = validateMessage(form.get("message"));

  const floatingWords = validateFloatingWords(
    form.get("floatingWords")
  );

  const theme = validateTheme(
    form.get("theme")
  );

  if (!file || typeof file.arrayBuffer !== "function") {
    throw new Error("Please upload a song.");
  }

  // Validate file size, extension and actual file signature.
  const audio = await validateAudioFile(file);

  const giftId = crypto.randomUUID();

  const audioKey = `audio/${giftId}.${audio.extension}`;

  const createdAt = Math.floor(Date.now() / 1000);

  const expiresAt = createdAt + GIFT_LIFETIME_SECONDS;

  const filename = safeFilename(file.name);

  // Upload the music to the private R2 bucket.
  await env.AUDIO_BUCKET.put(
    audioKey,
    audio.bytes,
    {
      httpMetadata: {
        contentType: audio.contentType,
        contentDisposition: "inline"
      },

      customMetadata: {
        giftId,
        expiresAt: String(expiresAt)
      }
    }
  );

  try {
    // Save the gift information in D1.
    await env.DB.prepare(`
      INSERT INTO gifts (
        id,
        message,
        floating_words,
        theme,
        audio_key,
        audio_filename,
        audio_content_type,
        audio_size,
        created_at,
        expires_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
      .bind(
        giftId,
        message,
        JSON.stringify(floatingWords),
        theme,
        audioKey,
        filename,
        audio.contentType,
        file.size,
        createdAt,
        expiresAt
      )
      .run();

  } catch (error) {
    // Remove uploaded music if saving the gift fails.
    await env.AUDIO_BUCKET.delete(audioKey);

    throw error;
  }

  return json({
    success: true,

    gift: {
      id: giftId,
      message,
      floatingWords,
      theme,
      createdAt,
      expiresAt
    },

    sharePath: `?gift=${giftId}`
  }, 201);
}


// GET GIFT INFORMATION
export async function getGift(giftId, env) {
  if (!validGiftId(giftId)) {
    return json({ error: "Invalid gift link." }, 400);
  }

  const gift = await env.DB.prepare(`
    SELECT
      id,
      message,
      floating_words,
      theme,
      audio_filename,
      audio_content_type,
      audio_size,
      created_at,
      expires_at
    FROM gifts
    WHERE id = ?
  `)
    .bind(giftId)
    .first();

  if (!gift) {
    return json({ error: "Gift not found." }, 404);
  }

  if (gift.expires_at <= Math.floor(Date.now() / 1000)) {
    return json({ error: "This gift has expired." }, 410);
  }

  let floatingWords = [];

  try {
    floatingWords = JSON.parse(gift.floating_words || "[]");
  } catch {
    floatingWords = [];
  }

  return json({
    success: true,

    gift: {
      id: gift.id,
      message: gift.message,
      floatingWords,
      theme: gift.theme,
      audioFilename: gift.audio_filename,
      audioContentType: gift.audio_content_type,
      audioSize: gift.audio_size,
      createdAt: gift.created_at,
      expiresAt: gift.expires_at
    }
  });
}


// PLAY GIFT MUSIC
// PLAY GIFT MUSIC WITH HTTP RANGE SUPPORT
export async function getGiftAudio(giftId, request, env) {
  if (!validGiftId(giftId)) {
    return json({ error: "Invalid gift link." }, 400);
  }

  const gift = await env.DB.prepare(`
    SELECT
      audio_key,
      audio_filename,
      audio_content_type,
      expires_at
    FROM gifts
    WHERE id = ?
  `)
    .bind(giftId)
    .first();

  if (!gift) {
    return json({ error: "Gift not found." }, 404);
  }

  if (gift.expires_at <= Math.floor(Date.now() / 1000)) {
    return json({ error: "This gift has expired." }, 410);
  }

  // Never expose the private R2 object key.
  const rangeHeaders = request.headers.has("If-Range")
    ? undefined
    : request.headers;

  let object;

  try {
    object = await env.AUDIO_BUCKET.get(gift.audio_key, {
      range: rangeHeaders
    });

  } catch (error) {
    if (error instanceof Error &&
        error.message.endsWith("(10039)")) {

      const head = await env.AUDIO_BUCKET.head(gift.audio_key);

      if (!head) {
        return json({ error: "Music file not found." }, 404);
      }

      return new Response("Range Not Satisfiable", {
        status: 416,
        headers: {
          "Content-Range": `bytes */${head.size}`,
          "Accept-Ranges": "bytes"
        }
      });
    }

    throw error;
  }

  if (!object) {
    return json({ error: "Music file not found." }, 404);
  }

  const headers = new Headers();

  object.writeHttpMetadata(headers);

  headers.set("Content-Type", gift.audio_content_type);
  headers.set("Content-Disposition", "inline");
  headers.set("Accept-Ranges", "bytes");
  headers.set("Cache-Control", "private, max-age=3600");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("ETag", object.httpEtag);

  // Return partial audio when the browser requests a byte range.
  const range = object.range;

  if (
    range &&
    "offset" in range &&
    typeof range.offset === "number" &&
    typeof range.length === "number" &&
    range.length > 0 &&
    range.length < object.size
  ) {
    const end = range.offset + range.length - 1;

    headers.set(
      "Content-Range",
      `bytes ${range.offset}-${end}/${object.size}`
    );

    headers.set("Content-Length", String(range.length));

    return new Response(object.body, {
      status: 206,
      headers
    });
  }

  headers.set("Content-Length", String(object.size));

  return new Response(object.body, {
    status: 200,
    headers
  });
}