// Formenbau: Waffen, Zelte und Werkzeuge aus Rohren, Klingen und Fellen
import {T,U,Q,material} from './kern.js';import {lagen} from './welt.js';import {ALT,ALTER} from './verwittern.js';
const V=T.Vector3;export const v3=(x,y,z)=>new V(x,y,z);
export const zufall=s=>()=>(s=Math.imul(s^s>>>15,2246822519)+1013904223>>>0,(Math.imul(s,2654435761)>>>0)/4294967296);
// Stoffe: 0 Holz, 1 Leder, 2 Knochen, 3 Feuerstein, 4 Sehne, 5 Feder, 6 Kohle/Glut, 8 Zelthaut, 10+n Foto-Textur n
// Kohle: Farbe = [Staerke der Glut, Lage, Breite]. Lage 1 Glutbett (flach), .5 brennendes Scheit (vom kalten zum heissen Ende), .25 sonst;
// Breite: Umfang des Rohrs in m durch sein uv, damit die Risse in beiden Richtungen gleich gross sind
export const C={holz:[.30,.19,.10],hell:[.42,.29,.17],dunkel:[.13,.08,.05],leder:[.20,.12,.07],sehne:[.50,.40,.27],stein:[.085,.085,.09],knochen:[.62,.54,.40],feder:[.52,.48,.42],feder2:[.10,.09,.08],ocker:[.36,.10,.04],weiss:[1,1,1]};
export class Form{
 constructor(){this.p=[];this.n=[];this.c=[];this.u=[];this.i=[];this.z=0}
 pt(p,n,u,v,c,m){this.p.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);this.u.push(u,v);this.c.push(c[0],c[1],c[2],m);return this.z++}
 // Rohr entlang von Punkten; r: Zahl, Liste oder Funktion(t,winkel)
 rohr(P,r,c,m=0,{seg=10,sub=6,flach=1,uv=1,deckel=1,rau=0,w0=0}={}){const cr=P.length>2?new T.CatmullRomCurve3(P,false,'centripetal'):new T.LineCurve3(P[0],P[1]);const N=P.length>2?(P.length-1)*sub:Math.max(1,sub>6?sub:2);const L=cr.getLength();const rf=typeof r==='function'?r:Array.isArray(r)?t=>{const x=t*(r.length-1),i=Math.min(r.length-2,x|0);return r[i]+(r[i+1]-r[i])*(x-i)}:()=>r;
  let u=null;const s0=this.z;const pt=new V,d=new V,w=new V,n=new V,q=new V;for(let i=0;i<=N;i++){const t=i/N;cr.getPoint(t,pt);cr.getTangent(t,d);if(!u){u=Math.abs(d.y)<.9?v3(0,1,0).cross(d):v3(1,0,0).cross(d);u.normalize()}else u.addScaledVector(d,-u.dot(d)).normalize();w.crossVectors(d,u);for(let j=0;j<=seg;j++){const a=j/seg*Math.PI*2+w0;n.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(w,Math.sin(a)*flach);const k=rf(t,a)*(1+rau*Math.sin(a*3+t*17)*Math.sin(t*41+a));q.copy(pt).addScaledVector(n,k);n.copy(u).multiplyScalar(Math.cos(a)*flach).addScaledVector(w,Math.sin(a)).normalize();this.pt(q,n,j/seg*uv,t*L,c,m)}}
  for(let i=0;i<N;i++)for(let j=0;j<seg;j++){const a=s0+i*(seg+1)+j,b=a+seg+1;this.i.push(a,a+1,b,a+1,b+1,b)}
  if(deckel)for(const e of[0,1]){cr.getPoint(e,pt);cr.getTangent(e,d);if(!e)d.negate();const z=this.pt(pt,d,0,0,c,m),o=s0+(e?N*(seg+1):0),k=[];for(let j=0;j<=seg;j++){q.fromArray(this.p,(o+j)*3);k.push(this.pt(q,d,.2,.2,c,m))}for(let j=0;j<seg;j++)e?this.i.push(z,k[j],k[j+1]):this.i.push(z,k[j+1],k[j])}return this}
 // geschlagene Klinge: Blattform mit Muschelbruechen, flach schattiert. Basis o, Richtung d, Breitenachse b
 klinge(o,d,b,L,B,D,s=1,c=C.stein,form=null){const R=zufall(s*977+13),n=v3().crossVectors(d,b).normalize(),NL=13,NQ=7;form??=t=>Math.pow(Math.sin(Math.PI*Math.pow(t*.93+.07,.62)),.85)*(t<.12?.75+t*2:1);const G=[0,1].map(sd=>Array.from({length:NL+1},(_,i)=>Array.from({length:NQ+1},(_,j)=>{const t=i/NL,x=j/NQ*2-1;const w=form(t)*B*.5*(1+(Math.abs(x)>.99?(R()-.5)*.16:0));const h=(1-x*x)*D*.5*Math.pow(form(t),.6)*(.75+.5*R())+(Math.abs(x)>.99?0:.0);return v3().copy(o).addScaledVector(d,t*L+(i&&i<NL?(R()-.5)*L*.03:0)).addScaledVector(b,x*w+(Math.abs(x)<.99?(R()-.5)*w*.12:0)).addScaledVector(n,(sd?-1:1)*h)})));for(let i=0;i<=NL;i++)for(const j of[0,NQ])G[1][i][j].copy(G[0][i][j]);
  const f=(a,b,c_)=>{const m=v3().subVectors(b,a).cross(v3().subVectors(c_,a)).normalize();if(!isFinite(m.x)||m.lengthSq()<.5)return;const k=[a,b,c_].map(q=>this.pt(q,m,q.x*9,q.y*9,c.map(e=>e*(.8+.4*R())),3));this.i.push(...k)};for(const sd of[0,1])for(let i=0;i<NL;i++)for(let j=0;j<NQ;j++){const a=G[sd][i][j],b_=G[sd][i][j+1],c_=G[sd][i+1][j],e=G[sd][i+1][j+1];const l=R()<.5;const T_=l?[[a,b_,c_],[b_,e,c_]]:[[a,b_,e],[a,e,c_]];for(const[x,y,z]of T_)sd?f(x,z,y):f(x,y,z)}return this}
 // Wicklung: Sehne spiralfoermig
 wickel(a,b,r,n,dick=.0011,c=C.sehne,flach=1){/* flach wie bei rohr: liegt um ein flaches Holz eng an */const d=v3().subVectors(b,a),L=d.length();d.normalize();const u=Math.abs(d.y)<.9?v3(0,1,0).cross(d).normalize():v3(1,0,0).cross(d).normalize(),w=v3().crossVectors(d,u);const P=[];for(let i=0;i<=n*7;i++){const t=i/(n*7),g=i/7*Math.PI*2;const q=typeof r==='function'?r(t):r;P.push(v3().copy(a).addScaledVector(d,t*L).addScaledVector(u,Math.cos(g)*q).addScaledVector(w,Math.sin(g)*q*flach))}return this.rohr(P,dick,c,4,{seg:4,sub:1,deckel:0})}
 feder(o,d,n,L,B,c=C.feder){const s=this.z,N=8,b=v3().crossVectors(d,n).normalize();for(let i=0;i<=N;i++){const t=i/N,w=B*Math.pow(Math.sin(Math.PI*Math.min(1,.10+t*.92)),.55)*(1-.35*t);for(const k of[0,1]){const q=v3().copy(o).addScaledVector(d,t*L+k*w*.55).addScaledVector(n,k*w);this.pt(q,b,k,t*L,c,5)}}for(let i=0;i<N;i++){const a=s+i*2;this.i.push(a,a+1,a+2,a+1,a+3,a+2)}return this}
 // nach je so vielen Reihen eine Pause: fuer alles, was waehrend des Spiels gebaut wird
 *platteNach(f,nu,nv,c,m,reihen=8){const s=this.z,e=1e-3;for(let j=0;j<=nv;j++){if(j&&j%reihen===0)yield;for(let i=0;i<=nu;i++){const u=i/nu,v=j/nv,p=f(u,v),a=f(Math.min(1,u+e),v).sub(f(Math.max(0,u-e),v)),b=f(u,Math.min(1,v+e)).sub(f(u,Math.max(0,v-e)));const n=a.cross(b).normalize();this.pt(p,n,p.tu??u,p.tv??v,typeof c==='function'?c(u,v):c,m)}}for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=s+j*(nu+1)+i,b=a+nu+1;this.i.push(a,a+1,b,a+1,b+1,b)}return this}
 platte(f,nu,nv,c,m){for(const _ of this.platteNach(f,nu,nv,c,m,1e9));return this}
 *geoNach(){const g=new T.BufferGeometry;for(const[n,L,k]of[['position',this.p,3],['normal',this.n,3],['uv',this.u,2],['farbe',this.c,4]]){g.setAttribute(n,new T.Float32BufferAttribute(L,k));yield}g.setIndex(this.i);yield;g.computeBoundingSphere();return g}
 geo(){const G=this.geoNach();let r;while(!(r=G.next()).done);return r.value}}
