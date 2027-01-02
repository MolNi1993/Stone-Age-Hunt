// Neue Wehranlagen (V22): Klapperschnur, Pendelstamm, Zugbruecke, Wassergraben, Rollstaemme. Regeln: wall.js, Bau und Blatt: befestigung.js
// Hier: die Formen (haengen an Wallform) und was sie im Kampf tun. Jeder Browser zeigt es selbst, Schaden rechnet nur der, der den Kampf fuehrt.
import {T,material} from './kern.js';import {lagen} from './welt.js';import {Form,C as F_,v3,zufall,teil} from './form.js';import {RI,RI2} from './lager.js';import {Wallform,HOCH,wurf} from './wallform.js';import * as R from './wall.js';
const PI=Math.PI,{sin,cos,abs,min,max,hypot}=Math,kl=T.MathUtils.clamp,zf=(a,b)=>a+Math.random()*(b-a),RINDE=[.86,.80,.70],HELL=[1.05,.80,.60];
// Zugbruecke: Gelenk am Tor, Laenge, halbe Breite. Pendel: so weit vor der Wand, Balkenhoehe, Seil, gespannt (Bogen)
const BR={ab:.46,lang:4.62,halb:1.34},PE={ab:1.72,hoch:4.62,seil:3.22,an:.86,schaden:58,pause:13},RO={seit:7.2,halb:1.25,r:.165,schaden:30},SN={ab:10.5};
// Achsen an der Wand: um(a seitlich, b hoch, c nach aussen) bei Winkel w
const achsen=(h,p,w)=>{const v=v3(sin(w),0,cos(w)),s=v3(v.z,0,-v.x),[X,Y]=R.punkt(p,w,p.r);return{v,s,um:(a,b,c)=>{const x=X+v.x*c+s.x*a,z=Y+v.z*c+s.z*a;return v3(x,h(x,z)+b,z)}}};
// Lage von p: [seitlich, nach aussen] zur Wand bei Winkel w
const lage=(p,w,x,z)=>{const[X,Y]=R.punkt(p,w,p.r),a=x-X,b=z-Y;return[a*cos(w)-b*sin(w),a*sin(w)+b*cos(w)]};
// so viele Staemme liegen in Lager k
const vorrat=(w,k)=>Math.floor(((k?w.rp:w.ro)??1)*3+.001);
export const rollOrte=p=>[p.tor+RO.seit/p.r,p.tor-RO.seit/p.r];
const SNR=(p,aussen)=>p.r+SN.ab+(aussen?4.5:0);
let mWasser=null;
const wasser=()=>mWasser??=material({name:'grabenwasser',side:T.DoubleSide,v:`attribute vec3 ein;varying vec3 vP,vE;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vE=ein;gl_Position=projectionMatrix*viewMatrix*w;}`,
 f:`varying vec3 vP,vE;void main(){if(uPass>.5)discard;vec3 p=vP;
 vec4 a=texture(uRausch,p.xz*.33+uZeit*.011),b=texture(uRausch,p.xz*.95-uZeit*.014);vec2 h=((a.rg-.5)+(b.gb-.5)*.7)*.05;float weit=distance(cameraPosition,p);h+=(texture(uRausch,p.xz*2.9+uZeit*.03).rg-.5)*.05*smoothstep(34.,6.,weit);
 vec3 n=normalize(vec3(-h.x,1.,-h.y)),V=normalize(cameraPosition-p),r=reflect(-V,n);r.y=abs(r.y);
 // Lehmiges, stehendes Wasser: fast undurchsichtig, mit etwas Gruen am Rand der Flecken
 float k=texture(uRausch,p.xz*.12).r;vec3 alb=mix(vec3(.036,.030,.018),vec3(.030,.040,.018),smoothstep(.45,.65,k));float rau=.30;
 schneeDecke(alb,rau,vec3(0.,1.,0.),p,.25);float eis=smoothstep(.05,.4,alb.b);
 float F=(.02+.98*pow(1.-sat(dot(n,V)),5.))*(1.-.85*eis),s=schatten(p,n);vec3 oben=umgebung(vec3(0.,1.,0.));
 vec3 c=beleuchte(alb,mix(.35,.8,eis),vec3(.0),n,V,p,1.,s);// Im Spiegel steht nach innen die Wand, nach aussen die Boeschung; erst darueber der Himmel. vE: Richtung zur Wand, Abstand von der Grabenmitte
 vec2 e=normalize(vE.xy);float in_=dot(r.xz,e),st=r.y*(in_>0.?(3.75+vE.z):(1.7-vE.z))/max(.02,abs(in_)),za=texture(uRausch,vec2(dot(p.xz,vec2(-e.y,e.x))*.55,.3)).g;
 float wand=in_>0.?1.-smoothstep(2.35,2.75,st+(za-.5)*.7):1.-smoothstep(.45,.75,st);vec3 bi=mix(vec3(.050,.034,.022)*(.6+.8*za),vec3(.060,.045,.028),step(st,.6))*oben*.8;
 c=mix(c,mix(himmelTief(r,1.5),bi,wand),F);
 gl_FragColor=vec4(nebel(c,p),1.);}`});

