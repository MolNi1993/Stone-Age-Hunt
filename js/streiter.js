// Menschen, die der Teil krieger fuehrt: Laeufer (wer nur geht: Kinder und Alte auf dem Weg ins Zelt) und Streiter (wer kaempft).
// Ein Streiter hat einen Koerper, eine Huelle (Kaempfer), eine Bewegung (Kampfart) und einen Zustand zu; jeder Zustand ist eine Methode.
// Gefecht (gefecht.js) entscheidet, wer wen angreifen darf und wann es vorbei ist. Hier steht, was einer daraus macht.
import {istErwachsen} from './personen.js';import {ruestSchmuck} from './schmuck.js';import {T,U} from './kern.js';
import {Kaempfer,Kampfart,BEWEGUNG,BOGENDREH,istSpieler} from './kampf.js';import {TAFEL} from './stammtafel.js';import {haenge,loslassen} from './klettern.js';
const V=T.Vector3,kl=T.MathUtils.clamp,zf=(a,b)=>a+Math.random()*(b-a);
export const dw=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
export const weit=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

// weite: Reichweite des Hiebs, ab: von hier an wird ausgeholt, ring: Abstand beim Umkreisen
export const WAFFEN={
 speer:{art:'stich',weite:2.6,ab:2.2,ring:3.6,schaden:26,typ:'speer',wucht:.7,ton:'stich_speer'},
 keule:{art:'keule',weite:1.9,ab:1.55,ring:3.1,schaden:29,typ:'keule',wucht:1,ton:'hieb_keule'},
 axt:{art:'keule',weite:1.8,ab:1.45,ring:3.1,schaden:27,typ:'axt',wucht:.8,ton:'hieb_keule'}};
const PFEIL=23,WURF=36,FERN=[18,30];
// Eigenart der Staemme: kraft Faktor auf jeden Treffer, lauf Tempo, pause zwischen Angriffen, block Neigung zum Abwehren, fern Schussweite,
// ruf Kriegsruf beim Ansturm, ich Faktor auf Treffer gegen den Spieler, raub derselbe beim Ueberfall auf das Lager der Sippe. kraft und pause sind so gemessen, dass Kaempfe mit Koerpern ausgehen wie die gerechneten (kriegermass5.js)
const STIL={
 clan:{kraft:1.12,lauf:5.0,pause:[1.4,2.6],block:.42,fern:FERN,ruf:.25,ring:0},
 raben:{kraft:1.06,lauf:5.1,pause:[1.4,2.6],block:.26,fern:[20,30],ruf:.15,ring:0,ich:1.45},
 baeren:{kraft:1,lauf:5.4,pause:[1.7,2.9],block:.36,fern:FERN,ruf:.75,ring:-.2,sturm:1,ich:1.55},
 otter:{kraft:.84,lauf:5.0,pause:[1.9,3.2],block:.44,fern:FERN,ruf:.2,ring:.8,wurf:1,ich:.82,raub:.95},
 // Weites Land
 luchse:{kraft:1.02,lauf:5.2,pause:[1.4,2.5],block:.30,fern:[20,30],ruf:.10,ring:.3,ich:1.4},
 fuechse:{kraft:.98,lauf:5.5,pause:[1.3,2.4],block:.26,fern:FERN,ruf:.15,ring:.5,ich:1.35},
 adler:{kraft:1.04,lauf:5.2,pause:[1.5,2.6],block:.40,fern:FERN,ruf:.45,ring:0,wurf:1,ich:1.4},
 kraniche:{kraft:.82,lauf:5.0,pause:[2.0,3.3],block:.42,fern:FERN,ruf:.15,ring:.8,wurf:1,ich:.8},
 biber:{kraft:.96,lauf:4.7,pause:[1.9,3.1],block:.48,fern:FERN,ruf:.2,ring:.2,ich:1.1},
 wisente:{kraft:1.02,lauf:5.5,pause:[1.7,2.8],block:.32,fern:FERN,ruf:.8,ring:-.2,sturm:1,ich:1.5},
 woelfe:{kraft:1.05,lauf:5.6,pause:[1.3,2.4],block:.28,fern:FERN,ruf:.5,ring:-.1,sturm:1,ich:1.5},
 steinboecke:{kraft:1.0,lauf:5.0,pause:[1.7,2.8],block:.46,fern:FERN,ruf:.3,ring:0,ich:1.3}};
// Schwierigkeit 0..2: Schaden am Spieler, Streuung der Pfeile auf ihn, Pausen, Tempo des Ausholens
export const GRAD=[{schaden:.40,streu:.050,pause:1.5,holt:.68,zugleich:1},{schaden:.60,streu:.032,pause:1,holt:.84,zugleich:2},{schaden:.62,streu:.026,pause:.92,holt:.94,zugleich:3}];

// Doppelhieb und Ausfallschritt gegen den Spieler je Schwierigkeit
const DOPPEL=[0,.24,.36];
export const zahlAus=id=>parseInt(id.replace(/\D/g,''))||id.length*7+id.charCodeAt(0);
// Welche Waffe jemand nimmt; i: Platz in der Gruppe, damit nie alle dasselbe tragen
export function waffeFuer(d,i=zahlAus(d.id)){
 const L=TAFEL[d.stamm]?.waffen;if(L)return L[i%L.length];
 if(d.stamm==='raben')return i%3===2?'axt':'bogen';
 if(d.stamm==='baeren')return i%3===2?'axt':'keule';
 if(d.stamm==='otter')return'speer';
 if(d.amt==='jagd')return'bogen';
 if(d.amt==='kampf')return'speer';
 if(d.amt==='steinschlag')return'axt';
 return['speer','keule','bogen'][i%3]}

// ---------- Ausweichen: gemeinsame Zwischenwerte statt neuer Objekte je Bild ----------
const R={ax:0,az:0,x:0,z:0,vor:0,p:null,r:0};
function weiche(x,z,r){
 const ex=x-R.x,ez=z-R.z,l=Math.hypot(ex,ez)+.01;
 if((ex*R.ax+ez*R.az)/l<.1)return;
 const q=ex*R.az-ez*R.ax;
 if(Math.abs(q)>r+.5)return;
 const k=1.5*(1.3-Math.min(1.2,Math.max(0,l-r)/(R.vor+.8)))*(q>0?-1:1),a=R.ax;
 R.ax+=R.az*k;R.az-=a*k}
const weicheFels=q=>{if(q.r>.55)weiche(q.x,q.z,q.r*.74)};
function raus(x,z,r){
 const p=R.p,ex=p.x-x,ez=p.z-z,l=Math.hypot(ex,ez),e=r+R.r;
 if(l<e&&l>1e-4){p.x=x+ex/l*e;p.z=z+ez/l*e}}
const rausFels=q=>{if(q.r>.55)raus(q.x,q.z,q.r*.74)};
const B={ax:0,az:0,ux:0,uz:0,l:0,frei:true};
const baum=(x,z,r)=>{const s=(x-B.ax)*B.ux+(z-B.az)*B.uz;if(s>.4&&s<B.l-.3&&Math.abs((x-B.ax)*B.uz-(z-B.az)*B.ux)<r+.12)B.frei=false};
// freie Schusslinie von a nach b (Punkte mit x und z)? h: Hoehe am Ziel, die ueber eine Wand hinweg zu sehen sein muss
export function freieBahn(S,a,b,wer,h){
 B.ax=a.x;B.az=a.z;const dx=b.x-a.x,dz=b.z-a.z,l=B.l=Math.hypot(dx,dz)||1;B.ux=dx/l;B.uz=dz/l;B.frei=true;
 for(let s=2;s<l&&B.frei;s+=4)S.W.stamm(a.x+B.ux*s,a.z+B.uz*s,2.6,baum);
 for(const q of S.W.sperren)if(B.frei&&!q.pers&&q[2]>.7&&Math.abs(q[0]-a.x)<l+4&&Math.abs(q[1]-a.z)<l+4)baum(q[0],q[1],q[2]-.1);
 if(B.frei&&S.W.wall?.deckt(a,b,h))return false;
 if(B.frei&&wer){
  for(const w of S.kaempfer)if(w!==wer&&w.partei===wer.partei&&!w.tot)baum(w.p.x,w.p.z,.42);
  if(wer.partei==='clan'&&S.J.an)baum(S.J.p.x,S.J.p.z,.65);
  if(S.gaeste)for(const j of S.gaeste)if(j.partei===wer.partei&&j.leben>0)baum(j.p.x,j.p.z,.65)}
 return B.frei}

