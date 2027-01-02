// Bewegung aus dem Boden heraus (V22). Jeder Fuss bleibt an seiner Stelle in der Welt stehen, bis er sich hebt, und geht dann dorthin, wo der Koerper bei der Landung sein wird.
// Dazu: Biegen in die Kurve (Kopf zuerst, dann Brust, Lende, Becken), Neigen, Gewicht beim Anlaufen und Bremsen, Umsetzen der Beine beim Drehen im Stand.
// Menschen: Ferse, Sohle, Zehen; das Becken traegt ueber das Standbein, Schultern gegen das Becken, Arme als Pendel mit Nachlauf, ruhiger Kopf.
// Alles im Raum des Koerpers gerechnet (Massstab g.scale steckt in matrixWorld). Eigener Zufall, Math.random bleibt unberuehrt
import {T,Q} from './kern.js';
const kl=(x,a,b)=>x<a?a:x>b?b:x,ss=(x,a,b)=>{const t=kl((x-a)/(b-a),0,1);return t*t*(3-2*t)},PI=Math.PI,V=T.Vector3;
// Regler „Bewegung“: 0 wie bis V21, 1 nah, 2 weiter
export const WEIT=[0,28,65,130];
const _i=new T.Matrix4,_p=new V,_d=new V,_n=new V,_q=new T.Quaternion,_q2=new T.Quaternion,_q3=new T.Quaternion,_e=new T.Euler;
const los=s=>{s=Math.imul(s^s>>>15,2246822519);s=Math.imul(s^s>>>13,3266489917);return((s^s>>>16)>>>0)/4294967296};
function neu(t){
 const s=(t.sk.id_|0)*7919+13,r=i=>los(s+i*104729)*2-1,n=t.wert.mensch?2:4;
 return{da:0,x:0,z:0,yaw:0,v:0,dreh:0,acc:0,rx:0,rz:0,wv:0,w:0,y:0,ruht:0,t:los(s)*60,
  /* Nicken, Neigen: Stellung und Tempo der Feder */n:0,nv:0,l:0,lv:0,/* Kopf, Brust, Lende, Becken */k:[0,0,0,0],
  /* Eigenheit */takt:1+r(1)*.055,kopf:r(2)*.045,vers:[r(3),r(4),r(5),r(6)].map(x=>x*.016),arm:1+r(7)*.18,wieg:.8+.4*los(s+9),
  f:Array.from({length:n},()=>({da:0,am:0,x:0,y:0,z:0,vx:0,vz:0,u0:0,t:0,D:0,yaw:0,bx:0,bz:0})),o:{x:0,z:0,hub:0,beug:0,st:true,u:0,s:0,G:1}}}
