// Die Welt als Rechnung: fremde Staemme (stammtafel.js: drei im Tal, elf im Weiten Land), Beziehungen, Tageslauf, Kriegszuege, Ueberfaelle, Kaempfe, Kunde.
// Ohne three.js und ohne DOM, laeuft in node. Alles, was zaehlt, steht in v5 und uebersteht JSON
import {wuerfel,istErwachsen,nachfolge,neuePerson,dienste,istDu} from './personen.js';
import * as F from './familie.js';
import * as R from './rang.js';import {faktor,verschiebe} from './segen.js';
import {TAFEL,FREMDE,ORTE,TAUSCH,GRUENDER,BEZ_ANFANG,BEZ_RUHE,BEZ_NEU,artVon} from './stammtafel.js';import {WEIT} from './modus.js';import {ruhe} from './treffplan.js';import {pfadlaenge} from './pfade.js';import {Buende} from './buende.js';

export const STAEMME=FREMDE,PARTEIEN=['clan',...STAEMME];
export const TAKT=.1,STUNDE=70;// Stunden je Rechenschritt, echte Sekunden je Spielstunde
export {ORTE,TAUSCH,artVon};
// Fusswege, gemessen: im Tal hier, draussen aus pfade.js
const FUSSWEG={'clan|raben':458,'baeren|clan':394,'clan|otter':509,'baeren|raben':634,'otter|raben':933,'baeren|otter':861};
export const fussweg=(a,b)=>FUSSWEG[paar(a,b)]??=pfadlaenge(a,b)??Math.round(Math.hypot(ORTE[a][0]-ORTE[b][0],ORTE[a][1]-ORTE[b][1])*1.3);

// Wesen je Stamm, siehe stammtafel.js
export const WESEN=Object.fromEntries(PARTEIEN.map(s=>[s,TAFEL[s].wesen]));

export const TAL={
 morgen:6,abend:20,
 // Beziehungen: Anfang je Paar, Ruhelage (dorthin zieht es ohne Zutun zurueck), Drift je Tag
 bez:BEZ_ANFANG,
 ruhelage:BEZ_RUHE,
 drift:1.2,driftClan:.35,krieg:-60,feind:-20,frieden:20,bund:60,
 muede:4,muedeJeTag:.12,friedenChance:.22,ruhe:7,// ab so vielen Toten wird Frieden moeglich, danach Tage Ruhe
 // Kriegszug
 lustKrieg:.46,lustFeind:.28,lustHunger:.05,schonung:.8,pause:2,mindest:3,groesse:[3,5],leben:70,tempo:224,heimwaerts:.8,
 treffen:45,dauer:.5,echtBis:4,
 abTag:4,abstand:3,geholt:6,horn:40,frueh:10,frueheZahl:3,sicht:220,
 // Wer beim ersten Ueberfall auf das Lager liegen bleibt, stirbt nicht: so wenig Leben bleibt, so viele Tage liegt er, bis dahin heilt er nur so weit
 wundLeben:12,wundTage:3,wundHoechst:45,
 // Ueberfall auf den Clan: bis zu diesem Rang hoechstens so viele; ab so vielen eigenen Kaempfern kommt einer mehr und niemand bleibt daheim
 jungBis:3,jungZahl:4,grossAb:8,vieleAb:22,riesigAb:45,anteil:.6,
 // Kampf
 runden:12,schaden:[16,50],kraft:[.7,.6],deckung:.85,daheim:.72,flucht:25,ergibt:.25,halt:.5,letzte:2,stirbt:.68,rest:12,heiler:.6,frist:90,hilfe:34,gerettet:35,
 beute:.35,beuteMax:12,streit:3,streitTot:2,
 // Alltag der Staemme
 vorrat:26,vorratMax:60,satt:20,ernte:[1.0,1.9],kalt:.7,altErnte:.6,kindIsst:.5,stimmung:.6,
 hungerTage:3,hungerTod:.18,clanWarnung:44,clanHunger:72,clanHungerTod:.25,clanHungerPause:6,clanRest:4,
 // Krankheit und Alter
 krank:.045,krankMild:.004,krankTage:5,krankSchaden:11,altKrank:1.8,heilJeStunde:1.3,altAb:62,altTod:.04,altMehr:.02,altSchonfrist:6,
 // Zulauf
 wanderer:.2,heirat:.14,heiratKind:8,wandererClan:.16,wandererAb:3,leerTage:2,ueberlaeufer:.10,gastStunden:30,gastPlatz:3,gastVorrat:20,gabe:.10,
 schonzeit:12,// bis dahin bekommt ein Stamm mit nur einem Erwachsenen sicher Zulauf, statt zu zerfallen
 // Umgang mit dem Spieler
 angriff:-40,verschont:10,grausam:-25,handel:2,handelTag:3,friedenAb:-35,friedenAuf:30,bundAb:45,bundAuf:70,friedenZaehlt:10,helfer:2,willig:25,gabeFeind:.75,gabeKrieg:.5,friedenAlle:35,ernst:60,
 // Neubeginn eines zerfallenen Stamms: Tage bis dahin, Anfang der Beziehungen (sonst gilt TAL.bez)
 neubeginn:[12,18],neuBez:BEZ_NEU,
 // Besuch im Lager des Spielers: Aussicht je Tag, Stunden der Ankunft und des Bleibens
 besuch:{otter:.24,sonst:.13},besuchAb:3,besuchZeit:[10,15],besuchDauer:[3,5],besuchPause:2,besuchGut:2,
 // Um Gnade bittet ein Stamm, der gegen den Clan verlor und so wenige Erwachsene hat: neue Beziehung, Gabe aus dem Vorrat, Tage Abstand
 gnadeAb:4,gnade:-8,gnadeGabe:8,gnadeAlle:12,
 kunde:60};

// Was in einem verlassenen Lager noch liegt: Zelt des Anfuehrers, Gestell, Holzstoss; [Ware, mindestens, hoechstens]
export const FUND=[[['fell',1,2],['schmuck',1,1]],[['pfeile',2,5],['knochen',1,3]],[['harz',1,2],['stein',1,2]]];
// Waren in einer Nachricht: nur Bekanntes in kleinen Mengen
const waren=x=>{const L=x&&typeof x==='object'?Object.entries(x).filter(([w,n])=>(/^(fisch|pfeile)$/.test(w)||Object.values(GABEN).some(g=>w in g.gib)||Object.values(TAUSCH).some(T=>T.some(a=>w in a.gib)))&&Number.isInteger(n)&&n>0&&n<=40).slice(0,4):[];return L.length?Object.fromEntries(L):null};
export const GABEN={fleisch:{gib:{fleisch:3},n:9},fell:{gib:{fell:2},n:9},kraut:{gib:{kraut:4},n:8},schmuck:{gib:{schmuck:1},n:12}};

// Wer ueber den Pass kommt: Geschlecht, Alter von, Amt, Partner, Eltern; der erste fuehrt
const NEULINGE=[['f',36,'kampf',1],['m',38,'jagd',0],['m',25,'kampf',3],['f',23,'kampf',2],['m',29,'kampf'],['f',54,'heilkunde'],['m',8,null,,[0,1]],['f',5,null,,[2,3]]];

const AEMTER=['heilkunde','steinschlag','jagd','feuer','kampf','sammeln'];
export const GRUENDE=['kampf','tier','jagd','hunger','krankheit','alter'];
// Ueberfall auf das Lager der Sippe, gerechnet; mit Koerpern gilt dasselbe in gefecht.js. Ein grosses Lager gewinnt nicht von selbst: Stehen viele gegen wenige,
// treffen die Verteidiger schwaecher (zaeh, mindestens so viel) und die Angreifer haerter (wut). Je Schwierigkeit: hieb der Angreifer; ab welchem Anteil der Mut wankt (halt).
// ohne: Mutprobe, wenn der Spieler im Kampf faellt (Mut mal so viel). folge: Kaempft jemand mit, den der Spieler zur Nachfolge bestimmt hat,
// haben alle mehr Mut, treffen haerter (kraft), halten laenger aus (halt) und bestehen diese Probe fast immer
export const WACHT={zaeh:.55,wut:.8,hieb:[.8,1,1.1],halt:[.5,.6,.65],ohne:.8,folge:{mut:.15,kraft:1.08,halt:.75,ohne:1.1}};
export const paar=(a,b)=>a<b?a+'|'+b:b+'|'+a;
export const lage=n=>n<TAL.krieg?'krieg':n<TAL.feind?'feind':n<=TAL.frieden?'kuehl':n<=TAL.bund?'frieden':'bund';
const kl=(x,a,b)=>Math.max(a,Math.min(b,x));
// hilft(d): darf die Rechnung einen Liegenden der Sippe retten lassen? Im laufenden Bild macht das krieger.js. gefallen(): liegt der Spieler bewusstlos?
// Alltag anderer Staemme, der im Weiten Land nicht in die Kunde kommt
// Was der Gastgeber den anderen Spielern weitersagt; Kaempfe melden sie sich selbst (folgen)
const WELTKUNDE=/^(waffenruhe|lage\.|zerfall|zuflucht|neubeginn|bd\.(neu|dazu|geht|aus)|siedlung\.(fremd|gefallen))/;
const ALLTAG=/^(geburt|paar|erwachsen|adoption|krank|tod|heirat|wechsel|zulauf|zuzug|anfuehrer|gesund|wandert)/;
const VORGABE={pfad:null,grad:()=>1,hilft:()=>true,gefallen:()=>false,vorrat:()=>40,nimm(){},lege(){},jeTag:()=>6,stufe:()=>2,salbe:()=>0,nimmSalbe:()=>false,hab:()=>0,gib(){},kalt:null,jagd:()=>false,ruf(){},wall:()=>0,warnung:()=>0,nur:false};
// Felder, die nur diese drei Dateien brauchen; Personen und Vertrag kennen sie nicht
const FELDER=()=>({takt:0,rest:0,nr:1,kaempfe:[],muede:{},ruhe:{},hungerH:0,hungerTot:0,findel:null,gast:null,geeint:null,letzterUeberfall:0,gepluendert:0,gemahnt:0,leerSeit:null,heute:null,trauer:0,kindPause:0,nachfolger:null,gruendung:0,besuch:null,besuchZuletzt:0});

