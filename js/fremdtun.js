// Haltungen und Dinge, die nur die fremden Staemme brauchen. Sitzen, Naehen, Schaben und so weiter stehen in sippe.js (TAT).
// Raum der Figur: +x links, +z vorn, y ueber der Sohle, Masse fuer Koerpergroesse 1
import {T} from './kern.js';import {redet} from './regung.js';import {TAT} from './sippe.js';import {TAFEL} from './stammtafel.js';import {C,v3} from './form.js';
const ss=T.MathUtils.smoothstep,S_=Math.sin;

// womit ein Stamm Wache steht; nr: feste Zahl der Person, damit nicht alle dasselbe tragen
export const waffeVon=(stamm,nr)=>{const L=TAFEL[stamm]?.waffen;return L?L[nr%L.length].replace('axt','keule'):alteWaffe(stamm,nr)};
const alteWaffe=(stamm,nr)=>stamm==='raben'?(nr%4===3?'speer':'bogen'):stamm==='baeren'?(nr%3===1?'speer':'keule'):'speer';
// Richtung der Waffe beim Gehen
export const RICHT_GEH={speer:[.02,.30,1],bogen:[.16,-.35,1],keule:[.02,-.45,1]};

// Knoechel so, dass die Sohlen flach stehen
const sohle=p=>{for(const s of'LR'){const a=p['hA'+s],b=p['hB'+s];p['hC'+s]=[-a[0]-b[0]-.03,0,-a[2]*.7]}};
// Beine fest auf dem Boden, leicht versetzt. P.fuss: Fussstellen [links x, z, rechts x, z], die Winkel gelten auf der Plattform
const stand=(P,p,w=.10,vor=.06)=>{
 P.fuss=[w+.02,vor,-w-.02,-vor*.6];
 p.hAL=[-vor-.05,0,w];p.hBL=[.09,0,0];p.hAR=[vor*.6-.05,0,-w];p.hBR=[.08,0,0];sohle(p)};
