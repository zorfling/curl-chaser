/* ---------- per-frame scene sync: maps normalised sim state into the 3D scene ---------- */
import * as THREE from 'three';
import {R,clamp} from './util.js';
import {S} from './state.js';
import {cam,sun,land,ocean,dl,SUN} from './scene.js';
import {UP,K,P,Nn,T0,bez} from './shape.js';
import {buildWave} from './wave.js';
import {emit} from './particles.js';
import {me,orient,placeMe,surfPos,surfUp} from './actors.js';

const tv=new THREE.Vector3(),tn=new THREE.Vector3(),qs=new THREE.Quaternion();
const camPos=new THREE.Vector3(0,4,10),look=new THREE.Vector3(),camT=new THREE.Vector3();
export function sync(dt){
  const {st,t,barrel,y,vy,v,air,rot,gap,cs}=S; // read-only snapshot for this frame
  const bc=!barrel?0:barrel.ph==='warn'?barrel.k/1.8:barrel.ph==='on'?1:Math.max(0,1-barrel.k/1.6);
  placeMe();const zs=surfPos.z,cz=-S.curlX*K;
  buildWave(zs,cz,bc);
  // player
  if(st==='wipe'||st==='over'){const b=me.children[0];b.rotation.x+=dt*7;b.rotation.z+=dt*4;b.position.y-=dt*.6;me.visible=S.wipeT<1.3}
  else{me.position.copy(surfPos);const q=orient(me,clamp(y,0,1),air?0:vy,v,surfUp);if(air)q.multiply(qs.setFromAxisAngle(UP,-rot*Math.PI/180));me.quaternion.slerp(q,1-Math.exp(-dt*(air?30:14)))}
  // obstacles
  for(const o of S.obs){
    const f=o.f,z=-o.x*K;P(f,tv);Nn(f,tn);const m=o.m;
    let lift=0;
    if(o.k==='rock'){lift=.1}else if(o.k==='shell'){lift=.75+Math.sin(t*3+o.ph)*.12}else if(o.k==='blue'){lift=.8+Math.sin(t*2+o.ph)*.1;const p=1+Math.sin(t*4+o.ph)*.12;m.userData.bell.scale.set(p,2-p,p)}else if(o.k==='dolphin'){lift=.15+Math.sin(t*1.7+o.ph)*1.3}
    const fw=o.k==='surfer'?Math.sin(t*1.6+o.ph)*.04:0;if(fw){P(f+fw,tv);Nn(f+fw,tn)}
    m.position.set(tv.x,tv.y,z).addScaledVector(tn,lift);
    if(o.k==='surfer')m.quaternion.copy(orient(m,f+fw,Math.cos(t*1.6+o.ph)*.07,o.vx+.12,tn));
    else{m.quaternion.setFromUnitVectors(UP,tn);if(o.k==='shell')m.rotateY(t*2.5+o.ph);if(o.k==='dolphin')m.rotateX(-Math.atan(Math.cos(t*1.7+o.ph)*1.3)*.75)}
    o.pos=(o.pos||new THREE.Vector3()).copy(m.position).addScaledVector(tn,o.k==='rock'?.4:.1);
  }
  // spray
  if(st==='play'||st==='menu'){
    if(!air&&Math.abs(vy)>.45)for(let i=0;i<2;i++)emit(surfPos.x+R(-.2,.2),surfPos.y+.15,zs+.6,surfUp.x*R(1,3)+R(-.5,.5)+(vy>0?-1.5:1.5),surfUp.y*R(1,3)+R(.5,2),R(.2,1.2),R(.3,.55));
  }
  const dc=cz-zs;
  if(dc<60&&dc>-40)for(let i=0;i<9;i++){const s=Math.random();P(s,tv);emit(tv.x+R(-.5,2.5),tv.y*.6+R(0,1.5),cz+R(-2,3),R(-1,3),R(2,7),-cs*K*R(.2,.9),R(.5,1.1))}
  if(dc<60&&dc>-60)for(let i=0;i<3;i++){bez(R(.85,1),tv);emit(tv.x+R(-.5,.5),.3,cz-R(-1,12),R(-1,3),R(3,8),R(-2,2),R(.4,.9))}
  for(let i=0;i<3;i++){const z=zs-R(4,70);emit(T0.x+R(-.2,.3),T0.y+R(.1,.5),z,-R(2,5),R(1,3),R(-.5,.5),R(.6,1))}
  // camera: chase cam behind and a little toward the flats
  const close=clamp(1-gap/.3,0,1);
  camT.set(surfPos.x*.5+2.8,Math.max(1.3,clamp(surfPos.y,0,T0.y+1)*.5+1.7),zs+9);
  camPos.lerp(camT,1-Math.exp(-dt*4.5));
  cam.position.copy(camPos);
  if(st==='play'&&close>0)cam.position.add(tv.set(R(-1,1),R(-1,1),0).multiplyScalar(close*.09));
  look.set(surfPos.x*.6+.4,clamp(surfPos.y,0,T0.y+2)*.6+1.7,zs-13);cam.lookAt(look);
  sun.position.copy(cam.position).addScaledVector(SUN,520);
  land.position.set(cam.position.x,0,cam.position.z);
  ocean.position.x=cam.position.x;ocean.position.z=cam.position.z-300;
  dl.position.copy(cam.position).addScaledVector(SUN,80);dl.target.position.copy(cam.position);
}
