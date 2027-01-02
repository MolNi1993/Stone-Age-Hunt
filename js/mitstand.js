// Gemeinsamer Spielstand beim gemeinsamen Spiel: Der Gastgeber fuehrt ihn, alle anderen gleichen ihre Fassung ab (zusammen.js schickt die Listen).
//
// Beide Seiten halten eine Abschrift des zuletzt gemeinsamen Stands. Was davon abweicht, ist neu und geht als kurze Liste hinaus:
//  [Pfad,Wert]      setzen          [Pfad]        loeschen
//  [Pfad,n,1]       Zahl um n aendern (so zaehlt, was zwei zugleich in den Vorrat legen, zweimal)
// Listen im Stand ('laenge' steht im Pfad als -1) gehen Stelle fuer Stelle. Datensaetze bleiben dieselben Objekte, denn Koerper zeigen auf sie.
// Eigenes bleibt bei jedem selbst: Aussehen, Ausruestung, Wunden, Hinweise, Ort, Uhr (kommt gesondert), Garten (siehe zusammen.js).
const EIGEN=new Set(['offen','kauf','best','frei','ein','v4.tag','v4.stunde','v4.schnee','v4.nass','v4.pfu','v4.tau','v4.garten','v4.anfang','v5.ich','v5.leib','v5.ruest','v5.wunden','v5.tipps','v5.tagebuch','v5.weit.ort','v5.boot.zuletzt','v5.vorgestellt','v5.muede']);
// Clan gegen Clan (mitsitz.js): Jeder hat einen eigenen Clan, also gibt es nichts, was nur beim Gast bliebe; und weil dort zwei zugleich Zuege oder
// Buendnisse in dieselbe Liste schreiben, gehen Listen nach Kennung statt nach Stelle: im Pfad steht dann {m:Kennung}, [-2] bringt die Reihenfolge
let getrennt=false;export const trenne=an=>{getrennt=!!an};
const eigenes=w=>!getrennt&&EIGEN.has(w);
const marken=L=>{const M=[];for(const x of L){const m=obj(x)?marke(x):undefined;if(typeof m!=='string'&&typeof m!=='number')return null;M.push(m)}return new Set(M).size===M.length?M:null};
const obj=x=>x!==null&&typeof x==='object',kopie=x=>obj(x)?structuredClone(x):x,marke=x=>obj(x)?x.id??x.nr??x.n:undefined;
// Was hat sich von alt nach neu geaendert? plus: Zahlen als Unterschied
export function unterschied(alt,neu,plus=false,ops=[],pfad=[],tief=''){
 if(getrennt&&Array.isArray(neu)&&Array.isArray(alt)&&(neu.length||alt.length)){const A=marken(alt),B=marken(neu);if(A&&B){nachMarke(alt,neu,A,B,plus,ops,pfad);return ops}}
 for(const k in neu){const w=tief?tief+'.'+k:k;if(pfad.length<3&&eigenes(w))continue;const a=alt[k],b=neu[k];/* eine Stelle in einer Liste wurde leer: null steht dafuer, wall.js glatt() macht daraus wieder eine Luecke */if(b===undefined&&a!=null&&Array.isArray(neu)&&+k<alt.length){ops.push([[...pfad,k],null]);continue}
  if(a===b||b===undefined||typeof b==='function')continue;
  if(obj(a)&&obj(b)&&Array.isArray(a)===Array.isArray(b)&&(!Array.isArray(neu)||marke(a)===marke(b)))unterschied(a,b,plus,ops,[...pfad,k],w);
  else if(plus&&typeof a==='number'&&typeof b==='number'&&Number.isFinite(b-a))ops.push([[...pfad,k],b-a,1]);
  else if(!(typeof b==='number'&&!Number.isFinite(b)))ops.push([[...pfad,k],kopie(b)])}
 if(Array.isArray(neu)){if(neu.length<alt.length)ops.push([[...pfad,-1],neu.length])}
 else for(const k in alt)if(alt[k]!==undefined&&neu[k]===undefined&&!(pfad.length<3&&eigenes(tief?tief+'.'+k:k)))ops.push([[...pfad,k]]);
 return ops}
function nachMarke(alt,neu,A,B,plus,ops,pfad){
 const da=new Map(A.map((m,i)=>[m,alt[i]])),nun=new Set(B);
 B.forEach((m,i)=>{const p=[...pfad,{m}];if(da.has(m))unterschied(da.get(m),neu[i],plus,ops,p,'-');else ops.push([p,kopie(neu[i])])});
 for(const m of A)if(!nun.has(m))ops.push([[...pfad,{m}]]);
 const folge=[...A.filter(m=>nun.has(m)),...B.filter(m=>!da.has(m))];if(folge.some((m,i)=>m!==B[i]))ops.push([[...pfad,-2],B])}
const mk=k=>obj(k)&&(typeof k.m==='string'||typeof k.m==='number'),weg=p=>p.map(k=>mk(k)?k.m:k).join('.');
const SCHLECHT=/^(__proto__|constructor|prototype)$/;
// Liste anwenden. fremd: kommt von einem Gast, dann nur Erlaubtes. Liefert die Pfade, die wirklich etwas aenderten
export function wende(o,ops,fremd=false){
 const da=[];if(!Array.isArray(ops)||ops.length>4000)return da;
 for(const q of ops){if(!Array.isArray(q)||!Array.isArray(q[0])||!q[0].length||q[0].length>12)continue;const[p,x,plus]=q;
  if(p.some(k=>typeof k!=='number'&&!mk(k)&&(typeof k!=='string'||SCHLECHT.test(k))))continue;if(fremd&&p.some((_,i)=>i<3&&eigenes(p.slice(0,i+1).join('.'))))continue;
  let z=o,i=0;for(;i<p.length-1&&obj(z);i++)z=mk(p[i])?Array.isArray(z)?z.find(y=>marke(y)===p[i].m):undefined:Object.hasOwn(z,p[i])?z[p[i]]:undefined;if(!obj(z))continue;const k=p[i];
  if(mk(k)||k===-2){if(!Array.isArray(z))continue;
   if(k===-2){if(!Array.isArray(x))continue;const R=new Map(x.map((m,j)=>[m,j])),r=y=>R.get(marke(y))??1e9;z.sort((a,b)=>r(a)-r(b))}
   else{const j=z.findIndex(y=>marke(y)===k.m);if(q.length===1){if(j<0)continue;z.splice(j,1)}else if(!obj(x))continue;else if(j<0)z.push(kopie(x));else{const m=z[j];for(const f in m)if(!(f in x))delete m[f];Object.assign(m,kopie(x))}}
   da.push(weg(p));continue}
  if(k===-1){if(Array.isArray(z)&&Number.isInteger(x)&&x>=0&&x<z.length)z.length=x}
  else if(q.length===1)delete z[k];
  else if(plus){if(!Number.isFinite(x))continue;z[k]=(typeof z[k]==='number'?z[k]:0)+x}
  else if(Array.isArray(z)&&obj(x)&&marke(x)!==undefined){/* derselbe Eintrag ist nur gerutscht: dann dasselbe Objekt */const m=z.find(y=>marke(y)===marke(x));if(m){for(const f in m)if(!(f in x))delete m[f];Object.assign(m,kopie(x));z[k]=m}else z[k]=kopie(x)}
  else z[k]=kopie(x);
  da.push(weg(p))}
 return da}
export {kopie};