const _z=new V,KOPF=1.5;
export class Laeufer{
 // K_: der Teil krieger; P: Person der Sippe oder k: Koerper aus S.Ko
 constructor(K_,d,t,{P=null,k=null}={}){
  Object.assign(this,{K_,S:K_.ctx.S,d,t,P,k,id:d.id,zu:'steh',zt:0,vz:0,schub:0,durch:false,fest:false,yaw:t.g.rotation.y,denkT:Math.random()*.3,weg:null,wegN:0,wx:0,wz:0,hinaus:0,zx:null,zz:0,tempo:0,blick:{blick:null},bl:new V,takt:Math.random()*9});
  t.wq=null;t.nach=null;t.pol=undefined;t.sitzH=null;t.hoch=0;
  if(P)this.S.Si.dienst(P,(_,dt)=>this.schritt(dt));else{t.lodA=1;t.tu=dt=>this.schritt(dt)}
  t.nach=null;t.o=this.blick}
 get p(){return this.t.g.position}
 setze(zu){
  if(this.zu===zu)return this;
  // noch im Eingang zurueckgerufen: wieder verwundbar
  if(this.zu==='insZelt'&&zu!=='drin'){this.rein=0;if(this.h&&this.h.nurVon===this.h)this.h.nurVon=null}
  this.zu=zu;this.zt=0;this.zx=null;this.weg=null;this.umw=null;this.durch=false;this.fest=false;return this}
 schritt(dt){
  this.zt+=dt;this.takt+=dt;
  if((this.denkT-=dt)<=0){this.denkT=zf(.2,.32);this.denke()}
  this.vz=0;
  if(this.oben&&this.zu!=='turm'&&this.zu!=='steigt'){this.hinab(dt);this.ruecke(dt);return}
  if(this.hinaus>0)this.tritt(dt);else this[this.zu](dt);
  if(!this.imBoot)this.ruecke(dt)}
 // Zu wem er haelt: Dessen Tor oeffnet sich ihm
 get partei(){return this.P?'clan':this.h?.partei||this.d.stamm}
 // erst um Palisaden herum oder durch das Tor (befestigung.js), dann um alles, was im Lager steht
 denke(){
  if(this.zx===null)return;
  const u=this.umw=this.S.W.wall?.umweg(this.p.x,this.p.z,this.zx,this.zz,this.partei)||null;
  this.bahn(u?u[0]:this.zx,u?u[1]:this.zz)}
 // vom Wachturm herunter
 hinab(dt){
  const o=this.wacht,q=Math.min(1,(this.abT=(this.abT||0)+dt)/2.3);
  if(!o){this.oben=Math.max(0,this.oben-dt*6);if(!this.oben)this.durch=false;return}
  this.durch=true;this.aufLeiter(o,1-q);
  if(q>=1){this.oben=0;this.abT=0;this.durch=false;this.K?.ende();loslassen(this.t)}}
 // auf der Leiter eines Postens, q 0 unten bis 1 oben; von: wo er angefasst hat
 aufLeiter(o,q,von=null){
  const p=this.p,W=this.S.W,z=W.wall.aufSprosse(o,q,o,von);p.x=z.x;p.z=z.z;this.oben=Math.max(.01,z.y-W.hoehe(z.x,z.z));
  if(q<1){this.yaw=z.yaw;this.klimmt(o.art,q)}else if(this.t.sprosse){this.K?.ende();loslassen(this.t)}}
 // Haende und Fuesse an die Sprossen
 klimmt(art,k){const K=this.K;if(K&&K.art!=='klettern'){if(K.art)K.raeume();K.beginne('klettern')}haenge(this.t,art,k,V)}
 // Umweg ueber das Raster des Lagers, sobald etwas im Weg steht
 bahn(x,z){
  const p=this.p,A=this.K_.raster(p.x,p.z);
  if(!A||!A.in(p.x,p.z)||!A.in(x,z)||A.sicht(A.z(p.x,p.z),A.z(x,z))){this.weg=null;return}
  if(!this.weg||Math.hypot(x-this.wx,z-this.wz)>2.2||--this.wegN<0){this.weg=A.suche(p.x,p.z,x,z);this.wx=x;this.wz=z;this.wegN=7}}
 // auf der Stelle drehen
 wende(dt,w,v=4.5){const d=dw(this.yaw,w);this.yaw+=kl(d,-dt*v,dt*v);return Math.abs(d)}
 // hoechstens mit Tempo vm auf (x,z) zu, um alles herum, was im Weg steht. Liefert den Abstand
 lenke(dt,x,z,vm,halt=.25){
  const S=this.S,p=this.p,W=S.W,e=Math.hypot(x-p.x,z-p.z);
  this.zx=x;this.zz=z;
  if(e<halt)return e;
  const u=this.umw;let tx=u?u[0]:x,tz=u?u[1]:z,rest=u?9:e;const L=this.weg;
  if(u&&Math.hypot(tx-p.x,tz-p.z)<.6)this.denkT=0;
  if(L){
   while(L.length>1&&Math.hypot(L[0][0]-p.x,L[0][1]-p.z)<.75)L.shift();
   if(L.length>1){tx=L[0][0];tz=L[0][1];rest=9}}
  const l=Math.hypot(tx-p.x,tz-p.z)||1;
  R.ax=(tx-p.x)/l;R.az=(tz-p.z)/l;R.x=p.x;R.z=p.z;R.vor=1.1+this.tempo*.4;
  const fx=Math.sin(this.yaw),fz=Math.cos(this.yaw);
  W.stamm(p.x+fx*R.vor*.6,p.z+fz*R.vor*.6,R.vor+.8,weiche);
  W.felsNah(p.x,p.z,6,weicheFels);
  if(!L)for(const q of W.sperren)if(!q.pers&&Math.abs(q[0]-p.x)<5&&Math.abs(q[1]-p.z)<5&&Math.hypot(q[0]-x,q[1]-z)>q[2]+.2)weiche(q[0],q[1],q[2]);
  // die eigenen Leute kennen die Fallen
  if(this.P){const f=this.K_.falleNah(p);if(f&&f.d<6&&Math.hypot(f.x-x,f.z-z)>f.r+.2)weiche(f.x,f.z,f.r)}
  // um andere Leute, Liegende und den Spieler herum
  let eng=1;
  for(const q of S.leute){
   if(q===this.t||q.weit)continue;
   const o=q.g.position,ex=o.x-p.x,ez=o.z-p.z,d=Math.hypot(ex,ez);
   if(d<1.5&&d>.01){weiche(o.x,o.z,q.lieg!=null?.5:.28);if(q.lieg==null&&(ex*fx+ez*fz)/d>.6)eng=Math.min(eng,kl((d-.5)/.7,.15,1))}}
  if(S.J.an&&weit(S.J.p,p)<1.7)weiche(S.J.p.x,S.J.p.z,.35);
  const a=Math.atan2(R.ax,R.az),dy=dw(this.yaw,a);
  this.yaw+=kl(dy,-dt*6.2,dt*6.2);
  let v=vm*kl(1.3-Math.abs(dy)*.9,.12,1)*eng;
  v=Math.min(v,(rest-halt*.6)*2.6+.35);
  const n=W.normale(p.x,p.z,_z);v*=kl(1+(n.x*fx+n.z*fz)*.5,.6,1.05);
  this.vz=v*this.lahm();
  return e}
 lahm(){return 1}
 // Tempo angleichen, schieben, nicht durch Staemme, Felsen, Zelte und Leute
 ruecke(dt){
  const{t,S}=this,p=this.p,W=S.W,h=W.hoehe(p.x,p.z),nass=kl(-h/1.1,0,1);
  const z=this.vz*(1-.55*nass);
  t.v+=kl(z-t.v,-12*dt,8*dt);if(!z&&Math.abs(t.v)<.03)t.v=0;
  this.tempo=t.v;
  const v=t.v+this.schub,x0=p.x,z0=p.z;this.schub=0;
  p.x+=Math.sin(this.yaw)*v*dt;p.z+=Math.cos(this.yaw)*v*dt;
  // Ausfallschritt zur Seite
  if(this.querT>0){this.querT-=dt;const q=this.quer*Math.min(1,this.querT/.12)*dt;p.x+=Math.cos(this.yaw)*q;p.z-=Math.sin(this.yaw)*q}
  if(!this.durch){
   R.p=p;R.r=0;if(S.J.an&&!S.J.schw&&S.J.leben>0)raus(S.J.p.x,S.J.p.z,this.F===S.J?1:.72);
   // Gegner bleiben eine Armlaenge auseinander, sonst stecken sie beim Hieb ineinander
   const g=this.F?.T;
   for(const q of S.leute)if(q!==t&&!q.weit&&q.lieg==null){
    const o=q.g.position,ex=p.x-o.x,ez=p.z-o.z,l=Math.hypot(ex,ez);
    const m=q===g?1.05:.62;
    if(l<m&&l>1e-3){const s=(m-l)*Math.min(1,dt*(q===g?16:9));p.x+=ex/l*s;p.z+=ez/l*s}}
   // Festes zuletzt, sonst schieben Leute einander in Zelt oder Baum
   R.r=.26;W.stamm(p.x,p.z,2,raus);R.r=.24;W.felsNah(p.x,p.z,6,rausFels);R.r=.04;
   for(const q of W.sperren)if(!q.pers&&Math.abs(q[0]-p.x)<5&&Math.abs(q[1]-p.z)<5)raus(q[0],q[1],q[2]);
   W.halte(p)}
  // steht er trotz Vorsatz still, sucht er einen neuen Weg
  this.stau=this.vz>.8&&Math.hypot(p.x-x0,p.z-z0)<this.vz*dt*.25?(this.stau||0)+dt:0;
  if(this.stau>.7){this.stau=0;this.wegN=0;this.yaw+=(Math.random()<.5?-1:1)*.9}
  t.hoch=this.oben||Math.max(0,-1.08-W.hoehe(p.x,p.z));
  t.g.rotation.y=this.yaw}
 seh(q,h=1.5){
  if(!q){this.blick.blick=null;return}
  const p=this.p;this.blick.blick=this.bl.set(q.x-p.x,(q.y??p.y)+h-(p.y+1.55),q.z-p.z).normalize()}

