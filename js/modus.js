// Welcher Modus laeuft: „Das Tal“ oder „Weites Land“. Steht beim Laden fest, ein Wechsel laedt die Seite neu (wechsle).
// Laeuft auch in node, dort ohne Angabe das Tal
const KEY='steinzeitjagd_modus';
let m='tal';
// in node waehlt die Umgebungsvariable SPIELMODUS=weit das Weite Land (Pruefwerkzeuge)
if(typeof location==='undefined'&&globalThis.process?.env?.SPIELMODUS==='weit')m='weit';
if(typeof location!=='undefined'){m=new URLSearchParams(location.search).get('modus');if(!m)try{m=localStorage.getItem(KEY)}catch{/* gesperrt */}}
// Eine Runde (V16, runden.js) laeuft in einer eigenen Sitzung im Weiten Land: 'art.karte', jedes davon darf leer sein. Sonst null
let r=typeof location==='undefined'?globalThis.process?.env?.RUNDE:new URLSearchParams(location.search).get('runde');
if(typeof location!=='undefined'&&!r)try{r=sessionStorage.getItem('steinzeitjagd_runde')}catch{/* gesperrt */}
if(r&&typeof location!=='undefined')m='weit';
export const WEIT=m==='weit';
// Clan gegen Clan: Wer als Gast einen Stamm fuehrt, wohnt an dessen Platz, und auf dem Platz im Tal steht der Clan des Gastgebers (mitsicht.js).
// Der eigene Sitz steht beim Laden fest wie der Modus, sonst null. Als Sitz taugen nur flache Plaetze (v10/werk/sitzsuche.mjs)
export const SITZE=['raben','luchse','kraniche','wisente'];
const s=typeof location==='undefined'?globalThis.process?.env?.SITZ:new URLSearchParams(location.search).get('sitz');
export const SITZ=WEIT&&SITZE.includes(s)?s:null;
export const MODUS=WEIT?'weit':'tal';
export const RUNDE=WEIT&&r?r:null;
// Mitte der Hoehle: im Tal gleich nebenan, im Weiten Land weit draussen, damit dort kein Gelaende verloren geht
export const HX=WEIT?30000:1300;
// Steht p ({x,z}) im Innern der Hoehle?
// Die Tiefe (zweite, groessere Hoehle unter der ersten) liegt daneben bei z = TZ
export const TZ=300;
export const drinnen=WEIT?p=>Math.abs(p.x-HX)<150&&p.z>-150&&p.z<TZ+150:p=>p.x>1200;
export const inTiefe=p=>drinnen(p)&&p.z>TZ-150;
// true, wenn die Seite jetzt neu laedt
export function wechsle(neu){if(neu===MODUS)return false;try{localStorage.setItem(KEY,neu)}catch{return false}
 const u=new URL(location.href);if(u.searchParams.has('modus')){u.searchParams.set('modus',neu);location.replace(u.href)}else location.reload();return true}
