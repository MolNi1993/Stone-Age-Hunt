// Einrichtung der Tiefe (tiefe.js): Seil im Schacht, Steinlampen, Funde, Malereien, Kristalle, Knochen, Russzeichen als Wegweiser.
// Laeuft nach dem Fels und unterbricht sich nach jedem Stueck, siehe orte.js (einrichtenT)
import {T,U,material} from './kern.js';import {lagen} from './welt.js';import {Form,C,v3,teil,zufall} from './form.js';
import {malerei,handbild,wandspur,anWand,ladeMalerei} from './malerei.js';import {stelle,knochen,rippe,schaedel,mal} from './hoehlenbau.js';

// Was es zu entdecken gibt, in der Reihenfolge des Wegs. stein: Nummer in plan.steine, wand: Standpunkt und Blick, boden: Ort
export const FUNDE=[
 {k:'lampe',lampe:1,breite:.5},{k:'fuesse',boden:[28.4,5.2],breite:1.5},{k:'schaedel',stein:0,breite:.7},{k:'kristall',boden:[60.6,-13.4],hoch:.7,breite:2.0},
 {k:'floete',stein:1,breite:.4},{k:'vogelmensch',wand:[13.6,37.4,-.5,.86],hoch:1.75,breite:3.2},{k:'loewen',wand:[86,3.2,0,-1],hoch:1.9,breite:4.4},
 {k:'figur',stein:2,breite:.4},{k:'grab',boden:[89.0,8.6],breite:1.9}];
// Feuersteinknollen im Fels: Standpunkt und Blick
export const KNOLLEN=[[18.4,-8.4,1,-.15],[29.6,36.2,.2,1]];
// Russzeichen an den Gabelungen: Standpunkt, Blick; der Schweif zeigt zum Schacht
const RUSS=[[8.4,3.2,.3,1],[13.4,-.6,-.2,-1],[17.6,3.4,.9,.8],[18.4,-5.6,-1,.1],[15.8,-15.6,1,.1],[20.4,-24.6,-.9,-.5],[34.6,-26.8,.2,-1],[42.4,-19.8,1,-.2],[24.6,5.4,.1,1],[33,6.6,-.1,1],[47.4,-3.6,1,-.3],[52,-8.8,.3,-1],[13.4,10.4,1,.1],[10.2,19.4,-1,.2],[24.6,37.6,.1,1],[30.4,36.4,.3,-1],[38.8,29,1,.6],[48.8,8.8,-.5,1],[52,9.4,.3,-1],[78.6,25.6,-.2,1],[84.4,17.4,-1,0]];
const LOEWEN=[['loewe',-1.35,.10,1.9,.05,0],['loewe',-.55,.42,2.1,-.03,0],['loewe',.35,.02,2.2,.04,0],['loewe',1.15,.48,1.7,-.06,0],['nashorn',2.3,-.35,1.7,.05,1],['nashorn',2.75,.35,1.4,-.04,1],['mammut',-2.6,.25,1.9,.02,0],['pferd',-2.3,-.55,1.2,.08,0]];

// ---- Kristalle: sechskantige Saeulen mit Spitze, klar bis rauchig ----
function kristall(P,N,F,I,o,d,l,r,ton,Z){
 const a=Math.abs(d.y)<.9?v3(0,1,0).cross(d).normalize():v3(1,0,0).cross(d).normalize(),b=v3().crossVectors(d,a),w0=Z()*1.05,sp=.22+.16*Z(),R=[];
 for(let i=0;i<6;i++){const w=w0+i*1.0472,q=r*(.82+.36*Z());R.push(a.clone().multiplyScalar(Math.cos(w)*q).addScaledVector(b,Math.sin(w)*q))}
 const e=o.clone().addScaledVector(d,l).addScaledVector(a,(Z()-.5)*r*.5),f=(A,B,D)=>{const n=v3().subVectors(B,A).cross(v3().subVectors(D,A)).normalize(),s=P.length/3;for(const q of[A,B,D]){P.push(q.x,q.y,q.z);N.push(n.x,n.y,n.z);F.push(ton,Math.min(1,q.distanceTo(o)/l))}I.push(s,s+1,s+2)};
 for(let i=0;i<6;i++){const j=(i+1)%6,u0=o.clone().add(R[i]),u1=o.clone().add(R[j]),h=l*(1-sp),v0=o.clone().addScaledVector(d,h).add(R[i]),v1=o.clone().addScaledVector(d,h).add(R[j]);f(u0,u1,v1);f(u0,v1,v0);f(v0,v1,e)}}
