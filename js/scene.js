import { CONFIG, getFlowerTiming } from "./config.js";
import { createSky } from "./sky.js";
import { createFlowerGarden } from "./flowers.js";

const clamp = (value) => Math.max(0, Math.min(1, value));
const smooth = (value) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};

export function createScene(canvas) {
  const context = canvas.getContext("2d", { alpha: true });
  if (!context) throw new Error("This browser could not create a 2D canvas.");

  let width = window.innerWidth;
  let height = window.innerHeight;
  let pixelRatio = Math.min(window.devicePixelRatio || 1, 1.25);
  const sky = createSky();
  const flowers = createFlowerGarden();
  let petals = [];
  const petalColours = ["#f7c2d2", "#e985a4", "#bd3155", "#ffe5e8", "#f5d4a1", "#c9e0b9"];
  const petalSprites = petalColours.map((colour) => {
    const sprite = document.createElement("canvas");
    sprite.width = 32;
    sprite.height = 48;
    const ctx = sprite.getContext("2d");
    const gradient = ctx.createLinearGradient(3, 2, 29, 46);
    gradient.addColorStop(0, "#fff8f1");
    gradient.addColorStop(0.35, colour);
    gradient.addColorStop(1, "rgba(112, 39, 68, 0.82)");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(16, 2);
    ctx.bezierCurveTo(31, 11, 27, 36, 16, 46);
    ctx.bezierCurveTo(5, 36, 1, 11, 16, 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 246, 241, 0.3)";
    ctx.lineWidth = 0.8;
    ctx.stroke();
    return sprite;
  });

  function makePetal() {
    const colourIndex = Math.floor(Math.random() * petalSprites.length);
    return {
      x: Math.random() * width,
      y: -Math.random() * height,
      speed: 22 + Math.random() * 58,
      drift: -22 + Math.random() * 44,
      size: 3.5 + Math.random() * 8,
      rotation: Math.random() * Math.PI * 2,
      spin: -1.15 + Math.random() * 2.3,
      sprite: petalSprites[colourIndex],
      sway: Math.random() * Math.PI * 2
    };
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 1.25);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    const isMobile = width < 650;
    const petalCount = isMobile ? CONFIG.particles.mobilePetals : CONFIG.particles.desktopPetals;
    petals = Array.from({ length: petalCount }, makePetal);
    sky.resize(width, height);
    flowers.resize(width, height);
  }

  function drawFallingPetals(reveal, delta, active, elapsed) {
    if (reveal <= 0) return;
    context.save();
    context.globalAlpha = Math.min(0.9, reveal * 0.95);

    for (const petal of petals) {
      if (active || reveal >= 0.99) {
        petal.y += petal.speed * delta;
        petal.x += (petal.drift + Math.sin(elapsed * 0.8 + petal.sway) * 13) * delta;
        petal.rotation += petal.spin * delta;
      }
      if (petal.y > height + 28) {
        petal.y = -18 - Math.random() * 100;
        petal.x = Math.random() * width;
      }

      context.save();
      context.translate(petal.x, petal.y);
      context.rotate(petal.rotation);
      context.drawImage(petal.sprite, -petal.size, -petal.size * 1.5, petal.size * 2, petal.size * 3);
      context.restore();
    }
    context.restore();
  }

  function render(progress, delta, isActive, elapsedSeconds, trackDuration) {
    const p = clamp(progress);
    const dt = Math.min(delta, 0.05);
    const floralProgress = clamp((p - CONFIG.story.floralEnding) / (1 - CONFIG.story.floralEnding));
    const floralElapsed = Math.max(0, elapsedSeconds - trackDuration * CONFIG.story.floralEnding);

    context.clearRect(0, 0, width, height);
    sky.draw(context, p, dt, isActive, elapsedSeconds, floralProgress, trackDuration);

    if (floralProgress > 0) {
      const glow = context.createRadialGradient(width * 0.5, height * 0.82, 0, width * 0.5, height * 0.82, Math.max(width, height) * 0.7);
      glow.addColorStop(0, `rgba(120, 47, 73, ${0.2 * floralProgress})`);
      glow.addColorStop(0.55, `rgba(66, 35, 74, ${0.13 * floralProgress})`);
      glow.addColorStop(1, "rgba(20, 12, 35, 0)");
      context.fillStyle = glow;
      context.fillRect(0, 0, width, height);

      const { delayScale } = getFlowerTiming(trackDuration);
      flowers.draw(context, floralElapsed, isActive, delayScale, floralProgress);
      drawFallingPetals(floralProgress, dt, isActive, elapsedSeconds);
    }
  }

  function reset() {
    petals = petals.map(makePetal);
  }

  window.addEventListener("resize", resize);
  resize();

  return {
    render,
    reset,
    setAmbientWords: sky.setAmbientWords,
    destroy() { window.removeEventListener("resize", resize); }
  };
}
