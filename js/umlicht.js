// Umgebungslicht aus dem fertigen Tiefenbild, in halber Groesse gerechnet und ueber mehrere Bilder gesammelt:
// Verdeckung (Q.ao 1 und 2): wie viel vom Himmel sieht eine Stelle? In mehreren Schnitten wird links und rechts der Horizont gesucht (GTAO, nach Jimenez u. a. 2016).
//   Dabei faellt ab, aus welcher Richtung der freie Teil kommt: Eine Mulde, die nur zum hellen Himmel offen ist, wird heller als eine, die nur den Waldrand sieht.
// Widerschein (Q.gi 1 in Viertel-, 2 in halber Groesse): Licht, das von beleuchteten Flaechen zurueckkommt, mit einem zweiten Abprall aus dem Bild davor.
// Dazu die Helligkeit, an die sich das Auge gewoehnt, und die Entfernung, auf die es beim Zielen scharf stellt.
import {T,U,Q,GEMEIN} from './kern.js';
const v=x=>({value:x}),SCHRITT=2;
// Stelle aus der Mitte genau eines Bildpunkts, nie gemischt: sonst gewinnt an Kanten von Zeile zu Zeile ein anderer, das gibt Streifen
const ORT=/*glsl*/`vec3 vp(vec2 q){ivec2 g=clamp(ivec2(q/px),ivec2(0),textureSize(tT,0)-1);vec4 c=iP*vec4(vec3((vec2(g)+.5)*px,texelFetch(tT,g,0).r)*2.-1.,1.);return c.xyz/c.w;}`;
const VERDECKT=/*glsl*/`uniform sampler2D tT;uniform mat4 iP,mP,iV;uniform vec2 px;uniform float rad,kon,kraft,offen;uniform vec3 sv;
${ORT}
float himmel(vec3 m){vec3 e=uSH[0]*.282095+.488603*(uSH[1]*m.y+uSH[2]*m.z+uSH[3]*m.x)+uSH[4]*1.092548*m.x*m.y+uSH[5]*1.092548*m.y*m.z+uSH[6]*.315392*(3.*m.y*m.y-1.)+uSH[7]*1.092548*m.x*m.z+uSH[8]*.546274*(m.x*m.x-m.z*m.z);return max(dot(e,vec3(.2126,.7152,.0722)),0.);}
void main(){vec2 m=u+px*.5;float d0=texture2D(tT,m).r;if(d0>=1.){gl_FragColor=vec4(1.,99999.,1.,1.);return;}
 vec3 p=vp(m),a=vp(m+vec2(px.x,0.))-p,b=p-vp(m-vec2(px.x,0.)),c=vp(m+vec2(0.,px.y))-p,e=p-vp(m-vec2(0.,px.y)),n=cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e);n/=max(length(n),1e-12);
 vec3 V=normalize(-p),o=p*.9992;if(dot(n,V)<0.)n=-n;float R=rad*(1.+max(0.,-p.z-6.)*.06),sp=min(R*mP[1][1]*.5/-p.z,.20),j=ign(gl_FragCoord.xy),k=fract(ign(gl_FragCoord.yx+7.)*3.7),fm=-1./(.615*R),fa=.385/.615+1.,weg=1.5*px.y/max(sp,1e-5),s=0.;vec3 frei=vec3(0.);
 for(int i=0;i<SCHNITTE;i++){float w=(float(i)+j)*PI/float(SCHNITTE);vec2 r=vec2(cos(w),sin(w));vec3 d=vec3(r,0.),q=d-V*dot(d,V),ax=normalize(cross(q,V)),pn=n-ax*dot(n,ax);float l=length(pn),cn=sat(dot(pn,V)/max(l,1e-4)),g=(dot(q,pn)<0.?-1.:1.)*acos(cn),u0=cos(g+PI*.5),u1=cos(g-PI*.5),h0=u0,h1=u1;
  vec2 st=vec2(r.x*px.x/px.y,r.y)*sp;
  for(int z=0;z<STUFEN_;z++){float t=(float(z)+fract(k+float(i)*.618))/float(STUFEN_);t=t*t+weg;vec3 x=vp(m+st*t)-o,y=vp(m-st*t)-o;float lx=length(x)+1e-5,ly=length(y)+1e-5;h0=max(h0,mix(u0,dot(x,V)/lx,sat(lx*fm+fa)));h1=max(h1,mix(u1,dot(y,V)/ly,sat(ly*fm+fa)));}
  float a0=-acos(clamp(h1,-1.,1.)),a1=acos(clamp(h0,-1.,1.)),sg=sin(g);s+=l*(2.*cn+2.*(a0+a1)*sg-cos(2.*a0-g)-cos(2.*a1-g))*.25;float mi=(a0+a1)*.5;frei+=(V*cos(mi)+normalize(q)*sin(mi))*l*max(a1-a0,0.);}
 s=sat(s/float(SCHNITTE));float f=pow(max(s,.02),kraft);
 // Richtung des freien Himmels: heller oder dunkler als das, was die Flaeche ohne Hindernis saehe
 if(offen>.5&&s<.97&&dot(frei,frei)>1e-6){float e0=himmel(normalize(mat3(iV)*n)),e1=himmel(normalize(mat3(iV)*frei));f*=mix(1.,clamp(e1/max(e0,1e-3),.65,1.3),sat((1.-s)*1.6));}
 // Kontaktschatten: kurzer Weg zur Sonne im Tiefenbild, faengt Fuesse, Steine und Halme, fuer die das Schattenbild zu grob ist
 float ks=1.;if(kon>0.){float L=min(.10+.022*-p.z,.9);vec3 q0=p+n*.004*(1.+-p.z*.5);for(int i=0;i<10;i++){float t=(float(i)+.35+k*.65)/10.;vec3 q=q0+sv*L*t*t;vec4 h=mP*vec4(q,1.);vec2 w=h.xy/h.w*.5+.5;if(w.x<0.||w.y<0.||w.x>1.||w.y>1.)break;float y=vp(w).z-q.z;if(y>.004+.0016*-p.z&&y<.07+.012*-p.z){ks=t*t;break;}}ks=mix(1.,ks,kon*smoothstep(60.,30.,-p.z)*smoothstep(-.05,.15,dot(n,sv)));}
 gl_FragColor=vec4(min(f,1.15),-p.z,ks,1.);}`;
