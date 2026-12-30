// Legendaere Tiere: fuenf einmalige Tiere, von denen Jaeger und Fremde erzaehlen. Geruecht, drei Spuren, dann das Tier selbst.
//
// Stand v5.legenden={jetzt:Kennung|null, stufe:0..3 (3: die Faehrte fuehrt zum Lager des Tiers), O:[[x,z] x4], l:Leben 0..1, tot:{Kennung:Tag}, ruht:Tag}
// Lohn: ein Stueck am Trophaeengestell neben dem Geisterpfahl, ein kleiner dauerhafter Vorteil (werte(), nach ausruesten()), Ansehen, Gunst.
// Nur beim Gastgeber; Clan gegen Clan spielt ohne sie.
import {T} from './kern.js';import {Form,C as F,v3,teil} from './form.js';import {SCHNITZ} from './fremdlager.js';import {RI} from './lager.js';
import {Wesen,Herde} from './ki.js';import {WERTE} from './arten.js';import {Z} from './zeichen.js';import {V5} from './anschluss.js';import {ansehen} from './rang.js';import * as G from './segen.js';
const PI=Math.PI,hyp=Math.hypot,zf=(a,b)=>a+Math.random()*(b-a);
const tx=(k,...a)=>C.t('v12.legenden.'+k,...a);
// ton: Fellfarbe; gr: Groesse; leben, tempo, biss: Faktoren; rudel: gewoehnliche Tiere dabei
export const LEGENDEN={
 geweih:{art:'hirsch',ton:[.15,.17,.21],gr:1.2,leben:2.2,tempo:1.08,biss:1.2,rudel:0,bild:'hirsch12'},
 mond:{art:'wolf',ton:[5.2,5.4,5.8],gr:1.24,leben:2.6,tempo:1.05,biss:1.3,rudel:3,bild:'wolf'},
 einauge:{art:'loewe',ton:[.26,.27,.32],gr:1.16,leben:1.9,tempo:1.03,biss:1.25,rudel:0,bild:'tatze'},
 alter:{art:'baer',ton:[2.3,3.0,4.0],gr:1.17,leben:1.8,tempo:1,biss:1.25,rudel:0,bild:'baeren'},
 weiss:{art:'mammut',ton:[3.3,4.9,6.9],gr:1.16,leben:1.7,tempo:1,biss:1.2,rudel:0,bild:'mammut12'}};
export const IDS=Object.keys(LEGENDEN);
const AB=2,NAH=3.2,DA=165,WEG=340,RUHE=1;// ab Rang Jaeger; Spur lesen; Tier erscheint und verschwindet; Tage bis zur naechsten Geschichte
Z.mammut12??='<svg class="bild" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 20v-4.500M10.500 20v-4M16.500 20v-4M20 20v-7.500c0-3.800-2.800-6-6.300-6-1.500-2.300-4-3-6-2C5.500 5.500 4.500 8 4.500 11v5.500c0 1.700-.8 2.500-2 2.500M7 15.500c1.800.9 3.500.9 5 0M7.300 9.200v.1M5 13.500c1.300 2.700 3.700 3 5.300 1"/></svg>';
let C=null,an=false,B=null,tier=null,herde=null,getreten=-1,gezeigt=0;
const v5=()=>C.v5();
export function stand(v){let L=v.legenden;if(!L||typeof L!=='object'||Array.isArray(L))L=v.legenden={jetzt:null,stufe:0,O:[],l:1,tot:{},ruht:0};
 if(!L.tot||typeof L.tot!=='object')L.tot={};if(!Array.isArray(L.O))L.O=[];L.jetzt||=null;if(L.jetzt&&(!LEGENDEN[L.jetzt]||L.tot[L.jetzt]||L.O.length!==4||L.O.some(o=>!(isFinite(o?.[0])&&isFinite(o?.[1]))))){L.jetzt=null;L.stufe=0}
 if(!(L.stufe>=0&&L.stufe<=3))L.stufe=0;if(!(L.l>0&&L.l<=1))L.l=1;return L}
const geht=()=>an&&!C.S.gast&&!C.S.mitglied&&!v5().runde;
export const offen=v=>{const L=stand(v);return IDS.filter(k=>!L.tot[k])};
const darf=()=>{const v=v5(),L=stand(v);return geht()&&v.stand>=AB&&!L.jetzt&&G.tag(v)>=(L.ruht||0)&&offen(v).length>0};

