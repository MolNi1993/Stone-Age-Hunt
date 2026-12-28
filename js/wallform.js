// Modelle der Befestigung: Palisade, Tor, Dornenhecke, Graben, Wachturm, Bauholz. Rechnung: wall.js, Spielteil: befestigung.js
//
// Pfaehle, Querhoelzer und Hecke sind Instanzen: Schaden aendert nur ihre Lage. Der Graben ist eine eigene Wanne aus Erde;
// das Gelaende spart ihren Streifen aus (welt.js uRing), deshalb stehen Beine und Schatten von selbst richtig darin.
import {T} from './kern.js';import {lagen} from './welt.js';import {Form,C,v3,zufall,teil} from './form.js';import {RI,RI2,LE} from './lager.js';import {stoff,Bau} from './fallenform.js';
import {TOR,HECKE,GRABEN,winkel,punkt,grabenBogen,grabenTief,anteil} from './wall.js';
const kl=T.MathUtils.clamp,mix=(a,b,t)=>a+(b-a)*t,PI=Math.PI,RINDE=[.86,.80,.70],OCKER=[.42,.10,.035];
// immer gleicher Zufall 0..1 je Stueck
const wurf=(a,b,c=0)=>{const s=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return s-Math.floor(s)};
export const HOCH=2.5,BUEHNE={hoch:3.55,halb:.98,seit:4.1,ein:2.15};
// Mitte des Wachturms; yaw zeigt nach aussen
export function turmOrt(p){const w=p.tor+BUEHNE.seit/p.r,[x,z]=punkt(p,w,p.r-BUEHNE.ein);return{x,z,yaw:w}}
// Fuss der Leiter, innen
export function leiterOrt(p){const o=turmOrt(p);return{x:o.x-Math.sin(o.yaw)*2.05,z:o.z-Math.cos(o.yaw)*2.05,yaw:o.yaw}}
// Bauholz und Zeichenpfahl neben dem Weg, innen
export function holzOrt(p){const w=p.tor-4.3/p.r,[x,z]=punkt(p,w,p.r-3.4);return{x,z,yaw:w}}

// ---------- Formen, einmal je Sitzung ----------
let F=null;
function formen(){
 if(F)return F;F={pfahl:[],dorn:[]};
 for(let k=0;k<4;k++){const f=new Form,R=zufall(k*71+5),r=.122+.018*R(),b=()=>(R()-.5)*.06;
  f.rohr([v3(0,-.40,0),v3(b(),.75,b()),v3(b(),1.55,b()),v3(0,HOCH-.40,0)],[r*1.08,r*1.03,r*.98,r*.92],RINDE,k%2?RI:RI2,{seg:9,sub:2,uv:.4,rau:.05,deckel:0,w0:k});
  // mit dem Beil angespitzt: helles Holz
  f.rohr([v3(0,HOCH-.41,0),v3(.004,HOCH-.18,0),v3(0,HOCH,0)],[r*.93,r*.50,.010],[.50,.36,.21],0,{seg:7,sub:1,deckel:0,w0:k*1.7});
  if(k===3)f.wickel(v3(0,1.62,0),v3(0,1.74,0),r*1.03,5,.010,[.40,.31,.20]);
  F.pfahl.push(f.geo())}
 {const f=new Form;f.rohr([v3(-.5,0,0),v3(-.17,.004,.004),v3(.17,-.004,-.003),v3(.5,0,0)],[.050,.046,.045,.040],[.95,.75,.60],RI,{seg:7,sub:1,uv:.2});F.holm=f.geo()}
 for(let k=0;k<3;k++){const f=new Form,R=zufall(k*53+9),AST=[.135,.100,.070],DORN=[.30,.225,.145];
  for(let i=0;i<26;i++){const x=(R()-.5)*1.15,z=(R()-.5)*.66,a=R()*6.283,l=.42+R()*.62,h=.32+R()*.66,sx=Math.sin(a)*l,sz=Math.cos(a)*l*.68,g=()=>(R()-.5)*.075,dick=.75+.6*R(),
    P=[v3(x,-.06,z),v3(x+sx*.14+g(),h*.52,z+sz*.14+g()),v3(x+sx*.42+g(),h*.92,z+sz*.42+g()),v3(x+sx*.78+g(),h*(.80+.18*R()),z+sz*.78+g()),v3(x+sx*1.15,h*(.30+.5*R()),z+sz*1.15)];
   f.rohr(P,[.0125*dick,.0110*dick,.0085*dick,.0055*dick,.0018],AST,0,{seg:4,sub:2,deckel:0});
   const c=new T.CatmullRomCurve3(P,false,'centripetal');for(let j=0;j<6;j++){const o=c.getPoint(.18+j*.14),w=R()*6.283,d=v3(Math.sin(w),.5-R(),Math.cos(w)).normalize();f.rohr([o,o.clone().addScaledVector(d,.045+.035*R())],[.0042,.0004],DORN,0,{seg:3,sub:1,deckel:0})}
   for(const s of[-1,1]){const o=c.getPoint(.38+.34*R()),w=a+s*(.7+.7*R()),r=.16+.20*R(),p1=o.clone().add(v3(Math.sin(w)*r,r*(R()-.25),Math.cos(w)*r*.8));f.rohr([o,p1],[.0055,.0012],AST,0,{seg:3,sub:1,deckel:0})}}
  // ein schraeger Spiess je Strauch, nach aussen
  f.rohr([v3((k-1)*.30,-.15,-.30),v3((k-1)*.30+.04,.42,.22),v3((k-1)*.30+.02,.86,.62)],[.036,.031,.005],[.62,.46,.32],RI2,{seg:6,sub:2,uv:.2,deckel:0});
  F.dorn.push(f.geo())}
 return F}