const SCHEIN=/*glsl*/`uniform sampler2D tT,tF,tG;uniform mat4 iP,mP,weg;uniform vec2 px;uniform float gr,amb,zwei;
${ORT}
void main(){float d0=texture2D(tT,u).r;if(d0>=1.){gl_FragColor=vec4(0.,0.,0.,99999.);return;}vec3 p=vp(u),a=vp(u+vec2(px.x,0.)*2.)-p,b=p-vp(u-vec2(px.x,0.)*2.),c=vp(u+vec2(0.,px.y)*2.)-p,e=p-vp(u-vec2(0.,px.y)*2.);vec3 n=cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e);n/=max(length(n),1e-12);
 vec2 o=vec2(0.);if(zwei>.5){vec4 h=weg*vec4(vec3(u,d0)*2.-1.,1.);if(h.w>0.)o=clamp(h.xy/h.w*.5+.5-u,-.2,.2);}
 float R=1.6+.05*-p.z,sp=min(R*mP[1][1]*.5/-p.z,.30),r=ign(gl_FragCoord.xy)*6.283,j=fract(ign(gl_FragCoord.yx+3.)*5.1);vec3 s=vec3(0.);float ks=0.;
 for(int i=0;i<14;i++){float f=(float(i)+j)/14.,an=r+float(i)*2.39996;vec2 q=u+vec2(cos(an)*px.x/px.y,sin(an))*sp*f;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)continue;vec3 w=vp(q)-p;float l2=dot(w,w),l=sqrt(l2)+1e-4,/* faellt mit dem Quadrat der Entfernung ab, ganz nah gedeckelt gegen einzelne helle Punkte */k=max(0.,dot(w,n)/l-.06)*f/(.14+l2/(R*R));if(k<=0.||l>R*3.)continue;
  vec3 x=max(texture2D(tF,q).rgb,0.);/* was dort vorher schon an Widerschein ankam, geht noch einmal weiter. Der Anteil bleibt unter eins, es schaukelt sich nicht auf */if(zwei>.5){float m=max(x.r,max(x.g,x.b))+1e-5;x+=x/m*min(m*PI/amb,.45)*max(texture2D(tG,q+o).rgb,0.)*.8;}s+=min(x,vec3(gr))*k;ks+=k;}
 s*=1.5/14.;/* nie mehr zurueck, als die Umgebung abstrahlt */s/=max(1.,ks*1.5/14.);if(!(dot(s,s)<1e9))s=vec3(0.);gl_FragColor=vec4(s,-p.z);}`;
