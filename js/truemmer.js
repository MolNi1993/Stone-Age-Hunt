// Das geplünderte Lager der Sippe: zerstreutes Holz, heruntergerissene Häute, umgekippte Körbe, zerbrochene Speere und steckende Pfeile.
// Liegt bis zum nächsten Tag. krieger.js ruft baueTruemmer nach einer Niederlage und setzt die Gruppe ein, wenn niemand hinsieht.
import {T} from './kern.js';
import {Form,C,v3,werkstoff,teil,zufall} from './form.js';
import {kleinkram,RI} from './lager.js';

export function baueTruemmer(W,saat=1){
 const[lx,lz]=W.lager,R=zufall(saat*131+7),y=(x,z)=>W.hoehe(lx+x,lz+z),f=new Form,h=new Form,G=new T.Group;
 const{matte,korb}=kleinkram({R,y});
 // freie Stelle um das Feuer: nicht in einem Zelt, nicht in der Glut
 const platz=(r0,r1,frei)=>{
  for(let i=0;i<40;i++){
   const a=R()*6.283,r=r0+(r1-r0)*R(),x=Math.cos(a)*r,z=1+Math.sin(a)*r;
   if(W.sperren.every(q=>Math.hypot(q[0]-lx-x,q[1]-lz-z)>q[2]+frei))return[x,z]}
  return null};
 const liegt=(x,z,w,l,r,c,m,hoch=0)=>{
  const dx=Math.cos(w)*l/2,dz=Math.sin(w)*l/2;
  f.rohr([v3(x-dx,y(x-dx,z-dz)+r,z-dz),v3(x,y(x,z)+r*1.1+hoch*.4,z),v3(x+dx,y(x+dx,z+dz)+r+hoch,z+dz)],[r*1.05,r,r*.9],c,m,{seg:8,sub:4,rau:.05,uv:.2})};
 // Feuerholz, weit verstreut
 for(let i=0;i<17;i++){const p=platz(2.2,8.5,.3);if(p)liegt(...p,R()*6.28,.55+R()*.45,.045+R()*.03,[1.05,.95,.85],RI,i%5?0:.10)}
 // Stangen, von denen die Haeute gerissen wurden
 for(let i=0;i<4;i++){const p=platz(4,8.5,1);if(p)liegt(...p,R()*6.28,1.7+R()*.6,.03,[1.1,1,.9],RI,i%2?.16:0)}
 for(let i=0;i<5;i++){const p=platz(2.8,8,.8);if(p)matte(h,...p,.45+R()*.3,.35+R()*.25,R()*6.28,[[1,.8,.62],[.8,.62,.48],[1.2,1.02,.84]][i%3])}
 // Koerbe: einer steht noch, daneben liegt, was darin war
 for(let i=0;i<3;i++){
  const p=platz(3,7,.5);if(!p)continue;
  const g=y(...p),w=R()*6.28,r=.19+R()*.05,q=[0,.33,.66,1].map(t=>v3(p[0]+Math.cos(w)*t*.34,g+r*(.82+.18*t),p[1]+Math.sin(w)*t*.34));
  if(i)f.rohr(q,t=>r*(.72+.30*Math.sin(t*2.2)),[.42,.29,.15],0,{seg:14,sub:9,rau:.06,deckel:0});else korb(f,...p,r,.26);
  for(let k=0;k<9;k++){const a=w+(R()-.5)*1.5,d=.45+R()*.6,x=p[0]+Math.cos(a)*d,z=p[1]+Math.sin(a)*d,b=.022+R()*.02;f.rohr([v3(x,y(x,z)+.004,z),v3(x+.01,y(x,z)+b*1.7,z)],[b,b*.7],i%2?[.34,.07,.06]:[.36,.24,.13],0,{seg:7,sub:2})}}
 // zerbrochene Speere: zwei Haelften im Winkel
 for(let i=0;i<4;i++){
  const p=platz(4,10,.4);if(!p)continue;
  const w=R()*6.28,k=w+2.5+R()*.5,x=p[0]+Math.cos(k)*.62,z=p[1]+Math.sin(k)*.62;
  liegt(...p,w,1.15,.014,C.holz,0,.05);liegt(x,z,k,.85,.014,C.holz,0);
  const e=v3(p[0]+Math.cos(w)*.56,y(p[0]+Math.cos(w)*.56,p[1]+Math.sin(w)*.56)+.07,p[1]+Math.sin(w)*.56);
  f.klinge(e,v3(Math.cos(w),0,Math.sin(w)),v3(-Math.sin(w),0,Math.cos(w)),.16,.05,.013,9+i)}
 // steckende Pfeile
 for(let i=0;i<11;i++){
  const p=platz(5,12,.3);if(!p)continue;
  const d=v3((R()-.5)*1.1,1,(R()-.5)*1.1).normalize(),o=v3(p[0],y(...p),p[1]).addScaledVector(d,-.06),e=o.clone().addScaledVector(d,.64);
  f.rohr([o,e],.0065,C.hell,0,{seg:5});
  for(let k=0;k<3;k++){const a=k*2.09,n=v3(Math.cos(a),0,Math.sin(a)).addScaledVector(d,-(Math.cos(a)*d.x+Math.sin(a)*d.z)).normalize();f.feder(e.clone().addScaledVector(d,-.02),d.clone().negate(),n,.12,.018,k?C.feder:C.feder2)}}
 G.add(teil(f,werkstoff(W),0,1,3),teil(h,werkstoff(W),0,1,3));
 G.position.set(lx,0,lz);
 return G}