export class Staemme{
 // U: Verbindung zum Lager des Spielers, siehe VORGABE; ruf(name,...) bekommt alle Ereignisse
 constructor(v5,U={},alt=null){
  this.v5=v5;this.U={...VORGABE,...U};this.sprung=false;this.rechnet=false;this.wege={};this.vAlt=null;this.h=0;this.vorn={};
  const leer=FELDER();
  for(const k in leer)v5[k]??=leer[k];
  if(!v5.gruendung)this.gruende(alt);
  else for(const s of STAEMME)if(v5.staemme[s]?.tief===undefined)this.besiedle(s);// ein Stand aus der Zeit, als es diesen Stamm noch nicht gab
  this.buende=WEIT?new Buende(this):null;// feste Buendnisse gibt es nur im Weiten Land
  if(this.welt)this.ohneKoerper();
  for(const s of STAEMME)this.vorn[s]=v5.staemme[s].anfuehrer}
 // ---------- Clan gegen Clan (gegeneinander.md) ----------
 // Jeder Browser nennt den eigenen Clan 'clan'. v5.sitze gibt es nur, wenn andere Spieler eigene Staemme fuehren; ohne ist alles wie immer.
 // Ein Gast (U.nur) rechnet nur seinen Clan, der Gastgeber alles andere
 get welt(){return!this.U.nur}
 // fuehrt den Stamm ein Mensch?
 mensch(s){return s==='clan'||!!this.v5.sitze?.[s]}
 // ein Mensch, der gerade nicht da ist: Seinem Clan geschieht nichts
 // Der Spieler ist fort: Sein Clan ruht. Zuege gegen ihn kehren um, seine eigenen kommen heim
 ruhe(S){
  const v=this.v5,q=v.sitze?.[S];if(S==='clan'||!q||q.fort)return false;q.fort=this.tag;
  // Wen ein Spieler selbst fuehrt, der kehrt um, wann er will
  for(const z of[...v.zuege])if((z.von===S||z.ziel===S&&!z.spieler)&&z.zu!=='heim'&&z.zu!=='kampf')z.spieler?this.loese(z):this.kehrt(z,z.zu==='wacht'?z.strecke:null);
  return true}
 ruht(s){return s!=='clan'&&!!this.v5.sitze?.[s]?.fort}
 mein(s){return s==='clan'||!this.U.nur&&!this.v5.sitze?.[s]}
 // was der Clan s fuer sich hat, soweit dieser Browser es kennt
 eigen(s){return s==='clan'?this.v5:this.v5.sitze?.[s]?.eigen?.v5||{}}
 kennung(a){return a+this.v5.nr+++(this.v5.zusatz||'')}
 // die anderen Spieler, die gerade da sind
 fern(){return Object.keys(this.v5.sitze||{}).filter(s=>s!=='clan'&&!this.v5.sitze[s].fort)}
 // Gastgeber an den Spieler auf dem Sitz s, Gast an den Gastgeber: die Gegenseite ruft hoert(was,...)
 sag(s,was,...a){this.ruf('sag',s,was,a)}
 bitte(was,...a){this.ruf('bitte',was,a)}
 // ---------- Spieler untereinander ----------
 // Frieden und Buendnis bietet man an, es gilt erst mit dem Ja des anderen. v5.antraege gehoert dem eigenen Clan: {s,art,ein,tag}, ein: kam vom anderen
 antrag(s,ein=0){return(this.v5.antraege||[]).find(q=>q.s===s&&!!q.ein===!!ein)||null}
 ohneAntrag(s,ein=0){const v=this.v5;if(v.antraege)v.antraege=v.antraege.filter(q=>q.s!==s||!!q.ein!==!!ein)}
 merkeAntrag(s,art,ein){this.ohneAntrag(s,ein);(this.v5.antraege??=[]).push({s,art,ein,tag:this.tag})}
 antragGrund(s,art){
  if(s==='clan'||!this.mensch(s)||this.ruht(s))return'vorbei';
  if(art==='frieden')return this.bez('clan',s)>TAL.frieden?'schon':null;
  return this.verbuendet(s)?'schon':this.buende?.grund('clan',s)||null}
 biete(s,art){
  const g=this.antragGrund(s,art);if(g)return g;
  if(this.antrag(s,1)?.art===art){this.antworte(s,1);return null}
  this.merkeAntrag(s,art,0);
  if(this.welt)this.sag(s,'antrag','clan',art);else this.bitte('antrag',s,art);
  return null}
 antworte(s,ja){
  const q=this.antrag(s,1);if(!q)return;this.ohneAntrag(s,1);
  if(!this.welt)return void this.bitte('antwort',s,q.art,ja?1:0);
  const r=ja&&this.besiegle('clan',s,q.art)?1:0;if(r)this.ohneAntrag(s);this.sag(s,'antwort','clan',q.art,r);this.ruf('antwort',s,q.art,r,1)}
 antragVon(s,art){
  if(s==='clan'||!this.mensch(s)||!/^(frieden|bund)$/.test(art))return;const auch=this.antrag(s)?.art===art;this.merkeAntrag(s,art,1);
  if(auch)this.antworte(s,1);else this.ruf('antrag',s,art)}
 antwortVon(s,art,r,selbst=0){this.ohneAntrag(s);if(r)this.ohneAntrag(s,1);this.ruf('antwort',s,art,r,selbst)}
 gilt(a,b,art){return art==='bund'?!!this.buende?.eins(a,b):this.bez(a,b)>TAL.frieden}
 // Nur beim Gastgeber: Was gegeneinander unterwegs ist, kehrt um
 besiegle(a,b,art){
  if(art==='bund'){if(!this.buende||this.buende.grund(a,b)||!this.buende.schliesse(a,b))return false}
  else this.setze(a,b,Math.max(this.bez(a,b),TAL.friedenAuf));
  for(const z of[...this.v5.zuege])if((z.von===a&&z.ziel===b||z.von===b&&z.ziel===a)&&!/^(heim|kampf)$/.test(z.zu)){if(z.spieler)z.gekaempft=1;else this.kehrt(z)}
  return true}
 // Was man einem anderen Spieler schenkt oder zum Tausch gibt, kommt in seinem Lager an
 schicke(s,gib){if(this.welt)this.sag(s,'ware','clan',gib);else this.bitte('ware',s,gib)}
 nimmWare(s,gib){for(const w in gib)w==='fisch'?this.U.lege(gib[w]):this.U.gib(w,gib[w]);this.ruf('ware',s,gib)}
 // Beute eines Zugs kommt daheim an
 bringt(s,n){
  if(!n)return;
  if(s==='clan')this.U.lege(n);
  else if(this.mensch(s))this.sag(s,'beute',n);
  else{const S=this.v5.staemme[s];S.vorrat=Math.min(TAL.vorratMax,S.vorrat+n)}}
 // Nachricht der Gegenseite, schon auf die eigene Sicht gedreht. s: von welchem Sitz (nur beim Gastgeber)
 hoert(was,a,s=null){
  const v=this.v5;
  if(/^(antrag|antwort|ware)$/.test(was)){
   if(!this.welt){const[z,x,r,selbst]=a;if(was==='antrag')this.antragVon(z,x);else if(was==='antwort')this.antwortVon(z,x,r,selbst);else{const g=waren(x);if(g)this.nimmWare(z,g)}return null}
   const[z,x,ja]=a;if(!this.mensch(s)||z===s||!this.mensch(z)||this.ruht(z))return null;
   if(was==='ware'){const g=waren(x);if(g){if(z==='clan')this.nimmWare(s,g);else this.sag(z,'ware',s,g)}return null}
   if(!/^(frieden|bund)$/.test(x))return null;
   if(was==='antrag'){if(z==='clan')this.antragVon(s,x);else this.sag(z,'antrag',s,x);return null}
   // ein Ja zaehlt nur, wenn es wirklich angeboten war
   if(!(this.eigen(z).antraege||[]).some(q=>q.s===s&&!q.ein&&q.art===x)||this.gilt(z,s,x))return null;
   const r=ja&&this.besiegle(z,s,x)?1:0;
   this.sag(s,'antwort',z,x,r,1);if(z==='clan')this.antwortVon(s,x,r);else this.sag(z,'antwort',s,x,r);
   return null}
  if(this.welt){
   if(was==='kampf'){
    const k=a[0],ids=L=>(Array.isArray(L)?L:[]).filter(id=>typeof id==='string'&&!!v.leute[id]).slice(0,60);
    if(!k||!this.mensch(s)||k.a!==s&&k.b!==s||!PARTEIEN.includes(k.a)||!PARTEIEN.includes(k.b)||k.a===k.b||!Array.isArray(k.ort)||!k.ort.slice(0,2).every(Number.isFinite))return null;
    const z=v.zuege.find(z=>z.id===k.zug&&z.von===s),g=this.gebiete?.ort(k.gebiet);
    if(k.art==='lager'){
     if(k.a!==s||!z||!this.steht(k.b)||this.ruht(k.b)){if(z?.spieler)z.zu='spieler';else if(z)this.kehrt(z,z.strecke);return null}
     for(const x of v.kaempfe.filter(x=>x.art==='lager'&&x.b===k.b))this.fertig(x.id,this.rechne(x))}
    else if(k.b!==s||!g||!/^(welle|sturm|angriff)$/.test(k.wie)||v.kaempfe.some(x=>x.gebiet===g.id))return null;
    return this.beginne({art:k.art==='lager'?'lager':'feld',a:k.a,b:k.b,A:ids(k.A),B:ids(k.B),zug:z?.id??null,zug2:null,ort:[k.ort[0],k.ort[1]],...g&&k.art!=='lager'?{gebiet:g.id,wie:k.wie}:{},...z?.erster&&k.art==='lager'&&this.mensch(k.b)?{erster:1}:{},...k.traf?{traf:1}:{}})}
   return null}
  if(was==='beute')this.U.lege(kl(+a[0]||0,0,99));
  else if(was==='kampfende'){const[k,e,erg]=a;erg.kampf=k;this.folgen(k,e,erg);this.gebiete?.ende(erg);this.ruf('kampfende',erg,e)}
  else if(was==='kunde')this.fremdeKunde(...a);
  return null}
 // Neues aus der Welt, vom Gastgeber gemeldet: Die Woerter haengen davon ab, wen es betrifft
 fremdeKunde(k,w,art){
  const wir=w.includes('s:clan');
  if(k==='siedlung.gefallen'){if(w[1]==='s:clan')[k,art]=['siedlung.verloren','tod'];else if(w[2]==='s:clan')[k,art]=['siedlung.erobert','gut']}
  else if(k==='zuflucht'&&wir)art='gut';
  else if(k.startsWith('tod.'))art=wir?'tod':'';
  else if(k.startsWith('bd.')&&this.buende?.von('clan')&&w.some(x=>this.nahesteht(x)))art='wichtig';
  this.melde(k,w,art)}
 // Der Abgleich hat eine Beziehung geaendert: Was daraus fuer den eigenen Clan folgt
 bezNeu(p,alt){const[a,b]=p.split('|'),s=a==='clan'?b:b==='clan'?a:null;if(s&&this.v5.staemme[s])this.merke(s,alt,this.bez(a,b))}
 // Der Abgleich hat jemanden geaendert. vor={tot,nieder,stamm}: wie es war
 personNeu(id,vor){
  const v=this.v5,d=v.leute[id];
  if(!d)return;
  if(d.tot&&!vor.tot){
   if(d.stamm==='clan'){if(!v.graeber.some(g=>g.id===id))v.graeber.push({id,tag:d.tot.tag-(d.tot.nacht||0)});v.trauer=this.tag+1}
   if(v.partner===id)v.partner=null;
   if(this.welt){this.vergiss(id);this.ausKampf(id)}
   if(this.mein(d.stamm))nachfolge(v,d.stamm);
   this.folgtTod(d);
   if(this.mein(d.stamm))this.spitze(d.stamm);
   this.ruf('tod',d)}
  else if(d.stamm==='clan'&&d.nieder!=null&&vor.nieder==null){this.melde('nieder',['p:'+id],'gefahr');this.ruf('nieder',d)}
  if(!d.tot&&vor.stamm&&vor.stamm!==d.stamm){
   for(const s of[vor.stamm,d.stamm])if(this.mein(s)&&this.steht(s)){nachfolge(v,s);this.spitze(s)}
   if(d.stamm==='clan'){F.kennen(v,id);d.zu=Math.max(d.zu,30);this.ruf('neu',d)}}}
 // Vorhandene Staemme bleiben; alt={v4,st} bringt Tag und Rang aus einem alten Spielstand mit
 gruende(alt){
  const v=this.v5,v4=alt?.v4||{};
  v.gruendung=v4.tag||1;
  v.takt=Math.round(((v4.tag||1)*24+(v4.stunde??8))/TAKT);
  if(alt&&!v.stand&&!v.ansehen)Object.assign(v,R.startrang(v4,alt.st));
  v.altstand=0;
  for(const p in TAL.bez)v.bez[p]??=TAL.bez[p];
  // Kinder gelten als Kind gekannt, auch wenn man ihnen noch nicht begegnet ist
  for(const d of Object.values(v.leute))if(!istErwachsen(d)&&d.id!=='du')d.kennenAlter??=d.alter;
  for(const s of STAEMME)this.besiedle(s)}
 besiedle(s){
  const v=this.v5;
  for(const p in TAL.bez)if(p.split('|').includes(s))v.bez[p]??=TAL.bez[p];
  const S=v.staemme[s]={vorrat:TAL.vorrat,stimmung:TAL.stimmung,anfuehrer:null,letzterZug:0,zerfallen:null,hunger:0,handel:null,angebot:0,tief:v.bez[paar('clan',s)],friedenTag:0,...v.staemme[s]};
  if(F.mitglieder(v,s).length||S.zerfallen)return;
  const L=GRUENDER[s].map(([w,alter,amt,kraft,mut])=>{
   const d=this.neu(s,{w,alter,amt,kraft,mut});
   if(!istErwachsen(d)){d.kennenAlter=alter;d.grE=1;F.koerper(d)}
   return d});
  GRUENDER[s].forEach(([,,,,,p,E],i)=>{
   if(p!==undefined)L[i].partner=L[p].id;
   if(E)L[i].eltern=E.map(j=>L[j].id)});
  S.anfuehrer=L[0].id}
 neu(stamm,o){
  const v=this.v5,w=o.w||(wuerfel(v)<.5?'f':'m'),N=['jagd','pirsch','sippe'],n=F.waehle(v,N);
  // haut, haar und leder bleiben leer: das Aussehen folgt aus Kennung und Stamm, auch nach einem Wechsel
  return neuePerson(v,{w,stamm,name:F.freierName(v,stamm,w),haut:null,haar:null,leder:null,neigung:[n,F.waehle(v,N.filter(x=>x!==n))],zu:10,seit:this.tag,treu:.5,...o})}

 // ---------- Uhr ----------
 // jetzt: Stunden seit Tag 0. Tag n, Stunde h ist n*24+h. Beim Rechnen gilt der Schritt, nicht das Ende des Sprungs
 get jetzt(){return this.v5.takt*TAKT+(this.rechnet?0:Math.max(0,this.v5.rest))}
 get tag(){return R.tagVon(this.v5)}
 get stunde(){return this.jetzt%24}
 // Tage, seit die Staemme im Tal sind, der erste ist 1: alte Spielstaende beginnen an einem spaeteren Kalendertag
 seit(tag=this.tag){return tag-this.v5.gruendung+1}
 // Mit der Uhr des Spiels abgleichen (Beginn der offenen Welt). Kleine Abweichungen holt zeit() auf, grosse verschieben alles
 stelle(tag,stunde){
  const v=this.v5,d=tag*24+stunde-v.takt*TAKT;
  if(Math.abs(d)<=1){v.rest=d;return}
  const n=Math.round(d/TAKT),h=n*TAKT,tage=Math.round(h/24);
  v.takt+=n;v.rest=d-h;
  if(this.welt){
   for(const z of v.zuege)for(const k of['ab','um','an'])if(z[k]!=null)z[k]+=h;
   for(const k of v.kaempfe){k.um+=h;k.bis+=h}}
  verschiebe(v,h);
  if(v.alarm)v.alarm.um+=h;
  if(v.gast)v.gast.bis+=h;
  if(v.besuch)for(const k of['ab','an','bis'])v.besuch[k]+=h;
  for(const e of v.erwartet)e.tag+=tage;
  if(!this.welt&&v.siedlung?.sturm)v.siedlung.sturm.um+=h;
  v.gruendung=Math.max(1,v.gruendung+tage);
  if(v.findel)v.findel.bis+=tage}
 // Spielstunden vergehen, im Bild oder im Sprung. Gerechnet wird immer in gleichen Schritten: Schlafen ergibt dasselbe wie Wachen
 zeit(h,sprung=false){
  const v=this.v5;
  if(!(h>0)||this.U.jagd())return;
  this.sprung=sprung;this.h=h;
  if(sprung&&this.welt)for(const k of v.kaempfe)if(k.echt)this.abgeben(k.id);
  if(sprung)for(const z of v.zuege.filter(z=>z.spieler&&z.von==='clan'))this.heimkehr(z.id);
  v.rest+=h;
  this.rechnet=true;
  while(v.rest>=TAKT-1e-7){v.takt++;v.rest-=TAKT;this.schritt()}
  this.rechnet=this.sprung=false;
  this.vAlt=this.U.vorrat()}
 // Vorrat zum Zeitpunkt des Rechenschritts: im Sprung hat das Lager schon alle Stunden gegessen
 vorrat(){
  const n=this.U.vorrat(),rest=Math.max(0,this.v5.rest);
  if(!this.sprung)return n;
  const q=this.U.jeTag()/24;
  return n>0?n+rest*q:Math.max(0,(this.vAlt??0)-(this.h-rest)*q)}
 schritt(){
  const v=this.v5,k=v.takt%R.TAKTE;
  v.hungerH=this.vorrat()>0?0:v.hungerH+TAKT;
  this.liegende();
  if(k%10===0)this.heilen();
  if(k===TAL.morgen*10)this.morgen();
  if(k===TAL.abend*10)this.abend();
  this.gebiete?.schritt();
  if(v.zuege.length)this.welt?this.zuegeSchritt():this.zuegeSehen();
  if(v.besuch)this.besuchSchritt();
  if(v.kaempfe.length&&this.welt)this.kaempfeSchritt()}
 // Stunden bis zum naechsten Horn innerhalb von h, sonst null: rechnet auf einer Kopie voraus, damit Schlaf davor enden kann
 horcht(h){
  const K=new Staemme(JSON.parse(JSON.stringify(this.v5)),{...this.U,nimm(){},lege(){},gib(){},nimmSalbe:()=>this.U.salbe()>0,tod:null,ruf(){}});
  if(this.gebiete)K.gebiete=new this.gebiete.constructor(K,{weit:this.gebiete.weit});
  // auch die Clans der anderen Spieler sollen nicht im Schlaf ueberfallen werden
  const naht=z=>z.zu==='hin'&&z.ziel!=='clan'&&K.mensch(z.ziel)&&!K.ruht(z.ziel)&&!z.hilfe&&K.jetzt>=z.ab+z.strecke/TAL.tempo-TAL.horn/STUNDE-TAKT;
  const horn=()=>K.v5.alarm||K.v5.siedlung?.sturm?.horn||K.v5.sitze&&K.v5.zuege.some(naht);
  if(horn())return 0;
  K.vAlt=this.vAlt;
  for(let t=TAKT;t<=h+1e-7;t+=TAKT){K.zeit(TAKT);if(horn())return Math.max(0,t-TAKT)}
  return null}

