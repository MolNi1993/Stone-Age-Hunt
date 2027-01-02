// Befestigungen im Spiel: bauen, ausbessern, Tor, Feuer, Wehrgang, Torhaus, Wachturm, Belagerung, Blatt. Rechnung: wall.js, Formen: wallform.js
//
// Alle anderen Dateien fragen nur W.wall?.… (unten API). Stand: v5.wall[id], id: 'clan' oder ein Siedlungsplatz.
// Das Holz sind Kreise in W.sperren mit q.wall=id; die des Tors haben q.torw, liegen bei offenem Tor weit weg und fehlen im Wegeraster.
import {T,U} from './kern.js';import {drinnen} from './modus.js';import {darf,RAENGE,RECHTE} from './rang.js';import {istErwachsen,leute} from './personen.js';import {leiste} from './blaetter5.js';import {Z} from './zeichen.js';import {V5} from './anschluss.js';import {TAFEL} from './stammtafel.js';
import * as R from './wall.js';import * as SW from './stammwall.js';import * as GR from './gross.js';import {LEITERN,wohin} from './klettern.js';import {Wallform,DACH,BUEHNE,HOCH,MAUER,TORHAUS,SPITZE,LEITER,sprossenFuss,turmOrt,leiterOrt,holzOrt,torhausOrt,torhausLeiter,geraet,wurfstein} from './wallform.js';
import * as WA from './wehranlagen.js';
const kl=T.MathUtils.clamp,hyp=Math.hypot,PI=Math.PI,zf=(a,b)=>a+Math.random()*(b-a),WEG=-9999,_v=new T.Vector3;
const tx=(k,...a)=>C.t('v8.wall.'+k,...a);
// Sicht: ab da stehen die Modelle; HOLZ: Schaden eines Hiebs auf Holz; HILF: Stunden je Handgriff des Spielers; FLICK: Zustand je Handgriff
const SICHT=650,HOLZ={speer:6,keule:10,axt:15},HILF=.25,FLICK=.22,STEIG=2.6,VORAN=25;
let C=null,O=[],an=false,takt=0,rasterT=0,rasterNeu=false,klettert=null,stichT=0;
const st=()=>C.v5().wall??={},Ge=()=>C.St?.gebiete;
// 'clan+1' ist der Vorwall um 'clan': gleicher Herr, gleiche Leute, gleicher Kampf
const G_=R.grundId,eigen=i=>{const id=G_(i);return id==='clan'||Ge()?.herr(id)==='clan'};
const stufe=id=>GR.stufeVon(C.v5(),G_(id));
// Es wird immer nur an einem Ring gebaut
const grund=(s,t)=>R.grund(s.w,t,stufe(s.id))||(O.some(q=>q!==s&&q.basis===s.basis&&q.w.bau)?'anderes':null);
// Lager eines anderen Spielers: Schaden und Bau rechnet sein Browser
const nachbar=i=>{const id=G_(i);return id!=='clan'&&!!TAFEL[id]&&C.St.mensch(id)};
// Lager eines Stamms, den das Spiel fuehrt: Er befestigt es selbst (stammwall.js)
const ki=i=>{const id=G_(i);return id!=='clan'&&!!TAFEL[id]&&!C.St.mensch(id)};
const kampfUm=i=>{const v=C.v5(),id=G_(i);return v.kaempfe.some(k=>TAFEL[id]?k.art==='lager'&&k.b===id||k.art==='feld'&&(k.a===id||k.b===id)&&ki(id)&&hyp(k.ort[0]-TAFEL[id].ort[0],k.ort[1]-TAFEL[id].ort[1])<60:k.gebiet===id)};
const platzVon=(q,w)=>R.platz(q.id,q.x,q.z,q.tor,C.v5(),!!w.ki);
const nacht=()=>{const h=C.S.Uhr.stunde;return h<5.5||h>20.8};
// Macht dieses Lager uns nicht auf? Wer die Fackel statt der Waffe traegt, kommt am Tag in Frieden
const sperrt=s=>nachbar(s.id)?C.St.feind('clan',s.id):ki(s.id)&&C.St.steht(s.basis)&&C.St.feind('clan',s.basis)&&(nacht()||(C.J.wneu||C.J.waffe)!=='fackel');
const name=id=>R.lage(id)?tx('vorwall'):id==='clan'?tx('lager'):C.t('v7.siedlung.ort.'+id);
// Wem gehoert der Platz?
// gehoert einem anderen Spieler, ob Lager oder Aussenposten
const mensch=i=>{const h=herrVon(i);return!!h&&h!=='clan'&&!!C.St.mensch(h)};
const herrVon=i=>{const id=G_(i);return id==='clan'||TAFEL[id]?id:Ge()?.herr(id)};
// wer gerade gegen uns kaempft, am Platz eines anderen Spielers gegen ihn. mitB: ein Abbild, den Kampf fuehrt der Gastgeber
const feind=(k,id='clan')=>{
 if(!k||k.tot||!k.kopf?.dabei)return false;if(eigen(id))return k.partei!=='clan'&&(!!k.kopf.G?.ich||!!k.kopf.mitB&&C.St.feind('clan',k.partei));
 const h=herrVon(id),g=k.kopf.G;if(!h||k.partei===h)return false;if(!g)return!!k.kopf.mitB&&C.St.feind(h,k.partei);
 const s=g.k.b===h?'b':g.k.a===h&&ki(id)?'a':null;return!!s&&k.kopf.s!==s};
// der Ring, dessen Linie am naechsten ist; r: so weit darf man hoechstens davor stehen
const bei=(x,z,r=40)=>{let b=null,d=1e9;for(const s of O){const e=hyp(x-s.p.x,z-s.p.z)-s.p.r;if(e<r&&Math.abs(e)<d){d=Math.abs(e);b=s}}return b};

// ---------- Plaetze ----------
function sammle(){
 const v=st(),L=[{id:'clan',x:C.W.lager[0],z:C.W.lager[1],tor:0}];
 for(const p of Ge()?.L||[])if(v[p.id]||eigen(p.id))L.push(p);
 for(const p of C.W.plaetze)if(p.spieler&&v[p.id])L.push({id:p.id,x:p.x,z:p.z,tor:0});else if(p.stamm===p.id&&!p.siedlung&&!p.spieler&&ki(p.id)&&SW.PLAN[p.id]&&(v[p.id]||C.St.welt))L.push({id:p.id,x:p.x,z:p.z,tor:p.tor??0});
 // Vorwall: gibt es am Hauptlager ab einer hoeheren Lagerstufe
 for(const q of[...L])if((q.id==='clan'||TAFEL[q.id])&&(v[q.id+'+1']||q.id==='clan'&&stufe('clan')>=R.VOR.stufe))L.push({...q,id:q.id+'+1'});
 for(const s of[...O])if(!L.some(p=>p.id===s.id))raeume(s);
 for(const q of L)if(!O.some(s=>s.id===q.id)){
  const w=v[q.id]??=R.neu(),k=ki(q.id);R.glatt(w);
  // ein Mensch hat den Stamm uebernommen oder verlassen: anderer Ring, gleiche Wand
  if(C.St.welt&&q.id!=='clan'&&TAFEL[G_(q.id)]&&!!w.ki!==k){const n0=w.ki?R.RING.ki.n:R.platz(q.id,0,0,0,C.v5()).n;if(k)SW.beginn(w,q.id,C.St.jetzt/24);else delete w.ki;const n1=platzVon(q,w).n;if(n0!==n1)R.versetze(w,n0,n1)}
  O.push({id:q.id,basis:G_(q.id),p:platzVon(q,w),w,f:null,auf:0,soll:0,offen:false,zuT:0,hand:0,tk:[],k:'',kk:'',fl:{},licht:null,druck:0,stoss:0,feind:false,tonT:0,plan:null})}
 // der aeussere Ring steht immer vor dem inneren: So fragen ihn Wege und Angreifer zuerst
 O.sort((a,b)=>R.lage(b.id)-R.lage(a.id))}
function raeume(s){WA.raeume(s);s.f?.weg();s.f=null;loescheAlle(s);C.W.kahl('wall_'+s.id,[]);C.W.rode('wall_'+s.id,[]);C.W.sperren=C.W.sperren.filter(q=>q.wall!==s.id);if(s.licht){s.licht.an=false;C.W.feuer=(C.W.feuer||[]).filter(q=>q!==s.licht);s.licht=null}O=O.filter(q=>q!==s)}
const aus=f=>{for(const q of f||[])q.an=0};
function loescheAlle(s){for(const i in s.fl)aus(s.fl[i]);s.fl={}}
// Formen, Sperren, Boden und Aussparung an den Stand angleichen
function richte(s,gleich){if(C.S.K.Vd)C.S.K.Vd.alt=true;/* was steht, versperrt den Blick neu */
 const{p,w}=s,pi=R.pf(p),tuer=!!w.hat.pforte&&R.steht(w,pi),k=w.z.map((x,i)=>x>0?w.m[i]?2:1:0).join('')+'|'+(w.hat.turm||0)+(w.hat.torhaus||0)+'|'+(w.hat.tor&&w.t>0&&R.steht(w,0)?1:0)+(tuer?1:0);
 if(k!==s.k){s.k=k;const Q=[],kr=(a,r,q,t)=>{const[x,z]=R.punkt(p,a,r),e=[x,z,q];e.wall=s.id;if(t){e.torw=1;e.z0=z;if(t===2?s.pfO:s.offen)e[1]=WEG}Q.push(e);return e},aT=R.winkel(p,pi),neben=a=>Math.abs(Math.atan2(Math.sin(a-aT),Math.cos(a-aT)))*p.r;s.tk=[];s.pk=[];
  const n=Math.round(2*PI*p.r/.70);
  for(let j=0;j<n;j++){const a=p.tor+j/n*2*PI,i=R.abschnitt(p,...R.punkt(p,a,p.r)),quer=Math.min(j,n-j)/n*2*PI*p.r;if(R.steht(w,i)&&quer>R.TOR+.52&&!(tuer&&neben(a)<R.PFORTE+(w.m[pi]?.80:.62)))kr(a,p.r,w.m[i]?.72:.55)}
  if(R.steht(w,0))for(const e of[-1,1])kr(p.tor+e*(R.TOR+.5)/p.r,p.r,.5);
  if(w.hat.tor&&w.t>0&&R.steht(w,0))for(let j=-2;j<=2;j++)s.tk.push(kr(p.tor+j*.62/p.r,p.r,.5,1));
  if(tuer){for(const e of[-1,1])kr(aT+e*(R.PFORTE+.42)/p.r,p.r,.40);for(const q of[-.32,.32])s.pk.push(kr(aT+q/p.r,p.r,.42,2))}
  if(w.hat.turm){const o=turmOrt(p),S_=Math.sin(o.yaw),C_=Math.cos(o.yaw);for(const a of[-1.2,1.2])for(const b of[-1.2,1.2]){const e=[o.x+S_*a+C_*b,o.z+C_*a-S_*b,.36];e.wall=s.id;Q.push(e)}}
  if(w.hat.torhaus)for(const a of[-1.56,.62])for(const e of[-1,1])kr(p.tor+e*2.36/(p.r+a),p.r+a,.32);
  C.W.sperren=(C.W.sperren||[]).filter(q=>q.wall!==s.id).concat(Q);rasterNeu=true;if(gleich)raster()}
 const kk=[w.z,w.d,w.s,w.e,w.l].map(A=>Array.from(A,x=>x===undefined?0:1).join('')).join('|')+'|'+w.g+(w.hat.eimer||0)+(w.hat.pforte||0)+(w.hat.bruecke||0);
 if(kk!==s.kk){s.kk=kk;C.W.kahl('wall_'+s.id,R.kahl(p,w));ringe()}
 reichweite();const rk=[p.r,R.lage(s.id)&&(w.z.length||w.bau)?1:0,w.g||w.s.length?1:0].join();if(rk!==s.rk){s.rk=rk;rode(s)}
 s.f?.zeige(w)}
// Wegeraster, in denen die Wand steht
function raster(){
 rasterNeu=false;rasterT=.5;const{Si}=C;
 if(Si.wege&&Si.an!==false)Si.wege.baue();
 for(const g of C.Kr?.G||V5.teile.find(x=>x.name==='krieger')?.G||[])g.raster?.baue();
 for(const id in C.Sl?.L||{})C.Sl.L[id].heim?.wege?.baue();
 const F=V5.teile.find(x=>x.name==='fremde')?.lager;for(const id in F||{})F[id].wege?.baue()}
// Das Gelaende kann zwei Graeben zugleich aussparen: die naechsten
function ringe(){
 const c=C.S.K.C.position,L=O.filter(s=>s.w.g).sort((a,b)=>hyp(a.p.x-c.x,a.p.z-c.z)-hyp(b.p.x-c.x,b.p.z-c.z)),g=C.W.gx;if(!g?.uRing)return;
 for(let i=0;i<2;i++){const s=L[i],B=s&&s.f&&R.grabenBogen(s.p,s.w);if(!B){g.uRing.value[i].w=0;continue}g.uRing.value[i].set(s.p.x,s.p.z,s.p.r+R.GRABEN.ab,R.GRABEN.b+.05);g.uRingT.value[i].set(s.p.tor,B[0]-.002,B[1]+.002,0)}
 const E=O.filter(s=>s.w.g||s.w.e.length);
 C.W.graben=E.length?(x,z)=>{for(const s of E){const a=x-s.p.x,b=z-s.p.z,d=a*a+b*b,r=s.p.r+R.GRABEN.ab+1,i=s.p.r-R.GANG.fuss;if(d<r*r&&d>i*i)return R.relief(s.p,s.w,x,z)}return 0}:null;
 C.W.neu=true}
