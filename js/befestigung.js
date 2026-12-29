// Befestigungen im Spiel: bauen, ausbessern, Tor, Feuer, Wachturm, Blatt. Rechnung: wall.js, Formen: wallform.js
//
// Alle anderen Dateien fragen nur W.wall?.… (unten API). Stand: v5.wall[id], id: 'clan' oder ein Siedlungsplatz.
// Das Holz sind Kreise in W.sperren mit q.wall=id; die des Tors haben q.torw, liegen bei offenem Tor weit weg und fehlen im Wegeraster.
import {T,U} from './kern.js';import {drinnen} from './modus.js';import {darf,RAENGE,RECHTE} from './rang.js';import {istErwachsen,leute} from './personen.js';import {leiste} from './blaetter5.js';import {Z} from './zeichen.js';import {V5} from './anschluss.js';import {TAFEL} from './stammtafel.js';
import * as R from './wall.js';import * as GR from './gross.js';import {Wallform,BUEHNE,HOCH,turmOrt,leiterOrt,holzOrt} from './wallform.js';
const kl=T.MathUtils.clamp,hyp=Math.hypot,PI=Math.PI,zf=(a,b)=>a+Math.random()*(b-a),WEG=-9999,_v=new T.Vector3;
const tx=(k,...a)=>C.t('v8.wall.'+k,...a);
// Sicht: ab da stehen die Modelle; HOLZ: Schaden eines Hiebs auf Holz; HILF: Stunden je Handgriff des Spielers; FLICK: Zustand je Handgriff
const SICHT=650,HOLZ={speer:6,keule:10,axt:15},HILF=.25,FLICK=.22,STEIG=1.5,VORAN=25;
let C=null,O=[],an=false,takt=0,rasterT=0,rasterNeu=false,klettert=null,stichT=0,nassT=0;
const st=()=>C.v5().wall??={},Ge=()=>C.St?.gebiete;
const eigen=id=>id==='clan'||Ge()?.herr(id)==='clan';
// Lager eines anderen Spielers: Schaden und Bau rechnet sein Browser
const nachbar=id=>id!=='clan'&&!!TAFEL[id]&&C.St.mensch(id);
const kampfUm=id=>{const v=C.v5();return v.kaempfe.some(k=>id==='clan'?k.art==='lager'&&k.b==='clan':k.gebiet===id)};
const name=id=>id==='clan'?tx('lager'):C.t('v7.siedlung.ort.'+id);
// Wem gehoert der Platz?
const herrVon=id=>id==='clan'||TAFEL[id]?id:Ge()?.herr(id);
// wer gerade gegen uns kaempft, am Platz eines anderen Spielers gegen ihn. mitB: ein Abbild, den Kampf fuehrt der Gastgeber
const feind=(k,id='clan')=>{
 if(!k||k.tot||!k.kopf?.dabei)return false;if(eigen(id))return k.partei!=='clan'&&(!!k.kopf.G?.ich||!!k.kopf.mitB&&C.St.feind('clan',k.partei));
 const h=herrVon(id);return!!h&&k.partei!==h&&(k.kopf.G?k.kopf.G.k.b===h:!!k.kopf.mitB&&C.St.feind(h,k.partei))};
const bei=(x,z,r=40)=>{let b=null,d=r;for(const s of O){const e=hyp(x-s.p.x,z-s.p.z)-s.p.r;if(e<d){d=e;b=s}}return b};

// ---------- Plaetze ----------
function sammle(){
 const v=st(),L=[{id:'clan',x:C.W.lager[0],z:C.W.lager[1],tor:0}];
 for(const p of Ge()?.L||[])if(v[p.id]||eigen(p.id))L.push(p);
 for(const p of C.W.plaetze)if(p.spieler&&v[p.id])L.push({id:p.id,x:p.x,z:p.z,tor:0});
 for(const s of[...O])if(!L.some(p=>p.id===s.id))raeume(s);
 for(const q of L)if(!O.some(s=>s.id===q.id)){
  const w=v[q.id]??=R.neu();
  // Luecken in Listen werden beim Speichern zu null
  w.z=Array.from(w.z||[],x=>x??undefined);w.d=Array.from(w.d||[],x=>x??undefined);w.br??={};
  O.push({id:q.id,p:R.platz(q.id,q.x,q.z,q.tor,C.v5()),w,f:null,auf:0,soll:0,offen:false,zuT:0,hand:0,tk:[],k:'',kk:'',fl:{},licht:null,druck:0,stoss:0,feind:false,tonT:0,plan:null})}}
