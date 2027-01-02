// Legendaere Tiere, dritter Teil (V16): Geier, Hornviper und Skorpion. Gezeichnet wie alle Kleintiere (kleintiere.js), Verhalten hier.
// stelleKlein() liefert ein Ding, das fuer legenden.js aussieht wie ein Tier: p, leben, max, tot, weg. Es zaehlt nur beim Gastgeber.
import {T} from './kern.js';import {biss} from './gifttiere.js';import {KLEIN4,TU4} from './legenden4.js';import {KLEIN5,TU5,NURNACHTS5} from './legenden5.js';
const PI=Math.PI,hyp=Math.hypot,kl=T.MathUtils.clamp,zf=(a,b)=>a+Math.random()*(b-a),dw=a=>Math.atan2(Math.sin(a),Math.cos(a));
// ton: Farbe (Faktor, linear); rau: Faktor der Rauheit; hell: ab dieser Helligkeit bleibt die Farbe, wie sie ist (Kragen und Kopf des Geiers); zaeh: so viele Treffer
export const KLEIN={
 schatten:{art:'geier',klein:1,ton:[.30,.26,.25],rau:1,hell:.80,s:1.32,zaeh:3,gr:1.3,rudel:0,wo:'wueste',bild:'fluegel16',ruf:'geier_ruhe',spur:[9,.05,.13],muster:['geier_s','geier_f']},
 ader:{art:'viper',klein:1,ton:[.84,.67,.58],rau:1,hell:9,s:1.75,zaeh:2,gr:1.5,rudel:0,wo:'wueste',bild:'schlange16',ruf:'viper_droh',spur:[10,.24,0],muster:['viper_l','viper_r']},
 glas:{art:'skorpion',klein:1,ton:[.05,.05,.06],rau:.36,hell:9,s:2.1,zaeh:1,gr:1.5,rudel:0,wo:'wueste',bild:'stachel16',ruf:'skorpion_lauf',spur:[10,.10,0],muster:['skorpion']},...KLEIN4,...KLEIN5};const TU45={...TU4,...TU5};
// so tief liegt die Viper im Sand, so hoch reckt sie dabei den Kopf
export const TIEF16={t:.104,a:1.5};
const nachts=S=>S.nacht||S.Uhr.stunde>20.2||S.Uhr.stunde<5.2;
export function stelleKlein(S,id,x,z,fiel){
 const q=KLEIN[id],K=S.Kl;if(!K?.m.viper_l)return null;for(const n of q.muster)K.eigen(n,q);
 const g=K.gruppe(q.art,new T.Vector3(x,S.W.hoehe(x,z),z),1,0),b=g.L[0];b.s=q.s;b.zaeh=q.zaeh;b.p.set(x,S.W.hoehe(x,z)+(q.art==='geier'?34:q.hoch||0),z);
 const w={klein:1,art:q.art,legende:id,b,g,p:b.p,ort:[x,z],max:q.zaeh,weg:0,herde:{L:[]},frass:0,auf:0,
  get leben(){return Math.max(0,b.zu==='tot'?0:b.zaeh)},get tot(){return b.zu==='tot'},
  fort(){this.weg=1;const i=K.G.indexOf(g);if(i>=0)K.G.splice(i,1)},
  schritt(dt){(TU[id]||TU45[id].tu)(this,K,g,b,dt)},
  // ein Treffer, der nicht reicht: es zuckt und haelt Abstand
  getroffen(v){b.zaeh--;b.wund=1;w.auf=0;if(TU45[id]){TU45[id].trifft(w,K,g,b);return}if(id==='schatten'){b.v.y=-3;b.vh=(b.vh||8)*.5;if(b.zu==='da'){b.zu='los';b.t=0}w.tief=0;w.tiefT=zf(9,16);S.ton.spiel('geier_alarm',1,b.p)}else{b.zu5='kriech';b.t=zf(5,8);b.p.y=S.W.hoehe(b.p.x,b.p.z);S.ton.spiel('viper_angriff',.8,b.p)}},
  fiel};
 g.leg=w;return w}
