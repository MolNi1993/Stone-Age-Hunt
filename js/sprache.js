// Sprachen: Texte, Auswahl, Namen und Bilder der Tasten und Knoepfe
import {Z} from './zeichen.js';import {TAFEL,NEU} from './stammtafel.js';import {WEIT} from './modus.js';
import de from './texte/de.js';import en from './texte/en.js';import fr from './texte/fr.js';import it from './texte/it.js';import sv from './texte/sv.js';import pt from './texte/pt.js';import ru from './texte/ru.js';import zh from './texte/zh.js';import hi from './texte/hi.js';import ja from './texte/ja.js';import neu from './texte/v5.js';
export const SPRACHEN={de,en,fr,it,sv,pt,ru,zh,hi,ja};
// Texte von V5 (gebaut aus bau/texte5) in die Baeume einhaengen
const haenge=(a,b)=>{for(const k in b)if(b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&a[k]&&typeof a[k]==='object')haenge(a[k],b[k]);else a[k]=b[k]};
for(const k in SPRACHEN)haenge(SPRACHEN[k],neu[k]||neu.en);
// Was es fuer einen neuen Stamm nicht eigens gibt, sagt er wie der alte Nachbar, dem er aehnelt (stammtafel.js: redet oder art)
const ergaenze=o=>{if(o.raben!==undefined&&o.otter!==undefined)for(const s of NEU)o[s]??=o[TAFEL[s].redet||TAFEL[s].art];for(const k in o)if(o[k]&&typeof o[k]==='object'&&!Array.isArray(o[k]))ergaenze(o[k])};
for(const k in SPRACHEN)ergaenze(SPRACHEN[k].v5);
// Im Weiten Land sind es zwoelf Clans, nicht vier
if(WEIT)for(const[k,a,b]of[['de','vier','zwölf'],['en','four','twelve'],['fr','quatre','douze'],['it','quattro','dodici'],['sv','fyra','tolv'],['pt','quatro clãs','doze clãs'],['ru','четыре клана','двенадцать кланов'],['zh','四个','十二个'],['hi','चार','बारह'],['ja','四つの','十二の']])SPRACHEN[k].unter=SPRACHEN[k].unter.replace(a,b);
let L=en,jetzt='en',belegung=null;
// gespeicherte Wahl, sonst Sprache des Browsers, sonst Englisch
export function finde(wahl){if(SPRACHEN[wahl])return wahl;for(const s of navigator.languages||[navigator.language]){const k=(s||'').toLowerCase().split('-')[0];if(SPRACHEN[k])return k;if(['nb','nn','no','da'].includes(k))return'sv'}return'en'}
export function waehle(id){jetzt=SPRACHEN[id]?id:'en';L=SPRACHEN[jetzt];document.documentElement.lang=L.html;document.title=L.titel;namen();return jetzt}
export const sprache=()=>jetzt;
const holen=k=>k.split('.').reduce((o,x)=>o?.[x],L)??k.split('.').reduce((o,x)=>o?.[x],en)??k;
// Namen, die erst in der Runde feststehen (gegen.js): Schluessel -> Funktion. echt() uebergeht sie
const eigens=new Map;export const setzeName=(k,f)=>{if(f)eigens.set(k,f);else eigens.delete(k)},echt=k=>holen(k);
export const t=(k,...a)=>{const s0=(eigens.size&&eigens.get(k)?.())||holen(k),s=tausch.get(s0)??s0;return typeof s==='string'?s.replace(/\{(\d)\}/g,(_,i)=>a[i]??''):s};
// {name} und andere benannte Luecken fuellen, auch in Listen; unbekannte bleiben stehen
export const fuell=(s,o)=>typeof s==='string'?s.replace(/\{([a-zA-Z]+)\}/g,(g,k)=>o[k]??g):Array.isArray(s)?s.map(x=>fuell(x,o)):s;
// ---------- Tasten und Knoepfe ----------
// Marken in Texten: [Q] eine Taste, [ML] [MR] die Maustasten, [Shift] rennen, [Atem] beim Zielen, [Nah] genauer hinsehen, [Halt] absetzen, [Space] [Tab] [Esc] [Enter] [LS] [RS].
// Welches Geraet in der Hand liegt, sagt geraet(): Bei 'maus' wird daraus der Name der Taste, bei 'touch' und 'pad' das Bild des Knopfs
const KNOPF={
 touch:{LS:'laufen',RS:'tippen',W:'laufen',A:'',S:'',D:'',Shift:'rennen',Atem:'lunge',C:'ducken',Space:'sprung',ML:'ziel',MR:'deckung',Nah:'naeher',Halt:'abbruch',1:'bogen',2:'speer',3:'fackel',4:'keule',5:'bola',E:'hand',Enter:'hand',Q:'instinkt',H:'salbe',T:'treiben',G:'schlinge',V:'fass',R:'krieg',X:'pferd',N:'raben',L:'karte',B:'zelt',Tab:'leute',K:'faehig',Esc:'pause'},
 pad:{LS:'padLS',RS:'padRS',W:'padLS',A:'',S:'',D:'',Shift:'padL3',Atem:'padRB',C:'padB',Space:'padA',ML:'padRT',MR:'padLT',Nah:'padLT',Halt:'padLT',1:'padLinks',2:'padY',3:'padY',4:'padY',5:'padY',E:'padX',Enter:'padX',Q:'padLB',H:'padHoch',T:'padRechts',G:'padRunter',V:'padR3',R:'padRechts',B:'padSelect padLB',X:'padRB padLinks',N:'padRB padHoch',L:'padSelect padRB',Tab:'padSelect',K:'padSelect padY',Esc:'padStart'}};
