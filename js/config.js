// Central settings for the experience. Edit this file to change copy, timing and density.
export const CONFIG = {
  defaultMessage: "Somewhere in this endless universe, you are my brightest light.",
  fallbackTrackSeconds: 45,

  story: {
    openingWordsSeconds: 5,       // Let the opening phrases float before the camera travels.
    travelDurationSeconds: 14,    // Time taken to build the forward journey through space.
    starAppears: 0.30,
    celestialReveal: 0.43,
    floralEnding: 0.72,
    messageAppears: 0.90
  },

  particles: {
    desktopStars: 360,
    mobileStars: 190,
    desktopPetals: 190,
    mobilePetals: 100,
    desktopFieldFlowers: 185,
    mobileFieldFlowers: 95,
    nebulaClouds: 22
  },

  flowers: {
    petalDuration: 0.5,       // Each foreground flower petal takes half a second to unfold.
    petalStagger: 0.055,
    flowerStagger: 0.34,
    fieldRevealSeconds: 2.8,
  },

  // Floating phrases are entered by the gift creator in the intro form.
  // Leave this empty so every gift can have its own words.
  ambientWords: []
};

// The hero blooms unfold petal-by-petal. The garden behind them can appear at a gentler pace.
export function getFlowerTiming(trackDuration) {
  const duration = Math.max(1, trackDuration || CONFIG.fallbackTrackSeconds);
  const available = Math.max(2.5, duration * (1 - CONFIG.story.floralEnding));
  const desired = 5.6;
  return {
    delayScale: Math.max(0.58, Math.min(1, available / desired)),
    messageAt: Math.min(0.995, Math.max(CONFIG.story.messageAppears, CONFIG.story.floralEnding + 5.8 / duration))
  };
}
