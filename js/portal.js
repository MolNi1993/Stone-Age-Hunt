// Hoehlenmund am Bergfuss: eine Felsnase mit Loch vor der Kerbe im Hang, dahinter wird es stufenweise schwarz
import {T,material} from './kern.js';import {lagen} from './welt.js';import {PORTAL} from './plaetze.js';import {rausch,smin,oberflaeche,lage,DREI} from './netz.js';
// lose Bloecke am Fuss: [Modell, quer, hinein, Groesse, Drehung]; quer: rechts ist +, wenn man hineinsieht
const BLOECKE=[['fels7',-3.7,-1.6,.55,.7],['fels6',-2.6,-2.1,.36,2.9],['fels9',3.6,-1.7,.52,1.8],['fels11',2.3,-2.3,.45,.4],['fels12',-5.2,-1.9,.62,1.1],['fels10',1.5,-1.4,.30,2.2],['fels8',5.6,-1.0,.70,.2],['fels10',-1.6,-1.2,.26,.9],['fels5',-7.2,.2,.75,1.4],['fels4',7.4,.6,.8,2.0]];
const TIEFE=1.15,sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
// Schwelle: folgt dem Gelaende knapp darueber, sonst stuende man bis zu den Knoecheln im Fels. g: Gelaendehoehe an der Stelle
const schwelle=(q,l,g)=>{const s=sm(1.5,2.4,Math.abs(q)),v=sm(-1.7,-.5,l);return(g+.05+.04*rausch(q*1.1,5,l*1.1)-.45*(1-v))*(1-s)+(-.42+.68*sm(-1.1,.6,l)+.10*sm(.5,3,l)+.10*rausch(q*1.1,5,l*1.1))*s};
// Loch: unten breit, oben ein schiefer Bogen, nach hinten enger. Unten eine Felsschwelle, die das Gelaende verdeckt
function loch(q,y,l,g){const k=1-.05*Math.max(0,l),h=2.75*k+.35*rausch(q*.8,2,l*.5),w=(1.75+.35*rausch(1,y*.9,l*.6))*k;return Math.max((Math.hypot((q+.12*y)/w,Math.max(0,y+.1)/h)-1)*1.7+.5*rausch(q*1.2+7,y*1.2,l*1.1),schwelle(q,l,g(q,l))-y)}
// quer q, Hoehe y ueber der Schwelle, hinein l
function fels(q,y,l,g){
 // zwei gefaltete Lagen geben Kanten und Risse statt runder Beulen
 const falte=(a,b,c)=>.22-Math.abs(rausch(a,b,c)),n=1.15*rausch(q*.30+4,y*.34,l*.30+9)-1.15*falte(q*.62,y*.45+3,l*.62)-.55*falte(q*1.5+2,y*1.15,l*1.5)+.22*rausch(q*2.6,y*2.8,l*2.6+5),schicht=.13*Math.sin(y*2.7+q*.55+3*rausch(q*.3,y*.2,l*.3));
 // Nase: niedriger Ruecken, rechts hoeher; links laeuft eine Schulter aus
 const a=(Math.hypot((q-.5)/5.6,(y-1.2)/4.7,(l-3.4)/3.9)-1)*3.9,b=(Math.hypot((q+4.6)/3.4,(y-.4)/2.6,(l-2.9)/3.0)-1)*2.6;
 const berg=smin(a,b,1.2)+n+schicht;
 return smin(-berg,l>-4?loch(q,y,l,g):9,.45)}
