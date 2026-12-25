// Himmel und Tageszeiten
import {Ein,flaeche} from './packung.js';
import {T,U,material,bild,hole,entpacke,tex2,LICHT} from './kern.js';
// hell: Himmelshelligkeit, son: Sonnenstaerke/Farbe, hoehe: Sonnenhoehe (Grad), az: Sonnenrichtung (Grad, 0=Norden, 90=Osten)
export const ZEITEN={
 morgen:{h:'kloofendal_misty',hell:1.0,son:[7.5,5.0,2.9],hoehe:9,az:98,nebel:[.0042,.020,.00008,.9],nf:[1.05,.98,.90],strahl:.0085,wolken:.15,wind:.25,look:{belicht:1.0,warm:[1.05,1,.93],saett:1.05,min:.25,max:3}},
 mittag:{h:'kloofendal_48d',hell:2.1,son:[13.5,12.4,10.6],hoehe:43,az:150,nebel:[.00032,.004,.00003,.35],nf:[1,1,1],strahl:.0009,wolken:.55,wind:.5,look:{belicht:1.05,warm:[1.02,1,.97],saett:1.08,min:.3,max:4}},
 abend:{h:'belfast_sunset',hell:.62,son:[9.5,4.9,2.0],hoehe:7,az:262,nebel:[.0013,.012,.00006,1.0],nf:[1.05,.92,.82],strahl:.0050,wolken:.12,wind:.35,look:{belicht:1.0,warm:[1.05,1,.93],saett:1.08,min:.2,max:3}},
 daemmerung:{h:'qwantani_dawn',hell:.56,son:[8.2,4.0,2.0],hoehe:5,az:78,nebel:[.0030,.022,.00008,.9],nf:[1,.96,1],strahl:.0065,wolken:.1,wind:.2,look:{belicht:.95,warm:[1.07,1,.93],saett:1.16,min:.18,max:3,kontrast:1.12}},
 schnee:{h:'snow_field',hell:1.45,son:[5.6,5.0,4.3],hoehe:19,az:165,nebel:[.0024,.007,.00018,.5],nf:[1,1.0,1.03],strahl:.0016,wolken:.2,wind:.8,schnee:1,look:{belicht:1.42,warm:[1,1,1.02],saett:1.05,min:.4,max:4,kontrast:1.18}},
 nacht:{h:'qwantani_moonrise',hell:.020,son:[.20,.25,.36],hoehe:33,az:135,nebel:[.0014,.014,.00004,.7],nf:[.8,.95,1.2],strahl:.0030,wolken:.2,wind:.3,nacht:1,look:{belicht:.74,warm:[.90,.98,1.12],saett:.78,min:.02,max:.6,kontrast:1.08}}};
