// Sprachen: Texte, Auswahl, Tastennamen
import de from './texte/de.js';import en from './texte/en.js';import fr from './texte/fr.js';import it from './texte/it.js';import sv from './texte/sv.js';import zh from './texte/zh.js';import hi from './texte/hi.js';import ja from './texte/ja.js';
export const SPRACHEN={de,en,fr,it,sv,zh,hi,ja};
let L=en,jetzt='en',belegung=null;
// gespeicherte Wahl, sonst Sprache des Browsers, sonst Englisch
export function finde(wahl){if(SPRACHEN[wahl])return wahl;for(const s of navigator.languages||[navigator.language]){const k=(s||'').toLowerCase().split('-')[0];if(SPRACHEN[k])return k;if(['nb','nn','no','da'].includes(k))return'sv'}return'en'}
export function waehle(id){jetzt=SPRACHEN[id]?id:'en';L=SPRACHEN[jetzt];document.documentElement.lang=L.html;document.title=L.titel;return jetzt}
export const sprache=()=>jetzt;
const holen=k=>k.split('.').reduce((o,x)=>o?.[x],L)??k.split('.').reduce((o,x)=>o?.[x],en)??k;
export const t=(k,...a)=>{const s=holen(k);return typeof s==='string'?s.replace(/\{(\d)\}/g,(_,i)=>a[i]??''):s};
// Beschriftung der Tasten nach der echten Tastatur (AZERTY: Z Q S D statt W A S D)
const FEST={W:'KeyW',A:'KeyA',S:'KeyS',D:'KeyD',Q:'KeyQ',E:'KeyE',C:'KeyC',H:'KeyH',T:'KeyT',K:'KeyK',M:'KeyM'},AZERTY={W:'Z',A:'Q',Q:'A'};
export async function tastatur(){try{belegung=await navigator.keyboard?.getLayoutMap?.()||null}catch{belegung=null}}
export function taste(x){if(!FEST[x])return x;const b=belegung?.get(FEST[x]);if(b&&/^\p{L}$/u.test(b))return b.toUpperCase();if(!belegung&&/^fr(-FR)?$/i.test(navigator.language||''))return AZERTY[x]||x;return x}
// [Q] wird zur Taste, *Wort* wird fett
export const satz=(s,el='b')=>s.replace(/\[([^\]]+)\]/g,(_,x)=>`<${el}>${taste(x)}</${el}>`).replace(/\*([^*]+)\*/g,'<b>$1</b>');
export const zahl=(n,st=0)=>n.toLocaleString(L.html,{minimumFractionDigits:st,maximumFractionDigits:st,numberingSystem:'latn'});
