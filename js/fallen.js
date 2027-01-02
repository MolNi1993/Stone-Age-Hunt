// Fallen: aussuchen, bauen, fangen, nachsehen. Die Modelle stehen in fallenform.js.
//
// Ob sich etwas faengt, entscheidet immer dieselbe Rechnung (gluck), in Schritten von einer Viertelstunde. Ist der Spieler weit weg
// oder schlaeft er, gilt der Fang sofort. Ist er in der Naehe und wach, wird daraus ein Auftritt: ein echtes Tier laeuft hinein.
// Darum bringen beide Wege im Mittel dasselbe.
//
// Fuer andere Teile:
//  fallen.nahe(x,z)   naechste Falle {x,z,r,d,art,zu} oder null; r: so weit von der Mitte bleibt man weg
//  fallen.tritt(h)    Kaempfer h (Huelle aus S.kaempfer) auf eine Falle pruefen und die Wirkung ausfuehren: {art,wirkung,x,z} oder null.
//                     wirkung: 'nieder' hingefallen, 'lahm' verletzt und langsam, 'raus' liegt in der Grube und kaempft nicht mehr.
//                     Eigene Leute, Kinder und Begleiter loesen nie aus. Wird jedes Bild auch von selbst geprueft; tritt() liefert dann das Ergebnis nach.
//  V5.ruf('falle',{h,art,wirkung,x,z}) dasselbe als Ereignis
import {T,U} from './kern.js';
import {fluss} from './welt.js';
import {V5} from './anschluss.js';
import {MODELL,GRUBE,SCHLINGE,PLATTE,Haende,Ring,Reste,Koeder} from './fallenform.js';
import {gerippe,gerippeNach} from './gerippe.js';
import {Sturz} from './sturz.js';
import {WERTE} from './arten.js';
import {darf,ansehen,WILD} from './rang.js';
import {wuerfel,geschont} from './personen.js';
import {ORTE} from './staemme.js';
import {Z} from './zeichen.js';

const V=T.Vector3,kl=T.MathUtils.clamp,ss=T.MathUtils.smoothstep,zf=(a,b)=>a+Math.random()*(b-a);
const dw=(a,b)=>{const d=(b-a)%(Math.PI*2);return d>Math.PI?d-Math.PI*2:d<-Math.PI?d+Math.PI*2:d};
const $=s=>document.querySelector(s);

export const HOECHST=6;
// kosten aus dem Beutel (Holz und Reisig liegen herum), dauer: Sekunden [E], neu: Sekunden zum Neuspannen, weit: so weit vor dem Spieler,
// r: Platzbedarf, je: Faenge am Tag am besten Platz, griff: Reichweite von [E]
export const BAU={
 schlinge:{zeichen:'schlinge',kosten:{knochen:1},dauer:4,neu:2,weit:2.3,r:.6,meide:1.3,je:.50,griff:2.7,kahl:-.1},
 schlag:{zeichen:'schlagfalle',kosten:{stein:1},dauer:7,neu:3,weit:2.4,r:.8,meide:1.5,je:.40,griff:2.8,kahl:-.1},
 grube:{zeichen:'grube',kosten:{knochen:2},dauer:20,neu:7,weit:3.5,r:1.8,meide:3.6,je:.16,griff:3.9,kahl:.4}};
const ARTEN_=Object.keys(BAU);
export const GROSS=['rentier','hirsch','pferd'];
const KOEDER={schlinge:['wurzel','beere','korn'],schlag:['fleisch','wurzel','beere','korn']};
// Fang verdirbt nicht, aber er lockt: Dieb je Stunde, erst wenig, nach zehn Stunden viel
export const DIEB={klein:[.02,.14],gross:[.012,.09],ab:10};
const TAKT=.25,GERUCH=2.2,FUNK=75,BUEHNE=48;
// Regsamkeit nach der Stunde, im Tagesmittel genau 1
const stufen=L=>{let s=0;for(let i=0;i<L.length;i++)s+=(( L[i+1]?.[0]??24)-L[i][0])*L[i][1];return h=>{let v=L[0][1];for(const[a,w]of L)if(h>=a)v=w;return v*24/s}};
const REGE={klein:stufen([[0,1.5],[5,1.9],[8,.35],[17,1.4],[21,1.4]]),gross:stufen([[0,.5],[4,2],[9,.5],[16,1.9],[21,.6]])};

