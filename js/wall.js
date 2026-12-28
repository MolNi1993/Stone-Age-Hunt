// Befestigungen: reine Rechnung ohne three.js, laeuft auch in node. Formen: wallform.js, Spiel: befestigung.js
//
// Ein Platz p={id,x,z,tor,r,n}: Ring mit Halbmesser r in n gleichen Abschnitten. Abschnitt 0 liegt in Richtung tor und hat in der Mitte die Oeffnung.
// Stand w (v5.wall[id]): hat {teil:1}, bau {t,h} was gerade entsteht und wie viele Stunden schon drin stecken,
// z[i] Zustand der Palisade 0..1 (fehlt: noch nicht gebaut), t Zustand des Tors, d[i] Zustand der Hecke, g so viele Abschnitte Graben, br {i:Glut 0..1}
export const TEILE=['hecke','palisade','tor','graben','turm'];
// h: Arbeitsstunden fuer sechs Leute, k: Preis fuer das grosse Lager; eine Siedlung ist kleiner
export const BAU={
 hecke:{h:5,k:{knochen:2,fleisch:3}},
 palisade:{h:15,k:{fleisch:8,fell:2,knochen:4}},
 tor:{h:4,k:{fell:2,knochen:3},braucht:'palisade'},
 graben:{h:11,k:{knochen:5,fleisch:6}},
 turm:{h:8,k:{fell:3,knochen:3,fleisch:4},braucht:'palisade'}};
export const RING={clan:{r:22.5,n:24},sonst:{r:16.5,n:18}};
// halbe Breite der Oeffnung; Hecke und Graben: Abstand der Mitte vom Ring und halbe Breite
export const TOR=1.55,HECKE={ab:1.75,b:.5},GRABEN={ab:3.75,b:.9,tief:.95};
// Was Holz aushaelt, in Schadenspunkten
export const FEST={palisade:430,tor:340};
const FLICK=.030,GLUT={an:.12,weg:.030,brand:.020,regen:.22,weiter:.018};
import {ring} from './gross.js';
const PI2=Math.PI*2,kl=(x,a,b)=>Math.max(a,Math.min(b,x)),dw=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),hyp=Math.hypot;

// v5: der Ring waechst mit dem Lager (gross.js)
export const platz=(id,x,z,tor,v5=null)=>({id,x,z,tor,...v5?ring(v5,id):RING[id]||RING.sonst});
// Das Lager ist gewachsen: dieselbe Wand steht weiter aussen, jeder neue Abschnitt uebernimmt den Zustand an seiner Richtung
export function versetze(w,n0,n1){const um=A=>A.length?Array.from({length:n1},(_,i)=>A[Math.round(i*n0/n1)%n0]):A;w.z=um(Array.from({length:w.z.length?n0:0},(_,i)=>w.z[i]));w.d=um(Array.from({length:w.d.length?n0:0},(_,i)=>w.d[i]));w.g=w.g?Math.min(n1-1,Math.round(w.g*(n1-1)/(n0-1))):0;w.br={};if(w.alt)delete w.alt}
export const winkel=(p,i)=>p.tor+i*PI2/p.n;
export const punkt=(p,w,r)=>[p.x+Math.sin(w)*r,p.z+Math.cos(w)*r];
export const richtung=(p,x,z)=>Math.atan2(x-p.x,z-p.z);
export const abschnitt=(p,x,z)=>{const i=Math.round(dw(p.tor,richtung(p,x,z))/(PI2/p.n));return(i%p.n+p.n)%p.n};
export const abstand=(p,x,z)=>hyp(x-p.x,z-p.z);
// Reihenfolge beim Bauen: vom Tor aus nach beiden Seiten
export const folge=n=>Array.from({length:n},(_,k)=>k?(k%2?(k+1)/2:n-k/2):0);

