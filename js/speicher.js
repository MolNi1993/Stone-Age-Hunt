// Spielstand im Browser: lesen, schreiben, Sicherung vom letzten Morgen. Niemand verliert still etwas:
//  beschaedigter Stand   weiter mit der Sicherung vom Morgen, der beschaedigte bleibt unter eigenem Schluessel liegen
//  Schreiben scheitert   eine Meldung und ein Satz im Pausenblatt, bis es wieder geht
//  zweites Fenster       wer zuerst schreibt, fuehrt den Stand; das andere haelt an und schreibt nichts mehr
import {t} from './sprache.js';
import {WEIT,RUNDE} from './modus.js';
// jeder Modus hat seinen eigenen Stand; die Einstellungen reisen beim Wechsel mit (EIN)
const TAL='steinzeitjagd',KEY=WEIT?'steinzeitjagd_weit':TAL,EIN='steinzeitjagd_ein',FRUEH=KEY+'_morgen',KAPUTT=KEY+'_kaputt';
// Gast beim gemeinsamen Spiel (zusammen.js): der Stand kommt vom Gastgeber und lebt nur in dieser Sitzung; der eigene bleibt unberuehrt
// In einer Runde (runden.js) gibt es gar keinen Stand: Er beginnt leer, und geschrieben werden nur die Einstellungen
const GAST=!!RUNDE||typeof location!=='undefined'&&new URLSearchParams(location.search).has('gast');
// Text aus fremder Hand (eingelesener Stand, Mitspieler) landet spaeter in Blaettern: Zeichen, mit denen dort Befehle begaennen, kommen gar nicht erst herein
const BOESE_=/[<>"]/;export const rein=(k,x)=>BOESE_.test(k)?undefined:typeof x==='string'&&BOESE_.test(x)?x.replace(/[<>]/g,'').replace(/"/g,'\u201d'):x;
const objekt=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const roh=k=>{try{return localStorage.getItem(k)}catch{return null}};
// null: nichts da, undefined: nicht lesbar
const lies=k=>{const x=roh(k);if(x===null)return null;try{const o=JSON.parse(x);return objekt(o)?o:undefined}catch{return undefined}};
// Hat der Stand die Form, ohne die still Leute verloren gingen? Ohne st.v5 ist es ein Stand aus V3 oder V4
const heil=o=>{const s=o?.st;if(!o)return false;if(s===undefined)return true;if(!objekt(s)||s.v4!==undefined&&!objekt(s.v4))return false;return s.v5===undefined||objekt(s.v4)&&objekt(s.v5)&&objekt(s.v5.leute)&&objekt(s.v5.leute.du)};
const schreib=(k,x)=>{try{localStorage.setItem(k,x);return true}catch{return false}},weg=k=>{try{localStorage.removeItem(k)}catch{/* gesperrt */}};

const sitzung=()=>{try{const o=JSON.parse(sessionStorage.getItem('steinzeitjagd_gast'));return heil(o)?o:null}catch{return null}};
const haupt=RUNDE?null:GAST?sitzung():lies(KEY),frueh=GAST?null:lies(FRUEH);
let kaputt='';// '': alles gut, 'morgen': die Sicherung ist eingesprungen, 'rest': es gab keine, gerettet ist, was noch lesbar war
if(haupt!==null&&!heil(haupt)){kaputt=heil(frueh)?'morgen':'rest';schreib(KAPUTT,roh(KEY))}
export const stand=(kaputt==='morgen'?frueh:haupt)||{};
if(RUNDE){const e=lies(EIN)||lies(KEY)?.ein||lies(TAL)?.ein;if(objekt(e))stand.ein=e;try{const i=JSON.parse(sessionStorage.getItem('steinzeitjagd_runde_ich'));if(objekt(i))stand.ich=i}catch{/* gesperrt */}}
if(!GAST){const e=lies(EIN)||(WEIT&&haupt===null?lies(TAL)?.ein:null);if(objekt(e))stand.ein=e}
export const reiche=ein=>GAST&&!RUNDE||schreib(EIN,JSON.stringify(ein));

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

