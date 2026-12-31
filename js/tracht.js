// Trachten (V13, zwei weitere seit V16): Gewaender neben der gewohnten Jaegertracht. Fell, Stoff und Flecken macht der Shader (tier.js, uTracht);
// hier stehen die gemeinsame Farbtafel, die Vorschlaege je Tracht und die festen Teile an den Knochen: Rippenpanzer, Geweih, Federkragen, Hauer, Laub.
// Trachten aendern nur das Aussehen, keine Werte.
import {T} from './kern.js';
import {ARTEN} from './tier.js';
import {Form,v3,zufall,teil} from './form.js';import {NEUFARBEN} from './frei.js';
import {SCHMUCKFARBE as F,perle,zahn,kralle,muschel,federForm,amKopf,kuppe,kappenmass,KAPPE,vermiss} from './schmuck.js';
const V=T.Vector3,PI=Math.PI,mi=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
export const TRACHTEN=['jaeger','winter','sommer','tarnung','knochen','schamane','haeuptling','wueste','eis'];
// welcher Stoff im Schattierer (tier.js, uTracht) dazu gehoert: Wueste glattes Leder wie die Ruestung, Eis Fell wie der Wintermantel
export const STOFF=[0,1,2,3,4,5,6,4,1];

// ---------- Farben: eine Tafel fuer jedes Teil (linear) ----------
// Nur Toene, die sich mit Pflanzen, Erden, Russ und Kreide faerben lassen: gedeckt, nichts Leuchtendes
export const TAFEL=[[.020,.018,.018],[.060,.056,.054],[.150,.142,.132],[.320,.300,.270],[.620,.570,.470],[.400,.310,.195],[.300,.170,.058],[.420,.270,.075],[.330,.135,.042],[.210,.072,.030],[.190,.032,.020],[.095,.020,.020],
 [.300,.140,.115],[.120,.028,.045],[.070,.038,.070],[.190,.150,.190],[.022,.028,.048],[.040,.070,.125],[.125,.175,.215],[.050,.115,.105],[.022,.045,.026],[.070,.078,.028],[.125,.150,.055],[.100,.053,.028],
 // V16: Heu, Flechte, Torf, Rost, Schiefer, Birke, Schlehe, Bernstein
 ...NEUFARBEN];
// Grundton des Stoffs im Modell: durch ihn wird geteilt, damit die Tafelfarbe herauskommt
export const GRUND={weste:[.62,.62,.62],leder:[.17,.135,.11],hose:[.17,.135,.11],schuh:[.17,.135,.11],pelz:[.46,.40,.32],musterfarbe:[1,1,1]};
export const tafel=k=>TAFEL.map(c=>c.map((x,i)=>x/GRUND[k][i]));
// Farbnummern: n>=0 aus der Tafel (wird in gestalt.js hinter die alten Farben gezaehlt)
export const VORSCHLAG={
 winter:{schnitt:1,weste:4,leder:23,hose:1,schuh:23,pelz:4,musterfarbe:9,kopf:1},
 sommer:{schnitt:0,weste:19,leder:4,hose:5,schuh:23,pelz:4,musterfarbe:8,schmuck:'strohhut'},
 tarnung:{schnitt:0,weste:21,leder:5,hose:21,schuh:23,pelz:5,musterfarbe:20,kopf:1},
 knochen:{schnitt:0,weste:1,leder:1,hose:0,schuh:23,pelz:2,musterfarbe:10},
 schamane:{schnitt:0,weste:16,leder:23,hose:23,schuh:0,pelz:3,musterfarbe:6,muster:5},
 haeuptling:{schnitt:0,weste:11,leder:5,hose:23,schuh:0,pelz:1,musterfarbe:7,muster:4},
 wueste:{schnitt:0,weste:5,leder:5,hose:23,schuh:26,pelz:5,musterfarbe:27},
 eis:{schnitt:1,weste:29,leder:26,hose:26,schuh:26,pelz:4,musterfarbe:28,kopf:1}};
// was die Tracht selbst mitbringt, steht nicht zur Wahl
export const EIGEN={knochen:['schmuck','kette'],schamane:['schmuck','kette'],haeuptling:['schmuck','kette'],wueste:['schmuck','kette'],eis:['schmuck','kette']};

