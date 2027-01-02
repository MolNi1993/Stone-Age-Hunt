// Legendaere Tiere, zweiter Teil (V16): Daten der neuen und ihre eigene Art, sich zu verhalten.
// eigen(w,id) umhuellt das Verhalten am einzelnen Tier; ki.js und lauern.js bleiben, wie sie sind.
// Die Kleintiere schatten, ader und glas stehen in legenden3.js.
import {T} from './kern.js';import {Wesen} from './ki.js';import {WERTE} from './arten.js';import {sandsturm} from './durst.js';import {KLEIN} from './legenden3.js';import {WALDLEG,EIGEN4} from './legenden4.js';import {NORDLEG,EIGEN5} from './legenden5.js';
const PI=Math.PI,zf=(a,b)=>a+Math.random()*(b-a),hyp=Math.hypot;
// ton: Fellfarbe (Faktor, linear); gr, leben, tempo, biss: Faktoren; rudel: gewoehnliche Tiere dabei; wo: tal, land, wueste
export const NEUE={
 aschene:{art:'saebel',ton:[.55,.62,.74],gr:1.14,leben:1.9,tempo:1.03,biss:1.2,rudel:0,wo:'tal land',bild:'tatze'},
 stamm:{art:'krokodil',ton:[.42,.46,.34],gr:1.35,leben:2.0,tempo:1,biss:1.25,rudel:0,wo:'wueste',bild:'echse16'},
 donner:{art:'auerochse',ton:[.20,.19,.19],gr:1.16,leben:1.9,tempo:1.04,biss:1.2,rudel:0,wo:'tal land',bild:'horn16'},
 winterwand:{art:'moschus',ton:[3.3,3.24,3.08],grau:.8,gr:1.17,leben:1.9,tempo:1.05,biss:1.2,rudel:3,wo:'tal land',bild:'horn16'},
 grat:{art:'steinbock',ton:[3.0,3.2,3.4],gr:1.18,leben:1.8,tempo:1.06,biss:1.1,rudel:0,wo:'tal land',bild:'horn16'},
 staub:{art:'saiga',ton:[1.35,1.28,1.10],gr:1.12,leben:1.7,tempo:1.18,biss:1,rudel:2,wo:'tal land',bild:'horn16'},
 narbe:{art:'wildschwein',ton:[.70,.48,.40],gr:1.22,leben:2.1,tempo:1.05,biss:1.25,rudel:0,wo:'tal land',bild:'huf16'},
 lautlos:{art:'luchs',ton:[1.26,1.24,1.18],grau:.7,gr:1.18,leben:1.9,tempo:1.05,biss:1.2,rudel:0,wo:'tal land',bild:'tatze'},
 nimmer:{art:'vielfrass',ton:[.62,.56,.52],gr:1.24,leben:2.1,tempo:1.05,biss:1.3,rudel:0,wo:'tal land',bild:'tatze'},
 damm:{art:'biber',ton:[.80,.64,.54],gr:1.45,leben:2.2,tempo:1.05,biss:1,rudel:0,wo:'land',bild:'tatze'},
 silber:{art:'otter',ton:[3.3,3.26,3.14],grau:.8,gr:1.30,leben:1.9,tempo:1.10,biss:1,rudel:0,wo:'land',bild:'tatze'},
 unzahm:{art:'wildesel',ton:[1.45,1.36,1.14],gr:1.14,leben:1.6,tempo:1.10,biss:1,rudel:0,wo:'land',bild:'huf16',zahm:1},
 huegel:{art:'kamel',ton:[.82,.61,.47],gr:1.16,leben:1.9,tempo:1.02,biss:1.1,rudel:0,wo:'wueste',bild:'huf16'},
 morgen:{art:'gazelle',ton:[1.55,1.62,1.70],gr:1.12,leben:1.7,tempo:1.08,biss:1,rudel:3,wo:'wueste',bild:'horn16'},
 laeufer:{art:'strauss',ton:[.40,.40,.42],gr:1.13,leben:1.9,tempo:1.04,biss:1.35,rudel:0,wo:'wueste',bild:'huf16'},
 nacht:{art:'hyaene',ton:[.62,.56,.52],gr:1.20,leben:2.0,tempo:1.04,biss:1.2,rudel:1,wo:'wueste',bild:'tatze'},
 mondfuchs:{art:'wfuchs',ton:[1.76,1.72,1.64],grau:.6,gr:1.16,leben:1.4,tempo:1.05,biss:1,rudel:0,wo:'wueste',bild:'tatze',folgt:1},...KLEIN,...WALDLEG,...NORDLEG};
