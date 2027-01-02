// Kleintiere: Voegel, Fische, Hasen, Lemminge. Alle Exemplare einer Art werden in einem Zug gezeichnet, bewegt wird im Eckenprogramm.
import {T,U,Q,material,hole,entpacke} from './kern.js';import {lagen,fluss} from './welt.js';import {imSee,BECKEN,SEE} from './wasser.js';import {GIFTIG,gifttier} from './gifttiere.js';import {Schwarm} from './schwarm.js';import {WALDKLEIN,ZAEH,waldklein,fuelleWald} from './waldklein.js';import {LANDKLEIN,landklein,fuelleLand} from './landklein.js';import {halsstelle,MODN,WERTN,ZAEHN,FEDERN,MODWEITN,NORDKLEIN,nordklein,TOTN,fuelleNord} from './nordklein.js';import {GEGEND} from './land.js';
const V=T.Vector3,zf=(a,b)=>a+Math.random()*(b-a),kl=T.MathUtils.clamp,dw=a=>Math.atan2(Math.sin(a),Math.cos(a)),aus=L=>L[Math.random()*L.length|0];
// a: 0 Vierbeiner, 1 Vogel sitzend, 2 Vogel fliegend, 3 Fisch, 4 Schlange, 5 Skorpion. pv: Drehpunkte (vorn y,z; hinten y,z), ho: Hals y,z; Ohr y,z
const MOD={hase_l:{a:0,pv:[.175,.128,.165,-.140],ho:[.235,.170,.330,.212]},hase_s:{a:0,pv:[.1,.08,.1,-.08],ho:[.24,.085,.345,.080]},lemming:{a:0,pv:[.017,.030,.017,-.030],ho:[.03,.03,0,0]},
 rabe_s:{a:1,pv:[.150,-.02,0,0],ho:[.198,.100,0,0]},huhn_s:{a:1,pv:[.072,-.01,0,0],ho:[.087,.072,0,0]},ente_s:{a:1,pv:[0,0,0,0],ho:[.022,.100,0,0]},ammer_s:{a:1,pv:[.032,-.004,0,0],ho:[.041,.030,0,0]},
 rabe_f:{a:2,pv:[.0286,.28,.012,0]},huhn_f:{a:2,pv:[.0264,.126,.012,0]},ente_f:{a:2,pv:[.0385,.21,.012,0]},ammer_f:{a:2,pv:[.0094,.066,.004,0]},kranich_f:{a:2,pv:[.030,.505,.03,0]},adler_f:{a:2,pv:[.0385,.475,.03,0]},
 forelle:{a:3,pv:[.42,0,0,0]},lachs:{a:3,pv:[.86,0,0,0]},hecht:{a:3,pv:[.82,0,0,0]},elritze:{a:3,pv:[.08,0,0,0]},
 geier_s:{a:1,pv:[.305,-.02,0,0],ho:[.446,.124,0,0]},geier_f:{a:2,pv:[.045,.485,.036,0]},viper_l:{a:4,pv:[.60,0,0,0]},viper_r:{a:4,pv:[.60,1,0,0]},skorpion:{a:5,pv:[.0095,-.020,0,0]},
 /* V22 */ara_s:{a:1,pv:[.060,-.01,0,0],ho:[.166,.075,0,0]},ara_f:{a:2,pv:[.040,.23,.012,0]},hokko_s:{a:1,pv:[.190,-.02,0,0],ho:[.240,.155,0,0]},hokko_f:{a:2,pv:[.070,.205,.014,0]},harpyie_s:{a:1,pv:[.170,-.02,0,0],ho:[.345,.135,0,0]},harpyie_f:{a:2,pv:[.075,.42,.030,0]},
 /* gross: ohne das Anheben der Schlingen, Kopfstoss im Massstab */anakonda_l:{a:4,pv:[5.2,0,1,3]},anakonda_r:{a:4,pv:[5.2,1,1,3]},
 eich_l:{a:0,pv:[.044,.036,.046,-.058],ho:[.062,.068,.088,.078]},eich_s:{a:0,pv:[.088,.006,.03,-.03],ho:[.108,.004,.142,.014]},igel:{a:0,pv:[.026,.042,.026,-.046],ho:[.060,.062,0,0]},frosch:{a:0,pv:[.015,.016,.017,-.010],ho:[.02,.01,0,0]}};
