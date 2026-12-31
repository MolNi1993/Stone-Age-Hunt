// Hoehlenmalerei: 16 Motive aus einem Atlas (assets/malerei.webp, gebaut von bau/skripte/malerei5.py) und
// gespruehte oder gedrueckte Haende aus einer Saat. Alles wird als Pigment mit der Wand malgenommen:
// Licht, Schatten und Struktur kommen vom Fels, die Farbe bringt nur etwas Dicke mit.
import {T,material,klon,bild,tex2} from './kern.js';import {lagen} from './welt.js';
export const MOTIVE=['pferd','wisent','mammut','nashorn','loewe','hirsch','baer','wolf','jaeger','jagd','tanz','zeichen','haende1','haende2','haende3','steinbock'];
// zweiter Atlas 2x2 (assets/malerei2.webp, bau/v15/werk/malerei15.py): was hinter den Bergen liegt
const ZWEITE=['eis','kreis','sonne','boot'];
// uebliche Breite in Metern; die Handfelder sind damit lebensgross
export const MASS={haende1:.44,haende2:.64,haende3:.62,zeichen:1.1,jaeger:1.4,jagd:1.9,tanz:1.7,wolf:1.3,mammut:2.2,nashorn:1.9};
// Farben der Haende als Faktor auf den Fels (Weiss hellt auf)
// dunkler als am Tag: im roten Licht der Fackel hebt sich sonst weder Roetel noch Ocker vom Fels ab
export const PIGMENT={kohle:[.040,.032,.028],roetel:[.25,.026,.012],ocker:[.50,.15,.020],kalk:[2.6,2.5,2.3]};
export const STAMM_PIGMENT={clan:'ocker',raben:'kohle',baeren:'roetel',otter:'kalk',luchse:'ocker',fuechse:'roetel',adler:'kalk',kraniche:'kalk',biber:'ocker',wisente:'roetel',woelfe:'kohle',steinboecke:'kalk'};
const V=T.Vector3,Z=new V(0,0,1);
const v=/*glsl*/`varying vec2 q;varying vec3 vP,vN;void main(){q=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vec4 e=viewMatrix*w;/* auf dem Sehstrahl 3 cm vor den Fels, denn die Hoehle des Weiten Landes liegt so weit draussen, dass die Rechengenauigkeit nicht reicht und der Fels Loecher ins Bild frisst */e.xyz*=1.-.03/max(length(e.xyz),.3);gl_Position=projectionMatrix*e;}`;
// Dicke der Farbe: nur am Rand sichtbar, aus der Richtung des naechsten Feuers
const kopf=/*glsl*/`varying vec2 q;varying vec3 vP,vN;uniform float uKraft;
float relief(vec2 uv,vec2 dh){vec3 l=vec3(0.),n=normalize(vN);float g=0.;for(int i=0;i<2;i++){vec3 d=uFeuer[i].xyz-vP;float e=uFeuer[i].w/(1.+dot(d,d));l+=normalize(d+1e-4)*e;g+=e;}
 l=normalize(mix(vec3(uSonne),l/max(g,1e-4),step(.002,g)));vec3 m=stoerNormal(n,vP,uv,vec3(-dh,1.));return clamp((dot(m,l)+.55)/(dot(n,l)+.55),.72,1.35);}
float korn(vec2 p){vec4 a=texture(uRausch,p*1.9),b=texture(uRausch,p*7.3+.37);return (a.g-.5)*.9+(b.b-.5)*1.1;}
void aus(vec3 f,float a,float r){if(a<.012)discard;gl_FragColor=vec4(mix(vec3(1.),f,a)*mix(1.,r,min(1.,a*1.4)),1.);}
`;
// uGrund: heller Kalkgrund um das Motiv, wie ihn die Maler vor dem ersten Strich blank geschabt haben. Er faengt das Licht der Fackel,
// darum treten die Tiere schon von weitem aus dem Dunkel; von nahem geht er in den Fels ueber
const fBild=kopf+/*glsl*/`uniform sampler2D tB;uniform vec4 uFeld;uniform float uSatt,uGrund;uniform vec4 uTon;
void main(){if(uPass>.5)discard;vec2 u=uFeld.xy+uFeld.zw*q;vec4 c=texture2D(tB,u);float a=c.a;vec2 e=uFeld.zw*.004;
 vec2 dh=vec2(texture2D(tB,u+vec2(e.x,0.)).a-texture2D(tB,u-vec2(e.x,0.)).a,texture2D(tB,u+vec2(0.,e.y)).a-texture2D(tB,u-vec2(0.,e.y)).a);
 vec3 f=min(pow(c.rgb,vec3(2.2))/.40,vec3(1.2))*mix(1.,.42,uSatt);/* andere Farbe als im Atlas: Kohle oder Kreide, Umrisse bleiben dunkel */if(uTon.a>0.){if(uTon.r>1.){float i=smoothstep(.22,.62,textureLod(tB,u,4.).a),o=smoothstep(.75,.35,textureLod(tB,u,2.).a)*step(.25,a);f=mix(vec3(.10,.08,.07),uTon.rgb,i*(1.-o*.85));a=max(a,i*.94);}else f=uTon.rgb;}a=sat(a*(1.+korn(vP.xy+vP.zz)*.30)*(1.+.9*uSatt))*uKraft;float r=relief(q,dh*.55);if(uGrund<.01){aus(f,a,r);return;}
 vec4 n=texture(uRausch,(vP.xy+vP.zz)*.31),m=texture(uRausch,(vP.xy-vP.zz)*1.7);float fern=smoothstep(4.,13.,distance(vP,uKam)),rand=min(min(q.x,1.-q.x),min(q.y,1.-q.y));
 float hof=textureLod(tB,u,5.).a*.45+textureLod(tB,u,6.).a*.55;hof=smoothstep(.04,.50,hof+(n.r-.5)*.34+(m.g-.5)*.16)*smoothstep(.0,.16,rand+(n.g-.5)*.10);
 float g=1.+uGrund*hof*mix(.55,1.55,fern)*(.80+.55*m.b);if(a<.012&&g<1.012)discard;
 vec3 kalk=mix(vec3(1.),vec3(.97,1.,1.10),hof)*g;gl_FragColor=vec4(mix(kalk,f*mix(1.,g,.55),a)*mix(1.,r,min(1.,a*1.4)),1.);}`;
