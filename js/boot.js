// Boote im Spiel: Anlegestelle, bauen, fahren, mitnehmen, angeln, Blatt. Physik: bootfahrt.js, Haltung: bootleute.js, Formen: bootform.js
//
// Alle anderen Dateien fragen nur W.boot?.… (unten API). Stand: v5.boot={L:[{id,art,segel,p,yaw}],bau:{platz:{art,h}},fang:{}}
import {T,U} from './kern.js';import {drinnen,WEIT} from './modus.js';import {darf,RAENGE,RECHTE} from './rang.js';import {istErwachsen,leute} from './personen.js';import {leiste} from './blaetter5.js';import {Z} from './zeichen.js';
import {Boot,BOOT,flotte,wasserBild,spurLeer} from './bootfahrt.js';import {Haende,Ruder,griff,haltung,puls} from './bootleute.js';import * as F from './bootform.js';import {see,offen} from './see.js';import {Glied} from './tier.js';import {Form,C as FARBE,v3} from './form.js';
const kl=T.MathUtils.clamp,hyp=Math.hypot,PI=Math.PI,zf=(a,b)=>a+Math.random()*(b-a),V=T.Vector3,dw=(a,b)=>{let d=(b-a)%(PI*2);if(d>PI)d-=PI*2;if(d<-PI)d+=PI*2;return d};
const tx=(k,...a)=>C.t('v8.boot.'+k,...a);
// h: Arbeitsstunden, k: Preis, recht: ab welchem Rang (rang.js)
export const WERFT={floss:{h:5,k:{fell:2,harz:1}},einbaum:{h:12,k:{stein:3,harz:2}},segel:{h:3,k:{fell:4}},kajak:{h:8,k:{fell:4,knochen:2,harz:1}}};
// Kajaks zaehlen fuer sich, damit auch zu drei alten Booten noch eins passt
const HOECHST=3,HOECHSTK=2,HILF=.4,SICHT=520,RECHT={floss:'floss',einbaum:'einbaum',segel:'floss',kajak:'einbaum'},AUGE=1.66;
let C=null,an=false,O=[],B=[],R=null,H=null,hand=null,takt5=0,ruder=[],_a=new V,_b=new V;
const st=()=>{const v=C.v5(),b=v.boot??={};b.L??=[];b.bau??={};b.fang??={};return b};
const Ge=()=>C.St?.gebiete,eigen=id=>id==='clan'||Ge()?.herr(id)==='clan';
const Q=()=>C.W.pegel||0;
const voll=art=>{const L=st().L,k=L.filter(q=>q.art==='kajak').length;return art==='kajak'?k>=HOECHSTK:L.length-k>=HOECHST};
const frei=(x,z,r)=>{let ok=true;C.W.stamm(x,z,r+1,(X,Z_,q)=>{if(hyp(X-x,Z_-z)<q+r)ok=false});C.W.felsNah(x,z,r+4,f=>{if(f.r>.4&&hyp(f.x-x,f.z-z)<f.r*.8+r)ok=false});return ok};

// ---------- Anlegestellen ----------
// naechste Stelle am Ufer mit Fahrwasser davor; {x,z} Land, {wx,wz} Wasser, yaw zum Wasser hin
export function ufer(W,x0,z0,weit=215){
 let b=null;for(let r=16;r<=weit&&!(b&&r>b.r+26);r+=4)for(let i=0;i<48;i++){
  const a=i/48*2*PI,s=Math.sin(a),c=Math.cos(a),x=x0+s*r,z=z0+c*r;if(!W.drin(x,z)||W.hoehe(x,z)>-.85)continue;
  let d=0;while(d<26&&W.hoehe(x-s*d,z-c*d)<.34)d+=.5;if(d>=26)continue;
  // davor muss Platz zum Fahren sein
  let nass=0;for(let k=0;k<8;k++)if(W.hoehe(x+Math.sin(k*PI/4)*5,z+Math.cos(k*PI/4)*5)<-.5)nass++;if(nass<4)continue;
  const lx=x-s*d,lz=z-c*d,q=r+d*1.6+(frei(lx,lz,2.6)?0:22)+(frei(x,z,2)?0:30);if(!b||q<b.q)b={q,r,x:lx,z:lz,wx:x,wz:z,yaw:a}}
 return b}
function sammle(){
 const L=[{id:'clan',x:C.W.lager[0],z:C.W.lager[1]},...(Ge()?.L||[]).filter(p=>eigen(p.id))];
 for(const o of[...O])if(!L.some(p=>p.id===o.id)){raeume(o);O=O.filter(q=>q!==o)}
 for(const p of L)if(!O.some(o=>o.id===p.id)){const u=ufer(C.W,p.x,p.z);if(u)O.push({id:p.id,...u,m:null,bm:null,k:''})}}
// Liegeplatz: i-tes Boot nebeneinander, Heck am Kies, Bug zum Wasser
function platz(o,i){const s=Math.sin(o.yaw),c=Math.cos(o.yaw),q=[0,3.4,-3.4,6.6,-6.6][i%5];let d=0;while(d<14&&C.W.hoehe(o.x+c*q+s*d,o.z-s*q+c*d)>-.34)d+=.25;return[o.x+c*q+s*d,o.z-s*q+c*d]}
const raeume=o=>{o.m&&o.m.removeFromParent();o.bm&&o.bm.removeFromParent();if(o.f){o.f.an=0;o.f=null}o.m=o.bm=null;o.k=''};
function setze(m,x,z,yaw,h=0,neig=0){m.position.set(x,C.W.hoehe(x,z)+h,z);m.rotation.order='YXZ';m.rotation.set(neig,yaw,0);m.updateMatrixWorld(true);return m}
// Bauplatz und Zeichen an den Stand angleichen
function richte(o){
 const c=C.S.K.C.position,nah=hyp(c.x-o.x,c.z-o.z)<SICHT,w=st().bau[o.id],an_=w||st().L.some(b=>b.ort===o.id)||o.zeig,q=w?Math.min(1,w.h/WERFT[w.art].h):0;
 const k=!nah||!an_?'':'u'+(w?w.art+(w.art==='einbaum'?q<.22?0:q<.62?1:2:w.art==='floss'?1+Math.min(6,Math.floor(q*7)):w.art==='kajak'?q<.2?0:q<.6?1:2:''):'');if(k===o.k)return;
 raeume(o);o.k=k;if(!k)return;const D=C.S.K.D,s=Math.sin(o.yaw),e=Math.cos(o.yaw);
 D.add(o.m=setze(F.mesh(F.uferForm(),C.S),o.x-e*3.5-s*1.2,o.z+s*3.5-e*1.2,o.yaw,-.02));
 if(!w||w.art==='segel')return;const x=o.x-s*1.1,z=o.z-e*1.1,n=+k.at(-1);
 // quer zum Hang, damit alles flach liegt
 o.bm=setze(F.mesh(w.art==='floss'?F.flossForm(n,0):w.art==='kajak'?F.kajakBau(n):F.rohlingForm(n),C.S),x,z,o.yaw+PI/2,w.art==='floss'?.17:w.art==='kajak'?.13:n?.26:0);D.add(o.bm);
 if(w.art==='einbaum'&&n===1){const g=F.mesh(F.glutForm(),C.S);g.position.y=.18;o.bm.add(g);o.f=C.S.P.feuer(x,C.W.hoehe(x,z)+.42,z,.22)}}
