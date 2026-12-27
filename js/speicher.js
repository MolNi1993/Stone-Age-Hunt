// Spielstand im Browser: lesen, schreiben, Sicherung vom letzten Morgen. Niemand verliert still etwas:
//  beschaedigter Stand   weiter mit der Sicherung vom Morgen, der beschaedigte bleibt unter eigenem Schluessel liegen
//  Schreiben scheitert   eine Meldung und ein Satz im Pausenblatt, bis es wieder geht
//  zweites Fenster       wer zuerst schreibt, fuehrt den Stand; das andere haelt an und schreibt nichts mehr
import {t} from './sprache.js';
import {WEIT} from './modus.js';
// jeder Modus hat seinen eigenen Stand; die Einstellungen reisen beim Wechsel mit (EIN)
const TAL='steinzeitjagd',KEY=WEIT?'steinzeitjagd_weit':TAL,EIN='steinzeitjagd_ein',FRUEH=KEY+'_morgen',KAPUTT=KEY+'_kaputt';
const objekt=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const roh=k=>{try{return localStorage.getItem(k)}catch{return null}};
// null: nichts da, undefined: nicht lesbar
const lies=k=>{const x=roh(k);if(x===null)return null;try{const o=JSON.parse(x);return objekt(o)?o:undefined}catch{return undefined}};
// Hat der Stand die Form, ohne die still Leute verloren gingen? Ohne st.v5 ist es ein Stand aus V3 oder V4
const heil=o=>{const s=o?.st;if(!o)return false;if(s===undefined)return true;if(!objekt(s)||s.v4!==undefined&&!objekt(s.v4))return false;return s.v5===undefined||objekt(s.v4)&&objekt(s.v5)&&objekt(s.v5.leute)&&objekt(s.v5.leute.du)};
const schreib=(k,x)=>{try{localStorage.setItem(k,x);return true}catch{return false}},weg=k=>{try{localStorage.removeItem(k)}catch{/* gesperrt */}};

const haupt=lies(KEY),frueh=lies(FRUEH);
let kaputt='';// '': alles gut, 'morgen': die Sicherung ist eingesprungen, 'rest': es gab keine, gerettet ist, was noch lesbar war
if(haupt!==null&&!heil(haupt)){kaputt=heil(frueh)?'morgen':'rest';schreib(KAPUTT,roh(KEY))}
export const stand=(kaputt==='morgen'?frueh:haupt)||{};
{const e=lies(EIN)||(WEIT&&haupt===null?lies(TAL)?.ein:null);if(objekt(e))stand.ein=e}
export const reiche=ein=>schreib(EIN,JSON.stringify(ein));

let G=null,tag_=haupt===null?null:frueh?.tag,voll=false,gesagt=false,zuletzt=null;
export const ablage={
 anderswo:false,// ein anderes Fenster hat weitergespielt
 get voll(){return voll},
 // g: {melde,spielt(),anderswo()} aus spiel.js
 binde(g){
  G=g;
  addEventListener('storage',e=>{if(e.key!==KEY||e.newValue===null||e.newValue===zuletzt||this.anderswo)return;this.anderswo=true;g.anderswo()})},
 // true, wenn der Stand sicher liegt
 sichere(o){
  if(this.anderswo)return false;
  const x=JSON.stringify(o);let ok=schreib(KEY,x);
  // der Platz reicht nicht: erst den beschaedigten alten Stand, dann die Sicherung vom Morgen opfern
  for(const k of[KAPUTT,FRUEH])if(!ok&&roh(k)!==null){weg(k);ok=schreib(KEY,x)}
  if(ok){zuletzt=x;weg(EIN)}
  if(ok&&voll&&gesagt)G?.melde(t('v5.anzeige.stand.wieder'),'gut');
  if(voll===ok){voll=!ok;gesagt=false}
  this.sag();
  return ok},
 // einmal je Spieltag, ab sechs Uhr, unter eigenem Schluessel
 morgen(o,tag,h){if(h<6||tag===tag_||this.anderswo||voll)return;tag_=tag;schreib(FRUEH,JSON.stringify({...o,tag}))},
 // Was beim Speichern oder Laden schiefging, einmal sagen, sobald jemand spielt
 sag(){
  if(!G?.spielt())return;
  if(kaputt){G.melde(t('v5.anzeige.stand.'+kaputt),'boese',12000);kaputt=''}
  if(voll&&!gesagt){gesagt=true;G.melde(t('v5.anzeige.stand.voll'),'boese',12000)}}};
