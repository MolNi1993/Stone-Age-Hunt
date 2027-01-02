// Koerper der Runden (V16): Farben der Mannschaften, Schild am Arm der Bots, Totem, Feuerstelle mit ihrem Steinkreis, Fundstellen.
// Zwei Erdfarben, beide in der Natur zu finden: Ocker und Waid. Wie bei clanKleid (aussehen.js) wird nur umgefaerbt, die alten Werte liegen daneben.
import {T} from './kern.js';import {Form,C as FA,v3,teil,pfeilForm} from './form.js';import {schildNetz,splittert} from './schildzust.js';import {lagen} from './welt.js';import {Bau,stoff} from './fallenform.js';import {brocken} from './wallform.js';import {SCHNITZ} from './fremdlager.js';
const PI=Math.PI,_e=new T.Euler;
export const FARBE=[{leder:[.36,.19,.065],pelz:[.40,.27,.14],hose:[.27,.15,.06],band:[.46,.23,.06],zeichen:'#d99a4e'},{leder:[.085,.125,.175],pelz:[.20,.23,.26],hose:[.07,.095,.13],band:[.07,.13,.23],zeichen:'#8fb2d4'}];
const WERTE_=['uTonL','uWest','uTonP','uHose','uSchuh'];
// Zahl aus der Kennung, damit nicht alle gleich aussehen
const streu=(id,n)=>{let h=n*7919+13;for(const c of String(id))h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return((h>>>7)%1000)/1000};
let schildGeo=null;
export const TRUPP={
 // m: 0|1 Mannschaft, sonst eigene Farben
 kleide(S,t,m,id){
  const f=FARBE[m],z=n=>.86+.28*streu(id,n),ton=(c,n)=>new T.Color(...c.map(x=>x*z(n)));
  for(const q of t.lod.flat()){const u=q.material.uniforms,alt=q.userData.rundeAlt??=Object.fromEntries(WERTE_.filter(k=>u[k]).map(k=>[k,u[k]]));
   for(const k in alt)u[k]=alt[k];if(!f||q.material.name==='mensch')continue;
   if(alt.uTonL)u.uTonL={value:ton(f.leder,31)};
   if(alt.uWest&&alt.uWest.value.w>-.5)u.uWest={value:new T.Vector4(...f.leder.map(x=>x*z(32)*1.15),alt.uWest.value.w)};
   if(alt.uTonP&&q.material.name!=='hart')u.uTonP={value:ton(f.pelz,33)};
   if(alt.uHose)u.uHose={value:ton(f.hose,34)}}
  t.scharW=null},
 // Schild am linken Unterarm; geht mit dem Koerper
 schild(S,t){
  const m=lagen(new T.Mesh(schildNetz(1),S.mat),0,1,3);t.schildZ=1;m.frustumCulled=false;S.K.S.add(m);
  const lege=()=>{m.visible=t.g.visible&&!t.weit;if(!m.visible)return;const k=t.huelle?.K,dk=k?.art==='block'?1:0;t.punkt('vDL',m.position,.3);m.quaternion.setFromEuler(_e.set(dk?-.05:-.10,t.g.rotation.y+PI+(dk?-.10:-.75),dk?0:.10,'YXZ'))};
  t.nach=lege;const w0=t.weg;t.weg=()=>{m.removeFromParent();w0()};t.schildM=m;
  // ein Treffer auf die Deckung nutzt ihn ab; zerbrochen ist er weg, und gedeckt wird nur noch mit der Waffe
  t.schildHalt=n=>{if(!(t.schildZ>0))return;t.schildZ=Math.max(0,t.schildZ-n);const p=m.position.clone();if(t.schildZ<.02){t.schildZ=0;splittert(S,p,true);t.nach=null;t.schildAb=t.schildHalt=null;m.removeFromParent();return}const g=schildNetz(t.schildZ);if(m.geometry!==g){m.geometry=g;splittert(S,p,false)}};
  // faellt er, liegt der Schild daneben
  t.schildAb=()=>{t.nach=null;m.position.set(t.g.position.x+.6,S.W.hoehe(t.g.position.x+.6,t.g.position.z)+.05,t.g.position.z);m.rotation.set(-PI/2,0,1)}}};