const arbeiter=id=>{const v=C.v5();return id==='clan'?leute(v,'clan').filter(d=>istErwachsen(d)&&d.nieder==null&&!d.heim&&d.id!=='du').length:(Ge()?.leute(id)||[]).filter(d=>istErwachsen(d)&&d.nieder==null).length*1.8};
const kraft=id=>{const n=arbeiter(id);return n?kl(n/7,.3,1.3):0};
function arbeite(o,h){
 const b=st(),w=b.bau[o.id];if(!w)return;w.h+=h;if(w.h<WERFT[w.art].h){richte(o);return}
 delete b.bau[o.id];
 if(w.art==='segel'){const d=b.L.find(q=>q.id===w.an);if(d){d.segel=1;B.find(q=>q.d===d)?.mast()}}
 else{const i=b.L.filter(q=>q.ort===o.id).length,[x,z]=platz(o,i),d={id:(b.n=(b.n||0)+1)+1e4*('rlkw'.indexOf(C.v5().zusatz||'-')+1),art:w.art,segel:0,p:[x,z],yaw:o.yaw,ort:o.id};b.L.push(d);stelle(d)}
 richte(o);C.S.ton.spiel('erfolg',.8);C.D.ep(w.art==='einbaum'?90:60);C.karte(tx('teil.'+w.art),tx('fertig.'+w.art),7000);C.sichern()}
function stelle(d){let[x,z]=d.p;if(C.W.hoehe(x,z)>.6){const o=O.find(o=>o.id===d.ort)||O[0];if(o)[x,z]=platz(o,0)}const b=new Boot(C.S,d.art,x,z,d.yaw,{segel:d.segel});b.d=d;B.push(b);return b}
// zu mehreren: b.mitR ist gesetzt, solange ein Mitspieler darin faehrt (mitritt.js); wo ungenutzte Boote liegen, sagt der Gastgeber
const merke=()=>{if(!C.S.gast)for(const b of B)if(b.d){b.d.p=[+b.p.x.toFixed(1),+b.p.z.toFixed(1)];b.d.yaw=+b.yaw.toFixed(2)}};

// ---------- Fahren ----------
// Punkt neben dem Boot, an dem man stehen kann; null: ringsum tief
// eis: im Kajak zaehlen auch Schollen, r[2] ist dann ihre Oberkante
function landung(b,weit=2.5,eis=0){
 const W=C.W,A=b.A,SCH=eis&&b.art==='kajak'&&W.schollen?.L().some(e=>hyp(e.x-b.p.x,e.z-b.p.z)<e.r+5)?W.schollen:null;let r=null,rq=1e9;for(let i=0;i<30;i++)for(const e of[.7,1.5,weit]){const a=i/30*2*PI,sa=Math.sin(a),ca=Math.cos(a),f=1/Math.max(Math.abs(sa)/(A.B+e),Math.abs(ca)/(A.L+e)),l=b.ort(sa*f,ca*f,0,_a),h=W.hw(l.x,l.z);
  const E=SCH?.auf(l.x,l.z,-.35);if(E&&E.e.r>1.05){const q=e+.4;if(q<rq){rq=q;r=[l.x,l.z,E.y]}continue}
  if(h<-.95||W.normale(l.x,l.z).y<.7||!frei(l.x,l.z,.35))continue;const q=e+Math.max(0,-h)*2.4+(Math.abs(sa*f)<A.B?.6:0);if(q<rq){rq=q;r=[l.x,l.z]}}return r}
