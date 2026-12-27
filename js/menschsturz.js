// Sturz eines Menschen: Becken, Brustkorb und Kopf sind starre Punktwolken, Arme und Beine Gelenkketten.
// Beginnt in der Haltung und mit dem Schwung des Augenblicks, die Muskeln lassen je nach Treffer verschieden schnell nach.
// Dieselbe Bedienung wie Sturz (sturz.js): schritt(dt), ruht, mitte, zeit, schlag, nass, stosse(p,d,k).
import {T} from './kern.js';import {fluss} from './welt.js';import {Masse} from './sturz.js';
const V=T.Vector3,kl=T.MathUtils.clamp,ss=T.MathUtils.smoothstep,zf=(a,b)=>a+Math.random()*(b-a);
const _a=new V,_b=new V,_c=new V,_d=new V,_q=new T.Quaternion,_p=new T.Quaternion,_r=new T.Quaternion,_m=new T.Matrix4,_e=new V,_q0=new T.Quaternion;

// Beginn und Dauer des Nachgebens in s: Beine b, Arme a, Hals h
const NACH={Kopf:{b:[0,.16],a:[0,.14],h:[0,.12]},Hals:{b:[.05,.30],a:[.05,.4],h:[0,.3]},Herz:{b:[.02,.28],a:[0,.35],h:[.05,.3]},
 Brust:{b:[.06,.42],a:[.05,.5],h:[.1,.5]},'Rücken':{b:[.03,.34],a:[.02,.4],h:[.05,.4]},Bauch:{b:[.10,.55],a:[.3,.7],h:[.1,.5]},
 Bein:{b:[0,.30],a:[.2,.6],h:[.3,.6]},Arm:{b:[.10,.45],a:[.1,.5],h:[.2,.5]},Blut:{b:[.08,.75],a:[.1,.8],h:[.05,.7]}};

