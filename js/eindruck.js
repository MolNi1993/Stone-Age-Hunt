// Eindruecke im Boden (V15): Fuesse, Hufe und gefallene Koerper druecken Schnee, Sand und nasse Erde wirklich ein. Aus den Listen der Spuren
// (spuren.js) entsteht von oben gesehen eine Tiefenkarte von 32 m um die Kamera; der Boden (welt.js, DRUCK) rechnet daraus Vertiefung,
// aufgeworfenen Rand und Eigenschatten. Es gibt keinen Zustand auf der Grafikkarte: die Karte wird aus den Listen neu gemalt, sobald sich etwas aendert.
import {T,U,Q,schaerf} from './kern.js';import {drinnen} from './modus.js';import {WUESTE} from './wueste.js';
// tDr: r Tiefe, g aufgeworfener Rand. uDr: Mitte x und z, 1/Breite, 1 sobald die Karte gilt
export const DR={tDr:{value:null},uDr:{value:new T.Vector4(0,0,1/32,0)}};
// wie sehr die Karte an einer Stelle gilt: zum Rand und in die Ferne laeuft sie aus (Boden und Aufkleber muessen dasselbe rechnen)
export const DRRAND=`uniform vec4 uDr;float drRand(vec2 p,float L){vec2 q=abs((p-uDr.xy)*uDr.z);return uDr.w*smoothstep(.5,.44,max(q.x,q.y))*smoothstep(25.,18.,L);}`;
export const DRUCK=`${DRRAND}uniform sampler2D tDr;
#if DRUCK>1
#define DN 18
#define DS 8
#define DLOD 5.
#else
#define DN 11
#define DS 5
#define DLOD 4.
#endif
float drS=1.,drD=0.,drN=0.;vec2 drG=vec2(0.),drV=vec2(0.);
float drH(vec2 u,float l){vec2 a=textureLod(tDr,u,l).rg;return a.g*.34*(1.-a.r)-a.r;}
// V Blick, T Tiefe in Metern, fx und fy: Schritt je Bildpunkt. Liefert, um wie viel sich der getroffene Punkt verschiebt
vec2 druck(vec2 p,vec3 V,float T,vec2 fx,vec2 fy){vec2 u0=(p-uDr.xy)*uDr.z+.5;float px=float(textureSize(tDr,0).x),lod=max(0.,log2(max(length(fx),length(fy))*uDr.z*px)-.7),t=T*uDr.z;
 vec2 sc=V.xz/max(V.y,.24)*t;float st=1.34/float(DN),h=.34-st*ign(gl_FragCoord.xy)*.7,a=0.,a0=-1.;vec2 u=u0+sc*h;
 for(int i=0;i<DN;i++){a=drH(u,lod);if(a>=h)break;a0=a;h-=st;u-=sc*st;}
 if(a>=h){float q=clamp((a-h)/max(a-a0+st,1e-3),0.,1.);h+=st*q;u+=sc*st*q;}
 float e=1.2*exp2(lod)/px;drG=vec2(drH(u+vec2(e,0.),lod)-drH(u-vec2(e,0.),lod),drH(u+vec2(0.,e),lod)-drH(u-vec2(0.,e),lod))*t/(2.*e);
 if(uSonne.y>.02){vec2 so=uSonne.xz/max(uSonne.y,.17)*t;float d=0.,re=.34-h;for(int i=1;i<=DS;i++){float f=(float(i)-.5*ign(gl_FragCoord.yx))/float(DS);d=max(d,drH(u+so*re*f,lod+.3)-h-re*f-.05);}drS=1.-sat(d*5.);}
 drD=sat(-h);return (u-u0)/uDr.z;}`;
const V_=`attribute vec4 iA,iB;uniform vec4 uDr;uniform float uAlle;varying vec2 q;varying float vT,vS,vK;
void main(){q=position.xz*1.35;vT=floor(iB.w+.001);float f=fract(iB.w+.001);vS=fract(iA.x*7.3+iA.z*3.1);
 // Schuhe und Mulden tragen im Nachkomma ihr Alter, Faehrten der Tiere das Zeichen fuer weichen Boden
 bool alt=vT==8.||vT==11.;vK=clamp(iA.w*3.2+.12,0.,1.)*(alt?1.-smoothstep(0.,.4,f):1.);
 float s=sin(iB.z),c=cos(iB.z);vec2 p=iA.xz+vec2(-c,s)*q.x*iA.w+vec2(s,c)*q.y*iA.w;gl_Position=vec4((p-uDr.xy)*uDr.z*2.,0.,1.);
 if(iA.w<=0.||vT<.5||(uAlle<.5&&!alt&&f<.1))gl_Position=vec4(0.,0.,-9.,1.);}`;
