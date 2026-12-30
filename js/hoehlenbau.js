// Einrichtung der Hoehle: Bilder und Zeichen an den Waenden, Feuerstellen, Baerenlager, die Wand der Haende.
// Laeuft nach dem Fels und unterbricht sich nach jedem Stueck, siehe orte.js (einrichten)
import {T} from './kern.js';
import {Form,C,v3,teil,zufall} from './form.js';
import {malerei,handbild,wandspur,anWand,ladeMalerei,MASS,STAMM_PIGMENT} from './malerei.js';

// Bilder: motiv, Standpunkt des Malers [x,z] (relativ zur Mitte) und Blick [x,z] zur Wand, hoch ueber dem Boden, breite, neigung, spiegel.
// Die Tiere der grossen Halle ziehen von rechts nach links, hinaus ins Tal, die Jaeger kommen ihnen entgegen.
export const BILDER=[
 {m:'haende1',von:[-35.6,1.0],ri:[.37,.93],hoch:1.62,breite:.50,neigung:.12},
 {m:'wolf',von:[-23.2,-.3],ri:[-.28,-.96],hoch:1.55,breite:1.5,neigung:-.05,spiegel:1},
 {m:'pferd',von:[-9.3,-3.6],ri:[-.1,-1],hoch:1.50,breite:2.2,neigung:.06,spiegel:1},
 {m:'wisent',von:[-6.7,-3.6],ri:[0,-1],hoch:2.45,breite:3.0,neigung:-.05},
 {m:'mammut',von:[-2.9,-3.6],ri:[0,-1],hoch:2.15,breite:3.9,neigung:.03},
 {m:'hirsch',von:[.2,-3.6],ri:[0,-1],hoch:3.25,breite:2.7,neigung:-.10,spiegel:1},
 {m:'nashorn',von:[.9,-3.6],ri:[0,-1],hoch:1.35,breite:2.4,neigung:.05},
 {m:'loewe',von:[4.2,-3.4],ri:[.03,-1],hoch:2.20,breite:2.7,neigung:.08,spiegel:1},
 {m:'jagd',von:[7.6,-3.4],ri:[.05,-1],hoch:2.45,breite:2.7,neigung:-.04},
 {m:'jaeger',von:[10.6,-4.0],ri:[.25,-1],hoch:1.60,breite:2.1,neigung:.03},
 {m:'baer',von:[20.6,-9.5],ri:[-.57,-.82],hoch:1.75,breite:2.0,neigung:.04},
 {m:'tanz',von:[6.6,13.0],ri:[-1,.25],hoch:1.75,breite:2.7,neigung:0},
 {m:'steinbock',von:[11.4,16.0],ri:[-.05,1],hoch:2.05,breite:1.7,neigung:.10},
 {m:'zeichen',von:[21.4,16.1],ri:[-.36,-.93],hoch:1.45,breite:.95,neigung:0},
 {m:'haende2',von:[27.6,8.6],ri:[-.55,-.83],hoch:1.55,breite:.85,neigung:-.06},
 {m:'haende3',von:[29.0,8.2],ri:[.25,-1],hoch:1.35,breite:.80,neigung:.07}];
// Wand der Taten: die leere Ostwand der Halle, dem Eingang gegenueber. Jedes legendaere Tier (legenden.js) hat dort seinen Platz, bis dahin nur heller Grund
export const TATEN=[
 {k:'geweih',m:'hirsch',ton:'kohle',von:[11.4,1.3],ri:[1,0],hoch:1.80,breite:2.0,neigung:.05},
 {k:'mond',m:'wolf',ton:'kalk',von:[11.4,3.1],ri:[1,0],hoch:1.35,breite:1.6,neigung:-.04},
 {k:'weiss',m:'mammut',ton:'kalk',von:[11.4,5.3],ri:[1,0],hoch:2.15,breite:2.7,neigung:.02},
 {k:'einauge',m:'loewe',von:[11.4,7.7],ri:[1,0],hoch:1.45,breite:2.0,neigung:.06},
 {k:'alter',m:'baer',von:[11.4,9.5],ri:[1,0],hoch:2.05,breite:1.9,neigung:-.05}];
