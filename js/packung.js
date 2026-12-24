// Kompaktes Format fuer Tiere, Modelle und Gelaende.
// Derselbe Code liest (Ein) und schreibt (Aus): gespeichert werden nur Abweichungen von der Vorhersage.
const uz=v=>v>>>1^-(v&1);
class Strom{constructor(a){this.a=a;this.i=0;this.h=null}
 b(){return this.a[this.i++]}
 s(p){return p+uz(this.a[this.i++])&255}
 w(p){const h=this.h;return p+uz(this.a[this.i++]|h.a[h.i++]<<8)<<16>>16}}
export class Ein{
 constructor(b,l){this.k={};let o=0;for(const[k,n]of l){this.k[k]=new Strom(new Uint8Array(b,o,n));o+=n}for(const k in this.k)this.k[k].h=this.k[k+'_']}
 st(k){return this.k[k]??=new Strom(new Uint8Array(0))}
 b(k){return this.k[k].b()}
 s(k,p){return this.k[k].s(p)}
 w(k,p){return this.k[k].w(p)}}

// ---------- Dreiecke: Nachbarschaft ueber offene Kanten ----------
export const FENSTER=64;
export class Kanten{constructor(){this.e=[]}
 plus(a,b,d){this.e.push([a,b,d]);if(this.e.length>FENSTER)this.e.shift()}
 weg(a,b){const e=this.e;for(let i=e.length-1;i>=0;i--)if(e[i][0]===a&&e[i][1]===b){e.splice(i,1);return}}
 ort(c){const e=this.e;for(let i=e.length-1;i>=0;i--)if(e[i][0]===c)return e.length-1-i;return-1}
 fertig(a,b,c,ganz){this.weg(b,c);this.weg(c,a);if(ganz){this.weg(a,b);this.plus(b,a,c)}this.plus(a,c,b);this.plus(c,b,a)}}
export function netz(X,nt){const I=new Uint32Array(nt*3),A=[],B=[],D=[],K=new Kanten;let nv=0;
 const EC=X.st('ec'),EK=X.st('ek'),EL=X.st('el'),EH=X.st('eh'),EX=X.st('ex');const punkt=(a,b,d)=>{const c=EC.b();if(!c){A.push(a);B.push(b);D.push(d);return nv++}if(c<=FENSTER)return K.e[K.e.length-c][0];return nv-1-(EL.b()|EH.b()<<8|EX.b()<<16)};
 for(let t=0;t<nt;t++){const k=EK.b();let a,b,c;if(k<FENSTER){const j=K.e.length-1-k,e=K.e[j];K.e.splice(j,1);a=e[0];b=e[1];c=punkt(a,b,e[2]);K.fertig(a,b,c,0)}
  else{a=punkt(nv-1,-1,-1);b=punkt(a,-1,-1);c=punkt(a,b,-1);K.fertig(a,b,c,1)}I[t*3]=a;I[t*3+1]=b;I[t*3+2]=c}
 return{I,nv,A,B,D}}

