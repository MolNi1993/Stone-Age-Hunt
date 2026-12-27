// Anordnung des Stammbaums: Paare nebeneinander, Kinder darunter, Sippen ohne Verbindung daneben. Reine Rechnung, laeuft in node
import {stammbaum} from './familie.js';

export const MASS={breit:104,hoch:112,paar:12,geschwister:14,reihe:64,rand:26};// Karte, Abstaende, Hoehe zwischen den Reihen

// Umriss eines Teilbaums: je Tiefe [links, rechts], gemessen von seiner Mitte
const schiebe=(U,x)=>U.map(([l,r])=>[l+x,r+x]);
const vereine=(A,B)=>Array.from({length:Math.max(A.length,B.length)},(_,i)=>!A[i]?B[i]:!B[i]?A[i]:[Math.min(A[i][0],B[i][0]),Math.max(A[i][1],B[i][1])]);
// so weit muss B nach rechts, damit es neben A passt
const abstand=(A,B,luecke)=>{let x=-1e9;for(let i=0;i<Math.min(A.length,B.length);i++)x=Math.max(x,A[i][1]-B[i][0]+luecke);return x};
// Teilbaeume nebeneinander, danach um ihre gemeinsame Mitte
function nebeneinander(T,luecke){
 let U=null;
 for(const t of T){t.x=U?abstand(U,t.U,luecke):0;U=U?vereine(U,schiebe(t.U,t.x)):t.U}
 const m=T.length?(T[0].x+T[T.length-1].x)/2:0;
 for(const t of T)t.x-=m;
 return U?schiebe(U,-m):[]}

// Zwei Elternpaare einer Reihe, deren Querlinien uebereinander laegen, saehen aus wie eines, und ihre Kinder wie Geschwister. Jede Querlinie
// bekommt darum ihre eigene Hoehe, spur von 0 (oben) bis 1 (unten), und zwar die mit den wenigsten Kreuzungen
function spuren(L){
 const weite=q=>{const X=[q.x,...q.kinder.map(k=>k.x)];return[Math.min(...X)-8,Math.max(...X)+8]};
 for(const y of new Set(L.map(q=>q.y))){
  const R=L.filter(q=>q.y===y).map(q=>({q,w:weite(q)})).filter(o=>o.w[1]-o.w[0]>17).sort((a,b)=>a.w[1]-a.w[0]-b.w[1]+b.w[0]),in_=(x,w)=>x>w[0]&&x<w[1];
  // Kreuzungen, wenn a ueber b liegt: Kinder von a kreuzen b, die Eltern von b kreuzen a
  const kreuz=(a,b)=>a.q.kinder.filter(k=>in_(k.x,b.w)).length+in_(b.q.x,a.w);
  let n=1;
  for(const o of R){
   const G=R.filter(p=>p.s!=null&&p.w[0]<o.w[1]&&o.w[0]<p.w[1]);
   let best=null;
   for(let s=0;s<=n;s++){if(G.some(p=>p.s===s))continue;const k=G.reduce((m,p)=>m+(p.s<s?kreuz(p,o):kreuz(o,p)),0)+(s===n?.5:0);if(!best||k<best.k)best={s,k}}
   o.s=best.s;n=Math.max(n,o.s+1)}
  for(const o of R)o.q.spur=n>1?o.s/(n-1):.5}
 for(const q of L)q.spur??=.5}

