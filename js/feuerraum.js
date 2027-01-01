// Feuer und Rauch mit Koerper (V19): Um die naechsten grossen Feuer steht ein unsichtbarer Kasten. Jeder Blickstrahl geht in kleinen Schritten hindurch und sammelt
// Flammen (leuchten) und Rauch (verdeckt, wird vom Himmel, der Sonne und von unten vom Feuer beschienen). Aus der Naehe hat das Feuer so Tiefe, man kann darum herumgehen.
// Alle anderen Feuer bleiben bei den Flaechen aus teilchen.js. Der Uebergang liegt bei 24 bis 30 Metern und in der Zeit, nie von einem Bild zum naechsten.
// Dazu der Schatten der Rauchsaeule am Boden. Gemalt wird nach der Szene, mit dem Tiefenbild: nichts schneidet hart in Boden, Steine oder Zelte
import {T,U,Q,LICHT,takt} from './kern.js';import {raumrausch} from './raumrausch.js';import {brand} from './brand.js';
const sm=T.MathUtils.smoothstep,kl=T.MathUtils.clamp,VIER=4,SICHT=30,FE=4;
export class Feuerraum{
 constructor(S){this.S=S;const K=this.K=S.K;K.Fr=this;this.L=Array.from({length:VIER},()=>({v:0,q:null,o:new T.Vector4,p:new T.Vector4,a:new T.Vector3,b:new T.Vector3}));this.n=0}
 baue(){if(this.sz)return;const v=x=>({value:x}),K=this.K;this.g=new T.BoxGeometry(1,1,1);this.sz=new T.Scene;this.M=[];
  const f=LICHT+/*glsl*/`precision highp sampler3D;uniform sampler3D tN;uniform sampler2D tTiefe;uniform vec2 uGr,uNF,uLehn;uniform vec4 uO,uP;uniform vec3 uK0,uK1;uniform float uJ,uDa,uHe;uniform int nS,nF;varying vec3 vP;
float lin(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}
vec2 rs(vec3 p){return textureLod(tN,p,0.).rg;}
// Mitte der Saeule in der Hoehe y: der Wind legt sie um
vec2 achse(float y){return uLehn*y*y/(y+2.2);}
// Flammen (neu gegen den ersten Entwurf, der sich laengs des Blicks zu einem Fleck wegmittelte): sieben einzelne Zungen, jede mit eigenem Platz, eigener Hoehe und klarer Kante
void flammen(vec3 o,vec3 d,float t0,float t1,float k,float hF,float sa,float j,out vec3 S,out float D,out float tm){S=vec3(0.);D=1.;tm=1e6;float br=sqrt(uP.z),RZ=.62*k*br;
 // nur das Stueck des Strahls im Rohr um die Flammen; das Rohr neigt sich mit dem Wind
 vec2 m=uO.xz+achse(hF*.5)*.6,e=o.xz-m;float a=dot(d.xz,d.xz),b=dot(e,d.xz),c=dot(e,e)-RZ*RZ*1.5,w=b*b-a*c;if(w<=0.)return;w=sqrt(w);t0=max(t0,(-b-w)/max(a,1e-5));t1=min(t1,(-b+w)/max(a,1e-5));
 {float y0=(uO.y-.16*k-o.y)/d.y,y1=(uO.y+hF*1.75-o.y)/d.y;t0=max(t0,min(y0,y1));t1=min(t1,max(y0,y1));}if(t1<=t0)return;tm=(t0+t1)*.5;
 vec4 Z[7];vec2 P_[7];for(int i=0;i<7;i++){float f=float(i),a_=f*2.39996+sa*6.28,n=rs(vec3(uZeit*.19+f*.173,f*.291+sa,.5)).r,n2=rs(vec3(uZeit*.43+f*.37,f*.117+sa*3.,.2)).r,u=i==0?0.:sqrt(f/6.5);
  Z[i]=vec4(vec2(sin(a_),cos(a_))*.36*k*br*u,hF*mix(.46,1.30,smoothstep(.32,.68,n*.45+n2*.55))*(1.-.26*u),.165*k*br*(1.-.18*u)*(.82+.5*n2));P_[i]=vec2(f*1.9+sa*40.,f*2.7+sa*70.);}
 float dt=(t1-t0)/float(nF);for(int i=0;i<nF;i++){vec3 p=o+d*(t0+dt*(float(i)+j))-uO.xyz;float yy=max(p.y,0.);vec2 q=p.xz-achse(yy);vec3 w_=vec3(q*.80/k,yy*.40/k-uZeit*1.02)+sa*7.;vec2 n=rs(w_),n2=rs(w_*2.6+.37);
  vec2 v=((n-.5)*.34+(n2-.5)*.15)*k*max(smoothstep(.02,.75,yy/hF),uP.z>1.01?.42:.06);float g=0.,hh=0.,du=1.;
  for(int l=0;l<7;l++){float h=yy/Z[l].z;if(h>=1.)continue;vec2 mi=Z[l].xy*(1.-.34*h)+.075*k*h*vec2(sin(uZeit*5.3+P_[l].x-yy*4.6/k),cos(uZeit*4.1+P_[l].y-yy*3.9/k));
   float R=Z[l].w*pow(1.-h,.80)*(.80+1.15*h*(1.-h)),Rb=max(R,dt*1.5),x=1.-length(q+v-mi)/Rb;/* duenner als ein Schritt: breiter abtasten, dafuer schwaecher, sonst zerfaellt die Spitze in Punkte */if(x>g){g=x;hh=h;du=R/Rb;}}
  if(g<=0.)continue;float e_=smoothstep(.0,.26,g)*smoothstep(.10,.34,n2.r+.55*(1.-hh))*smoothstep(-.15*k,.03*k,p.y)/* am Ansatz durchscheinend, im Gras fast unsichtbar */*mix(uP.z>1.01?.10:.50,1.,smoothstep(.0,uP.z>1.01?.38:.20,hh+(n.g-.5)*.22));if(e_<.004)continue;
  // innen und unten gelbweiss, an Raendern und Spitzen orange bis rot
  float te=sat(g*1.25+.42*(1.-hh)-.20+(n2.g-.5)*.35);vec3 fc=mix(vec3(1.55,.235,.018),vec3(3.75,1.62,.34),smoothstep(.22,.95,te))*(.34+.95*te*te)*uHe;float kf=e_*du*du*11./(k*br),x_=exp(-kf*dt*.50);S+=D*fc*(1.-x_)*2.05;D*=x_;if(D<.03)break;}}
void main(){vec3 o=cameraPosition,d=vP-o;float zu=length(d);d/=zu;vec3 i1=(uK0-o)/d,i2=(uK1-o)/d,a=min(i1,i2),b=max(i1,i2);float t0=max(max(a.x,max(a.y,a.z)),.05),t1=min(b.x,min(b.y,b.z));
 vec3 vor=-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);float grund=lin(texture(tTiefe,gl_FragCoord.xy/uGr).r)/max(dot(d,vor),.05);t1=min(t1,grund);if(t1<=t0)discard;
 float k=uO.w,hF=1.20*k,rF=.42*k*uP.z,hS=uP.w,sa=uP.y;float j=fract(ign(gl_FragCoord.xy)+uJ*.61803),dt=(t1-t0)/float(nS);vec3 S=vec3(0.);float D=1.;
 vec3 m=o+d*clamp(dot(uO.xyz+vec3(0.,hS*.35,0.)-o,d),t0,t1);float so=schatten(m,vec3(0.,1.,0.)),g=pow(sat(dot(d,uSonne)),6.);vec3 li=(umgebung(vec3(0.,1.,0.))*.9+uSonneF*(.42+g*2.2)*so)/PI;
 vec3 Sf;float Df,tm;flammen(o,d,t0,t1,k,hF,sa,j,Sf,Df,tm);
 for(int i=0;i<nS;i++){float t_=t0+dt*(float(i)+j);/* die Flammen liegen in der Mitte des Rauchs */if(t_>tm){S+=D*Sf;D*=Df;tm=1e9;}vec3 p=o+d*t_-uO.xyz;float y=p.y;if(y<-.25*k)continue;float yy=max(y,0.);vec2 q=p.xz-achse(yy);
  float r=length(q);
  if(uP.x>.01&&yy>hF*.55){float R=(.24+.02*k)*k*uP.z+.155*(yy-hF*.5),h=yy/hS;if(r<R*1.5){vec3 w=vec3(q.x,yy-uZeit*1.05,q.y)*.17/max(.7,k)+sa*3.;float n=rs(w).r*.60+rs(w*3.1+.2).g*.40;float s=smoothstep(.0,.60,1.-r/R+(n-.5)*1.5)*smoothstep(hF*.55,hF*1.5,yy)*smoothstep(1.,.50,h);
    if(s>.003){float ks=uP.x*s*.95/(1.+.85*max(yy-hF,0.));vec3 c=vec3(.32,.315,.31)*(li*mix(.62,1.,smoothstep(0.,.8,r/R))+uFeuerF*.30*k/(1.+yy*yy*.55));float w=exp(-ks*dt);S+=D*c*(1.-w);D*=w;}}}
  if(D<.02)break;}
 if(tm<1e8&&tm<1e6){S+=D*Sf;D*=Df;}if(!(dot(S,S)<1e9)){S=vec3(0.);D=1.;}gl_FragColor=vec4(S,1.-D)*uDa;}`;
  for(let i=0;i<VIER;i++){const l=this.L[i],m=new T.ShaderMaterial({name:'feuerraum',vertexShader:`varying vec3 vP;void main(){vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,fragmentShader:f,uniforms:{...U,tN:v(raumrausch()),tTiefe:v(null),uGr:v(new T.Vector2),uNF:v(new T.Vector2),uLehn:v(new T.Vector2),uO:v(l.o),uP:v(l.p),uK0:v(l.a),uK1:v(l.b),uJ:v(0),uDa:v(0),uHe:v(1),nS:v(40),nF:v(24)},side:T.BackSide,transparent:true,depthTest:false,depthWrite:false,blending:T.CustomBlending});
   m.blendSrc=T.OneFactor;m.blendDst=T.OneMinusSrcAlphaFactor;m.blendSrcAlpha=T.OneFactor;m.blendDstAlpha=T.OneMinusSrcAlphaFactor;const M=new T.Mesh(this.g,m);M.frustumCulled=false;M.visible=false;this.sz.add(M);this.M.push(M)}
  // Schatten der Rauchsaeule: vom Bodenpunkt zur Sonne, wie nah kommt der Strahl an die Saeule
  this.mS=K.fsq(LICHT.replace('precision highp float;precision highp int;','')+/*glsl*/`precision highp sampler3D;uniform sampler3D tN;uniform sampler2D tT;uniform mat4 iPV;uniform vec3 kp;uniform vec4 uO[${VIER}],uP[${VIER}];uniform vec2 uLe[${VIER}];uniform float uKr;
void main(){float d=texture2D(tT,u).r;if(d>=1.)discard;vec4 c=iPV*vec4(vec3(u,d)*2.-1.,1.);vec3 p=c.xyz/c.w;if(distance(p,kp)>60.)discard;float s=0.;
 for(int i=0;i<${VIER};i++){if(uP[i].x<.01)continue;vec3 a=uO[i].xyz+vec3(0.,1.1*uO[i].w,0.);float hS=uP[i].w;vec2 l=uLe[i]*hS*hS/(hS+2.2);vec3 e=vec3(l.x,hS-1.1*uO[i].w,l.y),w=p-a;
  // naechster Punkt zwischen Strahl p+uSonne*t und Strecke a+e*h
  float ee=dot(e,e),es=dot(e,uSonne),ew=dot(e,w),sw=dot(uSonne,w),n=ee-es*es,h=n>1e-4?clamp((ew-es*sw)/n,0.,1.):0.;float t=max(dot(a+e*h-p,uSonne),0.);vec3 q=p+uSonne*t-(a+e*h);float R=(.26*uO[i].w*uP[i].z+.15*e.y*h)*1.15,r=length(q);
  if(r<R){float no=textureLod(tN,vec3(p.xz*.10,uZeit*.10-h),0.).r;s+=uP[i].x*(1.-smoothstep(.15,1.,r/R))*smoothstep(1.,.55,h)*(.45+1.1*no)*.75/(1.+1.2*h*e.y*.35);}}
 s=min(s,.8)*uKr;if(s<.004)discard;gl_FragColor=vec4(vec3(1.-s),1.);}`,{...U,tN:v(raumrausch()),tT:v(null),iPV:v(new T.Matrix4),kp:v(new T.Vector3),uO:v(this.L.map(l=>l.o)),uP:v(this.L.map(l=>l.p)),uLe:v(this.M.map(m=>m.material.uniforms.uLehn.value)),uKr:v(0)},{name:'rauchschatten',blending:T.CustomBlending,blendSrc:T.DstColorFactor,blendDst:T.ZeroFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,transparent:true})}
 // Je Bild: welche Feuer bekommen einen Raum? Wer schon einen hat, behaelt ihn bei fast gleicher Entfernung
 schritt(dt){const S=this.S,K=this.K,P=S.P,c=K.C.position,zahl=Q.feuerraum>1?VIER:Q.feuerraum?1:0,W=[];
  if(zahl){for(const f of P.sys){const s=f.st;if(!s||!s.an||s.k<.3)continue;const d=Math.hypot(s.x-c.x,s.y-c.y,s.z-c.z);if(d<SICHT)W.push({q:s,d,x:s.x,y:s.y,z:s.z,k:s.k,b:1,r:s.k>.5?(K.innen?.55:1):0,s:(Math.abs(s.x*7.13+s.z*3.77))%1})}
   if(brand.B.size&&!K.innen)for(const e of brand.B.values()){if(e.k<.12)continue;const d=Math.hypot(e.x-c.x,e.y-c.y,e.z-c.z);if(d<SICHT)W.push({q:e,d:d+1.5,x:e.x,y:e.y,z:e.z,k:(1.05+1.1*e.w)*(.45+.55*e.k),b:2.3-.5*e.w,r:.9*e.k,s:e.s})}
   for(const w of W)w.o=w.d*(this.L.some(l=>l.q===w.q)?.82:1);W.sort((a,b)=>a.o-b.o);W.length=Math.min(W.length,zahl)}
  for(const l of this.L)if(l.q){const w=W.find(w=>w.q===l.q);if(w){this.setze(l,w);w.hat=1;l.z=1-sm(w.d,SICHT-6,SICHT)}else l.z=0}
  for(const w of W)if(!w.hat){const l=this.L.find(l=>!l.q);if(!l)break;l.q=w.q;l.v=0;l.z=1-sm(w.d,SICHT-6,SICHT);this.setze(l,w)}
  this.n=0;for(const l of this.L){if(!l.q){l.p.x=0;continue}l.v+=kl(l.z-l.v,-dt*2.2,dt*2.2);if(l.v<=.001&&l.z<=0){l.q.koerper=0;l.q=null;l.v=0;l.p.x=0;continue}l.q.koerper=l.v;if(l.v>.001)this.n++}}
 setze(l,w){l.o.set(w.x,w.y,w.z,w.k);l.r=w.r;l.s=w.s;l.br=w.b}
 leere(){for(const l of this.L){if(l.q)l.q.koerper=0;l.q=null;l.v=0}this.n=0}
 // auf das kopierte Bild z malen
 male(z,tT){if(!this.n)return;this.baue();const K=this.K,c=K.C,w=U.uWind.value,wi=K.innen?0:Math.min(1.7,w.z)*.62;let sch=false;const hell=K.innen?.85:.46+.54*sm(K.himmelLicht(),.05,.9);
  this.L.forEach((l,i)=>{const M=this.M[i],u=M.material.uniforms;M.visible=!!l.q&&l.v>.001;if(!M.visible){l.p.x=0;return}const k=l.o.w,hF=1.20*k,hS=l.r>0?Math.min(11,6.5*Math.max(.8,k)+1):hF*1.5;u.uLehn.value.set(w.x*wi,w.y*wi);l.p.set(l.r*l.v,l.s,l.br,hS);if(l.r>0)sch=true;
   const L=hS*hS/(hS+2.2),ax=w.x*wi*L,az=w.y*wi*L,R0=.8*k*l.br,R1=l.r>0?.28*k*l.br+.155*hS*1.5:.7*k*l.br;l.a.set(Math.min(l.o.x-R0,l.o.x+ax-R1),l.o.y-.25*k,Math.min(l.o.z-R0,l.o.z+az-R1));l.b.set(Math.max(l.o.x+R0,l.o.x+ax+R1),l.o.y+hS,Math.max(l.o.z+R0,l.o.z+az+R1));
   M.position.copy(l.a).add(l.b).multiplyScalar(.5);M.scale.copy(l.b).sub(l.a);M.updateMatrixWorld();M.renderOrder=-M.position.distanceToSquared(c.position);u.tTiefe.value=tT;u.uGr.value.set(K.W,K.H);u.uNF.value.set(c.near,c.far);u.uJ.value=Q.zeit?takt.n%16:0;u.uDa.value=l.v;/* im Dunkeln ist das Auge weit offen: ohne diese Bremse waere die Flamme nachts ein heller Fleck ohne Zeichnung */u.uHe.value=hell*(l.br>1?.6+.4*hell:1);u.nS.value=Q.feuerraum>1?44:30;u.nF.value=Q.feuerraum>1?34:22});
  const so=U.uSonneF.value.g*Math.max(U.uSonne.value.y,0),kr=so/(so+2.6*K.himmelLicht());if(sch&&!K.innen&&!K.unter&&kr>.06){const u=this.mS.uniforms;u.tT.value=tT;u.iPV.value.multiplyMatrices(c.matrixWorld,c.projectionMatrixInverse);u.kp.value.copy(c.position);u.uKr.value=kr;K.voll(this.mS,z)}
  K.R.setRenderTarget(z);K.R.render(this.sz,c)}
}
