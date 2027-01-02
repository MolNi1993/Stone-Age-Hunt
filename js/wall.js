// Befestigungen: reine Rechnung ohne three.js, laeuft auch in node. Formen: wallform.js, Spiel: befestigung.js
//
// Ein Platz p={id,x,z,tor,r,n}: Ring mit Halbmesser r in n gleichen Abschnitten. Abschnitt 0 liegt in Richtung tor und hat in der Mitte die Oeffnung.
// Stand w (v5.wall[id]): hat {teil:1}, bau {t,h} was gerade entsteht und wie viele Stunden schon drin stecken,
// z[i] Zustand der Palisade 0..1 (fehlt: noch nicht gebaut), t Zustand des Tors, d[i] Zustand der Hecke, g so viele Abschnitte Graben, br {i:Glut 0..1}
// e[i] 1: Erdwall dahinter, l[i] 1: Wehrgang auf dem Erdwall, m[i] 1: hier steht eine Trockenmauer statt der Pfaehle, s[i] Zustand der Spiesse
// Ebenen: Boden, Wehrgang, Torhaus und Turm, Turmspitze
// Ringe: 'clan' ist der Hauptring, 'clan+1' der Vorwall darum. Jeder hat seinen eigenen Platz und Stand
export const TEILE=['hecke','palisade','tor','graben','turm','spiesse','erdwall','wehrgang','mauer','torhaus','ausguck','riegel','eimer','pforte','schnur','pendel','bruecke','wassergraben','rollen'];
// Teile mit nur einem Zustand 0..1 im Stand: b Bruecke, pe Pendel, ro und rp die beiden Lager Rollstaemme (je drei auf 1), sn Schnur. w.bo 1: die Bruecke ist gerade oben
export const EIN={bruecke:'b',pendel:'pe',rollen:'ro',rollen2:'rp',schnur:'sn'};
const hatE=(w,t)=>!!w.hat[t==='rollen2'?'rollen':t];
export const VOR={ab:9,stufe:2,teile:['palisade','tor','hecke','erdwall','mauer']};
export const grundId=id=>String(id).split('+')[0],lage=id=>+(String(id).split('+')[1]||0),teileVon=id=>lage(id)?VOR.teile:TEILE;
// h: Arbeitsstunden fuer sechs Leute, k: Preis fuer das grosse Lager; eine Siedlung ist kleiner
export const BAU={
 hecke:{h:5,k:{knochen:2,fleisch:3}},
 palisade:{h:15,k:{fleisch:8,fell:2,knochen:4}},
 tor:{h:4,k:{fell:2,knochen:3},braucht:'palisade'},
 graben:{h:11,k:{knochen:5,fleisch:6}},
 turm:{h:8,k:{fell:3,knochen:3,fleisch:4},braucht:'palisade'},
 // s: erst ab dieser Lagerstufe (gross.js)
 spiesse:{h:6,k:{knochen:4,fleisch:4},s:1},
 erdwall:{h:14,k:{knochen:7,fleisch:10},braucht:'palisade',s:1},
 mauer:{h:26,k:{knochen:10,fleisch:18,fell:4},braucht:'palisade',s:2},
 wehrgang:{h:16,k:{knochen:5,fleisch:10,fell:3},braucht:'erdwall',s:2},
 torhaus:{h:12,k:{knochen:5,fleisch:8,fell:5},braucht:['tor','wehrgang'],s:3},
 ausguck:{h:9,k:{knochen:3,fleisch:5,fell:3},braucht:'turm',s:3},
 // Balken vor dem Tor, Wassereimer an der Wand, Seitentor auf der Rueckseite fuer Ausfaelle
 riegel:{h:3,k:{knochen:2,fleisch:2},braucht:'tor'},
 eimer:{h:3,k:{fell:3},braucht:'palisade'},
 pforte:{h:6,k:{fell:3,knochen:4},braucht:'palisade',s:1},
 // V22 (wehranlagen.js): Schnur mit Knochen weit draussen, Stamm am Seil vor dem Tor, Bruecke ueber den Graben, Wasser darin, Staemme unter der Krone
 schnur:{h:3,k:{fell:2,knochen:4}},
 pendel:{h:7,k:{fell:4,knochen:2,fleisch:4},braucht:'tor',s:1},
 bruecke:{h:9,k:{fell:5,knochen:4,fleisch:5},braucht:['tor','graben'],s:2},
 wassergraben:{h:12,k:{knochen:5,fleisch:9},braucht:'graben',s:2},
 rollen:{h:8,k:{fell:4,fleisch:7},braucht:'wehrgang',s:2}};