export function werkstoff(W,{bogen=0,wind=0}={}){return material({name:'werk'+bogen,side:T.DoubleSide,uniforms:{...W.d,...(Q.alter&&!bogen?ALT:{}),uBieg:{value:.4},uBlut:{value:0}},defines:{BOGEN:bogen,FLATTER:wind,...(Q.alter&&!bogen?{ALT:1}:{})},v:`attribute vec4 farbe;varying vec3 vP,vN,vL;varying vec2 vU;varying vec4 vC;uniform float uBieg;
#ifdef USE_INSTANCING
#define MO (modelMatrix*instanceMatrix)
#else
#define MO modelMatrix
#endif
#ifdef TUCH
// Stoffnetz (tuch.js): tu Stelle im Netz, position Abstand davon entlang Netzrichtung, quer und Flaeche, roh Ruhelage
attribute vec2 tu;attribute vec3 roh;uniform sampler2D tTuch;uniform vec3 uTu;
void tuch(inout vec3 p,inout vec3 n){vec2 i=floor(tu);i.y=min(i.y,uTu.y-2.);if(uTu.z<.5)i.x=min(i.x,uTu.x-2.);vec2 t=tu-i,a=1.-t,t2=t*t,t3=t2*t;
 vec4 wx=vec4(a.x*a.x*a.x,3.*t3.x-6.*t2.x+4.,-3.*t3.x+3.*t2.x+3.*t.x+1.,t3.x)/6.,wy=vec4(a.y*a.y*a.y,3.*t3.y-6.*t2.y+4.,-3.*t3.y+3.*t2.y+3.*t.y+1.,t3.y)/6.;
 vec4 dx=vec4(-a.x*a.x,3.*t2.x-4.*t.x,-3.*t2.x+2.*t.x+1.,t2.x)*.5,dy=vec4(-a.y*a.y,3.*t2.y-4.*t.y,-3.*t2.y+2.*t.y+1.,t2.y)*.5;vec3 S=vec3(0.),A=S,B=S;
 for(int k=0;k<4;k++)for(int j=0;j<4;j++){vec2 q=i+vec2(float(j)-1.,float(k)-1.);q.y=clamp(q.y,0.,uTu.y-1.);q.x=uTu.z>.5?mod(q.x+uTu.x,uTu.x):clamp(q.x,0.,uTu.x-1.);vec3 c=texelFetch(tTuch,ivec2(q+.5),0).xyz;S+=c*wx[j]*wy[k];A+=c*dx[j]*wy[k];B+=c*wx[j]*dy[k];}
 vec3 N=normalize(cross(A,B));A=normalize(A);B=cross(N,A);p=S+A*p.x+B*p.y+N*p.z;n=normalize(A*n.x+B*n.y+N*n.z);}
#endif
void main(){vec3 p=position.xyz,n=normal;vL=p;vU=uv;vC=farbe;
#ifdef TUCH
 vL=roh;if(tu.x>-.5)tuch(p,n);
#endif
#if defined(USE_INSTANCING)&&!defined(EINZELN)
 {float z=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);vU.y+=z*3.;vC.rgb*=.80+.40*fract(z*7.31);}
#endif
#ifdef USE_INSTANCING_COLOR
 vC.rgb*=instanceColor.rgb;
#endif
#if BOGEN
 float k=uBieg,L=p.y;float a=k*L*(.55+.75*abs(L));float s=sign(L),m=abs(L);float dy=0.,dz=0.;for(int i=0;i<6;i++){float t=m*(float(i)+.5)/6.;float w=k*t*(.55+.75*t);dy+=cos(w)*m/6.;dz+=sin(w)*m/6.;}
 float c=cos(a),q=sin(a);p=vec3(p.x,s*dy-p.z*q,dz+p.z*c);n=vec3(n.x,n.y*c-n.z*q,n.y*q+n.z*c);
#endif
 // Quaste am Speer: dreht sich um ihr Band, bis sie nach unten haengt, liegt dabei aussen am Schaft und weht ein wenig
 if(abs(fract(farbe.a)-.2)<.05){vec3 h=normalize((vec3(0.,-1.,0.)+vec3(uWind.x,0.,uWind.y)*uWind.z*(.10+.05*sin(uZeit*3.1+p.x*90.)))*mat3(MO));vec2 s=h.xy+vec2(0.,-.3)*(1.-smoothstep(.15,.5,length(h.xy)));s/=max(length(s),.05);h=normalize(h+vec3(s*.14,0.));
  float c=-h.y;vec3 a=vec3(-h.z,0.,h.x),v=p-vec3(0.,-.012,-.933);v.xz*=mix(.2,1.,smoothstep(0.,.05,-v.y));p=vec3(s*.0128,-.933)+v*c+cross(a,v)+a*dot(a,v)/max(1.+c,.05);n=n*c+cross(a,n)+a*dot(a,n)/max(1.+c,.05);
   // die Schnuere sind keine 2 mm dick und verschwinden ab ein paar Metern, dann schweben die Federn: mit dem Abstand etwas dicker
   if(farbe.a<4.5)p+=n*clamp(distance((MO*vec4(p,1.)).xyz,cameraPosition)*.0005-.0009,0.,.0035);}
 vec4 w=MO*vec4(p,1.);
#if FLATTER
 w.xyz+=vec3(uWind.x,.0,uWind.y)*uWind.z*.05*farbe.a*0.+normalize(mat3(MO)*n)*sin(uZeit*2.1+p.y*3.+p.x*4.)*.012*uWind.z;
#endif
 vP=w.xyz;vN=normalize(mat3(MO)*n);gl_Position=projectionMatrix*viewMatrix*w;}`,
 f:`precision highp sampler2DArray;uniform sampler2DArray tDF,tDN;uniform float uBlut;
#ifdef ALT
${ALTER}
#endif
varying vec3 vP,vN,vL;varying vec2 vU;varying vec4 vC;
// ---- Zelthaut (Stoff 8): uv.x = Kennzahl des Zelts + Stelle rundum 0..1, uv.y = Hoehe 0..1. Alles in Metern gerechnet, damit sich das Leder am Kegel nicht streckt
const vec2 ZM=vec2(14.4,4.1);
float rand1(float a,float b){return hash1(vec2(a*1.37+.7,b*2.11+3.));}
// Fuge j von n in Ring k: Stelle rundum (in Stuecken), etwas schraeg und ungleich; 0 und n sind die Tuerkanten
float fuge(float j,float n,float k,float s,float y){return j<=.5||j>=n-.5?j:j+(rand1(j+k*7.,s)-.5)*.55+(rand1(j+k*7.,s+9.)-.5)*.6*(y-(.18+.33*k));}
void zelthaut(vec2 z,vec3 P,inout vec3 c,inout vec3 n,out float r,out float ao){
 float s=floor(z.x),u=z.x-s,y=z.y,eng=1.-.9*y;vec2 M=vec2(u*ZM.x*eng,y*ZM.y);vec4 wo=textureLod(uRausch,vec2(u*1.3+s*.137,s*.37),0.);
 float b1=.35+(wo.r-.5)*.20+(wo.g-.5)*.04,b2=.69+(wo.g-.5)*.12,k=y<b1?0.:y<b2?1.:2.,N=k<.5?6.:k<1.5?5.:4.;
 float x=u*N,j=floor(x),L=fuge(j,N,k,s,y),R=fuge(j+1.,N,k,s,y);if(x<L){R=L;j-=1.;L=fuge(j,N,k,s,y);}else if(x>R){L=R;j+=1.;R=fuge(j+1.,N,k,s,y);}
 float e=ZM.x*eng/N,dl=(x-L)*e,dr=(R-x)*e,oben=(k<.5?b1:b2)-y,unten=y-(k<.5?-1.:k<1.5?b1:b2);if(k>1.5)oben=9.;oben*=ZM.y;unten*=ZM.y;
 float dv=min(dl,dr),dh=min(oben,unten),d=min(dv,dh),lang=dv<dh?M.y:M.x,id=j+k*17.+s*61.;
 // unter dem Rand des Nachbarn: das obere Stueck liegt auf dem unteren, das linke auf dem rechten
 float unter=min(dl,oben),drauf=min(dr,unten);
 vec2 l=vec2((x-(L+R)*.5)*e,M.y-(k<.5?.16:k<1.5?.52:.84)*ZM.y);float w=rand1(id,1.)*6.283;mat2 D=mat2(cos(w),sin(w),-sin(w),cos(w));vec2 h=D*l+hash2(vec2(id,s+2.))*7.;
 vec2 X=dFdx(vec2(u*ZM.x,y*ZM.y)),Y=dFdy(vec2(u*ZM.x,y*ZM.y));X.x*=eng;Y.x*=eng;float px=max(length(X),length(Y));X=D*X;Y=D*Y;
 // Flicken: auf etwa jedem zweiten Stueck, mit eigenem Leder und eigener Naht
 float fl=9.,fa=0.;if(rand1(id,4.)>.45){vec2 g=vec2(.13+.12*rand1(id,5.),.10+.09*rand1(id,6.)),o=(vec2(rand1(id,7.),rand1(id,8.))-.5)*vec2(max(0.,e*.55),.62);vec2 q=mat2(cos(w*.13),sin(w*.13),-sin(w*.13),cos(w*.13))*(l-o);vec2 a=abs(q)-g+.05;fl=length(max(a,0.))+min(max(a.x,a.y),0.)-.05+(textureLod(uRausch,q*.9+id*.1,1.).b-.5)*.05;fa=atan(q.y,q.x)*(g.x+g.y)*.5;}
 bool flick=fl<0.;if(flick){id+=333.;h=h.yx*1.1+.4;X=X.yx;Y=Y.yx;}
 vec3 t=textureGrad(tDF,vec3(h*.62,20.),X*.62,Y*.62).rgb;float tl=dot(t,vec3(.45,.35,.2))*24.;vec4 r1=textureGrad(uRausch,h*.21,X*.21,Y*.21),r2=textureGrad(uRausch,h*1.3,X*1.3,Y*1.3);vec4 na=textureGrad(tDN,vec3(h*.62,20.),X*.62,Y*.62);
 // Ton des Stuecks: Hirsch hell, Ren graubraun, Bison dunkel, geraeuchert rotbraun
 float to=rand1(id,2.),hell=smoothstep(1.5,1.8,(c.r+c.g+c.b)/3.);vec3 T_=to<.36?vec3(1.42,1.22,.98):to<.62?vec3(1.02,.92,.80):to<.86?vec3(1.00,.75,.55):vec3(.62,.51,.42);T_=mix(T_,vec3(1.36,1.24,1.08)*(.8+.4*to),hell);if(flick)T_=mix(T_,vec3(1.42,1.20,.94),.5);
 c*=vec3(.098,.0735,.052)*T_*(.86+.28*rand1(id,3.))*(.45+.55*tl)*(.62+.50*r1.r+.26*r2.g);
 c=mix(c,c*vec3(1.22,1.16,1.10),smoothstep(.52,.72,r1.g)*.6);c=mix(c,c*vec3(.60,.55,.52),smoothstep(.60,.76,r1.b)*.55);
 // Naht: Stiche quer zum Rand, dazwischen zieht sich das Leder zusammen; weit weg der Mittelwert
 float nd=min(d,abs(fl)),nl=abs(fl)<d?fa:lang,na_=smoothstep(.022,.005,px),ph=nl/.066+.7*sin(nl*9.+id)+.25*sin(nl*23.+id*2.),sf=abs(fract(ph)-.5);float weit=min(1.,ZM.y*(1.-y));
 float st=smoothstep(.34+px*7.,.40,sf)*smoothstep(.034,.026,nd)*na_;
 float ho=-.007*exp(-nd*nd/.0016)*(1.-.75*cos(ph*6.283));ho+=.004*smoothstep(.030,.016,drauf)-.004*smoothstep(.012,.0,unter);if(fl<.03)ho+=.004*smoothstep(.004,-.004,fl);
 // Falten: lange zwischen den Stangen, kurze an der Tuer und am Boden
 vec4 f1=texture(uRausch,vec2(z.x*2.9,y*.42+s*.3)),f2=texture(uRausch,vec2(z.x*9.,y*1.6+s*.7));float fz=smoothstep(.10,.0,min(u,1.-u)),falt=(f1.r-.5)*.17+(f1.g-.5)*.075+(f1.b-.5)*.012+(f2.r-.5)*(.030+.03*fz+.03*smoothstep(.2,0.,y));ho+=falt*.62;ho+=st*.004;
 vec3 a=dFdx(P),b=dFdy(P),gx=cross(b,n),gy=cross(n,a);float dt=dot(a,gx);vec2 g=vec2(dFdx(ho),dFdy(ho));vec3 gr=sign(dt)*(g.x*gx+g.y*gy)/max(abs(dt),1e-9);float gn=length(gr);gr*=min(1.,1.1/max(gn,1e-4));n=normalize(n-gr*smoothstep(.10,.02,px)+(vec3(na.rg-.49,0.).xzy)*.5*na_);
 float fug=exp(-max(unter,0.)/.016)*.62+exp(-nd/.010)*.35+(fl>0.?exp(-fl/.014)*.5:0.);c*=1.-min(.85,fug*mix(.45,1.,na_));ao=(1.-.35*smoothstep(.0,-.035,falt))*(1.-.4*min(1.,fug));
 c=mix(c,vec3(.25,.19,.125),st*.85);
 // Rauch faerbt die Spitze, Regen zieht den Russ in Streifen herunter; unten Erde und Spritzer
 float ru=smoothstep(.56,.92,y+(f2.r-.5)*.16+(f1.r-.5)*.22+(texture(uRausch,vec2(z.x*8.,y*.35)).g-.5)*.16);c=mix(c,vec3(.016,.0135,.012),ru*.90);
 float sm=smoothstep(.20,-.01,y+(f2.b-.5)*.12+(r2.r-.5)*.09);c=mix(c,vec3(.062,.046,.030)*(.7+.6*r2.b),sm*.78);
 c*=1.-.22*smoothstep(.55,.75,texture(uRausch,vec2(z.x*11.,y*.5+.4)).b)*smoothstep(.05,.3,y);
 r=mix(.74,.92,max(ru,sm));
 // Schnee: verweht an der Wetterseite und am Fuss, oben haelt ihn die Waerme des Feuers fern
 if(uSchnee>.25&&(gl_FrontFacing?vN.y:-vN.y)>.05){/* aussen schaut die Haut nach oben, innen nach unten */float w=dot(n.xz,vec2(-.6,.8)),q=f1.r*.34+r1.g*.30+f2.g*.20+.24*w+.24*smoothstep(.30,.0,y)-.40*smoothstep(.35,.78,y)-falt*1.2,s=smoothstep(.25,.85,uSchnee-uTau*.9)*smoothstep(.43,.60,q);c=mix(c,vec3(.72,.77,.85),s*.92);r=mix(r,.66,s);}}
// Umfang eines Rohrs in m, aus dem Verlauf von uv.x um das Rohr
float umfang(vec3 P,vec3 n,float u){vec3 a=dFdx(P),b=dFdy(P),x=cross(b,n),y=cross(n,a);float d=dot(a,x);return clamp(abs(d)/max(length(x*dFdx(u)+y*dFdy(u)),1e-9),.002,.9);}
// Kohlestuecke: x Abstand zum naechsten Riss, y Kennzahl des Stuecks, zw Richtung zu seiner Mitte
vec4 kohle(vec2 q){vec2 g=floor(q),f=q-g,m=vec2(0.);float a=9.,b=9.,h=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 i=vec2(x,y),o=hash2(g+i),r=i+.1+.8*o-f;float d=dot(r,r);if(d<a){b=a;a=d;m=r;h=o.x;}else if(d<b)b=d;}return vec4(sqrt(b)-sqrt(a),h,m);}
void main(){float m=vC.a;if(uPass>.5){gl_FragColor=vec4(1.);return;}vec3 V=normalize(cameraPosition-vP),n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 c=vC.rgb;float r=.6,ao=1.,al=1.;vec3 f0=vec3(.035);vec3 gl=vec3(0.),durch=vec3(0.);float sh=schatten(vP,n);
if(m>9.5){float l=floor(m-10.+.5);vec4 t=texture(tDF,vec3(vU,l));if(abs(l-20.)<.5)t.rgb=vec3(dot(t.rgb,vec3(.45,.35,.2)))*vec3(1.42,1.05,.74)*1.7;vec4 q=texture(tDN,vec3(vU,l));c*=t.rgb;n=stoerNormal(n,vP,vU,nrm(q.rg));r=max(q.b,.45);ao=.7+.3*t.a;
#ifdef ALT
 if(uAltN>0&&(abs(l-21.)<.5||abs(l-19.)<.5))verwittert(c,r,vL,n,alterAn(vP.xz),1.);
#endif
}
else if(m>7.5)zelthaut(vU,vP,c,n,r,ao);
else if(m<.5){vec4 a=texture(uRausch,vec2(vU.x*1.0,vU.y*.45)),b=texture(uRausch,vec2(vU.x*3.,vU.y*1.7+.3));float k=a.g*.6+b.b*.4;c*=.50+1.0*k;c=mix(c,c*vec3(.45,.38,.32),smoothstep(.62,.80,a.r)*.8);n=normalize(n+(vec3(b.b,b.a,a.a)-.5)*.35);r=.42+.25*k;
 // Maserung laengs, dazu Aeste, um die sie herumlaeuft; nur wo ein Bildpunkt fein genug ist
 float U=umfang(vP,n,vU.x);vec2 q=vec2(vU.x*U,vU.y),z=q/vec2(.05,.17);vec2 i=floor(z),h=hash2(i+7.),o=(z-i-.25-.5*h)*vec2(.05,.17);float px=length(fwidth(q)),as=h.x>.62?length(o*vec2(1.,.55)):9.;float fas=texture(uRausch,vec2(q.x*7.+.0016/(as+.012)*sign(o.x),q.y*.55+3.*i.x*0.)).b,nah=smoothstep(.004,.0008,px);
 c*=1.+(smoothstep(.30,.70,fas)-.5)*.62*nah;if(as<1.){float ri=.5+.5*sin(as*1500.);c=mix(c,c*vec3(.40,.33,.28)*(1.+.5*ri),smoothstep(.0085,.0045,as)*nah);}
#ifdef ALT
 if(uAltN>0)verwittert(c,r,vL,n,alterAn(vP.xz),smoothstep(.15,.30,U));
#endif
}
else if(m<1.5){vec4 a=texture(uRausch,vU*1.3+vL.xy*2.),b=texture(uRausch,vL.xy*7.+vL.zx*5.);c*=.55+.9*a.g;c*=.85+.3*b.b;n=normalize(n+(b.rgb-.5)*.45);r=.68;}
else if(m<2.5){vec4 a=texture(uRausch,vL.xy*3.+vL.zz*2.);c*=.75+.5*a.g;c=mix(c,c*vec3(.5,.36,.2),smoothstep(.5,.8,a.r)*.7);r=.42;f0=vec3(.045);}
else if(m<3.5){vec4 a=texture(uRausch,vL.xy*11.+vL.zy*7.),b=texture(uRausch,vL.yz*37.);c*=.6+.8*a.r;c=mix(c,vec3(.24,.21,.17),smoothstep(.66,.8,a.g)*.55);n=normalize(n+(vec3(a.b,b.r,b.g)-.5)*.16);r=.24+.14*b.b;f0=vec3(.045);float e=pow(1.-sat(abs(dot(n,V))),2.);durch=vec3(.10,.065,.035)*e*uSonneF*sat(dot(-V,uSonne)*.5+.5)*sh*.5;}
else if(m<4.5){// gedrehte Schnur: zwei Straenge, Schlaglaenge nach der Dicke; darueber feine Fasern. Zu weit weg der Mittelwert
 float U=umfang(vP,n,vU.x),ph=(vU.y/(U*1.15)+vU.x)*2.,f=smoothstep(.75,.25,fwidth(vU.y)/(U*.6)+fwidth(vU.y/(U*1.15))*0.),w=mix(.62,pow(abs(sin(ph*3.14159)),.6),f),fa=texture(uRausch,vec2(ph*.8+vU.x*2.,vU.y*3.)).b;c*=(.36+.80*w)*mix(1.,.70+.6*fa,f);n=normalize(n+vec3(w-.5)*.35*f);ao=mix(1.,.55+.45*w,f);r=.72;}
else if(m<5.5){float w=.5+.5*sin((vU.y*1.0-vU.x*.016)*2100.);float j=texture(uRausch,vec2(vU.y*9.,vU.x*.3)).b;if(vU.x>.86+.14*j||(j>.80&&vU.x>.35))discard;c*=.7+.35*w;c=mix(c,vec3(.07,.06,.05),smoothstep(.55,.62,sin(vU.y*170.+j*2.)*.5+.5)*.75);durch=c*uSonneF*sat(dot(-V,uSonne))*sh*.12;r=.7;}
// Kohle: schwarz und rissig, die Glut sitzt in den Rissen und an der Unterseite. Weit weg, wo Risse kleiner als ein Bildpunkt sind, ihr Mittelwert
else{bool bett=vC.g>.75,scheit=vC.g>.4&&!bett;vec2 q=bett?vL.xz*vec2(21.,19.):vec2(vU.x*vC.b*34.,vU.y*19.);vec4 a=texture(uRausch,bett?vL.xz*1.7:vL.xz*1.3+vL.y*1.9),b=texture(uRausch,bett?vL.xz*9.:vec2(vU.x*vC.b*13.,vU.y*3.));
 float s=length(vec2(length(dFdx(q)),length(dFdy(q)))),w=smoothstep(.35,1.1,s);q+=(vec2(a.b,b.g)-.5)*.9;vec4 z=vec4(.3,.5,0.,0.);if(w<1.)z=mix(kohle(q),z,w);
 float weit=bett?mix(.07,.34,smoothstep(.30,.72,a.g*.6+b.g*.4)):.26,riss=mix(smoothstep(weit+s*.4,.0,z.x),.30,w),saum=mix(smoothstep(.75,.0,z.x),.35,w),unten=smoothstep(.45,-.65,vN.y);
 if(!bett&&abs(vU.x-vU.y)<1e-5)riss=0.;// Stirnseite: ihre uv laufen zur Mitte zusammen, Risse wuerden dort zu Ringen
 float h=bett?smoothstep(.10,.75,vC.r*(.55+.9*a.r)):scheit?smoothstep(.02,.20,vU.y)*smoothstep(.62,.24,vU.y+(a.r-.5)*.25)*(.10+.90*unten)*step(1e-5,abs(vU.x-vU.y)):vC.r*(.45+.4*a.r+.4*unten);
 float t=h*(riss*(.55+.75*b.r)+(bett?.30*saum*b.r+.34*smoothstep(.36,.0,z.y+(b.g-.5)*.5):.20*unten))*(.86+.14*sin(uZeit*(1.1+z.y)+z.y*37.+a.g*9.))*min(1.,vC.r*1.6);
 float asche=smoothstep(.55,.95,z.y+(b.g-.5)*.7)*(bett?.8:.45)*sat(vC.r*1.5)*sat(n.y+.2)*(1.-riss);c=mix(vec3(.013,.012,.011)*(.7+1.1*b.g),vec3(.20,.185,.17)*(.5+b.r),asche*.75);
 gl=mix(vec3(2.4,.20,.012),vec3(8.5,2.3,.26),smoothstep(.15,.95,t))*t;ao=mix(1.,.45,riss*(1.-w));r=.92;if(bett){n=normalize(n-vec3(z.z,0.,z.w)*.9*(1.-w));}else n=normalize(n+(b.rgb-.5)*.5);}
if(uBlut>0.){float b=smoothstep(.45,.6,texture(uRausch,vL.xy*8.+vL.zz*3.).g+uBlut*.4-vL.y*0.);c=mix(c,vec3(.12,.006,.004),b*step(m,3.6)*step(2.5,m));r=mix(r,.25,b*.6);}
vec3 o=beleuchte(c,r,f0,n,V,vP,ao,sh)+durch+gl;gl_FragColor=vec4(nebel(o,vP),al);}`})}
export function teil(form,mat,...l){const m=new T.Mesh(form.geo?form.geo():form,mat);lagen(m,...(l.length?l:[0,1,3]));m.frustumCulled=false;return m}
// ---------- Waffenmodelle (Schaft entlang -z, Spitze vorn) ----------
export function pfeilForm(){const f=new Form,L=.80;f.rohr([v3(0,0,.0),v3(.0008,.0012,-.4),v3(0,0,-L)],[.0042,.0046,.0043],C.hell,0,{seg:8,sub:5});f.klinge(v3(0,0,-L+.012),v3(0,0,-1),v3(1,0,0),.052,.021,.006,5);f.wickel(v3(0,0,-L+.034),v3(0,0,-L-.004),t=>.0052-t*.0006,9,.0008);
 for(let i=0;i<3;i++){const a=i*2.0944+Math.PI/2;f.feder(v3(Math.cos(a)*.004,Math.sin(a)*.004,-.155),v3(0,0,1),v3(Math.cos(a),Math.sin(a),0),.115,.013,i?C.feder:C.feder2)}f.wickel(v3(0,0,-.162),v3(0,0,-.148),.0048,5,.0007);f.wickel(v3(0,0,-.036),v3(0,0,-.022),.0048,5,.0007);return f}
