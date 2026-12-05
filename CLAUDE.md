# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Curl Chaser is an endless surf-runner browser game. It's a static site with no build step, no package.json, no tests and no linter. Netlify publishes the repo root as-is (`netlify.toml`).

- `index.html` is the main 3D game: Three.js 0.149.0 from jsDelivr, with HTML, CSS and JS all in one file.
- `classic/index.html` is the original 2D canvas version. It is self-contained and shares no code with the 3D game.

## Running

```sh
npx serve .            # or: python3 -m http.server 8000
```

Three.js and Google Fonts load from CDNs, so the game needs network access. There are no asset files: textures are drawn onto canvases at runtime and all sound is synthesised with Web Audio.

## Code style

The JS is written in a dense, terse style: short identifiers (`px`, `vy`, `cs`, `tT`, `$`), many statements per line, and almost no whitespace. Match it when editing, and make targeted edits rather than reformatting. Read the exact line before editing because lines are long.

## Architecture of `index.html`

All game code sits inside one block scope in a single `<script>`, guarded by `if(!window.THREE)` in case the CDN fails. Its parts, from top to bottom:

1. **Scene setup**: renderer, golden-hour sky and fog, distant coast, ocean. A `ResizeObserver` on `#stage` runs `fit()`, which also changes the FOV by aspect ratio.
2. **Wave geometry**: `ribbon()` and `buildWave(zs, cz, bc)` rebuild the wave face and curl every frame. They follow the surfer position and curl position and use `bc` (barrel closure, 0–1). The lip shape comes from the Bézier in `bez()`.
3. **Entities**: `makeSurfer`, `makeObs`, `spawn`, plus a particle pool (`emit` and `stepParts`).
4. **Simulation** is kept separate from rendering:
   - `update(dt)` is the gameplay sim. It runs only in the `play` state. All gameplay variables are normalised floats: `px` is the forward position, `y` is height on the face (0 is the bottom, 1 is the lip), `v` is speed, `curlX` is the curl position, `gap = px - curlX`, and `cs` is curl speed.
   - `demo(dt)` drives the attract-mode ride behind the menu.
   - `sync(dt)` maps the normalised sim state to 3D: it places the surfer, rebuilds the wave, moves obstacles and the camera.
5. **Audio**: the `AU` object holds a lazily created AudioContext, started in `aInit()` on the first user gesture. `sfx(k)` plays named one-shot effects, `music()` runs a procedural sequencer and `aUpdate()` runs every frame.
6. **UI and state machine**: `st` is one of `menu`, `play`, `pause`, `wipe` or `over`. `ui()` toggles the overlay elements from `st`, and `hud()` updates the score and speed meter. When the window blurs or the tab is hidden, the game pauses and the AudioContext suspends.
7. **Loop**: `loop(now)` caps `dt` at 33ms, picks `update`/`demo`/wipe handling based on `st`, then runs `sync`, `hud` and `aUpdate`, and renders.

Barrels are a small phase machine on the `barrel` object: `warn` (1.8s), then `on` (6.5s), then `out`. Tube time builds up while `gap<.36`.

localStorage keys: `curlChaser3dBest` (3D best score), `cc3dSound` (sound and music toggles) and `curlChaserBest` (classic). Every access is wrapped in try/catch.

## Tuning

`README.md` has a table of the main gameplay constants in `update()`: curl speed ramp, air threshold, pump gain, barrel danger zone, pocket and tube distances. If you change the air threshold `v>.36`, also update the `.bar u{left:40%}` CSS marker on the speed meter so they stay in sync. Keep that README table accurate when you change those expressions.
