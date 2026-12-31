// Schmuck aus leichten Formen: Federn, Krallen-, Muschel-, Knochen- und Rangketten, Blumenkranz.
// Die Stuecke haengen an den Knochen der Figur und liegen auf der Oberflaeche des jeweiligen Modells (einmal je Modell vermessen).
import {T} from './kern.js';
import {ARTEN} from './tier.js';
import {Form,v3,zufall,teil} from './form.js';
const V=T.Vector3,PI=Math.PI;
const F={schnur:[.10,.062,.036],sehne:[.46,.36,.24],zahn:[.70,.62,.47],zahn2:[.60,.50,.34],kralle:[.050,.032,.022],muschel:[.74,.66,.55],perl:[.50,.41,.30],rabe:[.0085,.0085,.0115],feder:[.46,.42,.36],ocker:[.40,.10,.035],bein:[.68,.60,.46],blatt:[.075,.135,.030],stiel:[.10,.125,.040],weiss:[.86,.84,.76],gelb:[.80,.50,.06],lila:[.36,.20,.52],rosa:[.72,.28,.36]};

// ---------- Vermessung: vordere Brustflaeche und Kopfumriss ----------
const Z=.004,NX=60,NY=90,Y0=1.18,mass={};
function ecken(g,s,fn){const p=g.attributes.position.array;for(let i=0;i<g.attributes.position.count;i++)fn(p[i*4]*s,p[i*4+1]*s,p[i*4+2]*s,i)}
export function vermiss(modell){
 if(mass[modell])return mass[modell];
 const A=ARTEN[modell],s=A.s/32767,vorn=new Float32Array(NX*NY).fill(-9),kn=A.K.map(k=>k[0]),kopf=kn.indexOf('kopf');
 for(const t of['haut','mensch']){
  const g=A.teile[t][0],I=g.index.array,p=g.attributes.position.array,n=g.attributes.normal.array;
  for(let i=0;i<I.length;i+=3){
   const Q=[I[i],I[i+1],I[i+2]].map(k=>{const l=t==='haut'?p[k*4+3]/32767*A.fl*.55/127:0;return[p[k*4]*s+n[k*4]*l,p[k*4+1]*s+n[k*4+1]*l,p[k*4+2]*s+n[k*4+2]*l]});
   const[a,b,c]=Q,x0=Math.min(a[0],b[0],c[0]),x1=Math.max(a[0],b[0],c[0]),y0=Math.min(a[1],b[1],c[1]),y1=Math.max(a[1],b[1],c[1]);
   if(y1<Y0||y0>Y0+NY*Z||x1<-NX/2*Z||x0>NX/2*Z||Math.max(a[2],b[2],c[2])<0)continue;
   const de=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);
   if(Math.abs(de)<1e-12)continue;
   for(let j=Math.max(0,Math.ceil((y0-Y0)/Z));j<NY&&Y0+j*Z<=y1;j++)for(let k=Math.max(0,Math.ceil(x0/Z+NX/2));k<NX&&(k-NX/2)*Z<=x1;k++){
    const x=(k-NX/2)*Z,y=Y0+j*Z,u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/de,v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/de,w=1-u-v;
    if(u<-.01||v<-.01||w<-.01)continue;
    const z=u*a[2]+v*b[2]+w*c[2],q=j*NX+k;if(z>vorn[q])vorn[q]=z}}}
 // Kopfumriss: je Winkel und Hoehe der 85-Prozent-Abstand der Haar-, Fell- und Hautpunkte von der Kopfachse
 const NA=48,NH=20,H0=1.56,B=Array.from({length:NA*NH},()=>[]),k0=A.K[kopf],zk=.012;
 let oben=0;
 for(const t of['haut','haar','mensch']){const g=A.teile[t]?.[0];if(!g)continue;const si=g.attributes.skinIndex.array,sw=g.attributes.skinWeight.array;
  ecken(g,s,(x,y,z,i)=>{let w=0;for(let q=0;q<4;q++)if(si[i*4+q]===kopf)w+=sw[i*4+q];if(w<150)return;
   const h=Math.floor((y-H0)/.012);oben=Math.max(oben,y);if(h<0||h>=NH)return;
   const a=Math.floor((Math.atan2(x,z-zk)/(2*PI)+1)*NA)%NA;B[h*NA+a].push(Math.hypot(x,z-zk))})}
 const R=B.map(l=>{if(l.length<4)return 0;l.sort((a,b)=>a-b);return l[Math.floor(l.length*.85)]});
 // Hoehe der Augen: der glaenzende Teil der harten Stuecke
 let auge=0,ka=0;{const g=A.teile.hart?.find(g=>g),c=g?.attributes.farbe,q=g?.attributes.position;for(let i=0;i<(c?.count||0);i++){const w=c.getW(i);if(w>.9&&w<.93){auge+=q.getY(i)*A.s;ka++}}}
 return mass[modell]={vorn,R,NA,NH,H0,zk,oben,auge:ka?auge/ka:1.64,kopfA:new V(...k0[2]),brustA:new V(...A.K[kn.indexOf('brust')][2])}}
