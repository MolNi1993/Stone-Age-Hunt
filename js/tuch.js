// Umhaenge als Stoff (V18). Nahe Personen tragen ein grobes Stoffnetz: Punkte mit Abstandsregeln, oben am Kragen fest, dazu Schwere, Wind, Rumpf, Arme, Schenkel, Reittier und Boden.
// Die feinen Falten, Saeume und Fransen haengen im Punktschattierer daran (form.js, TUCH): Jeder Punkt kennt seine Stelle im Netz und seinen Abstand davon.
// Welche Flaeche Stoff ist, sagt der Bau der Tracht (tracht.js: f.tuch={P,nu,nv,ring,ab,von,bis,K}). In der Ferne bleibt das feste Teil. Nur fuers Auge, zu mehreren rechnet jeder selbst.
import {T,Q,U,klon} from './kern.js';
const MIT=.72,MAX=1.12;/* MIT: Anteil der Rumpfbewegung, den der Stoff sofort mitmacht; MAX: hoechste Dehnung nach unten */
import {drinnen} from './modus.js';
const t_=(q,c)=>q[1].g.position.distanceTo(c);const V=T.Vector3,H=1/120,GEH=5,kl=(x,a,b)=>x<a?a:x>b?b:x,WEITE=[0,12,26],ZAHL=[0,3,8];
// kubische Spline: Gewichte und Ableitung; am Rand wird die letzte Reihe wiederholt, ein Ring laeuft um
const w3=(t,z)=>{const a=1-t;z[0]=a*a*a/6;z[1]=(3*t*t*t-6*t*t+4)/6;z[2]=(-3*t*t*t+3*t*t+3*t+1)/6;z[3]=t*t*t/6},d3=(t,z)=>{const a=1-t;z[0]=-a*a/2;z[1]=(3*t*t-4*t)/2;z[2]=(-3*t*t+2*t+1)/2;z[3]=t*t/2};
const wx=[0,0,0,0],wy=[0,0,0,0],dx=[0,0,0,0],dy=[0,0,0,0];
function stelle(R,q,x,y,S,A,B){const{nu,nv,ring}=q;let i=Math.floor(x),j=Math.min(nv-2,Math.floor(y));if(!ring)i=Math.min(nu-2,i);w3(x-i,wx);w3(y-j,wy);d3(x-i,dx);d3(y-j,dy);S.set(0,0,0);A.set(0,0,0);B.set(0,0,0);
 for(let b=0;b<4;b++){const J=kl(j+b-1,0,nv-1)*nu;for(let a=0;a<4;a++){let I=i+a-1;I=ring?(I+nu)%nu:kl(I,0,nu-1);const o=(J+I)*3,X=R[o],Y=R[o+1],Z=R[o+2],s=wx[a]*wy[b],u=dx[a]*wy[b],v=wx[a]*dy[b];S.x+=X*s;S.y+=Y*s;S.z+=Z*s;A.x+=X*u;A.y+=Y*u;A.z+=Z*u;B.x+=X*v;B.y+=Y*v;B.z+=Z*v}}}
