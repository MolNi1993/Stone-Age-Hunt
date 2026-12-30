// Fremde Staemme: Leben in ihren Lagern, Annaeherung, Gespraech, Handel, Besuch und Gaeste beim eigenen Lager, verlassene Lager.
// fremdplan.js: Tageslauf. fremdleute.js: Koerper und Bewegung. fremdnah.js: wie ein Lager auf den Spieler reagiert. fremdwort.js: Gespraech und Tausch.
//
// Andere Teile erreichen ihn ueber ctx.Fr:
//  Fr.leute                Fremdleute: Koerper, die gerade diesem Teil gehoeren; Fr.leute.von(id) -> Mensch oder null
//  Fr.lage(stamm)          Zustand der Begegnung ('ruhig','da','weg','geh','geduldet','versteckt','kampf','danach')
//  Fr.ruf(P,k,ton)         kurzer Ruf ueber dem Kopf, k unter v5.fremde.ruf
import {T} from './kern.js';
import {STAEMME} from './staemme.js';
import {istErwachsen,stufe,istDu} from './personen.js';
import {darf,RAENGE,RECHTE} from './rang.js';
import {geraet} from './sprache.js';
import {Fremdleute,Stammlager} from './fremdleute.js';
import {Begegnung} from './fremdnah.js';
import {Besuch} from './fremdgast.js';
import {gemeint} from './sippe.js';
import {gruss,wahl,tauschBlatt,tausche} from './fremdwort.js';
import {Z} from './zeichen.js';
import {bereiteVor} from './aussehen.js';
import {TAFEL} from './stammtafel.js';
const V=T.Vector3,weit=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// Meter: so weit reicht dieser Teil; Marken am Kompass; ab hier sieht niemand mehr, dass jemand auftaucht
const VORAB=900,REICHT=260,MARKE=[26,240],UNGESEHEN=130;
const FARBE={krieg:'#ff7a4d',feind:'#ff9a6a',kuehl:'#e9dcc0',frieden:'#cfe0a0',bund:'#ffd08a'};
// Stimmen zu einem Ruf: Name des Tons, Lautstaerke
const STIMME={gemurmel:['gemurmel',.5],ernst:['muehe',.55],ruf:['kriegsruf',.75],viele:['kriegsruf_viele',.85]};
const RUFDAUER=3.6;
const _p=new V,_q=new V;

