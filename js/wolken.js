// Raeumliche Wolken: Strahlen laufen durch eine Schicht aus dreidimensionalem Rauschen, von der Sonne beleuchtet. Gerechnet wird ein Rundumbild des Himmels,
// eine Kachel je Bild; ist es fertig, blendet der Himmel (himmel.js) weich hinueber. Zwischen zwei Rundumbildern ziehen die Wolken durch Verschieben weiter.
// Wo Wolken stehen, sagt wolkFeld() in kern.js. Dasselbe Feld wirft ihre Schatten aufs Land, darum passt beides zusammen.
import {T,U,Q,LICHT} from './kern.js';
// Schicht in Metern ueber dem Tal, Verschiebung gilt fuer die mittlere Hoehe
export const UNTEN=1150,OBEN=2250,MITTE=1450;
const BREITE=[0,3072,4096],HOEHE=[0,768,1024],SPALTEN=8,ZEILEN=8,TEILE=SPALTEN*ZEILEN,FEIN=96;
// Anteil der Himmelsflaeche unter Wolken -> Schwelle im Feld (aus dem Rauschen ausgezaehlt, werk/wolkmass.mjs)
const SCHWELLE=[.093,.252,.297,.333,.366,.399,.433,.472,.517,.582,.925];
export const schwelle=a=>{const x=Math.min(.9999,Math.max(0,a))*10,i=Math.floor(x);return SCHWELLE[i]+(SCHWELLE[i+1]-SCHWELLE[i])*(x-i)};
// fuer den Himmel: Rundumbild A nach B ueberblendet. uWM: an, Ueberblendung, wie sehr die Fotos A und B durch ihren wolkenlosen Himmel ersetzt sind; uWZ: Verschiebung seit A und B
export const WOLK_Q=/*glsl*/`
uniform sampler2D uWolk,uWolkB,uKA,uKB;uniform vec4 uWM,uWZ;
vec4 wolkQ(sampler2D t,vec3 e,vec2 o){vec2 f=e.xz+o*max(e.y,.03)/${MITTE}.;vec3 r=normalize(vec3(f.x,e.y,f.y));return textureLod(t,vec2(atan(-r.x,-r.z)/6.2831853+.5,pow(asin(clamp(r.y,0.,1.))/1.5707963,.75)),0.);}
vec4 wolkBild(vec3 e){return uWM.x>0.?mix(wolkQ(uWolk,e,uWZ.xy),wolkQ(uWolkB,e,uWZ.zw),uWM.y):vec4(0.,0.,0.,1.);}
`;
// Foto ohne seine Wolken: je Himmelsstelle die klarsten Farben der Umgebung gleicher Hoehe, daraus ein weicher Verlauf. d: RGBA als halbe Gleitkommazahlen
const HZ=T.DataUtils.fromHalfFloat,HH=T.DataUtils.toHalfFloat;
export function klarbild(d,w,h){const X=128,Y=72,p=new Float32Array(X*Y*3),sx=w/X,sy=h/Y;
 for(let y=0;y<Y;y++)for(let x=0;x<X;x++){let r=0,g=0,b=0;for(let j=0;j<2;j++)for(let i=0;i<2;i++){const k=(Math.floor((y+.25+j*.5)*sy)*w+Math.floor((x+.25+i*.5)*sx))*4;r+=HZ(d[k]);g+=HZ(d[k+1]);b+=HZ(d[k+2])}const o=(y*X+x)*3;p[o]=r/4;p[o+1]=g/4;p[o+2]=b/4}
 const z=new Float32Array(X*Y*3),L=[];
 // Zeile 0 ist der Zenit: nach oben hin wird das Fenster immer breiter, bis es einmal ringsum reicht
 for(let y=0;y<Y;y++)for(let x=0;x<X;x+=2){L.length=0;const br=Math.min(4.4,1/Math.sin((y+.5)/Y*.56*Math.PI));for(let i=-14;i<=14;i++){const o=(y*X+(x+Math.round(i*br)+X)%X)*3;L.push([p[o]/Math.max(p[o+2],1e-5),o])}L.sort((a,b)=>a[0]-b[0]);let r=0,g=0,b=0;for(let k=3;k<11;k++){const o=L[k][1];r+=p[o];g+=p[o+1];b+=p[o+2]}for(const u of[0,3]){const o=(y*X+x)*3+u;z[o]=r/8;z[o+1]=g/8;z[o+2]=b/8}}
 // dreimal weich darueber, seitlich breit und in der Hoehe schmal
 let a=z,b=new Float32Array(z.length);for(let n=0;n<3;n++){for(let y=0;y<Y;y++)for(let x=0;x<X;x++)for(let c=0;c<3;c++){let s=0;for(let i=-5;i<=5;i++)s+=a[(y*X+(x+i+X)%X)*3+c];b[(y*X+x)*3+c]=s/11}[a,b]=[b,a];for(let y=0;y<Y;y++)for(let x=0;x<X;x++)for(let c=0;c<3;c++){let s=0;for(let j=-1;j<=1;j++)s+=a[(Math.min(Y-1,Math.max(0,y+j))*X+x)*3+c];b[(y*X+x)*3+c]=s/3}[a,b]=[b,a]}
 // am Zenit laufen alle Himmelsrichtungen zusammen: dort zaehlt der Mittelwert der Zeile
 for(let y=0;y<Y*.4;y++){const w=Math.max(0,Math.min(1,(.4-y/Y)/.25)),s=[0,0,0];for(let x=0;x<X;x++)for(let c=0;c<3;c++)s[c]+=a[(y*X+x)*3+c]/X;for(let x=0;x<X;x++)for(let c=0;c<3;c++){const o=(y*X+x)*3+c;a[o]+=(s[c]-a[o])*w}}
 const e=new Uint16Array(X*Y*4);for(let i=0;i<X*Y;i++){for(let c=0;c<3;c++)e[i*4+c]=HH(Math.min(6e4,a[i*3+c]));e[i*4+3]=15360}
 const t=new T.DataTexture(e,X,Y,T.RGBAFormat,T.HalfFloatType);t.wrapS=T.RepeatWrapping;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t}
