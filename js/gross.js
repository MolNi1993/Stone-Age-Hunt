// Lagergroesse: Stufen, Preise, Bauzeit, Arbeitsgruppen, Ertrag und Zuzug. Reine Rechnung ohne three.js, laeuft auch in node.
// Stand: v5.gross={id:{s:Stufe,bau:{h}|null}}, id 'clan' oder ein Siedlungsplatz; v5.gruppen={jagd,sammeln,bau,wache} Anteile 0..5.
// Wer in einer Gruppe arbeitet, traegt d.arbeit. Vor der ersten Erweiterung des Hauptlagers gibt es keine Gruppen, alles bleibt wie frueher.
import {istErwachsen,stufe,wuerfel} from './personen.js';import {aufFeld} from './viertel.js';import {TAFEL} from './stammtafel.js';import {faktor} from './segen.js';
// platz: so viele Bewohner; viertel: Feuerstellen mit je vier Zelten rund um den alten Kern; ring, n: Halbmesser und Abschnitte der Palisade
export const GROSS={
 clan:{platz:[16,30,50,75,100],viertel:[0,1,3,5,7],ring:[22.5,27,31,36,41],n:[24,28,32,38,44],vorrat:[120,200,320,460,620],
  preis:[null,{fell:10,knochen:8,fleisch:12},{fell:20,knochen:16,fleisch:24},{fell:34,knochen:28,fleisch:40},{fell:50,knochen:42,fleisch:60}],h:[0,14,22,30,40],rang:[0,2,3,4,5]},
 sonst:{platz:[6,15,30,50],viertel:[0,1,2,4],ring:[16.5,27,29,31],n:[18,29,31,33],
  preis:[null,{fell:8,knochen:6,fleisch:10},{fell:16,knochen:12,fleisch:20},{fell:28,knochen:22,fleisch:34}],h:[0,10,16,24],rang:[0,2,3,4]}};
export const GRUPPEN=['jagd','sammeln','bau','wache'];
export const VORGABE={jagd:3,sammeln:3,bau:2,wache:2};
// Mahlzeiten je Kopf und Tag (kalt: Anteil bei Schnee), dazu Felle und Knochen der Jaeger, Kraeuter der Sammler
const ERTRAG={jagd:{n:2.6,kalt:.85,fell:.07,knochen:.07},sammeln:{n:2.2,kalt:.55,kraut:.05}};
const ZUZUG={je:.16,hoechst:5,tage:1.5,kind:.28};

const art=id=>TAFEL[id]?GROSS.clan:GROSS.sonst;// ein Stammesname: das Hauptlager eines Spielers, sonst ein Siedlungsplatz
const kl=(x,a,b)=>Math.max(a,Math.min(b,x));
export const stand=(v5,id)=>v5?.gross?.[id]||{s:0,bau:null};
export const hoechst=id=>art(id).platz.length-1;
export const stufeVon=(v5,id)=>kl(stand(v5,id).s|0,0,hoechst(id));
export const platz=(v5,id)=>art(id).platz[stufeVon(v5,id)];
export const viertel=(v5,id)=>art(id).viertel[stufeVon(v5,id)];
export const ring=(v5,id)=>{const s=stufeVon(v5,id),a=art(id);return{r:a.ring[s],n:a.n[s]}};
export const vorratMax=v5=>GROSS.clan.vorrat[stufeVon(v5,'clan')];
// die naechste Erweiterung, null: groesser geht es nicht
export function naechste(v5,id){const s=stufeVon(v5,id)+1,a=art(id);return s>hoechst(id)?null:{s,k:a.preis[s],h:a.h[s],rang:a.rang[s],platz:a.platz[s],viertel:a.viertel[s]}}
// Warum es nicht losgeht: 'voll' groesste Stufe, 'laeuft', 'rang', 'preis', sonst null
export function grund(v5,id,kann){const q=naechste(v5,id);return !q?'voll':stand(v5,id).bau?'laeuft':v5.stand<q.rang?'rang':!kann(q.k)?'preis':null}
export function beginne(v5,id){const g=v5.gross??={},e=g[id]??={s:0,bau:null};if(e.bau||!naechste(v5,id))return false;e.bau={h:0};return true}
export const anteil=(v5,id)=>{const b=stand(v5,id).bau,q=naechste(v5,id);return b&&q?kl(b.h/q.h,0,1):0};
// h Arbeitsstunden; true, sobald die neue Stufe steht
export function arbeite(v5,id,h){const e=v5.gross?.[id],q=naechste(v5,id);if(!e?.bau||!q)return false;e.bau.h+=h;if(e.bau.h<q.h)return false;e.s=q.s;e.bau=null;return true}

