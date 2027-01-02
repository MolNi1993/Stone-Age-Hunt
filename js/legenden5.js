// Legendaere Tiere, fuenfter Teil (V23): eine fuer jede neue Art und fuer die neun alten, die noch keine hatten. Aufbau wie legenden4.js.
// wo: 'land' Weites Land, 'tal land' auch das Tal, 'wueste', 'kueste' erst, wenn man dort war (legenden.js dortLebt).
import {T} from './kern.js';import {WERTE} from './arten.js';import {EIGEN4} from './legenden4.js';import {bergauf} from './nordwild.js';import {vogel,bartgeier,alk,murmel,springmaus,schildkroete} from './nordklein.js';
const PI=Math.PI,hyp=Math.hypot,zf=(a,b)=>a+Math.random()*(b-a),dw=a=>Math.atan2(Math.sin(a),Math.cos(a)),kl=T.MathUtils.clamp;
const R=(art,ton,gr,leben,tempo,biss,rudel,wo,bild,grau=0)=>({art,ton,gr,leben,tempo,biss,rudel,wo,bild,grau}),K_=(art,ton,hell,s,zaeh,wo,bild,ruf,spur,muster,m={})=>({art,klein:1,ton,rau:1,hell,s,zaeh,gr:s,rudel:0,wo,bild,ruf,spur,muster,...m});
// kleine: hell = ab dieser Helligkeit bleibt die Farbe; spur: Art und Groesse der Abdruecke
export const KLEIN5={
 mondhase:K_('hase',[.30,.30,.34],9,1.30,2,'tal land','tatze','hase_laeuft',[2,.03,.05],['hase_l','hase_s'],{grau:.9}),
 schneebraut:K_('huhn',[34,33,31],.60,1.34,2,'tal land','fluegel16','huhn_ruf',[9,.03,.06],['huhn_s','huhn_f'],{grau:.9}),
 smaragd:K_('ente',[.46,.74,.58],.84,1.34,2,'tal land','fluegel16','ente_ruf',[9,.03,.06],['ente_s','ente_f'],{bunt:1}),
 bergwaechter:K_('murmeltier',[2.3,2.2,2.0],9,1.42,3,'land','tatze','murmeltier_pfiff',[5,.03,.05],['murmeltier_l','murmeltier_s'],{grau:.8}),
 trommelfuss:K_('springmaus',[.42,.34,.28],9,1.70,1,'land','tatze','springmaus_huscht',[2,.014,.02],['springmaus'],{grau:.4}),
 hundertjaehrige:K_('schildkroete',[.62,.66,.60],9,2.10,6,'wueste','panzer22','schildkroete_zischt',[5,.06,.04],['schildkroete_l','schildkroete_z'],{grau:.5}),
 donnerbart:K_('trappe',[1.05,.66,.44],.90,1.26,4,'land','fluegel16','trappe_ruf',[9,.06,.14],['trappe_s','trappe_f']),
 schwarzertaenzer:K_('auerhahn',[.42,.44,.50],.90,1.30,3,'land','fluegel16','auerhahn_balz',[9,.05,.11],['auerhahn_s','auerhahn_f']),
 rotehenne:K_('steinhuhn',[1.15,.62,.44],.80,1.36,2,'land','fluegel16','steinhuhn_ruf',[9,.03,.06],['steinhuhn_s','steinhuhn_f']),
 nachtschwan:K_('schwan',[.045,.046,.052],9,1.16,3,'land','fluegel16','schwan_ruf',[9,.07,.15],['schwan_s','schwan_f'],{grau:.9}),
 silberkranich:K_('kranich',[3.0,2.95,2.85],.86,1.18,3,'land','fluegel16','kranich_ruf',[9,.06,.14],['kranich_s','kranich_f'],{grau:.9}),
 nachtrufer:K_('uhu',[.34,.34,.38],.92,1.24,3,'land','fluegel16','uhu_ruf',[9,.05,.11],['uhu_s','uhu_f'],{grau:.5,hoch:5}),
 schneeauge:K_('schneeeule',[1.08,1.07,1.05],.30,1.28,3,'land','fluegel16','schneeeule_ruf',[9,.05,.11],['schneeeule_s','schneeeule_f'],{grau:.9}),
 klippenkoenig:K_('riesenalk',[2.6,2.5,2.35],.84,1.36,4,'kueste','fluegel16','riesenalk_ruf',[9,.06,.13],['riesenalk_s'],{grau:.9}),
 buntschnabel:K_('papageitaucher',[2.9,2.7,2.4],.60,1.44,2,'kueste','fluegel16','papageitaucher_ruf',[9,.03,.06],['papageitaucher_s','papageitaucher_f'],{grau:.7,bunt:1}),
 rotekoenigin:K_('flamingo',[.92,.46,.40],.95,1.20,3,'wueste','fluegel16','flamingo_ruf',[9,.06,.13],['flamingo_s','flamingo_f']),
 knochenbrecher:K_('bartgeier',[.62,.42,.34],.88,1.24,3,'land','fluegel16','bartgeier_ruf',[9,.06,.15],['bartgeier_s','bartgeier_f'],{hoch:30}),
 leitgans:K_('gans',[2.5,2.45,2.35],.86,1.24,3,'land','fluegel16','gans_ruf',[9,.05,.11],['gans_s','gans_f'],{grau:.85})};
