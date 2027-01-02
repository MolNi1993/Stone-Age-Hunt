// Krokodile der Oasen (V15). Bei Tag liegen sie am Ufer in der Sonne, sonst treiben sie reglos im Wasser, nur Augen und Nase schauen heraus.
// Wer ans Ufer kommt, wird angeschlichen: sie tauchen, warten dicht an der Kante, stossen heraus und packen zu. Der Griff loest sich, wenn man zuschlaegt.
// An Land sind sie langsam und wollen zurueck ins Wasser. Schwimmen, Tauchen, Treffer und der treibende Koerper kommen aus robben.js (Flosser).
import {T} from './kern.js';import {Wesen,Herde} from './ki.js';import {Flosser,landspur} from './robben.js';import {hz} from './land.js';import {drinnen} from './modus.js';import {lage5} from './flosser.js';
const V=T.Vector3,PI=Math.PI,kl=T.MathUtils.clamp,hyp=Math.hypot,zf=(a,b)=>a+Math.random()*(b-a),dw=(a,b)=>{let d=(b-a)%(PI*2);if(d>PI)d-=PI*2;if(d<-PI)d+=PI*2;return d};
const DA=[70,300],WEG=430,ERHOLT=5,HALTEN=3.4,LOESEN=16;
let C=null,an=false,da=new Map,neu5=0;
const W=()=>C.W,wild=()=>(C.v5().weit??={}).wild??={},heute=()=>C.S.Uhr.tag,wu=()=>C.W.land?.wu;
// Uferpunkt einer Oase in Richtung a: der erste trockene Punkt von der Mitte aus; tief=1: der letzte, an dem es noch schwimmt
export function ufer(o,a,tief=0){const s=Math.sin(a),c=Math.cos(a);let x=o[0],z=o[1],lx=x,lz=z;for(let r=2;r<64;r+=.75){x=o[0]+s*r;z=o[1]+c*r;const h=W().hw(x,z);if(tief){if(h>-.48)return[lx,lz];lx=x;lz=z}else if(h>.10)return h<1.4?[x,z,r]:null}return null}
// von Land aus ein Stueck hinter die Kante zielen, sonst haelt es davor an
function hinein5(o,p){const q=ufer(o,Math.atan2(p.x-o[0],p.z-o[1]),1)||o,x=o[0]-q[0],z=o[1]-q[1],l=hyp(x,z)||1,k=Math.min(3.2,l);return[q[0]+x/l*k,q[1]+z/l*k]}
export class Krokodil extends Flosser{
 constructor(S,x,z,yaw,herde,o,sonne=1){super(S,'krokodil',x,z,yaw,herde,{});this.oase=o;this.gr=zf(.86,1.12);this.T.g.scale.setScalar(this.gr);const F=lage5(this.T);this.zeitT=zf(60,200);
  if(sonne){this.zu='sonnen';this.im='eis'}else{this.zu='lauern';this.im='wasser';this.tief=.05;F.wa=1}this.zt=zf(0,20)}
 hinein(){this.im='wasser';this.tief=0;this.e=null;const S=C.S,p=this.p,k=this.v>2?.9:.35;S.P.spritzer(p.x,(W().pegelA??W().pegel??0)+.05,p.z,k*1.4);W().ring(p.x,p.z,1.4);if((this.d??99)<90)S.ton?.spiel('platsch',k,p,.75);this.zeitT=zf(80,240);if(this.zu==='weichen')this.zt=0;else if(!/flucht|angriff|packen/.test(this.zu))this.setz('lauern')}
 heraus(){this.im='eis';this.tief=0;this.e=null;W().ring(this.p.x,this.p.z,1.2)}
 treffer(zone,schaden,d,wer,info){const n=super.treffer(zone,schaden,d,wer,info);if(!this.tot){if(this.zu==='packen'){this.griffS=(this.griffS||0)+Math.max(6,schaden*(zone==='Kopf'?1.6:1));if(this.griffS>LOESEN)this.loese()}else if(/sonnen|lauern|wandern/.test(this.zu)){this.alarm=1.3;if((this.d??99)<6&&this.im==='eis'){this.setz('angriff');this.hit=0}else{this.setz('flucht')}}}return n}
 loese(){lage5(this.T).griff=0;this.griffS=0;const F=this.F;if(F===C.J)C.J.lahm=Math.min(C.J.lahm||0,.35);this.T.ruck?.(new V(-Math.sin(this.yaw),0,-Math.cos(this.yaw)),.8,true);this.setz('weichen');this.kt=zf(5,8)}
 setz(z){if(this.zu==='packen'&&z!=='packen')lage5(this.T).griff=0;super.setz(z)}
 // Stelle im Wasser, die dem anderen am naechsten ist
 kante5(F){const o=this.oase;if(W().hw(F.p.x,F.p.z)<-.46){const x=this.p.x-F.p.x,z=this.p.z-F.p.z,l=hyp(x,z)||1;return[F.p.x+x/l*2.4,F.p.z+z/l*2.4]}const a=Math.atan2(F.p.x-o[0],F.p.z-o[1]);return ufer(o,a,1)||[o[0],o[1]]}
 krokodil(dt,d){
  const o=this.o,F=this.F,S=this.S,w=this.w,p=this.p,O=this.oase,Z=this.ziel??=new V,im=this.im==='wasser',ton=k=>S.ton?.tier('krokodil',k,p),zu=Math.atan2(F.p.x-p.x,F.p.z-p.z),ab=Math.abs(dw(this.yaw,zu)),taugt=F.leben>0&&!S.friedlich&&!drinnen(F.p)&&!F.reitet,L=lage5(this.T);
  this.luft=20;this.badT=99;this.tz=.05;this.zeitT-=dt;this.kopf5=0;this.T.maul=0;const nah=hyp(F.p.x-O[0],F.p.z-O[1])<O[2]*1.5+16;
  if(this.leben<this.max*.25&&!/flucht|packen/.test(this.zu)){this.setz('flucht');ton('schmerz')}
  if(this.zu==='flucht'){// tief in die Mitte und dort bleiben
   if(!im){const q=hinein5(O,p);Z.set(q[0],0,q[1]);this.vz=w.v[2]*.7;return}
   Z.set(O[0],0,O[1]);this.tz=1.6;this.vz=hyp(O[0]-p.x,O[1]-p.z)>4?w.schwimm[2]:0;if(this.zt>45){this.setz('lauern');this.alarm=.2}return}
  if(this.zu==='packen'){// festgebissen: ziehen, schuetteln, bis er loslaesst
   L.griff=1;this.vz=0;this.ziel=null;this.T.maul=.16;this.zy=zu;o.droh=0;if(!taugt||F!==S.J||d>w.reich+1.4||this.zt>HALTEN){this.loese();return}
   const J=S.J;J.lahm=Math.max(J.lahm||0,.85);const q=this.kante5(F),x=q[0]-J.p.x,z=q[1]-J.p.z,l=hyp(x,z)||1,zug=.95*dt;if(W().hw(J.p.x+x/l*.5,J.p.z+z/l*.5)>-.85){J.p.x+=x/l*zug;J.p.z+=z/l*zug}
   {const D=1.72*this.gr,k=1-Math.exp(-dt*6);p.x+=(J.p.x-Math.sin(this.yaw)*D-p.x)*k;p.z+=(J.p.z-Math.cos(this.yaw)*D-p.z)*k}
   if((this.beissT=(this.beissT??.55)-dt)<0){this.beissT=.75;J.schaden(w.biss*.26,'krokodil',this);J.schuettel=Math.max(J.schuettel||0,.5);if(S.blutAn!==false)S.P.blut(new V(J.p.x,J.p.y+.5,J.p.z),{x:-x/l,y:.4,z:-z/l},.3)}return}
  if(this.zu==='angriff'){// herausstossen
   o.droh=1;this.T.maul=this.zt<.25?this.zt*2:.62;if(!taugt||this.zt>2.3||hyp(p.x-O[0],p.z-O[1])>O[2]*1.6+11){this.hit=0;this.setz('weichen');this.kt=zf(4,7);return}
   Z.copy(F.p);this.vz=im?5.2:w.v[2];this.v=Math.max(this.v,im?4.4:2.4);this.tz=0;
   if(d<w.reich&&ab<.75&&!this.hit){this.hit=1;const vor=F.leben;S.ton?.spiel('treffer_holz',.9,p,.6);F.schaden(w.biss*.7,'krokodil',this);if(F===S.J&&F.leben<vor&&F.leben>0&&!(S.J.aus>0)){this.griffS=0;this.beissT=.7;this.setz('packen');C.tipp('griff15',C.t('v15.raub.griff'))}else{if(F!==S.J)this.stosse(F,3,1);this.setz('weichen');this.kt=zf(4,7)}this.hit=0}return}
  if(this.zu==='weichen'){const q=hinein5(O,p);if(im){Z.set(O[0],0,O[1]);this.tz=1.1;this.vz=w.schwimm[1];if(this.zt>this.kt)this.setz('lauern')}else{Z.set(q[0],0,q[1]);this.vz=w.v[1]*1.6;if(this.zt>14)this.setz('sonnen')}return}
  if(!im){
   // am Ufer in der Sonne, das Maul zum Kuehlen offen
   if(this.zu==='wandern'){Z.set(this.wo[0],0,this.wo[1]);this.vz=w.v[this.eil?1:0]*(this.eil?1.8:1);if(hyp(Z.x-p.x,Z.z-p.z)<.8||this.zt>90){this.anLand=0;this.setz('sonnen');this.zeitT=zf(70,220)}return}
   if(this.zu!=='sonnen')this.setz('sonnen');this.ruhe=1;this.vz=0;this.ziel=null;const heiss=S.Uhr.stunde>9&&S.Uhr.stunde<18;this.T.maul=heiss&&d>12?.5*T.MathUtils.smoothstep(Math.sin(this.zt*.11+this.schlau*6),-.1,.35):0;
   if(taugt&&d<3.4&&ab<1.1){ton('angriff');this.hit=0;this.setz('angriff');return}
   if(taugt&&d<9){o.droh=1;o.blick=this.blickzu(F.p,1);this.T.maul=.45;if(!this.ruf&&d<7){this.ruf=1;ton('droh')}}else this.ruf=0;
   if(this.alarm>.75||taugt&&d<6.5&&this.zt>.8||!heiss&&this.zeitT<0||this.zeitT<-60){this.wo=hinein5(O,p);this.eil=this.alarm>.5||d<12;this.setz('wandern')}return}
  // ---- im Wasser ----
  if(taugt&&F.schw&&d<34&&nah){// Schwimmer: von unten
   this.setzt('schleichen');Z.copy(F.p);this.tz=d>3.5?1.1:.1;this.vz=w.schwimm[d<9?2:1];if(d<w.reich&&ab<1){ton('angriff');F.schaden(w.biss*.8,'krokodil',this);this.stosse(F,2,0);this.setz('weichen');this.kt=zf(3,6)}return}
  const q=nah&&taugt&&this.alarm<1.7?this.kante5(F):null,eq=q?hyp(q[0]-F.p.x,q[1]-F.p.z):99;
  if(q&&eq<12&&(this.d!==undefined)){// dorthin, wo der andere am Ufer steht: erst treiben, dann abtauchen, dicht an der Kante warten
   const l=hyp(q[0]-p.x,q[1]-p.z);if(l>1.6){this.setzt('schleichen');Z.set(q[0],0,q[1]);this.tz=l>4&&d<26?.75:.05;this.vz=w.schwimm[l>7?1:0]*(l>7?1.25:1.1);return}
   this.setzt('ducken');this.vz=0;this.zy=zu;this.dreht=1;this.tz=.04;o.blick=this.blickzu(F.p,1);
   if(d<8.2&&ab<.6&&this.zt>1.1){if(!this.ruf){this.ruf=1;this.rufT=this.zt;ton('droh');W().ring(p.x,p.z,.9)}this.T.maul=.12;if(this.zt>this.rufT+.55){this.ruf=0;this.hit=0;ton('angriff');this.setz('angriff')}}else this.ruf=0;return}
  this.ruf=0;
  if(this.zu==='wandern'){Z.set(this.wo[0],0,this.wo[1]);this.vz=w.schwimm[this.anLand?1:0]*(this.anLand?.7:1);if(!this.anLand&&hyp(Z.x-p.x,Z.z-p.z)<2.2||this.zt>90){this.anLand=0;this.setz('lauern')}return}
  this.setzt('lauern');this.vz=0;this.ziel=null;if(nah){this.zy=zu;this.dreht=.4}
  if(this.zt>zf(14,40)){const st=S.Uhr.stunde,sonne=st>8&&st<16.5&&this.zeitT<0&&!nah;for(let i=0;i<6;i++){/* zum Sonnen ans naechste Ufer */const a=sonne?Math.atan2(p.x-O[0],p.z-O[1])+zf(-.5,.5)*(1+i):zf(0,6.28),u=sonne?ufer(O,a):null,t=ufer(O,a,1);if(!t||sonne&&!u)continue;this.eil=0;if(sonne){this.anLand=1;this.wo=[u[0]+(u[0]-O[0])/u[2]*1.4,u[1]+(u[1]-O[1])/u[2]*1.4]}else this.wo=[O[0]+(t[0]-O[0])*zf(.3,.9),O[1]+(t[1]-O[1])*zf(.3,.9)];this.setz('wandern');break}}}
 // Wasser und Land gehen hier fliessend ineinander ueber: es watet hinaus und wieder hinein
 bewege(dt){
  const w=this.w,p=this.p,im=this.im==='wasser',Z=this.ziel,meidet=im&&!this.anLand&&!/angriff|schleichen|packen/.test(this.zu);let vz=this.vz*(1-(this.lahm||0)*.5);
  if(this.festT>0){this.festT-=dt;vz=Math.min(vz,.3)}if(Z&&vz>.05)this.zy=Math.atan2(Z.x-p.x,Z.z-p.z);let zy=this.zy;
  if(im){const g=W().hw(p.x,p.z),mt=Math.max(0,-g-.62*this.gr);this.tief+=kl(Math.min(this.tz,mt)-this.tief,-dt*1.1,dt*1.1)}else this.tief=0;
  if(vz>.2)for(const b of this.herde.L){if(b===this||b.tot)continue;const x=p.x-b.p.x,z=p.z-b.p.z,l=hyp(x,z);if(l<2.6&&l>.01)zy+=kl(dw(zy,Math.atan2(x,z)),-.8,.8)*(1-l/2.6)}
  const dy=dw(this.yaw,zy),dr=w.dreh*(im?1:vz>1?.8:.5),q=vz>.05||this.dreht?kl(dy*2.6,-dr,dr)*(vz>.05?1:Math.min(1,+this.dreht)):0;this.dreh=(this.dreh||0)+(q-(this.dreh||0))*(1-Math.exp(-dt*4));this.yaw+=this.dreh*dt;
  vz*=1-.75*kl(Math.abs(dy)-.5,0,1);this.v+=kl(vz-this.v,-w.anlauf*dt,(this.zu==='angriff'?16:im?1.6:w.anlauf)*dt);if(this.v<1e-3){this.v=0;return}
  const x=p.x+Math.sin(this.yaw)*this.v*dt,z=p.z+Math.cos(this.yaw)*this.v*dt,h=W().hw(x,z);
  if(im&&meidet&&h>-.44&&h>W().hw(p.x,p.z)){/* nur dorthin nicht, wo es noch flacher wird; hinaus darf es immer */this.v=0;return}p.x=x;p.z=z;
  if(!im)landspur(this,dt);
  if(im){if(h>-.34){const S=C.S;if(this.v>2){S.P.spritzer(x,.1,z,2.2);S.ton?.spiel('platsch',1.1,p,.7)}this.heraus()}}else if(h<-.43)this.hinein()}
 setzt(z){if(this.zu!==z)this.setz(z)}}
