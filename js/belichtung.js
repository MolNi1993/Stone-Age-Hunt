// Oertliche Belichtung (V23): Dunkler Waldboden und heller Himmel im selben Bild, ohne dass eines davon verschwindet.
// Drei gedachte Aufnahmen (heller, wie sie ist, dunkler) werden ueber eine Bildpyramide verschmolzen, wie man es mit Belichtungsreihen macht. Gerechnet wird in einem Viertel der Groesse;
// heraus kommt je Bildpunkt, um wie viele Blendenstufen er heller oder dunkler wird. Das Endbild (kern.js) uebertraegt es kantentreu auf die volle Groesse.
import * as T from 'three';
const v=x=>({value:x});
// So hell sieht ein Wert nach der Filmkurve aus (grob genug fuer die Gewichte) und zurueck
const KURVE=`float tm(float x){x*=1.9;return sqrt(x/(1.+x));}float zur(float y){y=min(y*y,.985);return y/(1.-y)/1.9;}float hl(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}`;
export class Belichtung{
 constructor(K){this.K=K;
  this.mA=K.fsq(KURVE+`uniform sampler2D t,tL;uniform float ev,mn,mx,anp;uniform vec2 st;void main(){float l=clamp(texture2D(tL,vec2(.5)).r,mn,mx),h=max(hl(min(texture2D(t,u).rgb,vec3(200.)))*ev*.235/pow(l,anp),1e-5);gl_FragColor=vec4(tm(h*exp2(st.x)),tm(h),tm(h*exp2(-st.y)),log2(h));}`,{t:v(null),tL:v(null),ev:v(1),mn:v(.05),mx:v(4),anp:v(.75),st:v(new T.Vector2(2,1.5))});
  this.mG=K.fsq(`uniform sampler2D t;void main(){vec3 d=(texture2D(t,u).rgb-.46)/.16,w=exp(-.5*d*d)+1e-4;gl_FragColor=vec4(w/(w.r+w.g+w.b),1.);}`,{t:v(null)});
  // von der groebsten Stufe zur feinsten: was eine Stufe an Feinheit dazubringt, kommt von der Aufnahme, die dort am besten liegt. Zelte statt Kaesten, sonst sieht man die Stufen
  this.mF=K.fsq(KURVE+`uniform sampler2D t,tG;uniform float n;
vec4 zelt(sampler2D s,vec2 q,float m){vec2 p=.5*exp2(m)/vec2(textureSize(s,0));return .25*(textureLod(s,q+vec2(-p.x,-p.y),m)+textureLod(s,q+vec2(p.x,-p.y),m)+textureLod(s,q+vec2(-p.x,p.y),m)+textureLod(s,q+p,m));}
void main(){vec3 gr=zelt(t,u,n).rgb;float a=dot(gr,zelt(tG,u,n).rgb);for(float m=n-1.;m>=0.;m-=1.){vec3 f=m<.5?textureLod(t,u,0.).rgb:zelt(t,u,m).rgb;a+=dot(f-gr,zelt(tG,u,m).rgb);gr=f;}
 vec4 h=textureLod(t,u,0.);float e=log2(zur(clamp(a,.01,.99))/zur(clamp(h.g,.01,.99)));/* helle Stellen nur halb so weit zuruecknehmen, sonst werden weisse Wolken grau */gl_FragColor=vec4(clamp(e<0.?e*.45:e,-2.2,2.2),h.a,0.,1.);}`,{t:v(null),tG:v(null),n:v(6)})}
 groesse(A,E){const a=Math.max(2,A>>2),b=Math.max(2,E>>2);if(this.a===a&&this.b===b&&this.L)return;for(const k of['L','G','F'])this[k]?.dispose();this.a=a;this.b=b;const o={type:T.HalfFloatType,depthBuffer:false};
  for(const k of['L','G'])this[k]=new T.WebGLRenderTarget(a,b,{...o,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});this.F=new T.WebGLRenderTarget(a,b,{...o,generateMipmaps:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter})}
 // viertel: das Bild in einem Viertel der Groesse (erste Stufen des Lichtscheins, vor dem Aufaddieren)
 rechne(viertel,L){const K=this.K;this.groesse(K.AW,K.AH);const a=this.mA.uniforms;a.t.value=viertel.texture;a.tL.value=K.lum[0].texture;a.ev.value=L.belicht;a.mn.value=L.min;a.mx.value=L.max;a.anp.value=L.anpass;K.voll(this.mA,this.L);
  this.mG.uniforms.t.value=this.L.texture;K.voll(this.mG,this.G);const f=this.mF.uniforms;f.t.value=this.L.texture;f.tG.value=this.G.texture;f.n.value=Math.max(2,Math.floor(Math.log2(Math.min(this.a,this.b)))-3);K.voll(this.mF,this.F);return this.F.texture}}
// Im Endbild: aus neun Nachbarn eine Gerade „Helligkeit -> Blendenstufen“ legen und an der wahren Helligkeit ablesen. So laeuft nichts ueber Kanten
export const OERTLICH=/*glsl*/`float oertlich(sampler2D s,vec2 q,float h){vec2 g=vec2(textureSize(s,0)),p=q*g-.5,b=floor(p),f=p-b;float W=0.,x=0.,y=0.,xx=0.,xy=0.;for(int j=-1;j<=2;j++)for(int i=-1;i<=2;i++){vec2 d=(vec2(i,j)-f)*.62;float w=exp(-dot(d,d)*1.1);vec2 e=texelFetch(s,ivec2(clamp(b+vec2(i,j),vec2(0.),g-1.)),0).rg;W+=w;x+=w*e.g;y+=w*e.r;xx+=w*e.g*e.g;xy+=w*e.g*e.r;}
 x/=W;y/=W;float va=xx/W-x*x,ko=xy/W-x*y,a=ko/(va+.06);return clamp(a*(h-x)+y,-2.2,2.2);}`;
