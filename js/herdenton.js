// Was man von einer grossen Herde hoert (V21): grast sie weit weg, kommen ab und zu Rufe herueber; laeuft sie, grollt der Boden, und nah hoert man einzelne Hufe.
// Die Schleifen sind echte Aufnahmen vieler Tiere. Eine einzelne Herde zaehlt, die lauteste; das Grollen entsteht an einem Ort zwischen ihr und dem Ohr, denn tiefe Toene tragen weiter,
// als der Abfall mit der Entfernung in ton.js es zulaesst
import {T} from './kern.js';
const RINDER=/wisent|auerochs|bueffel|mammut/,AB=10,q=new T.Vector3,ss=T.MathUtils.smoothstep;
// Ferne Klaenge sitzen nah am Ohr in der richtigen Richtung; wie laut sie dort sind, sagt die Entfernung. Am wahren Ort verschluckt sie der steile Abfall in ton.js
const n_=new T.Vector3;export const nahe=(c,p,k=3)=>{const l=n_.copy(p).sub(c).length()||1;return n_.multiplyScalar(Math.min(l,k)/l).add(c)};
export class Herdenton{
 constructor(S){this.S=S;this.t=0;this.an={fern:0,flucht:0,nah:0};this.p=new T.Vector3}
 schritt(dt){if((this.t-=dt)>0)return;this.t=.25;const S=this.S,ton=S.ton,c=S.K.C.position;if(!ton?.hat||!ton.hat('herde_fern')&&!ton.hat('herde_flucht_fern'))return;
  let ruhe=0,lauf=0,nah=0,pr=null,pl=null;/* beim Gast steht jedes Tier fuer sich (mittiere.js): dort zaehlt als Herde, was von einer Art beisammen ist */const H=new Map;if(!S.K.innen)for(const w of S.tiere){const L=w.herde?.L;if(!L)continue;if(L.length>1){H.set(L,L);continue}const G=H.get(w.art);if(!G)H.set(w.art,[w]);else if(Math.hypot(G[0].p.x-w.p.x,G[0].p.z-w.p.z)<120)G.push(w)}
  for(const L of H.values()){const w=L[0];if(!w)continue;let n=0,f=0,x=0,z=0,d=1e9;for(const a of L){if(a.tot)continue;n++;x+=a.p.x;z+=a.p.z;if(a.v>3)f++;d=Math.min(d,Math.hypot(a.p.x-c.x,a.p.z-c.z))}if(n<AB)continue;x/=n;z/=n;
   const gr=Math.min(1,n/30),r=f/n;/* laeuft mindestens ein Drittel, laeuft die Herde */if(r>.33){const l=(.35+.65*gr)*ss(r,.33,.7)*(1-ss(d,160,420));if(l>lauf){lauf=l;nah=(.4+.6*gr)*(1-ss(d,12,55));pl=[x,z]}}
   else if(RINDER.test(w.art)){const l=gr*ss(d,18,50)*(1-ss(d,140,300));if(l>ruhe){ruhe=l;pr=[x,z]}}}
  const wo=o=>{if(!o)return this.p;const dx=o[0]-c.x,dz=o[1]-c.z,l=Math.hypot(dx,dz)||1,k=Math.min(l,3);return q.set(c.x+dx/l*k,c.y,c.z+dz/l*k)};
  if(pr)ton.dauer('herde_fern',.8*ruhe,wo(pr),2);else ton.dauer('herde_fern',0,null,2);
  if(pl){ton.dauer('herde_flucht_fern',.9*lauf*(1-.5*nah),wo(pl),.9);ton.dauer('herde_flucht_nah',.9*nah,wo(pl),.5)}else{ton.dauer('herde_flucht_fern',0,null,1.4);ton.dauer('herde_flucht_nah',0,null,.8)}
  this.an={fern:ruhe,flucht:lauf,nah}}}
