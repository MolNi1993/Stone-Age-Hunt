// Karten fuer die Runden im Mehrspieler (V16). Kleine, von Felsen, Wasser oder steilem Hang umschlossene Gelaende im Weiten Land.
// Reine Rechnung (Vorbild: wueste.js), laeuft in node. land.js fragt bei(x,z) und nimmt h und die Bodenanteile, wo k>0 ist, aber nur in einer Runde
// (modus.js RUNDE): In der gewoehnlichen Welt bleibt das Land an diesen Stellen, wie es ist. Die Plaetze (ORTE) liegen in der Gegend, zu der die Karte passt.
//
// Jede Karte ist punktsymmetrisch: Was die eine Mannschaft vorfindet, findet die andere gedreht auch. Ortsangaben sind Meter ab Mitte.
// Felder: form(u,v,R) fuellt R={h,wu,sand,fels,lehm,wald,feucht,eis,schnee}; start [[u,v,Mannschaft,Blick]], feuer [u,v,r], totem [[u,v],[u,v]],
// stuecke [[Koerper,u,v,Drehung,Groesse]] (fels*, stamm*, w*: Koerper der Welt, Groesse der Felsen ist ihr Halbmesser in m; eisblock, stehstein: kartenbau.js),
// bauten [[Art,u,v,Drehung]] (freie Befestigungen), zeit {stunde,wetter}
// drin: die Karte liegt in einem Gewoelbe (Grundriss: hallenplan.js), nicht im Land; dann gibt es keine form
import {HX} from './modus.js';import {PLAETZE} from './hallenplan.js';
const kl=(x,a,b)=>x<a?a:x>b?b:x,sm=(a,b,x)=>{const t=kl((x-a)/(b-a),0,1);return t*t*(3-2*t)},mi=(a,b,t)=>a+(b-a)*t,hyp=Math.hypot,PI=Math.PI;
export const ORTE={rotestor:[-6020,420],zweiufer:[3150,-300],weissebucht:[0,3130],steinkreis:[4050,-6000],palisadenhof:[1050,-4800],halle:[HX,0]};// Mitten, gesucht mit werk/kartenplatz16.mjs
export const WEITE=175,RAND=[104,150],GRENZE=112;// Halbmesser der ganzen Formel; davor beginnt das gewoehnliche Land; weiter kommt niemand
// Rauschen, das sich bei halber Drehung nicht aendert
export const gleich=(rau,s)=>(u,v,l,q)=>.5*(rau(u/l,v/l,s+q)+rau(-u/l,-v/l,s+q));
const doppelt=L=>L.flatMap(([a,u,v,w=0,g=1])=>[[a,u,v,w,g],[a,-u,-v,w+PI,g]]);
const starts=L=>L.flatMap(([u,v])=>[[u,v,0,Math.atan2(u,v)],[-u,-v,1,Math.atan2(-u,-v)]]);// Blick wie J.yaw: zur Mitte
export const KARTEN={
 // Wuestenschlucht: unten der gewundene Grund mit dem Felsbogen, an beiden Seiten eine Stufe darueber, hinauf geht es ueber vier Rampen
 rotestor:{arten:['jeder','feuer','mann'],zeit:{stunde:16.8},boden:'wueste',form(u,v,R,n){
   const a=v-13*Math.sin(u/36),w=Math.abs(a)+3*n(u,v,26,1),seite=a>0?1:-1;let stufe=6.2*sm(14,18.5,w);
   for(const[m,s]of[[30,1],[-30,-1],[62,-1],[-62,1]])if(seite===s||w<14){const q=sm(9.5,5.5,Math.abs(u-m));if(q>0)stufe=mi(stufe,6.2*kl((w-8)/19,0,1),q)}
   const e=Math.max(w-42,hyp(u,v)-90)+4*n(u,v,27,2),wand=sm(0,7,e);R.h=11+n(u,v,9,3)*.35+stufe+wand*(18+5*n(u,v,40,4));R.wu=1;R.fels=Math.max(sm(.02,.2,wand),.6*sm(.5,3,stufe)*sm(6,4,stufe));R.lehm=sm(9,3,w)*.8;R.sand=.35*(1-R.lehm)},
  start:starts([[-81,-11],[-75,-3],[-63,-37],[-79,-33]]),feuer:[0,0,6.5],
  stuecke:[['wbogen0',0,0,.55,.8],...doppelt([['wturm0',-44,-4,.4,.55],['wfels1',-24,-16,1.1,2],['wfels2',-26.5,-17.5,2.6,1.1],['wfels0',-14,24,2.2,2.1],['wfels1',-52,20,.3,1.9],['wfels3',-60,-22,1.7,1.7],['wfels0',-28,34,.9,1.8],['wtot0',-34,-24,.8,1.5],['wfels0',-39,9,2.7,3.1],['wfels1',-17,6,.6,2.6],['wfels2',-8,-29,1.9,2.7],['wfels3',-62,-7,2.4,2.4],['wfels1',-46,-31,.4,2.6]])]},
 // Fluss mit breiter Furt in der Mitte und zwei schmalen am Rand, die Totems stehen auf den Huegeln
 zweiufer:{arten:['totem','mann'],zeit:{stunde:9.5},boden:'wiese',form(u,v,R,n){
   const l=u-5*Math.sin(v/24)*sm(10,40,Math.abs(v)),w=Math.abs(l),furt=Math.max(sm(11,5,Math.abs(v)),.94*sm(4.6,2.4,Math.abs(Math.abs(v)-46))),bett=mi(-1.7,-.38,furt),ufer=1.5+n(u,v,14,1)*.35;let h=mi(bett,ufer,sm(5.5,11+4*furt,w));
   h+=sm(16,60,w)*2.4+3.1*sm(24,9,hyp(Math.abs(u)-72,v*Math.sign(u)*-1-6))+n(u,v,33,2)*1.1*sm(16,30,w);
   const e=hyp(u*.96,v*1.12)-91+5*n(u,v,32,3),rand=sm(0,8.5,e)*sm(4,9,w),hain=.62*sm(.30,.52,n(u,v,25,5))*sm(17,26,w)*sm(84,74,hyp(u,v))*sm(11,17,Math.min(hyp(u+72,v-6),hyp(u-72,v+6)));R.h=h+rand*(20+5*n(u,v,46,6))+sm(12,40,e)*4;R.wald=Math.max(hain,sm(2,14,e)*sm(12,20,w));R.fels=.38*rand;R.feucht=sm(16,7,w);R.kies=sm(12,6,w)},
  start:starts([[-80,-14],[-84,6],[-66,-26],[-62,24]]),totem:[[-72,6],[72,-6]],
  stuecke:[...doppelt([['stamm0',-9,50.5,PI/2,2.2],['fels0',-34,14,.4,1.9],['fels5',-26,-26,1.2,2.1],['fels7',-46,-34,2,1.8],['fels4',-50,38,.8,1.9],['fels6',-17,34,2.6,1.7],['stamm1',-21,8,.9,1.9],['stamm0',-40,-8,2.3,1.9],['fels0',-24,-12,.7,3],['fels7',-29,22,2.2,2.7],['fels0',-49,14,1.5,2.9],['fels7',-58,-14,.3,2.5],['fels1',-38,-44,2.8,2.6],['fels0',-14,-38,1.1,2.7],['fels4',-26.5,-14.5,2,1.2],['fels5',-47,16.5,.9,1.1]])]},
 // Bucht im Festeis: Schneewehen und aufgeschobene Schollen als Deckung, am Rand offenes Wasser
 weissebucht:{arten:['mann','jeder'],zeit:{stunde:13.5,schnee:1},boden:'eis',form(u,v,R,n){
   const r=hyp(u,v),w=Math.max(0,n(u*1.0,v*2.2,19,1)),weh=3.7*Math.pow(w,1.2)*sm(94,80,r)*sm(3,9,Math.min(hyp(u+76,v),hyp(u-76,v)));const e=r-90+6*n(u,v,26,2);R.h=1.05+weh+n(u,v,7,3)*.10-8.5*sm(0,7,e)+sm(26,60,e)*13;R.eis=sm(2,-2,e);R.schnee=1;R.fels=sm(28,50,e)},
  start:starts([[-76,0],[-70,-22],[-68,22],[-56,-40]]),
  stuecke:[...doppelt([['eisblock',-12,20,.4,1.2],['eisblock',-34,-12,1.3,1],['eisblock',-48,30,2.1,1.1],['eisblock',-6,-46,.9,1.3],['eisblock',-24,48,2.7,1],['eisblock',-9,-14,1.9,.9],['eisblock',-30,8,.2,1.1],['eisblock',-54,-24,2.9,1],['eisblock',-32,-38,1.1,1.2],['stamm1',-56,7,.7,1.6]])]},
 // Huegel mit stehenden Steinen in der Daemmerung, ringsum mannshohes Gras und Mulden
 steinkreis:{arten:['feuer','jeder'],zeit:{stunde:18.7},boden:'wiese',form(u,v,R,n){
   const r=hyp(u,v),t=Math.atan2(v,u),kuppe=sm(58,15,r+4*n(u,v,30,1));R.h=5+kuppe*8.5+n(u,v,22,2)*1.5*sm(17,30,r)-1.5*sm(8,0,Math.abs(r-46-5*Math.sin(2*t)))*sm(.2,.7,Math.abs(Math.sin(2*t+.5)));const e=r-90+5*n(u,v,24,3);R.h+=sm(0,9,e)*(22+4*n(u,v,44,6));R.wald=Math.max(.6*sm(.34,.55,n(u,v,24,5))*sm(30,40,r)*sm(82,72,r),sm(-2,12,e));R.fels=.35*sm(6,24,e);R.lehm=.85*sm(17.5,9,r+3*n(u,v,7,7))}/* getretene Erde: Das Feuer ist von weitem zu sehen */,
  start:starts([[-80,0],[-68,-40],[-66,42],[-40,-68]]),feuer:[0,0,7],
  stuecke:[...Array.from({length:10},(_,i)=>{const w=i/10*2*PI+.31;return['stehstein',Math.sin(w)*12.5,Math.cos(w)*12.5,w,1+.14*((i%5)-2)]}),...doppelt([['fels5',-34,10,.6,2],['fels0',-26,-32,1.8,1.9],['fels4',-54,-18,2.6,1.9],['fels7',-46,34,.2,1.8],['stamm0',-22,20,1.1,1.8],['fels0',-40,-6,1.4,2.9],['fels7',-30,-14,2.7,2.5],['fels0',-52,14,.5,2.8],['fels1',-22,44,1.9,2.6],['fels0',-8,-34,.9,2.8],['fels4',-42.5,-8.5,2.2,1.2],['fels6',-55,16,1.3,1]])]},
 // Zwei Hoefe aus den freien Bauteilen, dazwischen ein steiniger Ruecken mit zwei Durchlaessen. Die Tore lassen sich einschlagen
 palisadenhof:{arten:['totem','mann'],zeit:{stunde:11},boden:'steppe',form(u,v,R,n){
   const w=Math.abs(u+.32*v),luecke=Math.min(1,sm(6.5,13,Math.abs(v-22))*sm(6.5,13,Math.abs(v+22))),hof=sm(27,18,Math.max(Math.abs(Math.abs(u)-62),Math.abs(v)*1.1)),r=hyp(u*.92,v*1.05);let h=7+n(u,v,30,1)*1.2+3.8*sm(13,3,w)*luecke*sm(74,60,Math.abs(v));h=mi(h,8.2,hof);const e=r-88+5*n(u,v,33,2);R.h=h+sm(0,8,e)*(23+2.5*n(u,v,45,6));R.fels=Math.max(.8*sm(.8,3,3.8*sm(13,3,w)*luecke*sm(74,60,Math.abs(v))),.45*sm(4,20,e));R.wald=.7*sm(-2,12,e);R.lehm=.7*hof},
  start:starts([[-76,-5],[-76,5],[-70,-10],[-70,10]]),totem:[[-64,0],[64,0]],
  bauten:(()=>{const L=[];for(const s of[-1,1]){const O=(q,l,a,w=0)=>L.push([a,s*(-62)+s*l,s*q*-1,s>0?PI/2+w:-PI/2+w]);/* Tor zur Mitte, Mauer daneben, Pfaehle seitlich, hinten eine Luecke */O(0,16,'tor');for(const q of[-3.6,3.6])O(q,16,'mauer');for(const q of[-6.6,6.6,-9.6,9.6])O(q,16,'pfahl');for(let i=0;i<9;i++)for(const q of[-11.2,11.2])O(q,14.5-i*3,'pfahl',PI/2);for(const q of[-9.6,-6.6,6.6,9.6])O(q,-13,'pfahl');for(const q of[-8.6,8.6])O(q,13.4,'turm')}return L})(),
  stuecke:[...doppelt([['fels5',-30,-24,.4,2],['fels0',-34,26,1.4,1.9],['fels7',-24,4,2.4,1.7],['fels6',-48,-34,.7,1.8],['stamm1',-38,2,.2,1.8],['fels0',-28,-6,2.1,2.9],['fels7',-18,-38,.8,2.7],['fels0',-22,14,1.2,2.6],['fels0',-36,40,2.6,2.8],['fels1',-10,46,.4,2.5],['fels4',-30.5,-3.5,1.1,1.2]])]},
 // Saeulendom unter der Erde mit acht Kammern, nur vom Feuer beleuchtet
 halle:{arten:['jeder'],drin:1,weite:46,zeit:{stunde:12},boden:'hoehle',start:PLAETZE}};