class Fahrt{
 constructor(b){this.b=b;this.boot=1;this.wild=false;this.h={yaw:b.yaw,v:0,p:b.p};this.ph=0;this.s=1;this.n=0;this.wT=0;this.schau=0;this.kipp=0;this.still=0;this.rege=0;this.angel=null;this.dreh=.8;this.sitzt=b.A.sitz[0][2]!=='steh';this.sH=b.A.deck+(b.A.sitzH||0);this.dop=b.A.ruder==='doppel'}
 // was [E] gerade tut; lagerleben.js fragt danach
 get tun(){const b=this.b,a=this.angel;
  if(this.roll5)return null;const hl=C.W.harpune?.tun();if(hl)return hl;
  if(a?.ph==='biss')return{art:'anhieb',text:tx('tun.anhieb'),tu:()=>anhieb(this)};
  if(this.aus===undefined||this.ausT!==Math.floor(C.J.t*4)){this.ausT=Math.floor(C.J.t*4);this.aus=b.fahrt<2.2?landung(b,2.5,1):null}
  if(this.aus)return{art:'aussteigen',text:tx('tun.aus'),tu:()=>raus()};
  if(a)return{art:'einholen',text:tx('tun.einholen'),tu:()=>a.ph==='biss'?anhieb(this):einholen(this)};
  const r=C.W.seefahrer?.anruf();if(r)return r;
  if(b.tiefe>1&&b.fahrt<1.6&&this.rege<.2)return{art:'angeln',text:tx('tun.angeln'),tu:()=>wirfAus(this)};
  return null}
 reite(dt){
  const J=C.J,b=this.b,k=J.taste,A=b.A;J.t+=dt;J.vers=0;J.hock=0;J.luft=100;J.lahm=0;J.lande=0;if(J.schw){J.schw=0;J.unter=false;J.zeig()}
  if(J.leben<=0){raus(true);return}
  if(this.roll5){this.rolle(dt);return}
  if(k.hock){k.hock=0;if(!J.ziel){raus(true);return}}
  if(k.sprung){k.sprung=0;if(b.segel){b.hiss=b.hiss?0:1;C.S.ton.spiel('schaben',.6,J.p,.8);C.S.ton.spiel('flattern',.35,J.p,.6)}}
  let x=(k.r?1:0)-(k.l?1:0)+(J.stick?.[0]||0),f=(k.v?1:0)-(k.z?1:0)-(J.stick?.[1]||0);const l=hyp(x,f);if(l>1){x/=l;f/=l}
  // Waffe oder Paddel: zielen legt das Paddel weg, danach nimmt er es wieder
  if(J.ziel||J.zug>0||J.wurf>0||J.hieb||J.ausholen||J.stoss>0||J.deckt||J.wneu)this.wT=1.1;else this.wT-=dt;
  const paddelt=this.wT<=0,rege=paddelt&&l>.1;if(rege&&this.angel)einholen(this);this.rege+=((rege?1:0)-this.rege)*(1-Math.exp(-dt*3));J.rudert=paddelt?1:0;
  const hetz=k.lauf&&rege&&f>.2&&!this.mued?1:0;J.kraft=kl(J.kraft+(hetz?-6.5:rege?5:12)*dt,0,100);if(J.kraft<=2)this.mued=1;if(J.kraft>30)this.mued=0;
  // Takt der Schlaege. Wer nach rechts will, paddelt links
  const ph0=this.ph;if(rege||this.ph>.02){this.ph+=dt*(this.dop?hetz?1.42:1.0:hetz?.95:this.stake?.46:.64);
   if(this.ph>=1){this.ph=rege?this.ph-1:0;this.n++;if(this.dop)this.s*=-1;else if(x>.3)this.s=-1;else if(x<-.3)this.s=1;else if(this.n%4===0)this.s*=-1}
   if(ph0<.03&&this.ph>=.03&&rege){const p=b.ort(-this.s*(A.B+(this.dop?.52:.22)),this.dop?.35:this.sitzt?-.9:-.5,0,_a);C.S.ton.spiel(this.dop?'paddel':'platsch_klein',(hetz?.34:.22)*(this.dop?1.7:1),p,zf(.8,1.05));C.W.ring(p.x,p.z,.7);C.S.P.spritzer(p.x,Q()+C.W.welle(p.x,p.z)+.02,p.z,hetz?.22:.10)}
   if(ph0<.30&&this.ph>=.30&&rege)C.S.ton.spiel('schwimm'+(Math.random()*3|0),hetz?.34:.22,J.p,.8)}
  this.stake=!this.sitzt&&b.tiefe<1.9;
  const mit=crew(this).filter(P=>P.boot5.k>=1).length,y0=b.yaw;
  b.schritt(dt,{schub:rege?f:0,lenk:rege?x:0,hetz,leute:mit,puls:rege?puls(this.ph):1});b.stelle();J.yaw+=b.yaw-y0;this.h.yaw=b.yaw;
  // nach dem Einsteigen dreht sich der Blick zum Bug, ausser er zielt
  if(this.dreh>0){this.dreh-=dt;if(J.ziel)this.dreh=0;else J.yaw+=dw(J.yaw,b.yaw+PI)*(1-Math.exp(-dt*5.5))}
  if(b.stoss>.7){C.S.ton.spiel('treffer_holz',Math.min(1,.3+b.stoss*.25),b.p,.7);J.schuettel=Math.max(J.schuettel,Math.min(.7,b.stoss*.22))}
  if(b.pen>.05&&!this.lag&&b.fahrt>.4)C.S.ton.spiel('schaben',.7,b.p,.7);this.lag=b.pen>.05;
  this.wogt(dt,rege);if(C.J.reitet!==this)return;
  // der Koerper: im Stehen fest auf den Staemmen, im Sitzen auf dem Querholz
  const[a,z,art]=A.sitz[0],p=b.ort(a,z,this.sitzt?this.sH:A.deck,_a);J.p.set(p.x,this.sitzt?p.y+.76-AUGE:p.y,p.z);J.v.copy(b.v);J.tempo=b.fahrt;J.boden=true;J.bew+=((.10+.12*this.rege+Math.min(.3,Math.abs(b.rv)*.8))-J.bew)*(1-Math.exp(-dt*4));J.laerm=.12+.28*this.rege+.35*hetz;J.gang=(J.gang||0)+dt*.35;
  const rel=dw(b.yaw+PI,J.yaw);J.roll+=((b.roll*Math.cos(rel)-b.nick*Math.sin(rel))*.55-J.roll)*(1-Math.exp(-dt*10));
  J.waffen(dt,false);J.nah?.takt(dt);J.kamera(dt,false);
  H.bild(dt,C.K.C,b.yaw+PI+kl(rel,-.6,.6),A.ruder||(this.stake?'stange':'paddel'),this.ph,this.s,paddelt&&!this.angel&&J.an&&this.sicht!==0?1:0,!this.sitzt,this.rege);
  angle(this,dt);if(J.leben<J.maxLeben&&(J.ruhe=(J.ruhe||0)+dt)>7)J.leben=Math.min(J.maxLeben,J.leben+dt*2.2)}
 // Einbaum und Kajak koennen bei hohen Wellen von der Seite umschlagen. Bug in die Wellen oder Ruhe hilft
 wogt(dt){const b=this.b,kj=b.art==='kajak';if(b.art==='floss'||b.pen>.03){this.kipp=0;return}const r=Math.abs(b.roll),q=Math.max(0,r-(kj?.19:.13));this.kipp=kl(this.kipp+(q>0?q*8:-.25)*dt,0,1);
  if(this.kipp>.30&&!this.warn){this.warn=1;C.meldung(tx(kj?'kipptK':'kippt'),'boese');C.S.ton.spiel('knacks',.6,b.p,.6)}if(this.kipp<.05)this.warn=0;if(this.kipp>=1)kj&&C.J.kraft>22?this.ueber():kentere(this)}
 // Kajak: wer noch Kraft hat, rollt unter dem Wasser durch und kommt auf der anderen Seite wieder hoch
 ueber(s=Math.sign(this.b.roll)||1){if(this.roll5)return;const J=C.J;einholen(this,1);this.roll5={t:0,s};J.ziel=0;J.zug=J.wurf=0;J.hieb=null;J.kraft=Math.max(0,J.kraft-20);this.kipp=0;C.S.ton.spiel('platsch',.9,this.b.p,.85);C.S.P.spritzer(this.b.p.x,Q()+.1,this.b.p.z,1.1)}
 rolle(dt){
  const J=C.J,b=this.b,A=b.A,R=this.roll5,k=J.taste;k.hock=k.sprung=0;R.t+=dt/1.75;const t=Math.min(1,R.t),f=t*t*(3-2*t),w=b.dreh=R.s*2*PI*(f<.5?f:f+.03*Math.sin((f-.5)*4*PI));
  if(t>.42&&!R.nass){R.nass=1;C.S.ton.spiel('platsch_klein',.7,b.p,.7);C.W.schollen?.nass?.(.10)}if(t>.74&&!R.hoch){R.hoch=1;C.S.ton.spiel('platsch',.6,b.p,1.05);C.S.P.spritzer(b.p.x,Q()+.1,b.p.z,.8);C.S.ton.spiel('muehe_'+(C.v5().leute.du?.w||'m'),.4,J.p)}
  this.rege+=(0-this.rege)*(1-Math.exp(-dt*6));this.ph=.0;J.rudert=1;b.schritt(dt,{});const y0=b.yaw;b.stelle();J.yaw+=b.yaw-y0;this.h.yaw=b.yaw;
  const h=this.sH+.76,[a,z]=A.sitz[0],p=b.ort(a,z,0,_a),q=Math.sin(b.yaw),c=Math.cos(b.yaw),x=-Math.sin(w)*h;J.p.set(p.x+x*c,p.y+Math.cos(w)*h-AUGE,p.z-x*q);J.v.copy(b.v);J.tempo=b.fahrt;J.boden=true;J.laerm=.5;
  J.roll=w*Math.cos(dw(b.yaw+PI,J.yaw));J.waffen(dt,false);J.kamera(dt,false);H.bild(dt,C.K.C,b.yaw+PI,A.ruder,0,this.s,0,0,0);
  if(t>=1){this.roll5=null;b.dreh=0;J.roll=0;this.kipp=0;C.tipp('rolle14',tx('gerollt'))}}}
