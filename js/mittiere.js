// Tiere beim gemeinsamen Spiel: Der Gastgeber rechnet sie, die Gaeste zeigen Abbilder (zusammen.js reicht die Pakete weiter).
//
// Gastgeber: Huelle je Gast in S.gaeste, damit Tiere ihn bemerken, fliehen und angreifen (ki.js); packeTiere() fuer das, was ein Gast sehen kann.
// Gast: S.gast=1, eigene Herden bleiben leer. Abbild ist ein Wesen, das statt eigener Einfaelle den Paketen folgt; Gang, Spuren, Laute, Sturz und
// Zerlegen laufen wie immer. Wen er trifft, meldet er; ob das Tier stirbt, sagt der Gastgeber.
import {HOCH} from './baumklettern.js';
import {T} from './kern.js';import {Wesen,Herde,Zahm} from './ki.js';import {gestalt,koerpersprache} from './wolf.js';import {WERTE,TIERE,ZONE} from './arten.js';import {ARTEN} from './tier.js';
const V=T.Vector3,PI=Math.PI,kl=T.MathUtils.clamp,mi=(a,b,t)=>a+(b-a)*t,dw=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const ZU=['grasen','wandern','schauen','wachsam','flucht','angriff','sprung','schlag','kreisen','weichen','drohen','aufrecht','schleichen','kauern','schlafen','beute','satt','tot','lauern','ducken','packen','sonnen','klettern'],ZONEN=[...Object.keys(ZONE),'Blut'];
export const TLANG=31,SICHT=320,MEIST=70;const SPAET=.2,KOPF=6;// ab hier zeigt der Gast, was vor .2 s war: Tiere kommen zehnmal je Sekunde
let nr=0,herdeNr=0;
const byte=(d,o,x,m)=>d.setUint8(o,kl(x/m,0,1)*255);

// ---------- Gastgeber ----------
// p: Ort des Gasts. Liefert Uint8Array: ms, Zahl, dann je Tier TLANG Bytes, die naechsten zuerst.
// zahm: der Wolf der Sippe. Er geht als erster mit (Bit 64), statt der Groesse mit seinem Alter, statt der Seitennase mit der Rute, statt 'lahm' mit seiner Lage
export function packeTiere(S,p,zahm){
 const L=S.tiere.filter(w=>!w.verhalten||w.verhalten!=='folge').map(w=>[w,Math.hypot(w.p.x-p.x,w.p.z-p.z)]).filter(q=>q[1]<SICHT).sort((a,b)=>a[1]-b[1]).slice(0,MEIST);if(zahm&&Math.hypot(zahm.p.x-p.x,zahm.p.z-p.z)<SICHT)L.unshift([zahm]);
 const b=new Uint8Array(KOPF+L.length*TLANG),d=new DataView(b.buffer);d.setUint32(0,performance.now()>>>0);d.setUint16(4,L.length);let o=KOPF;
 for(const[w]of L){const s=w.o;w.mitNr??=nr=nr%65535+1;
  d.setUint16(o,w.mitNr);d.setUint8(o+2,TIERE.indexOf(w.art));d.setUint8(o+3,Math.max(0,ZU.indexOf(w.T.klettert&&!w.tot?'klettern':w.zu)));d.setFloat32(o+4,w.p.x);d.setFloat32(o+8,w.p.z);d.setUint16(o+12,((w.yaw/(2*PI)%1+1)%1)*65535);
  byte(d,o+14,w.v,25);w.jung?byte(d,o+15,w.gr-.3,.6):byte(d,o+15,w.gr-.7,.8);byte(d,o+16,w.leben/w.max,1);byte(d,o+17,w.alarm,1.6);byte(d,o+18,w.T.maul||0,1);byte(d,o+19,s.fressen||0,1.5);byte(d,o+20,w.T.klettert?w.kl5?.y/HOCH:w.T.auf||0,1);byte(d,o+21,w.T.ruhe||0,1);byte(d,o+22,s.ruessel||0,1);
  d.setUint8(o+23,(w.tot&&!(w.tau>0)?1:0)|(w.brennt>0?2:0)|(s.droh?4:0)|(s.blick?8:0)|(w.tau>0?16:0)|(w.meineT||w.dakoT?32:0)|(w===zahm?64:0)|(w.jung?128:0));if(w===zahm){byte(d,o+15,w.alt,1);byte(d,o+22,w.leib?.wedelZ||0,1.5)}
  const k=s.blick;for(let i=0;i<3;i++)d.setInt8(o+24+i,k?kl([k.x,k.y,k.z][i],-1,1)*127:0);
  d.setUint8(o+27,Math.max(0,ZONEN.indexOf(w.zone)));d.setUint8(o+28,w.td?((Math.atan2(w.td.x,w.td.z)/(2*PI)+1)%1)*255:0);d.setUint8(o+29,w===zahm?(w.sitzt?1:0)|(w.liegt?2:0)|(w.liegtNieder?4:0):Math.max(0,(w.T.lahm||0)));d.setUint8(o+30,w.herde?w.herde.mitNr??=herdeNr=herdeNr%255+1:0);o+=TLANG}
 return b}