// Netz zu einem Teil: Ruhelage, Regeln, und je Punkt des feinen Teils Stelle und Abstand. In Haeppchen, einmal je Teil
function*vorbereiten(g){const q=g.userData.tuch,{P,nu,nv,ring,von,bis,a}=q,R=new Float32Array(nu*nv*3),S=new V,A=new V,B=new V,N=new V,C=new V,d=new V;
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const p=P(ring?i/nu:i/(nu-1),j/(nv-1));R.set([p.x-a.x,p.y-a.y,p.z-a.z],(j*nu+i)*3)}
 const L=[],regel=(i,j,k,l,s)=>{if(ring)k=(k+nu)%nu;else if(k<0||k>=nu)return;if(l>=nv)return;const x=(j*nu+i)*3,y=(l*nu+k)*3;L.push(j*nu+i,l*nu+k,Math.hypot(R[x]-R[y],R[x+1]-R[y+1],R[x+2]-R[y+2]),s)};
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){regel(i,j,i,j+1,1);regel(i,j,i+1,j,.9);regel(i,j,i+1,j+1,.35);regel(i,j,i-1,j+1,.35);regel(i,j,i,j+2,q.steif);regel(i,j,i+2,j,q.steif)}
 q.R=R;q.L=L;const m=L.length/4;q.IA=new Int32Array(m);q.IB=new Int32Array(m);q.LL=new Float32Array(m);q.LS=new Float32Array(m);for(let i=0;i<m;i++){q.IA[i]=L[i*4]*3;q.IB[i]=L[i*4+1]*3;q.LL[i]=L[i*4+2];q.LS[i]=L[i*4+3]}
 const LV=q.LV=new Float32Array(nu*nv);for(let c=nu;c<nu*nv;c++){const x=c*3,y=x-nu*3;LV[c]=Math.hypot(R[x]-R[y],R[x+1]-R[y+1],R[x+2]-R[y+2])}
 const LQ=q.LQ=new Float32Array(nu*nv);for(let c=0;c<nu*nv;c++)if(c%nu<nu-1){const x=c*3,y=x+3;LQ[c]=Math.hypot(R[x]-R[y],R[x+1]-R[y+1],R[x+2]-R[y+2])}/* LQ[c]: von c nach c+1 */
 const NB=q.NB=new Int32Array(nu*nv*4);for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const c=j*nu+i;NB.set([((ring?(i+nu-1)%nu:Math.max(0,i-1))+j*nu)*3,((ring?(i+1)%nu:Math.min(nu-1,i+1))+j*nu)*3,(c-(j?nu:0))*3,(c+(j<nv-1?nu:0))*3],c*4)}yield;
 const su=ring?nu*3:(nu-1)*3+1,sv=(nv-1)*3+1,G=new Float32Array(su*sv*3);for(let j=0;j<sv;j++)for(let i=0;i<su;i++){stelle(R,q,i/3,j/3,S,A,B);G.set([S.x,S.y,S.z],(j*su+i)*3)}yield;
 const p=g.attributes.position,n=g.attributes.normal,z=p.count,np=new Float32Array(z*3),nn=new Float32Array(z*3),tu=new Float32Array(z*2).fill(-1),roh=new Float32Array(p.array);np.set(p.array);nn.set(n.array);
 for(let k=von;k<bis;k++){const x=p.getX(k),y=p.getY(k),w=p.getZ(k);let best=9,o=0;for(let m=0;m<su*sv;m++){const X=G[m*3]-x,Y=G[m*3+1]-y,Z=G[m*3+2]-w,e=X*X+Y*Y+Z*Z;if(e<best){best=e;o=m}}
  let u=o%su/3,v=(o/su|0)/3;for(let r=0;r<3;r++){stelle(R,q,u,v,S,A,B);d.set(x,y,w).sub(S);u+=kl(d.dot(A)/A.lengthSq(),-.5,.5);v+=kl(d.dot(B)/B.lengthSq(),-.5,.5);u=ring?(u%nu+nu)%nu:kl(u,0,nu-1);v=kl(v,0,nv-1)}
  if(ring&&u>=nu)u=0;stelle(R,q,u,v,S,A,B);N.crossVectors(A,B).normalize();A.normalize();C.crossVectors(N,A);d.set(x,y,w).sub(S);np.set([d.dot(A),d.dot(C),d.dot(N)],k*3);d.set(n.getX(k),n.getY(k),n.getZ(k));nn.set([d.dot(A),d.dot(C),d.dot(N)],k*3);tu[k*2]=u;tu[k*2+1]=v;if(k%60===59)yield}
 const G2=new T.BufferGeometry;for(const[k,f,m]of[['position',np,3],['normal',nn,3],['tu',tu,2],['roh',roh,3]])G2.setAttribute(k,new T.BufferAttribute(f,m));/* eigene Kopien: das feste Teil darf jederzeit freigegeben werden */for(const k of['uv','farbe'])G2.setAttribute(k,g.attributes[k].clone());G2.setIndex(g.index.clone());G2.boundingSphere=g.boundingSphere?.clone()||null;
 g.addEventListener('dispose',()=>G2.dispose());q.geo=G2;
 // Koerper: Rumpf als Zylinderkarte (Hoehe .60 bis 1.50 m), Schultern als Kugelkarte
 const K=q.K,NY=31,NA=36,RU=new Float32Array(NY*NA),NE=17,NH=40,SC=new Float32Array(NE*NH);for(let j=0;j<NY;j++)for(let i=0;i<NA;i++){const o=K.rumpf(.60+.03*j,i/NA*2*Math.PI,0);RU[j*NA+i]=Math.hypot(o.x,o.z)}for(let j=0;j<NE;j++)for(let i=0;i<NH;i++)SC[j*NH+i]=K.schulter(i/NH*2*Math.PI,-.6+.12*j,0).distanceTo(K.mitte);
 q.RU=RU;q.SC=SC;
 // Abstand je Netzpunkt: wer schon in der Ruhelage enger anliegt, wird nicht vom Koerper weggedrueckt (sonst zieht es den Stoff am Kragen lang)
 const AB=q.AB=new Float32Array(nu*nv);for(let c=0;c<nu*nv;c++){const x=R[c*3]+a.x,y=R[c*3+1]+a.y,w=R[c*3+2]+a.z;let f=q.ab;if(y>1.22){const m=K.mitte,X=x-m.x,Y=y-m.y,Z=w-m.z,l=Math.sqrt(X*X+Y*Y+Z*Z);if(Y/l<.93)f=l-lies(SC,40,17,Math.atan2(X,Z)/6.28319*40,(Math.asin(Y/l)+.6)/.12)}else if(y>.62)f=Math.sqrt(x*x+w*w)-lies(RU,36,31,Math.atan2(x,w)/6.28319*36,(y-.60)/.03);AB[c]=kl(f,-.02,q.ab)}
 q.fertig=true}