// ---------- Vermessung: Huellen um Rumpf, Arme und Beine ----------
const merk={};
function koerper(modell){
 if(merk[modell])return merk[modell];
 const A=ARTEN[modell],s=A.s/32767,g=A.teile.haut[0],p=g.attributes.position.array,si=g.attributes.skinIndex.array,sw=g.attributes.skinWeight.array,n=g.attributes.position.count,N=A.K.map(k=>k[0]),K=Object.fromEntries(A.K.map(k=>[k[0],new V(...k[2])])),P=[];
 for(let i=0;i<n;i++){let b=0,w=-1;for(let q=0;q<4;q++)if(sw[i*4+q]>w){w=sw[i*4+q];b=si[i*4+q]}P.push([p[i*4]*s,p[i*4+1]*s,p[i*4+2]*s,N[b]])}
 // Roehre um eine Achse: je Laenge und Winkel der groesste Abstand; Winkel 0 zeigt nach u, 90 Grad nach w
 const roehre=(a,b,u,nimm,NL=12,NA=20)=>{const a0=a.clone(),d=b.clone().sub(a),L=d.length();d.normalize();u=u.clone().addScaledVector(d,-u.dot(d)).normalize();const w=v3().crossVectors(d,u).normalize(),R=new Float32Array(NL*NA),q=v3();
  for(const[x,y,z,k]of P){if(!nimm(k,x,y,z))continue;q.set(x,y,z).sub(a);const t=q.dot(d)/L;if(t<-.04||t>1.04)continue;const r=Math.hypot(q.dot(u),q.dot(w)),i=Math.min(NL-1,Math.max(0,t*NL|0)),j=Math.floor((Math.atan2(q.dot(w),q.dot(u))/(2*PI)+1)*NA)%NA;R[i*NA+j]=Math.max(R[i*NA+j],r)}
  for(let r=0;r<6;r++){const Q=R.slice();for(let i=0;i<NL;i++)for(let j=0;j<NA;j++)if(!Q[i*NA+j]){let m=0,z=0;for(const[a_,b_]of[[0,1],[0,-1],[1,0],[-1,0]]){const o=i+a_;if(o<0||o>=NL)continue;const x=Q[o*NA+(j+b_+NA)%NA];if(x){m+=x;z++}}if(z)R[i*NA+j]=m/z}}
  {const Q=R.slice();for(let i=0;i<NL;i++)for(let j=0;j<NA;j++)R[i*NA+j]=Math.max(Q[i*NA+j]-.006,(Q[i*NA+j]*2+Q[i*NA+(j+1)%NA]+Q[i*NA+(j+NA-1)%NA])/4)}
  const r=(t,a)=>{const y=Math.min(NL-1.001,Math.max(0,t*NL-.5)),x=((a/(2*PI)+2)%1)*NA-.5+NA,i=Math.floor(y),j=Math.floor(x),f=y-i,g=x-j,h=(i,j)=>R[Math.min(NL-1,i)*NA+j%NA]||.05;return(h(i,j)*(1-g)+h(i,j+1)*g)*(1-f)+(h(i+1,j)*(1-g)+h(i+1,j+1)*g)*f};
  return{L,d,u,w,an:(t,a,ab=0)=>{const q=r(t,a)+ab;return a0.clone().addScaledVector(d,t*L).addScaledVector(u,Math.cos(a)*q).addScaledVector(w,Math.sin(a)*q)}}};
 const vorn=v3(0,0,1);
 // Rumpf: t 0 Kragen (1,50 m), 1 Rocksaum (0,66 m); Winkel 0 vorn, + nach links (x>0)
 const R0=roehre(v3(0,1.50,0),v3(0,.66,0),vorn,(k,x)=>/^(becken|lende|brust|hA|hals)/.test(k),24,36);
 const rumpf=(y,a,ab)=>R0.an((1.50-y)/.84,R0.w.x>0?a:-a,ab);
 const arm=(s,o)=>{const l=s>0?'L':'R',a=o?K['vA'+l]:K['vB'+l],b=o?K['vB'+l]:K['vC'+l],q=roehre(a,b,v3(s,0,0),k=>k===(o?'vA':'vB')+l||!o&&k==='vC'+l);return(t,a_,ab)=>q.an(t,q.w.z>0?a_:-a_,ab)};
 const bein=s=>{const l=s>0?'L':'R',q=roehre(v3(s*.112,.47,-.010),v3(s*.112,.09,-.036),vorn,k=>k==='hB'+l);return(t,a_,ab)=>q.an(t,(q.w.x>0)===(s>0)?a_:-a_,ab)};
 // Schultern: Kugel um die Brust; h Winkel rundum (0 vorn, + links), e Hoehe (0 waagrecht, PI/2 oben)
 const M=v3(0,1.33,-.012),NH=40,NE=18,E0=-.6,E1=1.35,Q=new Float32Array(NH*NE),D=v3();
 for(const[x,y,z,k]of P){if(!/^(brust|vA|hals|lende)/.test(k)||y>1.505)continue;D.set(x,y,z).sub(M);const l=D.length(),e=Math.asin(D.y/l),i=Math.floor((e-E0)/(E1-E0)*NE),j=Math.floor((Math.atan2(D.x,D.z)/(2*PI)+1)*NH)%NH;if(i>=0&&i<NE)Q[i*NH+j]=Math.max(Q[i*NH+j],l)}
 for(let r=0;r<8;r++){const W=Q.slice();for(let i=0;i<NE;i++)for(let j=0;j<NH;j++)if(!W[i*NH+j]){let m=0,z=0;for(const[a,b]of[[0,1],[0,-1],[1,0],[-1,0]]){const o=i+a;if(o<0||o>=NE)continue;const x=W[o*NH+(j+b+NH)%NH];if(x){m+=x;z++}}if(z)Q[i*NH+j]=m/z}}
 for(let r=0;r<2;r++){const W=Q.slice();for(let i=0;i<NE;i++)for(let j=0;j<NH;j++){const x=W[i*NH+j];Q[i*NH+j]=Math.max(x-.004,(x*2+W[i*NH+(j+1)%NH]+W[i*NH+(j+NH-1)%NH]+W[Math.min(NE-1,i+1)*NH+j]+W[Math.max(0,i-1)*NH+j])/6)}}
 const schulter=(h,e,ab=0)=>{const y=Math.min(NE-1.001,Math.max(0,(e-E0)/(E1-E0)*NE-.5)),x=((h/(2*PI)+2)%1)*NH-.5+NH,i=Math.floor(y),j=Math.floor(x),f=y-i,g=x-j,q=(i,j)=>Q[i*NH+j%NH],r=(q(i,j)*(1-g)+q(i,j+1)*g)*(1-f)+(q(i+1,j)*(1-g)+q(i+1,j+1)*g)*f+ab,c=Math.cos(e);return v3(Math.sin(h)*c*r,Math.sin(e)*r,Math.cos(h)*c*r).add(M)};
 return merk[modell]={K,rumpf,schulter,mitte:M,oberarm:s=>arm(s,1),unterarm:s=>arm(s,0),bein,M:vermiss(modell)}}

// ---------- Bausteine ----------
const KN=[.47,.385,.255],KN2=[.37,.285,.175],HORN=[.25,.165,.095],BERN=[.58,.21,.022];
const dunkler=(c,k)=>c.map(x=>x*k),misch=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const reihe=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
const ring=(f,an,r,c,m,o={})=>f.rohr(reihe(o.n||32,an),r,c,m,{seg:o.seg||6,sub:1,flach:o.flach||1,deckel:o.offen?1:0});
// Roehrenknochen mit verdickten Enden
const knochen=(f,P,r,c)=>f.rohr(P,[r*1.25,r*1.05,r*.80,r*.80,r*1.05,r*1.25],c,1,{seg:9,sub:3});
// Riemen, der von o nach unten haengt, mit Perle oder Muschel am Ende
function streifen(f,o,d,n,l,b,c,ende){const s=v3().crossVectors(d,n).normalize();f.platte((u,v)=>o.clone().addScaledVector(d,v*l).addScaledVector(s,(u-.5)*b*(1-.25*v)).addScaledVector(n,.002+.004*Math.sin(v*5+o.x*30)*v),2,5,(u,v)=>dunkler(c,.80+.3*v),2);
 const e=o.clone().addScaledVector(d,l+.004);if(ende==='perle')perle(f,e,d,.0048,F.bein);else if(ende==='bern')perle(f,e,d,.0056,BERN,1.3);else if(ende==='muschel')muschel(f,e.addScaledVector(n,.002),d,n,.0105,F.muschel)}
// Blatt oder Halm
const blatt=(f,o,d,n,l,b,c)=>{const s=v3().crossVectors(d,n).normalize();f.platte((u,v)=>o.clone().addScaledVector(d,v*l).addScaledVector(s,(u-.5)*2*b*Math.pow(Math.sin(PI*Math.min(1,v*.93+.05)),.8)).addScaledVector(n,l*(.16*Math.sin(v*2.6)-.10*v*v)+Math.abs(u-.5)*b*.7),2,4,(u,v)=>dunkler(c,(.72+.5*v)*(Math.abs(u-.5)<.2?1.18:1)),1)};
const halm=(f,o,d,n,l,b,c)=>{const s=v3().crossVectors(d,n).normalize();f.platte((u,v)=>o.clone().addScaledVector(d,v*l).addScaledVector(n,l*.22*v*v).addScaledVector(s,(u-.5)*b*(1-v*.92)),1,5,(u,v)=>dunkler(c,.62+.6*v),1)};

