// Was im Regenwald steht (V22): Riesenbaeume mit Brettwurzeln, Wuergefeigen, Palmen, Baumfarne, Bambus, Lianen, grosse Blattpflanzen, gestuerzte Riesen und Seerosen.
// Aufbau wie wuestenland.js: Masse und Fernbilder gibt es sofort, Koerper und Bilder erst, wenn man sich naehert. Den Boden tauscht wuestenland.js, sein Aussehen steht in waldboden.js.
// Die acht Baumarten haben die Nummern 8 bis 15 in den Baumlisten der Welt; fern zeichnet sie derselbe Schattierer wie alle Baeume, mit eigenen Blaettern (v22/werk/waldfern.py).
import {PF,PFAD} from './graspfad.js';import {T,U,Q,hole,entpacke,bild,tex2,leereReihe,material,lagenTausch,lagenMip,gemeinsam,VIERK,streifen,belege} from './kern.js';import {plan} from './nachschub.js';import {hz,rau} from './land.js';import {felsfrei} from './plaetze.js';import {REGENWALD} from './regenwald.js';
const KA=256,A='assets/wald/',DINGE=17,LADEN=1300,sm=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)},kl=(x,a,b)=>x<a?a:x>b?b:x,hyp=Math.hypot;
export const ART0=8;const RIESE=8,KUPPEL=9,MITTE=10,FEIGE=11,PALME=12,FARN=13,UNTER=14,BAMBUS=15;
// Halbmesser des Stamms bei Groesse 1, daran stoesst man sich
const RAD=[1.05,.70,.30,.95,.19,.20,.12,.95];
// Ton je Baum: blaugruen bis gelbgruen, selten ein Baum mit rotem Austrieb. Ohne Jahreszeit, hier ist immer Sommer
const TONR=`vec3 tonR(vec3 c,float r,float h){float l=dot(c,vec3(.3,.6,.1)),q=fract(r*7.31),q2=fract(r*3.17);/* die Blattbilder sind halb so hell wie die der alten Baeume; der Bambus ist es nicht */float he=mix(1.95,.92,smoothstep(.040,.095,l));c*=he;l*=he;c*=mix(vec3(.80,.95,1.04),vec3(1.24,1.10,.70),q);c=mix(c,l*vec3(1.85,1.02,.46),smoothstep(.93,.99,q2)*.55*h);c=mix(c,c*vec3(1.18,1.14,.86),h*.45);return c*(.82+.42*r);}`;
// Glanz der nassen, ledrigen Blaetter: der Himmel spiegelt sich flach darin
// Unter dem Dach spiegelt sich statt des Himmels das Laub darueber: nur wo Sonne hinkommt, ist der Blick nach oben frei. durch: Licht, das von der anderen Seite durchs Blatt faellt
const GLANZ=`vec3 glanz(vec3 n,vec3 v,float ao,float sh){if(dot(n,v)<0.)n=-n;vec3 r=reflect(-v,n);float f=.028+.26*pow(1.-sat(dot(n,v)),5.);return himmelTief(vec3(r.x,abs(r.y),r.z),4.)*f*ao*mix(.14,.60,sh)*smoothstep(-.3,.5,r.y);}
vec3 durch(vec3 c,vec3 n,float ao){return c/PI*umgebung(-n)*ao*vec3(.62,.74,.30);}`;
const fHolz=(b)=>`precision highp sampler2DArray;varying vec3 vP,vN;varying vec2 vU;varying float vAO,vL,vR;${b.FADE}${b.FD}uniform sampler2DArray tDF,tDN;uniform float uL,uH;
void main(){float br_=1.-smoothstep(0.,7.,vL),st_=uL<1.5?step(vF.z,1.3+4.2*br_*br_):1.-smoothstep(.5,1.2,vF.z);if(uPass<.5&&(weg(vF.x)||vorAugen(vP,st_)))discard;if(uPass>.5){gl_FragColor=vec4(1.);return;}
 vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.),V=normalize(cameraPosition-vP);float D=distance(vP,cameraPosition),h=vP.y-vF.y;vec4 z=texture(uRausch,vec2(vP.x+vP.z*.7,vP.y*.8)*.35),z2=texture(uRausch,vec2(vP.x-vP.z,vP.y)*1.9);
 vec4 a=texture(tDF,vec3(vU,uL));vec3 m=texture(tDN,vec3(vU,uL)).rgb;if(uL<1.5&&D<20.){a=mix(a,texture(tDF,vec3(vU*.61+vec2(.37,.41),uL)),smoothstep(.40,.60,z.b)*.8);}vec3 c=a.rgb;float ro=m.b,rinde=step(uL,1.5);
 // Flechten: helle Flecken auf glatter Rinde
 c=mix(c,vec3(.30,.31,.26)*(.7+.6*z2.b),rinde*smoothstep(.60,.70,z.g*.6+z2.r*.4)*.45);
 vec3 nn=stoerNormal(n,vP,vU,nrm(m.rg)*vec3(1.2,1.2,1.));
 // Moos: unten dicht, auf den Brettwurzeln und Aesten obenauf, auf der Wetterseite hoeher hinauf
 float mo=smoothstep(.46,.74,z.r*.50+z2.g*.32+.34*smoothstep(7.,.2,h)+.30*max(n.y,0.)+.12*dot(n.xz,vec2(-.6,.8))-.14*a.a)*(uL>11.5&&uL<12.5?.15:uL>14.5?.55:1.);
 if(mo>.01){vec4 g=texture(tDF,vec3(vU*.7,2.));c=mix(c,g.rgb*mix(vec3(.9,1.05,.8),vec3(1.25,1.2,.8),z2.b),mo*.9);ro=mix(ro,.95,mo);nn=normalize(mix(nn,n,mo*.4));}
 float fu=smoothstep(.22,-.04,h+(z2.r-.5)*.2);c=mix(c,vec3(.040,.024,.011)*(.6+.9*z2.b),fu*.8);c*=mix(1.,.72,uNass*.8);ro=mix(ro,ro*.55,uNass*.7*(1.-mo));
 if(vF.w>.05)c=mix(c,vec3(.020,.018,.017)*(.5+1.2*z2.b),smoothstep(.05,.5,vF.w)*smoothstep(9.,2.,h)*.95);
 float sh=schatten(vP,n),ao=vAO*mix(.46,1.,smoothstep(1.,max(6.,uH*.72),vL))*mix(1.,.55+.55*a.a,.5);gl_FragColor=vec4(nebel(beleuchte(c,ro,vec3(.028),nn,V,vP,ao,sh),vP),1.);}`;
