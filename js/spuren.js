// Bodenspuren: Blut, Faehrten; im Instinkt-Blick leuchtend
// Arten: 0 Blut, 1 Paarhufer, 2 Pfote, 3 runder Ballen, 4 Einhufer, 5 grosse Tatze, 6 dreizehig, 7 Menschenfuss. q.y zeigt in Laufrichtung
import {T,U,material} from './kern.js';import {lagen} from './welt.js';import {uInst} from './tier.js';
const N=1600;
export class Spuren{
 constructor(K,W){this.K=K;this.W=W;this.i=0;this.L=[];const g=new T.InstancedBufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute([-1,0,-1,1,0,-1,1,0,1,-1,0,1],3));g.setIndex([0,1,2,0,2,3]);this.A=new T.InstancedBufferAttribute(new Float32Array(N*4),4);this.B=new T.InstancedBufferAttribute(new Float32Array(N*4),4);g.setAttribute('iA',this.A);g.setAttribute('iB',this.B);
  const v=`attribute vec4 iA,iB;uniform float uInst;varying vec2 q;varying vec3 vP,vN;varying float vT,vS;void main(){q=position.xz;vT=iB.w;vS=fract(iA.x*7.3+iA.z*3.1);vec3 n=normalize(vec3(iB.x,sqrt(max(.05,1.-dot(iB.xy,iB.xy))),iB.y));vec3 a=normalize(cross(vec3(sin(iB.z),0.,cos(iB.z)),n)),b=cross(n,a);float s=iA.w*(1.+uInst*(vT<.5?1.8:.35));vP=iA.xyz+(a*position.x+b*position.z)*s+n*(.018+.02*uInst);vN=n;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);if(iA.w<=0.)gl_Position=vec4(0.,0.,-9.,1.);}`;
  const f=`uniform float uInst,uBlut;varying vec2 q;varying vec3 vP,vN;varying float vT,vS;float ell(vec2 p,vec2 c,vec2 r){return length((p-c)/r);}void main(){if(uPass>.5)discard;vec2 v=vec2(q.x,-q.y);float a=0.;vec3 c;float r=.3;vec4 n=texture(uRausch,q*.23+vS),n2=texture(uRausch,q*.9+vS*3.);
   if(vT<.5){float d=length(q)+(n.g-.5)*1.5+(n2.b-.5)*.7;a=smoothstep(.62,.45,d);float sp=smoothstep(.78,.84,n2.g+n.b*.3)*smoothstep(1.,.6,length(q));a=max(a,sp);c=mix(vec3(.030,.022,.016),mix(vec3(.040,.0022,.0016),vec3(.020,.0014,.0011),smoothstep(.35,.0,d)*.6+n2.g*.4),uBlut);r=mix(.8,.34,uBlut);a*=mix(.6,.80+.17*n2.b,uBlut);}
   else if(vT<1.5){float d=min(ell(q,vec2(-.26,0.),vec2(.24,.72)),ell(q,vec2(.26,0.),vec2(.24,.72)));a=smoothstep(1.05,.8,d+(n2.r-.5)*.4)*.72;c=vec3(.052,.034,.022);r=.8;}
   else if(vT<2.5){float d=ell(v,vec2(0.,.35),vec2(.42,.36));for(int i=0;i<4;i++){float t=(float(i)-1.5)*.32;d=min(d,ell(v,vec2(t,-.30-.18*(1.-abs(t)*1.6)),vec2(.15,.24)));}a=smoothstep(1.05,.75,d+(n2.r-.5)*.4)*.7;c=vec3(.052,.034,.022);r=.8;}
   else if(vT>3.5&&vT<4.5){float d=ell(v,vec2(0.,-.02),vec2(.62,.74)),k=ell(v,vec2(0.,.42),vec2(.17,.62));a=smoothstep(1.05,.88,d+(n2.r-.5)*.25)*(.42+.34*smoothstep(.62,.86,d))*mix(.25,1.,smoothstep(.8,1.05,k));c=vec3(.050,.033,.021);r=.8;}
   else if(vT>4.5&&vT<5.5){float d=min(ell(v,vec2(0.,.16),vec2(.56,.27)),ell(v,vec2(.05,.62),vec2(.33,.30)));for(int i=0;i<5;i++){float t=(float(i)-2.)*.25;d=min(d,ell(v,vec2(t,-.33-.10*(1.-abs(t)*1.7)),vec2(.115,.15)));d=min(d,ell(v,vec2(t*1.12,-.70-.12*(1.-abs(t)*1.7)),vec2(.035,.12)));}a=smoothstep(1.05,.78,d+(n2.r-.5)*.35)*.72;c=vec3(.050,.033,.021);r=.8;}
   else if(vT>5.5&&vT<6.5){float d=ell(v,vec2(0.,.22),vec2(.56,.50));for(int i=0;i<3;i++){float t=(float(i)-1.)*.52;d=min(d,ell(v,vec2(t,-.42+.55*abs(t)),vec2(.23,.30)));}a=smoothstep(1.05,.84,d+(n2.r-.5)*.25)*(.45+.32*smoothstep(.6,.95,d));c=vec3(.048,.032,.020);r=.8;}
   else if(vT>6.5){float d=min(ell(v,vec2(0.,.62),vec2(.26,.28)),min(ell(v,vec2(.06,.18),vec2(.20,.36)),ell(v,vec2(0.,-.34),vec2(.36,.36))));a=smoothstep(1.05,.75,d+(n2.r-.5)*.4)*.55;c=vec3(.052,.034,.022);r=.8;}
   else{float d=length(q);a=smoothstep(1.,.8,d+(n2.r-.5)*.25)*(.45+.35*smoothstep(.6,.95,d));c=vec3(.048,.032,.020);r=.8;}
   if(uSchnee>.3&&vT>.5)c=vec3(.35,.40,.50);vec3 V=normalize(cameraPosition-vP);float sh=schatten(vP,vN);c=beleuchte(c,r,vec3(vT<.5?.04:.012),vN,V,vP,1.,sh);vec3 gl=vT<.5?vec3(2.4,.22,.05):vec3(1.5,.75,.18);c=mix(c,gl*(.45+.25*sin(uZeit*3.+vS*20.)),uInst*.85);a=mix(a,min(1.,a*1.3),uInst);if(a<.01)discard;gl_FragColor=vec4(nebel(c,vP),a);}`;
  this.m=material({name:'spur',transparent:true,depthWrite:false,uniforms:{uInst,uBlut:this.uBlut={value:1}},v,f});this.m.polygonOffset=true;this.m.polygonOffsetFactor=-2;this.m.polygonOffsetUnits=-2;this.M=lagen(new T.Mesh(g,this.m),0);this.M.frustumCulled=false;this.M.renderOrder=700;K.S.add(this.M);g.instanceCount=0;this.g=g}
 // loch(x,z): dort ist kein Boden (offene Fallgrube), also auch keine Spur
 neu(typ,x,z,yaw,s,info){const W=this.W;const h=W.hoehe(x,z);if(h<.02||this.loch?.(x,z))return;const n=W.normale(x,z,new T.Vector3),k=(this.i++)%N;this.A.setXYZW(k,x,h,z,s);this.B.setXYZW(k,n.x,n.z,yaw,typ);this.L[k]={typ,x,z,t:performance.now(),info};this.g.instanceCount=Math.min(N,this.i);this.A.needsUpdate=this.B.needsUpdate=true;return{k,t:this.L[k]}}
 wachse(m,s){if(this.L[m.k]!==m.t)return;this.A.setW(m.k,s);this.A.needsUpdate=true}
 // alle Spuren wegnehmen, deren Stelle weg(x,z) erfuellt
 loesche(weg){let da=0;this.L.forEach((q,k)=>{if(q&&weg(q.x,q.z)){this.A.setW(k,0);da=1}});if(da)this.A.needsUpdate=true}
 schritt(){this.m.depthTest=uInst.value<.05}
 leer(){this.i=0;this.L=[];this.g.instanceCount=0}}
