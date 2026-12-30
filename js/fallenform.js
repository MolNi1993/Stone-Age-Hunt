// Modelle der drei Fallen: Schlinge mit gebogenem Baum, Schlagfalle mit Steinplatte, Fallgrube.
//
// Die Grube schneidet das Gelaende nicht. Sie lebt von der Reihenfolge beim Zeichnen (renderOrder, Gelaende hat 5):
//   NAPF  -30  die Wanne unter dem Boden
//   IN    -20  was darin liegt: Tier, Gerippe, eingestuerzte Decke
//   MUND  -10  eine unsichtbare Flaeche in der Oeffnung, die nur Tiefe schreibt
// Danach scheitert der Boden in der Oeffnung am Tiefenvergleich und die Wanne bleibt stehen. Ausserhalb verdeckt er sie wie immer.
import {T,material} from './kern.js';import {lagen} from './welt.js';import {Form,v3,zufall} from './form.js';import {Glied} from './tier.js';
const V=T.Vector3,kl=T.MathUtils.clamp,ss=T.MathUtils.smoothstep,mix=(a,b,t)=>a+(b-a)*t;
export const NAPF=-30,IN=-20,MUND=-10;
// Halbachsen der Oeffnung (quer, laengs) und Tiefe in Metern
export const GRUBE={quer:1.08,lang:1.55,tief:1.3};
// Weg je Rechenschritt (m) und Dauer (s), mit denen ein Koerper vom Rand in die Grube nachrutscht
const RUTSCH={k:.0010,dauer:2};
// Stoffe im Kanal a der Eckenfarbe: 0 Rinde, 1 Blatt, 3 Erde, 4 Schnur, 5 frisch geschnittenes Holz
const RINDE=[.215,.150,.095],HASEL=[.235,.185,.120],SCHNITT=[.66,.50,.31],SCHNUR=[.78,.64,.43];

