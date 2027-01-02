// Schnee mit Dicke auf Zelten, Pfosten und Gestellen (V20): Jedes ruhende Bauteil in der Naehe bekommt eine zweite, aufgeblaehte Oberflaeche aus Schnee. Sie liegt ueber
// allem, was nach oben zeigt, und haengt an den Kanten ein Stueck herunter; der Rest wird weggelassen. Das Bauteil selbst bleibt, wie es ist.
// Damit an harten Kanten keine Luecke klafft, teilen sich Punkte am selben Ort eine gemittelte Richtung (nS).
import {T,U,Q,material,DICK} from './kern.js';import {lagen} from './welt.js';
const NAH=26,WEG=32,HOECHST=90,V=T.Vector3;
// gemittelte Richtung je Ort: einmal je Form, auf Halbmillimeter gerundet
const fertig=new WeakMap;
function richtung(g){let a=fertig.get(g);if(a)return a;const P=g.attributes.position,N=g.attributes.normal,n=P.count,M=new Map,S=new Float32Array(n*3),I=new Int32Array(n);let z=0;
 for(let i=0;i<n;i++){const k=Math.round(P.getX(i)*2e3)+'_'+Math.round(P.getY(i)*2e3)+'_'+Math.round(P.getZ(i)*2e3);let j=M.get(k);if(j===undefined)M.set(k,j=z++);I[i]=j;S[j*3]+=N.getX(i);S[j*3+1]+=N.getY(i);S[j*3+2]+=N.getZ(i)}
 const A=new Int8Array(n*4);for(let i=0;i<n;i++){const j=I[i]*3,l=Math.hypot(S[j],S[j+1],S[j+2])||1;A[i*4]=S[j]/l*127;A[i*4+1]=S[j+1]/l*127;A[i*4+2]=S[j+2]/l*127}
 a=new T.BufferAttribute(A,4,true);fertig.set(g,a);return a}