// ---------- Orte ----------
// Weg vom Lager zum Tier: drei Spuren, dann sein Platz. Nicht an fremden Lagern, nicht im Wasser
function orte(){
 const{S,W}=C,[lx,lz]=W.lager,frei=(x,z)=>hyp(x-lx,z-lz)>95&&(W.plaetze||[]).every(p=>hyp(p.x-x,p.z-z)>85)&&W.hw(x,z)>.45&&W.normale(x,z).y>.86,grenze=W.weit?1e9:640;
 for(let n=0;n<60;n++){const a=Math.random()*2*PI,d=W.weit?zf(330,450):zf(260,380),O=[];
  for(const[t,s]of[[.42,zf(-45,45)],[.62,zf(-60,60)],[.82,zf(-45,45)],[1,0]]){const x=lx+Math.sin(a)*d*t+Math.cos(a)*s,z=lz+Math.cos(a)*d*t-Math.sin(a)*s;if(Math.abs(x)>grenze||Math.abs(z)>grenze)break;
   const o=S.platz(x,z,34,{wald:.6});if(!o||!frei(o[0],o[1]))break;O.push([Math.round(o[0]),Math.round(o[1])])}
  if(O.length===4)return O}
 return null}
function beginne(k){const O=orte();if(!O)return false;const L=stand(v5());Object.assign(L,{jetzt:k,stufe:0,O,l:1});getreten=-1;C.sichern();return true}
// Fussabdruecke an der Spur, sie zeigen zum naechsten Ort
function treten(i){const L=stand(v5()),q=LEGENDEN[L.jetzt],e=WERTE[q.art],ty=e.spur,s=({1:.085,2:.075,3:.21}[ty]||e.spurG[0]+e.spurG[1]*1.4)*q.gr*1.1,[ax,az]=L.O[i],[bx,bz]=L.O[i+1],y=Math.atan2(bx-ax,bz-az);
 for(let n=-8;n<26;n++){const w=Math.sin(n*.5)*.5,yy=y+Math.cos(n*.5)*.14,r=(n%2?1:-1)*({3:.42,5:.26}[ty]||.13)*q.gr,x=ax+Math.sin(y)*n*.85+Math.cos(y)*(w+r),z=az+Math.cos(y)*n*.85-Math.sin(y)*(w+r);C.S.Sp.neu(ty,x,z,yy,s)}
 getreten=i}
function lies(){const L=stand(v5()),q=LEGENDEN[L.jetzt];if(L.stufe>2)return;L.stufe++;C.S.ton.spiel('pfluecken0',.7);C.S.ton.tier(q.art,q.art==='wolf'?'heul':'droh',{x:L.O[L.stufe][0],y:C.W.hoehe(...L.O[L.stufe])+2,z:L.O[L.stufe][1]});
 C.meldung(tx(L.stufe<3?'spur'+L.stufe:'nah',tx('name.'+L.jetzt)),'gut',6500);C.sichern()}

// ---------- Das Tier ----------
function faerbe(w,q){const ton=new T.Color(...q.ton);for(const M of w.T.lod.flat()){const u=M.material.uniforms;if(u.uTonP)u.uTonP={value:ton}}}
// Gast im gemeinsamen Clan: Das Tier kommt vom Gastgeber, nur die Farbe des Fells muss es hier bekommen
const dort=()=>{const L=an&&C.S.mitglied&&!v5().runde&&stand(v5());return L&&L.jetzt&&L.stufe>2&&L.O?.[3]?L:null};
function faerbeGast(){const L=dort();if(!L)return;const q=LEGENDEN[L.jetzt];let b=null;for(const w of C.S.tiere)if(w.art===q.art&&!w.tot&&!w.jung&&w.gr>q.gr-.06&&hyp(w.p.x-L.O[3][0],w.p.z-L.O[3][1])<WEG&&(!b||Math.abs(w.gr-q.gr)<Math.abs(b.gr-q.gr)))b=w;if(b&&b.legende!==L.jetzt&&!C.S.tiere.some(w=>w.legende===L.jetzt&&!w.tot)){b.legende=L.jetzt;faerbe(b,q)}}
function stelle(){const{S}=C,L=stand(v5()),q=LEGENDEN[L.jetzt],[x,z]=L.O[3],h=herde=S.herde(q.art,0,x,z,{weit:1.2}),w=tier=new Wesen(S,q.art,x,z,undefined,h);S.tiere.push(w);
 w.w={...w.w,v:w.w.v.map(v=>v*q.tempo),biss:(w.w.biss||0)*q.biss,wut:Math.max(w.w.wut||0,WERTE[q.art].raub||q.art==='mammut'?.9:0),standhaft:q.art==='hirsch'?0:1};w.gr=q.gr;w.T.g.scale.setScalar(q.gr);w.max*=q.leben;w.leben=w.max*L.l;w.legende=L.jetzt;faerbe(w,q);
 for(let i=0;i<q.rudel;i++){const a=i*2.1+Math.random(),o=new Wesen(S,q.art,x+Math.sin(a)*zf(5,9),z+Math.cos(a)*zf(5,9),undefined,h);S.tiere.push(o)}}
