// Zweites Trophaeengestell (V16): die Stuecke der zwanzig neuen Legenden. Aufgerufen von legenden.js; Formen wie dort.
// f: glatte Formen, h: Haare und Federn; um(vor,hoch,quer): Punkt am Gestell; v, q: Richtung nach vorn und zur Seite
import {T} from './kern.js';import {C as F} from './form.js';
const PI=Math.PI,v3=(x,y,z)=>new T.Vector3(x,y,z);
// neben dem Torweg; in allen Lagerstufen drei Meter Luft (gestellplatz.sh). Weiter westlich liegt spaeter das kleine Feld
export const PLATZ16=[-6.8,13.4],BLICK16=Math.atan2(6.8,-13.4);
export function trophaeen16(L,{f,h,um,v,q,RI}){
 const da=k=>k in L,mi=(a,b,k)=>a.map((x,i)=>x+(b[i]-x)*k),ri=(a,b,c)=>v3(v.x*a+q.x*c,b,v.z*a+q.z*c).normalize(),B0=2.10;
 for(const[c,o]of[[-2.25,2.34],[0,2.30],[2.25,2.36]]){f.rohr([um(0,-.45,c),um(.02,1.1,c*.995),um(-.02,o,c*.985)],[.088,.078,.062],[.78,.65,.52],RI,{seg:10,sub:5,uv:.4,rau:.05});f.wickel(um(0,B0-.08,c*.985),um(0,B0+.08,c*.985),.074,5,.010,F.sehne)}
 f.rohr([um(.05,B0+.02,-2.62),um(.07,B0-.02,-1.1),um(.07,B0-.02,1.1),um(.05,B0+.02,2.62)],[.050,.056,.055,.047],[.84,.70,.55],RI,{seg:9,sub:6,uv:.4,rau:.04});
 // Feder oder Haarbueschel: beide Haelften, die Flaeche nach w (Vorgabe: vorn)
 const haar=(o,d,w,L_,b,c,m=1)=>{const n=v3().crossVectors(d,w).normalize(),z=h.z,i=h.i.length;h.feder(o,d,n,L_,b,c);for(let j=z;j<h.z;j++){h.n[j*3]=w.x;h.n[j*3+1]=w.y;h.n[j*3+2]=w.z}for(let j=i;j<h.i.length;j+=3){const x=h.i[j];h.i[j]=h.i[j+1];h.i[j+1]=x}h.feder(o,d,n.negate(),L_,b,c);if(m!==5)for(let j=z;j<h.z;j++)h.c[j*4+3]=m},schnur=(c,b,a=.09)=>f.rohr([um(.07,B0,c),um(a,b,c)],.006,F.sehne,4,{seg:5}),
 // Horn: Grundfarbe, an der Spitze dunkel; ringe: Wuelste
 horn=(o,P,r,c,s,ringe=0)=>{for(const e of[-1,1]){const Q=P.map(([a,b,d])=>um(.06+a,B0+.085+b,o+e*d)),n=Q.length;f.rohr(Q,r,c,0,{seg:9,sub:6});const z=Q[n-1],d=z.clone().sub(Q[n-2]).normalize();f.rohr([z.clone().addScaledVector(d,-.05),z.clone().addScaledVector(d,.035)],[r[n-1]*1.25,.002],s,0,{seg:7,sub:2});
   if(ringe){const K=new T.CatmullRomCurve3(Q,false,'centripetal');for(let i=1;i<=ringe;i++){const t=.06+i/ringe*.68,p=K.getPoint(t),g=K.getTangent(t),x=t*(n-1),j=Math.min(n-2,x|0),R=r[j]+(r[j+1]-r[j])*(x-j);f.rohr([p.clone().addScaledVector(g,-.009),p,p.clone().addScaledVector(g,.009)],[R*.98,R*1.20,R*.98],mi(c,[0,0,0],.18),0,{seg:8,sub:2,deckel:0})}}}},
 // Schaedel eines Horntiers: lang, zur Nase schmal, keine Reisszaehne; l: Laenge der Schnauze
 kopf=(o,s,l=1)=>{const K=[.67,.60,.46],K2=[.60,.53,.40],D_=[.05,.042,.034],X=(a,b,c)=>um(.07+a*s,B0+.052+b*s+a*s*.10,o+c*s);
  f.rohr([X(-.10,.055,0),X(-.03,.085,0),X(.07,.080,0),X(.18*l,.030,0),X(.30*l,-.035,0),X(.375*l,-.080,0)],[.045,.082,.080,.058,.040,.024],K,2,{seg:14,sub:6,flach:.86});
  for(const e of[-1,1]){f.rohr([X(.050,.075,e*.050),X(.052,.074,e*.081)],[.030,.027],D_,0,{seg:11,sub:2});const R=[];for(let i=0;i<=10;i++){const w=i/10*2*PI;R.push(X(.052+Math.cos(w)*.034,.074+Math.sin(w)*.031,e*.076))}f.rohr(R,.0085*s,K,2,{seg:6,sub:2,deckel:0});
   f.rohr([X(.085,.035,e*.068),X(.17*l,-.012,e*.050),X(.26*l,-.050,e*.028)],[.020*s,.017*s,.009*s],K2,2,{seg:7,sub:4});for(let i=0;i<5;i++)f.rohr([X((.10+i*.032)*l,.004-i*.016,e*(.055-i*.005)),X((.102+i*.032)*l,-.026-i*.016,e*(.053-i*.005))],[.0125*s,.0105*s],[.72,.67,.56],2,{seg:6,sub:2});
   f.rohr([X(.335*l,-.040,e*.014),X(.375*l,-.066,e*.010)],[.013*s,.009*s],D_,0,{seg:7,sub:2})}},
 // Fell: haengt an zwei Schnueren, Rand aus Haaren
 fell=(o,br,l,c,c2,stern=0)=>{const oben=B0-.10,B=t=>br*(.72+.30*Math.exp(-((t-.16)**2)/.012)+.26*Math.exp(-((t-.84)**2)/.014)),W=(u,t)=>um(.11+.03*Math.sin(u*9+t*5+o*3)*t,oben-l*t,o+(u-.5)*2*B(t));schnur(o-br*.8,oben-.10);schnur(o+br*.8,oben-.10);f.platte(W,14,16,c,1);
   for(let i=0;i<150;i++){const s=i/150*4,r=s%1,[u,t,du,dt]=s<1?[r,0,0,-.5]:s<2?[1,r,1,0]:s<3?[1-r,1,0,1]:[0,1-r,-1,0],m=((i*7)%11)/11;haar(W(u,t).addScaledVector(v,.003*(i%3)),v3(q.x*du*(.6+.5*m),-.9-dt+.25*m,q.z*du*(.6+.5*m)).normalize(),v,l*(.055+.060*m),.0055,mi(c,c2,.3+.6*m))}
   for(let i=0;i<260;i++){const u=.03+.94*((i*.6180)%1),t=.01+.95*((i*.7549)%1),m=((i*5)%13)/13;haar(W(u,t).addScaledVector(v,.004+.006*m),ri(.10+.10*m,-1,(u-.5)*.35+(m-.5)*.3),v,l*(.08+.05*m),.0060,stern&&Math.sin(u*17+o*9)*Math.sin(t*23+o*5)>.45?stern:mi(c,c2,m))}},
 // Schwanz oder Maehne: ein Strang aus Haaren
 schweif=(o,b,l,r,c,sp,a=.11)=>{f.rohr([um(a,b,o),um(a+.02,b-l*.5,o),um(a,b-l*.86,o+.02)],[r*.5,r*.6,r*.2],c,1,{seg:7,sub:4});const R=Math.round(l/.040);for(let i=0;i<R;i++)for(let k=0;k<11;k++){const w=k/11*2*PI+i*.8,t=i/R,z=um(a+.01+Math.cos(w)*r*.55,b-l*t*.86,o+Math.sin(w)*r*.55);haar(z,ri(Math.cos(w)*.30,-1,Math.sin(w)*.30),ri(Math.cos(w),0,Math.sin(w)),.08+l*.13,.0065,t>.72?sp:mi(c,sp,((i+k)%4)*.06))}};
 // ---- auf dem Balken: Schaedel mit Hoernern ----
 if(da('donner')){kopf(-1.62,1.36);horn(-1.62,[[-.02,.10,.09],[.02,.13,.30],[.14,.22,.50],[.24,.44,.46]],[.058,.052,.036,.014],[.42,.36,.28],[.05,.045,.04])}
 if(da('winterwand')){kopf(-.72,1.22);horn(-.72,[[.02,.17,.02],[.05,.11,.17],[.10,-.10,.25],[.22,-.12,.32],[.28,.06,.38]],[.075,.066,.045,.030,.012],[.46,.40,.31],[.08,.07,.06])}
 if(da('grat')){kopf(.12,.92);horn(.12,[[0,.10,.05],[-.05,.42,.11],[-.28,.74,.18],[-.60,.80,.25],[-.84,.62,.30]],[.046,.043,.036,.025,.010],[.24,.19,.14],[.10,.08,.06],15)}
 if(da('morgen')){kopf(.84,.68);horn(.84,[[0,.08,.035],[-.07,.24,.07],[-.12,.42,.13],[-.03,.58,.10]],[.022,.020,.015,.006],[.10,.085,.07],[.04,.035,.03],11)}
 if(da('staub')){kopf(1.32,.70,.9);horn(1.32,[[0,.08,.04],[-.03,.20,.09],[-.07,.33,.085],[-.01,.45,.055]],[.023,.021,.016,.007],[.56,.40,.20],[.16,.11,.07],10)}
 if(da('narbe')){kopf(1.86,1.08,1.12);for(const e of[-1,1]){f.rohr([um(.36,B0-.03,1.86+e*.03),um(.40,B0-.01,1.86+e*.10),um(.37,B0+.10,1.86+e*.13),um(.30,B0+.16,1.86+e*.10)],[.017,.016,.011,.002],[.74,.68,.55],2,{seg:8,sub:5});f.rohr([um(.32,B0+.00,1.86+e*.04),um(.33,B0+.04,1.86+e*.085),um(.29,B0+.09,1.86+e*.09)],[.014,.011,.003],[.70,.63,.50],2,{seg:7,sub:4})}}
 // ---- am Balken ----
 if(da('aschene')){const o=-1.98;schnur(o,1.84);for(const e of[-1,1])f.rohr([um(.10,1.86,o+e*.045),um(.13,1.74,o+e*.055),um(.12,1.61,o+e*.050),um(.08,1.50,o+e*.040)],[.019,.020,.014,.002],[.76,.70,.57],2,{seg:9,sub:5,flach:.62});f.wickel(um(.10,1.83,o-.05),um(.10,1.83,o+.05),.026,6,.006,F.sehne)}
 if(da('lautlos'))fell(-1.50,.20,.82,[.50,.49,.47],[.68,.67,.65],[.17,.16,.15]);
 if(da('schatten')){const o=-1.02;schnur(o,1.86);f.wickel(um(.09,1.80,o-.035),um(.09,1.87,o+.035),.030,5,.006,F.leder);for(let i=0;i<9;i++){const w=(i-4)*.15,l=.52-Math.abs(i-4)*.035;f.rohr([um(.09+.004*i,1.84,o),um(.10+.004*i,1.84-Math.cos(w)*l*.92,o+Math.sin(w)*l*.92)],[.005,.002],[.55,.48,.38],0,{seg:5,sub:2});haar(um(.092+.004*i,1.80,o+Math.sin(w)*.04),ri(0,-Math.cos(w),Math.sin(w)),v.clone(),l,.042,i%2?[.085,.075,.07]:[.12,.105,.095],5)}}
 if(da('huegel')){const o=-.62;schnur(o,1.88);for(let i=0;i<13;i++){const b=1.86-i*.052,e=i%2?1:-1;f.rohr([um(.10,b,o-e*.030),um(.125,b-.030,o),um(.10,b-.062,o+e*.030)],[.020,.026,.020],[.44,.29,.17],1,{seg:7,sub:3})}schweif(o,1.20,.22,.05,[.44,.29,.17],[.36,.23,.13],.10)}
 if(da('damm')){const o=0;f.platte((u,t)=>{const w=.105*Math.pow(Math.sin(PI*Math.min(1,.14+t*.88)),.6);return um(.115+.012*Math.cos((u-.5)*PI),1.74-.44*t,o+(u-.5)*2*w)},12,14,[.085,.070,.060],0);for(let i=0;i<9;i++)for(let k=-2;k<3;k++){const b=1.66-i*.040,c=o+(k+(i%2)*.5-.25)*.036;if(Math.abs(c)<.085)f.rohr([um(.128,b,c-.013),um(.131,b-.008,c),um(.128,b,c+.013)],.0032,[.13,.11,.095],0,{seg:4,sub:2})}schnur(o,1.73,.118)}
 if(da('nimmer'))fell(.47,.19,.74,[.10,.072,.055],[.16,.12,.09],[.34,.26,.17]);
 if(da('nacht')){schnur(.86,1.90);schweif(.86,1.92,.74,.075,[.20,.155,.12],[.07,.055,.05])}
 if(da('laeufer')){const o=1.18;schnur(o,1.88);for(let i=0;i<12;i++){const w=(i-5.5)*.12,l=.40+((i*5)%4)*.03,c=i%3===1?[.70,.67,.62]:[.05,.048,.05];for(let k=0;k<4;k++)haar(um(.09+.006*(i%4),1.86-Math.cos(w)*l*k*.23,o+Math.sin(w)*l*k*.23),ri(.12*((i%3)-1),-Math.cos(w)*(1-.12*k),Math.sin(w)*(1+.35*k)),v,l*.42,.052,c,5)}f.wickel(um(.09,1.83,o-.03),um(.09,1.89,o+.03),.034,5,.006,F.sehne)}
 if(da('silber'))fell(1.56,.13,.92,[.56,.56,.55],[.76,.76,.75]);
 // Mondfuchs: niemand hat ihm etwas getan; ein heller Kiesel mit Loch, in der Form eines Mondes
 if(da('mondfuchs')){const o=1.86,P=[];for(let i=0;i<=8;i++){const w=.55+i/8*(2*PI-1.1);P.push(um(.10,1.70+Math.cos(w)*.055,o+Math.sin(w)*.055))}schnur(o,1.64,.10);f.rohr(P,t=>.003+.016*Math.sin(PI*t),[.80,.79,.76],2,{seg:8,sub:3})}
 // Wildesel: der abgelegte Strick vom Zureiten, aufgerollt
 if(da('unzahm')){const o=2.05;for(let k=0;k<3;k++){const P=[];for(let i=0;i<=12;i++){const w=i/12*2*PI+k;P.push(um(.10+k*.014,1.86+Math.cos(w)*(.13+k*.006)-.12,o+Math.sin(w)*(.085+k*.005)))}f.rohr(P,.010,[.42,.31,.19],4,{seg:6,sub:3,deckel:0})}f.wickel(um(.10,1.84,o-.02),um(.10,1.90,o+.02),.030,5,.008,F.sehne)}
 // ---- an den Pfosten und davor ----
 // Rote Viper: die abgezogene Haut laeuft um den rechten Pfosten
 if(da('ader')){const P=[];for(let i=0;i<=40;i++){const t=i/40,w=t*3.6*2*PI;P.push(um(Math.cos(w)*.082,.62+t*1.26,2.245+Math.sin(w)*.082))}f.rohr(P,t=>.006+.034*Math.pow(Math.sin(PI*Math.min(1,.05+t*.93)),.5),[.33,.16,.10],0,{seg:8,sub:3});for(let i=2;i<40;i+=2){const p=P[i].clone();f.rohr([p.clone().add(v3(0,.012,0)),p.clone().add(v3(0,-.012,0))],[.0405,.0405],[.13,.06,.045],0,{seg:8,sub:2,deckel:0})}}
 // Glasskorpion: der Schwanz mit dem Stachel am linken Ende des Balkens
 if(da('glas')){const o=-2.46,K=new T.CatmullRomCurve3([[.09,1.88,0],[.10,1.76,0],[.13,1.65,.02],[.17,1.60,.06],[.17,1.65,.11]].map(([a,b,c])=>um(a,b,o+c)),false,'centripetal');schnur(o,1.87);for(let i=0;i<6;i++){const a=K.getPoint(i/6),b=K.getPoint((i+.92)/6),m=a.clone().lerp(b,.5);f.rohr([a,m,b],[.012,.020-.001*i,.012],[.035,.035,.042],5,{seg:8,sub:4})}const e=K.getPoint(1);f.rohr([e,e.clone().add(v3(0,.035,0)).addScaledVector(q,-.02),e.clone().add(v3(0,.055,0)).addScaledVector(q,-.06)],[.016,.012,.001],[.05,.035,.03],5,{seg:7,sub:4})}
 // Der Alte Stamm: Krokodilschaedel auf zwei Steinen vor dem Gestell, die Zaehne sichtbar
 if(da('stamm')){const o=-.55,l=1.02,X=(t,b,s)=>um(.62-.10*Math.sin(t*3),b,o-l/2+t*l+(s||0));for(const t of[.16,.80])f.rohr([X(t,.02).addScaledVector(v,-.16),X(t,.05),X(t,.02).addScaledVector(v,.16)],[.07,.10,.07],[.30,.29,.27],0,{seg:9,sub:4,rau:.1});
  const br=t=>.055+.135*Math.pow(1-t,1.5)+.022*Math.exp(-((t-.95)**2)/.004),ho=t=>.045+.085*Math.pow(1-t,1.8),K=[.66,.58,.44];
  for(const[y,s]of[[.155,1],[.215,-1]])f.platte((u,t)=>{const w=(u-.5)*2,a=X(t,y+(s<0?ho(t)*(1-w*w*.8)+(t<.3?.05*Math.exp(-((Math.abs(w)-.45)**2)/.03)*Math.sin(PI*t/.3):0)+t*.02:-.03*(1-w*w)));return a.addScaledVector(v,w*br(t))},14,22,K,2);
  for(let i=0;i<13;i++)for(const e of[-1,1]){const t=.30+i*.053,g=(i%4===1?1.5:1)*.034,p=X(t,.218).addScaledVector(v,e*br(t)*.95);f.rohr([p,p.clone().add(v3(0,-g,0)).addScaledVector(v,e*.006)],[.010,.0015],[.78,.72,.60],2,{seg:6,sub:2});const z=X(t+.026,.158).addScaledVector(v,e*br(t)*.93);f.rohr([z,z.clone().add(v3(0,g*.9,0))],[.009,.0015],[.76,.70,.58],2,{seg:6,sub:2})}}
}