// eine gewoehnliche Herde davon (Proben) bleibt einfach liegen
const lebend=h=>h.L.filter(w=>!w.tot&&!w.weg);
function setze5(o,n){const S=C.S,h=new Herde(S,'krokodil',0,o[0],o[1]);h.ort=new V(o[0],0,o[1]);S.herden.push(h);const tags=S.Uhr.stunde>8.5&&S.Uhr.stunde<17.5;
 for(let i=0;i<n;i++){const a=zf(0,6.28)+i*2.4;let u=tags&&Math.random()<.6?ufer(o,a):null;if(u&&hyp(u[0]-S.J.p.x,u[1]-S.J.p.z)<30)u=null;const t=ufer(o,a,1)||[o[0],o[1]];const x=u?u[0]+Math.sin(a)*1.3:o[0]+(t[0]-o[0])*.7,z=u?u[1]+Math.cos(a)*1.3:o[1]+(t[1]-o[1])*.7;S.tiere.push(new Krokodil(S,x,z,u?a+PI/2+zf(-.8,.8):zf(0,6.28),h,o,u?1:0))}return h}
export const krokodile={name:'krokodile',da5:()=>da,setze5,ufer,Krokodil,
 bereit(ctx){C=ctx},auf(){an=true;da=new Map;neu5=2},ab(){an=false;da=new Map},leere(){da=new Map;neu5=2},
 selten(){const S=C.S,J=C.J,L=wu();if(!an||!L||S.gast)return;
  const P=[J.p,...(S.gaeste||[]).map(g=>g.p)].filter(p=>!drinnen(p));
  for(const[k,e]of da){const tot=e.h.L.filter(w=>w.tot).length;if(tot!==e.tot){e.tot=tot;wild()[k]=[heute(),Math.max(0,e.n-tot)]}
   if(P.every(p=>hyp(e.o[0]-p.x,e.o[1]-p.z)>WEG)){for(const w of lebend(e.h))C.Lb.raus(w);C.Lb.ohne(e.h);da.delete(k)}
   else if(lebend(e.h).some(w=>(w.d??99)<34))C.tipp('krokodil15',C.t('v15.raub.krokodil'))}
  for(const p of P){if(da.size>=3)break;const o=L.oaseBei(p.x,p.z,DA[1]);if(!o||o[2]<12)continue;const k='k'+Math.round(o[0])+'_'+Math.round(o[1]);if(da.has(k)||hyp(o[0]-p.x,o[1]-p.z)<DA[0]&&!neu5/* wer an der Oase aufwacht, findet sie schon dort */||W().hw(o[0],o[1])>-1.2)continue;
   const r=hz(Math.round(o[0]),Math.round(o[1]),731);let n=r<.22?0:o[2]>23&&r>.6?2:1;const m=wild()[k];if(m)if(heute()-m[0]>=ERHOLT)delete wild()[k];else n=Math.min(n,m[1]);
   da.set(k,{o,n,tot:0,h:n?setze5(o,n):{L:[]}})}if(neu5)neu5--}};