function raeume(s){s.f?.weg();s.f=null;loescheAlle(s);C.W.kahl('wall_'+s.id,[]);C.W.sperren=C.W.sperren.filter(q=>q.wall!==s.id);if(s.licht){s.licht.an=false;C.W.feuer=(C.W.feuer||[]).filter(q=>q!==s.licht);s.licht=null}O=O.filter(q=>q!==s)}
const aus=f=>{for(const q of f||[])q.an=0};
function loescheAlle(s){for(const i in s.fl)aus(s.fl[i]);s.fl={}}
// Formen, Sperren, Boden und Aussparung an den Stand angleichen
function richte(s,gleich){
 const{p,w}=s,k=w.z.map(x=>x>0?1:0).join('')+'|'+(w.hat.turm||0)+'|'+(w.hat.tor&&w.t>0&&R.steht(w,0)?1:0);
 if(k!==s.k){s.k=k;const Q=[],kr=(a,r,q,t)=>{const[x,z]=R.punkt(p,a,r),e=[x,z,q];e.wall=s.id;if(t){e.torw=1;e.z0=z;if(s.offen)e[1]=WEG}Q.push(e);return e};s.tk=[];
  const n=Math.round(2*PI*p.r/.70);
  for(let j=0;j<n;j++){const a=p.tor+j/n*2*PI,i=R.abschnitt(p,...R.punkt(p,a,p.r)),quer=Math.min(j,n-j)/n*2*PI*p.r;if(R.steht(w,i)&&quer>R.TOR+.52)kr(a,p.r,.55)}
  if(R.steht(w,0))for(const e of[-1,1])kr(p.tor+e*(R.TOR+.5)/p.r,p.r,.5);
  if(w.hat.tor&&w.t>0&&R.steht(w,0))for(let j=-2;j<=2;j++)s.tk.push(kr(p.tor+j*.62/p.r,p.r,.5,1));
  if(w.hat.turm){const o=turmOrt(p),S_=Math.sin(o.yaw),C_=Math.cos(o.yaw);for(const a of[-1.2,1.2])for(const b of[-1.2,1.2]){const e=[o.x+S_*a+C_*b,o.z+C_*a-S_*b,.36];e.wall=s.id;Q.push(e)}}
  C.W.sperren=(C.W.sperren||[]).filter(q=>q.wall!==s.id).concat(Q);rasterNeu=true;if(gleich)raster()}
 const kk=w.z.map(x=>x===undefined?0:1).join('')+w.d.map(x=>x===undefined?0:1).join('')+'|'+w.g;
 if(kk!==s.kk){s.kk=kk;C.W.kahl('wall_'+s.id,R.kahl(p,w));ringe()}
 s.f?.zeige(w)}
// Wegeraster, in denen die Wand steht
function raster(){
 rasterNeu=false;rasterT=.5;const{Si}=C;
 if(Si.wege&&Si.an!==false)Si.wege.baue();
 for(const g of C.Kr?.G||V5.teile.find(x=>x.name==='krieger')?.G||[])g.raster?.baue();
 for(const id in C.Sl?.L||{})C.Sl.L[id].heim?.wege?.baue()}
// Das Gelaende kann zwei Graeben zugleich aussparen: die naechsten
function ringe(){
 const c=C.S.K.C.position,L=O.filter(s=>s.w.g).sort((a,b)=>hyp(a.p.x-c.x,a.p.z-c.z)-hyp(b.p.x-c.x,b.p.z-c.z)),g=C.W.gx;if(!g?.uRing)return;
 for(let i=0;i<2;i++){const s=L[i],B=s&&s.f&&R.grabenBogen(s.p,s.w);if(!B){g.uRing.value[i].w=0;continue}g.uRing.value[i].set(s.p.x,s.p.z,s.p.r+R.GRABEN.ab,R.GRABEN.b+.05);g.uRingT.value[i].set(s.p.tor,B[0]-.002,B[1]+.002,0)}
 C.W.graben=L.length?(x,z)=>{for(const s of L){const a=x-s.p.x,b=z-s.p.z,d=a*a+b*b,r=s.p.r+R.GRABEN.ab;if(d<(r+1)*(r+1)&&d>(r-1)*(r-1))return R.grabenTief(s.p,s.w,x,z)}return 0}:null;
 C.W.neu=true}
function sicht(){
 const c=C.S.K.C.position;let neu=false;
 for(const s of O){const d=hyp(c.x-s.p.x,c.z-s.p.z);if(!s.f&&d<SICHT){s.f=new Wallform(C.S,s.p);s.f.zeige(s.w);s.f.auf=s.auf;s.f.stelle();neu=true}else if(s.f&&d>SICHT+120){s.f.weg();s.f=null;neu=true}s.f?.fern(d)}
 if(neu||O.filter(s=>s.w.g).length>2)ringe()}