// Tiefe der Brustflaeche an (x,y); r: Umkreis, ueber den die Schnur gespannt liegt
function vornZ(M,x,y,r=2){let z=-9;const k=Math.round(x/Z+NX/2),j=Math.round((y-Y0)/Z);for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++){const c=k+a,d=j+b;if(c>=0&&c<NX&&d>=0&&d<NY)z=Math.max(z,M.vorn[d*NX+c]-(a*a+b*b)*.0004)}return z<-1?.09:z}
function kopfR(M,a,y){const q=((a/(2*PI)+2)%1)*M.NA,h=Math.max(0,Math.min(M.NH-1.001,(y-M.H0)/.012-.5)),i=Math.floor(q),j=Math.floor(h),f=q-i,g=h-j,w=(i,j)=>M.R[Math.min(M.NH-1,j)*M.NA+i%M.NA]||.085;return(w(i,j)*(1-f)+w(i+1,j)*f)*(1-g)+(w(i,j+1)*(1-f)+w(i+1,j+1)*f)*g}

// ---------- Ketten: Schnur im Bogen von Kragen zu Kragen ----------
// tief: Hoehe des tiefsten Punkts, breit: halbe Breite oben, hoch: Hoehe am Kragen
function schnur(f,M,{tief,breit=.076,hoch=1.462,dick=.0021,ab=.003,farbe=F.schnur}){
 const P=[],n=26;
 for(let i=0;i<=n;i++){const t=i/n*2-1,x=breit*Math.sin(t*PI/2*.96)/Math.sin(PI/2*.96),y=tief+(hoch-tief)*Math.pow(Math.abs(x/breit),2.1);P.push(v3(x,y,0))}
 for(const p of P)p.z=vornZ(M,p.x,p.y)+ab;
 for(let r=0;r<3;r++){const z=P.map(p=>p.z);for(let i=1;i<n;i++)P[i].z=Math.max(z[i]-.001,(z[i-1]+z[i]*2+z[i+1])/4)}
 f.rohr(P,dick,farbe,4,{seg:6,sub:2,deckel:0});
 const K=new T.CatmullRomCurve3(P,false,'centripetal');
 return{K,L:K.getLength(),an:s=>{const u=Math.max(0,Math.min(1,.5+s/K.getLength()));return{p:K.getPointAt(u),t:K.getTangentAt(u)}}}}
// Haengerichtung: nach unten, leicht mit der Schnur gedreht, vorn an der Brust entlang
function haeng(M,p,t,l){const d=v3(t.y*.55*Math.sign(t.x||1),-1,0).normalize(),q=p.clone().addScaledVector(d,l);const z=Math.max(vornZ(M,q.x,q.y,1)+.004,p.z-l*.55);return v3(d.x*l,d.y*l,z-p.z+.001).normalize()}
function perle(f,p,t,r,c,l=1.1){f.rohr([p.clone().addScaledVector(t,-r*l),p.clone().addScaledVector(t,-r*l*.4),p.clone().addScaledVector(t,r*l*.4),p.clone().addScaledVector(t,r*l)],[r*.62,r,r,r*.62],c,2,{seg:8,sub:2})}
// Raubtierzahn: dunklere Wurzel und glatte helle Spitze als zwei Teile (rohr kennt nur eine Farbe)
function zahn(f,p,d,n,l,b){
 const s=v3().crossVectors(d,n).normalize(),o=p.clone().addScaledVector(d,-l*.10),q=t=>o.clone().addScaledVector(d,t*l).addScaledVector(s,l*.15*t*t).addScaledVector(n,l*.05*Math.sin(t*PI));
 f.rohr([0,.15,.32,.47].map(q),[b*.36,b*.50,b*.54,b*.50],F.zahn2,2,{seg:9,sub:3,flach:.74});
 f.rohr([.45,.62,.80,.93,1].map(q),[b*.51,b*.42,b*.25,b*.11,b*.02],F.zahn,2,{seg:9,sub:3,flach:.74});
 f.wickel(p.clone().addScaledVector(s,-b*.1).addScaledVector(d,-.002),p.clone().addScaledVector(d,.004),b*.50,2,.0009,F.sehne)}
function kralle(f,p,d,n,l,b){
 const s=v3().crossVectors(d,n).normalize(),q=t=>p.clone().addScaledVector(d,l*(t*.98-.08)).addScaledVector(s,l*.30*t*t-l*.05*t).addScaledVector(n,l*.10*Math.sin(t*PI));
 f.rohr([0,.12,.3,.5,.7,.87,1].map(q),[b*.40,b*.52,b*.50,b*.41,b*.28,b*.14,b*.02],F.kralle,2,{seg:9,sub:3,flach:.60});
 f.wickel(q(.03),q(.16),b*.50,3,.0011,F.sehne)}
