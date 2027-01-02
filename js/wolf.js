// Der Wolf: Fund, Vertrauen, Wachsen, Koennen und Verlust. Koerper und Wege: Zahm in ki.js, Gestalt: welpe() in aussehen.js
import {drinnen} from './modus.js';
import {T,U,material} from './kern.js';import {welpe} from './aussehen.js';import {Zahm} from './ki.js';import {pflege} from './welpenform.js';import {Glied} from './tier.js';import {WERTE} from './arten.js';
import {Form,C as F_,v3,teil,zufall} from './form.js';import {geschont,stufe} from './personen.js';import {DREI} from './netz.js';import {TAL,STUNDE} from './staemme.js';import {LagerWege} from './wege.js';import {RI} from './lager.js';import {Z} from './zeichen.js';import {V5} from './anschluss.js';
const V=T.Vector3,kl=T.MathUtils.clamp,ss=T.MathUtils.smoothstep,PI=Math.PI,S_=Math.sin,C_=Math.cos,zf=(a,b)=>a+Math.random()*(b-a);
const dw=(a,b)=>{let d=(b-a)%(PI*2);if(d>PI)d-=PI*2;if(d<-PI)d+=PI*2;return d};

// ---------- Koerpersprache ----------
// Zusaetzliche Haltungen nur fuer den zahmen Wolf. Sie setzen auf das fertig gerechnete Bild von Tier.animiere auf (T.haltung) und
// stellen die Pfoten danach neu auf den Boden. Ziele 0..1 in h.leib.z, sie gehen weich ineinander ueber:
//  bow Spielverbeugung, ringel Schlafen im Kringel, schuettel, zeigen (steht starr, eine Pfote gehoben), duck geduckt, neig Kopf schief (-1..1),
//  nase Schnueffeln am Boden, kratz sitzend mit dem Hinterbein, streck Raekeln mit Gaehnen, rolle auf dem Ruecken, wund, genuss beim Streicheln,
//  heul Kopf im Nacken, sprung Maeuselsprung, knurr, schwimm, grab (scharrt mit den Vorderpfoten), traegt etwas im Maul
const TEMPO={bow:7,ringel:1.7,schuettel:12,zeigen:5,duck:4,neig:7,nase:5,kratz:6,streck:3.2,rolle:3,wund:2.4,genuss:4,heul:2.6,sprung:14,knurr:6,schwimm:4,grab:6,traegt:9,hechel:3};
const _x=new V(1,0,0),_i=new T.Matrix4,_f=new V,_p=new V,_q=new T.Quaternion,_e=new T.Euler,FUSS=[0,1,2,3].map(()=>new V);
// Beine in Rueckenlage: Drehung je Glied (x,z) statt Pfote am Boden
const LUFT={vA:[.55,.10],vB:[-1.75,0],vC:[1.55,0],vD:[.5,0],hA:[-.75,.34],hB:[1.55,0],hC:[-1.35,0],hD:[.4,0]};
// Hinterbeine im Liegen: seitlich am Leib gefaltet
const RING={vA:[.95,.10],vB:[-2.35,0],vC:[1.25,0],vD:[.4,0]};
// Rute im Liegen und im Sitzen: so weit gehoben, dass sie flach aufliegt
const RUHT=[.60,.88];
const LIEG={hA:[-1.10,.50],hB:[1.30,-.10],hC:[-1.75,-.12],hD:[1.45,0]};
// Augenlider: schlafend und geniessend zu, sonst blinzelt er. Zwei kleine Schalen am Kopfknochen
function lider(h){
 const t=h.T,k=t.sk,b=k.bones[5];h.lidT=zf(1,4);
 h.lider=[1,-1].map(q=>{const m=teil(ding('lid'),h.S.mat,0,1);m.frustumCulled=true;m.visible=false;b.add(m);return m});
 // der Welpe hat groessere Augen an anderer Stelle: Die Schalen wandern beim Wachsen mit
 t.lidOrt=()=>{const a=t.auge,s=t.A.s,[x,y,z]=WERTE.wolf.augen,e=a?.lid||[x*s,y*s,z*s-.0067*s],jung=t.welpe?.j>.45;h.lider.forEach((m,i)=>{const q=i?-1:1,D=ding(jung?i?'lidr':'lidl':'lid');if(m.geometry!==D)m.geometry=D;m.scale.setScalar(a?.gr||1);m.position.set(q*e[0],e[1],e[2]).applyMatrix4(k.boneInverses[5]);if(a?.ax)m.quaternion.setFromUnitVectors(_f.set(q*a.ax0[0],a.ax0[1],a.ax0[2]).normalize(),_p.set(q*a.ax[0],a.ax[1],a.ax[2]).normalize())})};t.lidOrt()}
function blinzle(h,dt){
 const w=h.leib.w,zu=h.tot||w.ringel>.75||w.genuss>.5||w.rolle>.6&&S_(h.leib.t*.9)>.2||w.streck>.8;if((h.lidT-=dt)<-.13)h.lidT=zf(1.6,5.5);
 const an=!!(zu||h.lidT<0)&&((h.d??5)<14||!h.S.J.an);for(const m of h.lider)m.visible=an;if(zu)h.lid=-.01}
const NASE=[.24,.30,.16,-.95];
export function koerpersprache(h){lider(h);
 const t=h.T,B=t.B,gr=t.A.gr,k0=t.k0;
 const L=h.leib={z:{},w:{},rute:.05,ruteZ:.05,ohr:.2,ohrZ:.2,wedel:0,wedelZ:0,wp:0,t:Math.random()*20,seite:1,hoch:0,hp:0};
 for(const k in TEMPO)L.z[k]=L.w[k]=0;
 t.haltung=dt=>{
  const w=L.w,z=L.z,tt=L.t+=dt;
  for(const k in TEMPO){const a=w[k],b=z[k];if(a!==b){const n=a+(b-a)*(1-Math.exp(-dt*TEMPO[k]));w[k]=Math.abs(n-b)<.003?b:n}}
  L.rute+=(L.ruteZ-L.rute)*(1-Math.exp(-dt*4.5));L.ohr+=(L.ohrZ-L.ohr)*(1-Math.exp(-dt*10));L.wedel+=(L.wedelZ-L.wedel)*(1-Math.exp(-dt*4));
  L.wp+=dt*(7+11*Math.min(1.2,L.wedel))*(1.35-.35*h.gr);
  const lie=t.ruhe||0,sz=t.sitz||0,G=t.geh||0,s=L.seite,rund=sz*(1-lie)*(t.welpe?.j||0),wag=S_(L.wp)*L.wedel,po=Math.max(0,L.wedel-.55)*1.5*(1-lie)*(1-w.rolle),sch=w.schuettel,ph=tt*31;
  const rumpf=w.bow+w.ringel+w.streck+w.duck+w.nase+sch+w.rolle+w.wund+w.kratz+w.sprung+w.zeigen+w.grab+L.hoch+po+lie+w.genuss+w.schwimm+rund;
  if(rumpf>.004){
   // Pfoten merken, Rumpf legen, Pfoten wieder hinstellen
   t.g.updateMatrixWorld(true);_i.copy(t.g.matrixWorld).invert();t.b.forEach((b,i)=>FUSS[i].setFromMatrixPosition(B[b.n[3]].matrixWorld).applyMatrix4(_i));
   const be=B.becken,bo=w.bow,st=w.streck,du=w.duck,ro=w.rolle,ri=w.ringel*lie,wu=w.wund*lie,ge=w.genuss;
   const at=S_(tt*(ri>.5?1.5:2.2))*.012*lie;
   be.position.y+=gr*(.015*bo+.02*st-.15*du*(1-lie)-.05*w.zeigen*0-.03*w.schwimm)+L.hoch/Math.max(.2,h.gr)-gr*.075*ri*h.gr;
   be.position.x+=gr*(.03*S_(ph-1.4)*sch+.035*S_(L.wp)*po);
   be.rotation.x+=.50*bo+.34*st+.05*du-.02*w.schwimm+.30*w.sprung*L.hp+.16*w.nase*(1.2-h.gr)*(1-lie)+.20*ri*h.gr+NASE[0]*w.nase*(t.welpe?.j||0)*(1-lie);
   be.rotation.y+=-.10*S_(L.wp)*po+.10*s*ri;
   be.rotation.z+=.17*S_(ph-1.7)*sch+s*((.12+.14*h.gr)*ri+.30*wu+.10*w.kratz)-s*.10*ge*(1-lie)*(1-sz);
   B.lende.rotation.x+=-.12*bo-.05*st+.10*ri+at;B.lende.rotation.y+=s*(.56*ri+.22*w.kratz)+.13*S_(L.wp)*po;B.lende.rotation.z+=.10*S_(ph-1.2)*sch;
   B.brust.rotation.x+=-.10*bo-.08*st+.10*ri-.06*w.grab;B.brust.rotation.y+=s*(.62*ri+.26*w.kratz)+.05*S_(L.wp)*po;B.brust.rotation.z+=.15*S_(ph-.8)*sch;
   // ein Welpe sitzt mit rundem Ruecken, die Brust weniger steil
   if(rund){B.lende.rotation.x+=.20*rund;B.brust.rotation.x+=.20*rund}
   if(ro>.004){be.rotation.z+=s*ro*(2.75+.10*S_(tt*3.1));be.position.y+=(gr*.20-be.position.y)*ro;be.rotation.x+=.05*ro;B.lende.rotation.y+=.22*S_(tt*2.3)*ro;B.brust.rotation.y-=.20*S_(tt*2.3+.5)*ro}
   t.g.updateMatrixWorld(true);
   t.b.forEach((b,i)=>{const f=FUSS[i],v=b.w==='v',q=b.s==='L'?1:-1,J=b.J;
    if(L.hoch)f.y+=L.hoch/Math.max(.2,h.gr);
    if(v){f.z+=gr*(.20*bo+.27*st+.05*du);
     if(w.zeigen&&q===s)f.lerp(_f.set(J[3].x,J[3].y+gr*.30,J[3].z+gr*.05),w.zeigen);
     if(w.grab){const k=S_(tt*17+(q>0?0:PI));f.y+=gr*.13*Math.max(0,k)*w.grab;f.z+=gr*(.10+.13*C_(tt*17+(q>0?0:PI)))*w.grab}
     if(w.sprung)f.lerp(_f.set(J[3].x*.8,f.y+gr*.10,J[3].z+gr*.20),w.sprung);
     // liegend: Unterarme nach vorn, fast gestreckt
     if(lie>0){B[b.n[0]].getWorldPosition(_p).applyMatrix4(_i);const n=(b.l[0]+b.l[1])*(.93-.38*ri),y=_p.y-J[3].y*.7-b.l[2]*.2,e=Math.sqrt(Math.max(.01,n*n-y*y))+b.l[2]*(.95-.55*ri),a=s*(1.95+.25*q*s)*ri;
      f.lerp(_f.set(_p.x+S_(a)*e-C_(a)*q*gr*.01,J[3].y*.7,_p.z+C_(a)*e+S_(a)*q*gr*.01),ss(lie,0,.9))}}
    else{
     f.x+=q*gr*.02*bo;
     if(w.sprung)f.lerp(_f.set(J[3].x,f.y+gr*.05,J[3].z-gr*.16),w.sprung);
     // liegend: Fersen neben den Leib, beim Welpen weniger weit nach vorn
     if(lie>0)f.lerp(_f.set(J[3].x*(1.75-.3*ri)+s*.13*gr*ri,J[3].y*.75,J[3].z+gr*(.10+.13*h.gr+.05*ri)),lie);
     // kratzt sich mit dem Hinterbein hinter dem Ohr
     if(w.kratz&&q===s){B.hals1.getWorldPosition(_p).applyMatrix4(_i);const k=S_(tt*42)*.030*gr;f.lerp(_f.set(_p.x+s*gr*(.19+.02*S_(tt*42)),_p.y-gr*.02+k,_p.z-gr*.05+k),w.kratz)}}
    if(ro<.96)t.bein(b,f,v&&w.zeigen&&q===s?.7*w.zeigen:v&&lie>0?lie*1.1:b.boden?0:G*.6,lie,false);
    if(v&&lie>0)B[b.n[3]].quaternion.multiply(_q.setFromAxisAngle(_x,-lie*.99));
    if(lie>.004&&!v)'ABCD'.split('').forEach(c=>{const[x,y]=LIEG[b.w+c];B[b.w+c+b.s].quaternion.slerp(_q.setFromEuler(_e.set(x,0,q*y)),ss(lie,.25,.95)*(1-ro))});
    // im Kringel: Vorderbeine unter die Brust gefaltet
    if(v&&ri>.004)'ABCD'.split('').forEach(c=>{const[x,y]=RING[b.w+c];B[b.w+c+b.s].quaternion.slerp(_q.setFromEuler(_e.set(x-(c==='B'?.55*h.gr:0),0,q*y)),ss(ri,.2,.95)*.94)});
    // auf dem Ruecken haengen die Pfoten locker in der Luft
    if(ro>.004)'ABCD'.split('').forEach((c,j)=>{const[x,y]=LUFT[b.w+c],zap=S_(tt*(2.6+j*.3)+i*1.7)*.10+(i===3?Math.max(0,S_(tt*1.3))*S_(tt*19)*.22:0);B[b.w+c+b.s].quaternion.slerp(_q.setFromEuler(_e.set(x+zap,0,q*y)),ro)})})}
  // Kopf und Hals
  const h1=B.hals1.rotation,h2=B.hals2.rotation,ko=B.kopf.rotation,sn=w.nase,ne=w.neig,ri=w.ringel*lie,wu=w.wund*lie,kn=w.knurr,he=w.heul;
  const schn=sn*Math.max(0,S_(tt*1.1+.8))*.05*S_(tt*24);// das Wippen der Nase
  h1.x-=.22*rund;h2.x-=.10*rund;ko.x-=.08*rund;
  // sein Hals ist kurz: Er geht vorn in die Knie, damit die Nase den Boden erreicht (NASE: Rumpf, Hals, Nacken, Kopf)
  const jung=t.welpe?.j||0;
  if(sn||w.grab){const k=jung*Math.max(sn,w.grab);h1.x+=NASE[1]*k;h2.x+=NASE[2]*k;ko.x+=NASE[3]*k*(1-.72*lie)/* liegend ist die Brust schon unten */}
  // und im Kringel legt er den grossen Kopf ab
  if(ri*jung>.004){const k=ri*jung;h1.x+=.90*k;ko.x-=.20*k;ko.z-=s*1.10*k}
  h1.x+=-.42*w.bow-.40*w.streck+.10*w.duck+.72*sn+.10*w.zeigen+.30*kn-.40*he+.34*wu+(.40+.16*h.gr)*ri-.18*w.schwimm+.10*w.grab-.05*w.traegt;
  h2.x+=-.24*w.bow-.20*w.streck+.06*w.duck+.46*sn+.06*w.zeigen+.12*kn-.42*he+.20*wu+(.36+.14*h.gr)*ri-.20*w.schwimm+.12*w.grab-.06*w.traegt+schn;
  ko.x+=.10*w.bow-.10*w.streck-.10*w.duck-.18*sn-.12*w.zeigen-.30*kn-.35*he-.16*wu+.20*ri-.02*w.schwimm-.16*w.genuss+.10*w.grab+schn*1.5;
  const suchend=S_(tt*1.7)*.24*sn*(1-G*.5);
  h1.y+=s*.60*ri+suchend+s*.35*wu-s*.30*w.kratz;h2.y+=s*.72*ri+suchend*.6+s*.25*wu-s*.20*w.kratz;ko.y+=s*.52*ri+s*.12*w.kratz;
  h1.z+=.14*S_(ph-.5)*sch;h2.z+=.16*S_(ph-.25)*sch+.12*ne;
  ko.z+=.46*S_(ph)*sch+.42*ne+s*.30*w.kratz-s*.16*w.genuss+s*.22*wu;
  if(w.rolle>.004){h1.x+=.25*w.rolle;h2.y+=.30*S_(tt*2.3+1)*w.rolle;ko.x+=.35*w.rolle;ko.z+=.20*S_(tt*1.9)*w.rolle}
  // Maul: gaehnen, hecheln, heulen, halten
  const ma=.95*ss(w.streck,.75,1)*ss(S_(tt*1.2),-.2,.7)+w.hechel*(.17+.05*S_(tt*15))+.24*he+.10*w.traegt+.10*kn+.12*w.rolle+.06*w.bow;
  if(ma>.002)B.kiefer.rotation.x=Math.max(B.kiefer.rotation.x,ma);
  if(w.hechel>.01){const a=1+.018*S_(tt*15)*w.hechel;B.brust.scale.multiplyScalar(a)}
  // Ohren: -1 flach nach hinten, +1 gespitzt nach vorn
  const oh=kl(L.ohr+.5*w.neig*0+.5*Math.abs(ne)+.6*w.zeigen-.9*w.duck-.8*w.wund-.7*kn-.45*w.genuss-.35*w.streck-.5*he-.3*w.schwimm,-1,1);
  for(const[n,q]of[['ohrL',1],['ohrR',-1]]){const o=B[n]?.rotation;if(!o)continue;o.x+=oh>0?.22*oh:.75*oh;o.z+=(oh<0?-q*.55*oh*-1:-q*.10*oh)*-1+q*.75*S_(ph+.7+q)*sch+(ne*q>0?.12*Math.abs(ne):0)}
  // Rute: -1 eingeklemmt, 0 haengend, +1 steil; wedelt aus der Wurzel
  let ru=kl(L.rute+.75*w.bow+.5*w.streck+.40*w.zeigen-1.1*w.duck-.5*w.wund-.1*ri+.15*w.schwimm+.2*kn,-1.1,1.15);
  // im Sitzen und Liegen ruht sie auf dem Boden
  const amBoden=Math.max(lie,sz)*(1-w.rolle),flach=RUHT[0]*lie+RUHT[1]*sz*(1-lie);if(ru<flach)ru+=(flach-ru)*amBoden;
  const r1=B.schw1.rotation,r2=B.schw2.rotation,starr=1-.85*w.zeigen-.7*kn;
  r1.x+=ru>0?1.55*ru:.75*ru;r2.x+=ru>0?.35*ru:.60*ru;
  r1.y=r1.y*starr*(1-ri)+wag*.62-s*1.75*ri;r2.y=r2.y*starr*(1-ri)+S_(L.wp-.9)*L.wedel*.75-s*1.55*ri+.6*S_(ph-2.6)*sch;
  blinzle(h,dt)};
 return L}

