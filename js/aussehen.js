// Aussehen der Menschen: Stammesfarben, Bemalung, Haut- und Haartoene, Schmuck, Wuchs der Kinder; dazu die Masse des Wolfswelpen.
// Gebaut wird weiter mit S.mensch(...); kleide(t,bild,S) zieht die Figur danach an.
import {mische} from './welpenform.js';import {T} from './kern.js';
import {ARTEN,hautBild} from './tier.js';
import {schmuecke} from './schmuck.js';import {trachtTeile,GRUND,STOFF} from './tracht.js';

// Hauttoene (linear, Faktor auf die Hautkarte): hell, mittel, dunkel
export const TOENE=[[1.10,1.07,1.05],[.84,.75,.67],[.58,.46,.38]];
const SCHWARZ=[.007,.0065,.0075],OCKER=[.205,.036,.013],WEISS=[.60,.56,.47],CLAN=[.215,.040,.018];
import {RAHM} from './tier.js';
// Haar: [r,g,b] auf die Grundfarbe des Modells; pelz: Besatz an Kragen, Kapuze und Saum; Leder: Faktor; mus: Muster auf der Kleidung (1 Raben, 2 Baeren, 3 Otter)
export const STAMM_BILD={
 clan:{haar:[[1,1,1],[.62,.56,.54],[1.25,.92,.66]],leder:[[1,1,1],[.80,.80,.82],[1.10,.98,.80]],west:[[.30,.235,.19,1],[.46,.43,.40,1],[.29,.235,.20,0],[.42,.33,.22,0],[.36,.335,.30,0]],westK:[[.36,.28,.23,1],[.52,.49,.45,1],[.27,.215,.185,1]],ton:[0,0,1],mus:0,musF:[0,0,0],malF:CLAN,mal:[[3,0],[3,1]],malKind:null,pelz:[1,1,1]},
 raben:{haar:[[.15,.20,.30],[.12,.16,.24],[.22,.25,.32]],leder:[[.24,.24,.28],[.32,.31,.33],[.19,.20,.24]],west:[[.105,.10,.115,0],[.14,.13,.14,0],[.12,.12,.14,1]],westK:[[.13,.13,.15,1],[.20,.20,.22,1]],ton:[1,1,2,0],mus:1,musF:[.016,.015,.018],malF:SCHWARZ,mal:[[0,0],[1,0]],malKind:[2,0],pelz:[.27,.27,.31]},
 baeren:{haar:[[1.15,.62,.38],[.95,.60,.44],[.70,.46,.36]],leder:[[.84,.50,.38],[.70,.44,.35],[.95,.58,.42]],west:[[.36,.18,.115,0],[.28,.15,.105,0],[.25,.16,.12,1]],westK:[[.30,.18,.13,1],[.40,.22,.15,1]],ton:[0,1,1],mus:2,musF:[.200,.050,.021],malF:OCKER,mal:[[0,1],[1,1]],malKind:[2,1],pelz:[.46,.32,.22]},
 otter:{haar:[[1.55,1.22,.86],[1.20,.98,.74],[.80,.68,.58]],leder:[[1.9,2.05,2.2],[1.6,1.75,1.9],[2.1,2.2,2.25]],west:[[1.25,1.22,1.12,0],[1.05,1.06,1.02,0],[.26,.19,.15,1]],westK:[[.26,.19,.15,1],[.34,.27,.22,1]],ton:[0,0,1,2],mus:3,musF:[.62,.58,.50],malF:WEISS,mal:[[0,2],[1,2]],malKind:[2,2],pelz:[1.06,1.02,.95]},
 // Weites Land (V10): je Stamm eigene Farben aus Fell, Stein, Schilf und Erde
 luchse:{haar:[[.95,.72,.46],[.72,.55,.40],[1.10,.86,.58]],leder:[[.92,.80,.55],[.78,.68,.48],[1.05,.90,.62]],west:[[.44,.36,.20,0],[.36,.29,.17,0],[.30,.25,.16,1]],westK:[[.42,.34,.20,1],[.34,.28,.18,1]],ton:[0,1,1],mus:1,musF:[.045,.035,.020],malF:SCHWARZ,mal:[[1,0],[0,2]],malKind:[2,0],pelz:[.88,.72,.46]},
 fuechse:{haar:[[1.25,.58,.30],[1.05,.50,.28],[.80,.46,.30]],leder:[[1.25,.66,.38],[1.05,.55,.34],[1.35,.76,.46]],west:[[.58,.24,.09,0],[.46,.19,.08,0],[.30,.16,.10,1]],westK:[[.50,.22,.10,1],[.40,.20,.11,1]],ton:[0,0,1,2],mus:3,musF:[.60,.55,.46],malF:WEISS,mal:[[0,2],[1,0]],malKind:[2,2],pelz:[1.10,.52,.26]},
 adler:{haar:[[.40,.36,.34],[.55,.50,.46],[.28,.26,.26]],leder:[[.98,.96,.95],[.82,.81,.82],[1.12,1.08,1.04]],west:[[.62,.60,.57,0],[.50,.49,.48,0],[.24,.23,.24,1]],westK:[[.50,.49,.48,1],[.38,.37,.37,1]],ton:[1,1,2,0],mus:1,musF:[.075,.060,.048],malF:WEISS,mal:[[1,2],[0,0]],malKind:[2,2],pelz:[.94,.93,.92]},
 kraniche:{haar:[[1.30,1.20,1.05],[1.00,.92,.80],[.66,.60,.54]],leder:[[1.35,1.42,1.45],[1.15,1.22,1.26],[1.5,1.52,1.48]],west:[[.66,.70,.70,0],[.52,.57,.58,0],[.34,.37,.34,1]],westK:[[.50,.54,.52,1],[.42,.46,.44,1]],ton:[0,0,1],mus:3,musF:[.17,.035,.022],malF:OCKER,mal:[[0,2],[0,1]],malKind:[2,1],pelz:[1.05,1.08,1.08]},
 biber:{haar:[[.72,.50,.34],[.58,.42,.30],[.90,.64,.42]],leder:[[.66,.48,.34],[.56,.42,.31],[.76,.56,.40]],west:[[.24,.155,.095,0],[.20,.13,.085,0],[.30,.21,.14,1]],westK:[[.28,.19,.13,1],[.22,.15,.10,1]],ton:[0,1,1],mus:2,musF:[.44,.33,.19],malF:OCKER,mal:[[0,1],[1,2]],malKind:[2,1],pelz:[.50,.34,.22]},
 wisente:{haar:[[.42,.30,.24],[.32,.24,.20],[.56,.38,.28]],leder:[[.52,.38,.30],[.44,.33,.27],[.62,.44,.34]],west:[[.17,.115,.085,0],[.14,.10,.075,0],[.21,.14,.10,1]],westK:[[.22,.15,.11,1],[.18,.125,.095,1]],ton:[1,1,2],mus:2,musF:[.52,.17,.05],malF:OCKER,mal:[[1,1],[0,1]],malKind:[2,1],pelz:[.34,.25,.20]},
 woelfe:{haar:[[.60,.60,.62],[.44,.44,.46],[.26,.26,.28]],leder:[[.58,.59,.61],[.48,.49,.51],[.68,.68,.68]],west:[[.29,.30,.31,0],[.23,.235,.245,0],[.18,.18,.19,1]],westK:[[.27,.275,.28,1],[.21,.215,.22,1]],ton:[0,1,2],mus:1,musF:[.52,.50,.46],malF:SCHWARZ,mal:[[1,0],[1,1]],malKind:[2,0],pelz:[.58,.59,.61]},
 steinboecke:{haar:[[.86,.74,.60],[.64,.55,.46],[1.05,.90,.72]],leder:[[1.15,1.02,.84],[.98,.88,.74],[1.28,1.14,.94]],west:[[.52,.45,.35,0],[.43,.38,.30,0],[.34,.30,.25,1]],westK:[[.42,.37,.30,1],[.35,.31,.25,1]],ton:[1,0,1],mus:2,musF:[.10,.080,.062],malF:WEISS,mal:[[0,2],[1,1]],malKind:[2,2],pelz:[.92,.82,.66]},
 // Fahrende Haendler (V9): ohne Stammesfarben, jeder mit eigener Tracht (tracht in haendler.js)
 fahrende:{haar:[[1,1,1]],leder:[[1.2,1.1,.95]],west:[[.40,.34,.26,0]],westK:[[.40,.34,.26,0]],ton:[0,1],mus:0,musF:[0,0,0],malF:CLAN,mal:[null],malKind:null,pelz:[1,1,1]}};