// ---------- Stoff ----------
// NAPF 1: Wand und Boden der Grube mit eigenem Licht. stueck: Mitte und Reihenfolge eines losen Teils der Decke
const grund={};
export function stoff(W,{napf=0,biege=0}={}){
 const k=napf+'/'+biege;
 const m=grund[k]??=material({name:'falle'+napf+biege,side:T.DoubleSide,defines:{NAPF:napf,BIEGE:biege},
  uniforms:{...W.x,uMitte:{value:new T.Vector4},uAchse:{value:new T.Vector4(0,0,0,0)},uWeit:{value:1},uTief:{value:1},uFall:{value:-1},uBau:{value:1},uBieg:{value:0}},
  v:`attribute vec4 farbe;
#if NAPF==0 && BIEGE==0
 attribute vec4 stueck;
#endif
uniform vec4 uMitte,uAchse;uniform float uWeit,uTief,uFall,uBau,uBieg;varying vec3 vP,vN,vL;varying vec2 vU;varying vec4 vC;
void main(){vec3 p=position,n=normal;vU=uv;vC=farbe;vL=position;
#if NAPF
 // Beim Graben waechst die Wanne: uv.y ist die Hoehe des Randes an dieser Stelle, uv.x die Tiefe 0..1
 p.xz*=uWeit;p.y=mix(uv.y*uWeit,p.y,uTief);
#elif BIEGE
 float k=uBieg,L=max(0.,p.y),a=k*L*(.55+.75*L),dy=0.,dz=0.;for(int i=0;i<8;i++){float t=L*(float(i)+.5)/8.,w=k*t*(.55+.75*t);dy+=cos(w)*L/8.;dz+=sin(w)*L/8.;}
 float c=cos(a),q=sin(a);if(p.y>0.)p=vec3(p.x,dy-p.z*q,dz+p.z*c);n=vec3(n.x,n.y*c-n.z*q,n.y*q+n.z*c);
 p+=vec3(uWind.x,0.,uWind.y)*uWind.z*.022*L*L*sin(uZeit*2.1+L*1.7)*(1.-.7*min(1.,k*3.));
#else
 vec3 mi=stueck.xyz;float o=stueck.w;if(o>uBau){vP=vec3(0.);vN=n;gl_Position=vec4(0.,0.,-9.,1.);return;}
 p.y+=(1.-sat((uBau-o)*14.))*.22;
 if(uFall>=0.){vec2 e=mi.xz/uAchse.xy;float r=length(e),z=fract(o*37.7)*6.283;bool la=farbe.a>.5&&farbe.a<1.5;if(r<(la?1.07:.97)){float s=max(0.,uFall+.09-length(mi.xz-uAchse.zw)*.05-o*.05),ziel=uTief*(.90+.08*fract(o*91.3))*(1.-.16*smoothstep(.55,.97,r));
   float d=min(2.2*s+4.9*s*s,ziel),/* das Tier drueckt die Decke vor sich her: sie faellt ihm voraus */w=min(1.,d/ziel)*(.35+.75*fract(o*53.1)),c=cos(w),q=sin(w);vec2 h=vec2(cos(z),sin(z));vec3 x=vec3(h.x,0.,h.y),v=p-mi;
   v=v*c+cross(x,v)*q+x*dot(x,v)*(1.-c);n=n*c+cross(x,n)*q+x*dot(x,n)*(1.-c);p=mi+v*mix(1.,.86,min(1.,d/ziel));p.xz-=mi.xz*.22*min(1.,d/ziel);p.y-=d;}
  else p.y-=(la?.060:.045)*min(1.,uFall*3.);}
#endif
 vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*w;}`,
  f:`precision highp sampler2DArray;uniform sampler2DArray tBF,tBN;uniform vec4 uMitte,uAchse;uniform float uWeit,uTief;varying vec3 vP,vN,vL;varying vec2 vU;varying vec4 vC;
// dreiseitig aufgetragene Bodentextur
vec4 drei(vec3 p,vec3 n,float l,float s){vec3 g=pow(abs(n),vec3(4.));g/=g.x+g.y+g.z;return texture(tBF,vec3(p.zy*s,l))*g.x+texture(tBF,vec3(p.xz*s,l))*g.y+texture(tBF,vec3(p.xy*s,l))*g.z;}
vec4 rauDrei(vec3 p,vec3 n,float s){vec3 g=pow(abs(n),vec3(4.));g/=g.x+g.y+g.z;return texture(uRausch,p.zy*s)*g.x+texture(uRausch,p.xz*s)*g.y+texture(uRausch,p.xy*s)*g.z;}
void main(){if(uPass>.5){gl_FragColor=vec4(1.);return;}float m=vC.a;vec3 V=normalize(cameraPosition-vP),n=normalize(vN);if(dot(n,V)<0.)n=-n;vec3 c=vC.rgb,f0=vec3(.03),durch=vec3(0.);float r=.8,ao=1.,sh;
#if NAPF
 vec4 a=drei(vP,n,2.,.95),b=drei(vP,n,1.,1.7),r1=rauDrei(vP,n,.9),r2=rauDrei(vP,n,4.3),r3=rauDrei(vP,n,17.);float d=sat(vU.x),l=dot(a.rgb,vec3(.35,.5,.15));
 // Oben dunkler Humus mit Wurzeln, darunter hellerer Lehm mit Steinen
 float hu=smoothstep(.30,.10,d+(r1.g-.5)*.22);c=mix(vec3(.212,.146,.092),vec3(.112,.078,.052),hu)*(.35+1.9*l)*(.70+.6*r1.g)*(.8+.4*r2.b)*(.72+.56*r3.g);
 float st=smoothstep(.63,.72,r2.r+.12*r1.b)*(1.-hu)*smoothstep(.52,.64,rauDrei(vP,n,.37).r);c=mix(c,vec3(.185,.158,.128)*(.7+.6*r3.r),st*.75);
 float wu=smoothstep(.035,.012,abs(texture(uRausch,vec2(atan(vL.x,vL.z)*1.1,d*.55)).r-.5))*hu*step(.03,d);c=mix(c,vec3(.17,.11,.065),wu*.8);
 c*=1.-.25*smoothstep(.7,1.,d);n=normalize(n+(vec3(r2.r,r2.g,r2.b)-.5)*.55+(r3.rgb-.5)*.6);r=.95;
 // Himmel, so weit man ihn von hier sieht, und Sonne nur, wenn ihr Strahl durch die Oeffnung kommt
 float tief=max(0.,uMitte.y-vP.y);ao=mix(1.,.24,smoothstep(0.,1.2,tief));sh=0.;
 if(uSonne.y>.03){vec3 q=vP+uSonne*(tief/uSonne.y);vec2 e=q.xz-uMitte.xz;float cw=cos(uMitte.w),sw=sin(uMitte.w);e=vec2(e.x*cw-e.y*sw,e.x*sw+e.y*cw)/(uAchse.xy*uWeit);sh=smoothstep(1.05,.90,length(e));if(sh>0.)sh*=schatten(vec3(q.x,uMitte.y+.12,q.z),vec3(0.,1.,0.));}
 vec3 o=beleuchte(c,r,f0*.4,n,V,vP,ao,sh)+c/PI*uSonneF*.018*sat(uSonne.y)*(1.-ao);
#else
 sh=schatten(vP,n);
 if(m>5.5){// Bruchstein: uv.x Kennzahl des Steins, uv.y Licht in der Fuge
  float k=vU.x*17.3;vec3 q=vP+vec3(k*3.1,k*1.7,k*5.3);vec4 a=drei(q,n,3.,.55),b=drei(q.yzx,n.yzx,3.,1.9),r1=rauDrei(vP,n,.8),r2=rauDrei(q,n,5.1),r3=rauDrei(q,n,23.);float l=dot(a.rgb,vec3(.35,.5,.15)),f=dot(b.rgb,vec3(.35,.5,.15));
  c=vC.rgb*(.30+3.0*l)*(.55+2.2*f)*(.80+.4*r2.g);c=mix(c,vec3(.30,.31,.25)*(.6+.8*r3.g),smoothstep(.60,.70,r2.r+.10*r1.g)*.45);c=mix(c,vec3(.060,.072,.026)*(.6+.9*r3.r),smoothstep(.50,.66,r1.r+.22*(r2.b-.5))*smoothstep(-.1,.8,n.y+.25)*.8);
  n=normalize(n+(r2.rgb-.5)*.50+(r3.rgb-.5)*.55+(b.rgb-vec3(.24,.18,.14))*.6);r=.86;ao=vU.y*vU.y;c*=.35+.65*vU.y;}
 else if(m<.5||m>4.5){vec4 a=texture(uRausch,vec2(vU.x*1.,vU.y*.45)),b=texture(uRausch,vec2(vU.x*3.,vU.y*1.7+.3));float k=a.g*.6+b.b*.4;c*=.50+1.0*k;if(m<.5){c=mix(c,c*vec3(1.7,1.75,1.7),smoothstep(.62,.70,b.r)*.45);c=mix(c,c*vec3(.45,.40,.34),smoothstep(.60,.8,a.r)*.7);}n=normalize(n+(vec3(b.b,b.a,a.a)-.5)*.40);r=.72;}
 else if(m<1.5){vec4 b=texture(uRausch,vL.xz*9.+vL.y*5.);c*=.70+.6*b.g;durch=c*vec3(1.5,1.35,.7)/PI*uSonneF*sat(-dot(n,uSonne)*.7+.3)*sh*.55;r=.66;}
 else if(m<3.5){/* verzogen und in der Ferne ruhiger, sonst sieht man auf grossen Flaechen die Kacheln */vec4 r0=rauDrei(vP,n,.21);vec3 q=vP+(r0.rgb-.5)*.75;float L=length(cameraPosition-vP);vec4 a=drei(q,n,2.,.95),b=drei(q,n,1.,1.8),r1=rauDrei(q,n,1.7),r2=mix(vec4(.5),rauDrei(q,n,6.3),sat(1.25-L/22.)),r3=mix(vec4(.5),rauDrei(q,n,19.),sat(1.25-L/9.));if(vU.x+(r2.r-.5)*.40+(r1.g-.5)*.20>.90)discard;float l=dot(a.rgb,vec3(.35,.5,.15));
  c=vC.rgb*(.35+1.9*l)*(.72+.56*r0.a)*(.70+.6*r1.g)*(.78+.44*r2.b)*(.70+.60*r3.g);c=mix(c,b.rgb*vec3(.55,.45,.38),.22*r1.r);n=normalize(n+(r2.rgb-.5)*.45+(r3.rgb-.5)*.85);r=.96;ao=mix(.55,1.,vU.y);}
 else{float w=.5+.5*sin(vU.y*900.+vU.x*6.283);c*=.55+.6*w;n=normalize(n+vec3(w-.5)*.2);r=.6;}
 // in der Grube liegt alles im Schatten der Wand
 float tief=uAchse.x>.5?max(0.,uMitte.y-vP.y):0.;if(tief>.02){ao*=mix(1.,.34,smoothstep(0.,1.2,tief));if(uSonne.y>.03){vec3 q=vP+uSonne*(tief/uSonne.y);vec2 e=q.xz-uMitte.xz;float cw=cos(uMitte.w),sw=sin(uMitte.w);e=vec2(e.x*cw-e.y*sw,e.x*sw+e.y*cw)/uAchse.xy;sh=smoothstep(1.05,.90,length(e));if(sh>0.)sh*=schatten(vec3(q.x,uMitte.y+.12,q.z),vec3(0.,1.,0.));}else sh=0.;durch*=0.;}
 schneeDecke(c,r,n,vP,.15+tief);vec3 o=beleuchte(c,r,f0,n,V,vP,ao,sh)+durch;
#endif
 gl_FragColor=vec4(nebel(o,vP),1.);}`});
 return abzug(m)}
