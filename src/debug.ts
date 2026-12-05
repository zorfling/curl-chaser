/* ---------- ?debug: on-screen log + URL switches for bisecting GPU problems on devices without devtools ----------
   e.g. /?debug&aa=0&dpr=1&wave=basic
   debug       show the log overlay (any other switch also turns it on)
   aa=0        antialiasing off
   dpr=N       device pixel ratio to render at (default: min(devicePixelRatio, 1.5 touch / 2 desktop))
   wave=basic  plain lit material instead of the custom wave shader;  wave=off hides the wave
   normals=0   skip per-frame computeVertexNormals on the wave
   parts=0     hide foam/spray particles
   fog=0       no scene fog
   power=low|high   WebGL powerPreference
   prec=mediump|lowp   shader precision
   gl1         force WebGL 1
   mips=1      generate texture mipmaps (off by default: they crash Chrome 160 on Mali, crbug.com/551065272)
*/
const q=new URLSearchParams(location.search);
const num=(k:string)=>{const v=q.get(k);return v!==null&&v!==''&&isFinite(+v)?+v:null};
const off=(k:string)=>q.get(k)==='0';
const power=q.get('power');
const prec=q.get('prec');
const SWITCHES=['aa','dpr','wave','normals','parts','fog','power','prec','gl1','mips'];

export const DBG={
  on:q.has('debug')||SWITCHES.some(k=>q.has(k)),
  aa:!off('aa'),
  dpr:num('dpr'),
  wave:(q.get('wave')==='basic'||q.get('wave')==='off'?q.get('wave'):'shader') as 'shader'|'basic'|'off',
  normals:!off('normals'),
  parts:!off('parts'),
  fog:!off('fog'),
  power:(power==='low'?'low-power':power==='high'?'high-performance':'default') as WebGLPowerPreference,
  prec:(prec==='mediump'||prec==='lowp'?prec:'highp') as 'highp'|'mediump'|'lowp',
  gl1:q.has('gl1'),
  mips:q.get('mips')==='1',
};

const t0=performance.now();
let box:HTMLDivElement|null=null,logEl:HTMLPreElement|null=null,statEl:HTMLDivElement|null=null;
const lines:string[]=[];
function ensureBox(){
  if(box||!document.body)return;
  box=document.createElement('div');
  box.style.cssText='position:fixed;left:8px;right:8px;bottom:8px;z-index:99;max-height:42vh;display:flex;flex-direction:column;background:rgba(6,12,20,.88);color:#b8f7c8;font:11px/1.35 ui-monospace,Menlo,monospace;border-radius:10px;padding:6px 8px;box-shadow:0 6px 20px rgba(0,0,0,.4)';
  const bar=document.createElement('div');bar.style.cssText='display:flex;gap:8px;align-items:center;margin-bottom:4px';
  statEl=document.createElement('div');statEl.style.cssText='flex:1;color:#ffd166;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
  const btn=(label:string,fn:()=>void)=>{const b=document.createElement('button');b.textContent=label;b.style.cssText='font:inherit;padding:3px 8px;border:0;border-radius:6px;background:#2a3a4a;color:#fff';b.onclick=fn;bar.appendChild(b);return b};
  bar.appendChild(statEl);
  const copy=btn('Copy log',()=>{const txt=lines.join('\n');navigator.clipboard?.writeText(txt).then(()=>{copy.textContent='Copied'},()=>{copy.textContent='Copy failed'})});
  btn('Hide',()=>{if(logEl)logEl.hidden=!logEl.hidden});
  logEl=document.createElement('pre');logEl.style.cssText='margin:0;overflow:auto;white-space:pre-wrap;word-break:break-all';
  box.append(bar,logEl);document.body.appendChild(box);
  logEl.textContent=lines.join('\n');
}
// always mirrors to the console; only builds the overlay with ?debug
export function dlog(msg:string){
  const line=((performance.now()-t0)/1000).toFixed(2).padStart(7)+'s  '+msg;
  console.log('[debug]',msg);
  if(!DBG.on)return;
  lines.push(line);ensureBox();
  if(logEl){logEl.textContent+=(logEl.textContent?'\n':'')+line;logEl.scrollTop=logEl.scrollHeight}
}
export function dstat(s:string){if(DBG.on&&statEl)statEl.textContent=s}

if(DBG.on){
  const fmt=(a:unknown[])=>a.map(x=>x instanceof Error?x.message:typeof x==='string'?x:(()=>{try{return JSON.stringify(x)}catch(e){return String(x)}})()).join(' ').slice(0,400);
  addEventListener('error',e=>dlog('ERROR '+e.message+(e.filename?' @'+e.filename.split('/').pop()+':'+e.lineno:'')));
  addEventListener('unhandledrejection',e=>dlog('REJECTION '+fmt([e.reason])));
  const ce=console.error.bind(console),cw=console.warn.bind(console);
  console.error=(...a:unknown[])=>{ce(...a);dlog('console.error '+fmt(a))};
  console.warn=(...a:unknown[])=>{cw(...a);dlog('console.warn '+fmt(a))};
  dlog(navigator.userAgent);
  dlog('switches '+JSON.stringify({aa:DBG.aa,dpr:DBG.dpr,wave:DBG.wave,normals:DBG.normals,parts:DBG.parts,fog:DBG.fog,power:DBG.power,prec:DBG.prec,gl1:DBG.gl1,mips:DBG.mips}));
  dlog('devicePixelRatio '+devicePixelRatio+' · screen '+screen.width+'×'+screen.height);
}
