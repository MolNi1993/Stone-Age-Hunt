// Modelle der Befestigung: Palisade, Tor, Dornenhecke, Graben, Wachturm mit Spitze, Torhaus, Spiesse, Erdwall mit Wehrgang, Trockenmauer, Bauholz. Rechnung: wall.js, Spielteil: befestigung.js
//
// Pfaehle, Querhoelzer und Hecke sind Instanzen: Schaden aendert nur ihre Lage. Der Graben ist eine eigene Wanne aus Erde;
// das Gelaende spart ihren Streifen aus (welt.js uRing), deshalb stehen Beine und Schatten von selbst richtig darin.
import {T} from './kern.js';import {lagen} from './welt.js';import {Form,C,v3,zufall,teil} from './form.js';import {RI,RI2,LE} from './lager.js';import {stoff,Bau} from './fallenform.js';
import {eimerOrte,TOR,PFORTE,pf,HECKE,GRABEN,SPIESS,ERDWALL,GANG,gang,winkel,punkt,grabenBogen,grabenTief,rundherum,erdHoehe,anteil} from './wall.js';
const kl=T.MathUtils.clamp,mix=(a,b,t)=>a+(b-a)*t,PI=Math.PI,RINDE=[.86,.80,.70],OCKER=[.42,.10,.035];
// immer gleicher Zufall 0..1 je Stueck
export const wurf=(a,b,c=0)=>{const s=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return s-Math.floor(s)};
export const HOCH=2.5,BUEHNE={hoch:3.55,halb:.98,seit:4.1,ein:2.15};
// Hoehe des Bodens im Torhaus und auf der Turmspitze, ueber dem Gelaende
export const TORHAUS={hoch:3.62,ein:.47,seit:2.0,tief:.82},SPITZE={hoch:6.5,halb:.40};
export function torhausOrt(p){const[x,z]=punkt(p,p.tor,p.r-TORHAUS.ein);return{x,z,yaw:p.tor}}
// Fuss der Leiter ins Torhaus: links vom Tor auf dem Wehrgang
export function torhausLeiter(p){const w=p.tor-3.5/p.r,[x,z]=punkt(p,w,p.r-.9);return{x,z,yaw:w}}
// Mitte des Wachturms; yaw zeigt nach aussen
export function turmOrt(p){const w=p.tor+BUEHNE.seit/p.r,[x,z]=punkt(p,w,p.r-BUEHNE.ein);return{x,z,yaw:w}}
// Fuss der Leiter, innen
export function leiterOrt(p){const o=turmOrt(p);return{x:o.x-Math.sin(o.yaw)*2.05,z:o.z-Math.cos(o.yaw)*2.05,yaw:o.yaw}}
// Fuss der wirklichen Leiter, yaw zeigt in Kletterrichtung, y ueber dem Gelaende bei (gx,gz); Masse wie unten in turm, torhaus und ausguck
export function sprossenFuss(p,art){
 const um=(o,a,c,yaw,y)=>{const s=Math.sin(o.yaw),q=Math.cos(o.yaw);return{x:o.x+s*a+q*c,z:o.z+q*a-s*c,yaw,y,gx:o.x,gz:o.z}};
 if(art==='torhaus'){const[x,z]=punkt(p,p.tor,p.r);return um({x,z,yaw:p.tor},-.90,-3.34,p.tor+Math.PI/2,GANG.hoch)}
 const o=turmOrt(p);return art==='ausguck'?um(o,-.57,-.92,o.yaw-Math.PI/2,BUEHNE.hoch):um(o,-2.02,0,o.yaw,0)}
// Bauholz und Zeichenpfahl neben dem Weg, innen
export function holzOrt(p){const w=p.tor-4.3/p.r,[x,z]=punkt(p,w,p.r-3.4);return{x,z,yaw:w}}

// ---------- Formen, einmal je Sitzung ----------
let F=null;
const HECKE_NAH=26;// m, darueber genuegt die einfache Hecke
export function formen(){
 if(F)return F;F={pfahl:[],dorn:[],dornFern:[]};
 for(let k=0;k<4;k++){const f=new Form,R=zufall(k*71+5),r=.122+.018*R(),b=()=>(R()-.5)*.06;
  f.rohr([v3(0,-.40,0),v3(b(),.75,b()),v3(b(),1.55,b()),v3(0,HOCH-.40,0)],[r*1.08,r*1.03,r*.98,r*.92],RINDE,k%2?RI:RI2,{seg:9,sub:2,uv:.4,rau:.05,deckel:0,w0:k});
  // mit dem Beil angespitzt: helles Holz
  f.rohr([v3(0,HOCH-.41,0),v3(.004,HOCH-.18,0),v3(0,HOCH,0)],[r*.93,r*.50,.010],[.50,.36,.21],0,{seg:7,sub:1,deckel:0,w0:k*1.7});
  if(k===3)f.wickel(v3(0,1.62,0),v3(0,1.74,0),r*1.03,5,.010,[.40,.31,.20]);
  F.pfahl.push(f.geo())}
 {const f=new Form;f.rohr([v3(-.5,0,0),v3(-.17,.004,.004),v3(.17,-.004,-.003),v3(.5,0,0)],[.050,.046,.045,.040],[.95,.75,.60],RI,{seg:7,sub:1,uv:.2});F.holm=f.geo()}
 for(const fern of[0,1])for(let k=0;k<3;k++){const f=new Form,R=zufall(k*53+9),AST=[.135,.100,.070],DORN=[.30,.225,.145];
  for(let i=0;i<26;i++){const x=(R()-.5)*1.15,z=(R()-.5)*.66,a=R()*6.283,l=.42+R()*.62,h=.32+R()*.66,sx=Math.sin(a)*l,sz=Math.cos(a)*l*.68,g=()=>(R()-.5)*.075,dick=.75+.6*R(),
    P=[v3(x,-.06,z),v3(x+sx*.14+g(),h*.52,z+sz*.14+g()),v3(x+sx*.42+g(),h*.92,z+sz*.42+g()),v3(x+sx*.78+g(),h*(.80+.18*R()),z+sz*.78+g()),v3(x+sx*1.15,h*(.30+.5*R()),z+sz*1.15)];
   if(fern)f.rohr([P[0],P[2],P[4]],[.0150*dick,.0120*dick,.0040],AST,0,{seg:3,sub:1,deckel:0});else f.rohr(P,[.0125*dick,.0110*dick,.0085*dick,.0055*dick,.0018],AST,0,{seg:4,sub:2,deckel:0});
   const c=new T.CatmullRomCurve3(P,false,'centripetal');for(let j=0;j<6;j++){const o=c.getPoint(.18+j*.14),w=R()*6.283,d=v3(Math.sin(w),.5-R(),Math.cos(w)).normalize(),l=.045+.035*R();if(!fern)f.rohr([o,o.clone().addScaledVector(d,l)],[.0042,.0004],DORN,0,{seg:3,sub:1,deckel:0})}
   for(const s of[-1,1]){const o=c.getPoint(.38+.34*R()),w=a+s*(.7+.7*R()),r=.16+.20*R(),p1=o.clone().add(v3(Math.sin(w)*r,r*(R()-.25),Math.cos(w)*r*.8));f.rohr([o,p1],fern?[.0075,.0030]:[.0055,.0012],AST,0,{seg:3,sub:1,deckel:0})}}
  // ein schraeger Spiess je Strauch, nach aussen
  f.rohr([v3((k-1)*.30,-.15,-.30),v3((k-1)*.30+.04,.42,.22),v3((k-1)*.30+.02,.86,.62)],[.036,.031,.005],[.62,.46,.32],RI2,{seg:6,sub:2,uv:.2,deckel:0});
  F[fern?'dornFern':'dorn'].push(f.geo())}
 F.spiess=[];for(let k=0;k<2;k++){const f=new Form;f.rohr([v3(0,-.35,0),v3(.012,.5,.008),v3(-.008,1.12,0)],[.062,.056,.048],[.92,.72,.56],k?RI:RI2,{seg:7,sub:2,uv:.25,rau:.05,deckel:0,w0:k});f.rohr([v3(-.008,1.11,0),v3(0,1.30,.004),v3(0,1.50,0)],[.047,.027,.004],[.54,.40,.24],0,{seg:6,sub:1,deckel:0});F.spiess.push(f.geo())}
 // halbe Bohle quer ueber den Wehrgang, oben flach
 {const f=new Form;f.rohr([v3(0,0,-.60),v3(.004,.004,0),v3(0,0,.60)],[.108,.112,.105],[1.02,.80,.62],RI,{seg:6,sub:1,uv:.3,rau:.04});F.bohle=f.geo();F.bohle.scale(1,.62,1)}
 return F}

