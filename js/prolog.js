// Erste Schritte (V12), Teil am Verteiler (anschluss.js).
// Der Prolog: ein kurzer Morgen vor der Geschichte, eine eigene kleine Jagd {id:'prolog',lern:1} in spiel.js, in beiden Modi gleich.
//  Er fuehrt Schritt fuer Schritt: laufen, Instinkt, Faehrte, Wind, schleichen, schiessen, zerlegen, dann ein Wolf: Speer, ausweichen, parieren, zustossen.
//  Hier kann niemand sterben und nichts misslingen: Flieht die Herde, kommt eine neue, gehen die Pfeile aus, sind wieder welche da.
//  Gefragt wird einmal, vor dem allerersten Aufbruch (Blatt prologwahl); wiederholen geht unter Steuerung und im Blatt der Geschichte.
// Die ersten Ziele im Weiten Land: eine Zeile in der Zielanzeige, eins nach dem anderen, auch fuer alle, die gleich dort anfangen.
//  Stand v5.weg={d:{id:1},k:Karte gesehen,aus:1|fertig:1}. Was schon getan ist, zaehlt sofort.
import {U} from './kern.js';import {WEIT} from './modus.js';import {V5} from './anschluss.js';import {rolle} from './personen.js';import {GABEN,aus as ohneSegen} from './segen.js';import {STAEMME,ORTE} from './staemme.js';
import {zeigTipp,tippAus,tippFrei} from './anzeige.js';
const hyp=Math.hypot,dw=(a,b)=>{let d=(b-a)%(2*Math.PI);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;return d},kl=(x,a,b)=>Math.min(b,Math.max(a,x));
const $=s=>document.querySelector(s),tx=(k,...a)=>C.t('v12.prolog.'+k,...a);
let C=null,J=null,S=null,L=null;// L: der laufende Prolog, sonst null

// ---------- Ort ----------
// Ein Stueck offenes, flaches Land ohne Wasser nahe am Lager: [von, hin], in jeder Welt neu gesucht
const WEITE=118;
export function ort(W){
 const[lx,lz]=W.lager;let best=null;
 for(let i=0;i<24;i++)for(const r of[62,86])for(const q of[-.6,0,.6]){
  const a=i*Math.PI/12,ax=lx+Math.sin(a)*r,az=lz+Math.cos(a)*r,bx=ax+Math.sin(a+q)*WEITE,bz=az+Math.cos(a+q)*WEITE;let p=-Math.abs(q)*2,ok=true;
  // bis hinter die Herde, und zu beiden Seiten Platz fuer den Bogen gegen den Wind
  for(let k=0;k<=14&&ok;k++)for(const s of k<5?[0]:[0,-34,34]){
   const x=ax+(bx-ax)*k/12-Math.cos(a+q)*s,z=az+(bz-az)*k/12+Math.sin(a+q)*s,h=W.hw(x,z);
   if(h<.35){if(s===0||k<12&&h<-.8){ok=false;break}p-=3;continue}
   p-=Math.max(0,.95-W.normale(x,z).y)*(s?14:40);if(Math.abs(W.maske(x,z,0))>.35)p-=s?.6:1.6}
  if(ok&&(!best||p>best.p))best={p,von:[ax,az],hin:[bx,bz]}}
 return best||{von:[lx+60,lz-30],hin:[lx+60,lz-140]}}

// ---------- Schritte ----------
const lebt=h=>h.L.filter(w=>!w.tot),nah=q=>hyp(q.x-J.p.x,q.z-J.p.z);
// woher die Herde den Jaeger riecht: 1 der Wind traegt alles zu ihr, -1 er steht gegen ihn
const riecht=()=>{const m=L.h.mitte,d=nah(m)+.1,w=U.uWind.value;return((m.x-J.p.x)*w.x+(m.z-J.p.z)*w.y)/d/(hyp(w.x,w.y)||1)};
// der naechste Platz auf der richtigen Seite des Windes
function leeseite(){const m=L.h.mitte,w=U.uWind.value,a=Math.atan2(J.p.x-m.x,J.p.z-m.z),b=Math.atan2(w.x,w.y),d=dw(b,a),z=b+Math.sign(d||1)*Math.min(Math.abs(d),1.05),r=kl(nah(m),40,64);return{x:m.x+Math.sin(z)*r,z:m.z+Math.cos(z)*r}}
const wolf=()=>L.wolf?.L[0];
const SCHRITTE=[
 {id:'gehen',ok:()=>L.lief>7},
 {id:'instinkt',ok:()=>L.sah>1.4},
 {id:'faehrte',ort:()=>L.h.mitte,ok:()=>nah(L.h.mitte)<84},
 // der Wind dreht erst jetzt, und zwar immer so, dass man einen Bogen gehen muss
 {id:'wind',start(){const m=L.h.mitte,a=Math.atan2(m.x-J.p.x,m.z-J.p.z)+(Math.random()<.5?-1:1)*.85;L.dreh=[Math.sin(a),Math.cos(a)]},ort:leeseite,ok:()=>!L.dreh&&L.zt>3&&riecht()<-.1},
 {id:'schleichen',ort:()=>L.h.mitte,ok:()=>J.hock>.5&&Math.min(...lebt(L.h).map(w=>nah(w.p)))<34},
 {id:'schuss',ort:()=>L.h.mitte,ok:()=>L.beute},
 {id:'zerlegen',ort:()=>L.beute.p,ok:()=>L.zerlegt||L.zt>120},
 {id:'speer',start:ruftWolf,ort:()=>wolf()?.p,ok:()=>J.nahw&&wolf()?.d<17},
 {id:'ausweichen',ok:()=>L.wich>0},
 {id:'parieren',ok:()=>L.parade||L.block>3},
 {id:'abwehr',start(){const w=wolf();if(w){w.max=58;w.leben=36}},ok:()=>{const w=wolf();return!w||w.tot||w.weg||w.zu==='flucht'&&w.d>18}}];