// ---------- Eigenschaften je Punkt ----------
const reihe=(X,k,n)=>Array.from({length:n},(_,c)=>X.st(k+c));
// L = Liste der zu lesenden Punkte, g = Netz, Z = Ziel, Q = Quelle (nur beim Schreiben)
export function lage(X,k,g,L,Z,n,Q){const K=reihe(X,k,n);for(const v of L){const a=g.A[v],b=g.B[v],d=g.D[v];for(let c=0;c<n;c++){const p=a<0?0:b<0?Z[a*n+c]:d<0?Z[a*n+c]+Z[b*n+c]>>1:Z[a*n+c]+Z[b*n+c]-Z[d*n+c];Z[v*n+c]=K[c].w(p,Q&&Q[v*n+c])}}}
export function schmal(X,k,g,L,Z,n,Q){const K=reihe(X,k,n);for(const v of L){const a=g.A[v],b=g.B[v];for(let c=0;c<n;c++){const p=a<0?0:b<0?Z[a*n+c]:Z[a*n+c]+Z[b*n+c]>>1;Z[v*n+c]=K[c].s(p,Q&&Q[v*n+c])}}}
export function okt(x,y,z,H){const s=Math.abs(x)+Math.abs(y)+Math.abs(z)||1;x/=s;y/=s;if(z<0){const u=(1-Math.abs(y))*(x<0?-1:1);y=(1-Math.abs(x))*(y<0?-1:1);x=u}return[Math.round(x*H)+H,Math.round(y*H)+H]}
export function vonOkt(u,v,H,o,i){let x=(u-H)/H,y=(v-H)/H;const z=1-Math.abs(x)-Math.abs(y);if(z<0){const u=(1-Math.abs(y))*(x<0?-1:1);y=(1-Math.abs(x))*(y<0?-1:1);x=u}const l=Math.sqrt(x*x+y*y+z*z);o[i]=x/l;o[i+1]=y/l;o[i+2]=z/l}
export function richtung(X,k,g,L,Z,H,Q){const K=reihe(X,k,2);for(const v of L){const a=g.A[v]*3,b=g.B[v]*3;let p=[H,H];if(b>=0)p=okt(Z[a]+Z[b],Z[a+1]+Z[b+1],Z[a+2]+Z[b+2],H);else if(a>=0)p=okt(Z[a],Z[a+1],Z[a+2],H);const q=Q&&okt(Q[v*3],Q[v*3+1],Q[v*3+2],H);vonOkt(K[0].s(p[0],q&&q[0]),K[1].s(p[1],q&&q[1]),H,Z,v*3)}}
// Knochen und Gewichte: Plaetze folgen dem Nachbarpunkt
export function gewichte(X,g,L,BI,BW,qi,qw){const KI=X.st('bi'),KW=X.st('bw');for(const v of L){const a=g.A[v],b=g.B[v];let R=null;if(qi){R=[-1,-1,-1,-1];const r=[];for(let c=0;c<4;c++){if(!qw[v*4+c])continue;let j=-1;if(a>=0)for(let d=0;d<4;d++)if(R[d]<0&&BI[a*4+d]===qi[v*4+c]&&BW[a*4+d])j=d;if(j<0)r.push(c);else R[j]=c}for(const c of r)R[R.findIndex((q,d)=>q<0&&(a<0||!BW[a*4+d]))<0?R.indexOf(-1):R.findIndex((q,d)=>q<0&&(a<0||!BW[a*4+d]))]=c}
  for(let c=0;c<4;c++){const ia=a<0?0:BI[a*4+c],wa=a<0?0:BW[a*4+c],o=R&&R[c];const i=BI[v*4+c]=KI.s(ia,R&&(o<0?ia:qi[v*4+o]));const p=b>=0&&BI[b*4+c]===i&&ia===i?wa+BW[b*4+c]>>1:i===ia?wa:0;BW[v*4+c]=KW.s(p,R&&(o<0?0:qw[v*4+o]))}}}
// Gewichte in 1/64 zurueck auf Summe 255, groesstes zuerst
export function gewichtAus(BI,BW,v,bi,bw,o){const r=[0,1,2,3].sort((a,b)=>BW[v*4+b]-BW[v*4+a]);let s=0;for(let c=1;c<4;c++){const w=BW[v*4+r[c]]*4;bw[o*4+c]=w;bi[o*4+c]=w?BI[v*4+r[c]]:0;s+=w}bw[o*4]=255-s;bi[o*4]=BI[v*4+r[0]]}