// Bis wohin reicht der aeusserste Ring? Danach richten sich Wege, Zuege, Haendler und das Wegeraster des Lagers
function reichweite(){
 for(const p of C.W.plaetze){if(!p.id||p.siedlung)continue;const s=O.find(s=>s.basis===p.id&&R.lage(s.id)&&(s.w.z.length||s.w.bau)),r=s?s.p.r:undefined;if(p.aussen===r)continue;p.aussen=r;
  if(C.St)C.St.wege={};if(p.id==='clan'&&C.Si)C.Si.wegeNeu=true;C.W.neu=true}}
// Baeume im Streifen einer Anlage; innerhalb des Lagerrings rodet grosslager.js
function rode(s){const{p,w}=s,L=[],kreis=(r,q)=>{const n=Math.ceil(2*PI*r/(q*1.3));for(let i=0;i<n;i++)L.push([...R.punkt(p,i/n*2*PI,r),q])};
 if(R.lage(s.id)&&(w.z.length||w.bau))kreis(p.r+.4,3);if(w.g||w.s.length)kreis(p.r+4.4,2);C.W.rode('wall_'+s.id,L)}
function sicht(){
 const c=C.S.K.C.position;let neu=false;
 for(const s of O){const d=hyp(c.x-s.p.x,c.z-s.p.z);if(!s.f&&d<SICHT){s.f=new Wallform(C.S,s.p);s.f.aussen=s.aussen=O.some(q=>q!==s&&q.basis===s.basis&&R.lage(q.id)>R.lage(s.id)&&q.w.z.length);s.f.zeige(s.w);s.f.auf=s.auf;s.f.stelle();s.f.stellePforte(s.pf||0);neu=true}else if(s.f&&d>SICHT+120){s.f.weg();s.f=null;neu=true}s.f?.fern(d,C.S.K.C.position)}
 if(neu||O.filter(s=>s.w.g).length>2)ringe()}

// ---------- Tor ----------
// Mitspieler im gemeinsamen Spiel: Ihnen gehen unser Tor und unsere Bruecke ebenso auf
const mitUns=(s,f)=>!!C.S.mitOrte&&!C.v5().sitze&&eigen(s.id)&&C.S.mitOrte.some(f);
function tor(s,dt){
 const{p,w}=s,{S,J}=C;if(!w.hat.tor||w.t<=0||!R.steht(w,0)){s.offen=false;s.auf=s.soll=0;return}
 const[x,z]=R.punkt(p,p.tor,p.r),nah=q=>hyp(q.x-x,q.z-z);
 if((s.tT=(s.tT||0)-dt)<0){s.tT=.12;
  // Feinden macht am Lager eines anderen Spielers niemand auf, auch ihren Leuten nicht
  const sperr=sperrt(s),da=J.an&&J.leben>0?nah(J.p):99,ich=sperr||J.turm?99:da;s.feind=S.kaempfer.some(k=>feind(k,s.id)&&nah(k.p)<8)||sperr&&ki(s.id)&&da<7;
  // Wir haben es von innen aufgestossen (sturm.js): Es bleibt offen, bis einer der Ihren es wieder zuzieht
  if(w.auf){if(S.leute.some(t=>!t.weit&&t.lieg==null&&(t.huelle?.partei||t.d?.stamm)===s.basis&&nah(t.g.position)<1.9)&&!S.kaempfer.some(k=>feind(k,s.id)&&nah(k.p)<5)&&da>3&&!S.gaeste?.some(q=>nah(q.p)<3)){if((s.zuG=(s.zuG||0)+.12)>1.2)delete w.auf}else s.zuG=0;s.soll=1;if(w.auf)s.zuT=.4}
  else if(!C.St.steht(s.basis)&&ki(s.id)||/* Ausfall */ki(s.id)&&s.ausfall>C.S.zeit)s.soll=1;else
  // wer ueber die Leiter hereingekommen ist, macht den anderen von innen auf
  if(s.feind){if(ich>3.8)s.hand=0;const da_=S.kaempfer.some(k=>feind(k,s.id)&&nah(k.p)<2.1&&R.abstand(p,k.p.x,k.p.z)<p.r-.5);s.riT=da_?(s.riT||0)+.12:0;const innen=da_&&(!w.hat.riegel||s.riT>RIEGELZEIT);if(innen&&!s.innen&&eigen(s.id))C.meldung(tx('innen'),'boese');s.innen=innen;s.soll=s.hand||innen?1:0}
  else{s.hand=0;/* wer reitet, braucht frueher freie Bahn */const will=ich<3.2+hyp(J.v.x,J.v.z)*.3||mitUns(s,q=>nah(q)<3.2)||S.leute.some(t=>!t.weit&&t.lieg==null&&!(t.hoch>1)/* wer oben im Torhaus steht, will nicht hinaus */&&!(sperr&&(t.P||t.huelle?.partei==='clan'))&&(nah(t.g.position)<1.3||t.v>.2&&nah(t.g.position)<2.6))||S.gefolge.some(q=>!q.tot&&nah(q.p)<(q.v>.2?2.6+q.v*.3:1.5));
   if(will)s.zuT=1.3;s.soll=s.zuT>0?1:0}}
 s.zuT-=dt;const alt=s.auf;s.auf=kl(s.auf+Math.sign(s.soll-s.auf)*dt*1.5,0,1);if(Math.abs(s.auf-s.soll)<dt*1.5)s.auf=s.soll;
 if(s.soll!==s.sollAlt){s.sollAlt=s.soll;S.ton.spiel('schaben',.55,_v.set(x,p.y+1,z),.55)}
 s.stoss=Math.max(0,s.stoss-dt*5);
 if(alt!==s.auf||s.stoss>0||s.stossAlt){s.stossAlt=s.stoss>0;if(s.f){s.f.auf=s.auf;s.f.stelle(s.stoss*Math.sin(s.stoss*9))}}
 const offen=s.auf>.4;if(offen!==s.offen){s.offen=offen;for(const q of s.tk)q[1]=offen?WEG:q.z0}}

// Seitentor: geht nur fuer die eigenen Leute auf, und nur solange dort kein Gegner lauert. Wir selbst duerfen immer hinaus
const RIEGELZEIT=3;
function pforte(s,dt){
 const{p,w}=s;if(!w.hat.pforte||!R.steht(w,R.pf(p))){if(s.pf||s.pfO){s.pf=0;s.pfO=false}return}
 const{S,J}=C,[x,z]=R.punkt(p,R.winkel(p,R.pf(p)),p.r),nah=q=>hyp(q.x-x,q.z-z);
 if((s.pT=(s.pT||0)-dt)<0){s.pT=.12;const h=herrVon(s.id),mein=eigen(s.id),ich=mein&&J.an&&J.leben>0&&nah(J.p)<(J.reitet?3:1.9);
  if(ich||!S.kaempfer.some(k=>feind(k,s.id)&&nah(k.p)<4.5)&&(S.leute.some(t=>!t.weit&&t.lieg==null&&(t.huelle?.partei||t.d?.stamm)===h&&(nah(t.g.position)<1.2||t.v>.2&&nah(t.g.position)<2.3))||mein&&S.gefolge.some(q=>!q.tot&&nah(q.p)<1.6)))s.pfT=.9}
 s.pfT=(s.pfT||0)-dt;const soll=s.pfT>0?1:0,alt=s.pf||0;if(soll!==(s.pfS||0)){s.pfS=soll;S.ton.spiel('schaben',.32,_v.set(x,p.y+1,z),.85)}
 s.pf=kl(alt+Math.sign(soll-alt)*dt*2.2,0,1);if(s.pf!==alt)s.f?.stellePforte(s.pf);
 const offen=s.pf>.45;if(offen!==!!s.pfO){s.pfO=offen;for(const q of s.pk||[])q[1]=offen?WEG:q.z0}}

// ---------- Schaden und Feuer ----------
function bricht(s,i,feuer){
 const{S,W}=C,[x,z]=R.punkt(s.p,R.winkel(s.p,i),s.p.r),q=new T.Vector3(x,W.boden(x,z)+1,z);
 if(i===0){s.offen=false;delete s.w.auf}if(s.w.u)delete s.w.u[i];
 const stein=i&&s.w.m[i];S.ton.spiel(stein?'sturz_gross':'palisade_bricht',stein?.9:1.1,q);S.ton.spiel(stein?'treffer_stein':'treffer_holz',1,q,.6);if(!stein)S.P.spaene(q,34);S.P.staub(x,q.y-.9,z,stein?2:1.2);aus(s.fl[i]);delete s.fl[i];
 if(s.plan?.i===i)s.plan=null;richte(s,true);
 const d=hyp(C.J.p.x-x,C.J.p.z-z);if(eigen(s.id)&&d<160)C.meldung(tx(i===0?'bruch.tor':feuer?'bruch.feuer':stein?'bruch.mauer':'bruch.wand'),'boese');
 else if(ki(s.id)&&d<90&&(C.St.feind('clan',s.basis)||kampfUm(s.id)))C.meldung(C.t('v13.sturm.bresche.'+(i===0?'tor':stein?'mauer':'wand')),'gut')}
function brennt(s,dt){
 const{S,W,J}=C,{p,w}=s,u=S.Uhr,mit=S.mitglied;/* im gemeinsamen Clan rechnet nur der Gastgeber, sonst braennte es doppelt so schnell */if(!mit&&(eigen(s.id)||!mensch(s.id)&&C.St.welt))for(const i of R.brenne(p,w,dt,u.w[1]))bricht(s,i,1);
 for(const i in s.fl)if(!w.br[i]){aus(s.fl[i]);delete s.fl[i]}
 let nah=null,nd=1e9;
 for(const k in w.br){const i=+k,[x,z]=R.punkt(p,R.winkel(p,i),p.r),g=w.br[i];if(s.f){const F=s.fl[i]??=[-1,0,1].map(e=>{const[a,b]=R.punkt(p,R.winkel(p,i)+e*1.65/p.r,p.r+.12);return S.P.feuer(a,W.boden(a,b)+.4,b,.4)});F.forEach((f,n)=>{const q=n===1?g:kl(g*1.5-.5,.12,1);f.k=.35+.95*q;f.y=W.boden(f.x,f.z)+.25+.55*q})}const d=hyp(J.p.x-x,J.p.z-z);if(d<nd){nd=d;nah={x,z,g}}}
 s.licht??=(()=>{const l={x:0,y:-99,z:0,k:0,an:false,wall:1};(W.feuer??=[]).push(l);return l})();
 if(nah){Object.assign(s.licht,{x:nah.x,y:W.boden(nah.x,nah.z)+1.6,z:nah.z,k:1.6*nah.g,an:true});if((s.tonT-=dt)<0){s.tonT=2.4;S.ton.spiel('feuer',.6,_v.set(nah.x,s.p.y+1,nah.z))}}else s.licht.an=false;
 // Leute loeschen, sobald niemand mehr kaempft. Stehen Eimer bereit, auch mitten im Kampf
 if((s.nassT=(s.nassT||0)-dt)<0){s.nassT=2.5;const kampf=kampfUm(s.id),i=Object.keys(w.br)[0],fremd=ki(s.id)&&C.St.welt;
  if(i!==undefined&&!mit&&(eigen(s.id)||fremd)&&(!kampf||w.hat.eimer)){const n=fremd?leute(C.v5(),s.id).filter(d=>istErwachsen(d)&&d.nieder==null).length:arbeiter(s.id),[x,z]=R.punkt(p,R.winkel(p,+i),p.r-.6);
   if(n){R.loesche(w,+i,(kampf?.13:.05*n*(w.hat.eimer?1.6:1)));if(w.hat.eimer){S.ton.spiel('platsch_klein',.5,_v.set(x,p.y+1,z),.8);S.P.staub(x,p.y+1.4,z,1.2,[.7,.7,.72])}}}}
 s.f?.zeige(w)}

// ---------- Bauen ----------
const arbeiter=i=>{const v=C.v5(),id=G_(i);return id==='clan'?leute(v,'clan').filter(d=>istErwachsen(d)&&d.nieder==null&&!d.heim&&d.id!=='du').length:(Ge()?.leute(id)||[]).filter(d=>istErwachsen(d)&&d.nieder==null).length*1.8};
const kraft=i=>{const id=G_(i),n=arbeiter(id);return n?(id==='clan'&&GR.gibtGruppen(C.v5())?GR.baukraft(C.v5(),id,n):kl(n/6,.35,1.5)*(GR.rar(C.v5(),'beil')?1.25:1))*(C.S.segen?.('clan','bau')??1):0};
// so viele der letzten h Stunden waren hell genug zum Arbeiten
function helle(h){const e=C.S.Uhr.stunde;if(h<.5)return e>6.5&&e<20?h:0;let s=0;for(let k=.25;k<h;k+=.5){const x=((e-k)%24+24)%24;if(x>6.5&&x<20)s+=.5}return s}
function fertig(s,t,b){
 richte(s);if(t==='stueck'){C.S.ton.spiel('erfolg',.4);C.D.ep(Math.max(3,Math.round(60*(b?.L?.length||1)/s.p.n)));C.meldung(C.t('v15.frei.fertig',tx('teil.'+(b?.t||'palisade'))),'gut');C.sichern();return}
 C.S.ton.spiel('erfolg',.6);C.D.ep(60);
 C.karte(tx('teil.'+t),tx('fertig.'+t),6500);C.sichern()}