export const neu=()=>({hat:{},bau:null,z:[],t:1,d:[],g:0,br:{}});
// mal: Laenge des Rings gegen den kleinsten; Tor und Turm kosten immer gleich viel
const laenge=(id,t,n)=>/tor|turm/.test(t)||!n?1:n/(RING[id]||RING.sonst).n;
export const preis=(id,t,n=0)=>Object.fromEntries(Object.entries(BAU[t].k).map(([a,k])=>[a,Math.max(1,Math.round(k*(id==='clan'?1:.65)*laenge(id,t,n)))]));
export const stunden=(id,t,n=0)=>BAU[t].h*(id==='clan'?1:.7)*laenge(id,t,n);
// null: geht, sonst der Grund
export const grund=(w,t)=>w.hat[t]?'steht':w.bau?.t===t?'laeuft':w.bau?'anderes':BAU[t].braucht&&!w.hat[BAU[t].braucht]?'braucht':null;
export function beginne(w,t){if(grund(w,t))return false;w.bau={t,h:0};if(t==='palisade')w.z=[];if(t==='hecke')w.d=[];if(t==='graben')w.g=0;return true}
export const anteil=(id,w,n=0)=>w.bau?kl(w.bau.h/stunden(id,w.bau.t,n),0,1):0;
// h Stunden Arbeit; liefert das fertige Teil oder null
export function baue(p,w,h){
 const b=w.bau;if(!b)return null;b.h+=h;const q=anteil(p.id,w,p.n),k=Math.floor(q*p.n+1e-9),F=folge(p.n);
 if(b.t==='palisade')for(let i=0;i<k;i++)w.z[F[i]]??=1;
 if(b.t==='hecke')for(let i=0;i<k;i++)w.d[F[i]]??=1;
 if(b.t==='graben')w.g=Math.max(w.g,Math.min(p.n-1,k));
 if(q<1)return null;
 w.hat[b.t]=1;if(b.t==='tor')w.t=1;w.bau=null;return b.t}
// Ausbessern: h Stunden mal Leute, zuerst das Tor, dann das Schlechteste. menge: gleich so viel Zustand (der Spieler). Liefert, was sich geaendert hat
export function bessere(w,h,leute,menge=h*leute*FLICK){
 let was=0;const L=[];if(w.hat.tor&&w.t<1)L.push(['t',w.t-1]);w.z.forEach((x,i)=>{if(x<1&&!w.br[i])L.push([i,x])});w.d.forEach((x,i)=>{if(x<1)L.push(['d'+i,x+1])});
 L.sort((a,b)=>a[1]-b[1]);
 for(const[k]of L){if(menge<=1e-9)break;const alt=k==='t'?w.t:typeof k==='string'?w.d[+k.slice(1)]:w.z[k],n=Math.min(1-alt,menge);menge-=n;was+=n;if(k==='t')w.t=alt+n;else if(typeof k==='string')w.d[+k.slice(1)]=alt+n;else{w.z[k]=alt+n;if(w.ru?.[k]&&w.z[k]>.99)delete w.ru[k]}}
 return was}
export const flicke=(w,i,n)=>{if(i===0&&w.hat.tor)w.t=Math.min(1,w.t+n);else if(w.z[i]!==undefined)w.z[i]=Math.min(1,w.z[i]+n)};
export const heil=w=>{const L=[...w.z.filter(x=>x!==undefined),...w.hat.tor?[w.t]:[]];return L.length?L.reduce((a,b)=>a+b,0)/L.length:1};
// Steht dort Holz im Weg? auf: das Tor ist gerade offen
export const steht=(w,i)=>(w.z[i]??0)>0;
export const torZu=(w,auf)=>!!w.hat.tor&&w.t>0&&!auf&&steht(w,0);
export const luecke=(w,i,auf)=>i===0?!torZu(w,auf):!steht(w,i);
export const umzaeunt=(p,w)=>w.z.length>0&&w.z.filter(x=>x!==undefined).length>=p.n;
// ein Hieb auf Abschnitt i (0: das Tor). Liefert true, wenn das Holz gerade nachgibt
export function hieb(w,i,n){
 if(i===0){if(!(w.t>0))return false;w.t=Math.max(0,w.t-n/FEST.tor);return w.t===0}
 if(!(w.z[i]>0))return false;w.z[i]=Math.max(0,w.z[i]-n/FEST.palisade);if(w.z[i]===0)delete w.br[i];return w.z[i]===0}