export const NORDLEG={
 krone:R('rothirsch',[2.5,2.46,2.38],1.16,2.3,1.05,1.3,0,'land','horn16',.80),
 torfkoenig:R('elch',[.52,.48,.46],1.14,1.9,1.04,1.2,0,'land','horn16',.30),
 weissericke:R('reh',[4.0,3.9,3.7],1.20,2.0,1.12,1,0,'land','horn16',.85),
 gratpfeifer:R('gaemse',[.34,.32,.32],1.20,2.1,1.08,1.2,0,'land','horn16',.60),
 schneckenhorn:R('mufflon',[2.2,2.14,2.02],1.22,2.2,1.06,1.35,0,'land','horn16',.75),
 sandbart:R('maehnenspringer',[1.5,1.42,1.26],1.18,2.0,1.08,1.25,0,'wueste','horn16',.35),
 zweispeere:R('oryx',[1.35,1.34,1.30],1.16,2.0,1.06,1.35,0,'wueste','horn16',.70),
 wollberg:R('yak',[5.2,4.5,3.3],1.14,1.8,1.04,1.2,4,'land','horn16',.60),
 einhorn:R('elasmotherium',[3.3,3.24,3.1],1.12,1.6,1.03,1.2,0,'land','horn16',.85),
 eisvater:R('eisbaer',[.90,.80,.62],1.16,1.9,1.04,1.3,0,'kueste','tatze'),
 feuerschweif:R('fuchs',[1.10,.84,.68],1.26,2.4,1.12,1,0,'land','tatze'),
 steinfuchs:R('polarfuchs',[.30,.34,.40],1.26,2.4,1.08,1,0,'land','tatze',.90),
 grimbart:R('dachs',[2.9,2.84,2.7],1.34,2.5,1.06,1.5,0,'land','tatze',.80),
 graupfote:R('wildkatze',[1.9,1.9,1.9],1.34,2.5,1.08,1.9,0,'land','tatze',.85),
 nachtauge:R('leopard',[.085,.083,.085],1.16,2.1,1.06,1.25,0,'land','tatze',.85),
 wolkentatze:R('schneeleopard',[2.3,2.28,2.24],1.18,2.1,1.06,1.25,0,'land','tatze',.80),
 windspiel:R('gepard',[1.5,1.44,1.32],1.16,2.2,1.06,1.5,0,'land','tatze',.55),
 pfeiferin:R('rothund',[1.14,.90,.76],1.24,2.8,1.04,1.3,8,'land','wolf'),
 aschenlaeufer:R('schakal',[.52,.52,.56],1.26,2.4,1.06,1.3,0,'wueste','tatze',.75),
 tausendspitz:R('stachelschwein',[1.6,1.56,1.48],1.42,2.6,1.15,1.6,0,'land','stachel16',.60),
 krummhauer:R('warzenschwein',[.66,.46,.38],1.28,2.2,1.06,1.35,0,'wueste','huf16'),
 winterblitz:R('hermelin',[1.16,1.16,1.18],1.70,3.0,1.15,1,0,'land','tatze',.70),
 goldkehle:R('marder',[1.34,1.14,.88],1.46,2.8,1.10,1,0,'land','tatze'),
 schneebart:R('makak',[2.9,2.84,2.72],1.34,2.6,1.05,1.6,8,'land','hand22',.80),
 sturmhaube:R('klappmuetze',[.40,.38,.40],1.20,2.0,1.10,1.4,0,'kueste','huf16',.50),
 sturmmaehne:{...R('pferd',[2.9,2.84,2.7],1.10,1.6,1.10,1,0,'tal land','huf16',.85),zahm:1},
 weissgeweih:R('rentier',[3.6,3.55,3.4],1.16,1.9,1.08,1.1,5,'tal land','horn16',.85),
 staubwaelzer:R('wisent',[3.0,2.6,1.9],1.14,1.8,1.05,1.2,3,'tal land','horn16',.50),
 bogenhorn:R('nashorn',[.36,.33,.32],1.14,1.7,1.05,1.2,0,'tal land','horn16',.50),
 silberbauch:R('robbe',[2.5,2.46,2.36],1.26,2.0,1.12,1,0,'kueste','huf16',.80),
 elfenbein:R('walross',[1.9,1.7,1.5],1.12,1.7,1.06,1.2,2,'kueste','mammut12',.55),...KLEIN5};