// Gestalt zu w 0..1, dazu die Lider an ihrem Platz
export function gestalt(t,w,sacht){welpe(t,w,sacht);t.lidOrt?.();return t}


// ---------- Zustand ----------
// st.v5.welpe: st 'ruf' (nur zu hoeren) | 'bau' (Fund und Vertrauen) | 'mit' (gehoert zur Sippe) | 'tot' (wartet auf sein Grab) | 'fort'
//  ort [x,z,yaw] Bau, gehoert, v 0..3 Vertrauen, am Tag der letzten Fuetterung, schreck heute, fl [x,z] liegendes Fleisch
//  name, da Stunde des Mitkommens, satt Tag der letzten Mahlzeit, wo 'mit'|'dort'|'lager', p [x,z], leben 0..1, nieder Rest in Sekunden,
//  weg Stunden bis zur Rueckkehr von eigener Jagd, ab Stunde, ab der es wieder einen Welpen geben kann, tot {name,tag,x,z}, graeber [{name,tag,x,z}]
const LEER={st:'fort',nr:0,ort:null,gehoert:0,nacht:-1,v:0,am:-9,schreck:0,fl:null,name:'',da:0,satt:-9,wo:'mit',p:null,leben:1,nieder:null,weg:0,ab:0,tot:null,graeber:[]};
const WACHSEN=144,PAUSE=96,FRIST=90;
let ERDE=null,ERDIN=null,ERDL=null,C=null,H=null,A=null,N=null,Bau=null,an=false,gebaut=null;
const wd=()=>{const v=C.v5();if(!v)return null;const w=v.welpe??={...LEER,graeber:[]};if(!w.ganz_){for(const k in LEER)w[k]??=Array.isArray(LEER[k])?[]:LEER[k];Object.defineProperty(w,'ganz_',{value:1,enumerable:false})}return w};
const zeit=()=>C.S.Uhr.zeit,heute=()=>C.S.Uhr.tag,tx=(k,o)=>{const s=C.t('v5.wolf.'+k);return o?C.fuell(s,o):s};
const vorschlag=()=>tx('namen')[wd().nr%tx('namen').length],nm=()=>({name:wd().name||vorschlag()});
export const alterW=(w=wd())=>kl((zeit()-w.da)/WACHSEN,0,1);
const art3=a=>a<.34?0:a<.84?1:2;// 0 Welpe, 1 Jungwolf, 2 Wolf
const hyp=Math.hypot,lager=()=>C.W.lager,imLager=(x,z,r=26)=>hyp(x-lager()[0],z-lager()[1])<r;
const himmel=(dx,dz)=>tx('richtung')[Math.round(((Math.atan2(dx,-dz)+PI*2)%(PI*2))/(PI/4))%8];
const ton=(n,l=1,p,h=1)=>C.S.ton?.spiel(n,l,p,h);
const belfer=(l=.6)=>ton('welpe_belfer'+(Math.random()*2|0),l,H?.p,(1.12-.32*(H?.gr??.5))*zf(.95,1.06)),winsel=(l=.5)=>ton('welpe_winsel'+(Math.random()*2|0),l,H?.p,zf(.95,1.08));
const fleisch=()=>['fleisch','braten'].find(a=>C.D.hab(a)>0);

// ---------- Der Bau ----------
// Platz: mindestens 60 m von jedem Lager und den festen Orten, trocken, flach, gern neben Felsen, zu Fuss erreichbar. Gleiche nr, gleicher Platz
function bauort(nr){
 const W=C.W,[lx,lz]=lager(),R=zufall(9173+nr*571),L=[],n=new V;
 for(let i=0;i<900;i++){
  const a=R()*PI*2,q=88+R()*120,x=lx+S_(a)*q,z=lz+C_(a)*q,h=W.hoehe(x,z);
  if(h<1.4||h>60||!W.drin(x,z,820)||W.normale(x,z,n).y<.955)continue;
  if(W.lagerBei(x,z).d<72||hyp(x-455,z+15)<70)continue;
  let zu=0,gut=0;W.stamm(x,z,3.4,(X,Z,r)=>{if(hyp(X-x,Z-z)<r+2.7)zu=1});if(zu)continue;
  W.felsNah(x,z,15,f=>{const d=hyp(f.x-x,f.z-z);if(d<f.r+2.6)zu=1;else if(f.r>.7)gut+=Math.min(2,f.r)*(1-d/18)});if(zu)continue;
  let flach=1;for(let k=0;k<8;k++){const X=x+S_(k*.785)*3,Z=z+C_(k*.785)*3,e=Math.abs(W.hoehe(X,Z)-h);flach-=e*.35;if(W.hoehe(X,Z)<.6)flach-=2}
  L.push({x,z,g:Math.min(4,gut)+2.2*flach-Math.abs(q-125)*.012+(W.maske(x,z,2)>.5?.4:0)})}
 L.sort((a,b)=>b.g-a.g);
 const e=n;let best=null;
 // trockenen Fusses und ohne Steilhang fast geradeaus zu erreichen
 for(const o of L){const n_=Math.ceil(hyp(o.x-lx,o.z-lz)/3);let zu=0;for(let k=6;k<n_&&zu<3;k++){const x=lx+(o.x-lx)*k/n_,z=lz+(o.z-lz)*k/n_;if(W.hw(x,z)<-.5||W.normale(x,z,_n).y<.8)zu++}if(zu<3){best=o;break}}
 best??=L[0]||{x:lx-90,z:lz+40};
 // die Oeffnung blickt ungefaehr zum Lager, lieber bergab als gegen den Hang
 W.normale(best.x,best.z,e);let yaw=Math.atan2(lx-best.x,lz-best.z);yaw+=kl(dw(yaw,Math.atan2(e.x,e.z)),-.6,.6)*kl((1-e.y)*30,0,1);
 return[+best.x.toFixed(2),+best.z.toFixed(2),+yaw.toFixed(3)]}
// Erde des Huegels und der Roehre: Bodenfotos des Tals, aus drei Richtungen aufgetragen (so zieht auf den steilen Seiten nichts lang), der Rand franst aus.
// innen 1: die Roehre, feuchte dunkle Erde, nach hinten schwindet das Licht; dieselbe Erde zeigt die Unterseite des Huegels. Der Himmel spiegelt dort nicht.
// innen -1: der dicke Erdwulst um das Loch, ohne Ausschnitt
const erdStoff=(W,innen=0)=>material({name:'bauerde',side:T.DoubleSide,uniforms:{...W.x,uLoch:{value:0},uInnen:{value:innen}},v:`varying vec3 vP,vN,vL;varying float vE;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vL=position;vN=normalize(mat3(modelMatrix)*normal);vE=uv.y;gl_Position=projectionMatrix*viewMatrix*w;}`,
 f:`varying vec3 vP,vN,vL;varying float vE;uniform float uLoch,uInnen;${DREI}void main(){vec4 r0=texture(uRausch,vP.xz*1.9+vP.yy);float lo=length(vec2(vL.x/.50,(vL.y-uLoch)/.60));if(abs(uInnen)<.5&&vL.z>-.4&&lo+(r0.r-.5)*.14<1.12)discard;if(uPass>.5){gl_FragColor=vec4(1.);return;}
  vec4 r1=texture(uRausch,vP.xz*1.3+vP.y),r2=texture(uRausch,vP.xz*5.1+vP.yy*2.);
  vec3 n=normalize(vN);float in_=gl_FrontFacing?max(uInnen,0.):1.;if(!gl_FrontFacing)n=-n;vec3 g=n,V=normalize(cameraPosition-vP),c,o;float r=.95;
  vec3 a=drei(2.,vP,n,.9);float l=dot(a,vec3(.35,.5,.15));n=fN;
  if(in_<.5){c=vec3(.150,.116,.080)*(.45+1.8*l)*(.7+.6*r1.g);vec3 m=fN;vec3 b=drei(1.,vP+.37,g,1.5);float k=smoothstep(.40,.72,r1.r+.25*r2.b)*.75*smoothstep(.10,.62,g.y);c=mix(c,b*vec3(.80,.72,.50),k);n=normalize(mix(m,fN,k)+(vec3(r2.r,.5,r2.g)-.5)*.35);/* zum Loch hin feuchter und im Schatten */float nl=smoothstep(1.32,.86,lo)*step(-.4,vL.z);c*=1.-.45*nl;schneeDecke(c,r,n,vP,.3);o=beleuchte(c,r,vec3(.03),n,V,vP,.85-.45*nl,schatten(vP,g));}
  else{float t=smoothstep(.62,-.85,vL.z);c=vec3(.118,.080,.052)*(.35+2.0*l)*(.65+.7*r1.g)*mix(vec3(1.),vec3(.80,.86,.92),smoothstep(.45,.7,r2.b)*.5);n=normalize(n+(vec3(r2.r,.5,r2.g)-.5)*.35);
   o=beleuchte(c,1.,vec3(.004),n,V,vP,mix(.62,.055,t),schatten(vP,g));/* Licht im Loch kommt vom Boden davor, nicht vom Himmel */float h=dot(o,vec3(.3,.5,.2));o=mix(o,h*vec3(1.42,.96,.62),.80);}
  gl_FragColor=vec4(nebel(o,vP),1.);}`});
// Die Felsen am Bau: Die hellen Flechten zogen auf steilen Seiten lange Streifen. Hier liegen sie von drei Seiten auf und haben weiche Raender
let FELSB=null;const felsBau=W=>FELSB??=(()=>{const m=W.mFels,a='float ge=smoothstep(.62,.7,texture(uRausch,vP.xz*1.3+vP.y).b)*(1.-hz);';if(!m.fragmentShader.includes(a))return m;
 const f=m.fragmentShader.replace(a,`vec3 g3=pow(abs(n),vec3(4.));g3/=g3.x+g3.y+g3.z;vec4 f1=texture(uRausch,vP.zy*1.7)*g3.x+texture(uRausch,vP.xz*1.7+.3)*g3.y+texture(uRausch,vP.xy*1.7+.6)*g3.z,f2=texture(uRausch,vP.zy*6.1)*g3.x+texture(uRausch,vP.xz*6.1)*g3.y+texture(uRausch,vP.xy*6.1)*g3.z;float ge=smoothstep(.56,.80,f1.b+(f2.g-.5)*.45)*.8*(1.-hz);c*=.86+.28*f2.r;`);
 return Object.assign(new T.ShaderMaterial({uniforms:m.uniforms,vertexShader:m.vertexShader,fragmentShader:f,defines:m.defines,side:m.side}),{name:'felsbau'})})();
const ortB=(q,l,o=wd().ort)=>[o[0]+C_(o[2])*q+S_(o[2])*l,o[1]-S_(o[2])*q+C_(o[2])*l];// q quer, l nach vorn aus der Oeffnung
function baue(o){
 raeumeBau();const W=C.W,S=C.S,G=new T.Group,y0=W.hoehe(o[0],o[1]),R=zufall(77),f=new Form,fe=new Form;
 const y=(q,l)=>{const[x,z]=ortB(q,l,o);return W.hoehe(x,z)-y0};
 // Erdhuegel ueber der Roehre, vorn offen
 const huegel=(X,Z,q)=>{const vorn=ss(Z,.12+.25*Math.min(1,Math.abs(X)),.60+.3*Math.min(1,Math.abs(X)));return y(X,Z)+(.94+.10*S_(X*4+Z*3))*Math.pow(Math.max(0,1-q*q),.8)*(1-vorn)-.02-.14*Math.max(vorn*vorn,ss(q,.90,1))};// der Rand steckt im Boden
 fe.platte((u,v)=>{const a=u*PI*2,q=v*(1+.10*S_(a*3+1)+.07*S_(a*7+2)),X=C_(a)*q*2.1,Z=S_(a)*q*1.95-.95;return v3(X,huegel(X,Z,Math.max(q,v)),Z)},72,24,C1,1);
 // Rand des Lochs: wo der Huegel gerade so hoch ist wie der Bogen (w von rechts unten ueber den Scheitel nach links unten)
 const yl=y(0,.4)+.10,bogen=(w,s=1)=>{const X=.545*s*C_(w)*(1+.03*S_(w*5)),Y=yl+.645*s*S_(w)*(1+.03*S_(w*7+1)),qv=Z=>hyp(X/2.1,(Z+.95)/1.95);let a=-.25,b=1.05;for(let i=0;i<13;i++){const m=(a+b)/2;huegel(X,m,qv(m))>Y?a=m:b=m}const Z=(a+b)/2;return v3(X,Z<-.24?Math.min(Y,huegel(X,Z,qv(Z))):Y,Z)};
 // ringsum ein dicker Wulst aus Erde: steigt sanft aus dem Huegel und rollt sich in das Loch hinein
 const fl=new Form;fl.platte((u,v)=>{const w=-.42+(PI+.84)*u,p=bogen(w,1.62-.68*Math.pow(v,.8)),k=(-.012+.115*S_(PI*Math.pow(v,1.25)))*(1+.30*S_(w*7+1)+.20*S_(w*15+v*6)+.12*S_(w*27-v*9));p.x+=C_(w)*k*.30;p.y+=k*(.30+.25*S_(w));p.z+=k*.85-.20*ss(v,.66,1);return p},56,14,C1,1);
 // die Roehre: innen dunkle Erde
 // Sie faengt am Wulst an, der Boden darin ist der des Tals
 const fi=new Form;fi.platte((u,t)=>{const w=-.42+(PI+.84)*u,p=bogen(w,1.02),k=Math.sqrt(1-Math.pow(t,9)*.985)*(1+t*(.07*S_(w*3+t*9)+.05*S_(w*5+2)));return v3(.05*t+p.x*(1-.32*t)*k,yl*(1-t)+(y(0,0)+.10)*t+(p.y-yl)*(1-.36*t)*k,(p.z-.08)*(1-t)-1.12*t)},30,16,C1,1);
 // Aeste lehnen darueber, dazu Wurzeln am Eingang
 const ast=(a,b,r,k=0)=>{const m=v3((a[0]+b[0])/2+zf2(R,.12),(a[1]+b[1])/2+.10+k,(a[2]+b[2])/2);f.rohr([v3(a[0],y(a[0],a[2])+a[1],a[2]),v3(m.x,y(m.x,m.z)+m.y,m.z),v3(b[0],y(b[0],b[2])+b[1],b[2])],[r,r*.85,r*.35],[1,.92,.82],RI,{seg:8,sub:5,uv:.35,rau:.06})};
 ast([-1.55,-.05,.62],[.55,1.22,-.55],.050);ast([1.35,-.05,.55],[-.65,1.28,-.35],.042);ast([-1.1,-.05,-1.7],[.35,1.36,.42],.036,.12);ast([1.7,-.05,-.75],[-.1,1.18,.35],.030);ast([.98,-.05,.88],[-.26,1.08,.27],.022);
 // sie kommen oben aus der Erde und haengen vor dem Loch
 for(const[a,b,c,l,k]of[[-.40,.50,.24,.26,1],[.36,.53,.22,.30,1],[.10,.70,.26,.22,.9],[-.17,.69,.24,.13,.6],[.24,.62,.20,.16,.55],[-.30,.60,.10,.18,.6]])f.rohr([v3(a*.98,y(a,c)+b+.26,c-.13),v3(a,y(a,c)+b,c),v3(a*.96+.02*k,y(a,c)+b-l*.45,c+.035),v3(a*.86,y(a,c)+b-l,c+.02)],[.015*k,.012*k,.007*k,.0018],[.105,.070,.046],0,{seg:6,sub:4,rau:.10});
 // abgenagte Knochen
 for(const[q,l,w,g]of[[1.05,1.55,.7,.20],[-.95,1.95,2.2,.16],[.55,2.45,1.3,.13]]){const h=y(q,l)+.018,x=C_(w)*g,z=S_(w)*g;f.rohr([v3(q-x,h,l-z),v3(q-x*.7,h,l-z*.7),v3(q+x*.7,h+.006,l+z*.7),v3(q+x,h,l+z)],[.021,.010,.011,.023],F_.knochen,2,{seg:7,sub:3})}
 const m=teil(f,S.mat,0,1,3);m.frustumCulled=true;m.position.set(o[0],y0,o[1]);m.rotation.y=o[2];G.add(m);const me=teil(fe,ERDE??=erdStoff(W),0,1,3);ERDE.uniforms.uLoch.value=yl;me.frustumCulled=true;me.position.copy(m.position);me.rotation.y=o[2];G.add(me);
 const ml=teil(fl,ERDL??=erdStoff(W,-1),0,1,3);ERDL.uniforms.uLoch.value=yl;ml.frustumCulled=true;ml.position.copy(m.position);ml.rotation.y=o[2];G.add(ml);
 const mi_=teil(fi,ERDIN??=erdStoff(W,1),0,1,3);mi_.frustumCulled=true;mi_.position.copy(m.position);mi_.rotation.y=o[2];G.add(mi_);
 // die drei hinteren halten Abstand zur Roehre, sonst stossen sie durch ihre Wand und stehen im Bau
 const B=[['fels7',-1.30,.0,1.02,.4,.16,.5],['fels6',1.42,-.22,.92,.35,.18,.5],['fels9',-1.82,-.95,1.20,1.2,.27,.6],['fels4',2.05,-1.55,1.30,2.6,.30,.6],['fels5',.15,-2.72,1.60,5.0,.36,.6],
  ['fels11',.05,-.30,1.10,.9,-.71,.2],['fels9',-.50,-1.58,1.05,2.7,-.86,.3],['fels12',.85,-1.05,.80,4.4,-.42,.3],['fels10',-1.95,.95,.46,2.4,.08,.7],['fels12',1.95,.98,.42,.2,.06,.7],['fels10',-1.30,1.35,.24,4.4,.04,.7],['fels11',2.65,-.15,.55,1.9,.08,.7],['fels12',-2.75,-.15,.60,3.9,.10,.7],['fels7',1.15,1.75,.20,3.1,.04,.8],
  /* Steine und Brocken am Fuss des Huegels */['fels12',.86,.80,.20,1.1,.03,.8],['fels10',1.12,1.02,.15,2.9,.02,.8],['fels7',1.55,.66,.27,4.0,.05,.7],['fels10',-.84,.86,.17,.7,.02,.8],['fels12',-1.08,1.06,.11,5.2,.02,.8],['fels7',.74,1.14,.08,.4,.01,.9],['fels10',2.32,.35,.30,1.7,.05,.7]].map(([k,q,l,g,r,e,n])=>[k,...ortB(q,l,o),g,r+o[2],e,n]);
 {const M=W.steinSatz(B,1);for(const q of M)q.material=felsBau(W);G.add(...M)}S.K.D.add(G);
 const sp=[[0,-.95,1.6],[-1.3,.15,.75],[1.35,.1,.8]].map(([q,l,r])=>{const e=[...ortB(q,l,o),r];e.bau=1;e.stamm='bau';return e});W.sperren.push(...sp);
 W.kahl('bau',[[...ortB(0,-.7,o),2.0],[...ortB(.15,1.25,o),1.35],[...ortB(-.55,2.15,o),1.0],[...ortB(.9,2.6,o),1.05],[...ortB(-.3,3.5,o),1.25],[...ortB(1.3,4.1,o),1.0],[...ortB(.2,5.0,o),1.15],[...ortB(-1.2,4.7,o),.8],[...ortB(.9,6.2,o),.9],[...ortB(-.5,6.5,o),.8]]);W.neu=true;Bau={G,o:o.join()}}
