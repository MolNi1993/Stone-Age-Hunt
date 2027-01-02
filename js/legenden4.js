// Legendaere Tiere, vierter Teil (V22): die fuenfundzwanzig des Regenwalds. Aufbau wie legenden2.js (grosse) und legenden3.js (kleine).
import {T} from './kern.js';import {WERTE} from './arten.js';import {baumvogel,schlange} from './waldklein.js';
const PI=Math.PI,hyp=Math.hypot,zf=(a,b)=>a+Math.random()*(b-a),kl=T.MathUtils.clamp,_z=new T.Vector3;
// grau: so weit wird das Fell entfaerbt, bevor ton es toent
const R=(art,ton,gr,leben,tempo,biss,rudel,bild,grau=0)=>({art,ton,gr,leben,tempo,biss,rudel,wo:'regenwald',bild,grau});
// hoch: so weit ueber dem Boden sitzt es; spur: Art und Groesse der Abdruecke
export const KLEIN4={
 abendrot:{art:'ara',klein:1,ton:[1.25,.62,.34],rau:1,hell:.86,s:1.32,zaeh:2,gr:1.3,rudel:0,wo:'regenwald',bild:'fluegel16',ruf:'ara_ruf',hoch:7,spur:[9,.035,.10],muster:['ara_s','ara_f']},
 weissehaube:{art:'hokko',klein:1,ton:[44,41,35],rau:1,hell:.50,grau:.9,s:1.30,zaeh:2,gr:1.3,rudel:0,wo:'regenwald',bild:'fluegel16',ruf:'hokko_ruf',spur:[9,.05,.13],muster:['hokko_s','hokko_f']},
 himmelskralle:{art:'harpyie',klein:1,ton:[.36,.35,.38],rau:1,hell:.90,s:1.36,zaeh:3,gr:1.4,rudel:0,wo:'regenwald',bild:'fluegel16',ruf:'harpyie_ruf',hoch:9,spur:[9,.06,.15],muster:['harpyie_s','harpyie_f']},
 flussmutter:{art:'anakonda',klein:1,ton:[.66,.60,.50],rau:.9,hell:9,s:1.62,zaeh:4,gr:1.6,rudel:0,wo:'regenwald',bild:'schlange16',ruf:'anakonda_droh',spur:[10,.30,0],muster:['anakonda_l','anakonda_r']}};
export const WALDLEG={
 mitternacht:R('jaguar',[.020,.021,.024],1.16,2.2,1.06,1.25,0,'tatze',.85),
 streif:R('tiger',[3.3,3.15,2.85],1.12,1.9,1.03,1.15,0,'tatze',.90),
 goldfleck:R('ozelot',[1.40,1.16,.72],1.26,2.6,1.10,1.2,0,'tatze'),
 wegmacher:R('waldelefant',[.62,.52,.44],1.16,1.7,1.03,1.2,0,'mammut12'),
 trommler:R('riesenaffe',[2.7,2.68,2.62],1.14,1.9,1.05,1.2,0,'hand22',.90),
 moosruecken:R('riesenfaultier',[.66,.86,.44],1.14,1.6,1.05,1.2,0,'tatze'),
 schlammkoenig:R('zwergflusspferd',[.74,.56,.44],1.32,2.1,1.08,1.3,0,'huf16'),
 daemmerstier:R('gaur',[1.9,1.15,.80],1.14,1.9,1.04,1.2,0,'horn16'),
 mondsattel:R('tapir',[2.4,2.36,2.26],1.18,1.9,1.10,1,0,'huf16',.7),
 rottenmutter:R('pekari',[1.58,1.56,1.50],1.34,2.6,1.05,1.3,7,'huf16',.7),
 waldgeist:R('okapi',[2.7,2.55,2.25],1.14,1.8,1.10,1,0,'horn16',.72),
 glutbock:R('bongo',[.86,.50,.40],1.16,1.9,1.06,1.25,0,'horn16',.30),
 beller:R('muntjak',[.36,.30,.27],1.30,2.4,1.10,1.2,0,'horn16',.50),
 nebelfahne:R('ameisenbaer',[2.9,2.88,2.80],1.24,2.2,1.06,1.5,0,'tatze',.85),
 steinerne:R('glyptodon',[.72,.74,.78],1.18,1.5,1.06,1.25,0,'panzer22'),
 flussvater:R('wasserschwein',[1.05,.80,.62],1.50,2.6,1.05,1,5,'huf16',.40),
 langnase:R('nasenbaer',[2.6,2.5,2.3],1.40,2.8,1.06,1.3,0,'tatze',.75),
 blaugesicht:R('mandrill',[.78,.84,.98],1.26,2.3,1.05,1.3,5,'hand22'),
 stimme:R('bruellaffe',[.17,.168,.172],1.34,2.6,1.06,1.2,2,'hand22',.90),
 dolch:R('kasuar',[.74,.92,1.18],1.16,2.0,1.06,1.35,0,'dolch22'),
 drache:R('waran',[.50,.48,.46],1.48,2.3,1.08,1.35,0,'echse16'),...KLEIN4};
