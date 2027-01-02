// Landschaft: Gelaende, Wald, Felsen, Unterholz, Gras, Wasser
import {DR,DRUCK,DRRAND} from './eindruck.js';import {PF,PFAD} from './graspfad.js';import {FORM_Q,Bodenform} from './bodenform.js';import {SECHS} from './sechseck.js';import {welle,strom} from './see.js';import {Nachschub} from './nachschub.js';import {Verdeckt} from './verdeckt.js';import {EIS,RISS} from './eis.js';import {WSAND} from './wuestensand.js';import {WBODEN} from './waldboden.js';import {WAECHST} from './regenland.js';import {T,U,Q,JAHR,material,entpacke,hole,bild,tex2,reihe,VIERK,WIND,Blick,Sonne,gemeinsam} from './kern.js';
export const lagen=(o,...l)=>{o.layers.disableAll();l.forEach(x=>o.layers.enable(x));return o};
// Netze, deren Punkte schon in Weltkoordinaten stehen: nie eine Matrix rechnen
const nichts=()=>{},fest=o=>{o.matrixAutoUpdate=false;o.matrixWorldNeedsUpdate=false;o.updateMatrixWorld=nichts;return o};
export const GEL=WEIT?/*glsl*/`uniform sampler2D tHI,tHA,tMI,tMA;uniform vec2 uWM;
#define EM(p) max(abs((p).x-uWM.x),abs((p).y-uWM.y))
float hoehe(vec2 p){float e=EM(p);if(e>915.)return texture(tHA,p/8192.+.5).r;float a=texture(tHI,p/2048.+.5).r;return e<890.?a:mix(a,texture(tHA,p/8192.+.5).r,smoothstep(890.,915.,e));}
vec3 gelN(vec2 p){float d=EM(p)<900.?2.:8.;return normalize(vec3(hoehe(p-vec2(d,0.))-hoehe(p+vec2(d,0.)),2.*d,hoehe(p-vec2(0.,d))-hoehe(p+vec2(0.,d))));}
`:/*glsl*/`uniform sampler2D tHI,tHA,tMI,tMA;
float hoehe(vec2 p){float e=max(abs(p.x),abs(p.y));float a=texture(tHA,p/8192.+.5).r;return e>1015.?a:mix(texture(tHI,p/2048.+.5).r,a,smoothstep(1000.,1015.,e));}
vec3 gelN(vec2 p){float e=max(abs(p.x),abs(p.y));float d=e<1000.?2.:8.;return normalize(vec3(hoehe(p-vec2(d,0.))-hoehe(p+vec2(d,0.)),2.*d,hoehe(p-vec2(0.,d))-hoehe(p+vec2(0.,d))));}
`;
import {baueWasser} from './wasser.js';import {Multi} from './multi.js';import {fluss,vertiefe,ebne,naechster,felsfrei,BECKEN,SEE,PLAETZE,EIGEN,FURT,RAND,INSELN,abfluss} from './plaetze.js';import {TalWege} from './wege.js';import {WEIT,SITZ,HX,TZ} from './modus.js';export {fluss};
// Abstand im Gelaendeshader, Grenze zwischen nahem und fernem Raster, Dunst am Rand der gezeichneten Welt
const EP=WEIT?'EM(p)':'max(abs(p.x),abs(p.y))',INN=WEIT?'860.,888.':'985.,1012.';
export const h32=(a,b,c=0)=>{let n=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(c|0,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);n^=n>>>16;return(n>>>0)/4294967296};
// feine Zusaetze (Tiefenwirkung im Boden, scharfer Lagerboden, Moostriebe) nur auf hoch und ultra
const FEIN=()=>Q.name==='hoch'||Q.name==='ultra'||Q.name==='extrem';
// Art je Baum: 0 1 Fichte, 2 Kiefer, 3 5 junge Fichte, 4 junge Kiefer, 6 Laerche, 7 junge Laerche. Kiefern stehen in eigenen Bestaenden. m: Groesse gegen das fruehere Modell
// Kennung eines Baums nach seinem Ort (gefaellte Baeume in kippt)
export const kk=(x,z)=>(Math.round(x*8)+4194304)*8388608+Math.round(z*8)+4194304;
export const baumArt=(t,x,z)=>{let la=0;if(t>=8){t-=8;la=1}if(la)return t<3?[6,t?.92:1.16]:[7,[1.12,1,.76][t-3]];const k=Math.sin(x*.013+Math.sin(z*.009)*2.1)+Math.sin(z*.017+1.7+Math.sin(x*.011)*1.6);if(k>.62)return t<3?[2,t?1:1.22]:[4,[1.12,1,.75][t-3]];return[t===2&&k<.25?1:t,1]};
// Schluessel einer Rasterzelle, eindeutig auch weit draussen
export const bK=(i,j)=>(i+1048576)*2097152+j+1048576;
const RINDE=[0,0,1,0,1,0,2,2];
export class Welt{
 constructor(K){this.K=K;this.t={tHI:{value:null},tHA:{value:null},tMI:{value:null},tMA:{value:null}};this.D=new Float32Array(32);this.drueck=gemeinsam({uDrueck:{value:Array.from({length:8},()=>new T.Vector4(0,-99,0,0))},uFrei:{value:Array.from({length:3},()=>new T.Vector4(0,0,0,0))}});this.hindernis=new Map}
 async lade(){const K=this.K,R=K.R;const gr=Q.name==='niedrig'?512:0;
  const[kopf,wb,imp,...pk]=await Promise.all([hole('assets/welt.json','json'),entpacke('assets/welt.bin'),hole('assets/imp.json','json'),...['modelle','baum6','kraut6'].flatMap(k=>[hole(`assets/${k}.json`,'json'),entpacke(`assets/${k}.bin`)])]);this.kopf=kopf;this.lager=kopf.lager;this.imp=imp;
  const N=1024,hol=k=>{const e=kopf[k],b=new Uint8Array(wb,e.o,e.n),o=new Float32Array(N*N),m=N*N;for(let y=0;y<N;y++){let a=0;for(let x=0;x<N;x++){const i=y*N+x;a=a+(b[i]<<8|b[i+m])&65535;o[i]=e.lo+a/65535*(e.hi-e.lo)}}return o};
  this.H=hol('innen');vertiefe(this.H);this.HA=hol('aussen');await this.berge();const ht=d=>{const t=new T.DataTexture(d,N,N,T.RedFormat,T.FloatType);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t};this.t.tHI.value=ht(this.H);this.t.tHA.value=ht(this.HA);
  const mk=k=>{const e=kopf[k],b=new Uint8Array(wb,e.o,e.n),m=N*N,o=new Uint8Array(m*4);for(let c=0;c<4;c++)for(let i=0;i<m;i++)o[i*4+c]=b[c*m+i];const t=new T.DataTexture(o,N,N);t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return[o,t]};[this.MI,this.t.tMI.value]=mk('maskeI');[this.MA,this.t.tMA.value]=mk('maskeA');this.basis=ht;
  // Lager der Staemme ebnen, Furt heben: vor allem, was auf der Hoehe steht. Die Texturen teilen sich diese Felder
  ebne(this.H,this.MI);if(SITZ){PLAETZE.find(p=>p.id===SITZ).h=kopf.lager[2];this.lager=[EIGEN.x,EIGEN.z,EIGEN.h]}this.plaetze=[{id:'clan',stamm:'clan',x:this.lager[0],z:this.lager[1],h:this.lager[2],frei:0,weit:24,tor:0,fern:EIGEN.fern},...PLAETZE];await this.nachDaten();
  const lst=k=>{const e=kopf[k],c=e.anzahl,a=new Float32Array(wb.slice(e.o,e.o+e.n));return{n:c,x:a.subarray(0,c),z:a.subarray(c,2*c),y:a.subarray(2*c,3*c),t:a.subarray(3*c,4*c),s:a.subarray(4*c,5*c),r:a.subarray(5*c,6*c)}};this.bI=lst('baeumeI');this.bA=lst('baeumeA');for(let i=0,b=this.bA;i<b.n;i++)b.y[i]=this.hoehe(b.x[i],b.z[i]);this.fe=lst('felsen');this.inselBaeume();
  // Modelle
  this.G={};for(let q=0;q<pk.length;q+=2)Object.assign(this.G,this.entpackeModelle(pk[q],pk[q+1]));
  const lad=async(p,n)=>[await Promise.all(Array.from({length:n},(_,i)=>bild(`assets/${p}${i}_f.webp`,gr))),await Promise.all(Array.from({length:n},(_,i)=>bild(`assets/${p}${i}_n.jpg`,gr)))];
  // die kleinen Bilder reichen zum Losspielen; was groesser oder gepackt kommen soll, holt nachschub.js danach
  const gross=async(p,n,dazu=[])=>{const a=await lad(p,n);for(const d of dazu){a[0].push(await bild(`assets/${d}_f.webp`,gr));a[1].push(await bild(`assets/${d}_n.jpg`,gr))}return[reihe(K,a[0],true),reihe(K,a[1],false)]};
  const pa=(k,l)=>Promise.all(l.map(async i=>[await bild(`assets/${k}${i}_f.webp`),await bild(`assets/${k}${i}_n.jpg`)]));
  let[bo,di,im,we,ri,bh]=await Promise.all([gross('boden',10),gross('ding',30,['boden8']),pa('imp',[0,1]),pa('wedel',[0,1,2]),gross('rinde',3),FEIN()&&!VIERK.an?pa('bodenh',[0]):[]]);
  this.x={tBF:{value:bo[0]},tBN:{value:bo[1]}};this.d={tDF:{value:di[0]},tDN:{value:di[1]}};this.im=im.map(([a,b])=>({f:tex2(a,{srgb:1,rep:0}),n:tex2(b,{rep:0})}));this.we={tTF:{value:reihe(K,we.map(a=>a[0]),true)},tTN:{value:reihe(K,we.map(a=>a[1]),false)}};this.ri={tRF:{value:ri[0]},tRN:{value:ri[1]}};if(!window.OHNEMULTI)K.Mu=new Multi(K);{const N=this.Ns=new Nachschub(K),r=(p,n)=>Array.from({length:n},(_,i)=>p+i);N.melde('boden',r('boden',10),[this.x.tBF,this.x.tBN]);N.melde('rinde',r('rinde',3),[this.ri.tRF,this.ri.tRN]);N.melde('ding',[...r('ding',30),'boden8'],[this.d.tDF,this.d.tDN])}if(bh[0])this.xh={tHF:{value:tex2(bh[0][0],{srgb:1})},tHN:{value:tex2(bh[0][1])}};
  K.Vd=new Verdeckt(this);this.gelaende();this.baeume();this.felsen();this.unterholz();this.gras();baueWasser(this,GEL)}
 // gepackte Koerper (skripte/modelle.mjs) entpacken: {Name:{s,schicht,lod:[Geometrie,…]}}
 entpackeModelle(mj,mb){const G={};const de=(o,n,st)=>{const b=new Uint8Array(mb,o,n*st),r=new Uint8Array(n*st);for(let k=0;k<st;k++){let l=0;for(let i=0;i<n;i++){l=l+b[k*n+i]&255;r[i*st+k]=l}}return r.buffer};let o=0;const P=new Int16Array(de(o,mj.nv,8));o+=mj.nv*8;const Nn=new Int8Array(de(o,mj.nv,4));o+=mj.nv*4;/* Beim Packen ist an 41 Punkten der Baumstaemme das volle Licht (+1) in -1 umgeschlagen: dort leuchtete die Rinde negativ */for(let i=3;i<Nn.length;i+=4)if(Nn[i]===-128)Nn[i]=127;const Uv=new Uint16Array(de(o,mj.nv,4));o+=mj.nv*4;const I=new Uint32Array(de(o,mj.ni,4));
  for(const k in mj.m){const e=mj.m[k];G[k]={...e,lod:e.lod.map(([v,n,i,m])=>{const g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(P.slice(v*4,(v+n)*4),4,true));g.setAttribute('normal',new T.BufferAttribute(Nn.slice(v*4,(v+n)*4),4,true));{const a=new Float32Array(n*2);for(let q=0;q<n*2;q++)a[q]=T.DataUtils.fromHalfFloat(Uv[v*2+q]);g.setAttribute('uv',new T.BufferAttribute(a,2))};g.setIndex(new T.BufferAttribute(n<65536?Uint16Array.from(I.subarray(i,i+m)):I.slice(i,i+m),1));return g})}}return G}
 // Kiefern auf der Insel im Talsee; im Abfluss des Sees steht nichts im Weg
 inselBaeume(){const q=INSELN[0],P=[[-1,1,1],[4.2,3.2,.8],[-5,2.4,.9],[2.2,-4.8,.72],[-3.4,-4.4,.6],[6.4,-1.6,.55]],siebe=(b,dazu)=>{const L=[];for(let i=0;i<b.n;i++)if(abfluss(b.x[i],b.z[i])>6.5)L.push(i);const o={n:L.length+dazu.length};for(const k of'xyztsr'){const a=o[k]=new Float32Array(o.n);L.forEach((i,j)=>a[j]=b[k][i]);dazu.forEach((d,j)=>a[L.length+j]=d[k])}return o};
  let v=0,bd=1e9;const b=this.bI;for(let i=0;i<b.n;i++){const d=Math.hypot(b.x[i]-q[1],b.z[i]-q[2]);if(d<bd&&b.s[i]>.7&&b.t[i]%8<3){bd=d;v=i}}
  this.bI=siebe(b,P.map(([x,z,s],i)=>({x:q[1]+x,z:q[2]+z,y:this.hoehe(q[1]+x,q[2]+z),t:b.t[v],s:b.s[v]*s,r:i*1.9})));this.fe=siebe(this.fe,[])}
 // Andockpunkt fuer das Weite Land (weitewelt.js)
 async nachDaten(){}
 // Berge ausserhalb des Spielfelds (berg6): Hoehen statt der gleichmaessigen Rippen, dazu Relief, Rinnen, Schutt und Schnee als Bilder, wand: Felswand als Kachel
 async berge(){const[b,n,m,w]=await Promise.all([entpacke('assets/berg.bin'),bild('assets/berg_n.webp',Q.name==='niedrig'?1024:0),bild('assets/berg_m.webp',Q.name==='niedrig'?1024:0),bild('assets/wand.webp',Q.name==='niedrig'?512:0)]),N=1024,q=N*N,[lo,hi]=new Float32Array(b,0,2),h=new Uint8Array(b,8);for(let y=0;y<N;y++){let a=0;for(let x=0;x<N;x++){const i=y*N+x;a=a+(h[i]<<8|h[i+q])&65535;this.HA[i]=lo+a/65535*(hi-lo)}}
  this.bx={tBG:{value:reihe(this.K,[n,m],false)},tWA:{value:tex2(w)}}}
 // graben(x,z): so tief ist dort ein ausgehobener Graben (befestigung.js); boden: die Hoehe ohne ihn
 hoehe(x,z){let h=this.boden(x,z);if(Q.form&&!this.raumAn(x,z))h+=(this.form??=new Bodenform(this)).h(x,z,h);return this.graben?h-this.graben(x,z):h}
 // Hoehle oder Tiefe an einem Ort, sonst null (auch solange sie noch nicht steht)
 raumAn(x,z){return x>HX-100&&x<HX+100?z>-100&&z<100?this.raum||null:z>TZ-100&&z<TZ+100?this.tiefe||null:null:null}
 boden(x,z){const R=this.raumAn(x,z);if(R)return R.boden(x,z);const e=Math.max(Math.abs(x),Math.abs(z));const f=(A,c)=>{const u=Math.max(0,Math.min(1022.99,x/c+511.5)),v=Math.max(0,Math.min(1022.99,z/c+511.5)),i=u|0,j=v|0,a=u-i,b=v-j,k=j*1024+i;return(A[k]*(1-a)+A[k+1]*a)*(1-b)+(A[k+1024]*(1-a)+A[k+1025]*a)*b};return e<1000?f(this.H,2):e>1015?f(this.HA,8):f(this.H,2)*(1015-e)/15+f(this.HA,8)*(e-1000)/15}
 normale(x,z,o=new T.Vector3){return o.set(this.boden(x-1,z)-this.boden(x+1,z),2,this.boden(x,z-1)-this.boden(x,z+1)).normalize()}
 // Kahle Erde: malt Kreise [x,z,r] in den Wegkanal der Bodenmaske, dort waechst auch kein Gras. Je Name eine Liste, [] nimmt sie zurueck
 kahl(name,L){const M=this.MI,B=this.kahlB??={L:{},alt:new Map};if(!L.length&&!B.L[name]?.length)return;B.L[name]=L;for(const[k,v]of B.alt)M[k]=v;B.alt.clear();
  for(const[x,z,r]of Object.values(B.L).flat()){const a=r+2.6,n=Math.ceil(a/2);const i0=Math.round(x/2+511.5),j0=Math.round(z/2+511.5);
   for(let j=j0-n;j<=j0+n;j++)for(let i=i0-n;i<=i0+n;i++){if(i<0||j<0||i>1023||j>1023)continue;const s=Math.min(1,Math.max(0,(a-Math.hypot((i-511.5)*2-x,(j-511.5)*2-z))/2.6)),k=(j*1024+i)*4+1,v=Math.round(255*s*s*(3-2*s));if(v>M[k]){if(!B.alt.has(k))B.alt.set(k,M[k]);M[k]=v}}}
  this.t.tMI.value.needsUpdate=true;this.kC?.clear();this.neu=true}
 maske(x,z,c){if(this.raumAn(x,z))return c===1||c===2?1:0;const i=Math.round(x/2+511.5),j=Math.round(z/2+511.5);if(i<0||j<0||i>1023||j>1023)return 0;return this.MI[(j*1024+i)*4+c]/255}
 // darf hier jemand stehen? rand: Abstand vom Kartenmittelpunkt; in der Hoehle zaehlt die Wand
 drin(x,z,rand=RAND){const R=this.raumAn(x,z);return R?R.wand(x,z)>.3:Math.abs(x)<rand&&Math.abs(z)<rand}
 // haelt einen Punkt in der Welt oder in der Hoehle; r: Koerperradius
 halte(p,rand=RAND,r=.35){const R=this.raumAn(p.x,p.z);if(R)return R.schieb(p,r);p.x=Math.max(-rand,Math.min(rand,p.x));p.z=Math.max(-rand,Math.min(rand,p.z));return p}
 // naechstes Stammeslager {p,d}
 lagerBei(x,z){let b=null,d=1e9;for(const p of this.plaetze){if(!p.stamm)continue;const e=Math.hypot(x-p.x,z-p.z);if(e<d){d=e;b=p}}return{p:b,d}}
 // liegt der Punkt in einem fremden Lager?
 fremd(x,z,r=22){const{p,d}=this.lagerBei(x,z);return d<r&&p.stamm!=='clan'}
 // Fernweg durch das Tal: {p:[[x,z],...],laenge} oder null
 wegTal(a,b){const t=this.tal??=new TalWege(this.talH||this.H,this.bI);for(const p of this.plaetze)if(!p.fern&&(p.id==='clan'||p.spieler||t.ringe[p.id]))t.groesse(p.id==='clan'||p.spieler?p.aussen||p.ring||22.5:undefined,p.id);return t.weg(a,b)}
 // ---------- Gelaende (Quadtree) ----------
 gelaende(){const n=32,p=[],ix=[];const s=n+3;for(let j=0;j<s;j++)for(let i=0;i<s;i++){const a=Math.max(0,Math.min(n,i-1)),b=Math.max(0,Math.min(n,j-1));p.push(a/n,(i===0||j===0||i===s-1||j===s-1)?1:0,b/n)}for(let j=0;j<s-1;j++)for(let i=0;i<s-1;i++){const a=j*s+i;ix.push(a,a+s,a+1,a+1,a+s,a+s+1)}
  const g=new T.InstancedBufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);this.gK=new T.InstancedBufferAttribute(new Float32Array(600*3),3);this.gK.setUsage(T.DynamicDrawUsage);g.setAttribute('iK',this.gK);
  this.gelM=material({name:'gelaende',uniforms:{...this.t,...this.x,...this.bx,...(this.xh||{}),...(this.gx??={uRing:{value:[new T.Vector4,new T.Vector4]},uRingT:{value:[new T.Vector4,new T.Vector4]},uWS:{value:0},uWW:{value:0}}),...(Q.druck?DR:{})},defines:{...(FEIN()?{FEIN:1,...(this.xh?{NAHB:1}:{})}:{}),...(Q.relief?{RELIEF:Q.relief}:{}),...(Q.druck?{DRUCK:Q.druck}:{})},v:GEL+(Q.form?FORM_Q:'')+`attribute vec3 iK;varying vec3 vP,vG;varying float vBs;void main(){/* +1 m: die Ecken liegen genau auf den Stuetzpunkten der Hoehenkarte, sonst glaettet das Netz spitze Kaemme weg */vec2 q=iK.xy+position.xz*iK.z+1.;${WEIT?'q=clamp(q,uWM-3860.,uWM+3860.);':''}float h=hoehe(q);vG=vec3(0.);${Q.form?`float gr=clamp((48.-iK.z)/32.,0.,1.);if(gr>0.){float da=formDa(h,texture(tMI,q/2048.+.5))*gr${WEIT?'*clamp((q.x+1540.)/40.,0.,1.)':''};if(da>0.){ivec2 fi;vec2 fg[4];formEcken(q,fi,fg);vec2 a=formAn(q,fi,fg);vG=vec3(formAn(q+vec2(.18,0.),fi,fg).x-a.x,formAn(q+vec2(0.,.18),fi,fg).x-a.x,0.)*da/.18;vG.z=a.y*da;h+=a.x*da;}}`:''}${Q.naesse?'if(h>uPegel+.02)h+=schneeDick(deckeAn(vec3(q.x,h+.05,q.y)).y);':''}vP=vec3(q.x,h-position.y*iK.z*.06,q.y);vBs=bergSch(vec3(q.x,h,q.y));gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
  f:GEL+`precision highp sampler2DArray;varying vec3 vP,vG;varying float vBs;uniform sampler2DArray tBF,tBN;
// Graeben um befestigte Plaetze: uRing Mitte, Halbmesser, halbe Breite; uRingT Richtung des Tors, Anfang und Ende des Bogens
uniform vec4 uRing[2],uRingT[2];
void aussparen(vec2 p){for(int i=0;i<2;i++)if(uRing[i].w>0.){vec2 q=p-uRing[i].xy;if(abs(length(q)-uRing[i].z)<uRing[i].w){float a=mod(atan(q.x,q.y)-uRingT[i].x+12.56637,6.283185);if(a>uRingT[i].y&&a<uRingT[i].z)discard;}}}
vec4 sC;vec3 sN;float sR,nahB;
#ifdef SECHS
${SECHS}
#endif
#ifdef NAHB
uniform sampler2D tHF,tHN;
#endif
#ifdef RELIEF
// Tiefenwirkung: der Blick wandert durch das Hoehenbild der staerksten Lage. Vom Treffpunkt aus geht es noch einmal der Sonne entgegen: was hoeher liegt, wirft Schatten (reS)
#if RELIEF>1
#define RW 22.
#define RN 16
#define RS 8
#else
#define RW 13.
#define RN 9
#define RS 5
#endif
float reS=1.;
vec2 relief(float l,vec2 uv,vec2 dx,vec2 dy,vec3 V,float k,float t){float fest=1.;
#ifdef SECHS
 /* An der Grenze zweier Sechsecke laeuft der Versatz auf die mittlere Hoehe aus, nicht auf null: sonst schrumpft er dort so schnell, wie der Blick ueber den Boden wandert, und das Bild bleibt als senkrechte Striche stehen */{vec3 s=sechsStark();uv+=s.xy;fest=s.z;}
#endif
 /* flacher Blick: weniger tief, sonst reissen die Kanten aus */vec2 sc=V.xz/max(V.y,.40)*t*k*smoothstep(.04,.34,V.y);float h=1.,st=1./float(RN),a=1.,a0=1.;float lod=max(0.,log2(max(length(dx),length(dy))*float(textureSize(tBF,0).x))-.6);float j=ign(gl_FragCoord.xy);vec2 u=uv;h-=st*j*.6;u-=sc*st*j*.6;for(int i=0;i<RN;i++){a=textureLod(tBF,vec3(u,l),lod).a;if(a>=h)break;a0=a;u-=sc*st;h-=st;}
 // zwischen den letzten beiden Schritten genau treffen
 if(a>=h){float v=h+st-a0,q=clamp((a-h)/max(a-h+v,1e-3),0.,1.);u+=sc*st*q;h+=st*q;}
 if(uSonne.y>.02){vec2 so=uSonne.xz/max(uSonne.y,.28)*t*k;float d=0.,re=1.-h;for(int i=1;i<=RS;i++){float f=(float(i)-.5*j)/float(RS);d=max(d,textureLod(tBF,vec3(u+so*re*f,l),lod+.3).a-h-re*f-.03);}reS=1.-sat(d*7.)*.85*fest;}
 return mix(-sc*.5,u-uv,fest);}
#endif
void lage(float l,float g,vec2 uv,vec2 dx,vec2 dy,float w){vec2 u2=mat2(.8,-.6,.6,.8)*uv*.37+.31;vec4 a,b=textureGrad(tBF,vec3(u2,l),dx*.37,dy*.37);vec3 n;
#ifdef SECHS
 sechsLies(tBF,tBN,uv,l,dx,dy,a,n);
#else
 a=textureGrad(tBF,vec3(uv,l),dx,dy);n=textureGrad(tBN,vec3(uv,l),dx,dy).rgb;
#endif
#ifdef FEIN
 if(l==2.&&nahB>0.){
#ifdef NAHB
#ifdef SECHS
  {vec4 a2;vec3 n2;sechsLies2(tHF,tHN,uv,dx,dy,a2,n2);a=mix(a,a2,nahB);n=mix(n,n2,nahB);}
#else
  a=mix(a,textureGrad(tHF,uv,dx,dy),nahB);n=mix(n,textureGrad(tHN,uv,dx,dy).rgb,nahB);
#endif
#endif
  w*=1.-.45*nahB;}
#endif
 vec4 c=mix(a,b,w);c.rgb*=mix(1.,.62+.62*c.a,nahB*(l==3.?0.:1.));float k=g*sqrt(g)*exp2(c.a*5.);sC+=vec4(c.rgb*(l==3.?vec3(.78,.82,.88):vec3(1.)),1.)*k;sN+=nrm(n.rg)*k;sR+=n.b*k;}
uniform sampler2DArray tBG;/* 0 Richtung der Flaeche, 1 Rinnen, Schutt, Schnee */uniform sampler2D tWA;
${Q.druck?DRUCK:''}
${WEIT?EIS()+WSAND+WBODEN:''}// Felswand als Kachel, von der Seite aufgelegt, die dem Hang am naechsten liegt; an schraegen Ecken weich ueberblendet. xyz Auslenkung der Normale, w Helligkeit
vec4 wand(vec3 q,float t,float m,vec3 dx,vec3 dy){vec4 s=vec4(0.);if(t<.99){vec3 a=textureGrad(tWA,vec2(q.x,-q.y)*m,vec2(dx.x,-dx.y)*m,vec2(dy.x,-dy.y)*m).rgb;s+=vec4(a.r*2.-1.,a.g*2.-1.,0.,a.b)*(1.-t);}if(t>.01){vec3 a=textureGrad(tWA,vec2(q.z,-q.y)*m+.37,vec2(dx.z,-dx.y)*m,vec2(dy.z,-dy.y)*m).rgb;s+=vec4(0.,a.g*2.-1.,a.r*2.-1.,a.b)*t;}return s;}
void main(){aussparen(vP.xz);if(uPass>.5){gl_FragColor=vec4(1.);return;}
 vec2 p=vP.xz;float L=length(vP-cameraPosition);vec3 N=gelN(p),N0=N;float e=${EP};vec4 be=texture(tBG,vec3(p/8192.+.5,0.)),bm=texture(tBG,vec3(p/8192.+.5,1.));float bw=max(smoothstep(110.,300.,L)*smoothstep(520.,760.,e),smoothstep(1010.,1180.,e));{vec2 q=be.xy*2.-1.;N=normalize(mix(N,vec3(q.x,sqrt(max(.02,1.-dot(q,q))),q.y),bw));}bm*=bw;float inn=1.-smoothstep(${INN},e);vec4 mi=texture(tMI,p/2048.+.5),ma=texture(tMA,p/8192.+.5);
 float wald=mix(ma.r,mi.r,inn),pfad=max(mi.g*inn,/* in den Rinnen liegt die Erde bloss */min(vG.z*.62,.5)),kies=mi.b*inn,ao=mix(ma.a,mi.a,inn),hoch=ma.g${WEIT?'':'*(1.-inn*.8)'};${WEIT?'float wu=0.,sa=0.;if(p.x<-1500.){wu=1.-ma.a;sa=mix(ma.r*wu,1.-mi.a,inn);wald*=1.-wu;ao=1.;}float re=0.,na=0.;if(p.x>1500.){re=1.-ma.a;na=(1.-mi.a)*inn;ao=1.;}':''}ao*=mix(1.,be.b,bw);
 vec4 r1=texture(uRausch,p*.0071),r2=texture(uRausch,p*.043),r3=texture(uRausch,p*.23);
 // fern: 0 nah, 1 sobald eine Kachel von 4,5 m nur noch wenige Bildpunkte gross ist. Dann duerfen die kleinen Kacheln (4 bis 23 m) nicht mehr
 // zeichnen, sonst liegt ein Schuppenmuster ueber dem ganzen Berg. ve: grobes, langsames Rauschen, das die grossen Muster verzieht
 vec3 X=dFdx(vP),Y=dFdy(vP);float fern=smoothstep(.06,.22,L*length(dFdx(normalize(vP-cameraPosition))));vec4 ve=vec4(.5);
 if(fern>0.||L>120.)ve=textureLod(uRausch,p*.0021+vP.y*vec2(.0013,-.0017),3.);
 if(fern>0.){mat2 m=mat2(.8,-.6,.6,.8)*.0117;r2=mix(r2,textureGrad(uRausch,m*p+ve.gr*.7,m*X.xz,m*Y.xz),fern);}
 float mk=sat(r2.r*1.6-.3);
 vec2 uv=p*.42;vec2 dx=dFdx(uv),dy=dFdy(uv);float sl=1.-N.y;
 float wF=smoothstep(.10,.24,sl+(r2.g-.5)*.10);/* unter Wasser haelt sich Kies und Schlick auch am Hang, nackter Fels bleibt nur an Waenden */{float uw=smoothstep(-.25,-1.1,vP.y-uPegel);kies=max(kies,uw);wF*=1.-uw*(1.-smoothstep(.15,.29,sl+(r2.g-.5)*.12));}float w[10];
 w[3]=wF;float rest=1.-wF;w[6]=rest*smoothstep(.045,.14,sl+(r2.r-.5)*.09)*(1.-kies);rest-=w[6];w[4]=rest*smoothstep(.25,.65,kies+(r3.r-.5)*.35);rest-=w[4];w[2]=rest*smoothstep(.3,.7,pfad+(r3.g-.5)*.5);rest-=w[2];
 w[1]=rest*smoothstep(.3,.65,wald+(r2.b-.5)*.5);rest-=w[1];
 // Waldboden: Moosteppiche in den Senken und um Staemme, sonst Nadelstreu, dazwischen Laub
 {float q=smoothstep(.50,.62,r1.b*.5+r2.g*.42+r3.r*.16-.03);w[8]=w[1]*q*(1.-fern);float y=w[1]-w[8];if(y<.12&&w[8]>.3){w[8]+=y;y=0.;}w[9]=y*smoothstep(.30,.52,r2.a*.55+r1.g*.5+(r3.g-.5)*.4)*(1.-fern);w[1]=y-w[9];}
 nahB=smoothstep(16.,7.,L);
#ifdef SECHS
 sechs(uv,1.15);
#endif
#ifdef DRUCK
 // Eindruecke: im Schnee tief, im Sand halb so tief, in nasser Erde flach. Wo die Karte in der Naehe leer ist, kostet es einen Blick
 {float ra=drRand(p,L);if(ra>0.){vec2 g=textureLod(tDr,(p-uDr.xy)*uDr.z+.5,DLOD).rg;if(g.r+g.g>.003){drN=sat((uSchnee-.24)*3.2)${WEIT?'*(1.-wu);drN=max(drN,smoothstep(.35,.6,hoch)*inn)':''};
  vec3 V=normalize(cameraPosition-vP);float T=mix(${WEIT?'mix(.055,.060,sa*wu)':'.055'},.135,drN)*(1.-wF)*ra*smoothstep(.02,.22,V.y);drV=druck(p,V,T,X.xz,Y.xz)*.42;uv+=drV;drD*=ra;drS=mix(1.,drS,ra);}}}
#endif
#ifdef RELIEF
 if(L<RW${WEIT?'&&wu<.5&&re<.5':''}){vec3 V=normalize(cameraPosition-vP);float g=0.,l=-1.,k=0.;if(w[2]>g){g=w[2];l=2.;}if(w[9]>g){g=w[9];l=9.;}if(w[8]>g){g=w[8];l=8.;}if(w[1]>g){g=w[1];l=1.;}if(w[0]>g){g=w[0];l=0.;}if(w[4]>g){g=w[4];l=4.;}
  if(g>.34){float t=(l==8.?.062:l==4.?.055:l==9.?.030:l==2.?.022:.036)*smoothstep(.34,.6,g)*smoothstep(RW,RW*.5,L);float m=l==9.?2.:1.;uv+=relief(l,uv*m,dx*m,dy*m,V,.42*m,t)/m;reS=mix(1.,reS,smoothstep(RW,RW*.55,L)*smoothstep(.34,.6,g));}}
#endif
w[7]=rest*smoothstep(.55,.75,r1.g+(r3.r-.5)*.2)*.8;rest-=w[7];w[0]=rest;${WEIT?'if(uWW>0.){/* Plaetze 1, 7, 8 und 9 tragen gerade Wuestenboden (wuestenland.js) */w[0]+=uWW*(w[1]+w[7]+w[8]+w[9]);w[1]*=1.-uWW;w[7]*=1.-uWW;w[8]*=1.-uWW;w[9]*=1.-uWW;}if(re>.99){/* ganz im Regenwald zeichnet waldBoden alles */for(int i=1;i<10;i++)w[i]=0.;w[0]=1.;}':''}
 sC=vec4(0.);sN=vec3(0.);sR=0.;bool se=abs(N.x)>abs(N.z);vec2 tq=se?vP.zy:vP.xy,tx=se?X.zy:X.xy,ty=se?Y.zy:Y.xy;
 if(w[0]>.02)lage(0.,w[0],uv,dx,dy,mk);if(w[1]>.02)lage(1.,w[1],uv,dx,dy,mk);if(w[2]>.02)lage(2.,w[2],uv,dx,dy,mk);if(w[3]>.02){
#ifdef SECHS
  vec3 g_=sxG;vec2 a_=sxA,b_=sxB,c_=sxC;sechs(tq*.22,1.3);
#endif
  lage(3.,w[3],tq*.22,tx*.18,ty*.18,mk);
#ifdef SECHS
  sxG=g_;sxA=a_;sxB=b_;sxC=c_;
#endif
 }if(w[4]>.02)lage(4.,w[4],uv,dx,dy,mk);if(w[6]>.02)lage(6.,w[6],uv,dx,dy,mk);if(w[7]>.02)lage(7.,w[7],uv,dx,dy,mk);if(w[8]>.02)lage(8.,w[8],uv,dx,dy,mk*.8);if(w[9]>.02)lage(9.,w[9],uv*2.,dx*2.,dy*2.,mk);
 vec3 c=sC.rgb/sC.a,n=sN/sC.a;float r=sR/sC.a;
 float gr=sat((w[0]>0.?1.:0.)*(1.-wald)*(1.-pfad)*(1.-kies)*(1.-wF))${WEIT?'*(1.-wu)*(1.-re)':''};
 c=mix(c,c*vec3(1.18,.98,.60),gr*.8);c=jahrGras(c,gr);c*=mix(.72,1.18,r1.r)*mix(.85,1.12,r2.r);c=mix(c,c*vec3(.72,.66,.56),wald*.45*(1.-w[8]-w[9]));c=mix(c,mix(c,dot(c,vec3(.33,.55,.12))*vec3(1.05,1.02,.42),.45)*vec3(1.10,1.07,1.05),w[8]);c=mix(c,c*vec3(1.08,1.22,1.28),w[9]);
 ${WEIT?`vec2 wg=vec2(0.);if(wu>.004){/* Duenen bleiben auch am Steilhang Sand, nur Tafelberge und Waende sind Fels */wF*=1.-wu*smoothstep(.45,.75,sa);float ra;vec3 nt;vec3 wc=wuestenBoden(p,sa,kies,wF,N0,L,r1,r2,r3,p*.42${Q.druck?'+drV':''},dx,dy,mk,ra,wg,nt);
  // Fels: warmer Sandstein mit liegenden Baendern
  float bd=texture(uRausch,vec2((p.x+p.y)*.0013,vP.y*.031+r1.r*.12)).r;vec3 fc=mix(c,vec3(dot(c,vec3(.3,.5,.2))),.55)*vec3(2.35,1.52,.90)*(.66+.68*bd);vec3 fn=n;if(wF>.02&&uWS>.002&&L<420.){sC=vec4(0.);sN=vec3(0.);sR=0.;
#ifdef SECHS
 sechs(tq*.30,1.2);
#endif
 lage(7.,1.,tq*.30,tx*.30,ty*.30,mk);float z=uWS*smoothstep(420.,140.,L);fc=mix(fc,sC.rgb/sC.a*(.62+.76*bd)*vec3(1.02,.96,.90),z);fn=mix(n,sN/sC.a,z);}wc=mix(wc,fc,wF);nt=mix(nt,fn,wF);wg*=1.-wF;${Q.druck?'wg*=1.-.9*sat(drD*2.5);':''}ra=mix(ra,r,wF);c=mix(c,wc,wu);r=mix(r,ra,wu);n=mix(n,nt,wu);wg*=wu;}
 if(re>.004){/* Regenwald (waldboden.js): am Hang haelt sich die Erde, nackt sind nur Waende */wF*=mix(1.,smoothstep(.24,.38,sl+(r2.g-.5)*.10),re);float ra;vec3 nt;vec3 wc=waldBoden(p,na,wald,kies,pfad,vP.y-uPegel,L,r1,r2,r3,p*.42${Q.druck?'+drV':''},dx,dy,mk,ra,nt);
  if(wF>.01){float bd=texture(uRausch,vec2((p.x+p.y)*.021,vP.y*.35+r1.r*.3)).r;vec3 fc=vec3(.085,.080,.070)*(.55+.8*bd),fn=vec3(0.,0.,1.);float fr=.8;if(uWS>.002&&L<420.){sC=vec4(0.);sN=vec3(0.);sR=0.;
#ifdef SECHS
 sechs(tq*.34,1.2);
#endif
 lage(7.,1.,tq*.34,tx*.34,ty*.34,mk);float z=uWS*smoothstep(420.,140.,L);fc=mix(fc,sC.rgb/sC.a*(.62+.7*bd),z);fn=mix(fn,sN/sC.a,z);fr=mix(fr,sR/sC.a,z);}
   float mo=smoothstep(.42,.70,r3.r*.45+r2.g*.35+N0.y*.55);fc=mix(fc,mix(vec3(.040,.060,.014),vec3(.085,.105,.028),r3.g),mo*.85);/* Wasserlaeufe: dunkle, glaenzende Streifen */float ws_=smoothstep(.55,.75,texture(uRausch,vec2((p.x-p.y)*.11,vP.y*.012)).g);fc*=1.-.45*ws_;fr=mix(fr,.28,ws_*.8);wc=mix(wc,fc,wF);nt=mix(nt,fn,wF);ra=mix(ra,fr,wF);}
  c=mix(c,wc,re);r=mix(r,ra,re);n=mix(n,nt,re);}`:''}
 // sk: wie fest der Schnee haelt. Fern ohne die kleinen Kacheln, am Fels in waagrechten Baendern
 float sk=.4;if(uSchnee>.01&&fern<1.)sk=texture(uRausch,p*.21).r*.5+texture(uRausch,p*.9).g*.3;
 // Fernes Gras: Farbe der Halme uebernehmen
 vec3 gf=mix(vec3(.205,.150,.058),vec3(.125,.115,.042),smoothstep(.35,.65,r1.g));gf*=.75+.5*r2.r;gf=jahrGras(gf,1.);c=mix(c,gf,gr*(1.-w[6])*smoothstep(18.,110.,L)*.85);c=mix(c,vec3(.035,.045,.020),wald*(1.-inn)*(1.-wF)*.8);// Fels aus der Ferne: Wandkachel in zwei Groessen, liegende Schichten, dunkle Rinnen, heller Schutt
 vec3 nd=vec3(0.);float fw=max(wF,bm.g)*smoothstep(45.,170.,L);if(fw>.01){float t=smoothstep(.36,.64,abs(N0.x)/(abs(N0.x)+abs(N0.z)+1e-3));vec3 q=vP+vec3(ve.r-.5,ve.g-.5,ve.b-.5)*vec3(60.,14.,60.);q.y+=(textureLod(uRausch,p*.0016+.6,0.).r-.5)*150.+(p.x-p.y)*.06;
  vec4 a=wand(q,t,1./118.,X,Y),b=wand(vP.zyx*vec3(1.,1.,-1.)+31.,1.-t,1./27.,X.zyx*vec3(1.,1.,-1.),Y.zyx*vec3(1.,1.,-1.));b.xyz=vec3(-b.z,b.y,b.x);
  float st=(vP.y+p.x*.11-p.y*.05+(textureLod(uRausch,p*.00041+.3,2.).r-.5)*150.)/34.,l1=textureLod(uRausch,vec2((p.x-p.y)*.0007+.2,st*.13),1.).g,l2=textureLod(uRausch,vec2((p.x-p.y)*.0021,st*.27+.3),max(0.,log2(L/500.)+.5)).b,lk=smoothstep(.30,.62,texture(uRausch,vec2(p.x+p.y,vP.y*2.)*.0019+.7).r);
  vec3 g=mix(vec3(.128,.122,.116),vec3(.188,.146,.102),smoothstep(.40,.62,l1));g=mix(g,vec3(.066,.066,.069),smoothstep(.52,.68,l2)*.7*lk);g=mix(g,vec3(.235,.220,.192),smoothstep(.47,.30,l2)*.6*lk);
  g*=(.34+1.32*a.w)*mix(1.,.45+1.1*b.w,.7)*(.80+.4*r2.r);g*=1.-.42*bm.r;nd=(a.xyz*.85+b.xyz*.55)*(.55+.6*lk);
  // Schutt: feiner, heller, ohne Kanten, zieht aus den Rinnen herunter
  float su=smoothstep(.22,.70,bm.g+(r2.g-.5)*.5);g=mix(g,vec3(.205,.190,.166)*(.72+.55*r2.r+.3*(b.w-.5)),su);nd*=1.-.8*su;
  ${WEIT?'g=mix(g,vec3(dot(g,vec3(.33)))*vec3(2.05,1.38,.86),wu*.9);':''}c=mix(c,g,fw);r=mix(r,.88,fw);n=normalize(mix(n,vec3(0.,0.,1.),fw));sk=mix(sk,.4+((a.w-.5)*.9+(b.w-.5)*.4+nd.y*.25)*mix(1.,.8,uSchnee),fw);nd*=mix(1.,.55,uSchnee);}
 float wy=vP.y-uPegel,nass=max(kies,smoothstep(.02,.2,uPegel))*smoothstep(.9,.1,wy+(r3.r-.5)*.3);c*=mix(1.,.42,nass);r=mix(r,.25,nass*.8);if(wy<0.){float un=smoothstep(.0,-.7,wy);c*=mix(1.,2.1,un);r=mix(r,.92,un);}
 float ss=mix(hoch*smoothstep(.40,.72,N.y+(r2.r-.5)*.35+(r1.g-.5)*.3),smoothstep(.17,.42,bm.b+(sk-.4)*.55+nd.y*.30+(r2.r-.5)*.3)*step(.02,bm.b),bw);ss*=1.-smoothstep(.05,.7,uSchnee);if(ss>.01){c=mix(c,vec3(.80,.83,.88),ss);r=mix(r,.6,ss);n=mix(n,vec3(0.,0.,1.),ss*.6);nd*=1.-.75*ss;}${WEIT?'float eis=smoothstep(.5,.85,ma.g)*smoothstep(.55,.9,mi.b)*inn;if(eis>.01){float er,es;eV=normalize(cameraPosition-vP);eO=p;vec3 ec=eisFarbe(p,wy,N0,L,0.,er,es);c=mix(c,ec,eis);r=mix(r,er,eis);n=mix(n,vec3(0.,0.,1.),eis*(.55+.35*es));nd*=1.-eis;}':''}
 vec3 T1=normalize(vec3(1.,-N.x/max(N.y,.2),0.)-N*0.),B1=normalize(cross(T1,N));float ns=mix(1.,.25,smoothstep(30.,300.,L));ns*=1.+.35*nahB;vec3 nn=normalize(T1*n.x*ns*1.1-B1*-n.y*ns*-1.1+N*n.z);nn=normalize(nn+nd*fw-vec3(vG.x,0.,vG.y));${WEIT?'if(wu>.004)nn=normalize(nn-vec3(wg.x,0.,wg.y));':''}
 vec3 far=vec3(0.);if(L>200.){vec4 q=texture(uRausch,p*.012+ve.rg*.6);nn=normalize(nn+vec3(q.r-.5,0.,q.g-.5)*.5*smoothstep(200.,900.,L)*(1.-fw));}
 // verbrannter Boden: schwarz, am Rand ausgefranst, frisch noch mit Glut
 vec2 br=brandAn(p+(vec2(r2.r,r3.g)-.5)*6.);if(br.x>.01){float b=smoothstep(.22,.55,br.x+(r3.r-.5)*.35+(r2.b-.5)*.3)*(1.-.8*wF);c=mix(c,mix(vec3(.016,.014,.013),vec3(.085,.080,.075),smoothstep(.60,.75,r3.b))*(.7+.7*r2.g),b*.95);r=mix(r,.96,b);br.y*=b;}
 // Pfuetzen: Senken im Gelaende laufen zuerst voll und trocknen zuletzt
 vec3 dk=deckeAn(vP+vec3((r3.r-.5)*.5+(r2.g-.5)*.4,0.,(r3.b-.5)*.5));float pw=max(dk.x,min(uPfu,uPfu*(.35+dk.x)));if(pw>.05&&wy>.1&&L<160.){float mu=0.;if(uPfu>.03&&L<120.){float h0=hoehe(p);mu=smoothstep(.0,.20,(hoehe(p+vec2(5.,0.))+hoehe(p-vec2(5.,0.))+hoehe(p+vec2(0.,5.))+hoehe(p-vec2(0.,5.)))*.25-h0)*uPfu;}float f=smoothstep(.55,.67,texture(uRausch,p*.061).r*.55+texture(uRausch,p*.17+.4).g*.30+r3.b*.18-.42*(1.-pw)-.06*wald+.20*mu+.13*min(dk.z,1.))*smoothstep(.965,.992,N.y)*(1.-wF)*(1.-.75*gr*(1.-pfad)*(1.-.8*mu));c*=1.-.55*f;r=mix(r,.03,f);vec2 z=vec2(0.);if(f>.05&&L<26.&&uWolken>=0.){for(int k=0;k<2;k++){vec2 q=p*(k==0?3.1:4.3)+float(k)*7.7,i=floor(q);vec2 h=hash2(i+float(k)*13.);float t=fract(uZeit*(.9+.5*h.y)+h.x);vec2 d=fract(q)-.5-(h-.5)*.5;float l=length(d);z+=d/(l+.01)*sin((l-t*.42)*46.)*smoothstep(.07,.0,abs(l-t*.42))*(1.-t)*smoothstep(.02,.3,uRegen);}}nn=normalize(mix(nn,vec3(z.x*.22,1.,z.y*.22),f));}
 // Rinnsale: wo Regenwasser zusammenlaeuft, zieht es als schmales, glaenzendes Band den Hang hinab
 float ge=smoothstep(.03,.11,length(N.xz));/* nur wo es Gefaelle hat, auf ebenem Boden stehen Pfuetzen */if(dk.z>.03&&ge>.01&&uLag.w>1.5&&L<45.){float z=ge*smoothstep(.16,.42,dk.z*(.55+.9*texture(uRausch,p*.37).r)+(r3.g-.5)*.12)*(1.-wF*.5)*smoothstep(45.,30.,L);if(z>.01){vec2 ab=N0.xz/max(length(N0.xz),.02);float v=uZeit*(.35+2.2*length(N0.xz)),a0=fract(v),a1=fract(v+.5);vec2 q=p*1.7;vec2 w0=texture(uRausch,q-ab*a0*1.2).rg,w1=texture(uRausch,q-ab*a1*1.2+.37).rg,ww=mix(w0,w1,abs(a0*2.-1.))-.5;c*=1.-.45*z;r=mix(r,.05,z);nn=normalize(mix(nn,vec3(ww.x*.22+N0.x,1.,ww.y*.22+N0.z),z*.85));}}
 schneeLage(c,r,mix(nn,N,fw*.45),vP,kies*step(wy,.15)*2.-uTau*.22*wald+br.x*.5+fw*(.13+1.1*(texture(uRausch,p*.0031+vP.y*.0023+.2).r-.5))${Q.druck?'+drD*(1.-uSchnee)*.8*step(.01,uSchnee)':''},sk);
 vec3 V=normalize(cameraPosition-vP);float sh=schatten(vP,N0)*vBs;
#ifdef DRUCK
 // erst jetzt, damit an den Waenden der Eindruecke der Schnee liegen bleibt. Zusammengedrueckt ist er glatter und blaeulicher, Sand und Erde sind dort dunkler
 if(drD>0.||dot(drG,drG)>0.){float d=sat(drD*1.7);nn=normalize(mix(nn,N,d*mix(.3,.75,drN))-vec3(drG.x,0.,drG.y));c*=mix(vec3(1.),mix(${WEIT?'mix(vec3(.50,.47,.44),vec3(.86,.84,.82),sa*wu)':'vec3(.50,.47,.44)'},vec3(.86,.91,.99),drN),d);r=mix(r,.34,d*uNass*(1.-drN));sh*=drS;ao*=1.-.42*drD;}
#endif
#ifdef RELIEF
 sh*=mix(reS,1.,sat(uSchnee*1.6));
#endif
 c=beleuchte(c,r,vec3(.03),nn,V,vP,ao*mix(1.,${WEIT?'mix(.62,.44,re)':'.62'},wald*inn),sh);if(br.y>.01){/* verdreht und verzogen, dazu in Nestern: das reine Muster wiederholte sich alle halben Meter und sah aus wie eine Tapete */float g=smoothstep(.50,.78,texture(uRausch,mat2(.62,.47,-.47,.62)*p+r2.rg*1.3+uZeit*.003).r*.55+texture(uRausch,mat2(-1.9,2.6,-2.6,-1.9)*p+r3.gb*.5-uZeit*.007).g*.5)*smoothstep(.36,.64,r2.b*.55+texture(uRausch,p.yx*.107+.3).g*.45)*1.5;c+=vec3(2.0,.36,.04)*g*br.y*(.75+.25*sin(uZeit*3.+r3.r*30.));}
 ${WEIT?'vec3 cn=nebel(c,vP);if(L>2700.){vec3 d=(vP-cameraPosition)/L;cn=mix(cn,nebel(himmelTief(d,2.),cameraPosition+d*mix(7000.,1400.,smoothstep(0.,.12,d.y))),smoothstep(2700.,3800.,L));}gl_FragColor=vec4(cn,SPIEGELT);':'c=nebel(c,vP);gl_FragColor=vec4(c,SPIEGELT);'}}`});
  // Das Fernbild nimmt alle Kacheln, das Bild nur die im Blick, jede Schattenstufe nur die in ihrem Ausschnitt
  const netz=(g,...l)=>{const M=fest(lagen(new T.Mesh(g,this.gelM),...l));M.frustumCulled=false;M.renderOrder=5;this.K.D.add(M);return M},teil=()=>{const h=new T.InstancedBufferGeometry;h.setAttribute('position',g.attributes.position);h.setIndex(g.index);const a=new T.InstancedBufferAttribute(new Float32Array(600*3),3);a.setUsage(T.DynamicDrawUsage);h.setAttribute('iK',a);h.instanceCount=0;return h};
  this.gM=netz(g,2);{const h=teil();this.gB=new Blick(this.K,netz(h,0,3),600,[[h.attributes.iK,3]])}this.gS=[0,1,2].map(()=>netz(teil(),1));this.gH=new Map;
  const F=new T.Frustum,m=new T.Matrix4,sp=new T.Sphere;this.K.vorStufe=(i,k)=>{F.setFromProjectionMatrix(m.multiplyMatrices(k.projectionMatrix,k.matrixWorldInverse));const B=this.gB,O=B.O,q=B.F[0].q;this.gS.forEach((M,j)=>{M.visible=j===i});const h=this.gS[i].geometry,a=h.attributes.iK,A=a.array;let n=0;
   for(let j=0,o=0;j<B.n;j++,o+=4){sp.center.set(O[o],O[o+1],O[o+2]);sp.radius=O[o+3];if(!F.intersectsSphere(sp))continue;A[n]=q[j*3];A[n+1]=q[j*3+1];A[n+2]=q[j*3+2];n+=3}h.instanceCount=n/3;a.clearUpdateRanges();if(n){a.addUpdateRange(0,n);a.needsUpdate=true}}}
 kacheln(c){const a=this.gK.array;let n=0;const f=(x,z,s)=>{const dx=Math.max(x-c.x,0,c.x-x-s),dz=Math.max(z-c.z,0,c.z-z-s),dy=Math.max(0,c.y-400);const d=Math.hypot(dx,dz,dy);if(s>64&&d<s*(s>512?1.1:1.35)||Q.form&&s>(Q.form>1?8:16)&&d<s*.9){s/=2;f(x,z,s);f(x+s,z,s);f(x,z+s,s);f(x+s,z+s,s)}else if(n<600){a[n*3]=x;a[n*3+1]=z;a[n*3+2]=s;n++}};this.form?.neu();this.wurzeln(c,f);this.gM.geometry.instanceCount=n;this.gK.needsUpdate=true;
  // Umkreis je Kachel: Hoehe an neun Stellen, dazwischen reichlich Luft
  const B=this.gB;B.leer();for(let i=0;i<n;i++){const x=a[i*3],z=a[i*3+1],s=a[i*3+2],k=x+'_'+z+'_'+s;let e=this.gH.get(k);if(!e){let u=1e9,o=-1e9;for(let p=0;p<3;p++)for(let q=0;q<3;q++){const h=this.hoehe(x+p*s/2,z+q*s/2);u=Math.min(u,h);o=Math.max(o,h)}if(this.gH.size>4000)this.gH.clear();this.gH.set(k,e=[(u+o)/2,Math.hypot(s*.7072,(o-u)/2+s*.3+3)])}
   const j=B.neu(x+s/2,e[0],z+s/2,e[1],0);B.F[0].q.set([x,z,s],j*3)}B.fertig()}
 // groesste Kacheln, die dann nach Entfernung geteilt werden
 wurzeln(c,f){f(-4096,-4096,8192)}
 // ---------- Baeume ----------
 baeume(){const INST=`attribute vec4 iA,iB;vec3 dreh(vec3 p,float r){float c=cos(r),s=sin(r);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}`;
  const FADE=`varying vec4 vF;`;
  const LAUB=`vec3 laubLicht(vec3 alb,vec3 n,vec3 v,vec3 p,float ao,float sh){float nl=dot(n,uSonne);float d=sat(nl*.75+.25);vec3 c=alb/PI*(umgebung(n)*ao+uSonneF*d*sh*mix(.6,1.,ao));${Q.fern?'/* Gegenlicht: duenne Zweige am Rand der Krone lassen die Sonne durch, das dichte Innere nicht. Ein Zweig im Schatten des naechsten bekommt noch etwas ab */float ge=sat(dot(-v,uSonne)),du=smoothstep(.30,.95,ao),tr=(pow(ge,7.)*3.6+pow(ge,2.)*.85)*mix(.22,1.35,du)+.34*sat(-nl);sh=mix(sh,sqrt(max(sh,0.)),.5*ge*du);if(ge>.25&&uSonne.y>0.)sh=max(sh,schatten(p+uSonne*1.15,vec3(0.))*.62*du*smoothstep(.25,.75,ge));':'float tr=pow(sat(dot(-v,uSonne)),4.)*1.25+.32*sat(-nl);'}c+=alb*sqrt(alb)*vec3(1.75,1.70,.80)/PI*uSonneF*tr*sh*mix(.45,1.,ao);c+=uSonneF*sh*ao*.035*pow(sat(dot(reflect(-v,n),uSonne)),12.);return c+feuer(p,n,alb);}
// Schneelast auf den Zweigen: erst wenn wirklich Schnee liegt, oben auf den Buescheln, innen und unten bleibt es gruen. Bei Tauwetter faellt sie zuerst
void schneeLast(inout vec3 c,vec3 n,vec3 p,float ao){float us=uSchnee-uTau*.8;if(us<.25||p.y<uPegel)return;float k=texture(uRausch,p.xz*.23+p.y*.11).r*.6+texture(uRausch,p.xz*1.1-p.y*.7).g*.4;float s=smoothstep(.25,.85,us)*smoothstep(.44,.82,n.y+(k-.45)*1.2+(ao-.6)*.5);c=mix(c,vec3(.70,.75,.83),s*.90);}`;
  // Tonwert je Art und Baum: Fichten blaugruen bis gelbgruen, Laerchen gelbgruen bis kupfern
  const TON=`vec3 ton(vec3 c,float a,float r){float l=dot(c,vec3(.3,.6,.1));float q=fract(r*7.31);if(a>1.5){c=mix(c,l*vec3(1.22,1.04,.26),smoothstep(.34,.08,q)*.75);c=mix(c,c*vec3(1.,.74,.62),smoothstep(.60,.95,q)*.8);/* Laerchen: im Herbst leuchtend golden, im Fruehling hellgruen */c=uJz>0.?mix(c,l*mix(vec3(2.05,1.12,.14),vec3(2.0,.86,.13),q),uJz*.88):mix(c,l*vec3(.94,1.24,.28),-uJz*.8);return c*(.58+.26*r);}c=mix(c*vec3(.86,1.,1.10),c*vec3(1.16,1.04,.72),q);return c*(a>.5?1.02:1.12)*(.80+.42*r);}`;
  this.LAUB=LAUB;
  const vNah=(nadel)=>INST+`uniform float uS;varying vec3 vP,vN;varying vec2 vU;varying float vAO,vL,vR;${FADE}
void main(){vec3 q=position.xyz*uS;vec3 P=dreh(q,iB.x)*iA.w;vN=dreh(normal.xyz,iB.x);float fl=(position.y*uS*.012)*(position.y*uS*.012)+uvFlex;if(iB.y>0.){float ka=fract(iB.y)*1.62,kr=floor(iB.y)/64.*6.2831853;vec3 k=vec3(cos(kr),0.,-sin(kr));float co=cos(ka),si=sin(ka);P=P*co+cross(k,P)*si+k*dot(k,P)*(1.-co);vN=vN*co+cross(k,vN)*si+k*dot(k,vN)*(1.-co);fl*=1.-smoothstep(.1,.9,ka);}vec3 w=P+iA.xyz;${nadel?'if(uSchnee>.25){/* Schneelast: die Zweige haengen, aussen mehr als innen */float la=smoothstep(.25,.9,uSchnee-uTau*.7)*min(length(q.xz)*.16,.34);w.y-=la*iA.w*(.75+.5*sin(iB.z*40.+q.y*3.));}':''}w=wind(w,fl*iA.w,iB.z*6.28);${nadel?'w.y+=blaetter(w)*.012;w.xz+=blaetter(w.zyx)*.010;':''}vP=w;vU=uv;vAO=nAO;vL=q.y;vR=iB.z;vF=vec4(distance(iA.xyz,uKam),iB.w,${nadel?'0.':'length(q.xz)'},brandAn(iA.xz).x);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
  // Attribute position.w (Biegung) und normal.w (Verschattung) ueber vec4-Attribute
  const kopfV=`attribute vec4 pos4,nor4;\n#define uvFlex (pos4.w*.10)\n#define nAO nor4.w\n`;
  const FD=`uniform vec2 uB;bool weg(float d){float k=ign(gl_FragCoord.xy);return (d>uB.y-6.&&(d-uB.y+6.)/6.>k)||(uB.x>0.&&d<uB.x&&(uB.x-d)/6.<1.-0.&&(d-uB.x+6.)/6.<=k);}
// Zweige dicht vor den Augen loesen sich auf, sonst liegen sie als schwarze Balken im Bild; der Stamm bleibt
bool vorAugen(vec3 p,float stamm){return ign(gl_FragCoord.xy)>=max(stamm,smoothstep(.95,1.6,distance(p,cameraPosition)));}`;
  // Rinde: nah wandert der Blick durch das Relief (Hoehe in der Deckung des Bildes). uL: Rindenbild, bei Kiefern oben orange Spiegelrinde. Moos am Fuss und auf der Wetterseite
  const fHolz=`precision highp sampler2DArray;varying vec3 vP,vN;varying vec2 vU;varying float vAO,vL,vR;${FADE}${FD}uniform sampler2DArray tRF,tRN,tBF;uniform float uL,uH;
void main(){if(uPass<.5&&(weg(vF.x)||vorAugen(vP,1.-smoothstep(.24,.75,vF.z))))discard;if(uPass>.5){gl_FragColor=vec4(1.);return;}vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.);vec3 V=normalize(cameraPosition-vP);float D=distance(vP,cameraPosition);vec2 uv=vU,dx=dFdx(uv),dy=dFdy(uv);
 float tief=1.;${FEIN()?`if(D<9.){vec3 a=dFdx(vP),b=dFdy(vP);vec3 x=cross(b,n),y=cross(n,a);float de=dot(a,x);vec2 g=vec2(dot(V,x),dot(V,y))/(abs(de)>1e-12?de:1e-12);vec2 sc=(dx*g.x+dy*g.y)/max(dot(n,V),.28)*.030*smoothstep(9.,5.,D);sc*=min(1.,.09/(length(sc)+1e-5));float h=1.,st=1./9.,ha=1.;float j=ign(gl_FragCoord.xy);vec2 u2=uv+sc*st*j*-1.;h-=st*j;for(int i=0;i<9;i++){ha=textureGrad(tRF,vec3(u2,uL),dx,dy).a;if(ha>=h)break;u2-=sc*st;h-=st;}uv=u2;tief=mix(1.,.45+.65*ha,smoothstep(9.,4.,D));}`:''}
 vec4 z=texture(uRausch,vec2(vP.x+vP.z*.7,vP.y*.8)*.35);vec4 a=textureGrad(tRF,vec3(uv,uL),dx,dy);if(uL>1.5&&D<14.)a=mix(a,textureGrad(tRF,vec3(uv+vec2(.37,.41),uL),dx,dy),smoothstep(.42,.58,z.b));vec3 m=textureGrad(tRN,vec3(uv,uL),dx,dy).rgb;vec3 c=a.rgb*tief;float st=vF.y,h=vP.y-st,l=dot(c,vec3(.33));
 if(uL<.5)c*=vec3(1.18,1.10,1.04);else if(uL<1.5){float o=smoothstep(.20,.55,vL/uH+(a.a-.5)*.12);c=mix(c*1.15,l*vec3(2.55,1.30,.62)*1.05,o*.85);}else c=c*vec3(1.75,1.52,1.30);
 vec3 nn=stoerNormal(n,vP,vU,nrm(m.rg)*vec3(1.35,1.35,1.));float ro=mix(.72,.95,m.b);vec4 z2=texture(uRausch,vec2(vP.x-vP.z,vP.y)*1.9);
 float mo=smoothstep(.40,.72,z.r*.55+z2.g*.35+.16*dot(n.xz,vec2(-.6,.8))+.42*smoothstep(1.1,.0,h)+.10*vR-.14*a.a)*smoothstep(4.2,.2,h);if(mo>.01){vec4 g=texture(tBF,vec3(vU*vec2(.55,.55),8.));c=mix(c,g.rgb*vec3(.80,.92,.70)*(.55+.6*g.a),mo*.92);ro=mix(ro,.95,mo);}c=mix(c,vec3(dot(c,vec3(.3,.6,.1))),uSchnee*.35);
 float fu=smoothstep(.16,-.02,h+(z2.r-.5)*.16);c=mix(c,vec3(.085,.056,.032)*(.6+.9*z2.b),fu*.75);
 if(vF.w>.05)c=mix(c,vec3(.020,.018,.017)*(.5+1.2*z2.b),smoothstep(.05,.5,vF.w)*smoothstep(9.,2.,h)*.95);schneeDecke(c,ro,nn,vP,.35);if(uSchnee>.3){/* der Wind treibt ihn an die Wetterseite des Stamms */float w=smoothstep(.3,.85,uSchnee-uTau)*smoothstep(.42,.74,dot(n.xz,vec2(-.6,.8))*.62+(z.g-.4)*.75+(a.a-.5)*.35+.25*smoothstep(2.2,.0,h));c=mix(c,vec3(.74,.79,.86),w*.9);ro=mix(ro,.7,w);}float sh=schatten(vP,n);gl_FragColor=vec4(nebel(beleuchte(c,ro,vec3(.025),nn,V,vP,vAO*mix(1.,tief,.6),sh),vP),1.);}`;
  const fNadel=`precision highp sampler2DArray;varying vec3 vP,vN;varying vec2 vU;varying float vAO,vL,vR;${FADE}${FD}uniform sampler2DArray tTF,tTN;uniform float uL;${TON}${LAUB}
void main(){if(uPass<.5&&(weg(vF.x)||vorAugen(vP,0.)))discard;vec4 a=texturB(tTF,vec3(vU,uL),uMip-.9);float al=a.a;vec2 dx=dFdx(vU*vec2(2048.,1024.)),dy=dFdy(vU*vec2(2048.,1024.));float lod=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));al*=1.+max(0.,lod-.9)*.13;if(uPass>.5){if(al<.38)discard;gl_FragColor=vec4(1.);return;}float A=sat((al-.42)/max(fwidth(al),.08)+.5);if(A<.04)discard;
 vec3 m=texture(tTN,vec3(vU,uL)).rgb;vec2 q=m.rg*2.-1.;vec3 n=normalize(normalize(vN)+vec3(q.x,q.y*.4,-q.x*.6+q.y*.6)*.45);float ao=vAO*mix(.62,1.08,m.b);
 vec3 c=ton(a.rgb,uL,vR);if(vF.w>.05){float q=fract(vR*37.+vL*.23);if(uPass<.5&&fract(floor(vP.x*7.)*.37+floor(vP.y*7.)*.61+floor(vP.z*7.)*.83)<vF.w*.62)discard;c=mix(c,vec3(.030,.020,.013)*(.5+q),smoothstep(.05,.5,vF.w)*.93);}float ro=.7;schneeLast(c,normalize(n+vec3(0.,.25,0.)),vP,m.b);vec3 V=normalize(cameraPosition-vP);float sh=schatten(vP,vec3(0.));gl_FragColor=vec4(nebel(laubLicht(c,n,V,vP,ao,sh),vP),A);}`;
  this.bauteile={INST,FADE,FD,LAUB,kopfV,vNah};this.nah=[];const MAX=[160*Math.max(1,(Q.baum0/34)**2),1400*Math.max(1,(Q.baum1/120)**2)].map(Math.ceil);const dyn=(n,k)=>{const a=new T.InstancedBufferAttribute(new Float32Array(n*k),k);a.setUsage(T.DynamicDrawUsage);return a};
  const grenz=[{value:new T.Vector2(0,Q.baum0)},{value:new T.Vector2(Q.baum0,Q.baum1)}];this.grenz=grenz;
  // Holz und Nadeln eines Baums teilen sich die Liste. Fuers Bild und den Spiegel kommt nur auf die Karte, was im Blick liegt, fuer die Sonne je Schattenstufe, was hineinreicht
  const baumSatz=(t,l,mats)=>{
   const satz=(...lag)=>{const iA=dyn(MAX[l],4),iB=dyn(MAX[l],4),L=[0,1].map(nd=>{const s=this.G['baum'+t+(nd?'n':'')].lod[l],g=new T.InstancedBufferGeometry;g.setAttribute('position',s.attributes.position);g.setAttribute('normal',s.attributes.normal);g.setAttribute('pos4',s.attributes.position);g.setAttribute('nor4',s.attributes.normal);g.setAttribute('uv',s.attributes.uv);g.setIndex(s.index);g.setAttribute('iA',iA);g.setAttribute('iB',iB);g.instanceCount=0;const M=lagen(new T.Mesh(g,mats[nd]),...lag);M.frustumCulled=false;M.visible=false;M.renderOrder=nd?3:1;this.K.D.add(M);return M});return{iA,iB,L}};
   const h=satz(0,3),b=new Blick(this.K,h.L[0],MAX[l],[[h.iA,4],[h.iB,4]]);b.mit=[h.L[1]];const u=[0,1].map(nd=>{const e=this.G['baum'+t+(nd?'n':'')],g=e.lod[l];g.boundingSphere??g.computeBoundingSphere();return[g.boundingSphere.center.y*e.s,(g.boundingSphere.radius+Math.hypot(g.boundingSphere.center.x,g.boundingSphere.center.z))*e.s]}),o=Math.max(...u.map(e=>e[0]+e[1])),n=Math.min(...u.map(e=>e[0]-e[1]));
   this.nah.push({t,l,b,y:(o+n)/2,r:(o-n)/2,s:[0,1,2].map(()=>satz(1))})};
  for(let t=0;t<8;t++)for(let l=0;l<2;l++)baumSatz(t,l,[0,1].map(nd=>{const e=this.G['baum'+t+(nd?'n':'')];return material({name:'baum',side:T.DoubleSide,a2c:nd,uniforms:{...(WEIT?RISS:{}),...(nd?this.we:{...this.ri,tBF:this.x.tBF}),uL:{value:RINDE[t]},uH:{value:e.h},uS:{value:e.s},uB:grenz[l]},v:kopfV+vNah(nd),f:nd?fNadel:fHolz})}));
  // spaeter geladene Arten (regenland.js): stoff(nd,uB) baut Holz und Laub fuer eine Stufe
  this.baumDazu=(t,stoff)=>{for(let l=0;l<2;l++)baumSatz(t,l,[0,1].map(nd=>stoff(nd,grenz[l])));this.nahT=null};
  {const F=new T.Frustum,m=new T.Matrix4,sp=new T.Sphere,alt=this.K.vorStufe;this.K.vorStufe=(i,k)=>{alt(i,k);F.setFromProjectionMatrix(m.multiplyMatrices(k.projectionMatrix,k.matrixWorldInverse));for(const e of this.nah){for(let j=0;j<3;j++)if(j!==i)for(const M of e.s[j].L)M.visible=false;const{iA,iB,L}=e.s[i],O=e.b.O,[A,B]=e.b.F;let n=0;
   for(let q=0,o=0;q<e.b.n;q++,o+=4){sp.center.set(O[o],O[o+1],O[o+2]);sp.radius=O[o+3]+1;if(!F.intersectsSphere(sp))continue;for(let x=0;x<4;x++){iA.array[n*4+x]=A.q[o+x];iB.array[n*4+x]=B.q[o+x]}n++}
   for(const a of[iA,iB]){a.clearUpdateRanges();if(n){a.addUpdateRange(0,n*4);a.needsUpdate=true}}for(const M of L){M.geometry.instanceCount=n;M.visible=n>0}}}}
  // Raster
  // Auf scharfen Kaemmen liegt das vereinfachte ferne Gelaende tiefer als die Hoehenkarte: Baeume dort absenken oder weglassen
  const kamm=(b,R,weg)=>{const o={n:0,x:[],y:[],z:[],t:[],s:[],r:[]};for(let i=0;i<b.n;i++){const x=b.x[i],z=b.z[i];/* zuerst, denn ausserhalb des Rasters ist jede Hoehe teuer */if(this.ohne?.(x,z))continue;const h=this.hoehe(x,z);let e=0;for(const[u,v]of[[R,0],[0,R],[R*.7,R*.7],[R*.7,-R*.7]])e=Math.max(e,h-(this.hoehe(x+u,z+v)+this.hoehe(x-u,z-v))/2);if(e>weg&&Math.hypot(x-INSELN[0][1],z-INSELN[0][2])>20)continue;o.x.push(x);o.y.push(b.y[i]-(weg<8?0:Math.max(0,e-.5)));o.z.push(z);for(const k of'tsr')o[k].push(b[k][i]);o.n++}for(const k of'xyztsr')o[k]=Float32Array.from(o[k]);return o};
  const n0=[this.bI.n,this.bA.n];this.bI=kamm(this.bI,30,4.5);this.bA=kamm(this.bA,48,9);this.kammWeg=[n0[0]-this.bI.n,n0[1]-this.bA.n,...n0];
  // Baeume auf den Lagerplaetzen bleiben in der Liste (die Nummer bestimmt ihren Zufall), werden aber nie gezeigt
  {const b=this.bI;b.weg=new Uint8Array(b.n);for(let i=0;i<b.n;i++){const{p,d}=naechster(b.x[i],b.z[i]);if(d<p.frei)b.weg[i]=1;else if(d<p.r1+3)b.y[i]=this.hoehe(b.x[i],b.z[i])}}
  for(const b of[this.bI,this.bA]){b.a=new Uint8Array(b.n);b.m=new Float32Array(b.n);for(let i=0;i<b.n;i++){const[a,m]=baumArt(b.t[i],b.x[i],b.z[i]);b.a[i]=a;b.m[i]=b.s[i]*m}}
  const Z=this.zelle=32;this.bZ=new Map;const b=this.bI;for(let i=0;i<b.n;i++){if(b.weg[i])continue;const k=bK(Math.floor(b.x[i]/Z),Math.floor(b.z[i]/Z));let a=this.bZ.get(k);if(!a)this.bZ.set(k,a=[]);a.push(i)}
  // Fernansichten
  const q=new T.BufferGeometry;q.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,-1,1,0,1,1,0],3));q.setIndex([0,1,2,2,1,3]);const im=this.imp;
  const vI=INST+`${WEIT?'uniform vec4 uTR;':''}uniform vec2 uM[8];uniform float uNah;varying vec3 vP;varying vec2 vU;varying float vL,vR,vO,vD,vW,vH,vB,vBs;varying vec3 vK;void main(){if(iB.y>.5){gl_Position=vec4(0.,0.,-9.,1.);return;}vB=brandAn(iA.xz).x;float ty=iB.w;int k=int(ty+.5);vec2 g=uM[k];vec3 c=iA.xyz;vec3 dd=uKam-c;float L=length(dd);vec2 d=uPass>.5?normalize(uSonne.xz+1e-4):normalize((cameraPosition-c).xz+1e-4);vD=L;float w=atan(d.x,d.y)-iB.x;vW=w/6.2831853*8.+16.;vU=vec2(position.x*.5+.5,position.y);vec3 p=c+vec3(d.y,0.,-d.x)*position.x*g.x*iA.w+vec3(0.,position.y*g.y*iA.w,0.);float f=position.y*position.y*.05*iA.w;p=wind(p,f*2.,iB.z*6.28);if(uPass>.5)p+=vec3(d.x,0.,d.y)*0.;vP=p;vBs=bergSch(p);vL=iB.y;vR=iB.z;vO=iB.x;vH=ty;vK=vec3(d.x,0.,d.y);if(L<uNah-7.||(uPass>.5&&uPass<1.5&&L>260.)${WEIT?'||(uPass<.5&&L>3350.)||(uTR.z>uTR.x&&c.x>=uTR.x&&c.z>=uTR.y&&c.x<uTR.z&&c.z<uTR.w)||(uTR.z>uTR.x&&max(abs(c.x),abs(c.z))<900.)':''})p=vec3(0.,-9999.,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
  const fI=`varying vec3 vP,vK;varying vec2 vU;varying float vL,vR,vO,vD,vW,vH,vB,vBs;uniform sampler2D tF,tN,tF2,tN2;uniform float uNah;${TON}${LAUB}
