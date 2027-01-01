// Grosse Lager im Spiel: Viertel bauen und zeigen, Leute darauf verteilen, Ertrag der Arbeitsgruppen, Zuzug, Blatt „Lager ausbauen“.
// Rechnung: gross.js, Lage und Tageslauf der Viertel: viertel.js, Form: baueViertel in fremdlager.js. Andere Dateien fragen W.gross?.…
import {T} from './kern.js';import * as GR from './gross.js';import * as F from './familie.js';import {viertelListe,feldPlan,DRAUSS,POSTEN} from './viertel.js';import {Feld} from './garten.js';
import {baueViertel} from './fremdlager.js';import {LAGERWEIT,fernesViertel,fernesFeuer} from './ferne.js';import {istErwachsen,leute} from './personen.js';import {RAENGE} from './rang.js';import {PLAETZE_} from './gebiet.js';
import {Z} from './zeichen.js';import {leiste} from './blaetter5.js';import {drinnen} from './modus.js';import {turmOrt} from './wallform.js';import {TAFEL} from './stammtafel.js';
const hyp=Math.hypot,kl=(x,a,b)=>Math.max(a,Math.min(b,x)),PI=Math.PI,SICHT=420,FEUER=130,HILF=.3,GRAD=PI/180;
let C=null,B={},an=false,neu=false,ertragT=0,satz=null;
const tx=(k,...a)=>C.t('v9.gross.'+k,...a),v5=()=>C.v5(),Ge=()=>C.St?.gebiete,eigen=id=>id==='clan'||Ge()?.herr(id)==='clan';
// Lager eines anderen Spielers: wird gezeigt, gerechnet wird es bei ihm. Der Grundriss ist der des Clans
const nachbar=id=>id!=='clan'&&!!TAFEL[id]&&C.St.mensch(id),grund=id=>TAFEL[id]?'clan':id;
const name=id=>id==='clan'?C.t('v8.wall.lager'):C.t('v7.siedlung.ort.'+id);
const ort=id=>{if(id==='clan'){const[x,z]=C.W.lager;return{id,x,z,tor:0}}if(nachbar(id)){const p=C.W.plaetze.find(q=>q.id===id&&!q.siedlung);return{id,x:p.x,z:p.z,tor:0}}return PLAETZE_.find(p=>p.id===id)};
const bewohner=id=>id==='clan'?leute(v5(),'clan').filter(d=>d.id!=='du'):Ge()?.leute(id)||[];