// held und heldin (V8) sind die Koerper der eigenen Figur: Mann ohne Kapuze, Frau mit Kapuze
const HAUT={held:['mann1','mann2','mann3'],heldin:['frau1','frau2','frau3'],jaeger:['mann1','mann2'],jaegerin:['frau1','frau2'],alter:['alter'],aelteste:['alte1'],kind:['kind']};
const SCHMUCK_STAMM={
 raben:{jaeger:['haengefeder'],jaegerin:['rabenfedern'],alter:[['rabenfedern',{n:2,gross:.9}]],aelteste:['rabenfedern','knochen'],kind:[['rabenfedern',{n:1,gross:.72}]]},
 baeren:{jaeger:['krallen'],jaegerin:['krallen'],alter:['krallen'],aelteste:[['krallen',{n:9}]],kind:['krallenspange']},
 otter:{jaeger:['muscheln'],jaegerin:['muscheln','muschelspange'],alter:['muscheln'],aelteste:[['muscheln',{n:11}],'muschelspange'],kind:['muschelspange']},
 luchse:{jaeger:['haengefeder'],jaegerin:['krallen'],alter:['krallen'],aelteste:[['krallen',{n:7}],'knochen'],kind:['krallenspange']},
 fuechse:{jaeger:['krallen'],jaegerin:['haengefeder'],alter:['knochen'],aelteste:['knochen','haengefeder'],kind:['krallenspange']},
 adler:{jaeger:[['rabenfedern',{n:2,gross:1.1}]],jaegerin:['haengefeder','knochen'],alter:[['rabenfedern',{n:3}]],aelteste:['rabenfedern','knochen'],kind:[['rabenfedern',{n:1,gross:.72}]]},
 kraniche:{jaeger:['haengefeder'],jaegerin:['kranz'],alter:['muscheln'],aelteste:['kranz','muscheln'],kind:['muschelspange']},
 biber:{jaeger:['muscheln'],jaegerin:['muscheln'],alter:['krallen'],aelteste:[['muscheln',{n:9}]],kind:['muschelspange']},
 wisente:{jaeger:['knochen'],jaegerin:['knochen'],alter:['knochen'],aelteste:['knochen','krallenspange'],kind:['krallenspange']},
 woelfe:{jaeger:[['krallen',{n:7}]],jaegerin:['krallen','haengefeder'],alter:['krallen'],aelteste:[['krallen',{n:9}],'haengefeder'],kind:['krallenspange']},
 steinboecke:{jaeger:['knochen'],jaegerin:['knochen','haengefeder'],alter:['knochen'],aelteste:['knochen'],kind:['krallenspange']},
 fahrende:{jaeger:[],jaegerin:[],alter:[],aelteste:[],kind:[]}};
