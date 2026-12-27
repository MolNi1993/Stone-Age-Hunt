// Gestalt des Wolfswelpen: dasselbe Netz wie der Wolf, aber mit eigenen Orten, Farben und Haarlaengen (assets/welpe.bin, gerechnet von
// bau/skripte/s4_welpe.py). j=1 ist der Welpe von sechs bis acht Wochen, j=0 der Wolf; dazwischen werden Haut, Haare, Gelenke und
// Trefferkoerper gemischt. Jeder zahme Wolf bekommt dafuer eigene Netze, alle anderen Tiere merken nichts davon. Bei j=0 gibt er sie zurueck
import {T,Q,hole,entpacke} from './kern.js';import {ARTEN,LEIB,HALS} from './tier.js';import {WERTE} from './arten.js';
const V=T.Vector3,mi=(a,b,j)=>a+(b-a)*j,ORT=[['position','pos4'],['normal','nor4'],['farbe'],['strich']];
let F=null;
export async function ladeWelpe(){
 const[m,b]=await Promise.all([hole('assets/welpe.json','json'),entpacke('assets/welpe.bin')]);let o=0;
 const de=(n,st)=>{const u=new Uint8Array(b,o,n*st),r=new Uint8Array(n*st);o+=n*st;for(let k=0;k<st;k++){let l=0;for(let i=0;i<n;i++){l=l+u[k*n+i]&255;r[i*st+k]=l}}return r.buffer};
 // Handys haben die feinste Stufe nicht (tier.js), dort steht an ihrer Stelle die naechste
 const teil=(t,g,st)=>{const L=m.teile[t].map((n,l)=>{if(!l&&Q.name==='niedrig'){o+=n*st;return null}return g(n)});L[0]??=L[1];return L};
 const netz=n=>[new Int16Array(de(n,8)),new Int8Array(de(n,4)),new Uint8Array(de(n,4)),new Int8Array(de(n,4))];
 F={m,haut:teil('haut',netz,20),hart:teil('hart',netz,20),haar:teil('haar',n=>({n,r:new Int16Array(de(n,6)),q:new Int8Array(de(n,4)),c:new Uint8Array(de(n,4))}),14)};
 // die helle Lefze unter der Nase ist in der Datei fast kahl (2,2 mm) und wirkte wie ein glatter weisser Fleck: dort mindestens 3,7 mm Flaum
 for(const[p,,c]of new Set(F.haut))for(let i=0;i<p.length;i+=4)if(c[i]>150&&c[i+3]<90&&p[i+3]>330&&p[i+3]<1490)p[i+3]=1490;
 return F}
export const welpeDa=()=>!!F;
// Haare: je Bueschel stehen nur Wurzel, Drehung, Farbe und Laenge in der Datei. Hier entsteht daraus das ganze Netz, einmal je Stufe, in Haeppchen
function*haare(l){
 const H=F.haar[l];if(H.ganz)return H.ganz;
 const g=ARTEN.wolf.teile.haar[l].attributes,P=g.position.array,N=g.normal.array,C=g.farbe.array,S=g.strich.array,U=g.huv.array,n=P.length/4;
 const p=new Int16Array(P.length),nn=new Int8Array(N.length),c=new Uint8Array(C.length),s=new Int8Array(S.length);
 let b=-1,i=0;
 while(i<n){
  // ein Bueschel beginnt mit zwei Punkten an der Wurzel (huv.y 0)
  let e=i+2;while(e<n&&U[e*4+1])e++;b++;
  const x0=(P[i*4]+P[i*4+4])/2,y0=(P[i*4+1]+P[i*4+5])/2,z0=(P[i*4+2]+P[i*4+6])/2,k=H.c[b*4+3]/255*1.2;
  let a=H.q[b*4],d=H.q[b*4+1],f=H.q[b*4+2],w=H.q[b*4+3];const le=Math.hypot(a,d,f,w)||1;a/=le;d/=le;f/=le;w/=le;
  const m0=1-2*(d*d+f*f),m1=2*(a*d-f*w),m2=2*(a*f+d*w),m3=2*(a*d+f*w),m4=1-2*(a*a+f*f),m5=2*(d*f-a*w),m6=2*(a*f-d*w),m7=2*(d*f+a*w),m8=1-2*(a*a+d*d);
  for(;i<e;i++){
   const q=i*4;let x=(P[q]-x0)*k,y=(P[q+1]-y0)*k,z=(P[q+2]-z0)*k;
   p[q]=H.r[b*3]+m0*x+m1*y+m2*z;p[q+1]=H.r[b*3+1]+m3*x+m4*y+m5*z;p[q+2]=H.r[b*3+2]+m6*x+m7*y+m8*z;p[q+3]=P[q+3];
   x=N[q];y=N[q+1];z=N[q+2];nn[q]=m0*x+m1*y+m2*z;nn[q+1]=m3*x+m4*y+m5*z;nn[q+2]=m6*x+m7*y+m8*z;nn[q+3]=N[q+3];
   x=S[q];y=S[q+1];z=S[q+2];s[q]=m0*x+m1*y+m2*z;s[q+1]=m3*x+m4*y+m5*z;s[q+2]=m6*x+m7*y+m8*z;s[q+3]=S[q+3];
   c[q]=H.c[b*4];c[q+1]=H.c[b*4+1];c[q+2]=H.c[b*4+2];c[q+3]=0}
  if(!(b%3000))yield}
 return H.ganz=[p,nn,c,s]}
