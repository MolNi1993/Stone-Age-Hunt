// Familie: Zuneigung, Bund, Nachkommen, Wachsen, Paare, Trauer, Stammbaum. Reine Rechnung, laeuft in node
import {wuerfel,istErwachsen,verwandt,darfPartner,nachfolge,neuePerson,namen} from './personen.js';
import {tagVon,kinderGrenze} from './rang.js';import * as GR from './gross.js';import {TAFEL} from './stammtafel.js';

export const FAMILIE={
 kindJeTag:2,erwachsenJeTag:.5,erwachsen:18,alt:55,modellWechsel:12,
 adopt:.5,adoptMax:2,clanMax:16,stammMax:12,clanGeburten:10,// darueber bleibt im Clan Platz fuer die Kinder des Spielers
 dauer:2,abstand:2,vorrat:12,kostet:6,lagerstufe:2,// Kind: Tage bis zur Geburt, Pause danach, noetiger Vorrat, Mahlzeiten, Lagerstufe
 trauer:3,name:12,
 bund:60,bundRang:5,bundRangBis:3,bundRangAb:1,fremd:20,// noetige Zuneigung; je fehlendem Rang bis 3 kommen 5 dazu
 paarJeTag:.22,paarAlter:48,paarAbstand:14,paarGleich:.1,freiFuerDich:2,kindAlter:44,kindJeTagNpc:Object.fromEntries(Object.keys(TAFEL).map(s=>[s,TAFEL[s].kind])),
 // Nachkommen des Spielers: Aussicht auf ein Kind je Tag, solange weniger als zwei Kinder im Lager sind. Wer zu ihnen zieht (zuPlatz) und ihre
 // Kinder (enkelPlatz) finden auch dann noch Platz, wenn seine eigenen Kinder das Lager schon fuellen
 enkelJeTag:.2,enkelPlatz:2,zuPlatz:1,
 findelJeTag:.07,findelAb:5,findelFrist:2};
// Zuneigung je Anlass; tag: hoechstens so oft an einem Tag und Person
export const ANLASS={gespraech:{n:3,tag:1},jagd:{n:4,tag:1},rettung:{n:25,tag:9},heilung:{n:8,tag:1},verteidigt:{n:5,tag:1},auftrag:{n:4,tag:2},fest:{n:1,tag:1}};
export const GABEN={kette:{gib:{knochen:3},n:10,mag:'sippe'},blumen:{gib:{kraut:2},n:7,mag:'pirsch'},fell:{gib:{fell:1},n:8,mag:'jagd'},schmuck:{gib:{schmuck:1},n:12,mag:'sippe'}};
// Zum ersten Mal volle Freude, danach immer weniger; jedes andere Geschenk dazwischen laesst das eine wieder neu werden
const LIEB=1.5,WIEDER=[1,.5,.25];
const AMT_NEIGUNG={jagd:'kampf',pirsch:'sammeln',sippe:'sammeln'};

const kl=(x,a,b)=>Math.max(a,Math.min(b,x));
const lebt=d=>!!d&&!d.tot;
export const mitglieder=(v5,stamm)=>Object.values(v5.leute).filter(d=>d.stamm===stamm&&!d.tot&&!d.heim);
export const grenze=(stamm,v5=null)=>stamm==='clan'||v5?.sitze?.[stamm]?v5?GR.platz(v5,stamm):FAMILIE.clanMax:FAMILIE.stammMax;
// so viele leben im Clan, bevor sich die Paare mit Kindern zurueckhalten; waechst mit dem Lager
export const clanGeburten=v5=>FAMILIE.clanGeburten+Math.round((GR.platz(v5,'clan')-FAMILIE.clanMax)*.55);
// mehr Leute hat ein Lager nie
export const hoechstens=(stamm,v5=null)=>grenze(stamm,v5)+(stamm==='clan'?FAMILIE.enkelPlatz:0);
const erwartetIn=(v5,stamm)=>v5.erwartet.filter(e=>e.stamm===stamm).length;
export const platz=(v5,stamm)=>grenze(stamm,v5)-mitglieder(v5,stamm).length-erwartetIn(v5,stamm);
// Platz in der Sippe fuer Zuzug und Enkel: einer bleibt frei, solange der Spieler selbst noch ein Kind bekommen darf
export const platzNeben=v5=>platz(v5,'clan')-(v5.partner&&kindFrei(v5)?1:0);
// Pflegekinder zaehlen wie eigene
export const elternVon=d=>[...(d.eltern||[]),...(d.pflege||[])];
// Kinder, Enkel, Urenkel des Spielers
export const vomSpieler=(v5,d)=>elternVon(d).some(id=>id==='du'||!!v5.leute[id]&&vomSpieler(v5,v5.leute[id]));
// Kleine Kinder ziehen mit um, ausser der andere Elternteil lebt noch im selben Lager
export const mitKindern=(v5,d)=>mitglieder(v5,d.stamm).filter(k=>!istErwachsen(k)&&elternVon(k).includes(d.id)&&!elternVon(k).some(id=>id!==d.id&&lebt(v5.leute[id])&&v5.leute[id].stamm===d.stamm));

