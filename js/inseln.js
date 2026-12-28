// Inseln: wer sie als Erster betritt, findet etwas. Lage und Form stehen in plaetze.js (INSELN), das Gelaende bauen plaetze.js und land.js
//
// Stand: v5.insel={war:{id:Tag},leer:{'id.nr':Tag}}. Was geholt ist, waechst oder treibt nach WIEDER Tagen neu an
import {T} from './kern.js';import {WEIT} from './modus.js';import {INSELN,inselH,IT} from './plaetze.js';import {Form,C as FARBE,v3,zufall} from './form.js';import {RI} from './lager.js';import {Graeber} from './grab.js';import {mesh,einbaumForm,paddelForm} from './bootform.js';import * as R from './rang.js';
const hyp=Math.hypot,PI=Math.PI,SICHT=330,tx=(k,...a)=>C.t('v8.insel.'+k,...a);
const WIEDER={nest:3,vogel:3,feuer:5,treib:6,beeren:4,kreis:1};
let C=null,an=false,L=[],G5=null;
const st=()=>{const v=C.v5(),i=v.insel??={};i.war??={};i.leer??={};return i};
const voll=(id,n)=>{const t=st().leer[id+'.'+n];return t===undefined||C.S.Uhr.tag-t>=WIEDER[id]};
const nimm=(id,n)=>{st().leer[id+'.'+n]=C.S.Uhr.tag};
// ---------- Formen ----------
const F={};const einmal=(k,f)=>F[k]??=f();
// flaches Nest aus Zweigen, die Eier liegen als eigene Form darin
const nestForm=()=>einmal('nest',()=>{const f=new Form,q=zufall(77);for(let i=0;i<46;i++){const a=q()*6.283,r=.15+.10*q(),h=.02+.07*q()+.05*(1-Math.abs(r-.20)/.06),b=a+.55+.5*q(),s=.10+.07*q();const o=v3(Math.cos(a)*r,h,Math.sin(a)*r),d=v3(-Math.sin(b)*s,.012*(q()-.5),Math.cos(b)*s);f.rohr([o.clone().sub(d),o,o.clone().add(d)],[.0032,.0050,.0022],q()<.4?FARBE.dunkel:[.30,.22,.13],0,{seg:5,sub:2,deckel:0})}
 f.platte((u,v)=>{const a=u*6.283,r=v*.20;return v3(Math.cos(a)*r,.015+.9*r*r,Math.sin(a)*r)},18,4,()=>[.15,.11,.07],1);return f.geo()});
const eierForm=()=>einmal('eier',()=>{const f=new Form,q=zufall(5);for(const[x,z,a]of[[-.035,-.02,.4],[.042,-.028,2.1],[.004,.045,4.2]]){const c=[.60+.06*q(),.66,.58],d=v3(Math.cos(a)*.026,.004,Math.sin(a)*.026),o=v3(x,.052,z);f.rohr([o.clone().addScaledVector(d,-1.12),o.clone().addScaledVector(d,-.75),o,o.clone().addScaledVector(d,.8),o.clone().addScaledVector(d,1.28)],[.002,.0145,.0215,.0155,.002],c,0,{seg:12,sub:4,deckel:0})}return f.geo()});
// dunkle Knollen im hellen Gestein, dazu Abschlaege am Boden
const knollenForm=()=>einmal('knollen',()=>{const f=new Form,q=zufall(19);for(let i=0;i<6;i++){const a=q()*6.283,r=.10+.32*q(),o=v3(Math.cos(a)*r,.05+.06*q(),Math.sin(a)*r),d=v3(q()-.5,(q()-.5)*.5,q()-.5).normalize().multiplyScalar(.07+.06*q());f.rohr([o.clone().sub(d),o.clone().addScaledVector(d,-.6),o,o.clone().addScaledVector(d,.65),o.clone().add(d)],[.010,.055,.074,.050,.008],q()<.35?[.42,.40,.36]:[.10,.098,.10],0,{seg:9,sub:4,rau:.16})}
 for(let i=0;i<9;i++){const a=q()*6.283,r=.25+.45*q();f.klinge(v3(Math.cos(a)*r,.014,Math.sin(a)*r),v3(Math.cos(a*3),.05,Math.sin(a*3)).normalize(),v3(-Math.sin(a*3),.02,Math.cos(a*3)).normalize(),.05+.05*q(),.030,.008,i)}return f.geo()});
