// Nahkampf des Spielers (V8): ausweichen, decken, parieren, Keule und Steinaxt, Schild, Bola. Teil am Verteiler (anschluss.js).
// jaeger.js ruft: J.decke(an), J.weich(vx,vz), J.wehr(n,art,von), J.schlagAn(), J.schlagAb(), J.wirfBola(), J.nah.waffen(...), J.nah.zeig()
// Gegner rufen J.bedroht(huelle,in_), wenn sie gegen den Spieler ausholen, und fragen J.wehrte(huelle), ob ihr Treffer abgewehrt ist.
//
// Zustand am Jaeger: deckt (Deckung oben), dk 0..1 (Bild dazu), holt 0..1 (schwerer Hieb), hieb (laufender Schlag), aus (Ausweichen, Rest in s),
// gefecht (ein Gegner ist nah genug, dass Springen zum Ausweichen wird)
import {T} from './kern.js';import {V5} from './anschluss.js';import {artVon} from './haut.js';import {WERTE} from './arten.js';import {Glied} from './tier.js';
import {teil,keulenForm,beilForm,schildForm,bolaForm,v3} from './form.js';import {geschont} from './personen.js';import {KOSTET,KNAPP,SCHILDE,traegt,zustand,nutze,splittert,schildNetz} from './schildzust.js';import {dolchForm} from './waffenform.js';
const V=T.Vector3,kl=T.MathUtils.clamp,mi=(a,b,t)=>a+(b-a)*t,ss=T.MathUtils.smoothstep,zf=(a,b)=>a+Math.random()*(b-a);
const dw=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),tx=(k,...a)=>C.t('v8.kampf.'+k,...a);

// weite m, schaden, wucht, kraft Ausdauer je Schlag, halt Anteil, den die Deckung abhaelt
export const NAH={
 speer:{weite:3.3,schaden:46,wucht:.8,kraft:9,halt:.62},
 fackel:{weite:2.6,schaden:9,wucht:.4,kraft:0,halt:.35},
 keule:{weite:2.45,schaden:33,wucht:1.1,kraft:8,halt:.66,schwer:{schaden:62,wucht:2.0,kraft:20}},
 axt:{weite:2.35,schaden:39,wucht:.8,kraft:8,halt:.56,schwer:{schaden:74,wucht:1.4,kraft:18}},
 // schnell und leise; wer nichts ahnt, den trifft er dreifach (hinterhalt)
 dolch:{weite:1.95,schaden:23,wucht:.3,kraft:4,halt:.34,leise:1,schwer:{schaden:44,wucht:.5,kraft:11}}};
export const HINTERHALT=3;
// ahnt nichts: Wild, das nicht wachsam ist, Menschen von hinten ausserhalb eines Kampfes
export const ahnungslos=(w,J)=>w.herde?(w.alarm||0)<.32&&!/angriff|sprung|flucht|flieh/.test(w.zu):!w.K?.art&&J.hock>.4&&Math.abs(dw(w.yaw??0,Math.atan2(w.p.x-J.p.x,w.p.z-J.p.z)))<1.1;
// Zeitfenster der Parade und Unverwundbarkeit beim Ausweichen je Schwierigkeit
const FENSTER=[.30,.24,.20],FREI=[.34,.30,.27];
const AUS={dauer:.34,tempo:8.2,kraft:15,pause:.62},HOLT=.55,TAUMEL=1.25,OFFEN=1.5;

// Haltungen im Raum der Kamera: Zeit, Ort x y z, Drehung x y z (YXZ). Schaft nach oben, Schneide nach vorn
const RUHE=[.29,-.37,-.55,-.42,.16,-.20],HOCH=[.25,.10,-.36,.92,-.10,-.16],DECK=[.12,-.20,-.46,-.22,.25,1.12],DECKS=[.30,-.22,-.44,.30,-.15,-.42];
export const HIEB={
 rechts:{dauer:.56,wirkt:.19,F:[[0,...RUHE],[.10,.36,-.08,-.40,.50,-.35,-.60],[.19,.08,-.12,-.60,-1.00,.35,.55],[.31,-.18,-.36,-.46,-1.50,.60,1.10],[.56,...RUHE]]},
 links:{dauer:.58,wirkt:.20,F:[[0,...RUHE],[.11,-.14,-.10,-.42,.30,.75,.95],[.20,.08,-.13,-.60,-1.05,.05,-.10],[.32,.36,-.34,-.44,-1.45,-.50,-.95],[.58,...RUHE]]},
 schwer:{dauer:.78,wirkt:.15,F:[[0,...HOCH],[.15,.05,-.14,-.62,-1.25,.08,.08],[.27,.02,-.46,-.50,-1.80,.10,.12],[.42,.03,-.44,-.48,-1.60,.10,.10],[.78,...RUHE]]}};
