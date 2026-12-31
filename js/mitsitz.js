// Clan gegen Clan: Ein Spieler uebernimmt einen Stamm, geht und kommt wieder; dazu die beiden Enden des Abgleichs. Reine Rechnung, laeuft auch in node.
// Beschreibung: bau/v10/gegeneinander.md. Drehung und wem was gehoert: mitsicht.js. Wer was rechnet: staemme.js (mein, mensch, welt)
import {SITZE,ZUSATZ,drehung,erlaubt,auszug,auszugListe,bahne,leererTeil} from './mitsicht.js';import {unterschied,wende} from './mitstand.js';
import {istErwachsen,nachfolge,leute} from './personen.js';import {RAENGE} from './rang.js';import {TAKT,PARTEIEN} from './staemme.js';

// ---------- Beim Gastgeber: die Sitze ----------
// Staemme, die noch zu haben sind, und die, auf die jemand zurueckkehren kann
export const freie=St=>SITZE.filter(s=>St.steht(s)&&!St.mensch(s)&&St.erwachsene(s).length>1);
// Jemand setzt sich auf S. Liefert 'neu', 'wieder' oder null (vergeben, unbekannt, zerfallen)
export function setzt(St,S,name=''){
 const v=St.v5;if(!SITZE.includes(S))return null;const da=v.sitze?.[S];
 if(da){if(!da.fort)return null;delete da.fort;if(name)da.name=name;return'wieder'}
 if(!freie(St).includes(S))return null;
 v.sitze??={clan:{name:'',offen:{}}};
 // Was der Rechner mit dem Stamm noch vorhatte, endet: Zuege kehren um, wer bei uns zu Gast war oder kommen wollte, geht heim
 for(const z of[...v.zuege])if((z.von===S||z.ziel===S)&&(z.zu==='hin'||z.zu==='sammeln')&&!z.spieler)St.kehrt(z);
 if(v.gast?.von===S)St.gastGeht();if(v.besuch?.von===S)v.besuch=null;if(v.einladung?.von===S)v.einladung=null;if(v.siedlung?.sturm?.von===S)v.siedlung.sturm=null;
 const eigen=leererTeil(PARTEIEN);eigen.v5.erwartet=v.erwartet.filter(e=>e.stamm===S);v.sitze[S]={name,offen:{},eigen};v.erwartet=v.erwartet.filter(e=>e.stamm!==S);
 return'neu'}
// Der Spieler ist fort: Sein Clan ruht. Zuege gegen ihn kehren um, seine eigenen kommen heim
export function geht(St,S){
 return St.ruhe(S)}
// Der Rechner fuehrt den Stamm wieder selbst
export function gibFrei(St,S){
 const v=St.v5,q=v.sitze?.[S];if(!q)return false;geht(St,S);const e=q.eigen?.v5?.erwartet;if(Array.isArray(e))v.erwartet.push(...e);delete v.sitze[S];
 const du=v.leute[S+'~du'];if(du){for(const d of Object.values(v.leute))if(d.partner===du.id)d.partner=null;delete v.leute[du.id]}
 for(const d of leute(v,S))if(d.nieder!=null){d.nieder=null;d.leben=35}
 if(v.gross)delete v.gross[S];if(v.wall){delete v.wall[S];delete v.wall[S+'+1']}for(const k in v.frei||{})if(v.frei[k].p===S)delete v.frei[k];nachfolge(v,S);if(Object.keys(v.sitze).length<2)delete v.sitze;return true}

