// Gang des Krokodils (V15): Bauch am Boden beim Sonnen, hochbeiniger Kreuzgang mit schlaengelndem Leib, im Wasser treibt der Schwanz.
// Reine Haltung wie flosser.js: tier.js ruft das statt der Beinrechnung, darum gilt es auch fuer Abbilder im Mehrspieler.
import {T} from './kern.js';import {lage5} from './flosser.js';
const V=T.Vector3,kl=T.MathUtils.clamp,S=Math.sin,PI=Math.PI,_a=new V,_q=new T.Quaternion;
export function echsengang(T_,dt,{blick=null,droh=0,kurve=0}={}){
 const A=T_.A,gr=A.gr,B=T_.B,k0=T_.k0,F=lage5(T_),f=k=>1-Math.exp(-dt*k),t=T_.t+=dt,v=Math.abs(T_.v);
 F.wa=(F.wa??F.nass)+(F.nass-(F.wa??F.nass))*f(4);F.sl=(F.sl||0)+(F.schlaff-(F.sl||0))*f(2.6);F.gr=(F.gr||0)+((F.griff||0)-(F.gr||0))*f(9);
 const wa=F.wa,la=1-wa,sl=F.sl,leb=1-sl,G=T_.geh=(T_.geh??0)+(Math.min(1,v/(.35*gr))*leb-(T_.geh??0))*f(6),lauf=kl((v-1.4)/2.4,0,1);
 // liegen oder stehen: beim Gehen hebt sich der Bauch
 F.st=(F.st||0)+(Math.min(1,G*1.4)*la*leb-(F.st||0))*f(5);const st=F.st,lg=la*(1-st);
 const land=v/(.92*gr),see=.10+v/(1.9*gr);T_.ph=(T_.ph+dt*leb*Math.min(2.6,land*la+see*wa))%1;const P=T_.ph*PI*2;
 T_.atem+=dt*.7*(1+.8*G);const at=S(T_.atem)*.010*leb;
 const zz=Math.max(0,T_.zuck);T_.zuck=Math.max(0,T_.zuck-dt*2.2);const fe=T_.fe,fv=T_.fv;
 if(fv[5]){let e=0;const n=Math.max(1,Math.ceil(dt*120)),h=dt/n;for(let q=0;q<n;q++)for(let i=0;i<5;i++){fv[i]+=(-fe[i]*150-fv[i]*13)*h;fe[i]+=fv[i]*h}for(let i=0;i<5;i++)e+=Math.abs(fe[i])+Math.abs(fv[i]);if(e<1e-3)fv[5]=0}
 // der ganze Leib schlaengelt: vorn wenig, hinten viel
 const a=(la*G*(.10+.05*lauf)+wa*leb*(.018+.075*G))*(1-F.gr*.6),b=la*G*(.17+.06*lauf)+wa*leb*(.05+.42*G),ruehr=S(t*.31)*.10*lg*leb;
 const be=B.becken;be.position.copy(k0.becken.a);be.position.x+=fe[0]*gr*.5;be.position.z+=fe[1]*gr*.5;be.position.y+=-(.118*lg+.05*sl*la)*gr+la*G*.012*gr*S(P*2)-zz*.03*gr;
 const rk=F.gr*S(t*5.2)*.34,gk=F.gr*S(t*8.5)*.16;
 be.rotation.set(fe[1]*.4-st*.015,a*S(P)-kurve*.12*wa,la*G*.045*S(P+.6)+fe[2]*.6+rk*.4);
 B.lende.rotation.set(0,-a*1.5*S(P-.25)+kurve*.16,-la*G*.05*S(P+.6)+rk*.25);B.brust.rotation.set(at*.3-F.gr*.05,-a*.35*S(P-.6)+kurve*.16+(fv[5]?fe[3]:0)+gk*.5,rk*.25);
 B.brust.scale.set(1+at*1.4,1+at,1);B.lende.scale.set(1+at*1.6,1+at*.8,1);
 B.schw1.rotation.set(la*(.02-.05*st),-b*S(P-.95)-kurve*.18+ruehr+sl*.12*F.seite,0);B.schw2.rotation.set(la*(.03+.05*st),-b*1.25*S(P-1.75)-kurve*.22+ruehr*1.4+sl*.18*F.seite,0);
 // Kopf: Blick nur ein Stueck weit, der Hals ist kurz und steif
 const K=T_.kopf;let zy=0,zp=0;if(blick){_a.copy(blick).applyQuaternion(_q.copy(T_.g.quaternion).invert());zy=kl(Math.atan2(_a.x,_a.z),-.6,.6);zp=kl(-Math.atan2(_a.y,Math.hypot(_a.x,_a.z)),-.22,.12)}zy-=a*.5*S(P-.8)/Math.max(.3,1);
 const kf=f(blick?3.6:1.8);K.yaw+=(zy*leb-K.yaw)*kf;K.pit+=(zp*leb-K.pit)*kf;K.nick=0;K.dr=(K.dr||0)+(droh*leb-(K.dr||0))*f(5);const D=K.dr*la,maul=kl((T_.maul||0)+sl*.05,0,1);
 F.ma=(F.ma||0)+(maul-(F.ma||0))*f(maul>(F.ma||0)?9:24);const m=F.ma;
 B.hals1.rotation.set(-D*.10-m*.07+K.pit*.3+st*.03,K.yaw*.4+gk,rk*.1);B.hals2.rotation.set(-D*.08-m*.09+K.pit*.3,K.yaw*.35+gk,rk*.1);B.kopf.rotation.set(D*.05-m*.22+K.pit*.4,K.yaw*.25+gk*.6,0);if(B.kiefer)B.kiefer.rotation.x=m*.62;
 // ---------- Beine ----------
 for(const[sn,r]of[['L',1],['R',-1]])for(const h of['v','h']){
  const o=B[h+'A'+sn],p=B[h+'B'+sn],q=B[h+'C'+sn],z=B[h+'D'+sn],u=((T_.ph+(r>0===(h==='v')?0:.5)+(h==='h'?.06:0))%1+1)%1,ste=.60,vor=u<ste?1-2*u/ste:-1+2*(u-ste)/(1-ste),he=u<ste?0:S((u-ste)/(1-ste)*PI),w=G*la*(.46+.16*lauf),
   an=wa*leb*(.35+.65*G),tr=wa*(1-G)*leb,pad=S(t*1.3+(r>0?0:1.7)+(h==='h'?.9:0))*.16*tr;
  o.rotation.set(0,-r*w*vor+r*(.95*an+pad),r*(he*w*.55+.24*lg-.22*tr-.10*an));
  p.rotation.set(0,-r*w*.35*vor+r*(h==='v'?.55:.15)*an,r*(he*w*.55+(h==='v'?.62:.50)*lg+.35*an));
  q.rotation.set(0,r*.2*an,-r*(he*w*.5+(h==='v'?.62:.55)*lg*.75-.3*an));z.rotation.set(he*w*.7,0,-r*(.10*lg))}
 for(const e of T_.b)e.boden=1;
 T_.g.updateMatrixWorld(true);T_.haltung(dt)}