 // ---- Zustaende, die auch Kinder und Alte brauchen ----
 steh(){}
 // zur Tuer, hinein, weg. tuer: {x,z,innen:[x,z]} in der Welt
 insZelt(dt){
  const o=this.tuer;
  if(!this.rein){
   // im Eingang trifft ihn nichts mehr, sonst laege er mitten in der Zeltwand
   if(this.lenke(dt,o.x,o.z,this.eile??3,.35)<.6){this.rein=.01;if(this.h)this.h.nurVon=this.h}
   return}
  this.durch=true;this.rein+=dt;
  this.wende(dt,Math.atan2(o.innen[0]-this.p.x,o.innen[1]-this.p.z),6);this.vz=1.1;this.t.hocke=Math.min(.5,this.rein);
  if(this.rein>1.15||weit(this.p,{x:o.innen[0],z:o.innen[1]})<.35)this.verschwinde()}
 verschwinde(){
  const t=this.t;this.rein=0;t.hocke=0;t.v=0;t.weit=true;t.g.visible=false;if(t.w)t.w.visible=false;
  this.setze('drin')}
 drin(){}
 // wieder heraus: tritt geduckt durch die Oeffnung. gleich: steht schon davor, weil der Koerper zurueckgegeben wird
 heraus(gleich=false){
  const t=this.t,o=this.tuer;
  if(!t.weit||!o)return;
  this.hinaus=gleich?0:1.5;
  this.p.x=gleich?o.x:o.innen[0];this.p.z=gleich?o.z:o.innen[1];this.yaw=Math.atan2(o.x-o.innen[0],o.z-o.innen[1]);t.g.rotation.y=this.yaw;
  t.weit=false;t.g.visible=true;if(t.w)t.w.visible=true;
  if(this.h&&this.h.nurVon===this.h)this.h.nurVon=null;
  this.setze('steh')}
 // erst durch die Oeffnung, dann das, was der Zustand verlangt
 tritt(dt){
  const o=this.tuer;
  this.durch=true;this.hinaus-=dt;this.wende(dt,Math.atan2(o.x-o.innen[0],o.z-o.innen[1]),6);this.vz=2;this.t.hocke=Math.min(.45,weit(this.p,o)*.5);
  if(weit(this.p,o)<.25||this.hinaus<=0){this.hinaus=0;this.durch=false;this.t.hocke=0}}
 // wohin: {x,z} oder pfad {ort(s),s}: rueckwaerts den Weg hinauf bis s=0
 zieleWeg(){
  const w=this.pfad;if(!w){this.wohin??={x:this.p.x+40,z:this.p.z};return}
  this.wohin??={x:0,z:0};
  let o=w.ort(Math.max(0,w.s));
  for(let i=0;i<8&&Math.hypot(o.x-this.p.x,o.z-this.p.z)<5&&w.s>0;i++){w.s-=2.5;o=w.ort(Math.max(0,w.s))}
  this.wohin.x=o.x;this.wohin.z=o.z}
 // gerettet: langsam ans Feuer
 humpelt(dt){this.seh(null);this.zieleWeg();this.lenke(dt,this.wohin.x,this.wohin.z,.95,.5)}
 // fuehrt den Koerper nicht mehr
 los(){
  const{t,P}=this;if(this.oben&&!this.wacht)this.oben=t.hoch=0;if(this.oben){this.p.x=this.wacht.leiter.x;this.p.z=this.wacht.leiter.z;this.oben=0;t.hoch=0}t.o={};t.hocke=0;t.wq=null;
  if(P)this.S.Si.frei(P);else if(t.tu)t.tu=null}}

export class Streiter extends Laeufer{
 constructor(K_,d,t,o={}){
  super(K_,d,t,o);
  const S=this.S,clan=K_.ctx.St.mensch(d.stamm);// Leute, die ein Mensch fuehrt
  Object.assign(this,{stil:STIL[d.stamm]||STIL.clan,G:null,s:null,dabei:false,F:null,marke:null,mT:0,pause:zf(.4,1.6),dreh:Math.random()<.5?-1:1,kreisT:0,rueckT:0,weichT:0,blindT:0,duckT:0,deckT:0,huete:false,frei:false,seitT:0,neu:null,wurf:0,um:0,alt:null,bogner:false,stueck:null,ruhigT:0});
  const h=this.h=new Kaempfer(S,{t,d,partei:o.partei||d.stamm,leben:Math.max(1,d.leben),nieder:clan?1:0,
   beiTreffer:(w,n,zone,von)=>K_.getroffen(this,n,zone,von),beiTod:(w,zone,von)=>K_.faellt(this,von)});
  this.vorWa=t.wa||null;
  h.max=d.max||100;h.kopf=this;h.K=this.K=new Kampfart(t);
  // wer sonst Haeute schabt oder Steine schlaegt, kaempft nicht wie eine Kriegerin
  this.geuebt=!clan||d.amt==='kampf'||d.amt==='jagd';
  this.kraft=(.7+.6*(d.kraft??.5))*this.stil.kraft*(this.geuebt?1.06:.86);
  this.zielP=()=>this.F?this.F.p:null;
  if(!clan&&d.amt==='kampf'&&istErwachsen(d)){if(!t.ruest?.length)ruestSchmuck(t,'leder',S.mat);h.panzer=.78}
  S.kaempfer.push(h)}
 // Waffe in die Hand; was die Person vorher trug, kommt bei los() zurueck
 ruest(art){
  const{t,S}=this;
  if(this.P&&!this.alt){this.alt={w:t.w,wa:t.wa,sehne:t.sehne};if(t.w)t.w.visible=false;t.w=null;t.wa=null;t.sehne=null}
  if(t.wa!==art)S.bewaffne(t,art);
  if(art==='bogen')this.bogner=true;
  if(this.stil.wurf&&art==='speer')this.wurf=1}
 zieh(art){this.neu=art;this.K.beginne('griff')}
 lahm(){return(this.h.lahm?.66:1)*(this.zaeh??1)}
 lebt(){return this.h.leben/this.h.max}
 schritt(dt){
  const{K,t,h}=this;
  this.pause-=dt;
  const war=K.art,was=K.schritt(dt);
  if(was==='wirkt')this.wirkt();else if(was==='fertig')this.fertig(war);
  // Graben und Dornen halten auf, der Verhau sticht Gegner und wird dabei niedergetreten
  const g=this.oben?null:this.S.W.wall?.gelaende(this.p.x,this.p.z);this.zaeh=g?.bremst??1;
  if(g?.sticht&&!this.S.W.wall.kennt(g.s,this.partei)){this.S.W.wall.tritt(g,dt);if((this.stichT=(this.stichT||0)-dt)<0){this.stichT=.8;h.schaden(g.sticht*.8,'falle',null);if(h.tot)return}}
  // wer aus dem Nahkampf heraus etwas anderes tut, laesst den Schild wieder sinken
  if(K.art==='block'&&this.zu!=='nah'&&(this.blockT-=dt)<0)K.ende();
  super.schritt(dt);
  h.v=Math.abs(t.v)}
 denke(){
  super.denke();
  const ka=this.K.art;
  // Leiter oder Stamm liegen am Boden, die Leiter ist zu Ende: Haende wieder frei
  if((ka==='schultern'||ka==='tragen')&&this.last?.zu!=='getragen'||ka==='klettern'&&!this.t.sprosse)this.K.ende();
  if(ka==='taumel'||this.zu==='steigt')return;
  if(this.dabei&&this.G&&!this.G.aus){if(this.zu==='turm')this.sucheOben();else if(this.zu!=='stellt')this.waehle();this.duck()}
  else if(this.F&&(this.F.tot||this.F.leben<=0||weit(this.F.p,this.p)>40))this.F=null}
 bereit(){if(!this.K.art&&this.t.wa)this.K.beginne('bereit',{ziel:this.zielP,hoch:1.15})}
 locker(){if(this.K.art==='bereit')this.K.ende()}

