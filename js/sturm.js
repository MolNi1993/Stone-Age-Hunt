// Belagerung durch den Spieler: Sturmleiter, Rammbock, Schutzdach, Pechtoepfe, Seil, Untergraben und das Tor von innen.
// Rechnung: wall.js. Ringe, Leitern und Stoesse gegen das Tor: befestigung.js (WALL, ICH). Formen: wallform.js geraet().
//
// Stand: v5.sturm={leiter,ramme,dach,pech,seil}, gebaut im Blatt „befestigung“. Steht ein feindlicher Ring in der Naehe, liegen Leiter, Rammbock und
// Dach neben uns bereit (Behaelter MEIN); sie zaehlen weiter zum Vorrat und sind wieder verstaut, wenn wir weit genug weg sind.
// Beginnt ein Kampf um das Lager, uebernimmt dessen Belagerung das Geraet: So greifen auch unsere Leute danach.
// Gaeste im gemeinsamen Spiel sehen nur Abbilder: Sie lehnen eine Leiter ueber eine Meldung an den Gastgeber an.
import {T} from './kern.js';import {drinnen} from './modus.js';import {darf,RAENGE,RECHTE} from './rang.js';import {Z} from './zeichen.js';
import * as R from './wall.js';import {WALL,ICH} from './befestigung.js';import {geraet,LEITER,HOCH,MAUER} from './wallform.js';
const kl=T.MathUtils.clamp,hyp=Math.hypot,PI=Math.PI,zf=(a,b)=>a+Math.random()*(b-a),_v=new T.Vector3,_a=new T.Vector3,_b=new T.Vector3,_m=new T.Vector3;
// k: was es kostet, max: so viele gibt es hoechstens, je: Stueck auf einmal, weit: nur im Weiten Land (Reittiere)
export const GERAET={leiter:{k:{knochen:2,fell:2},max:2},ramme:{k:{knochen:4,fell:3,fleisch:2},max:1},dach:{k:{fell:5,knochen:2},max:1},pech:{k:{harz:2,fell:1},max:6,je:3},seil:{k:{fell:3},max:1,weit:1}};
const LIEGT=['leiter','ramme','dach'];
// Tempo mit Last; ab dieser Naehe wird abgelegt, ab dieser Ferne verstaut; Wurfweite; Zug am Seil je Sekunde
const TEMPO={leiter:.72,ramme:.46,dach:.60},NAH=60,FERN=130,WURF=21,ZUG={pferd:1/4.5,rentier:1/14,mammut:1/1.4},HALT={h:'schultern'};
let C=null,an=false,MEIN=null,SEIL=null,TOEPFE=[],FEUER=[],stuermt=0,topfT=0,gelegt='';
const tx=(k,...a)=>C.t('v13.sturm.'+k,...a),st=()=>C.v5().sturm??={};
// l.gast: 1 fuer einen Mitspieler im eigenen Clan (gemeinsamer Vorrat), sonst sein Clan (Clan gegen Clan, eigener Vorrat)
const fremdVon=H=>H.partei&&H.partei!=='clan'?H.partei:0;
const liegtDa=a=>C?alle().filter(l=>(l.mein||l.gast===1)&&l.art===a).length:0;
const alle=()=>WALL.ZEUG().flatMap(z=>z.L);
export const vorrat=a=>Math.max(0,(st()[a]||0)-liegtDa(a));
const gast=()=>!!C.S.gast;
// Winkel zwischen Blick und Richtung zur Wandmitte
const vorn=(a)=>Math.cos(C.J.yaw+PI-a);

// Der naechste feindliche Ring, der rundum steht: {s,d} mit d Abstand zur Linie, innen negativ
function ziel(p,r){let b=null,d=r;for(const s of WALL.O()){if(!s.w.z.length||WALL.eigen(s.id)||!WALL.feindlich(s))continue;const e=R.abstand(s.p,p.x,p.z)-s.p.r;if(Math.abs(e)<d){d=Math.abs(e);b={s,d:e}}}return b}

