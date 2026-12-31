// Modelle der frei stehenden Stuecke: Pfahlwand, Mauer, Hecke, Spiesse, Tor, Turm. Regeln: freibau.js
//
// Dieselben Bauteile wie am Ring (wallform.js), nur gerade gesetzt. Tor, Turm und Mauer rechnet die Wallform an einem gedachten Ring
// mit sehr grossem Halbmesser: Auf vier Metern weicht er einen halben Zentimeter von der Geraden ab.
// Pfaehle, Querhoelzer, Straeucher und Spiesse aller Stuecke teilen sich je Form ein Netz: So kosten sechzig Stuecke so viel wie eines.
import {T,material} from './kern.js';import {lagen} from './welt.js';import {Wallform,formen,inst,wurf,BUEHNE} from './wallform.js';import {TOR} from './wall.js';
import {MAX,LANG,am,enden} from './freiplan.js';
const A=400,PI=Math.PI,NP=11,NAH=26,mix=(a,b,t)=>a+(b-a)*t,kl=T.MathUtils.clamp;
const _m=new T.Matrix4,_q=new T.Quaternion,_q2=new T.Quaternion,_e=new T.Euler,_v=new T.Vector3,_s=new T.Vector3,_c=new T.Color,NULL=new T.Matrix4().makeScale(0,0,0);
// gedachter Ring, auf dem das Stueck liegt; saat: welcher Abschnitt, damit nicht jede Mauer gleich aussieht
export function ring(q,saat=0){const r=q.a==='turm'?A-BUEHNE.ein:A,n=1000;return{id:'clan',x:q.x-Math.sin(q.w)*r,z:q.z-Math.cos(q.w)*r,tor:q.a==='turm'?q.w-BUEHNE.seit/A:q.w-saat*2*PI/n,r:A,n}}
export const saat=id=>{let h=7;for(const c of id)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h%900+1};

