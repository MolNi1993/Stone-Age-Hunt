// Gesichter mit Regung (V18): acht Formen je Kopf (Mund auf, breit, rund, froh, traurig, Brauen hoch, zusammen, in Sorge) als Verschiebung im Punktschattierer.
// assets/gesichter.bin (v18/werk/gesichter.py, aus MakeHuman, CC0) haelt je Kopf rund 12 000 Messpunkte mit Weg und Aenderung der Flaechenrichtung je Form. Jeder Punkt eines
// Koerpers und jede Haarwurzel im Gesicht merkt sich nur die Nummer seines naechsten Messpunkts (Punktwert regV), so gehen Bart und Wimpern mit. Zaehne und Zunge kommen dazu,
// sobald ein Mund aufgeht. Alles hier ist nur fuers Auge: nichts im Spiel haengt daran, zu mehreren rechnet es jeder fuer sich.
import {T,Q,U,hole,entpacke,material,klon} from './kern.js';
import {hautBild} from './tier.js';import {drinnen} from './modus.js';
import {BREIT} from './regform.js';
const V=T.Vector3,KOPF={held:'jaeger',heldin:'jaegerin',faust:'jaeger',haken:'jaeger',flach:'jaeger',jaeger:'jaeger',jaegerin:'jaegerin',alter:'alter',aelteste:'aelteste',kind:'kind'};
export const FORM={auf:0,breit:1,rund:2,froh:3,traurig:4,brauhoch:5,brauzu:6,brauweh:7};
let D=null,laedt=null,zahn=null;
function spalten(b,o,n,k,A){const u=new A(b.slice(o,o+n*k*A.BYTES_PER_ELEMENT)),r=new A(n*k);for(let i=0;i<k;i++)for(let j=0;j<n;j++)r[j*k+i]=u[i*n+j];return r}
async function holen(){const[J,b]=await Promise.all([hole('assets/gesichter.json','json'),entpacke('assets/gesichter.bin')]);const R={};let o=0;
 for(const name of['jaeger','jaegerin','alter','aelteste','kind']){const j=J[name],n=j.n,P=spalten(b,o,n,3,Int16Array);o+=n*6;const N=spalten(b,o,n,3,Int8Array);o+=n*3;const d=spalten(b,o,n,24,Int8Array);o+=n*24;const dn=spalten(b,o,n,24,Int8Array);o+=n*24;if(o%2)o++;const Z=spalten(b,o,j.z,3,Int16Array);o+=j.z*6;
  /* Bild: acht Reihenbloecke, je Punkt der Weg (rgb); darunter acht Bloecke mit der Flaechenrichtung. Platz 0 bleibt leer: Punkt ausserhalb des Gesichts */
  const h=Math.ceil((n+1)/BREIT),F=new Float32Array(BREIT*h*16*4);for(let i=0;i<n;i++)for(let k=0;k<8;k++){const z=((h*k)*BREIT+i+1)*4,y=((h*(k+8))*BREIT+i+1)*4;for(let q=0;q<3;q++){F[z+q]=d[i*24+k*3+q]/127*j.d[k];F[y+q]=dn[i*24+k*3+q]/127*j.dn[k]}}
  const t=new T.DataTexture(F,BREIT,h*16,T.RGBAFormat,T.FloatType);t.needsUpdate=true;
  /* Gitter von 6 mm zum Suchen */const G=new Map,g=(x,y,z)=>((Math.floor(x*167)+256)*512+Math.floor(y*167)+0)*512+Math.floor(z*167)+256;for(let i=0;i<n;i++){const k=g(P[i*3]/16000,P[i*3+1]/16000,P[i*3+2]/16000),e=G.get(k);e?e.push(i):G.set(k,[i])}
  R[name]={n,h,P,N,t,G,g,dreh:new V(...j.dreh),Z,z:null}}
 const q=J.zahn,uv=spalten(b,o,q.n,2,Uint16Array);o+=q.n*4;const I=new Uint16Array(b.slice(o,o+q.ni*2));o+=q.ni*2;const uv2=new Uint16Array(q.n*2+8),u2=new Uint8Array(q.n+4),I2=new Uint16Array(q.ni+6);uv2.set(uv);u2.set(new Uint8Array(b.slice(o,o+q.n)));u2.set([2,2,2,2],q.n);I2.set(I);I2.set([0,1,2,0,2,3].map(i=>i+q.n),q.ni);zahn={uv:new T.BufferAttribute(uv2,2,true),I:new T.BufferAttribute(I2,1),u:new T.BufferAttribute(u2,1,false)};zahnstoff();/* Zahnbild gleich mitladen, sonst ist der erste offene Mund leer */return D=R}