const fLaub=(b)=>`precision highp sampler2DArray;varying vec3 vP,vN;varying vec2 vU;varying float vAO,vL,vR;${b.FADE}${b.FD}uniform sampler2DArray tDF,tDN;uniform float uL,uH;${b.LAUB}${TONR}${GLANZ}
void main(){if(uPass<.5&&(weg(vF.x)||vorAugen(vP,0.)))discard;vec4 a=texture(tDF,vec3(vU,uL));float al=a.a;vec2 dx=dFdx(vU*1024.),dy=dFdy(vU*1024.);float lod=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));al*=1.+max(0.,lod-.9)*.16;if(uPass>.5){if(al<.40)discard;gl_FragColor=vec4(1.);return;}
 float A=sat((al-.42)/max(fwidth(al),.08)+.5);if(A<.04)discard;vec3 m=texture(tDN,vec3(vU,uL)).rgb,n=normalize(vN),V=normalize(cameraPosition-vP);vec3 q=nrm(m.rg);n=stoerNormal(n,vP,vU,normalize(vec3(q.xy*.8,q.z)));
 vec3 c=tonR(a.rgb,vR,smoothstep(.55,1.,vL/uH));if(vF.w>.05){float g=fract(vR*37.+vL*.23);if(uPass<.5&&fract(floor(vP.x*7.)*.37+floor(vP.y*7.)*.61+floor(vP.z*7.)*.83)<vF.w*.62)discard;c=mix(c,vec3(.030,.020,.013)*(.5+g),smoothstep(.05,.5,vF.w)*.93);}
 float ao=vAO*mix(.62,1.,smoothstep(1.5,max(6.,uH*.6),vL)),sh=schatten(vP,vec3(0.));gl_FragColor=vec4(nebel(laubLicht(c,n,V,vP,ao,sh)+durch(c,n,ao)+glanz(n,V,ao,sh),vP),A);}`;
