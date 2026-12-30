// Wie ein Boot faehrt: Stroemung, Paddel, Segel, Wellen, Ufer und Steine. Gilt fuer eigene und fremde Boote. Modelle: bootform.js
// Der Bug zeigt nach (sin yaw, cos yaw), steuerbord ist (cos yaw, -sin yaw) im Bild links vom Bug aus gesehen; p.y ist die Wasserlinie des Rumpfs.
import {T,U} from './kern.js';import {see} from './see.js';import {Bootbild} from './bootform.js';
const kl=T.MathUtils.clamp,hyp=Math.hypot,PI=Math.PI,mi=(a,b,t)=>a+(b-a)*t,sm=(x,a,b)=>{const t=kl((x-a)/(b-a),0,1);return t*t*(3-2*t)};
// L, B halbe Laenge und Breite; tief Tiefgang; v Tempo (ruhig, kraeftig); kl, kq Widerstand laengs und quer; w Drehen; feder Rollen
// sitz: Plaetze [quer, laengs, Art], der erste gehoert dem, der steuert. deck: Hoehe des Bodens ueber der Wasserlinie, sitzH: so hoch darueber sitzt man
export const BOOT={
 floss:{L:2.15,B:1.06,tief:.17,v:[2.5,3.4],kl:.17,kq:[.9,.8],w:.46,wd:1.5,feder:[34,7],deck:.105,platz:4,wolf:[.42,.55],
  sitz:[[0,-1.32,'steh'],[-.74,-.62,'steh'],[.74,-.20,'steh'],[-.62,1.12,'hock']],kreis:[[-1.12,1.04],[0,1.04],[1.12,1.04]],wasser:[2.10,1.03,0]},
 einbaum:{L:2.92,B:.41,tief:.21,v:[3.9,5.4],kl:.11,kq:[1.5,1.8],w:.86,wd:1.8,feder:[15,2.3],deck:-.085,sitzH:.30,platz:3,wolf:null,
  sitz:[[0,-1.72,'sitz'],[0,.55,'sitz'],[0,-.60,'sitz']],kreis:[[-2.5,.24],[-1.5,.38],[-.5,.42],[.5,.42],[1.5,.38],[2.5,.24]],wasser:[2.50,.355,1]},
 // Haut auf Gerippe: leicht, schnell, fuer einen allein. ruder: Doppelpaddel
 kajak:{L:2.55,B:.30,tief:.115,v:[4.6,6.4],kl:.085,kq:[1.5,1.9],w:1.12,wd:2.1,feder:[14,2.7],deck:-.070,sitzH:.12,platz:1,wolf:null,ruder:'doppel',
  sitz:[[0,-.34,'lang']],kreis:[[-2.2,.13],[-1.1,.26],[0,.30],[1.1,.26],[2.2,.13]],wasser:[2.05,.235,1]}};
