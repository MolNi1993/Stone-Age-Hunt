// Clan gegen Clan, die Verbindung: Wer fuehrt welchen Stamm, und der Abgleich ueber die Leitung (zusammen.js reicht die Nachrichten durch).
// Den Stand teilen und drehen mitsicht.js und mitsitz.js; dieser Teil entscheidet nur, wann was hinausgeht. Beschreibung: bau/v10/gegeneinander.md
//
// Ablauf: Gast sagt hallo -> Gastgeber schickt die Plaetze ('sitze') -> Gast waehlt ('setz') -> Welt aus seiner Sicht ('welt' mit sitz) -> der Gast richtet sich ein
// ('sicht', 'angetreten') -> 'antritt' -> die Seite des Gasts laedt neu mit &sitz= und meldet sich gleich mit seinem Platz ('hallo' mit sitz).
// Danach laufen Aenderungen als 'sicht' in beide Richtungen, Nachrichten der Rechnung als 'sag' (zum Gast) und 'bitte' (zum Gastgeber).
import {WEIT,SITZE,SITZ} from './modus.js';import {Wirtsende,Gastende,setzt,geht,gibFrei,tritAn} from './mitsitz.js';import {trenne,unterschied,wende} from './mitstand.js';
import {wem,bahne} from './mitsicht.js';import {ergaenze} from './personen.js';import {ich} from './gestalt.js';import {NEU} from './dorf.js';import {sitzlager} from './mitlager.js';import {setzeName,echt} from './sprache.js';import {Z} from './zeichen.js';
const NACHFRIST=25,STUECK=40000;// so lange gilt ein fortgegangener Spieler noch als anwesend (Neuladen der Seite); Bytes je Nachricht, der Server nimmt von Gaesten hoechstens 64 KB
let C=null,N=null,an=false,W=null,ruht=new Map,G=null,plaetze=null,wartet=null,altSitze='',sagtQ=-1,bitten=[],spaeter=new Map;// spaeter: Sitz -> was ein gerade abwesender Spieler noch bekommt
// C: Kontext; N: was zusammen.js leiht {sag,hier,jetzt,L,nachziehen,neu,uhr,merke,tx,e,figur}; W: beim Gastgeber Sitz -> {p,E}; ruht: Sitz -> Ende der Nachfrist; G: beim Gast das Gastende
// Beim Gast steht der Clan des Gastgebers unter der Kennung des eigenen Platzes. Er heisst dort „Leute von ...“, und die beiden Zeichen tauschen
const LEUTE={name:'v5.staemme.name.',die:'v5.staemme.die.',bei:'v9.haendler.ort.bei.',nach:'v9.haendler.ort.nach.'};let benannt=false;
const benenne=ja=>{if(!SITZ||ja===benannt)return;benannt=ja;[Z[SITZ],Z.clan]=[Z.clan,Z[SITZ]];const wer=()=>String(C.St?.v5.sitze?.[SITZ]?.name||N.L.get(1)?.name||'?').replace(/[<>&"{}]/g,'');for(const k in LEUTE)setzeName(LEUTE[k]+SITZ,ja?()=>N.tx('leute_.'+k,wer()):null)};
const stamm=s=>echt('v5.staemme.name.'+s),wirt=()=>!!W,platzVon=p=>[...W||[]].find(([,q])=>q.p===p)?.[0]||null;
const SEGEN='steinzeitjagd_segen',segenAn=()=>{try{return localStorage.getItem(SEGEN)!=='0'}catch{return true}};
export const gegen={
 merkeSegen(ja){try{localStorage.setItem(SEGEN,ja?'1':'0')}catch{/* gesperrt */}},
 get an(){return an},get wirt(){return wirt()},get G(){return G},get W(){return W},get plaetze(){return plaetze},stamm,
 leihe(c,n){C=c;N=n;if(SITZ){an=true;trenne(true)}},
 // ---------- Gastgeber ----------
 oeffne(){an=true;C.S.clans=true;trenne(true);W=new Map;ruht=new Map;spaeter=new Map;altSitze=''},
 hallo(p,o){if(!p)return;if(SITZE.includes(o.sitz)&&this.besetze(p,o.sitz))return;N.sag({k:'sitze',...this.liste()},p.id)},
 liste(){const St=C.St,v=St.v5,zu=!N.hier();return{zu:zu?1:0,L:zu?[]:SITZE.map(s=>{const q=v.sitze?.[s],w=W.get(s),n=St.steht(s)?St.erwachsene(s).length:0;return{s,n:St.leute(s).length,frei:!w&&(q||n>1)?1:0,...q?{wer:q.name||'?'}:{},...w?{id:w.p.id}:{}}})}},
 besetze(p,S){
  if(!N.hier()||W.has(S)&&W.get(S).p!==p)return false;const v=C.St.v5,q=v.sitze?.[S],alt=platzVon(p);if(alt&&alt!==S)return false;
  if(q&&!q.fort)q.name=p.name;else if(!setzt(C.St,S,p.name))return false;
  this.regel();ruht.delete(S);p.clan=S;v.sitze.clan.name=N.name();v.leute.du.name=N.name();const E=new Wirtsende(C.st,S,C.St);W.set(S,{p,E});sitzlager.gleiche();
  N.sag({k:'welt',modus:'weit',sitz:S,st:E.welt(),uhr:N.uhr(),stand:v.stand,stufe:C.D.v.stufe|0,wachs:C.D.v.wachs,bilder:N.bilder(p)},p.id);this.sage();return true},
 // ein Gast hat die Runde verlassen
 fort(p){const S=wirt()&&platzVon(p);if(S){W.delete(S);ruht.set(S,N.jetzt()+NACHFRIST);this.sage()}},
 sage(){const o=this.liste(),k=JSON.stringify(o);if(k===altSitze)return;altSitze=k;N.sag({k:'sitze',...o});N.neu()},
 frei(S){if(!wirt()||W.has(S))return;ruht.delete(S);spaeter.delete(S);if(gibFrei(C.St,S)){sitzlager.gleiche();C.sichern();this.sage()}},
 // ---------- Beide: was neu ist, geht hinaus ----------
 hinaus(){
  if(!an||!N.hier())return;
  if(wirt()){for(const{p,E}of W.values()){const m=E.hinaus();if(m){E.sagtQ=m.q;N.sag({k:'sicht',...m},p.id)}else if(E.q!==E.sagtQ){E.sagtQ=E.q;N.sag({k:'sicht',o:[],q:E.q},p.id)}}return}
  // Nach einem Abriss erst, wenn die Welt neu angekommen ist: Sonst zaehlte beim Gastgeber doppelt, was inzwischen geschah
  if(!G||!N.bereit())return;const m=G.hinaus();if(m)schicke(m);for(const[was,a]of bitten.splice(0))N.sag({k:'bitte',was,a:G.D.tief(a)})},
 takt(){if(!an)return;if(wirt()){const j=N.jetzt();for(const[S,bis]of ruht)if(j>bis&&N.hier()){ruht.delete(S);geht(C.St,S);C.meldung(C.satz(N.tx('sitzRuht',C.t('v5.staemme.die.'+S))));this.sage()}this.sage()}},
 // Nachricht der Gegenseite; true, wenn sie hierher gehoerte
 post(o,p){
  if(wirt()){const S=platzVon(p),w=S&&W.get(S);
   if(o.k==='setz'){if(!this.besetze(p,o.s))N.sag({k:'sitze',...this.liste()},p.id);return true}
   if(o.k==='angetreten'){if(w)N.sag({k:'antritt'},p.id);return true}
   if(o.k==='sicht'){if(w){N.nachziehen(w.E.herein(o));const L=spaeter.get(S);if(L){spaeter.delete(S);for(const[was,a]of L)this.sagt(S,was,a)}}return true}
   if(o.k==='bitte'){if(w&&typeof o.was==='string'&&Array.isArray(o.a)&&N.hier())C.St.hoert(o.was,o.a,S);return true}
   return/^(stand|beet|ruf)$/.test(o.k)}
  if(o.k==='sitze'){plaetze=o;for(const q of N.L.values())q.clan=null;const T=G?.D.wort||(s=>s);const w=N.L.get(1);if(w)w.clan=T('clan');for(const q of o.L||[])if(q.id&&N.L.get(q.id))N.L.get(q.id).clan=T(q.s);N.neu();return true}
  if(o.k==='antritt'){if(wartet){const w=wartet;wartet=null;w()}return true}
  if(!an)return false;
  if(o.k==='sicht'){if(G){this.hinaus();N.nachziehen(G.herein(o))}return true}
  if(o.k==='sag'){if(G&&typeof o.was==='string'&&Array.isArray(o.a)&&N.hier())C.St.hoert(o.was,G.D.tief(o.a));return true}
  if(o.k==='halt'){N.halt();return true}
  return false},
 // Ereignisse der Rechnung (staemme.js: sag, bitte). Erst der Stand, dann die Nachricht: Sie handelt von dem, was darin steht
 sagt(S,was,a){const w=W?.get(S);if(!w){if(W&&/^(antrag|antwort|ware|beute)$/.test(was)){const L=spaeter.get(S)||[];if(L.length<20)L.push([was,a]);spaeter.set(S,L)}return}this.hinaus();N.sag({k:'sag',was,a},w.p.id)},
 bitte(was,a){if(!G||wirt())return;bitten.push([was,a]);if(bitten.length>20)bitten.shift();this.hinaus()},
 // ---------- Gast ----------
 waehle(s){N.sag({k:'setz',s})},
 // Die Welt aus Sicht des Platzes. Liefert true, wenn es gleich losgehen kann
 ankunft(o){
  const S=o.sitz;if(!SITZE.includes(S))return false;trenne(true);const E=new Gastende(S,o.st);
  if(SITZ===S){// die Seite gehoert schon zu diesem Platz. Laeuft das Spiel noch (nach einem Abriss), weiss man es selbst am besten
   const laeuft=N.hier()&&!!C.S.gast,st=C.st,L=unterschied(st,E.st).filter(q=>wem(q[0])!=='mein'||!laeuft&&(q.length>1||q[0].length>2/* was ein Teil des Spiels eben erst fuer sich angelegt hat, bleibt */));bahne(st,L);E.St=laeuft?C.St:null;const da=wende(st,L);E.st=st;E.St=C.St;G=E;an=true;
   if(!laeuft){st.v4.tag=o.uhr.tag;st.v4.stunde=o.uhr.stunde}C.St.U.nur=true;benenne(true);N.nachziehen(da);return true}
  // Zum ersten Mal hier: Der Stamm wird zum eigenen Clan. Beide fangen gleich an, Rang und Lagerstufe sind die des Gastgebers
  const g=E.st;g.v5=ergaenze(g.v5);for(const[k,x]of Object.entries(NEU()))g.v4[k]??=x;for(const[k,x]of Object.entries({offen:0,fleisch:0,fell:3,knochen:3,kauf:{},best:{}}))g[k]??=x;if(tritAn(g.v5,S,{name:N.name(),uhr:o.uhr,stand:o.stand}))Object.assign(g.v4,{vorrat:Math.max(20,Math.min(60,g.v5.staemme.clan?.vorrat||0)),stufe:Math.max(0,Math.min(3,o.stufe|0)),wachs:Math.max(-1,Math.min(30,+o.wachs||0))});
  Object.assign(g.v4,{tag:o.uhr.tag,stunde:o.uhr.stunde});g.v5.ich=ich();g.frei=true;
  const m=E.hinaus();if(m)schicke(m);wartet=()=>N.merke(g,S);N.sag({k:'angetreten'});return false},
 los(){C.St.U.nur=true},
 // ---------- Haken ----------
 auf(){// die Welt des Gastgebers geht auf: Wer noch da ist, fuehrt seinen Clan weiter
  if(!wirt())return;const v=C.St.v5;this.regel();for(const[S,q]of[...W]){W.delete(S);if(v.sitze?.[S]&&this.besetze(q.p,S))continue;q.p.clan=null}altSitze='';this.sage()},
 ab(){if(wirt()){N.sag({k:'halt'});altSitze=''}},
 // Regeln der Runde stehen im Stand, der allen gehoert: segen 0 schaltet die Segen ab (glaube.js)
 regel(){const v=C.St.v5,n=segenAn()?1:0;if(v.runde?.segen!==n)v.runde={segen:n,s:{}}},
 schluss(){benenne(false);if(wirt()){const St=C.St;C.S.clans=false;if(St)delete St.v5.runde;for(const S of[...W.keys(),...ruht.keys()])if(St?.v5.sitze?.[S])geht(St,S);W=null;ruht=new Map;an=false;trenne(false)}plaetze=null;wartet=null},
 // ---------- Blatt ----------
 wahl(){// der Gast sucht sich einen Stamm aus
  const o=plaetze,tx=N.tx,e=N.e;if(!o||SITZ||wirt())return'';if(o.zu)return`<p>${tx('wartWelt')}</p>`;if(wartet)return`<p>${tx('warte')}</p>`;
  return`<h3>${tx('wahl')}</h3><ul class="nz-sitze">${o.L.map(q=>`<li><button data-netz="setz" data-s="${q.s}" ${q.frei?'':'disabled'}>${Z[q.s]||''}<span><b>${stamm(q.s)}</b><small>${q.id?tx('fuehrt',e(q.wer)):q.wer?tx('ruht',e(q.wer)):q.frei?tx('leute',q.n):'–'}</small></span></button></li>`).join('')}</ul>`},
 // Clans, deren Spieler fort ist
 ruhende(){const v=C.St?.v5,tx=N.tx,e=N.e,L=wirt()&&N.hier()?Object.keys(v.sitze||{}).filter(s=>s!=='clan'&&!W.has(s)):[];
  return L.length?`<h3>${tx('ruhen')}</h3><ul class="nz-wer">${L.map(s=>`<li><b>${stamm(s)}</b> ${e(v.sitze[s].name||'')} <button data-netz="frei" data-s="${s}">${tx('frei')}</button></li>`).join('')}</ul>`:''},
 art(){const tx=N.tx,k=N.art();return WEIT?`<fieldset class="nz-art">${['koop','clans'].map(a=>`<label><input type="radio" name="art" value="${a}" ${a===k?'checked':''}><span><b>${tx('art.'+a)}</b><small>${tx('art.'+a+'T')}</small></span></label>`).join('')}<label class="nz-segen"><input type="checkbox" name="segen" ${segenAn()?'checked':''}><span><b>${C.t('v12.glaube.runde')}</b><small>${C.t('v12.glaube.rundeT')}</small></span></label></fieldset>`:''}};
// Lange Listen in Stuecken; erst das letzte zaehlt als angekommen
function schicke({o,n}){let L=[],g=0;const hin=x=>{N.sag({k:'sicht',o:L,n:x});L=[];g=0};for(const q of o){const k=JSON.stringify(q).length;if(g+k>STUECK&&L.length)hin(n-1);L.push(q);g+=k}hin(n)}