export const IDS=Object.keys(KARTEN),OFFEN=IDS.filter(k=>!KARTEN[k].drin);
// Wasser haelt niemanden auf (man kann schwimmen): Jenseits der Grenze wird jeder zur Mitte zurueckgeschoben. p {x,z}
export function halte(id,p){const[x,z]=mitte(id),u=p.x-x,v=p.z-z,r=hyp(u,v);if(r>GRENZE){p.x=x+u/r*GRENZE;p.z=z+v/r*GRENZE;return true}return false}
export const mitte=id=>ORTE[id];
// alle Karten als Liste fuer naechste() in runde.js
export const auswahl=()=>IDS.flatMap(karte=>KARTEN[karte].arten.map(art=>({karte,art})));
// Punkte einer Karte in Weltkoordinaten, so wie Runde sie will
export function punkte(id){const K=KARTEN[id],[x,z]=mitte(id),w=(p)=>[p[0]+x,p[1]+z,...p.slice(2)];return{start:K.start.map(w),feuer:K.feuer&&w(K.feuer),totem:K.totem?.map(w)}}
// rau wie in land.js. bei(x,z): null oder {id,k,...Bodenanteile}; innen: hier steht nur, was auf der Karte steht
export function karten(rau,s){const n=gleich(rau,s+700),R={};
 return{bei(x,z){for(const id of OFFEN){const q=ORTE[id],u=x-q[0];if(u<-WEITE||u>WEITE)continue;const v=z-q[1],r=hyp(u,v);if(r>WEITE)continue;R.h=R.wu=R.sand=R.fels=R.lehm=R.wald=R.feucht=R.eis=R.schnee=R.kies=0;KARTEN[id].form(u,v,R,n);R.id=id;R.k=sm(WEITE,RAND[1]-12,r);return R}return null},
  innen:(x,z,mehr=0)=>OFFEN.some(id=>hyp(x-ORTE[id][0],z-ORTE[id][1])<GRENZE+mehr)}}
