// Landmarken der Wueste (V23), aus Formeln gebaut: Termitenhuegel, Felsnadeln, versteinerte Staemme, grosse Gerippe. Sie tragen den Sandstein der Felsboegen (Lage 18) und laufen in den Listen
// der Wuestenfelsen mit (wuestenland.js). Immer dieselben Formen, damit zu mehreren jeder dasselbe sieht. Masse in Metern, unten bei 0
import * as T from 'three';import {zufall} from './form.js';import {gerippeForm} from './gerippe.js';
const PI=Math.PI,mi=(a,b,t)=>a+(b-a)*t,kl=(x,a,b)=>Math.max(a,Math.min(b,x)),sm=(a,b,x)=>{const t=kl((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const h3=(x,y,z,s)=>{let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(z|0,1274126177)+Math.imul(s|0,974711)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
const rau=(x,y,z,s)=>{const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),g=t=>t*t*(3-2*t),u=g(x-i),v=g(y-j),w=g(z-k),e=(a,b,c)=>h3(i+a,j+b,k+c,s);return mi(mi(mi(e(0,0,0),e(1,0,0),u),mi(e(0,1,0),e(1,1,0),u),v),mi(mi(e(0,0,1),e(1,0,1),u),mi(e(0,1,1),e(1,1,1),u),v),w)*2-1};
// Netze sammeln; Dreiecke zeigen am Ende sicher nach aussen
class Netz{constructor(){this.p=[];this.u=[];this.i=[]}
 // f(a,v) -> [x,y,z]; a laeuft einmal herum
 huelle(f,nu,nv,ku=1,kv=1){const s=this.p.length/3;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){this.p.push(...f(i===nu?0:i/nu*2*PI,j/nv));this.u.push(i/nu*ku,j/nv*kv)}const w=nu+1;for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=s+j*w+i;this.i.push(a,a+w,a+1,a+1,a+w,a+w+1)}return this}
 geo(){const g=new T.BufferGeometry,n=this.p.length/3;g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));g.setIndex(this.i);g.computeVertexNormals();
  /* an der Naht liegen zwei Ecken am selben Ort: gleiche Normale */const N=g.attributes.normal.array,m=new Map;for(let i=0;i<n;i++){const k=[0,1,2].map(q=>Math.round(this.p[i*3+q]*2e3)).join();const e=m.get(k);if(e)e.push(i);else m.set(k,[i])}for(const e of m.values())if(e.length>1){const s=[0,0,0];for(const i of e)for(let q=0;q<3;q++)s[q]+=N[i*3+q];const l=Math.hypot(...s)||1;for(const i of e)for(let q=0;q<3;q++)N[i*3+q]=s[q]/l}
  g.computeBoundingSphere();return g}}
const stufen=(bau,L)=>L.map(([a,b])=>bau(a,b).geo());
// Termitenhuegel: gerippter Kegel mit ein bis drei Spitzen, unten weggewaschener Lehm
function termit(s){const R=zufall(s*71+5),H=1.5+R()*1.1,B=.62+R()*.25,n=4+R()*3|0,ph=R()*6,sp=Array.from({length:1+R()*2.6|0},()=>[R()*6.28,.30+R()*.25,.55+.3*R()]);
 return{h:H,lod:stufen((a,b)=>new Netz().huelle((w,v)=>{let y=v*H,r=B*(.10+.90*Math.pow(1-v,.75))*(1+.24*Math.cos(w*n+ph+v*1.3)*(1-v*.6));/* Nebenspitzen */let x=Math.cos(w)*r,z=Math.sin(w)*r;for(const[q,o,h]of sp){const k=Math.max(0,Math.cos(w-q))**6*sm(.08,.30,v)*sm(.9,.42,v);x+=Math.cos(q)*o*B*k*.9;z+=Math.sin(q)*o*B*k*.9;y+=k*h*H*.20}
   const k=sm(.12,.0,v);x*=1+.16*k;z*=1+.16*k;const d=.085*rau(x*3.1,y*3.1,z*3.1,s)+.035*rau(x*8,y*8,z*8,s+1);return[x*(1+d/Math.max(r,.12)*.9),y-.12+d*.5*v,z*(1+d/Math.max(r,.12)*.9)]},a,b,2.2,1.4),[[30,22],[16,12],[9,6]])}}
