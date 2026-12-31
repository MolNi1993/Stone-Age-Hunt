// Blicke (V18): Wer nichts Bestimmtes ansieht, schaut Leuten in der Naehe ins Gesicht, dem Spieler, wenn er herantritt, und Tieren nach, die vorbeilaufen.
// Der Kopf folgt weich, die Augen eilen voraus (tier.js, augen()). Eigene Blickziele aus Gespraech, Arbeit und Kampf gehen immer vor. Nur fuers Auge, eigener Zufall.
import {T,Q} from './kern.js';
import {stimme} from './regung.js';
const V=T.Vector3,WEIT=20,A=new V,B=new V;let z_=20260114;const r=()=>((z_=Math.imul(z_,1664525)+1013904223>>>0)/4294967296);
const kopf=(t,o)=>{const k=t.B.kopf||t.B.hals2||t.L[0];return o.setFromMatrixPosition(k.matrixWorld)};
const wach=t=>!t.tot&&!t.liegt&&!(t.lid?.value>.4);
export class Blicke{
 constructor(S){this.S=S;this.K=S.K;this.t=0;this.n=0;this.K.vorBild.push(()=>this.schritt(Math.min(.05,this.K.dt||0)))}
 // was gibt es zu sehen? Gewicht je Ziel; vorn: Blickrichtung des Koerpers
 waehle(t){const p=t.g.position,q=t.g.matrixWorld.elements,vx=q[8],vz=q[10],vl=Math.hypot(vx,vz)||1,L=[[2.2+(Math.abs(t.v)>.5?2:0),null]];
  const vorn=(x,z,g)=>{const d=Math.hypot(x,z);return d>.35&&(x*vx+z*vz)/(d*vl)>g?d:0};
  for(const o of this.K.koerper){if(o===t||!o.g.visible||!o.g.parent||!o.wert||!o.B)continue;const x=o.g.position.x-p.x,z=o.g.position.z-p.z;if(x*x+z*z>324||Math.abs(o.g.position.y-p.y)>5)continue;
   if(o.wert.mensch){const d=vorn(x,z,-.2);if(d&&d<5.5&&wach(o))L.push([(1.5-d*.2)*(o.reg?.redet>0?3:1)+(Math.abs(o.v)>1?.5:0),o])}
   else{const d=vorn(x,z,-.35),lauf=Math.abs(o.v);if(d&&!o.tot&&(lauf>1||d<6))L.push([(lauf>1?1.6+Math.min(2.5,lauf*.3):.5)*(1.2-d/18)*Math.min(1.6,.6+o.A.gr*.5),o])}}
  const c=this.K.C.position,d=vorn(c.x-p.x,c.z-p.z,-.1);if(d&&d<4.5)L.push([1.5,'du']);
  let s=0;for(const e of L)s+=e[0];s*=r();for(const e of L)if((s-=e[0])<=0)return e[1];return null}
 schritt(dt){if(dt<=0)return;const c=this.K.C.position;this.n=0;for(const t of this.K.koerper){if(!t.wert?.mensch)continue;const nah=Q.regung&&t.g.visible&&t.g.parent&&t.l<2&&wach(t)&&t.g.position.distanceToSquared(c)<WEIT*WEIT;if(!nah){t.schau=null;t.sb=null;continue}
   const s=t.sb??={t:r()*3,z:null};this.n++;if((s.t-=dt)<=0){s.z=this.waehle(t);s.t=s.z?1.4+3.4*r():1.6+4*r();if(s.z?.wert?.raub&&s.z.wert.gross&&s.z.g.position.distanceToSquared(t.g.position)<196&&Math.abs(s.z.v)>1.5){stimme(t,'schreck',1.6,.8);this.S.La?.stimme(t,'schreck',.6,9)}}
   if(!s.z){t.schau=null;continue}
   if(s.z==='du')B.copy(c);else{if(!s.z.g.parent||!s.z.g.visible){s.z=null;t.schau=null;continue}kopf(s.z,B)}
   kopf(t,A);B.sub(A);const e=t.g.matrixWorld.elements,l=B.length()||1,w=(B.x*e[8]+B.z*e[10])/(Math.hypot(e[8],e[10])*Math.hypot(B.x,B.z)||1);if(w<-.45||l>22){s.z=null;s.t=Math.min(s.t,.6);t.schau=null;continue}(t.schau??=new V).copy(B).divideScalar(l)}}
}
