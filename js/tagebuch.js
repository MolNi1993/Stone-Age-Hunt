// Forschungstagebuch (V23): Wer ein Tier zum ersten Mal richtig sieht, bekommt einen Eintrag. Ist eines erlegt, stehen die Grunddaten da; ist seine Legende erlegt, auch der Rest und ein Text.
// Stand je Spieler: v5.tagebuch={g:{art:[Tag,Gegend]},e:{art:Zahl},b:{art:Sekunden},w:{art:weitester Treffer in m}}. mitstand.js laesst ihn bei jedem selbst.
// Legenden stehen wie immer in v5.legenden.tot; hier wird nur gefragt. Alte Staende fuellen sich beim ersten Betreten aus Jagdbuch und Legenden.
import {Z} from './zeichen.js';import {WERTE} from './arten.js';import {durch} from './haut.js';import {GEGEND} from './land.js';
import {LEGENDEN,ALLE,stand as legStand,nameVon} from './legenden.js';import {artName} from './abzeichen.js';import {DATEN,LEBT} from './tierdaten.js';
const hyp=Math.hypot,kl=(x,a,b)=>Math.max(a,Math.min(b,x));let C=null;
// Lange genug im Blick (s); Tiere ohne Jagd: so lange (s) so nah (m) ruhig zusehen; so viele Male fuer den Text; hoechstens alle so viel s eine Meldung
/* fang: so viele Faenge machen Forelle, Lachs und Hecht vollstaendig, sie haben keine Legende */
export const TB={fang:8,blick:.7,ruhig:20,nah:8,male:3,takt:6,mit:60};
export const neu=()=>({g:{},e:{},b:{},w:{}});
export const buch=v5=>{const b=v5.tagebuch??=neu();for(const k of['g','e','b','w'])b[k]??={};return b};
// So weit erkennt man ein Tier: grosse frueh, kleine erst aus der Naehe
export const weite=h=>kl(14+62*h,12,130);
export const legendeVon=art=>ALLE.find(k=>LEGENDEN[k].art===art)||null;
// 0 nie gesehen, 1 gesehen, 2 Grunddaten, 3 alles
export function stufe(v5,art){const b=buch(v5),q=DATEN[art];if(!b.g[art])return 0;
 if(q?.zusehen)return(b.b[art]||0)>=TB.ruhig*TB.male?3:(b.b[art]||0)>=TB.ruhig?2:1;
 const k=legendeVon(art);return(k?legStand(v5).tot[k]:(b.e[art]||0)>=TB.fang)?3:b.e[art]?2:1}
// Nachtrag fuer alte Staende: was je erlegt wurde (v5.proben, rang.js) oder als Legende fiel, war auch gesehen
export function nachtrag(v5,tiere={}){const b=buch(v5);let n=0;const da=(a,m)=>{if(!DATEN[a])return;if(!b.g[a]){b.g[a]=[0,-1];n++}if(m)b.e[a]=Math.max(b.e[a]||0,m)};
 for(const a in tiere)if(tiere[a]>0)da(a,tiere[a]);const L=legStand(v5).tot;for(const k in L)if(LEGENDEN[k])da(LEGENDEN[k].art,1);return n}
// ---------- Sehen ----------
const art_=a=>a==='bachforelle'?'forelle':a;
// Liegt das Tier frei im Blick? Bild: im mittleren Teil; dann Huegel und Staemme auf der Strecke
function frei(S,c,p,h){const W=S.W,y=p.y+h*.6,dx=p.x-c.x,dz=p.z-c.z,d=hyp(dx,dz);const n=Math.min(40,Math.ceil(d/3));for(let i=1;i<n;i++){const t=i/n;if(W.hoehe(c.x+dx*t,c.z+dz*t)>c.y+(y-c.y)*t+.05)return false}
 let zu=0;for(let t=.5;t<d-1&&zu<1;t+=3)W.stamm(c.x+dx*t/d,c.z+dz*t/d,2.4,(x,z,r)=>{const k=kl(((x-c.x)*dx+(z-c.z)*dz)/(d*d),0,1);if(k<1-1/d&&hyp(c.x+dx*k-x,c.z+dz*k-z)<(r||.2)*.7)zu=1});return!zu}
