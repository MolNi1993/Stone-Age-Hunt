// Personen als Datensaetze: Zugriff, Altersstufen, Verwandtschaft, Partnerregel, Aemter. Reine Rechnung, laeuft in node
// Die Regeln darauf (Altern, Geburten, Rang, Staemme) stehen in familie.js, rang.js und staemme.js
import {FREMDE,BEZ_ANFANG,NAMEN_NEU,TAFEL,artVon} from './stammtafel.js';
export const STAEMME=['clan',...FREMDE];
// Beziehungen zu Beginn; Schluessel: beide Kennungen alphabetisch
const BEZ=BEZ_ANFANG;
export const paar=(a,b)=>a<b?a+'|'+b:b+'|'+a;

// ---- Namen: erfunden, kurz, in allen Sprachen sprechbar ----
const NAMEN={
 clan:{
  f:'Aila Runi Sela Taja Ivra Nuka Yelu Edra Hanu Lovi Rivu Mirin Solu Tamra Vela Nalu Olin Kesa Fena Junu Tilu Ruma Elun Dalin Wena Asra Anuri Belna Cesa Eyla Faru Gisa Hesa Ilani Kiru Lenu Nira Odani Palu Sihu Teva Umari Vari Wila Zelu Amri Birani Denu Eluni Haru Imra Kalu Lisu Melu Niru Omi Rasu Sura Tani Veru Winu Yumi Alka Tesna Rilu Savi',
  m:'Bero Karo Joruk Alvo Mikor Tarno Urko Halvo Enok Rasko Siro Timko Brano Dorin Falko Garo Ilko Jarun Lorno Marun Nerok Orvo Pello Rokan Sarno Tovin Arko Balvo Denno Edrik Farok Gerko Harun Irvo Jalko Kesto Ludok Noro Ordok Parko Rendo Sakon Tibor Ulmo Vando Warko Yaron Zuko Ansgo Birko Dargo Eskil Fendo Gorro Hasko Ivark Jesko Korbo Lasko Mendo Norvo Osmo Rulko Tamko Vesko'},
 raben:{
  f:'Skara Korva Nyra Zira Ravka Isra Tikra Sena Marka Kesra Vesra Karis Zorina Irka Nokra Sirka Tenka Ulka Vaska Kirra Dresa Eskra Akra Jeska Morra Orska',
  m:'Varok Drun Korun Ralko Zerko Rukan Sarko Skiro Tasko Vorik Nakor Kerak Dravo Grivo Izrak Jarko Krelo Morvan Noruk Orik Raskan Sivor Torvik Ulrak Yakor Zadro'},
 baeren:{
  f:'Borga Hulda Marga Tarra Grima Olda Senga Brana Wulka Dorra Torga Ursa Barka Gorna Holma Jorda Landa Morna Norga Rodna Sunda Tolma Ulma Varga Warda Zolda',
  m:'Urs Gorm Brok Balor Morgo Rurik Odo Bork Dolgo Gundo Hadro Holgo Jorgo Kolbo Lomar Magno Norbo Osko Ragor Sturo Tolgo Ulbo Varn Wolmo Yorg Dagor'},
 otter:{
  f:'Liva Sanni Marei Onda Welina Finia Alva Nerea Tuli Suvi Luma Nila Ilva Malia Osia Peli Ronia Selva Tisa Ulia Vianu Yola Zelia Dela Halia Inea',
  m:'Lauro Nilo Joki Pelio Arvo Olli Kalo Sielo Tarmo Veli Aro Bilo Delo Elio Filo Ivo Jaro Luvo Milo Novi Omeo Runo Sulo Toivo Usko Vilo Wilmo'}};
for(const s in NAMEN_NEU)NAMEN[s]={...NAMEN_NEU[s]};
for(const s in NAMEN)for(const w in NAMEN[s])NAMEN[s][w]=NAMEN[s][w].split(' ');
export const namen=(stamm,w)=>(NAMEN[stamm]||NAMEN.clan)[w==='m'?'m':'f'];

// ---- Alter ----
// Einzige Pruefstelle fuer erwachsen: Kampf, Partnerschaft, Tod und Begleitung fragen nur hier
export const istErwachsen=d=>!!d&&typeof d.alter==='number'&&d.alter>=18;
// Darf dieser Koerper im Kampf weder Ziel noch getroffen werden? w ist eine Huelle, ein zahmes Tier oder ein Tier; bei Huellen ist w.d der
// Datensatz, bei Tieren eine Zahl. Zielwahl, Geschosse und Nahkampf fragen hier selbst nach, auch wenn die Huelle ihr kind vergessen hat
export const geschont=w=>!!w.kind||!!w.d&&typeof w.d==='object'&&!istErwachsen(w.d);
export const stufe=d=>d.alter<3?'saeugling':d.alter<12?'kind':d.alter<18?'jugend':d.alter<55?'erwachsen':'alt';
// Amt, bei Kindern die Altersstufe: danach richten sich Tageslauf, Gespraech und Auftraege
export const rolle=d=>istErwachsen(d)?d.amt||'sammeln':stufe(d);