const VS=/*glsl*/`attribute vec4 w4,farbe,iP,iQ,iA;uniform vec4 uPv,uHo;uniform float uGr;varying vec3 vP,vN,vO;varying vec4 vC;flat varying float vW;varying float vF;
#ifdef HALS
// langer Hals: er biegt sich entlang seiner Mittellinie uHk (y,z; acht gleich lange Stuecke), w4.w ist die Stelle darauf. uHp: Biegung von, bis, ab hier dreht der Kopf, auf diesen Anteil; uHn: Neigung des Leibs je Winkel
uniform vec2 uHk[9];uniform vec4 uHp;uniform float uHn;
float halsw(float t){return smoothstep(uHp.x,uHp.y,t)+(uHp.w-1.)*smoothstep(uHp.z,1.,t);}
void hals(inout vec3 p,inout vec3 n,float t,float ex){vec2 c=uHk[0],d=c;for(int i=0;i<8;i++){float f=float(i),s=clamp(t*8.-f,0.,1.),a=ex*halsw((f+s*.5)/8.),k=cos(a),q=sin(a);vec2 e=(uHk[i+1]-uHk[i])*s;c+=e;d+=vec2(e.x*k-e.y*q,e.x*q+e.y*k);}
 float a=ex*halsw(t),k=cos(a),q=sin(a);vec2 o=p.yz-c;p.yz=d+vec2(o.x*k-o.y*q,o.x*q+o.y*k);n.yz=vec2(n.y*k-n.z*q,n.y*q+n.z*k);}
#endif
vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void rx(inout vec3 p,inout vec3 n,vec2 o,float a){float c=cos(a),s=sin(a);vec2 q=p.yz-o;p.yz=o+vec2(q.x*c-q.y*s,q.x*s+q.y*c);n.yz=vec2(n.y*c-n.z*s,n.y*s+n.z*c);}
void main(){vec3 p=position.xyz*uGr,n=normal.xyz;vO=p;float ph=iA.x,A=iA.y;
#if ART==0
 rx(p,n,uPv.xy,w4.x*A*(.15+1.0*sin(ph)));rx(p,n,uPv.zw,w4.y*A*(-.10+1.05*sin(ph+2.5)));rx(p,n,uHo.zw,-w4.w*A*.55+w4.w*.10*sin(ph*.7+iA.z*9.));rx(p,n,uHo.xy,w4.z*iA.z);
#elif ART==1
 {float s=p.x<0.?-1.:1.;rx(p,n,uPv.xy,w4.y*A*s*sin(ph));
#ifdef HALS
 hals(p,n,w4.w,iA.z);if(w4.y<.001)rx(p,n,uPv.xy,max(iA.z,0.)*uHn);
#else
 rx(p,n,uHo.xy,w4.x*iA.z);
#endif
 float g=w4.x*A*.35*sin(ph*2.);p.z+=g*uGr*.12;}
#elif ART==2
 {float s=w4.y>.5?1.:-1.,d=max(abs(p.x)-uPv.x,0.),f=step(.001,w4.x);float hoch=sin(ph),a1=A*hoch+iA.z,a2=A*.75*sin(ph-1.15)-iA.z*.35;float d1=min(d,uPv.y),d2=max(d-uPv.y,0.);float falt=1.-A*.32*max(0.,cos(ph));d2*=falt;
  float b=f*mix(a1,a1+a2,smoothstep(uPv.y*.7,uPv.y*1.3,d));vec2 q=vec2(d1*cos(a1)+d2*cos(a1+a2),d1*sin(a1)+d2*sin(a1+a2));float yy=p.y-uPv.z;p.x=mix(p.x,s*(uPv.x+q.x-yy*sin(b)),f);p.y=mix(p.y,uPv.z+q.y+yy*cos(b),f);p.z-=f*d2*(1.-falt)*1.6;float c=cos(b),t=sin(b);n=vec3(n.x*c-n.y*t*s,n.x*t*s+n.y*c,n.z);}
#elif ART==4
 // gestreckt: Seitenwinden, zwei Schlingen laufen nach hinten und heben sich dabei; zusammengerollt: Hals hebt sich (A) und stoesst vor (iA.z), die Windungen reiben (ph)
 if(uPv.y<.5){float u=sat(.5-p.z/uPv.x),k=u*9.4-ph,e=smoothstep(0.,.22,u)*(1.-.35*smoothstep(.75,1.,u)),a=A*uPv.x*.105;p.x+=a*(e*sin(k)+(1.-e)*sin(-ph+1.2)*.25);p.z+=A*uPv.x*.10*(u-.5);p.y+=A*uPv.x*.030*(1.-uPv.z)*max(0.,cos(k))*e;float st=-a*e*9.4*cos(k)/uPv.x;n=normalize(vec3(n.x,n.y,n.z-st*n.x));}
 else{float w=w4.x,g=max(1.,uPv.w);p.x+=(1.-w)*A*.0016*g*sin(ph+p.z*60./g);p.y+=w*w*(A*.030+iA.z*.055)*g;p.z+=(w*w*iA.z*.30-w*A*.012*(1.-iA.z))*g;}
#elif ART==5
 {float q=ph+w4.y*6.2832;p.z+=w4.x*A*.0075*sin(q);p.y+=w4.x*A*.0060*max(0.,cos(q));rx(p,n,uPv.xy,w4.z*(iA.z*.85+iA.w*.10-.06*sin(ph*.2)));p.y+=w4.w*iA.w*.010;p.x*=1.+w4.w*iA.w*.35;p.z+=w4.w*iA.w*.004;}
#else
 {float u=.5-p.z/uPv.x,e=.10+.90*u*u,k=u*5.2-ph,a=A*uPv.x*(e*sin(k)+.0*u);p.x+=a+w4.x*A*uPv.x*.10*sin(k-.9);float st=A*(1.8*u*sin(k)+e*5.2*cos(k));n=normalize(vec3(n.x,n.y,n.z+st*n.x));if(w4.y>.5)p.y+=w4.x*.05*uPv.x*sin(ph*.8);}
#endif
 vP=qr(iQ,p*iP.w)+iP.xyz;vN=qr(iQ,n);vC=farbe;vW=iA.w;vF=w4.x;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
#if ART>3
 /* das gezeichnete Gelaende weicht um einige Zentimeter von der Rechenhoehe ab: so kleine Tiere in der Tiefe ein Stueck vorziehen, sonst stecken sie im Sand */
 {vec4 q=projectionMatrix*viewMatrix*vec4(vP+normalize(cameraPosition-vP)*min(.07,.3*distance(cameraPosition,vP)),1.);gl_Position.z=q.z/q.w*gl_Position.w;}
#endif
}`;
const FS=/*glsl*/`varying vec3 vP,vN,vO;varying vec4 vC;flat varying float vW;varying float vF;uniform float uGr;
#ifdef TON
uniform vec4 uTonK;uniform float uTonH,uGrauK,uBuntK;
#endif
vec3 bump(vec3 n,float h){vec3 a=dFdx(vP),b=dFdy(vP);float x=dFdx(h),y=dFdy(h);vec3 r=cross(b,n),s=cross(n,a);float d=dot(a,r);return normalize(abs(d)*n-sign(d)*(x*r+y*s)+n*1e-12);}
void main(){if(uPass>.5){gl_FragColor=vec4(1.);return;}vec3 n=normalize(vN);vec3 V=normalize(cameraPosition-vP);if(dot(n,V)<0.)n=-n;vec3 c=vC.rgb*vC.rgb*.80;c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,.86);float ao=vC.a,r=.8,al=1.;vec3 f0=vec3(.04);float L=distance(cameraPosition,vP),nah=sat(1.4-L/(uGr*26.));vec3 o=vO/uGr;
#if ART==0
 float q=texture(uRausch,vec2(o.x*2.3+o.y*2.1,o.z*.42)).g*.6+texture(uRausch,vec2(o.x*6.1-o.y*5.3,o.z*1.1)).b*.4;c*=.62+.76*q;if(vW>.5){float l=dot(c,vec3(.33));c=mix(c,vec3(.80,.81,.84)*(.72+.4*q),smoothstep(.012,.05,l));}n=bump(n,q*uGr*.016*nah);r=.9;
#elif ART==4
 // gekielte Schuppen als Rautennetz
 float sf=o.x*uGr*1150.,sg=o.z*uGr*1150.,sch=sin(sf+sg)*sin(sf-sg);nah=sat(1.6-L*.55);c*=.92+.22*sch*nah;n=bump(n,sch*.00035*nah);r=.62;f0=vec3(.035);
#elif ART==5
 nah=sat(1.6-L*.8);float q=texture(uRausch,o.xz*1.7).g;c*=.85+.3*q;n=bump(n,q*.0002*nah);r=.34;f0=vec3(.05);
#elif ART==3
 // Flossen (vF: 0 am Koerper, nach aussen groesser): duenne Haut mit feinen Strahlen, ohne Schuppen; am Schwanz und an der Brust faechern sie auf
 if(vF>.004){float x=o.z<-.72?o.y/(-o.z-.65)*96.:abs(o.x)>.03?(abs(o.x)-.08)/(.55-o.z)*58.:(o.z+abs(o.y)*.55)*430.;float st=mix(.5+.5*sin(x),.5,smoothstep(1.1,2.8,fwidth(x))),d=smoothstep(.0,.5,vF);c*=mix(1.,.62+.62*st,.35+.65*d)*mix(1.,1.35,d);r=.5;f0=vec3(.03);al=mix(.97,.46+.22*st,d);}else{
 float sch=sin(o.z*190.+sin(o.y*95.)*1.6)*sin(o.y*150.);float g=sat(1.-abs(n.y)*1.1);float sl=texture(uRausch,o.zy*vec2(3.,5.)).r;c*=.9+.18*sch*nah;n=normalize(n+vec3(0.,1.,0.)*sch*.10*nah);r=.40;c*=.72;f0=mix(vec3(.04),vec3(.17,.17,.15)*(.5+1.*sl),g*.75);}
#else
 float q=texture(uRausch,vec2(o.x*3.+o.y*2.6,o.z*.9)).g;float fe=abs(fract(o.z*13.+sin(o.x*38.+o.y*31.)*.35)-.5)*2.;
 #ifdef GROSS
 fe=mix(.5,texture(uRausch,vec2(o.x*2.+o.y*1.6,o.z*.55)).b,.8);
 #endif
 c*=.80+.30*q+.12*fe*nah;if(vW>.5){float l=dot(c,vec3(.33));
 #ifdef WEISS
  c=mix(c,vec3(.82,.83,.86)*(.75+.35*q),smoothstep(.012,.05,l));
 #else
  vec3 br=mix(vec3(.045,.030,.017),vec3(.19,.135,.080),smoothstep(.35,.7,q+.35*fe-.1));c=mix(c,br,step(.0,o.y+9.)*(1.-smoothstep(.30,.42,c.r-c.b)));
 #endif
 }n=bump(n,fe*uGr*(ART==2?.0015:.006)*nah);
 #ifdef GLANZ
  r=ART==2?.70:.42;f0=ART==2?vec3(.026,.029,.040):vec3(.05,.055,.075);if(uGlanz.z>.5)f0*=mix(vec3(1.),schiller(sat(dot(n,normalize(cameraPosition-vP))),265.)*vec3(.9,1.1,2.1),.75);
 #else
  r=.75;
 #endif
#endif
 #ifdef TON
 float tk=smoothstep(uTonH*.6,uTonH,dot(vC.rgb,vec3(.333)));{/* bunte Schnaebel und Beine behalten ihre Farbe */float mx=max(vC.r,max(vC.g,vC.b)),mn=min(vC.r,min(vC.g,vC.b));tk=max(tk,uBuntK*smoothstep(.62,.84,(mx-mn)/max(mx,.01))*smoothstep(.10,.22,mx));}c=mix(c,vec3(dot(c,vec3(.32,.46,.22))),uGrauK*(1.-tk));c=mix(min(c*uTonK.rgb,max(c,vec3(.80,.78,.73))),c,tk);r*=uTonK.a;f0=max(f0,vec3(.055*step(uTonK.a,.9)));
 #endif

 #if ART==2
 float sh=schatten(vP+uSonne*.16,n);/* duenne Fluegel wuerfen sonst im Raster der Schattenkarte Schatten auf sich selbst: Karomuster */
 #elif ART>3
 float sh=schatten(vP+uSonne*.09,n);
 #else
 float sh=schatten(vP,n);
 #endif
 if(vP.y<-.02)sh=mix(sh,1.,.72);/* unter Wasser streut das Licht */vec3 k=beleuchte(c,r,f0,n,V,vP,ao,sh);
#if ART==2
 k+=c*uSonneF/PI*sh*sat(-dot(n,uSonne))*.30;
#elif ART==3
 if(vF>.004){k+=c/PI*(uSonneF*sh*sat(-dot(n,uSonne))*.55+umgebung(-n)*.35);/* unter Wasser schimmert das Wasser selbst durch: echte Durchsicht zeigte dort das Ufer ohne Truebung */if(vP.y<-.02){k=mix(k,vec3(.0115,.0195,.0174)*(umgebung(vec3(0.,1.,0.))+uSonneF*max(uSonne.y,0.)),(1.-al)*.9);al=1.;}}
#endif
 gl_FragColor=vec4(nebel(k,vP),ART==3?al:10./* Marke fuer die zeitliche Kantenglaettung, kern.js; 2 bis 3 ist Haut (hauttiefe.js) */);}`;