const nochmal=(w,zu)=>{w.durch=w.stossT=0;w.hit=0;w.neuZiel=0;w.setz(zu)};
// sieht der Jaeger gerade hin?
const blickt=(J,w)=>{const x=w.p.x-J.p.x,z=w.p.z-J.p.z,l=hyp(x,z)||1,a=J.yaw||0;return(-Math.sin(a)*x-Math.cos(a)*z)/l>.72};
// die ganze Gruppe geht los
function alle(w){for(const o of w.herde.L)if(o!==w&&!o.tot&&!/angriff|stoss/.test(o.zu)){o.alarm=Math.max(o.alarm,1.5);nochmal(o,'angriff')}}
// alles Wild im Umkreis erschrickt
function warne(w,r){for(const o of w.S.tiere)if(o.herde!==w.herde&&!o.tot&&!o.pferd&&!WERTE[o.art]?.raub&&hyp(o.p.x-w.p.x,o.p.z-w.p.z)<r)o.alarm=Math.max(o.alarm||0,1.25)}
export const EIGEN4={
 // kommt nur, solange man ihr den Ruecken zeigt: unter einem Blick drueckt sie sich hin und wartet
 mitternacht(w,dt,d,alt){alt(dt,d);const J=w.S.J;if((w.F||J)!==J||w.wund&&w.leben<w.max*.5)return;const sieht=blickt(J,w);if(!/schleichen|ducken|lauern/.test(w.zu))return;if(sieht&&d>7){w.vz=0;w.ziel=null;w.zt=Math.min(w.zt,.3);w.o.droh=0}else if(!sieht)w.vz*=1.35},
 // springt oben von Stamm zu Stamm, lange bevor man unter ihm steht (baumklettern.js)
 goldfleck(w,dt,d,alt){w.w.wipfel||(w.w={...w.w,wipfel:1});w.erst5=1;if(w.zu!=='flucht')w.rast5=9;alt(dt,d)},
 // trommelt, rennt, und rennt gleich noch einmal
 trommler(w,dt,d,alt){const vor=w.zu;alt(dt,d);if(vor==='angriff'&&/weichen|drohen/.test(w.zu)){if(!w.zwei&&d<30&&w.S.J.leben>0){w.zwei=1;nochmal(w,'angriff')}else w.zwei=0}},
 // ungestoert heilt er
 moosruecken(w,dt,d,alt){alt(dt,d);const z=w.S.zeit;if(w.leben<(w.lv??w.leben)-.5)w.lt=z;if(z-(w.lt??-99)>9&&w.leben<w.max){w.leben=Math.min(w.max,w.leben+dt*w.max*.010);w.blut=0}w.lv=w.leben},
 // flieht ins Wasser und kommt von dort zurueck
 schlammkoenig(w,dt,d,alt){alt(dt,d);if(w.zu==='flucht'&&w.S.W.hw(w.p.x,w.p.z)<-.4&&w.zt>2.5&&d<42&&w.S.zeit>(w.wieder||0)&&w.leben>w.max*.15){w.wieder=w.S.zeit+14;w.fl=0;w.S.ton?.tier(w.art,'angriff',w.p);nochmal(w,'angriff')}},
 // hoert und riecht weiter als alle anderen
 mondsattel(w,dt,d,alt){if(!w.fein){w.fein=1;w.w={...w.w,nase:w.w.nase*1.5,sicht:w.w.sicht*1.35,ohr:w.w.ohr*1.35}}alt(dt,d)},
 rottenmutter(w,dt,d,alt){alt(dt,d);if(w.leben<w.max-.5&&w.S.zeit>(w.rief||0)){w.rief=w.S.zeit+16;w.S.ton?.tier(w.art,'angriff',w.p);alle(w)}},
 blaugesicht(w,dt,d,alt){const vor=w.zu;alt(dt,d);if((w.zu==='drohen'&&vor!=='drohen'&&d<18||w.leben<w.max-.5)&&w.S.zeit>(w.rief||0)){w.rief=w.S.zeit+18;w.S.ton?.tier(w.art,'droh',w.p);alle(w)}},
 // laeuft nur ein kurzes Stueck und steht dann still zwischen den Staemmen
 waldgeist(w,dt,d,alt){alt(dt,d);if(w.zu==='flucht'&&w.zt>3.2&&d>24&&!w.wund){w.alarm=.15;w.herde.panik=0;w.fl=0;w.herde.fa=undefined;w.setz('schauen');w.vz=0;w.ziel=null}},
 // bellt, und der ganze Wald weiss Bescheid
 beller(w,dt,d,alt){const vor=w.zu;alt(dt,d);if(w.zu==='flucht'&&vor!=='flucht'){w.belT=0;w.bel=4}if(w.bel>0&&(w.belT=(w.belT||0)-dt)<0){w.belT=.9;w.bel--;w.S.ton?.tier(w.art,'alarm',w.p);if(w.bel===3)warne(w,190)}},
 // sein Ruf leert den halben Wald
 stimme(w,dt,d,alt){alt(dt,d);if((w.rufT=(w.rufT??zf(6,16))-dt)<0){w.rufT=zf(28,52);if(d<260){w.S.ton?.tier(w.art,'ruf',w.p);warne(w,170)}}},
 // nur wo der Panzer aufhoert, trifft man ihn
 steinerne(w,dt,d,alt){if(!w.stein5){w.stein5=1;const t=w.treffer.bind(w);w.treffer=(zone,s,...r)=>{const hart=!/Bauch|Hals|Bein/.test(zone);if(hart)w.S.ton?.spiel('treffer_holz',.9,w.p,.7);return t(zone,hart?s*.22:s,...r)}}alt(dt,d)}};