// eine aeltere, verblasste Schicht darunter, ohne Geschichte: motiv, x, hoch, breite, neigung, spiegel, kraft (Nordwand der Halle)
const ALT=[['pferd',-8.0,3.30,1.7,-.12,1,.34],['steinbock',-4.6,3.75,1.3,.10,0,.30],['pferd',-4.7,1.15,1.5,.04,1,.38],['hirsch',2.9,3.55,1.6,.12,1,.30],['wisent',6.0,1.25,1.6,.05,0,.32]];
// Wand der eigenen Haende
const HANDWAND={von:[-6.6,4.6],ri:[-.36,.93],hoch:1.42,breite:4.4};
// Russzeichen: Standpunkt, Blick; der Schweif zeigt zum Ausgang
const RUSS=[[-30.5,-1.2,.3,1],[-21.5,.4,.2,1],[-12.8,1.4,-.35,1],[-11.6,-1.4,-.5,-1],[1.6,6.6,-.4,1],[12.4,-3.8,.8,-.7],[16.2,-6.0,.6,.8],[14.0,10.6,1,.1],[16.6,16.6,.35,-1],[24.8,-15.6,-.8,-.7],[25.4,13.2,.8,.7]];
const KRALLEN=[[23.6,-13.8,-.75,-.65,1.9],[24.6,-15.4,-.6,-.8,1.6],[28.6,-10.6,.3,.95,1.8],[30.2,-12.4,1,.25,2.1],[18.8,-7.0,.5,.86,1.7]];

// eine Stelle an der Wand suchen, hoch Meter ueber dem Boden davor
export function stelle(R,[x,z],[rx,rz],hoch,r){
 const X=x+R.mx,Z=z+R.mz;
 return R.wandStelle(v3(X,R.boden(X,Z)+hoch,Z),v3(rx,0,rz),r)}

export const mal=(c,k)=>c.map(q=>q*k);
// Roehrenknochen mit dicken Enden; l Laenge, d Richtung
export function knochen(f,o,d,l,r,c){
 const e=o.clone().addScaledVector(d,l),m=o.clone().lerp(e,.5);m.y+=l*.03;
 f.rohr([o,o.clone().lerp(e,.14),m,o.clone().lerp(e,.86),e],[r*1.7,r*1.05,r*.8,r*1.0,r*1.75],c,2,{seg:7,sub:2})}
export function rippe(f,o,w,l,r,c){
 const P=[];for(let i=0;i<=5;i++){const t=i/5,b=t*2.1;P.push(v3(o.x+Math.cos(w)*Math.sin(b)*l*.5,o.y+(1-Math.cos(b))*l*.16,o.z+Math.sin(w)*Math.sin(b)*l*.5).add(v3(-Math.sin(w)*t*l*.35,0,Math.cos(w)*t*l*.35)))}
 f.rohr(P,t=>r*(1-.55*t),c,2,{seg:5,sub:2,flach:.6})}
