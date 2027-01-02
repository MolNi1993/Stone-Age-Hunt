// Robben und Walrosse der Eisküste (V14). Sie liegen am Rand des Festeises und auf Schollen, schlafen in kurzen Stuecken, sehen sich um,
// rutschen bei Gefahr ins Wasser, tauchen und muessen zum Atmen wieder hoch. Walrosse drohen, stossen mit den Zaehnen und rammen Boote.
//
// Flosser ist ein Wesen mit eigenem schritt(): Land, Eis, Schollen und Wasser statt nur Boden. Treffer, Blut, Sinne und Tod kommen aus ki.js.
// Beim gemeinsamen Spiel rechnet der Gastgeber; ein Gast zeigt Abbilder (mittiere.js), die ihre Lage ueber S.flosser bekommen:
//  o.ruessel 1 im Wasser, w.auf Tauchtiefe/6 im Wasser oder Kopf hoch an Land, w.ruhe schlaeft.
import {T,U} from './kern.js';import {Wesen,Herde} from './ki.js';import {WERTE} from './arten.js';import {KUESTE} from './kueste.js';import {hz} from './land.js';import {drinnen} from './modus.js';import {lage5} from './flosser.js';
const V=T.Vector3,PI=Math.PI,kl=T.MathUtils.clamp,hyp=Math.hypot,zf=(a,b)=>a+Math.random()*(b-a),ss=T.MathUtils.smoothstep,dw=(a,b)=>{let d=(b-a)%(PI*2);if(d>PI)d-=PI*2;if(d<-PI)d+=PI*2;return d};
const ZX=236,DA=[150,400],WEG=540,ERHOLT=4,TIEF=6,HOECHST=16;
let C=null,an=false,da=new Map,bau=[],reihe=0,uhrT=0;
const Q=()=>C.W.pegelA??C.W.pegel??0,Sch=()=>C.W.schollen,w5=()=>C.v5().weit??={},heute=()=>C.S.Uhr.tag;
const nass=(x,z)=>C.W.hw(x,z)<-.42;
// liegt hier Schnee? An der Kueste nach dem Land, sonst nach dem Wetter; ohne eindrueckbare Spuren (eindruck.js, erst ab hoch) auch
const imSchnee=(x,z)=>{const k=C.W.kueste?.(x,z);return k?k.hoch>.5&&k.eis<.4:U.uSchnee.value>.3||!!C.S.Ei?.weich(x,z)};
const istBoot=F=>!!F.reitet?.boot,imWasser=F=>istBoot(F)||!!F.schw;
// Hoehe, auf der ein Bauch an einem Ort liegt: Scholle, Eis, Land oder halb im Wasser
function flaeche(w,x,z){const e=w.e;if(e){const u=x-e.x,v=z-e.z;return Math.max(e.y+w.eo+e.nx*u+e.nz*v,-9)}const W=C.W,h=W.hoehe(x,z);return h>Q()-.4?h:Q()-.45*w.T.A.gr}
// ---------- Lage im Raum: Hoehe, Neigung, Rollen. Fuer das eigene Tier und fuer Abbilder ----------
function lage(w,dt){
 const T_=w.T,F=lage5(T_),gr=T_.A.gr*w.gr,p=w.p,g=T_.g,W=C.W,s=Math.sin(w.yaw),c=Math.cos(w.yaw),k=(r,a=dt)=>a?1-Math.exp(-a*r):1;
 F.nass=w.im==='wasser'?1:0;F.tauch=F.nass?kl((w.tief||0)/(.6*gr),0,1):0;F.hoch=w.kopf5||0;F.hieb=w.zu==='schlag'?kl(w.zt/.95,0,1):0;
 if(w.im==='wasser'){
  const y0=w.py??p.y,o=Q()+W.welle(p.x,p.z)*.8-(w.w.echse?.385:w.w.paddel||.47)*gr-w.tief,sp=w.spaeh=(w.spaeh||0)+((w.zu==='schauen'&&w.tief<.7?1:0)-(w.spaeh||0))*k(2.2);
  p.y+=(o-sp*gr*(w.w.schwer?.20:.36)-p.y)*k(5);const vy=dt?(p.y-y0)/dt:0;w.py=p.y;
  const nick=-sp*(w.w.schwer?.42:.92)-kl(Math.atan2(vy,Math.max(.8,w.v)),-.7,.7)*(1-sp)*.8;w.np=(w.np||0)+(nick-(w.np||0))*k(4);w.nr=(w.nr||0)+(kl(-(w.dreh||0)*.28,-.6,.6)-(w.nr||0))*k(4)}
 else if(w.w.paddel){// Biber und Otter stehen auf vier Beinen: Neigung wie bei allen Tieren (ki.js), den Rest gleichen die Beine aus
  const n=W.normale(p.x,p.z,w._n??=new V),v=-(n.x*s+n.z*c),q=-(n.x*c-n.z*s);p.y+=(Math.max(W.hoehe(p.x,p.z),Q()-.5*gr)-p.y)*k(12);w.py=p.y;w.spaeh=0;w.np=(w.np||0)+(-Math.atan(v/n.y)*.75-(w.np||0))*k(6);w.nr=(w.nr||0)+(Math.atan(q/n.y)*.35-(w.nr||0))*k(6)}
 else{
  const f=gr*.52,h=gr*.78,a=flaeche(w,p.x+s*f,p.z+c*f),b=flaeche(w,p.x-s*h,p.z-c*h),m=flaeche(w,p.x,p.z),n=gr*.3,l=flaeche(w,p.x+c*n,p.z-s*n),r=flaeche(w,p.x-c*n,p.z+s*n);
  const y=Math.max((a*h+b*f)/(f+h),m-.10*gr)-.012*gr;p.y+=(y-p.y)*k(w.spr>0?5:14);w.py=p.y;w.spaeh=0;
  w.np=(w.np||0)+(-kl(Math.atan2(a-b,f+h),-.8,.8)-(w.np||0))*k(7);w.nr=(w.nr||0)+(kl(Math.atan2(l-r,2*n),-.5,.5)-(w.nr||0))*k(7)}
 g.rotation.set(w.np,w.yaw,w.nr,'YXZ')}
