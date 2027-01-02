// Mehr Leben an Land (V22): Eichhoernchen im Wald, Igel in der Nacht, Froesche am Ufer. Gezeichnet wie alle Kleintiere (kleintiere.js), hier nur ihr Verhalten.
// Das Eichhoernchen rennt vor dir zum naechsten Stamm und bleibt dort stets auf der Seite, die du nicht siehst. Zu holen gibt es an allen dreien nichts.
import {T,U} from './kern.js';import {steht} from './baumklettern.js';
const V=T.Vector3,PI=Math.PI,hyp=Math.hypot,zf=(a,b)=>a+Math.random()*(b-a),kl=T.MathUtils.clamp,dw=a=>Math.atan2(Math.sin(a),Math.cos(a)),_a=new V;
export const LANDKLEIN={eich:1,igel:1,frosch:1};
const neig=(W,b,e)=>Math.atan2(W.hoehe(b.p.x+Math.sin(b.yaw)*e,b.p.z+Math.cos(b.yaw)*e)-W.hoehe(b.p.x-Math.sin(b.yaw)*e,b.p.z-Math.cos(b.yaw)*e),2*e);
const frei=(W,x,z,min)=>{let f=W.hw(x,z)>min;if(f)W.stamm(x,z,1,(X,Z,r)=>{if(hyp(X-x,Z-z)<r+.06)f=false});return f};
function geh(W,b,v,dt,min=.03){const x=b.p.x+Math.sin(b.yaw)*v*dt,z=b.p.z+Math.cos(b.yaw)*v*dt;if(frei(W,x,z,min)){b.p.x=x;b.p.z=z;return true}const s=b.i%2?1:-1;b.zy=b.yaw+1.6*s;b.yaw+=6*s*dt;return false}
const dreh=(b,zy,k)=>{b.yaw+=kl(dw(zy-b.yaw),-k,k)};
// der beste Stamm zur Flucht: nah, und nicht hinter dem Feind
function stamm(W,b,q,R){let g=null,w=1e9;W.stamm(b.p.x,b.p.z,R,(x,z,r)=>{if(r<.11||r>1.2)return;const d=hyp(x-b.p.x,z-b.p.z),e=q?hyp(x-q.x,z-q.z):99;if(e<2.2)return;const n=d-.45*Math.min(e,20);if(n<w){w=n;g=[x,z,r]}});return g}
function eich(K,g,dt){
 const S=K.S,W=S.W;
 for(const b of g.L){
  if(b.zu==='tot'){K.totSchritt(g,b,dt);continue}b.t-=dt;const d=K.gefahr(b.p),q=K.gq,angst=d<9||g.schreck;
  // am Stamm: f 1 hinauf, 2 oben, 3 herunter
  if(b.st&&(b.pr=(b.pr??1)-dt)<0){b.pr=1;/* der Baum ist gefallen */if(!steht(W,b.st)){b.st=null;b.zu='da';b.t=0;b.pit=0;g.schreck=b.p.clone()}}
  if(b.st){const s=b.st,weg=q?Math.atan2(s.x-q.x,s.z-q.z):s.a,e=dw(weg-s.a);
   if(q&&d<22)s.a+=kl(e,-1.9*dt,1.9*dt)*(Math.abs(e)>.5?1:0);// herum auf die abgewandte Seite
   if(s.f===1){/* in Saetzen, dazwischen ein Halt */s.halt=(s.halt??.5)-dt;const v=s.halt>0?2.9:0;if(s.halt<-zf(.15,.5)&&(d>6||Math.random()<dt*6))s.halt=zf(.3,.9);s.y+=v*dt;b.vh=v;if(s.y>s.yz){s.f=2;b.t=zf(6,18)}}
   else if(s.f===2){b.vh=0;if(angst&&s.y<9&&d<5){s.f=1;s.yz=Math.min(11,s.y+2.5)}else if(b.t<0){if(d>15&&!S.nacht){s.f=3}else{b.t=zf(4,10);s.yz=kl(s.y+zf(-1.4,1.8),2.6,10);if(s.yz>s.y)s.f=1}}
    if((b.ruft=(b.ruft??zf(1,4))-dt)<0){b.ruft=zf(5,16);if(d<24)S.ton.spiel('eichhorn_schimpft',.7,b.p,zf(.95,1.06))}}
   else{b.vh=1.9;s.y-=b.vh*dt;if(d<8){s.f=1;s.yz=Math.min(10,s.y+2.5);s.halt=.6}if(s.y<.12){b.st=null;b.p.set(s.x+Math.sin(s.a)*(s.r+.18),0,s.z+Math.cos(s.a)*(s.r+.18));b.yaw=s.a;b.zu='da';b.tu=0;b.t=zf(.5,2);b.pit=0;continue}}
   const r=s.r*(1-.02*s.y)+.004,ab=s.f===3;s.u=(s.u??0)+((ab?1:0)-(s.u??0))*(1-Math.exp(-dt*9));b.p.set(s.x+Math.sin(s.a)*r,W.hoehe(s.x,s.z)+s.y,s.z+Math.cos(s.a)*r);b.ph+=dt*b.vh*16;
   b.ex+=((s.f===2?.35*Math.sin(S.zeit*1.7+b.i*3):0)-b.ex)*(1-Math.exp(-dt*6));b.yaw=ab?s.a:s.a+PI;K.zeig('eich_l',b.p,b.s,b.yaw,ab?PI/2:-PI/2,0,b.ph,b.vh?.75:0,b.ex);continue}
  if(angst&&b.zu!=='hin'){const s=stamm(W,b,g.schreck||q,26);b.zu='hin';b.zs=s;b.t=6}
  if(b.zu==='hin'){const s=b.zs;let zy;if(s){zy=Math.atan2(s[0]-b.p.x,s[1]-b.p.z);if(hyp(s[0]-b.p.x,s[1]-b.p.z)<s[2]+.34){b.st={x:s[0],z:s[1],r:s[2],a:Math.atan2(b.p.x-s[0],b.p.z-s[1]),y:.15,yz:zf(3,6.5),f:1};b.zs=null;S.ton.spiel('laub',.22,b.p,1.7);continue}}
   else zy=q?Math.atan2(b.p.x-q.x,b.p.z-q.z)+Math.sin(S.zeit*5+b.i)*.5:b.yaw;dreh(b,zy,11*dt);b.vh=5.2;/* auf den eigenen Stamm zu darf er */if(s&&hyp(s[0]-b.p.x,s[1]-b.p.z)<s[2]+1){b.p.x+=Math.sin(b.yaw)*b.vh*dt;b.p.z+=Math.cos(b.yaw)*b.vh*dt}else geh(W,b,b.vh,dt);if(b.t<0){b.zu='da';b.tu=0;b.t=1}}
  else{if(b.t<0){const w=Math.random();b.tu=b.tu===1?(w<.6?2:0):w<.75?1:2;b.t=b.tu===1?zf(.35,1.3):b.tu===2?zf(2.5,7):zf(.5,1.5);b.zy=hyp(b.p.x-g.ziel.x,b.p.z-g.ziel.z)>12?Math.atan2(g.ziel.x-b.p.x,g.ziel.z-b.p.z)+zf(-.5,.5):b.yaw+zf(-1.7,1.7);
     if(b.tu===1&&Math.random()<.10){const s=stamm(W,b,null,7);if(s){b.zu='hin';b.zs=s;b.t=5}}}
   b.vh=b.tu===1?2.3:0;if(b.vh){dreh(b,b.zy,9*dt);geh(W,b,b.vh,dt)}}
  b.p.y=W.hoehe(b.p.x,b.p.z);const st=neig(W,b,.1);
  if(b.vh){b.ph+=dt*(7+b.vh*3.2);const h=Math.max(0,Math.sin(b.ph-.6));_a.copy(b.p).y+=h*(.03+.016*b.vh);K.zeig('eich_l',_a,b.s,b.yaw,-st-.22*Math.cos(b.ph-.6),0,b.ph,.85,0)}
  else if(b.tu===2&&d>13){const ex=.22+.10*Math.sin(S.zeit*11+b.i);b.ex+=(ex-b.ex)*(1-Math.exp(-dt*8));K.zeig('eich_s',b.p,b.s,b.yaw,-st,0,S.zeit*3,0,b.ex)}
  else{b.ex+=((d<16?-.15:.25)-b.ex)*(1-Math.exp(-dt*7));K.zeig(d<16?'eich_s':'eich_l',b.p,b.s,b.yaw,-st,0,0,0,b.ex)}}}
