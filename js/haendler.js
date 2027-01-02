// Fahrende Haendler (V9). Vier Leute, die zu keinem Stamm gehoeren, ziehen auf ihrer Runde von Lager zu Lager: zu Fuss mit Packhunden, mit Packpferd,
// mit Karren und mit dem Boot. Jeder hat eigene Ware und ein seltenes Stueck, das es nur bei ihm gibt, und erzaehlt, was bei den Staemmen geschieht.
// Stand in v5.haendler: {L:{id:{zu:'da'|'weg',ort,von,nach,ab,an,bis,seit,treu,n,rest,tot}},zorn,teuer,hab,kennt,um}. Zeiten in Stunden wie St.jetzt.
// Die Runde rechnet rechne() allein aus der Uhr, Koerper gibt es nur in der Naehe des Spielers.
import {T} from './kern.js';import {STAEMME,STUNDE,TAL} from './staemme.js';import {Fremdleute,Heim} from './fremdleute.js';import {Zahm} from './ki.js';
import {Form,C as F_,v3,teil,zufall} from './form.js';import {kleinkram,RI,LE} from './lager.js';import {gemeint} from './sippe.js';import {stufeVon} from './gross.js';
import {drinnen,WEIT} from './modus.js';import {ORT as TREFF} from './treffplan.js';import {Z} from './zeichen.js';import {stelleAuf} from './wege.js';import {bild} from './fremdwort.js';import {bereiteVor} from './aussehen.js';
const PI=Math.PI,hyp=Math.hypot,kl=T.MathUtils.clamp,$=s=>document.querySelector(s);
export const WER={
 mirka:{w:'f',alter:58,modell:'aelteste',tracht:{ton:0,leder:[.86,.98,.62],weste:[.27,.31,.17,0],schmuck:['kranz']},mit:'hunde',start:'raben',namen:['Mirka','Jorunn','Tilde']},
 torvin:{w:'m',alter:44,modell:'jaeger',tracht:{ton:1,leder:[.92,.56,.38],weste:[.40,.21,.12,1],schmuck:['krallen'],bart:true},mit:'pferd',start:'baeren',namen:['Torvin','Halvard','Brannic']},
 salja:{w:'f',alter:33,modell:'jaegerin',tracht:{ton:2,leder:[1.65,.86,.42],weste:[.60,.29,.12,0],schmuck:['muscheln','muschelspange']},mit:'karren',start:'otter',namen:['Salja','Emrika','Runhild']},
 ostro:{w:'m',alter:62,modell:'alter',tracht:{ton:0,leder:[1.35,1.65,1.95],weste:[.62,.76,.90,0],schmuck:['muscheln']},mit:'boot',start:'fort',namen:['Ostro','Wendel','Perrin']}};
// fisch: Mahlzeiten, pfeile: in den Koecher. rar: gibt es einmal, k: Wirkung (gross.js, werte() hier unten)
export const WARE={
 mirka:[{gib:{fell:2},nimm:{salbe:2}},{gib:{knochen:3},nimm:{harz:4}},{gib:{fleisch:3},nimm:{eisenhut:3}},{gib:{korn:3},nimm:{gift:3}}],
 torvin:[{gib:{fleisch:3},nimm:{stein:4}},{gib:{fell:2},nimm:{pfeile:12}},{gib:{knochen:4},nimm:{harz:5}},{gib:{kraut:4},nimm:{brand:2}}],
 salja:[{gib:{fleisch:4},nimm:{fell:3}},{gib:{korn:4},nimm:{fell:3}},{gib:{stein:3},nimm:{schmuck:1}},{gib:{wurzel:4},nimm:{knochen:4}}],
 ostro:[{gib:{fell:1},nimm:{fisch:5}},{gib:{knochen:2},nimm:{fisch:4}},{gib:{kraut:3},nimm:{schmuck:1}},{gib:{harz:2},nimm:{fisch:6}}]};
export const RAR={mirka:{k:'saat',gib:{fell:6,schmuck:2}},torvin:{k:'obsidian',gib:{fell:8,knochen:8}},salja:{k:'beil',gib:{fell:10,schmuck:2}},ostro:{k:'salz',gib:{fell:6,fleisch:8}}};
const R_={TEMPO:96,BOOT:215,rarAb:3,zorn:4,teuer:14,mal:1.5,nachfolge:5,ruf:-8,suehne:{fell:4,schmuck:1},
 // so viele andere Orte, bis jemand wieder zum Clan kommt, je Ausbaustufe: Zu grossen Lagern lohnt sich der Weg oefter
 runde:[4,3,2,2,1],vorrat:[2,3,4,4,5]};
const NAH=185,GRUSS=9;
let C=null,an=false,A={},wer_=null,neuesI=0,sofort=0,takt=0,zugleich=0;
const tx=(k,...a)=>C.t('v9.haendler.'+k,...a),v5=()=>C.v5(),W=()=>C.S.W,eins=L=>L[Math.random()*L.length|0],tag=()=>C.St.tag,gross=s=>s.charAt(0).toUpperCase()+s.slice(1);
const streu=(...a)=>{let h=2166136261;for(const c of a.join('|')){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}h^=h>>>13;h=Math.imul(h,0x5bd1e995);return((h^h>>>15)>>>0)/4294967296};

// ---------- Runde ----------
const siedlungen=()=>C.St.gebiete?.L?.filter(p=>C.St.gebiete.herr(p.id))||[];
const lagerort=id=>{if(id==='treffen')return{id,...TREFF,aussen:0,siedlung:true};const g=siedlungen().find(p=>p.id===id),p=g||W().plaetze.find(p=>p.id===id||p.stamm===id&&!p.siedlung);if(!p)return null;return{id,x:p.x,z:p.z,tor:p.tor??0,ring:g?W().gross?.von(id)?.ring||16.5:id==='clan'||p.spieler?p.ring||22.5:17,aussen:g?0:p.aussen||0,siedlung:!!g}};
export const stand=()=>{const v=v5(),h=v.haendler??={L:{},zorn:0,teuer:0,hab:{},kennt:{},um:C.St.jetzt};if(!h.kennt||!h.L){/* ein eben uebernommener Clan kennt noch niemanden */h.L??={};h.zorn??=0;h.teuer??=0;h.hab??={};h.kennt??={};h.um??=C.St.jetzt}let i=0;for(const id in WER){h.L[id]??={zu:'da',ort:WER[id].start,bis:C.St.jetzt+3+i*11,seit:i+(id==='ostro'?0:1),treu:0,n:0,z:i*7,rest:[]};i++}return h};
const dauer=(id,a,b)=>{const A_=lagerort(a),B=lagerort(b);return!A_||!B?7:hyp(A_.x-B.x,A_.z-B.z)*1.32/(WER[id].mit==='boot'?R_.BOOT:R_.TEMPO)};
// Abgereist wird am Vormittag, ueber Nacht bleibt jeder
const abreise=(an_,id,e)=>{let b=an_+(e.ort==='fort'?20:6.5),h=b%24;const s=streu(id,e.z,'b')*2.4;if(h<7.2+s)b+=7.2+s-h;else if(h>15)b+=24-h+7.2+s;return b};
function ziel(id,e){const h=stand(),v=v5(),St=C.St,bleibtFern=tag()<h.zorn||!!v.alarm;if(e.ort!=='treffen'&&!bleibtFern&&C.Tr?.markt(h.um))return'treffen';
 if(e.ort!=='clan'&&!bleibtFern&&e.seit>=R_.runde[stufeVon(v,'clan')])return'clan';
 if(WER[id].mit==='boot')return e.ort==='otter'||!St.steht('otter')?'fort':'otter';
 let L=[...STAEMME.filter(s=>St.steht(s)),...siedlungen().map(p=>p.id)].filter(o=>o!==e.ort&&o!==e.von&&lagerort(o));
 // Im Weiten Land geht es zu einem der naechsten Lager, nie quer durchs ganze Land
 if(WEIT&&L.length>4){const h_=lagerort(e.ort)||lagerort('clan'),c=lagerort('clan'),d=(o,q=lagerort(o))=>hyp(q.x-h_.x,q.z-h_.z);L=L.filter(o=>{const q=lagerort(o);return hyp(q.x-c.x,q.z-c.z)<1750}).sort((a,b)=>d(a)-d(b)).slice(0,4)}
 return L.length?L[Math.floor(streu(id,e.z,'z')*L.length)]:e.ort==='fort'?'clan':'fort'}
