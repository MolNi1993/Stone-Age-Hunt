// Regeln des Tals: haengt die Stammesrechnung (staemme.js, familie.js, rang.js) an das laufende Spiel.
// Gerechnet wird dort. Hier: Wege und Wetter anschliessen, Kunde melden, Zuneigung aus dem Alltag, speichern
import {V5} from './anschluss.js';
import {ALT} from './stammtafel.js';import {WEIT} from './modus.js';
import {alsTeil,kundeText,imSatz,STAEMME,ORTE} from './staemme.js';
import {anlass,gespraech} from './familie.js';
import {Z} from './zeichen.js';
import {stelleAuf} from './wege.js';import {draussen,pfadlaenge} from './pfade.js';
import {wetterArt} from './tag.js';

// ---------- Welche Kunde als Meldung erscheint ----------
// Wert je Art und je Schluessel; ohne Wert steht sie nur in v5.kunde (Blatt der Staemme)
const WERT={gefahr:3,frage:3,rang:3,wichtig:3,kampf:3,gut:2,bez:2,krieg:1,amt:1,gastGeht:1,findelWeg:1,neubeginn:3,kindWeg:3};
const FARBE={gefahr:'boese',gut:'gut',rang:'gut',geeint:'gut',geeintWeit:'gut','bd.hilfe':'boese','bd.allein':'boese','bd.geht.verrat':'boese','ueberfall.clan.sieg':'boese','ueberfall.clan.abwehr':'gut','liegt.beute':'boese'};
const LAGE={'lage.krieg':'boese','lage.feind':'boese','lage.frieden':'gut','lage.bund':'gut'};
// nach einem Zeitsprung ist manches schon vorbei
const NOCH={horn:v=>!!v.alarm,schwer:(v,d)=>d?.wund>0,hungert:v=>v.hungerH>0,anfuehrer:(v,d)=>!!d&&v.staemme[d.stamm]?.anfuehrer===d.id,nieder:(v,d)=>d?.nieder!=null,/* das eigene Kind hat schon seinen Namen: das Blatt dafuer sagte es */geburt:(v,d)=>!d?.eltern?.includes('du')||v.namen.includes(d.id),krank:(v,d)=>d?.krank>0,gast:v=>!!v.gast,findel:v=>!!v.findel};
const ABSTAND=1.6,LESEN=7,HOECHSTENS=5;// Sekunden zwischen zwei Meldungen, Sekunden fuer die Karte mit den Nachbarn, Meldungen nach einem Zeitsprung
const wer=(e,v)=>{const w=e.w.find(w=>typeof w==='string'&&w.startsWith('p:'));return w&&v.leute[w.slice(2)]};
// Tote der eigenen Sippe meldet schon Lb.tod, von Fremden zaehlt nur, wen man kennt
const wert=(e,v)=>e.k.startsWith('tod.')?+(e.art!=='tod'&&wer(e,v)?.kennenAlter!=null):WERT[e.k]||WERT[e.art]||0;
const farbe=e=>FARBE[e.k]||e.w.includes('s:clan')&&LAGE[e.k]||FARBE[e.art]||'';

// S.meidet: so weit bleibt das Wild von einem fremden Lager weg
const BOGEN=34;
// naeher als so viele Meter wechselt ein fremdes Lager nicht vor den Augen des Spielers sein Aussehen
const ZUSEHEN=170;
// so nah an einem fremden Lager stellt das Spiel die Nachbarn vor; ihre erste Warnung kommt erst bei 38 m (fremdnah.js)
const NAHE=120;

