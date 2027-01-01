// Gras, das sich erinnert (V20): wo jemand ging, bleibt das Gras liegen und richtet sich nach Minuten wieder auf. Gemerkt wird die Spur in einer Liste auf dem
// Prozessor; daraus malt die Grafikkarte jedes Mal frisch eine Karte von 64 m um die Kamera (Richtung und Staerke). So bleibt ein Pfad auch, wenn man weggeht und wiederkommt.
// Nur schoen: jeder rechnet fuer sich, aber aus denselben Bewegungen, darum sieht es bei allen gleich aus.
// Regler Q.pfad: 0 aus, 1 kurz (etwa 2 Minuten), 2 lang (etwa 12 Minuten)
import {T,U,Q} from './kern.js';import {drinnen} from './modus.js';
export const WEITE=64,ANZ=4096;const HALT=[0,55,340];// nach so vielen Sekunden steht das Gras wieder halb
// tPf: rg Richtung mal Staerke (-1..1). uPf: Mitte x und z, 1/Breite, 1 sobald die Karte gilt
export const PF={tPf:{value:null},uPf:{value:new T.Vector4(0,0,1/WEITE,0)}};
// im Vertexschattierer von Gras und Kraut: xy Richtung mal Staerke
export const PFAD=/*glsl*/`uniform sampler2D tPf;uniform vec4 uPf;vec2 pfad(vec2 q){vec2 u=(q-uPf.xy)*uPf.z;float r=max(abs(u.x),abs(u.y));return uPf.w<.5||r>.495?vec2(0.):textureLod(tPf,u+.5,0.).rg*smoothstep(.495,.43,r);}`;
export class Graspfad{
 constructor(S){this.S=S;this.K=S.K;this.i=0;this.wo=new WeakMap;this.t=0;
  const g=new T.InstancedBufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
  // iA: x, z, Richtung x, z; iB: Zeit, Halbmesser, Staerke
  this.A=new T.InstancedBufferAttribute(new Float32Array(ANZ*4),4).setUsage(T.DynamicDrawUsage);this.B=new T.InstancedBufferAttribute(new Float32Array(ANZ*3),3).setUsage(T.DynamicDrawUsage);g.setAttribute('iA',this.A);g.setAttribute('iB',this.B);g.instanceCount=0;this.g=g;
  this.u={uPf:PF.uPf,uZeit:{value:0},uH:{value:60}};
  const m=new T.ShaderMaterial({uniforms:this.u,side:T.DoubleSide,/* die Fleckchen zeigen in Gehrichtung, mal so, mal so herum */depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendEquation:T.AddEquation,
   vertexShader:`attribute vec4 iA;attribute vec3 iB;uniform vec4 uPf;uniform float uZeit,uH;varying vec2 q;varying vec3 vD;void main(){q=position.xy;float a=max(0.,uZeit-iB.x),k=iB.z/(1.+pow(a/uH,2.2));
    vec2 v=iA.zw,s=vec2(-v.y,v.x),p=iA.xy+(v*position.y*1.5+s*position.x)*iB.y;vD=vec3(v,k);gl_Position=k<.03||iB.y<=0.?vec4(0.,0.,-9.,1.):vec4((p-uPf.xy)*uPf.z*2.,0.,1.);}`,
   fragmentShader:`varying vec2 q;varying vec3 vD;void main(){float a=vD.z*smoothstep(1.,.35,length(q));/* zur Seite weg, in der Mitte nach vorn */vec2 s=vec2(-vD.y,vD.x);gl_FragColor=vec4(normalize(vD.xy+s*q.x*.9)*a,0.,a);}`});m.name='graspfad';
  this.M=new T.Mesh(g,m);this.M.frustumCulled=false;this.Z=new T.Scene;this.Z.matrixAutoUpdate=false;this.Z.add(this.M);this.C=new T.Camera;
  this.rt=new T.WebGLRenderTarget(512,512,{format:T.RGBAFormat,type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});PF.tPf.value=this.rt.texture;this.K.vorBild.push(()=>this.male())}
 tritt(x,z,dx,dz,r,k=1){const i=this.i++%ANZ;this.A.setXYZW(i,x,z,dx,dz);this.B.setXYZ(i,U.uZeit.value,r,Math.min(1,k));this.g.instanceCount=Math.min(ANZ,this.i);this.A.needsUpdate=this.B.needsUpdate=true}
 // alle vier Zehntel nachsehen, wer sich bewegt hat; p Ort, r halbe Breite der Spur
 geht(p,r,k){const W=this.S.W,a=this.wo.get(p);if(!a){this.wo.set(p,[p.x,p.z]);return}const dx=p.x-a[0],dz=p.z-a[1],l=Math.hypot(dx,dz);if(l<r*1.1)return;a[0]=p.x;a[1]=p.z;if(l>8)return;/* versetzt, nicht gegangen */if(p.y>W.hoehe(p.x,p.z)+.8||W.hw(p.x,p.z)<0)return;
  const n=Math.min(6,Math.ceil(l/(r*1.6)));for(let i=1;i<=n;i++)this.tritt(p.x-dx*(1-i/n),p.z-dz*(1-i/n),dx/l,dz/l,r,k)}
 schritt(dt){if(!Q.pfad||(this.t+=dt)<.2)return;this.t=0;const S=this.S,c=S.K.C.position,nah=p=>Math.abs(p.x-c.x)<90&&Math.abs(p.z-c.z)<90;if(S.K.innen)return;
  if(S.J.an&&!S.J.reitet&&!S.J.boot)this.geht(S.J.p,.34,.72+.2*(S.J.hock||0));
  for(const w of S.tiere)if(!w.tot&&nah(w.p)){const g=(w.T?.A.gr||1)*(w.gr||1);this.geht(w.p,.16+.24*g,Math.min(1,.45+.35*g))}
  for(const t of S.leute)if(!t.weit&&nah(t.g.position))this.geht(t.g.position,.31,.68);for(const f of S.kaempfer||[])if(f.p&&nah(f.p))this.geht(f.p,.34,.78);for(const p of S.mitOrte||[])if(nah(p))this.geht(p,.34,.72)}
 male(){const K=this.K,g=PF.uPf.value;if(!Q.pfad||K.innen||drinnen(K.C.position)||!this.g.instanceCount){g.w=0;return}const c=K.C.position,f=WEITE/512;g.x=Math.round(c.x/f)*f;g.y=Math.round(c.z/f)*f;g.w=1;this.u.uZeit.value=U.uZeit.value;this.u.uH.value=HALT[Q.pfad];
  const R=K.R,alt=R.getRenderTarget();R.setRenderTarget(this.rt);R.setClearColor(0,0);R.clear(true,false,false);R.render(this.Z,this.C);R.setRenderTarget(alt)}}
