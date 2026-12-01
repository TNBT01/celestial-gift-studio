// Handles only the visitor's locally selected music file.
export function createAudioController(audioElement) {
  let objectUrl = null;

  function load(file) {
    releaseUrl();
    objectUrl = URL.createObjectURL(file);
    audioElement.src = objectUrl;
    audioElement.load();
  }

  function releaseUrl() {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
      objectUrl = null;
    }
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
    playFromStart,
    pause: () => audioElement.pause(),
    get currentTime() { return audioElement.currentTime || 0; },
    get duration() { return audioElement.duration; },
    dispose
  };
}
