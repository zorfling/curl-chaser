/* ---------- sound: all synthesised, no files ---------- */
import {$,clamp} from './util';
import {S} from './state';

// the node fields are only valid once c is set: every user of them checks AU.c first
interface AudioState{
  c:AudioContext|null;on:boolean;mus:boolean;step:number;next:number;
  white:AudioBuffer;brown:AudioBuffer;master:GainNode;out:AudioNode;music:GainNode;echo:DelayNode;
  ocean:GainNode;roar:GainNode;hiss:GainNode;wind:GainNode;
}
export type Sfx='shell'|'dolphin'|'kelp'|'air'|'land'|'wipe'|'warn'|'pocket'|'tube'|'cele';
export const AU={c:null,on:true,mus:true,step:0,next:0} as AudioState;
try{const p=JSON.parse(localStorage.getItem('cc3dSound')||'{}');if(p.on===false)AU.on=false;if(p.mus===false)AU.mus=false}catch(e){}
export function aSave(){try{localStorage.setItem('cc3dSound',JSON.stringify({on:AU.on,mus:AU.mus}))}catch(e){}}
// creates the AudioContext lazily (must be called from a user gesture), or resumes it
export function aInit(){
  if(AU.c){if(AU.c.state==='suspended')AU.c.resume().catch(()=>{});return}
  const AC=window.AudioContext||(window as unknown as {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;if(!AC)return;
  let c:AudioContext;try{c=new AC()}catch(e){return}AU.c=c;
  const mk=(n:number,brown:boolean)=>{const b=c.createBuffer(1,c.sampleRate*n,c.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;if(brown){l=(l+.02*w)/1.02;d[i]=l*3.5}else d[i]=w}return b};
  AU.white=mk(2,false);AU.brown=mk(4,true);
  AU.master=c.createGain();AU.master.gain.value=AU.on?.85:0;
  const comp=c.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;comp.connect(AU.master);AU.master.connect(c.destination);AU.out=comp;
  AU.music=c.createGain();AU.music.gain.value=AU.mus?.7:0;const mlp=c.createBiquadFilter();mlp.type='lowpass';mlp.frequency.value=3200;AU.music.connect(mlp);mlp.connect(AU.master);
  const dly=c.createDelay(1);dly.delayTime.value=.27;const fb=c.createGain();fb.gain.value=.32;const dlo=c.createBiquadFilter();dlo.type='lowpass';dlo.frequency.value=2200;dly.connect(dlo);dlo.connect(fb);fb.connect(dly);dlo.connect(AU.music);AU.echo=dly;
  const loop=(buf:AudioBuffer,type:BiquadFilterType,f:number,q:number)=>{const s=c.createBufferSource();s.buffer=buf;s.loop=true;const fl=c.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(comp);s.start();return g};
  AU.ocean=loop(AU.brown,'lowpass',520,.5);AU.roar=loop(AU.brown,'bandpass',260,.6);AU.hiss=loop(AU.brown,'bandpass',800,.5);AU.wind=loop(AU.white,'bandpass',1100,.9);
  AU.next=c.currentTime+.1;AU.step=0;
}
function env(g:GainNode,t0:number,a:number,d:number,v:number){g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(v,t0+a);g.gain.exponentialRampToValueAtTime(.0001,t0+a+d)}
function tone(t0:number,f:number,dur:number,type:OscillatorType,vol:number,dest?:AudioNode|null,f2?:number){const c=AU.c!,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t0);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t0+dur);env(g,t0,.005,dur,vol);o.connect(g);g.connect(dest||AU.out);o.start(t0);o.stop(t0+dur+.05)}
function hit(t0:number,dur:number,type:BiquadFilterType,f0:number,f1:number,vol:number,dest?:AudioNode|null,q?:number){const c=AU.c!,s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain();s.buffer=AU.white;fl.type=type;fl.Q.value=q||.8;fl.frequency.setValueAtTime(f0,t0);fl.frequency.exponentialRampToValueAtTime(f1,t0+dur);env(g,t0,.01,dur,vol);s.connect(fl);fl.connect(g);g.connect(dest||AU.out);s.start(t0,Math.random()*1.5);s.stop(t0+dur+.05)}
export function sfx(k:Sfx){
  const c=AU.c;if(!c||!AU.on)return;const n=c.currentTime;
  if(k==='shell'){tone(n,1318,.12,'sine',.22);tone(n+.07,1976,.2,'sine',.2)}
  else if(k==='dolphin'){for(let i=0;i<3;i++)tone(n+i*.09,1700+i*300,.08,'sine',.14,null,3000+i*400)}
  else if(k==='kelp'){hit(n,.3,'lowpass',500,120,.6);tone(n,110,.2,'sine',.35,null,60)}
  else if(k==='air'){hit(n,.45,'bandpass',500,2400,.55,null,1.2)}
  else if(k==='land'){hit(n,.55,'lowpass',3000,250,.9);tone(n,90,.18,'sine',.3,null,50)}
  else if(k==='wipe'){tone(n,150,.28,'sine',1,null,42);tone(n,75,.4,'triangle',.5,null,38);hit(n,.3,'lowpass',650,110,.8,null,1.2);hit(n+.1,1,'lowpass',1300,180,.32)}
  else if(k==='warn'){hit(n,1.7,'lowpass',180,1200,.4,null,.5)}
  else if(k==='pocket'){tone(n,660,.09,'square',.07);tone(n+.07,990,.12,'square',.07)}
  else if(k==='tube'){tone(n,523,.1,'square',.07);tone(n+.07,784,.1,'square',.07);tone(n+.14,1046,.14,'square',.07)}
  else if(k==='cele'){[659,831,988,1319].forEach((f,i)=>tone(n+i*.09,f,.25,'triangle',.22));[659,988,1319].forEach(f=>tone(n+.4,f,.9,'triangle',.15));hit(n,.8,'highpass',3000,9000,.25)}
}
// surf-rock loop: E, C#m, A, B at 112 bpm
const CH:[number,number[]][]=[[82.41,[329.6,415.3,493.9]],[69.3,[277.2,329.6,415.3]],[55,[220,277.2,329.6]],[61.74,[246.9,311.1,370]]],ARP=[0,1,2,1,0,2,1,2];
function music(){
  const c=AU.c!,sp=60/112/4,M=AU.music;
  while(AU.next<c.currentTime+.15){
    const s=AU.step%64,t0=AU.next,ch=CH[Math.floor(s/16)],b=s%16;
    if(b===0||b===8||(b===10&&s%32>16)){tone(t0,150,.14,'sine',.7,M,50);hit(t0,.02,'highpass',3000,2500,.12,M)}
    if(b===4||b===12)hit(t0,.13,'bandpass',1900,1500,.35,M,.9);
    if(b%2===0)hit(t0,.035,'highpass',7500,7000,.1,M);
    if([0,3,6,8,11,14].includes(b))tone(t0,ch[0]*(b===6||b===14?4:2),.22,'sawtooth',.16,M);
    if(b%2===0){const f=ch[1][ARP[(b/2)%8]];tone(t0,f,.22,'sawtooth',.12,M);tone(t0,f,.22,'sawtooth',.07,AU.echo)}
    AU.next+=sp;AU.step++;
  }
}
// per frame: ambient loop levels follow the game state, and the music sequencer schedules ahead
export function aUpdate(){
  const c=AU.c;if(!c||c.state!=='running')return;const n=c.currentTime,set=(g:GainNode,v:number,tc?:number)=>g.gain.setTargetAtTime(v,n,tc||.12);
  const play=S.st==='play',close=clamp(1-S.gap/.35,0,1),inB=S.barrel&&S.barrel.ph==='on';
  const sw=Math.max(0,Math.sin(n*.9));const over=S.st==='over'; // game-over screen: let the wipeout roar and ocean bed tail off to silence (~2-3s) instead of droning on
  set(AU.ocean,S.st==='play'?.02+.07*sw*sw:over?0:.06,over?.7:0);
  const bw=S.barrel&&S.barrel.ph==='warn'?Math.min(1,S.barrel.k/1.8):inB?1:0;set(AU.roar,play?bw*(.22+close*.18):S.st==='wipe'?.2:0,over?.5:0);
  set(AU.hiss,play&&!S.air?clamp(Math.abs(S.vy),0,1.6)*S.v*.45:0);
  set(AU.wind,play?S.v*.12+(S.air?.18:0):0);
  if(play&&AU.mus){if(AU.next<n)AU.next=n+.05;music()}
}
export function aUI(){$('snd').setAttribute('aria-pressed',String(AU.on));$('mus').setAttribute('aria-pressed',String(AU.mus));const c=AU.c;if(c){AU.master.gain.setTargetAtTime(AU.on?.85:0,c.currentTime,.05);AU.music.gain.setTargetAtTime(AU.mus?.7:0,c.currentTime,.05)}}
// audio runs only while the page is visible and focused (any state but pause); otherwise the ocean bed keeps going on menu/wipe/over
export function aWake(off?:boolean){const c=AU.c;if(!c)return;if(off||document.hidden||!document.hasFocus()||S.st==='pause')c.suspend().catch(()=>{});else c.resume().catch(()=>{})}
