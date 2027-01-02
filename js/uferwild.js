// Biber und Otter (V15): leben an Fluessen und Seen im Weiten Land. An Land gehen sie wie alle Vierbeiner, im Wasser paddeln sie (paddeln.js).
// Bei Gefahr laufen sie ins Wasser und tauchen weg; der Biber schlaegt dabei mit dem Schwanz aufs Wasser und warnt so die anderen.
// Treffer, Lage im Wasser und der treibende Koerper kommen aus robben.js (Flosser), die Haltung ruft tier.js, darum gilt sie auch fuer Abbilder im Mehrspieler.
import {T} from './kern.js';import {Herde} from './ki.js';import {Flosser} from './robben.js';import {hz,GEGEND} from './land.js';import {drinnen} from './modus.js';
const PI=Math.PI,kl=T.MathUtils.clamp,hyp=Math.hypot,zf=(a,b)=>a+Math.random()*(b-a),dw=(a,b)=>{let d=(b-a)%(PI*2);if(d>PI)d-=PI*2;if(d<-PI)d+=PI*2;return d};
const V=T.Vector3,ZE=240,DA=[55,240],WEG=360,ERHOLT=4,HOECHST=8,EIN=-.21,AUS=-.15;// ab EIN schwimmt es, ab AUS steht es
let C=null,an=false,da=new Map,orte=new Map;
const W=()=>C.W,wild=()=>(C.v5().weit??={}).wild??={},heute=()=>C.S.Uhr.tag;
export class Uferwild extends Flosser{
 constructor(S,art,x,z,yaw,herde,ort){super(S,art,x,z,yaw,herde,{});this.ort=ort;this.gr=zf(.88,1.12);this.T.g.scale.setScalar(this.gr);this.zu='grasen';this.zt=0;this.dau=zf(4,14);this.landT=zf(30,110);this.badT=zf(40,120);this.tauchT=zf(6,16);if(W().hw(x,z)<EIN){this.im='wasser';this.setz('wandern')}}
 hinein(){this.im='wasser';this.tief=0;this.e=null;const S=C.S,p=this.p,k=this.v>1.6?.8:.3;S.P.spritzer(p.x,(W().pegelA??W().pegel??0)+.04,p.z,k*1.1);W().ring(p.x,p.z,.7);if((this.d??99)<70)S.ton?.spiel('platsch_klein',k,p,1.05);this.badT=zf(45,130);this.fzT=0;if(this.zu!=='flucht')this.setz('wandern')}
 heraus(){this.im='eis';this.tief=0;W().ring(this.p.x,this.p.z,.5);this.landT=zf(35,120);if(this.zu!=='flucht'){this.setz('wandern');this.wo=this.platz()}}
 treffer(zone,schaden,d,wer,info){const n=super.treffer(zone,schaden,d,wer,info);if(!this.tot){this.alarm=1.6;if(this.zu!=='flucht')this.setz('flucht')}return n}
 // ein Fleck am Ufer, hoechstens ein paar Schritte vom Wasser
 platz(){const o=this.ort;for(let i=0;i<8;i++){const a=o.a+PI+zf(-1.1,1.1),r=zf(.5,5),x=o.x+Math.sin(a)*r,z=o.z+Math.cos(a)*r,h=W().hw(x,z);if(h>.05&&h<2.2)return[x,z]}return[o.x,o.z]}
 klatsch(){const S=C.S,p=this.p,x=p.x-Math.sin(this.yaw)*.5,z=p.z-Math.cos(this.yaw)*.5;S.P.spritzer(x,(W().pegelA??W().pegel??0)+.05,z,1.7);W().ring(x,z,1.2);S.ton?.tier('biber','alarm',p);this.klT=.35}
 uferwild(dt,d){
  const o=this.o,F=this.F,w=this.w,p=this.p,O=this.ort,Z=this.ziel??=new V,im=this.im==='wasser',biber=this.art==='biber',ab=Math.atan2(p.x-F.p.x,p.z-F.p.z),auf=a=>{this.zr=a;Z.set(p.x+Math.sin(a)*12,0,p.z+Math.cos(a)*12)};
  this.tz=0;this.kopf5=0;this.klT=Math.max(0,(this.klT||0)-dt);this.T.klatsch=this.klT>0?Math.sin(this.klT/.35*PI):0;
  if(this.zu!=='flucht'&&(this.alarm>=.95||this.wund&&this.alarm>.4&&d<40)){this.setz('flucht');this.fzT=0;this.gewarnt=0;this.herde.alarm(this);if(!biber)this.S.ton?.tier(this.art,'alarm',p)}
  if(this.zu==='flucht'){
   if(!im){/* steht es schon am Ziel und ist noch nicht nass, geht es weiter hinaus */const l=hyp(O.w[0]-p.x,O.w[1]-p.z),k=l<1.6||this.zt>7?14:0;Z.set(O.w[0]+Math.sin(O.a)*k,0,O.w[1]+Math.cos(O.a)*k);this.vz=w.v[2];if(this.zt>14&&this.alarm<.3)this.setz('schauen');return}
   if(biber&&!this.gewarnt&&this.zt>.25){this.gewarnt=1;if(Math.random()<.8)this.klatsch()}
   if((this.fzT=(this.fzT||0)-dt)<0){this.fzT=zf(1.2,2.4);auf(ab+zf(-.7,.7))}else auf(this.zr??ab);
   this.vz=w.schwimm[2];this.tz=this.zt<(biber?9:7)||d<16&&this.zt<20?1.1:0;if(this.zt>20&&d>22&&this.alarm<.5||this.zt>50)this.setz('wandern');return}
  if(!im){
   this.landT-=dt;
   if(this.zu==='wandern'){const q=this.wo||(this.wo=this.landT<0?O.w:this.platz());Z.set(q[0],0,q[1]);this.vz=w.v[this.eil?1:0]*(biber?1:1.3);if(hyp(q[0]-p.x,q[1]-p.z)<.35||this.zt>16){this.wo=null;this.setz('grasen');this.dau=zf(5,16)}return}
   this.vz=0;
   if(this.zu==='schlafen'){this.ruhe=1;if(this.alarm>.35||this.zt>this.dau){this.setz('schauen');this.dau=zf(2.5,5)}return}
   if(this.zu==='schauen'){// Maennchen machen und lauschen
    this.kopf5=.55*Math.min(1,this.zt*2.5,Math.max(0,this.dau-this.zt)*3);if(this.alarm>.3)o.blick=this.blickzu(F.p,1);else this.umsehen(dt);if(this.zt>this.dau&&this.alarm<.45){this.setz('grasen');this.dau=zf(5,16)}return}
   if(this.zu!=='grasen')this.setz('grasen');
   // der Biber nagt an Zweigen, der Otter frisst seinen Fisch und putzt sich
   o.fressen=this.zt>.4?1:0;if((this.raT=(this.raT??zf(4,12))-dt)<0){this.raT=zf(9,22);if(d<30)this.S.ton?.tier(this.art,'ruhe',p)}
   if(this.alarm>.4){this.setz('schauen');this.dau=zf(3,6);return}
   if(this.zt>this.dau){if(this.landT<0){this.wo=[O.w[0],O.w[1]];this.setz('wandern')}else{const r=Math.random();if(r<.35){this.setz('schauen');this.dau=zf(2.5,5)}else if(r<.5&&!biber||r<.42&&this.S.Uhr.stunde>9&&this.S.Uhr.stunde<16){this.setz('schlafen');this.dau=zf(15,40)}else{this.wo=this.platz();this.setz('wandern')}}}return}
  // ---- im Wasser ----
  this.badT-=dt;this.tauchT-=dt;
  if(this.zu==='satt'){// zurueck ans Ufer
   Z.set(O.x-Math.sin(O.a)*1.5,0,O.z-Math.cos(O.a)*1.5);this.vz=w.schwimm[1]*.8;if(this.zt>45){this.badT=zf(30,70);this.setz('wandern')}return}
  if(this.zu==='schauen'){this.vz=0;this.ziel=null;o.blick=this.alarm>.25?this.blickzu(F.p,1):null;if(!o.blick)this.umsehen(dt);if(this.zt>this.dau){this.setz('wandern');this.fzT=0}return}
  if(this.zu!=='wandern')this.setz('wandern');
  if(this.tauchT<0){this.tz=biber?.6:.9;if(this.tauchT<-(biber?5:7)){this.tauchT=biber?zf(18,45):zf(7,18);if(!biber&&Math.random()<.4){this.setz('schauen');this.dau=zf(2,4)}}}
  if(this.badT<0&&this.alarm<.2&&d>14&&this.tauchT>0){this.setz('satt');return}
  this.vz=w.schwimm[this.alarm>.4?2:this.tz>0?1:0];
  if((this.fzT=(this.fzT||0)-dt)<0){this.fzT=zf(3,8);const e=hyp(p.x-O.w[0],p.z-O.w[1]);auf(this.alarm>.4?ab+zf(-.5,.5):e>28?Math.atan2(O.w[0]-p.x,O.w[1]-p.z)+zf(-.4,.4):(this.zr??this.yaw)+zf(-1.2,1.2))}else auf(this.zr??this.yaw)}
 bewege(dt){
  const w=this.w,p=this.p,im=this.im==='wasser',Z=this.ziel,L=W();let vz=this.vz*(1-(this.lahm||0)*.5);
  if(this.festT>0){this.festT-=dt;vz=Math.min(vz,.2)}if(Z&&vz>.05)this.zy=Math.atan2(Z.x-p.x,Z.z-p.z);let zy=this.zy;
  if(im){const mt=Math.max(0,-L.hw(p.x,p.z)-.62*this.T.A.gr-.1);this.tief+=kl(Math.min(this.tz,mt)-this.tief,-dt*.9,dt*1.1);
   if(vz>.1&&this.zu!=='satt'){// im Wasser bleiben: Richtungen reihum pruefen
    const vor=.9+this.v*.6,frei=a=>L.hw(p.x+Math.sin(a)*vor,p.z+Math.cos(a)*vor)<-.45;if(!frei(zy)){let b=null;for(const q of[.5,1,1.5,2.1,2.8]){for(const s of this.seite>0?[1,-1]:[-1,1])if(frei(zy+q*s)){b=zy+q*s;break}if(b!==null)break}if(b!==null)this.zr=zy=b}}}
  else this.tief=0;
  if(vz>.1)for(const b of this.herde.L){if(b===this||b.tot)continue;const x=p.x-b.p.x,z=p.z-b.p.z,l=hyp(x,z);if(l<1&&l>.01)zy+=kl(dw(zy,Math.atan2(x,z)),-.8,.8)*(1-l)}
  const dy=dw(this.yaw,zy),dr=w.dreh*(im?.9:1),q=vz>.05?kl(dy*3,-dr,dr):0;this.dreh=(this.dreh||0)+(q-(this.dreh||0))*(1-Math.exp(-dt*6));this.yaw+=this.dreh*dt;
  vz*=1-.7*kl(Math.abs(dy)-.5,0,1);const be=im?2.2:w.anlauf;this.v+=kl(vz-this.v,-be*dt,be*dt);if(this.v<1e-3){this.v=0;return}
  let x=p.x+Math.sin(this.yaw)*this.v*dt,z=p.z+Math.cos(this.yaw)*this.v*dt;
  if(!im)L.stamm?.(x,z,1.5,(a,b,r)=>{const ex=x-a,ez=z-b,l=hyp(ex,ez),R=r+.09;if(l<R&&l>.01){x=a+ex/l*R;z=b+ez/l*R}});
  const h=L.hw(x,z);if(im&&this.zu!=='satt'&&this.zu!=='flucht'&&h>-.3){this.v*=.6;if(h>AUS)return}
  p.x=x;p.z=z;
  if(im){if(h>AUS){if(this.zu==='flucht'&&h>.05){this.zr=this.yaw+PI*.8}this.heraus()}return}
  if(h<EIN){this.hinein();return}
  if((this.spur+=this.v*dt)>.16){this.spur=0;this.li=!this.li;const s=(this.li?1:-1)*.05;if((this.d??99)<120)C.S.Sp.neu(w.spur,x+Math.cos(this.yaw)*s,z-Math.sin(this.yaw)*s,this.yaw,w.spurG[0],this)}}}