function muschel(f,p,d,n,r,c){
 // gerippte Herzmuschel, gewoelbt, Wirbel oben an der Schnur
 const s=v3().crossVectors(d,n).normalize();
 f.platte((u,v)=>{const a=(u-.5)*2.5,k=Math.pow(v,.8),ri=1+.035*Math.cos(u*PI*18)*v;return p.clone().addScaledVector(d,r*(.12+k*(.55+.62*Math.cos(a*.86)))*ri-r*.12).addScaledVector(s,r*k*Math.sin(a*.92)*.92*ri).addScaledVector(n,r*(.36*Math.sin(Math.min(1,v*1.05)*PI*.86+.1)*Math.cos(a*.7)+.03*Math.cos(u*PI*18)*v))},36,7,(u,v)=>{const g=.80+.20*Math.cos(u*PI*18)-(.16*Math.max(0,Math.sin(v*19)));return[c[0]*g,c[1]*g*(1-.10*(1-v)),c[2]*g*(1-.22*(1-v))]},2)}
const vor=(M,p)=>{const e=.012;return v3(-(vornZ(M,p.x+e,p.y,1)-vornZ(M,p.x-e,p.y,1))/(2*e),-(vornZ(M,p.x,p.y+e,1)-vornZ(M,p.x,p.y-e,1))/(2*e),1).normalize()};

const KETTEN={
 // Rang im Clan: 0 nur Schnur mit einer Holzperle, 1-6 Zaehne
 rang(f,M,{n=0}){const S=schnur(f,M,{tief:1.318});const ab=.0185,L=(n-1)/2;
  for(let i=0;i<n;i++){const s=(i-L)*ab,{p,t}=S.an(s),mitte=1-Math.abs(i-L)/4,d=haeng(M,p,t,.035);zahn(f,p,d,vor(M,p),.030+.013*mitte,.0125+.003*mitte)}
  const rand=n?(L+.62)*ab:.012;for(const g of[-1,1])for(let i=0;i<3;i++){const{p,t}=S.an(g*(rand+i*.0105));perle(f,p,t,i===1?.0042:.0036,i===1?F.ocker:F.perl)}
  if(!n){const{p,t}=S.an(0);perle(f,p,t,.0065,F.bein,1.3)}},
 krallen(f,M,{n=7}={}){const S=schnur(f,M,{tief:1.292,dick:.0026,breit:.080});const L=(n-1)/2;
  for(let i=0;i<n;i++){const s=(i-L)*.0215,{p,t}=S.an(s),d=haeng(M,p,t,.055);kralle(f,p,d,vor(M,p),.058-.0035*Math.abs(i-L),.0165);if(i<n-1){const q=S.an(s+.01075);perle(f,q.p,q.t,.0046,i%2?F.bein:F.ocker)}}
  for(const g of[-1,1])for(let i=0;i<3;i++){const q=S.an(g*((L+.5)*.0215+i*.0125));perle(f,q.p,q.t,.0044,i%2?F.ocker:F.bein)}},
 muscheln(f,M,{n=9}={}){const S=schnur(f,M,{tief:1.306,dick:.0018,farbe:F.sehne}),L=(n-1)/2,R=zufall(31);
  for(let i=0;i<n;i++){const s=(i-L)*.0185,{p,t}=S.an(s),d=haeng(M,p,t,.02),h=.88+R()*.2;muschel(f,p.clone().addScaledVector(vor(M,p),.0015),d,vor(M,p),(.0145-.0008*Math.abs(i-L))*(.94+.12*R()),F.muschel.map((c,k)=>c*h*(k===2?.9+.15*R():1)))}
  for(let i=-24;i<=24;i++){if(Math.abs(i)<L*2.7)continue;const{p,t}=S.an(i*.0068);perle(f,p,t,.0026,F.bein,.9)}},
 knochen(f,M){const S=schnur(f,M,{tief:1.300,dick:.0017,farbe:F.sehne});
  // Roehrenperlen aus Vogelknochen, in der Mitte eine geritzte Scheibe
  for(const g of[-1,1])for(let i=0;i<7;i++){const a=S.an(g*(.0215+i*.0185-.0072)),b=S.an(g*(.0215+i*.0185+.0072)),r=.0040-.0001*i;f.rohr([a.p,a.p.clone().lerp(b.p,.5),b.p],[r*1.08,r*.86,r*1.08],i%3===2?F.ocker:F.bein,2,{seg:9,sub:3})}
  const{p,t}=S.an(0),n=vor(M,p),d=haeng(M,p,t,.04),s=v3().crossVectors(d,n).normalize(),o=p.clone().addScaledVector(d,.0235).addScaledVector(n,.002),r=.0195;
  for(const g of[-1,1])f.platte((u,v)=>{const a=u*2*PI*g,q=v*r;return o.clone().addScaledVector(d,Math.cos(a)*q).addScaledVector(s,Math.sin(a)*q).addScaledVector(n,g*(.0024-.0014*v*v))},28,4,(u,v)=>{const k=(v>.70&&v<.80)||(v>.86&&Math.cos(u*2*PI*14)>.55)||(v<.3&&v>.2);return F.bein.map(c=>c*(k?.28:1))},2);
  f.wickel(p.clone().addScaledVector(d,-.003).addScaledVector(n,-.001),p.clone().addScaledVector(d,.006),.0032,3,.0009,F.sehne)}};

