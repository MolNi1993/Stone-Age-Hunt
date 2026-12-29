// Naehe und Nachwuchs im Lager: Geschenke, Bund, Kinderwunsch, Namen, Saeuglinge, Kinder, die mitlaufen und fragen, Findelkinder, Gaeste
import {T} from './kern.js';
import {V5,RANG} from './anschluss.js';
import {t,fuell} from './sprache.js';
import {Z} from './zeichen.js';
import {ORT,TAT,gemeint} from './sippe.js';
import {istErwachsen,darfPartner,stufe} from './personen.js';
import * as F from './familie.js';
import {RAENGE,HOECHST,kinderGrenze,darf,tagVon} from './rang.js';
import {ladeWiege,wiege} from './wiege.js';
import {figur,bildVon} from './aussehen.js';
import {feste} from './feste5.js';

const X=(k,...a)=>t('v5.kinder.'+k,...a),V=T.Vector3,PI=Math.PI,kl=T.MathUtils.clamp,zf=(a,b)=>a+Math.random()*(b-a);
const dw=(a,b)=>{let d=(b-a)%(PI*2);if(d>PI)d-=PI*2;if(d<-PI)d+=PI*2;return d};
const waehle=L=>L[Math.floor(Math.random()*L.length)];
// Was man einem Kind zeigen kann, und wohin es seine Neigung zieht
export const ZEIGEN={bogen:'jagd',spuren:'pirsch',kraut:'sippe'};
const ZEIGE_BILD={bogen:'bogen',spuren:'tatze',kraut:'kraut'};
const FEST={kostet:8,pause:3};// Mahlzeiten, Tage bis zum naechsten
// Stelle neben dem Tor, an der ein Findelkind wartet (relativ zum Lager)
const TOR=[1.9,10.4];
const SCHLAFEN=h=>h<7||h>=20.4;
const a_=new V;