// ---------- Tiere ----------
export const TEILE=['haut','mensch','hart'],HN=127,HF=63;
export function teil(X,t,m,l,pool,Q){// m={nt,ne,q,f}
 const g=Q?Q.g:netz(X,m.nt),n=g.nv,Z={n,I:g.I,P:new Int32Array(n*3),N:new Float32Array(n*3),F:new Float32Array(n*3),C:new Uint8Array(n*3),W:new Uint8Array(n*3),BI:new Uint8Array(n*4),BW:new Uint8Array(n*4),U:t==='mensch'?new Int32Array(n*2):null};
 let L=[];if(l){let r=0;for(let v=0;v<n;v++){const s=X.s('rn',0,Q&&(Q.ref[v]<0?1:0));if(s){L.push(v);continue}r=X.w('ro',r,Q&&Q.ref[v])&65535;for(const[k,c]of[['P',3],['N',3],['F',3],['C',3],['W',3],['BI',4],['BW',4],['U',2]])if(Z[k])for(let j=0;j<c;j++)Z[k][v*c+j]=pool[k][r*c+j]}}else for(let v=0;v<n;v++)L.push(v);
 lage(X,'p',g,L,Z.P,3,Q&&Q.P);richtung(X,'n',g,L,Z.N,HN,Q&&Q.N);if(m.f)richtung(X,'f',g,L,Z.F,HF,Q&&Q.F);schmal(X,'c',g,L,Z.C,3,Q&&Q.C);schmal(X,'m',g,L,Z.W,3,Q&&Q.W);if(Z.U)lage(X,'u',g,L,Z.U,2,Q&&Q.U);gewichte(X,g,L,Z.BI,Z.BW,Q&&Q.BI,Q&&Q.BW);
 if(l)for(const k of['P','N','F','C','W','BI','BW','U'])if(Z[k]){const c=k==='BI'||k==='BW'?4:k==='U'?2:3,o=pool[k],q=new o.constructor(o.length+L.length*c);q.set(o);L.forEach((v,i)=>{for(let j=0;j<c;j++)q[o.length+i*c+j]=Z[k][v*c+j]});pool[k]=q}
 return Z}
const r8=v=>Math.round(v*127);
export function teilAus(Z,m){const n=Z.n,q={n,ni:Z.I.length,p:new Int16Array(n*4),no:new Int8Array(n*4),c:new Uint8Array(n*4),f:new Int8Array(n*4),bi:new Uint8Array(n*4),bw:new Uint8Array(n*4),I:Z.I};if(Z.U)q.u=new Uint16Array(n*2);
 for(let i=0;i<n;i++){for(let k=0;k<3;k++){q.p[i*4+k]=Math.max(-32767,Math.min(32767,Z.P[i*3+k]*m.q));q.no[i*4+k]=r8(Z.N[i*3+k]);q.c[i*4+k]=Math.min(255,Z.C[i*3+k]*m.cq);if(m.f)q.f[i*4+k]=r8(Z.F[i*3+k])}q.p[i*4+3]=Math.min(32767,Z.W[i*3]*129);q.no[i*4+3]=Math.min(127,Z.W[i*3+1]*4);q.c[i*4+3]=Z.W[i*3+2];gewichtAus(Z.BI,Z.BW,i,q.bi,q.bw,i);if(Z.U){q.u[i*2]=Math.min(65535,Z.U[i*2]*8);q.u[i*2+1]=Math.min(65535,Z.U[i*2+1]*8)}}return q}

