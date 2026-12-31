// Einzelne Stuecke einer Befestigung frei hinstellen: Pfahlwand, Mauer, Tor, Turm, Hecke, Spiesse. Rechnung: freiplan.js, Formen: freiform.js
//
// Gewaehlt wird im Blatt 'befestigung', danach steht der Umriss vor dem Spieler und rastet an Nachbarn ein. [E] setzt die Baustelle, [G] nimmt das
// naechste Teil und hoert nach dem letzten auf. Stand: v5.frei[Kennung]={a,x,z,w,h,q,p}, p: wem es gehoert ('clan'; ein Gast dreht das, siehe mitsicht.js).
// Wie das Holz am Lagerring haelt es Pfeile auf, sperrt Wege und muss eingeschlagen werden, wenn es jemanden rundum einschliesst. Dafuer erweitert
// dieses Teil die Abfragen in W.wall (befestigung.js), sodass Kaempfer, Pfeile und Wege nichts davon wissen muessen.
import {T} from './kern.js';import {drinnen,RUNDE} from './modus.js';import {darf,RAENGE,RECHTE} from './rang.js';import {istErwachsen,leute} from './personen.js';import {Z} from './zeichen.js';
import * as F from './freiplan.js';import * as GR from './gross.js';import {ORTE} from './staemme.js';import {WALL,ZEICHEN} from './befestigung.js';import {Freiform,einzel,stelleEinzel,ring,saat,Umriss} from './freiform.js';import {BUEHNE,sprossenFuss,turmOrt,leiterOrt} from './wallform.js';
const hyp=Math.hypot,PI=Math.PI,kl=T.MathUtils.clamp,zf=(a,b)=>a+Math.random()*(b-a),WEG=-9999,_v=new T.Vector3,_n=new T.Vector3;
const FELD=130,SICHT=620,HELFEN=140,HOLZ={speer:6,keule:10,axt:15},HAND=.34,FLICK=.25,GILT={pfahl:'palisade',mauer:'mauer',tor:'tor',turm:'turm',hecke:'hecke',spiesse:'spiesse'};
let C=null,an=false,O=new Map,G=[],wahl=null,platz=null,umriss=null,form=new Map,gruppenNeu=true,kr=0,krT=0,sag='';
const tx=(k,...a)=>C.t('v15.frei.'+k,...a),st=()=>C.v5().frei||{},mein=q=>(q.p||'clan')==='clan',stufe=()=>GR.stufeVon(C.v5(),'clan');
const art=a=>tx('teil.'+a);

// ---------- Koerper zum Stand ----------
// s: {id,q,frei:1,p: gedachter Ring fuer Tor und Turm, f: Form, auf, soll, offen, tk: Kreise des Tors}
function gleich(){
 const v=F.glatt(st());let neu=false;
 for(const[id,s]of O)if(!v[id]){weg(s);O.delete(id);neu=true}
 for(const id in v){const q=v[id],s=O.get(id),k=[q.a,q.x,q.z,q.w].join();if(!s){O.set(id,{id,q,k,frei:1,f:null,auf:0,soll:0,offen:false,zuT:0,hand:0,tk:[],st:'',p:q.a==='tor'||q.a==='turm'?ring(q):null,w:{hat:{}}});neu=true}else{s.q=q;if(s.k!==k){weg(s);s.k=k;s.st='';if(s.p)s.p=ring(q);neu=true}}}
 for(const s of O.values()){const q=s.q,k=F.steht(q)?1:0;if(s.st!==k){s.st=k;neu=true;sperre(s)}s.w.hat.turm=q.a==='turm'&&k?1:0}
 if(neu){gruppenNeu=true;C.W.wall.neuRaster();C.W.kahl('frei',[...O.values()].flatMap(({q})=>[-.9,0,.9].map(e=>[...F.am(q,e),q.a==='turm'?1.2:.15])));C.W.neu=true}
 zeige();return neu}
function sperre(s){
 const W=C.W;W.sperren=(W.sperren||[]).filter(q=>q.frei!==s.id);s.tk=[];
 for(const[x,z,r,tor]of F.steht(s.q)?F.kreise(s.q):[]){const e=[x,z,r];e.frei=s.id;if(tor){e.torw=1;e.z0=z;if(s.offen)e[1]=WEG;s.tk.push(e)}W.sperren.push(e)}}
