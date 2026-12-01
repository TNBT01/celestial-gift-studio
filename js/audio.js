// js/audio.js
// Handles local preview and remotely hosted gift music.

export function createAudioController(audioElement) {
  let objectUrl = null;

  function releaseUrl() {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
      objectUrl = null;
    }
  }

  // Load music from the creator's computer.
  function load(file) {
    releaseUrl();

    objectUrl = URL.createObjectURL(file);
    audioElement.src = objectUrl;
    audioElement.load();
  }

  // Load music from Cloudflare for gift recipients.
  function loadUrl(url) {
    releaseUrl();

    audioElement.src = url;
    audioElement.load();
  }

  async function playFromStart() {
    audioElement.pause();
    audioElement.currentTime = 0;

    await audioElement.play();
  }

  function dispose() {
    audioElement.pause();
    audioElement.removeAttribute("src");
    audioElement.load();

    releaseUrl();
  }

  return {
    load,
    loadUrl,
    playFromStart,

    pause: () => audioElement.pause(),

    get currentTime() {
      return audioElement.currentTime || 0;
    },

    get duration() {
      return audioElement.duration;
    },

    dispose
  };
}