const inst=(g,mat,n)=>{const M=lagen(new T.InstancedMesh(g,mat,n),0,1,3);M.instanceMatrix.setUsage(T.DynamicDrawUsage);M.count=n;return M};
const _m=new T.Matrix4,_q=new T.Quaternion,_q2=new T.Quaternion,_e=new T.Euler,_v=new T.Vector3,_s=new T.Vector3,_c=new T.Color,NULL=new T.Matrix4().makeScale(0,0,0);

export class Wallform{
 // S: Buehne, p: Platz aus wall.js
 constructor(S,p){
  Object.assign(this,{S,p,mat:S.mat,h:(x,z)=>S.W.boden(x,z),auf:0,stand:null});
  this.g=new T.Group;this.g.position.set(0,0,0);S.K.D.add(this.g);
  this.kugel=new T.Sphere(new T.Vector3(p.x,this.h(p.x,p.z)+1,p.z),p.r+6);
  this.teile={}}
 neuBild(){const{K,W}=this.S;K.fernNeu=true;W.neu=true}
 // alles aus dem Stand w neu setzen; billig, wenn sich nichts geaendert hat
 zeige(w){
  const p=this.p,k=[w.z.map(x=>Math.round((x??-1)*24)).join(),w.d.map(x=>Math.round((x??-1)*12)).join(),w.g,w.hat.tor?Math.ceil(w.t*6):-1,w.hat.turm||0,w.bau?w.bau.t+Math.floor(anteil(p.id,w,p.n)*8):'',Object.entries(w.ru||{}).map(([a,b])=>a+':'+Math.round(b*6)).join()];
  if(this.stand&&k.every((x,i)=>x===this.stand[i]))return false;
  const alt=this.stand||[];this.stand=k;
  if(k[0]!==alt[0]||k[6]!==alt[6])this.palisade(w);
  if(k[1]!==alt[1])this.hecke(w);
  if(k[2]!==alt[2])this.graben(w);
  if(k[3]!==alt[3]||k[5]!==alt[5])this.tor(w);
  if(k[4]!==alt[4]||k[5]!==alt[5])this.turm(w);
  if(k[5]!==alt[5])this.bauholz(w);
  this.neuBild();return true}