// ---------- Trockenmauer ----------
export const MAUER=2.1;
const REIHEN=(()=>{const L=[-.28];for(let j=0;L[j]<MAUER-.16;j++)L.push(L[j]+.125+.15*wurf(j,31));L[L.length-1]=MAUER-.08;return L})();
// Lagen laufen nicht waagerecht: x in m am Ring, j Fuge. Unten und oben gerade
const krumm=(x,j)=>{const n=REIHEN.length-1;return j<=0||j>=n?0:.052*Math.sin(x*1.31+j*.8)+.034*Math.sin(x*3.7+j*2.1)+.018*Math.sin(x*8.3+j*4.4)};
const dicke=y=>.50-.17*kl(y/MAUER,0,1);
const FARBE=[[.150,.140,.122],[.128,.120,.108],[.172,.152,.124],[.108,.104,.098],[.160,.150,.136],[.142,.122,.098]];
// Schauseite eines Steins: P(u,v,t) Punkt der Flaeche, t in m nach aussen. Der Rand liegt tief in der Fuge, die Mitte woelbt sich vor
const GIT=[0,.10,.90,1];
function stein(f,P,b,h,k,tief=.075){
 const s=f.z,c=FARBE[wurf(k,3)*6|0],hell=.78+.46*wurf(k,4),id=wurf(k,5),vor=.004+.066*wurf(k,6),schief=(wurf(k,7)-.5)*.10,N=[];
 for(let j=0;j<4;j++)for(let i=0;i<4;i++){const ri=i===0||i===3,rj=j===0||j===3,m=ri&&rj,u=GIT[i]*b+(ri?(wurf(k,i,j+2)-.5)*.05:(wurf(k,i,j)-.5)*.16*b),v=GIT[j]*h+(rj?(wurf(k,j,i+9)-.5)*.035:(wurf(k,j,i+7)-.5)*.16*h),t=ri||rj?-tief*(m?1:.66):vor+(wurf(k,i+3,j+5)-.5)*.05+schief*(u/b-.5),g=m?.05+.05*wurf(k,i,j+11):0;
  N.push(P(u+(i===0?1:-1)*g*Math.min(1,b*2)*(m?1:0),v+(j===0?1:-1)*g*.6*(m?1:0),t));f.pt(N[N.length-1],N[N.length-1],id,ri||rj?.42:1,c.map(x=>x*hell),6)}
 for(let j=0;j<3;j++)for(let i=0;i<3;i++){const a=s+j*4+i;f.i.push(a,a+1,a+4,a+1,a+5,a+4)}}
// ein ganzer Stein, der frei liegt: verbeulter Wuerfel
// kipp: wie schief er liegt
export function brocken(f,o,a,b,c_,dreh,k,kipp=1){
 const e=new T.Euler((wurf(k,11)-.5)*.5*kipp,dreh,(wurf(k,12)-.5)*.5*kipp,'YXZ'),M=new T.Matrix4().makeRotationFromEuler(e),s=f.z,c=FARBE[wurf(k,3)*6|0],hell=.78+.46*wurf(k,4),id=wurf(k,5),n1=8,n2=5;
 for(let j=0;j<=n2;j++)for(let i=0;i<=n1;i++){const w=i/n1*2*PI,h=-PI/2+j/n2*PI,p4=x=>Math.sign(x)*Math.pow(Math.abs(x),.55),q=j===0||j===n2?0:i%n1,r=1+(wurf(k,q+20,j)-.5)*.30,v=v3(p4(Math.cos(w))*p4(Math.cos(h))*a*r,p4(Math.sin(h))*b*r,p4(Math.sin(w))*p4(Math.cos(h))*c_*r).applyMatrix4(M);f.pt(v.add(o),v,id,j<2?.55:1,c.map(x=>x*hell),6)}
 for(let j=0;j<n2;j++)for(let i=0;i<n1;i++){const q=s+j*(n1+1)+i,t=q+n1+1;f.i.push(q,t,q+1,q+1,t,t+1)}}
export const inst=(g,mat,n)=>{const M=lagen(new T.InstancedMesh(g,mat,n),0,1,3);M.instanceMatrix.setUsage(T.DynamicDrawUsage);M.count=n;return M};
const _m=new T.Matrix4,_q=new T.Quaternion,_q2=new T.Quaternion,_e=new T.Euler,_v=new T.Vector3,_s=new T.Vector3,_c=new T.Color,NULL=new T.Matrix4().makeScale(0,0,0);

// Sturmleiter: Fuss im Ursprung, laeuft nach +y. Rammbock: Mitte im Ursprung, laeuft nach +z. Wurfstein
export const LEITER={lang:3.25,fuss:1.18,kopf:.10,hoch:2.62};
export function geraet(S,art){
 const f=new Form,R=zufall(art==='ramme'?211:223);
 if(art==='dach')dach(f,R);else if(art==='topf')topf(f);
 else if(art==='seil')f.rohr([v3(0,0,0),v3(0,0,.5),v3(0,0,1)],.017,C.sehne,0,{seg:6,sub:2,deckel:0});
 else if(art==='leiter'){for(const x of[-.24,.24])f.rohr([v3(x*1.08,0,0),v3(x+.012,LEITER.lang*.5,.01),v3(x*.94,LEITER.lang,0)],[.040,.037,.031],[1.0,.78,.60],x<0?RI:RI2,{seg:7,sub:3,uv:.35,rau:.05});
  for(let i=0;i<9;i++){const y=.28+i*.335;f.rohr([v3(-.33,y+(R()-.5)*.03,.035),v3(.33,y+(R()-.5)*.03,.035)],[.022,.020],[.95,.75,.60],RI,{seg:6,sub:2,uv:.2});for(const x of[-.24,.24])f.wickel(v3(x-.035,y-.03,.02),v3(x+.035,y+.03,.02),.047,2,.007,C.sehne)}}
 else{f.rohr([v3(0,0,-1.72),v3(.02,.015,-.6),v3(-.01,-.01,.6),v3(0,0,1.42)],[.128,.142,.150,.155],RINDE,RI2,{seg:12,sub:4,uv:.4,rau:.05});
  // vorn im Feuer gehaertet und stumpf zugespitzt
  f.rohr([v3(0,0,1.40),v3(0,0,1.62),v3(0,0,1.74)],[.156,.118,.050],[.12,.085,.060],0,{seg:12,sub:2});
  for(const z of[-1.05,-.78,.80,1.08])f.wickel(v3(0,0,z-.05),v3(0,0,z+.05),.158,5,.011,C.sehne);
  for(const z of[-.92,.94]){f.rohr([v3(-.10,.13,z-.16),v3(-.02,.25,z),v3(-.10,.13,z+.16)],[.014,.014,.014],C.sehne,0,{seg:6,sub:4})}}
 const m=teil(f,S.mat,0,1,3);S.K.S.add(m);return m}
// Schutzdach: vier Beine, ein Rahmen und drei Lagen Haeute. Ursprung am Boden in der Mitte, vorn ist +z
export const DACH={hoch:2.08,r:1.5};
function dach(f,R){
 const st=(a,b,r)=>f.rohr([a,a.clone().lerp(b,.5).add(v3((R()-.5)*.03,0,(R()-.5)*.03)),b],[r*1.05,r,r*.94],[1.0,.77,.60],R()<.5?RI:RI2,{seg:7,sub:3,uv:.3,rau:.04}),X=.86,Z_=1.12,y=(x,z)=>2.02+.16*(1-Math.abs(x)/X)-.03*z;
 for(const x of[-X,X])for(const z of[-Z_,Z_]){st(v3(x*1.02,0,z),v3(x,2.0,z),.036);f.wickel(v3(x,1.90,z),v3(x,2.02,z),.043,4,.008,C.sehne)}
 for(const x of[-X,0,X])st(v3(x,y(x,-1.4)-.03,-1.42),v3(x,y(x,1.4)-.03,1.42),.032);
 for(const z of[-Z_,0,Z_])for(const e of[-1,1])st(v3(0,y(0,z)-.05,z),v3(e*X*1.14,y(X,z)-.07,z),.026);
 // die Haeute liegen uebereinander wie Schindeln und haengen vorn und an den Seiten ueber
 for(let i=0;i<3;i++)f.platte((u,t)=>{const x=(u-.5)*2.18,z=-1.52+i*.92+t*1.20,q=v3(x,y(Math.min(X,Math.abs(x)),z)+.035+.018*i-.10*Math.max(0,Math.abs(x)-X)/.23-.02*Math.sin(u*PI*3+i)-.045*Math.sin(t*PI)*Math.abs(Math.sin(u*PI*2)),z+.05*Math.sin(u*9+i*2));q.tu=u*2;q.tv=t*1.2;return q},16,8,(u,t)=>[.58,.41,.28].map(c=>c*(.86+.10*i+.16*Math.sin(u*6+t*4+i*2))),LE);
 f.platte((u,t)=>{const x=(u-.5)*2.05,q=v3(x,y(Math.min(X,Math.abs(x)),1.5)+.02-t*(.42+.10*Math.sin(u*PI*5)),1.46+.03*Math.sin(u*8)*t);q.tu=u*2;q.tv=t*.4;return q},16,4,(u,t)=>[.50,.35,.24].map(c=>c*(1-.2*t+.12*Math.sin(u*9))),LE)}