function weg(s){s.f?.weg();s.f=null;C.W.sperren=(C.W.sperren||[]).filter(q=>q.frei!==s.id);if(C.J.turm?.id===s.id)C.J.turm=null}
const feldVon=q=>Math.floor(q.x/FELD)+'|'+Math.floor(q.z/FELD);
// Waende eines Felds teilen sich ihre Netze, Tor und Turm haben je eine eigene Form
function zeige(){
 const c=C.S.K.C.position,L=new Map;
 for(const s of O.values()){const q=s.q;
  if(s.p){const d=hyp(q.x-c.x,q.z-c.z);if(!s.f&&d<SICHT)s.f=einzel(C.S,{r:s.p});else if(s.f&&d>SICHT+90){s.f.weg();s.f=null;s.bild=''}if(s.f){const k=[Math.ceil((q.h??1)*6),q.q===undefined?'':q.q<.35?0:q.q<.75?1:2].join();if(s.bild!==k||!s.f.da){s.bild=k;s.f.da=1;stelleEinzel(s.f,q);s.f.neuBild()}s.f.g.visible=d<900}}
  if(!s.p||q.q!==undefined){const k=feldVon(q);if(hyp(q.x-c.x,q.z-c.z)<SICHT+90)(L.get(k)||L.set(k,[]).get(k)).push([s.id,q])}}
 for(const[k,l]of L){let f=form.get(k);if(!f)form.set(k,f=new Freiform(C.S,l[0][1].x,l[0][1].z));f.zeige(l);f.fern(hyp(l[0][1].x-c.x,l[0][1].z-c.z),c)}
 for(const[k,f]of form)if(!L.has(k)){f.weg();form.delete(k)}}
function raster(){
 if(!gruppenNeu)return G;gruppenNeu=false;
 G=F.gruppen(Object.fromEntries([...O].map(([id,s])=>[id,s.q])),L=>{let x=0,z=0,r=0;for(const[,q]of L){x+=q.x/L.length;z+=q.z/L.length}for(const[,q]of L)r=Math.max(r,hyp(q.x-x,q.z-z)+9);return(C.W.sperren||[]).filter(q=>q.wall&&hyp(q[0]-x,(q.z0??q[1])-z)<r).map(q=>[q[0],q.z0??q[1],q[2],q.torw?1:0])});return G}