// Abzug eines Stoffs: alles Gemeinsame bleibt verbunden, nur die eigenen Uniforms sind je Falle getrennt
const abzug=m=>{const u=m.uniforms;m.uniforms={};/* sonst warnt three: Bilder von Renderzielen lassen sich nicht kopieren */const n=m.clone();m.uniforms=u;n.uniforms={...u};for(const k of EIGEN)if(u[k])n.uniforms[k]={value:u[k].value?.clone?.()??u[k].value};return n};
const EIGEN=new Set(['uMitte','uAchse','uWeit','uTief','uFall','uBau','uBieg']);
let mMund=null;
const mund=()=>mMund??=material({name:'mund',side:T.DoubleSide,uniforms:{uWeit:{value:1}},v:`uniform float uWeit;void main(){vec4 w=modelMatrix*vec4(position.x*uWeit,position.y*uWeit,position.z*uWeit,1.);float d=distance(w.xyz,cameraPosition);w.y+=.022+d*.0035;gl_Position=projectionMatrix*viewMatrix*w;}`,f:`void main(){gl_FragColor=vec4(0.);}`});

// Form mit losen Teilen: jede Ecke kennt Mitte und Reihenfolge ihres Stuecks
export class Bau extends Form{
 constructor(){super();this.q=[];this.stk=[0,0,0,0]}
 stueck(x,y,z,o){this.stk=[x,y,z,o];return this}
 pt(...a){this.q.push(...this.stk);return super.pt(...a)}
 geo(){const g=super.geo();g.setAttribute('stueck',new T.Float32BufferAttribute(this.q,4));return g}
}
// Laubblatt: Oval aus vier Dreiecken, leicht gerollt. o Ansatz, d Richtung, n Oberseite
const UMRISS=[[0,0,0],[.28,.21,.05],[.28,-.21,.05],[.66,.20,.07],[.66,-.20,.07],[1,0,-.10]],BLATTI=[0,1,2,1,3,2,2,3,4,3,5,4];
function blatt(f,o,d,n,L,c){
 const b=v3().crossVectors(d,n).normalize(),k=UMRISS.map(([l,s,h])=>f.pt(v3().copy(o).addScaledVector(d,l*L).addScaledVector(b,s*L).addScaledVector(n,h*L),n,l,.5+s,c,1));
 f.i.push(...BLATTI.map(i=>k[i]))}
const LAUB=[[.25,.145,.055],[.30,.205,.075],[.18,.105,.055],[.16,.165,.050],[.33,.165,.055],[.125,.14,.045]];
const netz=(f,m,ro,...l)=>{const M=lagen(new T.Mesh(f.geo?f.geo():f,m),...l);M.renderOrder=ro;return M};
const boden=(W,x,z,yaw)=>{const c=Math.cos(yaw),s=Math.sin(yaw),y0=W.hoehe(x,z);return(a,b)=>W.hoehe(x+a*c+b*s,z-a*s+b*c)-y0};

// Erdhaufen und Erdringe: f(u,v) -> [r,hoehe] um die Mitte, liegen auf dem Gelaende
function erdring(f,h,R,{a=1,b=1,ri=0,ra=1,nu=54,nv=8,hoch=.1,mx=0,mz=0,c=[.215,.140,.083],kuppe=0}){
 const s0=f.z;
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
  const w=i%nu/nu*Math.PI*2,v=j/nv,u=mix(ri,ra,v),x=mx+Math.sin(w)*a*u,z=mz+Math.cos(w)*b*u;
  const k0=.62+.38*Math.sin(w*3+mx+R)*Math.sin(w*7.3+R*2)+.22*Math.sin(w*13+v*5+R),k=kuppe?mix(.62,k0,Math.min(1,v*2.6)):k0,pr=kuppe?Math.pow(Math.max(0,1-v*v),1.2):v<.16?mix(-.35,.75,v/.16):Math.pow(1-(v-.16)/.84,1.5)*Math.min(1,.75+(v-.16)*2.4);
  const y=h(x,z)+hoch*pr*(kuppe?.8+.35*k:k)-.02*v;
  f.pt(v3(x,y,z),v3(0,1,0),v<.5?0:(v-.5)*2,kl(.45+k*.6,0,1),c,3)}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const q=s0+j*(nu+1)+i,e=q+nu+1;f.i.push(q,e,q+1,q+1,e,e+1)}
 return f}

