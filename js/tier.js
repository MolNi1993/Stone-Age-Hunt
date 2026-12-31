// Tiere: Laden, Fell-Darstellung, prozedurale Animation
import {T,takt,knochen,hautzug,U,Q,material,klon,entpacke,hole,bild,einmal,schaerf} from './kern.js';import {lagen} from './welt.js';import {WERTE,LEIB,HALS} from './arten.js';import {flossengang} from './flosser.js';import {echsengang} from './echse.js';import {paddeln} from './paddeln.js';import {laufvogel} from './laufvogel.js';export {LEIB,HALS};
const V=T.Vector3;const _a=new V,_b=new V,_c=new V,_d=new V,_eu=new T.Euler,_q=new T.Quaternion,_q2=new T.Quaternion,_m=new T.Matrix4,X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1);
const SK=`#include <skinning_pars_vertex>\n`;
const ENTF=`vec3 entf(vec3 c){float l=dot(c,vec3(.35,.45,.2));return mix(vec3(l),c,.78);}`;
// uDunkel: Licht am Grund einer Fallgrube, sonst 1
const GLUT=`uniform float uInst,uInstA,uDunkel;vec3 glut(vec3 c,vec3 n,vec3 V){c*=uDunkel;float f=1.-abs(dot(n,V));vec3 h=(umgebung(vec3(0.,1.,0.))+uSonneF*.3)/PI;float l=dot(h,vec3(.33))*1.5+.03;return mix(c,vec3(3.4,1.15,.18)*l*(.30+1.5*f*f),uInst*uInstA*.86);}
`;
const WUNDE=`uniform vec4 uWunde[4];vec3 wunde(vec3 c,vec3 R){if(uWunde[0].w>0.){float n=textureLod(uRausch,R.xy*2.1+R.z*vec2(1.7,-1.3),0.).g*.6+textureLod(uRausch,R.zy*7.+R.x*4.,0.).b*.4;for(int i=0;i<4;i++){vec4 w=uWunde[i];if(w.w<=0.)break;vec3 q=R-w.xyz;q.xz*=q.y<0.?1.55:1.15;q.y*=q.y>0.?1.7:.55;float l=length(q)/w.w;c=mix(c,vec3(.085,.0045,.003)*(.6+.9*n),smoothstep(1.,.55,l+(n-.5)*1.5)*.93);}}return c;}
`;
// Haarstraehnen: Rauschen entlang der Fellrichtung verwischt -> Streifen im Strich
const STRAEHNE=`vec2 straehne(vec3 R,vec3 F,float s){vec3 f=normalize(F+1e-5)*.0036*s;vec2 a=vec2(0.);for(int i=-2;i<3;i++){vec3 q=(R+f*float(i))*(3.6/s);a+=texture(uRausch,q.xy+q.z*vec2(.73,-.61)).ab;}a*=.2;return clamp((a-.5)*vec2(2.3,1.7)+.5,0.,1.);}`;
// Fell aus einzelnen Haaren: feines Rauschen (tFell: r Haare nah, g Haare fern, b Farbe je Haar nah, a fern) entlang des Strichs verwischt. Ohne Raster, folgt jeder Biegung.
// Ergebnis x Haar 0..1 etwa gleich verteilt, y Farbe des Haars. W Ort in Ruhelage (m), N Ruhenormale, f Strich, lod Bildstufe
export const HAARFELD=`uniform sampler2D tFell;
vec2 haarfeld(vec3 W,vec3 N,vec3 f,float lod,float lg){vec3 a=abs(N);vec2 u,d;if(a.x>a.y&&a.x>a.z){u=W.zy;d=f.zy;}else if(a.y>a.z){u=W.xz;d=f.xz;}else{u=W.xy;d=f.xy;}
 float k=smoothstep(.9,2.3,lod);u=u*6.2+a.x*.37;d*=6.2*.00135*mix(1.,2.2,k)*lg;vec4 s=vec4(0.);for(int i=-2;i<3;i++)s+=textureLod(tFell,u+d*float(i),lod);s*=.2;return (mix(s.rb,s.ga,k)-.5)*2.3+.5;}
`;
const BUESCHE=`vec2 buesche(vec3 R,vec3 f,float s){f*=.0062*s;vec2 a=vec2(0.);for(int i=-1;i<2;i++){vec3 q=(R+f*float(i))*(3.6/s);a+=textureLod(uRausch,q.xy+q.z*vec2(.73,-.61),0.).ab;}a/=3.;return clamp((a-.5)*vec2(2.1,1.6)+.5,0.,1.);}
`;
function fellTextur(){const n=Q.name==='niedrig'?256:512,N=n*n,d=new Uint8Array(N*4);let s=11;const r=()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296;
 [1.15,3.3,1.3,3.6].forEach((si,k)=>{let a=Float32Array.from({length:N},r);const w=Math.ceil(si*2.2),K=[];let S=0;for(let i=-w;i<=w;i++){const e=Math.exp(-i*i/(2*si*si));K.push(e);S+=e}
  for(const[sx,sy]of[[1,0],[0,1]]){const b=new Float32Array(N);for(let y=0;y<n;y++)for(let x=0;x<n;x++){let v=0;for(let i=-w;i<=w;i++)v+=K[i+w]*a[(y+i*sy&n-1)*n+(x+i*sx&n-1)];b[y*n+x]=v/S}a=b}
  // gleich verteilen: dann ist ein Schwellwert zugleich der Anteil der Haare
  let lo=1,hi=0;for(const v of a){if(v<lo)lo=v;if(v>hi)hi=v}const H=new Float64Array(1025);for(const v of a)H[1+Math.min(1023,(v-lo)/(hi-lo)*1024|0)]++;for(let i=1;i<1025;i++)H[i]+=H[i-1];for(let i=0;i<N;i++)d[i*4+k]=255*H[Math.min(1023,(a[i]-lo)/(hi-lo)*1024|0)]/N});
 const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
const FELL=ENTF+/*glsl*/`/* aufgehelltes Fell (legenden2.js gibt den Ton dann negativ): Stellen, die schon hell waren, nicht ueberstrahlen */vec3 sanft16(vec3 c,vec3 t){return c/(1.+max(0.,-min(t.r,t.b)-1.15)*.62*dot(c,vec3(.333)));}
${GLUT}${WUNDE}
vec3 zelle(vec3 p,float s,out float r){vec3 q=p*s,i=floor(q),f=q-i;vec3 h=hash3(i);r=h.z;vec3 d=f-.5-(h-.5)*.55;return vec3(length(d),h.x,h.y);}
${STRAEHNE}
vec3 fellLicht(vec3 alb,vec3 n,vec3 t,vec3 v,vec3 p,float ao,float sh,float gl){float nl=dot(n,uSonne);float d=sat(nl*.82+.18);vec3 U=umgebung(n);U=mix(U,vec3(1.10,1.,.86)*dot(U,vec3(.3,.5,.2)),.8*(1.-sh)*sat(1.-n.y)*smoothstep(.3,1.2,uSonneF.g));/* am Tag kommt im Schatten das Licht von der Seite und von unten auch vom Boden, nicht nur vom blauen Himmel */vec3 c=alb/PI*(U*ao*1.3+uSonneF*d*sh*mix(.55,1.,ao));float tl=dot(t,uSonne),tv=dot(t,v);float s=sqrt(max(0.,1.-tl*tl))*sqrt(max(0.,1.-tv*tv))-tl*tv;float s1=pow(sat(s),34.),s2=pow(sat(s),10.);c+=uSonneF*sh*ao*sat(nl+.25)*(s1*(.006+alb*.10)*gl+s2*alb*.16);float rim=pow(1.-sat(dot(n,v)),3.);c+=alb*(U*.35+uSonneF*sh*pow(sat(dot(-v,uSonne)),3.)*2.6)*rim*ao/PI*1.6;return c+feuer(p,n,alb)*1.1+vec3(1.,.42,.10)*uInst*(.10+1.3*pow(1.-sat(dot(n,v)),2.2));}`;
export const ARTEN={};
// Haarbild: acht Buendel nebeneinander, v von der Wurzel zur Spitze. r Helligkeit, g Zufall je Haar, a Deckung. Jedes Buendel besteht aus wenigen Straehnen, die sich zur Spitze
// hin teilen und verschieden lang sind; dazwischen einzelne Haare. Der Grund ist so hell wie die Haare, sonst werden kleine Bildstufen dunkel
export function haarTextur(){const k_=Q.name==='niedrig'?.5:1,W=2048*k_,H=1024*k_;let s=7;const r=()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296;
 const mk=g=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle=g;x.fillRect(0,0,W,H);x.scale(k_,k_);x.lineCap='round';return x},F=mk('#808080'),A=mk('#000');
 for(let k=0;k<8;k++){const x0=k*256+10,B=236,nb=5+k%4,L=Array.from({length:nb},(_,i)=>({m:(i+.5+(r()-.5)*.5)/nb,e:(i+.5+(r()-.5)*1.1)/nb,l:.62+.36*r(),h:.72+.5*r(),v:.035*r()}));
  for(let i=0;i<150;i++){const frei=i>132,b=L[r()*nb|0],q=(r()+r()+r())/1.5-1,a=x0+B*Math.min(.99,Math.max(.01,frei?r():b.m+q*.62/nb)),e=x0+B*Math.min(.99,Math.max(.01,frei?a/B-x0/B+(r()-.5)*.3:b.e+q*.20/nb)),l=1010*(frei?.55+.44*r():b.l*(.55+.45*Math.sqrt(r()))),v=1024*(.085*Math.abs((a-x0)/B*2-1)**1.5+.07*r()*r()+(frei?.05*r():0)),w=frei?1.6+r():2.2+2.8*r(),f=r()*6,g=Math.min(250,Math.max(40,128*b.h*(.70+.6*r())))|0,z=r()*255|0,C=`rgb(${g},${z},0)`,P=t=>[a+(e-a)*t*t*(3-2*t)+Math.sin(t*4.4+f)*4*t,v+t*(l-v)];
   for(let q=0;q<14;q++){const u=q/14,d=w*Math.min(1,.30+u*5)*(1-.86*u*u),[X,Y]=P(u),[M,N]=P((q+1)/14);for(const[x,c]of[[F,C],[A,'#fff']]){x.strokeStyle=c;x.lineWidth=d;x.beginPath();x.moveTo(X,Y);x.lineTo(M,N);x.stroke()}}}}
 const f=F.getImageData(0,0,W,H).data,a=A.getImageData(0,0,W,H).data,d=new Uint8Array(f.length);for(let i=0;i<d.length;i+=4){d[i]=f[i];d[i+1]=f[i+1];d[i+3]=a[i]}
 const t=new T.DataTexture(d,W,H);t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;schaerf(t);t.needsUpdate=true;return t}
let mHaut,mHaar,mHart,mSchale,mMensch;const tLeder={value:null};
const BUMP=`vec3 beule(vec3 n,vec3 p,float h){vec3 a=dFdx(p),b=dFdy(p),x=cross(b,n),y=cross(n,a);float d=dot(a,x);vec3 q=abs(d)*n-sign(d)*(dFdx(h)*x+dFdy(h)*y);float l=length(q);return l>1e-12&&l<1e6?q/l:n;}
`;export const uInst={value:0};
// Bemalte Kleidung: uMus 1 Raben (dunkle Federstriche), 2 Baeren (Ockerbaender), 3 Otter (weisse Linien und Punkte); R = Lage in Ruhehaltung (m)
const MUSTER=`uniform float uMus;uniform vec3 uMusF;vec3 muster(vec3 c,vec3 R,float m){if(uMus<.5||m<.3)return c;float n=texture(uRausch,R.xy*5.+R.z*3.1).g-.5,k=texture(uRausch,R.zy*19.+R.x*11.).b;float arm=smoothstep(.200,.222,abs(R.x)-.05*smoothstep(1.24,1.36,R.y));float w=mix(atan(R.x,R.z)*.155,atan(R.x-sign(R.x)*.247,R.z+.02)*.052,arm),y=R.y+n*.012,a=0.;
#define BD(h,b) smoothstep(b+.0035,b-.0035,abs(y-(h)))
 if(R.y<.70)return c;if(uMus<1.5){if(arm>.5){float q=fract((y+abs(w)*.55)/.062)-.5;a=smoothstep(.16,.08,abs(q))*smoothstep(1.005,1.02,y)*smoothstep(1.31,1.29,y);}else{float t=clamp((1.325-y)/.17,0.,1.),q=fract(w/.047+.5)-.5;a=smoothstep(.0045,.0015,abs(q)*.047-.0105*(1.-t)*smoothstep(0.,.12,t))*step(y,1.325)*step(1.155,y);a=max(a,BD(.845,.006));}}
 else if(uMus<2.5){a=arm>.5?max(BD(1.205,.021),BD(1.045,.013)):max(BD(1.195,.027),max(BD(1.140,.007),BD(.850,.022)));}
 else{if(arm>.5)a=max(BD(1.180,.0042),BD(1.150,.0042));else{a=max(max(BD(1.225,.0042),BD(1.165,.0042)),max(BD(.880,.004),BD(.825,.004)));}float p=arm>.5?.027:.031;vec2 q=vec2((fract(w/p)-.5)*p,y-(arm>.5?1.165:y>1.?1.195:.8525));a=max(a,smoothstep(.0098,.0062,length(q)));}
 if(uMus>3.5){a=0.;float p=.034,u=abs(fract(w/p+.5)-.5)*p;
  if(uMus<4.5){float q=.017;a=arm>.5?max(smoothstep(.0045,.0022,abs(y-1.180-(u-.0085)*1.3)),smoothstep(.0045,.0022,abs(y-1.050-(u-.0085)*1.3))):max(smoothstep(.0045,.0022,abs(y-1.212-(u-.0085)*1.5)),max(smoothstep(.0045,.0022,abs(y-1.192-(u-.0085)*1.5)),smoothstep(.0050,.0024,abs(y-.850-(u-.0085)*1.5))));a=max(a,arm>.5?0.:max(BD(1.236,.0030),max(BD(1.168,.0030),max(BD(.878,.0030),BD(.822,.0030)))));}
  else{vec2 c=vec2(w,y-(R.z>0.?1.205:1.270));float l=length(c),k2=atan(c.y,c.x)/6.2832*14.;if(arm<.5&&R.y>1.){a=max(smoothstep(.0045,.0022,abs(l-.030)),smoothstep(.0125,.0095,l));a=max(a,smoothstep(.17,.11,abs(fract(k2)-.5)*l/.052)*step(.038,l)*step(l,.062));}
   vec2 q=vec2((fract(w/.024)-.5)*.024,y-(arm>.5?1.170:.8500));a=max(a,smoothstep(.0072,.0046,length(q)));q.y=y-(arm>.5?1.055:1.085);a=max(a,smoothstep(.0072,.0046,length(q)));}}
 vec3 F=uMus<1.5&&abs(m-.38)<.014?vec3(.25,.26,.29):uMusF;return mix(c,F*(.72+.5*k),a*.92*smoothstep(-.02,.22,k+.12));}`;
