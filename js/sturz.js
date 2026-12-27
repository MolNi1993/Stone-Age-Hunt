// Sturz: Koerperphysik eines fallenden Tieres.
// Rumpf (hinten/vorn) und Kopf sind starre Punktwolken (Formabgleich), Beine, Hals, Schwanz und Ruessel Gelenkketten.
// Die Muskelspannung haelt zuerst die letzte Haltung und laesst je nach Treffer verschieden schnell nach.
import {drinnen} from './modus.js';
import {T} from './kern.js';import {fluss} from './welt.js';import {RAND} from './plaetze.js';import {WERTE,LEIB,HALS} from './arten.js';
const V=T.Vector3,kl=T.MathUtils.clamp,ss=T.MathUtils.smoothstep,zf=(a,b)=>a+Math.random()*(b-a);
const _a=new V,_b=new V,_c=new V,_d=new V,_e=new V,_q=new T.Quaternion,_p=new T.Quaternion,_r=new T.Quaternion,_m=new T.Matrix4,EINS=new V(1,1,1);
// Beginn und Dauer des Nachgebens (s): vorn, hinten, Hals; tritt: Nachzucken der Beine
const ART={Kopf:{v:[0,.10],h:[.05,.14],n:[0,.10],tritt:.55},Hals:{v:[0,.20],h:[.20,.35],n:[0,.25],tritt:1},Herz:{v:[0,.24],h:[.12,.32],n:[.10,.45],tritt:.7},Brust:{v:[0,.34],h:[.22,.45],n:[.15,.6],tritt:.5},'Rücken':{v:[.55,.5],h:[0,.16],n:[.5,.7],tritt:.35},Blut:{v:[0,.75],h:[.45,.8],n:[.2,1.1],tritt:.15},
 /* der Boden bricht weg: kein Bein traegt mehr */Grube:{v:[0,.10],h:[0,.13],n:[.04,.30],tritt:.5,alle:1}};
