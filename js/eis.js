// Aussehen von Eis: gemeinsam fuer Festeis und Packeis im Gelaende (welt.js) und die treibenden Schollen (schollen.js). Nur Text fuer die Grafikkarte
// p Ort, y Hoehe ueber dem Wasser, n Normale, L Abstand vom Auge, mehr: zusaetzlicher Schnee. Liefert die Farbe, dazu Rauheit und Schneedecke
// Vorher setzen: eV Richtung zum Auge, eO Ort in der Welt (fuer die Risse unter einer Last, eisrisse.js). Mit EISTIEF (V20) sieht man hinein: Blasen und Sprünge liegen
// in drei Tiefen, jede gegen die Blickrichtung versetzt, und das Licht wird mit dem Weg durchs Eis blauer
import {Q} from './kern.js';
export const RISSE=6,RISS={uRiss:{value:new Float32Array(RISSE*4)},uRissK:{value:new Float32Array(RISSE*4)}};
export const EIS=()=>(Q.naesse?'\n#define EISTIEF\n':'')+/*glsl*/`
/* eA: wie die Scholle gedreht ist (erste Achse), im Gelaende ungedreht */vec3 eV=vec3(0.,1.,0.);vec2 eO=vec2(1e6),eA=vec2(1.,0.);uniform vec4 uRiss[${RISSE}],uRissK[${RISSE}];
float eH(float x){return fract(sin(x*12.9898)*43758.5453);}
// Spruenge von einer Last aus: gezackte Strahlen, die ungleich weit reichen und sich aussen gabeln, dazu Ringe. uRiss: Mitte, Reichweite, Saat; uRissK: Drehung, Staerke, Ringe
float risse(vec2 q,float w){float s=0.;for(int i=0;i<${RISSE};i++){vec4 r=uRiss[i],k=uRissK[i];if(k.y<=0.)continue;vec2 d=q-r.xy;float l=length(d);if(l>r.z*1.05)continue;
 float a=(atan(d.x,d.y)-k.x)/6.2831853,z=(texture(uRausch,vec2(l*.33+r.w*.137,r.w*.071)).r-.5)*.85+(texture(uRausch,vec2(l*1.7+r.w*.31,r.w*.19)).g-.5)*.20,e=0.;
 for(int j=0;j<2;j++){float n=j==0?7.:13.,ab=j==0?0.:.38,u=fract(a+(j==0?0.:.031))*n+z*(j==0?1.:1.3),m=mod(floor(u),n),f=abs(fract(u)-.25-.5*eH(m+r.w*3.1+float(j)*17.))*6.2831853*l/n,len=r.z*(.42+.58*eH(m*1.7+r.w+float(j)*5.));e=max(e,smoothstep(w*(1.3-l/r.z),0.,f)*step(l,len)*smoothstep(ab*r.z-.05,ab*r.z+.02,l));}
 if(k.z>0.)for(int j=1;j<3;j++){float rr=r.z*(.24*float(j))*(1.+.22*(texture(uRausch,d*.21/max(r.z*.3,.4)+r.w).b-.5)*2.);e=max(e,smoothstep(w,0.,abs(l-rr))*k.z*step(.35,eH(floor(a*9.+r.w)+float(j)*3.)));}
 s=max(s,e*k.y);}return s;}
vec3 eisFarbe(vec2 p,float y,vec3 n,float L,float mehr,out float ra,out float sn){
 vec4 a=texture(uRausch,p*.0083),b=texture(uRausch,p*.047),c=texture(uRausch,p*.29);
 sn=smoothstep(.42,.60,a.g*.45+b.r*.38+c.g*.20+mehr)*smoothstep(.70,.93,n.y);
 float mi=smoothstep(.30,.68,b.b*.65+a.r*.45);vec3 e=mix(vec3(.205,.275,.305),vec3(.46,.535,.565),mi);
 float w=smoothstep(.82,.50,n.y);
#ifdef EISTIEF
 if(L<75.&&w<.98&&sn<.98){vec3 t=refract(-eV,vec3(0.,1.,0.),.763);float ty=max(-t.y,.35);vec2 s=t.xz/ty,sl=vec2(dot(s,eA),dot(s,vec2(-eA.y,eA.x)));vec3 li=vec3(1.),su=vec3(0.);
  for(int i=0;i<3;i++){float d=i==0?.05:i==1?.17:.42,g=float(i);vec2 u=p+sl*d;vec4 x=texture(uRausch,u*.43+g*.37),z=texture(uRausch,u*1.9+g*.13),o=texture(uRausch,u*.061+g*.29);vec3 tr=exp(-vec3(3.4,1.15,.72)*d/ty);
   // Luftblasen sitzen in Nestern; Spruenge stehen als weisse Schleier im Eis, tiefer weicher
   float bl=smoothstep(.60,.74,z.b*.55+x.g*.45)*smoothstep(.46,.64,o.g),k1=abs(texture(uRausch,u*(.023+.009*g)+.3+g*.17).b-.5),k2=abs(texture(uRausch,u*.071+o.r*.04+g*.41).r-.5);
   float ri=smoothstep(.010+.006*g,0.,k1)*(.5+.5*x.r)+.6*smoothstep(.014+.006*g,0.,k2)*smoothstep(.40,.60,o.b);ri=max(ri,risse(eO+s*d,.030+.022*g)*(.85-.22*g));
   float de=sat(bl*.38+ri*.75);su+=li*de*mix(tr,vec3(dot(tr,vec3(.34))),.38)*vec3(.66,.73,.76);li*=1.-de*.75;}
  // was nicht an Blasen und Spruengen haengen bleibt, verliert sich im dunklen Blaugruen; truebes Eis schluckt den Blick frueher
  vec3 kl=su+li*mix(vec3(.034,.090,.116),vec3(.082,.160,.190),b.b);e=mix(e,mix(kl,e+su*.35,mi*.72),smoothstep(75.,35.,L));}
#endif
 // Risse: helle Adern, die mit dem Abstand verschwinden
 if(L<90.){float r=abs(texture(uRausch,p*.021+.3).b-.5),q=abs(texture(uRausch,p*.055+b.r*.03).r-.5);e=mix(e,vec3(.70,.78,.82),(smoothstep(.012,.0,r)+.55*smoothstep(.016,.0,q))*smoothstep(90.,45.,L)*.75);float fr=risse(eO,.020);e=mix(e,vec3(.78,.85,.88),fr*.9);sn*=1.-.75*smoothstep(0.,.5,risse(eO,.07));}
 // Bruchkanten: tiefes Blau, zum Wasser hin dunkler, oben weiss angeraut
 e=mix(e,mix(vec3(.115,.245,.295),vec3(.56,.655,.69),smoothstep(-.9,.45,y+(c.r-.5)*.5))*(.78+.44*c.g),w);
 ra=mix(mix(.22,.45,w),.64,sn);return mix(e,vec3(.80,.84,.90)*(.94+.10*c.r),sn);}
`;
