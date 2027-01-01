// Ferne Lager: Jenseits der Entfernung, in der ein Lager ganz gebaut wird, stehen nur seine Zelte, mit demselben Bauplan und denselben Farben, aber einem
// Netz aus wenigen hundert Dreiecken. Dazu steht Rauch ueber bewohnten Lagern, nachts glimmt das Feuer. Beim Naeherkommen tritt das ganze Lager an ihre Stelle
import {T,Q} from './kern.js';import {Form,teil} from './form.js';
// so weit sind Lager zu sehen; 20 zu 7 Felder je Zelt statt 132 zu 34
export const LAGERWEIT=()=>900+1100*(Q.klein||1),GROB={nu:20,nv:7};
// Formen, die nur Zelthaut und Stangen behalten, die Stangen als Dreikant: Schnuere und Klappe waeren auf diese Entfernung kleiner als ein Bildpunkt
export function grobeFormen(){const h=new Form,rohr=h.rohr.bind(h),f=new Form;f.rohr=(p,r,c,m,o)=>{if(p.length<6)rohr(p,r,c,m,{...o,seg:3,sub:1});return f};h.platte=()=>h;return{f,h}}
export const grobesNetz=(h,mat)=>{const m=teil(h,mat,0,1);m.frustumCulled=true;return m};
// Die Zelte eines Viertels aus viertel.js, ebenso grob. bau: baueViertel mit {grob:1}
export function fernesViertel(K,bau){let r;do r=bau.next();while(!r.done);if(r.value)K.D.add(r.value);return r.value}
// Rauch und Glut eines fernen Feuers. o merkt sich den Takt. Bis 130 m malt teilchen.js das Feuer selbst
const AB=140,DAUER=26,JE=.5;
export function fernesFeuer(S,o,x,y,z,d,dt,k=1){
 if(d<AB||d>LAGERWEIT()||Q.teil<1){o.an=0;return}
 const P=S.P,neu=(t=0)=>{const vy=1.05+Math.random()*.35,p=P.neu({x:x+(Math.random()-.5)*.5,y:y+1.2+vy*t*.8,z:z+(Math.random()-.5)*.5,vx:(Math.random()-.5)*.12,vy,vz:(Math.random()-.5)*.12,br:.012,w:.16,s0:.7,s1:5.2,a:.25*k,l:DAUER*(.8+.4*Math.random()),c:[.36,.36,.37],ein:.08});if(p)p.t=t};
 // wer hinsieht, findet die Saeule schon stehend vor
 if(!o.an){o.an=1;o.t=0;for(let t=DAUER*.8;t>0;t-=1/JE)neu(t)}
 o.t+=dt*JE;while(o.t>1){o.t--;neu()}
 const n=S.dunkel??0;if(n>.15&&(o.g=(o.g||0)-dt)<0){o.g=.16;P.neu({art:1,x:x+(Math.random()-.5)*.2,y:y+.45,z:z+(Math.random()-.5)*.2,vy:.3,br:.5,w:0,s0:Math.max(.30,d*.0011)*(.8+.4*Math.random()),s1:Math.max(.25,d*.0009),a:.8*n*k,l:.34,c:[11,4.0,.9],ein:.2})}}