// Ein fremdes Lager baut und flickt bei Tag, ohne dass jemand etwas dafuer tut
function fremdbau(s,h,t,sprung){
 const v=C.v5(),n=leute(v,s.id).filter(d=>istErwachsen(d)&&d.nieder==null).length,S_=v.staemme[s.id],eilig=C.St.tag-(S_?.sturmTag??-99)<12;
 if(sprung&&Object.keys(s.w.br).length){for(const i in s.w.br)if(+i)s.w.z[i]=Math.max(0,s.w.z[i]-.3);s.w.br={}}
 if(!t||!n)return;if(s.w.u&&![C.J,...C.S.gaeste||[]].some(q=>hyp(q.p.x-s.p.x,q.p.z-s.p.z)<=s.p.r+45))delete s.w.u;const k=Math.floor(R.anteil(s.id,s.w,s.p.n)*s.p.n),e=SW.schritt(s.p,s.w,C.St.jetzt/24,t,n,eilig);
 if(e||k!==Math.floor(R.anteil(s.id,s.w,s.p.n)*s.p.n))richte(s);
 if(R.bessere(s.w,t,n*4)&&((s.bT=(s.bT||0)+h)>.3||sprung)){s.bT=0;richte(s)}}
function arbeite(s,h){
 const{w}=s,b=w.bau,t=R.baue(s.p,w,h);richte(s);if(t)fertig(s,t,b);return t}