// So viel eines Stosses kommt am Tor mit Balken an; so breit ist das halbe Seitentor; Abschnitt, in dem es sitzt
export const RIEGEL=.6,PFORTE=.62,pf=p=>Math.round(p.n/2);
// das erste Teil, das vorher stehen muss und noch fehlt. Tor, Turm und Eimer brauchen nicht den ganzen Ring, nur das Stueck, an dem sie stehen
const REICHT={tor:w=>steht(w,0),turm:w=>steht(w,1),eimer:w=>w.z.some(x=>x>0)};
export const fehlt=(w,t)=>[].concat(BAU[t].braucht||[]).find(x=>!w.hat[x]&&!(x==='palisade'&&REICHT[t]?.(w)))||null;
// ki: Lager eines Stamms, den niemand am Bildschirm fuehrt
export const RING={clan:{r:22.5,n:24},sonst:{r:16.5,n:18},ki:{r:18,n:20}};
// halbe Breite der Oeffnung; Hecke und Graben: Abstand der Mitte vom Ring und halbe Breite
export const TOR=1.55,HECKE={ab:1.75,b:.5},GRABEN={ab:3.75,b:.9,tief:.95},SPIESS={ab:5.35,b:.45};
// Was Holz aushaelt, in Schadenspunkten
export const FEST={palisade:430,tor:340,bruecke:280};
// So viel eines Hiebs kommt an: Der Erdwall stuetzt die Pfaehle, gegen Stein hilft fast nur die Keule
export const STEIN={keule:.75,axt:.3,speer:.12},ERDE=.65;
const wucht=(w,i,wa)=>w.m?.[i]?STEIN[wa]??.3:w.e?.[i]?ERDE:1;
const FLICK=.030,GLUT={an:.12,weg:.030,brand:.020,regen:.22,weiter:.018};
import {ring} from './gross.js';
const PI2=Math.PI*2,kl=(x,a,b)=>Math.max(a,Math.min(b,x)),dw=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),hyp=Math.hypot;

// v5: der Ring waechst mit dem Lager (gross.js)
export const platz=(id,x,z,tor,v5=null,ki=false)=>{const g=grundId(id),l=lage(id),m=ki?RING.ki:v5?ring(v5,g):RING[g]||RING.sonst,r=m.r+l*VOR.ab;return{id,x,z,tor,r,n:l?Math.round(m.n*r/m.r):m.n}};
// aus dem Speicher: Luecken in Listen sind dort null, alten Staenden fehlen die neuen Listen
export const LISTEN=['z','d','e','m','s','l'];
export function glatt(w){for(const k of LISTEN)w[k]=Array.from(w[k]||[],x=>x??undefined);w.br??={};if(w.u&&!Object.keys(w.u).length)delete w.u;return w}
// Das Lager ist gewachsen: dieselbe Wand steht weiter aussen, jeder neue Abschnitt uebernimmt den Zustand an seiner Richtung
export function versetze(w,n0,n1){/* laufender Teilbau: dieselbe Zuordnung wie bei den Listen, sonst blieben Luecken */for(const k of['L','da'])if(w.bau?.[k]){const A=new Set(w.bau[k]),R=w.bau.t==='graben'?Array.from({length:n1-1},(_,i)=>i+1):folge(n1);w.bau[k]=R.filter(i=>A.has(Math.round(i*n0/n1)%n0))}for(const k of LISTEN){const A=w[k]||[];w[k]=A.length?Array.from({length:n1},(_,i)=>A[Math.round(i*n0/n1)%n0]):[]}w.g=w.g?Math.min(n1-1,Math.round(w.g*(n1-1)/(n0-1))):0;w.br={};delete w.alt;delete w.u}
export const winkel=(p,i)=>p.tor+i*PI2/p.n;
export const punkt=(p,w,r)=>[p.x+Math.sin(w)*r,p.z+Math.cos(w)*r];
export const richtung=(p,x,z)=>Math.atan2(x-p.x,z-p.z);
export const abschnitt=(p,x,z)=>{const i=Math.round(dw(p.tor,richtung(p,x,z))/(PI2/p.n));return(i%p.n+p.n)%p.n};
export const abstand=(p,x,z)=>hyp(x-p.x,z-p.z);
// Reihenfolge beim Bauen: vom Tor aus nach beiden Seiten
export const folge=n=>Array.from({length:n},(_,k)=>k?(k%2?(k+1)/2:n-k/2):0);