// Felsnadel: kantig, in Baenken, oben oft eine haertere Kappe
function nadel(s){const R=zufall(s*131+9),H=7.5+R()*4,B=1.15+R()*.35,P=Array.from({length:6},(_,i)=>[i/6*6.283+(R()-.5)*.6,.80+R()*.35]),neig=(R()-.5)*.16,kappe=R()<.6;
 return{h:H,lod:stufen((a,b)=>new Netz().huelle((w,v)=>{const y=v*H;const c=Math.cos(w),n=Math.sin(w);/* Kanten abgerundet und in der Hoehe verdreht, sonst wirkt sie gemauert */let e=Math.exp(-9*1.5);for(const[q,d]of P){const k=Math.cos(w-q-v*.5-.35*rau(1.7,y*.22,q,s+8));if(k>.2)e+=Math.exp(-9*d/k)}let r=-Math.log(e)/9*B;const f=y*.50+1.5*rau(0,y*.42,0,s)+.42*rau(c*.8,y*.25,n*.8,s+11),t=f-Math.floor(f);r*=mi(1.10,.60,Math.pow(v,1.5))*(1-.13*sm(.62,.97,t)*(.35+.65*sm(-.5,.4,rau(c*1.3,y*.3,n*1.3,s+6)))+.17*rau(c*.9,y*.33,n*.9,s+5)+.06*rau(c*2.4,y*1.1,n*2.4,s+3));if(kappe)r*=1+.38*sm(.85,.90,v);r*=1+.26*sm(.07,0,v);r*=Math.sqrt(1-Math.pow(sm(.93,1,v),2)*.9999);
   const ox=.42*rau(3.1,y*.24,0,s+12)*sm(0,.25,v),oz=.42*rau(0,y*.24,7.7,s+13)*sm(0,.25,v);r*=1+.12*rau(c*1.7+4,y*.7,n*1.7,s+14);
   return[Math.cos(w)*r+neig*y+ox,y-.5+.16*rau(Math.cos(w)*1.6,v*9,Math.sin(w)*1.6,s+4),Math.sin(w)*r+oz]},a,b,2.6,H/3),[[34,56],[18,26],[10,12]])}}
// versteinerter Stamm: liegt, in Trommeln zerbrochen, die Bruchflaechen glatt
function stamm(s){const R=zufall(s*97+3),T_=[];let z=0;const r0=.26+R()*.12;for(let i=0,n=3+R()*3|0;i<n;i++){const l=.5+R()*1.15;T_.push([z,l,(R()-.5)*.16,(R()-.5)*.10,r0*(1-i*.05)]);z+=l+.03+R()*R()*.35}
 return{h:r0*2,lod:stufen((a,b)=>{const N=new Netz;for(const[z0,l,x,dreh,r]of T_)N.huelle((w,v)=>{const e=v<.08?v/.08:v>.92?(1-v)/.08:1,q=v<.08?0:v>.92?1:(v-.08)/.84,k=r*Math.min(1,e*1.001)*(1+.022*Math.cos(w*11+s+q*.6)+.11*rau(Math.cos(w)*1.3,(q*l+z0)*1.1,Math.sin(w)*1.3,s)+.05*rau(Math.cos(w)*4,(q*l+z0)*3,Math.sin(w)*4,s+1)),zz=z0+q*l-z/2+.02*rau(Math.cos(w)*2,z0,Math.sin(w)*2,s+2);return[-Math.cos(w)*k+x+dreh*(q-.5)*l,Math.sin(w)*k+r*.62,zz]},a,b,1.1,l/1.6);return N},[[30,16],[20,10],[10,6]])}}
// grobe Stufe: Ecken, die im selben Wuerfel liegen, fallen zusammen
function grob(g,e){const p=g.attributes.position.array,n=g.attributes.normal.array,u=g.attributes.uv.array,I=g.index.array,m=new Map,P=[],N=[],U=[],Z=[],w=i=>{const k=[0,1,2].map(q=>Math.round(p[i*3+q]/e)).join();let z=m.get(k);if(z===undefined){z=Z.length;m.set(k,z);Z.push(0);P.push(0,0,0);N.push(0,0,0);U.push(u[i*2],u[i*2+1])}return z},W=new Int32Array(p.length/3);
 for(let i=0;i<W.length;i++){const z=W[i]=w(i);Z[z]++;for(let q=0;q<3;q++){P[z*3+q]+=p[i*3+q];N[z*3+q]+=n[i*3+q]}}for(let z=0;z<Z.length;z++){const l=Math.hypot(N[z*3],N[z*3+1],N[z*3+2])||1;for(let q=0;q<3;q++){P[z*3+q]/=Z[z];N[z*3+q]/=l}}
 const J=[],da=new Set;for(let k=0;k<I.length;k+=3){const[a,b,c]=[W[I[k]],W[I[k+1]],W[I[k+2]]];if(a===b||b===c||a===c)continue;const s=[a,b,c].sort((x,y)=>x-y).join();if(da.has(s))continue;da.add(s);J.push(a,b,c)}
 const h=new T.BufferGeometry;h.setAttribute('position',new T.Float32BufferAttribute(P,3));h.setAttribute('uv',new T.Float32BufferAttribute(U,2));h.setAttribute('normal',new T.Float32BufferAttribute(N,3));h.setIndex(J);h.computeBoundingSphere();return h}
