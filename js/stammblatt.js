// Blatt der Staemme im Weiten Land: elf Nachbarn nach Buendnissen geordnet, dazu eine Karte vom ganzen Land. Im Tal bleibt es beim Blatt in blaetter5.js
import {t} from './sprache.js';import {Z} from './zeichen.js';import {kundeText,imSatz,ORTE,TAL} from './staemme.js';import * as R from './rang.js';
import {weitkarte,FARBE} from './talkarte5.js';import {TAFEL} from './stammtafel.js';import {landkarte} from './landkarte.js';
const B=(k,...a)=>t('v5.staemme.bund.'+k,...a),T=(k,...a)=>t('v5.blaetter.'+k,...a),nm=s=>t('v5.staemme.name.'+s),bild=n=>Z[n]||Z.leute;
const knopf=(text,daten,an=true,k='')=>`<button class="knopf ${k}" ${daten} ${an?'':'disabled'}>${text}</button>`;
// Farbe eines Bundes: die seines ersten Stammes, hell genug fuer das dunkle Blatt
const bundFarbe=b=>b.mit.includes('clan')?TAFEL.clan.schild:TAFEL[b.kopf].schild;
let wahl=null,geh=false;

// F: blaetter5, el: das Blatt. stamm(s): ausfuehrliche Beschreibung aus blaetter5.js
export function stammblatt(F,el,{leiste,stamm}){
 const{St,S,W,Lb,J}=F.ctx,v=F.v,U=St.uebersicht(),X=St.buende,p=S.Orte.ort(),an=Lb.an,H=v.hilferuf,E=v.einladung,U_=s=>U.find(u=>u.id===s),Q=F.zug;
 if(!U_(wahl))wahl=E?.von||H?.von||X.mit('clan')[0]||'otter';
 const lage=s=>`<em class="bl-l-${s.lage}">${t('v5.staemme.lage.'+s.lage)}</em>`;
 const zeile=s=>{const u=U_(s),k=X.kennt(s),da=wahl===s;
  if(da&&k)return stamm(u);
  return`<button class="bl-zeile${k?'':' fremd'}${u.zerfallen?' leer':''}${da?' an':''}" data-bl-wahl="${s}" aria-expanded="${da}">${bild(s)}<span>${nm(s)}</span>${u.zerfallen?`<em>${t('v5.staemme.blatt.zerfallen')}</em>`:k?lage(u):`<em>${B('fremd')}</em>`}</button>`};
 const unser=X.von('clan'),andere=v.buende.filter(b=>b!==unser),frei=U.filter(s=>!X.von(s.id)).sort((a,b)=>X.kennt(b.id)-X.kennt(a.id)||Math.abs(b.bez)-Math.abs(a.bez)).map(s=>s.id);
 const kopf=(titel,f)=>`<h3 class="bl-bund" style="--f:${f}">${titel}</h3>`;
 let oben='';
 if(E&&R.darf(v,'buendnis'))oben+=`<div class="bl-zugwahl"><p>${imSatz(t,'v5.staemme.bund.laedt',E.von)}</p><div class="bl-knoepfe">${knopf(B('ja'),'data-bl-bund="ja"',an)}${knopf(B('nein'),'data-bl-bund="nein"',an)}</div></div>`;
 if(H){const weg=v.zuege.find(z=>z.von==='clan'&&z.hilfe),std=Math.max(1,Math.round(H.um-St.jetzt)),g=X.hilfeGrund([]);
  let tun=weg?`<p class="gut">${B('unterwegs')}</p>`:g==='rang'||g==='vorbei'?'':!X.rechtzeitig()?`<p class="bl-leise">${B('spaet')}</p>`:'';
  if(!tun&&!g&&an)if(Q?.hilfe){const K=St.kaempfer('clan',50),max=R.zugGroesse(v);
    tun=`<p>${T('zug.wer',Q.ids.size,max)}</p><div class="bl-chips">${K.map(d=>{const will=d.zu>=TAL.willig,ja=Q.ids.has(d.id);return`<button class="bl-chip ${ja?'an':''}" data-bl-mit="${d.id}" aria-pressed="${ja}" ${will&&(ja||Q.ids.size<max)?'':'disabled'}>${ja?'✓ ':''}${Lb.name(d.id)}${will?'':` <small>${T('zug.will')}</small>`}</button>`}).join('')||`<p class="bl-leise">${T('zug.niemand')}</p>`}</div><div class="bl-knoepfe">${knopf(B('schicke'),'data-bl-bund="los"',Q.ids.size>0)}${knopf(T('zug.nein'),'data-bl-bund="doch"')}</div>`}
   else tun=`<div class="bl-knoepfe">${knopf(bild('schild')+B('schicke'),'data-bl-bund="hilfe"',true,'bl-mit')}</div>`;
  oben+=`<div class="bl-zugwahl"><p>${gross(B('hilfe',t('v5.staemme.die.'+H.von),t('v5.staemme.die.'+H.gegen),std))}</p>${tun}</div>`}
 let li='';
 if(unser)li+=kopf(B('unser'),bundFarbe(unser))+X.mit('clan').map(zeile).join('')+(an&&X.darfGehen()?`<p class="bl-geh">${geh?`<span class="boese">${B('sicher')}</span> `:''}<button data-bl-bund="geh">${B('geh')}</button>${geh?` <button data-bl-bund="bleib">${T('zug.nein')}</button>`:''}</p>`:'');
 for(const b of andere)li+=kopf(b.mit.map(nm).join(' · '),bundFarbe(b))+b.mit.map(zeile).join('');
 // Wen man nur vom Hoerensagen kennt, steht in einer Zeile beisammen
 const naeher=frei.filter(s=>X.kennt(s)),ferne=frei.filter(s=>!X.kennt(s));
 if(naeher.length)li+=(v.buende.length?kopf(B('frei'),'#8d7a5c'):'')+naeher.map(zeile).join('');
 if(ferne.length)li+=kopf(B('fremd'),'#5e5140')+`<p class="bl-ferne">${ferne.map(s=>`<span>${bild(s)}${nm(s)}</span>`).join('')}</p>`;
 // Neuigkeiten: was uns angeht zuerst, vom Rest nur das Neueste
 const nah=v.kunde.filter(e=>e.art!=='').slice(-5),fern=v.kunde.filter(e=>e.art===''&&!nah.includes(e)).slice(-3),K=[...nah,...fern].sort((a,b)=>b.n-a.n);
 const zuege=v.zuege.filter(z=>z.zu!=='sammeln'&&!z.spieler&&(z.von==='clan'||z.horn||St.verbuendet(z.von)||St.verbuendet(z.ziel))).map(z=>({z,o:St.zugOrt(z)})).filter(q=>q.o).map(({z,o})=>{const[zx,zz]=ORTE[z.zu==='heim'?z.von:z.ziel];return{von:z.von,x:o.x,z:o.z,zx,zz}});
 const karte=weitkarte({W,titel:B('karte'),bekannt:landkarte.bekannt,zuege,wahl:X.kennt(wahl)?wahl:null,ich:an?{x:p.x,z:p.z,yaw:J.yaw}:null,
  lager:['clan',...U.map(s=>s.id)].map(s=>({id:s,name:s==='clan'?T('karte.wir'):nm(s),kennt:s==='clan'||X.kennt(s),zerfallen:s!=='clan'&&U_(s).zerfallen})),
  buende:v.buende.map(b=>({kopf:b.mit.includes('clan')?'clan':b.kopf,mit:b.mit,f:b.mit.includes('clan')?FARBE.clan:FARBE[b.kopf]})),
  linien:St.linien().filter(l=>l.lage!=='bund'&&l.lage!=='kuehl'&&(l.a==='clan'||l.a===wahl||l.b===wahl)&&(l.a==='clan'||X.kennt(l.a))&&X.kennt(l.b)&&(l.a===wahl||l.b===wahl||l.lage!=='feind'))});
 const legende=['krieg','feind','frieden','bund'].map(l=>`<span class="bl-l-${l}"><i></i>${t('v5.staemme.lage.'+l)}</span>`).join('');
 el.innerHTML=`${leiste('staemme')}<div class="bl-tal"><div class="bl-links"><div class="bl-haut">${karte}</div><div class="bl-legende">${legende}</div></div><div class="bl-rechts bl-weit">${oben}${li}${F.ctx.Hd?.zeile()||''}<h3>${B('kunde')}</h3>${K.length?`<ul class="bl-kunde">${K.map(e=>`<li><small>${T('tag',e.tag)}</small><span>${kundeText(e,t,v,F.ctx.name)}</span></li>`).join('')}</ul>`:`<p class="bl-leise">${t('v5.staemme.blatt.keine')}</p>`}</div></div>`;
 el.querySelector('.bl-karte').addEventListener('click',e=>{const s=e.target.closest('[data-bl-stamm]');if(s)waehle(F,s.dataset.blStamm)});
 const K_=el.querySelector('.bl-karte');new ResizeObserver(()=>{const k=K_.getScreenCTM()?.a;if(k>0){K_.style.setProperty('--fs',(12/k).toFixed(1)+'px');K_.style.setProperty('--fk',(11/k).toFixed(1)+'px')}}).observe(K_);
 return t('v5.staemme.blatt.titel')}