export const neu=()=>({hat:{},bau:null,z:[],t:1,d:[],g:0,br:{},e:[],m:[],s:[],l:[]});
// mal: Laenge des Rings gegen den kleinsten; Tor und Turm kosten immer gleich viel
const laenge=(id,t,n)=>/tor|turm|ausguck|riegel|eimer|pforte|schnur|pendel|bruecke|rollen/.test(t)||!n?1:n/(RING[grundId(id)]||RING.sonst).n;
// w: Stand des Rings. Was schon stueckweise steht, kostet nicht noch einmal
const rest=(w,t,n)=>w&&n&&(LISTE[t]||t==='graben')?(t==='graben'?n-1-(w.g||0):offen(w,t,n).length)/(t==='graben'?n-1:n):1;
export const preis=(id,t,n=0,w=null)=>Object.fromEntries(Object.entries(BAU[t].k).map(([a,k])=>[a,Math.max(1,Math.round(k*(grundId(id)==='clan'?1:.65)*laenge(id,t,n)*rest(w,t,n)))]));
export const stunden=(id,t,n=0)=>BAU[t].h*(grundId(id)==='clan'?1:.7)*laenge(id,t,n);
// null: geht, sonst der Grund
// stufe: die Lagerstufe
export const grund=(w,t,stufe=99)=>w.hat[t]?'steht':w.bau?.t===t?'laeuft':(BAU[t].s||0)>stufe?'stufe':w.bau?'anderes':fehlt(w,t)?'braucht':null;
export function beginne(w,t){if(grund(w,t))return false;w.bau={t,h:0};const k=LISTE[t];if(k){if(!w[k]?.some(x=>x!==undefined))w[k]=[];else w.bau.L=null}if(t==='graben'){w.g||=0;if(w.g)w.bau.von=w.g}return true}
// ---------- Stueckweise bauen ----------
// w.bau.L: diese Abschnitte der Reihe nach, sonst rundum. Eine Liste je Teil, der Graben waechst vom Tor aus am Stueck (w.g, w.bau.von und bis)
export const LISTE={palisade:'z',hecke:'d',spiesse:'s',erdwall:'e',wehrgang:'l',mauer:'m'},STUECKE=[...Object.keys(LISTE),'graben'];
const hatSt=(w,t,i)=>t==='palisade'?steht(w,i):!!(w[LISTE[t]]?.[i]>0);
const offen=(w,t,n)=>folge(n).filter(i=>!hatSt(w,t,i));
// Geht Teil t an Abschnitt i? Vor dem Seitentor bleibt der Weg frei
export function stueck(p,w,t,i){
 if(t==='graben')return i>(w.g||0)&&i<p.n;if(hatSt(w,t,i)||w.hat.pforte&&i===pf(p)&&/[dsel]/.test(LISTE[t]))return false;
 return t==='erdwall'||t==='mauer'?steht(w,i):t==='wehrgang'?!!w.e?.[i]&&steht(w,i):true}
// Welche der gewaehlten Abschnitte gehen; beim Graben nur die, die lueckenlos anschliessen
export function stuecke(p,w,t,L){if(t!=='graben')return L.filter(i=>stueck(p,w,t,i));const S=new Set(L),A=[];for(let i=(w.g||0)+1;i<p.n&&S.has(i);i++)A.push(i);return A}
// Einzeln ist es etwas teurer als am Stueck
export function preisStueck(id,t,n,m){const P=Object.entries(BAU[t].k).map(([a,k])=>[a,k*(grundId(id)==='clan'?1:.65)*laenge(id,t,n)*m/n*1.15]),L=P.map(([a,x])=>[a,Math.round(x)]).filter(q=>q[1]>0);return Object.fromEntries(L.length?L:[[P.sort((a,b)=>b[1]-a[1])[0][0],1]])}
export function beginneStueck(p,w,t,L){L=stuecke(p,w,t,L);if(w.bau||!L.length)return null;w.bau={t,h:0,L};if(LISTE[t])w[LISTE[t]]??=[];return L}
// Steht Teil t jetzt rundum?
export const rundum=(p,w,t)=>t==='graben'?w.g>=p.n-1:folge(p.n).every(i=>w[LISTE[t]]?.[i]!==undefined||w.hat.pforte&&i===pf(p)&&/[dsel]/.test(LISTE[t]));
function pruefe(p,w){for(const t of STUECKE)if(rundum(p,w,t))w.hat[t]=1;else delete w.hat[t]}
// Abschnitte abreissen: alles, was dort steht. Das Tor geht mit seinem Abschnitt
export function reisse(p,w,L){
 let n=0;for(const i of L){let da=0;for(const k of LISTEN)if(w[k]?.[i]!==undefined){w[k][i]=undefined;da=1}if(!da)continue;n++;for(const k of['br','alt','ru','u'])if(w[k])delete w[k][i];
  if(!i)for(const t of['tor','riegel','torhaus','pendel','bruecke'])delete w.hat[t];if(i===pf(p))delete w.hat.pforte;if(i===1){delete w.hat.turm;delete w.hat.ausguck}}
 if(n){pruefe(p,w);if(!w.hat.wehrgang)delete w.hat.torhaus;if(!w.hat.graben){delete w.hat.bruecke;delete w.hat.wassergraben;w.bo=0}if(!w.z.some(x=>x>0))delete w.hat.eimer}return n}
