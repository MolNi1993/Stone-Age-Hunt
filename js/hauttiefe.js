// Haut mit Tiefe (V18). Licht dringt ein paar Millimeter ein und tritt daneben wieder aus, rot am weitesten. Der Hautstoff (tier.js, „mensch“) schreibt in den Alphakanal
// 2 + Glanzanteil; hier werden nur diese Bildpunkte in zwei Zuegen geglaettet, je Farbe verschieden weit und in echten Metern. Der Glanz bleibt dabei scharf.
// Werte unter 0 im Alphakanal gehoeren dem nassen Boden (kern.js, glanz_), 10 den Kleintieren; beides bleibt, wie es ist.
import {T,U,Q} from './kern.js';
const N=6;// Lesepunkte je Seite
export class Hautbild{
 constructor(K){this.K=K;this.nah=0;const v=x=>({value:x}),f=zug=>`uniform highp sampler2D tT;uniform sampler2D tF,tO;uniform vec2 ri;uniform float nah,fern,pf;uniform vec3 weit;
float tief(ivec2 g){float z=texelFetch(tT,g,0).r;return nah*fern/(fern-z*(fern-nah));}
void main(){ivec2 g=ivec2(gl_FragCoord.xy);vec4 m=texelFetch(tF,g,0);gl_FragColor=m;float k=m.a-1.;if(k<.05||m.a>3.2)return;
 float z=tief(g),R=pf/z,an=clamp(m.a-2.,0.,1.);vec3 mitte=${zug?'m.rgb':'m.rgb*(1.-an)'};/* unter einem halben Bildpunkt gibt es nichts zu glaetten */
 vec3 s=mitte,w=vec3(1.);if(R*weit.r>.35){float mx=min(R*weit.r*2.6,34.),dx=mx/${N}.;ivec2 gr=textureSize(tF,0);
  for(int i=-${N};i<=${N};i++){if(i==0)continue;float x=float(i)*dx;ivec2 h=g+ivec2(round(ri*x));if(h.x<0||h.y<0||h.x>=gr.x||h.y>=gr.y)continue;vec4 c=texelFetch(tF,h,0);if(c.a<1.5||c.a>3.2)continue;
   float dz=(tief(h)-z)/.011,r=x/R;vec3 q=exp(-r*r/(2.*weit*weit)-dz*dz);s+=q*${zug?'c.rgb':'c.rgb*(1.-clamp(c.a-2.,0.,1.))'};w+=q;}}
 s/=w;${zug?'vec3 o=texelFetch(tO,g,0).rgb,d=o*(1.-an);const vec3 L=vec3(.3,.55,.15);/* Poren, Brauen und Falten sind Farbe der Haut, nicht Licht: Helligkeit zum Teil zurueckholen */s*=pow(clamp(dot(d,L)/max(dot(s,L),1e-5),.4,2.5),.65);s=mix(o,s+o*an,min(k,1.));':'s=mix(m.rgb,s,min(k,1.));'}if(dot(s,s)<1e9)gl_FragColor.rgb=s;}`;
  const u=()=>({tT:v(null),tF:v(null),tO:v(null),ri:v(new T.Vector2),nah:v(.1),fern:v(9500),pf:v(900),weit:v(new T.Vector3(.0016,.0009,.0006))});this.m=[K.fsq(f(0),u()),K.fsq(f(1),u())]}
 // Haut in der Naehe? Sonst sparen wir uns beide Zuege. Die eigenen Haende zaehlen immer
 gibt(){const c=this.K.C.position;for(const t of this.K.koerper)if(t.wert?.mensch&&t.g.visible&&t.g.parent&&t.g.position.distanceToSquared(c)<100)return true;return false}
 rechne(q,tT){const K=this.K;if(!Q.haut||K.unter||!this.gibt())return q;if(!this.a||this.a.width!==K.W||this.a.height!==K.H){this.weg();const o={type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter};this.a=new T.WebGLRenderTarget(K.W,K.H,o);this.b=new T.WebGLRenderTarget(K.W,K.H,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false})}
  const c=K.C,pf=c.projectionMatrix.elements[5]*K.H*.5;for(let i=0;i<2;i++){const m=this.m[i].uniforms;m.tT.value=tT;m.tF.value=i?this.a.texture:q.texture;m.tO.value=q.texture;m.ri.value.set(i?0:1,i?1:0);m.nah.value=c.near;m.fern.value=c.far;m.pf.value=pf;K.voll(this.m[i],i?this.b:this.a)}return this.b}
 weg(){this.a?.dispose();this.b?.dispose();this.a=this.b=null}}