export const TUN={
 steh(P,p,H){TAT.steh(P,p,H);P.fuss=[.11,.03,-.11,-.02]},
 // Wache: ruhig stehen, den Blick langsam wandern lassen
 wache(P,p,H){
  const t=P.t0,w=S_(t*.11+P.s),a=P.t.wa;
  stand(P,p);p.becken=[0,.22*w,0];p.brust=[.02,.16*w,0];
  if(a==='bogen'){H.L.set(.26,.95,.20);P.nutz.L=1;P.richt=[.35,-.30,1]}
  else if(a==='keule'){H.R.set(-.17,1.20,.20);P.nutz.R=1;P.richt=[-.10,.62,-.70]}
  else{H.R.set(-.27,1.14,.20);P.nutz.R=1;P.richt=[.04,1,.03]}},
 // Halt: offene Hand nach vorn, Waffe gesenkt
 halt(P,p,H){
  const t=P.t0,a=P.t.wa,k=ss(P.tatT,0,.35);
  stand(P,p,.13,.14);p.brust=[.04,-.10,0];p.kopf=[-.04,0,0];
  if(a==='bogen'){H.L.set(.26,.95,.22);H.R.set(-.16-.04*k,1.05+.42*k,.28+.24*k+.015*S_(t*2));P.nutz.L=P.nutz.R=1;P.richt=[.30,-.30,1]}
  else{H.L.set(.18,1.05+.42*k,.28+.24*k+.015*S_(t*2));H.R.set(-.27,1.0,.18);P.nutz.L=P.nutz.R=1;P.richt=a==='keule'?[-.05,-.25,1]:[.03,.95,.22]}},
 // Drohen: Waffe auf den Gegner, Knie gebeugt
 droh(P,p,H){
  const t=P.t0,a=P.t.wa,k=ss(P.tatT,0,.4),w=.015*S_(t*2.2);
  P.hocke=.20*k;P.fuss=[.13,.10+.12*k,-.15,-.06-.16*k];p.hAL=[-.34*k,0,.10];p.hBL=[.26*k,0,0];p.hAR=[.26*k,0,-.12];p.hBR=[.22*k,0,0];sohle(p);p.brust=[.08,-.16*k,0];p.kopf=[-.04,.14*k,0];
  P.nutz.L=P.nutz.R=1;
  if(a==='bogen'){H.L.set(.07,1.38+w,.60);H.R.set(-.07,1.38+w,.60-.30*k-.12);P.spann=.55*k;P.richt=[0,.01,1]}
  else if(a==='keule'){H.R.set(-.30,1.02+.42*k,.16+w);H.L.set(.20,1.14,.40);P.richt=[-.10,.86,-.42]}
  else{H.R.set(-.24,1.04+w,.18);H.L.set(.13,1.14+w,.46);P.richt=[.06,.08,1]}},
 // den Weg hinaus weisen
 weise(P,p,H){
  TUN.halt(P,p,H);
  const k=ss(P.t0*.5%1,.05,.25)*(1-ss(P.t0*.5%1,.7,.95));
  if(P.t.wa!=='bogen')H.L.set(.24+.24*k,1.32+.06*k,.44+.12*k)},
 // Zwei reden miteinander: wer spricht, nutzt die Haende, der andere hoert zu. seite 0 oder 1
 rede(P,p,H){
  if(!P.zuhoerer)return TUN.steh(P,p,H);
  const t=P.t0,z=S_(P.uhr*.42)*(P.seite?-1:1),k=ss(z,-.05,.25),a=.5+.5*S_(t*.9),b=.5+.5*S_(t*.63+2);
  if(k>.5&&P.t?.g?.visible)redet(P.t,.3);TAT.steh(P,p,H);P.fuss=[.11,.03,-.11,-.02];
  H.L.set(.17+.05*k*b,1.0+.16*k*a,.17+.18*k);H.R.set(-.16-.06*k*a,1.0+.20*k*b,.17+.20*k);P.nutz.L=P.nutz.R=1;
  p.brust=[.04,.10*S_(t*.4)*k,0];p.kopf=k>.5?[.03*S_(t*1.7),0,0]:[.05*Math.max(0,S_(t*2.6))*(S_(t*.35)>0?1:0),0,0]},
 // Fisch am Boden aufschneiden
 ausnehmen(P,p,H,dt){
  TAT.naeh(P,p,H,dt);
  const t=P.t0,c=t*.38%1,q=ss(c,.05,.45)*(1-ss(c,.55,.75)),f=t*.09%1;
  p.lende=[.30,0,0];p.brust=[.24,0,0];p.kopf=[.24,0,0];
  // ab und zu den fertigen Fisch zur Seite legen
  const weg=ss(f,.86,.90)*(1-ss(f,.96,1));
  H.L.set(.13+.20*weg,.30-.10*weg,.42-.08*weg);H.R.set(-.06+.13*q,.33+.04*(1-q),.36+.12*q);
  P.halt(P,'L','fisch',[-.9,-.05,.35]);P.halt(P,'R','schaber',[.45,-.5,.7]);
  if(c>.1&&c<.4&&!P.schl){P.schl=1;P.S.beiSchab?.(P,.10,1.5)}
  if(c>.7)P.schl=0},
 // Mit dem Speer fischen: lange still, dann ein schneller Stich
 fisch(P,p,H){
  const z=P.t0%11,st=ss(z,8.2,8.34)*(1-ss(z,8.9,9.8)),an=ss(z,6.6,8.0)*(1-ss(z,8.2,8.34)),f=ss(z,9.0,9.9)*(1-ss(z,10.3,11));
  stand(P,p,.14,.20);P.hocke=.18+.22*an+.30*st;
  p.lende=[.18+.10*an+.26*st,0,0];p.brust=[.16+.10*st,-.10,0];p.kopf=[.12,0,0];
  H.R.set(-.24,1.18+.16*an-.34*st+.10*f,.10-.10*an+.34*st);H.L.set(.10,1.06+.06*an-.26*st+.10*f,.46+.24*st);P.nutz.L=P.nutz.R=1;
  P.richt=[.02,-.62+.40*f,.80];
  if(st>.5&&!P.schl){P.schl=1;P.S.beiFisch(P)}
  if(z<7)P.schl=0},
 // Holz: am Stoss ablegen, am Rand aufheben
 holz(P,p,H,dt){TAT.leg(P,p,H,dt)},
 sammel(P,p,H){
  const c=P.t0*.32%1,q=ss(c,0,.35)*(1-ss(c,.55,.9)),s=.16*S_(Math.floor(P.t0*.32)*2.4);
  p.lende=[.82*q,.20*s*q,0];p.brust=[.30*q,0,0];p.kopf=[-.10*q,0,0];P.hocke=.55*q;
  H.R.set(-.12+s,.92-.76*q,.34+.14*q);H.L.set(.20,.98-.20*q,.26);P.nutz.L=P.nutz.R=1;
  P.halt(P,'L','bund',[-.95,.05,.20])},
 // Gast am Rand des Lagers: steht mit seinem Buendel und wartet
 warte(P,p,H){
  TAT.steh(P,p,H);P.nutz.L=0;P.fuss=[.11,.03,-.11,-.02];
  H.R.set(-.10,1.22,.17);P.nutz.R=1;P.halt(P,'R','buendel',[-.15,.25,-1])}};
