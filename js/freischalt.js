// Freischalten von Trachten, Farben, Muster und Schmuck ueber den Rang (V16): Speicher und Anschluss zu frei.js (reine Rechnung).
// Neues gibt es im Augenblick der Feier (feste5.js), nicht schon mit der Zahl im Stand.
import {V5} from './anschluss.js';import * as F from './frei.js';import {MODUS} from './modus.js';import {WAHL,TAFEL_AB} from './gestalt.js';import {TRACHTEN} from './tracht.js';import {RAENGE} from './rang.js';
const W={tracht:TRACHTEN,kette:WAHL.kette,schmuck:WAHL.schmuck,vorn:TAFEL_AB};let C=null,O=null;
const hol=()=>{if(O)return O;let s=null;try{s=localStorage.getItem(F.KEY)}catch{/* gesperrt */}return O=F.lies(s)},leg=o=>{O=o;try{localStorage.setItem(F.KEY,JSON.stringify(o))}catch{/* gesperrt: gilt bis zum Schliessen */}};
export const offen=(k,i)=>!(k in{tracht:1,weste:1,leder:1,hose:1,schuh:1,pelz:1,musterfarbe:1,muster:1,kette:1,schmuck:1,mal:1})||F.offen(hol(),k,i,W);
export const rangAb=(k,i)=>F.ab(k,i,W);
export const rangName=r=>C.t('v5.rang.name.'+RAENGE[r].id);
// nach dem Wechsel der Tracht: vorgeschlagene, aber noch gesperrte Farben durch die naechste offene ersetzen
export function passe(a){for(const k of['weste','leder','hose','schuh','pelz','musterfarbe'])if(!offen(k,a[k]))a[k]=F.naechste(hol(),k,a[k],W,WAHL[k]);for(const k of['muster','kette','schmuck','mal'])if(!offen(k,a[k]))a[k]=0;return a}
// Zeile fuer die Karte beim Aufstieg; leer, wenn die andere Spielart den Rang schon kannte
export function karte(n){const o=hol();if(n<=o.r)return'';const q=F.neuAb(n),x=k=>C.t('v16.frei.'+k),L=[...q.tracht.map(k=>C.t('v8.ich.w.tracht')[TRACHTEN.indexOf(k)]),q.farben&&C.t('v16.frei.farben',q.farben),q.schmuck.length&&x('schmuck'),q.muster&&x('muster'),q.mal&&x('mal')].filter(Boolean);leg({...o,r:n});return L.length?C.t('v16.frei.karte',L.join(C.t('v16.frei.fuge'))):''}
export const freischalt={name:'freischalt',test:{hol,leg,W,F,vergiss(){O=null}},
 bereit(ctx){C=ctx},
 auf(){const v=C.v5();if(!C.S.gast)leg(F.merke(hol(),MODUS,v.stand,v.ich||null,v.clanfarbe||null,W))}};
