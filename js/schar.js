// Viele Leute in wenigen Auftraegen (V9): Wer in der groben Stufe steht, wird nicht mehr einzeln gezeichnet. Alle mit demselben Netz und
// demselben Hautbild teilen sich einen Auftrag je Stoff. Knochen und Farben stehen in einer Datentextur, eine Zeile je Person.
// Die Shader sind dieselben wie sonst (tier.js), nur kommen die persoenlichen Werte aus der Zeile statt aus uniforms: das Aussehen bleibt gleich.
import {T,takt,klon} from './kern.js';import {lagen} from './welt.js';import {ROCK,NACKT} from './tier.js';
const KN=25,SP=KN*4,TEILE=['haut','hart','haar','mensch'];
const WERTE=[['uTonH','vec4'],['uTonL','vec3'],['uTonS','vec3'],['uTonP','vec3'],['uWest','vec4'],['uMus','float'],['uMusF','vec3'],['uMalK','vec3'],['uMalF','vec3'],['uTracht','float'],['uHose','vec3'],['uSchuh','vec3']];
const NR=Object.fromEntries(WERTE.map(([n],i)=>[n,i])),BREIT=SP+TEILE.length*WERTE.length,XYZW={float:'x',vec3:'xyz',vec4:'xyzw'};
const null4=()=>Array.from({length:4},()=>new T.Vector4(0,0,0,0));

// ---------- Stoffe ----------
// persoenliche uniforms werden zu flachen Werten aus dem Eckpunktprogramm
function trenne(s,da){return s.replace(/uniform\s+(float|vec3|vec4)\s+([^;[\]]+);/g,(a,art,n)=>{const N=n.split(',').map(x=>x.trim()),rest=N.filter(x=>!(x in NR));if(rest.length===N.length)return a;
 for(const x of N)if(x in NR)da.add(x);return rest.length?`uniform ${art} ${rest.join(',')};`:''})}
function stoff(m,teil,tex){
 const k=klon(m),da=new Set,nr=TEILE.indexOf(teil);let v=trenne(m.vertexShader,da),f=trenne(m.fragmentShader,da);
 const erkl=[...da].map(n=>`flat varying ${WERTE[NR[n]][1]} ${n};`).join('');
 v=v.replace('#include <skinning_pars_vertex>',`uniform highp sampler2D tSchar;uniform float uAb;attribute vec4 skinIndex,skinWeight;${erkl}
mat4 getBoneMatrix(const in float i){int j=int(i)*4,z=int(uAb+.5)+gl_InstanceID;return mat4(texelFetch(tSchar,ivec2(j,z),0),texelFetch(tSchar,ivec2(j+1,z),0),texelFetch(tSchar,ivec2(j+2,z),0),texelFetch(tSchar,ivec2(j+3,z),0));}
vec4 zeilenwert(int i){return texelFetch(tSchar,ivec2(i,int(uAb+.5)+gl_InstanceID),0);}`);
 v=v.replace('void main(){','void main(){'+[...da].map(n=>`${n}=zeilenwert(${SP+nr*WERTE.length+NR[n]}).${XYZW[WERTE[NR[n]][1]]};`).join(''));
 k.vertexShader=v;k.fragmentShader=erkl+f;
 Object.assign(k.uniforms,{tSchar:tex,uAb:{value:0},uWunde:{value:null4()},uLid:{value:0},uBlick:{value:new T.Vector3}});
 k.name=m.name;return k}

