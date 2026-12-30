// Koerper der fremden Staemme, solange sie nicht kaempfen: Alltag im eigenen Lager, Besuch und Gaeste beim Spieler.
// Mensch bewegt eine Person; zu ist ihr Zustand und zugleich der Name der Methode, die je Bild laeuft.
// Heim ist ein Lager mit Plaetzen und Wegen. Fremdleute holt und entfernt die Koerper (S.Ko) und verteilt den Tagesplan.
// Wer mit dem Spieler wie umgeht, entscheidet fremde.js ueber P.befehl
import {T} from './kern.js';
import {lege,legeVorn} from './arbeit.js';import {TAT,huefte,AMSTAMM,zuwenden,kehre,kniehub,beinevorn,gleite,blickzu,gemeint} from './sippe.js';
import {Form,teil} from './form.js';
import {bildArt,wachse} from './aussehen.js';
import {LagerWege,stelleAuf} from './wege.js';
import {Kaempfer} from './kampf.js';
import {stufe,istErwachsen} from './personen.js';
import {tagesplan,zeltPlan} from './fremdplan.js';import {orteVon,platzPlan,viertelTag,ersatz} from './viertel.js';import {TUN,DINGE,RICHT_GEH,trage,steige,waffeVon} from './fremdtun.js';
const V=T.Vector3,PI=Math.PI,kl=T.MathUtils.clamp,ss=T.MathUtils.smoothstep;
const dreh=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),weit=(a,x,z)=>Math.hypot(a.x-x,a.z-z),weich=k=>k*k*(3-2*k);
// Koerper entstehen ab HOL Metern und verschwinden hinter FORT; ab FERN sind Figuren unsichtbar (figuren.js)
const HOL=220,FORT=260,FERN=178;
// Sekunden zwischen zwei neuen Koerpern und zwischen zwei Durchgaengen von belege()
export const TAKT=.12;
const WEITE=16;// Radius eines Lagers
const TEMPO={kind:1.7,jugend:1.5,alt:.95},tempo=d=>TEMPO[stufe(d)]||(/jagd|kampf/.test(d.amt)?1.4:1.3);
const zahl=id=>{let n=7;for(const c of String(id))n=(n*31+c.charCodeAt(0))%9973;return n};
// Taten, bei denen man auf Baumstamm oder Klotz sitzt, am Boden kniet, eine Waffe traegt
const SITZT={sitz:1,ess:1,erzaehl:1,schlag:1,schnitz:1},UNTEN={naeh:1,boden:1,bodenEss:1,ausnehmen:1},MITWAFFE={wache:1,streife:1,halt:1,droh:1,weise:1,fisch:1};
const TATEN={...TAT,...TUN,streife:TUN.wache};
const gleich=(a,b)=>!!a&&!!b&&a.ort===b.ort&&a.tat===b.tat;
const a_=new V,b_=new V,OBEN=new V(0,1,0);