// Haar vom Pelzbesatz trennen: bei den Alten nach Hoehe (m), sonst nach Helligkeit des Grundtons (negativ)
const HAARGRENZE=m=>m==='alter'||m==='aelteste'?1.47:-.3,DUNKEL=[.20,.22,.30],GRAU=[.80,.78,.76];
// feste Bilder der sechs aus V4: unveraendert
const FEST=new Set(['oruna','suni','tork','dako','neva','lumi']);

const zahl=(id,n)=>{let h=2166136261^n*374761393;for(const c of String(id))h=Math.imul(h^c.charCodeAt(0),16777619);h=Math.imul(h^h>>>15,2246822519);h^=h>>>13;return(h>>>0)/4294967296};
const wahl=(L,z)=>L[Math.min(L.length-1,z*L.length|0)];

// ---------- Wuchs ----------
// Winter -> [Winter, Gesamtgroesse, Kopf, Beine und Arme, Breite]. Das Kindermodell hat von sich aus die Masse von etwa neun Wintern.
const WUCHS=[[2,.500,1.32,.86,1.13],[3,.545,1.26,.88,1.10],[6,.660,1.12,.94,1.04],[9,.765,1.0,1,1],[12,.822,.94,1.02,.98]];
export function wuchs(alter,w='f'){
 if(alter<12){
  const a=Math.max(2,alter);
  let i=0;
  while(i<WUCHS.length-2&&a>WUCHS[i+1][0])i++;
  const p=WUCHS[i],q=WUCHS[i+1],f=(a-p[0])/(q[0]-p[0]),m=k=>p[k]+(q[k]-p[k])*f;
  return{modell:'kind',gr:m(1),kopf:m(2),bein:m(3),breit:m(4)}}
 if(alter<18){
  const f=(alter-12)/6,m=(a,b)=>a+(b-a)*f;
  return w==='m'?{modell:'jaeger',gr:m(.845,.98),kopf:m(1.075,1),bein:m(.985,1),breit:m(.90,.97)}
   :{modell:'jaegerin',gr:m(.865,.96),kopf:m(1.075,1),bein:m(.985,1),breit:m(.93,1)}}
 return null}