const feld=(id,n)=>n||(RING[grundId(id)]||RING.sonst).n;
export const anteil=(id,w,n=0)=>{const b=w.bau;if(!b)return 0;const m=b.L?b.L.length/feld(id,n):b.von?1-b.von/(feld(id,n)-1):1;return kl(b.h/(stunden(id,b.t,n)*Math.max(m,1e-6)),0,1)};
// h Stunden Arbeit; liefert das fertige Teil oder null
export function baue(p,w,h){
 const b=w.bau;if(!b)return null;if(b.L===null)b.L=offen(w,b.t,p.n);b.h+=h;const einzeln=!!b.L,F=b.L||folge(p.n),q=anteil(p.id,w,p.n),k=Math.floor(q*F.length+1e-9);
 // einzeln: Was zerschlagen war, wird neu gesetzt, aber nur einmal je Auftrag
 const setz=(A,i)=>{if(!einzeln)A[i]??=1;else if(!(b.da??=[]).includes(i)){b.da.push(i);if(!(A[i]>0)){A[i]=1;if(A===w.z&&w.ru)delete w.ru[i]}}};
 if(b.t==='palisade')for(let i=0;i<k;i++)setz(w.z,F[i]);
 if(b.t==='hecke')for(let i=0;i<k;i++)setz(w.d,F[i]);
 if(b.t==='graben')w.g=Math.max(w.g||0,einzeln?k&&F[k-1]:Math.min(p.n-1,(b.von||0)+Math.floor(q*(p.n-(b.von||0))+1e-9)));
 if(b.t==='spiesse')for(let i=0;i<k;i++)setz(w.s,F[i]);
 if(b.t==='erdwall')for(let i=0;i<k;i++)w.e[F[i]]=1;
 if(b.t==='wehrgang')for(let i=0;i<k;i++)w.l[F[i]]=1;
 // Stein um Stein: Jeder Abschnitt wird fuer sich ersetzt, der Rest bleibt solange aus Holz
 if(b.t==='mauer')for(let i=0;i<k;i++){const j=F[i];if(w.m[j])continue;w.m[j]=1;w.z[j]=1;delete w.br[j];if(w.ru)delete w.ru[j]}
 if(w.hat.pforte||b.t==='pforte'&&q>=1)tuerfrei(p,w);
 if(q<1)return null;
 w.bau=null;if(einzeln){const alt=w.hat[b.t];if(rundum(p,w,b.t))w.hat[b.t]=1;return w.hat[b.t]&&!alt?b.t:'stueck'}
 w.hat[b.t]=1;if(b.t==='tor')w.t=1;if(EIN[b.t])w[EIN[b.t]]=1;if(b.t==='rollen')w.rp=1;return b.t}
// Vor und hinter dem Seitentor bleibt der Weg frei: dort weder Hecke noch Spiesse noch Erdwall
export function tuerfrei(p,w){const i=pf(p);for(const k of['d','s','e','l'])if(w[k]?.length>i)w[k][i]=undefined}
// Ausbessern: h Stunden mal Leute, zuerst das Tor, dann das Schlechteste. menge: gleich so viel Zustand (der Spieler). Liefert, was sich geaendert hat
export function bessere(w,h,leute,menge=h*leute*FLICK){
 // [Liste, Stelle, Rang, Aufwand]; Stein zu setzen dauert doppelt so lange
 let was=0;const L=[];if(w.hat.tor&&w.t<1)L.push([w,'t',w.t-1,1]);w.z.forEach((x,i)=>{if(x<1&&!w.br[i])L.push([w.z,i,x,w.m?.[i]?2:1])});for(const A of[w.d,w.s||[]])A.forEach((x,i)=>{if(x<1)L.push([A,i,x+1,1])});for(const t in EIN)if(hatE(w,t)&&(w[EIN[t]]??1)<1)L.push([w,EIN[t],w[EIN[t]]+(t==='bruecke'?-.5:.5),1]);
 L.sort((a,b)=>a[2]-b[2]);
 for(const[A,i,,q]of L){if(menge<=1e-9)break;const alt=A[i],n=Math.min(1-alt,menge/q);menge-=n*q;was+=n;A[i]=alt+n;if(A===w.z&&w.ru?.[i]&&A[i]>.99)delete w.ru[i]}
 return was}
