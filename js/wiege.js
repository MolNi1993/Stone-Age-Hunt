// Saeugling im Tragekorb oder im Fellbuendel: nur das ruhige, schlafende Gesicht ist zu sehen.
// Lage: Buendel liegt laengs auf z (Scheitel bei -z, Fuesse bei +z), Gesicht nach oben, Ursprung unter der Mitte.
import {T,hole,bild,material,schaerf} from './kern.js';
import {Form,v3,zufall,teil,C} from './form.js';
const V=T.Vector3,PI=Math.PI;
let gesicht,mHaut,mFell,formen;
export async function ladeWiege(){
 if(gesicht)return;
 const[d,b]=await Promise.all([hole('assets/kindlein.json','json'),bild('assets/kindlein.webp')]);
 const g=new T.BufferGeometry;
 g.setAttribute('position',new T.Float32BufferAttribute(d.p.map(x=>x/20000),3));
 g.setAttribute('uv',new T.Float32BufferAttribute(d.u.map(x=>x/4095),2));
 g.setAttribute('farbe',new T.Float32BufferAttribute(d.f.map(x=>x/255),3));
 g.setIndex(d.i);g.computeVertexNormals();g.computeBoundingSphere();
 const t=new T.Texture(b);t.flipY=false;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;schaerf(t);t.needsUpdate=true;
 mHaut=material({name:'kindlein',uniforms:{tH:{value:t},uTon:{value:new T.Color(1,1,1)}},
  v:`attribute vec3 farbe;varying vec3 vP,vN,vC;varying vec2 vU;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vC=farbe;vU=uv;gl_Position=projectionMatrix*viewMatrix*w;}`,
  f:`uniform sampler2D tH;uniform vec3 uTon;varying vec3 vP,vN,vC;varying vec2 vU;void main(){if(uPass>.5){gl_FragColor=vec4(1.);return;}
vec3 n=normalize(vN),V=normalize(cameraPosition-vP),c=pow(texture(tH,vU).rgb,vec3(2.2))*vC*vC*uTon;float sh=schatten(vP,n),nl=dot(n,uSonne);vec3 w=vec3(.34,.24,.18),d=clamp((nl+w)/(1.+w),0.,1.);
vec3 o=c/PI*(umgebung(n)+uSonneF*d*vec3(pow(sh,.84),pow(sh,.96),sh))+feuer(vP,n,c)*.8;float fr=pow(1.-sat(dot(n,V)),4.);o+=umgebung(reflect(-V,n))/PI*(.02+.10*fr);gl_FragColor=vec4(nebel(o,vP),1.);}`});
 // Kurzes, dichtes Fell aus Schalen: jede Zelle ist ein Haar, das nach aussen duenner wird
 mFell=material({name:'wiegenfell',side:T.DoubleSide,a2c:true,
  v:`attribute vec4 farbe;varying vec3 vP,vN,vR,vC;varying float vH;void main(){float h=float(gl_InstanceID)/11.,l=.016*farbe.a;vH=h;vR=position;vC=farbe.rgb;vec3 n=normalize(normal);vec3 p=position+n*l*h+vec3(0.,-.35,.25)*l*h*h;vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
  f:`varying vec3 vP,vN,vR,vC;varying float vH;float h1(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
void main(){vec3 q=vR*430.+(texture(uRausch,vR.xz*5.+vR.y*3.).rgb-.5)*2.2,i=floor(q),f=fract(q)-.5;float r=h1(i),d=length(f-(vec3(r,fract(r*7.),fract(r*13.))-.5)*.4);float str=texture(uRausch,vR.xz*vec2(9.,4.)+vR.y*6.).g;if(vH>.02&&(d>mix(.62,.16,vH)||vH>.35+.65*r*(.55+.8*str)))discard;
if(uPass>.5){gl_FragColor=vec4(1.);return;}vec3 n=normalize(vN),V=normalize(cameraPosition-vP),c=vC*mix(.40,1.15,vH)*(.72+.5*str)*(.85+.3*r);float sh=schatten(vP,n);float nl=sat(dot(n,uSonne)*.75+.25);
vec3 o=c/PI*(umgebung(n)*mix(.55,1.,vH)+uSonneF*nl*sh)+feuer(vP,n,c);o+=c*umgebung(n)*pow(1.-sat(dot(n,V)),3.)*.35;gl_FragColor=vec4(nebel(o,vP),1.);}`});
 formen=baueFormen();gesicht=g}
const LEDER=[.140,.112,.088],BRAUN=[.23,.155,.095],HELL=[.52,.43,.32],WEIDE=[.36,.25,.14],RUTE=[.27,.17,.09];
// Gesicht: Mitte und Neigung im Buendel
const GM=v3(0,.148,-.150),NEIG=-.92,GR=.80;
function baueFormen(){
 const leder=new Form,fell=new Form,korb=new Form,R=zufall(12),tonung=(c,a,b)=>{const k=a+b*R();return c.map(q=>q*k)};
 // Koerper: gewickeltes Lederbuendel, zu den Fuessen schmaler, mit weichen Falten
 const koerper=(a,z,d=0)=>{const t=(z+.10)/.40,oben=Math.max(0,Math.sin(a))*Math.max(0,(-.035-z)/.065),b=.098*Math.pow(Math.max(.02,1-Math.pow(Math.max(0,t-.55)/.52,2.4)),.5)*(1-.10*Math.max(0,.25-t)),h=b*.80;const f=1+.018*Math.sin(z*95+Math.cos(a)*2.4)*Math.max(0,Math.sin(a))+.012*Math.sin(a*5+z*30);return v3(Math.cos(a)*(b*f+d),.012+h+Math.sin(a)*(h*f+d)*(Math.sin(a)<0?.86:1)-.030*oben*oben,z+.034*oben)};
 leder.platte((u,v)=>koerper(-u*2*PI,-.10+v*.399),44,34,(u,v)=>LEDER.map(c=>c*(.86+.2*Math.sin(u*2*PI*2+v*9)*.5+.1)),1);
 // uebereinandergeschlagene Kante und zwei Baender
 const kante=[];for(let i=0;i<=14;i++){const t=i/14;kante.push(koerper(PI*(.70-.42*t),-.085+t*.33,.003))}
 leder.rohr(kante,.0036,LEDER.map(c=>c*.72),1,{seg:6,sub:2});
 for(const z of[.035,.135,.225]){const P=[];for(let i=0;i<=40;i++)P.push(koerper(i/40*2*PI,z+.010*Math.sin(i/40*2*PI),.0035));leder.rohr(P,.0055,C.ocker.map((c,k)=>c*[.8,1.05,1.1][k]),1,{seg:6,sub:1,flach:.45,deckel:0});const p=koerper(PI*.5,z+.010,.0055);leder.rohr([p.clone().add(v3(-.012,0,0)),p,p.clone().add(v3(.012,.001,0))],[.004,.0075,.004],C.ocker,1,{seg:8,sub:3})}
 // Haube hinter dem Kopf
 const kopf=(a,r,t)=>{const q=v3(Math.cos(a)*r*.86,Math.sin(a)*r,t);q.applyAxisAngle(v3(1,0,0),NEIG);return q.add(GM)};
 leder.platte((u,v)=>{const a=-u*2*PI,w=v*PI*.5;return kopf(a,.094*Math.cos(w)+.002,.012-.098*Math.sin(w))},36,12,(u,v)=>LEDER.map(c=>c*(.95-.1*v)),1);
 // Fellkranz um das Gesicht: oben dicker, unter dem Kinn schmaler
 fell.platte((u,v)=>{const a=u*2*PI,b=v*2*PI,o=Math.sin(a),r=.0215+.0055*o,R0=.0795+.004*o;return kopf(a,R0+Math.cos(b)*r,.018-.012*o*-1+Math.sin(b)*r)},56,16,(u,v)=>tonung(HELL,.75+.10*Math.sin(u*2*PI*3+v*5),.14),1);
 // Fellrand am Fussende und als Unterlage
 fell.platte((u,v)=>{const a=(u-.5)*2*PI,z=-.255+v*.60,b=.128*Math.pow(Math.max(.03,1-Math.pow(Math.abs(v-.47)/.53,3.2)),.5);return v3(Math.sin(a*.5)*b,.012+.052*Math.pow(Math.abs(Math.sin(a*.5)),3)-.010*Math.cos(v*9),z)},26,34,(u,v)=>tonung(BRAUN,.8,.4),1);
 fell.c.forEach((c,i)=>{if(i%4===3)fell.c[i]=1});
 // Tragekorb: ovales Flechtwerk, am Kopfende hoeher, Buegel aus Weide
 const RX=.158,RZ=.325,ZM=.035,S=30,hoch=a=>.150+.055*Math.pow(Math.max(0,-Math.sin(a)),2);
 const wand=(a,h)=>{const k=1+.16*h/.18;return v3(Math.cos(a)*RX*k,h,ZM+Math.sin(a)*RZ*(1+.07*h/.18))};
 for(let i=0;i<S;i++){const a=(i+.5)/S*2*PI;korb.rohr([wand(a,-.004),wand(a,hoch(a)*.5),wand(a,hoch(a)+.006)],[.0042,.0040,.0034],tonung(RUTE,.85,.3),0,{seg:6,sub:3})}
 for(let r=0;r<15;r++){const P=[],N=S*2;for(let i=0;i<=N;i++){const a=i/N*2*PI,p=wand(a,.006+(hoch(a)-.004)*(r+.5)/15),n=v3(Math.cos(a),0,Math.sin(a)*.6).normalize();p.addScaledVector(n,(i%2?0:(((i/2)+r)%2?1:-1))*.0046);P.push(p)}korb.rohr(P,.0047,tonung(WEIDE,.72,.42),0,{seg:6,sub:2,deckel:0})}
 for(const s of[0,PI]){const P=[];for(let i=0;i<=60;i++){const a=i/60*2*PI,p=wand(a,hoch(a)+.008),w=a*17+s;P.push(p.add(v3(Math.cos(a)*Math.cos(w)*.0045,Math.sin(w)*.0045,Math.sin(a)*Math.cos(w)*.0045)))}korb.rohr(P,.0052,WEIDE.map(c=>c*(.8+.1*s)),0,{seg:6,sub:1,deckel:0})}
 korb.platte((u,v)=>{const a=-u*2*PI;return wand(a,.002).multiply(v3(v,1,1)).setZ(ZM+(wand(a,.002).z-ZM)*v)},30,4,WEIDE.map(c=>c*.5),0);
 for(const s of[-1,1]){const P=[];for(let i=0;i<=8;i++){const t=i/8*PI;P.push(v3(s*(RX*1.17+.006*Math.sin(t)),.150+.075*Math.sin(t),ZM-.075+.15*i/8))}korb.rohr(P,.0062,RUTE,0,{seg:7,sub:3});for(const z of[-.075,.075])korb.wickel(v3(s*RX*1.17,.128,ZM+z),v3(s*RX*1.17,.165,ZM+z),.0085,6,.0016,C.sehne)}
 return{leder:leder.geo(),korb:korb.geo(),fell:fell.geo()}}
// Wiege bauen: o.korb (Vorgabe ja), o.ton Hautton. Zurueck: Gruppe mit schritt(dt) fuer den ruhigen Atem
export function wiege(S,{korb=1,ton=[1,1,1]}={}){
 const g=new T.Group,b=new T.Group;g.add(b);
 b.add(teil(formen.leder,S.mat));
 const f=new T.InstancedBufferGeometry;for(const k in formen.fell.attributes)f.setAttribute(k,formen.fell.attributes[k]);f.setIndex(formen.fell.index);f.instanceCount=12;f.boundingSphere=formen.fell.boundingSphere;
 b.add(teil(f,mFell));
 const mh=mHaut.clone();for(const k in mHaut.uniforms)mh.uniforms[k]=mHaut.uniforms[k];mh.uniforms.uTon={value:new T.Color(...ton)};
 const k=teil(gesicht,mh);k.scale.setScalar(GR);k.position.copy(GM);k.rotation.x=NEIG;b.add(k);
 if(korb){g.add(teil(formen.korb,S.mat));b.position.y=.016}
 let t=Math.random()*6;
 g.schritt=dt=>{t+=dt;const a=Math.sin(t*2.6)*.5+.5;b.scale.set(1+.006*a,1+.016*a,1)};
 return g}
