// Innenraum der Hoehle, weit neben dem Tal bei (1300, 0). Der Grundriss kommt aus gewoelbe.js; hier entstehen daraus
// Netz, Tropfsteine, Teich und Licht. Netz, Boden und Wand kommen aus demselben Abstandsfeld, darum passt alles zueinander.
import {T,U,material} from './kern.js';import {lagen} from './welt.js';import {rausch,oberflaeche,lage,DREI} from './netz.js';import {Gewoelbe,HOEHLE,TIEFE} from './gewoelbe.js';
export {HOEHLE,TIEFE};
const kl=(x,a,b)=>x<a?a:x>b?b:x,sm=(a,b,x)=>{const t=kl((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const ZELLE=.32,RINGE=5;

const HELLER=1.5;
export class Raum extends Gewoelbe{
 constructor(W,plan=HOEHLE){
  super(plan);this.W=W;this.feuer=[];
  const T4=()=>new T.Vector4(0,-99,0,0),P=plan.teich;
  // alte Feuerstellen: k Helligkeit bei vollem Brand, glut 0..1
  this.hn=plan.feuer.length;this.lampen=!!plan.lampen;
  this.herde=plan.feuer.map(([x,z,k],i)=>({i,x:x+this.mx,z:z+this.mz,y:0,k,glut:0,f:null}));
  this.tag={value:new T.Vector4(this.aus.x-this.aus.rx*.8,this.my+1.5,this.aus.z-this.aus.rz*.8,0)};
  this.u={uTag:this.tag,uTagF:this.tagF={value:new T.Color},
   uHerd:{value:Array.from({length:this.hn},T4)},
   uTeich:{value:new T.Vector4(P.x+this.mx,P.spiegel+this.my,P.z+this.mz,P.r)},
   // Ringe auf dem Wasser: x, z, Beginn (uZeit), Staerke
   uRing:{value:Array.from({length:RINGE},()=>new T.Vector4(0,0,-99,0))},
   tBF:W.x.tBF,tBN:W.x.tBN}}

 // Platz fuer eine Malerei: von einem Punkt in der Hoehle (Welt) in Richtung ri bis zum Fels. Liefert {p Punkt, n Richtung in den Raum,
 // treffer fuer anWand} oder null. Gemessen wird am Netz, das Abstandsfeld liegt stellenweise einige cm daneben. Bilder bis r Meter um p
 wandStelle(von,ri,r=1.6){
  const V=T.Vector3,o=new V(this.mx,this.my,this.mz),d=ri.clone().normalize(),q=von.clone().sub(o);let i=0;
  while(i<400&&this.fels(q.x,q.y,q.z)<0){q.addScaledVector(d,.05);i++}
  if(!i||i===400)return null;
  const{position:{array:P},normal:{array:N}}=this.netz.geometry.attributes,I=this.netz.geometry.index.array,L=[],n=new V,R2=(r+.6)**2,h=new V;
  for(let k=0;k<I.length;k+=3){
   const a=I[k]*3;if((P[a]-q.x)**2+(P[a+1]-q.y)**2+(P[a+2]-q.z)**2>R2)continue;
   const D=[0,1,2].map(j=>new V().fromArray(P,I[k+j]*3));L.push(D);
   if(D[0].distanceTo(q)<.7&&N[a]*d.x+N[a+1]*d.y+N[a+2]*d.z<0)n.add(h.fromArray(N,a))}
  if(!n.lengthSq())return null;
  n.normalize();
  // Dreiecke nach ihrer Lage quer zur Wand in Faecher legen: anWand fragt fuer jeden Punkt der Flaeche einmal in Richtung -n
  const x=new V(0,1,0).cross(n);if(x.lengthSq()<.01)x.set(1,0,0);x.normalize();
  const y=n.clone().cross(x),F=.25,fach=new Map,s=new T.Ray,b3=new T.Box3;
  for(const D of L){
   b3.makeEmpty();for(const e of D)b3.expandByPoint(h.set(e.dot(x),e.dot(y),0));
   for(let a=Math.floor(b3.min.x/F);a<=Math.floor(b3.max.x/F);a++)for(let c=Math.floor(b3.min.y/F);c<=Math.floor(b3.max.y/F);c++){const k=a*4096+c;(fach.get(k)||(fach.set(k,[]),fach.get(k))).push(D)}}
  const treffer=(von,ri)=>{
   s.origin.copy(von).sub(o);s.direction.copy(ri);
   const M=ri.dot(n)<-.999?fach.get(Math.floor(s.origin.dot(x)/F)*4096+Math.floor(s.origin.dot(y)/F))||[]:L;let b=null,e=1e9;
   for(const[a,c,g]of M)if(s.intersectTriangle(a,c,g,false,h)){const f=h.distanceToSquared(s.origin);if(f<e){e=f;b=h.clone()}}
   return b&&b.add(o)};
  const p=treffer(q.clone().add(o).addScaledVector(d,-.8),d);
  return p?{p,n,treffer}:null}

 // Heller Kalk an den Waenden mit Bildern: die Maler haben den Fels vor dem ersten Strich blank geschabt. Er faengt das Licht der Fackel,
 // darum treten die Tiere schon von weitem aus dem Dunkel. L: [{p,n,breite,kalk}]; die Zonen laufen weich ineinander
 *kalkgrund(L){
  const g=this.netz.geometry,P=g.attributes.position.array,N=g.attributes.normal.array,K=g.attributes.kalk.array;
  for(const b of L){
   const x=b.p.x-this.mx,y=b.p.y-this.my,z=b.p.z-this.mz,r=b.breite*.55+1.7,R2=r*r;
   for(let i=0,k=0;k<K.length;i+=3,k++){
    const a=P[i]-x,c=(P[i+1]-y)*1.15,d=P[i+2]-z,q=a*a+c*c+d*d;if(q>R2)continue;
    const w=(1-sm(.18,1,Math.sqrt(q)/r))*sm(.1,.5,N[i]*b.n.x+N[i+1]*b.n.y+N[i+2]*b.n.z)*(b.kalk??1);
    K[k]=1-(1-K[k])*(1-w)}
   yield}
  g.attributes.kalk.needsUpdate=true}

 // Hoehe der Decke ueber einem Punkt (Welt)
 decke(x,z){return this.my+this.deckeBei(x-this.mx,z-this.mz,this.boden(x,z)-this.my)}
 // Reicht das Licht von a nach b? 0..1, weich am Rand. Gerechnet im Raster der Feldwerte, relativ zur Mitte
 sicht(ax,ay,az,bx,by,bz){
  const{F,nx,ny,nz}=this.gitter,[x0,,y0,,z0]=this.box,dx=bx-ax,dy=by-ay,dz=bz-az,l=Math.hypot(dx,dy,dz),n=Math.ceil(l/.3);let r=1;
  for(let s=1;s<n;s++){
   const t=s/n,i=(ax+dx*t-x0)/ZELLE,j=(ay+dy*t-y0)/ZELLE,k=(az+dz*t-z0)/ZELLE,a=i|0,b=j|0,c=k|0;
   if(a<0||b<0||c<0||a>nx-2||b>ny-2||c>nz-2)return 0;
   const u=i-a,v=j-b,w=k-c,o=(c*ny+b)*nx+a,O=o+nx*ny;
   const f=((F[o]*(1-u)+F[o+1]*u)*(1-v)+(F[o+nx]*(1-u)+F[o+nx+1]*u)*v)*(1-w)+((F[O]*(1-u)+F[O+1]*u)*(1-v)+(F[O+nx]*(1-u)+F[O+nx+1]*u)*v)*w;
   r=Math.min(r,.5-f*5.5/(1.2+l*(1-t)));if(r<=0)return 0}
  return r}
 // Licht der Feuerstellen an einem Punkt mit Normale: Werte fuer die Attribute 'licht' (die ersten drei) und 'licht2' (bis zu vier weitere)
 bake(L,o,x,y,z,a,c,d){
  for(let i=0;i<this.hn;i++){
   const H=this.herde[i],hx=H.x-this.mx,hy=H.y-this.my+.75,hz=H.z-this.mz,q=Math.hypot(hx-x,hy-y,hz-z);
   L[o+i]=q>24?0:this.sicht(x+a*.34,y+c*.34,z+d*.34,hx,hy,hz)}}

 // ---- Netz: Oberflaeche durch die Zellen, in denen das Feld das Vorzeichen wechselt ----
 *baue(){
  yield*this.raster();
  for(const H of this.herde){H.y=this.boden(H.x,H.z);H.oben=this.lampen?this.steinHoehe([H.x-this.mx,H.z-this.mz,.34,H.x-this.mx+H.z-this.mz]):0}
  const bd=(x,z)=>this.hol(this.B,x+this.mx,z+this.mz,0),f=(x,y,z)=>this.feld(x,y,z,bd(x,z)),{P,I,G:gitter}=yield*oberflaeche(f,this.box,ZELLE,(x,z)=>this.leer(x,z));
  this.gitter=gitter;yield;
  // Bodenpunkte genau auf boden(x,z), Normalen und Verschattung aus dem Feld
  const n=P.length/3,N=new Float32Array(n*3),A=new Float32Array(n*3),L=new Float32Array(n*this.hn);
  for(let i=0;i<n;i++){
   const x=P[i*3],z=P[i*3+2];let y=P[i*3+1];const b=bd(x,z),w=this.fels(x,b+.02,z),am=w<-.10;if(am&&Math.abs(y-b)<.35)y=P[i*3+1]=b;
   const[a,c,d,ao]=lage(f,x,y,z);N.set([a,c,d],i*3);A.set([ao,am&&y===b?1:sm(.25,-.1,w)*sm(.6,.1,y-b),this.glatt(x,z)],i*3);
   this.bake(L,i*this.hn,x,y,z,a,c,d);
   if(i%60===59)yield}
  const stoff=this.stoff=felsMaterial(this),netz=this.netzAus=(P,N,A,L,I)=>{
   const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));
   g.setAttribute('ab',new T.Float32BufferAttribute(A,3));this.lichter(g,L);g.setAttribute('kalk',new T.Float32BufferAttribute(new Float32Array(P.length/3),1));g.setIndex(I);g.computeBoundingSphere();
   const m=lagen(new T.Mesh(g,stoff),0,3);m.position.set(this.mx,this.my,this.mz);return m};
  const G=this.G=new T.Group;G.visible=false;
  G.add(this.netz=netz(P,N,A,L,I));yield;
  G.add(this.steine=netz(...yield*this.zapfenNetz()));
  // lose Bloecke fuer den Steinschlag (tiefe.js), ohne Licht der Lampen
  if(this.lampen)this.fallsteine=[.11,.16,.13,.2,.09,.15].map((r,s)=>{const D=[[],[],[],[],[]];this.stein({x:0,y:-r*.35,z:0,l:r,r,art:3,s:s*3+1},...D);D[3].fill(0);const m=netz(...D);m.position.set(0,-99,0);m.visible=false;G.add(m);return m});
  G.add(this.wasser());if(!this.lampen&&!this.plan.zu)G.add(this.blende());else this.gitter=null;/* 18 MB, nur zum Rechnen des Lichts */
  this.W.K.S.add(G);this.fertig=true}
 // L: hn Werte je Punkt, aufgeteilt auf die Attribute
 lichter(g,L){const n=this.hn,z=L.length/n,A=new Float32Array(z*3),B=n>3?new Float32Array(z*4):null;for(let i=0;i<z;i++)for(let k=0;k<n;k++)if(k<3)A[i*3+k]=L[i*n+k];else B[i*4+k-3]=L[i*n+k];
  g.setAttribute('licht',new T.BufferAttribute(A,3));if(B)g.setAttribute('licht2',new T.BufferAttribute(B,4))}

 // Tropfsteine aus Ringen: ungleich dick, leicht gebogen, Fuss und Ansatz breit
 *zapfenNetz(){
  const P=[],N=[],A=[],L=[],I=[],leer=new Array(this.hn).fill(0),bd=(x,z)=>this.hol(this.B,x+this.mx,z+this.mz,0);
  for(const t of this.zapfen){
   if(t.art===3){this.stein(t,P,N,A,L,I);if(P.length%900<130)yield;continue}
   const ab=t.art===0,ringe=Math.max(6,Math.min(14,Math.round((t.l+.4)/.13))),seg=t.r>.12?12:8,von=P.length/3,bx=rausch(t.s,1,2)*.35*t.l,bz=rausch(t.s,5,8)*.35*t.l,flach=ab&&rausch(t.s,3,3)>.16?.35:1,w0=t.s*3;
   for(let j=0;j<=ringe;j++){
    const ein=ab?.42:.10,H=(t.l+ein+(t.art===2?.45:0))*j/ringe-ein,h=Math.max(0,H),u=Math.min(1,h/t.l);// ein: so weit steckt er im Fels
    // Halbmesser: haengend spitz mit breitem Ansatz, stehend stumpf mit Sockel, verwachsen in der Mitte schmal
    const r=t.r*(ab?.10+.90*(1-u)**.85+1.3*Math.exp(-h/.07):t.art===1?.16+.84*Math.sqrt(1-u*u*.97)+.8*Math.exp(-h/.10):.62+.38*Math.abs(2*u-1)**2+1.0*Math.exp(-h/.14)+.9*Math.exp(-Math.max(0,t.l-h)/.16))*(1+.20*rausch(t.s,h*4.5,7)+.12*Math.sin(h*19+t.s));
    const y=ab?t.y-H:t.y+H,k=u*u;
    for(let i=0;i<seg;i++){
     const w=i/seg*6.2832,c=Math.cos(w),s=Math.sin(w),q=r*(1+.30*rausch(c*1.3+t.s,h*1.6,s*1.3+t.s));
     const lx=c*q,lz=s*q*flach,cx=Math.cos(w0),sx=Math.sin(w0),x=t.x+bx*k+lx*cx-lz*sx,z=t.z+bz*k+lx*sx+lz*cx;
     let nx=c*flach,nz=s;const l=Math.hypot(nx,nz)||1;nx/=l;nz/=l;const NX=nx*cx-nz*sx,NZ=nx*sx+nz*cx,ny=ab?-.25:t.art===1?.3+.6*k:0,m=Math.hypot(1,ny);
     P.push(x,y,z);N.push(NX/m,ny/m,NZ/m);
     // am Ansatz im Schatten der Decke, stehend am Fuss dunkler
     A.push(ab?.6+.4*sm(0,.3,h):.5+.5*sm(0,.3,h),0,0)}}
   const V=(P.length/3-von);
   // Spitze
   const e=von+V-seg;
   for(let j=0;j<ringe;j++)for(let i=0;i<seg;i++){const a=von+j*seg+i,b=von+j*seg+(i+1)%seg,c=a+seg,d=b+seg;if(ab)I.push(a,b,c,b,d,c);else I.push(a,c,b,b,c,d)}
   if(t.art<2)for(let i=1;i<seg-1;i++)I.push(...(ab?[e,e+i,e+i+1]:[e,e+i+1,e+i]));
   for(let i=von;i<von+V;i++){const o=i*3;L.push(...leer);this.bake(L,i*this.hn,P[o],P[o+1],P[o+2],N[o],N[o+1],N[o+2])}
   // steht einer im Boden, folgt sein Sockel dem Boden
   if(!ab)for(let i=von;i<von+seg;i++)P[i*3+1]=Math.min(P[i*3+1],bd(P[i*3],P[i*3+2])-.05);
   yield}
  return[P,N,A,L,I]}

 // so hoch liegt die Oberseite eines Steins [x,z,r,s] ueber dem Boden. Sockel sind oben flacher
 steinHoehe([,,r,s]){return r*(.35+.62*(1+.35*rausch(s,1.2,0)))}
 // loser Stein: eine Kugel mit Kanten, halb im Boden
 stein(t,P,N,A,L,I){
  const von=P.length/3,nu=t.r>.1?9:6,nv=t.r>.1?6:4,f=(a,b)=>{const c=Math.cos(b),x=Math.cos(a)*c,y=Math.sin(b),z=Math.sin(a)*c,k=t.r*(1+.75*rausch(x*1.2+t.s,y*1.2,z*1.2)+.35*Math.abs(rausch(x*2.6+t.s,y*2.6+9,z*2.6)));if(t.sockel)return[x*k*1.2,Math.min(y*k*.95,t.r*.62*(1+.35*rausch(t.s,1.2,0))),z*k*1.1];return[x*k*1.15,y*k*.78,z*k]};
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
   const a=i%nu/nu*6.2832,b=(j/nv-.5)*3.1416,p=f(a,b),u=f(a+.12,b),v=f(a,Math.min(1.55,b+.12)),w=f(a,Math.max(-1.55,b-.12)),e=u.map((q,k)=>q-p[k]),g=v.map((q,k)=>q-w[k]);
   let n=[g[1]*e[2]-g[2]*e[1],g[2]*e[0]-g[0]*e[2],g[0]*e[1]-g[1]*e[0]];const l=Math.hypot(...n);n=l>1e-9&&j>0&&j<nv?n.map(q=>q/l):[0,Math.sign(b),0];
   P.push(t.x+p[0],t.y+t.r*.35+p[1],t.z+p[2]);N.push(...n);A.push(.45+.55*sm(-.4,.7,p[1]/t.r),.25,0);for(let k=0;k<this.hn;k++)L.push(0)}
  for(let i=von;i<P.length/3;i++)this.bake(L,i*this.hn,P[i*3],P[i*3+1]+.15,P[i*3+2],N[i*3],N[i*3+1],N[i*3+2]);
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=von+j*(nu+1)+i,b=a+nu+1;I.push(a,b,a+1,a+1,b,b+1)}}

 // Ausgang: quer im Gang haengt der Blick ins Tal, wie ihn die Kamera beim Betreten sah (merke), sonst ein gemalter.
 // Er liegt im Unendlichen: gelesen wird nach der Blickrichtung, darum wandert er beim Gehen wie eine echte Landschaft
 blende(){const a=this.aus,m=material({name:'ausgang',side:T.DoubleSide,uniforms:{uTagF:this.tagF,...this.blick={tBlick:{value:null},uBlick:{value:new T.Vector4(1,1,0,0)}}},
  v:`varying vec3 q;void main(){q=position-(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  f:`varying vec3 q;uniform vec3 uTagF;uniform vec4 uBlick;uniform sampler2D tBlick;
float berg(float x,float s){return texture(uRausch,vec2(x*s+.31,s)).r-.5;}
void main(){if(uPass>.5)discard;vec2 d=q.xy/max(.05,abs(q.z));float w=fwidth(d.y)+.004;
 // gemalt: Wiese, Auwald, zwei Bergketten, Himmel
 vec3 c=mix(vec3(.50,.58,.68),vec3(.22,.36,.66),smoothstep(.05,.9,d.y));c=mix(c,vec3(.80,.80,.80),.7*smoothstep(.52,.75,texture(uRausch,vec2(d.x*.16,d.y*.42)+uZeit*.0006).r));
 float h=.17+.34*berg(d.x,.11)+.07*berg(d.x,.9);c=mix(c,mix(vec3(.24,.29,.40),vec3(.36,.41,.50),smoothstep(h,h-.22,d.y)),smoothstep(w,-w,d.y-h));
 h=.07+.12*berg(d.x+3.,.23)+.03*berg(d.x,2.1);c=mix(c,mix(vec3(.13,.15,.16),vec3(.24,.27,.28),smoothstep(h,h-.1,d.y)),smoothstep(w,-w,d.y-h));
 h=.022+.05*berg(d.x,.37)+.09*(texture(uRausch,vec2(d.x*2.3+.2,.13)).a-.5);c=mix(c,vec3(.035,.042,.035),smoothstep(w,-w,d.y-h));
 float b=1.6/max(.02,-d.y);vec4 g=texture(uRausch,vec2(d.x*b,b)*.06);vec3 wi=mix(mix(vec3(.12,.14,.035),vec3(.26,.25,.09),g.r+.6*(g.b-.5)),vec3(.36,.35,.29)*(.75+.5*g.a),smoothstep(.9,.5,abs(d.x*b-.8*sin(b*.21))/(1.5+.8*g.g)));c=mix(c,mix(wi,vec3(.22,.23,.12),smoothstep(9.,60.,b)),smoothstep(w,-w,d.y+.012));
 c*=mix(vec3(.55,.78,1.3),vec3(1.),sat(uTagF.g/1.55));
 // das gemerkte Bild, zum Rand hin gemalt weiter
 vec2 u=d/uBlick.xy;float da=uBlick.z*smoothstep(1.,.86,max(abs(u.x),abs(u.y)));if(da>0.)c=mix(c,texture(tBlick,u*.5+.5).rgb*mix(vec3(1.),vec3(.55,.78,1.3),uBlick.w),da);
 gl_FragColor=vec4(c*uTagF.g*2.4,1.);}`});
  const M=lagen(new T.Mesh(new T.PlaneGeometry(9,8),m),0,3);M.position.set(a.x-a.rx*1.5,this.my+1.6,a.z-a.rz*1.5);M.rotation.y=Math.atan2(a.rx,a.rz);return M}

 // Blick hinaus aus dem eben gezeichneten Bild uebernehmen, so belichtet, wie ihn das Auge draussen sah
 merke(S,fov){const K=S.K,L=K.look,w=Math.min(K.W,1280),h=Math.max(2,Math.round(w*K.H/K.W)),tan=Math.tan(fov*Math.PI/360),B=this.blick;
  if(this.bRT?.width!==w||this.bRT.height!==h){this.bRT?.dispose();this.bRT=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false})}
  this.mMerke??=K.fsq('uniform sampler2D t,tL;uniform vec4 b;void main(){gl_FragColor=vec4(min(texture2D(t,u).rgb*b.z*.235/pow(clamp(texture2D(tL,vec2(.5)).r,b.x,b.y),b.w),vec3(6.)),1.);}',{t:{value:null},tL:{value:null},b:{value:new T.Vector4}});
  const m=this.mMerke.uniforms;m.t.value=K.rt2.texture;m.tL.value=K.lum[0].texture;m.b.value.set(L.min,L.max,L.belicht,L.anpass);K.voll(this.mMerke,this.bRT);K.R.setRenderTarget(null);
  B.tBlick.value=this.bRT.texture;B.uBlick.value.set(tan*K.W/K.H,tan,1,0);this.merkDunkel=S.dunkel}
 // ---- Teich: stilles, klares Wasser mit Ringen, das die Grotte wirklich spiegelt ----
 wasser(){
  const P=this.plan.teich,g=new T.CircleGeometry(P.r+1.9,40),u={tSp:{value:null},spM:{value:new T.Matrix4}};g.rotateX(-Math.PI/2);
  const m=material({name:'teich',transparent:true,depthWrite:false,uniforms:{...this.u,...u},
   v:`varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
   f:`varying vec3 vP;uniform vec4 uRing[${RINGE}],uTeich,uHerd[${this.hn}];uniform sampler2D tSp;uniform mat4 spM;
vec3 flamme(vec3 p,vec3 R,vec3 f,float w){if(w<=0.)return vec3(0.);vec3 d=f-p;float t=max(0.,dot(d,R));vec3 a=p+R*t-f;a.y-=clamp(a.y,0.,.5);return uFeuerF*w*${.22/HELLER}*exp(-dot(a,a)*26.);}
void main(){if(uPass>.5)discard;vec3 p=vP;vec2 h=vec2(0.);
 // Neigung der Oberflaeche: Ringe laufen nach aussen und verklingen, dazu ein Hauch Bewegung
 for(int i=0;i<${RINGE};i++){vec2 d=p.xz-uRing[i].xy;float r=length(d)+1e-3,t=uZeit-uRing[i].z;if(t>0.&&t<7.){float f=r-t*.55;h+=d/r*sin(f*34.)*exp(-f*f*22.)*uRing[i].w*exp(-t*.55)*smoothstep(0.,.12,r)/(1.+r*1.6);}}
 vec4 w=texture(uRausch,p.xz*.35+uZeit*.010),w2=texture(uRausch,p.xz*.9-uZeit*.013);h+=((w.rg-.5)+(w2.gb-.5)*.6)*.012;
 vec3 n=normalize(vec3(-h.x*.35,1.,-h.y*.35)),V=normalize(cameraPosition-p),R=reflect(-V,n);R.y=max(R.y,.02);
 vec4 q=spM*vec4(p+vec3(n.x,0.,n.z)*1.8,1.);vec3 b=texture(tSp,clamp(q.xy/q.w,.002,.998)).rgb;
 // Dunkles Wasser in der Nacht spiegelt fuer das Auge staerker, als die reine Rechnung sagt
 float F=.13+.87*pow(1.-sat(dot(n,V)),2.2);
 // die Flammen selbst: wie nah geht der gespiegelte Blick an ihnen vorbei
 vec3 s=flamme(p,R,uFeuer[1].xyz-vec3(0.,.1,0.),uFeuer[1].w*.5);for(int i=0;i<${this.hn};i++)s+=flamme(p,R,uHerd[i].xyz-vec3(0.,.35,0.),uHerd[i].w);
  // ein Hauch Licht im Wasser selbst
 vec3 t=vec3(0.);for(int i=0;i<FEUER;i++){vec3 d=uFeuer[i].xyz-p;t+=uFeuerF.r*uFeuer[i].w*vec3(.0035,.0085,.0080)/(1.+dot(d,d)*.30)/${HELLER};}
 gl_FragColor=vec4(b*F*1.35+s+t*(1.-F)*smoothstep(uTeich.w+.9,uTeich.w*.45,distance(p.xz,uTeich.xz)),F);}`});
  const M=lagen(new T.Mesh(g,m),0);M.position.set(P.x+this.mx,P.spiegel+this.my,P.z+this.mz);M.renderOrder=700;
  this.spiegelt(M,u,P.r+1.9);return this.teich=M}
 // Die Grotte von unterhalb der Wasserflaeche gesehen, nur wenn der Teich im Bild ist. Das Bild dafuer (K.sp) braucht drinnen sonst niemand
 spiegelt(M,u,r){
  const K=this.W.K,k=new T.PerspectiveCamera,f=new T.Vector3,B=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),kugel=new T.Sphere(M.position,r),sicht=new T.Frustum,m4=new T.Matrix4,eb=new T.Plane,cp=new T.Vector4,e=new T.Vector4;
  k.layers.disableAll();k.layers.enable(3);
  K.vorBild.push(()=>{
   const C=K.C,p=C.position,y=M.position.y;
   M.visible=K.innen&&p.distanceTo(M.position)<23+r*.8&&sicht.setFromProjectionMatrix(m4.multiplyMatrices(C.projectionMatrix,C.matrixWorldInverse)).intersectsSphere(kugel);
   if(!M.visible||p.y<y)return;
   C.getWorldDirection(f);k.position.set(p.x,2*y-p.y,p.z);k.up.set(0,1,0).applyQuaternion(C.quaternion);k.up.y*=-1;k.lookAt(p.x+f.x,2*y-p.y-f.y,p.z+f.z);k.updateMatrixWorld();k.projectionMatrix.copy(C.projectionMatrix);
   u.spM.value.copy(B).multiply(k.projectionMatrix).multiply(k.matrixWorldInverse);
   // Schnittebene auf die Wasserflaeche legen, sonst steht der Boden im Bild
   eb.normal.set(0,1,0);eb.constant=-y-.01;eb.applyMatrix4(k.matrixWorldInverse);cp.set(eb.normal.x,eb.normal.y,eb.normal.z,eb.constant);
   const m=k.projectionMatrix.elements;e.set((Math.sign(cp.x)+m[8])/m[0],(Math.sign(cp.y)+m[9])/m[5],-1,(1+m[10])/m[14]);cp.multiplyScalar(2/cp.dot(e));m[2]=cp.x;m[6]=cp.y;m[10]=cp.z+1;m[14]=cp.w;k.projectionMatrixInverse.copy(k.projectionMatrix).invert();
   U.uSchatten.value=U.uFern.value=K.leer.depthTexture;
   K.R.setRenderTarget(K.sp);K.R.setClearColor(0,1);K.R.clear();K.R.render(K.S,k);u.tSp.value=K.sp.texture})}
 // ein Tropfen trifft das Wasser (Welt); kraft um 1
 ring(x,z,kraft=1){const R=this.u.uRing.value[this.ri=((this.ri||0)+1)%RINGE];R.set(x,z,U.uZeit.value,kraft)}
 // Tiefe des Wassers an einem Punkt (Welt), 0 ausserhalb
 nass(x,z){if(this.lampen)return Math.max(0,this.pegel-this.boden(x,z));const P=this.plan.teich;return Math.hypot(x-this.mx-P.x,z-this.mz-P.z)<P.r+1.6?Math.max(0,P.spiegel+this.my-this.boden(x,z)):0}

 // ---- Feuer: Pechfackeln oder kleine Feuer im Raum. k: Helligkeit ----
 stelleFeuer(x,z,k=.8,hoch=.1){const f={x,y:this.boden(x,z)+hoch+.5,z,k,an:true,raum:1,unten:this.boden(x,z)+hoch};if(this.lampen){f.y=f.unten+.12;f.fk=.2}this.feuer.push(f);this.W.feuer.push(f);return f}
 loesche(f){this.feuer=this.feuer.filter(q=>q!==f);this.W.feuer=this.W.feuer.filter(q=>q!==f);f.an=false}
 // Feuerstelle i brennt mit glut 0..1; 0 loescht sie
 setzeHerd(i,glut){
  const H=this.herde[i];H.glut=glut;
  if(glut<=0){if(H.f){this.loesche(H.f);H.f=null}return}
  H.f??=this.stelleFeuer(H.x,H.z,H.k*glut,this.lampen?H.oben+.06:.12);
  H.f.k=H.k*glut;if(H.f.st)H.f.st.k=this.lampen?.08+.12*glut:.35+.6*glut}
 schritt(P){
  for(const f of this.feuer)if(f.an&&!P.sys.some(s=>s.st===f.st))f.st=P.feuer(f.x,f.unten,f.z,f.fk??f.k);
  const t=U.uZeit.value;
  for(const H of this.herde){const p=H.i*2.1,fl=.84+.11*Math.sin(t*10.3+p)+.09*Math.sin(t*16.7+1+p)+.06*Math.sin(t*28+2+p);
   this.u.uHerd.value[H.i].set(H.x+Math.sin(t*8+p)*.04,H.y+.62,H.z+Math.cos(t*7+p)*.04,H.f?fl*H.f.k:0)}}
 still(P){for(const f of this.feuer)if(f.st){f.st.an=0;P.sys=P.sys.filter(s=>s.st!==f.st);f.st=null}}

 // ---- Licht: nach der Tagesrechnung aufgerufen, ueberschreibt alles, was drinnen anders ist ----
 licht(S){const L=S.K.look,hell=Math.max(S.H.z.hell||.1,.02),tag=S.dunkel<.5?1:.12+.3*(1-S.dunkel);
  // wird es inzwischen Nacht, faerbt sich das gemerkte Bild blau; aus der Nacht taugt es am Tag nicht
  if(this.merkDunkel!==undefined){const d=S.dunkel-this.merkDunkel,b=this.blick.uBlick.value;b.z=1-sm(.3,.7,-d);b.w=sm(0,.9,d)}
  U.uSonneF.value.setRGB(0,0,0);U.uHell.value=.0032/hell;U.uBoden.value.setRGB(.0034,.0028,.0023);U.uDachL.value.setRGB(0,0,0);U.uWolken.value=0;U.uSchnee.value=0;U.uNass.value=0;
  U.uNebel.value.set(.013,0,0,0);U.uNebelF.value.setRGB(1,1,1);
  // Tiere, Leute und Gegenstaende rechnen mit steilerem Abfall als der Fels, darum heller; der Fels teilt durch HELLER
  U.uFeuerF.value.setRGB(11.6*HELLER,6.4*HELLER,2.9*HELLER);
  Object.assign(L,{belicht:.86,saett:.92,kontrast:1.05,min:.020,max:.6,anpass:.62});L.warm=[.93,1,1.12];S.H.z.look.saett=L.saett; // spiel.js setzt die Saettigung in jedem Bild aus S.H.z: drinnen gilt mittags wie nachts dieselbe
  S.nacht=false;S.kalt=true;S.dunkel=1;S.art=null;S.menge=0;
  if(this.fertig){if(this.lampen||this.plan.zu){this.tagF.value.setRGB(0,0,0);return}this.tagF.value.setRGB(1.25*tag,1.55*tag,1.9*tag);this.tag.value.w=tag}}}