export const flicke=(w,i,n)=>{if(i===0&&w.hat.tor){if(w.t<1)w.t=Math.min(1,w.t+n);else if(w.hat.bruecke&&w.b<1)w.b=Math.min(1,w.b+n)}else if(w.z[i]!==undefined)w.z[i]=Math.min(1,w.z[i]+n)};
export const heil=w=>{const L=[...w.z.filter(x=>x!==undefined),...w.hat.tor?[w.t]:[]];return L.length?L.reduce((a,b)=>a+b,0)/L.length:1};
// Steht dort Holz im Weg? auf: das Tor ist gerade offen
export const steht=(w,i)=>(w.z[i]??0)>0;
export const torZu=(w,auf)=>!!w.hat.tor&&w.t>0&&!auf&&steht(w,0);
export const luecke=(w,i,auf)=>i===0?!torZu(w,auf):!steht(w,i);
export const umzaeunt=(p,w)=>w.z.length>0&&w.z.filter(x=>x!==undefined).length>=p.n;
// ein Hieb auf Abschnitt i (0: das Tor) mit der Waffe wa. Liefert true, wenn das Holz oder der Stein gerade nachgibt
export function hieb(w,i,n,wa){
 if(i===0){if(!(w.t>0))return false;/* vor dem Tor steht die hochgezogene Bruecke */if(w.hat.bruecke&&w.bo&&(w.b??1)>0){w.b=Math.max(0,(w.b??1)-n/FEST.bruecke);return false}w.t=Math.max(0,w.t-n*(w.hat.riegel?RIEGEL:1)/FEST.tor);if(w.t===0)delete w.br[0];return w.t===0}
 if(!(w.z[i]>0))return false;w.z[i]=Math.max(0,w.z[i]-n*wucht(w,i,wa)/FEST.palisade);if(w.z[i]===0)delete w.br[i];return w.z[i]===0}

// ---------- Feuer ----------
// pech: haftet und brennt gleich hell, auch am Tor. Stein brennt nie
export const zuende=(w,i,pech=false)=>{if(!steht(w,i)||w.br[i]>=(pech?.5:0)||(i===0?!pech||!w.hat.tor||!(w.t>0):w.m?.[i]))return false;w.br[i]=pech?.5:.12;return true};
// dt Sekunden; regen 0..1. Liefert die Abschnitte, die eben zusammengebrochen sind
export function brenne(p,w,dt,regen=0,los=Math.random){
 const aus=[];
 for(const k in w.br){const i=+k;let g=w.br[i];w.alt??={};const a=w.alt[i]=(w.alt[i]||0)+dt;
  g+=(a<16?GLUT.an:-GLUT.weg)*dt-regen*GLUT.regen*dt;
  if(g<=0){delete w.br[i];delete w.alt[i];continue}
  w.br[i]=Math.min(1,g);
  if(!i&&w.hat.bruecke&&w.bo&&(w.b??1)>0){w.b=Math.max(0,(w.b??1)-GLUT.brand*w.br[0]*dt);continue}
  if(!i){w.t=Math.max(0,w.t-GLUT.brand*w.br[0]*dt);if(w.t===0){aus.push(0);delete w.br[0];delete w.alt[0]}continue}
  w.z[i]=Math.max(0,w.z[i]-GLUT.brand*(w.e?.[i]?.6:1)*w.br[i]*dt);(w.ru??={})[i]=Math.min(1,(w.ru[i]||0)+w.br[i]*dt*.05);
  if(w.z[i]===0){aus.push(i);delete w.br[i];delete w.alt[i];continue}
  if(g>.7&&regen<.2&&los()<GLUT.weiter*(w.hat.eimer?.3:1)*dt)zuende(w,(i+(los()<.5?1:p.n-1))%p.n)}
 return aus}
// Untergraben: n Handgriffe Erde an Abschnitt i. Unter Stein liegt mehr, ein Erdwall rutscht nach. true: Er sackt weg
export const GRABE={holz:1/12,erde:1/16,stein:1/22};
export function untergrabe(w,i,n=1){if(i===0||!steht(w,i))return false;w.u??={};/* durch den Graben laeuft Wasser nach */if(w.hat.wassergraben)n*=.35;w.u[i]=Math.min(1,(w.u[i]||0)+n*GRABE[w.m?.[i]?'stein':w.e?.[i]?'erde':'holz']);if(w.u[i]<.999)return false;delete w.u[i];delete w.br[i];w.z[i]=0;return true}
export function loesche(w,i,n=.5){if(!w.br[i])return false;w.br[i]-=n;if(w.br[i]<=0){delete w.br[i];if(w.alt)delete w.alt[i]}return true}

