// Clan gegen Clan: Jeder Browser nennt den eigenen Clan 'clan'. Ein Gast dreht deshalb alles, was vom Gastgeber kommt und zu ihm geht. Reine Rechnung, laeuft auch in node.
//
// Der Gast auf dem Sitz S tauscht 'clan' und S, dazu die Spieler selbst: 'du' heisst beim anderen 'S~du'. Zweimal gedreht ergibt das Alte.
// Was nur einen Clan angeht (Vorrat, Rang, Kunde ...), liegt beim Gastgeber unter v5.sitze[S].eigen und beim Gast dort, wo es das Spiel sucht.
// Orte drehen sich nicht mit: siehe sitz in modus.js. Alles dazu: bau/v10/gegeneinander.md
import {SITZE} from './modus.js';export {SITZE};
// Zusatz an Kennungen, die ein Gast vergibt: So kommt keine zweimal vor
export const ZUSATZ={raben:'r',luchse:'l',kraniche:'k',wisente:'w'};
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);

// ---------- Was allen gehoert ----------
const GANZ=new Set(['leute','bez','muede','ruhe','wandel','zuege','kaempfe','buende','brand','wall','frei','runde']);
// Je Stamm steht auch, wie er zu 'clan' steht: das hat jeder Spieler fuer sich
const ZUMIR=new Set(['handel','angebot','bundTag','tief','friedenTag','zorn','gnade','durchsucht']);
const TEILS={siedlung:k=>k==='orte'||k==='pause',gross:k=>k!=='rest',boot:k=>k==='L'||k==='bau'||k==='n',haendler:k=>k==='L'||k==='um',krieger:k=>k!=='schaden'};
// Stand p im Stand: 'alle' gehoert allen, 'mein' nur einem Clan, 'beides' muss weiter zerlegt werden
export function wem(p){
 if(!p.length)return'beides';if(p[0]!=='v5')return'mein';if(p.length===1)return'beides';const[,a,b,c]=p;
 if(GANZ.has(a))return'alle';
 if(a==='staemme')return p.length<4?'beides':ZUMIR.has(c)?'mein':'alle';
 if(a==='sitze')return p.length<4?'beides':c==='eigen'?'eigen':'alle';
 if(TEILS[a])return p.length<3?'beides':TEILS[a](b)?'alle':'mein';
 return'mein'}
// Diese Behaelter gibt es immer, sonst faende eine kleine Aenderung darin keinen Platz
const GERUEST=[['v4'],['v5'],['v5','siedlung'],['v5','gross'],['v5','boot'],['v5','haendler'],['v5','krieger'],['v5','staemme']];

// So faengt der eigene Teil eines Gasts beim Gastgeber an
export const leererTeil=staemme=>{const o={};for(const p of GERUEST)setze(o,p,hol(o,p)||{});for(const s of staemme)o.v5.staemme[s]={};return o};

// Setzt einen Wert an einen Pfad und legt fehlende Behaelter an
function setze(o,p,x){let z=o;for(let i=0;i<p.length-1;i++){if(!Object.hasOwn(z,p[i])||z[p[i]]===null||typeof z[p[i]]!=='object')z[p[i]]={};z=z[p[i]]}z[p.at(-1)]=x}
export function hol(o,p){let z=o;for(const k of p){if(z===null||typeof z!=='object'||!Object.hasOwn(z,k))return undefined;z=z[k]}return z}
// Zerlegt einen Wert in Stuecke, die entweder allen oder einem gehoeren: ruft f(Pfad, Wert)
function zerlege(p,x,f){const w=wem(p);if(w!=='beides'||!obj(x)){f(p,x);return}for(const k in x)zerlege([...p,k],x[k],f)}