const quarz=()=>material({name:'quarz',v:`attribute vec2 art;varying vec3 vP,vN;varying vec2 vF;void main(){vF=art;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normal;gl_Position=projectionMatrix*viewMatrix*w;}`,
 f:`varying vec3 vP,vN;varying vec2 vF;void main(){if(uPass>.5){gl_FragColor=vec4(1.);return;}vec3 n=normalize(vN),V=normalize(cameraPosition-vP);
 float fr=.04+.96*pow(1.-sat(dot(n,V)),5.),fac=hash1(vec2(dot(n,vec3(7.1,3.7,5.3)),n.x*9.1+n.y*4.3));vec3 klar=mix(vec3(.96,.92,.90),vec3(.66,.42,.24),vF.x);
 // unten trueb und voller Schleier, zur Spitze hin klar; hinter jeder Flaeche liegt ein anderes Stueck Dunkel oder Glut
 float tr=smoothstep(.80,.10,vF.y);vec3 g=refract(-V,normalize(n+.55*(vec3(fac,fract(fac*7.3),fract(fac*13.7))-.5)),.66),q=vP*.55+g*.35;
 float sl=smoothstep(.40,.72,textureLod(uRausch,q.xy+q.z*.37,1.5).g),ri=smoothstep(.62,.70,textureLod(uRausch,(vP.yx+vP.z*.6)*.9+g.xy*.5,1.).r);
 vec3 o=klar*(umgebung(n)*.30+vec3(.0025,.0028,.0034));
 for(int i=0;i<FEUER;i++){vec3 d=uFeuer[i].xyz-vP;float r2=dot(d,d);if(uFeuer[i].w<=0.||r2>900.)continue;vec3 l=d/sqrt(r2);float ab=uFeuer[i].w/(1.+r2*.55);
  float nl=sat(dot(n,l)),durch=pow(sat(dot(g,l)*.5+.5),5.),blitz=pow(sat(dot(reflect(-l,n),V)),90.);
  o+=uFeuerF*ab*(klar*(mix(.13,.50,tr)*(.30+nl)*(.5+.7*sl)+mix(1.7,.55,tr)*durch*(.15+1.1*fac*fac)+.35*ri*(1.-tr)*fac)+vec3(1.)*(.10*step(.70,fac)+fr*.8+blitz*1.6));}
 gl_FragColor=vec4(nebel(o,vP),1.);}`});