// ---------- Pflanzen am Boden ----------
const vPfl=`${PFAD}attribute vec3 iX;attribute vec4 pos4,nor4;uniform vec4 uDrueck[8],uFrei[3];varying vec3 vP,vN;varying vec2 vU;varying vec4 vX;void main(){vec4 w=instanceMatrix*vec4(position.xyz,1.);vec3 o=instanceMatrix[3].xyz;
#ifdef NAH
 w.xyz=mix(o,w.xyz,smoothstep(.22,.70,distance(o+vec3(0.,clamp(cameraPosition.y-o.y,0.,.8),0.),cameraPosition)));for(int i=0;i<2;i++)if(length(o.xz-uFrei[i].xy)<uFrei[i].z){gl_Position=vec4(0.,0.,-9.,1.);return;}
#endif
 vN=normalize(mat3(instanceMatrix)*normal.xyz);float f=pos4.w;vec3 p=wind(w.xyz,f*f*.11*length(instanceMatrix[1].xyz),iX.y*6.28);p.y+=blaetter(p)*.012*f;{vec2 pf=pfad(o.xz)*sqrt(f);p.xz+=pf*.30;p.y-=length(pf)*.20;}
 for(int i=0;i<8;i++){vec2 d=p.xz-uDrueck[i].xz;float l=length(d);if(l<uDrueck[i].w&&abs(p.y-uDrueck[i].y)<2.5){float k=(1.-l/uDrueck[i].w)*sqrt(f);p.xz+=d/(l+.01)*k*.40;p.y-=k*.22;}}
 vP=p;vU=uv;vX=vec4(iX,nor4.w);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
// 5 Palmwedel, 11 Banane, 14 Farn: mit Luft. 6 Pachira (ab u 4 ihre Rinde, Bild 7), 8 Calathea, 9 Anthurie, 16 Seerose: dichte Koerper. 2 Moos, 10 Wurzeln
const fPfl=laub=>`precision highp sampler2DArray;varying vec3 vP,vN;varying vec2 vU;varying vec4 vX;uniform sampler2DArray tDF,tDN;${laub}${GLANZ}
void main(){float s=floor(vX.x+.5),D=distance(vP,uKam);if(s==6.&&vU.x>3.5)s=7.;vec4 a=texture(tDF,vec3(vU,s));bool luft=s==5.||s==11.||s==14.;float al=luft?a.a*(1.+smoothstep(12.,60.,D)*.5):1.;if(uPass>.5){if(al<.40)discard;gl_FragColor=vec4(1.);return;}
 float Af=luft?sat((al-.42)/max(fwidth(al),.1)+.5):1.;
#ifdef NAH
 if(D>${(Q.busch-6).toFixed(1)}&&(D-${(Q.busch-6).toFixed(1)})/6.>ign(gl_FragCoord.xy))discard;
#endif
 if(Af<.04)discard;vec3 m=texture(tDN,vec3(vU,s)).rgb,n=normalize(vN)*(gl_FrontFacing?1.:-1.);bool blatt=s!=7.&&s!=2.&&s!=10.;n=stoerNormal(n,vP,vU,nrm(m.rg));vec3 c=a.rgb;float h=vX.y,l=dot(c,vec3(.3,.6,.1)),ro=max(.35,m.b),wa=sat(vX.z);vec3 V=normalize(cameraPosition-vP);
 if(s==16.&&vU.x<.5)c=mix(c,l*vec3(1.35,1.05,.45),h*.35);else if(blatt&&s!=16.){c*=mix(vec3(.84,.96,1.02),vec3(1.18,1.08,.74),h)*(.86+.3*fract(h*7.3));/* hier und da ein welkes Blatt */if(luft)c=mix(c,l*vec3(2.3,1.45,.55),smoothstep(.90,.97,fract(h*3.7+floor(vU.y)*.1))*.5);}
 else if(s==10.)c*=vec3(.85,.80,.74);
 c*=mix(1.,.86,uNass);float ao=vX.w*mix(1.,.58,wa),sh=schatten(vP,blatt?vec3(0.):n);
 vec3 k=blatt?laubLicht(c,normalize(n+vec3(0.,.3,0.)),V,vP,ao,sh)+durch(c,n,ao)+glanz(n,V,ao,sh)*(s==14.?.5:1.2):beleuchte(c,mix(ro,ro*.6,uNass),vec3(.03),n,V,vP,ao,sh);gl_FragColor=vec4(nebel(k,vP),Af);}`;
const BAUM=/^r(banane|pach3|palm2|rose)/,KRAUT=/^r(palm[01]|farn|pach[0-2]|cala|anth)/;
export const WAECHST=/^r(palm|farn|pach|cala|anth)/;
export class Regenland{
 constructor(W){this.W=W;this.da=0;/* 0 nichts, 1 laedt, 2 steht */this.Z=[];this.d=-9999;this.uNah={value:0}}
 async vor(){const gr=Q.name==='niedrig'?1024:0;const[k,...b]=await Promise.all([hole(A+'wald.json','json'),hole(A+'fern.json','json'),...[0,1].flatMap(i=>[bild(A+`fern${i}_f.webp`,gr),bild(A+`fern${i}_n.jpg`,gr)])]);this.kopf=k;this.fern=b}
 // Masse gibt es sofort, die Kacheln rechnen damit; dazu der Schattierer der Fernansichten
 einrichten(){const W=this.W,[mass,f0,n0,f1,n1]=this.fern,bb=W.bauteile;for(const k in this.kopf.m){const{s,schicht,h,bretter}=this.kopf.m[k];W.G[k]={s,schicht,h,bretter,lod:[]}}
  const ers=(s,a,b)=>{if(!s.includes(a))throw new Error('Regenwald: Stelle fehlt im Schattierer: '+a.slice(0,50));return s.replace(a,b)};let f=bb.fI;f=ers(f,'void main(){',TONR+'\nvoid main(){');f=ers(f,'vec3 c=ton(a.rgb,wl,vR);if(wl<1.5)c*=mix(1.,.45,smoothstep(1.02,1.25,a.r/max(a.g,.004)));','vec3 c=tonR(a.rgb,vR,smoothstep(.55,1.,vU.y));');f=ers(f,'vec2 sz=vec2(2048.,2048.)','vec2 sz=vec2(4096.,2048.)');f=ers(f,'schneeLast(c,normalize(n+vec3(0.,.25,0.)),vP,q.b);','');
  const u={...W.uTR,tF:{value:tex2(f0,{srgb:1,rep:0})},tN:{value:tex2(n0,{rep:0})},tF2:{value:tex2(f1,{srgb:1,rep:0})},tN2:{value:tex2(n1,{rep:0})},uNah:this.uNah,uM:{value:mass.map(a=>new T.Vector2(...a))}},mat=uTR=>material({name:'fernbaum',side:T.DoubleSide,a2c:true,uniforms:{...u,uTR},v:bb.vI,f});
  this.fernMat={nah:mat({value:new T.Vector4(0,0,0,0)}),weit:mat(W.uTR.uTR)};this.fern=null}
 abstand(p){return p.x>REGENWALD.ab-400?this.W.land.re.abstand(p.x,p.z):-9999}
 bildlich(f){return new Promise((ja,nein)=>this.Z.push(()=>{try{f();ja()}catch(e){nein(e)}}))}
 pause(){return new Promise(r=>setTimeout(r,0))}
 async laden(){if(this.da)return;this.da=1;const W=this.W,K=W.K,bb=W.bauteile,gr=Q.name==='niedrig'?512:0;try{
   const P=plan(W.Ns?.gb||8),b=await entpacke(A+'wald.bin');
   const nach=async(f,s)=>{const L=await Promise.all(Array.from({length:DINGE},(_,i)=>bild(A+'ding'+i+f,gr))),t=leereReihe(K,L[0].width,L[0].height,L.length,s,P.pack>1);if(t.pk)belege(K,t);for(let i=0;i<L.length;i++)await this.bildlich(()=>lagenTausch(K,t,i,L[i]));await this.bildlich(()=>lagenMip(K,t));return t};
   // aus dem 4K-Paket: 2048 statt 1024, in Streifen ueber viele Bilder verteilt (nachschub.js). Reicht der Speicher nicht, kommen die kleinen
   const gross=async(f,s)=>{const w=P.voll.ding;if(!VIERK.an||w<2048||!VIERK.paket?.da.includes('wald/ding0'))return nach(f,s);const t=leereReihe(K,w,w,DINGE,s,P.pack>0);try{if(t.eng||!belege(K,t))throw Error('Grafikspeicher');for(let i=0;i<DINGE;i++)await W.Ns.lage(t,i,await streifen('assets/4k/wald/ding'+i+f,w,64));await this.bildlich(()=>lagenMip(K,t));await W.Ns.leere();return t}catch(e){console.warn('Regenwald 4K:',e.message);t.dispose();return nach(f,s)}};
   await this.pause();const d={tDF:{value:await gross('_f.webp',true)}};d.tDN={value:await gross('_n.jpg',false)};await this.pause();this.bilder=d;
   const G=W.entpackeModelle(this.kopf,b);for(const k in G){G[k].bretter=this.kopf.m[k].bretter;W.G[k]=G[k]}
   // Baeume: die Koerper in die Nahlisten der Welt
   const v=nd=>bb.kopfV+bb.vNah(nd).replaceAll('position.y*uS*.012','position.y*uS*.0072'),mats={};
   for(let t=ART0;t<ART0+8;t++){mats[t]=(nd,uB)=>{const e=W.G['baum'+t+(nd?'n':'')];return material({name:'baum',side:T.DoubleSide,a2c:nd,uniforms:{...d,uL:{value:e.schicht},uH:{value:e.h},uS:{value:e.s},uB},v:v(nd),f:nd?fLaub(bb):fHolz(bb)})}}
   const pfl=nah=>material({name:nah?'kraut':'baum',side:T.DoubleSide,a2c:true,uniforms:{...d,...W.drueck,...PF},defines:nah?{NAH:1}:{},v:vPfl,f:fPfl(W.LAUB)}),mB=pfl(0),mK=pfl(1),lod=k=>W.G[k].lod.map(g0=>{const g=g0.clone();g.setAttribute('pos4',g0.attributes.position);g.setAttribute('nor4',g0.attributes.normal);return g});
   await this.pause();{const g=new T.Group,R=K.R,alt=R.getRenderTarget();if(!K.Mu)for(const m of[mB,mK])g.add(new T.InstancedMesh(lod('rfarn0')[0],m,1));for(const nd of[0,1])g.add(new T.Mesh(lod('baum8'+(nd?'n':''))[1],mats[8](nd,{value:new T.Vector2(0,1)})));R.setRenderTarget(K.rt);const p=R.compileAsync(g,K.C,K.S);R.setRenderTarget(alt);await Promise.race([p.catch(()=>0),new Promise(r=>setTimeout(r,15e3))])}
   for(let t=ART0;t<ART0+8;t++){W.baumDazu(t,mats[t]);await this.pause()}
   const viel=Math.max(1,(Q.busch/64)**2*.8);
   for(const k in G){if(/^baum/.test(k))continue;const o={bild:[0],sonne:l=>Math.max(1,l),lagen:l=>l===2?[1,2,3]:[1,3],reicht:r=>r*6};
    if(KRAUT.test(k))W.kM[k]=W.satz(lod(k),l=>Math.ceil((/farn/.test(k)?520:/cala|anth/.test(k)?300:200)*(l?viel:.6)),mK,{bild:[0],sonne:l=>l,lagen:()=>[1],reicht:r=>r*6});
    else W.fM[k]=W.satz(lod(k),/log/.test(k)?90:/wurz/.test(k)?160:/rose/.test(k)?220:360,mB,o);
    await this.pause()}
   if(K.Mu){K.Mu.fertig();await K.Mu.wartet}this.da=2;W.neu=true;W.kC?.clear()}catch(e){console.warn('Regenwald:',e.message);this.da=0;this.sperre=performance.now()+2e4}}
 schritt(dt,c){this.Z.shift()?.();const W=this.W,innen=W.K.innen,d=this.d=innen?-9999:this.abstand(c);
  /* tropisch: wie sehr hier das Wetter des Regenwalds gilt (tag.js) */W.tropisch=innen?0:sm(-220,120,d);
  // solange die Koerper fehlen, stehen auch nah die Fernbilder
  this.uNah.value=this.da===2?W.uNah.value:0;
  if(d>-LADEN&&!this.da&&performance.now()>(this.sperre||0))this.laden()}
 // ---------- Baeume ----------
 // Welcher Baum steht im Feld i,j (5,6 m)? [Art, Groesse] oder null. Riesen auf einem groben Raster, damit sie Platz haben; darunter drei Stockwerke
 wahl(i,j,x,z,o){const s=this.W.land.s,E=this.W.land.re.E,wa=o.wald,h=o.h,na=E.nass,H=(n)=>hz(i,j,s+900+n);if(h<-.62||E.sand>.4||wa<.06)return null;const nass=h<.25;
  const a=i>>2,b=j>>2,gi=(a<<2)+1+(hz(a,b,s+891)*2|0),gj=(b<<2)+1+(hz(a,b,s+892)*2|0),gr=.82+.34*H(1);
  if(i===gi&&j===gj&&wa>.55&&H(2)<.94){const w=H(3);return nass?w<.45?[FEIGE,gr]:w<.75?[KUPPEL,gr*.88]:null:na>.4?w<.34?[FEIGE,gr*1.05]:[KUPPEL,gr*.95]:w<.36?[RIESE,gr]:w<.86?[KUPPEL,gr*1.04]:[FEIGE,gr*1.08]}
  if(Math.abs(i-gi)+Math.abs(j-gj)<=1&&H(4)<.8)return null;
  const m=(i&1)===((hz(i>>1,j>>1,s+893)*2)|0)&&(j&1)===((hz(i>>1,j>>1,s+894)*2)|0),q=H(5),ba=rau(x/95,z/95,s+895),fa=rau(x/60,z/60,s+896);
  if(m&&wa>.35&&q<.78&&!(nass&&h<-.3))return[MITTE,.70+.48*H(6)];
  if(ba>.38&&!nass&&q<.42)return[BAMBUS,.72+.42*H(7)];
  if(q>.80)return null;const w=H(8);
  if(wa<.5)return w<.34?[PALME,.55+.6*H(9)]:w<.62?[UNTER,.75+.55*H(9)]:w<.80&&!nass?[FARN,.8+.6*H(9)]:null;
  if(nass||na>.5)return w<.62?[PALME,.55+.55*H(9)]:w<.80?[UNTER,.7+.5*H(9)]:null;
  return w<.20+.12*fa?[PALME,.50+.55*H(9)]:w<.46+.3*fa?[FARN,.75+.75*H(9)]:[UNTER,.70+.62*H(9)]}
 // der sehr ferne Wald: nur Kronen, die oben hinausragen
 wahlFern(i,j,x,z,o){const s=this.W.land.s,E=this.W.land.re.E;if(o.h<-.5||E.sand>.4||hz(i,j,s+83)>o.wald*1.05)return null;const w=hz(i,j,s+84),g=.96+.34*hz(i,j,s+86);return E.nass>.4?w<.4?[FEIGE,g*1.2]:[KUPPEL,g]:w<.38?[RIESE,g]:w<.86?[KUPPEL,g*1.08]:[FEIGE,g*1.25]}
 // Hindernisse eines Baums: der Stamm, beim Riesen dazu seine Brettwurzeln
 nah(x,z,R,f){if(x+R<REGENWALD.ab)return;const a=this.W.bI.a,g=(X,Z,r,k)=>{if(hyp(X-x,Z-z)<R+r*.5)f(X,Z,r,k)};/* Brettwurzeln reichen weit */this.W.baumNah(x,z,R+6.5,k=>{if(a[k]>7)this.stamm(k,g)})}
 stamm(k,f){const b=this.W.bI,t=b.a[k],m=b.m[k],x=b.x[k],z=b.z[k];f(x,z,RAD[t-ART0]*m,k);const B=this.W.G['baum'+t]?.bretter;if(B){const c=Math.cos(b.r[k]),s=Math.sin(b.r[k]);for(const[a,l]of B){const u=Math.cos(a),v=Math.sin(a);for(let q=1.5;q<l;q+=.75){const X=u*q*m,Z=v*q*m;f(x+c*X+s*Z,z-s*X+c*Z,.30*m,k)}}}}
 // ---------- Kacheln ----------
 *kachel(I,J,e,F){const W=this.W,L=W.land,s=L.s,x0=I*KA,z0=J*KA,x1=x0+KA,z1=z0+KA;if(x1<REGENWALD.ab)return;const dm=L.re.abstand(x0+KA/2,z0+KA/2);if(dm<-420)return;
  const E=L.re.E,b=W.bI,w=(q,r)=>hz(I*6151+q,J*9377-q*3+r*101,s+931+r);
  const setz=(k,x,z,sc,r,ein,neig,weit,bild=1)=>{W.fHin=F;W.felsNeu(k,x,z,sc,r,ein,neig,hz(Math.round(x*7),Math.round(z*7),s+939));W.fHin=null;const f=F.at(-1);if(bild)f.bild=1;if(weit)f.R=weit;return f};
  const ort=(q,r)=>{const x=x0+w(q*5,r)*KA,z=z0+w(q*5+1,r)*KA;if(L.ka?.innen(x,z,8))return null;const o=L.rechne(x,z);if(o.re<.35||o.spur<2.4)return null;return{x,z,h:o.h,wald:o.wald,re:o.re,nass:E.nass,sand:E.sand,licht:E.licht,fall:E.fall,a:w(q*5+2,r),b:w(q*5+3,r),c:w(q*5+4,r)}};
  const steil=(x,z,g)=>hyp(L.hoeheR(x+g,z)-L.hoeheR(x-g,z),L.hoeheR(x,z+g)-L.hoeheR(x,z-g))/(2*g),frei=(x,z)=>!felsfrei(x,z);
  // gestuerzte Riesen: man muss um sie herum oder darunter durch
  for(let q=0;q<5;q++){const p=ort(q,1);if(!p||p.a>.62||p.h<.5||p.wald<.5||!frei(p.x,p.z)||steil(p.x,p.z,6)>.30||p.fall<60)continue;const t=p.b<.6?0:1,sc=.85+.4*p.c,r=w(q,2)*6.283,co=Math.cos(r),si=Math.sin(r),l=[8.2,5.2][t]*sc,ra=[.74,.50][t]*sc;let ok=1;for(const u of[-l,l]){const y=L.rechne(p.x+u*co,p.z-u*si);if(y.h<.3||Math.abs(y.h-p.h)>1.3||y.spur<3)ok=0}if(!ok)continue;setz('rlog'+t,p.x,p.z,sc,r,.16*sc,.9,420);for(let u=-l+.4;u<=l;u+=ra*1.5){const x=p.x+u*co,z=p.z-u*si;F.push({k:'rlog0',x,z,y:L.hoeheR(x,z),r:ra*1.05,sch:2,z0:.5,stumm:1})}yield}
  // Wurzeln laufen von den grossen Baeumen weg ueber den Boden
  let nW=0;for(let k=e.von;k<e.von+e.n;k++){const t=b.a[k];if(t!==RIESE&&t!==KUPPEL&&t!==FEIGE||b.y[k]<.5)continue;const id=b.id[k],m=b.m[k];for(let q=t===RIESE?-1:t===FEIGE?1:0;q<2;q++){const a=hz(id,q,s+941)*6.283,d=(t===RIESE?3.2:1.6)*m+hz(id,q,s+942)*1.6,x=b.x[k]+Math.cos(a)*d,z=b.z[k]+Math.sin(a)*d;if(x<x0||x>=x1||z<z0||z>=z1||L.hoeheR(x,z)<.3||steil(x,z,1)>.6)continue;setz('rwurz'+(hz(id,q,s+943)*7|0),x,z,.9+.9*hz(id,q,s+944),Math.PI/2-a,.02,1,55);if((++nW&7)===7)yield}if((k&127)===127)yield}
  yield;
  // Bananen und grosse Stauden in Luecken, am Ufer und an Lichtungen
  for(let q=0;q<46;q++){const p=ort(q,3);if(!p||p.h<.22||p.sand>.3||p.licht>.8||p.fall<14)continue;const g=rau(p.x/42,p.z/42,s+945),rand=p.wald<.75?.85:p.h<1.6?.6:.16+.5*sm(.1,.5,g);if(p.a>rand||!frei(p.x,p.z)||steil(p.x,p.z,1.5)>.8)continue;const n=1+p.b*2.6|0;for(let i=0;i<n;i++){const a=p.c*6.283+i*2.3,d=i?1.3+w(q*3+i,4):0,x=p.x+Math.cos(a)*d,z=p.z+Math.sin(a)*d;if(L.hoeheR(x,z)>.2)setz('rbanane'+(w(q*3+i,5)*3|0),x,z,.85+.7*w(q*3+i,6),w(q*3+i,7)*6.283,.05,.3,190)}if((q&3)===3)yield}
  for(let q=0;q<64;q++){const p=ort(q,8);if(!p||p.h<.22||p.wald<.3||p.a>.72||p.fall<16||!frei(p.x,p.z)||steil(p.x,p.z,1.5)>.85)continue;setz(p.b<.5?'rpalm2':'rpach3',p.x,p.z,p.b<.5?.7+.75*p.c:.6+.8*p.c,p.b*41,.04,.35,150);if((q&3)===3)yield}
  // Seerosen auf stillem Wasser; im Fluss halten sie sich nicht
  for(let q=0;q<70;q++){const p=ort(q,9);if(!p||p.h>-.18||p.h<-2.2||p.a>(p.licht>.3||p.fall<240?.75:.42)||L.re.fluss(p.x,p.z)<.030||p.fall<24)continue;/* ringsum Wasser, damit kein Blatt auf dem Ufer liegt */const g=.9*(.75+.6*p.c);if(Math.max(L.hoeheR(p.x+g,p.z),L.hoeheR(p.x-g,p.z),L.hoeheR(p.x,p.z+g),L.hoeheR(p.x,p.z-g))>-.09)continue;const f=setz('rrose'+(p.b*3|0),p.x,p.z,.75+.6*p.c,p.b*37,0,0,230);f.m.elements[13]=f.y=.015;if((q&3)===3)yield}}
 // ---------- Bodenbewuchs je 6-m-Zelle (welt.js krautZelle); true: hier waechst nichts anderes mehr ----------
 kraut(i,j,S,R,put){const x=(i+.5)*S,z=(j+.5)*S;if(x<REGENWALD.ab)return false;const L=this.W.land,o=L.rechne(x,z),E=L.re.E,re=o.re;if(re<=.04||R(80,1)>re*1.3)return false;const wa=this.dicht=o.wald,na=E.nass,fl=rau(x/23,z/23,L.s+951),f2=rau(x/31+7,z/31,L.s+952),FA=['rfarn0','rfarn1','rfarn3','rfarn2'],CA=['rcala0','rcala1','rcala2','rcala3','rcala4'],AN=['ranth0','ranth1','ranth2','ranth3'],H=['halm0','halm1','halm2','halm3','halm4'];
  if(E.sand>.5){if(R(81,1)<.3)put(H,1+R(81,2)*3|0,1,2);return true}
  if(E.licht>.35||wa<.22){put(['gras0','gras1','gras2','gras5','gras6'],3,1,1.8);put(H,2+R(82,1)*3|0,1.3,2.6);if(R(82,2)<.20)put(['rpalm0','rpalm1'],1,.7,1.2);if(R(82,3)<.25)put(FA,2,.7,1.2);if(na>.2&&R(82,4)<.5)put(['halm3','halm4'],4,2,3.4);return true}
  if(wa<.55){put(['gras0','gras1','gras2','gras5','gras6'],2,.8,1.5);if(R(83,3)<.6)put(H,1+R(83,4)*2|0,1,2)}put(FA,(fl>-.1?3:1)+R(83,1)*3|0,.65,1.45);if(f2>.02)put(CA,2+R(84,1)*3.4|0,.8,1.5);else if(f2<-.12)put(AN,1+R(85,1)*2.6|0,.8,1.5);
  if(R(86,1)<.34)put(['rpalm0','rpalm1'],1,.7,1.35);if(R(87,1)<.24)put(['rpach0','rpach1','rpach2'],1+R(87,2)*2|0,.55,1.05);if(wa<.75||fl>.35)put(FA,2,1,1.9);
  put(['ast0','ast1','ast2'],R(88,1)<.6?1+R(88,2)*3|0:0,.6,2.0,1);put(['polster0','polster1','polster2'],R(89,1)<.4?2+R(89,2)*3|0:0,.14,.44,.9);return true}
}
