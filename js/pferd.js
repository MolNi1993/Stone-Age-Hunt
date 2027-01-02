// Weites Land: Wildpferde und Rentiere mit Futter anlocken, zureiten, rufen und reiten; ein verwaistes Mammutkalb grossziehen (V13).
// Zahme Tiere stehen in st.v5.weit.pferde [{name,gr,p:[x,z],art?}], ohne art ein Pferd. Mammut: waise 1 (steht noch allein draussen, trau: wie oft
// gefuettert), danach kalb {w: Wuchs 0..1, satt: Tag der letzten Fuetterung}, erwachsen ohne beides. J.reitet ist gesetzt, solange der Spieler im Sattel sitzt.
import {T,U} from './kern.js';import {Zahm} from './ki.js';import {Form,v3,teil} from './form.js';import {gerippe} from './gerippe.js';import {drinnen} from './modus.js';import {V5} from './anschluss.js';import {NEUE,faerbe} from './legenden2.js';
const V=T.Vector3,kl=T.MathUtils.clamp,ss=T.MathUtils.smoothstep,PI=Math.PI,zf=(a,b)=>a+Math.random()*(b-a),hyp=Math.hypot;
const dw=(a,b)=>{let d=(b-a)%(PI*2);if(d>PI)d-=PI*2;if(d<-PI)d+=PI*2;return d};
const FUTTER=['korn','wurzel','beere','kraut'],MEHR=3,WURF=34;
// je Art: wild 1 (laesst sich locken und zureiten), hoechst Zahl, zu Dauer des Zureitens s, trab und schritt m/s, hetz Anteil des Laufs, schnee Tempo im tiefen Schnee,
// last Zuschlag auf die Beute, platz Abstand beim Absitzen, nah Reichweite zum Aufsitzen, zahl Name der Zahl in v13.tier
export const TIER={
 pferd:{wild:w=>!w.legende||!C.S.gast&&!C.S.mitglied,hoechst:3,zu:8.5,trab:5.4,schritt:1.3,hetz:.92,schnee:.70,last:.35,platz:1.05,nah:2.7,atem:3.4},
 rentier:{wild:1,hoechst:3,zu:5.5,trab:4.4,schritt:1.2,hetz:.90,schnee:1,last:.15,platz:.95,nah:2.4,atem:3.0},
 // Der Unzaehmbare (legenden2.js): nur dieser eine, bockt laenger und haerter, wird dafuer kaum muede
 wildesel:{wild:w=>w.legende==='unzahm'&&!C.S.gast&&!C.S.mitglied,hoechst:1,zu:13.5,hart:1.22,trab:5.6,schritt:1.35,hetz:1,schnee:.78,last:.25,platz:1,nah:2.6,atem:1.3},
 mammut:{hoechst:1,trab:2.7,schritt:1.2,hetz:.90,schnee:.96,last:1,platz:2.3,nah:4.6,atem:4.5,stark:1}};
const KALB={gr:.34,gross:.80,tage:6,trau:2},artVon=h=>TIER[h.art]?h.art:'pferd',je=h=>TIER[artVon(h)],zu13=(k,...a)=>C.t('v13.tier.'+k,...a),zuArt=(h,k,...a)=>h.art==='pferd'?tx(k,...a):h.art==='wildesel'?C.t('v16.esel.'+k,...a):zu13(h.art+'.'+k,...a);
const zahmbar=w=>{const q=TIER[w.art]?.wild;return q===1||!!q&&!!q(w)};
const anzahl=art=>w5().pferde.filter(d=>(d.art||'pferd')===art).length,reitbar=h=>!h.pferd?.waise&&!h.pferd?.kalb;
// Sattelpunkt: Hoehe ueber den Fuessen und wie weit hinter der Mitte (mitritt.js rechnet ebenso). Beim Mammut [Knochen, Stelle, hoch, vor] in den Achsen des
// Brustknochens, sattel nennt dazu die Verschiebung zur Seite und legt die Lage des Brustkorbs in h.sitz5 ab (gestalt.js neigt die Figur mit). Man sitzt in der Mulde zwischen Widerrist und Schaedel, das Gesaess auf dem Fell (gemessen mit v14/werk/ritt14.js PROFIL)
const _u=new V,_l=new V;const SITZ={pferd:['lende',.55,.23,.24],rentier:['lende',.35,.21,.10],wildesel:['lende',.52,.21,.20],mammut:['brust',.5,.88,-.23,1]};
export function sattel(h){const[k,t,o,z,fest]=SITZ[artVon(h)];h.T.g.updateMatrixWorld();h.T.punkt(k,_s,t);
 if(fest){const M=h.T.B[k].matrixWorld,Q=h.sitz5??={q:new T.Quaternion,u:new V,f:new V,r:new V};Q.u.set(0,1,0).transformDirection(M);Q.f.set(0,0,1).transformDirection(M);Q.r.crossVectors(Q.u,Q.f).normalize();Q.q.setFromRotationMatrix(_m.makeBasis(Q.r,Q.u,Q.f));_s.addScaledVector(Q.u,o*h.gr).addScaledVector(Q.f,z*h.gr);
  h.satt=_s.y-h.p.y;const x=_s.x-h.p.x,q=_s.z-h.p.z,s=Math.sin(h.yaw),c=Math.cos(h.yaw);return[_s.y-h.p.y,-x*s-q*c,x*c-q*s]}
 h.satt=_s.y-h.p.y;/* legt sich das Tier in die Kurve, wandert der Sattel mit (h.kipp: links hoch ist plus) */const g=h.T.g.matrixWorld,u=_u.set(0,1,0).transformDirection(g);h.kipp=Math.asin(kl(_l.set(1,0,0).transformDirection(g).y,-.9,.9));
 const x=_s.x+u.x*o*h.gr-h.p.x,q=_s.z+u.z*o*h.gr-h.p.z,s=Math.sin(h.yaw),c=Math.cos(h.yaw);return[_s.y-h.p.y+u.y*o*h.gr,z,x*c-q*s]}
