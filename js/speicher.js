// Spielstand im Browser: lesen, schreiben, Sicherung vom letzten Morgen. Niemand verliert still etwas:
//  beschaedigter Stand   weiter mit der Sicherung vom Morgen, der beschaedigte bleibt unter eigenem Schluessel liegen
//  Schreiben scheitert   eine Meldung und ein Satz im Pausenblatt, bis es wieder geht
//  zweites Fenster       wer zuerst schreibt, fuehrt den Stand; das andere haelt an und schreibt nichts mehr
import {t} from './sprache.js';
import {WEIT} from './modus.js';
// jeder Modus hat seinen eigenen Stand; die Einstellungen reisen beim Wechsel mit (EIN)
const TAL='steinzeitjagd',KEY=WEIT?'steinzeitjagd_weit':TAL,EIN='steinzeitjagd_ein',FRUEH=KEY+'_morgen',KAPUTT=KEY+'_kaputt';
// Gast beim gemeinsamen Spiel (zusammen.js): der Stand kommt vom Gastgeber und lebt nur in dieser Sitzung; der eigene bleibt unberuehrt
const GAST=typeof location!=='undefined'&&new URLSearchParams(location.search).has('gast');
const objekt=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const roh=k=>{try{return localStorage.getItem(k)}catch{return null}};
// null: nichts da, undefined: nicht lesbar
const lies=k=>{const x=roh(k);if(x===null)return null;try{const o=JSON.parse(x);return objekt(o)?o:undefined}catch{return undefined}};
// Hat der Stand die Form, ohne die still Leute verloren gingen? Ohne st.v5 ist es ein Stand aus V3 oder V4
const heil=o=>{const s=o?.st;if(!o)return false;if(s===undefined)return true;if(!objekt(s)||s.v4!==undefined&&!objekt(s.v4))return false;return s.v5===undefined||objekt(s.v4)&&objekt(s.v5)&&objekt(s.v5.leute)&&objekt(s.v5.leute.du)};
const schreib=(k,x)=>{try{localStorage.setItem(k,x);return true}catch{return false}},weg=k=>{try{localStorage.removeItem(k)}catch{/* gesperrt */}};

const sitzung=()=>{try{const o=JSON.parse(sessionStorage.getItem('steinzeitjagd_gast'));return heil(o)?o:null}catch{return null}};
const haupt=GAST?sitzung():lies(KEY),frueh=GAST?null:lies(FRUEH);
let kaputt='';// '': alles gut, 'morgen': die Sicherung ist eingesprungen, 'rest': es gab keine, gerettet ist, was noch lesbar war
if(haupt!==null&&!heil(haupt)){kaputt=heil(frueh)?'morgen':'rest';schreib(KAPUTT,roh(KEY))}
export const stand=(kaputt==='morgen'?frueh:haupt)||{};
if(!GAST){const e=lies(EIN)||(WEIT&&haupt===null?lies(TAL)?.ein:null);if(objekt(e))stand.ein=e}
export const reiche=ein=>GAST||schreib(EIN,JSON.stringify(ein));

// ---- Umzug der Kampagne ins Weite Land (kapitel.js). Der Clan, der dort schon lebt, wird unter eigenem Schluessel aufgehoben ----
const W_='steinzeitjagd_weit',DAVOR=W_+'_davor';
const kurz=k=>{const o=lies(k);return o&&heil(o)&&o.st?.v5?{tag:o.st.v4?.tag||1,leute:Object.values(o.st.v5.leute).filter(d=>d.stamm==='clan'&&!d.tot).length}:null};
export const weites=()=>GAST?{}:{jetzt:kurz(W_),davor:kurz(DAVOR)};
const zurueck=(k,x)=>x===null?weg(k):schreib(k,x);
export function zieheUm(st,ein){
 if(GAST||WEIT)return false;
 const alt=roh(W_),davor=roh(DAVOR),da=!!kurz(W_);
 if(da){weg(DAVOR);if(!schreib(DAVOR,alt)){zurueck(DAVOR,davor);return false}}
 else if(alt!==null&&!schreib(W_+'_kaputt',alt))return false;// nicht lesbar: liegen lassen statt ueberschreiben
 if(!schreib(W_,JSON.stringify({ein,st}))){zurueck(DAVOR,davor);return false}
 weg(W_+'_morgen');reiche(ein);return true}
// die beiden Clans im Weiten Land tauschen
export function tauscheWeit(){
 if(GAST||WEIT)return false;
 const a=roh(W_),b=roh(DAVOR);if(b===null)return false;
 weg(DAVOR);if(!schreib(W_,b)||a!==null&&!schreib(DAVOR,a)){weg(DAVOR);zurueck(W_,a);zurueck(DAVOR,b);return false}
 weg(W_+'_morgen');return true}

let G=null,tag_=haupt===null?null:frueh?.tag,voll=false,gesagt=false,zuletzt=null;
export const ablage={
 anderswo:false,// ein anderes Fenster hat weitergespielt
 get voll(){return voll},
 // g: {melde,spielt(),anderswo()} aus spiel.js
 binde(g){
  G=g;
  if(GAST)return;
  addEventListener('storage',e=>{if(e.key!==KEY||e.newValue===null||e.newValue===zuletzt||this.anderswo)return;this.anderswo=true;g.anderswo()})},
 // true, wenn der Stand sicher liegt
 sichere(o){
  if(this.anderswo)return false;
  if(GAST)return true;
  const x=JSON.stringify(o);let ok=schreib(KEY,x);
  // der Platz reicht nicht: erst den beschaedigten alten Stand, dann die Sicherung vom Morgen opfern
  for(const k of[KAPUTT,FRUEH])if(!ok&&roh(k)!==null){weg(k);ok=schreib(KEY,x)}
  if(ok){zuletzt=x;weg(EIN)}
  if(ok&&voll&&gesagt)G?.melde(t('v5.anzeige.stand.wieder'),'gut');
  if(voll===ok){voll=!ok;gesagt=false}
  this.sag();
  return ok},
 // einmal je Spieltag, ab sechs Uhr, unter eigenem Schluessel
 morgen(o,tag,h){if(GAST||h<6||tag===tag_||this.anderswo||voll)return;tag_=tag;schreib(FRUEH,JSON.stringify({...o,tag}))},
 // Was beim Speichern oder Laden schiefging, einmal sagen, sobald jemand spielt
 sag(){
  if(!G?.spielt())return;
  if(kaputt){G.melde(t('v5.anzeige.stand.'+kaputt),'boese',12000);kaputt=''}
  if(voll&&!gesagt){gesagt=true;G.melde(t('v5.anzeige.stand.voll'),'boese',12000)}}};