// ---- Zugriff ----
// Der Spieler selbst: 'du', die Spieler anderer Clans heissen 'stamm~du' (mitsicht.js)
export const istDu=id=>id==='du'||id.endsWith('~du');
let jetzt=null;// zuletzt geladener Stand, damit person(id) ohne ihn auskommt
export const person=(id,v5=jetzt)=>v5?.leute?.[id]||null;
// ohne Filter alle Datensaetze, auch Tote und 'du'; Funktion: Filter darueber; Stammkennung: die Lebenden des Stamms ohne 'du'
export function leute(v5=jetzt,filter){
 const L=Object.values(v5.leute);
 if(typeof filter==='string')return L.filter(d=>d.stamm===filter&&!d.tot&&!istDu(d.id)&&!d.heim);// ohne die Leute in den Siedlungen (gebiet.js)
 return filter?L.filter(filter):L}

// Zufall mit gespeichertem Zustand (mulberry32), Werte 0 bis unter 1
export function wuerfel(v5){
 v5.wuerfel=(v5.wuerfel+0x6D2B79F5)>>>0;
 let t=v5.wuerfel;
 t=Math.imul(t^t>>>15,t|1);
 t^=t+Math.imul(t^t>>>7,t|61);
 return((t^t>>>14)>>>0)/4294967296}

// ---- Verwandtschaft ----
// Verwandt ist, wer bis zu den Grosseltern einen gemeinsamen Vorfahren hat: Eltern, Kinder, Grosseltern, Enkel, Geschwister, Onkel und Tante,
// Neffe und Nichte, Vetter und Base. Pflegeeltern zaehlen wie Eltern, die eigene Person gilt als verwandt
export function verwandt(a,b,v5=jetzt){
 if(!a||!b||a.id===b.id)return true;
 const eltern=d=>[...(d?.eltern||[]),...(d?.pflege||[])],vor=d=>{const E=eltern(d);return[d.id,...E,...E.flatMap(id=>eltern(person(id,v5)))]},A=new Set(vor(a));
 return vor(b).some(id=>A.has(id))}
// Einzige Stelle, die eine Partnerschaft mit dem Spieler erlaubt. Wer als Kind bekannt wurde, ist nie waehlbar
export function darfPartner(d,ich,v5=jetzt){
 if(!d||!ich||d.id===ich.id||d.id==='lumi'||ich.id==='lumi')return false;
 if(!istErwachsen(d)||!istErwachsen(ich)||d.tot||ich.tot)return false;
 if(!(typeof d.kennenAlter==='number'&&d.kennenAlter>=18))return false;
 const gebunden=x=>!!x.partner&&!person(x.partner,v5)?.tot;
 // Schwiegerkinder bleiben Schwiegerkinder, auch wenn sie verwitwet sind
 const E=x=>[...(x?.eltern||[]),...(x?.pflege||[])],vomEnkel=id=>{const L=E(person(id,v5));return L.includes(ich.id)||L.some(e=>E(person(e,v5)).includes(ich.id))};
 if([...(d.fruehere||[]),d.partner].some(id=>id&&vomEnkel(id)))return false;
 return !gebunden(d)&&!gebunden(ich)&&!verwandt(d,ich,v5)}