// ---------- Was Kaempfer, Pfeile und Wege fragen ----------
const paare=()=>[...O].map(([id,s])=>[id,s.q]);
const freund=p=>p==='clan'||p===1||p===true;
function erweitere(A){
 const{wand,umweg,trennt,vorhaben,haelt,schlag,zuende,hinter,kennt,gelaende,tritt,aufGang,leiterAn,baustelle}=A;
 A.wand=(a,b)=>{const w=wand(a,b);if(!O.size)return w;const q=F.quer(paare(),a.x,a.z,b.x,b.z,id=>O.get(id).offen);if(!q||w&&w.t<=q.t)return w;const o=O.get(q.id).q;return a.y+(b.y-a.y)*q.t<C.W.boden(q.x,q.z)+(o.a==='mauer'?2.05:2.45)*(.5+.5*(o.h??1))?{...q,i:0}:w};
 A.umweg=(ax,az,bx,bz,f)=>{const u=umweg(ax,az,bx,bz,f);if(!O.size)return u;const[x,z]=u||[bx,bz];for(const g of raster()){const e=g.umweg(ax,az,x,z,freund(f));if(e)return e}return u};
 A.trennt=(a,b)=>{if(O.size)for(const g of raster()){const i=g.sperrt(a.x,a.z,b.x,b.z);if(i>=0){const s=O.get(g.L[i][0]);if(s&&!s.offen){s.seite=F.lage(s.q,a.x,a.z)[1]<0?-1:1;return s}}}return trennt(a,b)};
 A.kennt=(s,p)=>s?.frei?freund(p)&&mein(s.q)||!!p&&p===s.q.p:kennt(s,p);
 // vor einem freien Stueck: drei schlagen, die anderen warten dahinter
 A.vorhaben=(o,s)=>{if(!s.frei)return vorhaben(o,s);const q=s.q,da=new Set(C.S.kaempfer.filter(k=>k.kopf?.br?.s===s&&k.kopf!==o&&k.kopf.zu==='bricht').map(k=>k.kopf.br.n));let n=0;while(da.has(n))n++;const e=F.lage(q,o.p.x,o.p.z)[1]<0?-1:1,l=[0,-1,1][n%3]*(F.LANG[q.a]/2-.5),[x,z]=F.am(q,l,e*(n<3?1.05:3.6)),[wx,wz]=F.am(q,l);return{s,i:1,n,vorn:n<3,G:o.G,x,z,yaw:q.w+(e>0?PI:0),wx,wz}};
 A.haelt=b=>b?.s?.frei?O.get(b.s.id)===b.s&&F.steht(b.s.q)&&!b.s.offen:haelt(b);
 A.schlag=(b,o)=>{if(!b.s.frei)return schlag(b,o);triff(b.s,(HOLZ[o.t.wa]||6)*(o.kraft||1)*zf(.8,1.2),o.t.wa,b.wx,b.wz)};
 A.zuende=b=>b.s.frei?false:zuende(b);
 A.hinter=(s,n,vorn)=>{if(!s.frei)return hinter(s,n,vorn);const e=s.seite||-1,[x,z]=F.am(s.q,(n%2?1:-1)*((n+1)>>1)*1.3,e*(vorn?1.05:3));return{x,z,yaw:s.q.w+(e>0?PI:0)}};
 A.aufGang=(s,...a)=>s.frei?null:aufGang(s,...a);A.leiterAn=(s,...a)=>s.frei?null:leiterAn(s,...a);
 A.gelaende=(x,z)=>{for(const s of O.values()){const q=s.q;if(q.a!=='hecke'&&q.a!=='spiesse'||!F.steht(q)||Math.abs(q.x-x)>3||Math.abs(q.z-z)>3)continue;if(F.abstand(q,x,z)<.62){const k=q.h;return q.a==='hecke'?{bremst:1-.68*k,sticht:5*k,tief:0,s}:{bremst:1-.5*k,sticht:7*k,tief:0,s,spiess:1}}}return gelaende(x,z)};
 A.tritt=(g,dt)=>{if(!g.s?.frei)return tritt(g,dt);const q=g.s.q,k=Math.ceil(q.h*4);q.h=Math.max(0,q.h-(g.spiess?.10:.16)*dt);if(Math.ceil(q.h*4)!==k)zeige()};
 // Ist am Lager selbst nichts zu tun, helfen die Leute an der naechsten Baustelle im Umkreis
 A.baustelle=nr=>{const b=baustelle(nr);if(b||!O.size)return b;const s=[...O.values()].find(s=>s.q.q!==undefined&&mein(s.q)&&C.Si.wege?.in(s.q.x,s.q.z));if(!s||C.v5().alarm)return null;const q=s.q,e=F.lage(q,C.W.lager[0],C.W.lager[1])[1]<0?-1:1,[x,z]=F.am(q,(nr-1)*.95,e*(q.a==='turm'?2.1:.85));return{x,z,yaw:q.w+(e>0?PI:0),k:'f'+s.id+'_'+nr,riegel:.80,tat:q.a==='mauer'?'leg':q.a==='hecke'?'hecke':nr===2?'binden':q.a==='tor'||q.a==='turm'?'hammer':'ramm'}}}
function triff(s,n,wa,x,z){
 const{S,W}=C,q=s.q,stein=q.a==='mauer',p=new T.Vector3(x,W.boden(x,z)+zf(.9,1.5),z);S.ton.spiel(stein?'treffer_stein':'treffer_holz',.95,p,zf(.62,.85));if(stein)S.P.staub(p.x,p.y,p.z,.5);else S.P.spaene(p,9);
 if(F.hieb(q,n,wa)){S.ton.spiel(stein?'sturz_gross':'palisade_bricht',stein?.9:1.1,p);if(!stein)S.P.spaene(p,30);S.P.staub(x,p.y-.9,z,stein?2:1.2);if(mein(q)&&hyp(C.J.p.x-x,C.J.p.z-z)<160)C.meldung(tx('bruch',art(q.a)),'boese');gleich()}else zeige()}