// Abbild beim Gast: die Umgebung aus den Paketen lesen
// Spuren an Land (V17), auch fuer die Abbilder beim Gast. Krokodil: abwechselnd die Fuesse, dazwischen der Schwanz, der hinter ihm schleift.
// Robbe und Walross: eine Rinne im Schnee, wo sie auf dem Bauch rutschen; auf blankem Eis bleibt nichts
export function landspur(t,dt){const w=t.w,p=t.p,g=t.gr,sx=Math.sin(t.yaw),sz=Math.cos(t.yaw),Sp=C.S.Sp;if(w.paddel||(t.d??99)>160||!(t.v>.03))return;t.rinne=(t.rinne||0)+t.v*dt;
 if(w.echse){if(t.rinne>.34*g){t.rinne=0;t.li=!t.li;const q=(t.li?1:-1)*.42*g;Sp.neu(w.spur,p.x+sz*q,p.z-sx*q,t.yaw,w.spurG[0]*1.5*g,t);Sp.neu(10,p.x-sx*1.5*g,p.z-sz*1.5*g,t.yaw,.34*g,t)}}
 else if(t.rinne>(w.schwer?1.5:.9)){t.rinne=0;if(imSchnee(p.x,p.z))Sp.neu(10,p.x-sx*.5,p.z-sz*.5,t.yaw,w.schwer?1.7:1,t)}}
function abbild(w,dt){
 const o=w.o,im=o.ruessel>.5?'wasser':'eis';if(w.im&&w.im!==im)platsch(w,im==='wasser'?1:.5);w.im=im;o.ruessel=0;
 if(im==='wasser'){w.e=null;w.tief=(w.tief||0)+((w.auf||0)*TIEF-(w.tief||0))*(1-Math.exp(-dt*4));w.kopf5=0}
 else{w.kopf5=w.auf||0;w.tief=0;if((w.eT=(w.eT||0)-dt)<0){w.eT=.4;binde(w)}}
 w.auf=0;w.T.auf=w.w.paddel&&im==='eis'?w.kopf5:0;lage(w,dt);if(im==='eis'&&!w.e&&!w.tot)landspur(w,dt)}
// auf welcher Scholle liegt es?
function binde(w,q=Sch()?.auf(w.p.x,w.p.z,.05)){if(!q){w.e=null;return}const e=q.e,u=w.p.x-e.x,v=w.p.z-e.z;if(w.e!==e){w.e=e;w.eo=q.y-(e.y+e.nx*u+e.nz*v)}merke(w)}
const merke=w=>{const e=w.e,u=w.p.x-e.x,v=w.p.z-e.z,s=Math.sin(e.a),c=Math.cos(e.a);w.lx=u*c-v*s;w.lz=u*s+v*c;w.ea=e.a};
function fahre(w){const e=w.e,s=Math.sin(e.a),c=Math.cos(e.a),x=e.x+w.lx*c+w.lz*s,z=e.z-w.lx*s+w.lz*c;if(Math.abs(x-w.p.x)+Math.abs(z-w.p.z)<4){w.p.x=x;w.p.z=z;w.yaw+=e.a-w.ea}w.ea=e.a}
function platsch(w,k=1){const S=C.S,p=w.p,g=w.T.A.gr*w.gr;S.P.spritzer(p.x,Q()+.05,p.z,k*Math.min(2.6,.6+g*1.1));C.W.ring(p.x,p.z,.9+g*.9);if((w.d??99)<160)S.ton?.spiel(g>.9?'platsch':'platsch_klein',k*(g>.9?1.1:.9),p,g>.9?.7:.9)}
// ---------- toter Koerper: gleitet auf dem Eis aus, treibt im Wasser. Gleiche Griffe wie Sturz (sturz.js) ----------
class Treib{
 constructor(w,v){const p=w.p;this.w=w;this.gr=w.T.A.gr*w.gr;this.L=[{x:p.x,y:p.y,z:p.z,ox:p.x,oy:p.y,oz:p.z,vx:v.x*.7,vy:0,vz:v.z*.7,m:1,r:.2*this.gr,leib:1}];this.zeit=0;this.still=0;this.ruht=0;this.schlag=0;this.nass=0;this.grube=null;this.mitte=new V().copy(p);this.rolle=0;this.s=w.seite;w.pl=w.im==='wasser'?1:0;w.tief??=0;if(!w.im){w.im=C.W.hw(p.x,p.z)<-.42&&!Sch()?.auf(p.x,p.z,.1)?'wasser':'eis'}if(w.im==='eis'&&!w.e)binde(w)}
 energie(){return 0}
 stosse(p,d,k){const q=this.L[0];q.vx+=d.x*k*.35;q.vz+=d.z*k*.35;this.ruht=0;this.still=0}
 schritt(dt){
  const w=this.w,q=this.L[0],p=w.p,W=C.W,T_=w.T,F=lage5(T_),c=.33*this.gr;this.zeit+=dt;this.schlag=0;F.schlaff=1;F.griff=0;w.kopf5=0;w.v=0;T_.v=0;
  if(w.py!==undefined)p.y=w.py;w.spr=Math.max(0,(w.spr||0)-dt);if(w.e){fahre(w);q.x+=p.x-(this.px??p.x);q.z+=p.z-(this.pz??p.z)}
  q.x+=q.vx*dt;q.z+=q.vz*dt;const im=w.im==='wasser',br=Math.exp(-dt*(im?.55:w.w.schwer?2.6:1.7));q.vx*=br;q.vz*=br;
  if(im&&!nass(q.x,q.z)&&hyp(q.vx,q.vz)>.05){// an der Kante: wer zieht, zieht es hinauf
   if(w.leine){w.im='eis';w.tief=0;w.spr=.8;p.x=q.x;p.z=q.z;binde(w)}else{q.x=p.x;q.z=p.z;q.vx*=-.2;q.vz*=-.2}}
  else if(im&&w.leine){const e=Sch()?.auf(q.x,q.z,-.2);if(e&&e.e===Sch().steht()){w.im='eis';w.tief=0;w.spr=.8;p.x=q.x;p.z=q.z;binde(w,e)}}
  p.x=q.x;p.z=q.z;
  if(!im){const e=Sch()?.auf(p.x,p.z,.02);if(e)binde(w,e);else{w.e=null;if(nass(p.x,p.z)){w.im='wasser';platsch(w,.7)}}}
  if(w.e)merke(w);this.px=p.x;this.pz=p.z;w.tief=Math.max(0,(w.tief||0)-dt*.8);
  // im Wasser dreht es sich langsam auf die Seite, auf dem Eis sackt es nur zusammen
  const zi=w.im==='wasser'?this.s*(1.75+.15*Math.sin(this.zeit*.7)):this.s*(w.w.schwer?.10:.32);this.rolle+=(zi-this.rolle)*(1-Math.exp(-dt*(im?.7:2.4)));
  w.zu='tot';lage(w,dt);const g=T_.g;g.rotation.z+=this.rolle;/* um die Mitte des Leibs rollen, nicht um den Bauch */w.py=p.y;p.y+=c*(1-Math.cos(this.rolle));q.y=p.y;
  this.mitte.set(p.x,p.y+c,p.z);this.nass=w.im==='wasser'?1:0;T_.animiere(dt,W,{});
  this.still=hyp(q.vx,q.vz)<.03?this.still+dt:0;if(!im&&!w.e&&this.still>2.5&&this.zeit>3)this.ruht=1}}
