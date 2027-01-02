// Pferde und Boote der Mitspieler: Wer reitet oder faehrt, nimmt sein Tier oder Boot auch bei allen anderen mit (mitspieler.js ruft fuehre in jedem Bild).
//
// Jeder rechnet nur, worauf er selbst sitzt. Das Paket nennt Art und Nummer; Ort und Blick folgen aus dem des Reiters. Kennt man das Tier nicht (ein Wildpferd beim
// Zureiten, ein fremdes Boot), steht solange ein geliehenes da. Ungenutztes fuehrt der Gastgeber, Gaeste gleichen sich an (pferd.js, boot.js).
import {T} from './kern.js';import {Zahm} from './ki.js';import {sattel} from './pferd.js';import {Boot,spur} from './bootfahrt.js';
const _a=new T.Vector3,kl=T.MathUtils.clamp,AUGE=1.66,PI=Math.PI;
export const nrVon=name=>{let n=7;for(const c of name||'')n=(n*31+c.codePointAt(0))%65521;return name?n||1:0};
let S=null,teil=()=>null,fremd=()=>false;
// f(p): gehoert er zu einem anderen Clan? Dann kennt man seine Pferde nicht, auch wenn eines heisst wie ein eigenes
export const rittAn=(S_,t,f)=>{S=S_;teil=t;if(f)fremd=f};

// p: Mitspieler mit p.Z.reitet={art,nr,h:{yaw},…}; nah: seine Figur ist zu sehen
export function fuehre(p,dt,nah){
 const Z=p.Z,r=Z.reitet,k=r?r.art+':'+r.nr:'';if(p.sitz&&(p.sitz.k!==k||p.sitz.o.weg5||p.sitz.leih&&!nah))loese(p);if(!r||!S)return;
 if(!p.sitz){const o=r.boot?teil('boot')?.B().find(b=>r.nr&&b.d?.id===r.nr):fremd(p)?null:teil('pferd')?.alle().find(h=>r.nr&&!h.wild&&nrVon(h.pferd?.name)===r.nr),da=o&&!o.mitR&&S.J.reitet?.h!==o&&S.J.reitet?.b!==o;
  if(!da&&!nah)return;p.sitz={k,leih:!da,y:null,o:da?o:r.boot?new Boot(S,['floss','einbaum','kajak'][r.art-2]||'einbaum',Z.p.x,Z.p.z,r.h.yaw,{segel:r.segel}):leihpferd(Z,r)};
  const q=p.sitz.o;q.mitR=p;if(!r.boot){q.geritten=1;q.tu0=q.tu;q.tu=lenkt}}
 r.boot?fahre(p.sitz.o,Z,r,dt,nah):reite(p.sitz,Z,r,dt,nah);if(!r.boot)r.o=p.sitz?.o||null}
export function loese(p){const q=p.sitz;p.sitz=null;if(!q||q.o.weg5)return;const o=q.o,boot=!!o.A;o.mitR=null;
 if(q.leih){boot?o.weg():o.fort();return}
 if(boot){/* wer mitten in der Rolle aussteigt, laesst es aufrecht zurueck */o.rT5=0;o.dreh=0;o.v.multiplyScalar(.4);return}
 o.geritten=0;o.tu=o.tu0;o.nah(null,0);o.zu5='da';o.anker=[o.p.x,o.p.z];o.t5=6}
function leihpferd(Z,r){const h=new Zahm(S,['pferd','rentier','mammut','wildesel'][r.tier]||'pferd',Z.p.x,Z.p.z,r.h.yaw,{gr:kl(r.gr||1,.6,1.4)});h.kind=1;h.wasser=1;return h}
// ersetzt das Verhalten des Pferds, laeuft in Wesen.schritt: ein Schritt in Blickrichtung endet genau dort, wo es stehen soll
function lenkt(dt){const f=this.fuehrung;if(!f)return;this.yaw=this.zy=f.yaw;this.v=this.vz=f.v;this.ziel=null;this.p.x=f.x-Math.sin(f.yaw)*f.v*dt;this.p.z=f.z-Math.cos(f.yaw)*f.v*dt}
function reite(q,Z,r,dt,nah){
 const h=q.o,yaw=r.h.yaw,hint=q.hint??.24,quer=q.quer||0,x=Z.p.x+Math.sin(yaw)*hint-Math.cos(yaw)*quer,z=Z.p.z+Math.cos(yaw)*hint+Math.sin(yaw)*quer;if(!nah){h.p.set(x,S.W.hoehe(x,z),z);h.yaw=h.zy=yaw;return}
 h.fuehrung={yaw,v:Z.tempo,x,z};h.schritt(dt);h.p.x=x;h.p.z=z;teil('pferd')?.hufe5(h);
 // im Sattel sitzt er auf dem Ruecken, den man hier sieht
 const[y,hi,qu]=sattel(h);q.hint=hi;q.quer=qu;r.h.sitz5=h.sitz5;q.y=q.y===null?y:q.y+(y-q.y)*(1-Math.exp(-dt*11));Z.p.y=h.p.y+q.y+.80-AUGE}
function fahre(b,Z,r,dt,nah){
 const yaw=r.h.yaw,s=Math.sin(yaw),c=Math.cos(yaw),[a,l]=b.A.sitz[0];b.yaw=yaw;b.p.x=Z.p.x-a*c-l*s;b.p.z=Z.p.z+a*s-l*c;b.v.copy(Z.v);b.vl=Z.v.x*s+Z.v.z*c;b.fahrt=Math.abs(b.vl);b.w=0;b.um=b.kentert=0;b.t+=dt;b.auf=b.hiss=r.auf;b.bauch=.8*r.auf;b.flatter=0;
 // rollt er gerade unter dem Wasser durch?
 if(r.rollt&&!b.rT5)b.rT5=1e-3;if(b.rT5){b.rT5+=dt/1.75;const t=Math.min(1,b.rT5);b.dreh=2*PI*t*t*(3-2*t);if(t>=1&&!r.rollt){b.rT5=0;b.dreh=0}}
 b.lage(0,dt);b.zeige(nah);b.stelle();r.b=b;
 if((b.spurW+=b.fahrt*dt)>.62){b.spurW=0;if(b.fahrt>.5&&b.pen<.05){const q=b.A.L*.85*Math.sign(b.vl);spur(b.p.x-s*q,b.p.z-c*q,kl(b.fahrt/3.4,.15,.9))}}
 const p=b.ort(a,l,r.sitzt?b.A.deck+b.A.sitzH:b.A.deck,_a);Z.p.set(p.x,r.sitzt?p.y+.76-AUGE:p.y,p.z)}