const KAMPF=7;// ab diesem Schritt ist der Wolf da
const jetzt=()=>SCHRITTE[L.n];
function betrete(n){L.n=n;L.zt=0;L.tippT=0;const s=jetzt();if(!s){L.n=SCHRITTE.length;tippAus();prolog.fertig?.();return}s.start?.();C.Lb.G.ziel?.();tippAus()}
function weiter(){S.ton.spiel('fund',.55);betrete(L.n+1)}
function neueHerde(x,z){if(L.h)for(const w of L.h.L)if(!w.tot)w.weg=1;const h=L.h=S.herde('rentier',5,x,z,{weit:1.05});ruhig(h);return h}
// die Herde bleibt, wo sie ist
const ruhig=h=>{h.zt=1e9;h.ort=null};
function ruftWolf(){
 const v=J.yaw+Math.PI;let o=null;
 for(let i=0;i<14&&!o;i++){const a=v+(i%2?1:-1)*(.25+i*.2),x=J.p.x+Math.sin(a)*46,z=J.p.z+Math.cos(a)*46;if(S.W.hw(x,z)>.3)o=[x,z]}
 const h=L.wolf=S.herde('wolf',1,...o||[J.p.x+30,J.p.z+30],{weit:.1});h.jagd=1;h.pause=9;
 for(const w of h.L){w.alarm=1.2;w.sinnT=0;/* bis der Spieler alles geuebt hat, haelt der Wolf durch */w.max=w.leben=400}
 if(h.L[0])S.ton.tier('wolf','heul',h.L[0].p)}

// ---------- Je Bild ----------
function schritt(dt){
 const s=jetzt(),v=hyp(J.v.x,J.v.z);if(!s)return;L.zt+=dt;L.lief+=v*dt;if(J.instinkt)L.sah+=dt;
 // hier stirbt niemand, und wer uebt, geraet nicht ausser Atem
 if(J.leben<45)J.leben=45;if(L.n>=KAMPF)J.kraft=Math.max(J.kraft,45);if(J.mun.pfeil<1&&L.n<KAMPF)J.mun.pfeil=6;if(J.mun.speer<1&&L.n>=KAMPF)J.mun.speer=1;
 if(L.dreh){const w=U.uWind.value,k=1-Math.exp(-dt*1.6),[x,z]=L.dreh;w.x+=(x-w.x)*k;w.y+=(z-w.y)*k;if(hyp(x-w.x,z-w.y)<.05){w.x=x;w.y=z;L.dreh=null}}
 herde(s,v,dt);if(L.n>=KAMPF)kampf(s);
 if(L.zt>1.6&&s.ok())weiter();
 // die Anleitung steht da, bis der Schritt getan ist; Karten und Blaetter gehen vor
 if((L.tippT-=dt)<0){L.tippT=.4;const n=L.n,q=jetzt();if(q&&tippFrei()&&(L.text!==text(q)||!$('#tipp').classList.contains('an'))){L.text=text(q);zeigTipp({x:L.text,gilt:()=>!!L&&L.n===n},9e5)}}}
