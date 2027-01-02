// Ara, Harpyie und Anakonda (V22): gezeichnet wie alle Kleintiere (kleintiere.js), hier nur ihr Verhalten. Der Hokko lebt am Boden wie das Huhn und steht dort.
// Ara und Harpyie sitzen an den Staemmen und fliegen unter den Kronen von Baum zu Baum; die Aras kommen auch auf die Salzlichtung herunter.
// Die Anakonda liegt zusammengerollt am Wasser. Wer zu nahe kommt und bleibt, den packt sie: dreinschlagen loest sie.
import {T} from './kern.js';import {REGENWALD} from './regenwald.js';import {steht} from './baumklettern.js';
const V=T.Vector3,PI=Math.PI,hyp=Math.hypot,zf=(a,b)=>a+Math.random()*(b-a),kl=T.MathUtils.clamp,dw=a=>Math.atan2(Math.sin(a),Math.cos(a)),mi=(a,b,t)=>a+(b-a)*t,_a=new V;
export const WALDKLEIN={ara:1,harpyie:1,anakonda:1},ZAEH={anakonda:3,harpyie:2};
const ART={ara:{scheu:15,sitz:[4.5,9.5],hoch:15,v:12.5,wen:2.6,steig:5,hz:5.2,A:.62,takt:[16,50],R:[22,70],streu:.5,ruf:[6,17],lage:-.42},
 harpyie:{scheu:19,sitz:[6,10],hoch:13,v:12,wen:1.9,steig:5,hz:2.5,A:.58,takt:[35,110],R:[45,120],streu:.1,ruf:[16,45],lage:-.10}};
const da=(S,J)=>J.an&&!S.friedlich&&!J.reitet&&J.leben>0;
// ein Stamm zum Sitzen nahe (x,z): dick genug, nicht ueber dem Jaeger
function stamm(K,x,z,R){const W=K.S.W,b=W.bI,J=K.S.J,L=[];W.stamm(x,z,R,(X,Z,r,k)=>{if(r<.16||r>1.3)return;if(k!==undefined&&b&&hyp(b.x[k]-X,b.z[k]-Z)>.05)return;if(J.an&&hyp(X-J.p.x,Z-J.p.z)<18)return;L.push([X,Z,r])});return L.length?L[Math.random()*L.length|0]:null}
function sitzt(K,g,b,s){const E=ART[g.art];b.st={x:s[0],z:s[1],r:s[2],a:g.sa!==undefined?g.sa+zf(-.9,.9):Math.random()*2*PI,y:zf(...E.sitz)}}
function ortVon(K,b,o){const s=b.st,W=K.S.W;if(s.boden)return o.set(s.x,W.hoehe(s.x,s.z),s.z);const r=s.r*(1-.02*s.y)+.03;return o.set(s.x+Math.sin(s.a)*r,W.hoehe(s.x,s.z)+s.y,s.z+Math.cos(s.a)*r)}
// neues Ziel fuer die ganze Gruppe; am Tag holen sich Aras auch Salz von der Lichtung
function weiter(K,g,von){const E=ART[g.art],S=K.S,[bx,bz,br]=REGENWALD.bai;
 if(g.art==='ara'&&!von&&!S.nacht&&!g.leg&&hyp(g.mitte.x-bx,g.mitte.z-bz)<260&&Math.random()<.6){const a=Math.random()*2*PI,q=Math.sqrt(Math.random())*br*.6,x=bx+Math.sin(a)*q,z=bz+Math.cos(a)*q;if(S.W.hw(x,z)>.05&&hyp(x-S.J.p.x,z-S.J.p.z)>26){for(const b of g.L){if(b.zu==='tot')continue;const X=x+zf(-1.6,1.6),Z=z+zf(-1.6,1.6);if(S.W.hw(X,Z)<.03)continue;b.st={x:X,z:Z,boden:1,y:0,r:0,a:0};b.zu='los';b.t=Math.random()*E.streu}return true}}
 for(let i=0;i<10;i++){const w=von?Math.atan2(g.mitte.x-von.x,g.mitte.z-von.z)+zf(-.8,.8):Math.random()*2*PI,q=zf(...E.R),s=stamm(K,g.mitte.x+Math.sin(w)*q,g.mitte.z+Math.cos(w)*q,12);if(!s)continue;g.sa=Math.random()*2*PI;for(const b of g.L)if(b.zu!=='tot'){sitzt(K,g,b,b.i%3===2&&stamm(K,s[0],s[1],14)||s);b.zu='los';b.t=Math.random()*E.streu}return true}
 return false}
