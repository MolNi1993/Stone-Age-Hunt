// Jagden des Jagdmeisters (V16): dreizehn Jagden der Kampagne auf die Tiere aus V15, in der lebenden Welt, jede mit eigener Lage.
// In jedem Kapitel gehoert hoechstens eine fest dazu (kapitel.js, kapitel2.js: Schritt mit wild), die anderen bietet der Jagdmeister nebenbei an, an der Oase Ibba und Arvo.
// Stand in st.kapitel.wild: {jetzt, s: Nummer des Schritts, z:{} Zaehler des Schritts, O:{} Orte, tot:{Jagd:Tag}}. Orte und Zaehler sind reine Zahlen, die Tiere werden nach dem Laden neu gestellt.
import {T} from './kern.js';import {WERTE} from './arten.js';import {V5} from './anschluss.js';import {Wesen} from './ki.js';import {Uferwild,stelleBei} from './uferwild.js';import {eigen} from './legenden2.js';
import {Funde} from './schauplatz.js';import {WUESTE} from './wueste.js';import {WEIT,drinnen} from './modus.js';import {taugt} from './jagdtrupp.js';import {ansehen} from './rang.js';import {MODELL,SCHLINGE} from './fallenform.js';
const PI=Math.PI,hyp=Math.hypot,V=T.Vector3,kl=T.MathUtils.clamp,zf=(a,b)=>a+Math.random()*(b-a),R1=x=>Math.round(x*10)/10;
const DA=165,FORT=340,OASE=[-2766,-350],TEICH=[-2790,-390];
let C=null,an=false,fu=null,nebel=0,blende=false;
const J=()=>C.J,S=()=>C.S,W=()=>C.W,D=()=>C.D,t=(k,...a)=>C.t('jagd16.'+k,...a),nah=q=>hyp(q[0]-J().p.x,q[1]-J().p.z);
export const stand=k=>{if(!k)return null;const w=k.wild??={jetzt:null,s:0,z:{},O:{},tot:{}};w.tot??={};w.z??={};w.O??={};if(w.jetzt&&!JAGD[w.jetzt])w.jetzt=null;return w};
const wild=()=>stand(C.st.kapitel),/* waehrend der Kampagne und nach ihrem Ende, nie im Mehrspieler */darf=()=>{const k=C.st.kapitel;return an&&!!k&&!k.aus&&!(C.S.mit>0)&&!C.S.gast&&(C.Kap.aktiv()||k.n>(WEIT?13:8))};

// ---------- Orte ----------
// Von vielen Stellen im Ring r0..r1 um (cx,cz) die mit dem hoechsten Wert. Nie im Wasser, nie bei anderen Lagern, nie am Hang
function suche(cx,cz,r0,r1,wert,o={}){const w=W(),grenze=w.weit?1e9:640;let b=null,bw=-1e9;
 for(let i=0;i<150;i++){const a=Math.random()*2*PI,r=zf(r0,r1),p=S().platz(cx+Math.sin(a)*r,cz+Math.cos(a)*r,o.frei??14,{wald:o.wald??.6});if(!p)continue;const[x,z]=p,d=hyp(x-cx,z-cz);
  if(Math.abs(x)>grenze||Math.abs(z)>grenze||d<r0*.8||d>r1*1.2||w.hw(x,z)<.5||w.normale(x,z).y<(o.flach??.88)||(w.plaetze||[]).some(q=>q.id!=='clan'&&hyp(q.x-x,q.z-z)<95)||o.sand&&x>WUESTE.ab-250)continue;const n=wert(x,z);if(n>bw){bw=n;b=[R1(x),R1(z)]}}
 return b}
const wald=(x,z)=>W().maske(x,z,0)||0,rau=(x,z,r=14)=>{const h=W().hoehe(x,z);let m=0;for(let i=0;i<8;i++)m=Math.max(m,Math.abs(W().hoehe(x+Math.sin(i*.785)*r,z+Math.cos(i*.785)*r)-h));return m};
// freie Bahn von (x,z) in Richtung a: trocken, ohne Kanten
const bahn=(x,z,a,l)=>{let h=W().hoehe(x,z);for(let s=6;s<=l;s+=6){const X=x+Math.sin(a)*s,Z=z+Math.cos(a)*s,n=W().hoehe(X,Z);if(W().hw(X,Z)<.3||Math.abs(n-h)>2.6)return false;h=n}return true};
const lager=()=>W().lager.slice(0,2),ringum=(...a)=>suche(...lager(),...a),sand=(r0,r1,wert,o)=>suche(...OASE,r0,r1,wert,{sand:1,...o});

