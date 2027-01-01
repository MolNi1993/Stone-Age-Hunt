// Koerper der Leute anderer Staemme: je Person hoechstens einer, mit genau einem Besitzer (Teil fremde im Lager, Teil krieger im Kampf und unterwegs).
// Die eigene Sippe verwaltet sippe.js. Haengt als S.Ko an der Buehne
import {Q} from './kern.js';import {koerper} from './menge.js';
import {figur} from './aussehen.js';

// so viele Menschen stehen hoechstens zugleich auf der Buehne, die eigene Sippe zaehlt mit
const GRENZE={niedrig:14,mittel:26,hoch:44,ultra:56,extrem:56},RESERVE=6,EIGENE=12;// im Kampf duerfen es kurz mehr sein; von der eigenen Sippe zaehlen hoechstens EIGENE, sonst kaeme in ein grosses Lager niemand mehr

export class Koerper{
 constructor(S){this.S=S;this.M=new Map;this.ab=[];this.bild=-1}
 // Menschen mit Koerper; Gerippe stehen auch in S.leute, haben aber keine Waffenrichtung. In der Ferne reichen grobe Stufen,
 // dort zaehlt einer nur ein Drittel, und jenseits der Sichtweite gar nicht
 get zahl(){const c=this.S.K.C.position;let eig=0,n=0;for(const t of this.S.leute){if(!t.richt||t.weit)continue;const d=Math.hypot(t.g.position.x-c.x,t.g.position.z-c.z),k=d<45?1:d<185?.35:0;if(t.P)eig+=k;else n+=k}return n+Math.min(EIGENE,eig)}
 platz(kampf=0){return Math.max(0,koerper(GRENZE[Q.name]||56)+(kampf?RESERVE:0)-this.zahl)}
 von(id){return this.M.get(id)||null}
 // alle Koerper eines Besitzers
 bei(wer){return[...this.M.values()].filter(k=>k.wer===wer)}
 // {id,d,t,wer}. Steht der Koerper schon, bleibt er, wo er ist, und gehoert jetzt wer.
 // null, wenn kein Platz ist oder in diesem Bild schon einer gebaut wurde: dann einfach im naechsten Bild wieder fragen
 hol(d,x,z,yaw,wer,o={}){
  const da=this.M.get(d.id);
  if(da)return this.gib(da,wer);
  if(d.tot||this.bild===this.S.bild||!this.platz(o.kampf))return null;
  this.bild=this.S.bild;
  const k={id:d.id,d,t:figur(this.S,d,x,z,yaw,null,d.stamm==='clan'?o:{...o,wuerde:this.wuerde?.(d)||0}),wer};
  // raeumt die Buehne den Koerper selbst weg (zu viele Liegende), weiss es auch die Liste
  k.t.beiWeg=()=>{if(this.M.get(k.id)===k)this.M.delete(k.id)};
  this.M.set(k.id,k);
  return k}
 // Besitzer wechseln. Der bisherige erfaehrt es ueber seine Methode nimmt(k)
 gib(k,wer){
  const alt=k.wer;
  if(alt!==wer){k.wer=wer;alt?.nimmt?.(k)}
  return k}
 // entfernen; darf auch aus der Schleife der Leute gerufen werden, weggeraeumt wird in raeume()
 weg(k){
  if(!k||this.M.get(k.id)!==k)return;
  this.M.delete(k.id);
  const{t}=k;t.tu=null;t.nach=null;t.weit=true;t.g.visible=false;if(t.w)t.w.visible=false;
  const L=this.S.kaempfer,i=L.indexOf(t.huelle);if(i>=0)L.splice(i,1);
  this.ab.push(t)}
 // vor S.schritt
 raeume(){if(!this.ab.length)return;for(const t of this.ab)this.S.Fi.weg(t);this.ab=[]}
 // aus S.leere(): die Buehne hat die Figuren schon entfernt
 leer(){this.M.clear();this.ab=[]}
}