export class Mensch{
 constructor(F,k,heim){
  const{d,t}=k,S=F.S,nr=zahl(d.id);
  Object.assign(this,{F,S:F,k,name:d.id,d,t,heim,fremd:1,nr,art:nr%97,s:nr%97*1.7,o:{gr:t.bild?.gr??d.gr,v:tempo(d)},gr0:d.gr,bild:bildArt(d),
   yaw:t.g.rotation.y,t0:nr%20,uhr:0,zu:'tut',tat:'steh',tatT:0,zT:0,ort:{x:t.g.position.x-heim.x,z:t.g.position.z-heim.z,yaw:t.g.rotation.y},weg:[],soll:null,ziel:null,befehl:null,
   nutz:{},greif:{},H:{L:new V,R:new V},hand:{L:new V,R:new V},stand:{L:new V,R:new V},halt(P,s,n,r){P.greif[s]=[n,r]},dg:{},nah:99,vz:0,eile:1,hoehe:0,warm:1,sp:[0,-9999,.36],pT:Math.random()});
  this.sp.pers=1;S.W.sperren.push(this.sp);
  t.lodA=1;t.hand={L:null,R:null};t.posenTempo=11;t.sitzH=null;t.hocke=0;t.pose={};
  t.tu=dt=>this.schritt(dt);t.nach=()=>this.dinge();
  this.weg0=t.weg;t.weg=()=>{this.raeume();this.weg0.call(t)};
  if(istErwachsen(d)){
   const alt=t.huelle;
   this.huelle=new Kaempfer(S,{t,d,partei:d.stamm,leben:Math.max(1,d.leben),nieder:F.mensch?.(d.stamm)?1:0,beiTreffer:(w,n,zone,von)=>F.beiTreffer?.(this,n,von),beiTod:(w,zone,von)=>F.beiTod?.(this,von)});
   // Bewohner und Besuch wissen, wo Fallen stehen; erst wer im Kampf steckt (Teil krieger), achtet nicht mehr darauf
   this.huelle.friedlich=1;
   if(alt){const i=S.kaempfer.indexOf(alt);if(i>=0)S.kaempfer.splice(i,1)}
   S.kaempfer.push(this.huelle)}}
 get p(){return this.t.g.position}
 get drin(){return this.zu==='drin'}
 // steht der Mensch, mit dem er redet, wirklich daneben?
 get zuhoerer(){const q=this.partner;return!!q&&!q.drin&&weit(q.p,this.p.x,this.p.z)<3}
 // was als Letztes beschlossen ist: neu gilt erst, wenn es auch begonnen hat
 get vorhaben(){return this.zu==='tut'||this.zu==='drin'?this.ziel:this.neu||this.ziel}
 // alles Eigene loslassen; der Koerper bleibt stehen, wo er ist
 loese(){
  const{t}=this;
  t.tu=null;t.nach=null;t.weg=this.weg0;t.hoch=0;t.sitzH=null;t.o=null;t.spann=0;t.fuss=t.ver=null;this.vorn=null;
  if(!t.fall){t.pose={};t.hand={};t.hocke=0}
  this.raeume()}
 raeume(){
  const S=this.F.S;
  for(const k in this.dg)this.dg[k].weg();
  const i=S.W.sperren.indexOf(this.sp);if(i>=0)S.W.sperren.splice(i,1);
  const j=S.kaempfer.indexOf(this.huelle);if(j>=0)S.kaempfer.splice(j,1);
  this.dg={}}
 // ---- Wohin ----
 // z={ort,tat}: ort ist ein Name im Heim oder {x,z,yaw}. sofort: hinstellen statt hingehen
 stelle(z){
  const o=this.heim.ort(z.ort),p=this.p,{t}=this;
  this.soll=this.ziel=z;this.ort=o;this.weg=[];this.heraus=false;this.tat=z.tat;this.tatT=9;this.hoehe=o.hoch||0;
  if(z.tat==='schlaf'){this.verschwinde();return}
  p.x=this.heim.x+o.x;p.z=this.heim.z+o.z;this.yaw=t.g.rotation.y=o.yaw;this.zu='tut';this.zeig(true);
  this.h=o.h||.5;t.sitzH=SITZT[z.tat]&&o.h?o.h:null;t.sitzW=t.sitzH?1:0;t.v=0;this.ruest()}
 geh(z,eile=1){
  this.eile=eile;
  this.neu=z;
  if(this.zu==='tut'||this.zu==='setzt'){this.zu=this.hoehe?'hinab':'auf';this.zT=0}
  else if(this.zu==='drin'){if(this.F.S.Ko.platz()>0&&z.tat!=='schlaf')this.komm()}
  else if(this.zu==='laeuft'||this.zu==='dreht')this.los()}
 // aus dem Zelt heraus: erst ein paar Schritte geradeaus durch die Oeffnung
 komm(){
  const o=this.heim.ort(/^drauss/.test(this.ziel?.ort||'')?this.ziel.ort:this.heim.zelt(this.d.id)),p=this.p;
  p.x=this.heim.x+o.tuer[0];p.z=this.heim.z+o.tuer[1];this.yaw=o.yaw+PI;
  this.zeig(true);this.los();this.weg.unshift([this.heim.x+o.x,this.heim.z+o.z]);this.heraus=true}
 // um: am Ziel haengen geblieben, der neue Weg fuehrt um alle herum, die dort sitzen oder stehen
 los(um=false){
  // wer noch im Zelt steckt, muss erst durch die Oeffnung
  const z=this.neu||this.ziel,o=this.heim.ort(z.ort),p=this.p,tuer=this.heraus&&this.weg[0];
  this.ziel=z;this.neu=null;this.ort=o;this.zu='laeuft';this.zT=this.stau=this.klemmt=this.harrt=0;this.fern=1e9;this.t.sitzH=null;
  this.zielX=o.x;this.zielZ=o.z;
  this.weg=o.weg?o.weg.map(q=>[...q]):this.heim.suche(p.x,p.z,this.heim.x+(o.ax??o.x),this.heim.z+(o.az??o.z),um?[...this.heim.andere()].filter(q=>q!==this&&!q.t.weit&&q.zu!=='laeuft').map(q=>q.p):null);
  if(tuer)this.weg.unshift(tuer);
  if(MITWAFFE[z.tat])this.ruest()}
 verschwinde(){
  const{t}=this;
  this.zu='drin';this.tatT=0;this.vz=0;t.v=0;t.sitzH=null;this.zeig(false);
  this.p.x=this.heim.x+this.ort.x;this.p.z=this.heim.z+this.ort.z}
 zeig(an){
  const{t}=this,S=this.F.S;
  t.weit=!an;t.g.visible=an&&!t.fern;
  if(t.w)t.w.visible=t.g.visible;
  if(!an)for(const k in this.dg)this.dg[k].visible=false;
  const L=S.kaempfer,i=L.indexOf(this.huelle);
  if(an&&this.huelle&&i<0&&!this.huelle.tot)L.push(this.huelle);
  if(!an&&i>=0)L.splice(i,1)}
 ruest(){
  const{t,F}=this,art=MITWAFFE[this.ziel?.tat]?this.ziel.tat==='fisch'?'speer':waffeVon(this.d.stamm,this.nr):null;
  if((t.wa||null)!==art){F.S.bewaffne(t,art);t.vers=0;t.spann=0;if(t.w)t.w.visible=!t.weit&&!t.fern}}
 // Tagesplan oder Befehl uebernehmen
 waehle(dt){
  if(this.redend||this.zu==='marsch')return;
  if(this.befehl){if(!gleich(this.befehl,this.vorhaben))this.geh(this.befehl,this.befehl.eile||1);return}
  if((this.pT-=dt)>0)return;
  this.pT=.8+Math.random()*.6;
  const z=this.heim.plan.get(this.d.id);
  if(!z)return;
  if(!gleich(z,this.soll)){
   if(this.zu!=='tut'||this.tatT>5||this.eile>1){this.soll=z;this.geh(z,z.eile||1)}
   return}
  // Holz holen: abwechselnd am Rand sammeln und am Stoss ablegen
  if(z.tat==='holz'&&this.zu==='tut'&&this.tatT>8)this.geh(this.ziel.tat==='holz'?{ort:this.heim.holzrand,tat:'sammel'}:z);
  // nach einem Befehl zurueck an die Arbeit
  else if(!gleich(z,this.vorhaben)&&!(z.tat==='holz'&&this.vorhaben?.tat==='sammel'))this.geh(z)}
 // ---- je Bild ----
 schritt(dt){
  const{F,t}=this,S=F.S,p=this.p,pose={},H=this.H;
  this.t0+=dt;this.uhr=F.uhr;this.nah=weit(p,S.K.C.position.x,S.K.C.position.z);
  this.waehle(dt);
  if(this.zu==='drin'){this.tatT+=dt;this.sp[1]=-9999;return}
  this.nutz={};this.greif={};this.sitz=null;this.hocke=0;this.vz=0;this.richt=null;this.spann=0;this.fuss=this.ver=this.vorn=null;this.tempo=0;t.hoch=this.hoehe;
  this[this.zu](dt,pose,H);
  if(this.zu==='drin')return;
  this.gesten(dt,pose,H);
  this.blicke(dt);
  t.v+=(this.vz-t.v)*(1-Math.exp(-dt*7));t.pose=pose;
  t.hocke=(t.hocke||0)+(this.hocke-(t.hocke||0))*(1-Math.exp(-dt*5));
  t.hand.L=this.nutz.L?H.L:null;t.hand.R=this.nutz.R?H.R:null;
  if(t.wa){const r=this.richt||RICHT_GEH[t.wa]||RICHT_GEH.speer;t.richt=(t.richt||new V).lerp(a_.set(...r),1-Math.exp(-dt*9));t.spann=(t.spann||0)+(this.spann-(t.spann||0))*(1-Math.exp(-dt*6))}
  // wer steht, steht mit beiden Sohlen auf dem Hang
  const f=this.fuss;
  if(f&&t.v<.35&&!this.hoehe){const q=t.fuss=this.stand;q.L.set(f[0],0,f[1]);q.R.set(f[2],0,f[3]);t.ver=this.ver}else t.fuss=t.ver=null;
  t.posenTempo=this.tempo?t.posenTempo+(this.tempo-t.posenTempo)*(1-Math.exp(-dt*3)):11;
  t.g.rotation.y=this.yaw;this.sp[0]=p.x;this.sp[1]=p.z}
 auf(dt){
  const o=this.ort,p=this.p,sitz=o.ax!==undefined,k=Math.min(1,(this.zT+=dt)/(sitz?.9:.7));
  this.t.sitzH=null;
  if(sitz){const q=huefte(k);p.x=this.heim.x+o.x+(o.ax-o.x)*q;p.z=this.heim.z+o.z+(o.az-o.z)*q}
  if(k>=1)this.redend?this.haelt():this.los()}
 // die Wegpunkte entlang, um Spieler und Leute herum, nie durch Zelte
 laeuft(dt){
  const w=this.weg[0],p=this.p,{heim}=this;
  if(!w){this.zu='dreht';this.zT=0;return}
  // das Ziel ist gewandert (eine Wache folgt dem Spieler)
  if(this.befehl&&weit(this.ort,this.zielX,this.zielZ)>1.2){this.los();return}
  const dx=w[0]-p.x,dz=w[1]-p.z,d=Math.hypot(dx,dz),letzt=this.weg.length===1;
  if(d<(letzt?.10:.35)){this.weiter();return}
  // kommt er dem Punkt nicht naeher, liegt der ungluecklich an einem Hindernis: naechster Punkt oder neuer Weg
  if(d<this.fern-.05){this.fern=d;this.klemmt=0}
  else if((this.klemmt+=dt)>2.4){
   // sitzt jemand dicht daneben, laesst er sich eben hier nieder
   if(letzt&&!(d<.65&&this.befehl&&this.ort.ax===undefined&&!this.ort.tuer))this.los(true);else this.weiter();return}
  const q=dreh(this.yaw,Math.atan2(dx,dz)),J=this.F.S.J;
  this.yaw+=kl(q,-dt*4.6,dt*4.6);
  let v=this.o.v*this.eile*kl(1.25-Math.abs(q)*.9,.12,1),aus=0,X=0,Z=0;
  if(letzt)v=Math.min(v,d*2.6+.25);
  const si=Math.sin(this.yaw),co=Math.cos(this.yaw),wei=(x,z,r,geht)=>{
   const ex=x-p.x,ez=z-p.z,e=Math.hypot(ex,ez);
   if(e>=r||e<1e-3)return;
   // Schulter an Schulter: sanft auseinander, ausser beim letzten Schritt zum eigenen Platz
   if(e<.66&&(geht||!(letzt&&d<.7))&&!this.heraus){const k=(.66-e)/e*Math.min(1,dt*9);X-=ex*k;Z-=ez*k}
   if((ex*si+ez*co)/e<.2)return;
   aus+=(1-e/r)*(ex*co-ez*si>0?-1:1);v*=kl((e-.55)/.6,0,1)};
  if(J.an)wei(J.p.x,J.p.z,1.3);
  let besetzt=false;
  for(const o of heim.andere())if(o!==this&&!o.t.weit){
   wei(o.p.x,o.p.z,.95,o.zu==='laeuft');
   if(letzt&&d<1.3&&!this.befehl&&weit(o.p,this.zielX,this.zielZ)<.45)besetzt=true}
  // Der Platz ist noch nicht frei: kurz daneben warten, dann stehen bleiben und es spaeter wieder versuchen
  if(besetzt){
   this.klemmt=0;
   if((this.harrt+=dt)>5)this.geh({ort:{x:p.x-heim.x,z:p.z-heim.z,yaw:this.yaw},tat:'steh'});
   return}
  this.stau=v<.12?this.stau+dt:0;
  if(this.stau>1.6){this.stau=0;aus=1;v=.6}
  p.x+=(si*v+co*aus*.8)*dt+X;p.z+=(co*v-si*aus*.8)*dt+Z;
  this.vz=v;
  if(!this.heraus&&(this.weg.length>1||d>1.2))heim.halteFrei(p,w,v*dt)}
 weiter(){this.weg.shift();this.heraus=false;this.fern=1e9;this.klemmt=0}
 // auf der Stelle zum Platz drehen
 dreht(dt){
  const o=this.ort,q=dreh(this.yaw,o.yaw),p=this.p;
  this.yaw+=kl(q,-dt*4,dt*4);
  if(this.ziel.tat==='schlaf'){
   // durch die Oeffnung ins Zelt
   const e=this.zT+=dt;
   p.x+=(this.heim.x+o.tuer[0]-p.x)*dt*1.2;p.z+=(this.heim.z+o.tuer[1]-p.z)*dt*1.2;this.vz=.6;
   if(e>1.1)this.verschwinde()}
  else if(Math.abs(q)<.10){this.zT=0;this.h=o.h||.5;this.zu=o.hoch?'hinauf':'setzt'}}
 setzt(dt,pose,H){
  const o=this.ort,p=this.p;this.zT+=dt;
  if(o.ax!==undefined){
   const k=Math.min(1,this.zT/.9),q=huefte(k);
   p.x=this.heim.x+o.ax+(o.x-o.ax)*q;p.z=this.heim.z+o.az+(o.z-o.az)*q;
   if(o.h&&SITZT[this.ziel.tat]){this.t.sitzH=o.h;TAT.sitz(this,pose,H)}
   if(k<1)return}
  this.zu='tut';this.tat=this.ziel.tat;this.tatT=0;this.ruest()}
 // Leiter: Fuss bei ax,az, oben die Mitte der Plattform. zT laeuft ueber 2.9 s, die letzten .5 s auf der Plattform
 leiter(k,pose,H){
  const o=this.ort,p=this.p,X=this.heim.x,Z=this.heim.z,u=[o.x-Math.sin(o.yaw)*1.12,o.z-Math.cos(o.yaw)*1.12],m=kl(k/.82,0,1),q=weich(kl((k-.82)/.18,0,1));
  const f=[o.ax+Math.sin(o.yaw)*.20,o.az+Math.cos(o.yaw)*.20],an=weich(kl(m/.08,0,1));
  p.x=X+(o.ax+(f[0]-o.ax)*an)*(1-m)+u[0]*m;p.z=Z+(o.az+(f[1]-o.az)*an)*(1-m)+u[1]*m;
  p.x+=(X+o.x-p.x)*q;p.z+=(Z+o.z-p.z)*q;
  // die Hoehe zaehlt ab dem Boden der Mitte, damit die Plattform eben ist
  const W=this.F.S.W,g=W.hoehe(X+o.x,Z+o.z)-W.hoehe(p.x,p.z);
  this.hoehe=ss(m,.04,1)*(o.hoch+g);this.t.hoch=this.hoehe;
  if(q<=0&&m>.04)steige(this,pose,H,m*9);else this.vz=.7;
  return k}
 hinauf(dt,pose,H){
  this.yaw=this.ort.yaw;
  if(this.leiter(Math.min(1,(this.zT+=dt)/3.4),pose,H)>=1){this.zu='tut';this.tat=this.ziel.tat;this.tatT=0;this.ruest()}}
 hinab(dt,pose,H){
  this.yaw+=kl(dreh(this.yaw,this.ort.yaw),-dt*4,dt*4);
  if(this.leiter(1-Math.min(1,(this.zT+=dt)/2.8),pose,H)<=0){this.hoehe=0;this.los()}}
 tut(dt,pose,H){
  const o=this.ort,J=this.F.S.J,p=this.p;
  this.tatT+=dt;
  const b=this.befehl?.blick&&!this.redend?Math.atan2(J.p.x-p.x,J.p.z-p.z):null;
  const st=SITZT[this.tat],un=UNTEN[this.tat];
  if(this.wen)zuwenden(this,o.yaw,this.redend?Math.atan2(J.p.x-p.x,J.p.z-p.z):undefined,st&&/^sitz/.test(this.ziel?.ort)?AMSTAMM:this.raum,dt,un?2.3:st?1.9:3);
  else this.yaw+=kl(dreh(this.yaw,b??o.yaw),-dt*3,dt*3);
  // hinter dem Geschehen her: weit gewanderte Plaetze (Wache vor dem Spieler) bekommen einen neuen Weg
  if(this.befehl&&!this.redend&&typeof this.befehl.ort==='object'&&weit(p,this.heim.x+this.befehl.ort.x,this.heim.z+this.befehl.ort.z)>1.6&&!this.hoehe){this.neu=this.befehl;this.los();return}
  const tat=this.redend||this.wen>.5?st?'sitz':un?'boden':'steh':this.tat;
  (TATEN[tat]||TUN.steh)(this,pose,H,dt);
  if(un&&this.wen)kniehub(this,pose,dt);
  if(this.wen&&st&&/^sitz/.test(this.ziel?.ort))beinevorn(this,pose,o.yaw);
  if(!SITZT[this.tat])this.t.hoch=Math.max(this.t.hoch,this.hoehe);
  this.t.sitzH=SITZT[this.tat]&&o.h?o.h:this.sitz}
 // Fernweg m={ort(s),s,seite,v,lauf,last}: s Meter auf dem Weg, lauf: s waechst von selbst mit v, sonst setzt es, wer den Weg vorgibt;
 // seite: Meter daneben, last: mit Buendel
 marschiere(m){this.marschiert=m;this.zu='marsch';this.weg=[];this.hoehe=0;this.t.sitzH=null}
 // Ende des Fernwegs: von hier an gilt z (oder der Tagesplan)
 ankommen(z){
  const p=this.p;
  this.marschiert=null;this.zu='tut';this.tat='steh';this.tatT=0;
  this.ort={x:p.x-this.heim.x,z:p.z-this.heim.z,yaw:this.yaw};this.ziel={ort:this.ort,tat:'steh'};
  if(z)this.befehl=z}
 marsch(dt,pose,H){
  const m=this.marschiert,p=this.p;
  if(this.redend){this.yaw+=kl(dreh(this.yaw,this.redeYaw??this.yaw),-dt*3,dt*3);TUN.steh(this,pose,H);return}
  if(m.lauf&&!m.halt)m.s+=m.v*dt;
  const q=m.ort(m.s);
  // ein Stueck des Wegs geht uebers Wasser: seefahrer.js fuehrt ihn zum Boot und rudert
  let hin=null;
  if(m.see){const r=this.F.S.W.seefahrer?.mensch(this,m,q,dt,pose,H);if(r===true)return;hin=r||null}
  const x=hin?hin[0]:q.x+Math.cos(q.yaw)*m.seite,z=hin?hin[1]:q.z-Math.sin(q.yaw)*m.seite,e=Math.hypot(x-p.x,z-p.z);
  this.yaw+=kl(dreh(this.yaw,e>.25?Math.atan2(x-p.x,z-p.z):q.yaw),-dt*3,dt*3);
  this.vz=e>.05?Math.min(e/dt,m.v*(e>1.5?1.5:1)):0;
  p.x+=Math.sin(this.yaw)*this.vz*dt;p.z+=Math.cos(this.yaw)*this.vz*dt;
  if(e>6){p.x=x;p.z=z}
  if(m.last){H.R.set(-.10,1.22,.17);H.L.set(.10,1.00,.31);this.nutz.L=this.nutz.R=1;/* links stuetzt */this.halt(this,'R','buendel',[-.15,.25,-1])}}
 // ---- Gesten und Blick ----
 gesten(dt,pose,H){
  const{t}=this,h=t.sitzW>.5?(t.sitzH||.5)-.95:0;
  if(this.gruss>0){
   this.gruss-=dt;
   const q=ss(this.gruss,0,.3)*(1-ss(this.gruss,1.3,1.6)),links=t.wa&&t.wa!=='bogen';
   if(q>.1){const s=links?'L':'R';H[s].set(links?.30:-.30,1.45+h+.02*Math.sin(this.t0*9),.26);this.nutz[s]=1;this.greif[s]=null}}
  if(this.redend){
   const w=this.t0*1.3,a=.5+.5*Math.sin(w*.6);
   H.L.set(.19+.05*Math.sin(w),1.08+h+.10*a,.30+.05*Math.sin(w*.8));this.nutz.L=t.wa!=='bogen'||this.nutz.L;this.greif={};pose.kopf=[0,0,0];
   if(UNTEN[this.tat]){pose.lende=[.05,0,0];pose.brust=[.06,0,0]}}
  kehre(this,pose,H,dt);
  if(this.zu==='laeuft'&&this.ziel.tat==='holz'&&this.traegt)trage(this,H);
  gleite(this,this.gruss>0?'gruss':this.redend?'rede':this.zu+this.tat,dt);
  if(this.zu==='tut')this.traegt=this.tat==='sammel'}
 blicke(){
  const{t}=this,J=this.F.S.J,p=this.p,W=this.F.S.W,aug=(t.sitzW>.4?1.12:1.6)*this.o.gr;
  const auf=(x,y,z)=>b_.set(x-p.x,y-(p.y+aug),z-p.z).normalize();
  const d=J.an?weit(p,J.p.x,J.p.z):99,w=Math.abs(dreh(this.yaw,Math.atan2(J.p.x-p.x,J.p.z-p.z)));
  let b=null;
  if(d<(this.redend?6:this.achtet??3.4)&&(w<2||this.redend))b=auf(J.p.x,J.p.y+1.62-.66*J.hock,J.p.z);
  else if(this.zu==='tut'&&this.tat==='rede'&&this.zuhoerer){const q=this.partner.p;b=auf(q.x,q.y+1.55,q.z)}
  else if(this.zu==='tut'&&/^(sitz|ess|boden)/.test(this.tat)){
   const e=this.heim.erzaehler();
   b=e&&e!==this?auf(e.p.x,e.p.y+1.1,e.p.z):auf(this.heim.x,W.hoehe(this.heim.x,this.heim.z)+.5,this.heim.z)}
  if(b&&this.kehr)this.redend?blickzu(this,b):b.applyAxisAngle(OBEN,-this.kehr);
  t.o=b?{blick:b.clone()}:null}
 dinge(){
  const{t,F}=this;
  for(const s of['L','R'])t.punkt('vC'+s,this.hand[s],.85);
  for(const k in this.dg)this.dg[k].visible=false;
  if(t.weit)return;
  if(this.nah<45){
   const hole=n=>this.dg[n]??=F.S.Gr.griff(F.dingGeo(n));
   for(const s of['L','R']){const e=this.greif[s];if(e&&(t.hw?.[s]??0)>=.5)lege(this,t,s,e,hole,this.o.gr,this.yaw)}
   legeVorn(this,t,hole,this.o.gr,F.S.W)}
  if(t.w)t.w.visible=!t.weit&&this.nah<170}
 // Gespraech beginnt oder endet (Schnittstelle von Lb.sprich)
 wende(an){
  const J=this.F.S.J,p=this.p;
  this.redend=an?1:0;
  this.redeYaw=an?Math.atan2(J.p.x-p.x,J.p.z-p.z):undefined;
  if(an)this.wen=1;
  // wer gerade aufsteht oder sich setzt, macht das erst fertig
  if(an&&!/^(tut|marsch|auf|setzt)$/.test(this.zu))this.haelt();
  else if(!an&&this.zuvor){this.neu=this.zuvor;this.zuvor=null;this.los()}}
 haelt(){
  const p=this.p;
  this.zuvor=this.neu||this.ziel;this.zu='tut';this.tat='steh';this.weg=[];this.ort={x:p.x-this.heim.x,z:p.z-this.heim.z,yaw:this.yaw};this.ziel={ort:this.ort,tat:'steh'}}}

