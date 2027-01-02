// Rat am Feuer: Jeder Mensch der Sippe hat ein Wesen und daraus eine Meinung. Alle paar Tage gibt es abends etwas zu entscheiden:
// Streit zwischen zweien, Bitten der Nachbarn, Vorrat, Ruhe oder Arbeit. Alle stimmen ab, der Spieler je nach Rang mit mehr Gewicht.
// Was beschlossen wird, hat Folgen: Zuneigung, Groll, Vorrat, Beziehungen. Wer zu viel Groll traegt, will fort.
// Stand v5.rat={z:Tag des naechsten Rats, o:offener Fall {k,a,b,s,t}, L:[letzte Faelle], g:{id:Groll}, e:{t,froh,sauer,schon}, f:{k,a,b,t,gut}}
import {istErwachsen,dienste,SECHS,STAEMME} from './personen.js';import {zuneigung,mitKindern,platz,elternVon} from './familie.js';
import {tag,schenke,aus} from './segen.js';import {feste} from './feste5.js';import {TAFEL} from './stammtafel.js';import {mehr} from './ratfaelle.js';
const AB=18.4,BIS=21.8,ERSTER=3,WARTET=2,MINDEST=4,HADERT=2,LINDERT=.12,TREU=75;
const STIMMEN=[1,1,2,2,3,4,1e3];// Gewicht des Spielers je Rang; wer den Clan fuehrt, hat das letzte Wort
const BUEHNE={ich:[1.62,1.22],alt:[-1.45,3.35],zwei:[.42,3.05]};
const kl=(x,a,b)=>Math.min(b,Math.max(a,x));
let C=null,an=false,R_=null,warte=0,gemeldet=0;
const v5=()=>C.v5(),tx=(k,...a)=>C.t('v14.rat.'+k,...a),reihe=(k,n)=>{const L=tx(k);return L[((n|0)%L.length+L.length)%L.length]};
const streu=(id,n)=>{let h=n*6271+101;for(const c of String(id))h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;h^=h>>>13;return(Math.imul(h,2246822519)>>>0)/4294967296};

// ---------- Wesen ----------
// Vier Achsen von -1 bis 1. Sie folgen aus Kennung, Mut, Kraft, Neigung und Alter, stehen also auch bei alten Spielstaenden fest
const ACHSEN=[['mutig','vorsichtig'],['grosszuegig','sparsam'],['stolz','friedlich'],['neugierig','bewahrend']];
const FEST={oruna:[-.2,.1,-.7,-.9],suni:[-.8,.9,-.3,.2],tork:[.1,-.9,.7,-.3],dako:[.9,0,.8,.1],neva:[-.1,.9,-.2,-.7],lumi:[.7,.2,-.1,.9]};
export function wesen(d){
 if(FEST[d.id])return FEST[d.id];
 const n=d.neigung||[],A=[0,1,2,3].map(i=>(streu(d.id,i)-.5)*1.9);
 A[0]+=((d.mut??.6)-.6)*2.2;A[1]+=n.includes('sippe')?.25:-.12;A[2]+=((d.kraft??.6)-.6)*1.2+(n.includes('jagd')?.15:-.12);A[3]+=d.alter>=55?-.6:d.alter<28?.3:0;
 return A.map(x=>kl(x,-1,1))}
// die zwei Zuege, die am staerksten hervortreten
export const zuege=d=>wesen(d).map((x,i)=>[Math.abs(x),ACHSEN[i][x>0?0:1]]).sort((a,b)=>b[0]-a[0]).slice(0,2).map(x=>x[1]);

export function stand(v){
 let r=v.rat;if(!r||typeof r!=='object'||Array.isArray(r))r=v.rat={z:Math.max(ERSTER,tag(v)+1),o:null,L:[],g:{},e:null,f:null};
 if(!Array.isArray(r.L))r.L=[];if(!r.g||typeof r.g!=='object')r.g={};if(!(r.z>=0))r.z=tag(v)+1;return r}
