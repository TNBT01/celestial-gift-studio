# A Little Universe — local starter

A lightweight, code-generated digital gift experience. It uses Canvas 2D and native browser audio. There are no external libraries, stock backgrounds, image assets, APIs or build steps.

websites link :- https://tnbt01.github.io/celestial-gift-studio/

## Run locally

### VS Code Live Server
1. Open this folder in VS Code.
2. Open `index.html`.
3. Click **Go Live** (install the Live Server extension if needed).

### Python local server
Open PowerShell in this folder and run:

```powershell
py -m http.server 8000
```

Then open `http://localhost:8000`. Press `Ctrl + C` in PowerShell to stop the server.

Do not open `index.html` by double-clicking it. JavaScript modules need a local web server.

## Project map

```text
celestial-gift-studio/
├── index.html          # Song, message and custom floating-phrase inputs
├── css/
│   └── styles.css      # Layout, colours, typography and message styling
└── js/
    ├── config.js       # Story timing, particle counts and flower settings
    ├── audio.js        # Loads and replays the creator's local music file
    ├── sky.js          # Milky Way, stars, nebula, procedural planet textures and floating phrases
    ├── flowers.js      # Cached flower garden, foreground blooms and petal-by-petal animation
    ├── scene.js        # Combines the sky and flower layers on the canvas
    └── main.js         # Connects inputs, music, timeline and replay control
```

## Where to edit

- **Main message text appearance:** `css/styles.css`
- **Default message and story timings:** `js/config.js` and `index.html`
- **Floating phrases entered by the creator:** the `Floating words / phrases` field in the opening form. Enter one phrase per line (up to 12). The field is intentionally blank by default; no preset phrases are inserted.
- **Milky Way, starfield, planets, cosmic clouds and phrase animation:** `js/sky.js`
- **Planet colour and surface texture formulas:** `PLANET_PALETTES`, `seededNoise()` and `createPlanetTexture()` in `js/sky.js`
- **Flower varieties, colours, arrangement and petal animation:** `js/flowers.js`
- **Falling petals and scene layer composition:** `js/scene.js`
- **Music upload, playback, timeline and replay:** `js/audio.js` and `js/main.js`

## Story sequence

1. The creator selects a song, writes the main message and optionally enters floating phrases.
2. Clicking **Enter the universe** starts the song and visual timeline together.
3. For the first five seconds, the creator's phrases drift through a Milky Way star band and soft nebula clouds.
4. The phrases fade out as the forward journey begins. Smaller, shaded procedural planets appear as distant landmarks. Planet labels are intentionally omitted.
5. A central bright star and abstract celestial cloud formation appear. No human figure is drawn.
6. During the final section, the existing flower garden and falling-petal sequence appears. The creator's phrases return softly behind the message.
7. The message appears directly over the scene with a soft ivory, rose and lavender gradient. There is no message card.
8. When the song ends, the orbital replay control appears. Clicking it restarts the song and the entire visual journey.

## Performance notes

- Canvas 2D only. No Three.js, WebGL framework, video backgrounds or external assets.
- Planet textures are generated once on small offscreen canvases and reused.
- Galaxy stars and regular stars are precomputed on resize.
- Canvas resolution is capped at 1.25× device pixel ratio.
- Star and particle counts are lower on small screens.

## Audio note

The uploaded song stays on the creator's device and is not uploaded anywhere. A recipient-facing shareable version will need a separate publishing/storage design; a local file selected by the creator is not automatically available to someone opening a public link.