// Sammeln: das neue, verrauschte Bild zu dem der Bilder davor. Wo die Stelle damals verdeckt war (Tiefe passt nicht), zaehlt nur das neue.
// Verdeckung: a ist die Zahl der gesammelten Bilder. Widerschein: in a steht die Tiefe, darum gilt dort ein fester Anteil
const SAMMLE=/*glsl*/`uniform sampler2D tN,tA,tT;uniform mat4 weg;uniform vec2 ver;uniform float neu,viel;
#ifdef FARBE
#define TI(x) x.a
#else
#define TI(x) x.g
#endif
void main(){ivec2 g=ivec2(gl_FragCoord.xy),R=textureSize(tN,0)-1;vec4 c=texelFetch(tN,g,0);gl_FragColor=c;if(TI(c)>9e4||neu>.5)return;
 vec2 m=u+ver;vec4 h=weg*vec4(vec3(m,texture2D(tT,m).r)*2.-1.,1.);if(h.w<=0.)return;/* h.w ist nur das Verhaeltnis der Tiefen */float tv=h.w*TI(c);vec2 q=(h.xy/h.w*.5+.5-ver)*vec2(R+1)-.5,f=fract(q);ivec2 b=ivec2(floor(q));
 vec4 s=vec4(0.);float w=0.;for(int i=0;i<4;i++){ivec2 o=ivec2(i&1,i>>1),k=b+o;if(k.x<0||k.y<0||k.x>R.x||k.y>R.y)continue;vec4 x=texelFetch(tA,k,0);float y=(o.x==1?f.x:1.-f.x)*(o.y==1?f.y:1.-f.y)*step(abs(TI(x)-tv),.05*tv+.04);s+=x*y;w+=y;}
 if(w<.05)return;s/=w;
 // nicht weiter weg, als die Nachbarn heute hergeben: sonst zieht hinter Laufenden ein dunkler Schatten her
 vec4 lo=c,ho=c;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec4 k=texelFetch(tN,clamp(g+ivec2(x,y),ivec2(0),R),0);if(abs(TI(k)-TI(c))>.1*TI(c)+.1)continue;lo=min(lo,k);ho=max(ho,k);}
#ifdef FARBE
 vec3 z=(ho.rgb-lo.rgb)*.25+.002;s.rgb=clamp(s.rgb,lo.rgb-z,ho.rgb+z);gl_FragColor=vec4(mix(s.rgb,c.rgb,1./viel),c.a);
#else
 float n=min(s.a,viel);s.rb=clamp(s.rb,lo.rb-.08,ho.rb+.08);vec2 e=mix(s.rb,c.rb,1./(n+1.));gl_FragColor=vec4(e.x,c.g,e.y,n+1.);
#endif
}`;
// Helligkeit fuers Auge: 240 Proben, zur Mitte hin schwerer, nach Helligkeit in Faecher sortiert. Das dunkelste Zehntel und die hellsten sieben Hundertstel
// zaehlen nicht mit: Eine Sonne am Bildrand oder ein Lagerfeuer reisst die Belichtung nicht mehr herum. Ins Helle gewoehnt es sich schneller als ins Dunkle
const AUGE=/*glsl*/`uniform sampler2D t,alt;uniform float dt;
void main(){float h[44],s[44],w=0.;for(int i=0;i<44;i++){h[i]=0.;s[i]=0.;}
 for(int y=0;y<12;y++)for(int x=0;x<20;x++){vec2 q=(vec2(x,y)+.5)/vec2(20.,12.),d=(q-.5)*vec2(1.,.9);float g=exp(-dot(d,d)*4.5),l=log2(clamp(dot(texture2D(t,q).rgb,vec3(.2126,.7152,.0722)),1e-4,400.));int i=clamp(int((l+13.5)*2.),0,43);h[i]+=g;s[i]+=l*g;w+=g;}
 float a=.10*w,b=.93*w,z=0.,S=0.,W=0.;for(int i=0;i<44;i++){if(h[i]<=0.)continue;float n=z+h[i],k=max(0.,min(n,b)-max(z,a));S+=s[i]/h[i]*k;W+=k;z=n;}
 float l=exp2(S/max(W,1e-5)),v=texture2D(alt,vec2(.5)).r;if(!(v>0.)||dt<0.){gl_FragColor=vec4(l,0.,0.,1.);return;}
 /* kleine Schwankungen (Laub, Wellen) laesst es fast durchgehen */float r=abs(log2(l/v)),k=(1.-exp(-dt*(l>v?1.9:1.15)))*mix(.2,1.,smoothstep(.03,.2,r));gl_FragColor=vec4(mix(v,l,k),0.,0.,1.);}`;
