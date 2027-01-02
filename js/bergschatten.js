// Bergschatten (V23): Die Schattenkarten reichen elfhundert Meter weit. Dahinter lagen Taeler auch bei tiefer Sonne im Licht. Hier sucht jeder Punkt der fernen Hoehenkarte zur Sonne hin
// nach dem hoechsten Kamm: heraus kommt, ab welcher Hoehe dort noch Sonne scheint (r), wie weich die Grenze ist (g) und ab wo das gilt (b). Gelaende und ferne Baeume lesen das je Ecke (bergSch in kern.js).
// Gerechnet wird nur, wenn die Sonne weitergewandert ist oder die Mitte der Fernkarte, und dann in acht Streifen ueber acht Bilder
import * as T from 'three';import {U,Q} from './kern.js';
const N=512,STREIFEN=8;
export class Bergschatten{
 constructor(W){this.W=W;const K=this.K=W.K;this.an=0;this.i=-1;this.stand='';
  this.rt=[0,1].map(()=>new T.WebGLRenderTarget(N,N,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping}));for(const r of this.rt)r.scissorTest=true;
  this.m=K.fsq(`uniform highp sampler2D tHA;uniform vec2 mi;uniform vec3 s;uniform mat4 fm;
void main(){vec2 p=(u-.5)*8192.;p+=8192.*floor((mi-p)/8192.+.5);float h0=textureLod(tHA,u,0.).r,l=max(length(s.xz),1e-3),ta=max(s.y/l,.01),H=-999.,D=0.,t=28.;vec2 L=s.xz/l;
 for(int i=0;i<96;i++){vec2 w=p+L*t;if(max(abs(w.x-mi.x),abs(w.y-mi.y))>4088.)break;float h=textureLod(tHA,w/8192.+.5,0.).r-ta*t;if(h>H){H=h;D=t;}t+=16.+t*.02;}
 vec3 f=(fm*vec4(p.x,h0,p.y,1.)).xyz;gl_FragColor=vec4(H,D*.014+4.,max(smoothstep(.43,.492,max(abs(f.x-.5),abs(f.y-.5))),step(1.,f.z)),1.);}`,{tHA:W.t.tHA,mi:W.t.uWM||{value:new T.Vector2},s:{value:new T.Vector3(0,1,0)},fm:{value:new T.Matrix4}});
  K.vorBild.push(()=>this.male())}
 male(){const K=this.K;if(!Q.bergsch||K.innen||!this.W.t.tHA.value)return;
  if(this.i<0){const e=U.uFM.value.elements,k=e.map(x=>x.toFixed(6)).join();if(k===this.stand)return;/* nach einem Sprung alles auf einmal */const w=e[12]-(this.wo?.[0]??1e9),v=e[13]-(this.wo?.[1]??1e9);this.alles=Math.hypot(w,v)>.25;this.wo=[e[12],e[13]];this.stand=k;this.i=0;this.m.uniforms.s.value.copy(U.uSonne.value);this.m.uniforms.fm.value.copy(U.uFM.value)}
  const z=this.rt[1-this.an],h=N/STREIFEN;if(this.alles){z.scissor.set(0,0,N,N);this.i=STREIFEN}else z.scissor.set(0,h*this.i++,N,h);K.voll(this.m,z);if(this.i>=STREIFEN){this.i=-1;this.an=1-this.an;U.tBerg.value=z.texture}}
}
