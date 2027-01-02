// Auf den Baum (V22): Affen, Nasenbaeren und der Ozelot fluechten an den naechsten Stamm und hinauf. Oben weichen sie um den Stamm herum
// auf die vom Jaeger abgewandte Seite, und wenn es lange still war, steigen sie rueckwaerts wieder hinunter. Brueller (wipfel) sind meist oben.
// ki.js ruft das nach dem Verhalten und vor dem Steuern; true: das Tier haengt am Stamm, der Rest des Schritts entfaellt.
// Der Koerper steht dabei senkrecht, der Bauch am Holz; die Beine laufen wie am Boden, nur an der Rinde hinauf (T_.klettert: ohne tritt.js).
import {T} from './kern.js';
const V=T.Vector3,PI=Math.PI,kl=T.MathUtils.clamp,zf=(a,b)=>a+Math.random()*(b-a),dw=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),mi=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{const t=kl((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export const HOCH=14;// hoechste Stelle; im Paket der Mitspieler ist die Hoehe ein Anteil davon (mittiere.js)
// naechster Stamm, der das Tier traegt und nicht zum Verfolger hin steht. Brettwurzeln meldet stamm() einzeln, sie zaehlen nicht
function suche(w,R,von){
 const p=w.p,W=w.S.W,b=W.bI;let best=null,bw=1e9;
 W.stamm(p.x,p.z,R,(x,z,r,k)=>{if(r<.11||r>.85)return;if(k!==undefined&&b&&Math.hypot(b.x[k]-x,b.z[k]-z)>.05)return;const ex=x-p.x,ez=z-p.z,l=Math.hypot(ex,ez);if(l>R)return;let q=l;
  if(von){const ax=p.x-von.x,az=p.z-von.z,f=(ex*ax+ez*az)/(l*Math.hypot(ax,az)+.01);if(f<-.3)return;q-=f*4}
  for(const o of w.herde.L)if(o!==w&&o.kl5&&o.kl5.x===x&&o.kl5.z===z)q+=7;if(q<bw&&W.hw(x,z)>-.1){bw=q;best={x,z,r}}});
 return best}
// Nachbarstamm fuer einen Satz in der Hoehe
function nachbar(w,k){let b=null,bw=9;const W=w.S.W,I=W.bI;W.stamm(k.x,k.z,6.5,(x,z,r,i)=>{if(r<.11||r>.85||i!==undefined&&I&&Math.hypot(I.x[i]-x,I.z[i]-z)>.05)return;const d=Math.hypot(x-k.x,z-k.z)-r-k.r;if(d<1||d>5||x===k.vx&&z===k.vz)return;const q=Math.abs(d-2.6)+Math.random()*2;if(q<bw){bw=q;b={x,z,r}}});return b}
const hoehe=b=>kl(b.r*22,5,11.5)*zf(.85,1.1);
function frei(w){w.kl5=null;w.T.klettert=0;w.hs5=undefined;w.vy5=0;w.np=w.nr=0;w.dreh=0}
// Lage am Stamm: y ueber dem Boden, q 0 steht davor, 1 haengt senkrecht
function haenge(w,k,dt,dc){
 const T_=w.T,p=w.p,gr=T_.A.gr*w.gr,rr=k.r*(1-.22*sm(0,4,k.y)),e=mi(k.e??rr,rr,k.q),s=Math.sin(k.a),c=Math.cos(k.a);
 if(!w.bild5){p.x=k.x+s*e;p.z=k.z+c*e}p.y=w.S.W.hoehe(k.x??p.x,k.z??p.z)+k.y+gr*.55*k.q;w.yaw=w.zy=k.a+PI;w.v=0;w.dreh=0;
 T_.klettert=1;T_.g.rotation.set(-PI/2*k.q,w.yaw,0,'YXZ');T_.v=k.vy/w.gr;w.o.fressen=0;w.o.droh=0;w.o.kurve=0;T_.auf=T_.ruhe=0;
 if(dc<130||w.S.bild%3===0)T_.animiere(dc<130?dt:dt*3,null,w.o);w.lod(dc);return true}
export const steht=(W,k)=>{let d=0;W.stamm(k.x,k.z,.4,(x,z)=>{if(Math.abs(x-k.x)+Math.abs(z-k.z)<.08)d=1});return d};
export function klettern(w,dt,dc){
 const S=w.S,T_=w.T;let k=w.kl5;
 if(w.bild5){// Abbild beim Mitspieler: Hoehe und Ort kommen im Paket
  if(w.zu!=='klettern'||w.tot){if(k)frei(w);return false}
  const y=w.auf*HOCH;k=w.kl5??={q:1,y,r:.3,vy:0};k.a=w.yaw-PI;k.vy+=((dt>1e-4?(y-k.y)/dt:0)-k.vy)*Math.min(1,dt*8);k.y=y;return haenge(w,k,dt,dc)}
 if(w.tot){if(!k||!k.f){w.kl5=null;return false}frei(w);w.tau=0;return true}// toedlich getroffen: es faellt
 const flieht=w.zu==='flucht',wi=w.w.wipfel;
 if(!k){
  if(w.jung||w.zahm||w.festT>0||w.leine)return false;
  if(wi&&!w.erst5){w.erst5=1;w.rast5=zf(20,90);/* die meisten sitzen schon oben, wenn man sie findet */if((w.d??99)>40&&Math.random()<.8){const b=suche(w,26);if(b)k=w.kl5={...b,f:2,q:1,y:hoehe(b),vy:0,a:Math.random()*6.283,t:0,kt:zf(60,200)}}}
  if(!k){if(!flieht&&!(wi&&(w.rast5-=dt)<0))return false;if((w.such5=(w.such5||0)-dt)>0)return false;w.such5=.5;const b=suche(w,flieht?17:26,flieht?w.F.p:null);if(!b)return false;k=w.kl5={...b,f:0,t:0,q:0,y:0,vy:0}}}
 k.t+=dt;
 // Wird der Baum gefaellt, faellt das Tier mit herunter und rennt
 if(k.f&&k.f!==5&&(k.pr=(k.pr??.5)-dt)<0){k.pr=.5;if(!steht(S.W,k)){k.f=5;k.vy=0}}
 if(k.f===5){k.vy-=9.8*dt;k.y=Math.max(0,k.y+k.vy*dt);k.q=Math.max(0,k.q-dt*2.2);if(k.y<=0){frei(w);w.fl=0;w.rast5=zf(40,120);w.zu='flucht';w.zt=0;w.alarm=1;return false}return haenge(w,k,dt,dc)}
 if(k.f===0){
  const ex=w.p.x-k.x,ez=w.p.z-k.z,e=Math.hypot(ex,ez);if(k.t>10||/angriff|drohen|schlag/.test(w.zu)){w.kl5=null;w.such5=2;return false}
  w.ziel=(k.V??=new V).set(k.x,0,k.z);w.vz=w.w.v[flieht?2:1]*(e<2?.6:1);w.neuZiel=0;k.nah=e<5;
  if(e>k.r+T_.A.gr*w.gr*.62+.12)return false;
  k.f=1;k.t=0;k.nah=0;k.e=e;k.a=Math.atan2(ex,ez);k.h=hoehe(k);k.kt=wi?zf(60,200):zf(25,55);if(dc<50)S.ton?.spiel('schaben',.35,w.p,1.3)}
 w.ziel=null;w.vz=0;
 if(k.f===4){// Satz zum Nachbarstamm: abstossen, strecken, zugreifen
  const n=k.n,u=Math.min(1,k.t/k.D),a0=Math.atan2(n.x-k.x,n.z-k.z),r0=k.r*.8,r1=n.r*.8,sx=k.x+Math.sin(a0)*r0,sz=k.z+Math.cos(a0)*r0,ex=n.x-Math.sin(a0)*r1,ez=n.z-Math.cos(a0)*r1,gr=T_.A.gr*w.gr,y=mi(k.y0,k.y1,u)+Math.sin(PI*u)*.55;
  w.p.x=mi(sx,ex,u);w.p.z=mi(sz,ez,u);w.p.y=S.W.hoehe(w.p.x,w.p.z)+y+gr*.55;k.y=y;w.yaw=w.zy=a0;w.v=0;w.dreh=0;T_.g.rotation.set(-PI/2*(1-Math.sin(PI*u))*(u<.5?.55:1),a0,0,'YXZ');T_.v=4/w.gr;T_.auf=T_.ruhe=0;w.o.fressen=w.o.droh=0;if(dc<130||S.bild%3===0)T_.animiere(dc<130?dt:dt*3,null,w.o);w.lod(dc);
  if(u>=1){k.vx=k.x;k.vz=k.z;k.x=n.x;k.z=n.z;k.r=n.r;k.a=a0+PI;k.f=2;k.t=0;k.vy=-.4;k.spr=zf(w.w.wipfel?1.2:3,w.alarm>.4?3:30);if(dc<45)S.ton?.spiel('schaben',.3,w.p,1.25)}return true}
 if(k.f===1){// hinauf, in Saetzen
  k.q=Math.min(1,k.q+dt*4);const v=(flieht||w.alarm>.5?2.9:1.25)*(.75+.25*Math.sin(k.t*7));k.vy+=(v-k.vy)*Math.min(1,dt*6);k.y+=k.vy*dt*k.q;if(k.y>=k.h){k.f=2;k.t=0}}
 else if(k.f===2){
  k.vy*=Math.exp(-dt*6);const J=w.F||S.J,d=w.d??99;if(d<55&&w.alarm>.15){const z=dw(k.a,Math.atan2(k.x-J.p.x,k.z-J.p.z));k.a+=kl(z*1.4,-.8,.8)*dt;if(Math.abs(z)>.3)k.vy=.35;w.o.blick=w.blickzu(J.p)}else w.o.blick=null;
  /* wer in den Kronen zu Hause ist, wechselt den Stamm */if(w.w.wipfel&&k.q>=1&&(k.spr=(k.spr??zf(4,30))-dt*(w.alarm>.4&&d<30?6:1))<0){k.spr=zf(5,30);const n=nachbar(w,k);if(n){k.n=n;k.f=4;k.t=0;k.y0=k.y;k.y1=kl(k.y+zf(-1.3,.4),2.5,HOCH-1);k.D=Math.max(.45,Math.hypot(n.x-k.x,n.z-k.z)/6.5);return haenge(w,k,dt,dc)}}
  // wer getroffen ist, bleibt oben, bis der Jaeger fort ist
  if(k.t>k.kt&&d>(w.wund?60:26)&&w.alarm<.3){k.f=3;k.t=0}}
 else{k.vy+=(-1.15-k.vy)*Math.min(1,dt*5);k.y=Math.max(0,k.y+k.vy*dt);if(w.alarm>.6){k.f=1;k.h=hoehe(k)}
  if(k.y<=0){k.q-=dt*3;k.e=k.r+T_.A.gr*w.gr*.6;if(k.q<=0){frei(w);w.fl=0;w.herde.fa=undefined;w.rast5=zf(40,120);if(!w.tot){w.zu='schauen';w.zt=0}return false}}}
 return haenge(w,k,dt,dc)}
// ins Wasser (nass 1: Tapir, Wasserschwein, Zwergflusspferd): Richtung zum naechsten tiefen Wasser, das nicht beim Verfolger liegt
export function insWasser(w,a){
 const W=w.S.W,p=w.p,t=-.55*w.T.A.gr;let best=null,bq=1e9;
 for(let i=-6;i<=6;i++){const b=a+i*.24,s=Math.sin(b),c=Math.cos(b);for(let q=4;q<46;q+=6)if(W.hw(p.x+s*q,p.z+c*q)<t){const k=q+Math.abs(i)*2.2;if(k<bq){bq=k;best=b}break}}
 return best??a}