// ---------- Geraet ablegen und verstauen ----------
function behaelter(){if(MEIN&&WALL.ZEUG().includes(MEIN))return MEIN;return MEIN=WALL.behaelter({aus:false,abzug:false,sammeln:0,ort:{x:0,z:0},get L(){return[...C.Kr?.L.values()||[]].filter(unser)}})}
function neu(art,x,z,yaw,q={}){const l={nr:WALL.nr(),art,zu:'liegt',x,z,yaw,wer:[],q:0,n:0,auf:null,m:null,...q};behaelter().L.push(l);WALL.stelle(l);return l}
function ablegen(L,p,s){
 const a=R.richtung(s.p,p.x,p.z),W=C.W;let i=0,n=0;
 for(const[art,q]of L){const b=[-1.5,1.5,3.6,-3.6,5.6][i++%5],x=p.x+Math.sin(a)*2.6+Math.cos(a)*b,z=p.z+Math.cos(a)*2.6-Math.sin(a)*b;if(W.hw(x,z)<.1)continue;neu(art,x,z,a+PI,q);n++}
 return n}
function verstaue(l){for(const z of WALL.ZEUG())if(z.L.includes(l)){if(ICH.last===l)lass();for(const o of l.wer)if(o.last===l){o.last=null;o.anLast=false}WALL.weg(l);z.L=z.L.filter(q=>q!==l)}}
// Ist ein Kampf vorbei, kommt unser Geraet aus dessen Belagerung zurueck; beginnt einer, wandert es hinein
function wechsle(){
 for(const z of WALL.ZEUG()){if(z===MEIN||z.bild)continue;
  if(z.G.aus){const L=z.L.filter(l=>l.mein);if(L.length){for(const l of L){for(const o of l.wer)if(o!==ICH){o.last=null;o.anLast=false}l.wer=l.wer.filter(o=>o===ICH);l.weg=0;l.neu=0}z.L=z.L.filter(l=>!l.mein);behaelter().L.push(...L)}}
  else if(MEIN?.L.length&&z.G.ich==='a'){const L=MEIN.L.filter(l=>l.zu!=='steht'||l.s?.basis===z.basis);z.L.push(...L);MEIN.L=MEIN.L.filter(l=>!L.includes(l))}}}

// ---------- Tragen ----------
function lass(){const l=ICH.last;ICH.last=null;ICH.anLast=false;ICH.K.art='';if(l){l.wer=l.wer.filter(o=>o!==ICH);if(l.zu==='getragen'||l.wer.length){for(const o of l.wer){o.last=null;o.anLast=false}l.wer=[];l.zu='liegt'}WALL.stelle(l)}C.J.traegt=null}
function nimm(l){
 const J=C.J;if(ICH.last)lass();for(const o of l.wer)if(o!==ICH){o.last=null;o.anLast=false}l.wer=[ICH];ICH.last=l;l.weg=0;l.neu=0;J.ziel=0;J.zug=J.wurf=0;C.S.ton.spiel('schaben',.4,J.p,.9);
 if(l.art==='ramme'){ICH.anLast=true;ICH.K.beginne('tragen');if(!helferDa(l)){lass();C.meldung(tx('zuZweit'));return}}
 else l.zu='getragen';
 J.traegt={h:l.art==='leiter'?'schultern':l.art==='dach'?'dach':'tragen',z:0,ab:lass}}