const text=s=>L.n>KAMPF+1&&!J.nahw?tx('s.speer')[1]:s.id==='parieren'&&L.block?tx('fast'):tx('s.'+s.id)[1];
function herde(s,v,dt){
 if(L.n>5)return;
 // Bis zum Anschleichen merkt sie nichts. Danach flieht sie nur, wenn man aufrecht heranrennt
 S.friedlich=L.n<4;const leise=J.hock>.5||v<2.6;
 for(const w of L.h.L)if(!w.tot&&!(L.wild>0)&&(L.n<4||leise&&nah(w.p)>8))w.alarm=Math.min(w.alarm,.6*(w.w.scheu||1));
 const ziel=L.ziel;if(ziel){if(ziel.tot)L.beute=ziel;else if((L.wild-=dt)<0){ziel.leben=1;ziel.schaden(80,'pfeil',J)}return}
 // geflohen: eine neue zieht heran, und es geht beim Wind weiter
 const l=lebt(L.h),fl=l.some(w=>w.zu==='flucht');L.fort=fl||!l.length?(L.fort||0)+dt:0;
 if(L.fort>3.5){L.fort=0;const p=ersatz();neueHerde(...p);C.meldung(tx('flucht'),'',5200);betrete(Math.min(L.n,2))}}
// ein neuer Platz fuer die Herde: vor dem Spieler, weit genug weg, auf offenem Land
function ersatz(){let b=null;for(let i=0;i<16;i++){const a=J.yaw+Math.PI+i*.3927,x=J.p.x+Math.sin(a)*96,z=J.p.z+Math.cos(a)*96,W=S.W;if(W.hw(x,z)<.5||hyp(x-W.lager[0],z-W.lager[1])<60)continue;const p=W.normale(x,z).y*3-(Math.abs(W.maske(x,z,0))>.35?1:0)-Math.min(i,16-i)*.08;if(!b||p>b[2])b=[x,z,p]}return b||[...L.hin]}
function kampf(s){
 const w=wolf();if(!w||w.tot){if(L.n<SCHRITTE.length-1)ruftWolf();return}
 if(w.d>75&&w.zu==='flucht'&&s.id!=='abwehr'){w.weg=1;ruftWolf();return}
 if(s.id==='speer')L.wolf.pause=Math.max(L.wolf.pause,.8);
 // im rechten Moment laeuft die Zeit die ersten Male langsamer
 if(w.zu==='sprung'&&!L.lang&&w.d<5.2&&L.uebt<5&&/ausweichen|parieren/.test(s.id)){L.lang=1;L.uebt++;S.tempoZiel=.38;S.zeitlupe=.45}
 if(w.zu!=='sprung')L.lang=0;
 if(J.aus>0&&!L.rollt&&w.d<9&&s.id==='ausweichen')L.rollen++;L.rollt=J.aus>0;
 const a=J.abw;if(a&&a.t!==L.abT){L.abT=a.t;if(s.id==='ausweichen'&&a.art==='aus')L.wich=1;if(s.id==='parieren'){if(a.art==='parade')L.parade=1;else if(a.art==='deckung')L.block++}}
 if(L.rollen>3)L.wich=1}

// ---------- Erste Ziele im Weiten Land ----------
const v5=()=>C.v5(),weg=()=>v5().weg,aelteste=()=>C.D.sippe.find(d=>d.id!=='du'&&rolle(d)==='aelteste');
const WEG=[
 {id:'reden',ok:()=>C.Lb.v.geredet.oruna||!aelteste(),ort:()=>C.Si.von(aelteste()?.id)?.t.g.position,a:()=>[C.name(aelteste())]},
 {id:'vorrat',ok:()=>(v5().proben.vorrat||0)>=3||v5().stand>0,zahl:()=>[Math.floor(v5().proben.vorrat||0),3]},
 {id:'karte',ok:()=>weg().k},
 {id:'gegend',ok:()=>Object.keys(v5().weit?.war||{}).length>0},
 {id:'opfer',ok:()=>ohneSegen(v5())||Object.keys(v5().glaube?.o||{}).some(k=>GABEN[k])},
 {id:'helfer',ok:()=>v5().stand>0},
 {id:'stamm',ok:()=>Object.keys(v5().entdeckt||{}).length>0||STAEMME.some(s=>s!=='clan'&&C.St.steht(s)&&hyp(ORTE[s][0]-J.p.x,ORTE[s][1]-J.p.z)<150)}];
const zielJetzt=()=>{const g=WEIT&&C.jagd()?.d.frei&&!S.gast&&weg();return g&&!g.aus&&!g.fertig?WEG.find(z=>!g.d[z.id]):null};
let zeigte=null;
function pruefe(){
 const g=weg(),z=zielJetzt();if(!z)return;
 // was laengst getan ist, zaehlt still; nur das Ziel, das gerade dastand, gibt einen Ton
 if(z.ok()){g.d[z.id]=1;if(zeigte===z.id){S.ton.spiel('fund',.6);C.meldung(tx('getan',zielText(z,1)),'gut',4200)}
  if(!WEG.some(q=>!g.d[q.id])){g.fertig=1;if(zeigte)C.karte(tx('weg.ende')[0],tx('weg.ende')[1],9000,'ruhig')}
  C.Lb.G.ziel?.();C.sichern();return}
 if(zeigte!==z.id){zeigte=z.id;C.Lb.G.ziel?.()}
 C.tipp('weg_'+z.id,fuelle(z,1),{gilt:()=>zielJetzt()===z})}
