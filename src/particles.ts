/* ---------- particles: foam, spray (fixed-size ring buffer) ---------- */
import * as THREE from 'three';
import {scene,cam,tex} from './scene';
import {DBG} from './debug';

const NP=900,pp=new Float32Array(NP*3).fill(-999),pv=new Float32Array(NP*3),pl=new Float32Array(NP);let pk=0;
const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pp,3));
const pts=new THREE.Points(pg,new THREE.PointsMaterial({size:.38,map:tex(64,64,(g)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.5,'rgba(255,255,255,.8)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)}),transparent:true,depthWrite:false,color:'#fffaf2'}));pts.frustumCulled=false;pts.visible=DBG.parts;scene.add(pts);
export function emit(x:number,y:number,z:number,vx:number,vy:number,vz:number,l:number){if(z>cam.position.z-2)return;const k=pk;pk=(pk+1)%NP;pp[k*3]=x;pp[k*3+1]=y;pp[k*3+2]=z;pv[k*3]=vx;pv[k*3+1]=vy;pv[k*3+2]=vz;pl[k]=l}
export function stepParts(dt:number){for(let k=0;k<NP;k++){if(pl[k]<=0)continue;pl[k]-=dt;if(pl[k]<=0){pp[k*3+1]=-999;continue}pv[k*3+1]-=9*dt;pp[k*3]+=pv[k*3]*dt;pp[k*3+1]+=pv[k*3+1]*dt;pp[k*3+2]+=pv[k*3+2]*dt}pg.attributes.position.needsUpdate=true}
