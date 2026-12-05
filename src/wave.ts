/* ---------- the wave mesh, rebuilt every frame ---------- */
import * as THREE from 'three';
import {clamp,sm} from './util';
import {scene,SUN,FOG} from './scene';
import {P,bez} from './shape';
import {DBG} from './debug';

const tv=new THREE.Vector3();
const NZ=110,BACK=[[-75,0,.12],[-24,0,.28],[-13,1.8,.55],[-8.4,4.6,.85]],NF=22,FL=[1.2,4,12,35,95],MA=BACK.length+NF+FL.length,MB=16;
function ribbon(M:number,flip:boolean){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(NZ*M*3),3));g.setAttribute('aS',new THREE.BufferAttribute(new Float32Array(NZ*M),1));g.setAttribute('aF',new THREE.BufferAttribute(new Float32Array(NZ*M),1));const ix=[];for(let i=0;i<NZ-1;i++)for(let j=0;j<M-1;j++){const a=i*M+j,b=a+M;flip?ix.push(a,b,a+1,b,b+1,a+1):ix.push(a,a+1,b,b,a+1,b+1)}g.setIndex(ix);return g}
const waveMat=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{uSun:{value:SUN},uFog:{value:FOG},uNear:{value:45},uFar:{value:175}},
vertexShader:`attribute float aS;attribute float aF;varying vec3 vN;varying vec3 vW;varying float vS;varying float vF;
void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vS=aS;vF=aF;gl_Position=projectionMatrix*viewMatrix*w;}`,
fragmentShader:`uniform vec3 uSun;uniform vec3 uFog;uniform float uNear;uniform float uFar;varying vec3 vN;varying vec3 vW;varying float vS;varying float vF;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
void main(){
 float s=clamp(vS,0.,1.);
 vec3 col=mix(vec3(.03,.25,.36),vec3(.06,.47,.56),smoothstep(0.,.45,s));
 col=mix(col,vec3(.22,.74,.70),smoothstep(.45,.88,s));
 col=mix(col,vec3(.62,.95,.84),smoothstep(.9,1.15,vS));
 col=mix(col,vec3(.05,.33,.43),smoothstep(0.,-.4,vS));
 float st=smoothstep(.93,1.,sin(s*46.+sin(vW.z*.13)*2.5))*step(.45,fract(vW.z*.045+s*2.7))*(1.-smoothstep(.95,1.05,vS))*step(0.,vS);
 col+=st*.13;
 vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;
 float dif=max(dot(n,uSun),0.);col*=.62+.55*dif;
 col+=vec3(1.,.6,.3)*smoothstep(.7,1.2,vS)*.28;
 vec3 V=normalize(cameraPosition-vW);col+=vec3(1.,.78,.5)*pow(max(dot(n,normalize(V+uSun)),0.),70.)*.75;
 float fn=vn(vW.xz*1.2+vec2(vW.y*1.5,0.))*.6+vn(vW.xz*3.7+vec2(0.,vW.y*3.))*.4;
 col=mix(col,vec3(.93,.98,.97)*(.82+.18*fn),clamp(vF*(.75+.5*fn),0.,1.));
 col=mix(col,uFog,smoothstep(uNear,uFar,length(cameraPosition-vW)));
 gl_FragColor=vec4(col,1.);}`});
// ?wave=basic swaps the custom shader for a stock lit material; ?wave=off hides the wave
const mat:THREE.Material=DBG.wave==='basic'?new THREE.MeshLambertMaterial({color:'#1b8a96',side:THREE.DoubleSide}):waveMat;
const gA=ribbon(MA,false),gB=ribbon(MB,true),wA=new THREE.Mesh(gA,mat),wB=new THREE.Mesh(gB,mat);wA.frustumCulled=wB.frustumCulled=false;wA.visible=wB.visible=DBG.wave!=='off';scene.add(wA,wB);
// zs: surfer's world z, cz: curl's world z, bc: barrel closure 0..1
const arr=(g:THREE.BufferGeometry,n:string)=>(g.getAttribute(n) as THREE.BufferAttribute).array as Float32Array;
let normalsOnce=false; // ?normals=0 still computes them on the first build so the shader never sees zero normals
export function buildWave(zs:number,cz:number,bc:number){
  const pA=arr(gA,'position'),sA=arr(gA,'aS'),fA=arr(gA,'aF'),pB=arr(gB,'position'),sB=arr(gB,'aS'),fB=arr(gB,'aF');
  const put=(p:Float32Array,sa:Float32Array,fa:Float32Array,k:number,x:number,y:number,z:number,s:number,f:number)=>{p[k*3]=x;p[k*3+1]=y;p[k*3+2]=z;sa[k]=s;fa[k]=f};
  for(let i=0;i<NZ;i++){
    const z=zs+24-200*Math.pow(i/(NZ-1),1.5),d=z-cz,brk=sm(0,16,d),hs=1-.7*brk,foam=sm(-3,7,d),ahead=-d;
    let qm=d>0?Math.max(.1,1-brk):Math.max(.1,clamp(1-ahead/18,0,1));
    if(bc>0&&ahead>-2)qm=Math.max(qm,bc*(1-sm(55,95,ahead)));
    let k=i*MA;
    for(const b of BACK)put(pA,sA,fA,k++,b[0],b[1]*hs,z,b[2],foam*.8);
    for(let j=0;j<NF;j++){const s=j/(NF-1);P(s,tv);put(pA,sA,fA,k++,tv.x,tv.y*hs,z,1-s,foam*(.6+.4*s))}
    for(const x of FL)put(pA,sA,fA,k++,x,0,z,-.1-x/95*.3,foam*(x<15?.9:.2));
    k=i*MB;
    for(let j=0;j<MB;j++){const q=qm*j/(MB-1);bez(q,tv);put(pB,sB,fB,k++,tv.x,tv.y*hs,z,1+q,Math.max(foam,sm(qm-.16,qm,q)*clamp(qm*1.6,0,.95)))}
  }
  for(const g of [gA,gB]){g.attributes.position.needsUpdate=g.attributes.aS.needsUpdate=g.attributes.aF.needsUpdate=true;if(DBG.normals||!normalsOnce)g.computeVertexNormals()}normalsOnce=true;
}