// Hand: Kapseln fuer Ballen, Handgelenk und fuenf Finger, weich verbunden (gleiche Form wie in malerei5.py)
const fHand=kopf+/*glsl*/`uniform vec4 uA[5],uB[5];uniform vec3 uFarbe;uniform float uSaat,uArt,uSeite;
float kap(vec2 p,vec2 a,vec2 b,float ra,float rb){vec2 d=b-a;float t=sat(dot(p-a,d)/dot(d,d));return length(p-a-d*t)-mix(ra,rb,t);}
float hand(vec2 p){p.x*=uSeite;float d=min(kap(p,vec2(0.,-.12),vec2(.02,.30),.52,.46),kap(p,vec2(.02,.35),vec2(.05,1.3),.36,.34));
 for(int i=0;i<5;i++){float b=uB[i].z;vec2 a=uA[i].zw;float k=min(kap(p,uA[i].xy,a,b*1.35,b*1.1),kap(p,a,uB[i].xy,b*1.08,b*.86)),h=sat(.5+.5*(k-d)/.06);d=mix(k,d,h)-.06*h*(1.-h);}return d;}
float dicke(vec2 p){float d=hand(p);vec2 s=p*.13+uSaat;vec4 n=texture(uRausch,s),m=texture(uRausch,s*3.1+.2),w=texture(uRausch,s*9.7+.6);
 if(uArt>.5){float a=smoothstep(.05,-.06,d+(m.g-.5)*.16);return a*sat(.62+(n.r-.5)*1.4+(w.b-.5)*1.3)*smoothstep(1.35,.55,p.y+n.g*.4);}
 float weit=.62+(n.r-.5)*.9+(m.r-.5)*.35,a=exp(-max(d,0.)/max(.12,weit))*smoothstep(-.012,.035,d+(w.g-.5)*.06)*(.80+(m.b-.5)*.9);
 float s2=texture(uRausch,s*23.+.4).b*.55+w.r*.45;a*=mix(smoothstep(.34,.60,s2+(a-.30)*.85),1.,smoothstep(.45,.85,a));return sat(a*1.15)*smoothstep(1.45,.35,p.y+(n.g-.5)*1.1)*smoothstep(2.45,1.6,length(p+vec2(0.,.2)));}
void main(){if(uPass>.5)discard;vec2 p=(q-.5)*5.;p.y-=.2;float a=dicke(p),e=.05;vec2 dh=vec2(dicke(p+vec2(e,0.))-a,dicke(p+vec2(0.,e))-a);
 aus(uFarbe,sat(a*(1.35+korn(vP.xy+vP.zz)*.35))*uKraft,relief(q,dh*.5));}`;