// Ist jemand da, der hinten anfasst?
const unser=o=>o.h&&!o.h.tot&&!o.h.unten&&(o.d?.stamm==='clan'||o.h.partei==='clan');
const helferDa=l=>[...C.Kr?.L.values()||[]].some(o=>unser(o)&&(o.zu==='folgt'||o.dabei&&o.s===o.G?.ich)&&hyp(o.p.x-l.x,o.p.z-l.z)<45);
function trageSchritt(dt){
 const l=ICH.last,J=C.J;if(!l){if(J.traegt&&!J.traegt.boot)J.traegt=null;return}
 if(J.leben<=0||J.schw||J.reitet||drinnen(J.p)||!l.wer.includes(ICH)||l.art!=='ramme'&&l.zu!=='getragen'){lass();return}
 J.zaeh=(J.zaeh??1)*(l.art==='ramme'&&l.zu==='liegt'?.9:TEMPO[l.art]);
 if(l.art!=='ramme')return;const K=ICH.K;K.zeit+=dt;
 // wer den Stamm festhaelt und wartet, darf ein paar Schritte gehen, sonst liegt er wieder
 if(l.zu==='liegt'){if(hyp(l.x-J.p.x,l.z-J.p.z)>3.2)lass();return}
 if(K.art==='ramme'){
  J.zaeh=.04;J.traegt.h='ramme';J.traegt.z=Math.min(2.1,K.zeit);
  if(K.zeit>=1.12&&!K.traf){K.traf=1;const z=amTor(l);if(z){WALL.stoss({s:z});J.schuettel=Math.max(J.schuettel||0,.5);WALL.laut(z)}}
  if(K.zeit>=2.1){K.beginne('tragen');J.traegt.h='tragen';J.traegt.z=0}}}
// Steht unser Rammbock richtig vor einem geschlossenen Tor? Liefert den Ring
function amTor(l){const z=ziel(C.J.p,5);if(!z||z.d<0)return null;const{s}=z,[x,y]=R.punkt(s.p,s.p.tor,s.p.r+1.3);return R.torZu(s.w,s.offen)&&hyp(C.J.p.x-x,C.J.p.z-y)<1.45&&vorn(s.p.tor+PI)>.7?s:null}
function stosse(l){const o=l.wer.find(o=>o!==ICH);if(ICH.K.art==='ramme'||!o)return;ICH.K.beginne('ramme');ICH.K.traf=0;if(o.K.art==='tragen'||!o.K.art||o.K.art==='bereit')o.K.beginne('ramme');C.J.kraft=Math.max(0,C.J.kraft-7);C.S.ton.spiel('muehe_'+(C.v5().leute.du?.w||'m'),.5,C.J.p)}
// Was der Hintere tut, solange nicht gekaempft wird (trupp.js)
function brief(o){const l=o.last;if(l?.wer[0]!==ICH)return null;let b=null,d=1e9;for(const s of WALL.O()){const e=hyp(s.p.x-l.x,s.p.z-l.z);if(e<d&&!WALL.eigen(s.id)){d=e;b=s}}return b?{s:b,i:0,art:'ramme',L:l,o,vorn:true,yaw:b.p.tor+PI,wx:0,wz:0}:null}

// ---------- Leiter ----------
function lehnePlatz(s,p){
 const a=R.richtung(s.p,p.x,p.z),i=R.abschnitt(s.p,p.x,p.z);if(!i&&Math.abs(Math.sin(a-s.p.tor))*s.p.r<R.TOR+.7||!R.steht(s.w,i))return null;
 return alle().some(l=>l.zu==='steht'&&l.s===s&&Math.abs(Math.atan2(Math.sin(l.a-a),Math.cos(l.a-a)))*s.p.r<.9)?null:{s,a,i}}
function lehne(l,o){Object.assign(l,{zu:'steht',s:o.s,a:o.a,i:o.i,q:0,t:0,auf:null,wer:[]});if(ICH.last===l){ICH.last=null;ICH.anLast=false;C.J.traegt=null}o.s.druck=o.i;const[x,z]=R.punkt(o.s.p,o.a,o.s.p.r);C.S.ton.spiel('treffer_holz',.55,_v.set(x,C.W.boden(x,z)+2,z),.6);WALL.stelle(l)}