// k: Kopf, b: Laenge von Beinen und Armen; wirkt auf eine einzelne Figur und bleibt bestehen (animiere setzt nur Drehungen)
export function streckung(t,k=1,b=1){
 t.B.kopf.scale.setScalar(k);
 for(const s of['L','R']){t.B['hA'+s].scale.set(1,b,1);t.B['vA'+s].scale.set(1,1-(1-b)*.8,1)}
 t._hueft??=t.k0.becken.a.y;
 t.k0.becken.a.y=t._hueft-(1-b)*(t.k0.hAL.a.y-.02)}

// ---------- Bild einer Person ----------
// d: Datensatz aus personen.js (haar, haut und leder darin gelten nur fuer die sechs aus V4, alle anderen leitet id ab); o.rang 0-6 zeigt die Rangkette, o.kampf malt Erwachsene immer an, o.kranz/o.kette tragen Geschenke
export function bildVon(d,o={}){
 const B=STAMM_BILD[d.stamm]||STAMM_BILD.clan,z=n=>zahl(d.id,n),kind=d.alter<18,W=wuchs(d.alter,d.w);
 const modell=W?.modell||(d.modell&&d.modell!=='kind'?d.modell:d.w==='m'?'jaeger':'jaegerin'),alt=d.alter>=55;
 const b={modell,gr:W?W.gr*(d.grE||1):d.gr||1,kopf:W?.kopf||1,bein:W?.bein||1,breit:W?.breit||1,haut:null,ton:null,haar:d.haar||null,leder:d.leder||null,weste:null,pelz:null,mus:0,musF:B.musF,mal:null,malF:B.malF,kraft:1,bart:true,kette:true,schmuck:[]};
 if(!FEST.has(d.id)){
  b.haut=kind?(modell==='kind'?'kind':'jugend'):wahl(HAUT[modell],z(1));
  const ton=wahl(B.ton,z(2));
  b.ton=TOENE[ton].map((c,i)=>c*(.95+.10*z(3))*(i?1:1.01));
  const h=ton===2?DUNKEL:wahl(B.haar,z(4));
  b.haar=[...(alt?h.map((c,i)=>c*.35+GRAU[i]*.65):h),HAARGRENZE(modell)];
  b.leder=wahl(B.leder,z(5)).map(c=>c*(.95+.10*z(6)));
  b.weste=wahl(kind?B.westK:B.west,z(10));
  b.mus=B.mus;b.pelz=B.pelz;
  if(kind){if(B.malKind&&d.alter>=3)b.mal=B.malKind}
  else if(d.stamm!=='clan'||o.kampf)b.mal=wahl(B.mal,z(7));
  b.kraft=o.kampf?1:.82+.16*z(8);
  b.bart=!kind&&!(modell==='jaeger'&&z(9)<.25);
  if(d.stamm!=='clan'){b.kette=false;b.schmuck=[...SCHMUCK_STAMM[d.stamm][modell]];if(kind&&d.alter<4)b.schmuck=[]}}
 // Wer fuehrt und wer heilt, traegt bei fremden Staemmen die passende Tracht in den Farben des Stammes (V13); nur Kopf und Brust
 if(o.wuerde&&!kind&&b.weste){const f=(k,c)=>c.slice(0,3).map((x,i)=>x*GRUND[k][i]);b.tracht=o.wuerde;b.knapp=true;b.kette=false;b.schmuck=[];b.trachtTon={weste:f('weste',b.weste),leder:f('leder',b.leder),pelz:f('pelz',b.pelz),musterfarbe:b.musF}}
 if(d.tracht){const{ton,...t}=d.tracht;Object.assign(b,t);if(ton!=null)b.ton=TOENE[ton]}
 if(o.rang!=null){b.kette=false;b.schmuck=b.schmuck.filter(s=>!['krallen','muscheln','knochen'].includes([].concat(s)[0]));b.schmuck.push(['rang',{n:o.rang}]);if(o.rang>=6)b.mal=[3,2]}
 if(o.kette){b.kette=false;b.schmuck=b.schmuck.filter(s=>!['krallen','muscheln','knochen','rang'].includes([].concat(s)[0]));b.schmuck.push('knochen')}
 if(o.kranz){b.schmuck=b.schmuck.filter(s=>[].concat(s)[0]!=='rabenfedern');b.schmuck.push('kranz')}
 return b}