// ---------- Tor ----------
function tor(s,dt){
 const{p,w}=s,{S,J}=C;if(!w.hat.tor||w.t<=0||!R.steht(w,0)){s.offen=false;s.auf=s.soll=0;return}
 const[x,z]=R.punkt(p,p.tor,p.r),nah=q=>hyp(q.x-x,q.z-z);
 if((s.tT=(s.tT||0)-dt)<0){s.tT=.12;
  // Feinden macht am Lager eines anderen Spielers niemand auf, auch ihren Leuten nicht
  const sperr=nachbar(s.id)&&C.St.feind('clan',s.id);s.feind=S.kaempfer.some(k=>feind(k,s.id)&&nah(k.p)<8);const ich=J.an&&J.leben>0&&!sperr?nah(J.p):99;
  if(s.feind){if(ich>3.8)s.hand=0;s.soll=s.hand?1:0}
  else{s.hand=0;/* wer reitet, braucht frueher freie Bahn */const will=ich<3.2+hyp(J.v.x,J.v.z)*.3||S.leute.some(t=>!t.weit&&t.lieg==null&&!(sperr&&(t.P||t.huelle?.partei==='clan'))&&(nah(t.g.position)<1.3||t.v>.2&&nah(t.g.position)<2.6))||S.gefolge.some(q=>!q.tot&&nah(q.p)<(q.v>.2?2.6+q.v*.3:1.5));
   if(will)s.zuT=1.3;s.soll=s.zuT>0?1:0}}
 s.zuT-=dt;const alt=s.auf;s.auf=kl(s.auf+Math.sign(s.soll-s.auf)*dt*1.5,0,1);if(Math.abs(s.auf-s.soll)<dt*1.5)s.auf=s.soll;
 if(s.soll!==s.sollAlt){s.sollAlt=s.soll;S.ton.spiel('schaben',.55,_v.set(x,p.y+1,z),.55)}
 s.stoss=Math.max(0,s.stoss-dt*5);
 if(alt!==s.auf||s.stoss>0||s.stossAlt){s.stossAlt=s.stoss>0;if(s.f){s.f.auf=s.auf;s.f.stelle(s.stoss*Math.sin(s.stoss*9))}}
 const offen=s.auf>.4;if(offen!==s.offen){s.offen=offen;for(const q of s.tk)q[1]=offen?WEG:q.z0}}

// ---------- Schaden und Feuer ----------
function bricht(s,i,feuer){
 const{S,W}=C,[x,z]=R.punkt(s.p,R.winkel(s.p,i),s.p.r),q=new T.Vector3(x,W.boden(x,z)+1,z);
 if(i===0)s.offen=false;
 S.ton.spiel('sturz_gross',.9,q);S.ton.spiel('treffer_holz',1,q,.6);S.P.spaene(q,34);S.P.staub(x,q.y-.9,z,1.2);aus(s.fl[i]);delete s.fl[i];
 if(s.plan?.i===i)s.plan=null;richte(s,true);
 if(eigen(s.id)&&hyp(C.J.p.x-x,C.J.p.z-z)<160)C.meldung(tx(i===0?'bruch.tor':feuer?'bruch.feuer':'bruch.wand'),'boese')}
function brennt(s,dt){
 const{S,W,J}=C,{p,w}=s,u=S.Uhr;if(!nachbar(s.id))for(const i of R.brenne(p,w,dt,u.w[1]))bricht(s,i,1);
 for(const i in s.fl)if(!w.br[i]){aus(s.fl[i]);delete s.fl[i]}
 let nah=null,nd=1e9;
 for(const k in w.br){const i=+k,[x,z]=R.punkt(p,R.winkel(p,i),p.r),g=w.br[i];if(s.f){const F=s.fl[i]??=[-1,0,1].map(e=>{const[a,b]=R.punkt(p,R.winkel(p,i)+e*1.65/p.r,p.r+.12);return S.P.feuer(a,W.boden(a,b)+.4,b,.4)});F.forEach((f,n)=>{const q=n===1?g:kl(g*1.5-.5,.12,1);f.k=.35+.95*q;f.y=W.boden(f.x,f.z)+.25+.55*q})}const d=hyp(J.p.x-x,J.p.z-z);if(d<nd){nd=d;nah={x,z,g}}}
 s.licht??=(()=>{const l={x:0,y:-99,z:0,k:0,an:false,wall:1};(W.feuer??=[]).push(l);return l})();
 if(nah){Object.assign(s.licht,{x:nah.x,y:W.boden(nah.x,nah.z)+1.6,z:nah.z,k:1.6*nah.g,an:true});if((s.tonT-=dt)<0){s.tonT=2.4;S.ton.spiel('feuer',.6,_v.set(nah.x,s.p.y+1,nah.z))}}else s.licht.an=false;
 // Leute loeschen, sobald niemand mehr kaempft
 if((nassT-=dt)<0){nassT=2.5;if(eigen(s.id)&&!kampfUm(s.id)){const n=arbeiter(s.id),i=Object.keys(w.br)[0];if(i!==undefined&&n)R.loesche(w,+i,.05*n)}}
 s.f?.zeige(w)}