// ---------- Viertel an den Stand angleichen ----------
// Je Lager {id,p,V:Plaene,L:[{V,fertig,G,soll,gen,licht,f}],r:Ring}
function weg(b){for(const e of b.L)raeume(e);for(const e of b.F||[])e.weg();b.F=[];C.W.sperren=C.W.sperren.filter(q=>q.gross!==b.id);C.W.kahl('gross_'+b.id,[]);C.W.rode('gross_'+b.id,[]);delete B[b.id]}
function raeume(e){e.gen=null;if(e.f){C.S.P.sys=C.S.P.sys.filter(s=>s.st!==e.f);e.f=null}C.W.feuer=C.W.feuer.filter(q=>q!==e.licht);loesche(e.G);e.G=null;loesche(e.fM);e.fM=null;e.fIst=-1}
function loesche(G){if(!G)return;G.traverse(o=>{if(o.isMesh)o.geometry?.dispose()});G.removeFromParent()}
function richte(id,sofort=false){
 const{W,S}=C,v=v5(),s=GR.stufeVon(v,id),bau=GR.stand(v,id).bau,q=GR.naechste(v,id),steht=GR.viertel(v,id);
 let b=B[id];
 const p=id==='clan'?W.plaetze[0]:W.plaetze.find(q=>q.siedlung===id||q.spieler&&q.id===id),R=GR.ring(v,id).r;
 if(p){const alt=p.ring;p.ring=s?R:undefined;p.schutz=s?Math.max(16,R-6):undefined;if(alt!==p.ring&&id==='clan'&&S.Si)S.Si.wegeNeu=true}
 if(!s&&!bau){if(b)weg(b);if(id==='clan'){if(S.Si?.V?.length)S.Si.viertel([])}else heim(id);return}
 const o=ort(id);b??=B[id]={id,p:o,V:viertelListe(grund(id),o.tor,99),L:[],F:[],kk:''};
 const m=bau&&q?q.viertel:steht,f=bau?GR.anteil(v,id)*(m-steht)*4:0,zelte=nr=>nr<steht?4:Math.floor(f-(nr-steht)*4);
 const L=b.V.slice(0,m).filter(V=>zelte(V.nr)>=0);
 for(const e of[...b.L])if(!L.includes(e.V)){raeume(e);b.L.splice(b.L.indexOf(e),1)}
 for(const V of L){let e=b.L.find(e=>e.V===V);if(!e){const y=W.hoehe(o.x+V.x,o.z+V.z);e={V,x:o.x+V.x,z:o.z+V.z,y,G:null,soll:-1,ist:-1,gen:null,f:null,licht:{x:o.x+V.x,y:y+.65,z:o.z+V.z,k:.85,an:false,viertel:1}};(W.feuer??=[]).push(e.licht);b.L.push(e)}
  const n=V.nr<steht?4:Math.min(3,zelte(V.nr));if(n!==e.soll){e.soll=n;e.gen=null}}
 const nF=GR.felderZahl(v,id);if(b.fS!==s){b.fS=s;while(b.F.length)b.F.pop().weg()}while(b.F.length>nF)b.F.pop().weg();while(b.F.length<nF)b.F.push(new Feld(S,feldPlan(grund(id),o.tor,b.F.length,s),o));
 const kk=[s,nF,bau?q.s:0,L.map(V=>V.nr<steht?4:Math.min(3,zelte(V.nr)))].join('|');
 if(kk!==b.kk){b.kk=kk;
  const RR=bau&&q?(TAFEL[id]?GR.GROSS.clan:GR.GROSS.sonst).ring[q.s]:R,K=[];
  W.rode('gross_'+id,[[o.x,o.z,RR+2.8],...b.F.map(e=>[e.x,e.z,e.r+1.2])]);
  // Trampelboden: unter jedem Viertel und ein Pfad zur Mitte
  for(const V of L){K.push([o.x+V.x,o.z+V.z,5.2]);const l=hyp(V.x,V.z);for(let d=9;d<l-5;d+=3)K.push([o.x+V.x/l*d,o.z+V.z/l*d,.6])}
  for(const e of b.F){const g=e.p.gross;for(const a of g?[-3.2,0,3.2]:[-1.8,1.8])for(const q of g?[-5.2,-1.75,1.75,5.2]:[-3,0,3])K.push([...e.ort(a,q),g?1.7:1.5])}
  W.kahl('gross_'+id,K);
  W.sperren=(W.sperren||[]).filter(q=>q.gross!==id);
  for(const e of b.L){const ganz=e.soll>=4;for(const[i,c]of e.V.kreise.entries())if(ganz||i<=e.soll){const k=[o.x+c[0],o.z+c[1],c[2]];k.gross=id;W.sperren.push(k)}}
  for(const e of b.F)if(e.stab){const k=[...e.stab];k.gross=id;W.sperren.push(k)}
  b.ganz=b.V.slice(0,steht);b.mehr=mehr(b,R);
  if(id==='clan')S.Si?.viertel(b.ganz,b.mehr);else heim(id);
  if(an&&id==='clan'&&S.Si?.wege&&!S.Si.wegeNeu)S.Si.wege.baue();
  W.neu=true}
 if(sofort)for(const e of b.L)if(hyp(S.K.C.position.x-e.x,S.K.C.position.z-e.z)<SICHT||id==='clan')while(e.ist!==e.soll)baue(e,1e9)}
