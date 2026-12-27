// Jagdgefaehrte (Dako oder wer sonst mitkommt): folgt schraeg hinter dem Jaeger, duckt sich mit, schiesst mit und treibt ihm Herden zu
import {T} from './kern.js';import {WERTE} from './arten.js';import {Zahm} from './ki.js';import {Form,C,v3,teil,werkstoff,bogenForm} from './form.js';
const V=T.Vector3,kl=T.MathUtils.clamp,ss=T.MathUtils.smoothstep,zf=(a,b)=>a+Math.random()*(b-a),S_=Math.sin,C_=Math.cos,PI=Math.PI,dw=(a,b)=>{let d=(b-a)%(PI*2);if(d>PI)d-=PI*2;if(d<-PI)d+=PI*2;return d};
const OBEN=new V(0,1,0),_a=new V,_b=new V,_x=new V,_y=new V,_z=new V,_m=new T.Matrix4;
// ---- Bogen mit Sehne in der linken Hand ----
function bogen(Si,P){const S=Si.S,t=P.t;t.wa='bogen';if(t.w){t.w.visible=true;return}const m=t.w=teil(bogenForm(),P.bm=werkstoff(S.W,{bogen:1}),0,1,3);S.K.S.add(m);const f=new Form;f.rohr([v3(0,0,0),v3(0,1,0)],.0019,C.sehne,4,{seg:5,sub:1,deckel:0});const g=f.geo();P.sn=[1,-1].map(()=>{const q=teil(g,S.mat,0);m.add(q);return q});spann(Si,P,0)}
// Sehne und Biegung; gibt den Abstand der Nocke vom Griff zurueck
function spann(Si,P,z){const k=.50+z*.62;P.bm.uniforms.uBieg.value=k;const[y0,z0]=Si.S.J.spitze(k),nz=z0+z*.415;P.sn.forEach((s,i)=>{const d=_a.set(0,(i?-1:1)*y0,z0-nz),l=d.length();s.position.set(0,0,nz);s.quaternion.setFromUnitVectors(OBEN,d.divideScalar(l));s.scale.set(1,l,1)});return nz}
// ---- Anfang und Ende ----
export function komm(Si,P){if(P.zu==='fort'){P.t.weit=false;P.t.g.visible=true}P.folge=1;P.rede=0;P.neu=null;P.weg=null;P.fo={zu:'folge',t:0,s:Math.random()<.5?-1:1,lade:1,z:0,nach:0,v:0,w:null};P.t.sitzH=null;P.t.g.visible=true;P.t.posenTempo=9;P.gsehn=1;P.gruss=0;bogen(Si,P)}
export function heim(Si,P){if(!P.folge)return;const F=P.fo;if(F.h)F.h.von=null;F.zu='heim';F.w=null;F.t=0}
export function ende(Si,P,fern){const t=P.t,p=t.g.position,[lx,lz]=Si.S.W.lager;P.folge=0;P.fo=null;t.wq=null;t.wa=null;t.pol=null;if(t.w)t.w.visible=false;t.hoch=0;t.hocke=0;P.eile=1;if(fern){p.x=lx;p.z=lz+9.6}P.yaw=PI;P.neu=P.fest||Si.plan(P);P.pT=2;Si.los(P)}
// hinter den Jaeger stellen (nach Ortswechseln)
export function stell(Si,P){const J=Si.S.J,W=Si.S.W,p=P.t.g.position,eng=J.p.x>1200;for(let i=0;i<16;i++){const a=J.yaw+(P.fo?.s??1)*(.62+((i&1?1:-1)*(i>>1)*.33)),r=eng?1.4+(i>>2)*.7:i<10?4:7,x=J.p.x+S_(a)*r,z=J.p.z+C_(a)*r;if(W.hoehe(x,z)<-.4||W.normale(x,z).y<.8||!W.drin(x,z))continue;let ok=1;W.stamm(x,z,1,(tx,tz,tr)=>{if(Math.hypot(tx-x,tz-z)<tr+.4)ok=0});W.felsNah(x,z,4,f=>{if(Math.hypot(f.x-x,f.z-z)<f.r+.3)ok=0});if(ok){p.x=x;p.z=z;P.yaw=Math.atan2(J.p.x-x,J.p.z-z);return}}const r=eng?1:4;p.x=J.p.x+S_(J.yaw)*r;p.z=J.p.z+C_(J.yaw)*r;W.halte(p)}
// Auftrag: naechste Herde umgehen und auf den Jaeger zutreiben; gibt den Textschluessel zurueck
export function treibe(Si,P){const S=Si.S,J=S.J,F=P.fo;if(!P.folge||F.zu==='heim')return'treibAllein';if(F.zu==='treib')return'treibLaeuft';let b=null,bd=240,gross=null;for(const h of S.herden){const l=h.L.filter(w=>!w.tot&&!w.weg);if(!l.length)continue;const d=Math.hypot(h.mitte.x-J.p.x,h.mitte.z-J.p.z);if(!WERTE[h.art].treibbar){if(d<120)gross=h;continue}if(d>22&&d<bd){bd=d;b=h}}if(!b)return gross?'treibGefahr':'treibNix';F.zu='treib';F.h=b;F.ph=0;F.t=0;F.w=null;F.hg=null;F.rum=0;const m=b.mitte,p=P.t.g.position;F.dr=Math.sign(dw(Math.atan2(p.x-m.x,p.z-m.z),Math.atan2(m.x-J.p.x,m.z-J.p.z)))||1;return'treibGeht'}
// ---- Schuss ----
function frei(S,a,b,J){if(a.x>1200&&S.W.raum?.frei&&!S.W.raum.frei(a,b,.12))return false;const dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz)||1,ux=dx/L,uz=dz/L;const ab=(x,z)=>{const s=(x-a.x)*ux+(z-a.z)*uz;return s<.4||s>L?99:Math.abs((x-a.x)*uz-(z-a.z)*ux)};if(ab(J.x,J.z)<.85)return 0;let ok=true;for(let s=2;s<L&&ok;s+=4)S.W.stamm(a.x+ux*s,a.z+uz*s,2.6,(x,z,r)=>{if(ab(x,z)<r+.12)ok=false});return ok}
function waehle(Si,P){const S=Si.S,J=S.J,p=P.t.g.position,frisch=J.t-(J.letzt??-99)<12;let b=null,bw=0;for(const w of S.tiere){if(w.tot||w.weg||WERTE[w.art].gross&&!w.wund&&!(p.x>1200&&/angriff|schlag/.test(w.zu)))continue;const e=Math.hypot(w.p.x-p.x,w.p.z-p.z);if(e>46||e<2.5)continue;const boese=/angriff|sprung|kreisen|schleichen|drohen|aufrecht|schlag/.test(w.zu);if(!boese&&!w.wund&&!(w.alarm>1&&frisch))continue;const q=(boese?2:0)+(w.wund?1:0)+1-e/46;if(q>bw){const f=frei(S,p,w.p,J.p);if(f){bw=q;b=w}else if(f===0)P.fo.aus=1.1}}return b}
const V_=45;
function richtung(P,w,o){const z=w.T.punkt('brust',_b,.3),d=o.distanceTo(z),ti=d/V_*1.09;z.x+=S_(w.yaw)*w.v*ti;z.z+=C_(w.yaw)*w.v*ti;z.y+=4.905*ti*ti;return z.sub(o).normalize()}
function schiess(Si,P,w){const S=Si.S,o=P.hand.L.clone(),r=richtung(P,w,o).clone(),str=(P.fo.fest?.008:.014);r.x+=zf(-str,str);r.y+=zf(-str,str);r.z+=zf(-str,str);r.normalize();S.Ge.neu('pfeil',o.addScaledVector(r,-.58),r.multiplyScalar(V_),{schaden:P.fo.fest?30:23,von:P,partei:'clan',dako:1});S.ton.spiel('sehne',.7,P.hand.L,1.04);S.ton.spiel('pfeilflug',.25,P.hand.L)}
// Naechster Punkt auf dem Bogen um die Herde. Durch Furten und tiefes Wasser geht er, solange er vorankommt. Kommt er nicht vom Fleck
// (Felsen, Zelte, Ufer), geht er ein Stueck zur freien Seite, beim vierten Mal hintereinander andersherum um die Herde
function umgeh(W,p,m,b,R,F,seite,dt){
 const zx=m.x+S_(b)*R,zz=m.z+C_(b)*R,H=F.hg??={x:p.x,z:p.z,t:0,um:0,n:0,a:0,w:0,s:seite};
 if((H.t+=dt)>1){const v=Math.hypot(p.x-H.x,p.z-H.z);if(v<1.5){H.n++;H.um=1+.4*Math.min(4,H.n);H.s*=-1;H.w=0;if(H.n===4&&F.t<36){F.dr=-seite;F.rum=1}}else if(H.um<=0)H.n=0;H.x=p.x;H.z=p.z;H.t=0}
 if(H.um<=0)return[zx,zz];
 const a=Math.atan2(zx-p.x,zz-p.z);H.um-=dt;
 if((H.w-=dt)<=0){H.w=.3;const q=a+H.s*(1.1+.2*Math.min(3,H.n));H.a=Zahm.ausweg(W,p.x,p.z,q,4.5,{r:.32,tief:9,seite:H.s})??q+H.s*1.2}
 return[p.x+S_(H.a)*8,p.z+C_(H.a)*8]}
