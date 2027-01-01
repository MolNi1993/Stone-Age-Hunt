// Wasser aus einem Wellenspektrum: Statt eines Rauschbilds liegen drei Kacheln auf dem Wasser, in denen echte Wellenzuege laufen, lange (31 m), mittlere (7 m) und kurze
// (1,7 m, bis zu Kraeuselwellen von wenigen Zentimetern). Jede besteht aus NZ Wellen, die genau in die Kachel passen; jede laeuft so schnell, wie es Wasser ihrer Laenge tut
// (Schwere und Oberflaechenspannung). Wie steil sie sind und wohin sie laufen, bestimmt der Wind. Die grossen Wellen, auf denen Boote schaukeln, rechnet weiter see.js.
// Die Kachel traegt in rg die Steigung, in b die Hoehe (in Standardabweichungen, fuer Schaum auf den Kaemmen), in a das Quadrat der Steigung: Daraus wird in der Ferne,
// wo einzelne Wellen kleiner als ein Bildpunkt sind, die Breite der Sonnenstrasse
import {T,Q,schaerf} from './kern.js';import {see} from './see.js';
const NZ=44,L=[31,7.3,1.7],ZAHL=[[5,26],[5,30],[5,34]],G=256;
let saat=91;const zuf=()=>{saat=Math.imul(saat^saat>>>15,2246822519)+0x9e3779b9>>>0;saat^=saat>>>13;return(saat>>>0)/4294967296};
const WELLEN=L.map((l,n)=>{const W=[];while(W.length<NZ){const[a,b]=ZAHL[n],m=a*Math.pow(b/a,(W.length+zuf())/NZ),w=zuf()*Math.PI*2,x=Math.round(m*Math.cos(w)),z=Math.round(m*Math.sin(w)),r=Math.hypot(x,z);if(r<a*.8||W.some(q=>q.x===x&&q.z===z))continue;const k=2*Math.PI/l*r;W.push({x,z,k,dx:x/r,dz:z/r,w:Math.sqrt(9.81*k+7.4e-5*k*k*k),p:zuf()*6.283,g:.75+.5*zuf()})}return W});
export class Spektrum{
 constructor(K){this.K=K;this.t=0;this.u={tS0:{value:null},tS1:{value:null},tS2:{value:null},uSpe:{value:new T.Vector4(.1,.1,.1,0)}};this.F=L.map(()=>new Float32Array(NZ*4));this.nr=0}
 baue(){this.r=L.map((_,i)=>new T.WebGLRenderTarget(G,G,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,anisotropy:Q.aniso}));for(const r of this.r)schaerf(r.texture);
  this.m=this.K.fsq(`uniform vec4 w[${NZ}];uniform float uH;void main(){vec2 s=vec2(0.);float h=0.;for(int i=0;i<${NZ};i++){vec4 q=w[i];float a=6.2831853*dot(q.xy,u)+q.z,l=inversesqrt(dot(q.xy,q.xy));s+=q.w*q.xy*l*cos(a);h+=q.w*l*sin(a);}
 /* Kaemme spitzer als Taeler */h*=uH;s*=1.+.42*clamp(h,-1.6,2.2);gl_FragColor=vec4(s,h,dot(s,s));}`,{w:{value:null},uH:{value:1}});for(let i=0;i<3;i++)this.u['tS'+i].value=this.r[i].texture}
 // wx, wz: wohin der Wind weht; seine Staerke kommt geglaettet aus see.js (.5 ruhig, ab 1.7 Sturm)
 schritt(dt,wx,wz){this.t+=dt;const l=Math.hypot(wx,wz)||1;this.wx=wx/l;this.wz=wz/l}
 male(){if(!Q.welle)return;const neu=!this.r;if(neu)this.baue();const st=Math.max(0,see.stark),u=1.2+5.6*st,mss=(.0015+.00512*u)*.86,U4=this.u.uSpe.value;
  // je Bild eine Kachel; die kurze jedes zweite, weil sie sich am schnellsten aendert
  const dran=neu?[0,1,2]:[[2],[1],[2],[0]][this.nr++&3];
  for(const i of dran){const F=this.F[i],W=WELLEN[i],eng=[2.4,1.4,.7][i];let S=0,H=0;for(let j=0;j<NZ;j++){const q=W[j],c=q.dx*this.wx+q.dz*this.wz,a=q.g*(.06+(c>0?Math.pow(c,eng):0));F[j*4+3]=a;S+=a*a}
   const s=Math.sqrt(mss*[.24,.33,.43][i]*2/S);for(let j=0;j<NZ;j++){const q=W[j],o=j*4,a=F[o+3]*=s;F[o]=q.x;F[o+1]=q.z;F[o+2]=(q.p-q.w*this.t)%6.2831853;const r=Math.hypot(q.x,q.z);H+=a*a/(r*r)*.5}
   const v=this.m.uniforms;v.w.value=this.W4??=Array.from({length:NZ},()=>new T.Vector4);this.W4.forEach((q,j)=>q.fromArray(F,j*4));v.uH.value=1/Math.sqrt(H);this.K.voll(this.m,this.r[i]);U4.setComponent(i,Math.sqrt(mss*[.24,.33,.43][i]))}
  U4.w=st}
}
// In der Ferne ist eine Kachel nur noch wenige Bildpunkte gross und wiederholt sich als Raster. fern() blendet sie aus, sobald sie keine 40 Bildpunkte mehr misst (l Kachel,
// L Abstand). Was an Steilheit unter die Bildpunkte faellt (s.w), stand frueher als Quadratmittel minus Quadrat der Steigung da. Zwischen den Punkten der Kachel wird beides nur
// gerade gemittelt, die Differenz zeichnete deshalb ein feines Raster auf die ferne See (v21/werk/gitterteile.js). Jetzt glatt: Mittel der Kachel (ihre kleinste Stufe) mal Anteil der
// Wellen, die kuerzer als zweieinhalb Bildpunkte sind; eng() sagt ihn aus Abstand und Wellenzahl (u bis o Wellen je Kachel, gleichmaessig im Logarithmus)
// Fuer den Wasserstoff. spek(): Steigung (xy), Hoehe der mittleren Wellen (z) und was an Steilheit unter die Bildpunkte faellt (w). f: Anteil des Winds (Fluss und Ufer weniger)
export const SPEK=/*glsl*/`uniform sampler2D tS0,tS1,tS2;uniform vec4 uSpe;
vec4 spekLage(sampler2D t,vec2 q,float l){return texture(t,q/l);}
// Lage um r (cos, sin) gedreht, die Steigung zurueckgedreht
vec4 spekDreh(sampler2D t,vec2 q,float l,vec2 r){mat2 m=mat2(r.x,-r.y,r.y,r.x);vec4 v=texture(t,m*q/l);v.xy=v.xy*m;return v;}
float fern(float l,float L){return 1.-smoothstep(.025,.075,L*.93/uGr.y/l);}
float eng(float l,float u,float o,float L){return 1.-clamp(log(l*uGr.y/(2.3*L*u))/log(o/u),0.,1.);}
vec4 spek(vec2 q,float see,vec2 st,float L){vec4 s;float gr=mix(.055/max(uSpe.y,.02),1.,see),kl=mix(.075/max(uSpe.z,.02),1.,see);
 vec4 a=spekLage(tS0,q,${L[0].toFixed(1)})*see,b,c;
 /* Von weitem sah man auf offener See, dass sich die lange Kachel alle 31 m wiederholt. Darum dort eine zweite Lage, gedreht und groesser: beide zusammen wiederholen sich nirgends */
 if(see>.98){vec4 g=spekLage(tS0,mat2(.921,.390,-.390,.921)*q+vec2(7.3,2.9),43.7);g.xy=g.xy*mat2(.921,.390,-.390,.921);a=vec4((a.xyz+g.xyz)*.7071,.5*(a.w+g.w));}
 if(see>.98){b=spekLage(tS1,mat2(.96,-.28,.28,.96)*q,${L[1].toFixed(1)});b.xy=b.xy*mat2(.96,-.28,.28,.96);c=spekLage(tS2,q,${L[2].toFixed(1)});}
 else{/* Fluss: Die Kacheln treiben mit der Stroemung. Zwei Lagen loesen sich ab, sonst zerrt die ungleiche Stroemung sie auseinander */b=c=vec4(0.);float ph=uZeit*.30;for(int i=0;i<2;i++){float f=fract(ph+float(i)*.5),g=1.-abs(f*2.-1.);vec2 u=q-st*(f-.5)*3.3+float(i)*3.7;/* zwei verschieden gedrehte Groessen, sonst sieht man von weitem ein Gitter */b+=g*(spekDreh(tS1,u,${L[1].toFixed(1)},vec2(.960,.280))+spekDreh(tS1,u+1.9,9.7,vec2(.819,-.574)))*vec4(.7071,.7071,.7071,.5);c+=g*spekDreh(tS2,u,${L[2].toFixed(1)},vec2(.906,-.423));}b*=gr;c*=kl;b.w*=gr;c.w*=kl;}
 float fb=fern(${L[1].toFixed(1)},L),fc=fern(${L[2].toFixed(1)},L);b.xyz*=fb;c.xyz*=fc;
 s.xy=a.xy+b.xy+c.xy;s.z=a.z*.55+b.z*.45;s.w=textureLod(tS0,vec2(.5),9.).w*see*see*eng(${L[0].toFixed(1)},${ZAHL[0].map(x=>x.toFixed(1))},L)+textureLod(tS1,vec2(.5),9.).w*gr*gr*(1.-fb*fb*(1.-eng(${L[1].toFixed(1)},${ZAHL[1].map(x=>x.toFixed(1))},L)))+textureLod(tS2,vec2(.5),9.).w*kl*kl*(1.-fc*fc*(1.-eng(${L[2].toFixed(1)},${ZAHL[2].map(x=>x.toFixed(1))},L)));return s;}`;