export const fremde={
 name:'fremde',suchRang:20,ctx:null,leute:null,lager:{},begegnung:{},gaeste:null,rufe:[],nah:null,
 takt:0,planT:0,belegT:0,sofort:0,suchF:-1,

 bereit(ctx){
  this.ctx=ctx;ctx.Fr=this;
  const m=ctx.v5().fremde??={};
  m.kennt??={};m.gehoert??=0;m.wer??={};
  const L=this.leute=new Fremdleute(ctx.S);L.mensch=s=>ctx.St.mensch(s);
  L.beiTreffer=(P,n,von)=>this.getroffen(P,n,von);
  L.beiTod=(P,von)=>this.faellt(P,von);
  L.ungesehen=p=>this.ungesehen(p);
  this.gaeste=new Besuch(this);
  this.el=document.createElement('div');this.el.className='fr-rufe';
  this.band=document.createElement('div');this.band.className='fr-band';this.band.hidden=true;
  this.band.innerHTML='<i class="fr-zeichen"></i><span></span><div class="strich"><i></i></div>';
  document.querySelector('#hud').append(this.el,this.band)},
 get v(){return this.ctx.v5().fremde},
 t(k,...a){return this.ctx.t('v5.fremde.'+k,...a)},
 stamm(s){return this.ctx.t('v5.staemme.name.'+s)},
 // eine Zeile aus einer Liste, der Reihe nach
 zeile(k,...a){
  const x=this.t(k,...a);
  if(!Array.isArray(x))return x;
  const n=this.zaehler??={};n[k]=(n[k]??Math.floor(Math.random()*x.length)-1)+1;
  return x[n[k]%x.length]},
 lage(s){return this.begegnung[s]?.zu||'ruhig'},

 auf(){
  const{S,St}=this.ctx;
  // Bilder und Koerper vorab laden: sofort fuer alle in der Naehe, fuer ferne Staemme erst unterwegs (selten)
  // welche Tracht jemand traegt: 6 Haeuptling, 5 wer im Stamm heilt (nur eine Person), 0 die gewoehnliche
  S.Ko.wuerde=d=>!STAEMME.includes(d.stamm)?0:St.anfuehrer(d.stamm)?.id===d.id?6:d.amt==='heilkunde'&&St.erwachsene(d.stamm).find(x=>x.amt==='heilkunde')?.id===d.id?5:0;
  this.bereit=new Set;this.ruesteVor(S.Orte.ort());
  for(const s of STAEMME){this.lager[s]=new Stammlager(S,S.Orte.lager[s]);this.begegnung[s]=new Begegnung(this,this.lager[s])}
  this.sofort=2;this.takt=this.planT=this.belegT=0;this.nah=null},
 // Das Lager von s ist ein anderes geworden (mitlager.js): Leute und Begegnung fangen neu an
 umzug(s){if(!this.lager[s])return;for(const P of[...this.lager[s].menschen.values()])this.leute.weg(P);if(this.nah===this.lager[s])this.nah=null;this.begegnung[s]?.ende();this.lager[s]=new Stammlager(this.ctx.S,this.ctx.S.Orte.lager[s]);this.begegnung[s]=new Begegnung(this,this.lager[s]);this.planT=0;this.sofort=Math.max(this.sofort,1)},
 ruesteVor(p){const{S,St}=this.ctx,L=STAEMME.filter(s=>!this.bereit.has(s)&&(weit(S.Orte.lager[s],p)<VORAB||St.v5.zuege.some(z=>z.von===s&&z.ziel==='clan')));if(!L.length)return;for(const s of L)this.bereit.add(s);bereiteVor(S,L.flatMap(s=>St.leute(s)))},
 ab(){for(const P of[...this.leute.M.values()])this.leute.weg(P);this.leere()},
 leere(){
  this.leute?.leer();this.gaeste?.leer();
  this.lager={};this.begegnung={};this.nah=null;this.rufe=[];
  if(this.el){this.el.innerHTML='';this.band.hidden=true}},
 zeit(h,sprung){
  if(!sprung)return;
  // im Schlaf ist jeder dorthin gegangen, wo er jetzt hingehoert
  this.sofort=2;this.planT=0;
  for(const B of Object.values(this.begegnung))B.ende();
  this.gaeste.springe()},

 // ---------- je Bild ----------
 schritt(dt){
  const{J,Lb}=this.ctx;
  this.leute.schritt(dt);
  this.sofort-=dt;
  if((this.takt-=dt)<=0){this.takt=.25;this.viertel(.25)}
  this.gaeste.schritt(dt);
  if(this.nah&&(this.belegT-=dt)<=0){
   this.belegT=this.sofort>0?0:.12;
   this.leute.belege(this.nah,this.nah.leute,this.d,this.sofort>0)}
  // die kurze Verzoegerung, mit der einer nach dem anderen winkt
  for(const P of this.leute.M.values())if(P.grussAb!=null&&(P.grussAb-=dt)<=0){P.grussAb=null;P.gruss=1.6}
  const r=Lb.rede?.P;
  if(r?.fremd&&(r.t.fall||r.d.tot||J.leben<=0))Lb.schluss(1)},
 viertel(dt){
  const{J,S,St}=this.ctx,p=S.Orte.ort();
  this.ruesteVor(p);
  let H=null,d=1e9;
  for(const s of STAEMME){const q=this.lager[s];if(!q)continue;/* nach leere() stehen keine Lager */const e=weit(q,p);if(e<d){d=e;H=q}}
  // in der Hoehle ist der Spieler fuer alle draussen fort
  if(d>REICHT||S.Orte.innen){if(this.nah){this.leute.belege(this.nah,[],1e9);this.begegnung[this.nah.id].ende();this.nah=null}return}
  if(!H.bereit()){
   if(H.menschen.size&&H.L.n===2)for(const P of[...H.menschen.values()])if(!P.geht)this.leute.hinaus(P,H);
   return}
  if(this.nah&&this.nah!==H)this.leute.belege(this.nah,[],1e9);
  this.nah=H;this.d=d;
  H.leute=this.daheim(H.id);
  const B=this.begegnung[H.id];
  B.schritt(dt,d);
  if((this.planT-=dt)<=0||B.rueckzug!==this.rueck){
   this.planT=1.5;this.rueck=B.rueckzug;
   const U=S.Uhr;
   this.leute.plane(H,{leute:H.leute,anfuehrer:St.anfuehrer(H.id)?.id,tag:U.tag,stunde:U.stunde,regen:U.w[1]>.45,kalt:U.w[3]>.35,rueckzug:B.rueckzug});
   if(this.sofort>0)this.leute.richte(H)}},
 // Wer gerade in seinem Lager ist: nicht auf einem Zug, nicht zu Besuch, nicht als Gast vor dem Tor
 daheim(s){
  const{St}=this.ctx,v=this.ctx.v5(),weg=St.unterwegs();
  for(const id of this.ctx.S.mitFort?.keys()||[])weg.add(id);// fuehrt gerade ein anderer Spieler (mitgeher.js)
  for(const k of v.kaempfe)if(!(k.art==='lager'&&k.b===s))for(const id of[...k.A,...k.B])if(!this.leute.von(id))weg.add(id);
  // Saeuglinge schlafen im Zelt: als eigene Figur saessen sie wie ein grosses Kind allein am Feuer
  return St.leute(s).filter(d=>stufe(d)!=='saeugling'&&d.nieder==null&&!istDu(d.id)&&!weg.has(d.id)&&d.id!==v.gast?.id&&!St.zuBesuch(d.id)&&!this.ctx.W.seefahrer?.fort(d.id))},
 // der Kampf, der gerade in oder vor diesem Lager laeuft
 kampfHier(H){
  return this.ctx.v5().kaempfe.find(k=>k.art==='lager'?k.b===H.id:(k.a===H.id||k.b===H.id)&&Math.hypot(k.ort[0]-H.x,k.ort[1]-H.z)<70)||null},
 // jemanden aus dem Zelt holen; null, wenn in diesem Augenblick kein Koerper geht
 wecke(H,d){
  const z=H.ort(H.zelt(d.id)),P=this.leute.hole(d,H,H.x+z.tuer[0],H.z+z.tuer[1],z.yaw+Math.PI);
  if(!P)return null;
  P.soll={ort:H.zelt(d.id),tat:'schlaf'};P.ziel=P.soll;P.ort=z;P.zu='drin';P.zeig(false);
  return P},
 // kann der Spieler sehen, wie hier jemand auftaucht oder verschwindet?
 ungesehen(p,ab=UNGESEHEN){
  const C=this.ctx.S.K.C,x=p.x-C.position.x,z=p.z-C.position.z,d=Math.hypot(x,z);
  if(this.sofort>0||d>175)return true;
  C.getWorldDirection(_p);
  const vorn=(x*_p.x+z*_p.z)/(d*Math.hypot(_p.x,_p.z)+1e-6);
  return d>(vorn>.35?ab:22)},

 // ---------- Kampf ----------
 // die Bewohner gehen auf den Spieler los; den Kampf fuehrt der Teil krieger
 greift(s,traf){return!!this.ctx.Kr?.greift(s,traf)},
 getroffen(P,n,von){
  const{J,St,S}=this.ctx,s=P.heim.id in this.lager?P.heim.id:P.d.stamm;
  P.d.leben=Math.max(1,Math.round(P.huelle.leben));
  S.ton.spiel('schmerz_'+P.d.w,.7,P.p);
  if(von!==J)return;
  this.aendere(P.d.stamm,0,()=>St.angriff(P.d.stamm));
  if(this.ctx.Lb.rede?.P.fremd)this.ctx.Lb.schluss(1);
  this.gaeste.erschrick();
  const H=this.lager[s];
  if(H&&!this.kampfHier(H)&&!this.greift(s,true))this.begegnung[s].setze('versteckt')},
 faellt(P,von){
  const{J,St,S}=this.ctx,wer=von===J?'du':von?.d?.id||von?.art||null;
  S.ton.spiel('nieder_'+P.d.w,.9,P.p);
  const grund=von&&von!==J&&!von.d?'tier':'kampf';
  if(St.mensch(P.d.stamm))St.nieder(P.d.id,grund,wer);else St.tod(P.d.id,grund,wer)},

 // ---------- Beziehung ----------
 // Beziehung aendern und sagen, was es bewirkt hat. tu: eigene Aenderung statt n
 aendere(s,n,tu){
  const{St,meldung}=this.ctx,vor=St.bez('clan',s);
  if(tu)tu();else St.aendere('clan',s,n);
  const d=Math.round(St.bez('clan',s)-vor);
  if(d)meldung(this.t(d>0?'besser':'schlechter',this.stamm(s),Math.abs(d)),d>0?'gut':'boese');
  return d},
 // das laufende Gespraech endet mit einem Satz und ohne weitere Wahl
 brichAb(k){
  const{Lb}=this.ctx,P=Lb.rede?.P;
  if(P?.fremd)Lb.seite(this.t('ende.'+k),[Lb.bald()])},

 // ---------- Rufe ueber den Koepfen ----------
 ruf(P,k,ton){
  if(!P)return;
  const{S,ein}=this.ctx,w=P.d.w==='f'?'f':'m',text=this.zeile('ruf.'+k);
  this.rufe=this.rufe.filter(r=>{if(r.P!==P)return true;r.el.remove();return false});
  const el=document.createElement('p');el.className='fr-ruf'+(ton==='ruf'||ton==='viele'?' fr-laut':'');el.textContent=text;
  this.el.append(el);
  this.rufe.push({P,el,t:RUFDAUER+text.length*.03});
  if(this.rufe.length>3)this.rufe.shift().el.remove();
  const a=STIMME[ton];
  if(a)S.ton.spiel(/^(muehe|kriegsruf)$/.test(a[0])?a[0]+'_'+w:a[0],a[1],P.p,stimmhoehe(P.d))},
 bild(dt){
  const{S,Lb}=this.ctx,C=S.K.C,B=innerWidth,H=innerHeight;
  if(!this.rufe.length&&this.band.hidden&&!this.nah&&!Lb.rede)return;
  this.zeigBand();
  for(const r of[...this.rufe]){
   r.t-=dt;
   const{P,el}=r;
   if(r.t<=0||P.t.weit||P.d.tot||!this.ctx.jagd()){el.remove();this.rufe.splice(this.rufe.indexOf(r),1);continue}
   _p.copy(P.p);_p.y+=(P.hoehe||0)+(P.t.sitzW>.5?1.5:2.05)*P.o.gr;
   const hinten=C.getWorldDirection(_q).dot(_p)<_q.dot(C.position);
   _p.project(C);
   // Wer ausserhalb des Bildes ruft, steht am Rand, damit man weiss, wohin man schauen soll
   let x=(_p.x*.5+.5)*B,y=(.5-_p.y*.5)*H;
   if(hinten){x=x<B/2?B:0;y=H*.4}
   const rand=Math.min(170,B*.2),aus=x<rand||x>B-rand;
   x=Math.max(rand,Math.min(B-rand,x));
   // nicht auf die Frist und nicht auf die Ziele links oben
   const oben=this.band.hidden?(x<340?168:130):this.bandU+(r.h||=el.offsetHeight)+16;
   y=Math.max(oben,Math.min(H*.62,y));
   el.classList.toggle('fr-aus',hinten||aus);
   el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
   el.style.opacity=Lb.rede?0:Math.min(1,r.t/.5)}
  this.zeigBez()},
 // Frist: wer warnt, was zu tun ist, und wie viel Zeit bleibt
 zeigBand(){
  const B=this.nah&&this.begegnung[this.nah.id],an=!!B&&(B.zu==='geh'||B.zu==='weg'&&B.ganz<20)&&!this.ctx.Lb.rede&&this.ctx.zustand()==='jagd',b=this.band;
  if(b.hidden===an)b.hidden=!an;
  if(!an)return;
  const k=B.zu+B.s+B.lage+Math.ceil(B.zu==='geh'?B.frist:0);
  if(this.bandK!==k){
   this.bandK=k;
   b.classList.toggle('fr-boese',B.zu==='geh');
   // als Kaestchen: sonst liest sich die Taste vor den Sekunden wie eine Zahl
   b.querySelector('span').innerHTML=this.ctx.satz(this.t(B.zu==='weg'?'band.waffe':B.lage==='kuehl'?'band.geh':'band.warnung',this.stamm(B.s),Math.max(0,Math.ceil(B.frist))),geraet()==='maus'?'kbd':'b');
   const z=b.querySelector('.fr-zeichen');
   if(z.dataset.s!==B.s){z.dataset.s=B.s;z.innerHTML=this.zeichen(B.s)}
   this.bandU=b.offsetTop+b.offsetHeight}
  b.querySelector('.strich>i').style.transform=`scaleX(${Math.max(0,B.frist/B.ganz).toFixed(3)})`},
 // Im Gespraech steht neben dem Namen, zu wem jemand gehoert und wie der Stamm zum Spieler steht
 zeigBez(){
  const P=this.ctx.Lb.rede?.P;
  if(!P?.fremd||P.d.stamm==='clan'||P.d.stamm==='fahrende')return;
  const w=document.querySelector('#rede .wer');
  if(w.querySelector('.fr-bez'))return;
  const{St}=this.ctx,s=P.d.stamm,l=St.lage('clan',s),e=document.createElement('span');
  e.className='fr-bez fr-'+l;e.innerHTML=`${St.anfuehrer(s)?.id===P.d.id?`<em>${this.t('fuehrt')}</em>`:''}${this.zeichen(s)} ${this.stamm(s)}${this.ctx.t('v5.zeichen.doppel')}${this.ctx.t('v5.staemme.lage.'+l)}`;
  w.append(e)},
 zeichen(n){return Z[n]||''},

 // ---------- Haken ----------
 suche(p){
  const{J,Lb}=this.ctx,P=this.leute.naechste(J);
  if(P){
   const g=this.redeGrund(P);
   const wer=P,wert=gemeint(J,P,2.6);
   if(!g)return{art:'reden',wer,wert,text:this.ctx.t('tun.reden',this.ctx.name(P.d)),tu:()=>Lb.sprich(P)};
   if(g==='waffe')return{art:'reden',wer,wert,text:this.t('nicht.waffe')}}
  return this.fund(p)},
 redeGrund(P){
  if(P.geht||P.zu==='drin')return'geh';
  const B=this.begegnung[P.heim.id];
  return B?B.redeGrund(P.d):null},
 // verlassenes Lager: Zelt des Anfuehrers, Gestell, Holzstoss
 stellen(s){const O=this.lager[s].orte;return[this.lager[s].L.zelte[0],O.werk,O.holz]},
 fund(p){
  const{St,S,meldung}=this.ctx;
  for(const s of STAEMME){
   const H=this.lager[s];
   if(!H||H.L.n!==2||St.steht(s)||weit(H,p)>24)continue;
   const i=this.stellen(s).findIndex((o,i)=>!St.fundGrund(s,i)&&Math.hypot(H.x+o.x-p.x,H.z+o.z-p.z)<1.9);
   if(i<0)continue;
   return{art:'fund',text:this.t('fund.tun'),halten:1.4,rang:10,tu:()=>{
    const W=St.durchsuche(s,i);
    if(!W)return;
    S.ton.spiel('fund',.5);
    meldung(this.t('fund.da',Object.entries(W).map(([w,n])=>`${n} ${this.ware(w)}`).join(this.ctx.t('v5.zeichen.liste'))),'gut');
    this.ctx.sichern()}}}
  return null},
 ware(w){return this.ctx.t(w==='fisch'?'v5.fremde.mahlzeiten':w==='pfeile'?'v5.fremde.pfeile':/^(fleisch|fell|knochen)$/.test(w)?w:'ding.'+w)},
 gruss(P){return P.fremd?[gruss(this,P)]:null},
 wahl(P,L){if(P.fremd)wahl(this,P,L)},
 blatt:{fremdhandel(el){return tauschBlatt(this,el)}},
 klick(b){return b.dataset.frTausch!==undefined&&tausche(this,b)},
 marken(){
  const{St,S,v5}=this.ctx,p=S.Orte.ort(),o=[];
  for(const s of STAEMME){
   const H=this.lager[s],d=H?weit(H,p):999;
   if(H&&St.steht(s)&&d>MARKE[0]&&d<MARKE[1])o.push({x:H.x,z:H.z,zeichen:s,text:'',farbe:FARBE[St.lage('clan',s)]});
   if(H&&H.L.n===2&&d<45)this.stellen(s).forEach((q,i)=>{if(!St.fundGrund(s,i))o.push({x:H.x+q.x,z:H.z+q.z,zeichen:'',text:'',farbe:'#ffd08a'})})}
  // wer einen Stamm fuehrt, zeigt der Kompass, sobald man danach gefragt hat
  const H=this.nah,a=H&&this.d<45&&St.anfuehrer(H.id),P=a&&this.v.wer[H.id]===a.id&&this.leute.von(a.id);
  if(P&&!P.drin)o.push({x:P.p.x,z:P.p.z,zeichen:'',text:this.ctx.name(a),farbe:'#ffd08a'});
  return[...o,...this.gaeste.marken()]},
 ziele(){
  const B=this.nah&&this.begegnung[this.nah.id];
  if(B?.zu==='geduldet')return[{text:this.t('ziel.geduldet',this.stamm(B.s)),art:'boese'}];
  if(B?.zu==='versteckt')return[{text:this.t('ziel.versteckt',this.stamm(B.s))}];
  return[]},
 gefahr(){
  const B=this.nah&&this.begegnung[this.nah.id];
  if(!B)return[];
  return B.zu==='geh'?[B.lage==='kuehl'?.3:B.lage==='krieg'||B.letzte?.65:.45]:B.zu==='weg'?[.2]:[]},
 // Musik des Stamms, solange man bei ihm willkommen ist
 musik(){
  const B=this.nah&&this.begegnung[this.nah.id];
  return B?.zu==='da'&&this.d<34?['musik_'+(TAFEL[B.s]?.art||B.s)]:[]},/* die acht Staemme im Weiten Land spielen die Weise ihres Grundstamms */
 tippLager(){const k=this.ctx.J.waffe==='fackel'?'ruhig':'lager';this.ctx.tipp('fremd'+k,this.t('tipp.'+k),{gilt:()=>!!this.nah})},
 hoert:{
  tod(d){
   const P=this.leute.von(d.id);
   if(P&&!P.t.fall){this.leute.vergiss(P);if(P.t.weit)this.ctx.S.Ko.weg(P.k);else this.ctx.S.falle(P.t)}},
  // ein Stamm geht fort, waehrend der Spieler in seinem Lager steht
  zerfall(s){
   if(this.ctx.Lb.rede?.P.fremd&&this.ctx.Lb.rede.P.heim.id===s)this.brichAb('zerfall');
   const H=this.lager[s];
   if(H&&this.begegnung[s])this.begegnung[s].ende()},
  neubeginn(s){this.begegnung[s]?.ende()},
  gast(){this.gaeste.neuerGast()},
  neu(d){this.gaeste.angenommen(d)},
  bund(a,b){for(const d of[a,b])this.gaeste.angenommen(d)},
  besuch(){this.ctx.tipp('besuch',this.t(darf(this.ctx.v5(),'handel')?'tipp.besuch':'tipp.besuchNeu',this.ctx.t('v5.rang.name.'+RAENGE[RECHTE.handel].id)),{gilt:()=>{const b=this.ctx.v5().besuch;return!!b?.da&&!b.fort}})},
  besuchGeht(){this.gaeste.abschied()}}};
// Kinder und Frauen etwas hoeher, damit nicht alle gleich klingen
const stimmhoehe=d=>(istErwachsen(d)?1:1.25)*(d.w==='f'?1.06:.96);