void main(){float k=ign(gl_FragCoord.xy);if(uPass<.5&&vD<uNah&&(vD-uNah+6.)/6.<=k)discard;float f=fract(vW),v=floor(vW);if(uPass<.5&&f>.35+.3*fract(k*7.3+vR))v+=1.;else if(uPass>.5&&f>.5)v+=1.;v=mod(v,8.);/* zwei Blaetter zu je vier Baumarten: beide im selben Stoff, sonst muesste jede Kachel zweimal gezeichnet werden */bool bl=vH>3.5;${Q.fern>1?`/* Der Baum steht zwischen zwei Ansichten. Seine Krone ist rund: was vorn liegt, wandert beim Drehen zur Seite. Um so viel wird jede Ansicht verschoben, dann decken sich beide */float vq=mod(floor(vW),8.);vec2 uq=vec2(vU.x*2.-1.,vU.y);float kr=mix(.95,.10,smoothstep(.10,1.,uq.y)),ti=sqrt(max(0.,1.-min(1.,uq.x*uq.x/(kr*kr))))*kr*.62;float f2=uPass>.5?step(.5,f):smoothstep(.12,.88,f);bool zw=uPass<.5&&f2>.02&&f2<.98&&vD<900.;v=zw?vq:mod(vq+step(.5,f2),8.);float dv=zw?f:f-step(.5,f2);vec2 uu=vec2(clamp(vU.x-ti*sin(dv*.7854)*.5,0.,1.),vU.y);`:'vec2 uu=vU;'}vec2 uv=vec2((v+uu.x*.98+.01)/8.,(floor(vH+.5)-(bl?4.:0.)+1.-uu.y*.995)/4.);vec2 gx=dFdx(vU)*vec2(.125,.25),gy=dFdy(vU)*vec2(.125,.25);vec4 a;if(bl)a=textureGrad(tF2,uv,gx,gy);else a=textureGrad(tF,uv,gx,gy);${Q.fern>1?`vec2 u2=uv;if(zw){float v2=mod(vq+1.,8.);u2=vec2((v2+clamp(vU.x-ti*sin((f-1.)*.7854)*.5,0.,1.)*.98+.01)/8.,uv.y);vec4 a2;if(bl)a2=textureGrad(tF2,u2,gx,gy);else a2=textureGrad(tF,u2,gx,gy);float w=f2*a2.a/max((1.-f2)*a.a+f2*a2.a,1e-3);a=vec4(mix(a.rgb,a2.rgb,w),mix(a.a,a2.a,f2));}`:''}vec2 sz=vec2(2048.,2048.);float lod=max(0.,.5*log2(max(dot(gx*sz,gx*sz),dot(gy*sz,gy*sz))));float al=a.a*(1.+lod*.10);if(uPass>.5){if(al<.45)discard;gl_FragColor=vec4(1.);return;}float A=sat((al-.45)/max(fwidth(al),.05)+.5);if(A<.04)discard;
 vec3 q;if(bl)q=textureGrad(tN2,uv,gx,gy).rgb;else q=textureGrad(tN,uv,gx,gy).rgb;${Q.fern>1?'if(zw){vec3 q2;if(bl)q2=textureGrad(tN2,u2,gx,gy).rgb;else q2=textureGrad(tN,u2,gx,gy).rgb;q=mix(q,q2,f2);}':''}vec3 n=vec3(q.r*2.-1.,0.,q.g*2.-1.);n.y=sqrt(max(.05,1.-dot(n.xz,n.xz)));float cs=cos(vO),sn=sin(vO);n=normalize(vec3(cs*n.x+sn*n.z,n.y,-sn*n.x+cs*n.z));
 float art=floor(vH+.5),wl=art>5.5?2.:art==2.||art==4.?1.:0.;vec3 c=ton(a.rgb,wl,vR);if(wl<1.5)c*=mix(1.,.45,smoothstep(1.02,1.25,a.r/max(a.g,.004)));if(vB>.05)c=mix(c,vec3(.032,.024,.018),smoothstep(.05,.5,vB)*.92);float ro=.8;schneeLast(c,normalize(n+vec3(0.,.25,0.)),vP,q.b);vec3 V=normalize(cameraPosition-vP);
 // Schatten vor der Krone abfragen: die eigene Karte im Schattenbild steht mitten im Baum und machte sonst die ganze Ansicht dunkel
 float sh=schatten(vP+vK*1.1+uSonne*1.9,vec3(0.))*vBs;gl_FragColor=vec4(nebel(laubLicht(c*1.08,n,V,vP,q.b*mix(.35,1.,smoothstep(.35,.95,q.b)),sh*mix(.22,1.,smoothstep(.40,.98,q.b))),vP),A);}`;
  Object.assign(this.bauteile,{vI,fI});/* fuer den Regenwald, regenland.js */this.uNah={value:Q.baum1};this.fernMat=[material({name:'fernbaum',side:T.DoubleSide,a2c:true,uniforms:{...this.uTR,tF:{value:this.im[0].f},tN:{value:this.im[0].n},tF2:{value:this.im[1].f},tN2:{value:this.im[1].n},uNah:this.uNah,uM:{value:im.slice(0,8).map(a=>new T.Vector2(...a))}},v:vI,f:fI})];
  this.fernQ=q;this.fernGruppen([[this.bI,256],[this.bA,1024]])}
 // Fernansichten in Gruppen von gr Metern. L: [[Liste,gr],...], Nummern von..bis; liefert die Netze
 fernGruppen(L,mats=this.fernMat,re=0/* 1: nur die Arten ab 8, der Regenwald */){const q=this.fernQ,neu=[];
  const grp=new Map;const fuege=([b,gr,von=0,bis=b.n])=>{for(let i=von;i<bis;i++){if(b.weg?.[i]===1||b.a[i]>7!==!!re)continue;const t=b.a[i]&7,k=gr?Math.floor(b.x[i]/gr)+'_'+Math.floor(b.z[i]/gr):'';let e=grp.get(k);if(!e)grp.set(k,e={A:[],B:[]});e.A.push(b.x[i],b.y[i]-.08,b.z[i],b.m[i]);e.B.push(b.r[i],b.weg?.[i]===2||this.kippt?.size&&this.kippt.has(kk(b.x[i],b.z[i]))?1:0,h32(b.id?b.id[i]:i,b.t[i]%8>=3?1:0,3),t)}};L.forEach(fuege);
  for(const e of grp.values()){const g=new T.InstancedBufferGeometry;g.setAttribute('position',q.attributes.position);g.setIndex(q.index);g.setAttribute('iA',new T.InstancedBufferAttribute(new Float32Array(e.A),4));g.setAttribute('iB',new T.InstancedBufferAttribute(new Float32Array(e.B),4));const bx=new T.Box3;for(let i=0;i<e.A.length;i+=4){const u=re?17:5;bx.expandByPoint(new T.Vector3(e.A[i]-u,e.A[i+1]-1,e.A[i+2]-u));bx.expandByPoint(new T.Vector3(e.A[i]+u,e.A[i+1]+(re?46:24),e.A[i+2]+u))}g.boundingSphere=bx.getBoundingSphere(new T.Sphere);g.boundingBox=bx;const M=fest(lagen(new T.Mesh(g,mats[0]),0,1,2,3));M.kasten=bx;M.kNah=re?this.rl.uNah:this.uNah;M.renderOrder=6;this.K.D.add(M);neu.push(M)}return neu}
 naheBaeume(c){const b=this.bI,Z=this.zelle,R=Q.baum1+4,z=this.nahT??=this.nah.reduce((o,n)=>{o[n.t*2+n.l]=n;return o},[]);for(const n of this.nah)n.b.leer();const x0=Math.floor((c.x-R)/Z),x1=Math.floor((c.x+R)/Z),z0=Math.floor((c.z-R)/Z),z1=Math.floor((c.z+R)/Z);
  for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){const a=this.bZ.get(bK(i,j));if(!a)continue;for(const k of a){if(b.weg[k])continue;const d=Math.hypot(b.x[k]-c.x,b.y[k]-c.y,b.z[k]-c.z);if(d>R)continue;const t=b.a[k];for(let l=0;l<2;l++){if(l===0?d>Q.baum0+3:d<Q.baum0-9)continue;const n=z[t*2+l];if(!n)break;/* Regenwald noch nicht geladen */const e=n.b,m=b.m[k],kip=this.kippt?.size?this.kippt.get(kk(b.x[k],b.z[k]))||0:0,y=b.y[k]-.08,q=e.neu(b.x[k],y+(kip?0:n.y*m),b.z[k],(kip?n.y+n.r:n.r)*m+.6,d);if(q<0)continue;const A=e.F[0].q,B=e.F[1].q,o=q*4;A[o]=b.x[k];A[o+1]=y;A[o+2]=b.z[k];A[o+3]=m;B[o]=b.r[k];B[o+1]=kip;B[o+2]=h32(b.id?b.id[k]:k,b.t[k]%8>=3?1:0,3);B[o+3]=b.y[k]}}}
  for(const n of this.nah)n.b.fertig()}
 // Hoehe ueber dem Wasserspiegel (mit Flut)
 // pegel gilt, wo der Jaeger ist; pegelA draussen (tag.js): zu mehreren ist oft einer in der Hoehle und die anderen nicht
 pegelAn(x,z){const R=this.raumAn(x,z);return R?R.pegel||0:this.pegelA??this.pegel??0}
 hw(x,z){return this.hoehe(x,z)-this.pegelAn(x,z)}
 // Hoehe der Welle an einem Ort und Stroemung dort (see.js)
 welle(x,z){return this.raumAn(x,z)?0:welle(this,x,z)}
 strom(x,z,o){return strom(this,x,z,o)}
 baumNah(x,z,r,f,alle=0){const Z=this.zelle,b=this.bI;for(let i=Math.floor((x-r)/Z);i<=Math.floor((x+r)/Z);i++)for(let j=Math.floor((z-r)/Z);j<=Math.floor((z+r)/Z);j++)for(const k of this.bZ.get(bK(i,j))||[]){if(b.weg[k]&&!alle)continue;const d=Math.hypot(b.x[k]-x,b.z[k]-z);if(d<r)f(k,d)}}
 // Rodung: Baeume in den Kreisen [x,z,r] sind fort, solange name sie beansprucht (grosslager.js), [] gibt sie zurueck.
 // b.weg 1: stand hier nie, 2: gerodet. Kacheln des Weiten Landes fragen beim Entstehen gerodet(x,z)
 rode(name,L){const R=this.rodung??={},b=this.bI,alt=Object.values(R).flat();if(!L.length&&!R[name])return;if(L.length)R[name]=L;else delete R[name];
  const neu=Object.values(R).flat(),in_=(x,z)=>neu.some(([a,c,r])=>(x-a)**2+(z-c)**2<r*r),auf=new Set,zu=new Set;this.gerodet=neu.length?in_:null;
  for(const[x,z,r]of alt)this.baumNah(x,z,r,k=>{if(b.weg[k]===2&&!in_(b.x[k],b.z[k])){b.weg[k]=0;auf.add(kk(b.x[k],b.z[k]))}},1);
  for(const[x,z,r]of neu)this.baumNah(x,z,r,k=>{if(!b.weg[k]){b.weg[k]=2;zu.add(kk(b.x[k],b.z[k]))}},1);
  if(auf.size)this.zeigFern(auf,0);if(zu.size)this.zeigFern(zu,1);if(auf.size||zu.size){this.kC?.clear();this.neu=true;this.K.fernNeu=true}}
 // Fernbilder einzelner Baeume (Schluessel kk) aus- und einblenden
 zeigFern(S,w){for(const M of this.K.D.children){const a=M.geometry?.attributes,A=a?.iA?.array;if(!A||M.renderOrder!==6||!a.iB)continue;for(let i=0;i<A.length;i+=4)if(S.has(kk(A[i],A[i+2]))){a.iB.array[i+1]=w;a.iB.needsUpdate=true}}}
 // ---------- Felsen und Totholz ----------
 stamm(x,z,R,f){const b=this.bI;this.baumNah(x,z,R,k=>{if(b.a[k]<8/* die des Regenwalds: regenland.js */)f(b.x[k],b.z[k],.19*b.s[k]+.04,k)})}
 felsNah(x,z,R,f){if(!this.fZ||this.fZn!==this.fL.length){this.fZ=new Map;this.fZn=this.fL.length;for(const e of this.fL){const k=bK(Math.floor(e.x/16),Math.floor(e.z/16));(this.fZ.get(k)||this.fZ.set(k,[]).get(k)).push(e)}}for(let i=Math.floor((x-R)/16);i<=Math.floor((x+R)/16);i++)for(let j=Math.floor((z-R)/16);j<=Math.floor((z+R)/16);j++){const k=bK(i,j);for(const e of this.fZ.get(k)||[])f(e);if(this.fW)for(const e of this.fW.get(k)||[])f(e)}}
 felsen(){const f=this.fe;const L=this.fL=[];const q=new T.Quaternion,up=new T.Vector3(0,1,0),n=new T.Vector3,m=new T.Matrix4,p=new T.Vector3,s=new T.Vector3,qy=new T.Quaternion;
  // fels2 und fels3 sind reine Schauseiten ohne Ruecken und Flanken: von hinten durchsichtig, von der Seite ein duenner Vorhang. An ihrem Platz steht ein geschlossener Fels
  const add=(k,x,z,sc,r,ein,neig,extra)=>{const h0=this.hoehe(x,z);if(h0<-.5&&(k==='fels2'||k==='fels3')){k=k==='fels2'?'fels5':'fels7';sc*=1.25}
   if(k==='fels2'||k==='fels3'){const n=h32(Math.round(x*9),Math.round(z*9),31);[k,sc]=n<.4?['fels0',sc*1.3]:n<.7?['fels1',sc*1.2]:['fels7',sc*1.25]}
   const g=this.G[k];this.normale(x,z,n);n.lerp(up,1-neig).normalize();q.setFromUnitVectors(up,n);q.multiply(qy.setFromAxisAngle(up,r));p.set(x,this.hoehe(x,z)-ein,z);s.setScalar(sc*g.s);(this.fHin||L).push({k,x,z,y:p.y,m:m.clone().compose(p,q,s),r:sc*g.s,sch:g.schicht,z0:extra||h32(x*9,z*9)})};this.felsNeu=add;
  for(let i=0;i<f.n;i++){const{p:o,d}=naechster(f.x[i],f.z[i]);if(d<(o.stamm?20:10)||felsfrei(f.x[i],f.z[i]))continue;const t=f.t[i]|0,k='fels'+t;const sc=f.s[i]*(t===0?1.3:t===2?1.0:1);add(k,f.x[i],f.z[i],sc,f.r[i],.14*sc,.75)}
  const b=this.bI;for(let i=0;i<b.n;i+=23){const x=b.x[i]+3.2*Math.cos(i),z=b.z[i]+3.2*Math.sin(i);if(this.maske(x,z,0)<.35)continue;const{p:o,d}=naechster(x,z);if(d<(o.stamm?22:12)||felsfrei(x,z))continue;const h=h32(i,5);if(h<.32)add('stamm'+(h<.16?0:1),x,z,1.1+h32(i,6)*1.3,h32(i,7)*6.28,.05,1);else if(h<.5){add('stumpf',x,z,.7+h32(i,6)*.4,h32(i,7)*6.28,.05,.6);/* anderes Bild, gleiches Hindernis */if(h>.41){const e=L.at(-1),g=this.G.stumpfb;e.k='stumpfb';e.sch=g.schicht}}}
  // Bloecke und versunkene Staemme am Grund
  {let i=0;const w=q=>h32(i,q);const s=(x,z,gr)=>{i++;const h=this.hoehe(x,z);if(h>-1.1)return;const k=w(1);if(k<.10){add('stamm1',x,z,1.2+w(2)*1.1,w(3)*6.28,.42,.8,.95);return}const t=[1,4,5,6,8,9,11,12,14,15,16][w(4)*11|0],sc=(.25+w(5)**2.2*1.35)*gr;add('fels'+t,x,z,sc,w(3)*6.28,.22*sc,.5,.2+.6*w(6))};for(const[zc,l]of BECKEN)for(let j=0;j<46;j++){const z=zc+(h32(j,zc)-.5)*l*2.6;s(fluss(z)+(h32(j,zc,3)-.5)*22,z,1)}for(let j=0;j<330;j++){const a=h32(j,71)*6.283,r=Math.sqrt(.12+.88*h32(j,72))*150;s(SEE[0]+Math.cos(a)*r*1.25,SEE[1]+Math.sin(a)*r,1.35)}}
  // Furt: Steine an den Raendern der Kiesbank, in der Mitte bleibt es frei
  for(let i=0;i<46;i++){const w=q=>h32(i,q,9),x=FURT.x+(w(1)-.5)*30,s=w(2)<.5?-1:1,z=FURT.z+(x-FURT.x)*.16+s*(4.3+w(3)*4.2),sc=.16+w(4)**2*.62;add('fels'+[4,5,6,8,9,11,12,14,15,16][w(5)*10|0],x,z,sc,w(6)*6.28,.30*sc,.5,.2+.6*w(7))}
  // FEIN: in der Naehe kommt die feine Struktur der Felswand dazu (dieselbe Lage wie am Hang, von drei Seiten aufgelegt), sonst sind grosse Bloecke dicht davor verwaschen
  this.mFels=material({name:'fels',uniforms:{...this.d,...this.t,...(FEIN()?this.x:{})},defines:FEIN()?{FEIN:1}:{},v:GEL+`attribute vec3 iX;varying vec3 vP,vN;varying vec2 vU;flat varying float vS,vB;varying float vZ,vEr;void main(){vB=iX.z;vec4 w=instanceMatrix*vec4(position.xyz,1.);vP=w.xyz;vN=normalize(mat3(instanceMatrix)*normal.xyz);${Q.naesse?'/* Schnee liegt als Polster darauf */if(uSchnee>.2||uLag.w>.5){float d=schneeDick(deckeAn(vP+vec3(0.,.08,0.)).y)*1.3*smoothstep(.30,.85,vN.y);vP+=vec3(vN.x*.5,1.,vN.z*.5)*d;w=vec4(vP,1.);}':''}vEr=uV23.z>.5&&uPass<.5?vP.y-hoehe(vP.xz):9.;vU=uv;vS=iX.x;vZ=iX.y;gl_Position=projectionMatrix*viewMatrix*w;}`,
   f:`precision highp sampler2DArray;varying vec3 vP,vN;varying vec2 vU;flat varying float vS,vB;varying float vZ,vEr;uniform sampler2DArray tDF,tDN;
