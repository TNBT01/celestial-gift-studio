import { CONFIG } from "./config.js";

const TAU = Math.PI * 2;
const clamp = (value) => Math.max(0, Math.min(1, value));
const smooth = (value) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};
const random = (min, max) => min + Math.random() * (max - min);

// Flower types used throughout the garden. Change the palettes here to recolour them.
const PALETTES = {
  pinkRose: { light: "#fff0f3", mid: "#e99bb4", deep: "#9d3f62", edge: "#ffd9e4", heart: "#74304b" },
  redRose: { light: "#ffb0bb", mid: "#d52c4e", deep: "#690f2d", edge: "#f87991", heart: "#541126" },
  greenRose: { light: "#e5f4d9", mid: "#91c18b", deep: "#3f7951", edge: "#c8e7b8", heart: "#315b3e" },
  sunflower: { light: "#fff0a6", mid: "#f6bd42", deep: "#b96a20", edge: "#ffe07a", heart: "#55341d" },
  lavender: { light: "#f3e4ff", mid: "#c39cdd", deep: "#77518f", edge: "#ead4ff", heart: "#563b70" },
  ivory: { light: "#fff7e8", mid: "#e9d1ad", deep: "#a78365", edge: "#fff0d4", heart: "#73513d" }
};

const TYPES = ["pinkRose", "redRose", "greenRose", "sunflower", "lavender", "ivory"];

// Hero blooms are large and individually animated. Smaller garden flowers are cached sprites.
const HERO_FLOWERS = [
  { x: -0.36, y: 0.82, size: 0.70, type: "redRose", tilt: -0.22 },
  { x: -0.29, y: 0.72, size: 0.78, type: "pinkRose", tilt: -0.16 },
  { x: -0.21, y: 0.80, size: 0.66, type: "sunflower", tilt: -0.11 },
  { x: -0.13, y: 0.68, size: 0.88, type: "greenRose", tilt: -0.07 },
  { x: -0.045, y: 0.76, size: 0.82, type: "redRose", tilt: -0.025 },
  { x: 0.045, y: 0.70, size: 1.05, type: "pinkRose", tilt: 0.035 },
  { x: 0.14, y: 0.78, size: 0.79, type: "sunflower", tilt: 0.08 },
  { x: 0.225, y: 0.69, size: 0.88, type: "lavender", tilt: 0.12 },
  { x: 0.31, y: 0.80, size: 0.72, type: "redRose", tilt: 0.18 },
  { x: 0.39, y: 0.73, size: 0.68, type: "greenRose", tilt: 0.23 },
  { x: 0.0, y: 0.61, size: 0.58, type: "ivory", tilt: 0.01 }
];

const ROSE_RINGS = [
  { count: 12, length: 0.92, width: 0.46, radius: 0.10, start: 0.00, offset: 0.00 },
  { count: 10, length: 0.76, width: 0.44, radius: 0.055, start: 0.58, offset: 0.18 },
  { count: 8, length: 0.59, width: 0.40, radius: 0.015, start: 1.02, offset: 0.04 },
  { count: 6, length: 0.40, width: 0.35, radius: -0.02, start: 1.38, offset: 0.20 }
];

const SUNFLOWER_RINGS = [
  { count: 20, length: 1.02, width: 0.22, radius: 0.12, start: 0.00, offset: 0.00 },
  { count: 14, length: 0.69, width: 0.24, radius: 0.04, start: 0.78, offset: 0.10 }
];

function ringsFor(type) {
  return type === "sunflower" ? SUNFLOWER_RINGS : ROSE_RINGS;
}

function drawLeaf(ctx, x, y, scale, direction, age) {
  const reveal = smooth(age / 0.55);
  if (reveal <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(direction * 0.58);
  ctx.scale(reveal * scale, reveal * scale);

  const leafGradient = ctx.createLinearGradient(-22, -4, 24, 5);
  leafGradient.addColorStop(0, "#284e48");
  leafGradient.addColorStop(0.55, "#659778");
  leafGradient.addColorStop(1, "#b0c69a");
  ctx.fillStyle = leafGradient;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(7, -17, 26, -18, 34, -1);
  ctx.bezierCurveTo(24, 13, 8, 11, 0, 0);
  ctx.fill();
  ctx.strokeStyle = "rgba(229, 239, 203, 0.48)";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.quadraticCurveTo(16, -3, 30, -2);
  ctx.stroke();
  ctx.restore();
}

function drawPetal(ctx, size, ring, angle, reveal, palette, variation = 0) {
  if (reveal <= 0) return;
  const open = smooth(reveal);
  const length = size * ring.length * (1 + variation * 0.035);
  const width = size * ring.width * (1 + variation * 0.025);
  const lift = 0.12 + open * 0.88;

  ctx.save();
  ctx.rotate(angle);
  ctx.translate(0, -size * ring.radius);
  ctx.scale(lift, lift);

  // Soft cast shadow beneath every petal creates overlapping layers.
  ctx.fillStyle = "rgba(29, 12, 28, 0.22)";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-width * 0.85, -length * 0.22, -width * 0.78, -length * 0.84, 0, -length);
  ctx.bezierCurveTo(width * 0.78, -length * 0.84, width * 0.85, -length * 0.22, 0, 0);
  ctx.fill();

  const gradient = ctx.createLinearGradient(-width * 0.62, 0, width * 0.42, -length);
  gradient.addColorStop(0, palette.deep);
  gradient.addColorStop(0.32, palette.mid);
  gradient.addColorStop(0.78, palette.light);
  gradient.addColorStop(1, palette.edge);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-width * 0.78, -length * 0.2, -width * 0.72, -length * 0.8, -width * 0.1, -length);
  ctx.quadraticCurveTo(0, -length * 1.15, width * 0.1, -length);
  ctx.bezierCurveTo(width * 0.72, -length * 0.8, width * 0.78, -length * 0.2, 0, 0);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(255, 248, 244, 0.28)";
  ctx.lineWidth = Math.max(0.55, size * 0.009);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -length * 0.08);
  ctx.quadraticCurveTo(width * 0.12, -length * 0.48, width * 0.025, -length * 0.88);
  ctx.strokeStyle = "rgba(255, 252, 248, 0.22)";
  ctx.lineWidth = Math.max(0.5, size * 0.007);
  ctx.stroke();
  ctx.restore();
}