// Spuren an der Wand. uArt 3: Roetel, ueber den Boden gestreut; 0: Russ, mit der Fackel aufgewischt, dicker Kopf links, Schweif nach rechts; 1: Kratzer von Krallen, von oben nach unten
const fSpur=kopf+/*glsl*/`uniform float uSaat,uArt;
float dicke(vec2 p){vec4 n=texture(uRausch,p*vec2(.22,.5)+uSaat),m=texture(uRausch,p*1.7+uSaat*3.);
 if(uArt<.5){float x=p.x*.5+.5,y=p.y*(1.15+.9*x)+(n.g-.5)*.8+.22*sin(x*2.6+uSaat*9.);float k=smoothstep(.02,.16,x)*mix(1.,.0,pow(x,1.35));
  return sat((exp(-y*y*4.2)*1.5*k+.6*exp(-dot(vec2(x-.17,y*.42),vec2(x-.17,y*.42))*46.))*(.55+m.b)-.10*m.g);}
 if(uArt>2.5){float r=length(p*vec2(1.,1.06))+(n.r-.5)*.85+(m.g-.5)*.30;return sat(smoothstep(1.,.45,r)*(.55+.9*m.b)+.5*smoothstep(1.12,.8,r)*step(.58,texture(uRausch,p*4.3+uSaat).g));}
 float a=0.;for(int i=0;i<4;i++){float f=float(i),o=(f-1.5)*.42+.10*sin(p.y*2.2+uSaat*7.+f*.4)+(n.g-.5)*.10,l=.78-.16*abs(f-1.4)+.1*sin(f*5.+uSaat*20.),w=.050+.034*sin((p.y+1.)*1.5);
  a=max(a,smoothstep(w,w*.35,abs(p.x-o+(m.b-.5)*.03))*smoothstep(l,l-.18,abs(p.y+.06*sin(f*3.)))*(.55+.7*m.g));}return sat(a);}
void main(){if(uPass>.5)discard;vec2 p=(q-.5)*2.;p.y=-p.y;float a=dicke(p),e=.03;vec2 dh=vec2(dicke(p+vec2(e,0.))-a,dicke(p-vec2(0.,e))-a);float r=relief(q,dh*(uArt>.5?-1.6:.2));if(uArt>2.5){gl_FragColor=vec4(mix(vec3(1.),vec3(.62,.20,.12)*(.75+.5*texture(uRausch,vP.xz*2.3).r),a*uKraft)*mix(1.,r,.5),1.);return;}
 if(uArt>.5){float rand=sat(dicke(p+vec2(.075,-.03))-a);/* dunkle Furche, frischer heller Bruch an einer Seite */
  gl_FragColor=vec4(mix(vec3(1.),vec3(.24,.19,.15),a*uKraft)*(1.+.75*rand*uKraft)*r,1.);}else aus(vec3(.075,.06,.05),a*uKraft,r);}`;