const groll=id=>stand(v5()).g[id]||0;

// ---------- Faelle ----------
// v: wie eine Wahl den vier Wesensarten gefaellt [mutig,grosszuegig,stolz,neugierig]; fuer: wessen Seite; k: Preis in Dingen, m: in Mahlzeiten; tu(E): Folgen
const FAELLE={
 beute:{zwei:1,wahl:{
  a:{v:[.1,-.2,.4,0],fuer:'a',tu(E){E.zu('a',5);E.zu('b',-4);E.groll('b',1)}},
  b:{v:[.1,-.2,.4,0],fuer:'b',tu(E){E.zu('b',5);E.zu('a',-4);E.groll('a',1)}},
  teilen:{v:[-.1,.8,-.8,0],tu(E){for(const x of'ab')if(wesen(E[x])[2]>.4){E.zu(x,-1);E.groll(x,.5)}else E.zu(x,2)}}}},
 faul:{zwei:1,wahl:{
  mahnen:{v:[.2,-.7,.4,0],fuer:'a',tu(E){E.vorrat(6);E.zu('a',2);E.zu('b',-4);E.groll('b',1)}},
  schonen:{v:[-.2,.6,-.5,0],fuer:'b',tu(E){E.zu('b',5);E.zu('a',-3);E.groll('a',.7)}},
  helfen:{v:[0,.7,-.2,.5],tu(E){E.vorrat(2);E.zu('b',3);E.zu('a',1)}}}},
 zank:{zwei:1,wahl:{
  essen:{m:4,v:[-.3,.7,-.7,0],tu(E){E.zu('a',3);E.zu('b',3);E.groll('a',-1);E.groll('b',-1)}},
  trennen:{v:[-.5,-.2,.6,-.4],tu(E){E.groll('a',.4);E.groll('b',.4)}},
  jagd:{v:[.9,0,.2,.5],tu(E){const gut=Math.random()<.65;E.wie=gut?'gut':'schlecht';if(gut)E.vorrat(8);for(const x of'ab'){E.zu(x,gut?4:-2);E.groll(x,gut?-1.5:.8)}}}}},
 schnarchen:{zwei:1,wahl:{
  rand:{v:[.2,-.5,.4,0],fuer:'a',tu(E){E.zu('a',4);E.zu('b',-3);E.groll('b',.8)}},
  felle:{k:{fell:2},v:[0,.7,-.4,.4],tu(E){E.zu('a',3);E.zu('b',2)}},
  ertragen:{v:[-.1,-.3,-.1,-.7],fuer:'b',tu(E){E.zu('b',2);E.zu('a',-4);E.groll('a',.8)}}}},
 loewe:{zwei:1,wann:()=>!stand(v5()).f,wahl:{
  ziehen:{v:[1,0,.6,.4],fuer:'a',tu(E){E.zu('a',4);E.zu('b',-3);E.spaeter(Math.random()<.35+.5*(E.a.mut??.6))}},
  verbieten:{v:[-1,.1,-.3,-.5],fuer:'b',tu(E){E.zu('b',4);E.zu('a',-4);E.groll('a',1)}},
  begleiten:{m:3,v:[.1,.5,-.3,.1],tu(E){E.zu('a',2);E.zu('b',2);E.spaeter(Math.random()<.9)}}}},
 ration:{amt:'feuer',wann:()=>C.D.tage<4&&C.D.v.vorrat>=3,eilt:1,wahl:{
  kuerzen:{v:[-.4,-.8,0,-.2],tu(E){E.vorrat(Math.max(2,Math.round(C.D.jeTag)));E.alle(-1)}},
  sammeln:{v:[.4,.1,-.1,.7],tu(E){E.vorrat(10);E.alle(-1,A=>A[2]>.4)}},
  essen:{v:[.3,.9,.2,0],tu(E){E.alle(1);E.zu('a',-3)}}}},
 bitte:{volk:n=>n>-55&&n<92,wann:()=>C.D.v.vorrat>=14,wahl:{
  geben:{m:10,v:[0,1,-.5,.2],tu(E){E.bez(12)}},
  tausch:{m:5,v:[0,-.2,.1,.6],tu(E){E.ding('stein',3);E.ding('fell',1);E.bez(3)}},
  nein:{v:[.1,-1,.6,-.4],tu(E){E.bez(-8)}}}},
 jaeger:{amt:'jagd',volk:n=>n<45,wahl:{
  jagen:{v:[.9,-.3,.9,0],tu(E){E.vorrat(5);E.bez(-10);E.alle(1,A=>A[0]>.4)}},
  dulden:{v:[-.5,.6,-.8,0],tu(E){E.vorrat(-4);E.bez(5)}},
  grenze:{k:{fell:1},v:[-.2,.2,-.2,.8],tu(E){E.bez(9)}}}},
 ruhe:{wahl:{
  ruhen:{v:[-.3,.5,-.4,-.1],tu(E){E.alle(2);E.erholt(25)}},
  arbeiten:{v:[.3,-.7,.4,0],tu(E){E.vorrat(7);E.alle(-1)}},
  fest:{m:8,wann:()=>C.D.v.vorrat>=22,v:[.1,.9,0,.5],tu(E){E.nachher=()=>{feste.plane({art:'fest'});feste.warte=Math.max(feste.warte||0,C.St.jetzt+.3)}}}}},
 opfer:{wann:()=>!aus(v5())&&C.D.v.vorrat>=10,wahl:{
  gross:{m:6,v:[0,.4,.1,-1],tu(E){E.gunst(14);E.alle(1,A=>A[3]<-.4)}},
  klein:{k:{kraut:2},v:[-.1,-.1,-.3,-.3],tu(E){E.gunst(6)}},
  nein:{v:[.4,-.7,.2,.9],tu(E){E.zu('a',-3);E.alle(-1,A=>A[3]<-.4)}}}},
 rache:{amt:'jagd',eilt:1,volk:'rache',wahl:{
  schwur:{v:[.8,-.1,1,0],tu(E){E.bez(-12);E.alle(2,A=>A[2]>.3||A[0]>.5)}},
  gabe:{k:{fell:2},v:[-.3,.6,-1,.4],tu(E){E.bez(12);E.alle(-1,A=>A[2]>.4)}},
  wachen:{m:4,v:[-.8,0,-.2,-.4],tu(E){E.alle(1)}}}},
 gehen:{eilt:1,hadert:1,wahl:{
  bitten:{k:{fell:2},v:[-.1,.8,-.4,-.1],tu(E){E.zu('a',8);E.groll('a',-9)}},
  lassen:{v:[0,.1,.1,.6],tu(E){E.geht();E.bez(6)}},
  zwingen:{v:[.3,-.7,.8,-.5],tu(E){const weg=Math.random()<.5;E.wie=weg?'schlecht':'gut';if(weg)E.geht();else{E.zu('a',-3);E.groll('a',-1)}}}}}};