function fort(){if(!herde)return;for(const w of herde.L)if(!w.tot&&!w.weg)C.Lb.raus(w);C.Lb.ohne(herde);tier=herde=null}
function erlegt(){const v=v5(),L=stand(v),k=L.jetzt;if(!k)return;L.tot[k]=G.tag(v);L.jetzt=null;L.stufe=0;L.O=[];L.l=1;L.ruht=G.tag(v)+RUHE;tier=herde=null;
 const g=ansehen(v,'legende');if(g)V5.ruf('ansehen',g,'legende');G.anlass(v,'legende');C.merke?.('legende',k);C.ausruesten();richte();C.S.ton.spiel('aufstieg',.9);C.karte(tx('name.'+k),C.satz(tx('lohn.'+k)),9000);C.sichern()}

// ---------- Trophaeen: ein Gestell neben dem Geisterpfahl ----------
const PLATZ=[-17.2,.6],BLICK=Math.atan2(17.2,-.6);
function baue(L){
 const{W}=C,[lx,lz]=W.lager,[X,Z_]=PLATZ,f=new Form,h=new Form,v=v3(Math.sin(BLICK),0,Math.cos(BLICK)),q=v3(v.z,0,-v.x),y0=W.hoehe(lx+X,lz+Z_),um=(a,b,c)=>v3(X,0,Z_).addScaledVector(v,a).addScaledVector(q,c).setY(y0+b),da=k=>k in L;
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
  f.rohr([um(.10,.90,o),um(.13,.66,o),um(.10,.40,o+.02)],[.030,.034,.008],[.60,.56,.50],1,{seg:7,sub:4});for(let r=0;r<6;r++)for(let k=0;k<7;k++){const w=k/7*2*PI+r,b=.88-r*.075;h.feder(um(.12+Math.cos(w)*.035,b,o+Math.sin(w)*.035),v3(v.x*Math.cos(w)*.3+q.x*Math.sin(w)*.3,-1,v.z*Math.cos(w)*.3+q.z*Math.sin(w)*.3).normalize(),v3(v.x*Math.cos(w)+q.x*Math.sin(w),0,v.z*Math.cos(w)+q.z*Math.sin(w)),.15,.036,r>4?[.30,.30,.31]:[.66,.65,.63])}}
 const D=[];for(const g of[f,h])if(g.z){const M=teil(g,C.S.mat,0,1,3);M.position.set(lx,0,lz);C.S.K.S.add(M);D.push(M)}
 return{D,k:Object.keys(L).sort().join(),sp:[-1.75,1.75].map(e=>[lx+X+q.x*e,lz+Z_+q.z*e,.2])}}
function raeume(){if(!B)return;for(const m of B.D){C.S.K.S.remove(m);m.geometry.dispose()}C.W.sperren=(C.W.sperren||[]).filter(q=>!q.legende);C.W.kahl('legenden',[]);C.W.rode('legenden',[]);B=null}
function richte(){const L=stand(v5()).tot,k=Object.keys(L).sort().join();if(!k){raeume();return}if(B?.k===k&&B.D[0].parent)return;raeume();B=baue(L);for(const q of B.sp){q.legende=1;(C.W.sperren??=[]).push(q)}const[lx,lz]=C.W.lager;C.W.kahl('legenden',[[lx+PLATZ[0],lz+PLATZ[1],1.6]]);C.W.rode('legenden',[[lx+PLATZ[0],lz+PLATZ[1],3]]);C.S.K.fernNeu=true}

// ---------- Vorteile ----------
function werte(){if(!C||!C.st?.v5)return;const L=stand(v5()).tot,w=C.J.werte;if(L.geweih)w.leise*=.88;if(L.mond)w.puste=(w.puste||1)*.88;if(L.einauge)w.speerS*=1.1;if(L.alter)w.schutz*=.94;if(L.weiss)C.J.maxLeben+=10}