// o: {scheu, hoch, groesse} fuer die Legenden
export function baumvogel(K,g,dt,o={}){
 const S=K.S,W=S.W,J=S.J,art=g.art,E=ART[art],n=art,gd=K.gefahr(g.mitte),m=_a.set(0,0,0);let am=0,k=0;
 for(const b of g.L)if(b.zu!=='tot'){m.add(b.p);k++;if(b.zu==='da')am++}if(k)g.mitte.copy(m).multiplyScalar(1/k);
 if(!g.da22){g.da22=1;g.t=zf(...E.takt);g.rt=zf(1,8);let s=null;for(let i=0;i<5&&!s;i++)s=stamm(K,g.mitte.x,g.mitte.z,10+i*8);g.sa=Math.random()*2*PI;for(const b of g.L){if(s){sitzt(K,g,b,s);ortVon(K,b,b.p);b.zu='da'}else{b.zu='da';b.st={x:b.p.x,z:b.p.z,boden:1,y:0,r:0,a:0}}}}
 if((g.pr=(g.pr??1)-dt)<0){g.pr=1;/* ihr Baum wurde gefaellt */for(const b of g.L)if(b.zu==='da'&&b.st&&!b.st.boden&&!steht(W,b.st)){g.schreck??=b.p.clone();break}}
 const scheu=(o.scheu??E.scheu)*(J.werte.abz?.has(art)?.6:1);
 if(am&&(gd<scheu||g.schreck)){const q=(g.schreck||K.gq||K.ref).clone();if(weiter(K,g,q)){g.t=zf(...E.takt);S.ton.spiel(art==='ara'?'flattern':'fluegel_gross',.8,g.mitte,art==='ara'?.9:1.1);S.ton.spiel(art+(art==='ara'?'_alarm':'_ruf'),1,g.mitte)}}
 else if(g.t<0){g.t=zf(...E.takt);if(!S.nacht&&am)weiter(K,g,null)}
 if((g.rt-=dt)<0){g.rt=zf(...E.ruf)*(S.nacht?4:1);if(k&&(!S.nacht||art==='harpyie'&&Math.random()<.3))S.ton.spiel(art+'_ruf',.8,g.mitte,zf(.95,1.06))}
 for(const b of g.L){if(b.zu==='tot'){K.totSchritt(g,b,dt);continue}b.t-=dt;
  if(b.zu==='los'&&b.t<0){b.zu='flug';b.vh=2.5;b.v.set(0,1.2,0);b.ft=0;const q=ortVon(K,b,_a);b.yaw=Math.atan2(q.x-b.p.x,q.z-b.p.z)+zf(-.5,.5);if(!b.boden0){/* vom Stamm abstossen */b.p.x-=Math.sin(b.yaw0??0)*.25;b.p.z-=Math.cos(b.yaw0??0)*.25}}
  if(b.zu==='flug'){b.ft+=dt;const q=ortVon(K,b,_a),qx=q.x,qy=q.y,qz=q.z,s=b.st,d=hyp(qx-b.p.x,qz-b.p.z),w=b.ft*1.9+b.i*2;
   // vor dem Stamm ein wenig ausholen, damit er von der richtigen Seite anfliegt
   const nah=d<10,ox=s.boden?0:Math.sin(s.a)*kl(d-.4,0,3),oz=s.boden?0:Math.cos(s.a)*kl(d-.4,0,3),bod=Math.max(0,W.hoehe(b.p.x,b.p.z));
   const zy=nah?mi(qy,bod+(o.hoch??E.hoch),kl((d-3)/22,0,1)):Math.max(bod+(o.hoch??E.hoch)*(.8+.35*b.z),qy);
   const D=K.flieg(b,qx+ox+(nah?0:Math.sin(w)*1.1),zy,qz+oz+(nah?0:Math.cos(w*.8)*1.1),dt,{v:d<6?Math.max(2.4,d*1.5):E.v,wen:nah?5.5:E.wen,steig:E.steig});
   const gleit=art==='harpyie'?Math.sin(b.ft*1.3+b.i)>.1:Math.sin(b.ft*3.1+b.i)>.8;K.schlag(b,dt,E.hz*(nah?1.3:1),E.A*(nah?1.15:1),gleit&&!nah);
   if(hyp(qx-b.p.x,qz-b.p.z)<.75&&Math.abs(qy-b.p.y)<1.1||b.ft>45&&D<6||b.ft>90){b.zu='da';b.ein=0;b.vp=(b.vp??=new V).copy(b.p);b.vy=b.yaw;b.A=0;b.rol=b.pit=0;b.v.set(0,0,0);b.t=zf(.5,2)}
   K.zeig(n+'_f',b.p,b.s,b.yaw,b.pit,b.rol,b.ph,b.A,b.gl=(b.gl||0)+((gleit?.12:.03)-(b.gl||0))*.1);continue}
  // sitzen: am Stamm mit dem Bauch zum Holz, am Boden picken; umsehen, sobald jemand naht
  const s=b.st,q=ortVon(K,b,_a),z=s.boden?b.yaw:s.a+PI;if(b.ein<1){b.ein=Math.min(1,(b.ein||0)+dt*5);b.p.lerpVectors(b.vp,q,b.ein);b.yaw=b.vy+dw(z-b.vy)*b.ein}else{b.ein=1;b.p.copy(q);b.yaw=z}b.yaw0=b.yaw;b.boden0=s.boden;
  if(b.t<0){b.tu=gd<scheu*1.7?2:Math.random()<(s.boden?.6:.3)?1:0;b.t=zf(.6,2.6);if(s.boden&&b.tu!==2&&Math.random()<.5)b.yaw+=zf(-.8,.8)}
  const ex=b.tu===1?(s.boden?.9+.3*Math.sin(S.zeit*7+b.i):.35*Math.sin(S.zeit*2.4+b.i)):b.tu===2?-.25:0;b.ex+=(ex-b.ex)*(1-Math.exp(-dt*8));
  K.zeig(n+'_s',b.p,b.s,b.yaw,s.boden?0:E.lage*b.ein,.04*Math.sin(S.zeit*.9+b.i*2),b.ph,0,b.ex)}}

