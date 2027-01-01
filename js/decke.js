// Naesse und Schnee am Ort (V20): Bis V19 war die ganze Welt gleich nass und gleich verschneit. Jetzt merkt sich eine Karte von 96 m um die Kamera je Viertelmeter,
// wie nass es ist, wie viel Schnee liegt und wo Regenwasser rinnt. Unter Daechern bleibt es trocken, unter Kronen halb, in der Sonne trocknet und taut es zuerst, hinter
// Hindernissen bleibt Schnee liegen, am Feuer taut er weg, und an Haengen laeuft der Regen in kleinen Rinnsalen ab. Was etwas ueber dem Boden hat, sagen die Karten der
// Lichtsonden (sonden.js). Ausserhalb gelten wie bisher die Werte der ganzen Welt (uNass, uSchnee), und die Karte entfernt sich nie weit von ihnen: Klang, Spuren und Spielregeln rechnen damit.
// Das fertige Bild traegt links diese Karte, rechts die verbrannten Flaechen (brand.js): der Boden hat keinen freien Bildplatz mehr
import {T,U,Q,LICHT} from './kern.js';import {KARTE} from './sonden.js';import {BRAND} from './brand.js';import {winterlich} from './unwetterplan.js';
const N=384,BREIT=96,TAKT=.2,V2=T.Vector2;
const ALLES=LICHT.replace('precision highp float;precision highp int;','')+KARTE+/*glsl*/`
// Unterseite von etwas, das ueber dem Boden haengt (Dach, Zelt, Krone), sonst 999
float dach(vec2 t){float g=gY(t),o=uY(t);return o<uKY.x-1.&&o-g>.35?o:999.;}`;
export class Decke{
 constructor(S){this.S=S;this.K=S.K;this.K.Dk=this;this.neu=true;this.t=0;this.ver=-1;this.bm=new V2(1e9,0);this.ruhe=99;
  this.bild=new T.WebGLRenderTarget(N+256,N,{format:T.RGBAFormat,type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});U.uLag.value.set(0,0,1/BREIT,0)}
 baue(){if(this.A)return;const K=this.K,v=x=>({value:x}),ziel=()=>new T.WebGLRenderTarget(N,N,{format:T.RGBAFormat,type:T.FloatType,depthBuffer:false,generateMipmaps:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter});
  this.A=ziel();this.B=ziel();K.Son.baue();const g=K.Son.g;
  this.m=K.fsq(ALLES+/*glsl*/`uniform sampler2D tA;uniform vec2 uM,uSch;uniform float uNeu,uH,uFall,uTaut;
vec2 ort(vec2 f){return uM+(f/${N}.-.5)*${BREIT}.;}
// Boden mit kleinen Rinnen, in denen sich das Wasser sammelt
float grund(vec2 q){return gY(kuv(q))+(texture(uRausch,q*.071).r-.5)*.16+(texture(uRausch,q*.23+.3).g-.5)*.05;}
vec4 alt(ivec2 P){P+=ivec2(uSch);return P.x<0||P.y<0||P.x>=${N}||P.y>=${N}?vec4(0.,0.,0.,-1.):texelFetch(tA,P,0);}
const ivec2 R4[4]=ivec2[4](ivec2(1,0),ivec2(-1,0),ivec2(0,1),ivec2(0,-1));
void main(){ivec2 P=ivec2(gl_FragCoord.xy);vec2 q=ort(gl_FragCoord.xy),t=kuv(q);vec4 A=alt(P);bool neu=uNeu>.5||A.a<-.5;float g=gY(t),d=dach(t),luft=d-g,zu=d>900.?0.:mix(1.,.45,smoothstep(3.5,6.5,luft)),offen=1.-zu;
 vec3 n=normalize(vec3(gY(kuv(q-vec2(1.,0.)))-gY(kuv(q+vec2(1.,0.))),2.,gY(kuv(q-vec2(0.,1.)))-gY(kuv(q+vec2(0.,1.)))));
 // Sonne am Boden: Schatten von Baeumen, Zelten und Haengen halten laenger nass und weiss
 float so=uSonne.y>.04?sat(dot(n,uSonne)*1.4)*sat(dot(uSonneF,vec3(.16)))*schatten(vec3(q.x,g+.12,q.y),vec3(0.,1.,0.)):0.;
 // im Windschatten hoher Dinge weht der Schnee zusammen, davor weg
 vec2 wi=uWind.xy/max(length(uWind.xy),.01);float hi=max(tY(kuv(q-wi*1.1)),tY(kuv(q-wi*2.3)*1.))-g,vo=tY(kuv(q+wi*.7))-g,lee=1.+.55*smoothstep(.35,1.2,hi)*step(hi,9.)-.35*smoothstep(.35,1.,vo)*step(vo,9.)+(texture(uRausch,q*.037).b-.5)*.5;
 float warm=0.;for(int i=0;i<4;i++){vec3 f=uFeuer[i].xyz;if(i!=1&&uFeuer[i].w>.2&&abs(f.y-g)<3.){float r=distance(f.xz,q);warm=max(warm,smoothstep(2.9,1.2,r)*min(1.,uFeuer[i].w));}}
 float w,s,f;if(neu){w=sat(uNass*(1.15-.5*so)*offen*(1.-.8*warm));s=sat(uSchnee*lee*(1.15-.35*so*uTaut))*offen*(1.-warm);f=min(uRegen,uNass)*.25*offen;}
 else{w=A.r;s=A.g;f=A.b;
  if(uRegen>.15)w+=uH*1.5*uRegen*offen;else w-=uH*(.20+.60*so+.12*uWind.z+4.*warm);
  if(uFall>.3)s+=uH*.30*uFall*offen*lee;s-=uH*((.007+uTaut*(.014+.080*so)+.07*uRegen)+6.*warm);if(s>0.&&uTaut>.3&&so>.2)w+=uH*.5;
  w=clamp(w,offen*max(0.,uNass-.45)*(1.-warm),max(offen*min(1.,uNass+.35),.3*(1.-offen)*uNass));s=clamp(s,offen*(1.-warm)*max(0.,uSchnee*lee-.35),offen*min(1.,(uSchnee+.30)*max(lee,.6)));}
 // Wasser laeuft zu den tieferen Nachbarn, hoechstens ein Feld je Schritt; die Abfluesse der Nachbarn rechnet jedes Feld selbst nach, so geht nichts verloren
 if(uRegen>.02||f>.002||A.b>.002){float h0=grund(q)+f*.03;float ab=0.;for(int i=0;i<4;i++)ab+=max(0.,h0-grund(q+vec2(R4[i])*${BREIT/N})-max(alt(P+R4[i]).b,0.)*.03);float raus=f*min(.85,ab*9.),rein=0.;
  for(int i=0;i<4;i++){vec4 B=alt(P+R4[i]);if(B.b<.002||B.a<-.5)continue;vec2 qb=q+vec2(R4[i])*${BREIT/N};float hb=grund(qb)+B.b*.03,su=0.;for(int j=0;j<4;j++)su+=max(0.,hb-grund(qb+vec2(R4[j])*${BREIT/N})-(j==(i^1)?f:max(alt(P+R4[i]+R4[j]).b,0.))*.03);if(su>0.)rein+=B.b*min(.85,su*9.)*max(0.,hb-h0)/su;}
  // vom Rand eines Dachs tropft, was darauf gefallen ist
  float tr=0.;if(d>900.)for(int i=0;i<4;i++)if(dach(kuv(q+vec2(R4[i])*.3))<g+3.6)tr+=.25;
  f=min(f-raus+rein+uRegen*(.012*offen+.06*tr)-.0045-.02*f,/* nie mehr Wasser, als es wirklich nass ist: sonst stehen nach einem Sprung in der Zeit Pfuetzen auf trockenem Boden */1.6*sat(max(uNass,uPfu)*1.6+.05*uRegen));f=max(f,0.);if(tr>0.)w=max(w,uRegen*.9);}else f=0.;
 w=max(w,sat(f*1.6)*.9);gl_FragColor=vec4(w,s,f,1.);}`,{...U,...g,tA:v(null),uM:v(new V2),uSch:v(new V2),uNeu:v(0),uH:v(0),uFall:v(0),uTaut:v(1)},{defines:{FEUER:4}});
  this.m.name='decke'}
 packe(voll){const K=this.K;this.p??=K.fsq(ALLES+/*glsl*/`uniform sampler2D tA,tB;uniform vec2 uM;uniform float uVoll;
void main(){vec2 f=gl_FragCoord.xy;if(f.x>${N}.){gl_FragColor=vec4(0.);if(f.y<256.)gl_FragColor.rg=textureLod(tB,(uBM+((f-vec2(${N}.,0.))/256.-.5)*1024.)/1024.,0.).rg;return;}
 if(uVoll<.5){gl_FragColor=vec4(0.,0.,0.,999.);return;}vec4 A=texelFetch(tA,ivec2(f),0);float a=999.;for(int i=0;i<9;i++)a=min(a,dach(kuv(uM+((f+vec2(i%3-1,i/3-1))/${N}.-.5)*${BREIT}.)));
 gl_FragColor=vec4(A.rgb,a>900.?999.:a-uLay);}`,{...U,...(this.A?K.Son.g:{kG:{value:null},kT:{value:null},kU:{value:null},uKM:{value:new T.Vector4(0,0,1,0)},uKY:{value:new V2}}),tA:{value:null},tB:{value:BRAND},uM:{value:new V2},uVoll:{value:0}},{defines:{FEUER:4}});
  if(voll&&!this.pV){/* die Karten der Sonden gibt es erst jetzt */Object.assign(this.p.uniforms,K.Son.g);this.p.needsUpdate=this.pV=true}
  const t=U.tBR.value;U.tBR.value=null;const u=this.p.uniforms;u.tA.value=voll?this.A.texture:null;u.uVoll.value=voll?1:0;if(voll)u.uM.value.copy(this.m.uniforms.uM.value);K.voll(this.p,this.bild);U.tBR.value=this.bild.texture;this.ver=BRAND.version;this.bm.copy(U.uBM.value)}
 // vor dem Bild, nach Schatten und Sonden
 schritt(){const{S,K}=this,u=S.Uhr,c=K.C.position,L=U.uLag.value,z=u?.zeit??0,na=U.uNass.value,sn=U.uSchnee.value,h=this.z===undefined?0:z-this.z;this.z=z;
  let an=Q.naesse>0&&!K.innen&&!K.unter&&!!K.Son;if(na>.004||sn>.004||U.uRegen.value>.02)this.ruhe=0;else if(an&&this.ruhe<6)this.ruhe+=Math.abs(h);if(this.ruhe>=6)an=false;
  if(!an){if(!K.unter)this.neu=true;if(!K.unter)L.w=0;if(this.ver!==BRAND.version||!this.bm.equals(U.uBM.value)||U.tBR.value!==this.bild.texture){this.packe(L.w>0)}return}
  this.baue();const So=K.Son;if(!So.an&&(!So.ort||So.ort.distanceTo(c)>4||++So.alter>150))So.zeichne();
  const m=this.m.uniforms,x=Math.round(c.x),y=Math.round(c.z),sx=(x-L.x)*N/BREIT,sy=(y-L.y)*N/BREIT;
  if(Math.abs(h)>1.5||Math.hypot(sx,sy)>240||Math.abs(na-this.na)>.12||Math.abs(sn-this.sn)>.12)this.neu=true;this.na=na;this.sn=sn;this.h=(this.h||0)+Math.max(h,0);this.t+=Math.min(S.gT||1/60,.5);
  let n=0;if(this.neu){n=28;this.h=0}else if(this.t>=TAKT||sx||sy)n=1;
  if(n){this.t=this.neu?0:this.t%TAKT;m.uNeu.value=this.neu?1:0;m.uSch.value.set(this.neu?0:sx,this.neu?0:sy);m.uM.value.set(x,y);L.x=x;L.y=y;U.uLay.value=Math.round(c.y);m.uH.value=this.h;this.h=0;m.uFall.value=u?.w?.[3]||0;
   const H=u?.stunde??12;m.uTaut.value=(H>6.5&&H<19?1:.15)*(winterlich(Math.floor((z-24)/6))?.15:1);if(!this.neu&&!U.uRegen.value&&n>1)n=1;if(this.neu&&U.uRegen.value<.05)n=1;
   for(let i=0;i<n;i++){m.tA.value=this.A.texture;K.voll(this.m,this.B);[this.A,this.B]=[this.B,this.A];m.uNeu.value=0;m.uH.value=0;m.uSch.value.set(0,0)}
   this.neu=false;L.w=Q.naesse;this.packe(true)}
  else if(this.ver!==BRAND.version||!this.bm.equals(U.uBM.value))this.packe(true)}
}