 // ---- Palisade ----
 palisade(w){
  const p=this.p,G=formen(),da=w.z.some(x=>x!==undefined);
  if(!da){for(const n of['pfahl','holm'])this.fort(n);return}
  if(!this.teile.pfahl){
   // Plaetze der Pfaehle, je Form eine Liste
   const bogen=2*PI/p.n,np=Math.round(bogen*p.r/.272),L=[[],[],[],[]];
   for(let i=0;i<p.n;i++)for(let j=0;j<np;j++){const a=winkel(p,i)+((j+.5)/np-.5)*bogen;if(i===0&&Math.abs(((j+.5)/np-.5)*bogen*p.r)<TOR+.34)continue;L[Math.floor(wurf(i,j)*3.999)].push([i,j,a])}
   this.pl=L;this.teile.pfahl=L.map((l,k)=>inst(G.pfahl[k],this.mat,l.length));
   const H=[],l0=bogen*p.r;for(let i=0;i<p.n;i++)for(const y of[.78,1.72])if(i)H.push([i,0,l0+.22,y]);else for(const s of[-1,1])H.push([0,s*(TOR+.2+l0/2)/2,l0/2-TOR-.05,y]);
   this.hl=H;this.teile.holm=[inst(G.holm,this.mat,H.length)];
   for(const M of[...this.teile.pfahl,...this.teile.holm]){M.boundingSphere=this.kugel;this.g.add(M)}}
  this.pl.forEach((l,k)=>{const M=this.teile.pfahl[k];
   l.forEach(([i,j,a],n)=>{const z=w.z[i];
    if(z===undefined){M.setMatrixAt(n,NULL);M.setColorAt(n,_c.setScalar(1));return}
    const r1=wurf(i,j,1),r2=wurf(i,j,2),r3=wurf(i,j,3),r4=wurf(i,j,4),liegt=z<=.02+.72*r1*r1,[x,zz]=punkt(p,a,p.r+(r2-.5)*.07),y=this.h(x,zz);
    // Achsen: x laengs der Wand, z nach aussen
    let kipp=.035+(r3-.5)*.06+(1-z)*(r4-.5)*.34,roll=(r2-.5)*.05+(1-z)*(r3-.5)*.30,hoch=.94+.13*r4,ho=y;
    if(liegt){if(r2<.34){hoch=.20+.22*r3;kipp=(r3-.5)*.5;roll=(r4-.5)*.5}else{kipp=-(1.36+.16*r3);roll=(r4-.5)*.5;ho=y+.13+.12*r2}}
    _e.set(kipp,0,roll,'YXZ');_q2.setFromEuler(_e);_q.setFromAxisAngle(_v.set(0,1,0),a).multiply(_q2);_e.set(0,r1*6.28,0);_q.multiply(_q2.setFromEuler(_e));
    M.setMatrixAt(n,_m.compose(_v.set(x,ho,zz),_q,_s.set(1,hoch,1)));
    const ru=w.ru?.[i]||0;M.setColorAt(n,_c.setScalar(mix(1,.10,ru*(.75+.25*r3))))});
   M.instanceMatrix.needsUpdate=true;if(M.instanceColor)M.instanceColor.needsUpdate=true});
  const M=this.teile.holm[0];
  this.hl.forEach(([i,q,l,y],n)=>{const z=w.z[i];
   if(z===undefined||z<(y>1?.42:.24)){M.setMatrixAt(n,NULL);return}
   const a=winkel(p,i)+q/p.r,r=p.r*Math.cos(l/2/p.r)*.5+p.r*.5-.165,[x,zz]=punkt(p,a,r);_e.set(0,a,(wurf(i,n)-.5)*.03+(1-z)*(wurf(n,i)-.5)*.12,'YXZ');
   M.setMatrixAt(n,_m.compose(_v.set(x,this.h(x,zz)+y,zz),_q.setFromEuler(_e),_s.set(l,1,1)))});
  M.instanceMatrix.needsUpdate=true}