const holzForm=()=>einmal('holz',()=>{const f=new Form,q=zufall(23);for(let i=0;i<9;i++){const l=1.1+2.4*q(),r=.05+.07*q(),x=(q()-.5)*3.2,z=(q()-.5)*1.6,a=q()*.9-.45,d=v3(Math.cos(a),(q()-.4)*.14,Math.sin(a)).multiplyScalar(l/2),o=v3(x,r*.8+.10*q(),z);f.rohr([o.clone().sub(d),o.clone().add(v3(0,.05*q(),.05*q())),o.clone().add(d)],[r,r*.92,r*.62],[.50,.47,.42],0,{seg:9,sub:6,rau:.10})}return f.geo()});
const buendelForm=()=>einmal('buendel',()=>{const f=new Form;f.rohr([v3(-.34,.13,0),v3(-.26,.15,0),v3(0,.16,.02),v3(.26,.15,0),v3(.34,.13,0)],[.04,.13,.155,.13,.04],FARBE.leder,2,{seg:14,sub:6,flach:.8,rau:.08});for(const x of[-.16,.16])f.wickel(v3(x-.02,.155,.01),v3(x+.02,.155,.01),.15,3,.006,FARBE.sehne);return f.geo()});
const harzForm=()=>einmal('harz',()=>{const f=new Form,q=zufall(9);for(let i=0;i<5;i++){const a=(q()-.5)*.9,y=.95+.55*q(),h=.05+.09*q(),r=.010+.010*q(),p=(k,e)=>v3(Math.sin(a)*(1+e),y-h*k,Math.cos(a)*(1+e));f.rohr([p(-.3,-.02),p(0,.03),p(.6,.05),p(1,.02)],[r*.4,r,r*1.25,r*.3],[.62,.27,.045],0,{seg:7,sub:4})}return f.geo()});
// ---------- Aufbau ----------
const wort=(id,n)=>({nest:['eier',2],vogel:['eier',2],feuer:['stein',2],treib:['gut',0],beeren:['harz',2],kreis:['ahnen',0]})[id];
// Punkt auf der Insel: Winkel und Anteil des Halbmessers
const punkt=(q,a,k)=>[q[1]+Math.sin(a)*q[3]*k,q[2]+Math.cos(a)*q[3]*k];
const lege=(m,x,z,yaw=0,ein=0)=>{const n=C.W.normale(x,z);m.position.set(x,C.W.hoehe(x,z)-ein,z);m.quaternion.setFromUnitVectors(v3(0,1,0),n).multiply(new T.Quaternion().setFromAxisAngle(v3(0,1,0),yaw));m.updateMatrixWorld(true);return m};
function baue(o){
 const q=o.q,id=q[0],S=C.S,W=C.W,g=o.g=new T.Group,M=f=>mesh(f,S),R0=zufall(q[1]*7+q[2]);S.K.D.add(g);o.P=[];
 const steine=l=>{for(const m of W.steinSatz(l,0))g.add(m)};
 if(id==='nest'||id==='vogel'){const n=id==='nest'?2:5;for(let i=0;i<n;i++){const[x,z]=punkt(q,i*2.4+.7,id==='nest'?.42:.22+.09*i),a=lege(M(nestForm()),x,z,i),b=lege(M(eierForm()),x,z,i*1.7);g.add(a,b);o.P.push({x,z,zeig:v=>b.visible=v})}
  if(id==='vogel'){const l=[];for(let i=0;i<11;i++){const[x,z]=punkt(q,i*1.31,.25+.6*R0());if(o.P.every(p=>hyp(p.x-x,p.z-z)>1.5)){l.push(['fels'+(i%6),x,z,.5+.9*R0(),R0()*6,.2,.5]);sperre(o,x,z,.55)}}steine(l)}}
 if(id==='feuer'){const l=[];for(let i=0;i<4;i++){const[x,z]=punkt(q,i*1.6+.4,.35+.10*i);l.push(['fels'+(i%6),x+Math.sin(i*2)*1.3,z+Math.cos(i*2)*1.3,1.1+.5*R0(),R0()*6,.25,.5]);sperre(o,x+Math.sin(i*2)*1.3,z+Math.cos(i*2)*1.3,.85);const k=lege(M(knollenForm()),x,z,i*2);g.add(k);o.P.push({x,z,zeig:v=>k.visible=v})}steine(l)}
 if(id==='treib'){const[x,z]=punkt(q,2.2,.62),b=lege(M(einbaumForm()),x,z,.9,-.02);b.rotateZ(.42);b.rotateX(-.05);b.updateMatrixWorld(true);g.add(b);sperre(o,x,z,.5);for(const[a,k]of[[1.2,.8],[3.4,.75],[5.3,.82]]){const[u,v]=punkt(q,a,k);g.add(lege(M(holzForm()),u,v,a*2))}const[px,pz]=punkt(q,2.75,.55),pd=lege(M(paddelForm()),px,pz,1);pd.rotateX(PI/2-.05);pd.position.y+=.05;pd.updateMatrixWorld(true);g.add(pd);
  const[u,v]=[x+1.5,z-1.0],bu=lege(M(buendelForm()),u,v,.4);g.add(bu);o.P.push({x:u,z:v,zeig:a=>bu.visible=a})}
 if(id==='kreis'){const l=[],n=9;for(let i=0;i<n;i++){const a=i/n*2*PI+.2,x=q[1]+Math.sin(a)*6.6,z=q[2]+Math.cos(a)*6.6;l.push(['fels'+[3,2,7][i%3],x,z,1,a,0,0]);sperre(o,x,z,.6)}
  // hohe, schmale Steine: dieselben Felsen, in die Hoehe gezogen
  const p=new T.Vector3,qq=new T.Quaternion,s=new T.Vector3,m4=new T.Matrix4,Y=v3(0,1,0);for(const m of W.steinSatz(l,0)){m.geometry.computeBoundingBox();const bb=m.geometry.boundingBox,b3=bb.getSize(new T.Vector3);for(let i=0;i<m.count;i++){m.getMatrixAt(i,m4);m4.decompose(p,qq,s);const h=R0(),sy=(2.2+.9*h)/b3.y;qq.setFromAxisAngle(Y,Math.atan2(p.x-q[1],p.z-q[2])).multiply(new T.Quaternion().setFromAxisAngle(v3(1,0,.4).normalize(),(h-.5)*.16));p.y-=.4+bb.min.y*sy;m.setMatrixAt(i,m4.compose(p,qq,s.set((.8+.35*R0())/b3.x,sy,(.42+.16*R0())/b3.z)))}m.instanceMatrix.needsUpdate=true;g.add(m)}
  G5??=new Graeber(S);G5.leer();G5.stelle(q[1],q[2],91,{stamm:'clan',yaw:PI,gr:1.5});o.P.push({x:q[1],z:q[2],r:3.2,zeig(){}})}
 if(id==='beeren')o.baum=1;
 for(const m of g.children)m.traverse?.(m=>{if(m.isMesh&&!m.isInstancedMesh)m.frustumCulled=true});C.S.K.fernNeu=true;C.W.neu=true;zeig(o)}