const FARBE={korn:[.42,.30,.10],wurzel:[.36,.20,.09],beere:[.30,.03,.05],kraut:[.10,.20,.05]};
let C=null,an=false,L=[],lock=null,futter=null,R=null;
const w5=()=>{const w=C.v5().weit??={};w.pferde??=[];return w},tx=(k,...a)=>C.t('v7.pferd.'+k,...a);
const vorMir=(x,z,weit,breit)=>{const J=C.J,ex=x-J.p.x,ez=z-J.p.z,d=hyp(ex,ez);return d<weit&&(d<.6||Math.abs(dw(Math.atan2(-Math.sin(J.yaw),-Math.cos(J.yaw)),Math.atan2(ex,ez)))<breit)};
const sichtbar=p=>{const J=C.J;return Math.abs(dw(Math.atan2(-Math.sin(J.yaw),-Math.cos(J.yaw)),Math.atan2(p.x-J.p.x,p.z-J.p.z)))<.95};
// ---------- Futter ----------
function haufen(art,x,z){const f=new Form,W=C.W,c=FARBE[art];for(let i=0;i<22;i++){const a=i*2.4,r=.05+.011*i,h=art==='korn'?.16:.07,X=Math.cos(a)*r,Z=Math.sin(a)*r;f.rohr([v3(X,.012,Z),v3(X*1.25+.05*Math.cos(a*3),h*.35,Z*1.25),v3(X*1.5+.09*Math.cos(a*3),.02+h*.3*(i%3)/2,Z*1.5+.05*Math.sin(a*5))],art==='korn'||art==='kraut'?.0035:.013,c,2,{seg:5,sub:2})}
 const m=teil(f,C.S.mat,0,1,3);m.position.set(x,W.hoehe(x,z),z);C.K.S.add(m);return{m,x,z,art}}
function futterWeg(){if(futter){C.K.S.remove(futter.m);futter=null}}
const essen=()=>FUTTER.find(a=>C.D.hab(a)>0);
// das Wildpferd, das man meint: vor einem, nicht auf der Flucht
function meint(){let b=null,bs=1e9;for(const w of C.S.tiere){if(!zahmbar(w)||w.jung||w.tot||w.weg||w.zu==='flucht')continue;const d=hyp(w.p.x-C.J.p.x,w.p.z-C.J.p.z);if(d<WURF&&vorMir(w.p.x,w.p.z,WURF,.42+1/d)&&d-(w.trau||0)*4<bs){b=w;bs=d-(w.trau||0)*4}}return b}
function wirf(w,art){const J=C.J,d=hyp(w.p.x-J.p.x,w.p.z-J.p.z),t=(w.trau||0),k=Math.min([.42,.6,.78][t]??.8,(d-1.7)/d),x=w.p.x+(J.p.x-w.p.x)*k,z=w.p.z+(J.p.z-w.p.z)*k;
 C.D.gib(art,-1);C.Lb.G?.ziel?.();futterWeg();futter=haufen(art,x,z);C.S.ton.spiel('pfluecken0',.6);lock={w,t:55,ph:'hin',f:0};w.lockt=lockt;w.verhalten='lockt';w.alarm=0;w.setz('grasen')}
// Verhalten des angelockten Pferds, laeuft in Wesen.schritt
function lockt(dt,d){const o=this.o,J=C.J,l=lock;o.fressen=0;o.blick=null;if(!l||l.w!==this){this.verhalten=null;return}
 if(l.ph==='hin'&&futter){const e=hyp(futter.x-this.p.x,futter.z-this.p.z);if(e>1.15*this.gr+.25){this.nah(new V(futter.x,0,futter.z),e>7?2.6:1.25);if(this.v<.2)o.blick=this.blickzu(J.p)}else{this.vz=0;this.ziel=null;l.ph='frisst';l.f=0}}
 else if(l.ph==='frisst'){this.vz=0;this.ziel=null;o.fressen=1;if((l.f+=dt)>5.5){this.trau=(this.trau||0)+1;futterWeg();l.ph='schaut';l.t=Math.max(l.t,this.trau>=MEHR?90:45);C.meldung(tx('traut')[Math.min(MEHR,this.trau)-1],'gut');this.S.ton?.tier(this.art,'ruhe',this.p)}}
 else{this.vz=0;this.ziel=null;o.blick=this.blickzu(J.p);this.zy=Math.atan2(J.p.x-this.p.x,J.p.z-this.p.z)}}