const stoff=(name,f,uniforms)=>{const m=material({name,v,f,transparent:true,depthWrite:false,blending:T.CustomBlending,uniforms:{uKraft:{value:1},...uniforms}});
 m.blendSrc=T.ZeroFactor;m.blendDst=T.SrcColorFactor;m.blendSrcAlpha=T.ZeroFactor;m.blendDstAlpha=T.OneFactor;m.polygonOffset=true;m.polygonOffsetFactor=-4;m.polygonOffsetUnits=-8;return m};
const tB={value:null},tB2={value:null};let laeuft=null,mBild,mHand,mSpur;
export const ladeMalerei=()=>laeuft??=Promise.all([bild('assets/malerei.webp').then(b=>{tB.value=tex2(b,{rep:0})}),bild('assets/malerei2.webp').then(b=>{tB2.value=tex2(b,{rep:0})}).catch(e=>console.warn('Malerei 2',e))]).then(()=>tB.value);
const teile=(M,U)=>{const m=klon(M);for(const k in U)m.uniforms[k]={value:U[k]};return m};
const flaeche=(b,h,n,m)=>{const g=new T.PlaneGeometry(b,h,n,n);const M=lagen(new T.Mesh(g,m),0,3);M.renderOrder=650;g.attributes.uv.array.forEach((x,i,a)=>{if(i%2)a[i]=1-x});return M};
// Motiv aus dem Atlas. breite in Metern, spiegel dreht die Laufrichtung um, kraft 0..1 (verblasst), satt 0..1 (dicker, dunkler aufgetragen)
export function malerei(name,{breite=0,kraft=.92,spiegel=0,netz=0,satt=0,grund=0,ton=null}={}){
 const z=ZWEITE.indexOf(name),i=typeof name==='number'?name:MOTIVE.indexOf(name),n=z<0?.25:.5,x=z<0?i%4/4:z%2/2,y=z<0?(i>>2)/4:(z>>1)/2;breite||=MASS[MOTIVE[i]]||1.6;netz||=Math.min(44,Math.ceil(breite/.055));mBild??=stoff('malerei',fBild,{tB,uFeld:{value:new T.Vector4},uSatt:{value:0},uGrund:{value:0},uTon:{value:new T.Vector4(0,0,0,0)}});
 const M=flaeche(breite,breite,netz,teile(mBild,{uKraft:kraft,uSatt:satt,uGrund:grund,uTon:ton?new T.Vector4(...PIGMENT[ton],1):new T.Vector4(0,0,0,0),uFeld:new T.Vector4(x+(spiegel?n:0),y,spiegel?-n:n,n)}));if(z>=0)M.material.uniforms.tB=tB2;M.name='malerei_'+(z<0?MOTIVE[i]:name);return M}