const sperre=(o,x,z,r)=>{const s=[x,z,r];s.insel=o.q[0];(o.sp??=[]).push(s);C.W.sperren.push(s)};
// Harz an den Baeumen der Kieferninsel: erst wenn die Welt dort geladen ist
function harz(o){const q=o.q,B=[];C.W.stamm(q[1],q[2],q[3]*.8,(x,z,r)=>{if(B.length<40)B.push([x,z,r])});if(B.length<3)return;o.baum=0;B.sort((a,b)=>(a[0]*13.7+a[1])%5-(b[0]*13.7+b[1])%5);for(const[x,z,r]of B.slice(0,5)){const a=Math.atan2(x-q[1],z-q[2])+.8,m=mesh(harzForm(),C.S);m.position.set(x,C.W.hoehe(x,z),z);m.rotation.y=a;m.scale.set(r*1.02,1,r*1.02);m.updateMatrixWorld(true);m.frustumCulled=true;o.g.add(m);o.P.push({x,z,r:1.7,zeig:v=>m.visible=v})}zeig(o)}
const zeig=o=>o.P.forEach((p,n)=>p.zeig(voll(o.q[0],n)&&!(p.kalt=/nest|vogel/.test(o.q[0])&&C.S.H.z?.schnee)));
function weg(o){if(!o.g)return;C.S.K.D.remove(o.g);o.g=null;o.P=[];C.W.sperren=C.W.sperren.filter(s=>s.insel!==o.q[0]);o.sp=null;if(o.q[0]==='kreis')G5?.leer()}
// Beute je Fund
function hol(o,n){
 const id=o.q[0],p=o.P[n],d=C.D,B={};let ton='fund';
 if(id==='nest'||id==='vogel')B.fleisch=1;
 else if(id==='feuer'){B.stein=2;ton='treffer_stein'}
 else if(id==='beeren')B.harz=1;
 else if(id==='treib'){if(st().alt){B.harz=1;B.fell=1}else{B.fell=3;B.harz=2;B.stein=2;st().alt=1}}
 else{const v=C.v5(),e=!st().ahnen;R.ansehen(v,'insel',e?3:1);nimm(id,n);C.S.ton.spiel('erfolg',.5);if(e){st().ahnen=1;d.ep(40);C.karte(tx('ahnen.0'),tx('ahnen.1'),8000)}else C.meldung(tx('ruhe'),'gut');C.sichern();return}
 for(const k in B)d.gib(k,B[k]);nimm(id,n);zeig(o);C.S.ton.spiel(ton,.6);C.meldung(Object.entries(B).map(([k,a])=>`+${a} ${k==='fleisch'?tx('eier'):/^(fell|knochen)$/.test(k)?C.t(k):C.t('ding.'+k)}`).join(' &nbsp; '),'gut');C.sichern()}
