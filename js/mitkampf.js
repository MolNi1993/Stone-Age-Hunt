// Kaempfe beim gemeinsamen Spiel. Der Gastgeber fuehrt alle Streiter, auch die in der Naehe eines Gasts (krieger.js, gefecht.js);
// Gaeste zeigen Abbilder davon und melden, wen sie treffen. zusammen.js reicht die Pakete weiter.
//
// Gastgeber: packeKampf(Kr,p,nr) fuer das, was ein Gast sehen kann; getroffen, gestossen, taumelt: was ein Gast gemeldet hat.
// Gast: Ein Abbild ist ein gewoehnlicher Streiter (oder Laeufer), dessen schritt durch folge ersetzt ist: Ort, Blick, Bewegung und Waffe kommen aus den Paketen.
// Es zeigt, was vor SPAET Sekunden war. Hiebe und Pfeile gegen den Gast warten ebenso lange, sonst traefen sie, ehe man sie kommen sieht.
import {T} from './kern.js';import {BEWEGUNG} from './kampf.js';import {ARTEN_L,haenge,loslassen} from './klettern.js';import {ZONE_MENSCH} from './arten.js';
const V=T.Vector3,PI=Math.PI,kl=T.MathUtils.clamp,mi=(a,b,t)=>a+(b-a)*t,dw=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),enc=new TextEncoder,dec=new TextDecoder;
const WAFFE=['','speer','keule','axt','bogen'],ART=['',...Object.keys(BEWEGUNG)],ZONEN=[...new Set(['Brust',...Object.keys(ZONE_MENSCH),'Blut'])];
const SICHT=230,MEIST=48,SPAET=.2,KOPF=5,KLANG=26,ICH=200,ZEUG=24,ZU=['liegt','getragen','steht','kippt'];// KLANG: Bytes je Streiter nach dem Namen; ab ICH ist das Ziel ein Spieler

// ---------- Gastgeber ----------
// p: Ort des Gasts, nr(ziel): Nummer eines Spielers oder 0, partei: sein Clan
export function packeKampf(Kr,p,nr,partei='clan'){
 const L=[];
 for(const o of Kr.L.values()){const d=Math.hypot(o.p.x-p.x,o.p.z-p.z);if(d<SICHT||o.P&&o.t.weit)L.push([o,d])}
 for(const l of Kr.leichen)if(l.zeit<3&&Math.hypot(l.o.p.x-p.x,l.o.p.z-p.z)<SICHT)L.push([l.o,0]);
 L.sort((a,b)=>a[1]-b[1]);if(L.length>MEIST)L.length=MEIST;
 const N=new Map(L.map(([o],i)=>[o.h,i])),Z=Kr.ctx.S.W.wall?.geraete?.(p,SICHT)||[],I=L.map(([o])=>enc.encode(o.id)),b=new Uint8Array(KOPF+I.reduce((n,i)=>n+1+i.length+KLANG,0)+(Z.length?1+Z.length*ZEUG:0)),d=new DataView(b.buffer);
 d.setUint32(0,performance.now()>>>0);d.setUint8(4,L.length);let q=KOPF;
 L.forEach(([o],i)=>{
  const t=o.t,h=o.h,K=o.K,F=o.F,von=h?.von;b[q]=I[i].length;b.set(I[i],q+1);q+=1+I[i].length;
  d.setFloat32(q,o.p.x);d.setFloat32(q+4,o.p.z);d.setUint16(q+8,((o.yaw/(2*PI)%1+1)%1)*65535);d.setInt8(q+10,kl(t.v||0,-12,12)*10);
  d.setUint8(q+11,(h?1:0)|(t.weit?2:0)|(t.lieg!=null?4:0)|(h?.tot?8:0)|(o.dabei?16:0)|(o.zu==='ergibt'?32:0)|(h?.partei===partei?64:0)|(h?.nieder?128:0));
  d.setUint8(q+12,WAFFE.includes(t.wa||'')?WAFFE.indexOf(t.wa||''):255);d.setUint8(q+13,Math.max(0,ART.indexOf(K?.art||'')));d.setUint16(q+14,kl(K?.art?K.zeit:0,0,60)*1000);d.setUint8(q+16,kl((K?.tempo||1)/4,0,1)*255);
  d.setUint8(q+17,F?N.has(F)?N.get(F)+1:nr(F)?ICH+nr(F):0:0);d.setUint8(q+18,kl((h?.leben??100)/200,0,1)*255);d.setUint8(q+19,kl((t.hoch||0)/8,0,1)*255);d.setUint8(q+20,kl(t.hocke||0,0,1)*255);
  d.setUint8(q+21,Math.max(0,ZONEN.indexOf(h?.zone)));d.setUint8(q+22,((von?.p?Math.atan2(o.p.x-von.p.x,o.p.z-von.p.z):o.yaw+PI)/(2*PI)%1+1)%1*255);d.setUint8(q+23,kl((K?.hoch||1.15)/3,0,1)*255);d.setUint8(q+24,t.sprosse?1+ARTEN_L.indexOf(t.sprosse.art):0);d.setUint8(q+25,kl(t.sprosse?.k||0,0,1)*255);q+=KLANG});
 // Leitern und Rammbock: Nummer, Art und Zustand, Ort, Drehung, Aufrichten, wie weit jemand hinauf ist
 if(Z.length){d.setUint8(q++,Z.length);for(const l of Z){const m=l.m;d.setUint8(q,l.nr);d.setUint8(q+1,(l.art==='ramme'?8:l.art==='dach'?4:0)|Math.max(0,ZU.indexOf(l.zu)));['x','y','z'].forEach((k,i)=>d.setFloat32(q+2+i*4,m.position[k]));['x','y','z','w'].forEach((k,i)=>d.setInt16(q+14+i*2,m.quaternion[k]*32000));d.setUint8(q+22,kl(l.q,0,1)*255);d.setUint8(q+23,l.auf?1+kl(l.auf.qk||0,0,1)*254:0);q+=ZEUG}}
 return b}
