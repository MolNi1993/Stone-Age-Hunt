// Wege: feines Raster um ein Lager und Fernwege durch das ganze Tal. Ohne three.js, laeuft auch in node
import {hoeheIn,PLAETZE,EIGEN,RAND} from './plaetze.js';
const kl=(x,a,b)=>Math.max(a,Math.min(b,x));

// Warteschlange nach Kosten
class Halde{
 constructor(){this.k=[];this.f=[]}
 get leer(){return!this.k.length}
 rein(k,f){const K=this.k,F=this.f;let i=K.length;K.push(k);F.push(f);
  while(i){const p=(i-1)>>1;if(F[p]<=f)break;K[i]=K[p];F[i]=F[p];i=p}
  K[i]=k;F[i]=f}
 raus(){const K=this.k,F=this.f,o=K[0],k=K.pop(),f=F.pop(),n=K.length;
  if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&F[c+1]<F[c])c++;if(f<=F[c])break;K[i]=K[c];F[i]=F[c];i=c}K[i]=k;F[i]=f}
  return o}}
const DX=[1,-1,0,0,1,1,-1,-1],DZ=[0,0,1,-1,1,-1,1,-1];

// kuerzester Weg im Raster n x n; preis(k): 0 gesperrt, sonst Kosten je Schritt. Liefert Nummern oder null
export function suche(n,s,z,preis){
 const g=new Float32Array(n*n).fill(1e9),v=new Int32Array(n*n).fill(-1),H=new Halde,zx=z%n,zz=z/n|0;
 const rest=k=>{const a=Math.abs(k%n-zx),b=Math.abs((k/n|0)-zz);return Math.max(a,b)+.414*Math.min(a,b)};
 g[s]=0;H.rein(s,rest(s));
 while(!H.leer){
  const k=H.raus();
  if(k===z){const P=[];for(let q=z;q!==-1;q=v[q])P.push(q);return P.reverse()}
  if(g[k]<0)continue;
  const x=k%n,y=k/n|0,gk=g[k];g[k]=-1;
  for(let q=0;q<8;q++){
   const X=x+DX[q],Y=y+DZ[q];if(X<0||Y<0||X>=n||Y>=n)continue;
   const m=Y*n+X,p=preis(m);if(!p||g[m]<0)continue;
   if(q>3&&(!preis(y*n+X)||!preis(Y*n+x)))continue;
   const c=gk+(q>3?1.414:1)*p;if(c<g[m]-1e-4){g[m]=c;v[m]=k;H.rein(m,c+rest(m))}}}
 return null}

