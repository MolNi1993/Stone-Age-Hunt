// Berechneter Himmel: Sonnenlicht laeuft durch eine Lufthuelle aus Luftteilchen (blau), Dunst (weiss, um die Sonne hell) und Ozon (nimmt Gelb, darum bleibt die Daemmerung oben blau).
// Zwei kleine Tabellen, einmal beim Start: wie viel Luft auf einem Weg liegt (LAUF) und wie viel mehrfach gestreutes Licht dazukommt (MEHR). Daraus entsteht je Sonnenstand
// ein Himmelsbild in derselben Einteilung wie die Fotohimmel (himmel.js), das deren Platz einnimmt. Dieselbe Rechnung laeuft grob auch hier in JS, fuer Umgebungslicht und Sonnenfarbe.
import {T,U,Q} from './kern.js';
const RB=6360,RO=6460,HR=8,HM=1.2,BR=[8.67e-3,14.06e-3,27.7e-3],BM=[3.42e-3,4.0e-3,4.98e-3]/* feiner Dunst streut Blau staerker, darum wird die tiefe Sonne rot */,BMA=.9e-3,BO=[2.60e-3,1.71e-3,.17e-3];// je Kilometer, fuer 615, 545 und 460 nm (mit den ueblichen 680/550/440 nm wird die Daemmerung lila)
const TW=128,TH=48,MW=96,MH=16/* MEHR steht als Logarithmus da: das Licht faellt nach Sonnenuntergang um Zehnerpotenzen, geradlinig abgelesen sprang der Himmel an jeder Stuetzstelle */,kl=(x,a,b)=>x<a?a:x>b?b:x,ozon=h=>Math.max(0,1-Math.abs(h-25)/15);
// Tabellenplatz: x Richtung (fein um den Horizont), y Hoehe
const muX=m=>.5+.5*Math.sign(m)*Math.sqrt(Math.abs(m)),xMu=x=>{const q=x*2-1;return Math.sign(q)*q*q},hY=h=>Math.sqrt(kl(h/(RO-RB),0,1)),yH=y=>y*y*(RO-RB);
let LAUF,MEHR;
function kugel(r,mu,R){const b=r*mu,d=b*b-r*r+R*R;return d<0?-1:-b+Math.sqrt(d)}
function boden(r,mu){const b=r*mu,d=b*b-r*r+RB*RB;return mu<0&&d>=0?-b-Math.sqrt(d):-1}
// Luftsaeule von Hoehe h in Richtung mu bis zum Rand: Luft, Dunst, Ozon in km bei Bodendichte
function saeule(h,mu){const r=RB+h,L=kugel(r,mu,RO),n=48;let a=0,b=0,c=0,t0=0;for(let i=0;i<n;i++){const t1=L*((i+1)/n)**2,t=(t0+t1)/2,d=t1-t0,x=Math.max(0,Math.sqrt(r*r+t*t+2*r*t*mu)-RB);a+=Math.exp(-x/HR)*d;b+=Math.exp(-x/HM)*d;c+=ozon(x)*d;t0=t1}return[a,b,c]}
const S3=[0,0,0];
function lies(t,w,h,x,y,o){x=kl(x*w-.5,0,w-1.001);y=kl(y*h-.5,0,h-1.001);const i=x|0,j=y|0,a=x-i,b=y-j,p=(j*w+i)*4,q=p+w*4;for(let k=0;k<3;k++)o[k]=(t[p+k]*(1-a)+t[p+4+k]*a)*(1-b)+(t[q+k]*(1-a)+t[q+4+k]*a)*b;return o}
// Durchlass zum Rand. Unter dem Horizont liegt die Erde davor: weicher Uebergang ueber die Sonnenbreite
function durch(h,mu,tr,o){const r=RB+h,mh=-Math.sqrt(Math.max(0,1-(RB/r)**2)),f=kl((mu-mh)/.0093+.5,0,1);if(f<=0){o[0]=o[1]=o[2]=0;return o}lies(LAUF,TW,TH,muX(Math.max(mu,mh)),hY(h),S3);const[a,b,c]=S3;for(let k=0;k<3;k++)o[k]=f*Math.exp(-(BR[k]*a+(BM[k]+BMA)*tr*b+BO[k]*c));return o}
const T0=[0,0,0],M0=[0,0,0];
// Streulicht aus Richtung (mu Hoehe, cs Winkel zur Sonne), Sonne in Hoehe ms; Augenhoehe h km. mehrfach=0 nur zum Bau von MEHR. Gibt [r,g,b] fuer Sonnenlicht 1
function licht(h,mu,cs,ms,tr,n,mehr,o,aus){const r=RB+h,g=boden(r,mu),L=g>0?g:kugel(r,mu,RO);let tx=1,ty=1,tz=1,t0=0;o[0]=o[1]=o[2]=0;if(aus)aus[0]=aus[1]=aus[2]=0;
 const pr=mehr?3/(16*Math.PI)*(1+cs*cs):1/(4*Math.PI),G=.8,pm=mehr?3/(8*Math.PI)*(1-G*G)*(1+cs*cs)/((2+G*G)*Math.pow(1+G*G-2*G*cs,1.5)):pr;
 for(let i=0;i<n;i++){const t1=L*((i+1)/n)**(mehr?2:1),t=t0+(t1-t0)*.4,d=t1-t0,rr=Math.sqrt(r*r+t*t+2*r*t*mu),x=Math.max(0,rr-RB),dr=Math.exp(-x/HR),dm=Math.exp(-x/HM)*tr,oz=ozon(x);/* Sonnenhoehe dort */const mt=(r*ms+t*cs)/rr;durch(x,mt,tr,T0);if(mehr){lies(MEHR,MW,MH,mt*.5+.5,hY(x),M0);for(let k=0;k<3;k++)M0[k]=Math.exp(M0[k])}
  for(let k=0;k<3;k++){const sr=BR[k]*dr,sm=BM[k]*dm,ex=sr+sm+BMA*dm+BO[k]*oz,s=Math.exp(-ex*d),tt=k===0?tx:k===1?ty:tz,q=T0[k]*(sr*pr+sm*pm)+(mehr?M0[k]*(sr+sm):0),w=tt*(1-s)/Math.max(ex,1e-9);o[k]+=q*w;if(aus)aus[k]+=(sr+sm)*w;if(k===0)tx*=s;else if(k===1)ty*=s;else tz*=s}t0=t1}
 if(g>0&&!mehr){const mb=(r*ms+g*cs)/RB;durch(0,mb,tr,T0);for(let k=0;k<3;k++)o[k]+=(k===0?tx:k===1?ty:tz)*T0[k]*Math.max(0,mb)*.25/Math.PI}return o}
