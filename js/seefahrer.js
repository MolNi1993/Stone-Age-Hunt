// Fremde auf dem Wasser: Otter kommen mit dem Einbaum zum Tauschen und fischen auf dem Fluss, Raben (und zornige Otter) fahren manche Ueberfaelle ueber das Wasser.
// Physik eigener Boote: bootfahrt.js. Fremde Boote folgen ihrer Fahrrinne genau, damit sie ankommen, wann die Rechnung der Staemme es sagt.
//
// Weg uebers Wasser w={laenge,a,b,f,bahnen,ort(s)->{x,z,yaw,boot}}: bis a zu Fuss zur Anlegestelle, von a bis b im Boot (f: Wegmeter je Meter Wasser), dann wieder zu Fuss.
// Alle anderen Dateien fragen nur W.seefahrer?.… (unten API). Stand: v5.see={fisch:Tag}; im Zug steht z.wasser=1
import {T} from './kern.js';import {drinnen} from './modus.js';import {fluss} from './plaetze.js';import {stelleAuf} from './wege.js';import {Boot,BOOT,spur} from './bootfahrt.js';import {Ruder,griff,haltung} from './bootleute.js';import {mesh} from './bootform.js';import {Form,C as FARBE,v3} from './form.js';
import {TAL} from './staemme.js';import {istErwachsen} from './personen.js';import {Heim} from './fremdleute.js';import {see} from './see.js';
const kl=T.MathUtils.clamp,hyp=Math.hypot,PI=Math.PI,zf=(a,b)=>a+Math.random()*(b-a),V=T.Vector3,dw=(a,b)=>{let d=(b-a)%(PI*2);if(d>PI)d-=PI*2;if(d<-PI)d+=PI*2;return d},ss=q=>q*q*(3-2*q);
const SICHT=430,ART='einbaum',PLATZ=BOOT[ART].platz,ABSTAND=8.5,GAST=1/1.8;
const RAUB={raben:.4,otter:.7};// Anteil der Ueberfaelle, die uebers Wasser kommen
const tx=(k,...a)=>C.t('v8.see.'+k,...a),Q=()=>C.W.pegel||0;
let C=null,an=false,G=new Map,ORT_=new Map,WEG=new Map,LEER=[],_a=new V,_b=new V,_c=new V;

// ---------- Fahrrinne ----------
const QUER=17,DZ=3;
// tiefste Linie ohne Steine und Staemme von z0 nach z1, Schritt fuer Schritt aus QUER Spuren je Querschnitt
function rinne(z0,z1){
 const W=C.W,n=Math.max(2,Math.round(Math.abs(z1-z0)/DZ)),K=[],R=[];
 for(let i=0;i<=n;i++){
  const z=z0+(z1-z0)*i/n,x0=fluss(z),weg=[],k=new Float32Array(QUER),r=new Int8Array(QUER);
  W.felsNah(x0,z,13,q=>{if(q.r>.4)weg.push([q.x,q.z,q.r*.74])});W.stamm(x0,z,13,(x,y,q)=>weg.push([x,y,q]));
  for(let j=0;j<QUER;j++){
   const x=x0+j-8,h=W.hoehe(x,z);let c=(h>-.32?70:h>-1.1?(h+1.1)*12:0)+Math.abs(j-8)*.12;
   for(const[a,b,q]of weg){const d=hyp(a-x,b-z)-q;if(d<1.7)c+=(1.7-d)*24}
   if(i){let m=1e9;for(let q=Math.max(0,j-3);q<=Math.min(QUER-1,j+3);q++){const e=K[i-1][q]+(q-j)*(q-j)*.4;if(e<m){m=e;r[j]=q}}c+=m}
   k[j]=c}
  K.push(k);R.push(r)}
 let j=0;for(let q=1;q<QUER;q++)if(K[n][q]<K[n][j])j=q;
 const P=[];for(let i=n;i>=0;i--){const z=z0+(z1-z0)*i/n;P.unshift([fluss(z)+j-8,z]);j=R[i][j]}
 return P}
