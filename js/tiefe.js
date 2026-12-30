// Teil Tiefe: das Hoehlensystem unter der hintersten Kammer. Seil, begrenztes Fackellicht, Steinlampen, Funde, Steinschlag, Fledermaeuse, Loewe.
// Grundriss: gewoelbe.js (TIEFE); Einrichtung: tiefenbau.js; Tiere: tiefwesen.js; Raumwechsel: orte.js
// Stand v5.tiefe={seil,lampen:[Stunden, die jede noch brennt],funde:[Kennungen],stein:[Tag je Feuersteinader],loewe:Tag,besuche,alle}
import {T} from './kern.js';import {drinnen,inTiefe} from './modus.js';import {hoehle} from './hoehle.js';import {anlass} from './segen.js';
import {richteTiefe,richteSchacht,FUNDE,KNOLLEN} from './tiefenbau.js';import {Hausloewe,Schwarm} from './tiefwesen.js';
const V=T.Vector3,kl=(x,a,b)=>x<a?a:x>b?b:x,zf=(a,b)=>a+Math.random()*(b-a);
export const BRENNT=330,LANG=1.6,ERSATZ=3;     // Sekunden je Fackel; so viel laenger, wenn alles gefunden ist; Ersatzfackeln je Abstieg
const MATT=55;                                 // ab hier wird die Flamme klein
const TRAN=72,FETT=24,FLEISCH=2;               // Stunden je Fuellung; Fleisch, das eine Fuellung kostet
const SEIL={fell:3,knochen:1};
const EP_FUND=12,EP_ALLE=80,EP_SEIL=20,ADER=4; // ADER: Tage, bis man an derselben Stelle wieder Feuerstein findet
const TASTEN=1.5,WUNDEN=14;                    // Stunden und Leben, die der Rueckweg im Dunkeln kostet
const HALL={schacht:.45,a1:.4,gabel:.6,b1:.4,b2:.45,loewen:.75,b3:.35,b4:.45,c1:.45,dom:1,kr0:.3,kristall:.6,d1:.35,d2:.3,kluft:.95,d3:.4,d4:.5,e1:.7,see1:1,see2:1,ufer:.8,f1:.4,ahnen:.7};
const BRUECHIG=/^(c1|b3|d3)$/;                 // hier loest Rennen Steine
const _p=new V,_r=new V;
let C=null,F={n:ERSATZ,glut:BRENNT,aus:0,nass:0};
const tx=(k,...a)=>C.t('v14.tiefe.'+k,...a);

