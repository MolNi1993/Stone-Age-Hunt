// Zusammen zeichnen: Viele Formen mit demselben Material (Felsen, Kraut, Straeucher in allen Feinheiten) gehen in einen einzigen Aufruf. Dafuer liegen alle Formen
// hintereinander in einem Netz und die Orte aller Stuecke in einer Textur; WEBGL_multi_draw zeichnet sie in einem Zug, gl_DrawID sagt dem Schattierer, welche
// Form dran ist. Jedes Stueck belegt vier Bildpunkte: die Spalten seiner Matrix, in der vierten Zeile die drei Werte aus iX. Zeile 0 der Textur: ab wo die
// Stuecke jeder Form liegen. Ohne die Erweiterung zeichnet eine Schleife, dann mit eigener Nummer statt gl_DrawID
import * as T from '../vendor/three.module.js';
const BREIT=1024,JE=BREIT/4;
const KOPF=`uniform highp sampler2D tBu;
#if BUND==2
uniform int uDr;
#define gl_DrawID uDr
#endif
mat4 bM;vec3 bX;
void bundel(){int i=int(texelFetch(tBu,ivec2(gl_DrawID,0),0).x)+gl_InstanceID;ivec2 p=ivec2((i%${JE})*4,i/${JE});vec4 a=texelFetch(tBu,p,0),b=texelFetch(tBu,p+ivec2(1,0),0),c=texelFetch(tBu,p+ivec2(2,0),0),d=texelFetch(tBu,p+ivec2(3,0),0);bM=mat4(vec4(a.xyz,0.),vec4(b.xyz,0.),vec4(c.xyz,0.),vec4(d.xyz,1.));bX=vec3(a.w,b.w,c.w);}
#define instanceMatrix bM
#define iX bX
`;
// dasselbe Material, aber mit Orten aus der Textur
function stoff(mat,u,ext){const m=new T.ShaderMaterial;T.Material.prototype.copy.call(m,mat);/* nicht clone(): das verdoppelt die Texturen */m.fragmentShader=mat.fragmentShader;m.glslVersion=mat.glslVersion;m.uniforms={...mat.uniforms,tBu:u,uDr:{value:0}};m.defines={...mat.defines,BUND:ext?1:2};if(ext)m.extensions={...m.extensions,multiDraw:true};const v=mat.vertexShader.replace(/\battribute\s+vec3\s+iX\s*;/,'');if(!/void\s+main\s*\(\s*\)\s*\{/.test(v))throw Error('multi: kein main');m.vertexShader=KOPF+v.replace(/void\s+main\s*\(\s*\)\s*\{/,'void main(){bundel();');m.name=mat.name;return m}
// Ein Teil sieht fuer Satz, Blick und Sonne (kern.js) aus wie ein Netz mit vielen Stuecken: count, visible und ein Feld, in das sie schreiben
class Teil{
 constructor(B,geo,max){this.B=B;this.geometry=geo;this.max=max;this.isInstancedMesh=true;this.n=0;this.an=true;this.voll=0;const T=this;this.feld={array:new Float32Array(max*16),clearUpdateRanges(){T.voll=0},addUpdateRange(a,n){T.voll=Math.max(T.voll,(a+n)/16)},set needsUpdate(v){B.neu=true}}}
 get count(){return this.n}set count(n){if(n!==this.n){this.n=n;this.B.pruefe()}}
 get visible(){return this.an}set visible(v){if(v!==this.an){this.an=v;this.B.pruefe()}}}
// gleiche Felder mit gleichem Aufbau? Nur dann passen zwei Formen in ein Netz
const art=g=>Object.keys(g.attributes).sort().map(k=>{const a=g.attributes[k];return[k,a.itemSize,a.normalized,(a.isInterleavedBufferAttribute?'i':'')+a.array.constructor.name].join(':')}).join('|');
class Bund{
 constructor(H,mat,lay,ro){this.H=H;this.mat=mat;this.lay=lay;this.ro=ro;this.T=[];this.neu=true;this.M=null;this.zu=false/* bis der Schattierer uebersetzt ist */}
 teil(geo,max){const t=new Teil(this,geo,max);this.T.push(t);return t}
 pruefe(){if(this.M)this.M.visible=!this.zu&&this.T.some(t=>t.an&&t.n>0)}
 // alle Formen in ein Netz legen
 baue(){const H=this.H,G=this.T.map(t=>t.geometry),g=new T.InstancedBufferGeometry,da=new Map;let ecken=0,zahl=0;for(const q of G){ecken+=q.attributes.position.count;zahl+=q.index.count}
  for(const k in G[0].attributes){const a0=G[0].attributes[k];/* pos4 und position sind dasselbe Feld unter zwei Namen */if(da.has(a0)){g.setAttribute(k,da.get(a0));continue}const A=new a0.array.constructor(ecken*a0.itemSize);let o=0;for(const q of G){const a=q.attributes[k],n=a.count*a.itemSize;if(a.isInterleavedBufferAttribute)for(let i=0;i<a.count;i++)for(let c=0;c<a.itemSize;c++)A[o+i*a.itemSize+c]=a.data.array[i*a.data.stride+a.offset+c];else A.set(a.array.subarray(0,n),o);o+=n}const b=new T.BufferAttribute(A,a0.itemSize,a0.normalized);da.set(a0,b);g.setAttribute(k,b)}
  const I=ecken>65535?new Uint32Array(zahl):new Uint16Array(zahl),by=I.BYTES_PER_ELEMENT,m=this.T.length;this.zN=new Int32Array(m);this.ab=new Int32Array(m);this.st=new Int32Array(m);let v=0,i=0;this.T.forEach((t,j)=>{const q=t.geometry,x=q.index.array,n=q.index.count;for(let k=0;k<n;k++)I[i+k]=x[k]+v;this.zN[j]=n;this.ab[j]=i*by;i+=n;v+=q.attributes.position.count});
  g.setIndex(new T.BufferAttribute(I,1));g.instanceCount=1;g.boundingSphere=new T.Sphere(new T.Vector3,1e9);
  const hoch=1+Math.ceil(this.T.reduce((s,t)=>s+t.max,0)/JE);this.D=new Float32Array(BREIT*hoch*4);const x=this.x=new T.DataTexture(this.D,BREIT,hoch,T.RGBAFormat,T.FloatType);x.generateMipmaps=false;x.minFilter=x.magFilter=T.NearestFilter;x.needsUpdate=true;
  const M=this.M=new T.Mesh(g,stoff(this.mat,{value:x},H.ext));M.layers.disableAll();for(const l of this.lay)M.layers.enable(l);M.frustumCulled=false;M.matrixAutoUpdate=false;M.renderOrder=this.ro;M.name='bund '+this.mat.name;M.onBeforeRender=()=>{this.lade();H.jetzt=this};M.onAfterRender=()=>{H.jetzt=null};H.K.D.add(M);this.pruefe()}
 // Orte auf die Karte: nur was gerade gebraucht wird, dicht hintereinander
 lade(){if(!this.neu)return;this.neu=false;const D=this.D,R=this.H.K.R,g=this.H.g;let o=JE;this.T.forEach((t,j)=>{D[j*4]=o;if(t.voll){D.set(t.feld.array.subarray(0,t.voll*16),o*16);o+=t.voll}});
  if(!this.da){this.da=1;this.x.needsUpdate=true;return}const q=R.properties.get(this.x);if(!q.__webglTexture){this.x.needsUpdate=true;return}
  const S=R.state;S.activeTexture(g.TEXTURE0);S.bindTexture(g.TEXTURE_2D,q.__webglTexture);for(const[a,b]of[[g.UNPACK_FLIP_Y_WEBGL,false],[g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false],[g.UNPACK_ALIGNMENT,4]])S.pixelStorei?S.pixelStorei(a,b):g.pixelStorei(a,b);g.texSubImage2D(g.TEXTURE_2D,0,0,0,BREIT,Math.ceil(o/JE),g.RGBA,g.FLOAT,D)}
 // statt des einen Aufrufs, den three.js machen will
 male(ruf,mode,typ){const{T,st,zN,ab}=this,m=T.length;let n=0,d=0;for(let j=0;j<m;j++){const t=T[j],c=t.an?t.n:0;st[j]=c;if(c){n++;d+=c*zN[j]/3}}if(!n)return;const H=this.H,i=H.K.R.info.render;i.triangles+=d;H.teile+=n;
  if(H.ext)H.ext.multiDrawElementsInstancedWEBGL(mode,zN,0,typ,ab,0,st,0,m);else{const u=H.K.R.properties.get(this.M.material).currentProgram.getUniforms();for(let j=0;j<m;j++)if(st[j]){u.setValue(H.g,'uDr',j);ruf.call(H.g,mode,zN[j],typ,ab[j],st[j])}}}
}
export class Multi{
 constructor(K){this.K=K;const g=this.g=K.R.getContext();this.ext=g.getExtension('WEBGL_multi_draw');this.B=[];this.offen=new Map;this.jetzt=null;this.teile=0;this.spaet=false;this.wartet=Promise.resolve();const ruf=g.drawElementsInstanced;g.drawElementsInstanced=(m,n,t,s,p)=>{const B=this.jetzt;if(B)B.male(ruf,m,t);else ruf.call(g,m,n,t,s,p)};K.vorBild.push(()=>this.fertig())}
 teil(geo,max,mat,lay,ro=2){const k=[mat.uuid,lay.join(),ro,art(geo)].join('#');let b=this.offen.get(k);if(!b||b.T.length>=BREIT){b=new Bund(this,mat,lay,ro);this.offen.set(k,b);this.B.push(b)}return b.teil(geo,max)}
 // was seit dem letzten Bild dazukam, zu Netzen machen. Spaeter Dazukommendes (Wueste) bildet eigene
 fertig(){if(!this.offen.size)return;const L=[...this.offen.values()];this.offen.clear();for(const b of L){b.zu=this.spaet;b.baue()}if(!this.spaet)return;
  /* im laufenden Spiel: erst im Hintergrund uebersetzen lassen, dann zeigen. Sonst wartet das Bild darauf, in der Wueste ueber eine Sekunde */
  const K=this.K,R=K.R,alt=R.getRenderTarget();R.setRenderTarget(K.rt);const P=L.map(b=>R.compileAsync(b.M,K.C,K.S).catch(()=>0));R.setRenderTarget(alt);
  const w=Promise.race([Promise.all(P),new Promise(r=>setTimeout(r,15e3))]).then(()=>{for(const b of L){b.zu=false;b.pruefe()}});this.wartet=Promise.all([this.wartet,w])}
}