const C1=[1,1,1];
const zf2=(R,k)=>(R()-.5)*2*k;
function raeumeBau(){if(!Bau)return;const W=C.W;Bau.G.parent?.remove(Bau.G);for(const m of Bau.G.children)m.geometry.dispose();W.sperren=(W.sperren||[]).filter(q=>!q.bau);W.kahl('bau',[]);W.neu=true;Bau=null}

// ---------- kleine Dinge: Fleisch, Stock ----------
const ding_={};
function ding(k){return ding_[k]??=(()=>{const f=new Form;
 if(k==='lid'){f.rohr([v3(0,0,-.0124),v3(0,0,.0124)],t=>.0124*Math.sqrt(Math.max(.002,1-(2*t-1)**2)),[.066,.046,.031],1,{seg:14,sub:12,deckel:0});for(const q of[1,-1])f.rohr([v3(q*.0072,-.0026,-.0100),v3(q*.0113,-.0050,0),v3(q*.0072,-.0024,.0100)],.0011,[.010,.007,.005],1,{seg:5,sub:4,deckel:0})}
 else if(k==='lidl'||k==='lidr'){// junger Wolf: so hell wie sein Fell, der Spalt liegt quer vor dem Auge (Achse wie im Wolfsmodell)
  f.rohr([v3(0,0,-.0121),v3(0,0,.0121)],t=>.0121*Math.sqrt(Math.max(.002,1-(2*t-1)**2)),[.044,.0395,.0355],1,{seg:14,sub:12,deckel:0,rau:.03});
  const a=v3(k==='lidl'?.612:-.612,-.102,.784).normalize(),u=v3(0,1,0).addScaledVector(a,-a.y).normalize(),q=u.clone().cross(a),L=[];
  for(let i=-3;i<=3;i++){const w=i*.36,n=.06-.52*C_(w*1.30);L.push(a.clone().multiplyScalar(C_(w)*C_(n)).addScaledVector(q,S_(w)*C_(n)).addScaledVector(u,S_(n)).multiplyScalar(.0122))}
  f.rohr(L,t=>.0007+.0012*S_(t*PI),[.0035,.003,.0028],1,{seg:5,sub:3,deckel:0})}
 else if(k==='stock')f.rohr([v3(-.24,0,0),v3(-.05,.012,.008),v3(.11,-.004,0),v3(.25,.01,.01)],[.012,.014,.012,.008],[1,.9,.8],RI,{seg:7,sub:4,uv:.3,rau:.08});
 else{f.rohr([v3(-.13,0,0),v3(-.06,.006,.004),v3(.03,.004,0),v3(.10,-.002,0)],[.018,.062,.070,.030],[.23,.052,.036],1,{seg:11,sub:5,flach:.72,rau:.09});f.rohr([v3(-.10,.03,.02),v3(0,.052,.01),v3(.07,.03,.0)],[.012,.026,.010],[.50,.37,.28],1,{seg:7,sub:4,flach:.45});f.rohr([v3(.06,0,0),v3(.19,.004,0),v3(.225,.006,0)],[.013,.012,.021],F_.knochen,2,{seg:8,sub:4})}
 return f.geo()})()}
const netz=k=>{const m=teil(ding(k),C.S.mat,0,1);m.frustumCulled=true;C.S.K.D.add(m);return m};
const wegN=m=>{m?.parent?.remove(m)};
function legN(m,x,z,yaw=0,gr=1){m.position.set(x,C.W.hoehe(x,z)+.045*gr,z);m.rotation.set(0,yaw,0);m.scale.setScalar(gr)}
// im Maul: quer zur Schnauze, der Stock weiter hinten als das Fleisch, in der Mitte gefasst
const _m=new V,_n=new V;
function insMaul(m,h,stock=0){h.T.punkt('kopf',_m,stock?.78:.88);h.T.punkt('kopf',_n,.2);const a=Math.atan2(_m.x-_n.x,_m.z-_n.z);m.position.copy(_m);m.position.y-=.035*h.gr*(1-.75*(h.T.welpe?.j||0))+(stock?.016*h.gr:0);m.rotation.set(0,a,stock?.10:0)}

// ---------- Koerper ----------
function stelle(x,z,yaw=0){
 if(H)raeum();const w=wd(),a=w.st==='mit'||w.st==='tot'?alterW(w):0;
 H=new Zahm(C.S,'wolf',x,z,yaw);H.wegeBau=l=>new LagerWege(C.W,l);koerpersprache(H);H.alt=-1;wuchs(true);
 H.max=H.T.A?WERTE.wolf.leben*1.7:100;H.leben=H.max*w.leben;H.tu=tu;H.beiNieder=faellt;H.beiWasser=n=>{if(!n&&A){A.nassT=.5}};
 A={zu:'',t:0,T:null,pause:2,ruhe:0,ruf:null,kalt:{},wit:4,folgt:0,seite:-1,hung:0,laut:0,streich:null,warn:null,heimT:0,nass:0};
 return H}
function wuchs(neu){const w=wd(),a=w.st==='mit'||w.st==='tot'?alterW(w):0;if(!neu&&Math.abs(a-H.alt)<.004)return;H.alt=a;gestalt(H.T,a,!neu);H.gr=H.T.g.scale.y;H.kind=H.liegtNieder||art3(a)===0?1:0}
// der Stock bleibt liegen, bis niemand hinsieht; liegt er noch da, holt er beim naechsten Mal denselben
let Stk=null;
function lassFallen(){const m=A?.mund;if(!m)return;A.mund=null;if(Stk&&Stk!==m)wegN(Stk);Stk=m;if(!A.T?.lag)legN(m,m.position.x,m.position.z,H.yaw+1.3,m.scale.x)}
function stockWeg(){if(Stk&&(hyp(Stk.position.x-C.J.p.x,Stk.position.z-C.J.p.z)>45||!sichtbar(Stk.position)&&!(A?.T?.n==='stock')&&hyp(Stk.position.x-C.J.p.x,Stk.position.z-C.J.p.z)>14)){wegN(Stk);Stk=null}}
function raeum(){if(!H)return;if(!H.tot)H.fort();for(const k of['mund','flN'])wegN(A?.[k]);A?.kindFrei?.();H=null;A=null;hand(0)}

// ---------- Die Hand des Spielers ----------
// art 0 weg, 'streich' streichelt, 'halt' haelt Fleisch hin
let Hd=null,leer_=null;
function hand(art,k=0,dt=0){
 if(!art){if(Hd){Hd.G.visible=false;if(Hd.an){Hd.an=0;leer_||C.J.zeig()}}return}
 const J=C.J;if(!Hd){Hd={G:new T.Group};Hd.h=new Glied(C.K,'flach',-1);Hd.f=new T.Mesh(ding('fleisch'),C.S.mat);Hd.f.layers.set(0);Hd.f.frustumCulled=false;
  // das Fleisch haelt er am Knochen: Faust und Fleisch sind ein Stueck, der Knochen steckt in der Faust, das Fleisch zeigt nach vorn
  Hd.b=new T.Group;Hd.d=new Glied(C.K,'faust',-1);Hd.f.scale.setScalar(.72);Hd.f.rotation.z=-PI/2;Hd.f.position.set(-.003,.155*.72,0);const y=v3(0,0,-1),z=v3(.34,-.94,0).normalize();Hd.q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(v3().crossVectors(y,z),y,z));Hd.b.add(Hd.d.o,Hd.f);Hd.G.add(Hd.h.o,Hd.b);J.wurzel.add(Hd.G)}
 Hd.G.visible=true;Hd.an=1;Hd.t=(Hd.t||0)+dt;Hd.art=art;Hd.k=k}
// Der Jaeger beugt sich hinunter, die Hand liegt auf dem Fell (im Bild gerechnet, wenn Tier und Kamera stehen)
let beug=0;const _hq=new T.Quaternion,_hp=new T.Quaternion;
function handBild(dt){
 const J=C.J,c=C.K.C,ziel=Hd?.an&&H?Hd.k:0;beug+=(ziel-beug)*(1-Math.exp(-dt*5));if(beug<.01&&!Hd?.an)return;
 if(H&&beug>.01){H.T.punkt('kopf',_m,.25);if(A.streich?.rolle){H.T.punkt('brust',_n,1.2);_m.lerp(_n,.75*ss(A.streich.t,.9,1.7))}const f=S_(J.yaw),g=C_(J.yaw),halt=Hd?.art==='halt',y=Math.max(_m.y+(halt?.52:.42),C.W.hoehe(J.p.x,J.p.z)+.46),x=halt?.18:Math.max(0,hyp(_m.x-c.position.x,_m.z-c.position.z)-.50);c.position.x-=f*x*beug;c.position.z-=g*x*beug;if(c.position.y>y)c.position.y+=(y-c.position.y)*beug;
  if(!halt){const e=hyp(_m.x-c.position.x,_m.z-c.position.z);c.rotation.x+=(kl(Math.atan2(_m.y+.10-c.position.y,Math.max(.3,e)),-1.2,.3)-c.rotation.x)*beug}
  c.updateMatrixWorld();J.wurzel.matrix.copy(c.matrixWorld);J.wurzel.matrixWorldNeedsUpdate=true}
 if(!Hd?.an||!H)return;const t=Hd.t,k=Hd.k,o=Hd.h.o,s=Hd.art==='streich',gr=.45+.55*H.alt;
 if(s){// vom Scheitel den Nacken hinab, abheben, wieder nach vorn
  const u=(t*.62)%1,zug=u<.68?ss(u,0,.68):1-ss(u,.68,1),hoch=u<.68?0:S_((u-.68)/.32*PI)*.05;H.T.punkt('kopf',_m,.35);H.T.punkt('kopf',_n,-.25);_m.lerp(_n,zug);const ro=A.streich?.rolle?ss(A.streich.t,1.1,1.7):0;if(ro){H.T.punkt('brust',_n,.2+.9*zug+.5*H.alt);_n.y+=.13*gr;_m.lerp(_n,ro)}{const a=-.035-.045*gr+.03*zug*gr+(.052-.030*zug)*(H.T.welpe?.j||0)/* der Schaedel des Welpen ist hoch gewoelbt */;_m.y+=a+(.03-a)*ro+hoch};
  c.worldToLocal(_m);o.rotation.set(-.42+.14*zug,.72-.18*zug,.12+.10*zug,'YXZ');_n.set(0,.012,.135).applyEuler(o.rotation);const nah=.045*(1-.6*H.alt);o.position.set(_m.x+_n.x-nah+.10*(1-k),_m.y+_n.y-nah*.7-.34*(1-k),_m.z+_n.z+.40*(1-k))}
 else{const f=S_(J.yaw),g=C_(J.yaw);_m.set(J.p.x-f*.66,H.p.y+.20*(gr+.35)+.006*S_(t*1.4),J.p.z-g*.66);{// frisst er, geht die Hand ein wenig mit dem Maul mit
   const na=Hd.na=(Hd.na||0)+((N?.zu==='nimmt'?1:0)-(Hd.na||0))*(1-Math.exp(-dt*5));if(na>.01){H.T.punkt('kopf',_n,.92);_n.y-=.035;_n.x+=f*.055;_n.z+=g*.055;_n.sub(_m);if(_n.length()>.12)_n.setLength(.12);_m.addScaledVector(_n,na)}}// waagerecht zum Kleinen hin, wohin der Jaeger auch schaut: die Drehung der Kamera wird herausgerechnet
  _n.set(-f,.10,-g).normalize().multiplyScalar(-.125).add(_m);c.worldToLocal(_n);_n.y-=.30*(1-k);Hd.b.position.copy(_n);c.getWorldQuaternion(Hd.b.quaternion).invert().multiply(_hq.setFromAxisAngle(_n.set(0,1,0),J.yaw)).multiply(_hp.setFromAxisAngle(_n.set(1,0,0),.10)).multiply(Hd.q)}
 Hd.h.o.visible=s;Hd.b.visible=!s&&k>.02;if(s)Hd.h.ellbogen(Hd.G,_n.set(.52,-.52,-.06),1.4);else Hd.d.ellbogen(Hd.b,_n.set(.34,-.62,.10),1.4)}
// leere Haende: bis er zielt, die Waffe wechselt oder den Ort verlaesst
const leereHand=()=>{leer_={w:C.J.waffe}};
function waffenWeg(){const J=C.J;if(leer_&&(J.ziel>0||J.zug>0||J.wurf>0||J.waffe!==leer_.w||J.wneu||J.stoss>0||J.hieb||J.ausholen||J.deckt||!an)){leer_=null;J.zeig()}
 J.leer=leer_||Hd?.an||J.rudert||J.traegt||J.steigt?1:0;if(!J.leer&&J.leerAlt)J.zeig();J.leerAlt=J.leer;J.handAn=!!Hd?.an;if(J.leer){for(const k of['gB','gS','gF'])J[k].visible=false;J.nah?.verberge();J.hw?.verberge()}}
const bewaffnet=()=>!leer_&&!Hd?.an&&!C.J.schw;

// Wer still steht und den Kleinen am Bau ansieht, sieht genauer hin: das Bild rueckt sanft naeher
let nahK=0;
function hinsehen(dt){
 let k=0;const J=C.J,S=C.S;if(an&&H&&J.an&&!J.schw&&!(J.ziel>0)&&J.tempo<1&&(N&&N.zu!=='drin'&&N.zu!=='flieht'||A?.streich)){const p=H.p,ex=p.x-J.p.x,ez=p.z-J.p.z,d=hyp(ex,ez),w=Math.abs(dw(Math.atan2(-S_(J.yaw),-C_(J.yaw)),Math.atan2(ex,ez)));if(d<12)k=(A?.streich?.55:1)*ss(d,.6,3)*(1-ss(w,.16,.32))}
 nahK+=(k-nahK)*(1-Math.exp(-dt*(k>nahK?1.6:4)));if(nahK>.01){const c=C.K.C;c.fov*=1-.42*nahK;c.updateProjectionMatrix()}}

// ---------- Kurzer Zuruf im Bild ----------
let zr=null;
function zuruf(z,text,art=''){if(!zr){zr=document.createElement('div');zr.id='wo-ruf';(document.getElementById('hud')||document.body).append(zr)}zr.innerHTML=`<i>${Z[z]||''}</i><b>${C.satz(text)}</b>`;zr.className='';void zr.offsetWidth;zr.className='an '+art;clearTimeout(zr.z);zr.z=setTimeout(()=>zr.className='',1700)}

// ---------- Am Bau: scheuer Welpe ----------
// N: zu Zustand, t Zeit darin, angst 0..1.3, warte Sekunden im Bau, halt der Spieler haelt Fleisch hin
const BRAUCH=[4.6,2.5,0],GRENZE=[4.4,2.2,.5],NAH=[7.2,4.8,5.0];
const satt=w=>w.am===heute();
function tu(dt,h){
 const L=h.leib,z=L.z,w=wd();for(const k in z)z[k]=0;L.ruteZ=.08;L.ohrZ=.25;L.wedelZ=0;h.sitzt=h.liegt=0;h.imBau=0;h.o.blick=null;h.o.fressen=0;h.o.droh=0;
 if(!A||!an)return;A.t+=dt;A.laut-=dt;
 if(h.liegtNieder){h.liegt=1;z.wund=1;L.ruteZ=-.3;h.T.g.visible=true;if(A.laut<0){A.laut=zf(5,9);winsel(.55)}return}
 if(w.st==='bau')amBau(dt,h,w);else if(w.st==='mit')begleite(dt,h,w)}