// Satzanfaenge gross: Der Name eines Stamms steht in den Bausteinen klein („die Raben“)
const gross=s=>s.replace(/(^|[.!?] )(\p{Ll})/gu,(_,a,b)=>a+b.toUpperCase());
function waehle(F,s){if(!F.ctx.St.buende.kennt(s))return;wahl=s;geh=false;if(F.zug&&!F.zug.hilfe&&F.zug.ziel!==s)F.zug=null;F.ctx.S.ton.spiel('klick',.4);F.ctx.zeige('staemme');(document.querySelector('#bl-s-'+s)||document.querySelector(`[data-bl-wahl="${s}"]`))?.scrollIntoView({block:'nearest'})}
export const klickStamm=(F,b)=>{
 const d=b.dataset,{St,S}=F.ctx,X=St.buende;if(!X)return false;
 if(d.blWahl){waehle(F,d.blWahl);return true}
 if(!d.blBund)return false;
 const ton=(n,l=.5)=>S.ton.spiel(n,l),fest=()=>{F.ctx.sichern();F.ctx.Lb.G.ziel?.()};
 switch(d.blBund){
  case'ja':{const r=X.grund('clan',F.v.einladung?.von);if(X.nimmAn())ton('trommel_bund',.6);else if(r)F.ctx.meldung(t('v5.staemme.grund.'+(r==='voll'?'bundVoll':r)),'');fest();break}
  case'nein':X.lehnAb();ton('klick',.4);fest();break;
  case'geh':if(geh){geh=false;if(X.verlasse()){ton('klick',.4);fest()}}else{geh=true;ton('klick',.4)}break;
  case'bleib':geh=false;ton('klick',.4);break;
  case'hilfe':F.zug={hilfe:1,ziel:null,ids:new Set};ton('klick',.4);break;
  case'doch':F.zug=null;ton('klick',.4);break;
  case'los':{const z=X.schicke([...F.zug.ids]);F.zug=null;if(z){ton('horn_fest',.7);F.ctx.meldung(B('unterwegs'),'gut');fest()}}}
 F.ctx.zeige('staemme');return true};