// ---------- Was die anderen Dateien fragen ----------
const API={
 // Was den Blick versperrt (verdeckt.js): heile Abschnitte der Palisaden und Mauern ohne Tore, [x0,z0,x1,z1,Oberkante]. Die Spitzen zaehlen nicht, zwischen ihnen sieht man durch
 blickdicht(b){const L=[];for(const{p,w}of O){if(!w.z?.length||hyp(p.x-b.x,p.z-b.z)>p.r+260)continue;const pi=w.hat.pforte?R.pf(p):-1,q=PI/p.n;for(let i=1;i<p.n;i++){if(i===pi||!(w.z[i]>.9)&&!w.m?.[i]||w.br?.[i])continue;const a=R.winkel(p,i),[x0,z0]=R.punkt(p,a-q,p.r),[x1,z1]=R.punkt(p,a+q,p.r);L.push([x0,z0,x1,z1,Math.min(C.W.boden(x0,z0),C.W.boden(x1,z1),C.W.boden((x0+x1)/2,(z0+z1)/2))+1.8])}}return L},
 // alle Ringe; dabei merkt sich jeder, seit welchem Tag ein Teil steht (verwittern.js). Was beim Laden schon da war, ist so alt wie das Lager
 alter5(tag){for(const s of O){const w=s.w;if(!w.al){w.al={};for(const t in w.hat)w.al[t]=null}for(const t in w.hat)if(!(t in w.al))w.al[t]=tag}return O},
 orte:()=>O,helle:h=>helle(h),
 // Das Lager ist gewachsen: dieselbe Wand steht weiter aussen (grosslager.js)
 wachse(basis){for(const s of O)if(s.basis===basis)API.groesser(s);sammle();for(const s of O)s.p.y??=C.W.boden(s.p.x,s.p.z);sicht();C.W.freibau?.gewachsen()},
 // Sperren haben sich geaendert: Wege bald neu rechnen
 neuRaster(){rasterNeu=true},
 groesser(s){const id=s.id,n0=s.p.n;s.f?.weg();s.f=null;loescheAlle(s);C.W.kahl('wall_'+id,[]);s.p=Object.assign(platzVon({id,x:s.p.x,z:s.p.z,tor:s.p.tor},s.w),{y:s.p.y});if(n0!==s.p.n)R.versetze(s.w,n0,s.p.n);s.k=s.kk='';s.plan=null;if(C.J.turm?.id===id)C.J.turm=null;richte(s,true);sicht();ringe();C.W.neu=true},
 // naechster Punkt [x,z] um Holz herum und durch Tor und Luecken; null: geradeaus
 // Zwei Ringe um dieselbe Mitte: Der Weg durch den aeusseren ist das Ziel fuer den inneren
 umweg(ax,az,bx,bz,freund){let t=null,basis=null;for(const s of O){if(t&&s.basis!==basis)continue;const a=hyp(ax-s.p.x,az-s.p.z),b=hyp(bx-s.p.x,bz-s.p.z);if(Math.min(a,b)>s.p.r+60&&a+b>hyp(ax-bx,az-bz)+2*s.p.r+20)continue;const mein=API.kennt(s,freund),u=R.umweg(s.p,s.w,ax,az,bx,bz,mein||R.abstand(s.p,ax,az)<s.p.r-.6||/* Gaeste kommen durchs Tor */ki(s.id)&&!!freund&&!sperrt(s),s.offen,/* steht der Feind davor, geht es nur hinten hinaus */mein&&!!s.w.hat.pforte&&s.feind&&!s.soll);if(u){t=u;basis=s.basis;[bx,bz]=u}}return t},
 // oeffnet sich dieses Tor fuer jemanden der Partei? 'clan', 1: unsere Leute
 kennt(s,partei){return!partei?false:partei==='clan'||partei===1||partei===true?eigen(s.id):herrVon(s.id)===partei},
 // stehen a und b auf verschiedenen Seiten einer rundum geschlossenen Wand? Liefert den Platz
 trennt(a,b){for(const s of O){if((R.abstand(s.p,a.x,a.z)<s.p.r)===(R.abstand(s.p,b.x,b.z)<s.p.r)||!R.umzaeunt(s.p,s.w))continue;let zu=true;for(let i=0;i<s.p.n&&zu;i++)if(R.luecke(s.w,i,s.offen))zu=false;if(zu)return s}return null},
 // Holz in der Schusslinie; a, b Punkte mit Hoehe. Liefert {t,x,z,i} oder null
 wand(a,b){const d=unterDach(a,b);if(d)return d;for(const s of O){if(Math.abs(hyp(a.x-s.p.x,a.z-s.p.z)-s.p.r)>hyp(a.x-b.x,a.z-b.z)+.5)continue;const q=R.quer(s.p,s.w,a.x,a.z,b.x,b.z,s.offen);if(q&&a.y+(b.y-a.y)*q.t<C.W.boden(q.x,q.z)+(s.w.m[q.i]?MAUER+.12:HOCH-.05))return q}return null},
 deckt(a,b,h=1.1){return!!API.wand({x:a.x,y:a.y+1.5+(a.oben||0),z:a.z},{x:b.x,y:b.y+h,z:b.z})},
 gelaende(x,z){for(const s of O){const d=hyp(x-s.p.x,z-s.p.z)-s.p.r;if(d>.9&&d<6)return Object.assign(R.gelaende(s.p,s.w,x,z)||{},{s})}return null},
 // ringsum geschlossen und kein Gegner im Ring
 zu(id){const s=O.find(q=>q.id===id);if(!s||!R.umzaeunt(s.p,s.w))return false;for(let i=0;i<s.p.n;i++)if(R.luecke(s.w,i,s.offen))return false;return!C.S.kaempfer.some(k=>feind(k,id)&&hyp(k.p.x-s.p.x,k.p.z-s.p.z)<s.p.r)},
 // ein Gegner im Verhau oder zwischen den Spiessen tritt sie nieder
 tritt(g,dt){const w=g.s?.w,A=g.spiess?w?.s:w?.d;if(!(A?.[g.i]>0))return;const k=Math.ceil(A[g.i]*4);A[g.i]=Math.max(0,A[g.i]-(g.spiess?.10:.16)*dt);if(Math.ceil(A[g.i]*4)!==k)g.s.f?.zeige(w)},
 // wo ein Angreifer ansetzt: {s,i,x,z,yaw,vorn}
 vorhaben(o,s){
  const auf=o.G?.zeug?.auftrag(o,s);if(auf)return auf;
  const{p,w}=s,L=C.S.kaempfer.filter(k=>k.kopf?.br&&k.kopf!==o&&k.kopf.br.s===s&&k.kopf.zu==='bricht');
  if(!s.plan||R.luecke(w,s.plan.i))s.plan={i:R.vorhaben(p,w,o.p.x,o.p.z,Math.random())};
  let i=s.plan.i;
  // vor dem Tor braucht der Rammbock Platz
  if(!i&&rammt(o.G,s))i=s.plan.i=R.steht(w,1)&&Math.random()<.5?1:p.n-1;
  if(L.filter(k=>k.kopf.br.i===i).length>=3){const j=R.vorhaben(p,w,o.p.x,o.p.z,1);if(!R.luecke(w,j)&&j!==i)i=j}
  const da=new Set(L.filter(k=>k.kopf.br.i===i).map(k=>k.kopf.br.n));let n=0;while(da.has(n))n++;
  const vorn=n<3,a=R.winkel(p,i)+[0,-1.05,1.05][n%3]/p.r,[x,z]=R.punkt(p,a,p.r+(vorn?1.05:HECKE_WART));
  return{s,i,n,vorn,G:o.G,x,z,yaw:a+PI,wx:p.x+Math.sin(a)*p.r,wz:p.z+Math.cos(a)*p.r}},
 haelt:b=>!!b&&(b.art?b.art==='steig'?b.L.zu==='steht':b.L.wer.includes(b.o)&&!(b.art==='ramme'&&R.luecke(b.s.w,0)):!R.luecke(b.s.w,b.i)&&!(b.i===0&&rammt(b.G,b.s))),
 // ein Hieb auf das Holz
 schlag(b,o){
  const{S,W}=C,s=b.s,n=(HOLZ[o.t.wa]||6)*(o.kraft||1)*zf(.8,1.2),q=new T.Vector3(b.wx,W.boden(b.wx,b.wz)+zf(.9,1.5),b.wz);
  const stein=b.i&&s.w.m[b.i];S.ton.spiel(stein?'treffer_stein':'treffer_holz',.95,q,zf(.62,.85));if(stein)S.P.staub(q.x,q.y,q.z,.5);else S.P.spaene(q,9);s.druck=b.i;if(b.i===0)s.stoss=1;
  if(R.hieb(s.w,b.i,n,o.t.wa))bricht(s,b.i);else s.f?.zeige(s.w)},
 // jemand legt Feuer
 zuende(b){const i=b.i||(Math.random()<.5?1:b.s.p.n-1);/* wer durchs Wasser kam, hat oft eine nasse Fackel */if(b.s.w.hat.wassergraben&&Math.random()<.5)return false;if(!R.zuende(b.s.w,i))return false;if(eigen(b.s.id))C.meldung(tx('brennt'),'boese');return true},
 // stehen hier die Bohlen eines Wehrgangs? (Klang der Schritte)
 bohlen(x,z){for(const s of O)if(Math.abs(R.abstand(s.p,x,z)-s.p.r)<3.2&&R.gang(s.w,R.abschnitt(s.p,x,z))&&R.erdHoehe(s.p,s.w,x,z)>R.GANG.hoch-.25)return true;return false},
 // Punkt innen hinter der bedrohten Stelle, n: der wievielte
 hinter(s,n,vorn){const{p}=s;if(vorn){const a=R.winkel(p,s.druck)+(n?.65:-.65)/p.r,[x,z]=R.punkt(p,a,p.r-1.05);return{x,z,yaw:a}}
  const a=R.winkel(p,s.druck)+((n%2?1:-1)*((n+1)>>1)*1.5)/(p.r-3.4),[x,z]=R.punkt(p,a,p.r-3.4-(n>4?1.4:0));return{x,z,yaw:R.winkel(p,s.druck)}},
 // Posten oben am Platz eines Kampfs: Wachturm und Torhaus
 posten(ort){const s=bei(ort.x,ort.z,0),L=[];if(!s||!eigen(s.id)&&!ki(s.id))return L;const{p,w}=s;if(w.hat.turm)L.push({...turmOrt(p),leiter:leiterOrt(p),sprossen:sprossenFuss(p,'turm'),hoch:BUEHNE.hoch,s,art:'turm'});if(w.hat.torhaus){const o=torhausOrt(p);L.push({x:o.x+Math.sin(o.yaw)*.55,z:o.z+Math.cos(o.yaw)*.55,yaw:o.yaw,leiter:torhausLeiter(p),sprossen:sprossenFuss(p,'torhaus'),hoch:TORHAUS.hoch,s,art:'torhaus'})}return L},
 // Platz auf dem Wehrgang: der n-te neben Abschnitt i oder neben dem Winkel a. null: dort ist keiner
 aufGang(s,n,i=s.druck,a=R.winkel(s.p,i)){const{p,w}=s,l=2*PI/p.n*p.r;for(let k=n;k<n+8;k++){const q=(k%2?1:-1)*((k+1)>>1)*1.7,b=a+q/p.r,[x,z]=R.punkt(p,b,p.r-.95),j=R.abschnitt(p,x,z);if(R.gang(w,j)&&(j||Math.abs(Math.sin(b-p.tor))*p.r>3.3)&&R.erdHoehe(p,w,x,z)>R.GANG.hoch-.1)return{x,z,yaw:b}}return null},
 gangBei(ort,yaw,n){const s=O.find(q=>q.basis===bei(ort.x,ort.z,0)?.basis&&!R.lage(q.id));if(!s||!eigen(s.id)||!R.umzaeunt(s.p,s.w))return null;s.druck=R.abschnitt(s.p,...R.punkt(s.p,yaw,s.p.r));return API.aufGang(s,n,s.druck,yaw)},
 // Das Mammut rennt gegen eine feindliche Wand: Holz gibt nach drei, vier Stoessen nach, Stein kaum (pferd.js)
 druecke(h,k){
  const{S,W,J}=C,g=h.gr/.8,x=h.p.x+Math.sin(h.yaw)*2.5*g,z=h.p.z+Math.cos(h.yaw)*2.5*g;if(S.zeit-(h.druckT??-9)<.8)return;
  for(const s of O){const{p,w}=s,d=R.abstand(p,x,z)-p.r;if(Math.abs(d)>1.15||eigen(s.id)||!feindlich(s))continue;const i=R.abschnitt(p,x,z);if(i===0?!R.torZu(w,s.offen):!R.steht(w,i))continue;
   const a=R.richtung(p,x,z);if(Math.abs(Math.sin(h.yaw)*Math.sin(a)+Math.cos(h.yaw)*Math.cos(a))<.45)continue;
   h.druckT=S.zeit;const[u,v]=R.punkt(p,a,p.r),stein=i&&w.m[i],q=new T.Vector3(u,W.boden(u,v)+1.2,v);h.v*=.25;J.schuettel=Math.max(J.schuettel||0,.6);s.druck=i;if(!i)s.stoss=2;
   S.ton.spiel('sturz_gross',.8,q,.9);S.ton.spiel(stein?'treffer_stein':'treffer_holz',1,q,.5);if(stein)S.P.staub(u,q.y,v,1.5);else S.P.spaene(q,20);
   laut(s);if(R.hieb(w,i,i?RAMM_M*k*zf(.85,1.15):RAMME*1.25*k,'axt'))bricht(s,i);else s.f?.zeige(w);return}},
 // Ein wildes Tier rennt gegen irgendeinen Ring, auch gegen den eigenen (legenden2.js). true: es hat getroffen
 rennt(h,k=1){
  const{S,W}=C,g=h.gr||1,x=h.p.x+Math.sin(h.yaw)*1.5*g,z=h.p.z+Math.cos(h.yaw)*1.5*g;
  for(const s of O){const{p,w}=s;if(Math.abs(R.abstand(p,x,z)-p.r)>1.15)continue;const i=R.abschnitt(p,x,z);if(i===0?!R.torZu(w,s.offen):!R.steht(w,i))continue;
   const a=R.richtung(p,x,z),[u,v]=R.punkt(p,a,p.r),stein=i&&w.m[i],q=new T.Vector3(u,W.boden(u,v)+1,v);h.v*=.3;s.druck=i;if(!i)s.stoss=2;
   S.ton.spiel('sturz_gross',.7,q,1.05);S.ton.spiel(stein?'treffer_stein':'treffer_holz',1,q,.6);if(stein)S.P.staub(u,q.y,v,1.2);else S.P.spaene(q,16);
   if(R.hieb(w,i,(i?RAMM_M:RAMME)*k*zf(.85,1.15),'axt'))bricht(s,i);else s.f?.zeige(w);return true}
  return false},
 // Die Verteidiger machen das Tor fuer t Sekunden selbst auf und kommen heraus (gefecht.js)
 ausfall(s,t){s.ausfall=C.S.zeit+t;if(hyp(C.J.p.x-s.p.x,C.J.p.z-s.p.z)<110)C.meldung(C.t('v13.sturm.ausfall'),'boese')},
 // Ist das Lager ringsum zu? {s,drin}: drin, wenn p im Ring steht (trupp.js, fremdnah.js)
 verschlossen(id,p){const s=O.find(q=>q.basis===id&&R.umzaeunt(q.p,q.w));if(!s||s.w.auf)return null;for(let i=0;i<s.p.n;i++)if(R.luecke(s.w,i,s.offen))return null;return{s,drin:R.abstand(s.p,p.x,p.z)<s.p.r}},
 // ---- Belagerung: was streiter.js dazu fragt ----
 KLETTERT:3.3,
 // Ring, in dem p steht und an dem in der Naehe eine Leiter lehnt, die vom Wehrgang aus umzustossen ist
 leiterBei(p,partei){for(const s of O)if(API.kennt(s,partei)&&R.abstand(s.p,p.x,p.z)<s.p.r){const l=API.leiterAn(s,p,12);if(l&&R.gang(s.w,l.i))return l}return null},
 belagerung(G,dt){if(G.zeug===undefined){G.zeug=null;const s=G.lager&&(!G.still||G.k.leise)?API.geschuetzt(G.ort):null,q=s&&O.find(q=>q.basis===s.basis&&R.umzaeunt(q.p,q.w));if(q){G.zeug=new Belagerung(G,q);ZEUG.push(G.zeug)}}G.zeug?.schritt(dt)},
 sprosse,aufSprosse,lehnAn,kippe,stoss,wirf,
 // Leiter, die gerade an diesem Ring steht und umgestossen werden kann
 leiterAn(s,p,r=99){let b=null,d=r;for(const z of ZEUG)for(const l of z.L)if(l.zu==='steht'&&l.s===s&&l.q>=1&&!(l.auf&&l.auf.qk>.72)){const[x,y]=R.punkt(s.p,l.a,s.p.r-.95),e=hyp(x-p.x,y-p.z);if(e<d){d=e;b=l}}return b},
 kopf(l){const[x,z]=R.punkt(l.s.p,l.a,l.s.p.r-.95);return{x,z,yaw:l.a,gang:R.gang(l.s.w,l.i)}},
 // wo zwei auf den warten, der ueber die Leiter kommt
 landet(l,n){const p=l.s.p,[x,z]=R.punkt(p,l.a+(n?.9:-.9)/p.r,p.r-2.7);return{x,z,yaw:l.a+(n?-.35:.35)}},
 // ---- Gemeinsames Spiel: der Gastgeber fuehrt die Geraete, Gaeste zeigen sie nur (mitkampf.js) ----
 geraete(p,r){const L=[];for(const z of ZEUG)for(const l of z.L)if(l.m?.visible&&hyp(l.x-p.x,l.z-p.z)<r)L.push(l);return L.length>8?L.sort((a,b)=>hyp(a.x-p.x,a.z-p.z)-hyp(b.x-p.x,b.z-p.z)).slice(0,8):L},
 zeigGeraete(L){
  let z=ZEUG.find(z=>z.bild);if(!z){if(!L.length)return;z={bild:1,G:{aus:false,L:[]},L:[],ende(){for(const l of this.L)wegGeraet(l);this.L=[]}};ZEUG.push(z)}
  for(const e of L){
   let l=z.L.find(l=>l.nr===e.nr);
   if(!l){z.L.push(l={nr:e.nr,art:e.art,m:geraet(C.S,e.art),n:0});l.m.position.set(...e.p);l.m.quaternion.set(...e.w);if(e.art==='ramme'&&e.zu==='getragen'&&eigen(bei(e.p[0],e.p[2],60)?.id))C.meldung(tx('ramme'),'boese')}
   const steht=l.zu!=='steht'&&e.zu==='steht';Object.assign(l,{zu:e.zu,q:e.q,auf:e.auf,ziel:e.p,dreh:e.w,x:e.p[0],z:e.p[2],still:0});
   if(steht){const s=l.s=bei(l.x,l.z,6);if(s){l.a=Math.atan2(l.x-s.p.x,l.z-s.p.z);l.i=R.abschnitt(s.p,l.x,l.z);if(eigen(s.id))C.meldung(tx('leiter'),'boese')}else l.zu='liegt'}}},
 // ein Gast hat eine Leiter umgestossen
 rollenVon(id,k,H){const s=O.find(s=>s.id===id);return!!s&&(k===0||k===1)&&!!H&&eigen(s.id)&&(H.partei||'clan')==='clan'&&R.abstand(s.p,H.p.x,H.p.z)<s.p.r+4&&WA.loese(s,k,hilfe(s))},
 kippeVon(nr,H){for(const z of ZEUG)for(const l of z.L)if(l.nr===nr&&l.zu==='steht'&&H&&API.kennt(l.s,H.partei||'clan')&&hyp(H.p.x-l.x,H.p.z-l.z)<5)return kippe(l);return false},
 // der Stamm trifft das Tor, nur Bild und Ton
 stossBild(q){const s=bei(q.x,q.z,4);if(!s||hyp(...R.punkt(s.p,s.p.tor,s.p.r).map((v,k)=>v-(k?q.z:q.x)))>2.2)return;const[x,z]=R.punkt(s.p,s.p.tor,s.p.r),o=new T.Vector3(x,C.W.boden(x,z)+1,z);s.stoss=1.8;C.S.ton.spiel('sturz_gross',.75,o,1.15);C.S.ton.spiel('treffer_holz',1,o,.55);C.S.P.spaene(o,16)},
 // jemand ist ueber die Wand gekommen
 herein(s,o){const z=o.G?.zeug;if(z&&!z.gesagt.herein&&eigen(s.id)){z.gesagt.herein=1;C.meldung(tx('herein'),'boese')}},
 // Platz am Rammbock vor dem Tor, 0 vorn, 1 hinten
 rammort(s,i){const p=s.p,[x,z]=R.punkt(p,p.tor,p.r+(i?3.19:1.29)),[a,b]=links(p.tor+PI,.40);return{x:x+a,z:z+b}},
 // geschlossenes Tor des Rings, in dem p steht
 torZu(q){for(let i=O.length-1;i>=0;i--){const s=O[i];if(s.w.hat.tor&&s.w.t>0&&R.steht(s.w,0)&&R.umzaeunt(s.p,s.w)&&R.abstand(s.p,q.x,q.z)<s.p.r&&(!s.offen||s.innen&&hyp(...R.punkt(s.p,s.p.tor,s.p.r-1.25).map((v,k)=>v-(k?q.z:q.x)))<2))return s}return null},
 // Gegner unter dem Torhaus oder dicht an der Wand, auf den sich ein Stein lohnt
 steinziel(s,p,r=3.4){let b=null,d=r;for(const k of C.S.kaempfer)if(feind(k,s.id)&&k.kopf?.zu!=='steigt'){const e=hyp(k.p.x-p.x,k.p.z-p.z);if(R.abstand(s.p,k.p.x,k.p.z)>s.p.r+.2&&e<d&&k.p.y<p.y-.8){d=e;b=k}}return b},
 torInnen(s){const[x,z]=R.punkt(s.p,s.p.tor,s.p.r-1.25);return{x,z,yaw:s.p.tor}},
 geschuetzt(ort){const b=bei(ort.x,ort.z,0),s=b&&(eigen(b.id)||nachbar(b.id)||ki(b.id))&&(R.umzaeunt(b.p,b.w)?b:O.find(q=>q.basis===b.basis&&R.umzaeunt(q.p,q.w)));return s||false},
 // fuer die gerechneten Kaempfe (staemme.js)
 // Die Waelle der fremden Staemme zaehlen weniger, sonst kaeme im Land kein Ueberfall mehr durch
 wert(k){const m=C.St.mensch(k.b),id=k.art==='lager'?k.b:m&&k.wie==='sturm'?k.gebiet:null;return id?Math.min(.4,O.reduce((a,q)=>a+(q.basis===id?R.wert(q.p,q.w)*(R.lage(q.id)?.35:1):0),0))*(m?1:.55):0},
 warnung(id='clan'){const h=O.find(s=>s.id===id)?.w.hat;return(h?.turm?h.ausguck?VORAN+15:VORAN:0)+(h?.schnur?12:0)},
 // Bauplatz fuer den Tagesplan: Punkt innen am naechsten Abschnitt
 baustelle(nr){const s=O.find(q=>q.basis==='clan'&&q.w.bau),b=s?.w.bau;if(!b||kampfUm('clan'))return null;const{p,w}=s,F=b.L||R.folge(p.n),k=Math.floor(R.anteil(s.id,w,p.n)*F.length);
  if(/turm|tor|ausguck/.test(b.t)){const hoch=/turm|ausguck/.test(b.t),o=hoch?turmOrt(p):{x:0,z:0},a=hoch?o.yaw+(nr-1)*.19:p.tor+[-2.9,3.1,5.4][nr]/p.r,[x,z]=R.punkt(p,a,p.r-(hoch?4.4:b.t==='torhaus'?3.6:2.2));return{x,z,yaw:a,k:b.t+nr,tat:['hammer','spalten','leg'][nr]}}
  // jeder bleibt auf seiner Seite des Lagers, sonst liefen alle nach jedem Abschnitt quer hindurch
  // Sie stehen am zuletzt fertigen Stueck: innen an den Pfaehlen, vor der Hecke, unten im Graben
  const seite=i=>i*2>p.n===(nr===1),gr=b.t==='graben',i=gr?Math.max(1,w.g||0):F.slice(0,k).filter(seite).pop()??F.find(seite)??F[Math.min(k,F.length-1)]??1,a=R.winkel(p,i)+(gr?-nr*1.7:nr===2?1.6:0)/p.r,[x,z]=R.punkt(p,a,p.r+{palisade:nr===2?-.72:-.64,hecke:R.HECKE.ab+1.05,graben:R.GRABEN.ab,spiesse:R.SPIESS.ab+1.1,erdwall:-1.9,wehrgang:-1.95,mauer:-.95}[b.t]);
  return{x,z,yaw:a+({hecke:PI,graben:PI/2,spiesse:PI}[b.t]||0),k:(R.lage(s.id)?'v':'')+b.t+i+'_'+nr,riegel:.80,tat:{palisade:nr===2?'binden':'ramm',hecke:'hecke',graben:'graben',spiesse:nr===2?'binden':'ramm',erdwall:'graben',wehrgang:nr===2?'binden':'hammer',mauer:'leg'}[b.t]}}};