 // ---- Dornenhecke ----
 hecke(w){
  const p=this.p,G=formen();if(!w.d.some(x=>x!==undefined)){this.fort('dorn');return}
  if(!this.teile.dorn){const R=p.r+HECKE.ab,n=Math.round(2*PI*R/.92),L=[[],[],[]];
   for(let j=0;j<n;j++){const a=p.tor+j/n*2*PI,q=Math.min(j,n-j)/n*2*PI*p.r;if(q<TOR+.95)continue;L[j%3].push([Math.round(j/n*p.n)%p.n,j,a])}
   this.dl=L;this.teile.dorn=L.map((l,k)=>inst(G.dorn[k],this.mat,l.length));for(const M of this.teile.dorn){M.boundingSphere=this.kugel;this.g.add(M)}}
  this.dl.forEach((l,k)=>{const M=this.teile.dorn[k];
   l.forEach(([i,j,a],n)=>{const d=w.d[i];if(d===undefined){M.setMatrixAt(n,NULL);return}
    const r1=wurf(j,3),r2=wurf(j,5),[x,z]=punkt(p,a,p.r+HECKE.ab+(r1-.5)*.16),platt=d<=0?.16:mix(.45,1,d);
    _e.set(d<=0?(r1-.5)*.4:0,a+(r2-.5)*.5,0,'YXZ');M.setMatrixAt(n,_m.compose(_v.set(x,this.h(x,z),z),_q.setFromEuler(_e),_s.set(.95+.25*r2,(.85+.35*r1)*platt,1)))});
   M.instanceMatrix.needsUpdate=true})}

 // ---- Graben ----
 graben(w){
  this.fort('graben');const B=grabenBogen(this.p,w);if(!B)return;
  const p=this.p,R=p.r+GRABEN.ab,b=GRABEN.b,f=new Bau,lang=(B[1]-B[0])*R,E=[-.95,-.62,-.30,0,.12,.32,.56,.82],mitte=Math.max(1,Math.ceil((lang-1.64)/.42)),ERDE=[.215,.140,.083],TIEF=[.165,.108,.066];
  // Querschnitt: Abstand von der Mitte, Aufwurf, Rand (1: laeuft aus), Licht
  const Q=[[-1.66,-.03,1,1],[-1.42,.17,.3,.9],[-1.18,.30,0,1],[-.99,.20,0,1],[-b,.02,0,.85],[-.72,0,0,.6],[-.50,0,0,.3],[-.17,0,0,.14],[.17,0,0,.12],[.50,0,0,.3],[.72,0,0,.6],[b,.02,0,.85],[1.02,.09,0,1],[1.26,.05,.4,.95],[1.52,-.03,1,1]];
  // Laengs: an beiden Enden dichter und mit einer Reihe genau dort, wo das Gelaende ausgespart ist
  const X=[...E,...Array.from({length:mitte-1},(_,i)=>mix(.82,lang-.82,(i+1)/mitte)),...E.map(e=>lang-e).reverse()],n=X.length-1;
  for(let i=0;i<=n;i++){const a=p.tor+B[0]+X[i]/R,e=Math.min(X[i],lang-X[i]),aus=kl((e+.95)/1.7,0,1);
   Q.forEach(([d,h,u,v],j)=>{const nah=Math.abs(d)<b-.01,zit=nah?(wurf(i,j)-.5)*.09:0,[x,z]=punkt(p,a,R+d+zit),t=nah?grabenTief(p,w,x,z)*(1+.10*(wurf(i*.37|0,j,2)-.5)):0,welle=.72+.5*wurf(i>>1,j,7);
    f.pt(v3(x,this.h(x,z)-t+h*welle*aus+(nah&&e<=.02?.02:0)-(e<-.9?.05:0),z),v3(0,1,0),Math.max(u,kl(-e/.95,0,1)),v,nah?TIEF:ERDE,3)})}
  const m=Q.length;for(let i=0;i<n;i++)for(let j=0;j<m-1;j++){const q=i*m+j,e=q+m;f.i.push(q,e,q+1,q+1,e,e+1)}
  const G=f.geo();G.computeVertexNormals();const M=lagen(new T.Mesh(G,this.erde??=stoff(this.S.W)),0,1,3);M.renderOrder=6;M.frustumCulled=true;G.boundingSphere=this.kugel;this.eigen(M);this.teile.graben=[M];this.g.add(M)}
 eigen(M){M.userData.eigen=1;return M}