// ---- Aemter ----
// Aemter, die ein Stamm immer besetzt haben will; der Rest kaempft oder sammelt
export const AEMTER={clan:['aelteste','jagd','feuer','heilkunde','steinschlag'],raben:['aelteste','heilkunde'],baeren:['aelteste','feuer'],otter:['aelteste','heilkunde']};
for(const s of FREMDE)AEMTER[s]??=AEMTER[TAFEL[s].art];
const NEIGT={aelteste:'sippe',jagd:'jagd',feuer:'sippe',heilkunde:'pirsch',steinschlag:'jagd',kampf:'jagd',sammeln:'pirsch'};
const eignung=(d,amt)=>amt==='aelteste'?d.alter/10:(d.neigung?.[0]===NEIGT[amt]?2:d.neigung?.[1]===NEIGT[amt]?1:0)-(stufe(d)==='alt'&&(amt==='jagd'||amt==='kampf')?5:0);
const beste=(L,amt,last={})=>L.reduce((b,d)=>!b||eignung(d,amt)-(last[d.id]||0)*1.5>eignung(b,amt)-(last[b.id]||0)*1.5?d:b,null);
export const erwachsene=(v5,stamm)=>leute(v5,stamm).filter(istErwachsen);
// Freie Aemter neu verteilen: erst wer nur kaempft oder sammelt. Liefert [{id,von,zu}] der Wechsel
export function nachfolge(v5,stamm){
 const L=erwachsene(v5,stamm),neu=[],setze=(d,amt)=>{neu.push({id:d.id,von:d.amt,zu:amt});d.amt=amt};
 for(const d of leute(v5,stamm))if(!istErwachsen(d))d.amt=null;
 for(const amt of AEMTER[stamm]||[]){
  if(L.some(d=>d.amt===amt))continue;
  const frei=L.filter(d=>!d.amt||d.amt==='kampf'||d.amt==='sammeln');
  // zur Aeltesten wird, wer am meisten Winter zaehlt; das Amt, das dabei frei wird, kommt in dieser Schleife spaeter dran
  if(frei.length)setze(beste(amt==='aelteste'?L:frei,amt),amt)}
 for(const d of L){
  if(!d.amt)setze(d,d.neigung?.[0]==='jagd'&&stufe(d)!=='alt'?'kampf':'sammeln');
  else if(d.amt==='kampf'&&stufe(d)==='alt')setze(d,'sammeln')}
 const s=v5.staemme[stamm],a=person(s?.anfuehrer,v5);
 if(s&&s.anfuehrer!=='du'&&(!a||a.tot||a.stamm!==stamm||!istErwachsen(a)))
  s.anfuehrer=(stamm==='clan'?dienste(v5).aelteste:null)||L.reduce((b,d)=>!b||wucht(d)>wucht(b)?d:b,null)?.id||null;
 return neu}
const wucht=d=>d.mut+d.kraft-(stufe(d)==='alt'?1:0);
// Wer macht was? {amt:id}: der Inhaber, sonst eine Vertretung aus den Erwachsenen, ohne Erwachsene null
export function dienste(v5,stamm='clan'){
 const L=erwachsene(v5,stamm),aus={},last={};
 for(const amt of AEMTER[stamm]||[])aus[amt]=L.find(d=>d.amt===amt)?.id||null;
 for(const amt in aus)if(!aus[amt]){const d=beste(L,amt,last);if(d){aus[amt]=d.id;last[d.id]=(last[d.id]||0)+1}}
 return aus}

// Wer den Spieler begleiten kann: Erwachsene, die jagen oder kaempfen, notfalls wer die Jagd vertritt
export const kannMit=(d,v5=jetzt)=>istErwachsen(d)&&!d.tot&&d.nieder==null&&d.stamm==='clan'&&d.id!=='du'&&(d.amt==='jagd'||d.amt==='kampf'||dienste(v5).jagd===d.id);
// nach Vorrang: zuletzt gewaehlter Gefaehrte, Dako, Jaeger, Kaempfer; Alte zuletzt
export function begleiter(v5){
 const rang=d=>(d.id===v5.gefaehrte?8:0)+(d.id==='dako'?4:0)+(d.amt==='jagd'?2:0)+d.mut-(stufe(d)==='alt'?3:0);
 return leute(v5,'clan').filter(d=>kannMit(d,v5)).sort((a,b)=>rang(b)-rang(a))}

// ---- Neue Personen ----
// fester Wert 0 bis unter 1 aus der Kennung: gleiche Person, gleiches Aussehen
const streu=(id,n)=>{let h=n*7919+17;for(const c of id)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;h^=h>>>13;return(Math.imul(h,2246822519)>>>0)/4294967296};
// Faerbung ueber den Modellfarben: Haar mit Hoehe, ab der sie gilt, und Leder
const HAAR=[null,[.27,.25,.24,1.45],[.62,.52,.46,1.45],[.80,.64,.52,1.45]],LEDER=[null,[.74,.58,.48],[1.12,.98,.84],[.86,.80,.74]];
export function neuePerson(v5,o={}){
 let n=Object.keys(v5.leute).length;
 const zs=v5.zusatz||'';while(v5.leute['p'+n+zs])n++;// zusatz: Clan gegen Clan, damit zwei Browser nie dieselbe Kennung vergeben
 const id=o.id||'p'+n+zs,w=o.w==='m'?'m':'f',alter=o.alter??20,stamm=o.stamm||'clan',gross=alter>=18,s=k=>streu(id,k);
 const da=new Set(leute(v5).map(d=>d.name)),L=namen(stamm,w),frei=L.filter(x=>!da.has(x));
 const d={id,name:(frei.length?frei:L)[Math.floor(s(1)*(frei.length||L.length))],w,alter,stamm,amt:null,
  modell:alter<12?'kind':alter<55?(w==='m'?'jaeger':'jaegerin'):w==='m'?'alter':'aelteste',haut:null,haar:HAAR[Math.floor(s(2)*4)],leder:LEDER[Math.floor(s(3)*4)],
  gr:+(alter<12?.45+.0325*alter:gross?.95+.08*s(4):.84+.02*(alter-12)).toFixed(3),
  leben:gross?100:Math.round(40+2.5*alter),max:0,kraft:+(.35+.5*s(5)).toFixed(3),mut:+(.35+.5*s(6)).toFixed(3),
  neigung:[['jagd','pirsch'],['pirsch','sippe'],['sippe','jagd']][Math.floor(s(7)*3)],
  zu:20,kennenAlter:null,partner:null,eltern:[],nieder:null,krank:0,tot:null,seit:1,treu:.7,...o};
 d.id=id;
 d.max=o.max??d.leben;
 return v5.leute[id]=d}

