// Blatt „Aussehen“ (V8): links die Wahl in Reitern, daneben die lebende Figur (gestalt.js stellt sie vor die Kamera).
// Jede Wahl gilt sofort und steht in v5.ich. Farben (V13): ein Reiter fuer alle Kleidungsteile, oben das Teil, darunter die Tafel
import {WAHL,anzahl,ich,wechsle,clanWahl} from './gestalt.js';import {EIGEN,TRACHTEN,GRUND} from './tracht.js';import {offen,rangAb,rangName,passe} from './freischalt.js';
let C=null,G=null,reiter=0,zieht=null,teil='weste';
const KLANG={schmuck:'schmuck',kette:'schmuck',...Object.fromEntries(['tracht','weste','leder','hose','schuh','pelz','muster','schnitt','kopf','zufall'].map(k=>[k,'tracht_an']))};
const tx=(k,...a)=>C.t('v8.ich.'+k,...a);
const REITER=[['koerper',['gestalt','gross','statur','haut','narbe']],['kopf',['gesicht','auge','haar','laenge','bart','mal','malfarbe']],['kleid',['tracht','kopf','schnitt','muster','kette','schmuck']],['farben',[]]];
const TEILE=['weste','leder','hose','schuh','pelz','musterfarbe'];
// Farbfelder: Grundfarbe (linear), mit der die Wahl malgenommen wird; [1,1,1]: die Wahl ist selbst eine Farbe
const FARBE={haut:[.50,.29,.20],auge:[1,1,1],haar:[1.6,1.6,1.6],malfarbe:[1,1,1],...GRUND};
const srgb=x=>Math.round(255*Math.min(1,Math.pow(Math.max(0,x),1/2.2))),css=(k,w)=>`rgb(${(w||(k==='haar'?[.042,.023,.0144]:[.11,.055,.025])).map((x,i)=>srgb(x*FARBE[k][i])).join(' ')})`;
// ohne eigene Farbe (null) haben Hose und Schuhe die des Hemds
const farbe=(k,i,a)=>css(k,WAHL[k][i]||(k==='hose'||k==='schuh'?WAHL.leder[a.leder]:null));
// was gerade nichts bewirkt, steht nicht da
const eigen=(a,k)=>EIGEN[TRACHTEN[a.tracht]]?.includes(k),fest=a=>/winter|sommer|eis/.test(TRACHTEN[a.tracht]);
const zeigt=(k,a)=>k==='bart'?a.gestalt===1:k==='laenge'?!a.kopf:k==='malfarbe'?a.mal>0:k==='musterfarbe'?a.muster>0||a.tracht>1:k==='schnitt'?!fest(a):k==='kette'||k==='schmuck'?!eigen(a,k):true;
const SCHIEBER={gross:1,statur:1};
// noch nicht freigeschaltet (V16): blass, antippen nennt den Rang
const zu=(k,i)=>offen(k,i)?'':` data-zu="${rangAb(k,i)}" title="${C.t('v16.frei.ab',rangName(rangAb(k,i)))}"`;
const zeile=(k,a)=>{const n=anzahl(k),F=FARBE[k],N=F||/gesicht/.test(k)?null:tx('w.'+k);
 if(SCHIEBER[k])return`<label class="ic-z"><b>${tx('f.'+k)}</b><div class="ic-s"><input type="range" data-ichr="${k}" min="0" max="${n-1}" step="1" value="${a[k]}"><output>${N[a[k]]}</output></div></label>`;
 return`<div class="ic-z" role="group" aria-label="${tx('f.'+k)}"><b>${tx('f.'+k)}</b><div>${Array.from({length:n},(_,i)=>`<button data-ich="${k}:${i}" aria-pressed="${a[k]===i}"${zu(k,i)} class="${F?'ic-f':''}" ${F?`style="--f:${farbe(k,i,a)}" aria-label="${tx('f.'+k)} ${i+1}"`:''}>${F?'':N?N[i]:i+1}</button>`).join('')}</div></div>`};