function schreck(sag){const l=lock;lock=null;futterWeg();if(!l)return;const w=l.w;w.verhalten=null;if(w.tot)return;if(sag){w.trau=Math.max(0,(w.trau||0)-1);w.alarm=1.6;w.setz('flucht');w.herde.panik=1.5;C.meldung(zuArt(w,'erschrickt'),'boese')}}
// ---------- Zahme Pferde ----------
function stelle(d,x,z,yaw){const h=new Zahm(C.S,TIER[d.art]?d.art:'pferd',x,z,yaw??Math.random()*6.28,{gr:d.gr});if(d.waise||d.kalb){h.jung=1;d.gr=kalbGr(d);h.gr=d.gr;h.T.kalb(d.gr)}h.kind=1;h.wasser=1;h.pferd=d;if(NEUE[d.legende])faerbe(h,NEUE[d.legende]);h.zu5='da';h.anker=[x,z];h.t5=zf(2,6);h.tu=tu;L.push(h);return h}
// zu mehreren (S.mit): h.mitR ist gesetzt, solange ein Mitspieler darauf sitzt (mitritt.js), und jeder hat sein eigenes zuletzt gerittenes
let meins='';
const deins=()=>C.S.mit>0&&L.find(h=>!h.mitR&&reitbar(h)&&h.pferd?.name===meins)||w5().pferde.reduce((b,d)=>b||L.find(h=>!h.mitR&&h.pferd===d&&reitbar(h)),null)||L.find(h=>!h.mitR&&reitbar(h));
// was ein Pferd ohne Reiter tut
function tu(dt){const h=this,J=C.J,d=hyp(J.p.x-h.p.x,J.p.z-h.p.z),o=h.o;if(h===J.reitet?.h){h.nah(h.weit5,h.tempo5);return}
 if(h.zu5==='kommt'){const q=h.wem||J.p,e=h.wem?hyp(q.x-h.p.x,q.z-h.p.z):d,da=h.geh(q.x,q.z,e>14?13:4.2,3.2);if(e>5)h.o.blick=null;if(da||(h.kT-=dt)<0){h.zu5='da';h.wem=null;h.anker=[h.p.x,h.p.z];h.t5=zf(3,7)}return}
 h.t5-=dt;if(h.pferd?.waise||h.pferd?.kalb){if(kalbTut(h,dt,d))return}
 // Raubtiere: weg von ihnen
 let F=null,fd=24;if(!je(h).stark)for(const w of C.S.tiere)if(!w.tot&&w.w.raub){const e=hyp(w.p.x-h.p.x,w.p.z-h.p.z);if(e<fd){fd=e;F=w}}
 if(F){const a=Math.atan2(h.p.x-F.p.x,h.p.z-F.p.z);h.geh(h.p.x+Math.sin(a)*18,h.p.z+Math.cos(a)*18,11,1,1);h.anker=[h.p.x,h.p.z];return}
 if(h.zu5==='geht'){if(h.geh(...h.zu6,1.35,.8)||h.t5<0){h.zu5='da';h.t5=zf(5,14)}return}
 if(d<4.5&&J.tempo<4){o.blick=h.blickzu(J.p);return}
 o.fressen=1;if(h.t5<0&&d<300){const a=Math.random()*6.283,r=zf(3,9),x=h.anker[0]+Math.sin(a)*r,z=h.anker[1]+Math.cos(a)*r;if(C.W.hw(x,z)>.2){h.zu5='geht';h.zu6=[x,z];h.t5=9}else h.t5=2}}
// ein kurzer Pfiff auf zwei Toenen
function pfiff(){const t=C.S.ton,a=t.ac;if(t.hat('pfiff')){t.spiel('pfiff',1.2);return}if(!a||a.state!=='running'||t.stumm)return;const o=a.createOscillator(),g=a.createGain(),n=a.currentTime;o.type='sine';o.frequency.setValueAtTime(1500,n);o.frequency.exponentialRampToValueAtTime(2350,n+.16);o.frequency.setValueAtTime(2350,n+.22);o.frequency.exponentialRampToValueAtTime(1750,n+.52);g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(.10*(t.vol?.alles??1),n+.03);g.gain.setValueAtTime(.09*(t.vol?.alles??1),n+.42);g.gain.linearRampToValueAtTime(0,n+.56);o.connect(g).connect(a.destination);o.start(n);o.stop(n+.6)}
function ruf(){const h=deins(),J=C.J;if(!h||J.reitet||drinnen(J.p))return;pfiff();let d=hyp(h.p.x-J.p.x,h.p.z-J.p.z);
 // von weit her: es taucht hinter dem Spieler auf und kommt angaloppiert
 if(d>130||drinnen(h.p)){let b=null;for(let i=0;i<40&&!b;i++){const a=J.yaw+zf(-1.5,1.5),r=zf(55,85),x=J.p.x+Math.sin(a)*r,z=J.p.z+Math.cos(a)*r;if(C.W.hw(x,z)>.3&&C.W.normale(x,z).y>.85)b=[x,z]}if(b){h.p.set(b[0],C.W.hoehe(...b),b[1]);h.v=0;h.yaw=h.zy=Math.atan2(J.p.x-b[0],J.p.z-b[1]);h.g_=null}}
 h.zu5='kommt';h.kT=26;h.wem=null;C.S.mitRuf?.(h.pferd.name,h.p);setTimeout(()=>{if(L.includes(h))C.S.ton.tier(h.art,'ruhe',h.p)},700);C.meldung(tx('kommt',h.pferd.name),'gut')}