const streiter=(Kr,id,H)=>{const o=typeof id==='string'?Kr.L.get(id):null;return o?.h&&!o.h.tot&&o.h.partei!==(H?.partei||'clan')?o:null};
// H: Huelle des Gasts, der getroffen hat
export function getroffen(Kr,o,H){
 const w=streiter(Kr,o.kid,H);if(!w||!H||!ZONEN.includes(o.zone)||!(o.s>=0)||!Array.isArray(o.d)||o.d.length!==3||!o.d.every(Number.isFinite))return;
 if(!w.G||w.G.aus)Kr.angegriffen(w,H);
 w.h.treffer(o.zone,Math.min(400,o.s),new V(...o.d).normalize(),H,{typ:/^(pfeil|speer|keule|axt)$/.test(o.typ)?o.typ:'pfeil',wucht:kl(+o.w||.5,0,2),schwer:!!o.schwer,bricht:!!o.bricht})}
export function gestossen(Kr,o,H){const w=streiter(Kr,o.kid,H);if(w&&Array.isArray(o.v)&&o.v.every(x=>Number.isFinite(x)&&Math.abs(x)<30))w.h.stoss(o.v[0],o.v[1],o.v[2])}
export function taumelt(Kr,o,H){const w=streiter(Kr,o.kid,H);if(w&&o.sek>0)w.taumelt(Math.min(3,o.sek))}

// ---------- Gast ----------
let S=null,Kr=null,melde=null,Q=[],ichNr=()=>0,spieler=()=>null;const griff=new Map;
// m(o): an den Gastgeber; nr(): meine Nummer; wer(n): Abbild eines anderen Spielers
export function kampfAn(S_,Kr_,m,nr,wer){S=S_;Kr=Kr_;melde=m;ichNr=nr;spieler=wer;Q=[];griff.clear();
 S.mitKampf={
  // der Gast legt sich mit einem Lager an
  greift(s,traf){if([...Kr.L.values()].some(o=>o.dabei&&o.d.stamm===s))return false;if(!(griff.get(s)>S.J.t)){griff.set(s,S.J.t+1.5);melde({k:'greift',s,traf:traf?1:0})}return true},
  verschone(id){melde({k:'verschone',kid:id})},
  // Taste R: 1 zu mir, 0 Angriff. Nur mit eigenem Clan
  befehl(nah){melde({k:'befehl',nah:nah?1:0})},
  // eine Sturmleiter umstossen
  leiter(n){melde({k:'kleiter',n})},
  // Rollstaemme loesen (wehranlagen.js)
  rollen(s,i){melde({k:'krollen',s,i})},
  // Geraet des Gasts ablegen oder eine Leiter anlehnen (sturm.js)
  sturm(o){melde(o)},schritt}}