Object.assign(FAELLE,mehr(()=>C,wesen));// V22: 38 weitere
export const KENNUNGEN=Object.keys(FAELLE),MERKT=24;// so viele Faelle lang kommt keiner zum zweiten Mal

// ---------- Welcher Fall? ----------
const da=P=>!P.fremd&&P.d&&P.d.id!=='du'&&P.d.stamm==='clan'&&!P.d.tot&&!P.d.heim&&P.d.nieder==null&&istErwachsen(P.d);
const runde=()=>C.S.Si.L.filter(da),sprecher=()=>{const L=runde().filter(P=>!P.folge),id=dienste(v5()).aelteste;return L.find(P=>P.d.id===id)||null};
// Wer geht, laesst niemanden im Stich: keine Aemter, kein Partner, keine kleinen Kinder, keiner der sechs vom Anfang
const darfGehen=d=>!SECHS[d.id]&&!d.partner&&!Object.values(dienste(v5())).includes(d.id)&&!mitKindern(v5(),d).length&&!v5().zuege.some(z=>z.leute?.includes(d.id));
const nachbarn=()=>{const[x,z]=TAFEL.clan.ort;return STAEMME.slice(1).filter(s=>C.St.steht(s)&&!C.St.mensch(s)).sort((a,b)=>Math.hypot(TAFEL[a].ort[0]-x,TAFEL[a].ort[1]-z)-Math.hypot(TAFEL[b].ort[0]-x,TAFEL[b].ort[1]-z)).slice(0,4)};
const wuerfle=(L,g)=>{let s=0;for(const x of L)s+=g(x);let r=Math.random()*s;for(const x of L)if((r-=g(x))<=0)return x;return L.at(-1)};
function volk(F){
 const v=v5(),L=nachbarn();
 if(F.volk==='rache'){const e=[...v.kunde].reverse().find(e=>/^ueberfall\.clan\./.test(e.k)&&tag(v)-e.tag<=3),s=e&&String(e.w[0]).slice(2);return s&&s!=='clan'&&C.St.steht(s)&&!C.St.mensch(s)&&!C.St.verbuendet(s)?s:null}
 const K=L.filter(s=>F.volk(C.St.bez('clan',s)));return K.length?wuerfle(K,()=>1):null}