let hand='maus',NAME={},tausch=new Map;
const innen=s=>/\[([^\]]+)\]/.exec(s)?.[1]??s;
// Namen der Tasten in der gewaehlten Sprache stehen in den Texten von V4: '[Umschalt]', 'Linke Maustaste', '*Eingabe*'
function namen(){
 const T=L.tasten,E=L.v5?.eingabe?.statt,maus=i=>L.html==='pt-BR'?T[i][0].toLowerCase():T[i][0]/* 'Segure o botao esquerdo' */;
 NAME={Shift:innen(T[1][0]),Atem:innen(T[1][0]),Space:innen(T[3][0]),Tab:innen(T[12][0]),Esc:innen(T[15][0]),ML:maus(5),MR:maus(6),Nah:maus(6),Halt:maus(6),Enter:/\*([^*]+)\*/.exec(L.geschafft)?.[1]||'Enter'};
 // Texte von V4, die Maus und Eingabetaste ausschreiben, bekommen fuer die anderen Geraete eine Fassung mit Marken
 tausch=new Map(hand==='maus'||!E?[]:[[L.jagd.rentier.tipps[3],E.bogen],[L.jagd.wolf.tipps[1],E.stoss],[L.geschafft,E.geschafft],[L.enterLager,E.enterLager],[L.yinv,E.yinv]])}
export const geraet=()=>hand;
export function nimmGeraet(m){hand=m;namen()}
// ein Teil gibt seinem Knopf ein eigenes Bild (knoepfe() in anschluss.js), dann zeigt die Marke dasselbe
export const knopfBild=(x,zeichen)=>{if(Z[zeichen])KNOPF.touch[x]=zeichen};
// Beschriftung der Tasten nach der echten Tastatur (AZERTY: Z Q S D statt W A S D)
const FEST=Object.fromEntries([...'WASDQECHTKMGVRBXLN'].map(c=>[c,'Key'+c])),AZERTY={W:'Z',A:'Q',Q:'A'};
export async function tastatur(){try{belegung=await navigator.keyboard?.getLayoutMap?.()||null}catch{belegung=null}}
const marke=x=>{for(const k in NAME)if(NAME[k]===x)return k;return x};
const PADNAME={padLS:'L',padRS:'R',padHoch:'↑',padRechts:'→',padRunter:'↓',padLinks:'←',psKreuz:'✕',psKreis:'○',psQuadrat:'□',psDreieck:'△',psL1:'L1',psR1:'R1',psL2:'L2',psR2:'R2'};
// Aufdruck der Knoepfe je Hersteller: PlayStation hat Formen, bei Nintendo sind A und B sowie X und Y vertauscht
let padBild={};
export function padZeichen(id=''){
 padBild=/054c|playstation|dualsense|dualshock/i.test(id)?{padA:'psKreuz',padB:'psKreis',padX:'psQuadrat',padY:'psDreieck',padLB:'psL1',padRB:'psR1',padLT:'psL2',padRT:'psR2'}
  :/057e|nintendo|joy-con|pro controller/i.test(id)?{padA:'padB',padB:'padA',padX:'padY',padY:'padX'}:{}}
// Name der Taste oder des Knopfs als reiner Text
export function taste(x,g=hand){
 if(g!=='maus'){const k=marke(x),b=KNOPF[g][k];
  if(g==='pad'&&b)return b.split(' ').map(q=>PADNAME[padBild[q]||q]||(padBild[q]||q).replace(/^pad/,'')).join(' ');
  if(b!==undefined)return L.v5?.eingabe?.name?.[k]??x}
 if(NAME[x])return NAME[x];
 if(!FEST[x])return x;const b=belegung?.get(FEST[x]);if(b&&/^\p{L}$/u.test(b))return b.toUpperCase();if(!belegung&&/^fr(-FR)?$/i.test(navigator.language||''))return AZERTY[x]||x;return x}
// dasselbe zum Einsetzen in die Seite: Taste als Text, Knopf als Bild
export function tastenBild(x,el='b',g=hand){
 const b=g==='maus'?undefined:KNOPF[g][marke(x)];
 if(b==='')return'';
 if(!b)return`<${el}>${taste(x,g)}</${el}>`;
 return b.split(' ').map(n=>`<${el} class="ei-t ei-t-${g}" role="img" aria-label="${taste(x,g)}">${Z[padBild[n]||n]||n}</${el}>`).join('')}
// [Q] wird zur Taste, *Wort* wird fett. Knopfbilder bleiben mit dem Satzzeichen dahinter in einer Zeile
export const satz=(s,el='b',g=hand)=>(tausch.get(s)??s).replace(/\[([^\]]+)\]([.,;:!?。，、！।]?)/g,(_,x,z)=>g==='maus'?tastenBild(x,el,g)+z:`<span class="ei-zs">${tastenBild(x,el,g)}${z}</span>`).replace(/\*([^*]+)\*/g,'<b>$1</b>');
export const zahl=(n,st=0)=>n.toLocaleString(L.html,{minimumFractionDigits:st,maximumFractionDigits:st,numberingSystem:'latn'});