const dreh=(h,x,z)=>{h.zy=Math.atan2(x-h.p.x,z-h.p.z);return Math.abs(dw(h.yaw,h.zy))};
const schau=(h,q,y)=>{h.o.blick=h.blickzu(q,q===C.J.p?y*(1-.38*(C.J.hock||0)):y)};// wer hockt, dem sieht er ins Gesicht und nicht darueber hinweg
function amBau(dt,h,w){
 const J=C.J,L=h.leib,z=L.z,p=h.p,d=hyp(J.p.x-p.x,J.p.z-p.z),dl=w.fl?hyp(J.p.x-w.fl[0],J.p.z-w.fl[1]):99,v=Math.min(2,w.v);h.imBau=1;N.t+=dt;
 const geh=(q,l,s,halt=.22)=>{const[x,zz]=ortB(q,l);return h.geh(x,zz,s,halt)},zu=n=>{N.zu=n;N.t=0;N.n=0;N.a=Math.random()};
 // Angst: Hast, Waffen, Naehe, Schuesse
 if(N.zu!=='drin'&&N.zu!=='flieht'&&J.leben>0){
  const ge=J.hock>.5,g=GRENZE[v]*(ge?.78:1);let a=0;
  if(J.tempo>3.6&&d<26)a+=1.2;else if(J.tempo>1.9&&d<12)a+=.5;else if(J.tempo>.5&&!ge&&d<5)a+=.3;
  if(bewaffnet()&&d<14)a+=J.waffe==='fackel'?.5:.26;if(J.ziel>0&&d<45)a+=1.5;if(d<g&&N.zu!=='naht'&&N.zu!=='zutraut')a+=1.1;
  if(J.letzt!==N.schuss){if(N.schuss!==undefined&&d<60)N.angst=1.3;N.schuss=J.letzt}
  N.angst=kl(N.angst+(a>0?a:-(ge?.55:.3))*dt,0,1.3);
  if(N.angst>1){zu('flieht');N.halt=0;winsel(.8);w.schreck++;N.warte=8+4*Math.min(4,w.schreck);
   if(w.schreck===3&&w.v>0&&!satt(w)){w.v--;C.meldung(tx('misstrau'),'boese')}else C.meldung(tx('schreck'));C.sichern()}}
 h.T.g.visible=N.zu!=='drin';
 const bang=ss(N.angst,.25,.9);L.ohrZ=.9-1.7*bang;L.ruteZ=.1-.9*bang;
 // Winseln weist den Weg
 if(A.laut<0&&d<75){A.laut=N.zu==='drin'?zf(6,10):zf(9,15);if(!satt(w))winsel(d<14?.35:.8)}
 const essenDa=w.fl&&!satt(w)&&dl>=BRAUCH[v]&&N.angst<.45,naht=v===2&&N.halt&&!satt(w);
 switch(N.zu){
  case'drin':{const[x,zz]=ortB(0,-.7);p.x=x;p.z=zz;h.yaw=h.zy=w.ort[2];h.v=0;if(d<46&&N.t>N.warte){N.warte=4;zu('lugt')}break}
  case'lugt':
   if(!geh(0,.66,.8,.12)){z.duck=.7;break}
   if(bang>.4||N.t<1.2)h.liegt=1;else h.sitzt=1;dreh(h,J.p.x,J.p.z);schau(h,J.p,1.2);L.ohrZ=1-1.7*bang;z.neig=(1-bang)*(S_(N.t*.9+N.a*6)>.2?1:S_(N.t*.9+N.a*6)<-.75?-1:0);
   if(naht){zu('naht');break}if(essenDa&&N.t>2.2){zu('holt');break}
   if(d>52)zu('drin');else if(!w.fl&&N.t>5&&N.angst<.2&&d>GRENZE[v]+2)zu('schaut');break;
  case'schaut':{
   if(naht){zu('naht');break}if(essenDa&&N.t>1){zu('holt');break}
   if(!N.n){if(geh(.35,1.85,1.1)){N.n=1;N.t=0}z.duck=.45*bang;break}
   const fern=d>18;if(fern&&N.t>4&&N.a<.5){zu('spielt');break}
   if(dreh(h,J.p.x,J.p.z)<.7)h.sitzt=1;schau(h,J.p,1.3);
   if(N.t>5&&N.t<7.4&&N.a>.4){z.kratz=1;L.seite=N.a>.7?1:-1}else z.neig=S_(N.t*.8+N.a*9)>.3?1:S_(N.t*.8+N.a*9)<-.6?-1:0;
   L.wedelZ=w.v?.35*(1-bang):0;if(d>52&&N.t>9)zu('drin');else if(N.t>14)zu(Math.random()<.5?'spielt':'lugt');break}
  case'spielt':maus(dt,h,N,()=>zu('schaut'));if(essenDa||naht)zu('schaut');break;
  case'holt':{// schleicht sich an, bleibt einmal stehen und prueft
   if(!w.fl||satt(w)){zu('lugt');break}const e=hyp(w.fl[0]-p.x,w.fl[1]-p.z);
   if(!N.n&&e<2.1&&v<2){N.n=1;N.w=1.5}if(N.w>0){N.w-=dt;h.vz=0;schau(h,J.p,1.2);z.neig=N.a>.5?1:-1;z.duck=.4;break}
   if(dl<BRAUCH[v]*.86){N.angst=Math.max(N.angst,.5);zu('lugt');break}
   z.duck=.75-.3*v;L.ruteZ=-.35+.2*v;if(h.geh(w.fl[0],w.fl[1],v?1.3:1.0,.42*h.gr+.10))zu(v?'frisst':'packt');break}
  case'packt':z.nase=1;h.vz=0;if(w.fl)dreh(h,...w.fl);if(N.t>1.0){N.mund=1;w.fl=null;zu('traegt')}break;
  case'traegt':z.traegt=1;L.ruteZ=.2;if(geh(.1,1.7,3.2,.2))zu('nagt');break;
  case'nagt':// liegt vor dem Loch und frisst
   h.liegt=1;z.nase=.75;z.traegt=.6;dreh(h,J.p.x,J.p.z);if(N.t>.5&&!N.n){N.n=1;ton('essen',.5,p,1.4)}if(N.t>5.5)fertig(w);break;
  case'frisst':{
   const auf=N.t>2.6&&N.t<3.9;h.vz=0;if(w.fl)dreh(h,...w.fl);z.nase=auf?0:1;if(auf){schau(h,J.p,1.4);z.neig=1;L.ohrZ=1}if(!N.n){N.n=1;ton('essen',.5,p,1.4)}L.wedelZ=N.t>3?.4:0;if(N.t>6.5){w.fl=null;fertig(w)}break}
  case'satt':
   if(!satt(w)){zu('schaut');break}
   if(N.t<1.6){z.streck=N.t>.3?1:0;break}if(!N.n){if(geh(-.45,1.75,1.0))N.n=1;L.wedelZ=.4;break}
   if(dreh(h,J.p.x,J.p.z)<.8||N.t>6)h.liegt=1;schau(h,J.p,1.3);z.neig=S_(N.t*.7)>.45?1:0;L.wedelZ=w.v>1?.7:.35;
   if(N.t>26||d>50){N.warte=20;zu('heimlich')}break;
  case'heimlich':if(naht||essenDa){zu('schaut');break}if(geh(0,-.7,1.2,.3))zu('drin');break;
  case'naht':{// aus der Hand: drei Stationen, bei jeder wird geprueft
   const st=[3.1,1.75,1.02][N.n]??1.02,fx=-S_(J.yaw),fz=-C_(J.yaw);
   if(!N.halt||satt(w)){N.angst=Math.max(N.angst,.4);zu('schaut');break}
   if(J.hock<.4||J.tempo>.7){N.halt=0;N.angst=Math.min(1,N.angst+.45);C.meldung(tx('ruck'));break}
   const zx=J.p.x+fx*st,zz=J.p.z+fz*st;z.duck=.8-.25*N.n;L.ruteZ=-.3+.25*N.n;
   // zuletzt so dicht, dass das Maul am Fleisch ist (die Hand haelt es .66 vor den Jaeger)
   const dran=()=>{h.T.punkt('kopf',_m,.88);return d<.83+hyp(_m.x-p.x,_m.z-p.z)};
   if(N.s===undefined||N.s<=0){if(N.n===2?dran()||h.geh(J.p.x+fx*.3,J.p.z+fz*.3,.75,.3)||N.t>9&&d<st+.5:h.geh(zx,zz,1.15-.2*N.n,.24)||N.t>9&&d<st+.5){N.s=[1.7,2.0,.1][N.n];N.t=0}}
   if(N.s>0){N.s-=dt;h.vz=0;dreh(h,J.p.x,J.p.z);schau(h,J.p,1.1);z.nase=N.n===1&&N.s<1.1?.5:0;z.neig=N.n===0?1:N.n===1&&N.s>1.1?-1:0;L.ohrZ=.9;if(N.s<=0){N.n++;if(N.n>2){zu('nimmt');ton('essen',.55,p,1.4)}}}break}
  case'nimmt':h.vz=0;dreh(h,J.p.x,J.p.z);z.nase=.32;z.traegt=.5+.5*S_(N.t*9);L.wedelZ=.5;if(N.t>1.7&&N.halt){N.halt=0;C.D.gib(fleisch()||'fleisch',-1);C.Lb.G?.ziel?.()}
   if(N.t>2.6){w.v=3;w.am=heute();zu('zutraut');belfer(.5);C.meldung(tx('zutraut'),'gut');C.sichern()}break;
  case'zutraut':// jetzt laesst er sich anfassen
   if(A.streich){streichelt(dt,h);if(!N)return;break}
   if(d>4){h.geh(J.p.x,J.p.z,2.2,1.5)}else{h.vz=0;if(dreh(h,J.p.x,J.p.z)<.6)h.sitzt=1}schau(h,J.p,1.3);z.neig=S_(N.t*1.1)>0?1:-1;L.wedelZ=.9;L.ohrZ=.5;L.ruteZ=.4;if(N.t>16){kommMit();return}break;
  case'flieht':{z.duck=.35;L.ruteZ=-1;L.ohrZ=-1;if(geh(0,-.7,5.0,.3)){zu('drin');N.angst=.25}break}}
 if(N.mund||N.zu==='nagt')N.zeig=1;else N.zeig=0}
function fertig(w){w.v=Math.min(2,w.v+1);w.am=heute();w.fl=null;N.mund=0;N.zu='satt';N.t=0;N.n=0;N.angst=0;C.meldung(tx('gefressen')[w.v-1],'gut');C.sichern()}
function lege(){
 const w=wd(),J=C.J,a=fleisch();if(!a)return;let x=J.p.x-S_(J.yaw)*1.0,z=J.p.z-C_(J.yaw)*1.0;const[bx,bz]=ortB(0,.8),e=hyp(x-bx,z-bz);if(e<1.5){const k=1.5/(e||1);x=bx+(x-bx)*k;z=bz+(z-bz)*k}
 if(C.W.hw(x,z)<.05){x=J.p.x;z=J.p.z}C.D.gib(a,-1);C.Lb.G?.ziel?.();w.fl=[+x.toFixed(2),+z.toFixed(2)];ton('treffer_boden',.3,C.J.p,1.3);C.sichern()}
function kommMit(){
 const w=wd();w.st='mit';w.name=vorschlag();w.da=zeit();w.satt=heute();w.wo='mit';w.leben=1;w.fl=null;w.nieder=null;w.weg=0;wuchs(true);H.kind=1;
 A.T=null;A.pause=3;A.streich=null;N=null;ton('fund',.8);C.karte(tx('mit.titel'),tx('mit.text'));C.merke?.('wolf',w.name);C.sichern();A.sagName=2.4}
// Aktionen am Bau
function sucheBau(w,p){
 const J=C.J,[x,z]=ortB(0,.8),ex=x-J.p.x,ez=z-J.p.z,db=hyp(ex,ez);if(db>(w.fl?20:13)||!N||!H)return null;
 if(N.zu==='zutraut')return vorMir(H.p.x,H.p.z,2.6,.9)?{art:'wolfstreich',text:tx('tu.streichel'),tu:()=>{streich();N.t=0;A.nachher=kommMit}}:null;
 if((ex*-S_(J.yaw)+ez*-C_(J.yaw))/(db||1)<(db<3?-.2:.55))return null;
 const T=(k,tu,o)=>({art:'wolf'+k,text:tx('tu.'+k),tu,...o}),v=Math.min(2,w.v);
 if(satt(w))return N.zu==='drin'?T('schlaeft'):T('morgen');
 if(/packt|traegt|nagt|frisst|nimmt/.test(N.zu))return T('frisst');
 if(N.halt)return T('still');
 if(bewaffnet())return T('waffe',leereHand);
 if(N.angst>.5)return T('angst');
 if(w.fl)return hyp(J.p.x-w.fl[0],J.p.z-w.fl[1])<BRAUCH[v]?T('zurueck'):T('warte');
 if(!fleisch())return T('hunger');
 if(v<2)return db<=NAH[v]?T('lege',lege):T('naeher');
 if(db>NAH[2])return T('naeher');return J.hock>.5?T('halte',()=>{N.halt=1;N.s=0}):T('hock')}
const vorMir=(x,z,weit,breit)=>{const J=C.J,ex=x-J.p.x,ez=z-J.p.z,d=hyp(ex,ez);return d<weit&&(d<.5||Math.abs(dw(Math.atan2(-S_(J.yaw),-C_(J.yaw)),Math.atan2(ex,ez)))<breit)};

// ---------- Streicheln ----------
function streich(){if(!H||A.streich)return;A.streich={t:0,da:3.6,tief:C.J.hock>.5};A.T=null;H.leib.seite=Math.random()<.5?1:-1;const st=art3(H.alt);if(st<2&&Math.random()<.75)A.streich.rolle=1;setTimeout(()=>H&&(st?ton('welpe_belfer0',.25,H.p,.75):winsel(.3)),500)}
function streichelt(dt,h){
 const s=A.streich,J=C.J,L=h.leib,z=L.z;s.t+=dt;h.vz=0;const gr=.45+.55*h.alt;
 // der Spieler bleibt stehen, der Blick geht zu ihm hinunter
 if(J.tempo>.9&&s.t>.4||J.ziel>0||J.schw){s.t=Math.max(s.t,s.da)}
 h.T.punkt('kopf',_m,.3);const a=J.auge(_n),e=hyp(_m.x-a.x,_m.z-a.z),k=1-Math.exp(-dt*4.5);
 if(s.t<s.da){J.yaw+=dw(J.yaw,Math.atan2(-(_m.x-a.x),-(_m.z-a.z)))*k;J.pit+=(kl(Math.atan2(_m.y-a.y,Math.max(.35,e)),-1.15,.2)-J.pit)*k;J.taste.v=J.taste.z=J.taste.l=J.taste.r=0;
  if(e>.95&&J.boden){const v=Math.min(1.1,(e-.9)*2.2)*dt;J.p.x+=(_m.x-a.x)/e*v;J.p.z+=(_m.z-a.z)/e*v}}
 const w=ss(s.t,.25,.8)*(1-ss(s.t,s.da-.35,s.da));hand('streich',w,dt);
 dreh(h,J.p.x,J.p.z);L.wedelZ=1.1*ss(s.t,.3,1);L.ruteZ=.35;L.ohrZ=-.25;z.genuss=1;
 if(s.rolle&&s.t>1.0&&s.t<s.da-.1){z.rolle=1;z.genuss=0}else if(s.t>.3)h.sitzt=1;
 if(s.t>=s.da+.15){A.streich=null;hand(0);A.froh=5;A.pause=1.2;const f=A.nachher;A.nachher=null;f?.();const v=wd();if(v.st==='mit'&&!C.S.Uhr.gestr){v.lieb=(v.lieb||0)+1}}}

// ---------- Taetigkeiten im Lager und beim Rasten ----------
const TAT={
 // sitzen und den Spieler anschauen, der Kopf legt sich schief
 guck:{da:[5,10],tu(dt,h,T){const J=C.J,L=h.leib,q=dreh(h,J.p.x,J.p.z);if(q<.6||T.sitz){T.sitz=1;h.sitzt=1}schau(h,J.p,1.4);const k=S_(T.t*1.05+T.a*6);L.z.neig=k>.35?1:k<-.7?-1:0;L.ohrZ=.9;L.wedelZ=h.d<5?.45:.1;if(T.pf===undefined)T.pf=Math.random()<.35&&h.alt<.9?zf(2,4):99;if(T.t>T.pf&&T.t<T.pf+1.6&&h.d<3)L.z.zeigen=.9}},
 schnueff:{da:[7,13],tu(dt,h,T){const z=h.leib.z;z.nase=T.halt>0&&T.halt<.7?.2:1;h.leib.ruteZ=.3;if(T.halt>0){T.halt-=dt;h.vz=0;if(T.gr)z.grab=1;return}T.z??=punktBei(h.p.x,h.p.z,2,5.5);if(!T.z||h.geh(T.z[0],T.z[1],.95,.4)){T.z=null;T.halt=zf(.8,2);T.gr=Math.random()<.25}}},
 kratz:{da:[2.6,3.6],tu(dt,h,T){h.sitzt=1;if(T.t>.5)h.leib.z.kratz=1}},
 streck:{da:[2.6,3],tu(dt,h,T){h.leib.z.streck=T.t<2.2?1:0;if(T.t>2.3)h.leib.wedelZ=.3}},
 lieg:{da:[14,30],tu(dt,h,T){h.liegt=1;const L=h.leib;L.z.hechel=A.muede>0?1:0;if(h.d<9&&S_(T.t*.35+T.a*5)>.1)schau(h,C.J.p,1.3);L.wedelZ=h.d<3?.5:0;L.z.neig=h.d<4&&S_(T.t*.9)>.75?1:0}},
 // zum Feuer, zweimal im Kreis und hinlegen
 schlaf:{da:[45,90],tu(dt,h,T){const L=h.leib,z=L.z;if(!T.z){T.z=feuerplatz(h)||[h.p.x,h.p.z];T.k=0}
   if(!T.da){if(h.geh(T.z[0],T.z[1],T.z.w||1.3,.45))T.da=1;T.t=0;return}
   if(T.k<PI*3.4&&!T.fest){T.k+=dt*2.3;z.nase=.5;h.nah(_m.set(h.p.x+S_(h.yaw+1.35),0,h.p.z+C_(h.yaw+1.35)),.55);return}
   T.fest=1;h.liegt=1;L.seite=T.a>.5?1:-1;const wach=T.wach>0;if(wach)T.wach-=dt;else if(h.d<2.2&&C.J.tempo>.4&&Math.random()<dt*.25)T.wach=zf(2,4);
   z.ringel=wach?.25:1;L.ohrZ=wach?.8:-.1;if(wach){schau(h,C.J.p,1.3);L.wedelZ=.5}else if(S_(T.t*.23+T.a*7)>.96)L.wedelZ=.35/* traeumt */}},
 // wild im Kreis, dazwischen Spielverbeugung
 toll:{da:[10,15],tu(dt,h,T){const L=h.leib,z=L.z;L.ruteZ=.55;L.ohrZ=-.35;if(T.halt>0){T.halt-=dt;h.vz=0;dreh(h,C.J.p.x,C.J.p.z);z.bow=1;L.wedelZ=1.1;if(T.halt<.35&&!T.b){T.b=1;belfer(.55)}return}
   if(!T.z){T.x??=h.p.x;T.y??=h.p.z;T.w=(T.w??T.a*6)+(T.a>.5?1:-1)*zf(1.3,2.5);const q=(2.1+1.5*h.alt)*zf(.8,1.5);T.z=punktBei(T.x+S_(T.w)*q,T.y+C_(T.w)*q,0,.9)}const v=[5,6.6,7.2][art3(h.alt)];if(!T.z||h.geh(T.z[0],T.z[1],v*(.86+.14*S_(T.t*2)),1.35,1)){T.z=null;T.runde=(T.runde||0)+1;if(T.runde%3===0){T.halt=zf(.9,1.5);T.b=0}}},ende(){A.muede=20}},
 // jagt die eigene Rute, der Welpe purzelt am Schluss um
 rute:{da:[4.6,5.6],tu(dt,h,T){const L=h.leib,z=L.z;if(T.t<3.3){const s=T.a>.5?1:-1;h.nah(_m.set(h.p.x+S_(h.yaw+1.5*s),0,h.p.z+C_(h.yaw+1.5*s)),1.25);h.leib.seite=s;z.ringel=0;L.ruteZ=.2;h.o.blick=null;h.T.B&&(z.neig=s*.5);if(T.t>.5&&!T.b){T.b=1;belfer(.4)}}else{h.vz=0;if(h.alt<.5&&T.t>3.5&&T.t<5)z.rolle=1;else L.wedelZ=.6}}},
 maus:{da:[9,9],tu(dt,h,T){maus(dt,h,T,()=>{T.aus=1})}},
 rolle:{da:[3.6,4.6],tu(dt,h,T){h.vz=0;if(T.t>.3&&T.t<T.da-.7)h.leib.z.rolle=1;h.leib.seite=T.a>.5?1:-1}},
 bow:{da:[2.4,3.4],tu(dt,h,T){const L=h.leib;if(dreh(h,C.J.p.x,C.J.p.z)>.5&&T.t<1)return;h.vz=0;L.z.bow=S_(T.t*2.4)>-.75?1:0;L.wedelZ=1.2;L.ohrZ=.8;schau(h,C.J.p,1.3);if(!T.b&&T.t>.7){T.b=1;belfer(.6)}}},
 bettel:{da:[7,11],tu(dt,h,T){const J=C.J;if(!T.da_){if(h.geh(J.p.x,J.p.z,2.4,1.6))T.da_=1;T.t=0;return}h.vz=0;if(dreh(h,J.p.x,J.p.z)<.6)h.sitzt=1;schau(h,J.p,1.5);const L=h.leib;L.z.neig=S_(T.t*1.3)>0?1:-1;L.ohrZ=.4;L.z.zeigen=T.t>2.5&&T.t<4?1:0;if(A.laut<0){A.laut=zf(3.5,6);winsel(.45)}}},
 heul:{da:[6,6],tu(dt,h,T){h.sitzt=1;if(T.t>.9&&T.t<4.6)h.leib.z.heul=1;if(T.t>1.2&&!T.b){T.b=1;h.alt<.6?ton('welpe_heul',.6,h.p,zf(.95,1.1)):C.S.ton.tier('wolf','heul',h.p)}}},
 kind:{da:[60,60],tu:mitKind,ende(){A?.kindFrei?.()}},
 friss:{da:[4.6,4.6],tu(dt,h,T){h.vz=0;const L=h.leib;if(T.f){if(T.t<.1||hyp(T.f[0]-h.p.x,T.f[1]-h.p.z)>.5*h.gr+.25&&!T.da_){T.t=Math.min(T.t,.3);if(!h.geh(T.f[0],T.f[1],2.6,.42*h.gr+.12))return}T.da_=1;dreh(h,...T.f)}L.z.nase=T.t<4?1:0;if(!T.b){T.b=1;ton('essen',.55,h.p,1.25)}L.wedelZ=.8;if(T.t>3.9&&A.flN){wegN(A.flN);A.flN=null}},ende(){wegN(A?.flN);if(A){A.flN=null;A.froh=8}}},
 stock:{da:[22,22],tu:holStock,ende(){lassFallen()}}};