// ---------- Fell: jedes Bueschel haengt an einem Hautpunkt ----------
const norm=(x,y,z)=>{const l=Math.sqrt(x*x+y*y+z*z)||1;return[x/l,y/l,z/l]},kreuz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],pkt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export function rahmen(H,v){const n=[H.N[v*3],H.N[v*3+1],H.N[v*3+2]],f=[H.F[v*3],H.F[v*3+1],H.F[v*3+2]];let d=pkt(n,f),t=[f[0]-n[0]*d,f[1]-n[1]*d,f[2]-n[2]*d];if(pkt(t,t)<.02)t=kreuz(n,Math.abs(n[1])<.9?[0,1,0]:[1,0,0]);t=norm(...t);return[n,t,kreuz(n,t)]}
const loc=(F,x)=>[pkt(F[0],x),pkt(F[1],x),pkt(F[2],x)],glob=(F,l)=>[0,1,2].map(c=>F[0][c]*l[0]+F[1][c]*l[1]+F[2][c]*l[2]);
// laufendes Mittel der letzten Bueschel als Vorhersage
class Mittel{constructor(K){this.K=K;this.a=0}io(x){const p=this.a>>3,v=this.K.w(p,x);this.a+=v-p;return v}}
// m={q,g:[[zeilen,anzahl,schwere,profil]...],lod:[anzahl gruppen]}; H = Hautpunkte in Schritten von hq
export function fell(X,m,H,Q){const K=[];let nk=0;for(const[R,n,G,pr]of m.g){let v=0;const HW=reihe(X,'hw',3).map(k=>new Mittel(k)),HD=reihe(X,'hd',3).map(k=>new Mittel(k)),HB=reihe(X,'hb',2).map(k=>new Mittel(k)),HS=reihe(X,'hs',3),HC=reihe(X,'hc',3),HX=reihe(X,'hf',2),HY=reihe(X,'hn',2),HV=X.st('hv'),HA=X.st('ha'),HU=X.st('hu'),HG=X.st('hg'),HI=X.st('hi'),HJ=X.st('hj');for(let i=0;i<n;i++,nk++){const q=Q&&Q[nk];
  let e;do{e=HV.b(q&&Math.min(255,q.v-v));v+=e}while(e===255);const r=v;
  const F=rahmen(H,r),P0=[0,1,2].map(c=>H.P[r*3+c]*m.hq/m.q);
  let ql=q&&loc(F,[0,1,2].map(c=>q.M[0][c]/m.q-P0[c])).map(Math.round);const w=glob(F,[0,1,2].map(c=>HW[c].io(ql&&ql[c])));const S=[[P0[0]+w[0],P0[1]+w[1],P0[2]+w[2]]];
  ql=q&&loc(F,[0,1,2].map(c=>q.M[1][c]/m.q-S[0][c])).map(Math.round);let d=glob(F,[0,1,2].map(c=>HD[c].io(ql&&ql[c])));const D=[d];S.push([0,1,2].map(c=>S[0][c]+d[c]));
  for(let k=2;k<R;k++){const l=Math.sqrt(pkt(d,d))||1,e=norm(d[0]/l,d[1]/l-G,d[2]/l);const z=[0,1,2].map(c=>{const p=Math.round(e[c]*l);return HS[c].w(p,q&&Math.round(q.M[k][c]/m.q-S[k-1][c]))});d=z;D.push(d);S.push([0,1,2].map(c=>S[k-1][c]+z[c]))}
  // Strich an der Wurzel und Hautnormale: nur die Abweichung, 1 Grad genau
  const ri=(k,p,w)=>{const a=okt(p[0],p[1],p[2],HF),c=w&&okt(w[0],w[1],w[2],HF),o=[0,0,0];vonOkt(k[0].s(a[0],c&&c[0]),k[1].s(a[1],c&&c[1]),HF,o,0);return o};
  const e1=norm(...D[0]),f0=ri(HX,norm(e1[0],e1[1]+m.G,e1[2]),q&&q.F[0]),nr=ri(HY,F[0],q&&q.nr);
  const d1=f0;let u=kreuz(d1,F[0]);u=pkt(u,u)<1e-4?kreuz(d1,F[1]):u;u=norm(...u);const y=kreuz(d1,u);const a=HB[0].io(q&&Math.round(pkt(q.D,u)/m.q*2)),b=HB[1].io(q&&Math.round(pkt(q.D,y)/m.q*2));const B=[0,1,2].map(c=>(u[c]*a+y[c]*b)/2*m.q);
  // Farbe: Helligkeit gegen den Hautpunkt, Rest nach Verhaeltnis
  const cv=[0,1,2].map(c=>H.C[r*3+c]*H.cq),g=HC[1].s(cv[1]>>2,q&&q.c[1]+2>>2),k=(g*4+2)/(cv[1]+2);const cc=[0,2].map(c=>HC[c].s(Math.min(63,Math.round(cv[c]*k/4)),q&&Math.min(63,q.c[c]+2>>2)));
  const ao=HA.s(H.W[r*3+1]>>1,q&&Math.round(q.ao/8)),sp=HU.b(q&&q.sp);let bi=[0,0,0,0],bw=[0,0,0,0];if(HG.b(q&&(q.gl?0:1))){for(let c=0;c<4;c++){bi[c]=HI.b(q&&q.bi[c]);bw[c]=HJ.b(q&&q.bw[c])}}else for(let c=0;c<4;c++){bi[c]=H.bi[r*4+c];bw[c]=H.bw[r*4+c]}
  K.push({S,D,B,f0,pr,R,n:nr,c:[cc[0]*4,g*4,cc[1]*4],ao:ao*8,sp,bi,bw})}}return K}
