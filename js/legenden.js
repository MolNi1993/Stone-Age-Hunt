// Legendaere Tiere: fuenf einmalige Tiere, von denen Jaeger und Fremde erzaehlen. Geruecht, drei Spuren, dann das Tier selbst.
//
// Stand v5.legenden={jetzt:Kennung|null, stufe:0..3 (3: die Faehrte fuehrt zum Lager des Tiers), O:[[x,z] x4], l:Leben 0..1, tot:{Kennung:Tag}, ruht:Tag}
// Lohn: ein Stueck am Trophaeengestell neben dem Geisterpfahl, ein kleiner dauerhafter Vorteil (werte(), nach ausruesten()), Ansehen, Gunst.
// Nur beim Gastgeber; Clan gegen Clan spielt ohne sie.
import {T} from './kern.js';import {Form,C as F,v3,teil} from './form.js';import {SCHNITZ} from './fremdlager.js';import {RI} from './lager.js';
import {Wesen,Herde} from './ki.js';import {WERTE} from './arten.js';import {Z} from './zeichen.js';import {V5} from './anschluss.js';import {ansehen} from './rang.js';import * as G from './segen.js';import {NEUE,eigen,faerbe} from './legenden2.js';import {stimmeVon} from './ton.js';import {stelleKlein,nurNachts} from './legenden3.js';import {NORDLEG,AMWASSER5,orteKueste} from './legenden5.js';import {Flosser} from './robben.js';import {KUESTE} from './kueste.js';import {trophaeen16,PLATZ16,BLICK16} from './gestell16.js';import {WUESTE} from './wueste.js';import {REGENWALD} from './regenwald.js';import {uferstelle} from './waldklein.js';import {Krokodil,ufer} from './krokodil.js';import {Uferwild,stelleBei} from './uferwild.js';
const PI=Math.PI,hyp=Math.hypot,zf=(a,b)=>a+Math.random()*(b-a);
const tx=(k,...a)=>C.t('v12.legenden.'+k,...a),t16=(k,...a)=>C.t('v16.legenden.'+k,...a);
// Name und Sage: die fuenf alten in v12, die neuen (V16) in v16
export const nameVon=(k,c=C)=>c.t((k in NEUE?'v16':'v12')+'.legenden.name.'+k);const sage=k=>C.t((k in NEUE?'v16':'v12')+'.legenden.sage.'+k);
// ton: Fellfarbe; gr: Groesse; leben, tempo, biss: Faktoren; rudel: gewoehnliche Tiere dabei
export const LEGENDEN={
 geweih:{art:'hirsch',ton:[.15,.17,.21],gr:1.2,leben:2.2,tempo:1.08,biss:1.2,rudel:0,bild:'hirsch12'},
 mond:{art:'wolf',ton:[5.2,5.4,5.8],gr:1.24,leben:2.6,tempo:1.05,biss:1.3,rudel:3,bild:'wolf'},
 einauge:{art:'loewe',ton:[.26,.27,.32],gr:1.16,leben:1.9,tempo:1.03,biss:1.25,rudel:0,bild:'tatze'},
 alter:{art:'baer',ton:[2.85,2.80,2.66],grau:.7,gr:1.17,leben:1.8,tempo:1,biss:1.25,rudel:0,bild:'baeren'},
 weiss:{art:'mammut',ton:[4.7,4.6,4.35],grau:.85,gr:1.16,leben:1.7,tempo:1,biss:1.2,rudel:0,bild:'mammut12'}};