// ---------- Arbeitsgruppen im Hauptlager ----------
export const gibtGruppen=v5=>stufeVon(v5,'clan')>0;
// Wer eingeteilt werden kann: Erwachsene ohne eigenes Amt, die im Hauptlager leben
const einteilbar=v5=>Object.values(v5.leute).filter(d=>d.stamm==='clan'&&d.id!=='du'&&!d.tot&&!d.heim&&istErwachsen(d)&&(!d.amt||d.amt==='kampf'||d.amt==='sammeln'));
const MAG={jagd:d=>(d.neigung[0]==='jagd')*2+d.mut+d.kraft*.5,wache:d=>(d.amt==='kampf')*1.5+d.kraft+d.mut*.5,bau:d=>d.kraft*1.4,sammeln:d=>(d.neigung[0]==='pirsch')*1.5+(stufe(d)==='alt')*3};
// Koepfe je Gruppe aus den Anteilen, groesste Reste zuerst
export function koepfe(anteile,n){const S=GRUPPEN.reduce((a,g)=>a+(anteile[g]||0),0)||1,E=GRUPPEN.map(g=>{const x=n*(anteile[g]||0)/S;return{g,n:Math.floor(x),r:x%1}});let rest=n-E.reduce((a,e)=>a+e.n,0);for(const e of[...E].sort((a,b)=>b.r-a.r)){if(rest<=0)break;if(anteile[e.g]||S===1){e.n++;rest--}}return Object.fromEntries(E.map(e=>[e.g,e.n]))}
// d.arbeit setzen. Wer schon passt, bleibt; Alte jagen, bauen und wachen nicht. Liefert {gruppe:Anzahl}
export function teileEin(v5){
 const L=einteilbar(v5);
 if(!gibtGruppen(v5)){for(const d of Object.values(v5.leute)){delete d.arbeit;delete d.feld}return null}
 const A=v5.gruppen??={...VORGABE},soll=koepfe(A,L.length),ist=Object.fromEntries(GRUPPEN.map(g=>[g,0])),frei=[];
 const drin=new Set(L);for(const d of Object.values(v5.leute))if(d.arbeit&&!drin.has(d)){delete d.arbeit;delete d.feld}
 for(const d of [...L].sort((a,b)=>a.seit-b.seit||(a.id<b.id?-1:1))){const g=d.arbeit;if(g&&ist[g]<soll[g]&&!(stufe(d)==='alt'&&g!=='sammeln'))ist[g]++;else{delete d.arbeit;frei.push(d)}}
 for(const d of frei.sort((a,b)=>(stufe(b)==='alt')-(stufe(a)==='alt')||(a.id<b.id?-1:1))){
  const Z=GRUPPEN.filter(g=>ist[g]<soll[g]),g=stufe(d)==='alt'?'sammeln':Z.sort((a,b)=>MAG[b](d)-MAG[a](d))[0]||'sammeln';
  d.arbeit=g;ist[g]++}
 // die Haelfte der Sammelgruppe bestellt die Felder; wer es schon tut, bleibt dabei
 const S_=L.filter(d=>d.arbeit==='sammeln').sort((a,b)=>(b.feld||0)-(a.feld||0)||(stufe(a)==='alt')-(stufe(b)==='alt')||(a.id<b.id?-1:1)),nF=felderZahl(v5,'clan')?Math.min(Math.ceil(S_.length/2),FELD.clan[stufeVon(v5,'clan')]*4):0;
 for(const d of L)delete d.feld;S_.slice(0,nF).forEach(d=>d.feld=1);
 return ist}