// ---------- Tor ----------
function tor(s,dt){
 const q=s.q;if(!F.steht(q)){s.auf=s.soll=0;s.offen=false;return}const{S,J}=C,nah=p=>hyp(p.x-q.x,p.z-q.z);
 if((s.tT=(s.tT||0)-dt)<0){s.tT=.12;const da=J.an&&J.leben>0&&!J.turm?nah(J.p):99,ich=mein(q),alle=!!RUNDE,/* in einer Runde geht jedes Tor fuer jeden auf */gegner=k=>!k.tot&&k.partei!==(q.p||'clan')&&(!ich||C.St.feind('clan',k.partei));
  s.feind=S.kaempfer.some(k=>gegner(k)&&nah(k.p)<8);
  if(s.feind){if(da>3.8)s.hand=0;s.soll=s.hand?1:0}
  else{s.hand=0;const p=q.p||'clan';if(ich&&da<3.2+hyp(J.v.x,J.v.z)*.3||S.leute.some(t=>!t.weit&&t.lieg==null&&(alle&&t.richt||t.P||t.huelle?.partei===p||t.d?.stamm===p)&&(nah(t.g.position)<1.3||t.v>.2&&nah(t.g.position)<2.6))||ich&&S.gefolge.some(g=>!g.tot&&nah(g.p)<(g.v>.2?2.6+g.v*.3:1.5)))s.zuT=1.3;s.soll=s.zuT>0?1:0}}
 s.zuT-=dt;const alt=s.auf;s.auf=kl(alt+Math.sign(s.soll-alt)*dt*1.5,0,1);if(Math.abs(s.auf-s.soll)<dt*1.5)s.auf=s.soll;
 if(s.soll!==s.sollAlt){if(s.sollAlt!==undefined)S.ton.spiel('schaben',.55,_v.set(q.x,C.W.boden(q.x,q.z)+1,q.z),.55);s.sollAlt=s.soll}
 if(alt!==s.auf&&s.f){s.f.auf=s.auf;s.f.stelle()}
 const offen=s.auf>.4;if(offen!==s.offen){s.offen=offen;for(const e of s.tk)e[1]=offen?WEG:e.z0}}

// ---------- Hinstellen ----------
const ringe=()=>WALL.O().filter(s=>WALL.eigen(s.id)&&s.w.z.length).map(s=>({x:s.p.x,z:s.p.z,r:s.p.r,s}));
// Was gegen die Stelle spricht, oder null
function hindert(n){
 const{W,S}=C,B=F.BAU[n.a],l=F.LANG[n.a]/2,wand=n.a!=='turm',M=wand?[-1,-.5,0,.5,1].map(k=>[...F.am(n,k*(l-.45)),.45]):[[n.x,n.z,1.5]];
 for(const[x,z]of M)if(W.hoehe(x,z)<.35||W.hw(x,z)<.2)return'nass';
 for(const[x,z]of wand?[M[0],M[2],M[4]]:M)if(W.normale(x,z,_n).y<(wand?.84:.93))return'steil';
 for(const s in ORTE)if(s!=='clan'&&hyp(ORTE[s][0]-n.x,ORTE[s][1]-n.z)<46)return'fremd';
 for(const p of W.plaetze)if(p.id&&p.id!=='clan'&&!p.siedlung&&hyp(p.x-n.x,p.z-n.z)<(p.aussen||p.ring||24)+16)return'fremd';
 for(const s of WALL.O()){const d=hyp(n.x-s.p.x,n.z-s.p.z),t=[s.p.x+Math.sin(s.p.tor)*(s.p.r+2),s.p.z+Math.cos(s.p.tor)*(s.p.r+2)];if(!WALL.eigen(s.id)){if(d<s.p.r+16)return'fremd';continue}if(F.abstand(n,...t)<3.2)return'torweg';if(d<s.p.r-1.6&&!s.id.includes('+'))return'lager'}
 let eng=false;const im=(x,z,r)=>{for(const[a,b,q]of M)if(hyp(a-x,b-z)<q+r)eng=true};
 W.stamm(n.x,n.z,l+1.5,(x,z,r)=>im(x,z,r));W.felsNah(n.x,n.z,l+3,q=>{if(q.r>.3)im(q.x,q.z,q.r*.74)});
 // am Lagerring darf ein Ende anliegen
 const mitte=wand?M.slice(1,4):M;for(const q of W.sperren||[])if(!q.pers&&!q.frei&&!q.schnee)for(const[a,b,r]of mitte)if(hyp(a-q[0],b-(q.z0??q[1]))<r+q[2]-.15)eng=true;
 return eng?'eng':null}