const lies=(F,nx,ny,x,y)=>{x=(x%nx+nx)%nx;y=kl(y,0,ny-1.001);const i=x|0,j=y|0,f=x-i,g=y-j,k=(i+1)%nx;return(F[j*nx+i]*(1-f)+F[j*nx+k]*f)*(1-g)+(F[(j+1)*nx+i]*(1-f)+F[(j+1)*nx+k]*f)*g};
const M1=new T.Matrix4,M2=new T.Matrix4,I1=new T.Matrix4,I2=new T.Matrix4,Mm=new T.Matrix4,Md=new T.Matrix4,p_=new V,q_=new V,KAP=[['vA','vB',.060],['vB','vC',.050],['hA','hB',.088]];
const anM=(e,x,y,z,o)=>{o.x=e[0]*x+e[4]*y+e[8]*z+e[12];o.y=e[1]*x+e[5]*y+e[9]*z+e[13];o.z=e[2]*x+e[6]*y+e[10]*z+e[14]};
// Richtung je Punkt aus den vier Nachbarn; eigene kleine Funktionen, damit der Browser sie gut uebersetzt
function richtung(X,N,NB,n){for(let c=0,k=0;c<n;c++,k+=4){const l=NB[k],r=NB[k+1],o=NB[k+2],v=NB[k+3],ax=X[r]-X[l],ay=X[r+1]-X[l+1],az=X[r+2]-X[l+2],bx=X[v]-X[o],by=X[v+1]-X[o+1],bz=X[v+2]-X[o+2],nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,e=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1),m=c*3;N[m]=nx*e;N[m+1]=ny*e;N[m+2]=nz*e}}
// Abstandsregeln, die erste Reihe ist fest. Falten sind erlaubt: zusammenschieben kostet weniger als dehnen
function regeln(X,IA,IB,LL,LS,fest,s){for(let i=0;i<IA.length;i++){const a=IA[i],b=IB[i],wa=a<fest?0:1,wb=b<fest?0:1;if(wa+wb===0)continue;const x=X[b]-X[a],y=X[b+1]-X[a+1],z=X[b+2]-X[a+2],l=Math.sqrt(x*x+y*y+z*z)||1e-6,ziel=LL[i]*s,st=LS[i],k=(l-ziel)/l*(l<ziel?st*.35:st)/(wa+wb);if(wa){X[a]+=x*k;X[a+1]+=y*k;X[a+2]+=z*k}if(wb){X[b]-=x*k;X[b+1]-=y*k;X[b+2]-=z*k}}}
// vom Kragen abwaerts: keine Masche laenger als erlaubt. Der Schwung bleibt erhalten, soweit der Punkt nicht zurueckgeholt wird
function kette(X,O,q,s,m){const{nu,nv,R}=q;for(let c=nu,o=nu*3;c<nu*nv;c++,o+=3){const p=o-nu*3,x=X[o]-X[p],y=X[o+1]-X[p+1],z=X[o+2]-X[p+2],l=Math.sqrt(x*x+y*y+z*z),L=q.LV[c]*s*m;if(l>L){const k=L/l-1;X[o]+=x*k;X[o+1]+=y*k;X[o+2]+=z*k;O[o]+=x*k*.8;O[o+1]+=y*k*.8;O[o+2]+=z*k*.8}}
 if(q.ring)return;const M=nu>>1;for(let j=1;j<nv;j++)for(let r=-1;r<2;r+=2)for(let i=M+r;i>=0&&i<nu;i+=r){const c=j*nu+i,o=c*3,p=o-r*3,x=X[o]-X[p],y=X[o+1]-X[p+1],z=X[o+2]-X[p+2],l=Math.sqrt(x*x+y*y+z*z),L=q.LQ[r<0?c:c-1]*s*m;if(l>L){const k=L/l-1;X[o]+=x*k;X[o+1]+=y*k;X[o+2]+=z*k;O[o]+=x*k*.8;O[o+1]+=y*k*.8;O[o+2]+=z*k*.8}}}