// ---------- wo sie leben: in jeder Zelle hoechstens ein Bau, am Ufer gesucht ----------
function ortIn(i,j){const k=i+','+j;if(orte.has(k))return orte.get(k);let o=null;const L=W();
 if(hz(i,j,741)<.62){for(let n=0;n<70&&!o;n++){const x=(i+hz(i,j,750+n))*ZE,z=(j+hz(i,j,850+n))*ZE;if(L.hw(x,z)>-.55||hyp(x-L.lager[0],z-L.lager[1])<150)continue;const g=GEGEND[L.gegend(x,z).g];if(g==='eiskueste'||g==='wueste'||g==='regenwald'||L.meer?.(x,z)>-40)break;
   for(let q=0;q<8&&!o;q++){const a=q*PI/4+hz(i,j,760),s=Math.sin(a),c=Math.cos(a);for(let r=1;r<18;r++){const h=L.hw(x+s*r,z+c*r);if(h>.10){if(h<.9&&L.hw(x+s*(r+2.5),z+c*(r+2.5))<2)o={k:'u'+k,x:x+s*(r+.4),z:z+c*(r+.4),a:Math.atan2(-s,-c),w:[x+s*(r-3),z+c*(r-3)]};break}}}}}
 if(o){if(W().hw(...o.w)>-.35)o.w=[o.x+Math.sin(o.a)*4.5,o.z+Math.cos(o.a)*4.5];o.art=hz(i,j,742)<.52?'biber':'otter';o.n=1+Math.floor(hz(i,j,743)*2.99)}
 orte.set(k,o);return o}