 // ---- Tor ----
 // Pfosten, Sturz und zwei Fluegel. auf: 0 zu, 1 offen; eingeschlagen liegen die Fluegel innen
 tor(w){
  const p=this.p,k=w.hat.tor?1:w.bau?.t==='tor'?anteil(p.id,w):0;if(k<.12){this.fort('tor');this.fort('fluegel');return}
  if(!this.teile.tor){
   const f=new Form,h=new Form,R=zufall(41),v=v3(Math.sin(p.tor),0,Math.cos(p.tor)),s=v3(v.z,0,-v.x),[X,Z]=punkt(p,p.tor,p.r),um=(a,b,c)=>{const x=X+v.x*c+s.x*a,z=Z+v.z*c+s.z*a;return v3(x,this.h(x,z)+b,z)};
   for(const e of[-1,1]){const q=e*(TOR+.17);
    f.rohr([um(q,-.5,0),um(q+.03*e,1.6,0),um(q,3.62,0)],[.175,.160,.140],[1.15,.80,.60],RI,{seg:12,sub:4,uv:.45,rau:.05});
    for(let i=0;i<3;i++)f.wickel(um(q,2.55+i*.16,0),um(q,2.64+i*.16,0),.153,6,.010,i%2?[.55,.42,.28]:OCKER);
    f.wickel(um(q,3.22,0),um(q,3.42,0),.150,7,.012,C.sehne);
    // Geweihstange am Pfosten
    const a=um(q,3.50,.05),d=(x,y,z)=>a.clone().addScaledVector(s,x*e).addScaledVector(v,z).add(v3(0,y,0));
    f.rohr([d(0,0,0),d(.16,.16,.05),d(.24,.42,.06),d(.16,.70,.02)],[.024,.022,.017,.005],[.52,.42,.29],2,{seg:7,sub:4});for(const[u,x,y]of[[.16,.34,.20],[.42,.44,.50]])f.rohr([d(u*.6+.08,u,.05),d(x,y+.06,.12)],[.015,.004],[.60,.50,.36],2,{seg:6,sub:3})}
   f.rohr([um(-TOR-.62,3.30,.0),um(-.6,3.36,.02),um(.6,3.33,-.01),um(TOR+.62,3.28,0)],[.105,.115,.110,.095],[1.05,.76,.58],RI2,{seg:10,sub:4,uv:.4,rau:.05});
   // Fell und Federn am Sturz
   for(let i=0;i<9;i++){const x=-1.25+i*.31,l=.20+.13*R();h.feder(um(x,3.24,.10),v3(.08*(R()-.5),-1,.05).normalize(),v,l,.036,i%3?C.feder:C.feder2)}
   this.teile.tor=[teil(f,this.mat,0,1,3),teil(h,this.mat,0,1,3)].map(m=>this.eigen(m));this.g.add(...this.teile.tor)}
  if(!w.hat.tor){this.fort('fluegel');return}
  if(!this.teile.fluegel){
   this.teile.fluegel=[-1,1].map(e=>{const f=new Form,R=zufall(60+e),b=TOR-.03,n=6;
    for(let i=0;i<n;i++){const x=-e*(b*(i+.5)/n),o=2.32+.16*R();f.rohr([v3(x,.10,0),v3(x+.01,1.2,.01),v3(x,o-.26,0)],[.118,.112,.104],RINDE,i%2?RI:RI2,{seg:9,sub:2,uv:.4,rau:.05});f.rohr([v3(x,o-.27,0),v3(x,o,0)],[.103,.010],[.50,.36,.21],0,{seg:7,deckel:0})}
    for(const y of[.55,1.85])f.rohr([v3(-e*.02,y,-.14),v3(-e*(b-.03),y+.02,-.14)],[.055,.050],[.95,.75,.60],RI,{seg:8,sub:2,uv:.2});
    f.rohr([v3(-e*.10,.60,-.22),v3(-e*(b-.12),1.80,-.22)],[.046,.042],[.95,.75,.60],RI2,{seg:7,uv:.2});
    for(let i=0;i<n;i+=1)for(const y of[.55,1.85]){const x=-e*(b*(i+.5)/n);f.wickel(v3(x-.03,y-.05,-.03),v3(x+.03,y+.05,-.03),.142,2,.009,C.sehne)}
    const m=this.eigen(teil(f,this.mat,0,1,3)),q=e*(TOR+.0),v=v3(Math.sin(p.tor),0,Math.cos(p.tor)),s=v3(v.z,0,-v.x),[X,Z]=punkt(p,p.tor,p.r);
    m.position.set(X+s.x*q,0,Z+s.z*q);m.position.y=this.h(m.position.x,m.position.z);m.userData.e=e;m.rotation.order='YXZ';this.S.K.S.add(m);return m})}
  this.bruch=w.t<=0;this.schaden=1-w.t;this.stelle()}
 // Lage der Fluegel aus auf und Bruch
 stelle(stoss=0){
  for(const m of this.teile.fluegel||[]){const e=m.userData.e,y0=this.p.tor;
   if(this.bruch){// einer liegt flach, der andere haengt schief
    if(e<0)m.rotation.set(-1.50,y0,0);else m.rotation.set(-.16,y0+1.25,.05)}
   else{const a=this.auf*1.72;m.rotation.set(-.05*this.schaden-.035*stoss,y0+e*a,e*.05*this.schaden)}
   m.position.y=this.h(m.position.x,m.position.z)+(this.bruch&&e<0?.14:0);m.updateMatrix()}}