export function fellAus(m,K,l){const w=[1,1.15,1.6,2.6][l];let nK=0;for(let i=0;i<m.lod[l];i++)nK+=m.g[i][1];let n=0,ni=0;for(let i=0;i<nK;i++){n+=K[i].R*2;ni+=(K[i].R-1)*6}
 const q={n,ni,p:new Int16Array(n*4),no:new Int8Array(n*4),c:new Uint8Array(n*4),f:new Int8Array(n*4),bi:new Uint8Array(n*4),bw:new Uint8Array(n*4),u:new Uint8Array(n*4),I:new Uint32Array(ni)};let v=0,o=0;
 for(let i=0;i<nK;i++){const k=K[i],R=k.R,sd=norm(...k.B);let d=k.f0;
  for(let j=0;j<R-1;j++){const a=v+j*2;q.I[o++]=a;q.I[o++]=a+1;q.I[o++]=a+2}for(let j=0;j<R-1;j++){const a=v+j*2;q.I[o++]=a+1;q.I[o++]=a+3;q.I[o++]=a+2}
  for(let j=0;j<R;j++){const t=j/(R-1);if(j)d=m.lenk?pkt(k.D[j-1],k.D[j-1])<1?d:norm(...k.D[j-1]):norm(d[0],d[1]-m.G,d[2]);let on=norm(...kreuz(sd,d));const s=pkt(on,k.n)<0?-1:1;on=norm(on[0]*s*.22+k.n[0]*.85,on[1]*s*.22+k.n[1]*.85,on[2]*s*.22+k.n[2]*.85);
   for(let e=0;e<2;e++,v++){for(let c=0;c<3;c++){q.p[v*4+c]=Math.max(-32767,Math.min(32767,Math.round(k.S[j][c]*m.q+k.B[c]*k.pr[j]*w*(e-.5))));q.no[v*4+c]=r8(on[c]);q.c[v*4+c]=k.c[c];q.f[v*4+c]=r8(d[c])}q.no[v*4+3]=Math.min(127,Math.round(k.ao*(.55+.45*t)));for(let c=0;c<4;c++){q.bi[v*4+c]=k.bi[c];q.bw[v*4+c]=k.bw[c]}q.u[v*4]=Math.round((k.sp+(e?.98:.02))/8*255);q.u[v*4+1]=Math.round(t*255)}}}return q}
