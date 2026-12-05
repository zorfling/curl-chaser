/* ---------- entry: game flow, input, audio lifecycle, main loop ---------- */
// import order matters: modules add meshes to the scene as they load (scene → wave → particles → player)
import {R3,scene,cam,stage,cv} from './scene';
import './wave';
import {stepParts} from './particles';
import './actors';
import {$} from './util';
import {S} from './state';
import {AU,aInit,aSave,aUpdate,aUI,aWake} from './audio';
import {hud,ui} from './hud';
import {reset,update,demo,aftermath} from './sim';
import {sync} from './render';
import {DBG,dlog,dstat} from './debug';

let last=performance.now(),lost=false,frame=0,fpsN=0,fpsT=performance.now();
// mobile GPUs can drop the WebGL context under memory pressure: stop rendering, show a reload prompt in the pause panel
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;dlog('context lost on frame '+frame+' (state '+S.st+')');const o=$('pause'),r=$('resume');o.querySelector('h2')!.textContent='Graphics reset';o.querySelector('p')!.textContent='Your phone’s graphics chip dropped the game. Reload to keep surfing.';r.textContent='Reload';S.hold=false;S.down=false;S.st='pause';ui();if(AU.c)AU.c.suspend().catch(()=>{})});
cv.addEventListener('webglcontextrestored',()=>location.reload());
function start(){if(S.st==='play')return;aInit();reset();S.st='play';S.hold=false;S.down=false;ui();last=performance.now();try{stage.focus({preventScroll:true})}catch(e){}}
function pause(){if(S.st==='play'){S.st='pause';S.hold=false;ui();if(AU.c)AU.c.suspend().catch(()=>{})}}
function resume(){if(lost)return location.reload();if(S.st==='pause'){aInit();S.st='play';last=performance.now();ui()}}
function showOver(){S.st='over';$('fs').textContent=Math.floor(S.score).toLocaleString();$('fb').textContent=S.best.toLocaleString();$('fsh').textContent=String(S.shells);$('nb').hidden=!S.newBest;ui()}

$('snd').addEventListener('click',e=>{AU.on=!AU.on;aInit();aUI();aSave();(e.currentTarget as HTMLElement).blur()});
$('mus').addEventListener('click',e=>{AU.mus=!AU.mus;aInit();aUI();aSave();(e.currentTarget as HTMLElement).blur()});
aUI();
$('go').addEventListener('click',start);$('again').addEventListener('click',start);$('resume').addEventListener('click',resume);$('pz').addEventListener('click',pause);
stage.addEventListener('pointerdown',e=>{if((e.target as Element).closest('button,.panel'))return;e.preventDefault();S.hold=true;try{stage.setPointerCapture(e.pointerId)}catch(err){}});
['pointerup','pointercancel','lostpointercapture'].forEach(k=>stage.addEventListener(k,()=>{S.hold=false}));
stage.addEventListener('contextmenu',e=>e.preventDefault());
const KEYS=['Space','ArrowUp','KeyW','ArrowLeft','KeyA'],DOWN=['ArrowRight','KeyD','ArrowDown','KeyS'];
addEventListener('keydown',e=>{
  if(KEYS.includes(e.code)){e.preventDefault();if(S.st==='menu'||S.st==='over'){if(!e.repeat)start();return}if(S.st==='pause'){if(!e.repeat)resume();return}S.hold=true}
  else if(DOWN.includes(e.code)){e.preventDefault();if(S.st==='play')S.down=true}
  else if(e.code==='KeyM'){AU.mus=!AU.mus;aInit();aUI();aSave()}
  else if(e.code==='KeyP'||e.code==='Escape'){S.st==='play'?pause():resume()}
});
addEventListener('keyup',e=>{if(KEYS.includes(e.code))S.hold=false;if(DOWN.includes(e.code))S.down=false});
addEventListener('blur',()=>{S.hold=false;S.down=false;pause();aWake(true)});
addEventListener('focus',()=>aWake());
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();aWake()});
// watchdog: lid close / screen lock / display sleep can stop frames without firing blur or visibilitychange, so no frames = no sound
let lastFrame=performance.now(),stalled=false;
setInterval(()=>{if(!stalled&&performance.now()-lastFrame>500){stalled=true;aWake(true)}},250);

function loop(now:number){
  lastFrame=performance.now();if(stalled){stalled=false;aWake()}
  const dt=Math.min(.033,Math.max(0,(now-last)/1000));last=now;
  if(S.st==='play')update(dt);
  else if(S.st==='menu')demo(dt);
  else if(S.st==='wipe'||S.st==='over'){aftermath(dt);if(S.st==='wipe'&&S.wipeT>1.3)showOver()}
  if(S.st!=='pause'){sync(dt);stepParts(dt)}
  if(S.st!=='menu')hud();aUpdate();
  if(!lost)R3.render(scene,cam);
  frame++;
  if(DBG.on){
    if(frame===1)dlog('first frame rendered');
    fpsN++;if(now-fpsT>1000){const i=R3.info.render;dstat(Math.round(fpsN*1000/(now-fpsT))+' fps · frame '+frame+' · '+i.calls+' calls · '+i.triangles+' tris · '+S.st);fpsN=0;fpsT=now}
  }
  requestAnimationFrame(loop);
}
if(DBG.on){const c0=performance.now();try{R3.compile(scene,cam);dlog('shaders compiled in '+Math.round(performance.now()-c0)+'ms · '+R3.info.programs?.length+' programs')}catch(e){dlog('compile threw '+(e instanceof Error?e.message:String(e)))}}
ui();requestAnimationFrame(loop);