// ---------- Blatt ----------
function blatt(el){const v=v5(),L=stand(v);
 el.innerHTML=`<div class="wa-blatt lg-blatt"><p>${tx(v.stand<AB?'spaeter':'text')}</p><div class="wa-reihe">${IDS.map(k=>{const t=L.tot[k],j=L.jetzt===k;return`<div class="wa-teil ${t?'laeuft':''}"><i>${Z[LEGENDEN[k].bild]}</i><strong>${t||j?tx('name.'+k):'?'}</strong><p>${t?C.satz(tx('lohn.'+k)):j?C.satz(tx('sage.'+k)):tx('unbekannt')}</p><small class="${t?'gut':''}">${t?tx('erlegt',t):j?tx(L.stufe<3?'stand':'dort',L.stufe+1):''}</small></div>`}).join('')}</div>${IDS.some(k=>L.tot[k]&&!L.wand?.[k])?`<p>${C.t('v12.wand.platz')}</p>`:''}${L.jetzt?`<p><button class="knopf" data-legende="lass">${tx('lass')}</button></p>`:''}</div>`;
 return tx('titel')}

export const legenden={name:'legenden',werte,
 // fuer Proben
 test:{beginne,lies,erlegt,stelle,fort,orte,baue:richte,tier:()=>tier},
 bereit(ctx){C=ctx},
 auf(){an=true;getreten=-1;gezeigt=0;tier=herde=null;richte()},
 ab(){raeume();an=false;tier=herde=null},
 leere(){raeume();tier=herde=null;getreten=-1},
 erwacht(){if(an)richte()},
 selten(){
  if(!an)return;richte();if(C.S.mitglied)faerbeGast();if(!geht())return;const L=stand(v5()),p=C.J.p;if(!L.jetzt){if(herde)fort();return}
  if(L.stufe<3){const[x,z]=L.O[L.stufe];if(getreten!==L.stufe&&hyp(x-p.x,z-p.z)<120)treten(L.stufe);return}
  const[x,z]=L.O[3],d=hyp(x-p.x,z-p.z);
  if(!tier){if(d<DA)stelle();return}
  if(tier.weg||tier.tot&&!tier.meineT&&!tier.dakoT&&!tier.falleT){tier=herde=null;L.l=1;return}
  if(tier.tot)return;L.l=Math.max(.05,Math.min(1,tier.leben/tier.max));const e=hyp(tier.p.x-p.x,tier.p.z-p.z);
  if(e<75&&!gezeigt){gezeigt=1;C.karte(tx('name.'+L.jetzt),C.satz(tx('sieht')),5200)}
  if(e>WEG&&d>WEG&&!tier.verhalten)fort()},
 tag(){const L=stand(v5());if(L.jetzt&&!tier)L.l=1},
 suche(p){if(!geht())return null;const L=stand(v5());if(!L.jetzt||L.stufe>2)return null;const[x,z]=L.O[L.stufe],d=hyp(x-p.x,z-p.z);return d>NAH?null:{art:'legende',rang:8,text:tx('lies'),tu:lies,halten:.8}},
 suchRang:8,
 wahl(P,L){if(!darf()||!(P.fremd||P.d.amt==='jagd'||P.d.id==='dako'))return;
  const O=offen(v5()),k=O[0],Lb=C.Lb;L.push({t:tx('frage'),f:()=>Lb.seite(tx('sage.'+k),[{t:tx('ja'),f:()=>{const ok=beginne(k);Lb.schluss();C.meldung(tx(ok?'los':'kalt'),ok?'gut':'')}},{t:tx('nein'),f:()=>Lb.schluss()}])})},
 marken(){{const L=dort();if(L)return[{x:L.O[3][0],z:L.O[3][1],zeichen:LEGENDEN[L.jetzt].bild,text:'',farbe:'#e9c46a'}]}if(!geht())return[];const L=stand(v5());if(!L.jetzt)return[];const q=LEGENDEN[L.jetzt],o=L.stufe>2&&tier&&!tier.tot&&hyp(tier.p.x-C.J.p.x,tier.p.z-C.J.p.z)<60?[tier.p.x,tier.p.z]:L.O[L.stufe];return[{x:o[0],z:o[1],zeichen:q.bild,text:'',farbe:'#e9c46a'}]},
 ziele(){if(!geht()&&!dort())return[];const L=stand(v5());return L.jetzt?[{text:tx(L.stufe<3?'ziel':'zielTier',tx('name.'+L.jetzt),L.stufe+1),art:''}]:[]},
 blatt:{legenden:blatt},
 klick(b){if(b.dataset.legende!=='lass')return false;const L=stand(v5());fort();L.jetzt=null;L.stufe=0;L.O=[];L.ruht=G.tag(v5());C.sichern();C.zeige('legenden');return true},
 hoert:{erlegt(e){if(e.w&&e.w===tier)erlegt()},gastErlegt(e){if(e.w&&e.w===tier)erlegt()}}};