// ---------- Lager: Raster zu einem halben Meter, Mittelpunkt frei waehlbar ----------
// mehr(sp): traegt weitere Hindernisse ein, sp(x,z,r) in Weltkoordinaten (Beete, Sitze)
export class LagerWege{
 constructor(W,{x=W.lager[0],z=W.lager[1],seite=54,mehr=null}={}){
  this.W=W;this.x=x;this.z_=z;this.h=.5;this.seite=seite;this.n=Math.round(seite/this.h);this.mehr=mehr;
  this.x0=x-seite/2;this.z0=z-seite/2;this.baue()}
 baue(){
  const{W,n,h}=this,F=this.F=new Uint8Array(n*n),R=n*h*.75;
  const sp=(x,z,r)=>{
   const i0=Math.max(0,Math.floor((x-r-this.x0)/h)),i1=Math.min(n-1,Math.ceil((x+r-this.x0)/h));
   const j0=Math.max(0,Math.floor((z-r-this.z0)/h)),j1=Math.min(n-1,Math.ceil((z+r-this.z0)/h));
   for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)if(Math.hypot(this.x0+(i+.5)*h-x,this.z0+(j+.5)*h-z)<r)F[j*n+i]=1};
  for(const q of W.sperren||[])if(!q.pers&&!q.torw&&Math.hypot(q[0]-this.x,q[1]-this.z_)<R+q[2])sp(q[0],q[1],q[2]+.12);
  W.stamm(this.x,this.z_,R,(x,z,r)=>sp(x,z,r+.35));
  W.felsNah(this.x,this.z_,R,q=>{if(q.r>.55)sp(q.x,q.z,q.r*.74+.3)});
  // tiefes Wasser
  for(let j=0;j<n;j+=2)for(let i=0;i<n;i+=2)if(W.hoehe(this.x0+(i+1)*h,this.z0+(j+1)*h)<-.7)F[j*n+i]=F[j*n+i+1]=F[(j+1)*n+i]=F[(j+1)*n+i+1]=1;
  this.mehr?.(sp)}
 z(x,z){return[kl(Math.floor((x-this.x0)/this.h),0,this.n-1),kl(Math.floor((z-this.z0)/this.h),0,this.n-1)]}
 in(x,z){return x>this.x0+1&&z>this.z0+1&&x<this.x0+this.n*this.h-1&&z<this.z0+this.n*this.h-1}
 frei(i,j){
  if(!this.F[j*this.n+i])return[i,j];
  for(let r=1;r<9;r++){let b=null,bd=99;
   for(let a=-r;a<=r;a++)for(let c=-r;c<=r;c++){if(Math.max(Math.abs(a),Math.abs(c))!==r)continue;
    const x=i+a,y=j+c;if(x<0||y<0||x>=this.n||y>=this.n||this.F[y*this.n+x])continue;
    const d=Math.hypot(a,c);if(d<bd){bd=d;b=[x,y]}}
   if(b)return b}
  return[i,j]}
 sicht(a,b){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L*2.5);
  for(let k=0;k<=n;k++){const t=k/n,i=Math.round(a[0]+(b[0]-a[0])*t),j=Math.round(a[1]+(b[1]-a[1])*t);if(this.F[j*this.n+i])return false}
  return true}
 // Wegpunkte von a nach b in Weltkoordinaten, der letzte ist das Ziel. leute: [{x,z}], um die der Weg herumfuehrt
 suche(ax,az,bx,bz,leute=null){
  if(leute?.length){
   const F=this.F,{n,h}=this;this.F=F.slice();
   for(const p of leute){const[i,j]=this.z(p.x,p.z);
    for(let y=Math.max(0,j-2);y<=Math.min(n-1,j+2);y++)for(let x=Math.max(0,i-2);x<=Math.min(n-1,i+2);x++)if(Math.hypot(this.x0+(x+.5)*h-p.x,this.z0+(y+.5)*h-p.z)<.8)this.F[y*n+x]=1}
   const o=this.suche(ax,az,bx,bz);this.F=F;return o}
  const n=this.n,a=this.frei(...this.z(ax,az)),b=this.frei(...this.z(bx,bz)),s=a[1]*n+a[0],z=b[1]*n+b[0];
  if(s===z)return[[bx,bz]];
  const F=this.F,L=suche(n,s,z,k=>F[k]?0:1);if(!L)return[[bx,bz]];
  const P=L.map(k=>[k%n,k/n|0]),o=[];let i=0;
  while(i<P.length-1){let j=P.length-1;while(j>i+1&&!this.sicht(P[i],P[j]))j--;o.push([this.x0+(P[j][0]+.5)*this.h,this.z0+(P[j][1]+.5)*this.h]);i=j}
  o[o.length-1]=[bx,bz];return o}}