// Koerper eines Gasts fuer die Tiere: sag(o) schickt ihm, was ihm geschieht
export function huelle(Z,sag){return{mitspieler:1,art:'jaeger',p:Z.p,get partei(){return Z.partei},sicher:false,T:{treffer:()=>null},get v(){return Z.tempo},get yaw(){return Z.tempo>.2?Math.atan2(Z.v.x,Z.v.z):Z.yaw+PI},get hock(){return Z.hock||0},get fackel(){return Z.waffe==='fackel'&&!Z.schw},auge:o=>Z.auge(o),get leben(){return Z.unter?0:Z.leben},get tot(){return!!Z.tot||!Z.mit.da||Z.leben<=0},
 an:true,sag,maxLeben:100,laerm:0,get unter(){return!!Z.unter},get schw(){return!!Z.schw},/* ein Boot gilt fuer Walrosse, robben.js */get reitet(){const r=Z.reitet;return r?.boot&&r.b?r:null},get tempo(){return Z.tempo},get ziel(){return Z.ziel?1:0},
 schaden(n,art,von,x){sag({k:'biss',n:+n.toFixed(1),art,nr:von?.mitNr||0,...von?.kopf?{kid:von.kopf.id,t:Math.round(performance.now()),...x}:{},x:von?.p?.x,z:von?.p?.z})},stoss(x,z,y=0){sag({k:'stoss',v:[+x.toFixed(2),+y.toFixed(2),+z.toFixed(2)]})}}}
// Ein Gast hat ein Tier getroffen oder zerlegt
export function getroffen(S,o,H){const w=S.tiere.find(x=>x.mitNr===o.nr);if(!w||w.tot||!ZONEN.includes(o.zone)||!(o.s>=0)||!Array.isArray(o.d)||!o.d.every(Number.isFinite))return;
 if(o.g>0){w.gift=14;w.giftS=Math.min(20,o.g)}if(o.b)w.brennt=5;if(o.dk)w.dakoT=(w.dakoT||0)+1;else w.gastT=(w.gastT||0)+1;
 w.treffer(o.zone,Math.min(400,o.s),new V(...o.d).normalize(),H,{typ:o.typ==='speer'?'speer':'pfeil',stumpf:o.st?kl(+o.st||0,0,1):0,wucht:kl(+o.w||.5,0,2),harpune:!!o.hp})}
// Leine der Harpune eines Gasts: o.x,o.z wo sie beginnt, o.l wie lang; gezogen wird in harpune.js
export function geleint(S,o,H){const w=S.tiere.find(x=>x.mitNr===o.nr);if(!w||!H||!S.fremdeLeine)return;if(o.aus)return S.fremdeLeine(w,{aus:1});
 if([o.x,o.z,o.l].every(Number.isFinite)&&o.l>0&&o.l<26&&Math.hypot(o.x-H.p.x,o.z-H.p.z)<14&&Math.hypot(o.x-w.p.x,o.z-w.p.z)<45)S.fremdeLeine(w,o)}
