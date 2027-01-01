// Lager der fremden Staemme. Im Tal: Raben (dunkle Haeute, Federn, Boegen), Baeren (Ocker, Schaedel, Palisade), Otter (helles Leder, Fisch, Boote)
import {T} from './kern.js';import {Form,C,v3,werkstoff,teil,zufall} from './form.js';
import {bausatz,kleinkram,schneide,LE,RI,RI2} from './lager.js';import {LAGERWEIT,GROB,grobeFormen,grobesNetz,fernesFeuer} from './ferne.js';import {lagerPlan,otterUfer} from './lagerplan.js';import {TAFEL,artVon} from './stammtafel.js';
const SICHT=360,FEUER=150,PI=Math.PI;
const KOHLE=[.13,.12,.115],mal=(c,k)=>c.map(e=>e*k);
// Zacken: 0..1..0 je Wiederholung
const zack=(u,n)=>Math.abs((u*n)%1-.5)*2;
// zieht die Farbe der einzelnen Felle zur Stammesfarbe t
const gleich=(c,t,k)=>{const l=(c[0]/t[0]+c[1]/t[1]+c[2]/t[2])/3;return c.map((e,i)=>e+(l*t[i]-e)*k)};
const STAMM={
 clan:{saat:421,ton:1.0,haut:[1.02,.86,.68],fell:[.86,.62,.42],holz:[1.02,.90,.78],
  muster:(u,v,c)=>{c=gleich(c,[1.12,.86,.60],.45);const b=Math.abs(v-.36);return b<.026?[.62,.15,.08]:b>.045&&b<.055?[.62,.15,.08]:v>.86?mal(c,.7):c}},
 raben:{saat:911,ton:.92,haut:[.35,.39,.42],fell:[.30,.28,.30],holz:[.62,.58,.58],
  muster:(u,v,c)=>v>.22&&v<.40&&(v-.22)/.18<1-zack(u,12)?[.95,.93,.90]:mal(gleich(c,[.45,.42,.40],.6),v>.80?.55:1)},
 baeren:{saat:523,ton:.86,haut:[1.02,.50,.34],fell:[.62,.34,.20],holz:[1.05,.82,.66],
  muster:(u,v,c)=>{const b=v-.47-.11*zack(u,9);c=gleich(c,[1.30,.56,.33],.55);return Math.abs(b)<.030?[.20,.10,.07]:Math.abs(b-.075)<.016?[1.4,1.10,.75]:v<.13?mal(gleich(c,[.6,.42,.32],1),.45):c}},
 otter:{saat:307,ton:1.05,haut:[1.30,1.34,1.32],fell:[1.5,1.35,1.12],holz:[1.25,1.14,1.0],
  muster:(u,v,c)=>{const w=.016*Math.sin(u*62);return[.20,.27,.34].some(q=>Math.abs(v-q-w)<.017)?[3.3,3.25,3.1]:v>.58&&v<.63?[.55,.60,.66]:gleich(c,[1.72,1.52,1.26],.75)}},
 // ---- Weites Land. feder: Federn an Pfaehlen und Koechern, band: Wicklungen ----
 luchse:{saat:641,ton:.98,haut:[.98,.84,.56],fell:[.80,.62,.36],holz:[.80,.72,.58],feder:[.30,.22,.11],band:[.52,.40,.14],
  muster:(u,v,c)=>{c=gleich(c,[1.10,.88,.54],.6);const a=Math.sin(u*88+Math.floor(v*17)*2.1),b=Math.abs((v*17)%1-.5);return v>.12&&v<.62&&a>.72&&b<.24?[.17,.12,.07]:v>.84?mal(c,.55):c}},
 fuechse:{saat:733,ton:.96,haut:[1.28,.60,.30],fell:[.95,.46,.22],holz:[.98,.82,.68],feder:[.62,.24,.08],band:[.95,.90,.80],
  muster:(u,v,c)=>{c=gleich(c,[1.55,.66,.30],.65);return v<.16+.05*zack(u,16)?[2.1,1.95,1.7]:Math.abs(v-.30)<.014?[.16,.09,.06]:v>.82?mal(c,.45):c}},
 adler:{saat:857,ton:1.02,haut:[1.62,1.60,1.54],fell:[.92,.90,.88],holz:[.74,.71,.70],feder:[.42,.36,.30],band:[.20,.19,.20],
  muster:(u,v,c)=>{c=gleich(c,[2.15,2.08,1.98],.8);const b=v-.52+.17*zack(u,7);return Math.abs(b)<.026?[.16,.14,.13]:Math.abs(b-.09)<.026?[.50,.42,.35]:v<.10?[.24,.21,.20]:c}},
 kraniche:{saat:967,ton:1.06,haut:[1.45,1.58,1.50],fell:[1.16,1.18,1.12],holz:[1.02,1.02,.90],feder:[1.25,1.28,1.26],band:[.52,.10,.05],
  muster:(u,v,c)=>{c=gleich(c,[1.95,2.10,1.98],.8);const w=Math.abs((u*22)%1-.5);return v>.10&&v<.34&&w<.07*(1-(v-.10)/.24)+.012?[.24,.30,.20]:Math.abs(v-.42)<.012||Math.abs(v-.45)<.008?[.62,.12,.06]:c}},
 biber:{saat:1091,ton:.90,haut:[.74,.54,.38],fell:[.52,.36,.23],holz:[1.18,.96,.74],feder:[.34,.22,.12],band:[.62,.46,.26],
  muster:(u,v,c)=>{c=gleich(c,[1.10,.80,.50],.7);const x=(u*26)%1,y=(v*20)%1,g=Math.min(Math.abs(x+y-1),Math.abs(x-y));return v>.14&&v<.40&&g<.12?[1.35,1.05,.66]:v<.07?mal(c,.5):c}},
 wisente:{saat:1213,ton:.84,haut:[.60,.40,.29],fell:[.40,.27,.20],holz:[.90,.72,.58],feder:[.17,.11,.08],band:[.55,.16,.05],
  muster:(u,v,c)=>{c=gleich(c,[.76,.48,.33],.65);const w=((u*8)%1-.5)*2,b=v-.30-.10*w*w;return Math.abs(b)<.024?[1.35,.42,.14]:Math.abs(b-.055)<.010?[1.5,1.28,.95]:v>.80?mal(c,.5):c}},
 woelfe:{saat:1361,ton:.90,haut:[.84,.88,.94],fell:[.54,.54,.55],holz:[.68,.65,.63],feder:[.24,.24,.25],band:[.72,.70,.66],
  muster:(u,v,c)=>{c=gleich(c,[1.12,1.16,1.22],.85);const q=zack(u,20);return v<.12+.10*q?mal(gleich(c,[.34,.34,.36],1),.7):Math.abs(v-.44-.035*zack(u,5))<.016?[1.5,1.45,1.35]:v>.86?mal(c,.5):c}},
 steinboecke:{saat:1487,ton:1.03,haut:[1.55,1.32,1.02],fell:[.98,.86,.68],holz:[.86,.80,.72],feder:[.50,.42,.32],band:[.30,.24,.18],
  muster:(u,v,c)=>{c=gleich(c,[2.05,1.72,1.28],.75);const x=((u*11)%1-.5)*2,b=v-.40+.12*Math.sqrt(Math.max(0,1-x*x));return Math.abs(b)<.020?[.30,.22,.16]:Math.abs(b-.05)<.010?[.46,.36,.26]:v<.08?mal(c,.55):c}}};

// geht von x,z (relativ zum Lager) in Richtung q, bis das Wasser ueber die Knoechel reicht (an der Kante selbst sieht der Boden noch trocken aus), und dreht sich dorthin, wo es am schnellsten tiefer wird
function amWasser(W,L,x,z,q){
 const h=(a,b)=>W.hoehe(L.x+a,L.z+b);
 for(let i=0;i<300&&h(x,z)>-.09;i++){x+=Math.sin(q)*.1;z+=Math.cos(q)*.1}
 let yaw=q,t=1e9;for(let i=-9;i<=9;i++){const a=q+i*.17,n=h(x+Math.sin(a)*1.5,z+Math.cos(a)*1.5)+h(x+Math.sin(a)*3,z+Math.cos(a)*3)+.004*Math.abs(i);if(n<t){t=n;yaw=a}}
 return{x,z,yaw}}