function besetze(k){
 const v=v5(),F=FAELLE[k],alt=sprecher(),L=runde().filter(P=>P!==alt).map(P=>P.d);if(F.wann&&!F.wann()||L.length<2)return null;
 const f={k,a:null,b:null,s:null,t:tag(v)};
 if(F.volk&&!(f.s=volk(F)))return null;
 if(F.hadert){const K=L.filter(d=>groll(d.id)>=HADERT&&darfGehen(d)),Z=nachbarn().filter(s=>C.St.bez('clan',s)>-40&&platz(v,s)>0);if(!K.length||!Z.length||L.length<MINDEST+1)return null;f.a=K.sort((a,b)=>groll(b.id)-groll(a.id))[0].id;f.s=Z.sort((a,b)=>C.St.bez('clan',b)-C.St.bez('clan',a))[0];return f}
 // Wer Groll traegt, bringt eher etwas vor
 const amt=F.amt&&L.find(d=>dienste(v)[F.amt]===d.id);let A=L;
 if(k==='loewe'){A=L.filter(d=>d.alter<45&&d.id!==v.partner);if(!A.length)return null}
 if(k==='opfer')A=[...L].sort((a,b)=>wesen(a)[3]-wesen(b)[3]).slice(0,3);
 const a=amt||wuerfle(A,d=>1+2*groll(d.id)+(k==='loewe'?2*Math.max(0,wesen(d)[0]):0));f.a=a.id;
 if(F.zwei){const B=L.filter(d=>d!==a&&!(k!=='loewe'&&(d.partner===a.id||elternVon(d).includes(a.id)||elternVon(a).includes(d.id))));if(!B.length)return null;
  const nah=k==='loewe'&&B.find(d=>d.partner===a.id||elternVon(a).includes(d.id));f.b=(nah||wuerfle(B,()=>1)).id;if(F.alt&&v.leute[f.b].alter>a.alter)[f.a,f.b]=[f.b,f.a]}
 return f}
function neuerFall(){
 const r=stand(v5()),L=KENNUNGEN.map(besetze).filter(Boolean),E=L.filter(f=>FAELLE[f.k].eilt&&r.L.at(-1)!==f.k);
 if(E.length)return E.find(f=>f.k==='rache')||E.find(f=>f.k==='gehen')||E[0];
 const N=L.filter(f=>!r.L.includes(f.k));return(N.length?N:L)[Math.floor(Math.random()*(N.length||L.length))]||null}