 // ---- Wachturm ----
 turm(w){
  const k=w.hat.turm?1:w.bau?.t==='turm'?anteil(this.p.id,w):0,st=k<.12?0:k<.6?1:2;if(st===this.turmSt)return;this.turmSt=st;this.fort('turm');if(!st)return;
  const p=this.p,o=turmOrt(p),f=new Form,h=new Form,R=zufall(97),H=BUEHNE.hoch-.09,v=v3(Math.sin(o.yaw),0,Math.cos(o.yaw)),s=v3(v.z,0,-v.x),g=this.h(o.x,o.z),um=(a,b,c)=>v3(o.x,g+b,o.z).addScaledVector(v,a).addScaledVector(s,c);
  const stange=(a,b,r,c=[1.02,.76,.60],m=RI)=>f.rohr([a,a.clone().lerp(b,.5).add(v3((R()-.5)*.03,0,(R()-.5)*.03)),b],[r*1.06,r,r*.92],c,m,{seg:9,sub:3,uv:.35,rau:.05});
  for(const a of[-1,1])for(const b of[-1,1])stange(um(a*1.22,-.45,b*1.22),um(a*.90,H+1.06,b*.90),.092,undefined,b>0?RI:RI2);
  for(const a of[-1,1]){stange(um(a*1.14,.6,-1.14),um(a*1.0,2.7,1.0),.040);stange(um(a*1.0,2.7,-1.0),um(a*1.14,.6,1.14),.040);if(a>0){stange(um(-1.14,.6,a*1.14),um(1.0,2.7,a*1.0),.040);stange(um(1.14,.6,-1.14),um(-1.0,2.7,-1.0),.040)}}
  if(st>1){
   for(const b of[-.82,.82])stange(um(-1.12,H-.10,b),um(1.12,H-.10,b),.060);
   for(let i=0;i<14;i++){const b=-.98+i*.151;f.rohr([um(-1.10-R()*.10,H,b),um(1.10+R()*.10,H,b)],.077,[1.0,.78,.60],i%2?RI:RI2,{seg:8,sub:4,uv:.3,rau:.04})}
   // Brustwehr: vorn und an den Seiten, innen offen fuer die Leiter
   for(const y of[.52,.98]){stange(um(.93,H+y,-1.02),um(.93,H+y,1.02),.040);for(const b of[-1,1])stange(um(-1.0,H+y,b*.93),um(1.02,H+y,b*.93),.038)}
   h.platte((u,t)=>{const q=um(.99+.025*Math.sin(u*9),H+.10+t*.90-.05*Math.sin(u*PI)*t,-.95+u*1.9);q.tu=u*1.6;q.tv=t*.9;return q},16,8,(u,t)=>[.62,.44,.32].map(x=>x*(1+.25*Math.sin(u*7+t*3))),LE);
   for(const b of[-.25,.25])stange(um(-2.02,-.1,b),um(-1.06,H+.72,b),.040);
   for(let i=0;i<10;i++){const t=(i+.6)/10.8;f.rohr([um(-2.02+.96*t,(H+.82)*t-.1,-.32),um(-2.02+.96*t,(H+.82)*t-.1,.32)],.024,[.95,.75,.60],RI,{seg:7,sub:2,uv:.2})}
   for(let i=0;i<3;i++)f.rohr([um(.62,H+.05,-.55-i*.09),um(.88,H+1.95-.1*i,-.62-i*.10)],[.015,.012],C.holz,0,{seg:7,sub:4})}
  this.teile.turm=[teil(f,this.mat,0,1,3),teil(h,this.mat,0,1,3)].map(m=>this.eigen(m));this.g.add(...this.teile.turm)}

