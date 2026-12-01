import { CONFIG } from "./config.js";

const TAU = Math.PI * 2;
const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const smooth = (value) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};
const random = (min, max) => min + Math.random() * (max - min);

const CLOUD_COLOURS = [
  [105, 105, 220], [130, 78, 178], [62, 117, 185],
  [183, 91, 157], [76, 145, 164], [190, 119, 175]
];

// These are deliberately small background landmarks, not large labelled illustrations.
// Each planet is rendered once to a cached canvas texture when the scene is created.
const PLANETS = [
  { type: "saturn", x: 0.13, y: 0.38, size: 0.040, start: 0.03, end: 0.38, phase: 0.4 },
  { type: "jupiter", x: 0.84, y: 0.57, size: 0.047, start: 0.10, end: 0.53, phase: 1.8 },
  { type: "neptune", x: 0.20, y: 0.73, size: 0.031, start: 0.22, end: 0.66, phase: 2.7 },
  { type: "uranus", x: 0.78, y: 0.22, size: 0.030, start: 0.29, end: 0.72, phase: 4.1 },
  { type: "mars", x: 0.92, y: 0.82, size: 0.023, start: 0.37, end: 0.76, phase: 5.0 },
  { type: "earth", x: 0.08, y: 0.17, size: 0.024, start: 0.43, end: 0.79, phase: 2.2 }
];

const PLANET_PALETTES = {
  jupiter: [[190, 126, 87], [229, 196, 153], [151, 91, 75], [236, 218, 187]],
  saturn: [[181, 153, 116], [226, 207, 169], [151, 127, 105], [239, 224, 194]],
  neptune: [[20, 61, 133], [39, 105, 190], [72, 153, 210], [12, 39, 101]],
  uranus: [[93, 164, 175], [155, 210, 207], [65, 131, 153], [190, 222, 211]],
  mars: [[135, 58, 43], [190, 91, 61], [91, 43, 42], [222, 139, 94]],
  earth: [[17, 76, 132], [33, 118, 166], [44, 119, 83], [151, 192, 154]]
};

function seededNoise(x, y, seed) {
  return (
    Math.sin((x * 13.1 + seed) * 1.7 + Math.cos(y * 9.4 - seed)) * 0.34 +
    Math.sin((y * 19.7 - seed) * 1.2 + Math.cos(x * 7.3 + seed * 0.7)) * 0.27 +
    Math.sin((x * 37.1 + y * 23.8 + seed) * 0.72) * 0.18 +
    Math.cos((x * 61.3 - y * 42.2 - seed) * 0.46) * 0.12
  );
}

function mixColour(a, b, amount) {
  const t = clamp(amount);
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t
  ];
}