function tafeln(){if(LAUF)return;LAUF=new Float32Array(TW*TH*4);for(let j=0;j<TH;j++)for(let i=0;i<TW;i++){const h=yH((j+.5)/TH),r=RB+h,mh=-Math.sqrt(Math.max(0,1-(RB/r)**2)),s=saeule(h,Math.max(xMu((i+.5)/TW),mh)),p=(j*TW+i)*4;LAUF.set(s,p);LAUF[p+3]=1}
 const m=new Float32Array(MW*MH*4),o=[0,0,0],f=[0,0,0];for(let j=0;j<MH;j++)for(let i=0;i<MW;i++){const h=yH((j+.5)/MH)+.01,ms=((i+.5)/MW)*2-1,ss=Math.sqrt(1-ms*ms),L=[0,0,0],F=[0,0,0];let n=0;for(let a=0;a<8;a++)for(let b=0;b<8;b++){const mu=1-2*(a+.5)/8,s=Math.sqrt(1-mu*mu),ph=(b+.5)/8*2*Math.PI,cs=mu*ms+s*ss*Math.cos(ph);licht(h,mu,cs,ms,1,20,0,o,f);n++;for(let k=0;k<3;k++){L[k]+=o[k];F[k]+=f[k]}}const p=(j*MW+i)*4;for(let k=0;k<3;k++)m[p+k]=Math.log(L[k]/n/(1-Math.min(.97,F[k]/n))+1e-13);m[p+3]=1}MEHR=m}