// ---------- Fallgrube ----------
export class Grube{
 constructor(K,W,o){this.K=K;this.W=W;this.o=o;const{x,z,yaw,saat}=o,R=zufall(saat*7919+11),h=this.h=boden(W,x,z,yaw),{quer:a,lang:b,tief:t}=GRUBE;
  const form=w=>1+.045*Math.sin(w*3+saat)+.035*Math.sin(w*5+saat*2)+.02*Math.sin(w*9+saat*3);
  const g=this.g=new T.Group;g.position.set(x,W.hoehe(x,z),z);g.rotation.y=yaw;
  this.gemein={uMitte:{value:new T.Vector4(x,g.position.y,z,yaw)},uAchse:{value:new T.Vector4(a,b,0,0)},uTief:{value:1}};
  // Wanne: ein Kragen unter dem Boden, Wand, Grund. uv = Tiefe 0..1 und Hoehe des Randes darueber
  {const f=new Form,P=[[1.42,.30],[1.26,.16],[1.11,.045],[1.0,.02],[.965,.12],[.95,.28],[.93,.50],[.90,.72],[.86,.90],[.80,1.07],[.70,1.19],[.52,1.26],[.28,1.29],[0,1.3]],nu=56;
   P.forEach(([r,d],j)=>{for(let i=0;i<=nu;i++){const w=i%nu/nu*Math.PI*2,k=d>.05&&r>.1?1+.030*Math.sin(w*11+d*7+saat)+.022*Math.sin(w*19-d*13):1,q=r*form(w)*k,X=Math.sin(w)*a*q,Z=Math.cos(w)*b*q,H=h(X,Z),e=Math.min(1,d/t);
     f.pt(v3(X,mix(H,0,e*e*.8)-d,Z),v3(0,1,0),d<=.07?0:e,H,[.2,.13,.08],3)}});
   for(let j=0;j<P.length-1;j++)for(let i=0;i<nu;i++){const q=j*(nu+1)+i,e=q+nu+1;f.i.push(q,q+1,e,q+1,e+1,e)}
   const G=f.geo();G.computeVertexNormals();this.napf=netz(G,stoff(W,{napf:1}),NAPF,0)}
  {const f=new Form,nu=56,rr=[0,.35,.7,.985];rr.forEach(r=>{for(let i=0;i<=nu;i++){const w=i%nu/nu*Math.PI*2,q=r*form(w),X=Math.sin(w)*a*q,Z=Math.cos(w)*b*q;f.pt(v3(X,h(X,Z),Z),v3(0,1,0),0,0,[0,0,0],0)}});for(let j=0;j<3;j++)for(let i=0;i<nu;i++){const q=j*(nu+1)+i,e=q+nu+1;f.i.push(q,q+1,e,q+1,e+1,e)}
   const m=abzug(mund());m.colorWrite=false;this.mund=netz(f,m,MUND,0)}
  // aufgeworfener Rand und Aushub
  {const f=new Bau;erdring(f,h,saat,{a,b,ri:.955,ra:1.50,hoch:.13});const G=f.geo();G.computeVertexNormals();this.rand=netz(G,stoff(W),6,0,1,3)}
  {const f=new Bau;erdring(f,h,saat+3,{a:.95,b:.62,ri:0,ra:1,hoch:.36,kuppe:1,nv:9,nu:36,mx:a+.95,mz:.2,c:[.235,.155,.09]});const G=f.geo();G.computeVertexNormals();this.haufen=netz(G,stoff(W),6,0,1,3);this.haufen.position.y=-.4}
  this.decke=netz(this.deckForm(R,a,b,h),stoff(W),IN,0,1);
  for(const m of[this.napf,this.mund,this.rand,this.haufen,this.decke]){m.frustumCulled=true;m.geometry.computeBoundingSphere();m.geometry.boundingSphere.radius+=.6;Object.assign(m.material.uniforms,m===this.mund?{}:this.gemein);g.add(m)}
  this.decke.material.uniforms.uTief={value:t};this.rand.material.uniforms.uAchse=this.haufen.material.uniforms.uAchse={value:new T.Vector4(0,0,0,0)};
  K.D.add(g);this.stufe(1)}
 // Stangen quer und laengs, darueber Reisig, zuletzt Laub
 deckForm(R,a,b,h){const f=new Bau;let o=0;const n=(k)=>o=Math.min(.999,o+k);
  for(let i=0;i<9;i++){const z=mix(-1.12,1.12,i/8)*b*.92+(R()-.5)*.10,l=a*Math.sqrt(Math.max(.12,1-(z/b)**2))+.32+R()*.22,q=(R()-.5)*.22,r=.021+.014*R(),y=.05+.02*R();f.stueck(0,h(0,z)+y,z,n(.034));
   f.rohr([v3(-l,h(-l,z-q)+y,z-q),v3(-l*.3,h(0,z)+y+.03,z+(R()-.5)*.05),v3(l*.4,h(0,z)+y+.015,z+(R()-.5)*.06),v3(l,h(l,z+q)+y,z+q)],[r*1.15,r,r*.9,r*.6],i%3?RINDE:HASEL,0,{seg:7,sub:3,rau:.08})}
  for(let i=0;i<6;i++){const x=mix(-1,1,i/5)*a*.80+(R()-.5)*.1,l=b*Math.sqrt(Math.max(.1,1-(x/a)**2))+.25+R()*.2,q=(R()-.5)*.25,r=.014+.010*R(),y=.10+.02*R();f.stueck(x,h(x,0)+y,0,n(.030));
   f.rohr([v3(x-q,h(x-q,-l)+y,-l),v3(x,h(x,0)+y+.02,0),v3(x+q,h(x+q,l)+y,l)],[r*.6,r,r*1.1],HASEL,0,{seg:6,sub:4,rau:.08})}
  // Reisig: duenne verzweigte Zweige mit Blaettern
  for(let i=0;i<30;i++){const w=i*2.4+R(),q=Math.sqrt((i+.5)/30)*1.02,x=Math.sin(w)*a*q,z=Math.cos(w)*b*q,d=R()*6.28,L=.32+.35*R(),y=.125+.05*R(),dx=Math.sin(d),dz=Math.cos(d);{const k=Math.min(1,.95/q);f.stueck(x*k,h(x,z)+y,z*k,n(.010))}/* auch die Zweige am Rand fallen mit */
   const p=[v3(x-dx*L,h(x-dx*L,z-dz*L)+y-.03,z-dz*L),v3(x,h(x,z)+y+.02,z),v3(x+dx*L,h(x+dx*L,z+dz*L)+y,z+dz*L)];f.rohr(p,[.008,.006,.0025],HASEL,0,{seg:5,sub:2});
   for(let j=0;j<4;j++){const t=.2+.75*R(),s=j%2?1:-1,B=v3().copy(p[0]).lerp(p[2],t);B.y+=.03;const e=v3(dx+s*dz*1.1,.25+.3*R(),dz-s*dx*1.1).normalize();f.rohr([B,v3().copy(B).addScaledVector(e,.14+.10*R())],[.004,.0015],HASEL,0,{seg:4});
    for(let k=0;k<4;k++)blatt(f,v3().copy(B).addScaledVector(e,.03+.05*k),v3(e.x+(R()-.5),.1+.3*R(),e.z+(R()-.5)).normalize(),v3((R()-.5)*.7,1,(R()-.5)*.7).normalize(),.055+.03*R(),LAUB[R()*6|0])}}
  // lose Blaetter in kleinen Lagen; jedes faellt fuer sich, sonst schwebt das Laub der Lagen am Rand ueber dem Loch
  for(let i=0;i<78;i++){const w=i*2.4+.7,q=Math.sqrt((i+.5)/78)*1.14,x=Math.sin(w)*a*q,z=Math.cos(w)*b*q,r0=n(.0036);
   for(let k=0;k<16;k++){const X=x+(R()-.5)*.44,Z=z+(R()-.5)*.44,d=R()*6.28;f.stueck(X,h(X,Z)+.15,Z,r0+k*.0002);blatt(f,v3(X,h(X,Z)+.125+.05*R(),Z),v3(Math.sin(d),(R()-.5)*.3,Math.cos(d)).normalize(),v3((R()-.5)*.6,1,(R()-.5)*.6).normalize(),.075+.065*R(),LAUB[R()*6|0])}}
  return f}
 // Baufortschritt 0..1: erst wird gegraben, dann abgedeckt
 stufe(k){this.k=k;const d=ss(k,0,.72);this.gemein.uTief.value=mix(.10,1,d);this.tiefe=GRUBE.tief*this.gemein.uTief.value;const w=mix(.55,1,ss(k,0,.45));for(const m of[this.napf,this.mund])m.material.uniforms.uWeit.value=w;
  this.rand.visible=k>.30;this.rand.position.y=mix(-.12,0,ss(k,.28,.5));this.haufen.position.y=mix(-.30,0,ss(k,.05,.7))-.17*ss(k,.8,1);
  this.decke.visible=k>.74;this.decke.material.uniforms.uBau.value=kl((k-.74)/.26,0,1)*1.08/* ueber 1, sonst schweben die letzten Lagen 22 cm hoch */}
 // Decke bricht: zeit in Sekunden seit dem Einbruch, wo in Koordinaten der Grube
 bruch(zeit,x=0,z=0){if(this.licht)this.licht.value=mix(1,.46,ss(zeit,.15,.8));const u=this.decke.material.uniforms;u.uFall.value=zeit;if(zeit<0)u.uAchse.value.set(GRUBE.quer,GRUBE.lang,0,0);else u.uAchse.value.set(GRUBE.quer,GRUBE.lang,x,z)}
 // Lage eines Punkts in Halbachsen der Oeffnung: [quer, laengs, Abstand]; unter 1 liegt er in der Oeffnung
 innen(x,z){const{x:X,z:Z,yaw}=this.o,c=Math.cos(yaw),s=Math.sin(yaw),dx=x-X,dz=z-Z,u=(dx*c-dz*s)/GRUBE.quer,v=(dx*s+dz*c)/GRUBE.lang;return[u,v,Math.hypot(u,v)]}
 // Waende fuer die Koerperphysik: schiebt einen Punkt unter dem Rand nach innen und nennt die Hoehe des Bodens dort
 halte(p){const{x,z}=this.o,t=this.tiefe,g=this.W.hoehe(p.x,p.z),r=this.innen(p.x,p.z)[2];/* ein Geweih ist breiter als die Grube: es liegt draussen und am Boden auf, aber sanft (hoechstens 5 mm je Durchgang), sonst sprengt es den Koerper hinaus */
  if(p.horn){const d=g-p.y;if(r>.92&&d>.45){const k=.002/Math.max(.5,Math.hypot(p.x-x,p.z-z));p.x+=(x-p.x)*k;p.z+=(z-p.z)*k}
   const H=r>=.97&&d<=.45?g:g-t*Math.min(1,Math.sqrt(Math.max(0,.97-r)/.17+(r>.97?1:0)));return Math.min(H,p.y+.005)}
  /* der Rand gibt nach: was gleich nach dem Einbruch noch draussen aufliegt, rutscht hinterher. Tief unter dem Rand ist es die Wand, sonst schnellt der Koerper hinauf */if(r>=.97&&g-p.y<.35){const u=this.decke.material.uniforms.uFall.value;if(u>=0&&u<RUTSCH.dauer&&p.ox!==undefined&&p.y-g<.4){const k=RUTSCH.k*(1-ss(u,RUTSCH.dauer*.6,RUTSCH.dauer))/Math.max(.5,Math.hypot(p.x-x,p.z-z)),e=(x-p.x)*k,f=(z-p.z)*k;p.x+=e;p.ox+=e;p.z+=f;p.oz+=f}return g}const d=g-p.y;let q=r;
  if(d>.04){const w=.97-.17*Math.pow(Math.min(1,d/t),2)-p.r*.5;if(r>w){const k=w/r;p.x=x+(p.x-x)*k;p.z=z+(p.z-z)*k;q=w}}
  // derselbe Boden wie in der Wanne: der Hang laeuft nach unten hin aus
  const y0=this.g.position.y,e=Math.min(1,Math.sqrt((.97-q)/.17));
  return y0+(g-y0)*(1-.8*e*e)-t*e}
 // was in der Grube liegt, wird vor dem Gelaende gezeichnet; licht wird dunkler, je tiefer es liegt
 hinein(g){this.licht??={value:1};g.traverse(m=>{if(m.isMesh){m.userData.ro??=m.renderOrder;m.renderOrder=IN+m.userData.ro*.1;if(m.material.uniforms?.uDunkel)m.material.uniforms.uDunkel=this.licht}})}
 heraus(g){g.traverse(m=>{if(m.isMesh&&m.userData.ro!==undefined)m.renderOrder=m.userData.ro})}
 weg(){this.K.D.remove(this.g);for(const m of this.g.children){m.geometry.dispose()}}}