// Netze einer Stufe auf den Stand j bringen. Als Haeppchen, damit das Wachsen kein Bild aufhaelt
function*stufe(w,l){
 const t=w.t,j=w.j,A=ARTEN.wolf.teile,D=w.netz[l]??={},kahl=j*j*j;// wo der Wolf kahl ist (Ohren), geht der Flaum zuerst: halb lange Haare auf duennen Ohren flimmern
 for(const n of['haut','hart','haar']){
  const g=A[n][l],Z=n==='haar'?yield*haare(l):F[n][l];
  let G=D[n];
  if(!G){
   G=new T.BufferGeometry;for(const k in g.attributes)G.setAttribute(k,g.attributes[k]);
   for(const k of ORT){const a=g.attributes[k[0]],B=new T.BufferAttribute(a.array.slice(),4,a.normalized);for(const x of k)if(g.attributes[x])G.setAttribute(x,B)}
   G.setIndex(g.index);G.boundingSphere=g.boundingSphere}
  for(let q=0;q<4;q++){
   const a=g.attributes[ORT[q][0]].array,z=Z[q],B=G.attributes[ORT[q][0]],b=B.array,m=b.length;
   for(let i=0;i<m;){const e=Math.min(m,i+160000);for(;i<e;i++)b[i]=a[i]+(z[i]-a[i])*(q||(i&3)<3||a[i]>900?j:kahl);yield}
   B.needsUpdate=true}
  if(!D[n]){D[n]=G;
   for(const M of t.lod[l]){const s=M.material.name;
    if(s===n)M.geometry=G;
    else if(n==='haut'&&s==='schale'){const I=new T.InstancedBufferGeometry;for(const k in G.attributes)I.setAttribute(k,G.attributes[k]);I.setIndex(G.index);I.instanceCount=M.geometry.instanceCount;I.boundingSphere=G.boundingSphere;D.schale=I;M.geometry=I}}}}
 w.gut[l]=j}