// ---------- Bauen ----------
const arbeiter=id=>{const v=C.v5();return id==='clan'?leute(v,'clan').filter(d=>istErwachsen(d)&&d.nieder==null&&!d.heim&&d.id!=='du').length:(Ge()?.leute(id)||[]).filter(d=>istErwachsen(d)&&d.nieder==null).length*1.8};
const kraft=id=>{const n=arbeiter(id);return n?id==='clan'&&GR.gibtGruppen(C.v5())?GR.baukraft(C.v5(),id,n):kl(n/6,.35,1.5)*(GR.rar(C.v5(),'beil')?1.25:1):0};
// so viele der letzten h Stunden waren hell genug zum Arbeiten
function helle(h){const e=C.S.Uhr.stunde;if(h<.5)return e>6.5&&e<20?h:0;let s=0;for(let k=.25;k<h;k+=.5){const x=((e-k)%24+24)%24;if(x>6.5&&x<20)s+=.5}return s}
function fertig(s,t){
 richte(s);C.S.ton.spiel('erfolg',.6);C.D.ep(60);
 C.karte(tx('teil.'+t),tx('fertig.'+t),6500);C.sichern()}
function arbeite(s,h){
 const{w}=s,t=R.baue(s.p,w,h);richte(s);if(t)fertig(s,t);return t}