#ifdef FEIN
uniform sampler2DArray tBF,tBN;
#endif
#ifdef WSTEIN
/* gerechnete Dinge (Lage 18), vB nennt den Stoff: 3 Knochen, 4 Termitenerde, 5 versteinertes Holz, sonst geschichteter Sandstein */
vec3 wueStoff(vec3 c,float l,vec3 n){float d=clamp(l/max(dot(textureLod(tDF,vec3(.5,.5,vS),12.).rgb,vec3(.3,.5,.2)),.02),.35,1.9);vec4 z=texture(uRausch,vP.xz*.37+vP.y*.21);
 if(vB>4.5){float s=texture(uRausch,vec2(vU.x*2.7+vB*3.1,vU.y*.16)).r,t=texture(uRausch,vec2(vU.x*.9,vU.y*.09+vB)).g;vec3 h=mix(vec3(.150,.085,.058),vec3(.300,.170,.105),smoothstep(.30,.62,s));h=mix(h,vec3(.46,.37,.27),smoothstep(.56,.72,t)*.75);return h*(.55+.45*d);}
 if(vB>3.5)return mix(vec3(.300,.178,.108),vec3(.375,.245,.155),z.r)*(.50+.50*d);
 if(vB>2.5)return mix(vec3(.50,.45,.365),vec3(.60,.56,.475),z.g)*(.72+.28*d)*mix(.72,1.,smoothstep(-.5,.5,n.y));
 float y=vP.y*.155+.30*z.r+.05*z.b,b=texture(uRausch,vec2(y*.37,.27)).r,f=texture(uRausch,vec2(y*2.9,.71)).g;vec3 h=mix(vec3(.285,.168,.108),vec3(.445,.300,.190),smoothstep(.28,.66,b));h=mix(h,vec3(.500,.385,.270),smoothstep(.60,.78,f)*.55);h*=mix(.86,1.,smoothstep(.25,.45,f));
 /* dunkle Laeufe vom Regen, von oben her */float a=atan(n.x,n.z),la=smoothstep(.54,.70,texture(uRausch,vec2(a*.55+z.b*.05,vP.y*.018)).b)*smoothstep(.5,.1,abs(n.y));h*=1.-.34*la;return h*(.52+.48*d);}