// ---------- Schlinge ----------
// Stelle des gebogenen Stamms in der Hoehe L (gleiche Rechnung wie im Eckenprogramm)
export function bogen(k,L){let y=0,z=0;for(let i=0;i<8;i++){const t=L*(i+.5)/8,w=k*t*(.55+.75*t);y+=Math.cos(w)*L/8;z+=Math.sin(w)*L/8}return[y,z]}
export const SCHLINGE={lang:2.35,wurzel:-1.42,gespannt:.30,frei:.035,beute:.17,hoch:.17};
export class Schlinge{
 constructor(K,W,o){this.K=K;this.W=W;this.o=o;const{x,z,yaw,saat}=o,R=zufall(saat*5381+7),h=boden(W,x,z,yaw),S=SCHLINGE;
  const g=this.g=new T.Group;g.position.set(x,W.hoehe(x,z),z);g.rotation.y=yaw;K.D.add(g);
  {const f=new Form,L=S.lang;f.rohr([v3(0,-.18,0),v3(.006,.5,0),v3(-.008,1.1,.004),v3(.004,1.7,0),v3(0,L,0)],[.042,.034,.026,.017,.006],HASEL,0,{seg:9,sub:5,rau:.05});
   for(let i=0;i<13;i++){const y=.80+i*.118,w=i*2.4+R(),l=.24+.30*R()*(1.3-y/L),d=v3(Math.sin(w),.75,Math.cos(w)).normalize(),o=v3(0,y,0),e=v3().copy(o).addScaledVector(d,l);f.rohr([o,v3().copy(o).addScaledVector(d,l*.5).add(v3(0,.01,0)),e],[.008,.006,.002],HASEL,0,{seg:5,sub:2});
    for(let k=0;k<9;k++){const q=.22+.095*k,s=k%2?1:-1,D=v3(d.x+s*d.z*.9,.35,d.z-s*d.x*.9).normalize();blatt(f,v3().copy(o).addScaledVector(d,l*q),D,v3(-D.x*.3,1,-D.z*.3).normalize(),.075+.035*R(),LAUB[[3,5,1,3][R()*4|0]])}}
   this.baum=netz(f,stoff(W,{biege:1}),2,0,1,3);this.baum.position.set(0,h(0,S.wurzel),S.wurzel);g.add(this.baum)}
  // Pflock mit Haken, zwei Gabeln und Reisig, das den Durchlass verengt
  {const f=new Bau;f.rohr([v3(.13,h(.13,0)-.10,.01),v3(.128,h(.13,0)+.10,.012),v3(.122,h(.13,0)+.185,.006)],[.020,.019,.015],HASEL,0,{seg:8,sub:3});f.rohr([v3(.124,h(.13,0)+.155,.008),v3(.09,h(.13,0)+.145,.004),v3(.075,h(.13,0)+.118,.002)],[.008,.007,.004],SCHNITT,5,{seg:6,sub:3});
   for(const s of[-1,1])for(let i=0;i<20;i++){const X=s*(.18+.034*i+.03*R()),Z=(R()-.5)*.22,H=.40+.28*R(),q=(R()-.5)*.42,p=[v3(X,h(X,Z)-.05,Z),v3(X+q*.35,h(X,Z)+H*.5,Z+q*.2),v3(X+q,h(X,Z)+H,Z+q*.5)];f.rohr(p,[.017,.013,.005],i%2?HASEL:RINDE,0,{seg:6,sub:3,rau:.06});
    for(let k=0;k<3;k++){const o=v3().copy(p[0]).lerp(p[2],.35+.22*k),w=R()*6.28,D=v3(Math.sin(w),.7,Math.cos(w)).normalize(),l=.10+.10*R();f.rohr([o,v3().copy(o).addScaledVector(D,l)],[.006,.002],HASEL,0,{seg:4});for(let j=0;j<4;j++){const e=v3(D.x+(R()-.5)*1.4,.3,D.z+(R()-.5)*1.4).normalize();blatt(f,v3().copy(o).addScaledVector(D,l*(.3+.23*j)),e,v3(-e.x*.3,1,-e.z*.3).normalize(),.06+.035*R(),LAUB[R()*6|0])}}}
   this.werk=netz(f,stoff(W),2,0,1,3);g.add(this.werk)}
  // Schnur: gerade Strecken von Punkt zu Punkt; Schlinge als Ring
  const seil=new Form;seil.rohr([v3(0,0,0),v3(0,1,0)],1,SCHNUR,4,{seg:5,deckel:0,sub:1});this.mS=stoff(W,{biege:1});this.seile=[0,1].map(()=>{const m=netz(seil,this.mS,2,0,1);m.frustumCulled=false;g.add(m);return m});
  {const f=new Form,P=[];for(let i=0;i<=20;i++){const w=i/20*Math.PI*2;P.push(v3(Math.sin(w)*.095,S.hoch+Math.cos(w)*.105,.004*Math.sin(w*3)))}f.rohr(P,.0085,SCHNUR,4,{seg:6,sub:1,deckel:0});this.ring=netz(f,this.mS,2,0,1);this.ring.position.y=h(0,0);g.add(this.ring)}
  this.h=h;this.k=S.gespannt;this.v=0;this.stufe(1);this.lage('scharf')}
 spitze(o=new V){const[y,z]=bogen(this.k,SCHLINGE.lang-.10);return o.set(0,this.baum.position.y+y,this.baum.position.z+z)}
 seil(i,a,b,r=.0075){const m=this.seile[i],d=v3().subVectors(b,a),l=d.length();m.visible=l>.01;m.position.copy(a);m.quaternion.setFromUnitVectors(v3(0,1,0),d.multiplyScalar(1/(l||1)));m.scale.set(r,l,r)}
 lage(z){this.zust=z;this.zeige()}
 // Baum und Schnur zur jetzigen Biegung k; am: Punkt am Tier (Koordinaten der Falle) oder null
 zeige(am=null){this.baum.material.uniforms.uBieg.value=this.k;const s=this.spitze(),y0=this.h(0,0);
  if(this.zust==='scharf'){const p=v3(.10,y0+.15,.004);this.seil(0,s,p);this.seil(1,p,v3(0,y0+SCHLINGE.hoch+.105,0));this.ring.visible=true;this.ring.position.set(0,y0,0);this.ring.scale.setScalar(1)}
  else if(am){this.seil(0,s,am);this.seile[1].visible=false;this.ring.visible=false}
  else{const e=v3(s.x+.03,Math.max(y0+.12,s.y-.62),s.z+.05);this.seil(0,s,e);this.seile[1].visible=false;this.ring.visible=true;this.ring.scale.set(.34,.5,.5);this.ring.position.set(e.x,e.y-(SCHLINGE.hoch+.105)*.5,e.z)}}
 // k0: Ruhelage, zu der der Baum federt
 feder(dt,k0,steif=90,daempf=5.5,am=null){const n=Math.max(1,Math.ceil(dt/.008)),h=dt/n;for(let i=0;i<n;i++){this.v+=((k0-this.k)*steif-this.v*daempf)*h;this.k+=this.v*h}this.k=kl(this.k,-.05,.36);this.zeige(am)}
 stufe(k){const S=SCHLINGE;this.werk.visible=k>.25;this.ring.visible=k>.92;this.k=mix(S.frei,S.gespannt,ss(k,.45,.92));this.zust=k>=1?'scharf':'bau';this.zeige(k>.45&&k<1?v3(.10,this.h(0,0)+.15,.004):null);if(k<.45)this.seile[0].visible=false}
 weg(){this.K.D.remove(this.g);for(const m of this.g.children)m.geometry.dispose()}}