export function kampfAus(){if(S)S.mitKampf=null;Q=[]}
// f laeuft, sobald das Bild so weit ist wie t (ms der Uhr des Gastgebers)
export const dann=(t,f)=>{Q.push([t/1000,f]);if(Q.length>200)Q.shift()};
function schritt(){
 const jetzt=S.zeitN-SPAET;for(let i=0;i<Q.length;i++)if(Q[i][0]<=jetzt||Q[i][0]>jetzt+3){const f=Q[i][1];Q.splice(i--,1);f()}
 for(const o of[...Kr.L.values()])if(o.mitB)liegt(o)}
// Wer faellt, wird nicht mehr von folge gefuehrt: hinlegen, aufstehen, liegen bleiben
function liegt(o){
 const e=stand(o),t=o.t;if(!e)return;
 if(e.liegt&&t.lieg==null){
  o.K?.ende();o.K?.schritt(0);S.falle(t,{zone:e.zone,d:{x:Math.sin(e.td),y:0,z:Math.cos(e.td)},wucht:1.1,v:e.v,nieder:e.nieder||!e.tot?1:0,bleibt:e.nieder||!e.tot?1:0});S.ton.spiel('nieder_'+o.d.w,.8,o.p);
  if(e.tot&&o.h){o.h.tot=true;const i=S.kaempfer.indexOf(o.h);if(i>=0)S.kaempfer.splice(i,1);if(!e.nieder){Kr.L.delete(o.id);Kr.leichen.push({o,zeit:0})}}}
 else if(!e.liegt&&t.lieg!=null&&!t.steht&&!o.h?.tot)S.aufstehen(t,1.4)}
// das Paket, das gerade zu sehen ist
function stand(o){const L=o.mitB,t=S.zeitN-SPAET;while(L.length>2&&L[1].t<=t)L.shift();return L.length>1&&L[1].t<=t?L[1]:L[0]}
function mache(o){
 o.mitB=[];o.schritt=dt=>folge(o,dt);o.denke=()=>{};if(o.P)o.tuer??=Kr.tuerVon(o.P);
 if(!o.h)return;const h=o.h;o.taumelt=sek=>{o.K.beginne('taumel',{tempo:1.25/sek});h.offen=S.J.t+sek;melde({k:'ktaumel',kid:o.id,sek:+sek.toFixed(2)})};o.seitwaerts=()=>false;o.wehre=o.droht=o.ruf=()=>{};
 // hier zuckt er nur; was der Treffer ausrichtet, rechnet der Gastgeber
 h.treffer=(zone,schaden,d,wer,info)=>{if(h.tot)return 0;h.zone=zone;h.T.ruck(d,kl((info?.wucht??.6)*2,.3,2.2),!/Bauch|Keule/.test(zone));if(info?.p&&S.blutAn!==false)h.wu=h.T.wunde(info.p,info.k,info.typ==='speer'?.05:.036);
  if(wer===S.J)melde({k:'ktreffer',kid:o.id,zone,s:+schaden.toFixed(1),d:[d.x,d.y,d.z].map(x=>+x.toFixed(3)),typ:info?.typ,w:info?.wucht,schwer:info?.schwer?1:0,bricht:info?.bricht?1:0});return schaden};
 h.schaden=(n,art,von)=>{if(von===S.J)h.treffer('Brust',n,new V(o.p.x-S.J.p.x,0,o.p.z-S.J.p.z).normalize(),von,{typ:art})};h.nimm=()=>{};h.stoss=(x,z,y=0)=>melde({k:'kstoss',kid:o.id,v:[x,z,y].map(q=>+q.toFixed(2))})}
