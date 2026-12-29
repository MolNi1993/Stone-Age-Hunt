// Gespraech mit Fremden und das Blatt zum Tauschen. Alle Funktionen bekommen den Teil fremde als F.
// Geschenke an einzelne Personen und der Bund kommen ueber denselben Haken aus dem Teil der Familie, hier geht es um den Stamm
import {WEIT,SITZ} from './modus.js';
import {istErwachsen} from './personen.js';
import {STAEMME,TAUSCH,GABEN,TAL,WESEN,kundeText,imSatz} from './staemme.js';
import {RAENGE,RECHTE} from './rang.js';
import {Z} from './zeichen.js';
const FISCH='<svg class="bild" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M1.5 12.200C5 7.200 11.500 6 16.200 10.300l5.800-4.100c-1 4-1 7.800.2 11.800l-6.200-4C11.500 18.200 5 17.200 1.500 12.200z"/><circle cx="6.300" cy="11.300" r="1.100" fill="#17110d"/></svg>';
export const bild=w=>w==='fisch'?FISCH:Z[w==='pfeile'?'pfeil':w]||'';
// was sie weitererzaehlen und wie viele Tage lang
const NEUES=/^(ueberfall|treffen|lage|waffenruhe|zerfall|neubeginn|heirat|anfuehrer|bd\.(neu|dazu|aus|geht))/,TAGE=4;

export function gruss(F,P){
 const{d}=P,s=d.stamm,{ctx}=F,{St,S}=ctx,v=ctx.v5(),fuell=x=>ctx.fuell(x,{name:ctx.name(d)});
 if(v.gast?.id===d.id)return fuell(F.zeile('wort.gast'));
 if(!istErwachsen(d))return fuell(F.zeile('wort.kind.'+s));
 const neu=!F.v.kennt[d.id],l=St.lage('clan',s),zorn=l==='krieg'||l==='feind',S_=v.staemme[s];
 F.v.kennt[d.id]=1;
 if(zorn)return fuell(F.zeile('wort.feind.'+s));
 if(P.gast)return fuell(F.zeile('wort.besuch.'+P.gast));
 if(neu&&s!==SITZ)return fuell(F.t('wort.neu.'+(S_.anfuehrer===d.id?'fuehrt.':'')+s));
 const tot=Object.values(v.leute).some(q=>q.stamm===s&&q.tot&&St.tag-q.tot.tag<=1);
 if(tot)return fuell(F.zeile('wort.trauer'));
 const h=S.Uhr.stunde;
 if(h<5||h>21.8)return fuell(F.zeile('wort.nacht'));
 if(S_.vorrat<8)return fuell(F.zeile('wort.hunger.'+s));
 return fuell(F.zeile(`wort.${l}.${s}`))}

export function wahl(F,P,L){
 const{d}=P,s=d.stamm,{ctx}=F,{St,Lb,t}=ctx,v=ctx.v5();
 if(!istErwachsen(d)||v.gast?.id===d.id||!STAEMME.includes(s))return;
 const T=k=>F.t('wahl.'+k),lage=St.lage('clan',s),feind=St.bez('clan',s)<TAL.feind;
 if(!feind){
  if(St.ruht(s))return;
  if(s!==SITZ)L.push({t:T('ueber'),f:()=>Lb.anfang(F.zeile('wort.ueber.'+s))});
  L.push({t:WEIT?ctx.t('v9.haendler.wahl.neues'):T('neues'),f:()=>Lb.anfang(neues(F,s))});
  L.push({t:T('handel'),f:()=>{
   if(St.handelGrund(s,0)==='rang'){Lb.anfang(rang(F,'handel'));return}
   F.tausch={s,id:d.id};Lb.schluss(1);ctx.blatt('fremdhandel')}})}
 if(!St.ruht(s))L.push({t:T('gabe'),f:()=>gaben(F,P)});
 const a=St.mensch(s)?null:St.anfuehrer(s);// mit einem anderen Spieler verhandelt man im Blatt der Staemme
 if(a?.id===d.id){
  if(lage!=='frieden'&&lage!=='bund')L.push({t:t('v5.staemme.tun.frieden'),f:()=>frieden(F,s)});
  else if(lage==='frieden')L.push({t:t('v5.staemme.tun.buendnis'),f:()=>buendnis(F,s)})}
 else if(a)L.push({t:T('wer'),f:()=>{F.v.wer[s]=a.id;Lb.anfang(F.t(F.leute.von(a.id)||St.zuBesuch(d.id)?'wort.fuehrer':'wort.fuehrerFort',ctx.name(a)))}})}

