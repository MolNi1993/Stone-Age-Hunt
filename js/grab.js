// Huegelgraeber: laenglicher Steinhaufen auf Erde, am Kopfende ein Pfahl mit dem Zeichen des Stamms.
// Erdhuegel und Pfahl teilen sich je Stamm eine Form, die Steine aller Graeber liegen in wenigen Sammelnetzen
import {T} from './kern.js';import {Form,C,v3,teil,zufall} from './form.js';import {LE,RI,RI2} from './lager.js';import {artVon} from './stammtafel.js';
const SICHT=130;
const ZEICHEN={
 // Tor aus zwei Zahnbogen, wie im eigenen Lager
 clan(f){for(const s of[-1,1])f.rohr([v3(s*.03,1.02,.07),v3(s*.17,1.10,.08),v3(s*.19,1.28,.07),v3(s*.10,1.43,.06),v3(s*.01,1.48,.06)],[.026,.028,.022,.013,.004],[.74,.64,.46],2,{seg:9,sub:5});f.wickel(v3(0,.97,0),v3(0,1.09,0),.062,8,.006,C.leder)},
 raben(f){f.rohr([v3(-.26,1.16,.05),v3(.26,1.18,.05)],[.020,.017],[.7,.64,.6],RI,{seg:7,sub:4});for(let i=0;i<7;i++){const x=-.22+i*.073,d=v3((i-3)*.05,-1,.05).normalize();for(const e of[1,-1])f.feder(v3(x,1.16,.07),d,v3(e,0,0),.36+.05*Math.sin(i*5),.034,i===3?[.55,.53,.5]:[.045,.045,.062])}f.wickel(v3(0,1.11,0),v3(0,1.22,0),.062,8,.006,C.leder)},
 baeren(f){for(let k=0;k<3;k++)f.wickel(v3(0,.74+k*.17,0),v3(0,.80+k*.17,0),.063,5,.008,[.42,.10,.035]);for(let i=0;i<5;i++){const x=(i-2)*.052;f.rohr([v3(x,1.27,.05),v3(x*1.15,1.23,.13),v3(x*1.2,1.13,.17),v3(x*1.2,1.04,.15)],[.017,.016,.011,.002],[.16,.13,.10],2,{seg:7,sub:4})}f.rohr([v3(-.15,1.28,.045),v3(.15,1.28,.045)],[.030,.030],[.30,.17,.10],LE,{seg:8,sub:4})},
 otter(f){const p=(t,h)=>v3((t-.45)*.62,1.24+h,.075);f.rohr([p(0,0),p(.16,.0),p(.42,.005),p(.70,0),p(.86,0)],[.008,.050,.072,.034,.014],[.80,.76,.68],2,{seg:11,sub:5,flach:.45});for(const s of[-1,1])f.rohr([p(.86,0),p(1.02,s*.085)],[.014,.004],[.80,.76,.68],2,{seg:6,sub:3,flach:.4});for(const y of[.80,1.02])f.wickel(v3(0,y,0),v3(0,y+.06,0),.062,5,.007,[.62,.66,.64])}};
const formen={};
function form(stamm){return formen[stamm]??=(()=>{const f=new Form,R=zufall(41);
 // Erde: flacher Huegel, der Rand taucht ein
 f.platte((u,v)=>{const a=u*6.2832,q=v*(1+.10*Math.sin(a*3+1)+.06*Math.sin(a*7)),h=.21*(1-q*q)-.03*q;return v3(Math.cos(a)*q*.74,h,Math.sin(a)*q*1.28)},32,8,(u,v)=>{const k=.8+.35*R();return[.115*k,.088*k,.060*k]},1);
 f.rohr([v3(0,-.35,0),v3(.01,.6,0),v3(0,1.36,0)],[.062,.057,.050],stamm==='baeren'?[1.1,.68,.5]:[1.1,1,.9],stamm==='otter'?RI2:RI,{seg:10,sub:5,uv:.35,rau:.05});
 (ZEICHEN[stamm]||ZEICHEN[artVon(stamm)]||ZEICHEN.clan)(f);const g=f.geo(),p=g.attributes.position;
 // der Pfahl steht am Kopfende
 for(let i=0;i<p.count;i++)if(i>=33*9)p.setZ(i,p.getZ(i)-1.42);g.computeBoundingSphere();return g})()}
export class Graeber{
 constructor(S){this.S=S;this.L=[];this.G=new T.Group;this.St=new T.Group;S.K.D.add(this.G,this.St);this.G.visible=this.St.visible=false}
 // Grab bei (x,z). stamm: 'clan'|'raben'|'baeren'|'otter', yaw: wohin das Zeichen blickt, gr: Groesse
 stelle(x,z,seed=1,{stamm='clan',yaw=0,gr=1}={}){const W=this.S.W,m=teil(form(stamm),this.S.mat,0,1,3),n=W.normale(x,z);m.frustumCulled=true;
  m.position.set(x,W.hoehe(x,z),z);m.quaternion.setFromUnitVectors(v3(0,1,0),n).multiply(new T.Quaternion().setFromAxisAngle(v3(0,1,0),yaw));m.scale.setScalar(gr);this.G.add(m);
  const kx=x-Math.sin(yaw)*1.42*gr,kz=z-Math.cos(yaw)*1.42*gr,g={x,z,yaw,seed,stamm,gr,m,kopf:v3(kx,W.hoehe(kx,kz)+1.3*gr,kz),steine:[]},R=zufall(seed*7919+13);
  // aussen ein Kranz, darauf eine zweite Lage
  for(let i=0;i<30;i++){const aussen=i<17,a=(aussen?i/17:(i-17)/13)*6.283+R()*.25,q=aussen?.86+.14*R():.12+.50*R(),X=Math.cos(a)*q*.66,Z=Math.sin(a)*q*1.16,c=Math.cos(yaw),s=Math.sin(yaw),sc=(aussen?.24+.13*R():.26+.16*R())*gr;
   g.steine.push(['fels'+(10+(R()*3|0)),x+(X*c+Z*s)*gr,z+(Z*c-X*s)*gr,sc,R()*6.28,aussen?.03:-.12*gr*(1-q),.75,0])}
  const sp=[x,z,.80*gr];sp.stamm='grab';g.sperre=sp;W.sperren.push(sp);this.L.push(g);this.neu=true;return g}
 nimm(g){this.L=this.L.filter(q=>q!==g);this.G.remove(g.m);this.S.W.sperren=this.S.W.sperren.filter(q=>q!==g.sperre);this.neu=true}
 leer(){for(const g of[...this.L])this.nimm(g)}
 // naechstes Grab {g,d}
 naechstes(x,z){let g=null,d=1e9;for(const q of this.L){const e=Math.hypot(q.x-x,q.z-z);if(e<d){d=e;g=q}}return{g,d}}
 schritt(offen){const c=this.S.K.C.position,n=offen&&this.naechstes(c.x,c.z).d<SICHT;
  // ohne Graeber in der Naehe bleibt der Umbau liegen, nur das letzte entfernte raeumt den Boden sofort
  if(this.neu&&!this.L.length){this.neu=false;this.S.W.kahl('grab',[]);this.St.clear()}
  if(this.neu&&n){this.neu=false;this.S.W.kahl('grab',this.L.map(g=>[g.x,g.z,1.6*g.gr]));for(const m of this.St.children)m.geometry.dispose();this.St.clear();const L=this.L.flatMap(g=>g.steine);if(L.length)this.St.add(...this.S.W.steinSatz(L,1));this.S.W.neu=true}
  this.G.visible=this.St.visible=n}}
