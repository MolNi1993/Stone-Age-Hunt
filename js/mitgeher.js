// Begleiter beim gemeinsamen Spiel: Wer Leute der Sippe mitnimmt, fuehrt sie selbst (gefaehrte.js) und schickt den anderen, wo sie sind und was sie tun.
// Bei den anderen verlassen dieselben Personen das Lager und folgen diesen Angaben (Dienst in sippe.js), bis sie heimkommen.
// Clan gegen Clan (unten): Leute eines anderen Spielers sind keine Sippe. Wen er selbst fuehrt, der steht hier als einfacher Koerper aus S.Ko
import {T} from './kern.js';import {Laeufer} from './streiter.js';import {Kaempfer} from './kampf.js';import {istErwachsen} from './personen.js';import {haltung,leihe,ende} from './gefaehrte.js';
const V=T.Vector3,mi=(a,b,t)=>a+(b-a)*t,dw=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),r2=x=>+(x||0).toFixed(2),SPAET=.2,HOECHST=9;
const M=new Map;// Nummer der Person -> {P,wer,L,tu,art}
let S=null,uhr=()=>0,ich=()=>0,war=0,krieger=()=>null;
// jetzt(): dieselbe Uhr wie bei den Mitspielern; nr(): meine Nummer im Raum; kr(): der Teil krieger, wenn jeder seinen eigenen Clan fuehrt
export const geherAn=(S_,jetzt,nr,kr)=>{S=S_;uhr=jetzt;ich=nr;krieger=kr;S.mitFort=F};
export const geherVon=wer=>fremd(wer)?[...F.values()].filter(m=>m.wer===wer&&nahe(m,wer.Z.p,60)).map(m=>m.id):[...M.values()].filter(m=>m.wer===wer).map(m=>m.P.d.id);

// was ich mitnehme: [id, x,z,yaw,tempo, hocke, speer, zug,nach, Pfeilrichtung|0, Bewegung|'', im Boot]. null: niemand, und das wissen alle
export function packeGeher(){
 const L=S.Si.L.filter(P=>P.folge&&P.fo&&!P.dienst).slice(0,HOECHST),K=gefuehrt();if(!L.length&&!K.length&&!war)return null;war=L.length+K.length;
 return K.concat(L.map(P=>{const F=P.fo,p=P.t.g.position,q=P.boot5,r=F.rl;return[P.d.id,r2(p.x),r2(p.z),r2(P.yaw),r2(F.v),P.hocke>.5?1:0,F.speer?1:0,r2(F.z),r2(Math.max(0,F.nach)),(F.w||F.nach>0)&&r?[r2(r.x),r2(r.y),r2(r.z)]:0,F.K?.art||'',q&&!q.ab?1:0]}))}
const gut=q=>Array.isArray(q)&&typeof q[0]==='string'&&q.slice(1,9).every(x=>Number.isFinite(x)&&Math.abs(x)<1e6)&&(!q[9]||Array.isArray(q[9])&&q[9].length===3&&q[9].every(Number.isFinite));
export function nimmGeher(wer,o){
 if(!S||!Array.isArray(o.L)||!Number.isFinite(o.t))return;if(fremd(wer)){nimmFremde(wer,o);return}const da=new Set;
 for(const q of o.L.slice(0,HOECHST)){
  if(!gut(q))continue;const id=q[0],P=S.Si.von(id);if(!P||P.d.tot||P.d.nieder!=null)continue;let m=M.get(id);
  if(m&&(m.P!==P||P.dienst!==m.tu)){M.delete(id);m.P.fremd5=undefined;m=null}// neu aufgestellt, oder ein Gefecht hat sie uebernommen
  if(!m){
   // haben zwei zugleich dieselbe Person gerufen, gilt die kleinere Nummer im Raum
   if(P.folge&&!P.dienst&&wer.id<ich())ende(S.Si,P,false);
   if(P.dienst||P.folge||P.rede)continue;
   m={P,wer,L:[],art:''};m.tu=(P,dt)=>gehe(m,dt);M.set(id,m);leihe(S.Si,P,q[6],m.tu);P.fo.wer=wer.Z;const p=P.t.g.position;p.x=q[1];p.z=q[2];P.yaw=q[3]}
  if(m.wer!==wer)continue;
  da.add(id);const n=m.L.at(-1),t=o.t/1000;if(n&&(t<=n.t||Math.hypot(n.q[1]-q[1],n.q[2]-q[2])>25))m.L=[];m.L.push({t,q});if(m.L.length>12)m.L.shift()}
 for(const m of[...M.values()])if(m.wer===wer&&!da.has(m.P.d.id))schluss(m)}