// Ziele draussen fuer Jaeger und Sammler, Posten am Ring; relativ zum Lager
function mehr(b,R){
 const{W}=C,o=b.p,M={},frei=(x,z)=>W.hw(x,z)>.5&&W.drin(x,z)&&W.normale(x,z).y>.8&&!W.sperren.some(q=>!q.pers&&hyp(q[0]-x,q[1]-z)<q[2]+.8);
 for(let i=0;i<DRAUSS;i++){let r=null;for(let k=0;k<30&&!r;k++){const a=o.tor+(i-(DRAUSS-1)/2)*15*GRAD+(k%5-2)*.05,d=R+42-Math.floor(k/5)*5,x=Math.sin(a)*d,z=Math.cos(a)*d;if(frei(o.x+x,o.z+z))r={x,z,yaw:a,tuer:[x,z]}}
  const a=o.tor,d=R+12;M['drauss'+i]=r||{x:Math.sin(a)*d,z:Math.cos(a)*d,yaw:a,tuer:[Math.sin(a)*d,Math.cos(a)*d]}}
 const t=turmOrt({...o,r:R,n:24});
 for(let i=0;i<POSTEN;i++){let r=null;for(let k=0;k<24&&!r;k++){const a=o.tor+(i+.5)*45*GRAD+(k%2?1:-1)*Math.ceil(k/2)*3.4*GRAD,d=R-1.7,x=Math.sin(a)*d,z=Math.cos(a)*d;
   if(b.V.every(V=>V.kreise.every(c=>hyp(c[0]-x,c[1]-z)>c[2]+.7))&&hyp(t.x-o.x-x,t.z-o.z-z)>2.6&&W.hw(o.x+x,o.z+z)>.3&&!W.sperren.some(q=>!q.pers&&!q.wall&&hyp(q[0]-o.x-x,q[1]-o.z-z)<q[2]+.6))r={x,z,yaw:a}}
  M['ring'+i]=r||{x:Math.sin(o.tor+.15)*(R-3),z:Math.cos(o.tor+.15)*(R-3),yaw:o.tor}}
 for(const e of b.F)Object.assign(M,e.p.orte);
 return M}
// die Siedlung kennt ihre Viertel ueber W.gross.von(id)
function heim(id){const H=nachbar(id)?C.fremdeLager?.(id):C.Sl?.L[id]?.heim;if(H)H.grenzen(von(id))}
const von=id=>{const b=B[id];return b?.ganz?.length?{V:b.ganz,mehr:b.mehr,ring:GR.ring(v5(),id).r,felder:GR.feldPlaetze(v5(),id),weite:weite(id),F:b.F}:null};
// so weit reichen die Felder von der Mitte aus: danach richtet sich das Raster der Wege
const weite=id=>Math.max(0,...(B[id]?.F||[]).map(e=>e.p.weite));
// ein Stueck weiterbauen, hoechstens ms Millisekunden
function baue(e,ms){
 if(e.ist===e.soll)return;const b=Object.values(B).find(b=>b.L.includes(e)),t0=performance.now();e.gen??=baueViertel(C.S,b.p,e.V,{fertig:e.soll,...nachbar(b.id)?{stil:b.id}:{}});
 do{const r=e.gen.next();if(r.done){loesche(e.G);e.G=r.value;e.ist=e.soll;e.gen=null;C.K.D.add(e.G);C.K.fernNeu=true;C.W.neu=true;return}}while(performance.now()-t0<ms)}

// ---------- Leute ----------
// Gruppen und Wohnungen nachziehen: wer neu ist, bekommt Arbeit und ein Viertel
function ordne(){
 const v=v5();neu=false;satz=null;GR.teileEin(v);
 GR.wohne(v,'clan',bewohner('clan'));for(const id in v.gross||{})if(id!=='clan'&&id!=='rest'&&eigen(id))GR.wohne(v,id,bewohner(id));
 if(an&&C.S.Si?.V?.length)C.S.Si.viertel(C.S.Si.V,B.clan?.mehr)}
