// Leute im Boot: wie sie sitzen, stehen und paddeln. Gilt fuer die eigene Figur, die Gefaehrten und Fremde
import {T} from './kern.js';import {Glied} from './tier.js';import {beine} from './sippe.js';import {paddelForm,stangeForm,doppelForm,mesh} from './bootform.js';import {teil} from './form.js';
const PI=Math.PI,V=T.Vector3,mi=(a,b,t)=>a+(b-a)*t,ss=T.MathUtils.smoothstep,kl=T.MathUtils.clamp;
export const obenL=(art,s)=>art==='doppel'||(art==='stange'?s>0:s<0);// greift die linke Hand oben? Beim Paddel oben die innere, bei der Stange die aeussere
export const LANG=1.40;// im Stehen auf dem Floss ist das Paddel laenger
// Takt eines Schlags: ph 0..1. zieh: Weg des Blatts von vorn nach hinten 0..1, hebt: Blatt ueber dem Wasser
const ZIEH=.46;
export const takt=ph=>ph<ZIEH?{zieh:ss(ph/ZIEH,0,1),hebt:0}:{zieh:1-ss((ph-ZIEH)/(1-ZIEH),0,1),hebt:Math.sin(PI*(ph-ZIEH)/(1-ZIEH))};
export const puls=ph=>ph<ZIEH?Math.sin(PI*ph/ZIEH)*3.4:0;
// Doppelpaddel: [Neigung, Drehung] des Schafts, vom rechten zum linken Blatt gesehen. Ein Schlag links endet dort, wo der Schlag rechts beginnt. r: 0 ruht, 1 im Schlag
const GREIF=.29;
export function schaft(ph,s,r=1){const z=ph<ZIEH?ss(ph/ZIEH,0,1):1,a=ph<ZIEH?0:ss((ph-ZIEH)/(1-ZIEH),0,1);return[-s*(1-2*a)*mi(.07,.56,r),s*mi(.60,-.60,z)*mi(.12,1,r)]}
// Haende im Raum der Figur (x links, y hoch, z vorn), s 1 links, -1 rechts. o obere, u untere Hand; beim Doppelpaddel o linke, u rechte
export function griff(art,ph,s,dy=0,o=new V,u=new V,r=1){const{zieh:k,hebt:h}=takt(ph);
 if(art==='doppel'){const[t,p]=schaft(ph,s,r),c=Math.cos(t);o.set(c*Math.cos(p),Math.sin(t),c*Math.sin(p)).multiplyScalar(GREIF);u.copy(o).negate();for(const q of[o,u]){q.y+=1.24+.03*r*Math.abs(t)+dy;q.z+=.43}}
 else if(art==='stange'){o.set(s*.40,1.46-.14*k+.20*h+dy,mi(.16,.46,k));u.set(s*.30,1.02-.10*k+.24*h+dy,mi(.28,.34,k))}
 else{o.set(s*(.06+.05*k),1.30-.04*k+.10*h+dy,mi(.24,.44,k));u.set(s*(.36+.04*k),.86-.05*k+.20*h+dy,mi(.56,.10,k))}
 return[o,u]}
// Haltung: 'steh', 'sitz' (auf dem Querholz), 'hock' (auf dem Boden), 'lang' (im Kajak, Beine nach vorn unter dem Deck)
export function haltung(t,art,pose,sitzH,ph,s,rudert){
 const{zieh:k}=takt(ph),b=rudert?mi(.30,.06,k):.08,d=rudert?s*mi(-.22,.20,k):0;
 if(art==='steh'){beine(pose,.93,.10,-.10,.13);pose.brust=[b*.6,d,0];pose.lende=[b*.5,d*.5,0];t.sitzH=null}
 else if(art==='sitz'){beine(pose,sitzH,.62,.54,.10);pose.brust=[.06+b*.6,d,0];pose.lende=[.04+b*.5,d*.4,0];t.sitzH=sitzH}
 else if(art==='lang'){const q=rudert?-.34*schaft(ph,s)[1]:0;pose.hAL=[-1.64,0,.13];pose.hBL=[.22,0,0];pose.hCL=[-.20,0,0];pose.hAR=[-1.64,0,-.13];pose.hBR=[.22,0,0];pose.hCR=[-.20,0,0];pose.brust=[.10,q,0];pose.lende=[.08,q*.45,0];t.sitzH=sitzH}
 else{pose.hAL=[-1.70,0,.42];pose.hBL=[2.15,0,0];pose.hCL=[.1,0,0];pose.hAR=[-1.62,0,-.46];pose.hBR=[2.20,0,0];pose.hCR=[.1,0,0];pose.brust=[.16,0,0];pose.lende=[.16,0,0];t.sitzH=.13}}