// Pechtopf: Birkenrinde, bis zum Rand voll, oben glimmt es
function topf(f){
 f.rohr([v3(0,-.10,0),v3(0,-.02,0),v3(0,.09,0)],[.066,.092,.082],[.50,.39,.27],RI2,{seg:11,sub:3,uv:.3,rau:.03});f.rohr([v3(0,.082,0),v3(0,.094,0)],[.074,.060],[.05,.035,.025],0,{seg:11,sub:1});
 for(const y of[-.07,.06])f.wickel(v3(0,y,0),v3(0,y+.016,0),.093,2,.006,C.sehne);f.rohr([v3(-.08,.07,0),v3(-.05,.20,0),v3(.05,.20,0),v3(.08,.07,0)],.007,C.sehne,0,{seg:5,sub:3})}
export function wurfstein(S,k){const f=new Bau;brocken(f,v3(0,0,0),.13,.095,.115,k,k%40+900);const G=f.geo();G.computeVertexNormals();G.computeBoundingSphere();const M=lagen(new T.Mesh(G,stoff(S.W)),0,1,3);M.renderOrder=6;S.K.S.add(M);return M}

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
  const p=this.p,k=[w.z.map(x=>Math.round((x??-1)*24)).join(),w.d.map(x=>Math.round((x??-1)*12)).join(),w.g+(w.hat.bruecke?'b':''),w.hat.tor?Math.ceil(w.t*6):-1,w.hat.turm||0,w.bau?w.bau.t+Math.floor(anteil(p.id,w,p.n)*8):'',Object.entries(w.ru||{}).map(([a,b])=>a+':'+Math.round(b*6)).join(),Array.from(w.s||[],x=>Math.round((x??-1)*12)).join(),Array.from(w.e||[],(x,i)=>x&&w.z[i]>0?gang(w,i)?2:1:0).join(''),Array.from(w.m||[],x=>x?1:0).join(''),w.hat.torhaus||0,w.hat.ausguck||0,(w.hat.pforte||0)+'|'+(w.hat.pforte&&w.z[pf(p)]>0?1:0),(w.hat.riegel||0)+'|'+(w.t>0?1:0),w.hat.eimer||0,/* 15 */(w.hat.schnur||0)+'|'+Math.round((w.sn??1)*6)+(this.aussen?'a':''),(w.hat.pendel||0)+'|'+(w.hat.tor||0),(w.hat.bruecke||0)+'|'+(w.hat.tor||0),(w.hat.wassergraben||0)+'|'+w.g+(w.hat.bruecke||0),(w.hat.rollen||0)+'|'+Math.floor((w.ro??1)*3+.001)+Math.floor((w.rp??1)*3+.001)];
  if(this.stand&&k.every((x,i)=>x===this.stand[i]))return false;
  const alt=this.stand||[];this.stand=k;
  if(k[0]!==alt[0]||k[6]!==alt[6]||k[9]!==alt[9]||k[12]!==alt[12])this.palisade(w);
  if(k[0]!==alt[0]||k[9]!==alt[9]||k[12]!==alt[12])this.mauer(w);
  if(k[12]!==alt[12])this.pforte(w);
  if(k[7]!==alt[7])this.spiesse(w);
  if(k[8]!==alt[8]){this.erdwall(w);this.wehrgang(w)}
  if(k[1]!==alt[1])this.hecke(w);
  if(k[2]!==alt[2])this.graben(w);
  if(k[3]!==alt[3]||k[5]!==alt[5]||k[10]!==alt[10]){this.torhaus(w);this.tor(w)}
  if(k[4]!==alt[4]||k[5]!==alt[5])this.turm(w);
  if(k[4]!==alt[4]||k[5]!==alt[5]||k[11]!==alt[11])this.ausguck(w);
  if(k[5]!==alt[5])this.bauholz(w);
  if(k[13]!==alt[13])this.riegel(w);if(k[14]!==alt[14])this.eimer(w);
  // wehranlagen.js
  if(k[15]!==alt[15])this.schnur?.(w,this.aussen);if(k[16]!==alt[16])this.pendel?.(w);if(k[17]!==alt[17])this.bruecke?.(w);if(k[18]!==alt[18])this.wasser?.(w);if(k[19]!==alt[19]||k[8]!==alt[8])this.rollen?.(w);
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
  const mp=w.hat.pforte&&w.z[pf(p)]>0?pf(p):-1;
  this.pl.forEach((l,k)=>{const M=this.teile.pfahl[k];
   l.forEach(([i,j,a],n)=>{const z=w.z[i];
    if(z===undefined||w.m?.[i]||i===mp&&Math.abs(a-winkel(p,i))*p.r<PFORTE+.10){M.setMatrixAt(n,NULL);M.setColorAt(n,_c.setScalar(1));return}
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
   if(z===undefined||w.m?.[i]||i===mp||z<(y>1?.42:.24)){M.setMatrixAt(n,NULL);return}
   const a=winkel(p,i)+q/p.r,r=p.r*Math.cos(l/2/p.r)*.5+p.r*.5-.165,[x,zz]=punkt(p,a,r);_e.set(0,a,(wurf(i,n)-.5)*.03+(1-z)*(wurf(n,i)-.5)*.12,'YXZ');
   M.setMatrixAt(n,_m.compose(_v.set(x,this.h(x,zz)+y,zz),_q.setFromEuler(_e),_s.set(l,1,1)))});
  M.instanceMatrix.needsUpdate=true}

 // ---- Dornenhecke ----
 hecke(w){
  const p=this.p,G=formen();if(!w.d.some(x=>x!==undefined)){this.fort('dorn');return}
  if(!this.teile.dorn){const R=p.r+HECKE.ab,n=Math.round(2*PI*R/.92),L=[[],[],[]];
   for(let j=0;j<n;j++){const a=p.tor+j/n*2*PI,q=Math.min(j,n-j)/n*2*PI*p.r;if(q<TOR+.95)continue;L[j%3].push([Math.round(j/n*p.n)%p.n,j,a])}
   this.dl=L;// je Form drei Netze: nah mit allen Dornen, fern einfach, und einfach fuer Schatten und Spiegelbild
   this.teile.dorn=[...L.map((l,k)=>lagen(inst(G.dorn[k],this.mat,l.length),0)),...L.map((l,k)=>lagen(inst(G.dornFern[k],this.mat,l.length),0)),...L.map((l,k)=>lagen(inst(G.dornFern[k],this.mat,l.length),1,3))];for(const M of this.teile.dorn){M.boundingSphere=this.kugel;this.g.add(M)}}
  this.dl.forEach((l,k)=>{const M=this.teile.dorn[6+k];M.count=l.length;
   l.forEach(([i,j,a],n)=>{const d=w.d[i];if(d===undefined){M.setMatrixAt(n,NULL);return}
    const r1=wurf(j,3),r2=wurf(j,5),[x,z]=punkt(p,a,p.r+HECKE.ab+(r1-.5)*.16),platt=d<=0?.16:mix(.45,1,d);
    _e.set(d<=0?(r1-.5)*.4:0,a+(r2-.5)*.5,0,'YXZ');M.setMatrixAt(n,_m.compose(_v.set(x,this.h(x,z),z),_q.setFromEuler(_e),_s.set(.95+.25*r2,(.85+.35*r1)*platt,1)))});
   M.instanceMatrix.needsUpdate=true});this.dx=null;const c=this.S.K.C.position;this.teile_(c.x,c.z)}
 // Straeucher auf nah und fern verteilen; nur neu, wenn die Kamera 3 m weiter ist
 teile_(x,z){const D=this.teile.dorn;if(!D||this.dx!==null&&Math.hypot(x-this.dx,z-this.dz)<3)return;this.dx=x;this.dz=z;
  for(let k=0;k<3;k++){const A=D[6+k].instanceMatrix.array,N=D[k],W=D[3+k];let n=0,w=0;for(let i=0;i<D[6+k].count;i++){const o=i*16;if(!A[o+15]||!A[o]&&!A[o+2])continue;const nah=Math.hypot(A[o+12]-x,A[o+14]-z)<HECKE_NAH,Q=nah?N:W,q=(nah?n++:w++)*16;for(let j=0;j<16;j++)Q.instanceMatrix.array[q+j]=A[o+j]}N.count=n;W.count=w;N.visible=n>0;W.visible=w>0;N.instanceMatrix.needsUpdate=W.instanceMatrix.needsUpdate=true}}

 // ---- Spiesse vor dem Graben ----
 spiesse(w){
  const p=this.p,G=formen();if(!w.s?.some(x=>x!==undefined)){this.fort('spiess');return}
  if(!this.teile.spiess){const R=p.r+SPIESS.ab,n=Math.round(2*PI*R/.40),L=[[],[]];
   for(let j=0;j<n;j++){const a=p.tor+j/n*2*PI,q=Math.min(j,n-j)/n*2*PI*R;if(q<TOR+1.5)continue;L[j%2].push([Math.round(j/n*p.n)%p.n,j,a])}
   this.sl=L;this.teile.spiess=L.map((l,k)=>inst(G.spiess[k],this.mat,l.length));for(const M of this.teile.spiess){M.boundingSphere=this.kugel;this.g.add(M)}}
  this.sl.forEach((l,k)=>{const M=this.teile.spiess[k];
   l.forEach(([i,j,a],n)=>{const s=w.s[i];if(s===undefined){M.setMatrixAt(n,NULL);return}
    const r1=wurf(j,13),r2=wurf(j,15),r3=wurf(j,17),um=s<=.02+.9*r1*r1,[x,z]=punkt(p,a,p.r+SPIESS.ab+(k?.17:-.17)+(r2-.5)*.12-.30);
    // nach aussen geneigt; umgetreten liegen sie am Boden
    _e.set(um?1.42+.10*r3:.74+(r3-.5)*.26,a+(r2-.5)*.34+(um?(r3-.5)*1.4:0),0,'YXZ');M.setMatrixAt(n,_m.compose(_v.set(x,this.h(x,z)+(um?.06:0),z),_q.setFromEuler(_e),_s.set(1,.88+.26*r1,1)))});
   M.instanceMatrix.needsUpdate=true})}

 // ---- Erdwall ----
 erdwall(w){
  this.fort('erde');const p=this.p,da=i=>w.e?.[(i+p.n)%p.n]&&w.z[(i+p.n)%p.n]>0;this.teile.erde=[];
  const ERDE=[.205,.140,.082],GRAS=[.120,.150,.045],l=2*PI/p.n,ns=Math.max(6,Math.round(l*p.r/.5));
  // je Abschnitt ein eigenes Stueck: Was nicht im Bild ist, wird nicht gezeichnet
  for(let i=0;i<p.n;i++){if(!da(i))continue;const f=new Bau,Q=gang(w,i)?[.01,.02,.35,.75,1.15,1.46,1.70,1.95,2.25,2.55,2.80,GANG.fuss,GANG.fuss+.35]:[.01,.02,.35,.75,1.05,1.30,1.60,1.95,2.30,2.60,ERDWALL.fuss,ERDWALL.fuss+.35],m=Q.length;
   for(let k=0;k<=ns;k++){const a=winkel(p,i)+(k/ns-.5)*l,g=Math.round((a-p.tor)/l*ns);
    Q.forEach((d,j)=>{const[x,z]=punkt(p,a,p.r-Math.max(d,.06)),h=j?erdHoehe(p,w,x,z):0,r=wurf(g,j,5),gr=kl(.75*wurf(g>>1,j>>1,6)+.45*r-.35,0,1),ende=j===m-1?1:!j?0:h<.03?.92:h<.10?.6:0;
     f.pt(v3(x,this.h(x,z)+h+(j&&j<m-2?(r-.5)*.07*Math.min(1,h*3):0)-(ende===1?.04:0)-(gang(w,i)&&j&&d<1.5?.075*kl(h*2-2.2,0,1):0),z),v3(0,1,0),ende,j?1:.6,ERDE.map((e,c)=>mix(e,GRAS[c],gr)*(.85+.3*r)),3)})}
   for(let k=0;k<ns;k++)for(let j=0;j<m-1;j++){const q=k*m+j,e=q+m;f.i.push(q,q+1,e,q+1,e+1,e)}
   this.netz('erde',f)}}
 // ---- Wehrgang: Bohlen quer auf der Krone des Erdwalls, eine Randstange und Trittholz im Hang ----
 wehrgang(w){
  const p=this.p,G=formen();if(!w.l?.some((x,i)=>gang(w,i))){for(const n of['bohle','rand'])this.fort(n);return}
  if(!this.teile.bohle){const bogen=2*PI/p.n,nb=Math.round(bogen*(p.r-.9)/.232),B=[],H=[];
   for(let i=0;i<p.n;i++){for(let j=0;j<nb;j++)B.push([i,j,winkel(p,i)+((j+.5)/nb-.5)*bogen,0]);if(i%2)for(const d of[1.84,2.20,2.56])B.push([i,d*100|0,winkel(p,i),d]);for(let j=0;j<2;j++)H.push([i,winkel(p,i)+(j-.5)*bogen/2,bogen*(p.r-1.5)/2+.16])}
   this.bl=B;this.rl=H;this.teile.bohle=[inst(G.bohle,this.mat,B.length)];this.teile.rand=[inst(G.holm,this.mat,H.length)];
   for(const M of[...this.teile.bohle,...this.teile.rand]){M.boundingSphere=this.kugel;this.g.add(M)}}
  const M=this.teile.bohle[0],N=this.teile.rand[0];
  this.bl.forEach(([i,j,a,d],n)=>{const[x,z]=punkt(p,a,p.r-(d||.87)),e=erdHoehe(p,w,x,z);if(!gang(w,i)||!d&&e<GANG.hoch-.05){M.setMatrixAt(n,NULL);return}
   const r1=wurf(i,j,41),r2=wurf(i,j,42),r3=wurf(i,j,43);_e.set((r2-.5)*.02,a+(d?PI/2:0)+(r1-.5)*.05,(r3-.5)*.10,'YXZ');
   M.setMatrixAt(n,_m.compose(_v.set(x,this.h(x,z)+e-(d?.012:.052)+(r3-.5)*.018,z),_q.setFromEuler(_e),_s.set(.94+.12*r2,1,(d?.80:.96)+.08*r1)));M.setColorAt(n,_c.setScalar(.80+.36*r2))});
  this.rl.forEach(([i,a,l],n)=>{const[x,z]=punkt(p,a,p.r-1.50),e=erdHoehe(p,w,x,z);if(!gang(w,i)||e<GANG.hoch-.12){N.setMatrixAt(n,NULL);return}
   _e.set(0,a,(wurf(i,n,44)-.5)*.02,'YXZ');N.setMatrixAt(n,_m.compose(_v.set(x,this.h(x,z)+GANG.hoch-.02,z),_q.setFromEuler(_e),_s.set(l,1.35,1.35)))});
  for(const X of[M,N]){X.instanceMatrix.needsUpdate=true;if(X.instanceColor)X.instanceColor.needsUpdate=true}}
 // Netz aus Erde oder Stein mit eigener Kugel
 netz(n,f){const G=f.geo();G.computeVertexNormals();G.computeBoundingSphere();const M=lagen(new T.Mesh(G,this.erde??=stoff(this.S.W)),0,1,3);M.renderOrder=6;this.eigen(M);this.teile[n].push(M);this.g.add(M);return M}

 // ---- Trockenmauer ----
 // Zwei Schauseiten aus Bruchstein, dazwischen Fuellung, obenauf Decksteine. Beschaedigt fehlen die oberen Lagen und liegen davor
 mauer(w){
  const p=this.p,alt=this.ms||={},l0=2*PI/p.n*p.r;this.teile.stein??=[];
  for(let i=0;i<p.n;i++){const st=j=>{const q=(j+p.n)%p.n;return w.m?.[q]?Math.max(0,Math.ceil(w.z[q]*8)/8):-1},frei=j=>st(j)<st(i)-.13,tuer=w.hat.pforte&&i===pf(p)&&w.z[i]>0,k=[frei(i-1),st(i),frei(i+1),tuer?1:0].join();
   if(alt[i]?.k===k)continue;for(const M of alt[i]?.M||[]){M.removeFromParent();M.geometry.dispose();this.teile.stein=this.teile.stein.filter(x=>x!==M)}
   alt[i]={k,M:[]};if(st(i)<0)continue;const T_=tuer?PFORTE+.16:TOR+.36;
   for(const[a,b,ka,kb]of i&&!tuer?[[-l0/2,l0/2,frei(i-1),frei(i+1)]]:tuer?[[-l0/2,-T_,frei(i-1),1],[T_,l0/2,1,frei(i+1)]]:[[-l0/2,-T_,frei(-1),1],[T_,l0/2,1,frei(1)]])alt[i].M.push(this.netz('stein',this.mauerstueck(i,a,b,ka,kb,st(i))))}
  if(!this.teile.stein.length)delete this.teile.stein}
 // a..b in m entlang der Wand um die Mitte von Abschnitt i; ka, kb: hier endet die Mauer
 mauerstueck(i,a,b,ka,kb,z){
  const p=this.p,f=new Bau,W=winkel(p,i),l0=2*PI/p.n*p.r,ort=(s,y,d)=>{const w=W+s/p.r,[x0,z0]=punkt(p,w,p.r),[x,zz]=punkt(p,w,p.r+d);return v3(x,this.h(x0,z0)+y,zz)},
   // Stelle im Ring, damit Nachbarn an der Naht dasselbe rechnen
   gs=s=>Math.round((((i*l0+s)%(p.n*l0))+p.n*l0)%(p.n*l0)*20),hoch=s=>{const q=gs(s)/20,n=.5+.32*Math.sin(q*1.7)+.18*Math.sin(q*4.3+1);return z>=1?9:MAUER*kl(z*1.05-.10+(n-.5)*.55*(1-Math.abs(z*2-1)*.6),.08,1)};
  let k=i*977+(a>0?411:0);const lage=(s,j,v,h)=>{const x=gs(s)/20,t=v/h;return v+krumm(x,j)*(1-t)+krumm(x,j+1)*t};const n=REIHEN.length-1,rand=j=>(wurf(j,57)-.5)*.42;
  for(let j=0;j<n;j++){const y0=REIHEN[j],y1=REIHEN[j+1],h=y1-y0;
   for(const e of[-1,1]){let s=ka?a:a+rand(j+(e>0?40:0));const S1=kb?b:b+rand(j+(e>0?40:0));
    while(s<S1-.02){const w1=wurf(++k,1);let br=.17+.22*w1+.30*w1*w1*w1;if(S1-s-br<.17)br=S1-s;const m=s+br/2,s0=s;s+=br;if(y0>.05&&y1>hoch(m))continue;
     stein(f,(u,v,t)=>{const s=e>0?s0+u:s0+br-u,y=y0+lage(s,j,v,h);return ort(s,y,e*(dicke(y)+t))},br,h,k)}}
   // Kopf, wo die Mauer endet
   for(const[da,s,e]of[[ka,a,-1],[kb,b,1]])if(da&&(y0<.05||y1<=hoch(s))){const D=dicke(y0)*2,t0=.38+.24*wurf(j,71);let q=0;for(const br of[D*t0,D*(1-t0)]){const q0=q;q+=br;stein(f,(u,v,t)=>ort(s+e*t,y0+v,e*(D/2-q0-u)),br,h,++k)}}}
  // Kern: dunkle Fuellung hinter den Fugen, oben Schotter
  {const N=Math.max(2,Math.round((b-a)/.35)),s0=f.z;for(let q=0;q<=N;q++){const s=mix(a,b,q/N),H=Math.min(MAUER-.12,hoch(s)-.06);for(const[d,y,li]of[[-1,-.3,.2],[-1,H,z<1?.75:.3],[1,H,z<1?.75:.3],[1,-.3,.2]]){const D=(dicke(Math.max(0,y))-.075)*d;f.pt(ort(s,y+(y>0?.05*wurf(gs(s),d):0),D),v3(0,1,0),.5,li,[.10,.092,.08],6)}}
   for(let q=0;q<N;q++)for(let j=0;j<3;j++){const u=s0+q*4+j,o=u+4;f.i.push(u,o,u+1,u+1,o,o+1)}}
  // Decksteine quer ueber die ganze Dicke
  {let s=a;while(s<b-.02){let br=.30+.30*wurf(++k,1);if(b-s-br<.24)br=b-s;const m=s+br/2,D=dicke(MAUER)*2+.10+.06*wurf(k,8);s+=br;if(hoch(m)<MAUER)continue;const o=ort(m,MAUER+.005+.03*wurf(k,9),(wurf(k,10)-.5)*.05),w=W+m/p.r;brocken(f,o,br*.53,.085+.03*wurf(k,2),D/2,w,k)}}
  // auf der abgebrochenen Krone liegt loses Gestein
  if(z<1){const m=Math.round((b-a)*5);for(let q=0;q<m;q++){++k;const s=mix(a+.05,b-.05,(q+wurf(k,27))/m),H=hoch(s);if(H>=MAUER)continue;const g=.10+.09*wurf(k,24),D=dicke(H);brocken(f,ort(s,H-.05+g*.3,(wurf(k,28)-.5)*2*(D-g*.5)),g*1.3,g*.75,g,wurf(k,25)*6.28,k)}}
  // Heruntergeschlagenes liegt auf beiden Seiten
  {const m=Math.round((1-z)*(b-a)*4.2);for(let q=0;q<m;q++){++k;const s=mix(a+.1,b-.1,wurf(k,21)),e=wurf(k,22)<.62?-1:1,d=e*(dicke(0)+.12+wurf(k,23)**1.6*1.25),g=.10+.12*wurf(k,24),[x,zz]=punkt(p,W+s/p.r,p.r+d);brocken(f,v3(x,this.h(x,zz)+(e<0?erdHoehe(p,{e:[]},x,zz):0)+g*.45,zz),g*1.25,g*.72,g,wurf(k,25)*6.28,k)}}
  return f}

 // ---- Graben ----
 graben(w){
  this.fort('graben');const B=grabenBogen(this.p,w);if(!B)return;
  const p=this.p,R=p.r+GRABEN.ab,b=GRABEN.b,f=new Bau,lang=(B[1]-B[0])*R,E=[-.95,-.62,-.30,0,.12,.32,.56,.82],mitte=Math.max(1,Math.ceil((lang-1.64)/.42)),ERDE=[.215,.140,.083],TIEF=[.165,.108,.066];
  // Querschnitt: Abstand von der Mitte, Aufwurf, Rand (1: laeuft aus), Licht
  const Q=[[-1.66,-.03,1,1],[-1.42,.17,.3,.9],[-1.18,.30,0,1],[-.99,.20,0,1],[-b,.02,0,.85],[-.72,0,0,.6],[-.50,0,0,.3],[-.17,0,0,.14],[.17,0,0,.12],[.50,0,0,.3],[.72,0,0,.6],[b,.02,0,.85],[1.02,.09,0,1],[1.26,.05,.4,.95],[1.52,-.03,1,1]];
  // Laengs: an beiden Enden dichter und mit einer Reihe genau dort, wo das Gelaende ausgespart ist
  const ganz=rundherum(p,w),X=ganz?Array.from({length:Math.ceil(lang/.42)+1},(_,i)=>i===Math.ceil(lang/.42)?lang:i*.42):[...E,...Array.from({length:mitte-1},(_,i)=>mix(.82,lang-.82,(i+1)/mitte)),...E.map(e=>lang-e).reverse()],n=X.length-1;
  for(let i=0;i<=n;i++){const a=p.tor+B[0]+X[i]/R,e=ganz?9:Math.min(X[i],lang-X[i]),aus=kl((e+.95)/1.7,0,1)/* am Tor kein Aufwurf, dort liegt die Bruecke */*(ganz?kl((Math.min(X[i],lang-X[i])-1.5)/.7,0,1):1);
   Q.forEach(([d,h,u,v],j)=>{const nah=Math.abs(d)<b-.01,zit=nah?(wurf(ganz&&i===n?0:i,j)-.5)*.09:0,[x,z]=punkt(p,a,R+d+zit),t=nah?grabenTief(p,w,x,z)*(1+.10*(wurf(i*.37|0,j,2)-.5)):0,welle=.72+.5*wurf(i>>1,j,7);
    f.pt(v3(x,this.h(x,z)-t+h*welle*aus+(nah&&e<=.02?.02:0)-(e<-.9?.05:0),z),v3(0,1,0),Math.max(u,kl(-e/.95,0,1)),v,nah?TIEF:ERDE,3)})}
  const m=Q.length;for(let i=0;i<n;i++)for(let j=0;j<m-1;j++){const q=i*m+j,e=q+m;f.i.push(q,e,q+1,q+1,e,e+1)}
  const G=f.geo();G.computeVertexNormals();const M=lagen(new T.Mesh(G,this.erde??=stoff(this.S.W)),0,1,3);M.renderOrder=6;M.frustumCulled=true;G.boundingSphere=this.kugel;this.eigen(M);this.teile.graben=[M];this.g.add(M)}
 eigen(M){M.userData.eigen=1;return M}

 // ---- Tor ----
 // Pfosten, Sturz und zwei Fluegel. auf: 0 zu, 1 offen; eingeschlagen liegen die Fluegel innen
 tor(w){
  const p=this.p,k=w.hat.tor?1:w.bau?.t==='tor'?anteil(p.id,w):0;if(k<.12){this.fort('tor');this.fort('fluegel');return}
  // unter dem Torhaus ist kein Platz fuer die Geweihe
  const haus=!!this.teile.torhaus;if(this.haus!==haus){this.haus=haus;this.fort('tor')}
  if(!this.teile.tor){
   const f=new Form,h=new Form,R=zufall(41),v=v3(Math.sin(p.tor),0,Math.cos(p.tor)),s=v3(v.z,0,-v.x),[X,Z]=punkt(p,p.tor,p.r),um=(a,b,c)=>{const x=X+v.x*c+s.x*a,z=Z+v.z*c+s.z*a;return v3(x,this.h(x,z)+b,z)};
   for(const e of[-1,1]){const q=e*(TOR+.17);
    f.rohr([um(q,-.5,0),um(q+.03*e,1.6,0),um(q,3.62,0)],[.175,.160,.140],[1.15,.80,.60],RI,{seg:12,sub:4,uv:.45,rau:.05});
    for(let i=0;i<3;i++)f.wickel(um(q,2.55+i*.16,0),um(q,2.64+i*.16,0),.153,6,.010,i%2?[.55,.42,.28]:OCKER);
    f.wickel(um(q,3.22,0),um(q,3.42,0),.150,7,.012,C.sehne);
    if(haus)continue;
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
   m.position.y=this.h(m.position.x,m.position.z)+(this.bruch&&e<0?.14:0);m.updateMatrix()}
  this.riegelt()}

 // ---- Seitentor: schmale Tuer aus Pfaehlen auf der Rueckseite, aussen kaum zu sehen ----
 pforte(w){
  this.fort('pforte');this.fort('tuer');const p=this.p,i=pf(p);if(!w.hat.pforte||!(w.z[i]>0))return;
  const a0=winkel(p,i),v=v3(Math.sin(a0),0,Math.cos(a0)),s=v3(v.z,0,-v.x),[X,Z]=punkt(p,a0,p.r),um=(a,b,c)=>{const x=X+v.x*c+s.x*a,z=Z+v.z*c+s.z*a;return v3(x,this.h(x,z)+b,z)},f=new Form,B=PFORTE,l0=2*PI/p.n*p.r;
  for(const e of[-1,1]){f.rohr([um(e*(B+.10),-.4,0),um(e*(B+.11),1.3,.01),um(e*(B+.10),2.46,0)],[.128,.120,.108],[1.05,.78,.60],RI,{seg:10,sub:3,uv:.4,rau:.05});
   for(let k=0;k<2;k++)f.wickel(um(e*(B+.10),2.12+k*.13,0),um(e*(B+.10),2.20+k*.13,0),.116,4,.009,C.sehne);
   // die Querhoelzer der Wand enden hier am Pfosten
   if(!w.m?.[i])for(const y of[.78,1.72])f.rohr([um(e*(l0/2+.08),y,-.17),um(e*(B+.02),y+.01,-.17)],[.048,.044],[.95,.75,.60],RI,{seg:7,sub:2,uv:.2})}
  f.rohr([um(-B-.30,2.24,-.03),um(0,2.27,-.02),um(B+.30,2.23,-.03)],[.080,.086,.078],[1.02,.76,.58],RI2,{seg:9,sub:3,uv:.35,rau:.05});
  this.teile.pforte=[this.eigen(teil(f,this.mat,0,1,3))];this.g.add(this.teile.pforte[0]);
  const t=new Form,R=zufall(83),n=5,b=2*B-.06;
  for(let k=0;k<n;k++){const x=.03+b*(k+.5)/n,o=2.02+.08*R();t.rohr([v3(x,.09,0),v3(x+.01,1.1,.01),v3(x,o-.2,0)],[.116,.111,.104],RINDE,k%2?RI:RI2,{seg:9,sub:2,uv:.4,rau:.05});t.rohr([v3(x,o-.21,0),v3(x,o,0)],[.102,.012],[.50,.36,.21],0,{seg:7,deckel:0})}
  for(const y of[.45,1.55]){t.rohr([v3(.02,y,-.14),v3(b,y+.02,-.14)],[.046,.042],[.95,.75,.60],RI,{seg:7,sub:2,uv:.2});for(let k=0;k<n;k++){const x=.03+b*(k+.5)/n;t.wickel(v3(x-.03,y-.04,-.03),v3(x+.03,y+.04,-.03),.136,2,.008,C.sehne)}}
  t.rohr([v3(.10,.50,-.20),v3(b-.08,1.50,-.20)],[.036,.033],[.95,.75,.60],RI2,{seg:7,uv:.2});
  const m=this.eigen(teil(t,this.mat,0,1,3));m.position.set(X-s.x*(B-.02),0,Z-s.z*(B-.02));m.position.y=this.h(m.position.x,m.position.z);m.rotation.order='YXZ';this.S.K.S.add(m);this.teile.tuer=[m];this.stellePforte()}
 // offen schlaegt sie nach innen
 stellePforte(auf=this.pfAuf||0){this.pfAuf=auf;const m=this.teile.tuer?.[0];if(!m)return;m.rotation.set(0,winkel(this.p,pf(this.p))+auf*1.75,0);m.updateMatrix()}
 // ---- Balken quer hinter dem Tor, in Astgabeln an den Pfosten. Er liegt nur, solange es zu ist ----
 riegel(w){
  this.fort('riegel');if(!w.hat.riegel||!w.hat.tor||!(w.t>0))return;const p=this.p,f=new Form,g=new Form,a0=p.tor,v=v3(Math.sin(a0),0,Math.cos(a0)),s=v3(v.z,0,-v.x),[X,Z]=punkt(p,a0,p.r),um=(a,b,c)=>{const x=X+v.x*c+s.x*a,z=Z+v.z*c+s.z*a;return v3(x,this.h(x,z)+b,z)};
  for(const e of[-1,1]){const x=e*(TOR+.17);g.rohr([um(x,1.02,-.12),um(x,1.08,-.36),um(x,1.32,-.44)],[.050,.046,.030],[1,.76,.58],RI,{seg:7,sub:3,uv:.2});g.wickel(um(x,1.00,0),um(x,1.16,0),.168,4,.010,C.sehne)}
  f.rohr([um(-TOR-.55,1.20,-.31),um(0,1.23,-.31),um(TOR+.55,1.20,-.31)],[.082,.092,.086],[1.05,.80,.60],RI2,{seg:10,sub:4,uv:.4,rau:.05});
  this.teile.riegel=[teil(f,this.mat,0,1,3),teil(g,this.mat,0,1,3)].map(m=>this.eigen(m));this.S.K.S.add(this.teile.riegel[0]);this.g.add(this.teile.riegel[1]);this.riegelt()}
 riegelt(){const m=this.teile.riegel?.[0];if(m)m.visible=this.auf<.02&&!this.bruch}
 // ---- Eimer aus Birkenrinde voll Wasser, an drei Stellen hinter der Wand ----
 eimer(w){
  this.fort('eimer');if(!w.hat.eimer)return;const p=this.p,f=new Form,R=zufall(149);
  for(const[k,a0]of eimerOrte(p).entries())for(let n=k?3:4,i=0;i<n;i++){const[x,z]=punkt(p,a0+(i-(n-1)/2)*.42/p.r,p.r-(w.e?.length?3.5:1.1)-.12*(i%2)),y=this.h(x,z),r=.145+.02*R(),h=.30+.04*R(),b=[.62,.50,.36],o=(q,t)=>v3(x,y+t,z);
   f.rohr([o(0,.01),o(0,h*.5),o(0,h)],[r*.86,r*.96,r],b,RI2,{seg:12,sub:2,uv:.3,rau:.02,deckel:1});f.rohr([o(0,h-.045),o(0,h-.035)],r*.93,[.035,.055,.065],0,{seg:12,sub:1});
   for(const t of[.05,h-.03])f.wickel(o(0,t),o(0,t+.02),r*1.02,2,.007,C.sehne);
   const w0=R()*3,c=(q,e)=>v3(x+Math.cos(w0)*q,y+e,z+Math.sin(w0)*q);f.rohr([c(-r,h-.02),c(-r*.6,h+.15),c(0,h+.20),c(r*.6,h+.15),c(r,h-.02)],.009,C.sehne,0,{seg:5,sub:3})}
  this.teile.eimer=[this.eigen(teil(f,this.mat,0,1,3))];this.g.add(this.teile.eimer[0])}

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

 // ---- Torhaus: Boden ueber dem Durchgang, Brustwehr aus Stangen, Dach aus Fellen. a nach aussen, b hoch, c am Ring entlang ----
 torhaus(w){
  const k=w.hat.torhaus?1:w.bau?.t==='torhaus'?anteil(this.p.id,w,this.p.n):0,st=k<.12?0:k<.6?1:2;if(st===this.torSt)return;this.torSt=st;this.fort('torhaus');if(!st)return;
  const p=this.p,f=new Form,h=new Form,R=zufall(113),H=TORHAUS.hoch-.08,[X,Z]=punkt(p,p.tor,p.r),v=v3(Math.sin(p.tor),0,Math.cos(p.tor)),s=v3(v.z,0,-v.x),g=this.h(X,Z),um=(a,b,c)=>v3(X,g+b,Z).addScaledVector(v,a).addScaledVector(s,c);
  const stange=(a,b,r,c=[1.02,.76,.60],m=RI)=>f.rohr([a,a.clone().lerp(b,.5).add(v3((R()-.5)*.03,0,(R()-.5)*.03)),b],[r*1.06,r,r*.92],c,m,{seg:9,sub:3,uv:.35,rau:.05});
  const VORN=.62,INNEN=-1.56,B=2.36,DACH=1.98;
  for(const a of[INNEN,VORN])for(const c of[-1,1])stange(um(a,-.45,c*B),um(a,H+DACH,c*(B-.03)),.115,undefined,c>0?RI:RI2);
  // Streben seitlich, der Durchgang bleibt frei
  for(const c of[-1,1]){stange(um(INNEN,1.9,c*B),um(VORN,H-.2,c*B),.048);stange(um(INNEN,H-1.0,c*B),um(INNEN,H-.12,c*(B-.95)),.050);stange(um(VORN,H-1.0,c*B),um(VORN,H-.12,c*(B-.95)),.050)}
  for(const a of[INNEN,-.5,VORN])stange(um(a,H-.17,-B-.22),um(a,H-.17,B+.22),.088);
  if(st===1){this.teile.torhaus=[teil(f,this.mat,0,1,3)].map(m=>this.eigen(m));this.g.add(...this.teile.torhaus);return}
  for(let i=0;i<25;i++){const c=-B-.05+i*.200;f.rohr([um(INNEN-.12-R()*.10,H,c),um(-.5,H+.006,c+.01),um(VORN+.10+R()*.08,H,c)],.102,[1.0,.78,.60],i%2?RI:RI2,{seg:7,sub:2,uv:.3,rau:.04})}
  // Brustwehr vorn: liegende Stangen, davor drei bemalte Felle
  for(let i=0;i<6;i++)stange(um(VORN+.02+(i%2)*.03,H+.17+i*.160,-B-.10),um(VORN+.02+(i%2)*.03,H+.17+i*.160,B+.10),.078,[1.0,.77,.60],i%2?RI:RI2);
  for(const c of[-1.5,0,1.5])h.platte((u,t)=>{const q=um(VORN+.125+.03*Math.sin(u*8+c)+.05*t*(1-t),H+1.08-t*(.98+.10*Math.sin(u*PI*3+c)),c-.56+u*1.12);q.tu=u;q.tv=t;return q},30,26,(u,t)=>{const x=(u-.5)*2,y=(t-.48)*2,r=Math.hypot(x,y),z=Math.abs(r-.52)<.09||Math.abs(x)<.06&&r<.40||Math.abs(y)<.06&&r<.40;return(z?[.52,.10,.035]:[.86,.66,.49]).map(q=>q*(1+.12*Math.sin(u*9+t*5)))},LE);
  // Seiten: rechts zu, links bleibt der Einstieg offen; innen ein Handlauf
  for(const y of[.50,.95]){stange(um(INNEN,H+y,B-.02),um(VORN,H+y,B-.02),.042);stange(um(INNEN,H+y,-B+.1),um(INNEN,H+y,B-.1),.042);stange(um(-.42,H+y,-B+.02),um(VORN,H+y,-B+.02),.042)}
  stange(um(-.42,H,-B+.02),um(-.42,H+1.02,-B+.02),.050);
  // Dach: Firststange, Sparren, Felle
  const FA=-.47,FH=H+2.72,TA=1.42,TH=.86,traufe=(e,c,q)=>um(FA+e*TA*q,FH-TH*q-.05*Math.sin(q*PI)-.030*Math.sin(c*4.2+e)*q,c);
  for(const a of[INNEN,VORN])stange(um(a,H+DACH-.02,-B-.35),um(a,H+DACH-.02,B+.35),.062);
  for(const c of[-1,1]){stange(um(INNEN,H+DACH,c*B),um(FA,FH-.02,c*B),.050);stange(um(VORN,H+DACH,c*B),um(FA,FH-.02,c*B),.050)}
  stange(um(FA,FH-.03,-B-.50),um(FA,FH-.03,B+.50),.066);
  for(let i=0;i<7;i++){const c=-B-.2+i*(2*B+.4)/6;for(const e of[-1,1])stange(um(FA,FH-.02,c),um(FA+e*TA*1.04,FH-TH*1.05,c),.030)}
  for(const e of[-1,1])for(let i=0;i<4;i++){const c0=-B-.42+i*1.36,b=1.50;h.platte((u,t)=>{const c=c0+u*b,q=traufe(e,c,t*(1.10+.045*Math.sin(u*11+i*3+e)));q.y+=.075+.012*(i%2)+.02*Math.sin(u*7+i)*t;q.tu=u*1.4;q.tv=t*1.5;return q},12,8,(u,t)=>[.55,.39,.27].map(x=>x*(.86+.10*((i*7+(e>0?3:0))%4)/3+.14*Math.sin(u*5+t*4+i))),LE)}
  // Schaedelschmuck am First: Hoerner nach vorn und hinten gebogen
  for(const c of[-1,1])for(const e of[-1,1]){const o=um(FA,FH+.03,c*(B+.46)),d=(x,y)=>o.clone().addScaledVector(v,x*e).add(v3(0,y,0));f.rohr([d(0,0),d(.17,.10),d(.27,.30),d(.24,.52)],[.040,.034,.022,.004],[.50,.43,.32],2,{seg:8,sub:4})}
  // Leiter vom Wehrgang herauf
  for(const a of[-1.17,-.63])stange(um(a,GANG.hoch-.15,-3.34),um(a,H+.92,-B-.10),.040);
  for(let i=0;i<7;i++){const t=(i+.55)/7.9;f.rohr([um(-1.22,mix(GANG.hoch-.15,H+.92,t),mix(-3.34,-B-.10,t)),um(-.58,mix(GANG.hoch-.15,H+.92,t),mix(-3.34,-B-.10,t))],.025,[.95,.75,.60],RI,{seg:7,sub:2,uv:.2})}
  this.teile.torhaus=[teil(f,this.mat,0,1,3),teil(h,this.mat,0,1,3)].map(m=>this.eigen(m));this.g.add(...this.teile.torhaus);
  // Wurfsteine liegen bereit
  const q=new Bau;for(let i=0;i<20;i++){const u=i<11?0:i<17?1:2,a=wurf(i,91)*6.28,r=Math.sqrt(wurf(i,92))*(.42-.13*u),e=.075+.035*wurf(i,93);brocken(q,um(-1.02+Math.cos(a)*r*.8,H+.12+.07+u*.115,1.78+Math.sin(a)*r),e*1.2,e*.85,e,a*3,i+800)}
  this.netz('torhaus',q)}
 // ---- Turmspitze: zweiter Boden ueber dem Wachturm ----
 ausguck(w){
  const k=w.hat.ausguck&&w.hat.turm?1:w.bau?.t==='ausguck'?anteil(this.p.id,w):0,st=k<.12?0:k<.6?1:2;if(st===this.spSt)return;this.spSt=st;this.fort('ausguck');if(!st)return;
  const p=this.p,o=turmOrt(p),f=new Form,h=new Form,R=zufall(131),U_=BUEHNE.hoch-.09,H=SPITZE.hoch-.08,v=v3(Math.sin(o.yaw),0,Math.cos(o.yaw)),s=v3(v.z,0,-v.x),g=this.h(o.x,o.z),um=(a,b,c)=>v3(o.x,g+b,o.z).addScaledVector(v,a).addScaledVector(s,c);
  const stange=(a,b,r,c=[1.02,.76,.60],m=RI)=>f.rohr([a,a.clone().lerp(b,.5).add(v3((R()-.5)*.02,0,(R()-.5)*.02)),b],[r*1.06,r,r*.92],c,m,{seg:8,sub:3,uv:.35,rau:.05});
  for(const a of[-1,1])for(const c of[-1,1])stange(um(a*.99,U_-.35,c*.99),um(a*.66,H+.98,c*.66),.070,undefined,c>0?RI:RI2);
  for(const a of[-1,1]){stange(um(a*.90,U_+1.15,-.90),um(a*.74,H-.2,.74),.032);stange(um(a*.74,H-.2,-.74),um(a*.90,U_+1.15,.90),.032)}
  if(st>1){
   for(const c of[-.60,.60])stange(um(-.86,H-.09,c),um(.86,H-.09,c),.050);
   for(let i=0;i<10;i++){const c=-.74+i*.164;f.rohr([um(c<-.2?-.18:-.84,H,c),um(.84+R()*.06,H,c)],.080,[1.0,.78,.60],i%2?RI:RI2,{seg:7,sub:2,uv:.3,rau:.04})}
   for(const y of[.48,.92]){stange(um(.70,H+y,-.78),um(.70,H+y,.78),.034);stange(um(-.70,H+y,-.78),um(-.70,H+y,.78),.034);for(const c of[-1,1])stange(um(-.78,H+y,c*.70),um(.78,H+y,c*.70),.034)}
   h.platte((u,t)=>{const q=um(.755+.02*Math.sin(u*9),H+.10+t*.82,-.70+u*1.40);q.tu=u*1.3;q.tv=t*.8;return q},12,6,(u,t)=>[.58,.41,.29].map(x=>x*(1+.22*Math.sin(u*7+t*3))),LE);
   // Mast mit Fell und Federn: von weitem zu sehen
   stange(um(.66,H+.5,.66),um(.70,H+3.0,.70),.040);h.platte((u,t)=>{const q=um(.70-u*.05,H+2.92-t*(.95-.42*u),.72+u*1.05+.05*Math.sin(t*4+u*3));q.y-=.20*u*u;q.tu=u;q.tv=t;return q},10,8,(u,t)=>(Math.abs(t-.5)<.14&&u>.12?[.52,.10,.035]:[.86,.66,.49]),LE);
   for(let i=0;i<5;i++)h.feder(um(.70,H+2.9-i*.05,.70),v3(Math.sin(i*1.3)*.5,-1,Math.cos(i*1.3)*.5).normalize(),v,.24,.034,i%2?C.feder:C.feder2);
   // Leiter durch die Luke links
   for(const a of[-.80,-.34])stange(um(a,U_+.05,-.92+.0),um(a,H+.86,-.50),.030);
   for(let i=0;i<10;i++){const t=(i+.6)/10.8;f.rohr([um(-.84,mix(U_+.05,H+.86,t),mix(-.92,-.50,t)),um(-.30,mix(U_+.05,H+.86,t),mix(-.92,-.50,t))],.020,[.95,.75,.60],RI,{seg:6,sub:2,uv:.2})}}
  this.teile.ausguck=[teil(f,this.mat,0,1,3),teil(h,this.mat,0,1,3)].filter(m=>m.geometry.attributes.position?.count).map(m=>this.eigen(m));this.g.add(...this.teile.ausguck)}

 // ---- Stapel Holz, solange gebaut wird; der Zeichenpfahl steht immer ----
 bauholz(w){
  if(!this.teile.pfosten){const o=holzOrt(this.p),f=new Form,y=this.h(o.x,o.z);
   f.rohr([v3(o.x,y-.3,o.z),v3(o.x+.01,y+.7,o.z),v3(o.x,y+1.42,o.z)],[.085,.078,.070],[1.1,.80,.62],RI2,{seg:10,sub:3,uv:.35,rau:.05});
   for(let i=0;i<4;i++)f.wickel(v3(o.x,y+.62+i*.17,o.z),v3(o.x,y+.69+i*.17,o.z),.081,4,.008,i%2?[.55,.42,.28]:OCKER);
   this.teile.pfosten=[this.eigen(teil(f,this.mat,0,1,3))];this.g.add(...this.teile.pfosten)}
  this.fort('stapel');if(!w.bau)return;
  if(w.bau.t==='mauer'){const o=holzOrt(this.p),f=new Bau,n=Math.max(8,Math.round(34*(1-anteil(this.p.id,w,this.p.n)*.75)));this.teile.stapel=[];for(let i=0;i<n;i++){const u=i<18?0:i<29?1:2,a=wurf(i,81)*6.28,r=Math.sqrt(wurf(i,82))*(1.05-.35*u),x=o.x-Math.cos(o.yaw)*1.5+Math.cos(a)*r,z=o.z+Math.sin(o.yaw)*1.5+Math.sin(a)*r,g=.13+.07*wurf(i,83);brocken(f,v3(x,this.h(x,z)+.09+u*.19,z),g*1.25,g*.7,g,a*3,i+500)}this.netz('stapel',f);return}
  const o=holzOrt(this.p),f=new Form,R=zufall(23),v=v3(Math.sin(o.yaw),0,Math.cos(o.yaw)),s=v3(v.z,0,-v.x),n=Math.max(2,Math.round(9*(1-anteil(this.p.id,w)*.75)));
  for(let i=0;i<n;i++){const reihe=i<4?0:i<7?1:2,q=(i-[0,4,7][reihe]-[1.5,1,.5][reihe])*.25,x=o.x-s.x*1.2-v.x*(.2+q),z=o.z-s.z*1.2-v.z*(.2+q),y=this.h(x,z)+.12+reihe*.215,l=1.15+R()*.22,a=(R()-.5)*.10;
   f.rohr([v3(x-s.x*l,y,z-s.z*l),v3(x+v.x*a,y+.01,z+v.z*a),v3(x+s.x*l,y,z+s.z*l)],[.120,.115,.105],RINDE,i%2?RI:RI2,{seg:9,sub:3,uv:.4,rau:.05})}
  this.teile.stapel=[this.eigen(teil(f,this.mat,0,1,3))];this.g.add(...this.teile.stapel)}

 // ---- Aufraeumen ----
 fort(n){for(const m of this.teile[n]||[]){m.removeFromParent();if(m.userData.eigen)m.geometry.dispose();else m.dispose?.()}delete this.teile[n]}
 // weit weg reicht die Wand
 fern(d,c){if(d<this.p.r+140)this.teile_(c.x,c.z);for(const m of[...this.teile.dorn||[],...this.teile.spiess||[],...this.teile.bohle||[],...this.teile.rand||[]])m.visible=d<140;this.g.visible=d<900;for(const m of this.teile.fluegel||[])m.visible=d<500;for(const m of[...this.teile.schnur||[],...this.teile.nass||[]])m.visible=d<160;for(const m of[...this.teile.pendelT||[],this.teile.brueckeT?.[0]])if(m)m.visible=d<500}
 weg(){for(const n of Object.keys(this.teile))this.fort(n);this.erde?.dispose();this.g.removeFromParent();this.neuBild()}
}