// ---------- Tiere ----------
const unsre=art=>S().tiere.filter(w=>w.j16&&(!art||w.art===art)&&!w.tot&&!w.weg);
function stell(art,n,[x,z],o={}){const h=S().herde(art,n,x,z,{weit:o.weit||1});h.j16=1;for(const w of h.L){w.j16=1;o.je?.(w,h.L.indexOf(w))}return h.L}
function raeume(art){for(const w of unsre(art))C.Lb.raus(w);for(const h of[...S().herden])if(h.j16&&(!art||h.art===art)&&!h.L.some(w=>!w.weg))C.Lb.ohne(h)}
// ein Verhalten vor das eigene setzen; tu gibt true zurueck, wenn das Tier selbst entscheiden soll
function vor(w,tu){const n=WERTE[w.art].verhalten,alt=w[n].bind(w);w[n]=(dt,d)=>{if(tu(dt,d)){alt(dt,d)}}}
const REGT=/angriff|sprung|flucht|schlag|drohen|ducken|aufrecht/;
// geht ruhig zu einem Punkt und frisst oder trinkt dort t Sekunden lang, bis etwas es stoert
function geh(w,x,z,o={}){let da=0;vor(w,(dt,d)=>{/* wer still sitzt, verraet sich kaum */if(d>7&&!w.wund&&hyp(J().v.x,J().v.z)<.4)w.alarm=Math.min(w.alarm,(o.mut||.55)*.6);if(w.frei16||w.wund||w.leben<w.max||w.alarm>(o.mut||.55)||REGT.test(w.zu)){w.frei16=1;return true}
 w.o.blick=null;if(hyp(x-w.p.x,z-w.p.z)>(o.r||1.2)){w.setz('wandern');w.zt=Math.min(w.zt,1);w.o.fressen=0;(w.ziel??=new V).set(x,0,z);w.vz=w.w.v[o.v||0]*(o.k||1)}
 else{w.vz=0;w.ziel=null;w.setz('grasen');w.kt=99;w.o.fressen=1;w.da16=1;if((da+=dt)>(o.t||18))w.frei16=1}return false})}
// Platz hinter dem Ruecken des Spielers, m Meter weg
function hinten(m,x=J().p.x,z=J().p.z){for(let i=0;i<24;i++){const a=J().yaw+(i%2?1:-1)*(i>>1)*.13,X=x+Math.sin(a)*m,Z=z+Math.cos(a)*m;if(W().hw(X,Z)>.3&&W().normale(X,Z).y>.75)return[X,Z]}return[x+Math.sin(J().yaw)*m,z+Math.cos(J().yaw)*m]}
const vonDort=(q,m)=>{/* von der Seite, die dem Spieler gegenueberliegt */const a=Math.atan2(q[0]-J().p.x,q[1]-J().p.z);for(let i=0;i<20;i++){const b=a+(i%2?1:-1)*(i>>1)*.16,x=q[0]+Math.sin(b)*m,z=q[1]+Math.cos(b)*m;if(W().hw(x,z)>.3&&W().normale(x,z).y>.75)return[x,z]}return[q[0]+Math.sin(a)*m,q[1]+Math.cos(a)*m]};

// ---------- Schrittarten ----------
// ort(q): wohin es geht; zahl(q): [ist,soll]; ok(q): erfuellt; selten(q), schritt(q,dt), suche(q,p), start(q), weg(q)
const hin=(id,o,r)=>({id,ort:o,ok:q=>nah(o(q))<r&&!drinnen(J().p)});
// Tiere erlegen: M {Art:Anzahl}. stelle(q,[x,z]) setzt sie hin, sobald der Spieler nahe genug ist; sind alle weit fort, kommen sie wieder
const summe=o=>Object.values(o).reduce((a,b)=>a+b,0);
const jagd=(id,M,o,stelle,x={})=>({id,M,ort:q=>nah(o(q))>50?o(q):null,zahl:q=>[Object.keys(M).reduce((a,k)=>a+Math.min(M[k],q.z.t?.[k]||0),0),summe(M)],ok:q=>Object.keys(M).every(k=>(q.z.t?.[k]||0)>=M[k]),
 selten(q){const p=o(q),d=nah(p),L=unsre();if(d>FORT&&L.length){raeume();return}if(d>DA)return;const fehlt=Object.keys(M).filter(k=>(q.z.t?.[k]||0)<M[k]&&!L.some(w=>w.art===k&&hyp(w.p.x-J().p.x,w.p.z-J().p.z)<230));if(!fehlt.length){q.z.leer=0;return}
  if(L.length||q.z.war){q.z.leer=(q.z.leer||0)+.5;if(q.z.leer<(x.pause||20))return}q.z.leer=0;q.z.war=1;for(const k of fehlt)raeume(k);stelle(q,d<75?vonDort(p,95):p,fehlt)},...x});
// Fundstellen: drei Dinge, die etwas verraten
const faehrte=(id,L,dinge)=>({id,ort:q=>L(q)[q.z.i||0],zahl:q=>[q.z.i||0,dinge.length],ok:q=>(q.z.i||0)>=dinge.length,
 selten(q){const P=L(q),d=Math.min(...P.map(nah));if(!fu.stand&&d<230){const A=P.map((p,i)=>({x:p[0],z:p[1],...dinge[i]}));fu.lege(A);fu.spuren(A,Math.max(0,(q.z.i||0)-1))}else if(fu.stand&&d>300)fu.weg()},
 suche(q,p){const i=q.z.i||0,a=L(q)[i];if(!a||hyp(a[0]-p.x,a[1]-p.z)>2.7)return null;return{art:'spur',rang:9,text:C.t('v10.kap.ansehen'),halten:.5,tu(){q.z.i=i+1;S().ton.spiel('fund',.5);C.karte(t(q.jetzt+'.titel'),t(q.jetzt+'.spur')[i],6500);D().ep(6);C.Lb.G.ziel?.();C.sichern()}}},weg(){fu.weg()}});