function laden(id,e){const n=R_.vorrat[stufeVon(v5(),'clan')];e.rest=WARE[id].map(()=>n)}
// bis zur Stunde j weiterrechnen. Springt die Uhr (neuer Beginn der offenen Welt), wandern alle Zeiten mit
function rechne(j){const h=stand(),d=j-h.um;if(d<-1||d>24*8)for(const id in h.L){const e=h.L[id];for(const k of['ab','an','bis'])if(e[k]!=null)e[k]+=d;if(e.tot!=null)e.tot+=d}h.um=j;
 // Zum Grossen Treffen (treffen.js) kommen alle vier: wen gerade niemand sieht, der ist schon dort, die anderen brechen auf
 const m=tag()<h.zorn?null:C.Tr?.markt(j);if(m)for(const id in WER){const e=h.L[id];if(e.tot!=null||e.ort==='treffen'||e.zu==='weg'&&e.nach==='treffen')continue;if(A[id]?.P){if(e.zu==='da')e.bis=Math.min(e.bis,j);continue}Object.assign(e,{von:e.ort||e.von,nach:null,ort:'treffen',zu:'da',bis:m,seit:e.ort==='clan'?0:e.seit+1});laden(id,e)}
 for(const id in WER){const e=h.L[id];for(let k=0;k<40;k++){
  if(e.tot!=null){if(j-e.tot<R_.nachfolge*24)break;Object.assign(e,{n:e.n+1,treu:0,seit:1,zu:'da',ort:'fort',bis:j+6,tot:null,beute:null});delete h.kennt[id];continue}
  if(e.zu==='da'){if(j<e.bis)break;if(A[id]?.P?.redend)break;const o=ziel(id,e);e.z++;e.seit=e.ort==='clan'?0:e.seit+1;e.von=e.ort;e.nach=o;e.ort=null;e.zu='weg';e.ab=Math.max(e.bis,j-60);e.an=e.ab+dauer(id,e.von,o);if(e.von==='clan')geht(id,e)}
  else{if(j<e.an||A[id]?.P?.imBoot)break;e.zu='da';e.ort=e.nach;e.bis=e.ort==='treffen'&&C.Tr?.markt(j)||abreise(e.an,id,e);laden(id,e);if(e.ort==='clan')kommt(id,e)}}}}
function kommt(id,e){if(!an||C.St.sprung)return;C.meldung(tx('kommt.'+id,name(id)),'gut');C.S.ton.spiel('gemurmel',.5,C.J.p);C.tipp('v9haendler',tx('tipp'),{gilt:()=>e.zu==='da'&&e.ort==='clan'})}
function geht(id,e){if(!an||C.St.sprung||!A[id]?.P)return;C.meldung(tx('geht',name(id)),'')}
// Datensatz fuer Koerper und Gespraech, nie in v5.leute
const daten={};
const person=id=>{const e=stand().L[id],k=id+e.n;return daten[k]??={id:'h_'+k,stamm:'fahrende',name:WER[id].namen[e.n%WER[id].namen.length],w:WER[id].w,modell:WER[id].modell,tracht:WER[id].tracht,alter:WER[id].alter-(e.n?3:0),gr:1,leben:100,mut:.5,kraft:.6,neigung:['rede'],amt:null,seit:0,haendler:id}};
const name=id=>C.name(person(id));
// Wo jemand jetzt ist: am Rastplatz oder auf dem Weg
const wege=new Map;
function pfad(id,e){const k=[id,e.von,e.nach,W().plaetze[0].ring,W().plaetze[0].aussen].join('>');if(wege.has(k))return wege.get(k);const boot=WER[id].mit==='boot',a=lagerort(e.von),b=lagerort(e.nach);let w=null;
 if(a&&b){if(boot&&(e.von==='otter'||e.nach==='otter')){const g=W().seefahrer?.gastweg('otter');if(g)w=e.nach==='clan'?{laenge:g.laenge,ort:g.ort,g,dir:1}:{laenge:g.laenge,ort:s=>{const q=g.ort(g.laenge-s);return{...q,yaw:q.yaw+PI}},g,dir:-1}}
  if(!w){const vor=o=>o.siedlung?[o.x+Math.sin(o.tor)*(o.ring+6),o.z+Math.cos(o.tor)*(o.ring+6)]:o.id,r=W().wegTal(vor(a),vor(b));if(r)w={laenge:r.laenge,ort:s=>stelleAuf(r,kl(s,0,r.laenge))}}}
 if(wege.size>60)wege.clear();wege.set(k,w);return w}
function wo(id){const e=stand().L[id];if(e.tot!=null)return null;
 if(e.zu==='weg'){const w=grob(e);if(!w||hyp(w.x-C.J.p.x,w.z-C.J.p.z)>NAH+w.r)return null;const p=pfad(id,e);if(!p)return null;const s=kl((C.St.jetzt-e.ab)/Math.max(.01,e.an-e.ab),0,1)*p.laenge;return{...p.ort(s),s,w:p}}
 if(e.ort==='fort'||e.ort==='treffen'&&!C.Tr?.steht())return null;const o=lagerort(e.ort);if(!o||hyp(o.x-C.J.p.x,o.z-C.J.p.z)>NAH+60)return null;const q=rast(id,e.ort);return q&&{x:q.x,z:q.z,yaw:q.yaw,da:1}}
// ungefaehr, ohne den Weg zu suchen: Mitte zwischen beiden Lagern und so weit reicht es
function grob(e){const a=lagerort(e.von),b=lagerort(e.nach);return a&&b?{x:(a.x+b.x)/2,z:(a.z+b.z)/2,r:hyp(a.x-b.x,a.z-b.z)*.62}:null}

// ---------- Rastplatz ----------
const plaetze=new Map;
// steht dort schon ein anderer oder hat sich den Platz gemerkt?
const belegt=(id,ort,ring,x,z,R)=>{for(const i in A){if(i===id)continue;const e=stand().L[i],p=A[i].platz||(e.tot==null&&e.zu==='da'&&e.ort===ort?plaetze.get(i+ort+ring):null);if(p&&hyp(p.x-x,p.z-z)<R+4.4)return true}return false};
function rast(id,ort){const o=lagerort(ort);if(!o)return null;const weit=o.aussen||o.ring,k=id+ort+o.ring+'_'+o.aussen,da=plaetze.get(k);if(da&&(A[id]?.platz===da||!belegt(id,ort,o.ring,da.x,da.z,2.35)))return da;plaetze.delete(k);const w=W(),L=w.sperren.filter(q=>!q.pers&&!q.torw&&q.haendler!==id&&hyp(q[0]-o.x,q[1]-o.z)<weit+24),clan=ort==='clan',fern=WER[id].mit;
 const F=w.gross?.von(ort)?.F||[],sT=Math.sin(o.tor),cT=Math.cos(o.tor);
 const frei=(x,z,R)=>{if(w.hw(x,z)<.35||w.normale(x,z).y<.94||L.some(q=>hyp(q[0]-x,q[1]-z)<q[2]+R))return false;if(F.some(e=>hyp(e.x-x,e.z-z)<e.r+R*.6))return false;
  if(clan&&x-o.x>9.6-R&&x-o.x<18.4+R&&z-o.z>1.2-R&&z-o.z<12.4+R)return false;let ok=true;w.stamm(x,z,R+1,(X,Z,r)=>{if(hyp(X-x,Z-z)<r+R)ok=false});w.felsNah(x,z,R+3,q=>{if(q.r>.35&&hyp(q.x-x,q.z-z)<q.r*.8+R)ok=false});
  return ok&&!belegt(id,ort,o.ring,x,z,R)};
 let b=null,bs=1e9;
 for(const[lo,hi]of clan?[[11.5,o.ring-5],[weit+4.5,weit+15]]:[[weit+3.5,weit+15]]){
  for(let r=lo;r<=hi;r+=1.25)for(let i=0;i<34;i++){const a=(i%2?1:-1)*(.12+(i>>1)*.095),x=o.x+Math.sin(o.tor+a)*r,z=o.z+Math.cos(o.tor+a)*r,quer=Math.abs((x-o.x)*cT-(z-o.z)*sT);if(quer<4.2)continue;const s=Math.abs(a)*3.2+(r-lo)*.10;if(s>=bs)continue;
   // vorn zum Torweg hin
   const yaw=Math.atan2(o.x+sT*r-x,o.z+cT*r-z);if(!frei(x+Math.sin(yaw)*.3,z+Math.cos(yaw)*.3,2.35))continue;
   if(fern!=='boot'&&!frei(x-Math.sin(yaw)*2.9,z-Math.cos(yaw)*2.9,fern==='karren'?2.0:1.3))continue;bs=s;b={x,z,yaw,o}}
  if(b)break}
 if(b){plaetze.set(k,b);if(plaetze.size>40)plaetze.delete(plaetze.keys().next().value)}return b}