const feder=(z,a,b,ziel,w,d,dt)=>{const n=Math.max(1,Math.ceil(dt*90)),h=dt/n;for(let i=0;i<n;i++){z[b]+=((ziel-z[a])*w*w-2*d*w*z[b])*h;z[a]+=z[b]*h}};
// Zustand dieses Bilds oder null (fern, tot, abgeschaltet). Am Anfang von animiere()
export function tritt(t,dt){
 const st=Q.tritt??2,z0=t.tr;if(!st||t.tot||t.klettert||!(dt>0)){if(z0)z0.da=0;return null}
 const p=t.g.position,C=t.K.C?.position,R=WEIT[st]*(z0?.da?1.08:1);if(C){const x=C.x-p.x,y=C.y-p.y,q=C.z-p.z;if(x*x+y*y+q*q>R*R){if(z0)z0.da=0;return null}}
 const z=t.tr??=neu(t),q=t.g.quaternion,s=t.g.scale.y||1,yaw=Math.atan2(2*(q.x*q.z+q.w*q.y),1-2*(q.x*q.x+q.y*q.y)),me=t.wert.mensch,gr=t.A.gr;
 const dx=p.x-z.x,dz=p.z-z.z;let dy=yaw-z.yaw;dy-=Math.round(dy/(2*PI))*2*PI;
 if(!z.da||dx*dx+dz*dz>Math.pow(1.2*gr*s+Math.abs(t.v)*s*dt*2,2)||Math.abs(dy)>1.4){z.da=1;z.dreh=z.acc=z.rx=z.rz=z.ruht=0;z.v=t.v;for(const f of z.f)f.da=0;z.x=p.x;z.z=p.z;z.yaw=yaw;dy=0}
 else{z.x=p.x;z.z=p.z;z.yaw=yaw;
  /* Was nicht aus dem eigenen Gang kommt (Boot, Scholle, geschoben): bleibt es, gehen die Fuesse mit */
  const ex=dx-Math.sin(yaw)*t.v*s*dt,ez=dz-Math.cos(yaw)*t.v*s*dt,k=1-Math.exp(-dt*3.5);z.rx+=(ex/dt-z.rx)*k;z.rz+=(ez/dt-z.rz)*k;
  if(z.rx*z.rx+z.rz*z.rz>.0225*s*s)for(const f of z.f){f.x+=ex;f.z+=ez}}
 z.t+=dt;z.dreh+=(dy/dt-z.dreh)*(1-Math.exp(-dt*12));
 z.acc+=(kl((t.v-z.v)/dt,-25,25)-z.acc)*(1-Math.exp(-dt*9));z.v=t.v;
 z.wv=Math.abs(z.dreh)>.10?Math.abs(z.dreh)*(me?.26:z.R??=t.b.reduce((a,b)=>a+Math.hypot(b.J[3].x,b.J[3].z),0)/4):0;
 z.ges=Math.abs(t.v)+z.wv;z.geht=z.ges>.05*gr;z.start=z.geht&&z.ruht>.15&&t.v>0;z.ruht=z.geht?0:z.ruht+dt;/* Losgehen: der erste Schritt ist kuerzer und schneller, sonst wird ein Ausfallschritt daraus */if(z.start)z.los=1;else if(z.los)z.los=z.geht?Math.max(0,z.los-dt*1.55):0;
 const w=kl(10/Math.sqrt(gr),4.5,12);
 feder(z,'n','nv',me?kl(z.acc*.040,-.13,.18):kl(-z.acc*.018/Math.sqrt(gr),-.085,.11),w,.5,dt);
 feder(z,'l','lv',kl(-t.v*s*z.dreh/9.81*(me?.75:.40),me?-.22:-.17,me?.22:.17),w,.7,dt);
 let b=kl(z.dreh*(me?.20:.32),-.5,.5);for(let i=0;i<4;i++){const v=i?z.k[i-1]:b;z.k[i]+=(v-z.k[i])*(1-Math.exp(-dt*(i?8:11)))}
 return z}
