// Dunst im Raum: Der Blickkegel ist in Zellen geteilt (Breite x Hoehe x Tiefe, die Tiefe nach hinten immer groeber). Jede Zelle weiss, wie dicht die Luft dort ist und
// wie viel Licht sie zum Auge streut: Sonnenstrahlen durch Baeume, Morgennebel in Senken und ueber dem Wasser, der Schein um Feuer und Fackel. Danach wird von vorn nach
// hinten aufsummiert, und jeder Bildpunkt liest sein Ergebnis an der eigenen Entfernung ab. Die Zellen liegen als Kacheln in einem flachen Bild, denn WebGL2 kann nicht
// in alle Lagen eines Raumbilds zugleich schreiben. Jedes Bild tastet etwas versetzt ab und mischt sich mit dem vorigen, darum reicht ein Blick je Zelle
import {T,U,Q,LICHT,lichtDef,dunstForm,dunstMass} from './kern.js';import {GEL} from './welt.js';
const halton=(i,b)=>{let f=1,r=0;for(;i>0;i=Math.floor(i/b)){f/=b;r+=f*(i%b)}return r},VERSATZ=Array.from({length:16},(_,i)=>[halton(i+1,2),halton(i+1,3),halton(i+1,5)]);
export class Dunst{
 // misch: Dichte des Bodennebels je Meter, hoch: seine Hoehe in Metern, luft: wie viel die Luft vom Feuerschein streut
 constructor(S){this.S=S;const K=this.K=S.K;K.Du=this;this.misch=0;this.hoch=2;this.luft=.004;this.stufe=0}
 baue(){if(this.stufe===Q.dunst)return;for(const r of this.b||[])r.dispose();this.stufe=Q.dunst;this.neu=true;if(!Q.dunst){this.b=null;return}
  const[x,y]=dunstMass(),K=this.K,v=x=>({value:x}),lic=LICHT.replace('precision highp float;precision highp int;',''),o={type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false};
  this.b=[0,1,2,3].map(()=>new T.WebGLRenderTarget(x,y,o));
  this.mZ=K.fsq(lic+GEL+dunstForm()+/*glsl*/`uniform sampler2D tAlt;uniform mat4 iPV,aPV;uniform vec3 kp,ka,uJ,uD;uniform float dicht,uNeu,uInnen;
vec3 strahl(vec2 c){vec4 p=iPV*vec4(c/vec2(GX,GY)*2.-1.,1.,1.);return normalize(p.xyz/p.w-kp);}
void main(){ivec2 g=ivec2(gl_FragCoord.xy),c=g%ivec2(GX,GY);int k=g.y/GY*SP+g.x/GX;
 vec3 v=strahl(vec2(c)+uJ.xy),q=kp+v*abst((float(k)+uJ.z)/float(GZ));float mu=dot(v,uSonne);vec3 e=vec3(0.);float a=0.;
 if(uInnen<.5){
  float r=textureLod(uRausch,q.xz*.008+uZeit*.004*uWind.xy+q.y*.01,0.).r,d=dicht*exp(-max(q.y,0.)*.035)*(.45+1.1*r);
  // Bodennebel: liegt auf Wasser und in Senken, zieht in Schwaden mit dem Wind
  if(uD.x>0.){float b=max(hoehe(q.xz),uPegel),h=q.y-b;if(h<uD.y*5.){vec2 w=uWind.xy*uZeit*.35;float n=textureLod(uRausch,(q.xz-w)*.013+q.y*.03,0.).r*.55+textureLod(uRausch,(q.xz-w*1.7)*.047-q.y*.06,0.).g*.45;
   float o=uD.y*(.35+1.5*n);a=uD.x*exp(-max(h,0.)/o)*smoothstep(.34,.66,n)*smoothstep(26.,3.,b)*smoothstep(WEITE,120.,distance(q,kp));}}
  float sh=1.;bool ok=false;for(int m=0;m<3;m++){vec3 s=(uSM[m]*vec4(q,1.)).xyz;if(all(lessThan(abs(s.xy-.5),vec2(.48)))&&s.z<1.&&s.z>0.){sh=textureLod(uSchatten,vec3(s.xy*.5+vec2(m==1?.5:0.,m==2?.5:0.),s.z),0.);ok=true;break;}}
  if(!ok){vec3 s=(uFM*vec4(q,1.)).xyz;if(all(lessThan(abs(s.xy-.5),vec2(.49)))&&s.z<1.)sh=textureLod(uFern,s,0.);}
  sh*=wolken(q);const float G=.72;float ph=(1.-G*G)/(4.*PI*pow(1.+G*G-2.*G*mu,1.5))+.03,pn=ph*.55+.045;
  e=uSonneF*sh*(d*ph+a*pn)+a*umgebung(vec3(0.,1.,0.))/PI*.80;}
 // Feuer und Fackel: Schein in der Luft, mit den Schatten derer, die davor stehen
 for(int i=0;i<FEUER;i++){vec3 d=uFeuer[i].xyz-q;float r2=dot(d,d);if(uFeuer[i].w<=0.||r2>500.)continue;float r=sqrt(r2),h=1.;
#ifdef FS
  if(i<FSL&&r>.4)h=feuerSch(i,q,d/r,r);
#endif
  float f=1.-r2/500.;/* die Fackel in der eigenen Hand legt in der Hoehle sonst einen Schleier vor die Wandbilder */if(i==1)h*=1.-.9*uInnen;e+=uFeuerF*uFeuer[i].w*(uD.z+a)*.0796*h*f*f/(.35+r2);}
 vec4 neu=vec4(max(e,0.),a);
 // dieselbe Stelle im vorigen Bild
 if(uNeu<.5){vec3 m=kp+strahl(vec2(c)+.5)*abst((float(k)+.5)/float(GZ));vec4 p=aPV*vec4(m,1.);if(p.w>0.){vec2 s=p.xy/p.w*.5+.5;float x=lage(distance(m,ka))*float(GZ)-.5;if(all(greaterThan(s,vec2(0.)))&&all(lessThan(s,vec2(1.)))&&x<float(GZ)-.5){x=clamp(x,0.,float(GZ)-1.001);int n=int(x);vec4 h=mix(dunstLage(tAlt,s,n),dunstLage(tAlt,s,n+1),x-float(n));if(dot(h,h)<1e8)neu=mix(h,neu,.075);}}}
 gl_FragColor=neu;}`,{...U,...this.S.W.t,tAlt:v(null),iPV:v(new T.Matrix4),aPV:v(new T.Matrix4),kp:v(new T.Vector3),ka:v(new T.Vector3),uJ:v(new T.Vector3),uD:v(new T.Vector3),dicht:v(0),uNeu:v(1),uInnen:v(0)},{defines:{...lichtDef(),FEUER:4}});
  // Aufsummieren in zwei Schritten: erst innerhalb von acht Lagen, dann die Achterbloecke hintereinander. So liest keine Zelle mehr als acht andere
  this.mS=K.fsq(dunstForm()+/*glsl*/`uniform sampler2D t;uniform float zwei;
void main(){ivec2 g=ivec2(gl_FragCoord.xy),c=g%ivec2(GX,GY);int k=g.y/GY*SP+g.x/GX,b=k/8;vec3 S=vec3(0.);float D=1.;
 if(zwei<.5){for(int i=b*8;i<=k;i++){vec4 e=texelFetch(t,c+ecke(i),0);float ds=abst(float(i+1)/float(GZ))-abst(float(i)/float(GZ)),w=exp(-e.a*ds);S+=D*e.rgb*(e.a>1e-5?(1.-w)/e.a:ds);D*=w;}}
 else{for(int i=0;i<b;i++){vec4 e=texelFetch(t,c+ecke(i*8+7),0);S+=D*e.rgb;D*=e.a;}vec4 e=texelFetch(t,g,0);S+=D*e.rgb;D*=e.a;}
 gl_FragColor=vec4(S,D);}`,{t:v(null),zwei:v(0)})}
 // einmal je Bild, wenn Schatten und Tiefe stehen. c: Kamera (ohne den Versatz der zeitlichen Glaettung waere es dasselbe)
 rechne(c,dicht,innen){this.baue();if(!this.b)return null;const K=this.K,u=this.mZ.uniforms,[a,b,s1,s2]=this.b,sprung=!this.ka||this.ka.distanceTo(c.position)>6||this.war!==innen;
  const nr=this.nr=((this.nr??-1)+1)%16;u.iPV.value.multiplyMatrices(c.matrixWorld,c.projectionMatrixInverse);u.kp.value.copy(c.position);u.uJ.value.set(...VERSATZ[nr]);u.dicht.value=dicht;u.uD.value.set(innen?0:this.misch,this.hoch,innen?.020:this.luft);u.uInnen.value=innen?1:0;
  u.uNeu.value=this.neu||sprung||K.lumNeu===true?1:0;if(this.ka){u.aPV.value.copy(this.aPV);u.ka.value.copy(this.ka)}u.tAlt.value=a.texture;K.voll(this.mZ,b);this.b[0]=b;this.b[1]=a;
  (this.aPV??=new T.Matrix4).multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);(this.ka??=new T.Vector3).copy(c.position);this.war=innen;this.neu=false;
  const s=this.mS.uniforms;s.t.value=b.texture;s.zwei.value=0;K.voll(this.mS,s1);s.t.value=s1.texture;s.zwei.value=1;K.voll(this.mS,s2);return s2.texture}
}