// Punkt am Stand: a nach rechts, b nach vorn
const am=(q,a,b)=>[q.x+Math.cos(q.yaw)*a+Math.sin(q.yaw)*b,q.z-Math.sin(q.yaw)*a+Math.cos(q.yaw)*b];

// ---------- Formen ----------
const HOLZ=[1.05,.95,.84],KUPFER=[.60,.25,.11];
const stab=(f,a,b,r)=>f.rohr([a,a.clone().lerp(b,.5).add(v3(.01,.008,-.01)),b],[r*1.1,r,r*.85],HOLZ,RI,{seg:7,sub:3,rau:.05,uv:.18});
const sack=(f,x,y,z,r,h,c)=>f.rohr([v3(x,y,z),v3(x+.01,y+h*.3,z),v3(x,y+h*.72,z+.01),v3(x+.01,y+h*.88,z),v3(x,y+h,z)],[r*.86,r*1.05,r*.9,r*.34,r*.46],c,2,{seg:14,sub:5,rau:.08});
const rolle=(f,a,b,r,c)=>{f.rohr([a,a.clone().lerp(b,.5),b],[r*.96,r*1.05,r],c,LE,{seg:12,sub:4,rau:.06});for(const t of[.22,.78]){const m=a.clone().lerp(b,t),d=b.clone().sub(a).normalize().multiplyScalar(.012);f.wickel(m.clone().sub(d),m.clone().add(d),r*1.07,2,.006,F_.leder)}};
const topf=(f,x,y,z,r,c)=>f.rohr([v3(x,y,z),v3(x,y+r*.4,z),v3(x,y+r*1.0,z),v3(x,y+r*1.35,z),v3(x,y+r*1.5,z)],[r*.55,r*.95,r*1.0,r*.72,r*.82],c,1,{seg:18,sub:5,deckel:0});
const bund_=(f,x,y,z,c,R,n=15)=>{f.rohr([v3(x,y+.05,z),v3(x,y-.02,z)],[.004,.004],F_.leder,0,{seg:4});f.wickel(v3(x,y-.035,z),v3(x,y-.055,z),.016,3,.004,F_.leder);
 for(let i=0;i<n;i++){const a=R()*6.28,q=.02+.07*R(),l=.20+.12*R(),X=k=>x+Math.cos(a)*q*k,Z_=k=>z+Math.sin(a)*q*k,g=c.map(e=>e*(.6+.7*R()));
  f.rohr([v3(X(.2),y-.03,Z_(.2)),v3(X(.4),y-.10,Z_(.4)),v3(X(.9),y-l*.6,Z_(.9)),v3(X(1.1),y-l*.8,Z_(1.1)),v3(X(1),y-l,Z_(1))],[.0025,.003,.008+.006*R(),.012+.006*R(),.002],g,1,{seg:5,sub:3,rau:.3})}};
// Zeltdach auf vier Stangen, davor die Ware auf einer Decke. y(x,z): Boden am Stand
function standForm(id,y){const f=new Form,R=zufall(id.length*131+id.charCodeAt(0)),mit=WER[id].mit,{matte,korb}=kleinkram({R,y}),B=1.35;
 const vL=v3(-B,y(-B,.55)+2.02,.55),vR=v3(B,y(B,.55)+2.05,.55),hL=v3(-B-.05,y(-B,-1.15)+1.38,-1.15),hR=v3(B+.05,y(B,-1.15)+1.34,-1.15);
 for(const[x,z,k]of[[-B,.55,vL],[B,.55,vR],[-B-.05,-1.15,hL],[B+.05,-1.15,hR]])stab(f,v3(x*1.02,y(x,z)-.2,z*1.02),k.clone().add(v3(0,.10,0)),.032);
 stab(f,vL.clone().add(v3(-.22,0,0)),vR.clone().add(v3(.22,0,0)),.026);stab(f,hL.clone().add(v3(-.18,0,0)),hR.clone().add(v3(.18,0,0)),.026);
 const ton={hunde:[1.6,1.7,1.2],pferd:[1.75,1.35,1.1],karren:[2.2,1.25,.78],boot:[1.8,1.95,2.05]}[mit],SEITEN=[-1.14,-.90,-.66,.66,.90,1.14];
 f.platte((u,v)=>{const a=vL.clone().lerp(vR,u),b=hL.clone().lerp(hR,u),p=a.lerp(b,v*1.10);p.y+=.035-.16*Math.sin(u*PI)*Math.sin(Math.min(1,v)*PI)+(v>.92?-.10*(v-.92)/.08:0)+.012*Math.sin(u*23+v*9);p.x+=(u-.5)*.36;p.tu=u*2.9;p.tv=v*1.9;return p},22,16,(u,v)=>{const n=Math.abs(u*3-Math.round(u*3))<.02&&u>.05&&u<.95?.55:1;return ton.map(c=>c*n*(.88+.12*Math.sin(u*17+v*11)))},LE);
 matte(f,0,1.05,1.02,.56,0,[.95,.78,.60]);const g=(x,z)=>y(x,z)+.03;
 if(mit==='hunde'){for(const[x,z,c]of[[-.62,1.0,[.11,.14,.055]],[-.12,1.18,[.22,.17,.07]],[.40,1.0,[.17,.085,.11]]]){korb(f,x,z,.17,.15);for(let i=0;i<30;i++){const a=R()*6.28,q=.125*Math.sqrt(R()),H=.17+.09*R(),w=1.3+.7*R(),X=k=>x+Math.cos(a)*q*k,Z_=k=>z+Math.sin(a)*q*k;f.rohr([v3(X(.8),g(x,z)+.08,Z_(.8)),v3(X(1),g(x,z)+H*.75,Z_(1)),v3(X(w),g(x,z)+H,Z_(w)),v3(X(w*1.25),g(x,z)+H*.93,Z_(w*1.25))],[.004,.008,.012+.006*R(),.002],c.map(e=>e*(.55+.8*R())),1,{seg:5,sub:3,rau:.35,flach:.5})}}
  SEITEN.forEach((x,i)=>bund_(f,x,(vL.y+vR.y)/2-.06,.55,[[.17,.16,.05],[.24,.18,.07],[.22,.12,.15]][i%3],R));for(let i=0;i<3;i++)topf(f,.72+.15*(i%2),g(.72,.8)-.01,.76+.17*i,.065,[.22,.15,.10])}
 if(mit==='pferd'){for(let i=0;i<9;i++){const x=-.78+.17*i,z=.90+.16*(i%2);f.klinge(v3(x,g(x,z)+.02,z+.10),v3(.12*(R()-.5),0,-1).normalize(),v3(1,0,.1).normalize(),.17+.07*R(),.055,.016,i+3,i%3===1?[.018,.018,.022]:[.12+.05*R(),.11,.10])}
  for(let i=0;i<9;i++)f.rohr([v3(-.25+.018*i,g(0,1.35)+.02+.012*(i%3),1.44),v3(-.23+.018*i,g(0,1.35)+.02+.012*(i%3),.98+.42)],.0045,F_.hell,0,{seg:5});for(let i=0;i<7;i++){const x=.42+.13*(i%4),z=1.28+.13*(i>>2);f.rohr([v3(x,g(x,z),z),v3(x+.01,g(x,z)+.05,z),v3(x,g(x,z)+.085,z)],[.055,.062,.030],[.13,.125,.12],3,{seg:8,sub:3,rau:.22})}
  rolle(f,v3(-.95,g(-.95,.75)+.09,.62),v3(-.45,g(-.5,.75)+.09,.60),.085,[1.5,1.2,.95])}
 if(mit==='karren'){for(let i=0;i<3;i++)rolle(f,v3(-.92,g(-.8,1)+.09+.15*(i>>1),.84+.18*(i%2)),v3(-.36,g(-.4,1)+.09+.15*(i>>1),.86+.18*(i%2)),.088,[[1.7,1.3,1],[1.2,.9,.7],[1.9,1.7,1.4]][i]);
  topf(f,.10,g(.1,1.05),1.02,.15,KUPFER);topf(f,.44,g(.4,1.2),1.20,.10,KUPFER);topf(f,.42,g(.4,.85),.84,.085,KUPFER.map(e=>e*.8));for(let i=0;i<5;i++)f.wickel(v3(.72+.03*i,g(.75,.9+.1*i)+.012,.80+.12*i),v3(.722+.03*i,g(.75,.9+.1*i)+.016,.80+.12*i),.055,2,.007,i%2?KUPFER:[.55,.48,.36]);sack(f,-1.02,y(-1,.2),.20,.17,.42,[.38,.30,.19])}
 if(mit==='boot'){SEITEN.forEach((x,i)=>{const h=(vL.y+vR.y)/2-.045,k=i%2?[.30,.30,.27]:[.24,.26,.25];f.rohr([v3(x,h+.05,.55),v3(x,h-.01,.55)],[.004,.004],F_.leder,0,{seg:4});f.rohr([v3(x,h,.55),v3(x+.004,h-.09,.55),v3(x,h-.24,.55),v3(x,h-.36,.55)],[.010,.030,.026,.007],k,1,{seg:9,sub:5,flach:.5});f.platte((u,w)=>v3(x+(w-.5)*(.03+.07*u),h-.35-.06*u,.55),3,3,k,1)});
  sack(f,-.60,y(-.6,1.1),1.12,.15,.34,[.36,.30,.22]);sack(f,-.24,y(-.2,1.2),1.24,.12,.27,[.30,.24,.17]);f.rohr([v3(-.60,y(-.6,1.1)+.30,1.12),v3(-.60,y(-.6,1.1)+.37,1.12)],[.10,.02],[.86,.86,.84],1,{seg:12,sub:3});
  for(let i=0;i<12;i++){const x=.18+.13*(i%6),z=1.02+.17*(i/6|0);f.rohr([v3(x,g(x,z),z-.03),v3(x,g(x,z)+.018,z),v3(x,g(x,z)+.006,z+.035)],[.012,.032,.010],[.66,.58,.50],1,{seg:8,sub:3,flach:.6})}korb(f,.92,1.30,.16,.17)}
 return f}