// ---------- Mammutkalb ----------
const kalbGr=d=>+(KALB.gr+(KALB.gross-KALB.gr)*(d.kalb?.w||0)).toFixed(3),heute=()=>C.S.Uhr.tag;
// Es frisst aus der Hand, bis es satt ist
function fuettere(h,art){C.D.gib(art,-1);C.S.ton.spiel('pfluecken0',.6);h.frisst=4.2;h.folgt=0;h.gibt=1;C.J.greif=1}
function satt(h){const d=h.pferd;h.gibt=0;C.S.ton.spiel('mammut_grollen',.7,h.p,1.35);
 if(d.waise){d.trau=(d.trau||0)+1;if(d.trau<KALB.trau){C.meldung(zu13('mammut.neugierig'),'gut');C.sichern();return}
  const N=zu13('mammut.namen'),P=w5().pferde,frei=N.filter(n=>!P.some(p=>p.name===n));delete d.waise;delete d.trau;d.name=(frei.length?frei:N)[Math.floor(Math.random()*(frei.length||N.length))];d.kalb={w:0,satt:heute()};h.folgt=1;
  C.S.ton.spiel('erfolg',.8);C.karte(zu13('mammut.deins',d.name),C.satz(zu13('mammut.deinsText')),8000);C.D.ep(40);C.Lb.sichern();C.sichern();return}
 const k=d.kalb;if(!k)return;d.kalb={w:Math.min(1,+(k.w+1/KALB.tage).toFixed(3)),satt:heute()};
 if(d.kalb.w>=.999){delete d.kalb;d.gr=KALB.gross;const i=L.indexOf(h),x=h.p.x,z=h.p.z,y=h.yaw;L.splice(i,1);h.weg5=1;h.fort();stelle(d,x,z,y);C.S.ton.spiel('erfolg',.8);C.karte(zu13('mammut.gross',d.name),C.satz(zu13('mammut.grossText')),8000);C.D.ep(60)}
 else{const g=kalbGr(d);d.gr=g;h.gr=g;h.T.kalb(g);C.meldung(zu13('mammut.satt',d.name),'gut')}C.Lb.sichern();C.sichern()}
// was ein Kalb tut; false: dasselbe wie jedes zahme Tier
function kalbTut(h,dt,d){const J=C.J,o=h.o,w=h.pferd.waise;
 if(h.frisst>0){h.vz=0;h.ziel=null;o.fressen=0;o.ruessel=.35+.35*Math.sin(h.frisst*2.4);o.blick=h.blickzu(J.p);h.zy=Math.atan2(J.p.x-h.p.x,J.p.z-h.p.z);if((h.frisst-=dt)<=0){if(d<9)satt(h);h.gibt=0}return true}
 if(w){// allein draussen: scheu, solange jemand rennt, neugierig, wenn es schon einmal gefressen hat
  if(d<16&&(J.tempo>4.2||J.ziel)&&!J.reitet){const a=Math.atan2(h.p.x-J.p.x,h.p.z-J.p.z);h.geh(h.p.x+Math.sin(a)*9,h.p.z+Math.cos(a)*9,3.6,1);h.anker=[h.p.x,h.p.z];return true}
  if(h.pferd.trau&&d<22&&d>3.6&&J.tempo<3){h.geh(J.p.x,J.p.z,1.5,3.2);h.anker=[h.p.x,h.p.z];return true}
  if(d<14){o.blick=h.blickzu(J.p);h.vz=0;return true}return false}
 // Der Weg nach Hause: es bleibt dicht bei dem, der es gefuettert hat
 if(h.folgt){const[lx,lz]=C.W.lager,e=hyp(h.p.x-lx,h.p.z-lz);/* der Gastgeber fuehrt das Kalb, er muss wissen, wem es nachlaeuft */if(C.S.gast&&(h.rufT=(h.rufT||0)-dt)<0){h.rufT=6;C.S.mitRuf?.(h.pferd.name,h.p)}if(e<30){h.folgt=0;h.anker=[h.p.x,h.p.z];C.meldung(zu13('mammut.daheim',h.pferd.name),'gut');return false}
  if(d>130){const q=C.S.platz(lx+20,lz+16,10);h.p.set(q[0],C.W.hoehe(q[0],q[1]),q[1]);h.g_=null;h.v=0;h.folgt=0;h.anker=[q[0],q[1]];C.meldung(zu13('mammut.vor',h.pferd.name),'gut');return true}
  if(d>5)h.geh(J.p.x,J.p.z,d>13?6.4:2.6,4);else{h.vz=0;o.blick=h.blickzu(J.p)}return true}
 return false}
// Ab dem dritten Tag steht irgendwann ein verwaistes Kalb neben seiner toten Mutter in der Steppe
let knochen=null;
function mutter(d){knochen?.weg?.();knochen=null;if(!d)return;const[x,z]=d.k||d.p;knochen=gerippe(C.S,{art:'mammut',x,z,yaw:(d.saat||7)%6.28,gr:1,saat:d.saat||7})}
function waise(){const w=w5(),t=heute(),h=C.S.Uhr.stunde;if(C.S.gast||C.S.mitglied||anzahl('mammut')||drinnen(C.J.p)||t<3)return;w.waiseT??=t+1+Math.floor(Math.random()*3);if(t<w.waiseT||h<8||h>17||C.v5().kaempfe?.length)return;
 const[lx,lz]=C.W.lager,n=new V;for(let i=0;i<60;i++){const a=Math.random()*6.283,r=zf(280,460),x=lx+Math.sin(a)*r,z=lz+Math.cos(a)*r;if(C.W.hw(x,z)<.6||C.W.normale(x,z,n).y<.94||C.W.maske(x,z,0)>.3||C.W.plaetze.some(p=>hyp(p.x-x,p.z-z)<140)||hyp(C.J.p.x-x,C.J.p.z-z)<120)continue;
  const d={name:'',gr:KALB.gr,art:'mammut',waise:1,trau:0,p:[+(x+4.2).toFixed(1),+(z+2).toFixed(1)],k:[+x.toFixed(1),+z.toFixed(1)],saat:1+Math.floor(Math.random()*9000)};w.pferde.push(d);stelle(d,...d.p);mutter(d);C.S.ton.spiel('mammut_grollen',.5,undefined,1.3);C.karte(zu13('mammut.waise'),C.satz(zu13('mammut.waiseText')),9000);C.sichern();return}}