// ---------- Feuer ----------
export const zuende=(w,i)=>{if(!steht(w,i)||w.br[i]||i===0)return false;w.br[i]=.12;return true};
// dt Sekunden; regen 0..1. Liefert die Abschnitte, die eben zusammengebrochen sind
export function brenne(p,w,dt,regen=0,los=Math.random){
 const aus=[];
 for(const k in w.br){const i=+k;let g=w.br[i];w.alt??={};const a=w.alt[i]=(w.alt[i]||0)+dt;
  g+=(a<16?GLUT.an:-GLUT.weg)*dt-regen*GLUT.regen*dt;
  if(g<=0){delete w.br[i];delete w.alt[i];continue}
  w.br[i]=Math.min(1,g);w.z[i]=Math.max(0,w.z[i]-GLUT.brand*w.br[i]*dt);(w.ru??={})[i]=Math.min(1,(w.ru[i]||0)+w.br[i]*dt*.05);
  if(w.z[i]===0){aus.push(i);delete w.br[i];delete w.alt[i];continue}
  if(g>.7&&regen<.2&&los()<GLUT.weiter*dt)zuende(w,(i+(los()<.5?1:p.n-1))%p.n)}
 return aus}
export function loesche(w,i,n=.5){if(!w.br[i])return false;w.br[i]-=n;if(w.br[i]<=0){delete w.br[i];if(w.alt)delete w.alt[i]}return true}

// ---------- Gerechnete Kaempfe ----------
// Wie viel die Anlage hilft, 0..etwa .31
export function wert(p,w){
 if(!w)return 0;const s=w.z.reduce((a,b)=>a+(b>0?b:0),0)/p.n,q=s*(w.hat.tor?.45+.55*w.t:.45),d=w.d.reduce((a,b)=>a+(b||0),0)/p.n;
 return .17*q+.04*d+.05*(w.hat.graben?1:0)+.05*(w.hat.turm?1:0)}
// Spuren eines Kampfs, den niemand gesehen hat. los: Zufall 0..1
export function spuren(p,w,verloren,los){
 if(!w)return;if(w.hat.tor)w.t=verloren?0:Math.max(.1,w.t-.2-.5*los());
 for(let k=0;k<(verloren?3:1+Math.floor(los()*2));k++){const i=1+Math.floor(los()*(p.n-1));if(w.z[i]>0)w.z[i]=Math.max(verloren?0:.1,w.z[i]-.3-.6*los());if(w.d[i]>0)w.d[i]=Math.max(0,w.d[i]-.5)}}

// ---------- Wege ----------
// bremst: 0..1, so viel Tempo bleibt; sticht: Schaden je Sekunde; tief: so weit steht man unter dem Rand
export function gelaende(p,w,x,z){
 const d=abstand(p,x,z)-p.r;if(d<.9||d>5)return null;
 const quer=Math.abs(dw(p.tor,richtung(p,x,z)))*p.r;if(quer<TOR+.5)return null;
 const i=abschnitt(p,x,z),e=Math.abs(d-HECKE.ab),k=w.d[i]||0;
 if(k>.05&&e<HECKE.b)return{bremst:1-.68*k,sticht:5*k,tief:0,i};
 const t=grabenTief(p,w,x,z);return t>.2?{bremst:.42,sticht:0,tief:t,i}:null}
// Bogen des Grabens [Anfang, Ende] ab der Torrichtung, im Bogenmass; vor dem Tor bleibt ein Damm
export function grabenBogen(p,w){if(!w?.g)return null;const s=PI2/p.n,a=(TOR+.5)/p.r;return w.g>=p.n-1?[a,PI2-a]:[s*.5,s*(w.g+.5)]}
export function grabenTief(p,w,x,z){
 const f=Math.abs(abstand(p,x,z)-p.r-GRABEN.ab);if(f>=GRABEN.b||!w?.g)return 0;const[a,b]=grabenBogen(p,w),q=((richtung(p,x,z)-p.tor)%PI2+PI2)%PI2,e=Math.min(q-a,b-q)*(p.r+GRABEN.ab);
 return e<=0?0:GRABEN.tief*Math.min(1,(GRABEN.b-f)/.42)*Math.min(1,e/.8)}
