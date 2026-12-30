// Geschichten am Feuer: Wer abends im Lager erzaehlt (Taetigkeit 'erzaehl' oder die aelteste Person), kennt zehn alte Geschichten.
// Jede verraet nebenbei etwas ueber das Spiel. Zuerst kommt, was der Clan selbst erlebt hat: ein legendaeres Tier, jemand, der gestorben ist.
// Stand v5.geschichten={n:{Kennung:Tag},tag:Tag der letzten}. Je Abend eine; sind alle bekannt, beginnt es mit der laengsten her von vorn, ohne Lohn.
import {IDS} from './legenden.js';import {WERTE} from './arten.js';import {istErwachsen} from './personen.js';import {tag} from './segen.js';import {Z} from './zeichen.js';import {kundeText} from './staemme.js';
export const ALT=['feuer','rabe','wolf','schwestern','haende','winter','mammut','floss','baer','leise'];
const AB=18.4,BIS=22,EP=12,TRAUER=8;// so viele Tage lang erzaehlt man von jemandem, der eben erst gestorben ist
let C=null,an=false;
const v5=()=>C.v5(),tx=(k,...a)=>C.t('v12.geschichten.'+k,...a);
export function stand(v){let s=v.geschichten;if(!s||typeof s!=='object'||Array.isArray(s))s=v.geschichten={n:{},tag:0};if(!s.n||typeof s.n!=='object'||Array.isArray(s.n))s.n={};if(!(s.tag>=0))s.tag=0;return s}
// Kennung der naechsten Geschichte
export function naechste(v){
 const s=stand(v),t=tag(v),L=[],tot=v.legenden?.tot||{};
 for(const d of Object.values(v.leute))if(d.tot&&d.id!=='du'&&d.stamm==='clan'&&t-(d.tot.tag??-99)<=TRAUER)L.push([d.tot.tag,'tot_'+d.id]);L.sort((a,b)=>b[0]-a[0]);
 const A=[...L.map(x=>x[1]),...IDS.filter(k=>tot[k]).map(k=>'tat_'+k),...ALT];return A.find(k=>!(k in s.n))||[...ALT].sort((a,b)=>s.n[a]-s.n[b])[0]}
export const bekannt=v=>ALT.filter(k=>k in stand(v).n).length;
function text(k){const[a,b]=k.split(/_(.*)/s),L=tx('g')[a],o={du:C.name('du')};if(a==='tat')o.tier=C.t('v12.legenden.name.'+b);if(a==='tot')o.name=C.name(b);return L.map(x=>C.fuell(x,o))}
const abend=()=>{const h=C.S.Uhr.stunde;return h>=AB&&h<BIS},geht=()=>an&&abend()&&!C.S.gast&&!C.S.mitglied;
const erzaehlt=P=>!P.fremd&&P.d?.stamm==='clan'&&P.d.id!=='du'&&!P.d.tot&&istErwachsen(P.d)&&!P.folge&&(P.tat==='erzaehl'||P.d.amt==='aelteste');
function beginne(k){
 const L=text(k),Lb=C.Lb;let i=1;const seite=()=>Lb.seite((i===1?`<b>${L[0]}</b><br>`:'')+L[i],[{t:tx(i<L.length-1?'weiter':'danke'),f:()=>{if(++i<L.length)seite();else fertig(k)}}]);seite()}
function fertig(k){
 const v=v5(),s=stand(v),neu=!(k in s.n),alt=ALT.includes(k);C.Lb.schluss();s.n[k]=s.tag=tag(v);
 if(neu){C.D.ep(EP);if(alt){const n=bekannt(v);C.meldung(tx('neu',n,ALT.length),'gut');if(n===ALT.length){C.St?.ansehen('geschichten');C.karte(...tx('alle'),8000)}}}
 C.sichern()}