// ---------- Pechtopf ----------
function wirfTopf(s){
 const J=C.J,o=J.auge(new T.Vector3),d=J.zielr?.(o)||J.richtung(),h=hyp(d.x,d.z)||1e-6;st().pech--;topfT=1.5;J.nach=1;J.krach=.3;
 // Wohin: die Wand in Blickrichtung, sonst der Boden davor
 const e=_b.copy(o).addScaledVector(d,WURF/h),q=R.quer(s.p,s.w,o.x,o.z,e.x,e.z,s.offen);let x,y,z;
 if(q){x=q.x;z=q.z;const b=C.W.boden(x,z);y=kl(o.y+d.y/h*hyp(x-o.x,z-o.z),b+.4,b+(q.i&&s.w.m[q.i]?MAUER:HOCH)-.35)}
 else{const w=kl(d.y<-.05?(o.y-C.W.hoehe(o.x,o.z))/-d.y*h:WURF*.7,3,WURF*.8);x=o.x+d.x/h*w;z=o.z+d.z/h*w;y=C.W.hoehe(x,z)}
 const w=hyp(x-o.x,z-o.z),t=.34+w*.055,m=geraet(C.S,'topf'),p=new T.Vector3(o.x+Math.cos(J.yaw)*.25,o.y-.1,o.z-Math.sin(J.yaw)*.25);
 TOEPFE.push({m,p,v:new T.Vector3((x-p.x)/t,(y-p.y)/t+4.9*t,(z-p.z)/t),t,s,f:C.S.P.feuer(p.x,p.y,p.z,.10)});m.position.copy(p);m.updateMatrix();C.S.ton.spiel('schwung',.7)}
function platzt(k){
 const{S,W}=C,{p,s}=k,d=R.abstand(s.p,p.x,p.z)-s.p.r,i=R.abschnitt(s.p,p.x,p.z);k.f.an=0;k.m.removeFromParent();k.m.geometry.dispose();S.ton.spiel('treffer_stein',.6,p,1.3);S.ton.spiel('feuer',.9,p);S.P.spaene(p,8);
 const an_=Math.abs(d)<.9&&R.zuende(s.w,i,true);if(an_)WALL.schau(s);else if(Math.abs(d)<.9&&i&&s.w.m[i])C.meldung(tx('stein'));
 // was daneben geht, brennt ein paar Sekunden am Boden
 const f=S.P.feuer(p.x,an_?p.y-.2:W.hoehe(p.x,p.z)+.15,p.z,.5);FEUER.push({f,t:an_?2:5});WALL.laut(s)}
function toepfe(dt){
 topfT-=dt;
 for(const k of[...TOEPFE]){k.t-=dt;k.v.y-=9.8*dt;k.p.addScaledVector(k.v,dt);k.m.position.copy(k.p);k.m.rotation.x+=dt*5;k.m.updateMatrix();k.f.x=k.p.x;k.f.y=k.p.y+.12;k.f.z=k.p.z;if(k.t<=0||k.p.y<C.W.hoehe(k.p.x,k.p.z)){TOEPFE.splice(TOEPFE.indexOf(k),1);platzt(k)}}
 for(const q of[...FEUER])if((q.t-=dt)<0){q.f.an=0;FEUER.splice(FEUER.indexOf(q),1)}else if(q.t<1)q.f.k=.15+.35*q.t}

