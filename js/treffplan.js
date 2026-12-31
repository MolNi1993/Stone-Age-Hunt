// Grosses Treffen der Clans: Zeit, Platz, Lage der Zelte, Wertung und was herauskommt, wenn niemand hinsieht. Reine Rechnung ohne three.js.
// Einmal im Jahr (vierzehn Tage) am zehnten und elften Tag, kurz bevor der Winter kommt. Nur im Weiten Land.
import {istErwachsen} from './personen.js';import * as F from './familie.js';
const PI=Math.PI,kl=(x,a,b)=>Math.min(b,Math.max(a,x));
export const JAHR=14,AB=10,TAGE=2,KOMMT=6.5,ENDE=5;
// offenes, ebenes Grasland suedoestlich des Tals, gesucht mit v14/werk/platz14.js; das Tor zeigt zum Tal
export const ORT={x:560,z:988,tor:3.67,ring:25};
// schub: die Kampagne rueckt den Kalender einmal zurecht (v5.treffSchub), danach laeuft er von dort weiter
let schub=0;export const setzeSchub=n=>{schub=n|0};
export const jahr=tag=>Math.floor((tag-schub)/JAHR),bis=tag=>AB-(((tag-schub)%JAHR)+JAHR)%JAHR;// bis: Tage bis zum ersten Tag, 0 erster, -1 zweiter
export const laeuft=(tag,h)=>{const b=bis(tag);return b===0&&h>=KOMMT||b===-1||b===-TAGE&&h<ENDE};
// Waffenruhe: vom Tag davor, wenn alle unterwegs sind, bis alle wieder daheim sind
export const ruhe=tag=>{const b=bis(tag);return b<=1&&b>=-TAGE};
export const streu=(...a)=>{let h=2166136261;for(const c of a.join('|')){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}h^=h>>>13;h=Math.imul(h,0x5bd1e995);return((h^h>>>15)>>>0)/4294967296};

// ---------- Lage ----------
// Zwoelf Zelte im Kreis, Lage 0 und 11 beiderseits des Tors. Punkte relativ zum grossen Feuer: x Osten, z Sueden, yaw Blickrichtung
export const winkel=i=>ORT.tor+(i+.5)*PI/6;
export function lage(i){
 const a=winkel(i),s=Math.sin(a),c=Math.cos(a),P=(r,q=0)=>[s*r+c*q,c*r-s*q],innen=a+PI,o={};
 const setz=(n,r,q,tat,yaw=innen,mehr)=>{const[x,z]=P(r,q);o[n]={x,z,yaw,tat,...mehr}};
 // Tuer: davor steht man, dahinter ist man drin
 {const[x,z]=P(15.2);o['zelt'+i]={x,z,yaw:a,tat:'schlaf',tuer:P(16.5)}}
 setz('vor'+i+'a',13.9,-.55,'rede',a-PI/2);setz('vor'+i+'b',13.9,.75,'rede',a+PI/2);
 {const[x,z]=P(15.2,3.0),[ax,az]=P(14.7,3.0);o['werk'+i]={x,z,yaw:innen,tat:'schnitz',h:.42,ax,az}}
 setz('naeh'+i,14.9,-3.0,'naeh');
 for(const[k,q]of[['a',-.45],['b',.45]]){const[x,z]=P(5.7,q),[ax,az]=P(5.15,q);o['sitz'+i+k]={x,z,yaw:innen,tat:'sitz',h:.505,ax,az}}
 setz('fell'+i,7.6,-.62,'boden');setz('fell'+i+'b',7.75,.62,'boden');setz('rund'+i,10.2,.2,'steh');
 return{i,a,zelt:P(17.7),stamm:P(5.7),fahne:P(12.1,2.05),klotz:P(15.2,3.0),felle:[P(7.6,-.62),P(7.75,.62)],matte:P(14.9,-3.0),orte:o}}
// Decken mit Waren zu beiden Seiten des Wegs vom Tor zum Feuer bleiben frei; die Staemme tauschen vor dem Tor
export function markt(j){const s=j%2?1:-1,l=27.2+(j>>1)*4.3,q=s*3.5,S=Math.sin(ORT.tor),K=Math.cos(ORT.tor),P=(r,q)=>[S*r+K*q,K*r-S*q],[x,z]=P(l,q+s*.55),[a,b]=P(l,q-s*.55),[u,v]=P(l,q-s*1.75),yaw=ORT.tor-s*PI/2;
 return{j,matte:[a,b],yaw,orte:{['stand'+j]:{x,z,yaw,tat:'boden'},['kauf'+j]:{x:u,z:v,yaw:yaw+PI,tat:'steh'}}}}

// ---------- Wer kommt ----------
const frei=(v,d)=>istErwachsen(d)&&!d.tot&&d.nieder==null&&!d.krank;
// Bogen, Speer, Lauf: Koennen 0..1 wie in wettkampf.js
export const koennen=d=>{let h=7;for(const c of String(d.id))h=(h*31+c.charCodeAt(0))%997;return kl(.34+h/997*.34+(/jagd|kampf/.test(d.amt||'')?.16:0),0,.9)};
// zuerst, wer den Stamm fuehrt, dann ein guter Jaeger, dann die Ledigen, dann ein Kind mit seinen Leuten. n: so viele Koerper sind moeglich
export function gesandte(St,s,n,nr){
 const v=St.v5,weg=St.unterwegs(),L=St.leute(s).filter(d=>!d.heim&&d.id!=='du'&&!weg.has(d.id)),E=L.filter(d=>frei(v,d)),kopf=s==='clan'?null:St.anfuehrer(s),r=d=>streu(d.id,nr);
 const O=[],nimm=d=>{if(d&&!O.includes(d))O.push(d)};if(kopf&&E.includes(kopf))nimm(kopf);
 nimm(E.filter(d=>d!==kopf&&/jagd|kampf/.test(d.amt||'')).sort((a,b)=>koennen(b)-koennen(a))[0]);
 for(const d of E.filter(d=>F.suchtPartner(v,d)).sort((a,b)=>a.alter-b.alter).slice(0,2))nimm(d);
 if(n>3)nimm(L.filter(d=>!istErwachsen(d)&&d.alter>=5&&!d.tot).sort((a,b)=>r(a)-r(b))[0]);
 for(const d of E.sort((a,b)=>r(a)-r(b)))nimm(d);
 return O.slice(0,n)}