// ---------- Gerechnete Kaempfe ----------
// Wie viel die Anlage hilft, 0..etwa .44; ein Vorwall zaehlt in befestigung.js zu einem Drittel dazu
export function wert(p,w){
 if(!w)return 0;const s=w.z.reduce((a,b)=>a+(b>0?b:0),0)/p.n,q=s*(w.hat.tor?.45+.55*w.t:.45),d=w.d.reduce((a,b)=>a+(b||0),0)/p.n;
 const mit=A=>(A||[]).reduce((a,x,i)=>a+(x&&w.z[i]>0?w.z[i]:0),0)/p.n,sp=(w.s||[]).reduce((a,b)=>a+(b||0),0)/p.n;
 return .17*q+.04*d+.05*(w.hat.graben?1:(w.g||0)/p.n)+.05*(w.hat.turm?1:0)+.025*mit(w.e)+.035*mit(w.m)+.015*sp+.035*mit(w.l)+.02*(w.hat.torhaus&&w.t>0?1:0)+.01*(w.hat.riegel&&w.t>0?1:0)+.01*(w.hat.eimer?1:0)+.01*(w.hat.pforte?1:0)
  +.02*(w.hat.bruecke?w.b??1:0)+.02*(w.hat.wassergraben?1:0)+.0125*(w.hat.rollen?(w.ro??1)+(w.rp??1):0)+.015*(w.hat.pendel?w.pe??1:0)+.005*(w.hat.schnur?1:0)}
// Spuren eines Kampfs, den niemand gesehen hat. los: Zufall 0..1
export function spuren(p,w,verloren,los){
 if(!w)return;if(w.hat.tor)w.t=verloren?0:Math.max(.1,w.t-.2-.5*los());
 for(let k=0;k<(verloren?3:1+Math.floor(los()*2));k++){const i=1+Math.floor(los()*(p.n-1));if(w.z[i]>0)w.z[i]=Math.max(verloren?0:.1,w.z[i]-.3-.6*los());if(w.d[i]>0)w.d[i]=Math.max(0,w.d[i]-.5);if(w.s?.[i]>0)w.s[i]=Math.max(0,w.s[i]-.5)}
 for(const t in EIN)if(hatE(w,t))w[EIN[t]]=Math.max(0,Math.round(((w[EIN[t]]??1)-(verloren?.5:.2)-.4*los())*100)/100)}

// ---------- Wege ----------
// bremst: 0..1, so viel Tempo bleibt; sticht: Schaden je Sekunde; tief: so weit steht man unter dem Rand
export function gelaende(p,w,x,z){
 const d=abstand(p,x,z)-p.r;if(d<.9||d>6)return null;
 const quer=Math.abs(dw(p.tor,richtung(p,x,z)))*p.r,nass=w.hat.wassergraben;if(quer<TOR+.5){const t=w.hat.bruecke&&!ueber(p,w,x,z)?grabenTief(p,w,x,z):0;return t>.2?{bremst:nass?.28:.42,sticht:0,tief:t,i:0,nass}:null}
 const i=abschnitt(p,x,z),e=Math.abs(d-HECKE.ab),k=w.d[i]||0;
 if(k>.05&&e<HECKE.b)return{bremst:1-.68*k,sticht:5*k,tief:0,i};
 const sp=w.s?.[i]||0;if(sp>.05&&Math.abs(d-SPIESS.ab)<SPIESS.b)return{bremst:1-.5*sp,sticht:7*sp,tief:0,i,spiess:1};
 const t=grabenTief(p,w,x,z);return t>.2?{bremst:nass?.28:.42,sticht:0,tief:t,i,nass}:null}
// Bogen des Grabens [Anfang, Ende] ab der Torrichtung, im Bogenmass; vor dem Tor bleibt ein Damm
// Mit Zugbruecke geht er ganz herum
export const rundherum=(p,w)=>!!w.hat?.bruecke&&w.g>=p.n-1;
// liegt dort gerade die Bruecke?
export const ueber=(p,w,x,z)=>!!w.hat.bruecke&&!w.bo&&Math.abs(Math.sin(dw(p.tor,richtung(p,x,z))))*abstand(p,x,z)<1.40&&Math.cos(dw(p.tor,richtung(p,x,z)))>0;
export function grabenBogen(p,w){if(!w?.g)return null;if(rundherum(p,w))return[0,PI2];const s=PI2/p.n,a=(TOR+.5)/p.r;return w.g>=p.n-1?[a,PI2-a]:[s*.5,s*(w.g+.5)]}
export function grabenTief(p,w,x,z){
 const f=Math.abs(abstand(p,x,z)-p.r-GRABEN.ab);if(f>=GRABEN.b||!w?.g)return 0;const[a,b]=grabenBogen(p,w),q=((richtung(p,x,z)-p.tor)%PI2+PI2)%PI2,e=rundherum(p,w)?9:Math.min(q-a,b-q)*(p.r+GRABEN.ab);
 return e<=0?0:GRABEN.tief*Math.min(1,(GRABEN.b-f)/.42)*Math.min(1,e/.8)}