// abgebrochene Schaefte: Spitze mit kurzem, zersplittertem Rest (r: Laenge ausserhalb der Spitze)
export function stumpfForm(typ){const f=new Form,sp=typ==='speer',L=sp?1.075:.80,l=sp?.62:.40,r=sp?.0145:.0045,c=sp?C.holz:C.hell;f.rohr([v3(0,0,-L+l),v3(0,0,-L+l*.5),v3(0,0,-L)],[r,r,r*.85],c,0,{seg:9,sub:4,deckel:0});for(let i=0;i<7;i++){const a=i*.9,k=r*(.35+.6*((i*37)%10)/10);f.rohr([v3(Math.cos(a)*k,Math.sin(a)*k,-L+l-.004),v3(Math.cos(a)*k*1.5,Math.sin(a)*k*1.5,-L+l+r*(1.5+((i*53)%10)*.45))],[r*.34,r*.05],C.hell,0,{seg:4})}if(sp)f.klinge(v3(0,0,-L+.05),v3(0,0,-1),v3(1,0,0),.165,.052,.013,9);else f.klinge(v3(0,0,-L+.012),v3(0,0,-1),v3(1,0,0),.052,.021,.006,5);return f}
// Stoff + HAENGT: Diese Ecken der Quaste haengen im Bild nach unten, gleich wie der Speer steht (Eckenprogramm in werkstoff)
const HAENGT=.2;
export function speerForm(){const f=new Form,L=2.15;f.rohr([v3(0,0,L*.5),v3(.004,.006,L*.18),v3(-.003,-.004,-L*.18),v3(0,0,-L*.5)],[.0105,.0148,.0152,.0118],C.holz,0,{seg:12,sub:8,rau:.03});f.klinge(v3(0,0,-L*.5+.05),v3(0,0,-1),v3(1,0,0),.165,.052,.013,9);f.wickel(v3(0,0,-L*.5+.105),v3(0,0,-L*.5-.012),t=>.0136-t*.0008+.002*Math.sin(t*3),19,.0013);f.wickel(v3(0,0,.10),v3(0,0,-.10),.0158,26,.0022,C.leder);
 const R=zufall(4);for(let i=0;i<3;i++){const a=-.9+i*.55;const o=v3(.012*(i-1),-.012,-L*.5+.13+i*.012);f.rohr([o,v3(o.x*1.6,-.05,o.z+.006),v3(o.x*2.2,-.085,o.z+.018)],.0009,C.sehne,4+HAENGT,{seg:4,sub:3});f.feder(v3(o.x*2.2,-.085,o.z+.018),v3(.12*(i-1),-1,.18).normalize(),v3(Math.cos(a),0,Math.sin(a)),.10+.03*R(),.014,i===1?C.ocker:C.feder);for(let k=f.z-18;k<f.z;k++)f.c[k*4+3]+=HAENGT}return f}
