# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Curl Chaser is an endless surf-runner browser game: TypeScript + Three.js, built with Vite. Netlify runs `npm run build` and publishes `dist/` (`netlify.toml`). There are no tests and no linter. `tsc` in `strict` mode is the check.

- `index.html` holds the markup, CSS and the `<script type="module" src="/src/main.ts">` entry.
- `src/*.ts` is the 3D game. Three.js 0.149.0 is pinned from npm (`@types/three` is pinned to match), and every module uses `import * as THREE from 'three'`.
- `classic/index.html` is the original 2D canvas version. It's a self-contained single file with an inline script, shares no code with the 3D game, and is listed as a second page in `vite.config.ts`.

## Commands

```sh
npm run dev        # Vite dev server at http://localhost:5173 (hot reload)
npm run typecheck  # tsc --noEmit; run after every change
npm run build      # typecheck, then build into dist/
npm run preview    # serve the built dist/ (the service worker only runs here, not in dev)
npm run icons      # regenerate public/icons/*.png with scripts/make-icon.py (pure Python)
```

There are no asset files: textures are drawn onto canvases at runtime and all sound is synthesised with Web Audio.

## Code style

The JS is written in a dense, terse style: short identifiers (`px`, `vy`, `cs`, `tT`, `$`), many statements per line, and almost no whitespace. Match it when editing, and make targeted edits rather than reformatting. Read the exact line before editing because lines are long.

## Architecture (`src/`)

**Shared state:** all mutable game state is in the single `S` object in `state.ts`, typed by `State`. `Obstacle`, `Barrel`, `ObsKind` and `Phase` are defined there too. ES modules can't reassign imported bindings, so always write `S.px += ...`, never a local copy. Exceptions: `render.ts` takes a read-only snapshot at the top of `sync()`, and `sim.ts` aliases `S.obs`. The comments on `State` document each field.

**Normalised units:** the sim works in normalised floats, and the render layer maps them to world space.
- `px` and `curlX` are forward positions, and `gap = px - curlX` is how far you are ahead of the curl. Multiply by `K` (48) for world units; forward is −z.
- `y` is the position on the face: 0 is the lip and 1 is the bottom. It goes negative in the air. `shape.ts` has `P(s)` (point on the face) and `Nn(s)` (face normal), which convert it to world coordinates.
- `v` is forward speed, `vy` is face velocity (positive means dropping) and `cs` is curl speed.

**Modules:**
- `scene.ts`: renderer, camera, sky, fog, lights, distant coast and ocean.
- `shape.ts`: wave cross-section math and the lip curve `bez()`.
- `wave.ts`: the wave mesh. `buildWave(zs, cz, bc)` rebuilds it every frame around the surfer's z and the curl's z, with `bc` as barrel closure from 0 to 1.
- `particles.ts`: `emit` and `stepParts` over a fixed ring buffer.
- `actors.ts`: the player mesh `me`, obstacle meshes, collision radii, and `placeMe()`, which writes `surfPos` and `surfUp` from `S.y` and `S.px`.
- `sim.ts`: `update(dt)` is the gameplay sim and runs only in `play`. `demo(dt)` drives the menu's attract ride, and `aftermath(dt)` rolls the curl over the surfer after a wipeout. Also `reset`, `spawn` and `wipe`.
- `render.ts`: `sync(dt)` places the surfer, obstacles, spray and camera from `S`.
- `audio.ts`: the `AU` object (its node fields are only valid once `AU.c` is set), with a lazy AudioContext created by `aInit()` on the first user gesture. `sfx(k)` plays one-shot effects, `music()` is a sequencer, and `aUpdate()` sets ambient levels per frame from `S`. `aWake()` suspends audio unless the page is visible and focused and the game isn't paused.
- `hud.ts`: `hud()` updates the score and meters, `ui()` shows the overlay for the current `S.st`, plus the `pop` and `celebrate` popups.
- `main.ts`: game flow (`start`, `pause`, `resume`, `showOver`), input, audio lifecycle, and the loop.

**Startup order:** modules add meshes to the scene as they're evaluated, and `main.ts` imports them in an order that keeps the original draw order. If the WebGL context is lost, which happens on mobile GPUs, `main.ts` stops rendering and the pause panel turns into a reload prompt.

**Main loop:** `S.st` is one of `menu`, `play`, `pause`, `wipe` or `over`. `loop()` caps `dt` at 33ms, runs `update`, `demo` or `aftermath` depending on `S.st`, then `sync`, `hud` and `aUpdate`, and renders. A watchdog suspends audio if frames stop for 500ms, which covers closing the lid, locking the screen and the display sleeping.

**Barrels:** a phase machine on `S.barrel`: `warn` (1.8s), then `on` (6.5s), then `out` (1.6s). Tube time builds up while `gap<.36`.

**PWA:** `vite-plugin-pwa` in `vite.config.ts` generates `manifest.webmanifest` and a Workbox `sw.js` (`registerType:'autoUpdate'`) that precaches both pages and the bundle, and caches Google Fonts at runtime. Files in `public/` (the icons) are copied as-is. If a change doesn't show up in `npm run preview`, the old service worker is still serving it: hard-reload, or clear it in DevTools → Application.

**`?debug` mode** (`debug.ts`): an on-screen log plus URL switches for bisecting GPU problems on phones. Canvas textures skip mipmaps because Chrome 160 on Mali loses the context on `generateMipmap` (crbug.com/551065272); `?mips=1` re-enables them to reproduce.

**localStorage keys:** `curlChaser3dBest` (3D best score), `cc3dSound` (sound and music toggles) and `curlChaserBest` (classic). Every access is wrapped in try/catch.

## Tuning

`README.md` has a table of the main gameplay constants in `update()` in `sim.ts`. If you change the air threshold `S.v>.36`, also change it in `hud.ts` (`ok=S.v>.36`) and move the `.bar u{left:40%}` speed-meter marker in `index.html`. Keep that README table accurate when you change these expressions.