// Schaedel eines Hoehlenbaeren: hohe steile Stirn, Kamm, weite Jochbogen, Augen- und Nasenhoehle, Reisszaehne. w Blickrichtung
const zug=(L,t)=>{let i=0;while(i<L.length-2&&t>L[i+1][0])i++;const a=L[i],b=L[i+1],q=Math.min(1,Math.max(0,(t-a[0])/(b[0]-a[0]))),s=q*q*(3-2*q);return a[1]+(b[1]-a[1])*s};
const OBEN=[[0,.115],[.10,.205],[.24,.238],[.42,.232],[.52,.205],[.62,.158],[.80,.134],[.93,.112],[1,.082]],UNTEN=[[0,.075],[.15,.050],[.45,.058],[.7,.062],[.93,.058],[1,.066]],BREIT=[[0,.030],[.10,.082],[.24,.092],[.40,.060],[.50,.078],[.62,.058],[.80,.047],[.92,.046],[1,.024]];
export function schaedel(f,o,w,k,c){
 const a=v3(Math.cos(w),0,Math.sin(w)),q=v3(-a.z,0,a.x),P=(v,h,s)=>o.clone().addScaledVector(a,v*k).addScaledVector(q,s*k).add(v3(0,h*k,0)),dun=[.030,.021,.015],le=(t)=>-.24+.50*t;
 const loch=(u,t)=>{const s=Math.cos(u),h=Math.sin(u),au=Math.hypot((t-.575)/.062,(Math.abs(Math.atan2(h,Math.abs(s)))-.42)/.40),na=t>.84?Math.hypot((t-.955)/.05,(h-.80)/.42,s/.62):9;return Math.max(1-au,h>0?1-na:0)};
 f.platte((u,t)=>{const g=u*Math.PI*2,s=Math.cos(g),h=Math.sin(g),ob=zug(OBEN,t),un=zug(UNTEN,t),br=zug(BREIT,t),m=(ob+un)/2,H=(ob-un)/2,d=Math.max(0,Math.min(1,loch(g,t)*2.2)),e=1-.50*d,kamm=.018*Math.exp(-s*s*60)*(h>0?1:0)*Math.max(0,1-Math.abs(t-.2)/.24),
   x=Math.sign(s)*Math.pow(Math.abs(s),.85)*br*e,y=m+Math.sign(h)*Math.pow(Math.abs(h),.85)*H*(h>0?e:1)+kamm;return P(le(t),y,x)},30,34,(u,t)=>{const d=Math.min(1,Math.max(0,loch(u*Math.PI*2,t)*3));return c.map((x,i)=>x+(dun[i]-x)*d)},2);
 for(const s of[-1,1]){
  f.rohr([P(-.13,.090,s*.080),P(-.08,.098,s*.128),P(.0,.092,s*.136),P(.055,.090,s*.105),P(.085,.095,s*.056)],[.015*k,.012*k,.012*k,.016*k,.018*k],c,2,{seg:7,sub:4,flach:.7});
  f.rohr([P(.208,.070,s*.036),P(.222,.020,s*.041),P(.206,-.026,s*.037)],[.0135*k,.0115*k,.0015*k],mal(c,1.12),2,{seg:8,sub:3});
  for(let i=0;i<5;i++)f.rohr([P(.045+i*.030,.066,s*.043),P(.045+i*.030,.034,s*.043)],[.015*k,.010*k],mal(c,1.05),2,{seg:6,sub:1});
  for(let i=0;i<3;i++)f.rohr([P(.243-i*.003,.070,s*(.006+i*.010)),P(.249-i*.003,.036,s*(.006+i*.010))],[.007*k,.004*k],mal(c,1.1),2,{seg:5,sub:1});
  f.rohr([P(-.225,.085,s*.012),P(-.245,.078,s*.030)],[.016*k,.012*k],c,2,{seg:7,sub:2})}}

// Holz neben einer Feuerstelle: drei Lagen fuer drei Feuer. Liefert die Netze, damit der Stapel schrumpfen kann
function stapel(R,H,mat,Z){
 const w=[2.6,.4,1.1][H.i],x=H.x+Math.cos(w)*1.25,z=H.z+Math.sin(w)*1.25,L=[];
 for(let k=0;k<3;k++){
  const f=new Form,n=5-k;
  for(let i=0;i<n;i++){
   const s=(i-(n-1)/2)*.115,l=.34+.10*Z(),a=w+1.57+(Z()-.5)*.16,X=x+Math.cos(w)*s,Y=R.boden(x,z)+.055+k*.10,Q=z+Math.sin(w)*s;
   f.rohr([v3(X-Math.cos(a)*l,Y,Q-Math.sin(a)*l),v3(X,Y+.012*(Z()-.5),Q),v3(X+Math.cos(a)*l,Y,Q+Math.sin(a)*l)],[.052,.047,.040],mal([.050,.033,.020],.7+.7*Z()),0,{seg:7,sub:3,rau:.08})}
  L.push(teil(f,mat,0))}
 return L}
