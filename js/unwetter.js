// Unwetter: Vorwarnung, Blitz und Donner, Orkan, der schiebt und Baeume umwirft, Schneesturm mit Kaelte, Flut mit Treibholz.
// Wann was kommt, steht in unwetterplan.js, Himmel und Regen macht tag.js
import {ruestung} from './ruestung.js';import {T,U,material} from './kern.js';import {lagen,fluss,kk} from './welt.js';import {Form,v3} from './form.js';import {RI2} from './lager.js';import {drinnen} from './modus.js';import {Wesen} from './ki.js';import {WERTE} from './arten.js';import {naechstes,jahreswinter,jahreszeit,jahrAn} from './unwetterplan.js';import {V5} from './anschluss.js';import {ansehen} from './rang.js';import {anlass} from './segen.js';import {ORT} from './sippe.js';import {stufe} from './personen.js';import {teil} from './form.js';
const V=T.Vector3,kl=T.MathUtils.clamp,sm=T.MathUtils.smoothstep,zf=(a,b)=>a+Math.random()*(b-a),STEHT=10*24;
let C=null,an=false,bl=0,blS=0,blT=9,bM=null,bA=0,baumT=12,laubT=0,kalt=100,kT=0,holz=null,hL=[],hT=0;
const tw=(k,...a)=>C.t('v12.winter.'+k,...a),WHUNGER=1.35,WVOR=4,nacht=h=>h>20||h<5;// Winter im Endlosspiel: so viel mehr isst der Clan, so viele Tage Vorrat sollte er haben
const tx=(k,...a)=>C.t('v7.wetter.'+k,...a),faelle=[],w5=()=>C.v5().wetter??={};
// Fruehling: in den Herden stehen Jungtiere. Sie kommen dazu, waehrend niemand hinsieht, wachsen bis in den Sommer und gehen dann in der Herde auf
const JUNG={rentier:2,hirsch:1,wisent:2,mammut:1,pferd:2};
export function jungtier(w,q,mutter=null){const f=.5+.3*kl(1+q,0,1),a=WERTE[w.art];w.jung=1;w.mutter=mutter;w.w={...w.w,verhalten:'beute',flucht:a.flucht||WERTE.rentier.flucht,v:[a.v[0],a.v[1],a.v[2]*.96],wut:0};w.max*=.35;w.leben=w.max;w.gr=f;w.T.kalb(f);return w}
function jungtiere(q){
 if(C.S.gast)return;// ihre Tiere kommen vom Gastgeber
 const{S,J}=C,wer=[J,...S.gaeste||[]];
 for(const h of S.herden){const n=JUNG[h.art];if(!n)continue;const L=h.L.filter(w=>!w.tot&&!w.weg),k=L.filter(w=>w.jung),A=L.filter(w=>!w.jung),weit=Math.min(...wer.map(x=>Math.hypot(x.p.x-h.mitte.x,x.p.z-h.mitte.z)));
  if(q<-.3){if(!h.jung&&A.length>2&&weit>120&&!h.zug&&!h.falle&&!A.some(w=>w.legende||w.verhalten||w.alarm>.3)){h.jung=1;for(const M of A.slice(-n)){const a=Math.random()*6.283,r=1.6+M.T.A.gr,x=M.p.x+Math.sin(a)*r,z=M.p.z+Math.cos(a)*r;if(C.W.hw(x,z)>.2)S.tiere.push(jungtier(new Wesen(S,h.art,x,z,M.yaw,h),q,M))}continue}}
  else if(q>=0)h.jung=0;
  if(!k.length)continue;if(q>=0&&weit>190){for(const w of k){C.Lb.raus(w);h.L.splice(h.L.indexOf(w),1)}continue}
  const f=.5+.3*kl(1+q,0,1);for(const w of k)if(f>w.gr+.02){w.gr=f;w.T.kalb(f)}}}
// Herbst: in Hirschherden ringen ab und zu zwei Riesenhirsche (ki.js ringe). Nur wenn jemand in der Naehe ist und der Platz frei
function brunft(q,g){
 if(q<.45)return;const{S,J,W}=C;
 for(const h of S.herden){if(h.art!=='hirsch'||h.zug||h.br||h.falle)continue;const A=h.L.filter(w=>!w.tot&&!w.weg&&!w.jung&&!w.wund);if(A.length<2||A.some(w=>w.legende||w.verhalten||w.alarm>.2||!/grasen|wandern|schauen/.test(w.zu)))continue;
  const d=Math.hypot(J.p.x-h.mitte.x,J.p.z-h.mitte.z);if(d>170||d<30)continue;h.brT??=J.t+zf(3,20);if(J.t<h.brT)continue;h.brT=J.t+zf(70,160);
  A.sort((a,b)=>b.gr-a.gr);const[a,b]=A,x0=(a.p.x+b.p.x)/2,z0=(a.p.z+b.p.z)/2;
  for(let i=0;i<14;i++){const x=x0+zf(-12,12),z=z0+zf(-12,12);let frei=W.hw(x,z)>.5&&W.normale(x,z).y>.955;if(frei)W.stamm(x,z,9,()=>{frei=false});if(frei)W.felsNah(x,z,9,r=>{if(r.r>.6)frei=false});if(!frei)continue;
   h.br={a,b,x,z,w:Math.atan2(a.p.x-b.p.x,a.p.z-b.p.z),f:0,t:0,n:0,k:0};a.brunft=b.brunft=1;a.br1=b.br1=0;if(!g.br&&d<140){g.br=1;C.meldung(tw('brunft'),'',9000)}break}}}