const lebend=h=>h.L.filter(w=>!w.tot&&!w.weg);
export function setze(o,n=o.n){const S=C.S,h=new Herde(S,o.art,0,o.x,o.z);h.ort=new V(o.x,0,o.z);S.herden.push(h);
 for(let i=0;i<n;i++){const b=Math.random()<.45,q=b?[o.w[0]+zf(-1.5,1.5),o.w[1]+zf(-1.5,1.5)]:[o.x-Math.sin(o.a)*zf(0,2.5)+zf(-1.5,1.5),o.z-Math.cos(o.a)*zf(0,2.5)+zf(-1.5,1.5)];S.tiere.push(new Uferwild(S,o.art,q[0],q[1],zf(0,6.28),h,o))}return h}
// Uferstelle fuer eine Legende: eine der bekannten Stellen im Abstand von..bis um x,z, zufaellig; naechste=1: die, die am naechsten liegt
export function stelleBei(x,z,von,bis,naechste){const L=[],R=Math.ceil(bis/ZE),ci=Math.floor(x/ZE),cj=Math.floor(z/ZE);for(let j=cj-R;j<=cj+R;j++)for(let i=ci-R;i<=ci+R;i++){const o=ortIn(i,j);if(!o)continue;const d=hyp(o.x-x,o.z-z);if(d>=von&&d<=bis)L.push([d,o])}
 if(!L.length)return null;return naechste?L.reduce((a,b)=>b[0]<a[0]?b:a)[1]:L[Math.floor(Math.random()*L.length)][1]}
