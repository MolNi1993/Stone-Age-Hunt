// Saebelzahntiger (V15): Er jagt nicht, er wartet. Liegt flach im Gras oder zwischen Felsen, bis jemand nahe genug ist, duckt sich
// hoerbar und springt in einem Bogen. Wer dann ausweicht, hat ihn einen Augenblick offen vor sich; danach zieht er sich zurueck und legt sich neu auf die Lauer.
// Die Haltung (ducken, Bogen, gestreckte Beine) rechnet ki.js aus Zustand und Zeit, darum gilt sie auch fuer Abbilder im Mehrspieler.
import {T} from './kern.js';import {Wesen,FLUG} from './ki.js';import {drinnen} from './modus.js';
const V=T.Vector3,kl=T.MathUtils.clamp,zf=(a,b)=>a+Math.random()*(b-a),PI=Math.PI,dw=(a,b)=>{let d=(b-a)%(PI*2);if(d>PI)d-=PI*2;if(d<-PI)d+=PI*2;return d};
// DUCK Sekunden Warnung vor dem Sprung, WEIT groesste Sprungweite (m), OFFEN so lange liegt er nach einem Fehlsprung quer
export const DUCK=.62,WEIT=8.5,OFFEN=1.25;
const winkel=(w,F)=>Math.atan2(F.p.x-w.p.x,F.p.z-w.p.z);
// eine Stelle zum Liegen: abseits, moeglichst mit Gras, Buschwerk oder Fels davor
function versteck(w,F,r0,r1,dreh=0){
 const W=w.S.W,a0=Math.atan2(w.p.x-F.p.x,w.p.z-F.p.z);let b=null,bw=-1e9;
 for(let i=0;i<14;i++){const a=a0+dreh+zf(-1.15,1.15),r=zf(r0,r1),x=F.p.x+Math.sin(a)*r,z=F.p.z+Math.cos(a)*r;if(W.hw(x,z)<.25||W.normale(x,z,w._n??=new V).y<.80)continue;
  const deckung=(1-W.maske(x,z,1))*.6+W.maske(x,z,0)*.5+(W.felsListe?.({x,y:0,z})?.length?.35:0),n=deckung-Math.hypot(x-w.p.x,z-w.p.z)*.012+Math.random()*.2;if(n>bw){bw=n;b=new V(x,0,z)}}
 return b||w.p.clone()}
