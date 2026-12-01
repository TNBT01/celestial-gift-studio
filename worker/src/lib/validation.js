// worker/src/lib/validation.js

export const MAX_AUDIO_BYTES = 20 * 1024 * 1024;

const AUDIO_FORMATS = {
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  wav: "audio/wav",
  ogg: "audio/ogg",
  webm: "audio/webm",
  aac: "audio/aac",
  flac: "audio/flac"
};

function startsWith(bytes, signature) {
  return signature.every((byte, index) => bytes[index] === byte);
}

// Check the actual file contents, not just its filename.
function detectAudioFormat(bytes) {
  // MP3 with ID3 metadata
  if (startsWith(bytes, [0x49, 0x44, 0x33])) {
    return "mp3";
  }

  // MP3 frame synchronisation
  if (
    bytes.length >= 2 &&
    bytes[0] === 0xff &&
    (bytes[1] & 0xe0) === 0xe0
  ) {
    return "mp3";
  }

  // WAV
  if (
    startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x41 &&
    bytes[10] === 0x56 &&
    bytes[11] === 0x45
  ) {
    return "wav";
  }

  // M4A / MP4 audio container
  if (
    bytes.length >= 8 &&
    String.fromCharCode(...bytes.slice(4, 8)) === "ftyp"
  ) {
    return "m4a";
  }

  // OGG
  if (startsWith(bytes, [0x4f, 0x67, 0x67, 0x53])) {
    return "ogg";
  }

  // WebM
  if (startsWith(bytes, [0x1a, 0x45, 0xdf, 0xa3])) {
    return "webm";
  }

  // FLAC
  if (startsWith(bytes, [0x66, 0x4c, 0x61, 0x43])) {
    return "flac";
  }

  // AAC / ADTS
  if (
    bytes.length >= 2 &&
    bytes[0] === 0xff &&
    (bytes[1] & 0xf6) === 0xf0
  ) {
    return "aac";
  }

  return null;
}

export async function validateAudioFile(file) {
  if (!file || typeof file.arrayBuffer !== "function") {
    throw new Error("Please select an audio file.");
  }

  if (file.size === 0) {
    throw new Error("The selected audio file is empty.");
  }

  if (file.size > MAX_AUDIO_BYTES) {
    throw new Error("Your song must be 20 MB or smaller.");
  }

  const extension = file.name
    .split(".")
    .pop()
    .toLowerCase();

  if (!AUDIO_FORMATS[extension]) {
    throw new Error("Unsupported audio format.");
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const detectedFormat = detectAudioFormat(bytes.slice(0, 16));

  if (!detectedFormat || detectedFormat !== extension) {
    throw new Error("The file extension does not match its audio contents.");
  }

  return {
    bytes,
    extension,
    contentType: AUDIO_FORMATS[extension]
  };
}

export function validateMessage(value) {
  const message = String(value || "").trim();

  if (!message) {
    throw new Error("Please enter a personal message.");
  }

  if (message.length > 500) {
    throw new Error("Your message must be 500 characters or fewer.");
  }

  return message;
}

export function validateFloatingWords(value) {
  const phrases = String(value || "")
    .split(/\r?\n/)
    .map(phrase => phrase.trim())
    .filter(Boolean);

  if (phrases.length > 12) {
    throw new Error("You can add up to 12 floating phrases.");
  }

  if (phrases.some(phrase => phrase.length > 78)) {
    throw new Error("Each floating phrase must be 78 characters or fewer.");
  }

  return phrases;
}

export function validateTheme(value) {
  const allowedThemes = [
    "romantic-cosmos"
  ];

  const theme = String(value || "romantic-cosmos");

  if (!allowedThemes.includes(theme)) {
    throw new Error("This visual theme is not available.");
  }

  return theme;
}