// IDS: die fuenf alten (Wandbilder, Gestell); ALLE: auch die neuen
export const IDS=Object.keys(LEGENDEN);Object.assign(LEGENDEN,NEUE);export const ALLE=Object.keys(LEGENDEN),NEU=Object.keys(NEUE);
const neuTot=L=>NEU.filter(k=>L.tot[k]).length;
const AB=2,NAH=3.2,DA=165,WEG=340,RUHE=1;// ab Rang Jaeger; Spur lesen; Tier erscheint und verschwindet; Tage bis zur naechsten Geschichte
Z.mammut12??='<svg class="bild" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 20v-4.500M10.500 20v-4M16.500 20v-4M20 20v-7.500c0-3.800-2.800-6-6.300-6-1.500-2.300-4-3-6-2C5.500 5.500 4.500 8 4.500 11v5.500c0 1.700-.8 2.500-2 2.500M7 15.500c1.800.9 3.500.9 5 0M7.300 9.200v.1M5 13.500c1.300 2.700 3.700 3 5.300 1"/></svg>';
Z.horn16??='<svg class="bild" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.500 12.500C5 12.500 3 9.500 3.200 4.500M14.500 12.500c4.500 0 6.500-3 6.300-8M9.500 11.500c1.600-.8 3.400-.8 5 0l-.7 5.500c-.3 1.800-1 2.800-1.800 2.800s-1.500-1-1.800-2.800zM10.600 14.200v.1M13.400 14.200v.1"/></svg>';
Z.huf16??='<svg class="bild" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.800 5c-3.300 1.800-5.300 6-5 10.500.1 2 1.200 3 3 3h2zM13.200 5c3.300 1.800 5.300 6 5 10.500-.1 2-1.200 3-3 3h-2z"/></svg>';
Z.echse16??='<svg class="bild" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.500 14.500c3-1 4-3.500 7-3.500h5c2.500 0 3.500 1.500 7 1.500M21.500 12.500c-2 2-4.500 2.500-7 2.500h-5c-2.500 0-4 1.500-7-.5M8.500 15l-1.500 3M14 15l1.500 3M17.500 11.300v.1"/></svg>';
const bild16=(k,d)=>Z[k]??=`<svg class="bild" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
bild16('fluegel16','M12 9.500c-2-3.500-5.500-4-10-2.500 2.500.5 3 1.500 3.500 3M12 9.500c2-3.500 5.500-4 10-2.500-2.500.5-3 1.500-3.500 3M5.500 10c1.500 2.500 3.500 3 5 3.500l-1 4.500h5l-1-4.500c1.500-.5 3.500-1 5-3.500M12 9.500V7.500');
bild16('schlange16','M4 18.500c4 1.500 6-3 9.500-2s5 1 6-1-1-3.500-3.500-3.500H11c-3 0-4-1.500-4-3.500S8.500 5 11 5h2.500M13.500 5c1.500-1 3.500-.5 4 .8-1 1.200-2.800 1.200-4-.8zM14.500 3l.4 1.200M16.500 2.800l-.2 1.300');
bild16('stachel16','M9 13.500c0-2 1.300-3.500 3-3.500s3 1.500 3 3.500-1.300 3-3 3-3-1-3-3zM12 10c0-3 5-3.500 5-6.500 0-1.500-2-2-3-1M9.300 15.500l-2.800 2M14.700 15.500l2.800 2M9 13H6M15 13h3M9.500 11.500l-3-1.500c-1.500-.8-2.500.5-2 2M14.500 11.500l3-1.500c1.500-.8 2.500.5 2 2M10.500 16.300l-1.500 3.200M13.500 16.300l1.500 3.200');
bild16('hand22','M7.500 12.500V6.800c0-1.500 2-1.500 2 0V11M9.500 10.500V4.800c0-1.500 2-1.500 2 0V10.500M11.500 10.500V5.200c0-1.500 2-1.500 2 0V11M13.500 11V7.200c0-1.500 2-1.500 2 0V14c0 4-1.800 6.500-5 6.500-2.800 0-4.300-1.800-5.300-4.500l-1.300-3.300c-.5-1.500 1.300-2.300 2-1l1.600 2.300');
bild16('panzer22','M3.500 16.500C3.500 10 7.500 6 12.500 6s8 4 8 10.500zM8 6.800l1.500 4.200-2.500 5.500M12.500 6v5M17 6.800L15.500 11l2.500 5.500M4.300 11h15.900M6.500 16.500V19M17.500 16.500V19M20.500 14.500l2 1');
bild16('dolch22','M12 3c-1 4-1 8 0 11M12 14c-2.500 0-4 2-4.500 6.500M12 14c2.500 0 4 2 4.500 6.500M12 14c-.8 2-.8 4.500 0 7M9.500 3.500h5');
let nach=null,gesagt=0,C=null,an=false,B=null,tier=null,herde=null,getreten=-1,gezeigt=0;
const v5=()=>C.v5();
export function stand(v){let L=v.legenden;if(!L||typeof L!=='object'||Array.isArray(L))L=v.legenden={jetzt:null,stufe:0,O:[],l:1,tot:{},ruht:0};
 if(!L.tot||typeof L.tot!=='object')L.tot={};if(!Array.isArray(L.O))L.O=[];L.jetzt||=null;if(L.jetzt&&(!LEGENDEN[L.jetzt]||L.tot[L.jetzt]||L.O.length!==4||L.O.some(o=>!(isFinite(o?.[0])&&isFinite(o?.[1]))))){L.jetzt=null;L.stufe=0}
 if(!(L.stufe>=0&&L.stufe<=3))L.stufe=0;if(!(L.l>0&&L.l<=1))L.l=1;return L}
// wo lebt das neue Tier: im Tal, im Weiten Land, in der Wueste erst, wenn man dort war
export const dortLebt=(k,L)=>{const q=NEUE[k];return!q||(q.wo==='regenwald'?!!C?.W?.weit&&!!L.regenwald:q.wo==='kueste'?!!C?.W?.weit&&!!L.kueste:q.wo.includes('wueste')?!!C?.W?.weit&&!!L.wueste:q.wo.includes(C?.W?.weit?'land':'tal'))};
const geht=()=>an&&!C.S.gast&&!C.S.mitglied&&!v5().runde;
export const offen=v=>{const L=stand(v);return ALLE.filter(k=>!L.tot[k]&&dortLebt(k,L))};
const darf=()=>{const v=v5(),L=stand(v);return geht()&&v.stand>=AB&&!L.jetzt&&G.tag(v)>=(L.ruht||0)&&offen(v).length>0};

// ---------- Orte ----------
// Weg vom Lager zum Tier: drei Spuren, dann sein Platz. Nicht an fremden Lagern, nicht im Wasser
function orte(k){if(NEUE[k]?.wo==='regenwald')return orteWald(k);if(NEUE[k]?.wo==='kueste')return orteKueste(k,{S:C.S,W:C.W,J:C.J.p},KUESTE);
 const q=NEUE[k],wu=q?.wo==='wueste',{S,W}=C,J=C.J.p,/* Wuestentiere: der Weg beginnt dort, wo man steht, sonst an der Oase */[lx,lz]=wu?J.x<WUESTE.ab-250?[J.x,J.z]:WUESTE.oase:W.lager,frei=(x,z)=>(wu?x<WUESTE.ab-250:hyp(x-lx,z-lz)>95)&&(W.plaetze||[]).every(p=>hyp(p.x-x,p.z-z)>85)&&W.hw(x,z)>.45&&W.normale(x,z).y>.86,grenze=W.weit?1e9:640;
 for(let n=0;n<60;n++){const a=Math.random()*2*PI,d=W.weit?zf(330,450):zf(260,380),O=[];
  for(const[t,s]of[[.42,zf(-45,45)],[.62,zf(-60,60)],[.82,zf(-45,45)],[1,0]]){const x=lx+Math.sin(a)*d*t+Math.cos(a)*s,z=lz+Math.cos(a)*d*t-Math.sin(a)*s;if(Math.abs(x)>grenze||Math.abs(z)>grenze)break;
   const o=S.platz(x,z,34,{wald:.6});if(!o||!frei(o[0],o[1]))break;O.push([Math.round(o[0]),Math.round(o[1])])}
  /* wer am Wasser lebt, wartet am Ufer */if(O.length===4&&AMWASSER5.test(k)){const u=uferstelle(W,...O[3],110);if(!u||(W.plaetze||[]).some(p=>hyp(p.x-u[0],p.z-u[1])<70))continue;O[3]=u.map(x=>Math.round(x*10)/10)}
  if(O.length===4)return O}
 return null}
// Im Regenwald: von dort, wo man steht, sonst von der Salzlichtung aus; der Weg bleibt unter den Kronen. Wer am Wasser lebt, wartet am Ufer
const AMWASSER=/schlammkoenig|flussvater|flussmutter|mondsattel/;
function orteWald(k){
 const{S,W}=C,J=C.J.p,re=(x,z)=>W.land.rechne(x,z).re,[lx,lz]=re(J.x,J.z)>.6?[J.x,J.z]:REGENWALD.bai,frei=(x,z)=>re(x,z)>.6&&(W.plaetze||[]).every(p=>hyp(p.x-x,p.z-z)>85)&&W.hw(x,z)>.3&&W.normale(x,z).y>.82;
 for(let n=0;n<80;n++){const a=Math.random()*2*PI,d=zf(230,340),O=[];
  for(const[t,s]of[[.40,zf(-40,40)],[.62,zf(-50,50)],[.82,zf(-35,35)],[1,0]]){const o=S.platz(lx+Math.sin(a)*d*t+Math.cos(a)*s,lz+Math.cos(a)*d*t-Math.sin(a)*s,26,{wald:2,baum:1.7});if(!o||!frei(o[0],o[1]))break;O.push([Math.round(o[0]*10)/10,Math.round(o[1]*10)/10])}
  if(O.length<4)continue;if(AMWASSER.test(k)){const u=uferstelle(W,...O[3],70);if(!u&&n<60)continue;if(u)O[3]=u.map(x=>Math.round(x*10)/10)}return O}
 return null}
// Der Baumstamm liegt ein paar Schritte ueber dem Ufer einer Oase, die Spuren fuehren vom Land her zu ihm hinunter
const oase=(x,z,r)=>C.W.land?.wu?.oaseBei(x,z,r);
function orteOase(){
 const{S,W}=C,J=C.J.p,o=oase(J.x,J.z,900)||oase(...WUESTE.oase,300);if(!o)return null;
 for(let n=0;n<80;n++){const a=Math.random()*2*PI,s=Math.sin(a),c=Math.cos(a),u=ufer(o,a);if(!u)continue;const x=u[0]+s*6,z=u[1]+c*6;if(W.hw(x,z)<.2||W.normale(x,z).y<.9)continue;
  const O=[];for(const[r,q]of[[330,zf(-60,60)],[225,zf(-50,50)],[120,zf(-25,25)]]){const p=S.platz(o[0]+s*r+c*q,o[1]+c*r-s*q,30,{wald:.6});if(!p||p[0]>WUESTE.ab-250||W.hw(p[0],p[1])<.45||(W.plaetze||[]).some(k=>hyp(k.x-p[0],k.z-p[1])<85))break;O.push([Math.round(p[0]),Math.round(p[1])])}
  if(O.length===3)return[...O,[Math.round(x*10)/10,Math.round(z*10)/10]]}
 return null}
// Biber und Otter: eine Uferstelle in der Naehe des Lagers, die Spuren fuehren hin
const AMUFER={damm:Uferwild,silber:Uferwild};
function orteUfer(){
 const{S,W}=C,[lx,lz]=W.lager;for(let n=0;n<40;n++){const o=stelleBei(lx,lz,170,n<20?820:1300);if(!o)return null;const x=o.x-lx,z=o.z-lz,l=hyp(x,z),O=[];if((W.plaetze||[]).some(k=>hyp(k.x-o.x,k.z-o.z)<85))continue;
  for(const[t,s]of[[.42,zf(-40,40)],[.62,zf(-45,45)],[.82,zf(-25,25)]]){const p=S.platz(lx+x*t-z/l*s,lz+z*t+x/l*s,30,{wald:.6});if(!p||W.hw(p[0],p[1])<.45||(W.plaetze||[]).some(k=>hyp(k.x-p[0],k.z-p[1])<85))break;O.push([Math.round(p[0]),Math.round(p[1])])}
  if(O.length===3)return[...O,[Math.round(o.x*10)/10,Math.round(o.z*10)/10]]}
 return null}
function beginne(k){const O=k==='stamm'||k==='rotekoenigin'?orteOase():AMUFER[k]?orteUfer():orte(k);if(!O){/* hier gibt es gerade keinen Platz dafuer: beim naechsten Mal kommt eine andere Geschichte dran */const L=stand(v5());(L.spaeter=(L.spaeter||[]).filter(q=>q!==k)).push(k);return false}const L=stand(v5());Object.assign(L,{jetzt:k,stufe:0,O,l:1});getreten=-1;C.sichern();return true}
// Fussabdruecke an der Spur, sie zeigen zum naechsten Ort
function treten(i){const L=stand(v5()),q=LEGENDEN[L.jetzt],e=q.klein?{spur:q.spur[0],spurG:[q.spur[1],q.spur[2]]}:WERTE[q.art],ty=e.spur,s=({1:.085,2:.075,3:.21}[ty]||e.spurG[0]+e.spurG[1]*1.4)*q.gr*1.1,[ax,az]=L.O[i],[bx,bz]=L.O[i+1],y=Math.atan2(bx-ax,bz-az);
 for(let n=-8;n<26;n++){const w=Math.sin(n*.5)*.5,yy=y+Math.cos(n*.5)*.14,r=(n%2?1:-1)*({3:.42,5:.26}[ty]||.13)*q.gr,x=ax+Math.sin(y)*n*.85+Math.cos(y)*(w+r),z=az+Math.cos(y)*n*.85-Math.sin(y)*(w+r);C.S.Sp.neu(ty,x,z,yy,s)}
 getreten=i}
function lies(){const L=stand(v5()),q=LEGENDEN[L.jetzt];if(L.stufe>2)return;L.stufe++;C.S.ton.spiel('pfluecken0',.7);{const[x,z]=L.O[L.stufe];if(q.klein)C.S.ton.spiel(q.ruf,.8,{x,y:C.W.hoehe(x,z)+(q.art==='geier'?30:q.hoch||.2),z,leg22:q.art})}if(L.jetzt!=='lautlos'&&!q.klein)C.S.ton.tier(q.art,q.art==='wolf'?'heul':'droh',{x:L.O[L.stufe][0],y:C.W.hoehe(...L.O[L.stufe])+2,z:L.O[L.stufe][1],leg22:stimmeVon(q.art)});
 C.meldung(tx(L.stufe<3?'spur'+L.stufe:'nah',nameVon(L.jetzt)),'gut',6500);C.sichern()}

// ---------- Das Tier ----------
// Gast im gemeinsamen Clan: Das Tier kommt vom Gastgeber, nur die Farbe des Fells muss es hier bekommen
const dort=()=>{const L=an&&C.S.mitglied&&!v5().runde&&stand(v5());return L&&L.jetzt&&!LEGENDEN[L.jetzt]?.klein/* Geier, Viper, Skorpion sieht nur der Gastgeber */&&L.stufe>2&&L.O?.[3]?L:null};
function faerbeGast(){const L=dort();if(!L)return;const q=LEGENDEN[L.jetzt];let b=null;if(q.klein)return;for(const w of C.S.tiere)if(w.art===q.art&&!w.tot&&!w.jung&&w.gr>q.gr-.06&&hyp(w.p.x-L.O[3][0],w.p.z-L.O[3][1])<WEG&&(!b||Math.abs(w.gr-q.gr)<Math.abs(b.gr-q.gr)))b=w;if(b&&b.legende!==L.jetzt&&!C.S.tiere.some(w=>w.legende===L.jetzt&&!w.tot)){b.legende=L.jetzt;b.p.leg22=stimmeVon(q.art);faerbe(b,q)}}
function stelle(){const{S}=C,L=stand(v5()),q=LEGENDEN[L.jetzt],[x,z]=L.O[3];
 if(q.klein){const w=stelleKlein(S,L.jetzt,x,z,()=>erlegt());if(!w)return;tier=w;herde=w.herde;w.b.p.leg22=q.art;w.b.zaeh=Math.max(1,Math.round(w.max*L.l));w.meldet=k=>C.meldung(t16(k,nameVon(w.legende)),'boese',6000);return}
 const h=herde=S.herde(q.art,0,x,z,{weit:1.2}),os=L.jetzt==='stamm'&&oase(x,z,300),us=AMUFER[L.jetzt]&&stelleBei(x,z,0,60,1),see=q.wo==='kueste'&&WERTE[q.art].flosser&&((x,z)=>new Flosser(S,q.art,x,z,zf(-.9,.9),h,{loch:loch5(x,z)})),w=tier=see?see(x,z):us?new Uferwild(S,q.art,x,z,us.a+PI,h,us):os?new Krokodil(S,x,z,Math.atan2(os[0]-x,os[1]-z)+PI/2,h,os,1):new Wesen(S,q.art,x,z,undefined,h);S.tiere.push(w);
 w.w={...w.w,v:w.w.v.map(v=>v*q.tempo),...w.w.schwimm&&{schwimm:w.w.schwimm.map(v=>v*q.tempo)},biss:(w.w.biss||0)*q.biss,wut:Math.max(w.w.wut||0,WERTE[q.art].raub||q.art==='mammut'?.9:0),standhaft:L.jetzt in NEUE?w.w.verhalten==='wehrhaft'?1:w.w.standhaft:q.art==='hirsch'?0:1};w.gr=q.gr;w.T.g.scale.setScalar(q.gr);w.max*=q.leben;w.leben=w.max*L.l;w.legende=L.jetzt;w.p.leg22=stimmeVon(q.art);/* eigene Stimme, ton.js */faerbe(w,q);eigen(w,L.jetzt);
 for(let i=0;i<q.rudel;i++){const a=i*2.1+Math.random(),p=[x+Math.sin(a)*zf(5,9),z+Math.cos(a)*zf(5,9)];if(see&&C.W.hw(...p)<.1)p[1]=z-4-i*3;S.tiere.push(see?see(...p):new Wesen(S,q.art,...p,undefined,h))}}
// Robben liegen am Wasser: das naechste tiefe Wasser vor ihnen
function loch5(x,z){for(let r=3;r<34;r+=1.5)for(let i=0;i<14;i++){const a=i*.4488,X=x+Math.sin(a)*r,Z=z+Math.cos(a)*r;if(C.W.hw(X,Z)<-.5)return[X+Math.sin(a)*1.5,Z+Math.cos(a)*1.5]}return null}
function fort(){if(tier?.klein){tier.fort();tier=herde=null;return}if(!herde)return;for(const w of herde.L)if(!w.tot&&!w.weg)C.Lb.raus(w);C.Lb.ohne(herde);tier=herde=null}
// Nicht jedes will erlegt werden: Der Wildesel laesst sich zaehmen, der Mondfuchs fuehrt zu einem Fund. text: was dann dasteht
const ANDERS={unzahm:'zahm',sturmmaehne:'zahm',mondfuchs:'gefolgt'};
function verloren(){const v=v5(),L=stand(v),k=L.jetzt;fort();Object.assign(L,{jetzt:null,stufe:0,O:[],l:1,ruht:G.tag(v)+RUHE});(L.spaeter=(L.spaeter||[]).filter(q=>q!==k)).push(k);C.meldung(tx('kalt'),'boese',6000);C.sichern()}
function erlegt(text){const v=v5(),L=stand(v),k=L.jetzt;if(!k)return;L.tot[k]=G.tag(v);L.jetzt=null;L.stufe=0;L.O=[];L.l=1;L.ruht=G.tag(v)+RUHE;L.spaeter=[];tier=herde=null;
 const g=ansehen(v,'legende');if(g)V5.ruf('ansehen',g,'legende');G.anlass(v,'legende');C.merke?.('legende',k);C.ausruesten();richte();C.S.ton.spiel('aufstieg',.9);C.karte(nameVon(k),C.satz((text?text+' ':'')+lohn(k,L)),9000);/* das Abzeichen danach, sonst stehen zwei Dinge zugleich da */setTimeout(()=>C?.meldung(`<span class="abz-neu">${Z[LEGENDEN[k].bild]}</span> ${C.V5abz?.(k)??''}`,'gut',9000),9300);if(k==='glas')gabe({salbe:3});C.sichern()}
function gabe(g){for(const a in g)C.D.gib(a,g[a]);C.S.ton.spiel('fund',.6);C.meldung(Object.entries(g).map(([a,n])=>`+${n} ${C.t('ding.'+a)}`).join(' &nbsp; '),'gut',6000)}
// was der Mondfuchs verscharrt hatte
function hebe(){if(!tier?.mf)return;const w=tier;w.mf.fund=1;C.S.ton.spiel('zerlegen',.6);tier=herde=null;/* er bleibt noch eine Weile in der Naehe und laeuft dann davon */w.leer16=1;w.setz('schauen');nach={w,h:w.herde};erlegt(t16('gefolgt'));gabe({schmuck:2,salbe:1,stein:4})}
// bei den neuen gibt es nach je fuenf eine kleine Gabe, sonst die Zahl bis dahin
const lohn=(k,L)=>{if(!(k in NEUE))return tx('lohn.'+k);const n=neuTot(L);return n&&n%5===0&&n<=90?t16('stufe.'+n/5):t16('naechste',5-n%5)};

// ---------- Trophaeen: ein Gestell neben dem Geisterpfahl ----------
const PLATZ=[-17.2,.6],BLICK1=Math.atan2(17.2,-.6);
function baue(L,zwei=0){
 const{W}=C,[lx,lz]=W.lager,[X,Z_]=zwei?PLATZ16:PLATZ,BLICK=zwei?BLICK16:BLICK1,f=new Form,h=new Form,v=v3(Math.sin(BLICK),0,Math.cos(BLICK)),q=v3(v.z,0,-v.x),y0=W.hoehe(lx+X,lz+Z_),um=(a,b,c)=>v3(X,0,Z_).addScaledVector(v,a).addScaledVector(q,c).setY(y0+b),da=k=>k in L;
 if(zwei)trophaeen16(L,{f,h,um,v,q,RI});else{
 for(const e of[-1,1]){f.rohr([um(0,-.45,e*1.75),um(.02,1.1,e*1.72),um(0,2.28,e*1.70)],[.085,.075,.062],[.80,.66,.52],RI,{seg:10,sub:5,uv:.4,rau:.05});f.wickel(um(0,2.02,e*1.70),um(0,2.16,e*1.70),.072,5,.010,F.sehne)}
 f.rohr([um(.03,2.09,-2.0),um(.05,2.05,0),um(.03,2.10,2.0)],[.050,.055,.048],[.84,.70,.55],RI,{seg:9,sub:6,uv:.4,rau:.04});
 const schnur=(c,b,a=.05)=>f.rohr([um(.05,2.05,c),um(a,b,c)],.006,F.sehne,4,{seg:5});
 // Weisses Mammut: die Stosszaehne lehnen gekreuzt vor dem Gestell
 if(da('weiss'))for(const e of[-1,1])f.rohr([um(.42,-.05,e*1.45),um(.62,.55,e*1.25),um(.50,1.25,e*.62),um(.22,1.85,e*-.10),um(.10,2.30,e*-.62)],[.105,.100,.082,.055,.018],[.74,.68,.55],2,{seg:12,sub:7});
 // Alter Baer: Schaedel in der Mitte auf dem Balken
 if(da('alter'))SCHNITZ.schaedel(f,(a,b,c)=>um(.10+a,2.16+b,c),1.15);
 // Schwarzgeweih: dunkle Stangen ueber dem rechten Pfosten
 if(da('geweih'))for(const e of[-1,1]){const P=[[0,2.24,.03],[-.04,2.50,.20],[-.02,2.86,.38],[.08,3.22,.42]].map(([a,b,c])=>um(a,b,1.70+e*c));f.rohr(P,[.032,.028,.021,.008],[.085,.07,.06],0,{seg:8,sub:5});for(const[i,l]of[[1,.24],[2,.30]])f.rohr([P[i],P[i].clone().add(v3(v.x*.18,l*.7,v.z*.18)).addScaledVector(q,e*.05)],[.017,.005],[.10,.08,.065],0,{seg:6,sub:3})}
 // Einauge: Kette aus Krallen
 if(da('einauge')){f.rohr([um(.07,2.02,.60),um(.10,1.66,.80),um(.11,1.56,.98),um(.10,1.66,1.16),um(.07,2.02,1.36)],.009,F.sehne,4,{seg:5,sub:10});for(let i=0;i<7;i++){const c=.74+i*.08,b=1.57+Math.abs(i-3)**2*.012;f.rohr([um(.11,b,c),um(.135,b-.07,c),um(.12,b-.13,c)],[.014,.011,.002],[.16,.12,.09],2,{seg:6,sub:4})}}
 // Mondwolf: das helle Fell haengt links, der Schwanz nach unten
 if(da('mond')){const o=-.98,breit=v=>.30+.13*Math.exp(-((v-.16)**2)/.010)+.12*Math.exp(-((v-.84)**2)/.012),W_=(u,v)=>um(.10+.035*Math.sin(u*9+v*5)*v,1.99-1.12*v,o+(u-.5)*2*breit(v));schnur(o-.34,1.86);schnur(o+.34,1.86);
  f.platte(W_,18,20,[.60,.56,.50],1);
  for(let i=0;i<72;i++){const s=i/72*4,r=s%1,[u,vv,du,dv]=s<1?[r,0,0,-.35]:s<2?[1,r,1,0]:s<3?[1-r,1,0,1]:[0,1-r,-1,0],m=((i*7)%5)/5;h.feder(W_(u,vv).addScaledVector(v,.004*(i%3)),v3(q.x*du,-.55-dv,q.z*du).normalize(),v.clone(),.085+.05*m,.030,[.66+.08*m,.65+.08*m,.63+.08*m])}
  f.rohr([um(.10,.90,o),um(.13,.66,o),um(.10,.40,o+.02)],[.030,.034,.008],[.60,.56,.50],1,{seg:7,sub:4});for(let r=0;r<6;r++)for(let k=0;k<7;k++){const w=k/7*2*PI+r,b=.88-r*.075;h.feder(um(.12+Math.cos(w)*.035,b,o+Math.sin(w)*.035),v3(v.x*Math.cos(w)*.3+q.x*Math.sin(w)*.3,-1,v.z*Math.cos(w)*.3+q.z*Math.sin(w)*.3).normalize(),v3(v.x*Math.cos(w)+q.x*Math.sin(w),0,v.z*Math.cos(w)+q.z*Math.sin(w)),.15,.036,r>4?[.30,.30,.31]:[.66,.65,.63])}}}
 const D=[];for(const g of[f,h])if(g.z){const M=teil(g,C.S.mat,0,1,3);M.position.set(lx,0,lz);C.S.K.S.add(M);D.push(M)}
 return{D,sp:(zwei?[-2.25,0,2.25]:[-1.75,1.75]).map(e=>[lx+X+q.x*e,lz+Z_+q.z*e,.2])}}
function raeume(){if(!B)return;for(const m of B.D){C.S.K.S.remove(m);m.geometry.dispose()}C.W.sperren=(C.W.sperren||[]).filter(q=>!q.legende);C.W.kahl('legenden',[]);C.W.rode('legenden',[]);B=null}
function richte(){const L=stand(v5()).tot,k=Object.keys(L).sort().join();if(!k){raeume();return}/* nur Regenwaldtiere erlegt: dann steht gar kein Gestell */if(B?.k===k&&(!B.D.length||B.D[0].parent))return;raeume();const[lx,lz]=C.W.lager,O=[];B={D:[],sp:[],k};
 for(const[I,p,z]of[[IDS,PLATZ,0],[NEU.filter(k=>NEUE[k].wo!=='regenwald'&&!(k in NORDLEG)),PLATZ16,1]])if(I.some(i=>i in L)){const g=baue(L,z);B.D.push(...g.D);B.sp.push(...g.sp);O.push([lx+p[0],lz+p[1]])}
 for(const q of B.sp){q.legende=1;(C.W.sperren??=[]).push(q)}C.W.kahl('legenden',O.map(o=>[...o,1.6]));C.W.rode('legenden',O.map(o=>[...o,3]));C.S.K.fernNeu=true}

// ---------- Vorteile ----------
function werte(){if(!C||!C.st?.v5)return;const L=stand(v5()).tot,w=C.J.werte;/* Abzeichen: diese Arten jagt man leichter (abzeichen.js) */w.abz=new Set(Object.keys(L).filter(k=>LEGENDEN[k]).map(k=>LEGENDEN[k].art));if(L.geweih)w.leise*=.88;if(L.mond)w.puste=(w.puste||1)*.88;if(L.einauge)w.speerS*=1.1;if(L.alter)w.schutz*=.94;if(L.weiss)C.J.maxLeben+=10;const n=neuTot({tot:L});if(n>=5)w.puste=(w.puste||1)*.95;if(n>=10)C.J.maxLeben+=5;if(n>=15){w.speerS*=1.04;w.bogenS*=1.04}/* V22: mit den Tieren des Regenwalds geht die Reihe weiter */if(n>=25)C.J.maxLeben+=5;if(n>=30)w.puste=(w.puste||1)*.96;if(n>=35)w.leise*=.95;if(n>=40){w.speerS*=1.03;w.bogenS*=1.03}if(n>=45)C.J.maxLeben+=5;/* V23 */if(n>=50)C.J.maxLeben+=5;if(n>=55)w.puste=(w.puste||1)*.97;if(n>=60)w.leise*=.96;if(n>=65){w.speerS*=1.03;w.bogenS*=1.03}if(n>=70)C.J.maxLeben+=5;if(n>=75)w.schutz*=.97;if(n>=80)w.puste=(w.puste||1)*.97;if(n>=85)w.leise*=.96;if(n>=90)C.J.maxLeben+=10}

// ---------- Blatt ----------
function blatt(el){const v=v5(),L=stand(v);
 el.innerHTML=`<div class="wa-blatt lg-blatt"><p>${v.stand<AB?tx('spaeter'):t16('text')}</p><div class="wa-reihe">${ALLE.filter(k=>L.tot[k]||L.jetzt===k||dortLebt(k,L)).map(k=>{const t=L.tot[k],j=L.jetzt===k;return`<div class="wa-teil ${t?'laeuft':''}"><i>${Z[LEGENDEN[k].bild]}</i><strong>${t||j?nameVon(k):'?'}</strong><p>${t&&!(k in NEUE)?C.satz(tx('lohn.'+k)):t||j?C.satz(sage(k)):tx('unbekannt')}</p><small class="${t?'gut':''}">${t?ANDERS[k]?C.satz(t16(ANDERS[k])):tx('erlegt',t):j?tx(L.stufe<3?'stand':'dort',L.stufe+1):''}</small></div>`}).join('')}</div>${IDS.some(k=>L.tot[k]&&!L.wand?.[k])?`<p>${C.t('v12.wand.platz')}</p>`:''}<p><button class="knopf" data-blatt="abzeichen">${C.t('v22.abz.titel')}</button></p>${L.jetzt?`<p><button class="knopf" data-legende="lass">${tx('lass')}</button></p>`:''}</div>`;
 return tx('titel')}

export const legenden={name:'legenden',werte,
 // fuer Proben
 test:{verloren,hebe,beginne,lies,erlegt,stelle,fort,orte,baue:richte,tier:()=>tier},
 bereit(ctx){C=ctx},
 auf(){an=true;getreten=-1;gezeigt=0;tier=herde=null;richte()},
 ab(){raeume();an=false;tier=herde=null},
 leere(){raeume();tier=herde=nach=null;getreten=-1},
 erwacht(){if(an)richte()},
 selten(){
  if(!an)return;if(nach&&(nach.w.tot||hyp(nach.w.p.x-C.J.p.x,nach.w.p.z-C.J.p.z)>150)){if(!nach.w.tot){C.Lb.raus(nach.w);C.Lb.ohne(nach.h)}nach=null}richte();if(C.W.weit&&C.J.p.x<WUESTE.ab-300)stand(v5()).wueste=1;if(C.W.weit&&(C.W.tropisch||0)>.6&&C.J.p.x>REGENWALD.ab)stand(v5()).regenwald=1;if(C.W.weit&&C.W.meer(C.J.p.x,C.J.p.z)>-420)stand(v5()).kueste=1;if(C.S.mitglied)faerbeGast();if(!geht())return;const L=stand(v5()),p=C.J.p;if(!L.jetzt){if(herde)fort();return}
  if(L.stufe<3){const[x,z]=L.O[L.stufe];if(getreten!==L.stufe&&hyp(x-p.x,z-p.z)<120)treten(L.stufe);return}
  const[x,z]=L.O[3],d=hyp(x-p.x,z-p.z);
  const ritt=C.J.reitet?.h?.pferd?.legende===L.jetzt;if(ritt)return;/* man sitzt gerade auf ihm */
  if(!tier){if(d<DA&&(LEGENDEN[L.jetzt].klein||C.S.Nach.hol(LEGENDEN[L.jetzt].art))){if(AMUFER[L.jetzt]&&!stelleBei(x,z,0,60,1)){/* alter Stand, das Ufer liegt jetzt anderswo: die Spur beginnt neu */Object.assign(L,{stufe:0,O:orteUfer()||[],l:1});if(!L.O.length)L.jetzt=null;getreten=-1;C.sichern();return}stelle()}return}
  if(tier.verlor||tier.tot&&ANDERS[L.jetzt]){verloren();return}
  if(tier.weg||tier.tot&&!tier.meineT&&!tier.dakoT&&!tier.falleT){tier=herde=null;L.l=1;return}
  if(tier.tot)return;L.l=Math.max(.05,Math.min(1,tier.leben/tier.max));const e=hyp(tier.p.x-p.x,tier.p.z-p.z);if(nurNachts(C.S,L.jetzt)){if(e<25&&gesagt!==G.tag(v5())+1){gesagt=G.tag(v5())+1;C.meldung(t16('nachts'),'',7000)}if(d>WEG)fort();return}
  if(e<75&&!gezeigt&&!/ader|mondfuchs/.test(L.jetzt)){gezeigt=1;C.karte(nameVon(L.jetzt),C.satz(tx('sieht')),5200)}
  if(e>WEG&&d>WEG&&!tier.verhalten)fort()},
 tag(){const L=stand(v5());if(L.jetzt&&!tier)L.l=1;/* der Nimmersatt bedient sich nachts am Vorrat, bis man ihn stellt */if((L.jetzt==='nimmer'||L.jetzt==='langnase')&&geht()&&!tier){const v=C.D?.v;if(v&&v.vorrat>=6){v.vorrat-=2;C.D.stufe?.();C.meldung(t16('dieb',nameVon(L.jetzt)),'boese',7000)}}},
 suche(p){if(!geht())return null;const L=stand(v5());if(!L.jetzt)return null;if(L.stufe>2){const m=tier?.mf,q=m?.da&&!m.fund&&m.P[m.P.length-1];return q&&hyp(q[0]-p.x,q[1]-p.z)<2.6?{art:'legende',rang:8,text:t16('graben'),tu:hebe,halten:2.2}:null}const[x,z]=L.O[L.stufe],d=hyp(x-p.x,z-p.z);return d>NAH?null:{art:'legende',rang:8,text:tx('lies'),tu:lies,halten:.8}},
 suchRang:8,
 wahl(P,L){if(!darf()||!(P.fremd||P.d.amt==='jagd'||P.d.id==='dako'))return;
  const O=offen(v5()),sp=stand(v5()).spaeter||[],k=O.find(q=>!sp.includes(q))||sp.find(q=>O.includes(q))||O[0],Lb=C.Lb;L.push({t:tx('frage'),f:()=>Lb.seite(sage(k),[{t:tx('ja'),f:()=>{const ok=beginne(k);Lb.schluss();C.meldung(tx(ok?'los':'kalt'),ok?'gut':'')}},{t:tx('nein'),f:()=>Lb.schluss()}])})},
 marken(){{const L=dort();if(L)return[{x:L.O[3][0],z:L.O[3][1],zeichen:LEGENDEN[L.jetzt].bild,text:'',farbe:'#e9c46a'}]}if(!geht())return[];const L=stand(v5());if(!L.jetzt)return[];const q=LEGENDEN[L.jetzt],o=L.stufe>2&&tier&&!tier.tot&&hyp(tier.p.x-C.J.p.x,tier.p.z-C.J.p.z)<60?[tier.p.x,tier.p.z]:L.O[L.stufe];return[{x:o[0],z:o[1],zeichen:q.bild,text:'',farbe:'#e9c46a'}]},
 ziele(){if(!geht()&&!dort())return[];const L=stand(v5());return L.jetzt?[{text:L.stufe>2&&ANDERS[L.jetzt]?t16(ANDERS[L.jetzt]==='zahm'?'zaehme':'folge',nameVon(L.jetzt)):tx(L.stufe<3?'ziel':'zielTier',nameVon(L.jetzt),L.stufe+1),art:''}]:[]},
 blatt:{legenden:blatt},
 klick(b){if(b.dataset.legende!=='lass')return false;const L=stand(v5());fort();L.jetzt=null;L.stufe=0;L.O=[];L.ruht=G.tag(v5());C.sichern();C.zeige('legenden');return true},
 hoert:{erlegt(e){if(e.w&&e.w===tier)ANDERS[stand(v5()).jetzt]?verloren():erlegt()},gastErlegt(e){if(e.w&&e.w===tier)ANDERS[stand(v5()).jetzt]?verloren():erlegt()},
  // pferd.js: aufgesprungen, geschafft oder abgeworfen
  bestiegen(h){if(h.pferd?.legende){tier=herde=null}},
  gezaehmt(h){const L=stand(v5());if(h.pferd?.legende&&h.pferd.legende===L.jetzt)erlegt(t16('zahm'))},
  abgeworfen(e){const L=stand(v5());if(e.legende!==L.jetzt||!geht())return;const O=L.O[3];L.O[3]=[Math.round(e.p.x),Math.round(e.p.z)];stelle();if(tier){tier.p.copy(e.p);tier.yaw=tier.zy=e.yaw;tier.trau=2;tier.alarm=1.6;tier.setz('flucht')}else L.O[3]=O}}};