const ziel=(e,o)=>{const n=e.ziel;if(!n)return null;if(n>ICH)return n-ICH===ichNr()?S.J:spieler(n-ICH);const q=Kr.L.get(e.wen);return q&&q!==o?q.h||null:null};
function folge(o,dt){
 const L=o.mitB,t=S.zeitN-SPAET;if(!L.length)return;const e=stand(o),a=L[0],b=L[1]||a,w=b===a?0:kl((t-a.t)/(b.t-a.t),0,1),vor=kl(t-b.t,0,.25),T_=o.t,p=o.p,K=o.K;
 const v=mi(a.v,b.v,w);o.yaw=a.yaw+dw(a.yaw,b.yaw)*w;p.x=mi(a.x,b.x,w)+Math.sin(o.yaw)*v*vor;p.z=mi(a.z,b.z,w)+Math.cos(o.yaw)*v*vor;T_.g.rotation.y=o.yaw;T_.v=o.tempo=v;T_.hoch=e.hoch;o.zt+=dt;
 if(e.weit!==!!T_.weit){T_.weit=e.weit;T_.g.visible=!e.weit;if(T_.w)T_.w.visible=!e.weit}
 if(!K){T_.hocke=e.hocke;return}
 const h=o.h;h.v=Math.abs(v);if(e.leben<h.leben-1&&!(o.schmT>S.J.t)){o.schmT=S.J.t+.4;S.ton.spiel('schmerz_'+o.d.w,.6,p)}h.leben=e.leben;h.partei=e.clan?'clan':o.d.stamm;o.dabei=e.dabei;o.zu=e.ergibt?'ergibt':'folge';o.F=ziel(e,o);
 const B=BEWEGUNG[e.art],soll=e.zeit+Math.max(0,t-e.t)*e.tempo,neu=e.art&&(K.art!==e.art||isFinite(B.dauer)&&soll<K.zeit-.3);
 if(neu&&soll<B.dauer){
  if(K.art)K.raeume();o.zielP=()=>o.F?.p||null;K.beginne(e.art,{ziel:o.zielP,hoch:e.hoehe,tempo:e.tempo});K.zeit=isFinite(B.dauer)?soll:Math.min(soll,.5);if(soll>B.wirkt+.12)K.gewirkt=1;
  if(/stich|keule/.test(e.art)&&!K.gewirkt){if(o.F===S.J)S.J.bedroht?.(h,(B.wirkt-K.zeit)/e.tempo);if(Math.random()<.5)S.ton.spiel('muehe_'+o.d.w,.45,p)}}
 else if(!e.art&&K.art)K.ende();else if(e.art&&isFinite(B.dauer)&&Math.abs(soll-K.zeit)>.12&&soll<B.dauer)K.zeit=soll;
 const was=K.schritt(dt),wa=L.at(-1).waffe;
 if(e.leiter&&K.art==='klettern'){const g=b.leiter===a.leiter;T_.hoch=mi(a.hoch,b.hoch,w);haenge(T_,e.leiter,g?mi(a.lk,b.lk,w):e.lk,V)}else loslassen(T_);
 if(was==='wirkt'){const art=K.art;
  if(/stich|keule/.test(art))S.ton.spiel('schwung',.5,p);
  else if(art==='griff'){if(wa!==null)S.bewaffne(T_,wa||null)}
  else if(art==='wurf')S.bewaffne(T_,null);
  else if(art==='ergeben')T_.ding=S.waffeWeg(T_);
  else if(art==='jubel')S.ton.spiel('jubel',.5,p);
  else if(art==='steinwurf'){if(o.F?.p)S.W.wall?.wirf({x:p.x+Math.sin(o.yaw)*.6,y:p.y+1.5,z:p.z+Math.cos(o.yaw)*.6},o.F.p,null)}
  else if(art==='ramme')S.W.wall?.stossBild(p)}
 if(!K.art)T_.hocke=e.hocke;
 // Waffe angleichen, wenn keine Bewegung es gerade tut
 if(e.waffe!==null&&(T_.wa||'')!==e.waffe&&!/griff|wurf|ergeben/.test(K.art||'')){if(e.waffe)o.ruest(e.waffe);else if(WAFFE.includes(T_.wa))S.bewaffne(T_,null)}}

