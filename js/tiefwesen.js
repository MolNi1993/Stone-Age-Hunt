// Wer in der Tiefe lebt: der Hoehlenloewe in seiner Mulde und der Fledermausschwarm unter der Kuppel des Doms (tiefe.js)
import {T,U,material} from './kern.js';import {lagen} from './welt.js';import {inTiefe} from './modus.js';
const V=T.Vector3,kl=(x,a,b)=>x<a?a:x>b?b:x,dw=(a,b)=>{let d=(b-a)%6.28318;if(d>Math.PI)d-=6.28318;if(d<-Math.PI)d+=6.28318;return d};
export const LEER_TAGE=6;       // so lange bleibt das Lager leer, wenn der Loewe erlegt wurde
const HELL=8,WEIT=30;           // so weit stoert ihn Fackelschein; so weit folgt er
const RUHE=/^(schacht|a1)$/;    // am Seil ist man vor ihm sicher

// ---------- Hoehlenloewe ----------
export class Hausloewe{
 // stand(): st.v5.tiefe
 constructor(S,Lb,stand){Object.assign(this,{S,Lb,stand,w:null})}
 get R(){return this.S.Orte.tiefe}
 lebt(){const b=this.stand().loewe;return !b||this.S.Uhr.tag-b>=LEER_TAGE}
 get mulde(){const[x,z]=this.R.plan.lager;return new V(x+this.R.mx,0,z+this.R.mz)}
 vergiss(){this.w=null}
 weg(){if(this.w){this.Lb.raus(this.w);this.S.herden=this.S.herden.filter(h=>h!==this.H);this.w=null}}
 setze(){
  const m=this.mulde,H=this.H=this.S.herde('loewe',1,m.x,m.z,{weit:.1}),w=this.w=H.L[0];if(!w)return;
  H.hoehle=m;H.schlaf=1;w.p.set(m.x,this.R.boden(m.x,m.z),m.z);w.yaw=w.zy=w.zyy=2.2;w.setz('schlafen');w.T.ruhe=1;w.bau=this;w.verhalten='inDerTiefe';w.inDerTiefe=drunten;
  w.heim=function(){this.herde.schlaf=1;this.alarm=0;this.setz('wandern')}}
 // alle halbe Sekunde: da: jemand ist unten
 selten(da){
  const{S}=this,w=this.w;if(S.gast)return;// ihn fuehrt der Gastgeber
  if(w&&!S.tiere.includes(w)){this.vergiss();return}
  if(w?.tot){if(!w.gezaehlt){w.gezaehlt=1;this.stand().loewe=S.Uhr.tag}if(!da&&this.stand().loewe!==S.Uhr.tag)this.weg();return}
  if(!da){if(w)this.weg();return}
  if(!w&&this.R?.fertig&&this.lebt()){const m=this.mulde;/* nie vor jemandes Augen */if([S.J,...S.gaeste||[]].every(q=>Math.hypot(q.p.x-m.x,q.p.z-m.z)>12))this.setze()}}
 bild(){
  const w=this.w,R=this.R;if(!w||!R)return;
  if(!w.tot||w.tau>0){R.schieb(w.p,.62);w.p.y+=(R.boden(w.p.x,w.p.z)-w.p.y)*.4}}}