// Paddel oder Stange zwischen zwei Haenden in der Welt
const _a=new V,_b=new V,_x=new V,_y=new V,_z=new V,_m=new T.Matrix4;
export function lege(g,oben,unten,vorn){_y.copy(oben).sub(unten).normalize();_z.copy(vorn).addScaledVector(_y,-vorn.dot(_y)).normalize();_x.crossVectors(_y,_z);g.position.copy(oben);g.quaternion.setFromRotationMatrix(_m.makeBasis(_x,_y,_z))}
export class Ruder{
 constructor(S){this.S=S;this.g=new T.Group;this.p=mesh(paddelForm(),S);this.st=mesh(stangeForm(),S);this.d=mesh(doppelForm(),S);this.g.add(this.p,this.st,this.d);S.K.D.add(this.g)}
 weg(){this.S.K.D.remove(this.g)}
 zeige(an,art='paddel',lang=1){this.g.visible=!!an;this.art=art;this.p.visible=art==='paddel';this.st.visible=art==='stange';this.d.visible=art==='doppel';this.p.scale.set(1,lang,1)}
 // haengt zwischen den Haenden der Figur t
 bild(t,s,yaw){const l=obenL(this.art,s);t.punkt(l?'vDL':'vDR',_a,.55);t.punkt(l?'vDR':'vDL',_b,.55);if(_a.distanceToSquared(_b)<.01)return;lege(this.g,_a,_b,_z.set(Math.sin(yaw),0,Math.cos(yaw)).clone());if(this.art==='doppel')this.g.position.add(_b).multiplyScalar(.5)}}
// ---------- Eigene Haende (Ich-Ansicht): im Raum des Koerpers, der ins Boot schaut ----------
const ELBR=new V(.44,-.64,-.02),ELBL=new V(-.44,-.64,-.02),_q=new T.Quaternion,_qi=new T.Quaternion,_o=new V,_u=new V,_vor=new V,AUF=new V(0,1,0);
export class Haende{
 constructor(J,K){this.J=J;this.g=new T.Group;this.r=new T.Group;this.p=teil(paddelForm(),J.mat,0);this.st=teil(stangeForm(),J.mat,0);this.d=teil(doppelForm(),J.mat,0);this.r.add(this.p,this.st,this.d);this.R=new Glied(K,'faust',-1);this.L=new Glied(K,'faust',1);this.g.add(this.r,this.R.o,this.L.o);J.wurzel.add(this.g);this.g.visible=false;this.k=0;this.s=1;this.soll=1}
 // art paddel|stange|doppel, ph Takt, s 1 rechts, -1 links; yaw: wohin das Boot schaut (Blickwinkel), da: 0 weg, 1 in der Hand
 bild(dt,cam,yaw,art,ph,s,da,steht,rege=1){
  if(art==='doppel'&&this.art===art)this.s=s;// das Doppelpaddel wechselt die Seite im Schwung
  if(art!==this.art||s!==this.s&&da){this.k-=dt*5.5;if(this.k<=0){this.k=0;this.art=art;this.s=s}}else this.k+=kl(da-this.k,-dt*4.5,dt*4.5);
  this.g.visible=this.k>.01;if(!this.g.visible)return;
  const S=this.s,{zieh:k,hebt:h}=takt(ph),weg=(1-ss(this.k,0,1))*.75;const dop=this.art==='doppel';this.p.visible=this.art==='paddel';this.st.visible=this.art==='stange';this.d.visible=dop;this.p.scale.set(1,steht?LANG:1,1);
  if(dop){const[t,q]=schaft(ph,S,rege),c=Math.cos(t);_o.set(c*Math.cos(q),Math.sin(t),-c*Math.sin(q)).multiplyScalar(GREIF);_u.copy(_o).negate();for(const p of[_o,_u]){p.y+=-.335-weg;p.z+=-.53}}
  else if(this.art==='stange'){_o.set(S*(.40+.02*k),mi(-.03,-.17,k)+.10*h-weg,mi(-.50,-.64,k));_u.set(S*(.30+.02*k),mi(-.42,-.50,k)+.12*h-weg,mi(-.60,-.50,k))}
  else{_o.set(S*mi(.10,.17,k),mi(-.16,-.21,k)+.05*h-weg,mi(-.46,-.60,k));_u.set(S*mi(.32,.40,k),mi(-.49,-.52,k)+.15*h-weg,mi(-.62,-.42,k))}
  // Koerper folgt dem Blick nur ein Stueck
  _q.setFromAxisAngle(AUF,yaw);_qi.copy(cam.quaternion).invert().multiply(_q);const um=v=>v.applyQuaternion(_qi);um(_o);um(_u);
  lege(this.r,_o,_u,um(_vor.set(0,0,-1)));if(dop)this.r.position.addVectors(_o,_u).multiplyScalar(.5);_y.copy(_o).sub(_u).normalize();const auf=dop||(this.art==='stange')===(S>0),oben=auf?this.R:this.L,unten=auf?this.L:this.R;
  for(const[G,p]of[[oben,_o],[unten,_u]]){const E=um(_a.copy(G===this.R?ELBR:ELBL)),z=_b.copy(E).sub(p);z.addScaledVector(_y,-z.dot(_y)).normalize();_x.crossVectors(_y,z);G.o.position.copy(p);G.o.quaternion.setFromRotationMatrix(_m.makeBasis(_x,_y,z));G.ellbogen(this.g,E.clone(),1.1)}}}
