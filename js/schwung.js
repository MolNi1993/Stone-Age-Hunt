// Haare, Fell und Rocksaum schwingen nach: An jedem Koerper haengen zwei gedaempfte Federn, eine am Kopf (Haare, Maehne) und eine am Becken (Fell, Saum). Sie
// bleiben beim Anlaufen zurueck, pendeln beim Bremsen vor und wippen im Schritt; die Schattierer schieben Spitzen und Saum um diesen Weg (tier.js).
// Reine Zugabe fuers Auge: nichts im Spiel haengt daran, zu mehreren rechnet jeder seine eigenen
import {T,Q} from './kern.js';
const WEIT=34,K_=78,C_=4.6,ZUG=.9,A=new T.Vector3,B=new T.Vector3;
// f: {a letzter Ort, v letzte Geschwindigkeit, p Ausschlag, w dessen Geschwindigkeit}. m: groesster Ausschlag in m
function feder(f,p,dt,m){if(!f.da||f.a.distanceToSquared(p)>2.5){f.da=true;f.a.copy(p);f.v.set(0,0,0);f.p.set(0,0,0);f.w.set(0,0,0);return}
 A.subVectors(p,f.a).divideScalar(dt);f.a.copy(p);B.subVectors(A,f.v).divideScalar(dt);f.v.lerp(A,.6);const b=B.length();if(b>45)B.multiplyScalar(45/b);/* senkrecht nur halb, sonst zappelt es im Lauf */B.y*=.5;
 for(let i=0,n=dt>.02?3:2,h=dt/n;i<n;i++){f.w.x+=(-K_*f.p.x-C_*f.w.x-.75*B.x-ZUG*A.x)*h;f.w.y+=(-K_*f.p.y-C_*f.w.y-.75*B.y-ZUG*.4*A.y)*h;f.w.z+=(-K_*f.p.z-C_*f.w.z-.75*B.z-ZUG*A.z)*h;f.p.addScaledVector(f.w,h)}
 const l=f.p.length();if(l>m*2.2)f.p.multiplyScalar(m*2.2/l);if(!(l<9))f.da=false}
// weicher Anschlag: nahe am groessten Ausschlag wird der Weg immer kuerzer, statt dort zu kleben
const weich=(z,p,m)=>z.copy(p).multiplyScalar(m/Math.hypot(m,p.length()));
const neu=()=>({da:false,a:new T.Vector3,v:new T.Vector3,p:new T.Vector3,w:new T.Vector3}),P=new T.Vector3;
export class Schwung{
 constructor(K){this.K=K;this.n=0;K.vorBild.push(()=>this.schritt(Math.min(.05,K.dt||0)))}
 schritt(dt){if(dt<=0)return;const c=this.K.C.position;this.n=0;for(const t of this.K.koerper){const u=t.uSw,g=t.g;if(!u)continue;const nah=Q.schwung&&g.visible&&g.parent&&t.l<2&&g.position.distanceToSquared(c)<WEIT*WEIT;
  if(!nah){if(t.swF){t.swF=null;u.kopf.value.set(0,0,0);u.leib.value.set(0,0,0)}continue}
  const f=t.swF??=[neu(),neu()],gr=t.A.gr,me=t.wert.mensch,mk=me?.085:.055*gr,ml=me?.07:.05*gr,k=t.B.kopf||t.B.hals||t.L[0],b=t.B.becken||t.L[0];this.n++;
  /* der Ort hinter dem Kopf: so schwingen Haare auch, wenn er sich nur dreht */P.set(0,-.02,me?-.16:-.10*gr).applyMatrix4(k.matrixWorld);feder(f[0],P,dt,mk);
  P.set(0,-.10*gr,0).applyMatrix4(b.matrixWorld);feder(f[1],P,dt,ml);weich(u.kopf.value,f[0].p,mk);weich(u.leib.value,f[1].p,ml)}}}