// Zuschnitt der Kleidung in Ruhelage R: Naehte mit Stichen, Schnuerung vorn, Passe, Flicken an Knie und Ellbogen. x Helligkeit, y Hoehe (m)
const NAHT=`float strich(float d,float b,float p){return smoothstep(b+p,b-p*.6,abs(d))*min(1.,2.*b/(p+b));}
vec2 naht(vec3 R,bool we,float p){
 float ax=abs(R.x),d=1.,h=0.,arm=step(.205+.05*smoothstep(1.24,1.36,R.y),ax),l=0.,s=0.;
 if(we){
  float v=step(0.,R.z),y=R.y;
  float q=strich(R.x,.0035,p)*v*step(y,1.40);l=q;
  // Schnuerung: Kreuze quer ueber die Oeffnung
  float k=fract(y/.036)-.5;s=(strich((ax-.017)+abs(k)*.040-.003,.0021,p))*v*step(ax,.0185)*step(.92,y)*step(y,1.335);
  float pa=y-(1.292+.028*cos(R.x*17.)-(1.-v)*.02);l=max(l,strich(pa,.0026,p));d*=mix(1.,.70,smoothstep(-.002,.002,pa)*step(y,1.47));
  l=max(l,strich(R.z+.012,.0026,p)*step(.10,ax)*step(y,1.25));
  s=max(s,strich(abs(pa)-.007,.0016,p)*step(.5,fract(R.x/.012))*.6);
 }else if(R.y>.70){
  if(arm>.5){float w=ax-.247;l=strich(w+.012,.0024,p)*step(0.,-R.z-.02);vec2 e=vec2((ax-.250)/.036,(R.y-1.150)/.062);float r=length(e),z=step(R.z,-.035);d*=mix(1.,.66,z*smoothstep(1.04,1.,r));s=strich((r-.90)*.045,.0016,p)*z*step(.45,fract(atan(e.y,e.x)*3.6))*.7;l=max(l,strich((r-1.02)*.045,.0020,p)*z);}
  else{float t=atan(R.x,R.z)/1.0472;l=strich((fract(t+.5)-.5)*.19,.0024,p)*step(R.y,1.0);}
 }else if(R.y>.36){float x=ax-.103;l=strich(R.z-.008,.0026,p)*step(0.,x);vec2 e=vec2(x/.050,(R.y-.505)/.066);float r=length(e),z=step(.03,R.z);d*=mix(1.,.62,z*smoothstep(1.04,1.,r));s=strich((r-.91)*.055,.0017,p)*z*step(.45,fract(atan(e.y,e.x)*3.6))*.7;l=max(l,strich((r-1.02)*.055,.0020,p)*z);}
 return vec2(d*(1.-.62*l)+s*.9*step(.01,s),s*.0022-l*.0030);}
`;
// ---------- Trachten (V13) ----------
// uTracht: 1 Wintermantel, 2 Sommerkleidung, 3 Jagdtarnung, 4 Knochenruestung, 5 Schamane, 6 Haeuptling. uHose und uSchuh: Faktor wie uTonL, x<0 = wie das Hemd
// nackt(): In der Sommerkleidung enden die Aermel am Ellbogen und die Hosen unter dem Knie. Darunter liegt kein Koerper, also legt sich das Netz
// auf die Form von Unterarm und Wade. g: Anteil der Armknochen, zu: Abstand fuer Riemen. Dieselbe Regel gilt fuer den Schatten (schar.js)
export const NACKT=`uniform float uTracht;
float armteil(vec4 nr,vec4 g,vec3 b){return dot(g,vec4(lessThan(abs(nr-b.y+2.5),vec4(1.6)))+vec4(lessThan(abs(nr-b.z+2.5),vec4(1.6))));}
void nackt(float g,float zu,inout vec3 r,inout vec3 n){
 float s=sign(r.x),k,R0,t;vec2 c;
 if(g>.5){if(r.y>1.17||r.y<.80)return;t=clamp((1.15-r.y)/.24,0.,1.);c=vec2(mix(.243,.261,t),mix(-.040,.018,t));R0=mix(.0435,.0285,smoothstep(.02,.95,t))*(1.+.10*smoothstep(.0,.3,t)*smoothstep(.7,.3,t));k=smoothstep(1.150,1.118,r.y);}
 else{if(r.y>.352||r.y<.07)return;c=vec2(.1135,mix(-.038,-.022,smoothstep(.12,.36,r.y)));R0=mix(.0365,.0545,smoothstep(.13,.29,r.y));k=smoothstep(.070,.125,r.y)*smoothstep(.352,.340,r.y);}
 vec2 d=vec2(s*r.x,r.z)-c;float l=max(length(d),1e-4);d/=l;if(g<.5)R0*=1.+.13*smoothstep(.1,-.9,d.y)*smoothstep(.16,.27,r.y);
 vec2 q=c+d*(R0+zu+clamp(l-R0,0.,.03)*.05);r=mix(r,vec3(s*q.x,r.y,q.y),k);n=normalize(mix(n,vec3(s*d.x,.10,d.y),k));}
`;
// zoneT: 0 wie gebaut, 1 Fell des Mantels, 2 Fell der Stiefel, 3 Pelzkragen, 4 blosse Haut. R Ruhelage, m Stoff (farbe.a), g Armanteil
const ZONE=`float kragen(vec3 R){return 1.268+.016*cos(atan(R.x,R.z)*4.)+.010*sin(R.x*61.+R.z*37.);}
float zoneT(vec3 R,float m,float g){if(uTracht<.5||m>.46)return 0.;bool le=m>.395;
 if(uTracht<1.5)return le?(R.y>.745||g>.5?1.:R.y<.40&&R.y>.095?2.:0.):m>.36?1.:0.;
 if(uTracht<2.5)return g>.5?(m>.3&&R.y<1.128?4.:0.):R.y<.346&&R.y>.092?4.:0.;
 return uTracht>5.5&&m>.35&&R.y<1.50&&R.y>kragen(R)?3.:0.;}
`;
// Eckpunkte: Laenge des Fells, Strichrichtung und ein wenig Fuelle
const TRV=`varying float vG;
float fellang(vec3 R,float m,float w,float g){if(uTracht<.5)return w;if(uTracht>1.5&&uTracht<2.5)return 0.;float z=zoneT(R,m,g);
 if(z>.5)return z<1.5?max(.60,w):z<2.5?.40:mix(.35,1.15,smoothstep(0.,.05,R.y-kragen(R)))*smoothstep(1.50,1.46,R.y);return m<.3?w*(uTracht<1.5?1.30:uTracht>4.5&&uTracht<5.5?1.35:1.):w;}
void kleidung(vec3 R,float m,float zu,inout vec3 r,inout vec3 n,inout vec3 s){if(uTracht>1.5&&uTracht<2.5){nackt(vG,zu,r,n);return;}
 float z=zoneT(R,m,vG);if(z<.5||z<1.5&&m<.395)return;s=vec3(R.x*.35,-1.,R.z*.35);r+=n*(z<1.5?.006:z<2.5?.004:.016*smoothstep(0.,.05,R.y-kragen(R)));}
`;
// Bild: Grundfarben der Zonen (linear, gemittelt aus den Farben der Modelle)
const TRF=`varying float vG;uniform vec3 uHose,uSchuh;
#define G_LEDER vec3(.17,.135,.11)
#define G_WESTE vec3(.50)
#define G_PELZ vec3(.46,.40,.32)
float umfang(vec3 R,float g){return R.y<.70&&g<.5?atan(R.x-sign(R.x)*.112,R.z+.01)*.078:mix(atan(R.x,R.z)*.155,atan(R.x-sign(R.x)*.247,R.z+.02)*.052,step(.5,g));}
`;
// ---------- Ende Trachten ----------
// Augenlid des Menschen: uLid 0 offen, 1 zu. Das obere Lid schiebt sich ueber den Augapfel; seine Haut ist die ueber dem Auge im Hautbild (tHaut)
// x seitlich, y hoch auf dem Augapfel (-1..1). Unten liegt der Strich der Wimpern
const LID=`uniform float uLid;uniform vec3 uBlick;uniform sampler2D tHaut,tMal;\n#define LI max(uLid,uBlick.z)\nuniform vec3 uTonS,uMalK,uMalF;
vec3 lid(vec3 o,float x,float y,vec3 n,vec3 V,float sh){float k=mix(.75,-.46,LI);if(y<k)return o;
 vec2 p=vec2(413.-y*9.,648.-x*16.);vec3 c=pow(textureLod(tHaut,p/vec2(1184.,1640.),1.).rgb,vec3(2.2))*uTonS;
 float ml=smoothstep(.08,.62,dot(textureLod(tMal,(p-vec2(196.,372.))/vec2(776.,680.),0.).rgb,sign(uMalK)))*dot(uMalK,vec3(1.));c=mix(vec3(dot(c,vec3(.35,.45,.2))),c,.72)*vec3(.95,1.,1.06);c=mix(c,uMalF*(.8+.9*texture(uRausch,vec2(x,y)*.6).g),sat(ml)*.90);
 /* weiche Falte unter der Braue, zu den Winkeln und zum Rand etwas dunkler, unten der Strich der Wimpern */float fa=(y-.27+.14*x*x)/.07;c*=1.-.20*exp(-fa*fa);c*=1.-.24*smoothstep(.40,.90,abs(x));c*=1.-.22*smoothstep(-.10,-.32,y);c*=.88+.24*texture(uRausch,vec2(x,y*2.)*1.9).g;c=mix(c,vec3(.018,.012,.010),.94*smoothstep(.09,.01,y-max(k,-.13-.19*(1.-x*x))));
 return beleuchte(c,.58,vec3(.026),n,V,vP,.8,sh);}`;
// Umhang der alten Frau: Die Unterseite war blasses Fell ohne Haare und sah unter erhobenen Armen graublau aus. Jetzt warmes Leder.
// Betrifft nur Ecken am unteren Rand des Umhangs (Hoehe .655 bis .76 der Figur), die nach unten oder zum Koerper zeigen
// RAHM: ihr heller Pelz ist rahmweiss statt grau, sonst wirkt er unter dem Arm und im Schatten blau; das Kopfhaar bleibt weiss (uTonH ab 1,41 m)
export const RAHM=[1.02,.89,.72];const gefuettert=new WeakSet;
function futter(G){
 const c=G.attributes.farbe,p=G.attributes.position,n=G.attributes.normal;if(gefuettert.has(c))return;gefuettert.add(c);
 for(let i=0;i<p.count;i++){const y=p.getY(i);if(y<.655||y>.76||c.getW(i)>.3)continue;
  const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x,z)||1;if(r<.085||n.getY(i)>-.35&&(n.getX(i)*x+n.getZ(i)*z)/r>-.2)continue;
  c.setXYZW(i,.47,.335,.235,.42)}
 c.needsUpdate=true}
// Rachen des Baeren: Oben und unten hing das Ende des Maulspalts zusammen und spannte sich beim Aufreissen als Wand aus Fell. Jetzt laeuft der Spalt
// innen als Trichter weit in den Kopf (RACHEN.tief), die Zunge ist gewoelbt mit einer Furche, der Gaumen hat Querrippen, der Mundwinkel eine dunkle Lefze.
// Nur im Maul und am Unterkiefer; Knochen, Trefferzonen und alles bei geschlossenem Maul bleiben
// o: Ort laengs des Kopfs (0 Genick, 1 Nase), h: Hoehe darueber, x: zur Seite, SPALT: Verlauf des Maulspalts (o,h), alles in Kopflaengen
const SPALT=[[.30,-.150],[.50,-.142],[.60,-.126],[.72,-.114],[.84,-.109],[1.10,-.106]],RACHEN={tief:.31,breit:.124,zunge:.034};
function rachen(A,G){
 const c=G.attributes.farbe,p=G.attributes.position,n=G.attributes.normal,q4=G.attributes.nor4,si=G.attributes.skinIndex,sw=G.attributes.skinWeight;if(gefuettert.has(c))return;gefuettert.add(c);
 const kie=A.K.findIndex(k=>k[0]==='kiefer'),[,,a,b]=A.K.find(k=>k[0]==='kopf'),L=Math.hypot(b[1]-a[1],b[2]-a[2]),dy=(b[1]-a[1])/L,dz=(b[2]-a[2])/L,s=A.s,mi=(x,y,t)=>x+(y-x)*t,kl=(x,u,o)=>Math.min(o,Math.max(u,x)),ss=T.MathUtils.smoothstep;
 for(let i=0;i<p.count;i++){
  const y=p.getY(i)*s-a[1],z=p.getZ(i)*s-a[2],o=(y*dy+z*dz)/L;if(o<.36||o>.98)continue;
  const h=(y*dz-z*dy)/L,x=p.getX(i)*s/L,X=Math.abs(x),k=SPALT.findIndex(q=>q[0]>o),[o0,h0]=SPALT[k-1],[o1,h1]=SPALT[k],ab=h-mi(h0,h1,(o-o0)/(o1-o0));if(X>.24||ab>.07||ab<-.17)continue;
  let u=0;for(let j=0;j<4;j++)if(si.getComponent(i,j)===kie)u+=sw.getComponent(i,j);
  const nh=n.getY(i)*dz-n.getZ(i)*dy,vorn=n.getY(i)*dy+n.getZ(i)*dz,unten=u>.5;let O=o,H=h,Q=x;
  const innen=X<.135&&o>.485&&(unten?ab>-.045&&(nh>.2||X<.06&&ab>-.022):ab<.065&&nh<-.2&&Math.abs(n.getX(i))<.62&&X<mi(.135,.062,kl((o-.55)/.12,0,1))||vorn>.5&&o<.54&&Math.abs(ab)<.034);
  if(innen&&o<.93){
   const w=Math.pow(Math.max(0,1-(X/RACHEN.breit)**2),.35),t=ss(-o,-.64,-.49)*w;O=o-RACHEN.tief*t;Q=x*(1-.30*t);
   // d: Tiefe im Rachen 0..1
   const d=kl((.60-O)/.38,0,1),hell=d*(2-d);let f=[mi(.50,.13,hell),mi(.205,.030,hell),mi(.180,.024,hell)],g=.80;
   if(unten){const e=ss(o,.50,.60)*(1-ss(o,.86,.93)),v=Math.max(0,1-(X/.044)**2);
    if(X<.044){H+=RACHEN.zunge*e*Math.sqrt(v)-.012*e*Math.exp(-((X/.009)**2));const r=1-.32*Math.exp(-((X/.009)**2));f=[mi(f[0],.62,e*v)*r,mi(f[1],.315,e*v)*r,mi(f[2],.28,e*v)*r];g=.92}
    else if(o>.60)f=f.map(q=>q*.80)}
   else if(o>.56){const r=.80+.20*Math.sin(o*150+X*9);f=[f[0]*.92*r,f[1]*.95*r,f[2]*r]}
   // zum Mundwinkel hin geht die Haut in die dunkle Lefze ueber, sonst endet der Rachen als harte rote Kante
   {const k=ss(X,.060,.112)*(1-ss(o,.60,.72));f=[mi(f[0],.17,k),mi(f[1],.115,k),mi(f[2],.105,k)]}
   c.setXYZW(i,...f,g);q4?.setW(i,Math.max(q4.getW(i),mi(.90,.62,d)))}
  else if(o<.62&&Math.abs(ab)<.026&&!innen)c.setXYZW(i,.17,.115,.105,.55);
  // der Unterkiefer ist hinten tiefer und laeuft zum Kinn aus, sonst sieht er von der Seite wie ein Brett aus
  if(u>.05&&!innen)H-=.034*u*ss(-ab,.03,.10)*Math.exp(-(((o-.66)/.15)**2));
  if(O!==o||H!==h||Q!==x){p.setX(i,Q*L/s);p.setY(i,(a[1]+L*(O*dy+H*dz))/s);p.setZ(i,(a[2]+L*(O*dz-H*dy))/s)}}
 for(const e of[c,p,q4])if(e)(e.data||e).needsUpdate=true}