const HECKE_WART=4.9;
const RAMM_M=150;
// Wer hier wohnt, ist mit uns verfeindet, oder unser Zug gilt ihm
const feindlich=s=>{const h=herrVon(s.id);return!!h&&h!=='clan'&&(C.St.feind('clan',h)||C.Kr?.schar?.z?.ziel===h||C.v5().kaempfe.some(k=>k.a==='clan'&&k.b===h))};
// Das hat jeder im Lager gehoert: Wenn noch nicht gekaempft wird, dann jetzt
const laut=s=>{if(kampfUm(s.id))return;if(TAFEL[s.basis])C.Kr?.greift?.(s.basis,true);else C.Sl?.greifAn?.(s.basis)};
// Trifft die Strecke a-b ein Schutzdach?
function unterDach(a,b){
 for(const z of ZEUG)for(const l of z.L){if(l.art!=='dach'||!l.m)continue;const y=l.m.position.y+DACH.hoch,q=(a.y-y)/(a.y-b.y);if(!(q>=0&&q<=1))continue;const x=a.x+(b.x-a.x)*q,v=a.z+(b.z-a.z)*q;if(hyp(x-l.m.position.x,v-l.m.position.z)<DACH.r)return{t:q,x,z:v,i:-1,dach:1}}return null}
// Der Spieler an einem Geraet, in der Form, in der die anderen Traeger dort stehen (sturm.js)
export const ICH={ich:1,get p(){return C.J.p},get yaw(){return C.J.yaw+PI},K:{art:'',zeit:0,beginne(a){this.art=a;this.zeit=0}},last:null,anLast:false,bogner:false,zu:'',t:{},h:{tot:false}};
const rammt=(G,s)=>!!G?.zeug?.L.some(l=>l.art==='ramme'&&!l.weg&&l.zu==='getragen'&&s.w.hat.tor);

// ---------- Belagerung: Sturmleitern und Rammbock ----------
// Geraet l: art 'leiter'|'ramme', zu 'liegt'|'getragen'|'steht'|'kippt', Ort x,z,yaw, wer: die Traeger, s und a: an welchem Ring und Winkel sie lehnt,
// q: Aufrichten und Umfallen 0..1, auf: wer gerade klettert, n: wie oft umgestossen
const RAMME=74,STEIN={clan:34,ich:66};let ZEUG=[],STEINE=[],ZNR=0;
const links=(w,k)=>[Math.cos(w)*k,-Math.sin(w)*k];
// was wehranlagen.js ueber einen Ring wissen muss
function hilfe(s){const{S,J}=C;return s.H??={S,J,W:C.W,get mein(){return eigen(s.id)},feind:k=>feind(k,s.id),get sperrt(){return sperrt(s)},get rechnet(){return!S.mitglied&&!S.gast&&(eigen(s.id)||!mensch(s.id))},get nacht(){return nacht()},
 /* das Tor jedes Mal neu: Waechst das Lager, rueckt es nach aussen */freund(r){const[x,z]=R.punkt(s.p,s.p.tor,s.p.r);return J.an&&J.leben>0&&!J.turm&&!sperrt(s)&&hyp(J.p.x-x,J.p.z-z)<r||mitUns(s,q=>hyp(q.x-x,q.z-z)<r)||S.gefolge.some(q=>!q.tot&&hyp(q.p.x-x,q.p.z-z)<r)||S.leute.some(t=>!t.weit&&t.lieg==null&&!(t.hoch>1)&&(t.v>.2||hyp(t.g.position.x-x,t.g.position.z-z)<2.5)&&hyp(t.g.position.x-x,t.g.position.z-z)<Math.min(r,7)&&!S.kaempfer.some(k=>k.t===t))},
 get haende(){if((this.hT=(this.hT||0)-1)<0){this.hT=40;this.h_=S.kaempfer.some(k=>!k.tot&&!k.unten&&!feind(k,s.id)&&R.abstand(s.p,k.p.x,k.p.z)<s.p.r)||J.an&&J.leben>0&&eigen(s.id)&&R.abstand(s.p,J.p.x,J.p.z)<s.p.r||S.leute.some(t=>!t.weit&&R.abstand(s.p,t.g.position.x,t.g.position.z)<s.p.r)}return this.h_},
 meldung:(k,wie)=>{if(hyp(J.p.x-s.p.x,J.p.z-s.p.z)<170)C.meldung(C.t('v22.wehr.'+k),wie)}}}
class Belagerung{
 // ohne s: der Behaelter fuer das Geraet des Spielers (sturm.js)
 constructor(G,s){
  if(!s){Object.assign(this,{G,eigen:1,basis:null,L:[],rest:1e9,gesagt:{}});return}
  const w=s.w,n=G.zahl('a'),fest=w.hat.mauer||w.hat.erdwall||R.lage(s.id),los=Math.random(),W=C.St.weg(G.k.a,G.k.b),J=C.J,nah=G.k.a==='clan'&&!C.S.gast&&hyp(J.p.x-s.p.x,J.p.z-s.p.z),
   // Fuehren wir selbst, liegt es dort, wo unsere Leute stehen
   q=nah&&nah<120?{x:J.p.x+Math.sin(R.richtung(s.p,J.p.x,J.p.z))*2.5,z:J.p.z+Math.cos(R.richtung(s.p,J.p.x,J.p.z))*2.5,yaw:R.richtung(s.p,J.p.x,J.p.z)+PI}:W.ort(Math.max(0,W.laenge-14.5));
  Object.assign(this,{G,basis:s.basis,L:[],rest:25,gesagt:{}});
  const neu=(art,k)=>this.L.push({nr:ZNR=ZNR%250+1,art,zu:'liegt',x:q.x+Math.cos(q.yaw??0)*k,z:q.z-Math.sin(q.yaw??0)*k,yaw:q.yaw??0,wer:[],neu:1,q:0,n:0,auf:null,m:null});
  for(let i=0;i<(n<4?0:fest?n>=9?2:1:n>=6&&los<.4?1:0);i++)neu('leiter',2.4+i*2);
  /* ueber einen Graben ohne Bruecke kommt kein Rammbock */if(n>=6&&w.hat.tor&&w.t>.3&&!(w.hat.bruecke&&(w.b??1)>0)&&Math.random()<(fest?.85:.45))neu('ramme',0)}
 frei(o){return this.eigen?(o.zu==='folgt'||o.dabei&&!!o.last)&&!o.h.tot&&!o.h.unten:o.s==='a'&&o.dabei&&!o.h.tot&&!o.h.unten}
 schritt(dt){
  const{G}=this,A=G.L.filter(o=>this.frei(o));
  for(const l of this.L){
   if(l.art==='dach'){stelleGeraet(l);continue}
   const soll=l.art==='ramme'?2:1,ich=l.wer.includes(ICH)&&ICH.last===l?1:0;l.wer=l.wer.filter(o=>o===ICH?ich:o.last===l&&A.includes(o));
   if(l.auf&&(l.auf.zu!=='steigt'||l.auf.h.tot))l.auf=null;
   if(l.zu==='getragen'&&l.wer.length<soll)this.lege(l);
   // zu wenige uebrig: das Geraet bleibt liegen
   if(!l.weg&&l.zu==='liegt'&&A.filter(o=>(!o.bogner||ich)&&o.zu!=='steigt'&&(!o.last||o.last===l)).length<soll-ich){for(const o of[...l.wer])if(o!==ICH)this.lass(o);if(l.art==='ramme'&&A.length<2&&!this.eigen)l.weg=1;stelleGeraet(l,dt);continue}
   if(l.zu==='liegt'&&!l.weg&&l.wer.length<soll&&!G.abzug&&(!this.eigen||ich)){
    let b=null,d=1e9;for(const o of A)if(!o.last&&o.zu!=='steigt'&&(!o.bogner||ich)&&!(o.F&&o.zu==='nah'&&G.sammeln<=0)){const e=hyp(o.p.x-l.x,o.p.z-l.z);if(e<d){d=e;b=o}}
    if(b){b.last=l;b.br=null;b.anLast=false;l.wer.push(b);if(l.neu&&l.art==='leiter')l.zu='getragen'}}
   if(l.zu==='getragen')l.neu=0;
   if(l.zu==='steht'){l.q=Math.min(1,l.q+dt/.9);l.t=(l.t||0)+dt;const w=l.s.w;if(R.luecke(w,l.i))this.lege(l)}
   if(l.zu==='kippt'){l.q+=dt/.95;if(l.q>=1){l.zu='liegt';const[x,z]=R.punkt(l.s.p,l.a,l.s.p.r+LEITER.fuss+1.6);l.x=x;l.z=z;l.yaw=l.a;C.S.ton.spiel('treffer_holz',.7,_v.set(x,C.W.hoehe(x,z),z),.7);if(++l.n>2)l.weg=1}}
   if(!l.gesehen&&l.zu==='getragen'&&eigen(this.basis)&&l.art==='ramme'&&hyp(l.x-G.ort.x,l.z-G.ort.z)<70){l.gesehen=1;C.meldung(tx('ramme'),'boese')}
   stelleGeraet(l,dt)}}
 // hinlegen, wo es gerade ist
 lege(l){l.zu='liegt';l.auf=null;const o=l.wer[0];if(l.art==='leiter'&&l.s&&l.a!==undefined&&!o){const[x,z]=R.punkt(l.s.p,l.a,l.s.p.r+2.4);l.x=x;l.z=z}for(const q of l.wer){q.last=null;q.anLast=false}l.wer=[]}
 lass(o){const l=o.last;if(!l)return;o.last=null;o.anLast=false;l.wer=l.wer.filter(q=>q!==o);if(l.zu==='getragen')this.lege(l)}
 // Was o an der Wand s tut, solange es ein Geraet gibt; null: wie sonst
 auftrag(o,s){
  const l=o.last,{p,w}=s;
  if(l){
   if(l.art==='ramme'){if(R.luecke(w,0)||!w.hat.tor){this.lass(o);l.weg=1;return null}return{s,i:0,art:'ramme',L:l,o,vorn:true,yaw:p.tor+PI,wx:0,wz:0}}
   let i=R.abschnitt(p,o.p.x,o.p.z);for(const k of[0,1,-1,2,-2,3,-3,4,-4]){const j=((i+k)%p.n+p.n)%p.n;if(j&&R.steht(w,j)&&!this.L.some(q=>q!==l&&(q.i===j&&q.s===s))){i=j;break}}
   if(!i){this.lass(o);return null}
   const a=R.winkel(p,i)+(i===1?1.1:i===p.n-1?-1.1:zf(-.7,.7))/p.r,[x,z]=R.punkt(p,a,p.r+LEITER.fuss+.75);
   return{s,i,art:'leiter',L:l,o,a,vorn:true,x,z,yaw:a+PI,wx:p.x+Math.sin(a)*p.r,wz:p.z+Math.cos(a)*p.r}}
  o.mutig??=Math.random();if(o.mutig>.9)return null;
  for(const f of this.L)if(f.art==='leiter'&&f.zu==='steht'&&f.s===s&&!R.luecke(w,f.i)){
   const n=this.G.L.filter(q=>q!==o&&q.dabei&&(q.br?.L===f&&q.br.art==='steig')).length;if(n>=3||hyp(o.p.x-p.x-Math.sin(f.a)*p.r,o.p.z-p.z-Math.cos(f.a)*p.r)>17)continue;
   return{s,i:f.i,art:'steig',L:f,o,a:f.a,vorn:true,yaw:f.a+PI,wx:p.x+Math.sin(f.a)*p.r,wz:p.z+Math.cos(f.a)*p.r}}
  return null}
 // der wievielte in der Schlange vor der Leiter
 reihe(o){return this.G.L.filter(q=>q.dabei&&q.zu==='bricht'&&q.br?.art==='steig'&&q.br.L===o.br.L).indexOf(o)}
 fuss(b,n=0){const[x,z]=R.punkt(b.s.p,b.a,b.s.p.r+LEITER.fuss+(n?.9+n*1.15:.25));return{x,z}}
 ende(){for(const l of this.L)wegGeraet(l);for(const o of this.G.L)o.last=null;this.L=[]}}