// ---------- Was die anderen Dateien fragen ----------
const API={
 orte:()=>O,helle:h=>helle(h),
 // Das Lager ist gewachsen: dieselbe Wand steht weiter aussen (grosslager.js)
 wachse(id){const s=O.find(q=>q.id===id);if(!s)return;const n0=s.p.n;s.f?.weg();s.f=null;loescheAlle(s);C.W.kahl('wall_'+id,[]);s.p=Object.assign(R.platz(id,s.p.x,s.p.z,s.p.tor,C.v5()),{y:s.p.y});if(n0!==s.p.n)R.versetze(s.w,n0,s.p.n);s.k=s.kk='';s.plan=null;if(C.J.turm?.id===id)C.J.turm=null;richte(s,true);sicht();ringe();C.W.neu=true},
 // naechster Punkt [x,z] um Holz herum und durch Tor und Luecken; null: geradeaus
 umweg(ax,az,bx,bz,freund){for(const s of O){const a=hyp(ax-s.p.x,az-s.p.z),b=hyp(bx-s.p.x,bz-s.p.z);if(Math.min(a,b)>s.p.r+60&&a+b>hyp(ax-bx,az-bz)+2*s.p.r+20)continue;const u=R.umweg(s.p,s.w,ax,az,bx,bz,API.kennt(s,freund),s.offen);if(u)return u}return null},
 // oeffnet sich dieses Tor fuer jemanden der Partei? 'clan', 1: unsere Leute
 kennt(s,partei){return!partei?false:partei==='clan'||partei===1||partei===true?eigen(s.id):herrVon(s.id)===partei},
 // stehen a und b auf verschiedenen Seiten einer rundum geschlossenen Wand? Liefert den Platz
 trennt(a,b){for(const s of O){if((R.abstand(s.p,a.x,a.z)<s.p.r)===(R.abstand(s.p,b.x,b.z)<s.p.r)||!R.umzaeunt(s.p,s.w))continue;let zu=true;for(let i=0;i<s.p.n&&zu;i++)if(R.luecke(s.w,i,s.offen))zu=false;if(zu)return s}return null},
 // Holz in der Schusslinie; a, b Punkte mit Hoehe. Liefert {t,x,z,i} oder null
 wand(a,b){for(const s of O){if(Math.abs(hyp(a.x-s.p.x,a.z-s.p.z)-s.p.r)>hyp(a.x-b.x,a.z-b.z)+.5)continue;const q=R.quer(s.p,s.w,a.x,a.z,b.x,b.z,s.offen);if(q&&a.y+(b.y-a.y)*q.t<C.W.boden(q.x,q.z)+HOCH-.05)return q}return null},
 deckt(a,b){return!!API.wand({x:a.x,y:a.y+1.5+(a.oben||0),z:a.z},{x:b.x,y:b.y+1.1,z:b.z})},
 gelaende(x,z){for(const s of O){const d=hyp(x-s.p.x,z-s.p.z)-s.p.r;if(d>.9&&d<5)return Object.assign(R.gelaende(s.p,s.w,x,z)||{},{s})}return null},
 // ringsum geschlossen und kein Gegner im Ring
 zu(id){const s=O.find(q=>q.id===id);if(!s||!R.umzaeunt(s.p,s.w))return false;for(let i=0;i<s.p.n;i++)if(R.luecke(s.w,i,s.offen))return false;return!C.S.kaempfer.some(k=>feind(k,id)&&hyp(k.p.x-s.p.x,k.p.z-s.p.z)<s.p.r)},
 // ein Gegner im Verhau tritt ihn nieder
 tritt(g,dt){const w=g.s?.w;if(!w||!(w.d[g.i]>0))return;const k=Math.ceil(w.d[g.i]*4);w.d[g.i]=Math.max(0,w.d[g.i]-.16*dt);if(Math.ceil(w.d[g.i]*4)!==k)g.s.f?.zeige(w)},
 // wo ein Angreifer ansetzt: {s,i,x,z,yaw,vorn}
 vorhaben(o,s){
  const{p,w}=s,L=C.S.kaempfer.filter(k=>k.kopf?.br&&k.kopf!==o&&k.kopf.br.s===s&&k.kopf.zu==='bricht');
  if(!s.plan||R.luecke(w,s.plan.i))s.plan={i:R.vorhaben(p,w,o.p.x,o.p.z,Math.random())};
  let i=s.plan.i;if(L.filter(k=>k.kopf.br.i===i).length>=3){const j=R.vorhaben(p,w,o.p.x,o.p.z,1);if(!R.luecke(w,j)&&j!==i)i=j}
  const da=new Set(L.filter(k=>k.kopf.br.i===i).map(k=>k.kopf.br.n));let n=0;while(da.has(n))n++;
  const vorn=n<3,a=R.winkel(p,i)+[0,-1.05,1.05][n%3]/p.r,[x,z]=R.punkt(p,a,p.r+(vorn?1.05:HECKE_WART));
  return{s,i,n,vorn,x,z,yaw:a+PI,wx:p.x+Math.sin(a)*p.r,wz:p.z+Math.cos(a)*p.r}},
 haelt:b=>!!b&&!R.luecke(b.s.w,b.i),
 // ein Hieb auf das Holz
 schlag(b,o){
  const{S,W}=C,s=b.s,n=(HOLZ[o.t.wa]||6)*(o.kraft||1)*zf(.8,1.2),q=new T.Vector3(b.wx,W.boden(b.wx,b.wz)+zf(.9,1.5),b.wz);
  S.ton.spiel('treffer_holz',.95,q,zf(.62,.85));S.P.spaene(q,9);s.druck=b.i;if(b.i===0)s.stoss=1;
  if(R.hieb(s.w,b.i,n))bricht(s,b.i);else s.f?.zeige(s.w)},
 // jemand legt Feuer
 zuende(b){const i=b.i||(Math.random()<.5?1:b.s.p.n-1);if(!R.zuende(b.s.w,i))return false;if(eigen(b.s.id))C.meldung(tx('brennt'),'boese');return true},
 // Punkt innen hinter der bedrohten Stelle, n: der wievielte
 hinter(s,n,vorn){const{p}=s;if(vorn){const a=R.winkel(p,s.druck)+(n?.65:-.65)/p.r,[x,z]=R.punkt(p,a,p.r-1.05);return{x,z,yaw:a}}
  const a=R.winkel(p,s.druck)+((n%2?1:-1)*((n+1)>>1)*1.5)/(p.r-3.4),[x,z]=R.punkt(p,a,p.r-3.4-(n>4?1.4:0));return{x,z,yaw:R.winkel(p,s.druck)}},
 // Wachturm am Platz eines Kampfs, falls er steht
 turm(ort){const s=bei(ort.x,ort.z,0);return s?.w.hat.turm&&eigen(s.id)?{...turmOrt(s.p),leiter:leiterOrt(s.p),hoch:BUEHNE.hoch,s}:null},
 geschuetzt(ort){const s=bei(ort.x,ort.z,0);return!!s&&(eigen(s.id)||nachbar(s.id))&&R.umzaeunt(s.p,s.w)&&s},
 // fuer die gerechneten Kaempfe (staemme.js)
 wert(k){const id=!C.St.mensch(k.b)?null:k.art==='lager'?k.b:k.wie==='sturm'?k.gebiet:null,s=id&&O.find(q=>q.id===id);return s?R.wert(s.p,s.w):0},
 warnung(id='clan'){return O.find(s=>s.id===id)?.w.hat.turm?VORAN:0},
 // Bauplatz fuer den Tagesplan: Punkt innen am naechsten Abschnitt
 baustelle(nr){const s=O.find(q=>q.id==='clan'),b=s?.w.bau;if(!b||kampfUm('clan'))return null;const{p,w}=s,F=R.folge(p.n),k=Math.floor(R.anteil('clan',w,p.n)*p.n);
  if(b.t==='turm'||b.t==='tor'){const o=b.t==='turm'?turmOrt(p):{x:0,z:0},a=b.t==='turm'?o.yaw+(nr-1)*.19:p.tor+[-2.9,3.1,5.4][nr]/p.r,[x,z]=R.punkt(p,a,p.r-(b.t==='turm'?4.4:2.2));return{x,z,yaw:a,k:b.t+nr,tat:['hammer','spalten','leg'][nr]}}
  // jeder bleibt auf seiner Seite des Lagers, sonst liefen alle nach jedem Abschnitt quer hindurch
  // Sie stehen am zuletzt fertigen Stueck: innen an den Pfaehlen, vor der Hecke, unten im Graben
  const seite=i=>i*2>p.n===(nr===1),gr=b.t==='graben',i=gr?Math.max(1,w.g||0):F.slice(0,k).filter(seite).pop()??F.find(seite),a=R.winkel(p,i)+(gr?-nr*1.7:nr===2?1.6:0)/p.r,[x,z]=R.punkt(p,a,p.r+{palisade:nr===2?-.72:-.64,hecke:R.HECKE.ab+1.05,graben:R.GRABEN.ab}[b.t]);
  return{x,z,yaw:a+{palisade:0,hecke:PI,graben:PI/2}[b.t],k:b.t+i+'_'+nr,riegel:.80,tat:{palisade:nr===2?'binden':'ramm',hecke:'hecke',graben:'graben'}[b.t]}}};