const gueltig=f=>!!f&&!!FAELLE[f.k]&&[f.a,f.b].every(id=>!id||runde().some(P=>P.d.id===id&&!P.folge))&&(!f.s||C.St.steht(f.s))&&(!FAELLE[f.k].wann||FAELLE[f.k].wann());

// ---------- Meinungen ----------
const verwandt=(d,x)=>!!x&&(d.partner===x.id||elternVon(d).includes(x.id)||elternVon(x).includes(d.id));
function neigt(d,f,k,o){
 const v=v5(),A=wesen(d),a=v.leute[f.a],b=v.leute[f.b];let n=o.v.reduce((s,x,i)=>s+x*A[i],0)+(streu(d.id+f.k+k,f.t)-.5)*.5;
 if(o.fuer){const x=o.fuer==='a'?a:b,y=o.fuer==='a'?b:a;if(d===x)n+=3;if(d===y)n-=3;if(verwandt(d,x))n+=1.2;if(verwandt(d,y))n-=1.2}
 return n}
const offen=f=>Object.entries(FAELLE[f.k].wahl).filter(([,o])=>(!o.k||C.D.kann(o.k))&&(!o.m||C.D.v.vorrat>=o.m)&&(!o.wann||o.wann()));
// je Erwachsenem: welche Wahl, und wie deutlich
function meinungen(f){const W=offen(f);return runde().map(P=>{const L=W.map(([k,o])=>[k,neigt(P.d,f,k,o)]).sort((a,b)=>b[1]-a[1]);return{d:P.d,P,k:L[0][0],N:Object.fromEntries(L)}})}
// Wer dem Spieler sehr vertraut und selbst nur schwankt, geht mit ihm
function zaehle(M,mein,gewicht){const Z={};let mit=0;for(const m of M){const k=m.d.zu>=TREU&&m.N[m.k]-m.N[mein]<.8?mein:m.k;m.st=k;Z[k]=(Z[k]||0)+1;if(k===mein)mit++}
 const S={...Z};S[mein]=(S[mein]||0)+gewicht;const sieg=Object.keys(S).sort((a,b)=>S[b]-S[a]||(b===mein)-(a===mein))[0];return{sieg,fuer:(Z[sieg]||0)+(sieg===mein?1:0),alle:M.length+1,mit}}

// ---------- Folgen ----------
const plus=n=>(n>0?'+':'−')+C.zahl(Math.abs(Math.round(n)));
function folgen(f,o){
 const v=v5(),r=stand(v),D=C.D,Z=new Map,zeile=(k,n)=>{if(Math.round(n))Z.set(k,(Z.get(k)||0)+n)},E={a:v.leute[f.a],b:v.leute[f.b],wie:'',nachher:null,froh:[],sauer:[],
  zu(x,n){const d=E[x];if(!d)return;zuneigung(d,n);zeile(C.name(d),n);(n>0?E.froh:E.sauer).push(d.id)},
  groll(x,n){const d=E[x];if(!d)return;const g=kl((r.g[d.id]||0)+n,0,5);if(g>0)r.g[d.id]=+g.toFixed(2);else delete r.g[d.id]},
  alle(n,wer){let k=0;for(const P of runde())if(!wer||wer(wesen(P.d))){zuneigung(P.d,n);k++}if(k)zeile(tx(wer?'einige':'sippe'),n)},
  vorrat(n){const a=D.v.vorrat;if(n>0)D.lege(n);else D.v.vorrat=Math.max(0,a+n);zeile(tx('vorrat'),D.v.vorrat-a)},
  ding(k,n){D.gib(k,n);zeile(ding(k),n)},
  bez(n){C.St.aendere('clan',f.s,n);zeile(C.t('v5.staemme.name.'+f.s),n)},
  gunst(n){zeile(C.t('v12.glaube.gunst'),schenke(v,n))},
  erholt(n){for(const P of runde())P.d.leben=n<0?Math.max(Math.min(P.d.leben,P.d.max*.3),P.d.leben+n):Math.min(P.d.max,P.d.leben+n)},
  spaeter(gut){r.f={k:f.k,a:f.a,b:f.b,t:tag(v)+1,gut:gut?1:0}},
  geht(){const d=E.a;E.weg=d;E.nachher=()=>{C.St.wechsle(d,f.s);C.merke?.('ratweg',C.name(d));delete r.g[d.id]}}};
 if(o.k){D.zahle(o.k);for(const k in o.k)zeile(ding(k),-o.k[k])}
 if(o.m)E.vorrat(-o.m);
 o.tu(E);E.zeilen=[...Z].map(([k,n])=>`${k}&nbsp;${plus(n)}`);return E}