function drawFlowerCenter(ctx, size, type, palette) {
  const radius = size * (type === "sunflower" ? 0.27 : 0.13);
  if (type === "sunflower") {
    const disk = ctx.createRadialGradient(-radius * 0.25, -radius * 0.28, 1, 0, 0, radius);
    disk.addColorStop(0, "#9b6730");
    disk.addColorStop(0.55, "#5f3a24");
    disk.addColorStop(1, "#2f211d");
    ctx.fillStyle = disk;
    ctx.beginPath(); ctx.arc(0, 0, radius, 0, TAU); ctx.fill();
    ctx.fillStyle = "rgba(244, 196, 105, 0.72)";
    for (let i = 0; i < 42; i++) {
      const angle = i * 2.399963;
      const r = radius * Math.sqrt((i + 0.5) / 42);
      ctx.beginPath(); ctx.arc(Math.cos(angle) * r, Math.sin(angle) * r, Math.max(0.55, size * 0.011), 0, TAU); ctx.fill();
    }
    return;
  }

  const center = ctx.createRadialGradient(-radius * 0.25, -radius * 0.3, 1, 0, 0, radius * 1.3);
  center.addColorStop(0, "#fff1cc");
  center.addColorStop(0.38, palette.light);
  center.addColorStop(1, palette.heart);
  ctx.fillStyle = center;
  ctx.beginPath(); ctx.arc(0, 0, radius, 0, TAU); ctx.fill();
  ctx.fillStyle = "rgba(255, 235, 186, 0.76)";
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * TAU;
    ctx.beginPath(); ctx.arc(Math.cos(angle) * radius * 0.52, Math.sin(angle) * radius * 0.52, Math.max(0.65, size * 0.012), 0, TAU); ctx.fill();
  }
}

function drawFullFlower(ctx, type, palette, size) {
  const rings = ringsFor(type);
  rings.forEach((ring, ringIndex) => {
    for (let i = 0; i < ring.count; i++) {
      const angle = (i / ring.count) * TAU + ring.offset + ringIndex * 0.1;
      drawPetal(ctx, size, ring, angle, 1, palette, i % 3 - 1);
    }
  });
  drawFlowerCenter(ctx, size, type, palette);
}

function makeFlowerSprite(type) {
  const canvas = document.createElement("canvas");
  canvas.width = 112;
  canvas.height = 112;
  const ctx = canvas.getContext("2d");
  ctx.translate(56, 56);
  const palette = PALETTES[type];
  drawFullFlower(ctx, type === "sunflower" ? "sunflower" : "rose", palette, 39);
  return canvas;
}