// ---------- Orte ----------
// Diese warten am Wasser: der letzte Ort rueckt ans Ufer (legenden.js orte)
export const AMWASSER5=/^(torfkoenig|smaragd|nachtschwan|rotekoenigin|leitgans|silberkranich)$/,NURNACHTS5=/^trommelfuss$/;
// An der Kueste: von dort, wo man steht, sonst von der Eiskante aus; Robben liegen zuletzt auf dem Eis, hoechstens 9 m vom offenen Wasser
export function orteKueste(k,{S,W,J},KUESTE_){const am=/sturmhaube|silberbauch|elfenbein|klippenkoenig|buntschnabel/.test(k),[lx,lz]=W.meer(J.x,J.z)>-700?[J.x,J.z]:[-375,2150],wasser=(x,z,r)=>{for(let i=0;i<8;i++)if(W.hw(x+Math.sin(i*.785)*r,z+Math.cos(i*.785)*r)<-.42)return true;return false},rund=x=>Math.round(x*10)/10;
 const ok=(x,z)=>W.hw(x,z)>.3&&W.normale(x,z).y>.86&&(W.plaetze||[]).every(p=>hyp(p.x-x,p.z-z)>85)&&W.meer(x,z)<-4;
 for(let n=0;n<90;n++){let zi=null;const a=Math.random()*2*PI,d=zf(190,420),x0=lx+Math.sin(a)*d,z0=lz+Math.cos(a)*d;
  if(am){for(let i=0;i<30&&!zi;i++){const x=x0+zf(-70,70),z=z0+zf(-90,90);if(W.hw(x,z)>.10&&W.hw(x,z)<1.6&&wasser(x,z,8)&&!wasser(x,z,2.4))zi=[x,z]}if(!zi)continue}else{if(!ok(x0,z0)||W.meer(x0,z0)<-420)continue;zi=[x0,z0]}
  const dx=zi[0]-lx,dz=zi[1]-lz,l=hyp(dx,dz);if(l<150||l>560)continue;const O=[];for(const[t,s]of[[.42,zf(-40,40)],[.62,zf(-45,45)],[.82,zf(-25,25)]]){const p=S.platz(lx+dx*t-dz/l*s,lz+dz*t+dx/l*s,32,{wald:.6});if(!p||!ok(p[0],p[1]))break;O.push(p.slice(0,2).map(rund))}if(O.length===3)return[...O,zi.map(rund)]}
 return null}

