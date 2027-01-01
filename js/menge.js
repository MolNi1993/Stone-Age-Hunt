// Leute und Tiere (V21): wie viel gleichzeitig unterwegs sein darf. 0 wie bisher, 1 viele, 2 sehr viele. Gilt beim gemeinsamen Spiel fuer alle so, wie es der Gastgeber eingestellt hat,
// denn er stellt Tiere und Krieger auf
import {Q} from './kern.js';
const m=(...L)=>L[Q.menge]??L[0];
// Herden im Weiten Land: nur Tiere, die in Herden leben. n Tiere werden daraus
export const herde=(n,bis)=>bis>=5?Math.min(60,Math.round(n*m(1,1.7,3))):n;
export const tiere=()=>m(30,54,100);// zugleich um einen Spieler
export const koerper=n=>Math.round(n*m(1,1.3,1.8));// fremde Leute mit eigenem Koerper
export const streiter=n=>Math.round(n*m(1,1.2,1.6));// je Seite zugleich im Gefecht
export const zug=n=>Math.round(n*m(1,1.5,2.2));// Rentiere im grossen Zug
export const gaeste=n=>n+m(0,1,2);// Paare je Clan beim grossen Treffen