function lage(F,t){let i=0;while(i<F.length-2&&t>=F[i+1][0])i++;const a=F[i],b=F[i+1],u=ss(t,a[0],b[0]);return[1,2,3,4,5,6].map(j=>mi(a[j],b[j],u))}
const misch=(a,b,u)=>a.map((x,i)=>mi(x,b[i],u));
// Dolch: Klinge nach vorn, Faust an der Huefte; A Stich, B quer, C von oben
const RUHED=[.27,-.30,-.46,-1.18,.14,-.10],HOCHD=[.24,.10,-.34,-.35,-.05,-.10],DECKD=[.10,-.16,-.44,-.95,.55,.85];
Object.assign(HIEB,{
 dolchA:{dauer:.36,wirkt:.11,F:[[0,...RUHED],[.05,.30,-.30,-.34,-1.36,.06,0],[.11,.06,-.15,-.80,-1.52,.20,.06],[.19,.05,-.18,-.74,-1.52,.20,.10],[.36,...RUHED]]},
 dolchB:{dauer:.40,wirkt:.13,F:[[0,...RUHED],[.07,-.10,-.14,-.42,-1.10,.62,.90],[.13,.08,-.15,-.66,-1.36,.05,.10],[.23,.35,-.28,-.48,-1.42,-.50,-.60],[.40,...RUHED]]},
 dolchC:{dauer:.56,wirkt:.13,F:[[0,...HOCHD],[.13,.04,-.16,-.70,-1.86,.06,.05],[.25,.02,-.30,-.62,-2.05,.08,.08],[.56,...RUHED]]}});
const ELL=v3(.40,-.60,-.10),ELLS=v3(-.42,-.62,-.05);

let C=null,J=null,el=null,D=[],bolas=[],gefT=0,warDeck=-9,ausB=-9,ruhT=0,wort=null;
const grad=()=>C.ein.grad??1,hat=k=>!!C.st.kauf[k];