// ---------- Die Grossen ----------
const nochmal=(w,zu)=>{w.durch=w.stossT=0;w.hit=0;w.neuZiel=0;w.setz(zu)},blickt=(J,w)=>{const x=w.p.x-J.p.x,z=w.p.z-J.p.z,l=hyp(x,z)||1,a=J.yaw||0;return(-Math.sin(a)*x-Math.cos(a)*z)/l>.72};
function alle(w){for(const o of w.herde.L)if(o!==w&&!o.tot&&!/angriff|stoss/.test(o.zu)){o.alarm=Math.max(o.alarm,1.5);nochmal(o,'angriff')}}
function warne(w,r){for(const o of w.S.tiere)if(o.herde!==w.herde&&!o.tot&&!o.pferd&&!WERTE[o.art]?.raub&&hyp(o.p.x-w.p.x,o.p.z-w.p.z)<r)o.alarm=Math.max(o.alarm||0,1.25)}
// Ein Fluchttier, das sich stellt: von da an verhaelt es sich wie eines, das sich wehrt (ki.js nimmt w.w.verhalten)
function stellt(w,o={}){if(w.stellt5)return;w.stellt5=1;w.w={...w.w,verhalten:'wehrhaft',droh:{t:.9,weit:16},stoss:{k:4.5,y:1.7},festAb:5,feuer:0,standhaft:1,wut:1,reich:w.w.reich||1.6,biss:w.w.biss||10,...o};w.fl=0;w.herde.fa=undefined;w.alarm=1.5;w.ruf=0;w.setz('drohen')}
const mal=n=>(w,dt,d,alt)=>{const vor=w.zu;alt(dt,d);if(vor==='angriff'&&w.zu==='drohen'){w.mal5=(w.mal5||0)+1;if(w.mal5<n&&d<42&&w.S.J.leben>0)nochmal(w,'angriff');else w.mal5=0}},zweimal=mal(2);
// scharfe Haken, immer abwechselnd
const haken=(a,b)=>(w,dt,d,alt)=>{alt(dt,d);if(w.zu!=='flucht'||d>75)return;if((w.hakT=(w.hakT??0)-dt)<0){w.hakT=zf(a,b);w.hakS=-(w.hakS||1);w.hakA=w.yaw+w.hakS*zf(.9,1.4)}(w.ziel??=w.p.clone()).set(w.p.x+Math.sin(w.hakA)*18,0,w.p.z+Math.cos(w.hakA)*18)};
const hinauf=(w,dt,d)=>{if((w.gratT=(w.gratT||0)-dt)<0){w.gratT=.7;w.gratZ=bergauf(w,(w.F||w.S.J).p,28,.3)}if(w.gratZ)(w.ziel??=w.p.clone()).set(w.gratZ[0],0,w.gratZ[1])};
function staub(w,dt){if(w.v>6&&(w.stT5=(w.stT5||0)+dt*22)>1){const P=w.S.P,s=Math.sin(w.yaw),c=Math.cos(w.yaw);while(w.stT5>1){w.stT5--;P.neu({art:0,x:w.p.x-s*zf(.3,1.4),y:w.p.y+zf(.05,.4),z:w.p.z-c*zf(.3,1.4),vx:-s*zf(.2,1),vy:zf(.2,.7),vz:-c*zf(.2,1),s0:zf(.25,.5),s1:zf(1.3,2.4),l:zf(1.6,3),a:.28,ein:.15,c:[.50,.41,.29]})}}}
export const EIGEN5={
 // roehrt, dass man ihn von weitem hoert. Verwundet laeuft er nicht mehr davon
 krone(w,dt,d,alt){if(w.wund&&!w.stellt5&&d<60){stellt(w);return}alt(dt,d);if((w.rufT=(w.rufT??zf(5,14))-dt)<0){w.rufT=zf(26,48);if(d>16&&d<300&&w.zu!=='flucht')w.S.ton?.tier(w.art,'ruf',w.p)}},
 torfkoenig:EIGEN4.schlammkoenig,weissericke:EIGEN4.waldgeist,goldkehle:EIGEN4.goldfleck,wollberg:EIGEN4.rottenmutter,grimbart:EIGEN4.moosruecken,weissgeweih:EIGEN4.mondsattel,
 // sein Pfiff warnt den ganzen Hang, dann ist er oben
 gratpfeifer(w,dt,d,alt){const vor=w.zu;alt(dt,d);if(w.zu!=='flucht')return;if(vor!=='flucht'){w.S.ton?.tier(w.art,'alarm',w.p);warne(w,190)}hinauf(w,dt,d)},
 // laeuft erst fort, dreht dann um und rammt, zweimal
 schneckenhorn(w,dt,d,alt){if(!w.stellt5){alt(dt,d);if(w.zu==='flucht'&&w.zt>1.4&&d<26)stellt(w,{wut:1});return}alt(dt,d)},
 sandbart(w,dt,d,alt){alt(dt,d);if(w.zu==='flucht')hinauf(w,dt,d);if(d<160)staub(w,dt)},
 // droht nicht erst
 zweispeere(w,dt,d,alt){const vor=w.zu;alt(dt,d);if(w.zu==='drohen'&&w.zt>.3&&d<24&&w.S.J.leben>0){if(vor==='angriff'&&w.zwei){w.zwei=0;return}w.zwei=1;nochmal(w,'angriff')}},
 einhorn(w,dt,d,alt){zweimal(w,dt,d,alt);if(w.zu==='angriff'&&w.v>4&&(w.rammT=(w.rammT||0)-dt)<0&&w.S.W.wall?.rennt?.(w,.9))w.rammT=1.5},
 // fuerchtet kein Feuer und riecht dich ueber die halbe Kueste
 eisvater(w,dt,d,alt){if(!w.fein){w.fein=1;w.w={...w.w,feuer:0,weicht:0,nase:w.w.nase*1.6,droh:{...w.w.droh,t:1}}}alt(dt,d);if(w.zu==='weichen'&&w.zt>.5&&d<9)w.setz('angriff')},
 feuerschweif:haken(.55,1.1),winterblitz:haken(.28,.6),
 // laeuft nicht weit: er legt sich hin und sieht aus wie ein Stein
 steinfuchs(w,dt,d,alt){if(w.liegt5){if(d<7.5||w.leben<w.liegL-.5){w.liegt5=0;w.alarm=1.4;w.setz('flucht');w.S.ton?.tier(w.art,'alarm',w.p)}else{w.setz('kauern');w.vz=0;w.ziel=null;w.ruhe=1;w.o.blick=null;w.o.fressen=0;w.alarm=Math.min(w.alarm,.3);w.herde.panik=0;if(d>90)w.liegt5=0;return}}
  alt(dt,d);if(w.zu==='flucht'&&w.zt>2.6&&d>24){w.liegt5=1;w.liegL=w.leben;w.fl=0;w.herde.fa=undefined}},
 // wer ihr zu nahe kommt, dem springt sie ins Gesicht
 graupfote(w,dt,d,alt){if(!w.stellt5&&w.alarm>.4&&d<6.5)stellt(w,{droh:{t:.35,weit:12},stoss:{k:2.2,y:1.2},festAb:2.5,reich:1.2});alt(dt,d);if(w.stellt5&&w.zu==='angriff'&&w.zt>2.5&&d>14){w.stellt5=0;w.w={...w.w,verhalten:'beute',flucht:WERTE.wildkatze.flucht};w.alarm=1.4;w.setz('flucht')}},
 // kommt nie von vorn: schleicht im Bogen, bis sie in deinem Ruecken ist
 nachtauge(w,dt,d,alt){alt(dt,d);const J=w.F||w.S.J;if(J!==w.S.J||!/schleichen|ducken/.test(w.zu)||w.wund&&w.leben<w.max*.4||d<6)return;if(blickt(J,w)&&d<34){if(w.zu==='ducken')w.setz('schleichen');const r=kl(d,13,26),a=Math.atan2(w.p.x-J.p.x,w.p.z-J.p.z),h=(J.yaw||0),e=dw(h-a),s=Math.sign(e)||1,b=a+s*Math.min(.6,Math.abs(e));(w.ziel??=w.p.clone()).set(J.p.x+Math.sin(b)*r,0,J.p.z+Math.cos(b)*r);w.vz=w.w.v[1]*.9}},
 // nach jedem Sprung ist sie ueber dir am Hang
 wolkentatze(w,dt,d,alt){const vor=w.zu;alt(dt,d);if(w.zu==='weichen'&&/sprung|schlag/.test(vor))w.hoch5=3.4;if(w.hoch5>0){w.hoch5-=dt;if(w.zu==='weichen'){hinauf(w,dt,d);w.vz=w.w.v[2]*.8;w.zt=Math.min(w.zt,.4)}}},
 // ihm geht die Puste nicht aus
 windspiel(w,dt,d,alt){w.pu=9;w.aus5=0;haken(.9,1.8)(w,dt,d,alt)},
 // laesst der Mut nach, pfeift sie das Rudel wieder zusammen
 pfeiferin(w,dt,d,alt){const H=w.herde;if(H.mut<.45&&(w.pf5||0)<2&&w.leben>w.max*.35){w.pf5=(w.pf5||0)+1;H.mut=1;H.pause=0;w.S.ton?.spiel('leg_rothund_ruf',1.1,w.p);for(const o of H.L)if(!o.tot&&o.leben>o.max*.35)o.setz('kreisen')}alt(dt,d)},
 // folgt dir im Abstand eines Bogenschusses; siehst du hin, steht er
 aschenlaeufer(w,dt,d,alt){const J=w.S.J;if(w.wund||w.F&&w.F!==J||d<26||d>150||!J.an||w.zu==='flucht'){alt(dt,d);return}w.alarm=Math.min(w.alarm,.3);w.o.fressen=0;const sieht=blickt(J,w);if(d>46&&!sieht){w.setz('wandern');w.nah(new T.Vector3(J.p.x,0,J.p.z),d>70?w.w.v[1]*1.3:w.w.v[1]*.8)}else{w.setz('schauen');w.vz=0;w.ziel=null;w.zy=Math.atan2(J.p.x-w.p.x,J.p.z-w.p.z);w.o.blick=w.blickzu(J.p);if((w.heT=(w.heT??zf(4,12))-dt)<0){w.heT=zf(22,46);w.S.ton?.tier(w.art,'heul',w.p)}}},
 // seine Stacheln gehen tiefer
 tausendspitz(w,dt,d,alt){if(w.w.dorn===1)w.w={...w.w,dorn:2.4};zweimal(w,dt,d,alt)},
 krummhauer:mal(3),
 // triffst du ihn, kommt die ganze Horde
 schneebart(w,dt,d,alt){alt(dt,d);if(w.leben<w.max-.5&&w.S.zeit>(w.rief||0)){w.rief=w.S.zeit+22;w.S.ton?.tier(w.art,'alarm',w.p);for(const o of w.herde.L)if(!o.tot)stellt(o,{droh:{t:.5,weit:20},stoss:{k:2,y:.9},festAb:2.2,reich:1.2})}},
 // mit dem ganzen Gewicht, und die Herde gleich hinterher
 staubwaelzer(w,dt,d,alt){zweimal(w,dt,d,alt);if(d<160)staub(w,dt);if(w.leben<w.max-.5&&!w.rief){w.rief=1;alle(w)}},
 // vergisst nicht: einmal gereizt, folgt es deiner Spur, bis eines von euch liegt
 bogenhorn(w,dt,d,alt){if(w.wund||w.zu==='angriff')w.spur5=w.S.zeit+90;if(w.spur5>w.S.zeit&&d<170&&w.S.J.leben>0){w.alarm=Math.max(w.alarm,d<45?1:.5);if(w.zu==='flucht'){w.fl=0;w.setz('drohen')}}alt(dt,d);if(w.spur5>w.S.zeit&&w.zu==='wachsam'&&d>20){const J=w.S.J;w.nah(new T.Vector3(J.p.x,0,J.p.z),w.w.v[1]*.8)}},
 // warnt das ganze Eis
 silberbauch(w,dt,d,alt){const vor=w.zu;alt(dt,d);if(w.zu==='flucht'&&vor!=='flucht')warneEis(w,160)},
 elfenbein(w,dt,d,alt){alt(dt,d);if((w.zu==='drohen'||w.leben<w.max-.5)&&w.S.zeit>(w.rief||0)){w.rief=w.S.zeit+16;for(const o of w.herde.L)if(o!==w&&!o.tot&&o.im!=='wasser'){o.alarm=1.2;if(!/angriff|schlag/.test(o.zu))o.setz('drohen')}}},
 // drohen ist ihr zu langweilig
 sturmhaube(w,dt,d,alt){alt(dt,d);if(w.zu==='drohen'&&w.zt>.7&&d<11&&w.S.J.leben>0&&w.im!=='wasser')w.setz('angriff')}};
