import { CONFIG, getFlowerTiming } from "./config.js";
import { createAudioController } from "./audio.js";
import { createScene } from "./scene.js";

const elements = {
  canvas: document.querySelector("#scene"),
  songInput: document.querySelector("#songInput"),
  songStatus: document.querySelector("#songStatus"),
  messageInput: document.querySelector("#messageInput"),
  floatingWordsInput: document.querySelector("#floatingWordsInput"),
  startButton: document.querySelector("#startButton"),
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

function showToast(message) {
  elements.statusToast.textContent = message;
  elements.statusToast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => elements.statusToast.classList.remove("is-visible"), 4200);
}

function setMessage() {
  const message = elements.messageInput.value.trim() || CONFIG.defaultMessage;
  elements.finalMessage.textContent = message;
}

function setFloatingWords() {
  const phrases = elements.floatingWordsInput.value
    .split(/\r?\n/)
    .map((phrase) => phrase.trim().replace(/\s+/g, " "))
    .filter(Boolean)
    .slice(0, 12);
  scene.setAmbientWords(phrases);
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
  if (!trackIsReady) return;
  try {
    await audio.playFromStart();
    beginVisualExperience();
  } catch (error) {
    console.error("Audio playback failed:", error);
    showToast("The song could not be played. Try choosing an MP3, WAV or M4A file.");
  }
}

function finishExperience() {
  isPlaying = false;
  progress = 1;
  elements.messageLayer.classList.add("is-visible");
  showReplay();
}

function animate(timestamp) {
  const delta = lastFrameTime ? (timestamp - lastFrameTime) / 1000 : 0;
  lastFrameTime = timestamp;

  if (isPlaying) {
    const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : trackDuration;
    progress = Math.max(0, Math.min(1, audio.currentTime / duration));
    const { messageAt } = getFlowerTiming(duration);
    if (progress >= messageAt) elements.messageLayer.classList.add("is-visible");
    idleElapsed = 0;
  } else if (progress >= 1) {
    // Keep the final petals and background phrases gently moving after the song ends.
    idleElapsed += Math.min(delta, 0.05);
  }

  const elapsedSeconds = isPlaying
    ? audio.currentTime
    : progress * trackDuration + idleElapsed;
  scene.render(progress, delta, isPlaying, elapsedSeconds, trackDuration);
  window.requestAnimationFrame(animate);
}

elements.songInput.addEventListener("change", () => {
  const file = elements.songInput.files?.[0];
  trackIsReady = false;
  elements.startButton.disabled = true;

  if (!file) {
    updateTrackStatus("Choose an audio file from your device.");
    return;
  }
  if (file.type && !file.type.startsWith("audio/")) {
    updateTrackStatus("Please choose an audio file.");
    return;
  }

  updateTrackStatus(`Loading: ${file.name}`);
  audio.load(file);
});

elements.audio.addEventListener("loadedmetadata", () => {
  const duration = audio.duration;
  trackDuration = Number.isFinite(duration) && duration > 0 ? duration : CONFIG.fallbackTrackSeconds;
  trackIsReady = true;
  elements.startButton.disabled = false;
  updateTrackStatus("Song ready. Your music will play when the journey begins.");
});

elements.audio.addEventListener("error", () => {
  trackIsReady = false;
  elements.startButton.disabled = true;
  updateTrackStatus("This audio file could not be read. Try an MP3, WAV or M4A file.");
});

elements.startButton.addEventListener("click", startExperience);
elements.replayButton.addEventListener("click", startExperience);
elements.audio.addEventListener("ended", finishExperience);

document.addEventListener("visibilitychange", () => {
  if (document.hidden) lastFrameTime = 0;
});

window.addEventListener("beforeunload", () => {
  audio.dispose();
  scene.destroy();
});

window.requestAnimationFrame(animate);
