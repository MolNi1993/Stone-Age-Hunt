// Wann kommt welches Unwetter? Ganz aus dem Tag berechnet, damit ein Spielstand dasselbe Wetter behaelt.
// Je zwei Tage hoechstens eines, die ersten Tage bleiben ruhig. Zeit in Spielstunden (Tag 1, 0 Uhr = 24)
export const FLUT=1.35;// so hoch steigt der Fluss; mehr vertragen die Lager am Ufer nicht
export const DAUER={gewitter:3.6,sturm:6,orkan:4.6,schneesturm:6,flut:15};
const kl=(x,a,b)=>Math.max(a,Math.min(b,x)),gl=(x,a,b)=>{const t=kl((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const wu=n=>{let q=Math.imul(n+1301,2654435761)>>>0;q^=q>>>15;q=Math.imul(q,2246822519)>>>0;q^=q>>>13;return(q>>>0)/4294967296};
// Unwetter des Doppeltags b: {art,ab,bis,trocken} oder null
export function plan(b){
 if(b<2||wu(b*13+1)>.74)return null;
 const r=wu(b*13+2),art=r<.28?'gewitter':r<.46?'sturm':r<.60?'orkan':r<.78?'schneesturm':'flut',ab=(b*2+(wu(b*13+3)<.5?0:1))*24+(art==='flut'?5:6.5)+wu(b*13+4)*(art==='flut'?3:7);
 return{art,ab,bis:ab+DAUER[art],trocken:art==='gewitter'&&wu(b*13+5)<.4}}
// das laufende oder naechste Unwetter
export function naechstes(zeit,zwang){
 if(zwang)return zwang;
 for(let b=Math.max(0,Math.floor(zeit/48)-1),i=0;i<12;i++,b++){const p=plan(b);if(p&&p.bis>zeit&&!stoert(p))return p}
 return null}
// Winter der Kampagne (kapitel.js): [ab,bis) in Abschnitten zu sechs Stunden, dann faellt Schnee, und anderes Unwetter bleibt aus
let winter=null;export const setzeWinter=w=>{winter=w},winterlich=n=>!!winter&&n>=winter[0]&&n<winter[1];
const stoert=p=>!!winter&&p.art!=='schneesturm'&&Math.floor((p.ab-24)/6)<winter[1]&&Math.floor((p.bis-24)/6)>=winter[0];
const RUHE={art:null,k:0,sturm:0,dicht:0,pegel:0,blitz:0,w:[0,0,0,0]};
// Lage zur Zeit: k Staerke 0..1, w Mindestwerte fuer bedeckt, Regen, Nebel, Schnee
export function lage(zeit,zwang){
 const p=naechstes(zeit,zwang);if(!p||zeit<p.ab-.8||zeit>=p.bis)return RUHE;
 const t=zeit-p.ab,D=p.bis-p.ab,vor=gl(t,-.8,.1),k=gl(t,0,.6)*(1-gl(t,D-.9,D)),aus=1-gl(t,D-.5,D),o={art:p.art,p,t,k,sturm:0,dicht:0,pegel:0,blitz:0,w:[vor*aus,0,0,0]};
 if(p.art==='gewitter'){o.sturm=.42*k;o.w[1]=(p.trocken?.10:1)*k;o.blitz=k;o.w[0]*=.97}
 else if(p.art==='sturm'){o.sturm=.62*k;o.w[0]*=.6}
 else if(p.art==='orkan'){o.sturm=k;o.w[1]=.8*k;o.blitz=.25*k}
 else if(p.art==='schneesturm'){o.sturm=.72*k;o.w[3]=k;o.dicht=k}
 else{const re=gl(t,0,.8)*(1-gl(t,6,7.5));o.w[0]=Math.max(vor*(1-gl(t,8,11)),re);o.w[1]=re;o.sturm=.22*re;o.k=re;o.pegel=FLUT*gl(t,2.6,6)*(1-gl(t,9.5,15));o.blitz=.12*re}
 return o}