const ohneMal=new T.DataTexture(new Uint8Array(4),1,1);ohneMal.needsUpdate=true;
// Rock und Westensaum beim Sitzen und Knien: ist die Huefte tief gebeugt, legt sich die vordere Haelfte ueber den Oberschenkel, statt an der Huefte haengen zu bleiben.
// Wer auf den Fersen sitzt, dem liegt der Rock hinten auf den Stiefeln auf (h), statt dass sie durch das Leder stossen.
// uBein: Nummern der Knochen Becken und Oberschenkel links und rechts, x -1 kein Mensch. g Gewichte, r Ruhelage (m), dieselbe Regel fuer Leder, Fell und Haare
export const ROCK=`uniform vec3 uBein;uniform vec2 uSohle;
void rock(vec4 nr,vec4 g,inout vec3 r,inout mat4 S){
 vec4 b=vec4(lessThan(abs(nr-uBein.x),vec4(.5)));float wb=dot(g,b),wo=dot(g,vec4(lessThan(abs(nr-uBein.y),vec4(.5)))+vec4(lessThan(abs(nr-uBein.z),vec4(.5))));
 if(wb<.08||wo<.05||r.y>1.02)return;
 mat4 B=getBoneMatrix(uBein.x),L=getBoneMatrix(uBein.y),R=getBoneMatrix(uBein.z);vec3 v=normalize(mat3(B)*vec3(0.,0.,1.)),u=normalize(mat3(B)*vec3(0.,-1.,0.)),l=mat3(L)*vec3(0.,-1.,0.),e=mat3(R)*vec3(0.,-1.,0.);
 vec2 w=smoothstep(vec2(.55),vec2(1.15),vec2(atan(dot(l,v),dot(l,u)),atan(dot(e,v),dot(e,u))));float s=smoothstep(-.06,.06,r.x),k=mix(w.y,w.x,s)*smoothstep(-.05,.06,r.z)*smoothstep(1.02,.90,r.y);
 float t=max(0.,.93-r.y),h=smoothstep(.70,.92,-dot(l,mat3(getBoneMatrix(uBein.y+1.))*vec3(0.,-1.,0.)))*smoothstep(.09,-.04,r.z);
 r.y+=t*.60*h;r.z-=(.012+.10*t)*h;if(k<.004)return;float a=abs(r.x),z=smoothstep(.07,.15,r.z+.06*smoothstep(.10,.18,a)),o=.142-.030*(1.-smoothstep(0.,.07,a))-.040*smoothstep(.11,.19,a);if(r.z>o)r.z=mix(r.z,o+(r.z-o)*.35,k);r.y-=t*.50*k*z;S=S*(1.-k)+(L*s+R*(1.-s))*k;}
`;
function stoffe(){if(mHaut)return;const ht={value:haarTextur()},tFell={value:fellTextur()};
 const kopf=SK+ROCK+NACKT+ZONE+TRV+`\n#ifndef DICKN\n#define DICKN N\n#endif\n#ifndef ZU\n#define ZU 0.\n#endif\nattribute vec4 pos4,nor4,farbe,strich;varying vec3 vP,vN,vR,vS,vF;varying vec4 vC;varying float vA,vL;uniform float uLen,uGr;uniform vec2 uDick;uniform mat4 bindInvM;uniform vec3 uSwK,uSwL;
/* Nachschwingen (schwung.js): Weg der Feder am Kopf und am Becken. In den Koerper hinein nur wenig */vec3 schwing(vec3 s,vec3 N){return s-N*min(dot(s,N),0.)*.75;}
/* Saum von Rock und Kittel: haengt am Becken und unten frei */float saum(vec4 nr,vec4 g,float y){return smoothstep(.10,.34,dot(g,vec4(lessThan(abs(nr-uBein.x),vec4(.5)))))*smoothstep(.96,.68,y);}`;
 const teil=(extra)=>`mat4 bX=getBoneMatrix(skinIndex.x),bY=getBoneMatrix(skinIndex.y),bZ=getBoneMatrix(skinIndex.z),bW=getBoneMatrix(skinIndex.w);mat4 S=skinWeight.x*bX+skinWeight.y*bY+skinWeight.z*bZ+skinWeight.w*bW;vec3 R=position.xyz*uGr,Ro=R,nT=normal.xyz,sT=strich.xyz;vG=0.;if(uTracht>.5){vG=armteil(skinIndex,skinWeight,uBein);kleidung(R,farbe.a,ZU,Ro,nT,sT);}Ro.y-=uSohle.x*(1.-smoothstep(uSohle.x,uSohle.y,R.y));if(uBein.x>-.5)rock(skinIndex,skinWeight,Ro,S);vec3 q=(S*vec4(Ro,1.)).xyz;vec3 N=normalize(mat3(S)*nT),F=normalize(mat3(S)*sT+1e-5);if(uBein.x>-.5)q+=schwing(uSwL,N)*saum(skinIndex,skinWeight,R.y);if(uDick.x!=0.||uDick.y!=0.)q+=DICKN*smoothstep(.16,.58,R.y)*(uDick.x+uDick.y*smoothstep(.20,.06,abs(R.y-1.06))*smoothstep(.24,.17,abs(R.x)))*(1.-smoothstep(1.36,1.46,R.y));vR=R;vF=sT;vC=farbe;vA=nor4.w;${extra}gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);`;
 const un={uInst,uSwK:{value:new V},uSwL:{value:new V},uDick:{value:new T.Vector2(0,0)},uBein:{value:new V(-1,-1,-1)},uSohle:{value:new T.Vector2(0,1)},uInstA:{value:1},uDunkel:{value:1},uGlatt:{value:0},uLen:{value:.05},uGr:{value:1},uSchale:{value:0},uBlut:{value:0},uWunde:{value:Array.from({length:4},()=>new T.Vector4(0,0,0,0))},uTonH:{value:new T.Vector4(1,1,1,9)},uTonL:{value:new T.Color(1,1,1)},uTonS:{value:new T.Color(1,1,1)},uTonP:{value:new T.Color(1,1,1)},uBlick:{value:new V},tMal:{value:ohneMal},uMalK:{value:new V(0,0,0)},uMalF:{value:new T.Color(0,0,0)},uMus:{value:0},uMusF:{value:new T.Color(0,0,0)},uWest:{value:new T.Vector4(1,1,1,-1)},uTracht:{value:0},uHose:{value:new T.Color(-1,-1,-1)},uSchuh:{value:new T.Color(-1,-1,-1)}};// uWest: Farbe der Weste und Kapuze, w 0 Leder, 1 Fell, -1 kein Mensch
 mHaut=material({name:'haut',uniforms:{...un,tLeder,uLeder:{value:0}},v:kopf+`varying vec3 vM;void main(){${teil('vP=q;vN=N;vS=F;vL=fellang(R,farbe.a,pos4.w,vG)*uLen;vM=nT;')}}`,
  f:`varying vec3 vP,vN,vR,vS,vF,vM;varying vec4 vC;varying float vA,vL;uniform sampler2D tLeder;uniform float uLeder,uTracht;uniform vec3 uTonL,uTonP,uTonS;uniform vec4 uWest;${ZONE}${TRF}${BUMP}${FELL}${MUSTER}${NAHT}void main(){if(uPass>.5){gl_FragColor=vec4(1.);return;}vec3 n=normalize(vN),V=normalize(cameraPosition-vP),t=normalize(vS);vec3 c=entf(vC.rgb*vC.rgb);float m=vC.a;vec2 na=vec2(1.,0.);float zT=0.,webT=0.;if(uLeder>.5){bool we=abs(m-.38)<.014;vec3 tl=vR.y>.745||vG>.5?uTonL:vR.y>.385?uHose:uSchuh;if(tl.x<0.)tl=uTonL;c*=we?uWest.rgb:m<.3?uTonP:tl;zT=uTracht>.5?zoneT(vR,m,vG):0.;if(zT>3.5){c=vec3(.50,.29,.20)*uTonS*(vG>.5?vec3(1.):vec3(.60,.62,.62))*(.86+.28*texture(uRausch,vR.xy*4.+vR.z*3.).g);m=.50;}else if(zT>.5){c=zT<1.5?G_WESTE*uWest.rgb:zT<2.5?G_LEDER*tl:G_PELZ*uTonP;c*=.75+.4*texture(uRausch,vR.xy*2.3+vR.z*1.7).g;m=0.;}else if(we&&uWest.w>.5)m=0.;else{if(uTracht>1.5&&uTracht<2.5){webT=1.;bool borte=m<.3;if(m<.36)m=.42;if(borte){float u=abs(fract(umfang(vR,vG)/.030)-.5)*.030,y=fract(vR.y/.017)*.017;c=mix(c,uMusF*.9,smoothstep(.0028,.0012,abs(y-.0025-u*.75)));}}if(m>.35&&m<.46){na=naht(vR,we,length(fwidth(vR)));c*=na.x;}if(uTracht>2.5&&uTracht<3.5&&m>.35){float u=umfang(vR,vG);vec2 q=vec2(u*1.5+vR.y*.35,vR.y*1.25)+(texture(uRausch,vec2(u,vR.y)*3.1).rg-.5)*.10;float a=texture(uRausch,q).g,b=texture(uRausch,q*1.7+.37).b,d=texture(uRausch,q*2.9+.71).a;c=mix(c,G_LEDER*uTonL,smoothstep(.40,.72,a)*.55);c=mix(c,uMusF,smoothstep(.45,.80,b)*.60);c=mix(c,vec3(.055,.040,.026),smoothstep(.52,.85,d)*.55);}c=muster(c,vR,m);}}else{c*=abs(uTonP);if(uTonP.r<0.)c=sanft16(c,uTonP);}float D=distance(vP,uKam);float r,r2;float sc=mix(520.,240.,smoothstep(.0,.08,vL));vec3 z=zelle(vR,sc,r);float pw=length(fwidth(vR));float nah=sat(1.2/(sc*pw)-.25);vec2 sr=straehne(vR,vF,1.);float g2=texture(uRausch,vR.xy*1.1+vR.z*vec2(.8,-.5)).g;c=mix(c*(.62+.52*sr.x+.24*sr.y)*(.90+.20*g2)*mix(1.,.74,smoothstep(.01,.05,vL)),c,m);c=wunde(c,vR);
   float hh=0.,hf=0.,bh=0.;vec3 nl_=n;if(uLeder>.5){vec3 gw=pow(abs(normalize(vM)),vec3(5.));gw/=gw.x+gw.y+gw.z;vec3 lx=texture(tLeder,vR.zy*3.1).rgb,ly=texture(tLeder,vR.xz*3.1).rgb,lz=texture(tLeder,vR.xy*3.1).rgb;hh=lx.b*gw.x+ly.b*gw.y+lz.b*gw.z;hf=texture(tLeder,vR.zy*9.7).b*gw.x+texture(tLeder,vR.xz*9.7).b*gw.y+texture(tLeder,vR.xy*9.7).b*gw.z;if(webT>.5){vec2 w=vec2(umfang(vR,vG),vR.y)/.0046;float s=step(.5,fract((floor(w.x)+floor(w.y))*.5));w=abs(fract(w)-.5);float h=1.-2.*mix(w.x,w.y,s),k=sat(1.5-pw*330.);c*=mix(1.,.70+.52*h,k);hh=mix(.5,.35+.5*h,k);hf=.5;}float f9=sat(2.-pw*900.);float fa=textureLod(uRausch,vec2(vR.x*1.9+vR.z*1.5,vR.y*.42),4.).g;float ar_=step(.205,abs(vR.x)),kn_m=max(ar_*exp(-pow((vR.y-1.15)/.075,2.)),(1.-ar_)*max(exp(-pow((vR.y-.50)/.070,2.)),.8*exp(-pow((vR.y-1.00)/.055,2.))));float kn_=kn_m*textureLod(uRausch,vec2(atan(vR.z+.01,abs(vR.x)-(vR.y<.7?.10:.247)*step(vR.y,.7)-.247*ar_)*.045+vR.y*.35,vR.y*2.6),2.).g;nl_=beule(n,vP,hh*.0013+hf*.0006*f9+na.y*f9+fa*.010+kn_*.0075);c*=1.-.30*kn_m*sat(.62-kn_*1.25)*step(.2,m);}vec3 qd=cross(normalize(vN),t);n=normalize(n+((sr.x-.5)*.55+(sr.y-.5)*.35)*qd*(1.-m));float sh=schatten(vP,normalize(vN));vec3 o;if(m>.35){vec3 qz=vR*620.,iz=floor(qz),hz=hash3(iz),dz=qz-iz-.5-(hz-.5)*.5;float nz=sat(1.1/(620.*pw)-.2);float k=texture(uRausch,vR.xy*9.+vR.z*7.).b;n=normalize(n+(k-.5)*.18+dz*.38*nz*smoothstep(.45,.75,m));c*=mix(1.,.72+.5*smoothstep(.75,.2,length(dz)),nz);float le=step(m,.46);if(le>.5){float fn=sat(2.-pw*900.);float fl_=texture(uRausch,vR.xy*1.7+vR.zy*1.3).g;
     c*=(.74+.34*hh+.20*hf*fn)*(.70+.60*fl_);n=nl_;o=beleuchte(c,.86,vec3(.018),n,V,vP,vA*vA,sh)+c*pow(1.-sat(dot(n,V)),3.)*(umgebung(n)*vA+uSonneF*sh*sat(dot(n,uSonne)+.3))*.16;}
     else o=beleuchte(c,mix(.70,.36,m),vec3(.030),n,V,vP,vA*vA,sh)+(uLeder>.5?vec3(0.):c*(umgebung(vec3(0.,1.,0.))*.18+uSonneF*.013)*smoothstep(.74,.80,m));/* Rachen: Licht, das im offenen Maul hin und her faellt */}else o=fellLicht(c,n,t,V,vP,vA,sh,1.);gl_FragColor=vec4(glut(nebel(o,vP),n,V),1.);}`});
 mSchale=material({name:'schale',a2c:true,uniforms:{...un,tFell,uMatt:{value:0}},v:kopf+`uniform float uSchale;varying float vH;varying vec3 vM;void main(){float h=(uSchale-float(gl_InstanceID))/uSchale;/* von aussen nach innen: Verdecktes wird gar nicht erst gerechnet */vH=h;vM=normal.xyz;${teil('vL=fellang(R,farbe.a,pos4.w,vG)*uLen;float k=h*vL;vec3 dr=normalize(N*mix(.50,.62,smoothstep(.01,.05,vL))+F*(.55+.55*h));vP=q+dr*k+vec3(0.,-1.,0.)*k*h*.22+vec3(uWind.x,0.,uWind.y)*uWind.z*k*h*.22*sin(uZeit*3.+R.z*6.+R.y*4.)+schwing(uSwL,N)*k*h*14.;vN=N;vS=normalize(F+N*.3);')}}`,
  f:`varying vec3 vP,vN,vR,vS,vF,vM;varying vec4 vC;varying float vA,vL,vH;uniform vec3 uTonP,uTonL;uniform vec4 uWest;uniform float uGlatt,uMatt,uTracht;${ZONE}${TRF}${FELL}${HAARFELD}${BUESCHE}void main(){if(vL<.0022||vC.a>.5)discard;bool we=uWest.w>-.5&&abs(vC.a-.38)<.014;float zT=uTracht>.5?zoneT(vR,vC.a,vG):0.;if(zT<.5&&we&&uWest.w<.5)discard;
   float lang=smoothstep(.01,.05,vL);vec3 f0=normalize(vF+1e-5),W=vR-f0*vH*vL*mix(.65,-.15,lang);float kz=smoothstep(.004,.014,vL),fein=(1.+.9*uMatt)*(vL<.0075?2.3:1.);/* kurzes Fell im Gesicht: feinere Haare, in einem Sprung, sonst verzerrt sich das Muster */vec2 bu=buesche(W,f0,mix(.8,1.15,lang)/fein);float L=mix(.80,.46,kz)+mix(.14,.36,kz)*bu.x+mix(.10,.30,kz)*bu.y;if(vH>L*1.15)discard;
   /* lod: ab hier sind Haare feiner als ein Bildpunkt und werden zur weichen Deckung. Kleine Tiere (uMatt) frueher, sonst griselt das Fell */float lod=max(0.,log2(length(fwidth(vR))*2245.*fein)+uMatt*.4),nah=1.-smoothstep(1.6,3.6,lod);vec2 ha=haarfeld(W*fein,vM,f0,lod,1.+1.1*lang);
   L*=mix(1.,.58+.60*ha.y,nah);float t=vH/L;if(t>1.)discard;float w=mix(.20,.5,1.-nah),a=sat((ha.x-mix(.18,.86,t))/(2.*w)+.5);if(a<.1)discard;
   vec3 n=normalize(vN),V=normalize(cameraPosition-vP),s0=normalize(vS);float gl=uGlatt*(1.-.45*nah)*(1.-smoothstep(.012,.022,vL)*nah);
   /* Farbe: tief an der Wurzel dunkel, zur Spitze heller, jedes Haar ein wenig anders */vec3 c=zT>.5?(zT<1.5?G_WESTE*uWest.rgb:zT<2.5?G_LEDER*(uSchuh.x<0.?uTonL:uSchuh):G_PELZ*uTonP)*(.78+.44*bu.x):entf(vC.rgb*vC.rgb)*(we?uWest.rgb:abs(uTonP));if(uTonP.r<0.)c=sanft16(c,uTonP);c*=mix(mix(.34,1.20,pow(vH,.8)),.96+.08*vH,gl)*mix(1.,.56+.86*ha.y,nah*(.55+.45*kz))*mix(1.,.66+.44*bu.x+.24*bu.y,(.14+.86*kz)*(1.-.5*uGlatt));c*=mix(vec3(1.),mix(vec3(1.07,1.,.92),vec3(.97,1.,1.03),sat(ha.y)),nah*.8);c=mix(c,c*vec3(1.30,1.22,1.08),smoothstep(.72,1.,ha.y)*vH*.7*nah*(1.-uGlatt));c=wunde(c,vR);
   vec3 qd=cross(n,s0);n=normalize(n+qd*((ha.y-.5)*.55*nah+((bu.x-.5)*.7+(bu.y-.5)*.4)*(.15+.85*kz)));vec3 tt=normalize(s0+n*((ha.y-.5)*.42*nah+(bu.y-.5)*.25*(.2+.8*kz)));float ao=vA*mix(mix(.36,1.,vH),1.,gl);float sh=schatten(vP,normalize(vN));vec3 o=fellLicht(c,n,tt,V,vP,ao,sh,1.2);
   /* Gegenlicht scheint durch die Haarspitzen */o+=c*uSonneF*sh*pow(sat(dot(-V,uSonne)*.55+.45),5.)*vH*vH*(1.-.6*sat(dot(n,V)))*vA*.34;gl_FragColor=vec4(glut(nebel(o,vP),n,V),a);}`});
 mHaar=material({name:'haar',side:T.DoubleSide,a2c:true,uniforms:{...un,tHaar:ht,uBuesch:{value:1},uSchnitt:{value:new T.Vector2(-9,-9)}},v:kopf+`varying vec2 vU;varying float vZ,vK;attribute vec4 huv;uniform vec4 uWest,uTonH;void main(){${teil('vec2 u=huv.xy;vU=u;vZ=huv.z;vK=huv.w;float t=u.y;vec2 w=uWind.xy*(uWind.z+.15);vP=q+vec3(w.x,-.1,w.y)*t*t*uGr*.022*(sin(uZeit*2.3+R.z*5.+R.y*3.)+.6*sin(uZeit*5.1+R.x*9.+R.z*3.));{bool me=uBein.x>-.5;vP+=schwing(me?(farbe.a>.3?uSwL:uSwK*mix(.35,1.,smoothstep(1.66,1.45,R.y))):mix(uSwL,uSwK,.5),N)*t*t*(1.-.7*vK);}vN=N;vS=F;vL=t;')}if(farbe.a>.3&&uWest.w<.5||uTracht>1.5&&uTracht<2.5&&uTonH.w<0.&&dot(farbe.rgb,vec3(.3333))>=-uTonH.w)gl_Position=vec4(0.,0.,-2.,1.);}`,
  f:`varying vec3 vP,vN,vR,vS,vF;varying vec4 vC;varying float vA,vL,vZ,vK;varying vec2 vU;uniform sampler2D tHaar;uniform vec4 uTonH,uWest;uniform vec3 uTonP;uniform float uBuesch;uniform vec2 uSchnitt;${FELL}${BUESCHE}void main(){if(vC.a<.3&&max(uSchnitt.x,uSchnitt.y)>0.&&uTonH.w<0.&&dot(vC.rgb,vec3(.3333))<-uTonH.w){float ba=step(vR.y,1.625)*step(.030,vR.z)*step(abs(vR.x),.088);if(vR.y<mix(uSchnitt.x,uSchnitt.y,ba)+(vZ-.5)*.022)discard;}vec4 h=texture(tHaar,vU);if(uPass>.5){if(h.a<.42)discard;gl_FragColor=vec4(1.);return;}
   /* nah scharfe Haare, fern weiche Deckung */vec2 gr=vec2(textureSize(tHaar,0)),dx=dFdx(vU*gr),dy=dFdy(vU*gr);float lod=max(0.,.5*log2(max(min(dot(dx,dx),dot(dy,dy))*64.,max(dot(dx,dx),dot(dy,dy)))*.12+1e-6)),A=smoothstep(.10,mix(.62,.74,sat(lod*.3)),h.a);if(A<.12)discard;
   vec3 n=normalize(vN),V=normalize(cameraPosition-vP),t=normalize(vS);/* kurze Bueschel nur am Umriss: mitten auf dem Koerper traegt das Schalenfell, dort waeren sie Flecken */if(vK>.01){A*=1.-vK*smoothstep(.34,.58,abs(dot(n,V)));if(A<.06)discard;}vec3 c=entf(vC.rgb*vC.rgb);if(vC.a>.3)c*=uWest.rgb;else c*=mix(abs(uTonP),uTonH.rgb,uTonH.w<0.?step(dot(vC.rgb,vec3(.3333)),-uTonH.w):step(uTonH.w,vR.y));float g=h.r*1.02,z=h.g;vec2 sr=buesche(vR,normalize(vF+1e-5),2.);
   /* vK: kurzes Bueschel in duennem Pelz (kurz()): es darf nicht dunkler sein als das Fell, aus dem es schaut */c*=mix(mix(.52,1.,vK),1.06,smoothstep(0.,.55,vL))*mix(.26+1.16*g,.74+.34*g,vK)*(.62+.42*sr.x+.36*sr.y)*(.88+.24*vZ);c*=mix(vec3(1.06,1.,.93),vec3(.97,1.,1.04),z);c=mix(c,c*vec3(1.16,1.08,.98)*uBuesch,vL*.5);if(uBuesch<1.)c*=mix(1.,uBuesch,.6);c=wunde(c,vR);
   n=normalize(n+cross(n,t)*((z-.5)*.7+(vZ-.5)*.4));vec3 tt=normalize(t+n*((g-.5)*.40+(vZ-.5)*.30));float sh=schatten(vP,normalize(vN));vec3 o=fellLicht(c,n,tt,V,vP,vA*mix(.55+.45*smoothstep(.1,.5,g),1.,vK),sh,1.5);o+=c*uSonneF*sh*pow(sat(dot(-V,uSonne)*.55+.45),5.)*vL*vA*.30;gl_FragColor=vec4(glut(nebel(o,vP),n,V),A);}`});
 mMensch=material({name:'mensch',side:T.DoubleSide,a2c:true,uniforms:{...un,tHaut:{value:null},uLid:{value:0},tNarb:{value:ohneMal},uNarb:{value:new V(0,0,0)}},v:kopf+`attribute vec2 uvm;varying vec2 vU;void main(){${teil('vP=q;vN=N;vS=F;vL=max(pos4.w,0.);vU=uvm;')}}`,
  f:`varying vec3 vP,vN,vR,vS,vF;varying vec4 vC;varying float vA,vL;varying vec2 vU;uniform sampler2D tHaut,tMal,tNarb;uniform vec3 uNarb;uniform float uLid;uniform vec3 uBlick;\n#define LI max(uLid,uBlick.z)\nuniform vec3 uTonS,uMalK,uMalF;uniform vec4 uTonH;${BUMP}${FELL}float hell(vec3 c){return dot(c,vec3(.3,.55,.15));}
/* Auge und Kopf gleichen farbiges Licht bei Haut aus: Abendsonne und Feuer faerben sie nur zum Teil, sonst wird sie orange */vec3 mild(vec3 l,float k){return mix(l,vec3(dot(l,vec3(.30,.52,.18))),k);}void main(){vec4 h=texture(tHaut,vU);if(vC.a>.5){if(h.a<(uPass>.5?.5:.12)||LI>.5&&vU.y<.607/* obere Wimpern: bei geschlossenem Auge weg */)discard;if(uPass>.5){gl_FragColor=vec4(1.);return;}vec3 n0=normalize(vN),V0=normalize(cameraPosition-vP);float s0=schatten(vP,n0);vec3 c0=pow(h.rgb,vec3(2.2))*mix(vec3(1.),uTonH.rgb,step(.687,vU.y));vec3 o0=c0/PI*(umgebung(n0)*.7+uSonneF*s0*sat(dot(n0,uSonne)*.7+.2))+mild(feuer(vP,n0,vec3(1.)),.4)*c0;if(!(dot(o0,o0)<1e4)){o0=c0*.3;n0=V0;}gl_FragColor=vec4(glut(nebel(o0,vP),n0,V0),sat((h.a-.12)*1.5));return;}
   if(uPass>.5){gl_FragColor=vec4(1.);return;}vec3 ng=normalize(vN),V=normalize(cameraPosition-vP);if(LI>.01){/* geschlossenes Auge: der dunkle Rand des Oberlids im Hautbild wird zu Haut, sonst liegt das Lid wie in einem Loch */vec2 a=vU*vec2(1184.,1640.);h.rgb=mix(h.rgb,textureLod(tHaut,vec2(411.-(a.x-411.)*.3,a.y)/vec2(1184.,1640.),1.).rgb*.95,LI*smoothstep(408.,415.,a.x)*smoothstep(439.,434.,a.x)*smoothstep(38.,26.,abs(abs(a.y-715.)-73.)));}vec3 c=pow(h.rgb,vec3(2.2))*vC.rgb*vC.rgb*uTonS;float rot=c.r/max(c.g,.001);c=mix(vec3(dot(c,vec3(.35,.45,.2))),c,.84)*vec3(.97,1.,1.05);/* Durchblutung: fleckig waermer und kuehler */c*=mix(vec3(1.05,.98,.96),vec3(.96,1.015,1.03),texture(uRausch,vR.xy*4.3+vR.z*3.1).g);float pw=length(fwidth(vR));vec2 tx=1./vec2(textureSize(tHaut,0));float l0=hell(h.rgb),nah=sat(1.7-pw*2600.);
   vec3 qz=vR*1150.,iz=floor(qz),hz=hash3(iz),dz=qz-iz-.5-(hz-.5)*.6;float po=smoothstep(.62,.20,length(dz))*(.4+.6*hz.x);float gr=texture(uRausch,vR.xy*26.+vR.z*19.).a;float kl_=smoothstep(.0007,.0030,pw);float hoe=(l0*.0021*(1.-kl_)-po*.00015*nah+gr*.00026*nah);vec3 n=beule(ng,vP,hoe);c*=1.-.10*po*nah;/* Bemalung: Gesicht und Haende liegen als Ausschnitte in tMal */vec2 am=vU*vec2(1184.,1640.);am=am.x>766.&&am.y<826.?(am-vec2(768.,0.))*.5+vec2(570.,0.):clamp(am-vec2(196.,372.),vec2(1.),vec2(566.,678.));if(uNarb.x+uNarb.y+uNarb.z>0.){float na=dot(texture(tNarb,am/vec2(776.,680.)).rgb,uNarb);n=beule(ng,vP,hoe-na*.0011);c=mix(c,c*vec3(1.30,1.02,.98)+vec3(.020,.008,.007),sat(na*1.1));}float ml=smoothstep(.08,.62,dot(texture(tMal,am/vec2(776.,680.)).rgb,sign(uMalK)))*dot(uMalK,vec3(1.));ml*=(1.-.45*po*nah)*mix(1.,smoothstep(-.10,.34,gr),.38);c=mix(c,uMalF*(.74+.52*gr),sat(ml));
   float sh=schatten(vP,ng);float nl=dot(mix(ng,n,.35),uSonne),nv=max(sat(dot(n,V)),.05+.20*kl_);vec3 w=vec3(.30,.17,.12);vec3 d=clamp((nl+w)/(1.+w),0.,1.);d=mix(d*d,d,vec3(.5,.62,.68));vec3 sc=vec3(pow(sh,.80),pow(sh,.96),sh);vec3 ao=pow(vec3(vA),vec3(.80,.96,1.03));vec3 SO=mild(uSonneF,.42);
   vec3 o=c/PI*(mild(umgebung(mix(ng,n,.6)),.15)*ao+SO*d*sc*mix(vec3(1.),ao,.35));
   /* Licht durch Ohren und Nasenfluegel */if(vL>.04){float ru_=sat(-nl*.8+.25);if(ru_>0.)o+=c*vec3(1.,.40,.24)/PI*SO*ru_*vL*.62*schatten(vP+uSonne*.035,uSonne)*(.42+1.2*pow(sat(dot(-V,uSonne)),2.));o+=c*vec3(1.,.40,.24)*mild(feuer(vP,-ng,vec3(1.)),.25)*vL*.30;}
   /* Glanz: Stirn, Nase und Lippen mehr, Wangen kaum, in Poren keiner */float mitte_=smoothstep(.060,.008,abs(vR.x))*step(1.4,vR.y),lip=smoothstep(2.1,2.9,rot)*mitte_,gz=(.42+.55*mitte_+.6*lip)*(.70+.60*gr)*(1.-.7*po*nah);float ru=mix(mix(.52,.40,gr)-.12*lip,.82,sat(ml));float fr=.028+.972*pow(1.-sat(dot(normalize(V+uSonne),V)),5.);o+=gz*min(SO*sat(dot(n,uSonne))*sh*fr*(ggx(n,V,uSonne,ru+.04)*.62+ggx(n,V,uSonne,.32)*.06)*vA,SO*mix(.07,.018,kl_));vec3 r=reflect(-V,n);float hq=sat(1.+r.y*1.6);o+=mix(uBoden/PI,himmelTief(r,ru*6.),hq*hq)*envBRDF(vec3(.026),ru+.06,nv)*vA*vA*.62*mix(1.,gz,.6);
   vec3 fe_=mild(feuer(vP,n,vec3(1.)),.10);o+=fe_/(1.+.38*fe_.r)*c*.74;if(!(dot(o,o)<1e5&&dot(n,n)<2.)){o=c*.2;n=V;}gl_FragColor=vec4(glut(nebel(o,vP),n,V),1.);}`});
 mHart=material({name:'hart',side:T.DoubleSide,uniforms:{...un,uMatt:{value:0},uLid:{value:0},tHaut:{value:null},uAuge:{value:new T.Vector4(0,0,0,0)}},v:'#define ZU .0030\n#define DICKN normalize(mat3(S)*vec3(R.x,0.,R.z+.02)+1e-5)\n'+kopf+`varying vec3 vM,vW;uniform float uLid;uniform vec3 uBlick;void main(){${teil('q+=N*max(uLid,uBlick.z)*step(.9,farbe.a)*(1.-step(.93,farbe.a))*.0016;vP=q;vN=N;vS=F;vL=0.;vM=normal.xyz;vW=transpose(mat3(S))*(cameraPosition-q);')}if(uTracht>1.5&&uTracht<2.5&&vG>.5&&R.y<1.13)gl_Position=vec4(0.,0.,-2.,1.);}`,
  f:`varying vec3 vP,vN,vR,vS,vF;varying vec4 vC;varying float vA,vL;varying vec3 vM,vW;uniform float uMatt;uniform vec4 uAuge;${LID}${ENTF}${GLUT}${BUMP}void main(){if(uPass>.5){gl_FragColor=vec4(1.);return;}vec3 n=normalize(vN),V=normalize(cameraPosition-vP);vec3 c=entf(vC.rgb*vC.rgb);float m=vC.a,klein=smoothstep(.0009,.0036,length(fwidth(vR)));float sh=schatten(vP,n);vec3 o;if(m>.9){vec3 A=normalize(vF),N0=normalize(vM),W=normalize(vW),u=normalize(cross(vec3(0.,1.,0.),A)),w=cross(A,u);vec3 u0=u,w0=w;A=normalize(A+uBlick.x*u-uBlick.y*w);u=normalize(cross(vec3(0.,1.,0.),A));w=cross(A,u);float mens=1.-step(.93,m),rund=max(step(.97,m),mens),ca=dot(N0,A),pl=mix(mix(.64,.50,rund),.872,mens),ri=mix(mix(.768,.866,rund),.455,mens);vec2 q=vec2(dot(N0,u),dot(N0,w));if(ca>pl){vec3 rf=refract(-W,N0,.75);vec3 hp=N0+rf*(pl-ca)/min(dot(rf,A),-.08);q=vec2(dot(hp,u),dot(hp,w));}q/=ri;float rr=length(q),an=atan(q.y,q.x)*.6366;float fi=texture(uRausch,vec2(an,rr*.10)).a*.5+texture(uRausch,vec2(an*2.,rr*.16+.4)).b*.5;
   c=mix(c,uAuge.rgb,uAuge.w*mens);vec3 ir=c*(.35+1.25*fi)*mix(1.25,.70,smoothstep(.35,.95,rr));ir=mix(ir,ir*vec3(1.2,.8,.5),smoothstep(.62,.45,rr)*rund*.6);float pd=mix(length(max(abs(q)-vec2(.34,.06),0.))-.13,rr-mix(.31+.11*uMatt,.36,mens),rund);ir=mix(vec3(.004,.005,.007),ir,smoothstep(-.02,.045,pd));ir*=smoothstep(1.02,.84,rr)*.92+.08;float ad=texture(uRausch,vec2(an*1.4,rr*.3)).a;vec3 skl=mix(vec3(.10,.065,.048),mix(vec3(.66,.60,.56),vec3(.50,.27,.21),smoothstep(1.35,2.3,rr)*(.20+.6*smoothstep(.55,.75,ad))),mens);vec3 h=mix(ir,skl,smoothstep(.97,1.06,rr));float ob=mix(1.,mix(.30,.52,mens),smoothstep(.0,.42,dot(N0,w0)))*mix(1.,mix(1.,.62,smoothstep(.50,.90,length(N0-A*ca))),mens);
   h=mix(h,ir*.52+skl*.20,smoothstep(.0050,.0120,length(fwidth(vR)))*mens*.85);o=beleuchte(h*ob,mix(mix(.045,.16,klein),mix(.11,.62,klein),mens),vec3(mix(.034,.016*(1.-.85*klein),mens)),n,V,vP,.8*ob+.1,sh)+feuer(vP,V,vec3(1.,.80,.30)*(1.-mens)/* Nachtglanz haben nur Tiere */)*smoothstep(.55,.95,dot(normalize(vS+1e-5),V))*smoothstep(1.,.5,rr)*.45*(1.-.85*uMatt)+uSonneF*pow(sat(dot(reflect(-V,n),uSonne)),900.)*mix(2.2,.9*(1.-klein),mens)*sh;if(LI*mens>.01)o=lid(o,dot(N0,u0),dot(N0,w0),n,V,sh);/* Lichtpunkt: Himmel im Auge */vec3 lp=normalize(V+vec3(0.,.62,0.)+.34*normalize(cross(V,vec3(0.,1.,0.))));o+=mens*(umgebung(vec3(0.,1.,0.))*.55+uSonneF*.10)*pow(sat(dot(reflect(-V,n),lp)),mix(190.,120.,klein))*mix(1.5,.55,klein)*(1.-LI);/* junge Tiere: runde, feuchte Augen */o+=uMatt*(rund-mens)*(mix(vec3(dot(umgebung(vec3(0.,1.,0.)),vec3(.3,.5,.2))),umgebung(vec3(0.,1.,0.)),.22)*.60+uSonneF*.12)*pow(sat(dot(reflect(-V,n),lp)),mix(110.,40.,klein))*mix(2.2,1.3,klein);}else{vec4 k=texture(uRausch,vec2(vR.x*3.+vR.z*2.,vR.y*.7)*1.6);vec4 k2=texture(uRausch,vec2(vR.x+vR.z,vR.y)*7.);if(m<.4&&vF.z>.5){/* Geweih des Hirschs, vF Lage quer und laengs zum Wuchs (geweih5.py): feine Rillen vom Schaft zu den Enden, matter Knochen, Vertiefungen dunkel */float na=sat(1.4-length(fwidth(vR))*230.);vec2 q=vec2(vF.x*.37,vF.y*2.9);vec4 g=texture(uRausch,q*vec2(5.5,1.3)),g2=texture(uRausch,q*vec2(9.5,2.3)+.37);float ri=sat((g.b*.6+g2.a*.4-.5)*1.9+.5),kn=texture(uRausch,q*vec2(6.,5.)).b;c*=mix(.62,1.,vA)*(.72+.38*ri+.18*g.g)*(.90+.20*k.g);n=beule(n,vP,(ri*.0011+kn*.0002)*na);o=beleuchte(c,.60-.10*g.g,vec3(.036),n,V,vP,.25+.65*vA,sh);}else if(m<.4){c*=.62+.65*k.g;n=normalize(n+(k2.rgb-.5)*.5);o=beleuchte(c,.62,vec3(.04),n,V,vP,.8,sh);}else{c*=.80+.35*k.g;c*=mix(vec3(1.),vec3(.72,.60,.45),smoothstep(.55,.8,k.r)*.6);n=normalize(n+(k2.rgb-.5)*.14);o=beleuchte(c,mix(m>.6?.34:.38,.64,uMatt),vec3(.045-.022*uMatt),n,V,vP,1.,sh);}}if(!(dot(o,o)<1e5)){o=c*.2;n=V;}gl_FragColor=vec4(glut(nebel(o,vP),n,V),1.);}`})}