const sand=(S,x,y,z,n,k=1)=>{for(let i=0;i<n;i++)S.P.neu({art:0,x:x+zf(-.12,.12)*k,y:y+.03,z:z+zf(-.12,.12)*k,vx:zf(-.7,.7)*k,vy:zf(.3,1.3)*k,vz:zf(-.7,.7)*k,g:3.5,s0:zf(.03,.07),s1:zf(.12,.28)*k,l:zf(.5,1.1),a:.42,ein:.05,c:[.56,.43,.27]})};
function geh(S,b,w,v,dt){const W=S.W,x=b.p.x+Math.sin(w)*v*dt,z=b.p.z+Math.cos(w)*v*dt;if(W.hw(x,z)>.1&&Math.abs(W.hoehe(x,z)-b.p.y)<.15+v*dt*1.2){b.p.x=x;b.p.z=z;b.p.y=W.hoehe(x,z);return true}b.zy=b.yaw+zf(1.5,3);return false}
const neig=(W,b,e)=>Math.atan2(W.hoehe(b.p.x+Math.sin(b.yaw)*e,b.p.z+Math.cos(b.yaw)*e)-W.hoehe(b.p.x-Math.sin(b.yaw)*e,b.p.z-Math.cos(b.yaw)*e),2*e);
const TU={
 // Kreist ueber dem Jaeger, stoesst ab und zu tief herab und bedient sich an seiner Beute, sobald er sich entfernt. Nachts sitzt er am Boden
 schatten(w,K,g,b,dt){const S=K.S,J=S.J;g.mitte.copy(b.p);if(b.zu==='tot'){K.totSchritt(g,b,dt);return}
  const e=hyp(J.p.x-w.ort[0],J.p.z-w.ort[1]);
  if(nachts(S)){g.t=9;g.landen=true;g.ziel.set(w.ort[0],S.W.hoehe(...w.ort),w.ort[1]);g.hoch16=20}
  else if(!g.aas){if(b.zu==='da'&&g.t>2)g.t=.5;if(b.zu==='flug'){g.t=9;g.landen=false;if(e<260)g.ziel.copy(J.p);else g.ziel.set(w.ort[0],0,w.ort[1]);
    if((w.tiefT=(w.tiefT??zf(8,14))-dt)<0){w.tief=!w.tief;w.tiefT=w.tief?zf(6,9):zf(14,24);if(w.tief)S.ton.spiel('geier_droh',.9,b.p)}g.hoch16=w.tief?9:b.wund?20:29}}
  else g.hoch16=22;
  K.voegel(g,dt);
  if(b.zu==='da'&&g.aas&&b.p.distanceTo(g.aas)<2.6){const t=S.tiere.find(t=>t.tot&&t.p===g.aas);if(t&&(w.frT=(w.frT||0)+dt)>9){w.frT=0;t.genagt=Math.min(.75,(t.genagt||0)+.25);if(!w.sagt||S.zeit>w.sagt+45){w.sagt=S.zeit;w.meldet?.('aas')}}}},
 // Liegt im Sand vergraben, nur die Hoerner schauen heraus. Ab und zu rieselt es. Wer herantritt, wird gebissen; danach kriecht sie davon und graebt sich neu ein
 ader(w,K,g,b,dt){const S=K.S,W=S.W,J=S.J;g.mitte.copy(b.p);if(b.zu==='tot'){K.totSchritt(g,b,dt);return}
  const dx=J.p.x-b.p.x,dz=J.p.z-b.p.z,d=hyp(dx,dz),zu=Math.atan2(dx,dz),da=J.an&&!S.friedlich&&!J.reitet&&J.leben>0&&J.p.y-W.hoehe(J.p.x,J.p.z)<.45;b.t-=dt;b.zu5||='sand';b.zu='da';
  if(b.zu5==='kriech'){const v=1.75;if(da&&d<14)b.zy=zu+PI+Math.sin(S.zeit*.9)*.5;b.yaw+=kl(dw((b.zy??b.yaw)-.85-b.yaw),-2.4*dt,2.4*dt);geh(S,b,b.yaw+.85,v,dt);b.ph+=dt*v*11;b.tiefe=0;
   if((b.sp=(b.sp||0)+v*dt)>.22){b.sp=0;S.Sp.neu(10,b.p.x,b.p.z,b.yaw,.20*b.s)}
   if(b.t<0&&(d>7||b.t<-9)){b.zu5='grabt';b.t=1.3;b.warn=0;b.ex=0}K.zeig('viper_l',b.p,b.s,b.yaw,-neig(W,b,.3),0,b.ph,1,0);return}
  b.p.y=W.hoehe(b.p.x,b.p.z);
  if(b.zu5==='grabt'){b.tiefe=1-kl(b.t/1.3,0,1);b.yaw+=Math.sin(S.zeit*26)*.02;if(Math.random()<dt*26)sand(S,b.p.x,b.p.y,b.p.z,1,.8);if(b.t<0){b.zu5='sand';b.t=zf(3,6)}}
  else if(b.zu5==='sand'){b.tiefe=1;b.warn=.35;/* nur ein Blick verraet sie: es rieselt */if(b.t<0){b.t=zf(2.5,6);if(d<26)sand(S,b.p.x,b.p.y,b.p.z,3,.35);if(d<7)S.ton.spiel('viper_droh',.22,b.p,1.15)}
   b.yaw+=kl(dw(zu-b.yaw),-.5*dt,.5*dt);w.auf=da&&d<2.1?w.auf+dt*(J.tempo>1.2?2.4:1):0;if(w.auf>.32||da&&d<1){b.zu5='stoss';b.t=.42;b.yaw=zu;w.auf=0;w.hat=0;sand(S,b.p.x,b.p.y,b.p.z,26,1.4);S.ton.spiel('viper_angriff',1.1,b.p,.86)}}
  else if(b.zu5==='stoss'){b.tiefe=0;b.warn=1;b.ex=Math.sin(PI*Math.pow(1-kl(b.t/.42,0,1),.55));if(!w.hat&&b.t<.27){w.hat=1;if(da&&d<2.35&&Math.abs(dw(zu-b.yaw))<.8)biss(S,'viper',1.35)}if(b.t<0){b.zu5='rolle';b.t=zf(2.2,3.4);b.nochT=1.25}}
  else{b.tiefe=0;b.ex=(b.ex||0)*Math.exp(-dt*12);b.warn=1;b.yaw+=kl(dw(zu-b.yaw),-3*dt,3*dt);if((b.ras=(b.ras||0)-dt)<0){b.ras=1.5;S.ton.spiel('viper_droh',1,b.p,.85)}
   if((b.nochT-=dt)<0&&da&&d<2.0){b.zu5='stoss';b.t=.42;w.hat=0;S.ton.spiel('viper_angriff',1.1,b.p,.86)}else if(b.t<0){b.zu5='kriech';b.t=zf(5,8);b.zy=zu+PI}}
  b.ph+=dt*(b.zu5==='rolle'?34:3);const a=K.a16??=new T.Vector3;a.copy(b.p);a.y-=(b.tiefe||0)*TIEF16.t*b.s;K.zeig('viper_r',a,b.s,b.yaw,-neig(W,b,.2),0,b.ph,b.zu5==='sand'?TIEF16.a:b.warn,b.ex||0)},
 // Nur nachts draussen. Laeuft ruckweise um seinen Bau; wer zu nahe kommt, auf den geht er los
 glas(w,K,g,b,dt){const S=K.S,W=S.W,J=S.J;g.mitte.copy(b.p);if(b.zu==='tot'){K.totSchritt(g,b,dt);return}
  if(!nachts(S)){w.drin=1;b.p.set(w.ort[0],W.hoehe(...w.ort)-3,w.ort[1]);return}if(w.drin){w.drin=0;b.p.y=W.hoehe(...w.ort)}
  const dx=J.p.x-b.p.x,dz=J.p.z-b.p.z,d=hyp(dx,dz),zu=Math.atan2(dx,dz),da=J.an&&!S.friedlich&&!J.reitet&&J.leben>0&&J.p.y-W.hoehe(J.p.x,J.p.z)<.45,nah=da&&d<2.6;b.t-=dt;b.ruh=(b.ruh||0)-dt;b.zu='da';let v=0;
  b.warn=(b.warn||0)+((nah?1:0)-(b.warn||0))*(1-Math.exp(-dt*8));
  if(b.st>0){const q=b.st;b.st-=dt;b.ex=Math.sin(PI*(1-kl(b.st/.3,0,1)));if(q>.15&&b.st<=.15&&da&&d<1.25)biss(S,'skorpion',2)}else b.ex=(b.ex||0)*Math.exp(-dt*10);
  if(nah){b.yaw+=kl(dw(zu-b.yaw),-6*dt,6*dt);if(d<1.05&&b.ruh<0&&!(b.st>0)){b.st=.3;b.ruh=zf(1.6,2.6)}else if(d>.95&&b.ruh<1&&Math.abs(dw(zu-b.yaw))<.6)v=1.15}
  else{if(b.t<0){b.tu=b.tu?0:1;b.t=b.tu?zf(.6,2):zf(.8,3.5);b.zy=hyp(b.p.x-w.ort[0],b.p.z-w.ort[1])>7?Math.atan2(w.ort[0]-b.p.x,w.ort[1]-b.p.z):b.yaw+zf(-1.4,1.4)}if(b.tu){v=.55;b.yaw+=kl(dw((b.zy??b.yaw)-b.yaw),-5*dt,5*dt)}}
  if(v){geh(S,b,b.yaw,v,dt);if(d<7&&(b.lT=(b.lT||0)-dt)<0){b.lT=.9;S.ton.spiel('skorpion_lauf',.6,b.p,.8)}}
  b.ph+=dt*v*90;b.p.y=W.hoehe(b.p.x,b.p.z);K.zeig('skorpion',b.p,b.s*1.25,b.yaw,-neig(W,b,.08),0,b.ph,v?1:0,b.ex,b.warn)}};
export const nurNachts=(S,k)=>(k==='glas'||NURNACHTS5.test(k))&&!nachts(S);
