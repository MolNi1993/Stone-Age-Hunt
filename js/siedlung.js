// Siedlungen im Spiel: alte Lagerplaetze einnehmen und gegen Angriffe halten, eigene und fremde Siedlungen mit ihren Leuten.
// Gerechnet wird in gebiet.js. Dieser Teil baut die Lager, holt die Leute auf die Buehne, solange man nah ist, und zeigt, was zu tun ist.
// ctx.Sl: auftritt(g,r,i) und zurueck(o) fuer krieger.js
import {T} from './kern.js';import {drinnen,WEIT} from './modus.js';import {TAFEL} from './stammtafel.js';
import {Gebiete,GEB,PLAETZE_} from './gebiet.js';
import {ORTE,STAEMME,STUNDE,TAL} from './staemme.js';
import {RAENGE} from './rang.js';
import {baueFremdlager,bauePlatz} from './fremdlager.js';
import {Fremdleute,Stammlager} from './fremdleute.js';
import {istErwachsen,stufe} from './personen.js';
import {gemeint} from './sippe.js';
import {Z} from './zeichen.js';import {leiste} from './blaetter5.js';
const REICHT=260,SICHT=330,FARBE=Object.fromEntries(Object.entries(TAFEL).map(([s,x])=>[s,x.schild]));
const weit=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),$=s=>document.querySelector(s);
const uhr=s=>`${Math.floor(Math.max(0,s)/60)}:${String(Math.floor(Math.max(0,s)%60)).padStart(2,'0')}`;
let C=null,Ge=null;
const tx=(k,...a)=>C.t('v7.siedlung.'+k,...a),ort=id=>tx('ort.'+id),die=s=>C.t('v5.staemme.die.'+s),gross=s=>s.charAt(0).toUpperCase()+s.slice(1);
const ware=k=>`${Z[k]||''}`,ding=a=>/^(fleisch|fell|knochen)$/.test(a)?C.t(a):C.t('ding.'+a),preis=k=>Object.entries(k).map(([a,n])=>`${n} ${ware(a)}`).join(' '),liste=k=>Object.entries(k).map(([a,n])=>`${ding(a)} ${n}`).join(', ');