function kentere(f){const b=f.b,J=C.J,s=Math.sign(b.roll)||1;raus(true,s);b.kentert=1;b.hiss=0;C.S.ton.spiel('platsch',1,b.p,.7);C.S.P.spritzer(b.p.x,Q()+.1,b.p.z,1.4);C.meldung(tx('gekentert'),'boese');J.schuettel=.6}
function einsteigen(b){
 const J=C.J;if(J.reitet||b.um>.05)return;J.ziel=0;J.zug=J.wurf=0;J.taste.hock=J.taste.sprung=0;J.hieb=null;const yaw=dw(b.yaw+PI,J.yaw);J.schw=0;J.unter=false;J.K.look.tropfen=0;J.ton?.unterWasser?.(false);J.hub=0;J.reitet=new Fahrt(b);J.yaw=b.yaw+PI-yaw*-1;J.pit=kl(J.pit,-.25,.05);J.zeig();
 // abstossen: liegt es auf, rutscht es ein Stueck ins Tiefe
 if(b.pen>.01){const s=Math.sin(b.yaw),c=Math.cos(b.yaw),q=b.gl>0?-1:1;b.v.x+=s*1.5*q;b.v.z+=c*1.5*q}
 st().zuletzt=b.d?.id;C.S.ton.spiel('knacks',.4,b.p,.7);C.S.ton.spiel('platsch_klein',.4,b.p,.8);if(b.art==='kajak')C.tipp('kajak14',tx('tippKajak'));else C.tipp('boot8',tx(b.segel?'tippSegel':'tippFahrt'));if(b.segel)C.tipp('segel8',tx('tippSegel'))}
// aussteigen; ueber: ueber Bord, auch im Tiefen
function raus(ueber,seite){
 const J=C.J,f=J.reitet;if(!f?.boot)return;const b=f.b,yaw=J.yaw,pit=J.pit;let q=landung(b,ueber?1.5:2.5,!ueber);if(!q&&!ueber)return;
 einholen(f,1);f.roll5=null;b.dreh=0;J.reitet=null;J.rudert=0;J.roll=0;J.leer=0;H.bild(9,C.K.C,yaw,'paddel',0,1,0,0);H.g.visible=false;
 if(!q||seite){const p=b.ort((seite||(Math.sin(yaw-b.yaw)>0?-1:1))*(b.A.B+.75),b.A.sitz[0][1]*.5,0,_a);q=[p.x,p.z]}
 J.setze(q[0],q[1],yaw);J.pit=pit;const w=Q()+C.W.welle(q[0],q[1]);if(q[2]!==undefined){J.p.y=q[2];J.v.set(0,0,0)}else if(C.W.hw(q[0],q[1])<-1.27){J.p.y=w-1.42;J.v.set(b.v.x*.5,-.8,b.v.z*.5)}else J.v.set(0,0,0);J.zeig();
 C.S.ton.spiel('platsch_klein',.6,J.p);C.W.ring(q[0],q[1],1.2);merke();for(const P of mit)P.boot5&&aussteigen(P)}

// ---------- Gefaehrten im Boot ----------
let mit=[];
const crew=f=>mit.filter(P=>P.boot5?.b===f.b&&!P.boot5.ab);
function aussteigen(P){const q=P.boot5;if(!q||q.ab)return;const J=C.J,p=P.t.g.position,i=mit.indexOf(P);let z=landung(q.b)||[J.p.x,J.p.z];for(let k=0;k<12;k++){const a=k*2.4+i,x=z[0]+Math.sin(a)*(.6+k*.16),y=z[1]+Math.cos(a)*(.6+k*.16);if(C.W.hw(x,y)>-1&&hyp(x-J.p.x,y-J.p.z)>.8&&frei(x,y,.3)&&q.b.abstand(x,y)>.3){z=[x,y];break}}
 q.ab=1;q.k=0;q.von=[p.x,p.y,p.z];q.zu=z;q.d=Math.max(.5,hyp(z[0]-p.x,z[1]-p.z)/3)}
function los(P){const t=P.t;if(P.boot5?.r){P.boot5.r.weg()}P.boot5=null;t.sitzH=null;t.pose={};t.hoch=0;t.g.rotation.x=t.g.rotation.z=0;t.hand.L=t.hand.R=null;if(t.w)t.w.visible=true;mit=mit.filter(q=>q!==P)}
// steuert einen Gefaehrten, solange ein Boot im Spiel ist. true: er ist versorgt, gefaehrte.js hat Pause
function gefaehrte(P,dt){
 // P.fremd5: Fahrt eines Mitspielers, zu dem er gehoert (mitgeher.js)
 const f=P.fremd5!==undefined?P.fremd5:C.J.reitet?.boot?C.J.reitet:null,t=P.t,p=t.g.position,W=C.W;let q=P.boot5;
 if(!q){if(!f||P.fo?.zu!=='folge'||P.fo.K?.art)return false;const b=f.b,da=crew(f),n=b.A.sitz.length-1-(b.A.wolf&&wolfDa?0:0);if(da.length>=n)return false;const d=b.abstand(p.x,p.z);if(d>6.5&&hyp(p.x-C.J.p.x,p.z-C.J.p.z)<34)return false;let i=1;while(da.some(o=>o.boot5.i===i))i++;
  q=P.boot5={b,i,k:0,von:[p.x,p.y,p.z],d:kl(d/3.2,.55,1.9),r:new Ruder(C.S),s:i%2?1:-1};q.r.zeige(0);mit.push(P);if(d>30)q.k=1}
 if(!q.ab&&(!f||f.b!==q.b||P.fo?.zu==='heim'))aussteigen(P);
 q.k=Math.min(1,q.k+dt/q.d);const e=q.k*q.k*(3-2*q.k),b=q.b,A=b.A,[a,z,art]=A.sitz[q.i],pose={};if(Math.abs(a)>.2)q.s=Math.sign(a);
 t.v=0;P.v=0;if(P.fo){P.fo.v=0;P.fo.w=null}t.pol=null;if(t.o)t.o.blick=null;t.posenTempo=10;t.hocke=0;P.nutz={};P.greif={};
 if(q.ab){p.x=q.von[0]+(q.zu[0]-q.von[0])*e;p.z=q.von[2]+(q.zu[1]-q.von[2])*e;const g=W.hoehe(p.x,p.z),y=q.von[1]+(Math.max(W.hoehe(q.zu[0],q.zu[1]),Q()-1.08)-q.von[1])*e+Math.sin(PI*q.k)*.28;t.hoch=y-g;p.y=y;t.sitzH=null;t.v=1.4;P.yaw=Math.atan2(q.zu[0]-q.von[0],q.zu[1]-q.von[2]);t.g.rotation.set(0,P.yaw,0);t.pose={};t.hand.L=t.hand.R=null;q.r.zeige(0);if(q.k>=1){C.S.ton.spiel('platsch_klein',.35,p);W.ring(p.x,p.z,.8);los(P);return false}return true}
 const o=b.ort(a,z,A.deck,_b),x=q.von[0]+(o.x-q.von[0])*e,zz=q.von[2]+(o.z-q.von[2])*e,y=q.von[1]+(o.y-q.von[1])*e+Math.sin(PI*q.k)*.25;p.x=x;p.z=zz;t.hoch=y-W.hoehe(x,zz);q.y=y;
 P.yaw=q.k<1?Math.atan2(o.x-q.von[0],o.z-q.von[2]):b.yaw;t.g.rotation.y=P.yaw;
 if(q.k<1){t.v=2;t.pose={};t.hand.L=t.hand.R=null;return true}
 // Takt des Steuernden, etwas versetzt; ohne Fahrt ruht das Paddel quer auf den Knien
 const rege=f&&f.rege>.25&&art!=='hock',ph=rege?(f.ph+.04*q.i)%1:.98;if(rege&&f.n%4===0&&f.n!==q.n){q.n=f.n;if(Math.abs(a)<=.2)q.s*=-1}const s=q.s;
 haltung(t,art,pose,.30,ph,s,rege);const dy=art==='sitz'?-.62:0,H_=P.H;
 if(art==='hock'){t.hand.L=H_.L.set(.24,.52,.40);t.hand.R=H_.R.set(-.24,.52,.40)}
 else{griff('paddel',ph,s,dy,_a,_b);(s>0?H_.R:H_.L).copy(_a);(s>0?H_.L:H_.R).copy(_b);t.hand.L=H_.L;t.hand.R=H_.R}
 t.pose=pose;if(t.w)t.w.visible=false;return true}