// vor den Fuessen, sobald matrixWorld stimmt
export const richte=(t,z)=>{z.inv??=new T.Matrix4;z.inv.copy(t.g.matrixWorld).invert()};
const inWelt=(t,x,y,z)=>_p.set(x,y,z).applyMatrix4(t.g.matrixWorld);
const me_=t=>!!t.wert?.mensch;
// Ein Fuss. J Ruhelage im Koerper, q Phase 0..1 (0 Aufsetzen), bod Bodenanteil, step Weg am Boden, eng Spur, vers Versatz nach vorn, H Hubhoehe. Ergebnis z.o
export function fuss(t,z,i,J,q,bod,step,eng,vers,H,dt){
 const F=z.f[i],o=z.o,gr=t.A.gr,v=t.v,ges=z.ges,a=ges>.02?v/ges:0,Tst=ges>.02?step/ges:0,phi=kl(z.dreh*Tst*.5,-.45,.45),c=Math.cos(phi),s=Math.sin(phi),Jx=J.x*eng,Jz=J.z+vers;
 const lx=Jx*c+Jz*s,lz=-Jx*s+Jz*c+step*.5*a*(1-.42*(me_(t)?z.los||0:0)),wurzel=Math.sqrt(gr);
 const setz=()=>{const w=inWelt(t,F.bx,J.y,F.bz);F.x=w.x;F.y=w.y;F.z=w.z;F.yaw=z.yaw;F.am=0},heb=(am,D)=>{F.am=am;F.vx=F.bx;F.vz=F.bz;F.t=0;F.D=D};
 if(!F.da){F.da=1;const st=q<bod||!z.geht,e=st?.5-q/bod:-.5+ss((q-bod)/(1-bod),0,1);F.bx=Jx;F.bz=Jz+(z.geht?step*e*a:0);setz();if(!st){heb(1,0);F.u0=0;F.vz=Jz-step*.5*a}}
 if(F.am===0){_p.set(F.x,F.y,F.z).applyMatrix4(z.inv);F.bx=_p.x;F.bz=_p.z;
  const ax=F.bx-Jx,az=F.bz-Jz,weit=Math.abs(az)>step*.5*Math.abs(a)+.24*gr||Math.abs(ax)>.17*gr;
  if(weit)heb(2,.24*wurzel);
  else if(z.geht){if(q>=bod){const u=(q-bod)/(1-bod);if(u<.55){heb(1,0);F.u0=u}}}
  /* im Stand: wer schief steht, setzt ein Bein nach dem anderen zurecht */
  else if(z.ruht>.12+.10*i&&ax*ax+az*az>Math.pow((.045+.02*z.wieg)*gr,2)&&!z.f.some(f=>f.am))heb(2,.30*wurzel)}
 else if(F.am===1&&!z.geht)heb(2,.24*wurzel);
 let u=0;
 if(F.am===1){if(q<bod){const u=F.ue||0;if(u>.86)setz();else heb(2,(1-u)*.16*wurzel)}else{u=F.ue=kl(((q-bod)/(1-bod)-F.u0)/(1-F.u0),0,1);
   /* am Anfang und Ende laeuft der Fuss mit dem Boden mit, das nimmt dem Aufsetzen den Ruck */
   const u2=u*u,u3=u2*u,r=-Math.min(1.6,(1-bod)/bod)*step*a*.34;F.bx=F.vx+(lx-F.vx)*(3*u2-2*u3);F.bz=F.vz*(2*u3-3*u2+1)+lz*(3*u2-2*u3)+r*((u3-2*u2+u)+(u3-u2))}}
 else if(F.am===2){F.t+=dt;u=kl(F.t/F.D,0,1);const e=ss(u,0,1);F.bx=F.vx+(lx-F.vx)*e;F.bz=F.vz+(lz-F.vz)*e;if(u>=1){setz();u=0}}
 const weg=Math.hypot(lx-F.vx,lz-F.vz);
 o.x=F.bx;o.z=F.bz;o.st=F.am===0;o.am=F.am;o.u=u;o.s=F.am===0&&z.geht?kl(q/bod,0,1):.35;o.beug=F.am?Math.sin(PI*u)*(F.am===1?z.G??1:1):0;
 const hub=F.am===1?Math.sin(PI*Math.pow(u,.8))*H*(.35+.65*kl(weg/(.45*step+.01),0,1)):F.am===2?Math.sin(PI*u)*Math.min(H,.06*gr)*(.5+kl(weg/(.2*gr),0,.8)):0;
 /* ohne Sprung, auch wenn die Gangart gerade wechselt */F.h=(F.h||0)+(hub-(F.h||0))*(1-Math.exp(-dt*48));F.b=(F.b||0)+(o.beug-(F.b||0))*(1-Math.exp(-dt*32));o.hub=F.h;o.beug=F.b;return o}