// Lehm mit Fussspuren. F: [laengs, quer, Seite, Laenge der Rutschspur], bezogen auf die Mitte des Flecks; Zehen zeigen nach +x
const lehm=(F,x,z,b,h)=>{const m=material({name:'lehm',transparent:true,depthWrite:false,uniforms:{uF:{value:F},uMitte:{value:new T.Vector4(x,z,b,h)}},v:`varying vec3 vP,vN;void main(){vP=(modelMatrix*vec4(position,1.)).xyz;vN=normal;vec4 e=viewMatrix*vec4(vP,1.);e.xyz*=1.-.03/max(length(e.xyz),.3);gl_Position=projectionMatrix*e;}`,
 f:`varying vec3 vP,vN;uniform vec4 uF[14],uMitte;
float ell(vec2 p,vec2 c,vec2 r){return length((p-c)/r);}
// Tiefe des Abdrucks 0..1, dahinter ein Wulst
float fuss(vec2 p,vec4 f){p-=f.xy;p.y*=f.z;p.x=p.x>0.?p.x:p.x/f.w;if(abs(p.x)>.22||abs(p.y)>.12)return 0.;p/=.105;/* Ferse, Aussenkante, Ballen */
 float d=min(ell(p,vec2(-.66,.02),vec2(.36,.30)),min(ell(p,vec2(-.10,.17),vec2(.58,.20)),ell(p,vec2(.40,0.),vec2(.30,.42))));float a=smoothstep(1.08,.80,d);
 for(int i=0;i<5;i++){float k=float(i);a=max(a,smoothstep(1.15,.75,ell(p,vec2(.86-.045*k*k+.04*k,-.30+.165*k),i==0?vec2(.16,.13):vec2(.125,.092))));}
 return a-.35*smoothstep(1.5,1.12,d)*(1.-a);}
float hoehe(vec2 p){float h=0.;for(int i=0;i<14;i++)h-=fuss(p,uF[i]);vec4 n=texture(uRausch,p*.31),m=texture(uRausch,p*1.3);return h*.011+(n.g-.5)*.030+(m.r-.5)*.006;}
void main(){if(uPass>.5)discard;vec2 p=vP.xz-uMitte.xy,q=p/uMitte.zw*2.;vec4 n=texture(uRausch,vP.xz*.43),m=texture(uRausch,vP.xz*3.1);
 float r=length(pow(abs(q),vec2(1.9)))+(n.r-.5)*1.25+(m.g-.5)*.34,a=smoothstep(.98,.66,r);if(a<.01)discard;
 float e=.004,h0=hoehe(p);vec2 g=vec2(hoehe(p+vec2(e,0.))-h0,hoehe(p+vec2(0.,e))-h0)/e;vec3 N=normalize(normalize(vN)-vec3(g.x,0.,g.y)),V=normalize(cameraPosition-vP);
 float tief=0.;for(int i=0;i<14;i++)tief=max(tief,fuss(p,uF[i]));
 vec3 alb=mix(vec3(.235,.165,.110),vec3(.175,.120,.078),n.b)*(.86+.28*m.r)*(1.-.42*sat(tief));vec3 c=alb/PI*umgebung(N)*(1.-.5*sat(tief))+feuer(vP,N,alb);
 for(int i=0;i<FEUER;i++){vec3 d=uFeuer[i].xyz-vP;float r2=dot(d,d);if(uFeuer[i].w<=0.||r2>400.)continue;vec3 l=d/sqrt(r2);c+=uFeuerF*uFeuer[i].w/(1.+r2)*sat(dot(N,l))*ggx(N,V,l,.42)*.05;}
 gl_FragColor=vec4(nebel(c,vP),a);}`});m.polygonOffset=true;m.polygonOffsetFactor=-4;m.polygonOffsetUnits=-8;return m};

// Lampe: flache Steinschale mit Griff, darin Fett und ein Docht aus Moos
function schale(f,o,w,k=1){
 const st=[.115,.10,.092],q=v3(Math.cos(w),0,Math.sin(w)),P=(h)=>o.clone().add(v3(0,h*k,0));
 f.rohr([P(0),P(.018),P(.042),P(.052)],[.050*k,.072*k,.086*k,.080*k],st,3,{seg:14,sub:2,rau:.05});
 f.rohr([P(.044),P(.0535)],[.068*k,.066*k],[.22,.17,.10],1,{seg:14,sub:1});
 f.rohr([P(.036).addScaledVector(q,.07*k),P(.040).addScaledVector(q,.125*k),P(.038).addScaledVector(q,.175*k)],[.026*k,.020*k,.016*k],st,3,{seg:8,sub:2,flach:.6,rau:.05});
 f.rohr([P(.05),P(.064).addScaledVector(q,-.012*k)],[.010*k,.004*k],[.03,.025,.02],0,{seg:6,sub:1})}