 // ---- Ziel ----
 waehle(){
  const{G,S}=this,J=S.J,p=this.p,ruft=G.ruftZu(this);let b=null,bs=1e9;
  // auf dem Wehrgang: den Schuss oder Stein erst zu Ende bringen
  if(this.zu==='lauert'&&/^(bogen|wurf|stemmen)$/.test(this.K.art)&&this.F&&!this.F.tot)return;
  // Hinten am Rammbock des Spielers: loslassen nur, wenn einer auf unserer Seite der Wand herankommt
  const br=this.last?.wer[0]?.ich&&S.W.sturm?.brief(this);if(br&&!G.L.some(o=>o.s!==this.s&&o.dabei&&weit(o.p,p)<3.2&&!S.W.wall.trennt(p,o.p))){this.lass();this.br=br;this.setzeKampf('bricht');return}
  const fern=this.t.wa==='bogen';
  for(const o of G.L){
   if(o.s===this.s||!o.dabei||o.t.weit)continue;
   // wer die Zelte huetet, laeuft nicht hinaus, solange vorn noch jemand steht
   if(this.huete&&G.vorn&&o.F!==this.h&&weit(o.p,this.post)>5.5)continue;
   const d=weit(o.p,p);let q=(o.oben&&!fern?40:0)+d+(o.um-(o.h===this.F?1:0))*(fern?1:2.4)-(o.h===this.F?2.2:0);
   // wer einen Bedraengten der eigenen Seite angreift, geht vor
   if(o.F?.kopf&&o.F.kopf.lebt()<.4&&d<12)q-=3.5;
   // im eigenen Lager gilt das auch fuer den Spieler, sobald ihn zwei bedraengen oder er verletzt ist
   if(G.heim&&this.s===G.ich&&o.F===J&&d<18&&(G.ichUm>1||J.leben<J.maxLeben*.7))q-=5;
   if(fern&&d<5)q-=4;
   if(ruft&&weit(o.p,ruft.p)>10)continue;
   if(q<bs){bs=q;b=o.h}}
  for(const j of S.gaeste?[J,...S.gaeste]:[J])if(G.gegenIch(this,j)){
   const d=weit(j.p,p),q=(j.turm&&!fern?30:0)+d+(G.um.get(j)||0)*(fern?1.2:2.4)-(this.F===j?2.4+G.zugleich:0)-(this.sauer>0?5:this.sauer<0?-7:0)-1.5;
   if(q<bs){bs=q;b=j}}
  if(this.sauer)this.sauer=this.sauer>0?Math.max(0,this.sauer-.26):Math.min(0,this.sauer+.26);
  // Raubtiere im Lager oder am Zug
  if(this.K_.ctx.St.mensch(this.h.partei))for(const w of S.tiere)if(!w.tot&&/angriff|sprung|schlag|kreisen/.test(w.zu)){const d=weit(w.p,p);if(d<14&&d-3<bs){bs=d-3;b=w}}
  if(b!==this.F){this.lass();this.F=b;if(this.K.art==='bogen')this.K.ende()}
  const F=this.F;
  if(!F)return;
  const d=weit(F.p,p);
  // Holz dazwischen? Und bedraengt ist nur, wer den Gegner auf der eigenen Seite der Wand hat
  const M=S.W.wall,zu=M?.trennt(p,F.p);this.eng=d<2.6&&!zu;
  // Eine Leiter an der Wand ist dringender als der Gegner drei Schritte weiter: der Naechste laeuft hin, der selbst nicht bedraengt ist
  if(this.s==='b'&&!this.marke&&!this.huete&&!this.eng){const l=S.W.wall?.leiterBei(p,this.partei),k=l&&S.W.wall.kopf(l);if(k){const e=weit(p,k);if(!G.L.some(o=>o!==this&&o.s==='b'&&o.dabei&&!o.wacht&&!o.huete&&!o.marke&&!o.eng&&weit(o.p,k)<e)){this.wand=l.s;this.setzeKampf('lauert');return}}}
  // Holz dazwischen und nirgends eine Luecke: drinnen wartet man dahinter, draussen schlaegt man es ein
  if(zu&&M.kennt(zu,this.partei)){if(!(ruft&&weit(ruft.p,p)>6)){this.lass();this.wand=zu;this.setzeKampf('lauert');if(this.gang)this.spaehe(44,1.6);return}}
  else if(zu){
   this.lass();if(!M.haelt(this.br)||this.br.s!==zu||!this.br.art&&Math.random()<(this.br.vorn?G.zeug?.06:0:.2))this.br=M.vorhaben(this,zu);
   // wer oben steht und ueber die Wand schaut, ist ein Ziel fuer die Bogenschuetzen
   if(this.t.wa==='bogen'){
    if(this.zu==='fern'&&this.K.art==='bogen')return;
    if(!this.br.art&&this.spaehe(40,6,true)){this.frei=true;this.setzeKampf('fern');return}
    if(!this.K.art||this.K.art==='bereit')this.zieh('axt')}
   this.setzeKampf('bricht');return}
  this.br=null;if(this.last)G.zeug?.lass(this);
  // ueber die Leiter hereingekommen: das Tor von innen aufmachen, solange einen niemand daran hindert
  if(d>5.5&&this.s==='a'&&M&&!this.bogner&&!fern){const s=M.torZu(p);if(s&&G.L.some(o=>o.dabei&&o.s==='a'&&o.zu==='bricht')){this.wand=s;this.setzeKampf('oeffnet');return}}
  if(this.t.wa==='bogen'){
   this.frei=d<44&&freieBahn(S,p,F.p,this.h);
   // zu nah fuer den Bogen: Beil
   if(this.K.art!=='griff'&&(d<(istSpieler(S,F)?3.2:4.2)||this.weichT>2.4&&d<9)){this.K.ende();this.zieh('axt')}
   this.setzeKampf('fern')}
  else if(this.bogner&&d>13&&this.pause<=0&&(!this.K.art||this.K.art==='bereit')){this.lass();this.zieh('bogen')}
  else if(this.wurf&&d>8.5&&d<17&&F.art!=='wolf'&&freieBahn(S,p,F.p,this.h)){this.frei=true;this.setzeKampf('fern')}
  else this.setzeKampf('nah')}
 setzeKampf(zu){if(this.zu!=='nah'&&this.zu!=='fern'||this.zu!==zu)this.setze(zu)}
 lass(){if(this.marke){this.G?.gib(this);this.marke=null}}