 // ---------- Meldungen ----------
 ruf(name,...a){this.U.ruf(name,...a)}
 // Kunde: k Textschluessel unter v5.staemme.kunde, w Werte: 's:raben' Stamm, 'p:id' Person, sonst Zahl
 melde(k,w=[],art=''){
  // Bei elf Staemmen zaehlt nur, was uns oder unsere Verbuendeten angeht; der Alltag der anderen steht nirgends, ihre Kriege nur im Blatt
  if(WEIT&&(art===''||art==='bez'||art==='krieg')&&!w.some(x=>this.nahesteht(x))){if(art===''&&ALLTAG.test(k)||k.startsWith('lage.'))return;if(art==='krieg'||k==='waffenruhe')art=''}
  if(this.v5.sitze&&this.welt&&WELTKUNDE.test(k))for(const s of this.fern())this.sag(s,'kunde',k,w,art);
  const v=this.v5,e={n:v.nr++,tag:this.tag,stunde:+this.stunde.toFixed(1),k,w,art};
  v.kunde.push(e);
  if(v.kunde.length>TAL.kunde)v.kunde.shift();
  this.ruf('kunde',e)}

 // geht eine Angabe aus der Kunde uns an: wir selbst, ein Verbuendeter oder jemand, den man kennt?
 nahesteht(w){if(typeof w!=='string')return false;const id=w.slice(2),d=w[0]==='p'&&this.v5.leute[id.split(',')[0]],s=d?d.stamm:w[0]==='s'?id:null;return s==='clan'||!!s&&!!this.buende?.eins('clan',s)}

 // ---------- Beziehungen ----------
 bez(a,b){return a===b?100:this.v5.bez[paar(a,b)]??0}
 // Im Weiten Land heisst Buendnis: im selben Bund
 lage(a,b){const l=lage(this.bez(a,b));return!this.buende?l:this.buende.eins(a,b)?'bund':l==='bund'?'frieden':l}
 verbuendet(s){return this.buende?this.buende.eins('clan',s):this.bez('clan',s)>TAL.bund}
 // Fuer die Koerper: greift a von sich aus b an? Krieg immer, Feindschaft nur waehrend eines Zugs oder Kampfs
 feind(a,b){
  if(a===b||!PARTEIEN.includes(a)||!PARTEIEN.includes(b))return false;
  const v=this.v5,n=this.bez(a,b),beide=(x,y)=>x===a&&y===b||x===b&&y===a;
  return n<TAL.krieg||v.zuege.some(z=>z.zu!=='heim'&&z.zu!=='sammeln'&&!z.hilfe&&beide(z.von,z.ziel))||v.kaempfe.some(k=>beide(k.a,k.b)||k.echt&&!!this.buende&&this.hilftGegen(k,a,b))}
 // Kaempft der Clan hier neben Verbuendeten, sind deren Gegner auch seine
 hilftGegen(k,a,b){const x=a==='clan'?b:b==='clan'?a:null,s=x&&this.buende.seite(k);return!!s&&k[s==='a'?'b':'a']===x}
 setze(a,b,n){
  const v=this.v5,p=paar(a,b),alt=this.bez(a,b),neu=v.bez[p]=kl(n,-100,100),l=lage(neu);
  if(a==='clan'||b==='clan')this.merke(a==='clan'?b:a,alt,neu);
  if(l!==lage(alt)&&!this.still&&!(this.buende&&(l==='bund'||lage(alt)==='bund')))this.melde('lage.'+l,['s:'+a,'s:'+b],'bez');
  return neu-alt}
 // Friede und Buendnis mit dem eigenen Clan zaehlen fuer den Rang
 merke(s,alt,neu){
  const v=this.v5,S=v.staemme[s];
  S.tief=Math.min(S.tief??neu,neu);
  if(neu>TAL.frieden&&alt<=TAL.frieden&&S.tief<0&&(!S.friedenTag||this.tag-S.friedenTag>=TAL.friedenZaehlt)){
   S.tief=neu;S.friedenTag=this.tag;
   R.zaehle(v,'frieden');this.ansehen('frieden')}
  if(!this.buende&&neu>TAL.bund&&alt<=TAL.bund&&!S.bundTag){S.bundTag=this.tag;this.ansehen('buendnis')}}
 aendere(a,b,n){return this.setze(a,b,this.bez(a,b)+n)}
 ansehen(quelle,menge=1){
  const n=R.ansehen(this.v5,quelle,menge);
  if(n)this.ruf('ansehen',n,quelle);
  return n}
 beziehungen(){
  const v=this.v5,da=PARTEIEN.filter(s=>this.steht(s)&&!this.ruht(s));
  if(v.geeint)return;
  for(let i=0;i<da.length;i++)for(let j=i+1;j<da.length;j++){
   const a=da[i],b=da[j],p=paar(a,b),n=this.bez(a,b),los=wuerfel(v),auf=wuerfel(v),ziel=TAL.ruhelage[p]+(v.wandel?.[p]||0),clan=this.mensch(a)||this.mensch(b);
   v.muede[p]=Math.max(0,(v.muede[p]||0)-TAL.muedeJeTag);
   if(clan){if(n<=TAL.bund)this.aendere(a,b,kl(ziel-n,-TAL.driftClan,TAL.driftClan));continue}
   if(v.muede[p]>=TAL.muede&&n<TAL.feind&&los<TAL.friedenChance){
    v.muede[p]=0;v.ruhe[p]=this.tag+TAL.ruhe;
    this.melde('waffenruhe',['s:'+a,'s:'+b],'bez');
    this.setze(a,b,2+12*auf);
    continue}
   if((v.ruhe[p]||0)<=this.tag)this.aendere(a,b,kl(ziel-n,-TAL.drift*2,TAL.drift))}}

 // ---------- Personen ----------
 steht(s){return s==='clan'||!!this.v5.staemme[s]&&!this.v5.staemme[s].zerfallen}
 leute(s){return F.mitglieder(this.v5,s)}
 erwachsene(s){return this.leute(s).filter(d=>istErwachsen(d)&&!istDu(d.id))}
 unterwegs(){return new Set(this.v5.zuege.filter(z=>z.zu!=='sammeln').flatMap(z=>z.leute))}
 imKampf(){return new Set(this.v5.kaempfe.flatMap(k=>[...k.A,...k.B,...(k.weg||[])]))}
 // Wer daheim kaempfen kann: erwachsen, nicht alt, auf den Beinen, nicht krank, nicht unterwegs, nicht schon in einem Kampf, kein wartender Gast
 kaempfer(s,leben=TAL.flucht+10){
  const weg=this.unterwegs(),kampf=this.imKampf(),gast=this.v5.gast?.id,fort=this.fern().reduce((L,s)=>[...L,...this.eigen(s).besuch?.leute||[]],this.v5.besuch?.leute||[]);
  return this.erwachsene(s).filter(d=>d.alter<F.FAMILIE.alt&&d.leben>=leben&&d.nieder==null&&!d.krank&&!(d.wund>=this.tag)&&d.id!==gast&&!weg.has(d.id)&&!kampf.has(d.id)&&!fort.includes(d.id))}
 anfuehrer(s){return s==='clan'?(this.v5.stand>=R.HOECHST?this.v5.leute.du:this.erwachsene('clan').find(d=>d.amt==='aelteste')||null):this.v5.leute[this.v5.staemme[s]?.anfuehrer]||null}
 // Neuer Anfuehrer (nachfolge() setzt ihn): einmal melden
 spitze(s){
  const a=this.v5.staemme[s]?.anfuehrer;
  if(s!=='clan'&&a&&a!==this.vorn[s])this.melde('anfuehrer',['p:'+a,'s:'+s],'amt');
  this.vorn[s]=a}
 // Kinder und der Spieler sterben nie. Im Spiel traegt U.tod (Lb.tod) den Tod ein und meldet 'tod', darauf folgt nachTod;
 // ohne U.tod geschieht beides hier
 tod(id,grund='kampf',von=null){
  const v=this.v5,d=v.leute[id];
  if(!d||d.tot||istDu(id)||!istErwachsen(d))return false;
  if(this.U.tod)return !!this.U.tod(id,grund,von);
  Object.assign(d,{tot:{tag:this.tag,grund,von},nieder:null,leben:0,krank:0});
  if(d.stamm==='clan')v.graeber.push({id,tag:this.tag});
  if(this.mein(d.stamm))nachfolge(v,d.stamm);
  this.nachTod(d);
  this.ruf('tod',d);
  return true}
 // Folgen eines Todes, gleich wer ihn eingetragen hat. Nach einem Zeitsprung steht die Uhr schon am Ende, der Tag kommt daher von hier
 nachTod(d){
  const v=this.v5,id=d.id,S=v.staemme[d.stamm];
  d.tot.tag=this.tag;d.niederVon=null;
  // wer nach Mitternacht stirbt, wird am selben Morgen bestattet: das Grab zaehlt noch zum Tag davor
  if(this.jetzt%24<5)d.tot.nacht=1;
  for(const g of v.graeber)if(g.id===id)g.tag=this.tag-(d.tot.nacht||0);
  F.verwitwe(v,d);
  this.vergiss(id);
  this.ausKampf(id);
  if(d.stamm==='clan')v.trauer=this.tag+1;
  else S.stimmung=Math.max(0,S.stimmung-.07);
  this.folgtTod(d);
  this.spitze(d.stamm)}
 // was ein Tod fuer den eigenen Clan bedeutet
 folgtTod(d){
  const v=this.v5,id=d.id;
  if(v.gast?.id===id)v.gast=null;
  const folge=v.nachfolger===id;
  if(folge)v.nachfolger=null;
  const kind=F.verloren(v,d).some(e=>e.eltern.includes('du'));
  this.melde('tod.'+(GRUENDE.includes(d.tot.grund)?d.tot.grund:'sonst'),['p:'+id,'s:'+d.stamm],d.stamm==='clan'?'tod':'');
  if(kind)this.melde('kindWeg',['p:'+id]);
  if(folge)this.melde('nachfolgeTot',['p:'+id],'wichtig')}
 // aus allen Zuegen nehmen
 vergiss(id){
  const b=this.v5.besuch;
  for(const z of this.v5.zuege)if(z.leute.includes(id))z.leute.splice(z.leute.indexOf(id),1);
  if(b?.leute.includes(id)){
   b.leute.splice(b.leute.indexOf(id),1);
   if(!b.leute.length)this.v5.besuch=null}}
 // Wer zum Clan gehoert, geht erst zu Boden und kann gerettet werden
 nieder(id,grund='kampf',von=null,erster=this.v5.kaempfe.some(k=>k.erster)){
  const d=this.v5.leute[id];
  if(!d||d.tot||istDu(id)||!istErwachsen(d)||d.nieder!=null)return false;
  if(!this.mensch(d.stamm))return this.tod(id,grund,von);
  d.leben=0;d.nieder=TAL.frist;d.niederVon=erster&&grund==='kampf'?[grund,von,1]:[grund,von];
  this.vergiss(id);
  if(d.stamm!=='clan')return true;// der Browser seines Spielers sieht es und kuemmert sich (personNeu)
  this.melde('nieder',['p:'+id],'gefahr');
  this.ruf('nieder',d);
  return true}
 aufstehen(d){d.nieder=null;d.niederVon=null;d.leben=TAL.gerettet}
 // Der erste Ueberfall auf das Lager kostet noch niemanden das Leben. Wer liegen blieb, liegt nun einige Tage, und die Aelteste sagt, dass es nicht so bleibt
 kommtDurch(d){
  this.aufstehen(d);
  d.leben=TAL.wundLeben;d.wund=this.tag+TAL.wundTage;
  this.melde('schwer',['p:'+d.id],'wichtig');
  this.mahne();
  this.ruf('gerettet',d,null)}
 // erst wenn der Kampf vorbei ist: vorher weiss niemand, wie er ausgeht
 mahne(){
  const v=this.v5,a=dienste(v).aelteste;
  if(!a||v.gemahnt||v.kaempfe.some(k=>k.art==='lager'&&k.b==='clan')||!Object.values(v.leute).some(d=>d.stamm==='clan'&&!d.tot&&d.wund>=this.tag))return;
  v.gemahnt=1;this.melde('mahnung',['p:'+a],'wichtig')}
 // Mit einer Salbe retten; durch: wer hilft ('du' bringt Ansehen und Zuneigung)
 rette(id,durch='du'){
  const v=this.v5,d=v.leute[id];
  if(!d||d.nieder==null||!this.U.nimmSalbe())return false;
  this.aufstehen(d);
  if(durch==='du'){R.zaehle(v,'rettung');this.ansehen('rettung');F.anlass(v,id,'rettung')}
  this.melde('gerettet',['p:'+id],'gut');
  this.ruf('gerettet',d,durch);
  return true}
 // Kranke und Verletzte versorgen, auch Fremde
 heile(id){
  const v=this.v5,d=v.leute[id];
  if(!d||d.tot||d.nieder!=null||!istErwachsen(d)||!d.krank&&d.leben>=d.max||!this.U.nimmSalbe())return false;
  const ernst=d.krank>0&&d.leben<TAL.ernst;
  d.krank=d.wund=0;d.leben=Math.min(d.max,d.leben+60);
  if(ernst)R.zaehle(v,'rettung');
  this.ansehen(ernst?'rettung':'heilung');
  F.anlass(v,id,ernst?'rettung':'heilung');
  if(d.stamm!=='clan')this.aendere('clan',d.stamm,6);
  return true}
 // Wer in der Sippe heilen kann, hilft den Liegenden nach einer Weile von selbst, auch waehrend der Spieler schlaeft
 heiler(){return this.erwachsene('clan').find(d=>d.amt==='heilkunde'&&d.nieder==null)||null}
 liegende(){
  const v=this.v5,L=Object.values(v.leute).filter(d=>d.nieder!=null&&this.mein(d.stamm));
  if(!L.length)return;
  const ruhig=!v.kaempfe.some(k=>k.art==='lager'&&k.b==='clan'),h=ruhig?this.heiler():null;
  for(const d of L){
   d.nieder-=TAKT*STUNDE;
   if(h&&d.nieder<TAL.hilfe&&this.U.hilft(d)&&this.rette(d.id,h.id)||d.nieder>0)continue;
   // unter dem Segen der Ahnen stirbt niemand an seinen Wunden; ist er vorbei, bleibt noch Zeit zu helfen
   if(faktor(v,d.stamm,'halt')>1){d.nieder=TAL.hilfe;continue}
   const[grund,von,erster]=d.niederVon||['kampf',null];
   if(erster){this.kommtDurch(d);continue}
   if(this.tod(d.id,grund,von)&&this.U.salbe()>0)this.ansehen('verloren')}}
 heilen(){
  for(const d of Object.values(this.v5.leute))if(!d.tot&&d.leben<d.max&&d.nieder==null&&!d.krank&&istErwachsen(d)&&d.id!=='du'&&this.mein(d.stamm)){
   if(d.wund&&d.wund<this.tag)d.wund=0;
   d.leben=Math.min(d.wund?Math.max(d.leben,TAL.wundHoechst):d.max,d.leben+TAL.heilJeStunde*WESEN[d.stamm].heil*faktor(this.v5,d.stamm,'heil'))}}
 wechsle(d,stamm){
  const alt=d.stamm;
  this.vergiss(d.id);
  this.ausKampf(d.id);
  (d.lager??=[]).push([alt,d.seit,this.tag]);
  d.stamm=stamm;d.seit=this.tag;
  if(istErwachsen(d))d.amt='sammeln';
  if(this.mein(stamm))nachfolge(this.v5,stamm);
  if(this.steht(alt)&&this.mein(alt)){nachfolge(this.v5,alt);this.spitze(alt)}}