// ---------- Die festen Teile je Tracht: [Knochen, Bau(f,K,ton)] ----------
// ton: weste, leder, pelz, musterfarbe als sichtbare Farben
const arme=(o,f)=>[1,-1].map(s=>[(o?'vA':'vB')+(s>0?'L':'R'),(g,K,t)=>f(g,o?K.oberarm(s):K.unterarm(s),t,s,K)]);
const beine=f=>[1,-1].map(s=>['hB'+(s>0?'L':'R'),(g,K,t)=>f(g,K.bein(s),t,s)]);
const TEILE={
 winter:[['brust',(f,K,t)=>{// Knebel aus Horn mit Schlaufen
   for(let i=0;i<4;i++){const y=1.385-i*.083,p=K.rumpf(y,0,.024),l=.030;knochen(f,reihe(3,q=>p.clone().add(v3((q-.5)*2*l,.003*Math.sin(q*PI),0))),.0062,HORN);
    for(const g of[-1,1])f.rohr([p.clone().add(v3(g*.006,0,.004)),K.rumpf(y+.004,g*.16,.020),K.rumpf(y,g*.40,.016)],.0026,t.musterfarbe,2,{seg:6,sub:4})}}]],
 sommer:[['becken',(f,K,t)=>{// gewebte Schaerpe mit zwei Enden
   const y=1.005,an=(u,v)=>K.rumpf(y+.026-v*.052+.004*Math.sin(u*2*PI*3),u*2*PI,.011+.003*Math.sin(v*PI));
   f.platte(an,64,6,(u,v)=>{const z=Math.abs(((u*40)%1)-.5)*2;return Math.abs(v-.2-z*.6)<.13?t.pelz:dunkler(t.musterfarbe,.85+.2*Math.sin(u*400))},1);
   for(const[a,l]of[[.52,.20],[.66,.155]]){const o=K.rumpf(y-.01,a,.016),n=v3(Math.sin(a),0,Math.cos(a)),d=v3(Math.sin(a)*.10,-1,Math.cos(a)*.16).normalize(),s=v3().crossVectors(d,n).normalize();
    f.platte((u,v)=>o.clone().addScaledVector(d,v*l).addScaledVector(s,(u-.5)*.036).addScaledVector(n,.004+.006*Math.sin(v*4+a*9)),4,10,(u,v)=>v>.80&&v<.90?t.pelz:dunkler(t.musterfarbe,.9+.15*Math.sin(v*150)),1);
    for(let i=0;i<6;i++)f.rohr([0,.5,1].map(q=>o.clone().addScaledVector(d,l+q*.030).addScaledVector(s,(i/5-.5)*.033).addScaledVector(n,.005)),.0014,t.musterfarbe,2,{seg:5,sub:2})}
   perle(f,K.rumpf(y,.58,.024),v3(0,1,0),.013,t.musterfarbe,.9)}]],
 tarnung:[
  ['brust',(f,K,t)=>{const R=zufall(41),L=[t.musterfarbe,t.weste,t.pelz,t.leder];
   // Umhang aus gebuendeltem Gras (wie der des Mannes aus dem Eis): drei Lagen, oben an einer Schnur, alles haengt
   for(const[e0,n,l,ab]of[[.30,190,.20,.006],[.58,170,.19,.014],[.86,140,.17,.022]]){ring(f,q=>{const h=q*2*PI;return K.schulter(h,e0+(Math.abs(Math.sin(h))>.7?.10:0),ab+.002)},.0036,dunkler(t.leder,.6),2,{n:44});
    for(let i=0;i<n;i++){const h=(i+R())/n*2*PI,e=e0+(Math.abs(Math.sin(h))>.7?.10:0),o=K.schulter(h,e,ab),u=K.schulter(h+(R()-.5)*.10,e-.55,ab+.012),m=o.clone().sub(K.mitte).normalize(),d=u.sub(o).normalize(),q=m.addScaledVector(d,-m.dot(d)).normalize();halm(f,o,d,q,l*(.75+.5*R()),.0085+.004*R(),dunkler([t.pelz,t.pelz,t.weste,t.leder][R()*4|0],.65+.6*R()))}}
   for(let i=0;i<54;i++){const h=R()*2*PI,e=.05+.85*R(),o=K.schulter(h,e,.026),n=o.clone().sub(K.mitte).normalize(),d=v3(n.x*.25+(R()-.5)*.8,-.9+.5*R(),n.z*.25+(R()-.5)*.8);d.addScaledVector(n,-d.dot(n)*.75).normalize();if(e>.80&&Math.abs(Math.cos(h))>.3)continue;blatt(f,o,d,n,.036+.026*R(),.0090+.005*R(),dunkler(L[R()*4|0],.75+.5*R()))}
   // Stoffnetz (tuch.js): Gras ist steifer als Tuch und laesst den Wind durch
   const seite=h=>ss(.62,.92,Math.abs(Math.sin(h)));f.tuch={von:0,nu:26,nv:7,ring:1,ab:.012,steif:.30,luft:.34,P:(u,v)=>{const h=u*2*PI;return K.schulter(h,mi(.90+.08*seite(h),mi(-.50,-.26,seite(h)),v),.012+.004*v)}};
  }],
  ['becken',(f,K,t)=>{const R=zufall(53);for(let i=0;i<150;i++){const a=(i+R())/150*2*PI,o=K.rumpf(.972,a,.004),u=K.rumpf(.80,a+(R()-.5)*.10,.012),n=v3(Math.sin(a),0,Math.cos(a)),d=u.sub(o).normalize();halm(f,o,d,n,.13+.08*R(),.0085+.004*R(),dunkler([t.pelz,t.pelz,t.weste,t.leder][R()*4|0],.65+.6*R()))}}],
  ['kopf',(f,K,t)=>{const M=K.M,R=zufall(43),L=[t.musterfarbe,t.weste,t.pelz],[h0,h1]=kappenmass(M,1.665,1.735);
   ring(f,q=>amKopf(M,.80+q*(2*PI-1.6),h0+.012,.006),.0050,dunkler(t.leder,.7),2,{n:36,offen:1});
   for(let i=0;i<150;i++){const a=.80+(i+R())/150*(2*PI-1.6),o=amKopf(M,a,h0+.014,.008),n=v3(Math.sin(a),0,Math.cos(a)),d=v3(n.x*.16+(R()-.5)*.16,-1,n.z*.16+(R()-.5)*.16).normalize();halm(f,o,d,n,.09+.08*R(),.0080,dunkler([t.pelz,t.pelz,t.weste][R()*3|0],.65+.6*R()))}
   for(let i=0;i<70;i++){const a=.75+R()*(2*PI-1.5),v=R(),o=kuppe(M,a,v*.92,h0,h1,.004),n=v3(Math.sin(a)*(1-v*.75),.25+v,Math.cos(a)*(1-v*.75)).normalize(),d=v3((R()-.5)*.9,-.7+.5*R(),(R()-.5)*.9);d.addScaledVector(n,-d.dot(n)*.7).normalize();blatt(f,o,d,n,.030+.026*R(),.0085+.004*R(),dunkler(L[R()*3|0],.75+.5*R()))}
   for(let i=0;i<120;i++){const a=1.0+R()*(2*PI-2.0),v=.25+.70*R(),o=kuppe(M,a,v,h0,h1,.004),n=v3(Math.sin(a)*(1-v*.75),.25+v,Math.cos(a)*(1-v*.75)).normalize(),d=v3(Math.sin(a)*.7,-.8,Math.cos(a)*.7);d.addScaledVector(n,-d.dot(n)*.95).normalize();halm(f,o,d,n,.06+.05*R(),.0075,dunkler(R()<.6?t.pelz:t.weste,.65+.6*R()))}}],
  ...arme(1,(f,an,t,s)=>{const R=zufall(47+s),L=[t.musterfarbe,t.weste,t.pelz];for(let i=0;i<22;i++){const u=.30+.60*R(),a=(R()-.5)*3.6,o=an(u,a,.003),n=o.clone().sub(an(u,a,-.02)).normalize(),d=v3((R()-.5)*.8,-1,(R()-.5)*.8);d.addScaledVector(n,-d.dot(n)*.75).normalize();blatt(f,o,d,n,.030+.026*R(),.0080+.004*R(),dunkler(L[R()*3|0],.75+.5*R()))}})],
 knochen:[
  ['brust',(f,K,t)=>{const R=zufall(19),B=t.musterfarbe;
   // Brustbein und Rippenpaare: vom Brustbein erst hinauf, dann an der Seite hinab
   for(let i=0;i<7;i++)for(const g of[-1,1]){const y0=1.392-i*.0335,c=dunkler(i%3===1?KN2:KN,.9+.2*R()),P=reihe(8,q=>{const a=.09+q*1.36,y=y0+.016*Math.sin(q*PI*.75)-.050*q*q;return K.rumpf(Math.max(1.13,y),g*a,.0145-.004*q)});f.rohr(P,[.0062,.0088,.0098,.0098,.0092,.0082,.0066,.0036],c,1,{seg:9,sub:3,flach:.72})}
   f.rohr(reihe(7,q=>K.rumpf(1.418-q*.235,0,.0175)),[.0135,.0165,.0145,.0150,.0140,.0135,.0125,.0065],KN,1,{seg:11,sub:3,flach:.55});
   for(let i=0;i<7;i++){const p=K.rumpf(1.392-i*.0335,0,.026);f.wickel(p.clone().add(v3(-.012,-.006,-.004)),p.clone().add(v3(.012,.006,-.004)),.0065,2,.0014,B)}
   for(const g of[-1,1]){f.rohr(reihe(8,q=>K.rumpf(1.405-q*.255,g*(.62+.05*q),.0215-.004*q)),.0034,B,2,{seg:6,sub:2});
    // Traeger ueber die Schulter und Schnuerung am Ruecken
    f.rohr(reihe(12,q=>K.schulter(g*mi(.42,PI-.42,q),.36+.66*Math.sin(q*PI),.012)),.0070,dunkler(t.leder,.6),2,{seg:7,sub:2,flach:.4})}
   for(const y of[1.33,1.20])ring(f,q=>K.rumpf(y-.02*Math.cos(q*2*PI),1.4+q*(2*PI-2.8),.0105),.0050,dunkler(t.leder,.6),2,{offen:1,flach:.5});
   for(let i=0;i<9;i++){const p=K.rumpf(1.375-i*.030,PI,.016);f.rohr([p.clone().add(v3(-.017,0,0)),p.clone().add(v3(-.006,.005,-.010)),p.clone().add(v3(.006,.005,-.010)),p.clone().add(v3(.017,0,0))],[.0050,.0085,.0085,.0050],i%2?KN2:KN,1,{seg:8,sub:2})}}],
  ['becken',(f,K,t)=>{const R=zufall(29);for(let i=0;i<13;i++){const a=(i-6)*.27,o=K.rumpf(.968,a,.006),u=K.rumpf(.862+.012*Math.abs(i-6)/6,a,.010);f.rohr([o,o.clone().lerp(u,.35),o.clone().lerp(u,.75),u],[.0085,.0120,.0135,.0060],dunkler(i%2?KN:KN2,.88+.2*R()),1,{seg:9,sub:3,flach:.45});perle(f,o.clone().add(v3(0,.013,0)),v3(0,1,0),.0050,t.musterfarbe)}}],
  ['kopf',(f,K)=>KAPPE.knochen(f,K.M)],
  // Schulterplatten: drei Lagen, die sich ueberdecken
  ...arme(1,(f,an,t)=>{for(let i=2;i>=0;i--){const t0=-.02+i*.155,t1=t0+.235,w=1.12-.10*i,ab=.026-.006*i,P=(u,v)=>{const a=(u-.5)*2*w,r=1-Math.pow(Math.abs(u-.5)*2,3)*.35;return an(mi(t0,t1*1,v*r+(1-r)*.25),a,ab-.013*Math.pow(Math.abs(u-.5)*2,2)+.006*Math.sin(v*PI))};
    f.platte(P,16,8,(u,v)=>{const g=.62+.20*Math.sin(u*47+i*3)*Math.sin(v*19+i)+.30*v*(1-.5*Math.pow(Math.abs(u-.5)*2,2)),r=v>.93||v<.05?.60:Math.abs(u-.5)<.03?1.25:1;return dunkler(i%2?KN2:KN,g*r)},2);f.rohr(reihe(14,q=>P(.03+.94*q,1).add(v3(0,0,0))),.0040,KN2,1,{seg:7,sub:1});
    for(const g of[.2,.5,.8])f.wickel(P(g,.10),P(g,.26),.0032,2,.0014,t.musterfarbe)}}),
  ...arme(0,(f,an,t,s)=>{const R=zufall(9+s),n=9;for(let i=0;i<n;i++){const a=i/n*2*PI;knochen(f,reihe(5,q=>an(.16+q*.56,a,.007)),.0068,dunkler(i%3?KN:KN2,.88+.22*R()))}for(const q of[.24,.62])for(const d of[-.012,.012])ring(f,x=>an(q+d,x*2*PI,.0150),.0026,t.musterfarbe,2,{n:28})}),
  ...beine((f,an,t,s)=>{const R=zufall(5+s);for(let i=0;i<7;i++){const a=(i-3)*.36,l=1-.05*Math.abs(i-3);knochen(f,reihe(5,q=>an(.27+q*.50*l,a,.007)),.0076,dunkler(i%2?KN:KN2,.88+.22*R()))}for(const q of[.36,.66])for(const d of[-.010,.010])ring(f,x=>an(q+d,x*2*PI,Math.cos(x*2*PI)>-.1?.0162:.006),.0027,t.musterfarbe,2,{n:32})})],
 schamane:[
  ['brust',(f,K,t)=>{const R=zufall(61);// Federkragen in drei Reihen, dazwischen die Farben der Tracht
   for(const[n,e,l,b,c,ab]of[[30,.30,.150,.0165,dunkler(t.weste,.55),.010],[28,.52,.125,.0155,t.musterfarbe,.018],[24,.74,.100,.0140,F.feder,.026]])for(let i=0;i<n;i++){const h=(i+.25*(R()-.5)+(n%7)/14)/n*2*PI,e_=e+(Math.abs(Math.sin(h))>.7?.10:0),o=K.schulter(h,e_,ab),u=K.schulter(h,e_-.42,ab+.012),m=o.clone().sub(K.mitte).normalize(),d=u.sub(o).normalize(),q=m.addScaledVector(d,-m.dot(d)).normalize();federForm(f,o,d,q,l*(.9+.2*R()),b,dunkler(c,.8+.35*R()))}
   for(const[e,r,c]of[[.80,.0062,dunkler(t.leder,.6)],[.86,.0040,t.musterfarbe]])ring(f,q=>{const h=q*2*PI;return K.schulter(h,e+(Math.abs(Math.sin(h))>.7?.10:0),.030)},r,c,2,{n:40});
   // Knochenscheibe auf der Brust mit Sonne
   const o=K.rumpf(1.275,0,.052),r=.034;for(const g of[-1,1])f.platte((u,v)=>{const a=u*2*PI*g,q=v*r;return o.clone().add(v3(Math.sin(a)*q,Math.cos(a)*q,g*(.0035-.002*v*v)))},36,6,(u,v)=>dunkler(KN,(v>.86||v>.36&&v<.44||v>.52&&v<.78&&Math.cos(u*2*PI*12)>.35)?.22:1),2);
   for(const g of[-1,1])f.rohr([o.clone().add(v3(g*.012,.030,0)),K.rumpf(1.345,g*.34,.050),K.schulter(g*.62,.62,.036)],.0024,F.sehne,4,{seg:5,sub:5})}],
  ['kopf',(f,K,t)=>{const M=K.M,[h0,h1]=kappenmass(M,1.668,1.735),R=zufall(67);
   // Lederkappe, Stirnband mit Fransen, Geweih
   f.platte((u,v)=>kuppe(M,u*2*PI,v,h0,h1,.011),40,12,(u,v)=>dunkler(t.leder,.80+.25*Math.sin(u*44)*Math.sin(v*17)),1);
   f.platte((u,v)=>amKopf(M,u*2*PI,h0-.004+v*.030,.0155),48,3,(u,v)=>{const z=Math.abs(((u*22)%1)-.5)*2;return Math.abs(v-z)<.24?t.pelz:t.musterfarbe},1);
   for(let i=0;i<17;i++){const a=(i-8)*.105,o=amKopf(M,a,h0-.002,.017);perle(f,o.clone().add(v3(0,-.006,.001)),v3(0,1,0),.0036,i%2?F.bein:F.ocker,1.5)}
   for(const g of[-1,1]){const fuss=kuppe(M,g*1.05,.62,h0,h1,.010),q=(x,y,z)=>fuss.clone().add(v3(g*x,y,z)),S=[q(0,-.004,0),q(.022,.055,-.020),q(.070,.125,-.055),q(.135,.200,-.070),q(.180,.290,-.045),q(.185,.375,.010)];
    const cr=new T.CatmullRomCurve3(S,false,'centripetal'),teilen=(P,r)=>{const k=Math.min(P.length-2,Math.ceil(P.length*.7));f.rohr(P.slice(0,k+1),r.slice(0,k+1),HORN,1,{seg:10,sub:4,rau:.10,deckel:0});f.rohr(P.slice(k),r.slice(k),misch(HORN,KN,.75),1,{seg:9,sub:4,rau:.06})};
    teilen(reihe(9,x=>cr.getPoint(x)),[.0165,.0145,.0138,.0132,.0128,.0122,.0112,.0092,.0062,.0016]);
    f.rohr(reihe(12,x=>{const a=x*2*PI;return fuss.clone().add(v3(Math.cos(a)*.0175,.006,Math.sin(a)*.0175))}),.0056,dunkler(HORN,1.15),1,{seg:7,sub:1,deckel:0});
    for(const[x,L]of[[.10,[[.012,.030,.055],[.022,.075,.098]]],[.36,[[.020,.040,.050],[.018,.100,.085]]],[.66,[[.055,.040,.010],[.085,.105,.020]]],[.84,[[-.030,.050,.025],[-.040,.105,.040]]]]){const o=cr.getPoint(x),r=.0120*(1-x*.45);teilen([o,o.clone().add(v3(g*L[0][0]*.5,L[0][1]*.5,L[0][2]*.5)),o.clone().add(v3(g*L[0][0],L[0][1],L[0][2])),o.clone().add(v3(g*mi(L[0][0],L[1][0],.5),mi(L[0][1],L[1][1],.5),mi(L[0][2],L[1][2],.5))),o.clone().add(v3(g*L[1][0],L[1][1],L[1][2]))],[r,r*.86,r*.70,r*.44,r*.10])}
    f.wickel(q(.002,.012,-.002),q(.012,.036,-.011),.0170,5,.0020,t.musterfarbe);
    // Baender mit Federn vor den Ohren
    const o=amKopf(M,g*1.45,h0,.016);for(let i=0;i<2;i++){const s=o.clone().add(v3(0,-.002,-.018*i)),e=s.clone().add(v3(g*.004,-.050-.03*i,.004));f.rohr([s,e],.0016,F.sehne,4,{seg:5});perle(f,e,v3(0,1,0),.0052,i?BERN:F.bein);federForm(f,e.clone().add(v3(0,-.004,0)),v3(g*.04,-1,.03).normalize(),v3(g,0,.1).normalize(),.085,.0100,i?t.musterfarbe:F.rabe)}}}],
  ['becken',(f,K,t)=>{const R=zufall(71);for(let i=0;i<26;i++){const a=(i+.3*R())/26*2*PI,y=.970,o=K.rumpf(y,a,.003),n=v3(Math.sin(a),0,Math.cos(a)),u=K.rumpf(y-.13,a,.010),d=u.sub(o).normalize();streifen(f,o,d,n,.095+.06*R(),.0135,[t.musterfarbe,t.weste,dunkler(t.leder,.75)][i%3],['muschel','perle','bern'][i%3])}}],
  // Fransen an der Rueckseite der Aermel
  ...arme(0,(f,an,t)=>{for(let i=0;i<9;i++){const u=.10+i*.085,o=an(u,-1.15,.002),n=o.clone().sub(an(u,-1.15,-.02)).normalize(),d=v3(n.x*.45,-1,n.z*.45).normalize();streifen(f,o,d,n,.060,.0075,i%2?t.musterfarbe:dunkler(t.leder,.8))}}),
  ...arme(1,(f,an,t)=>{for(let i=0;i<6;i++){const u=.42+i*.085,o=an(u,-1.15,.002),n=o.clone().sub(an(u,-1.15,-.02)).normalize(),d=v3(n.x*.45,-1,n.z*.45).normalize();streifen(f,o,d,n,.060,.0075,i%2?t.musterfarbe:dunkler(t.leder,.8))}})],
 haeuptling:[
  ['brust',(f,K,t)=>{const falte=u=>.5+.5*Math.cos(u*PI*14),rad=(a,y)=>{let r=0;for(let q=y;q<1.36;q+=.03){const p=K.rumpf(q,a,0);r=Math.max(r,Math.hypot(p.x,p.z)*(q<1.10?.93:1))}return r},
    tuch=(u,v)=>{const a=PI+(u-.5)*mi(1.95,2.2,v),y=1.335-v*.445,r=rad(a,Math.max(1.0,y))+.014+.012*v+falte(u)*.013*ss(.05,.7,v);return v3(Math.sin(a)*r,y,Math.cos(a)*r)};
   // Hauerkragen auf dem Pelz, Bernstein dazwischen, Umhang am Ruecken
   const E=h=>.50+.10*Math.pow(Math.abs(Math.sin(h)),2);
   ring(f,q=>{const h=(q-.5)*2.5;return K.schulter(h,E(h)+.10,.044)},.0034,F.sehne,4,{offen:1});
   for(let i=0;i<11;i++){const h=(i-5)*.215,o=K.schulter(h,E(h)+.09,.044),u=K.schulter(h,E(h)-.22,.050),n=o.clone().sub(K.mitte).normalize(),d=u.sub(o).normalize();n.addScaledVector(d,-n.dot(d)).normalize();zahn(f,o,d,n,.066-.0035*Math.abs(i-5),.0205-.0008*Math.abs(i-5));if(i<10){const g=h+.1075,p=K.schulter(g,E(g)+.095,.047);perle(f,p,v3(1,0,0),.0082,BERN,1.1)}}
   f.tuch={von:f.z,nu:15,nv:13,ab:.012,steif:.10,luft:.62,P:(u,v)=>{const a=PI+(u-.5)*mi(1.95,2.2,v),y=1.335-v*.445,r=rad(a,Math.max(1.0,y))+.014+.012*v+.0065*ss(.05,.7,v);return v3(Math.sin(a)*r,y,Math.cos(a)*r)}};
   f.platte((u,v)=>{return tuch(u,v)},64,26,(u,v)=>{const r=Math.abs(u-.5)*2;if(v>.97||r>.97)return dunkler(t.pelz,.9);if(v>.74&&v<.96)return dunkler(t.weste,.62+.3*falte(u));return dunkler(t.musterfarbe,.50+.34*falte(u)+.06*Math.sin(v*260))},1);
   for(const v of[.74,.96])f.rohr(reihe(64,u=>tuch(.01+u*.98,v).add(v3(0,0,-.002))),.0030,t.pelz,1,{seg:5,sub:1});
   f.rohr(reihe(34,u=>tuch(.015+u*.97,.79+.12*(Math.round(u*34)%2)).add(v3(0,0,-.003))),.0032,t.pelz,1,{seg:5,sub:1});
   for(let i=0;i<34;i++){const u=(i+.5)/34,a=PI+(u-.5)*2.2,o=tuch(u,1);f.rohr([o,o.clone().add(v3(Math.sin(a)*.004,-.022,Math.cos(a)*.004)),o.clone().add(v3(Math.sin(a)*.006,-.042,Math.cos(a)*.006))],[.0022,.0020,.0008],dunkler(t.pelz,.9),2,{seg:5,sub:2})}}],
  ['kopf',(f,K,t)=>{const M=K.M,[h0]=kappenmass(M,1.678,1.735),R=zufall(73);// Stirnreif mit Bernstein, Hauern und Federn hinten
   f.platte((u,v)=>amKopf(M,u*2*PI,h0+v*.034,.0135+.003*Math.sin(v*PI)),52,4,(u,v)=>v<.14||v>.86?dunkler(t.leder,.5):dunkler(t.weste,.85+.2*Math.sin(u*160)),2);
   for(let i=0;i<9;i++){const a=(i-4)*.25,o=amKopf(M,a,h0+.017,.0165);perle(f,o,v3(0,1,0),i===4?.0115:.0068,i%2?F.bein:BERN,.9)}
   for(const g of[-1,1]){const o=amKopf(M,g*.30,h0+.026,.018),q=(x,y,z)=>o.clone().add(v3(g*x,y,z));f.rohr([q(0,-.010,0),q(.012,.012,.006),q(.018,.036,.006),q(.010,.060,-.002),q(-.008,.076,-.010)],[.0060,.0072,.0062,.0040,.0006],KN,2,{seg:9,sub:4,flach:.7});f.wickel(q(-.002,-.006,0),q(.006,.004,.003),.0076,3,.0013,t.musterfarbe)}
   for(let i=0;i<3;i++){const a=1.95+i*.13,o=amKopf(M,a,h0+.010,.010),n=v3(Math.sin(a),0,Math.cos(a)),d=v3(n.x*.30,.80-.22*i,-.62-.18*i).normalize(),q=n.clone().addScaledVector(d,-n.dot(d)).normalize();federForm(f,o,d,q,.150-.012*i+.01*R(),.0150,i===1?t.musterfarbe:F.rabe)}}],
  ['becken',(f,K,t)=>{const o=K.rumpf(1.003,0,.024),r=.036;for(const g of[-1,1])f.platte((u,v)=>{const a=u*2*PI*g,q=v*r;return o.clone().add(v3(Math.sin(a)*q,Math.cos(a)*q,g*(.006-.004*v*v)))},36,7,(u,v)=>v<.30?BERN:dunkler(KN,(v>.90||v>.34&&v<.42||v>.60&&v<.66||v>.70&&v<.86&&Math.cos(u*2*PI*16)>.3)?.24:1),2);
   ring(f,q=>K.rumpf(1.003,.22+q*(2*PI-.44),.013),.0100,dunkler(t.weste,.7),2,{n:44,offen:1,flach:.5,seg:8});
   for(const g of[-1,1])for(let i=0;i<2;i++){const a=g*(.42+i*.16),p=K.rumpf(.990,a,.016),n=v3(Math.sin(a),0,Math.cos(a));streifen(f,p,v3(n.x*.10,-1,n.z*.16).normalize(),n,.17-.03*i,.020,i?t.musterfarbe:t.weste,'bern')}}],
  ...arme(0,(f,an,t)=>{for(const[q,c,r]of[[.66,KN,.0062],[.71,BERN,.0042],[.76,KN,.0062]])ring(f,x=>an(q,x*2*PI,.006),r,c,2,{n:30,seg:9})})],
 wueste:[
  ['kopf',(f,K,t)=>{const M=K.M,[h0,h1]=kappenmass(M,1.668,1.735),R=zufall(81),C=t.weste,falte=(u,v)=>.0035*Math.sin(u*2*PI*5+v*9)+.0020*Math.sin(u*2*PI*11-v*14);
   // gewickeltes Tuch: Kappe, darum vier schraege Lagen, hinten ein Tuch ueber den Nacken
   f.platte((u,v)=>kuppe(M,u*2*PI,v,h0+.010,h1,.021+falte(u,v)),52,14,(u,v)=>dunkler(C,.82+.22*Math.sin(u*2*PI*5+v*9)),1);
   for(let i=0;i<4;i++){const q=i*1.7+.4,hub=.013*(i%2?1:-1);f.rohr(reihe(44,x=>{const a=x*2*PI;return amKopf(M,a,h0+.006+i*.013+hub*Math.cos(a+q),.0245-.0018*i)}),reihe(44,x=>.0125+.0030*Math.sin(x*2*PI*3+q)),dunkler(i===2?t.musterfarbe:C,.94-.07*(i%2)),1,{seg:9,sub:1,flach:.55,deckel:0})}
   f.platte((u,v)=>{const a=1.30+u*(2*PI-2.60),o=amKopf(M,a,h0+.004,.020),r=.030*Math.sin(Math.min(1,v*2.4)*PI/2)+.018*v+.014*Math.sin(v*2.2)*(.6+.4*Math.sin(u*2*PI*4.5));return o.add(v3(Math.sin(a)*r,-.165*v*(1-.22*Math.pow(Math.abs(u-.5)*2,2)),Math.cos(a)*r))},56,14,(u,v)=>v>.95?dunkler(t.musterfarbe,.9):dunkler(C,.80+.20*Math.sin(u*2*PI*4.5)+.05*Math.sin(v*70)),1);
   // Zipfel an der Seite
   {const o=amKopf(M,1.75,h0+.012,.024),n=v3(1,0,-.15).normalize(),d=v3(.10,-1,-.05).normalize(),s=v3().crossVectors(d,n).normalize();f.platte((u,v)=>o.clone().addScaledVector(d,v*.19).addScaledVector(s,(u-.5)*(.026+.022*v)).addScaledVector(n,.007*Math.sin(v*4)+.004*Math.cos(u*9)),6,10,(u,v)=>v>.82&&v<.90?t.musterfarbe:dunkler(C,.86+.12*Math.sin(u*14)),1);
    for(let i=0;i<7;i++)f.rohr([0,.5,1].map(q=>o.clone().addScaledVector(d,.188+q*.026).addScaledVector(s,(i/6-.5)*.044).addScaledVector(n,.004+.003*R())),.0014,C,2,{seg:5,sub:2})}}],
  ['brust',(f,K,t)=>{const R=zufall(83),C=t.pelz,seite=h=>ss(.62,.92,Math.abs(Math.sin(h)));
   // Schulterumhang aus grobem Tuch: vorn und hinten lang, ueber den Armen kurz
   const P=(u,v)=>{const h=u*2*PI,e0=.93+.05*seite(h),e1=mi(-.52,.16,seite(h)),w=.5+.5*Math.cos(u*2*PI*13);return K.schulter(h,mi(e0,e1,v),.024+.008*v+.011*w*ss(.25,1,v))};
   f.tuch={von:f.z,nu:26,nv:8,ring:1,ab:.018,steif:.12,luft:.50,P:(u,v)=>{const h=u*2*PI;return K.schulter(h,mi(.93+.05*seite(h),mi(-.52,.16,seite(h)),v),.024+.008*v+.0055*ss(.25,1,v))}};
   f.platte(P,104,18,(u,v)=>{const w=.5+.5*Math.cos(u*2*PI*13);if(v>.955)return dunkler(t.leder,.75);if(v>.80&&v<.86||v>.89&&v<.915)return dunkler(t.musterfarbe,.80+.22*w);return dunkler(C,.68+.30*w+.05*Math.sin(v*190))},1);
   for(let i=0;i<72;i++){const u=(i+.5)/72,o=P(u,1),n=o.clone().sub(K.mitte).normalize();f.rohr([o,o.clone().add(v3(n.x*.004,-.016,n.z*.004)),o.clone().add(v3(n.x*.007+(R()-.5)*.004,-.034,n.z*.007))],[.0021,.0019,.0008],dunkler(C,.85),2,{seg:5,sub:2})}
   f.tuch.bis=f.z;// Halstuch in zwei losen Lagen, gegen den Sand hochziehbar
   for(const[e,r,ab,c]of[[.90,.0190,.030,t.weste],[1.02,.0160,.026,dunkler(t.weste,.88)]])f.rohr(reihe(44,q=>{const h=q*2*PI;return K.schulter(h,e-.05*Math.cos(h)+.06*seite(h),ab).add(v3(0,.004*Math.sin(h*3+e*9),0))}),reihe(44,q=>r*(1+.14*Math.sin(q*2*PI*4+e*20))),c,1,{seg:10,sub:1,flach:.72,deckel:0})}],
  ['becken',(f,K,t)=>{const L=dunkler(t.leder,.62);
   ring(f,q=>K.rumpf(1.000,q*2*PI,.012),.0125,L,2,{n:48,flach:.42,seg:8});ring(f,q=>K.rumpf(.972+.006*Math.sin(q*2*PI),q*2*PI,.013),.0060,t.musterfarbe,2,{n:48,flach:.6});
   // kleiner Wasserschlauch an der rechten Huefte, Beutel links
   {const o=K.rumpf(.985,-1.35,.030),q=(x,y,z)=>o.clone().add(v3(x,y,z)),c=misch(t.leder,[.36,.22,.12],.5);f.rohr([q(0,.004,0),q(-.002,-.022,0),q(-.006,-.050,0),q(-.012,-.105,.002),q(-.010,-.160,.002),q(-.002,-.195,0),q(0,-.202,0)],[.0100,.0110,.0220,.0440,.0480,.0260,.0050],c,1,{seg:14,sub:4,flach:.72,rau:.04});f.wickel(q(0,-.004,0),q(-.002,-.020,0),.0125,4,.0018,F.sehne);knochen(f,[q(0,.004,0),q(0,.012,0),q(0,.020,0),q(0,.028,0)],.0066,KN)}
   {const o=K.rumpf(.985,1.20,.022),q=(x,y,z)=>o.clone().add(v3(x,y,z));f.rohr([q(0,.004,0),q(.004,-.018,0),q(.008,-.050,.002),q(.006,-.082,.002),q(0,-.092,0)],[.0120,.0230,.0330,.0270,.0060],dunkler(t.leder,.9),2,{seg:12,sub:4,flach:.62,rau:.05});perle(f,q(.006,-.020,.020),v3(0,1,0),.0062,F.bein)}}],
  // Unterarme und Schienbeine mit Tuchstreifen umwickelt
  ...arme(0,(f,an,t)=>f.rohr(reihe(120,q=>an(.13+q*.60,q*2*PI*8,.0040+.0010*Math.sin(q*60))),.0165,dunkler(t.weste,.90),1,{seg:9,sub:1,flach:.20})),
  ...beine((f,an,t)=>{f.rohr(reihe(140,q=>an(.24+q*.62,q*2*PI*9,.0045+.0012*Math.sin(q*55))),.0230,dunkler(t.weste,.84),1,{seg:9,sub:1,flach:.18});ring(f,x=>an(.27,x*2*PI,.0120),.0036,t.musterfarbe,2,{n:30})})],
 eis:[
  ['kopf',(f,K,t)=>{const M=K.M,R=zufall(91);
   // Fellkranz um die Kapuzenoeffnung: dichte, nach aussen geneigte Haare in drei Lagen
   const ho=M.auge-.006,rand=w=>{const a=1.20*Math.cos(w),h=ho+.122*Math.sin(w);return amKopf(M,a,h,.020+.006*Math.abs(Math.cos(w)))},mitte=v3(0,ho,.055),hell=t.pelz.map(x=>Math.min(1,x*1.55));
   f.rohr(reihe(64,q=>rand(q*2*PI)),reihe(64,q=>.0150+.0020*Math.sin(q*2*PI*17)),dunkler(t.pelz,1.05),1,{seg:10,sub:1,deckel:0});
   for(const[n,l,k,c]of[[330,.034,.20,.80],[360,.032,.55,.95],[300,.026,1.0,1.08]])for(let i=0;i<n;i++){const w=(i+R())/n*2*PI,o=rand(w),aus=o.clone().sub(mitte);aus.z=0;aus.normalize();const d=aus.clone().multiplyScalar(1-k*.55).add(v3((R()-.5)*.35,(R()-.5)*.35-.10,.35+k*.75)).normalize(),q=v3(-aus.y,aus.x,0).cross(d).normalize();halm(f,o,d,q,l*(.70+.6*R()),.0085+.003*R(),dunkler(hell,c*(.82+.30*R())))}
   // Schneebrille aus Knochen mit schmalen Schlitzen, an einer Sehne
   const h=M.auge+.002;for(const g of[0,1])f.platte((u,v)=>{const x=(u-.5)*2,a=x*.98,b=.0175*(1-.45*Math.pow(Math.abs(x),3))*(1-.32*Math.exp(-x*x*60));return amKopf(M,a,h+(v-.5)*2*b*(g?-1:1),.0095+(g?-.004:.0035*Math.sin(v*PI)))},44,9,(u,v)=>{const x=Math.abs(u-.5)*2;return Math.abs(v-.5)<.075&&x>.16&&x<.74?[.006,.005,.005]:dunkler(KN,(.86+.18*Math.sin(u*60+v*9))*(v<.06||v>.94?.7:1))},2);
   for(const g of[-1,1])f.rohr(reihe(6,q=>amKopf(M,g*(.96+q*.30),h+.004*q,.010)),.0024,F.sehne,4,{seg:5,sub:1})}],
  ['brust',(f,K,t)=>{const R=zufall(93);
   // Pelzkragen, darunter Riemen ueber Kreuz und ein Anhaenger aus zwei Walrosszaehnen
   const hell=t.pelz.map(x=>Math.min(1,x*1.5));for(const[e,n,l,ab,c]of[[.60,300,.040,.016,.82],[.78,300,.038,.024,.95],[.95,240,.030,.030,1.06]])for(let i=0;i<n;i++){const h=(i+R())/n*2*PI,s=Math.abs(Math.sin(h))>.7?.10:0,o=K.schulter(h,e+s,ab),u=K.schulter(h+(R()-.5)*.14,e+s-.30,ab+.020),m=o.clone().sub(K.mitte).normalize(),d=u.sub(o).addScaledVector(m,.020).normalize(),q=m.addScaledVector(d,-m.dot(d)).normalize();halm(f,o,d,q,l*(s?.62:1)*(.7+.6*R()),.0095+.003*R(),dunkler(hell,c*(.82+.30*R())))}
   for(const g of[-1,1])f.rohr(reihe(14,q=>K.rumpf(1.375-q*.35,g*(.78-1.56*q),.036)),.0095,dunkler(t.leder,.60),2,{seg:8,sub:2,flach:.35});
   const o=K.rumpf(1.215,0,.046);perle(f,o.clone().add(v3(0,.012,.002)),v3(0,1,0),.0100,BERN,.9);for(const g of[-1,1]){const q=(x,y,z)=>o.clone().add(v3(g*x,y,z));f.rohr([q(.010,.006,0),q(.016,-.018,.006),q(.020,-.048,.010),q(.017,-.078,.008),q(.011,-.098,.002)],[.0072,.0080,.0070,.0046,.0008],KN,2,{seg:10,sub:4,flach:.75});f.wickel(q(.010,.002,0),q(.013,-.010,.003),.0086,3,.0014,t.musterfarbe)}}],
  ['becken',(f,K,t)=>{const R=zufall(95);
   ring(f,q=>K.rumpf(1.000,q*2*PI,.020),.0150,dunkler(t.leder,.62),2,{n:48,flach:.42,seg:8});knochen(f,reihe(3,q=>K.rumpf(1.000,(q-.5)*.24,.034)),.0070,KN);
   for(let i=0;i<230;i++){const a=(i+R())/230*2*PI,o=K.rumpf(.735,a,.006),n=v3(Math.sin(a),0,Math.cos(a)),d=v3(n.x*.30+(R()-.5)*.25,-1,n.z*.30+(R()-.5)*.25).normalize();halm(f,o,d,n,.030+.022*R(),.0060,dunkler(t.pelz,.70+.45*R()))}}],
  // Pelzstulpen ueber den Handgelenken, Fell und Schnuerung an den Stiefeln
  ...arme(0,(f,an,t,s)=>{const R=zufall(97+s);for(const[u0,l,c]of[[.70,.032,.85],[.77,.030,1.1]])for(let i=0;i<130;i++){const a=(i+R())/130*2*PI,o=an(u0+.03*R(),a,.004),n=o.clone().sub(an(u0+.02,a,-.02)).normalize(),z=an(u0+.16,a,.010).sub(o).normalize(),d=z.addScaledVector(n,.45).normalize();halm(f,o,d,n,l*(.70+.5*R()),.0092,dunkler(t.pelz,c*(.80+.35*R())))}ring(f,x=>an(.685,x*2*PI,.0075),.0050,t.musterfarbe,2,{n:28,flach:.6})}),
  ...beine((f,an,t,s)=>{const R=zufall(99+s);for(const[u0,l,c]of[[.10,.036,.85],[.16,.032,1.1]])for(let i=0;i<150;i++){const a=(i+R())/150*2*PI,o=an(u0+.03*R(),a,.005),n=o.clone().sub(an(u0+.02,a,-.02)).normalize(),z=an(u0+.16,a,.012).sub(o).normalize(),d=z.addScaledVector(n,.40).normalize();halm(f,o,d,n,l*(.70+.5*R()),.0100,dunkler(t.pelz,c*(.80+.35*R())))}
   for(const g of[-1,1])f.rohr(reihe(60,q=>an(.30+q*.56,g*q*2*PI*2.5,.0060)),.0040,dunkler(t.musterfarbe,.9),2,{seg:6,sub:1,flach:.5})})]};

