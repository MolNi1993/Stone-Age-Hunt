// Blaetter von V5: Sippe mit Personenblatt, Familie als Stammbaum, Rang als Weg, Staemme als Karte. Dazu die Namenswahl.
// Weitere Teile haengen Zeilen an das Personenblatt: Haken person(d) liefert [text | {text,zeichen,art:'gut'|'boese'}]
import {V5} from './anschluss.js';
import {Z} from './zeichen.js';
import {t,zahl,fuell,geraet} from './sprache.js';
import {nameIn} from './namen5.js';
import {istErwachsen,stufe,rolle,darfPartner,SECHS} from './personen.js';
import * as F from './familie.js';
import * as R from './rang.js';
import {kundeText,imSatz,STAEMME,TAL} from './staemme.js';
import {ordne,MASS} from './stammbaum5.js';
import {talkarte} from './talkarte5.js';import {stammblatt,klickStamm} from './stammblatt.js';import {WEIT,SITZ} from './modus.js';
import {feste} from './feste5.js';
import {kinder} from './kinder5.js';
import {faden} from './faden5.js';

const T=(k,...a)=>t('v5.blaetter.'+k,...a),kl=(x,a,b)=>Math.max(a,Math.min(b,x));
const strich=(x,klasse='',marke=null)=>`<div class="strich bl-strich ${klasse}"><i style="transform:scaleX(${kl(x,0,1).toFixed(3)})"></i>${marke===null?'':`<u style="left:${(marke*100).toFixed(1)}%"></u>`}</div>`;
const knopf=(text,daten,an=true,klasse='')=>`<button class="knopf ${klasse}" ${daten} ${an?'':'disabled'}>${text}</button>`;
const winter=d=>t('v5.familie.blatt.alter',Math.floor(d.alter)),stufeName=d=>t('v5.familie.stufe.'+stufe(d));
// Kinder wachsen viermal so schnell, wie Erwachsene altern. Nebeneinander passten die Zahlen nicht zusammen, darum zaehlen nur Kinder Winter
const alter=d=>istErwachsen(d)?stufeName(d):winter(d);
const fuge=()=>t('v5.zeichen.fuge');
const rangName=n=>t('v5.rang.name.'+R.RAENGE[n].id);
export const abRang=was=>T('abRang',rangName(R.RECHTE[was]));
const GRUPPE_BILD={jagd:'bogen',sammeln:'korb',bau:'zelt',wache:'schild',kinder:'kind'},GEFALTET=20;// ab so vielen Leuten klappt das Blatt der Sippe den Rest ein
const AMT_BILD={aelteste:'horn',heilkunde:'kraut',steinschlag:'klinge',jagd:'bogen',feuer:'topf',kampf:'schild',sammeln:'korb',jugend:'kind',kind:'kind',saeugling:'wiege'};
const AEMTER=['heilkunde','steinschlag','jagd','feuer','kampf','sammeln'],NEIGUNG={jagd:'speer',pirsch:'tatze',sippe:'leute'};
const bild=n=>Z[n]||Z.leute;
// vier Blaetter, eine Leiste. Das Blatt der Sippe steht in index.html, dort kommt sie unter die Kopfzeile
const LEISTE=[['sippe','leute'],...WEIT?[['landkarte','karte']]:[],['familie','stammbaum'],['rang','kette'],['staemme','clan'],['siedlungen','zelt']];
export const leiste=an=>`<div class="bl-leiste">${LEISTE.map(([id,z])=>`<button data-blatt="${id}" ${id===an?'class="an" aria-current="page"':''}>${bild(z)}<span>${id==='landkarte'?t('v7.karte.titel'):id==='siedlungen'?t('v7.siedlung.blatt.titel'):T('leiste.'+id)}</span></button>`).join('')}</div>`;

