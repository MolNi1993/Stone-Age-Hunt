// Wellenfeld (V20): 40 m um die Kamera rechnet die Grafikkarte die Wasseroberflaeche als schwingende Flaeche. Jeder Schritt, jedes Tier, jedes Boot und
// jeder Regentropfen stoesst sie an; die Ringe ueberlagern sich, laufen ueber dem flachen Grund langsamer und kommen vom Ufer zurueck.
// Nur schoen, nichts daran beeinflusst das Spiel: jeder rechnet fuer sich. Ruehrt nichts das Wasser an, ist das Feld genau null, die Oase bleibt spiegelglatt.
// Regler Q.wasserfeld: 0 aus (sechs Kreise wie bisher), 1 512 Felder, 2 1024 Felder
import {T,U,Q,LICHT} from './kern.js';import {drinnen} from './modus.js';import {strom} from './see.js';
export const BREIT=40,QN=32;
// tWf: r Hoehe (m), g Hoehe davor, b Wassertiefe (m, negativ Land). uWf: Mitte x und z, 1/Breite, 1 sobald das Feld gilt
export const WF={tWf:{value:null},uWf:{value:new T.Vector4(0,0,1/BREIT,0)}};
// Steigung der Oberflaeche an einem Ort; am Rand laeuft das Feld aus
export const FELD=/*glsl*/`uniform sampler2D tWf;uniform vec4 uWf;
float feldG(vec2 q){vec2 u=abs(q-uWf.xy)*uWf.z;return uWf.w<.5?0.:smoothstep(.49,.40,max(u.x,u.y));}
vec2 feld(vec2 q){vec2 u=(q-uWf.xy)*uWf.z;float r=max(abs(u.x),abs(u.y));if(uWf.w<.5||r>.49)return vec2(0.);u+=.5;float e=1./float(textureSize(tWf,0).x),d=2.*e/uWf.z;
 return vec2(texture(tWf,u+vec2(e,0.)).r-texture(tWf,u-vec2(e,0.)).r,texture(tWf,u+vec2(0.,e)).r-texture(tWf,u-vec2(0.,e)).r)/d*smoothstep(.49,.40,r);}
float feldH(vec2 q){vec2 u=(q-uWf.xy)*uWf.z;float r=max(abs(u.x),abs(u.y));return uWf.w<.5||r>.49?0.:texture(tWf,u+.5).r*smoothstep(.49,.40,r);}`;
const V2=T.Vector2,SCH=1/60;
export class Wellenfeld{
 constructor(S,GEL){this.S=S;this.K=S.K;this.L=[];this.D=[];this.GEL=GEL;this.dx=this.dz=0;this.K.vorBild.push(()=>this.male());/* schon beim Laden uebersetzen (kern.js waerme), sonst stockt das Bild beim ersten Schritt ans Wasser */if(Q.wasserfeld)this.stoff()}
 // erst wenn jemand ans Wasser kommt oder der Regler wechselt
 baue(){this.A?.dispose();this.B?.dispose();this.stufe=Q.wasserfeld;this.t=null;this.rest=0;this.saat=0;
  const n=this.n=Q.wasserfeld>1?1024:512,ziel=()=>new T.WebGLRenderTarget(n,n,{format:T.RGBAFormat,type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,wrapS:T.ClampToEdgeWrapping,wrapT:T.ClampToEdgeWrapping});
  this.A=ziel();this.B=ziel();this.neu=true;this.stoff()}
 stoff(){if(this.m)return;const S=this.S,GEL=this.GEL,v=x=>({value:x});
  this.m=this.K.fsq(LICHT.replace('precision highp float;precision highp int;','')+GEL+/*glsl*/`uniform sampler2D tA;uniform vec4 uWf,uI[${QN}];uniform vec2 uSch;uniform float uAn,uSaat;uniform int nI;
vec4 bei(ivec2 p){int n=textureSize(tA,0).x;return p.x<0||p.y<0||p.x>=n||p.y>=n?vec4(0.,0.,9.,0.):texelFetch(tA,p,0);}
void main(){ivec2 P=ivec2(gl_FragCoord.xy),A=P+ivec2(uSch);float n=float(textureSize(tA,0).x);vec2 q=uWf.xy+(gl_FragCoord.xy/n-.5)/uWf.z;float t=uPegel-hoehe(q);
 if(t<.005||uAn<.5){gl_FragColor=vec4(0.,0.,t,1.);return;}
 vec4 c=bei(A),l=bei(A-ivec2(1,0)),r=bei(A+ivec2(1,0)),o=bei(A-ivec2(0,1)),u_=bei(A+ivec2(0,1));
 /* an Land gibt es keine Hoehe: dort gilt die eigene, so wirft das Ufer die Welle zurueck */
 float h=c.r,s=(l.b<.005?h:l.r)+(r.b<.005?h:r.r)+(o.b<.005?h:o.r)+(u_.b<.005?h:u_.r)-4.*h;
 float k=min(2.4,9.81*t)*${(SCH*SCH).toFixed(8)}*n*n*uWf.z*uWf.z;/* (Tempo je Feld)^2, stabil unter .5 */
 vec2 e=abs(gl_FragCoord.xy/n-.5);float rand=smoothstep(.5,.42,max(e.x,e.y)),d=mix(.90,.9935-.02*smoothstep(.25,.0,t)-.028*min(uRegen,1.)/* Regen glaettet alles andere */,rand);
 float w=h+(h-c.g)*d+s*min(k,.45);
 for(int i=0;i<nI;i++){vec2 b=q-uI[i].xy;float x=dot(b,b)/(uI[i].z*uI[i].z);if(x<9.)w+=uI[i].w*(1.-x)*exp(-x)*smoothstep(.0,.12,t);}
 /* Regen: in jedem Feld von 35 cm faellt ab und zu ein Tropfen */
 if(uRegen>.02){vec2 z=floor(q/.35);vec3 z3=hash3(vec3(z,uSaat));if(z3.z<uRegen*.055){vec2 b=q-(z+.2+.6*z3.xy)*.35;float x=dot(b,b)/.0064;if(x<9.)w-=.0025*(1.-x)*exp(-x);}}
 w=clamp(w,-.35,.35);if(abs(w)+abs(h)<2e-5)w=0.;gl_FragColor=vec4(w,h,t,1.);}`,{...U,...S.W.t,tA:v(null),uWf:WF.uWf,uSch:v(new V2),uAn:v(1),uSaat:v(0),nI:v(0),uI:v(Array.from({length:QN},()=>new T.Vector4))},{name:'wellenfeld'})}
 // einmaliger Stoss: Stein, Pfeil, Sprung, Schritt. st wie bei W.ring (1 = ein Tier tritt hinein)
 ring(x,z,st=1){if(this.L.length<QN)this.L.push([x,z,.13+.09*st,-.030*st])}
 // was sich im Wasser bewegt, schiebt es vor sich her: x, z, Halbmesser, Tempo (m/s)
 schiebt(x,z,r,v){if(v>.15&&this.D.length<QN-8)this.D.push([x,z,Math.max(.14,r),Math.min(.010,.0016*v)*Math.min(1.6,r/.25)])}
 bewegt(dt){const S=this.S,W=S.W,c=S.K.C.position,D=this.D=[],pe=W.pegel||0,nah=p=>Math.abs(p.x-c.x)<17&&Math.abs(p.z-c.z)<17&&p.y<pe+.25&&W.hw(p.x,p.z)<-.03;
  const J=S.J;if(J.an&&!J.boot&&nah(J.p))this.schiebt(J.p.x,J.p.z,.24,Math.hypot(J.v.x,J.v.z));
  for(const w of S.tiere){if(w.tot)continue;if(nah(w.p))this.schiebt(w.p.x,w.p.z,.22*(w.T?.A.gr||1)*(w.gr||1)+.08,w.v||0);/* ein Maul am Spiegel: kleine Ringe beim Saufen */const t=w.T;if(t?.maulN>.6&&Math.abs(t.maulX-c.x)<17&&Math.abs(t.maulZ-c.z)<17&&(t.maulT=(t.maulT||0)-dt)<0){t.maulT=.35+Math.random()*.8;if(Math.abs(t.maulY-pe)<.16&&W.hw(t.maulX,t.maulZ)<-.02)this.ring(t.maulX,t.maulZ,.16)}}
  for(const g of S.mitOrte||[])if(nah(g)){const a=g.wfX??g.x,b=g.wfZ??g.z;this.schiebt(g.x,g.z,.24,Math.hypot(g.x-a,g.z-b)*60);g.wfX=g.x;g.wfZ=g.z}
  const B=W.uw?.uBoot.value,M=W.uw?.uBootM.value;for(let i=0;B&&i<B.length;i++)if(M[i].w>.5&&Math.abs(B[i].x-c.x)<19&&Math.abs(B[i].y-c.z)<19){const l=M[i].x;/* Bug voran, rueckwaerts das Heck (yaw des Boots: +sin, +cos) */const f=l*(B[i].w<0?-.8:.8);this.schiebt(B[i].x+Math.sin(B[i].z)*f,B[i].y+Math.cos(B[i].z)*f,.45,Math.abs(B[i].w))}}
 male(){const K=this.K,g=WF.uWf.value,W=this.S.W;if(!Q.wasserfeld||K.innen||drinnen(K.C.position)){g.w=0;this.neu=true;this.L.length=0;return}
  const z=U.uZeit.value,dt=this.t===null?0:Math.min(.08,Math.max(0,z-this.t));this.t=z;this.rest+=dt;let n=Math.min(4,Math.floor(this.rest/SCH+1e-4));if(n<1&&!this.neu)return;this.rest=n>=4?0:Math.max(0,this.rest-n*SCH);n=Math.max(1,n);
  /* weit und breit kein Wasser: nichts rechnen */const c=K.C.position;let nass=false;for(let i=0;i<9&&!nass;i++)nass=W.hw(c.x+(i%3-1)*15,c.z+((i/3|0)-1)*15)<0;if(!nass){g.w=0;this.neu=true;this.L.length=0;return}
  if(this.stufe!==Q.wasserfeld){this.baue();this.t=z}
  this.bewegt(dt);const f=BREIT/this.n,x=Math.round(c.x/f)*f,y=Math.round(c.z/f)*f,u=this.m.uniforms,R=K.R,alt=R.getRenderTarget();let sx=Math.round((x-g.x)/f),sy=Math.round((y-g.y)/f);{/* im Fluss treiben die Ringe mit: das ganze Feld rueckt um volle Felder stromab */const s=strom(W,c.x,c.z,this._s??=[0,0]);this.dx+=s[0]*n*SCH/f;this.dz+=s[1]*n*SCH/f;const a=Math.trunc(this.dx),b=Math.trunc(this.dz);this.dx-=a;this.dz-=b;sx-=a;sy-=b}
  if(this.neu||Math.abs(sx)>=this.n||Math.abs(sy)>=this.n){u.uAn.value=0;sx=sy=0}else u.uAn.value=1;g.x=x;g.y=y;g.w=1;
  for(let i=0;i<n;i++){const I=[...(i?[]:this.L),...this.D].slice(0,QN);I.forEach((q,k)=>u.uI.value[k].fromArray(q));u.nI.value=I.length;u.uSch.value.set(i?0:sx,i?0:sy);u.uSaat.value=(this.saat=(this.saat+1)%4096);u.tA.value=this.A.texture;K.voll(this.m,this.B);[this.A,this.B]=[this.B,this.A];u.uAn.value=1}
  this.L.length=0;this.neu=false;WF.tWf.value=this.A.texture;R.setRenderTarget(alt)}
}