const E=new T.Euler,QQ=new T.Quaternion,a1=new V,a2=new V,a3=new V;
// Treffergroesse, Beute, Name im Sprachpaket
const WERT={hase:{r:.19,b:1},lemming:{r:.07,b:0},huhn:{r:.15,b:1},rabe:{r:.20,b:0},ente:{r:.20,b:1},ammer:{r:.07,b:0},forelle:{r:.15,b:1},lachs:{r:.24,b:2},hecht:{r:.22,b:2},geier:{r:.30,b:0},viper:{r:.11,b:1},skorpion:{r:.05,b:0},ara:{r:.17,b:1},hokko:{r:.22,b:2},harpyie:{r:.30,b:1},/* l: so weit reicht der gestreckte Leib */anakonda:{r:.34,b:4,l:5},eich:{r:.08,b:0},igel:{r:.08,b:0}};
// suchen Kadaver
const AAS={rabe:1,geier:1};
export class Kleintiere{
 constructor(S){this.S=S;this.G=[];this.mehr=[];this.m={};this.zt=0;this.krT=zf(12,40);this.menge=Q.klein??1;this.ref=new V}
 async lade(){for(const f of['klein','klein15','klein22','klein23'])await this.ladeSatz(f)}
 async ladeSatz(f){const[j,b]=await Promise.all([hole(`assets/${f}.json`,'json'),entpacke(`assets/${f}.bin`)]);let o=0;const nimm=(K,n)=>{const a=new K(b,o,n);o+=a.byteLength+3&~3;return a};
  for(const n in j){const M=MOD[n],D={ART:M.a};if(M.hk)D.HALS=1;if(/^huhn/.test(n))D.WEISS=1;if(/rabe/.test(n))D.GLANZ=1;if(/geier|harpyie|hokko|trappe|auerhahn|schwan|^gans|uhu|schneeeule|flamingo|kranich_s|riesenalk/.test(n))D.GROSS=1;const bau=(name,D,mehr)=>material({name,a2c:M.a===3/* duenne Flossen lassen Licht durch */,side:T.DoubleSide/* die Dreiecke laufen andersherum als ihre Normalen; einseitig gezeichnet saehe man die Tiere von innen */,defines:D,uniforms:{uGr:{value:j[n].s},uPv:{value:new T.Vector4(...M.pv)},uHo:{value:new T.Vector4(...M.ho||[0,0,0,0])},...M.hk?.u,...mehr},v:VS,f:FS}),mat=bau('klein_'+n,D);
   const max=n==='elritze'?150:n.startsWith('ammer')?48:26;this.m[n]={s:j[n].s,D,bau,l:j[n].l.map(([nv,ni],l)=>{const g=new T.InstancedBufferGeometry;g.setAttribute('position',new T.BufferAttribute(nimm(Int16Array,nv*4),4,true));g.setAttribute('normal',new T.BufferAttribute(nimm(Int8Array,nv*4),4,true));g.setAttribute('farbe',new T.BufferAttribute(nimm(Uint8Array,nv*4),4,true));g.setAttribute('w4',new T.BufferAttribute(nimm(Uint8Array,nv*4),4,true));if(M.hk)halsstelle(g,j[n].s,M.hk);g.setIndex(new T.BufferAttribute(nimm(Uint16Array,ni),1));for(const k of['iP','iQ','iA']){const a=new T.InstancedBufferAttribute(new Float32Array(max*4),4);a.setUsage(T.DynamicDrawUsage);g.setAttribute(k,a)}g.instanceCount=0;const X=lagen(new T.Mesh(g,mat),...(l?[0,3]:[0,1,3]));X.frustumCulled=false;X.visible=false;this.S.K.S.add(X);return{X,g,max,n:0}})}}}
 // Eigener Farbton fuer ein einzelnes Tier (legenden3.js): dieselbe Form, eigenes Material. Gezeichnet wird es so, solange this.k16 gesetzt ist
 eigen(n,q){const k=n+'16',a=this.m[n];if(!a||this.m[k])return;const mat=a.bau('klein_'+k,{...a.D,TON:1},{uTonK:{value:new T.Vector4(...q.ton,q.rau)},uTonH:{value:q.hell},uGrauK:{value:q.grau||0},uBuntK:{value:q.bunt||0}});
  this.m[k]={s:a.s,l:a.l.map((o,l)=>{const g=new T.InstancedBufferGeometry;g.setIndex(o.g.index);for(const e of['position','normal','farbe','w4'])g.setAttribute(e,o.g.attributes[e]);for(const e of['iP','iQ','iA']){const t=new T.InstancedBufferAttribute(new Float32Array(8),4);t.setUsage(T.DynamicDrawUsage);g.setAttribute(e,t)}g.instanceCount=0;const X=lagen(new T.Mesh(g,mat),...(l?[0,3]:[0,1,3]));X.frustumCulled=false;X.visible=false;this.S.K.S.add(X);return{X,g,max:2,n:0}})};this.S.K.lumNeu=true}
 // ein Exemplar zeichnen
 zeig(n,p,s,yaw,pit,rol,ph,A,ex=0,w=0){const m=this.k16&&this.m[n+'16']||this.m[n],d=p.distanceTo(this.S.K.C.position);let L=m.l[d<26*m.s*s+3?0:1];if(L.n>=L.max)L=m.l[1];if(L.n>=L.max)return;const i=L.n++*4,a=L.g.attributes;QQ.setFromEuler(E.set(pit,yaw,rol,'YXZ'));a.iP.array.set([p.x,p.y,p.z,s],i);a.iQ.array.set([QQ.x,QQ.y,QQ.z,QQ.w],i);a.iA.array.set([ph,A,ex,w],i)}
 leer(){this.S.J.fessel22=null;this.G=[];this.frisch=1;this.krT=zf(8,30)}
 // ---------- Umgebung ----------
 gefahr(p){const S=this.S,J=S.J;let d=99,q=null;if(J.an&&!S.friedlich&&J.leben>0){const m=(J.hock>.5?.60:1)*(.78+.5*Math.min(1,J.tempo/4));d=Math.hypot(p.x-J.p.x,p.z-J.p.z)/m;q=J.p}for(const t of S.tiere)if(!t.tot&&t.v>3.2){const e=Math.hypot(p.x-t.p.x,p.z-t.p.z)+3;if(e<d){d=e;q=t.p}}this.gq=q;return d}
 // Laerm oder Einschlag: scheucht alles im Umkreis auf
 schreck(p,r){if(this.Sw?.zu==='rast'&&this.Sw.C.distanceTo(p)<r+25)this.Sw.laut=p.clone();for(const g of this.G)if(g.mitte.distanceTo(p)<r)g.schreck=p.clone()}
 suche(min,max,ok,offen){const R=this.ref;for(let i=0;i<34;i++){const a=Math.random()*6.283,q=Math.sqrt(zf(min*min,max*max)),x=R.x+Math.cos(a)*q,z=R.z+Math.sin(a)*q;if(!this.S.W.drin(x,z,860)||this.S.W.fremd(x,z))continue;const h=this.S.W.hoehe(x,z);if(offen&&i<26&&this.S.W.maske(x,z,2)<.35)continue;if(ok(x,z,h))return new V(x,h,z)}return null}
 wiese(x,z,h){const W=this.S.W;return h>.35&&h<120&&W.maske(x,z,0)<.4&&W.maske(x,z,1)<.4&&W.normale(x,z,a3).y>.86&&Math.hypot(x-W.lager[0],z-W.lager[1])>26}
 wasserort(min,max,tief=.7){const R=this.ref,W=this.S.W;if(W.weit){for(let i=0;i<60;i++){const a=Math.random()*6.283,q=min+(max-min)*Math.sqrt(Math.random()),x=R.x+Math.sin(a)*q,z=R.z+Math.cos(a)*q,h=W.hoehe(x,z);if(h<-tief&&!W.fremd(x,z))return new V(x,h,z)}return null}for(let i=0;i<26;i++){let x,z;if(Math.hypot(R.x-SEE[0],R.z-SEE[1])<260&&Math.random()<.65){const a=Math.random()*6.283,q=Math.sqrt(Math.random())*150;x=SEE[0]+Math.cos(a)*q*1.2;z=SEE[1]+Math.sin(a)*q}else{z=R.z+zf(-max,max);if(Math.random()<.4){const b=BECKEN.reduce((a,b)=>Math.abs(b[0]-R.z)<Math.abs(a[0]-R.z)?b:a);z=b[0]+zf(-18,18)}x=fluss(z)+zf(-7,7)}const d=Math.hypot(x-R.x,z-R.z);if(d<min||d>max||Math.abs(z)>860||W.fremd(x,z))continue;const h=W.hoehe(x,z);if(h<-tief)return new V(x,h,z)}return null}
 fuelle(){const S=this.S,z=S.H.z||{},nacht=S.nacht||S.Uhr?.an&&(S.Uhr.wJ[1]>.5||S.Uhr.wJ[3]>.6),schnee=!!z.schnee,k=this.menge,n=a=>this.G.reduce((s,g)=>s+(g.art===a?1:0),0),nah=this.frisch?1:0;const f=(a,x)=>Math.max(x?1:0,Math.round(x*k));
  const W=this.S.W,w=(x,zz,h)=>this.wiese(x,zz,h),wu=W.weit&&(W.wuestig||0)>.6,tr=W.weit&&(W.tropisch||0)>.5;let p;/* Im Regenwald leben andere (waldklein.js); nur die kleinen Fische und der Raubfisch bleiben */if(tr){fuelleWald(this,n,nacht,nah);if(n('elritze')<f('elritze',2)&&(p=this.wasserort(nah?3:12,45,.7)))this.gruppe('elritze',p,(34+Math.random()*22)*Math.min(1,k*1.2)|0,.8);if(n('hecht')<1&&(p=this.wasserort(6,60,1.6)))this.gruppe('hecht',p,1,0);this.frisch=0;return}
  if(wu){const w_=(x,z,h)=>h>.3&&W.normale(x,z,a3).y>.9&&W.land.rechne(x,z).wu>.8;
   if(!nacht&&n('geier')<1&&(p=this.suche(70,230,w_)))this.gruppe('geier',p,3+Math.random()*3|0,9);
   if(n('viper')<1&&Math.random()<.03&&(p=this.suche(16,55,w_)))this.gruppe('viper',p,1,0);
   if(n('skorpion')<(nacht?2:1)&&Math.random()<.05&&(p=this.suche(7,26,w_)))this.gruppe('skorpion',p,1,0)}
  if(!wu&&n('huhn')<f('huhn',nacht?1:3)&&(p=this.suche(nah?16:36,85,w,1)))this.gruppe('huhn',p,3+Math.random()*5|0,3.2,{weiss:schnee?1:0});
  if(n('hase')<f('hase',nacht?2:4)&&(p=this.suche(nah?14:32,80,w,1)))this.gruppe('hase',p,Math.random()<.3?2:1,2.5,{weiss:schnee?1:0});
  if(!wu&&n('lemming')<f('lemming',schnee?0:2)&&(p=this.suche(nah?5:11,32,w,1)))this.gruppe('lemming',p,3+Math.random()*3|0,2.4);
  if(!nacht&&n('ammer')<f('ammer',3)&&(p=this.suche(nah?14:34,85,w,1)))this.gruppe('ammer',p,(schnee?16:11)*k+Math.random()*6|0,2.6);
  if(!nacht&&!wu&&n('rabe')<1&&(p=this.suche(20,90,(x,y,h)=>h>.3)))this.gruppe('rabe',p,3,6);
  if(!nacht&&!schnee&&n('adler')<1&&(p=this.suche(60,170,()=>true)))this.gruppe('adler',p,1,0);
  if(!schnee&&n('ente')<f('ente',nacht?1:2)&&(p=this.wasserort(nah?22:50,150,.55)))this.gruppe('ente',p,3+Math.random()*4|0,3.5);
  if(n('forelle')<f('forelle',3)&&(p=this.wasserort(nah?3:14,58,.9)))this.gruppe('forelle',p,(4+Math.random()*4)*(.5+.5*k)|0,1.5);
  if(n('elritze')<f('elritze',2)&&(p=this.wasserort(nah?3:12,45,.7)))this.gruppe('elritze',p,(34+Math.random()*22)*Math.min(1,k*1.2)|0,.8);
  if(n('lachs')<1&&(p=this.wasserort(nah?8:18,70,1.2)))this.gruppe('lachs',p,4+Math.random()*3|0,2.2);
  if(n('hecht')<1&&(p=this.wasserort(6,60,1.6)))this.gruppe('hecht',p,1,0);if(!wu)fuelleLand(this,n,nacht,nah,schnee);if(W.weit)fuelleNord(this,a=>this.G.reduce((s,g)=>s+(g.art===a&&!g.d?1:0),0),nacht,nah,schnee,GEGEND[W.gegend(this.ref.x,this.ref.z).g]);this.frisch=0}
 gruppe(art,p,n,r,o={}){const g={art,mitte:p.clone(),ziel:p.clone(),L:[],zu:'da',t:zf(2,9),...o},W=this.S.W;for(let i=0;i<Math.max(1,n);i++){const a=Math.random()*6.283,q=Math.sqrt(Math.random())*r*Math.sqrt(n/4),x=p.x+Math.cos(a)*q,z=p.z+Math.sin(a)*q;const h=W.hoehe(x,z);g.L.push({p:new V(x,h,z),v:new V,yaw:Math.random()*6.283,o:new V(Math.cos(a)*q,0,Math.sin(a)*q),s:zf(.88,1.1),ph:Math.random()*6.28,t:zf(0,3),zu:'da',tu:0,A:0,ex:0,rol:0,pit:0,i,z:Math.random()})}
  if(FISCH[art])for(const b of g.L){const h=W.hoehe(b.p.x,b.p.z);b.p.y=Math.min(-.25,Math.max(h+.2,h*zf(.35,.75)));b.o.y=zf(-.35,.35)}if(art==='ente')for(const b of g.L){b.p.y=0;b.z=b.i%2?1:0}if(AAS[art])for(const b of g.L){b.zu='flug';b.p.y+=art==='geier'?zf(40,64):zf(14,24);b.v.set(5,0,0)}if(art==='adler'){g.mitte.y=Math.max(p.y,0)+zf(48,80);g.R=zf(26,42)}this.G.push(g);return g}
 // im Herbst grosse Zuege nach Sueden, im Fruehling zurueck nach Norden, sonst kleine Trupps irgendwohin
 kraniche(){const R=this.ref,jz=this.S.Uhr?.an?U.uJz.value:0,zug=jz>.45?1:jz<-.35?-1:0,a=zug?zug*Math.PI/2+zf(-.3,.3):Math.random()*6.283,s=zug?zf(-35,35):zf(-60,60),dx=Math.cos(a),dz=Math.sin(a),n=zug?13+Math.random()*9|0:7+Math.random()*7|0;if(zug)this.krT=zf(48,95);const g={art:'kranich',zug,mitte:new V(R.x-dx*330-dz*s,Math.max(0,R.y)+zf(58,95),R.z-dz*330+dx*s),d:new V(dx,0,dz),L:[],t:0,rt:3};for(let i=0;i<n;i++){const k=Math.ceil(i/2),q=i%2?1:-1;g.L.push({k,q,ph:Math.random()*6.28,s:zf(.94,1.06),j:Math.random()*9})}/* Wildgaense statt Kraniche: dieselbe Keilform, andere Rufe (V21) */if(this.S.ton.b?.gaense_zug0&&Math.random()<.45)g.gans=1;this.G.push(g);return g}
 // ---------- Bewegung ----------
 schritt(dt){const S=this.S,W=S.W,C=S.K.C;if(!this.m.hase_l)return;/* unter der Erde gibt es keine: Was draussen fliegt, sieht man nicht, und es kostete dort viel Rechenzeit. Legenden und Jagdziele bleiben */const J=S.J,innen=!!S.K.innen;if(innen)for(let i=this.G.length;i--;)if(!this.G[i].leg&&!this.G[i].j16)this.G.splice(i,1);this.ref.copy(J.an?J.p:C.position);for(const n in this.m)for(const l of this.m[n].l)l.n=0;if(J.fessel22&&!this.G.includes(J.fessel22.g))J.fessel22=null;
  if((this.zt-=dt)<0||this.frisch){this.zt=.45;for(let i=this.G.length;i--;){const g=this.G[i];if(g.leg)continue;const d=Math.hypot(g.mitte.x-this.ref.x,g.mitte.z-this.ref.z);if(!g.L.length||d>(g.d?560:MODWEIT[g.art]||150)&&!g.L.some(b=>b.zu==='tot'&&b.p.distanceTo(this.ref)<120))this.G.splice(i,1)}if(!innen)this.fuelle()}
  (this.Sw??=new Schwarm(this)).schritt(dt);
  if(!innen&&!S.nacht&&!S.H.z?.schnee&&!S.winter&&!(S.Uhr?.an&&S.Uhr.wJ[1]>.4)&&(this.krT-=dt)<0){this.krT=zf(70,150);this.kraniche()}
  for(const g of[...this.G]){g.t-=dt;if(g.leg){this.k16=1;g.leg.schritt(dt);this.k16=0;g.schreck=null;continue}if(GIFTIG[g.art]){gifttier(this,g,dt);g.schreck=null;continue}if(WALDKLEIN[g.art]){waldklein(this,g,dt);g.schreck=null;continue}if(LANDKLEIN[g.art]){landklein(this,g,dt);g.schreck=null;continue}if(NORDKLEIN[g.art]&&!g.d){nordklein(this,g,dt);g.schreck=null;continue}this[g.art==='kranich'||g.art==='adler'?g.art:FISCH[g.art]?'schwarm':g.art==='ente'?'enten':g.art==='hase'||g.art==='lemming'?'nager':'voegel'](g,dt);g.schreck=null}
  for(const f of this.mehr)f(dt);
  for(const n in this.m)for(const l of this.m[n].l){l.X.visible=l.n>0;l.g.instanceCount=l.n;if(l.n)for(const k of['iP','iQ','iA']){const a=l.g.attributes[k];a.clearUpdateRanges();a.addUpdateRange(0,l.n*4);a.needsUpdate=true}}}
 // Hase oder Huhn, das eine Falle fuehrt (mehr: Funktionen, die nach den Gruppen zeichnen): ein ruhiges Tier im Umkreis R aus seiner Gruppe loesen
 leih(art,x,z,R){let b=null,G=null,bd=R;for(const g of this.G)if(g.art===art)for(const t of g.L){if(t.zu!=='da')continue;const d=Math.hypot(t.p.x-x,t.p.z-z);if(d<bd){bd=d;b=t;G=g}}if(b)G.L.splice(G.L.indexOf(b),1);return b}
 // und wieder in die Wiese lassen: es flieht
 gibFrei(art,k){const g=this.gruppe(art,k.p,1,0,{weiss:k.w||0}),b=g.L[0];b.p.copy(k.p);b.yaw=k.yaw;b.s=k.s;g.schreck=(this.gq||this.ref).clone()}
 // ---- tote Kleintiere: fallen, bleiben liegen, treiben ----
 totSchritt(g,b,dt){const W=this.S.W,fi=!!FISCH[g.art],h=W.hoehe(b.p.x,b.p.z),nass=h<-.08;b.tt=(b.tt||0)+dt;const r=fi?.05:.06;/* aufgespiesst: der Fisch haengt am Speer und kommt mit */if(b.sp){const J=this.S.J,d=J.richtung(),a=J.auge(),k=1-Math.exp(-dt*9),w=1.55-.75*kl(b.tt/.9,0,1);b.p.x+=(a.x+d.x*w-b.p.x)*k;b.p.y+=(a.y+d.y*w-.22-b.p.y)*k;b.p.z+=(a.z+d.z*w-b.p.z)*k;b.rol+=(1.2+Math.sin(b.tt*22)*.35*Math.exp(-b.tt*2.5)-b.rol)*k;b.lag=1}else if(fi||nass&&b.p.y<.02){if(!fi&&!b.pl){b.pl=1;this.S.P.spritzer(b.p.x,0,b.p.z,.35);W.ring(b.p.x,b.p.z,1);this.S.ton.spiel('platsch_klein',.6,b.p)}const zi=-.03;b.v.multiplyScalar(Math.exp(-dt*2.5));b.p.addScaledVector(b.v,dt);b.p.y+=kl(zi-b.p.y,-.5,fi?.35:.8)*dt*1.6;b.rol+=((fi?2.7:1.35)-b.rol)*(1-Math.exp(-dt*1.4));b.pit*=Math.exp(-dt*3);b.lag=1}
  else if(!b.lag){b.v.y-=9.8*dt;b.p.addScaledVector(b.v,dt);b.rol+=b.wr*dt;b.pit+=b.wp*dt;if(b.p.y<h+r){b.p.y=h+r;if(b.v.y<-2.2){b.v.y*=-.18;b.v.x*=.4;b.v.z*=.4;b.wr*=.4;b.wp*=.3;this.S.ton.spiel('treffer_boden',.25,b.p)}else{b.lag=1;b.v.set(0,0,0)}}}
  else{const z=1.5*(b.wr<0?-1:1);b.rol=z+(dw(b.rol-z))*Math.exp(-dt*9);b.pit=dw(b.pit)*Math.exp(-dt*9);b.p.y=h+r*.8}
  const n=g.art,w=b.w||0;if(fi)this.zeig(n,b.p,b.s,b.yaw,b.pit,b.rol,0,.02);else if(TOTN[n])this.zeig(TOTN[n][b.lag?0:1],b.p,b.s,b.yaw,b.pit,b.rol,1.2,.3,0,w);else if(n==='hase')this.zeig('hase_l',b.p.clone().add(a1.set(0,b.lag?-.02:-.1,0)),b.s,b.yaw,b.pit,b.rol,1.2,.55,.3,w);else if(n==='lemming'||n==='igel'||n==='frosch')this.zeig(n,b.p,b.s,b.yaw,b.pit,b.rol,0,0);else if(n==='eich')this.zeig('eich_l',b.p,b.s,b.yaw,b.pit,b.rol,1.2,.5,.3);else if(n==='viper')this.zeig('viper_l',a1.copy(b.p).add(a2.set(0,b.lag?-.035:0,0)),b.s,b.yaw,b.pit,b.rol*1.9,1.1,.8,0);else if(n==='skorpion')this.zeig(n,a1.copy(b.p).add(a2.set(0,b.lag?-.03:0,0)),b.s*1.25,b.yaw,b.pit,b.rol*1.9,0,0,.5,0);else if(b.lag)this.zeig(n+'_s',a1.copy(b.p),b.s,b.yaw,b.pit,b.rol,1.5,.9,.7,w);else this.zeig(n+'_f',b.p,b.s,b.yaw,b.pit,b.rol,b.tt*9,.25,.75,w)}
 // ---- fliegen zu einem Ziel ----
 flieg(b,zx,zy,zz,dt,{v=10,wen=2.4,steig=5}={}){const dx=zx-b.p.x,dz=zz-b.p.z,y=Math.atan2(dx,dz),e=dw(y-b.yaw),k=kl(e,-wen*dt,wen*dt);b.yaw+=k;b.rol+=(kl(-e*1.1,-.85,.85)-b.rol)*(1-Math.exp(-dt*4));const vh=b.vh=(b.vh??2)+(v-(b.vh??2))*(1-Math.exp(-dt*2.2));b.v.x=Math.sin(b.yaw)*vh;b.v.z=Math.cos(b.yaw)*vh;const vy=kl((zy-b.p.y)*1.3,-steig*.8,steig);b.v.y+=(vy-b.v.y)*(1-Math.exp(-dt*3.2));b.p.addScaledVector(b.v,dt);const h=Math.max(0,this.S.W.hoehe(b.p.x,b.p.z))+.25;if(b.p.y<h){b.p.y=h;b.v.y=Math.max(b.v.y,1)}b.pit=-Math.atan2(b.v.y,vh)*.8;return Math.hypot(dx,dz)}
 schlag(b,dt,hz,A,gleit){const z=gleit?.05:A;b.A+=(z-b.A)*(1-Math.exp(-dt*7));b.ph+=dt*hz*6.283*(gleit?.35:1)}
 // ---- Huehner, Ammern, Raben ----
 voegel(g,dt){const S=this.S,W=S.W,art=g.art,E_=ART[art],gd=this.gefahr(g.mitte);let am=0;const m=a2.set(0,0,0);let n=0;for(const b of g.L)if(b.zu!=='tot'){m.add(b.p);n++;if(b.zu==='da')am++}if(n)g.mitte.copy(m).multiplyScalar(1/n);
  // Raben suchen Kadaver
  let aas=null;const gei=art==='geier';if(AAS[art]){aas=S.tiere.find(t=>t.tot&&(t.zt??9)>6&&t.p.distanceTo(g.mitte)<(gei?420:230))||S.knochen?.find(k=>k.distanceTo(g.mitte)<230)||null;if(aas?.p)aas=aas.p;if(aas!==g.aas){g.aas=aas;if(aas){g.ziel.copy(aas);g.t=0}}}
  const J=S.J,zuNah=(p,r)=>J.an&&!S.friedlich&&Math.hypot(p.x-J.p.x,p.z-J.p.z)<r;const scheu=E_.scheu*(J.werte.abz?.has(g.art)?.6:1)/* Abzeichen: ABZ.nah */,flucht=am&&(gd<scheu||g.schreck);
  if(flucht){const q=g.schreck||this.gq||this.ref;const w=Math.atan2(g.mitte.x-q.x,g.mitte.z-q.z);let z=null;for(let i=0;i<14&&!z;i++){const a=w+zf(-.9,.9),d=zf(...E_.weit),x=g.mitte.x+Math.sin(a)*d,zz=g.mitte.z+Math.cos(a)*d,h=W.hoehe(x,zz);if(h>.3&&W.maske(x,zz,0)<.5)z=new V(x,h,zz)}g.ziel=z||new V(g.mitte.x+Math.sin(w)*70,0,g.mitte.z+Math.cos(w)*70);for(const b of g.L)if(b.zu==='da'){b.zu='los';b.t=Math.random()*E_.streu}if(gei)S.ton.spiel('fluegel_gross',.95,g.L[0]?.p||g.mitte);else S.ton.spiel('flattern',art==='huhn'?1:.55,g.mitte,art==='ammer'?1.7:1);if(E_.ruf&&Math.random()<.8)S.ton.spiel(E_.ruf,.9,g.mitte);g.t=zf(14,30);g.flug=0}
  else if(g.t<0){g.t=zf(...E_.takt);if(AAS[art]){if(!aas){const p=this.suche(15,75,(x,z,h)=>h>.3);if(p)g.ziel.copy(p);g.landen=Math.random()<(gei?.25:.5);for(const b of g.L)if(b.zu==='da'){b.zu='los';b.t=Math.random()*2}}if(gei){if(am||aas)S.ton.spiel(am&&aas&&Math.random()<.35?'geier_droh':'geier_ruhe',.7,g.L[0]?.p||g.mitte)}else if(Math.random()<.8)S.ton.spiel('rabe'+(Math.random()*2|0),.8,g.L[0]?.p||g.mitte)}else if(art==='ammer'&&am){const p=this.suche(10,65,(x,z,h)=>this.wiese(x,z,h),1);if(p){g.ziel.copy(p);for(const b of g.L)if(b.zu==='da'){b.zu='los';b.t=Math.random()*.7}S.ton.spiel('zwitschern'+(Math.random()*2|0),.6,g.mitte)}}else if(art==='hokko'&&!S.nacht&&Math.random()<.5)S.ton.spiel('hokko_ruf',.7,g.mitte);else if(art==='huhn'&&!S.nacht&&Math.random()<.35)S.ton.spiel('huhn_ruf',.5,g.mitte)}
  const landen=!AAS[art]||(aas?!zuNah(aas,gei?24:17):g.landen);
  for(const b of g.L){b.w=g.weiss||0;if(b.zu==='tot'){this.totSchritt(g,b,dt);continue}b.t-=dt;const h=W.hoehe(b.p.x,b.p.z);
   if(b.zu==='los'&&b.t<0){b.zu='flug';b.vh=1.5;b.v.y=2.5;b.ft=0;b.p.y+=.05;const w=Math.atan2(g.ziel.x-b.p.x,g.ziel.z-b.p.z);b.yaw=w+zf(-.7,.7);if(S.P&&b.p.distanceTo(this.ref)<40&&art==='huhn'&&Math.random()<.5)this.feder(b.p,1,g.weiss?[.8,.8,.82]:[.5,.4,.28])}
   if(b.zu==='flug'){b.ft=(b.ft||0)+dt;const ox=b.o.x*(art==='ammer'?.7:1.3)+Math.sin(b.ft*2.1+b.i)*E_.wirr,oz=b.o.z*(art==='ammer'?.7:1.3)+Math.cos(b.ft*1.7+b.i*2)*E_.wirr;let zx=g.ziel.x+ox,zz=g.ziel.z+oz,d=Math.hypot(zx-b.p.x,zz-b.p.z);let zy=Math.max(0,h)+E_.hoch*(.7+.5*b.z);if(!landen||AAS[art]&&b.ft<4){const a=S.zeit*(gei?.30:.33)*(b.i%2&&!gei?1:-1)+b.i*2.1,R=gei?26+8*b.i:11+7*b.i;zx=g.ziel.x+Math.cos(a)*R;zz=g.ziel.z+Math.sin(a)*R;zy=Math.max(0,W.hoehe(g.ziel.x,g.ziel.z))+(gei?g.hoch16??(aas?26:46)+7*b.i:13+4*b.i);d=99}
     if(d<E_.hoch*2.4)zy=Math.max(0,W.hoehe(zx,zz))+Math.max(.02,(d-.5)*.36);const D=this.flieg(b,zx,zy,zz,dt,{v:d<5?Math.max(2.2,d*1.4):E_.v,wen:d<9?5:E_.wen,steig:E_.steig});const gleit=art==='huhn'?b.ft>1.4&&Math.sin(b.ft*2.4+b.i)>-.1:gei?d>30||Math.sin(b.ft*.7+b.i*2)>-.2:art==='rabe'?Math.sin(b.ft*1.1+b.i*2)>.35:Math.sin(b.ft*9+b.i)>.55;this.schlag(b,dt,E_.hz,E_.A,gleit&&d>6);if(d<99&&D<.55&&b.p.y<Math.max(0,h)+.6||d<99&&D<.25){if(h>.02){b.zu='da';if(gei)S.ton.spiel('fluegel_gross',.7,b.p,.95);b.p.y=h;b.t=zf(.4,2);b.rol=b.pit=0;b.v.set(0,0,0);b.A=0}else{b.zu='los';b.t=0}}
     this.zeig(art+'_f',b.p,b.s,b.yaw,b.pit,b.rol,b.ph,b.A,b.gl=(b.gl||0)+((gleit?.12:.04)-(b.gl||0))*.1,b.w);continue}
   // am Boden: laufen, picken, sichern
   // am Kadaver draengeln sie sich, stehen aber nicht ineinander
   if(aas&&b.zu==='da'){const R=gei?.85:.38;for(const G of this.G)if(G.art===art)for(const o of G.L){if(o===b||o.zu!=='da')continue;const x=b.p.x-o.p.x,z=b.p.z-o.p.z,d=Math.hypot(x,z);if(d<R){const k=(R-d)*Math.min(1,dt*2.5)/(d||1);b.p.x+=(d?x:Math.sin(b.i))*k;b.p.z+=(d?z:Math.cos(b.i))*k}}}
   if(b.t<0&&b.zu==='da'){const r=Math.random();b.tu=gd<scheu*1.7?2:r<.45?1:r<.8?3:0;if(S.nacht)b.tu=0;b.t=b.tu===3?zf(.5,2):b.tu===1?zf(.8,2.6):zf(.8,3);if(b.tu===3||b.tu===2){const q=b.tu===3?Math.atan2((aas?aas.x:g.ziel.x)+b.o.x*(aas?.25:1)-b.p.x,(aas?aas.z:g.ziel.z)+b.o.z*(aas?.25:1)-b.p.z):b.yaw;b.zy=q+zf(-.9,.9)}}
   let A=0,ex=0;if(b.tu===3){b.yaw+=dw((b.zy??b.yaw)-b.yaw)*(1-Math.exp(-dt*5));const v=E_.geh*(aas&&b.p.distanceTo(aas)<1.1?0:1),x=b.p.x+Math.sin(b.yaw)*v*dt,z=b.p.z+Math.cos(b.yaw)*v*dt,q=W.hoehe(x,z);if(q>.05){b.p.x=x;b.p.z=z}b.ph+=dt*E_.schr;A=v?.55:0;b.huepf=art==='huhn'||art==='hokko'?0:Math.abs(Math.sin(b.ph*.5))*.22*this.m[art+'_s'].s*(v?1:0)}else{b.huepf=0;if(b.tu===1)ex=Math.max(0,Math.sin((b.t*3.1+b.z)*3.1))*1.15;else if(b.tu===2)ex=-.22}
   b.ex+=(ex-b.ex)*(1-Math.exp(-dt*14));b.p.y=W.hoehe(b.p.x,b.p.z);a1.copy(b.p).y+=b.huepf||0;this.zeig(art+'_s',a1,b.s,b.yaw,0,0,b.ph,A,b.ex,b.w)}}
 feder(p,n,c){for(let i=0;i<n;i++)this.S.P.neu({art:4,x:p.x+zf(-.08,.08),y:p.y+.1,z:p.z+zf(-.08,.08),vx:zf(-1,1),vy:zf(.4,1.8),vz:zf(-1,1),g:1.1,br:3.2,w:.5,tr:.3,s0:zf(.008,.018),l:zf(2,4),c,boden:1,dr:4})}
 // ---- Enten ----
 enten(g,dt){const S=this.S,W=S.W,gd=this.gefahr(g.mitte);let am=0,n=0;const m=a2.set(0,0,0);for(const b of g.L)if(b.zu!=='tot'){m.add(b.p);n++;if(b.zu==='da')am++}if(n)g.mitte.copy(m).multiplyScalar(1/n);const J=S.J;
  if(am&&(gd<(J.unter?3:13)||g.schreck)){let z=null;const alt=this.ref;for(let i=0;i<20&&!z;i++){const q=this.wasserort(55,170,.55);if(q&&q.distanceTo(g.mitte)>45)z=q}void alt;if(z){g.ziel=z;for(const b of g.L)if(b.zu==='da'){b.zu='los';b.t=Math.random()*.6}S.ton.spiel('flattern',.9,g.mitte,.9);S.ton.spiel('ente_ruf',.9,g.mitte);g.t=zf(10,20)}}
  if(g.t<0){g.t=zf(7,18);const a=Math.random()*6.283,x=g.mitte.x+Math.cos(a)*7,z=g.mitte.z+Math.sin(a)*7;if(W.hoehe(x,z)<-.5)g.ziel.set(x,0,z);if(!S.nacht&&Math.random()<.4)S.ton.spiel('ente_ruf',.45,g.mitte)}
  for(const b of g.L){b.w=b.z>.5?1:0;if(b.zu==='tot'){this.totSchritt(g,b,dt);continue}b.t-=dt;const h=W.hoehe(b.p.x,b.p.z);
   if(b.zu==='los'&&b.t<0){b.zu='flug';b.vh=2;b.v.y=1.6;b.ft=0;b.yaw=Math.atan2(g.ziel.x-b.p.x,g.ziel.z-b.p.z)+zf(-.5,.5);S.P.spritzer(b.p.x,0,b.p.z,.3);W.ring(b.p.x,b.p.z,.6)}
   if(b.zu==='flug'){b.ft+=dt;const zx=g.ziel.x+b.o.x,zz=g.ziel.z+b.o.z,d=Math.hypot(zx-b.p.x,zz-b.p.z);const zy=d<30?Math.max(.02,(d-2)*.22):Math.max(0,h)+7+2*b.z;const D=this.flieg(b,zx,zy,zz,dt,{v:d<9?Math.max(3,d):15,wen:d<14?4:1.7,steig:5});this.schlag(b,dt,6.5,.72,d<16);if((D<1.2||b.p.y<.3&&D<5&&b.ft>3)&&h<-.2){b.zu='da';b.p.y=W.pegel||0;b.gleit=Math.min(3,b.vh);b.rol=b.pit=0;S.P.spritzer(b.p.x,0,b.p.z,.45);W.ring(b.p.x,b.p.z,1);S.ton.spiel('platsch_klein',.5,b.p)}this.zeig('ente_f',b.p,b.s,b.yaw,b.pit,b.rol,b.ph,b.A,d<16?.35:.05,b.w);continue}
   const zx=g.ziel.x+b.o.x*.8,zz=g.ziel.z+b.o.z*.8,d=Math.hypot(zx-b.p.x,zz-b.p.z);if(b.t<0){b.t=zf(1.5,5);b.tu=Math.random()<.3?1:0}b.p.y=W.pegel||0;const v=(d>.6?.38:.06)+(b.gleit=(b.gleit||0)*Math.exp(-dt*1.3));b.yaw+=kl(dw(Math.atan2(zx-b.p.x,zz-b.p.z)-b.yaw),-1.1*dt,1.1*dt)*(d>.6?1:0);const x=b.p.x+Math.sin(b.yaw)*v*dt,z=b.p.z+Math.cos(b.yaw)*v*dt;if(W.hoehe(x,z)<-.18){b.p.x=x;b.p.z=z}else{b.yaw+=dt*2;g.t=Math.min(g.t,1)}b.ex+=((b.tu===1&&b.t>.4?.95:0)-b.ex)*(1-Math.exp(-dt*5));b.p.y=(W.pegel||0)+.012*Math.sin(S.zeit*1.7+b.i*2);this.zeig('ente_s',b.p,b.s,b.yaw,.03*Math.sin(S.zeit*1.4+b.i),0,0,0,b.ex,b.w)}}
 // ---- Hasen und Lemminge ----
 nager(g,dt){const S=this.S,W=S.W,ha=g.art==='hase';const m=a2.set(0,0,0);for(const b of g.L)m.add(b.p);g.mitte.copy(m).multiplyScalar(1/g.L.length);
  for(const b of g.L){b.w=g.weiss||0;if(b.zu==='tot'){this.totSchritt(g,b,dt);continue}b.t-=dt;const d=this.gefahr(b.p),q=this.gq;
   if(ha){if(b.zu!=='flucht'&&(d<10.5||g.schreck)){b.zu='flucht';b.t=zf(5,8);b.haken=0;const s=g.schreck||q||this.ref;b.zy=Math.atan2(b.p.x-s.x,b.p.z-s.z)+zf(-.5,.5);S.ton.spiel('sprung',.25,b.p,1.5);if(U.uSchnee.value<.2&&W.maske(b.p.x,b.p.z,0)>.3)S.ton.spiel('hase_laeuft',.5,b.p)}else if(b.zu==='da'&&d<21)b.zu='wach';else if(b.zu==='wach'&&d>25)b.zu='da';
    if(b.zu==='flucht'){if((b.haken-=dt)<0){b.haken=zf(.35,1.1);const s=q||this.ref,w=Math.atan2(b.p.x-s.x,b.p.z-s.z);b.zy=w+zf(-1,1)}b.yaw+=kl(dw(b.zy-b.yaw),-9*dt,9*dt);b.vh=(b.vh||0)+(11.5-(b.vh||0))*(1-Math.exp(-dt*4));if(b.t<0&&d>34){b.zu='da';b.t=zf(1,3);b.tu=0}}
    else if(b.t<0){b.tu=b.zu==='wach'?0:aus([0,0,1,2,2]);b.t=b.tu===2?zf(.6,1.8):zf(1.5,5);b.zy=b.yaw+zf(-1.4,1.4)}
    if(b.zu!=='flucht'){if(b.tu===2&&b.zu==='da'){b.yaw+=dw(b.zy-b.yaw)*(1-Math.exp(-dt*3));b.vh=1.1}else b.vh=0}}
   else{if(b.zu!=='bau'&&(d<2.6||g.schreck)){b.zu='heim'}if(b.zu==='heim'){b.zy=Math.atan2(g.ziel.x+b.o.x*.3-b.p.x,g.ziel.z+b.o.z*.3-b.p.z);b.vh=2.3;b.yaw+=kl(dw(b.zy-b.yaw),-14*dt,14*dt);if(Math.hypot(g.ziel.x+b.o.x*.3-b.p.x,g.ziel.z+b.o.z*.3-b.p.z)<.12){b.zu='bau';b.t=zf(9,20)}}else if(b.zu==='bau'){b.vh=0;b.tief=Math.min(1,(b.tief||0)+dt*5);if(b.t<0&&d>5){b.zu='da';b.t=.5}}else{b.tief=Math.max(0,(b.tief||0)-dt*2);if(b.t<0){b.tu=b.tu?0:1;b.t=b.tu?zf(.25,1.1):zf(.7,3.5);b.zy=Math.hypot(b.p.x-g.ziel.x,b.p.z-g.ziel.z)>3.5?Math.atan2(g.ziel.x-b.p.x,g.ziel.z-b.p.z)+zf(-.5,.5):b.yaw+zf(-2,2)}b.vh=b.tu?1.5:0;if(b.tu)b.yaw+=kl(dw(b.zy-b.yaw),-12*dt,12*dt)}}
   const v=b.vh||0;if(v){const x=b.p.x+Math.sin(b.yaw)*v*dt,z=b.p.z+Math.cos(b.yaw)*v*dt,h=W.hoehe(x,z);let frei=h>.03;W.stamm(x,z,1,(tx,tz,r)=>{if(Math.hypot(tx-x,tz-z)<r+.1)frei=false});if(frei){b.p.x=x;b.p.z=z}else{b.zy=b.yaw+(b.i%2?1.6:-1.6);b.yaw+=(b.i%2?6:-6)*dt}}
   const h=W.hoehe(b.p.x,b.p.z),e=.12;const st=Math.atan2(W.hoehe(b.p.x+Math.sin(b.yaw)*e,b.p.z+Math.cos(b.yaw)*e)-W.hoehe(b.p.x-Math.sin(b.yaw)*e,b.p.z-Math.cos(b.yaw)*e),2*e);b.p.y=h;
   if(!ha){b.ph+=dt*v*42;a1.copy(b.p).y+=v?Math.abs(Math.sin(b.ph*.5))*.006:0;a1.y-=.010+(b.tief||0)*.09;if((b.tief||0)<.98)this.zeig('lemming',a1,b.s,b.yaw,-st,0,b.ph,v?.7:0,0);continue}
   if(v>.2){const sp=Math.min(1,v/8);b.ph+=dt*(5.5+v*1.15);const y=Math.max(0,Math.sin(b.ph-.6))*(.05+.17*sp);a1.copy(b.p).y+=y;this.zeig('hase_l',a1,b.s,b.yaw,-st-.20*Math.cos(b.ph-.6)*(.4+.6*sp),kl(-dw((b.zy??b.yaw)-b.yaw)*.5,-.4,.4)*sp,b.ph,.45+.55*sp,0,b.w)}else{const ex=b.zu==='da'&&b.tu===1?.75+.1*Math.sin(S.zeit*9+b.i):b.zu==='wach'?-.12:.03*Math.sin(S.zeit*2+b.i);b.ex+=(ex-b.ex)*(1-Math.exp(-dt*6));this.zeig('hase_s',b.p,b.s,b.yaw,-st,0,S.zeit*3,0,b.ex,b.w)}}
  if(g.t<0){g.t=zf(20,40);const p=ha&&this.suche(5,60,(x,z,h)=>this.wiese(x,z,h));if(p)g.ziel.copy(p)}}
 // ---- Fische ----
 schwarm(g,dt){const S=this.S,W=S.W,J=S.J,F=FISCH[g.art];let n=0;const m=a2.set(0,0,0);for(const b of g.L)if(b.zu!=='tot'){m.add(b.p);n++}if(n)g.mitte.copy(m).multiplyScalar(1/n);
  if(g.t<0||g.ziel.distanceTo(g.mitte)<.8){g.t=zf(4,11);for(let i=0;i<12;i++){let x,z;if(W.weit||imSee(g.mitte.x,g.mitte.z)&&Math.abs(g.mitte.x-fluss(g.mitte.z))>16){const a=Math.random()*6.283,q=zf(4,14);x=g.mitte.x+Math.cos(a)*q;z=g.mitte.z+Math.sin(a)*q}else{z=g.mitte.z+zf(-10,10);x=fluss(z)+zf(-6,6)}const h=W.hoehe(x,z);if(h<-F.t){g.ziel.set(x,h*zf(F.y[0],F.y[1]),z);break}}}
  // Lachse springen
  if(g.art==='lachs'&&n&&(g.sp=(g.sp??zf(3,9))-dt)<0){g.sp=zf(6,17);const b=aus(g.L);if(b.zu==='da'&&W.hoehe(b.p.x,b.p.z)<-.9){b.zu='steig';b.t=2}}
  const jd=J.an&&!S.friedlich&&(J.schw||W.hw(J.p.x,J.p.z)<-.1);
  for(const b of g.L){if(b.zu==='tot'){this.totSchritt(g,b,dt);continue}const p=b.p;b.t-=dt;
   if(b.zu==='luft'){b.v.y-=9.8*dt;p.addScaledVector(b.v,dt);b.pit=-Math.atan2(b.v.y,Math.hypot(b.v.x,b.v.z));b.rol+=dt*b.wr;b.ph+=dt*26;if(p.y<-.05&&b.v.y<0){b.zu='da';b.v.multiplyScalar(.4);S.P.spritzer(p.x,0,p.z,.8);W.ring(p.x,p.z,1.5);S.ton.spiel('platsch_klein',1,p,.85);b.rol=0}this.zeig(g.art,p,b.s,b.yaw,b.pit,b.rol,b.ph,.075);continue}
   const w=S.zeit*.35+b.i;a1.copy(g.ziel);a3.set(b.o.x*Math.cos(w*.6)-b.o.z*Math.sin(w*.6),b.o.y,b.o.x*Math.sin(w*.6)+b.o.z*Math.cos(w*.6));if(g.art==='elritze')a3.multiplyScalar(.45);a1.copy(g.mitte).add(a3).sub(p);let l=a1.length();a1.multiplyScalar(Math.min(1.6,l*1.1)/(l+.01));const gx=g.ziel.x-g.mitte.x,gy=g.ziel.y-g.mitte.y,gz=g.ziel.z-g.mitte.z,gl=Math.hypot(gx,gy,gz)+.01;/* gemeinsame Richtung, Abweichung vom Platz im Schwarm nur sanft */a1.x+=gx/gl;a1.y=a1.y*.5+gy/gl*.6;a1.z+=gz/gl;let vz=F.v*(.6+.5*Math.min(1.4,l));a1.normalize();if(b.zu==='steig'){a1.set(Math.sin(b.yaw)*.45,1,Math.cos(b.yaw)*.45).normalize();vz=6;if(p.y>-.12&&b.v.y>1.5){b.zu='luft';b.v.set(Math.sin(b.yaw)*2.1,zf(3.3,4.5),Math.cos(b.yaw)*2.1);b.wr=zf(-1.6,1.6);S.P.spritzer(p.x,0,p.z,.55);W.ring(p.x,p.z,1.1);S.ton.spiel('platsch_klein',.55,p,1.15);continue}if(b.t<0)b.zu='da'}
   // vor dem Schwimmer und einschlagenden Geschossen weichen
   if(jd){const dx=p.x-J.p.x,dy=p.y-(J.p.y+(J.schw?1.4:.6)),dz=p.z-J.p.z,d=Math.hypot(dx,dy,dz),R=F.f*(J.tempo>.9?1.15:.72);if(d<R){b.fl=1;b.fx=dx/d+zf(-.3,.3);b.fy=dy/d*.5;b.fz=dz/d+zf(-.3,.3)}}if(g.schreck){const d=p.distanceTo(g.schreck);if(d<3.5){b.fl=1;b.fx=(p.x-g.schreck.x)/d;b.fy=0;b.fz=(p.z-g.schreck.z)/d}}
   if(b.fl>0){b.fl-=dt*.8;a1.lerp(a3.set(b.fx,b.fy,b.fz),Math.min(1,b.fl*1.4)).normalize();vz=F.v+F.r*b.fl}
   b.v.lerp(a1.multiplyScalar(vz),1-Math.exp(-dt*(b.fl>0?7:b.zu==='steig'?5:1.6)));const nx=p.x+b.v.x*dt,nz=p.z+b.v.z*dt,h=W.hoehe(nx,nz);if(h<-.35){p.x=nx;p.z=nz}else if(W.weit){b.v.x=(g.mitte.x-p.x)*.25;b.v.z=(g.mitte.z-p.z)*.25;b.fl=0;p.x+=b.v.x*dt;p.z+=b.v.z*dt}else{const c=fluss(p.z);b.v.x=(imSee(p.x,p.z)?SEE[0]-p.x:c-p.x)*.12;b.v.z=imSee(p.x,p.z)?(SEE[1]-p.z)*.12:b.v.z*.5;b.fl=0;p.x+=b.v.x*dt;p.z+=b.v.z*dt}p.y+=b.v.y*dt;const u=h+F.h,o=-F.h*.9;if(p.y<u)p.y+=(u-p.y)*(1-Math.exp(-dt*8));if(p.y>o&&b.zu!=='steig')p.y=o;if(p.y<h+.04)p.y=h+.04;
   const vh=Math.hypot(b.v.x,b.v.z),v=Math.hypot(vh,b.v.y);const y0=b.yaw;if(vh>.03)b.yaw+=kl(dw(Math.atan2(b.v.x,b.v.z)-b.yaw),-7*dt,7*dt);b.pit+=(kl(-Math.atan2(b.v.y,vh+.15),-1.3,1.3)*(b.zu==='steig'?1:.45)-b.pit)*(1-Math.exp(-dt*6));b.rol+=(kl((b.yaw-y0)/(dt+1e-4)*.06,-.4,.4)-b.rol)*(1-Math.exp(-dt*5));b.ph+=dt*(3.5+v*F.k);if(p.distanceTo(S.K.C.position)<70)this.zeig(g.art,p,b.s,b.yaw,b.pit,b.rol,b.ph,Math.min(.085,.022+v*.028*F.k/8))}}
 // ---- hoch am Himmel ----
 kranich(g,dt){const S=this.S;g.mitte.addScaledVector(g.d,dt*14.5);if(g.zug>0&&!g.nah&&Math.hypot(g.mitte.x-this.ref.x,g.mitte.z-this.ref.z)<150){g.nah=1;this.zugDa=1}if((g.rt-=dt)<0){g.rt=zf(2.2,5);if(g.gans){g.rt=zf(8.6,13);S.ton.spiel(S.ton.hat('gans_zug')&&(g.zg=!g.zg)?'gans_zug':'gaense_zug',.95,g.mitte,zf(.95,1.05))}else S.ton.spiel('kranich',.95,g.mitte,zf(.92,1.06))}const y=Math.atan2(g.d.x,g.d.z);for(const b of g.L){b.ph+=dt*(g.gans?4.1:2.5)*6.283*(.95+.1*b.s-.05);const w=S.zeit*.5+b.j,k=b.k*2.15;a1.copy(g.mitte).addScaledVector(g.d,-k*.95+.5*Math.sin(w));a1.x+=g.d.z*b.q*k*.62+.3*Math.sin(w*1.3);a1.z-=g.d.x*b.q*k*.62;a1.y+=.6*Math.sin(w*.8)-b.k*.12;if(g.gans)this.zeig(this.m.gans_f?'gans_f':'ente_f',a1,b.s*(this.m.gans_f?1:1.65),y,0,.04*Math.sin(w),b.ph,.46,.04);else this.zeig('kranich_f',a1,b.s,y,0,.04*Math.sin(w),b.ph,Math.sin(w*.9)>.75?.08:.42,.05)}}
 adler(g,dt){const S=this.S,b=g.L[0];g.w=(g.w??Math.random()*6)+dt*9.5/g.R;g.mitte.x+=dt*.9*Math.sin(S.zeit*.03);g.mitte.z+=dt*.9*Math.cos(S.zeit*.041);b.p.set(g.mitte.x+Math.cos(g.w)*g.R,g.mitte.y+3*Math.sin(S.zeit*.11),g.mitte.z+Math.sin(g.w)*g.R);const fl=Math.sin(S.zeit*.37+b.z*9)>.86;this.schlag(b,dt,2.1,.42,!fl);b.yaw=-g.w;if(g.t<0){g.t=zf(16,45);S.ton.spiel('adler',.9,b.p)}this.zeig('adler_f',b.p,b.s,b.yaw,0,.38,b.ph,b.A,.10)}
 // ---------- Jagd ----------
 // Strecke a->b gegen alle Kleintiere; gibt Gruppe und Tier zurueck
 treffe(a,b,extra=0){const D=a3.subVectors(b,a),l2=D.lengthSq()+1e-9;let best=null;for(const g of this.G){const W_=WERT[g.art];if(!W_||g.d||g.mitte.distanceToSquared(a)>3600)continue;for(const t of g.L){if(t.zu==='tot'||t.zu==='bau')continue;const r=(W_.r)*t.s+extra,py=t.p.y+(FISCH[g.art]||t.zu==='flug'?0:W_.h?W_.h*t.s:r*.75);for(const o of W_.l&&t.lang?LANG:EINS){const px=t.p.x+Math.sin(t.yaw)*o*(W_.l||0)*t.s,pz=t.p.z+Math.cos(t.yaw)*o*(W_.l||0)*t.s,k=kl(((px-a.x)*D.x+(py-a.y)*D.y+(pz-a.z)*D.z)/l2,0,1);const x=a.x+D.x*k-px,y=a.y+D.y*k-py,z=a.z+D.z*k-pz;if(x*x+y*y+z*z<r*r&&(!best||k<best.k))best={k,g,t}}}}return best}
 erlege({g,t},v){const S=this.S,P=S.P,p=t.p.clone();p.y+=.08;if(ZAEH[g.art]&&!g.leg&&(t.zaeh??=ZAEH[g.art])>1){/* zaeh: mehr als ein Treffer */t.zaeh--;t.wund=1;S.ton.spiel('treffer_fleisch',.7,p,1.1);if(S.blutAn!==false)P.blut(p,{x:v.x*.02,y:.3,z:v.z*.02},.25);if(g.art==='harpyie')this.feder(p,12,[.20,.20,.21]);S.ton.spiel(g.art+'_schmerz',.9,p);g.schreck=S.J.p.clone();if(t.zu==='weg')t.fl=5;return}if(g.leg&&t.zaeh>1){S.ton.spiel('treffer_fleisch',.7,p,1.2);if(S.blutAn!==false)P.blut(p,{x:v.x*.02,y:.3,z:v.z*.02},.2);if(g.art==='geier')this.feder(p,14,[.12,.10,.09]);else if(FEDER[g.art])this.feder(p,14,FEDER[g.art]);g.leg.getroffen(v);return}const fi=FISCH[g.art];t.zu='tot';t.tt=0;t.lag=0;t.v.multiplyScalar(.35).addScaledVector(v,fi?.05:.10);if(!fi)t.v.y+=1.2;t.st=0;t.wr=zf(4,8)*(Math.random()<.5?-1:1);t.wp=zf(-4,4);S.ton.spiel('treffer_fleisch',.55,p,1.35);if(S.blutAn!==false)P.blut(p,{x:v.x*.02,y:.3,z:v.z*.02},fi?.12:.22);const c=g.art==='rabe'?[.03,.03,.035]:g.weiss?[.82,.82,.85]:g.art==='ente'?[.42,.38,.34]:FEDER[g.art]?FEDER[g.art]:[.45,.35,.24];if(g.art==='hase')P.haare(p,{x:0,y:-1,z:0},c,14);else if(!fi&&g.art!=='lemming'&&g.art!=='anakonda'&&!LANDKLEIN[g.art]&&!GIFTIG[g.art]&&(!NORDKLEIN[g.art]||FEDERN[g.art]))this.feder(p,g.art==='ammer'?5:12,c);g.schreck=p;this.schreck(p,9);g.leg?.fiel?.()}
 // tote Beute in Reichweite aufheben: gibt {art,b} zurueck
 nimm(J){for(const g of this.G){const W_=WERT[g.art];/* was nichts hergibt (Geier), gibt mit dem Abzeichen doch etwas, der Skorpion nicht */if(!W_||g.d||!W_.b&&!(W_.r>.1&&J.werte.abz?.has(g.art)))continue;for(let i=0;i<g.L.length;i++){const t=g.L[i];if(t.zu!=='tot'||t.tt<(t.sp?1.0:.5))continue;const d=Math.hypot(t.p.x-J.p.x,t.p.z-J.p.z);if(d<(J.reitet?.boot?2.9:1.6)&&Math.abs(t.p.y-(J.p.y+(J.schw?1.5:.3)))<1.7){g.L.splice(i,1);return{art:g.art,b:W_.b}}}}return null}
}
const MODWEIT={eich:95,igel:60,frosch:55,huhn:170,hase:140,lemming:55,ammer:150,rabe:260,geier:520,viper:75,skorpion:34,adler:420,kranich:560,ente:230,ara:220,hokko:150,harpyie:260,anakonda:130,forelle:85,elritze:70,lachs:100,hecht:90};
Object.assign(MOD,MODN);Object.assign(WERT,WERTN);Object.assign(ZAEH,ZAEHN);Object.assign(MODWEIT,MODWEITN);
const FEDER={...FEDERN,ara:[.50,.12,.08],hokko:[.06,.06,.065],harpyie:[.26,.26,.27]},LANG=[-.38,-.19,0,.19,.38],EINS=[0];
const ART={hokko:{scheu:10,weit:[35,70],streu:.5,takt:[10,26],ruf:'hokko_alarm',wirr:1,hoch:4.5,v:12,wen:2.4,steig:5,hz:5.5,A:.80,geh:.42,schr:7},huhn:{scheu:9.5,weit:[55,95],streu:.55,takt:[9,22],ruf:'huhn_ruf',wirr:1.2,hoch:5,v:15,wen:2.2,steig:5,hz:8.5,A:.85,geh:.32,schr:9},ammer:{scheu:8,weit:[28,60],streu:.35,takt:[7,18],ruf:'zwitschern0',wirr:1.6,hoch:5.5,v:10,wen:4.5,steig:5,hz:11,A:.85,geh:.5,schr:17},rabe:{scheu:14,weit:[30,60],streu:.7,takt:[9,24],ruf:'rabe1',wirr:2,hoch:12,v:9.5,wen:1.7,steig:3.6,hz:3.1,A:.62,geh:.55,schr:8},geier:{scheu:17,weit:[60,110],streu:1.6,takt:[14,34],ruf:'geier_alarm',wirr:3.5,hoch:26,v:11.5,wen:.95,steig:4.2,hz:1.9,A:.55,geh:.62,schr:6}};
// v Reisetempo, r Fluchttempo, f Fluchtabstand, t Mindesttiefe, h Abstand zu Grund und Spiegel, k Schlagfolge
const FISCH={forelle:{v:.55,r:3.6,f:2.6,t:.8,h:.22,k:9,y:[.45,.85]},elritze:{v:.32,r:2.2,f:1.8,t:.6,h:.10,k:16,y:[.25,.6]},lachs:{v:.75,r:4.4,f:3.0,t:1.2,h:.32,k:6,y:[.4,.8]},hecht:{v:.16,r:5,f:2.0,t:1.5,h:.30,k:6,y:[.6,.9]}};