// zertretene Erde: Kreise [x,z,r] fuer die Bodenmaske, nur wo schon gebaut ist
// Erdwall innen hinter den Pfaehlen: Krone 1 m hoch, laeuft zum Lager und zu den Enden hin aus
export const ERDWALL={hoch:1,krone:1.25,fuss:2.75},GANG={hoch:1.45,krone:1.5,fuss:3.05};
// Liegt auf Abschnitt i ein begehbarer Wehrgang?
export const gang=(w,i)=>!!(w.l?.[i]&&w.e?.[i]&&steht(w,i));
export function erdHoehe(p,w,x,z){
 if(!w.e?.length)return 0;const d=p.r-abstand(p,x,z);if(d<.05||d>GANG.fuss)return 0;
 const a=Math.atan2(x-p.x,z-p.z),b=2*Math.PI/p.n;let q=(a-p.tor)/b;q-=Math.round(q/p.n)*p.n;const k=Math.round(q),i=(k+p.n)%p.n,f=q-k,m=j=>w.e[(j+p.n)%p.n]&&steht(w,(j+p.n)%p.n)?1:0;if(!m(i))return 0;
 // hinter einer halb zerschlagenen Wand rutscht er ab, die Bohlen eines Wehrgangs halten ihn
 const form=j=>{const g=gang(w,j),F=g?GANG:ERDWALL,s=d<F.krone?1:d>F.fuss?0:1-(d-F.krone)/(F.fuss-F.krone);return F.hoch*(g?1:Math.min(1,.4+w.z[j]*1.2))*s*s*(3-2*s)};
 const l=b*p.r,links=m(i-1)?9:(f+.5)*l,rechts=m(i+1)?9:(.5-f)*l,tor=Math.abs(q)*l-TOR-.55,e=Math.max(0,Math.min(1,Math.min(links,rechts,tor)/1.3));
 let h=form(i);const n=(i+Math.sign(f)+p.n)%p.n;if(m(n)&&gang(w,n)!==gang(w,i))h+=(form(n)-h)/2*(1-Math.min(1,(.5-Math.abs(f))*l/.7));return h*e*e*(3-2*e)}
// Was Fuesse an dieser Stelle tiefer (Graben) oder hoeher (Erdwall, unter 0) stehen als das Gelaende
export const relief=(p,w,x,z)=>(w.hat?.bruecke&&ueber(p,w,x,z)?0:grabenTief(p,w,x,z))-erdHoehe(p,w,x,z);
export function kahl(p,w){
 const L=[];for(let i=0;i<p.n;i++){const h=w.d[i]!==undefined,g=w.g&&(i===0?w.g>=p.n-1:i<=w.g),z=w.z[i]!==undefined,sp=w.s?.[i]!==undefined;if(!h&&!g&&!z&&!sp)continue;
  for(const q of[-.33,0,.33]){const a=winkel(p,i)+q*PI2/p.n;if(g)L.push([...punkt(p,a,p.r+GRABEN.ab-.3),1.1]);if(h)L.push([...punkt(p,a,p.r+HECKE.ab-.2),.5]);if(z)L.push([...punkt(p,a,p.r),-.4]);if(sp)L.push([...punkt(p,a,p.r+SPIESS.ab),.4])}}
 // Eimer und Seitentor sollen nicht im hohen Gras verschwinden
 if(w.hat.eimer)for(const a of eimerOrte(p))L.push([...punkt(p,a,p.r-(w.e?.length?3.5:1.1)),.95]);
 if(w.hat.pforte)for(const e of[-2.3,-1.1,1.1,2.3])L.push([...punkt(p,winkel(p,pf(p)),p.r+e),.75]);
 return L}
export const eimerOrte=p=>[p.tor-3.1/p.r,p.tor+2.15,p.tor-2.15];
// Kreuzt die Strecke a-b stehendes Holz? Fuer Schusslinien
export function quer(p,w,ax,az,bx,bz,auf){
 const dx=bx-ax,dz=bz-az,ex=ax-p.x,ez=az-p.z,A=dx*dx+dz*dz;if(A<1e-9)return null;
 const B=ex*dx+ez*dz,D=B*B-A*(ex*ex+ez*ez-p.r*p.r);if(D<0)return null;const q=Math.sqrt(D);
 for(const t of[(-B-q)/A,(-B+q)/A])if(t>=0&&t<=1){const x=ax+dx*t,z=az+dz*t,i=abschnitt(p,x,z);
  if(!steht(w,i))continue;if(i===0&&Math.abs(dw(p.tor,richtung(p,x,z)))*p.r<TOR&&!torZu(w,auf))continue;return{t,x,z,i}}
 return null}
