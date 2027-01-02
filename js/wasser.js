// Wasser: Oberflaeche von oben und von unten, Unterwasserbild, Lichtnetz (Kaustik), Becken im Flussbett
import {T,U,Q,LICHT,material,RAND} from './kern.js';
import {WEIT} from './modus.js';import {WEL,NW,see,welle as welleBei} from './see.js';import {fluss,BECKEN,SEE,imSee} from './plaetze.js';export {fluss,BECKEN,SEE,imSee};import {Spektrum,SPEK} from './spektrum.js';import {WF,FELD} from './wellenfeld.js';
const AB='vec3(.245,.128,.122)',STREU='vec3(.0077,.0130,.0116)';
// Wellennormale; see: 0 Fluss, 1 See
const WELLE=/*glsl*/`uniform vec4 uRing[6];
${FELD}
float fl(float z){return 70.*sin(z/310.)+38.*sin(z/137.+1.1)-40.;}
uniform vec4 uWel[${NW}];uniform vec4 uBoot[6],uBootM[6],uSpur[20];uniform vec4 uSpurK;
float talsee(vec2 q){return smoothstep(200.,120.,length((q-vec2(-215.,470.))/vec2(1.25,1.)));}
float seeF(vec2 q){${WEIT?'float f=fl(q.y),d=abs(q.x-f),t=max(talsee(q),smoothstep(18.,46.,d));if(d<46.)t=max(t,smoothstep(.4,2.,-max(hoehe(vec2(f+42.,q.y)),hoehe(vec2(f-42.,q.y)))));return t;':'return talsee(q);'}}
// Oasen liegen in Senken, ihr Wasser steht: 1 ganz still, 0 wie sonst. Erst Sturm kraeuselt es (uRuhe aus see.js; gleiche Rechnung wie still() dort)
uniform float uRuhe;float still(vec2 q){return ${WEIT?'uRuhe*smoothstep(-1480.,-1560.,q.x)*step(-2350.,q.y)*step(q.y,1080.)':'0.'};}
// Wellen: dieselbe Rechnung wie welle() in see.js. x Hoehe, yz Steigung, alles ohne den Anteil am Ort
vec3 welleH(vec2 q){vec3 s=vec3(0.);for(int i=0;i<${NW};i++){vec4 w=uWel[i];float a=dot(w.xy,q)+w.z;s+=w.w*vec3(sin(a),w.xy*cos(a));}return s;}
// Sturm: spitze Kaemme, flache Taeler (Gerstner, siehe see.js). steilD schiebt das ruhige Wasser zum Kamm, ruheort rechnet zurueck
uniform float uSteil;vec2 steilD(vec2 q,float o){vec2 d=vec2(0.);for(int i=0;i<${NW};i++){vec4 w=uWel[i];d+=normalize(w.xy)*w.w*cos(dot(w.xy,q)+w.z);}return d*uSteil*o;}
// x Hoehe, yz Steigung, w wie eng es am Kamm zusammengeschoben ist (ab etwa .4 bricht er)
vec4 welleS(vec2 q,float o){vec2 u=q;if(uSteil*o>.01)for(int k=0;k<3;k++)u=q-steilD(u,o);vec3 s=vec3(0.);float e=0.;for(int i=0;i<${NW};i++){vec4 w=uWel[i];float a=dot(w.xy,u)+w.z,h=sin(a);s+=w.w*vec3(h,w.xy*cos(a));e+=w.w*length(w.xy)*h;}e*=uSteil*o;s*=o;return vec4(s.x,s.yz/max(.35,1.-e),e);}
float welleO(vec2 q){float t=uPegel-hoehe(q);return t<.5?0.:seeF(q)*smoothstep(.5,3.2,t)*${WEIT?'(1.-.55*talsee(q))*(1.-.97*still(q))':'.45'};}
vec2 stroem(vec2 q,float see){return normalize(vec2((fl(q.y+4.)-fl(q.y-4.))/8.,1.))*mix(.55,.03,see);}
/*N*/float spV=0.,spH=0.,spT=0.;
// Kreise von Steinen, Tieren und Tropfen
vec2 ringe(vec2 q,float L){vec2 a=vec2(0.);float wf=feldG(q);if(wf>0.)a+=feld(q);if(uWf.w<.5)for(int i=0;i<6;i++){vec4 r=uRing[i];if(r.z<0.)continue;vec2 o=q-r.xy;float l=length(o),w=r.z*1.5;float k=sin((l-w)*14.)*exp(-pow((l-w)*2.2,2.))*r.w*exp(-r.z*1.2);a+=o/(l+.01)*k*.5;}
 /* Tropfen: das Wellenfeld ist fuer so kleine Ringe zu grob, darum immer gerechnet. spT hellt den Ringwall auf, in dem sich der Himmel spiegelt */if(uRegen>.02&&L<48.)for(int i=0;i<4;i++){float g=i==0?.46:i==1?.33:i==2?.61:.27;vec2 u=q/g+float(i)*7.3,z=floor(u);vec3 h=hash3(vec3(z,float(i)*13.+floor(uZeit*1.35+hash1(z+float(i)))));if(h.z>.25+uRegen*.75)continue;float t=fract(uZeit*1.35+hash1(z+float(i)));vec2 o=(u-z-.3-h.xy*.4)*g;float l=length(o),w=t*(.10+.09*h.y),k=sin((l-w)*150.)*exp(-abs(l-w)*78.)*(1.-t)*(1.-t)*(.45+.55*h.x);a+=o/(l+.004)*k*.95*smoothstep(48.,18.,L);spT+=max(k,0.)*smoothstep(22.,5.,L);if(l<.010&&t<.12)spT+=.8*smoothstep(9.,3.,L);}
 return a;}
#ifdef SPEKTRUM
${SPEK}
vec3 welleN(vec2 q,float L,float see,vec2 st){vec4 s=spek(q,see,st,L);float ru=1.-.955*still(q);s.xyz*=ru;s.w*=ru*ru;spV=s.w;spH=s.z;vec2 a=s.xy+ringe(q,L);return normalize(vec3(-a.x,1.,-a.y));}
#else
vec3 welleN(vec2 q,float L,float see,vec2 st){float ph=uZeit*.35;float f1=fract(ph),f2=fract(ph+.5);vec2 a=vec2(0.);for(int i=0;i<2;i++){float f=i==0?f1:f2;float w=1.-abs(f*2.-1.);vec2 u=q-st*f*3.;
  vec4 n0=texture(uRausch,u*.11+float(i)*.37),nx=texture(uRausch,(u+vec2(.15,0.))*.11+float(i)*.37),ny=texture(uRausch,(u+vec2(0.,.15))*.11+float(i)*.37);vec4 m0=texture(uRausch,u*.42+uZeit*.012),mx_=texture(uRausch,(u+vec2(.05,0.))*.42+uZeit*.012),my=texture(uRausch,(u+vec2(0.,.05))*.42+uZeit*.012);a+=w*(vec2(nx.r-n0.r,ny.r-n0.r)*1.8+vec2(mx_.g-m0.g,my.g-m0.g)*1.3);}
 float ruhe=mix(1.,.32+uWind.z*.5,see);a*=ruhe*mix(1.,.35,smoothstep(20.,200.,L))*(1.-.955*still(q));a+=ringe(q,L);
 return normalize(vec3(-a.x,1.,-a.y));}
#endif
`;
const KAUSTIK=/*glsl*/`
float kau(vec2 p){float t=uZeit*.62+23.;p+=(texture(uRausch,p*.017).rg-.5)*2.6;vec2 a=mod(p*1.75,6.28318)-250.;vec2 i=a;float c=1.;for(int n=0;n<4;n++){float q=t*(1.-(3.5/float(n+1)));i=a+vec2(cos(q-i.x)+sin(q+i.y),sin(q-i.y)+cos(q+i.x));c+=1./length(vec2(a.x/(sin(i.x+q)/.005),a.y/(cos(i.y+q)/.005)));}c/=4.;c=1.17-pow(c,1.4);return pow(abs(c),8.);}
vec3 sonneW(){return -refract(-uSonne,vec3(0.,1.,0.),.752);}
// Aufhellung eines besonnten Punktes unter Wasser
float netz(vec3 g){float t=uPegel-g.y;if(t<.01)return 1.;vec3 s=sonneW();vec2 e=g.xz+s.xz/max(s.y,.3)*t;float k=min(kau(e)*1.15,2.4);float f=smoothstep(.02,.55,t)*exp(-t*.16);return mix(1.,.62+1.75*k,f*smoothstep(.05,.30,uSonne.y));}`;
// Rundes Netz um die Kamera, nah fein, fern grob. Von aussen nach innen gezeichnet: ohne Tiefenvergleich decken nahe Wellen so die fernen
function netz(){const S=128,R=[0];while(R.at(-1)<(WEIT?5500:3000))R.push(R.at(-1)+Math.max(.42,R.at(-1)*.055));const n=R.length,P=new Float32Array(n*S*3),I=[];
 for(let j=0;j<n;j++)for(let i=0;i<S;i++){const a=(i+(j&1)*.5)/S*Math.PI*2,k=(j*S+i)*3;P[k]=Math.cos(a)*R[j];P[k+1]=Math.sin(a)*R[j]}
 for(let j=n-2;j>=0;j--)for(let i=0;i<S;i++){const a=j*S+i,b=j*S+(i+1)%S,c=a+S,d=b+S;if(j&1)I.push(a,c,d,a,d,b);else I.push(a,c,b,b,c,d)}
 const g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(P,3));g.setIndex(I);return g}