 // ---------- Morgen und Abend ----------
 kalt(tag=this.tag){return this.U.kalt?!!this.U.kalt(tag):tag%12>=9}
 morgen(){
  const v=this.v5,W=this.welt;
  if(v.sitze)for(const s of PARTEIEN)if(this.mein(s)&&this.steht(s)){nachfolge(v,s);this.spitze(s)}// jemand kann zu einem anderen Spieler gezogen sein
  for(const d of F.wachse(v,s=>this.mein(s))){
   this.melde('erwachsen',['p:'+d.id,'s:'+d.stamm],d.stamm==='clan'?'gut':'');
   if(F.elternVon(d).includes('du'))this.ansehen('gross');
   this.ruf('erwachsen',d)}
  this.alterstod();
  for(const s of STAEMME)if(this.mein(s)&&this.steht(s))this.nahrung(s);
  this.clanMorgen();
  for(const s of PARTEIEN)if(this.mein(s)&&this.steht(s)){
   this.krankheit(s);
   const P=F.findePaar(v,s);
   if(P){this.melde('paar',['p:'+P[0].id,'p:'+P[1].id,'s:'+s],s==='clan'?'gut':'');this.ruf('bund',...P)}
   F.kinderwunsch(v,s,this.satt(s))}
  for(const d of F.geburten(v)){
   if(d.eltern.includes('du'))this.ansehen('geburt');
   this.melde('geburt',['p:'+d.id,'s:'+d.stamm],d.stamm==='clan'?'gut':'');
   this.ruf('geburt',d)}
  this.adoption();
  if(W)this.beziehungen();
  this.heirat();
  this.zulauf();
  this.gebiete?.morgen();
  if(W)for(const s of STAEMME)this.zerfall(s);
  this.einigung();
  if(W)for(const s of STAEMME)this.neubeginn(s);
  this.buende?.morgen();
  this.besuche();
  if(W)this.plane()}
 // Zwei Frauen oder zwei Maenner nehmen ein Kind auf, das keine Eltern mehr hat, auch aus einem Stamm, mit dem kein Krieg ist
 adoption(){
  const A=F.findeAdoption(this.v5,PARTEIEN.filter(s=>this.steht(s)&&(s==='clan'||!this.mensch(s))),(a,b)=>this.bez(a,b)>TAL.krieg,s=>this.mein(s));
  if(!A)return;
  const{kind,a,b,von}=A;
  if(von!==a.stamm)this.wechsle(kind,a.stamm);
  kind.pflege=[a.id,b.id];
  if(a.stamm==='clan')F.kennen(this.v5,kind.id);
  this.melde('adoption',['p:'+a.id,'p:'+b.id,'p:'+kind.id],a.stamm==='clan'||von==='clan'?'gut':'');
  this.ruf('adoption',kind,a,b)}
 abend(){
  const n=R.steigeAuf(this.v5);
  if(n===null)return;
  if(n===R.HOECHST&&this.v5.staemme.clan)this.v5.staemme.clan.anfuehrer='du';
  this.melde('aufstieg',[n],'rang');
  this.ruf('aufstieg',n)}
 alterstod(){
  const v=this.v5;
  if(this.seit()<=TAL.altSchonfrist)return;
  for(const d of Object.values(v.leute)){
   if(d.tot||d.id==='du'||d.alter<TAL.altAb||d.nieder!=null||!this.mein(d.stamm))continue;
   if(wuerfel(v)<TAL.altTod+TAL.altMehr*(d.alter-TAL.altAb)){this.tod(d.id,'alter');return}}}
 nahrung(s){
  const v=this.v5,S=v.staemme[s],L=this.erwachsene(s),kinder=this.leute(s).length-L.length,[a,b]=TAL.ernte;
  const kraft=L.reduce((n,d)=>n+(d.krank||d.leben<40?0:d.alter>=F.FAMILIE.alt?TAL.altErnte:1),0);
  S.vorrat+=kraft*(a+(b-a)*wuerfel(v))*WESEN[s].ernte*(this.kalt()?TAL.kalt:1)-L.length-kinder*TAL.kindIsst;
  const leer=S.vorrat<0;
  S.vorrat=kl(S.vorrat,0,TAL.vorratMax);
  S.hunger=leer?S.hunger+1:0;
  S.stimmung=kl(S.stimmung+(leer?-.07:S.vorrat>TAL.satt?.03:0)+(TAL.stimmung-S.stimmung)*.08,0,1);
  const los=wuerfel(v);
  if(S.hunger>=TAL.hungerTage&&los<TAL.hungerTod&&L.length>2)this.tod([...L].sort((x,y)=>x.leben-y.leben||y.alter-x.alter)[0].id,'hunger')}
 satt(s){
  if(s==='clan')return this.vorrat()>=F.FAMILIE.vorrat?1:0;
  const S=this.v5.staemme[s];
  return S.hunger?0:.5+S.stimmung*.83}
 clanMorgen(){
  const v=this.v5,L=this.erwachsene('clan'),n=this.vorrat(),los=wuerfel(v);
  if(n>=TAL.vorrat){this.ansehen('fuelle');for(const d of L)F.anlass(v,d.id,'fest')}
  if(n>0)return;
  this.ansehen('hunger');
  const d=this.hungert();
  if(d&&v.hungerH>=TAL.clanHunger&&los<TAL.clanHungerTod&&this.tag-v.hungerTot>=TAL.clanHungerPause){
   v.hungerTot=this.tag;
   this.tod(d.id,'hunger')}
  else if(d)this.melde('hungert',['p:'+d.id],'gefahr')}
 // Wen der leere Vorrat als Naechstes das Leben kosten kann, sonst null: spaetestens am Morgen davor. Hoechstens alle paar Tage einer, die letzten finden immer genug
 hungert(){
  const v=this.v5,L=this.erwachsene('clan');
  if(v.hungerH<TAL.clanWarnung||L.length<=TAL.clanRest||this.tag-v.hungerTot<TAL.clanHungerPause-1)return null;
  return L.filter(d=>d.id!==v.partner).sort((x,y)=>y.alter-x.alter)[0]}
 krankheit(s){
  const v=this.v5,kalt=this.kalt(),heiler=this.erwachsene(s).some(d=>d.amt==='heilkunde'&&!d.krank);
  for(const d of this.erwachsene(s)){
   const los=wuerfel(v),alt=d.alter>=F.FAMILIE.alt?TAL.altKrank:1;
   if(d.nieder!=null||d.wund>=this.tag)continue;
   if(!d.krank){
    if(los<(kalt?TAL.krank:TAL.krankMild)*alt/WESEN[s].heil){
     d.krank=TAL.krankTage;
     if(s==='clan'){this.melde('krank',['p:'+d.id],'gefahr');this.ruf('krank',d)}}
    continue}
   d.leben-=TAL.krankSchaden*(heiler?.65:1)*alt/Math.sqrt(WESEN[s].heil);
   if(d.leben<=0){if(this.tod(d.id,'krankheit')&&s==='clan'&&this.U.salbe()>0)this.ansehen('verloren');continue}
   d.krank--}}

 // ---------- Zulauf, Gaeste, Zerfall ----------
 // Paare aus zwei Staemmen, die einander nicht feind sind: wer im groesseren lebt, zieht um. Sonst stuerbe jeder Stamm aus,
 // weil die Heranwachsenden eines Lagers meist Geschwister sind
 heirat(){
  const v=this.v5,los=wuerfel(v),weg=this.unterwegs(),kampf=this.imKampf(),gast=v.besuch?.leute||[],da=STAEMME.filter(s=>this.steht(s)&&!this.mensch(s)),P=[];
  if(los>=TAL.heirat)return;
  const frei=s=>this.leute(s).filter(d=>F.suchtPartner(v,d)&&d.nieder==null&&!weg.has(d.id)&&!kampf.has(d.id)&&!gast.includes(d.id));
  const paare=(X,b,mal=1)=>{
   for(const x of X)for(const y of frei(b))
    if(x.w!==y.w&&y.id!==v.staemme[b].anfuehrer&&F.darfPaar(v,x,y)&&!this.leute(b).some(k=>!istErwachsen(k)&&F.elternVon(k).includes(y.id)))for(let i=0;i<mal;i++)P.push([x,y])};
  if(this.welt)for(const a of da)for(const b of da)
   if(a!==b&&this.bez(a,b)>TAL.feind&&F.platz(v,a)>0&&this.leute(a).length<=this.leute(b).length)paare(frei(a),b);
  // Auch in den Clan zieht jemand ein, zuerst zu den grossen Kindern des Spielers: unter Geschwistern und Kindheitsfreunden finden sie sonst nie jemanden.
  // Die anderen kommen an die Reihe, solange die Sippe klein ist und der Spieler nicht selbst noch sucht
  const platz=F.platzNeben(v),K=platz+F.FAMILIE.zuPlatz>0?frei('clan'):[],E=K.filter(d=>F.vomSpieler(v,d)),W=E.length?E:platz>0&&v.partner&&this.leute('clan').length<F.clanGeburten(v)?K:[];
  // Ein Stamm, der selbst kaum noch Leute hat, gibt niemanden her
  for(const b of da)if(W.length&&this.bez('clan',b)>TAL.feind&&this.erwachsene(b).length>TAL.wandererAb)paare(W,b,E.length?TAL.heiratKind:1);
  if(!P.length)return;
  const[x,y]=F.waehle(v,P),alt=y.stamm,clan=x.stamm==='clan';
  this.wechsle(y,x.stamm);
  F.verbinde(v,x,y);
  this.aendere(x.stamm,alt,6);
  this.melde('heirat',['p:'+x.id,'p:'+y.id,'s:'+x.stamm],clan?'gut':'');
  if(clan){F.kennen(v,y.id);y.zu=Math.max(y.zu,30);this.ruf('neu',y)}
  this.ruf('bund',x,y)}
 zulauf(){
  const v=this.v5,tag=this.tag,L=this.erwachsene('clan');
  // Wanderer: schwache Staemme und ein leerer Clan bekommen Verstaerkung von ausserhalb
  for(const s of STAEMME){
   if(!this.mein(s))continue;
   const los=wuerfel(v),n=this.steht(s)?this.erwachsene(s).filter(d=>d.alter<F.FAMILIE.alt).length:9,sicher=n<2&&this.seit()<TAL.schonzeit;
   if(n<=TAL.wandererAb&&F.platz(v,s)>0&&(sicher||los<TAL.wanderer))for(let i=n;i<(sicher?2:n+1);i++)this.wanderer(s)}
  const los=wuerfel(v);
  if(!L.length)v.leerSeit??=tag;else v.leerSeit=null;
  if(L.length?L.length<=TAL.wandererAb&&los<TAL.wandererClan:tag-v.leerSeit>=TAL.leerTage)this.wanderer('clan');
  // Gast: jemand aus einem schwachen oder befreundeten Stamm bittet um Aufnahme
  if(v.gast&&this.jetzt>=v.gast.bis)this.gastGeht();
  const lG=wuerfel(v),lS=wuerfel(v),frei=!v.gast&&this.U.stufe()>=2&&this.vorrat()>=TAL.gastVorrat&&F.platz(v,'clan')>TAL.gastPlatz;
  if(frei&&lG<TAL.ueberlaeufer*3){
   const s=STAEMME[Math.floor(lS*STAEMME.length)],S=v.staemme[s],n=this.bez('clan',s);
   const grund=!this.steht(s)||this.mensch(s)||n<TAL.krieg?0:S.hunger>=2||this.erwachsene(s).length<=3||S.stimmung<.25?1:n>40?.6:0;
   const K=grund?this.kaempfer(s,50).filter(d=>!d.partner&&d.id!==S.anfuehrer):[];
   if(K.length&&lG<TAL.ueberlaeufer*3*grund){
    const d=F.waehle(v,K);
    v.gast={id:d.id,von:s,bis:this.jetzt+TAL.gastStunden};
    this.melde('gast',['p:'+d.id,'s:'+s],'frage');
    this.ruf('gast',d)}}
  // Findelkind
  if(v.findel&&tag>=v.findel.bis){v.findel=null;this.melde('findelWeg',[],'')}
  const lF=wuerfel(v);
  if(!v.findel&&this.seit()>=F.FAMILIE.findelAb&&lF<F.FAMILIE.findelJeTag&&F.platz(v,'clan')>0&&F.kindFrei(v)){
   F.findelAngebot(v);
   this.melde('findel',[],'frage');
   this.ruf('findel',v.findel)}
  // Freunde teilen
  for(const s of STAEMME){
   const lo=wuerfel(v);
   if(this.steht(s)&&!this.mensch(s)&&this.bez('clan',s)>40&&v.staemme[s].vorrat>TAL.satt+8&&lo<TAL.gabe){
    v.staemme[s].vorrat-=6;this.U.lege(6);
    this.melde('gabe',['s:'+s,6],'gut')}}}
 wanderer(s){
  const v=this.v5,d=this.neu(s,{alter:20+Math.floor(12*wuerfel(v)),amt:'sammeln',kraft:+(.45+.3*wuerfel(v)).toFixed(3),mut:+(.45+.3*wuerfel(v)).toFixed(3)});
  if(s==='clan'){d.zu=30;d.kennenAlter=d.alter}
  nachfolge(v,s);this.spitze(s);
  this.melde('wanderer',['p:'+d.id,'s:'+s],s==='clan'?'gut':'');
  this.ruf('neu',d)}
 gastGrund(){
  const v=this.v5,d=v.leute[v.gast?.id];
  return !d||d.tot||d.partner||d.stamm!==v.gast.von?'nicht':F.platz(v,'clan')<1+F.mitKindern(v,d).length?'voll':null}
 // Umzug zum Clan, kleine Kinder kommen mit
 ziehtEin(d){
  const v=this.v5,L=[d,...F.mitKindern(v,d)];
  for(const x of L){this.wechsle(x,'clan');F.kennen(v,x.id)}
  for(const k of L.slice(1))this.ruf('neu',k)}
 nimmGast(){
  const v=this.v5;
  if(this.gastGrund())return null;
  const{id,von}=v.gast,d=F.kennen(v,id);
  v.gast=null;
  this.ziehtEin(d);
  d.zu=Math.max(d.zu,35);
  this.aendere('clan',von,-3);
  this.melde('gastBleibt',['p:'+id,'s:'+von],'gut');
  this.ruf('neu',d);
  return d}
 gastGeht(){
  const g=this.v5.gast;
  if(!g)return;
  this.v5.gast=null;
  this.melde('gastGeht',['p:'+g.id],'')}
 // Weniger als zwei Erwachsene: die Ueberlebenden ziehen zum freundlichsten Stamm, der Platz hat, Kinder immer
 zerfall(s){
  const v=this.v5,S=v.staemme[s],L=this.leute(s);
  if(!this.steht(s)||this.mensch(s)||L.filter(istErwachsen).length>=2||v.kaempfe.some(k=>k.a===s||k.b===s))return;
  const[ab,bis]=TAL.neubeginn;
  S.zerfallen=this.tag;S.anfuehrer=null;S.rueck=this.tag+ab+Math.floor((bis-ab+1)*wuerfel(v));
  for(const z of v.zuege.filter(z=>z.von===s))this.loese(z);
  for(const z of[...v.zuege])if(z.ziel===s&&z.zu!=='heim'){if(z.spieler){this.loese(z);this.ruf('zugHeim',z)}else this.kehrt(z)}
  this.melde('zerfall',['s:'+s],'wichtig');
  const Z=PARTEIEN.filter(x=>x!==s&&this.steht(x)&&!this.ruht(x)).sort((a,b)=>(F.platz(v,b)>=L.length)-(F.platz(v,a)>=L.length)||this.bez(s,b)-this.bez(s,a)),ziel=Z[0];
  for(const d of L){this.wechsle(d,ziel);if(this.mensch(ziel))F.kennen(v,d.id)}
  if(L.length)this.melde('zuflucht',['s:'+s,'s:'+ziel],ziel==='clan'?'gut':'');
  if(v.gast?.von===s)v.gast=null;
  if(v.besuch?.von===s)v.besuch=null;
  this.ruf('zerfall',s,ziel,L)}
 // Nach einer Weile kommen Verwandte ueber den Pass und bauen das Lager wieder auf. Die Einigung des Tals gilt weiter,
 // die Neuen halten sich dann an den Frieden, den alle geschlossen haben
 neubeginn(s){
  const v=this.v5,S=v.staemme[s];
  if(this.steht(s)||this.mensch(s)||this.tag<(S.rueck??=S.zerfallen+TAL.neubeginn[0]))return;
  const L=NEULINGE.map(([w,alter,amt])=>{
   const gross=alter>=18,d=this.neu(s,{w,alter:alter+Math.floor((gross?5:3)*wuerfel(v)),amt,kraft:+(.45+.35*wuerfel(v)).toFixed(3),mut:+(.45+.35*wuerfel(v)).toFixed(3)});
   if(!gross){d.kennenAlter=d.alter;d.grE=1;F.koerper(d)}
   return d});
  NEULINGE.forEach(([,,,p,E],i)=>{
   if(p!==undefined)L[i].partner=L[p].id;
   if(E)L[i].eltern=E.map(j=>L[j].id)});
  for(const z of PARTEIEN)if(z!==s){
   const p=paar(z,s);
   v.bez[p]=v.geeint&&z!=='clan'?TAL.friedenAlle:TAL.neuBez[p];
   v.muede[p]=0;v.ruhe[p]=0}
  Object.assign(S,{vorrat:TAL.vorrat,stimmung:TAL.stimmung,anfuehrer:L[0].id,letzterZug:this.tag+TAL.pause,zerfallen:null,rueck:null,hunger:0,handel:null,angebot:0,tief:v.bez[paar('clan',s)],zorn:0,neu:this.tag,durchsucht:null});
  this.vorn[s]=L[0].id;
  this.melde('neubeginn',['s:'+s],'wichtig');
  this.ruf('neubeginn',s,L)}