// Losgehen: das Bein, das am weitesten hinten steht, hebt sich als erstes. aus[i]: Phasenversatz der Beine. Gibt die neue Phase
export function los1(t,z,bod,aus,J){let n=-1,d=9;for(let i=0;i<aus.length;i++){const F=z.f[i];if(!F.da||F.am||aus.length>2&&i<2)continue;const e=F.bz-J[i].z;if(e<d-.01){d=e;n=i}}return n<0?t.ph:((bod+.02-aus[n])%1+1)%1}
// beim Drehen auf der Stelle: lieber mehrere kleine Schritte, als den Fuss unter dem Koerper zu verdrehen
export const kurz=(z,step)=>{const d=Math.abs(z.dreh);return d>.15?Math.min(step,Math.max(.03,z.ges*.62/d)):step};
// ---- Menschen ----
// Schrittlaenge und Bodenanteil nach Messwerten vom Gehen und Laufen: Schritt waechst im Gehen mit der Wurzel des Tempos, im Laufen gerade
export function mass(t,z){const v=z.ges,l=ss(Math.abs(t.v),1.95,2.75),geh=Math.sqrt(.372*Math.max(.25,v)),lf=.35+.27*v,s=(geh+(lf-geh)*l)*z.takt*(t.kurz||1),bod=(.63-.03*kl(v-1,0,1))*(1-l)+(.36-.018*kl(v-2.7,0,6))*l;z.lauf=l;return{bod,step:kurz(z,2*s*bod)}}
const ROLL=.125,KN=.085;
// Haltung des Rumpfs, der Arme und der Fuesse. Gibt Winkel zurueck, die menschBeine() mit den Posen mischt
export function gang(t,z,W,dt,bod,step,ho,frei){
 const m=z.m??={a:{L:[0,0,0],R:[0,0,0]},l:[0,0,0],b:[0,0,0],r:[0,0,0],x:0,y:0,kopf:0,fuss:{L:{x:0,y:0,z:0,p:0,yaw:0,st:1},R:{x:0,y:0,z:0,p:0,yaw:0,st:1}}},k0=t.k0,g=t.g,p=g.position,l=z.lauf,v=t.v,C=Math.cos,S=Math.sin,t2=2*PI;
 const G=kl(z.ges/.9,0,1),Gv=kl(Math.abs(v)/.9,0,1),e5=g.matrixWorld.elements,s=g.scale.y||1;
 const h0=W?W.hoehe(p.x,p.z):p.y,eben=Math.abs(h0-p.y)>.10,nass=W&&eben&&(W.hw?.(p.x,p.z)??0)<-.55&&p.y>h0+.3;
 const an=!frei&&!nass&&!t.liegt&&e5[5]/s>.985&&!(t.pw?.hAL?.[3]>.05)&&!(t.pw?.hAR?.[3]>.05);if(!z.f[0].da)z.w=an?1:0;z.w+=((an?1:0)-z.w)*(1-Math.exp(-dt*(an?6:12)));if(!an&&z.w<.02)for(const f of z.f)f.da=0;
 richte(t,z);const qL=((t.ph-.25)%1+1)%1;let hoch=9;
 for(let i=0;i<2;i++){const n=i?'R':'L',J=k0['hC'+n].a,q=(qL+(i?.5:0)+z.vers[i])%1,o=fuss(t,z,i,J,(q+1)%1,bod,step,1-.35*l-.12*Gv,-.01-.10*l,(.055+.02*Gv)*(1-l)+kl(.10+.055*v,0,.40)*l,dt),f=m.fuss[n];
  /* Ferse setzt auf, Sohle liegt, Zehen druecken ab */
  let P=0;if(o.am!==2&&z.geht)P=o.st?-(.30*(1-l)+.05*l)*(1-ss(o.s,0,.16))+(.72+.28*l)*Math.pow(ss(o.s,.52-.12*l,1.08),1.3):(.72+.28*l)*.92*(1-ss(o.u,.05,.62))-(.30*(1-l)+.05*l)*ss(o.u,.55,1);else if(o.am===2)P=.25*o.beug;
  P*=Gv*(v<0?.3:1);{const r=(9+9*l)*dt,a=f.P??P;P=f.P=a+kl(P-a,-r,r)}const P0=Math.max(0,P),c=C(P0),n_=S(P0);
  f.x=o.x;f.z=o.z+ROLL*(1-c)+KN*n_;f.y=J.y+o.hub+ROLL*n_+KN*(c-1)+(P<0?-P*.045:0);f.p=P;f.st=o.st?1:0;
  const F=z.f[i];let yw=F.yaw-z.yaw;yw-=Math.round(yw/t2)*t2;f.yaw=kl(yw,-.6,.6)*(F.am?1-ss(o.u,.1,.7):1)+(i?-1:1)*.07;
  if(W&&!eben){const w=inWelt(t,o.x,0,o.z),h=kl((W.hoehe(w.x,w.z)-p.y)/s,-.34,.34);f.h=(f.h??h)+(h-(f.h??h))*(1-Math.exp(-dt*(o.st?40:h>(f.h??h)?140:13)))}else f.h=(f.h||0)*Math.exp(-dt*12);
  f.y+=f.h;
  const hx=k0['hA'+n].a.x-o.x,R=.822*t.A.gr,z_=f.z-.02*G,y=f.y+Math.sqrt(Math.max(.16,R*R-hx*hx-z_*z_))+(o.st?0:.22*ss(o.u,0,.22)*(1-ss(o.u,.72,1)));if(y<hoch)hoch=y}
 const wk=(1-l)*Gv,stand=1-G,cm=C(t2*(qL-bod/2)),cv=C(t2*qL);
 /* wer steht, verlagert langsam das Gewicht */const ge=(S(z.t*.37*z.wieg)+.6*S(z.t*.83+1))*.6*stand*(1-kl(ho*2,0,1));
 let y=Math.min(-.010,hoch-k0.hAL.a.y);if(l>0)y=y*(1-l)+Math.min(y,-.055+.036*C(4*PI*(qL-(bod+.5)/2)))*l;z.y+=(kl(y,-.36,.03)-Math.abs(ge)*.006-z.y)*(1-Math.exp(-dt*(20+14*l)));m.y=z.y;
 m.x=.024*cm*wk+.010*cm*l*G+.020*ge-z.l*.42;
 const br=[.02+.05*l*Gv+z.n*.55,-(.075*wk+.13*l)*cv-z.k[3]*.12,.050*cm*wk+.022*cm*l+.022*ge+z.l*.75];for(let i=0;i<3;i++)m.b[i]=br[i];
 const sch=(.10*wk+.16*l)*cv-m.b[1];m.l[0]=.02*Gv+.09*l*Gv+z.n*.35+ho*.42;m.l[1]=sch*.42+z.k[2]*.25;m.l[2]=-m.b[2]*.55+z.l*.2;
 m.r[0]=.025+.05*l*Gv+z.n*.2+ho*.2;m.r[1]=sch*.58+z.k[1]*.3;m.r[2]=-m.b[2]*.38;
 m.kopf=-(m.b[1]+m.l[1]+m.r[1])*.9+z.k[0]*.5;m.nick=-(m.b[0]+m.l[0]+m.r[0]-.06-ho*.62)*.8;m.seit=-(m.b[2]+m.l[2]+m.r[2])*.7;
 const A=(.30*kl(Math.abs(v)/1.35,0,1.25)*(1-l)+.62*l)*z.arm*Gv;
 for(let i=0;i<2;i++){const n=i?'R':'L',a=t2*(qL-(i?0:.5)-.035),vo=C(a),sp=C(a-.55),M=m.a[n];/* linker Arm mit rechtem Bein; der Unterarm kommt spaeter */
  M[0]=-A*vo*(vo>0?.85:1.05)-.03-.02*ge-z.n*.8+.10*l;M[1]=-.16-.06*stand-.05*wk-(.20*wk+.22*l)*Math.max(0,sp+.25)-1.05*l*Gv;M[2]=(i?-1:1)*(.085+.02*l)-z.l*.25}
 return m}