// ---------- Ein Lager: Plaetze, Wege, Plan ----------
export class Heim{
 constructor(S,id,o){
  this.S=S;this.id=id;this.menschen=new Map;this.plan=new Map;this.sitzt=null;
  Object.assign(this,o)}
 suche(ax,az,bx,bz,leute){return this.wege?this.wege.suche(ax,az,bx,bz,leute):[[bx,bz]]}
 andere(){return this.menschen.values()}
 erzaehler(){return this.sitzt}
 halteFrei(){}}
// Lager eines fremden Stamms
export class Stammlager extends Heim{
 constructor(S,L){
  super(S,L.id,{x:L.x,z:L.z,L});
  const O=this.orte={...L.orte};
  L.zelte.forEach((z,i)=>O['zelt'+i]=z);L.sitze.forEach((s,i)=>O['sitz'+i]=s);
  const h=O.holz;
  // Holz sammelt man am Rand, der dem Stoss am naechsten liegt, ein Stueck neben der Stelle, an der die Runde vorbeikommt
  const q=['rund0','rund1','rund2','rund3'].map(n=>O[n]).sort((a,b)=>Math.hypot(a.x-h.x,a.z-h.z)-Math.hypot(b.x-h.x,b.z-h.z))[0],l=Math.hypot(q.x,q.z);
  const seite=[1.5,-1.5].map(s=>({x:q.x-q.z/l*s,z:q.z+q.x/l*s,yaw:q.yaw}));
  this.holzrand=seite.find(o=>L.kreise.every(k=>Math.hypot(k[0]-o.x,k[1]-o.z)>k[2]+.5))||seite[0]}
 // g={V,mehr,ring} aus W.gross.von(id): Viertel einer gewachsenen Siedlung (viertel.js), null: keine
 grenzen(g){this.g=g;for(const k in this.orte)if(/V\d+_|^drauss|^ring|^feld/.test(k))delete this.orte[k];if(g){Object.assign(this.orte,g.mehr);for(const V of g.V)Object.assign(this.orte,orteVon(V))}this.wege=null;this.vp={}}
 ort(n){return typeof n==='object'?n:this.orte[n]||this.orte.tor}
 zelt(id){return'zelt'+(this.zelte?.[id]??0)}
 // Wege erst, wenn die Hindernisse des Lagers wirklich stehen, und neu nach jedem Umbau
 bereit(){
  const L=this.L;
  if(!L.an||L.gebaut===undefined||L.n>1)return false;
  if(this.stand!==L.gebaut||!this.wege){
   this.stand=L.gebaut;
   const mehr=sp=>{for(const s of L.sitze)if(s.boden||L.spieler)sp(this.x+s.x,this.z+s.z,.30);if(this.g)this.S.W.gross?.meide(this.id,sp)};
   if(this.wege)this.wege.baue();else this.wege=new LagerWege(this.S.W,{x:L.x,z:L.z,seite:Math.max(60,2*(Math.max(this.g?.ring||0,this.S.W.plaetze.find(p=>p.id===L.id)?.aussen||0)+6),2*Math.ceil((this.g?.weite||0)+2)),mehr})}
  return true}
 // wer beim Ausweichen an ein Zelt gedraengt wird, rutscht daran entlang
 // aus dem Kreis eines Hindernisses schieben und an seinem Rand entlang, zu der Seite, auf der das Ziel liegt
 halteFrei(p,ziel,s){
  const x=p.x-this.x,z=p.z-this.z;
  for(const[a,b,r]of this.g?[...this.L.kreise,...this.g.V.flatMap(V=>V.kreise)]:this.L.kreise){
   const e=Math.hypot(x-a,z-b);
   if(e>=r||e<.01)continue;
   const nx=(x-a)/e,nz=(z-b)/e,seite=(ziel[1]-p.z)*nx-(ziel[0]-p.x)*nz<0?-1:1;
   p.x=this.x+a+nx*r-nz*seite*s*.6;p.z=this.z+b+nz*r+nx*seite*s*.6;
   return}}}