// Karren: Ursprung am Boden unter der Achse, vorn +z. Raeder extra, sie drehen sich
const RAD=.50,DEICHSEL=2.45;
function karrenForm(){const f=new Form,R=zufall(88);stab(f,v3(-.80,RAD,0),v3(.80,RAD,0),.045);for(let i=0;i<7;i++){const x=-.48+.16*i;f.rohr([v3(x,.64,-.98),v3(x,.645,0),v3(x+.004,.64,.92)],[.075,.078,.075],HOLZ.map(c=>c*(.85+.25*R())),RI,{seg:8,sub:4,flach:.38,uv:.18})}
 for(const s of[-1,1]){f.rohr([v3(s*.52,.60,-1.02),v3(s*.50,.64,.5),v3(s*.42,.80,1.6),v3(s*.40,1.00,DEICHSEL+.55)],[.045,.045,.036,.028],HOLZ,RI,{seg:8,sub:5,uv:.18});for(const z of[-.9,-.1,.75])stab(f,v3(s*.56,.60,z),v3(s*.62,1.18,z),.022);for(const h of[.88,1.14])stab(f,v3(s*.60,h,-1.0),v3(s*.60,h,.86),.020)}
 for(const z of[-.92,.80])stab(f,v3(-.62,1.0,z),v3(.62,1.0,z),.02);
 for(const[x,y,z,r,h,c]of[[-.30,.70,.52,.23,.50,[.40,.31,.20]],[.26,.70,.50,.24,.46,[.46,.38,.27]],[-.32,.70,.02,.20,.42,[.33,.24,.15]]])sack(f,x,y,z,r,h,c);
 rolle(f,v3(-.50,.82,-.52),v3(.50,.82,-.50),.13,[1.7,1.3,1]);rolle(f,v3(-.50,.82,-.80),v3(.48,.82,-.79),.12,[1.2,.9,.7]);rolle(f,v3(-.46,1.03,-.66),v3(.46,1.04,-.65),.12,[1.9,1.6,1.3]);topf(f,.28,.70,.02,.19,KUPFER);
 f.wickel(v3(-.42,RAD,0),v3(-.36,RAD,0),.062,3,.012,F_.leder);f.wickel(v3(.36,RAD,0),v3(.42,RAD,0),.062,3,.012,F_.leder);return f}
function radForm(){const f=new Form;f.rohr([v3(-.045,0,0),v3(-.02,0,0),v3(.02,0,0),v3(.045,0,0)],[RAD*.97,RAD,RAD,RAD*.97],[1.0,.86,.70],RI,{seg:30,sub:2,uv:.18});for(const s of[-1,1]){for(const z of[-.2,.2])f.rohr([v3(s*.055,-.38,z),v3(s*.055,.38,z)],[.035,.035],HOLZ,RI,{seg:6,flach:.6,uv:.18});f.rohr([v3(s*.04,0,0),v3(s*.12,0,0)],[.09,.075],HOLZ,RI,{seg:12,uv:.18})}return f}
// Last auf dem Ruecken, im Ruhebild des Tiers: haengt am Lendenknochen
const gurt=(f,z,y,a,b,r,c=F_.leder)=>f.rohr(Array.from({length:21},(_,i)=>{const w=i/20*2*PI;return v3(Math.sin(w)*a,y+Math.cos(w)*b,z)}),r,c,0,{seg:6,sub:1,deckel:0,flach:.5});
function lastForm(art){const f=new Form;
 if(art==='hund'){for(const s of[-1,1])f.rohr([v3(s*.165,.71,-.30),v3(s*.185,.69,-.12),v3(s*.165,.71,.05)],[.065,.085,.065],[1.3,1.0,.78],LE,{seg:10,sub:5,rau:.07});f.platte((u,v)=>{const x=(u-.5)*.36;return v3(x,.885-.9*x*x*3.2,-.28+.32*v)},8,3,[1.1,.85,.65],LE);gurt(f,-.20,.70,.150,.185,.010);gurt(f,.02,.69,.155,.205,.010);return f}
 f.platte((u,v)=>{const x=(u-.5)*.74,k=Math.abs(x);const p=v3(x,1.395-1.9*k*k-.25*Math.max(0,k-.27),-.46+.68*v);p.tu=u*.7;p.tv=v*.7;return p},14,8,art==='zug'?[1.0,.72,.52]:[1.55,1.1,.72],LE);gurt(f,-.02,1.05,.292,.345,.018);
 if(art==='zug'){gurt(f,.36,1.08,.265,.33,.022);for(const s of[-1,1])f.rohr([v3(s*.27,1.10,.36),v3(s*.33,1.04,.10),v3(s*.40,1.00,-.05)],.016,F_.leder,0,{seg:6,sub:4});return f}
 gurt(f,-.32,1.06,.285,.335,.018);for(const s of[-1,1]){f.rohr([v3(s*.37,1.02,-.44),v3(s*.42,.98,-.14),v3(s*.37,1.02,.18)],[.13,.185,.13],[1.25,.95,.70],LE,{seg:14,sub:6,rau:.07});f.rohr([v3(s*.30,1.32,-.12),v3(s*.44,1.18,-.13),v3(s*.50,.98,-.14)],.014,F_.leder,0,{seg:5,sub:4})}
 rolle(f,v3(-.36,1.50,-.30),v3(.36,1.50,-.28),.105,[1.6,1.25,1]);rolle(f,v3(-.34,1.49,-.05),v3(.34,1.49,-.04),.095,[1.1,.85,.65]);rolle(f,v3(-.30,1.66,-.17),v3(.30,1.66,-.16),.085,[1.9,1.6,1.3]);return f}