// ---------- Anziehen ----------
// Bart und die mitgebaute Zahnkette lassen sich weglassen: gleiche Punkte, kuerzere Dreiecksliste (je Modell einmal gerechnet)
const kurz=new Map;
function ohne(g,s,was){
 let q=kurz.get(g);if(!q)kurz.set(g,q={});
 if(q[was])return q[was];
 const p=g.attributes.position.array,I=g.index.array,n=g.attributes.position.count,neu=[],x=i=>p[i*4]*s,y=i=>p[i*4+1]*s,z=i=>p[i*4+2]*s;
 if(was==='bart'){for(let i=0;i<I.length;i+=3){const a=I[i];if(!(y(a)<1.612&&z(a)>.035&&Math.abs(x(a))<.085))neu.push(a,I[i+1],I[i+2])}}
 else{
  // zusammenhaengende Stuecke finden: Zaehne, Perlen und Schnur liegen ganz im Halsausschnitt
  const v=Int32Array.from({length:n},(_,i)=>i),f=i=>{while(v[i]!==i)i=v[i]=v[v[i]];return i},ort=new Map;
  for(let i=0;i<n;i++){const k=p[i*4]+','+p[i*4+1]+','+p[i*4+2];if(ort.has(k))v[f(i)]=f(ort.get(k));else ort.set(k,i)}
  for(let i=0;i<I.length;i+=3){v[f(I[i])]=f(I[i+1]);v[f(I[i+1])]=f(I[i+2])}
  const K=new Map;for(let i=0;i<n;i++){const r=f(i);let k=K.get(r);if(!k)K.set(r,k=[9,-9,9,-9,9]);k[0]=Math.min(k[0],x(i));k[1]=Math.max(k[1],x(i));k[2]=Math.min(k[2],y(i));k[3]=Math.max(k[3],y(i));k[4]=Math.min(k[4],z(i))}
  for(let i=0;i<I.length;i+=3){const k=K.get(f(I[i]));if(!(k[0]>-.095&&k[1]<.095&&k[2]>1.305&&k[3]<1.49&&k[4]>.05))neu.push(I[i],I[i+1],I[i+2])}}
 const h=new T.BufferGeometry;for(const k in g.attributes)h.setAttribute(k,g.attributes[k]);
 h.setIndex(new T.BufferAttribute(n<65536?Uint16Array.from(neu):Uint32Array.from(neu),1));h.boundingSphere=g.boundingSphere;
 return q[was]=h}