const farben=a=>{const L=TEILE.filter(k=>zeigt(k,a));if(!L.includes(teil))teil='weste';const an=!!C.v5().clanfarbe;
 return`<div class="ic-z" role="group" aria-label="${tx('f.teil')}"><b>${tx('f.teil')}</b><div>${L.map(k=>`<button class="ic-t" data-ich="teil:${k}" aria-pressed="${teil===k}"><i style="--f:${farbe(k,a[k],a)}"></i>${tx('t.'+k)}</button>`).join('')}</div></div>`
 +`<div class="ic-z" role="group" aria-label="${tx('f.farbe')}"><b>${tx('f.farbe')}</b><div class="ic-tafel">${WAHL[teil].map((_,i)=>`<button class="ic-f" data-ich="${teil}:${i}" aria-pressed="${a[teil]===i}"${zu(teil,i)} style="--f:${farbe(teil,i,a)}" aria-label="${tx('t.'+teil)} ${i+1}"></button>`).join('')}</div></div>`
 +(C.S.gast?'':`<div class="ic-z" role="group" aria-label="${tx('f.clan')}"><b>${tx('f.clan')}</b><div>${tx('w.clan').map((n,i)=>`<button data-ich="clan:${i}" aria-pressed="${an===!!i}">${n}</button>`).join('')}</div></div>`)};
export const ichblatt={
 bereit(ctx,g){C=ctx;G=g;
  // Ziehen neben der Tafel dreht die Figur
  addEventListener('pointerdown',e=>{if(document.body.dataset.blatt==='aussehen'&&!e.target.closest?.('button,input,.ic'))zieht={x:e.clientX,id:e.pointerId}});
  addEventListener('pointermove',e=>{if(zieht?.id===e.pointerId&&G.vorschau){G.vorschau.soll+=(e.clientX-zieht.x)*.009;zieht.x=e.clientX}});
  addEventListener('input',e=>{const k=e.target.dataset?.ichr;if(!k)return;const a=ich();a[k]=+e.target.value;C.v5().ich=a;e.target.parentElement.querySelector('output').textContent=tx('w.'+k)[a[k]];G.frisch();C.sichere?.()});
  for(const n of['pointerup','pointercancel'])addEventListener(n,()=>zieht=null)},
 zeichne(el){
  const a=ich(),[name,L]=REITER[reiter];
  el.innerHTML=`<div class="ic"><div class="ic-reiter" role="tablist">${REITER.map(([n],i)=>`<button role="tab" data-ich="reiter:${i}" aria-selected="${i===reiter}">${tx('r.'+n)}</button>`).join('')}</div><div class="ic-felder">${name==='farben'?farben(a):L.filter(k=>zeigt(k,a)).map(k=>zeile(k,a)).join('')}</div><div class="ic-fuss"><button data-ich="dreh:-1" aria-label="${tx('links')}">↺</button><button data-ich="dreh:1" aria-label="${tx('rechts')}">↻</button><button data-ich="zufall:0">${tx('zufall')}</button></div></div>`;
  if(G.vorschau)G.vorschau.nah=reiter===1?1:0;return tx('titel')},
 klick(b){
  const d=b.dataset.ich;if(!d)return false;const[k,x]=d.split(':'),i=+x,v=C.v5(),S=C.S;
  if(b.dataset.zu){S.ton.spiel('klick',.25);C.meldung(C.t('v16.frei.gesperrt',rangName(+b.dataset.zu)),'',3500);return true}
  if(k==='dreh'){if(G.vorschau)G.vorschau.soll+=i*.8;S.ton.spiel('klick',.3);return true}
  if(k==='reiter')reiter=i;
  else if(k==='teil')teil=x;
  else if(k==='clan'){if(i)v.clanfarbe=clanWahl(ich());else delete v.clanfarbe;G.clan();C.sichere?.()}
  else{
   const a=ich();
   if(k==='zufall'){for(const q in a)if(q!=='gestalt'){const L=Array.from({length:anzahl(q)},(_,i)=>i).filter(i=>offen(q,i));a[q]=L[Math.random()*L.length|0]??0}if(Math.random()<.6)a.mal=0;if(Math.random()<.5)a.narbe=0;if(Math.random()<.6)a.muster=0;if(Math.random()<.5)a.schmuck=0;if(Math.random()<.35)a.tracht=0;if(Math.random()<.5)a.hose=a.schuh=0;v.ich=a}
   else{if(a[k]===i)return true;if(k==='tracht')passe(wechsle(a,i));else a[k]=i;v.ich=a}
   if(v.clanfarbe&&!S.gast){v.clanfarbe=clanWahl(a);G.clan()}
   G.frisch();C.sichere?.()}
  S.ton.spiel(KLANG[k]||'klick',KLANG[k]?.7:.4);const el=document.querySelector('#aussehen .inhalt'),roll=el.querySelector('.ic-felder')?.scrollTop||0;this.zeichne(el);el.querySelector('.ic-felder').scrollTop=k==='reiter'?0:roll;el.querySelector(`[data-ich="${d}"]`)?.focus({preventScroll:true});return true}};