Object.assign(Wallform.prototype,{
 // ---- Klapperschnur: Pfloecke im Kreis, dazwischen Schnur mit Knochen. Vor dem Tor bleibt ein Durchgang ----
 schnur(w,aussen){
  this.fort('schnur');if(!w.hat.schnur)return;const p=this.p,f=new Form,r=SNR(p,aussen),n=Math.round(2*PI*r/3.1),rest=w.sn??1,W=this.S.W,P=[];
  for(let i=0;i<n;i++){const a=p.tor+(i+.5)/n*2*PI,[x,z]=R.punkt(p,a+(wurf(i,3)-.5)*.3/r,r+(wurf(i,5)-.5)*.7);let frei=W.hw(x,z)>.15;W.stamm(x,z,1,(u,v,q)=>{if(hypot(u-x,v-z)<q+.25)frei=false});P.push(frei?{x,z,y:this.h(x,z),k:i}:null)}
  P.forEach((q,i)=>{if(!q)return;const k=(e,t=0)=>v3(q.x+t,q.y+e,q.z);f.rohr([k(-.15),k(.2,.01),k(.46,.02*(wurf(i,7)-.5))],[.021,.019,.014],HELL,RI,{seg:6,sub:1,uv:.15});f.wickel(k(.37),k(.41),.020,2,.004,F_.sehne);
   const o=P[(i+1)%n];if(!o||i===n-1)return;const ab=wurf(i,11)>rest,A=v3(q.x,q.y+.39,q.z),B=v3(o.x,o.y+.39,o.z),L=A.distanceTo(B);
   // gerissen haengt sie am Pflock herunter
   if(ab){const E=A.clone().lerp(B,.35);E.y=this.h(E.x,E.z)+.02;f.rohr([A,A.clone().lerp(E,.4).add(v3(0,-.14,0)),E],.0035,F_.sehne,4,{seg:4,sub:3});return}
   const M=t=>A.clone().lerp(B,t).add(v3(0,-.05*L/3*4*t*(1-t),0));f.rohr([M(0),M(.25),M(.5),M(.75),M(1)],.0035,F_.sehne,4,{seg:3,sub:1,deckel:0});
   for(let j=0;j<4;j++){const m=M((j+.7+.5*wurf(i,j))/5),l=.07+.06*wurf(i,j,2),e=m.clone().add(v3((wurf(i,j,4)-.5)*.03,-.03,(wurf(i,j,6)-.5)*.03)),u=e.clone().add(v3((wurf(i,j,8)-.5)*.02,-l,(wurf(i,j,9)-.5)*.02));
    f.rohr([m,e],.002,F_.sehne,4,{seg:4,sub:1});if(j%4===2&&i%2)f.rohr([e,e.clone().lerp(u,.5),u],[.006,.018,.005],[.20,.13,.07],0,{seg:6,sub:2});else f.rohr([e,e.clone().lerp(u,.15),e.clone().lerp(u,.5),e.clone().lerp(u,.88),u],[.004,.0115,.007,.0110,.003],F_.knochen,2,{seg:5,sub:1,deckel:0})}});
  const M=this.eigen(teil(f,this.mat,0,1,3));this.teile.schnur=[M];this.g.add(M)},

 // ---- Pendelstamm: zwei Boecke neben dem Tor, Balken darueber, ein Stamm an zwei Seilen ----
 pendel(w){
  this.fort('pendel');this.fort('pendelT');if(!w.hat.pendel||!w.hat.tor)return;const p=this.p,{um,s}=achsen(this.h,p,p.tor),f=new Form,c=PE.ab,H=PE.hoch,X=3.42;
  for(const e of[-1,1]){for(const q of[-1,1])f.rohr([um(e*(X+.10),-.35,c+q*.98),um(e*(X+.03),H*.52,c+q*.48),um(e*X,H+.28,c-q*.09)],[.112,.098,.078],HELL,q>0?RI:RI2,{seg:10,sub:4,uv:.4,rau:.05});
   f.wickel(um(e*X,H-.17,c),um(e*X,H+.05,c),.165,7,.013,F_.sehne);f.rohr([um(e*(X+.07),.95,c-.80),um(e*(X+.07),.98,c+.80)],[.050,.046],HELL,RI,{seg:7,sub:2,uv:.2})}
  f.rohr([um(-X-.45,H,c),um(-1,H+.05,c),um(1,H+.03,c),um(X+.45,H-.02,c)],[.118,.128,.124,.108],[1.05,.76,.58],RI2,{seg:11,sub:5,uv:.45,rau:.05});
  for(const e of[-.8,.8])f.wickel(um(e-.07,H+.04,c),um(e+.07,H+.04,c),.142,5,.014,F_.sehne);
  const M=this.eigen(teil(f,this.mat,0,1,3));this.teile.pendel=[M];this.g.add(M);
  // beweglich: Stamm laengs der Seitenachse, zwei Seile
  const b=new Form,L=1.22;b.rohr([v3(-L,0,0),v3(-L*.4,.01,0),v3(L*.4,-.01,0),v3(L,0,0)],[.190,.205,.200,.185],RINDE,RI,{seg:13,sub:5,uv:.5,rau:.05});for(const e of[-1,1]){b.rohr([v3(e*L,0,0),v3(e*(L+.14),0,0),v3(e*(L+.27),0,0)],[.175,.120,.030],[.085,.060,.040],0,{seg:12,sub:2,rau:.06});b.wickel(v3(e*(L-.16),0,0),v3(e*(L-.04),0,0),.200,4,.013,F_.leder);b.wickel(v3(e*.8-.06,0,0),v3(e*.8+.06,0,0),.212,5,.014,F_.sehne)}
  const seil=new Form;seil.rohr([v3(0,0,0),v3(0,-PE.seil*.5,.004),v3(0,-PE.seil+.16,0)],.0135,F_.sehne,4,{seg:6,sub:4,uv:.1});
  const mach=q=>{const m=this.eigen(teil(q,this.mat,0,1,3));m.rotation.order='YXZ';m.matrixAutoUpdate=false;this.S.K.S.add(m);return m};
  this.peA=[-.8,.8].map(e=>um(e,H-.02,c));this.peM=um(0,H-.02,c);this.peS=s;this.teile.pendelT=[mach(b),mach(seil),mach(seil)];this.stellePendel(w.pe>0||w.pe===undefined?-PE.an:null)},
 // q: Winkel, null: das Seil ist gerissen, der Stamm liegt
 stellePendel(q){const T_=this.teile.pendelT;if(!T_)return;this.peQ=q;const[b,...L]=T_,y=this.p.tor,s=this.peS;
  if(q===null){const o=this.peM;b.position.set(o.x+s.x*.3,this.h(o.x,o.z)+.19,o.z+s.z*.3);b.rotation.set(0,y+.25,0);L.forEach((m,i)=>{m.position.copy(this.peA[i]);m.rotation.set(0,y,0);m.scale.y=.35+.2*i})}
  else{const k=sin(q)*PE.seil;b.position.set(this.peM.x+s.x*k,this.peM.y-cos(q)*PE.seil,this.peM.z+s.z*k);b.rotation.set(0,y,0);L.forEach((m,i)=>{m.position.copy(this.peA[i]);m.rotation.set(0,y,q);m.scale.y=1})}
  for(const m of T_)m.updateMatrix()},

 // ---- Zugbruecke ----
 bruecke(w){
  this.fort('brueckeF');this.fort('brueckeT');if(!w.hat.bruecke||!w.hat.tor)return;const p=this.p,{um,s,v}=achsen(this.h,p,p.tor),f=new Form,g=new Form,Rr=zufall(311),n=8,B=BR.halb,L=BR.lang;
  for(let i=0;i<n;i++){const x=-B+2*B*(i+.5)/n,l=L-.10*Rr();f.rohr([v3(x,0,.02),v3(x+.01,.006,l*.5),v3(x,0,l)],[.168,.172,.160].map(r=>r*.99),i%3?HELL:RINDE,i%2?RI:RI2,{seg:10,sub:3,uv:.45,flach:.44,rau:.05})}
  for(const z of[.30,1.55,2.95,L-.30]){f.rohr([v3(-B-.10,-.115,z),v3(0,-.12,z),v3(B+.10,-.115,z)],[.064,.070,.062],[.95,.75,.60],RI,{seg:8,sub:2,uv:.25});for(let i=0;i<n;i++){const x=-B+2*B*(i+.5)/n;f.wickel(v3(x-.05,-.03,z-.03),v3(x+.05,-.03,z+.03),.118,2,.009,F_.sehne)}}
  // Gelenk: Rundholz in zwei Gabeln, Auflager auf der anderen Seite
  for(const e of[-1,1]){g.rohr([um(e*(B+.22),-.3,BR.ab),um(e*(B+.22),.10,BR.ab)],[.085,.075],HELL,RI,{seg:8,sub:1,uv:.2});g.wickel(um(e*(R.TOR+.17),3.36,0),um(e*(R.TOR+.17),3.50,0),.158,4,.014,F_.sehne)}
  g.rohr([um(-B-.34,.03,BR.ab),um(B+.34,.03,BR.ab)],[.066,.062],[.95,.75,.60],RI2,{seg:9,sub:2,uv:.3});g.rohr([um(-B-.25,.00,BR.ab+L-.12),um(B+.25,.00,BR.ab+L-.12)],[.100,.092],HELL,RI,{seg:9,sub:2,uv:.3});
  const seil=new Form;seil.rohr([v3(0,0,0),v3(0,0,.5),v3(0,0,1)],.017,F_.sehne,4,{seg:6,sub:1,uv:.1});
  const M=this.eigen(teil(g,this.mat,0,1,3));this.teile.brueckeF=[M];this.g.add(M);
  const mach=q=>{const m=this.eigen(teil(q,this.mat,0,1,3));m.rotation.order='YXZ';m.matrixAutoUpdate=false;this.S.K.S.add(m);return m};
  this.brO=um(0,.085,BR.ab);const E=um(0,.085,BR.ab+L);this.brA=Math.atan2(E.y-this.brO.y,L);this.brP=[-1,1].map(e=>um(e*(R.TOR+.05),3.42,.10));this.teile.brueckeT=[mach(f),mach(seil),mach(seil)];this.stelleBruecke(this.brQ??(w.bo?1:0),w.b===0)},
 // q: 0 unten, 1 oben; kaputt: ohne Seile, schief
 stelleBruecke(q,kaputt=false){const T_=this.teile.brueckeT;if(!T_)return;this.brQ=q;const[b,...L]=T_,a=this.brA+(PI*.485-this.brA)*q;b.position.copy(this.brO);b.rotation.set(-a,this.p.tor,kaputt?.05:0);b.updateMatrix();
  L.forEach((m,i)=>{m.visible=!kaputt;if(kaputt)return;const A=this.brP[i],E=_v.set((i?1:-1)*(BR.halb-.02),.02,BR.lang-.30).applyMatrix4(b.matrix);m.position.copy(A);_w.copy(E).sub(A);const l=_w.length();m.quaternion.setFromUnitVectors(VORN,_w.normalize());m.scale.set(1,1,l);m.updateMatrix()})},

 // ---- Wasser im Graben: je Abschnitt eine ebene Flaeche, am Hang mit kleinen Wehren aus Flechtwerk dazwischen ----
 wasser(w){
  this.fort('nass');const B=w.hat.wassergraben&&R.grabenBogen(this.p,w);if(!B)return;const p=this.p,R_=p.r+R.GRABEN.ab,b=R.GRABEN.b*.95,lang=(B[1]-B[0])*R_,n=max(3,Math.round(lang/3)),P=[],I=[],f=new Form;let holz=0;const Y=[];
  for(let i=0;i<n;i++){let y=1e9;for(let k=0;k<=4;k++)for(const q of[-b,b]){const[x,z]=R.punkt(p,p.tor+B[0]+(i+k/4)/n*(B[1]-B[0]),R_+q);y=min(y,this.h(x,z))}Y.push(y-.23)}
  for(let i=0,a=0;i<=n;i++){if(i<n&&max(...Y.slice(a,i+1))-min(...Y.slice(a,i+1))<.15)continue;Y.fill(min(...Y.slice(a,i)),a,i);a=i}
  const E=[];
  for(let i=0;i<n;i++){const s=P.length/3;for(let k=0;k<=4;k++)for(const q of[-b,0,b]){const[x,z]=R.punkt(p,p.tor+B[0]+(i+k/4)/n*(B[1]-B[0]),R_+q);P.push(x,Y[i],z);E.push((p.x-x)/R_,(p.z-z)/R_,q)}for(let k=0;k<4;k++)for(let j=0;j<2;j++){const e=s+k*3+j;I.push(e,e+3,e+1,e+1,e+3,e+4)}
   const o=Y[(i+1)%n];if(i===n-1&&!w.hat.bruecke||abs(o-Y[i])<.09)continue;// Wehr
   const a=p.tor+B[0]+(i+1)/n*(B[1]-B[0]),hoch=max(o,Y[i])+.07,tief=min(o,Y[i])-.35;holz=1;for(let j=0;j<=6;j++){const[x,z]=R.punkt(p,a,R_-b+2*b*j/6);f.rohr([v3(x,tief,z),v3(x,hoch+.10*wurf(i,j),z)],[.030,.024],HELL,RI,{seg:6,sub:1,uv:.2})}
   for(let y=max(tief,hoch-.42),k=0;y<hoch;y+=.062,k++)f.rohr(Array.from({length:7},(_,j)=>{const[x,z]=R.punkt(p,a+((j+k)%2?.035:-.035)/R_,R_-b+2*b*j/6);return v3(x,y+.01*wurf(k,j),z)}),.023,[.80,.62,.46],RI2,{seg:5,sub:1,uv:.2,deckel:0})}
  const G=new T.BufferGeometry;G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('ein',new T.Float32BufferAttribute(E,3));G.setIndex(I);G.boundingSphere=this.kugel;const M=lagen(new T.Mesh(G,wasser()),0);M.renderOrder=8;M.castShadow=false;this.teile.nass=[this.eigen(M)];this.g.add(M);
  if(holz){const H=this.eigen(teil(f,this.mat,0,1,3));this.teile.nass.push(H);this.g.add(H)}},

 // ---- Rollstaemme: unter der Krone der Palisade in Seilschlingen, zwei Lager zu je drei ----
 rollen(w){
  this.fort('rolle');this.fort('rolleT');if(!w.hat.rollen)return;const p=this.p,f=new Form;this.teile.rolleT=[];
  rollOrte(p).forEach((a,k)=>{if(!R.gang(w,R.abschnitt(p,...R.punkt(p,a,p.r))))return;const{um}=achsen(this.h,p,a),da=vorrat(w,k);
   for(const e of[-.85,.85]){f.rohr([um(e,2.62,-.16),um(e,2.66,.10),um(e,2.60,.30)],[.052,.050,.040],HELL,RI,{seg:7,sub:2,uv:.2});if(da)f.rohr([um(e,2.62,.24),um(e,2.0,.50),um(e,1.62,.34),um(e,1.72,.14)],.013,F_.sehne,4,{seg:5,sub:5});else f.rohr([um(e,2.62,.26),um(e,2.1,.27),um(e,1.9,.24)],.013,F_.sehne,4,{seg:5,sub:3})}
   for(let j=0;j<da;j++){const m=this.eigen(this.stamm(j+k*3));const o=um(0,1.86+j*.305,.33);m.position.copy(o);m.rotation.set(0,a,0);m.updateMatrix();m.userData.k=k;this.teile.rolleT.push(m);this.g.add(m)}});
  const M=this.eigen(teil(f,this.mat,0,1,3));this.teile.rolle=[M];this.g.add(M)},
 // ein Stamm laengs x
 stamm(k){const f=new Form,L=RO.halb;f.rohr([v3(-L,0,0),v3(-L*.3,.01,.005),v3(L*.35,-.008,0),v3(L,0,0)],[RO.r,RO.r*1.06,RO.r*1.02,RO.r*.94],RINDE,k%2?RI:RI2,{seg:12,sub:4,uv:.45,rau:.06});for(const e of[-1,1])f.rohr([v3(e*L*.995,0,0),v3(e*(L+.004),0,0)],[RO.r*.93,.01],[.50,.36,.21],0,{seg:12,sub:1});const m=teil(f,this.mat,0,1,3);m.rotation.order='YXZ';m.matrixAutoUpdate=false;return m}});