// ---------- Seil ----------
const sattel=(h,o)=>o.set(h.p.x-Math.sin(h.yaw)*.75*h.gr,h.p.y+(J_y(h)),h.p.z-Math.cos(h.yaw)*.75*h.gr),J_y=h=>C.J.reitet?.h===h?C.J.p.y-h.p.y+.92:1.3*h.gr;
function legAn(s,i,a){const h=C.J.reitet.h;SEIL={s,i,a,h,t:0,n:0,g:[geraet(C.S,'seil'),geraet(C.S,'seil')]};C.S.ton.spiel('spannen',.7,C.J.p,.7);C.meldung(tx('seil'))}
function seilAb(){if(!SEIL)return;for(const m of SEIL.g){m.removeFromParent();m.geometry.dispose()}SEIL=null}
function strecke(m,a,b){const d=a.distanceTo(b);m.position.copy(a);m.scale.set(1,1,d);m.lookAt(b);m.updateMatrix()}
function seilSchritt(dt){
 const k=SEIL;if(!k)return;const{s,i,h}=k,{S,J}=C;
 if(J.reitet?.h!==h||J.leben<=0||!R.steht(s.w,i)){seilAb();return}
 const[x,z]=R.punkt(s.p,k.a,s.p.r+.14);_a.set(x,C.W.boden(x,z)+1.72,z);sattel(h,_b);let d=_a.distanceTo(_b);const lang=7.4;
 if(d>22){seilAb();return}
 const straff=d>lang-.25,zieht=straff&&(h.v>.25||J.taste.v||J.taste.l||J.taste.r);
 if(d>lang){/* weiter geht es nicht: Das Tier stemmt sich ins Seil */const e=(d-lang)/d;h.p.x+=(_a.x-_b.x)*e;h.p.z+=(_a.z-_b.z)*e;h.p.y=C.W.hoehe(h.p.x,h.p.z);h.v*=Math.exp(-dt*9);sattel(h,_b)}
 if(zieht){
  const stein=!!s.w.m[i];k.t+=dt*(ZUG[h.art]||ZUG.pferd)*(s.w.e[i]?.65:1);J.schuettel=Math.max(J.schuettel||0,.12);
  if((k.n-=dt)<0){k.n=.7;S.ton.spiel('knacks',.5+.4*k.t,_a,zf(.6,.8));S.P.staub(_a.x,_a.y-1.5,_a.z,.7);if(k.t>.35)WALL.laut(s)}
  if(stein&&k.t>.5){C.meldung(tx('seilStein'));S.ton.spiel('sehne',.8,_a,.6);seilAb();return}
  if(k.t>=1){s.w.z[i]=0;delete s.w.br[i];seilAb();WALL.bricht(s,i);WALL.laut(s);return}}
 else k.t=Math.max(0,k.t-dt*.12);
 _m.copy(_a).lerp(_b,.5);_m.y-=straff?.04+.03*Math.sin(S.zeit*31):Math.min(1.2,Math.sqrt(Math.max(0,lang-d))*.5);_m.y=Math.max(_m.y,C.W.hoehe(_m.x,_m.z)+.05);strecke(k.g[0],_a,_m);strecke(k.g[1],_m,_b)}
// Im Sattel gibt es nur das Seil (lagerleben.js)
function imSattel(){
 const J=C?.J,h=J?.reitet?.h;if(!an||!h||J.reitet.boot||drinnen(J.p))return null;
 if(SEIL)return SEIL.h===h&&h.v<1?{art:'seilab',text:tx('tun.seilAb'),tu:seilAb}:null;
 if(!vorrat('seil')||h.v>2.5)return null;const z=ziel(h.p,5.2);if(!z||z.d<0)return null;const i=R.abschnitt(z.s.p,h.p.x,h.p.z);if(!i||!R.steht(z.s.w,i))return null;
 return{art:'seil',halten:.7,text:tx('tun.seil'),tu:()=>legAn(z.s,i,R.richtung(z.s.p,h.p.x,h.p.z))}}

// ---------- Untergraben und das Tor von innen ----------
function grabe(s,i,p){
 const{S,J,W}=C;S.ton.spiel('schaben',.26,J.p,zf(.7,.9));S.P.staub(p.x-Math.sin(R.richtung(s.p,p.x,p.z))*.5,W.hoehe(p.x,p.z)+.05,p.z-Math.cos(R.richtung(s.p,p.x,p.z))*.5,.8,[.24,.17,.11]);J.krach=Math.max(J.krach||0,.08);
 if(R.untergrabe(s.w,i,1)){WALL.bricht(s,i);C.meldung(tx('eingesackt'),'gut')}}
