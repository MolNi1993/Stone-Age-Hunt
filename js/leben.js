// Was an nahen Koerpern lebt (V18): Pupillen nach Licht, Flanken heben sich im Atem, Muskeln an Schulter und Schenkel arbeiten unter dem Fell. Die Verschiebung selbst
// macht der Punktschattierer (tier.js, leben()). Nur fuers Auge: nichts im Spiel haengt daran, zu mehreren rechnet es jeder fuer sich.
import {T,U} from './kern.js';
import {PUPFERN} from './tier.js';
const kl=(x,a,b)=>x<a?a:x>b?b:x,A=new T.Vector3,B=new T.Vector3,C=new T.Vector3,WEIT=24;
const beuge=(a,b,c)=>{A.setFromMatrixPosition(a.matrixWorld);B.setFromMatrixPosition(b.matrixWorld);C.setFromMatrixPosition(c.matrixWorld);A.sub(B).normalize();C.sub(B).normalize();return Math.acos(kl(A.dot(C),-1,1))};
export class Leben{
 constructor(K){this.K=K;this.n=0;K.vorBild.push(()=>this.schritt(Math.min(.05,K.dt||0)))}
 // Helligkeit am Auge: Himmel, Sonne (ohne Schatten) und Feuer. In der Hoehle zaehlt fast nur das Feuer
 hell(p){let h=this.K.innen?.02:this.K.himmelLicht()+U.uSonneF.value.g*.10*kl(U.uSonne.value.y*4,0,1);for(const f of U.uFeuer.value)if(f.w>0){const r=(f.x-p.x)**2+(f.y-p.y-1)**2+(f.z-p.z)**2;h+=f.w*.9/(1+r)}return h}
 pupille(p){return kl(.52-.42*Math.log10(this.hell(p)/.22),0,1)}
 schritt(dt){if(dt<=0)return;const c=this.K.C.position;this.n=0;PUPFERN.value+=(this.pupille(c)-PUPFERN.value)*Math.min(1,dt*1.6);
  for(const t of this.K.koerper){const nah=t.g.visible&&t.g.parent&&t.l<2&&t.g.position.distanceToSquared(c)<WEIT*WEIT;if(!nah){if(t.lebt){t.lebt=null;t.uAt?.value.setX(0);t.uMw?.value.set(0,0,0,0)}continue}
   this.n++;if(t.pup)t.pup.value+=(this.pupille(t.g.position)-t.pup.value)*Math.min(1,dt*2.2);if(!t.uAt)continue;
   const L=t.lebt??={e:0,ph:Math.random()*6,m:[0,0,0,0],r:t.b.map(b=>{A.copy(b.J[0]).sub(b.J[1]).normalize();C.copy(b.J[2]).sub(b.J[1]).normalize();return Math.acos(kl(A.dot(C),-1,1))})},gr=t.A.gr,v=Math.abs(t.v||0),mx=t.wert.v?.[2]||8,tot=t.tot>0||t.liegt>.98&&t.tot;
   /* Anstrengung: waechst im schnellen Lauf in rund zehn Sekunden, klingt in zwanzig ab */L.e=kl(L.e+(v>mx*.55?dt/10*(v/mx):-dt/20),0,1);if(tot)L.e=Math.max(0,L.e-dt);t.puste=L.e;
   L.ph+=dt*6.283*(.26+1.35*L.e)/Math.sqrt(kl(gr,.4,3));/* ein, kurz halten, aus */const s=Math.sin(L.ph),at=tot?0:(s>0?Math.pow(s,.7):-Math.pow(-s,1.3));t.uAt.value.x=at*gr*(.0032+.0105*L.e);
   const W=t.uMw.value;for(let i=0;i<4;i++){const b=t.b[i],k=beuge(t.B[b.n[0]],t.B[b.n[1]],t.B[b.n[2]]),f=kl((L.r[i]-k)*.9+(b.boden?.22*kl(v/4,0,1):0),-.35,1);L.m[i]+=(f-L.m[i])*Math.min(1,dt*22);W.setComponent(i,tot?0:L.m[i]*gr*.017)}}}
}