// ---------- Kopfschmuck ----------
function federForm(f,o,d,n,l,b,c){
 // gewoelbte Fahne mit Kiel und einzelnen Kerben; liegt fast flach, Vorderseite n
 const s=v3().crossVectors(d,n).normalize(),R=zufall(Math.round((o.x+o.y*3+o.z*7)*9999)),kerb=[.35+.2*R(),.66+.15*R()];
 const mitte=t=>o.clone().addScaledVector(d,t*l).addScaledVector(n,-l*.16*t*t).addScaledVector(s,l*.05*t*t);
 const breit=t=>b*Math.pow(Math.sin(PI*Math.min(1,Math.max(0,(t-.12)/.88)*.90+.07)),.60)*(t<.12?0:1);
 for(const g of[-1,1])f.platte((u,v)=>{const w=breit(v)*(g>0?1:.62),k=kerb.some((q,i)=>(i%2?1:-1)===g&&Math.abs(v-q-u*.05)<.012)?1-u*.9:1;return mitte(v+u*.045).addScaledVector(s,g*w*u*k).addScaledVector(n,-b*.42*u*u+.0006)},5,30,(u,v)=>{const z=.72+.42*(.5+.5*Math.sin((v-u*.10)*230+g));return c.map(q=>q*z)},1);
 f.rohr([0,.3,.6,.96].map(t=>mitte(t).addScaledVector(n,.0008)),[b*.10,b*.085,b*.055,b*.015],c[0]<.1?[.06,.055,.05]:F.sehne,2,{seg:6,sub:3})}