// Worauf das Auge beim Zielen scharf stellt: das Naechste in der Bildmitte, die eigenen Haende und die Waffe ausgenommen
const FOKUS=/*glsl*/`uniform sampler2D tT,alt;uniform float nah,fern,k;uniform vec2 sch;float z(vec2 q){return 2.*nah*fern/(fern+nah-(textureLod(tT,q,0.).r*2.-1.)*(fern-nah));}
void main(){float m=9e9;for(int i=0;i<13;i++){float r=i==0?0.:i<5?.5:1.,a=float(i)*1.5708+(i>4?float(i)*.785:0.);float d=z(vec2(.5)+vec2(cos(a),sin(a))*r*sch);if(d>1.4)m=min(m,d);}m=min(m,300.);float v=texture2D(alt,vec2(.5)).r;/* gemittelt wird der Kehrwert, so wie eine Linse einstellt */gl_FragColor=vec4(v>0.?1./mix(1./v,1./m,k):m,0.,0.,1.);}`;
export class Umlicht{
 constructor(K){this.K=K;this.nr=v(0);this.PV=[new T.Matrix4,new T.Matrix4];this.weg=new T.Matrix4;this.ort=new T.Vector3;this.letzt=-9;this.Z=[];const f=(s,u,o)=>K.fsq(s,u,{blending:T.NoBlending,...o}),G=GEMEIN.replace('precision highp float;precision highp int;','');
  const mat=()=>({iP:v(new T.Matrix4),mP:v(new T.Matrix4),px:v(new T.Vector2),tT:v(null)});
  this.mV=[[2,3],[3,5]].map(([a,b])=>f(G+VERDECKT,{...U,...mat(),uBildNr:this.nr,iV:v(new T.Matrix4),rad:v(.9),kon:v(0),kraft:v(1.5),offen:v(1),sv:v(new T.Vector3)},{defines:{SCHNITTE:a,STUFEN_:b}}));
  this.mS=f(G+SCHEIN,{...U,...mat(),uBildNr:this.nr,tF:v(null),tG:v(null),weg:v(this.weg),gr:v(5),amb:v(1),zwei:v(0)});
  const s=()=>({tN:v(null),tA:v(null),tT:v(null),weg:v(this.weg),ver:v(new T.Vector2),neu:v(1),viel:v(10)});this.mA=f(SAMMLE,s());this.mF=f(SAMMLE,s(),{defines:{FARBE:1}});
  this.mL=f(AUGE,{t:v(null),alt:v(null),dt:v(-1)});this.mK=f(FOKUS,{tT:v(null),alt:v(null),nah:v(.1),fern:v(9500),k:v(1),sch:v(new T.Vector2)});
  this.fok=[0,1].map(()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false}))}
 // W, H: Groesse des gerechneten Bilds
 groesse(W,H){for(const z of this.Z)z.dispose();this.Z=[];this.letzt=-9;const o={type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false},a=W>>1,b=H>>1,z=(x,y)=>{const r=new T.WebGLRenderTarget(Math.max(2,x),Math.max(2,y),o);this.Z.push(r);return r};
  this.v0=this.v1=this.vA=this.vB=this.s0=this.s1=this.sA=this.sB=null;if(Q.ao){this.v0=z(a,b);this.v1=z(a,b);this.vA=z(a,b);this.vB=z(a,b)}
  if(Q.gi){const k=Q.gi>1?0:1;this.s0=z(a>>k,b>>k);this.s1=z(a>>k,b>>k);this.sA=z(a>>k,b>>k);this.sB=z(a>>k,b>>k)}}
 // vor beiden Rechnungen: wie kommt eine Bildstelle in das Bild davor? nr: laufendes Bild, hart: Schnitt oder Sprung
 beginn(nr,hart){const c=this.K.C,p=c.position,n=this.PV[nr&1].multiplyMatrices(this.K.geradeP||c.projectionMatrix,c.matrixWorldInverse),alt=this.PV[nr&1^1];this.neu=hart||this.letzt!==nr-1||this.ort.distanceTo(p)>4?1:0;this.letzt=nr;this.ort.copy(p);this.nr.value=nr%64;
  if(!this.neu)this.weg.multiplyMatrices(alt,c.matrixWorld).multiply(c.projectionMatrixInverse);return n}
 setz(m,tT){const c=this.K.C;m.tT.value=tT;m.iP.value.copy(c.projectionMatrixInverse);m.mP.value.copy(c.projectionMatrix);m.px.value.set(1/this.K.W,1/this.K.H)}
 // ein gesammeltes Bild weichzeichnen, ohne ueber Kanten zu gehen. Heraus kommt das zweite Ziel
 weich(q,a,b,x,y,ao){const K=this.K,n=K.mUn.uniforms;n.ao.value=ao;n.t.value=q.texture;n.d.value.set(x,0);K.voll(K.mUn,a);n.t.value=a.texture;n.d.value.set(0,y);K.voll(K.mUn,b);return b}
 // Verdeckung: Bild mit r Verdeckung, g Tiefe, b Kontaktschatten. kon: Staerke des Kontaktschattens
 verdeckt(tT,kon){const K=this.K,c=K.C,M=this.mV[Q.ao>1?1:0],m=M.uniforms;this.setz(m,tT);m.iV.value.copy(c.matrixWorld);m.kon.value=kon;m.offen.value=K.innen||K.unter?0:1;m.sv.value.copy(U.uSonne.value).transformDirection(c.matrixWorldInverse);K.voll(M,this.v0);
  const s=this.mA.uniforms;s.tN.value=this.v0.texture;s.tA.value=this.vA.texture;s.tT.value=tT;s.ver.value.set(.5/K.W,.5/K.H);s.neu.value=this.neu;s.viel.value=Q.ao>1?14:10;K.voll(this.mA,this.vB);[this.vA,this.vB]=[this.vB,this.vA];return this.weich(this.vA,this.v1,this.v0,SCHRITT/K.W,SCHRITT/K.H,1)}
 // Widerschein. bild: das Bild mit dem direkten Licht, gr: hellster Wert, den eine Flaeche weitergeben darf, amb: Helligkeit des Himmels
 schein(tT,bild,gr,amb){const K=this.K,m=this.mS.uniforms;this.setz(m,tT);m.tF.value=bild.texture;m.tG.value=this.sA.texture;m.gr.value=gr;m.amb.value=amb;m.zwei.value=this.neu?0:1;K.voll(this.mS,this.s0);
  const s=this.mF.uniforms;s.tN.value=this.s0.texture;s.tA.value=this.sA.texture;s.tT.value=tT;s.neu.value=this.neu;s.viel.value=8;K.voll(this.mF,this.sB);[this.sA,this.sB]=[this.sB,this.sA];const k=SCHRITT*(Q.gi>1?1.7:3.2);return this.weich(this.sA,this.s1,this.s0,k/K.W,k/K.H,0)}
 // Helligkeit: bild ist das stark verkleinerte Bild. dt unter 0 stellt sofort um
 auge(bild,dt){const K=this.K,m=this.mL.uniforms,[a,b]=K.lum;m.t.value=bild.texture;m.alt.value=a.texture;m.dt.value=dt;K.voll(this.mL,b);K.lum=[b,a]}
 fokus(tT,dt){const K=this.K,m=this.mK.uniforms,[a,b]=this.fok,c=K.C;m.tT.value=tT;m.alt.value=a.texture;m.nah.value=c.near;m.fern.value=c.far;m.k.value=dt<0?1:1-Math.exp(-dt*7);m.sch.value.set(.012*K.H/K.W,.012);K.voll(this.mK,b);this.fok=[b,a];return b.texture}
}