let wolfDa=null;
// der Wolf sitzt vorn auf dem Floss; beim Einbaum schwimmt er hinterher
function wolf(h){
 const f=C.J.reitet?.boot?C.J.reitet:null,pl=f?.b.A.wolf;
 if(!pl){if(wolfDa){wolfDa=null;h.T.g.rotation.x=h.T.g.rotation.z=0;const z=landung(C.J.reitet?.b||B[0]||{A:BOOT.floss,ort:(a,b,c,o)=>o.copy(C.J.p)})||[C.J.p.x,C.J.p.z];h.p.x=z[0]+.4;h.p.z=z[1]}return false}
 const b=f.b;if(!wolfDa){if(b.abstand(h.p.x,h.p.z)>5&&hyp(h.p.x-C.J.p.x,h.p.z-C.J.p.z)<30)return false;wolfDa={h,b,k:0,von:h.p.clone()}}
 wolfDa.k=Math.min(1,wolfDa.k+.03);const o=b.ort(pl[0],pl[1],b.A.deck,_a),e=wolfDa.k;h.p.x=wolfDa.von.x+(o.x-wolfDa.von.x)*e;h.p.z=wolfDa.von.z+(o.z-wolfDa.von.z)*e;wolfDa.y=wolfDa.von.y+(o.y-wolfDa.von.y)*e+Math.sin(PI*e)*.3;h.vz=h.v=0;h.wasser=0;h.zy=h.yaw=b.yaw+.25;h.sitzt=e>=1?1:0;h.liegt=0;return true}

// ---------- Angeln: Handleine mit Schwimmer ----------
let gA=null;
function leine(){if(gA)return gA;const f=new Form;f.rohr([v3(0,0,0),v3(0,0,1)],.0016,FARBE.sehne,4,{seg:4,sub:1,deckel:0});const g=f.geo();gA={k:F.mesh(F.korkForm(),C.S),a:F.mesh(g,C.S),b:F.mesh(g,C.S),h:new Glied(C.K,'faust',-1),G:new T.Group};gA.G.add(gA.h.o);C.J.wurzel.add(gA.G);C.S.K.B.add(gA.k,gA.a,gA.b);return gA}
const leineAn=x=>{if(gA)for(const m of[gA.k,gA.a,gA.b,gA.G])m.visible=!!x};
// Wo oft gefischt wurde, beisst es seltener; ueber Nacht erholt es sich
const zelle=(x,z)=>Math.round(x/45)+'_'+Math.round(z/45);
function bestand(x,z){const f=st().fang,e=f[zelle(x,z)],t=C.Lb.v.tag;return e?Math.max(0,e[0]-(t-e[1])*3):0}
function wirfAus(f){const J=C.J,b=f.b;let r=null;// im Einbaum erst zur Seite hinaus, sonst liefe die Leine laengs durchs Boot
 for(const seite of b.art!=='floss'?[1,0]:[0]){for(const[a,w]of[[0,4.6],[0,6.1],[-.45,5],[.45,5],[-.9,4.4],[.9,4.4],[0,3.2]]){const x=J.p.x-Math.sin(J.yaw+a)*w,z=J.p.z-Math.cos(J.yaw+a)*w;if(C.W.hw(x,z)<-.5&&b.abstand(x,z)>.5&&(!seite||Math.abs(b.innen(x,z)[0])>b.A.B+.9)){r=[x,z];break}}if(r)break}
 if(!r){C.meldung(tx('flach'));return}const n=bestand(...r),h=C.S.Uhr.stunde,gut=h>4.5&&h<8.5||h>17.5&&h<21.5?.6:1;leine();f.angel={ph:'wurf',t:0,x:r[0],z:r[1],b:b.innen(...r),wart:zf(5,13)*gut*(1+.45*n),zupf:zf(1.5,4)};C.S.ton.spiel('schwung',.4,J.p,1.2)}
function einholen(f,leise){if(!f?.angel)return;f.angel=null;leineAn(0);if(!leise)C.S.ton.spiel('platsch_klein',.2,C.J.p,1.2)}
function welcher(x,z){const o=offen(C.W,x,z),t=-C.W.hw(x,z),r=Math.random(),h=C.S.Uhr.stunde;if(o>.6)return r<(t>2.2?.34:.18)?'hecht':'forelle';return r<(h>17||h<8?.34:.22)?'lachs':'forelle'}
const WERT={forelle:1,lachs:2,hecht:2};
function anhieb(f){const a=f.angel;if(!a)return;const art=welcher(a.x,a.z),b=WERT[art],k=zelle(a.x,a.z),fa=st().fang;fa[k]=[bestand(a.x,a.z)+1,C.Lb.v.tag];const ks=Object.keys(fa);if(ks.length>40)delete fa[ks[0]];
 C.S.ton.spiel('platsch',.5,_a.set(a.x,Q(),a.z),1.2);C.S.P.spritzer(a.x,Q()+.05,a.z,.7);C.Lb.beute({fleisch:b});C.Lb.klein({art,b});C.S.ton.spiel('fund',.5);C.meldung(`${C.t('klein.'+art)} &nbsp; +${b} ${C.t('fleisch')}`,'gut');f.angel=null;leineAn(0);f.zieht=.5}