export function geherWeg(wer){for(const m of[...M.values()])if(m.wer===wer)schluss(m);for(const m of[...F.values()])if(m.wer===wer)raus(m)}
function schluss(m){
 const P=m.P;M.delete(P.d.id);P.fremd5=undefined;if(P.boot5)S.W.boot?.los5(P);if(P.dienst!==m.tu)return;
 P.dienst=null;P.gang_=null;const p=P.t.g.position,[x,z]=S.W.lager;P.t.g.rotation.set(0,P.yaw,0);ende(S.Si,P,Math.hypot(p.x-x,p.z-z)>30)}
// je Bild, statt gefaehrte.folge
function gehe(m,dt){
 const{P,wer,L}=m,t=P.t,p=t.g.position,F=P.fo;if(!L.length||!F)return;
 const j=uhr()-(wer.ver??0)-SPAET;while(L.length>2&&L[1].t<=j)L.shift();const a=L[0],b=L[1]||a,w=b===a?0:Math.min(1,Math.max(0,(j-a.t)/(b.t-a.t))),A=a.q,B=b.q;
 // im Boot des Mitspielers sitzen sie auf den Plaetzen, die es hier hat
 const r=wer.Z.reitet;P.fremd5=B[11]&&r?.boot&&r.b?r:null;if((P.fremd5||P.boot5)&&S.W.boot?.gefaehrte(P,dt))return;
 p.x=mi(A[1],B[1],w);p.z=mi(A[2],B[2],w);P.yaw=A[3]+dw(A[3],B[3])*w;F.v=mi(A[4],B[4],w);const hw=S.W.hoehe(p.x,p.z);t.hoch=Math.max(0,-1.08-hw);
 F.z=mi(A[7],B[7],w);F.nach=B[8];F.rl=B[9]?(F.rlV??=new V).set(...B[9]):null;F.w=null;
 const K=F.K,art=B[10];
 if(K){if(art&&art!==m.art&&!K.art&&/^(wurf|stich|griff)$/.test(art))K.beginne(art,{ziel:new V(p.x+Math.sin(P.yaw)*6,p.y+1,p.z+Math.cos(P.yaw)*6),hoch:1.2});m.art=art;
  if(K.art){const n=K.art;if(K.schritt(dt)==='wirkt'){if(n==='wurf')S.bewaffne(t,null);else if(n==='griff')S.bewaffne(t,'speer')}}else if(!art&&t.wa!=='speer')S.bewaffne(t,'speer')}
 P.nutz={};P.greif={};P.sitz=null;t.sitzH=null;haltung(S.Si,P,dt,B[5],!!B[9],P.yaw)}

// ---------- Leute eines anderen Spielers (Clan gegen Clan) ----------
const F=new Map,MEIST=60,SICHT=240;// F: Nummer der Person -> {id,d,wer,L,k Koerper,l Laeufer,h Huelle}; steht auch in S.mitFort
const fremd=wer=>!!wer?.clan&&wer.clan!=='clan',nahe=(m,p,r)=>{const q=m.L.at(-1)?.q;return!!q&&Math.hypot(q[1]-p.x,q[2]-p.z)<r};
// Als Gast: wen ich ausser der Begleitung selbst fuehre, also meinen Zug, die Verteidiger nach dem Horn, Verletzte auf dem Heimweg. Der Gastgeber zeigt alles, was er fuehrt, ohnehin (mitkampf.js)
function gefuehrt(){
 const Kr=S.gast&&krieger();if(!Kr)return[];const L=[];
 for(const o of Kr.L.values())if(!o.mitB&&!o.zuFuss&&!o.t.weit&&o.t.lieg==null&&(o.P||o.hilft||o.schar)){const p=o.p;L.push([o.id,r2(p.x),r2(p.z),r2(o.yaw),r2(o.t.v),(o.t.hocke||0)>.5?1:0,0,0,0,0,'',0,o.t.wa||'']);if(L.length>=MEIST-HOECHST)break}
 return L}