// ---------- Anakonda ----------
const spiegel=(W,x,z)=>W.pegelAn?.(x,z)??W.pegel??0,L2=1.5;
const auf=(W,x,z)=>Math.max(W.hoehe(x,z),W.hw(x,z)<-.12?spiegel(W,x,z)-.07:-1e3);// obenauf: Land oder knapp unter dem Wasserspiegel
const neig=(W,b)=>{const s=Math.sin(b.yaw)*L2*b.s,c=Math.cos(b.yaw)*L2*b.s;return Math.atan2(auf(W,b.p.x+s,b.p.z+c)-auf(W,b.p.x-s,b.p.z-c),2*L2*b.s)};
export function uferstelle(W,x,z,R){let b=null,bw=9;for(let i=0;i<26;i++){const a=Math.random()*2*PI,q=Math.sqrt(Math.random())*R,X=x+Math.sin(a)*q,Z=z+Math.cos(a)*q,h=W.hw(X,Z);if(h<.06||h>1.2||W.normale(X,Z).y<.9)continue;let w=9;for(let k=0;k<8;k++)if(W.hw(X+Math.sin(k*.785)*3.5,Z+Math.cos(k*.785)*3.5)<-.3)w=h;if(w<bw){bw=w;b=[X,Z]}}return b}
export function loese(S){const w=S.J.fessel22;if(!w)return;S.J.fessel22=null;S.J.lahm=Math.min(S.J.lahm||0,.3);w.b.zu='weg';w.b.t=zf(5,8);w.b.ruh=zf(7,12)}
// o: {kraft, halten, weit} fuer die Legende
export function schlange(K,g,dt,o={}){
 const S=K.S,W=S.W,J=S.J;
 for(const b of g.L){
  if(b.zu==='tot'){if(J.fessel22?.b===b)loese(S),b.zu='tot';b.tt=(b.tt||0)+dt;const y=auf(W,b.p.x,b.p.z);b.p.y+=(y-b.p.y)*(1-Math.exp(-dt*6));b.lag=1;b.rol+=(.5-b.rol)*(1-Math.exp(-dt*.8));K.zeig('anakonda_l',b.p,b.s,b.yaw,-neig(W,b),b.rol,1.1+Math.min(1.6,b.tt*1.3),.55);continue}
  g.mitte.copy(b.p);b.t-=dt;b.ruh=(b.ruh||0)-dt;if(b.zu==='da'){b.zu='rolle';b.t=zf(40,120);const q=uferstelle(W,b.p.x,b.p.z,14);if(q)b.p.set(q[0],0,q[1])}
  const dx=J.p.x-b.p.x,dz=J.p.z-b.p.z,d=hyp(dx,dz),zu=Math.atan2(dx,dz),hier=da(S,J)&&J.p.y-auf(W,J.p.x,J.p.z)<.6&&(!J.fessel22||J.fessel22.b===b),R=(o.weit||1)*b.s;b.lang=0;
  if(b.zu==='griff'){// um die Beine gewunden: drueckt, bis man sich freischlaegt
   if(!hier||b.t<0){loese(S);continue}b.p.x+=dx*(1-Math.exp(-dt*9));b.p.z+=dz*(1-Math.exp(-dt*9));b.p.y=J.p.y-.05;b.yaw+=dt*.55;b.ph+=dt*9;J.lahm=Math.max(J.lahm||0,.92);J.schuettel=Math.max(J.schuettel||0,.12);
   if((b.dr=(b.dr??.8)-dt)<0){b.dr=.95;J.schaden(6*(o.kraft||1),'anakonda');J.puls=Math.max(J.puls||0,.6)}K.zeig('anakonda_r',b.p,b.s*.86,b.yaw,0,0,b.ph,1,0);continue}
  if(b.zu!=='rolle'&&hier&&d<9&&(b.gl=(b.gl||0)-dt)<0){b.gl=zf(5,9);S.ton.spiel('schlange_gross_gleitet',.6,b.p)}
  if(b.zu==='rolle'){const nah=hier&&d<4.2*R;b.warn=(b.warn||0)+((nah?1:0)-(b.warn||0))*(1-Math.exp(-dt*(nah?4:1.2)));b.p.y=auf(W,b.p.x,b.p.z);b.ph+=dt*(nah?6:1);
   if(nah){b.yaw+=kl(dw(zu-b.yaw),-1.8*dt,1.8*dt);if((b.ras=(b.ras||0)-dt)<0){b.ras=zf(1.8,2.8);S.ton.spiel('anakonda_droh',1,b.p)}b.nz=d<2.5*R?(b.nz||0)+dt*(J.tempo>1?2:1):Math.max(0,(b.nz||0)-dt)}else b.nz=0;
   if(b.st>0){const v=b.st;b.st-=dt;b.ex=Math.sin(PI*Math.pow(1-kl(b.st/.45,0,1),.55));if(v>.28&&b.st<=.28&&hier&&d<2.7*R&&Math.abs(dw(zu-b.yaw))<.8){const vor=J.leben;J.schaden(8*(o.kraft||1),'anakonda');if(J.leben<vor&&J.leben>0){J.fessel22={b,g,n:0,noetig:o.halten||3};b.zu='griff';b.t=12;b.dr=.8;b.st=0;b.ex=0;K.griffTipp?.();continue}}}
   else{b.ex=(b.ex||0)*Math.exp(-dt*10);if(b.nz>1&&b.ruh<0&&Math.abs(dw(zu-b.yaw))<.5){b.st=.45;b.ruh=zf(2.2,3.4);b.nz=0;S.ton.spiel('anakonda_angriff',1,b.p)}}
   K.zeig('anakonda_r',b.p,b.s,b.yaw,0,0,b.ph,b.warn,b.ex||0);
   if(!(b.st>0)&&!nah&&b.t<0||b.wund&&b.ruh<0){b.zu='weg';b.t=zf(14,34);b.wund=0;b.zi=null}continue}
  // unterwegs: gern im Wasser, dort schneller
  b.lang=1;const nass=W.hw(b.p.x,b.p.z)<-.25,v=(nass?1.5:.7)*(b.fl>0?1.7:1);b.fl=(b.fl||0)-dt;
  if(!b.zi||hyp(b.zi[0]-b.p.x,b.zi[1]-b.p.z)<1.5||(b.zt=(b.zt||0)-dt)<0){b.zt=zf(8,16);b.zi=null;for(let i=0;i<14;i++){const a=b.fl>0?zu+PI+zf(-1,1):b.yaw+zf(-1.5,1.5),q=zf(7,22),x=b.p.x+Math.sin(a)*q,z=b.p.z+Math.cos(a)*q,h=W.hw(x,z);if(h<.9&&(h<-.25||i>8)){b.zi=[x,z];break}}b.zi??=[b.p.x+zf(-9,9),b.p.z+zf(-9,9)]}
  const zy=Math.atan2(b.zi[0]-b.p.x,b.zi[1]-b.p.z);b.yaw+=kl(dw(zy-b.yaw),-.9*dt,.9*dt);const x=b.p.x+Math.sin(b.yaw)*v*dt,z=b.p.z+Math.cos(b.yaw)*v*dt;let frei=W.hw(x,z)<2.5;if(!nass)W.stamm(x,z,1,(X,Z,r)=>{if(hyp(X-x,Z-z)<r+.25)frei=false});if(frei){b.p.x=x;b.p.z=z}else{b.zi=null;b.yaw+=dt*1.2}
  b.ph+=dt*v*2.6;b.p.y+=(auf(W,b.p.x,b.p.z)-b.p.y)*(1-Math.exp(-dt*8));if(nass&&(b.rg=(b.rg||0)-dt)<0){b.rg=.8;W.ring(b.p.x+Math.sin(b.yaw)*2.3*b.s,b.p.z+Math.cos(b.yaw)*2.3*b.s,.5)}
  K.zeig('anakonda_l',b.p,b.s,b.yaw,-neig(W,b),0,b.ph,nass?.75:.55);
  if(b.t<0&&!(b.fl>0)){const q=uferstelle(W,b.p.x,b.p.z,9);if(q&&hyp(q[0]-b.p.x,q[1]-b.p.z)<2.5){b.zu='rolle';b.t=zf(50,140);b.warn=0;b.ex=0;b.st=0;b.wund=0}else if(q){b.zi=q;b.zt=12;if(b.t<-60){b.p.x=q[0];b.p.z=q[1]}}}}}
