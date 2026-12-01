
import { CONFIG, getFlowerTiming } from "./config.js";
import { createAudioController } from "./audio.js";
import { createScene } from "./scene.js";
import {
  createGift,
  fetchGift,
  buildGiftUrl,
  getGiftAudioUrl
} from "./api.js";

const elements = {
  canvas: document.querySelector("#scene"),
  introPanel: document.querySelector("#introPanel"),
  recipientPanel: document.querySelector("#recipientPanel"),

  songInput: document.querySelector("#songInput"),
  songStatus: document.querySelector("#songStatus"),
  messageInput: document.querySelector("#messageInput"),
  floatingWordsInput: document.querySelector("#floatingWordsInput"),

  startButton: document.querySelector("#startButton"),
  createGiftButton: document.querySelector("#createGiftButton"),
  recipientStartButton: document.querySelector("#recipientStartButton"),

  shareResult: document.querySelector("#shareResult"),
  shareUrl: document.querySelector("#shareUrl"),
  copyGiftLinkButton: document.querySelector("#copyGiftLinkButton"),

  messageLayer: document.querySelector("#messageLayer"),
  finalMessage: document.querySelector("#finalMessage"),
  replayButton: document.querySelector("#replayButton"),
  statusToast: document.querySelector("#statusToast"),
  audio: document.querySelector("#backgroundMusic")
};

const audio = createAudioController(elements.audio);
const scene = createScene(elements.canvas);

let trackIsReady = false;
let trackDuration = CONFIG.fallbackTrackSeconds;
let isPlaying = false;
let lastFrameTime = 0;
let progress = 0;
let idleElapsed = 0;
let toastTimer = null;

let currentMessage = CONFIG.defaultMessage;
let currentPhrases = [];
let recipientMode = false;

function showToast(message) {
  elements.statusToast.textContent = message;
  elements.statusToast.classList.add("is-visible");

  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    elements.statusToast.classList.remove("is-visible");
  }, 4200);
}

function setMessage() {
  elements.finalMessage.textContent = currentMessage;
}

function readFloatingWords() {
  return elements.floatingWordsInput.value
    .split(/\r?\n/)
    .map((phrase) => phrase.trim().replace(/\s+/g, " "))
    .filter(Boolean)
    .slice(0, 12);
}

function setFloatingWords() {
  scene.setAmbientWords(currentPhrases);
}

function updateTrackStatus(message) {
  elements.songStatus.textContent = message;
}

function showReplay() {
  elements.replayButton.classList.add("is-visible");
  elements.replayButton.setAttribute("aria-hidden", "false");
}

function hideReplay() {
  elements.replayButton.classList.remove("is-visible");
  elements.replayButton.setAttribute("aria-hidden", "true");
}

function beginVisualExperience() {
  progress = 0;
  idleElapsed = 0;
  isPlaying = true;
  lastFrameTime = 0;

  scene.reset();
  setMessage();
  setFloatingWords();

  hideReplay();
  elements.messageLayer.classList.remove("is-visible");
  document.body.classList.add("is-playing");
}

async function startExperience() {
  if (!trackIsReady) {
    showToast("The song is still loading. Please wait.");
    return;
  }

  try {
    await audio.playFromStart();
    beginVisualExperience();
  } catch (error) {
    console.error("Audio playback failed:", error);
    showToast("The song could not be played. Please try again.");
  }
}

function finishExperience() {
  isPlaying = false;
  progress = 1;

  elements.messageLayer.classList.add("is-visible");
  showReplay();
}

function animate(timestamp) {
  const delta = lastFrameTime
    ? (timestamp - lastFrameTime) / 1000
    : 0;

  lastFrameTime = timestamp;

  if (isPlaying) {
    const duration =
      Number.isFinite(audio.duration) && audio.duration > 0
        ? audio.duration
        : trackDuration;

    progress = Math.max(
      0,
      Math.min(1, audio.currentTime / duration)
    );

    const { messageAt } = getFlowerTiming(duration);

    if (progress >= messageAt) {
      elements.messageLayer.classList.add("is-visible");
    }

    idleElapsed = 0;
  } else if (progress >= 1) {
    idleElapsed += Math.min(delta, 0.05);
  }

  const elapsedSeconds = isPlaying
    ? audio.currentTime
    : progress * trackDuration + idleElapsed;

  scene.render(
    progress,
    delta,
    isPlaying,
    elapsedSeconds,
    trackDuration
  );

  window.requestAnimationFrame(animate);
}

// ------------------------------
// LOCAL SONG SELECTION
// ------------------------------

elements.songInput.addEventListener("change", () => {
  const file = elements.songInput.files?.[0];

  trackIsReady = false;
  elements.startButton.disabled = true;
  elements.createGiftButton.disabled = true;

  if (!file) {
    updateTrackStatus("Choose an audio file from your device.");
    return;
  }

  if (file.type && !file.type.startsWith("audio/")) {
    updateTrackStatus("Please choose an audio file.");
    return;
  }

  if (file.size > 20 * 1024 * 1024) {
    updateTrackStatus("Your audio file must be 20 MB or smaller.");
    elements.songInput.value = "";
    return;
  }

  updateTrackStatus(`Loading: ${file.name}`);
  audio.load(file);
});

