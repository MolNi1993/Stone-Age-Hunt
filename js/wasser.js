// Wasser: Oberflaeche von oben und von unten, Unterwasserbild, Lichtnetz (Kaustik), Becken im Flussbett
import {T,U,Q,LICHT,material} from './kern.js';
import {WEIT} from './modus.js';import {fluss,BECKEN,SEE,imSee} from './plaetze.js';export {fluss,BECKEN,SEE,imSee};
const AB='vec3(.245,.128,.122)',STREU='vec3(.0077,.0130,.0116)';
// Wellennormale; see: 0 Fluss, 1 See
const WELLE=/*glsl*/`uniform vec4 uRing[6];
float fl(float z){return 70.*sin(z/310.)+38.*sin(z/137.+1.1)-40.;}
float seeF(vec2 q){return ${WEIT?'max(smoothstep(18.,46.,abs(q.x-fl(q.y))),':'('}smoothstep(200.,120.,length((q-vec2(-215.,470.))/vec2(1.25,1.))));}
vec2 stroem(vec2 q,float see){return normalize(vec2((fl(q.y+4.)-fl(q.y-4.))/8.,1.))*mix(.55,.03,see);}
vec3 welleN(vec2 q,float L,float see,vec2 st){float ph=uZeit*.35;float f1=fract(ph),f2=fract(ph+.5);vec2 a=vec2(0.);for(int i=0;i<2;i++){float f=i==0?f1:f2;float w=1.-abs(f*2.-1.);vec2 u=q-st*f*3.;
  vec4 n0=texture(uRausch,u*.11+float(i)*.37),nx=texture(uRausch,(u+vec2(.15,0.))*.11+float(i)*.37),ny=texture(uRausch,(u+vec2(0.,.15))*.11+float(i)*.37);vec4 m0=texture(uRausch,u*.42+uZeit*.012),mx_=texture(uRausch,(u+vec2(.05,0.))*.42+uZeit*.012),my=texture(uRausch,(u+vec2(0.,.05))*.42+uZeit*.012);a+=w*(vec2(nx.r-n0.r,ny.r-n0.r)*1.8+vec2(mx_.g-m0.g,my.g-m0.g)*1.3);}
 float ruhe=mix(1.,.32+uWind.z*.5,see);a*=ruhe*mix(1.,.35,smoothstep(20.,200.,L));for(int i=0;i<6;i++){vec4 r=uRing[i];if(r.z<0.)continue;vec2 o=q-r.xy;float l=length(o),w=r.z*1.5;float k=sin((l-w)*14.)*exp(-pow((l-w)*2.2,2.))*r.w*exp(-r.z*1.2);a+=o/(l+.01)*k*.5;}
 return normalize(vec3(-a.x,1.,-a.y));}`;