const HAUT={held:'mann1',heldin:'frau1',jaeger:'jaeger',jaegerin:'jaegerin',alter:'alter',aelteste:'aelteste',kind:'kind',faust:'jaeger',haken:'jaeger',flach:'jaeger'},hautMerk={};
export function hautBild(n,klemm){return hautMerk[n]??=hautBild0(n,klemm)}
async function hautBild0(n,klemm){const t=new T.Texture(await bild('assets/'+n));t.flipY=false;t.premultiplyAlpha=false;t.wrapS=t.wrapT=klemm?T.ClampToEdgeWrapping:T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;schaerf(t);t.needsUpdate=true;return einmal(t)}
// Glattes Fell (WERTE.glatt): Rund um die Maehnenwurzeln wird die Decke kurz und dunkel, sonst steht dort ein heller Haarsaum
const GRUND=.045;
function maehnengrund(art){
 const H=art.teile.haar[0],w=H.attributes.position,u=H.attributes.huv,R=new Map,fein=new Set;
 // Hoehe der Halsachse an der Stelle z: Darunter sitzen nur Brust- und Kinnhaare
 const h=art.K.filter(k=>/^hals\d$/.test(k[0])),P=[...h.map(k=>k[2]),h.at(-1)[3]].map(q=>[q[2]/art.s,q[1]/art.s]);
 const achse=z=>{let i=0;while(i<P.length-2&&z>P[i+1][0])i++;const[a,b]=[P[i],P[i+1]];return a[1]+(b[1]-a[1])*Math.min(1,Math.max(0,(z-a[0])/(b[0]-a[0])))};
 const zelle=(x,y,z,g)=>((Math.floor(x/g)+512)*1024+Math.floor(y/g)+512)*1024+Math.floor(z/g)+512;
 let z0=9,z1=-9;
 for(let i=0;i<w.count;i++){
  if(u.getY(i)>.05)continue;
  const x=w.getX(i),y=w.getY(i),z=w.getZ(i);
  if(z<.1||y<achse(z)+.03)continue;
  // eine Wurzel je 8 mm genuegt
  const f=zelle(x,y,z,.008);if(fein.has(f))continue;fein.add(f);
  z0=Math.min(z0,z);z1=Math.max(z1,z);
  const k=zelle(x,y,z,GRUND),L=R.get(k);
  L?L.push([x,y,z]):R.set(k,[[x,y,z]])}
 // auf niedrig steht dieselbe Stufe zweimal in der Liste
 for(const g of new Set(art.teile.haut)){
  const p=g.attributes.position,l=g.attributes.pos4,c=g.attributes.farbe;
  for(let i=0;i<p.count;i++){
   const z=p.getZ(i);if(z<z0-GRUND||z>z1+GRUND)continue;
   const x=p.getX(i),y=p.getY(i);if(Math.abs(x)>.14||y<achse(z))continue;
   let q=GRUND*GRUND;
   for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let e=-1;e<2;e++){
    const L=R.get(zelle(x+a*GRUND,y+b*GRUND,z+e*GRUND,GRUND));
    if(L)for(const r of L)q=Math.min(q,(x-r[0])**2+(y-r[1])**2+(z-r[2])**2)}
   if(q>=GRUND*GRUND)continue;
   const n=T.MathUtils.smoothstep(Math.sqrt(q),.008,GRUND);
   l.setW(i,l.getW(i)*(.3+.7*n));
   c.setXYZ(i,c.getX(i)*(n+(1-n)*.46),c.getY(i)*(n+(1-n)*.42),c.getZ(i)*(n+(1-n)*.40))}}}