function ziehtZu(){
 const v=v5(),D=C.D,St=C.St,n=GR.zuzug(v,'clan',GR.platz(v,'clan')-F.platz(v,'clan'),D.tage);if(!n||v.alarm)return 0;let eltern=null,da=0;
 for(let i=0;i<n;i++){const q=GR.neuling(v,i);if(q.kind&&!eltern)delete q.kind,q.alter=20+i;const d=St.neu('clan',{alter:q.alter,...q.kind?{eltern:[eltern]}:{amt:Math.floor(q.alter*7+i)%2?'sammeln':'kampf',kraft:+(.4+.35*Math.random()).toFixed(3),mut:+(.35+.4*Math.random()).toFixed(3)}});d.zu=25;d.kennenAlter=d.alter;if(!q.kind)eltern=d.id;else F.koerper?.(d);da++}
 neu=true;C.meldung(tx('zuzug',da),'gut');return da}

// ---------- Bauen ----------
function fertig(id){
 const s=GR.stufeVon(v5(),id);C.W.wall?.wachse(id);richte(id);neu=true;ordne();
 C.S.ton.spiel('erfolg',.8);C.D.ep(80+60*s);C.karte(tx('stufe')[s],tx('karte',name(id),GR.platz(v5(),id)),7500);if(id==='clan')C.merke?.('stufe',s);if(id==='clan'&&s===1)C.tipp('v9gruppen',tx('tippGruppen'),{});C.sichern()}
// Eine Ernte: beim Clan in den Vorrat, sonst in den Sack der Siedlung, den der Spieler dort abholt
function ernte(id,x){if(id==='clan'){C.D.lege(x.vorrat);if(x.kraut)C.D.gib('kraut',x.kraut)}else{const l=Ge()?.s.orte[id]?.lager;if(l)l.fleisch=(l.fleisch||0)+(x.i?4:2)}}
function arbeite(id,h){if(GR.arbeite(v5(),id,h))fertig(id);else richte(id)}
const helfer=id=>bewohner(id).filter(d=>istErwachsen(d)&&d.nieder==null).length;
const kampf=id=>{const v=v5();return v.kaempfe.some(k=>id==='clan'?k.art==='lager'&&k.b==='clan':k.gebiet===id)||id==='clan'&&!!v.alarm};
const imBau=id=>{const b=B[id];return b?.L.find(e=>e.V.nr>=GR.viertel(v5(),id)&&e.soll<4&&(!b.L.some(q=>q.V.nr>e.V.nr)))};

const API={
 von,richte,weite,weg(id){if(B[id])weg(B[id])},
 // Arbeitsplaetze je Feld fuer den Tagesplan
 felder:(id='clan')=>GR.feldPlaetze(v5(),id),
 // Pflanzflaeche fuer das Raster der Wege: um die Felder geht man herum, nicht quer durch
 meide(id,sp){for(const e of B[id]?.F||[])for(const q of[-1,1])for(let a=.95;a<e.p.A-.7;a+=.55)for(let b=-e.p.B+.9;b<=e.p.B-.9;b+=.55)sp(...e.ort(a*q,b),.42)},
 // vor S.Si.auf(): alles steht, bevor die Leute kommen (spiel.js)
 stelle(){for(const id in B)if(id!=='clan'&&!eigen(id)&&!nachbar(id))weg(B[id]);GR.teileEin(v5());GR.wohne(v5(),'clan',bewohner('clan'));richte('clan',true);const Si=C.S.Si;if(Si?.wegeNeu){Si.wegeNeu=false;if(Si.L.length)Si.wegeGross();else Si.wege=null}},
 // Bauplatz fuer den Tagesplan: rund um das Zelt, das gerade entsteht. nr 0–5, ab 3 am naechsten Zelt
 baustelle(nr,id='clan'){
  const e=imBau(id);if(!e||kampf(id))return null;const o=B[id].p,V=e.V,z=V.zelte[Math.min(3,e.soll+(nr>2?1:0))];if(nr>2&&e.soll>=3)return null;const n=nr%3;
  if(n===2){const a=V.aussen+PI,x=V.x+Math.sin(a)*2.6+Math.cos(a)*.8,k=V.z+Math.cos(a)*2.6-Math.sin(a)*.8;return{x:o.x+x,z:o.z+k,yaw:Math.atan2(V.x-x,V.z-k),k:`gr${V.nr}_${e.soll}_${nr}`,tat:'leg'}}
  const a=Math.atan2(V.x-z.mitte[0],V.z-z.mitte[1])+(n?1.25:-1.25),r=z.r+.62,x=z.mitte[0]+Math.sin(a)*r,k=z.mitte[1]+Math.cos(a)*r;
  return{x:o.x+x,z:o.z+k,yaw:a+PI,riegel:.80,k:`gr${V.nr}_${e.soll}_${nr}`,tat:n?'ramm':'binden'}},
 kraft:id=>GR.baukraft(v5(),id,helfer(id))*(C.S.segen?.('clan','bau')??1),
 // was noch nicht im Blatt steht: fuer Pruefungen
 get B(){return B},ordne,ziehtZu,arbeite,fertig};

