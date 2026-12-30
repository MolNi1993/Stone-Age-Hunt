// Eisküste (V14): Wo im Süden des Weiten Landes das Meer beginnt, wie Strand, Klippen, Festeis und Packeis liegen. Reine Rechnung, laeuft auch in node.
// Der grosse Fluss fliesst nach Süden und muendet hier. Alles haengt nur von Ort und Saat ab, land.js baut daraus das Gelaende.
// d ist der Abstand zur Uferlinie: unter 0 Land, ueber 0 Meer. Vom Ufer aus: Strand oder Klippe, Festeis (an manchen Stellen bis 130 m breit),
// offenes Wasser mit Treibeis (schollen.js), ab etwa 700 m Packeis mit Rinnen, ab etwa 1300 m geschlossen.
import {fluss} from './plaetze.js';
const kl=(x,a,b)=>x<a?a:x>b?b:x,sm=(a,b,x)=>{const t=kl((x-a)/(b-a),0,1);return t*t*(3-2*t)},mi=(a,b,t)=>a+(b-a)*t;
export const KUESTE={z:2260,ab:1240,muendung:fluss(2230)};
export function kueste(rau,hz,s){
 const xf=KUESTE.muendung;
 // Lage der Uferlinie; an der Muendung greift das Meer als Bucht ins Land
 const linie=x=>KUESTE.z+150*rau(x/1150,.5,s+201)+62*rau(x/330,1.5,s+202)+20*rau(x/92,2.5,s+203)-105*Math.exp(-(((x-xf)/150)**2));
 const abstand=(x,z)=>z-linie(x+34*rau(x/150,z/150,s+204)+9*rau(x/41,z/41,s+205));
 // an der Muendung ist das Ufer flach und eisfrei
 const offen=x=>sm(250,95,Math.abs(x-xf));
 const klippe=x=>sm(.06,.34,rau(x/560,3.3,s+206))*(1-sm(330,190,Math.abs(x-xf)));
 // Breite des Festeises an einem Ort, unter 6: keines
 const breite=(x,z)=>(8+118*sm(-.42,.55,rau(x/380,8.1,s+207)))*(1-offen(x))+13*rau(x/60,z/60,s+208)+5*rau(x/19,z/19,s+209);
 // Eisberge: je Feld von 460 m hoechstens einer, [x,z,Halbmesser,Hoehe,Drehung]
 const FB=460,bergIn=(i,j)=>{if(hz(i,j,s+211)>.34)return null;const x=(i+.25+.5*hz(i,j,s+212))*FB,z=(j+.25+.5*hz(i,j,s+213))*FB,d=abstand(x,z);if(d<330)return null;const r=15+24*hz(i,j,s+214);return[x,z,r,r*(.32+.30*hz(i,j,s+215)),hz(i,j,s+216)*6.283]};
 const berg=(x,z)=>{const i=Math.floor(x/FB),j=Math.floor(z/FB),q=bergIn(i,j);if(!q)return-9;const u=x-q[0],v=z-q[1],r=Math.hypot(u,v);if(r>q[2]*1.5)return-9;
  // Tafel mit gebrochenen Kanten: mehrere Ebenen schneiden den Umriss, oben schraeg
  const c=Math.cos(q[4]),n=Math.sin(q[4]),a=u*c-v*n,b=u*n+v*c;let e=-9;for(let k=0;k<6;k++){const w=k*1.047+.5*hz(i,j,s+220+k),t=(a*Math.cos(w)+b*Math.sin(w))/(q[2]*(.78+.34*hz(i,j,s+230+k)));if(t>e)e=t}
  if(e>1)return-9;const oben=q[3]*(.72+.40*a/q[2]*(hz(i,j,s+217)-.2)+.16*rau(x/9,z/9,s+218));return Math.max(1.2,oben)*sm(1,.93,e)+.4};
 const E={d:0,k:0,h:0,eis:0,schnee:0,kahl:0,klippe:0};
 // h: Hoehe, k: wie sehr die Kueste gilt (0 bis 1), eis: 1 auf Fest- und Packeis, schnee: Decke an Land, kahl: 0 Wald moeglich, 1 baumlos. a..f: Rauschen aus land.js
 return{linie,abstand,breite,bergIn,FB,klippe,offen,rechne(x,z,a,b,c,D,f){
  const d=E.d=abstand(x,z),o=offen(x);E.eis=0;
  E.k=sm(-640,-170,d);E.kahl=sm(-560,-250,d+b*70+c*30);
  E.schnee=kl(sm(-470,-70,d+b*150+c*70)*(1-.55*o)*.95,0,1);
  let h;const kp=E.klippe=klippe(x);
  if(d<0){
   const tundra=3.1+4.6*sm(-55,-420,d)+a*2.2+b*1.5+c*.55+D*.2,flach=.28+(-d)*.052+f*.06;
   h=mi(flach,tundra,sm(-38,-86,d));
   if(kp>0){const hk=15+5*b+c*1.3+D*.5,kante=-9+4*c+2*D,/* breiter als 13 m wuerde flach, schmaler zackt der Fuss im 2-m-Raster */t=sm(kante+4.5,kante-9,d);h=mi(h,mi(Math.min(h,1.1),hk*sm(-420,-60,d)+tundra*sm(-60,-420,d),t),kp)}}
  else{
   h=.28-d*.050;if(d>60)h=-2.72-(d-60)*.032;h=Math.max(h,-17)+(c*.5+D*.25)*sm(12,60,d);
   const w=breite(x,z);let y=-9;
   // Festeis: am Ufer ein Riss, den die Tide offen haelt, weiter aussen aufgeschobene Kanten
   if(d<w&&w>6){const ri=1-Math.abs(rau(x/34,z/34,s+240)),kn=sm(.90,.985,ri)*sm(16,34,d)*sm(0,9,w-d);y=.40+.10*c+.05*D+kn*(.55+.5*f)-.22*sm(4.5,1,d);E.eis=1}
   // Packeis: grosse Felder, dazwischen Rinnen, die nach aussen enger werden
   const p0=700+110*rau(x/520,z/520,s+241);if(d>p0){const q=Math.abs(rau(x/135,z/135,s+242)+.16*rau(x/37,z/37,s+243)),en=mi(.20,.0,sm(p0,p0+560,d));if(q>en){const kn=sm(en+.10,en+.02,q)*.5+sm(.90,.985,1-Math.abs(rau(x/47,z/47,s+244)))*1.5;y=.45+.14*c+.08*D+kn*(.7+.6*f);E.eis=1}}
   const e=berg(x,z);if(e>y){y=e;E.eis=1}
   if(y>h)h=y;else E.eis=0}
  E.h=h;return E}}}