export const nahkampf={name:'nahkampf',
 bereit(ctx){
  C=ctx;J=C.J;const j=J;
  Object.assign(j,{nah:this,deckt:0,dk:0,holt:0,hieb:null,aus:0,gefecht:false,kipp:0,offenT:0,abw:null,nahW:'keule',
   decke:an=>this.decke(an),weich:(x,z)=>this.weich(x,z),wehr:(n,a,v)=>this.wehr(n,a,v),bedroht:(o,s)=>this.bedroht(o,s),
   wehrte:v=>!!j.abw&&j.abw.von===v&&j.t-j.abw.t<.06,schlagAn:()=>this.schlagAn(),schlagAb:()=>this.schlagAb(),wirfBola:()=>this.wirf()});
  // Waffen in der Hand: wie bei der Fackel steht der Schaft auf y
  const G=()=>{const g=new T.Group;j.wurzel.add(g);g.visible=false;return g},dreh=f=>{const m=teil(f,j.mat,0);m.rotation.x=Math.PI/2;return m};
  this.g={keule:G(),axt:G(),dolch:G(),bola:G()};this.g.dolch.add(dreh(dolchForm()));this.g.keule.add(dreh(keulenForm()));this.g.axt.add(dreh(beilForm()));
  this.h={};for(const k of['keule','axt','dolch','bola']){const h=this.h[k]=new Glied(j.K,'faust',-1);this.g[k].add(h.o)}
  this.bG={hang:teil(bolaForm(1),j.mat,0),kreis:teil(bolaForm(0),j.mat,0)};this.bG.kreis.visible=false;this.g.bola.add(this.bG.hang,this.bG.kreis);
  this.bolaGeo=bolaForm(0).geo();this.bolaUm=bolaForm(2).geo();
  this.gL=G();this.gL.add(this.sN=teil(schildForm(),j.mat,0));this.sN.geometry=schildNetz(1);this.hL=new Glied(j.K,'faust',1);this.hL.o.position.set(0,0,.055);this.hL.o.rotation.set(0,0,Math.PI/2);this.gL.add(this.hL.o);
  el=document.createElement('div');el.id='wehr';el.innerHTML='<s></s><s></s><i></i><i></i><i></i><b></b>';document.querySelector('#kreuz').append(el);
  this.bogen=[...el.querySelectorAll('i')];wort=el.querySelector('b')},
 auf(){this.leere();gefT=0},
 ab(){this.leere()},
 leere(){D=[];for(const b of bolas)b.m.parent?.remove(b.m);bolas=[];if(!J)return;Object.assign(J,{deckt:0,dk:0,holt:0,hieb:null,aus:0,gefecht:false,kipp:0,abw:null});if(el)el.className='';for(const e of this.bogen||[])e.style.opacity=0},
 // ---------- Waffen waehlen ----------
 hat,get habe(){return['keule','axt','dolch'].filter(hat)},
 // Taste 4: Keule oder Axt, noch einmal wechselt
 nimmHand(){
  const L=this.habe,a=J.wneu||J.waffe;if(!L.length){this.fehlt();return}
  const i=L.indexOf(a);J.nahW=i>=0?L[(i+1)%L.length]:L.includes(J.nahW)?J.nahW:L[0];J.nimm(J.nahW)},
 bola(){if(!hat('bola'))this.fehlt();else J.nimm('bola')},
 fehlt(){if(J.t-(this.fT??-9)<4)return;this.fT=J.t;C.meldung(tx('fehlt'))},
 // Reihenfolge beim Blaettern mit Mausrad und Gamepad
 get liste(){const L=['bogen',...(J.hw?.habe||['speer']),'fackel',...this.habe,...hat('bola')?['bola']:[]];return J.nur?L.filter(w=>J.nur.includes(w)):L},
 get schild(){return J.waffe==='keule'||J.waffe==='axt'||J.waffe==='dolch'?traegt(C.st):''},
 zeig(){
  const s=J.schw,w=J.waffe,an=J.an&&!s;for(const k in this.g)this.g[k].visible=an&&w===k;
  this.gL.visible=!!(an&&this.schild)/* three.js blendet nur bei einem echten false aus, '' genuegt nicht */},
 // der Schild hat etwas abbekommen: n siehe KOSTET. Zerbricht er, bleibt die Waffe in der Hand
 schaden(n){
  n*=J.werte.pflege||1;const S=C.S,art=this.schild,a=zustand(C.st,art),z=nutze(C.st,n,art),p=J.auge(new V).addScaledVector(J.richtung(),.6);
  if(!z){splittert(S,p,true);J.schuettel=Math.max(J.schuettel,.55);for(const m of this.pf||[])this.gL.remove(m);this.pf=[];this.zeig();this.sag('schildWeg','boese');C.meldung(tx('schildWeg2'),'boese');/* nur hier gleich sichern, nicht bei jedem Hieb: das Schreiben kostet Zeit */C.sichern()}
  else{if(a>=KNAPP&&z<KNAPP)C.meldung(tx('schildKnapp'),'boese');if((a>.66)!==(z>.66)||(a>.33)!==(z>.33))splittert(S,p,false)}},
 // ein Langschild macht langsamer
 get last(){const s=C&&this.schild;return s?SCHILDE[s].geh:1},
 get schildZ(){return zustand(C.st,this.schild||'schild')},
 verberge(){for(const k in this.g)this.g[k].visible=false;this.gL.visible=false},
 // ---------- Ausweichen ----------
 // liefert true, wenn aus dem Sprung ein Ausweichen wird. vx, vz: Richtung aus Sicht des Spielers (z nach hinten)
 weich(vx,vz){
  if(!J.gefecht||!J.boden||J.aus>0||J.t-ausB<AUS.pause||J.kraft<AUS.kraft*.7*(J.werte.aus||1)||J.leben<=0||J.lahm>.6)return false;
  if(vz<-.3&&Math.abs(vx)<.45)return false;
  let l=Math.hypot(vx,vz);if(l<.2){vx=0;vz=1;l=1}vx/=l;vz/=l;
  const s=Math.sin(J.yaw),c=Math.cos(J.yaw);
  J.ausR=[vx*c+vz*s,-vx*s+vz*c];J.ausQ=vx;J.aus=AUS.dauer;C.S.La?.tuch(.5);J.ausT=J.t;ausB=J.t;J.taste.hock=0;J.ziel=0;J.holt=0;J.kraft=Math.max(0,J.kraft-AUS.kraft*(J.werte.aus||1));
  C.S.ton.spiel('sprung',.5);C.S.ton.spiel('schwung',.28,undefined,1.25);if(J.grund()!=='wasser')J.P.staub(J.p.x,J.p.y,J.p.z,.55);J.lande=.35;return true},
 // Tempo des Spielers beim Ausweichen (jaeger.js), null: laeuft normal
 schub(){if(!(J.aus>0)){if(this.vorT>0&&J.boden){const o=this.vorZ,x=o.p.x-J.p.x,z=o.p.z-J.p.z,d=Math.hypot(x,z);if(d>1.45&&!o.tot){const k=Math.min(4.6,(d-1.35)/Math.max(.05,this.vorT))/d;return[x*k,z*k]}}return null}const k=AUS.tempo*ss(J.aus,0,AUS.dauer*.55);return[J.ausR[0]*k,J.ausR[1]*k]},
 // ---------- Decken und parieren ----------
 decke(an){
  if(an){if(J.deckt||J.t<(J.bruchT||0)||J.leben<=0)return;J.deckt=1;J.holt=0;J.ziel=0;J.zoom=0;J.deckAb=J.t;/* wer nur schnell tippt, trifft das Fenster seltener */J.fenster=FENSTER[grad()]*(J.werte.fenster||1)*(J.t-warDeck<.45?.45:1);C.S.ton.spiel('schwung',.16,undefined,1.5)}
  else if(J.deckt){J.deckt=0;warDeck=J.t}},
 // ein Treffer auf den Spieler: was davon durchkommt
 wehr(n,art,von){
  const a=artVon(art);if(!a||!von?.p||J.reitet)return n;
  const x=von.p.x-J.p.x,z=von.p.z-J.p.z,d=Math.hypot(x,z),fern=a==='stich'&&d>3.8;
  if(J.aus>0&&J.t-J.ausT<FREI[grad()]&&!fern){this.merk('aus',von);this.sag('ausgewichen');J.kraft=Math.min(100,J.kraft+8);this.zeitlupe(.45,.26);C.S.ton.spiel('schwung',.7,von.p,.8);return 0}
  const S=C.S,mit=this.schild,W=NAH[J.waffe]||NAH.fackel,seit=Math.abs(dw(J.yaw,Math.atan2(-x,-z)));
  // der Langschild faengt Geschosse von vorn auch ab, wenn man ihn nur traegt
  if(seit>1.15||!J.deckt&&!(fern&&mit&&seit<SCHILDE[mit].vorn&&!J.hieb))return n;
  if(fern){
   if(!mit)return n;
   S.ton.spiel(mit==='schild'?'schild_geflecht':'schild',.8);S.ton.spiel('treffer_holz',.7);J.kraft=Math.max(0,J.kraft-5);J.schuettel=Math.max(J.schuettel,.35);this.stoss=1;this.merk('deckung',von);if(art==='pfeil')this.steckt();this.schaden(art==='pfeil'?KOSTET.pfeil:KOSTET.speer);return 0}
  // Mammut, Nashorn, Wisent, der Saebelzahntiger im Sprung, der Griff des Krokodils: dagegen haelt keine Deckung
  if(WERTE[von.art]?.verhalten==='wehrhaft'||WERTE[von.art]?.lauert&&/sprung|packen/.test(von.zu)){J.deckt=0;J.bruchT=J.t+.8;this.sag('zuGross','boese');if(mit)this.schaden(KOSTET.riese);return n*.85}
  if(J.t-J.deckAb<=J.fenster){this.parade(von,mit);return 0}
  const halt=Math.min(.92,W.halt+(mit?SCHILDE[mit].halt:0)),ab=n*halt;J.kraft-=(ab*(mit?.75:1.05)+3)*(J.werte.stand||1);this.stoss=1;
  S.ton.spiel(mit==='schild'?'schild_geflecht':'schild',.75,undefined,zf(.94,1.06));J.schuettel=Math.max(J.schuettel,.3);if(mit)this.schaden(Math.max(KOSTET.hiebMin,ab*KOSTET.hieb));
  if(J.kraft<=0){J.kraft=0;J.ersch=1;J.deckt=0;J.bruchT=J.t+1.1;J.lahm=Math.max(J.lahm||0,.9);this.sag('gebrochen','boese');S.ton.spiel('schaft_bricht',.5);return n*.75}
  this.merk('deckung',von);el.classList.remove('traf');void el.offsetWidth;el.classList.add('traf');return n*(1-halt)},
 parade(von,mit){
  const S=C.S,p=J.auge(new V).addScaledVector(J.richtung(),.7);
  this.merk('parade',von);this.stoss=1.4;J.kraft=Math.min(100,J.kraft+14);J.schuettel=Math.max(J.schuettel,.42);this.zeitlupe(.30,.20);
  S.ton.spiel('schild',1,undefined,mit?.9:1.12);S.ton.spiel('treffer_holz',.8,undefined,1.3);S.P.spaene(p,7);if(mit)this.schaden(KOSTET.parade);
  el.classList.remove('pariert');void el.offsetWidth;el.classList.add('pariert');this.sag('pariert','gut');V5.ruf('parade',{von});
  if(von.kopf?.taumelt)von.kopf.taumelt(TAUMEL);
  else if(von.herde){
   // ein Raubtier prallt zurueck und verliert den Mut
   von.offen=J.t+TAUMEL+.3;von.v=0;const d=new V(von.p.x-J.p.x,0,von.p.z-J.p.z).normalize();von.T.ruck(d,1.3,true);von.zwei=1;
   if(von.herde.mut!==undefined)von.herde.mut-=.12;S.ton.tier?.(von.art,von.art==='wolf'?'knurr':'droh',von.p)}},
 merk(art,von){J.abw={art,von,t:J.t}},
 zeitlupe(k,s){const S=C.S;if(S.zeitlupe>s)return;S.tempoZiel=k;S.zeitlupe=s},
 sag(k,art=''){document.querySelector('#zone')?.classList.remove('an');/* beide stehen am selben Platz: das Neuere gilt */wort.textContent=tx(k);wort.className=art;void wort.offsetWidth;wort.classList.add('an')},
 // ein Pfeil bleibt im Schild stecken, hoechstens vier
 steckt(){
  const m=teil(J.Ge.pf,J.mat,0);m.scale.setScalar(.8);m.position.set(zf(-.16,.16),zf(-.16,.16),-.52);m.rotation.set(zf(-.2,.2),Math.PI+zf(-.2,.2),0);this.gL.add(m);
  (this.pf??=[]).push(m);if(this.pf.length>4)this.gL.remove(this.pf.shift())},
 // ---------- Keule und Axt ----------
 // druecken holt aus, kurz antippen schlaegt leicht, halten schwer
 schlagAn(){if(J.hieb&&J.hieb.t<J.hieb.H.dauer*.5){J.vorm=1;return}J.vorm=0;J.ausholen=1;J.holtAb=J.t},
 schlagAb(){
  if(J.vorm){J.vorm=0;J.nachSchlag=1;return}
  if(!J.ausholen)return;J.ausholen=0;const schwer=J.holt>=.95;J.holt=0;this.schlage(schwer)},
 schlage(schwer){
  const W=NAH[J.waffe],q=schwer?W.schwer:W;if(!W||J.hieb&&J.hieb.t<J.hieb.H.dauer*.55)return;
  if(J.kraft<q.kraft*.6){this.sag('ausser','boese');return}
  const l=J.letzterHieb,um=!schwer&&l&&J.t-l.t<.95&&l.art==='rechts';
  J.hieb={H:HIEB[J.waffe==='dolch'?schwer?'dolchC':um?'dolchB':'dolchA':schwer?'schwer':um?'links':'rechts'],t:0,schwer,tat:0,halt:0,von:J.nahLage?.slice()};J.letzterHieb={t:J.t,art:schwer?'schwer':um?'links':'rechts'};
  J.kraft-=q.kraft;J.krach=W.leise?.06:.4;if(W.leise){const t=C.S.ton;if(t.hat?.('dolch_hieb'))t.spiel('dolch_hieb',.7);else t.spiel('schwung',schwer?.4:.28,undefined,1.5)}else C.S.ton.spiel('schwung',schwer?.95:.65,undefined,(J.waffe==='axt'?1.08:.88)*(schwer?.85:1));
  // wer gegenuebersteht, sieht den Schlag kommen
  const o=this.vor(3.3);/* ein halber Schritt auf den Gegner zu */if(o){this.vorZ=o;this.vorT=.17}if(o?.kopf?.seitwaerts&&Math.random()<[.08,.16,.24][grad()]*(schwer?1.8:1))o.kopf.seitwaerts()},
 // der Gegner vor dem Spieler
 vor(r){let b=null,bd=r;const f=J.yaw;for(const w of C.S.kaempfer){if(w.partei==='clan'||w.tot||geschont(w))continue;const x=w.p.x-J.p.x,z=w.p.z-J.p.z,d=Math.hypot(x,z);if(d<bd&&Math.abs(dw(f,Math.atan2(-x,-z)))<.7){bd=d;b=w}}return b},
 // Bild und Zeit der Waffen in der Hand; ox, oy: Schwanken beim Gehen. aus jaeger.waffen
 waffen(dt,ox,oy){
  const w=J.waffe,deck=J.deckt&&J.nahw&&!J.hieb&&!(J.stoss>0)?1:0;J.dk+=(deck-J.dk)*(1-Math.exp(-dt*(deck?22:11)));
  this.stoss=Math.max(0,(this.stoss||0)-dt*5);const st=(this.stoss||0)**2,mit=this.schild;if(mit){const g=schildNetz(zustand(C.st,mit),mit);if(this.sN.geometry!==g){this.sN.geometry=g;this.sN.position.y=-SCHILDE[mit].tief}}
  if(J.ausholen){J.holt=Math.min(1,J.holt+dt/HOLT);if(J.holt>=1&&!J.holtVoll){J.holtVoll=1;C.S.ton.spiel('spannen',.35,undefined,.7)}}else J.holtVoll=0;
  const g=this.g[w];
  if(w==='keule'||w==='axt'||w==='dolch'){
   const dolch=w==='dolch';let L=dolch?RUHED:RUHE;const z=J.hieb;
   if(z){
    if(z.halt>0)z.halt-=dt;else z.t+=dt;
    L=lage(z.H.F,z.t);if(z.von&&z.t<.08)L=misch(z.von,L,z.t/.08);
    if(!z.tat&&z.t>=z.H.wirkt){z.tat=1;const r=J.beiStoss?.(w,z.schwer);if(r){z.halt=z.schwer?.085:.045;J.schuettel=Math.max(J.schuettel,z.schwer?.55:.3)}}
    if(z.t>=z.H.dauer){J.hieb=null;if(J.nachSchlag){J.nachSchlag=0;this.schlage(false)}else if(J.vorm){J.vorm=0;J.ausholen=1}}}
   else{L=misch(L,dolch?HOCHD:HOCH,ss(J.holt,.12,.75));if(J.holt>.95)L=L.map((x,i)=>x+Math.sin(J.t*31+i)*.004);L=misch(L,mit?DECKS:dolch?DECKD:DECK,J.dk)}
   J.nahLage=L;const lf=(J.lf||0)*(1-J.dk)*(J.hieb?0:1);
   g.position.set(L[0]+ox,L[1]+oy-lf*.05-st*.05,L[2]+st*.07);g.rotation.set(L[3]-lf*.35,L[4],L[5],'YXZ');this.h[w].ellbogen(g,ELL)}
  else if(w==='bola'){
   const a=ss(J.wurf,0,.35),n=J.nach;this.bG.hang.visible=J.mun.bola>0&&a<.4&&J.lade<.4;this.bG.kreis.visible=J.mun.bola>0&&a>=.4;
   this.bw=(this.bw||0)+dt*(6+15*J.wurf);this.bG.kreis.rotation.set(.30,-this.bw,-.16,'YXZ');this.bG.kreis.rotation.order='ZXY';this.bG.kreis.position.set(-.02,.13,-.02);this.bG.kreis.scale.setScalar(.62);this.bG.hang.rotation.set(Math.sin(J.gang*Math.PI)*.12*J.bew,0,Math.cos(J.gang*Math.PI)*.08*J.bew);
   g.position.set(mi(.25,.30,a)+ox-n*.10,mi(-.10,.05,a)+oy-n*.10+Math.sin(this.bw)*.012*a,mi(-.52,-.60,a)-n*.35);g.rotation.set(-n*.5,mi(.1,0,a),0,'YXZ');this.h.bola.ellbogen(g,ELL)}
  if(mit){const u=J.dk,z=J.hieb?1:0,sg=this.gL;sg.position.set(mi(-.42,-.15,u)-z*.05+ox*.8,mi(-.50,-.315,u)+oy*.9-st*.04,mi(-.56,-.55,u)+st*.10);sg.rotation.set(mi(-.35,-.14,u),mi(.62,.16,u),mi(.16,.03,u)+st*.05,'YXZ');this.hL.ellbogen(sg,ELLS)}},
 // ---------- Bola ----------
 wirf(){
  const z=J.wurf,o=J.auge(new V),d=J.zielr?.(o)||J.richtung();o.addScaledVector(d,.5);o.y+=.12;const v=mi(12,21,z);d.y+=Math.atan(9.81*10/(2*v*v));d.normalize();
  const m=teil(this.bolaGeo,J.mat,0,1);C.S.K.S.add(m);bolas.push({m,p:o,v:d.multiplyScalar(v).add(new V(J.v.x*.6,0,J.v.z*.6)),t:0,zu:'flug',w:0});
  J.mun.bola--;J.lade=.9;J.wurf=0;J.nach=1;J.kraft=Math.max(0,J.kraft-8);J.krach=.3;C.S.ton.spiel('schwung',.8,undefined,1.15)},
 fliege(b,dt){
  const S=C.S,W=S.W,a=b.p.clone();b.t+=dt;b.w+=dt*19;b.v.y-=9.81*dt;b.p.addScaledVector(b.v,dt);b.m.position.copy(b.p);b.m.rotation.set(.15,b.w,.1);
  // drei Seile sind breiter als ein Pfeil: mehrere Linien nebeneinander
  const q=new V(-b.v.z,0,b.v.x).normalize();let best=null;
  for(const w of[...S.tiere,...S.kaempfer.filter(w=>w.partei!=='clan'&&!geschont(w))]){
   if(w.tot||Math.hypot(w.p.x-b.p.x,w.p.z-b.p.z)>w.T.A.gr*(w.gr||1)+2.2)continue;
   for(const[x,y]of[[0,0],[.3,0],[-.3,0],[0,-.35],[.3,-.35],[-.3,-.35]]){const o=q.clone().multiplyScalar(x);o.y=y;const t=w.T.treffer(a.clone().add(o),b.p.clone().add(o));if(t&&(!best||t.t<best.t))best={...t,w}}
   // zwischen den Beinen hindurch gibt es nicht: dort verfangen sich die Seile
   if(!best&&w.herde){const G=w.T.A.gr*(w.gr||1),dx=b.p.x-a.x,dz=b.p.z-a.z,t=kl(((w.p.x-a.x)*dx+(w.p.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);if(Math.hypot(a.x+dx*t-w.p.x,a.z+dz*t-w.p.z)<.12+.2*G&&a.y+(b.p.y-a.y)*t-w.p.y<.55*G)best={t,w}}}
  if(best){this.fessle(b,best.w);return}
  const h=Math.max(W.hoehe(b.p.x,b.p.z),W.pegel||0);let baum=0;W.stamm(b.p.x,b.p.z,1.5,(x,z,r)=>{if(Math.hypot(b.p.x-x,b.p.z-z)<r+.25)baum=1});
  if(baum){b.v.x*=-.1;b.v.z*=-.1;b.v.y=Math.min(0,b.v.y)}
  if(b.p.y<h+.04){b.zu='liegt';b.t=0;b.p.y=h+.03;b.m.position.copy(b.p);b.m.rotation.set(0,b.w,0);S.ton.spiel('treffer_holz',.35,b.p,.8);if(W.hw(b.p.x,b.p.z)<-.1)b.nass=1}},
 fessle(b,w){
  const S=C.S,gr=w.T.A.gr*(w.gr||1),wild=!!w.herde;S.ton.spiel('schwung',.6,b.p,.7);S.ton.spiel('treffer_holz',.6,b.p,.9);
  w.meineT=(w.meineT||0)+1;
  if(wild&&gr>2.1){// zu gross: es stolpert nur und ist gereizt
   w.festT=Math.max(w.festT||0,.7);w.alarm=1.6;this.sag('zuGross2');b.zu='liegt';b.t=0;b.p.set(w.p.x,S.W.hoehe(w.p.x,w.p.z)+.03,w.p.z);b.m.position.copy(b.p);b.m.rotation.set(0,b.w,0);return}
  const dauer=wild?kl(9-gr*2.6,3.5,7.5):3.2;
  if(wild){w.festT=dauer;w.alarm=1.6;w.v*=.25;w.offen=J.t+dauer;w.T.ruck(b.v.clone().setY(0).normalize(),1.2,true)}
  else{w.stoss(b.v.x*.12,b.v.z*.12,3.4);w.kopf?.lass?.()}
  // die Seile liegen um die Vorderbeine
  b.m.geometry=this.bolaUm;b.zu='um';b.wer=w;b.t=0;b.bis=dauer;b.gr=gr;this.sag('gefesselt','gut');V5.ruf('gefesselt',{w})},
 bolaSchritt(dt){
  const S=C.S;
  for(const b of[...bolas]){
   if(b.zu==='flug')this.fliege(b,Math.min(dt,.03));
   else if(b.zu==='um'){
    const w=b.wer,p=w.p,g=b.gr;b.t+=dt;const y=w.herde?g*.22:.28,v=w.herde?g*.36:0,yaw=w.yaw;
    b.m.position.set(p.x+Math.sin(yaw)*v,p.y+(w.tot||w.st?.08:y),p.z+Math.cos(yaw)*v);b.m.rotation.set(0,yaw+Math.sin(b.t*11)*.08,0);b.m.scale.setScalar(w.herde?kl(g*.75,.7,1.5):1);
    if(w.herde&&!w.tot&&(b.ruT=(b.ruT??.3)-dt)<0){b.ruT=zf(.35,.8);w.T.ruck({x:Math.sin(yaw+zf(-1.5,1.5)),y:0,z:Math.cos(yaw+zf(-1.5,1.5))},.45,true)}
    if(b.t>b.bis||w.tot){b.zu='liegt';b.t=0;b.m.geometry=this.bolaGeo;b.m.scale.setScalar(1);b.p.set(p.x+Math.sin(yaw)*v,S.W.hoehe(p.x,p.z)+.03,p.z+Math.cos(yaw)*v);b.p.y=S.W.hoehe(b.p.x,b.p.z)+.03;b.m.position.copy(b.p);b.m.rotation.set(0,yaw,0)}}
   else{
    b.t+=dt;if(Math.hypot(b.p.x-J.p.x,b.p.z-J.p.z)<1.5&&Math.abs(b.p.y-J.p.y)<2&&J.mun.bola<J.max.bola&&b.t>.3){J.mun.bola++;S.ton.spiel('fund',.35);b.t=1e9}
    if(b.t>400){b.m.parent?.remove(b.m);bolas.splice(bolas.indexOf(b),1)}}}},
 // ---------- Gefahr erkennen und zeigen ----------
 bedroht(o,in_){D=D.filter(q=>q.o!==o);D.push({o,ab:J.t,bis:J.t+in_})},
 // je Bild, aus jaeger.schritt: gilt auch in den grossen Jagden
 takt(dt){
  if(!J||J.leben<=0){if(el)el.className='';J&&(J.deckt=0);return}
  const S=C.S;
  this.vorT=Math.max(0,(this.vorT||0)-dt);
  if(J.aus>0){J.aus=Math.max(0,J.aus-dt);J.kipp=-J.ausQ*.085*Math.sin(Math.PI*(1-J.aus/AUS.dauer))}else J.kipp*=Math.exp(-dt*12);
  // abgewehrt: das Tier hat den Spieler nicht gelaehmt
  if(J.abw&&J.t-J.abw.t<.1&&J.abw.von.herde)J.lahm=0;
  if(J.deckt&&(J.schw||J.reitet||!J.nahw||J.wneu))this.decke(false);
  if((J.schw||J.wneu)&&J.ausholen){J.ausholen=0;J.holt=0}
  this.bolaSchritt(dt);
  if((gefT-=dt)<0){gefT=.08;this.lage(S)}
  // Bogen um das Fadenkreuz: von dort kommt der naechste Treffer; hell, wenn die Parade jetzt sitzt
  D=D.filter(q=>q.bis>J.t-.08&&!q.o.tot&&q.o.K?.art!=='taumel');
  const L=D.concat(this.wild||[]).sort((a,b)=>a.bis-b.bis);
  for(let i=0;i<3;i++){const q=L[i],e=this.bogen[i];if(!q){if(e.style.opacity!=='0')e.style.opacity=0;continue}
   const w=dw(J.yaw,Math.atan2(-(q.o.p.x-J.p.x),-(q.o.p.z-J.p.z))),r=q.bis-J.t,jetzt=r<FENSTER[grad()]*.95&&r>-.04;
   e.style.opacity=kl(1.1-r*.9,.25,1);e.style.transform=`rotate(${-w}rad)`;e.classList.toggle('jetzt',jetzt&&!q.gross);e.classList.toggle('gross',!!q.gross)}
  const k=(J.deckt?'deckt ':'')+(J.t<(J.bruchT||0)?'bruch ':'')+(J.holt>.95?'voll ':'')+(el.classList.contains('pariert')?'pariert ':'')+(el.classList.contains('traf')?'traf':'');if(el.className!==k.trim())el.className=k.trim()},
 // ist jemand so nah, dass Springen Ausweichen heisst? Welche Tiere greifen gerade an?
 lage(S){
  let nah=false;this.wild=[];
  for(const h of S.kaempfer){if(h.partei==='clan'||h.tot||h.unten||geschont(h)||!h.kopf?.dabei)continue;const d=Math.hypot(h.p.x-J.p.x,h.p.z-J.p.z);if(d<4.5||d<8&&h.kopf.F===J){nah=true;break}}
  for(const w of S.tiere){if(w.tot||w.zahm||w.feind||!/angriff|sprung|schlag|kreisen|drohen|aufrecht|ducken|packen/.test(w.zu)||w.w.flosser&&w.zu==='ducken'&&!w.ruf/* ein getauchtes Krokodil verraet sich erst durch sein Grollen */)continue;const d=Math.hypot(w.p.x-J.p.x,w.p.z-J.p.z),r=w.w.reich||2;if(d>16)continue;if(d<11)nah=true;
   /* Saebelzahntiger: Ducken ist die Warnung, der Sprung selbst laesst sich nur noch ausweichen */if(w.w.lauert&&!w.w.flosser&&/ducken|sprung/.test(w.zu)){const in_=w.zu==='ducken'?Math.max(0,.62-w.zt)+.40:.40-w.zt;if(in_>-.1)this.wild.push({o:w,ab:J.t,bis:J.t+Math.max(0,in_),gross:true})}
   else if(/angriff|sprung|schlag/.test(w.zu)){const in_=w.zu==='schlag'?Math.max(0,.34-w.zt):Math.max(0,(d-r)/Math.max(3,w.v));if(in_<1.4)this.wild.push({o:w,ab:J.t,bis:J.t+in_,gross:w.w.verhalten==='wehrhaft'})}}
  J.gefecht=nah&&!J.schw&&!J.reitet;
  if(J.gefecht&&C.jagd()?.d.frei){C.tipp('v8aus',tx('tippAus'),{gilt:()=>J.gefecht,eilt:true});if(J.nahw)C.tipp('v8wehr',tx('tippWehr'),{gilt:()=>J.gefecht,eilt:true})}},
 hoert:{verletzt(){if(J)J.holt=0},treffer(e){if(e.ich)wort?.classList.remove('an')}},
 get fliegende(){return bolas}};