// o: {ort,stil} fuer eine Siedlung (siedlung.js)
// Farbe und Muster der Zelte eines Stamms, fuer das Lager eines Spielers
export const haut=id=>({farbe:STAMM[id].haut,muster:STAMM[id].muster});
// o.plan, o.form: fertiger Grundriss und eigener Bauablauf (mitlager.js)
export function baueFremdlager(S,id,o={}){
 const{W,K,P}=S,A=STAMM[o.stil||id],L=o.plan||lagerPlan(id,o),lx=L.x,lz=L.z,y=(x,z)=>W.hoehe(lx+x,lz+z);
 const mat=S.mat,wind=S.matWind??=werkstoff(W,{wind:1}),fern=!o.ort&&!!TAFEL[id].gegend;
 const fuss=y(0,0),licht={x:lx,y:fuss+.65,z:lz,k:1,an:false,lager:id};W.feuer.push(licht);
 L.y=fuss;L.n=0;L.wunsch=true;L.an=false;L.G=new T.Group;L.G.position.set(lx,0,lz);L.G.visible=false;K.D.add(L.G);
 if(!o.ort&&!o.plan&&TAFEL[id].ufer){L.ufer=otterUfer(W,L);L.ufer.slice(0,2).forEach(([x,z,q])=>{for(const d of[-1.3,0,1.3])L.kreise.push([x-Math.sin(q)*(1.1+d),z-Math.cos(q)*(1.1+d),.45])});
  // Platz zum Fischen: am Wasser, neben dem zweiten Boot
  const[x,z,q]=L.ufer[1],s=1.7;L.orte.ufer=amWasser(W,L,x+Math.cos(q)*s-Math.sin(q)*.5,z-Math.sin(q)*s-Math.cos(q)*.5,q)}
 const kreise=()=>L.kreise.map(([x,z,r])=>{const q=[lx+x,lz+z,r];q.stamm=id;return q});
 L.sperren=kreise();
 // der Grundriss hat sich geaendert
 L.sperre=()=>{L.sperren=kreise();if(L.an)W.sperren=W.sperren.filter(q=>q.stamm!==id).concat(L.sperren)};
 // ganz fort: Siedlungen kommen und gehen
 L.weg=()=>{L.wunsch=false;setzeAn(false);bau=null;W.feuer=W.feuer.filter(q=>q!==licht);for(const m of[...L.G.children])for(const o of[m,...m.children])o.geometry?.dispose();L.G.clear();L.G.removeFromParent();ohneFerne();K.fernNeu=W.neu=true};
 // relativ -> Welt
 L.welt=o=>new T.Vector3(lx+o.x,y(o.x,o.z),lz+o.z);

 // ---- Bauen, in Schritten von wenigen Millisekunden ----
 function*baue(n){
  const R=zufall(A.saat+n*17),f=new Form,h=new Form,steine=[],herd=[],heil=n===0,leer=n===2;
  const stein=(k,x,z,sc,r,ein,neig)=>steine.push([k,x,z,sc,r,ein,neig]);
  const{stange,zeltNach}=bausatz(W,{lx,lz,R,f,h,stein,kreis:()=>{}}),{matte,klotz,korb}=kleinkram({R,y});
  const B={f,h,R,y,stange,herd,matte,klotz,korb,n,heil,leer,A,L,lx,lz};
  for(const[i,q]of L.zelte.entries()){
   // Stufe 1: ein Zelt verbrannt, eines aufgerissen. Stufe 2: alle verfallen
   const art=heil?0:leer?(i%3===1?3:2):i===1?1:i===3?2:0;
   yield*zeltNach(...q.mitte,q.r,q.ho,q.wand,A.ton,{farbe:A.haut,muster:A.muster,nu:132,nv:34,...art?ruine(art,R,q,A):{}});
   if(art===1){yield;yield*asche(B,...q.mitte,q.r)}
   yield}
  feuerstelle(B);yield;yield*sitze(B);yield;
  for(const b of bauten(o.stil||id,!!o.ort,!!L.ufer)){const g=b(B);if(g?.next)yield*g;yield}
  const G=new T.Group;G.add(teil(yield*f.geoNach(),mat,0,1,3));yield;G.add(teil(yield*h.geoNach(),wind,0,1,3));
  G.traverse(o=>{if(o.isMesh)o.frustumCulled=true});
  G.add(...W.steinSatz(steine),...W.steinSatz(herd,1));
  return G}
 let bau=null,ziel=-1;
 const weiter=()=>{const r=bau.next();if(!r.done)return;
  for(const m of[...L.G.children])for(const o of[m,...m.children])o.geometry?.dispose();
  L.G.clear();L.G.add(r.value);L.gebaut=ziel;bau=null;K.fernNeu=true;W.neu=true};
 const fordere=()=>{if(L.gebaut!==L.n&&ziel!==L.n){ziel=L.n;bau=(o.form||baue)(L.n)}};
 // sofort fertig bauen (Laden, Pruefbilder)
 L.fertig=()=>{fordere();while(bau)weiter()};
 // 0 bewohnt, 1 nach einem verlorenen Ueberfall, 2 verlassen
 L.zustand=n=>{if(n===L.n)return;L.n=n;if(n===2)feuerAus()};
 L.zeige=an=>{L.wunsch=!!an};
 // Aus der Ferne: nur die Zelte, grob (ferne.js)
 let weitN=-1,weitM=null;const ferneFeuer={};
 const ohneFerne=()=>{weitN=-1;if(weitM){weitM.geometry.dispose();weitM.removeFromParent();weitM=null}};
 const ausDerFerne=(d,dt,an)=>{const ja=an&&!o.form&&!L.G.visible&&d<LAGERWEIT();
  if(ja&&weitN!==L.n){ohneFerne();weitN=L.n;if(L.n<2){const R=zufall(A.saat+L.n*17),{f,h}=grobeFormen(),{zeltNach}=bausatz(W,{lx,lz,R,f,h,stein:()=>{},kreis:()=>{}});for(const[i,q]of L.zelte.entries())if(!(L.n&&(i===1||i===3)))for(const _ of zeltNach(...q.mitte,q.r,q.ho,q.wand,A.ton,{farbe:A.haut,muster:A.muster,...GROB}));weitM=grobesNetz(h,wind);weitM.position.set(lx,0,lz);K.D.add(weitM)}}
  if(weitM)weitM.visible=ja;if(an&&L.n<2)fernesFeuer(S,ferneFeuer,lx,fuss,lz,d,dt);else ferneFeuer.an=0};
 const feuerAus=()=>{licht.an=false;if(L.f){P.sys=P.sys.filter(s=>s.st!==L.f);L.f=null}};
 const setzeAn=an=>{L.an=an;W.sperren=W.sperren.filter(q=>q.stamm!==id);if(an)W.sperren.push(...L.sperren);else feuerAus();L.beiWechsel?.(an)};
 // offen: nur im offenen Tal, in den klassischen Jagden bleibt der Platz leer
 L.schritt=(dt,offen=true)=>{
  const c=K.C.position,d=Math.hypot(c.x-lx,c.z-lz),an=L.wunsch&&offen&&(!fern||d<900);
  if(an!==L.an)setzeAn(an);
  // draussen gibt es viele Lager: weit fort gibt eines seinen Speicher wieder frei
  if(fern&&d>1300&&L.gebaut!==undefined&&!bau){for(const m of[...L.G.children])for(const o of[m,...m.children])o.geometry?.dispose();L.G.clear();L.gebaut=undefined;ziel=-1}
  L.nah=an&&d<SICHT;
  if(L.nah){fordere();if(bau){const t=performance.now();do weiter();while(bau&&performance.now()-t<2.2)}}
  L.G.visible=L.nah&&L.gebaut!==undefined;ausDerFerne(d,dt,L.wunsch&&offen);
  if(!L.nah){if(L.f)feuerAus();licht.an=an&&L.n<2&&d<600;return}
  licht.an=L.n<2;
  const brennt=L.n<2&&d<FEUER;
  if(brennt&&!P.sys.some(s=>s.st===L.f))L.f=P.feuer(lx,fuss+.10,lz,1);else if(!brennt&&L.f){feuerAus();licht.an=L.n<2}
  if(L.n===1&&d<FEUER)rauch(dt)};
 // das verbrannte Zelt schwelt noch
 const rauch=dt=>{const[x,z]=L.zelte[1].mitte;L.rt=(L.rt||0)+dt*3.2;
  while(L.rt>1){L.rt--;const a=Math.random()*6.28,r=Math.random()*1.3,X=lx+x+Math.cos(a)*r,Z=lz+z+Math.sin(a)*r;
   P.neu({x:X,y:fuss+.25,z:Z,vx:(Math.random()-.5)*.2,vy:.7+Math.random()*.5,vz:(Math.random()-.5)*.2,br:.14,w:.42,s0:.22,s1:2.1,a:.16,l:6.5,c:[.20,.19,.19],ein:.2});
   if(Math.random()<.35)P.neu({art:1,x:X,y:fuss+.2,z:Z,vx:(Math.random()-.5)*.3,vy:.6+Math.random()*.8,vz:(Math.random()-.5)*.3,br:.5,w:.25,tr:.6,s0:.006,s1:.002,l:1.6+Math.random(),c:[14,4.4,.8]})}};
 return L}

// Ein Viertel eines grossen Lagers (viertel.js). L={x,z}: Lager, V: Plan, fertig: so viele Zelte stehen, das naechste erst als Geruest; vier: auch Feuer, Sitze und Arbeitsplaetze.
// Generator wie baue(), liefert die Gruppe; Ursprung ist die Feuerstelle
export function*baueViertel(S,L,V,{stil='clan',fertig=4,grob=0}={}){
 const{W}=S,A=STAMM[stil],lx=L.x+V.x,lz=L.z+V.z,y=(x,z)=>W.hoehe(lx+x,lz+z),R=zufall(A.saat+V.nr*53+V.id.length*7+V.id.charCodeAt(0)),{f,h}=grob?grobeFormen():{f:new Form,h:new Form},steine=[],herd=[],ganz=fertig>=4;
 const stein=(k,x,z,sc,r,ein,neig)=>steine.push([k,x,z,sc,r,ein,neig]),{stange,zeltNach}=bausatz(W,{lx,lz,R,f,h,stein,kreis:()=>{}}),{matte,klotz,korb}=kleinkram({R,y}),rel=([x,z,...r])=>[x-V.x,z-V.z,...r];
 const zelte=V.zelte.map(q=>({...q,mitte:rel(q.mitte),tuer:rel(q.tuer),x:q.x-V.x,z:q.z-V.z}));
 for(const[i,q]of zelte.entries()){if(i>fertig)break;const bunt=(i+V.nr)%2;
  yield*zeltNach(...q.mitte,q.r,q.ho,q.wand,bunt?A.ton:.82+.22*R(),{...bunt?{farbe:A.haut,muster:A.muster}:{},nu:108,nv:28,nackt:i===fertig,...grob?GROB:{}});yield}
 if(grob){if(!h.i.length)return null;const m=grobesNetz(h,S.matWind??=werkstoff(W,{wind:1}));m.position.set(lx,0,lz);return m}
 const B={f,h,R,y,stange,herd,matte,klotz,korb,n:0,heil:true,leer:false,A,lx,lz,L:{zelte,staemme:V.staemme.map(rel),felle:V.felle.map(rel),bauten:{}}},U=V.bauten;
 if(ganz){feuerstelle(B);yield;yield*sitze(B);yield;
  B.L.bauten.trocken=B.L.bauten.fell=rel(U.a);if(U.a[3]==='haeng')trocken(B);else spannfell(B);yield;
  const b=rel(U.b);if(U.b[3]==='schlag'){klotz(f,b[0],b[1],.21,.40);const x=b[0]+Math.sin(b[2])*.72,z=b[1]+Math.cos(b[2])*.72;matte(f,x,z,.60,.48,b[2]+.3,[.80,.66,.52]);for(let i=0;i<20;i++){const a=R()*6.283,r=Math.sqrt(R())*.5;f.klinge(v3(x+Math.cos(a)*r,y(x,z)+.034,z+Math.sin(a)*r),v3(Math.cos(a*3),.05,Math.sin(a*3)).normalize(),v3(-Math.sin(a*3),0,Math.cos(a*3)),.03+R()*.05,.02+R()*.03,.008,i%7)}}
  else{B.L.bauten.holz=b;holzstoss(B)}
 }else{/* Baustelle: Stangen und Felle liegen bereit */const x0=0,z0=0;for(let i=0;i<9;i++){const w=.5+i*.06,l=1.5+R()*.25;f.rohr([v3(x0-Math.cos(w)*l,y(x0,z0)+.05+(i%3)*.06,z0-Math.sin(w)*l+i*.05),v3(x0+Math.cos(w)*l,y(x0,z0)+.06+(i%3)*.06,z0+Math.sin(w)*l+i*.05)],[.034,.026],A.holz,RI,{seg:7,sub:4,uv:.2})}for(let i=0;i<3;i++)matte(f,x0-1.3+i*.12,z0+1.5+i*.1,.62,.5,i*.7,A.fell)}
 yield;const G=new T.Group;G.add(teil(f,S.mat,0,1,3));yield;const wind=S.matWind??=werkstoff(W,{wind:1});if(h.p?.length||h.i?.length)G.add(teil(h,wind,0,1,3));
 G.traverse(o=>{if(o.isMesh)o.frustumCulled=true});for(const m of[...W.steinSatz(steine),...W.steinSatz(herd,1)])G.add(m);G.position.set(lx,0,lz);return G}