 // ---- Vor und hinter der Palisade ----
 // draussen: an die Stelle, die sich alle vornehmen, und zuschlagen. Drei haben Platz, die anderen warten dahinter
 bricht(dt){
  const b=this.br,K=this.K,G=this.G;if(!b){this.sammle(dt);return}
  if(b.art){this.seh(null);this[b.art](dt,b);return}
  this.seh({x:b.wx,z:b.wz},1.2);
  if(K.art&&K.art!=='bereit'){this.wende(dt,b.yaw,4);return}
  const e=this.lenke(dt,b.x,b.z,this.stil.lauf*.92,.3);
  if(e>.8){if(e>3)this.locker();return}
  this.bereit();
  if(this.wende(dt,b.yaw,6)>.4||!b.vorn||this.pause>0)return;
  // einer hat Glut dabei und legt Feuer an die Pfaehle neben dem Tor
  if(G.zuendler===undefined)G.zuendler=Math.random()<.4&&this.S.Uhr.w[1]<.2?this:null;
  if(G.zuendler===this&&this.zt>4){K.beginne('packen',{tempo:.6});return}
  const X=this.hieb=WAFFEN[this.t.wa]||WAFFEN.keule;
  K.beginne(X.art,{ziel:()=>({x:b.wx,y:this.p.y,z:b.wz}),hoch:1.2,tempo:.95});
  if(Math.random()<.4)this.S.ton.spiel('muehe_'+this.d.w,.45,this.p,zf(.94,1.06))}
 // mit der Sturmleiter an die Wand
 leiter(dt,b){
  const l=b.L,K=this.K;
  if(l.zu==='liegt'){
   if(K.art&&K.art!=='bereit'){if(K.art==='packen')this.vz=0;return}
   if(this.lenke(dt,l.x,l.z,this.stil.lauf*.92,.3)<.8){l.zu='getragen';K.beginne('schultern')}else this.locker();return}
  if(!K.art||K.art==='bereit')K.beginne('schultern');
  if(this.lenke(dt,b.x,b.z,this.stil.lauf*.74,.25)<.55&&this.wende(dt,b.yaw,5)<.2){K.ende();this.S.W.wall.lehnAn(b,this);this.br=null;this.pause=.8}}
 // Schlange vor der Leiter; der Erste steigt, sobald sie frei ist
 steig(dt,b){
  const l=b.L,G=this.G,n=Math.max(0,G.zeug.reihe(this))+(l.auf?1:0),f=G.zeug.fuss(b,n),e=this.lenke(dt,f.x,f.z,this.stil.lauf*.9,.25);
  if(e>.7){if(e>3)this.locker();return}
  if(this.wende(dt,b.yaw,6)>.4){this.bereit();return}
  if(!n&&!l.auf&&l.q>=1&&(!this.K.art||this.K.art==='bereit')){l.auf=this;this.stL=l;this.qk=0;this.vonL={x:this.p.x,y:this.p.y,z:this.p.z};this.lebT=this.h.leben;this.K.ende();this.setze('steigt');if(Math.random()<.6)this.ruf(.8)}else this.bereit()}
 steigt(dt){
  const l=this.stL,M=this.S.W.wall,K=this.K,p=this.p;this.durch=true;this.vz=0;this.seh(null);
  // umgestossen, oder ein schwerer Treffer: er faellt
  if(!l||!M||l.zu!=='steht'||this.lebT-this.h.leben>this.h.max*.24){this.stuerzt(l);return}
  this.qk=Math.min(1,this.qk+dt/M.KLETTERT);
  const o=M.sprosse(l,this.qk,this.vonL);p.x=o.x;p.z=o.z;this.yaw=o.yaw;this.oben=Math.max(.01,o.y-this.S.W.hoehe(o.x,o.z));
  this.klimmt('sturm',this.qk);
  if(this.qk>=1){K.ende();loslassen(this.t);if(l.auf===this)l.auf=null;this.stL=this.br=null;this.oben=0;this.durch=false;this.setze('nah');this.pause=.25;this.S.ton.spiel('sturz',.35,p,1.2);M.herein(l.s,this)}}
 stuerzt(l){
  const w=l?l.a:this.yaw+Math.PI,h=this.h;this.K.ende();loslassen(this.t);if(l?.auf===this)l.auf=null;this.stL=this.br=null;this.durch=false;this.setze('nah');
  h.stoss(Math.sin(w)*2.4,Math.cos(w)*2.4,3.5);const n=6+this.oben*5;this.oben=0;this.t.hoch=0;this.pause=2.6;h.nimm(n,'Bein',new V(Math.sin(w),0,Math.cos(w)),null)}
 // zu zweit mit dem Stamm gegen das Tor
 ramme(dt,b){
  const l=b.L,K=this.K,M=this.S.W.wall,i=l.wer.indexOf(this),q=l.wer[1-i],vorn=i===0;
  if(l.zu==='liegt'){
   if(K.art&&K.art!=='bereit'){this.vz=0;return}
   const e=vorn?.95:-.95,s=Math.sin(l.yaw),c=Math.cos(l.yaw),x=l.x+s*e+c*.42,z=l.z+c*e-s*.42;
   this.anLast=this.lenke(dt,x,z,this.stil.lauf*.92,.2)<.55&&this.wende(dt,l.yaw,5)<.3;
   if(!this.anLast)this.locker();else if(q?.anLast){l.zu='getragen';K.beginne('tragen');if(!q.K.art||q.K.art==='bereit')q.K.beginne('tragen')}
   return}
  if(!q)return;
  if(K.art==='ramme'){this.wende(dt,b.yaw,3);if(K.zeit<.62)this.vz=-.25;else if(K.zeit<1.12)this.vz=.55;return}
  if(!K.art||K.art==='bereit')K.beginne('tragen');
  const o=M.rammort(b.s,vorn?0:1),am=weit(q.p,this.p);
  if(!vorn&&weit(q.p,M.rammort(b.s,0))>1.7){
   // der Hintere folgt dem Vorderen im Abstand des Stamms
   const w=Math.atan2(q.p.x-this.p.x,q.p.z-this.p.z);this.lenke(dt,q.p.x-Math.sin(w)*1.9,q.p.z-Math.cos(w)*1.9,this.stil.lauf*.8,.1);this.anLast=false;return}
  const e=this.lenke(dt,o.x,o.z,vorn?am>2.5?1.1:this.stil.lauf*.52:2,.12);
  this.anLast=e<.5&&this.wende(dt,b.yaw,4)<.25;
  if(vorn&&this.anLast&&q.anLast&&this.pause<=0&&K.art==='tragen'&&q.K.art==='tragen'){K.beginne('ramme');q.K.beginne('ramme');if(Math.random()<.5)this.ruf(.6);else this.S.ton.spiel('muehe_'+this.d.w,.6,this.p)}}
 // drinnen am Tor stehen bleiben, bis die anderen hereinkoennen
 oeffnet(dt){
  const M=this.S.W.wall,o=M?.torInnen(this.wand);if(!o){this.sammle(dt);return}
  this.seh(null);if(this.K.art&&this.K.art!=='bereit')return;
  if(this.lenke(dt,o.x,o.z,this.stil.lauf,.3)<.8){this.wende(dt,o.yaw,5);this.bereit()}else this.locker()}
 // naechster Gegner, der ueber die Wand hinweg zu sehen ist; hoch: nur wer oben steht
 spaehe(r,min=2.5,hoch=false){
  const S=this.S,p=this.p,W=S.W;let b=null,bd=r;
  const pruefe=(h,y)=>{const d=weit(h.p,p);if(d>=bd||d<min||hoch&&y<1.1)return;if(freieBahn(S,p,h.p,this.h)){bd=d;b=h}};
  for(const o of this.G.L)if(o.s!==this.s&&o.dabei&&!o.t.weit&&!o.h.tot)pruefe(o.h,o.p.y-W.boden(o.p.x,o.p.z));
  for(const j of S.gaeste?[S.J,...S.gaeste]:[S.J])if(this.G.gegenIch(this,j))pruefe(j,j.p.y-W.boden(j.p.x,j.p.z));
  if(b)this.F=b;return!!b}
 // drinnen: mit der Waffe hinter der Stelle, gegen die sie schlagen
 lauert(dt){
  const M=this.S.W.wall,s=this.wand;if(!s||!M){this.sammle(dt);return}
  const K=this.K,wirft=/^(bogen|wurf)$/.test(K.art),wf=this.F?Math.atan2(this.F.p.x-this.p.x,this.F.p.z-this.p.z)-(this.t.wa==='bogen'?BOGENDREH:0):this.yaw;
  this.seh(null);if(wirft)this.wende(dt,wf,5);if(K.art&&K.art!=='bereit')return;
  if(this.anLeiter(dt,s))return;
  // Schuetzen und Werfer auf den Wehrgang, wo einer ist
  if(this.t.wa==='bogen'||this.t.wa==='speer'){
   const S_=this.G.L.filter(o=>o.s===this.s&&o.dabei&&o.zu==='lauert'&&(o.t.wa==='bogen'||o.t.wa==='speer')),g=M.aufGang(s,Math.max(0,S_.indexOf(this)));this.gang=!!g;
   if(g){
    const e=this.lenke(dt,g.x,g.z,weit(this.p,g)>4?4.4:2.2,.3),F=this.F;
    if(e>.7){if(e>3)this.locker();return}
    this.bereit();const da=F&&!F.tot&&weit(F.p,this.p)<46&&freieBahn(this.S,this.p,F.p,this.h);
    if(da)this.seh(F.p);
    if(this.wende(dt,da?wf:g.yaw,5)<.3&&da&&this.pause<=0)K.beginne(this.t.wa==='bogen'?'bogen':'wurf',{ziel:this.zielP,hoch:1.15});
    return}}
  else this.gang=false;
  // die ersten zwei mit Speer stossen durch die Luecken zwischen den Pfaehlen
  const L=this.G.L.filter(o=>o.s===this.s&&o.dabei&&o.zu==='lauert'),n=Math.max(0,L.indexOf(this)),F=this.F,vorn=n<2&&this.t.wa==='speer'&&F&&F.p&&weit(F.p,this.p)<6,q=M.hinter(s,n,vorn);
  if(vorn&&this.pause<=0&&F.kopf?.zu==='bricht'&&weit(F.p,this.p)<2.7){
   if(this.wende(dt,Math.atan2(F.p.x-this.p.x,F.p.z-this.p.z),6)<.2){this.hieb=WAFFEN.speer;this.K.beginne('stich',{ziel:this.zielP,hoch:1.15,tempo:.9})}
   return}
  if(this.lenke(dt,q.x,q.z,weit(this.p,q)>4?4.4:2.4,.4)<.8){this.wende(dt,q.yaw,4);this.bereit()}else if(weit(this.p,q)>3)this.locker()}
 // Eine Sturmleiter lehnt an der Wand: Wer am naechsten steht, stoesst sie vom Wehrgang um. Ohne Wehrgang warten zwei dort, wo die Kletterer herunterkommen
 anLeiter(dt,s){
  const M=this.S.W.wall,K=this.K,l=M.leiterAn(s,this.p,18);if(!l)return false;
  const k=M.kopf(l),d=weit(this.p,k),vor=this.G.L.reduce((n,o)=>n+(o!==this&&o.s===this.s&&o.dabei&&o.zu==='lauert'&&!o.wacht&&weit(o.p,k)<d?1:0),0);
  if(k.gang?vor>0:vor>1)return false;
  if(!k.gang){const q=M.landet(l,vor);if(this.lenke(dt,q.x,q.z,4.4,.3)<.7){this.wende(dt,q.yaw,5);this.bereit()}else this.locker();return true}
  if(this.lenke(dt,k.x,k.z,4.4,.2)<.55){this.bereit();if(this.wende(dt,k.yaw,6)<.3&&(!K.art||K.art==='bereit')){this.umL=l;K.beginne('stemmen',{tempo:.85})}}else this.locker();
  return true}
 // Wache auf dem Turm: wacht {x,z,yaw,hoch,leiter} aus befestigung.js, oben: Hoehe ueber dem Boden
 // Unter ihr am Holz schaut meist nur der Kopf ueber die Pfaehle: Dann zielt sie darauf
 sucheOben(){
  let b=null,bd=48,hoch=1.15;
  if(this.oben)for(const o of this.G.L)if(o.s!==this.s&&o.dabei&&!o.t.weit){const d=weit(o.p,this.p);if(d>=bd||d<=2.5)continue;const h=freieBahn(this.S,this.p,o.p,null)?1.15:freieBahn(this.S,this.p,o.p,null,KOPF)?KOPF:0;if(h){bd=d;b=o.h;hoch=h}}
  this.F=b;this.zielH=hoch}
 turm(dt){
  const o=this.wacht,K=this.K,p=this.p;
  if(!this.oben){
   this.seh(null);this.locker();
   if(this.lenke(dt,o.leiter.x,o.leiter.z,4.2,.3)<.6){this.oben=.01;this.auT=0;this.vonL={x:p.x,y:p.y,z:p.z}}
   return}
  this.durch=true;this.vz=0;
  if(this.auT<2.8){
   this.aufLeiter(o,Math.min(1,(this.auT+=dt)/2.8),this.vonL);return}
  this.aufLeiter(o,1);
  const F=this.F,bogen=this.t.wa==='bogen',w=F?Math.atan2(F.p.x-p.x,F.p.z-p.z):o.yaw,w0=F&&bogen?w-BOGENDREH:w;
  this.seh(F?.p);
  if(K.art&&K.art!=='bereit'){this.wende(dt,K.art==='steinwurf'?o.yaw:w0,5);return}
  this.bereit();
  // wer am Tor ruettelt, bekommt vom Torhaus einen Stein auf den Kopf
  if(o.art==='torhaus'&&this.pause<=0){const z=this.S.W.wall?.steinziel(o.s,p);if(z){this.steinZ=this.F=z;if(this.wende(dt,o.yaw,5)<.5)K.beginne('steinwurf');return}}
  if(this.wende(dt,w0,5)<.35&&F&&this.pause<=0&&(bogen||this.t.wa==='speer'))K.beginne(bogen?'bogen':'wurf',{ziel:this.zielP,hoch:this.zielH})}
 // ---- Nahkampf: im Ring kreisen, mit Marke hinein, ausholen, treffen, zurueck ----
 nah(dt){
  const F=this.F,K=this.K,p=this.p;
  if(!F){this.sammle(dt);return}
  const e=weit(F.p,p),w=Math.atan2(F.p.x-p.x,F.p.z-p.z),X=WAFFEN[this.t.wa]||WAFFEN.keule;
  this.seh(F.p,F.T?1.5:1.6);
  if(K.art&&K.art!=='bereit'){this.imHieb(dt,w,e);return}
  this.bereit();
  if(this.rueckT>0){this.rueckT-=dt;this.wende(dt,w,5);this.vz=-1.55;return}
  if(this.marke){
   this.mT+=dt;
   // kommen beide aufeinander zu, frueher ausholen
   if(e<X.ab+Math.max(0,this.t.v-1)*.16){
    if(this.wende(dt,w,7)<.45)this.holeAus(X,F);
    return}
   if(this.mT>5.5){this.lass();this.pause=1;return}
   this.lenke(dt,F.p.x,F.p.z,e<3.6?3.5:this.stil.lauf,.2);return}
  const r=X.ring+this.stil.ring;
  // gegen den Spieler immer wieder die Waffe quer vor den Koerper: er muss auf die Luecke warten
  if(istSpieler(this.S,F)&&e<3.9&&(this.deckT-=dt)<0){
   this.deckT=zf(.45,1.1)/this.stil.block*.42;this.blockT=zf(.6,1.25);K.beginne('block',{ziel:this.zielP});return}
  if(this.pause<=0&&e<r+8&&this.G.nimmMarke(this,F)){
   this.mT=0;
   if(e>4&&Math.random()<this.stil.ruf)this.ruf(.9);
   return}
  if(e>8){
   // im Lauf leicht hin und her, damit nicht jeder Pfeil sitzt
   const a=w+Math.sin(this.takt*2.4)*.32;this.lenke(dt,p.x+Math.sin(a)*6,p.z+Math.cos(a)*6,this.stil.lauf,.2)}
  else if(e>r+1.5)this.lenke(dt,F.p.x,F.p.z,3.0,.2);
  else if(e<r-1){this.wende(dt,w,5);this.vz=-1.4}
  else this.kreise(dt,F,w,r)}
 // ein paar Schritte seitlich, dann wieder stehen und lauern
 kreise(dt,F,w,r){
  const p=this.p;
  if((this.kreisT-=dt)<-zf(.8,1.7)){this.kreisT=zf(.9,2.2);if(Math.random()<.3)this.dreh=-this.dreh}
  if(this.kreisT>0){
   const a=w+Math.PI+this.dreh*.5;
   this.lenke(dt,F.p.x+Math.sin(a)*r,F.p.z+Math.cos(a)*r,1.25,.2);
   if(this.stau>.4)this.dreh=-this.dreh}
  else if(Math.abs(dw(this.yaw,w))>.5||this.eck){this.eck=this.wende(dt,w,3.2)>.12}}
 holeAus(X,F,noch=0){
  const ich=istSpieler(this.S,F),g=GRAD[this.K_.grad()];
  this.K.beginne(X.art,{ziel:this.zielP,hoch:F.T&&F.art!=='jaeger'?F.T.A.gr*.6:ich&&F.hock>.5?.75:1.15,tempo:(ich?g.holt:.92)*(noch?1.12:1)});
  this.hieb=X;
  if(Math.random()<.6)this.S.ton.spiel('muehe_'+this.d.w,.5,this.p,zf(.94,1.06));
  if(ich){F.bedroht?.(this.h,BEWEGUNG[X.art].wirkt/this.K.tempo);if(!noch)this.nochmal=Math.random()<DOPPEL[this.K_.grad()]*(this.geuebt?1:.4)?1:0}
  F.kopf?.droht(this,BEWEGUNG[X.art].wirkt/this.K.tempo)}
 imHieb(dt,w,e){
  const K=this.K,b=BEWEGUNG[K.art];
  if(K.art==='taumel'){this.vz=K.zeit<.42?-2.3:K.zeit<.9?-.5:0;return}
  if(K.art==='stich'||K.art==='keule'){
   // gleich noch einmal, ohne zurueckzutreten
   if(this.nochmal===1&&K.zeit>b.bis+.12){if(istSpieler(this.S,this.F)&&e<this.hieb.weite+.7){this.nochmal=2;K.ende()}else this.nochmal=0}
   if(K.zeit<b.wirkt)this.wende(dt,w,3.4);
   if(e<1.15&&K.zeit<b.wirkt)this.vz=-1.2;
   else if(K.zeit>b.wirkt*.45&&K.zeit<b.wirkt+.03&&e>1.3)this.schub=this.stil.sturm?2.7:1.7;
   return}
  if(K.art==='jubel'||K.art==='gruss')return;
  if(K.art==='block'){if((this.blockT-=dt)<0)K.ende();if(this.rueckT>0){this.rueckT-=dt;this.vz=-1.7}}
  this.wende(dt,w,4)}
 // pariert: taumelt und ist offen
 taumelt(sek){
  const K=this.K;if(this.h.unten||this.h.leben<=0||this.h.tot)return;
  K.beginne('taumel',{tempo:1.25/sek});this.h.offen=this.S.J.t+sek;this.lass();this.nochmal=0;this.rueckT=0;this.blockT=0;this.querT=0;this.pause=Math.max(this.pause,sek+zf(.3,.8));
  this.S.ton.spiel('schmerz_'+this.d.w,.35,this.p,1.1)}
 // der Spieler schlaegt zu: ein Schritt zur Seite, geduckt. Bogenschuetzen und wer gerade zuschlaegt, koennen das nicht
 seitwaerts(){
  const K=this.K;if(!this.dabei||this.h.unten||K.art&&K.art!=='bereit'||this.t.wa==='bogen'||this.takt<(this.seitAb||0))return false;
  this.seitAb=this.takt+2.8;this.querT=.36;this.quer=(Math.random()<.5?-1:1)*3.6;K.beginne('ducken');return true}
 // der Spieler zielt auf ihn: manchmal duckt er sich weg
 duck(){
  const J=this.S.J,K=this.K;
  if(!J.ziel||this.duckT>this.takt||this.G.ich===this.s||K.art&&K.art!=='bereit')return;
  const x=this.p.x-J.p.x,z=this.p.z-J.p.z,l=Math.hypot(x,z);
  if(l<6||l>38||Math.abs(dw(J.yaw+Math.PI,Math.atan2(x,z)))>.07||Math.random()>.22*(.6+.8*(this.d.mut??.5)))return;
  this.duckT=this.takt+2.2;K.beginne('ducken')}
 // vom Spieler getroffen. Pariert: gleich zurueckschlagen, und der Stoss hat Kraft gekostet. Sonst einen Schritt zurueck, Deckung hoch
 wehre(J=this.S.J){
  const K=this.K;
  if(!this.dabei||this.h.unten||K.art==='taumel'||this.t.wa==='bogen'||weit(this.p,J.p)>4.5)return;
  if(K.art==='block'){this.blockT=.1;this.pause=0;this.F=J;if(J===this.S.J)J.kraft=Math.max(0,J.kraft-9);this.S.ton.spiel('schild',.7,this.p);this.t.schildHalt?.(J.waffe==='axt'?.12:.09);return}
  if((K.art==='stich'||K.art==='keule')&&K.zeit>BEWEGUNG[K.art].wirkt*.5)return;
  this.lass();this.rueckT=.5;
  if(Math.random()<.55+this.stil.block){K.ende();K.beginne('block',{ziel:()=>J.p});this.blockT=zf(.8,1.3)}}
 // jemand holt gegen ihn aus: vielleicht blockt er rechtzeitig
 droht(wer,in_){
  const K=this.K;
  if(!this.dabei||K.art&&K.art!=='bereit'||this.h.unten||Math.random()>this.stil.block*(.6+.8*(this.d.mut??.5)))return;
  this.F??=wer.h;
  K.beginne('block',{ziel:()=>wer.h.p});this.blockT=in_+.35}
 // ---- Fernkampf ----
 fern(dt){
  const F=this.F,K=this.K,p=this.p;
  if(!F){this.sammle(dt);return}
  const e=weit(F.p,p),w=Math.atan2(F.p.x-p.x,F.p.z-p.z),bogen=this.t.wa==='bogen';
  this.seh(F.p);
  if(K.art&&K.art!=='bereit'){this.wende(dt,K.art==='bogen'?w-BOGENDREH:w,K.art==='bogen'?6:4);return}
  const[n0,n1]=bogen?this.stil.fern:[8.5,16];
  if(e>n0*.7)this.weichT=Math.max(0,this.weichT-dt*.5);
  if(bogen&&e<n0*.55&&this.zt>.3&&this.weichT<2.4){
   this.weichT+=dt;
   // Abstand gewinnen, quer weg vom Gegner; wer in die Enge kommt, greift in waehle() zum Beil. Lange davonlaufen hilft nicht: der andere ist genauso schnell
   if(!this.fx||(this.fT-=dt)<0||Math.hypot(this.fx-p.x,this.fz-p.z)<1){this.fT=1.6;const a=w+Math.PI+this.dreh*zf(.2,.9),r=n0-e+2;this.fx=p.x+Math.sin(a)*r;this.fz=p.z+Math.cos(a)*r}
   this.locker();this.lenke(dt,this.fx,this.fz,this.stil.lauf);this.pause=Math.max(this.pause,.35);return}
  this.fx=0;
  if(e>n1){this.lenke(dt,F.p.x,F.p.z,this.stil.lauf,.2);return}
  this.bereit();
  if(!this.frei){
   // zur Seite, bis die Linie frei ist. Hilft das nicht, naeher heran
   if((this.blindT+=dt)>3){this.lenke(dt,F.p.x,F.p.z,3.2,.2);return}
   if((this.seitT-=dt)<0){this.seitT=zf(1.4,2.6);if(Math.random()<.5)this.dreh=-this.dreh}
   const a=w+this.dreh*1.35;this.lenke(dt,p.x+Math.sin(a)*3,p.z+Math.cos(a)*3,2.4);return}
  this.blindT=0;
  if(this.pause<=0&&Math.abs(this.t.v)<.2){
   const ich=istSpieler(this.S,F);
   if(!ich||this.G.darfSchiessen(this)){
    if(bogen){if(this.wende(dt,w-BOGENDREH,6)<1.2)K.beginne('bogen',{ziel:this.zielP,hoch:ich&&F.hock>.5?.8:1.2,tempo:ich?1:1.12})}
    else if(this.wende(dt,w,6)<.3)K.beginne('wurf',{ziel:this.zielP,hoch:1.2});
    return}}
  if(Math.abs(dw(this.yaw,w))>.7)this.wende(dt,w,3)}
 schiesse(speer){
  const F=this.F,S=this.S,J=S.J;
  if(!F||F.tot)return;
  const l=weit(F.p,this.p),ti=l/(speer?19:45)*1.09,ich=istSpieler(S,F),g=GRAD[this.K_.grad()];
  const vx=F===J?J.v.x*.7:Math.sin(F.yaw)*(F.v||0),vz=F===J?J.v.z*.7:Math.cos(F.yaw)*(F.v||0);
  const h=F.T&&F.art!=='jaeger'?F.T.A.gr*(F.gr||1)*.6:ich&&F.hock>.5?.75:this.zu==='turm'?this.zielH:1.16;
  _z.set(F.p.x+vx*ti,F.p.y+h,F.p.z+vz*ti);
  const nacht=S.nacht&&!TAFEL[this.d.stamm]?.nacht?1.35:1;
  S.schiesse(this.h,{ziel:_z,streu:(ich?g.streu:.031-.010*(this.kraft-.7))*nacht,schaden:(speer?WURF:PFEIL)*this.kraft*(ich?g.schaden*this.ich():this.wut())})}