// ---------- Alle Koerper dieses Teils ----------
export class Fremdleute{
 constructor(S){this.S=S;this.uhr=0;this.M=new Map;this.holT=0;this.dm={}}
 von(id){return this.M.get(id)||null}
 // Koerper holen und einer Person ein Zuhause geben. Hoechstens einer je TAKT, damit das Bild nicht stockt
 hole(d,heim,x,z,yaw){
  if(this.holT>0||!this.S.Ko.von(d.id)&&!this.S.Ko.platz())return null;
  const k=this.S.Ko.hol(d,x,z,yaw,this,d.stamm==='clan'?{}:{fremd:1});
  if(!k)return null;
  this.holT=TAKT;
  return this.nehme(k,heim)}
 nehme(k,heim){
  const P=new Mensch(this,k,heim);
  this.M.set(k.id,P);heim.menschen.set(k.id,P);
  return P}
 // S.Ko: der Koerper gehoert jetzt jemand anderem
 nimmt(k){const P=this.M.get(k.id);if(P)this.vergiss(P)}
 vergiss(P){P.loese();this.M.delete(P.name);P.heim.menschen.delete(P.name)}
 // Koerper ganz weg
 weg(P){const k=P.k;this.vergiss(P);this.S.Ko.weg(k)}
 // Die Buehne ist schon leer: nur noch die eigenen Listen
 leer(){
  for(const P of this.M.values()){P.raeume();P.heim.menschen.clear()}
  this.M.clear()}
 dingGeo(n){
  if(!DINGE[n])return this.S.Si.dingGeo(n);
  if(!this.dm[n]){const f=new Form;DINGE[n](f);this.dm[n]=f.geo()}
  return this.dm[n]}
 ding(n){
  const S=this.S,m=teil(this.dingGeo(n),S.mat,0,1,3);m.frustumCulled=true;S.K.S.add(m);return m}
 // Geraeusche der Arbeit: wie bei der eigenen Sippe
 beiSchlag(P){this.S.Si.beiSchlag(P)}
 beiSchab(P,v,r){this.S.Si.beiSchab(P,v,r)}
 beiZupf(P){this.S.Si.beiZupf(P)}
 beiWerk(...a){this.S.Si.beiWerk(...a)}
 beiFisch(P){
  const S=this.S,p=P.p,x=p.x+Math.sin(P.yaw)*1.25,z=p.z+Math.cos(P.yaw)*1.25;
  if(S.W.hoehe(x,z)>0)return;
  S.P.spritzer(x,0,z,.35);S.W.ring(x,z,.6);
  if(P.nah<40)S.ton.spiel('platsch',.25,{x,y:0,z},1.5)}
 // naechste Person zum Ansprechen, wie Sippe.naechste
 naechste(J){
  let b=null,bw=9;
  for(const P of this.M.values()){
   if(P.t.weit||P.hoehe||P.stumm||P.imBoot)continue;
   const w=gemeint(J,P,2.6);
   if(w<bw){bw=w;b=P}}
  return b}
 schritt(dt){this.uhr+=dt;this.holT-=dt}