 // ---- Stapel Holz, solange gebaut wird; der Zeichenpfahl steht immer ----
 bauholz(w){
  if(!this.teile.pfosten){const o=holzOrt(this.p),f=new Form,y=this.h(o.x,o.z);
   f.rohr([v3(o.x,y-.3,o.z),v3(o.x+.01,y+.7,o.z),v3(o.x,y+1.42,o.z)],[.085,.078,.070],[1.1,.80,.62],RI2,{seg:10,sub:3,uv:.35,rau:.05});
   for(let i=0;i<4;i++)f.wickel(v3(o.x,y+.62+i*.17,o.z),v3(o.x,y+.69+i*.17,o.z),.081,4,.008,i%2?[.55,.42,.28]:OCKER);
   this.teile.pfosten=[this.eigen(teil(f,this.mat,0,1,3))];this.g.add(...this.teile.pfosten)}
  this.fort('stapel');if(!w.bau)return;
  const o=holzOrt(this.p),f=new Form,R=zufall(23),v=v3(Math.sin(o.yaw),0,Math.cos(o.yaw)),s=v3(v.z,0,-v.x),n=Math.max(2,Math.round(9*(1-anteil(this.p.id,w)*.75)));
  for(let i=0;i<n;i++){const reihe=i<4?0:i<7?1:2,q=(i-[0,4,7][reihe]-[1.5,1,.5][reihe])*.25,x=o.x-s.x*1.2-v.x*(.2+q),z=o.z-s.z*1.2-v.z*(.2+q),y=this.h(x,z)+.12+reihe*.215,l=1.15+R()*.22,a=(R()-.5)*.10;
   f.rohr([v3(x-s.x*l,y,z-s.z*l),v3(x+v.x*a,y+.01,z+v.z*a),v3(x+s.x*l,y,z+s.z*l)],[.120,.115,.105],RINDE,i%2?RI:RI2,{seg:9,sub:3,uv:.4,rau:.05})}
  this.teile.stapel=[this.eigen(teil(f,this.mat,0,1,3))];this.g.add(...this.teile.stapel)}

 // ---- Aufraeumen ----
 fort(n){for(const m of this.teile[n]||[]){m.removeFromParent();if(m.userData.eigen)m.geometry.dispose();else m.dispose?.()}delete this.teile[n]}
 // weit weg reicht die Wand
 fern(d){for(const m of this.teile.dorn||[])m.visible=d<140;this.g.visible=d<900;for(const m of this.teile.fluegel||[])m.visible=d<500}
 weg(){for(const n of Object.keys(this.teile))this.fort(n);this.erde?.dispose();this.g.removeFromParent();this.neuBild()}
}