// fuer manches muss die eigene Sippe erst auf einen hoeren
const rang=(F,was)=>F.t('wort.rang',F.ctx.t('v5.rang.name.'+RAENGE[RECHTE[was]].id));

// ---- Neuigkeiten ----
// Zuerst eine Warnung, dann was im Tal geschah, dann was sie von den anderen halten
function neues(F,s){
 const{ctx}=F,{St,t}=ctx,v=ctx.v5(),satz=(k,x)=>imSatz(t,'v5.fremde.wort.'+k,x);
 const zug=v.zuege.find(z=>z.ziel==='clan'&&z.von!==s&&(z.zu==='sammeln'||z.zu==='hin'));
 if(zug&&St.lage('clan',s)!=='kuehl')return satz('warnung',zug.von);
 const e=v.kunde.filter(e=>e.n>F.v.gehoert&&St.tag-e.tag<=TAGE&&NEUES.test(e.k)&&e.w.some(w=>/^s:/.test(w))&&!e.w.includes('s:clan')).pop();
 if(e){F.v.gehoert=e.n;return F.zeile('wort.neues')+t('v5.zeichen.fuge')+kundeText(e,t,v,ctx.name)}
 const L=STAEMME.filter(x=>x!==s&&St.steht(x));
 if(!L.length)return F.t('wort.allein');
 const x=L[F.meinT=((F.meinT??-1)+1)%L.length];
 return satz('meint.'+St.lage(s,x),x)}

// ---- Geschenk an den Stamm ----
function gaben(F,P){
 const{ctx}=F,{St,Lb,t,D}=ctx,s=P.d.stamm,g=St.gabeGrund(s,'fleisch');
 if(g==='heute'){Lb.anfang(F.t('wort.gabeHeute'));return}
 const L=Object.entries(GABEN).map(([k,x])=>{
  const[[w,n]]=Object.entries(x.gib),hat=D.hab(w),fehlt=hat<n;
  return{t:`<span class="${fehlt?'fr-fehlt':''}">${n} ${F.ware(w)} <small>${F.t('hast',hat)}${WESEN[s].mag===k&&F.v.kennt[P.d.id]?' '+F.t('mag'):''}</small></span>`,f:()=>{
   if(fehlt){ctx.S.ton.spiel('klick',.3);return}
   F.aendere(s,0,()=>St.schenke(s,k));
   ctx.S.ton.spiel('fund',.5);
   ctx.sichern();
   Lb.anfang(t('v5.staemme.antwort.gabe'))}}});
 Lb.seite(F.t('wort.gabe'),[...L,Lb.zurueck(F.t('wort.gut'))])}

// ---- Frieden und Buendnis, nur beim Anfuehrer ----
function frieden(F,s){
 const{ctx}=F,{St,Lb,t}=ctx,nah=TAL.friedenAb-St.bereitschaft(s);
 let r='';
 F.aendere(s,0,()=>r=St.friede(s));
 if(r==='ja'){ctx.S.ton.spiel('erfolg',.6);ctx.sichern();Lb.anfang(F.t('wort.friede.'+s));return}
 Lb.anfang(r==='nein'?t('v5.staemme.antwort.nein')+t('v5.zeichen.fuge')+F.t(nah>15?'wort.fern':'wort.nah'):r==='rang'?rang(F,'frieden'):t('v5.staemme.grund.'+r))}