// bis zu einer Stunde warten: Blende, die Zeit vergeht
const stunde=()=>S().Uhr.stunde,nachts=()=>stunde()>=20.6||stunde()<3.5,frueh=()=>stunde()>=4.6&&stunde()<8.5;
async function bis(h){if(blende)return;blende=true;try{C.Lb.schluss(1);await C.schwarz(true,700);let n=(h-stunde()+24)%24;n=Math.max(.1,Math.min(n,C.Lb.horn?.(n)??n));C.Lb.vergeh(n);V5.alle('erwacht');S().K.lumNeu=true;C.sichern()}finally{await C.schwarz(false,900);blende=false}}
const warte=(id,o,h,ok,r=6)=>({id,ort:o,ok,suche:(q,p)=>hyp(o(q)[0]-p.x,o(q)[1]-p.z)>r||blende?null:{art:'warten',rang:9,text:t('tun.'+(h>12?'nacht':'morgen')),halten:1,tu:()=>bis(h)}});
const mit=()=>S().Si.L.filter(P=>P.folge&&!P.d.tot).length+(S().gefolge||[]).filter(w=>!w.tot&&!w.kind).length,kannMit=()=>S().Si.L.some(P=>taugt(P.d,C.v5()));

const beute=q=>q.O.b||q.O.a;
// drei Schlingen aus fallenform.js: die ersten sind ausgeloest, die letzte steht noch gespannt
let werk=[];
const abbau=()=>{if(!werk.length)return;for(const m of werk)m.weg();werk=[];W().kahl('jagd16',[])};
function reihe(L){const d=Math.min(...L.map(nah));if(werk.length){if(d>300)abbau();return}if(d>230)return;werk=L.map((p,i)=>{const m=new MODELL.schlinge(S().K,W(),{art:'schlinge',x:p[0],z:p[1],yaw:i*1.3+.4,saat:31+i});if(i<L.length-1){m.k=SCHLINGE.frei;m.lage('zu')}return m});W().kahl('jagd16',L.map(p=>[p[0],p[1],.7]));S().K.fernNeu=true}
const mitReihe=s=>({...s,selten(q){s.selten?.(q);reihe(q.O.L)}});