export const unwetter={name:'unwetter',
 bereit(ctx){C=ctx;C.W.kippt=new Map;
  const g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(new Float32Array(400*4*3),3).setUsage(T.DynamicDrawUsage));g.setAttribute('q',new T.BufferAttribute(new Float32Array(400*4*2),2).setUsage(T.DynamicDrawUsage));const ix=[];for(let i=0;i<400;i++)ix.push(i*4,i*4+1,i*4+2,i*4+1,i*4+3,i*4+2);g.setIndex(ix);
  const m=material({name:'blitz',transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{uK:{value:0}},v:`attribute vec2 q;varying vec2 vq;void main(){vq=q;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,f:`varying vec2 vq;uniform float uK;void main(){if(uPass>.5)discard;float a=1.-abs(vq.x);a=pow(a,2.)*.35+smoothstep(.55,.9,a);gl_FragColor=vec4(vec3(17.,20.,30.)*a*vq.y*uK,1.);}`});
  bM=lagen(new T.Mesh(g,m),0);bM.frustumCulled=false;bM.renderOrder=940;bM.visible=false;C.K.S.add(bM)},
 auf(){an=true;kalt=100;bl=0;blT=9;const W=C.W;W.kippt.clear();const L=C.v5().baum||[],z=C.S.Uhr.zeit;C.v5().baum=L.filter(b=>z-b[3]<STEHT);if(!C.v5().baum.length)delete C.v5().baum;for(const b of C.v5().baum||[])lege(b[0],b[1],b[2]);W.neu=true},
 ab(){an=false;C.S.Uhr.blitz=0;bM.visible=false;for(const k of[...C.W.kippt.keys()])zeigFern(k,0);C.W.kippt.clear();C.W.sperren=(C.W.sperren||[]).filter(q=>!q.sturm);faelle.length=0;C.W.neu=true;holzWeg();tierWeg()},
 leere(){faelle.length=0;holzWeg();tierWeg()},
 schritt(dt){const{S,J,W}=C,u=S.Uhr,un=u.un,innen=drinnen(J.p);if(!an)return;
  // Blitz: heller Schlag, kurzes Nachflackern
  if(bl>0){blS+=dt;const f=blS<.05?1:blS<.10?.25:blS<.17?.85:blS<.22?.3:.6*Math.exp(-(blS-.22)*9);u.blitz=bl*f;bM.material.uniforms.uK.value=f*bA;if(blS>.8){bl=0;u.blitz=0;bM.visible=false}}
  if(un?.blitz>.05&&(blT-=dt*un.blitz)<0){blT=zf(3.5,15);if(!innen)this.blitze()}
  this.faellt(dt);
  if(innen){kalt=Math.min(100,kalt+8*dt);return}
  const w=U.uWind.value,st=u.sturm,wald=W.maske(J.p.x,J.p.z,0);
  // der Sturm schiebt; geduckt und im Wald weniger
  if(st>.35&&!J.reitet&&J.leben>0){const p=(st-.35)*2.1*(1-.75*J.hock)*(1-.55*wald)*(.8+.35*Math.sin(J.t*1.7)+.2*Math.sin(J.t*4.1));J.v.x+=w.x*p*(J.boden&&!J.schw?11:2)*dt;J.v.z+=w.y*p*(J.boden&&!J.schw?11:2)*dt}
  if(st>.3){laubT+=dt*(st-.2)*46;const c=C.K.C.position;while(laubT>1){laubT--;if(u.schnee>.4||W.wuestig>.5)continue;const a=Math.random()*6.28,r=zf(3,17),v=4+7*st;S.P.neu({art:4,x:c.x+Math.cos(a)*r-w.x*7,y:c.y+zf(-1.2,3.5),z:c.z+Math.sin(a)*r-w.y*7,vx:w.x*v,vy:zf(-.4,.8),vz:w.y*v,g:.6,br:.25,w:1.3,tr:1.6,s0:zf(.012,.034),l:zf(1.4,2.6),c:Math.random()<.6?[.22,.17,.07]:[.12,.14,.05],dr:zf(3,11),ein:.1})}}
  if(st>.8&&(baumT-=dt)<0){baumT=zf(16,42);this.baum()}
  this.frost(dt,u);this.flut(dt,u)},
 // Blitz irgendwo ringsum, selten ganz nah in einen Baum
 blitze(fern=null,nahe=false){const{S,J,W}=C,u=S.Uhr;let x,z,ziel=null;const c=C.K.C.position;
  if(nahe||Math.random()<.17){const L=[];W.baumNah(J.p.x,J.p.z,130,k=>{const b=W.bI,d=Math.hypot(b.x[k]-J.p.x,b.z[k]-J.p.z);if(d>16&&W.lagerBei(b.x[k],b.z[k]).d>30)L.push([b.x[k],b.z[k],b.m[k],b.y[k]])});L.sort((a,b)=>b[2]-a[2]);ziel=L[Math.random()*Math.min(12,L.length)|0]}
  if(ziel){x=ziel[0];z=ziel[1]}else{const a=J.yaw+Math.PI+zf(-2.4,2.4),r=fern??zf(260,1500);x=c.x+Math.sin(a)*r;z=c.z+Math.cos(a)*r}
  const h=ziel?ziel[3]+11*ziel[2]:W.hoehe(x,z),d=Math.hypot(x-c.x,z-c.z);netz(x,h,z,d);bl=kl(1.5/(1+d/420),.25,1.4);blS=0;bA=1;bM.visible=true;
  donner(d);
  if(ziel){const p=new V(x,ziel[3]+1,z);S.P.spaene(new V(x,h-3,z),26);for(let i=0;i<22;i++)S.P.neu({art:1,x,y:h-2,z,vx:zf(-5,5),vy:zf(-1,6),vz:zf(-5,5),g:8,s0:.02,l:zf(.5,1.3),c:[16,9,3]});V5.ruf('blitz',p);for(const w of S.tiere)if(!w.tot)w.hoere(p,160);S.Kl.schreck(p.clone(),120);if(Math.hypot(J.p.x-x,J.p.z-z)<4.5&&J.leben>0)J.schaden(55,'blitz')}
  else for(const w of S.tiere)if(!w.tot&&!w.zahm&&d<700)w.alarm=Math.min(1.2,w.alarm+.25);
  return[Math.round(x),Math.round(z),Math.round(d),!!ziel]},
 // Orkan: ein Baum in der Naehe faellt mit dem Wind
 baum(){const{J,W}=C,b=W.bI,L=[];W.baumNah(J.p.x,J.p.z,75,k=>{const d=Math.hypot(b.x[k]-J.p.x,b.z[k]-J.p.z);if(d>9&&b.a[k]<8/* Urwaldriesen stehen fest */&&b.m[k]>.5&&W.lagerBei(b.x[k],b.z[k]).d>38&&!W.kippt.has(kk(b.x[k],b.z[k])))L.push(k)});if(!L.length||faelle.length>1)return null;
  const k=L[Math.random()*L.length|0],w=U.uWind.value,a=Math.atan2(w.x,w.y)+zf(-.4,.4),r=Math.round(((a/6.2831853)%1+1)%1*64)%64;faelle.push({x:b.x[k],z:b.z[k],y:b.y[k],m:b.m[k],r,a:r/64*6.2831853,t:0,w:.012,v:0});
  C.S.ton.spiel('treffer_holz',1,new V(b.x[k],b.y[k]+2,b.z[k]),.45);return[b.x[k],b.z[k]]},
 faellt(dt){const{S,J,W}=C;for(let i=faelle.length-1;i>=0;i--){const f=faelle[i];f.t+=dt;f.v+=Math.sin(Math.max(f.w,.02))*2.1*dt;f.w+=f.v*dt;const hang=Math.atan2(W.hoehe(f.x+Math.sin(f.a)*8,f.z+Math.cos(f.a)*8)-W.hoehe(f.x,f.z),8),end=kl(1.5-hang,.9,1.62);
   const neig=Math.min(f.w,end);W.kippt.set(kk(f.x,f.z),f.r+Math.min(.999,neig/1.62));W.neu=true;
   if(f.w>=end){faelle.splice(i,1);const wert=f.r+Math.min(.999,end/1.62);lege(f.x,f.z,wert);const v5=C.v5();(v5.baum??=[]).push([+f.x.toFixed(2),+f.z.toFixed(2),+wert.toFixed(3),Math.round(S.Uhr.zeit)]);while(v5.baum.length>40){const q=v5.baum.shift();hebe(q[0],q[1])}
    const lang=LANG*f.m;for(let q=1;q<9;q++){const x=f.x+Math.sin(f.a)*lang*q/9,z=f.z+Math.cos(f.a)*lang*q/9;S.P.staub(x,W.hoehe(x,z),z,1.6)}
    const p=new V(f.x+Math.sin(f.a)*lang*.5,f.y,f.z+Math.cos(f.a)*lang*.5);krach(J.p.distanceTo(p));S.Kl.schreck(p.clone(),50);for(const w of S.tiere)if(!w.tot)w.hoere(p,70);
    // wer in der Fallrichtung steht
    const treff=(q,r)=>{const ex=q.x-f.x,ez=q.z-f.z,l=ex*Math.sin(f.a)+ez*Math.cos(f.a);return l>.5&&l<lang*.9&&Math.abs(ex*Math.cos(f.a)-ez*Math.sin(f.a))<r};
    if(J.leben>0&&treff(J.p,.9)){J.schaden(62,'baum')}J.schuettel=Math.max(J.schuettel,kl(1.4-J.p.distanceTo(p)/45,0,1.2));for(const w of[...S.tiere,...S.kaempfer||[]])if(!w.tot&&!w.zahm&&w.partei!=='clan'&&!w.kind&&treff(w.p,1))w.treffer('Rumpf',130,new V(Math.sin(f.a),-.4,Math.cos(f.a)),null,{wucht:1})}}},
 // Schneesturm: ohne Feuer, Fackel, Zelt oder Hoehle sinkt die Waerme, danach das Leben
 frost(dt,u){const{J,S,W}=C;const hart=u.dicht>.25?u.dicht:0;let warm=0;
  if((kT-=dt)<0){kT=.5;this.w=0;for(const q of W.feuer)if(q.an&&q.k>.1&&Math.hypot(q.x-J.p.x,q.z-J.p.z)<8)this.w=1;if(J.waffe==='fackel')this.w=Math.max(this.w,.55);if(S.schutz?.(J.p))this.w=Math.max(this.w,.8)}
  warm=this.w||0;const nass=J.schw?2.2:0;if(hart||nass&&u.schnee>.3)kalt=kl(kalt-(hart*1.15*(1-.35*W.maske(J.p.x,J.p.z,0))*(1-ruestung.warm)+nass)*(1-warm)*dt+warm*5*dt,0,100);else kalt=Math.min(100,kalt+(3+5*warm)*dt);
  if(kalt<=0&&J.leben>0){this.fT=(this.fT||0)-dt;if(this.fT<0){this.fT=2.5;J.schaden(4,'kaelte')}}
  if(kalt<55&&hart&&!this.fr){this.fr=1;C.meldung(tx('frierst'),'boese',5200)}if(kalt>85)this.fr=0;
  if(kalt<40)J.kraft=Math.min(J.kraft,35+kalt)},
 // Flut: wer im Tiefen steht, sucht hoeheren Grund; Baumstaemme treiben den Fluss hinab
 flut(dt,u){const{S,J,W}=C,p=u.pegel;if((hT-=dt)<0){hT=.5;if(p>.15)for(const w of S.tiere){if(w.tot||w.zahm)continue;const h=W.hw(w.p.x,w.p.z);if(h<.5){const n=W.normale(w.p.x,w.p.z,_v),l=Math.hypot(n.x,n.z);let x=-n.x,z=-n.z;if(l<.03){const s=Math.sign(w.p.x-fluss(w.p.z))||1;x=s;z=0}const q=Math.hypot(x,z);w.not5=1.2;w.notX=w.p.x+x/q*24;w.notZ=w.p.z+z/q*24;w.alarm=Math.max(w.alarm,.8)}}}
  this.treib(dt,p)},
 treib(dt,p){const{S,J,W,K}=C;const nah=p>.35&&Math.abs(J.p.x-fluss(J.p.z))<150&&Math.abs(J.p.z)<900;if(!nah){if(holz&&p<.2)holzWeg();if(!holz)return}
  if(!holz){const b=W.steinSatz,g=stammG();holz=lagen(new T.InstancedMesh(g,S.mat,9),0,1,2);holz.frustumCulled=false;K.S.add(holz);hL=Array.from({length:9},(_,i)=>({z:J.p.z-zf(-110,130),x:0,o:zf(-.6,.6),r:zf(0,6.28),s:zf(.7,1.25),d:zf(-.3,.3),ph:zf(0,6)}));for(const l of hL)l.x=fluss(l.z)+l.o*14}
  hL.forEach((l,i)=>{const v=1.1+1.6*p;l.z+=v*dt;l.x+=((fluss(l.z)+l.o*(10+14*p)+Math.sin(l.z*.05+l.ph)*3)-l.x)*(1-Math.exp(-dt*.8));l.r+=l.d*dt*.5;if(l.z-J.p.z>150||l.z-J.p.z<-170){l.z=J.p.z-zf(100,150);l.x=fluss(l.z)+l.o*14}
   const y=(W.pegel||0)-.05+.05*Math.sin(S.zeit*1.4+l.ph);_e.set(.05*Math.sin(S.zeit+l.ph),l.r,.04);_m.compose(_v.set(l.x,W.hw(l.x,l.z)>-.25?-60:y,l.z),_q.setFromEuler(_e),_s.setScalar(l.s));holz.setMatrixAt(i,_m);
   const ex=J.p.x-l.x,ez=J.p.z-l.z,la=ex*Math.sin(l.r)+ez*Math.cos(l.r),q=Math.abs(ex*Math.cos(l.r)-ez*Math.sin(l.r));l.zu=(l.zu||0)-dt;if(J.schw&&!J.unter&&Math.abs(la)<2.4*l.s&&q<.65&&l.zu<0&&J.leben>0){l.zu=3;J.v.z+=v*1.6;J.schaden(13,'treibholz');S.ton.spiel('treffer_holz',.9,J.p,.7)}});holz.instanceMatrix.needsUpdate=true},
 // Ankuendigung, Beginn und Ende, je einmal
 selten(){const{S,J}=C,u=S.Uhr;if(!an||u.fest&&!V5.teile.find(x=>x.name==='feste')?.trocken)return;this.winter(u);schneetier(u);if(u.fest)return;/* an einem Festabend haelt feste5.js nur den Himmel an, der Winter geht weiter */const p=naechstes(u.zeit,u.zwang),g=w5();if(p){const t=u.zeit-p.ab;if(g.ab!==p.ab){if(t>-1.3){g.ab=p.ab;g.n=0}}
   if(g.ab===p.ab){if(g.n===0&&t<0){g.n=1;C.meldung(tx('naht.'+p.art),'boese',7000)}else if(g.n<2&&t>(p.art==='flut'?2.7:.2)){g.n=2;g.art=p.art;if(p.art==='flut'&&!drinnen(J.p)){const z=J.p.z-55,x=fluss(z);if(Math.abs(J.p.x-x)<230)S.ton.spiel('damm_bricht',1.2,{x,y:1,z})}if(!drinnen(J.p))C.karte(tx('titel.'+p.art),tx('text.'+p.art),8000)}}}
  if(g.n===2&&g.art&&u.zeit>=g.ab+({gewitter:3.6,sturm:6,orkan:4.6,schneesturm:6,flut:15}[g.art]||6)-.3){C.meldung(tx('vorbei.'+g.art),'gut');delete g.art;g.n=3}},
 zeit(h,sprung){if(sprung)kalt=100},
 // Der wiederkehrende Winter (unwetterplan.js jahreswinter). Stand v5.wetter.win={nr,s,vor,tot}: s 1 angekuendigt, 2 mittendrin. Im gemeinsamen Clan rechnet nur der Gastgeber
 winter(u){
  const v=C.v5();if(C.S.gast&&!v.runde){/* Stand kommt vom Gastgeber: hier nur, was davon zu sehen ist (Leute am Feuer, keine Kraniche) */const g=v.wetter?.win,s=g?.s||0;C.S.winter=s===2;C.S.saat=v.wetter?.saat||1;if(this.gs!==undefined&&s>this.gs)s===1?C.karte(tw('nahtTitel'),tw('naht',WVOR),9000):C.karte(tw('titel'),tw(g.vor?'textGut':'text'),9000);this.gs=s;return}/* Clan gegen Clan: jeder rechnet fuer seinen eigenen */const g=w5().win,jn=jahrAn();if(!jn){if(g){if(v.winterHunger===WHUNGER)delete v.winterHunger;delete v.wetter.win;delete v.wetter.saat}C.S.winter=0;C.S.saat=1;return}
  const w=jahreswinter(u.zeit),drin=u.zeit>=w.ab;
  if(g?.nr!==w.nr){if(g?.s===2){// ueberstanden
    if(v.winterHunger===WHUNGER)delete v.winterHunger;const gut=!g.tot;if(gut){const n=ansehen(v,'winter',g.vor?1.5:1);if(n)V5.ruf('ansehen',n,'winter');anlass(v,'winter')}C.merke?.(gut?'winter':'winterTot');C.karte(tw('endeTitel'),tw(gut?'endeGut':'endeTot'),8000);C.sichern()}
   v.wetter.win={nr:w.nr,s:0};C.S.winter=0;return}
  C.S.winter=g.s===2;if(g.s===2){this.woelfe(u,w,g);this.langeNacht(u,w,g)}
  // Herbst: Sammeln bringt mehr (garten.js). Fruehling: die Saat waechst schneller (garten.js, gross.js)
  const q=drin?0:jahreszeit(u.zeit);C.S.saat=q<-.3?1.4:1;if(q<-.3)v.wetter.saat=1.4;else delete v.wetter.saat;
  jungtiere(q);brunft(q,g);
  if(q>.4&&!g.h&&!g.s){g.h=1;C.meldung(tw('herbst'),'gut',9000);C.sichern()}else if(q<-.3&&!g.f&&w.ab-u.zeit<283){g.f=1;C.meldung(tw('fruehling'),'gut',9000);C.sichern()}
  /* ein Zug Kraniche ist nah (kleintiere.js): einmal im Jahr ein Wort dazu */if(C.S.Kl.zugDa){C.S.Kl.zugDa=0;if(q>.45&&!g.kz&&C.J.an){g.kz=1;C.meldung(tw('kraniche'),'',9000)}}
  if(!g.s&&!drin&&w.ab-u.zeit<52){g.s=1;C.karte(tw('nahtTitel'),tw('naht',WVOR),9000);C.tipp?.('winter12',tw('tipp'));C.Lb.G?.ziel?.();C.sichern()}
  else if(g.s<2&&drin){const vor=g.s===1;g.vor=vor&&C.D.tage>=WVOR?1:0;g.s=2;v.winterHunger=WHUNGER;C.karte(tw('titel'),tw(!vor?'text':g.vor?'textGut':'textKnapp'),9000);if(g.vor){const n=ansehen(v,'winter',.5);if(n)V5.ruf('ansehen',n,'winter')}C.Lb.G?.ziel?.();C.sichern()}},
 // Fest der langen Nacht: am zweiten Winterabend (der Winter beginnt um 6 Uhr) kommen alle von selbst am Feuer zusammen (feste5.js), es kostet nichts
 langeNacht(u,w,g){if(g.fest||u.zeit<w.ab+32||u.zeit>w.ab+40.5||C.S.Si.L.length<3)return;g.fest=1;V5.teile.find(x=>x.name==='feste')?.plane({art:'fest',n:'winter'});C.meldung(tw('festNaht'),'gut',9000);C.sichern()},
 // Hungrige Woelfe: in beiden Winternaechten gegen drei Uhr. Zwei erlegte oder eine geschlossene Palisade halten sie ab, sonst fehlt ein Teil des Vorrats
 woelfe(u,w,g){const n=g.wolf||0;if(n>1||u.zeit<w.ab+21+24*n)return;g.wolf=n+1;const tot=g.beute||0;g.beute=0;if(n&&u.zeit>w.ab+47)return;const[x,z]=C.S.W.lager,D=C.D,v=C.v5();
  if(tot>=2){const a=ansehen(v,'winter',.25);C.meldung(tw('wolfWeg'),'gut');if(a)V5.ruf('ansehen',a,'winter')}
  else if(C.S.W.wall?.geschuetzt?.({x,z}))C.meldung(tw('wolfZaun'),'gut');
  else{const m=Math.min(D.v.vorrat*.3,D.jeTag*.8);if(m<D.jeTag*.1)return;D.v.vorrat-=m;C.meldung(tw('wolfRaub',C.zahl(m/D.jeTag,1)),'boese',11000);C.Lb.G?.ziel?.()}C.sichern()},
 hoert:{erlegt(n){const g=C.v5().wetter?.win;if(n?.w?.jung&&n.meins&&g&&!g.jt){g.jt=1;C.meldung(tw('jungtier'),'',8000)}if(g?.s===2&&n?.art==='wolf'&&!n.klein&&nacht(C.S.Uhr.stunde))g.beute=(g.beute||0)+1},
  gastErlegt(n){const g=C.v5().wetter?.win;if(g?.s===2&&n?.art==='wolf'&&nacht(C.S.Uhr.stunde))g.beute=(g.beute||0)+1},
  szene(e){if(e.art==='fest'&&e.n==='winter')C.merke?.('langeNacht')},
  tod(d){const g=C.v5().wetter?.win;if(g?.s===2&&d?.stamm==='clan')g.tot=1}},
 gruss(P){const s=an&&!P.fremd&&P.d?.stamm==='clan'?C.v5().wetter?.win?.s:0;if(s===2&&C.S.schneetier&&stufe(P.d)==='kind'){const L=tw('grussTier');return[L[Math.random()*L.length|0]]}if(!s&&an&&!P.fremd&&P.d?.stamm==='clan'&&Math.abs(U.uJz.value)>.4&&Math.random()<.3){const L=tw(U.uJz.value>0?'grussHerbst':'grussFruehling');return[L[Math.random()*L.length|0]]}if(!s||Math.random()<.45)return;const L=tw(s===1?'grussVor':'grussMitte');return[L[Math.random()*L.length|0]]},
 ziele(){const L=[];if(an&&C.v5().wetter?.win?.s===1){const T_=C.D.tage;L.push({text:tw('ziel',C.zahl(Math.min(T_,99),1),WVOR),art:T_>=WVOR?'gut':''})}if(kalt<92&&C.S.Uhr.dicht>.2)L.push({text:tx('waerme',Math.round(kalt)),art:kalt<45?'boese':undefined});return L},
 get kalt(){return kalt},set kalt(x){kalt=x},get faelle(){return faelle}};
const LANG=15,_v=new V,_s=new V,_q=new T.Quaternion,_e=new T.Euler(0,0,0,'YXZ'),_m=new T.Matrix4;
// gefallener Stamm: Bild, Kollision, Fernbild
function lege(x,z,wert){const W=C.W;if(W.gerodet?.(x,z))return;W.kippt.set(kk(x,z),wert);zeigFern(kk(x,z),1);const a=Math.floor(wert)/64*6.2831853;let m=1;W.baumNah(x,z,1,k=>{if(kk(W.bI.x[k],W.bI.z[k])===kk(x,z))m=W.bI.m[k]});W.sperren??=[];for(let q=1;q<LANG*m*.62;q+=.55){const s=[x+Math.sin(a)*q,z+Math.cos(a)*q,.42];s.sturm=kk(x,z);W.sperren.push(s)}W.neu=true}
function hebe(x,z){const W=C.W,k=kk(x,z);W.kippt.delete(k);zeigFern(k,0);W.sperren=W.sperren.filter(q=>q.sturm!==k)}
function zeigFern(k,w){C.W.zeigFern(new Set([k]),w)}
// ---------- Das Schneetier ----------
// Am zweiten Wintertag haben die Kinder ein kleines Mammut aus Schnee gebaut und spielen darum herum. Stand v5.wetter.tier=[x,z,yaw] neben dem Lager; mit dem Schnee sackt es zusammen
let tier=null;const PI2=Math.PI*2;
function tierForm(){
 const f=new Form,W=[.80,.84,.89],R=k=>1+.012*Math.sin(k*5.3)+.022*Math.sin(k*2.3+1.7);
 const ball=(x,y,z,a,b,c,farbe=W,n=16,rau=1)=>f.platte((u,v)=>{const t=-u*PI2,p=.03+v*(Math.PI-.06),k=rau?1+(R(Math.sin(t)*3+p*4+x*9)-1)*rau+(R(Math.cos(t)*4-p*3+z*7)-1)*rau:1;return v3(x+Math.sin(p)*Math.sin(t)*a*k,y+Math.cos(p)*b*k,z+Math.sin(p)*Math.cos(t)*c*k)},n,Math.round(n*.7),farbe,0);
 ball(0,-.02,.02,.52,.12,.70,W,20,.6);/* zusammengeschobener Schnee */ball(0,.58,-.06,.35,.33,.50,W,20);ball(0,.80,.12,.24,.22,.26);/* Buckel */ball(0,.84,.46,.225,.24,.215,W,18);ball(0,1.06,.44,.13,.10,.13);
 for(const s of[-1,1]){for(const z of[-.32,.26])f.rohr([v3(s*.21,.02,z),v3(s*.20,.28,z),v3(s*.17,.55,z*.9)],t=>.135-.015*t,W,0,{seg:6,sub:10});ball(s*.225,.83,.36,.045,.13,.10);
  f.rohr([v3(s*.10,.70,.60),v3(s*.19,.52,.76),v3(s*.20,.50,.93),v3(s*.11,.60,1.04)],t=>.019*(1-.6*t),[.19,.12,.07],0,{seg:12,sub:6});ball(s*.10,.90,.655,.024,.026,.020,[.03,.03,.035],8,0)}
 f.rohr([v3(0,.80,.62),v3(0,.60,.76),v3(.01,.34,.78),v3(.03,.15,.84),v3(.05,.15,.96)],t=>.088-.040*t,W,0,{seg:14,sub:10});f.rohr([v3(0,.72,-.54),v3(.02,.52,-.62)],.022,W,0,{seg:3,sub:6});return f}
// Schnee, von Hand geklopft: koernig und matt, im Schatten blaeulich; Hauer und Augen sind Holz und Stein
let tierMat=null;const schneeStoff=()=>tierMat??=material({name:'schneetier',v:`attribute vec4 farbe;varying vec3 vP,vN,vL;varying vec4 vC;void main(){vL=position;vC=farbe;vP=(modelMatrix*vec4(position,1.)).xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
 f:`varying vec3 vP,vN,vL;varying vec4 vC;void main(){if(uPass>.5){gl_FragColor=vec4(1.);return;}float s=step(.5,vC.g);vec3 n=normalize(vN),V=normalize(cameraPosition-vP),w=abs(n);vec2 q=w.y>w.x&&w.y>w.z?vL.xz:w.x>w.z?vL.zy:vL.xy;vec4 a=texture(uRausch,q*.55),b=texture(uRausch,q*2.3+.3);
  n=normalize(n+((vec3(a.r,a.g,a.b)-.5)*.10+(vec3(b.b,b.r,b.g)-.5)*.24)*s);float tief=smoothstep(.30,.62,a.g*.6+b.r*.4);vec3 c=mix(vC.rgb,mix(vec3(.70,.75,.83),vec3(.88,.90,.93),tief),s);
  float sh=schatten(vP,normalize(vN))*smoothstep(-.02,.18,dot(normalize(vN),uSonne));c=beleuchte(c,mix(.7,.82,s),vec3(.02),n,V,vP,mix(1.,.78+.22*tief,s),sh);gl_FragColor=vec4(nebel(c,vP),1.);}`});
function tierPlatz(){const W=C.W,[lx,lz]=W.lager,n=new V,O=Object.entries(ORT).filter(([k])=>!/^schnee/.test(k)).map(q=>q[1]);
 for(let i=0;i<260;i++){const r=.75*Math.sqrt(i),a=i*2.4,x=8+Math.sin(a)*r,z=7.4+Math.cos(a)*r;if(Math.abs(x-1.5)<3.4&&z>5||Math.hypot(x,z)<5.5||Math.hypot(x,z)>24)continue;const gx=lx+x,gz=lz+z;if(W.hoehe(gx,gz)<.35||W.normale(gx,gz,n).y<.965)continue;
  if((W.sperren||[]).some(q=>Math.hypot(q[0]-gx,q[1]-gz)<q[2]+1.5)||O.some(o=>Math.hypot(o.x-x,o.z-z)<1.25))continue;return[+x.toFixed(2),+z.toFixed(2),Math.atan2(-x,-z)+.9]}return null}
function tierWeg(){if(!tier)return;C.S.K.S.remove(tier.m);tier.m.geometry.dispose();C.W.sperren=(C.W.sperren||[]).filter(q=>!q.schnee);for(let i=0;i<7;i++)delete ORT['schnee'+i];tier=null;C.S.schneetier=0;C.S.Si?.an&&C.S.Si.wege?.baue()}
function schneetier(u){
 const g=C.v5().wetter,win=g?.win,liegt=U.uSchnee.value;
 if(!C.S.gast||C.v5().runde){// wer rechnet, siehe winter()
  if(win?.s===2&&!g.tier&&win.tier!==win.nr&&u.zeit>jahreswinter(u.zeit).ab+27&&u.stunde>9&&u.stunde<17&&liegt>.5&&Object.values(C.v5().leute).filter(d=>d.stamm==='clan'&&!d.tot&&stufe(d)==='kind').length){win.tier=win.nr;const p=tierPlatz();if(p){g.tier=p;if(!drinnen(C.J.p)&&Math.hypot(C.J.p.x-C.W.lager[0],C.J.p.z-C.W.lager[1])<60)C.meldung(tw('tier'),'gut');C.sichern()}}
  if(g?.tier&&win?.s!==2&&liegt<.16&&!drinnen(C.J.p)){delete g.tier;C.sichern()}}
 const p=g?.tier;if(!Array.isArray(p)){tierWeg();return}
 const[lx,lz]=C.W.lager;if(tier&&(tier.x!==p[0]||tier.z!==p[1]))tierWeg();
 if(!tier){const m=teil(tierForm(),schneeStoff(),0,1,3);m.frustumCulled=true;m.matrixAutoUpdate=true;m.position.set(lx+p[0],C.W.hoehe(lx+p[0],lz+p[1]),lz+p[1]);m.rotation.y=p[2];C.S.K.S.add(m);tier={m,x:p[0],z:p[1]};
  const q=[lx+p[0],lz+p[1],.82];q.schnee=1;(C.W.sperren??=[]).push(q);for(let i=0;i<4;i++){const a=p[2]+[.75,-.8,2.3,-2.4][i],x=p[0]+Math.sin(a)*1.45,z=p[1]+Math.cos(a)*1.45;ORT['schnee'+i]={x,z,yaw:a+Math.PI}}
  // drei Plaetze zum Schneeballwerfen, vier Schritte weg auf freiem Schnee; fehlt auch nur einer, bleibt es beim Spielen
  const F=[];for(let i=0;i<24&&F.length<3;i++){const a=p[2]+i*2.4,x=p[0]+Math.sin(a)*4.1,z=p[1]+Math.cos(a)*4.1,gx=lx+x,gz=lz+z;if(Math.hypot(x,z)<4.6||C.W.hoehe(gx,gz)<.35||C.W.sperren.some(s=>!s.schnee&&(Math.hypot(s[0]-gx,s[1]-gz)<s[2]+.8||Math.hypot(s[0]-(gx+q[0])/2,s[1]-(gz+q[1])/2)<s[2]+.35))||F.some(o=>Math.hypot(o.x-x,o.z-z)<2)||Object.values(ORT).some(o=>Math.hypot(o.x-x,o.z-z)<1.5))continue;F.push({x,z,yaw:a+Math.PI})}if(F.length===3)F.forEach((o,i)=>ORT['schnee'+(4+i)]=o);C.S.Si?.an&&C.S.Si.wege?.baue()}
 C.S.schneetier=win?.s===2&&liegt>.4?1:0;const k=sm(liegt,.08,.62);tier.m.scale.set(.86+.14*k,Math.max(.12,k),.86+.14*k);tier.m.visible=Math.hypot(C.J.p.x-lx-p[0],C.J.p.z-lz-p[1])<160}
function holzWeg(){if(holz){C.K.S.remove(holz);holz.dispose();holz=null}}
let sG=null;function stammG(){if(sG)return sG;const f=new Form,P=[-2.3,-1.2,0,1.2,2.3].map(z=>v3(.07*Math.sin(z*1.3),.05*Math.cos(z*1.7),z));f.rohr(P,[.25,.23,.215,.19,.15],[.50,.52,.48],RI2,{seg:11,sub:3,uv:.6,rau:.07});
 for(const[z,x,y]of[[-1.1,.55,.25],[.3,-.42,.40],[1.3,.30,.42]])f.rohr([v3(0,0,z),v3(x*.6,y*.7,z+.12),v3(x,y,z+.34)],[.065,.045,.014],[.55,.44,.35],RI2,{seg:7,sub:2,uv:.2});return sG=f.geo()}
// Blitz als gezacktes Band zur Kamera, mit Aesten
function netz(x,y,z,d){const g=bM.geometry,P=g.attributes.position,Q=g.attributes.q,c=C.K.C.position;let n=0;const br=Math.max(.16,d*.0021),r=_v.set(z-c.z,0,c.x-x).normalize(),rx=r.x,rz=r.z;
 const zug=(a,b,w,h,tief)=>{const L=[a,b];for(let s=a.distanceTo(b)*.11,q=0;q<tief;q++,s*=.52)for(let i=L.length-1;i>0;i--){const m=L[i].clone().add(L[i-1]).multiplyScalar(.5);m.x+=zf(-s,s);m.z+=zf(-s,s);m.y+=zf(-s,s)*.4;L.splice(i,0,m)}
  for(let i=0;i+1<L.length&&n<400;i++,n++){const u=L[i],v=L[i+1],t=1-i/L.length*.4;[[u,-1],[u,1],[v,-1],[v,1]].forEach(([p,s],k)=>{P.setXYZ(n*4+k,p.x+rx*s*w*t,p.y,p.z+rz*s*w*t);Q.setXY(n*4+k,s,h*t)})}return L};
 const oben=new V(x+zf(-70,70),y+Math.max(300,Math.min(620,d*.75)),z+zf(-70,70)),L=zug(oben,new V(x,y,z),br,1,6);
 for(let i=0;i<5;i++){const a=L[8+Math.random()*(L.length*.75)|0],l=zf(40,130);zug(a.clone(),new V(a.x+zf(-l,l),a.y-l*zf(.5,1.1),a.z+zf(-l,l)),br*.55,.42,4)}
 g.setDrawRange(0,n*6);P.needsUpdate=Q.needsUpdate=true}
// Rueckfall, solange die Klaenge noch laden, und fuer krachendes Holz: Rauschen, nah ein harter Schlag, fern langes Grollen
let dB=null;function rausch(ac){if(dB)return dB;const sr=ac.sampleRate,b=[];for(let v=0;v<2;v++){const n=sr*6|0,B=ac.createBuffer(1,n,sr),D=B.getChannelData(0),S=Array.from({length:14},()=>[Math.random()**1.6*3.6,zf(.35,1),zf(.12,.7)]);S[0]=[0,1.2,.35];let a=0,c=0,y=0,z=0,mx=0;for(let i=0;i<n;i++){const t=i/sr;let e=0;for(const s of S)if(t>s[0])e+=s[1]*Math.min(1,(t-s[0])*90)*Math.exp(-(t-s[0])/s[2]);a+=(Math.random()*2-1-a)*.085;c+=(a-c)*.35;y+=(Math.random()*2-1-y)*.016;z+=(y-z)*.03;/* tiefes Rollen um 60 bis 120 Hz */const h=(Math.random()*2-1)*Math.exp(-t*9)*.35;D[i]=(c*1.5+z*9+h)*e*Math.min(1,(6-t)/1.5);mx=Math.max(mx,Math.abs(D[i]))}for(let i=0;i<n;i++)D[i]/=mx;b.push(B)}return dB=b}
function klang(v,r,tief,warte,puffer){const t=C.S.ton,ac=t.ac;if(!ac||ac.state!=='running'||t.stumm||!t.eff)return;const s=ac.createBufferSource(),g=ac.createGain(),f=ac.createBiquadFilter();s.buffer=puffer||rausch(ac)[Math.random()*2|0];s.playbackRate.value=r;f.type='lowpass';f.frequency.value=tief;g.gain.value=v;s.connect(f).connect(g).connect(t.eff);s.onended=()=>g.disconnect();s.start(ac.currentTime+warte)}
// donner_nah ist der Schlag, donner_fern das Grollen; dazwischen wechselt es zufaellig. Die Luft daempft beide weiter, je ferner desto dumpfer
function donner(d){const b=C.S.ton.b[(d<zf(380,760)?'donner_nah':'donner_fern')+(Math.random()*2|0)];if(b){klang(kl(1.9*Math.exp(-d/900),.18,1.9),zf(.92,1.08),Math.max(700,12000*Math.exp(-d/420)),d/343,b);return}klang(kl(1.3*Math.exp(-d/900),.12,1.3),zf(.8,1.1),Math.max(170,7000*Math.exp(-d/210)),d/343)}
function krach(d){klang(kl(1-d/110,.1,.9),1.7,Math.max(300,3000*Math.exp(-d/60)),d/343)}