// Loewenmensch: eine Handspanne hoch, aus Mammutelfenbein geschnitzt
function figur(f,o,w){
 const E=[.70,.60,.42],s=v3(Math.cos(w),0,Math.sin(w)),v=v3(-s.z,0,s.x),P=(h,q=0,t=0)=>o.clone().addScaledVector(s,q).addScaledVector(v,t).add(v3(0,h,0)),R=(L,r,z={})=>f.rohr(L,r,E,2,{seg:9,sub:3,...z});
 for(const k of[-1,1]){R([P(0,k*.024,.006),P(.05,k*.024),P(.10,k*.022,.004),P(.135,k*.016)],[.015,.014,.018,.020]);R([P(.222,k*.034),P(.185,k*.046,.002),P(.150,k*.043,.012),P(.125,k*.036,.018)],[.013,.011,.010,.007]);R([P(.302,k*.018,-.004),P(.314,k*.020,-.004)],[.008,.005])}
 R([P(.12),P(.155),P(.19),P(.225),P(.245)],[.030,.031,.033,.036,.022],{flach:.78});R([P(.238),P(.268,0,.004),P(.292,0,.006),P(.306,0,.002)],[.020,.025,.024,.012]);R([P(.272,0,.018),P(.268,0,.044)],[.015,.010])}