// kaempft er gegen uns? Gaeste kennen das Gefecht nicht, dort zaehlt die Feindschaft
const gegenUns=k=>{const o=k.kopf,G=o.G;return G?!!G.ich&&o.s!==G.ich:C.St.feind('clan',k.partei)};
// ---------- Im Sattel ----------
const _s=new V,_m=new T.Matrix4;
class Ritt{
 constructor(h,wild){this.h=h;this.wild=wild;this.t=0;this.b=0;this.bv=0;this.st=.8;this.je=je(h);this.want=h.yaw;this.kraft=100;this.y=null;h.tempo5=0;h.weit5=new V;h.geritten=1;h.zu5='da';this.tun={art:'absitzen',text:tx('ab'),tu:()=>absitzen()}}
 reite(dt){const J=C.J,h=this.h,k=J.taste,W=C.W;this.t+=dt;J.t+=dt;J.vers=0;J.hock=0;k.hock=0;k.sprung=0;J.luft=100;if(J.schw){J.schw=0;J.unter=false;J.zeig()}J.lahm=0;
  if(J.leben<=0||drinnen(h.p)){absitzen();return}
  let x=(k.r?1:0)-(k.l?1:0)+(J.stick?.[0]||0),f=(k.v?1:0)-(k.z?1:0)-(J.stick?.[1]||0);const l=hyp(x,f);if(l>1){x/=l;f/=l}
  let vz=0;const zielt=J.ziel&&!J.wneu,A=this.je,sn=1-(1-A.schnee)*ss(U.uSchnee.value,.45,.85);
  if(this.wild){if(this.zureiten(dt,x))return;vz=this.wv}
  else{const hetz=k.lauf&&f>.2&&this.kraft>3&&!this.mued&&!zielt;this.kraft=kl(this.kraft+(hetz?-A.atem:7)*dt,0,100);if(this.kraft<=3)this.mued=1;if(this.kraft>35)this.mued=0;J.kraft=this.kraft;
   if(zielt){if(Math.abs(x)>.15)this.want=h.yaw-x*.8;vz=f<-.2?0:f>.1?Math.max(A.trab*.89,Math.min(this.vA||0,h.w.v[2]*.86))*sn:0}
   else if(f>.08||Math.abs(x)>.3&&f>-.2){const s=Math.sin(J.yaw),c=Math.cos(J.yaw);this.want=Math.atan2(-s*f+c*x,-c*f-s*x);vz=(hetz?h.w.v[2]*A.hetz:l<.55?A.schritt:A.trab)*sn;this.vA=vz}
   else{vz=0;this.want=h.yaw;this.vA=0}
   }
  h.weit5.set(h.p.x+Math.sin(this.want)*9,0,h.p.z+Math.cos(this.want)*9);h.tempo5=vz;h.schritt(dt);if(J.reitet!==this)return;this.hufe(h);if(A.stark)this.stampft(dt);
  // Sattelhoehe aus dem Ruecken, geglaettet: im Galopp wiegt es, statt zu ruetteln
  const[y,hint,quer]=sattel(h);this.y=this.y===null?y:this.y+(y-this.y)*(1-Math.exp(-dt*11));
  J.p.set(h.p.x-Math.sin(h.yaw)*hint+Math.cos(h.yaw)*quer,h.p.y+this.y+.80-1.66,h.p.z-Math.cos(h.yaw)*hint-Math.sin(h.yaw)*quer);
  J.v.set(Math.sin(h.yaw)*h.v,0,Math.cos(h.yaw)*h.v);J.tempo=h.v;J.boden=true;J.lande=0;J.bew+=(0-J.bew)*(1-Math.exp(-dt*6));J.laerm=.25+.75*kl(h.v/13,0,1);
  J.waffen(dt,false);J.nah?.takt(dt);J.kamera(dt,h.v>9);if(J.leben<J.maxLeben&&(J.ruhe=(J.ruhe||0)+dt)>7)J.leben=Math.min(J.maxLeben,J.leben+dt*2.2)}
 // Hufschlag genau dann, wenn ein Huf aufsetzt: Schritt im Viertakt, Trab im Zweitakt (zwei Beine zugleich), Galopp mit Pause in der Schwebe
 hufe(h){let n=0,vorn=0;for(const b of h.T.b){if(b.boden&&!b.stand5){n++;if(b.w==='v')vorn=1}b.stand5=b.boden}if(!n||h.v<.35)return;
  const g=kl((h.v-1)/12,0,1),t=C.S.ton,W=C.W;if(W.hw(h.p.x,h.p.z)<-.05){t.spiel('platsch_klein',.16+.2*g,h.p,.9);return}
  const s=U.uSchnee.value>.4;if(h.w.schwer){t.spiel('stampf',(.32+.4*kl((h.v-1)/6,0,1))*(s?.6:1),h.p,.95);if(h===C.J.reitet?.h&&h.v>4)C.J.schuettel=Math.max(C.J.schuettel||0,.10);return}
  t.spiel('huf',(.24+.42*g)*(n>1?1.2:1)*(vorn?1.08:.9)*(s?.55:1),h.p,(vorn?1.02:.92)*(s?.78:1))}
 // Mammut: Wer ihm im Weg steht, fliegt. Nur Raubtiere und Leute, die gegen uns kaempfen
 stampft(dt){const h=this.h,S=C.S,J=C.J;if(h.v<3)return;const r=1.7*h.gr/.8,x=h.p.x+Math.sin(h.yaw)*1.9*h.gr/.8,z=h.p.z+Math.cos(h.yaw)*1.9*h.gr/.8,w=kl(h.v/6.5,.4,1.1);
  for(const k of S.kaempfer){if(k.tot||k.partei==='clan'||!k.kopf?.dabei||!gegenUns(k)||hyp(k.p.x-x,k.p.z-z)>r||S.zeit-(k.stampfT??-9)<1.6)continue;k.stampfT=S.zeit;S.ton.spiel('treffer_holz',.7,k.p,.5);k.schaden(58*w,'keule',J);if(!k.tot)k.kopf?.taumelt?.(2)}
  for(const q of S.tiere){if(q.tot||!q.w.raub||hyp(q.p.x-x,q.p.z-z)>r||S.zeit-(q.stampfT??-9)<1.6)continue;q.stampfT=S.zeit;q.treffer('Brust',70*w,_s.set(Math.sin(h.yaw),0,Math.cos(h.yaw)).clone(),J)}
  C.W.wall?.druecke?.(h,w)}
 // Das Wildpferd bockt: gegen die Neigung halten. true, wenn es vorbei ist
 zureiten(dt,x){const J=C.J,g=[.62,.92,1.2][C.ein.grad??1]*(this.je.hart||1),h=this.h;if((this.st-=dt)<0){this.st=zf(.8,1.5);this.bv+=(Math.random()<.5?-1:1)*zf(.55,1)*g;this.want=h.yaw+zf(-1.5,1.5);this.wv=zf(3.5,10);h.T.zuck=.7;J.schuettel=Math.max(J.schuettel,.75);C.S.ton.tier(h.art,Math.random()<.4?'alarm':'ruhe',h.p)}
  this.wv??=4;this.bv+=(this.b*1.1*g-x*2.4-this.bv*1.5)*dt;this.b+=this.bv*dt;J.roll=this.b*.42;const e=document.querySelector('#pferdhalt');if(e){e.hidden=false;e.style.setProperty('--b',kl(this.b,-1,1));e.style.setProperty('--f',Math.min(1,this.t/this.je.zu))}
  if(Math.abs(this.b)>1){abwurf();return true}
  if(this.t>this.je.zu){this.wild=false;J.roll=0;haltAus();gezaehmt(h);this.want=h.yaw}return false}}
