// Bildschluss: was nach dem fertigen Bild (mEnd in kern.js) noch kommt, in dieser Reihenfolge: Kanten nachglaetten, auf die Groesse des Bildschirms hochrechnen, nachschaerfen,
// zuletzt Korn und ein feines Rauschen gegen Streifen im Himmel. Alles arbeitet auf Farben, wie sie der Bildschirm zeigt. Ist nichts davon an, malt mEnd wie frueher selbst auf den Schirm.
// Nachglaetten: SMAA (Jimenez u. a., in der Fassung von three.js). Hochrechnen: FSR 1 (EASU). Nachschaerfen: CAS, beide AMD. Alle MIT-Lizenz, Texte in THIRD-PARTY-NOTICES.md
import {T} from './kern.js';
const v=x=>({value:x});
// ---------- Nachglaetten ----------
// Kanten finden: wo unterscheidet sich ein Punkt deutlich von seinem linken (r) und seinem oberen (g) Nachbarn? Daneben noch staerkere Kanten schlagen schwache
const KANTEN=/*glsl*/`uniform sampler2D t;uniform vec2 px;uniform float schwelle;
float ab(vec3 a,vec2 o){vec3 d=abs(a-textureLod(t,u+o*px,0.).rgb);return max(max(d.r,d.g),d.b);}
void main(){vec3 c=textureLod(t,u,0.).rgb;vec2 d=vec2(ab(c,vec2(-1.,0.)),ab(c,vec2(0.,1.))),e=step(vec2(schwelle),d);if(e.x+e.y==0.){gl_FragColor=vec4(0.);return;}
 float m=max(max(d.x,d.y),max(ab(c,vec2(1.,0.)),ab(c,vec2(0.,-1.))));m=max(m,max(ab(c,vec2(-2.,0.)),ab(c,vec2(0.,2.))));e*=step(vec2(.5*m),d);gl_FragColor=vec4(e,0.,1.);}`;
// Wie viel vom Nachbarn gehoert in den Punkt? Entlang der Kante bis zu ihren Enden suchen (hoechstens SU Schritte zu zwei Punkten), dann in der Tafel tF die bedeckte Flaeche nachschlagen
const GEWICHT=/*glsl*/`uniform sampler2D t,tF,tS;uniform vec2 px;
float weit(vec2 e,float b){return 255.*textureLod(tS,vec2(b+e.r*.5,e.g),0.).r;}
float links(vec2 q,float ende){vec2 e=vec2(0.,1.);for(int i=0;i<SU;i++){e=textureLod(t,q,0.).rg;q.x-=2.*px.x;if(!(q.x>ende&&e.g>.8281&&e.r==0.))break;}return q.x+px.x*(3.25-weit(e,0.));}
float rechts(vec2 q,float ende){vec2 e=vec2(0.,1.);for(int i=0;i<SU;i++){e=textureLod(t,q,0.).rg;q.x+=2.*px.x;if(!(q.x<ende&&e.g>.8281&&e.r==0.))break;}return q.x-px.x*(3.25-weit(e,.5));}
float auf(vec2 q,float ende){vec2 e=vec2(1.,0.);for(int i=0;i<SU;i++){e=textureLod(t,q,0.).rg;q.y+=2.*px.y;if(!(q.y<ende&&e.r>.8281&&e.g==0.))break;}return q.y-px.y*(3.25-weit(e.gr,0.));}
float ab(vec2 q,float ende){vec2 e=vec2(1.,0.);for(int i=0;i<SU;i++){e=textureLod(t,q,0.).rg;q.y-=2.*px.y;if(!(q.y>ende&&e.r>.8281&&e.g==0.))break;}return q.y+px.y*(3.25-weit(e.gr,.5));}
vec2 flaeche(vec2 d,float a,float b){vec2 q=16.*floor(4.*vec2(a,b)+.5)+d;return textureLod(tF,(q+.5)/vec2(160.,560.),0.).rg;}
void main(){vec4 g=vec4(0.);vec2 e=textureLod(t,u,0.).rg,p=u/px;const float W=2.*float(SU);
 if(e.g>0.){float y=u.y+.25*px.y,a=links(u+px*vec2(-.25,.125),u.x-(W+.25)*px.x),b=rechts(u+px*vec2(1.25,.125),u.x+(W+1.25)*px.x);
  float e1=textureLod(t,vec2(a,y),0.).r,e2=textureLod(t,vec2(b+px.x,y),0.).r;g.rg=flaeche(sqrt(abs(vec2(a,b)/px.x-p.x)),e1,e2);}
 if(e.r>0.){float x=u.x-.25*px.x,a=auf(u+px*vec2(-.125,.25),u.y+(W+.25)*px.y),b=ab(u+px*vec2(-.125,-1.25),u.y-(W+1.25)*px.y);
  float e1=textureLod(t,vec2(x,a),0.).g,e2=textureLod(t,vec2(x,b-px.y),0.).g;g.ba=flaeche(sqrt(abs(vec2(a,b)/px.y-p.y)),e1,e2);}
 gl_FragColor=g;}`;
