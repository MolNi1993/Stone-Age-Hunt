// Freischalten (V16): Trachten, Farben, Muster und Schmuck kommen nach und nach mit dem Rang. Reine Rechnung, laeuft in node.
//
// Es zaehlt der hoechste Rang, den der Spieler je erreicht hat, gleich ob im Tal oder im Weiten Land. Er steht neben den Einstellungen,
// nicht im Spielstand: {r: hoechster Rang, da: ['tal'], alt: ['tracht:4', …]}. `alt` ist, was jemand beim ersten Start von V16 in dieser Spielart schon trug; das bleibt frei.
// Koerper, Gesicht, Haare, Haut und Narben sind immer frei. Trachten aendern weiter nur das Aussehen.
export const KEY='steinzeitjagd_frei';
// Rang: 0 niemand, 1 helfer, 2 jaeger, 3 krieger, 4 jagdfuehrer, 5 rat, 6 clanfuehrer
export const TRACHT_AB={jaeger:0,sommer:1,winter:2,tarnung:2,knochen:3,eis:4,wueste:4,schamane:5,haeuptling:6};
// Nummern der Farbtafel (tracht.js) je Rang; 24 bis 31 sind in V16 neu
export const FARBE_AB=[[1,2,3,5,6,9,21,23],[7,22,24,25],[0,8,20,26,27],[11,12,13,28],[4,18,19,29],[14,15,17,30],[10,16,31]];
export const NEUFARBEN=[[.380,.320,.180],[.235,.255,.190],[.055,.038,.026],[.260,.110,.055],[.085,.095,.110],[.480,.440,.380],[.110,.060,.080],[.420,.240,.070]];// Heu, Flechte, Torf, Rost, Schiefer, Birke, Schlehe, Bernstein
const SONST={muster:[0,0,0,2,5,5],kette:{zaehne:0,muscheln:1,krallen:2,knochen:3},schmuck:{strohhut:1,haengefeder:1,kranz:2,krallenspange:3,muschelspange:4,rabenfedern:5},mal:[0,0,0,3,1,1,4],kopf:[0,0]};
const TEILE=['weste','leder','hose','schuh','pelz','musterfarbe'];
const farbRang=[];FARBE_AB.forEach((L,r)=>L.forEach(n=>farbRang[n]=r));
// Rang, ab dem die Wahl i im Feld k offen ist. W: was die Nummern bedeuten {tracht:[Namen], kette:[…], schmuck:[…], vorn:{weste:6,…} Zahl der alten Toene vor der Tafel}
export function ab(k,i,W){
 if(k==='tracht')return TRACHT_AB[W.tracht[i]]??0;
 if(TEILE.includes(k)){const n=i-(W.vorn[k]||0);return n<0?0:farbRang[n]??6}
 if(k==='kette'||k==='schmuck')return SONST[k][W[k][i]]??0;
 return SONST[k]?.[i]??0}
export const lies=s=>{let o=null;try{o=JSON.parse(s||'null')}catch{/* kaputt: von vorn */}const r=Math.floor(+o?.r);const L=(x,re)=>Array.isArray(x)?x.filter(q=>re.test(q)).slice(0,60):[];return{r:r>=0&&r<=6?r:0,da:L(o?.da,/^(tal|weit)$/),alt:L(o?.alt,/^[a-z]{3,12}:\d{1,2}$/)}};
// Stand fortschreiben. modus: tal oder weit; rang: der Rang in diesem Stand; ich: gespeichertes Aussehen oder null; clan: Clanfarben oder null
export function merke(o,modus,rang,ich,clan,W){
 const r=Math.max(o.r,rang>=0&&rang<=6?rang|0:0),neu={r,da:[...o.da],alt:[...o.alt]};
 if(!o.da.includes(modus)){neu.da.push(modus);for(const q of[ich,clan])for(const k in q||{}){const i=q[k]|0,s=k+':'+i;if(ab(k,i,W)>r&&!neu.alt.includes(s))neu.alt.push(s)}}
 return neu}
export const offen=(o,k,i,W)=>ab(k,i,W)<=o.r||o.alt.includes(k+':'+i);
// was der Rang r neu bringt: fuer die Karte beim Aufstieg
export const neuAb=r=>({tracht:Object.keys(TRACHT_AB).filter(k=>TRACHT_AB[k]===r),farben:(FARBE_AB[r]||[]).length,schmuck:['kette','schmuck'].flatMap(k=>Object.keys(SONST[k]).filter(x=>SONST[k][x]===r)),muster:SONST.muster.filter((x,i)=>i&&x===r).length,mal:SONST.mal.filter((x,i)=>i&&x===r).length});
// Vorschlag einer Tracht: gesperrte Farben durch die naechste offene ersetzen (Abstand in der Tafel, linear)
export function naechste(o,k,i,W,farben){if(offen(o,k,i,W))return i;const c=farben[i];let b=0,d=1e9;farben.forEach((f,j)=>{if(!f||!offen(o,k,j,W))return;const e=c?f.reduce((s,x,n)=>s+(Math.sqrt(x)-Math.sqrt(c[n]))**2,0):0;if(e<d){d=e;b=j}});return b}
