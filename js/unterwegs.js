// Unterwegs: kleine Begebenheiten abseits der Lager. Alle paar Stunden wartet irgendwo voraus eine davon.
//
//  wunde    ein Verletzter an einem kleinen Feuer braucht Kraeuter oder Fleisch
//  woelfe   ein Rudel hat jemanden gestellt
//  gerippe  ein altes Mammutgerippe mit brauchbaren Knochen
//  lager    ein verlassener Lagerplatz; manchmal hat ein Baer den Rest gerochen
//  ahnen    ein Steinmal der Ahnen: Wer opfert, bekommt Gunst
//  bienen   im Sommer: ein Bienenvolk in einem hohlen Stamm. Honig gibt es nur mit der Fackel in der Hand, sonst stechen sie
//  pilze    im Herbst: ein Ring aus Pilzen fuer den Vorrat
// Dazu etwa alle sechs Tage die grosse Wanderung: ein langer Zug Rentiere quer durch das Land, am Spieler vorbei.
// Stand v5.unterwegs={wt:Tag der letzten Wanderung, ab:Stunde, j:null|{a,x,z,s:Saat,zu:0 offen|1 erledigt,da:1 entdeckt,st:Stamm}, n:{Art:Zahl}}. Zu sehen und zu hoeren erst aus der Naehe,
// nichts davon steht auf der Karte. Nur allein oder beim Gastgeber ohne Gaeste, nicht in Clan gegen Clan.
import {T,Q} from './kern.js';import {zug} from './menge.js';import {Wesen} from './ki.js';import {wandertag,jahreszeit} from './unwetterplan.js';import {lagen} from './welt.js';import {Form,C as F,v3,teil,zufall} from './form.js';import {Bau,stoff} from './fallenform.js';import {brocken} from './wallform.js';
import {kleinkram,RI} from './lager.js';import {gerippe} from './gerippe.js';import {Fremdleute,Heim} from './fremdleute.js';import {drinnen} from './modus.js';
import {V5} from './anschluss.js';import {ansehen} from './rang.js';import {STAEMME} from './staemme.js';import {namen} from './personen.js';import {gemeint} from './sippe.js';import {Z} from './zeichen.js';import * as G from './segen.js';import {stand as legenden,LEGENDEN,legenden as Lg} from './legenden.js';
const PI=Math.PI,hyp=Math.hypot,zf=(a,b)=>a+Math.random()*(b-a);
const tx=(k,...a)=>C.t('v12.unterwegs.'+k,...a);
export const ARTEN_=['wunde','gerippe','woelfe','lager','ahnen','bienen','pilze'];
const TAKT=[9,16],FERN=120,VOR=[105,150],SIEHT=92,WEG=330,OPFER=3;
const BILD={wunde:'herz',woelfe:'woelfe',gerippe:'knochen',lager:'zelt',ahnen:'ahnen12',bienen:'wabe12',pilze:'pilz12'};
const S_=d=>`<svg class="bild" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
Z.wabe12??=S_('<path d="M12 2.500l4 2.300v4.600l-4 2.300-4-2.300V4.800zM8 9.400v0l4 2.300v4.600l-4 2.300-4-2.300v-4.600zM16 9.400l4 2.300v4.600l-4 2.300-4-2.300v-4.600z"/><path d="M12 18.500v3"/>');
Z.pilz12??=S_('<path fill="currentColor" d="M3 11.500c.4-5 4.300-8 9-8s8.600 3 9 8c-2.700 1.500-15.300 1.500-18 0z"/><path d="M9.800 13c.3 3-.2 5.200-1 7.500h6.400c-.8-2.300-1.300-4.500-1-7.500"/>');
// Was es nur zu einer Jahreszeit gibt
const zeitig=a=>{if(a!=='bienen'&&a!=='pilze')return true;const q=jahreszeit(C.S.Uhr.zeit);return!C.S.winter&&(a==='bienen'?Math.abs(q)<.4&&C.S.Uhr.schnee<.1/* Schnee gibt es auch ohne Jahreswinter */:q>.35)};
// Aussehen der Leute unterwegs; Namen aus dem Stamm, zu dem sie gehoeren
const LEUTE=[{w:'m',alter:27,modell:'jaeger',tracht:{ton:1,leder:[.80,.62,.48],weste:[.30,.22,.15,1],schmuck:[],bart:true}},{w:'f',alter:31,modell:'jaegerin',tracht:{ton:0,leder:[1.05,.84,.60],weste:[.36,.27,.17,0],schmuck:['krallen']}},
 {w:'m',alter:52,modell:'alter',tracht:{ton:2,leder:[.74,.66,.60],weste:[.24,.23,.22,0],schmuck:[]}},{w:'f',alter:24,modell:'jaegerin',tracht:{ton:2,leder:[.92,.62,.42],weste:[.42,.24,.13,0],schmuck:['muscheln']}}];
let C=null,an=false,B=null,W_=null,leute=null,warT=0;
const v5=()=>C.v5(),jetzt=()=>G.stunde(v5());
export function stand(v){let u=v.unterwegs;if(!u||typeof u!=='object'||Array.isArray(u))u=v.unterwegs={ab:G.stunde(v)+4,j:null,n:{}};if(!u.n||typeof u.n!=='object')u.n={};if(!(u.ab>=0)||u.ab>G.stunde(v)+48)u.ab=G.stunde(v)+4;
 if(u.j&&!(ARTEN_.includes(u.j.a)&&isFinite(u.j.x)&&isFinite(u.j.z)&&u.j.s>0))u.j=null;u.j??=null;return u}
const geht=()=>an&&!C.S.gast&&!C.S.mitglied&&!v5().runde&&!(C.S.gaeste||[]).length;
const frei=(x,z,r=95)=>!C.Tr?.belegt(x,z,r)&&(C.W.plaetze||[]).every(p=>hyp(p.x-x,p.z-z)>r)&&hyp(C.W.lager[0]-x,C.W.lager[1]-z)>r;

// ---------- Aufbau ----------
function feuerring(s,f,x,z,R,glut){const y=(a,b)=>C.W.hoehe(x+a,z+b);for(let i=0;i<9;i++){const a=i/9*2*PI;brocken(s,v3(Math.cos(a)*.46,y(Math.cos(a)*.46,Math.sin(a)*.46)+.05,Math.sin(a)*.46),.10+.04*R(),.075,.09+.03*R(),R()*6,40+i)}
 for(let i=0;i<5;i++){const a=i/5*2*PI+R()*.5,d=glut?.10:.22,h=glut?.22:.03;f.rohr([v3(Math.cos(a)*.38,y(0,0)+.04,Math.sin(a)*.38),v3(Math.cos(a+.1)*d,y(0,0)+h,Math.sin(a+.1)*d)],[.036,.026],[.17,.14,.12],RI,{seg:8,sub:7,uv:.3,rau:.06})}
 f.platte((u,v)=>{const a=u*2*PI,r=v*.40;return v3(Math.cos(a)*r,y(0,0)+.035*(1-v*v)+.015,Math.sin(a)*r)},18,4,(u,v)=>glut?[1.1*(1-v*v),.8,.8]:[.20-.08*v,.19-.08*v,.18-.08*v],glut?6:1)}
function baue(j){
 const{S,W}=C,R=zufall(j.s),f=new Form,s=new Bau,y=(a,b)=>W.hoehe(j.x+a,j.z+b),b=B={j,D:[],w:[],P:null,f:null,h:null},{matte,korb}=kleinkram({R,y});
 if(j.a==='gerippe'){b.w.push(gerippe(S,{art:'mammut',x:j.x,z:j.z,yaw:R()*6.28,gr:1.05,saat:j.s%97+1}));for(let i=0;i<5;i++){const a=R()*6.28,r=2.4+R()*1.8;f.rohr([v3(Math.cos(a)*r,y(Math.cos(a)*r,Math.sin(a)*r)+.03,Math.sin(a)*r),v3(Math.cos(a)*r+R()*.5-.2,y(Math.cos(a)*r,Math.sin(a)*r)+.06,Math.sin(a)*r+R()*.5)],[.035,.028],F.knochen,2,{seg:7,sub:7})}}
 if(j.a==='wunde'){feuerring(s,f,j.x,j.z,R,true);matte(f,1.15,.2,.62,.48,1.3,[.85,.70,.55]);if(!j.zu||jetzt()-(j.t||0)<6)b.f=S.P.feuer(j.x,y(0,0)+.10,j.z,.42)}
 if(j.a==='lager'){feuerring(s,f,j.x,j.z,R,false);matte(f,1.5,-.4,.75,.55,.7,[.80,.66,.52]);matte(f,-1.2,1.1,.70,.55,2.2,[.70,.60,.50]);if(!j.zu)korb(f,-1.5,-.6,.24,.34);
  // ein umgefallenes Gestell mit einem Rest Zelthaut
  for(const[a,c,d,e]of[[-2.6,-1.8,.4,-2.9],[-2.2,-3.2,.2,-1.7],[-.9,-3.5,-2.4,-1.3]])f.rohr([v3(a,y(a,c)+.05,c),v3((a+d)/2,y((a+d)/2,(c+e)/2)+.24,(c+e)/2),v3(d,y(d,e)+.08,e)],[.045,.040,.030],[.80,.66,.52],RI,{seg:8,sub:5,uv:.3,rau:.05});
  f.platte((u,v)=>{const a=-2.3+u*2.1,c=-3.1+v*1.7;return v3(a,y(a,c)+.10+.20*Math.sin(u*3.1)*Math.sin(v*3.1)+.03*Math.sin(u*11+v*7),c)},14,12,[.46,.34,.22],1)}
 if(j.a==='ahnen'){let h=0;for(let i=0;i<8;i++){const a=.52-.045*i,d=.20-.012*i;h+=d*.5;brocken(s,v3((R()-.5)*.07,y(0,0)+h,(R()-.5)*.07),a,d,a*.86,R()*6,140+i,.25);h+=d*.98}
  for(let i=0;i<9;i++){const w=i/9*2*PI;brocken(s,v3(Math.cos(w)*1.7,y(Math.cos(w)*1.7,Math.sin(w)*1.7)+.07,Math.sin(w)*1.7),.16+.05*R(),.12,.14,R()*6,160+i)}
  for(const e of[-1,1]){const P=[[e*.03,h+.02],[e*.24,h+.28],[e*.42,h+.62],[e*.40,h+.92]].map(([a,q])=>v3(a,y(0,0)+q,-.02));f.rohr(P,[.026,.022,.016,.006],F.knochen,0,{seg:8,sub:5});for(const i of[1,2])f.rohr([P[i],P[i].clone().add(v3(e*-.10,.20,.10))],[.013,.004],F.knochen,0,{seg:6,sub:3})}
  f.wickel(v3(0,y(0,0)+h*.55,0),v3(0,y(0,0)+h*.55+.05,0),.46,3,.012,F.ocker)}
 if(j.a==='bienen'){// ein abgestorbener, hohler Stamm, oben gebrochen; das Flugloch zeigt zum Spieler
  const h=2.5+R()*.5,k=(R()-.5)*.24,ra=t=>{const q=Math.max(0,Math.min(.999,t))*3,i=q|0;return[.56,.40,.35,.30][i]*(1-q+i)+[.40,.35,.30,.30][i]*(q-i)},y0=y(0,0),um=Math.atan2(C.J.p.x-j.x,C.J.p.z-j.z),an_=(w,q,d=0)=>{const t=q/h,r=ra(t)+d;return v3(k*t*t+Math.sin(w)*r,y0+q,Math.cos(w)*r)};
  f.rohr([v3(0,y0-.25,0),v3(k*.1,y0+h*.33,0),v3(k*.45,y0+h*.67,0),v3(k,y0+h,0)],[.56,.40,.35,.30],[.62,.56,.50],RI,{seg:22,sub:8,uv:.5,rau:.05});
  for(let i=0;i<9;i++){const w=i/9*2*PI+R()*.3,l=.12+R()*.34;f.rohr([an_(w,h-.12,-.06),an_(w+.05,h+l,-.10-.05*R())],[.075,.012],[.42,.33,.24],RI,{seg:5,sub:2,uv:.3})}
  for(const[w,q,l]of[[um+1.9,1.3,.55],[um-2.2,1.95,.40]])f.rohr([an_(w,q,-.05),an_(w+.1,q+.16,l*.6),an_(w+.16,q+.36,l)],[.07,.05,.022],[.60,.54,.48],RI,{seg:8,sub:4,uv:.3});
  const q0=1.52;b.loch=an_(um,q0,.12);b.loch.x+=j.x;b.loch.z+=j.z;
  f.platte((u,v)=>{const w=u*2*PI,r=.03+v*.97;return an_(um+Math.cos(w)*r*.50,q0+Math.sin(w)*r*(.36+.03*Math.sin(w*5+1)),.034-.012*r)},26,4,(u,v)=>v>.8?[.24,.16,.09]:[.014,.010,.006],0);
  // Waben: flache Zungen, die vom oberen Rand haengen, mit angedeuteten Zellen
  for(const[w,br,l,d]of[[-.23,.082,.34,.046],[.24,.080,.27,.046],[-.07,.076,.50,.052],[.09,.078,.41,.049]])f.platte((u,v)=>{const q=(u-.5)*2,b=br*Math.sqrt(Math.max(.02,1-Math.pow(Math.abs(v*1.02-.18)/.86,2.6)));return an_(um+w+q*b,q0+.27-v*l,d+.022*(1-q*q)*(1-v*.4))},26,30,(u,v)=>{const y=v*l*62,z=(u-.5)*br*46+(Math.floor(y)%2)*.5,m=Math.hypot(z-Math.round(z),y-Math.floor(y)-.5)<.34?.42:1,g=(.62+.28*Math.sin(v*9+w*20))*Math.min(1,.02+v*3.2);return[.66*m*g,.36*m*m*g,.065*m*m]},0)}
 if(j.a==='pilze'){// ein Hexenring, dazu ein paar Nachzuegler
  for(let i=0;i<17;i++){const w=i/13*2*PI+R()*.25,r=i<13?1.05+R()*.22:R()*.8,a=Math.cos(w)*r,c=Math.sin(w)*r,g=.7+R()*.9,h=.10*g,q=.062*g,y0=y(a,c),n=(R()-.5)*.03,k=R();if(j.zu&&i%5)continue;
   f.rohr([v3(a,y0-.02,c),v3(a+n*.5,y0+h*.5,c),v3(a+n,y0+h,c+n)],[.020*g,.015*g,.013*g],[.62,.55,.42],0,{seg:8,sub:3});
   const F_=k<.5?[.30,.14,.055]:k<.8?[.40,.22,.09]:[.22,.10,.045];f.platte((u,v)=>{const e=-u*2*PI,s=.04+v*1.91,z=Math.sin(s)*q*(1+.05*Math.sin(e*3+i));return v3(a+n+Math.cos(e)*z,y0+h+(Math.cos(s)*.62+.12)*q,c+n+Math.sin(e)*z)},16,7,(u,v)=>v>.86?[.58,.50,.36]:F_.map(x=>x*(1.15-.35*v)),0)}}
 const setz=M=>{M.position.set(j.x,0,j.z);S.K.S.add(M);b.D.push(M)};if(f.z)setz(teil(f,S.mat,0,1,3));
 if(s.z){const g=s.geo();g.computeVertexNormals();g.computeBoundingSphere();const M=lagen(new T.Mesh(g,stoff(W)),0,1,3);M.renderOrder=6;setz(M);b.stoff=M.material}
 W.kahl('unterwegs',j.a==='pilze'&&W.maske(j.x,j.z,0)>.45?[]:[[j.x,j.z,j.a==='lager'?1.9:j.a==='bienen'?.7:1.2]]);W.rode('unterwegs',[[j.x,j.z,j.a==='gerippe'?5:j.a==='pilze'?1.75:j.a==='bienen'?2.2:4]]);S.K.fernNeu=true;
 if(j.a==='ahnen'||j.a==='bienen'){const q=[j.x,j.z,.6];q.unterwegs=1;(W.sperren??=[]).push(q)}
 if(j.a==='woelfe'&&!j.zu){b.h=S.herde('wolf',3,j.x,j.z,{weit:.9});for(const w of b.h.L){const d=hyp(w.p.x-j.x,w.p.z-j.z);if(d<4){const a=Math.random()*6.28;w.p.x=j.x+Math.sin(a)*6.5;w.p.z=j.z+Math.cos(a)*6.5}}}}
function raeume(){const b=B;if(!b)return;B=null;C.S.ton.dauer?.('summen',0,b.loch,.4);const{S,W}=C;for(const m of b.D){S.K.S.remove(m);m.geometry.dispose()}b.stoff?.dispose();for(const w of b.w)w.weg?.();if(b.f)S.P.sys=S.P.sys.filter(s=>s.st!==b.f);
 if(b.h){for(const w of[...b.h.L])if(!w.tot&&!w.weg)C.Lb.raus(w);C.Lb.ohne(b.h)}for(const P of[...leute.M.values()])leute.weg(P);W.sperren=(W.sperren||[]).filter(q=>!q.unterwegs);W.kahl('unterwegs',[]);W.rode('unterwegs',[])}

// ---------- Bienen ----------
// Das Summen hat keine eigene Datei: viele leicht verstimmte Saegezaehne, die an- und abschwellen
let summT=0;// in Stuecken gerechnet, damit kein Bild haengt
async function summen(ac){const r=22050,n=r*3,b=ac.createBuffer(1,n,r),d=b.getChannelData(0);for(let k=0;k<11;k++){await new Promise(f=>setTimeout(f,30));const f=Math.round((178+k*9.3+Math.random()*7)*3)/3,m=(1+k%4)/3,p=Math.random()*6.28,q=Math.random();for(let i=0;i<n;i++){const t=i/r,x=(f*t+.16*Math.sin(6.2832*m*t+p)+q)%1;d[i]+=(2*x-1)*.045*(.55+.45*Math.sin(6.2832*m*t+p*2))}}
 let y=0;for(let i=0;i<n*2;i++){const k=i%n;y+=(d[k]-y)*.22;if(i>=n)d[k]=y}return b}
const fliegt=()=>{const u=C.S.Uhr;return!C.S.nacht&&!C.S.winter&&u.w[1]<.3&&u.w[3]<.1&&u.schnee<.1&&u.stunde>7&&u.stunde<20};
function schwarm(dt){const b=B,j=b.j,{S,J}=C,o=b.loch,d=hyp(J.p.x-j.x,J.p.z-j.z),t=S.ton;if(!o)return;const wild=b.wild>0,da=(wild||fliegt())&&!j.zu;
 if(d<60&&t.ac&&t.b&&!t.b.summen&&!summT){summT=1;summen(t.ac).then(b=>{t.b.summen=b},()=>{})}t.dauer('summen',da?wild?1.1:.5:0,o,.5);
 if(da&&d<34){b.bT=(b.bT||0)+dt*(wild?60:30);while(b.bT>1){b.bT--;const w=Math.random()*6.28,r=Math.random()*.5,um=wild&&Math.random()<.6?{x:J.p.x,y:J.p.y+1.35,z:J.p.z}:o,s=um===o?1:1.7;S.P.neu({art:8,x:um.x+Math.cos(w)*r*s,y:um.y+(Math.random()-.5)*.5,z:um.z+Math.sin(w)*r*s,vx:(Math.random()-.5)*1.6,vy:(Math.random()-.5)*.9,vz:(Math.random()-.5)*1.6,irr:1.1,br:1.4,s0:.011+Math.random()*.004,l:1.2+Math.random()*1.8,c:[.16,.085,.018],ein:.1})}}
 // gereizt: Stiche, bis man weg ist. Toeten koennen sie nicht
 if(wild){b.wild-=dt;if((b.sT=(b.sT||0)-dt)<0){b.sT=1;if(d<7&&J.leben>14)J.schaden(4,'bienen')}if(d>9)b.wild=0}}
function honig(){const b=B,{S,J,D}=C;if(J.waffe!=='fackel'){if(!(b.wild>0)){b.wild=4;b.sT=.2}C.meldung(tx('bienen.stich'),'boese');return false}
 for(let i=0;i<16;i++)S.P.neu({x:b.loch.x+(Math.random()-.5)*.4,y:b.loch.y-.2,z:b.loch.z+(Math.random()-.5)*.4,vx:(Math.random()-.5)*.3,vy:.35+Math.random()*.5,vz:(Math.random()-.5)*.3,w:.2,br:.5,s0:.12,s1:.75,a:.26,l:2+Math.random()*2,c:[.55,.55,.56]});b.wild=0;D.gib('salbe',2);C.meldung(tx('bienen.honig',`2 ${Z.salbe}`),'gut');return true}

// ---------- Leute ----------
const stammVon=j=>STAEMME.includes(j.st)?j.st:null;
function mensch(){const b=B,j=b.j;if(b.P||j.tot||!/wunde|woelfe/.test(j.a))return;const x=j.a==='wunde'?1.05:0,z=j.a==='wunde'?.25:0,q=LEUTE[j.s%LEUTE.length],d=b.d??={id:'u_'+j.s,stamm:'fahrende',gr:1,leben:100,mut:.6,kraft:.6,neigung:['rede'],amt:null,seit:0,...q,name:namen(stammVon(j)||'clan',q.w)[j.s%7]};
 if(!b.o){const o=b.o=new Heim(C.S,'unterwegs',{x:j.x,z:j.z,wege:null,ort:n=>n,zelt:()=>'zelt1'});o.gruss=()=>tx(j.a+(j.zu?'.danach':j.a==='woelfe'&&!sicher()?'.not':'.gruss'),stammVon(j)?C.t('v5.staemme.name.'+j.st):'');o.wahl=(P,L)=>wahl(P,L)}
 const yaw=j.a==='wunde'?-PI/2-.2:Math.atan2(C.J.p.x-j.x,C.J.p.z-j.z),P=leute.hole(d,b.o,j.x+x,j.z+z,yaw);if(!P)return;b.P=P;P.gast='unterwegs';if(P.huelle)P.huelle.sicher=1;P.stelle({ort:{x,z,yaw},tat:j.a==='wunde'?'boden':sicher()?'steh':'droh'});P.befehl=P.ziel}
// Von einem Pfeil oder Speer getoetet: kein Gespraech, kein Dank, und wer es war, dem traegt es der Stamm nach
const hin=P=>!!P.huelle?.tot;
function stirbt(P,von){P.stumm=1;const j=B?.j,v=v5();if(!j||B.P!==P)return;j.tot=1;if(!j.zu){j.zu=1;j.t=jetzt();stand(v).ab=jetzt()+zf(...TAKT)}if(von===C.J&&stammVon(j))C.St.aendere('clan',j.st,-12);C.sichern()}
// Zwischen den Woelfen: den Speer dem naechsten Wolf entgegen. Sind sie fort, sinkt er
function wehrt(dt){const b=B,P=b.P;if(b.j.a!=='woelfe'||hin(P)||C.Lb.rede?.P===P)return;const s=sicher();let n=null,nd=1e9;if(!s)for(const w of b.h.L)if(!w.tot&&!w.weg){const d=hyp(w.p.x-P.p.x,w.p.z-P.p.z);if(d<nd){nd=d;n=w}}
 const q=n?n.p:C.J.p,y=Math.atan2(q.x-P.p.x,q.z-P.p.z),e=Math.atan2(Math.sin(y-P.yaw),Math.cos(y-P.yaw));if(s&&P.tat==='droh')P.stelle({ort:{x:P.p.x-P.heim.x,z:P.p.z-P.heim.z,yaw:P.yaw},tat:'steh'});P.yaw+=e*Math.min(1,dt*(n?5:2));P.t.g.rotation.y=P.yaw}
const sicher=()=>!B?.h||B.h.L.every(w=>w.tot||w.weg||hyp(w.p.x-B.j.x,w.p.z-B.j.z)>70);
function wahl(P,L){const j=B?.j,Lb=C.Lb,D=C.D;if(!j)return;const gut=(k,o)=>{if(o)D.gib(o[0],-o[1]);erledigt();const g=geruecht();Lb.seite(tx(j.a+'.dank'),[...(g?[g]:[]),{t:tx('leb'),f:()=>Lb.schluss()}])};
 if(!j.zu&&j.a==='wunde')for(const[k,n]of[['kraut',2],['fleisch',2]])if(D.hab(k)>=n)L.push({t:tx('wunde.'+k,n),f:()=>gut(k,[k,n])});
 if(!j.zu&&j.a==='woelfe'&&sicher())L.push({t:tx('woelfe.ja'),f:()=>gut()});
 L.push({t:tx('leb'),f:()=>Lb.schluss()})}
// Wer Hilfe bekam, erzaehlt vielleicht von einem legendaeren Tier
function geruecht(){const v=v5(),L=legenden(v);if(v.stand<2||L.jetzt)return null;const k=Object.keys(LEGENDEN).find(k=>!L.tot[k]);if(!k)return null;return{t:tx('mehr'),f:()=>C.Lb.seite(C.t('v12.legenden.sage.'+k),[{t:C.t('v12.legenden.ja'),f:()=>{const ok=Lg.test.beginne(k);C.Lb.schluss();C.meldung(C.t('v12.legenden.'+(ok?'los':'kalt')),ok?'gut':'')}},{t:C.t('v12.legenden.nein'),f:()=>C.Lb.schluss()}])}}

// ---------- Ablauf ----------
function erledigt(){const v=v5(),u=stand(v),j=u.j;if(!j||j.zu)return;j.zu=1;j.t=jetzt();u.n[j.a]=(u.n[j.a]||0)+1;u.ab=jetzt()+zf(...TAKT);
 if(/wunde|woelfe/.test(j.a)){const g=ansehen(v,'unterwegs',j.a==='woelfe'?1.5:1);if(g)V5.ruf('ansehen',g,'unterwegs');if(stammVon(j))C.St.aendere('clan',j.st,j.a==='woelfe'?9:7);if(j.a==='woelfe')C.D.gib('fell',2)}C.sichern()}
function nimm(){const j=B?.j;if(!j||j.zu)return;const{S,D}=C;if(j.a==='bienen'&&!honig())return;S.ton.spiel('fund',.6);
 if(j.a==='gerippe'){const n=4+j.s%3;D.gib('knochen',n);C.meldung(tx('gerippe.fund',n),'gut')}
 else if(j.a==='lager'){const[k,n]=[['fell',2],['harz',3],['stein',4],['schmuck',1]][j.s%4];D.gib(k,n);D.gib('knochen',1);C.meldung(tx('lager.fund',`${n} ${Z[k]||''}`),'gut');for(const m of B.D.splice(0)){S.K.S.remove(m);m.geometry.dispose()}
  if(j.s%3===0){const a=Math.random()*6.28,[x,z]=S.platz(j.x+Math.sin(a)*42,j.z+Math.cos(a)*42,12)||[j.x+40,j.z];B.h=S.herde('baer',1,x,z);for(const w of B.h.L)w.alarm=.9;S.ton.tier('baer','droh',{x,y:C.W.hoehe(x,z)+1,z});C.meldung(tx('lager.baer'),'boese')}}
 else if(j.a==='ahnen'){if(D.hab('fleisch')<OPFER){C.meldung(tx('ahnen.fehlt',OPFER));return}D.gib('fleisch',-OPFER);const n=G.anlass(v5(),'ahnen');S.ton.spiel('horn_alarm',.22);C.meldung(tx('ahnen.dank',Math.round(n)),'gut')}
 else if(j.a==='pilze'){const n=3+j.s%3;D.bringe(n);S.ton.spiel('pfluecken0',.7);C.meldung(tx('pilze.fund',n),'gut')}
 erledigt();if(j.a==='pilze'){raeume();baue(j)}if(j.a==='lager'){const h=B.h;B.h=null;raeume();baue(j);B.h=h}C.Lb.G?.ziel?.()}
function neu(){const{J,S,W}=C,u=stand(v5());for(let i=0;i<14;i++){const a=Math.atan2(-Math.sin(J.yaw),-Math.cos(J.yaw))+zf(-1.1,1.1),d=zf(...VOR),o=S.platz(J.p.x+Math.sin(a)*d,J.p.z+Math.cos(a)*d,22,{wald:.5});if(!o)continue;let[x,z]=o;
  if(!frei(x,z)||W.hw(x,z)<.5||W.normale(x,z).y<.93||hyp(x-J.p.x,z-J.p.z)<95||!W.weit&&Math.max(Math.abs(x),Math.abs(z))>650)continue;
  // reihum, was am seltensten war; Woelfe erst ab dem zweiten Tag
  const s=1+Math.floor(Math.random()*9999),L=ARTEN_.filter(a=>zeitig(a)&&(a!=='woelfe'||G.tag(v5())>=2)).sort((a,b)=>(u.n[a]||0)-(u.n[b]||0)||((s*7+a.length*31)%5)-((s*7+b.length*31)%5)),T_=STAEMME.filter(k=>C.St.anfuehrer?.(k)&&!/krieg/.test(C.St.lage('clan',k)));
  // Pilze stehen im Wald, falls es in der Naehe einen gibt
  if(L[0]==='pilze')for(let k=0;k<160;k++){const w=Math.random()*6.28,e=k<40?8+Math.random()*50:zf(75,175),X=(k<40?x:J.p.x)+Math.sin(w)*e,Z_=(k<40?z:J.p.z)+Math.cos(w)*e;let holz=0;if(!(W.maske(X,Z_,0)>.45)||W.hw(X,Z_)<.5||W.normale(X,Z_).y<.93||!frei(X,Z_)||hyp(X-J.p.x,Z_-J.p.z)<70||!W.weit&&Math.max(Math.abs(X),Math.abs(Z_))>650)continue;W.stamm(X,Z_,2,()=>holz++);if(!holz){x=X;z=Z_;break}}
  u.j={a:L[0],x:+x.toFixed(1),z:+z.toFixed(1),s,zu:0,st:T_.length?T_[s%T_.length]:null};baue(u.j);return true}
 return false}
// ---------- Die grosse Wanderung ----------
const KOPF={niedrig:12,mittel:20,hoch:30,ultra:40},TEMPO=1.9,SCHRITT=14,LANG=70,OFFEN=5;
// Weg von a nach b in Schritten: trocken, nicht steil, fern von Lagern, um Hindernisse herum
function strecke(a,b){const{W}=C,P=[a];let x=a.x,z=a.z,vor=null;for(let i=0;i<64;i++){if(hyp(b.x-x,b.z-z)<SCHRITT*1.3)return P;const w=Math.atan2(b.x-x,b.z-z);let gut=null;
  for(const e of[0,.35,-.35,.7,-.7,1.05,-1.05,1.4,-1.4]){const q=w+e,px=x+Math.sin(q)*SCHRITT,pz=z+Math.cos(q)*SCHRITT;if(vor!==null&&Math.abs(Math.atan2(Math.sin(q-vor),Math.cos(q-vor)))>1.1)continue;
   if(W.hw(px,pz)<.4||W.hw(px-Math.cos(q)*8,pz+Math.sin(q)*8)<.15||W.hw(px+Math.cos(q)*8,pz-Math.sin(q)*8)<.15||W.normale(px,pz).y<.88||!frei(px,pz,62)||!W.weit&&Math.max(Math.abs(px),Math.abs(pz))>760)continue;gut=[px,pz,q];break}
  if(!gut)return null;[x,z,vor]=gut;P.push({x,z})}return null}
// Wie viele Punkte des Wegs sieht man von p aus? Baeume und Huegel verdecken; dichter Wald auf dem Weg zieht ab
function schau(P,p){const{W}=C,y0=W.hoehe(p.x,p.z)+1.6;let n=0;for(const o of P){const d=hyp(o.x-p.x,o.z-p.z);if(d>115)continue;let frei=true,wald=0;const y1=W.hoehe(o.x,o.z)+1.1,ux=(o.x-p.x)/d,uz=(o.z-p.z)/d;
  for(let s=3;s<d&&frei;s+=5){const x=p.x+ux*s,z=p.z+uz*s;if(W.hoehe(x,z)>y0+(y1-y0)*s/d-.15)frei=false;else W.stamm(x,z,2.9,(tx_,tz,r)=>{if(Math.abs((tx_-p.x)*uz-(tz-p.z)*ux)<r+.5)frei=false})}
  W.stamm(o.x,o.z,9,()=>wald++);if(frei)n+=1-Math.min(.7,wald*.12)}return n}
function wegSuche(mind=0){const{J}=C,p=J.p,L=[],bl=Math.atan2(-Math.sin(J.yaw),-Math.cos(J.yaw)),s=Math.random()<.5?-1:1;
 // er kommt von der Seite oder von hinten und zieht vor dem Spieler vorbei
 for(const nah of[34,48,75,105])for(const e of[1.6,-1.6,1.2,-1.2,2.1,-2.1,2.6,-2.6,.8,-.8]){const r=bl+e*s,q={x:p.x+Math.sin(bl)*nah,z:p.z+Math.cos(bl)*nah},a={x:q.x+Math.sin(r)*225,z:q.z+Math.cos(r)*225},b={x:q.x-Math.sin(r)*235,z:q.z-Math.cos(r)*235};
  if(C.W.hw(a.x,a.z)<.4||C.W.hw(b.x,b.z)<.4||!frei(a.x,a.z,62)||!frei(b.x,b.z,62))continue;const P=strecke(a,b);if(P&&hyp(a.x-p.x,a.z-p.z)>130&&P.some(o=>hyp(o.x-p.x,o.z-p.z)<125)&&P.every(o=>hyp(o.x-p.x,o.z-p.z)>22))L.push([schau(P,p)-nah/60,P])}
 L.sort((a,b)=>b[0]-a[0]);return L.length&&L[0][0]>=mind?L[0][1]:null}
class Zug{
 constructor(P){this.P=P;this.L=(P.length-1)*SCHRITT;this.s=LANG+2;this.n=zug(KOPF[Q.name]||40);this.da=0;this.t=0;this.hufT=0;this.h=C.S.herde('rentier',0,P[0].x,P[0].z,{weit:1.5});this.h.zug=this;this.e=0}
 // Punkt des Wegs bei s Metern, dazu seine Richtung
 bei(s){const k=Math.max(0,Math.min(this.P.length-1.001,s/SCHRITT)),i=Math.floor(k),a=this.P[i],b=this.P[i+1],f=k-i;return{x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,dx:(b.x-a.x)/SCHRITT,dz:(b.z-a.z)/SCHRITT}}
 kommt(){const i=this.da++,l=-(i+Math.random()*.8)/this.n*LANG,q=(Math.random()+Math.random()-1)*11,o=this.bei(this.s+l),w=new Wesen(C.S,'rentier',o.x-o.dz*q,o.z+o.dx*q,undefined,this.h);w.zl=l;w.zq=q;w.yaw=w.zy=Math.atan2(o.dx,o.dz);C.S.tiere.push(w)}
 // Ein Tier an seinem Platz im Strom; wer zurueckliegt, trabt nach
 folge(w,dt){const o=w.o,b=this.bei(this.s+(w.zl??0)),e=(b.x-w.p.x)*b.dx+(b.z-w.p.z)*b.dz,q=w.zq??0,weit=hyp(b.x-b.dz*q-w.p.x,b.z+b.dx*q-w.p.z);w.ze=e;o.fressen=0;o.blick=null;if(w.zu!=='wandern')w.setz('wandern');
  w.ziel=(w.zZ??=new T.Vector3).set(b.x+b.dx*7-b.dz*q,0,b.z+b.dz*7+b.dx*q);w.vz=weit>30?w.w.v[1]*1.5:Math.max(.5,Math.min(w.w.v[1],TEMPO+e*.22))}
 schritt(dt){const{S,J}=C,A=this.h.L.filter(w=>!w.tot&&!w.weg);this.t+=dt;if(this.da<this.n){this.kommt();return}
  // der Zug wartet, wenn viele zurueckhaengen
  const e=A.length?A.reduce((a,w)=>a+Math.min(40,w.ze||0),0)/A.length:0;if(this.h.panik<0&&e<16)this.s+=TEMPO*dt;const m=this.bei(this.s-LANG*.5);this.h.m.set(m.x,0,m.z);
  // Hufe: viele leise Tritte, je naeher, desto dichter
  if(A.length&&(this.hufT-=dt)<0){const w=A[Math.floor(Math.random()*A.length)],d=hyp(w.p.x-J.p.x,w.p.z-J.p.z);this.hufT=.05+Math.min(.5,d/260)*Math.random();if(d<130&&w.v>.6)S.ton.spiel('huf',.16+.16*Math.random(),w.p,.8+Math.random()*.4)}
  if(this.s-LANG*.4>this.L||!A.length){this.h.zug=null;const o=this.bei(this.L);this.h.ort.set(o.x,0,o.z);this.h.m.set(o.x,0,o.z);for(const w of A){w.zu='grasen';w.zt=0;w.kt=2+Math.random()*8}}}
 // am Ende verstreuen sie sich; wer weit weg ist, wird aufgeraeumt
 raeume(alle){const p=C.J.p;for(const w of[...this.h.L])if(!w.weg&&(alle||!w.tot&&hyp(w.p.x-p.x,w.p.z-p.z)>175||w.tot&&hyp(w.p.x-p.x,w.p.z-p.z)>260))C.Lb.raus(w);if(!this.h.L.some(w=>!w.weg)){C.Lb.ohne(this.h);return true}return false}}
function wandere(mind=0){const P=wegSuche(mind);if(!P)return false;W_=new Zug(P);stand(v5()).wt=G.tag(v5());C.karte(tx('zug.titel'),tx('zug.text'),8500);return true}
const zugDa=()=>!!W_?.h.zug;
let zugT=0;
function pruefeZug(){
 if(W_){if(!W_.h.zug&&W_.raeume())W_=null;return}
 const v=v5(),h=C.S.Uhr.stunde,p=C.J.p,t=G.tag(v);if(!wandertag(t)||stand(v).wt===t||h<7||h>16.5||(zugT-=.5)>0)return;zugT=5;
 if(drinnen(p)||C.J.schw||C.J.reitet?.boot||C.J.geist||v.alarm||!(C.J.leben>0)||C.S.tiere.length>95||C.S.Uhr.sturm>.2||C.Lb.rede||C.S.kaempfer.length||(C.W?.wuestig||C.S.W?.wuestig||0)>0||(C.W?.tropisch||0)>0)return;/* nicht in der Wueste und nicht im Regenwald, dort zieht kein Rentier; erst wo man weit sieht, gegen Abend auch sonst */wandere(h<14?OFFEN:0)}

export const unterwegs={name:'unterwegs',
 test:{wandere,zug:()=>W_,wegSuche,neu:()=>{raeume();stand(v5()).j=null;return neu()},setze(a,x,z,s=12){raeume();const u=stand(v5());u.j={a,x,z,s,zu:0,st:STAEMME[0]};baue(u.j);return B},da:()=>B,nimm,raeume,erledigt},
 gruss(P){if(zugDa()&&!P.fremd&&P.d?.stamm==='clan')return[tx('zug.gruss')]},
 bereit(ctx){C=ctx;leute=new Fremdleute(ctx.S);leute.beiTreffer=()=>{};leute.beiTod=stirbt},
 auf(){an=true;warT=3;W_=null;zugT=8},
 ab(){raeume();W_?.raeume(true);W_=null;an=false},
 leere(){raeume();W_=null},
 schritt(dt){if(W_?.h.zug)W_.schritt(dt);if(!B)return;leute.schritt(dt);const j=B.j,d=hyp(C.J.p.x-j.x,C.J.p.z-j.z);if(d<120)mensch();if(B?.P)wehrt(dt);if(B?.loch)schwarm(dt)},
 selten(){
  if(!geht()){if(B)raeume();return}pruefeZug();const u=stand(v5()),p=C.J.p;
  if(!u.j){if((warT-=.5)>0)return;if(jetzt()<u.ab||!frei(p.x,p.z,FERN)||drinnen(p)||C.J.schw||C.J.reitet&&C.J.reitet.boot||v5().alarm||!(C.J.leben>0)||C.J.geist)return;warT=4;neu();return}
  const j=u.j,d=hyp(p.x-j.x,p.z-j.z);if(d>WEG||j.zu&&d>150){raeume();u.j=null;if(!j.zu)u.ab=jetzt()+3;return}if(!B&&d<WEG-30)baue(j);
  if(!j.da&&d<SIEHT&&!drinnen(p)){j.da=1;C.meldung(tx(j.a+'.da'));if(j.a==='woelfe'&&B?.h)C.S.ton.tier('wolf','heul',{x:j.x,y:C.W.hoehe(j.x,j.z)+1,z:j.z})}},
 suche(p){const j=B?.j;if(!j||!geht())return null;{const P=B.P&&leute.naechste?.(C.J);if(P)return{art:'reden',rang:20,wer:P,wert:gemeint(C.J,P,2.6),text:C.t('tun.reden',C.name(P.d)),tu:()=>C.Lb.sprich(P)}}if(j.zu||!/gerippe|lager|ahnen|bienen|pilze/.test(j.a))return null;const d=hyp(j.x-p.x,j.z-p.z);return d>(j.a==='gerippe'?3.4:2.3)?null:{art:'unterwegs',rang:j.a==='ahnen'?59:9,text:tx(j.a+'.tun',OPFER),tu:nimm,halten:1.2}},
 suchRang:59,
 marken(){if(!geht())return[];const j=stand(v5()).j,L=j?.da&&!j.zu?[{x:j.x,z:j.z,zeichen:BILD[j.a],text:'',farbe:'#d8c7a0'}]:[],m=W_?.h.mitte;if(zugDa()&&W_.da>=W_.n&&hyp(m.x-C.J.p.x,m.z-C.J.p.z)>45)L.push({x:m.x,z:m.z,zeichen:'hirsch12',text:'',farbe:'#e9d3a0'});return L}};