// Himmelsbild A oder B: a = Drehung, Helligkeit, Exponent der Hoehenverzerrung; g = Wolkengrau und Bedeckung
export const HIMMEL_Q=/*glsl*/`
vec2 himmelUV(vec2 q,vec4 a){float el=90.-100.8*q.y;if(el>0.)el=90.*pow(el/90.,a.z);return vec2(q.x-a.x,(90.-el)/100.8);}
vec3 decke(vec3 c,vec3 e,vec4 g,sampler2D r,vec2 zug){if(g.a<.004)return c;vec2 q=e.xz/(e.y+.16)*.105;float n=textureLod(r,q+zug,0.).r*.55+textureLod(r,q*2.3+zug*1.7+.3,0.).g*.3+textureLod(r,q*5.1+zug*2.2,0.).b*.15;float o=smoothstep(.62-.75*g.a,.92-.75*g.a,n)*min(1.,g.a*1.6);float m=textureLod(r,q*.5+zug*.6+.7,0.).r;return mix(c,g.rgb*(.62+.40*e.y+.62*(n-.45)+.75*(m-.5)*smoothstep(.0,.25,e.y)),max(o,g.a*g.a*.96));}
`;
export class Himmel{
 constructor(K){this.K=K;this.tief={};this.fein={};
  this.uni={uFein:{value:null},uFeinB:{value:null},uTA:{value:null},uTB:{value:null},uA:{value:new T.Vector4(0,1,1,0)},uB:{value:new T.Vector4(0,0,1,0)},uGrau:{value:new T.Vector4(1,1,1,0)},uZug:{value:new T.Vector2},uSchein:{value:1},uNacht:{value:0}};
  const m=material({name:'himmel',uniforms:this.uni,depthWrite:false,v:`varying vec3 d;void main(){mat4 P=projectionMatrix;d=mat3(inverse(viewMatrix))*vec3((position.x+P[2][0])/P[0][0],(position.y+P[2][1])/P[1][1],-1.);gl_Position=vec4(position.xy,.9999999,1.);}`,
   f:`varying vec3 d;uniform sampler2D uFein,uFeinB,uTA,uTB;uniform vec4 uA,uB,uGrau;uniform vec2 uZug;uniform float uSchein,uNacht;${HIMMEL_Q}
    vec3 satz(sampler2D t,sampler2D f,vec2 q,vec4 a){q=himmelUV(q,a);vec2 gx=dFdx(q),gy=dFdy(q);if(abs(gx.x)>.5)gx.x-=sign(gx.x);if(abs(gy.x)>.5)gy.x-=sign(gy.x);vec3 b=textureLod(t,vec2(q.x,min(q.y,.985)),0.).rgb;vec3 k=textureGrad(f,vec2(q.x,min(q.y,.995)),gx,gy).rgb*2.-1.;k=sign(k)*k*k*3.;return b*exp2(k)*a.y;}
    void main(){if(uPass>.5)discard;vec3 r=normalize(d);float y=max(r.y,.0);vec3 e=normalize(vec3(r.x,y+.002,r.z));vec2 q=vec2(atan(-e.x,-e.z)/(2.*PI)+.5,acos(clamp(e.y,-1.,1.))/PI/.56);vec3 c=satz(uTA,uFein,q,uA);if(uB.y>0.)c+=satz(uTB,uFeinB,q,uB);c=decke(c,e,uGrau,uRausch,uZug);float frei=1.-uGrau.a;
    float mu=dot(r,uSonne);if(uNacht<=0.){float s=smoothstep(cos(.0088),cos(.0072),mu);c+=uSonneF*(s*90.*step(0.,r.y)+.55*pow(max(mu,0.),900.)+.055*pow(max(mu,0.),60.))*uSchein*mix(.05,1.,frei*frei);}
    else{vec3 st=floor(r*230.);vec3 h=hash3(st);float w=length(fract(r*230.)-.5-(h-.5)*.5);c+=vec3(.9,.95,1.1)*smoothstep(.16,.0,w)*step(.986,h.x)*(.3+h.y*.9)*.09*smoothstep(0.,.25,r.y)*smoothstep(.45,1.,uNacht)*frei*frei*frei;
     float ms=smoothstep(cos(.0135),cos(.0125),mu)*smoothstep(.2,.85,uNacht)*frei;if(ms>0.){vec3 a=normalize(cross(uSonne,vec3(0.,1.,0.)));vec2 mq=vec2(dot(r,a),dot(r,cross(a,uSonne)))/.013;float k=texture(uRausch,mq*.16+.3).r*.6+texture(uRausch,mq*.4).g*.4;c=mix(c,vec3(.95,.97,1.)*(.55+.75*k)*.8*sqrt(max(0.,1.-dot(mq,mq)*.55)),ms);}c+=uSonneF*(.5*pow(max(mu,0.),1400.)+.10*pow(max(mu,0.),90.))*mix(.25,1.,frei);}
    gl_FragColor=vec4(nebel(c,cameraPosition+r*mix(7000.,1400.,smoothstep(0.,.12,r.y))),1.);}`});
  this.m=new T.Mesh(new T.PlaneGeometry(2,2),m);this.m.frustumCulled=false;this.m.renderOrder=900;this.m.layers.enable(3);this.K.S.add(this.m)}
 async lade(namen){this.info??=await hole('assets/himmel.json','json');await Promise.all(namen.map(async z=>{const k=ZEITEN[z].h;if(this.tief[k])return;this.tief[k]=1;const[b,i]=await Promise.all([entpacke(`assets/himmel_${k}_tief.bin`),bild(`assets/himmel_${k}.avif`)]);
   const nk=new Uint32Array(b,0,1)[0],kp=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,nk))),X=new Ein(b.slice(4+nk),kp.l),{w,h}=kp,e=[0,1,2].map(c=>flaeche(X,"h"+c,w,h,new Int32Array(w*h),0,1)),d=new Uint16Array(w*h*4);for(let j=0;j<w*h;j++){d[j*4]=e[0][j]<<3;d[j*4+1]=e[1][j]<<3;d[j*4+2]=e[2][j]<<3;d[j*4+3]=15360}const t=new T.DataTexture(d,w,h,T.RGBAFormat,T.HalfFloatType);t.wrapS=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;this.tief[k]=t;const f=tex2(i,{aniso:4});f.wrapT=T.ClampToEdgeWrapping;this.fein[k]=f}))}
 setze(name,o={}){const z={...ZEITEN[name],...o};this.zeit=name;this.z=z;const k=z.h,inf=Object.entries(this.info).find(([n])=>n.startsWith(k))[1];U.uHimmelT.value=this.tief[k];const n_=this.uni;n_.uFein.value=n_.uFeinB.value=this.fein[k];n_.uTA.value=n_.uTB.value=this.tief[k];n_.uGrau.value.w=0;
  const az=z.az*Math.PI/180,el=z.hoehe*Math.PI/180;U.uSonne.value.set(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el)).normalize();const d=U.uSonne.value;let a=Math.atan2(-d.x,-d.z)/(2*Math.PI)+.5;U.uDreh.value=a-inf.sonneU;
  n_.uA.value.set(U.uDreh.value,z.hell,1,0);n_.uB.value.set(0,0,1,0);U.uHell.value=z.hell;U.uSonneF.value.setRGB(...z.son);inf.sh.forEach((v,i)=>U.uSH.value[i].fromArray(v));const hs=inf.mittel;const s=Math.max(d.y,0);U.uBoden.value.setRGB(...[0,1,2].map(i=>[.17,.145,.09][i]*(1+(z.schnee||0)*3.4)*(hs[i]*Math.PI*z.hell+z.son[i]*s*.55)));
  U.uNebel.value.set(...z.nebel);U.uNebelF.value.setRGB(...z.nf);U.uWolken.value=z.wolken;U.uSchnee.value=z.schnee||0;U.uNass.value=z.nass||0;this.uni.uNacht.value=z.nacht||0;this.uni.uSchein.value=z.schein??1;this.wind=z.wind;U.uWind.value.z=z.wind;
  Object.assign(this.K.look,{belicht:1,warm:[1,1,1],saett:1.08,kontrast:1.06,min:.1,max:4,anpass:.75,farbt:[1,1,1]},z.look);this.K.mStr.uniforms.dicht.value=z.strahl;this.K.fernNeu=true;this.K.lumNeu=true}
}