// ---- Zerstoerte Zelte: 1 verbrannt, 2 aufgerissen, 3 eingefallen ----
function ruine(art,R,q,A){
 const st=Array.from({length:11},()=>R()),ph=R()*6,rau=(u,v)=>.5+.22*Math.sin(u*19+ph)+.18*Math.sin(u*47+v*9+ph*2)+.10*Math.sin(u*113-v*31);
 if(art===1)return{stangen:i=>st[i]<.22?null:[.22+.62*st[i],KOHLE],loch:(u,v)=>v-.05-.50*rau(u,v)*(.12+.88*stufe(.24,.34,u)*stufe(.78,.68,u)),
  muster:(u,v,c)=>mal(c,Math.max(.05,.34-1.1*v))};
 const g=Math.sin(ph)*.5,z=Math.cos(ph)*.5;
 return{stangen:i=>st[i]<(art===3?.38:.12)?null:[art===3?.45+.5*st[i]:.92+.1*st[i],mal([1.0,.95,.9],.75)],
  loch:(u,v)=>{const r=rau(u,v),a=Math.sin(u*31+ph*3)*Math.sin(v*17+u*9+ph);return art===3?Math.max(v-.16-.62*r,(a-.72)*.5):Math.max(Math.min(a-.62,v-.12)*.5,v-.62-.5*r)},
  form:(p,u,v)=>{const s=art===3?.95:.22;p.y-=s*v*(1.1+.6*Math.sin(u*23+ph))*q.ho*.30;p.x+=g*v*s*1.6;p.z+=z*v*s*1.6},
  muster:(u,v,c)=>mal(A.muster(u,v,c),.62+.2*rau(u,v))}}
const stufe=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
// Brandfleck mit verkohlten Resten: matte Kohle, hier und da glimmt es, der Rand franst aus
function*asche({f,R,y},cx,cz,r){
 const i0=f.i.length,z0=f.z,rand=(u,v)=>v-.80+.11*Math.sin(u*31.4)+.08*Math.sin(u*69.1+v*7)+.10*Math.sin(u*150.8+v*23)*v;
 f.platte((u,v)=>{const a=u*6.2832,q=v*(r+.75),x=cx+Math.cos(a)*q,z=cz+Math.sin(a)*q;return v3(x,y(x,z)+.022-.014*v,z)},96,16,(u,v)=>[v<.6&&R()<.10?.22:0,1,1],6);
 yield;schneide(f,i0,z0,96,rand);
 for(let i=0;i<60;i++){if(i%8===0)yield;const a=R()*6.28,q=(r+.4)*(.75+.5*R()),x=cx+Math.cos(a)*q,z=cz+Math.sin(a)*q,l=.03+R()*.07;f.klinge(v3(x,y(x,z)+.012,z),v3(Math.cos(a*7),0,Math.sin(a*7)),v3(-Math.sin(a*7),0,Math.cos(a*7)),l,l*.8,.012,i%5,[.03,.028,.026])}
 for(let i=0;i<13;i++){const a=R()*6.28,q=R()*(r+.3),x=cx+Math.cos(a)*q,z=cz+Math.sin(a)*q,b=R()*3.14,l=.3+R()*.9;f.rohr([v3(x-Math.cos(b)*l,y(x,z)+.05,z-Math.sin(b)*l),v3(x+Math.cos(b)*l,y(x,z)+.07+.12*R(),z+Math.sin(b)*l)],[.045,.03],KOHLE,RI,{seg:7,sub:7,rau:.12,uv:.2})}}

// ---- Gemeinsames ----
function feuerstelle({f,R,y,herd,lx,lz,leer}){
 const g=y(0,0);for(let i=0;i<13;i++){const a=i/13*6.283;herd.push(['fels'+(i%3===0?1:0),lx+Math.cos(a)*.74,lz+Math.sin(a)*.74,.135+R()*.07,R()*6,.05,.9])}
 f.platte((u,v)=>{const a=u*6.283,r=v*.62;return v3(Math.cos(a)*r,g+(leer?.03:.09)*(1-v*v)+.02,Math.sin(a)*r)},24,6,(u,v)=>leer?[.24-.1*v+.05*R(),.23-.1*v,.22-.1*v]:[1.4*(1-v*v),1,1],leer?1:6);
 for(let i=0;i<(leer?4:8);i++){const a=i/8*6.283*(leer?2:1)+R()*.4;f.rohr([v3(Math.cos(a)*.62,g+.03,Math.sin(a)*.62),v3(Math.cos(a+.1)*(leer?.3:.12),g+(leer?.05:.34)+R()*.10,Math.sin(a+.1)*(leer?.3:.12))],[.055,.045],leer?KOHLE:i%3?[.9,.9,.9]:[.9,.5,1],leer?RI:i%3?RI:6,{seg:9,sub:9,uv:.3,rau:.06})}}
function*sitze({f,y,matte,korb,R,A,L,leer,heil}){
 for(const[x,z,r]of L.staemme){const dx=Math.cos(r)*.95,dz=Math.sin(r)*.95;f.rohr([v3(x-dx,y(x-dx,z-dz)+.18,z-dz),v3(x,y(x,z)+.19,z),v3(x+dx,y(x+dx,z+dz)+.18,z+dz)],[.21,.20,.19],A.holz,RI,{seg:14,sub:6,uv:.6,rau:.03})}
 if(leer)return;yield;
 for(const[x,z,q]of L.felle)matte(f,x,z,.52,.44,q,A.fell);
 const c=L.zelte[0];matte(f,c.x,c.z,.85,.62,c.yaw,mal(A.fell,1.15));
 for(const i of[0,2,3]){yield;const q=L.zelte[i],s=.95,x=q.x+Math.cos(q.yaw)*s,z=q.z-Math.sin(q.yaw)*s;korb(f,x+Math.sin(q.yaw)*.25,z+Math.cos(q.yaw)*.25,.17+.05*R(),.24,mal([.42,.29,.15],.6+.35*A.holz[0]))}
 if(!heil){for(let i=0;i<16;i++){const a=R()*6.28,r=4+R()*7,x=Math.cos(a)*r,z=Math.sin(a)*r;steckpfeil(f,v3(x,y(x,z),z),R)}}}
// im Boden steckender Pfeil
function steckpfeil(f,p,R){const d=v3((R()-.5)*1.1,1,(R()-.5)*1.1).normalize(),o=p.clone().addScaledVector(d,-.06),e=p.clone().addScaledVector(d,.62);
 f.rohr([o,e],.0065,C.hell,0,{seg:5});for(let i=0;i<3;i++){const a=i*2.09,n=v3(Math.cos(a),0,Math.sin(a)).addScaledVector(d,-(Math.cos(a)*d.x+Math.sin(a)*d.z)).normalize();f.feder(e.clone().addScaledVector(d,-.02),d.clone().negate(),n,.12,.018,i?C.feder:C.feder2)}}
// ganze Feder: beide Fahnen
const feder=(f,o,d,n,L,B,c)=>{f.feder(o,d,n,L,B,c);f.feder(o,d,n.clone().negate(),L,B,c)};
// Gestell mit Querstange zwischen a und b; liefert die Enden der Stange
function gestell({stange,y},x,z,q,l,ho,r=.03){
 const dx=Math.cos(q)*l/2,dz=-Math.sin(q)*l/2,a=v3(x-dx,0,z-dz),b=v3(x+dx,0,z+dz),n=v3(Math.sin(q),0,Math.cos(q));
 for(const e of[a,b]){const g=y(e.x,e.z);for(const s of[-1,1])stange(v3(e.x+n.x*.48*s,g-.1,e.z+n.z*.48*s),v3(e.x-n.x*.12*s,g+ho+.23,e.z-n.z*.12*s),r);e.y=g+ho}
 stange(a.clone().lerp(b,-.1),a.clone().lerp(b,1.1),r*.95);return[a,b]}
function trocken(B){const{h,R,L,leer}=B,[x,z,q]=L.bauten.trocken,[a,b]=gestell(B,x,z,q,2.6,1.6),d=b.clone().sub(a),dn=d.clone().normalize();if(leer)return;
 for(let i=0;i<13;i++){const o=a.clone().addScaledVector(d,.06+i*.072),l=.32+R()*.3,w=.036+R()*.03,ph=R()*6;h.platte((u,v)=>{const p=o.clone().addScaledVector(dn,(u-.5)*w*2*(1-.3*v));p.y+=.03-v*l;p.x+=Math.sin(v*5+ph)*.018;p.z+=Math.cos(v*4+ph)*.018;return p},3,7,()=>[.20,.048,.03],1)}}
function holzstoss({f,y,R,L,leer}){const[x,z,q]=L.bauten.holz,c=Math.cos(q),s=-Math.sin(q);for(let i=0;i<(leer?5:15);i++){const r=i<6?0:i<11?1:2,k=(i<6?i:i<11?i-5.5:i-10)-2.5,X=x+c*k*.17,Z=z+s*k*.17,g=y(x,z)+.08+r*.15,l=.42+R()*.08;f.rohr([v3(X+s*l,g,Z-c*l),v3(X-s*l,g,Z+c*l)],.08,B_HOLZ[i%2],i%2?RI:RI2,{seg:9,sub:7,uv:.35,rau:.04})}}
const B_HOLZ=[[1,1,1],[.9,.85,.8]];

// ---- Raben ----
const SCHWARZ=[.045,.045,.062],FEDER=SCHWARZ;
function rabenpfahl({f,h,y,R,stange,leer,A},x,z,ho,q){const SCHWARZ=A?.feder||FEDER;
 const g=y(x,z),n=v3(Math.sin(q),0,Math.cos(q)),s=v3(n.z,0,-n.x),kipp=leer?.28:0,top=v3(x+s.x*kipp*ho,g+ho,z+s.z*kipp*ho),fu=v3(x,g-.2,z);
 stange(fu,top,.036,RI,[.7,.65,.62]);const quer=top.clone().addScaledVector(v3(0,-1,0),.28);
 stange(quer.clone().addScaledVector(s,-.42),quer.clone().addScaledVector(s,.42),.018,RI,[.7,.65,.62]);
 const zahl=leer?5:13;for(let i=0;i<zahl;i++){const t=(i+.5)/zahl*2-1,o=quer.clone().addScaledVector(s,t*.40),d=v3(s.x*t*.35+(R()-.5)*.1,-1,s.z*t*.35+(R()-.5)*.1).normalize();feder(h,o,d,v3(s.x,0,s.z),.40+.22*R(),.045,i%5===2?[.55,.53,.50]:SCHWARZ)}
 for(let k=0;k<3;k++)f.wickel(fu.clone().lerp(top,.45+k*.12),fu.clone().lerp(top,.48+k*.12),.042,4,.006,C.ocker)}