// ---------- Wettkaempfe ----------
export const KUENSTE=['bogen','speer','lauf'],PUNKTE=[12,9,7,5,4,3,2,1,1,0,0,0];
// Ergebnis eines Stamms ohne Zuschauer: Punkte im Schiessen und Werfen, Sekunden im Lauf
export function leistung(St,s,art,nr){
 const L=St.erwachsene(s).filter(d=>frei(St.v5,d)&&d.alter<60),d=L.sort((a,b)=>koennen(b)-koennen(a))[Math.floor(streu(s,art,nr,'w')*Math.min(3,L.length))],k=d?koennen(d):.3,z=streu(s,art,nr)+streu(s,art,nr,2)-1;
 return{s,d:d?.id||null,w:art==='lauf'?+(15.6-2.9*k+z*.55).toFixed(1):Math.max(1,Math.round((art==='bogen'?5:4)*kl(1.1+4.6*k*k+z*1.1,.6,6.5)))}}
export const ordne=(art,L)=>[...L].sort((a,b)=>art==='lauf'?a.w-b.w:b.w-a.w);
// Rangliste einer Kunst; mein: Ergebnis des Spielers oder null, gegner: {s,n} aus dem echten Wettkampf
export function liste(St,S,art,nr,mein=null,gegner=null){return ordne(art,S.map(s=>s==='clan'&&mein?{s,d:'du',w:mein.w}:gegner?.s===s?{...gegner}:leistung(St,s,art,nr)))}
export function summe(E){const P={};for(const art of KUENSTE)(E[art]||[]).forEach((e,i)=>P[e.s]=(P[e.s]||0)+(PUNKTE[i]||0));return P}
export const tafel=P=>Object.entries(P).sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1));

// ---------- Streit ----------
export const STREIT=['weide','grab','beute','braut','wasser','pferd'];
// zwei Staemme, die sich nicht moegen, aber noch miteinander reden
export function zwei(St,S,nr){let b=null,w=-1e9;for(const x of S)for(const y of S)if(x<y&&x!=='clan'&&y!=='clan'){const n=St.bez(x,y);if(St.eins?.(x,y)||St.buende?.eins(x,y))continue;const g=-Math.abs(n+12)+streu(x,y,nr)*45;if(g>w){w=g;b=[x,y]}}
 return b&&(streu(nr,'s')<.5?b:[b[1],b[0]])}
// Aussicht, dass beide einem Vorschlag zur Guete folgen: Rang und wie sie zu uns stehen
export const guete=(St,a,b)=>kl(.30+.07*St.v5.stand+(St.bez('clan',a)+St.bez('clan',b))/420,.1,.92);

// ---------- Hochzeiten ----------
// Paare aus verschiedenen Staemmen. D: {stamm:[Gesandte]}
export function brautpaare(St,D,n=2){
 const v=St.v5,P=[],weg=new Set,S=Object.keys(D).filter(s=>s!=='clan'&&!St.mensch(s)),da=s=>D[s].filter(d=>F.suchtPartner(v,d)&&d.nieder==null&&d.id!==v.staemme[s]?.anfuehrer&&!F.mitKindern(v,d).length);
 for(const a of S)for(const b of S)if(a!==b&&St.bez(a,b)>-20&&F.platz(v,a)>0&&St.erwachsene(b).length>3)for(const x of da(a))for(const y of da(b))if(x.w!==y.w&&F.darfPaar(v,x,y))P.push([x,y,St.bez(a,b)*.4+streu(x.id,y.id)*60]);
 const L=[];for(const[x,y]of P.sort((p,q)=>q[2]-p[2])){if(L.length>=n)break;if(weg.has(x.id)||weg.has(y.id)||weg.has(x.stamm)||weg.has(y.stamm))continue;for(const k of[x.id,y.id,x.stamm,y.stamm])weg.add(k);L.push([x.id,y.id])}
 return L}
// Wen aus dem Stamm s koennte jemand von uns zu sich nehmen? hoechstens n Paare [wir, sie]
export function fuerUns(St,s,n=4){
 const v=St.v5,sp=St.imKampf(),da=d=>F.suchtPartner(v,d)&&d.nieder==null&&!sp.has(d.id)&&!d.heim;if(F.platzNeben(v)<=0||St.erwachsene(s).length<=3)return[];
 const W=St.leute('clan').filter(da),Z=St.leute(s).filter(d=>da(d)&&d.id!==v.staemme[s]?.anfuehrer&&!F.mitKindern(v,d).length),P=[];
 for(const x of W)for(const y of Z)if(F.darfPaar(v,x,y)&&(x.w!==y.w||streu(x.id,'p')<.12&&streu(y.id,'p')<.5))P.push([x.id,y.id,Math.abs(x.alter-y.alter)+streu(x.id,y.id)*6]);
 const wir={},sie={},L=[];for(const[a,b]of P.sort((p,q)=>p[2]-q[2])){if(L.length>=n)break;if((wir[a]||0)>1||(sie[b]||0)>1)continue;wir[a]=(wir[a]||0)+1;sie[b]=(sie[b]||0)+1;L.push([a,b])}
 return L}