// Punkt auf dem Kopfumriss: Winkel a (0 vorn, + links), Hoehe y
const amKopf=(M,a,y,ab=0)=>{const r=kopfR(M,a,y)+ab;return v3(Math.sin(a)*r,y,M.zk+Math.cos(a)*r)};
const KOPF={
 rabenfedern(f,M,{n=3,h=1.705,gross=1}={}){const R=zufall(77);
  // am Hinterkopf links eingebunden, nach hinten oben gefaechert
  const a0=2.02,o=amKopf(M,a0,h-.02,-.012),aus=v3(Math.sin(a0),0,Math.cos(a0));
  for(let i=0;i<n;i++){const w=(i-(n-1)/2)*.36,d=v3(aus.x*.34+.02,.80-.34*Math.abs(w)-.1*i,aus.z*.55-.42+w*-.9).normalize(),nn=aus.clone().addScaledVector(d,-aus.dot(d)).normalize();federForm(f,o.clone().add(v3(0,i*.004,-i*.007)),d,nn,(.150+.022*R())*gross*(i===1||n===1?1.12:1),.0150*gross,F.rabe)}
  const u=v3(aus.x*.3,.8,-.45).normalize();f.wickel(o.clone().addScaledVector(u,.004),o.clone().addScaledVector(u,.022),.0072,6,.0015,F.ocker);perle(f,o.clone().addScaledVector(u,.026),u,.0062,F.bein)},
 haengefeder(f,M){const a0=1.62,o=amKopf(M,a0,1.612,.003),aus=v3(Math.sin(a0),0,Math.cos(a0));f.rohr([o,o.clone().add(v3(.002,-.03,.002))],.0011,F.sehne,4,{seg:5});perle(f,o.clone().add(v3(.002,-.032,.002)),v3(0,1,0),.0040,F.ocker);federForm(f,o.clone().add(v3(.003,-.034,.002)),v3(.05,-1,.02).normalize(),aus,.085,.0095,F.rabe)},
 kranz(f,M){const h0=1.700,R=zufall(5),ring=a=>amKopf(M,a,h0+.012*Math.cos(a)*-1,.004),N=40;
  for(let k=0;k<3;k++){const P=[];for(let i=0;i<=N;i++){const a=i/N*2*PI,p=ring(a),w=a*9+k*2.09;P.push(p.add(v3(Math.sin(a)*Math.cos(w)*.0045,Math.sin(w)*.0055,Math.cos(a)*Math.cos(w)*.0045)))}f.rohr(P,.0022,F.stiel.map(c=>c*(.8+.3*k/2)),1,{seg:5,sub:1,deckel:0})}
  const blatt=(o,d,n,l)=>{const s=v3().crossVectors(d,n).normalize();f.platte((u,v)=>{const w=l*.26*Math.sin(PI*Math.pow(v,.8));return o.clone().addScaledVector(d,v*l).addScaledVector(s,(u-.5)*2*w).addScaledVector(n,l*(.18*Math.sin(v*2.4)+.10*Math.abs(u-.5)*2*Math.sin(v*PI)))},4,6,(u,v)=>F.blatt.map(c=>c*(.75+.5*v)*(Math.abs(u-.5)<.1?1.25:1)),1)};
  const bluete=(o,n,r,c,k)=>{const x=v3(0,1,0).addScaledVector(n,-n.y).normalize(),y=v3().crossVectors(n,x);for(let i=0;i<k;i++){const a=i/k*2*PI+R()*.2,d=x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y,Math.sin(a)),s=v3().crossVectors(d,n).normalize();f.platte((u,v)=>{const w=r*.40*Math.pow(Math.sin(PI*Math.min(1,v*.80+.12)),.8);return o.clone().addScaledVector(d,r*(.10+v*.92)).addScaledVector(s,(u-.5)*2*w).addScaledVector(n,r*(.30*v*v+.10*Math.pow(Math.abs(u-.5)*2,2)+.05))},4,5,(u,v)=>c.map((q,j)=>q*(.70+.30*v)*(j===1&&v<.25?.8:1)),1)}
   f.platte((u,v)=>{const a=u*2*PI,q=v*r*.27;return o.clone().addScaledVector(x,Math.cos(a)*q).addScaledVector(y,Math.sin(a)*q).addScaledVector(n,r*(.22-.14*v*v))},10,3,c===F.gelb?[.35,.18,.03]:F.gelb,1)};
  const B=17,FA=[F.weiss,F.gelb,F.weiss,F.lila,F.weiss,F.rosa];
  for(let i=0;i<B;i++){const a=(i+.25*R())/B*2*PI,n=v3(Math.sin(a),.30+.25*R(),Math.cos(a)).normalize(),o=ring(a).addScaledVector(n,.005);o.y+=(R()-.5)*.008;const t=v3(Math.cos(a),0,-Math.sin(a));
   for(const g of[-1,1])blatt(o.clone().addScaledVector(n,-.004),t.clone().multiplyScalar(g).add(v3(0,(R()-.4)*1.1,0)).addScaledVector(n,.35).normalize(),n,.019+.007*R());
   bluete(o,n,.0120+.0040*R(),FA[i%FA.length],i%3===1?6:5)}},
 strohhut(f,M){const h1=Math.min(1.745,M.oben-.012),h0=Math.min(1.692,h1-.044),ST=[.42,.31,.145],c=(u,v,n)=>{const g=.70+.30*Math.abs(Math.sin(v*n))+.16*Math.sin(u*2*PI*46+Math.floor(v*n/PI)*1.7);return ST.map((q,i)=>q*g*(1-.08*i*Math.sin(u*31)))};
  f.platte((u,v)=>kuppe(M,u*2*PI,v,h0,h1,.014),48,18,(u,v)=>c(u,v,40),1);
  // Krempe: vom Kopfrand nach aussen, vorn und hinten etwas tiefer, leicht gewellt
  const K=(u,v)=>{const a=u*2*PI,p=amKopf(M,a,h0+.004,.013),r=v*.118*(1+.05*Math.cos(a*2));return v3(p.x+Math.sin(a)*r,p.y-.030*v*v-.010*v*Math.cos(a*2)+.004*Math.sin(a*5+1)*v,p.z+Math.cos(a)*r)};
  f.platte(K,72,12,(u,v)=>c(u,v,30),1);const R=[];for(let i=0;i<=72;i++)R.push(K(i/72,1));f.rohr(R,.0034,ST.map(q=>q*.8),1,{seg:6,sub:1,deckel:0});
  const B=[];for(let i=0;i<=40;i++)B.push(amKopf(M,i/40*2*PI,h0+.012,.017));f.rohr(B,.0060,F.ocker,2,{seg:6,sub:1,deckel:0,flach:.6})},
 krallenspange(f,M){const a0=1.75,o=amKopf(M,a0,1.655,.001),aus=v3(Math.sin(a0),0,Math.cos(a0));perle(f,o.clone().add(v3(0,.006,0)),v3(0,1,0),.005,F.ocker);kralle(f,o,v3(0,-1,0),aus,.040,.0115)},
 muschelspange(f,M){const a0=1.70,R=zufall(3);for(let i=0;i<3;i++){const o=amKopf(M,a0,1.668-i*.021,.003),aus=v3(Math.sin(a0),0,Math.cos(a0));muschel(f,o,v3(0,-1,0),aus,.0125-.001*i,F.muschel.map(c=>c*(.9+.15*R())))}}};
export const SCHMUCK={...Object.fromEntries(Object.keys(KETTEN).map(k=>[k,'brust'])),...Object.fromEntries(Object.keys(KOPF).map(k=>[k,'kopf']))};

