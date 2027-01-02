// Laute zu V23: Boeen, Duenen, Salzkruste und die besonderen Rufe der neuen Tiere. Nur echte Aufnahmen; fehlt eine, bleibt es still. Nur fuers Ohr, eigener Zufall
import {T,U} from './kern.js';import {WEIT,drinnen} from './modus.js';
const sm=T.MathUtils.smoothstep,V=T.Vector3,hyp=Math.hypot;let z_=923411;const r=()=>((z_=Math.imul(z_,1664525)+1013904223>>>0)/4294967296),zf=(a,b)=>a+r()*(b-a);
let S=null,zeit=0,t=0,vorher=0,abstieg=0;const pause={},N=new V,schritt_=new V;
const ruf=(n,v,p,w,rate=1)=>{if(!S.ton?.hat?.(n)||zeit<(pause[n]||0))return false;pause[n]=zeit+w*zf(.7,1.3);S.ton.spiel(n,v,p,rate);return true};
// dieselbe Boe wie im Bild (kern.js WIND): 0 ruhig, 1 mitten darin
export const boe=(x,z,t=U.uZeit.value)=>{const w=U.uWind.value,a=x*w.x+z*w.y,b=-x*w.y+z*w.x;return sm(Math.sin(a*.075-t*.9+1.9*Math.sin(b*.031+t*.13)+.7*Math.sin(a*.013-b*.021)),-.55,.95)};
// Rufe, die zu einer Tageszeit gehoeren: [Laut, Lautstaerke, Pause, ab Entfernung, bis Entfernung, wann]
const abends=(h,na)=>h>17&&h<21.5||h>4.5&&h<7.5,RUFE={
 rothirsch:['rothirsch_roehrt',1,26,0,330,(h,na,jz)=>abends(h)&&jz>.05],elch:['elch_ruf',.9,40,0,300,(h,na,jz)=>abends(h)&&jz>-.2],
 fuchs:['rotfuchs_ruf',.8,45,15,220,(h,na,jz)=>na>.5&&(jz>.45||U.uSchnee.value>.3)],schakal:['schakal_heul',.9,50,0,340,(h,na)=>na>.35||abends(h)],
 leopard:['leopard_fern',.9,80,55,360,(h,na)=>na>.4||h>17.5],rothund:['rothund_pfiff',.7,14,0,150,(h,na)=>na<.6]};
const KOLONIE={riesenalk:1,papageitaucher:1},STOSS={mufflon:1,maehnenspringer:1,gaemse:1};
function tiere(c,h,na,jz){for(const w of S.tiere){if(w.tot)continue;const d=hyp(w.p.x-c.x,w.p.z-c.z);if(d>360)continue;const q=RUFE[w.art];
  /* nur ein Tier der Herde ruft, und nur ein ruhiges */if(q&&w.alarm<.25&&/^(grasen|wandern|schauen|schlafen|sonnen)$/.test(w.zu)&&d>=q[3]&&d<q[4]&&r()<.05&&q[5](h,na,jz)&&!w.leg22&&!w.p.leg22&&(w.art!=='rothund'||w.herde?.L.length>1))ruf(q[0],q[1],w.p,q[2],zf(.95,1.05));
  /* Widder prallen aufeinander: man hoert es von weitem, nah steht die Herde und frisst */if(STOSS[w.art]&&d>70&&d<260&&w.herde?.L.length>3&&jz>-.3&&r()<.008)ruf('widder_stoss',.9,w.p,60,zf(.94,1.05));
  if(w.art==='klappmuetze'){if(w.zu==='drohen'&&w.bl23!==1)ruf('klappmuetze_blase',1,w.p,2.5);w.bl23=w.zu==='drohen'?1:0}
  /* der Eisbaer geht ins Wasser */if(w.art==='eisbaer'){const n=S.W.hw(w.p.x,w.p.z)<-.9?1:0;if(n&&w.na23===0&&d<160)ruf('eisbaer_taucht',1,w.p,4);w.na23=n}}
 // Vogelfelsen: eine Schleife am Ort der naechsten Kolonie
 let k=null,kd=95;for(const g of S.Kl?.G||[])if(KOLONIE[g.art]&&g.L?.length>3){const d=hyp(g.mitte.x-c.x,g.mitte.z-c.z);if(d<kd){kd=d;k=g}}
 if(k)kol.copy(k.mitte);S.ton.dauer('kolonie',k?.8*(1-sm(kd,45,95)):0,kol,1.6)}