// naechster Messpunkt zu x,y,z mit Flaechenrichtung a,b,c (Ober- und Unterlippe liegen aufeinander, nur die Richtung trennt sie). 0: keiner in der Naehe
function naechster(K,x,y,z,a,b,c,gn){let best=6.4e-5,w=0;const P=K.P,N=K.N;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(let k=-1;k<2;k++){const L=K.G.get(K.g(x+i*.006,y+j*.006,z+k*.006));if(L)for(const q of L){const X=P[q*3]/16000-x,Y=P[q*3+1]/16000-y,Z=P[q*3+2]/16000-z;let d=X*X+Y*Y+Z*Z;if(gn){const A=N[q*3]/127-a,B=N[q*3+1]/127-b,C=N[q*3+2]/127-c;d+=(A*A+B*B+C*C)*gn}if(d<best){best=d;w=q+1}}}return w}
// Punktwert regV fuer ein Netz, in Haeppchen: ein grosser Haarschopf hat 475 000 Punkte, das soll kein Bild anhalten
function*nummern(g,s,K,haar){const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.huv,z=new Uint16Array(p.count);let t=0;
 if(!haar){for(let i=0;i<p.count;i++){const y=p.getY(i)*s,x=p.getX(i)*s;if(y<1.40||Math.abs(x)>.14)continue;z[i]=naechster(K,x,y,p.getZ(i)*s,n.getX(i),n.getY(i),n.getZ(i),1.4e-4);if(++t%900===0)yield}}
 else for(let i=0;i<p.count;){let e=i+1;while(e<p.count&&!(u.getY(e)===0&&u.getY(e-1)>0))e++;const x=(p.getX(i)+p.getX(Math.min(i+1,e-1)))*.5*s,y=p.getY(i)*s,Z=p.getZ(i)*s;/* nur Wurzeln vorn im Gesicht: Bart, Schnurrbart, Schlaefen */if(y>1.44&&Z>-.01&&Math.abs(x)<.10){const w=naechster(K,x,y,Z,0,0,0,0);if(w)z.fill(w,i,e);if(++t%900===0)yield}else if(++t%20000===0)yield;i=e}
 /* Manche Netze haben verwachsene Lippen (Kind, ferne Stufen): Dreiecke zwischen Ober- und Unterlippe fallen weg, sonst spannt sich Haut durch den offenen Mund */
 if(!haar&&g.index){const I=g.index.array,F=K.t.image.data,d=i=>F[z[i]*4+1];let n=0;for(let i=0;i<I.length;i+=3){const a=I[i],b=I[i+1],c=I[i+2];if(!(z[a]|z[b]|z[c]))continue;const A=d(a),B=d(b),C=d(c);if(Math.max(A,B,C)-Math.min(A,B,C)>(Math.abs(p.getX(a)*s)<.014?.005:.012)){I[i+1]=I[i+2]=a;n++}}if(n)g.index.needsUpdate=true;g.userData.lippe=n}
 g.setAttribute('regV',new T.BufferAttribute(z,1,false))}
// --- Mundbewegungen beim Sprechen: Silben aus auf/breit/rund, dazwischen schliessen die Lippen
const SILBEN=[[.42,.15,0],[.26,.45,0],[.30,0,.55],[.18,0,.85],[.12,.55,0],[.50,0,.12],[.05,.1,.1]];
function sprechen(r,dt){const s=r.sp;s.t-=dt;if(s.t<=0){const pause=Math.random()<.16;s.z=pause?[0,0,0]:SILBEN[Math.random()*SILBEN.length|0];s.k=.65+.5*Math.random();s.t=pause?.12+.35*Math.random():.09+.10*Math.random()}
 const g=1-Math.exp(-dt*19);for(let i=0;i<3;i++)s.w[i]+=(s.z[i]*s.k*(r.redet>0?1:0)-s.w[i])*g}
