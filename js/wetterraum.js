// Wetter mit Koerper (V19): Der Sandsturm kommt als Wand, Schnee weht in Fahnen ueber Boden und Grate, Regen haengt als Schleier unter den Wolken.
// Ein eigener Durchgang geht jeden Blickstrahl entlang, vom Auge bis zu dreieinhalb Kilometer weit, in Schritten, die nach hinten laenger werden. Er rechnet in halber
// oder dritteliger Groesse und legt sich danach ueber das fertige Bild. Ist nichts davon in der Luft, laeuft er nicht.
// Alles haengt an der Uhr der Welt: zu mehreren steht die Wand bei allen gleich weit weg
import {T,U,Q,LICHT,takt} from './kern.js';import {GEL} from './welt.js';import {WUESTE} from './wueste.js';import {WEIT} from './modus.js';import {raumrausch} from './raumrausch.js';import {sturmLage} from './durst.js';
const sm=T.MathUtils.smoothstep,kl=T.MathUtils.clamp;
export const ZUG=980;// so viele Meter zieht ein Unwetter in einer Spielstunde: 14 m/s
export class Wetterraum{
 constructor(S){this.S=S;const K=this.K=S.K;K.We=this;this.sand=new T.Vector4;this.schnee=new T.Vector4;this.regen=new T.Vector4;this.probe=null;this.art=0}
 // Zu mehreren zieht die Front ueber die Mitte der Gruppe, damit sie fuer alle an derselben Stelle der Welt steht. Meter, die die Kamera laengs des Windes weiter ist als diese Mitte; wer sehr weit weg ist, hat seine eigene, denn Staerke, Durst und Klang gelten ueberall zugleich
 versatz(){const S=this.S,L=S.mitOrte,p=S.J.p;let x=0,z=0;if(L?.length){for(const g of L){x+=g.x-p.x;z+=g.z-p.z}x/=L.length+1;z/=L.length+1}else if(!this.mx&&!this.mz)return 0;
  /* kommt oder geht jemand, gleitet die Front hinueber, statt zu springen */const j=performance.now(),dt=Math.min(.1,(j-(this.mt||0))/1000);this.mt=j;const dx=x-(this.mx||0),dz=z-(this.mz||0),l=Math.hypot(dx,dz),k=l>.01?Math.min(1,Math.max(25,l*.6)*dt/l):1;this.mx=(this.mx||0)+dx*k;this.mz=(this.mz||0)+dz*k;
  const w=U.uWind.value,c=S.K.C.position,q=(c.x-p.x-this.mx)*w.x+(c.z-p.z-this.mz)*w.y;return Number.isFinite(q)?300*Math.tanh(q/300):0}
 // Lage aus der Uhr: Staerke und Abstand der Fronten. Liefert false, wenn nichts zu sehen ist
 lage(){const S=this.S,Z=S.Uhr,W=S.W,a=this.sand,b=this.schnee,c=this.regen;a.set(0,0,0,0);b.set(0,0,0,0);c.set(0,0,0,0);if(!Z.an&&!this.probe)return false;const p=S.K.C.position,wz=W.wuestig||0,ve=this.versatz();
  if(WEIT&&p.x<WUESTE.ab+900){const l=sturmLage(Z.zeit);/* t: Stunden seit dem Eintreffen, d: Dauer */if(l&&l.t>-2.3&&l.t<l.d+2.3)a.set(.030*sm(l.t,-2.3,-1.7)*(1-sm(l.t,l.d+1.6,l.d+2.3)),(-.15-l.t)*ZUG+ve,(l.d+.15-l.t)*ZUG+ve,150)}
  const sch=Z.w[3]*(1-wz)*(1-(W.tropisch||0)),sn=U.uSchnee.value,wi=S.H.wind||0;
  {const bo=sm(sn,.25,.6)*Math.max(sm(wi,.75,1.7),.8*(Z.dicht||0)),lu=(Z.dicht||0)*(1-wz)*(1-(W.tropisch||0))+.22*sch*sm(wi,.5,1.2);b.set(bo,1.0+.9*(Z.dicht||0),lu,sm(sn,.3,.6)*sm(wi,.8,1.6)*(1-.7*(Z.dicht||0)))}
  {const u=Z.un,r=U.uRegen.value;let st=r,f=-1e5;if(u&&(u.art==='gewitter'||u.art==='orkan'||u.art==='flut')&&!u.p?.trocken&&u.t<3){/* zieht heran: erst steht der Schleier hinten im Tal */f=(.12-u.t)*ZUG+ve;st=Math.max(r,sm(u.t,-.8,-.45)*(1-wz)*(u.t>.7?r:1))}c.set(st,f,0,430)}
  if(this.probe)for(const k in this.probe)this[k].set(...this.probe[k]);
  return a.x>.0004||b.x>.02||b.z>.02||b.w>.05||c.x>.04}
 baue(){const g=Q.wetter>1?2:3,K=this.K,w=Math.max(2,Math.ceil(K.W/g)),h=Math.max(2,Math.ceil(K.H/g));if(this.rt&&(this.rt.width!==w||this.rt.height!==h)){this.rt.dispose();this.rt=null}this.rt??=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false});
  if(this.m)return;const v=x=>({value:x});
  this.m=K.fsq(LICHT.replace('precision highp float;precision highp int;','')+GEL+/*glsl*/`precision highp sampler3D;uniform sampler3D tN;uniform sampler2D tT;uniform mat4 iPV;uniform vec3 kp;uniform vec4 sA,sB,sC;uniform float uJ,uB0;uniform int nS;
vec2 rs(vec3 p){return textureLod(tN,p,0.).rg;}
void main(){float d=texture2D(tT,u).r;vec4 c=iPV*vec4(vec3(u,min(d,.9999999))*2.-1.,1.);vec3 v=c.xyz/c.w-kp;float L=length(v);v/=L;if(d>=1.)L=1e5;
 bool fern=sA.x>0.||sC.x>.04;L=min(L,fern?3600.:sB.w>.05?1500.:300.);
 vec2 w=uWind.xy,wq=vec2(-w.y,w.x);float j=fract(ign(gl_FragCoord.xy)+uJ*.61803);vec3 S=vec3(0.);float D=1.;
 float mu=dot(v,uSonne),ph=(1.-.36)/(4.*PI*pow(1.36-1.2*mu,1.5))+.035;vec3 hi=umgebung(vec3(0.,1.,0.))/PI,hs=umgebung(normalize(vec3(v.x,.25,v.z)))/PI,nach=himmelTief(normalize(vec3(v.x,.04,v.z)),4.);float zS=uZeit*14.;
 for(int i=0;i<nS;i++){float x=(float(i)+j)/float(nS),t=L*pow(x,2.4),dt=L*2.4*pow(x,1.4)/float(nS);vec3 q=kp+v*t;if(v.y>0.&&q.y>700.)break;float s=dot(q.xz-kp.xz,w),l=dot(q.xz,wq),al=dot(q.xz,w)-zS;vec3 far=vec3(0.);float de=0.;
  // Sandwand: vorn steil und wulstig, dahinter dicht; oben ausgefranst
  if(sA.x>0.){float h=q.y-uB0;if(h<sA.w*1.5){vec3 m=vec3(l,h*1.35,al);float n=rs(m*.0036+vec3(0.,-uZeit*.0035,uZeit*.002)).r*.62+rs(m*.0125+vec3(0.,-uZeit*.012,0.)).r*.38,x1=-sA.y-s+(n-.5)*150.;
   float H=sA.w*(.42+.58*smoothstep(0.,260.,x1))*(.45+1.05*n),k=smoothstep(0.,38.,x1)*smoothstep(H,H*.55,h)*smoothstep(0.,320.,s+sA.z)*smoothstep(${(WUESTE.ab+140).toFixed(1)},${(WUESTE.ab-220).toFixed(1)},q.x+(n-.5)*160.);
   if(k>.002){vec2 f=rs(vec3(l*.055,h*.10,al*.011));float a=sA.x*k*(.30+1.25*smoothstep(.25,.75,f.r*.6+f.g*.4))*(1.+1.3*exp(-max(h,0.)/9.));float hoch=sat(h/max(H,1.)),ab=exp(-a*max(H-h,0.)*.35/max(uSonne.y,.16));
    vec3 li=uSonneF*(ph*1.5+.03)*ab*smoothstep(-.02,.06,uSonne.y)+hi*mix(.42,1.,hoch)*.95+hs*.22;for(int o=0;o<2;o++){vec3 e=uFeuer[o].xyz-q;float r2=dot(e,e);if(uFeuer[o].w>0.&&r2<300.)li+=uFeuerF*uFeuer[o].w*.10*(1.-r2/300.)/(.6+r2);}
    far+=a*vec3(.74,.53,.33)*li;de+=a;}}}
  // Regenschleier: Saeulen unter der Wolkendecke, vom Wind schraeg gezogen, mit feinen senkrechten Streifen
  if(sC.x>.04&&q.y<sC.w){float zu=al-(sC.w-q.y)*.30+zS*.42;vec2 g=rs(vec3(l*.00115,zu*.00115,uZeit*.0011));float k=smoothstep(.42,.66,g.r)*smoothstep(sC.w,sC.w*.62,q.y)*smoothstep(25.,140.,t)*smoothstep(-60.,120.,-sC.y-s);
   if(k>.01){float f=rs(vec3(l*.021,zu*.021,q.y*.0016+uZeit*.055)).r;float a=sC.x*.0034*k*(.35+1.3*f);/* dunkler als der Himmel dahinter, sonst sieht man die Front nicht kommen */far+=a*(nach*.34+hi*.20+uSonneF*ph*.16*smoothstep(0.,.1,uSonne.y));de+=a;}}
  // Schnee: Fahnen am Boden, Boeen in der Luft, Wehen im Windschatten der Grate
  if(sB.x+sB.z+sB.w>.02&&t<1500.){float g=hoehe(q.xz),h=q.y-max(g,uPegel),a=0.;
   if(sB.x>.02&&h<sB.y*6.&&t<260.){float n=rs(vec3(l*.085,h*.16,(al+zS-uZeit*11.)*.013)).r*.65+rs(vec3(l*.26,h*.4,(al+zS-uZeit*13.)*.05)).g*.35;a+=sB.x*.15*exp(-max(h,0.)/sB.y)*smoothstep(.40,.74,n)*step(uPegel-.05,g);}
   if(sB.z>.02&&h<110.&&t<420.){float n=rs(vec3(l*.011,q.y*.018,(al)*.0075)).r;a+=sB.z*.020*smoothstep(.34,.72,n)*smoothstep(110.,15.,h);}
   if(sB.w>.05&&t>35.&&h>1.){float o=hoehe(q.xz-w*42.),o2=hoehe(q.xz-w*95.),k=smoothstep(7.,24.,o-g)*smoothstep(-6.,10.,o-o2);if(k>.01){float n=rs(vec3(l*.022,q.y*.05,(al+zS-uZeit*9.)*.010)).r,y=(q.y-o-2.5)/6.5;a+=sB.w*.045*k*exp(-y*y)*smoothstep(.38,.70,n);}}
   if(a>1e-5){far+=a*vec3(.95,.97,1.)*(uSonneF*(ph*1.6+.05)*smoothstep(-.01,.05,uSonne.y)+hi*.85+hs*.3);de+=a;}}
  if(de>1e-6){float k=exp(-de*dt);S+=D*far/de*(1.-k);D*=k;if(D<.012){D=0.;break;}}}
 if(!(dot(S,S)<1e9)){S=vec3(0.);D=1.;}gl_FragColor=vec4(S,D);}`,{...U,...this.S.W.t,tN:v(raumrausch()),tT:v(null),iPV:v(new T.Matrix4),kp:v(new T.Vector3),sA:v(this.sand),sB:v(this.schnee),sC:v(this.regen),uJ:v(0),uB0:v(0),nS:v(28)},{name:'wetterraum'});
  // Auflegen: neun Nachbarn der groben Rechnung, gewichtet nach gleicher Entfernung, damit an Kanten kein Saum steht
  this.mA=K.fsq(/*glsl*/`uniform sampler2D tF,tW,tT;uniform float nah,fern;
float lin(float d){return nah*fern/(fern-d*(fern-nah));}
void main(){vec3 c=texture2D(tF,u).rgb;float d=lin(texture2D(tT,u).r),g=0.;vec2 p=vec2(textureSize(tW,0)),z=floor(u*p);vec4 s=vec4(0.);
 /* genau die Mitten der groben Punkte: nur dort stimmt die Tiefe, mit der gerechnet wurde, sonst bleiben Stufen am Horizont */
 for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 m=z+.5+vec2(x,y),q=clamp(m,vec2(.5),p-.5)/p,o=max(1.5-abs(u*p-m),0.);float e=lin(texture2D(tT,q).r),w=(exp(-abs(e-d)/(.05*d+.4)*2.)+1e-4)*o.x*o.y;s+=w*textureLod(tW,q,0.);g+=w;}
 s/=max(g,1e-9);gl_FragColor=vec4(min(c*s.a+s.rgb,vec3(400.)),1.);}`,{tF:v(null),tW:v(null),tT:v(null),nah:v(.1),fern:v(9e3)},{name:'wetterlage'})}
 // q: gemischtes Bild, tT: Tiefe, z: Ziel. Liefert das Bild mit Wetter
 male(q,tT,z){const K=this.K,c=K.C;this.an=false;if(!Q.wetter||K.innen||K.unter||!this.lage())return q;this.an=true;this.baue();const u=this.m.uniforms,p=c.position,W=this.S.W;
  u.tT.value=tT;u.iPV.value.multiplyMatrices(c.matrixWorld,c.projectionMatrixInverse);u.kp.value.copy(p);u.uJ.value=Q.zeit?takt.n%16:0;u.nS.value=Q.wetter>1?46:26;const b=Math.min(W.hoehe(p.x,p.z),p.y);this.b0=this.b0===undefined||Math.abs(this.b0-b)>60?b:this.b0+(b-this.b0)*.02;u.uB0.value=this.b0-6;
  K.voll(this.m,this.rt);const a=this.mA.uniforms;a.tF.value=q.texture;a.tW.value=this.rt.texture;a.tT.value=tT;a.nah.value=c.near;a.fern.value=c.far;K.voll(this.mA,z);return z}
}