const _q=new T.Quaternion,_q2=new T.Quaternion,_e=new T.Euler;
function stelleGeraet(l){
 const m=l.m??=geraet(C.S,l.art),W=C.W,[A,B]=l.wer;m.visible=!(l.weg&&l.zu==='liegt'&&l.art==='leiter'&&l.n<=2);
 if(l.art==='dach'){if(l.zu==='getragen'){l.x=A.p.x;l.z=A.p.z;l.yaw=A.yaw;m.position.set(l.x,A.p.y+.16,l.z)}else m.position.set(l.x,W.hoehe(l.x,l.z)-.02,l.z);m.quaternion.setFromEuler(_e.set(0,l.yaw,0,'YXZ'));m.updateMatrix();return}
 if(l.art==='leiter'){
  if(l.zu==='getragen'&&A){const y=A.yaw,[a,b]=links(y,-.27);l.x=A.p.x;l.z=A.p.z;l.yaw=y;m.position.set(A.p.x+a-Math.sin(y)*1.75,A.p.y+1.36,A.p.z+b-Math.cos(y)*1.75);m.quaternion.setFromEuler(_e.set(PI/2-.10,y,0,'YXZ'))}
  else if(l.zu==='liegt'){m.position.set(l.x-Math.sin(l.yaw)*1.6,W.hoehe(l.x,l.z)+.09,l.z-Math.cos(l.yaw)*1.6);m.quaternion.setFromEuler(_e.set(PI/2,l.yaw,0,'YXZ'))}
  else{// lehnt mit dem Kopf an der Wand; auf und ab dreht sie sich um den Fuss
   const p=l.s.p,[x,z]=R.punkt(p,l.a,p.r+LEITER.fuss),lehn=-Math.atan2(LEITER.fuss-LEITER.kopf,LEITER.hoch),q=l.zu==='kippt'?l.q*l.q:1-T.MathUtils.smoothstep(l.q,0,1);l.x=x;l.z=z;
   m.position.set(x,W.hoehe(x,z)-.05,z);m.quaternion.setFromEuler(_e.set(lehn+(PI/2-.04-lehn)*q,l.a,0,'YXZ'))}}
 else{
  if(l.zu==='getragen'&&A&&B){const y=Math.atan2(A.p.x-B.p.x,A.p.z-B.p.z),[a,b]=links(y,-.40),s=A.K.art==='ramme'?schwung(A.K.zeit):0;l.x=(A.p.x+B.p.x)/2+a;l.z=(A.p.z+B.p.z)/2+b;l.yaw=y;
   m.position.set(l.x+Math.sin(y)*s,(A.p.y+B.p.y)/2+.93,l.z+Math.cos(y)*s);m.quaternion.setFromEuler(_e.set(-Math.atan2(A.p.y-B.p.y,2),y,0,'YXZ'))}
  else{m.position.set(l.x,W.hoehe(l.x,l.z)+.14,l.z);m.quaternion.setFromEuler(_e.set(0,l.yaw,0,'YXZ'))}}
 m.updateMatrix()}
// Weg des Stamms beim Stoss, passend zur Bewegung 'ramme' in kampf.js
const schwung=t=>{const s=T.MathUtils.smoothstep;return t<.62?-.40*s(t,0,.62):t<1.12?-.40+.80*Math.pow((t-.62)/.5,1.8):.40*(1-s(t,1.2,2.1))};
// Ort auf der Leiter und darueber hinweg, k 0..1
function sprosse(l,k,von=null){
 const p=l.s.p,W=C.W,[x,z]=R.punkt(p,l.a,p.r+LEITER.fuss),[bx,bz]=R.punkt(p,l.a,p.r+LEITER.fuss-LEITERN.sturm.ende[0]);
 return wohin(LEITERN.sturm,{x,z,yaw:l.a+PI},k,W.hoehe(x,z),W.hoehe(bx,bz),null,von)}
// Ort auf einer festen Leiter; o: ein Posten aus platzAuf oder posten
function aufSprosse(o,k,ziel=o,von=null){const e=o.sprossen;return wohin(LEITERN[o.art],e,k,C.W.boden(e.gx,e.gz)+e.y,C.W.boden(o.x,o.z)+o.hoch,ziel,von)}
// der Spieler haelt sich nicht mehr fest
function lasslos(){klettert=null;C.J.steigt=0;C.J.sprosse=null}
function lehnAn(b,o){
 const l=b.L;if(l.zu!=='getragen')return;Object.assign(l,{zu:'steht',s:b.s,a:b.a,i:b.i,q:0,t:0,auf:null,wer:[]});o.last=null;b.s.druck=b.i;
 // wer bisher nur zuschlug, ueberlegt neu
 for(const q of o.G.L)if(q!==o&&!q.last&&q.br&&!q.br.art&&Math.random()<.6)q.br=null;
 C.S.ton.spiel('treffer_holz',.8,_v.set(b.wx,C.W.boden(b.wx,b.wz)+2,b.wz),.6);if(eigen(b.s.id)){const z=o.G.zeug;if(!z.gesagt.leiter){z.gesagt.leiter=1;C.meldung(tx('leiter'),'boese')}}}
function kippe(l){if(l.zu!=='steht')return false;if(C.S.gast){C.S.mitKampf?.leiter(l.nr);return true}l.zu='kippt';l.q=0;C.S.ton.spiel('schaben',.8,_v.set(l.x,C.W.hoehe(l.x,l.z)+2,l.z),.8);return true}
// ein Stoss mit dem Rammbock gegen das Tor
function stoss(b){
 const s=b.s,{p,w}=s,[x,z]=R.punkt(p,p.tor,p.r),q=new T.Vector3(x,C.W.boden(x,z)+1,z);if(R.luecke(w,0))return;
 C.S.ton.spiel('sturz_gross',.75,q,1.15);C.S.ton.spiel('treffer_holz',1,q,.55);C.S.P.spaene(q,16);s.stoss=1.8;s.druck=0;
 if(R.hieb(w,0,RAMME*zf(.85,1.15)))bricht(s,0);else s.f?.zeige(w)}
// Stein im Bogen auf ziel {x,z}; wer: Huelle oder Spieler, null: nur das Bild (Gast)
function wirf(von,ziel,wer){
 const t=.62+.05*hyp(ziel.x-von.x,ziel.z-von.z),y=C.W.hoehe(ziel.x,ziel.z)+.9,k=Math.random()*99,m=wurfstein(C.S,k);
 STEINE.push({m,p:new T.Vector3(von.x,von.y,von.z),v:new T.Vector3((ziel.x-von.x)/t,(y-von.y)/t+4.9*t,(ziel.z-von.z)/t),wer,k,t:0,los:0});m.position.copy(von);m.updateMatrix()}
function steine(dt){
 for(let i=0;i<STEINE.length;i++){const s=STEINE[i];s.t+=dt;
  if(!s.liegt){s.v.y-=9.8*dt;const d=unterDach(s.p,_v.copy(s.p).addScaledVector(s.v,dt));if(d&&s.v.y<0){s.v.x*=.3;s.v.z*=.3;s.v.y*=-.22;s.v.x+=zf(-1.2,1.2);s.v.z+=zf(-1.2,1.2);C.S.ton.spiel('treffer_fleisch',.5,s.p,.6)}s.p.addScaledVector(s.v,dt);s.m.rotation.set(s.t*7,s.k,s.t*3);const b=C.W.hoehe(s.p.x,s.p.z);
   if(s.wer&&!s.los&&s.v.y<0)for(const k of C.S.kaempfer){if(k===s.wer||k.partei===(s.wer.partei||'clan')||hyp(k.p.x-s.p.x,k.p.z-s.p.z)>.62||s.p.y>k.p.y+1.95||s.p.y<k.p.y+.3)continue;s.los=1;C.S.ton.spiel('treffer_stein',.8,s.p,.9);k.schaden((s.wer===C.J?STEIN.ich:STEIN.clan)*zf(.85,1.15),'keule',s.wer);if(!k.tot)k.kopf?.taumelt?.(1.2);s.v.x*=-.2;s.v.z*=-.2;s.v.y=.8;break}
   if(s.p.y<=b+.09){s.p.y=b+.09;s.liegt=1;C.S.ton.spiel('treffer_stein',.55,s.p,zf(.6,.8));C.S.P.staub(s.p.x,b,s.p.z,.5)}
   s.m.position.copy(s.p);s.m.updateMatrix()}
  if(s.t>40){s.m.removeFromParent();s.m.geometry.dispose();STEINE.splice(i--,1)}}}
const wegGeraet=l=>{l.m?.removeFromParent();l.m?.geometry.dispose();l.m=null};
const _zq=new T.Quaternion;
// Abbilder beim Gast gleiten zum zuletzt gemeldeten Ort
function gleite(z,dt){const k=1-Math.exp(-dt*9);for(const l of[...z.L]){if((l.still+=dt)>2.5){wegGeraet(l);z.L=z.L.filter(q=>q!==l);continue}l.m.position.lerp(_v.set(...l.ziel),k);l.m.quaternion.slerp(_zq.set(...l.dreh),k);l.m.updateMatrix()}}
function raeumeZeug(){for(const z of ZEUG)z.ende();ZEUG=[];for(const s of STEINE){s.m.removeFromParent();s.m.geometry.dispose()}STEINE=[]}

// ---------- Der Spieler auf Turm, Torhaus und Turmspitze ----------
// Mitte o, Hoehe, halbe Breiten nach aussen und zur Seite, Fuss der Leiter unten, ihr Kopf oben [nach aussen, zur Seite]
const OBEN={
 turm:p=>({o:turmOrt(p),hoch:BUEHNE.hoch,ha:.62,hb:.64,fuss:leiterOrt(p),kopf:[-.35,0]}),
 torhaus:p=>({o:torhausOrt(p),hoch:TORHAUS.hoch,ha:TORHAUS.tief,hb:TORHAUS.seit,fuss:torhausLeiter(p),kopf:[-.43,-1.8]}),
 ausguck:p=>({o:turmOrt(p),hoch:SPITZE.hoch,ha:SPITZE.halb,hb:SPITZE.halb,von:'turm',fuss:null,kopf:[-.30,-.22]})};
const aufPlatz=(o,a,b)=>({x:o.x+Math.sin(o.yaw)*a+Math.cos(o.yaw)*b,z:o.z+Math.cos(o.yaw)*a-Math.sin(o.yaw)*b});
// Lage des Spielers auf dem Platz: [nach aussen, zur Seite]
const lagePlatz=(o,p)=>{const x=p.x-o.x,z=p.z-o.z,s=Math.sin(o.yaw),c=Math.cos(o.yaw);return[x*s+z*c,x*c-z*s]};
const platzAuf=(s,art)=>{const e=OBEN[art](s.p);return{x:e.o.x,z:e.o.z,yaw:e.o.yaw,y:C.W.boden(e.o.x,e.o.z)+e.hoch,hoch:e.hoch,sprossen:sprossenFuss(s.p,art),ha:e.ha,hb:e.hb,id:s.id,art}};
function podest(p,h){
 if(klettert){const k=klettert,q=kl(k.t/(k.l?HINAUF:STEIG),0,1),e=k.l||k.auf?q:1-q,o=k.l?sprosse(k.l,e,k.a):aufSprosse(k.p,e,k.b,k.a);p.x=o.x;p.z=o.z;C.J.sprosse={art:k.l?'sturm':k.p.art,k:e,yaw:o.yaw};return p.y=o.y}
 const o=C.J.turm;if(!o)return h;
 if(hyp(p.x-o.x,p.z-o.z)>5){C.J.turm=null;return h}
 const[a,b]=lagePlatz(o,p),q=aufPlatz(o,kl(a,-o.ha,o.ha),kl(b,-o.hb,o.hb));p.x=q.x;p.z=q.z;return o.y}
function steige(s,art,auf){
 const{J,W,S}=C,e=OBEN[art](s.p),oben=platzAuf(s,art),k=aufPlatz(e.o,...e.kopf),unten=e.von?{...aufPlatz(e.o,-.50,-.50),y:platzAuf(s,e.von).y}:{x:e.fuss.x,z:e.fuss.z,y:W.hoehe(e.fuss.x,e.fuss.z)};
 klettert={t:0,auf,p:oben,a:auf?{x:J.p.x,y:J.p.y,z:J.p.z}:unten,b:auf?k:{x:J.p.x,z:J.p.z},o:auf?oben:e.von?platzAuf(s,e.von):null};J.v.set(0,0,0);J.ziel=0;J.steigt=1;S.ton.spiel('knacks',.4,J.p,.8)}
// ueber eine Sturmleiter hinauf und hinter der Wand hinunter. Stoesst sie jemand um, fallen wir
const HINAUF=3.1;
function hinauf(l){const{J}=C;klettert={t:0,l,leben:J.leben,a:{x:J.p.x,y:J.p.y,z:J.p.z}};l.auf=ICH;ICH.zu='steigt';J.v.set(0,0,0);J.ziel=0;J.steigt=1;C.S.ton.spiel('knacks',.4,J.p,.8)}
function hinaufSchritt(dt){
 const k=klettert,{l}=k,{J,S}=C;k.t+=dt;J.v.set(0,0,0);
 if(l.zu!=='steht'||J.leben<=0){const y=J.p.y-C.W.hoehe(J.p.x,J.p.z);lasslos();ICH.zu='';if(l.auf===ICH)l.auf=null;if(J.leben<=0)return;const[x,z]=R.punkt(l.s.p,l.a,l.s.p.r+1.5);J.p.x=x;J.p.z=z;J.boden=false;J.v.set(Math.sin(l.a)*2.6,1.6,Math.cos(l.a)*2.6);J.schaden(7+y*6,'sturz');C.meldung(C.t('v13.sturm.sturz'),'boese');return}
 if(k.t>=HINAUF){lasslos();ICH.zu='';if(l.auf===ICH)l.auf=null;J.lande=.5;S.ton.spiel('sturz',.35,J.p,1.2);return}
 if(Math.floor(k.t*2.6)!==k.n){k.n=Math.floor(k.t*2.6);S.ton.spiel('knacks',.2,J.p,.9)}}