// Fellfarbe an einem einzelnen Tier
export function faerbe(w,q){const k=q.wo&&Math.max(...q.ton)>1.2?-1:1,ton=new T.Color(...q.ton.map(x=>x*k));for(const M of w.T.lod.flat()){const u=M.material.uniforms;if(u.uTonP)u.uTonP={value:ton};if(u.uGrau)u.uGrau={value:q.grau||0}}}
const nochmal=(w,zu)=>{w.durch=w.stossT=0;w.neuZiel=0;w.setz(zu)};
const EIGEN={...EIGEN4,...EIGEN5,
 // landet und springt sofort noch einmal, danach haelt sie Abstand wie jede andere. Steht der andere dicht vor ihr, kommt der Sprung erst nach dem Prankenhieb
 aschene(w,dt,d,alt){const vor=w.zu;alt(dt,d);if(w.zu!=='weichen'||vor!=='sprung'&&vor!=='schlag')return;if(!w.zwei&&d<11&&w.leben>w.max*.22){w.zwei=1;w.ruf=1;w.setz('ducken');w.zt=.4}else w.zwei=0},
 // rammt zweimal, nie nur einmal
 winterwand:zweimal,narbe:zweimal,
 donner(w,dt,d,alt){alt(dt,d);
  // im Anrennen haelt ihn kein Zaun: der naechste Ring bekommt seinen Stoss (Schaden an der Stelle, wo er steht)
  if(w.zu==='angriff'&&w.v>4&&(w.rammT=(w.rammT||0)-dt)<0){if(w.S.W.wall?.rennt?.(w,.8))w.rammT=1.6}},
 // flieht nach oben: von zwoelf Richtungen die hoechste, die nicht auf den Jaeger zufuehrt
 grat(w,dt,d,alt){alt(dt,d);if(w.zu!=='flucht')return;if((w.gratT=(w.gratT||0)-dt)<0||!w.gratZ){w.gratT=.7;const W=w.S.W,J=w.F||w.S.J,a0=Math.atan2(w.p.x-J.p.x,w.p.z-J.p.z);let b=null,bw=-1e9;
   for(let i=-5;i<=5;i++){const a=a0+i*.26,x=w.p.x+Math.sin(a)*26,z=w.p.z+Math.cos(a)*26;if(W.hw(x,z)<.3)continue;const n=W.hoehe(x,z)-Math.abs(i)*.35;if(n>bw){bw=n;b=[x,z]}}w.gratZ=b}
  if(w.gratZ){w.ziel??=w.p.clone();w.ziel.set(w.gratZ[0],0,w.gratZ[1])}},
 // hinter ihr steht der Staub
 staub(w,dt,d,alt){alt(dt,d);if(w.v>7&&d<160&&(w.stT=(w.stT||0)+dt*26)>1){const P=w.S.P,s=Math.sin(w.yaw),c=Math.cos(w.yaw);while(w.stT>1){w.stT--;P.neu({art:0,x:w.p.x-s*zf(.3,1.4)+zf(-.5,.5),y:w.p.y+zf(.05,.4),z:w.p.z-c*zf(.3,1.4)+zf(-.5,.5),vx:-s*zf(.2,1),vy:zf(.2,.7),vz:-c*zf(.2,1),s0:zf(.25,.5),s1:zf(1.3,2.4),l:zf(1.6,3),a:.30,ein:.15,c:[.50,.41,.29]})}}},
 // schlaegt Haken: alle paar Schritte scharf zur Seite, immer abwechselnd
 morgen(w,dt,d,alt){alt(dt,d);if(w.zu!=='flucht')return;if((w.hakT=(w.hakT??0)-dt)<0){w.hakT=zf(.7,1.4);w.hakS=-(w.hakS||1);w.hakA=w.yaw+w.hakS*zf(.9,1.35)}if(d<70){w.ziel??=w.p.clone();w.ziel.set(w.p.x+Math.sin(w.hakA)*20,0,w.p.z+Math.cos(w.hakA)*20)}},
 // ruft einmal, dann kommt ihr Rudel aus der Ferne dazu
 nacht(w,dt,d,alt){alt(dt,d);const S=w.S;if(!w.rief&&w.alarm>.6){w.rief=S.zeit;S.ton?.tier(w.art,'heul',w.p)}
  // aus der Ferne antwortet das Rudel; die Aufnahme klingt schon fern, darum ohne Ort
  if(w.rief&&!w.antwort&&S.zeit>w.rief+2.6){w.antwort=1;S.ton?.spiel('hyaene_ruf_fern',.8)}
  if(w.rief&&!w.kamen&&S.zeit>w.rief+6){w.kamen=1;for(let i=0;i<3;i++){const a=w.yaw+PI+zf(-1,1),x=w.p.x+Math.sin(a)*58,z=w.p.z+Math.cos(a)*58;if(S.W.hw(x,z)<.3)continue;const o=new Wesen(S,w.art,x,z,a+PI,w.herde);o.alarm=1.2;S.tiere.push(o)}}},
 stamm,
 // ein Schlag mit dem Schwanz, und im weiten Umkreis laeuft alles davon
 damm(w,dt,d,alt){alt(dt,d);if(w.zu!=='flucht'||w.im!=='wasser'){w.schlug=0;return}if(w.schlug||w.zt<.3)return;w.schlug=1;if(!(w.klT>0))w.klatsch();const S=w.S;S.ton?.spiel('platsch',1.2,w.p,.7);S.W.ring(w.p.x,w.p.z,2.4);for(const o of S.tiere)if(o!==w&&!o.tot&&!o.pferd&&!WERTE[o.art]?.raub&&hyp(o.p.x-w.p.x,o.p.z-w.p.z)<150)o.alarm=Math.max(o.alarm||0,1.25)},
 // taucht weg und kommt dort hoch, wo der Jaeger gerade nicht hinsieht
 silber(w,dt,d,alt){alt(dt,d);if(w.zu!=='flucht'||w.im!=='wasser'){w.weg5=null;return}
  // luft5: am Ziel oder Zeit um, jetzt bleibt er oben. Den Abstand jedes Mal neu zu pruefen reicht nicht: mit Schwung schiesst er am Ziel vorbei, kehrt unter Wasser um und kommt nie hoch
  if(w.weg5){w.wegT-=dt;if(!w.luft5&&(w.wegT<0||hyp(w.weg5[0]-w.p.x,w.weg5[1]-w.p.z)<2)){w.luft5=1;w.wegT=Math.max(w.wegT,2.8)}}
  if(!w.weg5||w.wegT<0){w.luft5=0;w.wegT=9;const W=w.S.W,J=w.F||w.S.J,vx=-Math.sin(J.yaw||0),vz=-Math.cos(J.yaw||0);let b=null,bw=-9;for(let i=0;i<20;i++){const a=i*.314+zf(-.1,.1),r=zf(12,28),x=w.p.x+Math.sin(a)*r,z=w.p.z+Math.cos(a)*r;if([.35,.7,1].some(k=>W.hw(w.p.x+(x-w.p.x)*k,w.p.z+(z-w.p.z)*k)>-.7))continue;const jx=x-J.p.x,jz=z-J.p.z,l=hyp(jx,jz)||1,n=-(jx*vx+jz*vz)/l+Math.min(l,30)*.012;if(n>bw){bw=n;b=[x,z]}}w.weg5=b||[w.p.x,w.p.z]}
  if(!w.luft5){(w.ziel??=w.p.clone()).set(w.weg5[0],0,w.weg5[1]);w.tz=1.1;w.vz=w.w.schwimm[2]*1.35}else{w.tz=0;w.vz=.15}},
 // laesst sich sein Fleisch nicht nehmen: er weicht nicht, solange er Kraft hat
 nimmer(w,dt,d,alt){if(w.zu==='flucht'&&w.leben>w.max*.35&&d<30)w.setz('drohen');alt(dt,d)},
 // im Sandsturm geht es ruhig weiter, statt sich hinzulegen oder zu fliehen
 mondfuchs,
 huegel(w,dt,d,alt){if(sandsturm(w.S.Uhr.zeit)>.4&&!w.wund&&d>12)w.alarm=Math.min(w.alarm,.2);alt(dt,d)}};