export const gruppe=(v5,g)=>einteilbar(v5).filter(d=>d.arbeit===g);
// eine Gruppe um einen Schritt staerker oder schwaecher
export function stelle(v5,g,um){const A=v5.gruppen??={...VORGABE},alt=A[g]||0,neu=kl(alt+um,0,5);if(neu===alt||GRUPPEN.every(x=>(x===g?neu:A[x]||0)===0))return false;A[g]=neu;teileEin(v5);return true}
// Was die Gruppen an einem Tag heimbringen: {vorrat,fell,knochen,kraut}, Bruchteile
export function ertrag(v5,kalt=false){
 const o={vorrat:0,fell:0,knochen:0,kraut:0},feldzeit=!kalt&&felderZahl(v5,'clan')>0;if(!gibtGruppen(v5))return o;
 for(const g of['jagd','sammeln']){const e=ERTRAG[g],n=gruppe(v5,g).filter(d=>d.nieder==null&&!d.krank&&d.leben>35).reduce((a,d)=>a+(stufe(d)==='alt'?.6:1)*(g==='sammeln'&&feldzeit&&aufFeld(d)?.45:1),0);
  o.vorrat+=n*e.n*(kalt?e.kalt:1);for(const k of['fell','knochen','kraut'])if(e[k])o[k]+=n*e[k]*(kalt&&k==='kraut'?0:1)}
 return o}
// Bruchteile sammeln sich in v5.gross.rest, ganze Stuecke werden ausgezahlt
export function einholen(v5,o){const r=v5.gross.rest??={},z={};for(const k in o){r[k]=(r[k]||0)+o[k];const n=Math.floor(r[k]+1e-9);if(n>0){r[k]-=n;z[k]=n}}return z}
// Baukraft im Verhaeltnis zu sechs Leuten: Die Baugruppe zaehlt voll, die anderen helfen nebenher
// seltene Stuecke der fahrenden Haendler (haendler.js)
export const rar=(v5,k)=>!!v5?.haendler?.hab?.[k];
export const baukraft=(v5,id,helfer)=>baukraft_(v5,id,helfer)*(rar(v5,'beil')?1.25:1);
function baukraft_(v5,id,helfer){if(!helfer)return 0;if(id!=='clan'||!gibtGruppen(v5))return kl(helfer/6,.35,1.6);const b=gruppe(v5,'bau').filter(d=>d.nieder==null&&!d.krank).length;return kl((b*1.6+Math.min(6,helfer-b)*.45)/6,.35,4)}

// ---------- Zuzug ----------
// So viele kommen heute neu dazu. n: Bewohner, tage: so lange reicht der Vorrat (Siedlungen: 9)
export function zuzug(v5,id,n,tage,los=wuerfel(v5)){const p=platz(v5,id);if(stufeVon(v5,id)<1||n>=p||tage<ZUZUG.tage)return 0;const x=kl((p-n)*ZUZUG.je,.6,ZUZUG.hoechst);return Math.min(p-n,Math.floor(x)+(los<x%1?1:0))}
// Alter und Herkunft: nach dem ersten Erwachsenen sind auch Kinder dabei
export const neuling=(v5,i)=>i&&wuerfel(v5)<ZUZUG.kind?{alter:5+Math.floor(wuerfel(v5)*12),kind:1}:{alter:18+Math.floor(wuerfel(v5)**1.4*34)};

// ---------- Wohnen ----------
// d.vt: Nummer des Viertels ab 1, 0 oder nichts: im alten Kern. Familien bleiben zusammen, Neue fuellen erst den Kern, dann das leerste Viertel
const KERN={clan:16,sonst:6},VOLL=14;
export function wohne(v5,id,L){
 const n=viertel(v5,id),kern=KERN[id]||KERN.sonst;
 if(!n){for(const d of L)delete d.vt;return}
 const zahl=new Array(n+1).fill(0),bei=new Map,offen=[];
 for(const d of [...L].sort((a,b)=>b.alter-a.alter||(a.id<b.id?-1:1))){if(d.vt>n)delete d.vt;if(d.vt===undefined&&L.length>kern)offen.push(d);else{const v=d.vt||0;zahl[v]++;bei.set(d.id,v)}}
 // ein neues Viertel fuellt sich auch aus uebervollen anderen
 for(const d of offen){
  const fam=[d.partner,...d.eltern||[],...d.pflege||[]].map(x=>bei.get(x)).find(v=>v!==undefined&&(v?zahl[v]<VOLL+1:zahl[0]<kern+2));
  let v=fam;if(v===undefined){if(zahl[0]<kern)v=0;else{v=1;for(let i=2;i<=n;i++)if(zahl[i]<zahl[v])v=i}}
  d.vt=v;zahl[v]++;bei.set(d.id,v)}
 return zahl}