 // ---------- Besuch im Lager des Spielers ----------
 // v5.besuch={von,art,leute,ab,an,bis}: art 'handel' (Otter) oder 'bote'; Stunden wie jetzt: Aufbruch daheim, Ankunft, Abschied
 besuche(){
  const v=this.v5,los=wuerfel(v),wer=wuerfel(v),wann=wuerfel(v),lang=wuerfel(v),zahl=wuerfel(v);
  if(v.besuch||v.alarm||this.seit()<TAL.besuchAb||this.tag-v.besuchZuletzt<TAL.besuchPause)return;
  const Z=STAEMME.filter(s=>this.steht(s)&&!this.mensch(s)&&this.bez('clan',s)>(artVon(s)==='otter'?TAL.feind/2:TAL.frieden)&&!v.zuege.some(z=>z.ziel===s||z.von===s));
  if(!Z.length)return;
  const s=Z[Math.min(Z.length-1,Math.floor(wer*Z.length))],K=this.kaempfer(s,TAL.leben).filter(d=>d.id!==v.staemme[s].anfuehrer);
  if(los>=(artVon(s)==='otter'?TAL.besuch.otter:TAL.besuch.sonst)||K.length<3)return;
  const[a,b]=TAL.besuchZeit,[c,d]=TAL.besuchDauer,an=this.tag*24+a+(b-a)*wann,n=zahl<.6?2:1,i=Math.floor(wer*7)%K.length;
  v.besuchZuletzt=this.tag;
  v.besuch={von:s,art:artVon(s)==='otter'?'handel':'bote',leute:[K[i],K[(i+1)%K.length]].slice(0,n).map(d=>d.id),ab:an-this.weg(s,'clan').laenge/TAL.tempo,an,bis:an+c+(d-c)*lang}}
 besuchSchritt(){
  const v=this.v5,b=v.besuch,j=this.jetzt;
  // Wer sich verfeindet hat, bleibt nicht zum Essen; zu einem Lager, das angegriffen wird, bricht niemand auf
  if(j<b.bis&&(this.bez('clan',b.von)<TAL.feind||v.alarm)){
   if(j<b.an){v.besuch=null;return}
   b.bis=j}
  if(!b.da&&j>=b.an){b.da=1;this.melde('besuch.'+b.art,['s:'+b.von],'gut');this.ruf('besuch',b)}
  if(!b.fort&&j>=b.bis){
   b.fort=1;
   // Ein ruhiger Besuch bringt die Staemme einander naeher
   if(this.bez('clan',b.von)>=TAL.feind)this.aendere('clan',b.von,TAL.besuchGut);
   this.ruf('besuchGeht',b)}
  if(j>=b.bis+(b.an-b.ab))v.besuch=null}
 // ab wann bis wann jemand nicht daheim ist
 zuBesuch(id){const b=this.v5.besuch;return!!b&&b.leute.includes(id)&&this.jetzt>=b.ab}
 // Ein verlassenes Lager hat drei Stellen, an denen noch etwas liegt; jede gibt einmal etwas her
 fundGrund(s,i){
  const S=this.v5.staemme[s];
  return this.steht(s)||!FUND[i]?'nicht':S.durchsucht?.includes(i)?'schon':null}
 durchsuche(s,i){
  if(this.fundGrund(s,i))return null;
  const v=this.v5,S=v.staemme[s],aus={};
  (S.durchsucht??=[]).push(i);
  for(const[w,a,b]of FUND[i]){
   const n=a+Math.floor((b-a+1)*wuerfel(v));
   if(n){aus[w]=n;this.U.gib(w,n)}}
  return aus}
 einigung(){
  const v=this.v5;
  if(v.geeint||v.sitze||!STAEMME.every(s=>!this.steht(s)||this.bez('clan',s)>(this.buende?TAL.frieden:TAL.bund)))return;
  // Im Weiten Land genuegt Frieden mit allen, wenn dazu ein voller Bund hinter uns steht
  if(this.buende&&this.buende.mit('clan').length<Math.min(3,STAEMME.filter(s=>this.steht(s)).length))return;
  v.geeint=this.tag;
  // Wo niemand mehr ist, mit dem man Frieden schliessen kann, zaehlt das geeinte Tal als Friede
  R.zaehle(v,'frieden');
  this.ansehen('geeint');
  // Wer mit uns verbuendet ist, laesst auch die anderen Verbuendeten in Ruhe
  const da=STAEMME.filter(s=>this.steht(s));
  for(const a of da)for(const b of da)if(a<b)this.setze(a,b,Math.max(this.bez(a,b),TAL.friedenAlle));
  this.melde(this.buende?'geeintWeit':'geeint',[],'wichtig');
  this.ruf('geeint')}