// Hiebwaffen: Griff im Ursprung, Schaft nach -z, die Schneide zeigt nach -y
export function keulenForm(){
 const f=new Form;
 f.rohr([v3(0,0,.13),v3(.003,.002,-.05),v3(-.004,.004,-.26),v3(.003,-.004,-.42),v3(0,-.012,-.53),v3(.002,-.010,-.60)],[.0165,.0150,.0175,.0260,.0430,.0300],C.holz,0,{seg:14,sub:7,rau:.07});
 for(const[x,y,z,r]of[[.034,.012,-.50,.017],[-.030,-.030,-.54,.019],[.006,.036,-.55,.015],[-.022,.022,-.47,.013]])
  f.rohr([v3(x*.5,y*.5-.008,z+.006),v3(x*1.15,y*1.15-.010,z-.004)],[r,r*.55],C.holz,0,{seg:9,sub:3,rau:.10});
 f.wickel(v3(0,0,.085),v3(0,0,-.075),.0172,30,.0021,C.leder);
 f.wickel(v3(0,.004,-.335),v3(0,.002,-.365),.0225,9,.0014,C.sehne);
 return f}
export function beilForm(){
 const f=new Form,H=-.44;
 f.rohr([v3(0,0,.14),v3(.002,.004,-.06),v3(-.002,-.003,-.24),v3(0,.002,H),v3(0,.004,-.525)],[.0160,.0145,.0155,.0205,.0175],C.holz,0,{seg:12,sub:7,flach:.86,rau:.04});
 f.klinge(v3(0,.055,H),v3(0,-1,0),v3(0,0,1),.185,.074,.030,21,C.stein,t=>t<.25?.58+t*.8:t>.93?.80:.78+.32*(t-.25));
 for(const s of[-1,1]){
  f.wickel(v3(s*.004,.020,H-.034),v3(-s*.004,-.020,H+.034),.0245,8,.0019,C.sehne);
  f.wickel(v3(0,0,H+s*.046),v3(0,0,H+s*.026),.0225,8,.0018,C.sehne)}
 f.wickel(v3(0,0,.09),v3(0,0,-.07),.0166,28,.0021,C.leder);
 return f}