// ---------- Schlagfalle ----------
export const PLATTE={l:1.02,auf:.62,zu:.03,hinten:-.52};
// Platte, zwei Lasten und zwei Widerlager teilen sich ein Felsnetz der Welt: [Mitte x,y,z, Breite, Hoehe, Laenge, Drehung]; die ersten drei kippen mit
const FELS='fels14',STEINE=[[0,.02,.53,1.02,.20,1.12,0],[.17,.19,.66,.36,.22,.32,1.1],[-.21,.18,.46,.32,.20,.30,2.7],[.31,.02,-.06,.30,.20,.27,.6],[-.29,.02,-.05,.31,.20,.28,4.1]];
export class Schlag{
 constructor(K,W,o){this.K=K;this.W=W;this.o=o;const{x,z,yaw,saat}=o,R=zufall(saat*4241+3),h=this.h=boden(W,x,z,yaw),P=PLATTE;
  const g=this.g=new T.Group;g.position.set(x,W.hoehe(x,z),z);g.rotation.y=yaw;K.D.add(g);
  {const G=W.G[FELS],n=STEINE.length,q=G.lod[1].clone(),e=new Float32Array(n*3);for(let i=0;i<n;i++)e.set([G.schicht,R(),0],i*3);q.setAttribute('iX',new T.InstancedBufferAttribute(e,3));this.steine=lagen(new T.InstancedMesh(q,W.mFels,n),0,1,3);this.steine.renderOrder=2;this.steine.frustumCulled=false;q.computeBoundingBox();const B=q.boundingBox,m=B.getCenter(new V),g_=B.getSize(new V);this.norm=new T.Matrix4().makeScale(1/g_.x,1/g_.y,1/g_.z).multiply(new T.Matrix4().makeTranslation(-m.x,-m.y,-m.z));K.D.add(this.steine);this.achse=v3(0,h(0,P.hinten)+.075,P.hinten);g.updateMatrixWorld(true)}
  // Widerlager, zwei Fuehrungsstangen, Erdkante
  {const f=new Bau;for(const s of[-1,1])f.rohr([v3(s*.56,h(s*.56,.1)-.1,.06),v3(s*.555,h(s*.56,.1)+.35,.05),v3(s*.55,h(s*.56,.1)+.72,.04)],[.027,.025,.018],s>0?HASEL:RINDE,0,{seg:8,sub:4,rau:.07});
   for(let i=0;i<22;i++){const w=R()*6.28,q=.45+.45*R(),X=Math.sin(w)*q,Z=Math.cos(w)*q*.9,d=R()*6.28;blatt(f,v3(X,h(X,Z)+.012+.012*R(),Z),v3(Math.sin(d),.05,Math.cos(d)).normalize(),v3((R()-.5)*.5,1,(R()-.5)*.5).normalize(),.06+.03*R(),LAUB[R()*6|0])}
   this.werk=netz(f,stoff(W),2,0,1,3);g.add(this.werk)}
  // Stellholz in Form einer 4: Pfosten, Schraege, Koederstock. Liegt nach dem Schlag zerbrochen daneben
  const y0=h(0,.34),oben=P.l*Math.sin(P.auf)*.80,sz=P.hinten+P.l*Math.cos(P.auf)*.80;
  {const f=new Bau;f.rohr([v3(0,y0-.02,sz+.10),v3(.004,y0+oben*.55,sz+.095),v3(0,y0+oben*.82,sz+.085)],[.024,.022,.017],HASEL,0,{seg:8,sub:3});f.rohr([v3(-.004,y0+oben*.80,sz+.13),v3(0,y0+oben*.90,sz+.02),v3(.003,y0+oben*.99,sz-.06)],[.018,.018,.015],SCHNITT,5,{seg:7,sub:3});f.rohr([v3(0,y0+oben*.79,sz+.15),v3(.012,y0+oben*.48,sz+.17),v3(.006,y0+.155,sz+.155)],[.015,.015,.013],SCHNITT,5,{seg:7,sub:3});f.rohr([v3(.006,y0+.16,sz+.17),v3(.004,y0+.145,sz-.05),v3(0,y0+.125,sz-.30)],[.016,.015,.010],SCHNITT,5,{seg:7,sub:3});this.holz=netz(f,stoff(W),2,0,1);g.add(this.holz)}
  {const f=new Bau;for(const[X,Z,w,l]of[[-.62,.42,.6,.30],[.58,.55,2.1,.26],[.10,.70,1.5,.24]]){const y=h(X,Z)+.014,dx=Math.sin(w)*l*.5,dz=Math.cos(w)*l*.5;f.rohr([v3(X-dx,y,Z-dz),v3(X+dx,y+.006,Z+dz)],[.019,.014],Z>.5?SCHNITT:HASEL,Z>.5?5:0,{seg:7})}this.rest=netz(f,stoff(W),2,0,1);g.add(this.rest)}
  this.w=P.auf;this.v=0;this.stufe(1);this.lage('scharf')}
 lage(z){this.zust=z;const auf=z==='scharf';this.holz.visible=auf;this.rest.visible=!auf&&z!=='bau';this.w=auf?PLATTE.auf:this.boden();this.v=0;this.kipp()}
 // Lage der Steine zum Winkel w
 kipp(){const m=new T.Matrix4,q=new T.Quaternion,X=v3(1,0,0),Y=v3(0,1,0),t=new T.Quaternion().setFromAxisAngle(X,-this.w);STEINE.forEach(([x,y,z,a,b,c,w],i)=>{const o=v3(x,y,z);q.setFromAxisAngle(Y,w);if(i<3){o.applyQuaternion(t);q.premultiply(t)}o.add(this.achse);this.steine.setMatrixAt(i,m.compose(o,q,v3(a,b,c)).multiply(this.norm).premultiply(this.g.matrixWorld))});this.steine.instanceMatrix.needsUpdate=true}
 boden(){return PLATTE.zu+(this.beute||0)}
 // Platte faellt; true beim Aufschlag
 fall(dt){const b=this.boden();if(this.w<=b)return false;this.holz.visible=false;this.rest.visible=true;this.v+=dt*13;this.w-=this.v*dt;const auf=this.w<=b;if(auf)this.w=b;this.kipp();return auf}
 stufe(k){this.werk.visible=k>.10;this.steine.visible=k>.30;this.holz.visible=k>.62;this.rest.visible=false;this.zust=k>=1?'scharf':'bau';this.w=mix(PLATTE.zu,PLATTE.auf,ss(k,.45,.90));this.kipp()}
 weg(){this.K.D.remove(this.g);this.K.D.remove(this.steine);this.steine.dispose();this.steine.geometry.dispose();for(const m of this.g.children)m.geometry.dispose()}}
