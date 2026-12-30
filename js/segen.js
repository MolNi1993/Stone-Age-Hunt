// Glaube: Gunst der Geister, Opfergaben und Segen. Reine Rechnung ohne Bild und Ton, laeuft auch in node.
//
// Stand v5.glaube={g:Gunst 0..100, s:null|{a:Segen,bis:Stunde,n:Fluege uebrig}, tag:Tag des letzten Segens, o:{Gabe oder Anlass:Tag}}
// Stunden zaehlen durch: v5.takt. Es gilt immer nur ein Segen, und an einem Tag gibt es hoechstens einen.
// Clan gegen Clan: Jeder Clan hat seinen eigenen Glauben. Der eines Gasts liegt beim Gastgeber in v5.sitze[S].eigen.
import {TAKTE} from './rang.js';
export const HOECHST=100,DAUER=8,FLUG={zeit:30,mal:3,pause:20};
// Was ein Segen an Gunst kostet, und was er bewirkt (Faktoren)
export const SEGEN={
 rabe:{preis:40},
 baer:{preis:35,schutz:.72,hieb:1.25},
 wolf:{preis:40,atem:.5,rudelHieb:1.22,rudelSchutz:.8},
 hirsch:{preis:25,sinne:.6,leise:.7},
 stier:{preis:30,bau:1.5,feld:1.5},
 ahnen:{preis:45,heil:3,halt:2}};
// Opfergaben: wie viel davon, wie viel Gunst; jede einmal am Tag
export const GABEN={fleisch:{n:6,g:6},fell:{n:1,g:8},knochen:{n:3,g:4},kraut:{n:3,g:4}};
// Anlaesse, die die Geister freuen; jeder zaehlt einmal am Tag
export const ANLASS={fest:12,bund:12,grab:10,jagd:15,wild:8,geburt:3,aufstieg:6,legende:20,ahnen:10,wand:12,tiefe:16,zeichen:8,winter:10};
export const stunde=v5=>(v5.takt||TAKTE)/TAKTE*24;
export const tag=v5=>Math.floor((v5.takt||TAKTE)/TAKTE);
export const NEU=()=>({g:20,s:null,tag:0,o:{}});
// Auch ein beschaedigter Stand gibt hier etwas Brauchbares
export function glaube(v5){
 let G=v5.glaube;if(!G||typeof G!=='object'||Array.isArray(G))G=v5.glaube=NEU();
 if(!(G.g>=0))G.g=0;if(G.g>HOECHST)G.g=HOECHST;if(!G.o||typeof G.o!=='object')G.o={};if(!(G.tag>=0))G.tag=0;
 if(G.s&&!(SEGEN[G.s.a]&&G.s.bis>0&&G.s.bis<=stunde(v5)+DAUER+.01))G.s=null;
 return G}
// In einer Runde Clan gegen Clan kann der Gastgeber die Segen abschalten
export const aus=v5=>v5.runde?.segen===0;
// Welcher Segen fuer eine Partei gerade gilt, sonst null. KI-Staemme haben keinen
export function segenVon(v5,partei='clan'){
 if(aus(v5))return null;const G=partei==='clan'?v5.glaube:v5.sitze?.[partei]?.eigen?.v5?.glaube;
 // ein Gast kennt den Glauben der anderen nicht, nur was der Gastgeber in runde.s meldet
 if(!G)return partei!=='clan'&&v5.runde?.s?.[partei]||null;const s=G.s;
 return s&&SEGEN[s.a]&&s.bis>stunde(v5)?s.a:null}
// Der Kalender springt (staemme.js stelle): alles wandert mit
export function verschiebe(v5,h){const G=v5.glaube,n=Math.round(h/24);if(!G)return;if(G.s)G.s.bis+=h;if(G.tag)G.tag=Math.max(0,G.tag+n);for(const k in G.o||{})G.o[k]+=n}
// Faktor k des geltenden Segens, 1 ohne
export const faktor=(v5,partei,k)=>{const a=segenVon(v5,partei);return a&&SEGEN[a][k]||1};
export const rest=v5=>segenVon(v5)?v5.glaube.s.bis-stunde(v5):0;
function plus(G,n){const a=G.g;G.g=Math.min(HOECHST,a+n);return G.g-a}
// Gunst, die der Rat beschliesst (rat.js)
export const schenke=(v5,n)=>aus(v5)?0:plus(glaube(v5),n);
// Ein Anlass: liefert, wie viel Gunst dazukam
export function anlass(v5,k){const G=glaube(v5),t=tag(v5);if(!ANLASS[k]||G.o[k]===t||aus(v5))return 0;G.o[k]=t;return plus(G,ANLASS[k])}
// Warum eine Gabe gerade nicht geht: 'heute', 'voll' oder null. Ob genug da ist, weiss der Aufrufer
export function gabeNein(v5,k){const G=glaube(v5);return G.o[k]===tag(v5)?'heute':G.g>=HOECHST?'voll':null}
// mal: 2, solange ein Zeichen am Himmel steht
export function opfere(v5,k,mal=1){if(!GABEN[k]||gabeNein(v5,k))return 0;const G=glaube(v5);G.o[k]=tag(v5);return plus(G,GABEN[k].g*mal)}
// Warum ein Segen gerade nicht geht: 'aus' (die Runde hat keine), 'gilt' (dieser wirkt schon), 'heute', 'gunst' oder null
export function segenNein(v5,a){const G=glaube(v5);return aus(v5)?'aus':segenVon(v5)===a?'gilt':G.tag===tag(v5)?'heute':G.g<SEGEN[a].preis?'gunst':null}
export function rufe(v5,a){
 if(!SEGEN[a]||aus(v5)||segenNein(v5,a))return false;const G=glaube(v5);
 G.g-=SEGEN[a].preis;G.tag=tag(v5);G.s={a,bis:+(stunde(v5)+DAUER).toFixed(3),n:a==='rabe'?FLUG.mal:0};return true}