// ---------- Tal: Raster zu vier Metern ----------
const S=4,M=RAND*2/S,TIEF=-.72,STEIL=.70;
// Punkt vor dem Eingang eines Platzes
export const vorTor=(p,d=p.stamm?18:9)=>[p.x+Math.sin(p.tor)*d,p.z+Math.cos(p.tor)*d];
export class TalWege{
 // H: innere Hoehenkarte, b: Baumliste {n,x,z,s,weg?}, steine: [[x,z,r],...]
 constructor(H,b,steine=[]){
  this.H=H;this.gemerkt=new Map;this.ringe={clan:22.5};// Lager der Spieler: so weit reicht ihr Ring
  this.orte={clan:EIGEN};for(const p of PLAETZE)this.orte[p.id]=p;
  // Hindernisse in Zellen zu 8 m
  this.zell=new Map;
  const rein=(x,z,r)=>{const k=Math.floor(x/8)*4096+Math.floor(z/8);let a=this.zell.get(k);if(!a)this.zell.set(k,a=[]);a.push(x,z,r)};
  const holz=new Uint8Array(M*M);
  for(let i=0;i<b.n;i++){if(b.weg?.[i])continue;rein(b.x[i],b.z[i],.19*b.s[i]+.04);
   const c=Math.floor((b.x[i]+RAND)/S),d=Math.floor((b.z[i]+RAND)/S);if(c>=0&&d>=0&&c<M&&d<M)holz[d*M+c]++}
  for(const[x,z,r]of steine)if(r>.55)rein(x,z,r*.74);
  const P=this.preis=new Float32Array(M*M);
  for(let j=0;j<M;j++)for(let i=0;i<M;i++){
   const x=this.mitte(i),z=this.mitte(j),h=hoeheIn(H,x,z),ny=this.neigung(x,z);
   P[j*M+i]=h<TIEF||ny<STEIL?0:(h<-.05?3.2:1)*(ny<.86?2.4:ny<.95?1.25:1)*(1+.4*holz[j*M+i])}}
 // ein Lager ist gewachsen: Wege enden vor dem neuen Ring. Ohne r gibt es dort keinen mehr
 groesse(r,id='clan'){if(r!==this.ringe[id]){this.ringe[id]=r;this.gemerkt.clear()}}
 mitte(i){return(i+.5)*S-RAND}
 zelle(x,z){return kl(Math.floor((z+RAND)/S),0,M-1)*M+kl(Math.floor((x+RAND)/S),0,M-1)}
 neigung(x,z){const H=this.H,a=hoeheIn(H,x-1.5,z)-hoeheIn(H,x+1.5,z),b=hoeheIn(H,x,z-1.5)-hoeheIn(H,x,z+1.5);return 3/Math.hypot(a,3,b)}
 // kommt man geradewegs von a nach b? Prueft jeden Meter Wasser, Hang und Staemme
 gerade(ax,az,bx,bz){
  const L=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.ceil(L));
  for(let k=0;k<=n;k++){const t=k/n,x=ax+(bx-ax)*t,z=az+(bz-az)*t;
   if(hoeheIn(this.H,x,z)<TIEF||this.neigung(x,z)<STEIL||this.stoert(x,z,.5))return false}
  return true}
 stoert(x,z,r){
  for(let i=Math.floor((x-2)/8);i<=Math.floor((x+2)/8);i++)for(let j=Math.floor((z-2)/8);j<=Math.floor((z+2)/8);j++){
   const a=this.zell.get(i*4096+j);if(a)for(let q=0;q<a.length;q+=3)if(Math.hypot(a[q]-x,a[q+1]-z)<a[q+2]+r)return[a[q],a[q+1],a[q+2]]}
  return false}
 // naechste begehbare Zelle
 nahe(k){if(this.preis[k])return k;const x=k%M,z=k/M|0;
  for(let r=1;r<14;r++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){if(Math.max(Math.abs(a),Math.abs(b))!==r)continue;const X=x+a,Z=z+b;if(X>=0&&Z>=0&&X<M&&Z<M&&this.preis[Z*M+X])return Z*M+X}
  return k}
 // a, b: Kennung eines Platzes oder [x,z]. Liefert {p:[[x,z],...],laenge} oder null, wenn kein Weg fuehrt
 weg(a,b){
  const fest=typeof a==='string'&&typeof b==='string',kn=a+'|'+b;
  if(fest&&this.gemerkt.has(kn))return this.gemerkt.get(kn);
  let r;
  if(fest&&this.gemerkt.has(b+'|'+a)){const q=this.gemerkt.get(b+'|'+a);r=q&&{p:[...q.p].reverse(),laenge:q.laenge}}
  else{
   // Das Lager eines Spielers kann eine Palisade haben: der Weg fuehrt um den Ring herum und das letzte Stueck gerade durch das Tor
   const O=this.orte,R=this.ringe,ort=q=>R[q]?vorTor(O[q],R[q]+11):typeof q==='string'?vorTor(O[q]):q,vor=q=>R[q]?[vorTor(O[q],Math.max(18,R[q]-4.5))]:[];
   r=this.rechne(ort(a),ort(b));
   if(r&&(R[a]||R[b])){const v=vor(a),w=vor(b);r={p:[...v,...r.p,...w],laenge:r.laenge+15.5*(v.length+w.length)}}
   r??=this.rechne(typeof a==='string'?vorTor(this.orte[a]):a,typeof b==='string'?vorTor(this.orte[b]):b)}
  if(fest)this.gemerkt.set(kn,r);
  return r}
 rechne(a,b){
  // fremde Lager umgehen, ausser man startet oder endet dort
  const meide=Object.values(this.orte).filter(o=>o.stamm&&[a,b].every(q=>Math.hypot(q[0]-o.x,q[1]-o.z)>o.weit+2));
  const P=this.preis,frei=k=>{if(!P[k])return 0;const x=this.mitte(k%M),z=this.mitte(k/M|0);for(const o of meide)if(Math.abs(x-o.x)<30&&Math.hypot(x-o.x,z-o.z)<30)return 0;return P[k]};
  const L=suche(M,this.nahe(this.zelle(...a)),this.nahe(this.zelle(...b)),frei);if(!L)return null;
  const Q=L.map(k=>[this.mitte(k%M),this.mitte(k/M|0)]);Q[0]=[...a];if(Q.length>1)Q[Q.length-1]=[...b];else Q.push([...b]);
  // Liegt eine Zellenmitte an einem Stamm oder Felsen, rueckt der Punkt quer zum Weg daneben, alle auf dieselbe Seite; sonst fuehrte der Weg hindurch
  for(let k=1,alt=null,s=1,R=Q.map(q=>q);k<Q.length-1;k++){const[x,z]=R[k],o=this.stoert(x,z,.5);if(!o){alt=null;continue}
   const dx=R[k+1][0]-R[k-1][0],dz=R[k+1][1]-R[k-1][1],l=Math.hypot(dx,dz)||1,nx=-dz/l,nz=dx/l,q=(x-o[0])*nx+(z-o[1])*nz;
   if(!alt||alt[0]!==o[0]||alt[1]!==o[1])s=q<0?-1:1;alt=o;
   for(const v of[s,-s]){const w=v*(o[2]+.75)-q,X=x+nx*w,Z=z+nz*w;if(!this.stoert(X,Z,.55)&&hoeheIn(this.H,X,Z)>=TIEF){Q[k]=[X,Z];break}}}
  const kosten=(i,j)=>{let s=0;for(let k=i;k<=j;k++)s=Math.max(s,P[L[k]]);return s};
  // Zacken glaetten, aber nie auf teureren Boden (Wasser, Hang) abkuerzen
  const o=[Q[0]];let i=0;
  while(i<Q.length-1){let j=Math.min(Q.length-1,i+14);
   for(;j>i+1;j--){if(!this.gerade(...Q[i],...Q[j]))continue;
    const m=kosten(i,j)*1.05,n=Math.hypot(Q[j][0]-Q[i][0],Q[j][1]-Q[i][1])/3|0;let gut=true;
    for(let k=1;k<n&&gut;k++){const t=k/n;gut=(P[this.zelle(Q[i][0]+(Q[j][0]-Q[i][0])*t,Q[i][1]+(Q[j][1]-Q[i][1])*t)]||9)<=m}
    if(gut)break}
   this.anfuegen(o,Q[j]);i=j}
  let l=0;for(let k=1;k<o.length;k++)l+=Math.hypot(o[k][0]-o[k-1][0],o[k][1]-o[k-1][1]);
  return{p:o,laenge:l}}
 // haengt q an; steht ein Stamm im Weg, geht es ueber einen Punkt daneben
 anfuegen(o,q){
  const p=o[o.length-1];
  if(!this.gerade(...p,...q)){
   const dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz)||1;
   suche:for(const w of[.9,1.6,2.4,3.4,4.6])for(const t of[.5,.3,.7,.1,.9])for(const s of[1,-1]){
    const m=[p[0]+dx*t-dz/l*w*s,p[1]+dz*t+dx/l*w*s];
    if(this.gerade(...p,...m)&&this.gerade(...m,...q)){o.push(m);break suche}}}
  o.push(q)}}
// Stelle nach s Metern auf einem Weg {x,z,yaw,ende}: fuer Zuege, die nur gerechnet werden
export function stelleAuf(weg,s){
 const p=weg.p;let i=1;
 for(;i<p.length;i++){const dx=p[i][0]-p[i-1][0],dz=p[i][1]-p[i-1][1],l=Math.hypot(dx,dz);
  if(s<=l||i===p.length-1){const t=l?kl(s/l,0,1):1;return{x:p[i-1][0]+dx*t,z:p[i-1][1]+dz*t,yaw:Math.atan2(dx,dz),i,ende:i===p.length-1&&s>=l}}
  s-=l}
 return{x:p[0][0],z:p[0][1],yaw:0,i:0,ende:true}}