export function gefesselt(S,o){const w=S.tiere.find(x=>x.mitNr===o.nr);if(w&&!w.tot&&o.t>0){w.festT=Math.max(w.festT||0,Math.min(12,o.t));w.alarm=1.6}}
// Die Leute eines Gasts treiben eine Herde oder scheuchen sie im Ring zurueck (Bande, unten). neu: sie brechen gerade los
export function getrieben(S,o,H){
 const h=S.herden.find(h=>h.mitNr===o.h&&h.L.some(w=>!w.tot&&!w.weg));if(!h||!H||Math.hypot(h.mitte.x-H.p.x,h.mitte.z-H.p.z)>420)return;
 if(o.aus){h.von=null;h.gastT=0;return}
 if(Number.isFinite(o.fa)){h.von=null;h.gastT=0;h.fa=o.fa;for(const q of h.L){q.fl=1;q.neuZiel=0}return}
 if(!WERTE[h.art].treibbar||!Number.isFinite(o.x)||!Number.isFinite(o.z)||Math.hypot(h.mitte.x-o.x,h.mitte.z-o.z)>220)return;
 if(o.neu){h.fa=undefined;h.gastT=S.J.t||.01}
 if(o.neu||h.von)h.von=new V(o.x,0,o.z);
 if(S.J.t-h.gastT<8)for(const w of h.L)if(!w.tot&&!w.weg){w.alarm=Math.max(w.alarm,1.25);if(!/flucht|angriff/.test(w.zu)){w.fl=0;w.setz('flucht')}}}
// der Gast ist fort, niemand treibt mehr
export function treibAus(S){for(const h of S.herden)if(h.gastT){h.von=null;h.gastT=0}}
// Ein Gast hat ein Wildpferd bestiegen oder ist abgeworfen worden
export function genommen(S,Lb,n){const w=S.tiere.find(x=>x.mitNr===n);if(!w||w.tot)return;const L=w.herde.L,i=L.indexOf(w);Lb.raus(w);if(i>=0)L.splice(i,1)}
export function gegeben(S,o){if(!/^(pferd|rentier)$/.test(o.art)||!Number.isFinite(o.x)||!Number.isFinite(o.z)||!(o.gr>.6&&o.gr<1.6))return;const w=S.herde(o.art,1,o.x,o.z).L[0];if(!w)return;w.gr=o.gr;w.T.g.scale.setScalar(o.gr);w.alarm=1.6;w.setz('flucht')}
// Raubtiere, die das Feuer einer Gruendung anlockt (siedlung.js)
export function gehetzt(S,o,H){if(!/^(wolf|loewe)$/.test(o.art)||!(o.n>0&&o.n<5)||!Number.isFinite(o.x)||!Number.isFinite(o.z)||!H||Math.hypot(H.p.x-o.x,H.p.z-o.z)>200||S.tiere.length>160||S.J.t-(H.hetzT??-99)<15)return;H.hetzT=S.J.t;const h=S.herde(o.art,Math.round(o.n),o.x,o.z,{weit:1});h.jagd=1;for(const w of h.L){w.alarm=1.2;w.sinnT=0}}
export function zerlegt(S,Lb,n){const w=S.tiere.find(x=>x.mitNr===n);if(!w?.tot||w.zerlegt)return;w.zerlegt=1;if(S.gerippe?.(w))S.knochen.push(w.p.clone());Lb.raus(w)}

// ---------- Gast ----------
const da=new Map,fort=new Set;let ver=null,H0=null,S=null,melde=null,herde0=null;
// Herde aus Abbildern: fuer Truppbefehle, Treiben und Kompass. Wohin sie laeuft, entscheidet der Gastgeber; was die eigenen Leute tun, wird gemeldet
const banden=new Map;
class Bande extends Herde{
 constructor(n,art){super(S,art,0,0,0);this.gastNr=n;this.sagT=0}
 alarm(){}
 schritt(dt){this.panik=this.L.some(w=>!w.tot&&w.zu==='flucht')?1:Math.max(0,this.panik-dt);const l=this.L.filter(w=>!w.tot);if(l.length){this.mitte.set(0,0,0);for(const w of l)this.mitte.add(w.p);this.mitte.multiplyScalar(1/l.length)}}
 get von(){return this.von_||null}
 set von(p){const neu=p&&!this.von_;if(!p&&this.von_)melde({k:'treib',h:this.gastNr,aus:1});else if(p&&(neu||S.zeit-this.sagT>.3)){this.sagT=S.zeit;melde({k:'treib',h:this.gastNr,x:+p.x.toFixed(1),z:+p.z.toFixed(1),neu:neu?1:0})}this.von_=p||null}
 get fa(){return undefined}
 set fa(a){if(Number.isFinite(a))melde({k:'treib',h:this.gastNr,fa:+a.toFixed(2)})}}