// Die sechs der V4-Sippe: Kennung und Aussehen unveraendert
export const SECHS={
 oruna:{name:'Oruna',w:'f',alter:57,amt:'aelteste',modell:'aelteste',gr:.955,kraft:.3,mut:.6,neigung:['sippe','pirsch'],zu:25},
 suni:{name:'Suni',w:'f',alter:27,amt:'heilkunde',modell:'jaegerin',gr:.97,kraft:.45,mut:.5,neigung:['sippe','pirsch'],zu:25},
 tork:{name:'Tork',w:'m',alter:43,amt:'steinschlag',modell:'alter',gr:1.02,kraft:.7,mut:.6,neigung:['sippe','jagd'],zu:20},
 dako:{name:'Dako',w:'m',alter:29,amt:'jagd',modell:'jaeger',gr:1,kraft:.75,mut:.8,neigung:['jagd','pirsch'],zu:25},
 neva:{name:'Neva',w:'f',alter:33,amt:'feuer',modell:'jaegerin',haut:'haut_neva',haar:[.27,.25,.30,1.45],leder:[.74,.58,.48],gr:.985,kraft:.5,mut:.6,neigung:['sippe','jagd'],zu:20},
 lumi:{name:'Lumi',w:'f',alter:8,modell:'kind',gr:.72,kraft:.2,mut:.7,neigung:['pirsch','sippe'],zu:40}};
const einer=(v5,id,tag)=>neuePerson(v5,{haar:null,leder:null,...SECHS[id],id,neigung:[...SECHS[id].neigung],kennenAlter:SECHS[id].alter,seit:tag,treu:1});
// Der Spieler steht nur fuer Stammbaum und Verwandtschaft in der Liste: ohne Angabe von Geschlecht und Aussehen
const spieler=(v5,tag)=>Object.assign(neuePerson(v5,{id:'du',name:'',alter:24,kennenAlter:24,zu:100,seit:tag,treu:1}),{w:null,modell:null,haar:null,leder:null});

// ---- Spielstand ----
const LEER=()=>({fassung:1,wuerfel:1234567,leute:{},
 staemme:Object.fromEntries(STAEMME.map(s=>[s,{vorrat:artVon(s)==='otter'?40:30,stimmung:.6,anfuehrer:s==='clan'?'oruna':null,letzterZug:0,zerfallen:false}])),
 bez:{...BEZ},zuege:[],kunde:[],ansehen:0,stand:0,proben:{},partner:null,erwartet:[],graeber:[],welpe:null,fallen:[],hoehle:{},geschenk:{},alarm:null,gefaehrte:null});
const nurObjekt=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const art=x=>Array.isArray(x)?'liste':nurObjekt(x)?'objekt':typeof x==='number'?'zahl':'sonst';
// fehlende Felder in jeder Tiefe nachtragen, Vorhandenes und Unbekanntes bleibt; falsche Art (kaputter Stand) wird ersetzt
function tief(a,b){
 for(const k in b){
  if(a[k]===undefined||art(b[k])!=='sonst'&&art(a[k])!==art(b[k]))a[k]=b[k];
  else if(nurObjekt(b[k]))tief(a[k],b[k])}
 return a}