// jeder Schlag lockert den Griff; true: er ging an die Schlange
export function hieb(S,d){const f=S.J.fessel22;if(!f)return false;const b=f.b,K=S.Kl;f.n++;S.ton.spiel('treffer_fleisch',.8,b.p,.8);if(S.blutAn!==false)S.P.blut(new V(b.p.x,b.p.y+.3,b.p.z),{x:d.x*.5,y:.4,z:d.z*.5},.25);
 if(f.n>=f.noetig){loese(S);b.fl=3;b.wund=1;S.ton.spiel('anakonda_schmerz',1,b.p);b.zaeh??=ZAEH.anakonda;if(b.zaeh<2)K.erlege({g:f.g,t:b},d);else if(f.g.leg)f.g.leg.getroffen(d);else b.zaeh--}return true}
export function waldklein(K,g,dt){g.art==='anakonda'?schlange(K,g,dt):baumvogel(K,g,dt)}
// Gruppen im Regenwald nachfuellen (kleintiere.js fuelle)
export function fuelleWald(K,n,nacht,nah){
 const W=K.S.W,ok=(x,z,h)=>W.hw(x,z)>.2&&W.land.rechne(x,z).re>.6;let p;
 if(n('ara')<2&&(p=K.suche(nah?18:34,95,ok)))K.gruppe('ara',p,2+Math.random()*4|0,2);
 if(n('hokko')<2&&(p=K.suche(nah?16:30,80,(x,z,h)=>ok(x,z,h)&&W.normale(x,z).y>.88)))K.gruppe('hokko',p,1+Math.random()*3|0,2.2);
 if(n('harpyie')<1&&Math.random()<.06&&(p=K.suche(45,120,ok)))K.gruppe('harpyie',p,1,0);
 if(n('anakonda')<1&&Math.random()<.05){const J=K.ref,a=Math.random()*2*PI,q=zf(28,70),s=uferstelle(W,J.x+Math.sin(a)*q,J.z+Math.cos(a)*q,16);if(s&&W.land.rechne(s[0],s[1]).re>.5)K.gruppe('anakonda',new V(s[0],W.hoehe(...s),s[1]),1,0)}}