// ducken, mit dem Hintern wackeln, springen, scharren, verwundert schauen
function maus(dt,h,T,ende){
 const L=h.leib,z=L.z;T.m=(T.m||0)+dt;const t=T.m;h.vz=0;L.ohrZ=1;
 if(t<.9){if(!T.r){T.r=1;h.zy=h.yaw+zf(-1.2,1.2)}z.zeigen=0}
 else if(t<2.1){z.duck=.9;L.ruteZ=.4;L.wedelZ=t>1.4?.75:0}
 else if(t<2.62){const k=(t-2.1)/.52;z.sprung=k<.85?1:0;L.hoch=.46*h.gr*4*k*(1-k)*1.4;L.hp=k<.5?-1:1;if(!T.s){T.s=1;ton('sprung',.2,h.p,1.5)}h.v=2.4*h.gr+.8;h.vz=h.v}
 else if(t<4.6){L.hoch=0;z.nase=1;z.grab=t>3?1:0;if(z.grab&&Math.random()<dt*9)C.S.P.staub(h.p.x+S_(h.yaw)*.4*h.gr,h.p.y,h.p.z+C_(h.yaw)*.4*h.gr,.18)}
 else if(t<6.4){z.neig=t<5.5?1:-1}else{T.m=0;T.r=T.s=0;ende()}
 if(t>=2.62)L.hoch=0}
// freier Punkt in der Naehe: im Lager auf dem Wegeraster, sonst trocken und nicht im Baum
function punktBei(x,z,a,b){const W=C.W,wg=C.Si?.wege;for(let i=0;i<14;i++){const w=Math.random()*PI*2,q=zf(a,b),X=x+S_(w)*q,Y=z+C_(w)*q;if(W.hw(X,Y)<.08||W.normale(X,Y,_n).y<.86||!W.drin(X,Y))continue;if((W.sperren||[]).some(q=>hyp(q[0]-X,q[1]-Y)<q[2]+.5))continue;let ok=1;W.stamm(X,Y,1.6,(sx,sz,r)=>{if(hyp(sx-X,sz-Y)<r+.5)ok=0});W.felsNah(X,Y,4,f=>{if(hyp(f.x-X,f.z-Y)<f.r+.4)ok=0});if(!ok)continue;if(wg&&wg.in(X,Y)&&imLager(X,Y,24)){const[i0,j0]=wg.z(X,Y);if(wg.F[j0*wg.n+i0])continue}return[X,Y]}return null}
// Schlafplatz: am eigenen Feuer, dort wo niemand sitzt
function feuerplatz(h){const f=(C.W.feuer||[]).filter(q=>imLager(q.x,q.z,20)).sort((a,b)=>hyp(a.x-lager()[0],a.z-lager()[1])-hyp(b.x-lager()[0],b.z-lager()[1]))[0];if(!f||!imLager(h.p.x,h.p.z,30))return null;let b=null,bw=-9;for(let i=0;i<16;i++){const a=i*.3927,x=f.x+S_(a)*2.15,z=f.z+C_(a)*2.15;if((C.W.sperren||[]).some(q=>hyp(q[0]-f.x,q[1]-f.z)>.4&&hyp(q[0]-x,q[1]-z)<q[2]+.45))continue;let e=3;for(const P of C.Si.L)if(!P.t.weit)e=Math.min(e,hyp(P.t.g.position.x-x,P.t.g.position.z-z));const g=e-hyp(h.p.x-x,h.p.z-z)*.05;if(e>.8&&g>bw){bw=g;b=[x,z]}}return b}

// ---------- Spiel mit einem Kind ----------
// laufen(1): das Kind rennt voraus, der Wolf hinterher; dann umgekehrt. Kinder bleiben dabei immer im Lager
function mitKind(dt,h,T){
 const Si=C.Si,L=h.leib,z=L.z;
 if(!T.P){const K=Si.L.filter(P=>stufe(P.d)==='kind'&&!P.dienst&&!P.rede&&!P.folge&&!P.t.weit&&P.zu!=='fort'&&P.d.nieder==null&&imLager(P.t.g.position.x,P.t.g.position.z,20));
  T.P=K[Math.random()*K.length|0];if(!T.P){T.aus=1;return}T.ph='hin'}
 const P=T.P,q=P.t.g.position,e=hyp(q.x-h.p.x,q.z-h.p.z);L.ohrZ=.6;L.ruteZ=.5;
 if(P.rede||C.Lb.rede||C.St?.alarmRest?.()!=null){T.aus=1;return}
 if(T.ph==='hin'){if(h.geh(q.x,q.z,3.2,1.7)){T.ph='bow';T.p=0;kindDienst(P,T,h)}else if(T.t>18)T.aus=1;return}
 T.p+=dt;
 if(T.ph==='bow'){h.vz=0;dreh(h,q.x,q.z);z.bow=T.p>.25&&T.p<1.5?1:0;L.wedelZ=1.2;if(T.p>.4&&!T.b){T.b=1;belfer(.55)}if(T.p>1.7){T.b=0;T.r=(T.r||0)+1;T.p=0;if(T.r>5){T.ph='schluss';return}T.ph=T.r%2?'jagt':'vorn';T.z=punktBei(lager()[0],lager()[1],5,15);if(!T.z)T.aus=1;ton('kind_lacht'+(Math.random()*2|0),.55,q)}return}
 if(T.ph==='jagt'){// Kind rennt, Wolf huepft hinterher
  h.geh(q.x,q.z,Math.max(1.5,(P.v||0)+.9),1.25);if(T.p>1.5&&!T.b){T.b=1;belfer(.45)}if(T.da_&&e<2.4||T.p>9){T.ph='bow';T.p=0;T.da_=0;T.b=0}return}
 if(T.ph==='vorn'){L.ohrZ=-.2;if(h.geh(T.z[0],T.z[1],3.9,.8)||T.p>8){T.ph='bow';T.p=0;T.b=0}return}
 // zum Schluss laesst er sich kraulen
 if(e>1.05&&T.p<5){h.geh(q.x,q.z,1.3,.95);return}h.vz=0;dreh(h,q.x,q.z);L.wedelZ=1;if(h.alt<.6&&T.p>1.2&&T.p<5)z.rolle=1;else{h.sitzt=1;z.genuss=1}if(T.p>6.5)T.aus=1}
function kindDienst(P,T,h){
 const Si=C.Si,t=P.t;A.kindFrei=()=>{if(A)A.kindFrei=null;if(P.dienst===tu)Si.frei(P)};t.sitzH=null;
 const tu=(P,dt)=>{const p=t.g.position,H_=h.p,pose={};let v=0,zx=null,zz=0;P.nutz={};P.greif={};P.sitz=null;t.sitzH=null;t.hand.L=t.hand.R=null;t.o={blick:null};
  if(T.ph==='jagt'&&T.z&&!T.da_){if(!T.w){T.w=Si.wege.suche(p.x,p.z,...T.z);T.wi=0}while(T.wi<T.w.length-1&&hyp(T.w[T.wi][0]-p.x,T.w[T.wi][1]-p.z)<.45)T.wi++;const q=T.w[T.wi];if(hyp(T.z[0]-p.x,T.z[1]-p.z)<.6)T.da_=1;else[zx,zz]=q,v=2.7}
  else{T.w=null;if(T.ph==='vorn'){const e=hyp(H_.x-p.x,H_.z-p.z);if(e>2.6&&T.p>.4){if((T.wt=(T.wt||0)-dt)<0){T.wt=.5;T.kw=Si.wege.suche(p.x,p.z,H_.x,H_.z)}const q=T.kw?.find(q=>hyp(q[0]-p.x,q[1]-p.z)>.5)||[H_.x,H_.z];[zx,zz]=q;v=2.5}}}
  const a=zx!==null?Math.atan2(zx-p.x,zz-p.z):Math.atan2(H_.x-p.x,H_.z-p.z),dy=dw(P.yaw,a);P.yaw+=kl(dy,-dt*6,dt*6);v*=kl(1.25-Math.abs(dy),.1,1);
  P.v=(P.v||0)+kl(v-(P.v||0),-7*dt,5*dt);p.x+=S_(P.yaw)*P.v*dt;p.z+=C_(P.yaw)*P.v*dt;for(const q of C.W.sperren||[]){const ex=p.x-q[0],ez=p.z-q[1],l=hyp(ex,ez);if(l<q[2]&&l>1e-3){p.x=q[0]+ex/l*q[2];p.z=q[1]+ez/l*q[2]}}
  if(P.v<.3){const k=S_((T.p||0)*7);if(T.ph==='schluss'){pose.brust=[.42,0,0];pose.hAL=[-.7,0,.1];pose.hAR=[-.9+.12*k,0,-.1];P.hocke=.75}else{pose.hAL=[-.5-.2*k,0,.5];pose.hAR=[-.5+.2*k,0,-.5];pose.brust=[.10,0,0];P.hocke=.25}t.o={blick:_n.set(S_(P.yaw),-.55,C_(P.yaw)).clone()}}else P.hocke=0;
  t.v+=(P.v-t.v)*(1-Math.exp(-dt*9));t.pose=pose;t.hocke=(t.hocke||0)+((P.hocke||0)-(t.hocke||0))*(1-Math.exp(-dt*5));t.g.rotation.y=P.yaw};
 Si.dienst(P,tu)}

// ---------- Begleiten ----------
const tempoMax=()=>[6.7,9.8,11.2][art3(H.alt)];
function begleite(dt,h,w){
 const J=C.J,S=C.S,L=h.leib,z=L.z,p=h.p,st=art3(h.alt),d=h.d=hyp(J.p.x-p.x,J.p.z-p.z);
 h.T.g.visible=true;h.T.selbst=1;/* schuettelt sich hier, nicht in schmutz.js */A.muede=Math.max(0,(A.muede||0)-dt);A.froh=Math.max(0,(A.froh||0)-dt);if(h.v>5)A.muede=Math.min(14,A.muede+dt*2.2);
 if(A.sagName>0&&(A.sagName-=dt)<=0){A.sagName=0;C.blatt('wolfname')}
 // im Wasser und danach: ein paar Schritte vom Ufer, dann schuettelt er sich
 if(h.nass){A.nass=.55;z.schwimm=1}
 else if(A.nass>0&&C.W.hw(p.x,p.z)>-.05){A.nass-=dt;if(A.nass<=0){A.schuettel=1.5;/* Naesse im Fell: schmutz.js */const m=h.T.sm;if(m){m.sch=1.25;m.war=0}}}
 if(A.schuettel>0){A.schuettel-=dt;h.vz=0;z.schuettel=A.schuettel>.3?1:0;if((A.sp=(A.sp||0)-dt)<0&&A.schuettel>.35){A.sp=.11;S.P.spritzer(p.x+zf(-.2,.2),p.y+.45*h.gr,p.z+zf(-.2,.2),.16*h.gr);if(!A.spT){A.spT=1;ton('schuetteln_klein',.6,p);if(d<2.1&&C.K.tropfen!==undefined)C.K.tropfen=Math.max(C.K.tropfen,.55)}}if(A.schuettel<=0)A.spT=0;return}
 if(A.froh>0){L.wedelZ=.8;L.ruteZ=.4}
 if(A.streich)return streichelt(dt,h);
 if(A.geht)return gehtJagen(dt,h);
 if(A.auftrag)return ausfuehren(dt,h,w,st);
 if(A.feind&&st)return wehre(dt,h,st);
 if(A.warn)return warne(dt,h,st);
 if(A.wild&&w.wo==='mit')return zeige(dt,h,st);
 const daheim=imLager(p.x,p.z,27),beiMir=imLager(J.p.x,J.p.z,24)&&!drinnen(J.p);
 if(w.wo==='lager')return daheim?lebe(dt,h,w,st):void(h.geh(lager()[0]+2,lager()[1]-6,w.nieder?1:4,2),L.ruteZ=0);
 if(w.wo==='dort')return bleibe(dt,h,w);
 // heim kommt er bis zum Spieler; erst wenn der stehen bleibt, geht er seiner Wege
 A.da=beiMir&&daheim&&(A.da||d<7&&J.tempo<1);if(A.da)return lebe(dt,h,w,st);
 folge(dt,h,w,st)}
function starte(n,o={}){const t=TAT[n];if(!t)return;A.T?.t_?.ende?.();A.T={n,t:0,a:Math.random(),da:zf(...t.da),t_:t,...o}}
function stopp(p=1){if(A.T){const t=A.T.t_;A.T=null;H.leib.hoch=0;t.ende?.()}A.pause=p}
// laufende Taetigkeit; true, solange sie dauert
function tat(dt,h){const T=A.T;if(!T)return false;T.t+=dt;T.t_.tu(dt,h,T);if(A&&A.T===T&&(T.aus||T.t>T.da))stopp(zf(.4,2.4));return true}
const aus=o=>{let s=0;for(const k in o)s+=Math.max(0,o[k]);let r=Math.random()*s;for(const k in o)if((r-=Math.max(0,o[k]))<0)return k;return'guck'};
function lebe(dt,h,w,st){
 const u=C.S.Uhr.stunde,nacht=u>21.4||u<5.3,J=C.J,L=h.leib;
 if(A.T?.n==='schlaf'&&nacht)A.T.da=1e4;else if(nacht&&A.T&&!/schlaf|friss|heul/.test(A.T.n)){stopp(.2)}
 if(A.T?.n==='schlaf'&&!nacht&&A.T.da>1e3){stopp(.1);starte('streck');return}
 // geht der Spieler zuegig los, laeuft er ein Stueck mit
 if(!nacht&&w.wo==='mit'&&!A.T&&h.d<9&&h.d>3&&J.tempo>1.5)A.mitT=6;if(A.mitT>0){A.mitT-=dt;if(!A.T&&J.tempo>.4){folge(dt,h,w,st);return}}
 // stellt sich jemand in ihn hinein, steht er auf und schnueffelt ein Stueck weiter
 A.eng=h.v<.3&&A.T?.n!=='kind'&&C.Si.L.some(P=>!P.t.weit&&hyp(P.t.g.position.x-h.p.x,P.t.g.position.z-h.p.z)<.3+.15*h.gr)?(A.eng||0)+dt:0;
 if(A.eng>.7){A.eng=0;const z=punktBei(h.p.x,h.p.z,1.6,3.5);if(z){stopp();starte('schnueff');A.T.z=z}}
 if(tat(dt,h))return;
 h.vz=0;L.ruteZ=.15;if(h.d<8)schau(h,J.p,1.4);
 if((A.pause-=dt)>0)return;
 if(nacht){A.heul??=0;if(u>21.4&&u<23&&A.heul!==heute()&&h.d<40){A.heul=heute();starte('heul');return}starte('schlaf');return}
 const hung=w.satt<heute(),nah=h.d<9&&w.wo==='mit',jung=1-h.alt;
 const kinder=C.Si.L.some(P=>stufe(P.d)==='kind'&&!P.t.weit&&P.zu!=='fort'&&!P.dienst);
 const n=aus({guck:nah?3:.4,schnueff:2.6,kratz:.7,streck:A.letzt==='lieg'||A.letzt==='schlaf'?6:.3,lieg:1.2+1.5*h.alt+(A.muede>0?4:0),schlaf:.8+.6*h.alt,toll:1+3.2*jung,rute:.2+1.5*jung,maus:1.1+.5*jung,rolle:.6,bow:nah?.6+1.4*jung:0,kind:kinder&&A.letzt!=='kind'?1.6+2.4*jung:0,bettel:hung&&u>9&&nah&&fleisch()?2.4:0});
 A.letzt=n;starte(n)}