const fertig=new Map;
function geo(modell,ort,L){const schl=modell+ort+JSON.stringify(L);let g=fertig.get(schl);if(!g){const M=vermiss(modell),f=new Form;for(const[n,o]of L)(KETTEN[n]||KOPF[n])(f,M,o||{});g=f.geo();const a=ort==='kopf'?M.kopfA:M.brustA;g.translate(-a.x,-a.y,-a.z);fertig.set(schl,g)}return g}
// legt Schmuck an: L=[['krallen',{n:7}],'kranz',...]; ersetzt den bisherigen
export function schmuecke(t,modell,mat,L=[]){
 for(const m of t.schmuck||[])m.parent?.remove(m);
 t.schmuck=[];
 const nach={brust:[],kopf:[]};
 for(const e of L){const[n,o]=Array.isArray(e)?e:[e];nach[SCHMUCK[n]].push([n,o])}
 for(const ort in nach)if(nach[ort].length){const m=teil(geo(modell,ort,nach[ort]),mat);m.name='schmuck';t.B[ort].add(m);t.schmuck.push(m)}
 return t.schmuck}
// loses Stueck fuer Geschenke, Regal und Hand: um den eigenen Mittelpunkt, Groesse wie am Koerper
export function schmuckTeil(name,mat,o){const g=geo('jaegerin','lose',[[name,o]]);g.computeBoundingBox();const c=g.boundingBox.getCenter(new V);const h=g.clone();h.translate(-c.x,-c.y,-c.z);return teil(h,mat)}

// ---------- Ruestung an der Figur (V7): Brustplatte und Kappe aus Leder oder Knochen ----------
const LE=[.235,.145,.085],LE2=[.15,.088,.05],KN=[.66,.58,.43],KN2=[.54,.45,.31];
// Brustflaeche geglaettet, damit die Platte nicht in jede Falte faellt
const glatt=(M,x,y)=>{let z=0,n=0;for(const a of[-.02,0,.02])for(const b of[-.018,0,.018]){z+=vornZ(M,x+a,y+b,3);n++}return Math.max(z/n,vornZ(M,x,y,3)-.004)};
const riemen=(f,M,ab)=>{for(const g of[-1,1]){const P=[];for(let i=0;i<=6;i++){const t=i/6,x=g*(.082-.012*t),y=1.40+.075*t;P.push(v3(x,y,glatt(M,x,Math.min(1.50,y))+ab))}f.rohr(P,.0075,LE2,2,{seg:7,sub:2,flach:.45})}};
const PANZER={
 leder(f,M){
  const F_=(u,v)=>{const x=(u-.5)*.232*(1-.10*v),y=1.418-v*(.225+.014*Math.cos((u-.5)*PI*2));return v3(x,y,glatt(M,x,Math.max(1.185,y))+.013-.010*Math.pow(Math.abs(u-.5)*2,4))};
  f.platte(F_,22,18,(u,v)=>{const g=.86+.16*Math.sin(u*31+v*17)*Math.sin(v*23)-.22*Math.pow(Math.abs(u-.5)*2,6);return LE.map(c=>c*g)},2);
  const rand=[];for(let i=0;i<=24;i++)rand.push(F_(i/24,1).add(v3(0,0,.002)));f.rohr(rand,.0042,LE2,2,{seg:6,sub:1});
  for(const u of[.02,.98]){const P=[];for(let i=0;i<=10;i++)P.push(F_(u,i/10).add(v3(0,0,.002)));f.rohr(P,.0036,LE2,2,{seg:6,sub:1})}
  // zweite Lage mit Naht
  for(const v0 of[.36,.70]){const P=[];for(let i=0;i<=20;i++)P.push(F_(i/20,v0).add(v3(0,0,.003)));f.rohr(P,.0040,LE2,2,{seg:6,sub:1,flach:.6});for(let i=1;i<14;i++)f.wickel(F_(i/14,v0-.016).add(v3(0,0,.003)),F_(i/14,v0+.016).add(v3(0,0,.003)),.0022,1,.0009,F.sehne)}
  riemen(f,M,.012)},
 knochen(f,M){
  const R=zufall(17);
  for(let i=0;i<12;i++){const y=1.402-i*.0182;for(const g of[-1,1]){const P=[],n=5,x1=.101-.0012*i;for(let k=0;k<=n;k++){const x=g*(.007+(x1-.007)*k/n);P.push(v3(x,y+(R()-.5)*.0012,glatt(M,x,Math.max(1.185,y))+.0125))}
    const c=(i+(g>0?1:0))%3?KN:KN2,h=.9+R()*.18;f.rohr(P,[.0052,.0071,.0076,.0076,.0070,.0050],c.map(q=>q*h),1,{seg:8,sub:2})}
   if(i<11)perle(f,v3(0,y-.009,glatt(M,0,Math.max(1.185,y))+.013),v3(1,0,0),.0052,i%2?F.ocker:F.perl)}
  for(const x of[-.1045,-.054,.054,.1045]){const P=[];for(let i=0;i<=8;i++){const y=1.414-i*.0268;P.push(v3(x*(1-.012*i),y,glatt(M,x,Math.max(1.185,y))+.0185-(Math.abs(x)>.1?.007:0)))}f.rohr(P,.0044,LE2,2,{seg:6,sub:2,flach:.6})}
  riemen(f,M,.011)}};