export const siedlung={name:'siedlung',suchRang:32,L:{},P:{},nah:null,takt:0,planT:0,belegT:0,sofort:2,band:null,ab_:0,
 get Ge(){return Ge},
 bereit(ctx){C=ctx;ctx.Sl=this;
  const L=this.leute=new Fremdleute(ctx.S);
  L.beiTreffer=(P,n,von)=>this.getroffen(P,von);
  L.beiTod=(P,von)=>{const wer=von===C.J?'du':von?.d?.id||von?.art||null;C.S.ton.spiel('nieder_'+P.d.w,.9,P.p);C.St.tod(P.d.id,von&&von!==C.J&&!von.d?'tier':'kampf',wer)};
  L.ungesehen=p=>this.ungesehen(p);
  const b=this.band=document.createElement('div');b.className='fr-band si-band';b.hidden=true;b.innerHTML='<i class="fr-zeichen"></i><span></span><div class="strich"><i></i></div>';$('#hud').append(b);
  this.rechnung()},
 rechnung(){if(C.St&&C.St.gebiete?.St!==C.St){Ge=C.St.gebiete=new Gebiete(C.St);Ge.mit=()=>C.Kr?.begleitung?.()||[];Ge.grad=()=>Math.min(2,Math.max(0,Math.round(C.ein?.grad??1)));Ge.nah=p=>!!C.jagd?.()?.d.frei&&(!drinnen(C.J.p)&&weit(C.J.p,p)<170||!!C.S.gaeste?.some(H=>!H.tot&&weit(H.p,p)<170))}},
 auf(){this.rechnung();this.sofort=2;this.takt=this.planT=this.belegT=0;this.nah=null;for(const p of PLAETZE_)this.stelle(p)},
 ab(){for(const P of[...this.leute.M.values()])this.leute.weg(P);this.leere();for(const id in this.L){this.L[id].weg();delete this.L[id]}for(const id in this.P){this.P[id].weg();delete this.P[id]}C.S.W.plaetze=C.S.W.plaetze.filter(p=>!p.siedlung);this.band.hidden=true},
 leere(){this.leute?.leer();this.nah=null},
 // ---------- Lager und Plaetze ----------
 // Stand eines Platzes: leer, mit Zeichen oder besiedelt
 stelle(p){const h=Ge.herr(p.id),W=C.S.W,L=this.L[p.id];
  if(L&&L.stil!==h){if(this.nah?.id===p.id){for(const P of[...this.nah.menschen.values()])this.leute.weg(P);this.nah=null}L.weg();delete this.L[p.id];W.plaetze=W.plaetze.filter(q=>q.siedlung!==p.id)}
  if(h&&!this.L[p.id]){this.fort(p.id);const N=this.L[p.id]=baueFremdlager(C.S,p.id,{ort:p,stil:h});N.siedlung=p.id;N.heim=null;W.plaetze=[...W.plaetze,{id:p.id,siedlung:p.id,stamm:h,x:p.x,z:p.z,h:W.hoehe(p.x,p.z),frei:24,weit:24,tor:p.tor}]}},
 fort(id){this.P[id]?.weg();delete this.P[id]},
 // freie Plaetze stehen nur in der Naehe
 platz(p){const da=this.P[p.id],z=Ge.s.nahme?.id===p.id,d=weit(C.S.K.C.position,p);if(this.L[p.id]||d>SICHT+30){if(da)this.fort(p.id);return}
  if(d<SICHT&&(!da||da.z!==z)){this.fort(p.id);const q=this.P[p.id]=bauePlatz(C.S,p,z);q.z=z}},
 heim(id){const L=this.L[id];if(!L)return null;if(!L.heim){const H=L.heim=new Stammlager(C.S,L);H.grenzen(C.S.W.gross?.von(id)||null);if(L.stil==='clan'){H.wahl=(P,l)=>this.wahlDort(P,l);H.gruss=()=>{const g=tx('sag.gruss');return g[Math.random()*g.length|0]}}}return L.heim},
 // ---------- je Bild ----------
 bild(dt){const an=!!C.S.Uhr.an&&!drinnen(C.S.K.C.position);for(const id in this.L)this.L[id].schritt(dt,an);for(const id in this.P)this.P[id].G.visible=an;this.zeigBand()},
 schritt(dt,echt){const{J,S}=C;
  this.leute.schritt(dt);this.sofort-=dt;
  if((this.takt-=dt)<=0){this.takt=.25;this.viertel()}
  if(this.nah&&(this.belegT-=dt)<=0){this.belegT=this.sofort>0?0:.12;this.leute.belege(this.nah,this.nah.leute,this.d,this.sofort>0)}
  const n=Ge.s.nahme;if(!n)return;
  const p=Ge.ort(n.id),e=Ge.halte(echt??dt,J.an&&J.leben>0&&!drinnen(J.p)&&weit(J.p,p)<GEB.kreis);
  if(e)this.ereignis(e,p)},
 ereignis(e,p){const{S,J}=C;
  if(e==='welle'){const k=Ge.welle();if(k)C.meldung(gross(tx('welle.leute',die(k.a))),'boese',6000);else this.tiere(p)}
  else if(e==='weg')C.meldung(tx('weg'),'boese');
  else if(e==='verloren'){C.karte(tx('karte.verloren')[0],tx('karte.verloren')[1],6000);this.fort(p.id);C.sichern()}
  else if(e==='gewonnen'){this.stelle(p);C.karte(ort(p.id),tx('karte.neu'),7500);S.ton.spiel('erfolg',.8,J.p);C.D.ep(120);C.sichern()}},
 // Ohne Feinde lockt das Feuer Raubtiere an
 tiere(p){if(C.S.mitglied)return;const{S}=C,W=S.W,n=Math.max(0,Ge.s.nahme.welle-1),art=n===2?'loewe':'wolf',zahl=art==='loewe'?1+(C.ein.grad>1?1:0):2+(n>0)+(n>2);
  for(let i=0;i<16;i++){const a=Math.random()*6.283,x=p.x+Math.sin(a)*72,z=p.z+Math.cos(a)*72;if(W.hw(x,z)<.4||!W.drin(x,z)||i<12&&!this.ungesehen({x,z}))continue;
   if(S.gast){S.mitTier?.hetz(art,zahl,x,z);S.ton.tier(art,art==='wolf'?'heul':'bruell',new T.Vector3(x,W.hoehe(x,z),z));break}
   const h=S.herde(art,zahl,x,z,{weit:1});h.jagd=1;for(const w of h.L){w.alarm=1.2;w.sinnT=0}S.ton.tier(art,art==='wolf'?'heul':'bruell',h.L[0].p);break}
  C.meldung(tx('welle.tiere'),'boese',6000)},
 viertel(){const{S,St}=C,p=S.K.C.position,innen=drinnen(C.J.p);
  for(const q of PLAETZE_){this.platz(q);if(!innen&&!Ge.herr(q.id)&&!Ge.s.nahme&&weit(q,C.J.p)<34&&!Ge.grund(q.id))C.tipp('v7ort',tx('tippOrt'),{gilt:()=>weit(q,C.J.p)<60})}
  let b=null,d=1e9;for(const id in this.L){const e=weit(this.L[id],C.J.p);if(e<d){d=e;b=id}}
  if(!b||d>REICHT||innen){if(this.nah){this.leute.belege(this.nah,[],1e9);this.nah=null}return}
  const H=this.heim(b);if(!H.bereit())return;
  if(this.nah&&this.nah!==H)this.leute.belege(this.nah,[],1e9);
  this.nah=H;this.d=d;const kampf=St.imKampf();
  H.leute=Ge.leute(b).filter(d=>stufe(d)!=='saeugling'&&d.nieder==null&&(!kampf.has(d.id)||this.leute.von(d.id)));
  if((this.planT-=.25)<=0){this.planT=1.5;const U=S.Uhr,k=C.v5().kaempfe.some(k=>k.gebiet===b);
   this.leute.plane(H,{leute:H.leute,anfuehrer:null,tag:U.tag,stunde:U.stunde,regen:U.w[1]>.45,kalt:U.w[3]>.35,rueckzug:k?2:0});
   if(this.sofort>0)this.leute.richte(H)}},
 ungesehen(p){const c=C.S.K.C,x=p.x-c.position.x,z=p.z-c.position.z,d=Math.hypot(x,z);if(this.sofort>0||d>175)return true;const v=c.getWorldDirection(new T.Vector3);return d>((x*v.x+z*v.z)/(d*Math.hypot(v.x,v.z)+1e-6)>.35?70:22)},
 zeit(h,sprung){if(!sprung)return;this.sofort=2;this.planT=0;if(Ge.s.nahme){const id=Ge.s.nahme.id;Ge.brichAb();this.fort(id)}},
 // ---------- Kampf ----------
 // Wo jemand in den Kampf um ein Gebiet kommt. undefined: wie sonst auch, null: jetzt nicht
 auftritt(g,r,i){const k=g.k,p=Ge.ort(k.gebiet),d=C.v5().leute[r.id],W=C.S.W;if(!p)return undefined;
  if(d.heim===p.id){const L=this.L[p.id];if(!L)return undefined;const z=L.zelte[i%L.zelte.length],o={x:L.x+z.x,z:L.z+z.z,innen:[L.x+z.tuer[0],L.z+z.tuer[1]]};return{x:o.innen[0],z:o.innen[1],yaw:Math.atan2(o.x-o.innen[0],o.z-o.innen[1]),tuer:o}}
  if(r.s!=='a')return undefined;
  const[ax,az]=ORTE[k.a],w0=Math.atan2(ax-p.x,az-p.z);
  for(let j=0;j<12;j++){const w=w0+(j%2?1:-1)*Math.ceil(j/2)*.5,x=p.x+Math.sin(w)*74+Math.cos(w)*(i-1.5)*2.6,z=p.z+Math.cos(w)*74-Math.sin(w)*(i-1.5)*2.6;if(W.hw(x,z)>.3&&W.drin(x,z)&&(this.ungesehen({x,z})||g.zeit>4))return{x,z,yaw:w+Math.PI}}
  return g.zeit>9?undefined:null},
 // Nach dem Kampf uebernimmt dieser Teil den Koerper wieder
 zurueck(o){const H=this.nah;if(!H||o.d.heim!==H.id||!o.k||o.d.tot||o.t.weit)return false;C.S.Ko.gib(o.k,this.leute);return true},
 getroffen(P,von){P.d.leben=Math.max(1,Math.round(P.huelle.leben));C.S.ton.spiel('schmerz_'+P.d.w,.7,P.p);if(von===C.J&&P.d.stamm!=='clan')this.greifAn(P.heim.id)},
 greifAn(id){const h=Ge.herr(id);if(!h||h==='clan')return;const k=Ge.greifAn(id);if(k===true)C.meldung(tx('leer'),'gut');else if(k){C.meldung(gross(tx('wehren',die(h))),'boese');C.S.ton.spiel('kriegsruf_viele',.7,C.J.p)}},
 // ---------- Handlungen ----------
 suche(p){const{J,Lb,D}=C;if(drinnen(p))return null;
  const P=this.leute.naechste(J);
  if(P&&!P.geht&&P.zu!=='drin'&&(P.d.stamm==='clan'||C.St.bez('clan',P.d.stamm)>TAL.feind))return{art:'reden',rang:20,wer:P,wert:gemeint(J,P,2.6),text:C.t('tun.reden',C.name(P.d)),tu:()=>Lb.sprich(P)};
  const q=PLAETZE_.find(q=>weit(q,p)<15);if(!q)return null;const d=weit(q,p),h=Ge.herr(q.id),kampf=C.v5().kaempfe.some(k=>k.gebiet===q.id);
  if(!h){if(d>3.2||Ge.s.nahme?.id===q.id)return null;const g=Ge.grund(q.id);
   if(g)return{art:'siedlung',rang:62,text:tx('nicht.'+g,g==='rang'?C.t('v5.rang.name.'+RAENGE[GEB.rang].id):g==='pause'?Ge.wartet():ort(q.id))};
   if(!D.kann(GEB.preis))return{art:'siedlung',rang:62,text:tx('nicht.preis',liste(GEB.preis))};
   return{art:'siedlung',rang:62,halten:1.6,text:tx('tun.zeichen',liste(GEB.preis)),tu:()=>this.nimmEin(q)}}
  if(h!=='clan')return kampf||d>12?null:{art:'siedlung',rang:78,halten:2.2,text:tx('tun.angreifen'),tu:()=>this.greifAn(q.id)};
  if(kampf)return null;
  const V=Ge.inhalt(q.id);
  if(d<2.7&&Object.keys(V).length)return{art:'siedlung',rang:61,text:tx('tun.holen',liste(V)),tu:()=>{Ge.hole(q.id);C.S.ton.spiel('fund',.5);C.meldung(tx('geholt',liste(V)),'gut');C.sichern()}};
  const L=this.L[q.id],z=L?.zelte.find(z=>Math.hypot(L.x+z.mitte[0]-p.x,L.z+z.mitte[1]-p.z)<z.r+1.25);
  if(z){const nein=Lb.wach();return nein?{art:'zelt',rang:70,text:nein}:{art:'zelt',rang:70,text:tx('tun.ruhen'),tu:()=>{Lb.zelt=null;C.blatt('schlafen')}}}
  return null},
 nimmEin(p){const{D,S,J}=C;if(Ge.grund(p.id)||!D.zahle(GEB.preis)||!Ge.beginne(p.id))return;this.fort(p.id);this.platz(p);S.ton.spiel('schaben',.7);S.ton.spiel('kriegsruf_viele',.35,J.p,.9);C.karte(ort(p.id),tx('karte.start',GEB.halt/60),7000);C.tipp('v7siedlung',tx('tipp'),{eilt:true});C.sichern()},
 // ---------- Gespraeche ----------
 wahl(P,L){const d=P.d;if(d.stamm!=='clan'||d.heim||!istErwachsen(d)||P.folge||d.id===C.v5().partner)return;const M=Ge.von('clan');if(!M.length||d.amt&&!/kampf|sammeln/.test(d.amt))return;
  const Lb=C.Lb;L.push({t:tx('wahl.zieh'),f:()=>Lb.seite(tx('sag.wohin'),[...M.map(p=>({t:`${ort(p.id)} <small>${Ge.leute(p.id).length}/${Ge.fasst(p.id)}</small>`,f:()=>{if(!Ge.zieh(d,p.id)){Lb.anfang(tx('sag.voll'));return}Lb.danach=()=>C.S.Si.fort(C.S.Si.von(d.id));C.S.ton.spiel('fund',.4);C.sichern();Lb.seite(tx('sag.zieh',ort(p.id)),[Lb.bald()])}})),Lb.zurueck(tx('sag.bleib'))])})},
 wahlDort(P,L){const Lb=C.Lb,d=P.d;L.push({t:tx('wahl.stand'),f:()=>Lb.anfang(this.stand(P.heim.id))});if(istErwachsen(d))L.push({t:tx('wahl.heim'),f:()=>{Ge.zieh(d,null);C.sichern();Lb.seite(tx('sag.heim'),[Lb.bald()])}})},
 stand(id){const a=Ge.s.sturm;return a?.horn&&a.id===id?gross(tx('sag.gefahr',die(a.von))):Object.keys(Ge.inhalt(id)).length?tx('sag.voll2'):tx('sag.ruhig')},
 // ---------- Anzeige ----------
 zeigBand(){const n=Ge?.s.nahme,an=!!n&&C.zustand()==='jagd'&&!C.Lb.rede&&!!C.jagd()?.d.frei,b=this.band;if(b.hidden===an)b.hidden=!an;if(!an){this.bK='';return}
  const k=n.weg?'w'+Math.ceil(GEB.weg-n.weg):'h'+Math.ceil(n.rest);if(k!==this.bK){this.bK=k;b.classList.toggle('fr-boese',!!n.weg);b.querySelector('.fr-zeichen').innerHTML=Z.clan||Z.zelt;
   b.querySelector('span').innerHTML=n.weg?tx('band.weg',Math.ceil(GEB.weg-n.weg)):`${tx('band.halte',ort(n.id))} <b>${uhr(n.rest)}</b>`}
  b.querySelector('.strich>i').style.transform=`scaleX(${(n.weg?1-n.weg/GEB.weg:1-n.rest/GEB.halt).toFixed(4)})`},
 ziele(){const a=Ge.s.sturm,r=Ge.sturmRest(STUNDE);return r===null?[]:[{text:tx('ziel',ort(a.id),uhr(r)),art:'boese',frist:1}]},
 marken(){const p=C.S.Orte.ort(),n=Ge.s.nahme,a=Ge.s.sturm,o=[];for(const q of PLAETZE_){const d=weit(q,p),h=Ge.herr(q.id);if(d<18)continue;const eilt=n?.id===q.id||a?.horn&&a.id===q.id;if(eilt||h==='clan'&&d<(WEIT?3000:1800)||d<(h?500:320))o.push({x:q.x,z:q.z,zeichen:h||'zelt',text:eilt||h==='clan'?ort(q.id):'',farbe:eilt?'#ff7a5a':FARBE[h]||'#d8cdb8'})}return o},
 gefahr(){return Ge.s.nahme&&C.v5().kaempfe.some(k=>k.gebiet===Ge.s.nahme.id)?[.7]:[]},
 // Liste aller Plaetze, aus blaetter5.js und landkarte.js
 liste(){const p=C.S.Orte.ort();return PLAETZE_.map(q=>({...q,herr:Ge.herr(q.id),name:ort(q.id),leute:Ge.leute(q.id).length,d:weit(q,p),lager:Ge.inhalt(q.id),nahme:Ge.s.nahme?.id===q.id})).sort((a,b)=>(b.herr==='clan')-(a.herr==='clan')||a.d-b.d)},
 blatt:{siedlungen(el){const p=C.S.Orte.ort(),L=siedlung.liste(),n=Ge.von('clan').length,w=Ge.wartet(),T_=(k,...a)=>tx('blatt.'+k,...a),da=!!C.jagd?.()?.d.frei;
  const weg=q=>{const d=Math.round(q.d/10)*10;return da?`<small>${C.t('v7.siedlung.fern',C.zahl(d/1000,1),C.t('wind')[Math.round(((Math.atan2(q.x-p.x,p.z-q.z)/(Math.PI*2)+1)%1)*8)%8])}</small>`:''};
  const eins=q=>`<li class="si-ort ${q.herr==='clan'?'unser':q.herr?'fremd':'frei'}"><i>${Z[q.herr||'zelt']||''}</i><div><b>${q.name}</b>${weg(q)}<p>${q.nahme?T_('nahme'):q.herr==='clan'?T_('unser'):q.herr?T_('fremd',C.t('v5.staemme.name.'+q.herr)):T_('frei')}${q.herr?` · ${T_('leute',q.leute)}`:''}</p>${q.herr==='clan'&&Object.keys(q.lager).length?`<p class="si-gut">${T_('vorrat',preis(q.lager))}</p>`:''}</div></li>`;
  el.innerHTML=`${leiste('siedlungen')}<div class="si-blatt"><p>${T_('text')}</p><p><b>${T_('voll',n,Ge.grenze('clan'))}</b>${w?`<br><span class="boese">${T_('pause',w)}</span>`:''}</p><p><button class="knopf" data-blatt="lager">${C.t('v9.gross.titel')}</button> <button class="knopf" data-blatt="befestigung">${C.t('v8.wall.titel')}</button> <button class="knopf" data-blatt="boote">${C.t('v8.boot.titel')}</button></p><ul>${L.map(eins).join('')}</ul></div>`;return T_('titel')}},
 hoert:{
  aufstieg(n){if(n===GEB.rang)C.tipp('v7rang',tx('tippRang'))},
  siedlung(id){if(!C.jagd?.()?.d.frei)return;const p=Ge.ort(id);if(p&&siedlung.band)siedlung.stelle(p)},
  siedlungAlarm(a){if(C.St.sprung)return;C.S.ton.spiel('horn_alarm',.8);C.karte(tx('karte.alarm',ort(a.id)),gross(tx('karte.alarmText',die(a.von),uhr(Ge.sturmRest(STUNDE)))),7500)}}};
