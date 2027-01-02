// Weites Land: Wild in der ganzen Welt. Jede Zelle von 330 m hat aus Ort und Saat ihre feste Herde oder keine.
// Sie erscheint weit vor dem Spieler, verschwindet hinter ihm und merkt sich, wie viele erlegt wurden (st.v5.weit.wild)
import {hz,GEGEND} from './land.js';import {drinnen} from './modus.js';import {Wesen} from './ki.js';import {WERTE} from './arten.js';import {T} from './kern.js';import {herde,tiere} from './menge.js';import {NORDREVIER} from './nordarten.js';
const ZE=330,TAL=800,DA=[215,455],WEG=640,ERHOLT=4;// Meter, Meter, Meter, Spieltage
// Art, Zahl von bis, Streuung, Gewicht
const REVIER={
 wiese:[['pferd',5,9,1.4,3],['rentier',5,9,1.3,3],['hirsch',3,5,1,2],['wisent',4,7,1.3,2],['wolf',2,4,1.3,1]],
 urwald:[['hirsch',2,5,1,5],['baer',1,1,1,1.4],['wolf',3,5,1.3,2],['wisent',3,5,1.2,1]],
 felsenmeer:[['hirsch',2,4,1,3],['loewe',1,2,1,1.4],['wolf',3,5,1.3,2],['rentier',4,6,1.2,2]],
 hochland:[['rentier',6,11,1.4,4],['mammut',3,5,1.5,2],['nashorn',1,2,1.4,1.3],['pferd',4,7,1.4,2]],
 moor:[['hirsch',2,4,1,3],['wisent',3,6,1.3,2],['baer',1,1,1,1],['rentier',4,7,1.3,2]],
 see:[['hirsch',2,5,1,3],['wisent',4,6,1.3,2],['rentier',4,8,1.3,2],['pferd',4,7,1.4,1.5]],
 steppe:[['pferd',6,11,1.5,5],['wisent',5,9,1.4,3],['mammut',3,6,1.6,2.4],['nashorn',1,2,1.4,1.4],['loewe',1,2,1,1.2]],
 schlucht:[['hirsch',2,4,1,3],['loewe',1,1,1,1.3],['wolf',2,4,1.2,2],['baer',1,1,1,1]],
 gebirge:[['rentier',4,8,1.2,4],['wolf',2,4,1.2,2],['hirsch',2,3,1,2]],
 eiskueste:[['rentier',4,9,1.3,4],['wolf',2,4,1.2,1.5],['mammut',2,3,1.4,.6]],
 wueste:[['pferd',3,6,1.5,3],['loewe',1,1,1,1]],
 regenwald:[['tapir',1,2,1,3],['pekari',4,8,1.2,3],['okapi',1,3,1,2],['muntjak',1,2,1,3],['wasserschwein',4,8,1.2,2]]};// Robben und Walrosse: robben.js