// ---- Zuneigung ----
export function kennen(v5,id){
 const d=v5.leute[id];
 if(d)d.kennenAlter??=d.alter;
 return d}
export function zuneigung(d,n){
 if(!istErwachsen(d)||d.tot||d.id==='du')return 0;
 const alt=d.zu;
 // je naeher man sich steht, desto langsamer waechst es
 d.zu=kl(alt+(n>0&&alt>70?n*.6:n),0,100);
 return d.zu-alt}
// Anlass verbuchen: gespraech, jagd, rettung, heilung, verteidigt, auftrag, fest
export function anlass(v5,id,was){
 const d=kennen(v5,id),a=ANLASS[was],tag=tagVon(v5);
 if(!lebt(d)||!a)return 0;
 const M=d.anlass?.tag===tag?d.anlass:(d.anlass={tag});
 if((M[was]||0)>=a.tag)return 0;
 M[was]=(M[was]||0)+1;
 if(ERLEBT.includes(was))(d.erlebt??={})[was]=tag;
 return zuneigung(d,a.n)}
export const gespraech=(v5,id)=>anlass(v5,id,'gespraech');
// Gemeinsam Erlebtes, das Staerkste zuerst; d.erlebt={was:Tag}. Ohne geht in der Sippe niemand einen Bund ein
export const ERLEBT=['rettung','verteidigt','jagd','heilung','auftrag'];
export const erlebtes=d=>ERLEBT.filter(k=>d.erlebt?.[k]);
// Lieblingsgeschenk: passt zur Neigung und bleibt ein Leben lang dasselbe
export function liebling(d){
 const K=Object.keys(GABEN),L=K.filter(k=>d.neigung.includes(GABEN[k].mag)),Q=L.length?L:K;
 return Q[[...d.id].reduce((n,c)=>n*31+c.charCodeAt(0)>>>0,7)%Q.length]}
// Geschenk an eine Person, einmal je Tag; Grund oder null
export function gabeGrund(v5,id){
 const d=v5.leute[id];
 return !lebt(d)||!istErwachsen(d)?'nicht':v5.geschenk[id]===tagVon(v5)?'heute':null}
export function gib(v5,id,was){
 const g=GABEN[was];
 if(!g||gabeGrund(v5,id))return 0;
 const d=kennen(v5,id);
 v5.geschenk[id]=tagVon(v5);
 const M=d.gaben??={},n=M[was]||0;
 for(const k in M)if(k!==was&&M[k])M[k]--;
 M[was]=Math.min(n+1,WIEDER.length-1);
 return zuneigung(d,g.n*(liebling(d)===was?LIEB:1)*WIEDER[n])}

// ---- Bund ----
export const trauert=(v5,d)=>(d.trauer||0)>tagVon(v5);
export const bundSchwelle=v5=>FAMILIE.bund+Math.max(0,FAMILIE.bundRangBis-v5.stand)*FAMILIE.bundRang;
// Warum es (noch) nicht geht, sonst null. beziehung: Wert zum Stamm der Person, nur bei Fremden
export function bundGrund(v5,id,beziehung=null){
 const d=v5.leute[id],ich=v5.leute.du;
 if(!darfPartner(d,ich,v5))return'nie';
 if(trauert(v5,ich))return'trauerDu';
 if(trauert(v5,d))return'trauer';
 if(v5.stand<FAMILIE.bundRangAb)return'rang';
 if(d.stamm==='clan'&&!erlebtes(d).length&&d.zu>=bundSchwelle(v5))return'erlebnis';
 if(d.stamm!=='clan'){
  if(!(beziehung>=FAMILIE.fremd))return'stamm';
  if(platz(v5,'clan')<1+mitKindern(v5,d).length)return'voll'}
 return d.zu<bundSchwelle(v5)?'zuneigung':null}
