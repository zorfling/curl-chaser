// every id the game looks up is in index.html, so a missing element is a markup bug, not a runtime case
export const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
export function R(a:number,b:number){return a+Math.random()*(b-a)}
export const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export const sm=(a:number,b:number,x:number)=>{const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k)};