 // Angreifer im Lager der Sippe schlagen haerter zu, siehe gefecht.js. Den Spieler schuetzt die Schwierigkeit davor
 wut(){return this.G&&this.s==='a'?this.G.wut:1}
 ich(){return this.G?.heim&&this.stil.raub||this.stil.ich||1}

 // ---- Was die Bewegung ausloest ----
 wirkt(){
  const{K,S,t}=this,J=S.J;
  if((K.art==='stich'||K.art==='keule')&&this.zu==='bricht'){if(S.W.wall?.haelt(this.br))S.W.wall.schlag(this.br,this);return}
  if(K.art==='ramme'){if(this.br?.art==='ramme'&&this.br.L.wer[0]===this)S.W.wall?.stoss(this.br);return}
  if(K.art==='steinwurf'){const z=this.steinZ;if(z&&!z.tot){const p=this.p;S.ton.spiel('muehe_'+this.d.w,.5,p);S.W.wall?.wirf({x:p.x+Math.sin(this.yaw)*.6,y:p.y+1.5,z:p.z+Math.cos(this.yaw)*.6},z.p,this.h)}return}
  if(K.art==='stemmen'){if(this.umL){S.W.wall?.kippe(this.umL);S.ton.spiel('muehe_'+this.d.w,.6,this.p);this.umL=null}return}
  if(K.art==='packen'&&this.zu==='bricht'){this.G.zuendler=null;if(this.br)S.W.wall?.zuende(this.br);return}
  if(K.art==='stich'||K.art==='keule'){
   const X=this.hieb,F=this.F;if(!F)return;
   const n=X.schaden*this.kraft*(this.h.armBis>S.J.t?.6:1)*(istSpieler(S,F)?GRAD[this.K_.grad()].schaden*this.ich():this.wut()),r=S.schlage(this.h,{weite:X.weite,schaden:n*zf(.8,1.2),typ:X.typ,ziel:F,wucht:X.wucht});
   if(!r)S.ton.spiel('schwung',.5,this.p,zf(.85,1));
   else if(r.w.mitspieler||r.w===J&&J.wehrte?.(this.h)){/* Ton und Bild macht nahkampf.js */}
   else{const zu=r.w.K?.art==='block';if(zu)r.w.T?.schildHalt?.(Math.max(.02,n*.0024));S.ton.spiel(zu?'schild':X.ton,zu?.8:.7,r.p,zf(.94,1.06))}}
  else if(K.art==='bogen')this.schiesse(0);
  else if(K.art==='wurf'){this.schiesse(1);this.wurf=0}
  else if(K.art==='griff'){S.bewaffne(t,this.neu);if(this.neu==='bogen')this.bogner=true}
  else if(K.art==='ergeben')t.ding=S.waffeWeg(t);
  else if(K.art==='jubel'&&this.laut){this.laut=0;S.ton.spiel('jubel',.55,this.p)}
  else if(K.art==='packen')S.ton.spiel('schaben',.4,this.p)}
 fertig(art){
  const g=istSpieler(this.S,this.F)?GRAD[this.K_.grad()].pause:1;
  if(this.zu==='bricht'){this.pause=zf(.3,.9);if(art==='griff'||art==='packen')return}
  else if(this.zu==='lauert'&&art==='stich'){this.lass();this.pause=zf(2.6,4.6);return}
  if((art==='stich'||art==='keule')&&this.nochmal===2){this.nochmal=0;if(this.F&&this.hieb&&!this.h.unten){this.holeAus(this.hieb,this.F,1);return}}
  if(art==='stich'||art==='keule'){this.lass();this.pause=zf(...this.stil.pause)*g*(this.geuebt?1:1.25);this.rueckT=zf(.5,1.0)}
  else if(art==='bogen')this.pause=zf(1.3,2.7)*g;
  else if(art==='wurf'){this.zieh('speer');if(this.zu==='turm'||this.gang)this.pause=zf(2.2,3.8)}
  else if(art==='steinwurf')this.pause=zf(2.4,3.8);
  else if(art==='ramme')this.pause=zf(.35,.8);
  else if(art==='packen')this.gepackt=1}
 ruf(v=.8){this.S.ton.spiel('kriegsruf_'+this.d.w,v,this.p,zf(.93,1.07))}