// gleiche Schritte, weiche Kurven, feste Enden
class Bahn{
 constructor(P){
  const S=1.5,L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+hyp(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
  const n=Math.max(2,Math.round(L.at(-1)/S)),p=[];let k=1;for(let i=0;i<=n;i++){const s=L.at(-1)*i/n;while(k<P.length-1&&L[k]<s)k++;const t=(s-L[k-1])/((L[k]-L[k-1])||1);p.push([P[k-1][0]+(P[k][0]-P[k-1][0])*t,P[k-1][1]+(P[k][1]-P[k-1][1])*t])}
  for(let r=0;r<14;r++)for(let i=1;i<n;i++){p[i][0]+=((p[i-1][0]+p[i+1][0])/2-p[i][0])*.5;p[i][1]+=((p[i-1][1]+p[i+1][1])/2-p[i][1])*.5}
  this.p=p;this.L=[0];for(let i=1;i<=n;i++)this.L.push(this.L[i-1]+hyp(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));this.laenge=this.L[n]}
 ort(u){const L=this.L,p=this.p,n=p.length-1;u=kl(u,0,this.laenge);let i=kl(Math.floor(u/this.laenge*n),0,n-1);while(i>0&&L[i]>u)i--;while(i<n-1&&L[i+1]<u)i++;const t=(u-L[i])/((L[i+1]-L[i])||1),r=q=>{const a=p[Math.max(0,q-1)],b=p[Math.min(n,q+1)];return[b[0]-a[0],b[1]-a[1]]},a=r(i),b=r(i+1);
  return{x:p[i][0]+(p[i+1][0]-p[i][0])*t,z:p[i][1]+(p[i+1][1]-p[i][1])*t,yaw:Math.atan2(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)}}}

// ---------- Anlegestellen ----------
const frei=(x,z,r)=>{let ok=true;C.W.stamm(x,z,r+1,(X,Z,q)=>{if(hyp(X-x,Z-z)<q+r)ok=false});C.W.felsNah(x,z,r+4,f=>{if(f.r>.4&&hyp(f.x-x,f.z-z)<f.r*.8+r)ok=false});return ok};
// Zwei Liegeplaetze am Fluss: {x,z,liege:[{x,z,yaw}]}, yaw zum tiefen Wasser hin. Beim Lager der Sippe neben denen der eigenen Boote
function stelle(id){
 if(ORT_.has(id))return ORT_.get(id);
 const W=C.W,h=(x,z)=>W.hoehe(x,z),L=id==='clan'?{x:W.lager[0],z:W.lager[1]}:C.S.Orte.lager[id],u=id==='clan'&&L?W.boot?.ufer(L.x,L.z):null,Z=u||L,eigen=u?W.boot.liege():[],K=[];
 if(Z)for(let z=Z.z-(u?46:120);z<=Z.z+(u?46:120);z+=1.5){
  if(!W.drin(L.x,z))continue;const x0=fluss(z),r=Math.sign(L.x-x0)||1;let x=x0,n=0;if(h(x0,z)>-.7)continue;while(n<22&&h(x,z)<-.36){x+=r*.25;n+=.25}if(n>=22)continue;
  let gx=0,gz=0;for(const q of[2,4]){gx+=(h(x-q,z)-h(x+q,z))/q;gz+=(h(x,z-q)-h(x,z+q))/q}const l=hyp(gx,gz);if(l<.05)continue;gx/=l;gz/=l;
  if(h(x+gx*3,z+gz*3)>-.55||h(x+gx*5,z+gz*5)>-.6)continue;const N=h(x-gx*3.2,z-gz*3.2);if(N<-.3||N>1.5||W.normale(x-gx*3.2,z-gz*3.2).y<.72)continue;
  if(!frei(x,z,.9)||!frei(x+gx*4,z+gz*4,1)||!frei(x-gx*3,z-gz*3,.5)||eigen.some(e=>hyp(e[0]-x,e[1]-z)<6.2))continue;
  K.push({x,z,yaw:Math.atan2(gx,gz),q:hyp(x-Z.x,z-Z.z)+Math.max(0,N-.6)*12})}
 K.sort((a,b)=>a.q-b.q);let r=null;
 for(const a of K.slice(0,12)){if(id!=='clan'&&!W.wegTal(id,nase(a)))continue;r={x:a.x,z:a.z,liege:[a]};const b=K.find(e=>hyp(e.x-a.x,e.z-a.z)>=3.7&&hyp(e.x-a.x,e.z-a.z)<16);if(b)r.liege.push(b);break}
 ORT_.set(id,r);return r}
const nase=(l,q=1.15)=>[l.x-Math.sin(l.yaw)*2.5+Math.cos(l.yaw)*q,l.z-Math.cos(l.yaw)*2.5-Math.sin(l.yaw)*q];
// ein Stueck vor dem Ufer, hoechstens bis zur Mitte des Flusses
const vor=l=>{const d=kl(Math.abs(l.x-fluss(l.z))/Math.max(.35,Math.abs(Math.sin(l.yaw))),3.5,8);return[l.x+Math.sin(l.yaw)*d,l.z+Math.cos(l.yaw)*d]};
// Bahn vom Liegeplatz a zum Liegeplatz b den Fluss entlang
function bahn(a,b){
 const A=vor(a),B=vor(b),r=B[1]>A[1]?1:-1;
 return new Bahn([[a.x,a.z],A,...rinne(A[1]+r*7,B[1]-r*7),B,[b.x,b.z]])}
function weg(von,f=1){
 const k=von+f;if(WEG.has(k))return WEG.get(k);
 let w=null;const A=stelle(von),B=stelle('clan');
 if(A&&B){
  const LA=C.W.wegTal(von,nase(A.liege[0])),LB=C.W.wegTal(nase(B.liege[0]),'clan'),bahnen=[0,1].map(i=>bahn(A.liege[i]||A.liege[0],B.liege[i]||B.liege[0]));
  if(LA&&LB){const a=LA.laenge,b=a+bahnen[0].laenge*f;
   w={boot:1,einzeln:!B.liege[1],a,b,f,bahnen,LA,LB,laenge:b+LB.laenge,ort:s=>s<a?stelleAuf(LA,Math.max(0,s)):s>b?stelleAuf(LB,s-b):{...bahnen[0].ort((s-a)/f),boot:1}}}}
 WEG.set(k,w);return w}

// ---------- Ein fremdes Boot ----------
class Kahn{
 constructor(g,k,u,dir){this.g=g;this.k=k;this.n=g.w.bahnen[Math.min(k,g.w.bahnen.length-1)];this.u=kl(u,0,this.n.laenge);this.v=0;this.dir=dir;this.M=new Map;this.ph=Math.random();this.wart=0;this.takt=0;const q=this.n.ort(this.u);this.b=new Boot(C.S,ART,q.x,q.z,q.yaw+(dir<0?PI:0));this.b.fremd=1}
 get amEnde(){return this.u>=this.n.laenge-.4}get amAnfang(){return this.u<=.4}
 da(dir){return dir>0?this.amEnde:this.amAnfang}
 los(dir){return dir>0?this.u<1.2:this.u>this.n.laenge-1.2}
 // wohin das Boot soll: so weit, wie seine Leute laut Rechnung sind
 ziel(){
  const g=this.g,w=g.w;if(g.ziel)return g.ziel(this);
  let s=null;for(const m of this.M.values())if(m.zu!=='aus')s=s===null?m.s:g.dir>0?Math.min(s,m.s):Math.max(s,m.s);
  if(s===null)return this.u;
  const L=this.n.laenge,u=(s-w.a)/(w.b-w.a)*L;return g.dir>0?s>=w.b?L:kl(u-ABSTAND*this.k,0,L):s<=w.a?0:kl(u+ABSTAND*this.k,0,L)}
 schritt(dt,nah){
  const b=this.b,n=this.n,z=this.ziel(),d=z-this.u,L=n.laenge;let voll=this.M.size>0;
  for(const m of this.M.values())if(m.k<1&&m.zu!=='aus'||m.zu==='aus')voll=false;
  // noch nicht alle an Bord: warten, aber nicht ewig
  if(voll&&this.los(this.g.dir)&&this.M.size<this.g.soll(this.k)&&this.wart<16){this.wart+=dt;voll=false}
  if(Math.abs(d)>1)this.dir=Math.sign(d);
  const q=n.ort(this.u),rueck=this.dir<0&&this.u>L-7.5&&Math.abs(dw(b.yaw,q.yaw))<1.6,w=q.yaw+(this.dir<0&&!rueck?PI:0),e=dw(b.yaw,w),dreh=Math.abs(this.v)>.15||Math.abs(d)>1&&voll;
  if(dreh)this.w=(this.w||0)+(kl(e*1.6,-.8,.8)-(this.w||0))*(1-Math.exp(-dt*3));else this.w=(this.w||0)*Math.exp(-dt*3);b.yaw+=this.w*dt;b.w=this.w;
  const hoch=this.g.eilt?5.2:4.3,v=voll&&Math.abs(d)>.03?Math.sign(d)*Math.min(hoch*kl(1.2-Math.abs(e)*.8,.18,1)*(rueck?.4:1),Math.sqrt(Math.abs(d)*1.1)+.12):0;
  this.v+=kl(v-this.v,-1.7*dt,1.7*dt);if(!voll&&Math.abs(this.v)<.05)this.v=0;
  const u=kl(this.u+this.v*dt,0,L);if(d&&(z-u)*(z-this.u)<0)this.u=z;else this.u=u;
  const p=n.ort(this.u);b.v.set((p.x-b.p.x)/(dt||1),0,(p.z-b.p.z)/(dt||1));b.p.x=p.x;b.p.z=p.z;b.vl=this.v*this.dir*(rueck?-1:1);b.fahrt=Math.abs(this.v);
  if(!nah)return;
  b.lehn=-b.w*b.vl*.03;b.lage(0,dt);b.stelle();
  // Takt der Paddel, Tropfen, Kielwasser
  const r=this.v>.25||this.v<-.25,ph=this.ph;if(r||ph>.03&&ph<.97)this.ph=(ph+dt*(b.fahrt>3?.86:.62))%1;
  if(r&&ph<.04&&this.ph>=.04){this.takt++;const c=C.S.K.C.position,D=hyp(b.p.x-c.x,b.p.z-c.z);if(D<70)for(const m of this.M.values()){if(m.k<1)continue;const o=b.ort(m.s_*(b.A.B+.2),m.platz[1]+.7,0,_a);C.W.ring(o.x,o.z,.6);C.S.P.spritzer(o.x,Q()+C.W.welle(o.x,o.z)+.02,o.z,.10);C.S.ton.spiel('platsch_klein',.2,o,zf(.8,1.05))}
   if(this.takt%5===0)for(const m of this.M.values())m.s_*=-1}
  if((b.spurW+=b.fahrt*dt)>.62){b.spurW=0;if(r&&b.pen<.05){const s=Math.sin(b.yaw),c=Math.cos(b.yaw),k=Math.sign(b.vl)*b.A.L*.85;spur(b.p.x-s*k,b.p.z-c*k,kl(b.fahrt/3.4,.15,.9))}}}
 // ohne Herrn: treibt mit dem Fluss oder liegt am Ufer
 treibt(dt,nah){if(!nah)return;const b=this.b;b.schritt(dt,{rast:b.pen>.02?1:0});b.stelle()}
 weg(){for(const m of[...this.M.values()])austritt(this,m);this.b.weg()}}

// ---------- Leute darin ----------
function austritt(K,m){
 K.M.delete(m.id);m.r.weg();const t=m.t;m.P.imBoot=0;
 if(t.fall||t.lieg!=null)return;t.sitzH=null;t.hoch=0;t.g.rotation.x=t.g.rotation.z=0;t.pose={};if(t.hand)t.hand.L=t.hand.R=null;if(t.w)t.w.visible=true}
// Fuehrt P (Koerper t), dessen Weg gerade uebers Wasser geht: null: er ist an Land und geht selbst; [x,z]: dorthin gehen, dann einsteigen;
// {yaw,pose,L,R}: sitzt oder steigt ein und aus. i: der wievielte seiner Gruppe, s: sein Ort auf dem Weg
function fahrgast(g,id,i,P,t,s,q,dt,gilt,L,R){
 const k=g.w.einzeln?0:Math.min(1,i/PLATZ|0),p=t.g.position,W=C.W;let K=g.K[k],m=K?.M.get(id);
 if(!m){
  if(!q.boot)return null;
  K??=g.kahn(k,s);if(K.M.size>=PLATZ)return null;
  const d=K.b.abstand(p.x,p.z),w=g.warte.get(id)||0;
  if(K.los(g.dir)&&d<40&&d>.95&&w<14){g.warte.set(id,w+dt);const l=K.b,z=K.u<K.n.laenge/2?-1:1,e=(i%2?1:-1)*1.1,B=Math.abs(dw(l.yaw,K.n.ort(K.u).yaw+(z<0?0:PI)))<1.6?-1:1,o=l.ort(e,B*2.2,0,_a);return[o.x,o.z]}
  g.warte.delete(id);let n=0;while([...K.M.values()].some(e=>e.n===n))n++;
  m={id,P,t,n,platz:BOOT[ART].sitz[n],k:d>3.4?1:0,d:.8,von:[p.x,p.y,p.z],r:new Ruder(C.S),s_:n%2?1:-1,zu:'ein',s,gilt};m.r.zeige(0);K.M.set(id,m);P.imBoot=1;if(m.k<1)C.S.ton.spiel('platsch_klein',.3,p)}
 m.s=s;m.gilt=gilt;const b=K.b,[a,z]=m.platz,o=b.ort(a,z,b.A.deck,_b);t.hocke=0;t.v=0;
 if(!q.boot&&m.zu==='ein'&&K.da(g.dir)&&Math.abs(K.v)<.3){
  // an Land: neben dem Bug, der auf dem Kies liegt
  const e=i%2?-1.1:1.1,v=b.ort(e,2.5,0,_c),h=b.ort(e,-2.5,0,_a),r=W.hoehe(v.x,v.z)>W.hoehe(h.x,h.z)?[v.x,v.z]:[h.x,h.z];
  m.zu='aus';m.k=0;m.d=kl(hyp(r[0]-o.x,r[1]-o.z)/2.9,.7,2);m.von=[o.x,o.y,o.z];m.nach=r;m.r.zeige(0)}
 m.k=Math.min(1,m.k+dt/m.d);const e=ss(m.k);
 if(m.zu==='aus'){
  const[x,y]=m.nach;p.x=m.von[0]+(x-m.von[0])*e;p.z=m.von[2]+(y-m.von[2])*e;const h=m.von[1]+(W.hoehe(x,y)-m.von[1])*e+Math.sin(PI*m.k)*.28;t.hoch=Math.max(0,h-W.hoehe(p.x,p.z));t.sitzH=null;t.g.rotation.x=t.g.rotation.z=0;
  if(m.k>=1){if(W.hoehe(x,y)<Q()){C.S.ton.spiel('platsch_klein',.35,p);W.ring(x,y,.8)}austritt(K,m)}
  return{yaw:Math.atan2(x-m.von[0],y-m.von[2]),pose:{},v:1.2}}
 const x=m.von[0]+(o.x-m.von[0])*e,zz=m.von[2]+(o.z-m.von[2])*e,y=m.von[1]+(o.y-m.von[1])*e+Math.sin(PI*m.k)*.25;p.x=x;p.z=zz;t.hoch=y-W.hoehe(x,zz);
 if(m.k<1)return{yaw:Math.atan2(o.x-m.von[0],o.z-m.von[2]),pose:{},v:1.6};
 const pose={},rege=Math.abs(K.v)>.25,ph=rege?(K.ph+.04*m.n)%1:.98,S_=m.s_;m.angelt=g.angelt&&!rege&&(m.n===1||g.n===1)?g.angelt:0;
 haltung(t,'sitz',pose,.30,m.angelt?.98:ph,S_,rege);
 if(m.angelt){const z=g.zupf||0;L.set(.10,.62+.02*Math.sin(C.J.t*1.3),.40);R.set(-.16,.66+.16*z,.42+.05*z);pose.brust=[.10-.10*z,-.10,0]}
 else{griff('paddel',ph,S_,-.62,_a,_c);(S_>0?R:L).copy(_a);(S_>0?L:R).copy(_c)}
 if(t.w)t.w.visible=false;
 return{yaw:b.yaw,pose,L,R,v:0}}

// ---------- Gruppen ----------
class Gruppe{
 constructor(key,w,o){Object.assign(this,{key,w,dir:1,n:1,K:[],warte:new Map,...o})}
 // so viele gehoeren in Boot k
 soll(k){return this.w.einzeln?Math.min(PLATZ,this.n):kl(this.n-k*PLATZ,0,PLATZ)}
 kahn(k,s){const w=this.w,n=w.bahnen[Math.min(k,w.bahnen.length-1)],u=(s-w.a)/(w.b-w.a)*n.laenge-this.dir*ABSTAND*k*(s>w.a&&s<w.b?1:0);return this.K[k]=new Kahn(this,k,u,this.dir)}
 weg(){for(const K of this.K)K?.weg();this.K=[]}}
const gruppe=(key,w,o)=>{let g=G.get(key);if(!g)G.set(key,g=new Gruppe(key,w,o));else Object.assign(g,o);return g};
const nahe=(b,d)=>{const c=C.S.K.C.position;return hyp(b.p.x-c.x,b.p.z-c.z)<d};
const sieht=b=>{const c=C.S.K.C,x=b.p.x-c.position.x,z=b.p.z-c.position.z,d=hyp(x,z);if(d>190)return false;c.getWorldDirection(_a);return d<30||(x*_a.x+z*_a.z)/(d*hyp(_a.x,_a.z)+1e-6)>.2};
// Eine Gruppe gibt es nicht mehr: ihre Boote bleiben liegen oder treiben fort, bis niemand hinsieht
// raub: Boot von Angreifern. Es bleibt Beute, auch wenn der Zug vorbei ist und kein offener Krieg herrscht
function verlasse(g){G.delete(g.key);for(const K of g.K)if(K){for(const m of[...K.M.values()])austritt(K,m);K.von=g.von;K.raub=g.key!=='besuch'&&g.key!=='fischer';K.alt=0;LEER.push(K)}g.K=[]}

// ---------- Fischer der Otter ----------
let FI=null,fiT=0;
const faengt=()=>{const h=C.S.Uhr.stunde;return h>6.4&&h<11.2||h>15.2&&h<19.4};
const friedlich=()=>C.St?.steht('otter')&&C.St.bez('clan','otter')>=TAL.feind;
function fischWeg(){
 if(WEG.has('fisch'))return WEG.get('fisch');let w=null;const A=stelle('otter');
 if(A){const l=A.liege.at(-1),LA=C.W.wegTal('otter',nase(l)),v=vor(l),P=rinne(v[1]-7,318);if(LA){const n=new Bahn([[l.x,l.z],v,...P]),a=LA.laenge,b=a+n.laenge;w={boot:1,einzeln:1,a,b,f:1,bahnen:[n],laenge:b,ort:s=>s<a?stelleAuf(LA,Math.max(0,s)):{...n.ort(s-a),boot:1}}}}
 WEG.set('fisch',w);return w}
function fischer(dt){
 const F=C.Fr,St=C.St,S=C.S,J=C.J;if(!F?.leute||!St)return;
 if(!FI){
  if((fiT-=dt)>0)return;fiT=2.5;
  if(!faengt()||!friedlich()||see.stark>.75||S.Orte.innen||C.v5().alarm)return;
  const w=fischWeg();if(!w)return;const n=w.bahnen[0];
  // irgendwo auf der Strecke, wo gerade niemand hinsieht, aber nah genug, dass man sie trifft
  const U=[];for(let u=50;u<n.laenge;u+=12){const o=n.ort(u),d=hyp(o.x-J.p.x,o.z-J.p.z);if(d<300&&d>70&&(d>190||F.ungesehen(o,150)))U.push(u)}
  if(!U.length)return;
  const besetzt=St.unterwegs(),v=C.v5(),
   // wer im Lager gerade zu sehen ist, kann nicht zugleich im Boot sitzen
   frei=d=>{if(!S.Ko.von(d.id))return true;const P=F.leute.von(d.id);return!!P&&P.heim===F.lager.otter&&!P.redend&&F.ungesehen(P.p,90)},
   L=St.leute('otter').filter(d=>istErwachsen(d)&&!d.tot&&d.leben>50&&d.id!==v.staemme.otter.anfuehrer&&!besetzt.has(d.id)&&!v.besuch?.leute.includes(d.id)&&v.gast?.id!==d.id&&frei(d)).sort((a,b)=>(a.amt==='kampf')-(b.amt==='kampf'));
  if(L.length<2||St.leute('otter').filter(istErwachsen).length<5)return;
  const m=Math.max(2,L.filter(d=>d.amt!=='kampf').length),i=Math.floor(S.Uhr.tag*7+S.Uhr.stunde/8)%m,wer=[L[i],L[(i+1)%m]],u=U[Math.random()*U.length|0],l=C.S.Orte.lager.otter;
  for(const d of wer){const P=F.leute.von(d.id);if(P)F.leute.weg(P)}
  FI={w,wer,P:[],u,stop:u,halt:zf(20,50),heim:new Heim(S,'see',{x:l.x,z:l.z,ort:n=>n,zelt:()=>'zelt1'}),weg:Math.random()<.5?-1:1,zT:2,fang:zf(14,34)};
  FI.g=gruppe('fischer',w,{n:2,von:'otter',dir:1,ziel:()=>FI?.stop??0});return}
 const f=FI,g=f.g;
 // beide Koerper holen; bis dahin gibt es kein Boot
 if(!f.da){
  for(const d of f.wer)if(!f.P.some(P=>P.d===d)){const o=f.w.bahnen[0].ort(f.u);if(sieht({p:o})){schluss();return}const P=F.leute.hole(d,f.heim,o.x,o.z,o.yaw);if(P){f.P.push(P);P.l0=P.huelle?.leben??0;P.marschiere({ort:s=>{const q=f.w.ort(s);return f.heimwaerts?{...q,yaw:q.yaw+PI}:q},s:f.w.a+f.u,seite:0,v:1.4,last:0,see:{key:'fischer',i:f.P.length-1,n:2}})}break}
  if(f.P.length===2)f.da=1;return}
 f.P=f.P.filter(P=>F.leute.von(P.name)===P&&!P.d.tot);if(!f.P.length){f.da=0;schluss();return}g.n=f.P.length;
 const K=g.K[0];if(!K)return;const fern=!nahe(K.b,340);
 if(fern||f.heimwaerts&&!sieht(K.b)&&f.P.every(P=>F.ungesehen(P.p,90))){schluss();return}
 // Feierabend, Unwetter, Streit oder ein Pfeil: nach Hause
 const boese=!friedlich()||f.P.some(P=>P.huelle&&P.huelle.leben<P.l0-1);if(boese)g.eilt=1;
 if(!f.heimwaerts&&(boese||!faengt()||see.stark>.85||C.v5().alarm)){f.heimwaerts=1;g.angelt=0;f.stop=0;g.dir=-1}
 if(f.heimwaerts){for(const P of f.P){const m=P.marschiert;if(!m)continue;if(P.imBoot)m.s=K.da(-1)?f.w.a-.5:f.w.a+K.u;else{m.s=Math.max(0,m.s-1.4*dt);if(m.s<=1.5)ubergib(P)}}return}
 for(const P of f.P)if(P.marschiert)P.marschiert.s=f.w.a+Math.max(.1,K.u);
 // von einer Stelle zur naechsten
 if(Math.abs(K.u-f.stop)<.6&&Math.abs(K.v)<.1){
  g.angelt=1;f.zT-=dt;g.zupf=Math.max(0,(g.zupf||0)-dt*2.2);if(f.zT<0){f.zT=zf(1.6,4);g.zupf=1}
  if((f.fang-=dt)<0&&nahe(K.b,90)){f.fang=zf(22,50);const o=K.b.ort(-1.15,.8,0,_a);S.ton.spiel('platsch',.35,o,1.3);S.P.spritzer(o.x,Q()+.05,o.z,.45);C.W.ring(o.x,o.z,1)}
  if((f.halt-=dt)<0){f.halt=zf(38,80);g.angelt=0;const n=f.w.bahnen[0].laenge;if(f.stop+f.weg*46>n-4||f.stop+f.weg*46<40)f.weg*=-1;f.stop=kl(f.stop+f.weg*zf(28,58),30,n-2)}}
 g.dir=1}
// im Lager angekommen: von nun an gehoeren sie wieder zum Alltag dort
function ubergib(P){
 const F=C.Fr,H=F.lager.otter;FI.P=FI.P.filter(q=>q!==P);if(!H||F.nah!==H){F.leute.weg(P);return}
 P.heim.menschen.delete(P.name);P.heim=H;H.menschen.set(P.name,P);P.ankommen(null)}
function schluss(){const f=FI;if(!f)return;FI=null;fiT=zf(20,60);for(const P of f.P)if(C.Fr.leute.von(P.name)===P)C.Fr.leute.weg(P);f.g.weg();G.delete('fischer');if(faden)faden.visible=false}
// die Leine vom Fischer ins Wasser
let faden=null;
function leine(){
 const K=FI?.g.K[0],m=K&&[...K.M.values()].find(m=>m.angelt&&m.k>=1&&!m.t.weit),da=m&&nahe(K.b,60);if(!da){if(faden)faden.visible=false;return}
 if(!faden){const f=new Form;f.rohr([v3(0,0,0),v3(0,0,1)],.0018,FARBE.sehne,4,{seg:4,sub:1,deckel:0});faden=mesh(f.geo(),C.S)}
 if(!faden.parent)C.S.K.D.add(faden);
 m.t.punkt('vDR',_a,.55);const o=K.b.ort(-1.15,m.platz[1]+.75,0,_b);o.y=Q()+C.W.welle(o.x,o.z)-.05;const d=_c.copy(o).sub(_a),l=d.length();faden.visible=true;faden.position.copy(_a);faden.quaternion.setFromUnitVectors(v3(0,0,1),d.divideScalar(l||1));faden.scale.set(1,1,l);faden.updateMatrixWorld(true)}
// Zuruf zu den Fischern: einmal am Tag ein Fisch, sonst Tausch von Boot zu Boot oder vom Ufer aus
const RUF=13;
function anruf(){
 const K=FI?.g.K[0],J=C.J;if(!FI?.da||FI.heimwaerts||!K||!friedlich()||J.ziel)return null;const x=K.b.p.x-J.p.x,z=K.b.p.z-J.p.z,d=hyp(x,z);if(d>RUF||d<.5)return null;
 if(Math.abs(dw(Math.atan2(-Math.sin(J.yaw),-Math.cos(J.yaw)),Math.atan2(x,z)))>.5+1.2/d)return null;
 return{art:'rufen',rang:20,wert:.4,text:tx('tun.ruf'),tu:()=>rufe(K)}}
function rufe(K){
 const v=C.v5(),s=v.see??={},tag=C.S.Uhr.tag,P=FI?.P[0];if(!P)return;C.S.ton.spiel('gemurmel',.6,K.b.p);for(const q of FI.P){q.gruss=1.6;q.achtet=14}
 if(s.fisch!==tag){s.fisch=tag;C.Lb.beute({fleisch:2});C.S.ton.spiel('fund',.5);C.meldung(tx('fisch',C.name(P.d)),'gut');C.sichern();return}
 if(C.St.handelGrund('otter',0)!=='rang'){C.Fr.tausch={s:'otter',id:P.d.id};C.blatt('fremdhandel');return}
 C.meldung(tx('gruss',C.name(P.d)),'')}

// ---------- Was die anderen Dateien fragen ----------
const API={
 // Weg eines Besuchs (fremdgast.js): im Boot geht es schneller voran als zu Fuss
 gastweg:von=>an&&von==='otter'?weg(von,GAST):null,
 // Weg eines Kriegszugs (regeln.js): so schnell wie zu Fuss
 raubweg:von=>an&&RAUB[von]?weg(von,1):null,
 // kommt dieser Zug uebers Wasser? Fest je Zug, der erste Ueberfall ueberhaupt kommt zu Fuss
 raubt(z){const v=C.v5(),n=(parseInt(String(z.id).slice(1))||0)*37+z.von.length*11+C.S.Uhr.tag*13;return!!v.letzterUeberfall&&(n%100)/100<(RAUB[z.von]||0)&&!!this.raubweg(z.von)},
 // jemand vom Teil fremde (fremdleute.js marsch); m: sein Fernweg mit see:{key,i,n}. true: versorgt, [x,z]: dorthin gehen, null: selbst gehen
 mensch(P,m,q,dt,pose,H){
  const w=m.see.w||FI?.w;if(!w)return null;const s=m.zurueck?m.zurueck-m.s:m.s,g=gruppe(m.see.key,w,{n:m.see.n,...m.see.dir?{dir:m.see.dir}:{},von:P.d.stamm}),r=fahrgast(g,P.name,m.see.i,P,P.t,s,q,dt,()=>P.F.von(P.name)===P&&P.marschiert===m,H.L,H.R);
  // wer aufs Einsteigen oder Anlegen wartet, dessen Weg haelt solange an
  m.halt=!!r&&(Array.isArray(r)||!q.boot);if(!r||Array.isArray(r))return r;
  P.yaw=r.yaw;P.vz=r.v;Object.assign(pose,r.pose);if(r.L)P.nutz.L=P.nutz.R=1;P.greif={};P.hoehe0=P.t.hoch;return true},
 // wie weit das Boot dieser Gruppe auf seinem Weg ist, in Metern des Wegs
 fortschritt(key){const g=G.get(key),K=g?.K[0];return K?g.w.a+K.u/K.n.laenge*(g.w.b-g.w.a):null},
 // Kaempfer auf dem Marsch (streiter.js)
 streiter(o,M,dt){
  const i=M.L.indexOf(o),r1=M.hin?1:-1,s=kl(M.s0-r1*i*1.9,0,M.z.strecke),q=M.weg.ort(s),g=gruppe(M.z.id,M.weg,{n:M.z.leute.length,dir:r1,von:M.z.von});
  o.hL??=new V;o.hR??=new V;const r=fahrgast(g,o.id,i,o,o.t,g.K[Math.min(1,i/PLATZ|0)]?.M.has(o.id)?M.s0:s,q,dt,()=>o.zu==='marsch'&&o.zug===M&&C.Kr.L.get(o.id)===o,o.hL,o.hR);
  if(!r||Array.isArray(r))return r;o.K.art==='bereit'&&o.locker();o.yaw=r.yaw;o.vz=0;o.t.v=0;o.t.pose=r.pose;o.t.hand??={};o.t.hand.L=r.L||null;o.t.hand.R=r.R||null;o.t.g.rotation.y=r.yaw;return true},
 // Schlaegerei auf dem Wasser: von nun an geht der Zug zu Fuss, die Boote treiben herrenlos
 springtAus(z,p){
  if(!z.wasser)return;const St=C.St,w=St.weg(z.von,z.ziel),g=G.get(z.id);let b=0,bd=1e9;for(let q=0;q<w.laenge;q+=6){const o=w.ort(q),d=hyp(o.x-p.x,o.z-p.z);if(d<bd){bd=d;b=q}}
  delete z.wasser;z.strecke=w.laenge;z.s=b;if(g)verlasse(g)},
 aufWasser:(w,s)=>!!w?.boot&&s>w.a&&s<w.b,
 // wer gerade fischt, fehlt im Lager
 fort:id=>!!FI?.wer.some(d=>d.id===id),
 anruf};

export const seefahrer={name:'seefahrer',G:()=>G,LEER:()=>LEER,FI:()=>FI,weg5:weg,stelle5:stelle,fisch5:()=>{fiT=0},fischWeg5:fischWeg,
 bereit(ctx){C=ctx;C.W.seefahrer=API},
 // die Wasserwege gleich beim Laden suchen, mitten im Spiel waere das ein Ruckler von 35 ms
 auf(){an=true;ORT_.clear();WEG.clear();fiT=4;LEER=[];for(const s in RAUB)if(C.St.steht(s))weg(s,1);weg('otter',GAST);fischWeg()},
 ab(){this.leere();an=false},
 leere(){if(FI&&C.Fr?.leute)schluss();FI=null;for(const g of G.values())g.weg();G.clear();for(const K of LEER)K.weg();LEER=[];if(faden){faden.parent?.remove(faden);faden=null}},
 zeit(h,sprung){if(!an||!sprung)return;if(FI)schluss();for(const g of G.values())g.weg();G.clear();for(const K of[...LEER])if(!sieht(K.b)){K.weg();LEER=LEER.filter(q=>q!==K)}},
 schritt(dt){
  if(!an)return;fischer(dt);
  for(const g of[...G.values()])for(const K of g.K)if(K){for(const m of[...K.M.values()])if(!m.gilt())austritt(K,m);const n=nahe(K.b,SICHT);K.b.zeige(n);K.schritt(dt,n)}
  for(const K of LEER){const n=nahe(K.b,SICHT);K.b.zeige(n);K.treibt(dt,n)}},
 bild(){
  if(!an)return;
  for(const g of G.values())for(const K of g.K)if(K)for(const m of K.M.values()){
   const da=m.k>=1&&m.zu==='ein'&&!m.t.weit&&!m.t.fall;if(!da){m.r.zeige(0);continue}
   const b=K.b,t=m.t,o=b.ort(m.platz[0],m.platz[1],b.A.deck,_a);t.g.position.copy(o);t.g.rotation.set(-b.nick,b.yaw,b.roll);t.g.updateMatrixWorld(true);
   const n=nahe(b,170)&&!m.angelt;m.r.zeige(n,'paddel');if(n)m.r.bild(t,m.s_,b.yaw)}
  leine()},
 selten(){
  if(!an)return;const v=C.v5(),St=C.St,B=stelle('clan');
  // Gruppen, die es nicht mehr gibt
  for(const g of[...G.values()]){if(g.key==='fischer')continue;
   // der Haendler mit dem Boot (haendler.js): es liegt am Ufer, solange er im Lager ist
   if(g.key==='haendler'){if(C.Hd?.boot()==null&&g.K.every(K=>!K||!sieht(K.b))){g.weg();G.delete('haendler')}continue}
   const lebt=g.key==='besuch'?!!v.besuch:v.zuege.some(z=>z.id===g.key&&z.wasser);if(!lebt)verlasse(g)}
  // Besuch, der ungesehen davon ist, hat sein Boot mitgenommen
  {const g=G.get('besuch');if(g&&(!v.besuch||v.besuch.fort)&&g.K.every(K=>!K||!K.M.size&&!sieht(K.b))&&![...C.Fr.gaeste.L.values()].some(e=>e.P&&e.w===g.w)){g.weg();G.delete('besuch')}}
  LEER=LEER.filter(K=>{K.alt+=.5;if(K.b.fremd&&!sieht(K.b)&&!K.raub&&!St.feind('clan',K.von)&&St.steht(K.von)){K.weg();return false}const w=hyp(K.b.p.x-C.J.p.x,K.b.p.z-C.J.p.z);if(K.b.fremd&&(w>230||K.alt>240)&&!sieht(K.b)){K.weg();return false}return K.b.fremd});
  if(!B||!nahe({p:B},SICHT))return;
  // Sie sind schon an Land (geladen, dazugekommen): ihr Boot liegt am Ufer
  const liegt=(key,w,n)=>{const g=gruppe(key,w,{n,von:key==='haendler'?'fahrende':key==='besuch'?v.besuch.von:v.zuege.find(z=>z.id===key).von});for(let k=0;k<(w.einzeln?1:Math.ceil(n/PLATZ));k++)if(!g.K[k])g.K[k]=new Kahn(g,k,1e9,1)};
  if(C.Hd?.boot()==='da'&&!G.get('haendler')?.K[0]){const w=weg('otter',GAST);if(w)liegt('haendler',w,1)}
  const b=v.besuch;if(b?.von==='otter'&&b.art==='handel'&&!b.fort&&!G.get('besuch')?.K[0]){const w=weg('otter',GAST);if(w&&w.laenge-(b.an-St.jetzt)*70*1.45>w.b+4)liegt('besuch',w,b.leute.length)}
  for(const z of v.zuege)if(z.wasser&&z.ziel==='clan'&&!G.get(z.id)?.K[0]){const w=weg(z.von,1),s=z.zu==='kampf'?1e9:z.zu==='heim'?z.s-(St.jetzt-z.um)*TAL.tempo*TAL.heimwaerts:-1;if(w&&s>w.b+4)liegt(z.id,w,z.leute.length)}},
 suchRang:20,
 suche(p){
  if(!an||drinnen(p)||C.J.reitet)return null;const r=anruf();if(r)return r;
  // herrenlose Boote gehoeren dem, der sie nimmt
  for(const K of LEER)if(K.b.fremd&&K.b.abstand(p.x,p.z)<1.5&&K.von&&(K.raub||C.St.feind('clan',K.von)||!C.St.steht(K.von)))return C.W.boot.kann()?{art:'boot',rang:21,halten:.8,text:tx('tun.nimm'),tu:()=>{C.W.boot.erbeute(K.b);LEER=LEER.filter(q=>q!==K);C.S.ton.spiel('erfolg',.7);C.meldung(tx('beute',C.t('v5.staemme.name.'+K.von)),'gut');C.sichern()}}:null;
  return null}};