const kuppe=(M,a,v,h0,h1,ab)=>{// v 0..1: vom Rand bis zum Scheitel
 const k=.52;if(v<k)return amKopf(M,a,h0+(h1-h0)*v/k,ab);
 const p=amKopf(M,a,h1,ab),t=(v-k)/(1-k),w=t*PI/2,o=M.oben+.012;return v3(p.x*Math.cos(w),h1+(o-h1)*Math.sin(w),M.zk+(p.z-M.zk)*Math.cos(w))};
// Rand und Kuppel richten sich nach dem Scheitel des Kopfs: Frauen und Alte sind bis zu 5 cm niedriger
const kappenmass=(M,h0,h1)=>{const o=Math.min(h1,M.oben-.032);return[Math.min(h0,o-.062),o]};
const KAPPE={
 leder(f,M){const[h0,h1]=kappenmass(M,1.652,1.728),K=(a,v,ab=.013)=>kuppe(M,a,v,h0+.014*Math.max(0,Math.cos(a)),h1,ab);
  f.platte((u,v)=>K(u*2*PI,v),40,14,(u,v)=>{const g=.84+.14*Math.sin(u*44)*Math.sin(v*19)+.10*v;return LE.map(c=>c*g)},2);
  const N=36,ring=[];for(let i=0;i<=N;i++)ring.push(K(i/N*2*PI,.02,.016));f.rohr(ring,.0052,LE2,2,{seg:6,sub:1,deckel:0});
  for(const a of[0,PI/2,PI,PI*1.5]){const P=[];for(let i=0;i<=9;i++)P.push(K(a+.35,.05+i/9*.95,.016));f.rohr(P,.0030,F.sehne,4,{seg:5,sub:1})}},
 knochen(f,M){const[h0,h1]=kappenmass(M,1.650,1.730),R=zufall(23),K=(a,v,ab)=>kuppe(M,a,v,h0+.012*Math.max(0,Math.cos(a)),h1,ab);
  f.platte((u,v)=>K(u*2*PI,v,.012),40,14,(u,v)=>LE2.map(c=>c*(.8+.2*Math.sin(u*40))),2);
  // zwei Reihen Zahnplatten wie auf einem Eberzahnhelm
  for(const[v0,v1,n,r]of[[.02,.44,24,.0098],[.47,.93,16,.0100]])for(let i=0;i<n;i++){const a=(i+.5*(v0>.4))/n*2*PI,s=(v0>.4?-1:1)*.10,P=[0,.33,.67,1].map(t=>K(a+s*Math.sin(t*PI)*.6,v0+(v1-v0)*t,.0165)),h=.88+R()*.2;f.rohr(P,[r*.55,r,r*.88,r*.34],(i%4?KN:KN2).map(c=>c*h),1,{seg:8,sub:3,flach:.62})}
  const N=36;for(const[v,ab]of[[.0,.017],[.455,.019]]){const P=[];for(let i=0;i<=N;i++)P.push(K(i/N*2*PI,v,ab));f.rohr(P,.0044,LE2,2,{seg:6,sub:1,deckel:0})}
  const o=K(0,1,.012);kralle(f,o.clone().add(v3(0,.006,0)),v3(0,1,0),v3(0,0,1),.05,.016)}};
// fuer die Trachten (tracht.js)
export{F as SCHMUCKFARBE,perle,zahn,kralle,muschel,federForm,amKopf,kuppe,kappenmass,KAPPE};
const ruest=new Map;
// stoff: 'leder' | 'knochen' | null oder je Ort {brust,kopf}; ersetzt die bisherige Ruestung der Figur. Der uebrige Schmuck bleibt
export function ruestSchmuck(t,stoff,mat){
 for(const m of t.ruest||[]){m.parent?.remove(m);const i=t.schmuck?.indexOf(m)??-1;if(i>=0)t.schmuck.splice(i,1)}
 // Kranz und Kopffedern stecken nicht durch die Kappe: abgenommen, solange sie getragen wird
 if(t.unterKappe){if(t.schmuck?.includes(t.unterKappe))t.B.kopf.add(t.unterKappe);t.unterKappe=null}
 t.ruest=[];const modell=t.bild?.modell||t.A.name;
 if(!stoff||!t.B?.brust||!t.B.kopf||!ARTEN[modell]?.teile)return;
 for(const[ort,bau]of[['brust',PANZER],['kopf',KAPPE]]){
  const st=typeof stoff==='object'?stoff[ort]:stoff;if(!st)continue;const k=modell+ort+st;let g=ruest.get(k);
  if(!g){const M=vermiss(modell),f=new Form;bau[st](f,M);g=f.geo();const a=ort==='kopf'?M.kopfA:M.brustA;g.translate(-a.x,-a.y,-a.z);ruest.set(k,g)}
  const m=teil(g,mat);m.name='ruestung';t.B[ort].add(m);if(ort==='kopf'){const k=t.schmuck?.find(q=>q.name==='schmuck'&&q.parent===t.B.kopf);if(k){t.B.kopf.remove(k);t.unterKappe=k}}t.ruest.push(m);(t.schmuck??=[]).push(m)}}