function rabentotem({f,h,y,L,leer}){
 const[x,z,q]=L.bauten.totem,g=y(x,z),v=v3(Math.sin(q),0,Math.cos(q)),s=v3(v.z,0,-v.x),kipp=leer?.10:0,um=(a,b,c)=>v3(x,g,z).addScaledVector(v,a).addScaledVector(s,c+kipp*b).add(v3(0,b,0));
 f.rohr([um(0,-.3,0),um(0,1.4,0),um(0,2.75,0)],[.15,.13,.115],[.75,.68,.64],RI,{seg:12,sub:5,uv:.45,rau:.05});
 // Kopf mit Schnabel, Blick nach draussen: aus demselben Stamm geschnitzt, der Pfahl laeuft als Hals in den Kopf (HO: Holz ohne Rinde, verwittert)
 const HO=28,DU=[.62,.54,.48],KE=[.030,.024,.021];
 f.rohr([um(0,2.60,0),um(0,2.76,0),um(-.045,2.92,0),um(-.02,3.07,0),um(.10,3.115,0),um(.215,3.045,0),um(.36,2.965,0),um(.54,2.87,0),um(.69,2.755,0)],[.122,.140,.166,.176,.160,.118,.080,.052,.012],DU,HO,{seg:16,sub:6,uv:.8,rau:.05});
 // Halskrause aus drei Reihen eingeschnittener Federn, Schnabelspalt, Kerben am Schnabelansatz
 for(let r=0;r<3;r++)for(let k=0;k<9;k++){const a=(k+r*.5)/9*2*PI,b=2.90-r*.105,w=[.162,.144,.128][r],m=[-.040,-.012,0][r];for(const e of[-1,1])f.rohr([um(Math.cos(a+e*.30)*w+m,b,Math.sin(a+e*.30)*w),um(Math.cos(a)*(w-.010)+m*.4,b-.085,Math.sin(a)*(w-.010))],[.0065,.0045],KE,1,{seg:4})}
 for(const e of[-1,1]){f.rohr([um(.205,2.995,e*.112),um(.36,2.945,e*.075),um(.54,2.855,e*.047),um(.655,2.775,e*.018)],[.007,.007,.006,.003],KE,1,{seg:5,sub:4});
  for(let k=0;k<3;k++)f.rohr([um(.235-k*.03,3.10-k*.004,e*(.078+k*.022)),um(.215-k*.03,3.02,e*(.111+k*.013))],.005,KE,1,{seg:4});
  // Augen: Scheiben aus Knochen, eingelassen
  f.rohr([um(.095,3.110,e*.135),um(.100,3.114,e*.176)],[.034,.029],C.knochen.map(c=>c*.5),1,{seg:12});f.rohr([um(.101,3.115,e*.172),um(.102,3.116,e*.181)],[.019,.017],KE,1,{seg:8})}
 // ausgebreitete Fluegel
 for(const e of[-1,1]){f.rohr([um(0,2.42,0),um(-.02,2.60,e*.62),um(-.06,2.50,e*1.25)],[.05,.040,.022],[.7,.64,.6],RI,{seg:8,sub:5});
  for(let i=0;i<(leer?6:12);i++){const t=(i+.6)/12,o=um(-.03,2.47+.13*Math.sin(t*2.6),e*(.10+t*1.14)),w=.10+1.12*t,d=v3(0,-Math.cos(w),0).addScaledVector(s,e*Math.sin(w)).normalize(),nn=v3().crossVectors(d,v).normalize();feder(h,o,d,nn,.62+.42*t,.075,i%4===3?[.10,.10,.13]:SCHWARZ)}}
 for(let k=0;k<4;k++)f.wickel(um(0,.8+k*.34,0),um(0,.86+k*.34,0),.150-k*.005,5,.009,k%2?[.55,.52,.48]:C.ocker)}
function bogengestell(B){const{f,h,L,R,leer}=B,SCHWARZ=B.A?.feder||FEDER,[x,z,q]=L.bauten.gestell,[a,b]=gestell(B,x,z,q,2.7,1.75),d=b.clone().sub(a),n=v3(Math.sin(q),0,Math.cos(q));if(leer)return;
 for(let i=0;i<5;i++){const o=a.clone().addScaledVector(d,.12+i*.19),H=.80,m=o.clone().add(v3(0,-.72,0)).addScaledVector(n,.07),bi=t=>m.clone().add(v3(0,t*H,0)).addScaledVector(d.clone().normalize(),.17*(1-t*t));
  f.rohr([-1,-.6,-.2,.2,.6,1].map(bi),t=>.016-.008*Math.abs(t*2-1),[.20,.13,.08],0,{seg:8,sub:4});f.rohr([bi(-1),bi(1)],.0028,C.sehne,4,{seg:4});f.wickel(bi(-.09),bi(.09),.018,8,.003,C.leder)}
 // zwei Koecher
 for(const t of[-.02,1.02]){const o=a.clone().addScaledVector(d,t).add(v3(0,-.15,0)).addScaledVector(n,.10);f.rohr([o,o.clone().add(v3(0,-.55,0))],[.075,.055],[.42,.36,.36],LE,{seg:11,sub:7,uv:.5});for(let k=0;k<7;k++){const p=o.clone().add(v3((R()-.5)*.09,.0,(R()-.5)*.09));f.rohr([p,p.clone().add(v3(0,.16,0))],.005,C.hell,0,{seg:4});h.feder(p.clone().add(v3(0,.16,0)),v3(0,-1,0),v3(R()-.5,0,R()-.5).normalize(),.12,.018,SCHWARZ)}}}
// Ausguck: Buehne auf vier Pfaehlen mit Leiter
function ausguck({f,h,y,L,R,stange,leer,heil,A}){const SCHWARZ=A?.feder||FEDER;
 const[x,z,q]=L.bauten.ausguck,g=y(x,z),v=v3(Math.sin(q),0,Math.cos(q)),s=v3(v.z,0,-v.x),um=(a,b,c)=>v3(x,g+b,z).addScaledVector(v,a).addScaledVector(s,c),H=3.3,c=A.holz.map(e=>e*1.2);
 for(const a of[-1,1])for(const b of[-1,1])stange(um(a*1.15,-.25,b*1.15),um(a*.82,H+(leer&&a>0?.1:1.05),b*.82),.075,RI,c);
 for(const a of[-1,1]){stange(um(a*1.0,.9,-1.05),um(a*.88,2.4,.92),.035,RI,c);stange(um(-.92,2.4,a*.92),um(1.05,.9,a*1.02),.035,RI,c);for(const k of[0,.5,.95])if(!(leer&&k))stange(um(a*.86,H+.05+k,-1.0),um(a*.86,H+.05+k,1.0),.038,RI,c)}
 for(let i=0;i<13;i++){if(leer&&i%4===1)continue;const b=-.95+i*.158;f.rohr([um(-1.05-R()*.08,H+.13,b),um(1.05+R()*.08,H+.13,b)],.075,c,i%2?RI:RI2,{seg:8,sub:7,uv:.3,rau:.04})}
 // Leiter an der Lagerseite
 for(const b of[-.24,.24])stange(um(-1.75,-.1,b),um(-1.0,H+.55,b),.035,RI,c);for(let k=0;k<9;k++){const t=(k+.7)/9.6;stange(um(-1.75+.75*t,H*t*1.1,-.30),um(-1.75+.75*t,H*t*1.1,.30),.021,RI,c)}
 if(heil)h.platte((u,w)=>{const p=um(.86+.02*Math.sin(u*9),H+.10+w*.92-.05*Math.sin(u*PI)*w,-.95+u*1.9);p.tu=u*1.6;p.tv=w*.9;return p},16,8,(u,w)=>mal(A.haut,1.1+.3*Math.sin(u*7+w*3)),LE);
 if(!leer)for(let i=0;i<7;i++){const t=i/6*2-1;feder(h,um(.90,H+1.0,t*.8),v3(v.x*.15,-1,v.z*.15).normalize(),s,.34+.12*R(),.04,SCHWARZ)}}
const federpfaehle=B=>{for(const n of['pfahl0','pfahl1','pfahl2','pfahl3']){const[x,z,q]=B.L.bauten[n];rabenpfahl(B,x,z,n<'pfahl2'?3.5:2.9,q)}};

// ---- Baeren ----
const OCKER=[.42,.10,.035],ROT=OCKER;
function schaedel(f,um,k=1){const K=C.knochen,D=[.035,.025,.02],dick=[.004,.098,.158,.150,.100,.080,.045];
 f.rohr([um(-.285*k,.035*k,0),um(-.245*k,.05*k,0),um(-.13*k,.09*k,0),um(.02*k,.08*k,0),um(.17*k,.00,0),um(.31*k,-.05*k,0),um(.37*k,-.07*k,0)],t=>{const i=Math.min(5,t*6|0),q=t*6-i;return k*(dick[i]+(dick[i+1]-dick[i])*(i?q:Math.sqrt(q)))},K,2,{seg:16,sub:6});
 for(const e of[-1,1]){
  f.rohr([um(-.12*k,-.03*k,e*.12*k),um(-.02*k,-.06*k,e*.205*k),um(.10*k,-.05*k,e*.17*k),um(.18*k,-.03*k,e*.09*k)],[.022*k,.026*k,.026*k,.020*k],K,2,{seg:8,sub:5});
  f.rohr([um(.085*k,.035*k,e*.105*k),um(.10*k,.045*k,e*.138*k)],[.050*k,.040*k],D,1,{seg:11});
  f.rohr([um(.345*k,-.028*k,e*.016*k),um(.374*k,-.046*k,e*.018*k)],[.017*k,.021*k],D,1,{seg:9});
  f.rohr([um(.325*k,-.09*k,e*.052*k),um(.345*k,-.17*k,e*.058*k),um(.335*k,-.225*k,e*.054*k)],[.021*k,.016*k,.003*k],[.72,.66,.50],2,{seg:8,sub:4});
  for(let i=0;i<4;i++)f.rohr([um((.25-i*.045)*k,-.09*k,e*(.060+i*.006)*k),um((.25-i*.045)*k,-.130*k,e*(.060+i*.006)*k)],[.015*k,.007*k],[.68,.62,.47],2,{seg:6});
  f.rohr([um(-.10*k,-.10*k,e*.115*k),um(.03*k,-.215*k,e*.10*k),um(.20*k,-.235*k,e*.06*k),um(.32*k,-.215*k,e*.022*k)],[.030*k,.034*k,.028*k,.022*k],K,2,{seg:8,sub:5});
  f.rohr([um(.30*k,-.20*k,e*.035*k),um(.315*k,-.135*k,e*.040*k)],[.016*k,.003*k],[.72,.66,.50],2,{seg:7})}}