class Netz{
 constructor(t,m){const q=this.q=m.geometry.userData.tuch;this.t=t;this.m=m;this.fest=m.geometry;this.stoff=m.material;const n=q.nu*q.nv;this.X=new Float32Array(n*3);this.O=new Float32Array(n*3);this.Z=new Float32Array(n*3);this.ZA=new Float32Array(n*3);this.N=new Float32Array(n*3);this.F=new Float32Array(n*4);this.D=new Float32Array(n*3);this.rest=0;this.zeit=Math.random()*50;
  this.bild=new T.DataTexture(this.F,q.nu,q.nv,T.RGBAFormat,T.FloatType);const k=klon(m.material);k.defines={...k.defines,TUCH:1};k.uniforms.tTuch={value:this.bild};k.uniforms.uTu={value:new V(q.nu,q.nv,q.ring?1:0)};this.eigen=k;this.ziele(this.Z);this.neu();m.geometry=q.geo;m.material=k}
 // Ruhelage in der Welt: daran haengt der Kragen
 ziele(Z){const e=this.m.matrixWorld.elements,R=this.q.R;for(let i=0;i<R.length;i+=3){anM(e,R[i],R[i+1],R[i+2],p_);Z[i]=p_.x;Z[i+1]=p_.y;Z[i+2]=p_.z}}
 neu(){this.D.fill(0);this.X.set(this.Z);this.O.set(this.Z);this.ZA.set(this.Z)}
 // starre Mitnahme: Lage des Teils gegen das letzte Bild, darauf MIT Anteile; verteilt auf die Schritte des Bilds
 mit(){const e=this.m.matrixWorld,A=this.alt;if(A){Md.copy(A).invert().premultiply(e);const d=Md.elements,X=this.X,D=this.D;for(let i=this.q.nu*3;i<X.length;i+=3){const x=X[i],y=X[i+1],z=X[i+2],a=(d[0]*x+d[4]*y+d[8]*z+d[12]-x)*MIT,b=(d[1]*x+d[5]*y+d[9]*z+d[13]-y)*MIT,c=(d[2]*x+d[6]*y+d[10]*z+d[14]-z)*MIT;D[i]+=a;D[i+1]+=b;D[i+2]+=c}}(this.alt??=new T.Matrix4).copy(e)}
 weg(){this.m.geometry=this.fest;this.m.material=this.stoff;this.bild.dispose();this.eigen.dispose()}
 schritt(dt,K,W,mount){const{q,X,O,Z,ZA,N,t,m}=this,{nu,nv,IA,IB,LL,LS,RU,SC}=q,n=nu*nv,B=t.B,k0=t.k0;ZA.set(Z);this.ziele(Z);if((Z[0]-ZA[0])**2+(Z[1]-ZA[1])**2+(Z[2]-ZA[2])**2>1)this.neu();else this.mit();
  this.zeit+=dt;this.rest+=dt;let z=Math.floor(this.rest/H);if(z>GEH){z=GEH;this.rest=0}else this.rest-=z*H;if(!z){this.hoch();return}
  const dick=m.scale.x,s=Math.hypot(...B.brust.matrixWorld.elements.slice(0,3));M1.makeTranslation(-k0.brust.a.x,-k0.brust.a.y,-k0.brust.a.z).premultiply(B.brust.matrixWorld);M2.makeTranslation(-k0.becken.a.x,-k0.becken.a.y,-k0.becken.a.z).premultiply(B.becken.matrixWorld);I1.copy(M1).invert();I2.copy(M2).invert();
  const C=[];for(const[a,b,r]of KAP)for(const l of['L','R']){const x=B[a+l]?.matrixWorld.elements,y=B[b+l]?.matrixWorld.elements;if(x&&y)C.push([x[12],x[13],x[14],y[12]-x[12],y[13]-x[13],y[14]-x[14],r*s*(a==='hA'?dick:1),0])}if(mount)C.push(mount);
  const bo=t.g.position,liegt=B.brust.matrixWorld.elements[13]-W.hoehe(bo.x,bo.z)<.80*s,boden=liegt?(x,z)=>W.hoehe(x,z)+.014:null;
  /* Wind: in Haus und Hoehle keiner, sonst mit Boeen, die ueber den Stoff laufen */const u=U.uWind.value,wi=K.innen||drinnen(bo)||t.dach?0:kl(u.z*4.6,0,7.5),T_=this.zeit,MI=B.brust.matrixWorld.elements,mx=MI[12],mz=MI[14];
  const D=this.D;for(let h=1;h<=z;h++){const f=h/z;for(let i=nu*3;i<n*3;i++){const d=D[i]/z;X[i]+=d;O[i]+=d}
   richtung(X,N,q.NB,n);
   for(let c=0;c<n;c++){const o=c*3;if(c<nu){for(let a=0;a<3;a++){O[o+a]=X[o+a];X[o+a]=ZA[o+a]+(Z[o+a]-ZA[o+a])*f}continue}
    const vx=(X[o]-O[o])/H,vy=(X[o+1]-O[o+1])/H,vz=(X[o+2]-O[o+2])/H,g=.62+.38*Math.sin(T_*2.3+X[o]*1.7+X[o+2]*1.3)+.30*Math.sin(T_*7.1+X[o+1]*5+c*.31),rx=u.x*wi*g-vx,ry=wi*.12*Math.sin(T_*5.3+c*.7)-vy,rz=u.y*wi*g-vz,sp=Math.min(14,Math.sqrt(rx*rx+ry*ry+rz*rz)),k=kl((rx*N[o]+ry*N[o+1]+rz*N[o+2])*sp*q.luft,-70,70);
    const ax=N[o]*k,ay=N[o+1]*k-9.81,az=N[o+2]*k;O[o]=X[o];O[o+1]=X[o+1];O[o+2]=X[o+2];X[o]+=(vx*.992+ax*H)*H;X[o+1]+=(vy*.992+ay*H)*H;X[o+2]+=(vz*.992+az*H)*H;
    const zug=c<nu*2?.30:c<nu*3?.05:0;if(zug)for(let a=0;a<3;a++)X[o+a]+=(ZA[o+a]+(Z[o+a]-ZA[o+a])*f-X[o+a])*zug}
   for(let r=0;r<6;r++){regeln(X,IA,IB,LL,LS,nu*3,s);if(r>3)kette(X,O,q,s,MAX);
    if(r===2||r===5)for(let c=nu;c<n;c++)this.stoss(c*3,s,dick,q.AB[c],RU,SC,C,mx,mz,boden)}kette(X,O,q,s,1.3)}
  D.fill(0);this.hoch()}
 // ein Punkt gegen Rumpf, Schultern, Arme, Schenkel, Reittier und Boden
 stoss(o,s,dick,ab,RU,SC,C,mx,mz,boden){const{X,O}=this;let x=X[o],y=X[o+1],z=X[o+2],w=0;const x0=x,y0=y,z0=z;
  anM(I1.elements,x,y,z,q_);let M=M1;if(q_.y<1.06){anM(I2.elements,x,y,z,q_);M=M2}
  if(q_.y>1.22){const c=this.q.K.mitte,a=q_.x-c.x,b=q_.y-c.y,e=q_.z-c.z,l=Math.sqrt(a*a+b*b+e*e)||1e-5,r=lies(SC,40,17,Math.atan2(a,e)/6.28319*40,(Math.asin(b/l)+.6)/.12)*dick+ab;if(l<r&&b/l<.93){const k=r/l;q_.set(c.x+a*k,c.y+b*k,c.z+e*k);w=1}}
  else if(q_.y>.62){const l=Math.sqrt(q_.x*q_.x+q_.z*q_.z)||1e-5,r=lies(RU,36,31,Math.atan2(q_.x,q_.z)/6.28319*36,(q_.y-.60)/.03)*dick+ab;if(l<r){const k=r/l;q_.x*=k;q_.z*=k;w=1}}
  if(w){anM(M.elements,q_.x,q_.y,q_.z,p_);x=p_.x;y=p_.y;z=p_.z}
  for(const c of C){const px=x-c[0],py=y-c[1],pz=z-c[2],l2=c[3]*c[3]+c[4]*c[4]+c[5]*c[5],k=kl((px*c[3]+py*c[4]+pz*c[5])/l2,0,1),cx=c[0]+c[3]*k,cy=c[1]+c[4]*k,cz=c[2]+c[5]*k;let nx=x-cx,ny=y-cy,nz=z-cz;const r=c[6]+.006,l_=nx*nx+ny*ny+nz*nz;if(l_>=r*r)continue;const l=Math.sqrt(l_)||1e-5;nx/=l;ny/=l;nz/=l;let weg=r-l;/* zwischen Arm und Rumpf eingeklemmt: nach aussen heraus, aber nicht in einem Satz */if(!c[7]){const ax=cx-mx,az=cz-mz,al=Math.hypot(ax,az)||1;if((nx*ax+nz*az)/al<-.25){nx=ax/al;nz=az/al;ny=0;weg=Math.min(.02,r+l)}}x+=nx*weg;y+=ny*weg;z+=nz*weg;w=1}
  if(boden){const h=boden(x,z);if(y<h){y=h;w=1}}
  if(w){/* der Stoss gibt keinen Schwung, dazu Reibung */O[o]+=(x-x0);O[o+1]+=(y-y0);O[o+2]+=(z-z0);X[o]=x;X[o+1]=y;X[o+2]=z;O[o]+=(x-O[o])*.22;O[o+1]+=(y-O[o+1])*.22;O[o+2]+=(z-O[o+2])*.22}}
 // zurueck in den Raum des Teils, fuer den Schattierer
 hoch(){Mm.copy(this.m.matrixWorld).invert();const e=Mm.elements,X=this.X,F=this.F;let gut=true;for(let i=0,k=0;i<X.length;i+=3,k+=4){anM(e,X[i],X[i+1],X[i+2],p_);F[k]=p_.x;F[k+1]=p_.y;F[k+2]=p_.z;F[k+3]=1;if(!(Math.abs(p_.x)<4&&Math.abs(p_.y)<4&&Math.abs(p_.z)<4))gut=false}if(!gut){this.ziele(this.Z);this.neu();for(let i=0,k=0;i<X.length;i+=3,k+=4){F[k]=this.q.R[i];F[k+1]=this.q.R[i+1];F[k+2]=this.q.R[i+2]}}this.bild.needsUpdate=true}
}
export class Tuch{
 constructor(S){this.S=S;this.K=S.K;this.n=0;this.an=new Map;this.jobs=[];this.warte=new WeakSet;this.K.vorBild.push(()=>this.schritt(Math.min(.05,this.K.dt||0)))}
 // sitzt jemand auf einem Tier? Dann liegt der Stoff auf dessen Ruecken auf
 reittier(t){const p=t.g.position;for(const o of this.K.koerper){if(o===t||!o.wert/* ein Pfeil */||o.wert.mensch||o.wert.vogel||!o.g.visible||!o.B.becken||!o.B.brust||o.A.gr<.8)continue;const a=o.B.becken.matrixWorld.elements,b=o.B.brust.matrixWorld.elements,x=(a[12]+b[12])/2-p.x,z=(a[14]+b[14])/2-p.z;if(x*x+z*z<.8*o.A.gr*o.A.gr){const r=(o.kasten?.[3]||.3)*.78;return[a[12],a[13]-r*.35,a[14],b[12]-a[12],b[13]-a[13],b[14]-a[14],r,1]}}return null}
 schritt(dt){const st=Q.stoff|0;if(!st){if(this.an.size){for(const n of this.an.values())n.weg();this.an.clear()}return}
  const t0=performance.now();while(this.jobs.length&&performance.now()-t0<1)if(this.jobs[0].next().done)this.jobs.shift();
  if(dt<=0)return;const c=this.K.C.position,L=[];for(const t of this.K.koerper){if(!t.trachtT?.length||!t.g.visible||!t.g.parent||t.l>1)continue;const d=t.g.position.distanceTo(c);for(const m of t.trachtT){const n=this.an.get(m),g=n?n.fest:m.geometry,q=g.userData.tuch;if(!q||!m.visible||d>WEITE[st]*(n?1.15:1))continue;if(!q.fertig){if(!this.warte.has(g)){this.warte.add(g);this.jobs.push(vorbereiten(g))}continue}L.push([d-(n?1:0),t,m])}}
  L.sort((a,b)=>a[0]-b[0]);L.length=Math.min(L.length,ZAHL[st]);const da=new Set(L.map(x=>x[2]));for(const[m,n]of this.an)if(!da.has(m)){n.weg();this.an.delete(m)}
  this.n=L.length;this.nah=L.length?t_(L[0],c):99;for(const[,t,m]of L){m.updateWorldMatrix(true,false);let n=this.an.get(m);if(!n)this.an.set(m,n=new Netz(t,m));n.schritt(dt,this.K,this.S.W,this.reittier(t))}}
}