// Alles aufstellen. H: {S, mat}; ergaenzt H.funde, H.knollen, H.G
export function*richteTiefe(H,R){
 const G=H.G=new T.Group,Z=zufall(4177),mat=H.S.mat,f=new Form,Ort=(x,z,h=0)=>v3(x+R.mx,R.boden(x+R.mx,z+R.mz)+h,z+R.mz),K=C.knochen;
 let da=null;ladeMalerei().then(()=>da=1,()=>da=1);
 // Seil von der Decke des Schachts bis auf Brusthoehe, alle zwei Fuss ein Knoten
 {const[sx,sz]=[0,0],y0=R.decke(R.mx+sx,R.mz+sz)+.4,y1=Ort(sx,sz).y+.35,L=[],n=9;for(let i=0;i<=n;i++){const t=i/n;L.push(v3(R.mx+sx+.05*Math.sin(t*7),y0+(y1-y0)*t,R.mz+sz+.04*Math.cos(t*5)))}
  f.rohr(L,.017,C.leder,1,{seg:7,sub:5,rau:.12});for(let y=y1+.12;y<y0-.5;y+=.62){const t=(y0-y)/(y0-y1);f.rohr([v3(R.mx+sx+.05*Math.sin(t*7),y-.035,R.mz+sz+.04*Math.cos(t*5)),v3(R.mx+sx+.05*Math.sin(t*7),y+.035,R.mz+sz+.04*Math.cos(t*5))],[.034,.034],mal(C.leder,.8),1,{seg:8,sub:2,rau:.2})}
  f.rohr([v3(R.mx+sx,y1,R.mz+sz),v3(R.mx+sx+.03,y1-.20,R.mz+sz+.02)],[.020,.030],mal(C.leder,.9),1,{seg:7,sub:2,rau:.3});yield}
 for(const h of R.herde){schale(f,v3(h.x,h.y+h.oben-.012,h.z),h.i*1.7+.4,1.25);yield}
 const steinOben=i=>{const s=R.plan.steine[i];return Ort(s[0],s[1],R.steinHoehe(s))};
 {const p=steinOben(0);p.y-=.05;schaedel(f,p,2.7,1.15,mal(K,.95))}yield;
 {const p=steinOben(1),d=v3(.8,.02,.6).normalize(),a=p.clone().addScaledVector(d,-.11).add(v3(0,.012,0));knochen(f,a,d,.22,.0075,mal(K,1.05));for(let i=0;i<5;i++){const q=a.clone().addScaledVector(d,.055+i*.026);f.rohr([q.clone().add(v3(0,.0052,0)),q.clone().add(v3(0,.0072,0))],[.0030,.0030],[.02,.016,.012],2,{seg:7,sub:1})}}yield;
 figur(f,steinOben(2).add(v3(0,-.012,0)),.5);yield;
 // Knochen im Lager des Loewen
 for(const[a,b]of[[23.2,-30.8],[27.8,-28.6],[21.6,-26.8],[26.2,-25.6],[28.6,-31.0],[19.8,-29.2]])for(let i=0;i<4;i++){const x=a+(Z()-.5)*1.4,z=b+(Z()-.5)*1.4;if(R.wand(x+R.mx,z+R.mz)<.1)continue;const w=Z()*6.283,o=Ort(x,z,.035),c=mal(K,.5+.5*Z());if(Z()<.55)knochen(f,o,v3(Math.cos(w),(Z()-.4)*.12,Math.sin(w)),.24+.26*Z(),.016+.012*Z(),c);else rippe(f,o.add(v3(0,-.02,0)),w,.42+.3*Z(),.011,c);if(i===3)yield}
 schaedel(f,Ort(22.0,-31.4,.02),.6,.9,mal(K,.7));yield;
 // Grab: Kreis aus Steinen (plan.steine), dazwischen Roetel, Geweih, Perlen aus Elfenbein
 {const[gx,gz]=FUNDE[8].boden;
  for(const k of[-1,1]){const o=Ort(gx-.55,gz+k*.14,.06),L=[o,v3(o.x-.22,o.y+.10,o.z+k*.20),v3(o.x-.34,o.y+.26,o.z+k*.44),v3(o.x-.26,o.y+.44,o.z+k*.62)];f.rohr(L,[.024,.019,.014,.005],mal(K,.62),2,{seg:7,sub:4,rau:.08});for(const[i,l]of[[1,.20],[2,.24]])f.rohr([L[i],L[i].clone().add(v3(.10,l*.7,k*.02)),L[i].clone().add(v3(.17,l*1.1,-k*.02))],[.014,.010,.003],mal(K,.6),2,{seg:6,sub:3})}
  for(let i=0;i<46;i++){const a=i*.42,q=.18+i*.006,o=Ort(gx+.18+Math.cos(a)*q,gz+Math.sin(a)*q*.7,.055);f.rohr([o,o.clone().add(v3(0,.012,0))],[.0085,.0085],mal([.74,.66,.50],.8+.3*Z()),2,{seg:6,sub:1})}
  f.klinge(Ort(gx+.62,gz-.06,.075),v3(.94,0,.34),v3(-.34,0,.94),.21,.055,.016,7);yield}
 // Feuersteinknollen stecken in der Wand
 H.knollen=[];for(const[x,z,rx,rz]of KNOLLEN){const w=stelle(R,[x,z],[rx,rz],1.15,.8);yield;if(!w)continue;const g=new Form;for(let i=0;i<7;i++){const a=Z()*6.283,q=.10+.34*Z(),t=v3(0,1,0).cross(w.n).normalize(),p=w.treffer(w.p.clone().addScaledVector(t,Math.cos(a)*q*1.3).add(v3(0,Math.sin(a)*q*.6,0)).addScaledVector(w.n,.6),w.n.clone().negate());if(!p)continue;const r=.035+.05*Z(),d=t.clone().multiplyScalar(r*1.5);g.rohr([p.clone().sub(d),p.clone().addScaledVector(w.n,r*.25),p.clone().add(d)],[r*.5,r,r*.45],mal([.030,.030,.034],.7+.7*Z()),3,{seg:9,sub:3,rau:.16})}
  const M=teil(g,mat,0);G.add(M);H.knollen.push({p:w.p.clone(),n:w.n.clone(),netz:M});yield}
 G.add(teil(f,mat,0));yield;
 // Kristallgrotte: Drusen am Boden, an den Waenden und unter der Decke
 {const P=[],N=[],F=[],I=[],[kx,kz]=[59.5,-12],druse=(o,n,k,m)=>{const a=Math.abs(n.y)<.9?v3(0,1,0).cross(n).normalize():v3(1,0,0),b=v3().crossVectors(n,a);for(let i=0;i<m;i++){const w=Z()*6.283,q=Math.sqrt(Z())*.34*k,d=n.clone().addScaledVector(a,Math.cos(w)*(.15+q*1.5/k)*1.1).addScaledVector(b,Math.sin(w)*(.15+q*1.5/k)*1.1).normalize();kristall(P,N,F,I,o.clone().addScaledVector(a,Math.cos(w)*q).addScaledVector(b,Math.sin(w)*q).addScaledVector(d,-.06*k),d,(.16+.62*Z()*Z())*k*(1.15-q/k*1.4),(.026+.045*Z())*k,Z()*.8,Z)}};
  druse(Ort(60.8,-13.7,.02),v3(-.15,1,.2).normalize(),1.9,26);yield;
  for(let i=0;i<52;i++){const a=i*2.399,h=.25+3.4*Z(),w=stelleSchnell(R,kx+R.mx,Ort(kx,kz).y+h,kz+R.mz,v3(Math.cos(a),(Z()-.45)*.9,Math.sin(a)));if(w)druse(w.p,w.n,.5+1.0*Z()*Z()+.2*Z(),6+(Z()*8|0));if(i%4===3)yield}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('art',new T.Float32BufferAttribute(F,2));g.setIndex(I);g.computeBoundingSphere();const M=lagen(new T.Mesh(g,quarz()),0,3);G.add(M);yield}
 // Bilder
 while(!da&&!H.S.Orte.eilig)yield'warte';
 const wand=(m,w,x,y,br,dreh,sp,o={})=>{const re=v3(0,1,0).cross(w.n).normalize(),p=w.treffer(w.p.clone().addScaledVector(re,x).add(v3(0,y,0)).addScaledVector(w.n,.8),w.n.clone().negate());if(p)G.add(anWand(malerei(m,{breite:br,spiegel:sp,kraft:.95,satt:.4,grund:.35,...o}),p,w.n,{dreh,treffer:w.treffer}))};
 H.funde=[];const kalk=[];
 for(const q of FUNDE){
  let p,n=v3(0,1,0);
  if(q.wand){const[x,z,rx,rz]=q.wand,w=stelle(R,[x,z],[rx,rz],q.hoch,q.breite*.95);yield;if(!w)continue;p=w.p.clone();n=w.n.clone();kalk.push({p,n,breite:q.breite,kalk:.9});q.w=w}
  else if(q.stein!==undefined)p=steinOben(q.stein).add(v3(0,.08,0));
  else if(q.lampe!==undefined){const h=R.herde[q.lampe];p=v3(h.x,h.y+h.oben+.05,h.z)}
  else p=Ort(...q.boden,q.hoch||.1);
  H.funde.push({k:q.k,p,n,lampe:q.lampe,breite:q.breite,fern:q.wand?2.2+q.breite*.9:q.breite>1?2.8:2.1});yield}
 yield*R.kalkgrund(kalk);
 // der Schacht von Lascaux: ein Wisent, ein fallender Mensch, ein Vogel auf dem Stab
 {const w=FUNDE[5].w;if(w){wand('wisent',w,.55,.15,2.1,-.04,0,{ton:'kohle'});yield;wand('jaeger',w,-.95,.02,1.15,1.05,0,{ton:'kohle'});yield;wand('zeichen',w,-1.45,-.35,.55,.1,0,{satt:.8});yield}}
 {const w=FUNDE[6].w;if(w)for(const[m,x,y,br,dr,sp]of LOEWEN){wand(m,w,x,y,br,dr,sp,{ton:'kohle',satt:.55});yield}}
 // Haende der Ahnen an der rechten Wand ihrer Kammer
 for(let i=0;i<9;i++){const a=-.5+i*.16,w=stelle(R,[87.4,6+a*1.6],[1,.1+a*.5],1.15+.75*Z(),.6);if(w)G.add(anWand(handbild(900+i*7,{alter:9+Z()*40,w:Z()<.5?'f':'m',farbe:i%3?'roetel':'kohle',kraft:.8+.15*Z()}),w.p,w.n,{dreh:(Z()-.5)*.8,treffer:w.treffer}));yield}
 for(const[x,z,rx,rz]of RUSS){const w=stelle(R,[x,z],[rx,rz],1.55+.2*Z(),.8);if(!w)continue;const re=v3(0,1,0).cross(w.n),q=R.weg({x:x+R.mx,z:z+R.mz},R.aus)||R.aus;
  G.add(anWand(wandspur('russ',{breite:1.05,hoehe:.46,netz:12,saat:Math.round(x*31+z),spiegel:re.x*(q.x-w.p.x)+re.z*(q.z-w.p.z)<0?1:0}),w.p,w.n,{dreh:(Z()-.5)*.16,treffer:w.treffer}));yield}
 // der Roetel auf dem Grab
 const boden=p=>v3(p.x,R.boden(p.x,p.z),p.z);
 {const[gx,gz]=FUNDE[8].boden;G.add(anWand(wandspur('ocker',{breite:1.9,hoehe:2.9,netz:16,saat:5,kraft:1}),Ort(gx,gz),v3(0,1,0),{treffer:boden,luft:.02}));yield}
 // ein Fleck feuchter Lehm, darin kleine nackte Fuesse: zwei Kinder nebeneinander, eins ist gerutscht
 {const[lx,lz]=[28.4,5.2],B=3.9,H_=1.7,g=new T.PlaneGeometry(B,H_,26,12),P=g.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i)+lx+R.mx,z=P.getY(i)+lz+R.mz;P.setXYZ(i,x,R.boden(x,z)+.022,z)}const I=g.index.array;for(let i=0;i<I.length;i+=3){const q=I[i];I[i]=I[i+1];I[i+1]=q}g.computeVertexNormals();g.computeBoundingSphere();
  const F=[];for(let i=0;i<14;i++){const k=i%2,n=i>>1,s=n&1?1:-1;F.push(new T.Vector4(-1.45+n*.44+k*.10+(k&&n===4?.10:0),-.28+k*.46+s*.055+n*.012,s,k&&n===4?1.9:1))}
  const M=lagen(new T.Mesh(g,lehm(F,R.mx+lx,R.mz+lz,B,H_)),0,3);M.renderOrder=640;M.name='lehm';G.add(M);yield}
 R.G.add(G)}