 // ---------- Kriegszuege ----------
 lust(s,z){
  const v=this.v5,S=v.staemme[s],n=this.bez(s,z);
  let p=n<TAL.krieg?TAL.lustKrieg:n<TAL.feind?TAL.lustFeind:n<TAL.frieden&&S.hunger>=2?TAL.lustHunger:0;
  p*=WESEN[s].lust*(S.stimmung<.25?.3:1)*(S.hunger?1.5:1);
  if(this.buende&&p)p=this.buende.lust(p,s,z);
  return z!=='clan'&&this.erwachsene(z).length<=TAL.wandererAb?p*TAL.schonung:p}
 // Grosses Treffen (treffen.js): vom Tag davor bis zur Heimkehr zieht niemand gegen einen anderen, und wer schon unterwegs ist, kehrt um
 get friedenszeit(){return WEIT&&!this.v5.runde&&ruhe(this.tag)}
 plane(){
  if(this.friedenszeit){for(const z of[...this.v5.zuege])if(z.von!=='clan'&&!z.spieler&&!z.hilfe&&(z.zu==='sammeln'||z.zu==='hin'))this.kehrt(z);return}
  const v=this.v5,W=STAEMME.map(s=>[wuerfel(v),s]).sort((a,b)=>a[0]-b[0]);
  for(const[,s]of W){
   const los=wuerfel(v),wer=wuerfel(v),wann=wuerfel(v),S=v.staemme[s];
   if(!this.steht(s)||this.mensch(s)||this.tag-S.letzterZug<TAL.pause||v.zuege.some(z=>z.von===s)||this.kaempfer(s,TAL.leben).length<TAL.mindest)continue;
   const[a,b]=WESEN[s].stunden,ab=this.tag*24+a+(b-a)*wann;
   const P=PARTEIEN.filter(z=>z!==s&&this.steht(z)&&(!this.mensch(z)||!this.ruht(z)&&this.darfAufClan(ab+this.weg(s,z).laenge/TAL.tempo,z))).map(z=>[z,this.lust(s,z)]).filter(x=>x[1]>0);
   const alle=P.reduce((n,x)=>n+x[1],0);
   if(los>=1-P.reduce((n,x)=>n*(1-x[1]),1))continue;
   let r=wer*alle,ziel=P[0][0];
   for(const[z,p]of P){ziel=z;if((r-=p)<0)break}
   v.zuege.push({id:this.kennung('z'),von:s,ziel,zu:'sammeln',ab,leute:[],strecke:this.weg(s,ziel).laenge,beute:0})}}
 // Ueberfall auf den Clan: nie vor Tag 4, hoechstens alle drei Tage, nie zwei zugleich
 darfAufClan(ankunft,c='clan'){
  const v=this.eigen(c),tag=Math.floor(ankunft/24);
  // Wo gerade gepluendert wurde, ist nichts zu holen: so lange bleibt der Sippe, um wieder auf die Beine zu kommen
  return tag-(v.gruendung??tag)+1>=TAL.abTag&&(!v.letzterUeberfall||tag-v.letzterUeberfall>=(v.gepluendert===v.letzterUeberfall?TAL.geholt:TAL.abstand))&&!this.v5.zuege.some(z=>z.ziel===c&&z.von!==c&&z.zu!=='heim')}
 weg(a,b){
  const k=a+'>'+b;
  if(this.wege[k])return this.wege[k];
  const eigen=this.U.pfad?.(a,b);
  if(eigen)return this.wege[k]=eigen;
  const[ax,az]=ORTE[a],[bx,bz]=ORTE[b],laenge=fussweg(a,b),yaw=Math.atan2(bx-ax,bz-az);
  return this.wege[k]={laenge,ort:s=>({x:ax+(bx-ax)*s/laenge,z:az+(bz-az)*s/laenge,yaw})}}
 // Weg eines Zugs: manche kommen uebers Wasser (seefahrer.js)
 wegZ(z){return z.wasser&&this.U.wasserweg?.(z.von)||this.weg(z.von,z.ziel)}
 // Ort eines Zugs jetzt, Blickrichtung wie bei allen Figuren (sin yaw, cos yaw)
 zugOrt(z){
  if(z.spieler)return null;
  const W=this.wegZ(z);
  if(z.zu==='sammeln')return W.ort(0);
  if(z.zu==='hin')return W.ort(kl((this.jetzt-z.ab)*TAL.tempo,0,z.strecke));
  if(z.zu==='kampf'||z.zu==='wacht')return W.ort(z.s);
  const o=W.ort(kl(z.s-(this.jetzt-z.um)*TAL.tempo*TAL.heimwaerts,0,z.strecke));
  return{...o,yaw:o.yaw+Math.PI}}
 zuegeNahe(x,z,r=TAL.sicht){
  return this.v5.zuege.map(q=>({zug:q,o:this.zugOrt(q)})).filter(q=>q.o&&q.zug.zu!=='sammeln'&&Math.hypot(q.o.x-x,q.o.z-z)<r)}
 los(z){
  const v=this.v5,s=z.von,S=v.staemme[s],M=this.mensch(z.ziel),E=this.eigen(z.ziel),K=this.kaempfer(s,TAL.leben).sort((a,b)=>(b.amt==='kampf')-(a.amt==='kampf')||(b.amt==='jagd')-(a.amt==='jagd')||b.leben-a.leben);
  const[a,b]=TAL.groesse,n0=wuerfel(v),frieden=this.bez(s,z.ziel)>=TAL.feind&&!(S.hunger>=2),wir=M?this.kaempfer(z.ziel).length:0,mehr=wir>=TAL.riesigAb?3:wir>=TAL.vieleAb?2:wir>=TAL.grossAb?1:0;
  let n=Math.min(K.length-1+Math.min(1,mehr),a+Math.floor(n0*(b-a+1))+mehr);
  if(M)n=Math.min(n,E.letzterUeberfall?n:TAL.frueheZahl,this.tag-(E.gruendung??this.tag)+1<TAL.frueh?TAL.frueheZahl:Math.max(TAL.frueheZahl,Math.ceil(wir*TAL.anteil)),(E.stand??0)<=TAL.jungBis?TAL.jungZahl:n);
  if(frieden||this.ruht(z.ziel)||!this.steht(z.ziel)||n<2)return this.loese(z);
  z.leute=K.slice(0,n).map(d=>d.id);
  // Verbuendete ziehen mit; gegen uns ersetzen sie eigene Leute, damit der Ueberfall nicht groesser wird als gedacht
  if(this.buende){const O=this.buende.mitzug(z);if(O.length)z.leute=[...M?z.leute.slice(0,Math.max(2,n-O.length)):z.leute,...O].slice(0,M?Math.max(n,2):99)}
  z.zu='hin';S.letzterZug=this.tag;
  if(z.ziel==='clan'&&this.U.wasser?.(z)){z.wasser=1;z.strecke=this.wegZ(z).laenge}
  this.buende?.bricht(z);
  this.ruf('zug',z)}
 loese(z){
  const v=this.v5,i=v.zuege.indexOf(z);
  if(i>=0)v.zuege.splice(i,1);
  if(i>=0&&z.spieler&&z.ernte)this.bringt(z.von,z.ernte);
  if(v.alarm?.zug===z.id)v.alarm=null}
 kehrt(z,s=null){
  const v=this.v5;
  if(v.alarm?.zug===z.id)v.alarm=null;
  if(z.zu==='sammeln')return this.loese(z);
  z.s=s??kl((this.jetzt-z.ab)*TAL.tempo,0,z.strecke);
  z.zu='heim';z.um=this.jetzt;z.an=this.jetzt+z.s/(TAL.tempo*TAL.heimwaerts)}
 // Ein Gast sieht die Zuege nur. Kommt einer auf ihn zu, blaest er selbst ins Horn; bricht einer gegen seine Freunde auf, ruft der ihn
 zuegeSehen(){
  const v=this.v5,j=this.jetzt;
  if(v.alarm&&!v.zuege.some(z=>z.id===v.alarm.zug&&z.zu!=='heim'))v.alarm=null;
  for(const z of v.zuege)if(z.zu==='hin'&&z.leute.length&&!z.spieler){
   const an=z.ab+z.strecke/TAL.tempo;
   if(z.ziel==='clan'){if(!z.horn&&j>=an-(TAL.horn+this.U.warnung('clan'))/STUNDE-TAKT)this.horn(z,an)}
   else if(j-z.ab<1)this.buende?.bricht(z)}}
 zuegeSchritt(){
  const v=this.v5,j=this.jetzt;
  for(const z of[...v.zuege]){
   if(z.spieler||!v.zuege.includes(z))continue;
   if(z.zu==='sammeln'){if(j>=z.ab)this.mensch(z.von)?z.zu='hin':this.los(z);continue}
   if(!z.leute.length){this.loese(z);continue}
   // Hilfe fuer Verbuendete: ankommen, Wache halten, und wenn nichts geschieht, wieder heim
   if(z.hilfe&&z.zu!=='heim'){if(z.zu==='hin'&&j>=z.ab+z.strecke/TAL.tempo){z.zu='wacht';z.s=z.strecke;z.um=j}else if(z.zu==='wacht'&&!v.kaempfe.some(k=>k.b===z.ziel)&&(j>=z.um+14||!this.steht(z.ziel)))this.kehrt(z,z.strecke);continue}
   if(z.zu==='hin'){
    const an=z.ab+z.strecke/TAL.tempo;
    if(z.ziel==='clan'&&!z.horn&&j>=an-(TAL.horn+this.U.warnung('clan'))/STUNDE-TAKT)this.horn(z,an);
    // Wird im Lager schon gekaempft, warten die Naechsten davor
    if(j>=an&&!v.kaempfe.some(k=>k.art==='lager'&&k.b===z.ziel))this.ankunft(z)}
   else if(z.zu==='heim'&&j>=z.an){
    this.bringt(z.von,z.beute);
    this.loese(z);
    this.ruf('zugHeim',z)}}
  this.begegnung()}
 begegnung(){
  const Z=this.v5.zuege.filter(z=>!z.spieler&&(z.zu==='hin'||z.zu==='heim')&&z.leute.length&&!z.gekaempft);
  for(let i=0;i<Z.length;i++)for(let k=i+1;k<Z.length;k++){
   const a=Z[i],b=Z[k];
   if(a.von===b.von||a.zu==='kampf'||b.zu==='kampf'||this.bez(a.von,b.von)>=TAL.feind)continue;
   const p=this.zugOrt(a),q=this.zugOrt(b);
   if(Math.hypot(p.x-q.x,p.z-q.z)>TAL.treffen)continue;
   for(const z of[a,b]){z.s=z.zu==='hin'?(this.jetzt-z.ab)*TAL.tempo:Math.max(0,z.s-(this.jetzt-z.um)*TAL.tempo*TAL.heimwaerts);z.zu='kampf'}
   this.beginne({art:'feld',a:a.von,b:b.von,A:[...a.leute],B:[...b.leute],zug:a.id,zug2:b.id,ort:[(p.x+q.x)/2,(p.z+q.z)/2]})}}
 // Horn: mindestens 40 Sekunden vor der Ankunft. Verbuendete schicken Hilfe
 horn(z,an){
  const v=this.v5,helfer=[];
  z.horn=1;
  for(const s of this.buende?this.buende.helfer(z.von):STAEMME)if(s!==z.von&&this.steht(s)&&this.verbuendet(s))for(const d of this.kaempfer(s,TAL.leben).slice(0,TAL.helfer))helfer.push(d.id);
  v.alarm={zug:z.id,von:z.von,um:an,helfer};
  if(!v.letzterUeberfall)z.erster=1;
  v.letzterUeberfall=Math.floor(an/24);
  this.buende?.entdecke(z.von);
  this.melde('horn',['s:'+z.von],'gefahr');
  this.ruf('alarm',v.alarm)}
 // Sekunden bis zur Ankunft, fuer Anzeige und Ton
 alarmRest(){const a=this.v5.alarm;return a?Math.max(0,(a.um-this.jetzt)*STUNDE):null}
 ankunft(z){
  const v=this.v5,A=this.eigen(z.ziel).alarm,helfer=A?.zug===z.id&&Array.isArray(A.helfer)?A.helfer.filter(id=>v.leute[id]):[],M=this.mensch(z.ziel);
  if(!this.steht(z.ziel)||this.ruht(z.ziel))return this.kehrt(z);
  z.zu='kampf';z.s=z.strecke;
  // Fremde Lager haben kein Horn: wer gerade jagt oder sammelt, fehlt. Mindestens einer ist immer da
  const alle=this.kaempfer(z.ziel),wach=alle.filter(()=>wuerfel(v)<TAL.daheim),B=M?alle:wach.length?wach:alle.slice(0,1);
  const o=this.weg(z.von,z.ziel).ort(z.strecke),da=helfer.filter(id=>!v.leute[id].tot);
  const bei=this.buende&&!M?this.buende.beistand(z):[],halfen=bei.some(id=>v.leute[id]?.stamm==='clan'),H=v.sitze?[...new Set(bei.map(id=>v.leute[id]?.stamm))].filter(s=>s&&this.mensch(s)):[];
  this.beginne({art:'lager',a:z.von,b:z.ziel,A:[...z.leute],B:[...B.map(d=>d.id),...da,...bei],...v.sitze?H.length?{halfer:H}:{}:halfen?{halfen:1}:{},zug:z.id,zug2:null,ort:[o.x,o.z],...M&&z.erster?{erster:1}:{}})}