function bleibe(dt,h,w){const L=h.leib;if(tat(dt,h))return;h.vz=0;if(w.p&&hyp(h.p.x-w.p[0],h.p.z-w.p[1])>2.5){h.geh(w.p[0],w.p[1],2.5,.8);return}
 A.sitzT=(A.sitzT||0)+dt;if(A.sitzT<25)h.sitzt=1;else h.liegt=1;schau(h,C.J.p,1.4);if(h.d<20)dreh(h,C.J.p.x,C.J.p.z);L.ohrZ=.8;L.z.neig=h.d<12&&S_(A.sitzT*.8)>.6?1:0;L.wedelZ=h.d<5?.5:0}
function folge(dt,h,w,st){
 if(C.W.boot?.wolf(h)){if(A.T)stopp(.5);return}
 const J=C.J,L=h.leib,z=L.z,p=h.p,d=h.d,fx=-S_(J.yaw),fz=-C_(J.yaw),rx=C_(J.yaw),rz=-S_(J.yaw),innen=drinnen(J.p);
 // zu weit weg und nicht im Bild: er kommt von hinten nachgelaufen
 if(innen!==drinnen(p)||d>(innen?sichtbar(p)?30:16:120)||d>58&&!sichtbar(p)){hole(h);return}
 const P=C.Si.L.find(q=>q.folge&&q.fo&&q.fo.zu!=='heim');if(P)A.seite=-P.fo.s;
 const ex=p.x-J.p.x,ez=p.z-J.p.z,vor=ex*fx+ez*fz,quer=ex*rx+ez*rz,zielt=J.ziel>0||J.zug>0||J.wurf>0,duckt=J.hock>.5;
 // er laeuft schraeg voraus, wo man ihn sieht; der Kleine mal vorneweg, mal hinterher; auf der Pirsch knapp daneben, beim Zielen dahinter
 let q=A.seite*(1.35+.3*h.gr),l=-.55;if(zielt){q=A.seite*1.75;l=-1.25}else if(duckt){q=A.seite*1.6;l=.75}else if(J.tempo>1.1&&!J.schw){A.lt=(A.lt||0)+dt;if(st){q=A.seite*(1.75+.25*S_(A.lt*.31));l=2.8+.6*S_(A.lt*.23)}else{q=A.seite*(1.35+.35*S_(A.lt*.37));l=.9+1.7*S_(A.lt*.55)}if(innen)l=Math.min(l,1.2)}else if(J.tempo<=1.1&&A.folgt===0)l=0
 const W=C.W,frei=(q,l)=>{const x=J.p.x+rx*q+fx*l,Z=J.p.z+rz*q+fz*l;return W.drin(x,Z)&&W.normale(x,Z,_n).y>.72&&(J.schw||W.hw(x,Z)>-1.2)};if(!frei(q,l)){q*=.3;l=-1.7}
 const zx=J.p.x+rx*q+fx*l,zz=J.p.z+rz*q+fz*l,e=hyp(zx-p.x,zz-p.z);
 // aus der Schusslinie
 const linie=zielt&&vor>-.4&&Math.abs(quer)<1.15+Math.max(0,vor)*.07;
 const eng=d<.62+.3*h.gr&&J.tempo>.5;// steht im Weg
 if(J.tempo>1.1||zielt||duckt&&e>2.4){if(A.T)stopp(1.5)}
 if(A.T&&d<9){if(tat(dt,h))return}else if(A.T)stopp(.5);
 if(linie||eng){A.folgt=1;const s=quer>=0?1:-1,k=eng?1.5:1.9;h.wasser=J.schw?1:0;h.nah(_m.set(J.p.x+rx*s*k+fx*Math.min(vor,eng?vor:1)-fx*.8,0,J.p.z+rz*s*k+fz*Math.min(vor,eng?vor:1)-fz*.8),linie?3.6:2.2);z.duck=linie?.5:0;return}
 h.wasser=J.schw||C.W.hw(J.p.x,J.p.z)<-.3||A.schwT>0?1:0;if(h.wasser&&J.schw)A.schwT=9;else if(A.schwT>0)A.schwT-=dt;
 // Steht der Spieler, genuegt es, nah zu sein: der Platz neben ihm dreht sich mit seinem Blick, und wer den Wolf ansieht, liesse ihn sonst endlos kreisen
 const ruht=J.tempo<.6&&!zielt,dicht=.7+.3*h.gr;if(A.folgt?e<.55||ruht&&d<2.2&&d>dicht:e<2.3&&d<3.6&&J.tempo<.6)A.folgt=0;else A.folgt=1;
 if(A.folgt&&ruht&&d<=dicht){const k=(dicht+.35)/Math.max(d,.05);h.geh(J.p.x+(d>.05?ex:.1)*k,J.p.z+ez*k,1.3,.2);z.duck=0;return}
 const max=tempoMax()*(duckt&&d<16?.24:1);
 if(A.folgt){A.steht=0;const v=kl(J.tempo*1.03+e*(d>8?.95:.75),.7,max);h.geh(zx,zz,v,.5);z.duck=duckt?.75:0;L.ruteZ=duckt?-.1:h.v>5?.18:.32;L.ohrZ=h.v>5?-.2:duckt?.7:.35;L.wedelZ=!duckt&&h.v<3?.14:0;if(A.muede>9)z.hechel=1;return}
 // Rast neben dem Spieler
 h.vz=0;A.steht=(A.steht||0)+dt;z.duck=duckt?.8:0;L.ohrZ=duckt?.9:.35;if(duckt){h.zy=J.yaw+PI;h.liegt=A.steht>4?1:0;return}
 if(A.steht<1.2){if(Math.abs(dw(h.yaw,J.yaw+PI))>1)h.zy=J.yaw+PI;return}
 if(A.muede>4&&A.steht<9){h.sitzt=1;z.hechel=1;schau(h,J.p,1.4);return}
 if(A.steht>zf2_(A)){const j=1-h.alt,gras=C.W.maske(p.x,p.z,2)>.4;const n=drinnen(J.p)?aus({guck:3,schnueff:2,kratz:1,lieg:A.steht>30?3:0}):aus({guck:3,schnueff:2.6,kratz:.8,streck:.5,lieg:A.steht>25?3:.2,bow:.4+1.6*j,maus:gras?1+j:.2,rolle:.3+.5*j,rute:j,toll:.5*j,bettel:w.satt<heute()&&fleisch()?1.6:0});A.letzt=n;starte(n);A.wart=A.steht+zf(2,6)}
 else{h.sitzt=A.steht>2?1:0;schau(h,J.p,1.4)}}
const zf2_=A=>A.wart>A.steht+9?2.5:A.wart||2.5;
const sichtbar=q=>{const J=C.J,ex=q.x-J.p.x,ez=q.z-J.p.z,d=hyp(ex,ez);return d<150&&(ex*-S_(J.yaw)+ez*-C_(J.yaw))/(d||1)>.35};
// ungesehen hinter den Spieler; in der Hoehle dicht dahinter
function hole(h,r0){
 const J=C.J,W=C.W,innen=drinnen(J.p);for(let i=0;i<26;i++){const a=J.yaw+((i&1?1:-1)*(i>>1)*.16),r=innen?1.3+(i>>3)*.5:(r0||20)+(i>>2)*2.5,x=J.p.x+S_(a)*r,z=J.p.z+C_(a)*r;
  if(!W.drin(x,z)||W.normale(x,z,_n).y<.78||W.hw(x,z)<(J.schw?-9:-.3)||W.fremd(x,z))continue;let ok=1;W.stamm(x,z,1.5,(X,Z,r)=>{if(hyp(X-x,Z-z)<r+.4)ok=0});if(!ok||(W.sperren||[]).some(q=>hyp(q[0]-x,q[1]-z)<q[2]+.4))continue;
  setz(h,x,z,Math.atan2(J.p.x-x,J.p.z-z));A.folgt=1;return true}
 if(innen||r0)setz(h,J.p.x+S_(J.yaw)*1.2,J.p.z+C_(J.yaw)*1.2,J.yaw+PI);return false}
function setz(h,x,z,yaw){h.p.set(x,C.W.hoehe(x,z),z);h.yaw=h.zy=yaw??h.yaw;h.v=h.vz=0;h.nass=0;h.g_=null;if(A){A.T&&stopp(1);A.nass=0}}

// ---------- Warnen, Wittern, Kaempfen ----------
function warne(dt,h,st){
 const W_=A.warn,J=C.J,L=h.leib,z=L.z;W_.t-=dt;if(W_.t<=0){A.warn=null;return}if(A.T)stopp(1);
 if(st===0){// der Kleine sucht Schutz hinter dem Spieler
  const a=Math.atan2(J.p.x-W_.x,J.p.z-W_.z);if(h.geh(J.p.x+S_(a)*1.1,J.p.z+C_(a)*1.1,5,.4)){dreh(h,W_.x,W_.z)}z.duck=.8;L.ruteZ=-1;L.ohrZ=-.8;if(!W_.l){W_.l=1;winsel(.9)}return}
 if(h.d>7){folge(dt,h,wd(),st);return}
 h.vz=0;dreh(h,W_.x,W_.z);z.knurr=1;L.ruteZ=.35;h.o.blick=h.blickzu({x:W_.x,y:C.W.hoehe(W_.x,W_.z),z:W_.z},1.2);if(!W_.l||W_.t<2.2&&W_.l<2){W_.l=(W_.l||0)+1;st===1?(ton('wolf_knurr',.6,h.p,1.25)):C.S.ton.tier('wolf','knurr',h.p)}}
function zeige(dt,h,st){
 const B=A.wild,J=C.J,L=h.leib,z=L.z,p=h.p;B.t+=dt;const m=B.h?B.h.mitte:B.p;if(!m||B.t>17||h.d>26||J.tempo>4.5&&h.d>9||J.ziel>0||B.h&&!B.h.L.some(w=>!w.tot)){A.wild=null;return}if(A.T)stopp(1);
 const a=Math.atan2(m.x-p.x,m.z-p.z);L.ohrZ=1;L.ruteZ=.4;
 if(B.ph===0){h.vz=0;h.zy=a;h.o.blick={x:S_(a),y:.25,z:C_(a)};if(B.t>1.1){B.ph=1;const b=Math.atan2(m.x-J.p.x,m.z-J.p.z);B.z=null;for(const[r,k]of[[5,0],[5,.4],[5,-.4],[3.5,.8],[3.5,-.8]]){const x=J.p.x+S_(b+k)*r,Z=J.p.z+C_(b+k)*r;if(C.W.hw(x,Z)>-.2&&C.W.normale(x,Z,_n).y>.75&&C.W.drin(x,Z)){B.z=[x,Z];break}}}return}
 if(B.ph===1){if(!B.z||h.geh(B.z[0],B.z[1],J.hock>.5?1.6:3.2,.5)||B.t>7){B.ph=2;B.s=0}z.duck=J.hock>.5?.6:0;return}
 B.s+=dt;h.vz=0;h.zy=a;L.seite=B.a>.5?1:-1;const um=B.s>2.6&&B.s<4;z.zeigen=Math.abs(dw(h.yaw,a))<.5?1:0;if(um)schau(h,J.p,1.4);else h.o.blick={x:S_(a),y:.03,z:C_(a)};
 if(!B.sag&&B.s>.5){B.sag=1;A.mk={h:B.h,p:B.p,t:26};if(B.h)zuruf('wittern',tx('wittert',{name:wd().name,tier:tx('tier')[B.h.art]||C.t('tier.'+B.h.art)[0]}));else zuruf('wittern',tx('wittertKlein',nm()))}
 if(B.s>6.5)A.wild=null}
// Kampf an der Seite des Spielers. Gross beisst er, halbstark nur Tiere, die nah sind
// Kinder, wer aufgibt, wer flieht und die eigenen Leute sind nie ein Ziel
const tabu=F=>geschont(F)||F.nurVon||F.friedlich||F.partei==='clan'||/^(ergibt|flieht|geht)$/.test(F.kopf?.zu||'');
function wehre(dt,h,st){
 const F=A.feind,J=C.J,L=h.leib,z=L.z;if(!F||F.tot||tabu(F)||!F.p||hyp(F.p.x-J.p.x,F.p.z-J.p.z)>34&&h.d>16){A.feind=null;return}if(A.T)stopp(1);
 const mensch=F.art==='jaeger',e=hyp(F.p.x-h.p.x,F.p.z-h.p.z),mut=h.leben>h.max*.28&&(st===2||!mensch);
 z.knurr=1;L.ohrZ=-.6;L.ruteZ=.3;
 if(!mut||WERTE[F.art]?.gross&&!A.auftrag){// Abstand halten und bellen
  const a=Math.atan2(h.p.x-F.p.x,h.p.z-F.p.z)+.5*S_(A.t*.8),R=6;h.geh(F.p.x+S_(a)*R,F.p.z+C_(a)*R,5.5,.8);if(A.laut<0){A.laut=zf(1.4,2.6);C.S.ton.tier('wolf','knurr',h.p)}return}
 angriff(dt,h,F,e,mensch)}
function angriff(dt,h,F,e,mensch){
 const R=WERTE.wolf.reich+(F.T?.A?.gr||1)*.35-.25;A.zurueck=Math.max(0,(A.zurueck||0)-dt);A.bissT=Math.max(0,(A.bissT||0)-dt);
 if(A.zurueck>0){const a=Math.atan2(h.p.x-F.p.x,h.p.z-F.p.z)+A.zs;h.geh(F.p.x+S_(a)*3.6,F.p.z+C_(a)*3.6,6.5,.5);return}
 const vor=Math.min(.6,e/14);h.nah(_m.set(F.p.x+S_(F.yaw||0)*(F.v||0)*vor,0,F.p.z+C_(F.yaw||0)*(F.v||0)*vor),e>7?(h.alt>.8?14.4:11.6):Math.min(14.8,Math.max(4.6,(F.v||0)+1.8)));
 if(e<R&&A.bissT<=0&&Math.abs(dw(h.yaw,Math.atan2(F.p.x-h.p.x,F.p.z-h.p.z)))<.9){A.bissT=zf(1.1,1.7);A.zurueck=mensch?zf(.7,1.2):zf(.25,.6);A.zs=Math.random()<.5?.9:-.9;
  if(mensch){const d=new V(F.p.x-h.p.x,0,F.p.z-h.p.z).normalize();h.leib.z.traegt=1;h.maulT=.4;ton('biss',.6,h.p);F.treffer('Bein',15*h.gr,d,h,{wucht:.55})}
  else{F.dakoT=(F.dakoT||0)+1;if(h.beisst(F,WERTE.wolf.biss*(h.alt>.8?1.25:.9)*(F.w?.raub?1:.7)))F.lahm=Math.min(.55,(F.lahm||0)+(WERTE[F.art]?.gross?.02:.14))}}}

// ---------- Befehle: Fass, Such, bei Fuss, bleib ----------
const essbar=/^(rentier|hirsch|wisent|pferd)$/;
function imVisier(){// Ziel nahe der Blickmitte
 const J=C.J,S=C.S,a=J.auge(new V),r=J.richtung(new V);let b=null,bw=0;const pr=(w,x,y,z,weit,breit,typ,o)=>{const ex=x-a.x,ey=y-a.y,ez=z-a.z,d=Math.hypot(ex,ey,ez);if(d>weit||d<.5)return;const c=(ex*r.x+ey*r.y+ez*r.z)/d,g=Math.acos(kl(c,-1,1)),t=breit+.9/d;if(g>t)return;const q=1-g/t+(1-d/weit)*.3;if(q>bw){bw=q;b={typ,w,...o}}};
 for(const w of S.tiere)if(!w.tot&&!w.weg)pr(w,w.p.x,w.p.y+w.T.A.gr*.6,w.p.z,85,.07,'tier');
 for(const w of S.kaempfer)if(!w.tot&&!tabu(w))pr(w,w.p.x,w.p.y+1,w.p.z,60,.08,'mensch');
 for(const g of S.Kl.G)if(/^(hase|huhn|ente|lemming)$/.test(g.art))for(const t of g.L)if(t.zu!=='bau')pr(t,t.p.x,t.p.y+.1,t.p.z,48,.09,'klein',{g});
 return b}
function kleinNah(R){let b=null,bd=R;for(const g of C.S.Kl.G)if(/^(hase|huhn|ente)$/.test(g.art))for(const t of g.L){if(t.zu==='bau'||t.zu==='flug'||t.zu==='los'||g.art==='ente'&&t.zu!=='tot'&&C.W.hoehe(t.p.x,t.p.z)<-.5)continue;const d=hyp(t.p.x-H.p.x,t.p.z-H.p.z);if(d<bd){bd=d;b={typ:'klein',g,w:t}}}return b}
function darf(){const w=wd();return an&&H&&w.st==='mit'&&!H.liegtNieder&&!H.tot&&!A.geht&&!w.weg}
function tippen(){
 const w=wd(),J=C.J;if(!darf()){if(w.st==='mit'&&w.weg)zuruf('wolf',tx('unterwegs',nm()));return}
 const st=art3(H.alt);if(A.auftrag&&A.auftrag.typ!=='such'){hierher();return}
 if(H.d>70){zuruf('wolf',tx('fern',nm()));return}
 if(w.wo!=='mit'){w.wo='mit';zuruf('folge',tx('hier',nm()));stopp(.3);return}
 A.wild=null;stopp(.2);
 if(st===0){zuruf('welpe',tx('spiel',nm()));if(drinnen(J.p))starte('guck');else starte('stock');return}
 const v=imVisier();
 if(v){zuruf('fass',tx('fass'));C.S.ton.tier?.('wolf','knurr',H.p);A.auftrag={...v,t:0};return}
 const wund=C.S.tiere.filter(q=>!q.tot&&!q.weg&&q.wund&&(q.meineT||q.dakoT)&&hyp(q.p.x-H.p.x,q.p.z-H.p.z)<190).sort((a,b)=>hyp(a.p.x-H.p.x,a.p.z-H.p.z)-hyp(b.p.x-H.p.x,b.p.z-H.p.z))[0];
 if(wund){zuruf('wittern',tx('spur',nm()));A.auftrag={typ:'spur',w:wund,t:0};return}
 const k=kleinNah(38);if(k){zuruf('fass',tx('such'));A.auftrag={...k,t:0};return}
 zuruf('wittern',tx('such'));A.auftrag={typ:'such',t:0}}