// ---------- Haare ----------
// Nur jede n-te Straehne, dafuer breiter. Eine Straehne beginnt mit zwei Punkten an der Wurzel (huv.y 0), danach folgen Paare links und rechts
function duenn(g,n=6,breit=2.1){return g.userData.duenn??=(()=>{
 const u=g.attributes.huv.array,p=g.attributes.position.array,z=g.attributes.position.count,I=g.index.array,neu=new Int32Array(z).fill(-1),L=[];let s=-1,nimm=false;
 for(let i=0;i<z;i++){if(!u[i*4+1]&&(!i||u[i*4-3])){s++;nimm=Math.imul(s+1,2654435761)>>>0<4294967296/n}if(nimm){neu[i]=L.length;L.push(i)}}
 const G=new T.BufferGeometry,fertig=new Map;
 for(const k in g.attributes){const a=g.attributes[k];if(fertig.has(a)){G.setAttribute(k,fertig.get(a));continue}
  const A=new a.array.constructor(L.length*a.itemSize);L.forEach((i,j)=>{for(let q=0;q<a.itemSize;q++)A[j*a.itemSize+q]=a.array[i*a.itemSize+q]});
  const b=new T.BufferAttribute(A,a.itemSize,a.normalized);fertig.set(a,b);G.setAttribute(k,b)}
 const P=G.attributes.position.array;
 for(let j=0;j+1<L.length;j++){const a=L[j],b=a+1;if(L[j+1]!==b||u[a*4+1]!==u[b*4+1])continue;
  for(let q=0;q<3;q++){const m=(p[a*4+q]+p[b*4+q])/2;P[j*4+q]=Math.max(-32767,Math.min(32767,m+(p[a*4+q]-m)*breit));P[(j+1)*4+q]=Math.max(-32767,Math.min(32767,m+(p[b*4+q]-m)*breit))}j++}
 const J=[];for(let i=0;i<I.length;i+=3)if(neu[I[i]]>=0&&neu[I[i+1]]>=0&&neu[I[i+2]]>=0)J.push(neu[I[i]],neu[I[i+1]],neu[I[i+2]]);
 G.setIndex(new T.BufferAttribute(L.length<65536?Uint16Array.from(J):Uint32Array.from(J),1));G.boundingSphere=g.boundingSphere;return G})()}
const vielfach=g=>{const G=new T.InstancedBufferGeometry;for(const k in g.attributes)G.setAttribute(k,g.attributes[k]);G.setIndex(g.index);G.instanceCount=0;G.boundingSphere=g.boundingSphere;return G};
// Weg damit, ohne die Puffer mitzunehmen: die gehoeren der Figur, von der sie geliehen sind
const gibFrei=m=>{const G=m.geometry;for(const k in G.attributes)if(k!=='iZ')delete G.attributes[k];G.index=null;G.dispose();m.material.dispose()};

// ---------- Schatten ----------
// In die Schattenkarten kommt je Person ein einziges Netz aus Haut, Fell und Kleidung mit dem kleinsten Stoff, der die Knochen kennt:
// drei Auftraege mit vollem Material weniger, und das in jedem Durchgang. Wimpern und Brauen werfen keinen Schatten
const WURF=['haut','hart','mensch'],wG=new Map;
function wurfGeo(G3){const k=G3.map(g=>g.uuid).join();let G=wG.get(k);if(G)return G;
 const NA=['position','normal','skinIndex','skinWeight'],z=G3.reduce((a,g)=>a+g.attributes.position.count,0);G=new T.BufferGeometry;
 for(const n of NA){const a0=G3[0].attributes[n],s=a0.itemSize,A=new a0.array.constructor(z*s);let o=0;for(const g of G3){const a=g.attributes[n];if(a.itemSize===s)A.set(a.array.subarray(0,a.count*s),o*s);else for(let i=0;i<a.count;i++)for(let q=0;q<s;q++)A[(o+i)*s+q]=a.array[i*a.itemSize+q];o+=a.count}G.setAttribute(n,new T.BufferAttribute(A,s,a0.normalized))}
 const N=new Float32Array(z),I=new(z<65536?Uint16Array:Uint32Array)(G3.reduce((a,g)=>a+g.index.count,0));let o=0,m=0;G3.forEach((g,nr)=>{const n=g.attributes.position.count,J=g.index.array,f=g.attributes.farbe,wim=i=>f.getW(i)>.5;N.fill(nr,o,o+n);for(let i=0;i<J.length;i+=3)if(nr!==2||!wim(J[i])||!wim(J[i+1])||!wim(J[i+2])){I[m++]=J[i]+o;I[m++]=J[i+1]+o;I[m++]=J[i+2]+o}o+=n});
 G.setAttribute('teilNr',new T.BufferAttribute(N,1));G.setIndex(new T.BufferAttribute(I.slice(0,m),1));G.boundingSphere=G3[0].boundingSphere;G.name='wurf';wG.set(k,G);return G}
