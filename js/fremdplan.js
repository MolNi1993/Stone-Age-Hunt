// Tageslauf in den Lagern der fremden Staemme: wer ist um diese Zeit wo und tut was. Reine Rechnung ohne three.js, laeuft auch in node.
// Haengt nur an Uhr, Wetter und den Leuten daheim, nicht daran, wer gerade wo steht: sonst liefe man hin und her
import {rolle,stufe,istErwachsen} from './personen.js';import {artVon} from './stammtafel.js';

// Arbeiten je Stamm: [Ort, Tat, Rollen, die sie gern tun]. sitz und zelt meinen den eigenen Platz, rund wechselt zwischen vier Stellen am Rand
const ARBEIT={
 raben:[
  ['sitz','schnitz','jagd kampf'],['werk','glaett','kampf jagd'],['rund','streife','kampf jagd'],
  ['holz','holz','sammeln kampf jagd'],['trocken','haeng','heilkunde sammeln'],['herd','spiess','heilkunde sammeln'],
  ['zelt','naeh','aelteste heilkunde sammeln'],['zelt','reib','heilkunde'],['sitz','schnitz','jagd kampf sammeln']],
 baeren:[
  ['fell','schab','feuer sammeln'],['herd','spiess','feuer'],['sitz','schlag','kampf jagd'],
  ['holz','holz','kampf sammeln jagd'],['werk','glaett','kampf jagd'],['trocken','haeng','feuer sammeln'],
  ['rund','streife','kampf jagd'],['zelt','naeh','aelteste feuer sammeln'],['sitz','schnitz','jagd kampf']],
 otter:[
  ['ufer','fisch','jagd kampf sammeln'],['trocken','haeng','sammeln heilkunde'],['zelt','ausnehmen','sammeln heilkunde jagd'],
  ['holz','holz','kampf sammeln jagd'],['herd','spiess','heilkunde'],['werk','haeng','sammeln jagd'],
  ['sitz','schnitz','jagd kampf'],['zelt','reib','heilkunde'],['rund','streife','kampf jagd']]};
// Wachen bei Tag: Orte in der Reihenfolge, in der sie besetzt werden; nachts wacht eine Person am ersten
// Leute des Clans in einer Siedlung
ARBEIT.clan=[...ARBEIT.raben.map(a=>a[0]==='zelt'&&a[1]==='naeh'?['zelt','naeh','sammeln kampf']:a)];
const WACHEN={raben:['warte','wache0'],baeren:['wache0','wache1'],otter:['wache0']};
// Wecken und Schlafen: Stunde ohne die Eigenart der Person
const AUF=5.6,AB=21.3,KIND_AUF=7.0,KIND_AB=20.2;
const zahl=id=>{let n=7;for(const c of String(id))n=(n*31+c.charCodeAt(0))%9973;return n};

// Wer in welchem Zelt schlaeft: der Anfuehrer im grossen, Familien zusammen, alle anderen gleichmaessig verteilt. Liefert {id: Nummer}
export function zeltPlan(leute,zelte,anfuehrer){
 const Z={},L=[...leute].sort((a,b)=>(b.id===anfuehrer)-(a.id===anfuehrer)||b.alter-a.alter||(a.id<b.id?-1:1)),wer=i=>Object.values(Z).filter(x=>x===i).length;
 for(const d of L){
  const nah=[d.partner,...d.eltern||[],...d.pflege||[]].map(id=>Z[id]).find(x=>x!==undefined);
  let b=0;
  for(let i=1;i<zelte;i++)if(wer(i)<wer(b))b=i;
  Z[d.id]=d.id===anfuehrer?0:nah??b}
 return Z}
// Sitz am Feuer: die Aelteren auf den Baumstaemmen, die uebrigen auf Fellen, wer keinen findet, am eigenen Zelt
export function sitzPlan(leute){
 const S={};
 [...leute].sort((a,b)=>b.alter-a.alter||(a.id<b.id?-1:1)).forEach((d,i)=>{S[d.id]=i<10?'sitz'+i:null});
 return S}

