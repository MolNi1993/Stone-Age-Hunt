// Lichtsonden: ein Gitter aus Messpunkten rund ums Auge merkt sich, wie viel Himmel jeder Punkt sieht und wie viel Licht von besonnten oder vom Feuer beschienenen Flaechen zu ihm
// zurueckkommt, getrennt nach Richtung. Ohne sie bekaeme das Innere eines Zelts, der Waldboden oder der Grund einer Schlucht genauso viel Himmelslicht wie die offene Wiese.
// Die Strahlen laufen nicht durch die Koerper selbst, sondern durch drei Karten von oben: Gelaende (kG), oberste Flaeche (kT) und unterste Flaeche ueber dem Boden, von unten gesehen (kU).
// Zwischen Boden und kU ist Luft (Zelt, Dach, Baumkrone, Bogen), zwischen kU und kT Stoff. Angewendet wird das Ergebnis als Faktor auf das fertige Bild (mSon), auf offener Flaeche ist er genau 1.
import {T,U,Q,LICHT} from './kern.js';
const N=48,M=1.25,H=[.3,1,2,3.4,5.5,9,15],L=H.length,K_=N+2,HALB=48,PX=384;
const BEWEGT=/^(haut|haar|hart|mensch|schale|klein|spur|gras|kraut|wasser|himmel|regen|teilchen|geist|frucht)/;
export const KARTE=/*glsl*/`
uniform highp sampler2D kG,kT,kU;uniform vec4 uKM;uniform vec2 uKY;
const float HO[${L}]=float[${L}](${H.map(x=>x.toFixed(2)).join(',')});
vec2 kuv(vec2 p){p=(p-uKM.xy)*uKM.z;return vec2(p.x+.5,.5-p.y);}
float gY(vec2 t){return mix(uKY.x,uKY.y,textureLod(kG,t,0.).r);}
float tY(vec2 t){return mix(uKY.x,uKY.y,textureLod(kT,t,0.).r);}
float uY(vec2 t){return mix(uKY.y,uKY.x,textureLod(kU,vec2(1.-t.x,t.y),0.).r);}
`;
export class Sonden{
 constructor(S){this.S=S;this.K=S.K;this.K.Son=this;this.neu=true;this.n=0;this.alter=1e9;this.zu=0}
 baue(){if(this.b)return;const K=this.K,v=x=>({value:x}),lic=LICHT.replace('precision highp float;precision highp int;','');
  this.karten=[0,1,2].map(()=>{const r=new T.WebGLRenderTarget(PX,PX,{depthBuffer:true,format:T.RedFormat,type:T.UnsignedByteType,generateMipmaps:false});r.depthTexture=new T.DepthTexture(PX,PX,T.UnsignedIntType);r.depthTexture.minFilter=r.depthTexture.magFilter=T.NearestFilter;return r});
  this.kam=[0,1].map(i=>{const c=new T.OrthographicCamera(-HALB,HALB,HALB,-HALB,0,140);c.layers.disableAll();c.layers.enable(1);c.up.set(0,0,-1);return c});
  this.b=[0,1].map(()=>{const r=new T.WebGLRenderTarget(K_*L,K_,{count:4,type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false});r.scissorTest=true;return r});
  this.g={kG:v(this.karten[0].depthTexture),kT:v(this.karten[1].depthTexture),kU:v(this.karten[2].depthTexture),uKM:v(new T.Vector4(0,0,1/(2*HALB),0)),uKY:v(new T.Vector2)};
  this.mP=K.fsq(lic+KARTE+/*glsl*/`uniform sampler2D a0,a1,a2,a3;uniform ivec2 uLo,uAlt;uniform float uNeu,uMisch,uNr[${L}];layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;layout(location=2)out vec4 o2;layout(location=3)out vec4 o3;
ivec2 welt(ivec2 i,ivec2 lo){ivec2 d=i-lo;return lo+((d%${N})+${N})%${N};}
vec3 zuf(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
bool frei(vec2 xz,float y){vec2 t=kuv(xz);float o=tY(t);return y>o+.12||y<uY(t)-.12&&y>gY(t)+.1&&uY(t)<uKY.x-1.;}
void main(){ivec2 g=ivec2(gl_FragCoord.xy);int l=g.x/${K_};ivec2 i=ivec2(g.x-l*${K_},g.y)-1,w=welt(i,uLo);vec4 A0=texelFetch(a0,g,0),A1=texelFetch(a1,g,0),A2=texelFetch(a2,g,0),A3=texelFetch(a3,g,0);
 bool neu=uNeu>.5||any(notEqual(w,welt(i,uAlt)));vec3 p;p.xz=(vec2(w)+.5)*${M.toFixed(2)};vec2 t=kuv(p.xz);p.y=gY(t)+HO[l];vec3 z=fract(zuf(vec3(w,float(l)*17.)+vec3(4096.,4096.,0.))+uNr[l]*vec3(.7548777,.5698403,.618034));/* gleichmaessig verteilt statt gewuerfelt: das Mittel wird viel schneller ruhig */
 // Steckt der Punkt in einer Wand, rueckt er zur Seite ins Freie, sonst knapp darueber
 if(!frei(p.xz,p.y)){bool ok=false;for(int k=0;k<8;k++){float a=float(k)*.7854+.4;vec2 q=p.xz+vec2(cos(a),sin(a))*(k%2==0?.8:1.15);if(frei(q,p.y)){p.xz=q;ok=true;break;}}if(!ok)p.y=max(p.y,tY(t)+.25);t=kuv(p.xz);}
 float oben=uY(t);int st0=oben>uKY.x-1.?0:p.y<oben?2:1;vec3 Eo=umgebung(vec3(0.,1.,0.)),Ro=uBoden/PI/max(uSonneF*max(uSonne.y,0.)+Eo,vec3(1e-5));
 vec3 b0=vec3(0.),bx=vec3(0.),by=vec3(0.),bz=vec3(0.);vec4 v=vec4(0.);
 for(int r=0;r<STRAHLEN;r++){float c=(float(r)+z.x)/float(STRAHLEN)*2.-1.,f=6.2831853*(z.y+float(r)*.618034),s_=sqrt(1.-c*c);vec3 d=vec3(cos(f)*s_,c,sin(f)*s_);
  int st=st0;float s=.18+.2*z.z;int hit=0;vec3 q=p;for(int k=0;k<28;k++){q=p+d*s;float ds=s*.19;s+=max(ds,.18);if(q.y>uKY.x-1.)break;vec2 e=kuv(q.xz);if(max(abs(e.x-.5),abs(e.y-.5))>.499)break;float G=gY(e),O=tY(e),D=uY(e);
   if(q.y<G){hit=st==2?2:1;break;}bool da=D<uKY.x-1.&&O>G+.15;if(!da){if(q.y<O-.1){hit=3;break;}st=0;continue;}
   bool laub=D>G+.6&&O-D>.8;int nu=q.y<D?2:q.y>O?1:3;if(nu==3){if(!laub||fract(z.z+float(k)*.618+float(r)*.37)<1.-exp(-max(ds,.18)*.42)){hit=3;break;}}else{if(st!=0&&st!=nu&&!laub){hit=3;break;}st=nu;}}
  if(hit==0&&d.y>0.){v+=vec4(1.,d);continue;}
  // Was der Strahl trifft, leuchtet zurueck: so hell wie der Boden ringsum, wenn ihn dieselbe Sonne trifft
  vec3 n=hit==3?normalize(vec3(-d.x,.12,-d.z)):vec3(0.,1.,0.),P=q+n*.15-d*.1;float nl=sat(dot(n,uSonne)),am=hit==3?.55:hit==2?.12:.95;vec3 R=Ro*(uSonneF*nl*(nl>0.?schatten(P,n):0.)+umgebung(n)*am);R+=feuer(P,n,vec3(.26,.21,.16));if(st0==2&&hit==3)R+=Ro*vec3(.13,.09,.05)*(uSonneF*.5+Eo);/* Haeute lassen ein wenig Licht durch */R=min(R,vec3(60.));
  b0+=R;bx+=R*d.x;by+=R*d.y;bz+=R*d.z;}
 float g_=1./float(STRAHLEN),m=neu?1.:uMisch;o0=mix(A0,vec4(b0,v.x)*g_,m);o1=mix(A1,vec4(bx,v.y)*g_,m);o2=mix(A2,vec4(by,v.z)*g_,m);o3=mix(A3,vec4(bz,v.w)*g_,m);
 if(!(dot(o0,o0)<1e9)){o0=vec4(0.,0.,0.,.5);o1=vec4(0.);o2=vec4(0.,0.,0.,.25);o3=vec4(0.);}}`,{...U,...this.g,a0:v(null),a1:v(null),a2:v(null),a3:v(null),uLo:v(new T.Vector2),uAlt:v(new T.Vector2),uNeu:v(1),uNr:v(new Array(L).fill(0)),uMisch:v(.1)},{glslVersion:T.GLSL3,defines:{STRAHLEN:8}});
  this.mSon=K.fsq(lic+KARTE+/*glsl*/`uniform sampler2D tT,a0,a1,a2,a3;uniform mat4 iP,iV;uniform vec2 px;uniform vec3 uM;
// steht hier auf Hoehe y etwas Festes? Unter einem Dach ist Luft, darum zaehlt auch die unterste Flaeche
bool wand(vec2 p,float y){vec2 t=kuv(p);float g=gY(t),o=tY(t);return g>y+.25||o>y+.1&&o>g+.3&&uY(t)<y-.05;}
vec3 vp(vec2 q){ivec2 g=clamp(ivec2(q/px),ivec2(0),textureSize(tT,0)-1);vec4 c=iP*vec4(vec3((vec2(g)+.5)*px,texelFetch(tT,g,0).r)*2.-1.,1.);return c.xyz/c.w;}
void main(){vec2 m=u+px*.5;float d0=texture2D(tT,m).r;gl_FragColor=vec4(1.,1.,1.,99999.);if(d0>=1.)return;vec3 e=vp(m);gl_FragColor.a=-e.z;vec3 P=(iV*vec4(e,1.)).xyz;float rand=max(abs(P.x-uM.x),abs(P.z-uM.z)),an=1.-smoothstep(20.,28.,rand);if(an<=0.)return;
 vec3 a=vp(m+vec2(px.x,0.))-e,b=e-vp(m-vec2(px.x,0.)),c=vp(m+vec2(0.,px.y))-e,f=e-vp(m-vec2(0.,px.y));vec3 n=normalize(mat3(iV)*cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(f.z)?c:f));
 vec3 q=P+n*.55;float h=q.y-gY(kuv(q.xz));an*=1.-smoothstep(12.,15.,h);if(an<=0.)return;float l=0.;for(int i=0;i<${L-1};i++)if(h>HO[i])l=float(i)+min(1.,(h-HO[i])/(HO[i+1]-HO[i]));
 // Zwischen vier Messpunkten gemittelt. Liegt eine Wand dazwischen, zaehlt der Punkt nicht mit, sonst sickerte das Licht von draussen durch eine Palisade (V17)
 vec2 zw=q.xz/${M.toFixed(2)}-.5,w0=floor(zw),fr=zw-w0;int l0=int(min(floor(l),${L-2}.));float k=l-float(l0);vec4 g4=vec4((1.-fr.x)*(1.-fr.y),fr.x*(1.-fr.y),(1.-fr.x)*fr.y,fr.x*fr.y),g5=g4;
 for(int i=0;i<4;i++){vec2 o=(w0+vec2(float(i&1),float(i>>1))+.5)*${M.toFixed(2)};bool zu=false;for(int j=1;j<=PRO;j++)zu=zu||wand(mix(q.xz,o,float(j)/float(PRO)),q.y);if(zu)g5[i]*=.02;}
 float su=dot(g5,vec4(1.));g5=su<.02?g4:g5/su;
 vec4 A=vec4(0.),X=vec4(0.),Y=vec4(0.),Z=vec4(0.);for(int i=0;i<4;i++){ivec2 o=ivec2(mod(w0+vec2(float(i&1),float(i>>1)),${N}.))+1;for(int j=0;j<2;j++){float ge=g5[i]*(j==0?1.-k:k);ivec2 t=ivec2(o.x+(l0+j)*${K_},o.y);A+=texelFetch(a0,t,0)*ge;X+=texelFetch(a1,t,0)*ge;Y+=texelFetch(a2,t,0)*ge;Z+=texelFetch(a3,t,0)*ge;}}
 // Himmel und zurueckgeworfenes Licht aus Richtung n, verglichen mit offener Flaeche
 float v=clamp((A.a+2.*(X.a*n.x+Y.a*n.y+Z.a*n.z)+.05)/(.55+.5*n.y),.0,1.);vec3 B=max(PI*(A.rgb+2.*(X.rgb*n.x+Y.rgb*n.y+Z.rgb*n.z)),0.);
 vec3 um=umgebung(n),bo=uBoden*(1.-sat(n.y*.55+.55)),neu=max((um-bo)*v+bo+B-uBoden*(.5-.5*n.y),um*.05);float nl=sat(dot(n,uSonne));vec3 fest=uSonneF*nl*(nl>0.?schatten(P,n):0.)+feuer(P,n,vec3(PI));
 vec3 F=clamp((neu+fest)/max(um+fest,vec3(1e-6)),vec3(.12),vec3(4.));if(!(dot(F,F)<1e4))F=vec3(1.);gl_FragColor.rgb=mix(vec3(1.),F,an);}`,{...U,...this.g,a0:v(null),a1:v(null),a2:v(null),a3:v(null),tT:v(null),iP:v(new T.Matrix4),iV:v(new T.Matrix4),px:v(new T.Vector2),uM:v(new T.Vector3)},{defines:{PRO:Q.sonden>1?5:3}})}
 // die drei Karten von oben und unten; nur wenn das Auge weit genug gewandert oder die letzte alt ist
 zeichne(){const K=this.K,R=K.R,c=K.C.position,g=this.g,x=Math.round(c.x),z=Math.round(c.z),y=this.S.W.hoehe(x,z),oben=y+75,unten=y-65;g.uKM.value.set(x,z,1/(2*HALB),0);g.uKY.value.set(oben,unten);
  const[a,b]=this.kam;a.position.set(x,oben,z);a.lookAt(x,unten,z);b.position.set(x,unten,z);b.lookAt(x,oben,z);for(const k of this.kam){k.near=0;k.far=oben-unten;k.updateProjectionMatrix();k.updateMatrixWorld()}
  const p=U.uPass.value,s=U.uSchatten.value,f=U.uFern.value;U.uPass.value=1;U.uTiefe.value=1;U.uSchatten.value=U.uFern.value=K.leer.depthTexture;for(const q of K.sonnen)q.stufe(1);
  for(const[i,k,was]of[[0,a,n=>n==='gelaende'],[1,a,n=>!BEWEGT.test(n)],[2,b,n=>n!=='gelaende'&&!BEWEGT.test(n)]]){K.vorStufe?.(1,k);K.nur=was;R.setRenderTarget(this.karten[i]);R.clear();R.render(K.S,k)}K.nur=null;
  U.uPass.value=p;U.uSchatten.value=s;U.uFern.value=f;this.alter=0;(this.ort??=new T.Vector3).copy(c)}
 // vor dem Bild, nach den Schatten: Karten und ein Teil der Messpunkte
 schritt(){const K=this.K;this.an=Q.sonden>0&&!K.innen&&!K.unter;if(!this.an){this.neu=true;return}this.baue();const c=K.C.position;
  const s=U.uSonne.value;/* Szenenwechsel oder Zeitsprung: nicht langsam einschwingen, sondern gleich fertig rechnen */if(this.ort&&this.ort.distanceTo(c)>20||this.so&&this.so.dot(s)<.995)this.neu=true;(this.so??=new T.Vector3()).copy(s);if(this.neu||++this.alter>150||this.ort.distanceTo(c)>4)this.zeichne();
  const u=this.mP.uniforms,lx=Math.round(c.x/M)-N/2,lz=Math.round(c.z/M)-N/2,st=Q.sonden>1?12:8;if(this.mP.defines.STRAHLEN!==st){this.mP.defines.STRAHLEN=st;this.mP.needsUpdate=true}
  if(this.neu){this.neu=false;this.zu=0;u.uNeu.value=1;u.uLo.value.set(lx,lz);u.uAlt.value.set(lx,lz);for(let i=0;i<10;i++){u.uMisch.value=1/(i+1);this.male(0,L);u.uNeu.value=0}}
  // jedes zweite Bild (im Wechsel mit den Wolken) zwei der sieben Hoehen; wandert das Gitter, alle, damit jeder Punkt weiss, wo er steht
  if(u.uLo.value.x!==lx||u.uLo.value.y!==lz){u.uAlt.value.copy(u.uLo.value);u.uLo.value.set(lx,lz);u.uMisch.value=.04;this.male(0,L);u.uAlt.value.copy(u.uLo.value)}
  else if(this.ger=Q.wolken&&this.S.H.wo?.b?!this.S.H.wo.takt:!this.ger){u.uMisch.value=.08;this.male(this.zu,2);this.zu=(this.zu+2)%L}}
 // Hoehen ab..ab+n: erst die alten Werte lesen, ins andere Bild schreiben, dann diese Streifen zurueck, damit beide gleich bleiben
 male(ab,n){const K=this.K,u=this.mP.uniforms;const[a,b]=this.b;['a0','a1','a2','a3'].forEach((k,i)=>u[k].value=a.textures[i]);n=Math.min(n,L-ab);for(let l=ab;l<ab+n;l++)u.uNr.value[l]=(u.uNr.value[l]+1)%997;/* je Hoehe ein eigener Zaehler, sonst wiederholt sich die Folge fast */
  b.scissor.set(0,0,K_*L,K_);if(n===L){K.voll(this.mP,b);this.b=[b,a];return}
  this.mC??=K.fsq('uniform sampler2D a0,a1,a2,a3;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;layout(location=2)out vec4 o2;layout(location=3)out vec4 o3;void main(){ivec2 g=ivec2(gl_FragCoord.xy);o0=texelFetch(a0,g,0);o1=texelFetch(a1,g,0);o2=texelFetch(a2,g,0);o3=texelFetch(a3,g,0);}',{a0:{value:null},a1:{value:null},a2:{value:null},a3:{value:null}},{glslVersion:T.GLSL3});
  b.scissor.set(ab*K_,0,n*K_,K_);K.voll(this.mP,b);['a0','a1','a2','a3'].forEach((k,i)=>this.mC.uniforms[k].value=b.textures[i]);a.scissor.set(ab*K_,0,n*K_,K_);K.voll(this.mC,a);a.scissor.set(0,0,K_*L,K_)}
 // nach dem Bild: Faktor je Bildpunkt in halber Groesse nach ziel
 bild(tT,ziel){const K=this.K,m=this.mSon.uniforms,c=K.C,pr=Q.sonden>1?5:3;if(this.mSon.defines.PRO!==pr){this.mSon.defines.PRO=pr;this.mSon.needsUpdate=true}m.tT.value=tT;m.iP.value.copy(c.projectionMatrixInverse);m.iV.value.copy(c.matrixWorld);m.px.value.set(1/K.W,1/K.H);m.uM.value.set(this.mP.uniforms.uLo.value.x*M+N*M/2,0,this.mP.uniforms.uLo.value.y*M+N*M/2);const a=this.b[0].textures;m.a0.value=a[0];m.a1.value=a[1];m.a2.value=a[2];m.a3.value=a[3];K.voll(this.mSon,ziel)}
}