const KAUSTIK=/*glsl*/`
float kau(vec2 p){float t=uZeit*.62+23.;p+=(texture(uRausch,p*.017).rg-.5)*2.6;vec2 a=mod(p*1.75,6.28318)-250.;vec2 i=a;float c=1.;for(int n=0;n<4;n++){float q=t*(1.-(3.5/float(n+1)));i=a+vec2(cos(q-i.x)+sin(q+i.y),sin(q-i.y)+cos(q+i.x));c+=1./length(vec2(a.x/(sin(i.x+q)/.005),a.y/(cos(i.y+q)/.005)));}c/=4.;c=1.17-pow(c,1.4);return pow(abs(c),8.);}
vec3 sonneW(){return -refract(-uSonne,vec3(0.,1.,0.),.752);}
// Aufhellung eines besonnten Punktes unter Wasser
float netz(vec3 g){float t=uPegel-g.y;if(t<.01)return 1.;vec3 s=sonneW();vec2 e=g.xz+s.xz/max(s.y,.3)*t;float k=min(kau(e)*1.15,2.4);float f=smoothstep(.02,.55,t)*exp(-t*.16);return mix(1.,.62+1.75*k,f*smoothstep(.05,.30,uSonne.y));}`;
export function baueWasser(W,GEL){const K=W.K;const uw=W.uw={tFarbe:{value:null},tTiefe:{value:null},tSp:{value:null},iPV:{value:new T.Matrix4},PV:{value:new T.Matrix4},spM:{value:new T.Matrix4},uGr:{value:new T.Vector2},uRing:{value:Array.from({length:6},()=>new T.Vector4(0,0,-1,0))},...(WEIT?{uFW:{value:0}}:{})};
 const v=`${WEIT?'uniform vec2 uWM;':''}varying vec3 vP;void main(){vP=vec3(position.x,uPegel,position.y);${WEIT?'vP.xz+=uWM;':''}gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,kopf=GEL+`${WEIT?'uniform float uFW;':''}varying vec3 vP;uniform sampler2D tFarbe,tTiefe,tSp;uniform mat4 iPV,PV,spM;uniform vec2 uGr;`+WELLE+KAUSTIK;
 // ---- von oben ----
 W.wM=material({name:'wasser',side:T.DoubleSide,depthTest:false,depthWrite:false,uniforms:{...W.t,...uw},v,f:kopf+`
void main(){vec2 s=gl_FragCoord.xy/uGr;float d=texture(tTiefe,s).r;if(d<gl_FragCoord.z)discard;vec4 c4=iPV*vec4(vec3(s,d)*2.-1.,1.);vec3 g=c4.xyz/c4.w;vec3 V=cameraPosition-vP;float L=length(V);V/=L;float dick=distance(g,vP);vec2 q=vP.xz;
 float see=seeF(q);vec2 st=stroem(q,see);vec3 n=welleN(q,L,see,st);float boden=vP.y-hoehe(q);
 vec2 br=s+n.xz*.055*min(1.,dick*.8)/(1.+L*.05);float d2=texture(tTiefe,br).r;if(d2<gl_FragCoord.z)br=s;else{c4=iPV*vec4(vec3(br,d2)*2.-1.,1.);g=c4.xyz/c4.w;dick=distance(g,vP);}vec3 unten=texture(tFarbe,br).rgb;float sh=schatten(vP,vec3(0.,1.,0.));vec3 oben=umgebung(vec3(0.,1.,0.));
 float hell=dot(uSonneF,vec3(.33))*max(uSonne.y,0.);hell=hell/(hell+dot(oben,vec3(.33)));if(L<70.)unten*=1.+(netz(g)-1.)*sh*hell*smoothstep(70.,35.,L);
 vec3 ab=exp(-dick*${AB});vec3 tr=${STREU}*(oben+uSonneF*max(uSonne.y,0.));float fl=smoothstep(.05,.8,uPegel);ab=mix(ab,ab*exp(-dick*vec3(1.1,1.3,1.7)),fl);tr=mix(tr,vec3(.030,.022,.013)*(oben+uSonneF*max(uSonne.y,0.)),fl);vec3 c=unten*ab+tr*(1.-ab);
 vec4 sp=spM*vec4(vP+vec3(n.x,0.,n.z)*2.2,1.);vec2 su=sp.xy/sp.w;vec3 R=texture(tSp,clamp(su,.002,.998)).rgb;${WEIT?'if(uFW>.5){vec3 rr=reflect(-V,n);rr.y=abs(rr.y);R=himmelTief(rr,1.);}':''}float nv=sat(dot(n,V));float F=.02+.98*pow(1.-nv,5.);c=mix(c,R,F);c+=uSonneF*sh*min(ggx(n,V,uSonne,.09),60.)*sat(dot(n,uSonne))*(.02+.98*pow(1.-sat(dot(normalize(V+uSonne),V)),5.));
 float sch=smoothstep(.62,.80,texture(uRausch,(q-st*uZeit*1.1)*.34).g*.6+texture(uRausch,(q-st*uZeit*1.3)*1.1).b*.45)*smoothstep(.62,.05,boden)*(1.-see)+smoothstep(.10,.0,boden+.04*sin(uZeit*1.3+q.x*2.+q.y))*.35;c=mix(c,vec3(.8)*(oben+uSonneF*sh*max(uSonne.y,0.))/PI,sat(sch)*.30);
 float rd=smoothstep(0.,.06,dick);c=mix(unten,c,rd);if(uSchnee>.5){float ei=smoothstep(.42,.55,texture(uRausch,q*.03).r+see*.2-boden*.10);c=mix(c,vec3(.55,.62,.68)*(oben+uSonneF*sh*uSonne.y)/PI*(.7+.5*texture(uRausch,q*.2).g),ei*.8);}${WEIT?'vec3 cn=nebel(c,vP);if(L>2700.){vec3 d=-V;cn=mix(cn,nebel(himmelTief(d,2.),cameraPosition+d*7000.),smoothstep(2700.,3800.,L));}gl_FragColor=vec4(cn,1.);':'gl_FragColor=vec4(nebel(c,vP),1.);'}}`});
 // ---- von unten: Fenster nach oben, aussen herum spiegelt sich der Grund ----
 const wU=material({name:'wasserU',side:T.DoubleSide,depthTest:false,depthWrite:false,uniforms:{...W.t,...uw},v,f:kopf+`
void main(){vec2 s=gl_FragCoord.xy/uGr;float d=texture(tTiefe,s).r;if(d<gl_FragCoord.z)discard;vec3 I=vP-cameraPosition;float L=length(I);I/=L;vec2 q=vP.xz;float see=seeF(q);vec3 n=welleN(q,L*2.,see,stroem(q,see));vec3 oben=umgebung(vec3(0.,1.,0.)),li=oben+uSonneF*max(uSonne.y,0.);float tief=max(uPegel-hoehe(q),.02);
 vec3 R=reflect(I,-n);R.y=min(R.y,-.03);R=normalize(R);float tt=min(tief/-R.y,40.);vec4 p=PV*vec4(vP+R*tt,1.);vec2 w=p.xy/p.w*.5+.5;vec3 bed=vec3(.050,.046,.030)*li*exp(-tief*.12)*mix(.22,1.,smoothstep(0.,1.1,tief));if(p.w>0.){float r=max(abs(w.x-.5),abs(w.y-.5));float e=texture(tTiefe,clamp(w,0.,1.)).r;vec4 c4=iPV*vec4(vec3(w,e)*2.-1.,1.);float k=smoothstep(.5,.42,r)*smoothstep(4.,1.,distance(c4.xyz/c4.w,vP+R*tt));bed=mix(bed,texture(tFarbe,w).rgb,k);}
 vec3 ab=exp(-tt*${AB});vec3 sp=bed*ab+${STREU}*li*(1.-ab);vec3 c=sp;float sh=schatten(vP,vec3(0.,1.,0.));
 vec3 T_=refract(I,-n,1.33);if(dot(T_,T_)>.5){float F=.02+.98*pow(1.-sat(dot(T_,n)),5.);vec3 o=himmelTief(T_,1.);vec4 z=PV*vec4(vP+T_*70.,1.);if(z.w>0.){vec2 u=z.xy/z.w*.5+.5;float k=smoothstep(.5,.43,max(abs(u.x-.5),abs(u.y-.5)));u=clamp(u,.001,.999);vec4 c4=iPV*vec4(vec3(u,texture(tTiefe,u).r)*2.-1.,1.);k*=step(uPegel,c4.y/c4.w);o=mix(o,texture(tFarbe,u).rgb,k);}
  float m=sat(dot(T_,uSonne));o+=uSonneF*sh*(pow(m,900.)*26.+pow(m,60.)*.55);c=mix(o,sp,F);}
 float rand=smoothstep(.12,.0,tief-.10*texture(uRausch,q*.9+uZeit*.02).g);c=mix(c,bed*1.1+vec3(.02,.026,.024)*li/PI,rand*.7);if(uSchnee>.5){float ei=smoothstep(.42,.55,texture(uRausch,q*.03).r+see*.2-tief*.10);c=mix(c,vec3(.16,.23,.26)*li/PI,ei*.85);}gl_FragColor=vec4(c,1.);}`});
 // ---- Bild unter Wasser: Daempfung, Streulicht mit Strahlen, Lichtnetz ----
 const kurz=LICHT.replace('precision highp float;precision highp int;','');
 const mT=K.fsq(kurz+KAUSTIK+`uniform sampler2D t,tT;uniform mat4 iPV;uniform vec3 kp;uniform int nS;
void main(){float d=texture2D(tT,u).r;vec4 a=iPV*vec4(u*2.-1.,-1.,1.),b=iPV*vec4(vec3(u,d)*2.-1.,1.);vec3 o=a.xyz/a.w,g=b.xyz/b.w;o.y-=uPegel;g.y-=uPegel;vec3 c=texture2D(t,u).rgb;float wl=.010*sin(o.x*9.+uZeit*2.3)+.008*sin(o.z*13.-uZeit*1.7);if(o.y>wl){gl_FragColor=vec4(c*mix(1.,.55,smoothstep(.012,.0,o.y-wl)),1.);return;}
 vec3 v=g-o;float L=length(v);v/=L;float Ls=v.y>1e-4?max(0.,(wl-o.y)/v.y):1e9;vec3 amb=umgebung(vec3(0.,1.,0.));float so=max(uSonne.y,0.);vec3 AB_=${AB};
 float hell=dot(uSonneF,vec3(.33))*so;hell=hell/(hell+dot(amb,vec3(.33)));if(Ls>L&&d<1.){float sh=schatten(vec3(g.x,uPegel,g.z),vec3(0.,1.,0.));c*=1.+(netz(g+vec3(0.,uPegel,0.))-1.)*sh*hell*smoothstep(.02,.35,L);c*=exp(g.y*.075);}
 float D=min(min(L,Ls),45.);c*=exp(-D*AB_);
 vec3 s=sonneW();float mu=dot(v,uSonne);float ph=.55+2.4*pow(sat(mu*.5+.5),9.);float j=ign(gl_FragCoord.xy+fract(uZeit)*61.);vec3 sum=vec3(0.);float n=float(nS);
 for(int i=0;i<nS;i++){float x=(float(i)+j)/n;float tt=D*x*x,dt=D*2.*x/n;vec3 q=o+v*tt;float ti=max(-q.y,0.);vec2 e=q.xz+s.xz/max(s.y,.3)*ti;float st=textureLod(uRausch,e*.085+vec2(uZeit*.013,-uZeit*.010),0.).g*.6+textureLod(uRausch,e*.21-uZeit*.02,0.).b*.4;st=smoothstep(.42,.72,st);float sh=1.;vec4 k4=uSM[0]*vec4(e.x,0.,e.y,1.);if(all(lessThan(abs(k4.xy-.5),vec2(.48)))&&k4.z<1.&&k4.z>0.)sh=textureLod(uSchatten,vec3(k4.xy*.5,k4.z),0.);else{vec3 k=(uFM*vec4(e.x,0.,e.y,1.)).xyz;sh=textureLod(uFern,k,0.);}
  sum+=exp(-tt*AB_)*dt*(amb*.9+uSonneF*so*ph*sh*(.30+2.1*st*exp(-ti*.10)))*exp(-ti*vec3(.13,.055,.05));}
 c+=sum*${STREU}*AB_*1.25;gl_FragColor=vec4(c,1.);}`,{...U,t:{value:null},tT:{value:null},iPV:uw.iPV,kp:{value:new T.Vector3},nS:{value:12}});
 const g=new T.PlaneGeometry(...(WEIT?[7700,7700]:[2040,2040]),24,24);W.wS=new T.Scene;const M=new T.Mesh(g,W.wM);M.frustumCulled=false;W.wS.add(M);W.wP=[];for(let z=-860;z<=860;z+=24)W.wP.push(new T.Vector3(fluss(z),0,z));for(let a=0;a<6.28;a+=.6)W.wP.push(new T.Vector3(-215+130*Math.cos(a),0,470+110*Math.sin(a)));
 const sk=W.spK=new T.PerspectiveCamera;sk.layers.disableAll();sk.layers.enable(3);
 K.spiegelBild=()=>{const C=K.C,p=C.position;const s=new T.Sphere,H=W.pegel||0;const bei=W.hoehe(p.x,p.z)<H-.03;K.unter=p.y<H&&bei;K.halb=p.y<H+.22&&bei;K.wasserAn=!K.innen&&(K.unter||p.y>H&&W.wP.some(q=>{s.center.copy(q);s.radius=(WEIT?48:22)+H*32;return q.distanceToSquared(p)<1.2e6&&W.fr.intersectsSphere(s)}));W.fernWasser?.(p,s);K.seite(K.wasserAn?K.unter?1:-1:0);if(!K.wasserAn||K.unter||uw.uFW?.value||K.spiegelRuht())return;
  const f=new T.Vector3;C.getWorldDirection(f);sk.fov=C.fov;sk.aspect=C.aspect;sk.near=.1;sk.far=9500;sk.position.set(p.x,2*H-p.y,p.z);sk.up.set(0,1,0).applyQuaternion(C.quaternion);sk.up.y*=-1;sk.lookAt(p.x+f.x,2*H-(p.y+f.y),p.z+f.z);sk.updateMatrixWorld();sk.projectionMatrix.copy(C.projectionMatrix);
  const B=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);uw.spM.value.copy(B).multiply(sk.projectionMatrix).multiply(sk.matrixWorldInverse);
  const pl=new T.Plane(new T.Vector3(0,1,0),-.02-H).applyMatrix4(sk.matrixWorldInverse);const cp=new T.Vector4(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant);const m=sk.projectionMatrix.elements,q=new T.Vector4((Math.sign(cp.x)+m[8])/m[0],(Math.sign(cp.y)+m[9])/m[5],-1,(1+m[10])/m[14]);cp.multiplyScalar(2/cp.dot(q));m[2]=cp.x;m[6]=cp.y;m[10]=cp.z+1;m[14]=cp.w;sk.projectionMatrixInverse.copy(sk.projectionMatrix).invert();
  K.R.setRenderTarget(K.sp);K.R.setClearColor(0,1);K.R.clear();K.R.render(K.S,sk);uw.tSp.value=K.sp.texture};
 K.seite=()=>{};// setzen die Teilchen
 K.nachOpak=(a,b)=>{if(!K.wasserAn)return;K.mKopie.uniforms.t.value=a.texture;K.mKopie.uniforms.k.value=1;K.voll(K.mKopie,b);uw.tFarbe.value=a.texture;uw.tTiefe.value=a.depthTexture;uw.iPV.value.multiplyMatrices(K.C.matrixWorld,K.C.projectionMatrixInverse);uw.PV.value.multiplyMatrices(K.C.projectionMatrix,K.C.matrixWorldInverse);uw.uGr.value.set(K.W,K.H);M.material=K.unter?wU:W.wM;K.R.setRenderTarget(b);K.frage(1);K.R.render(W.wS,K.C);K.frage(0);
  if(K.halb){const m=mT.uniforms;m.t.value=b.texture;m.tT.value=a.depthTexture;m.kp.value.copy(K.C.position);m.nS.value=Math.round(10+Q.strahl*.4);K.voll(mT,K.rt2);[K.rt2,K.rt3]=[K.rt3,K.rt2]}K.nachWasser?.(K.rt3,uw)};
 K.warmWasser=()=>[wU];W.ringI=0}