export const uferwild={name:'uferwild',da5:()=>da,ortIn,setze,
 bereit(ctx){C=ctx},auf(){an=true;da=new Map;orte=new Map},ab(){an=false;da=new Map},leere(){da=new Map;orte=new Map},
 selten(){const S=C.S,J=C.J;if(!an||S.gast||!W().weit)return;
  const P=[J.p,...(S.gaeste||[]).map(g=>g.p)].filter(p=>!drinnen(p));if(!P.length)return;
  for(const[k,e]of da){const tot=e.h.L.filter(w=>w.tot).length;if(tot!==e.tot){e.tot=tot;wild()[k]=[heute(),Math.max(0,e.n-tot)]}
   if(P.every(p=>hyp(e.o.x-p.x,e.o.z-p.z)>WEG)){for(const w of lebend(e.h))C.Lb.raus(w);C.Lb.ohne(e.h);da.delete(k)}}
  if([...da.values()].reduce((s,e)=>s+lebend(e.h).length,0)>=HOECHST*Math.min(2,P.length))return;
  let neu=0;for(const p of P){const ci=Math.floor(p.x/ZE),cj=Math.floor(p.z/ZE);for(let j=cj-1;j<=cj+1;j++)for(let i=ci-1;i<=ci+1;i++){
   if(!orte.has(i+','+j)&&neu++>0)continue;const o=ortIn(i,j);if(!o||da.has(o.k))continue;const d=hyp(o.x-p.x,o.z-p.z);if(d>DA[1]||P.some(q=>hyp(o.x-q.x,o.z-q.z)<DA[0]))continue;
   let n=o.n;const m=wild()[o.k];if(m)if(heute()-m[0]>=ERHOLT)delete wild()[o.k];else n=Math.min(n,m[1]);da.set(o.k,{o,n,tot:0,h:n?setze(o,n):{L:[]}});return}}}};