const blickt=new Map;let meldeT=0,offen=[];
export function pruefe(S,J,dt,kennt,gesehen,zugesehen){const c=S.K.C.position,e=S.K.C.matrixWorld.elements,fx=-e[8],fy=-e[9],fz=-e[10];let da=null;const jetzt=new Set;
 const sieh=(a,p,h,tot)=>{a=art_(a);const q=DATEN[a];if(!q)return;const dx=p.x-c.x,dy=p.y+h*.5-c.y,dz=p.z-c.z,d=Math.sqrt(dx*dx+dy*dy+dz*dz)||1,zus=q.zusehen&&!tot&&d<TB.nah*2;if(d>weite(h)*(J.zoom?1.7:1)||kennt(a)&&!zus)return;
  if((dx*fx+dy*fy+dz*fz)/d<(d<9?.76:.90)&&d>2.5)return;if(jetzt.has(a))return;if(S.nacht&&d>18&&!kennt(a)&&d>weite(h)*.35)return;if(!frei(S,c,p,h))return;jetzt.add(a);
  if(kennt(a)){if(zus&&d<TB.nah&&(J.bew||0)<.5)zugesehen(a,dt);return}const t=(blickt.get(a)||0)+dt;blickt.set(a,t);if(t>=TB.blick){blickt.delete(a);da??=a;gesehen(a,p)}};
 for(const w of S.tiere)if(!w.weg&&WERTE[w.art])sieh(w.art,w.p,(w.T?.A?.gr||1)*(w.gr||1),w.tot);
 if(S.Kl?.zeig!==false)for(const g of S.Kl?.G||[]){let b=null,m=1e9;for(const q of g.L){if(!q.p||q.zu==='bau')continue;/* Zuege am Himmel haben keine eigenen Orte */const d=hyp(q.p.x-c.x,q.p.z-c.z);if(d<m){m=d;b=q}}if(b)sieh(g.art,b.p,DATEN[art_(g.art)]?.h??.25,b.zu==='tot')}
 for(const a of blickt.keys())if(!jetzt.has(a)){const t=blickt.get(a)-dt*1.5;t>0?blickt.set(a,t):blickt.delete(a)}return da}
// ---------- Blatt ----------
const tx=(k,...a)=>C.t('v23.tagebuch.'+k,...a),zahl=x=>x.toLocaleString(C.sprache?.()||document.documentElement.lang||'de',{maximumFractionDigits:x<1?2:x<10?1:0});
const gew=kg=>kg<1?tx('g',zahl(Math.round(kg*1000))):kg>=1000?tx('tonne',zahl(kg/1000)):tx('kg',zahl(kg)),hoch=m=>m<1?tx('cm',zahl(Math.round(m*100))):tx('m',zahl(m));
let wo='alle',auf=null;
const orte=()=>GEGEND.filter(g=>LEBT[g]);
const dort=g=>g==='alle'?Object.keys(DATEN):LEBT[g];
const bild=(a,s)=>{const q=DATEN[a],i=q.bild;return i>=0?`<i class="tb-bild ${s?'':'zu'}" style="--i:${i%10};--j:${i/10|0}" aria-hidden="true"></i>`:`<i class="tb-bild leer" aria-hidden="true">${Z[q.zeichen||'tatze']||''}</i>`};
const zeile=(k,w)=>`<div><dt>${tx('f.'+k)}</dt><dd>${w}</dd></div>`;
const grad=x=>tx('grad.'+(x>=1.25?3:x>=.85?2:x>=.5?1:0));
function daten(a,s,v5){const q=DATEN[a],W=WERTE[a],b=buch(v5);let o='';if(s<2)return`<p class="tb-zu">${tx(q.zusehen?'zusehen':'erlege')}</p>`;
 o+=zeile('gewicht',q.kg[1]?gew(q.kg[0])+' – '+gew(q.kg[1]):gew(q.kg[0]))+zeile(q.lang?'laenge':'hoehe',hoch(q.lang||q.h))+(q.v||W?zeile('tempo',tx('kmh',zahl(Math.round(q.v||W.v[2]*3.6)))):'')+zeile('nahrung',tx('nahrung.'+q.n))+zeile('zeit',tx('zeit.'+q.z))+zeile('gruppe',tx('gruppe.'+q.r));
 o+=zeile('wo',orte().filter(g=>LEBT[g].includes(a)).map(g=>C.t('v7.gegend.'+g)[0]).join(', ')||tx('wasser'));
 if(W&&!q.zusehen)o+=zeile('haut',['pfeil','speer','keule'].map(t=>`${tx('waffe.'+t)}: ${tx('wirkt.'+(durch(a,'Brust',t)>=.85?2:durch(a,'Brust',t)>=.5?1:0))}`).join('<br>'));
 o=`<dl>${o}</dl>`;if(s<3)return o+`<p class="tb-zu">${q.zusehen?tx('zusehenMehr'):legendeVon(a)?tx('legende',nameLegende(a)):tx('fang')}</p>`;
 let m='';if(W)m+=zeile('nase',grad(W.nase/90))+zeile('auge',grad(W.sicht/95))+zeile('ohr',grad(W.ohr));m+=zeile('gefahr',tx('gefahr.'+q.g));if(b.e[a])m+=zeile('erlegt',zahl(b.e[a]));if(b.w[a])m+=zeile('weit',hoch(Math.round(b.w[a])));
 return o+`<dl class="tb-mehr">${m}</dl><p class="tb-text">${C.t('v23.tier.'+a)}</p>`}