 // ---------- Kaempfe ----------
 beginne(k){
  if(!this.welt){this.bitte('kampf',k);return k}
  const v=this.v5,schon=this.imKampf(),kann=id=>{const d=v.leute[id];return !!d&&!d.tot&&istErwachsen(d)&&d.nieder==null&&!istDu(id)&&!schon.has(id)};
  k.A=k.A.filter(kann);k.B=k.B.filter(kann);
  Object.assign(k,{id:this.kennung('k'),um:this.jetzt+TAL.dauer,bis:this.jetzt+TAL.echtBis,echt:false,stark:[k.A.length,k.B.length]});
  v.kaempfe.push(k);
  this.ruf('kampf',k);
  return k}
 kampf(id){return this.v5.kaempfe.find(k=>k.id===id)||null}
 // Der Kampf wird mit Koerpern ausgetragen: die Rechnung wartet auf fertig(), laengstens echtBis Stunden
 uebernimm(id){
  const k=this.kampf(id);
  if(!k||k.echt)return null;
  k.echt=true;k.bis=this.jetzt+TAL.echtBis;
  return k}
 // Wer stirbt oder aus einem ausgetragenen Kampf flieht oder aufgibt, zaehlt nicht mehr mit, falls die Rechnung ihn zu Ende bringt
 ausKampf(id){for(const k of this.v5.kaempfe)for(const s of['A','B'])k[s]=k[s].filter(x=>x!==id)}
 // Zurueck an die Rechnung, mit dem Leben, das die Datensaetze jetzt haben
 abgeben(id){
  const k=this.kampf(id);
  if(!k)return;
  if(k.echt&&(k.b==='clan'||!this.mensch(k.b))&&this.U.gefallen())k.ohne=1;
  k.echt=false;k.um=this.jetzt}
 // Nach dem Laden und zu Beginn der offenen Welt gibt es keine Koerper: die Rechnung uebernimmt nach der ueblichen Dauer
 ohneKoerper(){for(const k of this.v5.kaempfe)if(k.echt){k.echt=false;k.um=this.jetzt+TAL.dauer}}
 kaempfeSchritt(){
  for(const k of[...this.v5.kaempfe])if(k.echt?this.jetzt>=k.bis:this.jetzt>=k.um)this.fertig(k.id,this.rechne(k))}
 // Rechnet einen Kampf Runde fuer Runde mit einzelnen Kaempfern. Aendert nichts ausser dem Zufall.
 // o.spieler: 'a' oder 'b', wenn der Spieler mitkaempft (Modelle, Tests); o.gnade: er verschont Aufgebende
 rechne(k,o={}){
  const v=this.v5,T=TAL,L=[],gA={a:faktor(v,k.a,'rudelHieb')*faktor(v,k.b,'rudelSchutz'),b:faktor(v,k.b,'rudelHieb')*faktor(v,k.a,'rudelSchutz')},[s0,s1]=T.schaden,[k0,k1]=T.kraft;
  for(const s of['A','B'])for(const id of k[s]){
   const d=v.leute[id];
   if(d&&!d.tot&&istErwachsen(d)&&d.nieder==null)L.push({id,s:s.toLowerCase(),l:d.leben,lage:'steht',von:null,w:WESEN[d.stamm],kraft:d.kraft,mut:d.mut,clan:this.mensch(d.stamm)})}
  if(o.spieler)L.push({id:'du',s:o.spieler,l:130,lage:'steht',von:null,w:{treff:.5,wucht:1.3,fern:1},kraft:.8,mut:1,clan:true});
  const steht=s=>L.filter(f=>f.s===s&&f.lage==='steht'),am={a:steht('a').length,b:steht('b').length},mut=S=>S.reduce((n,f)=>n+f.mut,0)/Math.max(1,S.length);
  // Das eigene Lager: siehe WACHT
  const heim=k.art==='lager'&&this.mensch(k.b),g=kl(this.U.grad()??1,0,2),folge=heim&&!o.spieler&&L.some(f=>f.id===this.eigen(k.b).nachfolger);
  let zaeh=heim?kl((am.a+1.5)/(am.b+(o.spieler?0:1)),WACHT.zaeh,1):1,halt=heim?WACHT.halt[g]:T.halt;
  const hieb=heim?WACHT.hieb[g]*(1+WACHT.wut*(1-zaeh)):1;
  if(folge){zaeh*=WACHT.folge.kraft;halt*=WACHT.folge.halt;for(const f of steht('b'))f.mut+=WACHT.folge.mut}
  if(heim&&k.ohne){const S=steht('b');if(wuerfel(v)>mut(S)*(folge?WACHT.folge.ohne:WACHT.ohne))for(const f of S)f.lage='flieht'}
  // Palisade, Graben und Turm: die Angreifer treffen seltener, wer dahinter steht, haelt laenger aus
  const wand=kl(this.U.wall(k)||0,0,.4);if(wand)for(const f of steht('b'))f.mut+=wand*.25;
  let sieger=null;
  for(let r=0;r<T.runden&&!sieger;r++){
   for(const f of L){
    if(f.lage!=='steht'||r===0&&!f.w.fern)continue;
    const Z=steht(f.s==='a'?'b':'a');
    if(!Z.length)break;
    const z=F.waehle(v,Z),trifft=wuerfel(v)<f.w.treff*(z.s==='b'&&k.art==='lager'?T.deckung:1)*(z.s==='b'?1-wand:1),n=(s0+(s1-s0)*wuerfel(v))*f.w.wucht*(k0+k1*f.kraft)*(f.s==='b'?zaeh:hieb)*gA[f.s];
    if(!trifft)continue;
    z.l-=n;z.von=f.id;
    if(z.l<=0){z.l=0;z.lage=z.id==='du'?'flieht':'nieder'}
    else if(z.l<T.flucht)z.lage=!z.clan&&wuerfel(v)<T.ergibt?'ergeben':'flieht'}
   for(const s of['a','b']){
    const S=steht(s);
    // Die letzten beiden eines fremden Stamms halten nicht bis zum Tod stand
    if(S.length&&S.length<=Math.max(am[s]*(s==='b'?halt:T.halt),S[0].clan?0:T.letzte)&&wuerfel(v)>mut(S)*.8)for(const f of S)f.lage='flieht'}
   const a=steht('a').length,b=steht('b').length;
   sieger=a&&b?null:a?'a':b?'b':k.art==='lager'?'b':null}
  // Wer ein Lager in dieser Zeit nicht nimmt, zieht ab
  if(!sieger&&k.art==='lager')sieger='b';
  return{sieger,spieler:o.spieler||null,gnade:!!o.gnade,leute:Object.fromEntries(L.filter(f=>f.id!=='du').map(f=>[f.id,{leben:f.l,lage:f.lage,von:f.von}]))}}
 // Ergebnis eines Kampfs eintragen, gerechnet oder ausgetragen.
 // e={sieger:'a'|'b'|null,spieler:'a'|'b'|null,leute:{id:{leben,lage:'steht'|'flieht'|'ergeben'|'nieder'|'tot',von}}}
 fertig(id,e){
  const v=this.v5,k=this.kampf(id);
  if(!k)return null;
  v.kaempfe.splice(v.kaempfe.indexOf(k),1);
  if(k.art==='lager'&&k.b==='clan')v.alarm=null;
  const erg={kampf:k,sieger:e.sieger&&k[e.sieger],tote:[...(k.tote||[])],nieder:[],verletzt:[],beute:0},heiler=k.b==='clan'&&k.art==='lager'&&!k.echt?this.erwachsene('clan').find(d=>d.amt==='heilkunde'&&d.nieder==null&&e.leute[d.id]?.lage!=='nieder'):null;
  for(const[pid,x]of Object.entries(e.leute||{})){
   const d=v.leute[pid];
   // wer am Boden lag und starb, bevor der Kampf vorbei war
   if(d?.tot&&this.mensch(d.stamm)&&x.lage==='nieder'&&!erg.tote.includes(pid))erg.tote.push(pid);
   if(!d||d.tot||pid==='du'||!istErwachsen(d))continue;
   const los=wuerfel(v),von=x.von||null;
   if(x.lage==='tot'||x.lage==='nieder'&&!this.mensch(d.stamm)&&(k.echt||los<TAL.stirbt)){if(this.tod(pid,'kampf',von))erg.tote.push(pid);continue}
   if(x.lage==='nieder'&&this.mensch(d.stamm)){
    if(d.nieder==null)this.nieder(pid,'kampf',von,!!k.erster);
    erg.nieder.push(pid);
    if(heiler&&d.stamm==='clan'&&los<TAL.heiler)this.rette(pid,heiler.id);
    continue}
   if(d.nieder!=null)continue;
   d.leben=kl(x.lage==='nieder'?TAL.rest:x.leben,1,d.max);
   if(d.leben<d.max)erg.verletzt.push(pid)}
  // Wer verletzt ins Zelt floh, steht nicht mehr in der Rechnung, gehoert aber zu den Verletzten
  for(const pid of k.weg||[]){const d=v.leute[pid];if(d&&!d.tot&&d.nieder==null&&d.leben<d.max&&!erg.verletzt.includes(pid))erg.verletzt.push(pid)}
  this.folgen(k,e,erg);
  this.gebiete?.ende(erg);
  this.ruf('kampfende',erg,e);
  // Die anderen Spieler rechnen selbst aus, was der Kampf fuer sie bedeutet
  for(const s of this.fern()){const{kampf,...r}=erg;this.sag(s,'kampfende',k,{...e,spieler:e.mit?.[s]||null},r)}
  return erg}
 folgen(k,e,erg){
  const v=this.v5,W=this.welt,p=paar(k.a,k.b),za=v.zuege.find(z=>z.id===k.zug),zb=v.zuege.find(z=>z.id===k.zug2),tot=erg.tote.length;
  if(!W){if(k.b==='clan'&&k.art==='lager'&&e.sieger==='a'){this.U.nimm(erg.beute);v.gepluendert=v.letzterUeberfall}}
  else if(e.sieger==='a'&&k.art==='lager'&&za){
   const S=v.staemme[k.b],M=k.b!=='clan'&&this.mensch(k.b),da=k.b==='clan'?this.vorrat():M?v.sitze[k.b].eigen?.v4?.vorrat||0:S.vorrat,n=Math.floor(Math.min(da*TAL.beute,TAL.beuteMax));
   erg.beute=za.beute=n;
   if(k.b==='clan'){this.U.nimm(n);v.gepluendert=v.letzterUeberfall}else if(!M)S.vorrat-=n}
  if(W)this.aendere(k.a,k.b,-TAL.streit-TAL.streitTot*tot);
  this.buende?.folgen(k,e);
  if(W)v.muede[p]=(v.muede[p]||0)+.5+tot;
  if(W)for(const[s,seite]of[[k.a,'a'],[k.b,'b']]){
   if(this.mensch(s))continue;
   const S=v.staemme[s];
   S.stimmung=kl(S.stimmung+(e.sieger===seite?.06:e.sieger?-.06:-.02),0,1);
   // Geschlagene lecken ihre Wunden
   if(e.sieger&&e.sieger!==seite)S.letzterZug=Math.max(S.letzterZug,this.tag+1)}
  if(e.spieler){
   const clan=k[e.spieler]==='clan'||(k.b==='clan'&&e.spieler==='b'),gewonnen=clan&&e.sieger===e.spieler;
   if(gewonnen){
    R.zaehle(v,'sieg');
    this.ansehen(k.b==='clan'?'abwehr':'kampf');
    for(const pid of[...k.A,...k.B])if(v.leute[pid].stamm==='clan'&&!v.leute[pid].tot)F.anlass(v,pid,'verteidigt');
    if(e.gnade)for(const[pid,x]of Object.entries(e.leute))if(x.lage==='ergeben'&&v.leute[pid].stamm!=='clan')this.verschont(pid)}}
  const wie=!e.sieger?'offen':e.sieger==='a'?'sieg':'abwehr',heim=k.b==='clan'&&k.art==='lager',liegt=erg.nieder.filter(id=>v.leute[id].nieder!=null);
  // Der Spieler war allein, hat niemanden getroffen und kam heil davon: das war kein Kampf, also auch keine Kunde von einer Niederlage
  if(k.art==='feld'&&k.b==='clan'&&k.stark&&!k.stark[1]&&!k.traf&&!tot&&!erg.nieder.length&&e.sieger!=='b')erg.entkommen=1;
  // Keine Toten, aber jemand von uns liegt noch am Boden: dann steht das in der Meldung statt einer Null
  if(erg.entkommen);
  else if(!tot&&liegt.length)this.melde('liegt.'+(heim&&e.sieger==='a'?'beute':e.sieger?'sieg':'offen'),['s:'+k.a,'s:'+k.b,heim&&e.sieger==='a'?erg.beute:'s:'+(k[e.sieger]||k.a),'p:'+liegt.join(),+(k.art==='lager'),erg.beute],'kampf');
  else this.melde((k.art==='lager'?'ueberfall.':'treffen.')+(heim?'clan.':'')+wie,['s:'+k.a,'s:'+k.b,tot,erg.beute],k.a==='clan'||k.b==='clan'?'kampf':'krieg');
  if(k.erster&&k.b==='clan')this.mahne();
  // Ohne den Spieler gehalten: das Verdienst seiner Nachfolge
  if(heim&&e.sieger==='b'&&!k.echt&&!e.spieler&&e.leute[v.nachfolger]&&!v.leute[v.nachfolger].tot)this.melde('haelt',['p:'+v.nachfolger],'gut');
  if(e.sieger&&k[e.sieger]==='clan'&&!this.mensch(k[e.sieger==='a'?'b':'a']))this.gnade(k[e.sieger==='a'?'b':'a']);
  if(W)for(const z of[za,zb])if(z){
   z.gekaempft=1;
   if(z.spieler){z.zu='spieler';z.ernte=erg.beute;z.beute=0}
   else if(z.leute.length)this.kehrt(z,z.s);
   else this.loese(z)}}

 // Ein fast besiegter Stamm schickt jemanden mit einer Gabe und bittet, in Ruhe gelassen zu werden
 gnade(s){
  const S=this.v5.staemme[s],n=this.erwachsene(s).length;
  if(n<2||n>TAL.gnadeAb||this.bez('clan',s)>=TAL.gnade||S.gnade&&this.tag-S.gnade<TAL.gnadeAlle)return;
  const gabe=Math.floor(Math.min(S.vorrat,TAL.gnadeGabe));
  S.gnade=this.tag;S.vorrat-=gabe;
  if(gabe)this.U.lege(gabe);
  this.setze('clan',s,TAL.gnade);
  this.melde('gnade',['s:'+s,gabe],'wichtig')}

 // ---------- Der Spieler und die Staemme ----------
 // Jede …Grund-Funktion liefert null, wenn es geht, sonst einen Schluessel unter v5.staemme.grund
 handelGrund(s,i){
  const v=this.v5,S=v.staemme[s],a=TAUSCH[s]?.[i];
  if(!a||!this.steht(s))return'zerfallen';
  if(this.ruht(s))return'vorbei';
  if(!R.darf(v,'handel'))return'rang';
  if(this.bez('clan',s)<TAL.feind)return'feind';
  if(S.handel?.tag===this.tag&&S.handel.n>=TAL.handelTag)return'heute';
  return Object.entries(a.gib).every(([w,n])=>this.U.hab(w)>=n)?null:'ware'}
 handle(s,i){
  if(this.handelGrund(s,i))return false;
  const S=this.v5.staemme[s],a=TAUSCH[s][i];
  for(const w in a.gib)this.U.gib(w,-a.gib[w]);
  for(const w in a.nimm)w==='fisch'?this.U.lege(a.nimm[w]):this.U.gib(w,a.nimm[w]);
  if(this.mensch(s))this.schicke(s,a.gib);
  S.handel=S.handel?.tag===this.tag?{tag:this.tag,n:S.handel.n+1}:{tag:this.tag,n:1};
  this.aendere('clan',s,TAL.handel);
  this.ansehen('handel');
  return true}
 gabeGrund(s,was){
  const g=GABEN[was];
  if(!g||!this.steht(s))return'zerfallen';
  if(this.ruht(s))return'vorbei';
  if(this.v5.geschenk[s]===this.tag)return'heute';
  return Object.entries(g.gib).every(([w,n])=>this.U.hab(w)>=n)?null:'ware'}
 schenke(s,was){
  if(this.gabeGrund(s,was))return 0;
  const g=GABEN[was];
  for(const w in g.gib)this.U.gib(w,-g.gib[w]);
  if(this.mensch(s))this.schicke(s,g.gib);
  this.v5.geschenk[s]=this.tag;
  this.ansehen('gabe');
  return this.aendere('clan',s,g.n*(WESEN[s].mag===was?1.35:1)*({krieg:TAL.gabeKrieg,feind:TAL.gabeFeind}[this.lage('clan',s)]||1))}
 // Bereitschaft zum Frieden: Beziehung, dazu Kriegsmuedigkeit und Schwaeche
 bereitschaft(s){
  const v=this.v5,S=v.staemme[s];
  // milde: auf dem Grossen Treffen redet es sich leichter
  return this.bez('clan',s)+(this.milde?12:0)+4*(v.muede[paar('clan',s)]||0)+(S.stimmung<.35?10:0)+(this.erwachsene(s).length<=3?15:0)}
 friedenGrund(s){
  if(!this.steht(s))return'zerfallen';
  if(this.mensch(s))return'vorbei';
  if(!R.darf(this.v5,'frieden'))return'rang';
  if(this.bez('clan',s)>TAL.frieden)return'schon';
  return this.v5.staemme[s].angebot===this.tag?'heute':null}
 // liefert 'ja', 'nein' oder einen Grund
 friede(s){
  const g=this.friedenGrund(s);
  if(g)return g;
  this.v5.staemme[s].angebot=this.tag;
  if(this.bereitschaft(s)<TAL.friedenAb)return'nein';
  for(const z of this.v5.zuege)if(z.von===s&&z.ziel==='clan'&&(z.zu==='hin'||z.zu==='sammeln'))this.kehrt(z);
  this.setze('clan',s,Math.max(this.bez('clan',s),TAL.friedenAuf));
  return'ja'}
 buendnisGrund(s){
  if(!this.steht(s))return'zerfallen';
  if(this.mensch(s))return'vorbei';
  if(!R.darf(this.v5,'buendnis'))return'rang';
  if(this.verbuendet(s))return'schon';
  return this.v5.staemme[s].angebot===this.tag?'heute':null}
 buendnis(s){
  const g=this.buendnisGrund(s);
  if(g)return g;
  this.v5.staemme[s].angebot=this.tag;
  if(this.bez('clan',s)+(this.milde?10:0)<TAL.bundAb&&this.v5.einladung?.von!==s)return'nein';
  if(this.buende){const g=this.buende.grund('clan',s);if(g)return g;this.buende.schliesse('clan',s);const S=this.v5.staemme[s];if(!S.bundTag){S.bundTag=this.tag;this.ansehen('buendnis')}this.melde('bd.wir',['s:'+s],'gut');return'ja'}
  this.setze('clan',s,TAL.bundAuf);
  return'ja'}
 // Der Spieler verletzt einen Fremden. Im laufenden Kampf und im Krieg aendert das nichts mehr
 angriff(s){
  const v=this.v5,S=v.staemme[s];
  if(!this.steht(s)||this.feind('clan',s)||this.jetzt<(S.zorn||0))return 0;
  S.zorn=this.jetzt+2;
  if(this.bez('clan',s)>=TAL.feind)this.ansehen('angriff');
  return this.aendere('clan',s,TAL.angriff)}
 verschont(id){
  const d=this.v5.leute[id];
  if(!d||d.tot||d.stamm==='clan')return;
  F.kennen(this.v5,id);
  this.ansehen('verschont');
  this.aendere('clan',d.stamm,TAL.verschont)}
 // Einen Aufgebenden toeten: der Tod selbst laeuft ueber tod()
 grausam(id){
  const d=this.v5.leute[id];
  if(!d||d.stamm==='clan')return;
  this.ansehen('grausam');
  this.aendere('clan',d.stamm,TAL.grausam)}
 // Eigener Zug. allein: der Clan zieht ohne den Spieler und wird gerechnet (Kriegsziel, Rang 6)
 zugGrund(ziel,ids=[],allein=false){
  const v=this.v5,K=new Set(this.kaempfer('clan',50).map(d=>d.id));
  if(!this.steht(ziel))return'zerfallen';
  if(this.friedenszeit)return'waffenruhe';
  if(!R.darf(v,allein?'kriegsziel':'zug'))return'rang';
  if(v.zuege.some(z=>z.von==='clan'))return'schon';
  if(this.bez('clan',ziel)>TAL.frieden||this.ruht(ziel))return'freund';
  if(ids.length>R.zugGroesse(v))return'zahl';
  if(allein&&ids.length<2)return'zwei';
  if(!ids.every(id=>K.has(id)))return'kann';
  return ids.every(id=>v.leute[id].zu>=TAL.willig)?null:'will'}
 fuehre(ziel,ids,allein=false){
  if(this.zugGrund(ziel,ids,allein))return null;
  const v=this.v5,leute=[...ids];
  for(const s of this.buende?this.buende.helfer(ziel):STAEMME)if(s!==ziel&&this.steht(s)&&this.verbuendet(s))for(const d of this.kaempfer(s,TAL.leben).slice(0,TAL.helfer))leute.push(d.id);
  const z={id:this.kennung('z'),von:'clan',ziel,zu:allein?'hin':'spieler',ab:this.jetzt,leute,strecke:this.weg('clan',ziel).laenge,beute:0};
  if(!allein)z.spieler=1;
  v.zuege.push(z);
  this.ruf('zug',z);
  return z}
 // Der Spieler steht mit seinem Zug vor dem fremden Lager
 greifAn(zid){
  const z=this.v5.zuege.find(z=>z.id===zid);
  if(!z||z.zu!=='spieler'||z.gekaempft||!this.steht(z.ziel)||this.ruht(z.ziel))return null;
  // Kaempfen dort schon andere, geht deren Kampf erst zu Ende
  if(this.welt)for(const k of this.v5.kaempfe.filter(k=>k.art==='lager'&&k.b===z.ziel))this.fertig(k.id,this.rechne(k));
  if(this.bez('clan',z.ziel)>=TAL.krieg)this.aendere('clan',z.ziel,TAL.angriff);
  z.zu='kampf';z.s=z.strecke;
  return this.beginne({art:'lager',a:'clan',b:z.ziel,A:[...z.leute],B:this.kaempfer(z.ziel).map(d=>d.id),zug:z.id,zug2:null,ort:[...ORTE[z.ziel]],...z.erster&&this.mensch(z.ziel)?{erster:1}:{},...z.leise?{leise:1}:{}})}
 heimkehr(zid){
  const z=this.v5.zuege.find(z=>z.id===zid&&z.spieler);
  if(!z)return;
  // Ein begonnener Kampf wird erst zu Ende gerechnet
  const k=this.v5.kaempfe.find(k=>k.zug===zid);
  if(k&&this.welt)this.fertig(k.id,this.rechne(k));
  this.loese(z)}