function angle(f,dt){
 const a=f.angel;if(!a){if(gA?.k.visible)leineAn(0);return}const W=C.W,J=C.J,b=f.b;a.t+=dt;
 if(J.ziel||b.fahrt>1.9||b.tiefe<.5){einholen(f);return}
 // der Schwimmer treibt mit dem Boot
 const o=b.ort(a.b[0],a.b[1],0,_a);a.x=o.x;a.z=o.z;let y=Q()+W.welle(a.x,a.z),flug=1;
 if(a.ph==='wurf'){flug=Math.min(1,a.t/.55);if(flug>=1){a.ph='wart';a.t=0;W.ring(a.x,a.z,.7);C.S.ton.spiel('platsch_klein',.3,_b.set(a.x,y,a.z),1.3)}}
 else if(a.ph==='wart'){if((a.zupf-=dt)<0){a.zupf=zf(1.6,4.5);a.z5=.3;W.ring(a.x,a.z,.25)}a.z5=Math.max(0,(a.z5||0)-dt);y+=.012*Math.sin(a.t*2.3)-.03*Math.sin(PI*Math.min(1,a.z5/.3));if(a.t>a.wart){a.ph='biss';a.t=0;W.ring(a.x,a.z,1);C.S.ton.spiel('platsch_klein',.55,_b.set(a.x,y,a.z),.8);C.tipp('angel8',tx('tippBiss'),{eilt:1})}}
 else if(a.ph==='biss'){y-=.13+.03*Math.sin(a.t*31);if(a.t>1.15){a.ph='wart';a.t=0;a.wart=zf(6,14);C.S.ton.spiel('platsch_klein',.2,J.p);a.weg=(a.weg||0)+1}}
 leineAn(1);const g=gA,hx=.17,hy=-.205+(a.ph==='biss'?-.02:0)+.01*Math.sin(J.t*1.7),hz=-.47;g.h.o.position.set(hx,hy,hz);{const Y=_b.set(-.25,.35,-1).normalize().clone(),E=v3(.44,-.66,-.06),z=E.clone().sub(g.h.o.position);z.addScaledVector(Y,-z.dot(Y)).normalize();const X=new V().crossVectors(Y,z);g.h.o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,z));g.h.ellbogen(g.G,E,1.2)}
 const cam=C.K.C,p0=v3(hx-.01,hy+.015,hz-.05).applyMatrix4(cam.matrixWorld),p2=v3(a.x,y+.06,a.z);if(flug<1){p2.lerpVectors(p0,p2,flug);p2.y+=Math.sin(PI*flug)*1.1}
 const p1=p0.clone().lerp(p2,.55);p1.y-=(a.ph==='biss'?.02:.22)*flug;const leg=(m,p,q)=>{const d=q.clone().sub(p),l=d.length();m.position.copy(p);m.quaternion.setFromUnitVectors(_b.set(0,0,1),d.divideScalar(l||1));m.scale.set(1,1,l);m.updateMatrixWorld(true)};leg(g.a,p0,p1);leg(g.b,p1,p2);
 g.k.position.set(p2.x,p2.y-.06,p2.z);g.k.rotation.set(.12*Math.sin(J.t*1.9),0,.12*Math.cos(J.t*1.6)+(a.ph==='biss'?.5:0));g.k.updateMatrixWorld(true)}

// ---------- Was die anderen Dateien fragen ----------
const API={
 orte:()=>O,L:()=>B,flotte,gefaehrte,los5:los,wolf,ufer:(x,z,w)=>ufer(C.W,x,z,w),
 // [E] beim Schwimmen (lagerleben.js)
 schwimmer(p){return an&&!C.J.unter?anBord(p,1.25):null},
 fahrt:()=>C.J.reitet?.boot?C.J.reitet:null,
 // ein herrenloses Boot nehmen (seefahrer.js)
 liege:()=>{const o=O.find(o=>o.id==='clan');return o?[0,1,2,3].map(i=>platz(o,i)):[]},
 kann:()=>an&&!voll('einbaum'),
 // Harpune und Leine gehoeren zum Kajak (harpune.js)
 kajak:()=>st().L.some(q=>q.art==='kajak'),
 // Bauplatz fuer den Tagesplan (sippe.js): wer dort wo steht und was er tut. Der Stamm liegt quer, (s,e) zeigt zum Wasser
 baustelle(nr){
  const o=an&&O.find(o=>o.id==='clan'),w=o&&st().bau.clan;if(!w||C.v5().alarm||hyp(o.x-C.W.lager[0],o.z-C.W.lager[1])>190)return null;
  const s=Math.sin(o.yaw),e=Math.cos(o.yaw),x=o.x-s*1.1,z=o.z-e*1.1,q=w.h/WERFT[w.art].h,b=w.art==='einbaum'?q<.22?0:q<.62?1:2:0,kj=w.art==='kajak'?q<.6?1:2:0;
  // laengs des Stamms l, Abstand von seiner Mitte d (+ zum Wasser), Blick zum Stamm
  const da=(l,d,tat,m={})=>{const X=x+e*l+s*d,Z=z-s*l+e*d;return{x:X,z:Z,yaw:d>0?o.yaw+PI:o.yaw,k:'boot'+nr+tat,tat,...m}};
  if(w.art==='segel')return nr<2?da(nr*1.5-.7,-2.6,'naeh'):null;
  // erst das Gerippe binden, dann die Haut naehen
  if(kj)return nr<2?da(nr*1.9-1.1,nr?.78:-.78,kj>1?'naeh':'knuepf',{riegel:.20}):da(2.9,-1.3,'leg');
  if(w.art==='floss'){const n=1+Math.min(6,Math.floor(q*7)),d=(4-n)*.302-.15-.40,m={riegel:.34,k:'boot'+nr+'floss'+n};return[da(-.80,d,'knuepf',m),da(.95,d,'knuepf',m),da(2.75,-1.3,'leg')][nr]}
  const hack=(l,d)=>{const p=da(l,d,'hacken'),y=C.W.hoehe(x,z)-C.W.hoehe(p.x,p.z)+[.62,.46,.32][b];return{...p,ziel:[0,kl(y,.25,.95),.82]}};
  return[hack(b===1?1.95:1.25,-.84),hack(b===1?-2.1:-.95,.84),b===2?hack(-.55,-.84):da(b?-1.5:-1.9,-1.62,'leg')][nr]},
 // eigene Boote fuer die Karten
 karte:()=>B.filter(b=>b.d).map(b=>({x:b.p.x,z:b.p.z,art:b.art})),
 erbeute(b){const d={id:(st().n=(st().n||0)+1),art:b.art,segel:0,p:[b.p.x,b.p.z],yaw:b.yaw,ort:'clan'};st().L.push(d);b.d=d;b.fremd=0;B.push(b);st().zuletzt=d.id;merke()}};
function anBord(p,weit){
 let b=null,d=weit;for(const q of B){if(q.mitR)continue;const e=q.abstand(p.x,p.z);if(e<d){d=e;b=q}}if(!b)return null;
 if(b.kentert)return{art:'richten',rang:21,halten:1.6,text:tx('tun.richten'),tu:()=>{b.kentert=0;C.S.ton.spiel('platsch',.7,b.p,.8);C.S.P.spritzer(b.p.x,Q()+.1,b.p.z,.9)}};
 if(b.um>.05)return null;
 // wer am Bug oder Heck anfasst, nimmt das leichte Kajak unter den Arm
 if(b.art==='kajak'&&!C.S.gast&&b.pen>.004&&!C.J.schw&&Math.abs(b.innen(p.x,p.z)[1])>1.55)return{art:'anpacken',rang:20,text:tx('tun.trag'),tu:()=>nimm(b)};
 return{art:'einsteigen',rang:21,text:tx('tun.ein',tx('teil.'+b.art)),tu:()=>einsteigen(b)}}