export function verbinde(v5,a,b){
 a.partner=b.id;b.partner=a.id;
 if(a.id==='du')v5.partner=b.id;
 if(b.id==='du')v5.partner=a.id}
// Nach einem Tod: Hinterbliebene werden frei und trauern, der Datensatz des Toten behaelt den Partner
export function verwitwe(v5,d){
 const p=v5.leute[d.partner];
 if(!p||p.partner!==d.id)return;
 p.partner=null;
 p.trauer=tagVon(v5)+FAMILIE.trauer;
 (p.fruehere??=[]).push(d.id);
 if(p.id==='du')v5.partner=null}

// ---- Nachkommen des Spielers ----
export const nachkommen=v5=>Object.values(v5.leute).filter(d=>!d.tot&&elternVon(d).includes('du'));
export const erwarteteKinder=v5=>v5.erwartet.filter(e=>e.eltern.includes('du')).length;
export const kindFrei=v5=>nachkommen(v5).length+erwarteteKinder(v5)<kinderGrenze(v5);
// lager={vorrat,stufe}
export function kindGrund(v5,lager){
 const p=v5.leute[v5.partner];
 if(!lebt(p)||!istErwachsen(p)||p.id==='lumi')return'partner';
 if(!kindFrei(v5))return'rang';
 if(erwarteteKinder(v5))return'wartet';
 if((v5.kindPause||0)>tagVon(v5))return'pause';
 if(lager.stufe<FAMILIE.lagerstufe)return'zelt';
 if(lager.vorrat<FAMILIE.vorrat)return'vorrat';
 return platz(v5,'clan')<1+platzFuerPaare(v5)?'voll':null}
// Hat der Spieler grosse Kinder ohne Partner, bleiben bis zu zwei Plaetze frei: fuer jemanden aus einem anderen Stamm und fuer das erste Enkelkind
const platzFuerPaare=v5=>Math.min(2,nachkommen(v5).filter(d=>istErwachsen(d)&&!d.partner&&d.stamm==='clan').length);
export function erwarte(v5,a,b,stamm){
 const e={eltern:[a,b],tag:tagVon(v5)+FAMILIE.dauer,stamm};
 v5.erwartet.push(e);
 return e}

// ---- Geburt, Findelkinder, Namen ----
const zwischen=(v5,a,b)=>a+(b-a)*wuerfel(v5);
export const waehle=(v5,L)=>L[Math.min(L.length-1,Math.floor(wuerfel(v5)*L.length))];
// am liebsten ein Name, den noch niemand trug, sonst einer, der gerade frei ist
export function freierName(v5,stamm,w){
 const alle=Object.values(v5.leute),L=namen(stamm,w),ohne=P=>{const da=new Set(P.map(d=>d.name));return L.filter(n=>!da.has(n))};
 const nie=ohne(alle),frei=nie.length?nie:ohne(alle.filter(d=>!d.tot));
 return waehle(v5,frei.length?frei:L)}
export function vorschlaege(v5,id,zahl=4){
 const d=v5.leute[id],da=new Set(Object.values(v5.leute).filter(x=>!x.tot&&x!==d).map(x=>x.name));
 const L=namen('clan',d.w).filter(n=>!da.has(n)&&n!==d.name),aus=[d.name];
 // nur anzeigen, nicht wuerfeln: Vorschlaege duerfen den Lauf der Welt nicht veraendern
 for(let i=0;L.length&&aus.length<zahl;i++)aus.push(L.splice((tagVon(v5)*7+i*5)%L.length,1)[0]);
 return aus}