const formen={};const netz=(n,bau)=>{const m=teil(formen[n]??=bau().geo(),C.S.mat,0,1,3);m.frustumCulled=false;C.S.K.S.add(m);return m};

// Hunde, keine Woelfe: kuerzeres Fell, kleinere Ohren, eigene Farben
const HUNDE=[[1.75,1.05,.58],[.52,.42,.36]];
function hund(h,i){h.T.wuchs(h.gr,{kopf:1.04,schnauze:.88,pfote:1.05,bein:.94,rute:1.05,ohr:.72});for(const M of h.T.lod.flat()){const u=M.material.uniforms;if(u.uTonP)u.uTonP={value:new T.Color(...HUNDE[i%2])};if(u.uLen)u.uLen={value:u.uLen.value*.62}}}
class Karren{constructor(x,z,yaw){this.x=x;this.z=z;this.yaw=yaw;this.dreh=0;this.G=netz('karren',karrenForm);this.r=[-1,1].map(s=>{const m=netz('rad',radForm);C.S.K.S.remove(m);m.position.set(s*.70,RAD,0);this.G.add(m);return m});this.stelle(x+Math.sin(yaw)*DEICHSEL,z+Math.cos(yaw)*DEICHSEL)}
 zieh(hx,hz){let dx=hx-this.x,dz=hz-this.z,l=hyp(dx,dz);if(l<.01)return;if(l>9){this.x=hx-dx/l*DEICHSEL;this.z=hz-dz/l*DEICHSEL}else{const w=l-DEICHSEL;if(w>0){this.x+=dx/l*w;this.z+=dz/l*w;this.dreh+=w/RAD;this.lief=(this.lief||0)+w}}this.stelle(hx,hz)}
 stelle(hx,hz){const w=W();this.yaw=Math.atan2(hx-this.x,hz-this.z);const h=w.hoehe(this.x,this.z),c=Math.cos(this.yaw),s=Math.sin(this.yaw),l=w.hoehe(this.x+c*.7,this.z-s*.7),r=w.hoehe(this.x-c*.7,this.z+s*.7);this.G.position.set(this.x,(l+r)/2,this.z);this.G.rotation.set(-Math.atan2(w.hoehe(hx,hz)-h,DEICHSEL),this.yaw,Math.atan2(l-r,1.4),'YXZ');for(const m of this.r)m.rotation.x=this.dreh}
 weg(){C.S.K.S.remove(this.G)}}