export const flotte=[];
const _u=[0,0];
export class Boot{
 constructor(S,art,x,z,yaw,o={}){this.S=S;this.art=art;this.A=BOOT[art];this.p=new T.Vector3(x,0,z);this.v=new T.Vector3;this.yaw=yaw;this.w=0;this.nick=this.roll=this.rv=0;this.y=null;this.segel=o.segel||0;this.auf=0;this.hiss=0;this.bauch=this.rah=this.flatter=0;this.grund=0;this.stoss=0;this.t=Math.random()*9;this.um=0;this.spurW=0;this.vl=0;this.bild=null;flotte.push(this);this.lage(1)}
 weg(){const i=flotte.indexOf(this);if(i>=0)flotte.splice(i,1);this.bild?.weg();this.bild=null}
 zeige(an){if(an&&!this.bild){this.bild=new Bootbild(this.S,this.art,{segel:this.segel});this.stelle()}else if(!an&&this.bild){this.bild.weg();this.bild=null}}
 mast(){this.segel=1;this.bild?.mast()}
 // Ort im Boot (quer, laengs, hoch) in die Welt
 ort(a,b,h=0,o=new T.Vector3){const s=Math.sin(this.yaw),c=Math.cos(this.yaw),y=this.y+h+Math.sin(this.nick)*b+Math.sin(this.roll)*a;return o.set(this.p.x+a*c+b*s-Math.sin(this.roll)*h*c,y,this.p.z-a*s+b*c+Math.sin(this.roll)*h*s)}
 // Ort der Welt im Boot: [quer, laengs]
 innen(x,z){const s=Math.sin(this.yaw),c=Math.cos(this.yaw),u=x-this.p.x,v=z-this.p.z;return[u*c-v*s,u*s+v*c]}
 abstand(x,z){const[a,b]=this.innen(x,z);return hyp(Math.max(0,Math.abs(a)-this.A.B),Math.max(0,Math.abs(b)-this.A.L))}
 // Hoehe und Neigung aus fuenf Punkten: Wasser samt Welle, am Ufer der Grund
 lage(gleich,dt=0){
  const W=this.S.W,A=this.A,s=Math.sin(this.yaw),c=Math.cos(this.yaw),Q=W.pegel||0,p=this.p,lb=A.L*.72,qb=A.B*.9,Y=this._Y??=[0,0,0,0,0],G=this._G??=[0,0,0,0,0];let pen=0;
  for(let i=0;i<5;i++){const a=i===3?qb:i===4?-qb:0,b=i===1?lb:i===2?-lb:0,x=p.x+a*c+b*s,z=p.z-a*s+b*c,g=W.hoehe(x,z),w=Q+W.welle(x,z),e=g+A.tief-w;G[i]=g;Y[i]=w+Math.max(0,e);if(e>pen)pen=e}
  this.pen=pen;this.tiefe=Q-G[0];
  // Gefaelle des Grunds: wohin es tiefer wird
  this.gl=(G[1]-G[2])/(2*lb);this.gq=(G[3]-G[4])/(2*qb);
  const y=(Y[0]*2+Y[1]+Y[2]+Y[3]+Y[4])/6,nick=Math.atan2(Y[1]-Y[2],2*lb),roll=Math.atan2(Y[3]-Y[4],2*qb);
  if(gleich){this.y=y;this.nick=nick;this.roll=roll;this.p.y=y;return}
  this.y+=(y-this.y)*(1-Math.exp(-dt*8));this.p.y=this.y;this.nick+=(nick+(this.gib||0)*.012-this.nick)*(1-Math.exp(-dt*5));
  const[f,d]=A.feder,fest=pen>.04?3:1;this.rv+=((roll+(this.lehn||0)-this.roll)*f*fest-this.rv*d*fest)*dt;this.roll+=this.rv*dt}
 // schub -1..1, lenk -1 links .. 1 rechts, hetz, leute: wer mitpaddelt, puls: Takt der Schlaege (Mittel 1)
 schritt(dt,{schub=0,lenk=0,hetz=0,leute=0,puls=1,rast=0}={}){
  const W=this.S.W,A=this.A,p=this.p,v=this.v;this.t+=dt;const s=Math.sin(this.yaw),c=Math.cos(this.yaw);
  W.strom(p.x,p.z,_u);if(this.pen>.02||rast)_u[0]=_u[1]=0;const rx=v.x-_u[0],rz=v.z-_u[1];let l=rx*s+rz*c,q=rx*c-rz*s;const v0=A.v[hetz?1:0]*(1+.08*leute)*(this.um?.25:1),seicht=this.pen>.02?1-.55*Math.min(1,this.pen/.25):1;
  let al=(schub<0?.45:1)*schub*A.kl*v0*v0*(.4+.6*puls)*seicht-A.kl*l*Math.abs(l)-.05*l,aq=-A.kq[0]*q-A.kq[1]*q*Math.abs(q);
  // Segel: ein Rahsegel zieht mit dem Wind und bis knapp vor halben Wind
  this.auf+=kl(this.hiss-this.auf,-dt*.9,dt*.6);const w=U.uWind.value,wl=hyp(w.x,w.y)||1,ws=2.5+6*see.stark,wx=w.x/wl*ws-v.x,wz=w.y/wl*ws-v.z,am=hyp(wx,wz),wl_=wx*s+wz*c,wq=wx*c-wz*s,ca=wl_/(am||1);
  if(this.auf>.01){const zug=sm(ca,-.12,.5)*(.4+.6*Math.max(0,ca));this.bauch+=(zug*kl(am/6,.35,1)-this.bauch)*(1-Math.exp(-dt*2.5));this.flatter+=((1-sm(ca,-.15,.2))-this.flatter)*(1-Math.exp(-dt*3));this.rah+=(kl(Math.atan2(wq,wl_)*.5,-.75,.75)-this.rah)*(1-Math.exp(-dt*1.6));
   if(this.pen<.05){al+=.040*am*am*zug*this.auf*(1-sm(l,4.4,5.4))-(wl_<0?.006*am*am*this.auf:0);aq+=wq*Math.abs(wq)*.004*this.auf}}
  else this.bauch=this.flatter=0;
  if(!rast){al+=wl_*.012;aq+=wq*.02}
  l+=al*dt;q+=aq*dt;this.gib=al;
  // Grund: bergauf haelt er fest, bergab gibt er nach. Ohne Schub bleibt das Boot liegen
  if(this.pen>.015){const e=Math.min(1,this.pen/.2),halt=(bergauf,zieht)=>Math.exp(-dt*(bergauf?4+34*e:zieht?.8+1.2*e:3+9*e));l*=halt(l*this.gl>0,Math.abs(schub)>.1);q*=halt(q*this.gq>0,0);if(this.pen>.45){l*=Math.exp(-dt*20)*(l*this.gl>0?0:1)}}
  this.w+=(-lenk*A.w*A.wd*(.5+.5*Math.min(1,Math.abs(l)/1.4))*(.5+.5*puls)*(this.pen>.1?.45:1)-this.w*A.wd*(this.pen>.05?2.4:1))*dt;this.yaw+=this.w*dt;
  v.x=l*s+q*c+_u[0];v.z=l*c-q*s+_u[1];const ax=p.x,az=p.z;p.x+=v.x*dt;p.z+=v.z*dt;this.vl=l;this.fahrt=hyp(l,q);
  this.stoss=0;this.anstoss();W.halte?.(p);
  // nie auf dem Trockenen
  const g0=(W.pegel||0)-W.hoehe(p.x,p.z);if(g0<-.10&&g0<this.tiefe){p.x=ax;p.z=az;v.multiplyScalar(.2)}
  this.lehn=(art=>art?-this.w*l*.030:-this.w*l*.008)(A.wasser[2]);this.lage(0,dt);
  // Kielwasser
  if((this.spurW+=Math.abs(l)*dt)>.62){this.spurW=0;if(Math.abs(l)>.5&&this.pen<.05)spur(p.x-s*A.L*.85*Math.sign(l),p.z-c*A.L*.85*Math.sign(l),kl(Math.abs(l)/3.4,.15,.9))}}
 anstoss(){
  const W=this.S.W,p=this.p,v=this.v,Q=W.pegel||0;
  for(const[b,r]of this.A.kreis){
   let s=Math.sin(this.yaw),c=Math.cos(this.yaw),x=p.x+b*s,z=p.z+b*c;
   const druck=(X,Z,R)=>{let nx=x-X,nz=z-Z;const d=hyp(nx,nz);if(d>=R||d<1e-4)return;nx/=d;nz/=d;const e=R-d;p.x+=nx*e;p.z+=nz*e;x+=nx*e;z+=nz*e;const vn=v.x*nx+v.z*nz;if(vn<0){v.x-=nx*vn*1.15;v.z-=nz*vn*1.15;this.w+=((z-p.z)*nx-(x-p.x)*nz)*-vn*.10;this.stoss=Math.max(this.stoss,-vn)}};
   W.stamm(x,z,r+1.2,(X,Z,R)=>druck(X,Z,R+r));
   W.felsNah(x,z,r+6,f=>{if(f.r>.4&&W.hoehe(f.x,f.z)+f.r*.55>Q-this.A.tief)druck(f.x,f.z,f.r*.74+r)});
   for(const f of W.sperren||[])if(f[2]>0&&!f.boot)druck(f[0],f[1],f[2]+r);
   W.schollen?.nah(x,z,r,(X,Z,R,e)=>{const vx=v.x,vz=v.z;druck(X,Z,R+r);const k=hyp(v.x-vx,v.z-vz);if(k>.01)W.schollen.stoss(e,(v.x-vx)/k,(v.z-vz)/k,k*.9)});
   for(const o of flotte)if(o!==this&&hyp(o.p.x-p.x,o.p.z-p.z)<o.A.L+this.A.L+.3){const S=Math.sin(o.yaw),K=Math.cos(o.yaw);for(const[B,R]of o.A.kreis)druck(o.p.x+B*S,o.p.z+B*K,R+r)}}}
 stelle(){const g=this.bild?.g;if(!g)return;g.position.set(this.p.x,this.y,this.p.z);g.rotation.set(-this.nick,this.yaw,this.roll+this.um*PI+(this.dreh||0));if(this.um)g.position.y+=.10*this.um;this.bild.segel(this.auf,this.bauch,this.rah,this.flatter,this.t)}}
