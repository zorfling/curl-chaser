export const $=id=>document.getElementById(id);
export function R(a,b){return a+Math.random()*(b-a)}
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const sm=(a,b,x)=>{const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k)};