const scheuche=(w,K,g,b)=>{g.schreck=K.S.J.p.clone();K.S.ton.spiel(g.art+'_zorn',1,b.p);if(b.zu==='da'){b.zu='los';b.t=0}};
export const TU4={
 abendrot:{tu(w,K,g,b,dt){baumvogel(K,g,dt,{scheu:22,hoch:18})},trifft:scheuche},
 weissehaube:{tu(w,K,g,b,dt){g.mitte.copy(b.p);K.voegel(g,dt)},trifft:scheuche},
 // stoesst von oben herab, aus der Hoehe ueber den Kronen, und steigt gleich wieder auf
 himmelskralle:{trifft(w,K,g,b){w.an5=0;w.anT=zf(9,15);scheuche(w,K,g,b)},tu(w,K,g,b,dt){const S=K.S,J=S.J;if(b.zu==='tot'){baumvogel(K,g,dt);return}
  const d=hyp(J.p.x-b.p.x,J.p.z-b.p.z),da=J.an&&!S.friedlich&&J.leben>0&&!J.unter&&!S.nacht;
  if(!w.an5){if(da&&d<75&&b.zu!=='los'&&(w.anT=(w.anT??zf(6,12))-dt)<0){w.an5=1;w.t5=0;if(b.zu==='da'){b.vh=2;b.v.set(0,1.5,0)}b.zu='flug';S.ton.spiel('harpyie_ruf',1.1,b.p,.9)}else{baumvogel(K,g,dt,{scheu:12,hoch:16});return}}
  w.t5+=dt;g.mitte.copy(b.p);const boden=S.W.hoehe(J.p.x,J.p.z);let glatt=0;
  if(w.an5===1){const a=S.zeit*.5;K.flieg(b,J.p.x+Math.sin(a)*22,boden+27,J.p.z+Math.cos(a)*22,dt,{v:13,wen:2.2,steig:8});if(b.p.y>boden+22&&w.t5>3||w.t5>10){w.an5=2;w.t5=0;w.hat5=0;S.ton.spiel('harpyie_angriff',1.2,b.p)}}
  else if(w.an5===2){glatt=1;const D=K.flieg(b,J.p.x,J.p.y+1.35,J.p.z,dt,{v:19,wen:4.5,steig:16});if(!w.hat5&&D<1.5&&Math.abs(b.p.y-J.p.y-1.3)<1.5){w.hat5=1;if(da&&!J.reitet)J.schaden(17,'harpyie');S.ton.spiel('fluegel_gross',1.2,b.p)}if(w.hat5||w.t5>5){w.an5=3;w.t5=0}}
  else{K.flieg(b,b.p.x+Math.sin(b.yaw)*30,boden+17,b.p.z+Math.cos(b.yaw)*30,dt,{v:13,wen:2,steig:8});if(w.t5>2.2){w.an5=0;w.anT=zf(9,16);b.ft=0;g.schreck=null;if(b.st)b.zu='flug'}}
  K.schlag(b,dt,3.0,.62,glatt);K.zeig('harpyie_f',b.p,b.s,b.yaw,b.pit,b.rol,b.ph,b.A,glatt?.30:.05)}},
 flussmutter:{tu(w,K,g,b,dt){schlange(K,g,dt,{kraft:1.5,halten:5,weit:1})},trifft(w,K,g,b){b.zu='weg';b.t=zf(6,10);b.fl=5;b.ruh=zf(4,7);b.zi=null;K.S.ton.spiel('anakonda_zorn',1,b.p)}}};