// Von der Turmspitze sieht man Zuege und Gegner weit im Land
const SPAEH=420;
function erspaeht(){
 const o=C.J.turm;if(o?.art!=='ausguck')return[];const L=[];
 for(const k of C.S.kaempfer)if(k.partei!=='clan'&&C.St.feind('clan',k.partei)&&hyp(k.p.x-o.x,k.p.z-o.z)<SPAEH&&!L.some(q=>hyp(q.x-k.p.x,q.z-k.p.z)<14))L.push({x:k.p.x,z:k.p.z});
 return L.slice(0,6)}

// was sturm.js braucht
export const WALL={kraft,steige,O:()=>O,ZEUG:()=>ZEUG,bei,eigen,ki,sperrt,feindlich,laut,herr:herrVon,bricht,stoss,hinauf,stelle:l=>stelleGeraet(l),weg:l=>wegGeraet(l),kampfUm,
 behaelter(G){const z=new Belagerung(G,null);ZEUG.push(z);return z},nr:()=>ZNR=ZNR%250+1,schau:s=>s.f?.zeige(s.w)};

export const befestigung={name:'befestigung',O:()=>O,
 bereit(ctx){C=ctx;C.W.wall=API;if(C.S.K.Vd)C.S.K.Vd.mauern=b=>an?API.blickdicht(b):null;C.J.podest=podest},
 auf(){an=true;klettert=null;C.J.turm=null;O=[];sammle();for(const s of O){s.p.y=C.W.boden(s.p.x,s.p.z);richte(s)}sicht();raster()},
 ab(){an=false;lasslos();C.J.turm=null;C.J.zaeh=1;raeumeZeug();for(const s of[...O])raeume(s);C.W.graben=null;const g=C.W.gx;if(g?.uRing)for(const q of g.uRing.value)q.w=0},
 leere(){lasslos();C.J.turm=null;C.J.zaeh=1;raeumeZeug()},
 // wer beim Klettern umfaellt, wacht im Lager auf und haengt nicht mehr an der Leiter
 erwacht(){if(!klettert)return;if(klettert.l?.auf===ICH)klettert.l.auf=null;lasslos();ICH.zu=''},
 schritt(dt){
  if(!an)return;const{J,S}=C;
  if(klettert?.l)hinaufSchritt(dt);else if(klettert){klettert.t+=dt*(J.werte?.steig||1);if(klettert.t>=STEIG){J.turm=klettert.o;lasslos()}else if(Math.floor(klettert.t*3)!==klettert.n){klettert.n=Math.floor(klettert.t*3);S.ton.spiel('knacks',.22,J.p,.9)}}
  if(J.turm&&J.leben<=0)J.turm=null;
  steine(dt);for(const z of[...ZEUG])if(z.bild)gleite(z,dt);else if(z.G.aus){/* der Angriff ist vorbei: was noch getragen wird, liegt jetzt am Boden */if(!z.ab){z.ab=1;for(const l of z.L)if(l.zu==='getragen'&&!l.weg){z.lege(l);if(l.m)stelleGeraet(l)}}if((z.rest-=dt)<0){z.ende();ZEUG=ZEUG.filter(q=>q!==z)}}
  WA.rolle(dt,S,s=>S.kaempfer.filter(k=>feind(k,s.id)));
  for(const s of O){tor(s,dt);pforte(s,dt);if(s.w.hat.schnur||s.w.hat.pendel||s.w.hat.bruecke||s.w.hat.rollen)WA.takt(s,dt,hilfe(s));for(const k in s.w.br){brennt(s,dt);break}if(s.licht?.an&&!Object.keys(s.w.br).length)brennt(s,dt)}
  if((rasterT-=dt)<0&&rasterNeu)raster();
  // Dornen und Graben gelten auch fuer den Spieler
  const g=!J.turm&&!J.schw&&!drinnen(J.p)?API.gelaende(J.p.x,J.p.z):null;J.zaeh=g?.bremst??1;
  if(g?.sticht&&J.boden&&(stichT-=dt)<0){stichT=.9;if(J.leben>14)J.schaden(g.sticht*.8,'falle');S.ton.spiel('knacks',.5,J.p)}},
 selten(){if(!an)return;
  // ein Stamm hat jemanden am Bildschirm bekommen oder verloren: Sein Ring wird neu abgesteckt
  if(C.St.welt){const L=O.filter(s=>s.id!=='clan'&&TAFEL[s.basis]&&!!s.w.ki!==ki(s.id));if(L.length){for(const s of L)raeume(s);sammle();for(const s of O){s.p.y??=C.W.boden(s.p.x,s.p.z);if(!s.k)richte(s)}}}
  sicht()},
 // Der Stand hat sich von aussen geaendert: ein Mitspieler hat gebaut, geflickt oder Schaden gemeldet (zusammen.js)
 nach(){if(!an)return;sammle();const v=st();for(const s of O){const w=v[s.id];if(w)R.glatt(w);if(w&&w!==s.w){s.w=w;s.k=s.kk=''}s.p.y??=C.W.boden(s.p.x,s.p.z);if(Math.abs(platzVon({id:s.id,x:s.p.x,z:s.p.z,tor:s.p.tor},s.w).r-s.p.r)>.1){s.f?.weg();s.f=null;loescheAlle(s);C.W.kahl('wall_'+s.id,[]);s.p=Object.assign(platzVon({id:s.id,x:s.p.x,z:s.p.z,tor:s.p.tor},s.w),{y:s.p.y});s.plan=null}richte(s)}sicht();ringe()},
 zeit(h,sprung){
  if(!an)return;const t=helle(h);
  if(C.St.welt)for(const s of O)if(s.w.ki&&ki(s.id)&&!R.lage(s.id)&&C.St.steht(s.id)&&!kampfUm(s.id)){
   // alle Leute eines Stamms durchzaehlen kostet: nur jedes dreissigste Mal, mit der angesammelten Zeit
   s.fh=(s.fh||0)+h;s.ft=(s.ft||0)+t;if(!sprung&&(s.fz=(s.fz||0)+1)<30)continue;const a=s.fh,b=s.ft;s.fz=s.fh=s.ft=0;fremdbau(s,a,b,sprung)}
  for(const s of O){if(!eigen(s.id)||kampfUm(s.id)||s.id==='clan'&&C.v5().alarm)continue;if(sprung||!((s.kz=(s.kz||0)+1)%20)||s.kr==null)s.kr=kraft(s.id);const n=s.kr;if(!n)continue;
   if(sprung&&Object.keys(s.w.br).length){for(const i in s.w.br)s.w.z[i]=Math.max(0,s.w.z[i]-.3);s.w.br={}}
   if(!t)continue;
   if(s.w.bau){const k=Math.floor(R.anteil(s.id,s.w,s.p.n)*s.p.n);const b=s.w.bau,f=R.baue(s.p,s.w,t*n*(C.J.werte?.bau||1));if(f)fertig(s,f,b);else if(k!==Math.floor(R.anteil(s.id,s.w,s.p.n)*s.p.n))richte(s)}
   if(R.bessere(s.w,t,n*6)&&((s.bT=(s.bT||0)+h)>.3||sprung)){s.bT=0;richte(s)}}},
 suchRang:62,
 suche(p){
  if(!an||drinnen(p)||klettert)return null;const{J}=C;
  if(J.turm){
   const o=J.turm,s=O.find(s=>s.id===o.id);if(!s)return null;const[a,b]=lagePlatz(o,J.p),ab={art:'turmab',rang:62,text:tx('tun.ab'),tu:()=>steige(s,o.art,false)};
   if(o.art==='turm'&&s.w.hat.ausguck&&J.pit>-.35)return{art:'spitzeauf',rang:62,text:tx('tun.spitze'),tu:()=>steige(s,'ausguck',true)};
   if(o.art==='torhaus'&&b>-1.25){const k=API.steinziel(s,J.p,4.6),v=[Math.sin(J.yaw+PI),Math.cos(J.yaw+PI)],vorn=v[0]*Math.sin(o.yaw)+v[1]*Math.cos(o.yaw)>.4;
    return k||vorn&&(s.feind||J.pit<-.45)?{art:'stein',rang:9,halten:.55,text:tx('tun.stein'),tu:()=>{C.S.ton.spiel('muehe_'+(C.v5().leute.du?.w||'m'),.35,J.p);wirf({x:J.p.x+v[0]*.7,y:J.p.y+1.75,z:J.p.z+v[1]*.7},k?k.p:aufPlatz(o,2.7,b),J)}}:null}
   return ab}
  const s=bei(p.x,p.z,6);if(!s)return null;const{w}=s,r=R.abstand(s.p,p.x,p.z),i=R.abschnitt(s.p,p.x,p.z),mein=eigen(s.id),da=Math.abs(r-s.p.r)<2.3;
  if(da)for(const k of[i,(i+1)%s.p.n,(i+s.p.n-1)%s.p.n])if(w.br[k]){const[x,z]=R.punkt(s.p,R.winkel(s.p,k),s.p.r);if(hyp(x-p.x,z-p.z)<3.4)return{art:'walloesch'+k,rang:8,halten:w.hat.eimer?.5:.9,text:tx(w.hat.eimer?'tun.eimer':'tun.loesch'),tu:()=>{R.loesche(w,k,w.hat.eimer?.8:.45);if(w.hat.eimer)C.S.ton.spiel('platsch',.5,J.p,1.1);C.S.P.staub(x,s.p.y+.8,z,1);C.S.ton.spiel('schaben',.7,J.p)}}}
  if(!mein)return null;
  {const o=WA.tun(s,p,hilfe(s),tx);if(o)return o}
  const[tx_,tz_]=R.punkt(s.p,s.p.tor,s.p.r),dt_=hyp(tx_-p.x,tz_-p.z);
  if(s.feind&&w.hat.tor&&w.t>0&&dt_<3.2)return{art:'walltor',rang:9,text:tx(s.hand?'tun.zu':'tun.auf'),tu:()=>{s.hand=s.hand?0:1}};
  // eine Sturmleiter vor uns: vom Wehrgang aus umstossen
  if(da&&R.gang(w,i)&&r<s.p.r){const l=API.leiterAn(s,p,1.5);if(l)return{art:'leiterum',rang:7,halten:.7,text:tx('tun.leiter'),tu:()=>kippe(l)}}
  for(const art of['turm','torhaus'])if(w.hat[art]){const l=OBEN[art](s.p).fuss;if(hyp(l.x-p.x,l.z-p.z)<1.4&&!J.reitet)return{art:art+'auf',rang:61,text:tx('tun.'+art),tu:()=>steige(s,art,true)}}
  const feindNah=C.S.kaempfer.some(k=>feind(k)&&hyp(k.p.x-p.x,k.p.z-p.z)<6);
  if(da&&!feindNah){const x=i===0&&w.hat.tor&&dt_<2.2?(w.t<.97||!w.hat.bruecke?w.t:w.b??1):w.z[i];if(x!==undefined&&x<.97&&(x>0||!s.feind))return{art:'wallflick',rang:63,halten:1.3,text:tx('tun.flick',Math.round(x*100)),tu:()=>{R.flicke(w,i,FLICK);if(i!==0&&!(w.z[i]>0))w.z[i]=FLICK;C.S.ton.spiel('treffer_holz',.7,J.p,.9);C.S.P.spaene(_v.set(p.x+(tx_-p.x)*.1,s.p.y+1,p.z+(tz_-p.z)*.1),6);richte(s)}}}
  const o=holzOrt(s.p);if(hyp(o.x-p.x,o.z-p.z)>2.3)return null;
  if(w.bau)return{art:'wallbau',rang:61,halten:1.2,text:tx('tun.bau',tx('teil.'+w.bau.t),Math.round(R.anteil(s.id,w,s.p.n)*100)),tu:()=>{C.S.ton.spiel(Math.random()<.28?'binden':'pfahl',.9,J.p,zf(.92,1.05));C.S.P.spaene(_v.set(o.x,s.p.y+1.1,o.z),8);arbeite(s,HILF)}};
  return{art:'wallplan',rang:61,text:tx('tun.plan'),tu:()=>C.blatt('befestigung')}},
 // ---------- Blatt ----------
 blatt:{befestigung(el){
  BLATT=el;  const v=C.v5(),d=C.D,ok=darf(v,'wall'),L=O.filter(s=>eigen(s.id)).sort((a,b)=>R.lage(a.id)-R.lage(b.id));
  const kachel=(s,t)=>{const w=s.w,g=grund(s,t),k=R.preis(s.id,t,s.p.n,w),kann=d.kann(k),steht=g==='steht',laeuft=g==='laeuft',q=laeuft?R.anteil(s.id,w,s.p.n):0;
   const zu=t==='tor'?w.t:t==='palisade'?R.heil({...w,hat:{}}):t==='hecke'||t==='spiesse'?w[t==='hecke'?'d':'s'].reduce((a,b)=>a+(b||0),0)/s.p.n:t==='rollen'?((w.ro??1)+(w.rp??1))/2:R.EIN[t]?w[R.EIN[t]]??1:1;
   const unten=steht?`<small class="${zu<.97?'boese':'gut'}">${zu<.97?tx('zustand',Math.round(zu*100)):tx('steht')}</small>`:laeuft?`<span class="strich"><i style="transform:scaleX(${q.toFixed(3)})"></i></span><small>${tx('stunden',Math.ceil(R.stunden(s.id,t,s.p.n)-w.bau.h))}</small>`
    :g==='braucht'?`<small>${tx('braucht',tx('teil.'+R.fehlt(w,t)))}</small>`:g==='anderes'?`<small>${tx('anderes')}</small>`:!ok?`<small>${C.t('v5.blaetter.abRang',C.t('v5.rang.name.'+RAENGE[RECHTE.wall].id))}</small>`:`<span class="preis">${Object.entries(k).map(([a,n])=>`<b class="${d.hab(a)>=n?'':'fehlt'}">${n}${Z[a]}</b>`).join('')}</span>`;
   const frei=!g&&ok&&kann;return`<button class="wa-teil ${steht?'steht':laeuft?'laeuft':''}" ${frei?`data-wallbau="${s.id}|${t}"`:'disabled'}><i>${ZEICHEN[t]}</i><strong>${tx('teil.'+t)}</strong><p>${tx('was.'+t)}</p>${unten}</button>`};
  // was es erst auf der naechsten Lagerstufe gibt, steht in einer Zeile darunter
  const spaeter=s=>{const n=stufe(s.id)+1;if(R.lage(s.id)||n>GR.hoechst(s.basis))return'';const T=R.teileVon(s.id).filter(t=>R.BAU[t].s===n).map(t=>tx('teil.'+t));if(s.id==='clan'&&n===R.VOR.stufe)T.push(tx('vorwall'));return T.length?`<small>${tx('spaeter',T.join(', '))}</small>`:''};
  el.innerHTML=`${leiste('siedlungen')}<div class="wa-blatt"><p>${tx('text')}</p>${L.map(s=>`<section><h3>${name(s.id)}</h3><div class="wa-reihe">${R.teileVon(s.id).filter(t=>grund(s,t)!=='stufe').map(t=>kachel(s,t)).join('')}</div>${spaeter(s)}${ok?plan(s):''}</section>`).join('')}${C.W.freibau?.kacheln()||''}${C.W.sturm?.kacheln?.()||''}</div>`;
  return tx('titel')}},
 klick(b){if(b.dataset.wallplan)return planKlick(b.dataset.wallplan);const k=b.dataset.wallbau;if(!k)return false;const[id,t]=k.split('|'),s=O.find(q=>q.id===id);if(!s||!eigen(id)||!darf(C.v5(),'wall')||grund(s,t)||!C.D.zahle(R.preis(id,t,s.p.n,s.w)))return true;
  R.beginne(s.w,t);richte(s);C.S.ton.spiel('schaben',.7);C.sichern();C.zeige('befestigung');return true},
 marken(){const o=[];for(const s of O)for(const i in s.w.br){const[x,z]=R.punkt(s.p,R.winkel(s.p,+i),s.p.r);if(hyp(x-C.J.p.x,z-C.J.p.z)>12&&eigen(s.id))o.push({x,z,zeichen:'brand',text:'',farbe:'#ff9a4a'});break}for(const q of erspaeht())o.push({...q,zeichen:'krieg',text:'',farbe:'#ff6a4a'});return o},
 hoert:{
  siedlung(){if(an){sammle();for(const s of O){s.p.y??=C.W.boden(s.p.x,s.p.z);if(!eigen(s.id)&&!mensch(s.id)&&!ki(s.id)/* Lager und Aussenposten eines Mitspielers sind nicht verloren */&&s.w.hat.tor)s.w.t=0;richte(s)}sicht()}},
  // ein brennender Pfeil im Holz
  brand(q){const s=bei(q.x,q.z,2);if(s&&Math.abs(R.abstand(s.p,q.x,q.z)-s.p.r)<.7&&R.zuende(s.w,R.abschnitt(s.p,q.x,q.z)))s.f?.zeige(s.w)},
  kampfende(erg){const k=erg.kampf,id=k.art==='lager'?k.b:C.St.mensch(k.b)&&k.wie==='sturm'?k.gebiet:null;if(k.art==='lager'&&ki(k.b)&&C.v5().staemme[k.b])C.v5().staemme[k.b].sturmTag=C.St.tag;const L=O.filter(q=>q.basis===id&&q.w.z.length);if(!L.length||!C.St.welt)return;const weg=erg.sieger===k.a;
   // wer den Vorwall nicht genommen hat, kam auch nicht an den Hauptring
   L.forEach((s,i)=>{if(!k.echt){if(weg||!i)R.spuren(s.p,s.w,weg,Math.random)}else if(weg&&s.w.hat.tor)s.w.t=0;s.plan=null;s.druck=0;richte(s)})},
  alarm(){const w=st().clan;if(w&&!w.z.length&&darf(C.v5(),'wall'))C.tipp('v8wall',tx('tipp'),{gilt:()=>!C.v5().alarm&&!kampfUm('clan')})}}};