const haltAus=()=>{const e=document.querySelector('#pferdhalt');if(e)e.hidden=true};
function aufsitzen(h,wild){const J=C.J;J.ziel=0;J.zug=J.wurf=0;J.taste.hock=0;J.reitet=new Ritt(h,wild);J.yaw=h.yaw+PI;J.pit=-.08;C.S.ton.spiel('sprung',.4);C.S.La?.tuch(.45);h.wem=null;if(!wild){meins=h.pferd.name;const P=w5().pferde,i=P.indexOf(h.pferd);if(i>0&&!(C.S.mit>0)){P.splice(i,1);P.unshift(h.pferd)}h.art==='mammut'?C.tipp('mammut13',zu13('mammut.tippReiten')):C.tipp('reiten7',tx('tippReiten'))}}
function platzNeben(h){const W=C.W,m=je(h).platz/1.05;for(let[a,r]of[[1.57,1.05],[-1.57,1.05],[2.4,1.3],[-2.4,1.3],[PI,1.7]]){r*=m;const x=h.p.x+Math.sin(h.yaw+a)*r,z=h.p.z+Math.cos(h.yaw+a)*r;let ok=true;W.stamm(x,z,1,(X,Z,q)=>{if(hyp(X-x,Z-z)<q+.3)ok=false});if(ok)return[x,z]}return[h.p.x,h.p.z]}
function absitzen(){const J=C.J,r=J.reitet;if(!r)return;const h=r.h,pit=J.pit,yaw=J.yaw;J.reitet=null;haltAus();h.geritten=0;h.nah(null,0);h.zu5='da';h.anker=[h.p.x,h.p.z];h.t5=zf(4,8);J.roll=0;const[x,z]=platzNeben(h);J.setze(x,z,yaw);J.pit=pit;J.kraft=Math.max(J.kraft,60);if(h.pferd&&!C.S.gast)h.pferd.p=[+h.p.x.toFixed(1),+h.p.z.toFixed(1)]}
function abwurf(){const J=C.J,r=J.reitet,h=r.h,s=Math.sign(r.b)||1,S=C.S,yaw=h.yaw,p=h.p.clone(),gr=h.gr;absitzen();J.v.set(Math.cos(yaw)*-s*2.4,3.2,Math.sin(yaw)*s*2.4);J.boden=false;J.p.y+=.5;J.schaden(6,'sturz');C.meldung(tx('abgeworfen'),'boese');
 // es ist wieder wild, kennt den Spieler aber
 const i=L.indexOf(h);if(i>=0)L.splice(i,1);h.fort();if(h.pferd?.legende){V5.ruf('abgeworfen',{legende:h.pferd.legende,p,yaw});return}if(S.mitTier){S.mitTier.gib(h.art,p,gr);return}const H=S.herde(h.art,1,p.x,p.z),w=H.L[0];w.p.copy(p);w.yaw=w.zy=yaw;w.gr=gr;w.T.g.scale.setScalar(gr);w.trau=MEHR-1;w.alarm=1.6;w.setz('flucht')}