// Schild aus gewundenem Flechtwerk, Mitte im Ursprung, Vorderseite nach -z, leicht gewoelbt
// w: 0 heil, 1 angeschlagen (Rand aufgerissen), 2 kurz vor dem Ende (zwei tiefe Kerben, Spalt bis fast zur Mitte). Kerbe: Winkel, halbe Breite am Rand, Tiefe
const KERBEN=[[],[[.95,.20,.085],[3.7,.13,.05]],[[.95,.42,.17],[3.7,.30,.12],[2.35,.10,.22],[5.3,.16,.07]]];
export function schildForm(w=0){
 const f=new Form,R=.31,woelb=r=>-.055*(1-(r/R)**2),PI2=Math.PI*2,K=KERBEN[w]||KERBEN[0];
 // fehlt hier das Geflecht? a Winkel, r Abstand von der Mitte; jede Lage reisst etwas anders
 const weg=(a,r,i=0)=>K.some(([k,b,t],n)=>{const u=(r-(R-t))/t;if(u<=0)return false;const d=Math.abs(Math.atan2(Math.sin(a-k),Math.cos(a-k)));return d<b*(.35+.65*u)*(1+.28*Math.sin(i*2.7+n*1.9))});
 const ring=(r,d,c,m=0,o={})=>{const ort=a=>v3(Math.cos(a)*r,Math.sin(a)*r,woelb(r)+(o.z||0)),zieh=(a,b,ganz)=>{const n=ganz?18:Math.max(2,Math.round((b-a)/PI2*18)),P=[];for(let i=0;i<=n;i++)P.push(ort(a+(b-a)*i/n));/* lose Enden stehen etwas ab */if(!ganz){P[0].z+=.012+.010*Math.sin(r*90);P[n].z-=.014+.010*Math.cos(r*70)}f.rohr(P,ganz?d:t=>d*(Math.min(t,1-t)*n<.35?.72:1),c,m,{seg:7,sub:2,deckel:ganz?0:1,rau:.05})};
  const N=144,L=Array.from({length:N},(_,i)=>!weg(i/N*PI2,r,o.i||0));if(L.every(Boolean)){zieh(0,PI2,true);return}
  const s=L.findIndex((x,i)=>x&&!L[(i+N-1)%N]);for(let i=0;i<N;){if(!L[(s+i)%N]){i++;continue}let j=i;while(j<N&&L[(s+j)%N])j++;if(j-i>3)zieh((s+i)/N*PI2,(s+j-1)/N*PI2,false);i=j}};
 for(let i=0;i<11;i++)ring(.018+i*.0265,.0148,i===4||i===8?C.ocker:i%2?C.hell:C.holz,0,{i});
 ring(R,.019,C.leder,1,{i:11});
 for(let i=0;i<9;i++){const x=-.24+i*.06,h=Math.sqrt(Math.max(0,.30*.30-x*x));/* die Staebe ragen ein Stueck in die Kerbe */let o=h,u=-h;if(w){const ab=(y0,s)=>{let y=y0;while(s*y>0&&weg(Math.atan2(y,x),Math.hypot(x,y)))y-=s*.01;return y===y0?y0:y+s*.022};o=ab(h,1);u=ab(-h,-1)}f.rohr([v3(x,u,.012),v3(x,(o+u)/2,woelb(Math.abs(x))+.022),v3(x,o,.012)],.0062,C.dunkel,0,{seg:6,sub:5})}
 for(let k=0;k<22;k++){const a=k/22*Math.PI*2;if(w&&(weg(a-.05,R,11)||weg(a+.05,R,11)))continue;f.wickel(v3(Math.cos(a-.03)*R,Math.sin(a-.03)*R,0),v3(Math.cos(a+.03)*R,Math.sin(a+.03)*R,0),.0215,2,.0016,C.sehne)}
 f.platte((u,v)=>{const a=u*Math.PI*2,r=.075*v*(1+.06*Math.sin(a*5));return v3(Math.cos(a)*r,Math.sin(a)*r,-.071-.022*(1-v*v))},24,5,C.leder,1);
 f.rohr([v3(0,-.10,.012),v3(0,-.075,.055),v3(0,0,.066),v3(0,.075,.055),v3(0,.10,.012)],.0105,C.leder,1,{seg:8,sub:5});
 return f}