function oeffne(s){
 const{S,J,Kr}=C;s.w.auf=1;s.hand=0;S.ton.spiel('schaben',.5,J.p,.6);const z=Kr?.schar?.z;
 if(z&&z.ziel===s.basis&&!z.gekaempft&&z.zu==='spieler'){stuermt=1.1;if(S.nacht)z.leise=1;C.meldung(tx('stuermt'),'gut')}else C.meldung(tx('offen'),'gut')}

// ---------- Blatt ----------
const S_=d=>`<svg class="bild" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ZEICHEN={
 leiter:S_('<path d="M6 22 9 2M15 22 18 2M6.600 18h9M7.200 14h9M7.800 10h9M8.400 6h9"/>'),
 ramme:S_('<path d="M2 10h15l5 2.500-5 2.500H2zM6 10V6l2-2 2 2v4M13 10V6l2-2 2 2v4M5 15l-1 6M12 15l-1 6"/>'),
 dach:S_('<path d="M1 10 12 4l11 6zM4 10v11M20 10v11M8 10v3M12 10v4M16 10v3"/>'),
 pech:S_('<path d="M6 12h12l-1.500 9h-9zM7 12c0-3 2-3 2-5 1.500 1 1.500 2 1.500 2 1.500-2 .5-5 2.500-7 0 3 4 5 4 10"/>'),
 seil:S_('<path d="M2 21V4M6 21V4M2 9h4M6 9c5 5 9-3 12 2M18 11c-2.500 0-2.500 5 0 5s2.500-5 0-5zM2 13h4"/>')};
function kacheln(){
 const v=C.v5(),d=C.D,ok=darf(v,'wall'),L=Object.keys(GERAET).filter(a=>!GERAET[a].weit||C.W.weit);
 return`<section><h3>${tx('titel')}</h3><p>${tx('text')}</p><div class="wa-reihe">${L.map(a=>{const g=GERAET[a],n=st()[a]||0,voll=n+(g.je||1)>g.max,kann=d.kann(g.k);
  const unten=(n?`<small class="gut">${tx('bereit',n)}</small>`:'')+(voll?'':!ok?`<small>${C.t('v5.blaetter.abRang',C.t('v5.rang.name.'+RAENGE[RECHTE.wall].id))}</small>`:`<span class="preis">${Object.entries(g.k).map(([w,m])=>`<b class="${d.hab(w)>=m?'':'fehlt'}">${m}${Z[w]}</b>`).join('')}</span>`);
  return`<button class="wa-teil ${n?'steht':''}" ${!voll&&ok&&kann?`data-sturm="${a}"`:'disabled'}><i>${ZEICHEN[a]}</i><strong>${tx('teil.'+a)}</strong><p>${tx('was.'+a)}</p>${unten}</button>`}).join('')}</div></section>`}

export const sturm={name:'sturm',suchRang:64,
 get mein(){return MEIN},get seil(){return SEIL},nimm,lass,ziel,vorrat,
 bereit(ctx){C=ctx;C.W.sturm={kacheln,imSattel,brief,
  // Ein Gast lehnt eine Leiter an oder legt sein Geraet ab. Beim Gastgeber geprueft, denn die Meldung kommt von aussen
  lehneVon(o,H){if(!H||![o.x,o.z].every(Number.isFinite)||hyp(H.p.x-o.x,H.p.z-o.z)>6)return;const s=WALL.bei(o.x,o.z,5),q=s&&lehnePlatz(s,o);if(!q||R.abstand(s.p,o.x,o.z)<s.p.r||alle().length>14)return;/* mehr als im Vorrat ist nie draussen: zuerst eine, die schon hier liegt */const f=fremdVon(H),L=alle().filter(l=>l.art==='leiter'&&(f?l.gast===f:l.mein||l.gast===1)&&!l.weg),da=L.find(l=>l.zu==='liegt'&&!l.wer.length&&hyp(l.x-o.x,l.z-o.z)<45);if(!da&&L.length>=(f?Math.min(GERAET.leiter.max,o.n|0):st().leiter||0))return;lehne(da||neu('leiter',o.x,o.z,q.a,{gast:f||1}),q)},
  legeVon(o,H){if(!H||!o.L||alle().some(l=>l.gast===(fremdVon(H)||1)&&l.zu!=='steht'))return;const f=fremdVon(H),s=WALL.bei(H.p.x,H.p.z,NAH+15);if(s)ablegen(LIEGT.filter(a=>o.L[a]&&a!=='leiter'&&(f||vorrat(a)>0)).map(a=>[a,{gast:f||1}]),H.p,s)},
  // Clan gegen Clan: Beim Gastgeber ist eine Leiter von uns zerbrochen
  leiterWeg(){const v=st();v.leiter=Math.max(0,(v.leiter||0)-1);C.sichern()}}},
 auf(){an=true;MEIN=null;gelegt=''},
 erwacht(){if(ICH.last)lass();seilAb()},
 ab(){an=false;this.leere()},
 leere(){if(ICH.last){ICH.last=null;ICH.K.art=''}if(C.J)C.J.traegt=null;seilAb();for(const k of TOEPFE){k.f.an=0;k.m.removeFromParent();k.m.geometry.dispose()}for(const q of FEUER)q.f.an=0;TOEPFE=[];FEUER=[];MEIN=null;stuermt=0;gelegt=''},
 schritt(dt){
  if(!an)return;const J=C.J;
  if(MEIN?.L.length)MEIN.schritt(dt);
  if(WALL.ZEUG().length>(MEIN?1:0))wechsle();
  trageSchritt(dt);toepfe(dt);seilSchritt(dt);
  if(stuermt>0&&(stuermt-=dt)<=0){stuermt=0;const s=C.Kr?.schar;if(s&&!s.z.gekaempft){s.entdeckt=true;C.Kr.greifAn()}}
  J.traegt&&(J.traegt.ab=lass)},
 selten(){
  if(!an)return;const J=C.J,v=st();
  // zerbrochene Leitern fehlen im Vorrat
  for(const l of alle())if((l.mein||l.gast)&&l.art==='leiter'&&l.weg&&l.n>2&&!l.hin){l.hin=1;if(l.gast&&l.gast!==1)C.S.gaeste?.find(H=>H.partei===l.gast)?.sag({k:'leiterweg'});else v.leiter=Math.max(0,(v.leiter||0)-1);l.mein=l.gast=0}
  if(MEIN)for(const l of[...MEIN.L])if(hyp(l.x-J.p.x,l.z-J.p.z)>FERN&&!(l.gast&&C.S.gaeste?.some(H=>hyp(H.p.x-l.x,H.p.z-l.z)<FERN)))verstaue(l);
  if(drinnen(J.p)||J.leben<=0||J.schw||J.reitet?.boot)return;
  const z=ziel(J.p,NAH);
  if(!z){if(gelegt&&!ziel(J.p,FERN))gelegt='';if(!Object.values(v).some(n=>n>0)&&ziel(J.p,150))C.tipp('sturm13',tx('tipp'),{gilt:()=>!!ziel(J.p,170)});return}
  if(z.d<13)return;const L=LIEGT.filter(a=>vorrat(a)>0);if(!L.length)return;
  if(gast()){if(gelegt===z.s.id)return;gelegt=z.s.id;const q=L.filter(a=>a!=='leiter');if(q.length)C.S.mitKampf?.sturm({k:'klege',L:Object.fromEntries(q.map(a=>[a,1]))});return}
  if(ablegen(L.flatMap(a=>Array.from({length:vorrat(a)},()=>[a,{mein:1}])),J.p,z.s))C.meldung(tx('gelegt'),'gut')},
 suche(p){
  const J=C.J;if(!an||drinnen(p)||J.turm||J.steigt||J.schw)return null;
  const l=ICH.last,z=ziel(p,22),s=z?.s,d=z?.d??99;
  if(l){
   const ab={art:'sturmab',rang:6,text:tx('tun.ab'),tu:lass};
   if(l.art==='leiter'){const q=s&&d>.4&&d<3.6&&vorn(R.richtung(s.p,p.x,p.z)+PI)>.3&&lehnePlatz(s,p);return q?{art:'lehne',rang:6,text:tx('tun.lehne'),tu:()=>lehne(l,q)}:ab}
   if(l.art==='ramme'){if(l.zu==='liegt')return{...ab,text:tx('tun.warte')};if(ICH.K.art==='ramme')return null;const o=l.wer.find(o=>o!==ICH);return amTor(l)&&o?.anLast?{art:'rammstoss',rang:6,text:tx('tun.stoss'),tu:()=>stosse(l)}:ab}
   return{...ab,text:tx('tun.abstellen')}}
  // eine Leiter steht: hinauf
  for(const q of alle())if(q.zu==='steht'&&q.s&&q.q>=1&&!q.auf&&!WALL.eigen(q.s.id)){const[x,y]=R.punkt(q.s.p,q.a,q.s.p.r+LEITER.fuss);if(hyp(x-p.x,y-p.z)<1.5&&R.abstand(q.s.p,p.x,p.z)>q.s.p.r&&R.steht(q.s.w,q.i))return{art:'leiterauf',rang:6,text:tx('tun.hoch'),tu:()=>WALL.hinauf(q)}}
  if(!gast())for(const q of alle())if(q.zu==='liegt'&&q.mein&&!q.wer.length&&hyp(q.x-p.x,q.z-p.z)<(q.art==='dach'?1.3:1.9))return{art:'sturmnimm',rang:19,text:tx('tun.nimm.'+q.art),tu:()=>nimm(q)};
  if(!s)return null;const{w}=s,i=R.abschnitt(s.p,p.x,p.z);
  // drinnen am geschlossenen Tor
  if(d<0){const[x,y]=R.punkt(s.p,s.p.tor,s.p.r-1);return d>-3&&hyp(x-p.x,y-p.z)<2.3&&R.torZu(w,s.offen)&&WALL.sperrt(s)?{art:'torauf',rang:6,halten:w.hat.riegel?2.6:1.1,text:tx('tun.tor'),tu:()=>oeffne(s)}:null}
  if(gast()&&(st().leiter||0)>alle().filter(l=>l.art==='leiter'&&l.zu!=='liegt').length&&d>.4&&d<3.2&&J.hock<.5){const q=lehnePlatz(s,p);if(q)return{art:'lehne',rang:9,text:tx('tun.lehne'),tu:()=>C.S.mitKampf?.sturm({k:'klehne',x:+p.x.toFixed(2),z:+p.z.toFixed(2),n:st().leiter})}}
  if(d<1.7&&J.hock>.5&&i&&R.steht(w,i)&&vorn(R.richtung(s.p,p.x,p.z)+PI)>.2)return{art:'grabe',rang:9,halten:1.05,text:tx('tun.grabe',Math.round((w.u?.[i]||0)*100)),tu:()=>grabe(s,i,p)};
  if(d>4&&d<WURF-1&&topfT<=0&&vorrat('pech')&&vorn(R.richtung(s.p,p.x,p.z)+PI)>.5)return{art:'pech',rang:76,text:tx('tun.pech',vorrat('pech')),tu:()=>wirfTopf(s)};
  return null},
 klick(b){const a=b.dataset.sturm,g=GERAET[a];if(!g)return false;const v=st();if(!darf(C.v5(),'wall')||(v[a]||0)+(g.je||1)>g.max||!C.D.zahle(g.k))return true;
  v[a]=(v[a]||0)+(g.je||1);C.S.ton.spiel(a==='pech'?'feuer':'treffer_holz',.6);C.sichern();C.zeige('befestigung');return true}};