function gezaehmt(h){const P=w5().pferde,N=zuArt(h,'namen'),frei=N.filter(n=>!P.some(p=>p.name===n)),d=h.pferd;d.name=(frei.length?frei:N)[Math.floor(Math.random()*(frei.length||N.length))];meins=d.name;d.p=[+h.p.x.toFixed(1),+h.p.z.toFixed(1)];h.wild=0;C.S.mit>0?P.push(d):P.unshift(d);C.S.ton.spiel('erfolg',.8);C.karte(zuArt(h,'deins',d.name),C.satz(zuArt(h,'deinsText')),7000);if(h.art==='pferd'&&anzahl('pferd')===1)C.merke?.('pferd',d.name);C.D.ep(40);C.Lb.sichern();C.sichern();V5.ruf('gezaehmt',h)}
function spring(w){const S=C.S,gr=w.gr,x=w.p.x,z=w.p.z,yaw=w.yaw;lock=null;futterWeg();w.verhalten=null;const h0=w.herde,i=h0.L.indexOf(w);S.mitTier?.nimm(w);C.Lb.raus(w);if(i>=0)h0.L.splice(i,1);const h=stelle({name:'',gr:+gr.toFixed(3),p:[x,z],...w.art==='pferd'?{}:{art:w.art},...w.legende?{legende:w.legende}:{}},x,z,yaw);h.wild=1;V5.ruf('bestiegen',h);aufsitzen(h,true);C.meldung(C.satz(tx('halten')),'gut')}

// Wer geduckt, langsam und gegen den Wind kommt, beunruhigt Wildpferde nur halb so schnell. Nach einem Schuss gilt das nicht
function schleiche(){const J=C.J,ok=!J.reitet&&J.hock>.5&&J.tempo<2.2&&!J.ziel&&J.t-(J.letzt??-99)>12,w=U.uWind.value,l=hyp(w.x,w.y)||1;
 for(const h of C.S.tiere){if(!TIER[h.art]?.wild||!zahmbar(h)||h.tot)continue;const a=h.a7??h.alarm;if(ok&&h.alarm>a&&h.d<120&&h.d>5){const wind=((h.p.x-J.p.x)*w.x+(h.p.z-J.p.z)*w.y)/(l*(h.d||1));if(wind<.35)h.alarm=a+(h.alarm-a)*.35}h.a7=h.alarm}}