function baerentotem({f,h,y,L,R,stange,leer}){
 const[x,z,q0]=L.bauten.totem,q=q0+PI,g=y(x,z),v=v3(Math.sin(q),0,Math.cos(q)),s=v3(v.z,0,-v.x),um0=(a,b,c)=>v3(x,g,z).addScaledVector(v,a).addScaledVector(s,c).add(v3(0,b,0));
 f.rohr([um0(0,-.3,0),um0(0,1.1,0),um0(0,2.25,0)],[.18,.165,.15],[1.15,.72,.52],RI,{seg:13,sub:5,uv:.45,rau:.05});
 const Y=leer?.28:2.45,X=leer?.55:.08;schaedel(f,(a,b,c)=>um0(X+a*(leer?.9:1),Y+b,c+(leer?.3:0)),1.35);
 // Fell mit Tatzen ueber den Schultern
 if(!leer){h.platte((u,w)=>{const a=(u-.5)*2.5,r=.21+.10*w+.03*Math.sin(u*17);const p=um0(-Math.cos(a)*r,2.28-w*1.35*(1-.25*Math.abs(u-.5)*2)+.04*Math.sin(u*11),Math.sin(a)*r*1.35);p.tu=u*1.1;p.tv=w*1.3;return p},18,14,(u,w)=>mal([.30,.17,.10],.7+.5*R()),LE);
  stange(um0(.02,1.75,-.75),um0(.02,1.92,.75),.04,RI,[1.1,.8,.6]);for(const e of[-1,1]){for(let i=0;i<4;i++)f.rohr([um0(.05,1.84,e*(.60+i*.045)),um0(.10,1.73,e*(.60+i*.047)),um0(.07,1.64,e*(.60+i*.047))],[.014,.011,.002],[.10,.085,.07],2,{seg:6,sub:3});for(let k=0;k<3;k++)f.rohr([um0(.02,1.80,e*(.30+k*.12)),um0(.03,1.42-.1*R(),e*(.30+k*.12))],[.010,.008],OCKER,1,{seg:5})}}
 for(let k=0;k<4;k++)f.wickel(um0(0,.45+k*.30,0),um0(0,.56+k*.30,0),.178-k*.004,7,.010,k%2?[.55,.42,.28]:OCKER)}
function keule(f,o,d,n,l,art){const e=o.clone().addScaledVector(d,l),m=o.clone().addScaledVector(d,l*.62);
 f.rohr([o,m,e],art?[.020,.024,.030]:[.021,.032,.075],C.holz,0,{seg:10,sub:6,rau:.05});f.wickel(o.clone().addScaledVector(d,.03),o.clone().addScaledVector(d,.22),.0245,12,.003,C.leder);
 if(art){f.klinge(e.clone().addScaledVector(d,-.06).addScaledVector(n,-.10),n,d,.24,.13,.075,11);f.wickel(e.clone().addScaledVector(d,-.12),e.clone().addScaledVector(d,.02),.040,9,.005,C.sehne)}
 else for(let i=0;i<6;i++){const a=i*1.05,b=v3().crossVectors(d,n),w=n.clone().multiplyScalar(Math.cos(a)).addScaledVector(b,Math.sin(a)),p=e.clone().addScaledVector(d,-.05-.045*(i%3));f.rohr([p.clone().addScaledVector(w,.05),p.clone().addScaledVector(w,.115)],[.014,.002],C.knochen,2,{seg:6})}}
function*keulengestell(B){const{f,L,leer,y}=B,[x,z,q]=L.bauten.gestell,[a,b]=gestell(B,x,z,q,2.6,1.25,.036),d=b.clone().sub(a),n=v3(Math.sin(q),0,Math.cos(q));if(leer)return;
 for(let i=0;i<7;i++){yield;const t=.06+i*.147,p=a.clone().addScaledVector(d,t).addScaledVector(n,.42),g=y(p.x,p.z),o=v3(p.x,g+.02,p.z),e=a.clone().addScaledVector(d,t).addScaledVector(n,.05),dir=e.clone().sub(o).normalize();
  if(i%3===2){f.rohr([o,o.clone().addScaledVector(dir,2.3)],[.017,.014],[.36,.20,.11],0,{seg:8,sub:8});f.klinge(o.clone().addScaledVector(dir,2.24),dir,v3(d.x,0,d.z).normalize(),.22,.075,.018,9+i);f.wickel(o.clone().addScaledVector(dir,2.16),o.clone().addScaledVector(dir,2.30),.018,10,.003,OCKER)}
  // Keulen lehnen mit dem Kopf nach unten
  else keule(f,o.clone().addScaledVector(dir,1.12),dir.clone().negate(),n,1.0,i%3)}}
function*palisade({f,y,L,R,n,leer,A}){let vor=null;const OCKER=A?.band||ROT;
 for(const[i,[x,z,q]]of L.wall.entries()){if(i%5===4)yield;const g=y(x,z),fort=leer?i%5===2:n===1&&i%9===4,v=v3(Math.sin(q),0,Math.cos(q)),s=v3(v.z,0,-v.x),ho=1.95+R()*.45,r=.115+R()*.035,
   a=fort?v3(x,g+.12,z):v3(x,g-.3,z),e=fort?a.clone().addScaledVector(v,ho*.9).addScaledVector(s,(R()-.5)*1.2).setY(g+.14):v3(x,g+ho,z).addScaledVector(v,.16+R()*.10).addScaledVector(s,(R()-.5)*.10);
  f.rohr([a,a.clone().lerp(e,.5),a.clone().lerp(e,.84),e],[r*1.08,r,r*.95,.012],[.98,.74,.58],i%3?RI:RI2,{seg:10,sub:4,uv:.4,rau:.05});
  if(!fort&&i%7===3)f.wickel(a.clone().lerp(e,.70),a.clone().lerp(e,.76),r*1.02,4,.011,OCKER);
  const p=fort?null:[a.clone().lerp(e,.42).addScaledVector(v,-.13),a.clone().lerp(e,.74).addScaledVector(v,-.12)];
  if(p&&vor&&vor[0].distanceTo(p[0])<1.1)for(const k of[0,1])f.rohr([vor[k],p[k]],.042,[.95,.75,.6],RI,{seg:7,sub:2,uv:.2,deckel:0});vor=p}}
function spannfell({f,h,y,L,stange,leer,A}){const[x,z,q]=L.bauten.fell,g=y(x,z),n=v3(Math.sin(q),0,Math.cos(q)),s=v3(n.z,0,-n.x),e=(u,v)=>v3(x,g+.15+v*1.75,z).addScaledVector(s,(u-.5)*2.4).addScaledVector(n,v*.35);
 for(const u of[0,1])stange(e(u,-.12),e(u,1.12),.038);stange(e(-.07,0),e(1.07,0),.032);stange(e(-.07,1),e(1.07,1),.032);stange(e(.5,1).addScaledVector(n,1.2).setY(g-.1),e(.5,1),.032);if(leer)return;
 const form=(u,v)=>{const k=.80+.10*Math.sin(u*9+v*4)+.10*Math.cos(v*11),p=e((u-.5)*k+.5,(v-.5)*k*.97+.5);p.tu=u*1.4;p.tv=v*1.3;return p};
 h.platte(form,18,16,(u,v)=>mal([1.25,.72,.46],.8+.25*Math.hypot(u-.5,v-.5)+.08*Math.sin(u*31)*Math.sin(v*27)),LE);
 for(let i=0;i<22;i++){const t=i/22*4,w=t|0,k=t-w,uv=w===0?[k,0]:w===1?[1,k]:w===2?[1-k,1]:[0,1-k];f.rohr([form(...uv),e(...uv)],.004,C.sehne,4,{seg:4,sub:1})}}
// Haufen aus Mammutknochen
function knochen({f,y,L,R}){const[x,z]=L.bauten.knochen,g=y(x,z);for(let i=0;i<15;i++){const a=R()*3.14,b=R()*6.28,q=R()*.6,l=.35+R()*.45,X=x+Math.cos(b)*q,Z=z+Math.sin(b)*q,Y=g+.08+.34*(1-q)*R(),d=v3(Math.cos(a)*l,(R()-.4)*.25,Math.sin(a)*l),o=v3(X,Y,Z);
  f.rohr([o.clone().sub(d),o.clone().addScaledVector(d,-.8),o,o.clone().addScaledVector(d,.8),o.clone().add(d)],[.075,.050,.038,.050,.080],mal(C.knochen,.8+.3*R()),2,{seg:9,sub:3})}
 for(const s of[-1,1])f.rohr([v3(x+s*.3,g,z+.4),v3(x+s*.75,g+.55,z+.55),v3(x+s*.62,g+1.25,z+.35),v3(x+s*.15,g+1.6,z+.1)],[.085,.080,.060,.012],[.74,.64,.46],2,{seg:12,sub:7})}

// ---- Otter ----
function ottertotem({f,y,L,leer}){
 const[x,z,q]=L.bauten.totem,g=y(x,z),v=v3(Math.sin(q),0,Math.cos(q)),s=v3(v.z,0,-v.x),k=leer?.12:0,um=(a,b,c)=>v3(x,g,z).addScaledVector(v,a).addScaledVector(s,c+k*b).add(v3(0,b,0)),H=[.46,.34,.22],D=[.30,.21,.13];
 f.rohr([um(0,-.3,0),um(0,1.0,0),um(0,1.85,0)],[.145,.13,.125],[1.3,1.2,1.05],RI2,{seg:12,sub:5,uv:.4,rau:.04});
 // aufrechter Otter mit Fisch in den Pfoten
 f.rohr([um(-.02,1.80,0),um(.00,2.02,0),um(.03,2.28,0),um(.02,2.50,0),um(.03,2.66,0)],[.150,.165,.140,.105,.085],H,0,{seg:14,sub:5});
 f.rohr([um(-.07,2.74,0),um(.02,2.79,0),um(.13,2.77,0),um(.23,2.73,0)],[.05,.112,.092,.035],H,0,{seg:13,sub:5});
 for(const e of[-1,1]){f.rohr([um(-.02,2.86,e*.075),um(-.02,2.90,e*.095)],[.030,.022],D,0,{seg:7});f.rohr([um(.135,2.80,e*.062),um(.150,2.805,e*.072)],[.014,.010],[.02,.02,.02],2,{seg:7});f.rohr([um(.05,2.42,e*.12),um(.17,2.34,e*.13),um(.24,2.40,e*.05)],[.045,.036,.028],D,0,{seg:8,sub:4});f.rohr([um(.0,1.86,e*.13),um(.13,1.85,e*.15)],[.06,.04],D,0,{seg:8})}
 f.rohr([um(-.12,1.90,0),um(-.26,1.62,.03),um(-.20,1.25,.08),um(-.17,1.0,.02)],[.075,.060,.042,.015],D,0,{seg:9,sub:5});
 f.rohr([um(.26,2.34,-.26),um(.27,2.40,-.05),um(.27,2.40,.12),um(.26,2.37,.24)],[.008,.050,.045,.012],C.knochen,2,{seg:9,sub:5});f.platte((u,w)=>um(.265,2.37+(w-.5)*.13*(.3+u),.24+u*.09),2,2,()=>C.knochen,2);
 for(let i=0;i<4;i++)f.wickel(um(0,.45+i*.32,0),um(0,.52+i*.32,0),.142-i*.004,4,.012,i%2?[.35,.55,.62]:[.80,.78,.72])}