const ding=k=>/^(fleisch|fell|knochen)$/.test(k)?C.t(k):C.t('ding.'+k);
const preis=o=>[...Object.entries(o.k||{}).map(([k,n])=>`−${n} ${ding(k)}`),...o.m?[`−${o.m} ${tx('vorrat')}`]:[]].join(', ');

// ---------- Sitzung ----------
const werte=f=>{const v=v5(),volk=f.s?C.t('v5.staemme.die.'+f.s):'';return{a:f.a?C.name(f.a):'',b:f.b?C.name(f.b):'',volk,Volk:volk&&volk[0].toUpperCase()+volk.slice(1),du:C.name('du')}};
const F_=(k,f)=>C.fuell(tx('fall.'+f.k+'.'+k),werte(f));
function sag(R,text,L){R_.F.wort=R_.F.blick=R;C.Lb.spricht(R.P);C.Lb.seite(text,L)}
const abend=()=>{const h=C.S.Uhr.stunde;return h>=AB&&h<BIS},geht=()=>an&&abend()&&!C.S.gast&&!C.S.mitglied&&!v5().runde&&!R_&&!feste.laeuft&&C.St.jetzt>=warte;
const faellig=()=>{const v=v5(),r=stand(v);return!!r.o&&tag(v)>=r.z};
async function beginne(){
 const v=v5(),r=stand(v),Lb=C.Lb;if(!gueltig(r.o))r.o=neuerFall();
 Lb.schluss(1);
 const f=r.o,alt=sprecher();if(!f||!alt||!feste.ruhig()){warte=C.St.jetzt+.4;C.meldung(tx('stoert'));Lb.G.sperren();return}
 R_={f,zu:'kommt'};
 const F=await feste.versammle({art:'rat',id:f.a},{...BUEHNE,b:f.b,ab:()=>{if(Lb.rede)Lb.schluss();else schluss()}});
 if(!F){R_=null;Lb.G.sperren();return}
 const von=id=>F.L.find(R=>R.P.d.id===id)||null;
 Object.assign(R_,{F,A:von(f.a),B:f.b?von(f.b):null,alt:F.L.find(R=>R.rolle==='sprecher')||von(f.a),M:meinungen(f),zu:'spricht'});
 if(!R_.A||f.b&&!R_.B||!Lb.oeffne(R_.alt.P)){schluss();Lb.G.sperren();return}
 Lb.danach=schluss;C.S.ton.spiel('rat_stab',1.2);
 const W=C.t('v12.geschichten.weiter'),L=[()=>sag(R_.alt,`${reihe('auf',r.z)}<br><b>${F_('titel',f)}</b>`,[{t:W,f:weiter},{t:tx('vertagen'),f:()=>Lb.schluss()}]),()=>sag(R_.A,F_('klage',f),[{t:W,f:weiter}])];
 if(R_.B)L.push(()=>sag(R_.B,F_('antwort',f),[{t:W,f:weiter}]));
 // zwei Stimmen aus der Runde, moeglichst fuer Verschiedenes; ihr Wesen gibt den Ton an
 const gehoert=new Set;for(const m of [...R_.M].filter(m=>m.d.id!==f.a&&m.d.id!==f.b&&m.P!==R_.alt.P&&!m.P.folge).sort((a,b)=>b.N[b.k]-a.N[a.k])){if(gehoert.size>1)break;if(gehoert.has(m.k))continue;gehoert.add(m.k);const R=von(m.d.id);if(R)L.push(()=>sag(R,`${vorweg(m,f)}${F_('meinung.'+m.k,f)}`,[{t:W,f:weiter}]))}
 L.push(frage);let i=0;function weiter(){if(R_)L[i++]()}
 weiter()}