// verkohlte Scheite und Glut; glut: Netz mit leuchtender Kohle, nur sichtbar, wenn das Feuer brennt oder nachgluet
function feuerstelle(R,H,mat,Z){
 const f=new Form,g=new Form,y=R.boden(H.x,H.z);
 for(let i=0;i<6;i++){const a=i*1.05+Z()*.4,l=.36+.12*Z(),o=v3(H.x+Math.cos(a)*l,y+.05,H.z+Math.sin(a)*l),e=v3(H.x-Math.cos(a)*.05,y+.13+.05*Z(),H.z-Math.sin(a)*.05);f.rohr([o,o.clone().lerp(e,.5),e],[.042,.038,.026],mal([.035,.028,.024],.7+.6*Z()),0,{seg:7,sub:2,rau:.12})}
 for(let i=0;i<9;i++){const a=Z()*6.28,q=Z()*.27,o=v3(H.x+Math.cos(a)*q,y+.02+.03*Z(),H.z+Math.sin(a)*q),d=v3(Z()-.5,.1,Z()-.5).normalize();g.rohr([o,o.clone().addScaledVector(d,.10+.07*Z())],[.030,.022],[1,.25,.18],6,{seg:6,sub:1,rau:.2})}
 const G=teil(g,mat,0);G.visible=false;
 return{holz:teil(f,mat,0),glut:G}}

// Baerenlager: Mulde mit trockenem Laub und Reisig, Knochen, ein alter Schaedel
function*lager(R,mat,Z){
 const[lx,lz,lr]=R.plan.lager,f=new Form,bo=(x,z)=>R.boden(x,z),K=C.knochen;
 for(let i=0;i<150;i++){
  const a=Z()*6.283,q=Math.sqrt(Z())*lr*1.05,x=R.mx+lx+Math.cos(a)*q,z=R.mz+lz+Math.sin(a)*q,w=a+1.57+(Z()-.5)*1.3,l=.16+.26*Z(),y=bo(x,z)+.02+.05*Z(),e=v3(x+Math.cos(w)*l,0,z+Math.sin(w)*l);e.y=bo(e.x,e.z)+.03+.05*Z();
  f.rohr([v3(x,y,z),v3((x+e.x)/2,Math.max(y,e.y)+.02,(z+e.z)/2),e],[.007,.006,.003],mal([.26,.18,.09],.5+.8*Z()),0,{seg:3,sub:1,deckel:0});if(i%30===29)yield}
 const lose=[[27.2,-17.4],[25.4,-12.2],[28.6,-12.6],[24.2,-16.6],[29.4,-18.2],[26.6,-15.2],[22.4,-12.8],[30.9,-13.0]];
 for(const[a,b]of lose)for(let i=0;i<4;i++){
  const x=R.mx+a+(Z()-.5)*1.3,z=R.mz+b+(Z()-.5)*1.3;if(R.wand(x,z)<.1)continue;
  const w=Z()*6.283,y=bo(x,z)+.035,c=mal(K,.55+.5*Z());
  if(Z()<.6)knochen(f,v3(x,y,z),v3(Math.cos(w),(Z()-.4)*.12,Math.sin(w)),.22+.25*Z(),.016+.012*Z(),c);else rippe(f,v3(x,y-.02,z),w,.4+.3*Z(),.011,c);if(i===3)yield}
 schaedel(f,v3(R.mx+27.0,bo(R.mx+27.0,R.mz-17.9)+.02,R.mz-17.9),.9,1.15,mal(K,.95));yield;
 schaedel(f,v3(R.mx+22.6,bo(R.mx+22.6,R.mz-13.2)+.01,R.mz-13.2),2.6,.95,mal(K,.75));yield;
 return teil(f,mat,0)}