function createPlanetTexture(type, size = 176) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(size, size);
  const palette = PLANET_PALETTES[type];
  const seed = Object.keys(PLANET_PALETTES).indexOf(type) + 3.7;

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const nx = (px / (size - 1)) * 2 - 1;
      const ny = (py / (size - 1)) * 2 - 1;
      const radiusSquared = nx * nx + ny * ny;
      const offset = (py * size + px) * 4;
      if (radiusSquared > 0.985) {
        image.data[offset + 3] = 0;
        continue;
      }

      const noise = seededNoise(nx, ny, seed);
      let colour;
      if (type === "jupiter" || type === "saturn") {
        const bands = Math.sin(ny * (type === "jupiter" ? 29 : 23) + noise * 2.4 + Math.sin(nx * 8 + ny * 5) * 0.8);
        const bandTone = (bands + 1) * 0.5;
        colour = mixColour(palette[0], palette[1], smooth(bandTone));
        colour = mixColour(colour, palette[2], clamp((noise + 0.42) * 0.30));
        if (Math.abs(bands) > 0.93) colour = mixColour(colour, palette[3], 0.40);
        if (type === "jupiter") {
          const storm = Math.exp(-(((nx - 0.36) ** 2) / 0.055 + ((ny - 0.23) ** 2) / 0.022));
          colour = mixColour(colour, [172, 78, 54], storm * 0.78);
        }
      } else if (type === "neptune" || type === "uranus") {
        const swirl = Math.sin((ny * 8 + nx * 4 + noise * 2.2) * (type === "neptune" ? 2.2 : 1.5));
        const amount = clamp(0.42 + swirl * 0.22 + noise * 0.25);
        colour = mixColour(palette[0], palette[1], amount);
        colour = mixColour(colour, palette[2], clamp((noise + 0.1) * 0.26));
        if (type === "neptune") colour = mixColour(colour, palette[3], clamp((Math.sin(ny * 30 + noise * 3) - 0.78) * 0.22));
      } else if (type === "mars") {
        const mottling = noise * 0.45 + Math.sin(nx * 17 + ny * 11 + noise * 3) * 0.16;
        colour = mixColour(palette[0], palette[1], clamp(0.44 + mottling));
        colour = mixColour(colour, palette[2], clamp((-noise - 0.08) * 0.38));
        const crater = Math.sin(nx * 38 + Math.cos(ny * 21)) * Math.cos(ny * 35 + nx * 8);
        if (crater > 0.88) colour = mixColour(colour, palette[3], 0.22);
      } else {
        const land = Math.sin(nx * 8 + noise * 3) + Math.cos(ny * 10 - noise * 2) + noise * 2.4;
        colour = land > 0.86 ? palette[2] : palette[0];
        colour = mixColour(colour, palette[1], clamp((noise + 0.18) * 0.22));
        if (land > 1.35) colour = mixColour(colour, palette[3], 0.48);
      }

      // A baked-in limb darkening makes the small planets read as spheres, not flat discs.
      const limb = Math.sqrt(Math.max(0, 1 - radiusSquared));
      const lighting = clamp(0.42 + limb * 0.70 - nx * 0.12 - ny * 0.10, 0.16, 1.08);
      image.data[offset] = Math.round(colour[0] * lighting);
      image.data[offset + 1] = Math.round(colour[1] * lighting);
      image.data[offset + 2] = Math.round(colour[2] * lighting);
      image.data[offset + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);

  // Soft atmospheric rim and a restrained daylight glint.
  const rim = ctx.createRadialGradient(size * 0.34, size * 0.27, size * 0.08, size * 0.52, size * 0.52, size * 0.72);
  rim.addColorStop(0.72, "rgba(255,255,255,0)");
  rim.addColorStop(0.91, "rgba(8,12,34,0.08)");
  rim.addColorStop(1, "rgba(3,6,24,0.56)");
  ctx.fillStyle = rim;
  ctx.beginPath(); ctx.arc(size / 2, size / 2, size * 0.495, 0, TAU); ctx.fill();
  const glint = ctx.createRadialGradient(size * 0.29, size * 0.23, 1, size * 0.29, size * 0.23, size * 0.30);
  glint.addColorStop(0, "rgba(255,255,255,0.27)");
  glint.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glint;
  ctx.beginPath(); ctx.arc(size / 2, size / 2, size * 0.49, 0, TAU); ctx.fill();
  return canvas;
}