// Beine des Menschen auf die Fuesse aus gang() stellen, nachdem das Becken steht
export function beine(t,z,W,dt){
 const k=z.w;if(k<.01)return;const B=t.B,k0=t.k0,be=B.becken,m=z.m,a0=k0.hAL.a,b0=k0.hBL.a,c0=k0.hCL.a,l1=a0.distanceTo(b0),l2=b0.distanceTo(c0),mx=(l1+l2)*.9985,th=Math.atan2(b0.z-a0.z,a0.y-b0.y),sh=Math.atan2(c0.z-b0.z,b0.y-c0.y),iq=_q2.copy(be.quaternion).invert(),q=t.g.matrixWorld.elements,s=t.g.scale.y||1,p=t.g.position;
 let nx=0,nz=0;if(W){const n=W.normale(p.x,p.z,_n);nz=kl(Math.atan2((n.x*q[8]+n.z*q[10])/s,n.y),-.42,.42);nx=kl(Math.atan2((n.x*q[0]+n.z*q[2])/s,n.y),-.35,.35)}
 for(const e of['L','R']){const f=m.fuss[e],hA=B['hA'+e],hB=B['hB'+e],hC=B['hC'+e],eb=f.h?1:0,d=_d.subVectors(k0['hA'+e].a,k0.becken.a).applyQuaternion(be.quaternion).add(be.position);d.set(f.x-d.x,f.y-d.y,f.z-d.z).applyQuaternion(iq);
  const L=kl(d.length(),.2,mx),a=Math.acos(kl((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1)),kn=PI-Math.acos(kl((l1*l1+l2*l2-L*L)/(2*l1*l2),-1,1))+sh-th,x=-(Math.atan2(d.z,-d.y)+a)+th;
  hA.quaternion.slerp(_q.setFromEuler(_e.set(x,0,Math.atan2(d.x,Math.hypot(d.y,d.z)))),k);hB.quaternion.slerp(_q.setFromEuler(_e.set(kn,0,0)),k);
  /* Sohle: Richtung und Neigung gelten in der Welt, nicht am Schienbein */
  _q3.copy(be.quaternion).multiply(hA.quaternion).multiply(hB.quaternion).invert();const fl=f.st*eb;_q.setFromEuler(_e.set(f.p+nz*fl,f.yaw,-nx*fl,'YXZ'));_e.order='XYZ';hC.quaternion.slerp(_q3.multiply(_q),k)}}
// Haltungen kommen nacheinander an: erst der Rumpf, dann Schulter, Ellbogen, Hand
export const FOLGE={lende:1.15,brust:1.05,vAL:.95,vAR:.95,vBL:.78,vBR:.78,vCL:.64,vCR:.64,kopf:.85};