export function haut(T,m){// alle Hautpunkte der feinsten Stufe als Halt fuer das Fell
 const Z=TEILE.filter(t=>T[t]).map(t=>[T[t],m[t][0]]);const n=Z.reduce((s,[z])=>s+z.n,0),H={n,P:new Int32Array(n*3),N:new Float32Array(n*3),F:new Float32Array(n*3),C:new Uint8Array(n*3),W:new Uint8Array(n*3),bi:new Uint8Array(n*4),bw:new Uint8Array(n*4),cq:1};let o=0;
 for(const[z,k]of Z){H.P.set(z.P.subarray(0,z.n*3),o*3);H.N.set(z.N.subarray(0,z.n*3),o*3);H.F.set(z.F.subarray(0,z.n*3),o*3);for(let i=0;i<z.n*3;i++){H.C[o*3+i]=Math.min(255,z.C[i]*k.cq);H.W[o*3+i]=z.W[i]}for(let i=0;i<z.n;i++)gewichtAus(z.BI,z.BW,i,H.bi,H.bw,o+i);o+=z.n}return H}
export function tierLesen(m,b){const X=new Ein(b,m.l),aus={},fein={};for(const t of TEILE){if(!m.t[t])continue;let pool=null;aus[t]=m.t[t].map((e,l)=>{const Z=teil(X,t,e,l,pool);if(!l){fein[t]=Z;pool={...Z}}return teilAus(Z,e)})}
 if(m.h){const K=fell(X,m.h,haut(fein,m.t));aus.haar=m.h.lod.map((_,l)=>fellAus(m.h,K,l))}const r={};for(const t of m.folge)r[t]=aus[t];return r}

// ---------- Modelle und Kleintiere ----------
// e={nt,q,cq,uv,c4}: Lage in Schritten von q, optional UV (1/4096) und vier Bytes Farbe/Gewicht
export function modell(X,e,Q){const g=Q?Q.g:netz(X,e.nt),n=g.nv,L=Array.from({length:n},(_,i)=>i),P=new Int32Array(n*3),N=new Float32Array(n*3),E=new Uint8Array(n*2);lage(X,'p',g,L,P,3,Q&&Q.P);richtung(X,'n',g,L,N,HF,Q&&Q.N);const r={n,I:g.I,p:new Int16Array(n*4),no:new Int8Array(n*4)};
 if(e.x)schmal(X,'x',g,L,E,2,Q&&Q.E);for(let i=0;i<n;i++){for(let k=0;k<3;k++){r.p[i*4+k]=Math.max(-32767,Math.min(32767,P[i*3+k]*e.q));r.no[i*4+k]=r8(N[i*3+k])}if(e.x){r.p[i*4+3]=E[i*2]*129;r.no[i*4+3]=E[i*2+1]}else r.no[i*4+3]=e.w??0}
 if(e.uv){const U=new Int32Array(n*2);lage(X,'u',g,L,U,2,Q&&Q.U);r.uv=new Float32Array(n*2);for(let i=0;i<n*2;i++)r.uv[i]=U[i]/e.uv}
 if(e.c4){const C=new Uint8Array(n*4),W=new Uint8Array(n*4);schmal(X,'c',g,L,C,4,Q&&Q.C);schmal(X,'w',g,L,W,4,Q&&Q.W);r.c=C.map(v=>Math.min(255,v*e.c4));r.w=W.map(v=>Math.min(255,v*5))}return r}

// ---------- Flaechen: Gelaende, Masken, Himmel ----------
export function flaeche(X,k,w,h,Z,schritt,breit,Q){const f=2*schritt+1,K=X.st(k);for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){const a=x?Z[i-1]:y?Z[i-w]:0,b=y?Z[i-w]:a,c=x&&y?Z[i-w-1]:b;const p=c>=(a>b?a:b)?(a<b?a:b):c<=(a<b?a:b)?(a>b?a:b):a+b-c;
  if(breit)Z[i]=K.w(p<<16>>16,Q&&Q[i]<<16>>16)&65535;else{const e=K.s(0,Q&&Math.round((Q[i]-p)/f))<<24>>24;Z[i]=Math.max(0,Math.min(255,p+e*f))}}return Z}