// o: {id Stamm, orte, leute, anfuehrer, tag, stunde, regen, kalt, rueckzug: 0 niemand, 1 Kinder und Alte, 2 alle ausser den Wachen, 3 alle bleiben im Zelt}
// Liefert Map id -> {ort,tat}
export function tagesplan({id,stil=null,orte,leute,anfuehrer,zelte,tag=1,stunde:h,regen=false,kalt=false,rueckzug=0}){
 const posten=stil?['wache0']:WACHEN[artVon(id)];
 const M=new Map,weg=new Set,Z=zeltPlan(leute,zelte,anfuehrer),S=sitzPlan(leute),lauf=tag*24+h;
 const gib=(d,ort,tat)=>{M.set(d.id,{ort,tat});if(tat!=='schlaf')weg.add(ort)},frei=ort=>!!ort&&!weg.has(ort)&&(ort in orte||ort.startsWith('sitz'));
 const zelt=d=>'zelt'+Z[d.id],vor=d=>zelt(d)+'vor',eigen=d=>zahl(d.id)%7*.1;
 const schlaf=d=>gib(d,zelt(d),'schlaf');
 // auf dem Baumstamm sitzt man, auf dem Fell kniet man
 const am=(d,tat)=>{
  const s=S[d.id];
  if(!s||weg.has(s))return frei(vor(d))?gib(d,vor(d),'boden'):schlaf(d);
  gib(d,s,+s.slice(4)<6?tat:tat==='ess'?'bodenEss':'boden')};
 const nach=[...leute].sort((a,b)=>a.id<b.id?-1:1),gross=nach.filter(istErwachsen);
 // ---- Wachen ----
 const nacht=h<AUF-.4||h>=AB+.4,fit=gross.filter(d=>stufe(d)!=='alt'&&(d.id!==anfuehrer||gross.length<3)&&d.leben>=40&&!d.krank);
 const W=fit.sort((a,b)=>(/kampf|jagd/.test(b.amt)-/kampf|jagd/.test(a.amt))||(a.id<b.id?-1:1)),n=rueckzug>2?0:Math.min(W.length>3&&!nacht?2:1,W.length,posten.length);
 for(let i=0;i<n;i++){
  // alle vier Stunden loest die naechste Person ab
  const d=W[(Math.floor(lauf/4)+i*Math.ceil(W.length/2))%W.length];
  if(!M.has(d.id))gib(d,posten[i],'wache')}
 // ---- Kinder ----
 for(const d of nach.filter(d=>!istErwachsen(d))){
  const i=nach.indexOf(d),e=eigen(d),jung=stufe(d)==='jugend';
  if(rueckzug||h<KIND_AUF+e-jung*.8||h>=KIND_AB+e+jung*.8||(regen||kalt)&&(h<11.8||h>13)&&h<17.8){schlaf(d);continue}
  if(h<7.9||h>=12&&h<12.9||h>=17.9){am(d,h<12.9||h<19.2?'ess':'sitz');continue}
  if(jung&&h>=9&&h<11&&frei('holz')){gib(d,'holz','holz');continue}
  // Sie wechseln alle zugleich zum naechsten Platz: so laufen sie einander nach
  const k=Math.floor(h*2.5),o='spiel'+(k+i)%5;
  if(frei(o))gib(d,o,k%3===1?'huepf':'spiel');else am(d,'sitz')}
 // ---- Erwachsene ----
 const rest=gross.filter(d=>!M.has(d.id)),essen=h>=12&&h<12.9||h>=17.9&&h<19.3,k=Math.floor(h/1.4)+tag;
 const block=[];
 rest.forEach((d,i)=>{
  const e=eigen(d),alt=stufe(d)==='alt';
  if(rueckzug>1||rueckzug&&alt||h<AUF+e||h>=AB+e-(alt?.5:0)||d.krank)return schlaf(d);
  if(h<6.9+e)return am(d,'sitz');
  if(essen)return am(d,'ess');
  if(h>=19.3)return am(d,(Math.floor(h*2)+i)%rest.length===0?'erzaehl':'sitz');
  // Bei Regen und Schnee bleibt am Feuer oder im Zelt, wer nicht muss
  if((regen||kalt)&&(i+k)%3<(regen?2:1))return(i+k)%2||alt?schlaf(d):am(d,'sitz');
  block.push(d)});
 // Zwei, die gerade nichts zu tun haben, reden miteinander
 const paar=block.length>3?[block[k%block.length],block[(k+Math.ceil(block.length/2))%block.length]]:[],r=k%3;
 if(paar.length&&paar[0]!==paar[1]&&!regen)paar.forEach((d,i)=>gib(d,`rede${r}${'ab'[i]}`,'rede'));
 for(const d of block)if(!M.has(d.id)){
  const i=block.indexOf(d),A=ARBEIT[artVon(stil||id)],mag=a=>a[2].includes(rolle(d)),alt=stufe(d)==='alt';
  const ort=a=>a[0]==='sitz'?S[d.id]:a[0]==='zelt'?vor(d):a[0]==='rund'?'rund'+Math.floor(h*1.5)%4:a[0];
  const geht=a=>frei(ort(a))&&(a[0]!=='sitz'||+ort(a).slice(4)<6)&&(!alt||/sitz|zelt|herd/.test(a[0]))&&!(a[1]==='fisch'&&kalt);
  const reihe=A.map((_,q)=>A[(q+i+k)%A.length]).filter(geht),a=reihe.find(mag)||reihe[0];
  if(a)gib(d,ort(a),a[1]);else am(d,'sitz')}
 return M}