export class MenschSturz extends Masse{
 // v Geschwindigkeit (Welt), stoss {x,z} Anstoss in m/s auf Hoehe der Stelle, zone wie in Tier.treffer
 constructor(t,W,{v=null,zone='Blut',stoss=null}={}){
  super();
  const k0=t.k0,B=t.B,s=t.g.scale.x;
  Object.assign(this,{t,W,s,gr:t.A.gr*s,zeit:0,ruht:0,still:0,schlag:0,nass:0,L:[],D:[],st:[]});
  t.g.updateMatrixWorld(true);B.brust.scale.set(1,1,1);
  const vx=v?.x||0,vy=v?.y||0,vz=v?.z||0;
  // Punkt am Knochen kn, Lage x y z in der Ruhehaltung, Masse m, Radius r
  const P=(kn,x,y,z,m,r,leib=0)=>{
   const q=_a.set(x,y,z).sub(k0[kn].a).applyMatrix4(B[kn].matrixWorld);
   const p={x:q.x,y:q.y,z:q.z,ox:q.x,oy:q.y,oz:q.z,vx,vy,vz,m,w:1/m,r:r*s,q:[x*s,y*s,z*s],leib};
   this.L.push(p);return p};
  const G=(kn,e,m,r,leib=0)=>{const q=e?k0[kn].b:k0[kn].a;return P(kn,q.x,q.y,q.z,m,r,leib)};
  const ring=(kn,y,rx,rz,m,n,z=0)=>Array.from({length:n},(_,i)=>{const a=(i+.5)*2*Math.PI/n;return P(kn,rx*Math.cos(a),y,z+rz*Math.sin(a),m,.006,1)});
  const huefte=ring('becken',.95,.165,.115,1.9,6),taille=ring('lende',1.13,.140,.100,1.5,4),brust=ring('brust',1.33,.165,.120,2.6,6,.005);
  // Glieder: Gelenke aus dem Knochengeruest
  this.G=[];
  for(const S of['L','R']){
   const h=G('hA'+S,0,2,.075,1),k=G('hB'+S,0,3.6,.055),f=G('hC'+S,0,1.8,.040),z=G('hD'+S,1,.7,.022);
   const a=G('vA'+S,0,1.6,.055,1),e=G('vB'+S,0,1.5,.040),w=G('vC'+S,0,.9,.028),i=G('vD'+S,1,.35,.016);
   const x=S==='L'?1:-1;
   this.G.push({S,x,bein:1,J:[h,k,f,z],kn:['hA'+S,'hB'+S,'hC'+S],zk:'hD'+S},{S,x,bein:0,J:[a,e,w,i],kn:['vA'+S,'vB'+S,'vC'+S],zk:'vD'+S})}
  for(const g of this.G){
   g.l=[0,1,2].map(j=>{const p=g.J[j].q,q=g.J[j+1].q,l=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);this.D.push([g.J[j],g.J[j+1],l]);return l});
   const p=g.J[1].q,q=g.J[3].q;g.l13=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])}
  const nacken=G('hals1',0,1.2,.055,1),hals=G('kopf',0,1.2,.05);
  this.D.push([nacken,hals,k0.hals1.a.distanceTo(k0.kopf.a)*s]);this.hals=[nacken,hals];
  const kopf=[P('kopf',0,1.785,.03,1,.004),P('kopf',0,1.69,-.075,1,.012),P('kopf',0,1.66,.125,1,.010),P('kopf',.078,1.69,.02,.8,.004),P('kopf',-.078,1.69,.02,.8,.004)];
  this.gesicht=kopf[2];
  const wolke=(L,kn)=>{
   const g={L,kn,q:new T.Quaternion,c:new V,z:new V,W:L.map(p=>p.m),weich:[]};B[kn].getWorldQuaternion(g.q);
   let M=0;for(const p of L){g.z.x+=p.q[0]*p.m;g.z.y+=p.q[1]*p.m;g.z.z+=p.q[2]*p.m;M+=p.m}
   g.z.multiplyScalar(1/M);g.R=L.map(p=>[p.q[0]-g.z.x,p.q[1]-g.z.y,p.q[2]-g.z.z]);this.form(g,0);return g};
  const [bl,al,br,ar]=this.G;
  this.H=wolke([...huefte,...taille,bl.J[0],br.J[0]],'becken');
  this.F=wolke([...brust,...taille,al.J[0],ar.J[0],nacken],'brust');
  this.K=wolke([hals,...kopf],'kopf');
  // Richtung, in die er kippt: Anstoss, sonst Lauf, sonst nach vorn oder hinten
  const yaw=new T.Euler().setFromQuaternion(t.g.quaternion,'YXZ').y,r=Math.random()<.5?1:-1;
  let rx=(stoss?.x||0)+vx*.5,rz=(stoss?.z||0)+vz*.5;
  if(Math.hypot(rx,rz)<.15){rx=Math.sin(yaw)*r+zf(-.4,.4);rz=Math.cos(yaw)*r+zf(-.4,.4)}
  const l=Math.hypot(rx,rz);this.nach={x:rx/l,z:rz/l};
  // rueckwaerts sackt er in der Huefte ein und setzt sich, statt gestreckt umzufallen; wer noch bei sich ist, reisst die Arme mit
  this.sitz=Math.max(0,-(this.nach.x*Math.sin(yaw)+this.nach.z*Math.cos(yaw)))*zf(.75,1.15);
  // solange die Muskeln halten, gehoeren die Glieder zur Wolke des Rumpfs
  const N=NACH[zone]||NACH.Blut,spaet=Math.random()<.5?1:-1;
  const halte=(g,L,fn)=>{const i=_q.copy(g.q).invert();for(const p of L){p.an=fn;_b.set(p.x,p.y,p.z).sub(g.c).applyQuaternion(i);g.weich.push({p,r:[_b.x,_b.y,_b.z],fn})}};
  for(const g of this.G){
   const n=!g.bein?N.a:this.sitz>.4?[N.b[0]*.3,N.b[1]*.55]:N.b,z=g.bein?(g.x===spaet?this.sitz>.4?.07:.16:0)+zf(0,.05):zf(0,.10);
   g.lose=q=>ss(q,n[0]+z,n[0]+n[1]+z);halte(g.bein?this.H:this.F,g.J.slice(1),q=>1-g.lose(q))}
  // wie stark die Knie einknicken; selten kippt jemand fast gestreckt um
  this.knick=Math.random()<.15?.3:zf(.75,1.15);
  halte(this.F,[hals],q=>1-ss(q,N.h[0],N.h[0]+N.h[1]));
  for(const p of this.L)p.s0=Math.max(0,W.hoehe(p.x,p.z)+p.r-p.y);
  // Anstoss: an der getroffenen Hoehe am staerksten
  const hoch={Kopf:1.65,Hals:1.5,Bein:.45,Bauch:1.1}[zone]||1.35,h0=hoch+(1.0-hoch)*Math.min(1,this.sitz);
  if(stoss)for(const p of this.L){const k=Math.exp(-(((p.q[1]/s-h0)/.42)**2))*(1+.35*this.sitz);p.vx+=stoss.x*k;p.vz+=stoss.z*k}
  this.fang=/Kopf|Herz|Hals/.test(zone)?0:zf(.5,1.2);
  // aufgestellte Knie kippen spaeter zur Seite: beide gleich oder jedes nach aussen
  const r1=Math.random()<.5?1:-1,r2=Math.random()<.6;for(const g of this.G)g.weg=r2?r1:g.x;
  this.yaw=new T.Quaternion().setFromAxisAngle(_a.set(0,1,0),yaw);
  this.M=this.L.reduce((a,p)=>a+p.m,0);this.E=this.energie();this.zeige()}

 // Grenzen eines Glieds
 gelenke(g){
  const w=g.bein?this.H:this.F,[p,q,r,z]=g.J,[l1,l2,l3]=g.l,x=g.x;
  const ax=_a.set(1,0,0).applyQuaternion(w.q),ay=_b.set(0,1,0).applyQuaternion(w.q),az=_c.set(0,0,1).applyQuaternion(w.q);
  // Huefte und Schulter: Kegel im Rumpf
  {const dx=q.x-p.x,dy=q.y-p.y,dz=q.z-p.z,l=Math.hypot(dx,dy,dz)+1e-9;
   const u=(dx*ax.x+dy*ax.y+dz*ax.z)/l*x,v=(dx*ay.x+dy*ay.y+dz*ay.z)/l,o=(dx*az.x+dy*az.y+dz*az.z)/l;
   const u0=g.bein?kl(u,-.30,.70):Math.max(u,-.45),v0=g.bein?Math.min(v,.30):v,o0=g.bein?Math.max(o,-.36):Math.max(o,-.72);
   if(u0!==u||v0!==v||o0!==o){
    const n=l/Math.hypot(u0,v0,o0),e=u0*x;
    this.biege(w,p,q,dx,dy,dz,l,(ax.x*e+ay.x*v0+az.x*o0)*n-dx,(ax.y*e+ay.y*v0+az.y*o0)*n-dy,(ax.z*e+ay.z*v0+az.z*o0)*n-dz,.5)}}
  // Knie knickt nach vorn, Ellbogen nach hinten aussen
  {let dx=r.x-p.x,dy=r.y-p.y,dz=r.z-p.z;const l=Math.hypot(dx,dy,dz)+1e-9;dx/=l;dy/=l;dz/=l;
   const f=_d;if(g.bein)f.copy(az);else f.set(0,0,0).addScaledVector(ax,.55*x).addScaledVector(ay,-.35).addScaledVector(az,-.75);
   f.addScaledVector(_e.set(dx,dy,dz),-(f.x*dx+f.y*dy+f.z*dz));const n=f.length();
   if(n>.2){
    f.divideScalar(n);
    const ex=q.x-p.x,ey=q.y-p.y,ez=q.z-p.z,o=ex*f.x+ey*f.y+ez*f.z,mi=(.012+(g.bein?.17*this.knick*g.lose(this.zeit)*(1-ss(this.zeit,.6,.9)):0))*this.gr;
    const nx=dy*f.z-dz*f.y,ny=dz*f.x-dx*f.z,nz=dx*f.y-dy*f.x,qu=ex*nx+ey*ny+ez*nz;
    const k=o<mi?(mi-o)*(g.bein?.7:.35):0,s=-qu*(g.bein?.10:.03);
    if(k||s){
     const fr=kl((ex*dx+ey*dy+ez*dz)/l,.1,.9),la=1/(q.w+(1-fr)*(1-fr)*p.w+fr*fr*r.w);
     const kx=(f.x*k+nx*s)*la,ky=(f.y*k+ny*s)*la,kz=(f.z*k+nz*s)*la;
     q.x+=kx*q.w;q.y+=ky*q.w;q.z+=kz*q.w;
     p.x-=kx*(1-fr)*p.w;p.y-=ky*(1-fr)*p.w;p.z-=kz*(1-fr)*p.w;
     r.x-=kx*fr*r.w;r.y-=ky*fr*r.w;r.z-=kz*fr*r.w}}
   const mn=(l1+l2)*(g.bein?.44:.36);if(l<mn)this.stab(p,r,mn,.6)}
  // Fuss und Hand
  const d=Math.hypot(z.x-q.x,z.y-q.y,z.z-q.z),lo=g.l13*(g.bein?.93:.88),ho=g.bein?g.l13*1.10:l2+l3;
  if(d<lo)this.stab(q,z,lo,.6);else if(d>ho)this.stab(q,z,ho,.6)}
 // Arme nicht durch den Rumpf, Beine nicht durcheinander
 abstand(){
  const a=this.H.c,b=this.F.c,dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l2=dx*dx+dy*dy+dz*dz+1e-9;
  const weg=(p,R)=>{
   const t=kl(((p.x-a.x)*dx+(p.y-a.y)*dy+(p.z-a.z)*dz)/l2,-.35,1.5),x=p.x-a.x-dx*t,y=p.y-a.y-dy*t,z=p.z-a.z-dz*t,d=Math.hypot(x,y,z);
   if(d<R&&d>1e-5){const k=(R-d)/d*.5;p.x+=x*k;p.y+=y*k;p.z+=z*k}};
  const[bl,al,br,ar]=this.G,R=this.gr;
  for(const g of[al,ar]){weg(g.J[1],.185*R);weg(g.J[2],.175*R);weg(g.J[3],.165*R)}
  for(const[p,q,e]of[[bl.J[1],br.J[1],.13],[bl.J[2],br.J[2],.10],[bl.J[3],br.J[3],.09],[bl.J[2],br.J[1],.11],[bl.J[1],br.J[2],.11]]){
   if(Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)<e*R)this.stab(p,q,e*R,.5)}}

 schritt(dt){
  if(this.ruht||!(dt>0))return;
  this.rest=(this.rest||0)+dt;let n=Math.floor(this.rest*120+1e-6),h=1/120;if(n>8){n=8;h=this.rest/8}this.rest=Math.max(0,this.rest-n*h);
  if(!n){this.schlag=0;this.blende(this.rest*120);return}
  const W=this.W,c=this.F.c;this.st=[];
  W.stamm(c.x,c.z,2.2,(x,z,r)=>this.st.push([x,z,r]));W.felsNah(c.x,c.z,4,q=>{if(q.r>.55)this.st.push([q.x,q.z,q.r*.72])});
  let schlag=0,vm=0;
  for(let i=0;i<n;i++){
   if(i===n-1)this.merke();
   this.zeit+=h;const t=this.zeit,up=_a.set(0,1,0).applyQuaternion(this.F.q).y;
   let kont=0;for(const p of this.L)if(p.auf){kont=1;break}
   // aus dem Gleichgewicht: der Oberkoerper kippt weiter, solange er noch aufrecht ist
   const kipp=kont&&up>.25&&t<4?ss(t,.05,.45)*(2.2+Math.max(0,t-.8)*3)*up*(1-.75*Math.min(1,this.sitz)*(1-ss(t,.5,.8))):0;let nass=0;
   for(const p of this.L){
    let ay=-9.81,ax=0,az=0;
    if(kipp&&p.q[1]>1.0*this.s){const k=kipp*(p.q[1]/this.s-1)*2.2;ax=this.nach.x*k;az=this.nach.z*k}
    if(p.y<.02&&W.hoehe(p.x,p.z)<-.05){
     const f=kl((.02-p.y)/.22,0,1),e=1-Math.exp(-h*(2.2+2*f)),z=p.z,sx=(fluss(z+4)-fluss(z-4))/8,sl=Math.hypot(sx,1),fl=Math.hypot(p.x+215,p.z-470)<190||this.W?.weit&&Math.abs(p.x-fluss(z))>26?0:.5;
     ay+=9.81*(p.leib?1.35:1.0)*f;p.vx+=(sx/sl*fl-p.vx)*e;p.vz+=(1/sl*fl-p.vz)*e;p.vy-=p.vy*e;nass++}
    p.vx+=ax*h;p.vy+=ay*h;p.vz+=az*h;
    const v=Math.hypot(p.vx,p.vy,p.vz);if(v>18){const k=18/v;p.vx*=k;p.vy*=k;p.vz*=k}
    p.ox=p.x;p.oy=p.y;p.oz=p.z;p.va=p.vy;p.x+=p.vx*h;p.y+=p.vy*h;p.z+=p.vz*h;p.war=p.auf;p.auf=0}
   this.nass=nass/this.L.length;
   // Becken sackt nach
   if(kont&&up>.2&&this.sitz>.1&&t<.75){const v=_b.set(0,0,1).applyQuaternion(this.H.q);{const k=this.sitz*ss(t,.04,.25)*h;for(const p of this.H.L)if(p.q[1]<1.05*this.s){p.vx-=v.x*15*k;p.vz-=v.z*15*k;p.vy-=9*k}for(const p of this.F.L)if(p.q[1]>1.2*this.s){p.vx+=v.x*9*k;p.vz+=v.z*9*k}this.E+=this.M*2.4*k}}
   if(t>.75&&t<3.5){const v=_b.set(1,0,0).applyQuaternion(this.H.q);for(const g of this.G)if(g.bein){const p=g.J[1],k=ss(p.y-this.H.c.y,.02,.16)*5.5*ss(t,.75,1.2)*g.weg*h;p.vx+=v.x*k;p.vz+=v.z*k;g.J[2].vx+=v.x*k*.4;g.J[2].vz+=v.z*k*.4}}
   if(this.fang&&up>.1&&t<.9){const k=this.fang*ss(t,.05,.3)*h,s=this.sitz>.4?-1:1;for(const g of this.G)if(!g.bein)for(const i of[1,2]){const p=g.J[i];p.vx+=(this.nach.x*9)*k*i;p.vz+=(this.nach.z*9)*k*i;p.vy+=(s>0?5:9)*k*i}}
   for(let q=0;q<6;q++){
    for(const[p,r,l]of this.D)this.stab(p,r,l);
    for(const g of this.G)this.gelenke(g);
    this.abstand();
    const[n0,n1]=this.hals;
    this.kegel(n0,n1,_a.set(0,1,.05).normalize().applyQuaternion(this.F.q),.82,.5,this.F);
    this.kegel(n1,this.gesicht,_c.set(0,.42,.90).applyQuaternion(this.F.q),.60,.4,this.F);
    this.form(this.K,1);this.form(this.H,1);this.form(this.F,1);this.boden(h);this.zaun()}
   const da=Math.exp(-h*(t>3?3:t>1.4?1.4:.4));vm=0;
   for(const p of this.L){
    p.vx=(p.x-p.ox)/h*da;p.vy=(p.y-p.oy)/h*da;p.vz=(p.z-p.oz)/h*da;
    if(p.leib&&p.auf&&!p.war)schlag=Math.max(schlag,-p.va);vm=Math.max(vm,p.vx*p.vx+p.vy*p.vy+p.vz*p.vz)}
   // Energie nimmt nur ab, der Schwerpunkt schnellt nie hoch
   if(nass)this.E=this.energie();
   else{
    let my=0;for(const p of this.L)my+=p.vy*p.m;my/=this.M;if(my>.8)for(const p of this.L)p.vy-=my-.8;
    let pe=0,ke=0;for(const p of this.L){pe+=p.m*9.81*p.y;ke+=p.m*.5*(p.vx*p.vx+p.vy*p.vy+p.vz*p.vz)}
    this.E+=this.M*kipp*.5*h;
    if(pe>this.E)this.E=pe;
    if(pe+ke>this.E){const f=Math.sqrt(Math.max(0,this.E-pe)/(ke+1e-9));for(const p of this.L){p.vx*=f;p.vy*=f;p.vz*=f}}else this.E=pe+ke}}
  if(!isFinite(this.F.c.x+this.H.c.y)){this.ruht=1;return}
  this.schlag=schlag;this.still=vm<.02?this.still+n*h:0;
  if(this.still>.6&&this.zeit>1.6||this.zeit>(this.nass>.1?60:9))this.ruht=1;
  this.blende(this.ruht?1:this.rest*120)}

 // Lage auf die Knochen uebertragen
 zeige(){
  const t=this.t,B=t.B,k0=t.k0,s=this.s,{H,F,K}=this,g=t.g,cx=(H.c.x+F.c.x)/2,cz=(H.c.z+F.c.z)/2;
  g.position.set(cx,Math.max(this.W.hoehe(cx,cz),Math.min(0,(H.c.y+F.c.y)/2)),cz);g.quaternion.copy(this.yaw);g.updateMatrix();
  const lage=(w,q,o)=>o.copy(q).multiplyScalar(s).sub(w.z).applyQuaternion(w.q).add(w.c);
  const gi=_m.copy(g.matrix).invert(),be=B.becken;
  lage(H,k0.becken.a,be.position).applyMatrix4(gi);be.quaternion.copy(_r.copy(this.yaw).invert()).multiply(H.q);
  const qm=_q0.copy(H.q).slerp(F.q,.5);
  B.lende.quaternion.copy(H.q).invert().multiply(qm);B.brust.quaternion.copy(qm).invert().multiply(F.q);
  g.updateMatrixWorld(true);
  B.brust.position.copy(lage(F,k0.brust.a,_a).applyMatrix4(_m.copy(B.lende.matrixWorld).invert()));B.brust.updateMatrixWorld(true);
  // Knochen kn von seinem Gelenk zum Punkt z richten, Drehung um die eigene Achse vom Elternknochen e uebernehmen
  const glied=(kn,z,e,achse=null,folge=null)=>{
   const b=B[kn],o=_a.copy(b.position).applyMatrix4(b.parent.matrixWorld),d=_b.set(z.x,z.y,z.z).sub(o).normalize();
   const r=k0[kn]._r??=new V().subVectors(k0[kn].b,k0[kn].a).normalize();
   const w=new T.Quaternion().setFromUnitVectors(_c.copy(r).applyQuaternion(e),d).multiply(e);
   if(achse){ // Knie- und Ellbogenachse: Drehung so, dass das naechste Glied in seiner Beugerichtung knickt
    const n=_d.set(folge.x-z.x,folge.y-z.y,folge.z-z.z).normalize().cross(d).negate(),l=n.length(),k=ss(l,.12,.5);
    if(k>0){
     n.divideScalar(l);const x=_c.set(achse,0,0).applyQuaternion(w);x.addScaledVector(d,-x.dot(d)).normalize();
     const phi=Math.atan2(_e.crossVectors(x,n).dot(d),x.dot(n));
     w.premultiply(_p.setFromAxisAngle(d,kl(phi,-1.3,1.3)*k))}}
   b.quaternion.copy(_p.copy(e).invert()).multiply(w);b.updateMatrix();b.matrixWorld.multiplyMatrices(b.parent.matrixWorld,b.matrix);return w};
  for(const q of this.G){
   const J=q.J;let e=q.bein?H.q:F.q;
   e=glied(q.kn[0],J[1],e,q.bein?1:-1,J[2]);e=glied(q.kn[1],J[2],e);e=glied(q.kn[2],J[3],e);B[q.zk].quaternion.identity()}
  const h1=new T.Quaternion().copy(F.q).slerp(K.q,.33),h2=new T.Quaternion().copy(F.q).slerp(K.q,.67);
  B.hals1.quaternion.copy(F.q).invert().multiply(h1);B.hals2.quaternion.copy(h1).invert().multiply(h2);B.kopf.quaternion.copy(h2).invert().multiply(K.q);
  B.kiefer.rotation.set(.10*ss(this.zeit,.1,1),0,0);
  g.updateMatrixWorld(true)}
}