export class Schneehaut{
 constructor(S){this.S=S;this.L=new Map;this.t=0;this.warte=[];this.lag=new WeakMap}
 stoff(){return this.m??=material({name:'schneehaut',side:T.DoubleSide,v:`uniform sampler2D uRausch;attribute vec4 nS,farbe;varying vec3 vP,vN;varying float vW,vD,vZ;
#ifdef USE_INSTANCING
#define MO (modelMatrix*instanceMatrix)
#else
#define MO modelMatrix
#endif
void main(){vec4 w=MO*vec4(position,1.);vec3 n=normalize(mat3(MO)*nS.xyz);vec3 k=deckeAn(w.xyz+vec3(0.,.06,0.));float s=schneeDick(k.y)*(1.-.45*uTau);
 // am Zelt haelt die Waerme des Feuers die obere Haelfte frei
 vZ=farbe.a>7.5&&farbe.a<9.5?1.:0.;if(vZ>.5)s*=.75*smoothstep(.62,.28,uv.y);
 vW=smoothstep(-.10,.52,n.y);vD=s*vW*(.62+.76*textureLod(uRausch,w.xz*.83+w.y*.3,0.).r);w.y+=vD;w.xz+=n.xz*vD*.42;vP=w.xyz;vN=n;gl_Position=projectionMatrix*viewMatrix*w;}`,
 f:`varying vec3 vP,vN;varying float vW,vD,vZ;void main(){if(uPass>.5)discard;if(vD<.006)discard;vec3 a=dFdx(vP),b=dFdy(vP),g=normalize(cross(a,b)),V=cameraPosition-vP;float L=length(V);V/=L;if(dot(g,V)<0.)g=-g;
 vec4 r=texture(uRausch,vP.xz*.9+vP.y*.7),r2=texture(uRausch,vP.xz*3.1-vP.y*2.3);
 // an senkrechten Seiten nur so weit unter der Kante, wie der Schnee dick ist: Abstand aus dem Gefaelle von vW
 if(g.y<.42){vec3 x=cross(b,g),y=cross(g,a);float d=dot(a,x);float q=length(x*dFdx(vW)+y*dFdy(vW))/max(abs(d),1e-9);float ab=(1.-vW)/max(q,.05);if(ab>vD*(1.1+.9*(r2.g-.5))&&q>.02||vW<.3)discard;}
 // flache Haut reisst am Rand auf, an Schraegen rutscht ein Teil ab
 float halt=smoothstep(.18,.62,g.y+(r.g-.5)*.5+(r2.r-.5)*.25-.16*vZ);if(g.y>=.42&&vD*halt<.012)discard;
 vec3 n=normalize(mix(g,vN,.55)+vec3(r2.r-.5,.25,r2.b-.5)*.42);vec3 c=vec3(.80,.84,.90)*(.93+.12*r2.g);float sh=schatten(vP,n);schnee_=1.;gl_FragColor=vec4(nebel(beleuchte(c,.62,vec3(.03),n,V,vP,mix(.72,1.,smoothstep(.0,.04,vD)),sh),vP),1.);}`})}
 // steht es still und gehoert es zu den Bauten? Was sich seit dem letzten Blick bewegt hat (Waffen, Umhaenge, Tiere), bekommt keinen Schnee
 ruht(m){const e=m.matrixWorld.elements,a=this.lag.get(m);if(a&&a[0]===e[12]&&a[1]===e[13]&&a[2]===e[14]&&a[3]===e[0])return true;this.lag.set(m,[e[12],e[13],e[14],e[0]]);return false}
 suche(){const{S}=this,c=S.K.C.position,M=new Set([S.mat,S.matWind,S.L?.mat].filter(Boolean)),p=this._p??=new V,ohne=new Set([S.J?.wurzel,...S.leute.map(t=>t.g),...S.tiere.map(w=>w.T?.g||w.g)].filter(Boolean));this.warte=[];
  const geh=(o,sicht)=>{sicht=sicht&&o.visible;if(!sicht||ohne.has(o))return;if(o.isMesh&&!o.isSkinnedMesh&&(M.has(o.material)||o.material?.name==='werk0')&&!this.L.has(o)&&o.geometry.attributes.farbe&&o.geometry.attributes.position.count<60000){const g=o.geometry;g.boundingSphere||g.computeBoundingSphere();let d=1e9,r=g.boundingSphere.radius;
     if(o.isInstancedMesh){if(!o.count)return;const A=o.instanceMatrix.array;for(let i=0;i<Math.min(o.count,400);i++){p.set(A[i*16+12],A[i*16+13],A[i*16+14]).applyMatrix4(o.matrixWorld);d=Math.min(d,p.distanceTo(c))}}else{d=p.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld).distanceTo(c)-r}
     if(d<NAH&&(r>.10)&&this.ruht(o))this.warte.push([d,o])}
   for(const k of o.children)geh(k,sicht)};geh(S.K.S,true);this.warte.sort((a,b)=>a[0]-b[0])}
 neu(o){const g0=o.geometry,g=new T.BufferGeometry;for(const k of['position','farbe','uv'])if(g0.attributes[k])g.setAttribute(k,g0.attributes[k]);g.setAttribute('nS',richtung(g0));g.setIndex(g0.index);g.boundingSphere=g0.boundingSphere;
  let m;if(o.isInstancedMesh){m=new T.InstancedMesh(g,this.stoff(),1);m.instanceMatrix=o.instanceMatrix;m.count=o.count}else m=new T.Mesh(g,this.stoff());lagen(m,0);m.frustumCulled=false;m.matrixAutoUpdate=false;m.matrixWorldAutoUpdate=false;m.matrixWorld.copy(o.matrixWorld);m.renderOrder=(o.renderOrder||0)+1;m.name='schneehaut';this.S.K.S.add(m);this.L.set(o,m)}
 weg(o){const m=this.L.get(o);m.parent?.remove(m);/* die Punkte gehoeren dem Bauteil: nur loslassen */this.L.delete(o)}
 schritt(dt){const{S}=this,K=S.K,an=Q.naesse>1&&!K.innen&&U.uSchnee.value>.24;if(!an){if(this.L.size)for(const o of[...this.L.keys()])this.weg(o);this.warte.length=0;return}
  if((this.t-=dt)<0){this.t=.9;this.suche();const c=K.C.position,p=this._p;for(const[o,m]of this.L){if(o.isInstancedMesh){m.count=o.count;if(m.instanceMatrix!==o.instanceMatrix){this.weg(o);continue}}const g=o.geometry;if(g.attributes.position!==m.geometry.attributes.position){this.weg(o);continue}
    if(!o.isInstancedMesh&&p.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld).distanceTo(c)-g.boundingSphere.radius>WEG)this.weg(o)}}
  if(this.warte.length&&this.L.size<HOECHST){const[,o]=this.warte.shift();if(!this.L.has(o)&&o.parent)this.neu(o)}
  for(const[o,m]of this.L){let q=o,da=true;while(q.parent){da=da&&q.visible;q=q.parent}if(q!==K.S){this.weg(o);continue}m.visible=da;const a=m.matrixWorld.elements,b=o.matrixWorld.elements;if(a[12]!==b[12]||a[13]!==b[13]||a[0]!==b[0]||a[14]!==b[14])this.weg(o)}}
}