// ---------- Koerper eines Haendlers mit allem, was zu ihm gehoert ----------
class Auftritt{
 constructor(id){this.id=id;this.P=null;this.tiere=[];this.karren=null;this.stand=null;this.platz=null;this.ph='';this.warte=0;this.gegruesst=0;this.auf=0}
 get e(){return stand().L[this.id]}
 heim(ort){const o=lagerort(ort)||{x:C.J.p.x,z:C.J.p.z};const h=new Heim(C.S,ort,{x:o.x,z:o.z,wege:ort==='clan'?C.S.Si.wege:null,ort:n=>n,zelt:()=>'zelt1'});h.gruss=()=>gruss(this.id);h.wahl=(P,L)=>wahl(this.id,L);return h}
 // erscheinen, wo gerade niemand hinsieht
 komm(q){const e=this.e,id=this.id,ort=e.zu==='da'?e.ort:e.nach;
  if(!ungesehen(q,q.da?110:75)){if(q.da&&(this.warte+=.25)>5&&e.ort==='clan'){/* er kommt eben jetzt erst den Weg herauf */this.warte=0;e.von=WER[id].mit==='boot'&&C.St.steht('otter')?'otter':STAEMME.find(s=>C.St.steht(s))||'raben';e.nach='clan';const w=pfad(id,e);if(w){const v=w.laenge/(dauer(id,e.von,'clan')*STUNDE);e.zu='weg';e.ort=null;e.an=C.St.jetzt+90/(v*STUNDE);e.ab=e.an-dauer(id,e.von,'clan')}}return}
  const P=leute.hole(person(id),this.heim(ort),q.x,q.z,q.yaw);if(!P)return;this.P=P;P.gast='handel';if(P.huelle)P.huelle.sicher=1;/* Raubtiere lassen ihn in Ruhe */
  if(q.da){this.ph='da';this.platz=rast(id,ort);this.baue(1);P.stelle({ort:this.relativ(P,q),tat:'boden'});P.befehl=P.ziel}
  else this.marsch(q.w,q.s);
  this.begleiter(q)}
 relativ(P,q){return{x:q.x-P.heim.x,z:q.z-P.heim.z,yaw:q.yaw}}
 marsch(w,s){const e=this.e,v=w.laenge/Math.max(.2,(e.an-e.ab)*STUNDE),mit=WER[this.id].mit;this.w=w;this.ph='weg';
  this.P.marschiere({ort:x=>w.ort(x),s,seite:mit==='karren'?1.15:0,v:kl(v,.8,1.9),last:mit==='hunde'||mit==='boot'?1:0,zurueck:w.dir<0?w.laenge:undefined,see:w.g?{key:'haendler',i:0,n:1,dir:w.dir,w:w.g}:null})}
 begleiter(q){const mit=WER[this.id].mit,S=C.S;if(mit==='boot'||this.tiere.length)return;
  const neu=(art,gr,last,a,b)=>{const[x,z]=q.da?am(this.platz,a,b):[q.x-Math.sin(q.yaw)*(-b*.7)+Math.cos(q.yaw)*a*.4,q.z-Math.cos(q.yaw)*(-b*.7)-Math.sin(q.yaw)*a*.4],h=new Zahm(S,art,x,z,q.yaw+(q.da?PI*.5:0),{gr});h.kind=1;h.wasser=1;if(art==='wolf')hund(h,this.tiere.length);h.last=netz('last_'+last,()=>lastForm(last));h.last.matrixAutoUpdate=false;h.platz5=[a,b];h.t5=2+Math.random()*4;h.tu=dt=>this.tier(h,dt);this.tiere.push(h);return h};
  if(mit==='hunde'){neu('wolf',.80,'hund',1.85,.35);neu('wolf',.72,'hund',-1.80,.10)}
  else if(mit==='pferd')neu('pferd',1,'pack',.4,-2.9);
  else{const h=neu('pferd',1.03,'zug',1.5,-2.8),yaw=q.da?q.yaw+PI*.5:q.yaw;this.karren=new Karren(h.p.x-Math.sin(yaw)*DEICHSEL,h.p.z-Math.cos(yaw)*DEICHSEL,yaw);if(q.da)this.sperre()}}
 // was ein Tier gerade tut: am Stand ruhen oder mitgehen
 tier(h,dt){const P=this.P,o=h.o,J=C.J;if(!P)return;const hund=h.art==='wolf',i=this.tiere.indexOf(h);h.liegt=h.sitzt=0;o.fressen=0;
  if(this.ph==='da'&&this.platz){const[x,z]=am(this.platz,...h.platz5);if(!h.geh(x,z,1.25,hund?.5:.8)){return}
   const d=hyp(J.p.x-h.p.x,J.p.z-h.p.z);if(hund){if(d<5&&J.an){h.sitzt=1;o.blick=h.blickzu(J.p)}else h.liegt=1}else{h.t5-=dt;if(h.t5<0)h.t5=9+Math.random()*9;o.fressen=h.t5>5?1:0;if(d<4&&J.an&&!o.fressen)o.blick=h.blickzu(J.p)}return}
  // unterwegs: Hunde neben und hinter ihm, das Packpferd am Strick, das Zugpferd auf der Spur
  const zug=!!this.karren,m=P.marschiert,yaw=P.yaw,s=Math.sin(yaw),c=Math.cos(yaw);let x,z;
  if(zug&&m){const q=m.ort(m.s+1.1);x=q.x;z=q.z}else{const[a,b]=hund?i?[-.9,-1.5]:[.9,-.9]:[.55,-2.1];x=P.p.x+c*a+s*b;z=P.p.z-s*a+c*b}
  const d=hyp(x-h.p.x,z-h.p.z);if(d>26&&ungesehen(h.p)){h.p.set(x,W().hoehe(x,z),z);h.v=0;return}h.geh(x,z,Math.max(.9,P.vz||0)*kl(.75+d*.35,.75,2.6),.35)}
 // Zeltdach und Ware
 baue(sofort_){const q=this.platz;if(!q||this.stand)return;const w=W(),h0=w.hoehe(q.x,q.z),c=Math.cos(q.yaw),s=Math.sin(q.yaw),y=(x,z)=>w.hoehe(q.x+x*c+z*s,q.z-x*s+z*c)-h0;this.stand=teil(standForm(this.id,y),C.S.mat,0,1);this.stand.frustumCulled=true;this.stand.position.set(q.x,h0,q.z);this.stand.rotation.y=q.yaw;C.S.K.S.add(this.stand);this.auf=sofort_?1:.02;this.P&&(this.P.raum=[-.8,3.98]);w.kahl('hd_'+this.id,[[...am(q,0,.7),2.2]]);this.sperre()}
 sperre(){const w=W(),q=this.platz;this.frei();if(!q)return;const K=[[0,1.02,.62],[-.6,1.02,.5],[.6,1.02,.5],[-1.35,.55,.12],[1.35,.55,.12],[-1.4,-1.15,.12],[1.4,-1.15,.12]].map(([a,b,r])=>[...am(q,a,b),r]);if(this.karren)for(const z of[-.6,.4])K.push([this.karren.x+Math.sin(this.karren.yaw)*z,this.karren.z+Math.cos(this.karren.yaw)*z,.85]);for(const k of K){k.haendler=this.id;w.sperren.push(k)}if(this.e.ort==='clan'&&C.S.Si.wege)C.S.Si.wegeNeu=true}
 frei(){const w=W(),n=w.sperren.length;w.sperren=w.sperren.filter(q=>q.haendler!==this.id);if(n!==w.sperren.length&&C.S.Si.wege)C.S.Si.wegeNeu=true}
 packEin(){if(this.stand){C.S.K.S.remove(this.stand);this.stand.geometry.dispose();this.stand=null}if(this.P)this.P.raum=null;this.frei();if(!this.liegenGeblieben)this.platz=null}
 bootHinterher(){const m=this.P?.marschiert;if(!m?.see||!this.P.imBoot)return false;const f=W().seefahrer?.fortschritt('haendler');return f!=null&&(m.see.dir>0?m.s-f:f-(m.see.w.laenge-m.s))>8}
 tat(){const h=C.S.Uhr.stunde,J=C.J,d=this.P?hyp(J.p.x-this.P.p.x,J.p.z-this.P.p.z):99;return h>7&&h<20.5&&d<11&&J.an&&!drinnen(J.p)?'steh':h>=12&&h<13||h>=18&&h<19?'bodenEss':'boden'}
 bild(dt){for(const h of this.tiere){const b=h.T.sk?.bones[1];if(!b||!h.last)continue;h.last.visible=h.T.g.visible;h.last.matrix.multiplyMatrices(b.matrixWorld,h.T.sk.boneInverses[1]);h.last.matrixWorldNeedsUpdate=true}
  if(this.karren&&this.tiere[0]&&this.ph!=='steht')this.karren.zieh(this.tiere[0].p.x,this.tiere[0].p.z);
  if(this.stand&&this.auf<1){this.auf=Math.min(1,this.auf+dt*.9);const k=this.auf*this.auf*(3-2*this.auf);this.stand.scale.set(.5+.5*k,Math.max(.03,k),.5+.5*k)}}
 schritt(dt){const e=this.e,P=this.P,St=C.St;if(!P)return;
  if(leute.von(P.d.id)!==P){this.P=null;this.weg();return}
  // im Gespraech, beim Tauschen und wenn das Boot noch nicht so weit ist, steht die Reise still
  const dj=St.jetzt-(this.j0??St.jetzt);this.j0=St.jetzt;
  if(e.zu==='weg'&&dj>0&&dj<1&&(P.redend||P.marschiert?.halt||this.bootHinterher())){e.ab+=dj;e.an+=dj}
  if(this.ph==='weg'){const m=P.marschiert;
   if(e.zu==='da'){this.ph='hin';P.ankommen(null);P.heim=this.heim(e.ort);this.platz=rast(this.id,e.ort);if(!this.platz){this.weg();return}P.befehl={ort:this.relativ(P,this.platz),tat:'sammel'};this.hT=0}
   else if(m){const w=pfad(this.id,e);if(!w){this.weg();return}m.s=kl((St.jetzt-e.ab)/Math.max(.01,e.an-e.ab),0,1)*w.laenge;if(this.eilig)m.v=3.2}}
  else if(this.ph==='hin'){if(P.zu==='tut'&&P.ziel===P.befehl||(this.hT+=dt)>40){this.ph='da';P.befehl.tat='steh';P.tat='steh';this.bT=0;this.sT=99}}
  if(this.ph==='da'){
   // Dach und Decke erst, wenn die Tiere dahinter stehen, sonst liefen sie hindurch
   if(!this.stand&&e.zu==='da'&&((this.bT+=dt)>16||this.bT>.6&&this.tiere.every(h=>{const[x,z]=am(this.platz,...h.platz5);return hyp(x-h.p.x,z-h.p.z)<1.1}))){P.befehl.tat=P.tat='sammel';P.tatT=0;this.baue(0);this.sT=2.6}
   if(e.zu==='weg'){this.ph='los';this.packEin();P.achtet=undefined;const w=pfad(this.id,e);if(!w){this.weg();return}const q=w.ort(0);P.heim=this.heim(e.von);P.befehl={ort:this.relativ(P,q),tat:'steh',eile:this.eilig?2.4:1};this.hT=0}
   else if((this.sT=(this.sT||0)-dt)<0&&P.zu==='tut'&&P.befehl&&!P.redend){const t=this.tat();if(P.befehl.tat!==t){P.befehl.tat=t;P.tat=t;P.tatT=0}}
   if(this.karren&&this.karren.lief>.4){this.karren.lief=0;this.sperreT=1.5}if(this.sperreT>0&&(this.sperreT-=dt)<=0)this.sperre()}
  if(this.ph==='los'){const w=pfad(this.id,e),q=w?.ort(0);if(!q){this.weg();return}if(hyp(P.p.x-q.x,P.p.z-q.z)<1.6||(this.hT+=dt)>(this.eilig?12:45)){const d=St.jetzt-e.ab;e.ab+=d;e.an+=d;P.ankommen(null);this.marsch(w,0)}}
  const d=hyp(P.p.x-C.J.p.x,P.p.z-C.J.p.z),h=stand();if(d<GRUSS&&!P.redend&&!this.eilig&&this.gegruesst<C.S.Uhr.tag&&!C.Lb.rede&&(this.ph==='da'||this.ph==='weg')){this.gegruesst=C.S.Uhr.tag;P.gruss=1.6;P.achtet=6;C.Fr.leute&&C.S.ton.spiel('gemurmel',.4,P.p)}}
 weg(){this.packEin();W().kahl('hd_'+this.id,[]);for(const h of this.tiere){if(h.last)C.S.K.S.remove(h.last);const i=C.S.gefolge.indexOf(h);if(i>=0){C.S.gefolge.splice(i,1);h.T.weg()}}this.tiere=[];this.karren?.weg();this.karren=null;if(this.P&&leute.von(this.P.d.id)===this.P)leute.weg(this.P);this.P=null;this.ph='';this.eilig=0;this.platz=null}}