export class Wolken{
 constructor(H){this.H=H;const K=this.K=H.K;this.teil=-1;this.neu=true;this.menge=.4;this.zug=new T.Vector2;const v=x=>({value:x});
  this.leer=new T.DataTexture(new Uint16Array([0,0,0,15360]),1,1,T.RGBAFormat,T.HalfFloatType);this.leer.needsUpdate=true;
  Object.assign(H.uni,{uWolk:v(this.leer),uWolkB:v(this.leer),uKA:v(null),uKB:v(null),uWM:v(new T.Vector4),uWZ:v(new T.Vector4)});
  if(Q.wolken)this.stoffe();K.vorBild.push(()=>this.schritt())}
 stoffe(){if(this.mat)return;const K=this.K,v=x=>({value:x});
  // Zellrauschen in drei Feinheiten, laeuft an allen Seiten nahtlos weiter; je Scheibe ein Durchgang
  this.mR=K.fsq(`uniform float z;vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float w(vec3 p,float f){p*=f;vec3 i=floor(p),r=p-i;float d=9.;for(int c=-1;c<=1;c++)for(int b=-1;b<=1;b++)for(int a=-1;a<=1;a++){vec3 o=vec3(a,b,c),k=mod(i+o,f);vec3 q=o+h3(k+f*1.7)-r;d=min(d,dot(q,q));}return 1.-min(1.,sqrt(d));}
void main(){vec3 p=vec3(u,z);gl_FragColor=vec4(w(p,4.)*.625+w(p,8.)*.25+w(p,16.)*.125,w(p,8.)*.625+w(p,16.)*.25+w(p,32.)*.125,w(p,3.),1.);}`,{z:v(0)});
  // eigene Kopie der Lichtwerte: waehrend eines Rundumbilds bleiben sie stehen, sonst saehe man die Kacheln
  const E=this.E={};for(const k of['uSonne','uSonneF','uWo','uBoden'])E[k]=v(U[k].value.clone());E.uSH=v(U.uSH.value.map(x=>x.clone()));E.uDachL=v(new T.Color(0,0,0));E.uHell=v(1);E.uDreh=v(0);
  this.mat=K.fsq(LICHT.replace('precision highp float;precision highp int;','')+`precision highp sampler3D;uniform sampler3D tN;uniform vec3 kp;uniform float uDick,uJ;
const float RE=1.2e6,GROB=96.;
float phase(float m,float g){float k=1.+g*g-2.*g*m;return (1.-g*g)/(4.*PI*k*sqrt(k));}
// Dichte 0..1 am Ort p, h: Hoehe in der Schicht 0..1. Unten flach, oben je nach Maechtigkeit hoch hinaus und rund
float dichte(vec3 p,float h,float fein){if(h<=0.||h>=1.)return 0.;vec3 q=vec3(p.x+uWo.z,p.y,p.z+uWo.w);
 // Das Feld verbiegen, sonst saehe man ihm sein Gitter an
 vec3 z=textureLod(tN,q/vec3(4700.,6100.,4700.),0.).rgb-.45;float c=(uWo.x+.004-wolkFeld(q.xz+z.xy*800.,3.))/.23;if(c<=0.)return 0.;c=min(c,1.);
 // Kuppel ueber flachem Boden: am Rand flach, zur Mitte hin aufgetuermt. b: wie weit drinnen
 // Schmale Wolken bleiben niedrig: das grob gemittelte Feld sagt, wie breit es hier ringsum ist. Sonst staenden Hoerner am Himmel
 float br=min(smoothstep(-.18,.42,(uWo.x+.004-wolkFeld(q.xz+z.xy*400.,6.))/.23),smoothstep(-.10,.36,(uWo.x+.004-wolkFeld(q.xz+z.xy*600.,4.6))/.23)),o=.10+c*c*(3.-2.*c)*(.62+.9*z.z+.38*c)*(.14+.90*br),x=h/max(o,.08);if(x>=1.)return 0.;float b=sqrt(1.-x*x)*min(1.,c*3.)*smoothstep(0.,.05,h);if(fein<0.)return b-.12;
 // Blumenkohl: runde Ballen in acht Groessen fressen den Rand an, oben kraeftiger als am Boden
 float k=(1.-textureLod(tN,q/1700.,0.).r)*1.35;if(b<=k*.5)return 0.;
 if(fein>0.){float m=1.-textureLod(tN,q.zxy/560.+.3,0.).g;if(fein>.6)m+=(.45-textureLod(tN,q.yzx/163.,0.).g)*1.3*(fein-.6);k+=(m-.45)*1.4*fein*mix(.5,1.,x);}
 return sat((b-k*.8)*mix(1.4,3.,max(fein,0.)))*mix(.45,1.,x);}
void main(){float y=sin(pow(u.y,1./.75)*PI*.5),a=(u.x-.5)*2.*PI,s=sqrt(max(0.,1.-y*y));vec3 e=vec3(-sin(a)*s,y,-cos(a)*s);gl_FragColor=vec4(0.,0.,0.,1.);
 float B=RE*y,H0=${UNTEN}.-kp.y,H1=${OBEN}.-kp.y,t0=sqrt(B*B+2.*RE*H0)-B,t1=sqrt(B*B+2.*RE*H1)-B;if(t0>60000.)return;
 float L=min(t1-t0,9000.),dt=max(L/GROB,50.),/* immer groesser als die feinen Schritte (hoechstens 42 m), daran erkennt die Schleife, was sie gerade tut */mu=dot(e,uSonne),T_=1.,tw=0.,ww=0.;vec3 S=vec3(0.),oben=umgebung(vec3(0.,1.,0.))/PI,unten=uBoden/PI;
 // drei Ordnungen: das einmal gestreute Licht, dann das weichere, das tiefer in die Wolke dringt
 vec3 ph=vec3(mix(phase(mu,.72),phase(mu,-.22),.35),mix(phase(mu,.40),phase(mu,-.12),.35),.0796);
 // Grosse Schritte durch die Luft, in der Wolke kleine, die mit der Ferne wachsen. Negatives fein: grosszuegig nachsehen, ob hier ueberhaupt etwas sein kann
 float t=t0+clamp(t0*.004,13.,42.)*fract(ign(gl_FragCoord.xy)+uJ),st=dt,leer=0.;
 for(int i=0;i<SCHRITTE;i++){if(t>t0+L)break;vec3 p=kp+e*t;float hh=(y*t+(1.-y*y)*t*t/(2.*RE)-H0)/(H1-H0),fe=exp(-t/11000.);
  if(st>dt*.9){if(dichte(p,hh,-1.)>0.){t=max(t0,t-dt*.9);st=clamp(t*.004,13.,42.);leer=0.;}else t+=dt;continue;}
  float d=dichte(p,hh,fe);if(d<.004){if((leer+=st)>dt*1.1)st=dt;}else{leer=0.;
   float ta=0.,w=0.,g=22.;for(int k=0;k<6;k++){float x=w+g*.5;ta+=dichte(p+uSonne*x,hh+uSonne.y*x/(H1-H0),k<3?fe:0.)*g;w+=g;g*=1.9;}
   vec3 tr=exp(-ta*uDick*vec3(1.3,.30,.07));float rand=1.-.7*exp(-d*uDick*220.)*(.5-.5*mu);
   vec3 q=uSonneF*dot(tr*ph,vec3(1.4,1.,.5))*2.2*rand+mix(mix(unten,oben,.5)*.42,oben*.95,sat(.05+hh))*mix(.42,.9,exp(-ta*uDick*.6));
   float k=exp(-d*uDick*st);S+=q*T_*(1.-k);ww+=T_*(1.-k);tw+=t*T_*(1.-k);T_*=k;if(T_<.012){T_=0.;break;}}
  t+=st;}
 if(ww>0.){float f=exp(-pow(tw/ww/30000.,1.4));S*=f;T_=mix(1.,T_,f);}if(!(dot(S,S)<1e9))return;gl_FragColor=vec4(S,T_);}`,{...U,...E,tN:v(null),kp:v(new T.Vector3),uDick:v(.034),uJ:v(0)},{defines:{SCHRITTE:Q.wolken>1?340:270}})}
 baue(){this.stoffe();const K=this.K,R=K.R;if(!this.r3){const r=this.r3=new T.WebGL3DRenderTarget(FEIN,FEIN,FEIN,{depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping});r.texture.wrapR=T.RepeatWrapping;
   const alt=K.quad.material;K.quad.material=this.mR;for(let i=0;i<FEIN;i++){this.mR.uniforms.z.value=(i+.5)/FEIN;R.setRenderTarget(r,i);R.render(K.qS,K.qC)}K.quad.material=alt;R.setRenderTarget(null);this.mat.uniforms.tN.value=r.texture}
  const w=BREITE[Q.wolken],h=HOEHE[Q.wolken],st=Q.wolken>1?340:270;if(this.mat.defines.SCHRITTE!==st){this.mat.defines.SCHRITTE=st;this.mat.needsUpdate=true}if(this.b?.[0].width!==w){this.b?.forEach(x=>x.dispose());this.b=[0,1,2].map(()=>{const r=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false,wrapS:T.RepeatWrapping});r.scissorTest=true;r.ort=new T.Vector2;return r});this.neu=true}}
 // Licht und Lage fuer das naechste Rundumbild festhalten
 merke(){const E=this.E;for(const k of['uSonne','uSonneF','uWo','uBoden'])E[k].value.copy(U[k].value);U.uSH.value.forEach((x,i)=>E.uSH.value[i].copy(x));E.uHell.value=U.uHell.value;E.uDreh.value=U.uDreh.value;const p=this.K.C.position;this.mat.uniforms.kp.value.set(p.x,Math.min(400,Math.max(0,p.y)),p.z);this.mat.uniforms.uJ.value=(this.mat.uniforms.uJ.value+.382)%1;this.b[2].ort.set(p.x+U.uWo.value.z,p.z+U.uWo.value.w);this.sM=(this.sM??=new T.Vector3).copy(U.uSonne.value);this.wM=U.uWo.value.x;this.fM=U.uSonneF.value.g}
 male(i){const r=this.b[2],w=r.width/SPALTEN,h=r.height/ZEILEN;r.scissor.set(i%SPALTEN*w,Math.floor(i/SPALTEN)*h,w,h);this.K.voll(this.mat,r)}
 schritt(){const n=this.H.uni,m=n.uWM.value;if(!Q.wolken||this.K.innen){m.x=Q.wolken?m.x:0;return}if(!this.b||this.b[0].width!==BREITE[Q.wolken])this.baue();
  const p=this.K.C.position,W=U.uWo.value,x=p.x+W.z,z=p.z+W.w;
  // Szenenwechsel, Schlaf, weiter Sprung, Licht ploetzlich anders: alles auf einmal neu. Nicht nach K.lumNeu fragen, das steht in manchen Ansichten in jedem Bild
  if(this.neu||this.sM&&(this.sM.dot(U.uSonne.value)<.995||Math.abs(this.wM-W.x)>.12||Math.abs(this.fM-U.uSonneF.value.g)>.35*(this.fM+U.uSonneF.value.g)+.1/* fast dunkel zaehlt nicht: sonst in der Daemmerung ein ganzes Bild nach dem anderen */||Math.hypot(this.b[1].ort.x-x,this.b[1].ort.y-z)>900)){this.neu=false;this.merke();const r=this.b[2];r.scissor.set(0,0,r.width,r.height);this.K.voll(this.mat,r);this.tausche();this.b[0].ort.copy(this.b[1].ort);n.uWolk.value=this.b[1].texture;this.teil=-1}
  // jedes zweite Bild eine Kachel; in den Bildern dazwischen sind die Lichtsonden dran (sonden.js), das spart dem Prozessor Durchgaenge
  this.takt=this.takt?0:1;if(this.teil<0){this.merke();this.teil=0;this.takt=1}if(this.takt)this.male(this.teil);m.y=(this.teil+(this.takt?.5:1))/TEILE;if(n.uWolk.value===n.uWolkB.value)m.y=1;
  if(!this.takt&&++this.teil>=TEILE){this.tausche();this.teil=-1;m.y=0}
  m.x=1;n.uWZ.value.set(x-(n.uWolk.value===this.b[1].texture?this.b[1]:this.b[0]).ort.x,z-(n.uWolk.value===this.b[1].texture?this.b[1]:this.b[0]).ort.y,x-this.b[1].ort.x,z-this.b[1].ort.y)}
 tausche(){const[a,b,c]=this.b;this.b=[b,c,a];const n=this.H.uni;n.uWolk.value=b.texture;n.uWolkB.value=c.texture}
}