const _v=new T.Vector3,_w=new T.Vector3,VORN=new T.Vector3(0,0,1);

// ---------- Was sie tun ----------
let LOS=[];// rollende und liegende Staemme
const ton=(S,n,v,p,ers,r=1)=>{const t=S.ton;if(t.hat?.(n)||t.hat?.(n+'0'))t.spiel(n,v,p);else t.spiel(ers,v,p,r)};
const trifft=(k,n,x,z,h,S)=>{k.schaden(n,'baum',null);S.ton.spiel('treffer_fleisch',.8,k.p,.8);if(!k.tot&&k.stoss)k.stoss(x,z,h)};
// Die Lage der Bruecke (w.bo) rechnet jeder Mitspieler fuer sich. Als gewoehnlicher Wert ginge sie in den gemeinsamen Stand, und zwei Rechner stellten sie einander immer wieder um
const stelleBo=(w,v)=>Object.defineProperty(w,'bo',{value:v,writable:true,configurable:true,enumerable:false});
// s: Ring; H: {S,J,W,feind(k),mein,sperrt,rechnet,nacht,freund(r) ist jemand von uns naeher als r am Tor,meldung(k,wie),sichern,haende}
export function takt(s,dt,H){
 const{p,w}=s,{S,J}=H,h=w.hat;if(!(h.schnur||h.pendel||h.bruecke||h.rollen))return;
 if((s.waT=(s.waT||0)-dt)<0){s.waT=.15;const c=S.K.C.position;s.waN=hypot(c.x-p.x,c.z-p.z)<260;s.waF=s.waN?S.kaempfer.filter(k=>H.feind(k)&&!k.tot&&hypot(k.p.x-p.x,k.p.z-p.z)<p.r+62):[]}
 if(h.bruecke&&Object.prototype.propertyIsEnumerable.call(w,'bo'))stelleBo(w,w.bo?1:0);
 if(!s.waN){if(w.bo){stelleBo(w,0);s.brQ=0}s.roA=null;return}
 const F=s.waF,f=s.f;
 // Schnur: meldet den ersten, der darueber laeuft; danach ist sie ein Stueck weit zerrissen
 if(h.schnur&&(w.sn??1)>.05&&(s.snP=(s.snP||0)-dt)<0){const r=SNR(p,s.aussen),k=F.find(k=>abs(R.abstand(p,k.p.x,k.p.z)-r)<.8);if(k){s.snP=25;ton(S,'klapperschnur',.95,k.p,'treffer_knochen',1.3);if(H.rechnet){w.sn=max(0,(w.sn??1)-.34);f?.zeige(w)}if(H.mein)H.meldung('schnur','gefahr')}
  else if(H.mein)for(const q of S.tiere)if(!q.tot&&q.v>.4&&(q.w?.wut||0)>.5&&abs(R.abstand(p,q.p.x,q.p.z)-r)<.6){s.snP=40;ton(S,'klapperschnur',.8,q.p,'treffer_knochen',1.3);H.meldung('schnurTier','gefahr');break}}
 // Zugbruecke: hoch, sobald Feinde kommen, und nachts, solange niemand von uns hinueber will
 if(h.bruecke&&h.tor){const da=(w.b??1)>0,weg=F.length>0||H.nacht,will=s.soll>0||s.auf>.05||(F.length?H.freund(5.2)&&s.hand:H.freund(11)),soll=da&&weg&&!will?1:0,alt=s.brQ??(s.brQ=w.bo?1:0),faellt=!da&&alt>0;
  if(soll!==s.brS){if(s.brS!==undefined&&(soll||da)){const[x,z]=R.punkt(p,p.tor,p.r+1);ton(S,'bruecke_zieht',.8,_v.set(x,p.y+1,z),'knacks',.6)}s.brS=soll}
  const q=s.brQ=kl(alt+(soll>alt?dt/3.4:soll<alt?-dt/(faellt?.7:2.2):0),0,1),bo=q>.35?1:0;if(bo!==(w.bo||0))stelleBo(w,bo);
  if(q!==alt||faellt){f?.stelleBruecke(q,!da);if(q===0&&alt>0){const[x,z]=R.punkt(p,p.tor,p.r+4.6);ton(S,'bruecke_faellt',faellt?1:.55,_v.set(x,S.W.boden(x,z),z),'sturz_gross',.8);S.P.staub(x,S.W.boden(x,z)+.1,z,faellt?2:.8);if(faellt&&H.mein)H.meldung('brueckeBruch','boese')}}
  else if(!da!==!!s.brK){s.brK=!da;f?.stelleBruecke(q,!da)}}
 if(h.pendel&&h.tor)pendel(s,dt,H,F);
 // Rollstaemme: Unsere Leute loesen sie, sobald sich unten zwei draengen
 if(h.rollen){/* bei einem Mitspieler geloest: auch hier rollen lassen */const A=s.roA??=[0,0],B=s.roW??=[0,0];for(const k of[0,1]){const n=vorrat(w,k);if(B[k]>0){B[k]=n>0?B[k]-dt:0;if(n>0&&B[k]<=0)f?.zeige(w);A[k]=0;continue}if(A[k]>0&&n<=0)rollt(s,k,H,A[k]);A[k]=n}}
 if(h.rollen&&H.rechnet&&H.haende&&(s.roT=(s.roT||0)-dt)<0){s.roT=.5;rollOrte(p).forEach((a,k)=>{if(!voll(s,k))return;const n=F.filter(q=>{const[x,c]=lage(p,a,q.p.x,q.p.z);return abs(x)<1.7&&c>.3&&c<4.2&&q.p.y<S.W.hoehe(q.p.x,q.p.z)+1}).length;if(n>=2){s.roT=3;loese(s,k,H)}})}}
