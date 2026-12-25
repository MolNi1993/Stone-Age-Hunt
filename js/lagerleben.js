// Leben im Lager: das freie Tal mit Sippe, Garten, Feuer, Gespraechen, Schlaf und Auftraegen
import {T,U} from './kern.js';import {t,satz,zahl,sprache} from './sprache.js';import {Z} from './zeichen.js';import {Dorf,LEUTE,REZEPT,AUF,PFLANZEN,SACHEN,GEMACHT} from './dorf.js';import {AESTE,EP,brauche,lage,lerne} from './koennen.js';import {ANBAU} from './garten.js';import {fluss} from './welt.js';
const $=s=>document.querySelector(s),V=T.Vector3,kl=T.MathUtils.clamp,zf=(a,b)=>a+Math.random()*(b-a),PI=Math.PI,dw=(a,b)=>{let d=(b-a)%(PI*2);if(d>PI)d-=PI*2;if(d<-PI)d+=PI*2;return d};
// Herden im Tal: Art, Zahl, Ort, Suchkreis, Streuung
const HERDEN=[['rentier',7,-25,-155,40,1.3],['hirsch',4,222,268,40,1],['wisent',7,350,140,50,1.3],['mammut',4,-165,262,40,1.5],['wolf',3,120,-330,50,1.4],['loewe',1,-120,-430,60,1]];
// Zelte: Mitte, Halbmesser, Tuer (relativ zum Lager)
const ZELTE=[[-5.2,-3.4,2.3,-4.2,-2.8],[1.2,-7.0,2.6,1.2,-5.4],[6.8,-2.6,2.2,5.6,-2.1]];
const FISCH=/^(forelle|lachs|hecht)$/,GRUND=/^(fleisch|fell|knochen)$/;
// Doppelpunkt mit den Abstaenden der Sprache
const dopp=()=>({fr:'\u00a0: ',zh:'：',ja:'：'}[sprache()]||': ');
const ding=a=>t(GRUND.test(a)?a:'ding.'+a),name=p=>t('leute.'+p)[0],bild=a=>Z[a]||'';
const abend=(h=0)=>h>=19.9||h<5.4;
export class Leben{
 // G: Zugriff auf das Spiel {S,st,melde,blatt,schwarz,klick,sichere,sperren,entsperren,ausruesten,weiter,wach,karte,ziel}
 constructor(G){this.G=G;this.S=G.S;this.an=false;this.rede=null;this.akt=null;this.H=[];this.D=new Dorf(G.S,G.st,(w,...a)=>this.ruf(w,...a));
  const S=this.S;S.beiHase=()=>{if(this.an&&this.fern()<60)this.G.melde(t('ruf.hasen'),'boese')};S.beiHaseWeg=()=>{if(this.an&&this.fern()<60){this.G.melde(t('ruf.hasenWeg'));this.D.ereignis('hase')}};S.Si.beiRuf=(P,k)=>this.G.melde(t('ruf.'+k),'gut')}
 get v(){return this.D.v}
 fern(){const p=this.S.J.p,[lx,lz]=this.S.W.lager;return Math.hypot(p.x-lx,p.z-lz)}
 // ---------- Welt auf- und abbauen ----------
 auf(){const{S,v}=this,U_=S.Uhr,[lx,lz]=S.W.lager;this.an=true;U_.fest=null;U_.laeuft=1;U_.beiTag=n=>this.neuerTag(n);U_.setze({tag:v.tag,stunde:v.stunde,schnee:v.schnee,nass:v.nass,halt:1});this.wind();S.Ga.laden(v.garten);S.Ga.auf();S.Si.auf();S.schutz=p=>Math.hypot(p.x-lx,p.z-lz)<16;
  this.H=HERDEN.map(d=>({d,h:this.herde(d),leer:0}));this.sT=30;this.kT=0;this.aT=0;this.akt=null;this.weg={fleisch:0,fell:0,knochen:0};this.nachtS=abend(U_.stunde);this.dunkelT=0;this.saat=null;this.fundort();return[lx+.5,lz+11.6,lx-.3,lz]}
 ab(){if(!this.an)return;this.schluss(1);this.sichern();this.an=false;this.S.schutz=null;this.S.Uhr.beiTag=null;this.S.Si.ab();this.S.Ga.ab();this.akt=null;this.fuellt=0;if(this.fd){this.S.K.S.remove(this.fd.m);this.fd=null}this.H=[]}
 herde([art,n,x,z,r,weit]){return this.S.herde(art,n,...this.S.platz(x,z,r),{weit})}
 wind(){const h=this.S.Uhr.zeit,a=2.2+1.1*Math.sin(h*.19)+.6*Math.sin(h*.071+2),w=U.uWind.value;w.x=Math.sin(a);w.y=Math.cos(a)}
 sichern(){const{S,v}=this,u=S.Uhr;if(this.an)Object.assign(v,{tag:u.tag,stunde:+u.stunde.toFixed(3),schnee:+u.schnee.toFixed(3),nass:+u.nass.toFixed(3),garten:S.Ga.sichern()});this.G.sichere()}
 // ---------- Meldungen des Dorfs ----------
 ruf(was,x){const{melde}=this.G,S=this.S;if(was==='punkt'){S.ton.spiel('aufstieg',.7);melde(satz(t('ruf.punkt')),'gut')}
  else if(was==='waechst'){S.A.setze(x);if(this.an){S.ton.spiel('erfolg',.6);melde(t('ruf.auf'+x),'gut')}}
  else if(was==='karg'){S.A.setze(x);if(this.an)melde(t('ruf.karg'),'boese')}
  else if(was==='hunger'){const j=performance.now();if(this.an&&!(j-(this.hT||-1e9)<90000)){this.hT=j;melde(t('ruf.hunger'),'boese')}}
  else if(was==='stand')this.pruefe();this.G.ziel?.()}
 // erledigte Auftraege einmal melden
 pruefe(){for(const a of this.D.offene){const e=this.v.auf[a.p],f=this.D.fertig(a);if(f&&!e.ok){e.ok=1;this.S.ton.spiel('fund',.6);this.G.melde(t('ruf.bereit',name(a.p)),'gut')}else if(!f)e.ok=0}}
 // etwas in den Beutel stecken
 nimm(a,n,laut=1){this.D.gib(a,n);if(laut)this.G.melde(`+${n} ${ding(a)}`,'gut');this.pruefe();this.G.ziel?.()}
 // Beute vom Tier; verloren geht nur, was seit dem letzten Lagerbesuch dazukam
 beute(b){for(const k in b){this.D.gib(k,b[k]);if(this.weg&&k in this.weg)this.weg[k]+=b[k]}this.pruefe()}
 // Erfahrung fuer erlegte Tiere
 erlegt(w,zone){const{D}=this,mit=!!this.S.Si.von('dako')?.folge,allein=w.dakoT&&!w.meineT;let n=EP[w.art]||10;if(zone==='Herz'||zone==='Hals')n+=EP.herz;if(w.meineT===1&&!w.dakoT)n+=EP.sauber;if(allein)n=Math.round(n/2);D.ereignis('erlege',w.art,1,mit);D.ep(n);return n}
 klein(k){const a=FISCH.test(k.art)?'fisch':k.art;this.D.ereignis('klein',a);if(a==='hase')this.D.ereignis('hase');this.D.ep(EP.klein)}
 // ---------- Ablauf ----------
 schritt(dt,echt,frei){const{S,D}=this,J=S.J,u=S.Uhr;if(u.vergangen)D.vergeht(u.vergangen);this.wind();if((this.sT-=echt)<0){this.sT=30;this.sichern()}if((this.kT-=echt)<0){this.kT=.5;this.selten()}
  if(this.rede){this.blick(echt);this.akt=null;return}if((this.aT-=echt)<0){this.aT=.09;this.akt=frei?this.suche():null}}
 selten(){const{S,D,v}=this,J=S.J,u=S.Uhr,[lx,lz]=S.W.lager,L=this.fern();v.tag=u.tag;if(L<18)for(const k in this.weg)this.weg[k]=0;this.G.ziel?.();
  // Suni giesst wirklich
  for(const P of S.Si.L)if(P.tat==='giess'&&P.zu==='tat'&&P.tatT>5){const b=S.Ga.beete[+P.ziel.ort.slice(4)];if(b)b.f=1}
  // Herden kommen nach einem halben Tag wieder, wenn niemand hinsieht
  for(const e of this.H){const l=e.h.L.filter(w=>!w.tot&&!w.weg);if(l.length>e.d[1]*.4){e.leer=0;continue}e.leer||=u.zeit;if(u.zeit-e.leer>12&&Math.hypot(J.p.x-e.d[2],J.p.z-e.d[3])>240&&l.every(w=>w.d>190)){for(const w of l)this.raus(w);this.ohne(e.h);e.h=this.herde(e.d);e.leer=0}}
  for(const w of[...S.tiere])if(w.tot&&w.d>190&&(w.alt=(w.alt||0)+.5)>150)this.raus(w);
  // Nacht: Woelfe streifen ums Lager, bleiben aber dem Feuer fern
  const n=abend(u.stunde);if(n&&!this.nachtS&&L<200)this.G.melde(t('ruf.nacht'));this.nachtS=n;this.pruefe();
  // am Lager fuellt Tork Koecher und Speere auf
  if(L<13&&J.waffe&&(J.mun.pfeil<J.max.pfeil||J.mun.speer<J.max.speer)&&!J.ziel){J.mun={...J.max};S.ton.spiel('fund',.3);this.G.melde(t('ruf.koecher'))}
  if(this.rudel){const l=this.rudel.L.filter(w=>!w.tot&&!w.weg);if(!l.length||!n&&l.every(w=>w.d>110)){for(const w of l)this.raus(w);this.ohne(this.rudel);this.rudel=null;this.dunkelT=0}
   // im Bogen um den Feuerschein traben
   else if((this.rudel.umT-=.5)<0){const R=this.rudel;R.umT=zf(6,10);for(let k=0;k<6;k++){R.wi+=zf(.35,.75)*R.dir;const q=n?zf(36,54):170,x=lx+Math.sin(R.wi)*q,z=lz+Math.cos(R.wi)*q;if(S.W.hoehe(x,z)>.4&&x>fluss(z)+10){R.m.set(x,0,z);break}if(k===2)R.dir*=-1}}}
  else if(u.stunde>21.2||u.stunde<4){this.dunkelT+=.5;if(this.dunkelT>45&&L<140){const a=Math.random()*6.283,q=S.platz(lx+Math.sin(a)*88,lz+Math.cos(a)*88,24);if(q[0]>fluss(q[1])+12&&Math.hypot(q[0]-J.p.x,q[1]-J.p.z)>45){const R=this.rudel=S.herde('wolf',2+(v.tag>3?1:0),q[0],q[1],{weit:.6});R.streift=1;R.umT=2;R.wi=Math.atan2(q[0]-lx,q[1]-lz);R.dir=Math.random()<.5?-1:1;R.zt=1e9;S.ton.tier('wolf','heul',this.rudel.L[0].p)}}}}
 raus(w){const S=this.S,i=S.tiere.indexOf(w);if(i>=0){for(const g of[...S.Ge.L])if(g.halt===w)S.Ge.weg(g);S.tiere.splice(i,1);w.T.weg();w.weg=1}}
 ohne(h){const L=this.S.herden,i=L.indexOf(h);if(i>=0)L.splice(i,1)}
 neuerTag(n){this.v.tag=n;this.G.ziel?.()}
 // ---------- Was [E] gerade tut ----------
 suche(){const{S,D}=this,J=S.J,p=J.p,Ga=S.Ga,[lx,lz]=S.W.lager,sx=-Math.sin(J.yaw),sz=-Math.cos(J.yaw),vor=(x,z)=>{const d=Math.hypot(x-p.x,z-p.z)||1;return((x-p.x)*sx+(z-p.z)*sz)/d};if(J.schw||J.ziel||J.leben<=0)return null;
  if(this.fd&&Math.hypot(this.fd.x-p.x,this.fd.z-p.z)<2.3)return{art:'mammut',text:t('tun.mammut'),tu:()=>this.hebAuf()};
  const P=S.Si.naechste(J);if(P)return{art:'reden',text:t('tun.reden',name(P.name)),tu:()=>this.sprich(P)};
  const g=Ga.naechstes(J);if(g?.typ==='wild')return{art:'wild',text:t('tun.sammeln',ding(g.art)),tu:()=>{const r=Ga.pfluecke(g.e);D.ep(1);this.nimm(r.art,r.n)}};
  if(g?.typ==='wasser')return{art:'wasser',text:t('tun.wasser'),tu:()=>{Ga.schoepfe(g);this.G.melde(t('ruf.wasser'))}};
  if(g?.typ==='beet'){const b=g.b;if(!b.art)return{art:'beet',text:t('tun.pflanzen'),tu:()=>this.setzen(g.i)};if(b.w>=1)return{art:'beet',text:t('tun.ernten',ding(b.art)),tu:()=>{const r=Ga.ernte(g.i);D.ereignis('ernte');D.ep(EP.ernte);this.nimm(r.art,r.n)}};
   if(b.f<.35)return Ga.wasser>0?{art:'beet',text:t('tun.giessen',Ga.wasser),tu:()=>Ga.giesse(g.i)}:{art:'beet',text:t('tun.durst')};return{art:'beet',text:t('tun.waechst',ding(b.art),Math.floor(b.w*100))}}
  if(Math.hypot(p.x-lx,p.z-lz)<2.5&&vor(lx,lz)>.55)return{art:'feuer',text:t('tun.kochen'),tu:()=>this.G.blatt('feuer')};
  for(const[x,z,r,a,b]of ZELTE){const dx=p.x-lx-x,dz=p.z-lz-z;if(Math.hypot(dx,dz)<r+1.25&&Math.abs(dw(Math.atan2(dx,dz),Math.atan2(a-x,b-z)))<.62&&vor(lx+x,lz+z)>.5)return{art:'zelt',text:t('tun.schlafen'),tu:()=>{this.zelt=[x,z,r,a,b];this.G.blatt('schlafen')}}}
  return null}
 // ---------- Beete ----------
 setzen(i){const k=this.saat,j=performance.now();this.beet=i;if(k&&j-this.saatT<40000&&this.D.hab(k)>0){this.pflanze(k);return}this.G.blatt('setzen')}
 pflanze(a){if(this.D.hab(a)<1)return;this.D.gib(a,-1);this.S.Ga.pflanze(this.beet,a);this.saat=a;this.saatT=performance.now();this.G.ziel?.()}
 // ---------- Lumis Mammut am Fluss ----------
 fundort(){const a=this.D.aktiv('lumi'),soll=a?.id==='lumi1'&&!this.D.fertig(a);if(!soll){if(this.fd){this.S.K.S.remove(this.fd.m);this.fd=null}return}if(this.fd)return;const S=this.S,W=S.W,[,lz]=W.lager;let b=[W.lager[0]-30,lz];suche:for(let z=lz+34;z>lz-40;z-=4)for(let x=fluss(z);x<W.lager[0];x+=.5){const h=W.hoehe(x,z);if(h<.22)continue;let frei=h<.9;W.stamm(x,z,2,()=>frei=false);W.felsNah(x,z,3,()=>frei=false);if(frei){b=[x+.4,z];break suche}break}
  const m=S.Si.ding('figur');m.scale.setScalar(1.9);m.position.set(b[0],W.hoehe(...b)-.012,b[1]);m.rotation.set(.05,2.3,.10);this.fd={x:b[0],z:b[1],m}}
 hebAuf(){this.S.ton.spiel('pfluecken0',.7);this.D.ereignis('finde');this.fundort()}
 // ---------- Heilen und Pfeile ----------
 heile(){const{S,G}=this,J=S.J,g=this.v.gut,f=J.maxLeben-J.leben;if(J.leben<=0||J.unter)return;if(f<1){G.melde(t('ruf.gesund'));return}if(g.braten>0&&(f<=45||!g.salbe)){g.braten--;J.leben=Math.min(J.maxLeben,J.leben+40);S.ton.spiel('essen',.8);G.melde(t('ruf.braten'),'gut')}else if(g.salbe>0){g.salbe--;J.leben=J.maxLeben;S.ton.spiel('schaben',.5);G.melde(t('ruf.salbe'),'gut')}else G.melde(t('ruf.keinHeil'))}
 pfeilwahl(){const J=this.S.J,g=this.v.gut,L=[null,...['gift','brand'].filter(a=>g[a]>0)];if(L.length<2){J.pfeilart=null;this.G.melde(t('ruf.keineArt'));return}const a=J.pfeilart=L[(L.indexOf(J.pfeilart??null)+1)%L.length];this.S.ton.spiel('klick',.4);this.G.melde(a?ding(a)+dopp()+g[a]:t('ruf.spitze'))}
 verschossen(g){const v=this.v.gut,J=this.S.J,a=g.gift?'gift':g.brand?'brand':null;if(!a)return;v[a]=Math.max(0,v[a]-1);if(!v[a])J.pfeilart=null}
 // brennende Pfeile: Flamme an der Spitze, im Wasser aus
 flammen(dt){const P=this.S.P;for(const g of this.S.Ge.L){if(!g.brand||g.nass||(g.bT=(g.bT||0)+dt)>8)continue;const p=g.m.localToWorld(_p.set(0,0,-g.lang*(g.halt?.55:.94))),s=g.bT>6?(8-g.bT)/2:1;g.fl=(g.fl||0)+dt*(g.frei?90:30);while(g.fl>1){g.fl--;P.neu({art:5,x:p.x+zf(-.015,.015),y:p.y+zf(0,.03),z:p.z+zf(-.015,.015),vy:g.frei?.1:.5,s0:.10*s*zf(.7,1.2),s1:.03,l:g.frei?.16:.32,a:.6,ein:.2})}if(Math.random()<dt*6)P.neu({art:1,x:p.x,y:p.y+.04,z:p.z,vx:zf(-.3,.3),vy:zf(.5,1.4),vz:zf(-.3,.3),br:.6,s0:.0035,s1:.001,l:zf(.5,1.2),c:[14,4.4,.8]});if(!g.frei&&Math.random()<dt*3)P.neu({art:0,x:p.x,y:p.y+.1,z:p.z,vy:.5,s0:.05,s1:.25,a:.14,l:1.8,c:[.2,.19,.18]})}}
 treib(){const r=this.S.Si.treibe();this.G.melde(t('ruf.'+r),r==='treibGeht'?'gut':'')}
 // ---------- Schlafen, ohnmaechtig werden ----------
 stunden(w){const h=this.S.Uhr.stunde,b=z=>{let d=z-h;while(d<.5)d+=24;return d};return w==='morgen'?b(6.5):w==='abend'?b(18):3}
 vergeh(h){const{S,D}=this;S.Uhr.vor(h);S.Ga.schritt(0,h);D.vergeht(h);for(const P of S.Si.L)if(P.folge)S.Si.zumir(P);else{P.rede=0;P.zuvor=null;S.Si.stelle(P,S.Si.plan(P))}this.nachtS=abend(S.Uhr.stunde);this.dunkelT=0;for(const h_ of S.herden){h_.panik=0;h_.jagd=0;h_.dran=null}S.K.lumNeu=true}
 async schlafe(w){const{S,G}=this,J=S.J,h=this.stunden(w);$('#schlafen').hidden=true;S.ton.pause(false);await G.schwarz(true,700);const m=J.maxLeben;this.vergeh(h);J.leben=Math.min(m,J.leben+m*h/7);J.kraft=100;if(this.zelt){const[x,z,r,a,b]=this.zelt,[lx,lz]=S.W.lager,q=Math.atan2(a-x,b-z);J.setze(lx+x+Math.sin(q)*(r+.7),lz+z+Math.cos(q)*(r+.7),q+PI);J.pit=0}this.sichern();G.weiter();G.karte(t('tag',S.Uhr.tag),t('reicht',zahl(this.D.tage,1)));await G.schwarz(false,1300)}
 async ohnmacht(){const{S,G,D}=this,J=S.J,[lx,lz]=S.W.lager;await G.schwarz(true,900);for(const k in this.weg){const n=Math.floor(this.weg[k]/2);D.gib(k,-Math.min(n,D.hab(k)));this.weg[k]=0}const P=S.Si.von('dako');if(P?.folge)S.Si.da(P);for(const w of[...S.tiere])if(!w.tot&&/wolf|loewe/.test(w.art)&&Math.hypot(w.p.x-lx,w.p.z-lz)<140)this.raus(w);this.vergeh(7);J.leben=J.maxLeben*.5;J.kraft=100;J.roll=0;J.hock=0;J.taste={};J.lahm=0;J.setze(lx+2.1,lz+4.4,.42);J.pit=-.05;S.K.look.schwarz=0;S.K.look.rand=0;this.sichern();G.wach();G.karte(t('gefallen'),t('verloren'));await G.schwarz(false,1500)}
 // ---------- Gespraech ----------
 sprich(P){const{S,D,G}=this,J=S.J;if(this.rede)return;J.taste={};J.instinkt=0;J.greif=0;J.ziel=0;J.zug=J.wurf=0;if(!P.folge)S.Si.rede(P,1);this.rede={P,n:P.name,L:[],w:0,s0:J.sicht};this.danach=null;this.akt=null;G.entsperren();$('#rede').hidden=false;$('#hud').classList.add('rede');$('#karte1').className='';const neu=D.rede(P.name),T_=t('leute.'+P.name);this.anfang(neu?T_[2]:P.name==='neva'&&this.v.vorrat<.5?t('antwort.hunger'):T_[3+((this.redeN=(this.redeN??(Math.random()*3|0))+1)%3)]);G.ziel?.()}
 seite(text,L){const r=this.rede;if(!r)return;r.L=L;r.w=0;const[n,ro]=t('leute.'+r.n);$('#rede .wer').innerHTML=`<b>${n}</b> ${ro}`;const w=$('#rede .wort');w.innerHTML=satz(text);w.style.animation='none';void w.offsetWidth;w.style.animation='';$('#rede .wahl').innerHTML=L.map((o,i)=>`<li><button data-wahl="${i}"><kbd>${i+1}</kbd><span>${o.t}</span></button></li>`).join('');this.zeigWahl()}
 zeigWahl(){document.querySelectorAll('#rede .wahl button').forEach((b,i)=>b.classList.toggle('an',i===this.rede.w))}
 waehle(i){const o=this.rede?.L[i];if(!o)return;this.S.ton.spiel('klick',.3);o.f()}
 // Tasten im Gespraech
 taste(e){const r=this.rede,c=e.code,n=r.L.length;if(e.repeat&&!/Arrow|KeyW|KeyS/.test(c))return;const z=c.match(/^(?:Digit|Numpad)(\d)$/);if(z){this.waehle(+z[1]-1)}else if(c==='ArrowDown'||c==='KeyS'){r.w=(r.w+1)%n;this.zeigWahl()}else if(c==='ArrowUp'||c==='KeyW'){r.w=(r.w+n-1)%n;this.zeigWahl()}else if(c==='KeyE'||c==='Enter'||c==='Space')this.waehle(r.w);else if(c==='Escape'||c==='Backspace')this.schluss();else return;e.preventDefault()}
 rad(d){const r=this.rede,n=r.L.length;r.w=(r.w+(d>0?1:n-1))%n;this.zeigWahl()}
 // stumm: ohne die Maus wieder einzufangen (ein Blatt oder ein Szenenwechsel folgt)
 schluss(stumm){const r=this.rede;if(!r)return;this.rede=null;$('#rede').hidden=true;$('#hud').classList.remove('rede');if(!r.P.folge)this.S.Si.rede(r.P,0);const f=this.danach,J=this.S.J;this.danach=null;J.sicht=r.s0;J.taste={};f?.();J.zeig();if(!stumm)this.G.sperren();this.G.ziel?.()}
 blick(dt){const P=this.rede.P,J=this.S.J,p=P.t.g.position,e=J.auge(_p),w=P.t.sitzW||0,h=w*((P.t.sitzH||.45)+.66*P.o.gr)+(1-w)*1.50*P.o.gr,dx=p.x-e.x,dz=p.z-e.z,d=Math.hypot(dx,dz)||1,k=1-Math.exp(-dt*6);
  // zu Sitzenden und zum Kind hinunterbeugen, naeher heran
  J.taste=w>.4||P.name==='lumi'?{hock:1}:{};const z=P.name==='lumi'?1.15:w>.4?1.30:1.40,q=(d-z)*(1-Math.exp(-dt*3));if(!P.folge){J.p.x+=dx/d*q;J.p.z+=dz/d*q}J.sicht+=(this.rede.s0*.74-J.sicht)*k;J.yaw+=dw(J.yaw,Math.atan2(-dx,-dz))*k;J.pit+=(Math.atan2(p.y+h-e.y,d)-.13-J.pit)*k}
 bald(){return{t:t('wahl.bald'),f:()=>this.schluss()}}
 zurueck(text){return{t:t('wahl.spaeter'),f:()=>this.anfang(text)}}
 wasText(a){return a.typ==='bring'?ding(Object.keys(a.k)[0]):a.typ==='klein'?(a.was==='fisch'?t('fisch'):t('klein.'+a.was)):a.was&&a.typ!=='koche'?t('tier.'+a.was)[0]:''}
 kurz(a){return AUF[a.id]?t('auf.'+a.id)[1]:t('aufK.'+a.typ,this.wasText(a),name(a.p))}
 lang(a){return AUF[a.id]?t('auf.'+a.id)[0]:t('aufW.'+a.typ,a.n,this.wasText(a))}
 zahlen(a){if(a.k){const[x,n]=Object.entries(a.k)[0];return`${Math.min(n,this.D.hab(x))}/${n}`}return`${Math.min(a.n,a.z||0)}/${a.n}`}
 anfang(text){const{S,D,G}=this,J=S.J,n=this.rede.n,P=this.rede.P,L=[],W=k=>t('wahl.'+k),antw=(x,...a)=>this.anfang(t('antwort.'+x,...a)),a=D.aktiv(n),blatt=k=>()=>{this.schluss(1);G.blatt(k)};
  if(a&&D.fertig(a))L.push({t:W(a.k?'geben':'getan'),f:()=>this.erledigt(n)});else if(a)L.push({t:`${this.kurz(a)} <small>${this.zahlen(a)}</small>`,f:()=>this.anfang(this.lang(a))});else L.push({t:W('aufgabe'),f:()=>{const b=D.angebot(n);if(!b){antw('heute');return}this.seite(this.lang(b),[{t:W('ja'),f:()=>{D.nimm(n);this.fundort();this.pruefe();S.ton.spiel('fund',.4);this.schluss()}},this.zurueck(t('leute.'+n)[3])])}});
  if(n==='oruna')L.push({t:W('lernen'),f:blatt('faehig')},{t:W('frueher'),f:()=>{const F=t('frueher');this.v.erz.f=((this.v.erz.f??-1)+1)%F.length;this.anfang(F[this.v.erz.f])}});
  if(n==='suni')L.push({t:W('heilen'),f:()=>{if(J.leben<J.maxLeben-1){J.leben=J.maxLeben;S.ton.spiel('schaben',.5);antw('geheilt')}else antw('gesund')}},{t:W('beete'),f:()=>antw('beete')});
  if(n==='tork')L.push({t:W('werk'),f:blatt('werkstatt')});
  if(n==='dako'){if(P.folge&&P.fo?.zu!=='heim')L.push({t:W('treib'),f:()=>{this.schluss();this.treib()}},{t:W('heim'),f:()=>{this.danach=()=>S.Si.heim(P);this.seite(t('antwort.heim'),[this.bald()])}});else L.push({t:W('mit'),f:()=>{this.danach=()=>{S.Si.komm(P);G.ausruesten()};this.seite(t('antwort.mit'),[this.bald()])}});L.push({t:W('jagden'),f:blatt('jagden')})}
  if(n==='neva')L.push({t:W('essen'),f:()=>this.essen()},{t:W('kochen'),f:blatt('feuer')});
  if(n==='lumi')L.push({t:W('neues'),f:()=>{const F=t('neues');this.v.erz.n=((this.v.erz.n??-1)+1)%F.length;this.anfang(F[this.v.erz.n])}});
  L.push(this.bald());this.seite(text,L)}
 erledigt(n){const{D,S,G}=this,a=D.schliesse(n);if(!a)return;S.ton.spiel('erfolg',.45);const l=Object.entries(a.lohn||{}).map(([x,k])=>`+${k} ${ding(x)}`);G.melde([t('ruf.ep',a.xp),...l].join(' &nbsp; '),'gut');this.sichern();this.pruefe();this.anfang(AUF[a.id]?t('auf.'+a.id)[2]:t('dank.'+n));G.ziel?.()}
 // Essen fuer den Vorrat: alles oder eine Sorte; was ein Auftrag braucht, bleibt im Beutel
 essbar(){const r={};for(const a of this.D.offene)if(a.k&&a.p!=='neva')for(const x in a.k)r[x]=(r[x]||0)+a.k[x];return this.D.essbar().map(([a,n])=>[a,Math.max(0,n-(r[a]||0))]).filter(x=>x[1]>0)}
 essen(){const L=this.essbar(),T_=x=>()=>{const m=this.D.liefere(x);this.S.ton.spiel('fund',.5);this.sichern();this.anfang(t('antwort.essen',m,zahl(this.D.tage,1)))};if(!L.length){this.anfang(t('antwort.leer'));return}this.seite(t('leute.neva')[4],[{t:t('blatt.ablegen'),f:T_(L)},...(L.length>1||L[0][1]>1?L.map(([a,n])=>({t:`${ding(a)} <small>${n}</small>`,f:T_([[a,n]])})):[]),this.zurueck(t('leute.neva')[3])])}
 // ---------- Anzeige ----------
 zielText(){const{D}=this,u=this.S.Uhr,A=D.offene,T_=D.tage;const z=A.slice(0,4).map(a=>D.fertig(a)?`<li class="gut">${t('ruf.bereit',name(a.p))}</li>`:`<li>${this.kurz(a)} <b>${this.zahlen(a)}</b></li>`).join('');return`<strong>${Z[abend(u.stunde)?'mond':'sonne']}${t('tag',u.tag)}</strong><span class="${T_<1?'boese':''}">${t('reicht',zahl(T_,T_<10?1:0))}</span>${z?`<ul>${z}</ul>`:`<span>${this.v.geredet.oruna?t('blatt.keine'):t('jagd.frei').ziel}</span>`}`}
 // Zeichen auf dem Kompass: [x,z,farbe,text]
 punkte(inst){const S=this.S,D=this.D,o=[],p=S.J.p,v=this.v,wer=new Set;if(this.fd)o.push([this.fd.x,this.fd.z,'#ffd08a','']);const r1=D.aktiv('oruna');if(!v.geredet.oruna)wer.add('oruna');else if(r1?.id==='oruna1')for(const n of LEUTE)if(!v.geredet[n])wer.add(n);for(const a of D.offene)if(D.fertig(a))wer.add(a.p);for(const n of wer){const P=S.Si.von(n);if(P&&!P.t.weit)o.push([P.t.g.position.x,P.t.g.position.z,'#ffd08a',wer.size<3?name(n):''])}
  if(inst>.3){const L=S.Ga.nah.filter(e=>S.Ga.voll(e)).map(e=>[e,Math.hypot(e.x-p.x,e.z-p.z)]).sort((a,b)=>a[1]-b[1]).slice(0,12);for(const[e]of L)o.push([e.x,e.z,e.art==='stein'?'#b9c0c4':e.art==='harz'?'#e39a3a':'#a5cf6a',''])}return o}
 // ---------- Blaetter ----------
 blatt(n){if(n==='faehig')this.faehigBlatt();else if(n==='sippe')this.sippeBlatt();else if(n==='feuer')this.feuerBlatt();else if(n==='setzen')this.setzBlatt();else if(n==='schlafen')this.schlafBlatt()}
 preis(k){return Object.entries(k).map(([a,n])=>`<b class="${this.D.hab(a)>=n?'':'fehlt'}" title="${ding(a)}">${n}${bild(a)}</b>`).join('')}
 feuerBlatt(){const{D}=this;$('#feuer .vorrat').innerHTML=['fleisch','fell',...SACHEN.filter(a=>D.hab(a)>0),...GEMACHT.filter(a=>D.hab(a)>0)].map(a=>`<span>${bild(a)}<b>${D.hab(a)}</b> ${ding(a)}</span>`).join('');$('#feuer .waren').innerHTML=REZEPT.map(r=>{const[n,x]=t('rezept.'+r.id);return`<button class="ware" data-koche="${r.id}" ${D.kann(r.k)?'':'disabled'}>${bild(r.i)}<span><strong>${n}</strong><small>${x}</small></span><span class="preis">${this.preis(r.k)}</span></button>`}).join('')}
 setzBlatt(){const{D}=this,L=PFLANZEN.filter(a=>ANBAU[a]&&D.hab(a)>0);$('#setzen .waren').innerHTML=L.map(a=>`<button class="ware" data-setz="${a}">${bild(a)}<span><strong>${ding(a)}</strong><small>${t('blatt.hast',D.hab(a))}</small></span></button>`).join('')||`<p>${t('blatt.nichts')}</p>`}
 schlafBlatt(){$('#schlafen nav').innerHTML=['morgen','abend','drei'].map(w=>`<button data-schlaf="${w}">${t('blatt.'+w)}</button>`).join('')+`<button data-tu="menue">${t('zurueck')}</button>`}
 sippeBlatt(){const{D,v}=this,nah=this.an&&this.fern()<22,es=this.essbar(),T_=D.tage;
  $('#sippe .leute').innerHTML=LEUTE.map(n=>{const a=D.aktiv(n),[na,ro]=t('leute.'+n);return`<div><strong>${na}</strong> <small>${ro}</small><p>${a?D.fertig(a)?`<b>✓</b> ${this.kurz(a)}`:`${this.kurz(a)} <b>${this.zahlen(a)}</b>`:t('blatt.keine')}</p></div>`}).join('');
  $('#sippe .lage').innerHTML=`<h3 class="${T_<1?'boese':''}">${t('reicht',zahl(T_,1))}</h3><div class="strich"><i style="transform:scaleX(${kl(v.vorrat/60,0,1)})"></i></div><button class="knopf" data-ablegen="1" ${nah&&es.length?'':'disabled'}>${t('blatt.ablegen')}</button><h3>${t('stufe')[v.stufe]}</h3><div class="strich"><i style="transform:scaleX(${kl(D.fort,0,1)})"></i></div>${v.stufe<3?`<small>${t('blatt.wachsen')}</small>`:''}`;
  const L=['fleisch','fell','knochen',...SACHEN,...GEMACHT];$('#sippe .beutel').innerHTML=L.map(a=>`<span class="${D.hab(a)?'':'leer'}">${bild(a)}<b>${D.hab(a)}</b>${ding(a)}</span>`).join('')}
 faehigBlatt(){const v=this.v,b=brauche(v.rang);$('#faehig .punkte').innerHTML=`<p class="gross">${t('blatt.punkte',v.punkte)}</p><div><div class="strich"><i style="transform:scaleX(${kl(v.xp/b,0,1)})"></i></div><small>${t('blatt.naechster')}${dopp()}${Math.floor(v.xp)}/${b}</small></div>`;
  $('#faehig .aeste').innerHTML=AESTE.map(a=>`<section class="ast"><h3>${bild(a.i)}${t('ast.'+a.id)}</h3><div>${a.L.map(k=>{const l=lage(v,k.id),[n,x]=t('knoten.'+k.id),w=l==='hat'?t('blatt.gelernt'):l==='zu'?t('blatt.zuerst',t('knoten.'+k.v)[0]):l==='frei'?`${t('blatt.lernen')} (${k.p})`:t('blatt.kostet',k.p);return`<button class="kn ${l}" data-lerne="${k.id}" ${l==='frei'?'':'aria-disabled="true"'}><i class="ring">${bild(k.i)}</i><strong>${n}</strong><small>${x}</small><em>${w}</em></button>`}).join('')}</div></section>`).join('')}
 // Klick auf einen Knopf in den neuen Blaettern; true, wenn er hierher gehoert
 klick(b){const d=b.dataset,{S,G,D}=this;if(d.wahl!==undefined){this.waehle(+d.wahl);return true}
  if(d.lerne){if(lerne(this.v,d.lerne)){S.ton.spiel('aufstieg',.8);G.ausruesten();this.sichern();this.faehigBlatt();$(`[data-lerne=${d.lerne}]`)?.focus({preventScroll:true})}return true}
  if(d.koche){const r=D.koche(d.koche);if(r){S.ton.spiel('braten',.8);const l=r.v?`+${r.v} ${t('blatt.vorrat')}`:Object.entries(r.g).map(([a,n])=>`+${n+(a==='salbe'&&this.v.koennen.kraut?1:0)} ${ding(a)}`).join(' ');G.melde(l,'gut');this.pruefe();this.sichern();this.feuerBlatt();$(`[data-koche=${d.koche}]`)?.focus({preventScroll:true})}return true}
  if(d.setz){G.weiter();this.pflanze(d.setz);return true}
  if(d.schlaf){this.schlafe(d.schlaf);return true}
  if(d.ablegen){const m=D.liefere(this.essbar());if(m){S.ton.spiel('fund',.6);G.melde(t('antwort.essen',m,zahl(D.tage,1)),'gut')}this.sichern();this.sippeBlatt();return true}
  return false}
}
const _p=new V;
