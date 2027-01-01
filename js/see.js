// Wellen und Stroemung auf dem Wasser. Reine Rechnung ohne three.js. Der Shader (wasser.js) rechnet dieselben Wellen aus WEL,
// damit Boote und Schwimmer genau auf dem Wasser liegen, das man sieht.
import {WEIT} from './modus.js';import {fluss} from './plaetze.js';
const PI2=Math.PI*2,kl=(x,a,b)=>x<a?a:x>b?b:x,sm=(a,b,x)=>{const t=kl((x-a)/(b-a),0,1);return t*t*(3-2*t)};
// je Welle: Richtung (Grad, wie Wind: sin x, cos z), Laenge (m), Anteil. Feste Richtungen: dreht der Wind, wachsen andere, nichts springt
const ART=[[0,9.6,1],[47,6.1,.60],[88,8.3,.90],[133,5.2,.60],[181,9.1,1],[224,5.8,.60],[271,7.7,.90],[316,5.5,.60],[22,13.1,.95],[112,12.2,.95],[203,12.7,.95],[293,11.8,.95],[68,7.1,.70],[157,6.7,.70],[248,7.4,.70],[338,6.9,.70]];
const K=ART.map(([g,l])=>{const k=PI2/l,a=g/360*PI2;return{x:Math.sin(a),z:Math.cos(a),k,w:Math.sqrt(9.81*k)}});
// acht Wellenzuege waren das Mass; sind es mehr, heben sie sich oefter auf und das Meer wuerde flacher
export const NW=ART.length,VIELE=Math.sqrt(NW/8);
// je Welle vier Zahlen fuer den Shader: kx, kz, Phase, Hoehe (m)
export const WEL=new Float32Array(NW*4);
export const see={stark:.5,summe:0,/* wie spitz die Kaemme sind: 0 rund, im Sturm bis 1.5; zugleich der Wert fuer den Shader */steil:{value:0},/* wie still das Wasser der Oasen steht: 1 glatt, ab Sturm 0 */ruhe:{value:1}};
export const still=(x,z)=>WEIT&&x<-1480&&z>=-2350&&z<=1080?see.ruhe.value*sm(1480,1560,-x):0;
const ph=ART.map((_,i)=>i*1.7);
// einmal je Bild. wx, wz: wohin der Wind weht; z: seine Staerke (.5 ruhig, ab 1.7 Sturm)
export function wellen(dt,wx,wz,z){
 see.stark+=(z-see.stark)*(1-Math.exp(-dt/7));
 const l=Math.hypot(wx,wz)||1,A=(.035+.13*Math.pow(Math.max(0,see.stark),2.4))*VIELE;let S=0;const g=[];
 for(let i=0;i<NW;i++){const c=(K[i].x*wx+K[i].z*wz)/l;g[i]=ART[i][2]*(c>0?Math.pow(c,1.3):0)+.03;S+=g[i]}
 for(let i=0;i<NW;i++){const q=K[i];ph[i]=(ph[i]-q.w*dt)%PI2;WEL[i*4]=q.x*q.k;WEL[i*4+1]=q.z*q.k;WEL[i*4+2]=ph[i];WEL[i*4+3]=A*g[i]/S}
 see.ruhe.value=1-sm(1,1.9,see.stark);see.summe=A;/* hohe Wellen sind von selbst steil: nicht so eng, dass sie sich ueberschlagen */see.steil.value=Math.min(1.5*sm(.85,1.9,see.stark),.95/A)}
// 0 Fluss, 1 offenes Wasser. Gleiche Rechnung wie seeF in wasser.js
const talsee=(x,z)=>1-sm(120,200,Math.hypot((x+215)/1.25,z-470));
export function offen(W,x,z){
 const t=talsee(x,z);if(!WEIT||t>=1)return t;
 const f=fluss(z),d=Math.abs(x-f);if(d>46)return 1;
 return Math.max(t,sm(18,46,d),sm(.4,2,-Math.max(W.hoehe(f+42,z),W.hoehe(f-42,z))))}
// Hoehe der Wellen ueber dem ruhigen Spiegel (m). Am Ufer und im Fluss 0
export function welle(W,x,z){
 const tief=(W.pegel||0)-W.hoehe(x,z);if(tief<.5)return 0;
 const o=offen(W,x,z)*sm(.5,3.2,tief)*(WEIT?(1-.55*talsee(x,z))*(1-.97*still(x,z)):.45);if(o<.004)return 0;
 // Sturm (Gerstner): das Wasser schiebt sich zu den Kaemmen hin zusammen. Gesucht ist die Stelle des ruhigen Wassers, die jetzt bei x, z liegt (wie ruheort in wasser.js)
 const e=see.steil.value*o;let a=x,b=z;if(e>.01)for(let k=0;k<3;k++){let u=0,v=0;for(let i=0,j=0;i<NW*4;i+=4,j++){const c=WEL[i+3]*Math.cos(WEL[i]*a+WEL[i+1]*b+WEL[i+2]);u+=K[j].x*c;v+=K[j].z*c}a=x-u*e;b=z-v*e}
 let s=0;for(let i=0;i<NW*4;i+=4)s+=WEL[i+3]*Math.sin(WEL[i]*a+WEL[i+1]*b+WEL[i+2]);return s*o}
// Stroemung (m/s) an einem Ort in o=[x,z]: in der Mitte des Flusses am staerksten, bei Hochwasser viel schneller und breiter
export function strom(W,x,z,o=[0,0]){
 const Q=W.pegel||0,d=x-fluss(z),b=10+Q*13;if(Math.abs(d)>b*2.6){o[0]=o[1]=0;return o}
 const v=(.58+1.45*Q)*Math.exp(-(d/b)*(d/b))*(1-offen(W,x,z)*.94),s=(fluss(z+4)-fluss(z-4))/8,l=Math.hypot(s,1);o[0]=s/l*v;o[1]=v/l;return o}