// Verhalten unten, laeuft statt loewe(). this: das Wesen
function drunten(dt,d){
 const B=this.bau,{R,S}=B,H=this.herde,F=this.F,J=S.J,ich=F===J,da=inTiefe(F.p),sieht=da&&R.frei(this.p,F.p,.05),wund=this.leben<this.max*.18;
 if(this.zu==='schlafen'){
  this.vz=0;this.ziel=null;this.gv=0;this.v=0;this.ruhe=1;this.o.blick=null;this.o.droh=0;this.o.fressen=.26*kl(((this.T.ruhe||0)-.6)/.4,0,1);
  if(sieht&&(ich?S.fackel:F.mitspieler&&F.fackel)&&d<HELL&&!S.friedlich&&F.leben>0)this.alarm+=dt*(.04+.26*(1-d/HELL));else this.alarm=Math.max(0,this.alarm-dt*(d<9?.02:.14));
  if((this.atT=(this.atT||0)-dt)<0){this.atT=3.6;if(d<26)S.ton?.spiel('loewe_schlaf',.55,this.p,.94+.1*Math.random())}
  if(this.alarm>.62||this.wund||d<2.6&&J.laerm>.1&&ich){H.schlaf=0;this.o.fressen=0;this.setz('drohen');S.ton?.tier('loewe','droh',this.p)}
  return}
 if(this.zu==='drohen'){// steht auf, faucht: der letzte Augenblick, um zu gehen
  this.vz=0;this.gv=0;this.v=0;this.ziel=null;this.zy=Math.atan2(F.p.x-this.p.x,F.p.z-this.p.z);this.o.droh=1;this.o.blick=this.blickzu(F.p,1);this.T.maul=.3+.15*Math.sin(this.zt*6);
  if(this.zt>1.7||this.wund&&this.zt>.6){this.alarm=1;this.setz('schleichen');this.kt=2.5+3*Math.random()}return}
 const wo=R.raumBei(F.p.x,F.p.z),fern=!da||F.leben<=0||d>WEIT||RUHE.test(wo);
 // er laesst ab: wer weit fort oder am Seil ist, den jagt er nicht. Danach legt er sich wieder hin
 this.satt=fern&&!wund?(this.satt||0)+dt:0;
 if(this.satt>2.5||H.schlaf){
  H.schlaf=1;this.alarm=Math.min(this.alarm,.2);this.o.droh=0;this.o.blick=null;const m=H.hoehle,q=Math.hypot(m.x-this.p.x,m.z-this.p.z);
  if(q<1.3){this.setz('schlafen');this.wund=0;return}
  if(!fern&&(sieht&&d<11||this.wund&&d<14)){H.schlaf=0;this.satt=0;this.setz('drohen')}
  else{if(this.zu!=='wandern')this.setz('wandern');this.nah(new V(m.x,0,m.z),this.w.v[0]*1.1)}}
 else{
  // ohne freie Bahn springt er nicht
  if(this.zu==='schleichen'&&!sieht)this.zt=Math.min(this.zt,this.kt-.4,1);
  this.alarm=Math.max(this.alarm,.6);this.loewe(dt,d);
  // er umkreist seine Beute; steht dort Fels, geht er geradewegs auf sie zu und haelt Abstand
  if(this.ziel&&/schleichen|weichen/.test(this.zu)&&R.wand(this.ziel.x,this.ziel.z)<.6){if(this.zu==='schleichen'){if(sieht&&d<8.5){this.ziel=null;this.vz=0;this.zy=Math.atan2(F.p.x-this.p.x,F.p.z-this.p.z)}else this.ziel=F.p.clone()}
   else{const m=H.hoehle;this.ziel=m.clone()}}}
 if(this.ziel&&this.vz>0){const q=R.weg(this.p,this.ziel,.55,false);if(!q){this.ziel=null;this.vz=0;if(this.zu==='sprung')this.setz('schleichen')}else this.ziel=new V(q.x,0,q.z)}
 // Gehen und Drehen selbst, wie der Baer (hoehlenbaer.js)
 const eng=!R.frei(this.p,{x:this.p.x+Math.sin(this.yaw)*3.5,z:this.p.z+Math.cos(this.yaw)*3.5},.45),soll=Math.min(this.vz,eng?4.2:9);
 if(this.ziel)this.zy=Math.atan2(this.ziel.x-this.p.x,this.ziel.z-this.p.z);
 const quer=Math.abs(dw(this.yaw,this.zy)),k=soll*(d<4?1-.9*kl((quer-.5)/.8,0,1):1-.65*kl(quer-.4,0,1));
 this.gv=(this.gv||0)+kl(k-(this.gv||0),-9*dt,8*dt);this.vz=0;this.ziel=null;this.v=this.gv>.02?this.gv+6*dt:0}