// ---------- Die Jagden ----------
// kap: ab diesem Kapitel; von: wer sie anbietet; weit: nur im Weiten Land; ort(): Orte suchen, null: hier geht es gerade nicht
export const JAGD={
 // Steinboecke fliehen immer nach oben: wer von unten und mit dem Wind im Ruecken kommt, sieht sie nur von hinten
 grat:{kap:2,von:'jagd',lohn:{fell:1,knochen:2},ort(){const y=W().hoehe(...lager()),a=ringum(330,620,(x,z)=>Math.min(18,W().hoehe(x,z)-y)*.7+Math.min(12,rau(x,z,18))*1.6-wald(x,z)*4,{flach:.72,wald:.5});return a&&{a}},
  S:[hin('hin',q=>q.O.a,120),jagd('jagd',{steinbock:1},q=>q.O.a,(q,p)=>stell('steinbock',4,p,{weit:.8,je:w=>eigen(w,'grat')}))]},
 // Zwei Diebe an derselben Fallenreihe: erst der Vielfrass, spaeter der Luchs. Wer zu nah an der letzten Schlinge steht, wartet umsonst
 dieb:{kap:3,von:'jagd',lohn:{fell:3},ort(){for(let n=0;n<8;n++){const m=ringum(110,240,(x,z)=>-Math.abs(wald(x,z)-.6)*10,{wald:.9});if(!m)return null;for(let i=0;i<12;i++){const a=i*.52,L=[-1,0,1].map(k=>S().platz(m[0]+Math.sin(a)*k*25,m[1]+Math.cos(a)*k*25,5,{wald:.9}).slice(0,2).map(R1));if(L.every(p=>W().hw(...p)>.4)&&hyp(L[0][0]-L[1][0],L[0][1]-L[1][1])>14&&hyp(L[2][0]-L[1][0],L[2][1]-L[1][1])>14)return{L}}}return null},
  S:[mitReihe(faehrte('schlingen',q=>q.O.L,[{ding:'fell',spur:[5,.075]},{ding:'knochen',spur:[5,.075]},{ding:'streifen'}])),
   {id:'wache',M:{vielfrass:1,luchs:1},selten(q){const o=q.O.L[2];if(!fu.stand&&nah(o)<200)fu.lege([{x:o[0],z:o[1],ding:'streifen'}]);reihe(q.O.L)},weg(){fu.weg()},ort:q=>q.O.L[2],zahl:q=>[Math.min(1,q.z.t?.vielfrass||0)+Math.min(1,q.z.t?.luchs||0),2],ok:q=>q.z.t?.vielfrass>0&&q.z.t?.luchs>0,
    schritt(q,dt){const o=q.O.L[2],d=nah(o),L=unsre();if(d>FORT){if(L.length)raeume();return}for(const w of L)if(hyp(w.p.x-J().p.x,w.p.z-J().p.z)>210)C.Lb.raus(w);if(L.length)return;if(d<8||d>50||drinnen(J().p)){return}
     q.z.w=(q.z.w||0)+dt*(J().hock>.5?1.6:1);if(q.z.w<15)return;q.z.w=-6;const art=q.z.t?.vielfrass?'luchs':'vielfrass',[w]=stell(art,1,vonDort(o,58));geh(w,...o,{t:26,v:art==='luchs'?0:1,k:art==='luchs'?1.9:1,mut:.8});C.meldung(t('dieb.kommt'),'',4500)}}]},
 // Im Dickicht sieht man die Rotte erst, wenn sie einen hoert. Der Keiler kommt zweimal
 dickicht:{kap:4,von:'jagd',lohn:{fleisch:4,fell:2},ort(){const a=ringum(150,330,(x,z)=>wald(x,z)*10+wald(x+14,z)*4+wald(x,z+14)*4+wald(x-14,z)*4,{wald:1,frei:8});return a&&{a}},
  S:[{id:'mit',zahl:()=>[Math.min(1,mit()),1],ok:()=>mit()>=1||!kannMit()},hin('hin',q=>q.O.a,90),jagd('jagd',{wildschwein:2},q=>q.O.a,(q,p)=>stell('wildschwein',5,p,{je(w,i){if(!i){w.gr=1.12;w.T.g.scale.setScalar(1.12);eigen(w,'narbe')}}}))]},
 // Die Leute treiben, der Spieler steht. Die Herde kommt in vollem Lauf vorbei
 staub:{kap:5,von:'jagd',lohn:{fleisch:3,fell:2},ort(){for(let n=0;n<14;n++){const a=ringum(150,380,(x,z)=>-wald(x,z)*6-rau(x,z)*1.2+Math.random()*2,{wald:.3});if(!a)return null;for(let i=0;i<16;i++){const w=i*PI/8;if(bahn(...a,w,120)&&bahn(...a,w+PI,90))return{a,w:R1(w)}}}return null},
  S:[hin('hin',q=>q.O.a,9),{id:'treiben',M:{saiga:2},ort:q=>nah(q.O.a)>16?q.O.a:null,zahl:q=>[Math.min(2,q.z.t?.saiga||0),2],ok:q=>q.z.t?.saiga>=2,
   schritt(q,dt){const o=q.O.a,L=unsre();for(const w of L)if(w.vorbei16)C.Lb.raus(w);if(L.length||nah(o)>18)return;q.z.w=(q.z.w??0)+dt;if(q.z.w<4)return;q.z.w=-20;const s=Math.sin(q.O.w),c=Math.cos(q.O.w),p=[o[0]+s*112,o[1]+c*112];
    if(q.z.n)C.meldung(t('staub.nochmal'),'',4500);q.z.n=(q.z.n||0)+1;S().ton.spiel('kriegsruf_viele',.7,new V(p[0]+s*20,W().hoehe(...p)+1.5,p[1]+c*20),1.1);
    stell('saiga',9,p,{weit:.7,je(w,i){const seite=(i%2?1:-1)*zf(5,17);w.yaw=w.zy=q.O.w+PI;vor(w,()=>{const x=w.p.x-o[0],z=w.p.z-o[1],l=x*s+z*c,b=x*c-z*s;if(l<-95){w.vorbei16=1;return false}w.setz('flucht');w.o.fressen=0;w.o.blick=null;w.alarm=1.2;w.vz=w.w.v[2]*(.80+.03*(i%4));const k=kl((seite-b)*.05,-.6,.6);(w.ziel??=new V).set(w.p.x-s*24+c*k*24,0,w.p.z-c*24-s*k*24);return false});eigen(w,'staub')}})}}]},
 // Moschusochsen im Ring, Woelfe ringsum. Erst wenn die Woelfe fort sind, tritt der Alte heraus
 ring:{kap:6,von:'jagd',lohn:{fell:4,fleisch:4,knochen:2},ort(){const a=ringum(170,380,(x,z)=>-wald(x,z)*8-rau(x,z)+Math.random()*2,{wald:.3});return a&&{a}},
  S:[hin('hin',q=>q.O.a,110),{id:'woelfe',ort:q=>nah(q.O.a)>40?q.O.a:null,zahl:q=>[q.z.g?kl(3-unsre('wolf').length,0,3):0,3],ok:q=>q.z.g&&!unsre('wolf').length,
   selten(q){const o=q.O.a,d=nah(o);if(d>FORT){raeume();q.z.g=0;return}/* wer vertrieben ist, kommt nicht wieder */for(const w of unsre('wolf'))if(w.los16&&hyp(w.p.x-o[0],w.p.z-o[1])>75)C.Lb.raus(w);if(q.z.g||d>DA)return;raeume();q.z.g=1;
    stell('moschus',6,o,{weit:.35,je(w,i){const a=i*PI/3,x=o[0]+Math.sin(a)*3.1,z=o[1]+Math.cos(a)*3.1;if(!i){w.alt16=1;w.gr=1.14;w.T.g.scale.setScalar(1.14)}
     vor(w,()=>{if(w.wund||w.leben<w.max||!unsre('wolf').length)return true;w.o.fressen=0;w.o.blick=null;if(hyp(x-w.p.x,z-w.p.z)>.7){w.setz('wandern');w.zt=0;(w.ziel??=new V).set(x,0,z);w.vz=w.w.v[0]*1.3}else{w.setz('schauen');w.zt=0;w.vz=0;w.ziel=null;w.zy=a;w.o.droh=.6}return false})}});
    stell('wolf',3,vonDort(o,22),{je(w,i){let a=Math.atan2(w.p.x-o[0],w.p.z-o[1])+i*2.1;vor(w,(dt,e)=>{if(w.los16||e<27||w.wund||w.leben<w.max){if(!w.los16){w.los16=1;for(const x of unsre('wolf'))x.los16=1;w.alarm=1.3}return true}a+=dt*.16;w.o.fressen=0;w.setz('wandern');w.zt=0;(w.ziel??=new V).set(o[0]+Math.sin(a)*13,0,o[1]+Math.cos(a)*13);w.vz=w.w.v[1]*.8;return false})}})}},
   jagd('alter',{moschus:1},q=>q.O.a,(q,p)=>stell('moschus',5,p,{weit:.6}))]},
 // Dichter Nebel, ein Bulle, der sofort annimmt, und Felsen, hinter die man springen kann
 nebel:{kap:7,von:'jagd',lohn:{fleisch:7,fell:2,knochen:3},ort(){const a=ringum(170,400,(x,z)=>{let n=0;W().felsNah?.(x,z,26,()=>{n++});return Math.min(n,7)*1.2-wald(x,z)*5},{wald:.5});return a&&{a}},
  S:[hin('hin',q=>q.O.a,130),jagd('bulle',{auerochse:1},q=>q.O.a,(q,p)=>stell('auerochse',4,p,{weit:1.4,je(w,i){if(i)return;w.gr=1.1;w.T.g.scale.setScalar(1.1);w.w={...w.w,wut:.95};w.bulle16=1;/* er hoert, wer geht, und nimmt sofort an */vor(w,(dt,d)=>{if(!w.hoert16&&!w.wund&&(d<19||d<40&&!(J().hock>.5)&&hyp(J().v.x,J().v.z)>1)){w.hoert16=1;w.alarm=1.5;w.setz('drohen')}return true})}}),{nebel:1})]},
 // Der Koeder liegt vorn, die Katze kommt von hinten
 lauerer:{kap:8,von:'jagd',lohn:{fell:4,knochen:3},ort(){const a=ringum(150,330,(x,z)=>-Math.abs(wald(x,z)-.4)*8-rau(x,z)*.5,{wald:.7});return a&&{a}},
  S:[{id:'koeder',kosten:{fleisch:2},ort:q=>q.O.a,ok:q=>!!q.z.da,suche(q,p){if(hyp(q.O.a[0]-p.x,q.O.a[1]-p.z)>3||!D().kann({fleisch:2}))return null;return{art:'koeder',rang:9,text:t('tun.koeder'),halten:1.2,tu(){if(!D().zahle({fleisch:2}))return;S().ton.spiel('pfluecken0',.5);q.z.da=1}}}},
   {id:'warten',M:{saebel:1},ort:q=>nah(q.O.a)>42?q.O.a:null,zahl:q=>[Math.min(1,q.z.t?.saebel||0),1],ok:q=>q.z.t?.saebel>0,
    selten(q){const o=q.O.a;if(!fu.stand&&nah(o)<200)fu.lege([{x:o[0],z:o[1],ding:'streifen'}])},
    schritt(q,dt){const d=nah(q.O.a),L=unsre();if(d>FORT){if(L.length)raeume();return}for(const w of L){const e=hyp(w.p.x-J().p.x,w.p.z-J().p.z);if(e>220)C.Lb.raus(w);else if(e<24&&!q.z.atem&&!REGT.test(w.zu)){q.z.atem=1;C.meldung(t('lauerer.atem'),'boese',4000);S().ton.tier('saebel','droh',w.p)}}
     if(L.length||d<7||d>48||drinnen(J().p))return;q.z.w=(q.z.w||0)+dt*(J().hock>.5?1.5:1);if(q.z.w<24)return;q.z.w=-10;q.z.atem=0;const[w]=stell('saebel',1,hinten(54));w.yaw=w.zy=Math.atan2(J().p.x-w.p.x,J().p.z-w.p.z);w.merk=J().p.clone();w.alarm=.95},weg(){fu.weg()}}]},
 // Biber und Otter an derselben Uferstelle. Der erste Laut, und beide sind unter Wasser
 ufer:{kap:11,von:'jagd',weit:1,lohn:{fell:4},ort(){const[x,z]=lager(),o=stelleBei(x,z,90,900)||stelleBei(x,z,60,1500);return o&&{a:[R1(o.x),R1(o.z)]}},
  S:[hin('hin',q=>q.O.a,70),jagd('jagd',{biber:1,otter:1},q=>q.O.a,(q,p,fehlt)=>{const o=stelleBei(...q.O.a,0,60,1);if(!o)return;for(const art of fehlt)for(let i=0;i<2;i++){const h=S().herde(art,0,o.x,o.z),w=new Uferwild(S(),art,o.x+zf(-3,3),o.z+zf(-3,3),o.a+PI,h,o);w.j16=h.j16=1;S().tiere.push(w);if(!h.L.includes(w))h.L.push(w)}},{pause:35})]},
 // Nach dem Krokodil trauen sich die anderen wieder ans Wasser
 wasserloch:{kap:13,von:'ibba',weit:1,lohn:{fleisch:5,fell:2},ort(){const w=W(),a0=Math.atan2(TEICH[0]-OASE[0],TEICH[1]-OASE[1]);for(let i=0;i<30;i++){const a=a0+(i%2?1:-1)*(i>>1)*.1;for(let r=6;r<60;r+=1){const x=TEICH[0]+Math.sin(a)*r,z=TEICH[1]+Math.cos(a)*r;if(w.hw(x,z)>.25){const b=a+.95,A=[x+Math.sin(b)*26,z+Math.cos(b)*26],K=[x+Math.sin(a-.25)*92,z+Math.cos(a-.25)*92];if(w.hw(...A)<.5||w.hw(...K)<.5)break;return{a:A.map(R1),u:[R1(x),R1(z)],k:K.map(R1)}}}}return null},
  S:[hin('hin',q=>q.O.a,8),warte('ansitz',q=>q.O.a,5,frueh,9),jagd('jagd',{gazelle:1,wildesel:1},q=>q.O.a,(q,p,fehlt)=>{for(const art of fehlt)stell(art,art==='gazelle'?5:3,[q.O.k[0]+zf(-8,8),q.O.k[1]+zf(-8,8)],{je:w=>geh(w,q.O.u[0]+zf(-6,6),q.O.u[1]+zf(-6,6),{r:1.6,t:60,mut:.75})})},{pause:30})]},
 // zu Fuss holt sie niemand ein
 beine:{kap:13,von:'arvo',weit:1,lohn:{schmuck:1,fleisch:5},ort(){const a=sand(220,430,(x,z)=>-rau(x,z)+Math.random(),{wald:.3});return a&&{a}},S:[hin('hin',q=>q.O.a,140),jagd('jagd',{strauss:1},q=>q.O.a,(q,p)=>stell('strauss',4,p,{weit:1.4}))]},
 // Dung, eine Mulde, abgefressene Straeucher: die Faehrte laeuft ueber die Duenen, unterwegs steht der Sturm auf
 gang:{kap:13,von:'arvo',weit:1,lohn:{fell:4,fleisch:6},ort(){for(let n=0;n<10;n++){const e=sand(420,620,()=>Math.random());if(!e)return null;const L=[.3,.62,1].map((k,i)=>S().platz(OASE[0]+(e[0]-OASE[0])*k+(i-1)*14,OASE[1]+(e[1]-OASE[1])*k,8,{wald:.6}).slice(0,2).map(R1));if(L.every(p=>W().hw(...p)>.5&&p[0]<WUESTE.ab-250))return{L}}return null},
  S:[faehrte('faehrte',q=>q.O.L,[{ding:'dung',spur:[6,.17,1.1]},{ding:'fell',spur:[6,.17,1.1]},{ding:'dung'}]),jagd('jagd',{kamel:1},q=>q.O.L[2],(q,p)=>stell('kamel',3,vonDort(q.O.L[2],80)),{sturm:1})]},
 // Die eigene Beute eine Nacht lang halten
 nacht:{kap:13,von:'ibba',weit:1,lohn:{fell:3,knochen:4},ort(){const a=sand(130,260,(x,z)=>-rau(x,z)*2,{wald:.3});return a&&{a}},
  S:[hin('hin',q=>q.O.a,130),jagd('beute',{gazelle:1},q=>q.O.a,(q,p)=>stell('gazelle',6,p),{erlegt(q,w){q.O.b=[R1(w.p.x),R1(w.p.z)]}}),warte('abend',beute,21.5,nachts,7),
   {id:'halten',ort:q=>nah(beute(q))>14?beute(q):null,zahl:q=>[Math.min(3,q.z.n||0),3],ok:q=>q.z.n>=3,
    schritt(q,dt){const o=beute(q),L=unsre('hyaene'),z=q.z;if(nah(o)>FORT){if(L.length)raeume();z.los=0;return}if(!glut)feuer(o);if(!fu.stand)fu.lege([{x:o[0]+1.9,z:o[1]+1.4,ding:'holz'}]);
     if(L.length){for(const w of L){const e=hyp(w.p.x-o[0],w.p.z-o[1]);if(hyp(w.p.x-J().p.x,w.p.z-J().p.z)>170)C.Lb.raus(w);else if(e<2.6&&w.da16&&!REGT.test(w.zu))z.f=(z.f||0)+dt/18}
      if(z.f>.5&&!z.warn){z.warn=1;C.meldung(t('nacht.frisst'),'boese',4500)}if(z.f>=1){raeume();Object.assign(z,{n:0,f:0,warn:0,los:0,w:-12});C.meldung(t('nacht.verloren'),'boese',6000)}return}
     if(z.los){z.los=0;z.n=(z.n||0)+1;z.w=-9;if(z.n>=3)return}if(nah(o)>40)return;z.w=(z.w||0)+dt;if(z.w<5)return;z.w=0;z.los=1;const m=[2,2,3][z.n||0],P=z.n%2?hinten(56,...o):vonDort(o,56);S().ton.tier('hyaene','heul',new V(P[0],W().hoehe(...P)+1,P[1]));
     stell('hyaene',m,P,{weit:.6,je:w=>geh(w,o[0]+zf(-.7,.7),o[1]+zf(-.7,.7),{v:1,r:1.5,t:90,mut:1.15})})},weg(){feuer(null);fu.weg()}},
   warte('morgen',beute,5.6,frueh,8),
   {id:'geier',ort:beute,ok:q=>q.z.g&&nah(beute(q))<5,selten(q){if(q.z.g||nah(beute(q))>120)return;q.z.g=1;const[x,z]=beute(q);if(S().Kl?.gruppe)S().Kl.gruppe('geier',new V(x,W().hoehe(x,z),z),6,4)}}]},
 // Der Fuchs weiss, wo sie sitzen: er jagt sie selbst
 gift:{kap:13,von:'ibba',weit:1,lohn:{salbe:3},ort(){/* weit genug vom Gras der Oase, sonst sieht man den kleinen Fuchs nicht */const a=sand(130,250,(x,z)=>-rau(x,z)*2+Math.min(150,hyp(x-TEICH[0],z-TEICH[1]))*.2,{wald:.4});if(!a)return null;const L=[],w=Math.atan2(a[0]-OASE[0],a[1]-OASE[1]);let p=a;for(const[d,b]of[[38,.5],[40,-.4]]){p=S().platz(p[0]+Math.sin(w+b)*d,p[1]+Math.cos(w+b)*d,5,{wald:.5}).slice(0,2).map(R1);L.push(p)}return{a,L}},
  S:[hin('hin',q=>q.O.a,12),warte('abend',q=>q.O.a,21.5,nachts,14),
   {id:'fuchs',ort:q=>{const w=unsre('wfuchs')[0];return w?[w.p.x,w.p.z]:q.O.a},ok:q=>!!q.z.da||q.z.t?.wfuchs>0,M:{wfuchs:0},
    selten(q){const w=unsre('wfuchs')[0];if(w){if(hyp(w.p.x-J().p.x,w.p.z-J().p.z)>120)C.Lb.raus(w);return}if(nah(q.O.a)>70)return;let i=0;const P=[q.O.L[0],q.O.L[1]],a=q.O.a,b=Math.atan2(P[0][0]-a[0],P[0][1]-a[1]),[x]=stell('wfuchs',1,[a[0]+Math.sin(b)*11,a[1]+Math.cos(b)*11],{weit:.1});S().ton.tier('wfuchs','ruhe',x.p);
     vor(x,(dt,d)=>{if(x.wund||x.leben<x.max||i>=P.length)return true;const p=P[i];x.alarm=.2;x.o.fressen=0;if(hyp(p[0]-x.p.x,p[1]-x.p.z)<2.2){if(d<13){i++;if(i>=P.length){q.z.da=1;x.alarm=1.2}}x.vz=0;x.ziel=null;x.setz('schauen');x.zt=0;x.o.blick=x.blickzu(J().p);return false}
      if(d>15){x.vz=0;x.ziel=null;x.setz('schauen');x.zt=0;x.o.blick=x.blickzu(J().p);return false}x.o.blick=null;x.setz('wandern');x.zt=0;(x.ziel??=new V).set(p[0],0,p[1]);x.vz=x.w.v[1]*(d<6?1.1:.75);return false})}},
   {id:'holen',ort:q=>q.O.L[q.z.v?1:0],zahl:q=>[(q.z.v||0)+(q.z.k||0),2],ok:q=>q.z.v&&q.z.k,
    selten(q){const K=S().Kl;if(!K?.gruppe)return;for(const[art,f,i]of[['viper','v',0],['skorpion','k',1]]){if(q.z[f])continue;const p=q.O.L[i];let g=K.G.find(g=>g.j16===art);if(!g){if(nah(p)<90)K.gruppe(art,new V(p[0],W().hoehe(...p),p[1]),art==='viper'?1:3,.8,{j16:art});continue}if(g.L.some(b=>b.zu==='tot')){q.z[f]=1;g.j16=0;S().ton.spiel('fund',.6);C.meldung(t('gift.'+art),'gut',5000);C.Lb.G.ziel?.();C.sichern()}}}}]}};