const setze=(u,k,w)=>{if(u[k])u[k]={value:w}},KEINE=[-1,-1,-1];
export const mal=i=>hautBild(`mal${i}.webp`,1);
// laedt vorab, was die genannten Bilder brauchen (sonst kommt die Haut einen Augenblick spaeter nach)
export const ladeBilder=L=>Promise.all([...new Set(L.flatMap(b=>[b.haut&&`haut_${b.haut}.webp`,b.mal&&`mal${b.mal[0]}.webp`,b.narbe?.some(x=>x>0)&&'narben.webp']).filter(Boolean))].map(n=>hautBild(n,1)));
// Rechnet und laedt alles vor, was die Figuren dieser Leute brauchen: Der erste Koerper je Modell kostet sonst rund eine Zehntelsekunde mitten im Spiel
const bereit=new Set;
export function bereiteVor(S,leute){
 const o=d=>({wuerde:S.Ko?.wuerde?.(d)||0}),B=leute.map(d=>bildVon(d,o(d)));
 leute.forEach((d,i)=>{
  const k=B[i].modell+!B[i].bart+!B[i].kette+(B[i].tracht?d.stamm+B[i].tracht:'');
  if(bereit.has(k))return;
  bereit.add(k);
  const t=figur(S,d,0,0,0,null,o(d));
  S.leute.splice(S.leute.indexOf(t),1);t.weg()});
 return ladeBilder(B).then(L=>L.forEach(x=>S.K.R.initTexture(x)))}
const FRAU=m=>m==='jaegerin'||m==='heldin';
const masse=t=>{const b=t.bild;t.g.scale.set(b.gr*b.breit,b.gr,b.gr*b.breit);streckung(t,b.kopf,b.bein)};
export function kleide(t,b,S){
 const A=ARTEN[b.modell],s=A.s/32767;
 t.bild=b;masse(t);
 const alle=t.lod.flat(),jede=f=>{for(const m of alle)f(m.material.uniforms,m)};
 jede((u,m)=>{
  if(b.ton)setze(u,'uTonS',new T.Color(...b.ton));
  if(b.haar)setze(u,'uTonH',new T.Vector4(...b.haar));
  if(b.leder)setze(u,'uTonL',new T.Color(...b.leder));
  if(b.weste)setze(u,'uWest',new T.Vector4(...b.weste));
  setze(u,'uMus',b.mus);setze(u,'uMusF',new T.Color(...b.musF));
  setze(u,'uMalK',new T.Vector3(...[0,1,2].map(i=>b.mal&&b.mal[1]===i?b.kraft:0)));setze(u,'uMalF',new T.Color(...b.malF));
  const n=m.material.name;
  // Trachten (V13): Fell, Stoff und Flecken im Shader; die Haut selbst bleibt, wie sie ist
  if(n!=='mensch')setze(u,'uTracht',STOFF[b.tracht||0]||0);setze(u,'uHose',new T.Color(...b.hose||KEINE));setze(u,'uSchuh',new T.Color(...b.schuh||KEINE));
  if(b.pelz&&(n==='haar'||n==='schale'||n==='haut'))setze(u,'uTonP',new T.Color(...b.pelz));
  if(b.modell==='aelteste'&&b.pelz?.[0]>.9)setze(u,'uTonP',new T.Color(...RAHM));
  // nur die eigene Figur (gestalt.js): Statur, Augenfarbe, Haar- und Bartlaenge, Narben
  if(b.dick&&n!=='mensch')setze(u,'uDick',new T.Vector2(...b.dick));
  if(b.auge&&n==='hart')setze(u,'uAuge',new T.Vector4(...b.auge));
  if(b.schnitt&&n==='haar')setze(u,'uSchnitt',new T.Vector2(...b.schnitt));
  if(b.narbe&&n==='mensch')setze(u,'uNarb',new T.Vector3(...b.narbe));
  if(!b.bart&&n==='haar'&&!FRAU(b.modell))m.geometry=ohne(m.geometry,s,'bart');
  if(!b.kette&&n==='hart')m.geometry=ohne(m.geometry,s,'kette')});
 if(b.haut)hautBild(`haut_${b.haut}.webp`,1).then(x=>jede((u,m)=>{if(m.material.name==='mensch'||u.uLid)u.tHaut={value:x}}));
 if(b.mal)mal(b.mal[0]).then(x=>jede((u,m)=>{if(m.material.name==='mensch'||u.uLid)u.tMal={value:x}}));
 if(b.narbe?.some(x=>x>0))hautBild('narben.webp',1).then(x=>jede((u,m)=>{if(m.material.name==='mensch')u.tNarb={value:x}}));
 schmuecke(t,b.modell,S.mat,b.schmuck);
 if(b.dick)for(const m of t.schmuck)if(m.parent===t.B.brust)m.position.z+=b.dick[0];
 if(b.tracht||t.trachtT){trachtTeile(t,b,S.mat,b.knapp);if(b.dick)for(const m of t.trachtT){const k=/^[vh]B|^vA/.test(m.userData.ort)?.055:.14;m.scale.set(1+b.dick[0]/k,1,1+b.dick[0]/k)}}
 if(!t._setzeLod){t._setzeLod=t.setzeLod;t.setzeLod=l=>{t._setzeLod(l);for(const m of t.schmuck||[])m.visible=t.l<3}}
 return t}