export class Freiform extends Wallform{
 constructor(S,x,z){super(S,{id:'clan',x,z,r:90,n:1000,tor:0});this.kugel=new T.Sphere(new T.Vector3(x,0,z),1);this.st=new Map;this.k=''}
 // L: [[id,q]], fertig: q.q fehlt, sonst 0..1 gebaut
 zeige(L){
  const k=L.map(([id,q])=>[id,q.a,q.x.toFixed(2),q.z.toFixed(2),q.w.toFixed(2),Math.round((q.h??1)*24),q.q===undefined?'':Math.round(q.q*NP)].join()).join('|');if(k===this.k)return false;this.k=k;this.L=L;
  let r=1,X=0,Z=0;for(const[,q]of L){X+=q.x/L.length;Z+=q.z/L.length}for(const[,q]of L)r=Math.max(r,Math.hypot(q.x-X,q.z-Z)+5);this.kugel.center.set(X,this.h(X,Z)+1,Z);this.kugel.radius=r;
  this.holz(L);this.busch(L);this.spitzen(L);this.steine(L);this.neuBild();return true}
 netze(n,G,zahl){if(!this.teile[n]){this.teile[n]=G.map(g=>inst(g,this.mat,zahl));for(const M of this.teile[n]){M.boundingSphere=this.kugel;M.count=0;this.g.add(M)}}return this.teile[n]}
 holz(L){
  const G=formen(),W=L.filter(q=>q[1].a==='pfahl'||q[1].q!==undefined);if(!W.length){this.fort('pfahl');this.fort('holm');return}
  const P=this.netze('pfahl',G.pfahl,MAX*5),H=this.netze('holm',[G.holm],MAX*2)[0],n=[0,0,0,0];let nh=0;
  for(const[id,q]of W){const wand=q.a==='pfahl',l=LANG[q.a],b=saat(id),z=q.h??1,da=q.q===undefined?NP:wand?Math.floor(q.q*NP+1e-6):0;
   for(let j=0;j<NP;j++){const rand=j===0||j===NP-1,steht=j<da;if(!steht&&!rand)continue;
    const k=Math.min(3,wurf(b,j)*3.999|0),i=n[k];if(i>=MAX*5)continue;n[k]++;
    const r1=wurf(b,j,1),r2=wurf(b,j,2),r3=wurf(b,j,3),r4=wurf(b,j,4),liegt=steht&&z<=.02+.72*r1*r1,[x,zz]=am(q,((j+.5)/NP-.5)*l,(r2-.5)*.07),y=this.h(x,zz);
    let kipp=.035+(r3-.5)*.06+(1-z)*(r4-.5)*.34,roll=(r2-.5)*.05+(1-z)*(r3-.5)*.30,hoch=steht?.94+.13*r4:.42,ho=y;
    if(liegt){if(r2<.34){hoch=.20+.22*r3;kipp=(r3-.5)*.5;roll=(r4-.5)*.5}else{kipp=-(1.36+.16*r3);roll=(r4-.5)*.5;ho=y+.13+.12*r2}}
    _e.set(kipp,0,roll,'YXZ');_q2.setFromEuler(_e);_q.setFromAxisAngle(_v.set(0,1,0),q.w).multiply(_q2);_e.set(0,r1*6.28,0);_q.multiply(_q2.setFromEuler(_e));
    P[k].setMatrixAt(i,_m.compose(_v.set(x,ho,zz),_q,_s.set(1,hoch,1)));P[k].setColorAt(i,_c.setScalar(1))}
   if(wand&&da===NP)for(const y of[.78,1.72]){if(z<(y>1?.42:.24)||nh>=MAX*2)continue;const[x,zz]=am(q,0,-.165);_e.set(0,q.w,this.neigt(q,l)+(wurf(b,y*9)-.5)*.03+(1-z)*(wurf(y*9,b)-.5)*.12,'YXZ');H.setMatrixAt(nh++,_m.compose(_v.set(x,this.h(x,zz)+y,zz),_q.setFromEuler(_e),_s.set(l+.20,1,1)))}}
  P.forEach((M,k)=>{M.count=n[k];M.visible=n[k]>0;M.instanceMatrix.needsUpdate=true;if(M.instanceColor)M.instanceColor.needsUpdate=true});H.count=nh;H.visible=nh>0;H.instanceMatrix.needsUpdate=true}
 // Neigung des Bodens entlang der Wand
 neigt(q,l){const[a,b]=am(q,-l/2),[c,d]=am(q,l/2);return Math.atan2(this.h(c,d)-this.h(a,b),l)}
 busch(L){
  const G=formen(),W=this.B=L.filter(q=>q[1].a==='hecke'&&q[1].q===undefined);if(!W.length){this.fort('strauch');return}
  this.netze('strauch',[...G.dorn,...G.dornFern],MAX);this.bx=null;const c=this.S.K.C.position;this.teile_(c.x,c.z)}
 // nah mit allen Dornen, fern einfach; nur neu, wenn die Kamera 3 m weiter ist
 teile_(x,z){
  const D=this.teile.strauch;if(!D||this.bx!=null&&Math.hypot(x-this.bx,z-this.bz)<3)return;this.bx=x;this.bz=z;const n=[0,0,0,0,0,0];
  for(const[id,q]of this.B){const b=saat(id),d=q.h??1;for(let j=0;j<3;j++){const r1=wurf(b,j,3),r2=wurf(b,j,5),[X,Z]=am(q,(j-1)*.93,(r1-.5)*.16),k=(b+j)%3+(Math.hypot(X-x,Z-z)<NAH?0:3),platt=d<=0?.16:mix(.45,1,d);if(n[k]>=MAX)continue;
   _e.set(d<=0?(r1-.5)*.4:0,q.w+(r2-.5)*.5,0,'YXZ');D[k].setMatrixAt(n[k]++,_m.compose(_v.set(X,this.h(X,Z),Z),_q.setFromEuler(_e),_s.set(.95+.25*r2,(.85+.35*r1)*platt,1)))}}
  D.forEach((M,k)=>{M.count=n[k];M.visible=n[k]>0;M.instanceMatrix.needsUpdate=true})}
 spitzen(L){
  const G=formen(),W=L.filter(q=>q[1].a==='spiesse'&&q[1].q===undefined);if(!W.length){this.fort('spitze');return}
  const M=this.netze('spitze',G.spiess,MAX*4),n=[0,0];
  for(const[id,q]of W){const b=saat(id),s=q.h??1;for(let j=0;j<7;j++){const k=j%2,r1=wurf(b,j,13),r2=wurf(b,j,15),r3=wurf(b,j,17),um=s<=.02+.9*r1*r1,[x,z]=am(q,(j-3)*.40,(k?.17:-.17)+(r2-.5)*.12-.30);
   _e.set(um?1.42+.10*r3:.74+(r3-.5)*.26,q.w+(r2-.5)*.34+(um?(r3-.5)*1.4:0),0,'YXZ');M[k].setMatrixAt(n[k]++,_m.compose(_v.set(x,this.h(x,z)+(um?.06:0),z),_q.setFromEuler(_e),_s.set(1,.88+.26*r1,1)))}}
  M.forEach((m,k)=>{m.count=n[k];m.visible=n[k]>0;m.instanceMatrix.needsUpdate=true})}
 // Mauern: je Stueck ein eigenes Netz, neu nur bei Schaden oder neuem Nachbarn
 steine(L){
  const W=L.filter(q=>q[1].a==='mauer'),da=new Set;this.teile.stein??=[];
  for(const[id,q]of W){da.add(id);const z=q.q===undefined?Math.ceil((q.h??1)*8)/8:Math.floor(q.q*8)/8,E=enden(q),an=e=>W.some(([i,o])=>i!==id&&Math.abs(Math.sin(o.w-q.w))<.30&&enden(o).some(p=>Math.hypot(p[0]-e[0],p[1]-e[1])<.25)),ka=!an(E[0]),kb=!an(E[1]),k=[z,ka,kb,q.x,q.z,q.w].join();
   const alt=this.st.get(id);if(alt?.k===k)continue;this.los(alt);const e={k,M:null};this.st.set(id,e);if(q.q!==undefined&&z<.12)continue;
   const p=this.p,l=LANG.mauer/2,i=saat(id);this.p=ring(q,i);e.M=this.netz('stein',this.mauerstueck(i,ka?-l-.10:-l,kb?l+.10:l,ka,kb,z));this.p=p}
  for(const[id,e]of this.st)if(!da.has(id)){this.los(e);this.st.delete(id)}
  if(!this.teile.stein.length)delete this.teile.stein}
 los(e){const M=e?.M;if(!M)return;M.removeFromParent();M.geometry.dispose();this.teile.stein=(this.teile.stein||[]).filter(x=>x!==M)}
 fern(d,c){if(d<140)this.teile_(c.x,c.z);for(const n of['strauch','spitze'])for(const m of this.teile[n]||[])m.visible=m.count>0&&d<150;this.g.visible=d<900}
 weg(){this.st.clear();super.weg()}}