// Riesenhirsch, Rentier, Wisent und Mammut sind so gebaut, dass die Hufe 2 bis 6 cm ueber dem Boden enden. Um so viel verlaengert uSohle die Laeufe nach unten, nur im Bild: Knochen, Treffer und Zufallsfolge bleiben
const sohle=art=>{let y=9;for(const k of['haut','hart']){const p=art.teile[k]?.[0]?.attributes.position;if(p)for(let i=0;i<p.count;i++)y=Math.min(y,p.getY(i))}y*=art.s;return y>.012&&y<.09?y:0};
// Die zwoelf Perlen auf jedem Unterarm lagen als schiefer Haken auf dem Aermel und sahen aus wie ein Fragezeichen: Ihre Dreiecke fallen beim Laden weg. In dem Kasten liegt sonst nichts
const PERLEN={alter:1};
function perlenWeg(g,s){const p=g.attributes.position,I=g.index.array,neu=[],im=i=>{const a=Math.abs(p.getX(i)*s),y=p.getY(i)*s,z=p.getZ(i)*s;return a>.2&&a<.25&&y>1.008&&y<1.042&&z>.015&&z<.053};for(let i=0;i<I.length;i+=3)if(!(im(I[i])&&im(I[i+1])&&im(I[i+2])))neu.push(I[i],I[i+1],I[i+2]);if(neu.length<I.length)g.setIndex(new T.BufferAttribute(I.constructor.from(neu),1))}
// Umhang der alten Frau: Sein Saum am Ruecken hing zu neun Zehnteln an einem Oberarm und stand als Spitze ab, sobald der Ellbogen nach hinten ging.
// Jetzt haelt ihn hinten die Brust, zu den Seiten hin zunehmend der Arm darunter. Betrifft nur Ecken hinter dem Aermel (Meter: z unter -.08, Hoehe 1,09 bis 1,50)
function umhang(g,A){const p=g.attributes.position,I=g.attributes.skinIndex.array,W=g.attributes.skinWeight.array,s=A.s,ss=T.MathUtils.smoothstep,arm=A.K.map(k=>/^v[ABCD]/.test(k[0])),br=A.K.findIndex(k=>k[0]==='brust');
 for(let i=0;i<p.count;i++){const y=p.getY(i)*s,z=p.getZ(i)*s;if(z>-.08||y<1.09||y>1.5)continue;const o=i*4;let a=0;for(let j=o;j<o+4;j++)if(arm[I[j]])a+=W[j];if(!a)continue;
  const b=ss(-z,.08,.125)*ss(y,1.09,1.13),soll=a*(1-b)+b*Math.min(a,140*ss(Math.abs(p.getX(i)*s),.05,.24));if(soll>=a)continue;
  let k=-1,rest=255;for(let j=o;j<o+4;j++){if(arm[I[j]])W[j]=Math.floor(W[j]*soll/a);if(I[j]===br&&W[j])k=j}
  if(k<0){k=o;for(let j=o;j<o+4;j++)if(W[j]<W[k])k=j;I[k]=br}
  for(let j=o;j<o+4;j++)if(j!==k)rest-=W[j];W[k]=rest}}
// huv.z: Zufall je Haarbuendel (jedes beginnt mit zwei Punkten an der Wurzel, huv.y 0)
// Haare der Menschen: Buendel an der Wurzel schmal (sonst sitzt das Haar wie eine Peruecke auf der Stirn), am Kopf weniger verschieden hell, einzelne stehen ab
// grenz: Die obersten Haare stehen ueber den Zahlenbereich hinaus. Ohne Grenze sprangen sie ins Negative und hingen als Strich durch den Koerper bis unter den Boden
const grenz=x=>Math.max(-32767,Math.min(32767,x));
function feinhaar(g,A){const p=g.attributes.position.array,n=g.attributes.normal.array,c=g.attributes.farbe.array,u=g.attributes.huv.array,I=g.attributes.skinIndex.array,W=g.attributes.skinWeight.array,ko=A.K.findIndex(k=>k[0]==='kopf'),H=[0,0,0,0],am=i=>{let w=0;for(let j=i;j<i+4;j++)if(I[j]===ko)w+=W[j];return w>150};
 for(let i=0;i<p.length;i+=40)if(am(i)&&!c[i+3]){for(let q=0;q<3;q++)H[q]+=c[i+q];H[3]++}
 const M=H.map(x=>x/(H[3]||1));const S=g.attributes.strich.array,o=[0,0,0];let kopf=0,ab=0,q0=9;const zu=()=>((q0=Math.imul(q0,1664525)+1013904223>>>0)/4294967296-.5)*2;
 for(let i=0;i<p.length;i+=8){const v=u[i+1]/255,z=u[i+2];if(!v){kopf=am(i);ab=kopf&&z%32===7?1:0;const e=kopf&&!c[i+3]?32767/A.s/16129:0,a=zu()*.0060*e,d=zu()*.0065*e*127;/* quer und laengs zum Strich */
   o[0]=(n[i+1]*S[i+2]-n[i+2]*S[i+1])*a+S[i]*d;o[1]=(n[i+2]*S[i]-n[i]*S[i+2])*a+S[i+1]*d;o[2]=(n[i]*S[i+1]-n[i+1]*S[i])*a+S[i+2]*d}
  const b=(v?1:kopf?.30:.45)*(kopf?ab?.30:.86:1),h=ab*v*v*(.010+.022*(z/255))/A.s*32767;
  for(let q=0;q<3;q++){const m=(p[i+q]+p[i+4+q])/2+n[i+q]/127*h+o[q],d=(p[i+q]-p[i+4+q])/2*b;p[i+q]=grenz(m+d);p[i+4+q]=grenz(m-d)}
  if(kopf&&!c[i+3])for(let q=0;q<3;q++)c[i+q]=c[i+4+q]=c[i+q]+(M[q]-c[i+q])*.55}}
// Duenne Stellen am Kopf (Ohren, Nasenfluegel): dort scheint Licht durch. Steht in pos4.w der Haut, 1 = wenige Millimeter dick
function durchlicht(g,s,au){const p=g.attributes.position,n=g.attributes.normal,c=g.attributes.farbe,Z=.007,R=new Map,k=(x,y,z)=>((Math.floor(x/Z)+512)*1024+Math.floor(y/Z)+512)*1024+Math.floor(z/Z)+512,L=[];
 for(let i=0;i<p.count;i++){const y=p.getY(i)*s;const X=Math.abs(p.getX(i)*s);if(y<1.45||c.getW(i)>.5||!(X>.056&&y<au+.030||X<.028&&y<au-.018&&y>au-.052&&p.getZ(i)*s>.085))continue;const q=[i,p.getX(i)*s,y,p.getZ(i)*s,n.getX(i),n.getY(i),n.getZ(i)],h=k(q[1],q[2],q[3]),e=R.get(h);L.push(q);e?e.push(q):R.set(h,[q])}
 for(const[i,x,y,z,a,b,e]of L){let t=.014;for(let X=-2;X<3;X++)for(let Y=-2;Y<3;Y++)for(let W=-2;W<3;W++)for(const q of R.get(k(x+X*Z,y+Y*Z,z+W*Z))||[]){if(a*q[4]+b*q[5]+e*q[6]>-.35)continue;const f=x-q[1],m=y-q[2],o=z-q[3],d=f*a+m*b+o*e;if(d<=.0008||d>=t)continue;if(f*f+m*m+o*o<d*d*1.5)t=d}
  if(t<.014)p.setW(i,Math.min(1,(.014-t)/.010))}}
const karten=u=>{let z=0,s=5;for(let i=0;i<u.length;i+=4){if(!u[i+1]&&(i<4||u[i-3]))z=(s=Math.imul(s,1664525)+1013904223>>>0)>>>24;u[i+2]=z}return u};
// Der nackte Lederrand des Umhangs und der Weste stand am Hals als Zipfel aus dem Fell und stiess ans Kinn: Er sinkt in den Pelz und ist selbst behaart.
// Die Zahnkette lag unter den Haaren, nur einzelne Zaehne stachen heraus: Sie liegt jetzt obenauf, das Fell unter ihr ist flachgedrueckt
const SCHNUR=Array.from({length:41},(_,i)=>{const w=i/20-1;return[.082*Math.sin(w*1.45),1.475-.105*(1-Math.abs(w)**2.2)]});
const anSchnur=(x,y,z)=>{if(z<.03||y<1.33||y>1.5||Math.abs(x)>.1)return 9;let d=9;for(const[a,b]of SCHNUR)d=Math.min(d,Math.hypot(x-a,y-b));return d};
function kragen(A){const s=A.s,q=32767/s,fl=32767/A.fl,ss=T.MathUtils.smoothstep;
 for(const g of new Set(A.teile.haut)){const p=g.attributes.position.array,c=g.attributes.farbe.array;
  for(let i=0;i<p.length;i+=4){const x=p[i]/q,y=p[i+1]/q,z=p[i+2]/q;
   if(y>1.44&&c[i+3]>40){p[i+1]=(1.44+(y-1.44)*.20)*q;c[i]=157;c[i+1]=145;c[i+2]=132;c[i+3]=0;p[i+3]=Math.max(p[i+3],.009*fl)}
   const d=anSchnur(x,y,z);if(d<.026)p[i+3]*=.25+.75*ss(d,.010,.026)}}
 for(const g of new Set(A.teile.haar)){const p=g.attributes.position.array,u=g.attributes.huv.array;let k=1,o=[0,0,0];
  for(let i=0;i<p.length;i+=4){if(!u[i+1]&&(i<4||u[i-3])){o=[p[i],p[i+1],p[i+2]];const d=anSchnur(o[0]/q,o[1]/q,o[2]/q);k=d<.024?.30+.70*ss(d,.006,.024):1}if(k<1)for(let j=0;j<3;j++)p[i+j]=o[j]+(p[i+j]-o[j])*k}}
 for(const g of new Set(A.teile.hart)){const p=g.attributes.position.array;
  for(let i=0;i<p.length;i+=4){const x=p[i]/q,y=p[i+1]/q,z=p[i+2]/q;if(z<.04||y>1.5||Math.abs(x)>.1)continue;const h=.017*ss(y,1.338,1.352),r=Math.hypot(x*.5,z);p[i]+=x*.5/r*h*q;p[i+2]+=z/r*h*q}}}
// Tiere mit wenigen Haarkarten (unter 200000 Punkte) tragen ihr Fell als Schalen; kurze Karten zwischen den Haaren zeigen dort nur ihren dunklen Ansatz.
// huv.w merkt sich, wie kurz eine Karte ist: 1 bis 6 cm, 0 ab 13 cm (Maehne, Schweif, Bart bleiben, wie sie sind)
function kurz(g,s,dicht){if(dicht>=2e5)return;const p=g.attributes.position.array,u=g.attributes.huv.array,n=u.length/4,q=s/32767;let a=0;
 for(let i=1;i<=n;i++){if(i<n&&(u[i*4+1]||!u[i*4-3]))continue;/* Karte von a bis i-1 */const e=(i-1)*4,b=a*4,l=Math.hypot(p[e]-p[b],p[e+1]-p[b+1],p[e+2]-p[b+2])*q,t=Math.min(1,Math.max(0,(l-.06)/.07)),k=Math.round(255*(1-t*t*(3-2*t)));if(k)for(let j=a;j<i;j++)u[j*4+3]=k;a=i}}
// Wildesel: ein paar Dutzend lange dunkle Karten aus Maehne und Schweif stecken in Flanke, Schenkel und Halsseite. Sie schrumpfen auf ihre Wurzel
function streu(g,A){const p=g.attributes.position.array,u=g.attributes.huv.array,f=g.attributes.farbe.array,I=g.attributes.skinIndex.array,W=g.attributes.skinWeight.array,n=u.length/4,q=A.s/32767;let a=0;
 for(let i=1;i<=n;i++){if(i<n&&(u[i*4+1]||!u[i*4-3]))continue;const e=(i-1)*4,b=a*4,x=Math.abs(p[b]*q);if(x>.045&&f[b]+f[b+1]+f[b+2]<252&&Math.hypot(p[e]-p[b],p[e+1]-p[b+1],p[e+2]-p[b+2])*q>.055){let k=0;for(let j=1;j<4;j++)if(W[b+j]>W[b+k])k=j;if(!/^(schw|kopf|ohr)/.test(A.K[I[b+k]][0]))for(let j=a+1;j<i;j++)for(let c=0;c<3;c++)p[j*4+c]=p[b+c]}a=i}}
export async function ladeTier(name){stoffe();tLeder.lade??=hautBild('leder.webp',0).then(t=>tLeder.value=t);const[m,b,hb]=await Promise.all([hole(`assets/tier_${name}.json`,'json'),entpacke(`assets/tier_${name}.bin`),HAUT[name]?hautBild(`haut_${HAUT[name]}.webp`,1):null,tLeder.lade]);let o=0;const de=(n,st)=>{const u=new Uint8Array(b,o,n*st),r=new Uint8Array(n*st);o+=n*st;for(let k=0;k<st;k++){let l=0;for(let i=0;i<n;i++){l=l+u[k*n+i]&255;r[i*st+k]=l}}return r.buffer};
 const art={name,gr:m.gr,s:m.s,fl:m.fl,K:m.knochen,teile:{},haut:hb};for(const t in m.teile)art.teile[t]=m.teile[t].map(([n,ni],l)=>{/* Handys: Die feinste Stufe waere die Haelfte von 360 MB, zu sehen ist sie erst unter etwa 4 m. An ihre Stelle tritt die naechste */if(!l&&Q.name==='niedrig'&&m.teile[t].length>1){o+=n*(t==='haar'||t==='mensch'?32:28)+ni*4;return null}const g=new T.BufferGeometry;const at=(k,A,q,nz)=>{const a=new T.BufferAttribute(A,q,nz);for(const x of k)g.setAttribute(x,a)};at(['position','pos4'],new Int16Array(de(n,8)),4,true);at(['normal','nor4'],new Int8Array(de(n,4)),4,true);at(['farbe'],new Uint8Array(de(n,4)),4,true);at(['strich'],new Int8Array(de(n,4)),4,true);at(['skinIndex'],new Uint8Array(de(n,4)),4,false);at(['skinWeight'],new Uint8Array(de(n,4)),4,true);if(t==='haar')at(['huv'],karten(new Uint8Array(de(n,4))),4,true);if(t==='mensch')at(['uvm'],new Uint16Array(de(n,4)),2,true);const I=new Uint32Array(de(ni,4));if(t==='haut')for(let i=0;i<ni;i+=3){const q=I[i+1];I[i+1]=I[i+2];I[i+2]=q}g.setIndex(new T.BufferAttribute(n<65536?Uint16Array.from(I):I,1));g.boundingSphere=new T.Sphere(new V(0,m.gr*.5,0),m.gr*1.6);return g});
 if(!art.haut&&art.teile.haar?.length)for(const g of art.teile.haar)if(g){kurz(g,m.s,m.teile.haar[0][0]);if(name==='wildesel')streu(g,art)}
 if(art.haut){for(const g of art.teile.haar)if(g)feinhaar(g,art);if(art.teile.mensch?.length>1){/* Hoehe der Augen */const h=art.teile.hart.find(g=>g),c=h.attributes.farbe,q=h.attributes.position;let y=0,n=0;for(let i=0;i<c.count;i++){const w=c.getW(i);if(w>.9&&w<.93){y+=q.getY(i)*art.s;n++}}if(n)for(const g of art.teile.mensch.slice(0,2))if(g)durchlicht(g,art.s,y/n)}}
 for(const L of Object.values(art.teile))L[0]??=L[1];
 if(WERTE[name]?.glatt)maehnengrund(art);if(name==='aelteste')kragen(art);if(name==='aelteste')for(const g of new Set([...art.teile.haut,...art.teile.haar]))umhang(g,art);if(PERLEN[name])for(const g of new Set(art.teile.hart))perlenWeg(g,art.s);
 art.sohle=WERTE[name]&&!WERTE[name].mensch&&!WERTE[name].flosser&&m.knochen.some(k=>k[0]==='hDL')?sohle(art):0;
 ARTEN[name]=art;return art}
// Weste je Modell, wenn niemand etwas anderes sagt: Farbe (Faktor auf Grau .2) und 0 Leder, 1 Fell
const WESTE={held:[.30,.235,.19,1],heldin:[.29,.235,.20,0],jaeger:[.30,.235,.19,1],jaegerin:[.29,.235,.20,0],alter:[.44,.41,.38,1],aelteste:[.27,.20,.17,0],kind:[.38,.31,.26,1]};
// Gangarten: Phasenversatz je Bein (VL,VR,HL,HR), Bodenanteil
// galopp: Raubtiere strecken sich zwischen Hinter- und Vorderbeinen (Schwebe gestreckt und versammelt), Huftiere schweben nur versammelt
const GANG={schritt:{p:[.25,.75,0,.5],b:.62},trab:{p:[0,.5,.5,0],b:.44},galopp:{p:[.70,.58,.12,0],b:.22},sprung:{p:[.62,.50,.10,0],b:.22}};
// Mammuts traben und galoppieren nicht: ihr schneller Gang behaelt die Fussfolge des Schritts
// Anteil, mit dem der Mittelfuss der Neigung des ganzen Beins folgt; Biegen des Rueckens im Galopp je Bauart; Kiefer zu, wo ein Maulspalt im Netz ist
const NEIG={v:.92,h:.78},ZU={wolf:.078,loewe:.074,baer:.028,wildschwein:.027/* gemessen mit v17/werk/maulmass.py */};
// Fellschalen: n Kopien einer Haut. Alle Tiere einer Art teilen sich dasselbe Netz, sonst waechst der Speicher mit jedem Tier
const schalen=(g,n)=>(g.userData.schalen??={})[n]??=(()=>{const G=new T.InstancedBufferGeometry;for(const k in g.attributes)G.setAttribute(k,g.attributes[k]);G.setIndex(g.index);G.instanceCount=n;G.boundingSphere=g.boundingSphere;return G})();
const SCHENKEL=[[.24,.12],[.34,.44],[.14,.14]];// Baer aufrecht: Ober-, Unterschenkel, Mittelfuss dicker um (quer, laengs)
// ruhiges Lauschen: das Ohr dreht sich, bleibt eine Weile und dreht zurueck (-1..1)
const lausch=t=>Math.tanh(4*Math.sin(t)*Math.sin(t*.37+1.3));
// Jungtiere tragen weder Geweih noch Hoerner oder Stosszaehne: grosse harte Stuecke am Kopf fallen weg, Augen, Zaehne und Hufe bleiben
const OHNE=new WeakMap;
function ohneHorn(A,g){let r=OHNE.get(g);if(r)return r;const p=g.attributes.position,si=g.attributes.skinIndex,ix=g.index,n=p.count,va=Array.from({length:n},(_,i)=>i),da=new Map,fi=i=>{while(va[i]!==i)i=va[i]=va[va[i]];return i};
 for(let i=0;i<n;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*A.s*2000)).join();const j=da.get(k);if(j===undefined)da.set(k,i);else va[fi(i)]=fi(j)}
 for(let t=0;t<ix.count;t+=3){const a=fi(ix.getX(t));va[fi(ix.getX(t+1))]=a;va[fi(ix.getX(t+2))]=a}
 const B={};for(let i=0;i<n;i++){const b=B[fi(i)]??=[9,9,9,-9,-9,-9,0,0];[p.getX(i),p.getY(i),p.getZ(i)].forEach((x,q)=>{x*=A.s;b[q]=Math.min(b[q],x);b[q+3]=Math.max(b[q+3],x)});b[6]++;if(!/^[vh][A-D]/.test(A.K[si.getX(i)]?.[0]||''))b[7]++}
 const weg=i=>{const b=B[fi(i)];return b[7]>b[6]*.5&&Math.hypot(b[3]-b[0],b[4]-b[1],b[5]-b[2])>.09*A.gr},I=[];for(let t=0;t<ix.count;t+=3)if(!weg(ix.getX(t)))I.push(ix.getX(t),ix.getX(t+1),ix.getX(t+2));
 r=g.clone();r.setIndex(I);r.boundingSphere=g.boundingSphere;OHNE.set(g,r);return r}