#endif
void main(){if(uPass>.5){gl_FragColor=vec4(1.);return;}vec3 n=normalize(vN);vec4 a=texture(tDF,vec3(vU,vS));/* WSTEIN: Felsen der Wueste (wuestenland.js) */vec3 m=texture(tDN,vec3(vU,vS)).rgb;vec3 nn=stoerNormal(n,vP,vU,nrm(m.rg));vec3 c=a.rgb;float hz=step(5.5,vS)*step(vS,17.5);
#ifdef WSTEIN
 {/* flache Kuppen der gerechneten Felsen (Lage 18): von oben aufgelegt, sonst laeuft das Muster zur Mitte zusammen */vec2 uo=vP.xz/3.,ux=dFdx(uo),uy=dFdy(uo);float ob=step(17.5,vS)*smoothstep(.60,.86,n.y);vec4 a2=textureGrad(tDF,vec3(uo,vS),ux,uy);vec3 m2=textureGrad(tDN,vec3(uo,vS),ux,uy).rgb;nn=normalize(mix(nn,stoerNormal(n,vP,uo,nrm(m2.rg)),ob));c=mix(c,a2.rgb,ob);m=mix(m,m2,ob);}
 {float l=dot(c,vec3(.3,.5,.2));c=vS>17.5?wueStoff(c,l,n):vS>4.5&&hz<.5?mix(c,l*vec3(1.95,1.30,.80),.8)*1.35:mix(c,l*mix(vec3(1.42,1.08,.74),vec3(1.62,1.10,.68),vZ),.45)*mix(1.,1.18,1.-hz);}
#else
 c=mix(c*mix(vec3(.80,.84,.90),vec3(.95,.9,.82),vZ)*1.05,c*.9,hz);
#endif
 if(vB>1.5&&vB<2.5)c*=mix(vec3(1.48,1.44,1.50),vec3(1.95,1.80,1.74),fract(vB*7.3));
 float r=m.b,fk=0.;
#ifdef FEIN
   {vec3 q=vP*.62,X=dFdx(q),Y=dFdy(q);float D=distance(vP,cameraPosition);if(hz<.5&&D<9.){float na=smoothstep(9.,3.,D);vec3 g=pow(abs(n),vec3(4.));g/=g.x+g.y+g.z;
    vec4 d=textureGrad(tBF,vec3(q.zy,3.),X.zy,Y.zy)*g.x+textureGrad(tBF,vec3(q.xz,3.),X.xz,Y.xz)*g.y+textureGrad(tBF,vec3(q.xy,3.),X.xy,Y.xy)*g.z;vec3 mi=textureLod(tBF,vec3(.5,.5,3.),12.).rgb,L=vec3(.3,.55,.15);
    c*=mix(1.,clamp(1.25*dot(d.rgb,L)/dot(mi,L)-.25,.25,2.),na);fk=(d.a-.5)*na;
    vec2 u=textureGrad(tBN,vec3(q.zy,3.),X.zy,Y.zy).rg*2.-1.,v=textureGrad(tBN,vec3(q.xz,3.),X.xz,Y.xz).rg*2.-1.,w=textureGrad(tBN,vec3(q.xy,3.),X.xy,Y.xy).rg*2.-1.;nn=normalize(nn+na*1.5*(vec3(0.,u.y,u.x)*g.x+vec3(v.x,0.,v.y)*g.y+vec3(w,0.)*g.z));}}
#endif
   float k=texture(uRausch,vP.xz*.31+vP.y*.1).r;float mo=smoothstep(.55,.85,nn.y*.8+(k-.5)*.9)*(.35+.5*vZ);
#ifdef WSTEIN
   mo=smoothstep(.62,.95,nn.y+(k-.5)*.5)*.55;c=mix(c,vec3(.47,.325,.19)*(.8+.4*k),mo);r=mix(r,.95,mo);
#else
   mo*=vB>1.5?.3:1.;c=mix(c,mix(vec3(.085,.09,.022),vec3(.16,.135,.03),k),mo*.8);r=mix(r,.95,mo);
#endif
   /* Flechten: von drei Seiten aufgelegt, damit sie an Waenden nicht verlaufen, und von feinem Rauschen ausgefranst */
#ifndef WSTEIN
   if(hz<.5){vec3 f=vP*1.7,g=pow(abs(n),vec3(3.));g/=g.x+g.y+g.z;vec4 u=texture(uRausch,f.zy)*g.x+texture(uRausch,f.xz)*g.y+texture(uRausch,f.xy)*g.z;f*=5.3;vec4 v=texture(uRausch,f.zy)*g.x+texture(uRausch,f.xz)*g.y+texture(uRausch,f.xy)*g.z;float ge=smoothstep(.60,.70,u.b*.62+v.g*.38+fk*.18)*step(vB,1.5);c=mix(c,mix(vec3(.30,.31,.25),vec3(.36,.34,.22),smoothstep(.4,.6,u.r))*(.8+.4*v.b),ge*.42);}
#endif
   float wy=vP.y-uPegel;if(wy<.35){float w=smoothstep(.35,.05,wy),un=smoothstep(.0,-.5,wy);c*=mix(1.,mix(.45,.85,un),w);r=mix(r,mix(.2,.95,un),w*.9);float al=un*smoothstep(-.1,.8,nn.y+(k-.5)*.8);float kf=texture(uRausch,vP.xz*2.3+vP.y*1.7).g;c=mix(c,mix(vec3(.040,.046,.018),vec3(.098,.086,.036),kf),al*(.35+.6*smoothstep(.35,.65,k)));}
   if(vEr<.45&&vP.y>uPegel+.04){vec4 z=texture(uRausch,vP.xz*1.7+vP.y*.9);float w=smoothstep(.17,-.03,vEr+(z.g-.5)*.20+(k-.5)*.10)*(.40+.60*sat(nn.y*.8+.6));
#ifdef WSTEIN
    vec3 er=vec3(.47,.325,.19)*(.72+.5*z.b);
#else
    vec3 er=mix(vec3(.085,.060,.035),vec3(.072,.078,.026),smoothstep(.45,.65,k))*(.65+.8*z.b);
#endif
    c=mix(c,er,w*.82);r=mix(r,.95,w);nn=normalize(mix(nn,n,w*.5));}
   schneeDecke(c,r,nn,vP,.05);vec3 V=normalize(cameraPosition-vP);float sh=schatten(vP,n);c=nebel(beleuchte(c,r,vec3(.035),nn,V,vP,mix(.55,1.,sat(n.y*.5+.6)),sh),vP);gl_FragColor=vec4(c,SPIEGELT);}`});
  this.fM={};const anz={};for(const e of L)anz[e.k]=(anz[e.k]||0)+1;for(const k in this.G){if(!/^(fels|stamm|stumpf)/.test(k))continue;const n=Math.max(WEIT?/^fels/.test(k)?520:160:4,(anz[k]||0)+12);this.fM[k]=this.satz(this.G[k].lod,n,this.mFels,{bild:[0],
   /* die feinste Form brauchen Schatten und Spiegelbild nicht */sonne:l=>Math.max(1,l),lagen:l=>l===2?[1,2,3]:[1,3],reicht:r=>r*6})}}
 instM(g0,n,mat,lay,ro=2){const g=g0.clone();const x=new T.InstancedBufferAttribute(new Float32Array(n*3),3);x.setUsage(T.DynamicDrawUsage);g.setAttribute('iX',x);const M=lagen(new T.InstancedMesh(g,mat,n),...lay);M.instanceMatrix.setUsage(T.DynamicDrawUsage);M.frustumCulled=false;M.count=0;M.renderOrder=ro;M.iX=x;this.K.D.add(M);return M}
 // Ein Satz gleicher Stuecke in mehreren Feinheiten: b[l] fuers Bild, s[l] fuer die Sonne (dort groeber). R: Umkreis bei Groesse 1
 satz(lod,n,mat,{bild,sonne,lagen:la,reicht}){const K=this.K,f=M=>M.feld?[[M.feld,16]]:[[M.instanceMatrix,16],[M.iX,3]],netz=(g,n,lay)=>K.Mu?K.Mu.teil(g,n,mat,lay):this.instM(g,n,mat,lay),R=lod.map(g=>{g.boundingSphere??g.computeBoundingSphere();return g.boundingSphere.center.length()+g.boundingSphere.radius}),zahl=l=>typeof n==='function'?n(l):n;
  const b=lod.map((g,l)=>{const M=netz(g,zahl(l),bild);return new Blick(K,M,zahl(l),f(M))}),fertig={},s=lod.map((g,l)=>{const j=sonne(l);if(j<0)return null;return fertig[j]??=(()=>{const N=lod.reduce((a,_,i)=>a+(sonne(i)===j?zahl(i):0),0),M=netz(lod[j],N,la(j));return new Sonne(K,M,N,f(M),reicht)})()});
  return{b,s,alle:[...b,...Object.values(fertig)],R:Math.max(...R)}}
 // feste Steine ausserhalb der Nahlisten (deren Fassung liegt fest): [[k,x,z,groesse,drehung,eingesunken,neigung],...] -> Netze.
 // Der Shader rechnet mit Weltkoordinaten, die Gruppe darueber darf also verschoben sein
 steinSatz(L,lod=2){const nach={};/* fels2 und fels3 haben keine Rueckseite, frei stehend nehmen geschlossene ihren Platz ein */for(const e of L)(nach[{fels2:'fels0',fels3:'fels7'}[e[0]]??e[0]]??=[]).push(e);const up=new T.Vector3(0,1,0),n=new T.Vector3,q=new T.Quaternion,m=new T.Matrix4,qy=new T.Quaternion;
  return Object.entries(nach).map(([k,l])=>{const G=this.G[k],g=G.lod[Math.min(lod,G.lod.length-1)].clone(),x=new Float32Array(l.length*3),M=lagen(new T.InstancedMesh(g,this.mFels,l.length),0,1,3);
   l.forEach(([,X,Z,sc,r=0,ein=.05,neig=.9,hoch=0],i)=>{this.normale(X,Z,n).lerp(up,1-neig).normalize();q.setFromUnitVectors(up,n).multiply(qy.setFromAxisAngle(up,r));M.setMatrixAt(i,m.compose(new T.Vector3(X,this.hoehe(X,Z)-ein+hoch,Z),q,new T.Vector3().setScalar(sc*G.s)));x.set([G.schicht,h32(X*9,Z*9),0],i*3)});
   g.setAttribute('iX',new T.InstancedBufferAttribute(x,3));/* Matrizen in Weltkoordinaten: die Kugel fuer die Sichtpruefung auch */M.matrixAutoUpdate=M.matrixWorldAutoUpdate=false;M.computeBoundingSphere();M.boundingSphere.radius+=.3;M.frustumCulled=true;M.renderOrder=2;return M})}
 felsListe(){return this.fL}
 naheFelsen(c,alle){for(const k in this.fM)for(const s of this.fM[k].alle)s.leer();for(const e of this.felsListe(c)){const D=Math.hypot(e.x-c.x,e.z-c.z),d=D/Math.max(.8,e.r*.7),l=alle?this.G[e.k].schicht===18||e.k==='wklippe'?1:2:d<16?0:d<60?1:2,F=this.fM[e.k];if(!F)continue;const r=F.R*e.r;F.b[l].stein(e.m,e.x,e.y,e.z,r,D,e.sch,e.z0,e.hell||0);F.s[l].stein(e.m,e.x,e.y,e.z,r,D,e.sch,e.z0,0)}for(const k in this.fM)for(const s of this.fM[k].alle)s.fertig()}
 // ---------- Unterholz ----------
 unterholz(){this.mKraut=material({name:'kraut',side:T.DoubleSide,a2c:true,uniforms:{...this.d,...this.drueck,...PF},v:`${PFAD}attribute vec3 iX;attribute vec4 pos4,nor4;uniform vec4 uDrueck[8],uFrei[3];varying vec3 vP,vN;varying vec2 vU;varying vec4 vX;void main(){vec4 w=instanceMatrix*vec4(position.xyz,1.);/* dicht vor der Kamera klein */w.xyz=mix(instanceMatrix[3].xyz,w.xyz,smoothstep(.22,.70,distance(instanceMatrix[3].xyz+vec3(0.,clamp(cameraPosition.y-instanceMatrix[3].y,0.,.8),0.),cameraPosition)));if(iX.z<1.5)for(int i=0;i<2;i++)if(length(instanceMatrix[3].xz-uFrei[i].xy)<uFrei[i].z){gl_Position=vec4(0.,0.,-9.,1.);return;}vN=normalize(mat3(instanceMatrix)*normal.xyz);float f=pos4.w;vec3 p=wind(w.xyz,f*f*.12*length(instanceMatrix[1].xyz),iX.z*6.28);p.y+=blaetter(p)*.012*f;{vec2 pf=pfad(instanceMatrix[3].xz)*f;p.xz+=pf*.30;p.y-=length(pf)*.20;}for(int i=0;i<8;i++){vec2 d=p.xz-uDrueck[i].xz;float l=length(d);if(l<uDrueck[i].w&&abs(p.y-uDrueck[i].y)<2.5){float k=(1.-l/uDrueck[i].w)*f;p.xz+=d/(l+.01)*k*.35;p.y-=k*.25;}}vP=p;vU=uv;vX=vec4(iX,nor4.w);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
   f:`precision highp sampler2DArray;varying vec3 vP,vN;varying vec2 vU;varying vec4 vX;uniform sampler2DArray tDF,tDN;${this.LAUB}
void main(){float s=floor(vX.x+.5);vec4 a=texture(tDF,vec3(vU,s));float al=a.a;if(s==30.)al=1.;if(uPass>.5){if(al<.4)discard;gl_FragColor=vec4(1.);return;}float A=s>12.5&&s<29.5?sat((al-.4)/max(fwidth(al),.1)+.5):1.;float D=distance(vP,uKam);if(D>${(Q.busch-6).toFixed(1)}&&(D-${(Q.busch-6).toFixed(1)})/6.>ign(gl_FragCoord.xy))discard;if(A<.04)discard;vec3 m=texture(tDN,vec3(vU,s)).rgb;vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.);n=stoerNormal(n,vP,vU,nrm(m.rg));
   vec3 c=a.rgb;float h=vX.y,l=dot(c,vec3(.3,.6,.1));if(h>1.5)c=mix(c,l*vec3(.62,1.35,.30)*1.5,(h-1.5)*.9*step(.0,vU.x))*1.25;else if(s==10.){vec3 rot=mix(vec3(2.6,.62,.20),vec3(2.5,1.25,.22),fract(h*7.));rot=mix(rot,vec3(1.6,1.45,.45),step(.75,h));c=mix(c,l*rot*1.5,step(.12,vU.x)*.92);}else if(s==13.)c=mix(c*1.35,l*vec3(3.0,1.75,.45)*1.25,h*.9);else if(s==12.)c=mix(c*1.2,l*vec3(2.6,.62,.32),h*.85);else if(s==14.||s==15.)c=mix(c,l*vec3(1.75,1.3,.55)*1.25,.35+.6*h);else if(s==11.)c=mix(c,l*vec3(2.,1.4,.35),h*.8);
   else if(s==22.)c=mix(c*1.25,l*vec3(1.55,1.45,.35),h*h*.8);else if(s==23.){float bl=step(c.g*1.7,c.r)*step(c.g*1.35,c.b);c=mix(mix(c*1.15,l*vec3(1.7,1.3,.3),h*h*.8),mix(l*vec3(1.05,1.0,1.35),l*vec3(.62,.52,2.1),step(.5,h))*1.5,bl);}
   else if(s==24.)c=mix(c*1.2,l*vec3(2.2,1.0,.45),smoothstep(.45,1.,h)*.8);else if(s==25.)c*=vec3(1.05,1.12,.75)*(.8+.4*h);else if(s==30.)c*=mix(vec3(.72,.86,.62),vec3(1.05,1.0,.70),h)*(.55+.65*a.a);
   else if(s==29.){float ko=step(vU.y,.4999);c=mix(mix(c,l*vec3(1.7,1.35,.5),.25+.5*h),c*(.92+.2*h),ko);if(uSchnee>.01)c=mix(c,l*vec3(1.1,.85,.55)*.8,ko*uSchnee);}
   if(uJz!=0.&&s>9.5&&s<29.5&&s!=23.){/* Bluetenkoepfe behalten ihre Farbe, braune Rispen nicht */float bl=s<28.5||vU.y>.4999?1.:smoothstep(1.15,1.45,c.r/max(c.g,.004))*step(c.b,c.g),w=fract(h*5.3+s*.37);c=uJz>0.?mix(c,l*mix(vec3(2.2,.74,.26),vec3(2.0,1.12,.24),w),uJz*.55*bl):mix(c,l*vec3(.80,1.42,.38)*1.1,-uJz*mix(.62,.85,step(28.5,s))*bl);}
   float ro=.75;schneeDecke(c,ro,n,vP,.25);vec3 V=normalize(cameraPosition-vP);float sh=schatten(vP,vec3(0.));gl_FragColor=vec4(nebel(laubLicht(c,normalize(n+vec3(0.,.5,0.)),V,vP,vX.w,sh),vP),A);}`});
  this.kM={};for(const k in this.G){if(!/^(busch|farn|nessel|gras|halm|zahn|schar|beere|ast|brenn|bluh|ampfer|polster|spross|blume|rispe|wurz|fels1[0-2]$)/.test(k))continue;const G=this.G[k];const n=Math.ceil((/busch/.test(k)?260:/blume|rispe/.test(k)?1700:/polster/.test(k)?1200:900)*(/* was auch weit draussen steht */Q.busch>64&&!/blume|rispe|polster|brenn|bluh|wurz|spross|ampfer|fels/.test(k)?(Q.busch/64)**2:1)),ohne=/spross|fels|polster|brenn|bluh|ampfer|blume|rispe|wurz/.test(k),alle=/busch|farn|ast/.test(k);this.kM[k]=this.satz(G.lod.slice(/fels/.test(k)?1:0).filter(g=>g.index.count>30).map(g0=>{const g=g0.clone();g.setAttribute('pos4',g0.attributes.position);g.setAttribute('nor4',g0.attributes.normal);return g}),l=>l?n:Math.min(n,/blume|rispe/.test(k)?500:300),/^(ast|wurz|fels)/.test(k)?this.mFels:this.mKraut,{bild:[0],sonne:l=>alle||!ohne&&!l?l:-1,lagen:()=>[1],reicht:r=>r*6})}}
 krautZelle(i,j){const S=6,k=bK(i,j);let a=this.kC?.get(k);if(a)return a;this.kC??=new Map;if(this.kC.size>6000)this.kC.clear();a=[];const w0=this.maske((i+.5)*S,(j+.5)*S,0);const R=(n,q)=>h32(i,j,n*31+q);const put=(k,n,sMin,sMax,neig=.5,weg=0,o)=>{for(let q=0;q<n;q++){const id=a.length+1,x=o?o[0]+(R(id,1)-.5)*o[2]:(i+R(id,1))*S,z=o?o[1]+(R(id,2)-.5)*o[2]:(j+R(id,2))*S;const y=this.hoehe(x,z);if(y<.25)continue;if(this.maske(x,z,1)>.35&&!weg)continue;const N=this.normale(x,z);if(N.y<.72)continue;const kk=typeof k==='string'?k:k[R(id,3)*k.length|0];const s=sMin+(sMax-sMin)*R(id,4);const m=new T.Matrix4,up=new T.Vector3(0,1,0);const qn=new T.Quaternion().setFromUnitVectors(up,N.lerp(up,1-neig).normalize()).multiply(new T.Quaternion().setFromAxisAngle(up,R(id,5)*6.283));m.compose(new T.Vector3(x,y-.02,z),qn,new T.Vector3().setScalar(s*this.G[kk].s));a.push({k:kk,x,y,z,m,h:R(id,6),g:R(id,7),s});if(kk.startsWith('polster')&&FEIN())a.push({k:'spross'+kk.at(-1),x,y,z,m:m.clone().scale(new T.Vector3().setScalar(this.G['spross'+kk.at(-1)].s/this.G[kk].s)),h:R(id,6),g:R(id,7),s})}};
  const kies=this.maske((i+.5)*S,(j+.5)*S,2);const ku=this.kueste?.((i+.5)*S,(j+.5)*S);if(ku){if(!ku.eis){put(['halm0','halm1','halm2','halm3'],R(0,1)<.45?1+R(0,2)*2|0:0,.8,1.5);put(['fels10','fels11','fels12'],R(1,1)<.3?1+R(1,2)*3|0:0,.05,.16,.5,1);if(ku.hoch<.5)put(['gras0','gras1','gras5'],2,.8,1.3)}this.kC.set(k,a);return a}if(this.wl?.kraut(i,j,S,R,put)||this.rl?.kraut(i,j,S,R,put)){this.kC.set(k,a);return a}const cl=Math.sin(i*.31+Math.sin(j*.23)*2.1)+Math.sin(j*.37+1.3+Math.sin(i*.19)*1.7);const B=['busch0','busch1','busch2','busch3'];
  // Neues V6: eigene Zufallszahlen nach den alten, damit Bestehendes stehen bleibt. fl: Blumenflecken, je Fleck wenige Arten
  const neu=()=>{const fl=Math.sin(i*.47+Math.sin(j*.29)*2.3)+Math.sin(j*.53+2.1+Math.sin(i*.33)*1.9),sorte=Math.floor(h32(Math.floor(i/5+Math.sin(j*.4)),Math.floor(j/5+Math.sin(i*.4)),77)*6),ort=[(i+.2+.6*R(50,1))*S,(j+.2+.6*R(50,2))*S,3.4],pf=this.maske((i+.5)*S,(j+.5)*S,1);
   if(!FEIN()){if(w0>.4){put(['polster0','polster1'],R(51,1)<.3?2:0,.16,.42,.9,0,ort)}else if(kies<.4&&pf<.35&&fl>.35)put(['blume'+sorte],4,.8,1.2,.3,0,[ort[0],ort[1],5]);return}
   if(w0>.4){put(['polster0','polster1','polster2'],R(51,1)<.55?2+R(51,2)*5|0:0,.12,.46,.9,0,ort);put(['farn0','farn1','farn2'],R(52,1)<.26?3+R(52,2)*4|0:0,.7,1.6,.5,0,ort);put(['ast0','ast1','ast2'],R(53,1)<.65?1+R(53,2)*3|0:0,.5,2.1,1);put(['brenn0','brenn1','brenn2','brenn3'],R(54,1)<.20?6+R(54,2)*6|0:0,2.4,4.2,.3,0,ort);put(['ampfer0','ampfer1','ampfer2','ampfer3'],R(55,1)<.30?2:0,1.6,2.8,.8);if(R(59,1)<.08)put(['busch1','busch3'],1,.28,.55);put('beere',R(59,3)<.35?3:0,.8,1.4,1,0,ort);put(['bluh0','bluh1','bluh2'],R(56,1)<.12?4:0,.7,1.1,.5,0,ort);
    // Wurzeln laufen vom Stamm weg ueber den Boden
    this.baumNah((i+.5)*S,(j+.5)*S,S*.72,k=>{const b=this.bI,tx=b.x[k],tz=b.z[k];if(Math.floor(tx/S)!==i||Math.floor(tz/S)!==j||b.t[k]%8>2)return;const kk_=b.id?b.id[k]:k,n=h32(kk_,91)*2.6|0;for(let q=0;q<n;q++){const id=a.length+1,w=h32(kk_,92,q)*6.283,s=.62+.42*h32(kk_,93,q),x=tx+Math.cos(w)*s*.92,z=tz-Math.sin(w)*s*.92,y=this.hoehe(x,z);if(y<.25)continue;const N=this.normale(x,z),up=new T.Vector3(0,1,0),kk='wurz'+(q&1),m=new T.Matrix4().compose(new T.Vector3(x,y-.015,z),new T.Quaternion().setFromUnitVectors(up,N).multiply(new T.Quaternion().setFromAxisAngle(up,w)),new T.Vector3().setScalar(s*this.G[kk].s));a.push({k:kk,x,y,z,m,h:R(id,6),g:.5,s})}})}
   else if(pf>.35){put(['fels10','fels11','fels12'],3+R(57,1)*5|0,.022,.085,.5,1);put(['ast0','ast1','ast2'],R(58,1)<.5?1:0,.22,.5,1,1)}
   else if(kies<.4){if(fl>.35){put(['blume'+sorte],7+R(60,1)*9|0,sorte?.8:.5,sorte?1.3:.8,.3,0,[ort[0],ort[1],5]);if(fl>.9)put(['blume'+(sorte*2+1)%6],3+R(60,2)*5|0,.7,1.1,.3)}else if(R(61,1)<.3)put(['blume'+(R(61,2)*6|0)],1+R(61,3)*3|0,.7,1.1,.3);
    put(['rispe'+(fl<-.7?2:cl>.2?1:0)],fl<0?3+R(62,1)*5|0:1,.65,1.1,.3);if(R(63,1)<.22)put(['ampfer0','ampfer1','ampfer2','ampfer3'],1+R(63,2)*2|0,1.6,2.9,.8);if(w0>.08&&R(64,1)<.35)put(['bluh0','bluh1','bluh2','bluh3','bluh4'],4,.8,1.2,.5,0,ort)}};
  if(w0>.4){put(['farn0','farn1','farn2','farn3'],R(0,1)<.6?1+R(0,2)*5|0:0,.8,1.7);put('beere',R(0,3)<.45?2+R(0,4)*3|0:0,.8,1.5,1);put(['nessel0','nessel1','nessel2','nessel3'],R(0,5)<.2?3:0,.7,1.2);put(['ast0','ast1','ast2'],R(0,6)<.4?1+R(0,9)*2|0:0,.8,1.7,1);put(['gras2','gras3','gras4','gras1'],3,.9,1.6);if(R(0,7)<.12)put(B,1,.6,1)}
  else if(kies>.5){put(['halm3','halm4'],R(0,1)<.4?2:0,1,1.8);if(R(0,2)<.12)put(B,1,.7,1.2)}
  else{if(cl>.75)put(B,1+R(0,1)*2.4|0,.55,1.15);else if(R(0,2)<.06)put(B,1,.5,.9);put(['halm0','halm1','halm2','halm3','halm4'],3+R(0,3)*3|0,1.2,2.4);put(['gras0','gras1','gras5','gras6'],2,1,1.6);if(R(0,4)<.10)put(['zahn0','zahn1','zahn2'],2,1,1.4,1);if(R(0,5)<.10)put(['schar0','schar1','schar2'],3,1,1.5,1);if(R(0,6)<.18)put('beere',2,.7,1.2,1);if(kies>.08&&R(0,8)<.4)put(B,1,.8,1.5)}
  neu();
  // Boden mit echter Form (V20): Steine, die wirklich herausragen, auf Kies dicht, an Haengen als Schutt. Zu zwei Fuenfteln eingegraben; grosse nur an Haengen, wo niemand barfuss hindurchlaeuft
  if(Q.form&&FEIN()){const N=this.normale((i+.5)*S,(j+.5)*S),steil=1-N.y,n0=a.length,st=['fels10','fels11','fels12'];if(kies>.4){put(st,13+R(70,1)*12|0,.07,.21,.6);if(R(70,2)<.5)put(st,1+R(70,3)*2|0,.28,.50,.6)}else if(steil>.05){put(st,3+R(71,1)*13*Math.min(1,steil*6)|0,.09,.30,.6);if(R(71,2)<.6*Math.min(1,steil*5))put(st,1+R(71,3)*2|0,.38,.72,.6)}for(let q=n0;q<a.length;q++){const e=a[q];e.m.elements[13]-=e.s*.17;/* g ueber 1: frisch gebrochen, heller als die bemoosten Brocken (mFels) */e.g=2+e.g}}
  // Fruehlingsblumen, zuletzt und mit f:1; nahesKraut zeigt sie nur im Fruehling
  if(FEIN()&&w0<=.4&&kies<.4&&h32(i,j,901)<.8){const n0=a.length;put('blume'+Math.floor(h32(Math.floor(i/3),Math.floor(j/3),902)*6),6+h32(i,j,903)*9|0,1.15,1.75,.3,0,[(i+.5)*S,(j+.5)*S,7]);for(let q=n0;q<a.length;q++)a[q].f=1}
  this.kC.set(k,a);return a}
 nahesKraut(c){for(const k in this.kM)for(const s of this.kM[k].alle)s.leer();const S=6,R=Q.busch,kahl=U.uSchnee.value>.35,jz=this.jzL=U.uJz.value;for(let i=Math.floor((c.x-R)/S);i<=Math.floor((c.x+R)/S);i++)for(let j=Math.floor((c.z-R)/S);j<=Math.floor((c.z+R)/S);j++){for(const e of this.krautZelle(i,j)){const L=this.kM[e.k];if(!L)continue;const d=Math.hypot(e.x-c.x,e.z-c.z);const gr=/busch|roib/.test(e.k);if(e.f?e.h>-jz:jz>.05&&e.h<jz*.85&&/^(blume|bluh)/.test(e.k))continue;if(d>R||this.verbrannt?.(e.x,e.z)||(!gr&&d>R*.72&&e.h>.4)||(kahl&&/^(blume|bluh|brenn|ampfer)/.test(e.k))||(d>6.5&&e.k.startsWith('spross'))||(d>(Q.form&&e.s>.1&&e.k[0]==='f'?15+Math.min(30,e.s*120):15)&&/^fels|^ampfer/.test(e.k))||(d>26&&/^(polster|brenn|bluh|wurz|wstein)/.test(e.k))||(d>38&&/^(blume|rispe)/.test(e.k)))continue;const l=Math.min(L.b.length-1,gr?(d<9?0:d<24?1:2):/^wurz/.test(e.k)?(d<8?0:d<20?1:2):d<7?0:1),r=L.R*e.m.getMaxScaleOnAxis(),sch=this.G[e.k].schicht;L.b[l].stein(e.m,e.x,e.y,e.z,r,d,sch,e.h,e.g);L.s[l]?.stein(e.m,e.x,e.y,e.z,r,d,sch,e.h,e.g)}}
  for(const k in this.kM)for(const s of this.kM[k].alle)s.fertig()}
 // ---------- Gras ----------
 gras(){// Ringe: nah viele feine Halme, nach aussen weniger und breitere. Auf niedrig und mittel wie bisher
  const RG=FEIN()?[{s:6,r0:0,r1:9,d:350,d1:.34,seg:4,b:.0034},{s:12,r0:9,r1:24,d:105,d1:.38,seg:3,b:.0084},{s:20,r0:24,r1:56,d:50,d1:.25,seg:2,b:.0138},...Q.gras>1.6?/* V21: am Ende des vierten Rings faengt noch einer an und geht bis 340 m, mit derselben Dichte und Breite, damit man keine Grenze sieht */[{s:24,r0:56,r1:150,d:13.5,d1:.35,seg:1,b:.034,f:[90,145]},{s:48,r0:150,r1:340,d:4.7,d1:0,seg:1,b:.066,f:[190,330]}]:[{s:24,r0:56,r1:150,d:13.5,d1:0,seg:1,b:.034}]]:[{s:6,r0:0,r1:19,d:250,d1:.27,seg:4,b:.0050},{s:12,r0:19,r1:52,d:62,d1:.24,seg:2,b:.013},{s:24,r0:52,r1:150,d:13,d1:0,seg:1,b:.034}];this.gR=RG.map((r,li)=>{const seg=r.seg,p=[],ix=[];for(let i=0;i<=seg;i++){const t=i/seg;if(i===seg)p.push(0,t,0);else p.push(-1,t,0,1,t,0)}for(let i=0;i<seg;i++){const a=i*2;if(i===seg-1)ix.push(a,a+1,a+2);else ix.push(a,a+1,a+2,a+1,a+3,a+2)}
   // Alle Halme einer Kachel stehen in einem Bild (tG), sortiert danach, wer bei duennerem Gras zuerst wegfaellt. Ein Auftrag zeichnet viele Kacheln (iO: Ort, Halme je Kachel).
   // Ferne Kacheln, in denen der Schattierer ohnehin nur einen Teil stehen laesst, kommen in einen Auftrag mit weniger Halmen
   const n=Math.round(r.s*r.s*r.d*Q.gras),H=[];for(let i=0;i<n;i++){const e=[0,1,2,3].map(k=>Math.fround(h32(i,k,li+11)));e.k=(e[2]*7.13+e[3]*3.7)%1;H.push(e)}H.sort((a,b)=>a.k-b.k);const G=new Float32Array(128*Math.ceil(n/128)*4);H.forEach((e,i)=>G.set(e,i*4));
   const tG=new T.DataTexture(G,128,Math.ceil(n/128),T.RGBAFormat,T.FloatType);tG.needsUpdate=true;const eck=new T.Float32BufferAttribute(p,3),kach=(2*Math.ceil(r.r1/r.s)+1)**2;
   const st=[1,.8,.6,.45,.3].map(f=>{const h=new T.InstancedBufferGeometry,z=f===1?n:H.findIndex(e=>e.k>f+.002);if(z<=0)return null;h.setAttribute('position',eck);h.setIndex(ix);const a=new T.InstancedBufferAttribute(new Float32Array(kach*3),3,false,z);a.setUsage(T.DynamicDrawUsage);h.setAttribute('iO',a);h.instanceCount=0;return{f,z,g:h,a,n:0}}).filter(Boolean);
   const m=material({name:'gras',side:T.DoubleSide,uniforms:{...this.t,...this.drueck,...PF,...(Q.druck?DR:{}),tG:{value:tG},uR:{value:new T.Vector4(r.r0,r.r1,r.s,r.b/Math.sqrt(Math.min(1.4,Q.gras)))},uD:{value:new T.Vector4(...r.f=r.r0>=50?r.f||[100,148]:[r.r0?r.r0+(r.r1-r.r0)*.12:r.r1*.40,r.r1*.93],r.d1,r.seg)}},v:GEL+`attribute vec3 iO;uniform highp sampler2D tG;uniform vec4 uR,uD,uDrueck[8],uFrei[3];varying vec3 vP,vN;varying vec4 vC;varying vec3 vT;uniform sampler2D uRausch;
${JAHR}
${Q.druck?DRRAND+'uniform sampler2D tDr;':''}${PFAD}
void main(){int nr=gl_InstanceID%int(iO.z+.5);vec4 iG=texelFetch(tG,ivec2(nr&127,nr>>7),0);vec2 o=iO.xy;vec2 hh=hash2(o*.37+.5);vec2 q=o+fract(iG.xy+hh)*uR.z;float r=iG.z,r2=iG.w;
 // Horste: ein Teil der Halme rueckt zu Bueschelmitten und neigt sich von dort nach aussen
 float sg=fract(r*91.7+r2*13.1);vec2 bz=floor(q/.62),bm=(bz+.5+(hash2(bz)-.5)*.7)*.62;vec2 bd=q-bm;float bf=texture(uRausch,bm*.043+.17).b;float bh=fract(sin(dot(bm,vec2(12.9,78.2)))*437.5);float segge=step(sg,.62*smoothstep(.50,.66,bf)*step(.52,bh))*step(uR.x,30.);if(segge>.5)q=bm+bd*.30;float D=distance(vec3(q.x,uKam.y,q.y),uKam);float D3=D+max(0.,uKam.y-60.);vec4 m=texture(tMI,q/2048.+.5);float inn=step(${WEIT?'EM(q),850.':'max(abs(q.x),abs(q.y)),1000.'});float hy=hoehe(q);vec3 N=gelN(q);
 float dn=(1.-smoothstep(.2,.6,m.g))*(1.-smoothstep(.35,.8,m.b))*smoothstep(.80,.93,N.y)*inn;float reg=0.;${WEIT?'{vec4 wa=texture(tMA,q/8192.+.5);reg=q.x>1500.?1.-wa.a:0.;dn*=(1.-.95*smoothstep(.08,.50,wa.g))*(q.x<-1500.?smoothstep(.55,.97,wa.a):q.x>1500.?1.-.80*(1.-wa.a)*smoothstep(.25,.6,m.r):1.);}':''}dn*=mix(1.,.34,smoothstep(.35,.7,m.r));vec4 n1=texture(uRausch,q*.0071),n2=texture(uRausch,q*.043),n3=texture(uRausch,q*.13);dn*=mix(.45,1.,smoothstep(.25,.5,n2.r));
 float j=(r2-.5)*uR.y*.16;float aus=uR.x>0.?step(uR.x,D+j*uR.x/uR.y):1.;aus*=step(D+j,uR.y);dn*=mix(1.,uD.z,smoothstep(uD.x,uD.y,D));
 if(fract(r*7.13+r2*3.7)>dn||aus<.5||hy<.22){gl_Position=vec4(0.,0.,-9.,1.);vP=vec3(0.);vN=vec3(0.,1.,0.);vC=vec4(0.);vT=vec3(0.);return;}
 float wd=smoothstep(.35,.7,m.r);float H=mix(.30,.85,smoothstep(.3,.75,n1.r*.55+n2.g*.5))*(.55+.75*r2);H*=mix(1.,.38,wd)*mix(1.,.55,smoothstep(.1,.35,m.g));H*=mix(1.,.62,uSchnee);${Q.druck?`{/* niedergetreten, wo ein Eindruck ist (eindruck.js) */float rk=drRand(q,D);if(rk>0.)H*=1.-.84*smoothstep(.02,.13,textureLod(tDr,(q-uDr.xy)*uDr.z+.5,${Q.druck>1?'4.4':'3.4'}).r)*rk;}`:''}float br=brandAn(q).x;br=smoothstep(.2,.55,br+(n3.r-.5)*.4+(r-.5)*.3);H*=1.-.88*br;float an=r*6.2831;vec2 di=vec2(cos(an),sin(an));float t=position.y;
 // Sorten: Feingras (kurz, duenn), Reitgras (hoch, mit Rispen), Segge (breit, bogig, in Horsten); Blumen als Tupfer in Flecken bis weit hinaus
 float reit=(1.-segge)*step(sg,.25+.75*smoothstep(.46,.62,n1.r*.6+n2.g*.4));float fein=(1.-segge)*(1.-reit);H*=segge>.5?.62+.42*bh:reit>.5?1.10:.80;if(segge>.5)di=normalize(bd+vec2(1e-3));
 float fw=smoothstep(.57,.66,n2.a*.55+n3.r*.45)*(1.-wd);float blu=step(uR.x,30.)*step(fract(r*57.3+r2*31.7),.034*(1.-.85*max(uJz,0.)+1.6*max(-uJz,0.))*fw*smoothstep(11.,22.,D))*(1.-segge)*step(uSchnee,.35);
 float ae=step(mix(.94,.74,reit),fract(r2*17.3))*(1.-wd)*(1.-blu)*(1.-segge)*step(uR.x,30.);if(ae+blu>.5&&t>0.&&t<1.){float i=floor(t*uD.w+.5),n=uD.w-i;t=blu>.5?1.-.030*n/max(1.,uD.w*.34):1.-.17*n;if(blu>.5&&n>2.5)t=.5;if(ae>.5&&n>2.5)t=.35;}if(blu>.5)H=max(H*1.02,.30);float ln=.18+.55*fract(r*31.7);vec2 w=uWind.xy*uWind.z;float bo=texture(uRausch,q*.012-uWind.xy*uZeit*.045).r;float bo2=texture(uRausch,q*.05-uWind.xy*uZeit*.11).g;vec2 b=di*ln*(segge>.5?1.15:.55)+w*(bo*bo*1.9+bo2*.45)+w*.12*sin(uZeit*(3.+r*2.)+r2*9.);
 vec3 p=vec3(q.x,hy-.02,q.y);float dr=0.;{/* wo jemand ging, liegt das Gras noch (graspfad.js); die Halme stehen nicht alle gleich schnell wieder auf */vec2 pf=pfad(q);float pl=length(pf);if(pl>.02){pl=smoothstep(.0,.75,pl*(.65+.7*r2));b+=pf/max(length(pf),.01)*pl*2.3;dr=pl*.9;H*=1.-.58*pl;}}for(int i=0;i<8;i++){vec2 d=q-uDrueck[i].xz;float l=length(d);if(l<uDrueck[i].w&&abs(hy-uDrueck[i].y)<1.5){float k=1.-l/uDrueck[i].w;b+=d/(l+.01)*k*2.2;dr=max(dr,k);}}H*=1.-dr*.55;for(int i=0;i<3;i++)if(uFrei[i].z>0.)H*=mix(uFrei[i].w,1.,smoothstep(.55,1.,length(q-uFrei[i].xy)/uFrei[i].z));
 float bl=length(b);b/=max(1.,bl/1.1);vec3 K=vec3(b.x,0.,b.y)*H;vec3 c=p+K*t*t+vec3(0.,H*(t-.32*t*t*min(bl,1.1)),0.);vec2 sd=vec2(-di.y,di.x);float bt=uR.w*(.75+.6*r)*mix(1.,1./(.25+.75*uD.z),uD.z>0.?smoothstep(uD.x,uD.y,D):0.)*(1.+.6*smoothstep(80.,140.,D));bt*=segge>.5?1.75:reit>.5?1.05:.78;/* dicht vor der Kamera schmal */bt*=smoothstep(.10,.60,distance(c,uKam));bt*=mix(1.,.75,wd);float pf=ae>.5?(t>.6?1.5*sin(sat((t-.60)/.40)*3.0+.12)+.25:.40):1.-t*t*.65;if(blu>.5)pf=t>.8&&t<1.?(.0085+.004*fract(r*5.7)+.00030*D)/bt:.30;
 vec3 V=normalize(uKam-c);vec3 S=vec3(sd.x,0.,sd.y);vec3 sv=normalize(cross(V,vec3(0.,1.,0.)));S=normalize(mix(S,sv*sign(dot(S,sv)+1e-4),.45));c+=S*position.x*bt*pf;vec3 tg=normalize(vec3(K.x*2.*t,H*(1.-.64*t),K.z*2.*t));vN=normalize(cross(tg,S));if(vN.y<0.)vN=-vN;vN=normalize(vN+S*position.x*.55+N*.6);
 vec3 gold=mix(vec3(.50,.345,.125),vec3(.41,.225,.075),n3.r),grn=mix(vec3(.17,.175,.045),vec3(.25,.22,.06),n2.b);float g=sat(smoothstep(.36,.66,n1.g+(n3.g-.5)*.35)*.8+(r-.5)*.5+wd*.7);vec3 C=mix(gold,grn,g);C=mix(C,vec3(.60,.46,.24),step(.86,fract(r*13.7))*.7*(1.-segge));C=mix(C,vec3(.50,.41,.21),fein*.38);C=mix(C,mix(vec3(.085,.115,.030),vec3(.30,.25,.07),t*t*(.4+.9*n3.g)),segge*.85);C=mix(C*mix(vec3(.42,.46,.30),vec3(1.),smoothstep(0.,.65,t)),vec3(.55,.40,.19),ae*step(.6,t)*.75);if(ae>.5&&t>.6)C=mix(C,mix(vec3(.50,.36,.20),vec3(.36,.20,.14),step(.5,n2.a)),.55);C=jahrGras(C,1.);/* Regenwald: immer saftig gruen, nie strohig */{float l=min(dot(C,vec3(.3,.6,.1)),.21+.05*r);C=mix(C,l*mix(vec3(.66,1.18,.24),vec3(.92,1.12,.34),n3.r),smoothstep(.15,.6,reg)*(1.-ae*step(.6,t)*.5));}C=mix(C,C*vec3(.72,.70,.62)+vec3(.05,.038,.014),dr*.8);/* umgelegte Halme: matter, man sieht ihre Stiele */if(blu>.5)C=t>.8?(n1.a+r*.35-.17<.47?vec3(.80,.78,.72):n1.b+r2*.3-.15<.48?vec3(.40,.30,.72):vec3(.82,.60,.08)):vec3(.13,.16,.045);C=mix(C,vec3(.022,.019,.017),br*.96);C=mix(C,vec3(.75,.78,.83),uSchnee*(1.-.6*uTau)*(.25+.5*t*r2));
 vC=vec4(C,mix(.20,1.,smoothstep(0.,.75,t))*mix(1.,.7,wd));vT=vec3(t,position.x,blu*step(.8,t));vP=c;gl_Position=projectionMatrix*viewMatrix*vec4(c,1.);}`.replace('uniform sampler2D uRausch;',''),
   f:`varying vec3 vP,vN;varying vec4 vC;varying vec3 vT;void main(){vec3 n=normalize(vN);vec3 V=normalize(cameraPosition-vP);float sh=schatten(vP,vec3(0.));float nl=dot(n,uSonne);vec3 a=vC.rgb*mix(.80+.32*abs(vT.y),1.,vT.z);vec3 c=a/PI*(umgebung(normalize(n+vec3(0.,.8,0.)))*vC.a+uSonneF*sat(nl*.7+.3)*sh*vC.a);/* Licht scheint durch die Halme: gegen die Sonne und auf der abgewandten Seite, zur Spitze hin staerker */c+=a*mix(vec3(1.12,.95,.40),vec3(1.),vT.z)/PI*uSonneF*sh*vC.a*(pow(sat(dot(-V,uSonne)),3.)*1.55*(.45+.75*vT.x)+.12+.30*sat(-nl));c+=uSonneF*sh*vC.a*.05*pow(sat(dot(reflect(-V,n),uSonne)),18.);c+=feuer(vP,normalize(n+vec3(0.,.5,0.)),a)*vC.a;gl_FragColor=vec4(nebel(c,vP),1.);}`});
   m.vertexShader=m.vertexShader.replace('uniform sampler2D tHI','uniform sampler2D uRausch;uniform sampler2D tHI');for(const e of st){const M=e.M=fest(new T.Mesh(e.g,m));M.frustumCulled=false;M.renderOrder=4;M.name='gras';this.K.D.add(M)}return{...r,st,L:[],
   // so viele Halme bleiben im Abstand d hoechstens stehen (wie dn im Schattierer)
   dicht:d=>1+(r.d1-1)*T.MathUtils.smoothstep(d,...r.f)}});this.fr=new T.Frustum;this.pm=new T.Matrix4}
 grasKacheln(C){const c=C.position;this.pm.multiplyMatrices(C.projectionMatrix,C.matrixWorldInverse.copy(C.matrixWorld).invert());this.fr.setFromProjectionMatrix(this.pm);const Vd=this.K.Vd,V=Vd?.gilt?Vd:null,sp=new T.Sphere;Vd?.nahdran(c);if(this.gHn!==this.K.Vd?.n){this.gHn=this.K.Vd?.n;if((this.gHh??=new Map).size>9000)this.gHh.clear()}for(const r of this.gR){const L=r.L;L.length=0;const n=Math.ceil(r.r1/r.s);const cx=Math.floor(c.x/r.s),cz=Math.floor(c.z/r.s);const hy=this.hoehe(c.x,c.z);if(c.y-hy<r.r1)for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){const x=(cx+i)*r.s,z=(cz+j)*r.s;const dx=Math.max(x-c.x,0,c.x-x-r.s),dz=Math.max(z-c.z,0,c.z-z-r.s),d=Math.hypot(dx,dz);if(d>r.r1*1.08)continue;const fx=Math.max(Math.abs(x-c.x),Math.abs(x+r.s-c.x)),fz=Math.max(Math.abs(z-c.z),Math.abs(z+r.s-c.z));if(Math.hypot(fx,fz)<r.r0*.9)continue;const h=this.hoehe(x+r.s/2,z+r.s/2);if(h<-1)continue;sp.center.set(x+r.s/2,h,z+r.s/2);sp.radius=r.s*.75+2.5;if(!this.fr.intersectsSphere(sp))continue;/* hoechste Stelle der Kachel, Halme bis gut einen Meter */if(Vd&&(V||Vd.nahe)&&d>6){const k=(cx+i)*65536+(cz+j)+r.s*4294967296;let o=this.gHh.get(k);if(o===undefined){o=h;for(let q=0;q<9;q++)o=Math.max(o,this.hoehe(x+(q%3)*r.s/2,z+(q/3|0)*r.s/2));this.gHh.set(k,o+=1.3)}const mx=x+r.s/2,mz=z+r.s/2,R=r.s*.7072+.4;if(Vd.hinter(mx,mz,R,o)||V?.zu(mx,o-R,mz,R))continue}L.push([d,x,z])}L.sort((a,b)=>a[0]-b[0]);for(const e of r.st)e.n=0;for(const[d,x,z]of L){const k=r.dicht(d);let e=r.st[0];for(const q of r.st)if(q.f>=k)e=q;const o=e.n++*3,A=e.a.array;A[o]=x;A[o+1]=z;A[o+2]=e.z}
  for(const e of r.st){e.g.instanceCount=e.n*e.z;e.M.visible=e.n>0;e.a.clearUpdateRanges();if(e.n){e.a.addUpdateRange(0,e.n*3);e.a.needsUpdate=true}}}}
 ring(x,z,st=1){const R=this.raumAn(x,z);if(R){R.ring(x,z,st);return}const r=this.uw.uRing.value[this.ringI++%6];r.set(x,z,0,st);this.Wf?.ring(x,z,st)}
 // ---------- je Bild ----------
 schritt(dt,C){const c=C.position;for(const r of this.uw.uRing.value)if(r.z>=0){r.z+=dt;if(r.z>4)r.z=-1}
  if(this.K.innen){this.neu=true;return}
  if(Math.abs((this.jzL||0)-U.uJz.value)>.06)this.neu=true;/* Jahreszeit: Blumen */
  if(!this.letzt||this.letzt.distanceToSquared(c)>2.2||this.neu){this.letzt=(this.letzt||new T.Vector3).copy(c);if(this.neu)this.gHh?.clear();this.neu=false;this.kacheln(c);this.naheBaeume(c);this.naheFelsen(c);this.nahesKraut(c)}
  this.grasKacheln(C)}
}