// ---------- Kajak tragen ----------
let last=null;// {b,ab}: Boot unter dem Arm
function nimm(b){const J=C.J;if(last||J.traegt||J.reitet)return;J.ziel=0;J.zug=J.wurf=0;last={b,ab:null};b.v.set(0,0,0);b.w=0;J.traegt={h:'tragen',z:0,boot:1,ab:()=>lege()};C.S.ton.spiel('schaben',.4,J.p,.95);C.tipp('trag14',tx('tippTrag'))}
function lege(){const l=last,J=C.J;last=null;if(J.traegt?.boot)J.traegt=null;if(!l)return;const b=l.b;b.v.set(0,0,0);b.w=0;b.dreh=0;b.nick=b.roll=0;b.lage(1);b.anstoss();b.lage(1);b.stelle();C.S.ton.spiel(b.tiefe>.2?'platsch_klein':'schaben',.5,b.p,.9);merke()}
function trage(dt){
 const J=C.J,b=last.b,W=C.W;if(J.leben<=0||J.schw||J.reitet||drinnen(J.p)||!B.includes(b)||b.mitR||!J.traegt?.boot){lege();return}
 J.zaeh=(J.zaeh??1)*.80;const w=J.yaw+PI,s=Math.sin(w),c=Math.cos(w),x=J.p.x-c*.47+s*.42,z=J.p.z+s*.47+c*.42,g=q=>Math.max(W.hoehe(x+s*q,z+c*q),Q());
 b.p.set(x,0,z);b.yaw=w;b.w=0;b.v.set(0,0,0);const n=kl(Math.atan2(g(2)-g(-2),4),-.5,.5);b.nick+=(n*.8-b.nick)*(1-Math.exp(-dt*6));b.roll+=(.20-b.roll)*(1-Math.exp(-dt*6));
 b.y=J.p.y+.70+.018*Math.sin((J.gang||0)*PI*2);b.p.y=b.y;b.pen=1;b.tiefe=-1;b.stelle()}