 // ---- Belegschaft eines Stammlagers: H Stammlager, o: {leute, anfuehrer, tag, stunde, regen, kalt, rueckzug} ----
 plane(H,o){
  const VL=H.g?.V||[],kern=VL.length?o.leute.filter(d=>!VL[(d.vt||0)-1]):o.leute;
  H.zelte=zeltPlan(kern,H.L.zelte.length,o.anfuehrer);
  H.plan=tagesplan({id:H.id,stil:H.L.siedlung?H.L.stil:H.L.spieler?'clan':null,orte:H.orte,zelte:H.L.zelte.length,...o,leute:kern});
  for(const V of VL){const L=o.leute.filter(d=>d.vt===V.nr+1),M=platzPlan(L,V,H.vp),weg=new Set;Object.assign(H.vp,M);
   for(const d of L){const m=M[d.id];let z=viertelTag(d,V,{h:o.stunde,tag:o.tag,regen:o.regen,kalt:o.kalt,gefahr:o.rueckzug>0,felder:H.g.felder,...m});H.zelte[d.id]=m.zelt.slice(4);if(o.rueckzug>1)z={ort:m.zelt,tat:'schlaf'};
    if(z.tat!=='schlaf'&&(weg.has(z.ort)||z.ort.startsWith('ring')&&[...H.plan.values()].some(q=>q.ort===z.ort))){const e=ersatz(V,z.ort,H.g.felder).find(e=>!weg.has(e[0])&&![...H.plan.values()].some(q=>q.ort===e[0]));z=e?{ort:e[0],tat:e[1]}:{ort:m.platz,tat:m.platz.startsWith('sitz')?'sitz':'boden'}}
    weg.add(z.ort);H.plan.set(d.id,z)}}
  // Baustelle: drei bis sechs packen an
  const W=this.S.W;if(H.L.siedlung&&o.stunde>=8&&o.stunde<18&&!o.regen&&!o.rueckzug&&W.gross?.baustelle(0,H.id)){const L=o.leute.filter(d=>istErwachsen(d)&&stufe(d)!=='alt'&&!d.krank&&H.plan.get(d.id)?.tat!=='wache').sort((a,b)=>a.id<b.id?-1:1);
   for(let i=0;i<(L.length>8?6:3)&&L[i];i++){const b=W.gross.baustelle(i,H.id);if(!b)break;H.orte[b.k]={...b,x:b.x-H.x,z:b.z-H.z};H.plan.set(L[i].id,{ort:b.k,tat:b.tat})}}
  let e=null;
  for(const[id,z]of H.plan){
   const P=H.menschen.get(id);
   if(!P)continue;
   if(z.tat==='erzaehl'&&P.zu==='tut'&&P.tat==='erzaehl')e=P;
   P.partner=null;
   if(z.tat==='rede'){
    const wo=z.ort.slice(0,-1),q=[...H.plan].find(([i,y])=>i!==id&&y.tat==='rede'&&y.ort.slice(0,-1)===wo);
    P.seite=z.ort.endsWith('b')?1:0;P.partner=q&&H.menschen.get(q[0])||null}}
  H.sitzt=e}
 // Koerper kommen und gehen, alle TAKT Sekunden. d: Entfernung des Spielers; sofort: ohne Ruecksicht darauf, ob man es sieht (Laden, Zeitsprung)
 belege(H,leute,d,sofort=false){
  if(d>FORT){for(const P of[...H.menschen.values()])this.weg(P);return}
  const da=new Set(leute.map(q=>q.id));
  for(const P of[...H.menschen.values()]){
   if(P.d.tot||P.d.nieder!=null){this.vergiss(P);continue}
   // aufgebrochen, umgezogen: zum Tor hinaus, dann weg
   if(!da.has(P.name)){
    if(P.nah>FERN||P.drin&&(P.nah>60||P.geht)||P.marschiert&&(P.marschiert.s>12&&this.ungesehen(P.p)||P.marschiert.s>=P.geht.laenge-1))this.weg(P);
    else if(!P.geht)this.hinaus(P,H);
    else if(P.zu==='tut'&&P.ziel===P.befehl){const w=P.geht;P.marschiere({ort:q=>stelleAuf(w,q),s:0,seite:P.nr%3-1,v:1.5,lauf:1})}
    continue}
   if(P.geht){P.geht=null;P.befehl=null;if(P.marschiert)P.ankommen(null)}
   // aelter geworden: anderes Aussehen, sobald niemand hinsieht
   if(P.gr0!==P.d.gr){P.gr0=P.d.gr;P.o.gr=wachse(P.t,P.d);P.o.v=tempo(P.d)}
   if(P.bild!==bildArt(P.d)&&!P.redend&&(P.drin||P.nah>60))this.weg(P)}
  if(d>HOL)return;
  // Wachen zuerst, dann die Erwachsenen. Schlafende brauchen keinen Koerper
  const rang=q=>(H.plan.get(q.id)?.tat==='wache'?0:2)+(istErwachsen(q)?0:1);
  for(const q of[...leute].sort((a,b)=>rang(a)-rang(b))){
   if(H.menschen.has(q.id))continue;
   const k=this.S.Ko.von(q.id);
   // aus dem Kampf zurueckgegeben: dort weitermachen, wo der Koerper steht
   if(k){if(k.wer?.frei===true&&k.t.lieg==null)this.S.Ko.gib(k,this);if(k.wer===this&&!this.M.has(k.id)){if(k.t.lieg==null)this.nehme(k,H);else if(!k.t.steht)this.S.aufstehen(k.t,2.6)/* ihm hat jemand geholfen */}continue}
   const z=H.plan.get(q.id);
   if(!z||z.tat==='schlaf')continue;
   // weit genug weg darf jemand einfach dasitzen, naeher kommt man aus dem Zelt
   const o=H.ort(z.ort),frei=sofort||d>FERN-WEITE;
   const an=frei?o:H.ort(H.zelt(q.id)),x=H.x+(frei?o.x:an.tuer[0]),y=H.z+(frei?o.z:an.tuer[1]);
   const P=this.hole(q,H,x,y,an.yaw);
   if(!P)return;
   if(frei)P.stelle(z);else{P.soll=P.neu=z;P.komm()}
   return}}
 // durch das Tor und den Talweg entlang, bis niemand mehr hinsieht
 hinaus(P,H){
  const w=H.L.siedlung?null:this.S.W.wegTal(H.id,'clan'),q=w?.p[0],t=H.orte.tor;
  P.geht=w||{p:[[H.x+t.x,H.z+t.z],[H.x+t.x*3,H.z+t.z*3]],laenge:30};
  P.achtet=undefined;
  P.befehl={ort:q?{x:q[0]-H.x,z:q[1]-H.z,yaw:t.yaw}:t,tat:'steh',eile:1.1}}
 // alles an seinen Platz, etwa nach langem Schlaf
 richte(H){
  for(const P of[...H.menschen.values()]){
   const z=H.plan.get(P.name);
   if(!z||P.befehl||P.redend)continue;
   if(z.tat==='schlaf')this.weg(P);else P.stelle(z)}}}