// V15: Neue Arten bekommen einen eigenen Anteil der Zellen, die alten bleiben dort, wo sie waren. Anteil, dann wie oben
const NEU={
 wiese:[.36,['wildschwein',2,5,1.2,3],['auerochse',3,5,1.3,2],['wildesel',4,7,1.4,1.4]],
 urwald:[.46,['wildschwein',3,6,1.2,4],['luchs',1,1,1,2.2],['auerochse',2,4,1.3,1.6]],
 felsenmeer:[.44,['steinbock',3,6,1.2,3],['luchs',1,1,1,1.5],['vielfrass',1,1,1,1],['saebel',1,1,1,1.2]],
 hochland:[.44,['saiga',7,12,1.5,2.4],['moschus',4,7,1.2,2],['steinbock',3,5,1.2,1.4],['vielfrass',1,1,1,.8],['saebel',1,1,1,.9]],
 moor:[.34,['wildschwein',2,5,1.2,3],['auerochse',2,4,1.3,2],['vielfrass',1,1,1,.8]],
 see:[.32,['auerochse',3,5,1.3,2],['wildschwein',2,5,1.2,2],['luchs',1,1,1,.8]],
 steppe:[.44,['saiga',8,14,1.6,3.4],['hyaene',3,5,1.3,1.8],['wildesel',4,8,1.4,2],['saebel',1,1,1,1.3]],
 schlucht:[.46,['steinbock',3,6,1.2,3],['hyaene',2,4,1.2,1.4],['luchs',1,1,1,1.2],['saebel',1,1,1,1.3]],
 gebirge:[.52,['steinbock',4,8,1.2,4],['vielfrass',1,1,1,1.2],['luchs',1,1,1,1]],
 eiskueste:[.40,['moschus',4,8,1.2,3],['vielfrass',1,1,1,1]],
 wueste:[.84,['kamel',3,6,1.5,3],['gazelle',5,10,1.5,4],['strauss',3,6,1.4,2.6],['wildesel',3,6,1.4,1.6],['hyaene',2,4,1.2,1.5],['wfuchs',1,3,1,3.4],['saebel',1,1,1,.8]],
 // V22: je Zelle eine Art; die grossen und die Jaeger bleiben selten
 regenwald:[.74,['jaguar',1,1,1,1.5],['tiger',1,1,1,.8],['ozelot',1,1,1,1.4],['waldelefant',2,4,1.5,1.5],['riesenaffe',1,2,1,1],['riesenfaultier',1,1,1,1],['zwergflusspferd',1,2,1,1.3],['gaur',3,6,1.3,1.7],['bongo',2,4,1.1,1.6],['ameisenbaer',1,1,1,1.5],['glyptodon',1,2,1.1,1.1],['nasenbaer',5,9,1.1,1.9],['mandrill',5,9,1.2,1.6],['bruellaffe',3,6,1.1,2],['kasuar',1,2,1,1.5],['waran',1,1,1,1.5]]};
const DICHTE={wiese:.62,urwald:.6,felsenmeer:.45,hochland:.55,moor:.5,see:.5,steppe:.72,schlucht:.4,gebirge:.36,eiskueste:.34,wueste:.42,regenwald:.66};
let C=null,an=false,da=new Map,bau=[],reihe=0;
const w5=()=>C.v5().weit??={},heute=()=>C.S.Uhr.tag;
// was in einer Zelle lebt: {k,x,z,art,n,s} oder null
export function herdeIn(W,i,j){
 const x=(i+.18+.64*hz(i,j,302))*ZE,z=(j+.18+.64*hz(i,j,303))*ZE;if(Math.max(Math.abs(x),Math.abs(z))<TAL)return null;
 const g=GEGEND[W.gegend(x,z).g];if(hz(i,j,301)>DICHTE[g]||W.meer(x,z)>-45)return null;
 /* V23: die dritte Auswahl zuerst, sie nimmt beiden gleich viel */const N=NEU[g],N3=NORDREVIER[g],L=N3&&hz(i,j,307)<N3[0]?N3.slice(1):N&&hz(i,j,306)<N[0]?N.slice(1):REVIER[g];let r=hz(i,j,304)*L.reduce((s,q)=>s+q[4],0),q=L[0];for(const a of L){q=a;if((r-=a[4])<0)break}
 return{k:i+','+j,x,z,art:q[0],n:herde(q[1]+Math.floor(hz(i,j,305)*(q[2]-q[1]+.999)),q[2]),s:q[3]}}