function igel(K,g,dt){const S=K.S,W=S.W;
 for(const b of g.L){if(b.zu==='tot'){K.totSchritt(g,b,dt);continue}b.t-=dt;const d=K.gefahr(b.p),zu=d<3.4||g.schreck?1:0;if(zu&&!b.eng)S.ton.spiel('igel_schnauft',.6,b.p,zf(.95,1.05));b.eng=zu?zf(2.5,3):Math.max(0,(b.eng||0)-dt);b.ku=(b.ku||0)+((b.eng>0?1:0)-(b.ku||0))*(1-Math.exp(-dt*(b.eng>0?9:2)));
  if(b.t<0){b.tu=b.tu?0:1;b.t=b.tu?zf(1.5,6):zf(.8,3.5);b.zy=hyp(b.p.x-g.ziel.x,b.p.z-g.ziel.z)>14?Math.atan2(g.ziel.x-b.p.x,g.ziel.z-b.p.z):b.yaw+zf(-1.1,1.1)}
  const v=b.eng>0||!b.tu?0:.34;if(v){dreh(b,b.zy,2.2*dt);geh(W,b,v,dt)}b.ph+=dt*v*34;b.p.y=W.hoehe(b.p.x,b.p.z);const ex=b.tu?.12+.10*Math.sin(S.zeit*3+b.i):.34+.12*Math.sin(S.zeit*6+b.i);b.ex+=(ex-b.ex)*(1-Math.exp(-dt*5));
  /* eingerollt: Kopf auf die Brust, der Leib sinkt auf die Beine */_a.copy(b.p).y-=.012*b.ku;K.zeig('igel',_a,b.s*(1-.03*b.ku),b.yaw,-neig(W,b,.1)+.10*b.ku,v?.03*Math.sin(b.ph*.5):0,b.ph,v?.55:0,b.ex*(1-b.ku)+1.05*b.ku)}
 if(g.t<0){g.t=zf(40,80);g.ziel.set(g.mitte.x+zf(-12,12),0,g.mitte.z+zf(-12,12))}g.L[0]&&g.mitte.copy(g.L[0].p)}