export const kinder={
 name:'kinder',ctx:null,suchRang:45,
 W:new Map,// Kennung des Saeuglings -> {g,wo:'korb'|'ruecken'|null}
 bereitet:false,
 findelK:null,// {g|t,x,z,saeugling}
 lauf:null,// Kind, das gerade mitlaeuft
 frage:null,// {id,n}: was ein Kind wissen will
 lautT:40,laufT:70,namenT:0,
 dran:{},// je Liste von Saetzen, welcher zuletzt an der Reihe war
 erzaehlt:new Set,// was jemand seit dem Laden schon von sich aus erwaehnt hat
 bereit(ctx){
  this.ctx=ctx;
  this.v.namen??=[];
  // Die Wiege wird vorab geladen, damit sie ohne Ruck erscheint
  ladeWiege().then(()=>this.bereitet=true,e=>console.error('V5 Wiege',e))},
 get v(){return this.ctx.v5()},
 name5(id){return this.ctx.name(id)},
 // Der naechste Satz einer Liste: keiner kommt zweimal, bevor alle dran waren
 wort(k){const L=X(k),i=this.dran[k]=((this.dran[k]??Math.floor(Math.random()*L.length))+1)%L.length;return L[i]},
 // Mit wem man Feuer oder Dach teilt und wer hier zur Welt kam, stellt sich nicht mehr vor
 vertraut(id){this.ctx.D.v.geredet[id]=1},

 // ---------- Gespraech ----------
 wahl(P,L){
  const d=P.d,v=this.v,{Lb}=this.ctx;
  if(v.gast?.id===d.id){this.gastWahl(P,L);return}
  if(!istErwachsen(d)){if(d.stamm==='clan')this.kindWahl(P,L);else this.fremdesKind(P,L);return}
  if(d.stamm!=='clan'&&this.ctx.St.mensch(d.stamm))return;// gehoert zum Clan eines anderen Spielers
  const g=F.gabeGrund(v,d.id);
  if(!g)L.push({t:X('wahl.geschenk'),f:()=>this.gaben(P)});
  if(d.stamm==='clan'&&Lb.macht('feuer')&&darf(v,'lager'))L.push({t:X('wahl.fest'),f:()=>this.fest()});
  if(v.partner===d.id){L.push({t:X('wahl.kind'),f:()=>this.kindFrage()});return}
  if(darfPartner(d,v.leute.du,v)&&d.zu>=F.bundSchwelle(v))L.push({t:X('wahl.bund'),f:()=>this.bundFrage(P)})},
 // Geschenk aussuchen: was fehlt, steht dabei. Wer fragt, erfaehrt, was diese Person am liebsten hat
 gaben(P,text=this.wort('gabe.frage')){
  const{Lb,D,St}=this.ctx,d=P.d,lieb=F.liebling(d);
  const L=Object.entries(F.GABEN).map(([k,g])=>{
   const[[ware,n]]=Object.entries(g.gib),hat=D.hab(ware),reicht=hat>=n;
   return{t:`<i class="bl-ware ${reicht?'':'bl-fehlt'}">${t('v5.familie.gabe.'+k)} <small>${Z[ware]||''} ${Math.min(hat,n)}/${n}${d.weiss&&k===lieb?' '+X('gabe.lieb'):''}</small></i>`,f:()=>{
    if(!reicht){this.ctx.S.ton.spiel('klick',.3);return}
    const oft=d.gaben?.[k]>0;
    if(!St.beschenke(d.id,k))return;
    if(k===lieb)d.weiss=1;
    if(k==='kette'||k==='schmuck')d.traegt={...d.traegt,kette:1};
    if(k==='blumen')d.traegt={...d.traegt,kranz:tagVon(this.v)+1};
    if(!P.fremd)feste.trage(P);
    this.ctx.S.ton.spiel('fund',.5);
    V5.ruf('geschenk',d,k);
    this.ctx.sichern();
    Lb.anfang(oft?this.wort('gabe.wieder.'+k):this.wort('gabe.dank.'+k)+t('v5.zeichen.fuge')+this.wort(k===lieb?'gabe.mag':'gabe.gut'))}}});
  if(!d.weiss)L.push({t:X('gabe.was'),f:()=>{d.weiss=1;this.ctx.sichern();this.gaben(P,this.wort('gabe.tipp.'+lieb))}});
  Lb.seite(text,[...L,Lb.zurueck(this.wort('gabe.nichts'))])},
 // Fest am Abend: kostet Vorrat und tut allen gut
 fest(){
  const{Lb,St,S}=this.ctx,v=this.v,tag=tagVon(v);
  if(tag-(v.festTag??-9)<FEST.pause){Lb.anfang(X('fest.pause'));return}
  if(St.U.vorrat()<FEST.kostet){Lb.anfang(X('fest.vorrat'));return}
  St.U.nimm(FEST.kostet);
  v.festTag=tag;
  feste.plane({art:'fest'});
  S.ton.spiel('erfolg',.5);
  this.ctx.sichern();
  Lb.seite(X('fest.ja',FEST.kostet),[Lb.bald()])},
 // Der Spieler fragt, die andere Person antwortet und nennt, was die beiden verbindet
 bundFrage(P){
  const{Lb,St,S}=this.ctx,d=P.d,g=St.bundGrund(d.id);
  if(g){Lb.anfang(fuell(t('v5.familie.bundGrund.'+g),{name:this.name5(d)}));return}
  Lb.seite(this.wort('bund.hm'),[
   {t:t('v5.familie.bund.frage'),f:()=>{
    const was=F.erlebtes(d)[0],h=S.Uhr.stunde;
    if(!St.frageBund(d.id))return;
    S.ton.spiel('erfolg',.6);
    this.ctx.sichern();
    Lb.seite([...was?[this.wort('erlebt.'+was)]:[],t('v5.familie.bund.ja'),X(h<18.5?'bund.heute':h<22.5?'bund.gleich':'bund.morgen')].join(t('v5.zeichen.fuge')),[Lb.bald()])}},
   {t:X('bund.nichts'),f:()=>Lb.anfang(X('bund.spaeter'))}])},
 kindFrage(){
  const{Lb,St}=this.ctx,g=St.kindGrund();
  if(g){
   const voll=g==='rang'&&kinderGrenze(this.v)>=RAENGE[HOECHST].kinder;
   Lb.anfang(voll?X('grenze'):t('v5.familie.kindGrund.'+g));return}
  Lb.seite(this.wort('kind.hm'),[
   {t:`${t('v5.familie.kind.frage')} <small>${X('kind.kostet',F.FAMILIE.kostet)}</small>`,f:()=>{
    if(!St.wuenscheKind())return;
    this.ctx.S.ton.spiel('erfolg',.5);
    this.ctx.sichern();
    Lb.seite(t('v5.familie.kind.ja'),[Lb.bald()])}},
   {t:X('bund.nichts'),f:()=>Lb.anfang(X('kind.spaeter'))}])},
 // Ein Waisenkind aus einem anderen Stamm darf mitkommen, solange dort niemand mit uns verfeindet ist
 fremdesKind(P,L){
  const{Lb,St,S}=this.ctx,d=P.d,v=this.v;
  if(!F.waise(v,d)||!F.kindFrei(v)||F.platz(v,'clan')<1||St.bez('clan',d.stamm)<=-20)return;
  L.push({t:X('wahl.waise'),f:()=>{if(!St.nimmWaise(d.id))return;this.vertraut(d.id);S.ton.spiel('erfolg',.6);this.ctx.sichern();Lb.seite(X('waise.ja'),[Lb.bald()])}})},
 kindWahl(P,L){
  const{Lb,St,S}=this.ctx,d=P.d,v=this.v,q=this.frage?.id===d.id?X('fragen')[this.frage.n]:null;
  if(q){
   for(const[antwort,reaktion]of q.slice(1))L.unshift({t:antwort,f:()=>{this.frage=null;this.ctx.S.ton.spiel('kind_lacht'+(Math.random()*2|0),.35,P.t.g.position);Lb.anfang(reaktion)}});
   // die Antworten stehen oben, in der Reihenfolge des Textes
   L.splice(0,q.length-1,...L.slice(0,q.length-1).reverse())}
  if(F.waise(v,d)&&F.kindFrei(v))L.push({t:X('wahl.waise'),f:()=>{
   if(!St.nimmWaise(d.id))return;
   this.vertraut(d.id);
   S.ton.spiel('erfolg',.6);this.ctx.sichern();Lb.anfang(X('waise.ja'))}});
  if(d.gezeigt!==tagVon(v))L.push({t:X('wahl.zeigen'),f:()=>Lb.seite(X('zeigen.frage'),[
   ...Object.keys(ZEIGEN).map(k=>({t:`${Z[ZEIGE_BILD[k]]||''} ${X('zeigen.'+k)[0]}`,f:()=>this.zeige(P,k)})),Lb.zurueck(X('zeigen.nichts'))])});
  if(!this.lauf&&!P.folge)L.push({t:X('wahl.komm'),f:()=>{Lb.danach=()=>this.laufMit(P,40);Lb.seite(waehle(X('komm')),[Lb.bald()])}})},
 // Einmal am Tag zeigt man einem Kind etwas. Was es oefter sieht, wird seine Neigung
 zeige(P,k){
  const{Lb,Si}=this.ctx,d=P.d,art=ZEIGEN[k];
  d.gezeigt=tagVon(this.v);
  const g=d.gelernt??={};
  g[art]=(g[art]||0)+1;
  let neu=false;
  if(d.neigung[0]!==art&&g[art]>=2&&g[art]>Math.max(0,...Object.entries(g).filter(([x])=>x!==art).map(([,n])=>n))){d.neigung=[art,d.neigung[0]];neu=true}
  Lb.danach=()=>this.huepfe(P);
  this.ctx.S.ton.spiel('kind_lacht'+(Math.random()*2|0),.45,P.t.g.position);
  V5.ruf('gezeigt',d,art);
  this.ctx.sichern();
  Lb.seite(X('zeigen.'+k)[1]+(neu?t('v5.zeichen.fuge')+X('zeigen.neu.'+art):''),[Lb.bald()])},
 gastWahl(P,L){
  const g=this.ctx.St.gastGrund(),Lb=this.ctx.Lb;
  L.push({t:X('gast.ja'),f:()=>{if(g){Lb.anfang(X('gast.voll'));return}Lb.danach=()=>this.gast(true);Lb.seite(X('gast.dank'),[Lb.bald()])}},
   {t:X('gast.nein'),f:()=>{Lb.danach=()=>this.gast(false);Lb.seite(X('gast.geht'),[Lb.bald()])}})},
 // Aufnahme oder Absage, vom Gespraech und vom Blatt der Sippe
 gast(ja){
  const{St,S}=this.ctx;
  if(ja){if(St.nimmGast())S.ton.spiel('erfolg',.6)}
  else St.gastGeht();
  this.ctx.sichern()},
 // Begruessung: ein Kind mit einer Frage, die Partnerperson, der Gast
 gruss(P){
  const d=P.d,v=this.v;
  if(this.frage?.id===d.id)return[X('fragen')[this.frage.n][0]];
  if(v.gast?.id===d.id)return[X('gast.gruss')];
  if(v.partner===d.id){
   const e=v.erwartet.find(e=>e.eltern.includes('du'));
   if(e)return[X('partner.wartet')[kl(e.tag-tagVon(v),0,2)]];
   return Math.random()<.6?[waehle(X('partner.gruss'))]:null}
  if(!istErwachsen(d)&&F.elternVon(d).includes('du'))return Math.random()<.55?[waehle(X('meins'))]:null;
  if(F.waise(v,d))return Math.random()<.5?[X('waise.gruss')]:null;
  // Was man eben zusammen erlebt hat, kommt von selbst zur Sprache, einmal
  const was=istErwachsen(d)&&d.stamm==='clan'&&![v.faden?.akt?.p,v.faden?.dank?.p].includes(d.id)&&F.erlebtes(d).find(k=>tagVon(v)-d.erlebt[k]<2&&!this.erzaehlt.has(d.id+k));
  if(!was)return null;
  this.erzaehlt.add(d.id+was);
  return[this.wort('erlebt.'+was)]},

 // ---------- Kinder in Bewegung ----------
 // Koerperhaltung im Dienst: gehen oder etwas tun
 haltung(P,dt,tat){
  const o=P.t,pose={};
  P.nutz={};P.greif={};P.sitz=null;P.hocke=0;o.hoch=0;
  if(tat)TAT[tat](P,pose,P.H,dt);
  o.pose=pose;o.sitzH=P.sitz;
  const p=o.g.position,J=this.ctx.J,d=Math.hypot(J.p.x-p.x,J.p.z-p.z);
  o.o={blick:tat&&d<7?a_.set(J.p.x-p.x,J.p.y+1.5-p.y-1.5*P.o.gr,J.p.z-p.z).normalize().clone():null};
  o.hand.L=P.nutz.L?P.H.L:null;o.hand.R=P.nutz.R?P.H.R:null},
 dreh(P,dt,x,z){
  const p=P.t.g.position;
  P.yaw+=kl(dw(P.yaw,Math.atan2(x-p.x,z-p.z)),-dt*4,dt*4);
  P.t.g.rotation.y=P.yaw;P.t.v+=(0-P.t.v)*(1-Math.exp(-dt*7))},
 huepfe(P){
  const{Si}=this.ctx;
  if(P.folge||P.dienst||!Si.L.includes(P))return;
  let q=2.4;
  Si.dienst(P,(P,dt)=>{const J=this.ctx.J;q-=dt;this.dreh(P,dt,J.p.x,J.p.z);this.haltung(P,dt,'huepf');if(q<0)Si.frei(P)})},
 // Ein Stueck durch das Lager mitlaufen; danach hat das Kind oft eine Frage
 laufMit(P,sek=25){
  const{Si,J,Lb}=this.ctx;
  if(P.dienst||P.folge||!Si.L.includes(P))return;
  this.lauf=P;
  let zeit=sek,steht=0,fragt=0;
  Si.dienst(P,(P,dt)=>{
   zeit-=dt;
   const p=P.t.g.position,d=Math.hypot(J.p.x-p.x,J.p.z-p.z);
   if(fragt>0){
    fragt-=dt;this.dreh(P,dt,J.p.x,J.p.z);this.haltung(P,dt,fragt>7.2?'huepf':'steh');
    if(fragt<=0||d>7)this.entlasse(P);
    return}
   if(this.v.alarm||Lb.fern()>17||zeit<-20){this.entlasse(P);return}
   if(zeit<0&&d<3.4&&!J.ziel){fragt=8.5;this.frag(P);return}
   // anhalten, wenn es nah genug ist, und erst wieder los, wenn der Spieler weitergeht
   steht=d<2.1?1:d>2.9?0:steht;
   if(steht){this.dreh(P,dt,J.p.x,J.p.z);this.haltung(P,dt,'steh')}
   else{const w=Math.atan2(p.x-J.p.x,p.z-J.p.z);Si.gang(P,dt,J.p.x+Math.sin(w)*1.9,J.p.z+Math.cos(w)*1.9,kl(1.2+(d-2)*.5,1.2,3.4));this.haltung(P,dt,null)}})},
 frag(P){
  const n=Math.floor(Math.random()*X('fragen').length);
  this.frage={id:P.d.id,n,bis:this.ctx.St.jetzt+3};
  this.ctx.meldung(`<b>${this.name5(P.d)}</b>${t('v5.zeichen.doppel')}${X('fragen')[n][0]}`);
  P.gsehn=1},
 entlasse(P){if(this.lauf===P)this.lauf=null;if(P.dienst&&this.ctx.Si.L.includes(P))this.ctx.Si.frei(P)},

 // ---------- Saeuglinge ----------
 // Wer das Kind tragen kann: ein Elternteil im Lager, wach, nicht auf der Jagd und nicht im Dienst
 traeger(d){
  const h=this.ctx.S.Uhr.stunde;
  if(!(h>=8.5&&h<11.5||h>=14.5&&h<17.5))return null;
  for(const id of F.elternVon(d)){const P=this.ctx.Si.von(id);if(P&&!P.folge&&!P.t.weit&&!P.dienst&&!['jagd','kampf'].includes(P.d.amt))return P}
  return null},
 korbPlatz(d,i){
  const{W,Si}=this.ctx,[lx,lz]=W.lager,P=F.elternVon(d).map(id=>Si.von(id)).find(Boolean),zelt=P?.zelt||'zelt2',o=ORT[zelt],tr=o.tuer||[o.x,o.z];
  // neben der Tuer, auf der Seite zum Feuer; das zweite Kind gegenueber, ausser dort liegen schon Holz und Koerbe
  const voll=zelt==='zelt1'||zelt==='zelt2';
  const w=Math.atan2(o.x-tr[0],o.z-tr[1]),s=i%2&&!voll?-1:1,q=.92+.62*(voll?i:Math.floor(i/2)),vor=1.42;
  return{x:lx+tr[0]+Math.sin(w)*vor+Math.cos(w)*q*s,z:lz+tr[1]+Math.cos(w)*vor-Math.sin(w)*q*s,yaw:w}},
 sieht(x,z){
  const{J}=this.ctx,dx=x-J.p.x,dz=z-J.p.z,d=Math.hypot(dx,dz);
  return d<45&&(-dx*Math.sin(J.yaw)-dz*Math.cos(J.yaw))/(d||1)>.35},
 saeuglinge(){
  const{S,W,Lb}=this.ctx;
  if(!this.bereitet)return;
  const v=this.v,L=Object.values(v.leute).filter(d=>d.stamm==='clan'&&!d.heim&&!d.tot&&stufe(d)==='saeugling'),h=S.Uhr.stunde,U=S.Uhr,schlecht=SCHLAFEN(h)||U.w[1]>.45||U.w[3]>.6;
  for(const[id,w]of this.W)if(!L.some(d=>d.id===id)){w.g.removeFromParent();this.W.delete(id)}
  if(Lb.fern()>90)return;
  L.forEach((d,i)=>{
   let w=this.W.get(d.id);
   if(!w){
    const ton=waehleTon(d);
    w={g:wiege(S,{korb:1,ton}),r:null,ton,wo:null,x:0,z:0};
    w.g.visible=false;w.g.scale.setScalar(1.08);S.K.S.add(w.g);
    this.W.set(d.id,w)}
   const T_=schlecht?null:this.traeger(d),wo=schlecht?null:T_?'ruecken':'korb',q=this.korbPlatz(d,i);
   if(w.wo===wo&&(wo!=='ruecken'||w.P===T_)&&(wo!=='korb'||Math.hypot(w.x-q.x,w.z-q.z)<.1))return;
   // Umbau nur, wenn niemand zusieht
   const alt=w.wo==='ruecken'?w.P?.t.g.position:w,neu=wo==='ruecken'?T_.t.g.position:q;
   if(w.wo!==null&&this.sieht(alt.x,alt.z)||wo!==null&&this.sieht(neu.x,neu.z)&&w.schon)return;
   w.schon=1;w.wo=wo;w.P=T_;
   w.g.visible=wo==='korb';
   if(w.r){w.r.removeFromParent();w.r=null}
   if(wo==='korb'){w.x=q.x;w.z=q.z;w.g.position.set(q.x,W.hoehe(q.x,q.z)-.004,q.z);w.g.rotation.y=q.yaw+PI/2}
   if(wo==='ruecken'){
    w.r=wiege(S,{korb:0,ton:w.ton});
    w.r.rotation.set(PI/2-.12,PI,0,'YXZ');w.r.position.set(0,.02,-.205);
    T_.t.B.brust.add(w.r)}})},
 // Laute: selten, leise, meist zufrieden
 laute(){
  const W=[...this.W].filter(([,w])=>w.wo);
  if(!W.length||feste.laeuft)return;
  const[,w]=waehle(W),p=w.wo==='korb'?w.g.position:w.P?.t.g.position,J=this.ctx.J;
  if(!p||Math.hypot(p.x-J.p.x,p.z-J.p.z)>16)return;
  const weint=Math.random()<.16;
  this.ctx.S.ton.spiel(weint?'baby_weint':'baby_gurren'+(Math.random()*2|0),weint?.22:.34,a_.copy(p).clone().setY(p.y+.3))},

 // ---------- Namen ----------
 // Ein neues Kind bekommt seinen Namen, sobald man in Ruhe im Lager ist. Ohne Wahl behaelt es den, mit dem es kam
 plane(id){if(!this.v.namen.includes(id))this.v.namen.push(id)},
 getauft(id){this.v.namen=this.v.namen.filter(x=>x!==id)},
 tauf(){
  const v=this.v,id=v.namen.find(id=>v.leute[id]&&!v.leute[id].tot);
  if(!id){v.namen=[];return}
  if(!feste.ruhig(24)||feste.laeuft||this.ctx.J.schw)return;
  this.getauft(id);
  const d=v.leute[id];
  if(stufe(d)==='saeugling')this.ctx.S.ton.spiel('baby_gurren0',.5);
  V5.teile.find(x=>x.name==='blaetter5').taufen(id)},

 // ---------- Findelkind ----------
 findelStelle(){
  const{S,W,Lb}=this.ctx,f=this.v.findel,[lx,lz]=W.lager,x=lx+TOR[0],z=lz+TOR[1],K=this.findelK;
  if(K&&(!f||f.bis!==K.bis)){
   // nach der Aufnahme uebernimmt die Sippe; sonst erst verschwinden, wenn niemand hinsieht
   if(f||!this.sieht(K.x,K.z)||K.weg)this.findelWeg();
   return}
  if(K||!f||Lb.fern()>80||this.sieht(x,z)&&Lb.fern()<30)return;
  const klein=f.alter<3,q={x,z,bis:f.bis,klein};
  if(klein){
   if(!this.bereitet)return;
   q.g=wiege(S,{korb:1,ton:waehleTon({id:'p'+Object.keys(this.v.leute).length})});
   q.g.position.set(x,W.hoehe(x,z)-.004,z);q.g.rotation.y=2.4;q.g.scale.setScalar(1.08);S.K.S.add(q.g)}
  else{
   // dieselbe Kennung wie spaeter in der Sippe, damit das Kind dasselbe Gesicht behaelt
   const d={id:'p'+Object.keys(this.v.leute).length,stamm:'clan',w:f.w,alter:f.alter,neigung:['sippe','pirsch'],grE:1,amt:null,leben:50,max:50,haut:null,haar:null,leder:null};
   F.koerper(d);
   const P=q.P={d,t:figur(S,d,x,z,0),t0:Math.random()*9,s:1,art:1,o:{gr:d.gr},H:{L:new V,R:new V},nutz:{},greif:{},halt(){},yaw:0,dg:{}};
   P.t.lodA=1;P.t.hand={L:null,R:null};P.t.posenTempo=11;P.t.g.rotation.y=P.yaw=PI;
   P.t.tu=dt=>{
    P.t0+=dt;P.t.v=0;
    const J=this.ctx.J,nah=Math.hypot(J.p.x-x,J.p.z-z)<6;
    this.dreh(P,dt,nah?J.p.x:lx,nah?J.p.z:lz);this.haltung(P,dt,nah?'steh':'boden')}}
  this.findelK=q},
 findelWeg(){
  const K=this.findelK,S=this.ctx.S;
  if(!K)return;
  this.findelK=null;
  K.g?.removeFromParent();
  if(K.P){const i=S.leute.indexOf(K.P.t);if(i>=0){S.leute.splice(i,1);K.P.t.weg()}}},
 nimm(){
  const{St,Si,S,W}=this.ctx,g=F.findelGrund(this.v),K=this.findelK;
  if(g){this.ctx.meldung(X('findel.'+(g==='rang'?this.keinPlatz():g)));return}
  const d=St.nimmFindel();
  if(!d)return;
  S.ton.spiel('erfolg',.6);
  const yaw=K?.P?.yaw;
  if(K)K.weg=1;
  if(!K?.klein){const P=Si.dazu(d,{ort:TOR});if(P&&yaw!==undefined)P.yaw=P.t.g.rotation.y=yaw;this.findelWeg()}
  this.vertraut(d.id);
  this.plane(d.id);
  this.namenT=.8;
  this.ctx.sichern()},
 // Warum kein weiteres Kind geht: noch kein Rang, das Zelt voll oder die hoechste Zahl erreicht
 keinPlatz(){const n=kinderGrenze(this.v);return!n?'helfer':n>=RAENGE[HOECHST].kinder?'grenze':'rang'},
 suche(p){
  const L=this.lauf,{J,Lb}=this.ctx;
  // das Kind, das mitlaeuft, laesst sich jederzeit ansprechen
  if(L){
   const q=L.t.g.position,dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);
   if(d<2.6&&(-dx*Math.sin(J.yaw)-dz*Math.cos(J.yaw))/(d||1)>.8)return{art:'reden',rang:RANG.reden,wer:L,wert:gemeint(J,L,2.6),text:t('tun.reden',this.name5(L.d)),tu:()=>{this.entlasse(L);Lb.sprich(L)}}}
  const K=this.findelK,f=this.v.findel;
  if(K&&f&&!K.weg&&Math.hypot(K.x-p.x,K.z-p.z)<2.4)return{art:'findel',text:X('findel.tun'),tu:()=>this.nimm()};
  return null},

 // ---------- Haken ----------
 schritt(dt,echt){
  for(const[,w]of this.W){if(w.wo==='korb')w.g.schritt(dt);else w.r?.schritt(dt)}
  this.findelK?.g?.schritt(dt);
  if((this.lautT-=dt)<0){this.lautT=zf(60,140);this.laute()}
  if((this.namenT-=echt)<0){this.namenT=1;if(this.v.namen.length)this.tauf()}
  if((this.laufT-=dt)<0){
   this.laufT=zf(110,220);
   const{Si,J,S,Lb}=this.ctx,h=S.Uhr.stunde;
   if(!this.lauf&&!Si.still&&h>8.5&&h<17.8&&!this.v.alarm&&Lb.fern()<14&&!feste.laeuft&&!Lb.rede){
    const L=Si.L.filter(P=>P.d.alter<13&&!P.t.weit&&!P.dienst&&!P.folge&&!P.rede&&P.d.nieder==null&&Math.hypot(P.t.g.position.x-J.p.x,P.t.g.position.z-J.p.z)<13);
    if(L.length)this.laufMit(waehle(L),25)}}},
 selten(){
  this.saeuglinge();this.findelStelle();
  if(this.frage&&this.ctx.St.jetzt>this.frage.bis)this.frage=null},
 auf(){
  const v=this.v,{letzt}=this.ctx.D.v;
  this.saeuglinge();this.findelStelle();this.laufT=zf(60,110);
  for(const d of Object.values(v.leute))if(d.stamm==='clan'&&d.id!=='du'){
   if(v.partner===d.id||d.kennenAlter===0||F.elternVon(d).includes('du'))this.vertraut(d.id);
   // Staende von frueher: wem man schon einmal geholfen hat, mit dem hat man auch etwas erlebt
   if(!d.erlebt&&letzt[d.id]!=null)d.erlebt={auftrag:letzt[d.id]}}},
 leere(){
  // Die Koerper raeumt S.leere() selbst weg, die Wiegen gehoeren nur uns
  for(const[,w]of this.W){w.g.removeFromParent();w.r?.removeFromParent()}
  this.W.clear();this.findelK?.g?.removeFromParent();this.findelK=null;this.lauf=null;this.frage=null},
 marken(){
  const K=this.findelK;
  return K&&this.v.findel?[{x:K.x,z:K.z,zeichen:'kind',text:'',farbe:'#ffd08a'}]:[]},
 ziele(){
  const v=this.v,o=[];
  if(v.findel)o.push({text:X('findel.ziel'),art:'gut'});
  if(v.gast)o.push({text:fuell(X('gast.ziel'),{name:this.name5(v.gast.id)}),art:'gut'});
  if(v.namen.length)o.push({text:X('name.ziel'),art:'gut'});
  return o.slice(0,2)},
 person(d){
  const o=[],v=this.v;
  if(d.traegt?.kette)o.push({zeichen:'kette',text:X('zeile.kette')});
  if(d.weiss&&!d.tot)o.push({zeichen:'geschenk',text:X('zeile.mag',t('v5.familie.gabe.'+F.liebling(d)))});
  if(d.stamm==='clan'&&darfPartner(d,v.leute.du,v)){const was=F.erlebtes(d)[0];o.push({zeichen:'hand',text:X('zeile.erlebt.'+(was||'nichts'))})}
  const e=v.erwartet.find(e=>e.eltern.includes(d.id));
  if(e)o.push({zeichen:'wiege',art:'gut',text:X('zeile.erwartet')});
  if(!istErwachsen(d)&&!d.tot){
   if(F.waise(v,d))o.push({zeichen:'kind',text:X(F.kindFrei(v)?'zeile.waise':'findel.'+this.keinPlatz())});
   if(d.gezeigt===tagVon(v))o.push({zeichen:'hand',text:X('zeile.gezeigt')})}
  if(v.gast?.id===d.id)o.push({zeichen:'hand',text:X('zeile.gast')});
  return o},
 hoert:{
  geburt(d){if(d.stamm==='clan')this.vertraut(d.id);if(F.elternVon(d).includes('du'))this.plane(d.id)},
  bund(a,b){if(a.id==='du')this.vertraut(b.id)},
  tod(d){if(this.lauf?.d===d)this.lauf=null;this.getauft(d.id)},
  alarm(){if(this.lauf)this.entlasse(this.lauf)}}};
// Hautton wie spaeter als Kind und Erwachsener
function waehleTon(d){return bildVon({stamm:'clan',alter:3,w:'f',...d}).ton||[1,1,1]}