// grosse Gerippe, halb verweht
function gerippe(art,s,gr){const f=gerippeForm(art,s),N=new Netz;N.p=Array.from(f.p,x=>x*gr);N.u=Array.from(f.u,x=>x*.6);N.i=Array.from(f.i);let d=0;const n=f.n;const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(N.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(N.u,2));g.setAttribute('normal',new T.Float32BufferAttribute(Array.from(n),3));
 /* zeigen die Dreiecke gegen ihre Normalen? dann drehen */const P=N.p,I=N.i;for(let k=0;k<I.length;k+=3){const[a,b,c]=[I[k]*3,I[k+1]*3,I[k+2]*3],u=[0,1,2].map(q=>P[b+q]-P[a+q]),v=[0,1,2].map(q=>P[c+q]-P[a+q]);d+=(u[1]*v[2]-u[2]*v[1])*n[a]+(u[2]*v[0]-u[0]*v[2])*n[a+1]+(u[0]*v[1]-u[1]*v[0])*n[a+2]}if(d<0)for(let k=0;k<I.length;k+=3){const t=I[k+1];I[k+1]=I[k+2];I[k+2]=t}
 g.setIndex(I);g.computeBoundingSphere();return{h:gr*.5,lod:[g,grob(g,.018*gr),grob(g,.046*gr)]}}