const nameLegende=a=>{const k=legendeVon(a);return k?nameVon(k):'…'};
function karte(a,v5){const s=stufe(v5,a),b=buch(v5),g=b.g[a];return`<li class="tb s${s}"><button type="button" data-tb="${a}" aria-expanded="${auf===a}" ${s?'':'disabled'}>${bild(a,s)}<span><strong>${s?artName(a):'?'}</strong><small>${s?tx('stufe.'+s):tx('stufe.0')}</small></span></button>${auf===a&&s?`<div class="tb-auf">${g?.[0]?`<p class="tb-erst">${tx('zuerst',C.t('tag',g[0]),g[1]>=0?C.t('v7.gegend.'+GEGEND[g[1]])[0]:'')}</p>`:''}${daten(a,s,v5)}</div>`:''}</li>`}
function blatt(el){const v=C.v5(),O=orte(),z=g=>{const L=dort(g);return[L.filter(a=>stufe(v,a)).length,L.length]};if(wo!=='alle'&&!LEBT[wo])wo='alle';const L=[...dort(wo)].sort((a,b)=>(stufe(v,b)>0)-(stufe(v,a)>0)||(stufe(v,a)?artName(a).localeCompare(artName(b)):0)),[n,m]=z(wo);
 const reiter=g=>{const[a,b]=z(g);return`<button type="button" role="tab" aria-selected="${wo===g}" data-tb-ort="${g}">${g==='alle'?tx('alle'):C.t('v7.gegend.'+g)[0]} <small>${a}/${b}</small></button>`};
 el.innerHTML=`<div class="tb-blatt"><p>${tx('was')}</p><div class="tb-orte" role="tablist">${['alle',...O].map(reiter).join('')}</div><p class="abz-zahl"><b>${n}</b> ${tx('von',m)}</p><ul>${L.map(a=>karte(a,v)).join('')}</ul></div>`;return tx('titel')}
// ---------- Anschluss ----------
function eintrag(a,p){const b=buch(C.v5());if(b.g[a])return;b.g[a]=[C.S.Uhr.tag,C.W.gegend?.(p.x,p.z)?.g??-1];offen.push(a);C.sichern()}
function erlegt(a,p,n=1){if(!DATEN[a])return;const b=buch(C.v5());if(!b.g[a])b.g[a]=[C.S.Uhr.tag,C.W.gegend?.(p?.x??C.J.p.x,p?.z??C.J.p.z)?.g??-1];const erst=!b.e[a];b.e[a]=(b.e[a]||0)+n;if(erst&&!DATEN[a].zusehen)C.meldung(tx('grund',artName(a)),'gut',5000);else if(!legendeVon(a)&&!DATEN[a].zusehen&&b.e[a]>=TB.fang&&b.e[a]-n<TB.fang)C.meldung(tx('ganz',artName(a)),'gut',5000)}
export const tagebuch={name:'tagebuch',bereit(ctx){C=ctx},blatt:{tagebuch:blatt},
 auf(){blickt.clear();offen=[];meldeT=0;if(C.v5().runde)return;if(!C.v5().tagebuch)nachtrag(C.v5(),C.v5().proben||{})},
 // viermal je Sekunde genuegt: Der Blick zaehlt in Zeit, nicht in Bildern
 schritt(dt){if(C.v5().runde)return;this.t=(this.t||0)+dt;if(this.t<.25)return;const d=this.t;this.t=0;const v=C.v5(),b=buch(v);
  pruefe(C.S,C.J,d,a=>!!b.g[a],eintrag,(a,t)=>{const alt=b.b[a]||0;b.b[a]=Math.round((alt+t)*100)/100;for(const[s,k]of[[TB.ruhig,'grund'],[TB.ruhig*TB.male,'ganz']])if(alt<s&&b.b[a]>=s)C.meldung(tx(k,artName(a)),'gut',5000)});
  if(offen.length&&(meldeT-=d)<=0){meldeT=TB.takt;const L=offen.splice(0);C.S.ton.spiel('tagebuch_strich',.5);C.meldung(L.length===1?tx('neu',artName(L[0])):tx('neuViele',L.map(artName).join(', ')),'',5000);C.tipp('tagebuch23',tx('tipp'))}},
 klick(b){const d=b.dataset;if(d.tb){auf=auf===d.tb?null:d.tb;C.S.ton.spiel('tagebuch_blatt',.35);C.zeige('tagebuch');return true}if(d.tbOrt){wo=d.tbOrt;auf=null;C.S.ton.spiel('tagebuch_blatt',.5);C.zeige('tagebuch');return true}},
 hoert:{treffer(e){if(!e.ich||!e.w||!DATEN[e.w.art]||!e.g)return;const b=buch(C.v5()),d=Math.round(hyp(e.w.p.x-C.J.p.x,e.w.p.z-C.J.p.z));if(d>(b.w[e.w.art]||0))b.w[e.w.art]=d},
  erlegt(e){if(C.v5().runde)return;const a=e.art==='klein'?e.was:e.art;erlegt(a==='fisch'?'forelle':a,e.w?.p)},
  gastErlegt(e){if(e.w&&hyp(e.w.p.x-C.J.p.x,e.w.p.z-C.J.p.z)<TB.mit)erlegt(e.art,e.w.p)}}};
