# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Curl Chaser is an endless surf-runner browser game. It's a static site with no build step, no package.json, no tests and no linter. Netlify publishes the repo root as-is (`netlify.toml`).

- `index.html` holds the markup, CSS and the module entry point for the 3D game.
- `src/*.js` is the 3D game, written as plain ES modules. Three.js 0.149.0 comes from jsDelivr through an import map in `index.html`, so every module uses `import * as THREE from 'three'`.
- `classic/index.html` is the original 2D canvas version. It is a self-contained single file and shares no code with the 3D game.

The plan is to move to Vite + TypeScript next. Step 1, splitting the code into modules, is done.

## Running

```sh
npx serve .            # or: python3 -m http.server 8000
```

Serve the folder over HTTP: browsers block ES modules on `file://`. Three.js and Google Fonts load from CDNs, so the game needs network access. There are no asset files: textures are drawn onto canvases at runtime and all sound is synthesised with Web Audio.

To catch syntax errors without a browser, run `for f in src/*.js; do node --input-type=module --check < $f; done`.

## Code style

The JS is written in a dense, terse style: short identifiers (`px`, `vy`, `cs`, `tT`, `$`), many statements per line, and almost no whitespace. Match it when editing, and make targeted edits rather than reformatting. Read the exact line before editing because lines are long.

## Architecture (`src/`)

**Shared state:** all mutable game state is in the single `S` object in `state.js`. ES modules can't reassign imported bindings, so always write `S.px += ...`, never a local copy. Exceptions: `render.js` takes a read-only snapshot at the top of `sync()`, and `sim.js` aliases `S.obs`. The comments in `state.js` document each field.

**Normalised units:** the sim works in normalised floats, and the render layer maps them to world space.
- `px` and `curlX` are forward positions, and `gap = px - curlX` is how far you are ahead of the curl. Multiply by `K` (48) for world units; forward is −z.
- `y` is the position on the face: 0 is the lip and 1 is the bottom. It goes negative in the air. `shape.js` has `P(s)` (point on the face) and `Nn(s)` (face normal), which convert it to world coordinates.
- `v` is forward speed, `vy` is face velocity (positive means dropping) and `cs` is curl speed.

**Modules:**
- `scene.js`: renderer, camera, sky, fog, lights, distant coast and ocean.
- `shape.js`: wave cross-section math and the lip curve `bez()`.
- `wave.js`: the wave mesh. `buildWave(zs, cz, bc)` rebuilds it every frame around the surfer's z and the curl's z, with `bc` as barrel closure from 0 to 1.
- `particles.js`: `emit` and `stepParts` over a fixed ring buffer.
- `actors.js`: the player mesh `me`, obstacle meshes, collision radii, and `placeMe()`, which writes `surfPos` and `surfUp` from `S.y` and `S.px`.
- `sim.js`: `update(dt)` is the gameplay sim and runs only in `play`. `demo(dt)` drives the menu's attract ride, and `aftermath(dt)` rolls the curl over the surfer after a wipeout. Also `reset`, `spawn` and `wipe`.
- `render.js`: `sync(dt)` places the surfer, obstacles, spray and camera from `S`.
- `audio.js`: the `AU` object, with a lazy AudioContext created by `aInit()` on the first user gesture. `sfx(k)` plays one-shot effects, `music()` is a sequencer, and `aUpdate()` sets ambient levels per frame from `S`. `aWake()` suspends audio unless the page is visible and focused and the game isn't paused.
- `hud.js`: `hud()` updates the score and meters, `ui()` shows the overlay for the current `S.st`, plus the `pop` and `celebrate` popups.
- `main.js`: game flow (`start`, `pause`, `resume`, `showOver`), input, audio lifecycle, and the loop.

**Startup order:** modules add meshes to the scene as they're evaluated, and `main.js` imports them in an order that keeps the original draw order. If any module fails to load, including Three.js from the CDN, the `<script type="module">` `onerror` in `index.html` shows a message on the menu.

**Main loop:** `S.st` is one of `menu`, `play`, `pause`, `wipe` or `over`. `loop()` caps `dt` at 33ms, runs `update`, `demo` or `aftermath` depending on `S.st`, then `sync`, `hud` and `aUpdate`, and renders. A watchdog suspends audio if frames stop for 500ms, which covers closing the lid, locking the screen and the display sleeping.

**Barrels:** a phase machine on `S.barrel`: `warn` (1.8s), then `on` (6.5s), then `out` (1.6s). Tube time builds up while `gap<.36`.

**localStorage keys:** `curlChaser3dBest` (3D best score), `cc3dSound` (sound and music toggles) and `curlChaserBest` (classic). Every access is wrapped in try/catch.

## Tuning

`README.md` has a table of the main gameplay constants in `update()` in `sim.js`. If you change the air threshold `S.v>.36`, also change it in `hud.js` (`ok=S.v>.36`) and move the `.bar u{left:40%}` speed-meter marker in `index.html`. Keep that README table accurate when you change these expressions.
