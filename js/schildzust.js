// Schilde nutzen sich ab (V22). Zustand 1 (neu) bis 0 (zerbrochen), am Spieler st.zust.schild, an Bots t.schildZ. Fehlt der Wert (alte Staende), ist der Schild neu.
// Jeder abgefangene Hieb, Pfeil oder Speer kostet, eine Parade fast nichts; was keine Deckung aufhaelt, kostet am meisten. Bei 0 zersplittert er und ist weg.
import {schildForm} from './form.js';import {langschildForm} from './waffenform.js';
// Hieb: je Punkt abgefangenem Schaden; die anderen je Treffer
export const KOSTET={hieb:.0024,hiebMin:.02,pfeil:.03,speer:.07,parade:.012,riese:.38};
export const KNAPP=.3,FLICKEN={fell:1,knochen:1};
// 0 heil, 1 angeschlagen, 2 kurz vor dem Ende
export const bild=z=>z>.66?0:z>.33?1:2;
// Arten: Flechtschild und Langschild. mal: so viel kostet ein Treffer, halt: was er beim Decken zusaetzlich abhaelt, geh: Tempo damit, tief: haengt tiefer, vorn: haelt Geschosse auch ungedeckt ab (Winkel)
export const SCHILDE={schild:{form:schildForm,mal:1,halt:.24,geh:1,tief:0,vorn:0},langschild:{form:langschildForm,mal:.5,halt:.32,geh:.93,tief:.17,vorn:.5}};
// den besseren tragen, solange er heil ist
export const traegt=st=>st.kauf.langschild?'langschild':st.kauf.schild?'schild':'';
const G={schild:[],langschild:[]};
// fertige Netze je Bild, einmal gebaut und geteilt
export const schildNetz=(z,a='schild')=>{const b=bild(z);return G[a][b]??=SCHILDE[a].form(b).geo()};
export const zustand=(st,a='schild')=>{const z=st.zust?.[a];return z>=0&&z<=1?z:1};
// zieht ab; liefert den neuen Zustand, 0 heisst zerbrochen
export function nutze(st,n,a='schild'){const z=Math.max(0,zustand(st,a)-n*SCHILDE[a].mal),y=z<.005?0:+z.toFixed(3);(st.zust??={})[a]=y;if(!y){delete st.kauf[a];delete st.zust[a]}return y}
export const neuerSchild=(st,a='schild')=>{if(st.zust)delete st.zust[a]};
// Splitter und Klang am Ort p
export function splittert(S,p,ganz){const t=S.ton;
 if(ganz){if(t.hat?.('schild_bricht0'))t.spiel('schild_bricht',1,p);else{t.spiel('schaft_bricht',.9,p,.8);t.spiel('schild',1,p,.72)}S.P.spaene(p,18)}
 else if(t.hat?.('schild_knackt0'))t.spiel('schild_knackt',.7,p);else t.spiel('treffer_holz',.45,p,1.4)}