const besitz={nimmt(k){const m=F.get(k.id);if(m?.k===k)loes(m)}};
function loes(m){const{l,h}=m;m.k=m.l=m.h=null;if(h){const i=S.kaempfer.indexOf(h);if(i>=0)S.kaempfer.splice(i,1);if(h.T.huelle===h)h.T.huelle=null}l?.los()}
function raus(m){F.delete(m.id);const k=m.k;if(!k)return;loes(m);if(S.Ko.von(m.id)===k&&k.wer===besitz)krieger()?krieger().parke(k):S.Ko.weg(k)}
function nimmFremde(wer,o){
 const Kr=krieger();if(!Kr)return;const da=new Set,leute=Kr.ctx.v5().leute,t=o.t/1000;
 for(const q of o.L.slice(0,MEIST)){
  if(!gut(q))continue;const id=q[0],d=Object.hasOwn(leute,id)?leute[id]:null;if(!d||d.tot||d.nieder!=null||d.stamm==='clan')continue;
  let m=F.get(id);if(m&&m.wer!==wer)continue;if(!m)F.set(id,m={id,wer,L:[],k:null,l:null,h:null});m.d=d;da.add(id);
  const n=m.L.at(-1);if(n&&(t<=n.t||Math.hypot(n.q[1]-q[1],n.q[2]-q[2])>25))m.L=[];m.L.push({t,q});if(m.L.length>12)m.L.shift();
  koerper(m,Kr)}
 for(const m of[...F.values()])if(m.wer===wer&&!da.has(m.id))raus(m)}
// In Sichtweite bekommt er einen Koerper; steht seiner noch vom Kampf oder aus dem Lager da, ist es derselbe
function koerper(m,Kr){
 if(m.k&&S.Ko.von(m.id)!==m.k)loes(m);
 const q=m.L.at(-1).q,c=S.K.C.position,weit=Math.hypot(c.x-q[1],c.z-q[2]);
 if(m.k){if(weit>SICHT+60){const k=m.k;loes(m);S.Ko.weg(k)}return}
 if(weit>SICHT||Kr.fuehrt(m.id))return;
 const k=S.Ko.hol(m.d,q[1],q[2],q[3],besitz);if(!k)return;const t=k.t,d=m.d;m.k=k;
 if(t.weit){t.weit=false;t.g.visible=true;if(t.w)t.w.visible=true}
 const l=m.l=new Laeufer(Kr,d,t,{k});l.schritt=dt=>zeig(m,dt);
 if(!istErwachsen(d))return;
 // Man kann ihn treffen: dann wehren sie sich. Raubtiere fuehrt der Gastgeber, sie lassen ihn in Ruhe
 const h=m.h=new Kaempfer(S,{t,d,partei:m.wer.clan,leben:Math.max(1,d.leben),nieder:Kr.ctx.St.mensch(d.stamm)?1:0,
  beiTreffer:(w,n,zone,von)=>{d.leben=Math.max(1,Math.round(w.leben));S.ton.spiel('schmerz_'+d.w,.7,w.p);if(von===S.J){Kr.ctx.St.angriff(m.wer.clan);Kr.greift(m.wer.clan,true)}},
  beiTod:(w,zone,von)=>{const St=Kr.ctx.St,wer=von===S.J?'du':von?.d?.id||von?.art||null;S.ton.spiel('nieder_'+d.w,.9,w.p);F.delete(m.id);m.h=null;if(St.mensch(d.stamm))St.nieder(d.id,'kampf',wer);else St.tod(d.id,'kampf',wer);const k=m.k;if(k){k.wer=Kr;Kr.leichen.push({o:{id:d.id,d,t,k,p:t.g.position,h:null,yaw:l.yaw},zeit:0})}}});
 h.max=d.max||100;h.sicher=true;S.kaempfer.push(h)}
function zeig(m,dt){
 const{L,l,wer}=m;if(!l||!L.length)return;const t=l.t,p=t.g.position;
 if(t.lieg!=null){if(!t.steht)S.aufstehen(t,2.6);return}
 const j=uhr()-(wer.ver??0)-SPAET;while(L.length>2&&L[1].t<=j)L.shift();const a=L[0],b=L[1]||a,w=b===a?0:Math.min(1,Math.max(0,(j-a.t)/(b.t-a.t))),A=a.q,B=b.q;
 p.x=mi(A[1],B[1],w);p.z=mi(A[2],B[2],w);l.yaw=A[3]+dw(A[3],B[3])*w;t.g.rotation.y=l.yaw;t.v=l.tempo=mi(A[4],B[4],w);t.hocke+=((B[5]?.75:0)-t.hocke)*Math.min(1,dt*5);
 const hw=S.W.hoehe(p.x,p.z);t.hoch=Math.max(0,-hw-(B[11]?-.15:1.08));
 const wa=/^(speer|keule|axt|bogen)$/.test(B[12])?B[12]:B[6]?'speer':'';if((t.wa||'')!==wa)S.bewaffne(t,wa||null)}