// Gemeinsame Rechnung fuer Tier und Mensch: Punktwolken, Staebe, Kegel, Boden
// grube: Fallgrube (fallenform.js), in der der Koerper liegt; ihr halte(p) haelt einen Punkt zwischen den Waenden und nennt den Boden darunter
export class Masse{
 energie(){let e=0;for(const p of this.L)e+=p.m*(.5*(p.vx*p.vx+p.vy*p.vy+p.vz*p.vz)+9.81*p.y);return e}
 // starre Lage einer Punktwolke bestimmen (Mueller u. a., Rotation aus der Momentenmatrix) und Punkte angleichen
 form(g,k){const{L,R,W}=g;let M=0,cx=0,cy=0,cz=0;const S=g.weich;for(let i=0;i<L.length;i++){const p=L[i],w=W[i];M+=w;cx+=p.x*w;cy+=p.y*w;cz+=p.z*w}let rx=0,ry=0,rz=0;for(const s of S){const w=s.g=s.p.m*s.fn(this.zeit);if(w<=0)continue;M+=w;cx+=s.p.x*w;cy+=s.p.y*w;cz+=s.p.z*w;rx+=s.r[0]*w;ry+=s.r[1]*w;rz+=s.r[2]*w}cx/=M;cy/=M;cz/=M;rx/=M;ry/=M;rz/=M;
  let a=0,b=0,c=0,d=0,e=0,f=0,h=0,l=0,o=0;const zu=(p,r,w)=>{const x=(p.x-cx)*w,y=(p.y-cy)*w,z=(p.z-cz)*w,u=r[0]-rx,v=r[1]-ry,q=r[2]-rz;a+=x*u;b+=y*u;c+=z*u;d+=x*v;e+=y*v;f+=z*v;h+=x*q;l+=y*q;o+=z*q};for(let i=0;i<L.length;i++)zu(L[i],R[i],W[i]);for(const s of S)if(s.g>0)zu(s.p,s.r,s.g);
  const q=g.q;for(let i=0;i<4;i++){const x=q.x,y=q.y,z=q.z,w=q.w;const m0=1-2*(y*y+z*z),m1=2*(x*y+z*w),m2=2*(x*z-y*w),n0=2*(x*y-z*w),n1=1-2*(x*x+z*z),n2=2*(y*z+x*w),p0=2*(x*z+y*w),p1=2*(y*z-x*w),p2=1-2*(x*x+y*y);const N=1/(Math.abs(m0*a+m1*b+m2*c+n0*d+n1*e+n2*f+p0*h+p1*l+p2*o)+1e-9);const ox=(m1*c-m2*b+n1*f-n2*e+p1*o-p2*l)*N,oy=(m2*a-m0*c+n2*d-n0*f+p2*h-p0*o)*N,oz=(m0*b-m1*a+n0*e-n1*d+p0*l-p1*h)*N;const r=Math.hypot(ox,oy,oz);if(r<1e-7)break;_p.setFromAxisAngle(_e.set(ox/r,oy/r,oz/r),r);q.premultiply(_p).normalize()}
  // g.c: Weltlage des Ruheschwerpunkts der Wolke
  g.c.set(-rx,-ry,-rz).applyQuaternion(q);g.c.x+=cx;g.c.y+=cy;g.c.z+=cz;if(!k)return;const x=q.x,y=q.y,z=q.z,w=q.w,m0=1-2*(y*y+z*z),m1=2*(x*y+z*w),m2=2*(x*z-y*w),n0=2*(x*y-z*w),n1=1-2*(x*x+z*z),n2=2*(y*z+x*w),p0=2*(x*z+y*w),p1=2*(y*z-x*w),p2=1-2*(x*x+y*y);
  const an=(p,r,k)=>{p.x+=(g.c.x+m0*r[0]+n0*r[1]+p0*r[2]-p.x)*k;p.y+=(g.c.y+m1*r[0]+n1*r[1]+p1*r[2]-p.y)*k;p.z+=(g.c.z+m2*r[0]+n2*r[1]+p2*r[2]-p.z)*k};for(let i=0;i<L.length;i++)an(L[i],R[i],k);for(const s of S)if(s.g>0)an(s.p,s.r,s.g*s.p.w*k)}
 stab(p,q,l,k=1){const x=q.x-p.x,y=q.y-p.y,z=q.z-p.z,d=Math.hypot(x,y,z)+1e-9,f=(d-l)/d*k/(p.w+q.w);p.x+=x*f*p.w;p.y+=y*f*p.w;p.z+=z*f*p.w;q.x-=x*f*q.w;q.y-=y*f*q.w;q.z-=z*f*q.w}
 // Kette p-q-r hoechstens bis cos knicken lassen (impuls- und drehimpulstreu)
 streck(p,q,r,cos,k=.6){let ax=q.x-p.x,ay=q.y-p.y,az=q.z-p.z,bx=r.x-q.x,by=r.y-q.y,bz=r.z-q.z;const la=Math.hypot(ax,ay,az)+1e-9,lb=Math.hypot(bx,by,bz)+1e-9,c=(ax*bx+ay*by+az*bz)/la/lb;if(c>=cos)return;const f=la/(la+lb),ox=q.x-(p.x+(r.x-p.x)*f),oy=q.y-(p.y+(r.y-p.y)*f),oz=q.z-(p.z+(r.z-p.z)*f);const s=-k*Math.min(1,(cos-c)*1.2)/(q.w+(1-f)*(1-f)*p.w+f*f*r.w);q.x+=ox*s*q.w;q.y+=oy*s*q.w;q.z+=oz*s*q.w;let e=-(1-f)*p.w*s;p.x+=ox*e;p.y+=oy*e;p.z+=oz*e;e=-f*r.w*s;r.x+=ox*e;r.y+=oy*e;r.z+=oz*e}
 // Glied p->q (Vektor xyz, Laenge l) um (dx,dy,dz) schwenken; Kraft und Moment gehen an die Wolke g zurueck
 biege(g,p,q,x,y,z,l,dx,dy,dz,k){const mr=1/(p.w+q.w);dx*=k;dy*=k;dz*=k;q.x+=dx*q.w*mr;q.y+=dy*q.w*mr;q.z+=dz*q.w*mr;p.x-=dx*p.w*mr;p.y-=dy*p.w*mr;p.z-=dz*p.w*mr;if(!g)return;/* Drehimpuls: reduzierte Masse * l x d */const f=-mr/(g.I??=traegheit(g)),wx=(y*dz-z*dy)*f,wy=(z*dx-x*dz)*f,wz=(x*dy-y*dx)*f;let mx=0,my=0,mz=0,M=0;for(const e of g.L){mx+=e.x*e.m;my+=e.y*e.m;mz+=e.z*e.m;M+=e.m}mx/=M;my/=M;mz/=M;for(const e of g.L){const a=e.x-mx,b=e.y-my,c=e.z-mz;e.x+=wy*c-wz*b;e.y+=wz*a-wx*c;e.z+=wx*b-wy*a}}
 // Richtung p->q hoechstens Winkel um Achse r (Welt) abweichen lassen
 kegel(p,q,r,cos,k=.6,g=null){const x=q.x-p.x,y=q.y-p.y,z=q.z-p.z,l=Math.hypot(x,y,z)+1e-9;const c=(x*r.x+y*r.y+z*r.z)/l;if(c>=cos)return;let ux=x/l-r.x*c,uy=y/l-r.y*c,uz=z/l-r.z*c;const n=Math.hypot(ux,uy,uz)+1e-9,s=Math.sqrt(1-cos*cos);const dx=(r.x*cos+ux/n*s)*l-x,dy=(r.y*cos+uy/n*s)*l-y,dz=(r.z*cos+uz/n*s)*l-z;this.biege(g,p,q,x,y,z,l,dx,dy,dz,k)}
 boden(h){const W=this.W,mu=this.glatt?.45:.80;const se=Math.exp(-this.zeit*3.5);const G=this.grube;for(const p of this.L){const H=(G?G.halte(p):W.hoehe(p.x,p.z))+p.r-p.s0*se;for(const[x,z,r]of this.st){const dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz),R=r+p.r;if(d<R&&d>1e-4){p.x=x+dx/d*R;p.z=z+dz/d*R}}if(p.y<H){const e=H-p.y;p.y=H;p.auf=1;const tx=p.x-p.ox,tz=p.z-p.oz,t=Math.hypot(tx,tz);if(t>1e-9){const f=Math.min(1,(e*mu*1.2*(p.an?1-.94*p.an(this.zeit):1)+1.2e-5)/t);p.x-=tx*f;p.z-=tz*f}}}}
 // Rand der Welt: weder Schwung noch Hang noch Fluss tragen einen Rumpf dorthin, wo der Spieler nicht hinkommt.
 // Was beim Tod schon darueber steht, gleitet im Fallen herein, statt zu springen
 zaun(){if(this.W.weit)return;const R=RAND-1;for(const p of this.L){if(!p.leib||drinnen(p))continue;const u=p.u??=Math.max(0,Math.abs(p.x)-R,Math.abs(p.z)-R),g=R+(u?u*(1-ss(this.zeit,.2,2.4)):0);if(p.x>g)p.x=g;else if(p.x<-g)p.x=-g;if(p.z>g)p.z=g;else if(p.z<-g)p.z=-g}}
 // vorige Lage merken und Anzeige zwischen voriger und jetziger Lage (a=0..1)
 merke(){for(const p of this.L){p.ax=p.x;p.ay=p.y;p.az=p.z}for(const g of[this.H,this.F,this.K]){(g.qa??=new T.Quaternion).copy(g.q);(g.ca??=new V).copy(g.c)}}
 blende(a){const G=[this.H,this.F,this.K];if(a>=1||!G[0].qa){this.zeige();return}for(const p of this.L){p.bx=p.x;p.by=p.y;p.bz=p.z;p.x=p.ax+(p.x-p.ax)*a;p.y=p.ay+(p.y-p.ay)*a;p.z=p.az+(p.z-p.az)*a}for(const g of G){(g.qb??=new T.Quaternion).copy(g.q);(g.cb??=new V).copy(g.c);g.q.copy(g.qa).slerp(g.qb,a);g.c.copy(g.ca).lerp(g.cb,a)}this.zeige();for(const p of this.L){p.x=p.bx;p.y=p.by;p.z=p.bz}for(const g of G){g.q.copy(g.qb);g.c.copy(g.cb)}}
 // Treffer auf den liegenden oder fallenden Koerper
 stosse(p,d,k){this.ruht=0;this.still=0;this.zeit=Math.max(this.zeit,Math.min(this.zeit,8));for(const q of this.L){const l=Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z);const f=k*Math.exp(-l/(this.gr*.25));q.vx+=d.x*f;q.vy+=d.y*f;q.vz+=d.z*f}}
 get mitte(){return this.F.c}
}
export class Sturz extends Masse{
 constructor(t,W,{v,zone='Brust',seite=1,stoss=null}={}){super();this.t=t;this.W=W;this.s=t.g.scale.x;const A=t.A,gr=A.gr,k0=t.k0,B=t.B;this.gr=gr*this.s;this.art=t.art;this.zeit=0;this.ruht=0;this.still=0;this.seite=seite;this.L=[];this.D=[];this.G=[];this.tau=ART[zone]||ART.Blut;const w_=WERTE[t.art].sturz;this.lang=w_.lang;this.schlag=0;this.nass=0;
  t.g.updateMatrixWorld(true);B.brust.scale.set(1,1,1);const vx=v?.x||0,vy=v?.y||0,vz=v?.z||0;
  const P=(kn,x,y,z,m,r,o)=>{const q=_a.set(x,y,z).sub(k0[kn].a).applyMatrix4(B[kn].matrixWorld);const p={x:q.x,y:q.y,z:q.z,ox:q.x,oy:q.y,oz:q.z,vx,vy,vz,m,w:1/m,r:r*this.gr,q:[x*this.s,y*this.s,z*this.s],...o};this.L.push(p);return p};
  const ring=(kn,[,y,z,rx,ry],m)=>Array.from({length:8},(_,i)=>{const a=i*Math.PI/4;return P(kn,rx*gr*Math.cos(a),(y+ry*Math.sin(a))*gr,z*gr,m,.004,{leib:1})});
  const E=t.leib||LEIB[this.art],find=k=>E.find(e=>e[0]===k);const rh=ring('becken',find('becken'),.9),rm=ring('lende',find('lende'),1.0),rv=ring('brust',find('brust'),1.3);const buckel=E.filter(e=>e[0]==='brust')[1];const wi=buckel?[P('brust',0,(buckel[1]+buckel[4])*gr,buckel[2]*gr,.4,.004,{leib:1})]:[];
  // Beine: Huefte/Schulter gehoert zum Rumpf, der Rest haengt daran
  this.beine=t.b.map((b,i)=>{const h=b.w==='h',kn=b.up,J=b.J.map((q,j)=>j?P(b.n[j-1],b.J[j].x,b.J[j].y,b.J[j].z,[0,.45,.22,.12,.07][j]*w_.beinM,[0,.040,.028,.020,.012][j]*w_.beinR):P(kn,q.x,q.y,q.z,.8,.05));for(let j=1;j<5;j++)this.D.push([J[j-1],J[j],b.J[j].distanceTo(b.J[j-1])*this.s]);return{b,h,J,L:b.s==='L',sx:Math.sign(b.J[0].x)||1,ph:Math.random()*6.28,
    // Beugerichtung der mittleren Gelenke im Koerper
    bz:[1,2].map(j=>{const p=b.J[j-1],q=b.J[j],r=b.J[j+1];const f=(q.y-p.y)/((r.y-p.y)||-1);const o=q.z-(p.z+(r.z-p.z)*f);return Math.abs(o)<.008*gr?(j===1?(h?1:-1):(h?-1:1)):Math.sign(o)})}});
  const hin=this.beine.filter(b=>b.h).map(b=>b.J[0]),vor=this.beine.filter(b=>!b.h).map(b=>b.J[0]);
  const hr=t.halsr||HALS[this.art];const n0=P('hals1',k0.hals1.a.x,k0.hals1.a.y,k0.hals1.a.z,1,.02),n1=P('hals2',k0.hals2.a.x,k0.hals2.a.y,k0.hals2.a.z,.6,hr[0]*.72),n2=P('kopf',k0.kopf.a.x,k0.kopf.a.y,k0.kopf.a.z,.5,hr[1]*.72);this.D.push([n0,n1,k0.hals1.a.distanceTo(k0.hals2.a)*this.s],[n1,n2,k0.hals2.a.distanceTo(k0.kopf.a)*this.s]);this.hals=[n0,n1,n2];
  const ka=A.K.find(k=>k[0]==='kopf')[2],kd=k0.kopf.a;/* beim jungen Wolf sitzt der Kopf woanders. Die Klammern halten alle anderen bitgleich */const ks=kopfPunkte(A).map(([x,y,z])=>P('kopf',x+(kd.x-ka[0]),y+(kd.y-ka[1]),z+(kd.z-ka[2]),w_.kopf,.004));const mu=P('kopf',k0.kopf.b.x,k0.kopf.b.y,k0.kopf.b.z,.35,hr[2]*.45);this.kopfP=[n2,mu,...ks];
  const s0=P('becken',k0.schw1.a.x,k0.schw1.a.y,k0.schw1.a.z,.4,.004),s1=P('schw1',k0.schw2.a.x,k0.schw2.a.y,k0.schw2.a.z,.06,.01),s2=P('schw2',k0.schw2.b.x,k0.schw2.b.y,k0.schw2.b.z,.05,.01);this.schw=[s0,s1,s2];this.D.push([s0,s1,k0.schw1.a.distanceTo(k0.schw2.a)*this.s],[s1,s2,k0.schw2.a.distanceTo(k0.schw2.b)*this.s]);
  if(k0.r1){const R=[1,2,3,4,5].map(i=>k0['r'+i]);const K=[P('kopf',R[0].a.x,R[0].a.y,R[0].a.z,.3,.05),...R.map((r,i)=>P('r'+(i+1),r.b.x,r.b.y,r.b.z,.10,.028-.003*i))];this.kopfP.push(K[0]);this.rues=K;for(let i=1;i<6;i++)this.D.push([K[i-1],K[i],R[i-1].a.distanceTo(R[i-1].b)*this.s])}
  const wolke=(L,kn)=>{const g={L,kn,q:new T.Quaternion,c:new V,z:new V,W:L.map(p=>p.m),weich:[]};B[kn].getWorldQuaternion(g.q);let M=0;for(const p of L){g.z.x+=p.q[0]*p.m;g.z.y+=p.q[1]*p.m;g.z.z+=p.q[2]*p.m;M+=p.m}g.z.multiplyScalar(1/M);g.R=L.map(p=>[p.q[0]-g.z.x,p.q[1]-g.z.y,p.q[2]-g.z.z]);this.form(g,0);return g};
  this.H=wolke([...rh,...rm,...hin,s0],'becken');this.F=wolke([...rv,...rm,...vor,n0,...wi],'brust');this.K=wolke(this.kopfP,'kopf');
  // Haltung der Glieder im Rumpf merken: so lange die Muskeln halten, gehoeren sie zur Wolke
  const halte=(g,L,fn)=>{const i=_q.copy(g.q).invert();for(const p of L){_b.set(p.x,p.y,p.z).sub(g.c).applyQuaternion(i);g.weich.push({p,r:[_b.x,_b.y,_b.z],fn})}};
  const f=this.lang,T0=this.tau,un=[zf(0,.07),zf(0,.07)];for(const b of this.beine){const e=b.h?T0.h:T0.v;/* die Seite, auf die es faellt, gibt zuerst nach */const frueh=(T0.alle||b.sx===Math.sign(seite)?0:.24)*f+un[b.h?0:1];b.an=t=>1-ss(t,(e[0]*f+frueh),(e[0]+e[1])*f+frueh);halte(b.h?this.H:this.F,b.J.slice(1),b.an)}
  const na=t=>1-ss(t,T0.n[0]*f,(T0.n[0]+T0.n[1])*f);this.hAn=na;halte(this.F,[n1,n2,mu],na);
  // was anfangs im Boden steckt, darf langsam heraus statt den Koerper hochzuschleudern
  for(const p of this.L){p.s0=Math.max(0,W.hoehe(p.x,p.z)+p.r-p.y);p.an=null}for(const b of this.beine)for(const p of b.J.slice(1))p.an=b.an;
  if(stoss)for(const p of this.L)if(p.leib){const k=kl((p.q[1]/this.s-.45*gr)/(.4*gr),0,1.3);p.vx+=stoss.x*k;p.vz+=stoss.z*k}
  this.yaw=new T.Quaternion().setFromAxisAngle(_a.set(0,1,0),new T.Euler().setFromQuaternion(t.g.quaternion,'YXZ').y);this.M=this.L.reduce((a,p)=>a+p.m,0);{let b=0;for(const p of this.L)if(p.leib)b=Math.max(b,Math.abs(p.q[0])+p.r);this.kf=kl(b/this.gr/.165,1,1.7);this.kf*=w_.kipp}this.E=this.energie();this.zeige()}
 // Gelenkgrenzen eines Beins: Kegel an der Huefte, Scharniere mit fester Beugerichtung, nicht ganz einfaltbar
 gelenke(b){const g=b.h?this.H:this.F,J=b.J,D=b.b.l,s=this.s;const ax=_a.set(1,0,0).applyQuaternion(g.q),az=_c.set(0,0,1).applyQuaternion(g.q),ay=_d.set(0,1,0).applyQuaternion(g.q);
  {const p=J[0],q=J[2];const x=q.x-p.x,y=q.y-p.y,z=q.z-p.z,l=Math.hypot(x,y,z)+1e-9;let u=(x*ax.x+y*ax.y+z*ax.z)/l,v=(x*ay.x+y*ay.y+z*ay.z)/l,w=(x*az.x+y*az.y+z*az.z)/l;const u0=kl(u*b.sx,-.34,.46)*b.sx,v0=Math.min(v,-.20),w0=kl(w,-.88,.90);if(u0!==u||v0!==v||w0!==w){const n=l/Math.hypot(u0,v0,w0);const dx=(ax.x*u0+ay.x*v0+az.x*w0)*n-x,dy=(ax.y*u0+ay.y*v0+az.y*w0)*n-y,dz=(ax.z*u0+ay.z*v0+az.z*w0)*n-z;this.biege(g,p,q,x,y,z,l,dx,dy,dz,.6)}}
  for(const j of[1,2]){const p=J[j-1],q=J[j],r=J[j+1];let x=r.x-p.x,y=r.y-p.y,z=r.z-p.z;const l=Math.hypot(x,y,z)+1e-9;x/=l;y/=l;z/=l;const dz=az.x*x+az.y*y+az.z*z;let ux=az.x-x*dz,uy=az.y-y*dz,uz=az.z-z*dz;const ul=Math.hypot(ux,uy,uz);if(ul<.15)continue;ux/=ul;uy/=ul;uz/=ul;const nx=y*uz-z*uy,ny=z*ux-x*uz,nz=x*uy-y*ux;const ex=q.x-p.x,ey=q.y-p.y,ez=q.z-p.z;const o=(ex*ux+ey*uy+ez*uz)*b.bz[j-1],qu=ex*nx+ey*ny+ez*nz;const mi=.012*this.gr;const k=o<mi?(mi-o)*b.bz[j-1]*.7:0,fr=kl((ex*x+ey*y+ez*z)/l,.08,.92),la=1/(q.w+(1-fr)*(1-fr)*p.w+fr*fr*r.w),kx=(ux*k-nx*qu*.4)*la,ky=(uy*k-ny*qu*.4)*la,kz=(uz*k-nz*qu*.4)*la;q.x+=kx*q.w;q.y+=ky*q.w;q.z+=kz*q.w;let f=-(1-fr)*p.w;p.x+=kx*f;p.y+=ky*f;p.z+=kz*f;f=-fr*r.w;r.x+=kx*f;r.y+=ky*f;r.z+=kz*f;const mn=(D[j-1]+(D[j]??D[j-1]))*s*.50;if(l<mn)this.stab(p,r,mn,.7)}
  {const d=Math.hypot(J[4].x-J[2].x,J[4].y-J[2].y,J[4].z-J[2].z),mn=D[2]*s*.95;if(d<mn)this.stab(J[2],J[4],mn,.6)}}
 // Feste Schritte von 1/120 s, damit der Sturz bei jeder Bildrate gleich ausfaellt; dazwischen wird die Anzeige ueberblendet
 schritt(dt){if(this.ruht||!(dt>0))return;this.rest=(this.rest||0)+dt;let n=Math.floor(this.rest*120+1e-6),h=1/120;if(n>8){n=8;h=this.rest/8}this.rest=Math.max(0,this.rest-n*h);if(!n){this.schlag=0;this.blende(this.rest*120);return}const W=this.W,c=this.F.c;this.st=[];W.stamm(c.x,c.z,this.gr*1.3+1,(x,z,r)=>this.st.push([x,z,r]));let schlag=0,vm=0;
  for(let i=0;i<n;i++){if(i===n-1)this.merke();this.zeit+=h;const t=this.zeit,g=9.81;const up=_a.set(0,1,0).applyQuaternion(this.F.q).y,re=_b.set(1,0,0).applyQuaternion(this.F.q);const kipp=t>.12&&t<7&&up>.30&&this.kont?this.seite*(.35+.65*up)*Math.min(15,(2.8+Math.max(0,t-.9*this.lang)*4.2)*this.kf):0,ym=this.F.z.y,rl=.24*this.gr;let nass=0;this.kont=0;for(const p of this.L)if(p.auf){this.kont=1;break}
   for(const p of this.L){let ay=-g,ax=0,az=0;if(kipp&&p.leib){const k=kl((p.q[1]-ym)/rl,-1,1)*kipp;ax+=re.x*k;az+=re.z*k;ay+=re.y*k}
    if(p.y<.02){const b=W.hoehe(p.x,p.z);if(b<-.05){const f=kl((.02-p.y)/(.20*this.gr),0,1);ay+=g*(p.leib?1.55:1.02)*f;const e=1-Math.exp(-h*(2.2+2*f));const z=p.z,sx=(fluss(z+4)-fluss(z-4))/8,sl=Math.hypot(sx,1),fl=Math.hypot(p.x+215,p.z-470)<190||W.weit&&Math.abs(p.x-fluss(z))>26?0:.5;p.vx+=(sx/sl*fl-p.vx)*e;p.vz+=(1/sl*fl-p.vz)*e;p.vy-=p.vy*e;nass++}}
    p.vx+=ax*h;p.vy+=ay*h;p.vz+=az*h;const s=Math.hypot(p.vx,p.vy,p.vz);if(s>26){const k=26/s;p.vx*=k;p.vy*=k;p.vz*=k}p.ox=p.x;p.oy=p.y;p.oz=p.z;p.va=p.vy;p.x+=p.vx*h;p.y+=p.vy*h;p.z+=p.vz*h;p.war=p.auf;p.auf=0}
   this.nass=nass/this.L.length;
   // Nachzucken: rudernde Beine, das schnell schwaecher wird
   const tr=this.tau.tritt*Math.exp(-t*(1.15/this.lang))*(up<.6?1:0)*ss(t,.2,.5)*(1-ss(t,2.6,4.2));if(tr>.02){const f=_c.set(0,0,1).applyQuaternion(this.F.q);for(const b of this.beine){const k=Math.max(0,Math.sin(t*(8.5/this.lang)+b.ph))*Math.sin(t*(8.5/this.lang)*.5+b.ph*2)*tr*26*h*h*this.gr*(1-b.an(t));let s=0;for(const j of[2,3,4]){const p=b.J[j];p.x+=f.x*k;p.y+=f.y*k;p.z+=f.z*k;s+=p.m}const p=b.J[0],q=-k*s*p.w;p.x+=f.x*q;p.y+=f.y*q;p.z+=f.z*q}}
   for(let q=0;q<6;q++){for(const[p,r,l]of this.D)this.stab(p,r,l);for(const b of this.beine)this.gelenke(b);
    // Hals und Kopf
    const[n0,n1,n2]=this.hals,mu=this.kopfP[1];const hv=this._hv??=richt(this.t.k0.hals1),kv=this._kv??=richt(this.t.k0.kopf);this.kegel(n0,n1,_a.copy(hv).applyQuaternion(this.F.q),.50,.6,this.F);this.streck(n0,n1,n2,.6);const kr=_c.copy(kv).applyQuaternion(_q.copy(this.F.q));this.kegel(n2,mu,kr,.05,.35,this.F);
    this.kegel(this.schw[0],this.schw[1],_a.set(0,-.55,-.83).applyQuaternion(this.H.q),.35,.6,this.H);if(this.rues){const K=this.rues;this.kegel(K[0],K[1],_a.set(0,-.95,.3).applyQuaternion(this.K.q),.35,.6,this.K);for(let j=1;j<5;j++)this.streck(K[j-1],K[j],K[j+1],.74)}
    // Beine eines Paares nicht ineinander
    for(const[i,j]of[[0,1],[2,3]])for(const k of[1,2,3,4]){const p=this.beine[i].J[k],r=this.beine[j].J[k],l=(p.r+r.r)*1.5;const d=Math.hypot(p.x-r.x,p.y-r.y,p.z-r.z);if(d<l&&d>1e-5)this.stab(p,r,l,.5)}
    this.form(this.K,1);this.form(this.H,1);this.form(this.F,1);this.boden(h);this.zaun()}
   const da=Math.exp(-h*(t>4?3:t>1.6?1.3:.35));vm=0;for(const p of this.L){p.vx=(p.x-p.ox)/h*da;p.vy=(p.y-p.oy)/h*da;p.vz=(p.z-p.oz)/h*da;if(p.leib&&p.auf&&!p.war)schlag=Math.max(schlag,-p.va);vm=Math.max(vm,p.vx*p.vx+p.vy*p.vy+p.vz*p.vz)}
   // Energie darf nur abnehmen (Nachzucken ausgenommen), der Schwerpunkt nie hochschnellen
   if(nass)this.E=this.energie();else{let my=0;for(const p of this.L)my+=p.vy*p.m;my/=this.M;if(my>1.1)for(const p of this.L)p.vy-=my-1.1;let pe=0,ke=0;for(const p of this.L){pe+=p.m*9.81*p.y;ke+=p.m*.5*(p.vx*p.vx+p.vy*p.vy+p.vz*p.vz)}this.E+=this.M*((tr>.02?tr*1.2:0)+Math.abs(kipp)*.45)*h;if(pe>this.E)this.E=pe+.5*this.M*(9.81*h)**2;if(pe+ke>this.E){const f=Math.sqrt(Math.max(0,this.E-pe)/(ke+1e-9));for(const p of this.L){p.vx*=f;p.vy*=f;p.vz*=f}}else this.E=pe+ke}}
  if(!isFinite(this.F.c.x+this.H.c.y)){this.ruht=1;return}
  this.schlag=schlag;this.still=vm<.02?this.still+n*h:0;if(this.still>.7&&this.zeit>2.4||this.zeit>(this.nass>.1?60:14))this.ruht=1;this.blende(this.ruht?1:this.rest*120)}
 // Lage auf die Knochen uebertragen
 zeige(){const t=this.t,B=t.B,k0=t.k0,s=this.s,H=this.H,F=this.F,K=this.K;const cx=(H.c.x+F.c.x)/2,cz=(H.c.z+F.c.z)/2;const g=t.g;g.position.set(cx,Math.max(this.W.hoehe(cx,cz),Math.min(0,(H.c.y+F.c.y)/2)),cz);g.quaternion.copy(this.yaw);g.updateMatrix();const gi=_m.copy(g.matrix).invert(),yi=_r.copy(this.yaw).invert();
  const lage=(w,q,o)=>o.copy(q).multiplyScalar(s).sub(w.z).applyQuaternion(w.q).add(w.c);
  const be=B.becken;lage(H,k0.becken.a,be.position).applyMatrix4(gi);be.quaternion.copy(yi).multiply(H.q);const qm=new T.Quaternion().copy(H.q).slerp(F.q,.5);B.lende.quaternion.copy(H.q).invert().multiply(qm);B.brust.quaternion.copy(qm).invert().multiply(F.q);
  // Brustkorb genau an seine Wolke setzen
  g.updateMatrixWorld(true);const bw=lage(F,k0.brust.a,_a);B.brust.position.copy(bw.applyMatrix4(_m.copy(B.lende.matrixWorld).invert()));B.brust.updateMatrixWorld(true);
  const glied=(kn,basis,ziel,eltern)=>{const b=B[kn],o=_a.copy(b.position).applyMatrix4(b.parent.matrixWorld);const d=_b.set(ziel.x,ziel.y,ziel.z).sub(o);const r=k0[kn]._r??=richt(k0[kn]);_p.copy(basis).invert();d.applyQuaternion(_p).normalize();const w=new T.Quaternion().setFromUnitVectors(r,d).premultiply(basis);b.quaternion.copy(eltern).invert().multiply(w);b.updateMatrix();b.matrixWorld.multiplyMatrices(b.parent.matrixWorld,b.matrix);return w};
  for(const b of this.beine){const ba=b.h?H.q:F.q;let e=b.h?(b.b.up==='lende'?qm:H.q):F.q;for(let j=0;j<4;j++)e=glied(b.b.n[j],ba,b.J[j+1],e)}
  const q1=new T.Quaternion().copy(F.q).slerp(K.q,.34),q2=new T.Quaternion().copy(F.q).slerp(K.q,.7);let e=glied('hals1',q1,this.hals[1],F.q);e=glied('hals2',q2,this.hals[2],e);B.kopf.quaternion.copy(e).invert().multiply(K.q);B.kopf.updateMatrixWorld(true);
  const sl=ss(this.zeit,.1,1.2);B.kiefer.rotation.set(.16*sl,0,0);for(const o of['ohrL','ohrR'])if(B[o])B[o].rotation.set(-.25*sl,0,0);
  let es=H.q;es=glied('schw1',H.q,this.schw[1],es);glied('schw2',H.q,this.schw[2],es);if(this.rues){let er=K.q;for(let i=1;i<=5;i++)er=glied('r'+i,K.q,this.rues[i],er)}
  g.updateMatrixWorld(true)}
}
function traegheit(g){let I=0;for(const r of g.R.map((r,i)=>[r,g.W[i]]))I+=r[1]*(r[0][0]**2+r[0][1]**2+r[0][2]**2);return I*.67}
function richt(k){return new V().subVectors(k.b,k.a).normalize()}
// aeusserste Punkte des Kopfes (Geweih, Hoerner, Stosszaehne, Schaedel) aus dem Netz
function kopfPunkte(A){if(A.kopfP)return A.kopfP;const i=A.K.findIndex(k=>k[0]==='kopf'),kr=A.K.map((k,j)=>/^(kiefer|ohr)/.test(k[0])||j===i);const Ri=[[1,0,0],[-1,0,0],[0,1,0],[0,0,1],[0,-1,.3],[1,1,0],[-1,1,0],[1,1,1],[-1,1,1],[1,1,-1],[-1,1,-1],[1,-.6,1],[-1,-.6,1]].map(r=>{const l=Math.hypot(...r);return r.map(x=>x/l)});const be=Ri.map(()=>[-1e9,null]);
 for(const teil of['hart','haut']){const L=A.teile[teil];if(!L)continue;const g=L[L.length-1],p=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;for(let k=0;k<p.count;k++){if(!kr[si.getX(k)]||sw.getX(k)<.55)continue;const x=p.getX(k)*A.s,y=p.getY(k)*A.s,z=p.getZ(k)*A.s;Ri.forEach((r,j)=>{const d=x*r[0]+y*r[1]+z*r[2];if(d>be[j][0])be[j]=[d,[x,y,z]]})}}
 const o=[];for(const[,p]of be)if(p&&!o.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])<.04*A.gr))o.push(p);return A.kopfP=o}
