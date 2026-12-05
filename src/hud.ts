/* ---------- HUD, popups and overlay visibility ---------- */
import {$,R,clamp} from './util';
import {S} from './state';
import {cam} from './scene';
import {placeMe,surfPos} from './actors';
import {emit} from './particles';
import {sfx} from './audio';

export function pop(s:string,col?:string){const d=document.createElement('div');d.className='pop';d.textContent=s;d.style.color=col||'#fff';$('pops').appendChild(d);setTimeout(()=>d.remove(),1450)}
let celeT:number|undefined;
export function celebrate(tu:number,b:number){sfx(tu>0?'cele':'pocket');const c=$('cele'),[h,sub]=tu>=5?['Green room!','Deep in the tube for '+tu.toFixed(1)+'s']:tu>=2.5?['Barrelled!',tu.toFixed(1)+'s in the tube']:tu>0?['Made it out!',tu.toFixed(1)+'s of cover']:['Survived the section','Stay near the curl for tube time'];c.querySelector('b')!.textContent=h;c.querySelector('span')!.textContent=sub+(b?' · +'+b:'');c.hidden=false;c.classList.remove('go');void c.offsetWidth;c.classList.add('go');clearTimeout(celeT);celeT=window.setTimeout(()=>{c.hidden=true},2400);
  if(tu>0){placeMe();for(let i=0;i<170;i++)emit(surfPos.x+R(-3,3),surfPos.y+R(0,4),cam.position.z-R(2.5,7),R(-2,2),R(0,3),-R(18,34),R(.6,1.2))}}
export function hud(){
  $('sc').textContent=Math.floor(S.score).toLocaleString();$('bs').textContent='Best '+Math.max(S.best,Math.floor(S.score)).toLocaleString();
  const p=clamp(1-S.gap/.95,0,1),bar=$('cm');bar.style.width=(p*100).toFixed(1)+'%';bar.style.background=p>.78?'#ff5a4e':p>.55?'#ffd166':'#7cf5d4';
  const sv=clamp((S.v-.1)/.65,0,1),ok=S.v>.36,sp=$('spd');sp.style.width=(sv*100).toFixed(1)+'%';sp.style.background=ok?'#ffd166':'#9fd8ff';$('ar').textContent=ok?'Air ready':'';
  const mu=$('mu');mu.textContent=S.mult>1?'×'+S.mult+(S.mult===3?' tube':' pocket')+' points':'';mu.style.color=S.mult===3?'#7cf5d4':'#ffd166';
  const w=$('warn'),inB=S.barrel&&S.barrel.ph==='on';let msg='';
  if(S.st==='play'){if(S.lipT>0&&!S.air)msg='Too slow for the lip!';else if(inB&&S.y<.28&&!S.air)msg='Too high, get lower!';else if(S.air&&S.rot%360>45)msg='Let go to land it';}
  w.hidden=!msg;if(msg&&w.textContent!==msg)w.textContent=msg;
}
export function ui(){const st=S.st;$('menu').hidden=st!=='menu';$('over').hidden=st!=='over';$('pause').hidden=st!=='pause';$('pz').hidden=st!=='play';$('hud').hidden=st==='menu'||st==='over';if(st!=='play'){$('warn').hidden=true;if(st!=='pause')$('cele').hidden=true}}
