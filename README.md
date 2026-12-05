# Curl Chaser

An endless 3D surf runner. You ride a golden-hour point break with the breaking curl chasing you. Pump for speed, launch airs off the lip, and get barrelled.

- **`/`**: the 3D game (Three.js + TypeScript in `src/`, built with Vite)
- **`/classic/`**: the original 2D canvas version

[![Netlify Status](https://api.netlify.com/api/v1/badges/88602a3e-ac17-4d33-8a1a-c99c0b5350dc/deploy-status)](https://app.netlify.com/projects/curl-chaser/deploys)

## Controls

| Action | Keyboard | Touch / mouse |
| --- | --- | --- |
| Carve up the face | ← / A (or hold Space / ↑) | Hold anywhere |
| Drop harder | → / D | Let go (drift down) |
| Spin in the air | Hold ← / Space | Keep holding |
| Pause | P / Esc | Pause button |
| Music on/off | M | ♪ button |

## Gameplay

- Dropping builds speed and climbing spends it. Pump to stay ahead of the curl.
- Hit the lip above the air line on the speed meter to launch. Speed drains while you're airborne. Land with a whole number of turns.
- Riding near the curl is the ×2 pocket. In barrel sections the curl closes in. Stay off the top of the face and near the curl for ×3 tube time.
- Obstacles: rocks, drop-in surfers and jellyfish end your run. Kelp slows you down. Shells and dolphins are bonuses.

## Run locally

```sh
npm install
npm run dev        # dev server with hot reload at http://localhost:5173
npm run typecheck  # tsc --noEmit
npm run build      # typecheck + production build into dist/
npm run preview    # serve dist/ (the only way to test the service worker locally)
npm run icons      # regenerate the app icons in public/icons/ (pure Python, no dependencies)
```

It's an installable PWA: `vite-plugin-pwa` generates the manifest and a service worker that precaches the game, so it plays offline. New deploys take over on the next load.

Three.js (0.149.0) is bundled from npm. Google Fonts load from a CDN. All sound is synthesised with Web Audio, so there are no asset files.

## Tuning

The main gameplay numbers are inside `update()` in `src/sim.ts`:

| What | Where |
| --- | --- |
| Curl speed and ramp | `S.cs=Math.min(.63,.32+S.t*.005)` |
| Max lead on the curl | `if(S.gap>.7)` |
| Air speed threshold | `S.v>.36` (and `ok=S.v>.36` in `src/hud.ts`, plus the `.bar u{left:40%}` marker in `index.html`) |
| Speed drain in the air | `S.v-.24*dt` |
| Pump gain and cost | `Math.max(0,S.vy)*.44-Math.max(0,-S.vy)*.12` |
| Barrel danger zone and grace | `S.y<.16` and `S.tT>.2` |
| Pocket and tube distance | `S.gap<.2` and `S.gap<.36` |

## Deploy

Netlify runs `npm run build` and publishes `dist/` (see `netlify.toml`).
