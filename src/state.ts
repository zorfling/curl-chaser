// All mutable game state lives here so every module reads and writes the same values.
// Positions/speeds are normalised: 1.0 of px/curlX is one screen-width of the 2D version (K world units).
import type * as THREE from 'three';

export type Phase='menu'|'play'|'pause'|'wipe'|'over';
export type ObsKind='rock'|'shell'|'surfer'|'blue'|'kelp'|'dolphin';
export interface Barrel{
  ph:'warn'|'on'|'out';
  k:number;       // seconds in the current phase
  tube:number;    // seconds of tube time earned
}
export interface Obstacle{
  k:ObsKind;
  x:number;       // forward position (same units as px)
  f:number;       // height on the face (same units as y)
  vx:number;      // forward drift
  ph:number;      // animation phase offset
  m:THREE.Object3D;
  hit?:boolean;   // kelp/dolphin already triggered
  pos?:THREE.Vector3; // world-space collision centre, set by render.sync
}
export interface State{
  st:Phase;
  t:number;       // seconds since run start (demo time on the menu)
  score:number;best:number;shells:number;newBest:boolean;
  px:number;      // surfer's forward position
  v:number;       // forward speed
  y:number;       // height on the face: 0 = lip, 1 = bottom of the face (negative while in the air above the lip)
  vy:number;      // vertical velocity on the face (positive = dropping)
  air:boolean;rot:number;airT:number;
  curlX:number;   // curl's forward position
  cs:number;      // curl speed
  gap:number;     // px - curlX; how far ahead of the curl
  mult:1|2|3;     // score multiplier: pocket ×2, tube ×3
  lipT:number;    // time stalled at the lip without enough speed
  tT:number;      // time too high on the face inside a barrel
  obs:Obstacle[];spawnAt:number;
  barrel:Barrel|null;
  nextBarrel:number;
  wipeT:number;
  hold:boolean;   // carve up (hold / ← / space)
  down:boolean;   // drop harder (→)
}

let best=0;try{best=+(localStorage.getItem('curlChaser3dBest')||0)||0}catch(e){}
export const S:State={
  st:'menu',t:0,score:0,best,shells:0,newBest:false,
  px:0,v:.3,y:.5,vy:0,air:false,rot:0,airT:0,
  curlX:-.17,cs:.25,gap:.17,mult:1,lipT:0,tT:0,
  obs:[],spawnAt:3,barrel:null,nextBarrel:20,wipeT:0,hold:false,down:false,
};