const PFLICHT={2:'grat',3:'dieb',4:'dickicht',5:'staub',6:'ring',7:'nebel',13:['wasserloch','gift']};export {PFLICHT};
// kleines Feuer neben der Beute, nur fuer diese eine Nacht
let glut=null;
function feuer(o){if(glut){W().feuer=W().feuer.filter(q=>q!==glut.q);S().P.sys=S().P.sys.filter(s=>s.st!==glut.f);glut=null;W().neu=true}if(!o)return;const x=o[0]+1.9,z=o[1]+1.4,y=W().hoehe(x,z),q={x,y:y+.5,z,k:.9,an:true};W().feuer.push(q);glut={q,f:S().P.feuer(x,y+.1,z,.8)};W().neu=true}

// ---------- Ablauf ----------
const jetzt=()=>{const q=darf()&&wild();return q&&q.jetzt?JAGD[q.jetzt].S[q.s]||null:null};
const pflicht=id=>C.Kap?.jetzt?.wild===id;
export const erledigt=id=>!!wild()?.tot[id];
// was P gerade anbieten kann; die Jagd, die zum Kapitel gehoert, laeuft ueber kapitel.js
export const offen=von=>{const k=C.st.kapitel,q=wild();return Object.keys(JAGD).filter(id=>{const g=JAGD[id];return(g.von===von||von==='jagd'&&k.n>13)&&!q.tot[id]&&q.jetzt!==id&&k.n>=g.kap&&(!g.weit||WEIT)&&![].concat(PFLICHT[k.n]||[]).includes(id)})};
export const laeuft=id=>wild()?.jetzt===id;
export function beginne(id){const q=wild();if(!q)return false;lass(1);raeume();fu.weg();abbau();feuer(null);let O=null;for(let i=0;i<4&&!O;i++)O=JAGD[id].ort();if(!O){C.meldung(t('nirgends'),'',5000);return false}Object.assign(q,{jetzt:id,s:0,z:{},O});JAGD[id].S[0].start?.(q);C.S.ton.spiel('fund',.5);C.Lb.G.ziel?.();C.sichern();return true}
function lass(still){const q=wild();if(!q?.jetzt)return;JAGD[q.jetzt].S[q.s]?.weg?.(q);raeume();fu.weg();abbau();nebel=0;sturm(0);Object.assign(q,{jetzt:null,s:0,z:{},O:{}});if(!still)C.sichern()}
function weiter(){const q=wild(),g=JAGD[q.jetzt];g.S[q.s].weg?.(q);q.s++;q.z={};nebel=0;sturm(0);if(q.s>=g.S.length){fertig();return}g.S[q.s].start?.(q);C.S.ton.spiel('fund',.45);C.Lb.G.ziel?.();C.sichern()}
function fertig(){const q=wild(),id=q.jetzt,g=JAGD[id],v=C.v5();q.tot[id]=C.S.Uhr.tag;Object.assign(q,{jetzt:null,s:0,z:{},O:{}});for(const w of unsre()){w.j16=0;w.frei16=1}for(const h of S().herden)h.j16=0;fu.weg();abbau();
 for(const a in g.lohn)D().gib(a,g.lohn[a]);D().ep(25);const n=ansehen(v,'auftrag');if(n)V5.ruf('ansehen',n,'auftrag');C.S.ton.spiel('erfolg',.8);
 C.karte(t(id+'.titel'),`${C.satz(t(id+'.da'))}<br><span class="klein">${Object.entries(g.lohn).map(([a,n])=>`+${n} ${C.Fr?.ware?C.Fr.ware(a):C.t('ding.'+a)}`).join(' &nbsp; ')}</span>`,8000);C.Lb.G.ziel?.();C.sichern()}