const MISCHE=/*glsl*/`uniform sampler2D t,tG;uniform vec2 px;
void main(){vec4 a;a.xz=textureLod(tG,u,0.).xz;a.y=textureLod(tG,u-vec2(0.,px.y),0.).g;a.w=textureLod(tG,u+vec2(px.x,0.),0.).a;vec3 c=clamp(textureLod(t,u,0.).rgb,0.,1.);
 if(dot(a,vec4(1.))<1e-5){gl_FragColor=vec4(c,1.);return;}vec2 o=vec2(a.w>a.z?a.w:-a.z,a.y>a.x?-a.y:a.x);if(abs(o.x)>abs(o.y))o.y=0.;else o.x=0.;
 vec3 n=clamp(textureLod(t,u+sign(o)*px,0.).rgb,0.,1.);gl_FragColor=vec4(pow(mix(pow(c,vec3(2.2)),pow(n,vec3(2.2)),max(abs(o.x),abs(o.y))),vec3(1./2.2)),1.);}`;
// ---------- Hochrechnen ----------
// Zwoelf Punkte ringsum, gewichtet entlang der Kante: laengs weit, quer dazu schmal. So bleiben schraege Kanten glatt, statt Treppen oder Matsch zu werden. gr: Groesse des kleinen Bilds, ag: des grossen
const HOCH=/*glsl*/`uniform sampler2D t;uniform vec2 gr,ag;ivec2 R;ivec2 F;
vec3 h(int x,int y){return clamp(texelFetch(t,clamp(F+ivec2(x,y),ivec2(0),R),0).rgb,0.,1.);}float hl(vec3 c){return c.b*.5+c.r*.5+c.g;}
void tipp(inout vec3 aC,inout float aW,vec2 o,vec2 d,vec2 l,float lob,float ende,vec3 c){vec2 w=vec2(o.x*d.x+o.y*d.y,o.y*d.x-o.x*d.y)*l;float q=min(dot(w,w),ende),b=.4*q-1.,a=lob*q-1.;b*=b;a*=a;b=1.5625*b-.5625;aC+=c*(b*a);aW+=b*a;}
void richt(inout vec2 d,inout float l,float w,float A,float B,float C,float D,float E){float x=D-B,m=max(abs(D-C),abs(C-B));d.x+=x*w;m=clamp(abs(x)/max(m,1e-5),0.,1.);l+=m*m*w;float y=E-A,n=max(abs(E-C),abs(C-A));d.y+=y*w;n=clamp(abs(y)/max(n,1e-5),0.,1.);l+=n*n*w;}
void main(){R=textureSize(t,0)-1;vec2 pp=u*gr-.5,fp=floor(pp);F=ivec2(fp);pp-=fp;
 vec3 b=h(0,-1),c=h(1,-1),e=h(-1,0),f=h(0,0),g=h(1,0),k4=h(2,0),i=h(-1,1),j=h(0,1),k=h(1,1),l=h(2,1),n=h(0,2),o=h(1,2);
 float bL=hl(b),cL=hl(c),eL=hl(e),fL=hl(f),gL=hl(g),hL=hl(k4),iL=hl(i),jL=hl(j),kL=hl(k),lL=hl(l),nL=hl(n),oL=hl(o);vec2 d=vec2(0.);float len=0.;
 richt(d,len,(1.-pp.x)*(1.-pp.y),bL,eL,fL,gL,jL);richt(d,len,pp.x*(1.-pp.y),cL,fL,gL,hL,kL);richt(d,len,(1.-pp.x)*pp.y,fL,iL,jL,kL,nL);richt(d,len,pp.x*pp.y,gL,jL,kL,lL,oL);
 float r=dot(d,d);if(r<1./32768.)d=vec2(1.,0.);else d/=sqrt(r);len*=.5;len*=len;float s=dot(d,d)/max(abs(d.x),abs(d.y));vec2 l2=vec2(1.+(s-1.)*len,1.-.5*len);float lob=.5-.29*len,z=1./lob;
 vec3 mn=min(min(f,g),min(j,k)),mx=max(max(f,g),max(j,k)),C=vec3(0.);float W=0.;
 tipp(C,W,vec2(0.,-1.)-pp,d,l2,lob,z,b);tipp(C,W,vec2(1.,-1.)-pp,d,l2,lob,z,c);tipp(C,W,vec2(-1.,1.)-pp,d,l2,lob,z,i);tipp(C,W,vec2(0.,1.)-pp,d,l2,lob,z,j);tipp(C,W,-pp,d,l2,lob,z,f);tipp(C,W,vec2(-1.,0.)-pp,d,l2,lob,z,e);
 tipp(C,W,vec2(1.,1.)-pp,d,l2,lob,z,k);tipp(C,W,vec2(2.,1.)-pp,d,l2,lob,z,l);tipp(C,W,vec2(2.,0.)-pp,d,l2,lob,z,k4);tipp(C,W,vec2(1.,0.)-pp,d,l2,lob,z,g);tipp(C,W,vec2(1.,2.)-pp,d,l2,lob,z,o);tipp(C,W,vec2(0.,2.)-pp,d,l2,lob,z,n);
 gl_FragColor=vec4(clamp(C/W,mn,mx),1.);}`;