// der Zug, der am meisten fuer diese Wahl spricht, bekommt seinen Satz davor
function vorweg(m,f){const A=wesen(m.d),v=FAELLE[f.k].wahl[m.k].v,L=v.map((x,i)=>[x*A[i],i]).sort((a,b)=>b[0]-a[0])[0];return L[0]>.15?reihe('wort.'+ACHSEN[L[1]][A[L[1]]>0?0:1],streu(m.d.id,f.t)*97)+' ':''}
function frage(){
 const f=R_.f,Z={};for(const m of R_.M)Z[m.k]=(Z[m.k]||0)+1;
 sag(R_.alt,`${reihe('frage',f.t)}<br><small>${tx(v5().stand>=6?'letztesWort':'stimmen',STIMMEN[Math.min(5,v5().stand)])}</small>`,offen(f).map(([k,o])=>({t:`${F_('wahl.'+k,f)} <small>${[preis(o),tx('dafuer',Z[k]||0)].filter(Boolean).join(' · ')}</small>`,f:()=>entscheide(k)})))}
function entscheide(mein){
 const v=v5(),r=stand(v),f=R_.f,fuehrt=v.stand>=6,E0=zaehle(R_.M,mein,STIMMEN[kl(v.stand,0,6)]),k=E0.sieg,o=FAELLE[f.k].wahl[k],E=folgen(f,o);
 R_.zu='fertig';R_.nachher=E.nachher;R_.letzt={mein,k,...E0};
 for(const m of R_.M)if(m.st===mein&&m.d.id!==f.a&&m.d.id!==f.b)zuneigung(m.d,.5);// gemeinsam gestimmt verbindet
 if(k===mein)C.St.ansehen('rat');
 r.o=null;r.z=tag(v)+2+(Math.random()<.5?1:0);r.L.push(f.k);while(r.L.length>MERKT)r.L.shift();
 r.e={t:tag(v),froh:[...new Set(E.froh)],sauer:[...new Set(E.sauer)],schon:[]};
 if(!E.weg)C.merke?.('rat',f.k,f.a?C.name(f.a):'');
 for(const R of R_.F.L)if(R_.M.some(m=>m.P===R.P&&m.st===k)&&Math.random()<.6)R.jubel=.9+Math.random();
 C.S.ton.spiel(k===mein?'erfolg':'fund',.35);
 sag(R_.alt,`${tx(k!==mein?'spruch.anders':fuehrt?'spruch.fuehrer':'spruch.einig',E0.fuer,E0.alle)} <b>${F_('wahl.'+k,f)}</b><br>${F_('folge.'+k+(E.wie==='schlecht'?'2':''),f)}${E.zeilen.length?`<br><small>${E.zeilen.join(' · ')}</small>`:''}`,[{t:tx('gut'),f:()=>C.Lb.schluss()}])}
// Ende auf jedem Weg: entschieden, vertagt oder gestoert
function schluss(){
 const R=R_;if(!R)return;R_=null;if(R.F&&feste.F===R.F)feste.raeume(true);
 if(R.zu==='fertig'){try{R.nachher?.()}catch(x){console.error('V14 Rat',x)}C.sichern()}else warte=C.St.jetzt+.25}