const teil={
 name:'regeln',ctx:null,
 kunde:[],warte:0,vor:null,// noch nicht gezeigte Kunde, Sekunden bis zur naechsten Meldung
 speichern:false,
 umbau:false,heile:false,// ein Lager wartet auf seinen Umbau; Schaeden vom Vortag sind geflickt
 bereit(ctx){this.ctx=ctx},
 auf(){
  this.kunde=[];this.warte=0;this.vor=null;
  this.heile=true;this.lager(true)},
 // Ein zerfallener Stamm laesst sein Lager zurueck: kein Feuer mehr, und das Wild kommt wieder.
 // Steht der Spieler gerade dort, verfaellt es (oder steht es wieder), sobald er fort ist
 lager(gleich=false){
  const{S,St}=this.ctx,da=STAEMME.filter(s=>St.steht(s)),p=S.Orte.ort();
  this.umbau=false;
  for(const s of STAEMME){
   const L=S.Orte.lager[s],[x,z]=ORTE[s],soll=!da.includes(s)?2:L.n===1&&!this.heile?1:0;
   if(L.n===soll)continue;
   if(!gleich&&Math.hypot(p.x-x,p.z-z)<ZUSEHEN){this.umbau=true;continue}
   L.zustand(soll)}
  if(!this.umbau)this.heile=false;
  S.meidet=da.map(s=>[...ORTE[s],BOGEN])},
 selten(){
  if(this.umbau)this.lager();
  // Wer zum ersten Mal auf ein fremdes Lager zugeht, erfaehrt vor der ersten Warnung, wer dort lebt
  const{S,Lb,J}=this.ctx,v=this.ctx.v5();
  if(!v.vorgestellt&&Lb.an&&!S.Orte.innen&&this.ctx.zustand()==='jagd'&&ALT.some(s=>this.ctx.St.steht(s)&&Math.hypot(J.p.x-ORTE[s][0],J.p.z-ORTE[s][1])<NAHE))this.stelleVor();
  // Weit draussen: beim ersten Mal sagt eine Karte, wessen Lager das ist
  const X=this.ctx.St.buende;
  if(X&&Lb.an&&!S.Orte.innen&&this.ctx.zustand()==='jagd')for(const s of STAEMME)if(!X.kennt(s)&&this.ctx.St.steht(s)&&Math.hypot(J.p.x-ORTE[s][0],J.p.z-ORTE[s][1])<NAHE*1.6){X.entdecke(s);const{t}=this.ctx;this.ctx.karte(t('v5.staemme.name.'+s),`<span class="nachbarn"><span>${Z[s]}<span>${t('v5.staemme.wesen.'+s)}</span></span></span>`,7000);S.ton.spiel('fund',.4);this.ctx.D?.ep?.(15);this.merke();break}},
 // was gestern zerstoert wurde, ist am naechsten Tag geflickt
 tag(){this.heile=this.umbau=true},
 ab(){this.kunde=[]},
 // Bevor die erste Kunde von Fremden kommt, sagt eine Karte, wer noch im Tal lebt. Mehr ueber sie steht im Blatt der Staemme
 stelleVor(){
  const{t,St,karte}=this.ctx;
  this.ctx.v5().vorgestellt=1;this.vor={t:0,alt:0};
  karte(t('v5.staemme.nachbarn.titel'),`<span class="nachbarn">${ALT.filter(s=>St.steht(s)).map(s=>`<span>${Z[s]}<span><b>${t('v5.staemme.name.'+s)}</b> ${t('v5.staemme.nachbarn.'+s)}</span></span>`).join('')}${WEIT?`<span><i></i><span>${t('v5.staemme.bund.weitere')}</span></span>`:''}</span>`,LESEN*1000+1500,'ruhig')},
 // Neuigkeiten warten, bis die Karte mit den Nachbarn da war und gelesen ist, auch wenn sie erst hinter einer anderen an die Reihe kommt. Gefahr wartet nicht
 liest(echt){
  const V=this.vor;if(!V)return false;
  const an=!!document.querySelector('#karte1.an .nachbarn');V.alt+=echt;if(an)V.t+=echt;
  // nach weniger als 2,5 s verdraengt: dann kommt sie noch einmal (anzeige.js)
  if(V.t>LESEN||!an&&V.t>2.5||V.alt>40)this.vor=null;
  return!!this.vor&&this.kunde[0]?.art!=='gefahr'},
 schritt(dt,echt){
  const liest=this.liest(echt);
  if((this.warte-=echt)>0||!this.kunde.length)return;
  const v=this.ctx.v5();
  if(!v.vorgestellt&&this.kunde[0].art!=='gefahr'&&this.kunde[0].w.some(w=>STAEMME.includes(String(w).slice(2)))){this.stelleVor();return}
  if(liest)return;
  const e=this.kunde.shift();
  if(NOCH[e.k]&&!NOCH[e.k](v,wer(e,v)))return;
  this.zeige(e);this.warte=ABSTAND},
 zeige(e){
  const{t}=this.ctx;
  this.ctx.meldung(kundeText(e,t,this.ctx.v5(),this.ctx.name),farbe(e));
  // Horn, Kette und Karte des neuen Rangs gehoeren zur Feier am Feuer (feste5.js)
 },
 // laeuft nach der Stammesrechnung desselben Zeitschritts
 zeit(h,sprung){
  const{S,St}=this.ctx,v=this.ctx.v5();
  // Wer die Uhr stellt, statt Zeit vergehen zu lassen, verschiebt das Tal mit. Steht die Rechnung nach Fehlern still, bleibt sie stehen
  if(!V5.zu('staemme','zeit')&&Math.abs(S.Uhr.zeit-St.jetzt)>.2)St.stelle(S.Uhr.tag,S.Uhr.stunde);
  if(sprung){
   const L=this.kunde.filter(e=>!NOCH[e.k]||NOCH[e.k](v,wer(e,v))).sort((a,b)=>wert(b,v)-wert(a,v)).slice(0,HOECHSTENS);
   this.kunde=L.sort((a,b)=>a.n-b.n);this.warte=1;
   // im Schlaf darf sich alles aendern
   if(this.umbau)this.lager(true)}
  if(this.speichern){this.speichern=false;this.ctx.sichern()}},
 // Lb.selten schreibt die Zielanzeige alle .5 s neu, so laeuft der Countdown
 ziele(){
  const{St,t}=this.ctx,a=this.ctx.v5().alarm,h=!a&&St.hungert();
  if(h)return[{text:t('v5.staemme.alarm.hunger',this.ctx.name(h)),art:'boese'}];
  const H=this.ctx.v5().hilferuf;
  if(!a)return H?[{text:t('v5.staemme.bund.ziel',t('v5.staemme.name.'+H.von)),art:'boese'}]:[];
  const n=Math.ceil(St.alarmRest()),L=[{text:imSatz(t,n<=0&&this.ctx.W.wall?.zu('clan')?this.ctx.v5().wall?.clan?.hat.mauer?'v8.wall.davorM':'v8.wall.davor':n>0&&this.ctx.v5().zuege.some(z=>z.id===a.zug&&z.wasser)?'v8.see.alarm':'v5.staemme.alarm.'+(n>0?'text':'da'),a.von,n),art:'boese',frist:n>0}];
  if(a.helfer.length)L.push({text:t('v5.staemme.alarm.hilfe'),art:'gut'});
  return L},
 // Mitten in der Rechnung erst am Ende des Zeitschritts, sonst sofort
 merke(){if(this.ctx.St.rechnet)this.speichern=true;else this.ctx.sichern()},
 hoert:{
  // ein Teil des Spiels steht nach vielen Fehlern still, siehe anschluss.js: einmal sagen
  aus(){if(this.gesagt)return;this.gesagt=true;this.ctx.meldung(this.ctx.t('v5.staemme.stockt'),'boese')},
  tod(){this.merke()},
  kunde(e){
   if(!wert(e,this.ctx.v5()))return;
   // Gefahr draengt sich vor
   if(e.art==='gefahr'){this.kunde.unshift(e);this.warte=0}else this.kunde.push(e)},
  alarm(){this.ctx.S.ton.spiel('horn_alarm',1);this.merke()},
  geburt(){this.merke()},bund(){this.merke()},erwachsen(){this.merke()},neu(){this.merke()},
  aufstieg(){this.merke()},zerfall(){this.lager(this.ctx.St.sprung);this.merke()},neubeginn(){this.lager(this.ctx.St.sprung);this.merke()},geeint(){this.merke()},kampfende(){this.merke()},
  gespraech(d){gespraech(this.ctx.v5(),d.id)},
  // gemeinsame Beute, im offenen Tal wie auf den grossen Jagden
  erlegt(e){if(e.art!=='klein')for(const P of this.ctx.Si.L)if(P.folge)anlass(this.ctx.v5(),P.name,'jagd')}}};