function bande(n,art){let h=banden.get(n);if(!h||h.art!==art){if(h)ohne(h);h=new Bande(n,art);banden.set(n,h);S.herden.push(h)}return h}
function ohne(h){banden.delete(h.gastNr);const i=S.herden.indexOf(h);if(i>=0)S.herden.splice(i,1)}
// wer gerade dazugehoert
function ordne(){for(const h of banden.values())h.L.length=0;for(const w of da.values())if(w.herde.gastNr&&S.tiere.includes(w))w.herde.L.push(w);for(const h of[...banden.values()])if(h.L.length)h.leerT=0;else if((h.leerT=(h.leerT||0)+1)>30)ohne(h)}
class Abbild extends Wesen{
 constructor(nr,art,x,z,yaw,gr){
  super(S,art,x,z,yaw,H0);H0.L.length=0;this.mitNr=nr;this.gr=gr;this.T.g.scale.setScalar(gr);this.verhalten='folge';this.bild5=1;this.w=Object.create(this.w,{raub:{value:0}});this.sinnT=1e9;this.dreh=0;this.L=[];this.max=100;this.leben=100;this.herde={...H0,L:[this],mitte:this.p,m:this.p.clone(),panik:0,alarm(){}}}
 // eigene Einfaelle hat es keine: Es steht dort, wo der Gastgeber es sieht
 folge(){
  const L=this.L,t=this.S.zeitN-SPAET;while(L.length>2&&L[1].t<=t)L.shift();const a=L[0],b=L[1]||a,w=b===a?0:kl((t-a.t)/(b.t-a.t),0,1),dt=this.dt_,vor=t>b.t?kl(t-b.t,0,.3):0,o=this.o;
  const v=mi(a.v,b.v,w),y=a.yaw+dw(a.yaw,b.yaw)*w,sx=Math.sin(y),sz=Math.cos(y);
  this.dreh+=(kl(dw(a.yaw,b.yaw)/Math.max(.05,b.t-a.t),-4,4)-this.dreh)*Math.min(1,dt*8);this.yaw=this.zy=y-this.dreh*dt*(v>.3?1:0);this.v=this.vz=v;this.ziel=null;
  this.p.x=mi(a.x,b.x,w)+sx*v*(vor-dt);this.p.z=mi(a.z,b.z,w)+sz*v*(vor-dt);
  if(this.zu!==b.zu&&b.zu!=='tot'){this.zu=b.zu;this.zt=0}this.leben=Math.max(1,b.leben*this.max);this.alarm=b.alarm;this.blut=0;this.gift=0;if(b.brennt)this.brennt=.5;
  this.T.maul=b.maul;o.fressen=b.fressen;o.ruessel=b.ruessel;o.droh=b.droh?1:0;this.auf=b.auf;this.ruhe=b.ruhe;this.T.lahm=b.lahm;o.blick=b.blick;
  const J=this.S.J;this.d=Math.hypot(J.p.x-this.p.x,J.p.z-this.p.z);if(b.taumel)this.T.schwach=Math.min(1,(this.T.schwach||0)+dt*.7)}
 schritt(dt){this.dt_=dt;
  if(!this.tot&&this.L.length){const b=this.L.find(x=>x.tot);if(b&&b.t<=this.S.zeitN-SPAET+.05){this.sterbe(b)}}
  super.schritt(dt)}
 sterbe(b){this.p.x=b.x;this.p.z=b.z;const d=new V(Math.sin(b.td),0,Math.cos(b.td));this.frei_=1;this.leben=0;super.stirb(b.zone,d,0);this.tau=0}
 stirb(){}// das entscheidet der Gastgeber
 hoere(){}
 waehle(){}
 // der Koerper faellt hier fuer sich, aber dorthin, wo er beim Gastgeber liegt
 sturz(dt,dc){const b=this.L.at(-1),st=this.st,W=this.S.W,p=this.p;
  if(st&&!st.ruht&&b?.tot){const k=1-Math.exp(-dt*5),x=(b.x-p.x)*k,z=(b.z-p.z)*k,y=W.hoehe(p.x+x,p.z+z)-W.hoehe(p.x,p.z);for(const q of st.L){q.x+=x;q.ox+=x;q.y+=y;q.oy+=y;q.z+=z;q.oz+=z}}
  super.sturz(dt,dc)}
 // Bola um die Beine: nahkampf.js setzt es hier, der Gastgeber haelt das Tier fest
 get festT(){return this.fest_||0}
 set festT(t){if(t>(this.fest_||0)+.3)melde({k:'fest',nr:this.mitNr,t:+t.toFixed(1)});this.fest_=t}
 // meine Treffer gehen an den Gastgeber, hier zuckt es nur
 treffer(zone,schaden,d,wer,info){if(this.tot)return 0;this.T.zuck=.6;this.T.ruck(d,kl((info?.wucht??.5)*this.w.wucht*.9,.02,1.2),true);if(info?.p&&this.S.blutAn!==false)this.wu=this.T.wunde(info.p,info.k,this.T.A.gr*.06*this.w.wunde);
  const ich=wer===this.S.J;if(ich||wer?.d&&this.S.Si.von(wer.d.id)?.folge)melde({k:'treffer',dk:ich?0:1,nr:this.mitNr,zone,s:+schaden.toFixed(1),d:[d.x,d.y,d.z].map(x=>+x.toFixed(3)),typ:info?.typ,w:info?.wucht,g:this.gift>13?+this.giftS.toFixed(2):0,b:this.brennt>4?1:0,st:info?.stumpf?+info.stumpf.toFixed(2):0,hp:ich&&info?.typ==='speer'&&!this.leine&&this.S.W.harpune?.an()?1:0});return schaden}}