export const pferd={name:'pferd',suchRang:27,
 alle:()=>L,ruf5:()=>ruf(),lock:()=>lock,spring5:w=>spring(w),aufsitzen5:h=>aufsitzen(h,false),absitzen5:()=>absitzen(),deins,
 bereit(ctx){C=ctx;/* wer Beute zerlegt und ein Reittier dabei hat, bringt mehr heim (spiel.js zerlege) */C.S.traglast=p=>{let b=0,wer=null;for(const h of L){const l=je(h).last;if(l>b&&reitbar(h)&&!h.wild&&!h.mitR&&hyp(h.p.x-p.x,h.p.z-p.z)<45){b=l;wer=h.pferd.name}}return b?{k:b,wer}:null};const e=document.createElement('div');e.id='pferdhalt';e.hidden=true;e.innerHTML='<i></i><b></b>';document.querySelector('#hud').append(e)},
 auf(){an=true;L=[];for(const d of w5().pferde){let[x,z]=d.p;if(C.W.hw(x,z)<.1)[x,z]=C.S.platz(...C.W.lager,20);stelle(d,x,z)}mutter(w5().pferde.find(d=>d.waise))},
 ab(){an=false;if(C.J.reitet)absitzen();schreck(false);this.merk()},
 merk(){if(C.S.mitglied)return;for(const h of L)if(h.pferd?.name||h.pferd?.waise)h.pferd.p=[+h.p.x.toFixed(1),+h.p.z.toFixed(1)]},
 leere(){if(C.J.reitet){C.J.reitet=null;haltAus();C.J.roll=0}lock=null;futterWeg();L=[];mutter()},
 // zu mehreren: Die Liste im Stand hat sich geaendert
 gleich(){if(!an)return;const P=w5().pferde;for(const h of[...L])if(!h.wild&&h!==C.J.reitet?.h&&(!P.includes(h.pferd)||h.jung&&reitbar(h)/* beim Mitspieler gross geworden */)){L.splice(L.indexOf(h),1);h.weg5=1;h.fort()}for(const h of L)if(h.pferd.kalb&&Math.abs(kalbGr(h.pferd)-h.gr)>.02){h.gr=h.pferd.gr=kalbGr(h.pferd);h.T.kalb(h.gr)}for(const d of P)if(d?.p&&!L.some(h=>h.pferd===d))stelle(d,...d.p)},
 // ein Mitspieler hat es gerufen; wem: dessen Ort, der sich mitbewegt
 komm(h,wem,p){if(h.geritten)return;if(p&&hyp(p[0]-h.p.x,p[1]-h.p.z)>25){h.p.set(p[0],C.W.hoehe(...p),p[1]);h.v=0;h.g_=null}h.zu5='kommt';h.kT=26;h.wem=wem},
 hufe5:h=>Ritt.prototype.hufe(h),
 // Gaeste: Wo ein Pferd steht, sagt der Gastgeber
 folge(){for(const h of L){if(h.wild||h.geritten||h.folgt||h.zu5==='kommt')continue;const[x,z]=h.pferd.p,e=hyp(x-h.p.x,z-h.p.z);if(e>60){h.p.set(x,C.W.hoehe(x,z),z);h.anker=[x,z];h.g_=null}else if(e>5){h.anker=[x,z];h.zu6=[x,z];h.zu5='geht';h.t5=12}}},
 schritt(dt){const l=lock,J=C.J;schleiche();if(!l)return;const w=l.w,d=hyp(w.p.x-J.p.x,w.p.z-J.p.z);
  if(w.tot||w.weg||!C.S.tiere.includes(w)){lock=null;futterWeg();return}
  // ruhig bleiben: nicht rennen, nicht zielen, nichts Lautes
  if(J.tempo>3.7&&d<30||J.ziel&&d<40||w.zu==='flucht'){schreck(w.zu!=='flucht');return}
  for(const q of w.herde.L){q.alarm=Math.min(q.alarm,q===w?.05:.28)}w.herde.panik=Math.min(w.herde.panik,0);
  if((l.t-=dt)<0||d>60){w.verhalten=null;lock=null;futterWeg()}},
 selten(){if(!an)return;this.merk();waise();const J=C.J;if(!anzahl('rentier')&&anzahl('pferd')&&!J.reitet&&C.S.tiere.some(w=>w.art==='rentier'&&!w.tot&&w.d<80))C.tipp('rentier13',zu13('rentier.tipp'),{gilt:()=>!anzahl('rentier')});if(!w5().pferde.length&&!J.reitet&&C.S.tiere.some(w=>w.art==='pferd'&&!w.tot&&w.d<95))C.tipp('pferd7',tx('tipp'),{gilt:()=>!w5().pferde.length})
  // im Heimatlager steht ein zurueckgelassenes Pferd nach einem Tag von selbst wieder da
  ;if(C.S.mitglied){this.folge();return}for(const h of L)if(h.pferd?.name&&!h.geritten&&h.d>900){const[a,b]=C.W.lager;if(hyp(h.p.x-a,h.p.z-b)>120&&(h.fern5=(h.fern5||0)+.5)>600){h.fern5=0;const q=C.S.platz(a+22,b+18,10);h.p.set(q[0],C.W.hoehe(q[0],q[1]),q[1]);h.anker=[q[0],q[1]]}}},
 // Schlaf und Ohnmacht: abgesessen, das Pferd kommt mit ins Lager, wenn es in der Naehe war
 erwacht(){if(C.J.reitet)absitzen()},
 suche(p){const J=C.J;if(drinnen(J.p))return null;
  for(const h of L)if(h.pferd&&!reitbar(h)){if(!vorMir(h.p.x,h.p.z,3.4,.9))continue;const k=h.pferd.kalb;if(h.frisst>0)return null;if(k&&k.satt>=heute())return{art:'pferd',text:zu13('mammut.voll',h.pferd.name),rang:85};const a=essen();return a?{art:'pferdfutter',text:h.pferd.waise?zu13('mammut.gib',C.t('ding.'+a)):zu13('mammut.fuetter',h.pferd.name,C.t('ding.'+a)),tu:()=>fuettere(h,a),rang:24}:{art:'pferd',text:tx('keinFutter'),rang:85}}
   else if(!h.wild&&!h.mitR&&vorMir(h.p.x,h.p.z,je(h).nah,1.0))return{art:'aufsitzen',text:tx('auf',h.pferd.name),tu:()=>aufsitzen(h,false),rang:24};
  const w=meint();if(!w)return null;const d=hyp(w.p.x-J.p.x,w.p.z-J.p.z),t=w.trau||0;
  if(t>=MEHR){if(!w.legende&&anzahl(w.art)>=TIER[w.art].hoechst)return{art:'pferd',text:zuArt(w,'voll'),rang:85};return d<2.9?{art:'zaehmen',text:tx('zaehmen'),tu:()=>spring(w),rang:23}:{art:'pferd',text:tx('langsam'),rang:85}}
  if(lock&&(lock.w!==w||lock.ph!=='schaut'))return null;const a=essen();if(!a)return{art:'pferd',text:tx('keinFutter'),rang:85};
  if(J.hock<.5&&J.tempo>.6&&!lock)return{art:'pferd',text:C.satz(tx('ducken')),rang:85};
  return{art:'pferdfutter',text:tx('futter',C.t('ding.'+a)),tu:()=>wirf(w,a),rang:33}},
 marken(){const o=[];if(C.J.reitet)return o;const eins=deins();for(const h of L){if(h!==eins&&!h.pferd?.waise&&L.length>3)continue;const d=hyp(h.p.x-C.J.p.x,h.p.z-C.J.p.z);if(!h.wild&&!h.mitR&&d>14)o.push({x:h.p.x,z:h.p.z,zeichen:h.art==='mammut'?'mammut':'pferd',text:d>60?(d>950?(d/1000).toFixed(1)+' km':Math.round(d/10)*10+' m'):'',farbe:'#e8cf9c'})}return o},
 tasten:{KeyX(a){if(a)ruf()}},
 knoepfe(){const h=deins();return h&&!C.J.reitet&&hyp(h.p.x-C.J.p.x,h.p.z-C.J.p.z)>8&&!drinnen(C.J.p)?[{code:'KeyX',zeichen:h.art==='mammut'?'mammut':'pferd',text:tx('ruf',h.pferd.name)}]:[]}};
