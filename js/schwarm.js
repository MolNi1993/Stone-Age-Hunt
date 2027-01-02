// Grosse Vogelschwaerme (V21): Ein paar hundert kleine Voegel rasten im hohen Gras, fliegen auf, wenn jemand naeher kommt, es laut wird oder eine Herde vorbeilaeuft,
// kreisen eine Weile und gehen anderswo nieder. Gerechnet wird hier nur die Bahn der Mitte; die Karte setzt daraus jeden Vogel: Er folgt der Bahn mit eigener
// Verspaetung, so laufen Wellen durch den Schwarm. Der Stoff ist der der Ammern (kleintiere.js), das Netz ein eigenes, grobes: Man sieht sie nur von fern. Im Gras sieht man sie nicht, nur zu hoeren sind sie
import {nahe} from './herdenton.js';
import {T,U,Q} from './kern.js';import {lagen} from './welt.js';
const V=T.Vector3,zf=(a,b)=>a+Math.random()*(b-a),kl=T.MathUtils.clamp,N=24,TAKT=.25,AUF=5.2,AB=7;
const FLUG=`attribute vec4 iS,iZ;uniform vec4 uB[${N}],uVon,uNach,uAus,uGr4;uniform vec2 uNei,uNei2;uniform float uF,uT;vec3 sO;float sS,sPh,sA,sG;mat3 sM;
vec3 bahn(float d,out float w){float x=clamp(d/${TAKT.toFixed(2)}+2.-uF,1.,${(N-3).toFixed(1)}),f=fract(x);int i=int(x);float a=1.-f;vec4 q=(a*a*a*uB[i-1]+(4.-6.*f*f+3.*f*f*f)*uB[i]+(4.-6.*a*a+3.*a*a*a)*uB[i+1]+f*f*f*uB[i+2])/6.;w=q.w;return q.xyz;}
// Ort des Vogels vor e Sekunden; k: wie weit er aus dem Gras (oder wieder darin) ist
vec3 ort(float e,out float k){float w,t=uT-e;vec3 b=bahn(iS.w*uGr4.w+e,w),o=iS.xyz;float a=t*.33+1.7*sin(t*.21+o.y*2.);o.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*o.xz;o.y*=.62+.42*sin(t*.61+o.x*2.3+iS.w*3.);o.xz*=1.+.34*sin(t*.43+o.z*2.6);
 vec3 p=b+o*uGr4.xyz*w+.38*sin(t*vec3(2.1,1.7,1.9)+iS.w*40.+vec3(0.,2.,4.));
 vec2 g=uVon.xz+iS.xz*uVon.w;float d=iZ.x*.9+distance(g,uAus.xz)*.04;k=smoothstep(0.,3.4,uAus.y-e-d);p=mix(vec3(g.x,uVon.y+dot(g-uVon.xz,uNei)+.1,g.y),p,k);p.y+=sin(k*3.1416)*2.4;
 if(uAus.w>0.){g=uNach.xz+iS.zx*uNach.w;float q=smoothstep(0.,4.6,uAus.w-e-iZ.x*1.9);p=mix(p,vec3(g.x,uNach.y+dot(g-uNach.xz,uNei2)+.1,g.y),q);k=min(k,1.-q);}return p;}
void flug(){float k,k1;vec3 a=ort(0.,k),b=ort(.07,k1),c=ort(.14,k1),v=(a-b)/.07,w=(b-c)/.07,f=normalize(v+vec3(0.,0.,1e-4)),s=normalize(vec3(f.z,0.,-f.x)+vec3(1e-5,0.,0.));float q=clamp(dot(v-w,s)/.07*.05,-1.1,1.1);vec3 u=normalize(cross(f,s)*cos(q)+s*sin(q));sM=mat3(normalize(cross(u,f)),u,f);
 sO=a;sS=(k>.004?1.:0.)*(1.06+.18*iZ.y);sPh=uT*(44.+8.*iZ.z)+iZ.w*6.2832;/* schlagen, kurz gleiten; beim Auffliegen schlagen alle */float gl=smoothstep(.35,.75,sin(uT*(1.3+.5*iZ.y)+iZ.w*20.))*k*k;sA=mix(1.05,.10,gl);sG=mix(.05,.16,gl);}
`;
// Ein Star aus 18 Dreiecken, 42 cm Spannweite: Rumpf, Schwanz, zwei Fluegel mit Gelenk. w4: x Fluegel, y rechts
const PV=[.022,.085,.010,0];
function star(gr){const P=[],W=[],C=[],I=[],e=(x,y,z,w,c)=>{P.push(x/gr,y/gr,z/gr,1);W.push(w,x>0?1:0,0,0);C.push(...c,1);return P.length/4-1},R=[.13,.12,.12],B=[.19,.17,.155],F=[.16,.145,.135];
 const n=e(0,.004,.118,0,[.33,.29,.20]),a=e(.027,0,.022,0,R),b=e(0,.027,.02,0,R),c=e(-.027,0,.022,0,R),d=e(0,-.025,.018,0,B),h=e(0,.004,-.062,0,R);I.push(n,b,a,n,c,b,n,d,c,n,a,d,h,a,b,h,b,c,h,c,d,h,d,a);
 const s0=e(.010,.005,-.05,0,F),s1=e(-.010,.005,-.05,0,F),s2=e(.024,.005,-.118,0,F),s3=e(-.024,.005,-.118,0,F);I.push(s0,s2,s1,s1,s2,s3);
 for(const s of[1,-1]){const q=(x,z,c)=>e(s*x,.010,z,1,c),v0=q(.022,.036,R),v1=q(.022,-.028,F),v2=q(.107,.044,R),v3=q(.107,-.026,F),v4=q(.166,.028,F),v5=q(.212,-.014,F),t=(a,b,c)=>s>0?I.push(a,b,c):I.push(a,c,b);t(v0,v2,v1);t(v1,v2,v3);t(v2,v4,v3);t(v3,v4,v5)}
 const g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(new Float32Array(P),4));g.setAttribute('w4',new T.BufferAttribute(new Float32Array(W),4));g.setAttribute('farbe',new T.BufferAttribute(new Float32Array(C),4));g.setIndex(I);const q=new T.BufferGeometry;q.setAttribute('position',new T.BufferAttribute(new Float32Array(P.filter((_,i)=>i%4<3)),3));q.setIndex(I);q.computeVertexNormals();const N=q.attributes.normal,M=new Float32Array(N.count*4);for(let i=0;i<N.count;i++)M.set([N.getX(i),N.getY(i),N.getZ(i),0],i*4);g.setAttribute('normal',new T.BufferAttribute(M,4));return g}
