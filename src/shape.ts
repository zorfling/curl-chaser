/* ---------- wave cross-section: maps normalised face height to world space ---------- */
import * as THREE from 'three';

export const UP=new THREE.Vector3(0,1,0);
export const Rx=6,Ry=6.6,TH=80*Math.PI/180,K=48; // wave radii, top-of-face angle, world units per screen-width of the 2D version
// point on the face for s (0 = lip, 1 = bottom), and the face normal there
export const P=(s:number,o:THREE.Vector3)=>{const a=(1-s)*TH;o.x=-Rx*Math.sin(a);o.y=Ry*(1-Math.cos(a));o.z=0;return o};
export const Nn=(s:number,o:THREE.Vector3)=>{const a=(1-s)*TH;return o.set(Ry*Math.sin(a),Rx*Math.cos(a),0).normalize()};
export const T0=P(0,new THREE.Vector3()); // the lip
// the throwing lip curve, from T0 (q=0) out over the flats (q=1)
export function bez(q:number,o:THREE.Vector3){const u=1-q,a=[T0.x,T0.x-.3,1.4,5],b=[T0.y,T0.y+2.9,9.6,.15];o.x=u*u*u*a[0]+3*u*u*q*a[1]+3*u*q*q*a[2]+q*q*q*a[3];o.y=u*u*u*b[0]+3*u*u*q*b[1]+3*u*q*q*b[2]+q*q*q*b[3];return o}