// Der Wolf der Sippe: ein zahmes Tier ohne eigenen Willen, das den Paketen folgt (wolf.js ruht beim Gast)
let zahm=null;
function zahmer(e,alt,lage){
 if(!zahm||!S.gefolge.includes(zahm)){const h=zahm=new Zahm(S,'wolf',e.x,e.z,e.yaw);koerpersprache(h);h.L=[];h.kind=1;h.alt=-1;h.max=h.leben=100;h.tu=nachgehen}
 const h=zahm,n=h.L.at(-1);if(Math.abs(alt-h.alt)>.01){gestalt(h.T,alt,h.alt>=0);h.alt=alt;h.gr=h.T.g.scale.y}
 e.lage=lage;if(n&&Math.hypot(n.x-e.x,n.z-e.z)>25)h.L=[];h.L.push(e);if(h.L.length>12)h.L.shift();h.fehlt=0}
function nachgehen(dt,h){
 const L=h.L,t=S.zeitN-SPAET;while(L.length>2&&L[1].t<=t)L.shift();const a=L[0],b=L[1]||a,w=b===a?0:kl((t-a.t)/(b.t-a.t),0,1),y=a.yaw+dw(a.yaw,b.yaw)*w,v=mi(a.v,b.v,w);
 h.yaw=h.zy=y;h.v=h.vz=v;h.p.x=mi(a.x,b.x,w)-Math.sin(y)*v*dt;h.p.z=mi(a.z,b.z,w)-Math.cos(y)*v*dt;h.sitzt=b.lage&1;h.liegt=b.lage&6?1:0;h.o.blick=b.blick;h.o.fressen=b.fressen;h.T.maul=b.maul;h.leib.wedelZ=b.ruessel*1.5}