const HECKE_WART=4.9;

// ---------- Wachturm: der Spieler oben ----------
function podest(p,h){
 if(klettert){const k=klettert,q=kl(k.t/STEIG,0,1),e=k.auf?q:1-q,a=k.a,b=k.b;p.x=a.x+(b.x-a.x)*e;p.z=a.z+(b.z-a.z)*e;return p.y=a.y+(b.y-a.y)*Math.min(1,e*1.08)}
 const o=C.J.turm;if(!o)return h;
 let x=p.x-o.x,z=p.z-o.z;if(hyp(x,z)>4){C.J.turm=null;return h}
 const s=Math.sin(o.yaw),c=Math.cos(o.yaw),a=kl(x*s+z*c,-.62,.62),b=kl(x*c-z*s,-.64,.64);p.x=o.x+s*a+c*b;p.z=o.z+c*a-s*b;return o.y}
function steige(s,auf){
 const{J,W,S}=C,o=turmOrt(s.p),l=leiterOrt(s.p),y=W.boden(o.x,o.z)+BUEHNE.hoch,a={x:l.x,z:l.z,y:W.hoehe(l.x,l.z)},b={x:o.x-Math.sin(o.yaw)*.35,z:o.z-Math.cos(o.yaw)*.35,y};
 klettert={t:0,auf,a,b,o:{x:o.x,z:o.z,yaw:o.yaw,y,id:s.id}};J.v.set(0,0,0);J.ziel=0;S.ton.spiel('knacks',.4,J.p,.8)}

