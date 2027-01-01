// Mond: Umlauf in acht Spieltagen, ganz aus der Zeit berechnet (zu mehreren sehen alle denselben). Reine Rechnung, ohne three.js.
// Stand 0 Neumond, .25 zunehmend, .5 voll, .75 abnehmend. Der Vollmond geht auf, wenn die Sonne sinkt; die anderen Phasen stehen entsprechend frueher oder spaeter am Himmel, manche auch am Tag
export const UMLAUF=8,NEU=6;// am Tag 6, 14, 22 … ist Neumond
const PI=Math.PI,g=(x,a,b)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
export const stand=zeit=>{const x=(zeit/24-NEU-.5)/UMLAUF;return x-Math.floor(x)};
export const neumond=tag=>((tag-NEU)%UMLAUF+UMLAUF)%UMLAUF===0;
// beleuchteter Anteil der Scheibe
export const voll=p=>.5-.5*Math.cos(2*PI*p);
// az, el in Grad, p Stand, k Mondlicht 0..1 (Vollmond hoch am Himmel 1). Halbmond gibt in Wirklichkeit nur ein Zehntel des Vollmondlichts, hier etwas mehr, damit man sieht
export function mond(zeit,zwang){const p=zwang??stand(zeit),h=(((zeit%24)-(p-.5)*24)%24+24)%24,s=((h<12?h+24:h)-19.9)/9.75,oben=s>=0&&s<=1;
 // unter dem Horizont laeuft er auf der anderen Seite zurueck
 const el=oben?7+31*Math.sin(PI*s):7-45*Math.sin(PI*Math.min(1,(((h-5.65)%24+24)%24)/14.25)),az=oben?100+155*s:255+205*Math.min(1,(((h-5.65)%24+24)%24)/14.25);
 return{az,el,p,k:voll(p)**1.6*g(el,1,9)}}
