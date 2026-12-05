/* ---------- surfers and obstacle meshes ---------- */
import * as THREE from 'three';
import {R} from './util';
import {S,type ObsKind} from './state';
import {scene} from './scene';
import {UP,Rx,Ry,TH,K,P,Nn,T0} from './shape';

const tp=new THREE.Vector3(),tw=new THREE.Vector3(),mx=new THREE.Matrix4(),qq=new THREE.Quaternion();
const MS=(c:string,o?:THREE.MeshStandardMaterialParameters)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.7,flatShading:true},o||{}));
// surfer geometry and materials are shared across every surfer (drop-ins spawn all run long; per-surfer copies leaked GPU memory)
const SG={board:new THREE.SphereGeometry(1,20,8),stripe:new THREE.BoxGeometry(.09,.03,2.1),limb:new THREE.CylinderGeometry(1,.9,1,7),torso:new THREE.CapsuleGeometry(.19,.42,4,8),head:new THREE.SphereGeometry(.17,12,10),hair:new THREE.SphereGeometry(.18,12,8,0,Math.PI*2,0,Math.PI*.5)},MC:Record<string,THREE.MeshStandardMaterial>={},mat=(c:string)=>MC[c]||(MC[c]=MS(c));
interface Kit{stripe:string;shorts:string;top:string;hair:string;skin:string}
type V3=[number,number,number];
const ME:Kit={stripe:'#ff5a4e',shorts:'#ff5a4e',top:'#14324f',hair:'#2a160c',skin:'#c98356'},DROP:Kit={stripe:'#2fbf71',shorts:'#ffd166',top:'#2fbf71',hair:'#f0d080',skin:'#e0a77a'};
function makeSurfer(k:Kit){
  const g=new THREE.Group(),body=new THREE.Group();g.add(body);
  const board=new THREE.Mesh(SG.board,mat('#fff3dd'));board.scale.set(.36,.07,1.2);body.add(board);
  const stripe=new THREE.Mesh(SG.stripe,mat(k.stripe));stripe.position.y=.05;body.add(stripe);
  const sk=mat(k.skin),sh=mat(k.shorts),tp=mat(k.top),hr=mat(k.hair);
  const limb=(a:V3,b:V3,r:number,m:THREE.Material)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),L=d.length(),me=new THREE.Mesh(SG.limb,m);me.scale.set(r,L,r);me.position.copy(A).add(B).multiplyScalar(.5);me.quaternion.setFromUnitVectors(UP,d.normalize());body.add(me)};
  limb([0,.07,-.4],[.2,.44,-.3],.08,sk);limb([.2,.44,-.3],[.03,.8,-.1],.12,sh);
  limb([0,.07,.42],[.2,.44,.28],.08,sk);limb([.2,.44,.28],[.03,.8,.12],.12,sh);
  const torso=new THREE.Mesh(SG.torso,tp);torso.position.set(.06,1.08,0);torso.rotation.z=-.18;body.add(torso);
  limb([.1,1.3,-.16],[.22,1.02,-.78],.06,sk);limb([.1,1.3,.14],[.04,1.08,.74],.06,sk);
  const head=new THREE.Mesh(SG.head,sk);head.position.set(.15,1.58,-.04);body.add(head);
  const hair=new THREE.Mesh(SG.hair,hr);hair.position.set(.13,1.6,-.02);hair.rotation.z=.3;body.add(hair);
  g.scale.setScalar(1.15);scene.add(g);return g;
}
// board along travel, standing out of the face. Returns a shared quaternion: copy it if you need to keep it.
export function orient(s:number,vyy:number,vv:number,up:THREE.Vector3){
  const a=(1-s)*TH,vel=tw.set(Rx*Math.cos(a)*TH*vyy,-Ry*Math.sin(a)*TH*vyy,-vv*K);
  const f=vel.sub(tp.copy(up).multiplyScalar(vel.dot(up))).normalize(),z=f.negate(),x=new THREE.Vector3().crossVectors(up,z).normalize();z.crossVectors(x,up);
  mx.makeBasis(x,up,z);return qq.setFromRotationMatrix(mx);
}
export const me=makeSurfer(ME);