function pendel(s,dt,H,F){
 const{p,w}=s,{S,J}=H,f=s.f,ganz=(w.pe??1)>.02;s.peZ??='bereit';
 const inZone=q=>{const[x,c]=lage(p,p.tor,q.p.x,q.p.z);return abs(c-PE.ab)<.95&&abs(x)<1.9?x:null};
 if(!ganz){if(s.peZ!=='liegt'){s.peZ='liegt';f?.stellePendel(null)}return}if(s.peZ==='liegt'){s.peZ='spannt';s.peW=0;s.peT=0}
 const ich=H.sperrt&&J.an&&J.leben>0?[J]:[];
 if(s.peZ==='bereit'){if(s.peA!==f){s.peA=f;f?.stellePendel(-PE.an)}if([...F,...ich].some(q=>inZone(q)!==null)){s.peZ='schwingt';s.peW=-PE.an;s.peV=0;s.peT=0;s.peH=new Set;const[x,z]=R.punkt(p,p.tor,p.r+PE.ab);ton(S,'stamm_pendelt',1,_v.set(x,p.y+1.5,z),'schwung',.45)}return}
 s.peT+=dt;
 if(s.peZ==='schwingt'){const n=max(1,Math.ceil(dt/.012)),e=dt/n;for(let i=0;i<n;i++){s.peV+=(-9.81/PE.seil*sin(s.peW)*1.5-s.peV*.34)*e;s.peW+=s.peV*e}
  const X=sin(s.peW)*PE.seil,y=PE.hoch-cos(s.peW)*PE.seil;if(abs(s.peV)>.75&&y<2.3)for(const q of[...F,...ich]){if(s.peH.has(q)||q.tot)continue;const[x,c]=lage(p,p.tor,q.p.x,q.p.z);if(abs(c-PE.ab)>.72||abs(x-X)>1.55)continue;s.peH.add(q);const k=kl(abs(s.peV)/1.9,.3,1.1),sx=cos(p.tor)*Math.sign(s.peV),sz=-sin(p.tor)*Math.sign(s.peV);
   if(q===J)J.schaden(34*k,'baum');else if(H.rechnet){trifft(q,PE.schaden*k*zf(.85,1.15),sx*3.6*k,sz*3.6*k,2.6,S);w.pe=max(0,(w.pe??1)-.055)}else S.ton.spiel('treffer_fleisch',.8,q.p,.8);S.P.staub(q.p.x,q.p.y+.2,q.p.z,.8);s.peV*=.86}
  f?.stellePendel(s.peW);if(s.peT>6&&abs(s.peV)<.25&&abs(s.peW)<.12){s.peZ='ruht';s.peT=0}return}
 // wieder hochziehen: nur, wenn jemand von uns da ist
 if(s.peZ==='ruht'){if(s.peT>PE.pause-9&&H.haende){s.peZ='spannt';s.peT=0;s.peW=0}return}
 const q=kl(s.peT/3.2,0,1),v=q*q*(3-2*q);f?.stellePendel(-PE.an*v);if(q>=1){s.peZ='bereit';S.ton.spiel('knacks',.5,_v.set(...R.punkt(p,p.tor,p.r+2).flatMap((x,i)=>i?[p.y+3,x]:[x])),.7)}}