export const MODELL={schlinge:Schlinge,schlag:Schlag,grube:Grube};

// ---------- Kleinzeug ----------
// Koeder am Stellholz oder hinter der Schlinge
const KOEDERFARBE={beere:[.34,.05,.06],wurzel:[.42,.25,.12],korn:[.58,.44,.18],fleisch:[.30,.075,.055]};
export class Koeder{
 constructor(K,W,F){this.K=K;const h=boden(W,F.x,F.z,F.yaw),f=new Bau,R=zufall(F.saat+77),c=KOEDERFARBE[F.koeder]||KOEDERFARBE.wurzel,z0=F.art==='schlag'?.22:-.30;
  const n={beere:9,korn:11,wurzel:4,fleisch:1}[F.koeder]||4;
  for(let i=0;i<n;i++){const w=i*2.4,q=.018*Math.sqrt(i)*(F.koeder==='wurzel'?1.5:1),x=Math.sin(w)*q*1.6,z=z0+Math.cos(w)*q*1.6,y=h(x,z)+.012;
   if(F.koeder==='beere')f.rohr([v3(x,y-.006,z),v3(x,y+.006,z),v3(x,y+.013,z)],[.005,.010,.004],c,1,{seg:6,sub:2});
   else if(F.koeder==='korn')blatt(f,v3(x,y,z),v3(Math.sin(w*3),.25,Math.cos(w*3)).normalize(),v3(0,1,0),.045,c);
   else if(F.koeder==='fleisch')f.rohr([v3(-.05,y+.005,z),v3(-.01,y+.022,z+.012),v3(.05,y+.012,z-.008)],[.016,.036,.014],c,5,{seg:8,sub:4});
   else{const a=R()*6.28,l=.055+.03*R();f.rohr([v3(x-Math.sin(a)*l,y,z-Math.cos(a)*l),v3(x,y+.008,z),v3(x+Math.sin(a)*l,y,z+Math.cos(a)*l)],[.013,.011,.002],c,5,{seg:6,sub:3})}}
  this.m=netz(f,stoff(W),2,0,1);this.m.position.set(F.x,W.hoehe(F.x,F.z),F.z);this.m.rotation.y=F.yaw;K.D.add(this.m)}
 weg(){this.K.D.remove(this.m);this.m.geometry.dispose()}}
// Was ein Dieb uebrig laesst: ein paar Knochen und Flocken oder Federn
export class Reste{
 constructor(K,W,F){this.K=K;const h=boden(W,F.x,F.z,F.yaw),f=new Bau,R=zufall(F.saat+5),huhn=F.war==='huhn',c=huhn?[.46,.38,.28]:[.40,.32,.24],z0=F.art==='schlag'?.75:.1;
  for(let i=0;i<26;i++){const w=R()*6.28,q=.05+.42*R()*R()+.1*R(),x=Math.sin(w)*q,z=z0+Math.cos(w)*q,d=R()*6.28;blatt(f,v3(x,h(x,z)+.015+.015*R(),z),v3(Math.sin(d),.12,Math.cos(d)).normalize(),v3((R()-.5)*.8,1,(R()-.5)*.8).normalize(),(huhn?.075:.045)*(.7+.6*R()),i%4?c:[.66,.62,.55])}
  for(let i=0;i<6;i++){const w=R()*6.28,q=.06+.20*R(),x=Math.sin(w)*q,z=z0+Math.cos(w)*q,d=R()*6.28,l=.03+.035*R(),dx=Math.sin(d)*l,dz=Math.cos(d)*l,y=h(x,z)+.012;f.rohr([v3(x-dx,y,z-dz),v3(x-dx*.6,y+.002,z-dz*.6),v3(x+dx*.6,y+.004,z+dz*.6),v3(x+dx,y+.003,z+dz)],[.0065,.0035,.0035,.006],[.62,.55,.43],5,{seg:6,sub:2})}
  this.m=netz(f,stoff(W),2,0,1);this.m.position.set(F.x,W.hoehe(F.x,F.z),F.z);this.m.rotation.y=F.yaw;K.D.add(this.m)}
 weg(){this.K.D.remove(this.m);this.m.geometry.dispose()}}