// vom Auftrag zurueck an die Seite
function hierher(){A.auftrag=A.feind=A.wild=null;traegAb();stopp(.3);zuruf('folge',tx('hier',nm()))}
function halten(){
 const w=wd();if(!darf())return;if(A.auftrag){hierher();return}if(H.d>70&&w.wo==='mit'){zuruf('wolf',tx('fern',nm()));return}
 A.wild=null;stopp(.3);
 if(w.wo==='mit'){if(imLager(H.p.x,H.p.z,27)){w.wo='lager';zuruf('bleib',tx('bleibLager',nm()))}else{w.wo='dort';w.p=[+H.p.x.toFixed(2),+H.p.z.toFixed(2)];A.sitzT=0;A.heimT=0;zuruf('bleib',tx('bleib',nm()))}}
 else{w.wo='mit';zuruf('folge',tx('fuss',nm()));A.froh=2}C.sichern()}
function ausfuehren(dt,h,w,st){
 const B=A.auftrag,J=C.J,L=h.leib,z=L.z,p=h.p;B.t+=dt;L.ohrZ=.9;const weg=()=>{A.auftrag=null;A.pause=1};
 if(h.d>95||B.t>60){weg();return}h.wasser=0;
 if(B.typ==='such'){h.vz=0;z.nase=B.t<1.3?1:0;if(B.t>1.4){L.ohrZ=1;h.o.blick={x:S_(h.yaw+S_(B.t*2.2)),y:.3,z:C_(h.yaw+S_(B.t*2.2))}}
  if(B.t>2.4){const f=witterung(1.35,1);weg();if(f)A.wild={h:f,t:0,ph:0,a:Math.random()};else{const k=kleinNah(70);if(k)A.wild={p:k.w.p,t:0,ph:0,a:Math.random()};else{zuruf('wittern',tx('nichts',nm()));starte('guck',{da:3})}}}return}
 if(B.typ==='spur'){// fuehrt zum verletzten Tier und wartet, wenn der Spieler zurueckbleibt
  const q=B.w,e=hyp(q.p.x-p.x,q.p.z-p.z);if(q.weg){weg();return}if(q.tot){if(h.geh(q.p.x,q.p.z,5,q.T.A.gr*.7+.6)){h.sitzt=1;schau(h,J.p,1.4);L.wedelZ=1;B.t=Math.max(B.t,54)}return}
  A.mk={p:q.p,t:1.5,w:q};if(h.d>13){h.vz=0;dreh(h,J.p.x,J.p.z);schau(h,J.p,1.4);if(A.laut<0){A.laut=4;belfer(.5)}B.t=Math.min(B.t,30);return}
  if(e<24){h.vz=0;h.zy=Math.atan2(q.p.x-p.x,q.p.z-p.z);z.zeigen=1;return}z.nase=S_(B.t*.9)>.2?.8:0;h.geh(q.p.x,q.p.z,Math.max(2.4,Math.min(6,J.tempo+1.4)),2);B.t=Math.min(B.t,30);return}
 if(B.typ==='mensch'){const F=B.w;if(!F||F.tot||tabu(F)){weg();return}A.feind=F;angriff(dt,h,F,hyp(F.p.x-p.x,F.p.z-p.z),true);z.knurr=1;return}
 if(B.typ==='tier'){
  const F=B.w,e=hyp(F.p.x-p.x,F.p.z-p.z);if(!F||F.weg){weg();return}if(F.tot){if(h.geh(F.p.x,F.p.z,5,F.T.A.gr*.6+.8)){h.sitzt=1;schau(h,J.p,1.4);L.wedelZ=1;if(B.t<56)B.t=56}return}
  if(B.t>34||hyp(F.p.x-J.p.x,F.p.z-J.p.z)>85){weg();return}
  z.knurr=e<12?1:0;L.ohrZ=-.3;
  if(WERTE[F.art].gross){// stellen: umkreist, lenkt den Blick auf sich, zwickt selten
   B.w0??=Math.atan2(p.x-F.p.x,p.z-F.p.z);B.w0+=dt*.75;const R=F.T.A.gr*1.3+2.6;h.geh(F.p.x+S_(B.w0)*R,F.p.z+C_(B.w0)*R,5.6,.5);if(e<R+4){F.alarm=Math.max(F.alarm,1);if(A.laut<0){A.laut=zf(1.6,2.8);C.S.ton.tier('wolf','knurr',p)}F.lahm=Math.max(F.lahm||0,.3)}return}
  if(e<30&&F.alarm<1.2){F.alarm=1.25;F.herde.fa=undefined;if(!/flucht|angriff/.test(F.zu)){F.fl=0;F.setz('flucht')}}angriff(dt,h,F,e,false);return}
 // Kleinwild
 jagKlein(dt,h,B,weg)}
function jagKlein(dt,h,B,weg){
 const T=B.w,L=h.leib,z=L.z,p=h.p,J=C.J;
 if(A.traeg){z.traegt=1;L.ruteZ=.5;if(h.geh(J.p.x-S_(J.yaw)*.9,J.p.z-C_(J.yaw)*.9,Math.max(3.4,J.tempo+1.5),.9)||h.d<1.7){traegAb(1);A.froh=5;zuruf('fass',tx('gebracht',nm()),'gut');weg();starte('guck',{da:4})}return}
 const e=hyp(T.p.x-p.x,T.p.z-p.z),fern=hyp(T.p.x-J.p.x,T.p.z-J.p.z);
 if(!B.g.L.includes(T)||T.zu==='bau'){B.aus=1}
 if(B.aus||B.t>17||fern>62||/^(flug|los)$/.test(T.zu)&&e>1.6){// entwischt: schaut ihm nach
  B.n=(B.n||0)+dt;h.vz=0;schau(h,T.p,.2);z.neig=1;if(B.n>1.6){zuruf('wittern',tx('entwischt',nm()));weg()}return}
 if(T.zu==='tot'){if(h.geh(T.p.x,T.p.z,4.5,.35*h.gr+.15)){B.h=(B.h||0)+dt;h.vz=0;z.nase=1;if(B.h>.45)hebe(B.g,T)}return}
 // anschleichen, dann der Spurt
 const vorsicht=e>5.2&&T.zu!=='flucht'&&e<16;z.duck=vorsicht?.9:0;L.ruteZ=vorsicht?-.1:.2;
 const vm=vorsicht?2.1:art3(h.alt)===1?11:13.2,k=Math.min(.45,e/16),vh=T.vh||0;h.nah(_m.set(T.p.x+S_(T.yaw)*vh*k,0,T.p.z+C_(T.yaw)*vh*k),vm);
 if(e<1.5&&h.v>3)z.sprung=.8;
 if(e<.62+.35*h.gr+(h.v>6?.35:0)){if(Math.random()<(h.alt>.8?.9:.62)){const v=_n.set(S_(h.yaw)*2,0,C_(h.yaw)*2);C.S.Kl.erlege({g:B.g,t:T},v);ton('biss',.45,p,1.2);B.h=0}else{T.zu='flucht';T.t=6;T.haken=0;B.v=(B.v||0)+1;if(B.v>2)B.aus=1;h.v*=.35}}}
function hebe(g,t){const i=g.L.indexOf(t);if(i>=0)g.L.splice(i,1);A.traeg={art:g.art,b:t,w:g.weiss||0}}
function traegAb(vorn){
 const T=A?.traeg;if(!T)return;A.traeg=null;const J=C.J,b=T.b;{const x=vorn?H.p.x+(J.p.x-H.p.x)*.45:H.p.x+S_(H.yaw)*.4,z=vorn?H.p.z+(J.p.z-H.p.z)*.45:H.p.z+C_(H.yaw)*.4;b.p.set(x,C.W.hoehe(x,z)+.05,z)}
 b.v.set(0,0,0);b.zu='tot';b.tt=1;b.lag=1;b.wr=1;C.S.Kl.G.push({art:T.art,mitte:b.p.clone(),ziel:b.p.clone(),L:[b],zu:'da',t:9,weiss:T.w})}
// der Welpe holt lieber einen Stock
function holStock(dt,h,T){
 const L=h.leib,z=L.z,J=C.J;if(!T.ph){const q=Stk?.position;T.alt=q&&hyp(q.x-J.p.x,q.z-J.p.z)<13;T.z=T.alt?[q.x,q.z]:punktBei(h.p.x,h.p.z,5,10);if(!T.z){T.aus=1;return}T.ph=1}
 if(T.ph===1){L.ruteZ=.5;if(h.geh(T.z[0],T.z[1],5,.4)||T.t>7){T.ph=2;T.p=0}return}
 if(T.ph===2){T.p+=dt;h.vz=0;z.nase=1;if(T.p>1&&!A.mund){if(T.alt&&Stk){A.mund=Stk;Stk=null}else{if(Stk){wegN(Stk);Stk=null}A.mund=netz('stock')}A.mund.scale.setScalar(.55+.45*h.gr);T.ph=3}return}
 if(T.ph===3){z.traegt=1;L.ruteZ=.6;L.ohrZ=.4;if(h.geh(J.p.x,J.p.z,Math.max(3.4,J.tempo+1),1.25)){T.ph=4;T.p=0;T.f=[h.p.x+S_(h.yaw)*.42*h.gr,h.p.z+C_(h.yaw)*.42*h.gr]}return}
 T.p+=dt;h.vz=0;dreh(h,J.p.x,J.p.z);if(T.p<.35){z.nase=.8;return}if(!T.b){T.b=1;legN(A.mund,...T.f,h.yaw+1.3,A.mund.scale.x);T.lag=1;belfer(.55)}z.bow=T.p<2.2?1:0;h.sitzt=T.p>2.5?1:0;z.neig=T.p>2.7?1:0;L.wedelZ=1.2;schau(h,J.p,1.4);if(T.p>5)T.aus=1}
// die beste Herde in Witterung: Entfernung, Wind, noch nicht gezeigt
function witterung(k=1,alle=0){
 const st=art3(H.alt),R=[0,115,175][st]*k,w=U.uWind.value;let b=null,bw=0;
 for(const g of C.S.herden){if(!essbar.test(g.art)||!g.L.some(q=>!q.tot&&!q.weg))continue;const ex=H.p.x-g.mitte.x,ez=H.p.z-g.mitte.z,d=hyp(ex,ez)||1;if(d<24)continue;const wind=(ex*w.x+ez*w.y)/d,r=R*(1+.5*kl(wind*1.6,-1,1));if(d>r)continue;if(!alle&&(A.kalt[g.id]||0)>zeit())continue;const q=1-d/r;if(q>=bw){bw=q;b=g}}
 if(b)A.kalt[b.id]=zeit()+2.6;return b}

// ---------- Hunger, eigene Jagd ----------
function gehtJagen(dt,h){const L=h.leib;L.ruteZ=.2;if(!A.wegZ){const a=Math.atan2(h.p.x-C.J.p.x,h.p.z-C.J.p.z);A.wegZ=[h.p.x+S_(a)*90,h.p.z+C_(a)*90]}h.geh(A.wegZ[0],A.wegZ[1],4.6,4);A.wegT=(A.wegT||0)+dt;if(h.d>55||A.wegT>10&&!sichtbar(h.p)||A.wegT>26)raeum()}
function losJagen(w){w.weg=+zf(4.5,8).toFixed(2);A&&(A.auftrag=null);if(H&&H.d<60&&!C.St?.sprung){A.geht=1;stopp(0);C.meldung(tx('jagtSelbst',nm()))}else{raeum();C.meldung(tx('jagtSelbst',nm()))}C.sichern()}
function kommtHeim(w){
 w.weg=0;w.satt=heute();const J=C.J,l=lager(),beim=w.wo==='mit'&&!drinnen(J.p);const x=beim?J.p.x:l[0]+2,z=beim?J.p.z:l[1]-20;stelle(x,z,0);
 if(beim){if(!hole(H,34))setz(H,...lagerRand(),0);A.auftrag=null;A.gruss=1;if(H.alt>.3&&Math.random()<.5)A.traeg={art:'hase',w:0,b:{p:new V,v:new V,yaw:0,s:1,o:new V,ph:0,t:0,A:0,ex:0,rol:0,pit:0,i:0,z:.5,zu:'tot'}},A.auftrag={typ:'klein',g:{L:[]},t:0};C.meldung(tx('zurueckDa',nm()),'gut')}C.sichern()}
const lagerRand=()=>{const l=lager();return[l[0]+3,l[1]-19]};

// ---------- Verletzt, gerettet, tot ----------
function faellt(h){
 const w=wd();A.auftrag=A.feind=A.warn=A.wild=null;stopp(0);traegAb();w.nieder=FRIST;w.leben=.05;h.gift=h.brennt=0;C.S.ton.tier('wolf','schmerz',h.p);C.meldung(tx('nieder',nm()),'boese');C.sichern()}
function rette(){const w=wd();if(w.nieder==null||!C.D.zahle({salbe:1}))return;w.nieder=null;H.liegtNieder=0;H.leben=H.max*.45;w.leben=.45;H.lahm=.2;wuchs(true);A.froh=6;A.pause=2;ton('fund',.6);winsel(.6);C.meldung(tx('gerettet',nm()),'gut');C.Lb.pruefe?.();C.sichern()}
function stirbt(){
 const w=wd();w.nieder=null;w.st='tot';w.tot={name:w.name,tag:heute(),x:+H.p.x.toFixed(1),z:+H.p.z.toFixed(1),alter:+alterW(w).toFixed(2)};w.ab=zeit()+PAUSE;H.ende=1;H.liegtNieder=0;H.kind=0;H.tu=null;H.stirb('Blut');ton('wolf_tod',.7,H.p);C.karte(tx('tod.titel',{name:w.name}),tx('tod.text'));C.sichern()}
// eigenes Grab am Rand des Lagers; hat der Teil graeber ein Grabfeld, nimmt er ihn auf
function begrabe(still){
 const w=wd();if(w.st!=='tot')return;const o=w.tot||{name:w.name,tag:heute()};w.st='fort';w.tot=null;w.name='';
 let ok=false;try{ok=V5.teile.find(t=>t.name==='graeber')?.bestatte?.({id:'wolf'+w.nr,name:o.name,art:'wolf',tag:o.tag,alter:o.alter})}catch(e){console.error('V5 wolf bestatte',e)}
 if(!ok){const q=grabort(w.graeber.length);if(q){w.graeber.push({name:o.name,tag:o.tag,x:q[0],z:q[1],yaw:q[2]});gebaut=null;graeberBauen()}}
 raeum();if(!still)C.karte(tx('grab.titel',{name:o.name}),tx('grab.text'));else C.meldung(tx('grab.meldung',{name:o.name}));C.sichern()}
function grabort(n){const W=C.W,l=lager(),R=zufall(311+n*17);for(let i=0;i<200;i++){const a=2.3+(R()-.5)*(1.2+i*.02),q=27+R()*9,x=l[0]+S_(a)*q,z=l[1]+C_(a)*q;if(W.hoehe(x,z)<1||W.normale(x,z,_n).y<.95||(W.sperren||[]).some(s=>hyp(s[0]-x,s[1]-z)<s[2]+1.6))continue;let ok=1;W.stamm(x,z,2,(X,Z,r)=>{if(hyp(X-x,Z-z)<r+1.2)ok=0});W.felsNah(x,z,5,f=>{if(hyp(f.x-x,f.z-z)<f.r+1.1)ok=0});if(ok)return[+x.toFixed(2),+z.toFixed(2),+Math.atan2(l[0]-x,l[1]-z).toFixed(2)]}return null}
function graeberBauen(){const w=wd(),k=w.graeber.map(g=>g.x).join();if(gebaut===k)return;gebaut=k;w.graeber.forEach((g,i)=>{const n=C.S.Orte?.graeber.naechstes(g.x,g.z);if(!n||n.d>.3)C.S.Orte?.stelleGrab(g.x,g.z,50+i,{stamm:'clan',yaw:g.yaw||0,gr:.62})})}

// ---------- Fund: hoeren und suchen ----------
function neuerWelpe(w){const n=w.nr+(w.ort?1:0);Object.assign(w,{st:'ruf',nr:n,ort:bauort(n),gehoert:0,nacht:-1,v:0,am:-9,schreck:0,fl:null,name:'',nieder:null,weg:0,leben:1,wo:'mit',p:null});C.sichern()}
function horche(w){
 const J=C.J,u=C.S.Uhr.stunde,[x,z]=w.ort,dx=x-J.p.x,dz=z-J.p.z,d=hyp(dx,dz)||1;if(drinnen(J.p)||J.schw||C.Lb.rede||C.St?.alarmRest?.()!=null||C.zustand()!=='jagd'||(horchT+=.5)<6)return;
 const von=k=>_m.set(J.p.x+dx/d*k,J.p.y+2,J.p.z+dz/d*k).clone();
 if((u>=20.8||u<4.6)&&w.nacht<0){w.nacht=heute();horchT=-20;ton('welpe_heul',1,von(Math.min(d,15)));C.meldung(tx('heul'));C.sichern();return}
 if(u>=5&&u<12){w.gehoert=1;w.st='bau';ton('welpe_winsel0',1,von(Math.min(d,9)));setTimeout(()=>C&&ton('welpe_winsel1',1,von(Math.min(d,9))),1700);C.meldung(tx(w.nacht<0?'winselErst':'winsel',{richtung:himmel(dx,dz)}),'gut');C.tipp('wolf_fund',tx('tippFund',{richtung:himmel(dx,dz)}));C.sichern();ruehrBau(w)}}
function ruehrBau(w){// Bau und Welpe stehen, solange der Spieler in der Gegend ist
 const J=C.J,d=hyp(w.ort[0]-J.p.x,w.ort[1]-J.p.z);if(w.st!=='bau'&&w.st!=='mit'){if(Bau&&d>60)raeumeBau();return}
 if(d<230&&Bau?.o!==w.ort.join()&&(w.st==='bau'||d<230))baue(w.ort);if(Bau)Bau.G.visible=d<240;
 if(w.st!=='bau'||C.S.mitglied)return;if(d<130&&!H){const[x,z]=ortB(0,-.7);N={zu:'drin',t:0,angst:0,warte:satt(w)?14:3,n:0,a:.5};stelle(x,z,w.ort[2]);H.kind=1;H.T.g.visible=false;H.tu=tu}else if(d>160&&H){raeum();N=null}}