const kol=new V;
function wueste(c,h){const J=S.J,W=S.W;if(!WEIT||(W.wuestig||0)<.5||!J.an||J.schw||J.reitet)return;const o=W.land.rechne(J.p.x,J.p.z);if((o.sand||0)<.5)return;
 const n=W.normale(J.p.x,J.p.z,N),st=1-n.y,v=hyp(J.v?.x||0,J.v?.z||0),ab=((J.v?.x||0)*n.x+(J.v?.z||0)*n.z)/Math.max(v,.1);if(st<.035||v<.8){abstieg=Math.max(0,abstieg-.5);return}
 if(r()<.35*sm(st,.035,.14))ruf('sand_rutscht',.45+.4*sm(st,.05,.16),schritt_.set(J.p.x+n.x*.6,J.p.y,J.p.z+n.z*.6),2.6,zf(.93,1.07));
 /* singende Duene: nur trocken und heiss, und wenn man eine Weile den steilen Hang hinunterlaeuft */abstieg=ab>.45&&st>.08?abstieg+.25:Math.max(0,abstieg-.25);if(abstieg>1.4&&h>10&&h<19&&U.uNass.value<.1&&(W.staub||0)<.2&&ruf('duene_singt',.95,schritt_.set(J.p.x+n.x*9,J.p.y-2,J.p.z+n.z*9),150))abstieg=0}
function luft(c,h){const w=U.uWind.value,st=w.z,b=boe(c.x,c.z),W=S.W;if(b>.62&&vorher<=.62&&st>.75&&zeit>(pause.boe||0)&&r()<.75){const wa=W.maske(c.x,c.z,0),wu=W.wuestig||0,tr=W.tropisch||0;
  const n=wa>.35?(tr<.5&&W.hoehe(c.x,c.z)>16||U.uSchnee.value>.5?'boe_nadel':'boe_wald'):wu>.6?null:'boe_gras';if(n&&S.ton.hat(n)){pause.boe=zeit+zf(11,24);/* kommt von dort, wo der Wind herkommt */S.ton.spiel(n,Math.min(1,.35+.4*st),schritt_.set(c.x-w.x*9,c.y,c.z-w.y*9),zf(.95,1.05))}}vorher=b}
// Zweige streifen, wo man durch Farn und Buesche geht (die weichenden Pflanzen aus V23)
function zweige(){const J=S.J,W=S.W;if(!J.an||J.schw||J.reitet)return;const v=hyp(J.v?.x||0,J.v?.z||0);if(v<.7||U.uSchnee.value>.5)return;const wa=W.maske(J.p.x,J.p.z,0);if(wa<.45||WEIT&&(W.land.rechne(J.p.x,J.p.z).spur??99)<2.5)return;if(r()<.10*Math.min(2,v/1.5)*((W.tropisch||0)>.5?1.8:1))ruf('busch_streift',.35+.12*Math.min(3,v),schritt_.set(J.p.x+zf(-.4,.4),J.p.y+.4,J.p.z+zf(-.4,.4)),4.5,zf(.92,1.08))}
// Salzkruste: der Schritt selbst klingt anders
function tritt(g,v){if(!WEIT||g==='wasser'||g==='holz'||g==='schnee'||g==='eis')return false;const p=S.J.p,W=S.W;if((W.wuestig||0)<.6||drinnen(p)||U.uNass.value>.3)return false;const o=W.land.rechne(p.x,p.z);if((o.wu||0)<.6||W.land.wu.E.lehm<.7||(o.sand||0)>.3||!S.ton.hat('salz_knirscht'))return false;S.ton.spiel('salz_knirscht',.8*v);return true}
export const klaenge23={name:'klaenge23',bereit(c){S=c.S;const alt=S.ton.dazu;S.ton.dazu=(g,v)=>tritt(g,v)||!!alt?.(g,v)},leere(){vorher=0;abstieg=0},
 bild(dt){if(!S?.ton?.bereit||!S.W||!(dt>0))return;zeit+=dt;if((t-=dt)>0)return;t=.25;const K=S.K,c=K.C.position,h=S.Uhr?.stunde??12,frei=!K.innen&&!K.unter&&!drinnen(c);if(!frei){S.ton.dauer('kolonie',0,kol,1);return}
  const na=U.uSonne.value.y<0?1:1-sm(U.uSonneF.value.g,.1,.8);tiere(c,h,na,U.uJz.value);wueste(c,h);luft(c,h);zweige()}};