// Kurzweg: Figur einer Person bauen und anziehen
export function figur(S,d,x,z,yaw=0,waffe=null,o={}){const b=bildVon(d,o),t=S.mensch(x,z,yaw,waffe,b.modell,{gr:b.gr});kleide(t,b,S);t.person=d;return clanKleid(t,d)}
// ---------- Clanfarben (V13) ----------
// Auf Wunsch traegt der ganze Clan die Farben des Spielers. Umgefaerbt wird nur, die alten Werte liegen daneben und kommen beim Abschalten zurueck
let farben=null;const KLEIDWERTE=['uTonL','uWest','uTonP','uHose','uSchuh','uMus','uMusF'];
export function clanKleid(t,d){
 if(d.stamm!=='clan'||d.id==='du')return t;t.clanD=d;if(!farben&&!t.umgefaerbt)return t;
 // jeder ein wenig heller oder dunkler, sonst sieht es nach Uniform aus
 const f=farben,z=n=>.86+.28*zahl(d.id,n),ton=(c,n)=>new T.Color(...c.map(x=>x*z(n)));
 for(const m of t.lod.flat()){const u=m.material.uniforms,alt=m.userData.kleidAlt??=Object.fromEntries(KLEIDWERTE.filter(k=>u[k]).map(k=>[k,u[k]]));
  for(const k in alt)u[k]=alt[k];if(!f||m.material.name==='mensch')continue;
  if(alt.uTonL)u.uTonL={value:ton(f.leder,31)};if(alt.uWest&&alt.uWest.value.w>-.5)u.uWest={value:new T.Vector4(...f.weste.map(x=>x*z(32)),alt.uWest.value.w)};
  if(alt.uTonP&&m.material.name!=='hart')u.uTonP={value:ton(f.pelz,33)};for(const[k,n]of[['uHose','hose'],['uSchuh','schuh']])if(alt[k])u[k]={value:f[n]?ton(f[n],34):new T.Color(-1,-1,-1)};
  if(alt.uMus){u.uMus={value:f.mus};u.uMusF={value:new T.Color(...f.musF)}}}
 t.umgefaerbt=!!f;t.scharW=null;return t}