// u: uniforms der Haut, von denen Groesse, Statur und Beine kommen; tex: Datentextur der Schar oder null fuer eine einzelne Person
function wurfStoff(u,tex){const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{uGr:u.uGr,uBein:u.uBein,uSohle:u.uSohle,uDick:u.uDick,uTracht:u.uTracht,...tex?{tSchar:tex}:{}},
  vertexShader:(tex?`uniform highp sampler2D tSchar;attribute vec4 skinIndex,skinWeight;attribute float iZ;
mat4 getBoneMatrix(const in float i){int j=int(i)*4,z=int(iZ+.5);return mat4(texelFetch(tSchar,ivec2(j,z),0),texelFetch(tSchar,ivec2(j+1,z),0),texelFetch(tSchar,ivec2(j+2,z),0),texelFetch(tSchar,ivec2(j+3,z),0));}`:'#include <skinning_pars_vertex>')+`
uniform float uGr;uniform vec2 uDick;attribute float teilNr;
${ROCK}${NACKT}void main(){mat4 S=skinWeight.x*getBoneMatrix(skinIndex.x)+skinWeight.y*getBoneMatrix(skinIndex.y)+skinWeight.z*getBoneMatrix(skinIndex.z)+skinWeight.w*getBoneMatrix(skinIndex.w);vec3 R=position.xyz*uGr,Ro=R,nT=normal.xyz;if(uTracht>1.5&&uTracht<2.5)nackt(armteil(skinIndex,skinWeight,uBein),0.,Ro,nT);Ro.y-=uSohle.x*(1.-smoothstep(uSohle.x,uSohle.y,R.y));if(uBein.x>-.5)rock(skinIndex,skinWeight,Ro,S);vec3 q=(S*vec4(Ro,1.)).xyz;
if(teilNr<1.5&&(uDick.x!=0.||uDick.y!=0.))q+=normalize(mat3(S)*(teilNr<.5?normal.xyz:vec3(R.x,0.,R.z+.02))+1e-5)*smoothstep(.16,.58,R.y)*(uDick.x+uDick.y*smoothstep(.20,.06,abs(R.y-1.06))*smoothstep(.24,.17,abs(R.x)))*(1.-smoothstep(1.36,1.46,R.y));gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`,
  fragmentShader:'void main(){gl_FragColor=vec4(1.);}'});m.name='wurf';return m}