function zweimal(w,dt,d,alt){const vor=w.zu;alt(dt,d);if(vor==='angriff'&&w.zu==='drohen'){if(!w.zwei&&d<40&&w.S.J.leben>0){w.zwei=1;nochmal(w,'angriff')}else w.zwei=0}}
// liegt an Land wie ein angeschwemmter Stamm: kein Laut, kein offenes Maul. Erst wer dicht davorsteht, merkt es. Einmal entdeckt, ist er ein Krokodil wie jedes andere
function stamm(w,dt,d,alt){const F=w.F||w.S.J;if(w.wach||w.zu!=='sonnen'||w.leben<w.max){w.wach=1;alt(dt,d);return}
 w.luft=20;w.badT=99;w.kopf5=0;w.T.maul=0;w.ruhe=1;w.vz=0;w.ziel=null;w.alarm=0;const ab=Math.abs(Math.atan2(Math.sin(Math.atan2(F.p.x-w.p.x,F.p.z-w.p.z)-w.yaw),Math.cos(Math.atan2(F.p.x-w.p.x,F.p.z-w.p.z)-w.yaw)));
 if(F.leben>0&&!w.S.friedlich&&(d<4.2&&ab<1.2||d<2.6)){w.wach=1;w.hit=0;w.S.ton?.tier(w.art,'angriff',w.p);w.setz('angriff')}}