// Stimmungen: Ziele der acht Formen, dazu Zukneifen der Augen
export const STIMMUNG={ruhig:{},froh:{froh:1.15,brauhoch:.10,zu:.12},lacht:{froh:1.45,auf:.36,breit:.35,brauhoch:.12,zu:.30},traurig:{traurig:1.2,brauweh:1.7,zu:.16},schreck:{auf:.42,brauhoch:1,rund:.25,brauweh:.5,zu:-1},zorn:{brauzu:.78,breit:.35,traurig:.45},kampf:{brauzu:.68,auf:.20,breit:.7},schmerz:{brauzu:.55,brauweh:1,auf:.30,breit:.9,zu:.55},muehe:{brauzu:.55,breit:.5,zu:.3},staunt:{brauhoch:.8,auf:.14},wind:{brauzu:.25,breit:.12,zu:.42},muede:{zu:.34,brauweh:.2}};
// fuer das Spiel: stimme(T_,'froh',4) setzt fuer vier Sekunden eine Stimmung, redet(T_,3) laesst den Mund drei Sekunden sprechen
export const stimme=(t,was,dauer=3,staerke=1)=>{if(t?.wert?.mensch){const r=t.reg??=neu();r.mut=STIMMUNG[was]||STIMMUNG.ruhig;r.dauer=dauer;r.st=staerke}};
export const redet=(t,dauer=2.5)=>{if(t?.wert?.mensch){const r=t.reg??=neu();r.redet=Math.max(r.redet,dauer)}};
const neu=()=>({w:new Float32Array(8),z:new Float32Array(8),zu:0,mut:STIMMUNG.ruhig,grund:STIMMUNG.ruhig,dauer:0,st:1,redet:0,sp:{t:0,z:[0,0,0],k:1,w:[0,0,0]},klein:Math.random()*9,an:false});
const M=new T.Matrix4,P=new V;
export class Regung{
 constructor(K,S){this.K=K;this.S=S;this.lt=0;this.jobs=[];this.warte=new WeakSet;this.zaehne=[];this.n=0;K.vorBild.push(()=>this.schritt(Math.min(.05,K.dt||0)))}
 // Was zu hoeren ist, steht auch im Gesicht: ton.js meldet jede Stimme mit ihrem Ort
 hoert(n,p){const um=(r,f)=>{const q=p||this.K.C.position;for(const t of this.K.koerper)if(t.wert?.mensch&&!t.tot&&t.g.visible){const d=Math.hypot(t.g.position.x-q.x,t.g.position.z-q.z);if(d<r&&Math.abs(t.g.position.y-q.y)<3)f(t,d)}},naechst=(r,f)=>{let b=null,e=r;um(r,(t,d)=>{if(d<e){e=d;b=t}});if(b)f(b)};
  if(/^jubel/.test(n))um(p?7:16,t=>Math.random()<.8&&stimme(t,Math.random()<.6?'lacht':'froh',1.8+1.6*Math.random()));
  else if(/lacht|lachen/.test(n)&&p){um(4,t=>Math.random()<.5&&stimme(t,'froh',2));naechst(1.2,t=>stimme(t,'lacht',1.9))}
  else if(/^schmerz/.test(n)&&p)naechst(1.4,t=>stimme(t,'schmerz',1.1));
  else if(/^nieder_/.test(n)&&p){um(10,(t,d)=>d>1&&stimme(t,'schreck',1.6));naechst(1,t=>stimme(t,'schmerz',2))}
  else if(/^seufz/.test(n)&&p)naechst(1.4,t=>{stimme(t,'traurig',2.4);t.reg.seufz=1.5});
  else if(/^schreck/.test(n)&&p)naechst(1.4,t=>stimme(t,'schreck',1.4))}
 // Grundstimmung: Kampf, Trauer, Wind im Gesicht. Zweimal je Sekunde
 lage(){const S=this.S,k=new Map;for(const h of S?.kaempfer||[])if(h.t){const a=h.K?.art;if(h.kopf?.F||/^(stich|keule|block|hieb|wurf|bogen|griff|packen|weich|parade|taumel)/.test(a||''))k.set(h.t,1)}
  const w=U.uWind.value,stark=w.z>1.05&&!this.K.innen;for(const t of this.K.koerper){const r=t.reg;if(!r?.an)continue;let g='ruhig';if(k.has(t))g='kampf';else if(S?.traurig?.(t))g='traurig';else if(stark&&!drinnen(t.g.position)&&!t.dach){const e=t.g.matrixWorld.elements,q=(e[8]*w.x+e[10]*w.y)/(Math.hypot(e[8],e[10])||1);if(q<-.15)g='wind'}r.grund=STIMMUNG[g]}}
 auftrag(g,s,k,haar){if(this.warte.has(g)||g.attributes.regV)return;this.warte.add(g);this.jobs.push(nummern(g,s,k,haar))}
 schritt(dt){this.n=0;const an=Q.regung|0;const to=this.S?.ton;if(to&&!to.hoert)to.hoert=(n,p)=>Q.regung&&this.hoert(n,p);if((this.lt-=dt)<0&&an){this.lt=.5;this.lage()}if(!an){if(this.war){this.war=false;for(const t of this.K.koerper)this.aus(t);for(const z of this.zaehne)z.visible=false}return}this.war=true;
  if(!D){laedt??=holen().catch(e=>{console.warn('gesichter',e)});return}
  /* je Bild hoechstens rund 1,5 ms fuer neue Netze */if(this.jobs.length){const t0=performance.now();while(this.jobs.length&&performance.now()-t0<1.5)if(this.jobs[0].next().done)this.jobs.shift()}
  const c=this.K.C.position,weit=an>1?26:9;let z=0;for(const t of this.K.koerper){if(!t.wert?.mensch)continue;const d=t.g.position.distanceTo(c);if(d>weit||t.l>1||!t.g.visible||!t.g.parent){if(t.reg?.an)this.aus(t);continue}
   const K_=D[KOPF[t.A.name]];if(!K_)continue;const r=t.reg??=neu();this.n++;if(!r.an){r.an=true;for(const L of t.lod)for(const m of L){const u=m.material.uniforms;if(u.uForm){u.uForm={value:r.v??=[new T.Vector4,new T.Vector4]};u.tForm={value:K_.t};u.uFormH={value:0}}}}
   /* Nummern fuer die Stufen, die gleich zu sehen sind; erst dann bewegt sich das Gesicht */for(const m of t.lod[t.l]){const u=m.material.uniforms;if(!u.uForm)continue;if(!m.geometry.attributes.regV)this.auftrag(m.geometry,t.A.s,K_,m.material.name==='haar');else u.uFormH.value=K_.h}
   this.rechne(t,r,dt);if((r.w[0]>.06||r.w[3]>.35||r.sp.w[0]>.06)&&d<9)this.zahn(z++,t,r,K_)}
  for(;z<this.zaehne.length;z++)this.zaehne[z].visible=false}
 aus(t){const r=t.reg;if(!r?.an)return;r.an=false;r.w.fill(0);r.zu=0;for(const v of r.v||[])v.set(0,0,0,0);for(const L of t.lod)for(const m of L){const u=m.material.uniforms;if(u.uFormH)u.uFormH.value=0}}
 rechne(t,r,dt){if(t.fv?.[5]&&Math.abs(t.fv[4])>.45&&!(r.dauer>.4))stimme(t,'schmerz',.8);if(r.dauer>0)r.dauer-=dt;if(r.redet>0)r.redet-=dt;const m=r.dauer>0?r.mut:r.grund,s=r.dauer>0?r.st:1,z=r.z;for(const k in FORM)z[FORM[k]]=(m[k]||0)*s;
  /* Seufzer: erst einatmen, dann geht der Mund etwas auf */if(r.seufz>0){r.seufz-=dt;if(r.seufz<.85)z[0]+=.22*Math.sin(Math.PI*Math.max(0,r.seufz)/.85)}
  /* kleine Regungen, damit kein Gesicht einfriert */r.klein+=dt;const q=r.klein;z[5]+=.10*Math.max(0,Math.sin(q*.63)*Math.sin(q*.271+1));z[3]+=.06*Math.max(0,Math.sin(q*.37+2));
  sprechen(r,dt);const g=1-Math.exp(-dt*(r.dauer>0?9:4));for(let i=0;i<8;i++)r.w[i]+=(z[i]-r.w[i])*g;const v=r.v,S=r.sp.w,a=Math.min(1,r.w[0]+S[0]);v[0].set(a,Math.min(1,r.w[1]+S[1]),Math.min(1,r.w[2]+S[2]),r.w[3]);v[1].set(r.w[4],r.w[5],r.w[6],r.w[7]);r.auf=a;
  /* Zukneifen, unter 0 aufgerissen: augen() in tier.js nimmt es mit dem Blinzeln zusammen */r.zu+=((m.zu||0)*s-r.zu)*g}
 zahn(i,t,r,K_){let m=this.zaehne[i];if(!m){if(i>7)return;m=new T.Mesh(new T.BufferGeometry,klon(zahnstoff()));m.material.uniforms.uAuf={value:0};m.material.uniforms.uKiefer={value:new V};m.matrixAutoUpdate=false;m.frustumCulled=false;this.K.S.add(m);this.zaehne[i]=m}
  if(!K_.z){const g=K_.z=new T.BufferGeometry;const q=new Float32Array(K_.Z.length+12);for(let j=0;j<K_.Z.length;j++)q[j]=K_.Z[j]/16000;/* dunkler Rachen hinter den Vorderzaehnen, sonst sieht man durch den offenen Mund in den hohlen Kopf */{let a=9,e=-9,o=-9,u=9,x=0;const N=K_.Z.length;for(let j=0;j<N;j+=3){a=Math.min(a,q[j+2]);e=Math.max(e,q[j+2]);u=Math.min(u,q[j+1]);o=Math.max(o,q[j+1]);x=Math.max(x,Math.abs(q[j]))}const z=a+(e-a)*.42;x*=.8;u+=.010;q.set([-x,u,z,x,u,z,x,o,z,-x,o,z],N)}g.setAttribute('position',new T.BufferAttribute(q,3));g.setAttribute('uv',zahn.uv);g.setAttribute('unten',zahn.u);g.setIndex(zahn.I);g.computeVertexNormals()}
  const b=t.B.kopf,n=t.sk.bones.indexOf(b);m.geometry=K_.z;m.visible=!!zahnBild.value;m.matrix.multiplyMatrices(b.matrixWorld,t.sk.boneInverses[n]);m.matrixWorld.copy(m.matrix);m.material.uniforms.uAuf.value=r.auf;m.material.uniforms.uKiefer.value.copy(K_.dreh)}
}
let mZahn=null,zahnBild={value:null};
function zahnstoff(){if(mZahn)return mZahn;hautBild('zaehne.webp',1).then(t=>zahnBild.value=t);return mZahn=material({name:'zahn',side:T.DoubleSide,uniforms:{tZahn:zahnBild,uAuf:{value:0},uKiefer:{value:new V}},
 v:`attribute float unten;uniform float uAuf;uniform vec3 uKiefer;varying vec3 vP,vN,vR;varying vec2 vU;varying float vD;void main(){vD=step(1.5,unten);vec3 p=position,n=normal;float a=.349*uAuf*unten*(1.-vD),c=cos(a),s=sin(a);vec3 q=p-uKiefer;q=vec3(q.x,q.y*c-q.z*s,q.y*s+q.z*c);p=q+uKiefer;n=vec3(n.x,n.y*c-n.z*s,n.y*s+n.z*c);vR=position-uKiefer;vU=vec2(uv.x,1.-uv.y);vP=(modelMatrix*vec4(p,1.)).xyz;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
 f:`varying vec3 vP,vN,vR;varying vec2 vU;varying float vD;uniform sampler2D tZahn;uniform float uAuf;void main(){if(vD>.5){gl_FragColor=vec4(nebel(vec3(.006,.0015,.001)*(.3+umgebung(vec3(0.,0.,1.)).g),vP),1.);return;}vec3 n=normalize(vN),V=normalize(cameraPosition-vP);if(dot(n,V)<0.)n=-n;/* tief im Mund wird es dunkel, vorn faellt Licht auf die Zaehne */float tief=smoothstep(.030,.075,vR.z),ao=mix(.03,.92,tief*tief)*mix(.6,1.,smoothstep(.05,.35,uAuf));vec3 c=pow(texture(tZahn,vU).rgb,vec3(2.2))*vec3(1.22,1.13,.95);/* zum Mundwinkel hin deckt die Wange das Licht ab; am Feuer strahlen Zaehne sonst heller als alles im Gesicht */c*=(1.-.72*smoothstep(.009,.026,abs(vR.x)))*mix(.50,1.,smoothstep(.04,.30,umgebung(vec3(0.,1.,0.)).g));float sh=schatten(vP,n);vec3 o=beleuchte(c*sqrt(ao),.28,vec3(.030*ao),n,V,vP,ao,sh*ao);gl_FragColor=vec4(nebel(o,vP),1.);}`})}