export const DINGE={wtermit0:()=>termit(1),wtermit1:()=>termit(2),wtermit2:()=>termit(3),wnadel0:()=>nadel(1),wnadel1:()=>nadel(4),wnadel2:()=>nadel(7),wsteinholz0:()=>stamm(1),wsteinholz1:()=>stamm(2),wsteinholz2:()=>stamm(5),wgerippe0:()=>gerippe('mammut',3,2.9),wgerippe1:()=>gerippe('wisent',5,1.75),wgerippe2:()=>gerippe('wildesel',8,1.25)};
// so viele davon koennen zugleich im Bild stehen
export const PLATZ={wtermit:320,wnadel:90,wsteinholz:200,wgerippe:40};
// Masse vorab: die Kacheln rechnen damit, bevor die Koerper da sind
export const masse=()=>Object.fromEntries(Object.keys(DINGE).map(k=>[k,{s:1,schicht:18,h:1,lod:[]}]));
export function baue(k){const{h,lod}=DINGE[k]();return{s:1,schicht:18,h,lod}}
// ---------- Wo sie stehen: w(q,r) Zufall der Kachel, sonst die Werkzeuge aus wuestenland.js ----------
export function*verteile({L,x0,z0,KA,w,ort,frei,steil,setz,B,F,baum}){const fuss=(x,z,r,k='wturm0')=>F.push({k,x,z,y:L.hoeheR(x,z),r,sch:18,z0:.5,stumm:1}),drin=(x,z)=>x>=x0&&x<x0+KA&&z>=z0&&z<z0+KA;
 // Felsnadeln, zu einer bis vier, an Tafelbergen und in der Kiesebene
 for(let q=0;q<9;q++){const p=ort(q,20);if(!p||p.a>(p.fels>.1?.66:.38)||p.sand>.35||p.lehm>.5||p.gruen>.02||p.nass<4)continue;const n=1+p.b*3.6|0;for(let k=0;k<n;k++){const a=p.c*6.283+k*2.1,d=k?5+6*w(300+q*9+k,21):0,x=p.x+Math.cos(a)*d,z=p.z+Math.sin(a)*d,sc=(k?.42:.70)+.55*w(330+q*9+k,21);if(!drin(x,z)||!frei(x,z,2.2*sc)||steil(x,z,2)>.5)continue;setz('wnadel'+(w(360+q*9+k,21)*3|0),x,z,sc,w(390+q*9+k,21)*6.283,.35*sc,.25,1);fuss(x,z,1.75*sc);B.push([x,z,2.4*sc])}yield}
 // Termitenhuegel: auf festem Grund in Gruppen
 for(let q=0;q<7;q++){const p=ort(q,22);if(!p||p.a>.52||p.sand>.30||p.lehm>.55||p.fels>.12||p.gruen>.05)continue;const n=4+p.b*9|0;for(let k=0;k<n;k++){const a=k*2.4+p.c*6,d=Math.sqrt(k+.3)*(4.2+3*w(420+q*17+k,23)),x=p.x+Math.cos(a)*d,z=p.z+Math.sin(a)*d,sc=.45+.95*w(480+q*17+k,23)**1.6;if(!drin(x,z)||!frei(x,z,1.1*sc)||steil(x,z,1)>.5)continue;setz('wtermit'+(w(540+q*17+k,23)*3|0),x,z,sc,w(600+q*17+k,23)*6.283,.05,.3,1).hell=4;fuss(x,z,.72*sc,'wtermit0');B.push([x,z,1.1*sc])}yield}
 // versteinerter Wald: alle Staemme liegen ungefaehr in dieselbe Richtung, wie das Wasser sie einst ablegte
 {const p=ort(0,24);if(p&&p.a<.40&&p.sand<.4&&p.gruen<.02&&p.nass>3){const n=3+p.b*8|0,r0=p.c*3.14;for(let k=0;k<n;k++){const x=p.x+(w(660+k,25)-.5)*58,z=p.z+(w(680+k,25)-.5)*58,sc=.8+1.1*w(700+k,25)**2,r=r0+(w(720+k,25)-.5)*.5;if(!drin(x,z)||!frei(x,z,1.8*sc)||steil(x,z,2)>.35)continue;setz('wsteinholz'+(w(740+k,25)*3|0),x,z,sc,r,.10*sc,.9,1).hell=5+.4*w(750+k,25);for(const o of[-1.1,0,1.1])fuss(x+Math.sin(r)*o*sc,z+Math.cos(r)*o*sc,.34*sc,'wsteinholz0');B.push([x,z,1.8*sc])}yield}}
 // Toter Hain auf der Lehmpfanne: schwarze, ausgedoerrte Baeume, wo das Wasser einst stand
 for(let q=0;q<3;q++){const p=ort(q,32);if(!p||p.lehm<.42||p.gruen>.02||p.nass<4||p.a>.80)continue;const n=7+p.b*11|0;for(let k=0;k<n;k++){const a=k*2.4+p.c*6,d=Math.sqrt(k+.2)*(8.5+5*w(900+q*23+k,33)),x=p.x+Math.cos(a)*d,z=p.z+Math.sin(a)*d;if(!drin(x,z)||!frei(x,z,2)||L.rechne(x,z).h<.15||L.wu.E.lehm<.22)continue;if(w(990+q*23+k,33)<.24)setz('wtot0',x,z,1.5+1.1*w(1080+q*23+k,33),w(1170+q*23+k,33)*29,.05,.15,1);else baum('wtot1',x,z,1.5+1.5*w(1080+q*23+k,33),w(1170+q*23+k,33)*29,.16,.05)}yield}
 // Haine in der Kiesebene: einige Schirmbaeume dicht beieinander, Buesche darunter
 if(baum)for(let q=0;q<5;q++){const p=ort(q,34);if(!p||p.a>.56||p.sand>.34||p.lehm>.72||p.gruen>.05||p.fels>.3)continue;const n=3+p.b*6|0;for(let k=0;k<n;k++){const a=k*2.4+p.c*6,d=Math.sqrt(k+.15)*(6.5+3*w(1260+q*11+k,35)),x=p.x+Math.cos(a)*d,z=p.z+Math.sin(a)*d,sc=1.25+.95*w(1320+q*11+k,35);if(!drin(x,z)||!frei(x,z,2.6)||steil(x,z,1.5)>.55)continue;if(L.rechne(x,z).wu<.5)continue;baum('wschirm',x,z,sc,w(1380+q*11+k,35)*17,.15*sc,.05)}
  for(let k=0;k<12;k++){const a=w(1440+q*13+k,35)*6.283,d=3+17*Math.sqrt(w(1510+q*13+k,35)),x=p.x+Math.cos(a)*d,z=p.z+Math.sin(a)*d;if(!drin(x,z)||!frei(x,z,1.1)||L.rechne(x,z).wu<.5)continue;setz('wbusch'+(k&3),x,z,.7+.8*w(1580+q*13+k,35),k*41.3,.05,.8,1)}yield}
 // Blockfelder: ein grosser Brocken, darum seine Truemmer
 for(let q=0;q<5;q++){const p=ort(q,36);if(!p||p.a>.50||p.sand>.5||p.lehm>.6||p.gruen>.02)continue;const n=9+p.b*13|0,art=p.c*4|0;for(let k=0;k<n;k++){const a=k*2.4+p.c*9,g=k?.28+.85*w(1650+q*23+k,37)**2.4:1.3+1.1*p.b,d=k?1.6+Math.sqrt(k)*(2.1+2.4*w(1770+q*23+k,37)):0,x=p.x+Math.cos(a)*d,z=p.z+Math.sin(a)*d;if(!drin(x,z)||!frei(x,z,g*.8)||steil(x,z,1.5)>.7)continue;setz('wfels'+(k&&w(1890+q*23+k,37)<.25?k&3:art),x,z,g,w(2010+q*23+k,37)*6.283,(.2+.25*w(2130+q*23+k,37))*g,.7)}yield}
 // Duenentaeler: wo der Sand flach liegt, haelt sich Gestruepp, und der Wind legt Altes frei
 for(let q=0;q<90;q++){const p=ort(q,38);if(!p||p.sand<.42||p.gruen>.03)continue;const st=steil(p.x,p.z,5);if(st>.30||!frei(p.x,p.z,1.6))continue;const t=p.a;
  if(t<.62)for(let k=0,n=1+p.b*3.4|0;k<n;k++){const x=p.x+Math.cos(k*2.2+p.c*6)*k*1.9,z=p.z+Math.sin(k*2.2+p.c*6)*k*1.9;if(drin(x,z)&&frei(x,z,.9))setz('wbusch'+(w(2250+q*4+k,39)*4|0),x,z,.75+.95*w(2620+q*4+k,39),k*41.7+p.c*9,.16,.8,1)}
  else if(t<.72)setz('wtot'+(p.b<.6?0:1),p.x,p.z,1.5+1.3*p.c,p.b*39,.22,.25,1);
  else if(t<.84)setz('wfels'+(p.b*4|0),p.x,p.z,.5+1.5*p.c**2,p.b*29,.5*(.5+1.5*p.c**2),.7);
  else if(t<.90&&st<.2){const r=p.b*6.283,sc=.9+p.c;setz('wsteinholz'+(p.b*3|0),p.x,p.z,sc,r,.13*sc,.9,1).hell=5+.4*p.b;for(const o of[-1.1,0,1.1])fuss(p.x+Math.sin(r)*o*sc,p.z+Math.cos(r)*o*sc,.30*sc,'wsteinholz0');B.push([p.x,p.z,1.8*sc])}
  if((q&7)===7)yield}
 // Gerippe: je Kachel hoechstens eines, auch halb im Sand
 {const p=ort(1,26);if(p&&p.a<.34&&p.gruen<.05&&p.fels<.3&&frei(p.x,p.z,3.4)&&steil(p.x,p.z,2)<.32){const k=p.b<.30?0:p.b<.68?1:2,e=setz('wgerippe'+k,p.x,p.z,.9+.2*p.c,p.c*41,[.16,.10,.06][k]+(p.sand>.4?[.34,.18,.10][k]:0),.95,1);e.hell=3;B.push([p.x,p.z,3.4])}}
 // Steinkreis: einer auf rund zwanzig Kacheln
 {const p=ort(2,28);if(p&&p.a<.06&&p.sand<.3&&p.lehm<.6&&p.gruen<.02&&frei(p.x,p.z,8)&&steil(p.x,p.z,5)<.16&&p.x-7>x0&&p.x+7<x0+KA&&p.z-7>z0&&p.z+7<z0+KA){const R=4.2+2.2*p.b,n=9+p.c*5|0;for(let k=0;k<n;k++){if(w(800+k,29)<.10)continue;const a=k/n*6.283,x=p.x+Math.cos(a)*R,z=p.z+Math.sin(a)*R,g=.34+.20*w(820+k,29);setz('wfels'+(w(840+k,29)*4|0),x,z,g,w(860+k,29)*6.283,.12,.3)}B.push([p.x,p.z,R+1.5])}}
 // Tamarisken saeumen die Trockentaeler: dieselben Buesche, doppelt so gross
 for(let q=0;q<34;q++){const p=ort(q,30);if(!p||p.a>.70||p.lehm<.10||p.lehm>.78||p.gruen>.05||!frei(p.x,p.z,1.9))continue;setz('wbusch'+(p.b*4|0),p.x,p.z,1.55+1.05*p.c,p.b*41,.10,.7,1);B.push([p.x,p.z,1.2]);if((q&7)===7)yield}}