export class Flosser extends Wesen{
 constructor(S,art,x,z,yaw,herde,{e=null,loch=null}={}){
  super(S,art,x,z,yaw,herde);const w=this.w;if(w.schwer){this.gr=zf(.80,1.06);this.T.g.scale.setScalar(this.gr)}
  this.im='eis';this.e=null;this.tief=this.tz=0;this.luft=zf(12,26);this.ruhT=zf(100,360);this.loch=loch;this.zu='schlafen';this.zt=zf(0,14);this.dau=zf(14,36);this.stossN=0;this.kopf5=0;
  if(e)binde(this,Sch().auf(x,z,.05)||undefined);this.heim={e:this.e,x,z,lx:this.lx,lz:this.lz};lage(this,0);const F=lage5(this.T);F.wa=0}
 // hinaus aufs Wasser: vom Festeis zum gemerkten Loch, von der Scholle auf der Seite, die vom Jaeger abgewandt ist
 zumWasser(){const p=this.p,z=this.ziel??=new V;if(this.e){const e=this.e,F=this.F;if(!this.kante||this.zt<.05){let a=Math.atan2(p.x-e.x,p.z-e.z);const j=Math.atan2(p.x-F.p.x,p.z-F.p.z);if((this.d??99)<60)a+=kl(dw(a,j),-1.3,1.3);this.kante=[Math.sin(a),Math.cos(a)]}return z.set(e.x+this.kante[0]*(e.r+4),0,e.z+this.kante[1]*(e.r+4))}
  const l=this.loch??=[p.x,p.z+6];/* das Eis reicht weiter hinaus als gedacht */if(!nass(l[0],l[1])&&hyp(l[0]-p.x,l[1]-p.z)<2.4)l[1]+=3.5;return z.set(l[0],0,l[1])}
 hinein(){this.im='wasser';this.e=null;this.kante=null;this.tief=0;this.v=Math.max(this.v,this.zu==='flucht'?2.6:1);this.luft=zf(18,34);this.badT=zf(45,120);platsch(this);if(this.zu!=='flucht')this.setz('wandern');else this.zt=0}
 heraus(q){this.im='eis';this.tief=0;this.spr=.95;this.v=2;this.e=null;if(q){const e=q.e;this.e=e;this.eo=q.y-(e.y+e.nx*(q.x-e.x)+e.nz*(q.z-e.z));merke(this)}platsch(this,.55);this.zu='wandern';this.zt=0;this.heimweg5=1;this.ruhT=zf(100,360)}
 treffer(zone,schaden,d,wer,info){
  // die Harpune haelt fest, statt zu toeten: ihr Kopf ist klein und bleibt stecken
  if(info?.typ==='speer'&&!this.leine&&(info.harpune??(wer===C.J&&C.W.harpune?.an())))schaden=Math.min(schaden*.42,this.max*(zone==='Kopf'?.24:/Herz|Hals/.test(zone)?.22:.5));
  if(this.im==='wasser'&&this.tief>.5)schaden*=.7;
  const n=super.treffer(zone,schaden,d,wer,info);this.ruhT=0;if(!this.tot&&/schlafen|wachsam/.test(this.zu))this.setz('flucht');return n}
 // ---------- Verhalten ----------
 umsehen(dt){const o=this.o;if((this.scT=(this.scT||0)-dt)<0){this.scT=zf(1.1,2.6);this.scA=zf(-1.2,1.2)}const a=this.yaw+(this.scA||0);o.blick=(this._u??=new V).set(Math.sin(a),.05,Math.cos(a))}
 // auf dem Eis zurueck zum Platz oder ins Wasser
 gang(dt){const p=this.p,h=this.heim;this.kopf5=.55;
  if(this.heimweg5){let x=h.x,z=h.z;if(h.e&&this.e===h.e){const e=h.e,s=Math.sin(e.a),c=Math.cos(e.a);x=e.x+h.lx*c+h.lz*s;z=e.z-h.lx*s+h.lz*c}else if(this.e){x=this.e.x;z=this.e.z}
   (this.ziel??=new V).set(x,0,z);this.vz=this.w.v[1];if(hyp(x-p.x,z-p.z)<.7||this.zt>14){this.heimweg5=0;this.vz=0;this.ziel=null;this.setz('wachsam');this.dau=zf(4,8)}}
  else{this.zumWasser();this.vz=this.w.v[0]*1.3}}
 robbe(dt,d){
  if(this.im==='wasser')return this.schwimme(dt,d);
  const o=this.o,F=this.F;this.ruhT-=dt;this.tz=0;
  if(this.zu!=='flucht'&&(this.alarm>=.95||this.leine)){this.setz('flucht');this.heimweg5=0;this.S.ton?.tier(this.art,'alarm',this.p);this.herde.alarm(this)}
  if(this.zu==='flucht'){this.zumWasser();this.vz=this.w.v[2];this.kopf5=.35;return}
  if(this.zu==='wandern')return this.gang(dt);
  if(this.zu==='schlafen'){this.ruhe=1;if(this.alarm>.40||this.zt>this.dau){this.setz('wachsam');this.dau=zf(3.8,8)}return}
  if(this.zu!=='wachsam')this.setz('wachsam');
  this.kopf5=1;if(this.alarm>.40)o.blick=this.blickzu(F.p,1);else this.umsehen(dt);
  if(this.alarm<.34&&this.zt>this.dau){if(this.ruhT<0)this.setz('wandern');else{this.setz('schlafen');this.dau=zf(13,34)}}}
 klappmuetze(dt,d){this.walross(dt,d)}
 walross(dt,d){
  if(this.im==='wasser')return this.schwimme(dt,d);
  const o=this.o,F=this.F,w=this.w,nahe=!imWasser(F)&&F.leben>0;this.ruhT-=dt;this.tz=0;const zuF=Math.atan2(F.p.x-this.p.x,F.p.z-this.p.z),ab=Math.abs(dw(this.yaw,zuF));
  if(this.zu==='flucht'){this.zumWasser();this.vz=w.v[2]*.9;this.kopf5=.5;return}
  if(this.zu==='schlag'){this.kopf5=1;o.droh=1;this.zy=zuF;if(this.zt>.50&&!this.hit){this.hit=1;if(d<w.reich+.45&&ab<.95&&nahe){F.schaden(w.biss,this.art,this);this.stosse(F,w.stoss.k,w.stoss.y);this.S.ton?.spiel('treffer_fleisch0',.9,F.p)}else this.S.ton?.spiel('treffer_boden',.8,this.p,.7)}if(this.zt>1.15){this.hit=0;this.setz(d<9&&nahe?'angriff':'drohen')}return}
  if(this.zu==='angriff'){o.droh=.6;this.kopf5=.8;o.blick=this.blickzu(F.p,.6);(this.ziel??=new V).copy(F.p);this.vz=w.v[2];
   if(!nahe||d>20||this.zt>10){this.setz('drohen');return}if(d<w.reich&&ab<.6){this.setz('schlag');this.hit=0;this.S.ton?.tier(this.art,'angriff',this.p)}return}
  if(this.zu==='drohen'){this.kopf5=1;o.droh=1;o.blick=this.blickzu(F.p,1);this.ziel=null;this.zy=zuF;this.dreht=1;this.T.maul=ss(this.zt,.2,.6)*(1-ss(this.zt,1.7,2.3))*.9;
   if(this.zt>.25&&!this.ruf){this.ruf=1;this.S.ton?.tier(this.art,'droh',this.p)}
   if(this.zt>1.1&&nahe&&d<(this.wund?13:w.droh.weit)&&(this.wund||Math.random()<dt*1.4)){this.ruf=0;this.setz('angriff')}
   else if(this.zt>w.droh.t){this.ruf=0;if(this.alarm<.5)this.setz('wachsam');else if(this.leine||this.wund||Math.random()<(d<34?.55:.25)){this.setz('flucht')}else this.zt=.0}return}
  if(this.alarm>=.95||this.leine){const erst=this.herde.L.find(x=>!x.tot&&x.im==='eis')===this;if(this.leine&&!nahe||!erst&&d>12&&Math.random()<.5){this.setz('flucht')}else this.setz('drohen');this.heimweg5=0;this.herde.alarm(this);return}
  if(this.zu==='wandern')return this.gang(dt);
  if(this.zu==='schlafen'){this.ruhe=1;if(this.alarm>.36||this.zt>this.dau){this.setz('wachsam');this.dau=zf(5,11);if(Math.random()<.4&&(this.d??99)<90)this.S.ton?.tier(this.art,'ruhe',this.p)}return}
  if(this.zu!=='wachsam')this.setz('wachsam');
  this.kopf5=1;if(this.alarm>.36)o.blick=this.blickzu(F.p,1);else this.umsehen(dt);
  if(this.alarm<.30&&this.zt>this.dau){if(this.ruhT<0)this.setz('wandern');else{this.setz('schlafen');this.dau=zf(22,60)}}}
 // Im Wasser: fliehen, ziehen, atmen, zurueck aufs Eis. Walrosse greifen Boote und Schwimmer an, wenn man sie reizt
 schwimme(dt,d){
  const o=this.o,F=this.F,w=this.w,p=this.p,Z=this.ziel??=new V,auf=a=>{this.zr=a;Z.set(p.x+Math.sin(a)*24,0,p.z+Math.cos(a)*24)},ab=Math.atan2(p.x-F.p.x,p.z-F.p.z),wild=w.schwer&&imWasser(F)&&F.leben>0;
  this.luft-=dt*(this.zu==='flucht'?1.3:1);this.badT-=dt;this.kopf5=0;
  if(this.leine||this.wund&&this.alarm>.3)this.alarm=Math.max(this.alarm,1);
  if(!/flucht|angriff|weichen/.test(this.zu)&&(this.alarm>=.95&&d<70||this.leine)){this.setz('flucht');this.fzT=0}
  if(wild&&this.zu==='flucht'&&this.stossN<3&&d<38&&(this.wund||this.leine||d<9)&&this.zt>(this.stossN?1:1.8)){this.setz('angriff')}
  if(this.zu==='angriff'){
   if(!wild||d>52||this.zt>13||this.mued5>.8){this.setz('flucht');this.stossN=3;return}
   Z.copy(F.p);this.vz=w.schwimm[2];this.tz=d>9?1.4:.25;if(this.luft<4)this.luft=4;
   if(d<1.1+this.T.A.gr*this.gr*.95&&this.v>1){this.ramme(F);this.stossN++;this.setz('weichen');auf(this.yaw+zf(-.7,.7))}return}
  if(this.zu==='weichen'){this.tz=1.8;this.vz=w.schwimm[1]*1.2;Z.set(p.x+Math.sin(this.zr)*20,0,p.z+Math.cos(this.zr)*20);if(this.zt>5.5){this.setz(this.stossN<3&&wild?'angriff':'flucht')}return}
  if(this.zu==='schauen'){// Kopf aus dem Wasser
   this.vz=0;this.ziel=null;this.tz=0;if(this.tief<.3&&!this.schnauf){this.schnauf=1;this.luft=zf(17,32);if(d<70){this.S.ton?.spiel('robbe_atem',.6,p,w.schwer?.7:1);C.W.ring(p.x,p.z,.5)}}
   if(this.alarm>.3||d<60)o.blick=this.blickzu(F.p,1);else this.umsehen(dt);
   if(this.zt>this.dau||this.alarm>=.95&&this.zt>1.3){this.schnauf=0;this.setz(this.alarm>=.95?'flucht':'wandern');this.fzT=0}return}
  if(this.luft<0&&!(this.leine&&this.tief<.5)&&!Sch()?.auf(p.x,p.z,.5)){this.setz('schauen');this.dau=this.leine?1.4:zf(3.4,6.5);return}
  if(this.leine&&this.luft<0)this.luft=6;
  if(this.zu==='flucht'){this.tz=this.leine?.9:2.4;this.vz=w.schwimm[2];if((this.fzT=(this.fzT||0)-dt)<0){this.fzT=zf(1.3,2.6);const see=0;/* vom Ufer weg ist +z */auf(ab+kl(dw(ab,see),-.7,.7)*(d>12?1:.3)+zf(-.5,.5))}else auf(this.zr??ab);
   if(!this.leine&&this.zt>(this.wund?16:8)&&d>24){this.setz('wandern');this.fzT=0;this.stossN=Math.min(this.stossN,2)}return}
  // heim aufs Eis
  if(this.zu==='satt'){const h=this.heim;let x,z,q=null;if(h.e){x=h.e.x;z=h.e.z}else{const l=this.loch||[h.x,h.z];x=l[0];z=l[1]}
   const e=hyp(x-p.x,z-p.z);this.tz=e>9?1.2:.1;this.vz=w.schwimm[e>9?1:0]*1.2;Z.set(x,0,z);
   if(h.e){if(e<h.e.r+this.T.A.gr*.9&&this.tief<.5){const s=Math.sin(this.zy),c=Math.cos(this.zy);for(const m of[.5,.9,1.3]){const x=p.x+s*m,z=p.z+c*m;q=Sch().auf(x,z,-.15);if(q?.e.id===h.e.id){q.x=x;q.z=z;this.heraus(q);return}}}}
   else if(e<2.6||this.ein5){this.ein5=1;Z.set(h.x,0,h.z);const s=Math.atan2(h.x-p.x,h.z-p.z);if(this.tief<.5)for(let m=.4;m<1.9;m+=.3)if(C.W.hw(p.x+Math.sin(s)*m,p.z+Math.cos(s)*m)>.08){this.ein5=0;this.heraus();return}}
   if(this.zt>40){this.ein5=0;this.badT=zf(20,60);this.setz('wandern')}return}
  if(this.zu!=='wandern')this.setz('wandern');
  this.tz=1.3+.7*Math.sin(this.zt*.21+this.schlau*9);this.vz=w.schwimm[this.alarm>.4?1:0];
  if(this.badT<0&&this.alarm<.15&&d>38&&!this.wund){this.setz('satt');return}
  if((this.fzT=(this.fzT||0)-dt)<0){this.fzT=zf(5,11);const l=this.loch||[this.heim.x,this.heim.z],e=hyp(p.x-l[0],p.z-l[1]);auf(this.alarm>.4?ab+zf(-.6,.6):e>55?Math.atan2(l[0]-p.x,l[1]+24-p.z)+zf(-.5,.5):(this.zr??this.yaw)+zf(-1.4,1.4))}else auf(this.zr??this.yaw)}
 // Walross gegen Boot oder Schwimmer
 ramme(F){const S=this.S,J=S.J;platsch(this,1.1);S.ton?.tier(this.art,'angriff',this.p);
  if(istBoot(F)){const b=F.reitet.b,kj=b.art==='kajak'||b.art==='einbaum',m=this.T.A.gr*this.gr*(b.art==='floss'?.7:1.5);b.v.x+=Math.sin(this.yaw)*m;b.v.z+=Math.cos(this.yaw)*m;const w5=(Math.random()<.5?-1:1)*m*.5;b.w=(b.w||0)+w5;/* Boot eines Gasts: es schwankt bei ihm */F.sag?.({k:'ramm',v:[Math.sin(this.yaw)*m,w5,Math.cos(this.yaw)*m].map(x=>+x.toFixed(2)),um:kj?1:0});S.ton?.spiel('treffer_holz',1,b.p,.7);if(F===J)J.schuettel=Math.max(J.schuettel||0,.6);if(kj&&!F.reitet.roll5){F.reitet.kipp=2;F.schaden(this.w.biss*.18,this.art,this)}else F.schaden(this.w.biss*.10,this.art,this)}
  else{F.schaden(this.w.biss*.75,this.art,this);F.stoss?.(Math.sin(this.yaw)*3,Math.cos(this.yaw)*3,0)}}
 // toedlich getroffen: auf dem Eis nur noch ein Zucken, im Wasser ein letztes Stueck
 wanke(dt,o){this.tau-=dt;this.kopf5=0;this.T.maul=.3;this.vz=this.im==='wasser'?Math.max(0,this.taV*.35):0;if(this.im==='wasser'){this.tz=.2;(this.ziel??=new V).set(this.p.x+Math.sin(this.taY)*9,0,this.p.z+Math.cos(this.taY)*9)}else this.ziel=null}
 // ---------- je Bild ----------
 schritt(dt){
  const S=this.S,J=S.J,w=this.w,o=this.o,T_=this.T,p=this.p,dc=S.K.C.position.distanceTo(p);this.zt+=dt;this.spr=Math.max(0,(this.spr||0)-dt);
  if(this.tot&&!(this.tau>0)){this.d=hyp(J.p.x-p.x,J.p.z-p.z);this.sturz(dt,dc);return}
  if(this.e)fahre(this);if(dc<60)T_.bluten(dt);const im=this.im==='wasser';
  if(!this.tot){
   if(this.blut>0){this.leben-=this.blut*dt*.9;this.blut=Math.max(0,this.blut-dt*.012*this.max*.05);if((this.bt=(this.bt||0)+this.v*dt+dt*.4)>zf(1.1,3)){this.bt=0;const q=this.wu?T_.wundeWelt(this.wu,this._wp??=new V):(this._wp??=new V).set(p.x,p.y+T_.A.gr*.4,p.z);if(!im&&!this.e)S.Sp.neu(0,p.x+zf(-.2,.2),p.z+zf(-.2,.2),zf(0,6),zf(.08,.18),this);if(dc<30&&S.blutAn!==false)S.P.neu({art:2,x:q.x,y:q.y,z:q.z,g:9.8,s0:.009,l:1.2,c:[.16,.006,.004],boden:1})}}
   if(this.gift>0){this.gift-=dt;this.leben-=this.giftS*dt}
   if(this.brennt>0){this.brennt=im?0:this.brennt-dt;this.leben-=9*dt;this.alarm=1.6}
   if(this.leben<=0)this.stirb('Blut')}
  if((this.sinnT-=dt)<=0&&!this.tot){this.sinnT=.18;if(S.kaempfer.length||S.gefolge.length||S.gaeste?.length||this.feind)this.waehle(.18);
   let s=this.zu==='schlafen'?this.sinneS():this.feind?this.sinneF():this.sinne(.18);if(im&&this.tief>.7)s*=.3;else if(istBoot(this.F))s*=.8;this.reiz=s;
   this.alarm=s>.12?Math.min(1.6,this.alarm+s*.18*2.1):Math.max(0,this.alarm-.18*.075)}
  const d=this.feind?this.df:this.d??99;o.droh=0;o.blick=null;o.fressen=0;T_.maul=0;this.auf=this.ruhe=0;this.vz=0;this.dreht=0;this.kopf5=0;
  if(this.tot)this.wanke(dt,o);else this[w.koerper](dt,d);
  if(this.not5>0&&!this.tot){this.not5-=dt;if(!im){this.setz('flucht')}}
  this.bewege(dt);T_.ruhe=this.ruhe;lage(this,dt);
  // fuers Paket an die Gaeste
  o.ruessel=this.im==='wasser'?1:0;T_.auf=this.im==='wasser'?kl(this.tief/TIEF,0,1):this.kopf5;
  T_.v=this.v/this.gr;o.kurve=kl((this.dreh||0)*.5,-.9,.9);if(dc<150||S.bild%3===0)T_.animiere(dc<150?dt:dt*3,S.W,o);this.lod(dc);
  if(S.kalt&&dc<35&&this.im!=='wasser'&&(this.at=(this.at||0)-dt)<=0){this.at=zf(2,3.6);this.hauch(dt)}}
 bewege(dt){
  const w=this.w,p=this.p,W=C.W,im=this.im==='wasser',gr=this.T.A.gr*this.gr,Z=this.ziel;let vz=this.vz*(1-(this.lahm||0)*.5);
  if(this.mued5>0){vz*=1-.65*this.mued5;if(!this.leine)this.mued5=Math.max(0,this.mued5-dt*.03)}if(this.festT>0){this.festT-=dt;vz=Math.min(vz,.3)}
  if(Z&&(vz>.05))this.zy=Math.atan2(Z.x-p.x,Z.z-p.z);let zy=this.zy;
  if(im&&vz>.2){// Ufer, Eis und die anderen meiden; unter Schollen hindurch nur tief genug
   const vor=1.6+gr+this.v*.7,frei=a=>{const x=p.x+Math.sin(a)*vor,z=p.z+Math.cos(a)*vor;if(W.hw(x,z)>-.75)return false;if(this.zu!=='satt'){const q=Sch()?.auf(x,z,.3);if(q)this.unter=.6}return true};
   if(this.zu!=='satt'&&!frei(zy)){let b=null;for(const q of[.5,1,1.5,2.1,2.8]){for(const s of this.seite>0?[1,-1]:[-1,1])if(frei(zy+q*s)){b=zy+q*s;break}if(b!==null)break}zy=b??zy+PI;this.zr=zy}
   this.unter=Math.max(0,(this.unter||0)-dt);if(this.unter>0)this.tz=Math.max(this.tz,1.9)}
  if(this.spr>0){this.v=Math.max(this.v,1.9);p.x+=Math.sin(this.yaw)*this.v*dt;p.z+=Math.cos(this.yaw)*this.v*dt;if(this.e)merke(this);return}
  if(vz>.2)for(const b of this.herde.L){if(b===this||b.tot||b.im!==this.im)continue;const x=p.x-b.p.x,z=p.z-b.p.z,l=hyp(x,z),R=gr*1.1+b.T.A.gr*.5;if(l<R&&l>.01){const s=dw(zy,Math.atan2(x,z));zy+=kl(s,-.8,.8)*(1-l/R)}}
  if(im){const g=C.W.hw(p.x,p.z),mt=Math.max(0,-g-.75*gr-.2);this.tief+=kl(Math.min(this.tz,mt)-this.tief,-dt*1.5,dt*1.7)}
  const dy=dw(this.yaw,zy),dr=im?w.dreh*1.15:w.dreh*(vz>1?.8:.55),q=vz>.05||this.dreht?kl(dy*2.6,-dr,dr):0;this.dreh=(this.dreh||0)+(q-(this.dreh||0))*(1-Math.exp(-dt*4));this.yaw+=this.dreh*dt;
  vz*=1-.6*kl(Math.abs(dy)-.6,0,1);const be=im?w.anlauf*1.6:w.anlauf;this.v+=kl(vz-this.v,-be*dt,be*dt);if(this.v<1e-3)this.v=0;
  /* an Land geht es in Schueben voran */const sch=im?1:1+.55*Math.sin(this.T.ph*PI*2-.6),x=p.x+Math.sin(this.yaw)*this.v*sch*dt,z=p.z+Math.cos(this.yaw)*this.v*sch*dt;
  if(im){if(W.hw(x,z)>-.42){this.v*=.5;this.zr=this.yaw+PI*.8;return}p.x=x;p.z=z;return}
  p.x=x;p.z=z;if(!this.w.echse)landspur(this,dt);
  {const ph=this.T.ph;if(!this.w.echse&&this.v>.4&&ph<(this.ph5||0)&&(this.d??99)<34)C.S.ton?.spiel('rutsch',this.w.schwer?.8:.5,p,this.w.schwer?.75:1.05);this.ph5=ph}if(this.v<.01){if(this.e)merke(this);return}
  const e=Sch()?.auf(x,z,-.05);if(e)binde(this,e);else{this.e=null;if(nass(x,z)){this.hinein();return}}
  // Schleifspur im Schnee
  if(!this.e&&!this.w.echse&&(this.spur+=this.v*dt)>gr*.8){this.spur=0;if(this.v>1.5&&(this.d??99)<60)C.S.P.schnee(x,p.y,z,.25*gr)}}}