 // ---------- Familie mit Fremden ----------
 bundGrund(id){const d=this.v5.leute[id];if(d&&d.stamm!=='clan'&&this.mensch(d.stamm))return'nie';return F.bundGrund(this.v5,id,d&&d.stamm!=='clan'?this.bez('clan',d.stamm):null)}
 // Annahme gibt true; eine zu fruehe Frage kostet etwas Zuneigung
 frageBund(id){
  const v=this.v5,d=v.leute[id],g=this.bundGrund(id);
  if(g){if(g==='zuneigung')F.zuneigung(d,-3);return false}
  if(d.stamm!=='clan'){this.aendere('clan',d.stamm,8);this.ziehtEin(d)}
  if(v.gast?.id===id)v.gast=null;
  F.verbinde(v,v.leute.du,d);
  this.ansehen('bund');
  this.melde('bundDu',['p:'+id],'gut');
  this.ruf('bund',v.leute.du,d);
  return true}
 kindGrund(){return F.kindGrund(this.v5,{vorrat:this.U.vorrat(),stufe:this.U.stufe()})}
 wuenscheKind(){
  if(this.kindGrund())return null;
  this.U.nimm(F.FAMILIE.kostet);
  return F.erwarte(this.v5,'du',this.v5.partner,'clan')}
 nimmFindel(){
  const d=F.nimmFindel(this.v5);
  if(!d)return null;
  this.ansehen('findel');
  this.melde('findelBleibt',['p:'+d.id],'gut');
  this.ruf('neu',d);
  return d}
 nimmWaise(id){
  const d=this.v5.leute[id],von=d?.stamm;
  if(!F.nimmWaise(this.v5,id))return false;
  if(von!=='clan'){this.wechsle(d,'clan');F.kennen(this.v5,id);this.aendere('clan',von,4);this.ruf('neu',d)}
  this.ansehen('findel');return true}
 // Geschenk an eine Person: kostet Waren, bringt Zuneigung
 beschenke(id,was){
  const g=F.GABEN[was];
  if(!g||F.gabeGrund(this.v5,id)||!Object.entries(g.gib).every(([w,n])=>this.U.hab(w)>=n))return 0;
  for(const w in g.gib)this.U.gib(w,-g.gib[w]);
  return F.gib(this.v5,id,was)}

 // ---------- Was der Spieler tut ----------
 erlegt(art){const n=R.erlegt(this.v5,art);if(n)this.ruf('ansehen',n,'erlegt');return n}
 gebracht(mahlzeiten){const n=R.gebracht(this.v5,mahlzeiten);if(n)this.ruf('ansehen',n,'beute');return n}
 // Wer fuer eine Aufgabe gerade nicht in Frage kommt: 'alt' zieht nicht mehr in den Kampf (kaempfer), 'fort' ist auf einem Zug
 amtGrund(d,amt){return amt==='kampf'&&d.alter>=F.FAMILIE.alt?'alt':this.unterwegs().has(d.id)?'fort':null}
 // Aufgabe zuteilen (Rang 4) und Nachfolge bestimmen (Rang 6)
 teileZu(id,amt){
  const d=this.v5.leute[id];
  if(!R.darf(this.v5,'aufgaben')||!d||d.tot||d.stamm!=='clan'||id==='du'||!istErwachsen(d)||!AEMTER.includes(amt)||this.amtGrund(d,amt))return false;
  // Wer die Aufgabe bisher hatte, tauscht mit
  const alt=this.erwachsene('clan').find(x=>x.amt===amt);
  if(alt&&alt!==d&&amt!=='kampf'&&amt!=='sammeln')alt.amt=d.amt;
  d.amt=amt;
  return true}
 bestimme(id){
  const d=this.v5.leute[id];
  if(!R.darf(this.v5,'nachfolger')||!d||d.tot||d.stamm!=='clan'||id==='du'||!istErwachsen(d))return false;
  if(this.v5.nachfolger!==id)this.melde('nachfolger',['p:'+id],'gut');
  this.v5.nachfolger=id;
  return true}

 // ---------- Fuer Blaetter ----------
 uebersicht(){
  return STAEMME.map(s=>{
   const S=this.v5.staemme[s],L=this.leute(s),n=this.bez('clan',s);
   return{id:s,ort:ORTE[s],zerfallen:S.zerfallen,bez:n,lage:this.lage('clan',s),erwachsene:L.filter(istErwachsen).length,kinder:L.filter(d=>!istErwachsen(d)).length,kaempfer:this.kaempfer(s).length,anfuehrer:S.anfuehrer,vorrat:S.vorrat<8?0:S.vorrat<TAL.satt?1:2,stimmung:S.stimmung,unterwegs:this.v5.zuege.some(z=>z.von===s&&z.zu!=='sammeln')}})}
 linien(){
  const da=PARTEIEN.filter(s=>this.steht(s)),L=[];
  for(let i=0;i<da.length;i++)for(let j=i+1;j<da.length;j++)L.push({a:da[i],b:da[j],bez:this.bez(da[i],da[j]),lage:this.lage(da[i],da[j])});
  return L}}

// Stammesnamen im Satz stehen mit Artikel: die Raben, les Corbeaux, Korparna. Wo einer am Anfang steht, wird er gross
const gross=s=>s.replace(/(^|[.!?]\s+)(\p{Ll})/gu,(_,a,b)=>a+b.toUpperCase());
export const imSatz=(t,k,s,...a)=>gross(t(k,t('v5.staemme.die.'+s),...a));
// Anzahl als ganzer Satz: unter dem Schluessel stehen [einer, viele] oder, wenn auch nichts eine Nachricht ist, [keiner, einer, viele]. Ohne Fassung fuer nichts bleibt der Satz weg
export function zahlSatz(t,k,n){const L=t('v5.staemme.satz.'+k);n=Math.max(0,Math.round(n)||0);return(L.length>2?L[Math.min(n,2)]:n?L[n>1?1:0]:'').replace('{0}',n)}
// Namen im Satz: A, B und C
export const undListe=(t,L)=>L.length>1?L.slice(0,-1).join(t('v5.zeichen.liste'))+t('v5.zeichen.und')+L.at(-1):L[0]||'';
// Kaempfe in ganzen Saetzen, aus unserer Sicht, wenn wir dabei waren. Gespeichert sind Zahlen (Tote, Beute), so wie in alten Staenden.
// w: [Angreifer, Angegriffener, Tote, Beute]; bei liegt.*: [Angreifer, Angegriffener, Sieger oder Beute, wer am Boden lag, 1 im Lager, Beute]
function kampfText(e,t,wer,die){
 const[a,b]=e.w,X=e.k.split('.'),art=X.at(-1),liegt=X[0]==='liegt',lager=X[0]==='ueberfall'||liegt&&!!(e.w[4]||art==='beute'),wir=a==='s:clan'?'a':b==='s:clan'?'b':'',feind=die(wir==='a'?b:a);
 const sieger=liegt?art==='offen'?'':art==='beute'||e.w[2]===a?'a':'b':{sieg:'a',abwehr:'b'}[art]||'',beute=sieger!=='a'||!lager?0:liegt?art==='beute'?e.w[2]:e.w[5]:e.w[3];
 const k=lager?(wir==='b'?'ueberfall.clan.':wir?'ueberfall.wir.':'ueberfall.')+(sieger==='a'?'sieg':'abwehr'):wir?'treffen.wir.'+(!sieger?'offen':sieger===wir?'sieg':'niederlage'):'treffen.'+art;
 const namen=liegt?e.w[3].slice(2).split(',').map(wer):0,opfer=namen?t('v5.staemme.satz.nieder')[+(namen.length>1)].replace('{0}',()=>undListe(t,namen)):zahlSatz(t,'tote',e.w[2]);
 return t('v5.staemme.kunde.'+k,wir?feind:die(a),die(b),opfer,zahlSatz(t,wir==='a'?'erbeutet':'beute',beute)).replace(/ {2,}/g,' ').trim()}
// Kunde als Text, ein Stamm in Klammern ohne Artikel: t ist die Uebersetzung aus sprache.js, name(d) der angezeigte Name (im Spiel ctx.name: die Sechs heissen je Sprache anders)
export function kundeText(e,t,v5,name=d=>d.name){
 const wer=id=>v5.leute[id]?name(v5.leute[id]):'?',die=w=>t('v5.staemme.die.'+w.slice(2));
 if(/^(ueberfall|treffen|liegt)\./.test(e.k))return gross(kampfText(e,t,wer,die));
 if(e.k==='gnade')return gross(t('v5.staemme.kunde.gnade',die(e.w[0]),zahlSatz(t,'schickt',e.w[1])).trim());
 const wort=w=>typeof w!=='string'?w:w.startsWith('s:')?t('v5.staemme.name.'+w.slice(2)):w.startsWith('g:')?t('v7.siedlung.ort.'+w.slice(2)):w.startsWith('p:')?w.slice(2).split(',').map(wer).join(t('v5.zeichen.liste')):w;
 const setz=(_,klammer,i)=>{const w=e.w[i];return klammer?klammer+wort(w):typeof w==='string'&&w.startsWith('s:')?die(w):wort(w)};
 return gross(e.k==='aufstieg'?t('v5.staemme.kunde.aufstieg',t('v5.rang.name.'+R.RAENGE[e.w[0]].id)):t('v5.staemme.kunde.'+e.k,...e.w.map((_,i)=>'\u0001'+i)).replace(/([(（]?)\u0001(\d)/g,setz))}

// Teil fuer den Verteiler (anschluss.js): verbindet die Rechnung mit Dorf und Uhr. V5.melde(alsTeil(V5))
export function alsTeil(V5,zusatz={}){
 const T_={name:'staemme',St:null,uhr:null,
  bereit(ctx){
   const D=ctx.D;
   T_.uhr=()=>ctx.S.Uhr;
   T_.St=ctx.St=new Staemme(ctx.v5(),{
    grad:()=>ctx.ein?.grad,gefallen:()=>ctx.J.leben<=0,
    hilft(d){const q=ctx.v5().krieger?.liegt?.[d.id];return T_.St.sprung&&(!q||Math.hypot(q[0]-ORTE.clan[0],q[1]-ORTE.clan[1])<30)},
    vorrat:()=>D.v.vorrat,nimm:n=>{D.v.vorrat=Math.max(0,D.v.vorrat-n)},lege:n=>D.lege(n),jeTag:()=>D.jeTag,stufe:()=>D.v.stufe,
    salbe:()=>D.hab('salbe'),nimmSalbe:()=>D.zahle({salbe:1}),hab:a=>D.hab(a),
    // Pfeile kommen in den Koecher, nicht in den Beutel
    gib(a,n){const J=ctx.J;if(a==='pfeile')J.mun.pfeil=Math.min(J.max.pfeil,J.mun.pfeil+n);else D.gib(a,n)},
    tod:(...a)=>ctx.Lb.tod(...a),ruf:(...a)=>V5.ruf(...a),...zusatz},{v4:ctx.st.v4,st:ctx.st})},
  auf(){
   const u=T_.uhr(),St=T_.St;
   St.stelle(u.tag,u.stunde);
   if(St.welt){St.ohneKoerper();for(const s of St.fern())St.ruhe(s)}// niemand ist schon da, wenn die Welt aufgeht (gegen.js meldet sie an)
   // Der Spieler beginnt immer im eigenen Lager, sein Zug ist also heimgekehrt
   for(const z of St.v5.zuege.filter(z=>z.spieler&&z.von==='clan')){St.heimkehr(z.id);V5.ruf('zugHeim',z)}},
  zeit(h,sprung){T_.St.zeit(h,sprung)},
  hoert:{
   tod(d){T_.St.nachTod(d)},
   erlegt(e){if(e.meins)T_.St.erlegt(e.art)},
   vorrat(mahlzeiten){T_.St.gebracht(mahlzeiten)},
   jagd(){T_.St.ansehen('jagd')},
   auftrag(id,a){T_.St.ansehen('auftrag');F.anlass(T_.St.v5,a.p,'auftrag')}}};
 return T_}
