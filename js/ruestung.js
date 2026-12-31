// Ruestung und Verletzungen des Spielers, Ruestung der Begleiter, Hinweise zur dicken Haut.
// Stand v5.ruest={hab:{'rumpf.leder':.8},an:{rumpf:'leder'},trupp:0}, v5.wunden={blut,bein,arm} je 0..1
import {T} from './kern.js';import {V5} from './anschluss.js';import {Z} from './zeichen.js';
import {PLATZ,STOFF,DAUER,KOSTEN,TRUPP,WARM,LAST,KLAPPER,artVon,platzVon,flickpreis,haelt,dickhaeuter} from './haut.js';
import {ruestSchmuck,schienenForm} from './schmuck.js';import {Form,teil} from './form.js';
const kl=T.MathUtils.clamp,$=s=>document.querySelector(s),tx=(k,...a)=>C.t('v7.ruest.'+k,...a);
let C=null,el=null,schT='',bT=0;
const LEER=()=>({hab:{},an:{},trupp:0});
const R=()=>{const v=C.v5();return v.ruest??=LEER()},W_=()=>{const v=C.v5();return v.wunden??={blut:0,bein:0,arm:0}};
const wuerfel=art=>{const q=Math.random();return art==='biss'?q<.50?'Bein':q<.68?'Arm':q<.90?'Brust':'Kopf':q<.42?'Brust':q<.62?'Arm':q<.82?'Bein':'Kopf'};
export const ruestung={name:'ruestung',
 bereit(ctx){C=ctx;const J=C.J;
  J.panzer=(n,art,von)=>this.treffer(n,art,von);
  el=document.createElement('div');el.className='ru-zeile';$('#koerper').prepend(el)},
 auf(){this.werte();schT=''},
 // was von einem Treffer durchkommt; merkt sich die Stelle fuer die Verletzung
 treffer(n,art){
  const J=C.J,a=artVon(art);J.trZ=J.trZone||(a?wuerfel(a):/falle|sturz/.test(art)?'Bein':null);J.trZone=null;
  if(!a)return n;
  const r=R(),p=platzVon(J.trZ),s=r.an[p];if(!s)return n;
  const id=p+'.'+s,h=r.hab[id]??0,e=haelt(s,h,n,a);if(!e.ab)return n;
  r.hab[id]=Math.max(0,h-e.ab*(s==='knochen'&&a==='hieb'?1.5:1)/DAUER[s]);
  C.S.ton.spiel(s==='knochen'?'treffer_knochen':'treffer_holz',.55,undefined,s==='knochen'?1.1:.7);
  if(r.hab[id]<=0){delete r.hab[id];delete r.an[p];C.meldung(tx('kaputt',tx(`name.${p}.${s}`)),'boese',4200);C.S.ton.spiel('schaft_bricht',.9);this.werte()}
  else if(h>=.25&&r.hab[id]<.25)C.meldung(tx('bruechig',tx(`name.${p}.${s}`)),'boese',3600);
  return e.n},
 hoert:{
  // n: angekommener Schaden
  verletzt(e){
   if(!C.jagd()?.d.frei||!(C.J.leben>0))return;const w=W_(),J=C.J,z=J.trZ,a=artVon(e.art),n=e.n;
   if(!a&&!/sturz|falle/.test(e.art))return;
   const neu=(k,x,text)=>{const alt=w[k];w[k]=kl(alt+x,0,1);if(alt<.12&&w[k]>=.12)C.meldung(tx(text),'boese',4600)};
   if(a&&a!=='hieb'&&n>9)neu('blut',(n-4)/70,'blutest');
   if((z==='Bein'||/sturz|falle/.test(e.art))&&n>7)neu('bein',n/58,'beinWund');
   if(z==='Arm'&&n>7)neu('arm',n/58,'armWund');
   if(w.blut>.12||w.bein>.12||w.arm>.12)C.tipp('v7wunde',tx('tippWunde'),{gilt:()=>{const w=W_();return w.blut+w.bein+w.arm>.1},eilt:true});},
  treffer(e){if(e.ich&&e.waffe==='pfeil'&&dickhaeuter(e.w.art))C.tipp('v7haut',tx('tippHaut'),{gilt:()=>true,eilt:true})}},
 schritt(dt){
  const J=C.J,w=W_();if(J.leben<=0)return;
  if(w.blut>0){
   // Bewegung haelt die Wunde offen; bis auf ein Achtel des Lebens, daran allein stirbt niemand
   const rege=kl(J.tempo/5,0,1);w.blut=Math.max(0,w.blut-dt/(95+90*rege));J.ruhe=0;
   const rest=J.maxLeben*.13;if(J.leben>rest)J.leben=Math.max(rest,J.leben-dt*2.1*w.blut*(.6+.6*rege));
   if((bT-=dt*(.5+w.blut*2))<0&&!J.schw&&C.S.blutAn!==false){bT=1.2;C.S.Sp.neu(0,J.p.x+(Math.random()-.5)*.4,J.p.z+(Math.random()-.5)*.4,Math.random()*6,.05+.07*w.blut)}}
  J.beinW=w.bein;J.armW=w.arm},
 // Beine und Arme heilen mit der Zeit, im Schlaf schneller
 zeit(h,sprung){const w=W_(),k=sprung?.16:.055;for(const x of['bein','arm'])w[x]=Math.max(0,w[x]-h*k);if(sprung)w.blut=w.gift=0;C.J.beinW=w.bein;C.J.armW=w.arm},
 // Salbe, Verband und Heilkundige
 heile(ganz){const w=W_();w.blut=0;w.gift=0;if(ganz){w.bein=w.arm=0}C.J.beinW=w.bein;C.J.armW=w.arm;schT=''},
 verbinde(){const w=W_(),D=C.D;/* Gift (gifttiere.js) */if(w.gift>.05&&D.hab('kraut')>0){D.gib('kraut',-1);w.gift=0;w.blut=0;this.schritt(0);C.S.ton.spiel('schaben',.6);C.meldung(C.t('v15.gift.geheilt'),'gut');return true}if(w.blut<.05)return false;
  const k=D.hab('kraut')>0?'kraut':D.hab('fell')>0?'fell':null;if(!k)return false;
  D.gib(k,-1);w.blut=0;w.bein*=.7;w.arm*=.7;this.schritt(0);C.S.ton.spiel('schaben',.6);C.meldung(tx(k==='kraut'?'verbandKraut':'verbandFell'),'gut');return true},
 get wunden(){return W_()},get stand(){return R()},
 // ---------- Werte ----------
 // nach ausruesten(): Laerm und Gewicht
 werte(){if(!C)return;const J=C.J,r=R();let l=1,g=1;for(const p in r.an){l+=KLAPPER[r.an[p]];g-=LAST[r.an[p]]}J.werte.leise*=l/(J.werte.ruL||1);J.werte.ruL=l;J.werte.geh=g;J.haelter?.(r.an.glieder||null);this.arme()},
 get warm(){const r=R();let w=(C.st.kauf.mantel?.18:0)+(C.st.kauf.schuhe?.05:0);for(const p in r.an)w+=WARM[r.an[p]][p];return Math.min(.75,w)},
 get trupp(){return TRUPP[R().trupp]?.halt||0},
 // Armschienen in der Ich-Ansicht
 arme(){const J=C.J,s=R().an.glieder||null;if(this.sch===s)return;this.sch=s;
  for(const h of[J.hL,J.hR,J.hS,J.hF,J.hWR,J.hWL]){if(!h?.arm)continue;if(h.schiene){h.schiene.parent?.remove(h.schiene);h.schiene=null}
   if(s){const g=(h.schienen??={})[s]??=schienenForm(s,h).geo();const m=h.schiene=teil(g,J.mat,0,1);h.arm.add(m)}}},
 // Panzer an den Koerper eines Begleiters
 kleide(P,weg){if(!C)return;const s=weg?null:[null,'leder','knochen'][R().trupp];ruestSchmuck(P.t,s,C.S.mat)},
 // ---------- Werkstatt ----------
 werkstatt(){
  const b=$('#werkstatt');let q=b.querySelector('.ru-teil');if(!q){q=document.createElement('div');q.className='ru-teil';b.append(q)}
  const r=R(),D=C.D,preis=k=>Object.entries(k).map(([a,n])=>`<b class="${D.hab(a)>=n?'':'fehlt'}">${n}${Z[a]}</b>`).join('');
  const proz=x=>C.t('prozent',Math.round(x*100));
  const knopf=(id,i,titel,text,rechts,an,aus)=>`<button class="ware ru-ware ${an?'hat an':''}" data-ruest="${id}" ${aus?'disabled':''}>${Z[i]}<span><strong>${titel}</strong><small>${text}</small></span><span class="preis">${rechts}</span></button>`;
  let h=`<h3>${tx('titel')}</h3><p class="ru-text">${tx('text')}</p>`;
  for(const p of PLATZ){h+=`<h4>${tx('platz.'+p)}</h4><div class="waren">`;
   for(const s of STOFF){const id=p+'.'+s,x=r.hab[id],hat=x!==undefined,an=r.an[p]===s;
    if(!hat)h+=knopf('bau.'+id,'ru_'+p,tx('name.'+id),tx('stoff.'+s),preis(KOSTEN[p][s]),0,!D.kann(KOSTEN[p][s]));
    else{const f=flickpreis(p,s,x),heil=x>.98;
     h+=`<div class="ru-paar">${knopf('an.'+id,'ru_'+p,tx('name.'+id),tx('haltbar',proz(x)),tx(an?'ab':'an'),an,0)}${heil?'':`<button class="ru-flick" data-ruest="flick.${id}" ${D.kann(f)?'':'disabled'}>${tx('flicken')} ${preis(f)}</button>`}</div>`}}
   h+='</div>'}
  h+=`<h4>${tx('trupp')}</h4><div class="waren">`;
  for(const n of[1,2])h+=knopf('trupp.'+n,'schild',tx('truppName.'+n),tx('truppText',proz(TRUPP[n].halt)),r.trupp>=n?C.t('gefertigt'):preis(TRUPP[n].k),r.trupp>=n,r.trupp>=n||!D.kann(TRUPP[n].k));
  q.innerHTML=h+'</div>'},
 klick(b){
  const id=b.dataset.ruest;if(!id)return false;const[tu,p,s]=id.split('.'),r=R(),D=C.D,x=p+'.'+s;let ton='fund';
  if(tu==='bau'){if(r.hab[x]!==undefined||!D.zahle(KOSTEN[p][s]))return true;r.hab[x]=1;r.an[p]=s}
  else if(tu==='an'){if(r.hab[x]===undefined)return true;if(r.an[p]===s)delete r.an[p];else r.an[p]=s;ton='klick'}
  else if(tu==='flick'){if(r.hab[x]===undefined||!D.zahle(flickpreis(p,s,r.hab[x])))return true;r.hab[x]=1;ton='schaben'}
  else if(tu==='trupp'){const n=+p;if(r.trupp>=n||!D.zahle(TRUPP[n].k))return true;r.trupp=n;for(const P of C.S.Si.L)if(P.folge)this.kleide(P)}
  C.S.ton.spiel(ton,.7);this.werte();schT='';C.sichern();
  const v=$('#werkstatt .vorrat'),roll=$('#werkstatt').scrollTop;this.neuVorrat?.(v);this.werkstatt();$('#werkstatt').scrollTop=roll;
  ($(`#werkstatt [data-ruest="an.${x}"]`)||$(`#werkstatt [data-ruest="${id}"]`))?.focus({preventScroll:true});return true},
 // ---------- Anzeige ----------
 selten(){
  const r=R(),w=W_(),L=[];
  for(const p of PLATZ){const s=r.an[p];if(s){const h=r.hab[p+'.'+s]||0;L.push(`<span class="ru-st${h<.25?' boese':''}">${Z['ru_'+p]}<i><u style="width:${Math.round(h*100)}%"></u></i></span>`)}}
  for(const k of['blut','bein','arm','gift'])if(w[k]>.05)L.push(`<span class="ru-w" title="${tx('wunde.'+k)}">${Z['w_'+k]}<i><u style="width:${Math.round(w[k]*100)}%"></u></i></span>`);
  const h=L.join('');if(h!==schT){schT=h;el.innerHTML=h}}};