// Er laeuft voraus, wartet, sieht sich um und bellt, wenn man zurueckbleibt. Am Ziel graebt er und macht Platz. Wer auf ihn schiesst, verliert ihn
function mondfuchs(w,dt,d,alt){if(w.leer16){alt(dt,d);return}const S=w.S,o=w.o,J=S.J,W=S.W;if(w.wund||w.leben<w.max){w.verletzt=1;alt(dt,d);if(d>95)w.verlor=1;return}
 w.alarm=Math.min(w.alarm,.2);w.herde.panik=0;o.fressen=0;o.blick=null;w.mf??=weg16(w);const m=w.mf,z=m.P[m.i],e=hyp(z[0]-w.p.x,z[1]-w.p.z),letzt=m.i>=m.P.length-1;
 if(m.da){// am Ziel: erst graben, dann beiseite, sobald jemand kommt
  if(d<4.6||m.weit){m.weit=1;const q=m.neben;if(hyp(q[0]-w.p.x,q[1]-w.p.z)>1){w.setz('wandern');w.nah(new T.Vector3(q[0],0,q[1]),2.4)}else{w.setz('schauen');w.vz=0;w.ziel=null;w.zy=Math.atan2(J.p.x-w.p.x,J.p.z-w.p.z);o.blick=w.blickzu(J.p);if(d>9)m.weit=0}return}
  if(e>.9){w.setz('wandern');w.nah(new T.Vector3(z[0],0,z[1]),1.6);return}w.setz('grasen');w.vz=0;w.ziel=null;o.fressen=1;w.zy=m.neu??=w.yaw;
  if(d<60&&(m.sT=(m.sT||0)-dt)<0){m.sT=.09;const s=Math.sin(w.yaw),c=Math.cos(w.yaw);S.P.neu({art:0,x:w.p.x+s*.2,y:w.p.y+.05,z:w.p.z+c*.2,vx:-s*zf(.8,2)+zf(-.4,.4),vy:zf(.6,1.6),vz:-c*zf(.8,2)+zf(-.4,.4),g:4,s0:zf(.03,.07),s1:zf(.12,.26),l:zf(.5,1),a:.42,ein:.05,c:[.56,.43,.27]})}return}
 if(m.lauf&&d>33||!m.lauf&&d>21){// zu weit zurueck: stehen bleiben, umsehen, rufen
  m.lauf=0;w.setz('schauen');w.vz=0;w.ziel=null;w.zy=Math.atan2(J.p.x-w.p.x,J.p.z-w.p.z);o.blick=w.blickzu(J.p);if((m.rT=(m.rT??2)-dt)<0){m.rT=zf(4,7);if(d<120)S.ton?.tier(w.art,'ruhe',w.p)}return}
 m.lauf=1;if(e<2.2){if(letzt){m.da=1;S.ton?.tier(w.art,'ruhe',w.p)}else m.i++;return}
 w.setz('wandern');w.nah(new T.Vector3(z[0],0,z[1]),d<7?5.5:Math.min(6.5,Math.max(1.9,(J.tempo||0)*1.12)));o.blick=d<16&&Math.sin(S.zeit*.8)>.7?w.blickzu(J.p):null}
// drei bis vier Stationen durch den Sand; an der letzten liegt etwas
function weg16(w){const S=w.S,W=S.W,P=[];let x=w.p.x,z=w.p.z,a=zf(0,6.28);for(let i=0;i<4;i++){let b=null;for(let n=0;n<24&&!b;n++){const q=a+zf(-.6,.6)*(1+n*.18),p=S.platz(x+Math.sin(q)*zf(44,62),z+Math.cos(q)*zf(44,62),10,{wald:.6});if(p&&W.hw(p[0],p[1])>.4&&W.normale(p[0],p[1]).y>.88&&p[0]<-1700&&!(W.plaetze||[]).some(k=>hyp(k.x-p[0],k.z-p[1])<70)){b=p;a=Math.atan2(p[0]-x,p[1]-z)}}if(!b)break;P.push([b[0],b[1]]);[x,z]=b}
 if(!P.length)P.push([w.p.x+3,w.p.z+3]);const L=P[P.length-1];return{P,i:0,neben:[L[0]+Math.sin(a+1.4)*4.6,L[1]+Math.cos(a+1.4)*4.6]}}
Object.assign(EIGEN,{streif:EIGEN.aschene,wegmacher:EIGEN.donner,daemmerstier:zweimal,glutbock:zweimal,dolch:zweimal});
export function eigen(w,id){
 if(id==='lautlos'){/* nur dieses Tier hat keine Stimme */const S=w.S;w.S=Object.create(S,{ton:{get:()=>S.ton&&Object.create(S.ton,{tier:{value(){}}})}});return}
 const E=EIGEN[id];if(!E)return;const q=WERTE[w.art],n=q.flosser?q.koerper:q.verhalten,alt=w[n]?.bind(w);if(!alt)return;w[n]=(dt,d)=>E(w,dt,d,alt)}