// Eigener Name: hoechstens zwoelf Zeichen, nichts, was in HTML oder in satz() eine Bedeutung hat
export function nenne(v5,id,name){
 const d=v5.leute[id],n=[...String(name??'').replace(/[<>&"'`*{}\[\]\\\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e]/g,'').replace(/\s+/g,' ').trim()].slice(0,FAMILIE.name).join('').trim();
 if(!d||!n)return false;
 d.name=n;
 return true}

const erwachsenModell=w=>w==='m'?'jaeger':'jaegerin';
// Groesse und Koerper nach Alter
export function koerper(d){
 if(istErwachsen(d))return;
 const ganz=d.grE||1,j=FAMILIE.modellWechsel;
 d.modell=d.alter<j?'kind':erwachsenModell(d.w);
 d.gr=+(d.alter<j?.45+.0325*d.alter:.84+(ganz-.84)*(d.alter-j)/(FAMILIE.erwachsen-j)).toFixed(3);
 d.max=d.leben=Math.round(40+2.5*d.alter)}
// Anlagen aus beiden Eltern; fehlt eine Seite (Spieler, Findelkind), zaehlt die andere
export function anlagen(v5,a,b,stamm){
 const E=[a,b].filter(d=>d&&d.id!=='du'),N=['jagd','pirsch','sippe'],w=wuerfel(v5)<.5?'f':'m';
 const von=[a,b].map(d=>d?.neigung?.length?waehle(v5,d.neigung):waehle(v5,N));
 const neigung=von[0]===von[1]?[von[0],waehle(v5,N.filter(x=>x!==von[0]))]:von;
 const mittel=k=>kl((E.length?E.reduce((s,d)=>s+d[k],0)/E.length:.5)+zwischen(v5,-.15,.15)+(k==='kraft'&&neigung.includes('jagd')?.05:0),.2,.95);
 const bild=E.length?waehle(v5,E):null;
 return{w,neigung,kraft:+mittel('kraft').toFixed(3),mut:+mittel('mut').toFixed(3),grE:+zwischen(v5,.95,1.03).toFixed(3),haut:bild?.w===w?bild.haut:null,haar:bild?.haar??null,leder:bild?.leder??null,name:freierName(v5,stamm,w)}}
function neuesKind(v5,o){
 const d=neuePerson(v5,{amt:null,modell:'kind',zu:0,partner:null,nieder:null,krank:0,tot:null,seit:tagVon(v5),treu:1,...o});
 // Wer als Kind hier lebte, gilt als Kind gekannt: darfPartner schliesst ihn damit fuer immer aus
 d.kennenAlter=d.alter;
 d.grE=o.grE;
 koerper(d);
 return d}
// Erwartete Kinder, die nach dem Tod von d nicht mehr kommen: stirbt die Mutter oder lebt kein Elternteil mehr. Der Tod des Vaters aendert nichts
export function verloren(v5,d){
 const L=v5.erwartet.filter(e=>e.eltern.includes(d.id)&&(d.w==='f'||!e.eltern.some(id=>lebt(v5.leute[id]))));
 v5.erwartet=v5.erwartet.filter(e=>!L.includes(e));
 return L}
// alle faelligen Geburten; liefert die neuen Personen
export function geburten(v5){
 const tag=tagVon(v5),neu=[];
 for(const e of v5.erwartet.filter(e=>e.tag<=tag)){
  v5.erwartet.splice(v5.erwartet.indexOf(e),1);
  const[a,b]=e.eltern.map(id=>v5.leute[id]),E=[a,b].filter(lebt);
  if(!E.length)continue;
  const stamm=e.eltern.includes('du')?'clan':E[0].stamm;
  const d=neuesKind(v5,{alter:0,stamm,eltern:[...e.eltern],...anlagen(v5,a,b,stamm)});
  if(e.eltern.includes('du'))v5.kindPause=tag+FAMILIE.abstand;
  neu.push(d)}
 return neu}
// Findelkind: erst nur ein Angebot, die Person entsteht bei der Aufnahme
export function findelAngebot(v5){
 const w=wuerfel(v5)<.5?'f':'m';
 return v5.findel={w,alter:Math.floor(zwischen(v5,1,7)),bis:tagVon(v5)+FAMILIE.findelFrist}}
export function findelGrund(v5){return !v5.findel?'nicht':!kindFrei(v5)?'rang':platz(v5,'clan')<1?'voll':null}
export function nimmFindel(v5){
 if(findelGrund(v5))return null;
 const{w,alter}=v5.findel,p=v5.leute[v5.partner],A=anlagen(v5,null,null,'clan');
 v5.findel=null;
 return neuesKind(v5,{stamm:'clan',eltern:[],...A,w,alter,name:freierName(v5,'clan',w),pflege:lebt(p)?['du',p.id]:['du']})}
// Waisen kann der Spieler ebenso annehmen, auch die fremder Staemme: dann zieht das Kind zum Clan (staemme.js nimmWaise)
export const waise=(v5,d)=>lebt(d)&&!istErwachsen(d)&&!elternVon(d).some(id=>lebt(v5.leute[id]));
// Paare aus zwei Frauen oder zwei Maennern bekommen keine eigenen Kinder. Sie nehmen Waisen auf, zuerst aus dem eigenen Stamm, dann aus jedem,
// mit dem kein Krieg ist (darf). Ein Kind je Tag. Liefert {kind,a,b,von} oder null; den Umzug macht staemme.js
export function findeAdoption(v5,staemme,darf,mein=()=>true){
 const los=wuerfel(v5),L=Object.values(v5.leute).filter(d=>lebt(d)&&d.id!=='du'&&istErwachsen(d)&&!d.heim),P=[];
 for(const a of L){const b=v5.leute[a.partner];if(!lebt(b)||b.id==='du'||!mein(a.stamm)||a.id>=b.id||a.w!==b.w||a.stamm!==b.stamm||b.heim||a.nieder!=null||b.nieder!=null||a.alter>=FAMILIE.alt)continue;
  if(mitglieder(v5,a.stamm).filter(k=>!istErwachsen(k)&&elternVon(k).includes(a.id)).length<FAMILIE.adoptMax)P.push([a,b])}
 if(!P.length||los>=FAMILIE.adopt)return null;
 const W=Object.values(v5.leute).filter(d=>waise(v5,d)&&d.id!=='lumi'&&staemme.includes(d.stamm));// Lumi gehoert zur ganzen Sippe
 for(const[a,b]of P){const da=W.filter(d=>d.stamm===a.stamm&&!elternVon(a).includes(d.id)),fern=platz(v5,a.stamm)>0?W.filter(d=>d.stamm!==a.stamm&&darf(a.stamm,d.stamm)):[],K=da.length?da:fern;
  if(K.length){const kind=K.sort((x,y)=>x.alter-y.alter)[0];return{kind,a,b,von:kind.stamm}}}
 return null}
export function nimmWaise(v5,id){
 const d=v5.leute[id],p=v5.leute[v5.partner];
 if(!waise(v5,d)||!kindFrei(v5)||d.stamm!=='clan'&&platz(v5,'clan')<1)return false;
 d.pflege=lebt(p)?['du',p.id]:['du'];
 return true}

// ---- Wachsen und Altern, einmal je Tag; liefert alle, die heute erwachsen wurden ----
export function wachse(v5,mein=()=>true){
 const gross=[];
 for(const d of Object.values(v5.leute)){
  if(d.tot||d.id==='du'||!mein(d.stamm))continue;
  if(istErwachsen(d)){d.alter+=FAMILIE.erwachsenJeTag;continue}
  d.alter+=FAMILIE.kindJeTag;
  if(!istErwachsen(d)){koerper(d);continue}
  d.gross=tagVon(v5);
  d.modell=erwachsenModell(d.w);
  d.gr=d.grE||1;
  d.leben=d.max=100;
  d.zu=Math.max(d.zu,elternVon(d).includes('du')?70:30);
  d.amt=AMT_NEIGUNG[d.neigung[0]]||'sammeln';
  gross.push(d)}
 for(const s of new Set(gross.map(d=>d.stamm)))nachfolge(v5,s);
 return gross}

// ---- Paare unter den anderen ----
// Wo jemand gelebt hat: [Stamm, von Tag, bis Tag]; die frueheren Lager traegt wechsle() in staemme.js ein
const lager=d=>[...(d.lager||[]),[d.stamm,d.seit||0,Infinity]];
// War a schon erwachsen, als b im selben Lager noch ein Kind war?
const kannteAlsKind=(a,b)=>!!b.gross&&lager(a).some(([s,von,bis])=>lager(b).some(([q,ab,zu])=>s===q&&Math.max(von,ab,a.gross||0)<=Math.min(bis,zu,b.gross-1)));
export function darfPaar(v5,a,b){
 if(a===b||a.id==='du'||b.id==='du'||a.tot||b.tot||a.partner||b.partner||!istErwachsen(a)||!istErwachsen(b))return false;
 if(trauert(v5,a)||trauert(v5,b)||Math.max(a.alter,b.alter)>FAMILIE.paarAlter||Math.abs(a.alter-b.alter)>FAMILIE.paarAbstand)return false;
 // Niemand nimmt, wen er als Kind kannte
 if(kannteAlsKind(a,b)||kannteAlsKind(b,a))return false;
 return !verwandt(a,b,v5)}
// Wer dem Spieler nahe genug fuer einen Bund steht und dafuer in Frage kommt, wartet; ein Gast wartet auf seine Antwort
export const suchtPartner=(v5,d)=>istErwachsen(d)&&!d.partner&&d.id!=='du'&&d.id!==v5.gast?.id&&!(d.zu>=FAMILIE.bund&&darfPartner(d,v5.leute.du,v5));
export function findePaar(v5,stamm){
 // Solange der Spieler allein ist, bleiben ihm im Clan Menschen, um die er werben kann
 const du=v5.leute.du,rest=stamm==='clan'&&!v5.partner?mitglieder(v5,stamm).filter(d=>darfPartner(d,du,v5)).length-FAMILIE.freiFuerDich:9;
 const los=wuerfel(v5),L=mitglieder(v5,stamm).filter(d=>suchtPartner(v5,d));
 if(los>FAMILIE.paarJeTag||L.length<2||rest<2)return null;
 const P=[];
 for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)if(darfPaar(v5,L[i],L[j]))P.push([L[i],L[j]]);
 const verschieden=P.filter(([a,b])=>a.w!==b.w),gleich=P.filter(([a,b])=>a.w===b.w);
 const Q=verschieden.length&&(!gleich.length||wuerfel(v5)>FAMILIE.paarGleich)?verschieden:gleich;
 if(!Q.length)return null;
 const[a,b]=waehle(v5,Q);
 verbinde(v5,a,b);
 return[a,b]}
// Kinder der anderen Paare; satt: Faktor aus Nahrung und Stimmung
export function kinderwunsch(v5,stamm,satt=1){
 const p=FAMILIE.kindJeTagNpc[stamm]*satt,frei=()=>stamm==='clan'?Math.min(platz(v5,stamm),clanGeburten(v5)-mitglieder(v5,stamm).length-erwartetIn(v5,stamm)):platz(v5,stamm);
 // Solange kaum Kinder im Lager sind, wuenschen sich die grossen Kinder des Spielers eher welche: sonst wird die Sippe mit ihm alt
 const wenig=mitglieder(v5,stamm).filter(d=>!istErwachsen(d)).length+erwartetIn(v5,stamm)<2;
 for(const a of mitglieder(v5,stamm)){
  const b=v5.leute[a.partner];
  if(a.w!=='f'||!lebt(b)||b.id==='du'||b.w!=='m'||b.stamm!==stamm||Math.max(a.alter,b.alter)>FAMILIE.kindAlter)continue;
  // Den Platz, der ueber clanGeburten frei bleibt, bekommen auch die Enkel des Spielers
  const enkel=stamm==='clan'&&[a,b].some(d=>vomSpieler(v5,d));
  if(v5.erwartet.some(e=>e.eltern.includes(a.id))||(enkel?platzNeben(v5)+FAMILIE.enkelPlatz:frei())<1)continue;
  if(wuerfel(v5)<(enkel&&wenig?FAMILIE.enkelJeTag*satt:p))erwarte(v5,a.id,b.id,stamm)}}

// ---- Stammbaum: alle, die mit der Wurzel ueber Eltern, Kinder und Partner verbunden sind ----
export function stammbaum(v5,wurzel='du'){
 const knoten=new Map([[wurzel,0]]),linien=[],paare=[],kinder={};
 for(const d of Object.values(v5.leute))for(const e of elternVon(d))(kinder[e]??=[]).push(d.id);
 const offen=[wurzel],dazu=(id,g)=>{if(v5.leute[id]&&!knoten.has(id)){knoten.set(id,g);offen.push(id)}};
 while(offen.length){
  const id=offen.shift(),d=v5.leute[id],g=knoten.get(id);
  for(const e of elternVon(d))dazu(e,g-1);
  for(const k of kinder[id]||[])dazu(k,g+1);
  for(const p of[d.partner,...(d.fruehere||[])])if(p)dazu(p,g)}
 for(const id of knoten.keys()){
  const d=v5.leute[id];
  for(const e of elternVon(d))if(knoten.has(e)&&knoten.get(id)-knoten.get(e)===1)linien.push([e,id]);// wer angenommen wurde, kann auf zwei Wegen verwandt sein
  for(const p of[d.partner,...(d.fruehere||[])])if(p&&knoten.has(p)&&!paare.some(q=>q.includes(p)&&q.includes(id)))paare.push([id,p])}
 return{knoten:[...knoten].map(([id,generation])=>({id,generation})).sort((a,b)=>a.generation-b.generation),linien,paare}}
