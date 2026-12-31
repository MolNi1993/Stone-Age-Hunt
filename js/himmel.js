// Himmel und Tageszeiten
import {T,U,Q,material,bild,hole,tex2,LICHT} from './kern.js';import {Wolken,WOLK_Q,klarbild,schwelle} from './wolken.js';
// klar: wie sehr der wolkenlose Verlauf des Fotos gilt, wenn raeumliche Wolken davor ziehen, cu: Anteil des Himmels unter ihnen; hell: Himmelshelligkeit, son: Sonnenstaerke/Farbe, hoehe: Sonnenhoehe (Grad), az: Sonnenrichtung (Grad, 0=Norden, 90=Osten)
export const ZEITEN={
 morgen:{h:'kloofendal_misty',klar:0.85,cu:.22,hell:1.0,son:[7.5,5.0,2.9],hoehe:9,az:98,nebel:[.0042,.020,.00008,.9],nf:[1.05,.98,.90],strahl:.0085,wolken:.15,wind:.25,look:{belicht:1.0,warm:[1.05,1,.93],saett:1.05,min:.25,max:3}},
 mittag:{h:'kloofendal_48d',klar:1,cu:.28,hell:2.1,son:[13.5,12.4,10.6],hoehe:43,az:150,nebel:[.00032,.004,.00003,.35],nf:[1,1,1],strahl:.0009,wolken:.55,wind:.5,look:{belicht:1.05,warm:[1.02,1,.97],saett:1.08,min:.3,max:4}},
 abend:{h:'belfast_sunset',klar:0.6,cu:.28,hell:.62,son:[9.5,4.9,2.0],hoehe:7,az:262,nebel:[.0013,.012,.00006,1.0],nf:[1.05,.92,.82],strahl:.0050,wolken:.12,wind:.35,look:{belicht:1.0,warm:[1.05,1,.93],saett:1.08,min:.2,max:3}},
 daemmerung:{h:'qwantani_dawn',klar:0.6,cu:.24,hell:.56,son:[8.2,4.0,2.0],hoehe:5,az:78,nebel:[.0030,.022,.00008,.9],nf:[1,.96,1],strahl:.0065,wolken:.1,wind:.2,look:{belicht:.95,warm:[1.07,1,.93],saett:1.16,min:.18,max:3,kontrast:1.12}},
 schnee:{h:'snow_field',klar:0.9,cu:.40,hell:1.45,son:[5.6,5.0,4.3],hoehe:19,az:165,nebel:[.0024,.007,.00018,.5],nf:[1,1.0,1.03],strahl:.0016,wolken:.2,wind:.8,schnee:1,look:{belicht:1.42,warm:[1,1,1.02],saett:1.05,min:.4,max:4,kontrast:1.18}},
 nacht:{h:'qwantani_moonrise',klar:0.9,cu:.24,hell:.020,son:[.20,.25,.36],hoehe:33,az:135,nebel:[.0014,.014,.00004,.7],nf:[.8,.95,1.2],strahl:.0030,wolken:.2,wind:.3,nacht:1,look:{belicht:.74,warm:[.90,.98,1.12],saett:.78,min:.02,max:.6,kontrast:1.08}}};