export function drehung(S){
 if(!SITZE.includes(S))throw new Error('Sitz '+S);
 const DU=S+'~du',T=new Map([['clan',S],[S,'clan'],['du',DU],[DU,'du']]),tausch=k=>T.get(k)??k;
 // Eine Kennung, ein Paar 'a|b', eine Angabe aus der Kunde ('s:Stamm', 'p:Person,Person')
 const wort=s=>{const t=T.get(s);if(t!==undefined)return t;if(s.length>200)return s;/* der Vorwall 'clan+1' gehoert zu 'clan' */if(s.endsWith('+1'))return tausch(s.slice(0,-2))+'+1';const z=s.indexOf('|');
  if(z>0){const a=s.slice(0,z),b=s.slice(z+1);if(!T.has(a)&&!T.has(b))return s;const x=tausch(a),y=tausch(b);return x<y?x+'|'+y:y+'|'+x}
  if(s[1]===':'&&(s[0]==='s'||s[0]==='p'))return s.slice(0,2)+s.slice(2).split(',').map(tausch).join(',');
  return s};
 // Namen sind Eingaben von Menschen, darin steht keine Kennung
 const tief=(x,k)=>typeof x==='string'?k==='name'?x:wort(x):Array.isArray(x)?x.map(y=>tief(y)):obj(x)?Object.fromEntries(Object.entries(x).map(([a,y])=>[wort(a),tief(y,a)])):x;
 const SO=['v5','sitze',S,'eigen'],kopf=p=>p.length>3&&SO.every((k,i)=>p[i]===k);
 // Wohin ein Pfad auf der anderen Seite gehoert
 const pfad=p=>{const w=p.map(k=>typeof k==='string'?wort(k):k);if(kopf(p))return w.slice(4);return wem(p)==='mein'?[...SO,...w]:w};
 const eins=(p,x,f)=>{if(kopf(p)&&p.length>=4){/* eigener Teil: seinerseits zerlegen, denn auf der anderen Seite liegt er verstreut */const r=p.slice(4);stuecke(r,x,(q,y)=>f(w4(q),tief(y,q.at(-1))))}else f(pfad(p),tief(x,p.at(-1)))};
 const w4=q=>q.map(k=>typeof k==='string'?wort(k):k);
 const stuecke=(p,x,f)=>{if(wem(p)==='beides'&&obj(x)){const K=Object.keys(x);if(K.length)for(const k of K)stuecke([...p,k],x[k],f)}else f(p,x)};
 return{S,wort,tief,pfad,
  // Liste aus mitstand.js: [Pfad,Wert], [Pfad], [Pfad,n,1]
  liste(ops){const o=[];for(const q of ops){if(!Array.isArray(q)||!Array.isArray(q[0]))continue;
    if(q.length===2)zerlege(q[0],q[1],(p,x)=>eins(p,x,(a,b)=>a.length&&o.push([a,b])));
    else{const p=pfad(q[0]);if(p.length)o.push(q.length===1?[p]:[p,q[1],1])}}
   return o},
  // Der ganze Stand
  stand(st){const o={};for(const p of GERUEST)setze(o,p,hol(o,p)||{});zerlege([],st,(p,x)=>eins(p,x,(a,b)=>{if(a.length)setze(o,a,b)}));
   // auch leere Eintraege der Staemme und Sitze bleiben erhalten
   for(const k of['staemme','sitze'])for(const s in st.v5?.[k]||{})(o.v5[k]??={})[wort(s)]??={};return o}}}

// ---------- Beim Gastgeber ----------
// Was der Gast auf dem Sitz S erfaehrt: alles Gemeinsame und sein eigener Teil, nicht der des Gastgebers oder der anderen
export const sichtbar=(p,S)=>{const w=wem(p);return w==='alle'||w==='eigen'&&p[2]===S};
export function auszug(st,S){const o={};for(const p of GERUEST)setze(o,p,hol(o,p)||{});zerlege([],st,(p,x)=>{if(sichtbar(p,S))setze(o,p,x)});return structuredClone(o)}
// dasselbe fuer eine Liste. ohne: auch seinen eigenen Teil nicht, den kennt er selbst am besten
export function auszugListe(ops,S,ohne=false){const o=[],geht=p=>sichtbar(p,S)&&!(ohne&&wem(p)==='eigen');for(const q of ops){if(q.length===2)zerlege(q[0],q[1],(p,x)=>{if(geht(p))o.push([p,x])});else if(geht(q[0])||q.length===1&&wem(q[0])==='beides')o.push(q)}return o}
// Behaelter, die erst durch eine Aenderung entstehen (ein neuer Sitz, die erste Siedlung)
export function bahne(st,ops){for(const q of ops)if(q.length===2)for(let z=st,i=0;i<q[0].length-1&&wem(q[0].slice(0,i+1))==='beides';i++)z=z[q[0][i]]??={}}
// Was ein Gast aendern darf: Gemeinsames und seinen eigenen Teil, aber nichts am Sitz eines anderen
export const erlaubt=(p,S)=>{const w=wem(p);return w==='alle'?p[1]!=='sitze'||p[2]===S:w==='eigen'&&p[2]===S};