const feldZeile=v=>{const L=GR.felder(v,'clan'),h=GR.feldWarten(v,'clan',C.St.kalt?.());return!L.length?'':`<p>${C.St.kalt?.()&&!GR.rar(v,'saat')?tx('felderKalt',L.length):L.some(f=>f.w>=1)?tx('felderReif',L.length):isFinite(h)?tx('felder',L.length,Math.max(1,Math.ceil(h))):tx('felder',L.length,'–')}</p>`};
export const grosslager={name:'grosslager',suchRang:61,
 bereit(ctx){C=ctx;C.W.gross=API},
 auf(){an=true;ertragT=0;satz=null;neu=true;for(const p of PLAETZE_)if(eigen(p.id)&&v5().gross?.[p.id])richte(p.id);for(const id in v5().gross||{})if(nachbar(id))richte(id);ordne()},
 // der Stand kam vom Gastgeber: das Lager ist gewachsen oder ein Viertel weitergebaut
 gleich(){if(!an)return;const s=B.clan?.fS;for(const id of['clan',...PLAETZE_.map(p=>p.id)])if(eigen(id)&&v5().gross?.[id])richte(id);for(const id in v5().gross||{})if(nachbar(id))richte(id);const n=GR.stufeVon(v5(),'clan');if(s!==undefined&&n>s){C.S.ton.spiel('erfolg',.8);C.karte(tx('stufe')[n],tx('karte',name('clan'),GR.platz(v5(),'clan')),7500)}},
 ab(){an=false;for(const id in B)if(id!=='clan')weg(B[id])},
 bild(){
  if(!C)return;const c=C.S.K.C.position,innen=drinnen(c);let zeit=2.5;const regen=C.S.Uhr.w[1]>.3;
  for(const id in B)if(B[id].F.length){const L=GR.felder(v5(),id);B[id].F.forEach((e,i)=>L[i]&&e.zeig(L[i],hyp(c.x-e.x,c.z-e.z),regen,!innen))}
  for(const id in B)for(const e of B[id].L){const d=hyp(c.x-e.x,c.z-e.z),da=d<SICHT&&!innen;
   if(da&&e.ist!==e.soll&&zeit>0){const t=performance.now();baue(e,zeit);zeit-=performance.now()-t}
   if(e.G)e.G.visible=da;/* weiter weg nur die Zelte (ferne.js) */const fe=!innen&&!(da&&e.G)&&d<LAGERWEIT();if(fe&&e.fIst!==e.soll&&zeit>0){zeit=0;loesche(e.fM);e.fIst=e.soll;e.fM=fernesViertel(C.K,baueViertel(C.S,B[id].p,e.V,{fertig:e.soll,grob:1,...nachbar(id)?{stil:id}:{}}))}if(e.fM)e.fM.visible=fe;const ganz=e.ist===4&&!innen,brennt=ganz&&d<FEUER;e.licht.an=ganz&&d<500;
   if(brennt&&!C.S.P.sys.some(s=>s.st===e.f))e.f=C.S.P.feuer(e.x,e.y+.10,e.z,.82);else if(!brennt&&e.f){C.S.P.sys=C.S.P.sys.filter(s=>s.st!==e.f);e.f=null}}},
 selten(){if(neu)ordne();const Si=C.S.Si;if(Si?.wegeNeu){Si.wegeNeu=false;Si.wegeGross?.()}for(const id in B)if(id!=='clan'&&!eigen(id)&&!nachbar(id))weg(B[id])},
 zeit(h,sprung){
  if(!an)return;const v=v5();if(!v.gross)return;const t=C.W.wall?.helle?C.W.wall.helle(h):h;
  for(const id in v.gross){if(id==='rest'||!v.gross[id]?.bau||!eigen(id)||kampf(id)||!t)continue;const k=API.kraft(id);if(k)arbeite(id,t*k)}
  const kalt=!!C.St.kalt?.();for(const id in v.gross){if(id==='rest'||!eigen(id)||kampf(id))continue;for(const x of GR.bestelle(v,id,h,t,kalt))ernte(id,x)}
  if(!GR.gibtGruppen(v))return;
  // Ertrag laeuft den ganzen Tag ein, damit der Vorrat nicht springt
  ertragT+=h;if(ertragT<.25&&!sprung)return;satz??=GR.ertrag(v,C.St.kalt?.());const o={};for(const k in satz)o[k]=satz[k]*ertragT/24;ertragT=0;
  const z=GR.einholen(v,o);if(z.vorrat)C.D.lege(z.vorrat);for(const k of['fell','knochen','kraut'])if(z[k])C.D.gib(k,z[k])},
 tag(){const v=v5();satz=null;if(GR.gibtGruppen(v))ziehtZu();neu=true},
 suche(p){
  if(!an||drinnen(p))return null;
  for(const id in B){if(!eigen(id)||kampf(id)||C.St.kalt?.()&&!GR.rar(v5(),'saat'))continue;for(const[i,e]of B[id].F.entries()){const x=p.x-e.x,z=p.z-e.z,a=x*e.p.c-z*e.p.s,b=x*e.p.s+z*e.p.c;if(Math.abs(a)>e.p.A+.5||Math.abs(b)>e.p.B+.5)continue;const f=GR.felder(v5(),id)[i],reif=f?.w>=1;if(!f)continue;
   return{art:'feld',rang:61,halten:1.1,text:tx(reif?'tunErnte':'tunFeld',Math.floor((reif?f.e:f.w)*100)),tu:()=>{const o=new T.Vector3(p.x,p.y+.2,p.z);C.S.ton.spiel(reif?'pfluecken'+(Math.random()*2|0):'graben',.7,o);C.S.Ga.blaettchen(o,f.a);if(reif)C.D.gib(f.a,1);const r=GR.hilfFeld(v5(),id,i);if(r){ernte(id,r);C.meldung(tx('eingebracht',Math.round(r.vorrat)),'gut')}}}}}
for(const id in B){if(!eigen(id)||kampf(id))continue;const e=imBau(id);if(!e||hyp(e.x-p.x,e.z-p.z)>7.6)continue;
   return{art:'grossbau',rang:61,halten:1.2,text:tx('tun',Math.round(GR.anteil(v5(),id)*100)),tu:()=>{C.S.ton.spiel('treffer_holz',.7,C.J.p,.85+Math.random()*.2);C.S.P.staub(p.x,p.y+.2,p.z,.5);arbeite(id,HILF)}}}return null},
 hoert:{tod(){neu=true},neu(){neu=true},erwachsen(){neu=true},geburt(){neu=true},bund(){neu=true},siedlung(){neu=true}},
 // ---------- Blatt ----------
 blatt:{lager(el){
  const v=v5(),D=C.D,L=['clan',...PLAETZE_.filter(p=>eigen(p.id)).map(p=>p.id)],zahl=x=>C.zahl?C.zahl(x,x<10&&x%1?1:0):Math.round(x);
  const eins=id=>{const s=GR.stufeVon(v,id),q=GR.naechste(v,id),g=GR.grund(v,id,k=>D.kann(k)),n=id==='clan'?F.mitglieder(v,'clan').length:bewohner(id).length,p=GR.platz(v,id),laeuft=GR.stand(v,id).bau,a=GR.anteil(v,id);
   const kosten=q?`<span class="preis">${Object.entries(q.k).map(([a,n])=>`<b class="${D.hab(a)>=n?'':'fehlt'}">${n}${Z[a]}</b>`).join('')}</span>`:'';
   const unten=!q?`<small class="gut">${tx('groesste')}</small>`:laeuft?`<span class="strich"><i style="transform:scaleX(${a.toFixed(3)})"></i></span><small>${tx('baut',tx('stufe')[q.s],Math.ceil((q.h-laeuft.h)/Math.max(.35,API.kraft(id))))}</small>`
    :`<button class="knopf" ${g?'disabled':`data-grossbau="${id}"`}>${tx('knopf',tx('stufe')[q.s],q.platz)}</button>${g==='rang'?`<small>${C.t('v5.blaetter.abRang',C.t('v5.rang.name.'+RAENGE[q.rang].id))}</small>`:kosten}`;
   return`<li class="gr-ort"><i>${Z[id==='clan'?'clan':'zelt']||''}</i><div><b>${name(id)}</b> <small>${tx('stufe')[s]}</small><p>${tx('leute',n,p)}</p><span class="gr-voll"><i style="transform:scaleX(${kl(n/p,0,1).toFixed(3)})"></i></span></div><div class="gr-bau">${unten}</div></li>`};
  let gr='';if(GR.gibtGruppen(v)){GR.teileEin(v);const e=GR.ertrag(v,C.St.kalt?.()),A=v.gruppen;
   gr=`<h3>${tx('gruppen')}</h3><p>${tx('bilanz',zahl(e.vorrat+GR.feldSatz(v,'clan',C.St.kalt?.())),zahl(D.jeTag),Math.floor(D.v.vorrat),GR.vorratMax(v))}</p>${feldZeile(v)}<ul class="gr-gruppen">${GR.GRUPPEN.map(g=>`<li><b>${tx('gruppe.'+g)}</b><span>${GR.gruppe(v,g).length}</span><button data-grosswahl="${g}|-1" aria-label="−" ${A[g]?'':'disabled'}>−</button><i>${'●'.repeat(A[g]||0)}${'○'.repeat(5-(A[g]||0))}</i><button data-grosswahl="${g}|1" aria-label="+" ${A[g]<5?'':'disabled'}>+</button><small>${tx('was.'+g)}</small></li>`).join('')}</ul>`}
  el.innerHTML=`${leiste('siedlungen')}<div class="gr-blatt"><p>${tx('text')}</p><ul class="gr-orte">${L.map(eins).join('')}</ul>${gr}</div>`;return tx('titel')}},
 klick(b){
  const w=b.dataset.grosswahl;if(w){const[g,n]=w.split('|');if(GR.stelle(v5(),g,+n)){satz=null;C.S.ton.spiel('schaben',.3);C.sichern()}C.zeige('lager');return true}
  const id=b.dataset.grossbau;if(!id)return false;const v=v5(),q=GR.naechste(v,id);if(!eigen(id)||GR.grund(v,id,k=>C.D.kann(k))||!C.D.zahle(q.k))return true;
  GR.beginne(v,id);richte(id);C.S.ton.spiel('schaben',.7);C.sichern();C.zeige('lager');return true},
 ziele(){const b=v5().gross?.clan?.bau;return b?[{text:tx('ziel',Math.round(GR.anteil(v5(),'clan')*100))}]:[]}};
