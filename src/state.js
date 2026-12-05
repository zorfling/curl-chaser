// All mutable game state lives here so every module reads and writes the same values.
// Positions/speeds are normalised: 1.0 of px/curlX is one screen-width of the 2D version (K world units).
let best=0;try{best=+localStorage.getItem('curlChaser3dBest')||0}catch(e){}
export const S={
  st:'menu',      // 'menu' | 'play' | 'pause' | 'wipe' | 'over'
  t:0,            // seconds since run start (demo time on the menu)
  score:0,best,shells:0,newBest:false,
  px:0,           // surfer's forward position
  v:.3,           // forward speed
  y:.5,           // height on the face: 0 = lip, 1 = bottom of the face (negative while in the air above the lip)
  vy:0,           // vertical velocity on the face (positive = dropping)
  air:false,rot:0,airT:0,
  curlX:-.17,     // curl's forward position
  cs:.25,         // curl speed
  gap:.17,        // px - curlX; how far ahead of the curl
  mult:1,         // score multiplier: 1, 2 (pocket) or 3 (tube)
  lipT:0,         // time stalled at the lip without enough speed
  tT:0,           // time too high on the face inside a barrel
  obs:[],spawnAt:3,
  barrel:null,    // null or {ph:'warn'|'on'|'out', k:phase time, tube:tube seconds}
  nextBarrel:20,
  wipeT:0,
  hold:false,     // carve up (hold / ← / space)
  down:false,     // drop harder (→)
};