const teil={
 name:'fallen',suchRang:35,ctx:null,
 L:[],// je Falle {F Datensatz, m Modell, …}
 wege:[],gaeste:[],wahl:-1,platz:null,wT:0,tun:null,morgen:0,offen:false,

 bereit(ctx){
  this.ctx=ctx;
  const{S,J}=ctx;
  S.Kl.mehr.push(()=>this.zeichneKlein());
  S.gerippe=w=>{gerippeNach(S,w);return true};
  S.Sp.loch=(x,z)=>this.L.some(f=>f.F.art==='grube'&&f.m&&Math.abs(f.F.x-x)<2&&Math.abs(f.F.z-z)<2&&f.m.innen(x,z)[2]<1.12);
  this.ring=new Ring(S.K,S.W);
  this.haende=new Haende(J)},
 t(k,...a){return this.ctx.t('v5.fallen.'+k,...a)},
 // Text mit Tasten und Hervorhebung
 satz(k){return this.ctx.satz(this.t(k),'kbd')},
 sag(k,art){this.ctx.meldung(this.satz(k),art)},
 get alle(){return this.ctx.v5().fallen},
 get jetzt(){return this.ctx.S.Uhr.zeit},
 draussen(){const{S}=this.ctx;return!S.Orte.innen},

 // ---------- Tal auf und zu ----------
 auf(){
  this.wege=this.wechsel();this.offen=true;this.getreten=0;
  this.stunde=this.ctx.S.Uhr.stunde;
  for(const F of this.alle)this.nimmAuf(F);
  this.werteAus();this.umfeld()},
 ab(){this.raeume();const{W}=this.ctx;W.kahl('fallen',[]);W.kahl('wechsel',[]);W.sperren=(W.sperren||[]).filter(q=>!q.falle)},
 leere(){this.raeume()},
 raeume(){
  this.schliesse();this.haltAn();
  for(const f of this.L)this.weg(f);
  this.L=[];this.gaeste=[];this.offen=false},
 nimmAuf(F){const f={F,m:null,rest:null,koeder:null,k:null,w:null,due:null,g:1,treib:0};this.L.push(f);return f},
 // Modell und alles, was dazugehoert, aus der Welt nehmen; der Datensatz bleibt
 weg(f){
  this.brichAb(f);
  if(f.vorn){delete f.vorn.fliehe;f.vorn=null}
  if(f.w){this.ctx.Lb.raus(f.w);this.ctx.Lb.ohne(f.w.herde);f.w=null}
  for(const k of['m','rest','koeder','knochen']){f[k]?.weg();f[k]=null}
  f.k=null},
 // Modell zum Zustand des Datensatzes aufstellen
 stelle(f){
  const{S}=this.ctx,F=f.F;
  f.m=new MODELL[F.art](S.K,S.W,F);
  if(F.art==='grube')S.Sp.loesche((x,z)=>f.m.innen(x,z)[2]<1.12);
  if(F.zu==='bau'){f.m.stufe(F.bau);return}
  if(F.art==='grube'){f.bruch=F.zu==='scharf'?-1:99;f.m.bruch(f.bruch)}
  else if(F.zu!=='scharf'){
   if(F.art==='schlinge'){f.m.k=F.zu==='beute'?SCHLINGE.beute:SCHLINGE.frei;f.m.lage('zu')}
   else{f.m.beute=F.zu==='beute'?.15:0;f.m.lage('zu')}
   if(F.zu==='beute')f.k=this.liegend(f)}
  if(F.zu==='rest')this.zeigeRest(f);
  if(F.koeder)f.koeder=new Koeder(S.K,S.W,F)},
 // Gras, Hindernisse fuer Menschen und Scheu des Wilds nach dem Bestand richten
 umfeld(){
  const{S,W}=this.ctx,L=[],kahl=[];
  for(const{F}of this.L){
   const c=Math.cos(F.yaw),s=Math.sin(F.yaw),zu=(a,b,r,pers)=>{const q=[F.x+a*c+b*s,F.z-a*s+b*c,r];q.falle=1;if(pers)q.pers=1;L.push(q)};
   kahl.push([F.x,F.z,BAU[F.art].kahl]);
   if(F.art==='grube'){const heil=F.zu==='scharf'||F.zu==='bau';zu(0,.50,1.13,heil);zu(0,-.50,1.13,heil)}
   else if(F.art==='schlag')zu(0,0,.40,1);
   else zu(0,SCHLINGE.wurzel,.12,1)}
  W.kahl('fallen',kahl);
  W.sperren=(W.sperren||[]).filter(q=>!q.falle).concat(L);
  S.meidet=S.meidet.filter(q=>!q.falle)},

 // ---------- Plaetze ----------
 // Wildwechsel: von den Weidegruenden der grossen Pflanzenfresser zur naechsten Traenke
 wechsel(){
  const L=[];
  for(const e of this.ctx.Lb.H){
   const[art,,x,z]=e.d;
   if(!GROSS.includes(art))continue;
   let b=null;
   for(let q=z-160;q<=z+160;q+=8){const d=Math.hypot(fluss(q)-x,q-z);if(!b||d<b[2])b=[fluss(q),q,d]}
   const k=Math.max(0,1-9/b[2]);
   L.push({art,x,z,tx:x+(b[0]-x)*k,tz:z+(b[1]-z)*k})}
  return L},
 // Ausgetretener Pfad auf jedem Wechsel, sobald man Fallen stellen darf: So sieht man die guten Plaetze
 pfade(){
  if(this.getreten||!darf(this.ctx.v5(),'fallen'))return;
  this.getreten=1;
  const{W}=this.ctx,L=[];
  for(const w of this.wege){
   const l=Math.hypot(w.tx-w.x,w.tz-w.z),s=(w.tx-w.x)/l,c=(w.tz-w.z)/l;
   for(let i=0;i<l;i+=1.3){const q=.9*Math.sin(i*.11+w.x)+.5*Math.sin(i*.29);L.push([w.x+s*i+c*q,w.z+c*i-s*q,-.6])}}
  W.kahl('wechsel',L)},
 // naechster Wechsel zu einer Stelle: Abstand, Richtung, Art
 amWechsel(x,z){
  let b=null;
  for(const w of this.wege){
   const dx=w.tx-w.x,dz=w.tz-w.z,l2=dx*dx+dz*dz||1,k=kl(((x-w.x)*dx+(z-w.z)*dz)/l2,0,1),px=w.x+dx*k,pz=w.z+dz*k,d=Math.hypot(x-px,z-pz);
   if(!b||d<b.d)b={d,art:w.art,yaw:Math.atan2(dx,dz),x:px,z:pz,w}}
  return b},
 // Guete 0..1 einer Stelle und der wichtigste Grund dafuer
 guete(art,x,z,ohne=null){
  const{W}=this.ctx,[lx,lz]=W.lager,dl=Math.hypot(x-lx,z-lz);
  let g,grund;
  if(art==='grube'){
   const w=this.amWechsel(x,z),nah=w?ss(24-w.d,0,18):0,heim=Math.max(0,...this.wege.map(q=>ss(60-Math.hypot(q.x-x,q.z-z),0,40)))*.55;
   g=.08+.92*Math.max(nah,heim);grund=nah>.5?'wechsel':heim>.3?'weide':'leer'}
  else{
   let wald=0,frei=0;
   for(let i=0;i<8;i++){const a=i*.785,q=i%2?6:11;W.maske(x+Math.sin(a)*q,z+Math.cos(a)*q,0)>.45?wald++:frei++}
   const rand=Math.min(wald,frei)/3;
   g=.45+.55*Math.min(1,rand);
   // Kies und Sand rundherum; auf der Stelle selbst hat der Bau den Boden schon freigelegt
   let kies=0;for(let i=0;i<4;i++){const a=i*1.571+.4;if(W.maske(x+Math.sin(a)*7,z+Math.cos(a)*7,2)>.5||W.maske(x+Math.sin(a)*7,z+Math.cos(a)*7,1)>.6)kies++}
   if(kies>1)g*=.5;
   grund=rand>=.6?'rand':wald>5?'dicht':'wiese'}
  const ruhe=ss(dl,32,95);g*=.12+.88*ruhe;
  if(ruhe<.55)grund='lager';
  let n=0;
  for(const{F}of this.L)if(F!==ohne&&(F.art==='grube')===(art==='grube')&&Math.hypot(F.x-x,F.z-z)<(art==='grube'?120:60))n++;
  if(n){g*=.55**n;grund='eng'}
  return{g,grund}},
 werteAus(){for(const f of this.L)f.g=this.guete(f.F.art,f.F.x,f.F.z,f.F).g},
 // Was gegen die Stelle spricht, oder null
 hindert(art,x,z){
  const{S,W}=this.ctx,B=BAU[art],n=W.normale(x,z,_n),[lx,lz]=W.lager;
  if(W.hoehe(x,z)<.35)return'nass';
  for(let i=0;i<8;i++){const a=i*.785;if(W.hoehe(x+Math.sin(a)*B.r,z+Math.cos(a)*B.r)<.25)return'nass'}
  if(n.y<(art==='grube'?.955:.90))return'steil';
  if(Math.hypot(x-lx,z-lz)<30)return'lager';
  for(const s in ORTE)if(s!=='clan'&&Math.hypot(ORTE[s][0]-x,ORTE[s][1]-z)<46)return'fremd';
  for(const{F}of this.L)if(Math.hypot(F.x-x,F.z-z)<BAU[F.art].r+B.r+2.2)return'falle';
  let eng=false;
  W.stamm(x,z,B.r+1,(tx,tz,r)=>{if(Math.hypot(tx-x,tz-z)<B.r+r+.05)eng=true});
  W.felsNah(x,z,B.r+3,q=>{if(q.r>.25&&Math.hypot(q.x-x,q.z-z)<B.r+q.r*.8)eng=true});
  for(const q of W.sperren||[])if(!q.pers&&Math.hypot(q[0]-x,q[1]-z)<B.r+q[2])eng=true;
  return eng?'eng':null},

 // ---------- Aussuchen mit [G] ----------
 tasten:{KeyG(an){
  // beim Aussuchen eines Bauteils gehoert die Taste dem freien Bauen (freibau.js)
  if(this.ctx.W.freibau?.an()){if(an)this.ctx.W.freibau.weiter();return}
  const{S,J}=this.ctx;
  if(!an){
   if(this.abbau){if(this.abbau.t<.35)this.sag('abbauHalt');this.abbau=null;this.tafel()}
   return}
  if(!this.offen||!this.draussen()||J.schw||J.leben<=0||this.ctx.Lb.rede)return;
  if(!darf(this.ctx.v5(),'fallen')){this.sag('rang');return}
  const f=this.wahl<0&&this.bei(S.J.p);
  if(f&&!f.k?.laeuft){this.abbau={f,t:0};return}
  if(this.wahl<0&&this.alle.length>=HOECHST){this.sag('voll');return}
  this.wahl=this.wahl+1>=ARTEN_.length?-1:this.wahl+1;
  // wer die Tafel gefunden hat, braucht den Hinweis darauf nicht mehr
  (this.ctx.v5().tipps??={}).fallen1=1;
  S.ton.spiel('fund',.25);
  if(this.wahl<0)this.schliesse();else{this.wT=0;this.sucheOrt();this.tafel()}}},
 knoepfe(){
  const{J}=this.ctx;
  if(!this.offen||!this.draussen()||J.schw||!darf(this.ctx.v5(),'fallen')||this.ctx.W.freibau?.an())return[];
  return[{code:'KeyG',zeichen:'schlinge',text:this.t(this.wahl>=0?'knopf.weiter':this.bei(J.p)?'knopf.abbau':'knopf.bau')}]},
 schliesse(){this.wahl=-1;this.platz=null;this.ring?.zeige(null);this.tafel()},
 // die Stelle vor dem Spieler
 sucheOrt(){
  const{J}=this.ctx,art=ARTEN_[this.wahl],B=BAU[art],x=J.p.x-Math.sin(J.yaw)*B.weit,z=J.p.z-Math.cos(J.yaw)*B.weit;
  const nein=this.hindert(art,x,z),{g,grund}=this.guete(art,x,z);
  this.platz={art,x,z,yaw:J.yaw,nein,g:nein?0:g,grund:nein?'nein.'+nein:'ort.'+grund,kann:this.ctx.D.kann(B.kosten)};
  this.ring.zeige(art,x,z,this.platz.yaw,nein?-1:g)},
 // Tafel unten in der Mitte: drei Karten, Guete der Stelle; oder der Fortschritt beim Abbauen
 tafel(){
  const{ctx}=this;let el=$('#fallenwahl');
  const zeigt=this.wahl>=0&&this.platz||this.abbau?.t>.2;
  if(!zeigt){if(el&&!el.hidden){el.hidden=true;this.bildT=''}return}
  if(!el){el=document.createElement('div');el.id='fallenwahl';el.className='fa-tafel';$('#hud').append(el)}
  el.hidden=false;
  let h;
  if(this.wahl<0)h=`<p class="fa-ort"><span>${this.satz('abbau')}</span></p><i class="fa-balken"></i>`;
  else{
   const p=this.platz,D=ctx.D,ding=a=>/^(fleisch|fell|knochen)$/.test(a)?ctx.t(a):ctx.t('ding.'+a);
   h=`<div class="fa-karten">${ARTEN_.map((a,i)=>`<div class="fa-karte${i===this.wahl?' an':''}">${Z[BAU[a].zeichen]||''}<b>${this.t('name.'+a)}</b><small>${this.t('faengt.'+a)}</small><span>${Object.entries(BAU[a].kosten).map(([k,n])=>`<em class="${D.hab(k)<n?'fa-fehlt':''}">${ding(k)} ${D.hab(k)}/${n}</em>`).join('')}</span></div>`).join('')}</div>`+
    `<p class="fa-ort${p.nein?' fa-fehlt':''}"><i class="fa-balken"></i><span>${this.t(p.grund)}</span></p><p class="fa-tasten">${this.satz('tasten')}</p>`}
  if(h!==this.bildT){this.bildT=h;el.innerHTML=h}
  el.style.setProperty('--g',(this.wahl<0?this.abbau.t:this.platz.g).toFixed(2))},

 // ---------- Was [E] tut ----------
 // naechste eigene Falle in Reichweite
 bei(p){
  let b=null,bd=9;
  for(const f of this.L){const d=Math.hypot(f.F.x-p.x,f.F.z-p.z);if(d<BAU[f.F.art].griff&&d<bd){bd=d;b=f}}
  return b},
 suche(p){
  if(!this.offen||!this.draussen()||!darf(this.ctx.v5(),'fallen')&&!this.L.length)return null;
  const D=this.ctx.D;
  if(this.wahl>=0&&this.platz){
   const q=this.platz;
   if(q.nein)return{art:'fallenlage',rang:9,text:this.t('nein.'+q.nein)};
   if(!q.kann)return{art:'fallenlage',rang:9,text:this.t('fehlt')};
   return{art:'fallenbau',rang:9,text:this.t('tun.bau.'+q.art),halten:BAU[q.art].dauer,tu:()=>this.fertig(),fa:q}}
  const f=this.bei(p);
  if(!f)return null;
  const F=f.F,B=BAU[F.art];
  // waehrend des Haltens bleibt die Handlung dieselbe, damit der Fortschritt weiterlaeuft
  if(this.tun&&this.tun.f===f&&this.tun.akt)return this.tun.akt;
  // wer auf die Falle blickt, meint sie und nicht das Kraut daneben
  const J=this.ctx.J,rang=Math.abs(dw(J.yaw,Math.atan2(J.p.x-F.x,J.p.z-F.z)))<.6?9:undefined;
  if(F.zu==='bau')return{art:'fallenbau',rang,text:this.t('tun.weiter.'+F.art),halten:Math.max(.3,B.dauer*(1-F.bau)),tu:()=>this.fertig(),fa:f};
  if(f.due||f.k?.laeuft)return null;
  if(F.zu==='beute')return F.art==='grube'?null:{art:'fallenhol',rang,text:this.t('tun.nimm',this.ctx.t('klein.'+F.fang.art)),halten:.9,tu:()=>this.nimmFang(f),fa:f};
  if(F.zu==='zu'||F.zu==='rest')return{art:'fallenneu',rang,text:this.t('neu.'+F.art),halten:B.neu,tu:()=>this.spanne(f),fa:f};
  const k=!F.koeder&&KOEDER[F.art]?.find(a=>D.hab(a)>0);
  if(k)return{art:'fallenkoeder',text:this.t('tun.koeder',/^fleisch$/.test(k)?this.ctx.t(k):this.ctx.t('ding.'+k)),halten:.8,tu:()=>this.lockt(f,k),fa:f};
  return{art:'fallenlage',text:this.t('scharf.'+F.art)}},
 // erstes Halten: Stoffe abziehen und den Bauplatz anlegen
 beginne(q){
  const{ctx}=this,B=BAU[q.art];
  if(!ctx.D.zahle(B.kosten))return null;
  const F={id:'f'+(Math.max(0,...this.alle.map(x=>+x.id.slice(1)||0))+1),art:q.art,x:+q.x.toFixed(2),z:+q.z.toFixed(2),yaw:+q.yaw.toFixed(3),
   bau:0,zu:'bau',fang:null,koeder:0,ger:+this.jetzt.toFixed(2),bis:+this.jetzt.toFixed(2),saat:wuerfel(ctx.v5())*1e4|0};
  this.alle.push(F);
  const f=this.nimmAuf(F);
  this.schliesse();this.stelle(f);this.umfeld();this.werteAus();
  ctx.Lb.G.ziel?.();
  return f},
 fertig(){
  const f=this.tun?.f;if(!f)return;
  const{S,Lb}=this.ctx,F=f.F;
  this.haltAn();
  F.bau=1;f.m.stufe(1);
  this.scharf(f);
  this.sag('fertig.'+F.art,'gut');
  // die allererste Falle faengt besser, und am ersten Morgen bestiehlt sie niemand
  if(this.ctx.tipp('fallen2',this.t('hinweis.geh'),{gilt:()=>F.zu==='scharf'&&this.fern(f)<70})&&this.alle.length===1)F.erst=1;
  Lb.D.ep(2);this.ctx.sichern()},
 spanne(f){
  this.haltAn();
  f.rest?.weg();f.rest=null;f.knochen?.weg();f.knochen=null;
  this.scharf(f);this.sag('fertig.'+f.F.art);this.ctx.sichern()},
 scharf(f){
  const F=f.F;
  F.zu='scharf';F.fang=null;F.ger=this.jetzt;F.bis=this.jetzt;F.dieb=null;
  f.k=null;f.due=null;
  if(F.art==='grube'){f.bruch=-1;f.m.bruch(-1);f.m.stufe(1)}
  else{if(F.art==='schlag')f.m.beute=0;else{f.m.k=SCHLINGE.gespannt;f.m.v=0}f.m.lage('scharf')}
  this.ctx.S.ton.spiel('falle_spannen',.8,f.m.g.position);
  this.umfeld()},
 lockt(f,k){
  const{D,S,Lb}=this.ctx;
  this.haltAn();
  D.gib(k,-1);f.F.koeder=k;f.F.ger=this.jetzt;
  f.koeder=new Koeder(S.K,S.W,f.F);S.ton.spiel('pfluecken0',.4);Lb.G.ziel?.()},
 nimmFang(f){
  const{S,D,Lb}=this.ctx,F=f.F,a=F.fang.art;
  this.haltAn();
  Lb.beute({fleisch:1});D.ereignis('klein',a);if(a==='hase')D.ereignis('hase');
  D.ep(3);this.ansehen(WILD.klein*.5);
  V5.ruf('erlegt',{art:'klein',was:a,w:null,meins:false,falle:true,allein:true,frei:true});
  this.ctx.meldung(`${this.ctx.t('klein.'+a)} &nbsp; +1 ${this.ctx.t('fleisch')}`,'gut');
  S.ton.spiel('fund',.5);
  F.zu='zu';F.fang=null;F.ger=this.jetzt;f.k=null;delete F.erst;
  if(F.art==='schlag')f.m.beute=0;
  f.feder=2;this.umfeld();this.ctx.sichern()},
 ansehen(n){const g=ansehen(this.ctx.v5(),'erlegt',n);if(g)V5.ruf('ansehen',g,'erlegt')},
 baueAb(f){
  const{ctx}=this,F=f.F,k=Object.entries(BAU[F.art].kosten)[0];
  this.weg(f);
  this.L.splice(this.L.indexOf(f),1);this.alle.splice(this.alle.indexOf(F),1);
  ctx.D.gib(k[0],1);
  ctx.S.ton.spiel('knacks',.7);
  ctx.meldung(this.t('abgebaut')+` &nbsp; +1 ${/^knochen$/.test(k[0])?ctx.t(k[0]):ctx.t('ding.'+k[0])}`);
  this.umfeld();this.werteAus();ctx.sichern()},

 // ---------- Haende beim Halten von [E] ----------
 halteTun(echt){
  const{Lb,J,S}=this.ctx,a=Lb.akt,haelt=a?.fa&&a.halten&&J.greif&&Lb.hz>=0&&!J.ziel;
  if(!haelt){if(this.tun)this.haltAn();return}
  if(!this.tun){
   const f=a.fa.F?a.fa:this.beginne(a.fa);
   if(!f)return;
   this.tun={f,akt:a.fa.F?a:{...a,fa:f},b0:f.F.zu==='bau'?f.F.bau:0,was:a.art,t:0,schlag:0};
   Lb.akt=this.tun.akt}
  const u=this.tun,{f}=u,F=f.F,hz=Lb.hk===u.akt.art?Math.max(0,Lb.hz):0;
  u.t+=echt;
  if(u.was==='fallenbau'){F.bau=u.b0+(1-u.b0)*hz;f.m.stufe(Math.min(.999,F.bau))}
  else if(u.was==='fallenneu'&&F.art==='grube')f.m.stufe(.74+.259*hz),f.m.bruch(-1);
  else if(u.was==='fallenneu'&&F.art==='schlag'){f.m.w=f.m.boden()+(PLATTE.auf-f.m.boden())*ss(hz,.2,.9);f.m.holz.visible=hz>.5;f.m.rest.visible=hz<.4;f.m.kipp()}
  else if(u.was==='fallenneu'){f.m.k=SCHLINGE.frei+(SCHLINGE.gespannt-SCHLINGE.frei)*ss(hz,.1,.9);f.m.zeige()}
  // der Spieler bleibt stehen und sieht hin
  J.taste.v=J.taste.z=J.taste.l=J.taste.r=0;
  const d=Math.max(.8,Math.hypot(F.x-J.p.x,F.z-J.p.z)),zy=Math.atan2(J.p.x-F.x,J.p.z-F.z),k=1-Math.exp(-echt*4);
  J.pit+=(kl(-Math.atan2(1.5,d),-.78,-.38)-J.pit)*k;
  if(Math.abs(dw(J.yaw,zy))<1)J.yaw+=dw(J.yaw,zy)*k*.6;
  const graebt=F.art==='grube'&&(u.was==='fallenbau'?F.bau<.72:false);
  u.wie=graebt?'graben':'binden';
  // Takt der Arbeit: Ton und Erde
  if((u.schlag-=echt)<0){
   u.schlag=graebt?.82:.6+Math.random()*.4;
   if(graebt){u.hieb=0;S.ton.spiel('graben',.75,f.m.g.position)}
   else S.ton.spiel(F.art==='grube'?'knacks':F.art==='schlag'&&F.bau<.6?'stein'+(Math.random()*2|0):'falle_spannen',F.art==='schlag'?.35:.3,f.m.g.position,zf(.9,1.2))}
  if(graebt){const v=u.hieb;u.hieb+=echt;if(v<.34&&u.hieb>=.34){const s=Math.sin(J.yaw),c=Math.cos(J.yaw);for(let i=0;i<7;i++)S.P.neu({art:2,x:F.x+s*.9+zf(-.4,.4),y:S.W.hoehe(F.x,F.z)+.05,z:F.z+c*.9+zf(-.4,.4),vx:zf(-1.2,1.2)+c*1.2,vy:zf(1.2,2.6),vz:zf(-1.2,1.2)-s*1.2,g:9.8,s0:zf(.012,.03),l:.8,c:[.16,.10,.06],boden:1});S.P.staub(F.x+s*.8,S.W.hoehe(F.x,F.z),F.z+c*.8,.35)}}},
 haltAn(){
  if(!this.tun)return;
  this.tun=null;this.haende.zeige(null);this.ctx.J.zeig()},
 bild(dt){
  const{J}=this.ctx;
  if(!this.tun||this.ctx.zustand()!=='jagd')return;
  J.gB.visible=J.gS.visible=J.gF.visible=J.gW.visible=false;J.nah?.verberge();J.hw?.verberge();
  this.haende.zeige(this.tun.wie,this.tun.t,this.tun.hieb||0)},

 // ---------- Rechnung ----------
 // Fangaussicht je Stunde. Nah und fern gilt dieselbe
 rate(f,zeit){
  const F=f.F,gross=F.art==='grube',h=zeit%24;
  const geruch=1-.8*Math.exp(-Math.max(0,zeit-F.ger)/GERUCH);
  return BAU[F.art].je/24*f.g*REGE[gross?'gross':'klein'](h)*geruch*(F.koeder?1.6:1)*(F.erst?3:1)},
 // was sich faengt; r 0..1
 fangArt(f,r,zeit){
  const F=f.F,h=zeit%24;
  if(F.art==='grube')return this.amWechsel(F.x,F.z)?.art||'rentier';
  if(F.art==='schlag'&&(F.koeder==='fleisch'?r<.6:r<.12)&&(h<6||h>19))return'wolf';
  return r>.72?'huhn':'hase'},
 // ein Zeitschritt fuer eine Falle; nah: der Spieler ist da und wach
 zeit(h,sprung){
  if(!this.offen)return;
  const u=this.jetzt;
  for(const f of this.L){
   const F=f.F;
   if(F.bis>u)F.bis=u;
   if(f.due&&(sprung||this.ctx.S.gast)){/* Tiere fuehrt der Gastgeber: Beim Gast tritt keines eigens auf, es liegt gleich darin */this.brichAb(f);const a=f.due.art;f.due=null;this.fange(f,a,F.bis)}
   if(f.due||F.zu!=='scharf'&&F.zu!=='beute'){F.bis=u;continue}
   while(F.bis+TAKT<=u){
    F.bis+=TAKT;
    if(F.zu==='scharf'){
     const w=wuerfel(this.ctx.v5()),p=this.rate(f,F.bis)*TAKT;
     if(w>=p)continue;
     const art=this.fangArt(f,w/p,F.bis);
     if(!sprung&&this.fern(f)<FUNK&&this.draussen()){f.due={art,t:0,ruhe:0};break}
     this.fange(f,art,F.bis)}
    else if(F.zu==='beute'){
     const d=F.art==='grube'?DIEB.gross:DIEB.klein,p=d[F.bis-F.fang.seit<DIEB.ab?0:1]*TAKT;
     if(wuerfel(this.ctx.v5())<p&&(sprung||this.fern(f)>40)&&!(F.erst&&F.bis-F.fang.seit<30))this.raub(f)}
    else break}}
  if(sprung)this.morgen=2.6},
 fern(f){const p=this.ctx.S.Orte.ort();return Math.hypot(p.x-f.F.x,p.z-f.F.z)},
 // Fang ohne Zuschauer
 fange(f,art,seit=this.jetzt){
  const F=f.F;
  F.koeder=0;
  if(art==='wolf'){F.zu='zu';F.spur='wolf'}
  else{F.zu='beute';F.fang={art,s:+zf(.94,1.05).toFixed(3),seit:+seit.toFixed(2)}}
  if(f.m){this.weg(f);this.stelle(f)}
  this.umfeld()},
 // Fuchs oder Wolf war schneller
 raub(f){
  const F=f.F,war=F.fang.art;
  F.zu='rest';F.dieb=F.art==='grube'?'wolf':'fuchs';F.war=war;F.fang=null;F.spur=F.dieb;
  if(f.m){this.weg(f);this.stelle(f)}
  this.umfeld()},

 // ---------- Je Bild ----------
 schritt(dt,echt){
  if(!this.offen)return;
  const{S,J,Lb}=this.ctx,innen=!this.draussen();
  if(this.wahl>=0){
   if(J.schw||J.ziel||innen||J.leben<=0||Lb.rede)this.schliesse();
   else if((this.wT-=echt)<0){this.wT=.08;this.sucheOrt();this.tafel()}}
  if(this.abbau){
   const a=this.abbau;a.t+=echt;
   if(!this.L.includes(a.f)||this.bei(J.p)!==a.f)this.abbau=null;else if(a.t>=1){this.abbau=null;this.baueAb(a.f)}
   this.tafel()}
  this.halteTun(echt);
  if(innen)return;
  for(const f of[...this.L]){
   if(!f.m)continue;
   const F=f.F,d=this.fern(f);
   if(f.due)this.buehne(f,dt);
   if(f.k?.laeuft)this.klein(f,dt);
   if(F.art==='grube')this.grube(f,dt,d);
   else if(F.art==='schlinge'&&(f.feder>0||f.k?.laeuft==='fest')){f.feder-=dt;f.m.feder(dt,f.k?SCHLINGE.beute:SCHLINGE.frei,90,f.k?4:2.6,f.k?this.hals(f):null)}
   else if(F.art==='schlag'&&f.faellt){if(f.m.fall(dt)){f.faellt=0;this.aufschlag(f)}}
   if(f.treib>0)f.treib-=dt;
   if(d<4)this.selbst(f,d)}
  this.treibe();this.leute(dt);
  // Meldung am Morgen: nach dem Aufwachen oder um sechs
  const h=S.Uhr.stunde;
  if(this.stunde<6&&h>=6)this.morgen||=.1;
  this.stunde=h;
  if(this.morgen>0&&(this.morgen-=echt)<=0){this.morgen=0;this.meldeMorgen()}},
 meldeMorgen(){
  const L=this.L.filter(f=>f.F.zu==='beute'&&!f.F.fang.k);
  if(!L.length)return;
  for(const f of L)f.F.fang.k=1;
  this.sag('morgen','gut');this.ctx.S.ton.spiel('fund',.5);this.ctx.Lb.G.ziel?.()},
 // Modelle nur in der Naehe; Scheu des Wilds nachfuehren
 selten(){
  if(!this.offen)return;
  const{S,Lb,v5}=this.ctx,p=S.Orte.ort();
  for(const f of this.L){
   const d=this.fern(f);
   if(!f.m&&d<170)this.stelle(f);else if(f.m&&d>210)this.weg(f);
   if(f.m&&f.F.spur&&d<70)this.spur(f)}
  // Einzelgaenger, die fuer einen Auftritt kamen, verschwinden erst weit weg
  this.gaeste=this.gaeste.filter(H=>{
   if(this.L.some(f=>f.gast?.herde===H||f.w?.herde===H)||H.L.some(w=>Math.hypot(w.p.x-p.x,w.p.z-p.z)<170))return true;
   for(const w of[...H.L])Lb.raus(w);
   Lb.ohne(H);return false});
  const meide=[];
  for(const{F,treib,due}of this.L)if(!(treib>0)&&!(due&&(GROSS.includes(due.art)||due.art==='wolf'))){const q=[F.x,F.z,BAU[F.art].meide];q.falle=1;meide.push(q)}
  S.meidet=S.meidet.filter(q=>!q.falle).concat(meide);
  this.pfade();
  if(this.draussen())this.streue(p);
  if(darf(v5(),'fallen')&&Lb.fern()>45&&!V5.ctx.J.ziel&&!v5().fallen.length)this.ctx.tipp('fallen1',this.t('hinweis.neu'),{gilt:()=>this.wahl<0&&!v5().fallen.length})},
 // Trittsiegel auf den Wildwechseln, damit man gute Plaetze sehen kann
 streue(p){
  if(this.wo&&Math.hypot(this.wo.x-p.x,this.wo.z-p.z)<26)return;
  const w=this.amWechsel(p.x,p.z);
  if(!w||w.d>42)return;
  this.wo={x:p.x,z:p.z};
  const e=WERTE[w.art],s=Math.sin(w.yaw),c=Math.cos(w.yaw);
  for(let r=0;r<3;r++)for(let i=-22;i<22;i+=.9){
   const q=(r-1)*.9+Math.sin(i*.21+r*2)*.7,x=w.x+s*i+c*(q+(i*10%2?.14:-.14)),z=w.z+c*i-s*(q+(i*10%2?.14:-.14));
   if(Math.random()<.35||Math.hypot(x-p.x,z-p.z)<7)continue;
   this.ctx.S.Sp.neu(e.spur,x,z,w.yaw+zf(-.12,.12),(e.spurG[0]+e.spurG[1]*1.3)*zf(.85,1.05))}},
 // Faehrte eines Diebs oder des hinkenden Wolfs, von der Falle weg
 spur(f){
  const F=f.F,{Sp}=this.ctx.S,wolf=F.spur==='wolf',a=(F.saat%628)/100;
  for(let i=0;i<26;i++){
   const q=.7+i*(wolf?.42:.26),b=a+Math.sin(i*.17)*.5,s=i%2?1:-1,l=wolf?.10:.05;
   Sp.neu(2,F.x+Math.sin(b)*q+Math.cos(b)*l*s,F.z+Math.cos(b)*q-Math.sin(b)*l*s,b,wolf?.085:.05);
   if(wolf&&F.zu==='zu'&&i%4===1)Sp.neu(0,F.x+Math.sin(b)*q,F.z+Math.cos(b)*q,b*7,zf(.05,.10))}
  F.spur=null},

 // ---------- Auftritt: ein Tier geht wirklich hinein ----------
 imBild(x,z,weit=70){
  const{J}=this.ctx,dx=x-J.p.x,dz=z-J.p.z,d=Math.hypot(dx,dz);
  return d<weit&&(-dx*Math.sin(J.yaw)-dz*Math.cos(J.yaw))/(d||1)>.55},
 buehne(f,dt){
  const F=f.F,u=f.due,{J}=this.ctx,d=this.fern(f),laeuft=!!(f.k?.laeuft||f.gast);
  if(F.zu!=='scharf'){f.due=null;return}
  u.t+=dt;
  // wer die Falle von weitem im Auge behaelt, wartet nicht ewig: nach zwei Minuten gilt der Fang
  const lang=u.t>120&&d>25;
  if(laeuft){
   // festgelaufen oder verjagt: noch einmal von vorn, im Verborgenen gilt der Fang auch so
   if(lang||u.t>75&&!this.imBild(F.x,F.z)){this.brichAb(f);f.due=null;this.fange(f,u.art)}
   return}
  if((u.ruhe-=dt)>0)return;
  if(lang||d>FUNK+25||u.t>40&&!this.imBild(F.x,F.z)){
   f.due=null;this.fange(f,u.art);
   if(d<60)this.ctx.S.ton.spiel(F.art==='grube'?'grube':'falle_schnapp',.7,_p.set(F.x,this.ctx.W.hoehe(F.x,F.z),F.z));
   return}
  // wer daneben steht, vertreibt das Wild
  if(d<(GROSS.includes(u.art)?16:11)*(J.hock>.5?.7:1)){u.ruhe=1.5;return}
  u.ruhe=2.5;
  if(GROSS.includes(u.art)||u.art==='wolf')this.holeGross(f,u);else this.holeKlein(f,u)},
 brichAb(f){
  if(f.k?.laeuft){const k=f.k;f.k=null;if(k.laeuft==='lauf')this.ctx.S.Kl.gibFrei(k.art,k)}
  this.frei(f)},
 // Stelle um die Falle, die der Spieler gerade nicht sieht
 versteck(f,von,bis,yaw=null){
  const{W}=this.ctx,F=f.F;
  for(let i=0;i<24;i++){
   const a=yaw===null?Math.random()*6.283:yaw+(i%2?Math.PI:0)+zf(-.5,.5),q=zf(von,bis),x=F.x+Math.sin(a)*q,z=F.z+Math.cos(a)*q,p=this.ctx.J.p;
   if(W.hoehe(x,z)<.3||W.normale(x,z,_n).y<.8||!W.drin(x,z,860)||Math.hypot(x-p.x,z-p.z)<14||this.imBild(x,z,62))continue;
   return[x,z]}
  return null},
 // ---- Hase und Huhn ----
 holeKlein(f,u){
  const{S,W}=this.ctx,F=f.F;
  let k=S.Kl.leih(u.art,F.x,F.z,34);
  if(!k){const o=this.versteck(f,12,24);if(!o)return;k={p:new V(o[0],W.hoehe(...o),o[1]),yaw:Math.random()*6.28,s:zf(.92,1.05),w:U.uSchnee.value>.4?1:0}}
  const[a,b]=this.lokal(F,k.p.x,k.p.z);
  f.k={art:u.art,p:k.p.clone(),yaw:k.yaw,s:k.s,w:k.w||0,v:0,ph:0,ex:0,rol:0,pit:0,hub:0,laeuft:'lauf',t:0,ruhe:0,
   seite:F.art==='schlag'?1:b<0?-1:1,ziel:0}},
 lokal(F,x,z){const c=Math.cos(F.yaw),s=Math.sin(F.yaw),dx=x-F.x,dz=z-F.z;return[dx*c-dz*s,dx*s+dz*c]},
 welt(F,a,b,o=new V){const c=Math.cos(F.yaw),s=Math.sin(F.yaw),x=F.x+a*c+b*s,z=F.z-a*s+b*c;return o.set(x,this.ctx.W.hoehe(x,z),z)},
 // Lage eines toten Kleintiers in der Falle
 liegend(f){
  const F=f.F,schlag=F.art==='schlag',p=schlag?this.welt(F,.05,.50):this.welt(F,.08,-.34);
  return{art:F.fang.art,p,yaw:F.yaw+(schlag?Math.PI+.25:1.1),s:F.fang.s,w:F.fang.w||0,v:0,ph:1.2,ex:.3,rol:1.5,pit:0,hub:0,laeuft:null,t:9}},
 klein(f,dt){
  const{S,W}=this.ctx,F=f.F,k=f.k,ha=k.art==='hase',schlag=F.art==='schlag';
  k.t+=dt;
  if(k.laeuft==='lauf'){
   if(S.Kl.gefahr(k.p)<7){const u=f.due;this.brichAb(f);if(u)u.ruhe=10;return}
   const Z=this.welt(F,0,k.ziel?schlag?.52:-k.seite*.02:k.seite*(schlag?1.9:1.5),_z),d=Math.hypot(Z.x-k.p.x,Z.z-k.p.z);
   if((k.ruhe-=dt)>0){k.v=0;k.ex+=((Math.sin(k.t*7)>0?.75:.55)-k.ex)*(1-Math.exp(-dt*8));return}
   const vz=ha?k.ziel?1.3:d>9?4.2:2.1:k.ziel?.5:d>5?2:1;
   k.v+=(vz-k.v)*(1-Math.exp(-dt*5));
   k.yaw+=kl(dw(k.yaw,Math.atan2(Z.x-k.p.x,Z.z-k.p.z)),-7*dt,7*dt);
   k.p.x+=Math.sin(k.yaw)*k.v*dt;k.p.z+=Math.cos(k.yaw)*k.v*dt;k.p.y=W.hoehe(k.p.x,k.p.z);
   // Hasen machen unterwegs Pausen
   if(!k.ziel&&d>4&&Math.random()<dt*.16)k.ruhe=zf(.6,1.6);
   if(d<(k.ziel?.10:.25)){
    if(!k.ziel){k.ziel=1;k.ruhe=zf(.7,1.4)}
    else if(schlag&&!k.nascht){k.nascht=1;k.ruhe=.7}
    else this.schnappt(f)}}
  else if(k.laeuft==='fest'){
   // zieht an der Schnur, immer schwaecher, und liegt dann still
   const q=Math.max(0,1-k.t/2.6),z=k.t*9,anker=this.welt(F,Math.sin(z*.31)*.20*q+.06,Math.cos(z*.23+1)*.24*q-.34*(1-q),_z);
   k.p.x+=(anker.x-k.p.x)*(1-Math.exp(-dt*9));k.p.z+=(anker.z-k.p.z)*(1-Math.exp(-dt*9));k.p.y=W.hoehe(k.p.x,k.p.z);
   k.hub=Math.abs(Math.sin(z*.8))*.13*q*q;k.yaw+=Math.sin(z*.6)*4*q*dt;k.v=q>.15?2.5*q:0;
   if(q<=.15){const l=1-q/.15;k.rol=1.5*l*l*(3-2*l)}
   if((k.ton-=dt)<0&&q>.25){k.ton=zf(.35,.6);S.ton.spiel('knacks',.22*q+.1,k.p,1.5)}
   if(k.t>3.1)this.gefangen(f)}},
 // die Falle loest aus
 schnappt(f){
  const{S}=this.ctx,k=f.k,F=f.F;
  S.ton.spiel('falle_schnapp',.9,k.p);
  if(F.art==='schlinge'){k.laeuft='fest';k.t=0;k.ton=.2;f.m.lage('zu');f.m.v=-1.6}
  else{f.m.beute=.15;f.m.zust='zu';f.m.v=0;f.faellt=1;k.laeuft='unter';k.t=0}
  f.koeder?.weg();f.koeder=null},
 aufschlag(f){
  const{S,J}=this.ctx,F=f.F,p=this.welt(F,0,.5,_p),d=this.fern(f);
  S.ton.spiel('sturz',.8,p,1.25);S.P.staub(p.x,p.y,p.z,.8);
  if(d<9)J.schuettel=Math.max(J.schuettel,.35*(1-d/9));
  if(f.k?.laeuft==='unter'){Object.assign(f.k,{rol:1.5,v:0});this.gefangen(f)}},
 gefangen(f){
  const k=f.k,F=f.F,d=this.fern(f);
  F.zu='beute';F.koeder=0;F.fang={art:k.art,s:+k.s.toFixed(3),w:k.w,seit:+this.jetzt.toFixed(2),k:d<60?1:0};
  const p=k.p.clone(),yaw=k.yaw;f.k=this.liegend(f);if(F.art==='schlinge'){f.k.p.copy(p);f.k.yaw=yaw}
  f.due=null;this.umfeld();
  if(d<60)this.sag('gefangen.'+F.art,'gut')},
 hals(f){const F=f.F,k=f.k,[a,b]=this.lokal(F,k.p.x+Math.sin(k.yaw)*.10,k.p.z+Math.cos(k.yaw)*.10);return _h.set(a,k.p.y-f.m.g.position.y+.11+k.hub*.8-.05*Math.abs(Math.sin(k.rol)),b)},
 // wird aus Kleintiere.schritt gerufen
 zeichneKlein(){
  const Kl=this.ctx.S.Kl;
  for(const f of this.L){
   const k=f.k;
   if(!k||!f.m)continue;
   const{S}=this.ctx,p=_p.copy(k.p);
   if(k.rol>.8){p.y+=.03;if(k.art==='hase')Kl.zeig('hase_l',p,k.s,k.yaw,0,k.rol,1.2,.55,.3,k.w);else Kl.zeig('huhn_s',p,k.s,k.yaw,0,k.rol,1.5,.6,.7,k.w);continue}
   if(k.v>.2){
    k.ph+=(S.K.dt||.016)*(k.art==='hase'?5.5+k.v*1.15:9);
    if(k.art==='hase'){const q=Math.min(1,k.v/8);p.y+=k.hub+Math.max(0,Math.sin(k.ph-.6))*(.05+.17*q);Kl.zeig('hase_l',p,k.s,k.yaw,-.2*Math.cos(k.ph-.6)*(.4+.6*q),k.rol,k.ph,.45+.55*q,0,k.w)}
    else{p.y+=k.hub;Kl.zeig('huhn_s',p,k.s,k.yaw,0,k.rol,k.ph,.55,k.hub?.9:0,k.w)}}
   else Kl.zeig(k.art+'_s',p,k.s,k.yaw,0,k.rol,S.zeit*3,0,k.ex,k.w)}},

 // ---- Rentier, Hirsch, Pferd, Wolf ----
 holeGross(f,u){
  const{S,J}=this.ctx,F=f.F;
  let w=null,bd=80;
  if(u.art!=='wolf')for(const x of S.tiere){
   if(x.art!==u.art||x.tot||x.verhalten||x.wund||x.herde.panik>0||x.alarm>.3)continue;
   const d=Math.hypot(x.p.x-F.x,x.p.z-F.z);
   if(d<bd&&Math.hypot(x.p.x-J.p.x,x.p.z-J.p.z)>14){bd=d;w=x}}
  if(!w){
   const o=this.versteck(f,u.art==='wolf'?26:38,u.art==='wolf'?40:58,u.art==='wolf'?null:this.amWechsel(F.x,F.z)?.yaw??null);
   if(!o)return;
   w=S.herde(u.art,1,...o,{weit:.1}).L[0];
   if(!w)return;
   w.herde.falle=1;this.gaeste.push(w.herde)}
  const teil=this;
  f.gast=w;f.gastT=0;f.rast=0;f.rastT=0;f.riecht=0;
  w.falleWeg=function(dt){teil.fuehre(f,this,dt)};
  // wer still in Deckung liegt oder weit weg steht, faellt einem Tier auf dem Wechsel nicht auf
  w.sinne=function(dt){const s=Object.getPrototypeOf(this).sinne.call(this,dt),q=Math.hypot(J.p.x-this.p.x,J.p.z-this.p.z);return J.tempo<4&&q>(J.hock>.5?13:26)?Math.min(s,.1):s};
  w.verhalten='falleWeg';w.setz('wandern')},
 // das Tier ist wieder sein eigener Herr; ein Wolf, der fuer den Auftritt kam, laeuft nur noch davon
 frei(f){
  const w=f.gast;f.gast=null;
  if(!w)return;
  w.verhalten=undefined;delete w.sinne;delete w.falleWeg;
  if(w.herde.falle)w.herde.m.set(w.p.x,0,w.p.z);
  if(w.art==='wolf'){
   const{J}=this.ctx,H=w.herde;
   w.falleWeg=function(dt){H.mut=.1;H.jagd=0;this.fliehe(dt,J.p,this.w.v[Math.hypot(J.p.x-this.p.x,J.p.z-this.p.z)<35?2:1])};
   w.verhalten='falleWeg';w.setz('flucht')}},
 // Schritt fuer Schritt zur Falle, solange nichts das Tier erschreckt
 fuehre(f,w,dt){
  const F=f.F,o=w.o,wolf=w.art==='wolf';
  if(f.gast!==w||F.zu!=='scharf'||w.alarm>.85||w.herde.panik>0||w.wund){
   if(f.gast===w)this.frei(f);
   if(f.due)f.due.ruhe=wolf?14:9;
   return}
  // haengt es irgendwo fest, versucht es spaeter ein anderes
  if((f.gastT+=dt)>70){this.frei(f);if(f.due)f.due.ruhe=20;return}
  o.fressen=0;o.blick=null;
  const Z=wolf?this.welt(F,.02,.58,_z):this.welt(F,0,0,_z),d=Math.hypot(Z.x-w.p.x,Z.z-w.p.z);
  if(wolf){
   if(d<.6||f.riecht){
    f.riecht=(f.riecht||0)+dt;w.vz=0;w.ziel=null;w.zy=F.yaw+Math.PI;o.fressen=.55;
    if(f.riecht>1.3){f.riecht=0;this.wolfFaellt(f,w)}
    return}
   w.vz=d>10?w.w.v[1]*.7:Math.min(w.w.v[0],.4+d*.5);w.ziel=Z.clone();return}
  // unterwegs einmal stehen bleiben und zupfen
  if(d<16&&!f.rast){f.rast=1;f.rastT=zf(1.5,3)}
  if(f.rastT>0){f.rastT-=dt;w.vz=0;w.ziel=null;o.fressen=1;return}
  w.vz=d>30?w.w.v[1]*.75:w.w.v[0]*1.15;w.ziel=Z.clone()},
 // Schlagfalle trifft die Pfote: Er jault, hinkt davon und ist fuer lange Zeit bedient
 wolfFaellt(f,w){
  const{S}=this.ctx,F=f.F;
  S.ton.spiel('falle_schnapp',.9,w.p);
  f.m.beute=.05;f.m.zust='zu';f.m.v=0;f.faellt=1;
  f.koeder?.weg();f.koeder=null;this.frei(f);f.due=null;F.koeder=0;F.zu='zu';F.spur='wolf';
  w.leben=Math.min(w.leben,w.max*.34);w.wund=1;w.lahm=.38;w.T.lahm=1+(w.seite>0?1:0);
  w.T.ruck({x:-Math.sin(w.yaw),y:.2,z:-Math.cos(w.yaw)},.9,true);w.alarm=1.5;w.herde.mut=.1;
  S.ton.tier('wolf','schmerz',w.p);
  this.umfeld();
  if(this.fern(f)<60)this.sag('wolf')},

 // ---------- Fallgrube ----------
 grube(f,dt,d){
  const{S,J,Lb}=this.ctx,F=f.F,G=f.m;
  if(f.bruch>=0&&f.bruch<9){f.bruch+=dt;G.bruch(f.bruch,f.bx,f.bz)}
  // unten aufgeschlagen: Erde quillt aus der Grube
  if(f.fiel&&f.w?.st&&(f.bruch>1.5||f.w.st.mitte.y<S.W.hoehe(F.x,F.z)-.15)){f.fiel=0;this.quillt(F,1)}
  if(F.zu==='scharf')for(const w of S.tiere){
   if(w.tot||!GROSS.includes(w.art)||Math.abs(w.p.x-F.x)>2||Math.abs(w.p.z-F.z)>2)continue;
   const auf=G.innen(w.p.x+Math.sin(w.yaw)*.25,w.p.z+Math.cos(w.yaw)*.25)[2]<.86;
   // unter langen Tieren bricht die Decke erst, wenn auch die Hinterhand ueber dem Loch ist, sonst kippen sie kopfueber hinein
   if(!auf){if(w.aufDecke)w.aufDecke=null;continue}
   const q=w.aufDecke??={t:0,r:9},r=G.innen(w.p.x,w.p.z)[2],weit=r>q.r+.002;q.r=r;q.t+=dt;
   if(r<kl(2.55-1.05*w.T.A.gr*w.gr,.30,.86)||weit||q.t>.45){w.aufDecke=null;this.einbruch(f,w);break}}
  if(F.zu!=='beute')return;
  // gespeicherter Fang: erst in der Naehe wird daraus wieder ein Koerper
  if(!f.w&&d<BUEHNE&&(S.gibtArt(F.fang.art)))this.legeHinein(f);
  if(f.w&&d>130){Lb.raus(f.w);Lb.ohne(f.w.herde);f.w=null}
  const w=f.w;
  if(!w)return;
  // beim Schlafen raeumt das Lager tote Tiere weg; was noch in der Grube liegt, wird neu hineingelegt
  if(!S.tiere.includes(w)&&!w.zerlegt){f.w=null;return}
  if(w.zerlegt&&!S.tiere.includes(w)){
   f.w=null;f.knochen=w.gerippe||null;F.zu='zu';F.fang=null;F.ger=this.jetzt;this.umfeld();this.ctx.sichern();return}
  if(f.eil>0&&!w.st.ruht){const n=Math.min(f.eil,d>14?5:12);for(let i=0;i<n;i++)w.st.schritt(1/40);f.eil-=n}
  if(!F.fang.ep&&d<11){F.fang.ep=1;F.fang.k=1;S.beiTod(w,'Brust');this.ansehen(WILD[w.art]*.5)}},
 koerper(f,w,v,zone='Brust'){
  const{S}=this.ctx;
  w.verhalten=undefined;w.falleT=1;w.zu='tot';w.zt=0;w.tau=0;w.leben=0;w.blut=0;w.brennt=0;w.zone='Brust';w.v=0;w.vz=0;
  w.T.maul=0;
  w.st=new Sturz(w.T,S.W,{v:{x:Math.sin(w.yaw)*v,y:0,z:Math.cos(w.yaw)*v},zone,seite:w.seite});
  w.st.grube=f.m;this.geweih(w.st,w);f.m.hinein(w.T.g);f.w=w},
 // Geweih und Hoerner als Punkte des Kopfs: Sie liegen am Rand und in der Grube auf, statt im Boden zu stecken
 geweih(st,w){
  const A=w.T.A,i=A.K.findIndex(k=>k[0]==='kopf'),L=A.teile.hart,k0=w.T.k0.kopf.a,M=w.T.B.kopf.matrixWorld,s=st.s,K=st.K;
  if(!L)return;
  const P=A.geweihP??=(()=>{
   const g=L[L.length-1],p=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,Q=[],o=[],da=st.kopfP.map(e=>e.q.map(x=>x/s));
   for(let k=0;k<p.count;k++)if(si.getX(k)===i&&sw.getX(k)>.55)Q.push([p.getX(k)*A.s,p.getY(k)*A.s,p.getZ(k)*A.s]);
   const weit=Q.map(q=>Math.min(...da.map(e=>Math.hypot(q[0]-e[0],q[1]-e[1],q[2]-e[2]))));
   while(o.length<14){let b=-1;for(let k=0;k<Q.length;k++)if(weit[k]>.10*A.gr&&(b<0||weit[k]>weit[b]))b=k;if(b<0)break;const e=Q[b];o.push(e);Q.forEach((q,k)=>weit[k]=Math.min(weit[k],Math.hypot(q[0]-e[0],q[1]-e[1],q[2]-e[2])))}
   return o})();
  const m=.6*Math.min(...K.L.map(p=>p.m)),v=st.L[0];
  for(const e of K.L)if(Math.hypot(e.q[0]/s-k0.x,e.q[1]/s-k0.y,e.q[2]/s-k0.z)>.85)e.horn=1;
  for(const[x,y,z]of P){
   const q=_p.set(x-k0.x,y-k0.y,z-k0.z).applyMatrix4(M),p={x:q.x,y:q.y,z:q.z,ox:q.x,oy:q.y,oz:q.z,vx:v.vx,vy:v.vy,vz:v.vz,m,w:1/m,r:.006*st.gr,q:[x*s,y*s,z*s],s0:0,an:null,horn:1};
   st.L.push(p);K.L.push(p);K.W.push(m);st.M+=m}
  // Ruhelage um den neuen Schwerpunkt, darauf verlaesst sich form()
  let n=0;K.z.set(0,0,0);for(const p of K.L){n+=p.m;K.z.x+=p.q[0]*p.m;K.z.y+=p.q[1]*p.m;K.z.z+=p.q[2]*p.m}K.z.multiplyScalar(1/n);
  K.R=K.L.map(p=>[p.q[0]-K.z.x,p.q[1]-K.z.y,p.q[2]-K.z.z]);st.form(K,0);K.I=undefined;st.E=st.energie()},
 legeHinein(f){
  const{S}=this.ctx,F=f.F,h=S.herde(F.fang.art,1,F.x,F.z,{weit:.01}),w=h.L[0];
  if(!w)return;
  w.gr=F.fang.s;w.T.g.scale.setScalar(w.gr);w.seite=F.saat%2?1:-1;
  this.welt(F,0,-.7,w.p);w.yaw=F.yaw;w.T.g.rotation.set(0,w.yaw,0,'YXZ');w.T.v=1;
  for(let i=0;i<4;i++)w.T.animiere(1/30,S.W,{});
  w.T.g.updateMatrixWorld(true);
  this.koerper(f,w,2.2);f.eil=260},
 // Laub, Zweige und Erde fliegen auf, wo die Decke bricht (x,z Welt)
 birst(F,x,z,k=1){
  const P=this.ctx.S.P,y=this.ctx.S.W.hoehe(F.x,F.z)+.10,m=(a,b)=>a+(b-a)*Math.random(),L=[[.42,.30,.10],[.30,.22,.08],[.50,.36,.14],[.14,.10,.06]];
  for(let i=0;i<54*k;i++)P.neu({art:4,x:m(x,F.x)+zf(-.7,.7),y,z:m(z,F.z)+zf(-.7,.7),vx:zf(-1.5,1.5),vy:zf(.8,3.3),vz:zf(-1.5,1.5),g:3.6,br:1.4,w:.35,tr:.4,s0:zf(.016,.042),l:zf(1.1,2.1),c:L[i%4],dr:5,ein:.01});
  this.quillt(F,1.1*k,1)},
 // rand 1: Staub nur am Rand der Oeffnung und nach aussen, damit er das fallende Tier nicht verdeckt
 quillt(F,k,rand=0){
  const P=this.ctx.S.P,y=this.ctx.S.W.hoehe(F.x,F.z);
  for(let i=0;i<14*k;i++){
   const w=Math.random()*6.283,r=rand?zf(1.02,1.22):.85*Math.sqrt(Math.random()),p=this.welt(F,Math.sin(w)*GRUBE.quer*r,Math.cos(w)*GRUBE.lang*r,_p),dx=p.x-F.x,dz=p.z-F.z,d=Math.hypot(dx,dz)||1,a=rand?zf(.7,1.6):zf(-.3,.5);
   P.neu({x:p.x,y:y+zf(.03,rand?.12:.25),z:p.z,vx:dx/d*a,vy:rand?zf(.15,.6):zf(.4,1.5),vz:dz/d*a,g:.7,br:1.6,w:.3,s0:.12,s1:rand?zf(.35,.7):zf(.45,.95),a:rand?.10:.075,l:zf(.7,1.4),c:[.50,.40,.28],ue:this.ctx.S.W.hoehe(p.x,p.z)+.06})}},
 // Die Decke bricht unter dem Tier
 einbruch(f,w){
  const{S,J}=this.ctx,F=f.F,G=f.m,d=this.fern(f),H=w.herde;
  const[a,b]=this.lokal(F,w.p.x,w.p.z);
  f.bruch=0;f.bx=a;f.bz=b;this.frei(f);f.due=null;f.treib=0;delete w.fliehe;
  G.bruch(0,a,b);
  const v=kl(w.v,1.6,2.8);
  // Die Beine geben sofort nach und der Koerper sackt mit der Decke ab, sonst laeuft das Tier einen Augenblick auf der Luft. Der neue Schwung gehoert zur Energie, sonst nimmt schritt() ihn wieder weg
  this.koerper(f,w,v,'Grube');f.eil=0;for(const p of w.st.L)p.vy-=1.7;w.st.E=w.st.energie();
  F.zu='beute';F.koeder=0;F.fang={art:w.art,s:+w.gr.toFixed(3),seit:+this.jetzt.toFixed(2),k:1,ep:1};
  S.ton.spiel('grube',1,w.p);S.ton.tier(w.art,'alarm',w.p);
  f.fiel=1;if(d<60)this.birst(F,w.p.x,w.p.z);
  if(d<22)J.schuettel=Math.max(J.schuettel,.5*(1-d/22));
  H.alarm(w,J);H.panik=3;
  for(const x of S.tiere)if(x!==w)x.hoere(w.p,16);
  this.umfeld();
  S.beiTod(w,'Brust');this.ansehen(WILD[w.art]*.5)},
 // Fliehende Herden laufen in die Grube, wenn sie ungefaehr auf ihrem Weg liegt: So kann man sie treiben.
 // Die Herde nimmt die Richtung an, das naechste Tier haelt genau darauf zu
 treibe(){
  const{S}=this.ctx;if(S.gast)return;// das rechnet der Gastgeber
  for(const f of this.L){
   const F=f.F,heil=F.art==='grube'&&F.zu==='scharf'&&f.m;
   if(f.vorn&&(!heil||f.vorn.tot||f.vorn.zu!=='flucht'||!(f.treib>0))){delete f.vorn.fliehe;f.vorn=null}
   if(!heil)continue;
   for(const H of S.herden){
    if(!GROSS.includes(H.art))continue;
    let l=null,ld=46;
    for(const w of H.L){
     const d=w.tot||w.zu!=='flucht'?99:Math.hypot(w.p.x-F.x,w.p.z-F.z);
     if(d<ld){ld=d;l=w}}
    if(!l)continue;
    const a=Math.atan2(F.x-l.p.x,F.z-l.p.z);
    if(Math.abs(dw(l.v>1?l.yaw:H.fa??l.yaw,a))>.75)continue;
    if(!(f.treib>0))S.meidet=S.meidet.filter(q=>!(q.falle&&q[0]===F.x&&q[1]===F.z));
    f.treib=1;H.fa=a-Math.sin(S.zeit*.35+H.id)*.35;
    if(f.vorn===l||f.vorn&&f.vorn.herde===H&&ld>8)continue;
    if(f.vorn)delete f.vorn.fliehe;
    f.vorn=l;
    l.fliehe=function(dt,...a){
     Object.getPrototypeOf(this).fliehe.call(this,dt,...a);
     const x=F.x-this.p.x,z=F.z-this.p.z,q=dw(this.yaw,Math.atan2(x,z));
     this.ziel=new V(F.x,0,F.z);
     // auf den letzten Metern wendet das Tier enger, sonst rennt es im Bogen vorbei
     if(x*x+z*z<196&&Math.abs(q)<1)this.yaw+=kl(q,-1.8*dt,1.8*dt)}}}},

 // ---------- Reste ----------
 zeigeRest(f){
  const{S,W}=this.ctx,F=f.F;
  if(F.art==='grube'){
   if(F.war&&!f.knochen)f.knochen=gerippe(S,{art:F.war,x:F.x,z:F.z,y:W.hoehe(F.x,F.z)-GRUBE.tief+.03,yaw:F.yaw+.3,gr:1,saat:F.saat,grube:f.m});
   return}
  f.rest=new Reste(S.K,W,F)},

 // ---------- Menschen ----------
 // der Spieler laeuft in die eigene Falle: Schreck und ein kleiner Schaden, wer geht oder schleicht, sieht sie rechtzeitig
 selbst(f,d){
  const{J,S}=this.ctx,F=f.F;
  if(F.zu!=='scharf'||f.k?.laeuft||J.tempo<4.2||J.hock>.4||!J.boden||J.leben<=0||this.tun)return;
  if(F.art==='grube'){
   const r=f.m.innen(J.p.x,J.p.z)[2],ein=(F.x-J.p.x)*J.v.x+(F.z-J.p.z)*J.v.z;
   if(r>1.62||ein<=0)return;
   const[a,b]=this.lokal(F,J.p.x,J.p.z);
   f.bruch=0;f.bx=a*.7;f.bz=b*.7;f.m.bruch(0,f.bx,f.bz);this.birst(F,F.x,F.z,.6);
   S.ton.spiel('grube',.9);
   const l=Math.hypot(J.p.x-F.x,J.p.z-F.z)||1;J.v.x=(J.p.x-F.x)/l*2.6;J.v.z=(J.p.z-F.z)/l*2.6;J.schaden(6,'falle')}
  else{
   if(d>(F.art==='schlag'?.75:.45))return;
   S.ton.spiel('falle_schnapp',1);
   if(F.art==='schlinge'){f.m.lage('zu');f.m.v=-1.6;f.feder=2.5;J.v.multiplyScalar(.15);J.schaden(3,'falle')}
   else{f.m.beute=0;f.m.zust='zu';f.m.v=0;f.faellt=1;J.v.multiplyScalar(.25);J.schaden(8,'falle')}
   f.koeder?.weg();f.koeder=null;F.koeder=0}
  this.brichAb(f);f.due=null;F.zu='zu';this.umfeld();
  this.sag('selbst.'+F.art,'boese')},
 // Eigene, Bewohner und Besuch kennen die Plaetze und gehen herum, Angreifer treten hinein
 leute(dt){
  const{S}=this.ctx;
  if(!this.L.some(f=>f.m&&this.fern(f)<90))return;
  const eigen=[...S.Si.L.map(P=>P.t.g.position),...S.gefolge.map(w=>w.p)];
  for(const h of S.kaempfer)if(h.partei==='clan'||h.friedlich)eigen.push(h.p);
  for(const f of this.L){
   if(!f.m)continue;
   const F=f.F,gr=F.art==='grube',c=Math.cos(F.yaw),s=Math.sin(F.yaw);
   for(const p of eigen)for(const b of gr?[-.5,.5]:[0]){
    const x=F.x+b*s,z=F.z+b*c,ex=p.x-x,ez=p.z-z,l=Math.hypot(ex,ez),R=gr?1.35:.55;
    if(l<R&&l>1e-3){const k=Math.min(R-l,dt*4);p.x+=ex/l*k;p.z+=ez/l*k}}}
  for(const h of[...S.kaempfer])if(h.partei!=='clan'&&h.partei!=='wild'){const r=this.loese(h);if(r)h.falle=r}},
 loese(h){
  if(!h?.T||h.tot||h.kind||h.unten||h.partei==='clan'||h.friedlich||geschont(h))return null;
  for(const f of this.L){
   const F=f.F;
   if(F.zu!=='scharf'||!f.m)continue;
   const d=Math.hypot(h.p.x-F.x,h.p.z-F.z);
   if(d>2||(F.art==='grube'?f.m.innen(h.p.x,h.p.z)[2]>.86:d>.5))continue;
   return this.trifft(f,h)}
  return null},
 trifft(f,h){
  const{S}=this.ctx,F=f.F,s=Math.sin(h.yaw),c=Math.cos(h.yaw),nah=this.fern(f)<60;
  this.brichAb(f);f.due=null;F.koeder=0;f.koeder?.weg();f.koeder=null;
  let wirkung;
  if(F.art==='schlinge'){
   f.m.lage('zu');f.m.v=-1.6;f.feder=2.5;S.ton.spiel('falle_schnapp',.9,h.p);
   h.stoss(s*2.4,c*2.4,3.4);h.schaden(4,'falle');wirkung='nieder'}
  else if(F.art==='schlag'){
   f.m.beute=.05;f.m.zust='zu';f.m.v=0;f.faellt=1;S.ton.spiel('falle_schnapp',.9,h.p);
   h.lahm=Math.max(h.lahm||0,.5);h.schaden(22,'falle');wirkung='lahm'}
  else{
   const[a,b]=this.lokal(F,h.p.x,h.p.z);
   f.bruch=0;f.bx=a;f.bz=b;f.m.bruch(0,a,b);S.ton.spiel('grube',1,h.p);S.P.staub(h.p.x,h.p.y,h.p.z,1.2,undefined,h.p.y+.06);this.birst(F,h.p.x,h.p.z);
   h.ausfall='grube';h.nimm((h.leben+1)/(h.schutz||1),'Bein',null,null);wirkung='raus';
   // wer im Zweikampf unantastbar ist, stolpert nur
   if(!h.tot){h.ausfall=null;h.stoss(s*2,c*2,3.4);wirkung='nieder'}
   if(h.T.fall){h.T.fall.grube=f.m;f.m.hinein(h.T.g);h.T.bleibt=1}}
  F.zu='zu';this.umfeld();
  if(nah)this.sag('feind.'+F.art,'gut');
  const r={art:F.art,wirkung,x:F.x,z:F.z};
  V5.ruf('falle',{h,...r});
  return r},
 tritt(h){
  const r=h?.falle||this.loese(h);
  if(h)h.falle=null;
  return r||null},
 nahe(x,z){
  let b=null;
  for(const{F}of this.L){const d=Math.hypot(F.x-x,F.z-z);if(!b||d<b.d)b={x:F.x,z:F.z,r:F.art==='grube'?2.1:.8,d,art:F.art,zu:F.zu}}
  return b},

 // ---------- Anzeige ----------
 marken(){
  if(!this.offen||!this.draussen())return[];
  const p=this.ctx.S.Orte.ort(),inst=this.ctx.J.instinkt,L=[];
  for(const{F}of this.L){
   const d=Math.hypot(F.x-p.x,F.z-p.z);
   if(!inst&&d>60||d<2.5)continue;
   const voll=F.zu==='beute'&&F.fang.k;
   L.push({x:F.x,z:F.z,zeichen:BAU[F.art].zeichen,text:'',farbe:voll?'#ffd08a':F.zu==='scharf'?'#e9dcc0':'#a89880'})}
  return L},
 ziele(){return this.offen&&this.L.some(f=>f.F.zu==='beute'&&f.F.fang.k)?[{text:this.t('ziel'),art:'gut'}]:[]}
};
const _n=new V,_p=new V,_z=new V,_h=new V;
export const fallen=teil;