export function nimmKampf(b){
 if(!S?.gast||!Kr||b.length<KOPF)return;const d=new DataView(b.buffer,b.byteOffset,b.length),t=d.getUint32(0)/1000,n=d.getUint8(4),E=[],leute=Kr.ctx.v5().leute;let q=KOPF;
 for(let i=0;i<n;i++){const l=b[q];if(q+1+l+KLANG>b.length)return;const id=dec.decode(b.subarray(q+1,q+1+l));q+=1+l;const f=d.getUint8(q+11),wa=d.getUint8(q+12);
  E.push({id,t,x:d.getFloat32(q),z:d.getFloat32(q+4),yaw:d.getUint16(q+8)/65535*2*PI,v:d.getInt8(q+10)/10,streitet:!!(f&1),weit:!!(f&2),liegt:!!(f&4),tot:!!(f&8),dabei:!!(f&16),ergibt:!!(f&32),clan:!!(f&64),nieder:!!(f&128),
   waffe:wa===255?null:WAFFE[wa]??null,art:ART[d.getUint8(q+13)]||'',zeit:d.getUint16(q+14)/1000,tempo:Math.max(.1,d.getUint8(q+16)/255*4),ziel:d.getUint8(q+17),leben:d.getUint8(q+18)/255*200,hoch:d.getUint8(q+19)/255*8,hocke:d.getUint8(q+20)/255,
   zone:ZONEN[d.getUint8(q+21)]||'Brust',td:d.getUint8(q+22)/255*2*PI,hoehe:d.getUint8(q+23)/255*3,leiter:ARTEN_L[d.getUint8(q+24)-1]||null,lk:d.getUint8(q+25)/255});q+=KLANG}
 if(q<b.length){const G=[];for(let i=d.getUint8(q++);i>0&&q+ZEUG<=b.length;i--,q+=ZEUG){const a=d.getUint8(q+1),e={nr:d.getUint8(q),art:a&8?'ramme':a&4?'dach':'leiter',zu:ZU[a&3],p:[0,1,2].map(i=>d.getFloat32(q+2+i*4)),w:[0,1,2,3].map(i=>d.getInt16(q+14+i*2)/32000),q:d.getUint8(q+22)/255,auf:d.getUint8(q+23)?{qk:(d.getUint8(q+23)-1)/254}:null};if(e.p.every(Number.isFinite))G.push(e)}S.W.wall?.zeigGeraete(G)}
 const hier=new Set;
 for(const e of E){
  if(e.ziel&&e.ziel<=ICH)e.wen=E[e.ziel-1]?.id;hier.add(e.id);
  const p=Object.hasOwn(leute,e.id)?leute[e.id]:null;if(!p||!Number.isFinite(e.x+e.z))continue;let o=Kr.L.get(e.id);
  if(!o){if(e.liegt||e.tot||p.tot||p.nieder!=null)continue;const P=p.stamm==='clan'&&Kr.ctx.Si.von(e.id);
   o=e.streitet?Kr.streiter(p,()=>({x:e.x,z:e.z,yaw:e.yaw})):P?Kr.laeufer(P):null;if(!o)continue}
  // aus dem Laeufer ist beim Gastgeber ein Kaempfer geworden oder umgekehrt
  else if(!!o.h!==e.streitet&&o.t.lieg==null){Kr.frei(o);continue}
  if(!o.mitB){mache(o);o.p.x=e.x;o.p.z=e.z}
  if(o.mitB.length&&Math.hypot(e.x-o.mitB.at(-1).x,e.z-o.mitB.at(-1).z)>12)o.mitB=[];o.mitB.push(e);if(o.mitB.length>12)o.mitB.shift();o.fehlt=0}
 for(const[id,o]of[...Kr.L])if(o.mitB&&!hier.has(id)&&(o.fehlt=(o.fehlt||0)+1)>8){if(o.t.lieg==null)Kr.frei(o);else Kr.L.delete(id)}}