// zum Wasser: die Richtung, in der das Ufer am schnellsten faellt
function nass(W,b){let w=b.yaw,t=1e9;for(let i=0;i<10;i++){const a=i*.6283,h=W.hw(b.p.x+Math.sin(a)*1.6,b.p.z+Math.cos(a)*1.6);if(h<t){t=h;w=a}}return w}
function frosch(K,g,dt){const S=K.S,W=S.W,J=S.J;
 if((g.rt=(g.rt??zf(1,9))-dt)<0){const st=S.Uhr?.stunde??12,ab=st>18.5||st<5;g.rt=ab?zf(2,8):zf(14,40);const L=g.L.filter(b=>b.zu==='da');if(L.length)S.ton.spiel('frosch_quakt',ab?.75:.5,L[Math.random()*L.length|0].p,zf(.9,1.1))}
 for(const b of g.L){if(b.zu==='tot'){K.totSchritt(g,b,dt);continue}b.t-=dt;
  if(b.zu==='bau'){/* unter Wasser: taucht wieder auf, wenn es ruhig ist */if(b.t<0){const o=b.land;if(hyp(o.x-J.p.x,o.z-J.p.z)>9){b.p.copy(o);b.zu='da';b.sp=0;b.t=zf(1,4)}else b.t=4}continue}
  const d=K.gefahr(b.p),q=K.gq,angst=d<3.2||g.schreck;if(!b.land)b.land=b.p.clone();
  if(b.sp>0){/* im Sprung */b.sp-=dt/b.sd;const k=1-Math.max(0,b.sp),x=b.v0.x+(b.v1.x-b.v0.x)*k,z=b.v0.z+(b.v1.z-b.v0.z)*k;b.p.set(x,b.v0.y+(b.v1.y-b.v0.y)*k+4*k*(1-k)*b.sh,z);K.zeig('frosch',b.p,b.s,b.yaw,-.75*(1-2*k),0,-.93,Math.pow(Math.sin(PI*Math.min(.96,k)),.5)*.95,0);
   if(b.sp<=0){if(W.hw(b.v1.x,b.v1.z)<-.07){b.zu='bau';b.t=zf(14,34);W.ring(b.p.x,b.p.z,.6);S.ton.spiel('platsch_klein',.35,b.p,1.6)}else{b.p.copy(b.v1);b.t=b.eil?zf(.05,.2):zf(2,9)}}continue}
  if(angst||b.t<0){const ufer=nass(W,b);if(!angst&&Math.random()<.55){b.t=zf(2,7);b.yaw+=zf(-.6,.6)}else{b.eil=angst?1:0;b.yaw=(angst?ufer:hyp(b.p.x-b.land.x,b.p.z-b.land.z)>1.5?Math.atan2(b.land.x-b.p.x,b.land.z-b.p.z):b.yaw)+zf(-.35,.35);const w=angst?zf(.5,.85):zf(.15,.35),x=b.p.x+Math.sin(b.yaw)*w,z=b.p.z+Math.cos(b.yaw)*w;if(!angst&&W.hw(x,z)<.02){b.t=.5;b.yaw+=1}else{b.v0=b.p.clone();b.v1=new V(x,Math.max(W.hoehe(x,z),W.hw(x,z)<-.07?W.pegelAn?.(x,z)??0:-1e3),z);b.sp=1;b.sd=.22+w*.22;b.sh=.10+w*.22}}}
  b.p.y=W.hoehe(b.p.x,b.p.z);if(W.hw(b.p.x,b.p.z)<-.1)b.p.y=(W.pegelAn?.(b.p.x,b.p.z)??0)-.02;/* Kehle */K.zeig('frosch',b.p,b.s*(1+.012*Math.sin(S.zeit*7+b.i*2)),b.yaw,-neig(W,b,.05)*.8-.16,0,0,0,0)}}