// ---- Plaetze (V13, Blatt in staende.js): je Modus vier, Platz 0 hebt auf, was vor dem letzten Laden lief. Ein Platz ist {modus,tag,leute,zeit,st} ----
const PLATZ=(m,i)=>`steinzeitjagd_platz_${m}_${i}`,schluessel=m=>m==='weit'?W_:TAL;
export const PLAETZE=4;
export const huelle=(o,m,zeit=Date.now())=>({modus:m,tag:Math.max(1,Math.floor(+o.st?.v4?.tag)||1),leute:Object.values(o.st?.v5?.leute||{}).filter(d=>d.stamm==='clan'&&!d.tot).length||1,zeit,st:o.st});
const platzHeil=o=>!!o&&objekt(o)&&(o.modus==='tal'||o.modus==='weit')&&objekt(o.st)&&heil(o)?o:null;
// {defekt:1}: da liegt etwas, das sich nicht lesen laesst
export const plaetze=m=>GAST?[]:Array.from({length:PLAETZE+1},(_,i)=>platzHeil(lies(PLATZ(m,i)))||(roh(PLATZ(m,i))===null?null:{defekt:1}));
export const frei=m=>{for(let i=1;i<=PLAETZE;i++)if(roh(PLATZ(m,i))===null)return i;return 0};
// auf einen Platz legen; scheitert das Schreiben, bleibt der alte Inhalt liegen
export function legeAb(o,i){if(GAST||!platzHeil(o))return false;const k=PLATZ(o.modus,i),alt=roh(k);if(schreib(k,JSON.stringify(o)))return true;if(alt!==null)schreib(k,alt);return false}
export const loesche=(m,i)=>{if(!GAST)weg(PLATZ(m,i))};
// einen Stand zum laufenden machen; danach muss die Seite neu laden, und bis dahin schreibt dieses Fenster nichts mehr
export function ladeStand(o,ein){
 if(GAST||ablage.anderswo||!platzHeil(o))return false;
 const k=schluessel(o.modus),alt=roh(k),da=lies(k),p0=roh(PLATZ(o.modus,0));
 const neu=JSON.stringify({ein,st:o.st});// vor dem Aufheben festhalten: o kann selbst Platz 0 sein
 // laeuft dort ein beschaedigter Stand, bleibt er liegen, und auf Platz 0 kommt die Sicherung vom Morgen
 const gut=x=>!!x&&heil(x)&&!!x.st,fr=lies(k+'_morgen'),davor=gut(da)?da:gut(fr)?fr:null;
 if(alt!==null&&!(da&&heil(da))&&!schreib(k+'_kaputt',alt))return false;
 if(davor&&!legeAb(huelle(davor,o.modus),0)){zurueck(PLATZ(o.modus,0),p0);return false}
 if(!schreib(k,neu)){zurueck(k,alt);zurueck(PLATZ(o.modus,0),p0);return false}
 weg(k+'_morgen');reiche(ein);ablage.anderswo=true;return true}
// als Text: Kopf mit Fassung, dahinter gepackt und in Base64
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)},strom=async(u,S)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(S)).arrayBuffer());
export async function packe(o){const u=new TextEncoder().encode(JSON.stringify(o));return typeof CompressionStream==='undefined'?'HOTC0:'+b64(u):'HOTC1:'+b64(await strom(u,new CompressionStream('deflate-raw')))}
export async function entpacke(x){const m=String(x).replace(/\s+/g,'').match(/^HOTC([01]):([A-Za-z0-9+/=]+)$/);if(!m)return null;let u=Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0));if(m[1]==='1')u=await strom(u,new DecompressionStream('deflate-raw'));
 const o=platzHeil(JSON.parse(new TextDecoder().decode(u),rein));return o&&{...huelle(o,o.modus,Number.isFinite(o.zeit)?o.zeit:Date.now())}}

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
  if(RUNDE)return reiche(o.ein);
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