// Liegt im Lager k noch etwas?
export const voll=(s,k)=>!!s.w.hat.rollen&&!(s.roW?.[k]>0)&&R.gang(s.w,R.abschnitt(s.p,...R.punkt(s.p,rollOrte(s.p)[k],s.p.r)))&&vorrat(s.w,k)>0;
export function loese(s,k,H){
 if(!voll(s,k))return false;const{w}=s,n=vorrat(w,k);rollt(s,k,H,n);(s.roA??=[0,0])[k]=0;
 // Den Vorrat fuehrt, wer den Ring rechnet. Der Gast laesst hier schon rollen und bittet ihn darum; bis die Antwort da ist, gilt das Lager als leer
 if(H.rechnet||!H.S.mitKampf){w[k?'rp':'ro']=0;s.f?.zeige(w)}else{(s.roW??=[0,0])[k]=5;H.S.mitKampf.rollen(s.id,k)}
 return true}
function rollt(s,k,H,n){
 const{p,f}=s,{S}=H,a=rollOrte(p)[k];
 const links=f?.teile.rolleT?.filter(m=>m.userData.k===k)||[];
 const{um}=achsen((x,z)=>S.W.boden(x,z),p,a);for(let j=0;j<n;j++){const m=f?.stamm(j+k*3);if(m){S.K.S.add(m)}const o=links[j]?.position||um(0,1.86+j*.3,.33);if(links[j])links[j].visible=false;LOS.push({m,a,s,x:0,d:.33,y:o.y,v:.5+.25*j,vy:0,t:-.16*j,w:0,dreh:0,H:new Set,rechnet:H.rechnet,da:H})}
 const[x,z]=R.punkt(p,a,p.r+1);ton(S,'stamm_rollt',1,_v.set(x,p.y+1,z),'sturz_gross',.9)}
