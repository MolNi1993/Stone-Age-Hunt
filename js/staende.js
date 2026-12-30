// Spielstaende (V13): vier Plaetze je Modus, dazu Stand als Datei oder als Text. Das Lesen und Schreiben macht speicher.js, hier steht das Blatt.
import {ablage,plaetze,legeAb,ladeStand,loesche,huelle,packe,entpacke,frei} from './speicher.js';import {MODUS,wechsle} from './modus.js';
const T=(k,...a)=>C.t('v13.stand.'+k,...a),EIN_=false,sicher_=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
let C=null,frage='',text=null,meldung=null;// frage: 'laden|weit|2', erst der zweite Druck gilt; text: {code} zum Kopieren
const darf=()=>!C.S.gast&&!C.S.mitglied&&!ablage.anderswo,wann=z=>{try{return new Date(z).toLocaleString(document.documentElement.lang,{dateStyle:'medium',timeStyle:'short'})}catch{return''}};
const info=o=>o.defekt?`<small>${T('kaputt')}</small>`:`${C.t('tag',+o.tag||1)} · ${T('leute',+o.leute||1)}${+o.zeit?` <small>${wann(+o.zeit)}</small>`:''}`;
const kn=(tu,m,i,k,an=true)=>{const w=[tu,m,i].join('|'),f=frage===w;return`<button class="knopf${f?' frage':''}" data-stand="${w}" ${an?'':'disabled'}>${T(f?'wirklich':k)}</button>`};
function zeile(m,i,o){const jetzt=m===MODUS,mit=C.S.mit>0;
 return`<li><span><b>${i?T('platz',i):T('davor')}</b>${o?info(o):`<small>${T('leer')}</small>`}</span><span>${i&&jetzt?kn('sichern',m,i,'sichern'):''}${o&&!o.defekt?kn('laden',m,i,'laden',!mit)+kn('datei',m,i,EIN_?'alsText':'datei'):''}${o&&i?kn('weg',m,i,'weg'):''}</span></li>`}
const teile=(m)=>{const P=plaetze(m),L=P.map((o,i)=>i||o?zeile(m,i,o):'').join('');return`<section><h3>${C.t('v7.modus.'+m)}</h3><ul class="st-liste">${L}</ul></section>`};
async function gib(o){const c=await packe(o);
 if(!EIN_)try{const u=URL.createObjectURL(new Blob([c],{type:'text/plain'}));Object.assign(document.createElement('a'),{href:u,download:`hunt-of-the-clans-${o.modus==='weit'?'wide-land':'valley'}-day-${o.tag}.txt`}).click();setTimeout(URL.revokeObjectURL,3e4,u);text=null;meldung=['gut',T('dateiDa')];return}catch{/* dann eben als Text */}
 text=c;meldung=['gut',T('textDa')]}
// ein Stand kommt herein: auf den ersten freien Platz seines Modus
async function nimm(x){let o=null;try{o=await entpacke(x);/* laesst er sich wirklich aufbauen? Sonst haenge das Spiel beim naechsten Start */if(o)new C.D.constructor(C.S,structuredClone(o.st),()=>{})}catch{o=null}
 if(!o){meldung=['boese',T('kaputt')];return}
 const i=frei(o.modus);if(!i){meldung=['boese',T('keinPlatz')];return}
 meldung=legeAb(o,i)?['gut',T('da',C.t('v7.modus.'+o.modus),i)]:['boese',T('voll')]}
const neu=()=>{if(document.body.dataset.blatt==='staende')C.zeige('staende',1)};
export const staende={name:'staende',nimm,gib,get text(){return text},get meldung(){return meldung},
 bereit(ctx){C=ctx;document.addEventListener('change',async e=>{if(e.target.id!=='standdatei')return;const f=e.target.files?.[0];if(!f)return;if(f.size>2e7)meldung=['boese',T('kaputt')];else await nimm(await f.text());neu()})},
 blatt:{staende(el){
  if(!document.body.dataset.blatt||document.body.dataset.blatt!=='staende'){frage='';text=null;meldung=null}
  if(!darf()){el.innerHTML=`<p>${T('nichtHier')}</p>`;return T('titel')}
  el.innerHTML=`<div class="st-blatt"><p>${T('was')}</p>${meldung?`<p class="hinweis ${meldung[0]}" role="status">${meldung[1]}</p>`:''}${teile(MODUS)}${teile(MODUS==='weit'?'tal':'weit')}
<section><h3>${T('holen')}</h3><p>${T(EIN_?'holenText':'holenDatei')}</p>${EIN_?'':`<p><label class="knopf">${T('waehlen')}<input type="file" id="standdatei" accept=".txt,text/plain"></label></p>`}<p><textarea id="standtext" rows="3" spellcheck="false" autocomplete="off" aria-label="${T('holen')}" placeholder="HOTC…">${text?sicher_(text):''}</textarea></p><p>${text?`<button class="knopf" data-stand="kopie">${T('kopie')}</button> `:''}<button class="knopf" data-stand="nimm">${T('nimm')}</button></p></section></div>`;
  return T('titel')}},
 klick(b){const w=b.dataset.stand;if(!w)return false;if(!darf())return true;const[tu,m,i_]=w.split('|'),i=+i_,o=m?plaetze(m)[i]:null;C.S.ton.spiel('klick',.5);
  // Ueberschreiben, Laden und Loeschen fragen einmal nach
  if((tu==='laden'||tu==='weg'||tu==='sichern'&&o)&&frage!==w){frage=w;meldung=null;C.zeige('staende',1);document.querySelector(`[data-stand="${w}"]`)?.focus();return true}
  frage='';meldung=null;
  if(tu==='sichern'){C.sichern();C.sichere();const h=huelle({st:C.st},m);meldung=legeAb(h,i)?['gut',T('liegt',i)]:['boese',T('voll')]}
  if(tu==='weg')loesche(m,i);
  if(tu==='laden'&&o&&!o.defekt){if(C.zustand()==='menue'||C.zustand()==='pause')C.sichern();if(C.sichere()&&ladeStand(o,C.ein)){if(m===MODUS||!wechsle(m))location.reload();return true}meldung=['boese',T('voll')]}
  if(tu==='datei'&&o&&!o.defekt){gib(o).then(neu);return true}
  if(tu==='kopie'){const e=document.querySelector('#standtext');e.select();(navigator.clipboard?.writeText(e.value)??Promise.reject()).then(()=>{meldung=['gut',T('kopiert')];neu()},()=>{try{document.execCommand('copy')}catch{/* von Hand */}});return true}
  if(tu==='nimm'){const x=document.querySelector('#standtext').value;text=null;nimm(x).then(neu);return true}
  C.zeige('staende',1);return true}};