// ---------- Wo sie liegen ----------
// Kante des Eises oder Strands an einer Stelle: von See her der erste feste Punkt; null: Steilufer oder Muendung
export function kante(x){const W=C.W,E=W.land.ku;if(E.offen(x)>.55)return null;const l=E.linie(x),b=E.breite(x,l);if(b<12&&E.klippe(x)>.25)return null;let z=l+Math.max(8,b)+27;for(let i=0;i<44;i++,z-=3)if(W.hw(x,z)>.10){for(let j=0;j<3&&W.hw(x,z+1)>.10;j++)z+=1;return W.hw(x,z)<1.5?z:null}return null}
const RU=new Map;
export function rudel(i){if(RU.has(i))return RU.get(i);const q=rudel_(i);RU.set(i,q);return q}
function rudel_(i){
 const r=hz(i,1,602),x=(i+.2+.6*hz(i,0,601))*ZX;/* V23: wo bisher nichts lag, liegt manchmal eine Klappmuetze; nicht dort, wo die Geschichte ihre Robben braucht */const kl5=r>.74&&r<.92&&Math.abs(x+375)>500;if(r>.74&&!kl5||Math.abs(x)>9000)return null;const wal=r<.17,z=kante(x);if(z===null)return null;
 return{k:'r'+i,i,x,z,art:wal?'walross':kl5?'klappmuetze':'robbe',n:kl5?1+Math.floor(hz(i,2,603)*2.4):wal?3+Math.floor(hz(i,2,603)*4.99):2+Math.floor(hz(i,2,603)*3.99)}}