function sucheOrt(){
 const{J}=C,B=F.BAU[wahl],n={a:wahl,x:J.p.x-Math.sin(J.yaw)*B.weit,z:J.p.z-Math.cos(J.yaw)*B.weit,w:J.yaw+PI},L=[...O.values()],Q=L.map(s=>s.q),i0=F.besetzt(n,Q);
 F.raste(n,Q,ringe());let i=F.besetzt(n,Q);if(i>=0&&i0>=0)i=i0;
 const alt=i>=0&&mein(Q[i])?L[i]:null,nein=alt?null:i>=0?'fremd':L.length>=F.MAX?'voll':hindert(n);platz={n,alt,nein,kann:C.D.kann(B.k)};
 umriss??=new Umriss(C.S);umriss.zeige(alt?alt.q:n,alt||nein?0:1)}
function waehle(a){wahl=a;platz=null;sag='';if(!a){umriss?.zeige(null);return}const d=[...F.ARTEN].filter(moeglich);if(!d.includes(a)){waehle(null);return}sucheOrt()}
const moeglich=a=>(F.BAU[a].s||0)<=stufe();
const kennung=()=>{let k;do k='f'+(C.v5().zusatz||'')+Math.floor(Math.random()*1.6e6+46656).toString(36);while(st()[k]);return k};
const rund=(x,n=2)=>+x.toFixed(n);
function setze(){
 const p=platz,{S}=C;if(!p||p.alt||p.nein||!C.D.zahle(F.BAU[p.n.a].k))return;(C.v5().frei??={})[kennung()]={a:p.n.a,x:rund(p.n.x),z:rund(p.n.z),w:rund(p.n.w,3),h:1,q:0,p:'clan'};
 S.ton.spiel(p.n.a==='mauer'?'schaben':'graben',.7,S.J.p);S.P.staub(p.n.x,C.W.boden(p.n.x,p.n.z)+.1,p.n.z,.8);gleich();C.sichern();sucheOrt()}
function reisse(s){
 if(!mein(s.q))return;
 // die Haelfte des Preises kommt zurueck, bei halb Zerstoertem entsprechend weniger
 const q=s.q,{S,D}=C,m=(q.h??1)*.5;for(const[k,n]of Object.entries(F.BAU[q.a].k)){const x=q.q===undefined?Math.floor(n*m+.5*(m>=.5)):n;if(x)D.gib?.(k,x)}
 S.ton.spiel(q.a==='mauer'?'rutsch':'abbau',.95,S.J.p);S.P.spaene(_v.set(q.x,C.W.boden(q.x,q.z)+1,q.z),14);delete st()[s.id];gleich();C.sichern();if(wahl)sucheOrt()}
// Handgriff beim Bauen: Mauern klingen nach Stein, Hecken werden gebunden, alles andere sind Pfaehle, die auch einmal festgezurrt werden
function schlag(S,q,p){const n=q.a==='mauer'?'treffer_stein':q.a==='hecke'||Math.random()<.28?'binden':'pfahl';S.ton.spiel(n,n==='pfahl'?1:.8,p,n==='pfahl'?zf(.92,1.05):1)}
function baue(s,h){const q=s.q,k=Math.floor(q.q*11);if(!F.arbeite(q,h)){if(Math.floor(q.q*11)!==k)zeige();return}C.S.ton.spiel('erfolg',.45);C.D.ep(q.a==='turm'||q.a==='tor'?14:4);gleich();C.sichern()}
// Das Lager ist gewachsen: Was jetzt im Weg steht, wird abgetragen
function raeumeLager(){let n=0;for(const s of[...O.values()])for(const r of WALL.O())if(WALL.eigen(r.id)&&!r.id.includes('+')&&mein(s.q)){const d=hyp(s.q.x-r.p.x,s.q.z-r.p.z);if(d<r.p.r-1.2&&d>r.p.r-20){reisse(s);n++;break}}if(n)C.meldung(tx('gewachsen',n))}