const API={liste:()=>L.map(o=>o.q).filter(q=>st().war[q[0]]!==undefined),name:id=>tx(id+'.0')};
export const inseln={name:'inseln',L:()=>L,hol5:(i,n)=>hol(L[i],n),
 bereit(ctx){C=ctx;C.W.inseln=API},
 auf(){an=true;L=INSELN.filter(q=>WEIT||q[0]==='nest').map(q=>({q,g:null,P:[]}))},
 ab(){an=false;for(const o of L)weg(o);L=[]},leere(){for(const o of L)weg(o)},
 selten(){if(!an)return;const c=C.S.K.C.position,p=C.J.p;for(const o of L){const q=o.q,d=hyp(c.x-q[1],c.z-q[2]);if(d<SICHT&&!o.g)baue(o);else if(d>SICHT+60&&o.g)weg(o);if(!o.g)continue;if(o.baum&&d<120)harz(o);
   if(q[0]==='kreis')G5?.schritt(true);
   // Voegel ueber den Nestern
   if((q[0]==='vogel'||q[0]==='nest')&&d<150&&!C.S.nacht&&(o.vT=(o.vT||0)-.5)<0){o.vT=60;const Kl=C.S.Kl;if(Kl?.m?.rabe_l||Kl?.m?.hase_l){const v=new T.Vector3(q[1],q[4]+8,q[2]);if(q[0]==='vogel')Kl.gruppe('rabe',v,6,7);const w=punkt(q,1,1.35);Kl.gruppe('ente',new T.Vector3(w[0],0,w[1]),6,3)}}
   // zum ersten Mal an Land
   if(st().war[q[0]]===undefined&&!C.J.reitet&&!C.J.schw&&hyp(p.x-q[1],p.z-q[2])<q[3]*1.15&&C.W.hw(p.x,p.z)>-.2){st().war[q[0]]=C.S.Uhr.tag;C.karte(tx(q[0]+'.0'),tx(q[0]+'.1'),7000);C.S.ton.spiel('fund',.5);C.D.ep(25);R.ansehen(C.v5(),'insel',1);C.sichern()}}},
 tag(){for(const o of L)if(o.g)zeig(o)},
 suchRang:33,
 suche(p){if(!an||C.J.reitet)return null;for(const o of L){if(!o.g||hyp(p.x-o.q[1],p.z-o.q[2])>o.q[3]*1.3)continue;let b=-1,d=9;o.P.forEach((q,n)=>{const e=hyp(q.x-p.x,q.z-p.z)-(q.r||1.35);if(e<0&&e<d&&voll(o.q[0],n)&&!q.kalt){d=e;b=n}});if(b<0)continue;const[k,h]=wort(o.q[0]);return{art:'insel',rang:33,text:tx('tun.'+k),halten:k==='ahnen'?2:h?1.2:.8,tu:()=>hol(o,b)}}return null}};