const zufall=s=>{let a=Math.imul((s|0)^0x9e3779b9,0x85ebca6b)>>>0;return()=>{a=a+0x6d2b79f5>>>0;let t=Math.imul(a^a>>>15,1|a);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296}};
export const saatVon=id=>{let h=2166136261;for(const c of String(id))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const BREITE=[[0,.036],[1,.042],[3,.050],[6,.058],[9,.066],[12,.074],[15,.081],[18,.084]];
const FINGER=[[-.62,.10,.58,.150,-.95],[-.33,-.62,.66,.128,-.20],[-.02,-.72,.72,.130,-.03],[.27,-.64,.66,.122,.13],[.52,-.46,.53,.108,.33]];
// Handbild einer Person: gleiche Saat = gleiche Hand. art 'schablone' (gesprueht) oder 'abdruck' (gedrueckt)
export function handbild(saat,{alter=25,w='m',farbe='roetel',art='schablone',links=null,kraft=1,netz=8}={}){
 const r=zufall(typeof saat==='string'?saatVon(saat):saat),n=()=>(r()+r()+r()-1.5)*.9,A=[],B=[];mHand??=stoff('handbild',fHand,{uA:{value:[]},uB:{value:[]},uFarbe:{value:new T.Color},uSaat:{value:0},uArt:{value:0},uSeite:{value:1}});
 const schlank=1+n()*.08;
 FINGER.forEach(([x,y,l,b,k],i)=>{const a=k+n()*.10,L=l*(1+n()*.10)*(alter<8?.90:1);A.push(i?new T.Vector4(x*.55,y*.35+.05,x,y):new T.Vector4(-.30,.32,x,y));B.push(new T.Vector4(x+Math.sin(a)*L,y-Math.cos(a)*L,b*schlank*(alter<8?1.10:1),0))});
 let br=BREITE.at(-1)[1];for(let i=1;i<BREITE.length;i++)if(alter<BREITE[i][0]){const[a,b]=BREITE[i-1],[c,d]=BREITE[i];br=b+(d-b)*(alter-a)/(c-a);break}
 if(alter>=15&&w==='f')br*=.90;br*=1+n()*.05;const seite=(links??r()<.62)?-1:1,F=PIGMENT[farbe]||farbe;
 const M=flaeche(br*5,br*5,netz,teile(mHand,{uKraft:kraft,uA:A,uB:B,uFarbe:new T.Color(...F),uSaat:r()*7,uArt:art==='abdruck'?1:0,uSeite:seite}));M.name='handbild';M.breite=br*2.2;return M}
// Russzeichen ('russ', der Schweif zeigt nach rechts, mit spiegel nach links) oder Kratzspuren ('krallen')
export function wandspur(art,{breite=.5,hoehe=.22,saat=1,kraft=.9,spiegel=0,netz=8}={}){
 mSpur??=stoff('wandspur',fSpur,{uSaat:{value:0},uArt:{value:0}});
 const M=flaeche(breite,hoehe,netz,teile(mSpur,{uKraft:kraft,uSaat:zufall(saat)()*7,uArt:art==='krallen'?1:art==='ocker'?3:0}));
 if(spiegel)M.geometry.attributes.uv.array.forEach((x,i,a)=>{if(!(i%2))a[i]=1-x});
 M.name='spur_'+art;return M}
// Bild an eine unebene Wand legen. ort/norm in Weltkoordinaten; treffer(von,richtung) liefert den Punkt auf dem Fels
// (Vector3) oder null. Ohne treffer bleibt die Flaeche eben. dreh = Neigung in der Wand (rad)
export function anWand(M,ort,norm,{dreh=0,treffer=null,luft=.010,tief=.7}={}){
 const n=norm.clone().normalize(),o=new V(0,1,0);if(Math.abs(n.y)>.94)o.set(1,0,0);
 const x=o.clone().cross(n).normalize(),y=n.clone().cross(x);M.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,n)).multiply(new T.Quaternion().setFromAxisAngle(Z,dreh));
 M.position.copy(ort);M.updateMatrixWorld(true);if(!treffer)return M;
 const P=M.geometry.attributes.position,inv=M.matrixWorld.clone().invert(),p=new V,ab=n.clone().negate();
 for(let i=0;i<P.count;i++){p.fromBufferAttribute(P,i).applyMatrix4(M.matrixWorld).addScaledVector(n,tief);const h=treffer(p,ab);if(h&&h.distanceTo(p)<tief*2)p.copy(h).addScaledVector(n,luft);else p.addScaledVector(n,-tief);p.applyMatrix4(inv);P.setXYZ(i,p.x,p.y,p.z)}
 P.needsUpdate=true;M.geometry.computeVertexNormals();M.geometry.computeBoundingSphere();return M}