// Boote im Wasser: uBoot x,z,Richtung,Fahrt; uBootM halbe Laenge, halbe Breite, hohl (dann bleibt das Wasser draussen), an. uSpur: x,z,Alter,Staerke
const BOOTE=/*glsl*/`
bool imBoot(vec2 q){for(int i=0;i<6;i++){vec4 m=uBootM[i];if(m.w<.5||m.z<.5)continue;vec4 b=uBoot[i];vec2 o=q-b.xy;if(dot(o,o)>m.x*m.x)continue;float s=sin(b.z),c=cos(b.z);vec2 l=vec2(o.x*c-o.y*s,o.x*s+o.y*c);if(abs(l.x)<m.y*pow(max(0.,1.-pow(abs(l.y)/m.x,2.6)),.6))return true;}return false;}
// xy: Neigung des Wassers durch Bug- und Heckwelle, z: Schaum
vec3 bootW(vec2 q){vec3 r=vec3(0.);for(int i=0;i<6;i++){vec4 m=uBootM[i];if(m.w<.5)continue;vec4 b=uBoot[i];vec2 o=q-b.xy;if(dot(o,o)>140.)continue;float s=sin(b.z),c=cos(b.z),v=min(abs(b.w)*.28,1.2);vec2 l=vec2(o.x*c-o.y*s,(o.x*s+o.y*c)*(b.w<0.?-1.:1.));
  float y=abs(l.y)/m.x,e=y<1.?abs(l.x)-m.y*(m.z>.5?pow(1.-pow(y,2.6),.6):1.):length(vec2(l.x,(y-1.)*m.x));r.z+=exp(-abs(e)*7.)*(.10+.55*v);
  float d=m.x-l.y;if(d>0.){float x=m.y*.55+d*.30,k=(abs(l.x)-x)/(.10+.055*d),f=exp(-k*k)*exp(-d*.20)*v;r.z+=f*.75;r.xy+=vec2(c,-s)*sign(l.x)*(-k*f)*.55;}}
 if(uSpurK.z>0.&&distance(q,uSpurK.xy)<uSpurK.z)for(int i=0;i<20;i++){vec4 p=uSpur[i];if(p.w<=0.)continue;vec2 o=q-p.xy;float w=.30+p.z*.16;r.z+=p.w*exp(-dot(o,o)/(w*w))*exp(-p.z*.34)*.85;}
 return r;}`;