export const befestigung={name:'befestigung',O:()=>O,
 bereit(ctx){C=ctx;C.W.wall=API;C.J.podest=podest},
 auf(){an=true;klettert=null;C.J.turm=null;O=[];sammle();for(const s of O){s.p.y=C.W.boden(s.p.x,s.p.z);richte(s)}sicht();raster()},
 ab(){an=false;klettert=null;C.J.turm=null;for(const s of[...O])raeume(s);C.W.graben=null;const g=C.W.gx;if(g?.uRing)for(const q of g.uRing.value)q.w=0},
 leere(){klettert=null;C.J.turm=null},
 schritt(dt){
  if(!an)return;const{J,S}=C;
  if(klettert){klettert.t+=dt;if(klettert.t>=STEIG){J.turm=klettert.auf?klettert.o:null;klettert=null}else if(Math.floor(klettert.t*3)!==klettert.n){klettert.n=Math.floor(klettert.t*3);S.ton.spiel('knacks',.22,J.p,.9)}}
  if(J.turm&&J.leben<=0)J.turm=null;
  for(const s of O){tor(s,dt);for(const k in s.w.br){brennt(s,dt);break}if(s.licht?.an&&!Object.keys(s.w.br).length)brennt(s,dt)}
  if((rasterT-=dt)<0&&rasterNeu)raster();
  // Dornen und Graben gelten auch fuer den Spieler
  const g=!J.turm&&!J.schw&&!drinnen(J.p)?API.gelaende(J.p.x,J.p.z):null;J.zaeh=g?.bremst??1;
  if(g?.sticht&&J.boden&&(stichT-=dt)<0){stichT=.9;if(J.leben>14)J.schaden(g.sticht*.8,'falle');S.ton.spiel('knacks',.5,J.p)}},
 selten(){if(!an)return;sicht()},
 // Der Stand hat sich von aussen geaendert: ein Mitspieler hat gebaut, geflickt oder Schaden gemeldet (zusammen.js)
 nach(){if(!an)return;sammle();const v=st();for(const s of O){const w=v[s.id];if(w&&w!==s.w){w.z=Array.from(w.z||[],x=>x??undefined);w.d=Array.from(w.d||[],x=>x??undefined);w.br??={};s.w=w;s.k=s.kk=''}s.p.y??=C.W.boden(s.p.x,s.p.z);if(Math.abs(R.platz(s.id,s.p.x,s.p.z,s.p.tor,C.v5()).r-s.p.r)>.1){s.f?.weg();s.f=null;loescheAlle(s);C.W.kahl('wall_'+s.id,[]);s.p=Object.assign(R.platz(s.id,s.p.x,s.p.z,s.p.tor,C.v5()),{y:s.p.y});s.plan=null}richte(s)}sicht();ringe()},
 zeit(h,sprung){
  if(!an)return;const t=helle(h);
  for(const s of O){if(!eigen(s.id)||kampfUm(s.id)||s.id==='clan'&&C.v5().alarm)continue;const n=kraft(s.id);if(!n)continue;
   if(sprung&&Object.keys(s.w.br).length){for(const i in s.w.br)s.w.z[i]=Math.max(0,s.w.z[i]-.3);s.w.br={}}
   if(!t)continue;
   if(s.w.bau){const k=Math.floor(R.anteil(s.id,s.w,s.p.n)*s.p.n);const f=R.baue(s.p,s.w,t*n);if(f)fertig(s,f);else if(k!==Math.floor(R.anteil(s.id,s.w,s.p.n)*s.p.n))richte(s)}
   if(R.bessere(s.w,t,n*6)&&((s.bT=(s.bT||0)+h)>.3||sprung)){s.bT=0;richte(s)}}},
 suchRang:62,
 suche(p){
  if(!an||drinnen(p)||klettert)return null;const{J}=C;
  if(J.turm){const s=O.find(s=>s.id===J.turm.id);return s?{art:'turmab',rang:62,text:tx('tun.ab'),tu:()=>steige(s,false)}:null}
  const s=bei(p.x,p.z,6);if(!s)return null;const{w}=s,r=R.abstand(s.p,p.x,p.z),i=R.abschnitt(s.p,p.x,p.z),mein=eigen(s.id),da=Math.abs(r-s.p.r)<2.3;
  if(da)for(const k of[i,(i+1)%s.p.n,(i+s.p.n-1)%s.p.n])if(w.br[k]){const[x,z]=R.punkt(s.p,R.winkel(s.p,k),s.p.r);if(hyp(x-p.x,z-p.z)<3.4)return{art:'walloesch'+k,rang:8,halten:.9,text:tx('tun.loesch'),tu:()=>{R.loesche(w,k,.45);C.S.P.staub(x,s.p.y+.8,z,1);C.S.ton.spiel('schaben',.7,J.p)}}}
  if(!mein)return null;
  const[tx_,tz_]=R.punkt(s.p,s.p.tor,s.p.r),dt_=hyp(tx_-p.x,tz_-p.z);
  if(s.feind&&w.hat.tor&&w.t>0&&dt_<3.2)return{art:'walltor',rang:9,text:tx(s.hand?'tun.zu':'tun.auf'),tu:()=>{s.hand=s.hand?0:1}};
  if(w.hat.turm){const l=leiterOrt(s.p);if(hyp(l.x-p.x,l.z-p.z)<1.4&&!J.reitet)return{art:'turmauf',rang:61,text:tx('tun.turm'),tu:()=>steige(s,true)}}
  const feindNah=C.S.kaempfer.some(k=>feind(k)&&hyp(k.p.x-p.x,k.p.z-p.z)<6);
  if(da&&!feindNah){const x=i===0&&w.hat.tor&&dt_<2.2?w.t:w.z[i];if(x!==undefined&&x<.97&&(x>0||!s.feind))return{art:'wallflick',rang:63,halten:1.3,text:tx('tun.flick',Math.round(x*100)),tu:()=>{R.flicke(w,i,FLICK);if(i!==0&&!(w.z[i]>0))w.z[i]=FLICK;C.S.ton.spiel('treffer_holz',.7,J.p,.9);C.S.P.spaene(_v.set(p.x+(tx_-p.x)*.1,s.p.y+1,p.z+(tz_-p.z)*.1),6);richte(s)}}}
  const o=holzOrt(s.p);if(hyp(o.x-p.x,o.z-p.z)>2.3)return null;
  if(w.bau)return{art:'wallbau',rang:61,halten:1.2,text:tx('tun.bau',tx('teil.'+w.bau.t),Math.round(R.anteil(s.id,w,s.p.n)*100)),tu:()=>{C.S.ton.spiel('treffer_holz',.8,J.p,zf(.8,1));C.S.P.spaene(_v.set(o.x,s.p.y+1.1,o.z),8);arbeite(s,HILF)}};
  return{art:'wallplan',rang:61,text:tx('tun.plan'),tu:()=>C.blatt('befestigung')}},
 // ---------- Blatt ----------
 blatt:{befestigung(el){
  const v=C.v5(),d=C.D,ok=darf(v,'wall'),L=O.filter(s=>eigen(s.id));
  const kachel=(s,t)=>{const w=s.w,g=R.grund(w,t),k=R.preis(s.id,t,s.p.n),kann=d.kann(k),steht=g==='steht',laeuft=g==='laeuft',q=laeuft?R.anteil(s.id,w,s.p.n):0;
   const zu=t==='tor'?w.t:t==='palisade'?R.heil({...w,hat:{}}):t==='hecke'?w.d.reduce((a,b)=>a+(b||0),0)/s.p.n:1;
   const unten=steht?`<small class="${zu<.97?'boese':'gut'}">${zu<.97?tx('zustand',Math.round(zu*100)):tx('steht')}</small>`:laeuft?`<span class="strich"><i style="transform:scaleX(${q.toFixed(3)})"></i></span><small>${tx('stunden',Math.ceil(R.stunden(s.id,t,s.p.n)-w.bau.h))}</small>`
    :g==='braucht'?`<small>${tx('braucht',tx('teil.'+R.BAU[t].braucht))}</small>`:g==='anderes'?`<small>${tx('anderes')}</small>`:!ok?`<small>${C.t('v5.blaetter.abRang',C.t('v5.rang.name.'+RAENGE[RECHTE.wall].id))}</small>`:`<span class="preis">${Object.entries(k).map(([a,n])=>`<b class="${d.hab(a)>=n?'':'fehlt'}">${n}${Z[a]}</b>`).join('')}</span>`;
   const frei=!g&&ok&&kann;return`<button class="wa-teil ${steht?'steht':laeuft?'laeuft':''}" ${frei?`data-wallbau="${s.id}|${t}"`:'disabled'}><i>${ZEICHEN[t]}</i><strong>${tx('teil.'+t)}</strong><p>${tx('was.'+t)}</p>${unten}</button>`};
  el.innerHTML=`${leiste('siedlungen')}<div class="wa-blatt"><p>${tx('text')}</p>${L.map(s=>`<section><h3>${name(s.id)}</h3><div class="wa-reihe">${R.TEILE.map(t=>kachel(s,t)).join('')}</div></section>`).join('')}</div>`;
  return tx('titel')}},
 klick(b){const k=b.dataset.wallbau;if(!k)return false;const[id,t]=k.split('|'),s=O.find(q=>q.id===id);if(!s||!eigen(id)||!darf(C.v5(),'wall')||R.grund(s.w,t)||!C.D.zahle(R.preis(id,t,s.p.n)))return true;
  R.beginne(s.w,t);richte(s);C.S.ton.spiel('schaben',.7);C.sichern();C.zeige('befestigung');return true},
 marken(){const o=[];for(const s of O)for(const i in s.w.br){const[x,z]=R.punkt(s.p,R.winkel(s.p,+i),s.p.r);if(hyp(x-C.J.p.x,z-C.J.p.z)>12&&eigen(s.id))o.push({x,z,zeichen:'brand',text:'',farbe:'#ff9a4a'});break}return o},
 hoert:{
  siedlung(){if(an){sammle();for(const s of O){s.p.y??=C.W.boden(s.p.x,s.p.z);if(!eigen(s.id)&&s.w.hat.tor)s.w.t=0;richte(s)}sicht()}},
  // ein brennender Pfeil im Holz
  brand(q){const s=bei(q.x,q.z,2);if(s&&Math.abs(R.abstand(s.p,q.x,q.z)-s.p.r)<.7&&R.zuende(s.w,R.abschnitt(s.p,q.x,q.z)))s.f?.zeige(s.w)},
  kampfende(erg){const k=erg.kampf,s=O.find(q=>q.id===(!C.St.mensch(k.b)?null:k.art==='lager'?k.b:k.wie==='sturm'?k.gebiet:null));if(!s||!s.w.z.length||!C.St.welt)return;const weg=erg.sieger===k.a;
   if(!k.echt)R.spuren(s.p,s.w,weg,Math.random);else if(weg&&s.w.hat.tor)s.w.t=0;s.plan=null;s.druck=0;richte(s)},
  alarm(){const w=st().clan;if(w&&!w.z.length&&darf(C.v5(),'wall'))C.tipp('v8wall',tx('tipp'),{gilt:()=>!C.v5().alarm&&!kampfUm('clan')})}}};
const S_=(d)=>`<svg class="bild" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ZEICHEN={
 hecke:S_('<path d="M2 20c3-7 6-9 10-9s7 3 10 9M5 20c2-9 7-14 12-16M19 20c-2-8-6-12-13-14M8.5 9.5 6 8.600M12 11l1.500-3M15.500 8.500l3 .3M9 14.500l-3-.5M15 14l3-1.500"/>'),
 palisade:S_('<path d="M3 21V7l2-3 2 3v14M8.500 21V6l2-3 2 3v15M14 21V7l2-3 2 3v14M19.500 21V6.500L21 4.200M2 11h19M2 17h19"/>'),
 tor:S_('<path d="M4 22V4M20 22V4M2 5.500h20M12 8v14M4 9h16M4 13l8 6M20 13l-8 6"/>'),
 graben:S_('<path d="M1 9h5l3 10h6l3-10h5M4 6l2-2M9 5l1-2M15 5l-1-2M20 6l-2-2"/>'),
 turm:S_('<path d="M5 22 8 10M19 22 16 10M6 10h12M6 10V5M18 10V5M6 5.500h12M7 17h10M8 10l9 12M16 10 7 22"/>')};
