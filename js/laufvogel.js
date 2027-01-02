// Gang des Strausses (V15): Zweibeiner auf dem Skelett der Vierbeiner. Die Hinterbeine laufen, die Vorderbeinknochen sind Fluegel.
// Reine Haltung wie echse.js: tier.js ruft das statt der Vierbeinerrechnung, darum gilt es auch fuer Abbilder im Mehrspieler.
import {T} from './kern.js';import {tritt,richte,fuss} from './tritt.js';
const V=T.Vector3,kl=T.MathUtils.clamp,ss=T.MathUtils.smoothstep,S=Math.sin,C=Math.cos,PI=Math.PI,_a=new V,_b=new V,_q=new T.Quaternion;
export function laufvogel(T_,dt,W,{fressen=0,blick=null,droh=0,kurve=0}={}){
 /* V22: nah bleiben die Fuesse am Boden haften (tritt.js), der Leib legt sich in die Kurve und nickt beim Anlaufen und Bremsen */const z_=tritt(T_,dt);if(z_)kurve=0;
 const A=T_.A,gr=A.gr,B=T_.B,k0=T_.k0,t=T_.t+=dt,v=Math.abs(T_.v),f=k=>1-Math.exp(-dt*k),F=T_.lv??={r:0,ru:0,sp:0};
 const fr=v/Math.sqrt(9.81*gr*.8);F.r+=(ss(fr,.55,1.05)-F.r)*f(5);const r=F.r,G=T_.geh=(T_.geh??0)+(Math.min(1,v/(.25*gr))-(T_.geh??0))*f(7);
 F.ru+=((T_.ruhe||0)-F.ru)*f(2);const ru=F.ru;
 // Schritt: Weg des Fusses am Boden und Anteil der Standzeit; im Lauf schweben beide Beine
 const step=gr*((1-r)*(.34+.30*Math.min(1,fr/.5))+r*(.80+.16*Math.min(1.2,fr-.8))),bod=(1-r)*.62+r*.31;
 T_.ph=((T_.ph+dt*(T_.v||0)*bod/Math.max(.05,step))%1+1)%1;const P=T_.ph*2*PI;T_.atem+=dt*(1.1+v*.22);const at=S(T_.atem)*.012;
 // Tritt nach vorn: ein Bein hoch vor die Brust und wieder hinunter
 const tq=T_.tritt||0;T_.tritt=Math.max(0,tq-dt*1.9);const tr=tq>0?S(PI*Math.pow(1-tq,.7)):0;
 const K=T_.kopf,zz=Math.max(0,T_.zuck);T_.zuck=Math.max(0,T_.zuck-dt*2.2);const fe=T_.fe,fv=T_.fv;
 if(fv[5]!==0){let e=0;const n=Math.max(1,Math.ceil(dt*120)),h=dt/n;for(let q=0;q<n;q++)for(let i=0;i<5;i++){fv[i]+=(-fe[i]*(i===4?70:150)-fv[i]*(i===4?11:13))*h;fe[i]+=fv[i]*h}for(let i=0;i<5;i++)e+=Math.abs(fe[i])+Math.abs(fv[i]);if(e<1e-3)fv[5]=0}
 let zy=0,zp=0;if(blick){_a.copy(blick).applyQuaternion(_q.copy(T_.g.quaternion).invert());zy=kl(Math.atan2(_a.x,_a.z),-1.7,1.7);zp=kl(-Math.atan2(_a.y,Math.hypot(_a.x,_a.z)),-.4,.5)}else zy=(S(t*.37)*.5+S(t*.83)*.2)*(1-r)*(1-K.nick)+kurve*.5+(z_?z_.k[0]*.8:0);
 K.yaw+=(zy-K.yaw)*f(blick?6:2.4);K.pit+=(zp-K.pit)*f(5);K.nick+=(fressen-K.nick)*f(2);K.dr=(K.dr||0)+(droh-(K.dr||0))*f(4);const N=K.nick,D=K.dr,sch=T_.schwach||0;
 // Rumpf: federt im Lauf, wiegt im Gehen; beim Picken kippt er vor und die Beine geben nach
 const lahm=T_.lahm?((T_.b[(T_.lahm-1)%2+2]?.boden?1:0)*G):0;
 const hub=G*((1-r)*C(P*2)*.012+r*S(P*2+2.4)*.030)*gr-N*.085*gr-ru*.50*gr-zz*.05*gr-Math.max(0,fe[4])*gr-sch*.10*gr-lahm*.05*gr-r*.03*gr+tr*.02*gr;
 const nick=N*.36+r*G*.05+S(zz*9)*zz*.05+fe[1]*.6-D*.06-tr*.20+(z_?z_.n:0),roll=G*(1-r)*S(P)*.035+fe[2]-sch*.12*S(t*4.6)+kurve*.10*r+(z_?z_.l*1.2:0);
 const be=B.becken;be.position.copy(k0.becken.a);be.position.x+=fe[0]*gr;be.position.z+=fe[1]*gr+N*.02*gr;be.position.y+=hub;be.rotation.set(nick,G*S(P)*.03*(1-r)-kurve*.08,roll);
 if(z_)kurve=kl(-z_.k[1]*1.2,-.6,.6);/* Brust, Fluegel und Hals folgen der Drehung */B.lende.rotation.set(0,-kurve*.05,-roll*.4);B.brust.rotation.set(at,-kurve*.08+(fv[5]?fe[3]:0),0);B.brust.scale.set(1+at*1.4,1+at*.4,1);B.lende.scale.set(1+at,1+at*.4,1);
 // Hals: haelt den Kopf ruhig, ruckt im Gehen, streckt sich im Lauf vor; beim Picken bis zum Boden
 const ruck=G*(1-r)*S(P*2+.6)*.07,pick=N>.6?Math.max(0,S(t*2.6))*.10:0,w=S(t*.7)*.03;
 B.hals1.rotation.set(N*(1.42-pick)+r*G*.20-nick*(1-N)*.6+ruck+w-D*.22+sch*.5-ru*.10,K.yaw*.22,S(t*.5)*.02);
 B.hals2.rotation.set(N*(.78+pick)-r*G*.10-ruck*1.4-w*1.6-D*.10+K.pit*.25*(1-N)+sch*.3,K.yaw*.30*(1-N*.7),0);
 B.kopf.rotation.set(-N*(.92-pick*.6)-r*G*.12-nick*(1-N)*.4+ruck*.5+w*.6+D*.26+K.pit*.6*(1-N),K.yaw*.48,-K.yaw*.06);
 B.kiefer.rotation.x=Math.max(T_.maul||0,D*(.25+.12*S(t*9)),N>.6?Math.max(0,S(t*7.8))*.12:0);for(const s of['L','R'])B['ohr'+s]?.rotation.set(0,0,0);
 B.schw1.rotation.set(.10*r*G+D*.35+S(t*1.3)*.03,S(t*.9)*.05+S(P)*.06*G,0);B.schw2.rotation.set(D*.2,S(t*.9-.7)*.07,0);
 // Fluegel: liegen an, im schnellen Lauf und in Kurven zum Steuern halb offen, beim Drohen ausgebreitet und zitternd
 F.sp+=((Math.max(D,r*.28*G,zz*.7))-F.sp)*f(5);
 for(const[s,q]of[['L',1],['R',-1]]){const o=kl(F.sp+q*kurve*.55*r,0,1),z=D*S(t*23+q)*.02+r*G*S(P*2+q)*.05;
  B['vA'+s].rotation.set(o*.42+z,-q*o*1.15,-q*o*.18);B['vB'+s].rotation.set(o*.05,-q*o*.30+q*o*.2,0);B['vC'+s].rotation.set(-o*.12+z*1.5,q*o*.22,0);B['vD'+s].rotation.set(-o*.05,0,0)}
 // ---------- Beine ----------
 T_.g.updateMatrixWorld(true);if(z_){richte(T_,z_);z_.G=1}const e5=T_.g.matrixWorld.elements[5];let tief=0;
 for(let i=0;i<4;i++){const b=T_.b[i];if(b.w!=='h'){b.boden=1;continue}
  const p=((T_.ph+(b.s==='L'?0:.5))%1+1)%1,J=b.J;let st=p<bod||G<.05,dz,dy=0,beug=0;
  if(p<bod)dz=step*(.5-p/bod);else{const u=(p-bod)/(1-bod),e=u*u*(3-2*u);dz=step*(-.5+e);dy=Math.pow(S(PI*Math.pow(u,.85)),1.1)*gr*(.15*(1-r)+.40*r);beug=S(PI*u)}
  if(T_.lahm&&(T_.lahm-1)%2===(b.s==='L'?0:1))dz*=.6;
  let GG=G;if(z_){const o=fuss(T_,z_,i,J[3],p,bod,step,1-.35*r*G,.03*gr*r*G,gr*(.15*(1-r)+.40*r),dt);st=o.st;beug=o.beug;dy=o.hub;GG=1;_a.set(o.x,J[3].y+o.hub,o.z)}else
  _a.set(J[3].x*(1-.35*r*G),J[3].y+dy*G,J[3].z+dz*G+.03*gr*r*G);_b.copy(_a).applyMatrix4(T_.g.matrixWorld);
  const lift=W?kl((W.hoehe(_b.x,_b.z)-_b.y)/e5+_a.y,-.35*gr,.35*gr):0;b.hb=(b.hb??lift)+(lift-(b.hb??lift))*f(14);_a.y+=b.hb;
  if(tr>0&&b.s==='R'){_a.y+=(.78*gr-_a.y)*tr;_a.z+=(.62*gr-_a.z)*tr;b.boden=0}
  if(ru>.01){_a.x+=J[3].x*.2*ru;_a.z+=.20*gr*ru}
  const z=T_.bein(b,_a,Math.max(beug*GG*(.7+.5*r),tr*(b.s==='R'?.5:0)),0,0,dy*GG+tr*(b.s==='R'?.5:0)*gr,ru>.3?0:G);if((st||G<.2)&&z>tief)tief=z;b.boden=st?1:0;b.last=(b.last??1)+((st?1:0)-(b.last??1))*f(14)}
 T_.sink=(T_.sink||0)+(Math.min(.14*gr,tief)-(T_.sink||0))*f(10);be.position.y-=T_.sink*.9;
 T_.haltung(dt)}
