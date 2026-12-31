// Was auf den Karten der Runden steht (V16, Daten in karten.js): Felsen und Staemme als Koerper der Welt, dazu eigene Koerper fuer aufgeschobene
// Eisbloecke und stehende Steine. Die Hindernisse liegen in den Kacheln (weitewelt.js), die eigenen Koerper stellt runden.js mit der Karte auf.
import {T} from './kern.js';import {KARTEN,ORTE,IDS} from './karten.js';import {lagen} from './welt.js';import {Bau,stoff} from './fallenform.js';import {brocken} from './wallform.js';import {v3} from './form.js';import {scholle} from './schollen.js';
const PI=Math.PI,EIGEN={eisblock:2.05,stehstein:.62};// Halbmesser als Hindernis je Groesse 1
// Fuesse eines Felsbogens, siehe wuestenland.js
const FUSS=[[-8.55,-.35],[8.75,.6]];
// alle Stuecke, die in der Kachel x0..x1, z0..z1 stehen, in die Liste F
export function kartenStuecke(W,x0,z0,x1,z1,F){
 const L=W.land,stumm=(k,x,z,r)=>F.push({k,x,z,y:L.hoeheR(x,z),r,sch:5,z0:.5,stumm:1}),setz=(k,x,z,sc,w,ein,neig,bild)=>{W.fHin=F;W.felsNeu(k,x,z,sc,w,ein,neig);W.fHin=null;if(bild)F.at(-1).bild=1;return F.at(-1)};
 for(const id of IDS){const[mx,mz]=ORTE[id];if(mx+120<x0||mx-120>x1||mz+120<z0||mz-120>z1)continue;
  for(const[k,u,v,w,g]of KARTEN[id].stuecke||[]){const x=mx+u,z=mz+v;if(x<x0||x>=x1||z<z0||z>=z1)continue;
   if(EIGEN[k]){stumm(k,x,z,EIGEN[k]*g/(k==='stehstein'?.74:1));continue}
   if(k==='wbogen0'){const cs=Math.cos(w),sn=Math.sin(w),l=7.4*g,f=setz(k,x,z,g,w,0,0,1);f.m.elements[13]=f.y=Math.min(L.hoeheR(x+l*cs,z-l*sn),L.hoeheR(x-l*cs,z+l*sn))+.5*g;for(const[p,m]of FUSS)for(const e of[-1,1]){const a=p*g,b=(m+e*.8)*g;stumm(k,x+a*cs+b*sn,z-a*sn+b*cs,4.55*g)}continue}
   if(/^wturm/.test(k)){setz(k,x,z,g,w,.35*g,.5,1);stumm('wturm0',x,z,2.75*g);continue}
   if(/^wtot/.test(k)){setz(k,x,z,g,w,.03,.15,1);continue}
   if(/^wfels/.test(k)){setz(k,x,z,g/W.G[k].s,w,.22*g,.6);continue}
   setz(k,x,z,g,w,/^stamm/.test(k)?.05:.2*g,/^stamm/.test(k)?1:.6)}}}
// ---------- Eigene Koerper einer Karte ----------
export class Kartenbau{
 constructor(S){this.S=S;this.g=null}
 weg(){if(!this.g)return;this.g.removeFromParent();this.g.traverse(o=>{if(o.geometry&&!o.geteilt)o.geometry.dispose()});this.g=null;this.S.K.fernNeu=this.S.W.neu=true}
 stelle(id){this.weg();const{S}=this,{W}=S,[mx,mz]=ORTE[id],y=(u,v)=>W.hoehe(mx+u,mz+v),G=this.g=new T.Group,St=KARTEN[id].stuecke||[];
  const stehend=St.filter(s=>s[0]==='stehstein');
  if(stehend.length){const f=new Bau;stehend.forEach(([,u,v,w,g],i)=>{const h=(.95+.26*((i*7)%5)/4)*g,neig=(i%3-1)*.05;brocken(f,v3(u+neig,y(u,v)+h*.86,v),.44*g,h*1.18,.27*g,w,140+i*7,.35);/* Keilsteine am Fuss */for(const e of[-1,1])brocken(f,v3(u+Math.cos(w)*.46*e*g,y(u,v)+.08,v-Math.sin(w)*.46*e*g+.12*e),.20,.15,.17,w+e,300+i*5+e,1)});
   const g=f.geo();g.computeVertexNormals();g.computeBoundingSphere();const M=lagen(new T.Mesh(g,stoff(W)),0,1,3);M.position.set(mx,0,mz);M.renderOrder=6;G.add(M)}
  const eis=St.filter(s=>s[0]==='eisblock');
  if(eis.length)scholle(eis.flatMap(([,u,v,w,g],i)=>{const o=y(u,v),L=[];
    // drei bis vier Platten, gegeneinander aufgeschoben: die grosse steht steil, die anderen lehnen daran
    for(const[a,b,h,r,kipp,dreh]of[[0,0,.62,1.55,1.12,0],[.5,.95,.40,1.30,.72,.5],[-.55,-.80,.36,1.25,-.80,.2],[1.35,-.25,.12,.95,.34,1.4]]){const c=Math.cos(w),s=Math.sin(w);L.push({f:(i*5+L.length*2)%6,x:mx+u+(a*c+b*s)*g,z:mz+v+(-a*s+b*c)*g,y:o+h*g,r:r*g,w:w+dreh,kipp})}return L}),G,S);
  S.K.D.add(G);S.K.fernNeu=W.neu=true}}
export const RUND=PI;