export function landklein(K,g,dt){if(g.art==='eich'){const m=_a.set(0,0,0);for(const b of g.L)m.add(b.p);g.mitte.copy(m).multiplyScalar(1/g.L.length);eich(K,g,dt)}else g.art==='igel'?igel(K,g,dt):frosch(K,g,dt)}
// nachfuellen (kleintiere.js fuelle): nicht in Wueste und Regenwald, Igel und Froesche nicht im Winter
export function fuelleLand(K,n,nacht,nah,schnee){const S=K.S,W=S.W,k=K.menge,kalt=schnee||S.winter||U.uSchnee.value>.25,fern=(x,z)=>hyp(x-W.lager[0],z-W.lager[1])>24;let p;
 if(!nacht&&n('eich')<Math.max(1,Math.round(3*k))&&(p=K.suche(nah?10:20,60,(x,z,h)=>h>.3&&h<110&&W.maske(x,z,0)>.45&&fern(x,z)&&W.normale(x,z,_a).y>.8)))K.gruppe('eich',p,Math.random()<.3?2:1,3);
 if(kalt)return;const st=S.Uhr?.stunde??12;
 if((st>19.5||st<5)&&n('igel')<1&&(p=K.suche(nah?8:16,40,(x,z,h)=>h>.3&&h<90&&fern(x,z)&&W.maske(x,z,0)>.12&&W.normale(x,z,_a).y>.9)))K.gruppe('igel',p,1,0);
 if(n('frosch')<Math.max(1,Math.round(2*k))){const R=K.ref;for(let i=0;i<14;i++){const a=Math.random()*2*PI,q=zf(nah?4:12,38),x=R.x+Math.sin(a)*q,z=R.z+Math.cos(a)*q,h=W.hw(x,z);if(h<.02||h>.30||W.fremd(x,z)||!W.drin(x,z,860))continue;let w=0;for(let o=0;o<6;o++)if(W.hw(x+Math.sin(o*1.05)*1.5,z+Math.cos(o*1.05)*1.5)<-.12)w++;if(!w||W.meer?.(x,z)>-20)continue;const g=K.gruppe('frosch',new V(x,W.hoehe(x,z),z),2+Math.random()*3|0,1.1);for(const b of g.L){if(W.hw(b.p.x,b.p.z)<.01)b.p.set(x,W.hoehe(x,z),z);b.land=b.p.clone()}break}}}