function rest(q){const m=w5().wild?.[q.k];if(!m)return q.n;if(heute()-m[0]>=ERHOLT){delete w5().wild[q.k];return q.n}return Math.min(q.n,m[1])}
const lebend=h=>h.L.filter(w=>!w.tot&&!w.weg);
function fort(e){for(const w of lebend(e.h))C.Lb.raus(w);C.Lb.ohne(e.h);da.delete(e.q.k)}
// ein Tier hinlegen: Festeis nahe der Kante, Robben gern auch auf einer Scholle davor
function lege(e){const S=C.S,q=e.q,W=C.W,g=WERTE[q.art],n=e.h.L.length;
 if(q.art!=='walross'&&Math.random()<.45){const L=Sch()?.L().filter(s=>s.r>2.3&&s.d<420&&Math.abs(s.x-q.x)<70&&s.z>q.z+4&&s.z<q.z+75&&!S.tiere.some(b=>b.e===s))||[];if(L.length){const s=L[Math.random()*L.length|0],a=Math.random()*6.28,r=s.r*.25*Math.random(),x=s.x+Math.sin(a)*r,z=s.z+Math.cos(a)*r;if(hyp(x-S.J.p.x,z-S.J.p.z)>60){S.tiere.push(new Flosser(S,q.art,x,z,zf(0,6.28),e.h,{e:s,loch:[s.x+s.r+3,s.z]}));return true}}}
 for(let v=0;v<26;v++){const x=q.x+(g.schwer?(n-q.n/2)*2.6+zf(-1.6,1.6):zf(-26,26)),k=kante(x);if(k===null)continue;const z=k-(g.schwer?zf(3.2,11):zf(2.2,8.5));if(W.hw(x,z)<.10||W.hw(x,z)>2.6||W.normale(x,z).y<.86)continue;if(S.tiere.some(b=>hyp(b.p.x-x,b.p.z-z)<(g.schwer?2.1:1.7))||hyp(x-S.J.p.x,z-S.J.p.z)<45)continue;
  let lz=k+1;while(lz<k+14&&!nass(x,lz))lz+=1;S.tiere.push(new Flosser(S,q.art,x,z,(Math.random()<.6?0:PI)+zf(-.9,.9),e.h,{loch:[x,lz+1.5]}));return true}
 return false}