// zertretene Erde: Kreise [x,z,r] fuer die Bodenmaske, nur wo schon gebaut ist
export function kahl(p,w){
 const L=[];for(let i=0;i<p.n;i++){const h=w.d[i]!==undefined,g=w.g&&(i===0?w.g>=p.n-1:i<=w.g),z=w.z[i]!==undefined;if(!h&&!g&&!z)continue;
  for(const q of[-.33,0,.33]){const a=winkel(p,i)+q*PI2/p.n;if(g)L.push([...punkt(p,a,p.r+GRABEN.ab-.3),1.1]);if(h)L.push([...punkt(p,a,p.r+HECKE.ab-.2),.5]);if(z)L.push([...punkt(p,a,p.r),-.4])}}
 return L}
// Kreuzt die Strecke a-b stehendes Holz? Fuer Schusslinien
export function quer(p,w,ax,az,bx,bz,auf){
 const dx=bx-ax,dz=bz-az,ex=ax-p.x,ez=az-p.z,A=dx*dx+dz*dz;if(A<1e-9)return null;
 const B=ex*dx+ez*dz,D=B*B-A*(ex*ex+ez*ez-p.r*p.r);if(D<0)return null;const q=Math.sqrt(D);
 for(const t of[(-B-q)/A,(-B+q)/A])if(t>=0&&t<=1){const x=ax+dx*t,z=az+dz*t,i=abschnitt(p,x,z);
  if(!steht(w,i))continue;if(i===0&&Math.abs(dw(p.tor,richtung(p,x,z)))*p.r<TOR&&!torZu(w,auf))continue;return{t,x,z,i}}
 return null}
// Naechster Wegpunkt [x,z] von a nach b um den Ring herum oder durch Tor und Luecken; null: geradeaus ist es frei (oder es gibt keinen Weg hinein)
// freund: fuer ihn geht das Tor auf
export function umweg(p,w,ax,az,bx,bz,freund,auf){
 if(!w||!w.z.some(x=>x>0))return null;
 const da=abstand(p,ax,az),db=abstand(p,bx,bz),R=p.r,ai=da<R,bi=db<R,breit=w.g?5.2:w.d.some(x=>x>0)?2.9:1.7;
 const offen=freund&&w.hat.tor?true:auf;
 if(ai&&bi)return null;
 if(ai===bi){// beide draussen: am Ring vorbei. Wer noch im Durchgang steht, geht erst ganz hinaus
  if(da<R+breit-.2)for(let i=0;i<p.n;i++)if(i===0?luecke(w,0,offen):!steht(w,i)){const v=winkel(p,i);if(Math.abs(dw(v,richtung(p,ax,az)))*da<1.35)return punkt(p,v,R+breit+.3)}
  const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz||1,t=kl(-((ax-p.x)*dx+(az-p.z)*dz)/l,0,1),nah=hyp(ax+dx*t-p.x,az+dz*t-p.z);
  if(nah>R+breit-.4||nah>=Math.min(da,db)-.01&&!quer(p,w,ax,az,bx,bz,offen))return null;
  return bogen(p,ax,az,bx,bz,R+breit+.8)}
 // nur die Luecken zaehlen, durch die man wirklich kommt
 let b=null,bd=1e9;
 for(let i=0;i<p.n;i++){if(!(i===0?luecke(w,0,offen):!steht(w,i)))continue;const[x,z]=punkt(p,winkel(p,i),R),d=hyp(x-ax,z-az)+hyp(x-bx,z-bz);if(d<bd){bd=d;b=i}}
 if(b===null)return null;
 const v=winkel(p,b),innen=punkt(p,v,R-1.5),aussen=punkt(p,v,R+breit),seit=Math.abs(dw(v,richtung(p,ax,az)))*da,gang=seit<1.15&&da>R-1.9&&da<R+breit+.6;
 if(ai)return gang?aussen:innen;
 if(gang)return innen;
 const t=quer(p,w,ax,az,...aussen,offen);
 return t||Math.abs(dw(v,richtung(p,ax,az)))>.6?bogen(p,ax,az,...aussen,R+breit+.4):aussen}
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