function warneEis(w,r){for(const o of w.S.tiere)if(o!==w&&!o.tot&&o.w.flosser&&hyp(o.p.x-w.p.x,o.p.z-w.p.z)<r)o.alarm=Math.max(o.alarm||0,1.1)}

// ---------- Die Kleinen ----------
const scheuche=(w,K,g,b)=>{g.schreck=K.S.J.p.clone();K.S.ton.spiel(g.art+'_zorn',1,b.p);w.an5=0;if(b.zu==='da'){b.zu='los';b.t=0}},zorn=(w,K,g,b)=>{g.schreck=K.S.J.p.clone();K.S.ton.spiel(g.art+'_zorn',1,b.p)};
const frueh=(r)=>(K,g,b)=>{if(b.zu==='da'||b.zu==='wach')if(K.gefahr(b.p)<r)g.schreck=(K.gq||K.S.J.p).clone()};
// Ein Vogel, der angreift: steigt auf, kreist einmal, stoesst herab. o: {art, hoch, v, kraft, pause:[a,b], weit, wann(S), ruf, hz, A, normal:{}}
function stoesst(w,K,g,b,dt,o){const S=K.S,J=S.J,W=S.W;if(b.zu==='tot'){vogel(K,g,dt);return}const d=hyp(J.p.x-b.p.x,J.p.z-b.p.z),da=J.an&&!S.friedlich&&J.leben>0&&!J.unter&&(!o.wann||o.wann(S));
 if(!w.an5){if(da&&d<o.weit&&b.zu!=='los'&&(w.anT=(w.anT??zf(2,6))-dt)<0){w.an5=1;w.t5=0;if(b.zu==='da'){b.vh=2;b.v.set(0,1.6,0);b.auf=0}b.zu='flug';if(o.ruf)S.ton.spiel(o.ruf,1.1,b.p)}else{vogel(K,g,dt,o.normal);return}}
 w.t5+=dt;g.mitte.copy(b.p);const boden=Math.max(W.hoehe(J.p.x,J.p.z),W.pegelAn?.(J.p.x,J.p.z)??-99);let gl=0;
 if(w.an5===1){const a=w.a5??=Math.atan2(b.p.x-J.p.x,b.p.z-J.p.z);w.a5+=dt*.7;K.flieg(b,J.p.x+Math.sin(a)*o.hoch*1.1,boden+o.hoch,J.p.z+Math.cos(a)*o.hoch*1.1,dt,{v:o.v*.8,wen:2.6,steig:6});if(b.p.y>boden+o.hoch*.75&&w.t5>1.6||w.t5>7){w.an5=2;w.t5=0;w.hat5=0;S.ton.spiel(g.art+'_zorn',o.leise?.35:1,b.p)}}
 else if(w.an5===2){gl=1;const D=K.flieg(b,J.p.x,J.p.y+1.45,J.p.z,dt,{v:o.v,wen:4.8,steig:12});if(!w.hat5&&D<1.4&&Math.abs(b.p.y-J.p.y-1.4)<1.3){w.hat5=1;if(da&&!J.reitet)J.schaden(o.kraft,g.art);S.ton.spiel('fluegel_gross',1,b.p,1.1)}if(w.hat5||w.t5>4.5){w.an5=3;w.t5=0}}
 else{K.flieg(b,b.p.x+Math.sin(b.yaw)*26,boden+o.hoch*.8,b.p.z+Math.cos(b.yaw)*26,dt,{v:o.v*.85,wen:2,steig:6});if(w.t5>1.8){w.an5=0;w.a5=undefined;w.anT=zf(...o.pause);b.ft=0;g.schreck=null;g.t=0;g.ziel.set(...w.ort5||[w.ort[0],0,w.ort[1]])}}
 K.schlag(b,dt,o.hz,o.A,gl);K.zeig(g.art+'_f',b.p,b.s,b.yaw,b.pit,b.rol,b.ph,b.A,gl?.22:.04)}