// ---------- Fledermaeuse ----------
const N=84,DAUER=10.5,DURCH=.30;   // DURCH: in diesem Teil des Flugs sind sie beim Spieler
function maus(){
 // Rumpf und Kopf als Ringe, Ohren, dazu Fluegel aus Arm, drei Fingern und Haut mit eingezogenem Rand.
 // art: Abstand vom Leib mit Seite als Vorzeichen (0 = Leib), rippe: 1 auf Arm und Fingern, 0 mitten in der Haut
 const P=[],Nn=[],A=[],B=[],I=[],pt=(x,y,z,a=0,r=0,n=[0,1,0])=>{P.push(x,y,z);Nn.push(...n);A.push(a);B.push(r);return P.length/3-1},f=(...i)=>I.push(...i);
 const RI=[[-.052,.002,.002],[-.040,.012,.002],[-.015,.0175,.002],[.012,.0165,.004],[.026,.0115,.007],[.036,.0135,.010],[.047,.0100,.009],[.056,.0050,.006],[.060,.0008,.005]],SE=7;
 RI.forEach(([z,r,y],k)=>{for(let i=0;i<=SE;i++){const w=i/SE*6.2832;pt(Math.cos(w)*r,y+Math.sin(w)*r*.92,z,0,0,[Math.cos(w),Math.sin(w),k>6?.6:k<2?-.6:0]);if(k&&i){const q=P.length/3-1,p=q-SE-1;f(p-1,p,q,p-1,q,q-1)}}});
 for(const s of[-1,1]){const o=[pt(s*.003,.018,.036,0,0,[0,.3,1]),pt(s*.013,.014,.034,0,0,[s*.6,.2,.8]),pt(s*.0125,.040,.030,0,0,[s*.3,.3,.9])];f(...o);
  const q=(x,z,r=1,y=0)=>pt(s*x,y,z,s*x,r),S=q(.011,.018,1,.006),E=q(.050,-.004,1,.004),W=q(.082,.044,1,.006),D=q(.088,.058),K_=q(.150,.040),t3=q(.208,-.012),a1=q(.163,-.036,0),t4=q(.150,-.076),a2=q(.112,-.056,0),t5=q(.088,-.086),a3=q(.046,-.050,0),F=q(.012,-.050,.6),M=q(.118,.012,0),H=q(.092,-.020,0);
  f(S,W,E,W,D,K_,W,K_,t3,W,t3,M,M,t3,a1,M,a1,t4,W,M,t4,W,t4,H,H,t4,a2,H,a2,t5,W,H,t5,W,t5,E,E,t5,a3,E,a3,F,E,F,S)}
 const g=new T.BufferGeometry,F=(n,a,k)=>g.setAttribute(n,new T.Float32BufferAttribute(a,k));F('position',P,3);F('normal',Nn,3);F('art',A,1);F('rippe',B,1);g.setIndex(I);return g}
const haut=()=>material({name:'fledermaus',side:T.DoubleSide,v:`attribute float art,rippe;attribute vec2 lage;varying vec3 vP,vN;varying vec2 vA;
void main(){vec3 p=position,n=normal;vA=vec2(abs(art),rippe);
 if(vA.x>0.){/* Oberarm schlaegt, die Hand zieht nach; im Schlaf liegt die Hand zurueckgefaltet am Leib */
  float s=sign(art),t=uZeit*(33.+7.*lage.x)+lage.x*40.,w=mix(-1.15,.15+.85*sin(t),lage.y),h=mix(-2.75,-.12+.55*sin(t-1.15),lage.y),a=vA.x-.010,i=min(a,.072),o=max(a-.072,0.);
  float g=mix(.6,1.,lage.y);p.x=s*(.010+g*(i*cos(w)+o*cos(w+h)));p.y+=g*(i*sin(w)+o*sin(w+h));float q=o>0.?w+h:w;n=vec3(-s*sin(q),cos(q),0.);}
 vec4 e=modelMatrix*instanceMatrix*vec4(p,1.);vP=e.xyz;vN=normalize(mat3(instanceMatrix)*n);gl_Position=projectionMatrix*viewMatrix*e;}`,
 f:`varying vec3 vP,vN;varying vec2 vA;void main(){if(uPass>.5){gl_FragColor=vec4(1.);return;}vec3 n=normalize(vN),V=normalize(cameraPosition-vP);if(dot(n,V)<0.)n=-n;
 float h=step(.001,vA.x),r=h*smoothstep(.86,.97,vA.y);/* Fell am Leib, duenne Haut, Knochen darin */
 vec3 alb=mix(vec3(.060,.042,.030)*(.8+.5*sat(n.y)),mix(vec3(.020,.015,.014),vec3(.046,.033,.028),r),h);
 gl_FragColor=vec4(nebel(alb/PI*umgebung(n)+feuer(vP,n,alb)+feuer(vP,-n,vec3(.022,.0085,.005))*h*(1.-.75*r),vP),1.);}`});
