// Staubteufel (V23): An heissen, trockenen Tagen dreht sich ueber der Wueste ab und zu eine Saeule aus Staub, wandert mit dem Wind und loest sich wieder auf. Nur Teilchen, jeder Mitspieler sieht seine eigenen.
import {U} from './kern.js';
const zf=(a,b)=>a+Math.random()*(b-a),kl=(x,a,b)=>Math.max(a,Math.min(b,x)),sm=(a,b,x)=>{const t=kl((x-a)/(b-a),0,1);return t*t*(3-2*t)};
let S=null,D=null,warte=12;
// Weite und Mitte der Saeule in der Hoehe y: unten ein Trichter, oben aufgefaechert, im Wind geneigt
const weit=(d,y)=>d.r*(.30+.18*Math.exp(-y*1.6)+1.1*Math.pow(y/d.h,1.35)),mitte=(d,y)=>[d.x+d.nx*y+Math.sin(d.t*.9+y*.33)*.16*Math.sqrt(y),d.z+d.nz*y+Math.cos(d.t*.7+y*.29)*.16*Math.sqrt(y)];
const trocken=(x,z)=>{const W=S.W;if(!W.land?.wu||W.land.wu.abstand(x,z)<60||W.hw(x,z)<.2)return 0;const o=W.land.rechne(x,z);return (o.wu||0)>.7&&W.land.wu.E.gruen<.05?1:0};
function neu(){const c=S.K.C.position,a=zf(0,6.283),d=zf(45,150),x=c.x+Math.sin(a)*d,z=c.z+Math.cos(a)*d;if(!trocken(x,z))return null;
 const w=U.uWind.value,v=zf(1.2,2.6),q=Math.atan2(w.x,w.y)+zf(-.7,.7);return{x,z,t:0,l:zf(22,44),h:zf(9,19),r:zf(.9,1.7),vx:Math.sin(q)*v,vz:Math.cos(q)*v,nx:w.x*.10,nz:w.y*.10,dr:(Math.random()<.5?-1:1)*zf(3.2,4.6),L:[],rest:0}}
function schritt(dt){if(!S?.W||!S.P)return;const W=S.W,K=S.K,h=S.Uhr?.stunde??12;
 if(!D){if((warte-=dt)>0)return;warte=zf(20,55);if((W.wuestig||0)<.6||K.innen||K.unter||h<9.5||h>17.5||(W.staub||0)>.12||U.uRegen.value>.02||U.uSonneF.value.g<1)return;D=neu();if(!D)warte=3;return}
 const d=D;d.t+=dt;d.x+=d.vx*dt;d.z+=d.vz*dt;d.vx+=zf(-.8,.8)*dt;d.vz+=zf(-.8,.8)*dt;const kraft=sm(0,4,d.t)*sm(d.l,d.l-6,d.t);if(d.t<d.l-6&&(!trocken(d.x,d.z)||(W.staub||0)>.2))d.l=d.t+6;
 const c=K.C.position,fern=Math.hypot(d.x-c.x,d.z-c.z);if(fern>320)d.l=Math.min(d.l,d.t);
 // Farbe wie der Boden darunter: Sand gelblich, Lehm heller
 if(d.t<d.l){d.rest+=dt*(66+d.h*3)*kraft;const E=W.land.rechne(d.x,d.z),f=(E.sand||0)>.4?[.60,.475,.33]:[.56,.48,.385];
  while(d.rest>1){d.rest--;/* ein Viertel wirbelt als Schleppe ueber den Boden, ein Drittel bildet den dichten Fuss, der Rest steigt, die einen hoch, die anderen nur ein Stueck */const z=Math.random(),sl=z<.24,fu=!sl&&z<.58,y=sl?zf(0,.5):fu?zf(.15,1.5):zf(.1,d.h*.30),st=sl?zf(.05,.35):fu?zf(.5,1.5):zf(1.4,3.2),hoch=zf(.30,1.1),[mx,mz]=mitte(d,y),w=zf(0,6.283),p=S.P.neu({art:0,x:mx,y:W.hoehe(d.x,d.z)+y,z:mz,vy:0,w:0,s0:sl?.25:fu?.5:.16+y*.03,s1:sl?zf(.9,1.6):fu?zf(1,1.7):.6+d.h*.07*hoch,a:(sl?.08:fu?.15:.085)*(.5+.5*kraft),l:sl?zf(1.4,2.6):fu?zf(2,3.4):Math.max(1.6,Math.min(8,(d.h*hoch-y)/st)),c:f,ein:fu?.1:.18,dr:d.dr*.25});d.L.push({p,w,y,st,k:sl?zf(1.3,3.4):fu?zf(.3,1.25):zf(.45,1.15),t:-1})}}
 const b=W.hoehe(d.x,d.z);d.L=d.L.filter(e=>{const p=e.p;if(p.t<0||p.t<e.t)return false;/* inzwischen neu vergeben */e.t=p.t;e.y=Math.min(d.h*1.05,e.y+e.st*dt);e.w+=d.dr*dt/(.55+.75*weit(d,e.y)/d.r);const r=weit(d,e.y)*e.k,[mx,mz]=mitte(d,e.y);p.x=mx+Math.cos(e.w)*r;p.z=mz+Math.sin(e.w)*r;p.y=b+e.y;p.vx=p.vz=p.vy=0;return true});
 if(d.t>=d.l&&!d.L.length){D=null;warte=zf(25,80)}}
// Fuer Proben: einen hier und jetzt hinstellen
export const teufel={stelle(x,z,o={}){D={x,z,t:3,l:40,h:14,r:1.3,vx:.8,vz:.5,nx:.05,nz:.02,dr:4,L:[],rest:0,...o};return D},get da(){return D},weg(){D=null}};
export const staubteufel={name:'staubteufel',bereit(c){S=c.S;S.teufel=teufel},leere(){D=null;warte=12},bild(dt){if(dt>0)schritt(Math.min(dt,.1))}};