// ------------------------------
// AUDIO READY
// ------------------------------

elements.audio.addEventListener("loadedmetadata", () => {
  const duration = audio.duration;

  trackDuration =
    Number.isFinite(duration) && duration > 0
      ? duration
      : CONFIG.fallbackTrackSeconds;

  trackIsReady = true;

  if (!recipientMode) {
    elements.startButton.disabled = false;
    elements.createGiftButton.disabled = false;

    updateTrackStatus(
      "Song ready. You can preview it or create a shareable gift."
    );
  } else {
    elements.recipientStartButton.disabled = false;
  }
});

elements.audio.addEventListener("error", () => {
  trackIsReady = false;

  if (recipientMode) {
    showToast("The gift's song could not be loaded. Please try again later.");
  } else {
    elements.startButton.disabled = true;
    elements.createGiftButton.disabled = true;

    updateTrackStatus(
      "This audio file could not be read. Try MP3, WAV or M4A."
    );
  }
});

// ------------------------------
// CREATE A SHAREABLE GIFT
// ------------------------------

async function handleCreateGift() {
  if (!trackIsReady) {
    showToast("Choose a song before creating your gift.");
    return;
  }

  const audioFile = elements.songInput.files?.[0];

  if (!audioFile) {
    showToast("Please select your song again.");
    return;
  }

  if (!window.turnstile) {
    showToast("The security check is still loading. Please wait.");
    return;
  }

  const turnstileToken = window.turnstile.getResponse();

  if (!turnstileToken) {
    showToast("Please complete the security check first.");
    return;
  }

  const originalText = elements.createGiftButton.textContent;

  elements.createGiftButton.disabled = true;
  elements.createGiftButton.textContent = "Creating your gift...";

  try {
    currentMessage =
      elements.messageInput.value.trim() || CONFIG.defaultMessage;

    currentPhrases = readFloatingWords();

    const result = await createGift({
      audioFile,
      message: currentMessage,
      floatingWords: currentPhrases,
      theme: "romantic-cosmos",
      turnstileToken
    });

    const gift = result.gift || result.data?.gift || result.data || result;

    const giftId = gift.id || gift.giftId;

    if (!giftId) {
      throw new Error("The server did not return a gift link.");
    }

    const giftUrl = buildGiftUrl(giftId);

    elements.shareUrl.value = giftUrl;
    elements.shareResult.hidden = false;

    elements.shareResult.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });

    showToast("Your shareable gift has been created!");

    if (window.turnstile) {
      window.turnstile.reset();
    }
  } catch (error) {
    console.error("Gift creation failed:", error);
    showToast(error.message || "Could not create your gift. Please try again.");
  } finally {
    elements.createGiftButton.disabled = false;
    elements.createGiftButton.textContent =
      originalText || "Create Shareable Gift";
  }
}

elements.createGiftButton.addEventListener("click", handleCreateGift);

// ------------------------------
// COPY SHAREABLE LINK
// ------------------------------

elements.copyGiftLinkButton.addEventListener("click", async () => {
  const link = elements.shareUrl.value;

  try {
    await navigator.clipboard.writeText(link);
    showToast("Gift link copied! Send it to someone special.");
  } catch (error) {
    elements.shareUrl.select();
    showToast("Select and copy the link manually.");
  }
});

// ------------------------------
// OPEN A RECIPIENT'S GIFT
// ------------------------------

async function loadRecipientGift() {
  const params = new URLSearchParams(window.location.search);
  const giftId = params.get("gift");

  if (!giftId) return;

  recipientMode = true;

  elements.introPanel.hidden = true;
  elements.recipientPanel.hidden = false;
  elements.recipientStartButton.disabled = true;

  try {
    showToast("Opening your little universe...");

    const result = await fetchGift(giftId);
    const gift = result.gift || result.data?.gift || result.data || result;

    if (!gift.message) {
  throw new Error("This gift link is invalid or has expired.");
}

currentMessage = gift.message;

let phrases = gift.floatingWords ?? gift.floating_words ?? [];

    if (typeof phrases === "string") {
      phrases = JSON.parse(phrases);
    }

    currentPhrases = Array.isArray(phrases)
      ? phrases.slice(0, 12)
      : [];

    const audioUrl = getGiftAudioUrl(giftId);

    audio.loadUrl(audioUrl);

    updateTrackStatus("Your universe is getting ready...");
  } catch (error) {
    console.error("Could not load gift:", error);
    showToast(error.message || "Could not open this gift.");
    elements.recipientStartButton.disabled = true;
  }
}

// ------------------------------
// BUTTONS AND PAGE LIFECYCLE
// ------------------------------

elements.startButton.addEventListener("click", () => {
  currentMessage =
    elements.messageInput.value.trim() || CONFIG.defaultMessage;

  currentPhrases = readFloatingWords();

  startExperience();
});

elements.recipientStartButton.addEventListener("click", startExperience);
elements.replayButton.addEventListener("click", startExperience);
elements.audio.addEventListener("ended", finishExperience);

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    lastFrameTime = 0;
  }
});

window.addEventListener("beforeunload", () => {
  audio.dispose();
  scene.destroy();
});

// Start the application.
loadRecipientGift();
window.requestAnimationFrame(animate);