export function createFlowerGarden() {
  let width = window.innerWidth;
  let height = window.innerHeight;
  let fieldFlowers = [];
  let sprites = {};

  function resize(nextWidth = window.innerWidth, nextHeight = window.innerHeight) {
    width = nextWidth;
    height = nextHeight;
    sprites = Object.fromEntries(TYPES.map((type) => [type, makeFlowerSprite(type)]));

    const count = width < 650 ? CONFIG.particles.mobileFieldFlowers : CONFIG.particles.desktopFieldFlowers;
    fieldFlowers = Array.from({ length: count }, (_, index) => {
      const type = TYPES[Math.floor(Math.random() * TYPES.length)];
      return {
        x: random(0.015, 0.985),
        y: random(0.10, 0.97),
        size: random(10, width < 650 ? 24 : 34),
        type,
        rotation: random(0, TAU),
        phase: random(0, TAU),
        delay: random(0, CONFIG.flowers.fieldRevealSeconds),
        opacity: random(0.34, 0.68),
        depth: random(0.55, 1.2),
        index
      };
    });
  }

  function drawStem(ctx, flower, index, elapsed, cx, baseY, delayScale) {
    const start = index * CONFIG.flowers.flowerStagger * delayScale;
    const grow = smooth((elapsed - start) / 0.9);
    if (grow <= 0) return;

    const scale = Math.min(Math.min(width, height) / 620, 1.08);
    const x = cx + flower.x * width * 0.82;
    const y = flower.y * height;
    const startX = cx + flower.x * width * 0.17;
    const controlX = startX + (x - startX) * 0.68 + flower.tilt * 30 * scale;
    const currentY = y + 14 * scale;

    ctx.save();
    ctx.globalAlpha = grow * 0.92;
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(1.4, 2.5 * scale);
    const stemGradient = ctx.createLinearGradient(startX, baseY, x, currentY);
    stemGradient.addColorStop(0, "#244638");
    stemGradient.addColorStop(0.58, "#568765");
    stemGradient.addColorStop(1, "#91b87c");
    ctx.strokeStyle = stemGradient;
    ctx.beginPath(); ctx.moveTo(startX, baseY); ctx.quadraticCurveTo(controlX, (baseY + currentY) * 0.52, x, currentY); ctx.stroke();

    const stemLength = baseY - currentY;
    drawLeaf(ctx, startX + (x - startX) * 0.40, baseY - stemLength * 0.33, 0.72 * scale, index % 2 === 0 ? 1 : -1, elapsed - start - 0.28);
    drawLeaf(ctx, startX + (x - startX) * 0.67, baseY - stemLength * 0.60, 0.58 * scale, index % 2 === 0 ? -1 : 1, elapsed - start - 0.52);
    ctx.restore();
  }

  function drawHeroFlower(ctx, flower, index, elapsed, cx, delayScale) {
    const flowerStart = index * CONFIG.flowers.flowerStagger * delayScale;
    const scale = Math.min(Math.min(width, height) / 620, 1.08);
    const flowerSize = Math.min(width, height) * 0.066 * flower.size;
    const x = cx + flower.x * width * 0.82;
    const y = flower.y * height;
    const palette = PALETTES[flower.type];
    const rings = ringsFor(flower.type);
    const lastRing = rings[rings.length - 1];
    const lastPetalStart = flowerStart + (lastRing.start + (lastRing.count - 1) * CONFIG.flowers.petalStagger) * delayScale;
    const fullyOpenAt = Math.max(lastPetalStart + CONFIG.flowers.petalDuration, flowerStart + 2.45 * delayScale);

    // Once a bloom is fully open, use its cached sprite instead of redrawing every petal.
    if (elapsed >= fullyOpenAt) {
      const spriteSize = flowerSize * (112 / 39);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(flower.tilt);
      ctx.drawImage(sprites[flower.type], -spriteSize * 0.5, -spriteSize * 0.5, spriteSize, spriteSize);
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(flower.tilt);
    rings.forEach((ring, ringIndex) => {
      for (let petal = 0; petal < ring.count; petal++) {
        const stagger = petal * CONFIG.flowers.petalStagger;
        const start = flowerStart + (ring.start + stagger) * delayScale;
        const reveal = clamp((elapsed - start) / CONFIG.flowers.petalDuration);
        if (reveal <= 0) continue;
        const angle = (petal / ring.count) * TAU + ring.offset + ringIndex * 0.1;
        drawPetal(ctx, flowerSize, ring, angle, reveal, palette, petal % 3 - 1);
      }
    });

    const centreStart = flowerStart + 2.0 * delayScale;
    const centreReveal = smooth((elapsed - centreStart) / 0.45);
    if (centreReveal > 0) {
      ctx.globalAlpha = centreReveal;
      drawFlowerCenter(ctx, flowerSize, flower.type, palette);
    }
    ctx.restore();
  }

  function drawFlowerField(ctx, elapsed, floralProgress) {
    for (const flower of fieldFlowers) {
      const appear = smooth((elapsed - flower.delay) / 0.85);
      if (appear <= 0) continue;
      const breathe = 1 + Math.sin(elapsed * 0.36 + flower.phase) * 0.035;
      const size = flower.size * breathe * flower.depth;
      ctx.save();
      ctx.globalAlpha = appear * flower.opacity * (0.68 + floralProgress * 0.32);
      ctx.translate(flower.x * width, flower.y * height);
      ctx.rotate(flower.rotation + Math.sin(elapsed * 0.18 + flower.phase) * 0.035);
      ctx.drawImage(sprites[flower.type], -size * 0.5, -size * 0.5, size, size);
      ctx.restore();
    }
  }

  function draw(ctx, elapsed, active, delayScale = 1, floralProgress = 1) {
    if (floralProgress <= 0) return;
    const seconds = Math.max(0, elapsed);
    const cx = width * 0.5;
    const baseY = height * 1.02;

    // Hundreds of small cached flowers fill the background without expensive redraws.
    drawFlowerField(ctx, seconds, floralProgress);

    // A larger bouquet grows in front; each individual petal unfolds over 0.5 seconds.
    HERO_FLOWERS.forEach((flower, index) => drawStem(ctx, flower, index, seconds, cx, baseY, delayScale));
    HERO_FLOWERS.forEach((flower, index) => drawHeroFlower(ctx, flower, index, seconds, cx, delayScale));
  }

  resize();
  return { resize, draw };
}