export class Schwarm{
 constructor(Kl){this.Kl=Kl;this.S=Kl.S;this.zu='aus';this.t=zf(8,25);this.M=null;this.H=[];this.C=new V;this.v=new V;this.ziel=new V;this.nach=new V;this.w=1}
 // erst bauen, wenn der erste Schwarm kommt
 baue(){const a=this.Kl.m.ammer_f;if(!a)return false;const mat=a.l[0].X.material,g0=star(mat.uniforms.uGr.value),n=this.max=[500,1100,2400][Q.menge||0],g=new T.InstancedBufferGeometry;g.setIndex(g0.index);for(const k of['position','normal','farbe','w4'])g.setAttribute(k,g0.attributes[k]);
  const A=new Float32Array(n*4),B=new Float32Array(n*4);for(let i=0;i<n;i++){/* in der Mitte dichter */let x,y,z,r;do{x=zf(-1,1);y=zf(-1,1);z=zf(-1,1);r=x*x+y*y+z*z}while(r>1||Math.random()<r*.55);A.set([x,y,z,Math.random()],i*4);B.set([Math.random(),Math.random(),Math.random(),Math.random()],i*4)}
  g.setAttribute('iS',new T.InstancedBufferAttribute(A,4));g.setAttribute('iZ',new T.InstancedBufferAttribute(B,4));g.instanceCount=n;
  const u=this.u={uB:{value:Array.from({length:N},()=>new T.Vector4)},uVon:{value:new T.Vector4},uNach:{value:new T.Vector4},uAus:{value:new T.Vector4},uGr4:{value:new T.Vector4(15,7,15,2.6)},uNei:{value:new T.Vector2},uNei2:{value:new T.Vector2},uF:{value:0},uT:{value:0},uPv:{value:new T.Vector4(...PV)}};
  const m=new T.ShaderMaterial;T.Material.prototype.copy.call(m,mat);m.defines={...mat.defines};m.uniforms={...mat.uniforms,...u};m.fragmentShader=mat.fragmentShader;
  const ers=(s,a,b)=>{if(!s.includes(a))throw Error('schwarm: '+a);return s.replace(a,b)};let v=mat.vertexShader;v=ers(v,'attribute vec4 w4,farbe,iP,iQ,iA;',`attribute vec4 w4,farbe;${FLUG}`);v=ers(v,'void main(){','void main(){flug();vec4 iA=vec4(sPh,sA,sG,0.);');v=ers(v,'vP=qr(iQ,p*iP.w)+iP.xyz;vN=qr(iQ,n);','vP=sM*(p*sS)+sO;vN=sM*n;');m.vertexShader=v;m.name='schwarm';
  const M=this.M=lagen(new T.Mesh(g,m),0,3);M.frustumCulled=false;M.visible=false;this.S.K.S.add(M);this.S.K.lumNeu=true;return true}
 neigung(p,o){const W=this.S.W,d=6;o.value.set((W.hoehe(p.x+d,p.z)-W.hoehe(p.x-d,p.z))/(2*d),(W.hoehe(p.x,p.z+d)-W.hoehe(p.x,p.z-d))/(2*d));return W.hoehe(p.x,p.z)}
 platz(a,b){const W=this.S.W;return this.Kl.suche(a,b,(x,z,h)=>this.Kl.wiese(x,z,h)&&Math.hypot(x-W.lager[0],z-W.lager[1])>90&&W.normale(x,z,new V).y>.95)}
 weg(){this.zu='aus';this.t=zf(25,70);if(this.M)this.M.visible=false}
 rast(p){this.zu='rast';this.C.copy(p);this.t=zf(18,55);if(this.M)this.M.visible=false}
 // alle hoch. q: wovor sie fliehen
 auf(q){if(!this.M&&!this.baue())return;const u=this.u,c=this.C,n=this.n=Math.round(this.max*zf(.55,1));this.M.geometry.instanceCount=n;const r=5+Math.sqrt(n)*.42;c.y=this.neigung(c,u.uNei);u.uVon.value.set(c.x,c.y,c.z,r);/* wer der Gefahr am naechsten ist, fliegt zuerst, und zwar sofort */u.uAus.value.set(q?.x??c.x,q?Math.max(0,Math.hypot(c.x-q.x,c.z-q.z)-r)*.04:0,q?.z??c.z,0);const g=.55+Math.sqrt(n/700)*.6;u.uGr4.value.set(10*g,4.8*g,10*g,2.4);
  this.C.y+=7;this.v.set(0,2,0);if(q){this.v.x=(c.x-q.x)*.12;this.v.z=(c.z-q.z)*.12}for(const b of u.uB.value)b.set(this.C.x,this.C.y,this.C.z,.8);this.alt=0;this.heim=c.clone();this.a=Math.atan2(this.v.z,this.v.x||.01);this.dreh=Math.random()<.5?-1:1;this.zu='flug';this.t=zf(24,50)*(Q.menge>1?1.4:1);this.zeit=0;this.M.visible=true;this.S.ton.spiel('schwarm_auf',1.6,c)}
 schritt(dt){const S=this.S,Kl=this.Kl,R=Kl.ref,z=S.H.z||{},nein=S.K.innen||S.nacht||z.schnee||S.winter||S.Uhr?.an&&(S.Uhr.wJ[1]>.5||S.Uhr.wJ[3]>.6)||S.W.weit&&(S.W.wuestig||0)>.4,T=S.ton;
  if(this.zu==='aus'){T.dauer?.('schwarm_rufe',0);T.dauer?.('schwarm_zieht',0);if(nein||(this.t-=dt)>0)return;const p=this.platz(38,125);if(p)this.rast(p);else this.t=6;return}
  const C=this.C,fern=Math.hypot(C.x-R.x,C.z-R.z);if(S.K.innen||fern>330){this.weg();return}
  if(this.zu==='rast'){T.dauer?.('schwarm_rufe',nein?0:1.1*kl(1.25-C.distanceTo(S.K.C.position)/110,0,1),nahe(S.K.C.position,C));if(nein){this.weg();return}const d=Kl.gefahr(C),q=this.laut;this.laut=null;if(d<34||q||(this.t-=dt)<0)this.auf(q||(d<34?Kl.gq:null));return}
  // im Flug: die Mitte steuert auf einen Punkt zu, der um den Rastplatz laeuft
  const u=this.u,W=S.W,A=u.uAus.value;this.zeit+=dt;A.y+=dt;u.uT.value=(u.uT.value+dt)%3000;const t=this.zeit;
  if(this.zu==='flug'&&((this.t-=dt)<0||nein)){const p=this.platz(45,150);if(p){this.nach.copy(p);this.zu='sinkt'}else if(t>110){this.weg();return}}
  if(this.zu==='sinkt'){const n=this.nach;this.ziel.set(n.x,W.hoehe(n.x,n.z)+9,n.z);if(C.distanceTo(this.ziel)<16){this.zu='landet';const h=this.neigung(n,u.uNei2);u.uNach.value.set(n.x,h,n.z,u.uVon.value.w*1.2);A.w=.001}}
  else if(this.zu==='landet'){A.w+=dt;if(A.w>AB){this.rast(this.nach);return}}
  else{this.a+=dt*this.dreh*(.17+.11*Math.sin(t*.23));const r=46+26*Math.sin(t*.19+1.);this.ziel.set(this.heim.x+Math.cos(this.a)*r,0,this.heim.z+Math.sin(this.a)*r);this.ziel.y=Math.max(W.hoehe(this.ziel.x,this.ziel.z),W.hoehe(C.x,C.z),0)+21+11*Math.sin(t*.31)}
  const v=this.v,q=this.ziel,st=this.zu==='landet'?1.1:.55;v.x+=(q.x-C.x)*st*dt*.9;v.y+=(q.y-C.y)*st*dt*1.3;v.z+=(q.z-C.z)*st*dt*.9;const b=Math.exp(-dt*(this.zu==='landet'?1.6:.75));v.multiplyScalar(b);v.y*=Math.exp(-dt*.9);const s=Math.hypot(v.x,v.z),gr=15;if(s>gr){v.x*=gr/s;v.z*=gr/s}C.addScaledVector(v,dt);const bo=Math.max(W.hoehe(C.x,C.z),0)+4;if(C.y<bo)C.y=bo;
  this.w=.86+.30*Math.sin(t*.47)+.12*Math.sin(t*1.13+1.);/* Bahn fortschreiben */this.alt+=dt;const L=u.uB.value;while(this.alt>=TAKT){this.alt-=TAKT;const e=L.pop();e.set(C.x,C.y,C.z,kl(this.w,.5,1.3));L.unshift(e)}u.uF.value=this.alt/TAKT;
  T.dauer?.('schwarm_rufe',0);T.dauer?.('schwarm_zieht',kl(1.25-C.distanceTo(S.K.C.position)/65,0,1),nahe(S.K.C.position,C))}
}