// ---------- Felder ----------
// So viele gehoeren zu jeder Stufe, das erste ist klein (Lage: viertel.js). Stand in v5.gross[id].f: {a:Pflanze,w:Wuchs 0..1,e:abgeerntet 0..1}.
// reif: Stunden bis zur Reife, ernteH: Stunden fuer die Ernte, beides bei genug Leuten; n: Mahlzeiten je Ernte
export const FELD={clan:[0,1,2,3,5],sonst:[0,1,2,3],folge:['korn','wurzel','kraut'],reif:72,ernteH:7,klein:{plaetze:4,n:16},gross:{plaetze:8,n:27}};
const FELDWERT={korn:1.1,wurzel:1,kraut:.6},feldArt=i=>i?FELD.gross:FELD.klein;
export const felderZahl=(v5,id)=>(id==='clan'?FELD.clan:FELD.sonst)[stufeVon(v5,id)]||0;
export function felder(v5,id){const n=felderZahl(v5,id),e=v5?.gross?.[id];if(!n||!e)return[];const L=e.f??=[];while(L.length<n)L.push({a:FELD.folge[L.length%3],w:.03,e:0});return L.slice(0,n)}
export const feldPlaetze=(v5,id)=>felder(v5,id).map((_,i)=>feldArt(i).plaetze);
// Wie gut die Felder versorgt sind: ein Drittel der Plaetze besetzt ist genug
export function pflege(v5,id){const P=feldPlaetze(v5,id).reduce((a,b)=>a+b,0);if(!P)return 0;
 const da=d=>d.nieder==null&&!d.krank&&!d.tot,n=id==='clan'?gruppe(v5,'sammeln').filter(d=>da(d)&&aufFeld(d)).length:Object.values(v5.leute).filter(d=>d.heim===id&&da(d)&&istErwachsen(d)).length*.2;return n?kl(n/(P/3),.35,1.25):0}
const ernteVon=(i,a)=>({vorrat:feldArt(i).n*FELDWERT[a],kraut:a==='kraut'?i?4:2:0});
// Pflanzen wachsen Tag und Nacht (h), geerntet wird im Hellen (hell). Liefert, was eingebracht wurde: [{i,a,vorrat,kraut}]
// Tempo der Felder: Pflege, Kaelte, Fruehling und Segen. Die Vorschau im Lagerblatt rechnet mit demselben Wert
const tempo=(v5,id,kalt)=>pflege(v5,id)*(kalt?.5:1)*(id==='clan'&&v5.wetter?.saat||1)*faktor(v5,'clan','feld');
export function bestelle(v5,id,h,hell,kalt){const L=felder(v5,id),z=[];if(!L.length||kalt&&!rar(v5,'saat'))return z;const p=tempo(v5,id,kalt);
 L.forEach((f,i)=>{if(f.w<1){f.w=Math.min(1,f.w+h/FELD.reif*p);return}if(hell&&p){f.e+=hell/FELD.ernteH*p;const x=erntet(L,i);if(x)z.push(x)}});return z}
function erntet(L,i){const f=L[i];if(f.e<1)return null;const x={i,a:f.a,...ernteVon(i,f.a)};f.a=FELD.folge[(FELD.folge.indexOf(f.a)+1)%3];f.w=.03;f.e=0;return x}
// Der Spieler hilft: hacken und giessen, oder ernten, wenn es reif ist
export function hilfFeld(v5,id,i){const L=felder(v5,id),f=L[i];if(!f)return null;const g=i?1:2;if(f.w<1){f.w=Math.min(1,f.w+.02*g);return null}f.e+=.05*g;return erntet(L,i)}
// Mahlzeiten je Tag im Mittel und Stunden bis zur naechsten Ernte
export function feldSatz(v5,id,kalt){const p=tempo(v5,id,kalt);return kalt&&!rar(v5,'saat')||!p?0:felder(v5,id).reduce((a,_,i)=>a+feldArt(i).n*.9,0)/((FELD.reif+FELD.ernteH*2)/24/p)}
export function feldWarten(v5,id,kalt){const p=tempo(v5,id,kalt);return p?Math.min(...felder(v5,id).map(f=>(1-f.w)*FELD.reif/p)):Infinity}