// ---------- Nachschaerfen, Korn, Rauschen ----------
// CAS schaerft dort am meisten, wo wenig Kontrast ist, und laesst harte Kanten in Ruhe. k: 0 aus, sonst Staerke bis 1. Gerechnet wird im Quadrat der Farbe (nahe am wirklichen Licht)
// korn wie bisher in mEnd. Das Rauschen am Ende hat genau die Hoehe einer Farbstufe: Es verteilt den Rundungsfehler, statt Streifen stehen zu lassen
const LETZT=/*glsl*/`uniform sampler2D t;uniform float k,korn,saat;ivec2 R;
float zu(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 h(ivec2 g){vec3 c=clamp(texelFetch(t,clamp(g,ivec2(0),R),0).rgb,0.,1.);return c*c;}
void main(){R=textureSize(t,0)-1;ivec2 g=ivec2(u*vec2(R+1));vec3 e=h(g);
 if(k>.001){vec3 a=h(g+ivec2(-1,-1)),b=h(g+ivec2(0,-1)),c=h(g+ivec2(1,-1)),d=h(g+ivec2(-1,0)),f=h(g+ivec2(1,0)),x=h(g+ivec2(-1,1)),y=h(g+ivec2(0,1)),z=h(g+ivec2(1,1));
  vec3 mn=min(min(min(d,e),min(f,b)),y),mx=max(max(max(d,e),max(f,b)),y);mn+=min(mn,min(min(a,c),min(x,z)));mx+=max(mx,max(max(a,c),max(x,z)));
  vec3 s=sqrt(clamp(min(mn,2.-mx)/max(mx,1e-5),0.,1.));float w=-s.g/mix(8.,5.,k);vec3 n=clamp(((b+d+f+y)*w+e)/(1.+4.*w),0.,1.);e=mix(e,n,min(1.,k*4.));}
 vec3 c=sqrt(e);float l=dot(c,vec3(.2126,.7152,.0722));vec2 p=gl_FragCoord.xy;c+=(zu(p+fract(saat*.917)*911.)+zu(p.yx+fract(saat*.533)*577.)-1.)*korn*(1.-.6*l);
 c+=(zu(p+fract(saat*.271)*733.+17.)+zu(p.yx+fract(saat*.619)*389.+5.)-1.)/255.;gl_FragColor=vec4(c,1.);}`;
