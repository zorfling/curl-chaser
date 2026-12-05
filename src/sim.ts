/* ---------- gameplay simulation (normalised units, no rendering) ---------- */
import * as THREE from 'three';
import {$,R,clamp} from './util';
import {S,type ObsKind} from './state';
import {scene} from './scene';
import {me,makeObs,RAD,placeMe,surfPos,surfUp} from './actors';
import {emit} from './particles';
import {sfx} from './audio';
import {pop,celebrate,ui} from './hud';

const tw=new THREE.Vector3();
function clearObs(){S.obs.forEach(o=>scene.remove(o.m));S.obs=[]}
export function reset(){clearObs();S.t=0;S.score=0;S.px=0;S.v=.32;S.y=.55;S.vy=0;S.air=false;S.rot=0;S.curlX=-.3;S.spawnAt=2.2;S.barrel=null;S.nextBarrel=R(18,24);S.lipT=0;S.tT=0;S.mult=1;S.wipeT=0;S.gap=.3;S.shells=0;S.newBest=false;me.visible=true;me.children[0].rotation.set(0,0,0);me.children[0].position.set(0,0,0)}
function spawn(x:number){
  const r=Math.random(),add=(k:ObsKind,f:number,vx:number)=>{S.obs.push({k,x,f,vx,ph:R(0,6),m:makeObs(k)})};
  if(r<.3){const f0=R(.35,.75);for(let i=0;i<5;i++)S.obs.push({k:'shell',x:x+i*.06,f:clamp(f0-Math.sin(i/4*Math.PI)*.2,.24,.94),vx:0,ph:i,m:makeObs('shell')});return}
  if(r<.5)return add('rock',R(.78,.97),0);
  if(r<.65&&!S.barrel)return add('surfer',R(.32,.7),.11);
  if(r<.82)return add('blue',R(.25,.92),0);
  if(r<.94)return add('kelp',R(.62,.94),0);
  add('dolphin',R(.45,.72),-.04);
}
function wipe(msg:string){sfx('wipe');S.st='wipe';S.wipeT=0;S.hold=false;$('why').textContent=msg;const s=Math.floor(S.score);S.newBest=s>S.best;if(S.newBest){S.best=s;try{localStorage.setItem('curlChaser3dBest',String(S.best))}catch(e){}}ui()}