// beim ersten Mal vom Ufer, an dem die Spur endet, aufs Wasser setzen: mindestens t, hoechstens t1 tief
function aufsWasser(w,K,g,b,t,t1=-99){if(w.ein5)return;w.ein5=1;const W=K.S.W;for(let r=2;r<46;r+=2)for(let i=0;i<12;i++){const x=w.ort[0]+Math.sin(i*.5236)*r,z=w.ort[1]+Math.cos(i*.5236)*r,h=W.hw(x,z);if(h<t&&h>t1){b.p.set(x,Math.max(W.hoehe(x,z),t1>-9?-1e3:W.pegelAn?.(x,z)??0),z);b.o.set(0,0,0);g.ziel.set(x,0,z);g.mitte.copy(b.p);w.ort5=[x,0,z];return}}}
const nachts=S=>S.nacht||S.Uhr.stunde>19.8||S.Uhr.stunde<5.4,V_=o=>({tu(w,K,g,b,dt){vogel(K,g,dt,o)},trifft:scheuche}),ST=o=>({tu(w,K,g,b,dt){stoesst(w,K,g,b,dt,o)},trifft(w,K,g,b){if(w.an5){w.an5=3;w.t5=0;K.S.ton.spiel(g.art+'_zorn',1,b.p)}else zorn(w,K,g,b)}});
const SCHWAN={hoch:6,v:14,kraft:13,pause:[4,8],weit:26,hz:3.4,A:.5,ruf:'schwan_ruf',normal:{scheu:0}};
export const TU5={
 mondhase:{tu(w,K,g,b,dt){const S=K.S;if(b.zu!=='tot')frueh(19)(K,g,b);K.nager(g,dt);/* laeuft schneller als jeder andere */if(b.zu==='flucht'){const x=b.p.x+Math.sin(b.yaw)*3.2*dt,z=b.p.z+Math.cos(b.yaw)*3.2*dt;if(S.W.hw(x,z)>.1){b.p.x=x;b.p.z=z}}},trifft:zorn},
 schneebraut:{tu(w,K,g,b,dt){if(b.zu==='da')frueh(17)(K,g,b);K.voegel(g,dt)},trifft:scheuche},
 smaragd:{tu(w,K,g,b,dt){aufsWasser(w,K,g,b,-.6);K.enten(g,dt)},trifft:scheuche},
 bergwaechter:{tu(w,K,g,b,dt){const S=K.S;murmel(K,g,dt,{scheu:27,pfeift(o){S.ton.spiel('leg_murmeltier_ruf',1,o.p);for(const t of S.tiere)if(!t.tot&&!t.pferd&&!t.w.raub&&hyp(t.p.x-o.p.x,t.p.z-o.p.z)<180)t.alarm=Math.max(t.alarm||0,1.25)}})},trifft:zorn},
 // nur nachts draussen (legenden3.js nurNachts)
 trommelfuss:{tu(w,K,g,b,dt){const S=K.S,W=S.W;if(b.zu!=='tot'&&!nachts(S)){w.drin=1;b.p.set(w.ort[0],W.hoehe(...w.ort)-3,w.ort[1]);return}if(w.drin){w.drin=0;b.p.y=W.hoehe(...w.ort);b.sp=0}if(b.zu==='da'&&(w.trT=(w.trT??3)-dt)<0){w.trT=zf(6,13);S.ton.spiel('leg_springmaus_ruf',.8,b.p)}springmaus(K,g,dt,{scheu:8,weit:1.7})},trifft:zorn},
 hundertjaehrige:{tu(w,K,g,b,dt){schildkroete(K,g,dt,{scheu:6,v:.12})},trifft:zorn},
 donnerbart:V_({scheu:30}),rotehenne:V_({scheu:15}),silberkranich:V_({scheu:32}),buntschnabel:V_({scheu:14}),rotekoenigin:{tu(w,K,g,b,dt){aufsWasser(w,K,g,b,-.08,-.38);vogel(K,g,dt,{scheu:34})},trifft:scheuche},leitgans:V_({scheu:28}),
 // verteidigt seinen Balzplatz und fliegt dir an den Kopf
 schwarzertaenzer:ST({hoch:5,v:13,kraft:9,pause:[3,7],weit:16,hz:6.4,A:.82,normal:{scheu:0}}),
 nachtschwan:{tu(w,K,g,b,dt){aufsWasser(w,K,g,b,-.7);stoesst(w,K,g,b,dt,SCHWAN)},trifft(w,K,g,b){if(w.an5){w.an5=3;w.t5=0}K.S.ton.spiel('schwan_zorn',1,b.p)}},
 // lautlos, nur bei Nacht
 nachtrufer:ST({hoch:9,v:14,kraft:15,pause:[7,15],weit:55,hz:2.3,A:.5,leise:1,wann:nachts,normal:{scheu:9}}),
 schneeauge:ST({hoch:10,v:15,kraft:12,pause:[5,11],weit:48,hz:2.5,A:.52,ruf:'schneeeule_ruf',normal:{scheu:7}}),
 klippenkoenig:{tu(w,K,g,b,dt){alk(K,g,dt,{scheu:20})},trifft:zorn},
 // laesst seine Knochen nicht auf irgendeinen Fels fallen
 knochenbrecher:{tu(w,K,g,b,dt){const S=K.S,J=S.J,da=J.an&&!S.friedlich&&J.leben>0&&!J.unter&&hyp(J.p.x-b.p.x,J.p.z-b.p.z)<70;if(da)g.ziel.set(J.p.x,0,J.p.z);bartgeier(K,g,dt,{hoch:26,takt:()=>zf(5,10),ziel:()=>da?[J.p.x+(J.v?.x||0)*1.6+zf(-.7,.7),J.p.z+(J.v?.z||0)*1.6+zf(-.7,.7)]:null,trifft(p){if(hyp(p.x-J.p.x,p.z-J.p.z)<1.3&&da&&!J.reitet)J.schaden(20,'bartgeier')}})},trifft(w,K,g,b){zorn(w,K,g,b);b.wund=1}}};