// ---------- Chronik ----------
// Was der Clan erlebt hat, bleibt: aus der Kunde (staemme.js, dort nur die letzten 60) das Wichtige, dazu eigene Eintraege ueber ctx.merke (Schluessel mit '!').
// Stand v5.chronik={L:[{nr,t:Tag,k,w,wer?:Namen}],z:{kind,tot,kampf,winter,legende}}: Die Liste behaelt mindestens die letzten VIEL, die Zahlen gelten seit Beginn.
// nr braucht der Abgleich im Mehrspieler (mitstand.js): Daran erkennt er, welcher Eintrag neu ist, und schickt nur den
const VIEL=200,WICHTIG=/^(geburt|adoption|tod\.|findelBleibt|gastBleibt|wanderer|paar|heirat|bundDu|aufstieg|ueberfall\.|treffen\.|siedlung\.(unser|erobert|verloren|gehalten)|bd\.(wir|aelteste)|geeint|neubeginn|zerfall)/,UNSER=/^(bundDu|aufstieg|gastBleibt|findelBleibt|siedlung|bd|geeint|neubeginn|zerfall)/;
const ART=[[/^(geburt|adoption|findel)/,'kind','kind'],[/^tod/,'grab','tot'],[/^(paar|heirat|bundDu)/,'paar'],[/^aufstieg/,'horn'],[/^(ueberfall|treffen)/,'krieg','kampf'],[/^siedlung/,'zelt'],[/^bd/,'bund'],[/^geeint/,'frieden'],[/^!winter/,'flocke','winter'],[/^!legende/,'tatze','legende'],[/^!erst/,'tatze'],[/^!wolf/,'wolf'],[/^!pferd/,'pferd'],[/^!finsternis/,'sonne'],[/^!stufe/,'zelt'],[/^!treffen/,'horn'],[/^!schlichtung/,'bund'],[/^!(anfang|langeNacht|rat)/,'fackel']];
const art=k=>ART.find(a=>a[0].test(k))||[0,'leute'];
export function chronik(v){let c=v.chronik;if(!c||typeof c!=='object'||!Array.isArray(c.L)){c=v.chronik={L:[{nr:1,t:1,k:'!anfang',w:[]}],z:{}};for(const e of v.kunde||[])nimm(v,e)}if(!c.z||typeof c.z!=='object')c.z={};return c}
const unser=(v,e)=>UNSER.test(e.k)||e.w.some(w=>w==='s:clan'||typeof w==='string'&&w.startsWith('p:')&&w.slice(2).split(',').some(i=>v.leute[i]?.stamm==='clan'));
function lege(v,e){const c=chronik(v),z=art(e.k)[2];c.L.push({nr:(c.L.at(-1)?.nr||0)+1,...e});if(c.L.length>VIEL+40)c.L.splice(1,c.L.length-VIEL);/* in Bloecken, nicht jedes Mal; der erste Eintrag bleibt der Anfang */if(z)c.z[z]=(c.z[z]||0)+1}
// Namen mitschreiben: die Leute stehen vielleicht nicht fuer immer im Stand
function nimm(v,e){if(!e?.k||!WICHTIG.test(e.k)||!unser(v,e))return;const n={};for(const w of e.w)if(typeof w==='string'&&w.startsWith('p:'))for(const i of w.slice(2).split(','))if(v.leute[i]&&i!=='du')n[i]=C.name(v.leute[i]);lege(v,{t:e.tag,k:e.k,w:e.w,...(Object.keys(n).length?{wer:n}:{})})}
const schreibt=()=>an&&(!C.S.gast||!!v5().runde);
function merke(k,...w){if(!schreibt())return;const v=v5();lege(v,{t:tag(v),k:'!'+k,w})}
const tc=(k,...a)=>C.t('v12.chronik.'+k,...a);
// ---------- Jagdbuch ----------
// Stand v5.chronik.j={z:{art:Anzahl},b:{m,art,t}}: was der Clan erlegt hat und der weiteste Treffer auf ein Tier mit Pfeil oder Speer. Steht im Blatt der Chronik ueber den Tagen
const wild=a=>!!WERTE[a]&&a!=='jaeger',/* in WERTE stehen auch die Menschen */tier=a=>{const s=WERTE[a]?C.t('tier.'+a):a==='fisch'?C.t('fisch'):C.t('klein.'+a);return Array.isArray(s)?s[0]:s||a};
function jagdbuch(v){const c=chronik(v);if(!c.j||typeof c.j!=='object')c.j={};if(!c.j.z||typeof c.j.z!=='object')c.j.z={};return c.j}
function beute(e){const a=e.art==='klein'?e.was:e.art;if(!schreibt()||!a||e.art!=='klein'&&!wild(a))return;const j=jagdbuch(v5());j.z[a]=(j.z[a]||0)+1;if(j.z[a]===1&&e.art!=='klein')merke('erst',a)}
function schuss(e){if(!e.ich||!e.g||!wild(e.w?.art)||e.w.partei==='clan'||!schreibt())return;const v=v5(),j=jagdbuch(v),m=Math.round(C.J.p.distanceTo(e.p)),da=j.b?.m||0;if(m<15||m<=da)return;j.b={m,art:e.w.art,t:tag(v)};if(da&&m>=30)C.meldung(tc('rekord',m),'gut')}
function jagdBlatt(c){const j=c.j,L=Object.entries(j?.z||{}).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]);if(!L.length&&!j?.b)return'';
 return`<section class="ch-jagd"><h3>${tc('jagd')}</h3>${L.length?`<p class="ch-zahlen">${L.map(([a,n])=>`<span>${tier(a)} <b>${C.zahl(n)}</b></span>`).join('')}</p>`:''}${j.b?`<p>${tc('weit',j.b.m,tier(j.b.art))}</p>`:''}</section>`}