// dieselben Formen wie in spuren.js, hier als Abstand: unter 1 ist innen
const F_=`uniform sampler2D uRausch;varying vec2 q;varying float vT,vS,vK;float ell(vec2 p,vec2 c,vec2 r){return length((p-c)/r);}
void main(){vec2 v=vec2(q.x,-q.y);vec4 n2=texture(uRausch,q*.9+vS*3.);float d=9.;
 if(vT<1.5)d=min(ell(q,vec2(-.26,0.),vec2(.24,.72)),ell(q,vec2(.26,0.),vec2(.24,.72)));
 else if(vT<2.5){d=ell(v,vec2(0.,.35),vec2(.42,.36));for(int i=0;i<4;i++){float t=(float(i)-1.5)*.32;d=min(d,ell(v,vec2(t,-.30-.18*(1.-abs(t)*1.6)),vec2(.15,.24)));}}
 else if(vT<3.5)d=length(q);
 else if(vT<4.5)d=ell(v,vec2(0.,-.02),vec2(.62,.74));
 else if(vT<5.5){d=min(ell(v,vec2(0.,.16),vec2(.56,.27)),ell(v,vec2(.05,.62),vec2(.33,.30)));for(int i=0;i<5;i++){float t=(float(i)-2.)*.25;d=min(d,ell(v,vec2(t,-.33-.10*(1.-abs(t)*1.7)),vec2(.115,.15)));}}
 else if(vT<6.5){d=ell(v,vec2(0.,.22),vec2(.56,.50));for(int i=0;i<3;i++){float t=(float(i)-1.)*.52;d=min(d,ell(v,vec2(t,-.42+.55*abs(t)),vec2(.23,.30)));}}
 else if(vT<7.5)d=min(ell(v,vec2(0.,.62),vec2(.26,.28)),min(ell(v,vec2(.06,.18),vec2(.20,.36)),ell(v,vec2(0.,-.34),vec2(.36,.36))));
 else if(vT<8.5)d=min(ell(v,vec2(0.,-.30),vec2(.37,.55)),ell(v,vec2(0.,.50),vec2(.29,.38)));
 else if(vT<9.5)d=min(min(ell(v,vec2(-.14,-.02),vec2(.25,.74)),ell(v,vec2(-.15,-.86),vec2(.07,.13))),ell(v,vec2(.36,.22),vec2(.15,.42)));
 else if(vT<10.5)d=ell(v,vec2(.05*sin(v.y*2.6),0.),vec2(.13,.92));
 else{vec4 n=texture(uRausch,q*.31+vS);d=ell(q,vec2(0.),vec2(.50,.86))+(n.r-.5)*.9+(n2.g-.5)*.3;}
 d+=(n2.r-.5)*.24;bool gross=vT>10.5;float a=gross?smoothstep(1.05,.35,d):smoothstep(1.12,.66,d),r=smoothstep(.96,1.14,d)*smoothstep(1.62,1.18,d);
 // Ferse und Ballen tiefer als die Mitte des Fusses
 if(vT>7.5&&vT<8.5)a*=.80+.20*smoothstep(.10,.45,abs(v.y+.02));
 a*=vK;r*=vK*(gross?.45:.8);if(a+r<.004)discard;gl_FragColor=vec4(a,r,0.,1.);}`;
const _n=new T.Vector3,_f=new T.Vector3;
// gibt der Boden hier auch ohne Schneedecke nach? Sand der Wueste, Schnee am Eismeer, vom Regen aufgeweichte Erde. Gilt auf jeder Stufe, auch ohne Fussabdruecke (Klang, Schmutz)
export function weicherBoden(S,x,z){const W=S.W;if(S.K.innen||drinnen({x,z}))return false;
  if(W.weit){const ku=W.kueste?.(x,z);if(ku)return ku.hoch>.5&&ku.eis<.4;if(x<WUESTE.ab){const o=W.land.rechne(x,z);if(o.wu>.5)return o.sand>.35}}
  return U.uNass.value>.35&&W.hoehe(x,z)>.06&&W.maske(x,z,2)<.4&&W.normale(x,z,_n).y>.82}