// ---- je Bild ----
export function folge(Si,P,dt){const S=Si.S,W=S.W,J=S.J,t=P.t,p=t.g.position,F=P.fo,C=S.K.C.position,[lx,lz]=W.lager;F.t+=dt;F.lade=Math.max(0,F.lade-dt);F.nach=Math.max(0,F.nach-dt);
 const pose={},H=P.H;P.nutz={};P.greif={};P.sitz=null;t.sitzH=null;const d=Math.hypot(J.p.x-p.x,J.p.z-p.z),hs=-S_(J.yaw),hc=-C_(J.yaw);let zx=null,zz=0,vm=0,duck=0;
 if(F.zu==='folge'){if(d>78||d>40&&S.friedlich||d>16&&J.p.x>1200){stell(Si,P);F.v=0}
  const sx=J.p.x-hs*2.5+C_(J.yaw)*F.s*1.9,sz=J.p.z-hc*2.5-S_(J.yaw)*F.s*1.9,e=Math.hypot(sx-p.x,sz-p.z);if(F.geht?e>.6:d>5.4||d<1.25||J.tempo>1&&e>2.4){F.geht=1;zx=sx;zz=sz;vm=d>15?7:d>8?Math.max(5,J.tempo+1):kl(J.tempo*1.02+e*.55,1.2,6.7)}else F.geht=0;
  if(F.aus>0){F.aus-=dt;zx=J.p.x+hs*.2+C_(J.yaw)*F.s*2.5;zz=J.p.z+hc*.2-S_(J.yaw)*F.s*2.5;vm=4.2}
  duck=J.hock>.5&&d<26?1:0;if(duck)vm=Math.min(vm,d>10?3.4:2.1)}
 else if(F.zu==='treib'){const h=F.h,m=h.mitte,l=h.L.filter(w=>!w.tot&&!w.weg);if(!l.length||F.t>80){h.von=null;F.zu='folge'}
  else if(!F.ph){const a=Math.atan2(p.x-m.x,p.z-m.z),z=Math.atan2(m.x-J.p.x,m.z-J.p.z),r=Math.hypot(p.x-m.x,p.z-m.z),da=dw(a,z),R=44;vm=7.3*(F.fest?1.15:1);if(Math.abs(da)<.20&&r<64){F.ph=1;F.t1=0;h.fa=undefined;Si.beiRuf?.(P,'treibLos')}else{let q=da;if(F.rum)q=F.dr>0?(da+PI*2)%(PI*2):-((PI*2-da)%(PI*2));else if(Math.abs(q)>2.6)q=Math.abs(q)*F.dr;const b=a+Math.sign(q)*Math.min(Math.abs(q),r>R*1.7?.9:.42);[zx,zz]=umgeh(W,p,m,b,R,F,Math.sign(q)||1,dt)}}
  else{F.t1+=dt;zx=m.x;zz=m.z;vm=6.6;if(F.t1<.1||h.von)h.von=p;if(F.t1<8)for(const w of l){w.alarm=Math.max(w.alarm,1.25);if(!/flucht|angriff/.test(w.zu)){w.fl=0;w.setz('flucht')}}if((F.kT=(F.kT||0)-dt)<0){F.kT=zf(.34,.52);S.ton.spiel('treffer_holz',1.1,p,zf(1.15,1.5))}if(F.t1>15||F.t1>2.5&&!h.von){h.von=null;F.zu='folge';F.lade=.6}}}
 else if(F.zu==='heim'){const innen=p.x>1200,o=innen?W.raum.aus:null;zx=innen?o.x:lx;zz=innen?o.z:lz+9.6;vm=3.4;const e=Math.hypot(zx-p.x,zz-p.z),fern=Math.hypot(C.x-p.x,C.z-p.z)>80||innen&&(e<2.4||F.t>12);/* aus der Hoehle geht es ungesehen heim */if(e<2.4||fern){ende(Si,P,fern);return}}
 // mitschiessen
 if(F.zu==='folge'&&!J.unter&&d<34){if(!F.w&&F.lade<=0&&(F.sT=(F.sT||0)-dt)<0){F.sT=.3;F.w=waehle(Si,P)}}
 let ziel=null;if(F.w){const w=F.w,e=Math.hypot(w.p.x-p.x,w.p.z-p.z);if(w.tot||w.weg||e>58||F.zu!=='folge')F.w=null;else{ziel=Math.atan2(w.p.x-p.x,w.p.z-p.z);zx=null;if(Math.abs(dw(P.yaw,ziel-1.02))<.5)F.z=Math.min(1,F.z+dt*1.15);if(F.z>=1){F.hz=(F.hz||0)+dt;if(F.hz>.22){if(frei(S,p,w.p,J.p)){schiess(Si,P,w);F.nach=.4;F.lade=zf(1.6,2.8)*(F.fest?.75:1);F.r0=ziel;F.w=null;F.z=0;F.hz=0}else if(F.hz>1.6){F.w=null;F.hz=0;F.lade=1}}}}}if(!F.w)F.z=Math.max(0,F.z-dt*4);
 const zielt=F.w||F.nach>0;
 // Bewegung mit Ausweichen
 let v=0;if(zx!==null&&vm>0){/* in der Hoehle um die Ecken */const um=p.x>1200&&W.raum?.weg?.(p,{x:zx,z:zz},.3);if(um){zx=um.x;zz=um.z}let ax=zx-p.x,az=zz-p.z;const e=Math.hypot(ax,az)||1;ax/=e;az/=e;const fx=S_(P.yaw),fz=C_(P.yaw),vor=1.1+F.v*.45;W.stamm(p.x+fx*vor*.6,p.z+fz*vor*.6,vor+.8,(x,z,r)=>{const ex=x-p.x,ez=z-p.z,l=Math.hypot(ex,ez)+.01;if((ex*ax+ez*az)/l<.1)return;const q=ex*az-ez*ax;if(Math.abs(q)<r+.55){const k=1.5*(1.3-Math.min(1.2,l/(vor+.8)))*(q>0?-1:1);ax+=az*k;az+=-ax*k*.6}});W.felsNah(p.x,p.z,7,q=>{if(q.r<.55)return;const ex=q.x-p.x,ez=q.z-p.z,l=Math.hypot(ex,ez)+.01;if(l<q.r+.6+vor*.7&&(ex*ax+ez*az)/l>0){const s=ex*az-ez*ax,k=1.1*(s>0?-1:1);ax+=az*k;az+=-ax*k*.6}});
  const a=Math.atan2(ax,az),dy=dw(P.yaw,a);P.yaw+=kl(dy,-dt*5.2,dt*5.2);v=vm*kl(1.3-Math.abs(dy)*.8,.10,1);if(F.zu!=='treib')v=Math.min(v,e*2.6+.2);const n=W.normale(p.x,p.z,_a);v*=kl(1-(n.x*S_(P.yaw)+n.z*C_(P.yaw))*-.5,.6,1.05)}
 else{const a=zielt?(ziel??F.r0)-1.02:F.zu==='folge'&&J.an?J.yaw+PI:P.yaw,dy=dw(P.yaw,a);if(zielt||Math.abs(dy)>.9||F.dreh){F.dreh=Math.abs(dy)>.12;P.yaw+=kl(dy,-dt*(zielt?6.5:2.6),dt*(zielt?6.5:2.6))}}
 const h=W.hoehe(p.x,p.z),nass=kl(-h/1.1,0,1);v*=1-.55*nass;F.v+=kl(v-F.v,-9*dt,6*dt);p.x+=S_(P.yaw)*F.v*dt;p.z+=C_(P.yaw)*F.v*dt;
 // nicht durch Staemme, Felsen und Zelte
 const aus=(x,z,R)=>{const ex=p.x-x,ez=p.z-z,l=Math.hypot(ex,ez);if(l<R&&l>1e-4){p.x=x+ex/l*R;p.z=z+ez/l*R}};W.stamm(p.x,p.z,2,(x,z,r)=>aus(x,z,r+.26));W.felsNah(p.x,p.z,6,q=>{if(q.r>.55)aus(q.x,q.z,q.r*.74+.24)});for(const q of W.sperren||[])aus(q[0],q[1],q[2]);if(J.an&&!J.schw)aus(J.p.x,J.p.z,.75);W.halte(p);
 // im tiefen Wasser bleibt der Oberkoerper oben
 t.hoch=Math.max(0,-1.08-W.hoehe(p.x,p.z));if(nass>.2&&F.v>.4&&(F.rT=(F.rT||0)-dt)<0){F.rT=.5;W.ring(p.x,p.z,.9);if(nass>.5)S.P.spritzer(p.x,0,p.z,.12)}
 // Haltung
 const ph=t.ph*PI*2;let blick=null;if(zielt){const z=ss(F.z,0,1),w=F.w,sr=1.43;_x.set(p.x,p.y+sr,p.z);const r=w?richtung(P,w,_x).clone():F.rl||new V(S_(ziel??F.r0),0,C_(ziel??F.r0));F.rl=r;const c=C_(P.yaw),s=S_(P.yaw),lx_=r.x*c-r.z*s,lz_=r.x*s+r.z*c,nz=spann(Si,P,z),a=F.nach>0?1:ss(F.z,0,.22);H.L.set(lx_*.60*a+.24*(1-a)+.02,(sr-.0)+r.y*.60*a-.42*(1-a),lz_*.60*a+.20*(1-a)+.06);if(F.nach>0)H.R.set(H.L.x-lx_*.72,H.L.y-r.y*.72+.02,H.L.z-lz_*.72);else H.R.set(H.L.x-lx_*nz,H.L.y-r.y*nz,H.L.z-lz_*nz);P.nutz.L=P.nutz.R=1;t.pol={R:ELB};pose.hAL=[-.14,0,.17];pose.hBL=[.10,0,0];pose.hAR=[.04,0,-.17];pose.hBR=[.12,0,0];pose.brust=[.02,.30,0];pose.lende=[.02,.14,0];F.a=a;blick=r;if(F.nach<=0&&z>.03)P.greif.R=['pfeil',[lx_,r.y,lz_]]}
 else{spann(Si,P,0);t.pol=null;F.rl=null;const l=F.v>3.2?1:0;H.L.set(.29+.02*l,.96+.10*l-(t.hocke||0)*.42,.17+(.05+.09*l)*S_(ph+PI)*Math.min(1,F.v));P.nutz.L=1;if(F.v<.2){pose.hAL=[-.04,0,.08];pose.hAR=[-.02,0,-.09];pose.brust=[.03,.12*S_(P.t0*.23),0];if(F.zu==='folge'&&J.an)blick=_z.set(-S_(J.yaw+.5*S_(P.t0*.17)),-.05,-C_(J.yaw+.5*S_(P.t0*.17))).clone()}}
 P.hocke=duck&&!zielt?.72:duck?.35:0;t.o={blick};P.v=F.v;t.v+=(F.v-t.v)*(1-Math.exp(-dt*9));t.pose=pose;t.hocke=(t.hocke||0)+(P.hocke-(t.hocke||0))*(1-Math.exp(-dt*5));t.hand.L=P.nutz.L?H.L:null;t.hand.R=P.nutz.R?H.R:null;t.g.rotation.y=P.yaw}
// Lage des Bogens: beim Zielen quer zum Pfeil, sonst schraeg getragen
export function lage(P){const F=P.fo,t=P.t;if(!F){t.wq=null;return}const q=t.wq??=new T.Quaternion;let r=F.rl,rolle=.16,k=F.a||0;if(!r||k<.02){const n=.62+(F.v>3?.35:0);r=_x.set(S_(P.yaw)*C_(n),-S_(n),C_(P.yaw)*C_(n));rolle=-.10}_z.copy(r).negate();_y.copy(OBEN).addScaledVector(r,-r.y).normalize();_x.crossVectors(_y,_z).normalize();_y.applyAxisAngle(r,rolle);_x.applyAxisAngle(r,rolle);const z=_q.setFromRotationMatrix(_m.makeBasis(_x,_y,_z));if(!F.wq0){F.wq0=1;q.copy(z)}else q.slerp(z,.35)}
const _q=new T.Quaternion,ELB=new V(-.75,.16,-.62);