const bundGrund=r=>r==='voll'?'bundVoll':r;
function buendnis(F,s){
 const{ctx}=F,{St,Lb,t}=ctx,nah=TAL.bundAb-St.bez('clan',s);
 let r='';
 F.aendere(s,0,()=>r=St.buendnis(s));
 if(r==='ja'){ctx.S.ton.spiel('trommel_bund',.6);ctx.sichern();Lb.anfang(F.t('wort.buendnis.'+s));return}
 Lb.anfang(r==='nein'?t('v5.staemme.antwort.nein')+t('v5.zeichen.fuge')+F.t(nah>15?'wort.fern':'wort.nah'):r==='rang'?rang(F,'buendnis'):t('v5.staemme.grund.'+bundGrund(r)))}

// ---- Tauschblatt ----
export function tauschBlatt(F,el){
 const{ctx}=F,{St,D,J,t}=ctx,{s,id}=F.tausch||{};
 if(!s||!St.steht(s)){el.innerHTML=`<p>${t('v5.staemme.grund.zerfallen')}</p>`;return t('v5.staemme.tun.handel')}
 const S=ctx.v5().staemme[s],d=ctx.v5().leute[id],bez=St.bez('clan',s);
 const offen=S.handel?.tag===St.tag?TAL.handelTag-S.handel.n:TAL.handelTag;
 const ware=(w,n,hat)=>`<b class="${hat!==undefined&&hat<n?'fehlt':''}">${n} ${bild(w)}</b><span>${F.ware(w)}</span>${hat===undefined?'':`<small>${F.t('hast',hat)}</small>`}`;
 const wer=(d&&!d.tot?ctx.name(d)+t('v5.zeichen.liste'):'')+F.stamm(s),waage=((bez+100)/200).toFixed(3);
 el.innerHTML=`<div class="fr-kopf">${F.zeichen(s)}
<div><strong>${wer}</strong><small>${t('v5.staemme.lage.'+St.lage('clan',s))}</small><div class="strich fr-waage"><i style="transform:scaleX(${waage})"></i></div></div>
<p>${F.t(offen>0?'markt.offen':'markt.zu',offen)}</p></div>
<div class="fr-markt">${TAUSCH[s].map((a,i)=>{
  const[[w,n]]=Object.entries(a.gib),[[x,m]]=Object.entries(a.nimm),koecher=x==='pfeile',g=St.handelGrund(s,i)||(koecher&&J.mun.pfeil>=J.max.pfeil?'voll':null);
  const knopf=F.t({ware:'markt.fehlt',heute:'markt.morgen',voll:'markt.voll'}[g]||'markt.tun');
  return`<div class="fr-zeile${g?' fr-zu':''}">
<div class="fr-gib"><em>${F.t('markt.gib')}</em>${ware(w,n,D.hab(w))}</div><i class="fr-pfeil" aria-hidden="true"></i>
<div class="fr-nimm"><em>${F.t('markt.nimm')}</em>${ware(x,m)}${koecher?`<small>${F.t('markt.koecher',J.mun.pfeil,J.max.pfeil)}</small>`:''}</div>
<button class="knopf" data-fr-tausch="${i}" ${g?'disabled':''}>${knopf}</button></div>`}).join('')}</div>
<p class="hinweis">${F.t('markt.hinweis')}</p>`;
 return F.t('markt.titel',F.stamm(s))}
export function tausche(F,b){
 const{ctx}=F,{St,S}=ctx,{s}=F.tausch;
 F.aendere(s,0,()=>St.handle(s,+b.dataset.frTausch));
 S.ton.spiel('fund',.5);
 ctx.sichern();
 ctx.zeige('fremdhandel');
 return true}