const tafel=(url,hart)=>{const t=new T.TextureLoader().load(url);t.generateMipmaps=false;t.flipY=false;t.colorSpace=T.NoColorSpace;t.minFilter=t.magFilter=hart?T.NearestFilter:T.LinearFilter;return t};
export class Bildschluss{
 // Q.glatt 0 aus, 1, 2 (weiter suchen, auch schwache Kanten); Q.hoch 1 hochrechnen; Q.cas 0..1
 constructor(K,Q){this.K=K;this.Q=Q;this.B=[];this.saat=0;const f=(s,u,o)=>K.fsq(s,u,{blending:T.NoBlending,...o});
  this.mK=f(KANTEN,{t:v(null),px:v(new T.Vector2),schwelle:v(.1)});this.mM=f(MISCHE,{t:v(null),tG:v(null),px:v(new T.Vector2)});
  this.mG=[8,16].map(n=>f(GEWICHT,{t:v(null),tF:v(null),tS:v(null),px:v(new T.Vector2)},{defines:{SU:n}}));
  this.mH=f(HOCH,{t:v(null),gr:v(new T.Vector2),ag:v(new T.Vector2)});this.mL=f(LETZT,{t:v(null),k:v(0),korn:v(0),saat:v(0)})}
 // A, E: Groesse, in der gerechnet wurde; X, Y: Groesse des Bildschirms in Punkten. Liefert die Groesse, die die Leinwand haben soll
 groesse(A,E,X,Y){for(const b of this.B)b.dispose();this.B=[];this.A=A;this.E=E;const Q=this.Q,hoch=Q.hoch&&(A<X||E<Y);this.X=hoch?X:A;this.Y=hoch?Y:E;this.hoch=hoch;this.an=!!(Q.glatt||hoch||Q.cas>0);if(!this.an)return[A,E];
  const o={type:T.UnsignedByteType,depthBuffer:false,generateMipmaps:false},z=(w,h,p={})=>{const r=new T.WebGLRenderTarget(w,h,{...o,...p});this.B.push(r);return r},H={type:T.HalfFloatType};
  /* zehn Bit und mehr zwischen den Schritten, sonst kaemen die Streifen schon hier hinein */this.r0=z(A,E,H);if(Q.glatt){this.r1=z(A,E,H);this.k=z(A,E);this.g=z(A,E)}if(hoch)this.r2=z(X,Y,H);
  if(Q.glatt&&!this.tF){this.tF=tafel('assets/smaa_flaeche.png');this.tS=tafel('assets/smaa_suche.png',true)}return[this.X,this.Y]}
 // dorthin malt mEnd (mit korn 0), danach macht male() weiter
 get ziel(){return this.an?this.r0:null}
 male(korn,ziel=null){const K=this.K,Q=this.Q;let q=this.r0;
  if(Q.glatt&&this.tF.image?.width&&this.tS.image?.width){const x=1/this.A,y=1/this.E,m=this.mK.uniforms,g=this.mG[Q.glatt>1?1:0],n=this.mM.uniforms;m.t.value=q.texture;m.px.value.set(x,y);m.schwelle.value=Q.glatt>1?.05:.1;K.voll(this.mK,this.k);
   g.uniforms.t.value=this.k.texture;g.uniforms.tF.value=this.tF;g.uniforms.tS.value=this.tS;g.uniforms.px.value.set(x,y);K.voll(g,this.g);n.t.value=q.texture;n.tG.value=this.g.texture;n.px.value.set(x,y);K.voll(this.mM,this.r1);q=this.r1}
  if(this.hoch){const m=this.mH.uniforms;m.t.value=q.texture;m.gr.value.set(this.A,this.E);m.ag.value.set(this.X,this.Y);K.voll(this.mH,this.r2);q=this.r2}
  const m=this.mL.uniforms;m.t.value=q.texture;m.k.value=Q.cas||0;m.korn.value=korn;m.saat.value=this.saat=(this.saat+1)%977;K.voll(this.mL,ziel)}
}
// ---------- Was die Karte kann ----------
// Abtastungen je Bildpunkt, die Farbe (halbe Gleitkommazahl) und Tiefe zugleich vertragen: [2,4,8] und vielleicht 16
export function abtastungen(R){const g=R.getContext(),L=f=>[...(g.getInternalformatParameter(g.RENDERBUFFER,f,g.SAMPLES)||[])],a=L(g.RGBA16F),b=new Set(L(g.DEPTH_COMPONENT24));return a.filter(n=>n>1&&b.has(n)&&n<=g.getParameter(g.MAX_SAMPLES)).sort((x,y)=>x-y)}
// Texturschaerfe: alle angemeldeten Bilder auf n-fach setzen, ohne sie neu hochzuladen. alle: Menge der Texturen aus tex2 und leereReihe
export function schaerfe(R,alle,n){const g=R.getContext(),e=g.getExtension('EXT_texture_filter_anisotropic');if(!e)return 1;n=Math.min(n,g.getParameter(e.MAX_TEXTURE_MAX_ANISOTROPY_EXT));
 for(const t of alle){t.anisotropy=n;const p=R.properties.get(t);if(!p.__webglTexture)continue;const z=t.isDataArrayTexture||t.isCompressedArrayTexture?g.TEXTURE_2D_ARRAY:g.TEXTURE_2D;R.state.bindTexture(z,p.__webglTexture);g.texParameterf(z,e.TEXTURE_MAX_ANISOTROPY_EXT,n);p.__currentAnisotropy=n}return n}