// Himmelsbild A oder B: a = Drehung, Helligkeit, Exponent der Hoehenverzerrung; g = Wolkengrau und Bedeckung
export const HIMMEL_Q=WOLK_Q+/*glsl*/`
// Mit raeumlichen Wolken kommt das flache Grau erst bei fast geschlossener Decke dazu
vec4 grau(vec4 g){if(uWM.x>0.)g.a*=smoothstep(.30,.92,g.a);return g;}
vec2 himmelUV(vec2 q,vec4 a){float el=90.-100.8*q.y;if(el>0.)el=90.*pow(el/90.,a.z);return vec2(q.x-a.x,(90.-el)/100.8);}
vec3 decke(vec3 c,vec3 e,vec4 g,sampler2D r,vec2 zug){c.g=max(c.g,min(c.r,c.b)*.97);/* kein lila Himmel, siehe klarfarbe in kern.js */if(g.a<.004)return c;vec2 q=e.xz/(e.y+.16)*.105;float n=textureLod(r,q+zug,0.).r*.55+textureLod(r,q*2.3+zug*1.7+.3,0.).g*.3+textureLod(r,q*5.1+zug*2.2,0.).b*.15;float o=smoothstep(.62-.75*g.a,.92-.75*g.a,n)*min(1.,g.a*1.6);float m=textureLod(r,q*.5+zug*.6+.7,0.).r;return mix(c,g.rgb*(.62+.40*e.y+.62*(n-.45)+.75*(m-.5)*smoothstep(.0,.25,e.y)),max(o,g.a*g.a*.96));}
`;
// Zeichen am Himmel (unwetterplan.js). Nordlicht: ein gefaltetes Band aus Rauschen in grosser Hoehe, senkrecht nach oben gezogen, unten scharf und gruen, oben violett.
// Sternschnuppen: acht Bahnen, die alle vom selben Punkt wegstreben. Finsternis: die Mondscheibe vor der Sonne, bei voller Bedeckung Strahlenkranz, Sterne und ein heller Saum am Horizont
const ZEICHEN_Q=/*glsl*/`
vec3 polar(vec3 r){if(r.y<.015)return vec3(0.);float z=uZeit*.006,j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));vec3 s=vec3(0.);
 for(int i=0;i<SCHRITTE;i++){float k=(float(i)+j)/float(SCHRITTE);vec2 p=r.xz/(r.y+.13)*(1.+.62*k)+vec2(3.1,1.7);vec2 w=textureLod(uRausch,p*.017+vec2(z*.5,-z*.3),0.).rg-.5;
  float n=textureLod(uRausch,p*vec2(.019,.052)+w*.20+vec2(z*.35,z*.12),0.).r,b=exp(-pow((n-.5)*21.,2.)),st=textureLod(uRausch,vec2(p.x*.42+w.x*2.2,p.y*.035+z*1.6),0.).g*.62+textureLod(uRausch,vec2(p.x*1.55-w.y*3.1,p.y*.09-z*2.3),0.).r*.38;st=smoothstep(.22,.78,st);
  s+=mix(vec3(.09,1.,.40),vec3(.55,.13,.80),smoothstep(.12,.70,k))*b*(.22+1.75*st*st)*smoothstep(0.,.05,k)*exp(-k*3.1);}
 return s*(.43/float(SCHRITTE))*smoothstep(.015,.16,r.y)*mix(.35,1.,smoothstep(-.5,.6,-r.z));}
vec3 schnuppen(vec3 r){vec3 s=vec3(0.),q=normalize(vec3(.35,.80,-.55));for(int i=0;i<8;i++){float e=float(i),t=uZeit*(.17+.021*e)+e*7.31,f=fract(t)*2.6;if(f>1.)continue;vec3 h=fract(sin(vec3(floor(t)*12.9898+e*78.233,floor(t)*39.346+e*11.135,floor(t)*73.156+e*52.235))*437.585);if(h.z>.8)continue;
  float a=h.x*6.2832,g=mix(.22,1.05,h.y);vec3 o=vec3(cos(a)*cos(g),sin(g),sin(a)*cos(g)),d=normalize(o*dot(o,q)-q);float w=atan(dot(r,d),dot(r,o)),u=f*mix(.25,.65,h.z)-w;if(u<-.004||w<0.||dot(r,o)<.3)continue;/* auf dem Grosskreis, sonst liefe der Schweif neben der Bahn */
  s+=mix(vec3(1.,.92,.78),vec3(.66,.86,1.),h.z)*smoothstep(mix(.0017,.0009,min(1.,u*9.)),0.,abs(dot(r,cross(o,d))))*smoothstep(-.004,.002,u)*exp(-max(u,0.)*11.)*smoothstep(0.,.05,w)*smoothstep(0.,.15,f)*smoothstep(1.,.55,f)*(.35+h.y);}return s*.62;}
vec3 finsternis(vec3 c,vec3 r,float mu,inout float s){float R=mix(.0080,.0175,uFi.z),dun=smoothstep(.45,1.,uFi.y);c*=1.-dun*(.35+.35*smoothstep(-.1,.75,mu));c/=1.+dot(c,vec3(.3,.6,.1))*dun*26.;/* das Foto hat seine Sonne schon in den Wolken */c=mix(c,dot(c,vec3(.3,.6,.1))*vec3(.62,.80,1.25),dun*.55);if(mu>.97){vec3 a=normalize(cross(uSonne,vec3(0.,1.,0.)));vec2 p=vec2(dot(r,a),dot(r,cross(a,uSonne)))/R;float l=length(p),m=length(p-vec2(.93,.37)*uFi.x);
  s=smoothstep(1.03,.97,l)*smoothstep(1.02,1.06,m);float ganz=smoothstep(.93,1.,uFi.y);vec2 n=p/max(l,.001);float k=textureLod(uRausch,n*.16+.31,0.).r*.7+textureLod(uRausch,n*.47+.11,0.).g*.5;
  c+=vec3(.90,.95,1.)*ganz*smoothstep(.98,1.04,l)*(1.5*exp(-(l-1.)*4.)+.55*exp(-(l-1.)*.80)*(.15+1.9*k*k))*.62;c+=vec3(1.,.30,.22)*ganz*smoothstep(1.08,1.02,l)*smoothstep(.99,1.01,l)*smoothstep(.62,.75,textureLod(uRausch,n*.9,0.).r)*2.;c*=mix(1.,smoothstep(.97,1.02,m),smoothstep(.55,.95,uFi.y)*smoothstep(1.6,1.,l));}
 float g=smoothstep(.75,1.,uFi.y);c+=vec3(1.,.46,.18)*.16*g*exp(-max(r.y,0.)*8.);vec3 st=floor(r*230.),h=hash3(st);c+=vec3(.9,.95,1.1)*smoothstep(.16,.0,length(fract(r*230.)-.5-(h-.5)*.5))*step(.991,h.x)*(.3+h.y)*.16*smoothstep(.97,1.,uFi.y)*smoothstep(.12,.4,r.y);return c;}
// Regenbogen gegenueber der Sonne: Hauptbogen bei 42 Grad (aussen rot), schwacher Nebenbogen bei 51 (innen rot), darin etwas heller
vec3 spektrum(float t){vec4 e=vec4(t-.84,t-.03,t-.56,t-.24)/vec4(.20,.12,.20,.19);e=exp(-e*e);return vec3(e.x+.32*e.y,e.z,e.w)*smoothstep(-.25,.1,t)*smoothstep(1.3,.95,t);}
// Er malt mit dem Licht, das dahinter schon da ist (Ergebnis = Bild * (1 + dies))
vec3 regenbogen(vec3 r,float mu,float k){float w=acos(clamp(-mu,-1.,1.))*57.29578;if(w>56.)return vec3(0.);float n=textureLod(uRausch,vec2(r.x*.9+r.z*.4,r.y*.7)+.2,1.).r;
 return k*(spektrum((w-40.3)/2.3)*mix(.45,1.15,n)*.78+spektrum((53.9-w)/3.3)*.24*n+.08*smoothstep(41.,33.,w));}
`;
export class Himmel{
 constructor(K){this.K=K;this.tief={};this.fein={};this.klar={};
  this.uni={uFein:{value:null},uFeinB:{value:null},uTA:{value:null},uTB:{value:null},uA:{value:new T.Vector4(0,1,1,0)},uB:{value:new T.Vector4(0,0,1,0)},uGrau:{value:new T.Vector4(1,1,1,0)},uZug:{value:new T.Vector2},uSchein:{value:1},uNacht:{value:0},uPolar:{value:0},uStrom:{value:0},uFi:{value:new T.Vector4(9,0,0,1)},uBogen:{value:0}};this.wo=new Wolken(this);
  const m=material({name:'himmel',uniforms:this.uni,depthWrite:false,v:`varying vec3 d;void main(){mat4 P=projectionMatrix;d=mat3(inverse(viewMatrix))*vec3((position.x+P[2][0])/P[0][0],(position.y+P[2][1])/P[1][1],-1.);gl_Position=vec4(position.xy,.9999999,1.);}`,
   f:`varying vec3 d;uniform sampler2D uFein,uFeinB,uTA,uTB;uniform vec4 uA,uB,uGrau;uniform vec2 uZug;uniform float uSchein,uNacht,uPolar,uStrom;uniform vec4 uFi;${HIMMEL_Q}${ZEICHEN_Q.replaceAll('SCHRITTE',({niedrig:12,mittel:18})[Q.name]||26)}
    vec3 satz(sampler2D t,sampler2D f,sampler2D kl,float kw,vec2 q,vec4 a){q=himmelUV(q,a);vec2 gx=dFdx(q),gy=dFdy(q);if(abs(gx.x)>.5)gx.x-=sign(gx.x);if(abs(gy.x)>.5)gy.x-=sign(gy.x);vec3 b=textureLod(t,vec2(q.x,min(q.y,.985)),0.).rgb;vec3 k=textureGrad(f,vec2(q.x,min(q.y,.995)),gx,gy).rgb*2.-1.;k=sign(k)*k*k*3.;b*=exp2(k);if(uWM.x*kw>0.)b=mix(b,textureLod(kl,q,0.).rgb,kw);return b*a.y;}
    void main(){if(uPass>.5)discard;vec3 r=normalize(d);float y=max(r.y,.0);vec3 e=normalize(vec3(r.x,y+.002,r.z));vec2 q=vec2(atan(-e.x,-e.z)/(2.*PI)+.5,acos(clamp(e.y,-1.,1.))/PI/.56);vec3 c=satz(uTA,uFein,uKA,uWM.z,q,uA);if(uB.y>0.)c+=satz(uTB,uFeinB,uKB,uWM.w,q,uB);c=decke(c,e,grau(uGrau),uRausch,uZug);float frei=1.-uGrau.a;
    float mu=dot(r,uSonne);if(uNacht<=0.){float s=smoothstep(cos(.0088),cos(.0072),mu);if(uFi.z>0.)c=finsternis(c,r,mu,s);c+=uSonneF*(s*90.*uFi.w*step(0.,r.y)+.55*pow(max(mu,0.),900.)+.055*pow(max(mu,0.),60.))*uSchein*mix(.05,1.,frei*frei);}
    else{vec3 st=floor(r*230.);vec3 h=hash3(st);float w=length(fract(r*230.)-.5-(h-.5)*.5);c+=vec3(.9,.95,1.1)*smoothstep(.16,.0,w)*step(.986,h.x)*(.3+h.y*.9)*.09*smoothstep(0.,.25,r.y)*smoothstep(.45,1.,uNacht)*frei*frei*frei;
     float ms=smoothstep(cos(.0135),cos(.0125),mu)*smoothstep(.2,.85,uNacht)*frei;if(ms>0.){vec3 a=normalize(cross(uSonne,vec3(0.,1.,0.)));vec2 mq=vec2(dot(r,a),dot(r,cross(a,uSonne)))/.013;float k=texture(uRausch,mq*.16+.3).r*.6+texture(uRausch,mq*.4).g*.4;c=mix(c,vec3(.95,.97,1.)*(.55+.75*k)*.8*sqrt(max(0.,1.-dot(mq,mq)*.55)),ms);}c+=uSonneF*(.5*pow(max(mu,0.),1400.)+.10*pow(max(mu,0.),90.))*mix(.25,1.,frei);if(uPolar>0.)c+=polar(r)*uPolar*frei;if(uStrom>0.)c+=schnuppen(r)*uStrom*frei;}
    if(uWM.x>0.){vec4 w=wolkBild(e);c=c*w.a+w.rgb;}
    gl_FragColor=vec4(nebel(c,cameraPosition+r*mix(7000.,1400.,smoothstep(0.,.12,r.y))),1.);}`});
  this.m=new T.Mesh(new T.PlaneGeometry(2,2),m);this.m.frustumCulled=false;this.m.renderOrder=900;this.m.layers.enable(3);this.K.D.add(this.m);
  // Der Regenbogen steht nicht hinter den Bergen, sondern im Regen davor: eigene Schicht in 260 m Tiefe, nur da, wenn es einen gibt (tag.js)
  const b=material({name:'regenbogen',uniforms:{uBogen:this.uni.uBogen},transparent:true,depthWrite:false,blending:T.CustomBlending,v:`varying vec3 d;void main(){mat4 P=projectionMatrix;d=mat3(inverse(viewMatrix))*vec3((position.x+P[2][0])/P[0][0],(position.y+P[2][1])/P[1][1],-1.);vec4 k=P*vec4(0.,0.,-260.,1.);gl_Position=vec4(position.xy,k.z/k.w,1.);}`,
   f:`varying vec3 d;uniform float uBogen;${ZEICHEN_Q.slice(ZEICHEN_Q.indexOf('vec3 spektrum'))}
    void main(){if(uPass>.5)discard;vec3 r=normalize(d);vec3 c=regenbogen(r,dot(r,uSonne),uBogen);if(c.r+c.g+c.b<.002)discard;gl_FragColor=vec4(c,0.);}`});
  b.blendSrc=T.DstColorFactor;b.blendDst=T.OneFactor;b.blendSrcAlpha=T.ZeroFactor;b.blendDstAlpha=T.OneFactor;
  this.bo=new T.Mesh(this.m.geometry,b);this.bo.frustumCulled=false;this.bo.renderOrder=901;this.bo.visible=false;this.K.D.add(this.bo)}
 async lade(namen){this.info??=await hole('assets/himmel.json','json');await Promise.all(namen.map(async z=>{const k=ZEITEN[z].h;if(this.tief[k])return;this.tief[k]=1;const[b,i]=await Promise.all([hole(`assets/himmel_${k}_tief.bin`),bild(`assets/himmel_${k}.jpg`)]);
   const a=new Uint16Array(b),w=512,h=a.length/3/w,d=new Uint16Array(w*h*4);for(let j=0;j<w*h;j++){d[j*4]=a[j*3];d[j*4+1]=a[j*3+1];d[j*4+2]=a[j*3+2];d[j*4+3]=15360}const t=new T.DataTexture(d,w,h,T.RGBAFormat,T.HalfFloatType);t.wrapS=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;this.tief[k]=t;this.klar[k]=klarbild(d,w,h);const f=tex2(i,{aniso:4});f.wrapT=T.ClampToEdgeWrapping;this.fein[k]=f}))}
 setze(name,o={}){this.uni.uBogen.value=0;this.bo.visible=false;const z={...ZEITEN[name],...o};this.zeit=name;this.z=z;const k=z.h,inf=Object.entries(this.info).find(([n])=>n.startsWith(k))[1];U.uHimmelT.value=this.tief[k];const n_=this.uni;n_.uFein.value=n_.uFeinB.value=this.fein[k];n_.uTA.value=n_.uTB.value=this.tief[k];n_.uKA.value=n_.uKB.value=this.klar[k];n_.uWM.value.z=n_.uWM.value.w=z.klar;U.uWo.value.x=schwelle(z.cu);n_.uGrau.value.w=0;
  const az=z.az*Math.PI/180,el=z.hoehe*Math.PI/180;U.uSonne.value.set(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el)).normalize();const d=U.uSonne.value;let a=Math.atan2(-d.x,-d.z)/(2*Math.PI)+.5;U.uDreh.value=a-inf.sonneU;
  n_.uA.value.set(U.uDreh.value,z.hell,1,0);n_.uB.value.set(0,0,1,0);U.uHell.value=z.hell;U.uSonneF.value.setRGB(...z.son);inf.sh.forEach((v,i)=>U.uSH.value[i].fromArray(v));const hs=inf.mittel;const s=Math.max(d.y,0);U.uBoden.value.setRGB(...[0,1,2].map(i=>[.17,.145,.09][i]*(1+(z.schnee||0)*3.4)*(hs[i]*Math.PI*z.hell+z.son[i]*s*.55)));
  U.uNebel.value.set(...z.nebel);U.uNebelF.value.setRGB(...z.nf);U.uWolken.value=Q.wolken?.8:z.wolken;U.uSchnee.value=z.schnee||0;U.uNass.value=z.nass||0;this.uni.uNacht.value=z.nacht||0;this.uni.uPolar.value=this.uni.uStrom.value=0;this.uni.uFi.value.set(9,0,0,1);this.uni.uSchein.value=z.schein??1;this.wind=z.wind;U.uWind.value.z=z.wind;
  Object.assign(this.K.look,{belicht:1,warm:[1,1,1],saett:1.08,kontrast:1.06,min:.1,max:4,anpass:.75,farbt:[1,1,1]},z.look);this.K.mStr.uniforms.dicht.value=z.strahl;this.K.fernNeu=true;this.K.lumNeu=true}
}
