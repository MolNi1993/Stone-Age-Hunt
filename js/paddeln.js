// Schwimmhaltung von Biber und Otter (V15). Reine Haltung, kein Verhalten (uferwild.js): tier.js ruft sie nach dem Gang an Land.
import {T} from './kern.js';
const V=T.Vector3,PI=Math.PI;
// ---------- Haltung im Wasser: liegt ueber dem Gang an Land und blendet mit F.wa ein ----------
const _e=new T.Euler,_q=new T.Quaternion,_p=new V;
export function paddeln(T_,dt,{kurve=0}={}){
 const F=T_.fl;if(!F)return;const f=k=>1-Math.exp(-dt*k);F.wa=(F.wa??F.nass)+(F.nass-(F.wa??F.nass))*f(6);F.sl=(F.sl||0)+(F.schlaff-(F.sl||0))*f(2.6);F.ta=(F.ta||0)+((F.tauch||0)-(F.ta||0))*f(3);
 const wa=F.wa;if(wa<.004)return;const gr=T_.A.gr,B=T_.B,K=T_.kopf,otter=T_.wert.paddel<.8,S=Math.sin,leb=1-F.sl,v=Math.abs(T_.v),G=Math.min(1,v/(1.6*gr))*leb,ta=F.ta*leb;
 F.ph=((F.ph||0)+dt*leb*(.55+v/(gr*(otter?4.2:3.4))))%1;const P=F.ph*PI*2,P2=P*.5;
 const setz=(n,x,y=0,z=0)=>{const b=B[n];if(b)b.quaternion.slerp(_q.setFromEuler(_e.set(x,y,z)),wa)};
 // Der Otter schwingt den ganzen Leib auf und ab, wenn er taucht; der Biber liegt ruhig und tritt mit den Hinterfuessen
 const u=(otter?.06+.16*ta:.025)*G,ob=1-ta,kl_=T_.klatsch||0;
 _p.copy(T_.k0.becken.a);_p.y+=gr*(.012*S(T_.t*1.7)*ob+u*.25*S(P));B.becken.position.lerp(_p,wa);
 setz('becken',u*S(P)-.05*ob*leb,-kurve*.12,.03*S(P)*G);setz('lende',-u*1.4*S(P-.5),kurve*.16,0);setz('brust',u*.8*S(P-1.2)+.02*ob,kurve*.18,0);
 setz('hals1',-.16*ob*leb+K.pit*.25+F.sl*.2,K.yaw*.3+kurve*.1,0);setz('hals2',-.14*ob*leb+K.pit*.25,K.yaw*.35+kurve*.1,0);setz('kopf',.27*ob*leb-u*.6*S(P-1.2)+K.pit*.35+F.sl*.2,K.yaw*.35,0);
 setz('schw1',(otter?.20:.10)+u*1.6*S(P-1.8)+kl_*.9,-kurve*.3+(otter?.10:.05)*S(P2-.6)*G,0);setz('schw2',(otter?.18:.10)+u*2*S(P-2.6)+kl_*.5,-kurve*.35+(otter?.14:.07)*S(P2-1.4)*G,0);
 for(const[s,r]of[['L',1],['R',-1]]){const a=S(P+(r>0?0:PI*(1-ta))),b=Math.max(0,S(P+(r>0?0:PI*(1-ta))+1.5)),k=(.18+.32*G)*leb,vk=otter?1-ta*.8:.12;
  setz('hA'+s,.62+k*a+F.sl*.1,0,r*.10);setz('hB'+s,-.10+k*.7*b,0,0);setz('hC'+s,.45+k*.6*a,0,0);setz('hD'+s,.55+k*.9*a,0,0);
  if(otter){setz('vA'+s,.35+.55*ta-k*vk*a,0,r*.12);setz('vB'+s,-.35+.5*ta-k*vk*.6*b,0,0);setz('vC'+s,.2,0,0);setz('vD'+s,.5+k*vk*.6*a,0,0)}
  else{setz('vA'+s,.30,0,-r*.05);setz('vB'+s,-.95+.08*a*k,0,0);setz('vC'+s,.35,0,0);setz('vD'+s,.9,0,0)}}}