// ungenutzte Boote treiben, liegen am Ufer oder kehren heim, wenn sie lange niemand braucht
function ruht(b,dt){b.rT=(b.rT||0)-dt;const c=C.J.p,d=hyp(b.p.x-c.x,b.p.z-c.z);if(d>260)return;b.schritt(dt,{rast:b.pen>.02||b.anker?1:0});b.stelle()}
export const boot={name:'boot',B:()=>B,O:()=>O,ein5:b=>einsteigen(b),aus5:x=>raus(x),wirf5:()=>wirfAus(C.J.reitet),arbeite5:(id,h)=>arbeite(O.find(o=>o.id===id),h),neu5:(art,x,z,yaw,o={})=>{const d={id:(st().n=(st().n||0)+1),art,segel:o.segel||0,p:[x,z],yaw,ort:'clan'};st().L.push(d);const b=stelle(d);b.zeige(true);return b},
 bereit(ctx){C=ctx;C.W.boot=API;H=new Haende(C.J,C.K);
  // im hohlen Rumpf liegt das Auge manchmal unter dem Spiegel, aber im Trockenen
  C.W.trocken=p=>{for(const b of flotte)if(b.A.wasser[2]&&!b.um&&Math.abs(p.x-b.p.x)+Math.abs(p.z-b.p.z)<4.5){const[q,l]=b.innen(p.x,p.z);if(Math.abs(q)<b.A.B&&Math.abs(l)<b.A.L*.95&&p.y>b.y-.15)return true}return false}},
 auf(){an=true;O=[];B=[];mit=[];wolfDa=null;sammle();for(const d of st().L)stelle(d);for(const b of B)b.zeige(hyp(b.p.x-C.J.p.x,b.p.z-C.J.p.z)<SICHT);O.forEach(richte)},
 ab(){if(last)lege();if(C.J.reitet?.boot)raus(true);merke();an=false;for(const P of[...mit])los(P);for(const b of B)b.weg();B=[];for(const o of O)raeume(o);O=[];wolfDa=null;leineAn(0);spurLeer(C.S)},
 leere(){if(last)lege();if(C.J.reitet?.boot){C.J.reitet=null;C.J.rudert=0;C.J.roll=0;H.g.visible=false}for(const P of[...mit])los(P);wolfDa=null;leineAn(0)},
 erwacht(){if(last)lege();if(C.J.reitet?.boot){const f=C.J.reitet;einholen(f,1);f.b.dreh=0;C.J.reitet=null;C.J.rudert=0;C.J.roll=0;H.g.visible=false}},
 // zu mehreren: Die Liste im Stand hat sich geaendert
 gleich(){if(!an)return;const L=st().L;for(const b of[...B])if(b!==C.J.reitet?.b&&!L.includes(b.d)){B=B.filter(q=>q!==b);b.weg5=1;b.weg()}for(const d of L){const b=B.find(q=>q.d===d);if(!b)stelle(d);else if(d.segel&&!b.segel)b.mast()}O.forEach(richte)},
 folge(){for(const b of B){if(b.mitR||b===C.J.reitet?.b||!b.d)continue;const[x,z]=b.d.p,e=hyp(x-b.p.x,z-b.p.z);if(e<1.2)continue;const k=e>25?1:.3;b.p.x+=(x-b.p.x)*k;b.p.z+=(z-b.p.z)*k;b.yaw+=dw(b.yaw,b.d.yaw)*k;if(k===1)b.lage(1)}},
 schritt(dt){if(!an)return;const f=C.J.reitet;if(last)trage(dt);for(const b of B){if(f?.b===b||b.mitR||last?.b===b)continue;b.um=kl(b.um+(b.kentert?1.6:-1.1)*dt,0,1);ruht(b,dt)}},
 bild(dt){
  if(!C)return;
  // Leute und Wolf sitzen fest im Boot: erst jetzt steht, wo es in diesem Bild ist
  for(const P of mit){const q=P.boot5,t=P.t;if(!q||q.ab||q.k<1)continue;const A=q.b.A,[a,z,art]=A.sitz[q.i],o=q.b.ort(a,z,A.deck,_a);t.g.position.copy(o);t.g.rotation.set(-q.b.nick,q.b.yaw,q.b.roll);t.g.updateMatrixWorld(true);q.r.zeige(art!=='hock','paddel',art==='steh'?1.35:1);if(art!=='hock')q.r.bild(t,q.s,q.b.yaw)}
  if(wolfDa&&C.J.reitet?.boot){const g=wolfDa.h.T.g,b=wolfDa.b;g.position.y=wolfDa.k>=1?b.ort(...b.A.wolf,b.A.deck,_a).y:wolfDa.y;g.rotation.order='YXZ';g.rotation.x=-b.nick;g.rotation.z=b.roll;g.updateMatrixWorld(true)}
  wasserBild(C.S,dt)},
 selten(){if(!an)return;const c=C.S.K.C.position;for(const b of B)b.zeige(hyp(b.p.x-c.x,b.p.z-c.z)<SICHT);O.forEach(richte);merke();if(C.S.gast)this.folge();
  const v=C.v5(),o=O[0];if(o&&!st().L.length&&!st().bau.clan&&darf(v,'floss')&&!v.alarm&&hyp(C.J.p.x-o.x,C.J.p.z-o.z)<40){if(!o.zeig){o.zeig=1;o.k='';richte(o)}C.tipp('boot8plan',tx('tipp'))}},
 zeit(h,sprung){if(!an)return;const e=C.S.Uhr.stunde,b=st();for(const o of O){if(!b.bau[o.id]||!eigen(o.id)||o.id==='clan'&&C.v5().alarm)continue;let t=h;if(h<.5)t=e>6.5&&e<20?h:0;else{t=0;for(let k=.25;k<h;k+=.5){const x=((e-k)%24+24)%24;if(x>6.5&&x<20)t+=.5}}if(t)arbeite(o,t*kraft(o.id))}
  // wer weit fort ist und schlaeft, findet sein Boot wieder an der Anlegestelle
  if(sprung&&h>3)for(const q of B){const o=O.find(o=>o.id===q.d.ort)||O[0];if(!o||q.mitR||q===last?.b||q===C.J.reitet?.b||hyp(q.p.x-C.J.p.x,q.p.z-C.J.p.z)<160||hyp(q.p.x-o.x,q.p.z-o.z)<40)continue;const i=B.filter(k=>k!==q&&hyp(k.p.x-o.x,k.p.z-o.z)<14).length,[x,z]=platz(o,i);q.p.x=x;q.p.z=z;q.yaw=o.yaw;q.v.set(0,0,0);q.kentert=q.um=0;q.hiss=q.auf=0;q.lage(1);q.stelle()}},
 suchRang:21,
 suche(p){
  if(!an||drinnen(p)||C.J.reitet)return null;if(last)return{art:'ablegen',rang:1,text:tx('tun.ab'),tu:()=>lege()};if(C.J.traegt)return null;const e=anBord(p,1.5);if(e)return e;
  const o=O.find(o=>hyp(o.x-p.x,o.z-p.z)<4.2&&(o.m||st().bau[o.id]));if(!o)return null;const w=st().bau[o.id];
  if(w)return{art:'bootbau',rang:61,halten:1.2,text:tx('tun.bau',tx('teil.'+w.art),Math.round(w.h/WERFT[w.art].h*100)),tu:()=>{C.S.ton.spiel('treffer_holz',.8,C.J.p,zf(.75,1));C.S.P.spaene(_a.set(p.x-Math.sin(C.J.yaw)*.9,p.y+.5,p.z-Math.cos(C.J.yaw)*.9),8);arbeite(o,HILF)}};
  return{art:'bootplan',rang:61,text:tx('tun.plan'),tu:()=>C.blatt('boote')}},
 blatt:{boote(el){
  const v=C.v5(),d=C.D,b=st(),kachel=(o,art)=>{const W_=WERFT[art],w=b.bau[o.id],laeuft=w?.art===art,ok=darf(v,RECHT[art]),da=b.L.filter(q=>q.art===art),fl=b.L.find(q=>q.art==='floss'&&!q.segel);let grund='';
    if(laeuft)grund=`<span class="strich"><i style="transform:scaleX(${(w.h/W_.h).toFixed(3)})"></i></span><small>${C.t('v8.wall.stunden',Math.ceil(W_.h-w.h))}</small>`;else if(w)grund=`<small>${C.t('v8.wall.anderes')}</small>`;else if(!ok)grund=`<small>${C.t('v5.blaetter.abRang',C.t('v5.rang.name.'+RAENGE[RECHTE[RECHT[art]]].id))}</small>`;else if(art==='segel'&&!fl)grund=`<small>${tx(da.length||b.L.some(q=>q.segel)?'segelDa':'erstFloss')}</small>`;else if(art!=='segel'&&voll(art))grund=`<small>${tx(art==='kajak'?'vollK':'voll')}</small>`;
    const kann=d.kann(W_.k),unten=grund||`<span class="preis">${Object.entries(W_.k).map(([a,n])=>`<b class="${d.hab(a)>=n?'':'fehlt'}">${n}${Z[a]}</b>`).join('')}</span>`;
    return`<button class="wa-teil ${laeuft?'laeuft':''}" ${!grund&&kann?`data-bootbau="${o.id}|${art}"`:'disabled'}><i>${ZEICHEN[art]}</i><strong>${tx('teil.'+art)}</strong><p>${tx('was.'+art)}</p>${unten}</button>`};
  const name=id=>id==='clan'?C.t('v8.wall.lager'):C.t('v7.siedlung.ort.'+id),zahl=a=>b.L.filter(q=>q.art===a).length,hat=[['floss',zahl('floss')],['einbaum',zahl('einbaum')],['kajak',zahl('kajak')]].filter(q=>q[1]).map(([a,n])=>`${n} × ${tx('teil.'+a)}`).join(', ');
  el.innerHTML=`${leiste('siedlungen')}<div class="wa-blatt"><p>${tx('text')}</p>${hat?`<p><b>${tx('hat')}</b> ${hat}</p>`:''}${O.filter(o=>eigen(o.id)).map(o=>`<section><h3>${name(o.id)}</h3><div class="wa-reihe">${['floss','einbaum','kajak','segel'].map(a=>kachel(o,a)).join('')}</div></section>`).join('')}</div>`;return tx('titel')}},
 klick(k){const q=k.dataset.bootbau;if(!q)return false;const[id,art]=q.split('|'),o=O.find(o=>o.id===id),b=st();if(!o||!eigen(id)||b.bau[id]||!darf(C.v5(),RECHT[art])||art!=='segel'&&voll(art))return true;const fl=b.L.find(x=>x.art==='floss'&&!x.segel);if(art==='segel'&&!fl||!C.D.zahle(WERFT[art].k))return true;
  b.bau[id]={art,h:0,...(art==='segel'?{an:fl.id}:{})};richte(o);C.S.ton.spiel('schaben',.7);C.sichern();C.zeige('boote');return true},
 marken(){const o=[];if(C.J.reitet||last)return o;const b=B.find(q=>q.d.id===st().zuletzt);if(b&&!b.mitR){const d=hyp(b.p.x-C.J.p.x,b.p.z-C.J.p.z);if(d>22&&d<900)o.push({x:b.p.x,z:b.p.z,zeichen:'boot',text:d>60?Math.round(d/10)*10+' m':'',farbe:'#9fd0dc'})}return o},
 hoert:{siedlung(){if(an){sammle();O.forEach(richte)}}}};
const S_=d=>`<svg class="bild" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ZEICHEN={floss:S_('<path d="M3 14h18M3 17h18M5 14l-1 3M9 14l-1 3M13 14l-1 3M17 14l-1 3M21 14l-1 3M2 20.500c2 1.500 4 1.500 6 0s4-1.500 6 0 4 1.500 6 0M16 14 10 3"/>'),einbaum:S_('<path d="M1.500 11c2 5 5 6.500 10.500 6.500S20.500 16 22.500 11c-3 1.500-6.500 2-10.500 2s-7.500-.5-10.500-2zM15 13 9 4M7.300 2.500l3 2.700M2 20.500c2 1.500 4 1.500 6 0s4-1.500 6 0 4 1.500 6 0"/>'),kajak:S_('<path d="M1 13.500c3.500 2.600 7 3.500 11 3.500s7.500-.9 11-3.500c-3.500-1.300-7-1.800-11-1.800s-7.500.5-11 1.800zM9.800 13.400h4.400M4 4l16 5.500M3 2.800l2.600 2.400M18.400 8l2.800 2.600M2 20.500c2 1.500 4 1.500 6 0s4-1.500 6 0 4 1.500 6 0"/>'),segel:S_('<path d="M12 2v18M5 4.500h14M6 4.500c1 5 1 6.500-1 11h14c-2-4.500-2-6-1-11M3 20h18"/>')};