// aufgeschnittener Fisch, am Schwanz aufgehaengt
function fisch(h,o,q,l,R){const c=Math.cos(q),s=-Math.sin(q),ph=R()*6,rot=R();
 h.platte((u,v)=>{const w=v<.12?.05*(1-v/.12)+.012:.012+.075*Math.sin(PI*Math.min(1,(v-.12)/.80))**.7*(v>.90?1-(v-.9)*5:1),a=(u-.5)*2;return v3(o.x+c*a*w*l*2+.03*Math.sin(ph+v*3)*(1-Math.abs(a)),o.y+.02-v*l,o.z+s*a*w*l*2+.05*Math.abs(a)*Math.sin(ph))},4,9,(u,v)=>{const e=Math.abs(u-.5)*2;return v<.12?[.30,.27,.22]:e<.75?[.50+.15*rot,.27+.08*rot,.16+.05*rot]:[.42,.41,.37]},1)}
const fischgestelle=B=>{const{h,L,R,leer,n}=B;for(const[k,hoch]of[['gestell',1.7],['trocken',1.55]]){const[x,z,q]=L.bauten[k];for(const v of[-.42,.42]){const X=x+Math.sin(q)*v,Z=z+Math.cos(q)*v,[a,b]=gestell(B,X,Z,q,3.7,hoch,.028),d=b.clone().sub(a);if(leer||n===1&&k==='trocken'&&v>0)continue;for(let i=0;i<14;i++)if(R()<.93)fisch(h,a.clone().addScaledVector(d,.05+i*.069),q+(R()-.5)*.5,.40+R()*.20,R)}}};
// Einbaum: Rumpf aussen und innen, Rand, zwei Querhoelzer
function einbaum({f,y,R},x,z,q,voll){const LG=2.45,v=v3(Math.sin(q),0,Math.cos(q)),s=v3(v.z,0,-v.x),yb=t=>Math.max(y(x+v.x*t,z+v.z*t),-.13),y0=yb(-LG*.8),y1=yb(LG*.8);
 const breit=u=>.40*Math.pow(Math.max(0,1-Math.pow(Math.abs(u),3.1)),.62)+.012,heb=u=>.16*Math.pow(Math.abs(u),4);
 const pt=(u,w,i)=>{const a=(w-.5)*PI,b=breit(u)-(i?.045:0),t=.44-(i?.05:0);return v3(x,y0+(y1-y0)*(u*.5+.5)+.02+heb(u)+(i?.05:0)+t*(1-Math.cos(a)**.72)*1.0,z).addScaledVector(v,u*LG*(i?.955:1)).addScaledVector(s,Math.sin(a)*b*(1+.10*Math.cos(a)))};
 const hell=[1.0,.86,.70];f.platte((u,w)=>{const p=pt(u*2-1,w,0);p.tu=w*.9;p.tv=u*4;return p},34,12,()=>hell,RI2);f.platte((u,w)=>{const p=pt(u*2-1,1-w,1);p.tu=w*.8;p.tv=u*4;return p},34,12,(u,w)=>mal([.30,.19,.11],.7+.6*Math.abs(w-.5)),0);
 for(const w of[0,1])f.rohr(Array.from({length:15},(_,i)=>{const u=i/14*2-1,a=pt(u,w,0),b=pt(u,w,1);return a.lerp(b,.5)}),.030,[.42,.30,.19],0,{seg:7,sub:2});
 for(const u of[-.38,.30]){const a=pt(u,0,0),b=pt(u,1,0);f.rohr([a.add(v3(0,-.05,0)),b.add(v3(0,-.05,0))],.036,[.46,.33,.20],0,{seg:7})}
 if(voll){const p=pt(-.1,.5,1).add(v3(0,.30,0)),d=v.clone().multiplyScalar(.95).addScaledVector(s,.22).add(v3(0,.06,0)).normalize();f.rohr([p.clone().addScaledVector(d,-.85),p.clone().addScaledVector(d,.55)],.017,C.hell,0,{seg:7,sub:7});f.platte((a,b)=>p.clone().addScaledVector(d,.5+b*.52).addScaledVector(s,(a-.5)*.19*Math.sin(PI*(.18+b*.74))),4,7,()=>C.hell,0)}}
// Netz zwischen zwei Pfaehlen
function netz({f,y,R,stange,leer},x,z,q,l,ho){const s=v3(Math.cos(q),0,-Math.sin(q)),a=v3(x,0,z).addScaledVector(s,-l/2),b=v3(x,0,z).addScaledVector(s,l/2),n=v3(Math.sin(q),0,Math.cos(q)),NX=leer?9:19,NY=9;
 for(const p of[a,b]){const g=y(p.x,p.z);stange(v3(p.x,g-.3,p.z),v3(p.x,g+ho+.25,p.z),.038);p.y=g+ho}
 const pt=(u,v)=>a.clone().lerp(b,u).add(v3(0,-(ho-.35)*v-.30*Math.sin(PI*u)*(1-.25*v),0)).addScaledVector(n,.10*Math.sin(u*9+v*4)*v),F=[.50,.42,.29];
 for(let i=0;i<=NX;i++){const u=i/NX;if(leer&&i%4===2)continue;f.rohr([0,.33,.66,1].map(v=>pt(u,v)),.0055,F,4,{seg:4,sub:2,deckel:0})}
 for(let j=0;j<=NY;j++){if(leer&&j>4)continue;f.rohr(Array.from({length:8},(_,i)=>pt(i/7,j/NY)),j?.0055:.012,F,4,{seg:4,sub:2,deckel:0})}
 for(let i=0;i<9;i++){const p=pt((i+.5)/9,1.01);f.rohr([p.clone().add(v3(0,.03,0)),p.clone().add(v3(0,-.035,0))],[.028,.034],i%2?[.22,.21,.20]:[.30,.28,.26],2,{seg:7,sub:7,rau:.1})}}
function ufer(B){const{L,leer,heil,f,R,y}=B,[a,b,c]=L.ufer;
 for(const[i,[x,z,q]]of[a,b].entries())if(!(leer&&i))einbaum(B,x-Math.sin(q)*1.1,z-Math.cos(q)*1.1,q+(i?.16:-.10),heil);
 netz(B,c[0]-Math.sin(c[2])*4.2,c[1]-Math.cos(c[2])*4.2,c[2],3.4,1.75);if(!leer)netz(B,c[0]-Math.sin(c[2])*6.4,c[1]-Math.cos(c[2])*6.4,c[2]+.2,2.8,1.6);
 // Pfosten zum Anbinden
 for(const[x,z,q]of[a,b]){const X=x-Math.sin(q)*4.0,Z=z-Math.cos(q)*4.0,g=y(X,Z);f.rohr([v3(X,g-.2,Z),v3(X,g+.62,Z)],[.055,.045],[1.2,1.1,.95],RI2,{seg:8,sub:3});f.rohr([v3(X,g+.42,Z),v3(X+Math.sin(q)*.9,g+.08,Z+Math.cos(q)*.9),v3(X+Math.sin(q)*1.7,y(X+Math.sin(q)*1.7,Z+Math.cos(q)*1.7)+.40,Z+Math.cos(q)*1.7)],.011,[.45,.38,.27],4,{seg:5,sub:5})}}
// Zeichen des Clans: Pfahl mit Querholz, daran ein bemaltes Fell und Knochen, oben ein Geweih
export function clanzeichen({f,h,y,stange,leer,L},ort){
 const[x,z,q]=ort||L.bauten.totem,g=y(x,z),n=v3(Math.sin(q),0,Math.cos(q)),s=v3(n.z,0,-n.x),um=(a,b,c)=>v3(x,g+b,z).addScaledVector(n,a).addScaledVector(s,c),HO=[.80,.66,.54];
 stange(um(0,-.3,0),um(.02,3.5,.03),.052,RI,HO);stange(um(.06,2.86,-.74),um(.06,2.92,.74),.026,RI,HO);
 for(let k=0;k<4;k++)f.wickel(um(.03,2.80+k*.035,0),um(.03,2.83+k*.035,0),.064,4,.008,C.ocker);
 if(leer)return;
 // Fell, unten ausgefranst, mit zwei Streifen und dem Kreis des Feuers
 h.platte((u,v)=>{const w=(u-.5)*(1.18-.16*v),b=2.86-v*(1.36+.10*Math.sin(u*23)+.06*Math.sin(u*51));return um(.08+.05*Math.sin(v*4+u*3),b,w)},26,26,(u,v)=>{const a=(u-.5)*1.05,b=(v-.46)*1.36,r=Math.hypot(a,b);return Math.abs(r-.27)<.035||r<.085||Math.abs(v-.84)<.022||Math.abs(v-.12)<.018?[.60,.13,.07]:[1.15,.90,.64]},1);
 // Geweih: zwei Stangen mit Enden
 for(const e of[-1,1]){const p=[um(0,3.42,.03+e*.04),um(-.03,3.62,e*.20),um(-.02,3.88,e*.34),um(.05,4.14,e*.36)];f.rohr(p,[.026,.022,.017,.008],C.knochen||[1.1,1.0,.82],0,{seg:8,sub:5});for(const[i,l]of[[1,.20],[2,.22]])f.rohr([p[i],p[i].clone().add(v3(n.x*l*.7,l*.7,n.z*l*.7))],[.014,.005],C.knochen||[1.1,1.0,.82],0,{seg:6,sub:3})}
 for(const c of[-.62,-.40,.44,.64])f.rohr([um(.07,2.86,c),um(.08,2.52,c+.02)],.004,[.4,.3,.2],0,{seg:4}),f.rohr([um(.08,2.53,c+.02),um(.09,2.33,c+.03)],[.017,.013],C.knochen||[1.1,1.0,.82],0,{seg:6})}