// ---- Wand der Haende: feste Plaetze, die Mitte zuerst, Kinder unten ----
function plaetze(R,w){
 const o=v3(0,1,0),x=o.clone().cross(w.n).normalize(),y=w.n.clone().cross(x),L=[],Z=zufall(431);
 for(let j=0;j<5;j++)for(let i=0;i<13;i++){
  const u=(i-6)*.345+(j%2?.17:0)+(Z()-.5)*.09,v=(j-1.6)*.335+(Z()-.5)*.09,dreh=(Z()-.5)*.5;
  const p=w.treffer(w.p.clone().addScaledVector(x,u).addScaledVector(y,v).addScaledVector(w.n,.8),w.n.clone().negate());
  if(p&&p.distanceTo(w.p)<HANDWAND.breite*.56&&p.y>R.boden(p.x+w.n.x*.6,p.z+w.n.z*.6)+.55)L.push({i:j*13+i,p,u,v,dreh})}
 return L}
export const FARBEN=['roetel','kohle','ocker','kohle'];

// Alles aufstellen. H: {S, mat}; ergaenzt H.bilder, H.herde, H.wand, H.G. Mehrfach unterbrochen
export function*richteEin(H,R){
 const G=H.G=new T.Group,Z=zufall(977),mat=H.S.mat;
 ladeMalerei();
 H.bilder=[];
 for(const b of BILDER){
  const br=b.breite||MASS[b.m]||1.6,w=stelle(R,b.von,b.ri,b.hoch,br*.75);yield;
  if(!w)continue;
  const M=anWand(malerei(b.m,{breite:br,spiegel:b.spiegel,kraft:.94,satt:/^haende/.test(b.m)?1:/jaeger|jagd|tanz|zeichen/.test(b.m)?.75:.35,grund:/^haende/.test(b.m)?.2:.4}),w.p,w.n,{dreh:b.neigung||0,treffer:w.treffer});
  G.add(M);H.bilder.push({m:b.m,p:w.p.clone(),n:w.n.clone(),breite:br,netz:M,kalk:/^haende/.test(b.m)?.75:1});yield}
 H.taten=[];for(const b of TATEN){const w=stelle(R,b.von,b.ri,b.hoch,b.breite*.8);yield;if(w)H.taten.push({...b,tat:1,p:w.p.clone(),n:w.n.clone(),treffer:w.treffer,netz:null,kalk:.8})}
 yield*R.kalkgrund([...H.bilder,...H.taten]);
 for(const[m,x,hoch,br,neigung,spiegel,kraft]of ALT){
  const w=stelle(R,[x,-3.6],[0,-1],hoch,br*.75);yield;
  if(w)G.add(anWand(malerei(m,{breite:br,spiegel,kraft,netz:16}),w.p,w.n,{dreh:neigung,treffer:w.treffer}));yield}
 // die aeltesten Haende in der verborgenen Kammer, verblasst
 for(const[x,z,rx,rz,h]of[[27.4,9.4,-1,-.35,1.5],[27.2,9.9,-1,-.1,1.2],[29.6,8.0,.6,-.8,1.7],[29.8,8.4,.9,-.45,1.3],[28.2,8.4,-.1,-1,2.0],[30.2,9.0,1,-.1,1.6],[28.0,10.8,-.75,.65,1.5]]){
  const w=stelle(R,[x,z],[rx,rz],h,.6);if(!w)continue;
  G.add(anWand(handbild(Math.round(x*77+z*13),{alter:14+Z()*30,w:Z()<.5?'f':'m',farbe:FARBEN[Math.floor(Z()*3)],kraft:.74+.2*Z()}),w.p,w.n,{dreh:(Z()-.5)*.8,treffer:w.treffer}));yield}
 for(const[x,z,rx,rz]of RUSS){
  const w=stelle(R,[x,z],[rx,rz],1.62+.2*Z(),.8);if(!w)continue;
  // rechts, vom Betrachter aus, und der Weg hinaus
  const re=v3(0,1,0).cross(w.n),q=R.weg({x:x+R.mx,z:z+R.mz},R.aus)||R.aus;
  G.add(anWand(wandspur('russ',{breite:1.0,hoehe:.44,netz:12,saat:Math.round(x*31+z),spiegel:re.x*(q.x-w.p.x)+re.z*(q.z-w.p.z)<0?1:0}),w.p,w.n,{dreh:(Z()-.5)*.16,treffer:w.treffer}));yield}
 for(const[x,z,rx,rz,h]of KRALLEN){
  const w=stelle(R,[x,z],[rx,rz],h,.9);if(!w)continue;
  G.add(anWand(wandspur('krallen',{breite:.62,hoehe:1.1,netz:12,saat:Math.round(x*17+z*5),kraft:.85}),w.p,w.n,{dreh:(Z()-.5)*.7,treffer:w.treffer}));yield}
 H.herde=[];
 for(const h of R.herde){
  const f=feuerstelle(R,h,mat,Z),s=stapel(R,h,mat,Z);G.add(f.holz,f.glut,...s);H.herde.push({h,...f,stapel:s});yield}
 G.add(yield*lager(R,mat,Z));yield;
 const w=stelle(R,HANDWAND.von,HANDWAND.ri,HANDWAND.hoch,HANDWAND.breite*.62);yield;
 H.wand=w&&{...w,plaetze:plaetze(R,w),haende:new Map};
 R.G.add(G)}