// Bola: drei Steine in Hautbeuteln an Seilen. 0 im Flug ausgebreitet, 1 haengend in der Hand, 2 um die Beine gewickelt
export function bolaForm(art=0){
 const f=new Form,stein=(o,d)=>{const r=.034;f.rohr([-1,-.7,-.2,.35,.8,1].map(t=>v3(o.x+d.x*r*t,o.y+d.y*r*t,o.z+d.z*r*t)),[.004,.024,.034,.032,.021,.004],C.leder,1,{seg:11,sub:3,rau:.05});f.wickel(v3(o.x-d.x*r*1.25,o.y-d.y*r*1.25,o.z-d.z*r*1.25),v3(o.x-d.x*r*.75,o.y-d.y*r*.75,o.z-d.z*r*.75),.013,5,.0016,C.sehne)};
 for(let i=0;i<3;i++){
  const a=i*2.0944+.4,x=Math.cos(a),z=Math.sin(a),l=.50+.05*i;
  if(art===1){const o=v3(x*.05,-l,z*.05);f.rohr([v3(0,.02,0),v3(x*.012,-l*.5,z*.012),v3(o.x,o.y+.03,o.z)],.0042,C.sehne,4,{seg:5,sub:6});stein(o,v3(0,-1,0))}
  else if(art===2){f.wickel(v3(0,-.05+i*.035,0),v3(0,.01+i*.035,0),.105+.012*i,2.4,.0050,C.sehne);const o=v3(x*.15,-.03+.03*i,z*.15);stein(o,v3(-z,0,x))}
  else{const o=v3(x*l,.0,z*l);f.rohr([v3(0,0,0),v3(x*l*.5-z*.03,.008,z*l*.5+x*.03),v3(x*(l-.03),0,z*(l-.03))],.0042,C.sehne,4,{seg:5,sub:6});stein(o,v3(x,0,z))}}
 if(art!==2)f.wickel(v3(0,.022,0),v3(0,-.022,0),.0065,11,.0023,C.leder);
 return f}