// wie wandStelle, aber nur aus dem Abstandsfeld: schnell, auf ein paar Zentimeter genau
function stelleSchnell(R,x,y,z,d){d.normalize();const q=v3(x-R.mx,y-R.my,z-R.mz);let i=0;while(i<160&&R.fels(q.x,q.y,q.z)<0){q.addScaledVector(d,.05);i++}if(!i||i===160)return null;const e=.08,n=v3(R.fels(q.x-e,q.y,q.z)-R.fels(q.x+e,q.y,q.z),R.fels(q.x,q.y-e,q.z)-R.fels(q.x,q.y+e,q.z),R.fels(q.x,q.y,q.z-e)-R.fels(q.x,q.y,q.z+e)).normalize();return{p:q.add(v3(R.mx,R.my,R.mz)),n}}

// Oben, in der hintersten Kammer: ein Balken ueber dem Loch und das Seil daran, sobald es geknuepft ist
export function*richteSchacht(H,R){
 const f=new Form,[sx,sz,sr]=R.plan.schacht,x=R.mx+sx,z=R.mz+sz,w=.7,a=v3(Math.cos(w),0,Math.sin(w)),E=k=>{const p=v3(x,0,z).addScaledVector(a,k*(sr+.62));p.y=R.boden(p.x,p.z)+.07;return p},A=E(-1),B=E(1),m=A.clone().lerp(B,.5);
 f.rohr([A,A.clone().lerp(B,.3),m,A.clone().lerp(B,.72),B],[.075,.082,.078,.074,.062],C.dunkel,0,{seg:10,sub:3,rau:.10});
 f.wickel(m.clone().addScaledVector(a,-.07),m.clone().addScaledVector(a,.07),.092,5,.017,C.leder);yield;
 const L=[];for(let i=0;i<=7;i++)L.push(v3(m.x+.04*Math.sin(i*1.3),m.y-.06-i*.66,m.z+.04*Math.cos(i*1.1)));f.rohr(L,.017,C.leder,1,{seg:7,sub:4,rau:.12});
 for(let i=0;i<7;i++){const q=L[i].clone().lerp(L[i+1],.5);f.rohr([q.clone().add(v3(0,.035,0)),q.clone().add(v3(0,-.035,0))],[.034,.034],mal(C.leder,.8),1,{seg:8,sub:2,rau:.2})}
 H.seil=teil(f,H.S.mat,0);H.seil.visible=false;H.loch=v3(x,m.y,z);R.G.add(H.seil);yield}