 // ---- Ohne Gegner im Kampf: beim Spieler sammeln oder am Platz warten ----
 sammle(dt){
  const{G,S}=this,J=G?.ruftZu(this);
  this.seh(null);this.bereit();
  if(this.huete){this.wache(dt);return}
  if(J){
   const i=G.L.indexOf(this),a=(J===S.J?J.yaw:J.yaw+Math.PI)+(i%2?1:-1)*(1.2+.5*(i>>1)),r=2.6+.4*(i%3);
   this.lenke(dt,J.p.x+Math.sin(a)*r,J.p.z+Math.cos(a)*r,this.stil.lauf,.8);return}
  if(G&&weit(this.p,G.ort)>9)this.lenke(dt,G.ort.x,G.ort.z,3.2,6)}

 // ---- Aufgeben, fliehen, heimgehen ----
 flieht(dt){
  const K=this.K;this.seh(null);
  if(K.art!=='flucht'&&this.zt<9)K.beginne('flucht');else if(this.zt>9)this.K.ende();
  this.zieleWeg();
  this.lenke(dt,this.wohin.x,this.wohin.z,this.zt>9?3.0:this.stil.lauf*1.12,.3)}
 geht(dt){
  this.K.ende();this.zieleWeg();
  this.seh(this.S.J.an&&weit(this.S.J.p,this.p)<9&&this.zt<4?this.S.J.p:null);
  this.lenke(dt,this.wohin.x,this.wohin.z,2.0,.3)}
 ergibt(){
  this.K.beginne('ergeben');
  this.seh(this.S.J.an&&weit(this.S.J.p,this.p)<14?this.S.J.p:null)}
 // von der Suche nach einem Gegner frei: jubeln, danach stehen
 jubelt(dt){
  if(this.K.art!=='jubel'&&this.zt<2.4&&!this.gejubelt){this.gejubelt=1;this.laut=1;this.K.beginne('jubel',{tempo:zf(.9,1.1)})}
  else if(this.zt>2.6){this.gejubelt=0;this.setze('steh')}}
 // Waffe holen und auf den Platz stellen: post {x,z,yaw,hole:[x,z],waffe}
 holt(dt){
  const o=this.post;
  if(this.K.art==='griff')return;
  if(this.t.wa===o.waffe){this.setze(this.wacht?'turm':'wache');return}
  if(this.lenke(dt,o.hole[0],o.hole[1],4.2,.4)<.7||this.zt>14)this.zieh(o.waffe)}
 wache(dt){
  const o=this.post,e=this.lenke(dt,o.x,o.z,weit(this.p,o)>4?4.2:2.2,.35);
  if(e<.6){this.wende(dt,o.yaw,3);this.bereit();this.seh(null)}else if(e>2)this.locker()}
 // ein Stueck vom Weg eines Zugs: marsch liefert den Punkt
 marsch(dt){
  if(this.zug.weg.boot){const r=this.S.W.seefahrer?.streiter(this,this.zug,dt);if(r===true)return;if(r){this.lenke(dt,r[0],r[1],4.6,.15);return}}
  const m=this.zug.punkt(this);
  this.K.art==='bereit'&&!this.zug.wach&&this.locker();
  this.t.hocke+=((this.zug.still?.55:0)-this.t.hocke)*Math.min(1,dt*3);
  const v=m.v+(m.vor-(this.zug.wach?0:.2))*.9;
  this.lenke(dt,m.x,m.z,kl(v,0,5.8),.2);
  if(this.zug.wach)this.seh((this.zug.J||this.S.J).p);else this.seh(null)}
 // vor dem Ansturm in die Reihe
 stellt(dt){
  const o=this.reihe??=this.G.reihe(this),e=this.lenke(dt,o.x,o.z,4.4,.4);
  this.seh(null);this.steht_=e<1||this.zt>8;
  if(this.last?.zu==='getragen'&&this.last.art==='leiter'&&(!this.K.art||this.K.art==='bereit'))this.K.beginne('schultern');
  if(e<1){this.wende(dt,o.yaw,4);this.bereit()}}
 // Beute: zum Gestell, zupacken, dann fort
 beute(dt){
  const o=this.post;
  if(this.K.art==='packen'){this.wende(dt,o.yaw,4);return}
  if(this.gepackt)return;
  if(this.lenke(dt,o.x,o.z,3.4,.4)<.8||this.zt>16)this.K.beginne('packen',{tempo:zf(.8,1)})}
 // hinter dem Spieler her
 folgt(dt){this.K_.schar?.fuehre(this,dt)}

 // ---- Abgeben ----
 los(){
  const{t,S,h}=this,i=S.kaempfer.indexOf(h);
  this.lass();this.G=null;this.dabei=false;
  if(i>=0)S.kaempfer.splice(i,1);
  if(this.K.art&&t.lieg==null)this.K.raeume();
  if(t.huelle===h)t.huelle=null;
  if(this.P){
   S.bewaffne(t,null);
   const a=this.alt;if(a){t.w=a.w;t.wa=a.wa;t.sehne=a.sehne;if(t.w)t.w.visible=true}}
  else if(t.lieg==null&&(t.wa||null)!==this.vorWa)S.bewaffne(t,this.vorWa);
  super.los()}}