const KLEINBAU={
 raben:[rabentotem,bogengestell,trocken,B=>{for(const n of['pfahl0','pfahl1']){const[x,z,q]=B.L.bauten[n];rabenpfahl(B,x,z,3.3,q)}},holzstoss],
 baeren:[baerentotem,keulengestell,trocken,spannfell,holzstoss],
 otter:[ottertotem,fischgestelle,holzstoss],
 clan:[B=>clanzeichen(B),bogengestell,trocken,holzstoss]};
// Freier Platz: kalte Feuerstelle eines alten Lagers; zeichen: der Clan hat hier sein Zeichen aufgestellt
export function bauePlatz(S,p,zeichen){
 const{W,K}=S,lx=p.x,lz=p.z,y=(x,z)=>W.hoehe(lx+x,lz+z),mat=S.mat,wind=S.matWind??=werkstoff(W,{wind:1}),R=zufall(p.id.length*131+Math.abs(p.x|0)),f=new Form,h=new Form,herd=[],steine=[];
 const{stange}=bausatz(W,{lx,lz,R,f,h,stein:()=>{},kreis:()=>{}});
 feuerstelle({f,R,y,herd,lx,lz,leer:!zeichen});
 for(let i=0;i<4;i++){const a=p.tor+.7+i*1.5,r=2.5+R()*.4;steine.push(['fels'+(i%2),lx+Math.sin(a)*r,lz+Math.cos(a)*r,.34+R()*.12,R()*6,.10,.6])}
 if(zeichen)clanzeichen({f,h,y,stange},[Math.sin(p.tor)*2.1,Math.cos(p.tor)*2.1,p.tor]);
 const G=new T.Group;G.position.set(lx,0,lz);G.add(teil(f,mat,0,1,3));if(zeichen)G.add(teil(h,wind,0,1,3));
 G.add(...W.steinSatz(steine),...W.steinSatz(herd,1));K.D.add(G);K.fernNeu=W.neu=true;
 return{G,weg(){for(const m of[...G.children])for(const o of[m,...m.children])o.geometry?.dispose();G.removeFromParent();K.fernNeu=W.neu=true}}}
const BAUTEN={
 raben:[rabentotem,bogengestell,trocken,ausguck,federpfaehle,holzstoss],
 baeren:[baerentotem,keulengestell,palisade,trocken,spannfell,knochen,holzstoss],
 otter:[ottertotem,fischgestelle,ufer,holzstoss]};

// ---- Tierpfaehle der acht Staemme im Weiten Land: ein geschnitzter Kopf auf einem bemalten Pfahl, Blick nach draussen ----
// um(a,b,c): a nach vorn, b hoch, c zur Seite; k: Groesse; e: Seite
const DUNKEL=[.022,.017,.014],AUGE=[.66,.36,.05];
const augen=(f,um,a,b,c,r)=>{for(const e of[-1,1]){f.rohr([um(a,b,e*c),um(a+.012,b+.004,e*(c+.030))],[r,r*.8],AUGE,1,{seg:11});f.rohr([um(a+.012,b+.004,e*(c+.026)),um(a+.014,b+.005,e*(c+.036))],[r*.55,r*.45],DUNKEL,1,{seg:8})}};
// Ohr: Kegel mit dunkler Mulde; H Farbe, l Laenge, pin: Haarpinsel an der Spitze
const ohr=(f,h,um,a,b,c,l,r,H,pin)=>{for(const e of[-1,1]){const p=um(a,b,e*c),q=um(a-.03,b+l,e*(c+l*.32));f.rohr([p,p.clone().lerp(q,.5),q],[r,r*.72,.010],H,0,{seg:9,sub:4,flach:.62});f.rohr([um(a+.028,b+l*.12,e*(c+l*.04)),um(a-.002,b+l*.74,e*(c+l*.25))],[r*.52,.006],DUNKEL,1,{seg:7,flach:.6});if(pin)for(let i=0;i<5;i++)f.rohr([q,um(a-.05+(i-2)*.012,b+l+.13,e*(c+l*.32+.02+(i-2)*.010))],[.007,.002],DUNKEL,1,{seg:4})}};
const KOPF={
 luchse(f,h,um,{A}){const H=[.40,.235,.105];
  f.rohr([um(-.10,2.44,0),um(-.09,2.64,0),um(-.02,2.80,0),um(.09,2.80,0),um(.19,2.72,0),um(.255,2.69,0)],[.13,.175,.195,.172,.112,.055],H,0,{seg:16,sub:6,uv:.8,rau:.03});
  ohr(f,h,um,-.02,2.92,.115,.20,.066,H,1);augen(f,um,.150,2.838,.108,.030);f.rohr([um(.13,2.655,0),um(.215,2.655,0),um(.262,2.672,0)],[.105,.074,.040],[.74,.66,.50],0,{seg:12,sub:4});
  for(const e of[-1,1]){/* Backenbart */for(let i=0;i<7;i++){const t=i/6;feder(h,um(.04-.10*t,2.72-.05*t,e*(.165+.012*t)),v3(0,-1,0).addScaledVector(um(0,0,e).sub(um(0,0,0)),.42).normalize(),um(1,0,0).sub(um(0,0,0)),.24-.05*t,.030,i%2?[.80,.72,.55]:[.36,.27,.15])}
   for(let i=0;i<3;i++)f.rohr([um(.225,2.700-i*.014,e*.045),um(.20,2.715-i*.03,e*.21)],[.004,.0012],[.8,.76,.68],1,{seg:4})}
  f.rohr([um(.250,2.728,0),um(.268,2.712,0)],[.030,.022],DUNKEL,1,{seg:8});for(let i=0;i<9;i++){const w=i*2.4;f.rohr([um(-.07+.02*Math.cos(w),2.60+i*.030,.165*Math.sin(w)),um(-.075+.02*Math.cos(w),2.615+i*.030,.186*Math.sin(w))],[.018,.014],DUNKEL,1,{seg:6})}},
 fuechse(f,h,um){const H=[.44,.125,.028];
  f.rohr([um(-.11,2.46,0),um(-.09,2.66,0),um(-.02,2.80,0),um(.09,2.79,0),um(.20,2.715,0),um(.33,2.655,0),um(.415,2.635,0)],[.115,.150,.170,.142,.083,.046,.022],H,0,{seg:16,sub:6,uv:.8,rau:.03});
  f.rohr([um(-.02,2.53,0),um(.07,2.62,0),um(.20,2.645,0),um(.33,2.625,0)],[.110,.105,.056,.026],[.74,.66,.52],0,{seg:13,sub:5,uv:.8});
  ohr(f,h,um,-.03,2.88,.100,.25,.070,H);augen(f,um,.140,2.795,.080,.024);f.rohr([um(.405,2.648,0),um(.436,2.640,0)],[.027,.020],DUNKEL,1,{seg:8});
  // buschiger Schwanz um den Pfahl, weisse Spitze
  f.rohr([um(-.14,2.05,0),um(-.24,1.80,.10),um(-.16,1.52,.24),um(.04,1.36,.26),um(.16,1.24,.16)],[.05,.085,.110,.095,.060],H,0,{seg:12,sub:6,rau:.10});f.rohr([um(.15,1.245,.17),um(.215,1.17,.05)],[.062,.012],[.78,.70,.58],0,{seg:10,sub:4,rau:.08})},
 adler(f,h,um,{leer,A}){const H=[.075,.045,.026],W=[.27,.150,.058];
  f.rohr([um(-.02,2.34,0),um(-.02,2.58,0),um(.00,2.80,0),um(.06,2.95,0),um(.15,2.95,0),um(.22,2.91,0)],[.150,.165,.130,.122,.092,.060],W,0,{seg:15,sub:6,uv:.8,rau:.03});
  f.rohr([um(.20,2.935,0),um(.30,2.93,0),um(.385,2.875,0),um(.395,2.79,0)],[.058,.050,.034,.004],[.86,.58,.14],2,{seg:11,sub:5});f.rohr([um(.20,2.875,0),um(.31,2.862,0)],[.040,.016],[.72,.46,.10],2,{seg:9});
  augen(f,um,.135,2.975,.072,.022);for(const e of[-1,1])f.rohr([um(.09,3.020,e*.070),um(.215,2.985,e*.072)],[.018,.012],H,0,{seg:6});
  // Schwingen hoch erhoben
  for(const e of[-1,1]){f.rohr([um(-.02,2.45,e*.10),um(-.08,2.82,e*.50),um(-.10,3.28,e*.78)],[.060,.045,.020],[.42,.32,.24],RI,{seg:8,sub:6});
   for(let i=0;i<(leer?5:13);i++){const t=(i+.5)/13,o=um(-.09,2.50+.76*t,e*(.18+.58*t)),w=1.05-.75*t;feder(h,o,v3(0,-Math.cos(w)+(t>.75?(t-.75)*3.6:0),0).addScaledVector(um(0,0,e).sub(um(0,0,0)),Math.sin(w)+.25).normalize(),um(1,0,0).sub(um(0,0,0)).cross(v3(0,1,0)).normalize(),.60+.35*t,.075,i%3===2?[.34,.24,.13]:[.15,.095,.055])}}},
 kraniche(f,h,um,{A,leer}){const W=[.66,.68,.68];
  // schlanker Hals im Bogen, roter Scheitel, langer Schnabel
  f.rohr([um(-.05,2.20,0),um(-.12,2.42,0),um(-.13,2.66,0),um(-.04,2.88,0),um(.04,3.06,0),um(.05,3.22,0)],[.150,.115,.072,.055,.050,.054],W,0,{seg:13,sub:7,uv:.8});
  f.rohr([um(-.125,2.55,0),um(-.05,2.86,0),um(.055,3.12,0)],[.080,.060,.056],[.030,.030,.034],0,{seg:11,sub:6,flach:.8});
  f.rohr([um(-.02,3.24,0),um(.05,3.285,0),um(.14,3.265,0),um(.20,3.245,0)],[.040,.075,.060,.028],W,0,{seg:12,sub:5});f.rohr([um(-.01,3.315,0),um(.06,3.350,0),um(.125,3.325,0)],[.020,.036,.018],[.55,.035,.018],0,{seg:9,sub:4,flach:.6});
  f.rohr([um(.17,3.255,0),um(.36,3.215,0),um(.60,3.150,0)],[.026,.018,.003],[.52,.44,.30],2,{seg:8,sub:4});augen(f,um,.105,3.285,.042,.013);
  // Schleier aus Schwungfedern
  for(const e of[-1,1])for(let i=0;i<(leer?4:9);i++){const t=i/8;feder(h,um(-.16+.05*t,2.34-.05*t,e*(.05+.13*t)),v3(0,-1,0).addScaledVector(um(-1,0,e*(.4+t)).sub(um(0,0,0)),.35).normalize(),um(0,0,1).sub(um(0,0,0)),.62-.14*t,.055,i%3===1?[.22,.22,.24]:A.feder)}},
 biber(f,h,um){const H=[.165,.080,.034];
  f.rohr([um(-.02,2.02,0),um(-.02,2.24,0),um(.02,2.46,0),um(.02,2.62,0),um(.01,2.76,0)],[.170,.205,.185,.140,.105],H,0,{seg:15,sub:6,rau:.03});
  f.rohr([um(-.09,2.68,0),um(.00,2.74,0),um(.11,2.73,0),um(.21,2.69,0),um(.265,2.675,0)],[.080,.150,.138,.094,.055],H,0,{seg:14,sub:5,rau:.03});
  for(const e of[-1,1]){f.rohr([um(-.05,2.86,e*.092),um(-.06,2.90,e*.115)],[.036,.026],[.085,.040,.018],0,{seg:8});f.rohr([um(.262,2.655,e*.021),um(.285,2.560,e*.020)],[.021,.017],[1.35,.92,.42],2,{seg:7,flach:.5});f.rohr([um(.08,2.36,e*.15),um(.20,2.29,e*.13),um(.25,2.33,e*.05)],[.050,.040,.030],[.095,.046,.020],0,{seg:8,sub:4});f.rohr([um(.00,2.06,e*.14),um(.15,2.04,e*.16)],[.070,.045],[.095,.046,.020],0,{seg:8})}
  augen(f,um,.130,2.790,.090,.018);f.rohr([um(.262,2.705,0),um(.285,2.692,0)],[.036,.026],DUNKEL,1,{seg:8});
  // ein Ast in den Pfoten, die Kelle hinter dem Pfahl
  f.rohr([um(.27,2.33,-.40),um(.28,2.34,.0),um(.27,2.32,.38)],[.034,.038,.030],[1.5,1.2,.82],RI2,{seg:8,sub:4});
  f.platte((u,v)=>{const w=(.05+.13*Math.sin(Math.min(1,v*1.25)*PI*.62))*(v>.9?1-(v-.9)*4:1);return um(-.19-.05*Math.sin(v*2.4),2.02-v*.72,(u-.5)*2*w)},8,14,(u,v)=>{const x=(u*6)%1,y=(v*11)%1;return x<.14||y<.14?[.055,.042,.034]:[.17,.125,.095]},1)},
 wisente(f,h,um,{leer}){const H=[.105,.056,.032];
  f.rohr([um(-.20,2.42,0),um(-.14,2.66,0),um(-.02,2.80,0),um(.12,2.70,0),um(.24,2.52,0),um(.33,2.36,0)],[.17,.235,.215,.170,.125,.090],H,0,{seg:16,sub:6,rau:.05});
  for(const e of[-1,1]){f.rohr([um(-.03,2.86,e*.13),um(-.03,2.90,e*.30),um(.00,3.04,e*.41),um(.04,3.22,e*.36)],[.058,.052,.036,.005],[.14,.115,.10],2,{seg:11,sub:6});f.rohr([um(-.06,2.74,e*.19),um(-.09,2.70,e*.31)],[.038,.012],H,0,{seg:7,flach:.6});f.rohr([um(.375,2.385,e*.032),um(.402,2.375,e*.044)],[.020,.016],DUNKEL,1,{seg:7})}
  f.rohr([um(.315,2.36,0),um(.392,2.345,0)],[.086,.064],[.030,.022,.018],0,{seg:12});augen(f,um,.145,2.690,.140,.022);
  // Zottelbart und Stirnhaar
  if(!leer)for(let i=0;i<22;i++){const w=i*2.4,a=.10+.13*Math.cos(w)*.8,c=.10*Math.sin(w);feder(h,um(a,2.42-.02*(i%3),c),v3(0,-1,0).addScaledVector(um(.16,0,c).sub(um(0,0,0)),.5).normalize(),um(0,0,1).sub(um(0,0,0)),.34+.10*((i*7)%5)/5,.026,i%2?[.060,.034,.020]:[.115,.066,.038])}
  for(let i=0;i<14;i++){const w=i*2.4,a=.02+.09*Math.cos(w),c=.12*Math.sin(w);feder(h,um(a,2.985-.35*Math.abs(c),c),v3(0,-.7,0).addScaledVector(um(.8,0,c*2).sub(um(0,0,0)),.8).normalize(),um(0,0,1).sub(um(0,0,0)),.17,.024,[.085,.048,.028])}},
 woelfe(f,h,um){const H=[.205,.200,.200];
  f.rohr([um(-.16,2.40,0),um(-.13,2.64,0),um(-.04,2.82,0),um(.08,2.84,0),um(.20,2.80,0),um(.34,2.785,0),um(.455,2.780,0)],[.150,.185,.178,.148,.090,.062,.040],H,0,{seg:16,sub:6,uv:.8,rau:.04});
  // Unterkiefer offen, Zaehne
  f.rohr([um(.06,2.70,0),um(.20,2.665,0),um(.38,2.655,0)],[.085,.050,.022],[.46,.44,.40],0,{seg:11,sub:5});f.rohr([um(.14,2.735,0),um(.36,2.715,0)],[.046,.030],[.34,.045,.035],1,{seg:9,flach:.5});
  for(const e of[-1,1]){for(const[a,l]of[[.415,.075],[.355,.035],[.31,.032],[.265,.030]])f.rohr([um(a,2.752,e*(.030+(.42-a)*.10)),um(a-.004,2.752-l,e*(.028+(.42-a)*.10))],[.012,.002],C.knochen,2,{seg:6});f.rohr([um(.350,2.672,e*.018),um(.356,2.735,e*.020)],[.010,.002],C.knochen,2,{seg:6})}
  ohr(f,h,um,-.06,2.93,.095,.215,.064,H);augen(f,um,.130,2.865,.082,.023);f.rohr([um(.452,2.805,0),um(.487,2.796,0)],[.033,.026],DUNKEL,1,{seg:9});
  // Maehne
  for(let r=0;r<3;r++)for(let k=0;k<11;k++){const w=(k+r*.5)/11*2*PI,q=.170-r*.006;feder(h,um(-.13+Math.cos(w)*q,2.66-r*.11,Math.sin(w)*q),v3(0,-1,0).addScaledVector(um(Math.cos(w),0,Math.sin(w)).sub(um(0,0,0)),.32).normalize(),um(-Math.sin(w),0,Math.cos(w)).sub(um(0,0,0)),.26,.040,k%3?[.22,.22,.23]:[.60,.59,.57])}},
 steinboecke(f,h,um){const H=[.27,.170,.090],HO=[.125,.092,.062];
  f.rohr([um(-.14,2.36,0),um(-.12,2.58,0),um(-.04,2.76,0),um(.07,2.74,0),um(.20,2.62,0),um(.30,2.52,0)],[.120,.130,.142,.120,.078,.055],H,0,{seg:14,sub:6,uv:.8,rau:.03});
  for(const e of[-1,1]){// maechtige Hoerner im Bogen, mit Wuelsten
   const P=[um(-.02,2.86,e*.055),um(-.03,3.10,e*.10),um(-.16,3.36,e*.17),um(-.40,3.50,e*.25),um(-.64,3.44,e*.32),um(-.78,3.26,e*.36)];f.rohr(P,[.062,.058,.050,.040,.027,.006],HO,2,{seg:11,sub:7});
   for(let i=0;i<9;i++){const t=.25+i*.42,k=Math.min(4,Math.floor(t)),p=P[k].clone().lerp(P[k+1],t-k),d=P[k+1].clone().sub(P[k]).normalize(),r=[.062,.058,.050,.040,.027,.006];f.rohr([p,p.clone().addScaledVector(d,.030)],(r[k]+(r[k+1]-r[k])*(t-k))*1.17,[.175,.130,.088],2,{seg:10})}
   f.rohr([um(-.06,2.74,e*.13),um(-.10,2.72,e*.25)],[.034,.010],H,0,{seg:7,flach:.6})}
  augen(f,um,.085,2.765,.100,.020);f.rohr([um(.295,2.525,0),um(.330,2.505,0)],[.048,.034],[.24,.18,.14],1,{seg:9});
  for(let i=0;i<7;i++)feder(h,um(.20-.012*i,2.52-.004*i,(i-3)*.014),v3(0,-1,0),um(0,0,1).sub(um(0,0,0)),.30,.022,i%2?[.24,.18,.12]:[.36,.27,.18])}};
