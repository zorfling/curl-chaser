/* ---------- renderer, scene, sky, distant coast, ocean ---------- */
import * as THREE from 'three';
import {$,R} from './util';

export const stage=$('stage'),cv=$('cv');
export const R3=new THREE.WebGLRenderer({canvas:cv,antialias:true});
const COARSE=matchMedia('(pointer:coarse)').matches; // touch devices: cap resolution to keep phone GPUs from falling over
R3.setPixelRatio(Math.min(COARSE?1.5:2,window.devicePixelRatio||1));
export const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(62,1,.1,900);
export const FOG=new THREE.Color('#f5ad80');scene.fog=new THREE.Fog(FOG,45,175);
const fit=()=>{const r=stage.getBoundingClientRect(),a=Math.max(.3,r.width/Math.max(1,r.height));R3.setSize(r.width,r.height,false);cam.aspect=a;cam.fov=a<.8?74:a<1.2?66:56;cam.updateProjectionMatrix()};
const ro=new ResizeObserver(fit);ro.observe(stage);fit();
export const tex=(w:number,h:number,fn:(g:CanvasRenderingContext2D,w:number,h:number)=>void)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d')!,w,h);const t=new THREE.CanvasTexture(c);return t};
scene.background=tex(4,512,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#2e2458');gr.addColorStop(.3,'#8a3f7c');gr.addColorStop(.46,'#e8687a');gr.addColorStop(.56,'#f5ad80');gr.addColorStop(1,'#f5ad80');g.fillStyle=gr;g.fillRect(0,0,w,h)});
export const SUN=new THREE.Vector3(.55,.24,-1).normalize();
scene.add(new THREE.HemisphereLight('#ffd9b8','#0b4f6c',.85));
export const dl=new THREE.DirectionalLight('#ffcf9a',1.25);dl.position.copy(SUN).multiplyScalar(100);scene.add(dl);scene.add(dl.target);
export const sun=new THREE.Sprite(new THREE.SpriteMaterial({map:tex(128,128,(g)=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,246,210,1)');r.addColorStop(.22,'rgba(255,236,180,1)');r.addColorStop(.3,'rgba(255,200,130,.55)');r.addColorStop(1,'rgba(255,170,110,0)');g.fillStyle=r;g.fillRect(0,0,128,128)}),fog:false,depthWrite:false,transparent:true}));sun.scale.set(150,150,1);scene.add(sun);
// distant coast: headland, pines, skyline (follows the camera so it stays on the horizon)
export const land=new THREE.Group();scene.add(land);
const LM=(c:string)=>new THREE.MeshBasicMaterial({color:c,fog:false});
([[150,-4,-330,80,20,55,'#5a3263'],[100,-3,-260,45,12,30,'#4a2a55']] as [number,number,number,number,number,number,string][]).forEach(([x,y,z,a,b,c2,col])=>{const m=new THREE.Mesh(new THREE.SphereGeometry(1,24,12),LM(col));m.position.set(x,y,z);m.scale.set(a,b,c2);land.add(m)});
for(let i=0;i<7;i++){const h=R(5,9),m=new THREE.Mesh(new THREE.ConeGeometry(h*.28,h,6),LM('#3b2147'));m.position.set(82+i*6+R(-2,2),8+h/2+R(-1,1),-248+R(-6,6));land.add(m)}
for(let i=0;i<14;i++){const h=R(12,42),m=new THREE.Mesh(new THREE.BoxGeometry(R(6,11),h,6),LM(i%2?'#7b4a7a':'#6c4071'));m.position.set(175+i*11,h/2-2,-385);land.add(m)}
export const ocean=new THREE.Mesh(new THREE.PlaneGeometry(1400,1400),new THREE.MeshStandardMaterial({color:'#0e566e',roughness:.18,metalness:.35}));ocean.rotation.x=-Math.PI/2;ocean.position.y=-.06;scene.add(ocean);