// ---------- Die Schar ----------
// ---------- Dinge in den Haenden ----------
// Was die Leute in den Haenden halten (Bissen, Schaber, Stock), steht je Art in einem Auftrag statt in einem je Person: beim Essen sind das im grossen Lager 50.
// griff(geo) liefert einen Platzhalter mit Ort, Drehung, Groesse und visible, weg() gibt ihn zurueck; vor jedem Bild kommen alle sichtbaren in ein Netz
export class Griffe{
 constructor(S){this.S=S;this.G=new Map;S.K.vorBild.push(()=>this.bild())}
 // EINZELN: ohne die Farbstreuung nach dem Ort, sonst flackert ein Ding, das jemand herumtraegt
 stoff(){const m=this.S.mat;if(this.von!==m){this.von=m;this.mat=klon(m);this.mat.defines={...m.defines,EINZELN:1}}return this.mat}
 netz(geo,n){const m=lagen(new T.InstancedMesh(geo,this.stoff(),n),0,1,3);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;m.matrixAutoUpdate=false;m.name='griff';m.count=0;return m}
 griff(geo){let g=this.G.get(geo);if(!g)this.G.set(geo,g={L:new Set,m:null,max:0});const o=new T.Object3D;o.visible=false;o.weg=()=>{g.L.delete(o)};g.L.add(o);return o}
 bild(){for(const[geo,g]of this.G){let n=0;for(const o of g.L)if(o.visible)n++;if(n>g.max){if(g.m){this.S.K.S.remove(g.m);g.m.dispose()}g.max=Math.max(16,n*2);g.m=this.netz(geo,g.max);this.S.K.S.add(g.m)}
   if(!g.m)continue;const A=g.m.instanceMatrix.array;let i=0;if(n)for(const o of g.L)if(o.visible){o.updateMatrix();o.matrix.toArray(A,i++*16)}g.m.count=n;g.m.visible=n>0;if(n)g.m.instanceMatrix.needsUpdate=true}}
}
// ---------- Im Voraus laden ----------
// Kommt man jemandem naeher, braucht es die naechste Feinheitsstufe: Haut, Haar, Kleidung und das Schattennetz auf einmal, das gab einen Ruckler von 16 ms.
// Deshalb wandert sie schon vorher zur Grafikkarte, ein Netz je Bild. Der Traeger hat einen unsichtbaren Stoff: hochgeladen wird, gezeichnet nicht
export class Vorlader{
 constructor(S){this.L=[];this.da=new WeakSet;this.m=lagen(new T.Mesh(new T.BufferGeometry,new T.MeshBasicMaterial({visible:false})),0);this.m.frustumCulled=false;this.m.visible=false;this.m.name='vorlader';this.leer=this.m.geometry;S.K.S.add(this.m);S.K.vorBild.push(()=>this.bild())}
 // Stufe l von t wird bald gebraucht
 merke(t,l){if(t.vorL===l)return;t.vorL=l;const M=t.lod?.[l];if(!M)return;for(const m of M)this.dazu(m.geometry);if(t.wert?.mensch){const T3=WURF.map(n=>M.find(m=>m.material.name===n));if(T3.every(Boolean))this.L.push(()=>wurfGeo(T3.map(m=>m.geometry)))}}
 dazu(g){if(!g.attributes?.position||this.da.has(g))return;this.da.add(g);this.L.push(()=>g)}
 bild(){const f=this.L.shift();if(f)this.m.geometry=f();else if(this.m.visible)this.m.geometry=this.leer;this.m.visible=!!f}
}
const F_=new T.Frustum,M_=new T.Matrix4,K_=new T.Sphere(new T.Vector3,1.5);
export class Schar{
 constructor(S){this.S=S;this.an=true;this.G=new Map;this.wurf=new Map;this.zeilen=0;this.tex={value:null};this.nr=0;this.waechst(32);S.K.vorBild.push(()=>this.bild())}
 waechst(n){this.zeilen=n;this.D=new Float32Array(BREIT*n*4);this.tex.value?.dispose();const t=this.tex.value=new T.DataTexture(this.D,BREIT,n,T.RGBAFormat,T.FloatType);t.minFilter=t.magFilter=T.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true}
 // Von jedem Stoff der Schar ein Muster, das bleibt: sonst verschwinden die Grafikprogramme mit der letzten Gruppe (leer) und werden beim naechsten
 // Szenenwechsel neu gebaut. Die Szene wird nie gezeichnet, nur beim Laden mit uebersetzt (Kern.waerme). Braucht eine Person als Vorlage
 muster(){if(this.mu)return this.mu;for(const t of this.S.leute){if(!t.wert?.mensch)continue;const M=t.lod?.at(-1)||[],T4=TEILE.map(n=>M.find(m=>m.material.name===n)),T3=WURF.map(n=>M.find(m=>m.material.name===n));if(T4.some(m=>!m)||T3.some(m=>!m))continue;
   const s=this.mu=new T.Scene,g=wurfGeo(T3.map(m=>m.geometry)),u=T3[0].material.uniforms;T4.forEach((q,i)=>s.add(new T.Mesh(vielfach(q.geometry),stoff(q.material,TEILE[i],this.tex))));s.add(new T.Mesh(vielfach(g),wurfStoff(u,this.tex)));
   const w=new T.SkinnedMesh(g,wurfStoff(u,null));w.bind(t.sk,new T.Matrix4);s.add(w);if(this.S.mat&&this.S.Ge)s.add(this.S.Gr.netz(this.S.Ge.pf,1));return s}return new T.Scene}
 // Wer passt hinein: grobe Stufe, keine Wunde, kein Umbau an der Figur
 passt(t){if(!this.an||t.weit||!t.wert?.mensch||!t.g.visible||t.l<3||t.L.length!==KN||t.keineSchar)return false;const M=t.lod[t.l];if(M.length!==4)return false;for(const w of t.wu)if(w.w>0)return false;return true}
 // Teile der Person in der Reihenfolge TEILE und ihre Werte; alle paar Sekunden neu, denn Hautbilder kommen nach und Kinder wachsen
 merke(t){
  const M=t.lod[t.l],T4=TEILE.map(n=>M.find(m=>m.material.name===n));if(T4.some(m=>!m))return null;
  const W=new Float32Array(TEILE.length*WERTE.length*4);
  T4.forEach((m,i)=>WERTE.forEach(([n,art],j)=>{const x=m.material.uniforms[n]?.value,o=(i*WERTE.length+j)*4;if(x==null)return;if(art==='float')W[o]=x;else if(x.isColor){W[o]=x.r;W[o+1]=x.g;W[o+2]=x.b}else{W[o]=x.x;W[o+1]=x.y;W[o+2]=x.z;W[o+3]=x.w??0}}));
  const u=T4[3].material.uniforms,k=T4.map(m=>m.geometry.uuid).join()+(u.tHaut.value?.uuid||'')+(u.tMal.value?.uuid||'');
  return t.scharW={M:T4,W,k,bis:takt.n+240+(this.nr++%60)}}
 gruppe(w,fern){
  const k=w.k+(fern?'f':'');let g=this.G.get(k);if(g)return g;
  const mesh=TEILE.map((n,i)=>{
   const q=w.M[i],geo=vielfach(fern&&n==='haar'?duenn(q.geometry):q.geometry),m=lagen(new T.Mesh(geo,stoff(q.material,n,this.tex)),...(n==='haar'?[0]:[0,3]));
   m.frustumCulled=false;m.renderOrder=q.renderOrder;m.name='schar';m.visible=false;m.matrixAutoUpdate=false;
   // im Bild alle Sichtbaren, in den Schattenbildern alle, die Schatten werfen; die Zeilen sind so sortiert, dass beides am Stueck liegt
   m.onBeforeRender=(R,Sz,C)=>{const r=C===this.S.K.C?g.bild:C.layers.mask&1?g.alle:g.wurf;m.material.uniforms.uAb.value=r[0];geo.instanceCount=C===this.S.K.C||this.trifft(g,C)?r[1]:0;/* 0: der Zeichenkern laesst den Aufruf aus */m.material.uniformsNeedUpdate=true};
   this.S.K.S.add(m);return m});
  g={mesh,L:[],bild:[0,0],wurf:[0,0],alle:[0,0],leer:0};this.G.set(k,g);return g}
 // Steht jemand der Gruppe im Ausschnitt dieses Durchgangs? Je Durchgang und Gruppe einmal gerechnet
 trifft(g,C){const K=this.S.K;if(g.durch===K.durch)return g.drin;g.durch=K.durch;if(this.durch!==K.durch){this.durch=K.durch;F_.setFromProjectionMatrix(M_.multiplyMatrices(C.projectionMatrix,C.matrixWorldInverse),C.coordinateSystem)}
  g.drin=false;for(const t of g.L){K_.center.copy(t.g.position);K_.center.y+=.9;if(F_.intersectsSphere(K_)){g.drin=true;break}}return g.drin}
 // Schattennetz einer einzelnen Person: haengt an ihr und nimmt immer die Stufe, die gerade zu sehen ist
 einzeln(t){
  let w=t.wurfN;if(t.wurfN===0)return;const M=t.lod[t.l];
  if(!w){const T3=WURF.map(n=>M.find(m=>m.material.name===n));if(T3.some(m=>!m)){t.wurfN=0;return}
   for(const m of t.lod.flat())if(m.layers.mask&2){m.layers.mask&=~2;if(m.userData.lagen!==undefined)m.userData.lagen&=~2}
   w=t.wurfN=lagen(new T.SkinnedMesh(wurfGeo(T3.map(m=>m.geometry)),wurfStoff(T3[0].material.uniforms,null)),1);w.bind(t.sk,new T.Matrix4);w.bindMode='detached';w.boundingSphere=t.kugel;w.name='wurf';t.g.add(w);w.updateMatrixWorld(true);w.l=t.l;w.M=T3}
  const da=!t.inSchar&&(t.wirft??true);if(w.visible!==da){w.visible=da;if(da)w.updateMatrixWorld(true)}
  if(da&&(w.l!==t.l||w.M[0].geometry!==w.g0||w.M[1].geometry!==w.g1)){const T3=WURF.map(n=>M.find(m=>m.material.name===n));w.M=T3;w.l=t.l;w.g0=T3[0].geometry;w.g1=T3[1].geometry;w.geometry=wurfGeo(T3.map(m=>m.geometry))}}
 // Schattennetze der Schar: alle mit derselben Gestalt in einem Auftrag, iZ sagt, welche Zeile zu wem gehoert
 schatten(L){
  for(const g of this.wurf.values())g.n=0;
  for(const t of L){if(!(t.wirft??true))continue;const M=t.scharW.M,k=M[0].geometry.uuid+M[1].geometry.uuid+M[3].geometry.uuid+(M[0].material.uniforms.uTracht?.value===2?'s':'');let g=this.wurf.get(k);
   if(!g){const geo=vielfach(wurfGeo([M[0].geometry,M[1].geometry,M[3].geometry])),m=lagen(new T.Mesh(geo,wurfStoff(M[0].material.uniforms,this.tex)),1);m.frustumCulled=false;m.name='scharwurf';m.matrixAutoUpdate=false;g={m,geo,n:0,max:0,L:[]};
    m.onBeforeRender=(R,Sz,C)=>{geo.instanceCount=this.trifft(g,C)?g.n:0};this.S.K.S.add(m);this.wurf.set(k,g)}
   if(g.n>=g.max){const alt=g.a?.array;g.max=Math.max(16,g.max*2);g.a=new T.InstancedBufferAttribute(new Float32Array(g.max),1);if(alt)g.a.array.set(alt);g.a.setUsage(T.DynamicDrawUsage);g.geo.dispose();g.geo.setAttribute('iZ',g.a)}
   g.a.array[g.n]=t.zeile;g.L[g.n++]=t}
  for(const g of this.wurf.values()){g.L.length=g.n;g.m.visible=g.n>0;g.geo.instanceCount=g.n;if(g.n)g.a.needsUpdate=true}}
 raus(t){if(!t.inSchar)return;t.inSchar=false;t.B.becken.visible=true;for(const m of t.lod[t.l]){m.visible=true;m.updateMatrixWorld(true)}}
 // vor jedem Bild, wenn alle Knochen stehen
 bild(){
  const G=this.G,L=this.S.leute,da=[];for(const g of G.values())g.L.length=0;let n=0;
  for(const t of L){
   if(!this.passt(t)){this.raus(t);if(t.wert?.mensch&&t.lod?.[t.l]&&!t.weit)this.einzeln(t);continue}
   let w=t.scharW;if(!w||w.bis<takt.n||w.M[0]!==t.lod[t.l][0])w=this.merke(t);if(!w){this.raus(t);continue}
   t.schFern=(t.dk??99)>(t.schFern?21:24);
   if(!t.inSchar){t.inSchar=true;t.B.becken.visible=false;/* spart den Weg durch 25 Knochen in jedem Durchgang */}
   for(const m of w.M)m.visible=false;
   this.gruppe(w,t.schFern).L.push(t);da.push(t);if(t.wurfN)t.wurfN.visible=false;n++}
  if(n>this.zeilen)this.waechst(Math.ceil(n*1.3/16)*16);
  const D=this.D;let z=0;this.zahl=n;
  for(const[k,g]of G){
   const c=g.L.length;if(!c){for(const m of g.mesh)m.visible=false;if(++g.leer>900){for(const m of g.mesh){this.S.K.S.remove(m);gibFrei(m)}G.delete(k)}continue}
   g.leer=0;const rang=t=>(t.sicht===false?2:0)+((t.wirft??true)?1:0),ab=z;/* 0 nur Bild, 1 Bild und Schatten, 3 nur Schatten, 2 gar nichts */
   const O=[0,1,3,2].map(r=>g.L.filter(t=>rang(t)===r));
   for(const q of O)for(const t of q){t.zeile=z;t.sk.update();D.set(t.sk.boneMatrices.subarray(0,SP*4),z*BREIT*4);D.set(t.scharW.W,(z*BREIT+SP)*4);z++}
   const[a,b,d]=O.map(q=>q.length);g.bild=[ab,a+b];g.wurf=[ab+a,b+d];g.alle=[ab,a+b+d];
   for(const m of g.mesh)m.visible=a+b+d>0}
  this.schatten(da);
  if(n)this.tex.value.needsUpdate=true}
 leer(){for(const g of this.G.values())for(const m of g.mesh){this.S.K.S.remove(m);gibFrei(m)}this.G.clear();for(const g of this.wurf.values()){this.S.K.S.remove(g.m);gibFrei(g.m)}this.wurf.clear()}
}