export function clanFarben(S,f){farben=f;for(const t of S.leute)if(t.clanD)clanKleid(t,t.clanD)}
// Wachsen: neue Masse fuer den vorhandenen Koerper, liefert die Groesse. Aendert sich bildArt(d), braucht die Person einen neuen Koerper
export function wachse(t,d){const{gr,kopf,bein,breit}=bildVon(d);Object.assign(t.bild,{gr,kopf,bein,breit});masse(t);return gr}
export const bildArt=d=>(wuchs(d.alter,d.w)?.modell||d.modell)+(d.alter<18?'jung':d.alter<55?'':'alt')+d.stamm;
// ---------- Wolfswelpe ----------
// Der Welpe hat eine eigene Gestalt (welpenform.js), die bis w = GEMISCHT in die des Wolfs uebergeht. Was diese Tafel dazu gibt, sind
// Groesse und die Schlaksigkeit des Halbstarken: gr Massstab, breit/lang Rumpf dazu, kopf (x,y,z), hals, ohr, pfote, schw(anz), bein (Beinlaenge),
// fell (Laenge), ton (Faktor auf die Fellfarbe)
const GEMISCHT=.66;
export const WELPE=[
 {w:0,name:'welpe',gr:.46,breit:1,lang:1,kopf:[1,1,1],hals:1,ohr:1,pfote:1,schw:1,bein:1,fell:1,ton:[1,1,1]},
 {w:.5,name:'jung',gr:.68,breit:1.04,lang:.95,kopf:[1.16,1.18,1.04],hals:.92,ohr:1.17,pfote:1.20,schw:.84,bein:1.0,fell:.88,ton:[.76,.71,.65]},
 {w:1,name:'gross',gr:.96,breit:1,lang:1,kopf:[1.02,1.02,1.0],hals:1,ohr:1,pfote:1.02,schw:1,bein:1,fell:1,ton:[1.04,.98,.90]}];
// w 0..1 oder Stufenname; darf waehrend des Wachsens immer wieder gerufen werden. sacht: siehe mische()
export function welpe(t,w=0,sacht=0){
 if(typeof w==='string')w=WELPE.find(q=>q.name===w).w;
 w=Math.min(1,Math.max(0,w));
 mische(t,w<GEMISCHT?Math.pow(1-w/GEMISCHT,1.25):0,sacht);
 const i=w<.5?0:1,a=WELPE[i],b=WELPE[i+1],k=(w-a.w)*2,m=n=>a[n]+(b[n]-a[n])*k,m3=n=>a[n].map((x,j)=>x+(b[n][j]-x)*k),B=t.B;
 const alt=t.wuchs0??={l:t.b.map(q=>[...q.l]),y:t.b.map(q=>q.J[3].y),becken:t.k0.becken.a.y,huefte:t.b.reduce((s,q)=>s+q.J[0].y,0)/4,fell:t.A.fl};
 const gr=m('gr'),hals=m('hals');t.g.scale.set(gr*m('breit'),gr,gr*m('lang'));
 B.hals1.scale.setScalar(hals);B.kopf.scale.set(...m3('kopf').map(x=>x/hals));B.ohrL.scale.setScalar(m('ohr'));B.ohrR.scale.setScalar(m('ohr'));B.schw1.scale.setScalar(m('schw'));
 // Beine im Ganzen verkuerzen: Knochen, Laengen fuer die Beinrechnung und Hoehe des Beckens gehoeren zusammen
 const s=m('bein');t.b.forEach((q,j)=>{B[q.n[0]].scale.setScalar(s);B[q.n[3]].scale.setScalar(m('pfote')/s);q.l=alt.l[j].map(x=>x*s);q.J[3].y=alt.y[j]*m('pfote')});
 t.k0.becken.a.y=alt.becken-alt.huefte*(1-s);
 const ton=new T.Color(...m3('ton'));
 for(const M of t.lod.flat()){const u=M.material.uniforms;if(u.uTonP)u.uTonP={value:ton};if(u.uLen)u.uLen={value:alt.fell*m('fell')};if(u.uMatt)u.uMatt={value:1-w}/* die kleine Nase am grossen Kopf spiegelte wie Glas */}
 return t}