const fuelle=(z,i)=>C.fuell(tx('weg.'+z.id)[i],{name:z.a?.()[0]||''});
const zielText=(z,ohne)=>fuelle(z,0)+(z.zahl&&!ohne?` <b>${z.zahl().join('/')}</b>`:'');

const kn=(a,x,g)=>`<button class="knopf${g?' kap-haupt':''}" data-prolog="${a}">${x}</button>`;
const neu=()=>{const q=C.st,v=C.Lb.v;return!q.offen&&!Object.keys(q.best).length&&v.tag===1&&!v.geredet.oruna&&!q.v5.umzug};
export const prolog={name:'prolog',ort,schritte:SCHRITTE,WEG,get lauf(){return L},
 bereit(ctx){C=ctx;J=ctx.J;S=ctx.S},
 // vor dem allerersten Aufbruch; wer schon eine offene Runde hat, wird nicht aufgehalten
 fragt(){return!C.ein.prolog&&!(S.mit>0)&&V5.teile.find(x=>x.name==='netz')?.lage?.stand!=='da'&&!S.gast&&!S.mitglied&&neu()},
 // aus spiel.js: die Herde steht, der Spieler auch
 los(hx,hz){L={n:0,zt:0,tippT:1,lief:0,sah:0,wich:0,rollen:0,block:0,parade:0,uebt:0,hin:[hx,hz],h:S.herden.find(h=>h.art==='rentier')};ruhig(L.h);
  const a=Math.atan2(hx-J.p.x,hz-J.p.z)+1.7;U.uWind.value.x=Math.sin(a);U.uWind.value.y=Math.cos(a)},
 aus(){L=null;S.friedlich=false;tippAus();C.ein.prolog=1;C.sichere()},
 ziel(){const s=L&&jetzt();return`<strong>${tx('titel')}</strong><span>${s?tx('s.'+s.id)[0]:C.satz(C.t('geschafft'))}</span>${s?`<span class="pr-zahl">${tx('zahl',L.n+1,SCHRITTE.length)}</span>`:''}`},
 zeichen(){const q=L&&jetzt()?.ort?.();return q?[{x:q.x,z:q.z,zeichen:'ziel',farbe:L.n===KAMPF?'#ff6a4a':'#ffb84d',text:String(Math.round(nah(q)))}]:[]},
 // ob das Windzeichen rot ist: beim Wind schon von weitem, sonst wie immer
 get rot(){return!!L&&L.n>2&&L.n<6&&riecht()>=(L.n===3?-.1:.3)},
 bild(dt){if(L&&C.jagd()?.d.lern&&C.zustand()==='jagd')schritt(dt)},
 leere(){L=null},
 // ---- erste Ziele ----
 auf(){zeigte=null;if(WEIT&&!S.gast&&!weg())v5().weg=neu()||C.st.v5.umzug?{d:{}}:{aus:1}},
 selten(){if(WEIT)pruefe()},
 ziele(){const z=zielJetzt();return z&&zeigte===z.id?[{text:zielText(z),art:'kapitel',kapitel:1}]:[]},
 marken(){const z=zielJetzt(),q=z?.ort?.();return q?[{x:q.x,z:q.z,zeichen:'ziel',farbe:'#ffb84d',text:''}]:[]},
 get fuehrt(){return!!zielJetzt()},
 blatt:{prologwahl(el){el.innerHTML=`<div class="kap-ende"><p>${tx('wahl.text')}</p><p>${tx('wahl.wo')}</p><nav>${kn('ja',tx('wahl.ja'),1)}${kn('nein',tx(WEIT?'wahl.weit':'wahl.tal'))}</nav></div>`;return tx('titel')}},
 knopf:()=>kn('wieder',tx('wahl.ja')),
 klick(b){const a=b.dataset.prolog;if(!a)return false;
  if(a==='nein'){C.ein.prolog=1;C.sichere();C.frei()}
  else if(a==='wegaus'){weg().aus=1;S.ton.spiel('klick',.5);C.sichern();C.zeige('pause')}
  else C.lehre(a==='wieder'||!neu());
  return true},
 hoert:{
  karte(){const g=WEIT&&!S.gast&&weg();if(g&&!g.aus)g.k=1},
  treffer(e){if(!L||!e.ich||L.n>5||L.ziel||!L.h.L.includes(e.w))return;L.ziel=e.w;L.wild=2.2;S.friedlich=false;if(L.n<5)betrete(5)},
  zerlegt(w){if(L&&L.beute===w)L.zerlegt=1}}};