export function update(dt:number){
  S.t+=dt;S.cs=Math.min(.63,.32+S.t*.005);
  if(!S.barrel&&S.t>S.nextBarrel){S.barrel={ph:'warn',k:0,tube:0};pop('It’s throwing. Stay low!','#ffd166');sfx('warn')}
  if(S.barrel){const b=S.barrel;b.k+=dt;
    if(b.ph==='warn'&&b.k>1.8){b.ph='on';b.k=0}
    else if(b.ph==='on'){if(S.gap<.36)b.tube+=dt;if(b.k>6.5){const pts=Math.round(b.tube*180);S.score+=pts;celebrate(b.tube,pts);b.ph='out';b.k=0}}
    else if(b.ph==='out'&&b.k>1.6){S.barrel=null;S.nextBarrel=S.t+R(18,28)}}
  const inB=S.barrel&&S.barrel.ph==='on';
  if(!S.air){
    S.vy=clamp(S.vy+(S.hold?-4.4:S.down?7.5:3.6)*dt,-1.6,S.down?2.2:1.6);S.y+=S.vy*dt;
    if(S.y>=1){S.y=1;if(S.vy>0)S.vy=0}
    S.v+=(Math.max(0,S.vy)*.44-Math.max(0,-S.vy)*.12)*dt;
    const low=S.y>.88;S.v+=((low?.14:.28)-S.v)*(low?1.3:.32)*dt;
    if(S.y<=.04){
      if(!inB&&S.v>.36&&S.vy<-.3){S.air=true;S.airT=0;S.rot=0;S.vy=-clamp(.8+S.v*1.5,1.2,1.85);pop('Air!','#ffd166');sfx('air')}
      else{S.y=.04;if(S.vy<0)S.vy=0;S.lipT+=dt;if(S.lipT>.4)return wipe('Pulled over the falls. You hit the lip without enough speed.')}
    }else S.lipT=Math.max(0,S.lipT-dt*2);
    if(inB&&S.y<.16){S.tT+=dt;if(S.tT>.2)return wipe('Clipped by the lip inside the barrel.')}else S.tT=Math.max(0,S.tT-dt*2);
  }else{
    S.airT+=dt;S.v=Math.max(.15,S.v-.24*dt);S.vy+=4.4*dt;S.y+=S.vy*dt;
    if(S.hold)S.rot+=900*dt;else{const tg=Math.ceil(S.rot/360-1e-6)*360;S.rot=Math.min(tg,S.rot+700*dt)}
    if(S.y>=.05&&S.vy>0){
      const m=S.rot%360,dev=Math.min(m,360-m),n=Math.round(S.rot/360);
      if(dev>45)return wipe('Landed sideways, '+Math.round(m)+'° off a '+Math.round(S.rot)+'° spin.');
      const pts=([60,300,800,1500,2500][Math.min(n,4)]+Math.round(S.airT*80))*S.mult;S.score+=pts;
      pop((n?n*360+' air':'Air')+' +'+pts,'#ffd166');sfx('land');S.air=false;S.rot=0;S.y=.06;S.vy=.4;S.v=Math.max(.22,S.v-.04);
      placeMe();for(let i=0;i<40;i++)emit(surfPos.x,surfPos.y+.2,surfPos.z,R(-2,4),R(2,6),R(-3,3),R(.4,.9));
    }
  }
  S.v=clamp(S.v,.1,.75);S.px+=S.v*dt;S.curlX+=(S.barrel&&S.barrel.ph!=='out'&&S.gap>.26?S.cs+(S.gap-.26)*1.6:S.cs)*dt;S.gap=S.px-S.curlX;
  if(S.gap>.7){S.curlX=S.px-.7;S.gap=.7}
  if(S.gap<.03)return wipe('Caught by the curl. Pump harder to stay ahead.');
  const pm=S.mult;S.mult=inB&&S.gap<.36?3:S.gap<.2?2:1;if(S.mult>pm){pop(S.mult===3?'Tube ×3 points':'In the pocket ×2 points',S.mult===3?'#7cf5d4':'#ffd166');sfx(S.mult===3?'tube':'pocket')}
  S.score+=S.v*dt*70*S.mult;
  while(S.spawnAt<S.px+3.4){spawn(S.spawnAt);S.spawnAt+=R(.3,.72)*(1-Math.min(.35,S.t*.0035))}
  placeMe();const sc=tw.copy(surfPos).addScaledVector(surfUp,.75);
  const obs=S.obs;
  for(let i=obs.length-1;i>=0;i--){
    const o=obs[i];o.x+=o.vx*dt;
    if(o.x<S.px-.3){scene.remove(o.m);obs.splice(i,1);continue}
    if(o.hit||S.air||!o.pos)continue;
    if(o.pos.distanceTo(sc)<RAD[o.k]){
      if(o.k==='shell'){S.score+=25*S.mult;S.shells++;pop('+'+25*S.mult,'#ffc2d4');sfx('shell');scene.remove(o.m);obs.splice(i,1)}
      else if(o.k==='kelp'){o.hit=true;S.v*=.7;pop('Kelp! Slowed down','#c9e27a');sfx('kelp')}
      else if(o.k==='dolphin'){o.hit=true;S.score+=150;pop('Dolphin high five +150','#9fe7ff');sfx('dolphin')}
      else return wipe(({rock:'Hit a rock on the inside.',surfer:'Collided with a drop-in. Classic.',blue:'Jellyfish sting. Ouch.'} as Record<string,string>)[o.k]);
    }
  }
}
// attract-mode ride behind the menu
export function demo(dt:number){S.t+=dt;S.cs=.26;S.px+=.26*dt;S.y=.5+Math.sin(S.t*1.4)*.32;S.vy=Math.cos(S.t*1.4)*.45;S.v=.26;S.air=false;S.curlX=S.px-.21;S.gap=.21}
// wipeout / game-over: the curl rolls over the surfer
export function aftermath(dt:number){S.t+=dt;S.wipeT+=dt;if(S.curlX<S.px+.1)S.curlX+=.3*dt;S.gap=S.px-S.curlX}