// ---------- Totem ----------
// ein geschnitzter Pfahl, 1,55 m, unten Ursprung: Kerben, Baender in der Farbe der Mannschaft, oben ein Schaedel mit Hoernern und Federn
export function totemForm(m){
 const f=new Form,b=FARBE[m].band;
 f.rohr([v3(0,0,0),v3(.006,.40,.004),v3(-.005,.85,-.003),v3(0,1.26,0)],(t)=>.046+.010*Math.sin(t*PI)+.007*Math.max(0,Math.sin(t*46))-.012*Math.pow(t,4),FA.holz,0,{seg:14,sub:16,rau:.10});
 for(const[y,l]of[[.34,13],[.72,17],[1.07,11]])f.wickel(v3(0,y,0),v3(0,y+l*.0056,0),.060,l,.0036,b);
 // Baerenschaedel aus den Lagern der Staemme, dazu Hoerner und Federn
 SCHNITZ.schaedel(f,(a,b,c)=>v3(c,1.335+b,.03+a),.62);
 for(const s of[-1,1]){f.rohr([v3(s*.045,1.385,-.06),v3(s*.15,1.43,-.12),v3(s*.25,1.53,-.12),v3(s*.255,1.67,-.06),v3(s*.20,1.75,-.01)],[.027,.025,.019,.011,.003],FA.dunkel,2,{seg:11,sub:7,rau:.10});
  f.wickel(v3(s*.052,1.388,-.066),v3(s*.10,1.408,-.092),.030,5,.0034,FA.sehne);
  for(let i=0;i<4;i++)f.feder(v3(s*(.050+.012*i),1.15-.012*i,.035-.022*i),v3(s*(.16+.17*i),-1,.10-.05*i).normalize(),v3(1,s*.16,s*(.35-.2*i)).normalize(),.27-.02*i,.034,i===1?b:i===3?FA.feder2||FA.feder:FA.feder)}
 return f}
// Fuss des Totems im Lager: ein Kranz aus Steinen
const kranz=(f,r,n,g,saat)=>{for(let i=0;i<n;i++){const a=i/n*PI*2+.3*Math.sin(i*2.3+saat),k=g*(.8+.4*((i*7+saat)%5)/5);brocken(f,v3(Math.sin(a)*r,k*.28,Math.cos(a)*r),k,k*.72,k*.86,a+i,saat+i*3,.3)}};
// Steine folgen dem Boden: jeder einzelne wird nach dem Bauen auf seine Hoehe geschoben
function aufBoden(W,x,z,g,y0){const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+W.hoehe(x+p.getX(i),z+p.getZ(i))-y0);p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();return g}
function steine(S,x,z,baue){const f=new Bau;baue(f);const y=S.W.hoehe(x,z),m=lagen(new T.Mesh(aufBoden(S.W,x,z,f.geo(),y),stoff(S.W)),0,1,3);m.position.set(x,y,z);m.renderOrder=6;S.K.S.add(m);return m}
const fort=m=>{m.removeFromParent();m.geometry.dispose()};

export class Totem{
 constructor(S,m,x,z){this.S=S;this.m=m;this.x=x;this.z=z;this.k=teil(totemForm(m),S.mat,0,1,3);this.k.frustumCulled=false;S.K.S.add(this.k);this.fuss=steine(S,x,z,f=>{kranz(f,.30,9,.125,m*11+3);kranz(f,.52,13,.10,m*7+5)});this.zeig({daheim:true,bei:null,x,z},null)}
 // traeger: null oder {p,yaw,ich} dessen, der es traegt
 zeig(o,traeger){const k=this.k,W=this.S.W;if(traeger){k.visible=!traeger.ich;if(k.visible){const y=traeger.yaw,s=Math.sin(y),c=Math.cos(y),v=traeger.p;/* schraeg ueber dem Ruecken */k.position.set(v.x-s*.20-c*.22,v.y+.52,v.z-c*.20+s*.22);k.rotation.set(-.10,y,-.42,'YXZ')}return}
  k.visible=true;const y=W.hoehe(o.x,o.z);if(o.daheim){k.position.set(o.x,y-.12,o.z);k.rotation.set(0,this.m?PI:0,0)}else{k.position.set(o.x-.5,y+.10,o.z);k.rotation.set(0,.6,-PI/2+.06,'YXZ')}}
 weg(){fort(this.k);fort(this.fuss)}}