const zuEnde=g=>{while(!g.next().done);};
function gerippe(t,j){
 const K=F?.m.knochen,L=t.A.K,k0=t.k0;
 L.forEach(([n,e,a,b],i)=>{const z=j?K[n]:null,k=k0[n];
  k.a.set(...a.map((x,q)=>z?mi(x,z[0][q],j):x));k.b.set(...b.map((x,q)=>z?mi(x,z[1][q],j):x));k._r=undefined;
  t.B[n].position.copy(k.a);if(e)t.B[n].position.sub(k0[e].a);
  t.sk.boneInverses[i].makeTranslation(-k.a.x,-k.a.y,-k.a.z)});
 for(const b of t.b){b.J.forEach((q,i)=>q.copy(i<4?k0[b.n[i]].a:k0[b.n[3]].b));for(let i=0;i<3;i++)b.l[i]=b.J[i].distanceTo(b.J[i+1]);b.fu.copy(b.J[3]);b.off.copy(b.J[0]).sub(k0[b.up].a)}
 const A=t.A,s=A.s,W=WERTE.wolf.augen,E=F?.m.auge,m=E&&j;
 // Augen in Ruhelage: Ort des linken, Halbmesser und Drehung um die Hochachse gegenueber dem Wolf
 // vorn auf dem Auge (Augenschein), dazu Mitte (lid) und Achse (ax) fuer die Lider
 const an=(i,v)=>m?mi(W[i]*s,E.m[i]+E.ax[i]*E.r*v,j):W[i]*s;t.auge={x:an(0,.55),y:an(1,.55),z:an(2,.55),gr:m?mi(1,E.r/E.r0,j):1,
  lid:[0,1,2].map(i=>m?mi(W[i]*s-(i>1)*.0067*s,E.m[i]+E.ax[i]*E.r*.03,j):W[i]*s-(i>1)*.0067*s),ax0:E?.ax0,ax:m?E.ax0.map((v,i)=>mi(v,E.ax[i],j)):E?.ax0};
 t.leib=m?LEIB.wolf.map((q,i)=>q.map((x,k)=>k?mi(x,F.m.leib[i][k],j):x)):null;t.halsr=m?HALS.wolf.map((x,i)=>mi(x,F.m.hals[i],j)):null;t.tief=undefined;
 // kurze Beine, kurze Schritte; und wer klein ist, legt den Kopf weiter in den Nacken
 t.kurz=m?mi(1,.74,j):1;t.nacken=m?.32*j:0;t.wuchs0=null}
// Stand j setzen. sacht: Das Netz kommt nach und nach ueber pflege(), sonst ist die sichtbare Stufe sofort fertig
export function mische(t,j,sacht=0){
 if(t.art!=='wolf')return;if(!F)j=0;
 let w=t.welpe;if(!w){if(!j){if(!t.auge)gerippe(t,0);return}
  w=t.welpe={t,j:0,netz:[],gut:[],job:null};
  const alt=t.setzeLod,weg=t.weg;t.setzeLod=l=>{alt.call(t,l);sicht(w)};t.weg=()=>{weg.call(t);ab(w)}}
 if(w.j===j)return;
 w.j=j;w.job=null;gerippe(t,j);
 if(!j)return ab(w);
 if(!sacht||w.gut[t.l]===undefined)sicht(w,1)}
function sicht(w,neu){const l=w.t.l;if(!w.j||!neu&&w.gut[l]!==undefined)return;w.job=null;zuEnde(stufe(w,l))}
// hoechstens gut eine Millisekunde je Bild: erst die sichtbare Stufe, dann die uebrigen
export function pflege(t){
 const w=t.welpe;if(!w||!w.j)return;
 if(!w.job){let l=w.gut[t.l]===w.j?-1:t.l;if(l<0)l=[0,1,2,3].findIndex(i=>i<t.lod.length&&w.gut[i]!==w.j);if(l<0)return;w.job=stufe(w,l)}
 const t0=performance.now();do if(w.job.next().done){w.job=null;return}while(performance.now()-t0<1.1)}
function ab(w){
 const A=ARTEN.wolf.teile;w.job=null;w.gut=[];
 w.netz.forEach((D,l)=>{if(!D)return;for(const M of w.t.lod[l]){const s=M.material.name;if(s==='schale')M.geometry=A.haut[l].userData.schalen[M.geometry.instanceCount];else if(A[s])M.geometry=A[s][l]}
  for(const n in D){const G=D[n];/* Gemeinsames bleibt auf der Karte: nur die eigenen Puffer gehen */for(const k in G.attributes)if(!ORT.flat().includes(k))G.deleteAttribute(k);G.index=null;G.dispose()}});w.netz=[]}