// fuer den Geisterpfahl (glaube.js)
export const SCHNITZ={KOPF,schaedel,rabenpfahl,feder};
// Pfahl unter dem Kopf: h Hoehe des Pfahls je Tier, Ringe in den Farben des Stamms
const PFAHL={luchse:2.44,fuechse:2.48,adler:2.40,kraniche:2.24,biber:2.06,wisente:2.46,woelfe:2.44,steinboecke:2.40};
const tierpfahl=s=>B=>{const{f,h,y,L,leer,A}=B,[x,z,q0]=L.bauten.totem,q=artVon(s)==='baeren'?q0+PI:q0,g=y(x,z),v=v3(Math.sin(q),0,Math.cos(q)),c=v3(v.z,0,-v.x),kipp=leer?.11:0,um=(a,b,e)=>v3(x,g,z).addScaledVector(v,a).addScaledVector(c,e+kipp*b).add(v3(0,b,0)),H=PFAHL[s];
 f.rohr([um(-.02,-.3,0),um(-.02,H*.5,0),um(-.04,H+.06,0)],[.165,.150,.135],A.holz.map(e=>e*1.05),RI,{seg:13,sub:5,uv:.45,rau:.05});KOPF[s](f,h,um,B);
 for(let k=0;k<4;k++)f.wickel(um(-.02,.42+k*.34,0),um(-.02,.52+k*.34,0),.168-k*.005,6,.010,k%2?A.band:A.feder);
 // Behang: Knochen und Zaehne an Schnueren
 if(!leer)for(let i=0;i<8;i++){const w=i/8*2*PI,r=.17,b=1.86,l=.20+.10*((i*5)%3)/2;f.rohr([um(-.03+Math.cos(w)*r,b,Math.sin(w)*r),um(-.03+Math.cos(w)*(r+.02),b-l,Math.sin(w)*(r+.02))],.0045,[.42,.33,.22],0,{seg:4});f.rohr([um(-.03+Math.cos(w)*(r+.02),b-l,Math.sin(w)*(r+.02)),um(-.03+Math.cos(w)*(r+.024),b-l-.09,Math.sin(w)*(r+.024))],[.015,.004],C.knochen,2,{seg:6})}};
// Welche Bauten ein Lager hat: die alten Staemme ihre eigenen, die neuen den Pfahl ihres Tiers und die Bauweise ihrer Art
function bauten(stil,klein,amUfer){
 const art=artVon(stil),L=(klein?KLEINBAU:BAUTEN)[art];if(stil===art)return L;
 return[tierpfahl(stil),...L.slice(1).filter(b=>b!==ufer||amUfer)]}