let leute=null;
const ungesehen=(p,ab=110)=>{const c=C.S.K.C,x=p.x-c.position.x,z=p.z-c.position.z,d=hyp(x,z);if(sofort>0||d>175)return true;const v=c.getWorldDirection(new T.Vector3);return d>((x*v.x+z*v.z)/(d*hyp(v.x,v.z)+1e-6)>.35?ab:22)};

// ---------- Gespraech ----------
const boese=()=>tag()<stand().zorn;
function gruss(id){const h=stand(),e=h.L[id],neu=!h.kennt[id];h.kennt[id]=1;if(boese())return tx('sag.zorn');if(neu)return C.fuell(tx('neu.'+id),{name:name(id)});if(tag()<h.teuer)return tx('sag.teuer');if(e.zu==='weg')return eins(tx('sag.unterwegs'));if(e.treu>=R_.rarAb&&!h.hab[RAR[id].k]&&!e.rarGesagt){e.rarGesagt=1;return tx('sag.rar',tx('rar.'+RAR[id].k+'.name'))}return eins(tx('sag.'+id))}
function wahl(id,L){const Lb=C.Lb,h=stand(),e=h.L[id];
 if(!boese())L.push({t:tx('wahl.ware'),f:()=>{wer_=id;Lb.schluss(1);C.blatt('haendler')}},{t:tx('wahl.neues'),f:()=>Lb.anfang(neues(id))},{t:tx('wahl.wohin'),f:()=>Lb.anfang(wohin(id,e))});
 else L.push({t:tx('wahl.wohin'),f:()=>Lb.anfang(tx('sag.weg'))});
 if(boese()||tag()<h.teuer){const k=R_.suehne,geht_=C.D.kann(k);L.push({t:`<span class="${geht_?'':'fr-fehlt'}">${tx('wahl.suehne',liste(k))}</span>`,f:()=>{if(!C.D.zahle(k)){C.S.ton.spiel('klick',.3);return}h.zorn=h.teuer=0;C.S.ton.spiel('fund',.5);C.sichern();Lb.anfang(tx('sag.suehne'))}})}
 L.push({t:tx('wahl.wer'),f:()=>Lb.anfang(C.fuell(tx('wer.'+id),{name:name(id)}))})}
// art: bei, nach; wir: aus der eigenen Sicht (Blatt), sonst redet ein Haendler
const ortName=(o,art,wir)=>{const k='ort.'+art+'.';return!o||o==='fort'?tx(k+'fort'):o==='treffen'?tx(k+'treffen'):o==='clan'?tx(k+(wir?'uns':'clan')):STAEMME.includes(o)?tx(k+o):tx(k+'platz',C.t('v7.siedlung.ort.'+o))};
function wohin(id,e){return e.zu==='weg'?tx('sag.nach',ortName(e.nach,'nach')):tx('sag.bleibt',ortName(e.ort,'bei'),Math.max(1,Math.round(e.bis-C.St.jetzt)))}
const liste=k=>Object.entries(k).map(([a,n])=>`${n} ${C.Fr.ware(a)}`).join(C.t('v5.zeichen.liste'));
// Was gerade bei den Staemmen los ist: zuerst Gefahr fuer den Clan, dann der Reihe nach alles andere
export function neues(id){const{St}=C,v=v5(),die=s=>gross(C.t('v5.staemme.die.'+s)),nm=s=>C.t('v5.staemme.name.'+s),L=[];
 const zug=v.zuege.find(z=>z.ziel==='clan'&&z.von!=='clan'&&(z.zu==='sammeln'||z.zu==='hin'));if(zug)return tx('neues.zug',die(zug.von),zug.leute?.length||3);
 const st=St.gebiete?.s?.sturm;if(st&&!st.horn&&STAEMME.includes(st.von))L.push(tx('neues.sturm',die(st.von),C.t('v7.siedlung.ort.'+st.id)));
 for(const z of v.zuege)if(z.ziel!=='clan'&&z.von!=='clan'&&z.zu!=='heim'&&STAEMME.includes(z.ziel))L.push(tx('neues.fehde',die(z.von),nm(z.ziel)));
 for(const s of STAEMME){if(!St.steht(s)){L.push(tx('neues.leer',nm(s)));continue}const S_=v.staemme[s],n=St.kaempfer(s,TAL.leben).length,b=St.bez('clan',s);
  L.push(tx(S_.vorrat<10?'neues.hunger':S_.vorrat>40?'neues.satt':'neues.staerke',die(s),n));if(b<TAL.feind)L.push(tx('neues.boese',die(s)));else if(b>TAL.frieden)L.push(tx('neues.gut',die(s)))}
 // Wer sich mit wem zusammengetan hat (nur im Weiten Land)
 for(const b of v.buende||[])if(!b.mit.includes('clan'))L.push(gross(C.t('v5.staemme.kunde.bd.neu',die(b.mit[0]),C.t('v5.staemme.die.'+b.mit[1]))));
 for(const o in WER){const e=stand().L[o];if(o!==id&&stand().kennt[o]&&e.tot==null)L.push(e.zu==='weg'?tx('neues.haendlerWeg',name(o),ortName(e.nach,'nach')):tx('neues.haendler',name(o),ortName(e.ort,'bei')))}
 return L[neuesI++%L.length]}

// ---------- Tauschen ----------
const preis=gib=>{const k=tag()<stand().teuer?R_.mal:1;return Object.fromEntries(Object.entries(gib).map(([a,n])=>[a,Math.max(1,(C.J.werte?.handel<1?Math.round:Math.ceil)(n*k*(C.J.werte?.handel||1)-1e-6))]))};
const kann=k=>Object.entries(k).every(([a,n])=>C.D.hab(a)>=n);
export function handle(id,i){const h=stand(),e=h.L[id],{D,J}=C;if(e.tot!=null||boese())return false;
 if(i==='rar'){const r=RAR[id],k=preis(r.gib);if(h.hab[r.k]||e.treu<R_.rarAb||!kann(k))return false;for(const a in k)D.gib(a,-k[a]);h.hab[r.k]=1;werte();C.karte(tx('rar.'+r.k+'.name'),tx('rar.'+r.k+'.text'),6500);C.S.ton.spiel('erfolg',.7);return true}
 const a=WARE[id][i],k=preis(a.gib),[[x,n]]=Object.entries(a.nimm);if(!(e.rest[i]>0)||!kann(k)||x==='pfeile'&&J.mun.pfeil>=J.max.pfeil)return false;
 for(const q in k)D.gib(q,-k[q]);if(x==='fisch')D.lege(n);else if(x==='pfeile')C.St.U.gib('pfeile',n);else D.gib(x,n);e.rest[i]--;e.treu++;C.St.ansehen('handel');return true}