// ---------- Armschiene fuer die Ich-Ansicht: legt sich um den Unterarm eines Glieds (tier.js) ----------
// Raum des Unterarmknochens; Umfang wird am Netz gemessen
function unterarm(h){
 const m=h.M.find(x=>x.geometry?.attributes?.skinIndex)||h.M[0],g=m.geometry,p=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,s=(m.material.uniforms.uGr?.value||1)/32767,N=10,B=Array.from({length:N},()=>[]);
 const q=new V;let lang=0;const X=[];
 for(let i=0;i<p.count;i++){let w=0;for(let k=0;k<4;k++)if(si.array[i*si.itemSize+k]===1)w+=sw.array[i*sw.itemSize+k];if(w<120)continue;q.set(p.array[i*4]*s,p.array[i*4+1]*s,p.array[i*4+2]*s).sub(h.hg);const l=q.dot(h.ri);if(l<0)continue;lang=Math.max(lang,l);X.push([l,q.clone().addScaledVector(h.ri,-l)])}
 for(const[l,v]of X)B[Math.min(N-1,Math.floor(l/lang*N))].push(v);
 const mitte=[],r=[];for(const L of B){const c=new V;if(!L.length){mitte.push(mitte.at(-1)||c);r.push(r.at(-1)||.04);continue}
  const mm=[new V(9,9,9),new V(-9,-9,-9)];for(const v of L){mm[0].min(v);mm[1].max(v)}c.addVectors(mm[0],mm[1]).multiplyScalar(.5);mitte.push(c);const d=L.map(v=>v.distanceTo(c)).sort((a,b)=>a-b);r.push(d[Math.floor(d.length*.9)])}
 return{lang,mitte,r,N}}
export function schienenForm(stoff,h){
 const f=new Form,U_=unterarm(h),x=v3(0,1,0).addScaledVector(h.ri,-h.ri.y);if(x.lengthSq()<.01)x.set(1,0,0).addScaledVector(h.ri,-h.ri.x);x.normalize();const y=v3().crossVectors(h.ri,x).normalize();
 const an=(t,a,ab)=>{const k=Math.min(U_.N-1.001,Math.max(0,t*U_.N-.5)),i=Math.floor(k),g=k-i,c=U_.mitte[i].clone().lerp(U_.mitte[i+1],g),r=U_.r[i]*(1-g)+U_.r[i+1]*g+ab;return c.addScaledVector(h.ri,t*U_.lang).addScaledVector(x,Math.cos(a)*r).addScaledVector(y,Math.sin(a)*r)};
 const t0=.115,t1=.41,ton=stoff==='fell'?[.34,.27,.19]:LE;
 f.platte((u,v)=>an(t0+(t1-t0)*v,u*2*PI,.004+(stoff==='fell'?.006*(.5+.5*Math.sin(u*90)*Math.sin(v*60)):0)),40,18,(u,v)=>ton.map(c=>c*(.84+.16*Math.sin(u*37+v*9)*Math.sin(v*26))),2);
 for(const t of[t0,t1]){const P=[];for(let i=0;i<=28;i++)P.push(an(t,i/28*2*PI,.005));f.rohr(P,.0034,stoff==='fell'?[.42,.35,.26]:LE2,2,{seg:6,sub:1,deckel:0})}
 // Schnuerung
 for(const t of stoff==='knochen'?[.175,.35]:[.165,.215,.265,.315,.365]){const P=[];for(let i=0;i<=28;i++)P.push(an(t+.012*Math.sin(i/28*2*PI),i/28*2*PI,.0065+(stoff==='knochen'?.007:0)));f.rohr(P,.0019,F.sehne,4,{seg:5,sub:1,deckel:0})}
 if(stoff==='knochen'){const R=zufall(9),n=11;for(let i=0;i<n;i++){const a=i/n*2*PI,h_=.9+R()*.18,P=[0,.33,.67,1].map(q=>an(t0+.02+(t1-t0-.04)*q,a,.0085));f.rohr(P,[.0048,.0064,.0062,.0046],(i%3?KN:KN2).map(c=>c*h_),1,{seg:8,sub:3,flach:.8})}}
 return f}