export function baueWasser(W,GEL){const K=W.K,Sp=W.Spek=new Spektrum(K),defs=Q.welle?{SPEKTRUM:1}:{};const uw=W.uw={...Sp.u,...WF,tFarbe:{value:null},tTiefe:{value:null},tSp:{value:null},iPV:{value:new T.Matrix4},PV:{value:new T.Matrix4},spM:{value:new T.Matrix4},uGr:{value:new T.Vector2},uRing:{value:Array.from({length:6},()=>new T.Vector4(0,0,-1,0))},uWel:{value:WEL},uSteil:see.steil,uRuhe:see.ruhe,uBoot:{value:Array.from({length:6},()=>new T.Vector4)},uBootM:{value:Array.from({length:6},()=>new T.Vector4)},uSpur:{value:Array.from({length:20},()=>new T.Vector4(0,0,0,0))},uSpurK:{value:new T.Vector4(0,0,-1,0)},...(WEIT?{uFW:{value:0}}:{})};
 const v=GEL+WELLE.replace('/*N*/','#ifdef NIE\n')+`
#endif
varying vec3 vP;varying float vO;void main(){vec2 m=${WEIT?'uWM':'cameraPosition.xz'},q=m+position.xy;q=${WEIT?'clamp(q,m-3850.,m+3850.)':'clamp(q,vec2(-1020.),vec2(1020.))'};float L=length(position.xy);vO=L<900.?welleO(q):0.;float h=L<100.&&vO>.004?welleH(q).x*vO*smoothstep(96.,52.,L):0.;if(h!=0.&&uSteil>.01)q+=steilD(q,vO)*smoothstep(96.,52.,L);vP=vec3(q.x,uPegel+h,q.y);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,kopf=GEL+`${WEIT?'uniform float uFW;':''}varying vec3 vP;varying float vO;uniform sampler2D tFarbe,tTiefe,tSp;uniform mat4 iPV,PV,spM;uniform vec2 uGr;`+WELLE+KAUSTIK+BOOTE;
 // ---- von oben ----
 W.wM=material({name:'wasser',defines:defs,side:T.DoubleSide,depthTest:false,depthWrite:false,uniforms:{...W.t,...uw},v,f:kopf+`
void main(){if(imBoot(vP.xz))discard;vec2 s=gl_FragCoord.xy/uGr;float d=texture(tTiefe,s).r;if(d<gl_FragCoord.z)discard;vec4 c4=iPV*vec4(vec3(s,d)*2.-1.,1.);vec3 g=c4.xyz/c4.w;vec3 V=cameraPosition-vP;float L=length(V);V/=L;float dick=distance(g,vP);vec2 q=vP.xz;
 float see=seeF(q);vec2 st=stroem(q,see);vec3 n=welleN(q,L,see,st);float boden=vP.y-hoehe(q);vec3 wh=vec3(0.),bw=bootW(q);float eng=0.;if(vO>.004){vec4 wk=welleS(q,vO);wh=wk.xyz*smoothstep(700.,90.,L);eng=wk.w*smoothstep(500.,120.,L);n=normalize(n+vec3(-wh.y,0.,-wh.z));}n=normalize(n+vec3(bw.x,0.,bw.y));
 vec2 br=s+n.xz*.055*min(1.,dick*.8)/(1.+L*.05);float d2=texture(tTiefe,br).r;if(d2<gl_FragCoord.z)br=s;else{c4=iPV*vec4(vec3(br,d2)*2.-1.,1.);g=c4.xyz/c4.w;dick=distance(g,vP);}vec3 unten=texture(tFarbe,br).rgb;float sh=schatten(vP,vec3(0.,1.,0.));vec3 oben=umgebung(vec3(0.,1.,0.));
 float hell=dot(uSonneF,vec3(.33))*max(uSonne.y,0.);hell=hell/(hell+dot(oben,vec3(.33)));if(L<70.)unten*=1.+(netz(g)-1.)*sh*hell*smoothstep(70.,35.,L);
 vec3 ab=exp(-dick*${AB});vec3 tr=${STREU}*(oben+uSonneF*max(uSonne.y,0.));float fl=smoothstep(.05,.8,uPegel);ab=mix(ab,ab*exp(-dick*vec3(1.1,1.3,1.7)),fl);tr=mix(tr,vec3(.030,.022,.013)*(oben+uSonneF*max(uSonne.y,0.)),fl);vec3 c=unten*ab+tr*(1.-ab);
 vec4 sp=spM*vec4(vP+vec3(n.x,0.,n.z)*2.2,1.);vec2 su=sp.xy/sp.w;vec3 R=texture(tSp,clamp(su,.002,.998)).rgb;${WEIT?'if(uFW>.5){vec3 rr=reflect(-V,n);rr.y=abs(rr.y);R=himmelTief(rr,1.);}':''}float nv=sat(dot(n,V));
#ifdef SPEKTRUM
 float sv=sqrt(spV),F=.02+.98*pow(1.-nv,5.*exp(-2.69*sv))/(1.+22.7*sv*sqrt(sv)),gr_=clamp(pow(2.*spV+4e-5,.25),.085,.55);
#else
 float F=.02+.98*pow(1.-nv,5.),gr_=.09;
#endif
 c=mix(c,R,F);c+=oben*min(spT,1.)*.075;c+=uSonneF*sh*min(ggx(n,V,uSonne,gr_),60.)*sat(dot(n,uSonne))*(.02+.98*pow(1.-sat(dot(normalize(V+uSonne),V)),5.));
 float sch=smoothstep(.62,.80,texture(uRausch,(q-st*uZeit*1.1)*.34).g*.6+texture(uRausch,(q-st*uZeit*1.3)*1.1).b*.45)*smoothstep(.62,.05,boden)*(1.-see)${WEIT?'*(1.-.94*smoothstep(1490.,1560.,q.x))/* im Regenwald steht das Wasser fast still zwischen den Staemmen */':''}+smoothstep(.10,.0,boden+.04*sin(uZeit*1.3+q.x*2.+q.y))*.35*(1.-.9*still(q));c=mix(c,vec3(.8)*(oben+uSonneF*sh*max(uSonne.y,0.))/PI,sat(sch)*.30);
#ifdef SPEKTRUM
 // Brandung: Wellen laufen auf das Ufer zu, richten sich im Flachen auf und brechen. Vorn eine Kante aus Schaum, dahinter loest er sich auf. Bei wenig Wind plaetschert es nur am Rand
 if(see>.4&&boden<2.8&&L<420.&&still(q)<.5${WEIT?'&&q.x<1560.':''}){float t=max(boden,0.),wi=uSpe.w,z=texture(uRausch,q*.0105).r*2.6+texture(uRausch,q*.041).g*.75,x=fract(sqrt(t)*.95+uZeit*.105+z),k=see*smoothstep(mix(.35,2.5,sat(wi*.8)),mix(.08,.7,sat(wi*.8)),t)*smoothstep(-.03,.10,boden)*smoothstep(.12,.75,wi)${WEIT?'*(1.-smoothstep(1490.,1560.,q.x))':''};
  if(k>.01){/* vorn laeuft die Welle weich aus, dahinter reisst der Schaum zu Netzen und Flocken auf */float g=texture(uRausch,q*.42+uZeit*.02).g,b=texture(uRausch,q*1.7-uZeit*.035).b,z2=texture(uRausch,q*5.3+uZeit*.05).r,m=g*.50+b*.42+z2*.22,f=exp(-x*4.2)*smoothstep(0.,.055+.05*b,x),d=smoothstep(.16,-.22,m-.30-f*.46);c=mix(c,vec3(.80)*(.74+.42*z2)*(oben+uSonneF*sh*max(uSonne.y,0.))/PI,sat(k*d*min(1.,f*2.1))*(.62+.24*b));}}
#endif
 // Schaum: am Boot, im Kielwasser und bei Sturm auf den Kaemmen
 {/* viele Wellen heben sich meist auf: schon ein Viertel der groessten Hoehe ist ein Kamm. Dahinter zieht der Wind den Schaum zu Streifen */float stu=vO*smoothstep(.95,1.7,uWind.z),hk=wh.x/max(.02,uSpurK.w),km=stu*smoothstep(.24,.50,hk+.26*(texture(uRausch,q*.063+uZeit*.004).r-.5)+.20*(texture(uRausch,q*.29-uZeit*.011).g-.5))*.72;km=max(km,smoothstep(.13,.32,eng));if(stu>.01&&L<400.){vec2 wd=normalize(uWind.xy+1e-4),sq=vec2(dot(q,wd),dot(q,vec2(-wd.y,wd.x)));float sf=texture(uRausch,vec2(sq.x*.021-uZeit*.018,sq.y*.19)).g*.6+texture(uRausch,vec2(sq.x*.11-uZeit*.03,sq.y*.44)).b*.4;km=max(km,stu*smoothstep(.50,.78,sf)*.34*smoothstep(-.25,.20,hk)*smoothstep(400.,150.,L));if(L<30.)km*=mix(1.,.45+.75*smoothstep(.22,.74,texture(uRausch,q*.83+uZeit*.02).b*.40+texture(uRausch,q*2.9-uZeit*.03).r*.35+texture(uRausch,q*7.7).g*.25),smoothstep(30.,5.,L));}float g=bw.z+km*.9;if(g>.01){float m=texture(uRausch,q*.55+uZeit*.03).g*.55+texture(uRausch,q*2.1-uZeit*.05).b*.55;c=mix(c,vec3(.82)*(oben+uSonneF*sh*max(uSonne.y,0.))/PI,sat(smoothstep(.30,.78,m*.75+g*.42)*min(1.,g*1.25))*.72);}}
 float rd=smoothstep(0.,.06,dick);c=mix(unten,c,rd);if(uSchnee>.5){float ei=smoothstep(.42,.55,texture(uRausch,q*.03).r+see*.2-boden*.10);c=mix(c,vec3(.55,.62,.68)*(oben+uSonneF*sh*uSonne.y)/PI*(.7+.5*texture(uRausch,q*.2).g),ei*.8);}${WEIT?'vec3 cn=nebel(c,vP);if(L>2700.){vec3 d=-V;cn=mix(cn,nebel(himmelTief(d,2.),cameraPosition+d*7000.),smoothstep(2700.,3800.,L));}gl_FragColor=vec4(cn,1.);':'gl_FragColor=vec4(nebel(c,vP),1.);'}}`});
 // ---- von unten: Fenster nach oben, aussen herum spiegelt sich der Grund ----
 const wU=material({name:'wasserU',defines:defs,side:T.DoubleSide,depthTest:false,depthWrite:false,uniforms:{...W.t,...uw},v,f:kopf+`
void main(){vec2 s=gl_FragCoord.xy/uGr;float d=texture(tTiefe,s).r;if(d<gl_FragCoord.z)discard;vec3 I=vP-cameraPosition;float L=length(I);I/=L;vec2 q=vP.xz;float see=seeF(q);vec3 n=welleN(q,L*2.,see,stroem(q,see));if(vO>.004){vec3 wh=welleS(q,vO).xyz;n=normalize(n+vec3(-wh.y,0.,-wh.z));}vec3 oben=umgebung(vec3(0.,1.,0.)),li=oben+uSonneF*max(uSonne.y,0.);float tief=max(uPegel-hoehe(q),.02);
 vec3 R=reflect(I,-n);R.y=min(R.y,-.03);R=normalize(R);float tt=min(tief/-R.y,40.);vec4 p=PV*vec4(vP+R*tt,1.);vec2 w=p.xy/p.w*.5+.5;vec3 bed=vec3(.050,.046,.030)*li*exp(-tief*.12)*mix(.22,1.,smoothstep(0.,1.1,tief));if(p.w>0.){float r=max(abs(w.x-.5),abs(w.y-.5));float e=texture(tTiefe,clamp(w,0.,1.)).r;vec4 c4=iPV*vec4(vec3(w,e)*2.-1.,1.);float k=smoothstep(.5,.42,r)*smoothstep(4.,1.,distance(c4.xyz/c4.w,vP+R*tt));bed=mix(bed,texture(tFarbe,w).rgb,k);}
 vec3 ab=exp(-tt*${AB});vec3 sp=bed*ab+${STREU}*li*(1.-ab);vec3 c=sp;float sh=schatten(vP,vec3(0.,1.,0.));
 vec3 T_=refract(I,-n,1.33);if(dot(T_,T_)>.5){float F=.02+.98*pow(1.-sat(dot(T_,n)),5.);vec3 o=himmelTief(T_,1.);vec4 z=PV*vec4(vP+T_*70.,1.);if(z.w>0.){vec2 u=z.xy/z.w*.5+.5;float k=smoothstep(.5,.43,max(abs(u.x-.5),abs(u.y-.5)));u=clamp(u,.001,.999);vec4 c4=iPV*vec4(vec3(u,texture(tTiefe,u).r)*2.-1.,1.);k*=step(uPegel,c4.y/c4.w);o=mix(o,texture(tFarbe,u).rgb,k);}
  float m=sat(dot(T_,uSonne));o+=uSonneF*sh*(pow(m,900.)*26.+pow(m,60.)*.55);c=mix(o,sp,F);}
 float rand=smoothstep(.12,.0,tief-.10*texture(uRausch,q*.9+uZeit*.02).g);c=mix(c,bed*1.1+vec3(.02,.026,.024)*li/PI,rand*.7);if(uSchnee>.5){float ei=smoothstep(.42,.55,texture(uRausch,q*.03).r+see*.2-tief*.10);c=mix(c,vec3(.16,.23,.26)*li/PI,ei*.85);}gl_FragColor=vec4(c,1.);}`});
 // ---- Bild unter Wasser: Daempfung, Streulicht mit Strahlen, Lichtnetz ----
 const kurz=LICHT.replace('precision highp float;precision highp int;','');
 const mT=K.fsq(kurz+KAUSTIK+`uniform sampler2D t,tT;uniform mat4 iPV;uniform vec3 kp;uniform int nS;uniform float uWH;
void main(){float d=texture2D(tT,u).r;vec4 a=iPV*vec4(u*2.-1.,-1.,1.),b=iPV*vec4(vec3(u,d)*2.-1.,1.);vec3 o=a.xyz/a.w,g=b.xyz/b.w;o.y-=uPegel+uWH;g.y-=uPegel+uWH;vec3 c=texture2D(t,u).rgb;float wl=.010*sin(o.x*9.+uZeit*2.3)+.008*sin(o.z*13.-uZeit*1.7);if(o.y>wl){gl_FragColor=vec4(c*mix(1.,.55,smoothstep(.012,.0,o.y-wl)),1.);return;}
 vec3 v=g-o;float L=length(v);v/=L;float Ls=v.y>1e-4?max(0.,(wl-o.y)/v.y):1e9;vec3 amb=umgebung(vec3(0.,1.,0.));float so=max(uSonne.y,0.);vec3 AB_=${AB};
 float hell=dot(uSonneF,vec3(.33))*so;hell=hell/(hell+dot(amb,vec3(.33)));if(Ls>L&&d<1.){float sh=schatten(vec3(g.x,uPegel,g.z),vec3(0.,1.,0.));c*=1.+(netz(g+vec3(0.,uPegel,0.))-1.)*sh*hell*smoothstep(.02,.35,L);c*=exp(g.y*.075);}
 float D=min(min(L,Ls),45.);c*=exp(-D*AB_);
 vec3 s=sonneW();float mu=dot(v,uSonne);float ph=.55+2.4*pow(sat(mu*.5+.5),9.);float j=ign(gl_FragCoord.xy+fract(uZeit)*61.);vec3 sum=vec3(0.);float n=float(nS);
 for(int i=0;i<nS;i++){float x=(float(i)+j)/n;float tt=D*x*x,dt=D*2.*x/n;vec3 q=o+v*tt;float ti=max(-q.y,0.);vec2 e=q.xz+s.xz/max(s.y,.3)*ti;float st=textureLod(uRausch,e*.085+vec2(uZeit*.013,-uZeit*.010),0.).g*.6+textureLod(uRausch,e*.21-uZeit*.02,0.).b*.4;st=smoothstep(.42,.72,st);float sh=1.;vec4 k4=uSM[0]*vec4(e.x,0.,e.y,1.);if(all(lessThan(abs(k4.xy-.5),vec2(.48)))&&k4.z<1.&&k4.z>0.)sh=textureLod(uSchatten,vec3(k4.xy*.5,k4.z),0.);else{vec3 k=(uFM*vec4(e.x,0.,e.y,1.)).xyz;sh=textureLod(uFern,k,0.);}
  sum+=exp(-tt*AB_)*dt*(amb*.9+uSonneF*so*ph*sh*(.30+2.1*st*exp(-ti*.10)))*exp(-ti*vec3(.13,.055,.05));}
 c+=sum*${STREU}*AB_*1.25;gl_FragColor=vec4(c,1.);}`,{...U,t:{value:null},tT:{value:null},iPV:uw.iPV,kp:{value:new T.Vector3},nS:{value:12},uWH:uw.uWH={value:0}});
 const g=netz();W.wS=new T.Scene;const M=new T.Mesh(g,W.wM);M.frustumCulled=false;W.wS.add(M);W.wP=[];for(let z=-860;z<=860;z+=24)W.wP.push(new T.Vector3(fluss(z),0,z));for(let a=0;a<6.28;a+=.6)W.wP.push(new T.Vector3(-215+130*Math.cos(a),0,470+110*Math.sin(a)));
 const sk=W.spK=new T.PerspectiveCamera;sk.layers.disableAll();sk.layers.enable(3);
 // Das Spiegelbild ist um RAND groesser als der Blick: Beim blossen Umsehen bleibt es Punkt fuer Punkt richtig (gleiches Auge), es reicht dann fuer vier Bilder (kern.js spiegelRuht).
 // Gezeichnet wird nur der Ausschnitt, in dem Wasser liegen kann (V13); was sich dort nicht spiegelt, faellt schon bei der Auslese weg.
 // Die Matrix wird auf den Ausschnitt gezogen und das Sichtfeld dazu gesetzt, jeder Bildpunkt bleibt, wo er waere. Liefert false, wenn kein Wasser im Bild ist
 const aM=new T.Matrix4,aP=Array.from({length:4},()=>new T.Vector4),aZ=new T.Matrix4,aF=new T.Frustum,aS=new T.Sphere;let FL=null;
 // Felder von 24 m, in denen im Tal Wasser steht (einmal aus dem Gelaende gelesen); im Weiten Land fuehrt W.wP die Felder von 64 m
 const felder=()=>{const L=[];for(let z=-900;z<900;z+=24)for(let x=-900;x<900;x+=24){let da=false;for(let i=2;i<24&&!da;i+=5)for(let j=2;j<24&&!da;j+=5)da=W.hoehe(x+i,z+j)<.12;if(da)L.push(new T.Vector3(x+12,0,z+12))}return L};
 const ausschnitt=(P,H)=>{const Z=K.sp,B=Z.width,L=Z.height;Z.viewport.set(0,0,B,L);if(K.ohneAusschnitt)return true;aM.multiplyMatrices(sk.projectionMatrix,sk.matrixWorldInverse);aF.setFromProjectionMatrix(aM);let X0=9,X1=-9,Y0=9,Y1=-9,x0,x1,y0,y1;const punkt=(x,y)=>{if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y};
  const flaeche=(X,Y,ex,ey)=>{aS.center.set(X,H,Y);aS.radius=ex*1.5;if(!aF.intersectsSphere(aS))return;for(const h of[-.5,.6]){x0=y0=1e9;x1=y1=-1e9;aP[0].set(X-ex,H+h,Y-ey,1);aP[1].set(X+ex,H+h,Y-ey,1);aP[2].set(X+ex,H+h,Y+ey,1);aP[3].set(X-ex,H+h,Y+ey,1);for(const a of aP)a.applyMatrix4(aM);
    // hinter dem Auge abschneiden
    for(let i=0;i<4;i++){const a=aP[i],b=aP[(i+1)%4],va=a.w-.1,vb=b.w-.1;if(va>0)punkt(a.x/a.w,a.y/a.w);if(va>0!==vb>0){const t=va/(va-vb),w=a.w+(b.w-a.w)*t;punkt((a.x+(b.x-a.x)*t)/w,(a.y+(b.y-a.y)*t)/w)}}
    if(x1>-1.05&&x0<1.05&&y1>-1.05&&y0<1.05){X0=Math.min(X0,x0);X1=Math.max(X1,x1);Y0=Math.min(Y0,y0);Y1=Math.max(Y1,y1)}}},q=H*32;
  const ra=(WEIT?35:14)+q;for(const w of WEIT?W.wP:FL??=felder())if(w.distanceToSquared(P)<4e6)flaeche(w.x,w.z,w.ex?w.ex+q:ra,w.ey?w.ey+q:ra);
  if(X0>X1)return false;const px=(v,n,d)=>Math.min(n,Math.max(0,d?Math.ceil((v*.5+.54)*n):Math.floor((v*.5+.46)*n))),l=px(X0,B),r=px(X1,B,1),u=px(Y0,L),o=px(Y1,L,1),b=r-l,h=o-u;if(b<2||h<2)return false;if(b*h>B*L*.96)return true;
  const sx=B/b,sy=L/h;aZ.set(sx,0,0,sx-1-2*l/b,0,sy,0,sy-1-2*u/h,0,0,1,0,0,0,0,1);sk.projectionMatrix.premultiply(aZ);sk.projectionMatrixInverse.copy(sk.projectionMatrix).invert();Z.viewport.set(l,u,b,h);return true};
 K.spiegelBild=()=>{const C=K.C,p=C.position;const s=new T.Sphere,H=W.pegel||0;const bei=W.hoehe(p.x,p.z)<H-.03,wh=uw.uWH.value=bei&&p.y<H+3&&!K.innen?welleBei(W,p.x,p.z):0;uw.uSpurK.value.w=see.summe;/* im hohlen Boot liegt das Auge tief, aber trocken */const trocken=W.trocken?.(p);K.unter=p.y<H+wh&&bei&&!trocken;K.halb=p.y<H+wh+.22&&bei&&!trocken;K.wasserAn=!K.innen&&(K.unter||p.y>H&&W.wP.some(q=>{s.center.copy(q);s.radius=(WEIT?58:22)+H*32;return q.distanceToSquared(p)<1.2e6&&W.fr.intersectsSphere(s)}));W.fernWasser?.(p,s);K.seite(K.wasserAn?K.unter?1:-1:0);K.regenSeite?.(K.wasserAn);if(!K.wasserAn||K.unter||uw.uFW?.value||K.spiegelRuht())return;
  const f=new T.Vector3;C.getWorldDirection(f);sk.fov=C.fov;sk.aspect=C.aspect;sk.near=.1;sk.far=9500;sk.position.set(p.x,2*H-p.y,p.z);sk.up.set(0,1,0).applyQuaternion(C.quaternion);sk.up.y*=-1;sk.lookAt(p.x+f.x,2*H-(p.y+f.y),p.z+f.z);sk.updateMatrixWorld();sk.projectionMatrix.copy(C.projectionMatrix);{const m=sk.projectionMatrix.elements;for(const i of[0,4,8,12,1,5,9,13])m[i]/=RAND}
  const B=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);uw.spM.value.copy(B).multiply(sk.projectionMatrix).multiply(sk.matrixWorldInverse);
  const pl=new T.Plane(new T.Vector3(0,1,0),-.02-H).applyMatrix4(sk.matrixWorldInverse);const cp=new T.Vector4(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant);const m=sk.projectionMatrix.elements,q=new T.Vector4((Math.sign(cp.x)+m[8])/m[0],(Math.sign(cp.y)+m[9])/m[5],-1,(1+m[10])/m[14]);cp.multiplyScalar(2/cp.dot(q));m[2]=cp.x;m[6]=cp.y;m[10]=cp.z+1;m[14]=cp.w;sk.projectionMatrixInverse.copy(sk.projectionMatrix).invert();if(!ausschnitt(p,H))return;
  K.R.setRenderTarget(K.sp);K.R.setClearColor(0,1);K.R.clear();const zu=K.fuerSpiegel();K.R.render(K.S,sk);zu();K.sp.viewport.set(0,0,K.sp.width,K.sp.height);uw.tSp.value=K.sp.texture};
 K.seite=()=>{};// setzen die Teilchen
 K.vorBild.push(()=>{if(K.wasserAn!==false)Sp.male()});
 K.nachOpak=(a,b)=>{if(!K.wasserAn)return;K.mKopieA.uniforms.t.value=a.texture;K.voll(K.mKopieA,b);uw.tFarbe.value=a.texture;uw.tTiefe.value=a.depthTexture;uw.iPV.value.multiplyMatrices(K.C.matrixWorld,K.C.projectionMatrixInverse);uw.PV.value.multiplyMatrices(K.C.projectionMatrix,K.C.matrixWorldInverse);uw.uGr.value.set(K.W,K.H);M.material=K.unter?wU:W.wM;K.R.setRenderTarget(b);K.frage(1);K.R.render(W.wS,K.C);K.frage(0);
  if(K.halb){const m=mT.uniforms;m.t.value=b.texture;m.tT.value=a.depthTexture;m.kp.value.copy(K.C.position);m.nS.value=Math.round(10+Q.strahl*.4);K.voll(mT,K.rt2);[K.rt2,K.rt3]=[K.rt3,K.rt2]}K.nachRegen?.(K.rt3,uw);K.nachWasser?.(K.rt3,uw)};
 K.warmWasser=()=>[wU];W.ringI=0}