// unterwegs mit einem Holzbuendel vor dem Bauch
export const trage=(P,H)=>{H.L.set(.22,1.0+.012*S_(P.t0*7),.30);H.R.set(-.22,.99-.012*S_(P.t0*7),.30);P.nutz.L=P.nutz.R=1;P.halt(P,'L','bund',[-1,.02,.02])};
// an der Leiter: Haende und Fuesse im Wechsel. k zaehlt die Sprossen
export const steige=(P,p,H,k)=>{
 const a=S_(k*Math.PI),b=-a;
 p.lende=[.10,0,0];p.kopf=[-.18,0,0];
 p.hAL=[-.55-.40*b,0,.10];p.hBL=[.95+.45*b,0,0];p.hAR=[-.55-.40*a,0,-.10];p.hBR=[.95+.45*a,0,0];
 H.L.set(.20,1.42+.20*a,.36);H.R.set(-.20,1.42+.20*b,.36);P.nutz.L=P.nutz.R=1};

// ---- Dinge in der Hand: Griff im Ursprung, Laenge entlang -z ----
export const DINGE={
 // Reisig und Aeste, mit einer Schnur gebunden; die linke Hand haelt ein Ende
 bund(f){
  for(let i=0;i<9;i++){
   const a=i*2.4,r=i?.038+.012*(i%3):0,x=Math.cos(a)*r,y=Math.sin(a)*r,l=.40+.07*(i*7%5)/4;
   f.rohr([v3(x*1.3,y*1.3,-.22+l),v3(x,y,-.22),v3(x*1.4,y*1.4+.01,-.22-l)],[.011,.014,.008],i%3?C.holz:C.hell,0,{seg:6,sub:3,rau:.08})}
  f.wickel(v3(0,0,-.06),v3(0,0,-.02),.062,3,.005,C.sehne);f.wickel(v3(0,0,-.40),v3(0,0,-.36),.062,3,.005,C.sehne)},
 fisch(f){
  const R=[.30,.31,.30],B=[.62,.60,.54];
  f.rohr([v3(0,0,.05),v3(0,.004,.0),v3(0,.006,-.12),v3(0,.002,-.24),v3(0,0,-.31)],[.014,.030,.038,.022,.010],R,1,{seg:10,sub:6,flach:.55});
  f.rohr([v3(0,-.012,-.02),v3(0,-.016,-.12),v3(0,-.010,-.22)],[.018,.026,.014],B,1,{seg:8,sub:4,flach:.6});
  f.platte((u,w)=>v3((u-.5)*.004,(w-.5)*(.03+.10*u),-.30-.075*u),3,4,R,1)},
 // Was ein Haendler vor sich ausbreitet: Fische, Pfeile und ein Fell auf einer Lederdecke. Liegt am Boden, +z zeigt zum Feuer
 auslage(f){
  const rand=a=>.40+.05*S_(a*3+1)+.03*S_(a*5);
  f.platte((u,w)=>{const a=u*Math.PI*2,r=rand(a)*w;return v3(Math.cos(a)*r*1.15,.006+.004*S_(a*4)*w,-S_(a)*r)},28,3,[.30,.19,.11],0);
  for(let i=0;i<3;i++){
   const x=-.22+i*.12,z=.04+.03*(i%2),R=i%2?[.33,.33,.31]:[.27,.29,.29];
   f.rohr([v3(x,.035,z+.17),v3(x+.004,.040,z+.08),v3(x-.006,.040,z-.04),v3(x,.030,z-.14)],[.010,.032,.026,.007],R,1,{seg:9,sub:5,flach:.6});
   f.platte((u,w)=>v3(x+(w-.5)*(.03+.08*u),.030,z-.13-.07*u),3,4,R,1)}
  for(let i=0;i<5;i++){
   const x=.17+.022*i,y=.022+.012*(i%2);
   f.rohr([v3(x,y,.28),v3(x+.01*(i-2),y,-.30)],.0045,C.hell,0,{seg:6});
   f.klinge(v3(x+.01*(i-2),y,-.29),v3(0,0,-1),v3(1,0,0),.05,.02,.006,i+2)}
  f.wickel(v3(.21,.028,.02),v3(.21,.028,-.02),.055,3,.004,C.sehne);
  f.rohr([v3(-.26,.055,-.26),v3(-.05,.060,-.27),v3(.10,.055,-.26)],[.050,.058,.048],[.36,.24,.15],30,{seg:12,sub:5,rau:.07})},
 // Fell, zur Rolle gebunden, haengt ueber der Schulter
 buendel(f){
  f.rohr([v3(-.26,-.10,.10),v3(-.10,-.11,.12),v3(.10,-.11,.12),v3(.24,-.10,.10)],[.085,.105,.10,.08],[.34,.23,.14],30,{seg:14,sub:5,rau:.06});
  for(const x of[-.14,.12])f.wickel(v3(x-.012,-.11,.12),v3(x+.012,-.11,.12),.108,2,.006,C.leder);
  f.rohr([v3(0,0,0),v3(-.04,.02,.05),v3(-.13,-.02,.10)],.007,C.leder,0,{seg:5,sub:4})}};
