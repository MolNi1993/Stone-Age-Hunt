// Eigenheiten der neuen Tiere (V23), die es vorher nicht gab, und das Nachladen ihrer Koerper.
// ki.js ruft nord23(w,dt,d) nach dem Verhalten, sobald w.w.sprint, w.w.fels oder w.w.dorn gesetzt ist; gestochen() aus treffer().
import {T} from './kern.js';import {ladeTier} from './tier.js';import {liste} from './ton.js';import {WALD} from './waldarten.js';
const V=T.Vector3,hyp=Math.hypot,zf=(a,b)=>a+Math.random()*(b-a),dw=a=>Math.atan2(Math.sin(a),Math.cos(a));
// Hangaufwaerts: von elf Richtungen, die nicht auf den Feind zufuehren, die hoechste
export function bergauf(w,von,weit=24,steil=.35){const W=w.S.W,a0=Math.atan2(w.p.x-von.x,w.p.z-von.z);let b=null,bw=-1e9;
 for(let i=-5;i<=5;i++){const a=a0+i*.24,x=w.p.x+Math.sin(a)*weit,z=w.p.z+Math.cos(a)*weit;if(W.hw(x,z)<.3||W.normale(x,z,w._bn??=new V).y<.72)continue;const n=W.hoehe(x,z)-Math.abs(i)*steil;if(n>bw){bw=n;b=[x,z]}}return b}
export function nord23(w,dt,d){const q=w.w,S=w.S;
 // Gepard: volles Tempo nur wenige Sekunden, dann muss er traben und verschnaufen
 if(q.sprint){const[lang,rest,pause]=q.sprint;w.pu=w.pu??lang;if(w.vz>q.v[1]*1.15&&!w.aus5){w.pu-=dt;if(w.pu<0){w.aus5=pause;if(d<60)S.ton?.tier(w.art,'droh',w.p)}}else w.pu=Math.min(lang,w.pu+dt*lang/pause);
  if(w.aus5>0){w.aus5-=dt;w.vz=Math.min(w.vz,q.v[2]*rest);if(w.aus5<=0){w.aus5=0;w.pu=lang}}}
 // Gaemse, Mufflon, Maehnenspringer, Schneeleopard: auf der Flucht in den Hang
 if(q.fels&&w.zu==='flucht'&&w.ziel){const J=w.F||S.J;if((w.beT=(w.beT||0)-dt)<0){w.beT=.9;w.beZ=d<110?bergauf(w,J.p):null}if(w.beZ)w.ziel.set(w.beZ[0],0,w.beZ[1])}
 // Stachelschwein: dreht den Ruecken zu und rasselt; wer gegen die Stacheln laeuft, hat sie im Bein
 if(q.dorn){const J=w.F||S.J,weg=Math.atan2(w.p.x-J.p.x,w.p.z-J.p.z);if(w.zu==='drohen'){w.zy=weg;if((w.raT=(w.raT||0)-dt)<0){w.raT=zf(1.1,2.1);S.ton?.spiel('stachel_rasselt',.9,w.p,zf(.95,1.06))}w.o.blick=null}
  w.stT=(w.stT||0)-dt;if(J===S.J&&J.leben>0&&!S.friedlich&&!J.reitet&&d<.95&&w.stT<0&&Math.abs(dw(w.yaw-weg))<1.5){w.stT=1.4;J.schaden(q.dorn*5,w.art,w);S.ton?.spiel('treffer_fleisch',.5,J.p,1.4)}}}
// Nahkampf gegen Stacheln: nur von vorn geht es ohne
export function gestochen(w,wer,info){const k=w.w.dorn;if(!k||w.tot||wer!==w.S.J||!/keule|axt|dolch|faust|hand/.test(info?.typ||''))return;const J=wer,zu=Math.atan2(J.p.x-w.p.x,J.p.z-w.p.z);if(Math.abs(dw(w.yaw-zu))>.9)J.schaden(k*4,w.art,w)}

// ---------- Nachladen ----------
// Die 25 Koerper kommen erst, wenn das Tier das erste Mal gebraucht wird: eins nach dem anderen, in kleinen Portionen. So bleiben Start und Speicher, wie sie waren
export class Nachlade{
 constructor(S){this.S=S;this.reihe=[];this.geht=0;this.fehlt=new Set;this.warten=new Map}
 // true: der Koerper ist da. Sonst wird er bestellt
 hol(art){const S=this.S;if(S.gibtArt(art))return true;/* die des Regenwalds laedt waldleben.js selbst */if(WALD[art])return false;if(!this.fehlt.has(art)&&!this.reihe.includes(art)&&this.jetzt!==art){this.reihe.push(art);this.los()}return false}
 // fuer Proben, Filme und Jungtiere: wartet, bis er da ist
 warte(art){return new Promise(q=>{if(this.hol(art)||this.fehlt.has(art))return q(this.S.gibtArt(art));(this.warten.get(art)||this.warten.set(art,[]).get(art)).push(q)})}
 async los(){if(this.geht)return;this.geht=1;const ruhe=()=>new Promise(q=>setTimeout(q,this.S.J?.an?16:0));
  try{const da=(await liste()).tiere||[];while(this.reihe.length){const art=this.jetzt=this.reihe.shift();if(!da.includes(art))this.fehlt.add(art);else if(!this.S.gibtArt(art))await ladeTier(art,ruhe).catch(e=>{this.fehlt.add(art);console.warn('Koerper '+art,e)});for(const q of this.warten.get(art)||[])q(this.S.gibtArt(art));this.warten.delete(art);this.jetzt=null;await ruhe()}}finally{this.geht=0;this.jetzt=null}}}
