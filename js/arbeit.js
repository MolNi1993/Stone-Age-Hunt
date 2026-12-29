// Arbeitsbewegungen der Menschen (V9): Werkzeug in beiden Haenden, Gewicht aus Beinen und Huefte, Treffer sitzen im Werkstueck.
// Raum der Figur: +x links, +y hoch, +z vorn, Masse fuer Koerpergroesse 1. Aufgerufen wie alle Haltungen als TAT[name](P,pose,H,dt), siehe sippe.js.
//
// Eine Bewegung besteht aus Stuetzstellen [u,{Felder},art]. Was fehlt, bleibt wie vorher. Zwischen ihnen laeuft eine weiche Kurve;
// art 's': steht kurz still, 'h': Treffer, wird bis dahin immer schneller und haelt schlagartig an.
// Felder: g fuehrende Hand, d Richtung des Werkzeugs vom Griff zum Kopf, h zweite Hand am Schaft (Abstand vom Griff, + zum Kopf hin),
//         l zweite Hand frei im Raum, f 0..1 wie frei sie ist, v Becken verschoben [seitlich, hoch, vor], be le br ko Winkel von Becken, Lende, Brust, Kopf
import {artVon} from './stammtafel.js';import {T} from './kern.js';import {C,v3} from './form.js';
const V=T.Vector3,kl=T.MathUtils.clamp,ss=T.MathUtils.smoothstep,mi=T.MathUtils.lerp,S_=Math.sin,PI=Math.PI;

