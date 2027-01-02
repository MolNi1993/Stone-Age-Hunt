// Hornviper und Skorpion (V15): kleine Tiere der Wueste, gezeichnet wie alle Kleintiere (kleintiere.js), hier nur Verhalten und Gift.
// Die Viper liegt zusammengerollt im Sand und warnt erst mit den Schuppen; wer stehen bleibt oder weggeht, dem tut sie nichts.
// Das Gift ist eine Verletzung wie die anderen (v5.wunden.gift 0..1): Heilkraut oder Salbe nehmen es weg, sonst klingt es in gut einer Minute ab.
import {T} from './kern.js';import {WERTE} from './arten.js';
const V=T.Vector3,zf=(a,b)=>a+Math.random()*(b-a),kl=T.MathUtils.clamp,dw=a=>Math.atan2(Math.sin(a),Math.cos(a)),_a=new V;
export const GIFTIG={viper:1,skorpion:1};
let C=null;const tx=(k,...a)=>C.t('v15.gift.'+k,...a);
// k: Faktor fuer Schaden und Gift (legenden3.js)
export function biss(S,art,k=1){if(S.J.werte.abz?.has(art))k*=.5;/* Abzeichen: ABZ.gift */const J=S.J,w=C.v5().wunden??={blut:0,bein:0,arm:0},n=(art==='viper'?.75:.34)*k,alt=w.gift||0;J.schaden((art==='viper'?7:4)*k,'gift');if(J.leben<=0)return;
 // Beinschienen halten Zaehne und Stachel meist ab
 if(C.v5().ruest?.an?.glieder&&Math.random()<.6)return;w.gift=kl(alt+n,0,1);C.meldung(tx(art),'boese',5200);C.tipp('v15gift',tx('tipp'),{gilt:()=>(C.v5().wunden?.gift||0)>.1,eilt:true})}