const lebend=h=>h.L.filter(w=>!w.tot&&!w.weg);
function fort(e){const S=C.S;for(const w of lebend(e.h))C.Lb.raus(w);C.Lb.ohne(e.h);da.delete(e.q.k)}
// wie viele heute noch da sind
function rest(q){const m=w5().wild?.[q.k];if(!m)return q.n;if(heute()-m[0]>=ERHOLT){delete w5().wild[q.k];return q.n}return Math.min(q.n,m[1])}
function sichtbar(x,z){const c=C.S.K.C,e=c.matrixWorld.elements,dx=x-c.position.x,dz=z-c.position.z,d=Math.hypot(dx,dz)||1;return(dx*-e[8]+dz*-e[10])/d>.45}
export const wildnis={name:'wildnis',da:()=>da,
 bereit(ctx){C=ctx},
 auf(){an=true;da=new Map;bau=[]},ab(){an=false},leere(){da=new Map;bau=[]},
 // je Bild hoechstens ein Tier aufstellen, sonst stockt es
 bild(){const e=an&&bau[0];if(!e||C.S.gast)return;if(!da.has(e.q.k)||e.noch<=0){bau.shift();return}e.noch--;
  const S=C.S,q=e.q,r=3+q.n*1.7;let x,z,k=0;do{const a=Math.random()*6.283,d=Math.sqrt(Math.random())*r*q.s;x=e.x+Math.sin(a)*d;z=e.z+Math.cos(a)*d;k++}while(k<24&&(S.W.hw(x,z)<.2||S.tiere.some(b=>Math.hypot(b.p.x-x,b.p.z-z)<2.6)));
  S.tiere.push(new Wesen(S,q.art,x,z,undefined,e.h))},
 selten(){const{S,J}=C;if(!an||S.gast)return;/* beim gemeinsamen Spiel reihum um jeden */const W=S.W,P=[J.p,...(S.gaeste||[]).map(g=>g.p)].filter(p=>!drinnen(p));if(!P.length)return;const p=P[reihe=(reihe+1)%P.length];
  for(const e of[...da.values()]){const m=e.h.mitte,L=e.h.L;if(bau.includes(e))continue;
   const tot=L.filter(w=>w.tot).length;if(tot!==e.tot){e.tot=tot;(w5().wild??={})[e.q.k]=[heute(),Math.max(0,e.n-tot-(e.minus||0))]}
   if(e.q.art==='saebel'&&L.some(w=>!w.tot&&(w.d??99)<(w.alarm>.3||/schleichen|ducken|sprung/.test(w.zu)?46:30)))C.tipp('saebel15',C.t('v15.raub.saebel'));
   if(P.every(p=>Math.hypot(m.x-p.x,m.z-p.z)>WEG)&&!L.some(w=>w.verhalten))fort(e)}
  if(da.size&&[...da.values()].reduce((s,e)=>s+lebend(e.h).length+(e.noch||0),0)>=tiere()*Math.min(2,P.length))return;
  const R=Math.ceil(DA[1]/ZE),ci=Math.floor(p.x/ZE),cj=Math.floor(p.z/ZE);let b=null,bd=1e9;
  for(let j=cj-R;j<=cj+R;j++)for(let i=ci-R;i<=ci+R;i++){if(da.has(i+','+j))continue;const q=herdeIn(W,i,j);if(!q)continue;const d=Math.hypot(q.x-p.x,q.z-p.z);if(d>DA[1]||!S.Nach.hol(q.art))continue;
   if(d>DA[1]||d<(p!==J.p||sichtbar(q.x,q.z)?DA[0]:110)||P.some(o=>o!==p&&Math.hypot(q.x-o.x,q.z-o.z)<110)||d>=bd||!rest(q))continue;b=q;bd=d}
  if(!b)return;const[x,z]=S.platz(b.x,b.z,46);if(W.hw(x,z)<.35||W.normale(x,z).y<.86){const m=da;m.set(b.k,{q:b,h:{L:[],mitte:new T.Vector3(b.x,0,b.z)},n:0,tot:0});return}
  const n=rest(b),h=S.herde(b.art,0,x,z,{weit:b.s});const e={q:b,h,n,tot:0,noch:n,x,z};da.set(b.k,e);bau.push(e)},
 tag(n){const w=w5().wild;if(w)for(const k in w)if(n-w[k][0]>=ERHOLT)delete w[k]}};