// ---------- Feuerstelle ----------
export class Feuerplatz{
 constructor(S,x,z,r){this.S=S;this.x=x;this.z=z;this.y=S.W.hoehe(x,z);
  // aussen niedrige Steine im Kreis: so weit reicht der Platz, den man halten muss
  this.kreis=steine(S,x,z,f=>{kranz(f,r,38,.30,5);kranz(f,.86,13,.34,2)});
  const h=new Form;for(let i=0;i<6;i++){const a=i*1.05+.2,s=Math.sin(a),c=Math.cos(a);h.rohr([v3(s*.62,.05,c*.62),v3(s*.24,.24,c*.24),v3(-s*.06,.50,-c*.06)],[.052,.056,.040],i%2?FA.dunkel:FA.holz,0,{seg:9,sub:5,rau:.12})}
  this.holz=teil(h,S.mat,0,1,3);this.holz.position.set(x,this.y,z);S.K.S.add(this.holz);this.q=null}
 brenne(an){const{S}=this,W=S.W;if(an===!!this.q)return;if(an){this.q={x:this.x,y:this.y+.6,z:this.z,k:1.15,an:true};W.feuer.push(this.q);this.f=S.P.feuer(this.x,this.y+.16,this.z,1.05)}else{W.feuer=W.feuer.filter(q=>q!==this.q);S.P.sys=S.P.sys.filter(s=>s.st!==this.f);this.q=this.f=null}W.neu=true}
 weg(){this.brenne(false);fort(this.kreis);fort(this.holz)}}

// ---------- Fundstelle ----------
// ein Buendel Pfeile oder ein Bund Heilkraut am Boden; verschwindet, wenn man es nimmt, und liegt nach einer Weile wieder da
export class Fund{
 constructor(S,art,x,z){this.S=S;this.art=art;this.x=x;this.z=z;this.t=0;const G=this.g=new T.Group,y=S.W.hoehe(x,z);
  // ein flacher Stein, damit man es im Gras liegen sieht
  const st=new Bau;brocken(st,v3(0,-.02,0),.40,.055,.30,.4+x,7+(z&7),.15);const sm=lagen(new T.Mesh(st.geo(),stoff(S.W)),0,1,3);sm.geometry.computeVertexNormals();sm.position.y=-.03;sm.renderOrder=6;S.K.S.add(this.stein=sm);sm.position.set(x,y-.01,z);
  if(art==='pfeil'){const geo=pfeilForm().geo();for(let i=0;i<6;i++){const m=lagen(new T.Mesh(geo,S.mat),0,1,3);m.position.set((i%3-1)*.022+.40*0,.035+.02*(i>>1),.40+(i%2)*.03);m.rotation.set(0,(i-2.5)*.035,i*.9);G.add(m)}
   const b=new Form;b.wickel(v3(0,.045,-.02),v3(0,.045,.05),.052,7,.0035,FA.leder);G.add(teil(b,S.mat,0,1,3))}
  else{const f=new Form;for(let i=0;i<16;i++){const a=i*2.4,s=Math.sin(a)*.05,c=Math.cos(a)*.05;f.rohr([v3(s*.3,.05,-.16),v3(s*.4,.055,0),v3(s*2.4,.07+.03*(i%3),.18+.03*(i%4))],[.004,.004,.002],[.16,.21,.07],4,{seg:5,sub:4});f.feder(v3(s*1.6,.065,.08),v3(s*3,.35,1).normalize(),v3(-c*9,1,s*4).normalize(),.13,.024,[.14+.02*(i%3),.22,.06])}
   f.wickel(v3(0,.05,-.05),v3(0,.05,.01),.030,6,.0032,FA.sehne);G.add(teil(f,S.mat,0,1,3))}
  G.position.set(x,y+.035,z);G.rotation.y=(x*3+z)%6;G.scale.setScalar(art==='pfeil'?1.15:1.9);S.K.S.add(G)}
 get da(){return this.t<=0}
 nimm(sek){this.t=sek;this.g.visible=false}
 schritt(dt){if(this.t>0&&(this.t-=dt)<=0)this.g.visible=true}
 weg(){const L=new Set;this.g.traverse(o=>o.geometry&&L.add(o.geometry));this.g.removeFromParent();fort(this.stein);for(const g of L)g.dispose()}}