const zahmFort=()=>{if(zahm&&S.gefolge.includes(zahm))zahm.fort();zahm=null};
// S_: Buehne, m(o): an den Gastgeber
// eigen: der Gast fuehrt einen eigenen Clan (gegen.js). S.mitglied heisst: Er gehoert zum Clan des Gastgebers, der auch Vorrat, Leute und Zeit rechnet
export function gastAn(S_,m,eigen){S=S_;melde=m;S.gast=1;S.mitglied=eigen?0:1;S.zeitN=0;ver=null;da.clear();fort.clear();banden.clear();H0=new Herde(S,'hirsch',0,0,0);H0.L=[];S.mitTier={leine(w,a,l,b,zug){if(w.mitNr)melde(a?{k:'leine',nr:w.mitNr,x:+a.x.toFixed(2),z:+a.z.toFixed(2),l:+l.toFixed(2),b:b?1:0,zug:zug?1:0}:{k:'leine',nr:w.mitNr,aus:1})},nimm(w){if(w.mitNr){fort.add(w.mitNr);melde({k:'nimm',nr:w.mitNr})}},gib:(art,p,gr)=>melde({k:'gib',art,x:+p.x.toFixed(2),z:+p.z.toFixed(2),gr:+gr.toFixed(3)}),hetz:(art,n,x,z)=>melde({k:'rudel',art,n,x:+x.toFixed(1),z:+z.toFixed(1)})};herde0??=S.herde;S.herde=function(art,n,...r){return herde0.call(this,art,0,...r)};for(const w of[...S.tiere])w.T.weg();S.tiere.length=0}
export function gastAus(){if(!S)return;zahmFort();S.gast=S.mitglied=0;S.mitTier=null;S.herde=herde0;for(const w of da.values()){const i=S.tiere.indexOf(w);if(i>=0){S.tiere.splice(i,1);w.T.weg()}}da.clear();for(const h of[...banden.values()])ohne(h)}
export const abbild=n=>da.get(n);
export const vergiss=w=>{if(w?.mitNr)fort.add(w.mitNr)};
export function uhr(jetzt){if(ver!==null&&S)S.zeitN=jetzt-ver}
export function nimmTiere(b,Lb,jetzt){
 if(!S?.gast||b.length<KOPF)return;const d=new DataView(b.buffer,b.byteOffset,b.length),t=d.getUint32(0)/1000,n=d.getUint16(4),v=jetzt-t;if(b.length<KOPF+n*TLANG)return;
 ver=ver===null||Math.abs(v-ver)>5||v<ver?v:ver+(v-ver)*.004;S.zeitN=jetzt-ver;const hier=new Set;let zDa=false;
 for(let i=0,o=KOPF;i<n;i++,o+=TLANG){
  const nr=d.getUint16(o),art=TIERE[d.getUint8(o+2)],x=d.getFloat32(o+4),z=d.getFloat32(o+8);if(!art||!ARTEN[art]&&!S.Nach?.hol(art)||!Number.isFinite(x+z)||fort.has(nr))continue;hier.add(nr);
  const f=d.getUint8(o+23),u=k=>d.getUint8(o+k)/255,e={t,x,z,yaw:d.getUint16(o+12)/65535*2*PI,zu:ZU[d.getUint8(o+3)]||'grasen',v:u(14)*25,leben:u(16),alarm:u(17)*1.6,maul:u(18),fressen:u(19)*1.5,auf:u(20),ruhe:u(21),ruessel:u(22),tot:!!(f&1),brennt:!!(f&2),droh:!!(f&4),blick:f&8?new V(d.getInt8(o+24)/127,d.getInt8(o+25)/127,d.getInt8(o+26)/127):null,taumel:!!(f&16),zone:ZONEN[d.getUint8(o+27)]||'Blut',td:u(28)*2*PI,lahm:d.getUint8(o+29)};
  if(f&64){zDa=true;zahmer(e,u(15),e.lahm);continue}
  let w=da.get(nr);if(w&&(w.art!==art||!S.tiere.includes(w))){da.delete(nr);if(S.tiere.includes(w))Lb.raus(w);w=null}
  if(!w){w=new Abbild(nr,art,x,z,e.yaw,f&128?.3+u(15)*.6:.7+u(15)*.8);if(f&128){w.jung=1;w.T.kalb(w.gr)}da.set(nr,w);S.tiere.push(w)}
  const hn=d.getUint8(o+30);if(hn&&w.herde.gastNr!==hn)w.herde=bande(hn,art);
  w.L.push(e);if(w.L.length>12)w.L.shift();w.fehlt=0}
 if(zahm&&!zDa&&++zahm.fehlt>8)zahmFort();
 for(const[k,w]of da)if(!hier.has(k)&&++w.fehlt>8){da.delete(k);if(!S.tiere.includes(w))continue;if(w.tot&&w.d<150&&S.gerippe?.(w))S.knochen.push(w.p.clone());Lb.raus(w)}
 ordne()}