const WEGE=new Map;
// Vor V5.bereit rufen. Setzt ctx.St; Teile, die es schon in bereit brauchen, melden sich danach
export function regeln(){
 const W=()=>V5.ctx.W;
 V5.melde(alsTeil(V5,{
  // Wen ein Stamm ueberfaellt, haengt an der Laenge aller Wege: im Weiten Land steht sie in pfade.js. Den Weg selbst sucht erst, wer ihn geht
  pfad(a,b){const suche=()=>W().wegTal(a,b),l=WEIT&&draussen(a,b)?pfadlaenge(a,b):null;if(!l){const w=suche();return w&&{laenge:w.laenge,ort:s=>stelleAuf(w,s)}}
   return{laenge:l,ort(s){const k=a+'>'+b;let w=WEGE.get(k);if(!w)WEGE.set(k,w=suche()||{laenge:l,p:[ORTE[a],ORTE[b]].map(q=>[q[0],q[1]])});return stelleAuf(w,s*w.laenge/l)}}},
  wasser:z=>W().seefahrer?.raubt(z)||false,wasserweg:von=>W().seefahrer?.raubweg(von)||null,
  wall:k=>W().wall?.wert(k)||0,warnung:id=>W().wall?.warnung(id)||0,
  kalt:n=>[0,1,2,3].some(q=>wetterArt((n-1)*4+q)==='schnee')}));
 V5.melde(teil)}
