// Glut, Asche, Sand und Schnee auf der Grafikkarte (V19): Ort und Geschwindigkeit von Tausenden Teilchen stehen in zwei Speichern der Karte. Jedes Bild rechnet sie dort
// einen Schritt weiter (Transform Feedback) und schreibt in den jeweils anderen. Der Prozessor sagt nur, wo Feuer brennt, wie der Wind weht und wie viele es von jeder Art gibt.
// Glut steigt im Aufwind und verglimmt, Asche sinkt, bleibt am Boden liegen und wird von Boeen wieder aufgehoben. Alles nur schoen, es beeinflusst nichts
import {T,U,Q,GEMEIN,material} from './kern.js';import {GEL,lagen} from './welt.js';import {brand} from './brand.js';
const ZAHL=[0,0,12000,42000],QU=12,sm=T.MathUtils.smoothstep,LEBEN=/*glsl*/`float lebt(float art,float z){return art<.5?1.3+3.2*z*z:art<1.5?14.+26.*z:art<2.5?.7+.8*z:2.5+2.*z;}`;
export class Glut{
 constructor(S){this.S=S;this.K=S.K;this.N=0;this.k=0;this.q=new Float32Array(QU*4);this.q2=new Float32Array(QU*4);this.nq=0;this.z=[0,0,0,0];this.bT=0;this.boden=[];this.aus=false}
 baue(){const n=ZAHL[Q.teil]||0;if(n===this.N||this.aus)return;this.weg();this.N=n;if(!n)return;const g=this.K.R.getContext();
  if(!this.pr){const mach=(a,s)=>{const o=g.createShader(a);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw new Error('glut: '+g.getShaderInfoLog(o));return o};
   const v=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
in vec4 a,b;out vec4 oa,ob;uniform float dt,zeit,uPegel,uBoden;uniform vec4 wind,st;uniform vec3 kam;uniform vec4 q[${QU}],q2[${QU}];uniform int nQ;uniform ivec4 bis;
${GEL}
${LEBEN}
vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
// Wirbel: aus wenigen Schwingungen, quellenfrei genug fuer Funken
vec3 wirbel(vec3 p,float t){return vec3(sin(p.y*2.1+t*1.7)+.6*sin(p.z*4.3-t*2.9),.5*sin(p.x*2.7+p.z*1.9+t*2.3),cos(p.y*1.9-t*1.3)+.6*sin(p.x*4.1+t*2.6));}
void main(){vec3 p=a.xyz,v=b.xyz;float l=a.w,z=fract(b.w),art=floor(b.w+1e-4);int id=gl_VertexID;l-=dt;
 if(l<=0.){vec3 h=h3(vec3(float(id)*.37+1.,fract(zeit*.731)*613.+3.,float(id%97)*1.9)),k=h3(h*917.+vec3(float(id%31),7.,3.));z=clamp(h.z,.001,.99);
  if(id<bis.x&&nQ>0){art=0.;int i=int(h.x*float(nQ))%nQ;/* Glut nur aus brennenden Quellen */for(int n=0;n<${QU};n++){if(q2[i].x<.5)break;i=(i+1)%nQ;}vec4 o=q[i];float w=k.x*6.2832,r=sqrt(k.y)*q2[i].y;p=o.xyz+vec3(cos(w)*r,.15+k.z*q2[i].z,sin(w)*r);v=vec3(cos(w)*.35,1.1+1.9*h.y,sin(w)*.35);l=q2[i].x<.5?lebt(0.,z)*min(1.,.45+.55*o.w):.4;}
  else if(id<bis.y&&nQ>0){art=1.;int i=int(h.x*float(nQ))%nQ;vec4 o=q[i];float w=k.x*6.2832,r=sqrt(k.y)*q2[i].y;p=o.xyz+vec3(cos(w)*r,q2[i].x<.5?q2[i].z*(1.2+k.z*2.):.03+k.z*.25,sin(w)*r);v=vec3(0.,q2[i].x<.5?.8:.05,0.);l=lebt(1.,z)*(.35+.65*h.y);}
  else if(id<bis.z){art=2.;float w=k.x*6.2832,r=1.2+13.*sqrt(k.y);p=kam+vec3(cos(w)*r-wind.x*4.,-1.7+k.z*4.4,sin(w)*r-wind.y*4.);v=vec3(wind.x,0.,wind.y)*(8.+9.*st.x);l=lebt(2.,z);}
  else if(id<bis.w){art=3.;float w=k.x*6.2832,r=1.+19.*sqrt(k.y);p=kam+vec3(cos(w)*r-wind.x*7.,-1.6+k.z*8.,sin(w)*r-wind.y*7.);v=vec3(wind.x*7.,-1.,wind.y*7.);l=lebt(3.,z);}
  else{p=vec3(0.,-9999.,0.);v=vec3(0.);l=.25+.5*h.y;art=9.;}
 }else if(art<8.){vec3 w=vec3(wind.x,0.,wind.y)*wind.z,t;float zug;vec3 k=wirbel(p*vec3(1.,.8,1.)+z*9.,zeit);
  if(art<.5){float f=clamp(l/lebt(0.,z),0.,1.);t=w*1.3+k*.75+vec3(0.,.35+2.1*f,0.);zug=1.9;}
  else if(art<1.5){t=w*(.55+.3*z)+k*.28+vec3(0.,-.26-.30*z,0.);zug=2.2;}
  else if(art<2.5){t=vec3(wind.x,0.,wind.y)*(9.+10.*st.x)*(.7+.6*z)+k*vec3(1.2,.9,1.2);zug=2.5;}
  else{t=vec3(wind.x,0.,wind.y)*(2.+5.5*wind.z)*(.75+.5*z)+k*vec3(1.1,.7,1.1)+vec3(0.,-.95-.5*z,0.);zug=2.;}
  v+=(t-v)*(1.-exp(-zug*dt));p+=v*dt;
  if(uBoden>.5){float b=hoehe(p.xz);if(b<uPegel&&p.y<uPegel){l=0.;}else if(p.y<b+.012){p.y=b+.012;if(art>.5&&art<1.5){/* liegt, bis eine Boee kommt */float bo=wind.z*(1.+.5*k.x);if(bo>1.5+z)v=vec3(w.x,.5+z,w.z);else{v=vec3(0.);p.x=a.x;p.z=a.z;l+=dt*.55;}}else if(art<.5)l=min(l,.12);else if(art>2.5){v=vec3(0.);l=min(l,.5);}else v.y=abs(v.y)*.5+.3;}}}
 oa=vec4(p,l);ob=vec4(v,art+z);}`,f=`#version 300 es
precision lowp float;out vec4 o;void main(){o=vec4(0.);}`;
   try{const p=g.createProgram();g.attachShader(p,mach(g.VERTEX_SHADER,v));g.attachShader(p,mach(g.FRAGMENT_SHADER,f));g.bindAttribLocation(p,0,'a');g.bindAttribLocation(p,1,'b');g.transformFeedbackVaryings(p,['oa','ob'],g.SEPARATE_ATTRIBS);g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw new Error('glut: '+g.getProgramInfoLog(p));this.pr=p;this.or={};for(const k of['dt','zeit','uPegel','uBoden','wind','st','kam','q','q2','nQ','bis','tHI','tHA','tMI','tMA','uWM'])this.or[k]=g.getUniformLocation(p,k)}catch(e){console.warn(String(e.message));this.aus=true;this.N=0;return}}
  this.P=[0,1].map(()=>{const A=new Float32Array(n*4),B=new Float32Array(n*4);for(let i=0;i<n;i++){A[i*4+1]=-9999;A[i*4+3]=Math.random()*.6;B[i*4+3]=9}const m=D=>{const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,D,g.DYNAMIC_COPY);return b},a=m(A),b=m(B),va=g.createVertexArray();g.bindVertexArray(va);g.bindBuffer(g.ARRAY_BUFFER,a);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,4,g.FLOAT,false,0,0);g.bindBuffer(g.ARRAY_BUFFER,b);g.enableVertexAttribArray(1);g.vertexAttribPointer(1,4,g.FLOAT,false,0,0);g.bindVertexArray(null);g.bindBuffer(g.ARRAY_BUFFER,null);
   const G=new T.BufferGeometry;G.setAttribute('a',new T.GLBufferAttribute(a,g.FLOAT,4,4,n));G.setAttribute('b',new T.GLBufferAttribute(b,g.FLOAT,4,4,n));G.setDrawRange(0,0);G.boundingSphere=new T.Sphere(new T.Vector3,1e9);return{a,b,va,G}});this.tf??=g.createTransformFeedback();
  if(!this.M){const u={uPx:{value:500},tTiefe:{value:null},uGr:{value:new T.Vector2}},o=nach=>({name:'glut',uniforms:u,transparent:true,depthWrite:false,depthTest:!nach,blending:T.CustomBlending,defines:nach?{NACH:1}:{},v:LEBEN+/*glsl*/`attribute vec4 a,b;uniform float uPx;varying float vA,vZ,vF,vK;varying vec3 vP;
void main(){vA=floor(b.w+1e-4);vZ=fract(b.w);vP=a.xyz;vec4 q=viewMatrix*vec4(vP,1.);gl_Position=projectionMatrix*q;float f=clamp(a.w/lebt(vA,vZ),0.,1.);vF=f;
 float r=vA<.5?mix(.0035,.0085,vZ*vZ)*(.45+.55*f):vA<1.5?.0045+.0085*vZ*vZ:vA<2.5?.0014+.0022*vZ:.0045+.0070*vZ*vZ;if(vA>.5&&vA<1.5||vA>2.5)r*=.55+.45*abs(cos(uZeit*(3.+4.*vZ)*step(.05,length(b.xyz))+vZ*50.));/* Flocken drehen sich */
 float px=2.*uPx*r/max(-q.z,.05);vK=min(1.,px*px/2.6);if(vA<.5)vK=max(vK,.35*min(1.,px/.35));gl_PointSize=clamp(px,1.6,26.);vK*=smoothstep(.25,.7,-q.z)*min(1.,a.w*(vA<1.5&&vA>.5?.5:4.));if(vA>8.||a.w<=0.||q.z>-.2)gl_Position=vec4(0.,0.,-9.,1.);}`,
   f:/*glsl*/`uniform sampler2D tTiefe;uniform vec2 uGr;varying float vA,vZ,vF,vK;varying vec3 vP;
void main(){if(uPass>.5)discard;
#ifdef NACH
 if(texture(tTiefe,gl_FragCoord.xy/uGr).r<gl_FragCoord.z)discard;
#endif
 vec2 q=gl_PointCoord*2.-1.;float r=length(q),a=smoothstep(1.,.45,r)*vK;vec3 c,h=vec3(0.,1.,0.);float ad=0.;
 if(vA<.5){/* weiss-gelb, orange, dunkelrot */c=mix(vec3(2.2,.22,.02),mix(vec3(9.,2.5,.35),vec3(15.,6.4,1.6),smoothstep(.7,1.,vF)),smoothstep(.12,.62,vF))*(.75+.25*sin(uZeit*23.+vZ*90.));ad=1.;}
 else{vec3 V=normalize(cameraPosition-vP);float g=pow(sat(dot(-V,uSonne)),4.);vec3 al=vA<1.5?mix(vec3(.10,.095,.09),vec3(.46,.45,.43),fract(vZ*17.)):vA<2.5?vec3(.62,.44,.27):vec3(.95,.97,1.);c=al/PI*(umgebung(h)+uSonneF*(.5+g*2.4)*schatten(vP,h))+feuer(vP,V,al);c=nebel(c,vP);}
 if(a<.004)discard;gl_FragColor=vec4(c*a,a*(1.-ad*.92));}`});
   const mm=n=>{const m=material(o(n));for(const k in u)m.uniforms[k]=u[k];m.blendSrc=T.OneFactor;m.blendDst=T.OneMinusSrcAlphaFactor;m.blendSrcAlpha=T.OneFactor;m.blendDstAlpha=T.OneMinusSrcAlphaFactor;return m};this.u=u;
   this.M=lagen(new T.Points(this.P[0].G,mm(false)),0);this.M.frustumCulled=false;this.M.renderOrder=952;this.M.visible=false;this.K.S.add(this.M);this.S2=new T.Scene;this.M2=new T.Points(this.P[0].G,mm(true));this.M2.frustumCulled=false;this.S2.add(this.M2);
   (this.K.flink??=[]).push({an:()=>this.da>0&&Q.zeit>0,mal:(z,uw)=>{u.tTiefe.value=uw.tTiefe.value;u.uGr.value.copy(uw.uGr.value);u.uPx.value=uw.uGr.value.y*.5*this.K.C.projectionMatrix.elements[5];this.K.R.setRenderTarget(z);this.K.R.render(this.S2,this.K.C)}})}
  this.da=0;this.voll=0}
 weg(){const g=this.K.R.getContext();for(const p of this.P||[]){g.deleteVertexArray(p.va);p.G.dispose();g.deleteBuffer(p.a);g.deleteBuffer(p.b)}this.P=null;this.da=0;if(this.M)this.M.visible=false}
 // Quellen: Feuer in der Naehe, brennende Felder, frische Brandstellen
 quellen(dt){const S=this.S,K=this.K,c=K.C.position,L=[];for(const f of S.P.sys){const s=f.st;if(!s?.an||s.k<.2)continue;const d=Math.hypot(s.x-c.x,s.z-c.z);if(d<45)L.push([d,s.x,s.y,s.z,s.k,0,.24*s.k,.9*s.k,70*s.k,K.innen?0:55*s.k])}
  if(!K.innen){for(const e of brand.B.values()){const d=Math.hypot(e.x-c.x,e.z-c.z);if(d<55&&e.k>.1)L.push([d+4,e.x,e.y,e.z,1,0,1.7,1.2+2*e.w,260*e.k,190*e.k])}
   if((this.bT-=dt)<0){this.bT=1.3;const B=[],t=S.Uhr.zeit;if(brand.A.size&&S.Uhr.an)for(const[k,z]of brand.A){const a=t-z;if(a>40)continue;const x=((Math.floor(k/2097152)-1048576)+.5)*4,y=((k%2097152-1048576)+.5)*4,d=Math.hypot(x-c.x,y-c.z);if(d<26)B.push([d+Math.random()*14,x,y,1-a/40])}B.sort((a,b)=>a[0]-b[0]);B.length=Math.min(B.length,5);this.boden=B.map(b=>[...b,S.W.hoehe(b[1],b[2])])}
   for(const b of this.boden)L.push([b[0]+8,b[1],b[4],b[2],1,1,2.6,0,0,(1-S.Uhr.nass)*(1-U.uSchnee.value)*b[3]*900])}
  L.sort((a,b)=>a[0]-b[0]);L.length=Math.min(L.length,QU);let gl=0,as=0;L.forEach((l,i)=>{this.q.set([l[1],l[2],l[3],l[4]],i*4);this.q2.set([l[5],l[6],l[7],0],i*4);gl+=l[8];as+=l[9]});this.nq=L.length;return[gl,as]}
 schritt(dt){this.baue();if(!this.N||!this.P)return;const S=this.S,K=this.K,W=S.W,N=this.N,viel=N>2e4?1:.32,f=K.innen||K.unter;const[g0,a0]=this.quellen(dt),st=f?0:W.staub||0,di=f?0:Math.max(S.Uhr.dicht||0,.35*(S.Uhr.w?.[3]||0))*(1-(W.wuestig||0))*(1-(W.tropisch||0));
  const z=this.z=[Math.round(g0*(viel<1?.6:1)),Math.round(a0*(viel<1?.45:1)),Math.round(st*30000*viel),Math.round(di*26000*viel)];let s=0;const bis=z.map(x=>s=Math.min(N,s+x));if(s>0){this.voll=Math.max(this.voll,s);this.ruht=0}else if((this.ruht=(this.ruht||0)+dt)>45||!this.voll){this.voll=0;this.da=0;this.M.visible=false;return}
  const n=this.da=Math.min(N,this.voll);const R=K.R,g=R.getContext(),A=this.P[this.k],B=this.P[1-this.k],o=this.or,w=U.uWind.value,p=K.C.position,tx=t=>R.properties.get(t)?.__webglTexture;
  const H=['tHI','tHA'].map(k=>W.t[k]?.value&&tx(W.t[k].value));g.useProgram(this.pr);let e=0;for(const[i,k]of['tHI','tHA'].entries())if(H[i]&&o[k]){g.activeTexture(g.TEXTURE0+e);g.bindTexture(g.TEXTURE_2D,H[i]);g.bindSampler?.(e,null);g.uniform1i(o[k],e);e++}
  if(o.uWM&&W.t.uWM)g.uniform2f(o.uWM,W.t.uWM.value.x,W.t.uWM.value.y);g.uniform1f(o.dt,Math.min(dt,.05));g.uniform1f(o.zeit,U.uZeit.value);g.uniform1f(o.uPegel,U.uPegel.value);g.uniform1f(o.uBoden,H[0]&&H[1]&&!K.innen?1:0);g.uniform4f(o.wind,w.x,w.y,w.z,0);g.uniform4f(o.st,st,di,0,0);g.uniform3f(o.kam,p.x,p.y,p.z);g.uniform4fv(o.q,this.q);g.uniform4fv(o.q2,this.q2);g.uniform1i(o.nQ,this.nq);g.uniform4i(o.bis,...bis);
  g.bindVertexArray(A.va);g.bindBuffer(g.ARRAY_BUFFER,null);g.bindTransformFeedback(g.TRANSFORM_FEEDBACK,this.tf);g.bindBufferBase(g.TRANSFORM_FEEDBACK_BUFFER,0,B.a);g.bindBufferBase(g.TRANSFORM_FEEDBACK_BUFFER,1,B.b);g.enable(g.RASTERIZER_DISCARD);g.beginTransformFeedback(g.POINTS);g.drawArrays(g.POINTS,0,n);g.endTransformFeedback();g.disable(g.RASTERIZER_DISCARD);
  g.bindBufferBase(g.TRANSFORM_FEEDBACK_BUFFER,0,null);g.bindBufferBase(g.TRANSFORM_FEEDBACK_BUFFER,1,null);g.bindTransformFeedback(g.TRANSFORM_FEEDBACK,null);g.bindVertexArray(null);R.resetState();
  this.k=1-this.k;B.G.setDrawRange(0,n);this.M.geometry=this.M2.geometry=B.G;this.M.visible=!Q.zeit;if(!Q.zeit)this.u.uPx.value=K.H*.5*K.C.projectionMatrix.elements[5]}
 leere(){this.voll=0;this.da=0;if(this.M)this.M.visible=false;if(this.P){this.weg();this.N=0}}
}