// Alle losen Staemme, unabhaengig vom Ring
export function rolle(dt,S,feinde){
 for(let i=0;i<LOS.length;i++){const q=LOS[i],{p,w}=q.s;q.t+=dt;if(q.t<0){stelle(q,S);continue}
  if(!q.ruht){const n=max(1,Math.ceil(dt/.016)),e=dt/n;for(let j=0;j<n;j++){const[x,z]=R.punkt(p,q.a,p.r+q.d),[x1,z1]=R.punkt(p,q.a,p.r+q.d+.4),g=S.W.hoehe(x,z)+RO.r,auf=q.y<=g+.01;
    if(!auf){q.vy-=9.81*e;q.y+=q.vy*e;if(q.y<g){if(q.vy<-2.5&&!q.laut){q.laut=1;S.ton.spiel('sturz_gross',.5,_v.set(x,g,z),1.1);S.P.staub(x,g-RO.r,z,1)}q.v+=kl(-q.vy*.55,0,3);q.vy*=-.18;q.y=g;if(abs(q.vy)<.5)q.vy=0}}else q.y=g+min(0,q.vy);
    if(auf||q.y<g+.3){const st=(S.W.hoehe(x1,z1)-S.W.hoehe(x,z))/.4;q.v+=(-9.81*.62*kl(st,-1,1)-.42)*e}
    if(q.v<=.05&&q.y<=g+.02){q.v=0;q.ruht=1;q.t=0;break}q.d+=q.v*e;q.w+=q.v*e/RO.r;
    // gegen einen Baum
    S.W.stamm(x1,z1,1.5,(u,v,r)=>{const[a,c]=lage(p,q.a,u,v);if(abs(a-q.x)<RO.halb&&c>q.d&&c-q.d<r+RO.r){q.v*=-.15;if(q.v>-.1)q.ruht=1}})}
   if(q.v>.9)for(const k of feinde(q.s)){if(q.H.has(k)||k.tot)continue;const[x,c]=lage(p,q.a,k.p.x,k.p.z);if(abs(x-q.x)>RO.halb+.2||abs(c-q.d)>.5||abs(k.p.y+.2-q.y)>1.5)continue;q.H.add(k);if(q.rechnet)trifft(k,RO.schaden*kl(q.v/2.4,.5,1.6)*zf(.85,1.15),sin(q.a)*2.4,cos(q.a)*2.4,2.2,S);q.v*=.82}
   if(q.d>16)q.ruht=1}
  stelle(q,S);if(q.ruht&&q.t>45){q.m?.removeFromParent();q.m?.geometry.dispose();LOS.splice(i--,1)}}}
