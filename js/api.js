// js/api.js
// Central connection to the Cloudflare backend.

export const API_BASE =
  "https://celestial-gift-api.tnbt01.workers.dev";

export const TURNSTILE_SITE_KEY =
  "0x4AAAAAAGbaAkpQNneieFpC";


async function handleResponse(response) {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.error || `Request failed (${response.status})`
    );
  }

  return data;
}


// CREATE A SHAREABLE GIFT
export async function createGift({
  audioFile,
  message,
  floatingWords,
  theme,
  turnstileToken
}) {
  const form = new FormData();

  form.append("audio", audioFile, audioFile.name);
  form.append("message", message);
  form.append("floatingWords", floatingWords.join("\n"));
  form.append("theme", theme || "romantic-cosmos");

  const response = await fetch(`${API_BASE}/api/gifts`, {
    method: "POST",
    headers: {
      "X-Turnstile-Token": turnstileToken
    },
    body: form
  });

  return handleResponse(response);
}


// GET A GIFT
export async function fetchGift(giftId) {
  const response = await fetch(
    `${API_BASE}/api/gifts/${encodeURIComponent(giftId)}`
  );

  return handleResponse(response);
}


// BUILD THE SHAREABLE WEBSITE URL
export function buildGiftUrl(giftId) {
  const url = new URL(window.location.href);

  url.search = "";
  url.searchParams.set("gift", giftId);
  url.hash = "";

  return url.toString();
}


// GET THE GIFT'S AUDIO URL
export function getGiftAudioUrl(giftId) {
  return `${API_BASE}/api/gifts/${encodeURIComponent(giftId)}/audio`;
}