// ---------- Der Turm ----------
const oben=s=>{const o=turmOrt(s.p);return{x:o.x,z:o.z,yaw:o.yaw,y:C.W.boden(o.x,o.z)+BUEHNE.hoch,hoch:BUEHNE.hoch,sprossen:sprossenFuss(s.p,'turm'),ha:.62,hb:.64,id:s.id,art:'turm'}};
// eine Baustelle erreicht man von da, wo man sie hingestellt hat
function nah(p){let b=null,d=2.1;for(const s of O.values()){if(!mein(s.q))continue;const e=(s.q.q!==undefined?-1.3:0)+(s.q.a==='turm'?Math.max(0,hyp(s.q.x-p.x,s.q.z-p.z)-1.2):F.abstand(s.q,p.x,p.z));if(e<d){d=e;b=s}}return b}
const preis=k=>Object.entries(k).map(([a,n])=>`<b class="${C.D.hab(a)>=n?'':'fehlt'}">${n}${Z[a]}</b>`).join('');

export const freibau={name:'freibau',suchRang:63,
 an:()=>!!wahl,O:()=>O,waehle,
 // Taste [G], solange ausgesucht wird (fallen.js)
 weiter(){const L=F.ARTEN.filter(moeglich),i=L.indexOf(wahl);C.S.ton.spiel('fund',.25);waehle(L[i+1]||null);if(!wahl)C.meldung(tx('aus'))},
 bereit(ctx){C=ctx;erweitere(C.W.wall);C.W.freibau=freibau},
 auf(){an=true;/* ein Gast bekommt den Behaelter vom Gastgeber */if(!C.S.gast)C.v5().frei??={};gleich()},
 ab(){an=false;waehle(null);umriss?.weg();umriss=null;for(const s of O.values())weg(s);O=new Map;for(const f of form.values())f.weg();form.clear();G=[];gruppenNeu=true;C.W.kahl('frei',[])},
 leere(){waehle(null)},
 // der Stand kam von einem Mitspieler
 nach(){if(an)gleich()},
 gewachsen(){if(an&&!C.S.gast)raeumeLager()},
 schritt(dt){
  if(!an)return;const{J}=C;for(const s of O.values())if(s.q.a==='tor')tor(s,dt);
  if(wahl){if(drinnen(J.p)||J.schw||J.leben<=0||J.reitet||J.turm||J.steigt||C.v5().alarm&&C.S.kaempfer.some(k=>!k.tot&&hyp(k.p.x-J.p.x,k.p.z-J.p.z)<14)){waehle(null);return}if((this.oT=(this.oT||0)-dt)<0){this.oT=.05;sucheOrt()}}},
 selten(){if(an&&O.size)zeige()},
 zeit(h,sprung){
  if(!an||!O.size||C.S.mitglied)return;const t=C.W.wall.helle(h);if(!t||C.v5().alarm)return;const[lx,lz]=C.W.lager;let L=null;
  for(const s of O.values()){const q=s.q;if(!mein(q)||q.q===undefined&&q.h>=1)continue;if(hyp(q.x-lx,q.z-lz)>HELFEN)continue;(L??=[]).push(s)}
  if(!L)return;if(sprung||--krT<0){krT=20;kr=WALL.kraft('clan')}if(!kr)return;
  let r=t*kr*.7;for(const s of L)if(s.q.q!==undefined&&r>0){const n=Math.min(r,(1-s.q.q)*F.BAU[s.q.a].h+1e-5);r-=n;baue(s,n)}
  for(const s of L)if(r>0&&s.q.q===undefined&&s.q.h<1){const n=Math.min(r*.3,1-s.q.h);r-=n/.3;const war=F.steht(s.q),k=Math.ceil(s.q.h*8);s.q.h=Math.min(1,s.q.h+n);if(!war)gleich();else if(Math.ceil(s.q.h*8)!==k)zeige()}},
 suche(p){
  if(!an||drinnen(p))return null;const{J,S}=C;
  if(J.turm){const s=O.get(J.turm.id);return s?{art:'turmab',rang:62,text:C.t('v8.wall.tun.ab'),tu:()=>WALL.steige(s,'turm',false)}:null}
  if(J.steigt||J.reitet)return null;
  if(wahl&&platz){const q=platz;
   if(q.alt)return{art:'freiab'+q.alt.id,rang:9,halten:1.1,text:tx('tun.ab',art(q.alt.q.a)),tu:()=>reisse(q.alt)};
   if(q.nein)return{art:'freilage',rang:9,text:tx('nein.'+q.nein)};
   if(!q.kann)return{art:'freilage',rang:9,text:tx('fehlt',art(wahl))};
   return{art:'freisetz',rang:9,halten:.45,text:tx('tun.setz',art(wahl)),tu:setze}}
  if(!O.size)return null;const s=nah(p);if(!s)return null;const q=s.q;
  if(q.q!==undefined)return{art:'freibau'+s.id,rang:61,halten:1.1,text:tx('tun.bau',art(q.a),Math.round(q.q*100)),tu:()=>{schlag(S,q,J.p);if(q.a!=='mauer')S.P.spaene(_v.set(q.x,C.W.boden(q.x,q.z)+1,q.z),7);baue(s,HAND)}};
  if(q.a==='tor'&&s.feind&&q.h>0)return{art:'freitor',rang:9,text:C.t('v8.wall.tun.'+(s.hand?'zu':'auf')),tu:()=>{s.hand=s.hand?0:1}};
  if(q.a==='turm'){const l=leiterOrt(s.p);return hyp(l.x-p.x,l.z-p.z)<1.4?{art:'turmauf',rang:61,text:C.t('v8.wall.tun.turm'),tu:()=>WALL.steige(s,'turm',true)}:null}
  if(q.h<.97&&!S.kaempfer.some(k=>!k.tot&&C.St.feind('clan',k.partei)&&hyp(k.p.x-p.x,k.p.z-p.z)<6))return{art:'freiflick',rang:63,halten:1.3,text:C.t('v8.wall.tun.flick',Math.round(q.h*100)),tu:()=>{const war=F.steht(q);q.h=Math.min(1,q.h+FLICK);schlag(S,q,J.p);S.P.spaene(_v.set(q.x,C.W.boden(q.x,q.z)+1,q.z),6);war?zeige():gleich()}};
  return null},
 knoepfe:()=>wahl?[{code:'KeyG',zeichen:'schlinge',text:tx('knopf')}]:[],
 // Abschnitt im Blatt 'befestigung'
 kacheln(){
  const ok=darf(C.v5(),'wall'),n=O.size;
  return`<section><h3>${tx('titel')}</h3><p>${C.satz(tx('text'),'kbd')}</p><div class="wa-reihe">${F.ARTEN.filter(moeglich).map(a=>{const B=F.BAU[a],da=[...O.values()].filter(s=>s.q.a===a&&mein(s.q)).length,frei=ok&&n<F.MAX&&C.D.kann(B.k);
   return`<button class="wa-teil ${da?'steht':''}" ${frei?`data-freibau="${a}"`:'disabled'}><i>${ZEICHEN[GILT[a]]}</i><strong>${art(a)}</strong><p>${tx('was.'+a)}</p>${da?`<small class="gut">${tx('stehen',da)}</small>`:''}${ok?`<span class="preis">${preis(B.k)}</span>`:`<small>${C.t('v5.blaetter.abRang',C.t('v5.rang.name.'+RAENGE[RECHTE.wall].id))}</small>`}</button>`}).join('')}</div></section>`},
 klick(b){const a=b.dataset.freibau;if(!a)return false;if(!darf(C.v5(),'wall')||!moeglich(a))return true;C.los();waehle(a);C.tipp('v15frei',C.satz(tx('tipp'),'kbd'),{gilt:()=>!!wahl});return true},
 hoert:{siedlung(){if(an)gleich()}}};