let stuermt=0;
function sturm(k){const H=V5.teile.find(x=>x.name==='durst');if(k>0){stuermt=k;H?.setz5(H.durst5(),k)}else if(stuermt){stuermt=0;H?.setz5(H.durst5(),null)}}
export function zielText(){const q=wild(),s=jetzt();if(!s)return'';let x=t(q.jetzt+'.ziel.'+s.id);if(s.kosten&&!D().kann(s.kosten)){const[[a,n]]=Object.entries(s.kosten);return`${x} <b>${Math.min(n,D().hab(a))}/${n}</b>`}const z=s.zahl?.(q);return z?`${x} <b>${z[0]}/${z[1]}</b>`:x}
// Gespraech: zwei Seiten, dann Ja oder Nein
export function biete(P,L){if(!darf())return;const von=P.d.id==='k_ibba'?'ibba':P.d.id==='k_arvo'?'arvo':!P.fremd&&C.Kap.wer('jagd')===P?'jagd':null;if(!von)return;const O=offen(von);if(!O.length)return;const q=wild(),Lb=C.Lb;q.zeig=(q.zeig||0)%O.length;
 const seite=i=>{const id=O[i%O.length],A=t(id+'.auftrag');Lb.seite(A[0],[{t:C.t('v10.kap.weiter'),f:()=>Lb.seite(A[1],[{t:t('ja'),f:()=>{Lb.schluss();beginne(id)}},...O.length>1?[{t:t('andere'),f:()=>{q.zeig=(i+1)%O.length;seite(i+1)}}]:[],{t:t('nein'),f:()=>Lb.schluss()}])}])};
 L.push({t:t('frage'),f:()=>seite(q.zeig)})}