// Neigung des Bodens entlang der Blickrichtung
const neigung=(W,b,e)=>Math.atan2(W.hoehe(b.p.x+Math.sin(b.yaw)*e,b.p.z+Math.cos(b.yaw)*e)-W.hoehe(b.p.x-Math.sin(b.yaw)*e,b.p.z-Math.cos(b.yaw)*e),2*e);
function geh(W,b,w,v,dt){const x=b.p.x+Math.sin(w)*v*dt,z=b.p.z+Math.cos(w)*v*dt;if(W.hoehe(x,z)>.1&&Math.abs(W.hoehe(x,z)-b.p.y)<.12+v*dt){b.p.x=x;b.p.z=z;return true}b.zy=b.yaw+zf(1.5,3);return false}
// Schritt fuer eine Gruppe; K: die Kleintiere
export function gifttier(K,g,dt){const S=K.S,W=S.W,J=S.J,vi=g.art==='viper';
 for(const b of g.L){if(b.zu==='tot'){K.totSchritt(g,b,dt);continue}g.mitte.copy(b.p);b.t-=dt;
  const dx=J.p.x-b.p.x,dz=J.p.z-b.p.z,d=Math.hypot(dx,dz),zu=Math.atan2(dx,dz),da=J.an&&!S.friedlich&&!J.reitet&&J.leben>0&&J.p.y-W.hoehe(J.p.x,J.p.z)<.45;
  b.ruh=(b.ruh||0)-dt;
  if(vi){
   if(b.zu==='da'){b.zu=Math.random()<(S.nacht?.35:.85)?'rolle':'kriech';b.t=zf(20,60)}
   if(b.zu==='rolle'){ // liegt; Warnen, Stoss
    const nah=da&&d<3.4;b.warn=(b.warn||0)+((nah?1:0)-(b.warn||0))*(1-Math.exp(-dt*(nah?6:1.5)));
    if(nah){b.yaw+=kl(dw(zu-b.yaw),-2.6*dt,2.6*dt);if((b.ras=(b.ras||0)-dt)<0){b.ras=zf(1.3,2.0);S.ton.spiel('viper_droh',.9,b.p)}b.nz=d<1.25?(b.nz||0)+dt*(J.tempo>1?2.2:1):0}else{b.ras=Math.min(b.ras||0,.1);b.nz=0}
    if(b.st>0){const v=b.st;b.st-=dt;b.ex=Math.sin(Math.PI*Math.pow(1-kl(b.st/.36,0,1),.55));if(v>.24&&b.st<=.24&&da&&d<1.55&&Math.abs(dw(zu-b.yaw))<.7){biss(S,'viper');b.t=0}}
    else{b.ex=(b.ex||0)*Math.exp(-dt*12);if(b.nz>.55&&b.ruh<0&&Math.abs(dw(zu-b.yaw))<.5){b.st=.36;b.ruh=zf(1.6,2.6);b.nz=0;S.ton.spiel('viper_angriff',.9,b.p)}}
    b.ph+=dt*34;b.p.y=W.hoehe(b.p.x,b.p.z);K.zeig('viper_r',b.p,b.s,b.yaw,-neigung(W,b,.12),0,b.ph,b.warn,b.ex);
    if(b.t<0&&(!nah||d>1.6)&&!(b.st>0)){b.zu='kriech';b.t=zf(6,14);b.zy=da&&d<8?zu+Math.PI+zf(-.6,.6):zf(-3,3);S.ton.spiel('viper_droh',.3,b.p,1.2)}continue}
   // Seitenwinden: der Leib liegt quer zum Weg
   const v=da&&d<4?1.15:.42;if(b.t<0){b.zu='rolle';b.t=zf(30,80);/* graebt sich ein */if(d<30)S.ton.spiel('sand_graben',.7,b.p);b.warn=0;b.ex=0;b.st=0}if(da&&d<4)b.zy=zu+Math.PI;b.yaw+=kl(dw((b.zy??b.yaw)-.85-b.yaw),-2*dt,2*dt);geh(W,b,b.yaw+.85,v,dt);b.ph+=dt*v*15;b.p.y=W.hoehe(b.p.x,b.p.z);
   if((b.sp=(b.sp||0)+v*dt)>.20){b.sp=0;S.Sp.neu(10,b.p.x,b.p.z,b.yaw,.20*b.s)}
   K.zeig('viper_l',b.p,b.s,b.yaw,-neigung(W,b,.2),0,b.ph,1,0);continue}
  // Skorpion: trippelt ruckweise, hebt Scheren und Schwanz, wenn jemand davorsteht
  const nah=da&&d<1.5;b.warn=(b.warn||0)+((nah?1:0)-(b.warn||0))*(1-Math.exp(-dt*8));let v=0;
  if(nah){b.yaw+=kl(dw(zu-b.yaw),-5*dt,5*dt);if(d<.62&&b.ruh<0&&!(b.st>0)){b.st=.3;b.ruh=zf(2.5,4)}else if(d>.7)v=0}
  else{if(b.t<0){b.tu=b.tu?0:1;b.t=b.tu?zf(.5,1.8):zf(1,S.nacht?4:14);b.zy=Math.hypot(b.p.x-g.ziel.x,b.p.z-g.ziel.z)>5?Math.atan2(g.ziel.x-b.p.x,g.ziel.z-b.p.z):b.yaw+zf(-1.4,1.4)}if(b.tu){v=.24;b.yaw+=kl(dw((b.zy??b.yaw)-b.yaw),-5*dt,5*dt);if(d<4&&Math.random()<dt)S.ton.spiel('skorpion_lauf',.35,b.p)}}
  if(b.st>0){const q=b.st;b.st-=dt;b.ex=Math.sin(Math.PI*(1-kl(b.st/.3,0,1)));if(q>.15&&b.st<=.15&&da&&d<.75)biss(S,'skorpion')}else b.ex=(b.ex||0)*Math.exp(-dt*10);
  if(v)geh(W,b,b.yaw,v,dt);b.ph+=dt*v*150;b.p.y=W.hoehe(b.p.x,b.p.z);K.zeig('skorpion',b.p,b.s*1.25,b.yaw,-neigung(W,b,.05),0,b.ph,v?1:0,b.ex,b.warn)}}
// ---- Gift im Koerper ----
const giftig=(art,n)=>{if(!WERTE[art]?.giftig||C.J.leben<=0||n<4||C.v5().ruest?.an?.glieder&&Math.random()<.45)return;const w=C.v5().wunden??={blut:0,bein:0,arm:0};w.gift=kl((w.gift||0)+.42*(C.J.werte.abz?.has(art)?.5:1),0,1);C.meldung(tx(art),'boese',5200);C.tipp('v15gift',tx('tipp'),{gilt:()=>(C.v5().wunden?.gift||0)>.1,eilt:true})};
export const giftwunde={name:'gifttiere',bereit(ctx){C=ctx;C.J.vergiftet=giftig;if(C.S.Kl)C.S.Kl.griffTipp=()=>C.tipp('v22schlange',tx('anakonda'),{gilt:()=>!!C.J.fessel22,eilt:true})},erwacht(){const w=C.v5().wunden;if(w)w.gift=0},
 schritt(dt){const w=C.v5().wunden,J=C.J;if(!(w?.gift>0)||J.leben<=0)return;const g=w.gift;w.gift=Math.max(0,g-dt/85);J.ruhe=0;J.kraft=Math.min(J.kraft,100-45*g);
  // schleichend, ohne Treffergeraeusch; der Herzschlag wird deutlicher
  const n=dt*1.15*(.25+g);if(J.leben>n+.5)J.leben-=n;else J.schaden(99,'gift');J.puls=Math.max(J.puls||0,.35*g);if(!w.gift)C.meldung(tx('vorbei'),'gut')}};
