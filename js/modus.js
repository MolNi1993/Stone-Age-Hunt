// Welcher Modus laeuft: „Das Tal“ oder „Weites Land“. Steht beim Laden fest, ein Wechsel laedt die Seite neu (wechsle).
// Laeuft auch in node, dort immer das Tal
const KEY='steinzeitjagd_modus';
let m='tal';
if(typeof location!=='undefined'){m=new URLSearchParams(location.search).get('modus');if(!m)try{m=localStorage.getItem(KEY)}catch{/* gesperrt */}}
export const WEIT=m==='weit';
export const MODUS=WEIT?'weit':'tal';
// Mitte der Hoehle: im Tal gleich nebenan, im Weiten Land weit draussen, damit dort kein Gelaende verloren geht
export const HX=WEIT?30000:1300;
// Steht p ({x,z}) im Innern der Hoehle?
export const drinnen=WEIT?p=>Math.abs(p.x-HX)<150&&Math.abs(p.z)<150:p=>p.x>1200;
// true, wenn die Seite jetzt neu laedt
export function wechsle(neu){if(neu===MODUS)return false;try{localStorage.setItem(KEY,neu)}catch{return false}
 const u=new URL(location.href);if(u.searchParams.has('modus')){u.searchParams.set('modus',neu);location.replace(u.href)}else location.reload();return true}