// Was am Tag danach herauskommt: jemand zog zum Loewen aus
function spaeter(){
 const v=v5(),r=stand(v),e=r.f,d=e&&v.leute[e.a];if(!e||tag(v)<e.t||tag(v)===e.t&&C.S.Uhr.stunde<11)return;r.f=null;
 if(!d||d.tot||d.stamm!=='clan')return;
 const w={a:C.name(d),b:e.b?C.name(e.b):''};
 if(e.gut){C.D.gib('fell',2);zuneigung(d,4)}else{d.leben=Math.max(1,Math.round(Math.min(d.leben,d.max*.45)));r.g[d.id]=Math.max(0,(r.g[d.id]||0)-.5)}
 C.meldung(C.fuell(tx('spaeter.'+(e.gut?'gut':'schlecht')),w),e.gut?'gut':'boese');C.sichern()}

export const rat={name:'rat',
 test:{FAELLE,wesen,zuege,besetze,neuerFall,meinungen,zaehle,folgen,offen,beginne,frage,entscheide,schluss,get R(){return R_},setze(k){const f=besetze(k);if(f){const r=stand(v5());r.o=f;r.z=tag(v5());warte=0}return f}},
 bereit(ctx){C=ctx},auf(){an=true;warte=0;gemeldet=0;stand(v5())},ab(){an=false;schluss()},leere(){R_=null},
 tag(n){if(C.S.gast||C.S.mitglied)return;const v=v5(),r=stand(v);for(const id in r.g){const d=v.leute[id],g=r.g[id]-LINDERT;if(!d||d.tot||d.stamm!=='clan'||g<=0)delete r.g[id];else r.g[id]=+g.toFixed(2)}
  if(r.o&&tag(v)>r.o.t+WARTET){r.o=null;r.z=tag(v)+2}},
 selten(){
  if(C.S.gast||C.S.mitglied)return;const v=v5(),r=stand(v);if(r.f)spaeter();
  if(!geht()||tag(v)<r.z||C.Lb.fern()>45)return;
  if(!r.o){if(runde().length<MINDEST||!sprecher())return;r.o=neuerFall();if(!r.o){r.z=tag(v)+1;return}}
  if(gemeldet!==tag(v)&&!C.Lb.rede&&feste.ruhig(45)){gemeldet=tag(v);const P=sprecher();if(P){C.meldung(C.fuell(tx('ruf'),{name:C.name(P.d)}),'gut');C.tipp('rat14',tx('tipp'),{gilt:()=>geht()&&faellig()})}}},
 wahl(P,L){if(!geht()||!faellig()||sprecher()!==P||P.zu==='fort')return;L.unshift({t:`<b>${tx('oeffnen')}</b>`,f:beginne})},
 // am Tag danach reden die Leute darueber, jeder einmal
 gruss(P){if(!an||P.fremd||!P.d||P.d.stamm!=='clan'||!istErwachsen(P.d)||C.S.gast||C.S.mitglied)return;const v=v5(),r=stand(v),e=r.e;if(!e||tag(v)-e.t>1||e.schon.includes(P.d.id))return;const wie=e.sauer.includes(P.d.id)?'sauer':e.froh.includes(P.d.id)?'froh':null;if(!wie)return;e.schon.push(P.d.id);return[reihe('danach.'+wie,streu(P.d.id,e.t)*89)]},
 ziele(){return geht()&&faellig()&&C.Lb.fern()>=20&&C.Lb.fern()<400?[{text:tx('wartet'),art:'gut'}]:[]},
 person(d){if(d.stamm!=='clan'||d.id==='du'||d.tot||!istErwachsen(d))return[];const[a,b]=zuege(d),g=C.S.gast||C.S.mitglied?0:groll(d.id);return[{text:tx('wesen',tx('zug.'+a),tx('zug.'+b)),zeichen:'leute'},...g>=1?[{text:tx(g>=HADERT?'groll2':'groll'),art:'boese',zeichen:'boe'}]:[]]}};