function zeile(v,e){const k=e.k.slice(1),w=e.w||[];if(e.k[0]!=='!'){const L=e.wer?{...v,leute:new Proxy(v.leute,{get:(o,i)=>o[i]||(e.wer[i]?{id:i,name:e.wer[i],fremdName:1}:undefined)})}:v;let s_='';const s=kundeText({...e,tag:e.t},C.t,L,d=>d.fremdName?d.name:C.name(d)),wir=C.t('v5.staemme.name.clan');/* bei uns muss nicht dabeistehen, dass es bei uns war */for(const[a,b]of['()','（）'])s.includes(a+wir+b)&&(s_=s.replace(a+wir+b,''));return(s_||s).replace(/\s+([.。।])/g,'$1')}
 return tc(k,k==='legende'?C.t('v12.legenden.name.'+w[0]):k==='stufe'?C.t('v9.gross.stufe')[w[0]]:k==='erst'?tier(w[0]):k==='schlichtung'?C.t('v5.staemme.name.'+w[0]):k==='rat'?C.fuell(C.t('v14.rat.fall.'+w[0]+'.titel'),{a:w[1]||''}):w[0]??'',k==='schlichtung'?C.t('v5.staemme.name.'+w[1]):'')}
function blatt(el){
 const v=v5(),c=schreibt()?chronik(v):Array.isArray(v.chronik?.L)?v.chronik:{L:[]},T_=new Map;c.z??={};for(const e of c.L)if(T_.has(e.t))T_.get(e.t).push(e);else T_.set(e.t,[e]);
 const zahlen=[['tage',tag(v)],...['kind','tot','kampf','winter','legende'].filter(k=>c.z[k]).map(k=>[k,c.z[k]])];
 el.innerHTML=`<div class="chronik"><p class="ch-zahlen">${zahlen.map(([k,n])=>`<span>${tc('zahl.'+k)} <b>${C.zahl(n)}</b></span>`).join('')}</p>${jagdBlatt(c)}<ol>${[...T_].sort((a,b)=>b[0]-a[0]).map(([t,L])=>`<li><h3>${C.t('v5.blaetter.tag',t)}</h3><ul>${L.slice().reverse().map(e=>{let s='';try{s=zeile(v,e)}catch{/* unvollstaendiger alter Eintrag */}return s?`<li>${Z[art(e.k)[1]]||Z.leute}<span>${s}</span></li>`:''}).join('')}</ul></li>`).join('')}</ol></div>`;
 return tc('titel')}

export const geschichten={name:'geschichten',
 test:{beginne,fertig,erzaehlt,chronik,merke,nimm,beute,schuss},
 bereit(ctx){C=ctx;ctx.merke=merke},auf(){an=true;if(schreibt())chronik(v5())},
 blatt:{chronik:blatt},
 hoert:{kunde(e){if(schreibt())nimm(v5(),e)},erlegt:beute,gastErlegt:beute,treffer:schuss},
ab(){an=false},
 selten(){if(!geht()||stand(v5()).tag===tag(v5()))return;const p=C.J.p;if(C.S.Si.L.some(P=>erzaehlt(P)&&P.zu==='tat'&&Math.hypot(P.t.g.position.x-p.x,P.t.g.position.z-p.z)<9))C.tipp('geschichte12',tx('tipp'),{gilt:()=>geht()&&!stand(v5()).tag})},
 wahl(P,L){if(!geht()||!erzaehlt(P)||stand(v5()).tag===tag(v5()))return;const i=L.findIndex(x=>x.t===C.t('wahl.frueher')),q={t:tx('frage'),f:()=>beginne(naechste(v5()))};if(i<0)L.push(q);else L[i]=q}};