export class Eindruck{
 // Sp Faehrten, Sf Stiefel im Schnee, Sb Stiefel und Mulden in Sand, Schlamm und Schnee
 constructor(S){this.S=S;this.K=S.K;this.W=S.W;this.Q=[S.Sp,S.Sf,S.Sb];const n=Q.druck>1?2048:1024;
  this.rt=new T.WebGLRenderTarget(n,n,{format:T.RGFormat,type:T.UnsignedByteType,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,anisotropy:Q.aniso});schaerf(this.rt.texture);DR.tDr.value=this.rt.texture;
  this.Z=new T.Scene;this.Z.matrixAutoUpdate=false;this.C=new T.Camera;this.u=this.Q.map((q,i)=>{const u={uDr:DR.uDr,uRausch:U.uRausch,uAlle:{value:i===2?1:0}},m=new T.ShaderMaterial({uniforms:u,vertexShader:V_,fragmentShader:F_,depthTest:false,depthWrite:false,side:T.DoubleSide,transparent:true,blending:T.CustomBlending,blendEquation:T.MaxEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor});m.name='eindruck';const M=new T.Mesh(q.g,m);M.frustumCulled=false;this.Z.add(M);return u});
  S.Sb.M.visible=false;S.Sp.weich=(x,z)=>this.weich(x,z);this.st='';this.t=0;this.K.vorBild.push(()=>this.male())}
 weich(x,z){return weicherBoden(this.S,x,z)}
 // Mulde, wo ein Koerper liegen bleibt; r halbe Laenge
 mulde(x,z,yaw,r){const s=U.uSchnee.value>.3;if((s||this.weich(x,z))&&!drinnen({x,z}))this.S.Sb.neu(11,x,z,yaw,r,s?'schnee':'boden')}
 schritt(dt){if((this.t+=dt)<.3)return;this.t=0;const{S}=this,s=U.uSchnee.value,B=S.Sb;
  for(const w of S.tiere)if(w.tot&&!w.mulde&&w.st?.ruht){w.mulde=1;const c=w.st.mitte;if(!(w.st.nass>.1))this.mulde(c.x,c.z,w.yaw,(w.T?.A.gr||1)*(w.gr||1)*.62)}
  for(const t of S.leute){if(!t.fall?.ruht){t.mulde=0;continue}if(t.mulde)continue;t.mulde=1;const c=t.fall.mitte||t.g.position;if(!(t.fall.nass>.1)&&!t.fall.grube)this.mulde(c.x,c.z,t.g.rotation.y,.78*(t.g.scale.y||1))}
  // Abdruecke im Schnee gehen mit ihm, die im Boden verschwinden unter ihm
  if(B.i&&(s<.2||s>.6)){const weg=s<.2?'schnee':'boden';B.L.forEach((q,k)=>{if(q&&q.info===weg&&B.A.getW(k)>0){B.A.setW(k,0);B.A.needsUpdate=true}})}}
 male(){const K=this.K,D=DR.uDr.value;if(K.innen||K.unter){D.w=0;return}
  K.C.getWorldDirection(_f);const l=Math.hypot(_f.x,_f.z)||1,x=Math.round(K.C.position.x+_f.x/l*8),z=Math.round(K.C.position.z+_f.z/l*8),s=U.uSchnee.value>.3?1:0,st=[x,z,s,...this.Q.map(q=>q.A.version+q.B.version+':'+q.g.instanceCount)].join();D.w=1;if(st===this.st)return;this.st=st;
  D.x=x;D.y=z;this.u[0].uAlle.value=s;this.Z.children[1].visible=!!s;const R=K.R,alt=R.getRenderTarget();R.setRenderTarget(this.rt);R.setClearColor(0,0);R.clear(true,false,false);R.render(this.Z,this.C);R.setRenderTarget(alt)}}