export function bauePortal(S){
 const{W,K}=S,E=PORTAL,G=new T.Group,y0=W.hoehe(E.x,E.z),ort=(q,l)=>[E.x+E.rx*l-E.rz*q,E.z+E.rz*l+E.rx*q],dreh=Math.atan2(E.rx,E.rz);
 // Netz im eigenen Raum (q, y, l), dann in die Welt gedreht. Dreiecke unter dem Hang entfallen
 // Gelaende relativ zur Schwelle, weiter hinten nicht hoeher als der Weg
 const gel=(q,l)=>{const[x,z]=ort(q,Math.min(l,1.5));return Math.min(.3,W.hoehe(x,z)-y0)},feld=(q,y,l)=>fels(q,y,l,gel);
 const g=oberflaeche(feld,[-9,8,-1.4,8,-2.6,8.4],.24);let r;while(!(r=g.next()).done);
 const{P,I}=r.value,n=P.length/3,N=new Float32Array(n*3),A=new Float32Array(n),D=new Float32Array(n),tief=new Uint8Array(n);
 for(let i=0;i<n;i++){const[q,y,l]=P.slice(i*3,i*3+3),[a,b,c,ao]=lage(feld,q,y,l),[x,z]=ort(q,l);P[i*3]=x;P[i*3+1]=y0+y;P[i*3+2]=z;N.set([E.rx*c-E.rz*a,b,E.rz*c+E.rx*a],i*3);A[i]=ao;D[i]=sm(-.1,TIEFE*.9,l)*(1-sm(.35,1.1,loch(q,y,l,gel)));tief[i]=y0+y<W.hoehe(x,z)-1.6?1:0}
 const ix=[];for(let i=0;i<I.length;i+=3)if(!(tief[I[i]]&&tief[I[i+1]]&&tief[I[i+2]]))ix.push(I[i],I[i+2],I[i+1]);
 const f=new T.BufferGeometry;f.setAttribute('position',new T.Float32BufferAttribute(P,3));f.setAttribute('normal',new T.BufferAttribute(N,3));f.setAttribute('ao',new T.BufferAttribute(A,1));f.setAttribute('dunkel',new T.BufferAttribute(D,1));f.setIndex(ix);f.computeBoundingSphere();
 const nase=lagen(new T.Mesh(f,material({name:'felsnase',uniforms:{tBF:W.x.tBF,tBN:W.x.tBN},v:`attribute float ao,dunkel;varying vec3 vP,vN;varying float vA,vD;void main(){vP=position;vN=normal;vA=ao;vD=dunkel;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  f:DREI+`varying vec3 vP,vN;varying float vA,vD;void main(){if(uPass>.5){gl_FragColor=vec4(1.);return;}vec3 n=normalize(vN),p=vP;vec4 r1=texture(uRausch,p.xz*.0071),r2=texture(uRausch,p.xz*.043+p.y*.03),k=texture(uRausch,p.xz*.31+p.y*.17);
   vec3 c=drei(3.,p,n,.22),nn=fN;float r=fR;c=mix(c,drei(3.,p,n,.071),.4)*mix(.72,1.18,r1.r)*mix(.80,1.16,r2.r);nn=normalize(nn+fN*.5);
   // Erde und duerres Gras auf den Absaetzen, dunkle Naessespur ueber dem Loch
   float o=smoothstep(.62,.88,n.y+(k.r-.5)*.5)*(1.-smoothstep(.0,.2,vD));if(o>.01){vec3 e=drei(6.,p,vec3(0.,1.,0.),.42);c=mix(c,e*vec3(1.05,.95,.68),o*.85);nn=normalize(mix(nn,fN,o));r=mix(r,fR,o);}
   c*=mix(.55,1.,smoothstep(.15,.9,vA));schneeDecke(c,r,nn,p,.08+vD);c=mix(c,vec3(dot(c,vec3(.3,.5,.2))),.4*uSchnee)*(1.-vD);r=mix(r,1.,vD);vec3 V=normalize(cameraPosition-p);gl_FragColor=vec4(nebel(beleuchte(c,r,vec3(.035)*(1.-vD),nn,V,p,vA,schatten(p,n)),p),1.);}`})),0,1,2,3);G.add(nase);
 const L=BLOECKE.map(([k,q,l,sc,r])=>[k,...ort(q,l),sc,r+dreh,.24*sc,.6]);G.add(...W.steinSatz(L,1));
 // eine schwarze Flaeche schliesst ab, noch bevor der Hang in den Gang ragt. Wer rennt, ist hindurch, ehe abgeblendet ist: darum mehrere hintereinander
 const p=[],ix2=[];for(let i=0;i<4;i++){for(const[q,y]of[[-2.2,-.8],[2.2,-.8],[-2.2,3],[2.2,3]]){const[x,z]=ort(q,TIEFE+i*.6);p.push(x,y0+y,z)}ix2.push(...[0,1,2,2,1,3].map(k=>k+i*4))}
 const d=new T.BufferGeometry;d.setAttribute('position',new T.Float32BufferAttribute(p,3));d.setIndex(ix2);d.computeBoundingSphere();
 const m=lagen(new T.Mesh(d,material({name:'dunkel',side:T.DoubleSide,v:`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,f:`varying vec3 vP;void main(){gl_FragColor=vec4(uPass>.5?vec3(1.):nebel(vec3(0.),vP),1.);}`})),0,3);G.add(m);
 K.D.add(G);
 for(const[q,l,r]of[[-3.1,.6,1.25],[3.2,.6,1.25],[-3.0,2.4,1.3],[3.1,2.4,1.3],[-4.9,.9,1.4],[4.9,1.0,1.4],[-3.7,-1.6,.45],[3.6,-1.7,.42],[-5.2,-1.9,.4],[5.6,-1,.6]]){const[x,z]=ort(q,l),s=[x,z,r];s.stamm='hoehle';W.sperren.push(s)}
 // wie weit steht (x,z) im Eingang (Meter hinter der Schwelle), sonst -1
 const drin=(x,z)=>{const l=(x-E.x)*E.rx+(z-E.z)*E.rz,q=Math.abs((z-E.z)*E.rx-(x-E.x)*E.rz);return q<1.9&&l>0&&l<6?l:-1};
 const[ax,az]=ort(0,-2.6);
 return{G,tief:drin,y:y0,aussen:{x:ax,z:az,yaw:dreh},zeige(c){G.visible=Math.hypot(c.x-E.x,c.z-E.z)<750}}}