const _m=new T.Matrix4,_q=new T.Quaternion,_p=new V,_z=new V,_x=new V,_y=new V,_s=new V(1,1,1),_o=new V(0,1,0);
export class Schwarm{
 constructor(S,R){
  this.S=S;this.R=R;this.t=-1;this.ruht=0;const g=maus(),L=this.lage=new T.InstancedBufferAttribute(new Float32Array(N*2),2);g.setAttribute('lage',L);
  const M=this.M=lagen(new T.InstancedMesh(g,haut(),N),0,3);M.frustumCulled=false;
  // Schlafplatz: die Decke der Kuppel
  this.L=[];let i=0;while(this.L.length<N&&i++<900){const a=i*2.399,q=.12*Math.sqrt(i)*1.05,x=R.mx+41+Math.cos(a)*q,z=R.mz-.6+Math.sin(a)*q,y=R.decke(x,z);if(!(y>R.my+3))continue;this.L.push({p:new V(x,y-.05,z),v:new V,h:new V(x,y-.05,z),s:i*.37%1,a:i*1.7,k:.8+(i*7%10)*.045})}
  M.count=this.L.length;this.haenge();this.mitte=new V(R.mx+41,R.my+6,R.mz-.6);R.G.add(M)}
 haenge(){this.L.forEach((b,i)=>{b.p.copy(b.h);b.v.set(0,0,0);_m.compose(b.p,_q.setFromEuler(new T.Euler(-1.5708,b.a,0,'YXZ')),_s.setScalar(b.k));this.M.setMatrixAt(i,_m);this.lage.setXY(i,b.s,0)});this.M.instanceMatrix.needsUpdate=true;this.lage.needsUpdate=true}
 // aufgescheucht: sie stuerzen herab, am Spieler vorbei, und kehren zurueck
 los(){if(this.t>=0||this.ruht>0)return false;this.t=0;this.da=0;this.S.ton?.spiel('fledermaus',.9,this.mitte);return true}
 get fliegt(){return this.t>=0}
 // beiDir(): einmal, wenn der Schwarm den Spieler erreicht
 bild(dt,beiDir){
  if(this.t<0){this.ruht=Math.max(0,this.ruht-dt);return}
  const{S,R}=this,J=S.J,u=(this.t+=dt)/DAUER;
  if(u>=1){this.t=-1;this.ruht=150;this.haenge();return}
  const e=J.auge(_z),nah=u>DURCH*.55&&u<DURCH*1.5;let am=0;
  this.L.forEach((b,i)=>{
   const los=kl(u*9-b.s*1.1,0,1),heim=kl((u-.74-b.s*.12)/.12,0,1),T_=this.t*2.1+b.a;
   // Ziel: erst die Koepfe, dann eine weite Runde unter der Kuppel, dann der eigene Platz
   if(heim>0)_x.copy(b.h);else if(u<DURCH*1.25)_x.set(e.x+Math.sin(T_)*1.1,e.y+.15+.7*Math.sin(T_*1.3+b.s*9),e.z+Math.cos(T_*1.1)*1.1);
   else _x.set(this.mitte.x+Math.cos(this.t*1.5+b.s*2.4)*(3.6+2.2*b.s),this.mitte.y-1.2+1.6*Math.sin(T_*.7),this.mitte.z+Math.sin(this.t*1.5+b.s*2.4)*(3.6+2.2*b.s));
   _y.copy(_x).sub(b.p);const l=_y.length()||1;_y.multiplyScalar(Math.min(heim>0?5.5:8.5,l*3)/l);_y.x+=Math.sin(T_*3.1)*1.9*(1-heim);_y.y+=Math.sin(T_*4.3)*1.5*(1-heim);_y.z+=Math.cos(T_*2.7)*1.9*(1-heim);
   b.v.lerp(_y,1-Math.exp(-dt*(heim>0?7:4.5)));if(los<=0)b.v.set(0,0,0);b.p.addScaledVector(b.v,dt);
   // nicht durch den Fels; nicht mitten durchs Gesicht
   if(heim<.5){const x=b.p.x-R.mx,y=b.p.y-R.my,z=b.p.z-R.mz,f=R.fels(x,y,z);if(f>-.25){const gx=R.fels(x+.1,y,z)-f,gy=R.fels(x,y+.1,z)-f,gz=R.fels(x,y,z+.1)-f,n=Math.hypot(gx,gy,gz)||1,w=(f+.26)/n;b.p.x-=gx*w;b.p.y-=gy*w;b.p.z-=gz*w}
    _y.copy(b.p).sub(S.K.C.position);const c=_y.length();if(c<.55)b.p.addScaledVector(_y,(.55-c)/(c||1))}
   if(nah&&b.p.distanceToSquared(e)<3.2)am++;
   const ruht=heim>=1&&b.p.distanceTo(b.h)<.12;if(ruht){b.p.copy(b.h);b.v.set(0,0,0)}
   const v=b.v.length();if(v>.4&&los>0){_z.copy(b.v).divideScalar(v);_x.crossVectors(_o,_z).normalize();_y.crossVectors(_z,_x);_m.makeBasis(_x,_y,_z);_m.scale(_s.setScalar(b.k)).setPosition(b.p);this.lage.setXY(i,b.s,1)}
   else{_m.compose(b.p,_q.setFromEuler(new T.Euler(-1.5708,b.a,0,'YXZ')),_s.setScalar(b.k));this.lage.setXY(i,b.s,0)}
   J.auge(_z);this.M.setMatrixAt(i,_m)});
  this.M.instanceMatrix.needsUpdate=true;this.lage.needsUpdate=true;
  if(am>7&&!this.da){this.da=1;beiDir?.()}}}