export function ergaenze(v5){
 if(!nurObjekt(v5))v5={};
 tief(v5,LEER());
 v5.stand=Math.max(0,Math.min(6,Math.floor(v5.stand)||0));// Rang 0 bis 6, siehe rang.js
 for(const[id,d]of Object.entries(v5.leute)){
  if(!nurObjekt(d)||typeof d.alter!=='number'){delete v5.leute[id];continue}
  if(d.id===id&&d.name!==undefined&&d.max>0&&Array.isArray(d.neigung)&&Array.isArray(d.eltern)&&'tot'in d&&'treu'in d)continue;
  // unvollstaendiger Datensatz: Vorgaben darunterlegen
  const o={...d,id};for(const k in o)if(o[k]===undefined)delete o[k];
  delete v5.leute[id];neuePerson(v5,o)}
 if(!v5.leute.du)spieler(v5,1);
 for(const id in SECHS)if(!v5.leute[id])einer(v5,id,1);
 regeln(v5);
 return jetzt=v5}
// Kein Stand umgeht die Regeln, gleich ob ihn jemand veraendert hat oder ob er Schaden nahm: Kinder sind nie Partner, Kaempfer, verwundet oder tot,
// ein Bund gilt beiden, und in Zuegen und Kaempfen steht nur, wen es gibt
function regeln(v5){
 const L=v5.leute,gross=id=>!!L[id]&&istErwachsen(L[id]),lebt=id=>gross(id)&&!L[id].tot,paarweise=(a,b)=>L[a].partner===b&&L[b].partner===a;
 const p=v5.partner??L.du.partner;
 v5.partner=L.du.partner=lebt(p)&&L[p].partner==='du'&&p!=='lumi'&&L[p].kennenAlter>=18?p:null;
 for(const d of Object.values(L)){
  if(!istErwachsen(d)){d.partner=d.nieder=d.tot=null;d.krank=0;if(!(d.leben>0))d.leben=d.max}
  // Tote behalten ihren Partner, fuer den Stammbaum
  if(d.partner&&!(d.tot?gross(d.partner):lebt(d.partner)&&paarweise(d.id,d.partner)))d.partner=null}
 const grosse=x=>Array.isArray(x)?[...new Set(x)].filter(id=>lebt(id)&&id!=='du'):[],liste=k=>{if(k in v5)v5[k]=Array.isArray(v5[k])?v5[k].filter(nurObjekt):[];return v5[k]||[]};
 v5.erwartet=liste('erwartet').filter(e=>e.tag>=0&&Array.isArray(e.eltern)&&e.eltern.length===2&&e.eltern.every(id=>gross(id)&&!(L[id].w==='f'&&L[id].tot))&&!(e.eltern.includes('du')&&e.eltern.includes('lumi')));
 for(const k of liste('kaempfe')){k.A=grosse(k.A);k.B=grosse(k.B);if(k.weg)k.weg=grosse(k.weg)}
 if(v5.kaempfe)v5.kaempfe=v5.kaempfe.filter(k=>STAEMME.includes(k.a)&&STAEMME.includes(k.b)&&k.um>=0&&k.bis>=0&&Array.isArray(k.ort));
 // ein Zug, dessen Kampf fehlt, kaeme nie wieder heim
 for(const z of liste('zuege'))z.leute=grosse(z.leute);
 v5.zuege=v5.zuege.filter(z=>STAEMME.includes(z.von)&&STAEMME.includes(z.ziel)&&z.ab>=0&&(z.zu!=='kampf'||v5.kaempfe?.some(k=>k.zug===z.id||k.zug2===z.id)));
 if(v5.alarm&&!(nurObjekt(v5.alarm)&&v5.zuege.some(z=>z.id===v5.alarm.zug)))v5.alarm=null;
 if(v5.alarm)v5.alarm.helfer=grosse(v5.alarm.helfer);
 if(v5.besuch){v5.besuch.leute=grosse(v5.besuch.leute);if(!v5.besuch.leute.length)v5.besuch=null}
 if(v5.gast&&!lebt(v5.gast.id))v5.gast=null;
 if(v5.nachfolger&&!(lebt(v5.nachfolger)&&L[v5.nachfolger].stamm==='clan'))v5.nachfolger=null}
// Neuer Stand; v4: vorhandener V4-Stand oder null. altstand=1: rang.js rechnet daraus Ansehen und Stand und setzt es auf 0
export function NEU5(v4=null,st={}){
 const v5=LEER(),tag=v4?.tag||1,gespielt=!!v4&&(tag>1||v4.xp>0||v4.rang>0||Object.keys(v4.erl||{}).length>0)||Object.keys(st?.best||{}).length>0;
 v5.wuerfel=(st?.saat??1234567)>>>0;
 v5.altstand=gespielt?1:0;
 spieler(v5,tag);
 for(const id in SECHS)einer(v5,id,tag);
 return jetzt=v5}