export const blaetter5={
 name:'blaetter5',ctx:null,
 wer:null,// Person auf dem Personenblatt
 zug:null,// Auswahl fuer einen eigenen Zug: {ziel,ids:Set}
 taufe:null,// Kind, das gerade einen Namen bekommt
 bereit(ctx){
  this.ctx=ctx;
  // erst nach allen anderen Teilen anmelden: V5.melde ruft deren bereit() selbst
  queueMicrotask(()=>{for(const x of[feste,kinder,faden])V5.melde(x)})},
 auf(){this.zug=null},
 // Zwei Hinweise fuer alle, die neu sind: nach dem ersten Geschenk und nach der ersten Kunde aus dem Tal
 hoert:{
  geschenk(){this.ctx.tipp('sippe5',T('tipp.sippe'))},
  kunde(){if(this.v.vorgestellt&&this.ctx.Lb.an)this.ctx.tipp('tal5',T('tipp.tal'))},
  // Clan gegen Clan: Nachrichten der anderen Spieler (staemme.js)
  antrag(s,art){this.ctx.S.ton.spiel('horn_fest',.4);this.ctx.meldung(t('v10.netz.antrag.'+art,this.werFuehrt(s))+fuge()+t('v10.netz.antrag.wo'),'gut',9000);this.frisch()},
  antwort(s,art,ja,selbst){const nm=this.werFuehrt(s);if(ja){this.ctx.S.ton.spiel(art==='bund'?'trommel_bund':'erfolg',.6);this.ctx.meldung(t('v10.netz.antrag.ja.'+art,nm),'gut');this.ctx.sichern()}else if(!selbst)this.ctx.meldung(t('v10.netz.antrag.nein',nm),'');this.frisch()},
  ware(s,g){const w=x=>t(x==='fisch'?'v5.fremde.mahlzeiten':x==='pfeile'?'v5.fremde.pfeile':/^(fleisch|fell|knochen)$/.test(x)?x:'ding.'+x);this.ctx.S.ton.spiel('fund',.5);this.ctx.meldung(t('v10.netz.ware',this.werFuehrt(s),Object.entries(g).map(([x,n])=>n+' '+w(x)).join(t('v5.zeichen.liste'))),'gut');this.ctx.sichern()}},
 // Wer etwas gilt, wird schon von weitem gesehen und gegruesst
 selten(){const n=this.v.stand;this.ctx.Si.ehre=n?3.2+n*.9:0},
 get v(){return this.ctx.v5()},
 get offen(){return this.ctx.Lb.an},
 name5(d){return this.ctx.name(d)},

 // Wer gerade nicht da ist: auf einem Zug, auf dem Heimweg oder im Zelt
 fort(d){
  if(d.heim&&!d.tot)return t('v7.siedlung.ort.'+d.heim);
  const{Si}=this.ctx,z=d.stamm==='clan'&&!d.tot&&this.v.zuege.find(z=>z.zu!=='sammeln'&&!z.spieler&&z.leute.includes(d.id)),P=d.stamm==='clan'&&!d.tot&&Si.von(d.id);
  if(z)return z.zu==='heim'?T('fort.heim'):imSatz(t,'v5.blaetter.fort.hin',z.ziel);
  return P?.t?.weit&&P.zu==='fort'?t('v5.blaetter.fort.schlaf'):''},
 // ---------- Sippe ----------
 // von Lb.sippeBlatt() gerufen; kurz(a), zahlen(a) und fertig(a) kommen von dort
 sippeBlatt(el){
  const{Lb,D,St,amt}=this.ctx,v=this.v,L=[...D.sippe].sort((a,b)=>istErwachsen(b)-istErwachsen(a)||0);
  const alt=el.querySelector('.bl-leiste');
  if(alt)alt.outerHTML=leiste('sippe');else el.querySelector('header').insertAdjacentHTML('afterend',leiste('sippe'));
  const zeile=d=>{
   const a=D.aktiv(d.id),wie=d.nieder!=null?['boese',T('lage.nieder')]:d.krank?['boese',T('lage.krank')]:d.leben<d.max*.6?['boese',T('lage.wund')]:null,fort=this.fort(d);
   const text=fort||wie?[wie&&`<em class="${wie[0]}">${wie[1]}</em>`,fort].filter(Boolean).join(' · '):a?D.fertig(a)?`<b>✓</b> ${Lb.kurz(a)}`:`${Lb.kurz(a)} <b>${Lb.zahlen(a)}</b>`:L.length>7?'':t('blatt.keine');
   return`<button class="bl-wer" data-bl-person="${d.id}"><i class="bl-ring ${v.partner===d.id?'herz':F.elternVon(d).includes('du')?'mein':''}">${bild(AMT_BILD[rolle(d)])}</i><span><strong>${Lb.name(d.id)}</strong> <small>${amt(d)}</small>${text?`<p>${text}</p>`:''}</span></button>`};
  const fragen=[];
  if(v.gast){
   const d=v.leute[v.gast.id],g=St?.gastGrund();
   if(d)fragen.push(`<p>${fuell(T('gast.text'),{name:Lb.name(d.id),stamm:t('v5.staemme.name.'+v.gast.von)})}</p>${g?`<small>${t('v5.staemme.grund.'+g)}</small>`:''}<div>${knopf(T('gast.ja'),'data-bl-gast="1"',!g&&this.offen)}${knopf(T('gast.nein'),'data-bl-gast="0"',this.offen)}</div>`)}
  el.querySelector('.leute').classList.toggle('viele',L.length>7);
  el.querySelector('.leute').innerHTML=fragen.map(x=>`<div class="bl-frage">${x}</div>`).join('')+(this.gefaltet(L,zeile)||`<p>${T('allein')}</p>`)},
 // Ein grosser Clan: oben, wer ein Amt, eine Aufgabe oder mit dir zu tun hat oder krank liegt, alle anderen klappt man nach Beruf auf
 gefaltet(L,zeile){
  if(L.length<=GEFALTET)return L.map(zeile).join('');
  const{D}=this.ctx,v=this.v,nah=d=>D.aktiv(d.id)||d.nieder!=null||d.krank||v.partner===d.id||F.elternVon(d).includes('du')||F.elternVon(v.leute.du).includes(d.id)||!['kampf','sammeln','jugend','kind','saeugling'].includes(rolle(d));
  const oben=L.filter(nah),R=new Map;for(const d of L)if(!oben.includes(d)){const r=istErwachsen(d)?d.arbeit||'sammeln':'kinder';R.has(r)||R.set(r,[]);R.get(r).push(d)}
  return oben.map(zeile).join('')+(R.size?`<h3 class="bl-mehr">${t('v9.gross.weitere',L.length-oben.length)}</h3>`:'')+[...R].sort((a,b)=>(a[0]==='kinder')-(b[0]==='kinder')||b[1].length-a[1].length).map(([r,G])=>`<details class="bl-gruppe"><summary><i class="bl-ring">${bild(GRUPPE_BILD[r])}</i><strong>${t(r==='kinder'?'v9.gross.kinder':'v9.gross.gruppe.'+r)}</strong> <small>${G.length}</small></summary><div class="leute viele">${G.map(zeile).join('')}</div></details>`).join('')},

 // ---------- Person ----------
 personBlatt(el){
  const{Lb,D,St,amt}=this.ctx,v=this.v,d=v.leute[this.wer]||v.leute.du,eigen=d.stamm==='clan',gross=istErwachsen(d);
  const chip=(id,was)=>{const x=v.leute[id];if(was==='partner'&&(d.tot||x?.tot))was='frueher';return!x?'':id==='du'?`<span class="bl-chip">${t('v5.personen.du')} <small>${T('verwandt.'+(was==='partner'||was==='frueher'?'duPartner':was))}</small></span>`:`<button class="bl-chip ${x.tot?'tot':''}" data-bl-person="${id}">${Lb.name(id)} <small>${T('verwandt.'+was)}</small></button>`};
  const alle=Object.values(v.leute),K=alle.filter(x=>F.elternVon(x).includes(d.id)),E=F.elternVon(d),G=alle.filter(x=>x!==d&&F.elternVon(x).some(e=>E.includes(e)));
  const verw=[d.partner&&chip(d.partner,'partner'),...(d.fruehere||[]).map(id=>chip(id,'frueher')),...(d.eltern||[]).map(id=>chip(id,'eltern')),...(d.pflege||[]).map(id=>chip(id,'pflege')),...G.map(x=>chip(x.id,'geschwister')),...K.map(x=>chip(x.id,'kind'))].filter(Boolean).join('');
  const zeilen=V5.sammle('person',d).map(x=>typeof x==='string'?{text:x}:x).map(x=>`<li class="${x.art||''}">${x.zeichen?bild(x.zeichen):''}<span>${x.text}</span></li>`).join('');
  const bund=F.bundSchwelle(v)/100,nah=gross&&!d.tot,mag=d.zu<20?0:d.zu<40?1:d.zu<60?2:d.zu<85?3:4;
  const links=`<div class="bl-kopf"><i class="bl-ring gross ${v.partner===d.id?'herz':E.includes('du')?'mein':''} ${d.tot?'tot':''}">${bild(d.tot?'grab':AMT_BILD[rolle(d)])}</i><div><strong>${eigen?amt(d):t('v5.staemme.name.'+d.stamm)}</strong><p>${gross?'':winter(d)+' · '}${stufeName(d)}</p>${d.tot?`<p class="bl-leise">${t('v5.familie.blatt.gestorben',d.tot.tag)} · ${t('v5.graeber.grund.'+(d.tot.grund||'sonst'))}</p>`:''}</div></div>
${nah?`<h3>${T('zu.titel')}</h3>${strich(d.zu/100,'herz',darfPartner(d,v.leute.du,v)?bund:null)}<small>${T('zu.stufe')[mag]}${darfPartner(d,v.leute.du,v)&&d.zu<bund*100?fuge()+T('zu.marke'):''}</small>`:''}
${d.tot?'':`<h3>${T('gesund.titel')}</h3>${strich(d.nieder!=null?0:d.leben/d.max,d.leben<40?'boese':'')}<small class="${d.krank||d.nieder!=null?'boese':''}">${T('gesund.'+(d.nieder!=null?'nieder':d.krank?'krank':d.leben<d.max*.6?'wund':'gut'))}</small>`}${this.fort(d)?`<p class="bl-fort">${this.fort(d)}</p>`:''}
<h3>${T('neigung')}</h3><p class="bl-reihe">${d.neigung.map((n,i)=>`<span class="${i?'bl-leise':''}">${bild(NEIGUNG[n])}${t('v5.familie.neigung.'+n)}</span>`).join('')}</p>${zeilen?`<ul class="bl-zeilen">${zeilen}</ul>`:''}`;
  let rechts=`<h3>${T('verwandt.titel')}</h3><div class="bl-chips">${verw||`<p class="bl-leise">${T('verwandt.keine')}</p>`}</div><div class="bl-knoepfe">${knopf(bild('stammbaum')+T('verwandt.baum'),`data-bl-baum="${d.id}"`,true,'bl-mit')}${eigen&&!d.tot&&!gross&&E.includes('du')?knopf(T('name.neu'),`data-bl-taufe="${d.id}"`,this.offen):''}</div>`;
  if(eigen&&nah){
   const darf=R.darf(v,'aufgaben');
   rechts+=`<h3>${T('aufgabe.titel')}</h3>${darf?`<div class="bl-aemter">${AEMTER.map(a=>`<button class="bl-amt ${d.amt===a?'an':''}" data-bl-amt="${a}" ${this.offen&&!St.amtGrund(d,a)?'':'disabled'}>${bild(AMT_BILD[a])}<span>${t('v5.personen.amt.'+a)[d.w==='m'?1:0]}</span></button>`).join('')}</div>${St.amtGrund(d,'feuer')==='fort'?'':`<small>${St.amtGrund(d,'kampf')==='alt'?fuell(T('aufgabe.alt'),{name:Lb.name(d.id)}):T('aufgabe.tausch')}</small>`}`:`<p class="bl-leise">${abRang('aufgaben')}</p>`}`;
   if(R.darf(v,'nachfolger'))rechts+=`<h3>${T('nachfolge.titel')}</h3>${v.nachfolger===d.id?`<p class="gut">${fuell(T('nachfolge.ist'),{name:Lb.name(d.id)})}</p><p class="bl-leise">${t('v5.staemme.wort.nachfolge')}</p>`:knopf(T('nachfolge.tu'),`data-bl-nachfolge="${d.id}"`,this.offen)}`}
  el.innerHTML=`${leiste('sippe')}<div class="spalten bl-person"><div>${links}</div><div>${rechts}</div></div>`;
  return Lb.name(d.id)},

 // ---------- Familie ----------
 wurzel:'du',
 familie(el){
  const{Lb,St}=this.ctx,v=this.v,w=v.leute[this.wurzel]?this.wurzel:'du',B=ordne(v,w),n=F.nachkommen(v).length,g=R.kinderGrenze(v),warten=v.erwartet.filter(e=>e.eltern.includes('du')),p=v.leute[v.partner];
  const satz_=[];
  if(w!=='du')satz_.push(`<button class="bl-chip" data-bl-baum="du">${T('familie.meine')}</button>`);
  else{
   satz_.push(`<span>${bild('bund')}${p?t('v5.familie.blatt.partner',`<b>${Lb.name(p.id)}</b>`):T('familie.allein')}</span>`);
   satz_.push(`<span>${bild('kind')}${t('v5.familie.blatt.kinder',`<b>${n}</b>`,`<b>${g}</b>`)}${g===0?` <small>${T('familie.ab',rangName(1))}</small>`:''}</span>`);
   for(const e of warten)satz_.push(`<span class="gut">${bild('wiege')}${T('familie.bald')[kl(e.tag-R.tagVon(v),0,2)]}</span>`)}
  const mein=new Set(F.nachkommen(v).map(d=>d.id));
  const karte=o=>{
   const d=v.leute[o.id],du=o.id==='du',k=[du?'du':'',v.partner===o.id?'herz':'',mein.has(o.id)?'mein':'',d.tot?'tot':''].join(' ');
   return`<button class="bl-knoten ${k}" ${du?'tabindex="-1"':`data-bl-person="${o.id}"`} style="left:${o.x-MASS.breit/2}px;top:${o.y-MASS.hoch/2}px"><i class="bl-ring">${bild(d.tot?'grab':du?'hand':v.partner===o.id?'bund':AMT_BILD[rolle(d)])}</i><strong>${du?t('v5.personen.du'):Lb.name(o.id)}</strong><small>${du?rangName(v.stand):alter(d)}</small></button>`};
  // Linien leicht verwackelt wie geritzt; Hoehe der Ringmitte
  const ry=-MASS.hoch/2+25,wackel=(x,y,i)=>`${(x+Math.sin(i*7.1+x)*1.1).toFixed(1)} ${(y+Math.cos(i*5.3+y)*1.1).toFixed(1)}`;
  const strecke=P=>'M'+P.map(([x,y],i)=>wackel(x,y,i)).join('L');
  const paare=B.paare.map(q=>`<path class="${q.frueher?'alt':'paar'}" d="${strecke([[q.x0+27,q.y+ry],[(q.x0+q.x1)/2,q.y+ry+(q.frueher?0:2)],[q.x1-27,q.y1+ry]])}"/>`).join('');
  const linien=B.linien.map(q=>{
   const oben=q.y+(q.eltern.length>1?ry+3:MASS.hoch/2-4),mitte=q.y+MASS.hoch/2+MASS.reihe*(.2+.6*q.spur),meins=q.eltern.includes('du')?'mein':q.nah?'':'fern';
   return q.kinder.map(c=>`<path class="${meins}" d="${strecke([[q.x,oben],[q.x,mitte],[c.x,mitte],[c.x,c.y-MASS.hoch/2-1]])}"/>`).join('')}).join('');
  const lang=B.personen.length>1;
  el.innerHTML=`${leiste('familie')}<div class="bl-satz">${satz_.join('')}</div><div class="bl-baum" tabindex="0"><div style="width:${B.breite}px;height:${B.hoehe}px"><svg width="${B.breite}" height="${B.hoehe}" aria-hidden="true">${linien}${paare}</svg>${B.personen.map(karte).join('')}</div></div>${lang?'':`<p class="bl-leise bl-mitte">${T('familie.leer')}</p>`}${lang?`<p class="bl-leise bl-zieh"><span hidden>${T('familie.ziehen')}${fuge()}</span>${T('familie.waehlen')}</p>`:''}`;
  const kasten=el.querySelector('.bl-baum'),zieh=el.querySelector('.bl-zieh span'),ich=B.personen.find(o=>o.id===w);
  // Erst wenn das Blatt zu sehen ist, hat der Kasten eine Breite
  requestAnimationFrame(()=>{kasten.scrollLeft=ich.x-kasten.clientWidth/2;kasten.scrollTop=ich.y-kasten.clientHeight/2;const passt=kasten.scrollWidth<=kasten.clientWidth+2;kasten.classList.toggle('passt',passt);if(zieh)zieh.hidden=geraet()==='pad'||passt&&kasten.scrollHeight<=kasten.clientHeight+2});
  this.ziehen(kasten);
  return T('leiste.familie')},
 // mit der Maus verschieben; Beruehrung rollt von selbst
 ziehen(k){
  let an=null;
  k.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0)an={x:e.clientX,y:e.clientY,l:k.scrollLeft,o:k.scrollTop,weit:0}});
  k.addEventListener('pointermove',e=>{
   if(!an)return;
   if(!(e.buttons&1)){an=null;return}
   const dx=e.clientX-an.x,dy=e.clientY-an.y;
   an.weit=Math.max(an.weit,Math.hypot(dx,dy));
   if(an.weit>5){k.scrollLeft=an.l-dx;k.scrollTop=an.o-dy;k.classList.add('zieht')}});
  k.addEventListener('pointerup',()=>{an=null;setTimeout(()=>k.classList.remove('zieht'),0)});
  // nach dem Ziehen soll kein Klick auf eine Person folgen
  k.addEventListener('click',e=>{if(k.classList.contains('zieht')){e.stopPropagation();e.preventDefault()}},true)},

 // ---------- Rang ----------
 rang(el){
  const v=this.v,O=R.fortschritt(v),n=v.stand;
  const weg=R.RAENGE.map((r,i)=>`<li class="${i<n?'hat':i===n?'hat jetzt':i===n+1?'naechst':''}"><i class="bl-ring gross">${bild('rang'+i)}</i><strong>${rangName(i)}</strong><small>${i===n?T('rang.jetzt'):r.ab}</small></li>`).join('');
  const probe=p=>`<div class="bl-probe">${p.map(q=>`<p class="${q.ist>=q.soll?'gut':''}"><span>${q.ist>=q.soll?'✓':'·'}</span>${t('v5.rang.probe.'+q.k)}${q.soll>1?` <b>${zahl(Math.floor(q.ist))}/${q.soll}</b>`:''}</p>`).join('')}</div>`;
  let links;
  if(O.naechster){
   const z=O.sippe;
   links=`<h3>${t('v5.rang.blatt.naechster',rangName(n+1))}</h3>${strich(O.anteil)}<small>${t('v5.rang.blatt.ansehen',zahl(Math.floor(v.ansehen)),O.ab)}</small>
<h3>${T('rang.probe')}</h3>${O.proben.map(probe).join(`<p class="bl-oder">${t('v5.rang.blatt.oder')}</p>`)}${z?`<p class="bl-leise">${t('v5.rang.blatt.stimmen',z.ja,z.von)} · ${t('v5.rang.blatt.'+(z.aelteste?'aelteste':'aeltesteNicht'))}</p>`:''}${O.bereit?`<p class="gut">${t('v5.rang.blatt.bereit')}</p>`:''}
<small>${t('v5.rang.neu.'+O.naechster)}</small>`}
  else links=`<h3>${t('v5.rang.blatt.hoechster')}</h3>${strich(1)}<small>${T('rang.ansehen',zahl(Math.floor(v.ansehen)))}</small>`;
  const H=v.heute?.tag===R.tagVon(v)?Object.entries(R.QUELLEN).filter(([k])=>v.heute[k]>0):[];
  links+=`<p><button class="knopf" data-blatt="legenden">${t('v12.legenden.titel')}</button> <button class="knopf" data-blatt="abzeichen">${t('v22.abz.titel')}</button> <button class="knopf" data-blatt="tagebuch">${t('v23.tagebuch.titel')}</button> <button class="knopf" data-blatt="chronik">${t('v12.chronik.titel')}</button></p><h3>${T('rang.heute')}</h3>${H.length?`<ul class="bl-heute">${H.map(([k,q])=>`<li class="${q.n<0?'boese':''}"><span>${t('v5.rang.quelle.'+k)}</span><b>${q.n<0?'−':'+'}${zahl(Math.round(v.heute[k]))}</b></li>`).join('')}</ul>`:`<p class="bl-leise">${T('rang.nichts')}</p>`}`;
  if(R.darf(v,'nachfolger'))links+=`<h3>${T('nachfolge.titel')}</h3><p class="${v.nachfolger?'':'bl-leise'}">${v.nachfolger?T('rang.nachfolger',`<b>${this.name5(v.leute[v.nachfolger])}</b>`):T('rang.nachfolgeFrei')}</p>`;
  const RECHT=[['floss','boot'],['fallen','schlinge'],['wall','schild'],['einbaum','boot'],['handel','handel'],['zug','speer'],['aufgaben','leute'],['zug4','schild'],['frieden','frieden'],['buendnis','bund'],['lager','horn'],['kriegsziel','krieg'],['nachfolger','rang6']];
  const rechts=`<h3>${T('rang.kinder')}</h3><p class="bl-kinder">${Array.from({length:R.RAENGE[R.HOECHST].kinder},(_,i)=>`<i class="${i<F.nachkommen(v).length?'da':i<R.kinderGrenze(v)?'frei':''}">${bild('kind')}</i>`).join('')}</p><small>${T('rang.kinderText',F.nachkommen(v).length,R.kinderGrenze(v))}</small>
<h3>${T('rang.recht')}</h3><ul class="bl-rechte">${RECHT.map(([k,z])=>`<li class="${R.darf(v,k)?'hat':''}">${bild(z)}<span>${T('recht.'+k)}</span>${R.darf(v,k)?'':`<small>${rangName(R.RECHTE[k])}</small>`}</li>`).join('')}</ul>`;
  el.innerHTML=`${leiste('rang')}<ol class="bl-weg">${weg}</ol><div class="spalten"><div class="bl-block">${links}</div><div class="bl-block">${rechts}</div></div>`;
  return rangName(n)},

 // ---------- Staemme ----------
 staemme(el){
  const{Lb,St,S,W}=this.ctx,v=this.v,U_=St.uebersicht(),p=S.Orte.ort(),text=e=>kundeText(e,t,v,this.ctx.name),an=this.offen;
  const zuege=v.zuege.filter(z=>z.zu!=='sammeln'&&!z.spieler&&(z.von==='clan'||z.horn||St.bez('clan',z.von)>TAL.frieden)).map(z=>({z,o:St.zugOrt(z)})).filter(q=>q.o).map(({z,o})=>{const[zx,zz]=(z.zu==='heim'?U_.find(s=>s.id===z.von)?.ort:z.ziel==='clan'?[W.lager[0],W.lager[1]]:U_.find(s=>s.id===z.ziel)?.ort)||[W.lager[0],W.lager[1]];return{von:z.von,x:o.x,z:o.z,zx,zz,text:t('v5.staemme.name.'+z.von)}});
  const karte=St.buende?'':talkarte({W,titel:T('karte.titel'),hoehle:T('karte.hoehle'),linien:St.linien(),zuege,ich:an?{x:p.x,z:p.z,yaw:this.ctx.J.yaw}:null,
   lager:[{id:'clan',name:T('karte.wir')},...U_.map(s=>({id:s.id,name:t('v5.staemme.name.'+s.id),zerfallen:s.zerfallen}))],siedlungen:this.ctx.Sl?.liste(),
   inseln:(W.inseln?.liste()||[]).filter(q=>q[0]==='nest').map(q=>({x:q[1],z:q[2],name:W.inseln.name(q[0])})),boote:W.boot?.karte()});
  const legende=['krieg','feind','kuehl','frieden','bund'].map(l=>`<span class="bl-l-${l}"><i></i>${t('v5.staemme.lage.'+l)}</span>`).join('');
  const letzte=s=>v.kunde.findLast(e=>e.w.some(w=>w==='s:'+s||typeof w==='string'&&w.startsWith('p:')&&v.leute[w.slice(2)]?.stamm===s));
  const stamm=s=>{
   const d=v.leute[s.anfuehrer],e=letzte(s.id),eigen=v.zuege.filter(z=>z.von==='clan'&&z.ziel===s.id&&z.zu!=='sammeln'&&!z.spieler&&z.leute.length).map(z=>`<p class="bl-fort">${T(z.zu==='heim'?'fort.zugHeim':'fort.zug',z.leute.map(id=>this.name5(v.leute[id])).join(t('v5.zeichen.liste')))}</p>`).join('');
   if(s.zerfallen)return`<section class="bl-stamm leer"><h3>${bild(s.id)}${t('v5.staemme.name.'+s.id)}</h3><p class="bl-leise">${t('v5.staemme.blatt.zerfallen')}</p></section>`;
   return`<section class="bl-stamm" id="bl-s-${s.id}"><h3>${bild(s.id)}${t('v5.staemme.name.'+s.id)} <em class="bl-l-${s.lage}">${t('v5.staemme.lage.'+s.lage)}</em></h3>
<div class="bl-waage"><i style="left:${((s.bez+100)/2).toFixed(1)}%"></i></div>
${s.id===SITZ?'':`<p>${t('v5.staemme.wesen.'+s.id)}</p>`}
<p>${St.mensch(s.id)?t('v5.staemme.blatt.anfuehrer',`<b>${this.werFuehrt(s.id)}</b>`):d?t('v5.staemme.blatt.anfuehrer',`<b>${this.name5(d)}</b>`):''}</p><p>${t('v5.staemme.blatt.leute',s.erwachsene,s.kinder)} · ${t('v5.staemme.blatt.staerke',s.kaempfer)}</p>
<p>${St.mensch(s.id)?'':t('v5.staemme.vorrat')[s.vorrat]+fuge()+T('stimmung')[s.stimmung<.3?0:s.stimmung<.65?1:2]}${s.unterwegs?`${fuge()}<span class="boese">${t('v5.staemme.blatt.unterwegs')}</span>`:''}</p>${e?`<p class="bl-leise">${T('tag',e.tag)}${t('v5.zeichen.doppel')}${text(e)}</p>`:''}${eigen}${this.taten(s)}</section>`};
  if(St.buende)return stammblatt(this,el,{leiste,stamm});
  const K=v.kunde.slice(-7).reverse();
  el.innerHTML=`${leiste('staemme')}<div class="bl-tal"><div class="bl-links"><div class="bl-haut">${karte}</div><div class="bl-legende">${legende}</div></div><div class="bl-rechts">${U_.map(stamm).join('')}${this.ctx.Hd?.zeile()||''}<h3>${t('v5.staemme.blatt.kunde')}</h3>${K.length?`<ul class="bl-kunde">${K.map(e=>`<li><small>${T('tag',e.tag)}</small><span>${text(e)}</span></li>`).join('')}</ul>`:`<p class="bl-leise">${t('v5.staemme.blatt.keine')}</p>`}</div></div>`;
  // ein Lager auf der Karte antippen: zu seiner Beschreibung
  el.querySelector('.bl-karte').addEventListener('click',e=>{const s=e.target.closest('[data-bl-stamm]');if(s)el.querySelector('#bl-s-'+s.dataset.blStamm)?.scrollIntoView({behavior:'smooth',block:'start'})});
  // Die Karte schrumpft mit dem Fenster, ihre Schrift nur bis 12 und 11 Punkte
  const K_=el.querySelector('.bl-karte');
  new ResizeObserver(()=>{const k=K_.getScreenCTM()?.a;if(k>0){K_.style.setProperty('--fs',(12/k).toFixed(1)+'px');K_.style.setProperty('--fk',(11/k).toFixed(1)+'px')}}).observe(K_);
  return t('v5.staemme.blatt.titel')},
 // Was der Rang gegenueber einem Stamm erlaubt. Frieden und Buendnis gibt es nur von Angesicht zu Angesicht
 taten(s){
  const{St,Lb}=this.ctx,v=this.v,Q=this.zug,o=[];
  if(!this.offen)return'';
  const spieler=St.mensch(s.id);if(spieler)o.push(this.spieler(s.id));if(St.ruht(s.id))return o.join('');
  const hin=spieler?null:!St.friedenGrund(s.id)?'frieden':!St.buendnisGrund(s.id)?'buendnis':null;
  // Nur versprechen, was der Stamm beim Gespraech auch haelt (friede und buendnis in staemme.js)
  if(hin&&!St.verbuendet(s.id)){
   const reif=hin==='frieden'?St.bereitschaft(s.id)>=TAL.friedenAb:s.bez>=TAL.bundAb&&!St.buende?.grund('clan',s.id);
   o.push(`<p class="${reif?'gut':'bl-leise'}">${T((reif?'hin.':'fern.')+hin)}</p>`)}
  const g=St.zugGrund(s.id);
  if(Q?.ziel===s.id){
   const ohne=R.darf(v,'kriegsziel')?St.zugGrund(s.id,[...Q.ids],true):null;
   const K=St.kaempfer('clan',50),max=R.zugGroesse(v),chip=d=>{const will=d.zu>=TAL.willig,an=Q.ids.has(d.id);return`<button class="bl-chip ${an?'an':''}" data-bl-mit="${d.id}" aria-pressed="${an}" ${will&&(an||Q.ids.size<max)?'':'disabled'}>${an?'✓ ':''}${Lb.name(d.id)}${will?'':` <small>${T('zug.will')}</small>`}</button>`};
   o.push(`<div class="bl-zugwahl"><p>${T('zug.wer',Q.ids.size,max)}</p><div class="bl-chips">${K.map(chip).join('')||`<p class="bl-leise">${T('zug.niemand')}</p>`}</div><div class="bl-knoepfe">${knopf(T('zug.los'),'data-bl-los="1"',!St.zugGrund(s.id,[...Q.ids]))}${R.darf(v,'kriegsziel')?knopf(T('zug.ohne'),'data-bl-los="2"',!ohne):''}${knopf(T('zug.nein'),'data-bl-los="0"')}</div>${ohne&&K.length?`<small>${t('v5.staemme.grund.'+ohne)}</small>`:''}</div>`)}
  else if(!g)o.push(knopf(bild('krieg')+t('v5.staemme.tun.zug'),`data-bl-zug="${s.id}"`,true,'bl-mit'));
  else if(g==='rang')o.push(`<small${spieler?' style="display:block;margin-top:.6em"':''}>${T('zug.ab',rangName(R.RECHTE.zug))}</small>`);
  return o.join('')},

 // Clan gegen Clan: Einem anderen Spieler bietet man Frieden oder ein Buendnis hier an, und hier antwortet man ihm
 spieler(s){
  const{St}=this.ctx,N=(k,...a)=>t('v10.netz.'+k,...a),nm=this.werFuehrt(s);if(St.ruht(s))return`<p class="bl-leise">${N('ruht',nm)}</p>`;
  const q=St.antrag(s,1),aus=St.antrag(s),kann=q&&!St.antragGrund(s,q.art);
  if(kann)return`<div class="bl-zugwahl"><p>${N('antrag.'+q.art,nm)}</p><div class="bl-knoepfe">${knopf(t('v5.staemme.bund.ja'),`data-bl-antwort="1" data-s="${s}"`)}${knopf(t('v5.staemme.bund.nein'),`data-bl-antwort="0" data-s="${s}"`)}</div></div>`;
  const art=['frieden','bund'].find(a=>!St.antragGrund(s,a)&&(a==='frieden'||St.bez('clan',s)>TAL.frieden));
  if(aus&&aus.tag===St.tag&&aus.art===art)return`<p class="bl-leise">${N('antrag.wartet',nm)}</p>`;
  return art?knopf(bild(art)+t('v5.staemme.tun.'+(art==='bund'?'buendnis':'frieden')),`data-bl-biete="${art}" data-s="${s}"`,true,'bl-mit'):''},
 frisch(){if(document.body.dataset.blatt==='staemme')this.ctx.zeige('staemme')},
 werFuehrt(s){return String(this.v.sitze?.[s]?.name||'?').replace(/[<>&"]/g,'')},

 // ---------- Name fuer ein Kind ----------
 namen(el){
  const v=this.v,d=v.leute[this.taufe];
  if(!d)return'';
  const g=F.elternVon(d).length&&d.eltern.length?'geburt':'findel';
  el.innerHTML=`<div class="bl-taufe"><i class="bl-ring gross mein">${bild(stufe(d)==='saeugling'?'wiege':'kind')}</i><p class="gross">${g==='geburt'?t('v5.familie.kind.geburt'):T('name.findel')}</p><div class="bl-chips">${F.vorschlaege(v,d.id,5).map(n=>`<button class="bl-chip gross" data-bl-name="${n}">${nameIn(n)}</button>`).join('')}</div><form class="bl-eigen"><label>${t('v5.familie.kind.name')}<input type="text" maxlength="24" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" inputmode="text"></label><button class="knopf" type="submit" data-bl-name="">${T('name.ja')}</button></form><small>${T('name.regel',F.FAMILIE.name)}</small></div>`;
  const i=el.querySelector('input'),form=el.querySelector('form');
  // Das Spiel hoert auf Tasten am Fenster: beim Schreiben soll keine davon etwas ausloesen
  for(const k of['keydown','keyup','keypress'])i.addEventListener(k,e=>{if(e.key!=='Escape')e.stopPropagation()});
  i.addEventListener('input',()=>{const z=[...i.value];if(z.length>F.FAMILIE.name)i.value=z.slice(0,F.FAMILIE.name).join('')});
  // Der erste Vorschlag ist der Name, mit dem das Kind kam: Eingabe oder Leertaste nehmen ihn an
  requestAnimationFrame(()=>el.querySelector('.bl-chip')?.focus({preventScroll:true}));
  form.addEventListener('submit',e=>{e.preventDefault();this.nenne(i.value)});
  return T('name.titel')},
 // leer oder nur Zeichen, die nicht gehen: das Kind behaelt den Namen, mit dem es kam
 nenne(name){
  const{Lb,S}=this.ctx,d=this.v.leute[this.taufe];
  if(!d)return;
  F.nenne(this.v,d.id,name);
  kinder.getauft(d.id);
  this.taufe=null;
  S.ton.spiel('erfolg',.5);
  this.ctx.meldung(fuell(T('name.heisst'),{name:Lb.name(d.id)}),'gut');
  this.ctx.sichern();
  Lb.G.weiter()},

 blatt:{
  familie(el){return this.familie(el)},
  person(el){return this.personBlatt(el)},
  rang(el){return this.rang(el)},
  staemme(el){return this.staemme(el)},
  namen(el){return this.namen(el)}},
 tasten:{KeyB(an){if(an){this.wurzel='du';this.ctx.blatt('staemme')}}},
 knoepfe(){return this.ctx.Lb.fern()<60?[{code:'KeyB',zeichen:'clan',text:T('leiste.staemme')}]:[]},
 oeffne(id){this.wer=id;this.ctx.zeige('person')},
 // Namenswahl von ausserhalb: haelt die Welt an
 taufen(id){this.taufe=id;this.ctx.blatt('namen')},
 klick(b){
  const d=b.dataset,{St,S,Lb,zeige}=this.ctx,ton=(n,l=.5)=>S.ton.spiel(n,l),fest=()=>{this.ctx.sichern();Lb.G.ziel?.()};
  if(d.blPerson){ton('klick',.4);this.oeffne(d.blPerson);return true}
  if(d.blBaum){ton('klick',.4);this.wurzel=d.blBaum;zeige('familie');return true}
  if(d.blAmt){
   const vorher=this.v.leute[this.wer]?.amt;
   if(St.teileZu(this.wer,d.blAmt)&&vorher!==d.blAmt)ton('fund');
   fest();zeige('person');document.querySelector(`[data-bl-amt="${d.blAmt}"]`)?.focus({preventScroll:true});return true}
  if(d.blNachfolge){if(St.bestimme(d.blNachfolge))ton('erfolg');fest();zeige('person');return true}
  if(d.blTaufe){ton('klick',.4);this.taufe=d.blTaufe;zeige('namen');return true}
  if(d.blGast!==undefined){kinder.gast(d.blGast==='1');zeige('sippe');return true}
  if(klickStamm(this,b))return true;
  if(d.blBiete){const g=St.biete(d.s,d.blBiete);if(g)this.ctx.meldung(t('v5.staemme.grund.'+(g==='voll'?'bundVoll':g)),'');else ton('horn_fest',.5);fest();zeige('staemme');return true}
  if(d.blAntwort!==undefined){ton('klick',.4);St.antworte(d.s,d.blAntwort==='1');fest();zeige('staemme');return true}
  if(d.blZug){ton('klick',.4);this.zug={ziel:d.blZug,ids:new Set};zeige('staemme');document.querySelector('.bl-zugwahl')?.scrollIntoView({block:'nearest'});return true}
  if(d.blMit){const I=this.zug.ids;ton('klick',.4);if(!I.delete(d.blMit))I.add(d.blMit);zeige('staemme');document.querySelector(`[data-bl-mit="${d.blMit}"]`)?.focus();return true}
  if(d.blLos!==undefined){
   const Q=this.zug;this.zug=null;
   if(d.blLos!=='0'&&St.fuehre(Q.ziel,[...Q.ids],d.blLos==='2')){ton('horn_fest',.7);this.ctx.meldung(T(d.blLos==='2'?'zug.ohneText':'zug.losText'),'gut');fest();Lb.G.weiter();return true}
   ton('klick',.4);zeige('staemme');return true}
  if(d.blName!==undefined){this.nenne(d.blName||b.closest('form')?.querySelector('input')?.value);return true}
  return false},
 // Wer das Blatt verlaesst, kommt beim naechsten Oeffnen wieder bei der eigenen Familie heraus
 schritt(){this.wurzel='du'}};
