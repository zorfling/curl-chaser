# Curl Chaser

An endless 3D surf runner. You ride a golden-hour point break with the breaking curl chasing you. Pump for speed, launch airs off the lip, and get barrelled.

- **`/`**: the 3D game (Three.js, single file)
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

It's a static site with no build step. Serve the folder:

```sh
npx serve .
# or
python3 -m http.server 8000
```

Three.js (0.149.0) and Google Fonts load from CDNs. All sound is synthesised with Web Audio, so there are no asset files.

## Tuning

The main gameplay numbers are inside `update()` in `index.html`:

| What | Where |
| --- | --- |
| Curl speed and ramp | `cs=Math.min(.63,.32+t*.005)` |
| Max lead on the curl | `if(gap>.7)` |
| Air speed threshold | `v>.36` (and the `.bar u{left:40%}` marker) |
| Speed drain in the air | `v-.24*dt` |
| Pump gain and cost | `Math.max(0,vy)*.44 - Math.max(0,-vy)*.12` |
| Barrel danger zone and grace | `y<.16` and `tT>.2` |
| Pocket and tube distance | `gap<.2` and `gap<.36` |

## Deploy

Netlify serves the repo root as-is (see `netlify.toml`).