// Was die seltenen Stuecke am Jaeger aendern; Saat, Beil und Salz rechnet gross.js
function werte(){const w=an&&C?.J?.werte;if(!w)return;const k=stand().hab.obsidian?1.15:1;w.bogenS*=k/(w.obs||1);w.obs=k}
function blatt(el){const id=wer_&&stand().L[wer_].tot==null?wer_:null;if(!id){el.innerHTML=`<p>${tx('blatt.niemand')}</p>`;return tx('titel')}
 const h=stand(),e=h.L[id],{D,J}=C,ware=(w,n,hat)=>`<b class="${hat!==undefined&&hat<n?'fehlt':''}">${n} ${bild(w)}</b><span>${C.Fr.ware(w)}</span>${hat===undefined?'':`<small>${C.Fr.t('hast',hat)}</small>`}`,r=RAR[id],rk=preis(r.gib),da=!!h.hab[r.k],treu=e.treu>=R_.rarAb;
 const zeile=(gib,nimm,i,zu,knopf)=>`<div class="fr-zeile${zu?' fr-zu':''}${i==='rar'?' hd-rar':''}"><div class="fr-gib"><em>${C.Fr.t('markt.gib')}</em>${Object.entries(gib).map(([w,n])=>ware(w,n,D.hab(w))).join('<br>')}</div><i class="fr-pfeil" aria-hidden="true"></i><div class="fr-nimm">${nimm}</div><button class="knopf" data-hd-tausch="${i}" ${zu?'disabled':''}>${knopf}</button></div>`;
 el.innerHTML=`<div class="fr-kopf">${Z.handel||''}<div><strong>${name(id)}</strong><small>${tx('art.'+id)}</small></div><p>${tag()<h.teuer?tx('blatt.teuer'):''}</p></div><div class="fr-markt">${WARE[id].map((a,i)=>{const[[x,n]]=Object.entries(a.nimm),voll=x==='pfeile'&&J.mun.pfeil>=J.max.pfeil,k=preis(a.gib),leer=!(e.rest[i]>0),arm=!kann(k);
  return zeile(k,`<em>${C.Fr.t('markt.nimm')}</em>${ware(x,n)}<small>${leer?tx('blatt.leer'):tx('blatt.noch',e.rest[i])}</small>`,i,leer||arm||voll,C.Fr.t(leer?'markt.morgen':arm?'markt.fehlt':voll?'markt.voll':'markt.tun'))}).join('')}
${zeile(rk,`<em>${tx('blatt.rar')}</em><b class="hd-name">${tx('rar.'+r.k+'.name')}</b><small>${tx('rar.'+r.k+'.text')}</small>`,'rar',da||!treu||!kann(rk),da?tx('blatt.deins'):!treu?tx('blatt.fremd',R_.rarAb-e.treu):kann(rk)?C.Fr.t('markt.tun'):C.Fr.t('markt.fehlt'))}</div>`;return tx('blatt.titel',name(id))}

// ---------- Ueberfall ----------
function ueberfall(id,P){const h=stand(),e=h.L[id],war=boese();h.zorn=tag()+R_.zorn;h.teuer=tag()+R_.teuer;if(C.Lb.rede?.P===P)C.Lb.schluss(1);if(!war)C.meldung(tx('boese',name(id)),'boese',5000);
 for(const o in WER){const q=h.L[o];if(q.zu==='da'&&q.ort==='clan'||o===id){if(A[o])A[o].eilig=1;if(q.zu==='da')q.bis=C.St.jetzt}}C.sichern()}
function stirbt(id,P,von){const h=stand(),e=h.L[id],r=A[id],ich=von===C.J;e.tot=C.St.jetzt;C.S.ton.spiel('nieder_'+P.d.w,.9,P.p);P.d.tot={tag:tag()};leute.vergiss(P);C.S.falle(P.t);
 if(ich){ueberfall(id,P);for(const s of STAEMME)if(C.St.steht(s))C.St.aendere('clan',s,R_.ruf);C.meldung(tx('tot',name(id)),'boese',6000);e.beute=[P.p.x,P.p.z]}else C.meldung(tx('totFern',name(id)),'boese',5000);
 if(r){r.P=null;r.liegenGeblieben=1;r.ph='steht'}delete daten[id+e.n];C.sichern()}
const BEUTE={fell:4,schmuck:2,harz:3,stein:3};

export const haendler={name:'haendler',suchRang:31,A,
 bereit(ctx){C=ctx;ctx.Hd=this;leute=this.leute=new Fremdleute(ctx.S);
  leute.beiTreffer=(P,n,von)=>{P.d.leben=Math.max(1,Math.round(P.huelle.leben));C.S.ton.spiel('schmerz_'+P.d.w,.7,P.p);if(von===C.J)ueberfall(P.d.haendler,P)};
  leute.beiTod=(P,von)=>stirbt(P.d.haendler,P,von);leute.ungesehen=p=>ungesehen(p);stand()},
 auf(){an=true;sofort=2;takt=0;zugleich=1;wege.clear();plaetze.clear();for(const id in WER)A[id]=new Auftritt(id);rechne(C.St.jetzt);werte();bereiteVor(C.S,Object.keys(WER).map(person))},
 ab(){for(const id in A)A[id].weg();an=false},
 leere(){leute?.leer();for(const id in A)delete A[id];an=false},
 zeit(h,sprung){if(!sprung||!an)return;sofort=2;takt=0;for(const id in A)A[id].weg()},
 erwacht(){if(an){sofort=2;takt=0;zugleich=1;this.schritt(1e-4)}},// das Bild ist noch schwarz: wer da ist, steht schon da, auch wenn mehrere rasten
 schritt(dt){if(!an)return;leute.schritt(dt);sofort-=dt;
  if((takt-=dt)<=0){takt=.25;rechne(C.St.jetzt);const innen=drinnen(C.J.p);
   for(const id in A){const r=A[id],e=stand().L[id];if(e.tot!=null){if(r.stand&&hyp(r.stand.position.x-C.J.p.x,r.stand.position.z-C.J.p.z)>NAH||e.tot==null){r.liegenGeblieben=0;r.weg()}continue}
    const q=innen?null:wo(id);if(!r.P){if(q&&hyp(q.x-C.J.p.x,q.z-C.J.p.z)<NAH){/* hinter der Blende alle auf einmal, sonst einer je Bild und Takt */if(zugleich){leute.holT=0;C.S.Ko.bild=-1}r.komm(q)}else if(r.tiere.length)r.weg()}
    else if(innen||hyp(r.P.p.x-C.J.p.x,r.P.p.z-C.J.p.z)>NAH+35)r.weg()}zugleich=0}
  for(const id in A)A[id].schritt(dt)},
 bild(dt){if(an)for(const id in A)A[id].bild(dt)},
 suche(p){if(!an||drinnen(p))return null;const P=leute.naechste(C.J);if(P&&!A[P.d.haendler]?.eilig)return{art:'reden',rang:20,wer:P,wert:gemeint(C.J,P,2.6),text:C.t('tun.reden',C.name(P.d)),tu:()=>C.Lb.sprich(P)};
  for(const id in WER){const e=stand().L[id];if(e.beute&&hyp(e.beute[0]-p.x,e.beute[1]-p.z)<2.6)return{art:'fund',rang:61,halten:1.8,text:tx('beute'),tu:()=>{for(const k in BEUTE)C.D.gib(k,BEUTE[k]);e.beute=null;C.S.ton.spiel('fund',.5);C.meldung(liste(BEUTE),'gut');C.sichern()}}}
  return null},
 marken(){const p=C.S.Orte.ort(),o=[];for(const id in A){const r=A[id],e=stand().L[id];if(e.tot!=null)continue;if(r.P&&!r.P.t.weit&&!r.eilig){const d=hyp(r.P.p.x-p.x,r.P.p.z-p.z);if(d>4&&d<150)o.push({x:r.P.p.x,z:r.P.p.z,zeichen:'handel',text:'',farbe:'#ffd08a'})}}return o},
 // Ostros Boot: 'da' liegt am Ufer, 'weg' unterwegs mit ihm, null: hier gibt es keins
 boot(){if(!an)return null;const e=stand().L.ostro;if(e.tot!=null)return null;return e.zu==='da'&&e.ort==='clan'?'da':A.ostro?.P?'weg':null},
 // Zeile fuer das Blatt der Staemme, nur wen man schon kennt
 zeile(){const h=stand(),L=Object.keys(WER).filter(id=>h.kennt[id]&&h.L[id].tot==null);return L.length?`<section class="hd-liste"><h3>${Z.handel||''} ${tx('titel')}</h3><p>${L.map(id=>{const e=h.L[id];return`<b>${name(id)}</b> <small>${tx('art.'+id)} · ${e.zu==='weg'?tx('liste.weg',ortName(e.nach,'nach',1)):tx('liste.da',ortName(e.ort,'bei',1))}</small>`}).join('<br>')}</p></section>`:''},
 blatt:{haendler(el){return blatt(el)}},
 klick(b){const i=b.dataset.hdTausch;if(i===undefined)return false;if(handle(wer_,i==='rar'?i:+i)){if(i!=='rar')C.S.ton.spiel('fund',.5);C.sichern()}C.zeige('haendler');return true},
 // Fuer Pruefungen und den Film
 rechne,wo,rast,pfad,stand,werte,handle,neues}; 