// ---------- Anlegen ----------
const fertig=new Map;
const ORTB={vAL:'vAL',vAR:'vAR',vBL:'vBL',vBR:'vBR',hBL:'hBL',hBR:'hBR',brust:'brust',becken:'becken',kopf:'kopf'};
function geo(modell,name,i,ton,schl){let g=fertig.get(schl);if(g){fertig.delete(schl);fertig.set(schl,g);return g}
 const K=koerper(modell),[ort,bau]=TEILE[name][i],f=new Form;bau(f,K,ton);g=f.geo();const a=K.K[ort];g.translate(-a.x,-a.y,-a.z);/* Stoff (tuch.js) */if(f.tuch)g.userData.tuch={bis:f.z,...f.tuch,K,a};fertig.set(schl,g);
 // Vorrat begrenzen: beim Durchprobieren der Farben entstehen viele. Was noch getragen wird, laedt three.js von selbst neu
 if(fertig.size>120){const k=fertig.keys().next().value,x=fertig.get(k);fertig.delete(k);x.dispose()}return g}
// Leute im Lager legen den Federkragen in der Ferne ab, nur der Kopfschmuck bleibt am Umriss erkennbar
const sicht=t=>{const k=t.bild?.knapp;for(const m of t.trachtT||[])m.visible=t.l<(k&&m.userData.ort!=='kopf'?2:3)&&!m.userData.unter};
// b.tracht 0-8, b.trachtTon {weste,leder,pelz,musterfarbe}; knapp: nur Kopf und Brust (Leute im Lager, spart Auftraege)
export function trachtTeile(t,b,mat,knapp=false){
 for(const m of t.trachtT||[])m.parent?.remove(m);t.trachtT=[];
 const name=TRACHTEN[b.tracht||0],L=TEILE[name];if(!L||b.modell==='kind')return;
 const kapuze=b.modell==='jaeger'||b.modell==='heldin',ton=Object.fromEntries(Object.entries(b.trachtTon).map(([k,c])=>[k,c.map(x=>x*.62)])),farb=JSON.stringify(ton);
 L.forEach(([ort],i)=>{if(knapp&&ort!=='kopf'&&ort!=='brust'||ort==='kopf'&&name==='knochen'&&kapuze)return;
  const m=teil(geo(b.modell,name,i,ton,b.modell+name+i+farb),mat);m.name='tracht';m.userData.ort=ort;t.B[ort].add(m);t.trachtT.push(m)});
 if(!t._trLod){t._trLod=t.setzeLod;t.setzeLod=l=>{t._trLod(l);sicht(t)}}sicht(t)}
// echte Ruestung (ruestung.js) geht vor: was sie bedeckt, wird nicht doppelt getragen
export function trachtUnter(t,{brust=null,kopf=null,glieder=null}={}){for(const m of t.trachtT||[]){const o=m.userData.ort;m.userData.unter=!!(o==='brust'&&brust||o==='kopf'&&kopf||/^v/.test(o)&&glieder)}sicht(t)}