export class Tier{
 constructor(K,art,{fest=0,modell=art,haut=null,haar=null,leder=null,weste=WESTE[modell]}={}){const A=ARTEN[modell];this.A=A;this.art=art;this.wert=WERTE[art]||WERTE.jaeger;this.K=K;this.g=new T.Group;/* ruht: in diesem Bild nicht bewegt, die Knochen stehen schon (figuren.js) */const B={},L=[];this.g.updateMatrixWorld=function(f){if(this.ruht&&!f)return;if(this.matrixAutoUpdate)this.updateMatrix();if(this.matrixWorldNeedsUpdate||f){if(this.parent)this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix);else this.matrixWorld.copy(this.matrix);this.matrixWorldNeedsUpdate=false;f=true}knochen(L);for(const k of this.children)if(!k.isBone)k.updateMatrixWorld(f)};const k0={};for(const[n,e,a,b]of A.K){const j=new T.Bone;j.visible=false;j.name=n;k0[n]={a:new V(...a),b:new V(...b),e};B[n]=j;L.push(j);const p=e?k0[e].a:new V;j.position.copy(k0[n].a).sub(p);(e?B[e]:this.g).add(j)}this.B=B;this.k0=k0;this.L=L;
  this.g.updateMatrixWorld(true);this.uSw={kopf:{value:new V},leib:{value:new V}};this.wu=Array.from({length:4},()=>new T.Vector4(0,0,0,0));this.fe=[0,0,0,0,0];this.fv=[0,0,0,0,0];this.schwach=0;this.sk=new T.Skeleton(L);this.sk.update=function(){if(this.tn===takt.n)return;this.tn=takt.n;hautzug(this)};this.kugel=new T.Sphere(new T.Vector3(0,A.gr*.55,0),A.gr*1.95);const mk=(g,m,lay,ro,inst)=>{const mm=klon(m);if(mm.uniforms.uSwK){mm.uniforms.uSwK=this.uSw.kopf;mm.uniforms.uSwL=this.uSw.leib}mm.uniforms.uLen={value:A.fl};mm.uniforms.uGr={value:A.s};if(A.sohle)mm.uniforms.uSohle={value:new T.Vector2(A.sohle,.42*A.gr)};if(WERTE[modell]?.glatt||WERTE[modell]?.glanz)mm.uniforms.uGlatt={value:WERTE[modell].glatt||WERTE[modell].glanz};if(mm.uniforms.uBuesch)mm.uniforms.uBuesch={value:WERTE[modell]?.buesch??1};if(mm.uniforms.uWunde)mm.uniforms.uWunde={value:this.wu};if(this.wert.mensch)mm.uniforms.uInstA={value:0};if(mm.uniforms.uLeder)mm.uniforms.uLeder={value:A.haut?1:0};if(haar)mm.uniforms.uTonH={value:new T.Vector4(...haar)};if(leder)mm.uniforms.uTonL={value:new T.Color(...leder)};if(weste)mm.uniforms.uWest={value:new T.Vector4(...weste)};if(A.haut&&k0.hAL)mm.uniforms.uBein={value:A.bein??=new V(...['becken','hAL','hAR'].map(n=>A.K.findIndex(k=>k[0]===n)))};if(inst)mm.uniforms.uSchale={value:inst};let G=g;if(inst)G=schalen(g,inst);const M=lagen(new T.SkinnedMesh(G,mm),...lay);M.bind(this.sk,new T.Matrix4);M.bindMode='detached';M.boundingSphere=this.kugel;M.renderOrder=ro;this.g.add(M);return M};
  this.lod=A.teile.haut.map((_,l)=>{const o=[mk(A.teile.haut[l],mHaut,[0,1,3],0),mk(A.teile.hart[l],mHart,[0,1,3],0)];if(A.teile.haar)o.push(mk(A.teile.haar[l],mHaar,[0,3],3));if(A.teile.mensch){const M=mk(A.teile.mensch[l],mMensch,[0,1,3],1);M.material.uniforms.tHaut={value:haut||A.haut};o.push(M)}{const F=[1,.75,.4][l+4-A.teile.haut.length-(A.teile.haut.length<4?0:0)]??0;if(F)o.push(mk(A.teile.haut[l],mSchale,[0],2,Math.max(6,Math.round(Q.fell*F))))}return o});this.setzeLod(0);
  // Lider des Menschen: this.lid.value 0 offen, 1 zu (figuren.js schliesst sie bei Bewusstlosen und Toten)
  if(this.wert.mensch){this.lid={value:0};this.aug={value:new V};for(const M of this.lod.flat()){const u=M.material.uniforms;if(u.uLid){u.uLid=this.lid;u.uBlick=this.aug}if(M.material.name==='hart')u.tHaut={value:haut||A.haut}}}
  if(modell==='baer')for(const M of this.lod.flat())if(/^(haut|schale)$/.test(M.material.name))rachen(A,M.geometry);
  if(modell==='aelteste')for(const M of this.lod.flat()){const u=M.material.uniforms;if(/^(haut|schale)$/.test(M.material.name))futter(M.geometry);if(u.uTonP)u.uTonP={value:new T.Color(...RAHM)};if(u.uTonH?.value.w===9)u.uTonH={value:new T.Vector4(1,1,1,1.41)}}
  this.b=['vL','vR','hL','hR'].map(q=>{const w=q[0],s=q[1],n='ABCD'.split('').map(c=>w+c+s);const J=n.map(x=>k0[x].a.clone());J.push(k0[n[3]].b.clone());const up=k0[n[0]].e;return{w,s,n,J,l:[J[0].distanceTo(J[1]),J[1].distanceTo(J[2]),J[2].distanceTo(J[3])],fu:new V().copy(J[3]),up,off:J[0].clone().sub(k0[up].a),an:new V,ziel:new V,boden:1}});
  this.v=0;this.ph=Math.random();this.t=Math.random()*50;this.kopf={yaw:0,pit:0,z:0,nick:0};this.zuck=0;this.tot=0;this.gw=[1,0,0];this.neig=new T.Quaternion;this.atem=Math.random()*6;this.liegt=0;this.last=new V;this.kr=0;this.pose={};K.S.add(this.g);K.koerper.add(this)}
 // Kasten um den Koerper in seinen eigenen Massen, Mitte und halbe Seiten (kern.js, zeitliche Kantenglaettung). Einmal je Art
 get kasten(){return this.A.kasten??=(()=>{const a=new V(9,9,9),b=new V(-9,-9,-9),v=new V;for(const M of this.lod.at(-1)){const p=M.geometry.attributes.position;for(let i=0;i<p.count;i+=3){v.fromBufferAttribute(p,i).multiplyScalar(this.A.s);a.min(v);b.max(v)}}const m=a.clone().add(b).multiplyScalar(.5),h=b.sub(a).multiplyScalar(.56).addScalar(.06*this.A.gr);return[m.x,m.y,m.z,h.x,h.y,h.z]})()}
 setzeLod(l){l=Math.min(l,this.lod.length-1);if(this.l===l)return;this.l=l;this.lod.forEach((a,i)=>a.forEach(m=>m.visible=i===l))}
 // Schatten werfen oder nicht (Lagen 1 und 2), die uebrigen Lagen bleiben
 schatten(an){if((this.wirft??true)===an)return;this.wirft=an;for(const L of this.lod)for(const m of L){const k=m.userData.lagen??=m.layers.mask;m.layers.mask=an?k:k&~6}}
 weg(){this.K.S.remove(this.g);this.K.koerper.delete(this);/* Stoffe nicht freigeben: sonst uebersetzt der Browser die Programme beim naechsten Tier neu */this.sk.dispose()}
 // fressen 0..1, blick: Richtung (Welt) oder null
 animiere(dt,W,{fressen=0,blick=null,droh=0,ruessel=0,kurve=0}={}){if(this.wert.vogel)return laufvogel(this,dt,W,{fressen,blick,droh,kurve});if(this.wert.flosser&&!this.wert.paddel)return(this.wert.echse?echsengang:flossengang)(this,dt,{blick,droh,kurve});const A=this.A,gr=A.gr,B=this.B,k0=this.k0;this.t+=dt;const v=this.v,w_=this.wert,el=w_.ruessel,mensch=w_.mensch,auf=w_.paddel&&this.fl?.nass?0:this.auf||0,ruh=this.ruhe||0,sitz=this.sitz||0;
  // Geschwindigkeiten in Koerpergroessen
  const fr=Math.abs(v)/Math.sqrt(9.81*gr*.55);const w=[1-T.MathUtils.smoothstep(fr,.42,.62),0,T.MathUtils.smoothstep(fr,1.05,1.35)];if(el)w[2]=0;w[1]=Math.max(0,1-w[0]-w[2]);const f=1-Math.exp(-dt*6);for(let i=0;i<3;i++)this.gw[i]+=(w[i]-this.gw[i])*f;const g=this.gw;
  const kurz=this.kurz||1;/* junge Tiere: kurze Beine, kleine Schritte */const step=gr*kurz*(el?.62:.60)*(g[0]*(el?.80:1)*(.72+.45*Math.min(1,fr/.45))+g[1]*(el?.92:mensch?1.35:1.30)+g[2]*(mensch?1.9+.35*Math.min(1.5,fr-1):w_.raub?(w_.gross?1.34:1.62)+.10*Math.min(1.5,fr-1):1.36+.08*Math.min(1.5,fr-1)));const bod=g[0]*GANG.schritt.b+g[1]*(el?.54:GANG.trab.b)+g[2]*(mensch?.27:GANG.galopp.b);this.ph=(this.ph+dt*v*bod/Math.max(.05,step))%1;if(this.ph<0&&!mensch)this.ph+=1;/* rueckwaerts */
  const geh=Math.min(1,Math.abs(v)/(.25*gr));this.geh=(this.geh??0)+(geh-(this.geh??0))*(1-Math.exp(-dt*7));const G=this.geh;const P=this.ph*Math.PI*2;
  // Rumpf
  const be=B.becken;be.position.copy(k0.becken.a);be.quaternion.identity();const lie=this.liegt;let hub=0,nick=0,roll=0;hub+=G*g[0]*Math.cos(P*2)*.012*gr+G*g[1]*Math.cos(P*2+.6)*(el?.010:.028)*gr+G*g[2]*(mensch?Math.sin(P+2.2)*.055*gr:Math.sin(P+3.07)*(w_.raub?.050:.040)*gr);nick+=mensch?G*g[2]*Math.sin(P+.6)*.10:-G*g[2]*Math.cos(P+.15)*(w_.schwer?.035:.060);roll=G*g[0]*Math.sin(P)*.022;this.atem+=dt*(1.6+v*.35);const at=Math.sin(this.atem)*(.006+(mensch?0:.006*(1-G)));const still=mensch?0:(1-G)*(1-lie)*(1-Math.max(auf,ruh,sitz));const wieg=still*Math.sin(this.t*.31)*(w_.schwer?.5:1);roll+=wieg*.010;be.position.x+=wieg*.010*gr;const sink=this.sink||0,satz=this.satz||0,duck=this.duck||0;hub-=sink+duck*.150*gr*(1-satz);nick+=duck*.05;
  const zz=Math.max(0,this.zuck);this.zuck=Math.max(0,this.zuck-dt*2.2);hub-=zz*.05*gr;nick+=Math.sin(zz*9)*zz*.05;
  const fe=this.fe,fv=this.fv,sch=this.schwach;if(fv[5]!==0){let e=0;const n=Math.max(1,Math.ceil(dt*120)),h=dt/n;for(let q=0;q<n;q++)for(let i=0;i<5;i++){fv[i]+=(-fe[i]*(i===4?70:150)-fv[i]*(i===4?11:13))*h;fe[i]+=fv[i]*h}for(let i=0;i<5;i++)e+=Math.abs(fe[i])+Math.abs(fv[i]);if(e<1e-3)fv[5]=0;be.position.x+=fe[0]*gr;be.position.z+=fe[1]*gr;hub-=Math.max(0,fe[4])*gr;nick+=fe[1]*.6+Math.max(0,fe[4])*.5;roll+=fe[2]}if(sch>0){const w=this.t*(el?2.6:4.6);hub-=sch*gr*(.085+.03*Math.sin(w*1.7));nick+=sch*.10;roll+=sch*(.10*Math.sin(w)+.04*Math.sin(w*2.3+1))}if(this.lahm){this.lh=(this.lh||0)+((this.b[this.lahm-1].boden?1:0)-(this.lh||0))*(1-Math.exp(-dt*14));hub-=this.lh*G*.045*gr;(this.lahm<3)&&(nick+=this.lh*G*.05);roll+=this.lh*G*.05*(this.lahm%2?-1:1)}
  if(auf||ruh||sitz){const[bauch,steiss]=this.tief??=[0,1].map(i=>Math.min(...(this.leib||LEIB[this.art]).filter(e=>!i||e[0]==='becken').map(e=>e[1]-e[4]))-.015);hub+=gr*(.10*auf-Math.max(bauch,steiss)*ruh-steiss*sitz)+(this.wuchs0?this.wuchs0.becken-k0.becken.a.y:0)*Math.max(ruh,sitz);/* welpe() hat das Becken schon um kurze Beine gesenkt */nick-=1.0*auf+.62*sitz+Math.max(0,steiss-bauch)/.72*ruh;be.position.z-=.05*gr*auf;roll*=1-ruh}
  be.position.y+=hub;be.rotation.set(nick,G*g[0]*Math.sin(P)*.03-kurve*.10,roll+kurve*.02*G);const gal=mensch?G*g[2]*Math.sin(P+.9):0,bieg=mensch?0:G*g[2]*Math.cos(P-4.95)*(w_.raub?1.5:w_.schwer||w_.verhalten==='wehrhaft'?.45:.8);be.rotation.x-=bieg*.085;const nk=nick+1.0*auf+.62*sitz;B.lende.rotation.set(bieg*.150-gal*.20-nk*.35-.16*auf-.10*sitz,-kurve*.12,-roll);B.brust.rotation.set(-bieg*.035+gal*.12-nk*.3+at-.12*auf+.12*sitz,-kurve*.12+(fv[5]?fe[3]:0),0);B.brust.scale.set(1+at*1.4,1+at*(mensch?1:.25),1);/* Tiere atmen in die Breite: in der Hoehe gedehnt wuerden die Vorderbeine mitwachsen */
  // Hals/Kopf
  const K=this.kopf;let zy=0,zp=0;if(blick){_a.copy(blick).applyQuaternion(_q.copy(this.g.quaternion).invert());zy=T.MathUtils.clamp(Math.atan2(_a.x,_a.z),-1.35,1.35);zp=T.MathUtils.clamp(-Math.atan2(_a.y,Math.hypot(_a.x,_a.z)),-.5-(this.nacken||0),.5)}else zy=Math.sin(this.t*.23)*.12+kurve*.5;const kf=1-Math.exp(-dt*(blick?5:2.2));K.yaw+=(zy-K.yaw)*kf;K.pit+=(zp-K.pit)*kf;K.nick+=(fressen-K.nick)*(1-Math.exp(-dt*2.4));K.dr=(K.dr||0)+(droh-(K.dr||0))*(1-Math.exp(-dt*4));
  if(mensch&&this.l<2)this.augen(dt,blick?zy-K.yaw:0,blick);
  const D=K.dr*(el?.22:1);const fz=w_.fress;const wi=G*(g[0]*Math.sin(P*2+.8)*.035+g[1]*.0+g[2]*Math.sin(P+1.9)*.07);const vor=G*g[2]*w_.vor;const rf=1-K.nick;
  const wv=K.nick*Math.sin(this.t*1.7)*.05;const hs=sch*(el?.10:.42)+(fv[5]?Math.abs(fe[2])*.5:0);B.hals1.rotation.set(hs+fz[0]*K.nick+wi+vor+K.pit*.25*rf+D*.25+.55*auf+.22*sitz,K.yaw*.30*rf,0);B.hals2.rotation.set(fz[1]*K.nick+wi*.6+vor*.4+K.pit*.3*rf+wv+D*.15+.42*auf+.18*sitz,K.yaw*.35*rf,0);B.kopf.rotation.set(fz[2]*K.nick-wi*1.3-vor*1.3+K.pit*.45*rf+D*w_.drohNick,K.yaw*.35*rf+wv,-K.yaw*.10);
  const maul=K.nick>.6?Math.max(0,Math.sin(this.t*8))*.10:(this.maul||0);B.kiefer.rotation.x=maul*(el?.8:1)-(ZU[this.A.name]||0)*Math.max(0,1-maul*5)*(1-(this.jung||0));const ear=(i)=>Math.max(0,Math.sin(this.t*(.7+i*.23)+i*3)-.93)*7;for(const[s,i]of[['L',0],['R',1]]){const e=B['ohr'+s];if(e){const q=i?-1:1;e.rotation.set(el?0:-.4*K.dr*w_.ohren-.2*G*g[2],el?q*(.12*Math.sin(this.t*1.3+i)+.3*K.dr):q*(ear(i)*.5+still*.22*lausch(this.t*.33+i*4.7)),q*ear(i)*.3-(el?0:q*K.dr*.5))}}
  if(this.art==='baer'&&(auf||this.reckt)){this.reckt=auf;this.aufrecht(auf)}
  const sw=Math.sin(this.t*1.9)*.18+Math.sin(this.t*4.1)*.06;B.schw1.rotation.set(-G*(g[2]*.7+g[1]*.3)*w_.schwanz-.15*K.dr,sw*.6,0);B.schw2.rotation.set(-G*g[2]*(w_.schwanz<0?-.35:.4),sw,0);
  if(el){for(let i=1;i<=5;i++){const q=i/5;B['r'+i].rotation.set(Math.sin(this.t*.9-i*.55)*.07-ruessel*(.42+.10*i)+K.nick*(.12-.30*q),Math.sin(this.t*.63-i*.5)*.10,0)}}
  // Beine mit Bodenhaftung (inverse Kinematik)
  this.g.updateMatrixWorld(true);if(mensch){this.menschBeine(dt,W,G,P,v);if(this.ueber)this.uebergang(dt);return}const inv=_m.copy(this.g.matrixWorld).invert();const ph=(i)=>{let s=0,c=0;[['schritt',0],['trab',1],['galopp',2]].forEach(([n,j])=>{const a=GANG[j===2&&w_.raub?'sprung':j===1&&el?'schritt':n].p[i]*Math.PI*2;s+=Math.sin(a)*g[j];c+=Math.cos(a)*g[j]});return Math.atan2(s,c)/(Math.PI*2)};
  let tief=0;for(let i=0;i<4;i++){const b=this.b[i],q=((this.ph+ph(i))%1+1)%1;const st=q<bod;const J=b.J;const fz0=J[3].z;let dz,dy=0,beug=0;if(st){dz=step*(.5-q/bod)}else{const u=(q-bod)/(1-bod),e=u*u*(3-2*u);dz=step*(-.5+e);dy=Math.sin(Math.PI*Math.pow(u,.8))*gr*kurz*(g[0]*.075+g[1]*.14+g[2]*(b.w==='v'?.24:.20))*(el?.7:1);beug=Math.sin(Math.PI*u)}if(this.lahm===i+1){dz*=.55;if(!st)dy*=1.25}
   _a.set(J[3].x*(1-.25*G*(g[1]+g[2])),J[3].y+dy*G,fz0+dz*G+(b.w==='h'?1:-.4)*G*g[2]*step*.10);_b.copy(_a).applyMatrix4(this.g.matrixWorld);/* Boden unter dem Fuss gegen die Standebene des schon geneigten Koerpers: gegen g.position.y gemessen zaehlte der Hang doppelt */const e5=this.g.matrixWorld.elements[5],gh=W?(W.hoehe(_b.x,_b.z)-_b.y)/e5+_a.y:0;const lift=T.MathUtils.clamp(gh,-.35*gr,.35*gr);b.hb=(b.hb??lift)+(lift-(b.hb??lift))*(1-Math.exp(-dt*(st?32:14)));_a.y+=b.hb*(1-satz);/* Sprung im Bogen: abstossen, strecken, vorn aufkommen */if(satz){const u=this.satzU,ss=T.MathUtils.smoothstep;b.w==='v'?_c.set(J[3].x*.9,J[3].y+gr*(.34-.30*ss(u,.55,.95)),J[3].z+gr*(.10+.42*ss(u,.05,.45)-.10*ss(u,.8,1))):_c.set(J[3].x*.95,J[3].y+gr*(.02+.26*ss(u,.15,.6)),J[3].z+gr*(-.36-.16*ss(u,.0,.3)+.72*ss(u,.45,1)));_a.lerp(_c,satz)}if(lie>0)_a.lerp(b.liegt||J[3],lie);if(auf||ruh||sitz||b.zielW)this.beinziel(b,_a,auf,ruh,sitz);b.boden=st?1:0;b.weltFuss=_b;
   // Schulterblatt: gleitet unter Last nach oben und schwingt mit dem Bein
   if(!this.wuchsF){const A_=B[b.n[0]],vo=b.vo??=new V;b.last=(b.last??1)+((st?1:0)-(b.last??1))*(1-Math.exp(-dt*14));A_.position.sub(vo);b.w==='v'?vo.set(0,(b.last*.011-.004)*gr*G,dz*.055*G):vo.set(0,(b.last*.010-.004)*gr*G,0);A_.position.add(vo)}
   const zf=this.bein(b,_a,beug*G,lie,el,dy*G,auf||ruh||sitz||b.zielW?0:G);if((st||G<.2)&&zf>tief)tief=zf}
  // reicht ein Standbein nicht bis zum Boden, geht der Rumpf weich etwas tiefer, statt dass der Huf schwebt oder rutscht
  this.sink=satz?sink*(1-satz):sink+(Math.min((el?.03:w_.schwer?.055:.085)*gr,sink*.93+tief*1.05)*Math.max(G,still)-sink)*(1-Math.exp(-dt*16));
  if(auf&&this.art==='baer')for(const s of['L','R'])B['vD'+s].rotateX(.95*auf);// die Tatzen haengen aus dem Gelenk
  if(w_.paddel)paddeln(this,dt,{kurve});this.haltung(dt)}
 // Kleine Blickspruenge und Lidschlag des Menschen. Die Augen eilen dem Kopf voraus (vor: was dem Kopf noch fehlt). Eigener Zufall, die Folge von Math.random bleibt
 augen(dt,vor,blick){const a=this.aug.value,e=this.auR??={s:this.ph*1e6|0,b:1+this.ph*3,g:0,x:0,y:0,l:-1},r=()=>((e.s=Math.imul(e.s,1664525)+1013904223>>>0)/4294967296);
  if((e.g-=dt)<0){e.g=blick?.5+1.6*r():.7+2.8*r();const w=blick?.05:.20;e.x=(r()-.5)*2*w;e.y=(r()-.62)*w;if(Math.abs(e.x)>.13&&r()<.25)e.b=0}
  const k=1-Math.exp(-dt*38);a.x+=(T.MathUtils.clamp(e.x+vor*.45,-.30,.30)-a.x)*k;a.y+=(e.y-a.y)*k;
  if((e.b-=dt)<0){e.b=1.8+4.6*r()*r()+(r()<.12?-1.6:0);e.l=0}
  if(e.l>=0){e.l+=dt/.19;a.z=e.l>=1?0:Math.sin(Math.PI*Math.pow(e.l,.7));if(e.l>=1)e.l=-1}}
 // neig: wie weit der Mittelfuss mit dem ganzen Bein mitschwingt (Gang), Rueckgabe: was bis zum Ziel fehlt (m)
 bein(b,ziel,beug,lie,el,frei=9,neig=0){const B=this.B,A_=B[b.n[0]],par=A_.parent;par.updateWorldMatrix(true,false);const gi=_m.copy(this.g.matrixWorld).invert();const H=_b.copy(A_.position).applyMatrix4(par.matrixWorld).applyMatrix4(gi).clone();
  // Mittelfuss-Neigung: beim Schwung einklappen
  const J=b.J,l=b.l;const cv=new V().subVectors(J[2],J[3]).normalize();const kr=this.wert.kralle;let bw=(b.w==='v'?-1:-.75)*beug*(el?.5:1.25);/* Sohlengaenger: Kralle und Ferse kippen nur so weit, wie die Pfote schon in der Luft ist */if(kr&&b.w==='h')bw=Math.max(bw,-frei/.16);if(neig)bw+=neig*(kr?b.w==='h'?0:.45:NEIG[b.w])*(Math.atan2(H.z-ziel.z,H.y-ziel.y)-Math.atan2(J[0].z-J[3].z,J[0].y-J[3].y));const cz=Math.sin(Math.atan2(cv.z,cv.y)+bw),cy=Math.cos(Math.atan2(cv.z,cv.y)+bw);const C=new V(ziel.x+(J[2].x-J[3].x),ziel.y+cy*l[2],ziel.z+cz*l[2]);
  let d=new V().subVectors(C,H),L=d.length();const mx=(l[0]+l[1])*.996;let fehlt=0;if(L>mx){fehlt=(L-mx)*L/Math.max(.3*L,-d.y);C.copy(H).addScaledVector(d,mx/L);d.subVectors(C,H);L=mx}const mi=Math.abs(l[0]-l[1])*1.05;if(L<mi)L=mi;d.normalize();const ca=T.MathUtils.clamp((l[0]*l[0]+L*L-l[1]*l[1])/(2*l[0]*L),-1,1),sa=Math.sqrt(1-ca*ca);const po=new V(0,0,b.w==='v'?-1:1);po.addScaledVector(d,-po.dot(d)).normalize();const E=new V().copy(H).addScaledVector(d,l[0]*ca).addScaledVector(po,l[0]*sa);
  const F=new V().copy(ziel);const cc=new V().subVectors(F,C);if(cc.length()>1e-4)F.copy(C).addScaledVector(cc.normalize(),l[2]);const seg=[[H,E,J[0],J[1]],[E,C,J[1],J[2]],[C,F,J[2],J[3]]];let pq=new T.Quaternion;par.getWorldQuaternion(pq);const gq=this.g.quaternion.clone().invert();pq.premultiply(gq);
  for(let i=0;i<3;i++){const[p,q,p0,q0]=seg[i];_c.subVectors(q0,p0).normalize();_d.subVectors(q,p).normalize();const w=new T.Quaternion().setFromUnitVectors(_c,_d);const bn=B[b.n[i]];bn.quaternion.copy(pq).invert().multiply(w);pq=w}
  let fk=beug*(b.w==='v'?.9:.7)*(el?.3:1);if(kr)fk=Math.min(fk,Math.asin(Math.min(1,frei/(J[4].z-J[3].z+kr))));const w=new T.Quaternion().setFromAxisAngle(X,fk);const neu=w;B[b.n[3]].quaternion.copy(pq).invert().multiply(neu);return fehlt}
 // Der Baer auf den Hinterbeinen (a 0..1), zusaetzlich zur allgemeinen Haltung: tief auf kurzen, gebeugten Beinen, das Becken steil,
 // der Ruecken rund nach vorn, der Bauch schwer, der Hals vorgestreckt. Der Blick bleibt, wo er war: die Winkel heben sich auf
 aufrecht(a){
  const B=this.B,gr=this.A.gr,w=1+.05*Math.sin(this.t*1.3)*a;
  B.becken.position.y-=.17*gr*a;B.becken.position.z-=.01*gr*a;B.becken.rotation.x-=.34*a;
  B.lende.rotation.x+=.22*a;B.brust.rotation.x+=.36*a*w;B.hals1.rotation.x-=.14*a;B.hals2.rotation.x-=.10*a;
  const x=1+.26*a,y=1+.20*a,l=1+.20*a;B.lende.scale.set(x,y,l);B.brust.scale.x/=x;B.brust.scale.y/=y;B.brust.scale.z/=l;
  // die Schenkel tragen das Gewicht: dick bis zum Knie, zur Tatze hin schlanker. Die Gelenke bleiben, wo sie sind, sonst stimmt bein() nicht
  const k=this.k0;for(const s of['L','R']){let px=1,pz=1,e=null;for(const[i,n]of['hA','hB','hC','hD'].entries()){const b=B[n+s],q=SCHENKEL[i]||[0,0],x=1+q[0]*a,z=1+q[1]*a;
   if(e){b.position.subVectors(k[n+s].a,k[e].a);b.position.x/=px;b.position.z/=pz}b.scale.set(x/px,1,z/pz);px=x;pz=z;e=n+s}}}
 haltung(dt){}
 // Beine ausserhalb des Gangs (Raum der Figur). auf: Vorderbeine haengen vor der Brust; ruh: Liegen; sitz: Sitzen auf den Keulen;
 // b.zielW mit b.hieb (Schulterhoehen, ab Schulter): freies Ziel, zum Beispiel ein Prankenhieb
 beinziel(b,z,auf,ruh,sitz){
  const gr=this.A.gr,J=b.J,s=b.s==='L'?1:-1;
  if(b.w==='h'){
   if(ruh)z.lerp(_c.set(J[3].x*1.7,J[3].y,J[3].z+.24*gr),ruh);
   if(sitz)z.lerp(_c.set(J[3].x*1.35,J[3].y,J[3].z+.17*gr),sitz);
   if(auf&&this.art==='baer'){z.x+=J[3].x*.50*auf;z.z+=.09*gr*auf}
   return}
  if(ruh)z.lerp(_c.set(J[3].x*1.1,J[3].y,J[3].z+.24*gr),ruh);
  if(sitz)z.lerp(_c.set(J[3].x*.95,J[3].y,J[3].z-.10*gr),sitz);
  if(!auf&&!b.zielW)return;
  const a=this.B[b.n[0]];a.parent.updateWorldMatrix(true,false);
  const H=_d.copy(a.position).applyMatrix4(a.parent.matrixWorld).applyMatrix4(_m.copy(this.g.matrixWorld).invert());
  if(auf)z.lerp(_c.set(H.x+s*.02*gr,H.y-(.36-.03*Math.sin(this.t*1.9+s))*gr,H.z+.25*gr),auf);
  if(auf&&this.art==='baer'){z.x+=s*.045*gr*auf;z.y-=.045*gr*auf;z.z-=.03*gr*auf}
  if(b.zielW)z.lerp(_c.set(H.x+b.hieb.x*gr,H.y+b.hieb.y*gr,H.z+b.hieb.z*gr),b.zielW)}
 // Jungtier: alles kleiner, Kopf und Pfoten im Verhaeltnis groesser, Schnauze und Rute kuerzer, Laeufe dicker. Die Laenge der
 // Beinknochen bleibt, weil bein() mit der Ruhelage rechnet. f=1 mit lauter Einsen ist das erwachsene Tier.
 // Jungtier (unwetter.js jungtiere, mittiere.js): f Groesse gegen die Alten
 kalb(f){this.wuchs(f,{kopf:1.2,schnauze:.86,pfote:1,bein:1.1,rute:.75,ohr:1.1});this.kurz=f;if(this.jg)return;this.jg=1;for(const M of this.lod.flat())if(M.material.name==='hart'&&M.geometry.index)M.geometry=ohneHorn(this.A,M.geometry)}
 wuchs(f,{kopf=1.6,schnauze=.8,pfote=1.25,bein=1.25,rute=.6,ohr=1}={}){
  const B=this.B;this.g.scale.setScalar(f);this.wuchsF=1;B.kopf.scale.set(kopf,kopf,kopf*schnauze);B.schw1.scale.setScalar(rute);
  for(const s of['L','R']){B['vB'+s].scale.set(bein,1,bein);B['hB'+s].scale.set(bein,1,bein);B['vD'+s].scale.setScalar(pfote);B['hD'+s].scale.setScalar(pfote);B['ohr'+s]?.scale.setScalar(ohr)}}
 // Zweibeiner: Gang plus Haltung (pose: Knochen -> [x,y,z])
 menschBeine(dt,W,G,P,v){const B=this.B,gr=this.A.gr,lauf=T.MathUtils.smoothstep(Math.abs(v),2.2,4.5),zu=this.fv[5]?this.fe:null;const ho=(this.hocke||0)+(zu?Math.max(0,zu[4])*3:0);const S=Math.sin,po=this.pose;const f=1-Math.exp(-dt*(this.posenTempo||9));this.pw??={};const setz=(n,x,y=0,z=0)=>{const p=po[n],w=this.pw[n]??=[0,0,0,0];const k=p?1:0;w[3]+=(k-w[3])*f;if(p)for(let i=0;i<3;i++)w[i]+=(p[i]-w[i])*f;const m=w[3];B[n].rotation.set(x*(1-m)+w[0]*m,y*(1-m)+w[1]*m,z*(1-m)+w[2]*m)};
  const am=.42+.33*lauf,kn=.7+.75*lauf;for(const[s,o]of[['L',0],['R',Math.PI]]){const a=P+o;const vor=S(a)*am*G,sw=Math.max(0,S(a+1.35));setz('hA'+s,-vor-ho*1.25-.10*lauf*G,0,0);setz('hB'+s,sw*kn*G+.06+ho*1.75,0,0);setz('hC'+s,-(sw*.35-.1)*G-ho*.5+vor*.35,0,0);setz('vA'+s,S(a)*am*.8*G-.05+.12*lauf*G,0,(s==='L'?1:-1)*.10);setz('vB'+s,-.28-.95*lauf*G-.2*G,0,0);setz('vC'+s,0,0,0)}
  setz('lende',.03*G+.16*lauf*G+ho*.42,S(P)*.05*G,0);setz('brust',.03+.05*lauf*G+ho*.2,-S(P)*.10*G,0);if(po.kopf)setz('kopf',0,0,0);
  const h=G*(-.030-.05*lauf*Math.abs(S(P+.4))+.03*Math.abs(S(P)))-ho*.46;{const z=this.sitzH!=null?1:0;this.sitzW=(this.sitzW||0)+(z-(this.sitzW||0))*(1-Math.exp(-dt*(this.sitzT||4)));if(z)this.sitzL=this.sitzL===undefined||this.sitzW<.05?this.sitzH:this.sitzL+(this.sitzH-this.sitzL)*(1-Math.exp(-dt*4));if(this.sitzW<.002)this.sitzL=undefined}const w=this.sitzL==null?0:this.sitzW,y0=this.k0.becken.a.y+h*gr;B.becken.position.y=w>.002?y0+(this.sitzL-y0)*w:y0;{const p=po.becken||[0,0,0],q=this.bk??=[0,0,0];for(let i=0;i<3;i++)q[i]+=((p[i]||0)-q[i])*f;B.becken.rotation.set(q[0],S(P)*.08*G+q[1],S(P)*.03*G+q[2])}if(zu){B.lende.rotation.x+=zu[1]*4.5;B.lende.rotation.z-=zu[0]*4.5;B.brust.rotation.y+=zu[3]*2;B.brust.rotation.x+=zu[1]*2.5;B.kopf.rotation.x-=zu[1]*4;B.kopf.rotation.z+=zu[0]*3;const e=Math.max(0,zu[4]);for(const s of['L','R']){B['vA'+s].rotation.x-=e*4.5;B['vB'+s].rotation.x-=e*9}}if(this.fuss||this.fussW)this.stand(dt,W);if(this.hand){this.g.updateMatrixWorld(true);for(const s of['L','R']){const z=this.hand[s],w=this.hw??={L:0,R:0};w[s]+=((z?1:0)-w[s])*(1-Math.exp(-dt*(this.handT||7)));if(z)this.aufRock((this.hz??={L:new V,R:new V})[s].copy(z));if(w[s]>.004&&this.hz)this.arm(s,this.hz[s],w[s])}}}
 // Fester Stand: t.fuss {L,R} sind Fussstellen im Wurzelraum (y ueber dem Boden), t.vor schiebt das Becken nach vorn, t.ver [seitlich,hoch,vor] verlagert es bei der Arbeit
 stand(dt,W){
  const B=this.B,k0=this.k0,be=B.becken,g=this.g,w=this.fussW=(this.fussW||0)+((this.fuss?1:0)-(this.fussW||0))*(1-Math.exp(-dt*14));
  if(!this.fuss&&w<.004){this.fussW=0;return}
  const F=this.fz??={L:new V,R:new V},D=this.fd??={L:new V,R:new V},S=this.fs??={L:new V,R:new V};
  if(this.fuss){F.L.copy(this.fuss.L);F.R.copy(this.fuss.R);this.vor0=this.vor||0;const q=this.ver,v=this.ver0??=[0,0,0];for(let i=0;i<3;i++)v[i]=q?q[i]:0}
  const l1=k0.hAL.a.distanceTo(k0.hBL.a),l2=k0.hBL.a.distanceTo(k0.hCL.a),m=(l1+l2)*.992,cy=Math.cos(g.rotation.y),sy=Math.sin(g.rotation.y),gr=g.scale.x;
  let tief=0;be.position.z+=this.vor0*w;{const v=this.ver0;be.position.x+=v[0]*w;be.position.y+=v[1]*w;be.position.z+=v[2]*w}
  for(const s of['L','R']){
   const f=F[s],h=this.fussFrei?0:(W.hoehe(g.position.x+(f.x*cy+f.z*sy)*gr,g.position.z+(f.z*cy-f.x*sy)*gr)-g.position.y)/gr;
   S[s].subVectors(k0['hA'+s].a,k0.becken.a).applyQuaternion(be.quaternion).add(be.position);
   D[s].set(f.x,f.y+k0.hCL.a.y+T.MathUtils.clamp(h,-.3,.3),f.z).sub(S[s]);
   tief=Math.max(tief,-D[s].y-Math.sqrt(Math.max(.01,m*m-D[s].x**2-D[s].z**2)))}
  be.position.y-=tief*w;
  const a0=k0.hAL.a,b0=k0.hBL.a,c0=k0.hCL.a,th=Math.atan2(b0.z-a0.z,a0.y-b0.y),sh=Math.atan2(c0.z-b0.z,b0.y-c0.y),bx=be.rotation.x,by=be.rotation.y;
  for(const s of['L','R']){
   const d=D[s];d.y+=tief;d.applyQuaternion(_q.copy(be.quaternion).invert());
   const L=T.MathUtils.clamp(d.length(),.2,m),a=Math.acos(T.MathUtils.clamp((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1)),k=Math.PI-Math.acos(T.MathUtils.clamp((l1*l1+l2*l2-L*L)/(2*l1*l2),-1,1));
   const x=-(Math.atan2(d.z,-d.y)+a)+th,kn=k+sh-th;
   for(const[n,rx,ry,rz]of[['hA',x,0,Math.atan2(d.x,Math.hypot(d.y,d.z))],['hB',kn,0,0],['hC',-(x+kn+bx)-(this.fussKipp||0),-by*.8,0]])B[n+s].quaternion.slerp(_q.setFromEuler(_eu.set(rx,ry,rz)),w)}}
 // Arm ueber zwei Gelenke zu einem Ziel (Wurzelraum der Figur); der Ellbogen zeigt nach unten aussen
 // Haende im Schoss liegen auf dem Rock, nicht darunter: Abstand der Handflaeche zur Achse des Oberschenkels
 aufRock(z){if(this.sitzL==null||!this.wert.mensch||!this.k0.hAL)return;const M=(this._mi??=new T.Matrix4).copy(this.g.matrixWorld).invert();let h=0;
  for(const s of['L','R']){const a=(this._z1??=new V).setFromMatrixPosition(this.B['hA'+s].matrixWorld).applyMatrix4(M),b=(this._z2??=new V).setFromMatrixPosition(this.B['hB'+s].matrixWorld).applyMatrix4(M).sub(a),l=b.x*b.x+b.z*b.z;if(l<.04)continue;
   const u=((z.x-a.x)*b.x+(z.z-a.z)*b.z)/l;if(u<.1||u>1.1)continue;const q=Math.abs((z.x-a.x)*b.z-(z.z-a.z)*b.x)/Math.sqrt(l);if(q<.17)h=Math.max(h,(a.y+b.y*u+Math.sqrt(.0306-q*q)-z.y)*Math.min(1,(1.1-u)*6))}
  if(h>0&&h<.2)z.y+=h*(this.sitzW||0)}
 arm(s,ziel,w){const B=this.B,k0=this.k0,A='vA'+s,E='vB'+s,ein=B[A].parent;const M=(this._mi??=new T.Matrix4).copy(ein.matrixWorld).invert().multiply(this.g.matrixWorld);const t=(this._z1??=new V).copy(ziel).applyMatrix4(M),S=B[A].position;const u0=(this._z2??=new V).subVectors(k0[A].b,k0[A].a),f0=(this._z3??=new V).subVectors(k0[E].b,k0[E].a);const l1=u0.length(),l2=f0.length()+.075;u0.normalize();f0.normalize();const d=(this._z4??=new V).subVectors(t,S);let L=d.length();d.divideScalar(L);L=Math.min(L,(l1+l2)*.995);const pol=(this._z5??=new V).set(s==='L'?.55:-.55,-.75,-.45);if(this.pol?.[s])pol.copy(this.pol[s]);pol.addScaledVector(d,-pol.dot(d)).normalize();const c=T.MathUtils.clamp((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1),q=Math.sqrt(1-c*c);const u=(this._z6??=new V).copy(d).multiplyScalar(c).addScaledVector(pol,q).normalize();const e=(this._z7??=new V).copy(S).addScaledVector(u,l1),z=(this._z8??=new V).copy(S).addScaledVector(d,L).sub(e).normalize();
  const rah=(r,p,o)=>{const x=(this._r1??=new V).copy(r),y=(this._r2??=new V).copy(p).addScaledVector(x,-p.dot(x)).normalize(),n=(this._r3??=new V).crossVectors(x,y);return o.setFromRotationMatrix((this._rm??=new T.Matrix4).makeBasis(x,y,n))};const hin=(this._r4??=new V).set(0,0,-1);const q0=this._q0??=new T.Quaternion,q1=this._q1??=new T.Quaternion;rah(u0,hin,q0).invert();rah(u,pol,q1).multiply(q0);B[A].quaternion.slerp(q1,w);const iv=(this._q2??=new T.Quaternion).copy(q1).invert();z.applyQuaternion(iv);const p2=(this._z9??=new V).copy(pol).applyQuaternion(iv);rah(f0,hin,q0).invert();rah(z,p2,q1).multiply(q0);B[E].quaternion.slerp(q1,w)}
 // Lage der Knochen merken; danach geht animiere in dauer Sekunden weich von ihr in die gerechnete Haltung ueber
 merkeLage(dauer=1.4){this.ueber={t:0,dauer,q:this.L.map(b=>b.quaternion.clone()),p:this.B.becken.position.clone()}}
 uebergang(dt){const u=this.ueber,k=T.MathUtils.smoothstep(u.t+=dt,0,u.dauer);if(k>=1){this.ueber=null;return}this.L.forEach((b,i)=>b.quaternion.copy(_q.copy(u.q[i]).slerp(b.quaternion,k)));const p=this.B.becken.position;p.copy(_a.copy(u.p).lerp(p,k))}
 // Ruck durch einen Treffer: d Weltrichtung, k Staerke 0..1, vorn: Treffer vor dem Schwerpunkt
 ruck(d,k,vorn=1){_a.copy(d).applyQuaternion(_q.copy(this.g.quaternion).invert());const f=this.fv;f[0]+=_a.x*k*.95;f[1]+=_a.z*k*.95;f[2]+=-_a.x*k*2.2;f[3]+=_a.x*k*2.4*(vorn?1:-1);f[4]+=k*1.0;f[5]=1}
 // Wunde merken: Weltpunkt p am Knochen kn, Radius r in m; gibt den Punkt in Ruhelage zurueck
 wunde(p,kn,r){const q=new V().copy(p).applyMatrix4(_m.copy(this.B[kn].matrixWorld).invert()).add(this.k0[kn].a);let i=this.wu.findIndex(w=>w.w<=0);if(i<0)i=1+Math.floor(Math.random()*3);this.wu[i].set(q.x,q.y,q.z,r*.3);(this.wz??=[])[i]=r;return{kn,q}}
 wundeWelt(w,o=new V){return o.copy(w.q).sub(this.k0[w.kn].a).applyMatrix4(this.B[w.kn].matrixWorld)}
 bluten(dt){if(this.wz)this.wu.forEach((w,i)=>{if(w.w>0&&w.w<this.wz[i])w.w+=(this.wz[i]-w.w)*(1-Math.exp(-dt*.9))})}
 // Sterben: Umfallen auf die Seite (nur noch fuer Menschen; Tiere: sturz.js)
 falle(dt,W){this.tot+=dt;const t=Math.min(1,this.tot/1.25),e=t*t*(3-2*t);const s=this.seite||(this.seite=Math.random()<.5?-1:1);const B=this.B,gr=this.A.gr;const Kn=Math.min(1,this.tot/.5);
  this.bq??=this.g.quaternion.clone();const N=W.normale(this.g.position.x,this.g.position.z,_a);const auf=new T.Quaternion().setFromUnitVectors(Y,N);const yaw=new T.Euler().setFromQuaternion(this.bq,'YXZ').y;const br=this.k0.brust.a.y;const e2=Math.min(1,e*1.0);const wob=t>=1?Math.exp(-(this.tot-1.25)*7)*Math.sin((this.tot-1.25)*24)*.04:0;this.g.quaternion.copy(auf).multiply(_q.setFromAxisAngle(Y,yaw)).multiply(_q2.setFromAxisAngle(Z,s*(e2*1.50+wob)));
  const breite=this.wert.breit*gr;const gh=W.hoehe(this.g.position.x,this.g.position.z);this.g.position.y=gh+Math.sin(e2*1.5)*breite*.82;
  const f=1-Math.exp(-dt*5);const zu=(n,x,y,z)=>{const b=B[n];if(b){b.rotation.x+=(x-b.rotation.x)*f;b.rotation.y+=(y-b.rotation.y)*f;b.rotation.z+=(z-b.rotation.z)*f}};if(this.tot<dt*1.5)for(const b of this.L)b.rotation.setFromQuaternion(b.quaternion);zu('hals1',.15,0,-s*.10);zu('hals2',.25,0,-s*.14);zu('kopf',.1,0,-s*.12);zu('kiefer',.16,0,0);for(const[i,S]of[[0,'L'],[1,'R']]){const o=(S==='L'?1:-1)*s;zu('vA'+S,.25+i*.12,0,-s*.10*(o<0?-1.6:1));zu('vB'+S,-.35-i*.2,0,0);zu('vC'+S,.45,0,0);zu('hA'+S,-.2+i*.1,0,-s*.08*(o<0?-1.6:1));zu('hB'+S,.25,0,0);zu('hC'+S,-.2+i*.15,0,0)}
  if(this.wert.ruessel)for(let i=1;i<=5;i++)zu('r'+i,.10,0,s*.18);this.g.updateMatrixWorld(true)}
 // Strecke a->b (Welt) gegen Koerper: {t,zone,knochen}
 /* innen: Lief das Tier dem Geschoss entgegen, steckt die Spitze schon im Rumpf, bevor sie eintritt. Auch das ist ein Treffer */
 treffer(a,b,innen=0){const gr=this.A.gr,gk=gr*(this.wuchsF?this.g.scale.y:1),me=this.wert.mensch;let best=null;const c=this.g.position;_c.subVectors(b,a);const L2=_c.lengthSq()||1e-9;const tt=T.MathUtils.clamp(_d.subVectors(c,a).dot(_c)/L2,0,1);if(_d.copy(a).addScaledVector(_c,tt).distanceTo(c)>gr*2.2)return null;const P=new V,D=new V,m=new T.Matrix4;const nim=(t,zone,k)=>{if(t!==null&&t>=0&&t<=1&&(!best||t<best.t))best={t,zone,k}};
  for(const[k,y,z,rx,ry,rz]of this.leib||LEIB[this.art]){m.copy(this.B[k].matrixWorld).invert();P.copy(a).applyMatrix4(m).add(this.k0[k].a);D.copy(b).applyMatrix4(m).add(this.k0[k].a).sub(P);P.y-=y*gr;P.z-=z*gr;const s=[1/(rx*gr),1/(ry*gr),1/(rz*gr)];P.set(P.x*s[0],P.y*s[1],P.z*s[2]);const d=new V(D.x*s[0],D.y*s[1],D.z*s[2]);const A=d.dot(d),B_=P.dot(d),C=P.dot(P)-1,q=B_*B_-A*C;if(q>0){let t=(-B_-Math.sqrt(q))/A;if(innen&&C<0&&t<0)t=0;let zone=k==='brust'?(ry<.18||me&&D.z>0?'Rücken':'Brust'):k==='lende'||me?'Bauch':k==='kopf'?'Kopf':'Keule';if(k==='brust'&&ry>=.18){const H=new V(0,(y-ry*.18)*gr,(z+rz*.18)*gr);const p0=new V().copy(P).set(P.x/s[0],P.y/s[1]+y*gr,P.z/s[2]+z*gr);const n=D.clone().normalize();const w=H.clone().sub(p0);const l=w.dot(n);if(w.addScaledVector(n,-l).length()<ry*(me?.34:.62)*gr)zone='Herz'}nim(t<0&&t>-.02?0:t,zone,k)}}
  const kap=(k,r,zone)=>{this.punkt(k,P,0);this.punkt(k,D,1);const e=strecken(a,b,P,D);if(e.d<r*gk)nim(Math.max(0,e.s-Math.sqrt(Math.max(0,r*r*gk*gk-e.d*e.d))/Math.sqrt(L2)),zone,k)};const h=this.halsr||HALS[this.art];kap('hals1',h[0],'Hals');kap('hals2',h[1],'Hals');kap('kopf',h[2],'Kopf');for(const s of['L','R'])for(const w of['v','h'])for(const x of['A','B','C'])kap(w+x+s,h[3]*(x==='A'?1.5:1),me&&w==='v'?'Arm':'Bein');return best}
 punkt(n,o=new V,t=0){const k=this.k0[n];o.copy(k.b).sub(k.a).multiplyScalar(t);return o.applyMatrix4(this.B[n].matrixWorld)}
}

export function strecken(p1,q1,p2,q2){const d1=new V().subVectors(q1,p1),d2=new V().subVectors(q2,p2),r=new V().subVectors(p1,p2);const a=d1.dot(d1)+1e-12,e=d2.dot(d2)+1e-12,f=d2.dot(r),c=d1.dot(r),b=d1.dot(d2),n=a*e-b*b;let s=n>1e-9?T.MathUtils.clamp((b*f-c*e)/n,0,1):0;let t=(b*s+f)/e;if(t<0){t=0;s=T.MathUtils.clamp(-c/a,0,1)}else if(t>1){t=1;s=T.MathUtils.clamp((b-c)/a,0,1)}return{s,t,d:p1.clone().addScaledVector(d1,s).distanceTo(p2.clone().addScaledVector(d2,t))}}
// Einzelnes Glied (Hand mit Aermel) fuer die Ich-Ansicht
// Haut, Leder und Pelz der Haende in der Ich-Ansicht (gestalt.js); gilt auch fuer Glieder, die erst spaeter entstehen
export const GLIEDER=new Set;let handfarbe=null;
const faerbeGlied=g=>{const f=handfarbe;if(f)for(const M of g.M){const u=M.material.uniforms;if(u.uTonS)u.uTonS={value:new T.Color(...f.ton)};if(u.uTonP)u.uTonP={value:new T.Color(...f.pelz)};if(u.uTonL){const b=g.uL??=u.uTonL.value;u.uTonL={value:new T.Color(b.r*f.leder[0],b.g*f.leder[1],b.b*f.leder[2])}}}};
export function faerbe(f){handfarbe=f;for(const g of GLIEDER)faerbeGlied(g)}
export class Glied{constructor(K,art,spiegel=1){const A=ARTEN[art];this.o=new T.Object3D;const j=new T.Bone;j.visible=false;this.g=new T.Group;this.g.scale.x=spiegel;this.g.add(j);this.o.add(this.g);j.position.fromArray(A.K[0][2]);this.o.updateMatrixWorld(true);const L=[j],k1=A.K[1];if(k1){const u=this.arm=new T.Bone;u.visible=false;j.add(u);u.position.fromArray(k1[2]).sub(j.position);this.hg=new T.Vector3().fromArray(k1[2]);this.ri=new T.Vector3().fromArray(k1[3]).sub(this.hg).normalize();L.push(u)}const sk=new T.Skeleton(L);this.M=[];const mk=(g,m,n)=>{const mm=klon(m);mm.uniforms.uLen={value:A.fl};mm.uniforms.uGr={value:A.s};mm.uniforms.uInstA={value:0};let G=g;if(n){mm.uniforms.uSchale={value:n};G=schalen(g,n)}if(mm.uniforms.uLeder)mm.uniforms.uLeder={value:A.haut?1:0};if(mm.uniforms.uTonL&&A.haut)mm.uniforms.uTonL={value:new T.Color(.46,.545,.57)};if(mm.uniforms.tHaut)mm.uniforms.tHaut={value:A.haut};const M=lagen(new T.SkinnedMesh(G,mm),0);M.bind(sk,new T.Matrix4);M.bindMode='detached';M.frustumCulled=false;this.g.add(M);this.M.push(M)};const s=this.g.scale.x;this.g.scale.x=1;this.o.updateMatrixWorld(true);sk.calculateInverses();mk(A.teile.haut[0],mHaut);if(A.teile.haar)mk(A.teile.haar[0],mHaar);if(A.teile.mensch)mk(A.teile.mensch[0],mMensch);if(A.teile.hart)mk(A.teile.hart[0],mHart);this.g.scale.x=s;GLIEDER.add(this);faerbeGlied(this)}
 // Unterarm zum Ellbogen e ausrichten (Koordinaten des Elternteils von eltern)
 ellbogen(eltern,e,max=1.25){if(!this.arm)return;eltern.updateMatrix();this.o.updateMatrix();this.g.updateMatrix();const m=GM.copy(eltern.matrix).multiply(this.o.matrix).multiply(this.g.matrix).invert();const d=GV.copy(e).applyMatrix4(m).sub(this.hg).normalize();GQ.setFromUnitVectors(this.ri,d);const w=2*Math.acos(Math.min(1,Math.abs(GQ.w)));this.arm.quaternion.identity();this.arm.quaternion.slerp(GQ,w>max?max/w:1)}}
const GM=new T.Matrix4,GV=new T.Vector3,GQ=new T.Quaternion;