// eine gewoehnliche Herde davon (Proben, alte Wege) bleibt einfach liegen
Wesen.prototype.flosser=function(){this.vz=0;this.ruhe=1};
// ein Rudel wird Tier fuer Tier gebaut (bild)
function stelle(q,n){const S=C.S,h=new Herde(S,q.art,0,q.x,q.z);h.ort=new V(q.x,0,q.z);S.herden.push(h);const e={q,h,n,tot:0,noch:n};da.set(q.k,e);bau.push(e);return e}
// hole5: die Geschichte braucht dieses Rudel, auch wenn der Spieler schon naeher steht als sonst erlaubt (kapitel2.js)
export const robben={name:'robben',hole5:q=>{if(an&&!C.S.gast&&!da.has(q.k))stelle(q,Math.max(1,rest(q)))},da5:()=>da,Flosser,rudel5:rudel,lege5:(art,x,z,n=1)=>{const h=new Herde(C.S,art,0,x,z);h.ort=new V(x,0,z);C.S.herden.push(h);const e={q:{k:'x'+Math.random(),x,z,art,n},h,n,tot:0,noch:0};for(let i=0;i<n;i++)lege(e);da.set(e.q.k,e);return h},
 bereit(ctx){C=ctx;const S=C.S;S.flosser=abbild;S.treibkoerper=(w,v)=>new Treib(w,v)},
 auf(){an=true;da=new Map;bau=[]},ab(){an=false;da=new Map;bau=[]},leere(){da=new Map;bau=[]},
 hoert:{zerlegt(w){const n=w.w.tran;if(n){const v=C.v5();v.tran=(v.tran||0)+n;C.tipp('tran14',C.t('v14.robbe.tran'))}}},
 bild(){const e=an&&bau[0];if(!e||C.S.gast)return;if(!da.has(e.q.k)||e.noch<=0){bau.shift();return}if(!C.S.Nach.hol(e.q.art))return;e.noch--;if(!lege(e))e.fehlt=(e.fehlt||0)+1},
 selten(){const S=C.S,J=C.J,W=C.W;if(!an||S.gast||!W.meer||!Sch())return;
  for(const w of S.tiere)if(w.e&&w instanceof Flosser&&!Sch().L().includes(w.e)){const e=Sch().L().find(q=>q.id===w.e.id);if(e){if(w.heim.e===w.e)w.heim.e=e;w.e=e}}
  else if(!w.e&&w instanceof Flosser&&w.heim?.e&&!Sch().L().includes(w.heim.e)){const e=Sch().L().find(q=>q.id===w.heim.e.id);if(e)w.heim.e=e}
  for(const e of da.values()){const w=e.h.L.find(x=>!x.tot&&x.im==='eis'&&(x.d??99)<(x.w.schwer?55:75));if(w)C.tipp(w.w.schwer?'walross14':'robbe14',C.t(w.w.schwer?'v14.robbe.tippWal':'v14.robbe.tipp'))}
  const P=[J.p,...(S.gaeste||[]).map(g=>g.p)].filter(p=>!drinnen(p));if(!P.length)return;
  for(const e of[...da.values()]){if(bau.includes(e))continue;const L=e.h.L,tot=L.filter(w=>w.tot).length;if(tot!==e.tot){e.tot=tot;if(e.q.k[0]==='r')(w5().wild??={})[e.q.k]=[heute(),Math.max(0,e.n-tot)]}
   if(P.every(p=>hyp(e.q.x-p.x,e.q.z-p.z)>WEG&&L.every(w=>w.tot||hyp(w.p.x-p.x,w.p.z-p.z)>WEG*.6)))fort(e)}
  const p=P[reihe=(reihe+1)%P.length];if(W.meer(p.x,p.z)<-DA[1]||[...da.values()].reduce((s,e)=>s+lebend(e.h).length+(e.noch||0),0)>=HOECHST*Math.min(2,P.length))return;
  const c=Math.floor(p.x/ZX),R=Math.ceil(DA[1]/ZX);let b=null,bd=1e9;for(let i=c-R;i<=c+R;i++){if(da.has('r'+i))continue;const q=rudel(i);if(!q)continue;const d=hyp(q.x-p.x,q.z-p.z);if(d>DA[1]||d<DA[0]*(p===J.p?1:.8)||d>=bd||!rest(q))continue;b=q;bd=d}
  if(b)stelle(b,rest(b))}};