export function schleuderForm(){const f=new Form;f.rohr([v3(0,.0,.0),v3(0,-.006,.22),v3(0,.0,.46),v3(0,.010,.56)],[.011,.013,.010,.007],C.hell,0,{seg:10,sub:6,flach:.75});f.rohr([v3(0,.008,.555),v3(0,.030,.548)],[.006,.002],C.knochen,2,{seg:7});f.wickel(v3(0,0,.03),v3(0,-.003,.13),.0145,14,.002,C.leder);return f}
export function bogenForm(){const f=new Form,H=.80,dicke=y=>y<.10?.0158:.0152+.0055*Math.exp(-Math.pow((y-.32)/.22,2))-.0105*Math.pow(y,2.2);f.rohr([v3(0,-H,0),v3(0,-H*.6,0),v3(0,-H*.2,0),v3(0,0,0),v3(0,H*.2,0),v3(0,H*.6,0),v3(0,H,0)],t=>dicke(Math.abs(t*2-1)),C.holz,0,{seg:12,sub:6,flach:.72,w0:0});f.wickel(v3(0,-.062,0),v3(0,.062,0),.0166,28,.0021,C.leder);for(const s of[-1,1]){f.wickel(v3(0,s*(H-.055),0),v3(0,s*(H-.012),0),t=>dicke((H-.055+.043*t)/H)+.0004,16,.0012,C.sehne,.76);f.wickel(v3(0,s*.33,0),v3(0,s*.37,0),t=>dicke((.33+.04*t)/H)+.0004,15,.0014,C.ocker.map(x=>x*.5),.74)}return f}
export function fackelForm(){const f=new Form;f.rohr([v3(0,-.26,0),v3(.004,.0,.003),v3(-.003,.30,-.002)],[.0135,.0155,.0145],C.dunkel,0,{seg:10,sub:7,rau:.06});f.rohr([v3(0,.27,0),v3(0,.33,0),v3(.002,.40,0),v3(0,.455,0)],[.020,.036,.037,.020],[.9,.25,.23],6,{seg:12,sub:4,rau:.12});f.wickel(v3(0,.275,0),v3(0,.43,0),t=>.024+.015*Math.sin(t*3),12,.0028,C.dunkel);return f}