export function createSky() {
  let width = window.innerWidth;
  let height = window.innerHeight;
  let stars = [];
  let galaxyStars = [];
  let clouds = [];
  let ambientWords = [];
  const planetTextures = Object.fromEntries(Object.keys(PLANET_PALETTES).map((type) => [type, createPlanetTexture(type)]));

  function makeStar() {
    return {
      x: random(-1.65, 1.65), y: random(-1.65, 1.65), z: random(0.2, 1),
      size: random(0.38, 1.9), phase: random(0, TAU), warmth: Math.random(),
      cross: Math.random() > 0.984
    };
  }

  function makeGalaxyStar() {
    const x = random(-0.08, 1.08);
    const centerLine = 0.53 - (x - 0.5) * 0.43;
    // A bell-shaped distribution builds the Milky Way's broad diagonal star band.
    const spread = random(-1, 1) * random(0.012, 0.115);
    return {
      x, y: centerLine + spread, size: random(0.25, 1.35),
      phase: random(0, TAU), warmth: Math.random(), depth: random(0.35, 1)
    };
  }

  function makeCloud(index) {
    const colour = CLOUD_COLOURS[index % CLOUD_COLOURS.length];
    const x = random(-0.12, 1.12);
    const bandY = 0.53 - (x - 0.5) * 0.43;
    return {
      x, y: bandY + random(-0.23, 0.23), radius: random(0.12, 0.32),
      aspect: random(0.9, 2.0), rotation: random(-0.8, 0.8),
      phase: random(0, TAU), speed: random(3, 13),
      opacity: random(0.035, 0.085), colour
    };
  }

  function makeAmbientWord(text, index) {
  const colours = [
    "#f4d9f0",
    "#dce6ff",
    "#ffe8c9",
    "#e8d8ff",
    "#f5cddd"
  ];

  return {
    text: text.slice(0, 78),

    // Starting position along the horizontal journey
    phase: Math.random(),

    // Time taken to travel across the screen
    duration: random(19, 41),

    // Random vertical position
    y: random(0.08, 0.90),

    // Natural floating movement
    verticalPhase: random(0, TAU),
    verticalSpeed: random(0.55, 0.95),
    sway: random(10, 24),

    // Slight rotation
    rotation: random(-0.14, 0.14),

    // Visibility and appearance
    opacity: random(0.60, 0.78),
    size: width < 650
      ? random(12, 16)
      : random(15, 23),

    colour: colours[index % colours.length]
  };
}

  function setAmbientWords(words = []) {
    ambientWords = words.slice(0, 12).map(makeAmbientWord);
  }

  function resize(nextWidth = window.innerWidth, nextHeight = window.innerHeight) {
    width = nextWidth;
    height = nextHeight;
    const isMobile = width < 650;
    const starCount = isMobile ? CONFIG.particles.mobileStars : CONFIG.particles.desktopStars;
    stars = Array.from({ length: starCount }, makeStar);
    galaxyStars = Array.from({ length: isMobile ? 420 : 950 }, makeGalaxyStar);
    clouds = Array.from({ length: CONFIG.particles.nebulaClouds + 10 }, (_, index) => makeCloud(index));
  }

  function drawMilkyWay(ctx, elapsed, progress) {
    const fade = 1 - smooth((progress - 0.42) / 0.30);
    if (fade <= 0.005) return;

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.translate(width * 0.5, height * 0.51);
    ctx.rotate(-0.37);

    const longSide = Math.max(width, height) * 1.28;
    const shortSide = Math.min(width, height) * 0.60;
    const band = ctx.createRadialGradient(0, 0, shortSide * 0.02, 0, 0, shortSide * 0.96);
    band.addColorStop(0, `rgba(183, 174, 255, ${0.15 * fade})`);
    band.addColorStop(0.20, `rgba(117, 119, 205, ${0.13 * fade})`);
    band.addColorStop(0.48, `rgba(105, 89, 167, ${0.09 * fade})`);
    band.addColorStop(0.77, `rgba(71, 84, 150, ${0.035 * fade})`);
    band.addColorStop(1, "rgba(48, 57, 110, 0)");
    ctx.fillStyle = band;
    ctx.beginPath(); ctx.ellipse(0, 0, longSide * 0.73, shortSide * 0.54, 0, 0, TAU); ctx.fill();

    // A brighter central galactic core, softened so it does not compete with the destination star.
    const core = ctx.createRadialGradient(-width * 0.02, 0, 1, -width * 0.02, 0, shortSide * 0.48);
    core.addColorStop(0, `rgba(225, 215, 255, ${0.18 * fade})`);
    core.addColorStop(0.24, `rgba(157, 148, 230, ${0.09 * fade})`);
    core.addColorStop(1, "rgba(125, 117, 210, 0)");
    ctx.fillStyle = core;
    ctx.beginPath(); ctx.ellipse(-width * 0.02, 0, longSide * 0.50, shortSide * 0.24, 0, 0, TAU); ctx.fill();

    // A subtle dust lane gives the Milky Way more photographic depth.
    ctx.save();
    ctx.rotate(0.035);
    ctx.strokeStyle = `rgba(7, 9, 27, ${0.12 * fade})`;
    ctx.lineWidth = Math.max(9, shortSide * 0.075);
    ctx.beginPath();
    ctx.moveTo(-longSide * 0.78, shortSide * 0.045);
    ctx.bezierCurveTo(-longSide * 0.28, -shortSide * 0.10, longSide * 0.22, shortSide * 0.12, longSide * 0.78, -shortSide * 0.04);
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (const star of galaxyStars) {
      const twinkle = 0.63 + Math.sin(elapsed * 0.72 + star.phase) * 0.26;
      const alpha = fade * twinkle * star.depth * (star.warmth > 0.83 ? 0.85 : 0.62);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = star.warmth > 0.83 ? "#fff0d8" : star.warmth < 0.22 ? "#b9ccff" : "#e4e3ff";
      const x = star.x * width;
      const y = star.y * height;
      ctx.beginPath(); ctx.arc(x, y, star.size, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawNebula(ctx, elapsed, active, floralProgress) {
    const fade = 1 - smooth((floralProgress - 0.28) / 0.72) * 0.24;
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (const cloud of clouds) {
      const drift = active
        ? Math.sin(elapsed * cloud.speed * 0.08 + cloud.phase) * 12
        : Math.sin(elapsed * 0.035 + cloud.phase) * 3;
      const cx = cloud.x * width + drift;
      const cy = cloud.y * height + Math.cos(elapsed * 0.025 + cloud.phase) * 8;
      const radius = Math.min(width, height) * cloud.radius;
      const [r, g, b] = cloud.colour;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(cloud.rotation + Math.sin(elapsed * 0.012 + cloud.phase) * 0.025);
      ctx.scale(cloud.aspect, 1);
      const haze = ctx.createRadialGradient(0, 0, radius * 0.02, 0, 0, radius);
      haze.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${cloud.opacity * 1.9 * fade})`);
      haze.addColorStop(0.38, `rgba(${r}, ${g}, ${b}, ${cloud.opacity * fade})`);
      haze.addColorStop(0.72, `rgba(${r}, ${g}, ${b}, ${cloud.opacity * 0.28 * fade})`);
      haze.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = haze;
      ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawStarfield(ctx, progress, delta, active, elapsed) {
    const travelProgress = clamp((elapsed - CONFIG.story.openingWordsSeconds) / CONFIG.story.travelDurationSeconds);
    const travel = active && elapsed > CONFIG.story.openingWordsSeconds
      ? 0.025 + smooth(travelProgress) * 0.68
      : 0;
    const fade = 1 - smooth((progress - 0.78) / 0.2) * 0.35;
    const centerX = width * 0.5;
    const centerY = height * 0.43;

    for (const star of stars) {
      if (active && travel > 0) {
        star.z -= travel * delta * (0.34 + star.size * 0.42);
        if (star.z < 0.17) Object.assign(star, makeStar(), { z: 1 });
      }
      const perspective = 0.7 / star.z;
      const x = centerX + star.x * width * 0.5 * perspective;
      const y = centerY + star.y * height * 0.5 * perspective;
      if (x < -35 || x > width + 35 || y < -35 || y > height + 35) continue;
      const radius = clamp((1.18 / star.z) * star.size, 0.35, 4.1);
      const twinkle = 0.72 + Math.sin(elapsed * 1.1 + star.phase) * 0.2;
      const alpha = clamp((0.22 + (1 - star.z) * 0.68) * twinkle * fade, 0, 0.92);
      ctx.globalAlpha = alpha;

      if (active && travel > 0.48 && star.z < 0.39) {
        const oldZ = Math.min(1, star.z + travel * delta * 1.25);
        const oldPerspective = 0.7 / oldZ;
        const oldX = centerX + star.x * width * 0.5 * oldPerspective;
        const oldY = centerY + star.y * height * 0.5 * oldPerspective;
        ctx.strokeStyle = star.warmth > 0.78 ? "#ffe7c0" : "#c9d8ff";
        ctx.lineWidth = Math.min(1.1, radius * 0.36);
        ctx.beginPath(); ctx.moveTo(oldX, oldY); ctx.lineTo(x, y); ctx.stroke();
      }

      ctx.fillStyle = star.warmth > 0.82 ? "#ffe7c7" : star.warmth < 0.2 ? "#b9d8ff" : "#e7e9ff";
      ctx.beginPath(); ctx.arc(x, y, radius, 0, TAU); ctx.fill();
      if (star.cross && radius > 1.5) {
        ctx.strokeStyle = `rgba(236, 231, 255, ${alpha * 0.38})`;
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(x - radius * 2.3, y); ctx.lineTo(x + radius * 2.3, y);
        ctx.moveTo(x, y - radius * 2.3); ctx.lineTo(x, y + radius * 2.3);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawSaturnRings(ctx, x, y, radius, alpha, foreground = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.22);
    ctx.scale(1, 0.34);
    ctx.globalAlpha = alpha;
    const gradient = ctx.createLinearGradient(-radius * 2.2, 0, radius * 2.2, 0);
    gradient.addColorStop(0, "rgba(177,153,123,0.02)");
    gradient.addColorStop(0.18, "rgba(222,204,169,0.55)");
    gradient.addColorStop(0.43, "rgba(245,229,196,0.82)");
    gradient.addColorStop(0.60, "rgba(169,145,119,0.62)");
    gradient.addColorStop(0.86, "rgba(226,207,174,0.46)");
    gradient.addColorStop(1, "rgba(177,153,123,0.01)");
    ctx.strokeStyle = gradient;
    ctx.lineWidth = radius * 0.34;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 2.05, radius * 0.82, 0, foreground ? 0.02 : Math.PI, foreground ? Math.PI - 0.02 : TAU);
    ctx.stroke();
    ctx.restore();
  }

  function drawPlanet(ctx, x, y, radius, type, alpha) {
    if (type === "saturn") drawSaturnRings(ctx, x, y, radius, alpha, false);
    if (type === "uranus") {
      ctx.save(); ctx.translate(x, y); ctx.rotate(-0.32); ctx.scale(1, 0.30);
      ctx.globalAlpha = alpha * 0.56;
      ctx.strokeStyle = "rgba(156, 210, 216, 0.70)";
      ctx.lineWidth = Math.max(1, radius * 0.13);
      ctx.beginPath(); ctx.ellipse(0, 0, radius * 1.52, radius * 0.58, 0, 0, TAU); ctx.stroke();
      ctx.restore();
    }

    const texture = planetTextures[type];
    ctx.save();
    ctx.globalAlpha = alpha;
    const size = radius * 2.12;
    ctx.drawImage(texture, x - size / 2, y - size / 2, size, size);
    ctx.restore();

    if (type === "saturn") drawSaturnRings(ctx, x, y, radius, alpha * 0.86, true);
  }

  function drawPlanets(ctx, progress, elapsed, duration) {
    const journey = clamp((elapsed - CONFIG.story.openingWordsSeconds) / Math.max(8, duration - CONFIG.story.openingWordsSeconds));
    const finalFade = 1 - smooth((progress - 0.37) / 0.12);
    if (finalFade <= 0.005) return;

    for (const planet of PLANETS) {
      const appear = smooth((journey - planet.start) / 0.10);
      const disappear = 1 - smooth((journey - planet.end) / 0.12);
      const alpha = appear * disappear * finalFade * 0.78;
      if (alpha <= 0.01) continue;
      const driftX = Math.sin(elapsed * 0.035 + planet.phase) * width * 0.009;
      const driftY = Math.cos(elapsed * 0.028 + planet.phase) * height * 0.009;
      const radius = Math.min(width, height) * planet.size;
      drawPlanet(ctx, planet.x * width + driftX, planet.y * height + driftY, radius, planet.type, alpha);
    }
  }

  function drawAmbientWords(ctx, elapsed, floralProgress) {
  if (!ambientWords.length) return;

  // Floating text during the opening.
  const openingFade =
    1 - smooth(
      (elapsed - CONFIG.story.openingWordsSeconds) / 1.35
    );

  // Bring the same floating text back near the floral ending.
  const finaleFade =
    smooth((floralProgress - 0.48) / 0.22) * 0.86;

  const visibility = Math.max(openingFade, finaleFade);

  if (visibility <= 0.005) return;

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (const word of ambientWords) {

    // Move continuously from left to right.
    const travel =
      (word.phase + elapsed / word.duration) % 1;

    const x =
      (travel * 1.3 - 0.15) * width;

    // Make the words gently float vertically.
    const floatY =
      Math.sin(elapsed * word.verticalSpeed + word.verticalPhase)
      * word.sway;

    const floatX =
      Math.cos(elapsed * word.verticalSpeed * 0.7 + word.verticalPhase)
      * 10;

    // Smooth appearance and disappearance at screen edges.
    const fadeIn = smooth(travel / 0.10);

    const fadeOut =
      1 - smooth((travel - 0.88) / 0.12);

    const edgeFade = fadeIn * fadeOut;

    ctx.save();

    ctx.translate(
      x + floatX,
      word.y * height + floatY
    );

    ctx.rotate(
      word.rotation +
      Math.sin(elapsed * 0.20 + word.verticalPhase) * 0.025
    );

    ctx.globalAlpha =
      word.opacity * visibility * edgeFade;

    ctx.font =
      `italic 600 ${word.size}px Georgia, serif`;

    ctx.fillStyle = word.colour;

    ctx.shadowColor = "rgba(190, 175, 255, 0.82)";
    ctx.shadowBlur = 17;

    ctx.fillText(
      word.text,
      0,
      0,
      Math.min(width * 0.56, 520)
    );

    ctx.restore();
  }

  ctx.restore();
}

  function drawCelestialClouds(ctx, reveal, elapsed) {
    if (reveal <= 0) return;
    const cx = width * 0.5;
    const cy = height * 0.40;
    const radius = Math.min(width, height) * (0.15 + reveal * 0.15);
    const breathe = 1 + Math.sin(elapsed * 0.22) * 0.025;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(breathe, breathe);
    ctx.globalCompositeOperation = "screen";
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, radius * 2.8);
    glow.addColorStop(0, `rgba(255, 248, 231, ${0.36 * reveal})`);
    glow.addColorStop(0.18, `rgba(185, 195, 255, ${0.22 * reveal})`);
    glow.addColorStop(0.48, `rgba(139, 117, 214, ${0.1 * reveal})`);
    glow.addColorStop(1, "rgba(100, 80, 160, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(-radius * 3, -radius * 3, radius * 6, radius * 6);

    // Abstract celestial arcs suggest a natural formation in the clouds, never a person.
    for (let i = 0; i < 9; i++) {
      const angle = (i / 9) * TAU + elapsed * 0.018;
      const inner = radius * (0.25 + (i % 3) * 0.08);
      const outer = radius * (0.8 + (i % 2) * 0.25);
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner * 0.72);
      ctx.bezierCurveTo(
        Math.cos(angle + 0.35) * outer, Math.sin(angle + 0.35) * outer * 0.75,
        Math.cos(angle + 0.92) * inner * 0.65, Math.sin(angle + 0.92) * outer * 0.8,
        Math.cos(angle + 1.1) * outer * 0.72, Math.sin(angle + 1.1) * inner * 0.64
      );
      ctx.strokeStyle = `rgba(220, 218, 255, ${0.09 * reveal})`;
      ctx.lineWidth = Math.max(1, radius * 0.028);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBrightStar(ctx, reveal, elapsed) {
    if (reveal <= 0) return;
    const cx = width * 0.5;
    const cy = height * 0.40;
    const pulse = 1 + Math.sin(elapsed * 0.85) * 0.035;
    const size = Math.min(width, height) * (0.018 + reveal * 0.048) * pulse;
    const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 7.2);
    halo.addColorStop(0, `rgba(255, 255, 249, ${0.98 * reveal})`);
    halo.addColorStop(0.1, `rgba(255, 239, 208, ${0.7 * reveal})`);
    halo.addColorStop(0.3, `rgba(201, 202, 255, ${0.28 * reveal})`);
    halo.addColorStop(0.62, `rgba(133, 139, 224, ${0.09 * reveal})`);
    halo.addColorStop(1, "rgba(150, 143, 255, 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(cx - size * 7.2, cy - size * 7.2, size * 14.4, size * 14.4);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = reveal;
    ctx.globalCompositeOperation = "screen";
    ctx.strokeStyle = "rgba(255, 246, 224, 0.76)";
    ctx.lineWidth = Math.max(1, size * 0.025);
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * TAU + elapsed * 0.018;
      const inner = size * 0.85;
      const outer = size * (1.35 + (i % 2) * 0.7);
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
      ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
      ctx.stroke();
    }
    const core = ctx.createRadialGradient(-size * 0.2, -size * 0.22, 1, 0, 0, size);
    core.addColorStop(0, "#ffffff");
    core.addColorStop(0.48, "#fff5df");
    core.addColorStop(1, "rgba(255, 220, 170, 0.08)");
    ctx.fillStyle = core;
    ctx.beginPath(); ctx.arc(0, 0, size, 0, TAU); ctx.fill();
    ctx.restore();
  }

function draw(ctx, progress, delta, active, elapsed, floralProgress, duration) {
  const starReveal = smooth((progress - CONFIG.story.starAppears) / 0.2);
  const cloudReveal = smooth((progress - CONFIG.story.celestialReveal) / 0.2);

  drawMilkyWay(ctx, elapsed, progress);
  drawNebula(ctx, elapsed, active, floralProgress);
  drawStarfield(ctx, progress, delta, active, elapsed);
  drawPlanets(ctx, progress, elapsed, duration);
  drawCelestialClouds(ctx, cloudReveal, elapsed);
  drawBrightStar(ctx, starReveal, elapsed);

  // Draw floating words last so they remain visible.
  drawAmbientWords(ctx, elapsed, floralProgress);
}

  resize();
  return { resize, draw, setAmbientWords };
}