// the player's world position and face normal, from S.y / S.px
export const surfPos=new THREE.Vector3(),surfUp=new THREE.Vector3();
export function placeMe(){
  if(S.y>=0){P(S.y,surfPos);Nn(S.y,surfUp)}else{const h=-S.y;surfPos.set(T0.x+h*1.2,T0.y+h*Ry*1.25,0);Nn(0,surfUp).lerp(UP,Math.min(1,h*5)).normalize()}
  surfPos.z=-S.px*K;
}

const G={rock:new THREE.DodecahedronGeometry(1,0),shell:new THREE.ConeGeometry(.5,.32,9),bell:new THREE.SphereGeometry(.5,18,10,0,Math.PI*2,0,Math.PI*.55),tent:new THREE.CylinderGeometry(.03,.01,1.2,4),snout:new THREE.ConeGeometry(.13,.55,8),fluke:new THREE.BoxGeometry(1.2,.06,.4),strand:new THREE.CylinderGeometry(.05,.08,1.7,5),dol:new THREE.SphereGeometry(1,14,10),fin:new THREE.ConeGeometry(.22,.55,4)};
const Mt={rock:MS('#3a4549'),shell:MS('#ffb6c9',{emissive:'#ff6f9a',emissiveIntensity:.5}),blue:MS('#7cc4ff',{transparent:true,opacity:.78,emissive:'#2d6fd6',emissiveIntensity:.5,side:THREE.DoubleSide,flatShading:false}),tent:MS('#bfe3ff',{transparent:true,opacity:.75}),kelp:MS('#6b7d2a'),dol:MS('#6a8a9c'),belly:MS('#d4e6ec')};
export function makeObs(k:ObsKind){
  let m:THREE.Object3D;
  if(k==='rock'){m=new THREE.Mesh(G.rock,Mt.rock);m.scale.set(R(1.1,1.5),R(.7,1),R(1.1,1.5));scene.add(m)}
  else if(k==='shell'){m=new THREE.Mesh(G.shell,Mt.shell);scene.add(m)}
  else if(k==='surfer')m=makeSurfer(DROP);
  else{const grp=new THREE.Group();m=grp;
    if(k==='blue'){const bell=new THREE.Mesh(G.bell,Mt.blue);bell.position.y=.2;m.add(bell);m.userData.bell=bell;for(let i=0;i<8;i++){const a=i/8*Math.PI*2,s=new THREE.Mesh(G.tent,Mt.tent);s.position.set(Math.cos(a)*.3,-.3,Math.sin(a)*.3);s.rotation.set(Math.sin(a)*.25,0,-Math.cos(a)*.25);m.add(s)}}
    else if(k==='kelp'){for(let i=0;i<6;i++){const s=new THREE.Mesh(G.strand,Mt.kelp);s.position.set(R(-.6,.6),.55,R(-.6,.6));s.rotation.set(R(-.5,.5),0,R(-.5,.5));m.add(s)}}
    else{const D=(g:THREE.BufferGeometry,mat:THREE.Material,sx:number,sy:number,sz:number,x:number,y:number,z:number,rx?:number)=>{const q=new THREE.Mesh(g,mat);q.scale.set(sx,sy,sz);q.position.set(x,y,z);if(rx)q.rotation.x=rx;grp.add(q)};D(G.dol,Mt.dol,.4,.42,1.5,0,0,.3);D(G.dol,Mt.dol,.22,.24,.95,0,.02,-1.35);D(G.dol,Mt.belly,.3,.24,1.3,0,-.17,.4);D(G.snout,Mt.dol,1,1,1,0,-.06,2,Math.PI/2);D(G.fin,Mt.dol,.8,1,1.4,0,.5,.1,-.5);D(G.fluke,Mt.dol,1,1,1,0,0,-2.25)}
    scene.add(m)}
  return m;
}
export const RAD:Record<ObsKind,number>={rock:1.4,surfer:1.15,blue:.85,kelp:1.05,shell:1,dolphin:1.45}; // collision radii