// ---------- Beim Gast: der erste Tag ----------
// v5: schon gedreht und ergaenzt (personen.js). uhr {tag,stunde}; stand: Rang, mit dem es losgeht
export function tritAn(v5,S,{name='',uhr,stand=0}){
 if(v5.zusatz)return false;v5.zusatz=ZUSATZ[S];
 v5.stand=Math.max(0,Math.min(4,stand|0));v5.ansehen=RAENGE[v5.stand].ab;v5.altstand=0;v5.gruendung=uhr.tag;v5.takt=Math.round((uhr.tag*24+uhr.stunde)/TAKT);v5.rest=0;
 v5.wuerfel=[...S].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,(v5.takt*2654435761)>>>0);
 // Es sind die eigenen Leute: Man kennt sie, und die Aemter eines Clans werden besetzt. Wer den Stamm fuehrte, bleibt als Aelteste
 const A=v5.leute[v5.staemme.clan.anfuehrer];
 for(const d of leute(v5,'clan')){d.kennenAlter??=d.alter;if(istErwachsen(d))d.zu=Math.max(d.zu,25);d.treu=1}
 if(A&&istErwachsen(A)&&!A.tot){for(const d of leute(v5,'clan'))if(d.amt==='aelteste')d.amt='sammeln';A.amt='aelteste'}
 nachfolge(v5,'clan');v5.leute.du.name=name;return true}

// ---------- Der Abgleich ----------
// Der Gastgeber haelt je Gast eine Abschrift dessen, was der schon weiss. Aenderungen sind durchgezaehlt: q sagt dem Gast, welche von seinen angekommen sind.
// Was unterwegs ist, wendet er auf Ankommendes noch einmal an, so haben am Ende beide dasselbe
const klon=x=>JSON.parse(JSON.stringify(x)),vorn=(a,b)=>a.length<=b.length&&a.every((k,i)=>k===b[i]||typeof k==='object'&&k?.m===b[i]?.m);
// Vor dem Eintragen merken, was sich an Personen und Beziehungen aendert; danach Bescheid geben
function mitFolgen(St,ops,tu){
 const v=St?.v5,P=new Map,B=new Map;
 if(v)for(const[p]of ops){if(p[1]==='leute'&&p.length>2){const d=v.leute[p[2]];if(!P.has(p[2]))P.set(p[2],{tot:d?.tot,nieder:d?.nieder,stamm:d?.stamm})}else if(p[1]==='bez'&&p.length===3&&!B.has(p[2]))B.set(p[2],v.bez[p[2]]??0)}
 const da=tu();if(v){for(const[p,alt]of B)St.bezNeu(p,alt);for(const[id,vor]of P)St.personNeu(id,vor)}return da}

export class Wirtsende{
 constructor(st,S,St=null){this.st=st;this.S=S;this.St=St;this.ab=klon(st);this.q=0}
 // Alles, was der Gast zum Anfang braucht
 welt(){this.ab=klon(this.st);return auszug(this.ab,this.S)}
 hinaus(){const O=klon(unterschied(this.ab,this.st));if(!O.length)return null;wende(this.ab,O);
  const o=auszugListe(O,this.S,true);return o.length?{o,q:this.q}:null}
 herein(m){if(!Array.isArray(m?.o))return[];const o=m.o.filter(q=>Array.isArray(q)&&Array.isArray(q[0])&&erlaubt(q[0],this.S));this.q=m.n|0;
  for(const x of[this.ab,this.st])bahne(x,o);wende(this.ab,o);return mitFolgen(this.St,o,()=>wende(this.st,o))}}

export class Gastende{
 // welt: Auszug vom Gastgeber, noch nicht gedreht
 constructor(S,welt){this.S=S;this.D=drehung(S);this.st=welt?this.D.stand(welt):null;this.ab=this.st&&klon(this.st);this.n=0;this.offen=[];this.St=null}
 hinaus(){const O=klon(unterschied(this.ab,this.st,true));if(!O.length)return null;wende(this.ab,O);this.offen.push([++this.n,O]);return{o:this.D.liste(O),n:this.n}}
 herein(m){
  this.offen=this.offen.filter(([n])=>n>m.q);const O=this.D.liste(m.o);
  for(const x of[this.ab,this.st])bahne(x,O);
  return mitFolgen(this.St,O,()=>{const da=wende(this.st,O);wende(this.ab,O);
   for(const[,L]of this.offen){const w=L.filter(q=>O.some(o=>vorn(o[0],q[0])||vorn(q[0],o[0])));if(w.length){wende(this.st,w);wende(this.ab,w)}}
   return da})}}