Wesen.prototype.saebel=function(dt,d){
 const o=this.o,F=this.F,S=this.S,w=this.w,ton=k=>S.ton?.tier(this.art,k,this.p),tot=F.leben<=0||S.friedlich,angst=this.licht&&d<w.feuer,zu=winkel(this,F);o.fressen=0;o.blick=null;if(this.zu!=='schlag')for(const b of[this.T.b[0],this.T.b[1]])if(b.zielW)b.zielW=0;/* abgebrochener Hieb: Pranke wieder herunter */
 if(this.leben<this.max*.22&&!/sprung|flucht/.test(this.zu)){this.setz('flucht');ton('schmerz')}
 if(this.zu==='flucht'){this.fliehe(dt,F.p,w.v[2]*(this.zt>7?.62:.92));if(d>110&&this.zt>9){this.fl=0;this.herde.fa=undefined;this.alarm=.2;this.herde.m.copy(this.p);this.setz('schauen')}return}
 if(this.zu==='ducken'){// Hinterlaeufe treten, Ohren an, tiefes Grollen: das ist die Warnung
  this.vz=0;this.ziel=null;this.zy=zu;o.droh=1;o.blick=this.blickzu(F.p,1);this.T.maul=.10+.10*Math.sin(this.zt*14);if(!this.ruf){this.ruf=1;ton('droh')}
  if(tot||angst){this.ruf=0;this.setz('weichen');this.kt=zf(2,3.5);return}
  if(this.zt>DUCK&&Math.abs(dw(this.yaw,zu))<.5){
   // dorthin, wo der andere sein wird, wenn er geradeaus weitergeht
   const v=F===S.J?S.J.v:{x:Math.sin(F.yaw||0)*(F.v||0),z:Math.cos(F.yaw||0)*(F.v||0)},x=F.p.x+(v.x||0)*FLUG*.55,z=F.p.z+(v.z||0)*FLUG*.55,e=kl(Math.hypot(x-this.p.x,z-this.p.z)-.5,2,WEIT);
   this.yaw=this.zy=this.sa=Math.atan2(x-this.p.x,z-this.p.z);this.sv=e/FLUG;this.v=this.sv;this.traf=0;this.lande=0;this.ruf=0;this.setz('sprung');ton('angriff')}
  else if(this.zt>2.2){this.ruf=0;this.setz('schleichen');this.kt=zf(2,4)}
  return}
 if(this.zu==='sprung'){
  const s=this.sa??this.yaw;this.yaw=this.zy=s;o.droh=1;this.T.maul=this.zt<FLUG?.32:.12;
  if(this.zt<FLUG){this.v=this.vz=this.sv;this.dreh=0;this.ziel=null;
   if(!this.traf&&this.zt>FLUG*.45&&d<w.reich&&Math.abs(dw(s,zu))<1.25&&F.leben>0){this.traf=1;const vor=F.leben;F.schaden(w.biss*zf(.9,1.1),this.art,this);this.stosse(F,w.stoss.k,w.stoss.y);
    /* abgewehrt oder ausgewichen: kein Festbeissen */if(F.leben<vor){if(F===S.J)S.J.lahm=Math.max(S.J.lahm||0,.55);if(S.blutAn!==false)S.P.blut(F.auge?.().setY(F.p.y+1.1)||new V(F.p.x,F.p.y+1.1,F.p.z),{x:Math.sin(s),y:.3,z:Math.cos(s)},.5)}}
   return}
  // gelandet: ausrutschen, wenn er ins Leere sprang
  this.v*=Math.exp(-dt*(this.traf?6:2.6));this.vz=0;this.ziel=null;
  if(!this.lande){this.lande=1;S.P.staub(this.p.x,this.p.y,this.p.z,.9);S.ton?.spiel('treffer_boden',.8,this.p,.75);if(!this.traf&&F===S.J)this.offen=S.J.t+OFFEN}
  if(this.zt>FLUG+(this.traf?.45:OFFEN)){this.lande=0;this.sprN=(this.sprN||0)+1;
   if(d<4.2&&!tot&&!angst&&this.sprN%2){this.setz('schlag');this.hit=0}else{this.setz('weichen');this.kt=zf(2.4,4)}}
  return}
 if(this.zu==='schlag'){// aus der Naehe ein Prankenhieb statt eines Sprungs
  this.zy=zu;this.vz=0;this.ziel=null;o.droh=1;o.blick=this.blickzu(F.p,1);this.T.maul=.22;const b=this.T.b[this.seite>0?0:1],s=this.seite>0?1:-1,t=this.zt,q=T.MathUtils.smoothstep(t,.18,.40);
  b.hieb??=new V;b.hieb.set(s*(.40-.60*q),.24-.42*q,.34+.30*Math.sin(q*PI));b.zielW=T.MathUtils.smoothstep(t,0,.2)*(1-T.MathUtils.smoothstep(t,.46,.72));
  if(t>.32&&!this.hit){this.hit=1;if(d<w.reich*1.1&&Math.abs(dw(this.yaw,zu))<1.1&&F.leben>0){F.schaden(w.biss*.42,this.art,this);this.stosse(F,3.2,1)}}
  if(t>.8){b.zielW=0;this.seite*=-1;this.setz('weichen');this.kt=zf(2,3.4)}return}
 if(this.zu==='weichen'){this.ziel??=new V;const a=zu+PI+this.seite*.55;this.ziel.set(this.p.x+Math.sin(a)*12,0,this.p.z+Math.cos(a)*12);this.vz=w.v[1]*1.7;
  if(this.zt>this.kt||d>26){this.versteck=versteck(this,F,13,24);this.setz('schleichen');this.kt=zf(6,11)}return}
 // ---- Lauern und Anschleichen ----
 const weg=Math.abs(dw(F===S.J?S.J.yaw+PI:(F.yaw||0),Math.atan2(this.p.x-F.p.x,this.p.z-F.p.z)));// wie weit der andere wegschaut
 if(this.zu==='lauern'){
  this.vz=0;this.ziel=null;this.ruhe=d<WEIT*1.5&&!tot?.35:.8;if(d<45&&!tot){o.blick=this.blickzu(F.p,1);if(Math.abs(dw(this.yaw,zu))>.5)this.zy=zu}
  if(tot){if(this.zt>14)this.setz('schauen');return}
  if(this.wund&&d<30||d<WEIT*.95&&!angst&&(weg>.9||d<WEIT*.72||this.zt>5)){this.setz('ducken');return}
  if(this.alarm>.3&&d<34&&weg>1.5&&this.zt>1.5&&!angst){this.versteck=null;this.setz('schleichen');this.kt=zf(5,9);return}
  /* wird er angestarrt, sucht er sich nach einer Weile einen anderen Platz, seitlich und etwas naeher */if(d<60&&this.zt>(this.gedT??=zf(6,11))&&!angst){this.gedT=undefined;this.seite=Math.random()<.5?1:-1;this.versteck=versteck(this,F,Math.max(9,Math.min(20,d*.6)),Math.max(12,Math.min(24,d*.85)),this.seite*1.1);this.setz('schleichen');this.kt=zf(6,10);return}
  if(d>62&&this.zt>zf(18,30)){this.alarm=0;this.setz('grasen')}return}
 if(this.zu==='schleichen'){
  if(tot){this.setz('schauen');return}
  o.blick=this.blickzu(F.p,1);o.droh=.45;
  if(d<WEIT*.92&&!angst&&!drinnen(F.p)){this.versteck=null;this.setz('ducken');return}
  const q=this.versteck;if(q){this.ziel=q;this.vz=w.v[1]*.8;if(Math.hypot(q.x-this.p.x,q.z-this.p.z)<1.6||this.zt>this.kt){this.versteck=null;this.setz('lauern')}return}
  // der andere schaut her: erstarren. Schaut er weg: naeher
  if(weg<.8&&d>10||angst){this.vz=0;this.ziel=null;this.zy=zu;if(this.zt>this.kt)this.setz('lauern');return}
  this.ziel=(this.ziel??new V).copy(F.p);this.vz=w.v[0]*1.55;if(this.zt>this.kt+6)this.setz('lauern');return}
 if(this.wund&&!tot){this.setz('ducken');return}
 if(this.alarm>.34&&!tot||d<24&&!tot){this.setz('lauern');return}
 this.weide(dt);/* allein liegt er viel */if(this.zu==='schauen'&&this.zt>2.6&&Math.random()<.5)this.setz('lauern')};