// Umriss auf dem Boden beim Aussuchen, durch das Gras hindurch sichtbar
const RN=64;
export class Ring{
 constructor(K,W){this.K=K;this.W=W;const g=new T.BufferGeometry,q=new Float32Array((RN+1)*3),ix=[];
  g.setAttribute('position',this.p=new T.BufferAttribute(new Float32Array((RN+1)*9),3));g.setAttribute('k',new T.BufferAttribute(new Float32Array((RN+1)*3).map((_,i)=>i%3/2),1));g.setAttribute('w',new T.BufferAttribute(q.map((_,i)=>(i/3|0)/RN),1));
  for(let i=0;i<RN;i++)for(let j=0;j<2;j++){const a=i*3+j;ix.push(a,a+1,a+3,a+1,a+4,a+3)}g.setIndex(ix);
  const m=material({name:'fallenring',transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,uniforms:{uF:{value:new T.Vector3},uA:{value:0}},v:`attribute float k,w;varying float vK,vW;varying vec3 vP;void main(){vK=k;vW=w;vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
   f:`varying float vK,vW;varying vec3 vP;uniform vec3 uF;uniform float uA;void main(){if(uPass>.5)discard;float s=smoothstep(.0,.30,vK)*smoothstep(1.,.70,vK),n=texture(uRausch,vec2(vW*3.,vK*.3)).g;s*=.55+.7*n;float a=s*uA*(.75+.25*sin(vW*75.4+uZeit*1.2));if(a<.01)discard;gl_FragColor=vec4(nebel(uF,vP),a);}`});
  this.u=m.uniforms;this.m=lagen(new T.Mesh(g,m),0);this.m.frustumCulled=false;this.m.renderOrder=940;this.m.visible=false;K.D.add(this.m)}
 // g: Guete 0..1, unter 0 geht es hier nicht; art null blendet aus
 zeige(art,x,z,yaw,g){this.m.visible=!!art;if(!art)return;const W=this.W,[a,b]=art==='grube'?[GRUBE.quer*1.12,GRUBE.lang*1.10]:art==='schlag'?[.66,.80]:[.62,.50],c=Math.cos(yaw),s=Math.sin(yaw),A=this.p.array;
  for(let i=0;i<=RN;i++){const w=i/RN*Math.PI*2,u=Math.sin(w),v=Math.cos(w);for(let j=0;j<3;j++){const q=1+(j-1)*.09/((a+b)/2),X=u*a*q,Z=v*b*q,px=x+X*c+Z*s,pz=z-X*s+Z*c;A.set([px,W.hoehe(px,pz)+.05,pz],(i*3+j)*3)}}
  this.p.needsUpdate=true;this.u.uA.value=.9;if(g<0)this.u.uF.value.set(1.5,.16,.06);else this.u.uF.value.set(mix(1.05,1.15,g),mix(.42,.95,g),mix(.12,.42,g))}}

// Haende des Spielers beim Bauen: binden mit beiden Haenden, graben mit einer Hacke aus Geweih
export class Haende{
 constructor(J){this.J=J;const g=this.g=new T.Group;g.visible=false;J.wurzel.add(g);
  this.r=new Glied(J.K,'haken',1);this.l=new Glied(J.K,'haken',-1);g.add(this.l.o);
  this.hr=new T.Group;this.hr.add(this.r.o);g.add(this.hr);
  this.faust=new Glied(J.K,'faust',-1);this.gh=new T.Group;this.gh.add(this.faust.o);
  const f=new Form;f.rohr([v3(0,-.16,0),v3(.004,.05,.004),v3(-.006,.26,.0),v3(.002,.43,-.02),v3(0,.50,-.05)],[.019,.017,.018,.022,.026],[.46,.36,.24],2,{seg:9,sub:5,rau:.12});
  f.rohr([v3(0,.44,-.02),v3(0,.475,-.13),v3(0,.44,-.25),v3(0,.36,-.34)],[.024,.019,.013,.003],[.52,.43,.31],2,{seg:9,sub:6,rau:.10});
  this.gh.add(lagen(new T.Mesh(f.geo(),J.mat),0));g.add(this.gh);
  this.seil=lagen(new T.Mesh(new Form().rohr([v3(0,0,0),v3(.03,.5,.01),v3(0,1,0)],.0035,SCHNUR,4,{seg:6,sub:4}).geo(),J.mat),0);g.add(this.seil)}
 // Hand o so drehen, dass der Unterarm zum Ellbogen e zeigt und die Handflaeche nach h; s: 1 rechts, -1 links
 lege(o,glied,s,p,e,h){
  const a=glied.ri.clone();a.x*=s;
  const d=v3().subVectors(e,p).normalize(),b=v3(-s,0,0).addScaledVector(a,s*a.x).normalize(),f=v3().copy(h).addScaledVector(d,-h.dot(d)).normalize();
  const A=new T.Matrix4().makeBasis(a,b,v3().crossVectors(a,b)),B=new T.Matrix4().makeBasis(d,f,v3().crossVectors(d,f));
  o.position.copy(p);o.quaternion.setFromRotationMatrix(B.multiply(A.transpose()));
  glied.arm.quaternion.identity()}
 zeige(wie,t=0,hieb=0){const g=this.g;g.visible=!!wie;if(!wie)return;const ein=ss(t,0,.35),y0=-(1-ein)*.45,b=wie==='binden';this.l.o.visible=this.hr.visible=this.seil.visible=b;this.gh.visible=!b;
  // Handruecken nach oben, Finger zueinander: ziehen, drehen, nachgreifen
  if(b){
   const w=t*3.1,q=Math.sin(w),k=Math.cos(w*.5),zu=Math.max(0,q),dreh=Math.sin(w*2)*Math.max(0,-q);
   this.lege(this.hr,this.r,1,_p.set(.070+.055*zu,-.212+.012*k+.010*zu+y0,-.475+.018*q),EL.r,_q.set(-.75+.30*dreh,-.85,-.15));
   this.lege(this.l.o,this.l,-1,_p.set(-.078-.045*zu,-.216-.012*k+y0,-.460-.014*q),EL.l,_q.set(.70-.30*dreh,-.85,-.15));
   // die Schnur zwischen den Fingern
   const A=this.l.o.position,d=_p.copy(this.hr.position).sub(A),l=d.length();
   this.seil.position.copy(A).addScaledVector(d,-.25);this.seil.scale.set(1,l*1.5,1);this.seil.quaternion.setFromUnitVectors(_q.set(0,1,0),d.normalize())}
  else{const s=hieb<.24?mix(0,-.55,ss(hieb,0,.24)):hieb<.36?mix(-.55,1,(hieb-.24)/.12):mix(1,0,ss(hieb,.48,.80));this.gh.position.set(.20-.10*Math.max(0,s),-.30+y0-.05*s,-.50-.12*Math.max(0,s));this.gh.rotation.set(-.25-1.05*s,.12+.10*s,-.10+.12*s,'YXZ');this.faust.ellbogen(this.gh,EL.h)}}}
const _p=v3(),_q=v3(),EL={r:v3(.30,-.52,.02),l:v3(-.30,-.53,.02),h:v3(.35,-.55,.10)};