// {breite,hoehe,personen:[{id,x,y,reihe}],paare:[{a,b,x0,x1,y}],linien:[{x,y,eltern:[id],kinder:[{id,x,y}],spur,nah}]}; x und y sind Mitten der Karten
export function ordne(v5,wurzel='du',mass=MASS){
 const{knoten}=stammbaum(v5,wurzel),gen=new Map(knoten.map(k=>[k.id,k.generation])),L=v5.leute,M=mass;
 const eltern=id=>[...new Set([...(L[id].eltern||[]),...(L[id].pflege||[])])].filter(e=>gen.has(e));
 const partner=id=>[...(L[id].fruehere||[]),L[id].partner].filter(p=>p&&gen.has(p));
 const kinder=new Map;
 for(const id of gen.keys())for(const e of eltern(id)){if(!kinder.has(e))kinder.set(e,[]);kinder.get(e).push(id)}
 const da=new Set;
 // eine Person mit ihren Partnern, darunter alle Kinder dieser Reihe
 function einheit(id){
  da.add(id);
  const P=[id];
  for(const p of partner(id))if(!da.has(p)){da.add(p);p===L[id].partner?P.push(p):P.unshift(p)}
  const K=[...new Set(P.flatMap(p=>kinder.get(p)||[]))].filter(k=>!da.has(k)).sort((a,b)=>L[b].alter-L[a].alter);
  // erst alle vormerken: heiraten Geschwister in dieselbe Sippe, bleibt jeder bei seinen Eltern
  const T=[];
  for(const k of K)if(!da.has(k))T.push(einheit(k));
  const unten=nebeneinander(T,M.geschwister),b=P.length*M.breit+(P.length-1)*M.paar;
  return{P,T,U:[[-b/2,b/2],...unten]}}
 // Wurzeln: wer keine Eltern im Bild hat und auch keinen Partner mit Eltern. Die Sippe des Betrachters zuerst
 const oben=id=>!eltern(id).length&&!partner(id).some(p=>eltern(p).length);
 const vorne=id=>{let a=id,n=0;while(eltern(a).length&&n++<40)a=eltern(a)[0];return a},erste=vorne(wurzel);
 const R=[...gen.keys()].filter(oben).sort((a,b)=>(b===erste)-(a===erste)||gen.get(a)-gen.get(b));
 const W=[];
 for(const id of[...R,...gen.keys()])if(!da.has(id))W.push(einheit(id));
 const min=Math.min(...W.map(w=>gen.get(w.P[0])));
 for(const w of W)w.U=[...Array(gen.get(w.P[0])-min).fill([0,0]),...w.U];
 const U=nebeneinander(W,M.geschwister*2.4),links=Math.min(...U.map(u=>u[0])),rechts=Math.max(...U.map(u=>u[1]));
 const ort=new Map,personen=[],paare=[],setze=(w,x,reihe)=>{
  const b=w.P.length*M.breit+(w.P.length-1)*M.paar,y=M.rand+M.hoch/2+reihe*(M.hoch+M.reihe);
  w.P.forEach((id,i)=>{const o={id,x:x-b/2+M.breit/2+i*(M.breit+M.paar),y,reihe};ort.set(id,o);personen.push(o)});
  for(const t of w.T)setze(t,x+t.x,reihe+1)};
 for(const w of W)setze(w,w.x-links+M.rand,gen.get(w.P[0])-min);
 const schon=new Set;
 for(const id of gen.keys())for(const p of partner(id)){
  const k=[id,p].sort().join('|');
  if(schon.has(k))continue;
  schon.add(k);
  const[a,b]=[ort.get(id),ort.get(p)].sort((u,v)=>u.x-v.x);
  paare.push({a:a.id,b:b.id,x0:a.x,x1:b.x,y:a.y,y1:b.y,frueher:L[id].partner!==p&&L[p].partner!==id||!!(L[id].tot||L[p].tot)})}
 // Kinder je Elternpaar zusammenfassen: eine Linie nach unten, dann verteilt
 const G=new Map;
 for(const id of gen.keys()){
  const E=eltern(id);
  if(!E.length)continue;
  const k=[...E].sort().join('|');
  if(!G.has(k))G.set(k,{eltern:E,kinder:[]});
  G.get(k).kinder.push(ort.get(id))}
 const linien=[...G.values()].map(g=>{const E=g.eltern.map(e=>ort.get(e));return{...g,x:E.reduce((n,o)=>n+o.x,0)/E.length,y:Math.max(...E.map(o=>o.y)),kinder:g.kinder.map(({id,x,y})=>({id,x,y}))}});
 spuren(linien);
 // Blutsverwandt mit dem Betrachter: Vorfahren und alle ihre Nachkommen. Die Linien der uebrigen Sippen stehen blasser da
 const B=new Set([wurzel]);
 for(const id of B)for(const e of eltern(id))B.add(e);
 for(const id of B)for(const k of kinder.get(id)||[])B.add(k);
 for(const q of linien)q.nah=q.eltern.some(e=>B.has(e));
 return{breite:rechts-links+2*M.rand,hoehe:2*M.rand+(Math.max(...personen.map(p=>p.reihe))+1)*(M.hoch+M.reihe)-M.reihe,personen,paare,linien}}