function stelle(q,S){if(!q.m)return;const[x,z]=R.punkt(q.s.p,q.a,q.s.p.r+q.d);q.m.position.set(x,q.y,z);q.m.rotation.set(q.w,q.a,0);q.m.updateMatrix()}
export function raeume(s){LOS=LOS.filter(q=>{if(s&&q.s!==s)return true;q.m?.removeFromParent();q.m?.geometry.dispose();return false})}
// Was der Spieler hier tun kann: vom Wehrgang aus die Staemme loesen
export function tun(s,p,H,tx){if(!s.w.hat.rollen||R.abstand(s.p,p.x,p.z)>s.p.r)return null;for(const k of[0,1]){const[x,c]=lage(s.p,rollOrte(s.p)[k],p.x,p.z);if(abs(x)<1.9&&c>-2.4&&voll(s,k)&&(s.waF||[]).some(q=>{const[a,b]=lage(s.p,rollOrte(s.p)[k],q.p.x,q.p.z);return abs(a)<7&&b<16}))return{art:'rollen'+k,rang:7,halten:.45,text:tx('tun.rollen'),tu:()=>loese(s,k,H)}}return null}
const S_=d=>`<svg class="bild" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const BILDER={
 schnur:S_('<path d="M3 21V7M21 21V7M3 9c5 5 13 5 18 0M7.500 11.800v4M12 12.800v5M16.500 11.800v4"/><path d="M6.700 16h1.600M11.200 18h1.600M15.700 16h1.600"/>'),
 pendel:S_('<path d="M2 22 5 3l3 19M16 22l3-19 3 19M3 4h18M8 4l-1 9M16 4l-1 9"/><rect x="4.500" y="13" width="13" height="3.600" rx="1.700"/>'),
 bruecke:S_('<path d="M4 21V3M4 4l15 8M4 18 19.500 12.500M4 20.500l16-5.800M8 16.600v2.500M12 15.100v2.500M16 13.700v2.400M1 22h6M18 22h5"/>'),
 wassergraben:S_('<path d="M1 7h4l3 12h8l3-12h4M6.500 12c1.800-1.300 3.700 1.300 5.500 0s3.700 1.300 5.500 0M7.300 15.500c1.500-1 3.100 1 4.700 0s3.200 1 4.700 0"/>'),
 rollen:S_('<path d="M3 22V3M3 6h6M9 6v3"/><circle cx="12.500" cy="18.500" r="3"/><circle cx="19" cy="18.500" r="3"/><circle cx="15.800" cy="13" r="3"/><path d="M6 11c3-2 5-2 7 0"/>')};