// ---------- Aufpassen: alle halbe Sekunde ----------
function wache(w){
 const J=C.J,S=C.S,p=H.p,st=art3(H.alt);if(H.liegtNieder||A.geht||drinnen(p))return;
 // Wer greift an? Tiere, die es auf den Spieler oder ihn abgesehen haben, und fremde Kaempfer in der Naehe
 let F=null,fd=26;for(const q of S.tiere){if(q.tot||q.weg||!q.w?.raub&&!/angriff|schlag/.test(q.zu))continue;if(!(q.feind===H||/angriff|sprung|kreisen|schleichen|schlag/.test(q.zu)))continue;const d=Math.min(hyp(q.p.x-J.p.x,q.p.z-J.p.z),hyp(q.p.x-p.x,q.p.z-p.z));if(d<fd){fd=d;F=q}}
 if(!F&&st===2)for(const q of S.kaempfer){if(q.tot||tabu(q))continue;const d=hyp(q.p.x-J.p.x,q.p.z-J.p.z);if(d<Math.min(fd,20)&&hyp(q.p.x-p.x,q.p.z-p.z)<30){fd=d;F=q}}
 if(F&&!S.friedlich){if(st)A.feind=F;else A.warn??={x:F.p.x,z:F.p.z,t:4}}else if(A.feind&&!A.auftrag)A.feind=null;
 if(A.warn||A.feind||A.auftrag||w.wo!=='mit'&&!imLager(J.p.x,J.p.z,30))return;
 const melde=(id,x,z,k,o={},wart=1.6)=>{if((A.kalt[id]||0)>zeit())return false;A.kalt[id]=zeit()+wart;A.warn={x,z,t:st?4.5:6};A.mw={x,z,t:18,...o};zuruf('wolf',tx(st?k:'angstVor',{...nm(),richtung:himmel(x-J.p.x,z-J.p.z)}),'boese');return true};
 // Raubtiere, fremde Zuege, und das Horn kuendigt er eine halbe Minute vorher an
 const R=[45,75,100][st];for(const q of S.tiere)if(!q.tot&&!q.weg&&q.w?.raub&&q.zu!=='schlafen'){const d=hyp(q.p.x-p.x,q.p.z-p.z);if(d<R&&hyp(q.p.x-J.p.x,q.p.z-J.p.z)<R+15&&melde('t'+q.herde?.id,q.p.x,q.p.z,'knurrt',{w:q}))return}
 for(const{zug,o}of C.St?.zuegeNahe?.(p.x,p.z,[90,160,230][st])||[])if(zug.von!=='clan'&&zug.zu!=='heim'&&melde('z'+zug.id,o.x,o.z,'knurrtZug',{},5))return;
 for(const z of C.v5().zuege||[])if(z.ziel==='clan'&&!z.horn&&z.zu==='hin'){const rest=(z.ab+z.strecke/TAL.tempo-zeit())*STUNDE-TAL.horn;if(rest<32){const o=C.St.zugOrt?.(z);if(o&&melde('h'+z.id,o.x,o.z,'knurrtHorn',{},9))return}}
 // Wild wittern: nur draussen, nicht mitten in einer Pirsch
 if(st&&w.wo==='mit'&&!A.wild&&!imLager(p.x,p.z,30)&&(A.wit-=.5)<0&&H.d<9&&J.ziel===0&&J.tempo<4){A.wit=5;const f=witterung();if(f){A.wild={h:f,t:0,ph:0,a:Math.random()};A.wit=24}}}
function fuettere(){const w=wd(),a=fleisch();if(!a||!H)return;C.D.gib(a,-1);C.Lb.G?.ziel?.();w.satt=heute();const J=C.J,x=J.p.x-S_(J.yaw)*.95,z=J.p.z-C_(J.yaw)*.95;stopp(0);wegN(A.flN);A.flN=netz('fleisch');legN(A.flN,x,z,Math.random()*6);starte('friss',{f:[x,z]});H.leben=Math.min(H.max,H.leben+H.max*.3);C.meldung(tx('satt',nm()),'gut');C.sichern()}

// ---------- Name ----------
const sauber=x=>[...String(x).replace(/[<>&"'`\\\/{}\[\]*$]/g,'').replace(/\s+/g,' ').trimStart()].slice(0,12).join('');
function nenne(x){const w=wd(),n=sauber(x).trim();if(w.st!=='mit')return;w.name=n||vorschlag();C.sichern()}

export const wolf={name:'wolf',gestalt,suchRang:25,
 // fuer andere Teile und Pruefungen
 stand:()=>C&&wd(),koerper:()=>H,akt:()=>A,bau:()=>N,starte5:(n,o)=>starte(n,o),tippen5:()=>tippen(),halten5:()=>halten(),leer5:()=>leereHand(),bauort,stufe:()=>H?art3(H.alt):0,
 bereit(ctx){C=ctx},
 // beim gemeinsamen Spiel fuehrt ihn der Gastgeber; Gaeste sehen sein Abbild (mittiere.js), den Bau und die Graeber
 auf(){an=true;gebaut=null;const w=wd();if(!w)return;if(C.S.mitglied){graeberBauen();return}w.nacht??=-1;if(w.st==='mit')w.name||=vorschlag();
  if(w.st==='mit'&&!w.weg){const l=lager(),p=w.wo==='mit'?null:w.p;const x=p?p[0]:l[0]+3,z=p?p[1]:l[1]-6;stelle(x,z,0);const im=imLager(C.J.p.x,C.J.p.z,30);if(!p&&!im)hole(H,3);else if(!p){const q=punktBei(l[0],l[1],5,13);if(q)setz(H,q[0],q[1],Math.random()*6)}if(w.nieder!=null){H.liegtNieder=1;H.kind=1;H.leben=1;if(w.p)setz(H,w.p[0],w.p[1])}}
  else if(w.st==='tot')begrabe(true);graeberBauen()},
 ab(){an=false;leer_=null;hand(0)},
 leere(){if(H){for(const k of['mund','flN'])wegN(A?.[k]);H=null;A=null}N&&(N=null);wegN(flB);flB=null;wegN(Stk);Stk=null;hand(0);if(C)raeumeBau();gebaut=null},
 schritt(dt,echt){
  if(vT!==null&&(vT+=echt)>.4&&!vG){vG=1;halten()}
  const w=wd();if(!w||!H||w.st!=='mit')return;
  if(H.liegtNieder){w.nieder-=dt;if(w.nieder<=0)stirbt()}else if(!H.tot){if(H.leben<H.max&&!A.feind)H.leben=Math.min(H.max,H.leben+dt*H.max*.006);w.leben=+(H.leben/H.max).toFixed(3)}},
 bild(dt){
  if(!C)return;waffenWeg();hinsehen(dt);if(H)pflege(H.T);const w=an&&wd();if(an&&beug<=.01&&!Hd?.an)beug=0;
  // Fleisch am Bau, im Maul, in der Hand
  if(an&&w?.st==='bau'&&(w.fl||N?.mund)){flB??=netz('fleisch');/* ein Stueck, das ein Welpe tragen kann, am Boden und im Maul gleich gross */if(w.fl)legN(flB,...w.fl,w.fl[0]*7,.68);if(N?.mund&&H){if(N.zu==='nagt'){const p=H.T.punkt('kopf',_m,1.05);flB.position.set(p.x,H.p.y+.035,p.z)}else insMaul(flB,H);flB.scale.setScalar(.68)}flB.visible=true}else if(flB){wegN(flB);flB=null}
  if(!an||!H){if(Hd?.an&&!H)hand(0);return}
  if(N&&(N.halt||N.zu==='nimmt'&&N.t<1.7))hand('halt',N.hk=Math.min(1,(N.hk||0)+dt*2.4),dt);else if(!A.streich){if(N)N.hk=0;if(Hd?.an)hand(0)}
  handBild(dt);
  const T=A.T;if(A.mund&&!T?.lag)insMaul(A.mund,H,1);
  if(A.traeg&&!C.jagd()?.pause){const b=A.traeg.b,Kl=C.S.Kl,n=A.traeg.art==='hase'?'hase_l':A.traeg.art+(A.traeg.art==='lemming'?'':'_s');if(Kl.m[n]){H.T.punkt('kopf',_m,.9);_m.y-=.05;const a=Math.atan2(S_(H.yaw),C_(H.yaw));b.p.copy(_m);Kl.zeig(n,_m,b.s||1,a+PI/2,.15,1.5,1.2,.4,.3,A.traeg.w);for(const l of Kl.m[n].l)if(l.n){l.X.visible=true;l.g.instanceCount=l.n;for(const k of['iP','iQ','iA']){const x=l.g.attributes[k];x.clearUpdateRanges();x.addUpdateRange(0,l.n*4);x.needsUpdate=true}}}}},
 selten(){
  const w=wd();stockWeg();if(!w||!C.St)return;if(C.S.mitglied){if(H)raeum();if(w.ort)ruehrBau(w);return}
  if(A?.mk&&(A.mk.t-=.5)<=0)A.mk=null;if(A?.mw&&(A.mw.t-=.5)<=0)A.mw=null;
  if(w.st==='fort'&&zeit()>=w.ab&&C.St.seit()>=2&&!C.St.sprung){neuerWelpe(w)}
  if(w.st==='ruf')horche(w);if(w.ort)ruehrBau(w);
  if(w.st==='tot'&&H&&H.d>70&&C.zustand()==='jagd')begrabe();
  if(w.st!=='mit')return;
  if(w.weg>0)return;if(!H){stelle(...lagerRand(),0);if(w.wo==='mit')hole(H,26)}
  if(H.tot)return;wuchs();wache(w);
  if(!A.geht)w.p=w.wo==='dort'&&w.p?w.p:[+H.p.x.toFixed(2),+H.p.z.toFixed(2)];if(w.nieder!=null)w.p=[+H.p.x.toFixed(2),+H.p.z.toFixed(2)];
  // allein gelassen: nach einer Weile laeuft er heim
  const J=C.J,d=hyp(J.p.x-H.p.x,J.p.z-H.p.z),u=C.S.Uhr.stunde;
  if(w.wo==='dort'&&!H.liegtNieder){A.heimT=d>150||drinnen(J.p)&&d>40?(A.heimT||0)+.5:d>45&&(u>21||u<5)?(A.heimT||0)+.5:0;if(A.heimT>20){A.heimT=0;w.wo='lager';C.meldung(tx('heim',nm()))}}
  if(w.wo==='lager'&&!imLager(H.p.x,H.p.z,27)&&d>90&&!sichtbar(H.p)){const l=lager();if(hyp(J.p.x-l[0],J.p.z-l[1])>50){const q=punktBei(l[0],l[1],6,14);setz(H,...(q||lagerRand()))}}
  // Halbwuechsige und Woelfe melden sich an, wenn sie gross geworden sind
  const st=art3(H.alt);if((w.st5??0)<st&&H.d<25&&C.zustand()==='jagd'&&C.St.alarmRest()==null&&!C.Lb.rede){w.st5=st;C.karte(tx('gross')[st-1].replace('{name}',w.name),tx('kann')[st-1]);ton('fund',.7);if(st===1)C.tipp('wolf_v',tx('tippV',nm()));C.sichern()}},
 zeit(h,sprung){
  const w=wd();if(!w||C.S.mitglied)return;if(w.st==='mit'&&w.weg>0){w.weg=Math.max(0,w.weg-h);if(w.weg===0){if(sprung){w.satt=heute();w.weg=0}else if(!drinnen(C.J.p)&&!C.J.schw)kommtHeim(w);else w.weg=.1}return}
  if(sprung){if(w.nieder!=null&&(w.nieder-=h*STUNDE)<=0&&H)stirbt();if(w.st==='tot')begrabe(true);if(H&&w.st==='mit'&&w.wo!=='dort'){const l=lager(),q=feuerplatz(H)||punktBei(l[0],l[1],5,12);if(q&&imLager(C.J.p.x,C.J.p.z,40)){setz(H,q[0],q[1],Math.random()*6);A.T=null;A.pause=.5}}if(H)wuchs(true)}
  // wer nicht gefuettert wurde, jagt am Morgen selbst
  const u=C.S.Uhr.stunde;if(w.st==='mit'&&!w.weg&&w.nieder==null&&w.satt<heute()-1&&u>5&&u<10&&!A?.auftrag&&!A?.streich&&C.St?.alarmRest?.()==null&&w.da<zeit()-20)losJagen(w)},
 tag(n){
  const w=wd();if(!w||C.S.mitglied)return;w.schreck=0;
  if(w.st==='bau'&&w.v>0&&n-w.am>2){w.v--;w.am=n-1;C.meldung(tx('gewartet'),'boese')}},
 suche(p){
  const w=wd();if(!w||!H&&!w.graeber.length)return null;const J=C.J;if(!drinnen(J.p))for(const g of w.graeber)if(vorMir(g.x,g.z,2.4,.8))return{art:'wolfgrab',text:tx('hierLiegt',{name:g.name}),rang:85};
  if(!H)return null;if(w.st==='bau')return sucheBau(w,p);
  const q=H.p;
  if(w.st==='tot')return vorMir(q.x,q.z,2.4,1.1)?{art:'wolfgrab',text:tx('tu.begrabe',{name:w.name}),halten:2.2,tu:()=>begrabe(),rang:12}:null;
  if(w.st!=='mit'||A.geht||A.streich)return null;
  if(H.liegtNieder)return vorMir(q.x,q.z,2.5,1.1)?C.D.hab('salbe')>0?{art:'wolfsalbe',text:tx('tu.salbe',nm()),halten:2,tu:rette,rang:9}:{art:'wolfsalbe',text:tx('tu.keineSalbe'),rang:9}:null;
  if(A.auftrag||A.feind||A.warn||A.wild||!vorMir(q.x,q.z,1.55+.35*H.gr,.62-.12*H.d))return null;
  if(A.T?.n==='friss')return null;
  if(w.satt<heute()&&fleisch())return{art:'wolffutter',text:tx('tu.fuetter',nm()),tu:fuettere};
  return{art:'wolfstreich',text:tx('tu.streichelN',nm()),tu:streich}},
 marken(){
  const w=wd(),L=[];if(!w)return L;if(w.st==='bau')L.push({x:w.ort[0],z:w.ort[1],zeichen:'welpe',text:hyp(w.ort[0]-C.J.p.x,w.ort[1]-C.J.p.z)>20?'':'',farbe:'#ffe2ae'});
  if(!H||w.st!=='mit')return L;if(H.liegtNieder)L.push({x:H.p.x,z:H.p.z,zeichen:'nieder',farbe:'#ff6a4a'});else if(!A.geht&&(w.wo==='dort'||H.d>28&&w.wo==='mit'))L.push({x:H.p.x,z:H.p.z,zeichen:'wolf',farbe:'#e9d6b0'});
  if(A.mk){const m=A.mk.h?A.mk.h.mitte:A.mk.p;if(m)L.push({x:m.x,z:m.z,zeichen:'wittern',farbe:'#cfe6a0'})}if(A.mw)L.push({x:A.mw.w?A.mw.w.p.x:A.mw.x,z:A.mw.w?A.mw.w.p.z:A.mw.z,zeichen:'wolf',farbe:'#ff8a5c'});return L},
 ziele(){
  const w=wd();if(!w)return[];
  if(w.st==='bau'){if(w.v>=3||C.S.mitglied)return[];const J=C.J,nah=hyp(w.ort[0]-J.p.x,w.ort[1]-J.p.z)<45||w.v>0||w.gesehen;if(nah&&!w.gesehen)w.gesehen=1;return[satt(w)?tx('ziel.morgen'):nah?tx('ziel.fleisch')[Math.min(2,w.v)]:tx('ziel.suche',{richtung:himmel(w.ort[0]-J.p.x,w.ort[1]-J.p.z)})]}
  if(w.st==='mit'&&w.nieder!=null)return[{text:tx('ziel.nieder',nm()),art:'boese'}];return[]},
 blatt:{wolfname(el){
  const w=wd(),L=tx('namen'),klein=!H||art3(H.alt)===0,kurz=x=>x.replace(/</g,'&lt;');if(w.st==='mit')w.name||=vorschlag();el.innerHTML=`<div class="wo-name"><div class="wo-bild">${Z.welpe||''}</div><p>${C.satz(tx('blatt.text'))}</p><div class="wo-liste">${L.map(n=>`<button type="button" data-wolfname="${n}" class="${n===w.name?'an':''}">${n}</button>`).join('')}</div><label><span>${tx('blatt.eigen')}</span><input type="text" maxlength="12" autocomplete="off" spellcheck="false" value="${kurz(w.name)}"></label><h3>${tx('blatt.koennen')}</h3><ul>${tx('blatt.punkte').slice(0,klein?4:2).map(x=>`<li>${C.satz(x)}</li>`).join('')}</ul><button type="button" class="gross" data-tu="menue">${tx('blatt.fertig')}</button></div>`;
  const i=el.querySelector('input');i.addEventListener('input',()=>{const x=sauber(i.value);if(x!==i.value)i.value=x;nenne(x);for(const b of el.querySelectorAll('[data-wolfname]'))b.classList.toggle('an',b.dataset.wolfname===w.name)});
  for(const e of['keydown','keyup','keypress'])i.addEventListener(e,k=>{if(k.key==='Enter'){if(e==='keydown'){k.preventDefault();i.blur();el.querySelector('.gross').click()}return}if(k.key!=='Escape')k.stopPropagation()});
  // Eingabe, Leertaste und der Knopf am Gamepad nehmen den vorgeschlagenen Namen, nicht 'Zurueck'
  requestAnimationFrame(()=>(el.querySelector('.wo-liste .an')||el.querySelector('.wo-liste button'))?.focus({preventScroll:true}));return klein?tx('blatt.titel'):nm().name}},
 // auf dem Blatt der Sippe steht auch er und laesst sich umbenennen
 sippeBlatt(el){const w=an&&wd();if(w&&w.st==='mit')el.querySelector('.lage')?.insertAdjacentHTML('beforeend',`<h3>${nm().name}</h3><button class="knopf" data-wolfneu="1">${C.t('v5.blaetter.name.neu')}</button>`)},
 klick(b){if(b.dataset.wolfneu){C.zeige('wolfname');return true}const n=b.dataset.wolfname;if(n===undefined)return false;nenne(n);const el=b.closest('.wo-name');if(el){el.querySelector('input').value=wd().name;for(const x of el.querySelectorAll('[data-wolfname]'))x.classList.toggle('an',x===b)}return true},
 tasten:{KeyV(a){if(a){vT=0;vG=0}else{if(vT!==null&&!vG)tippen();vT=null}}},
 knoepfe(){const w=wd();return w?.st==='mit'&&H&&!H.liegtNieder&&!w.weg?[{code:'KeyV',zeichen:w.wo==='mit'?(art3(H.alt)?'fass':'welpe'):'folge',text:w.name}]:[]},
 gefahr(){return[0]},
 hoert:{jagd(id){const w=wd();if(w&&id==='wolf'&&w.st==='fort'&&zeit()>=w.ab)neuerWelpe(w)}}};
let vT=null,vG=0,flB=null,horchT=0;