// ---------- Beine (auch fuer sippe.js, bootleute.js) ----------
// Bein ueber Huefte, Knie und Knoechel: Huefthoehe h, Fuss zf vor dem Becken
export function bein(h,zf_,yf=.10,tilt=0){const l1=.421,l2=.405,dy=yf-h,d=Math.min(l1+l2-.004,Math.hypot(zf_,dy)),a=Math.atan2(zf_,-dy),k=Math.acos(kl((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1)),kn=PI-Math.acos(kl((l1*l1+l2*l2-d*d)/(2*l1*l2),-1,1)),t=a+k;return[-t-tilt,kn,t-kn]}
export const beine=(p,h,zl,zr,sp=.10,tilt=0,yl=.10,yr=.10)=>{const a=bein(h,zl,yl,tilt),b=bein(h,zr,yr,tilt);p.hAL=[a[0],0,sp];p.hBL=[a[1],0,0];p.hCL=[a[2],0,-sp*.6];p.hAR=[b[0],0,-sp];p.hBR=[b[1],0,0];p.hCR=[b[2],0,sp*.6]};
export const knie=(p,h,sp=.09)=>{const a=-Math.acos(kl((h-.075)/.42,-1,1));for(const[s,q]of[['L',1],['R',-1]]){p['hA'+s]=[a,0,sp*q];p['hB'+s]=[1.56-a,0,0];p['hC'+s]=[1.15,0,0]}};

// ---------- Kurven ----------
const FELD={g:[0,3],d:[3,3],v:[6,3],be:[9,3],le:[12,3],br:[15,3],ko:[18,3],h:[21,1],l:[22,3],f:[25,1]},N=26;
export function ablauf(K,o={}){
 const W=[],U=[],A=[],w0=new Float32Array(N);w0[5]=1;let w=w0;
 for(const[u,q,art]of K){w=w.slice();for(const k in q){const[i,n]=FELD[k];for(let j=0;j<n;j++)w[i+j]=n>1?q[k][j]:q[k]}W.push(w);U.push(u);A.push(art||'')}
 if(U.at(-1)<1){W.push(W[0]);U.push(1);A.push(A[0])}
 const n=U.length,ein=[],aus=[];
 for(let i=0;i<n;i++){
  const a=i?i-1:n-2,b=i<n-1?i+1:1,ua=i?U[i]-U[a]:1-U[n-2],ub=i<n-1?U[b]-U[i]:U[1],E=new Float32Array(N),S=new Float32Array(N);
  for(let j=0;j<N;j++){
   const s1=(W[i][j]-W[a][j])/ua,s2=(W[b][j]-W[i][j])/ub;
   if(A[i]==='s')continue;
   if(A[i]==='h'){E[j]=2*s1;continue}
   // gleichmaessig weiter; kehrt der Wert um, dann ohne Ueberschwingen
   E[j]=S[j]=s1*s2<=0?0:(s1*ub+s2*ua)/(ua+ub)}
  ein.push(E);aus.push(S)}
 return{U,W,ein,aus,treffer:U.filter((_,i)=>A[i]==='h'),...o}}
export function lies(A,u,o){
 const{U,W,ein,aus}=A;let i=0;while(i<U.length-2&&u>U[i+1])i++;
 const L=U[i+1]-U[i],t=kl((u-U[i])/L,0,1),t2=t*t,t3=t2*t,a=2*t3-3*t2+1,b=t3-2*t2+t,c=3*t2-2*t3,d=t3-t2,P=W[i],Q=W[i+1],m=aus[i],n=ein[i+1];
 for(let j=0;j<N;j++)o[j]=a*P[j]+b*L*m[j]+c*Q[j]+d*L*n[j];
 return o}

// ---------- Werkzeuge ----------
// l: vom Griff bis zum Kopf, t: wie weit die Schneide neben dem Schaft liegt
const WZ={hacke:{l:.52,t:.165},axtlang:{l:.56,t:.125},schlegel:{l:.40,t:.095},stampfer:{l:1.24,t:0},schaufel:{l:1.33,t:0}};
const X=new V(1,0,0),_d=new V,_k=new V;
// wo die Hand sein muss, damit die Schneide bei Richtung d genau Z trifft
const treff=(Z,d,w)=>{_d.set(...d).normalize();_k.crossVectors(X,_d).normalize();return[Z[0]-_d.x*w.l-_k.x*w.t,Z[1]-_d.y*w.l-_k.y*w.t,Z[2]-_d.z*w.l-_k.z*w.t]};

const riemen=(f,a,b,r)=>f.wickel(v3(0,0,a),v3(0,0,b),r,Math.max(6,Math.round(Math.abs(a-b)*190)),.0021,C.leder);
const FLEISCH=[.165,.040,.027],SEHNE=[.52,.42,.28];
export const WERKZEUG={
 // Dechsel: Klinge quer zum Schaft, zum Aushoehlen
 hacke(f){
  f.rohr([v3(0,0,.23),v3(.003,.004,.05),v3(-.002,-.003,-.18),v3(0,0,-.40),v3(0,.012,-.53)],[.0185,.0160,.0165,.0190,.0270],C.holz,0,{seg:12,sub:6,flach:.9,rau:.04});
  f.rohr([v3(0,.045,-.535),v3(0,-.005,-.540),v3(0,-.075,-.515)],[.026,.031,.020],C.holz,0,{seg:11,sub:4,rau:.05});
  f.klinge(v3(0,-.030,-.545),v3(0,-1,.10).normalize(),v3(1,0,0),.150,.082,.030,33,C.stein,t=>t<.3?.70+t*.5:t>.92?.86:.85+.15*t);
  for(const y of[-.030,-.058])f.wickel(v3(0,y+.012,-.533),v3(0,y-.012,-.527),.0335,5,.0026,C.sehne);
  riemen(f,.20,.02,.0185)},
 // lange Axt fuer beide Haende
 axtlang(f){
  f.rohr([v3(0,0,.24),v3(.003,.005,.04),v3(-.003,-.004,-.24),v3(0,.002,-.56),v3(0,.004,-.66)],[.0190,.0165,.0170,.0225,.0190],C.holz,0,{seg:12,sub:6,flach:.86,rau:.04});
  f.klinge(v3(0,.070,-.565),v3(0,-1,0),v3(0,0,1),.205,.088,.036,21,C.stein,t=>t<.25?.58+t*.8:t>.93?.80:.78+.32*(t-.25));
  for(const s of[-1,1]){f.wickel(v3(s*.004,.022,-.60),v3(-s*.004,-.022,-.53),.0275,8,.0022,C.sehne);f.wickel(v3(0,0,-.565+s*.055),v3(0,0,-.565+s*.032),.0245,7,.0020,C.sehne)}
  riemen(f,.21,.03,.0190)},
 // Holzschlegel aus einem Aststueck
 schlegel(f){
  f.rohr([v3(0,0,.12),v3(.002,.002,-.08),v3(0,0,-.30),v3(0,0,-.46)],[.0170,.0155,.0175,.0190],C.holz,0,{seg:11,sub:5,rau:.04});
  f.rohr([v3(0,.105,-.40),v3(0,.095,-.40),v3(.002,0,-.40),v3(0,-.085,-.40),v3(0,-.097,-.40)],[.050,.060,.064,.061,.052],[.36,.25,.145],0,{seg:15,sub:4,rau:.05});
  for(const y of[-.055,.060])f.wickel(v3(0,y+.008,-.40),v3(0,y-.008,-.40),.0655,3,.0030,C.leder);
  riemen(f,.09,-.05,.0175)},
 // Stampfer: Stange mit dickem Fuss, zum Festmachen der Erde um die Pfaehle
 stampfer(f){
  f.rohr([v3(0,0,.34),v3(.006,.004,-.10),v3(-.004,-.003,-.60),v3(0,0,-.92),v3(0,0,-1.02),v3(0,0,-1.24)],[.0230,.0215,.0225,.0260,.0560,.0620],C.holz,0,{seg:13,sub:6,rau:.05});
  f.wickel(v3(0,0,-1.03),v3(0,0,-1.08),.0615,4,.0035,C.leder)},
 // Schaufel: Schulterblatt an einem Stiel
 schaufel(f){
  f.rohr([v3(0,0,.12),v3(.004,.004,-.30),v3(-.003,-.004,-.75),v3(0,.006,-1.12)],[.0175,.0165,.0170,.0165],C.holz,0,{seg:11,sub:6,rau:.04});
  f.platte((u,w)=>{const x=(u-.5)*2,b=.045+.075*Math.pow(w,.7)*(w>.92?1-(w-.92)*2.2:1);return v3(x*b,.018-.030*(1-x*x)*S_(w*2.6)-.004,-1.02-.31*w)},10,12,C.knochen,2);
  f.platte((u,w)=>{const x=(.5-u)*2,b=.045+.075*Math.pow(w,.7)*(w>.92?1-(w-.92)*2.2:1);return v3(x*b,.010-.030*(1-x*x)*S_(w*2.6)-.004,-1.02-.31*w)},10,12,C.knochen,2);
  f.wickel(v3(0,.004,-1.02),v3(0,.004,-1.11),.0235,9,.0026,C.sehne)},
 // gespaltenes Scheit, quer vor dem Bauch getragen
 scheit(f){f.rohr([v3(0,0,.17),v3(.004,.006,0),v3(-.004,-.002,-.30),v3(0,0,-.50)],[.050,.054,.052,.047],[.40,.275,.16],0,{seg:7,sub:4,rau:.10});f.rohr([v3(-.004,.014,.165),v3(0,.018,-.18),v3(-.004,.014,-.495)],[.046,.049,.043],[.20,.125,.075],0,{seg:7,sub:4,rau:.12})},
 // Streifen Fleisch, haengt aus der Hand
 fleisch(f){for(const[x,l,w,p]of[[-.028,.40,.030,0],[.030,.33,.034,2]])f.platte((u,q)=>v3(x+(u-.5)*w*2*(1-.35*q)+.012*S_(q*5+p),.006*S_(q*7+p)+(u-.5)*.010,.05-l*q),4,9,FLEISCH,1)},
 // zwei Fische am Schwanz, bei den Ottern statt der Fleischstreifen
 fische(f){for(const[x,l]of[[-.032,.36],[.034,.31]]){f.rohr([v3(x,.03,0),v3(x,-.05,.004),v3(x,-l*.45,.006),v3(x,-l*.8,.003),v3(x,-l,0)],[.006,.013,.030,.024,.006],[.40,.42,.42],1,{seg:9,sub:4,flach:.45});f.platte((u,w)=>v3(x+(u-.5)*(.012+.055*w),.03+.05*w,(u-.5)*.004),4,3,[.34,.35,.35],1)}},
 // Fleisch am Knochen zum Essen
 bissen(f){f.rohr([v3(0,.0,.055),v3(0,.004,.0),v3(0,0,-.10)],[.012,.0095,.012],C.knochen,2,{seg:8,sub:3});f.rohr([v3(0,.0,-.035),v3(.004,.006,-.070),v3(0,.002,-.115),v3(0,0,-.145)],[.014,.036,.034,.012],[.17,.066,.034],1,{seg:10,sub:4,rau:.16})},
 muehle(f){f.rohr([v3(0,-.03,0),v3(0,.06,0),v3(0,.118,0),v3(0,.148,0)],[.18,.205,.20,.15],[.20,.185,.165],2,{seg:14,sub:4,rau:.12});f.rohr([v3(0,.144,0),v3(0,.151,0)],[.13,.10],[.34,.30,.22],2,{seg:12,sub:1,rau:.05})},
 reibstein(f){f.rohr([v3(0,0,.035),v3(0,.004,-.03),v3(0,.004,-.11),v3(0,0,-.175)],[.020,.044,.046,.022],[.27,.245,.21],2,{seg:11,sub:4,rau:.10,flach:.72})},
 // Buschel Unkraut mit Wurzeln
 kraut(f){for(let i=0;i<9;i++){const a=i*2.4,r=.010+.004*(i%3),l=.13+.05*((i*7)%5)/4;f.rohr([v3(S_(a)*r*.4,Math.cos(a)*r*.4,.02),v3(S_(a)*r,Math.cos(a)*r,-.04),v3(S_(a)*(r+.045),Math.cos(a)*(r+.045),-l)],[.0024,.0030,.0008],[.17+.05*(i%3),.24+.04*(i%2),.07],1,{seg:4,sub:3})}for(let i=0;i<6;i++){const a=i*1.05;f.rohr([v3(0,0,.02),v3(S_(a)*.018,Math.cos(a)*.018,.055),v3(S_(a)*.030,Math.cos(a)*.030,.090)],[.0028,.0018,.0005],[.20,.13,.08],1,{seg:4,sub:2})}},
 // Knochennadel und Fell im Schoss
 nadel(f){f.rohr([v3(0,0,.030),v3(0,0,-.055)],[.0022,.0008],C.knochen,2,{seg:5})},
 fell(f){for(const s of[1,-1])f.platte((u,w)=>{const x=(u-.5)*.46,y=(w-.5)*.36,r=Math.max(Math.abs(u-.5),Math.abs(w-.5))*2;return v3(s*x,-.030-.10*Math.pow(Math.abs(u-.5)*2,2)-.05*Math.pow(Math.max(0,w-.6)*2.5,2)+.008*S_(x*31+y*17)-(s<0?.006:0),-.06+y*(1-.08*S_(u*9)))},12,10,(u,w)=>s>0?[.52,.37,.23]:[.30,.20,.12],1)},
 // Faden und Seil: Laenge 1 entlang -z, wird bis zum Ziel gestreckt
 faden(f){f.rohr([v3(0,0,0),v3(0,-.012,-.5),v3(0,0,-1)],.0012,SEHNE,4,{seg:4,sub:4,deckel:0})},
 seil(f){f.rohr([v3(0,0,0),v3(0,-.006,-.5),v3(0,0,-1)],.0075,[.36,.27,.16],4,{seg:6,sub:4,deckel:0})},
 seil2(f){WERKZEUG.seil(f)},
 // Fleischspiess ueber dem Feuer
 bratspiess(f){f.rohr([v3(0,0,.16),v3(.003,.003,-.30),v3(0,0,-.78)],[.0095,.0090,.0060],C.hell,0,{seg:7,sub:5,rau:.04});for(let k=0;k<3;k++){const z=-.50-k*.088;f.rohr([v3(0,0,z+.040),v3(.004,.003,z+.014),v3(-.003,.002,z-.014),v3(0,0,z-.040)],[.014,.040,.037,.012],[.18,.062,.030],1,{seg:9,sub:3,rau:.18})}},
 // Schaber: Klinge im Knochengriff, quer gefuehrt
 schaber2(f){f.rohr([v3(0,.0,.055),v3(.002,.003,-.02),v3(0,0,-.115)],[.0145,.0165,.0150],C.knochen,2,{seg:10,sub:4});f.klinge(v3(0,-.004,-.100),v3(0,-.25,-1).normalize(),v3(1,0,0),.085,.082,.016,17);f.wickel(v3(0,0,-.082),v3(0,0,-.112),.0175,6,.0018,C.sehne)},
 // Dornenzweige, gebuendelt
 dornen(f){for(let i=0;i<8;i++){const a=i*2.4,r=.02+.010*(i%3),x=S_(a)*r,y=Math.cos(a)*r,l=.55+.12*((i*7)%5)/4;f.rohr([v3(x,y,.10),v3(x*1.4,y*1.4,-.24),v3(x*4.2,y*4.2+.03,-l)],[.0085,.0075,.0030],[.23,.15,.095],0,{seg:5,sub:3,rau:.06});for(let k=0;k<7;k++){const t=.18+k*.11,z=-l*t-.05,q=1.4+2.8*t*t,b=a+k*1.9;f.rohr([v3(x*q,y*q+.03*t,z),v3(x*q+S_(b)*.05,y*q+.03*t+Math.cos(b)*.05,z-.02)],[.0036,.0005],[.27,.17,.10],0,{seg:3,sub:1})}}f.wickel(v3(0,0,-.03),v3(0,0,.02),.040,4,.0045,C.leder)},
 // ---- steht am Boden vor der Person: Ursprung am Boden, -z zeigt von ihr weg ----
 // Hackklotz mit einem Scheit darauf (klotz) oder daneben zwei Haelften (klotzleer)
 klotz(f){WERKZEUG.klotzleer(f,0);f.rohr([v3(0,.40,0),v3(.004,.55,.003),v3(0,.70,0)],[.066,.064,.061],[.30,.195,.115],0,{seg:10,sub:3,rau:.07})},
 klotzleer(f,halb=1){for(const[x,z,n]of[[-.45,.42,1],[-.60,.30,.85],[-.62,.50,1.1]])f.rohr([v3(x,-.02,z),v3(x+.006,.17,z-.004),v3(x+.012,.33,z)],[.050,.052,.047],[.37*n,.25*n,.145*n],0,{seg:7,sub:2,rau:.09});f.rohr([v3(0,-.06,0),v3(.006,.20,.004),v3(0,.40,0)],[.205,.190,.196],[.215,.140,.090],0,{seg:17,sub:4,rau:.055});f.platte((u,w)=>{const a=u*PI*2,r=.190*w;return v3(Math.cos(a)*r,.402+.003*S_(a*7+w*9),-S_(a)*r)},22,5,(u,w)=>{const n=.82+.18*S_(w*43);return[.42*n,.30*n,.18*n]},0);
  if(halb)for(const[x,z,a]of[[.27,.05,.5],[-.29,-.07,-.9]])f.rohr([v3(x-S_(a)*.15,.045,z-Math.cos(a)*.15),v3(x+S_(a)*.15,.050,z+Math.cos(a)*.15)],[.050,.047],[.42,.30,.175],0,{seg:5,sub:2,rau:.10});
  for(let i=0;i<16;i++){const a=i*2.4,r=.25+.022*i,x=S_(a)*r,z=Math.cos(a)*r;f.rohr([v3(x,.010,z),v3(x+.035*Math.cos(a*3),.016,z+.035*S_(a*3))],[.0075,.0040],[.44,.31,.19],0,{seg:4,sub:1})}},
 // Balken auf zwei gekreuzten Boecken, oben ein Pflock
 bock(f){f.rohr([v3(-.95,.72,0),v3(0,.735,.004),v3(.95,.72,0)],[.088,.092,.085],[.33,.22,.13],0,{seg:12,sub:5,rau:.05});for(const x of[-.62,.62]){for(const s of[-1,1])f.rohr([v3(x+s*.02,-.05,s*.30),v3(x,.45,s*-.02),v3(x-s*.02,.86,s*-.22)],[.030,.028,.024],[.26,.17,.10],0,{seg:8,sub:3,rau:.06});f.wickel(v3(x-.03,.60,0),v3(x+.03,.60,0),.052,5,.006,C.leder)}f.rohr([v3(0,.70,0),v3(0,.99,0)],[.018,.022],[.44,.31,.19],0,{seg:8,sub:1})},
 // aufgelockerte Erde um einen Pfahlfuss
 erdring(f){f.platte((u,w)=>{const a=u*PI*2,r=.05+.36*w;return v3(Math.cos(a)*r*1.25,.050*S_(PI*Math.min(1,w*1.05))*(1+.35*S_(a*5+w*3))-.012*w,-S_(a)*r)},26,6,(u,w)=>{const n=.75+.35*S_(u*57+w*31);return[.17*n,.115*n,.075*n]},1)},
 erdhaufen(f){f.platte((u,w)=>{const a=u*PI*2,r=.52*w;return v3(Math.cos(a)*r,.26*(1-w*w)*(1+.16*S_(a*3+w*5)+.10*S_(a*7))-.02,-S_(a)*r)},28,8,(u,w)=>{const n=.72+.4*S_(u*71+w*43);return[.17*n,.115*n,.075*n]},1)},
 erde(f){f.rohr([v3(0,.012,.05),v3(.006,.030,0),v3(0,.030,-.07),v3(0,.010,-.13)],[.020,.062,.066,.025],[.155,.105,.070],1,{seg:9,sub:4,rau:.22,flach:.62})},
 // kleiner Stoss Scheite, den man auf- oder abbaut
 stapel(f){for(let i=0;i<9;i++){const r=i<4?0:i<7?1:2,k=i<4?i-1.5:i<7?i-5:i-7.5,n=.85+.3*((i*7)%5)/4;f.rohr([v3(-.30,.055+r*.095,k*.115),v3(0,.058+r*.095,k*.115+.006),v3(.30,.055+r*.095,k*.115)],[.050,.053,.049],[.31*n,.205*n,.12*n],0,{seg:7,sub:2,rau:.10})}},
 // flacher Korb mit Fleischstreifen
 korbflach(f){for(let i=0;i<5;i++){const q=.17+.018*i;f.rohr(Array.from({length:21},(_,k)=>{const a=k/20*PI*2;return v3(Math.cos(a)*q,.02+i*.036+.004*Math.cos(a*6+i*PI),S_(a)*q)}),.0125,[.40,.28,.15],0,{seg:5,sub:1,deckel:0})}f.platte((u,w)=>{const a=u*PI*2,r=.17*w;return v3(Math.cos(a)*r,.10+.020*S_(a*4+w*7),-S_(a)*r)},18,4,(u,w)=>FLEISCH.map(e=>e*(.7+.5*Math.abs(S_(u*37+w*11)))),1)}};

// ---------- Ablauf je Person ----------
const o1=new Float32Array(N),o2=new Float32Array(N);
// Taktgeber: Folge gleicher Takte, dazwischen eine Pause. q: T Dauer eines Takts, n [von,bis] Takte bis zur Pause, pause {A,T,D}, streu seitlicher Versatz je Takt
// Liefert die Felder dieses Bilds. P.ab merkt sich den Stand; beiTreffer kommt bei jedem 'h'
function spiele(P,A,dt,q){
 let z=P.ab;if(!z||z.name!==q.name||P.tatT<=dt*1.5){z=P.ab={name:q.name,u:q.ab||0,n:zahl(P,q.n,0),T:q.T,p:0,k:0,dx:0,zx:0,i:0,l:0}}
 if(z.p>0){z.p-=dt;z.k=Math.min(1,z.k+dt/.55);if(z.p<.55)z.k=Math.min(z.k,Math.max(0,z.p/.55))}
 else{z.k=0;const u0=z.u;z.u+=dt/z.T;
  for(const t of A.treffer)if(u0<t&&z.u>=t)q.beiTreffer?.(t,z);
  if(z.u>=1){z.u%=1;z.i++;z.T=q.T*(.93+.14*wurf(P,z.i));z.zx=q.schritt?q.schritt[z.i%q.schritt.length]:(wurf(P,z.i+40)-.5)*2*(q.streu||0);
   if(q.pause&&--z.n<=0){z.n=zahl(P,q.n,z.i);z.u=0;z.p=z.pd=q.pause.D*(.75+.5*wurf(P,z.i+9));z.art=wurf(P,z.i+3)}}}
 z.dx+=(z.zx-z.dx)*(1-Math.exp(-dt*5));
 lies(A,z.u,o1);
 if(z.k>0){lies(q.pause.A,kl((z.pd-z.p)/z.pd,0,1),o2);const k=ss(z.k,0,1);for(let j=0;j<N;j++)o1[j]+=(o2[j]-o1[j])*k}
 o1[0]+=z.dx;o1[6]+=z.dx*.35;return o1}
const wurf=(P,i)=>{const x=S_((P.art||0)*12.9898+(P.s||0)*3.1+i*78.233)*43758.5453;return x-Math.floor(x)};
const zahl=(P,n,i)=>n?n[0]+Math.floor(wurf(P,i+17)*(n[1]-n[0]+1)):1e9;
const _g=new V,_r=new V,_l=new V;
// Felder auf die Figur legen. ding: Werkzeug in der fuehrenden Hand, o: Zusatz fuer lege()
function setze(P,p,H,w,ding,o={}){
 const li=P.links?-1:1,r=li>0?'R':'L',l=li>0?'L':'R',v3_=(i,s)=>[w[i],w[i+1]*s,w[i+2]*s];
 p.becken=v3_(9,li);p.lende=v3_(12,li);p.brust=v3_(15,li);p.kopf=v3_(18,li);
 P.ver=[w[6]*li,w[7],w[8]];P.tempo=42;
 _g.set(w[0],w[1],w[2]);_r.set(w[3],w[4],w[5]).normalize();
 _l.copy(_g).addScaledVector(_r,w[21]);const f=kl(w[25],0,1);if(f>0)_l.lerp(_k.set(w[22],w[23],w[24]),f);
 H[r].set(_g.x*li,_g.y,_g.z);H[l].set(_l.x*li,_l.y,_l.z);P.nutz.L=P.nutz.R=1;
 if(ding){P.halt(P,r,ding,[_r.x*li,_r.y,_r.z]);if(P.greif[r])P.greif[r][2]={kante:1,h:f<.02&&o.zwei!==false?w[21]:null,...o,zwei:undefined}}
 return{r,l,li}}
// Fuesse [links x, z, rechts x, z], gespiegelt fuer Linkshaender
const fuesse=(P,lx,lz,rx,rz)=>{P.fuss=P.links?[-rx,rz,-lx,lz]:[lx,lz,rx,rz]};
const vorn=(P,name,x,z,yaw=0,y=0)=>{P.vorn=[name,P.links?-x:x,z,yaw,y]};
const melde=(P,art,x,y,z)=>P.S.beiWerk?.(P,art,P.links?-x:x,y,z);

// ---------- Bewegungen ----------
const merk=new Map,einmal=(k,f)=>{let a=merk.get(k);if(!a)merk.set(k,a=f());return a};
// beidhaendiger Hieb von oben ueber die Schulter auf Z. w: Werkzeug, tief: wie weit der Koerper mitgeht
const hieb=(Z,w,tief=1)=>{
 const d=[.05,-.24,.97],g=treff(Z,d,w),up=[g[0]-.01,g[1]+.05,g[2]-.03];
 return[
  [0,{g:[g[0]-.02,g[1]+.13,g[2]+.02],d:[.05,.08,1],h:-.17,v:[0,-.07*tief,-.05],be:[.06,0,0],le:[.28*tief,0,0],br:[.14,0,0],ko:[.10,0,0]}],
  [.20,{g:[-.08,1.16,.37],d:[0,.62,.78],v:[0,-.02,-.02],be:[.02,-.05,0],le:[.10,-.03,0],br:[.04,-.08,0],ko:[.08,.06,0]}],
  [.42,{g:[-.17,1.50,.10],d:[-.10,.60,-.79],v:[-.035,.005,-.06],be:[-.03,-.10,0],le:[-.08,-.08,0],br:[-.12,-.22,.03],ko:[.10,.20,0]},'s'],
  [.60,{g:[-.10,1.40,.38],d:[-.02,.72,.69],v:[.01,-.03,.02],be:[.02,.02,0],le:[.10,.02,0],br:[.05,-.02,0],ko:[.10,.02,0]}],
  [.69,{g,d,v:[.02,-.12*tief,-.02],be:[.08,.06,0],le:[.44*tief,.05,0],br:[.24,.04,0],ko:[.02,-.04,0]},'h'],
  [.77,{g:[g[0],g[1]+.012,g[2]-.004],v:[.015,-.11*tief,-.03]},'s'],
  [.88,{g:up,d:[.05,-.10,1],v:[0,-.085*tief,-.07],be:[.05,.02,0],le:[.34*tief,.02,0],br:[.18,0,0],ko:[.06,0,0]}]]};
// Pause: auf das Werkzeug gestuetzt, mit dem Unterarm ueber die Stirn, umsehen
const PAUSE_AXT=ablauf([
 [0,{g:[-.16,.98,.24],d:[.10,-.62,.78],h:-.17,l:[.10,1.05,.22],f:0,v:[0,-.01,0],be:[0,0,0],le:[.04,0,0],br:[.02,0,0],ko:[0,0,0]}],
 [.22,{g:[-.20,.92,.18],d:[.06,-.90,.42],l:[.07,1.60,.17],f:1,ko:[-.10,-.10,0],br:[-.04,.10,0]}],
 [.42,{l:[-.05,1.62,.16],ko:[-.12,.12,0]}],
 [.60,{l:[.22,1.02,.16],ko:[-.06,.45,0],br:[-.02,.12,0]},'s'],
 [.80,{l:[.20,1.00,.18],ko:[-.02,-.25,0],br:[0,-.06,0]},'s'],
 [.94,{l:[.10,1.00,.24],f:.6,ko:[.04,0,0],br:[.02,0,0]}]]);
const PAUSE_STANGE=ablauf([
 [0,{g:[-.10,1.22,.36],d:[0,-1,.04],h:.12,v:[0,-.01,.02],be:[.02,0,0],le:[.06,0,0],br:[.04,0,0],ko:[0,0,0],l:[.07,1.58,.17],f:0}],
 [.20,{g:[-.08,1.24,.34],f:1,ko:[-.08,-.10,0]}],
 [.38,{l:[-.05,1.61,.16],ko:[-.10,.10,0]}],
 [.56,{f:0,h:.10,v:[.03,-.01,.05],le:[.10,0,0],ko:[-.04,.45,0]},'s'],
 [.80,{v:[-.03,-.01,.05],ko:[-.02,-.40,0]},'s']]);

const STAMPF=ablauf([
 [0,{g:[-.05,1.24,.42],d:[0,-1,.03],h:.36,v:[0,-.06,-.03],be:[.06,0,0],le:[.18,0,0],br:[.12,0,0],ko:[.20,0,0]}],
 [.36,{g:[-.05,1.50,.39],v:[0,0,0],be:[0,0,0],le:[.02,0,0],br:[-.02,0,0],ko:[.24,0,0]}],
 [.47,{g:[-.05,1.55,.38],v:[0,.008,.01],le:[-.02,0,0],br:[-.05,0,0]},'s'],
 [.64,{g:[-.05,1.215,.43],v:[0,-.11,-.04],be:[.08,0,0],le:[.26,0,0],br:[.16,0,0],ko:[.14,0,0]},'h'],
 [.73,{g:[-.05,1.232,.425],v:[0,-.10,-.04]},'s']]);

const GRAB=ablauf([
 [0,{g:[-.13,1.14,.10],d:[.03,-.70,.72],h:.44,v:[0,-.02,0],be:[.03,0,0],le:[.12,0,0],br:[.08,0,0],ko:[.14,0,0]}],
 [.10,{g:[-.14,1.24,.06],d:[.02,-.76,.65],v:[0,0,-.02],le:[.06,0,0],br:[.04,0,0]},'s'],
 [.20,{g:[-.12,1.00,.12],d:[.02,-.82,.57],v:[0,-.13,.03],be:[.10,0,0],le:[.40,0,0],br:[.24,0,0],ko:[.02,0,0]},'h'],
 [.27,{g:[-.12,.985,.12]},'s'],
 [.39,{g:[-.14,.82,-.06],d:[.03,-.52,.85],v:[0,-.17,-.11],be:[.10,-.04,0],le:[.42,0,0],br:[.22,0,0]}],
 [.52,{g:[-.17,.98,.02],d:[.14,-.20,.97],v:[-.02,-.06,-.05],be:[.02,-.06,0],le:[.16,-.04,0],br:[.10,-.06,0],ko:[.10,.05,0]}],
 [.63,{g:[-.10,1.02,.16],d:[.66,-.02,.75],v:[.02,-.05,-.02],be:[.02,.20,0],le:[.12,.16,0],br:[.08,.24,0],ko:[.04,.15,0]}],
 [.70,{g:[-.03,1.07,.22],d:[.88,.12,.46],v:[.05,-.02,.02],be:[0,.30,0],le:[.06,.20,0],br:[.02,.32,0],ko:[.02,.18,0]},'h'],
 [.77,{g:[-.03,1.06,.21],d:[.88,.08,.48]},'s'],
 [.90,{g:[-.11,1.12,.13],d:[.34,-.42,.84],v:[0,-.02,0],be:[.02,.06,0],le:[.10,.04,0],br:[.06,.06,0],ko:[.10,0,0]}]]);

const BIND=ablauf([
 [0,{g:[-.17,1.12,.36],l:[.17,1.12,.36],f:1,v:[0,-.01,.02],be:[.02,0,0],le:[.08,0,0],br:[.08,0,0],ko:[.10,0,0]}],
 [.11,{g:[-.03,1.29,.40],l:[.04,.99,.42],br:[.08,.08,0]}],
 [.22,{g:[.12,1.14,.40],l:[-.10,1.12,.38],br:[.10,.10,0]}],
 [.33,{g:[-.02,.98,.42],l:[.02,1.28,.40],br:[.10,0,0]}],
 [.44,{g:[-.17,1.12,.37],l:[.17,1.13,.37],br:[.08,-.06,0]}],
 [.54,{g:[-.20,1.10,.32],l:[.20,1.10,.32],br:[.08,0,0]},'s'],
 [.64,{g:[-.29,1.08,.10],l:[.29,1.08,.10],v:[0,-.06,-.12],be:[-.05,0,0],le:[-.06,0,0],br:[-.10,0,0],ko:[.20,0,0]},'h'],
 [.78,{g:[-.30,1.07,.09],l:[.30,1.07,.09],v:[0,-.07,-.13]},'s']]);

const GLAETT=ablauf([
 [0,{g:[.02,1.12,.30],l:[.15,1.13,.24],d:[-.10,-.45,.85],f:1,v:[0,-.01,.01],be:[.02,0,0],le:[.07,0,0],br:[.09,.03,0],ko:[.20,.08,0]}],
 [.46,{g:[-.24,1.05,.50],br:[.10,-.08,0],ko:[.18,-.06,0]}],
 [.58,{g:[-.25,1.09,.47]}]]);

// Scheit rechts aufnehmen, links vorn ablegen. h: Abstand der Haende am Holz
const LEG=ablauf([
 [0,{g:[-.17,.95,.27],d:[1,0,0],h:.34,v:[0,0,0],be:[0,0,0],le:[.05,0,0],br:[.04,0,0],ko:[.05,0,0]}],
 [.15,{g:[-.44,.33,.34],d:[1,-.05,.10],v:[-.10,-.42,-.10],be:[.22,-.18,0],le:[.44,-.14,0],br:[.28,-.10,0],ko:[-.10,0,0]}],
 [.21,{g:[-.44,.26,.36],v:[-.10,-.46,-.10],le:[.50,-.14,0]},'s'],
 [.27,{g:[-.42,.30,.34]}],
 [.42,{g:[-.20,.92,.28],d:[1,.02,0],v:[0,-.02,-.03],be:[-.02,0,0],le:[-.02,0,0],br:[.02,.04,0],ko:[.08,.05,0]}],
 [.54,{g:[-.12,.90,.32],d:[1,0,-.06],v:[.03,-.04,0],be:[.04,.12,0],le:[.10,.06,0],br:[.08,.05,0]}],
 [.70,{g:[-.02,.50,.42],d:[1,0,-.12],v:[.06,-.36,-.10],be:[.20,.16,0],le:[.42,.10,0],br:[.26,.06,0],ko:[-.08,0,0]}],
 [.75,{g:[-.02,.43,.44],v:[.06,-.40,-.10],le:[.46,.10,0]},'h'],
 [.81,{g:[-.04,.46,.42]},'s'],
 [.94,{g:[-.17,.90,.28],d:[1,0,0],v:[0,-.02,0],be:[0,0,0],le:[.08,0,0],br:[.05,0,0],ko:[.04,0,0]}]]);

const HAENG=ablauf([
 [0,{g:[-.12,1.02,.28],l:[.12,1.02,.28],d:[0,-1,.05],f:1,v:[0,0,0],be:[0,0,0],le:[.03,0,0],br:[.02,0,0],ko:[.06,0,0]}],
 [.14,{g:[-.30,.44,.36],l:[-.14,.42,.38],v:[-.08,-.30,-.08],be:[.18,-.20,0],le:[.42,-.12,0],br:[.24,-.10,0],ko:[-.02,0,0]}],
 [.20,{g:[-.30,.38,.37],l:[-.14,.37,.39],v:[-.08,-.33,-.08],le:[.46,-.12,0]},'s'],
 [.38,{g:[-.10,1.12,.30],l:[.08,1.10,.30],v:[0,-.01,-.02],be:[-.01,0,0],le:[0,0,0],br:[0,0,0],ko:[-.05,0,0]}],
 [.52,{g:[-.06,1.66,.40],l:[.10,1.63,.40],v:[0,.012,.05],be:[-.02,0,0],le:[-.05,0,0],br:[-.08,0,0],ko:[-.26,0,0]}],
 [.60,{g:[-.05,1.62,.44],l:[.10,1.60,.44]},'s'],
 [.70,{g:[-.12,1.58,.42],l:[.06,1.50,.44]},'s'],
 [.78,{g:[-.08,1.54,.43],l:[.09,1.58,.42]}],
 [.92,{g:[-.12,1.10,.30],l:[.12,1.10,.30],v:[0,0,.01],le:[.02,0,0],br:[0,0,0],ko:[-.04,0,0]}]]);

const HECKE=ablauf([
 [0,{g:[-.10,1.00,.28],d:[.10,.25,1],h:.20,v:[0,-.02,-.02],be:[.02,0,0],le:[.08,0,0],br:[.06,0,0],ko:[.10,0,0]}],
 [.16,{g:[-.36,.42,.34],d:[-.30,-.15,1],v:[-.08,-.32,-.08],be:[.18,-.22,0],le:[.42,-.14,0],br:[.26,-.10,0],ko:[-.04,0,0]}],
 [.22,{g:[-.37,.36,.35],v:[-.08,-.35,-.08]},'s'],
 [.40,{g:[-.16,1.08,.16],d:[.05,.20,1],v:[-.02,0,-.09],be:[-.03,-.08,0],le:[-.02,-.05,0],br:[-.02,-.12,0],ko:[.10,.10,0]},'s'],
 [.52,{g:[-.06,.98,.46],d:[.05,-.05,1],v:[.02,-.06,.10],be:[.08,.05,0],le:[.22,.05,0],br:[.16,.05,0],ko:[.02,0,0]},'h'],
 [.60,{g:[-.06,1.00,.40],v:[.01,-.05,.07]}],
 [.68,{g:[-.05,.92,.47],d:[.05,-.15,1],v:[.02,-.09,.10],le:[.28,.05,0]},'h'],
 [.76,{g:[-.05,.93,.46]},'s']]);

// kniend: Unkraut ziehen und zur Seite werfen
const JAET=ablauf([
 [0,{g:[-.10,.30,.50],l:[.17,.07,.56],d:[0,.30,1],f:1,be:[.30,0,0],le:[.40,0,0],br:[.24,0,0],ko:[-.02,0,0]}],
 [.18,{g:[-.03,.10,.66],le:[.52,.06,0],br:[.30,.04,0],ko:[-.08,0,0]}],
 [.28,{g:[-.03,.075,.67]},'s'],
 [.36,{g:[-.04,.11,.65],le:[.50,.05,0]}],
 [.44,{g:[-.12,.40,.46],d:[.05,.80,.60],be:[.26,-.03,0],le:[.32,-.06,0],br:[.20,-.05,0],ko:[.04,0,0]}],
 [.56,{g:[-.44,.44,.32],d:[-.80,.35,.40],be:[.26,-.10,0],le:[.30,-.14,0],br:[.18,-.16,0],ko:[.04,-.16,0]}],
 [.63,{g:[-.52,.38,.32],d:[-.95,-.10,.30]},'h'],
 [.82,{g:[-.24,.36,.42],d:[-.20,.20,1],be:[.29,0,0],le:[.36,0,0],br:[.22,0,0],ko:[0,0,0]}]]);
const REIB=ablauf([
 [0,{g:[-.075,.195,.46],d:[1,0,0],h:.15,be:[.16,0,0],le:[.34,0,0],br:[.20,0,0],ko:[.08,0,0]}],
 [.42,{g:[-.075,.186,.63],be:[.30,0,0],le:[.50,0,0],br:[.26,0,0],ko:[-.02,0,0]}],
 [.56,{g:[-.070,.200,.62]}]]);
const NAEH=ablauf([
 [0,{g:[-.01,.50,.355],l:[.075,.47,.33],d:[.80,-.45,.40],f:1,le:[.16,0,0],br:[.22,0,0],ko:[.30,0,0]},'s'],
 [.16,{g:[.015,.485,.36],l:[.075,.475,.33]}],
 [.26,{g:[-.02,.52,.36],d:[-.70,.50,.50]}],
 [.52,{g:[-.36,.74,.30],le:[.12,-.05,0],br:[.16,-.08,0],ko:[.20,-.12,0]},'s'],
 [.60,{g:[-.37,.73,.29],l:[.085,.465,.32]}],
 [.88,{g:[-.05,.54,.35],d:[.60,-.55,.55],le:[.16,0,0],br:[.22,0,0],ko:[.28,0,0]}]]);
// am aufgespannten Fell: mit Gewicht von oben nach unten, zurueck frei in der Luft
const SCHAB=ablauf([
 [0,{g:[-.07,1.44,.44],l:[.07,1.46,.46],d:[.10,.25,1],f:1,v:[0,.01,.02],be:[.02,0,0],le:[.02,0,0],br:[.02,0,0],ko:[.02,0,0]}],
 [.10,{g:[-.07,1.43,.555],l:[.07,1.45,.555],v:[0,0,.06]}],
 [.50,{g:[-.05,1.00,.45],l:[.08,1.03,.45],d:[.10,-.10,1],v:[0,-.10,.06],be:[.10,0,0],le:[.26,0,0],br:[.18,0,0],ko:[.08,0,0]}],
 [.58,{g:[-.05,.97,.42],l:[.08,1.00,.43],v:[0,-.10,.03]}],
 [.80,{g:[-.10,1.22,.36],l:[.09,1.24,.38],v:[0,-.03,0],be:[.04,0,0],le:[.10,0,0],br:[.08,0,0],ko:[.08,0,0]}]]);
const SPALT=ablauf(hieb([0,.70,.74],WZ.axtlang,.75).map(([u,q,a])=>[u*.36,q,a]).concat([
 [.40,{g:[-.20,.96,.24],d:[.04,-.75,.62],h:-.17,l:[.12,1.0,.26],f:.2,v:[0,-.01,0],be:[0,0,0],le:[.06,0,0],br:[.04,0,0],ko:[.10,0,0]}],
 [.52,{g:[-.24,.74,.24],l:[.42,.34,.32],f:1,v:[.10,-.34,-.06],be:[.20,.20,0],le:[.42,.16,0],br:[.24,.12,0],ko:[-.05,.10,0]}],
 [.57,{l:[.42,.28,.33],v:[.10,-.37,-.06]},'s'],
 [.72,{g:[-.22,.92,.24],l:[.10,.84,.50],v:[0,-.06,0],be:[.06,.02,0],le:[.22,0,0],br:[.12,0,0],ko:[.06,0,0]}],
 [.79,{l:[.06,.62,.62],v:[0,-.12,.02],le:[.34,0,0]},'s'],
 [.90,{g:[-.10,.98,.30],d:[.05,-.10,1],l:[.05,.92,.28],f:.6,v:[0,-.05,-.03],le:[.18,0,0]}]]));

export const ARBEIT={
 // Einbaum aushoehlen. P.ort.ziel: [x,y,z] der Stelle im Holz, Vorgabe vor den Fuessen
 hacken(P,p,H,dt){
  const Z=(P.ort?.ziel||[0,.52,.80]).map(e=>+(e/(P.o?.gr||1)).toFixed(2)),A=einmal('hacken'+Z,()=>ablauf(hieb(Z,WZ.hacke)));
  const w=spiele(P,A,dt,{name:'hacken',T:1.55,n:[5,8],streu:.07,pause:{A:PAUSE_AXT,D:4.2},beiTreffer:(t,z)=>melde(P,'hacken',Z[0]+z.dx,Z[1],Z[2])});
  setze(P,p,H,w,'hacke');fuesse(P,.17,.10,-.19,-.17)},
 // Holz spalten: ein Schlag, dann das naechste Scheit auf den Klotz
 spalten(P,p,H,dt){
  const w=spiele(P,SPALT,dt,{name:'spalten',T:5.4,n:[4,6],pause:{A:PAUSE_AXT,D:4},beiTreffer:()=>melde(P,'spalten',0,.70,.74)}),u=P.ab.p>0?0:P.ab.u,leer=u>.249&&u<.79;
  const q=setze(P,p,H,w,'axtlang');fuesse(P,.18,.10,-.20,-.14);vorn(P,leer?'klotzleer':'klotz',0,.74);
  if(leer&&u>.57)P.greif[q.l]=['scheit',[0,-1,0],{kante:1,klein:.62}]},
 // Erde um einen Pfahl feststampfen
 ramm(P,p,H,dt){
  const w=spiele(P,STAMPF,dt,{name:'ramm',T:1.22,n:[7,11],schritt:[-.13,0,.13,.02],pause:{A:PAUSE_STANGE,D:4.4},beiTreffer:(t,z)=>melde(P,'stampfen',z.dx-.05,0,.45)});
  setze(P,p,H,w,'stampfer');fuesse(P,.20,.04,-.21,-.10);vorn(P,'erdring',0,.45)},
 // Pflock in einen Balken schlagen
 hammer(P,p,H,dt){
  const Z=[0,.995,.62],A=einmal('hammer',()=>{const d=[.10,-.06,.99],g=treff(Z,d,WZ.schlegel);return ablauf([
   [0,{g:[g[0]-.02,g[1]+.12,g[2]],d:[.06,.25,.96],l:[.05,.86,.58],f:1,v:[0,-.02,0],be:[.03,0,0],le:[.12,0,0],br:[.10,0,0],ko:[.14,0,0]}],
   [.40,{g:[-.24,1.45,.08],d:[-.10,.72,-.68],v:[-.02,0,-.04],be:[0,-.08,0],le:[0,-.06,0],br:[-.03,-.20,0],ko:[.14,.20,0]},'s'],
   [.55,{g:[-.15,1.38,.27],d:[0,.80,.60],le:[.06,0,0],br:[.05,-.04,0],be:[.02,0,0]}],
   [.64,{g,d,v:[.01,-.05,.01],be:[.05,.03,0],le:[.18,.03,0],br:[.14,.05,0],ko:[.08,-.05,0]},'h'],
   [.72,{g:[g[0],g[1]+.03,g[2]],d:[.08,.04,1]},'s']])});
  const w=spiele(P,A,dt,{name:'hammer',T:.98,n:[4,7],pause:{A:PAUSE_AXT,D:3.6},beiTreffer:()=>melde(P,'hammer',...Z)});
  setze(P,p,H,w,'schlegel');fuesse(P,.16,.09,-.17,-.12);vorn(P,'bock',0,.62)},
 // Riegel mit Seil festbinden: herumfuehren, dann mit dem Koerper festziehen
 binden(P,p,H,dt,knien=0){
  const y=(P.ort?.riegel||1.14)/(P.o?.gr||1),e=1.14-y,w=spiele(P,BIND,dt,{name:'binden',T:3.1,n:[4,6],pause:{A:knien?PAUSE_KNIE:PAUSE_FREI,D:3},beiTreffer:()=>melde(P,'binden',0,y,.52)}),k=1-ss(P.ab.k,0,1);
  if(k>0){w[1]-=e*k;w[23]-=e*k;if(knien){w[9]+=.10*k;w[12]+=.16*k;w[18]-=.05}else{w[7]-=e*.42*k;w[8]-=e*.20*k;w[9]+=e*.35*k;w[12]+=e*.75*k;w[15]+=e*.35*k}}
  const q=setze(P,p,H,w,null);if(k>.3){P.greif[q.r]=['seil',[0,0,1],{zu:[0,y,.54]}];P.greif[q.l]=['seil2',[0,0,1],{zu:[0,y,.54]}]}
  if(knien){P.sitz=.44;knie(p,.41);p.hAL[0]-=p.becken[0];p.hAR[0]-=p.becken[0]}else fuesse(P,.14,.12,-.15,-.14)},
 // Staemme eines Flosses verschnueren
 knuepf(P,p,H,dt){ARBEIT.binden(P,p,H,dt,1)},
 // einen Schaft glatt schaben, im Stehen
 glaett(P,p,H,dt){
  const w=spiele(P,GLAETT,dt,{name:'glaett',T:1.25,n:[8,13],pause:{A:PAUSE_FREI,D:3}}),u=P.ab.p>0?0:P.ab.u,q=setze(P,p,H,w,'schaber2');
  P.greif[q.l]=['stock',[-.72*q.li,-.16,.62]];fuesse(P,.12,.08,-.14,-.10);if(u>.1&&u<.4&&!P.schl){P.schl=1;P.S.beiSchab?.(P,.10,1.3)}if(u>.6)P.schl=0},
 // Graben ausheben und die Erde nach links werfen
 graben(P,p,H,dt){
  const w=spiele(P,GRAB,dt,{name:'graben',T:3.4,n:[4,7],pause:{A:PAUSE_STANGE,D:4.4},beiTreffer:t=>t<.5?melde(P,'stechen',0,0,.85):melde(P,'werfen',.95,1.35,.65)}),u=P.ab.p>0?0:P.ab.u;
  setze(P,p,H,w,'schaufel',{auf:u>.30&&u<.70?['erde',1.19]:null});fuesse(P,.17,.13,-.17,-.15);vorn(P,'erdhaufen',1.35,.75)},
 // Dornenzweige in die Hecke stecken
 hecke(P,p,H,dt){
  const w=spiele(P,HECKE,dt,{name:'hecke',T:4.4,n:[3,5],pause:{A:PAUSE_FREI,D:3},beiTreffer:()=>melde(P,'hecke',0,.95,.75)}),u=P.ab.p>0?0:P.ab.u;
  setze(P,p,H,w,u>.21&&u<.76?'dornen':null);fuesse(P,.15,.14,-.16,-.14)},
 leg(P,p,H,dt){
  const w=spiele(P,LEG,dt,{name:'leg',T:5.0,n:[4,6],pause:{A:PAUSE_FREI,D:3},beiTreffer:()=>melde(P,'legen',.10,.36,.50)}),u=P.ab.p>0?0:P.ab.u;
  setze(P,p,H,w,u>.20&&u<.76?'scheit':null);fuesse(P,.17,.05,-.17,-.05);if(!P.ort?.stoss)vorn(P,'stapel',.13,.60)},
 haeng(P,p,H,dt){
  const w=spiele(P,HAENG,dt,{name:'haeng',T:5.6,n:[4,6],pause:{A:PAUSE_FREI,D:3}}),u=P.ab.p>0?0:P.ab.u;
  setze(P,p,H,w,u>.19&&u<.66?artVon(P.d?.stamm)==='otter'?'fische':'fleisch':null);fuesse(P,.13,.05,-.14,-.05);vorn(P,'korbflach',-.26,.44)},
 jaet(P,p,H,dt){
  P.sitz=.44;knie(p,.41);const w=spiele(P,JAET,dt,{name:'jaet',T:3.0,n:[9,14],streu:.10,pause:{A:PAUSE_KNIE,D:3},beiTreffer:()=>melde(P,'zupfen',0,0,.6)}),u=P.ab.p>0?0:P.ab.u;
  setze(P,p,H,w,u>.34&&u<.63?'kraut':null);p.hAL[0]-=p.becken[0];p.hAR[0]-=p.becken[0];if(u>.35&&u<.42&&!P.schl){P.schl=1;P.S.beiZupf?.(P)}if(u<.2)P.schl=0},
 reib(P,p,H,dt){
  P.sitz=.42;knie(p,.39);const w=spiele(P,REIB,dt,{name:'reib',T:1.15,n:[14,22],pause:{A:PAUSE_KNIE,D:3}}),u=P.ab.u;
  setze(P,p,H,w,'reibstein');if(!P.ort?.stein)vorn(P,'muehle',0,.50,0,.03);p.hAL[0]-=p.becken[0];p.hAR[0]-=p.becken[0];if(u>.10&&u<.4&&!P.schl){P.schl=1;P.S.beiSchab?.(P,.14,.8)}if(u>.6)P.schl=0},
 naeh(P,p,H,dt){
  P.sitz=.275;knie(p,.245,.13);const w=spiele(P,NAEH,dt,{name:'naeh',T:2.7,n:[8,13],pause:{A:PAUSE_KNIE,D:3.2}}),pa=P.ab.k>.5;
  const q=setze(P,p,H,w,'nadel',{zwei:false});P.greif[q.l]=['fell',[0,0,1],{kante:1}];if(!pa&&P.ab.u>.2)P.greif[q.r][2].faden=q.l},
 // Spiess im Feuer drehen, ab und zu herausziehen und nachsehen
 spiess(P,p,H,dt){
  const t=P.t0,c=(t*.085+P.s)%1,q=ss(c,.74,.80)*(1-ss(c,.90,.96)),r=P.links?'L':'R',l=P.links?'R':'L',li=P.links?-1:1;P.sitz=.45;p.becken=[.04,0,0];knie(p,.42);
  p.lende=[.18-.08*q,0,0];p.brust=[.12-.04*q,-.06*li,0];p.kopf=[.12+.10*q,.05*li,0];P.tempo=14;
  H[r].set(-.12*li,.56+.16*q+.006*S_(t*1.7),.40-.14*q);H[l].set(.15*li,.50,.27);P.nutz.L=P.nutz.R=1;
  P.halt(P,r,'bratspiess',[.10*li,mi(.10,.42,q),1]);if(P.greif[r])P.greif[r][2]={kante:1,roll:t*.9}},
 schab(P,p,H,dt){
  const w=spiele(P,SCHAB,dt,{name:'schab',T:1.7,n:[7,11],streu:.12,pause:{A:PAUSE_FREI,D:3}}),u=P.ab.p>0?0:P.ab.u;
  setze(P,p,H,w,'schaber2');fuesse(P,.13,.12,-.15,-.17);if(u>.14&&u<.4&&!P.schl){P.schl=1;P.S.beiSchab?.(P,.32,1)}if(u>.6)P.schl=0}};
// Pause mit leeren Haenden: Schultern lockern, umsehen
const PAUSE_FREI=ablauf([
 [0,{g:[-.17,1.0,.20],l:[.17,1.0,.20],d:[0,-1,.1],f:1,v:[0,0,0],be:[0,0,0],le:[.02,0,0],br:[.02,0,0],ko:[0,0,0]}],
 [.25,{g:[-.10,1.10,.24],l:[.08,1.08,.24],ko:[-.05,.40,0],br:[-.04,.08,0],v:[.02,0,0]},'s'],
 [.45,{g:[-.08,1.09,.25],l:[.10,1.10,.23],ko:[-.03,.38,0]}],
 [.70,{g:[-.20,.96,.14],l:[.20,.98,.12],ko:[-.04,-.35,0],br:[-.03,-.08,0],v:[-.02,0,0]},'s']]);
const PAUSE_KNIE=ablauf([
 [0,{g:[-.14,.52,.30],l:[.14,.50,.30],d:[.6,-.5,.5],f:1,h:0,be:[.06,0,0],le:[.10,0,0],br:[.06,0,0],ko:[.05,0,0]}],
 [.30,{g:[-.15,.56,.28],l:[.15,.55,.28],le:[.04,0,0],br:[-.04,.05,0],ko:[-.08,.35,0]},'s'],
 [.68,{ko:[-.05,-.30,0],br:[-.03,-.05,0]},'s']]);

// ---------- Dinge auf die Haende legen (sippe.js und fremdleute.js, nachdem die Knochen stehen) ----------
const _q=new T.Quaternion,_q2=new T.Quaternion,_m=new T.Matrix4,_x=new V,_y=new V,_z=new V,_p=new V,_w=new V,VORN=new V(0,0,-1),OBEN=new V(0,1,0);
// e: [Ding, Richtung, Zusatz]. Zusatz: kante (Schneide in Schlagrichtung), h zweite Hand am Schaft, zu Punkt (gestreckt), faden andere Hand, roll, auf [Ding, Abstand], klein
// hole(name) liefert das Netz dieser Person
export function lege(P,t,s,e,hole,gr,yaw){
 const o=e[2],m=hole(e[0]);m.visible=true;m.position.copy(P.hand[s]);m.scale.setScalar(gr*(o?.klein||1));
 const d=_w.set(...e[1]).normalize();
 if(!o){m.quaternion.setFromUnitVectors(VORN,d).premultiply(_q.setFromAxisAngle(OBEN,yaw));return}
 _q.setFromAxisAngle(OBEN,yaw);
 if(o.zu)strecke(m,P.hand[s],_p.set(...o.zu).multiplyScalar(gr).applyQuaternion(_q).add(t.g.position),gr);
 else{
  // Schneide: senkrecht zum Schaft in der Ebene, in der geschlagen wird
  _x.set(1,0,0).addScaledVector(d,-d.x);if(_x.lengthSq()<.02)_x.set(0,0,-1).addScaledVector(d,d.z);_x.normalize();_z.copy(d).negate();_y.crossVectors(_x,_z);_x.negate();
  m.quaternion.setFromRotationMatrix(_m.makeBasis(_x,_y,_z));if(o.roll)m.quaternion.multiply(_q2.setFromAxisAngle(VORN,o.roll));m.quaternion.premultiply(_q)}
 // zweite Hand genau auf den Schaft
 if(o.h!=null&&t.arm&&P.nah<22&&(t.hw?.[s]??0)>.9){const a=s==='R'?'L':'R';_p.copy(P.hand[s]).sub(t.g.position).applyQuaternion(_q2.copy(_q).invert()).divideScalar(gr).addScaledVector(d,o.h);t.arm(a,_p,1);t.B['vA'+a].updateMatrixWorld(true);t.punkt('vC'+a,P.hand[a],.85)}
 if(o.auf){const n=hole(o.auf[0]);n.visible=true;n.scale.setScalar(gr);n.quaternion.copy(m.quaternion);n.position.copy(m.position).addScaledVector(_p.copy(d).applyQuaternion(_q),o.auf[1]*gr)}
 if(o.faden){const n=hole('faden');n.visible=true;strecke(n,P.hand[s],P.hand[o.faden],gr)}}
function strecke(m,a,b,gr){_z.subVectors(b,a);const l=_z.length()||1e-3;m.position.copy(a);m.quaternion.setFromUnitVectors(VORN,_z.divideScalar(l));m.scale.set(gr,gr,l)}
// Werkstueck am Boden vor der Person; waechst beim Hinstellen kurz auf, statt aufzuploppen
export function legeVorn(P,t,hole,gr,W,dt=1/60){
 const v=P.vorn;if(!v){P.vornT=0;return}
 const m=hole(v[0]),c=Math.cos(P.yaw),s=S_(P.yaw),x=t.g.position.x+(v[1]*c+v[2]*s)*gr,z=t.g.position.z+(v[2]*c-v[1]*s)*gr;P.vornT=Math.min(1,(P.vornT||0)+dt*3);
 m.visible=true;m.position.set(x,W.hoehe(x,z)+v[4],z);m.quaternion.setFromAxisAngle(OBEN,P.yaw+PI+v[3]);m.scale.setScalar(gr*ss(P.vornT,-.2,1))}