export const jagden16={name:'jagden16',suchRang:9,test:{JAGD,beginne,lass,weiter,fertig,unsre,wild,jetzt,raeume,get nebel(){return nebel}},biete,erledigt,laeuft,beginne,offen,zielText,PFLICHT,
 bereit(ctx){C=ctx;ctx.J16=this;fu=new Funde(ctx)},
 auf(){an=true;nebel=0},ab(){an=false;fu?.weg();abbau();feuer(null);sturm(0);nebel=0;if(S().Uhr)S().Uhr.nebel16=0},
 leere(){fu?.weg();abbau();feuer(null);nebel=0},
 // die Tiere sind nach einem Ortswechsel fort: der Schritt beginnt mit dem, was schon gezaehlt ist
 erwacht(){},
 schritt(dt){const U_=S().Uhr;if(U_){const n=U_.nebel16||0;if(n!==nebel)U_.nebel16=n+kl(nebel-n,-dt*.10,dt*.14)}if(!an)return;const s=jetzt();if(!s){if(nebel)nebel=0;return}if(!drinnen(J().p))s.schritt?.(wild(),dt)},
 selten(){if(!an)return;const s=jetzt(),q=wild();if(!s){/* Geschichte ruht oder Mehrspieler: alles wegraeumen */if(!darf()&&(fu?.stand||werk.length||glut||unsre().length)){fu.weg();abbau();feuer(null);sturm(0);raeume()}return}if(C.Lb.rede||blende||J().leben<=0)return;if(!drinnen(J().p))s.selten?.(q);if(s.nebel)nebel=nah(q.O.a)<240?.97:0;if(s.sturm)sturm(nah(q.O.L[2])<420?.82:0);if(jetzt()===s&&s.ok?.(q))weiter()},
 suche(p){const s=!drinnen(p)&&!blende&&jetzt();return s&&s.suche?.(wild(),p)||null},
 wahl(P,L){if(!P.fremd)biete(P,L)},
 ziele(){const s=jetzt();if(!s)return[];const q=wild(),p=pflicht(q.jetzt);return[{text:`${p?'':t(q.jetzt+'.titel')+': '}${zielText()}`,art:p?'kapitel':'',...p?{kapitel:1}:{}}]},
 marken(){const s=jetzt(),q=wild(),o=s?.ort?.(q);return o&&!drinnen(J().p)?[{x:o[0],z:o[1],zeichen:'ziel',farbe:pflicht(q.jetzt)?'#ffb84d':'#e9c46a',text:String(Math.round(nah(o)))}]:[]},
 hoert:{erlegt(e){const s=jetzt(),q=wild();if(!s?.M||!e.w||!(e.art in s.M))return;if(!e.w.j16&&(!s.ort?.(q)||hyp(e.w.p.x-s.ort(q)[0],e.w.p.z-s.ort(q)[1])>260))return;(q.z.t??={})[e.art]=(q.z.t[e.art]||0)+1;s.erlegt?.(q,e.w);C.Lb.G.ziel?.();C.sichern()}}};