// Hand einer Person auf ihren Platz legen. e: Eintrag aus dem Spielstand {id,alter,w,farbe,art,platz}
export function legeHand(H,e){
 const W=H.wand,q=W?.plaetze.find(q=>q.i===e.platz);if(!q||W.haende.has(e.id))return null;
 const M=anWand(handbild(e.id,{alter:e.alter,w:e.w,farbe:e.farbe,art:e.art}),q.p,W.n,{dreh:q.dreh,treffer:W.treffer});
 M.renderOrder=655;H.G.add(M);W.haende.set(e.id,{M,p:q.p,e});return M}
// freier Platz: du und deine Naechsten in der Mitte, Kinder dort, wo sie hinreichen
export function platzFuer(H,belegt,{alter,nah}){
 const klein=alter<14,ziel=klein?-.42:.12;let b=null,bk=1e9;
 for(const q of H.wand.plaetze){
  if(belegt.has(q.i))continue;
  const k=Math.abs(q.u)*(nah?1:.55)+Math.abs(q.v-ziel)*(klein?1.6:.85);if(k<bk){bk=k;b=q}}
 return b?.i??-1}
// Bild eines erlegten Tiers an seinen Platz, unten daran die Hand, die es gemalt hat. du: Person des Spielers
export function legeTat(H,b,du){
 const M=anWand(malerei(b.m,{breite:b.breite,kraft:.96,satt:b.ton==='kalk'?.3:.62,grund:b.ton==='kalk'?.06:.5,ton:b.ton}),b.p,b.n,{dreh:b.neigung,treffer:b.treffer}),x=v3(0,1,0).cross(b.n).normalize(),q=b.treffer(b.p.clone().addScaledVector(x,b.breite*.53).add(v3(0,-b.breite*.26,0)).addScaledVector(b.n,.7),b.n.clone().negate());
 b.netz=M;b.D=[M];H.G.add(M);if(q){const h=anWand(handbild('du',{alter:du?.alter||25,w:du?.w||'m',farbe:'roetel'}),q,b.n,{dreh:-.15,treffer:b.treffer});h.renderOrder=655;b.D.push(h);H.G.add(h)}return M}
export function nimmTat(H,b){for(const m of b.D||[]){H.G.remove(m);m.geometry.dispose()}b.D=b.netz=null}
export {STAMM_PIGMENT};