const gltex=(d,w,h)=>{const e=new Uint16Array(d.length);for(let i=0;i<d.length;i++)e[i]=T.DataUtils.toHalfFloat(kl(d[i],-6e4,6e4));const t=new T.DataTexture(e,w,h,T.RGBAFormat,T.HalfFloatType);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t};
export const HELL=c=>c[0]*.25+c[1]*.6+c[2]*.15;// dieselbe Gewichtung wie lum() in tag.js
const AUG=.25;// Augenhoehe km
const RICHT=[];for(let a=0;a<7;a++)for(let b=0;b<12;b++){const y=(a+.5)/7;RICHT.push([y,(b+.5)/12*2*Math.PI])}
// tief unter dem Horizont bleibt nur ein Rest Licht, dessen Verteilung kippt: fuer Farbe und Verlauf sinkt die Sonne sanft bis hoechstens 9 Grad, das Ausblenden folgt der echten Hoehe
const tiefer=e=>e<-6?-6-3*Math.tanh((-6-e)/3):e;
export class Luft{
 constructor(K){this.K=K;this.sig='';this.sh=Array.from({length:9},()=>[0,0,0]);this.mittel=[1,1,1];this.sonne=[1,1,1]}
 get an(){return Q.himmel>0}
 baue(){if(this.mat)return;tafeln();const v=x=>({value:x}),f=a=>'vec3('+a.map(x=>x.toFixed(7)).join(',')+')';
  this.grau=new T.DataTexture(new Uint8Array([128,128,128,255]),1,1);this.grau.needsUpdate=true;
  this.mat=this.K.fsq(`uniform sampler2D tL,tM;uniform vec3 s1,s2,f1,f2,nacht;uniform float tr;const float RB=${RB}.,RO=${RO}.,PI=3.14159265;
float ozon(float h){return max(0.,1.-abs(h-25.)/15.);}
vec3 durch(float h,float mu){float r=RB+h,q=RB/r,mh=-sqrt(max(0.,1.-q*q)),f=clamp((mu-mh)/.0093+.5,0.,1.);if(f<=0.)return vec3(0.);mu=max(mu,mh);vec3 s=textureLod(tL,vec2(.5+.5*sign(mu)*sqrt(abs(mu)),sqrt(clamp(h/(RO-RB),0.,1.))),0.).rgb;return f*exp(-(${f(BR)}*s.r+${f(BM.map(x=>x+BMA))}*tr*s.g+${f(BO)}*s.b));}
void main(){float th=u.y*.56*PI,p=(u.x-.5)*2.*PI;vec3 e=vec3(-sin(p)*sin(th),max(cos(th),.0015),-cos(p)*sin(th));float r=RB+${AUG},b=r*e.y,L=-b+sqrt(b*b-r*r+RO*RO),t0=0.;vec3 A=vec3(0.),B=vec3(0.),D=vec3(1.);
 vec2 c=vec2(dot(e,s1),dot(e,s2)),pr=3./(16.*PI)*(1.+c*c);const float G=.8;vec2 pm=3./(8.*PI)*(1.-G*G)*(1.+c*c)/((2.+G*G)*pow(1.+G*G-2.*G*c,vec2(1.5)));
 for(int i=0;i<SCHRITTE;i++){float k=float(i+1)/float(SCHRITTE),t1=L*k*k,t=mix(t0,t1,.4),d=t1-t0,rr=sqrt(r*r+t*t+2.*b*t),h=max(0.,rr-RB);vec3 sr=${f(BR)}*exp(-h/${HR}.);float dm=exp(-h/${HM})*tr;vec3 sm=${f(BM)}*dm,ex=sr+sm+${BMA.toFixed(7)}*dm+${f(BO)}*ozon(h),w=exp(-ex*d),g=D*(1.-w)/max(ex,vec3(1e-9));float y=sqrt(h/(RO-RB));
  if(f1.g>0.){float m=(r*s1.y+t*c.x)/rr;A+=g*(durch(h,m)*(sr*pr.x+sm*pm.x)+exp(textureLod(tM,vec2(m*.5+.5,y),0.).rgb)*(sr+sm));}
  if(f2.g>0.){float m=(r*s2.y+t*c.y)/rr;B+=g*(durch(h,m)*(sr*pr.y+sm*pm.y)+exp(textureLod(tM,vec2(m*.5+.5,y),0.).rgb)*(sr+sm));}
  D*=w;t0=t1;}
 gl_FragColor=vec4(A*f1+B*f2+nacht*(1.+1.4*exp(-e.y*7.)),1.);}`,{tL:v(gltex(LAUF,TW,TH)),tM:v(gltex(MEHR,MW,MH)),s1:v(new T.Vector3(0,1,0)),s2:v(new T.Vector3(0,1,0)),f1:v(new T.Vector3),f2:v(new T.Vector3),nacht:v(new T.Vector3),tr:v(1)},{defines:{SCHRITTE:32}})}
 ziel(){const w=Q.himmel>1?1024:512,h=Q.himmel>1?576:288;if(this.rt?.width===w)return;this.rt?.dispose();this.rt=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,wrapS:T.RepeatWrapping});this.sig='';const n=Q.himmel>1?56:32;if(this.mat.defines.SCHRITTE!==n){this.mat.defines.SCHRITTE=n;this.mat.needsUpdate=true}}
 // Sonnen- oder Mondfarbe am Boden fuer Hoehe el (Grad), hellster Anteil 1
 farbe(el,tr){tafeln();const o=durch(AUG,Math.sin(Math.max(el,.2)*Math.PI/180),tr,[0,0,0]);return o}
 // so, mo: Sonne und Mond als [Azimut, Hoehe] in Grad, auch unter dem Horizont; mk: Mondlicht 0..1, tr: Truebung des Tages. Das Bild hat im Mittel die Helligkeit eins, die richtige gibt tag.js dazu (Belichtung und Tierblick haengen daran)
 rechne(so,mo,mk,tr){this.baue();this.ziel();const soll=1,sig=[so[0],so[1],mo[0],mo[1],mk,tr].map(x=>x.toFixed(2)).join()+Q.himmel;if(sig===this.sig)return false;this.sig=sig;
  const ri=([a,e])=>{a*=Math.PI/180;e*=Math.PI/180;return[Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e)]},s=ri([so[0],tiefer(so[1])]),m=ri(mo),u=this.mat.uniforms,o=[0,0,0],F=[1,1,1];
  // Anteil der Sonne verschwindet, wenn auch die Dauer der tiefen Daemmerung vorbei ist
  const ws=(q=>q*q*(3-2*q))(kl((so[1]+12)/6,0,1)),wm=mk,A=[],B=[],mA=[0,0,0],mB=[0,0,0];for(const[y,ph]of RICHT){const q=Math.sqrt(1-y*y),d=[Math.sin(ph)*q,y,-Math.cos(ph)*q];for(const[r,w,L,M]of[[s,ws,A,mA],[m,wm,B,mB]]){if(w>0)licht(AUG,y,d[0]*r[0]+d[1]*r[1]+d[2]*r[2],r[1],tr,14,1,o);else o[0]=o[1]=o[2]=0;L.push([...o]);for(let k=0;k<3;k++)M[k]+=o[k]/RICHT.length}}
  // Helligkeit nach dem bisherigen Tageslauf, Farbe und Verlauf aus der Rechnung. Nachts teilen sich Mond und das schwache Leuchten der hohen Luft das Licht
  const n=ws/(1+3*wm),ka=ws>0?soll*n/Math.max(HELL(mA),1e-9):0,rest=soll*(1-n),kb=wm>0?rest*.72*Math.min(1,wm*20)/Math.max(HELL(mB),1e-9):0,gl=rest*(1-.72*Math.min(1,wm*20)),N=[.62*gl,.98*gl,1.32*gl];
  const T_=[.86,.98,1.16];/* Mondlicht wirkt fuers Auge blaeulich */u.s1.value.set(...s);u.s2.value.set(...m);u.f1.value.set(ka,ka,ka);u.f2.value.set(...T_.map(x=>x*kb));u.nacht.value.set(...N.map(x=>x/1.21));u.tr.value=tr;
  const sh=this.sh;for(const v of sh)v[0]=v[1]=v[2]=0;const mi=this.mittel;mi[0]=mi[1]=mi[2]=0;const Ac=[Math.PI,2.0944,2.0944,2.0944,.7854,.7854,.7854,.7854,.7854],w=2*Math.PI/RICHT.length;
  RICHT.forEach(([y,ph],i)=>{const q=Math.sqrt(1-y*y),X=Math.sin(ph)*q,Z=-Math.cos(ph)*q;for(let k=0;k<3;k++)o[k]=A[i][k]*ka+B[i][k]*kb*T_[k]+N[k];for(let k=0;k<3;k++)mi[k]+=o[k]/RICHT.length;/* obere Haelfte und, gespiegelt und halb so hell, die untere */for(const[Y,g]of[[y,1],[-y,.53]]){const b=[.282095,.488603*Y,.488603*Z,.488603*X,1.092548*X*Y,1.092548*Y*Z,.315392*(3*Y*Y-1),1.092548*X*Z,.546274*(X*X-Z*Z)];for(let j=0;j<9;j++)for(let k=0;k<3;k++)sh[j][k]+=o[k]*g*b[j]*Ac[j]*w}});
  this.K.voll(this.mat,this.rt);return true}
}