// Naechster Wegpunkt [x,z] von a nach b um den Ring herum oder durch Tor und Luecken; null: geradeaus ist es frei (oder es gibt keinen Weg hinein)
// freund: fuer ihn geht das Tor auf
// torzu: gerade macht auch Freunden niemand das Haupttor auf
export function umweg(p,w,ax,az,bx,bz,freund,auf,torzu=false){
 if(!w||!w.z.some(x=>x>0))return null;
 const da=abstand(p,ax,az),db=abstand(p,bx,bz),R=p.r,ai=da<R,bi=db<R,breit=w.s?.some(x=>x>0)?6:w.g?5.2:w.d.some(x=>x>0)?2.9:1.7;
 const offen=freund&&w.hat.tor&&!torzu?true:auf,frei=i=>i===0?luecke(w,0,offen):!steht(w,i)||freund&&w.hat.pforte&&i===pf(p);
 if(ai&&bi)return null;
 if(ai===bi){// beide draussen: am Ring vorbei. Wer noch im Durchgang steht, geht erst ganz hinaus
  if(da<R+breit-.2)for(let i=0;i<p.n;i++)if(frei(i)){const v=winkel(p,i);if(Math.abs(dw(v,richtung(p,ax,az)))*da<1.35)return punkt(p,v,R+breit+.3)}
  const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz||1,t=kl(-((ax-p.x)*dx+(az-p.z)*dz)/l,0,1),nah=hyp(ax+dx*t-p.x,az+dz*t-p.z);
  if(nah>R+breit-.4||nah>=Math.min(da,db)-.01&&!quer(p,w,ax,az,bx,bz,offen))return null;
  return bogen(p,ax,az,bx,bz,R+breit+.8)}
 // nur die Luecken zaehlen, durch die man wirklich kommt
 let b=null,bd=1e9;
 for(let i=0;i<p.n;i++){if(!frei(i))continue;const[x,z]=punkt(p,winkel(p,i),R),d=hyp(x-ax,z-az)+hyp(x-bx,z-bz);if(d<bd){bd=d;b=i}}
 if(b===null)return null;
 const v=winkel(p,b),innen=punkt(p,v,R-1.5),aussen=punkt(p,v,R+breit),seit=Math.abs(dw(v,richtung(p,ax,az)))*da,gang=seit<1.15&&da>R-1.9&&da<R+breit+.6;
 if(ai)return gang?aussen:innen;
 if(gang)return innen;
 const t=quer(p,w,ax,az,...aussen,offen);
 return t||Math.abs(dw(v,richtung(p,ax,az)))>.6?bogen(p,ax,az,...aussen,R+breit+.4):aussen}
// Mehrere Ringe um dieselbe Mitte, L=[{p,w,freund,auf}] mit dem aeussersten zuerst: Der Weg durch den einen ist das Ziel fuer den naechsten
export function umwegAlle(L,ax,az,bx,bz){let t=null;for(const s of L){const u=umweg(s.p,s.w,ax,az,bx,bz,s.freund,s.auf);if(u){t=u;[bx,bz]=u}}return t}
// am Kreis mit Halbmesser R entlang auf b zu
function bogen(p,ax,az,bx,bz,R){
 const a=richtung(p,ax,az),g=dw(a,richtung(p,bx,bz)),da=abstand(p,ax,az),db=abstand(p,bx,bz),ta=da>R?Math.acos(R/da):0,tb=db>R?Math.acos(R/db):0;
 if(Math.abs(g)<=ta+tb+.02&&Math.abs(g)<1.5)return[bx,bz];
 return punkt(p,a+Math.sign(g||1)*Math.max(.32,ta+.12),R+.3)}
// Welchen Abschnitt nimmt sich jemand vor, der hinein will? los 0..1
export function vorhaben(p,w,x,z,los){
 const da=abschnitt(p,x,z),tor=w.hat.graben?.86:.6;
 if(los<tor&&w.hat.tor)return 0;
 // sonst das schwaechste Stueck in der Naehe; vor dem Tor selbst das daneben
 let b=0,bw=1e9;for(const k of[0,1,-1,2,-2,3,-3]){const i=((da+k)%p.n+p.n)%p.n;if(i===0||!(w.z[i]>0))continue;const q=w.z[i]+Math.abs(k)*.12;if(q<bw){bw=q;b=i}}
 return b}