// Licht auf Fels: Feuerstellen mit eingerechnetem Schatten, Fackel und lose Feuer ohne, Tageslicht vom Ausgang.
// c Farbe, r Rauheit, glanz Naesse, ao Verschattung, sicht Anteil je Feuerstelle
const FELSLICHT=n=>/*glsl*/`uniform vec4 uHerd[${n}],uTag;uniform vec3 uTagF;
vec3 schein(vec3 d,float w,vec3 p,vec3 n,vec3 V,vec3 c,float r,float glanz,float ao,float s){
 float r2=dot(d,d);if(w<=0.||r2>900.)return vec3(0.);
 vec3 l=d/sqrt(r2);float nl=sat(dot(n,l)),k=w*(1.-r2/900.)/${HELLER};
 return uFeuerF*k*(s*(c*(nl*.82+.18)+nl*ggx(n,V,l,max(r,.18))*.055*glanz)/(1.+r2*.36)*mix(.35,1.,ao)+c*(.35+.65*s)*.055*mix(.3,1.,ao)/(1.+r2*.014));}
vec3 felslicht(vec3 p,vec3 n,vec3 V,vec3 c,float r,float glanz,float ao,vec3 sicht,vec4 sicht2){
 vec3 o=vec3(0.);
 for(int i=0;i<${n};i++)o+=schein(uHerd[i].xyz-p,uHerd[i].w,p,n,V,c,r,glanz,ao,i<3?sicht[i]:sicht2[i-3]);
 for(int i=0;i<FEUER;i++){bool h=false;for(int j=0;j<${n};j++)if(distance(uFeuer[i].xz,uHerd[j].xz)<.7)h=true;
  if(!h)o+=schein(uFeuer[i].xyz-p,uFeuer[i].w,p,n,V,c,r,glanz,ao,1.);}
 vec3 d=uTag.xyz-p;float r2=dot(d,d);vec3 l=d/sqrt(r2);
 return o+c/PI*uTagF*(sat(dot(n,l))*.75+.25)*5./(1.+r2*.55)*exp(-sqrt(r2)*.11)*ao;}
`;
function felsMaterial(R){return material({name:'hoehle',uniforms:R.u,
 v:`attribute vec3 ab;attribute vec3 licht;${R.hn>3?'attribute vec4 licht2;':''}attribute float kalk;varying vec3 vP,vN,vL,vA;varying vec4 vM;varying float vK;void main(){vK=kalk;vM=${R.hn>3?'licht2':'vec4(0.)'};vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normal;vA=ab;vL=licht;gl_Position=projectionMatrix*viewMatrix*w;}`,
 f:DREI+FELSLICHT(R.hn)+`varying vec3 vP,vN,vL,vA;varying vec4 vM;varying float vK;uniform vec4 uTeich;
void main(){if(uPass>.5)discard;vec3 n=normalize(vN),p=vP;float am=vA.y;
 // wo die gemittelte Normale nicht zur Flaeche passt (Fuss der Wand), zieht die Textur sonst Streifen
 vec3 ng=cross(dFdx(p),dFdy(p));float ngl=length(ng);ng=ngl>1e-9?ng/ngl:n;ng*=sign(dot(ng,n)+1e-5);vec3 nt=normalize(mix(n,ng,smoothstep(.96,.70,dot(n,ng))));
 vec3 c=drei(3.,p,nt,.34);vec3 nn=normalize(fN-nt+n);float r=fR;
 vec4 g=texture(uRausch,p.xz*.045+p.y*.06),k=mix(texture(uRausch,vec2(p.x,p.y*.09)*.19),texture(uRausch,vec2(p.z+7.,p.y*.09)*.19),smoothstep(.35,.65,abs(n.x)/(abs(n.x)+abs(n.z)+1e-3)));
 // Kalk: warme Adern, helle Sinterfahnen, die von oben laufen
 c*=mix(vec3(.62,.55,.48),vec3(1.12,.98,.82),g.r);${R.lampen?'/* unten ist der Kalk grauer und kuehler, die Sinterfahnen heller */c=mix(vec3(dot(c,vec3(.35,.5,.15))),c,.46)*vec3(.86,.93,1.02);':''}float si=smoothstep(.60,.80,k.g+.18*(1.-abs(n.y))-.1)*(1.-am)*(1.-.75*vA.z);c=mix(c,${R.lampen?'vec3(.46,.42,.36),si*.62':'vec3(.36,.28,.19),si*.45'});r=mix(r,.42,si*.7);
 if(am>.02){float m=smoothstep(.15,.75,am+(g.g-.5)*.5);vec3 e=drei(4.,p,nt,.38)*vec3(.82,.68,.54);vec3 en=normalize(fN-nt+n);c=mix(c,e,m);nn=normalize(mix(nn,en,m));r=mix(r,fR,m);}
 // geschabter Kalkgrund unter den Bildern, fleckig und mit ausgefranstem Rand
 float ka=0.;if(vK>.01){vec4 kn=texture(uRausch,vec2(p.x+p.z,p.y)*.47);ka=smoothstep(.12,.95,vK+(k.r-.5)*.42+(g.b-.5)*.36+(kn.g-.5)*.42)*(1.-am)*min(1.,vK*4.);float l=dot(c,vec3(.35,.5,.15));c=mix(c,mix(c,vec3(l),.42)*vec3(1.10,1.,.84)*(2.10+.7*(kn.b-.5)),ka);r=mix(r,.75,ka);}
 // feucht: Flecken ueberall, rund um den Teich viel, unter Wasser ganz
 float dt=distance(p.xz,uTeich.xz),ufer=smoothstep(uTeich.y+.30,uTeich.y+.02,p.y)*smoothstep(uTeich.w+3.,uTeich.w+.5,dt);
 float ns=max(smoothstep(.58,.74,g.b+.12*g.r+.10*smoothstep(8.,3.,dt))*(1.-am*.6)*(1.-.9*vA.z)*(1.-.8*ka),ufer);c*=1.-.38*ns;r=mix(r,.22,ns*.85);
 // Russ ueber den Feuerstellen
 ${R.lampen?'':`for(int i=0;i<${R.hn};i++)`}{${R.lampen?'int i=0;':''}vec2 q=p.xz-uHerd[i].xz;float h=p.y-uHerd[i].y;${R.lampen?'if(false)':''}c*=1.-.72*exp(-dot(q,q)/(.8+.5*max(h,0.)))*smoothstep(1.4,4.,h)*(.6+.6*g.g)*smoothstep(.35,-.2,n.y);${R.lampen?'':'c*=1.-.75*am*exp(-dot(q,q)*1.6)*(.5+g.r);'}}
 vec3 V=normalize(cameraPosition-p);float ao=vA.x;
 // die Augen gewoehnen sich: was nah ist, ahnt man auch ohne Licht; mit der Fackel in der Hand weniger
 vec3 zu=cameraPosition-p;float na=(1.-.75*min(uFeuer[1].w,1.))/(1.+dot(zu,zu)*.045);
 vec3 o=c/PI*umgebung(nn)*ao+c*vec3(.105,.130,.170)*na*(.35+.65*sat(dot(nn,V)))*ao+felslicht(p,nn,V,c,r,.3+ns+si,ao,vL,vM);
 // Kristalle im Sinter blitzen kurz auf, wenn man mit dem Licht vorbeigeht
 vec3 F=uFeuer[1].xyz-p;float gl=texture(uRausch,vec2(p.x+p.z,p.y)*4.3).b,bl=fract(gl*37.+dot(V,vec3(5.1,3.7,4.3)));
 o+=uFeuerF*uFeuer[1].w*step(.80,gl)*smoothstep(.93,1.,bl)*(si+.25*ns)*(1.-am)*${.05/HELLER}/(1.+dot(F,F)*.35);
 // unter Wasser schluckt der Weg des Lichts erst das Rot, dann den Rest
 float tw=dt<uTeich.w+2.?max(0.,uTeich.y-p.y):0.;o*=exp(-tw*(1.+1./max(.25,V.y))*vec3(2.3,1.5,1.5));
 ${R.plan.schacht?`/* der Schacht zur Tiefe laeuft ins Schwarze aus, das Netz endet dort */o*=max(smoothstep(${(R.my+R.box[2]+.35).toFixed(3)},${(R.my+R.plan.knoten.v2[2]-.9).toFixed(3)},p.y),step(${(R.plan.schacht[2]+.8).toFixed(2)},distance(p.xz,vec2(${(R.mx+R.plan.schacht[0]).toFixed(3)},${(R.mz+R.plan.schacht[1]).toFixed(3)}))));`:''}
 o=nebel(o,p);{float w=ns*(1.-ka)*smoothstep(.2,.02,tw);glanz_=w*(.04+.96*pow(1.-sat(dot(nn,V)),5.))*ao*smoothstep(.3,.8,n.y);}gl_FragColor=vec4(o,SPIEGELT);}`})}