// Tor oder Turm: je Stueck eine Wallform an ihrem gedachten Ring, ohne Bauholz und Zeichenpfahl
export function einzel(S,q){const f=new Wallform(S,q.r);f.kugel=null;return f}
export function stelleEinzel(f,q){
 const bau=q.q===undefined?null:{t:q.a,h:q.q>=.35?q.q>=.75?4:2:0};
 if(q.a==='turm')f.turm({hat:bau?{}:{turm:1},bau});else f.tor({hat:bau?{}:{tor:1},t:q.h??1,bau:bau&&bau.h?{t:'tor',h:99}:null})}

// Umriss an der Stelle, an der ein Stueck stehen soll: ein blasser Vorhang ueber der Grundlinie, in Ocker, oder in Rot, wo es nicht geht
const UN=24;
export class Umriss{
 constructor(S){this.S=S;const g=new T.BufferGeometry,n=(UN+1)*2*4,ix=[];
  g.setAttribute('position',this.p=new T.BufferAttribute(new Float32Array(n*3),3));const k=new Float32Array(n*2);for(let r=0;r<4;r++)for(let i=0;i<=UN;i++)for(let j=0;j<2;j++){const e=(r*(UN+1)+i)*2+j;k[e*2]=i/UN;k[e*2+1]=j;if(i<UN&&!j)ix.push(e,e+1,e+2,e+1,e+3,e+2)}
  g.setAttribute('k',new T.BufferAttribute(k,2));g.setIndex(ix);
  const m=this.mat=material({name:'freiumriss',transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,uniforms:{uF:{value:new T.Vector3}},v:`attribute vec2 k;varying vec2 vK;varying vec3 vP;void main(){vK=k;vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
   f:`varying vec2 vK;varying vec3 vP;uniform vec3 uF;void main(){if(uPass>.5)discard;float r=max(1.-smoothstep(.0,.05,vK.y),max(smoothstep(.96,.985,vK.y),1.-smoothstep(.0,.022,min(vK.x,1.-vK.x))));float n=texture(uRausch,vec2(vK.x*2.,vK.y*.7)).g;float a=(.10+.16*(1.-vK.y)*n+.62*r)*(.86+.14*sin(uZeit*3.));gl_FragColor=vec4(nebel(uF,vP),a);}`});
  this.u=m.uniforms;this.m=lagen(new T.Mesh(g,m),0);this.m.frustumCulled=false;this.m.renderOrder=940;this.m.visible=false;S.K.D.add(this.m)}
 zeige(q,gut){this.m.visible=!!q;if(!q)return;const W=this.S.W,t=q.a==='turm'?1.25:q.a==='mauer'?.42:q.a==='hecke'?.45:.16,h={pfahl:2.45,mauer:2.05,hecke:1.2,spiesse:1.1,tor:3.4,turm:4.5}[q.a]||1,l=LANG[q.a]/2,E=[[-l,-t],[l,-t],[l,t],[-l,t],[-l,-t]],A=this.p.array;
  for(let r=0;r<4;r++)for(let i=0;i<=UN;i++){const a=i/UN,[x,z]=am(q,mix(E[r][0],E[r+1][0],a),mix(E[r][1],E[r+1][1],a)),y=W.boden(x,z)+.03,e=((r*(UN+1)+i)*2)*3;A.set([x,y,z,x,y+h,z],e)}
  this.p.needsUpdate=true;if(gut)this.u.uF.value.set(1.1,.72,.30);else this.u.uF.value.set(.72,.13,.06)}
 weg(){this.m.removeFromParent();this.m.geometry.dispose();this.mat.dispose()}}