// ---------- Wasser um die Boote: Aussparung, Bugwelle, Kielwasser (wasser.js) ----------
const SP=Array.from({length:20},()=>[0,0,0,0]);let sn=0;
export function spur(x,z,k){const q=SP[sn=(sn+1)%20];q[0]=x;q[1]=z;q[2]=0;q[3]=k}
export function wasserBild(S,dt){
 const uw=S.W.uw;if(!uw)return;const c=S.K.C.position,B=uw.uBoot.value,M=uw.uBootM.value,L=flotte.filter(b=>b.bild&&hyp(b.p.x-c.x,b.p.z-c.z)<170).sort((a,b)=>hyp(a.p.x-c.x,a.p.z-c.z)-hyp(b.p.x-c.x,b.p.z-c.z));
 for(let i=0;i<6;i++){const b=L[i];if(!b){M[i].w=0;continue}const w=b.A.wasser;B[i].set(b.p.x,b.p.z,b.yaw,b.pen>.05?0:b.vl);M[i].set(w[0],w[1],b.um?0:w[2],1)}
 let r=0;uw.uSpur.value.forEach((u,i)=>{const q=SP[i];if(q[3]>0){q[2]+=dt;if(q[2]>12)q[3]=0;else r=Math.max(r,hyp(q[0]-c.x,q[1]-c.z)+4)}u.set(q[0],q[1],q[2],q[3])});uw.uSpurK.value.x=c.x;uw.uSpurK.value.y=c.z;uw.uSpurK.value.z=r>0?Math.min(r,120):-1}
export function spurLeer(S){for(const q of SP)q[3]=0;const uw=S.W.uw;if(uw){for(const m of uw.uBootM.value)m.w=0;uw.uSpurK.value.z=-1}}