export const tiefe={name:'tiefe',suchRang:54,F:()=>F,
 bereit(ctx){
  C=ctx;const{S}=ctx,O=S.Orte;Object.assign(this,{ctx,S,hell:[],faellt:[],tT:1,eT:14,sT:0,hoch:0,bruch:null,bruchT:0});if(!O)return;
  this.loewe=new Hausloewe(S,ctx.Lb,()=>this.stand());
  O.einrichten.push(R=>richteSchacht(this,R));O.einrichtenT.push(R=>this.baue(R));O.beiTiefe.push(u=>this.wechsel(u));O.beiWechsel.push(an=>{if(!an)this.wechsel(false)})},
 stand(){
  let s=C.v5().tiefe;if(!s||typeof s!=='object'||Array.isArray(s))s=C.v5().tiefe={};
  s.seil??=0;s.besuche??=0;s.loewe??=0;for(const[k,n]of[['lampen',7],['stein',KNOLLEN.length]]){if(!Array.isArray(s[k]))s[k]=[];while(s[k].length<n)s[k].push(0)}if(!Array.isArray(s.funde))s.funde=[];return s},
 *baue(R){yield*richteTiefe(this,R);this.schwarm=new Schwarm(this.S,R);yield;this.fertig=true},
 get R(){return this.S.Orte.tiefe},
 get unten(){return!!this.fertig&&this.S.Orte.unten&&!!this.S.Uhr.an},
 get dauer(){return BRENNT*(this.stand().funde.length>=FUNDE.length?LANG:1)},

 // ---- Beginn, Ende, Ab- und Aufstieg ----
 auf(){this.neueFackeln();this.hell=[];if(this.seil)this.seil.visible=!!this.stand().seil},
 ab(){this.licht(1)},
 leere(){this.loewe?.vergiss();this.faellt=[];for(const o of this.bruch?.L||[])o.m.visible=false;this.bruch=null},
 neueFackeln(){F={n:ERSATZ,glut:this.dauer,aus:0,nass:0};this.licht(1)},
 // Licht der Fackel an den Jaeger geben (buehne.js)
 licht(k){const J=this.S.J;J.fackelAus=k<=0?1:0;J.fackelK=k},
 wechsel(u){
  const{S}=this;if(!u){this.licht(1);this.wo=null;return}
  const s=this.stand();S.ton.hall(.5);S.ton.dauer('hoehle',1,null,1.2);this.neueFackeln();this.hoch=S.J.p.y;this.tT=.6;
  this.hell=s.lampen.map(r=>this.soll(r));if(!S.Uhr.an)return;s.besuche++;
  C.tipp('tiefe1',tx('tipp.licht'))},
 soll(r){return r>0?kl(r/3,.35,1):0},

 // ---- je Bild ----
 bild(dt){
  if(this.seil&&this.S.K.innen){const an=!!this.stand().seil;if(this.seil.visible!==an)this.seil.visible=an}
  if(this.fertig)this.loewe.bild();
  if(!this.unten)return;
  const h=hoehle;h.kopf.call(this);h.tropfen.call(this,dt);h.waende.call(this);h.spuren.call(this,dt);if(h.schau)h.schaue(dt);
  this.lampen(dt);this.fackel(dt);this.sturz();this.steine(dt);this.schwarm.bild(dt,()=>this.umflattert());
  // wer im Dom Licht macht oder rennt, scheucht sie auf
  if(!this.schwarm.fliegt&&this.wo==='dom'&&this.S.J.leben>0&&!h.schau&&(this.S.fackel&&this.S.J.hock<.5||this.S.J.laerm>.8)&&(this.domT=(this.domT||0)+dt)>5){this.domT=0;if(this.schwarm.los())C.tipp('tiefe3',tx('tipp.maeuse'),{eilt:1})}},
 selten(){
  if(!this.fertig)return;const{S}=this;this.loewe.selten(S.Orte.unten||!!S.gaeste?.some(g=>inTiefe(g.p)));
  if(!this.unten)return;const J=S.J,wo=this.R.raumBei(J.p.x,J.p.z);if(wo!==this.wo){this.wo=wo;this.domT=0;S.ton.hall(HALL[wo]??.5)}
  if(/^b[12]$/.test(wo)&&this.loewe.w&&!this.loewe.w.tot)C.tipp('tiefe2',tx('tipp.loewe'));
  if(wo==='c1')C.tipp('tiefe4',tx('tipp.steine'))},
 zeit(h,sprung){const L=this.stand().lampen;for(let i=0;i<L.length;i++)if(L[i]>0)L[i]=Math.max(0,L[i]-h)},

 // ---- Fackel ----
 fackel(dt){
  const{S}=this,J=S.J,an=J.waffe==='fackel'&&!J.leer;
  if(F.aus){this.licht(0);return}
  // im Wasser geht sie aus, auch wenn man sie nicht in der Hand haelt
  if(J.schw){this.loesche(1);return}
  if(an&&!J.wneu)F.glut-=dt;
  if(F.glut<=0){this.loesche(0);return}
  if(F.glut<MATT&&!F.warnt&&an){F.warnt=1;C.meldung(tx('matt'),'',4200)}
  const k=F.glut<MATT?.42+.58*F.glut/MATT:1,fl=F.glut<MATT?1-.35*Math.max(0,Math.sin(S.zeit*7.3)*Math.sin(S.zeit*2.9)):1;this.licht(k*fl)},
 loesche(nass){
  if(F.aus)return;const J=this.S.J,war=J.waffe==='fackel';F.aus=1;F.nass=nass;F.glut=0;this.licht(0);
  if(war||nass){this.S.ton.spiel('fackel_aus',.7,J.p);const e=J.auge(_p);for(let i=0;i<9;i++)this.S.P.neu({art:0,x:e.x-Math.sin(J.yaw)*.5+zf(-.08,.08),y:e.y-.1,z:e.z-Math.cos(J.yaw)*.5+zf(-.08,.08),vy:zf(.3,.7),br:1.2,s0:.03,s1:.28,a:.25,l:zf(1,2.2),c:[.16,.15,.14]})}
  C.tipp('tiefe5',tx('tipp.dunkel'),{eilt:1})},
 zuende(frei){
  if(!frei){if(F.n<1)return;F.n--}F.aus=0;F.nass=0;F.warnt=0;F.glut=this.dauer;const J=this.S.J;this.licht(1);this.S.ton.spiel('fackel_an',.6,J.p);if(J.waffe!=='fackel')J.nimm('fackel')},
 umflattert(){const J=this.S.J;J.schuettel=Math.max(J.schuettel||0,.35);if(J.hock<.5&&!F.aus&&J.waffe==='fackel'){this.loesche(0);C.meldung(tx('ausgeblasen'),'boese')}},

 // ---- Lampen ----
 lampen(dt){const L=this.stand().lampen,R=this.R;for(let i=0;i<R.herde.length;i++){const z=this.soll(L[i]),v=this.hell[i]||0;this.hell[i]=v<z?Math.min(z,v+dt*.5):Math.max(z,v-dt*.25);R.setzeHerd(i,this.hell[i])}},
 fuelle(i,was){
  const s=this.stand(),v=C.v5(),h=this.R.herde[i];if(was==='tran'){if(!(v.tran>=1))return;v.tran--}else{if(!C.D.kann({fleisch:FLEISCH}))return;C.D.zahle({fleisch:FLEISCH})}
  const neu=s.lampen[i]<=0;s.lampen[i]=Math.max(0,s.lampen[i])+(was==='tran'?TRAN:FETT);this.hell[i]=Math.max(this.hell[i]||0,.12);this.S.ton.spiel('fackel_an',.4,new V(h.x,h.y+.4,h.z),1.3);if(neu)C.D.ep(3);C.sichern()},

 // ---- Gefahren ----
 // Sturz in die Spalte: der Fall ist zu kurz fuer den gewoehnlichen Sturzschaden (jaeger.js), aber unten liegt Geroell
 sturz(){const J=this.S.J;if(J.schw){this.hoch=J.p.y;return}if(!J.boden){this.hoch=Math.max(this.hoch,J.p.y);this.fiel=1;return}
  if(this.fiel){this.fiel=0;const h=this.hoch-J.p.y;if(h>2.2&&J.leben>0){J.schaden((h-1.3)*11,'sturz');J.lahm=Math.max(J.lahm||0,.6);if(!F.aus&&J.waffe==='fackel')this.loesche(0)}}
  this.hoch=J.p.y},
 steine(dt){
  const{S,R}=this,J=S.J,B=this.bruch,G=R.fallsteine;this.bruchT-=dt;if(!G)return;
  if(!B){
   if(!BRUECHIG.test(this.wo)||this.bruchT>0||J.leben<=0||J.tempo<4.2||hoehle.schau){this.rennt=0;return}
   if((this.rennt=(this.rennt||0)+dt)<.7)return;
   // erst rieselt es und knirscht; wer stehen bleibt oder umkehrt, dem passiert nichts
   const x=J.p.x+J.v.x*1.15,z=J.p.z+J.v.z*1.15,q={x,z};R.schieb(q,.5);this.rennt=0;this.bruchT=45;this.bruch={t:0,x:q.x,z:q.z,L:G.map((m,i)=>{const a=i*2.4,r=i?.35+.28*i:0,p={x:q.x+Math.cos(a)*r,z:q.z+Math.sin(a)*r};R.schieb(p,.25);const y0=R.decke(p.x,p.z)-.1,y1=R.boden(p.x,p.z)+.05;m.visible=false;return{m,x:p.x,z:p.z,y:y0,y1,v:0,ab:1.25+i*.11,zu:0,d:zf(-4,4)}})};
   S.ton.spiel('steinschlag',.9,new V(q.x,R.boden(q.x,q.z)+2,q.z));C.tipp('tiefe4',tx('tipp.steine'),{eilt:1});return}
  B.t+=dt;if(B.t<1.3&&Math.random()<dt*26){const x=B.x+zf(-.8,.8),z=B.z+zf(-.8,.8);S.P.neu({art:0,x,y:R.decke(x,z)-.1,z,vy:-1.6,g:2.4,s0:.02,s1:.16,a:.34,l:.9,c:[.42,.36,.29]})}
  let da=0;for(const s of B.L){if(s.zu===2)continue;da=1;if(B.t<s.ab)continue;if(!s.zu){s.zu=1;s.m.visible=true}
   s.v+=9.81*dt;s.y-=s.v*dt;s.m.rotation.x+=s.d*dt;s.m.rotation.z+=s.d*.7*dt;
   if(s.y<=s.y1){s.y=s.y1;s.zu=2;S.P.staub(s.x,s.y1,s.z,.8);S.ton.spiel('stein'+(s.ab*10&1),.6,new V(s.x,s.y1,s.z),zf(.7,.95));if(Math.hypot(J.p.x-s.x,J.p.z-s.z)<.62&&J.leben>0){J.schaden(17,'steinschlag');J.schuettel=.8}}
   s.m.position.set(s.x,s.y,s.z);s.m.updateMatrixWorld(true)}
  if(!da&&B.t>4)this.bruch=null},
 // ohne Licht und ohne Ersatz: an der Wand entlang zum Seil
 taste(){const{S}=this,O=S.Orte,J=S.J;if(O.gang)return;J.leben=Math.max(Math.min(J.leben,8),J.leben-WUNDEN);const e=this.R.ein;O.gang={an:true,steig:1,t:0,da:false,ziel:{x:e.x,z:e.z,yaw:e.yaw}};if(!S.gast&&!S.mitglied)setTimeout(()=>{if(C.zustand()==='jagd')C.Lb.vergeh(TASTEN)},700);this.neueFackeln();F.n=1;C.meldung(tx('getastet'),'',5000)},

 // ---- Handlungen mit [E] ----
 suche(p){
  const{S}=this,O=S.Orte,J=S.J;if(!S.Uhr.an||O.gang||!S.K.innen)return null;const s=this.stand();
  if(!O.unten){// oben am Loch
   if(!this.loch||Math.hypot(this.loch.x-p.x,this.loch.z-p.z)>2.1)return null;
   if(!s.seil){const da=C.D.kann(SEIL);return da?{art:'seil',rang:9,text:tx('knuepfen',SEIL.fell,SEIL.knochen),halten:1.6,tu:()=>this.knuepfe()}:{art:'seil',rang:9,text:tx('fehlt',SEIL.fell,SEIL.knochen)}}
   return{art:'seil',rang:9,text:tx('hinab'),halten:.5,tu:()=>{S.ton.spiel('seil',.7,this.loch);O.steige(true)}}}
  if(!this.unten)return null;
  if(hoehle.schau)return{art:'bild',rang:1,text:C.t('v5.hoehle.tun.weiter'),tu:()=>hoehle.schluss()};
  const R=this.R,e=J.auge(_p),vx=-Math.sin(J.yaw),vz=-Math.cos(J.yaw),vor=(x,z)=>{const d=Math.hypot(x-e.x,z-e.z)||1;return((x-e.x)*vx+(z-e.z)*vz)/d},c=Math.cos(J.pit),mitte=q=>{_r.copy(q).sub(e).normalize();return _r.x*vx*c+_r.y*Math.sin(J.pit)+_r.z*vz*c};
  const hell=q=>S.fackel&&J.p.distanceTo(q)<7||R.herde.some((h,i)=>this.hell[i]>.2&&Math.hypot(h.x-q.x,h.z-q.z)<6);
  // Fund vor den Augen
  let b=null,bk=.86;for(const q of this.funde){const d=q.p.distanceTo(e);if(d>q.fern)continue;const k=mitte(q.p);if(k>bk&&hell(q.p)){bk=k;b=q}}
  const neu=b&&!s.funde.includes(b.k);
  if(neu)return{art:'bild',text:tx('ansehen'),tu:()=>this.sieh(b)};
  // Lampe
  for(let i=0;i<R.herde.length;i++){const h=R.herde[i];if(Math.hypot(h.x-p.x,h.z-p.z)>1.9||vor(h.x,h.z)<.4)continue;const an=s.lampen[i]>0,alt=this.funde.find(q=>q.lampe===i);
   if(alt&&!s.funde.includes(alt.k)&&hell(alt.p))return{art:'bild',text:tx('ansehen'),tu:()=>this.sieh(alt)};
   if(an&&(F.aus||F.glut<this.dauer*.7))return{art:'lampe',text:tx('anLampe'),halten:.4,tu:()=>this.zuende(true)};
   if(s.lampen[i]<FETT){const l=S.fackel||an?.7:2.4,tran=C.v5().tran||0;if(tran>=1)return{art:'lampe',text:tx('tran',Math.floor(tran)),halten:l,tu:()=>this.fuelle(i,'tran')};if(C.D.kann({fleisch:FLEISCH}))return{art:'lampe',text:tx('fett',FLEISCH),halten:l,tu:()=>this.fuelle(i,'fett')};if(!an)return{art:'lampe',text:tx('leer')}}}
  if(Math.hypot(R.mx-p.x,R.mz-p.z)<1.7)return{art:'seil',text:tx('hinauf'),halten:.5,tu:()=>{S.ton.spiel('seil',.7,J.p);O.steige(false)}};
  // Feuerstein
  for(let i=0;i<this.knollen.length;i++){const k=this.knollen[i];if(k.p.distanceTo(e)>2.3||mitte(k.p)<.8||s.stein[i]&&S.Uhr.tag-s.stein[i]<ADER||!hell(k.p))continue;return{art:'stein',text:tx('stein'),halten:1.5,tu:()=>this.brich(i)}}
  if(b)return{art:'bild',text:tx('ansehen'),tu:()=>this.sieh(b)};
  if(F.aus&&!J.schw){if(F.n>0)return{art:'fackel',rang:70,text:tx('zuenden',F.n),halten:1.1,tu:()=>this.zuende()};return{art:'fackel',rang:70,text:tx('tasten'),halten:1.6,tu:()=>this.taste()}}
  return null},
 knuepfe(){
  if(!C.D.kann(SEIL))return;C.D.zahle(SEIL);const s=this.stand();s.seil=1;s.lampen[0]=Math.max(s.lampen[0],48);this.S.ton.spiel('seil',.9,this.loch);C.D.ep(EP_SEIL);C.meldung(tx('fertig'),'gut');C.sichern()},
 brich(i){const s=this.stand(),k=this.knollen[i];s.stein[i]=this.S.Uhr.tag;C.D.gib('stein',3);this.S.ton.spiel('stein0',.8,k.p);this.S.P.staub(k.p.x+k.n.x*.15,k.p.y,k.p.z+k.n.z*.15,.6);C.meldung(tx('steine',3),'gut');C.sichern()},
 sieh(q){
  const s=this.stand(),neu=!s.funde.includes(q.k);if(neu){s.funde.push(q.k);C.D.ep(EP_FUND);C.St?.ansehen('tiefe');this.S.ton.spiel('fund',.4)}
  const[titel,text]=tx('funde.'+q.k),n=FUNDE.filter(f=>s.funde.includes(f.k)).length;hoehle.zeigText(q,titel,text,tx('zahl',n,FUNDE.length));
  if(neu&&n===FUNDE.length){s.alle=this.S.Uhr.tag;C.D.ep(EP_ALLE);anlass(C.v5(),'tiefe');F.glut=Math.max(F.glut,this.dauer*.9);hoehle.danach=()=>C.karte(...tx('alle'))}
  if(neu)C.sichern()}};