// ---------- Einzelne Abschnitte ----------
// Der Ring von oben, das Tor dort, wo es auf der Karte liegt. Gewaehlt wird mit einem Tipp auf den Abschnitt, gebaut wird nur, was dort geht
let BLATT=null,WAHL={id:null,L:new Set};
const fx=(k,...a)=>C.t('v15.frei.'+k,...a);
function plan(s){
 const{p,w}=s,d=C.D;if(WAHL.id!==s.id)return`<button class="wa-auf" data-wallplan="auf|${s.id}">${fx('einzeln')}</button>`;
 const L=[...WAHL.L].filter(i=>i<p.n).sort((a,b)=>a-b),da=i=>R.LISTEN.filter(k=>w[k]?.[i]!==undefined).length,/* ein Graben laesst sich nicht abschnittweise zuschuetten */
  was=i=>[...R.STUECKE.filter(t=>t==='graben'?i&&i<=(w.g||0):w[R.LISTE[t]]?.[i]!==undefined).map(t=>tx('teil.'+t)),...!i&&w.hat.tor?[tx('teil.tor')]:[]],
  knopf=i=>{const a=R.winkel(p,i),z=w.z[i];return`<button class="wa-ab ${z===undefined?'':z>0?w.m[i]?'stein':'holz':'bruch'}${w.e[i]?' erde':''}${w.d[i]||w.s[i]?' dorn':''}${i&&i<=(w.g||0)?' grabig':''}${WAHL.L.has(i)?' an':''}${i?'':' tor'}" style="left:${(50+Math.sin(a)*42).toFixed(2)}%;top:${(50+Math.cos(a)*42).toFixed(2)}%;transform:translate(-50%,-50%) rotate(${(-a*180/PI).toFixed(1)}deg)" aria-pressed="${WAHL.L.has(i)}" aria-label="${fx('abschnitt',i+1)}: ${was(i).join(', ')||fx('leer')}" data-wallplan="ab|${i}"></button>`},
  bau=s.w.bau||O.some(q=>q!==s&&q.basis===s.basis&&q.w.bau),teile=L.length&&!bau?R.STUECKE.filter(t=>R.teileVon(s.id).includes(t)&&(R.BAU[t].s||0)<=stufe(s.id)).map(t=>[t,R.stuecke(p,w,t,L).length]).filter(q=>q[1]):[];
 return`<div class="wa-plan"><div class="wa-ring" style="--n:${p.n}">${Array.from({length:p.n},(_,i)=>knopf(i)).join('')}<div class="wa-mitte"><b>${L.length}</b><small>${fx('gewaehlt')}</small></div></div><div class="wa-wahl"><p>${bau?tx('anderes'):L.length?teile.length?fx('wasBauen'):fx('nichts'):fx('hilfe')}</p>${teile.map(([t,m])=>{const k=R.preisStueck(s.id,t,p.n,m);return`<button ${d.kann(k)?`data-wallplan="bau|${t}"`:'disabled'}><i>${ZEICHEN[t]}</i><span>${tx('teil.'+t)} <small>${fx('mal',m)}</small></span><span class="preis">${Object.entries(k).map(([a,n])=>`<b class="${d.hab(a)>=n?'':'fehlt'}">${n}${Z[a]}</b>`).join('')}</span></button>`}).join('')}<div class="wa-neben">${L.some(da)&&!bau?`<button data-wallplan="weg">${fx('reissen')}</button>`:''}${w.z.filter(z=>z>0).length<p.n?`<button data-wallplan="luecken">${fx('luecken')}</button>`:''}${L.length?`<button data-wallplan="leer">${fx('keine')}</button>`:''}<button data-wallplan="auf|">${fx('zu')}</button></div></div></div>`}
function planKlick(k){
 const[tu,x]=k.split('|');C.S.ton.spiel('fund',.2);
 if(tu==='auf')WAHL={id:x||null,L:new Set};
 const s=O.find(q=>q.id===WAHL.id);
 if(s&&eigen(s.id)&&darf(C.v5(),'wall')){const{p,w}=s,L=[...WAHL.L].filter(i=>i<p.n).sort((a,b)=>a-b);
  if(tu==='ab'){const i=+x;WAHL.L.has(i)?WAHL.L.delete(i):WAHL.L.add(i)}
  if(tu==='leer')WAHL.L=new Set;
  if(tu==='luecken')WAHL.L=new Set(Array.from({length:p.n},(_,i)=>i).filter(i=>!R.steht(w,i)));
  if(tu==='bau'&&!w.bau&&!O.some(q=>q!==s&&q.basis===s.basis&&q.w.bau)&&(R.BAU[x]?.s||0)<=stufe(s.id)){const m=R.stuecke(p,w,x,L).length;if(m&&C.D.zahle(R.preisStueck(s.id,x,p.n,m))){R.beginneStueck(p,w,x,L);WAHL.L=new Set;richte(s);C.S.ton.spiel('schaben',.7);C.sichern()}}
  // Die Haelfte kommt zurueck
  if(tu==='weg'&&!w.bau){for(const t in R.LISTE){const m=L.filter(i=>w[R.LISTE[t]]?.[i]>0).length;if(m)for(const[a,n]of Object.entries(R.preisStueck(s.id,t,p.n,m))){const z=Math.floor(n*.5);if(z)C.D.gib(a,z)}}
   if(R.reisse(p,w,L)){for(const i of L){aus(s.fl[i]);delete s.fl[i]}if(C.J.turm?.id===s.id&&!w.hat[C.J.turm.art])C.J.turm=null;WAHL.L=new Set;s.plan=null;richte(s,true);C.S.ton.spiel('treffer_holz',.9,C.J.p,.7);C.sichern()}}}
 if(BLATT?.isConnected)befestigung.blatt.befestigung(BLATT);return true}
const S_=(d)=>`<svg class="bild" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const ZEICHEN={...WA.BILDER,
 hecke:S_('<path d="M2 20c3-7 6-9 10-9s7 3 10 9M5 20c2-9 7-14 12-16M19 20c-2-8-6-12-13-14M8.5 9.5 6 8.600M12 11l1.500-3M15.500 8.500l3 .3M9 14.500l-3-.5M15 14l3-1.500"/>'),
 palisade:S_('<path d="M3 21V7l2-3 2 3v14M8.500 21V6l2-3 2 3v15M14 21V7l2-3 2 3v14M19.500 21V6.500L21 4.200M2 11h19M2 17h19"/>'),
 tor:S_('<path d="M4 22V4M20 22V4M2 5.500h20M12 8v14M4 9h16M4 13l8 6M20 13l-8 6"/>'),
 graben:S_('<path d="M1 9h5l3 10h6l3-10h5M4 6l2-2M9 5l1-2M15 5l-1-2M20 6l-2-2"/>'),
 spiesse:S_('<path d="M2 21 9 6M8 21l7-15M14 21l7-15M1 17h20M9 6l-.3 3M15 6l-.3 3M21 6l-.3 3"/>'),
 erdwall:S_('<path d="M1 21c4 0 5-8 9-8h4c4 0 5 8 9 8zM9 13V5l1.500-2L12 5v8M12 13V5l1.500-2L15 5v8M6 18h2M11 17h3M17 19h1"/>'),
 mauer:S_('<path d="M2 21V8h20v13zM2 12.500h20M2 17h20M8 8v4.500M15 8v4.500M5 12.500V17M12 12.500V17M18.500 12.500V17M9 17v4M16 17v4"/>'),
 wehrgang:S_('<path d="M1 21c5 0 6-7 9-7h12v7zM10 14v-2h12v2M13 12v2M16 12v2M19 12v2M20 12V3l1.200-1.500L22.500 3v18M4 8l3-1 2 2M6.500 7.500V11l-1.500 3M6.500 11l2 2.500"/><circle cx="6.500" cy="5" r="1.200"/>'),
 torhaus:S_('<path d="M3 22V8M21 22V8M1 8l4-5h14l4 5zM3 14h18M3 11.500h18M8 14v8M16 14v8M8 17h8M10.500 17v5M13.500 17v5"/>'),
 riegel:S_('<path d="M4 22V3M20 22V3M1 12h22M1 15h22M8 5v17M12 5v17M16 5v17M3 10v7M21 10v7"/>'),
 eimer:S_('<path d="M5 9h14l-2 12H7zM5 9c0-7 14-7 14 0M7 13c2-1.500 3 1 5 0s3-1 5 0"/>'),
 pforte:S_('<path d="M2 21V6l1.500-2L5 6v15M19 21V6l1.500-2L22 6v15M8 21V8h8v13M8 8 12 6l4 2M10.500 10v11M13.500 10v11M8 13l8 5"/>'),
 ausguck:S_('<path d="M6 22 9 9M18 22 15 9M8 9h8M8 9V5.500M16 9V5.500M8 6.500h8M7.500 16h9M7 19l9-6M17 19l-9-6M14 5.500V1h6l-1.500 1.500L20 4h-6"/>'),
 turm:S_('<path d="M5 22 8 10M19 22 16 10M6 10h12M6 10V5M18 10V5M6 5.500h12M7 17h10M8 10l9 12M16 10 7 22"/>')};
