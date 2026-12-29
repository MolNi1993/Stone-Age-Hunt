// Krieger: Kaempfe mit Koerpern, Horn und Ueberfall, eigene Zuege, fremde Zuege auf dem Talweg, Niederliegen und Retten, Aufgeben, Raubtiere gegen die Begleitung.
// Gerechnet wird in staemme.js. Dieser Teil uebernimmt einen Kampf (St.uebernimm), wenn der Spieler nah genug ist, und gibt das Ergebnis zurueck (St.fertig).
// streiter.js: ein Kaempfender. gefecht.js: ein laufender Kampf. trupp.js: Zuege und das Lager nach dem Horn.
//
// Andere Teile erreichen ihn ueber ctx.Kr:
//  Kr.greift(stamm)        Bewohner eines Lagers gehen auf den Spieler los (Teil fremde), true, wenn daraus ein Kampf wurde
//  Kr.fuehrt(id)           fuehrt dieser Teil gerade den Koerper dieser Person?
//  Kr.kampfNah()           laeuft in der Naehe ein Kampf?
//  Kr.truppe()             Mitkaempfer des Spielers [{id,d,h,…}]
import {ruestung} from './ruestung.js';import {T,Q} from './kern.js';
import {V5} from './anschluss.js';
import {ORTE,STAEMME,STUNDE,TAL,WESEN,imSatz,zahlSatz} from './staemme.js';
import {istErwachsen,leute} from './personen.js';
import {darf,zugGroesse} from './rang.js';
import {LagerWege,stelleAuf} from './wege.js';
import {ORT} from './sippe.js';
import {Kaempfer,istSpieler,parteiVon} from './kampf.js';
import {Laeufer,Streiter,waffeFuer,weit} from './streiter.js';
import {Gefecht} from './gefecht.js';
import {Marsch,Schar,Abwehr} from './trupp.js';
import {baueTruemmer} from './truemmer.js';
import {ordneStreiter,streiterListe} from './anzeige.js';

const NAH={lager:190,feld:170},FERN=260,WARTEN=45,LEICHE=110,ABSTEHEN=90;// m bis zur Uebernahme und bis zur Rueckgabe; s bis ein Aufgebender von selbst geht, bis ein Gefallener fortgetragen ist; so weit weg steht ein fremder Zug beim Aufwachen mindestens
const _v=new T.Vector3,PARK={frei:true};// PARK: besitzt Koerper, die gleich jemand uebernimmt
const HTML=s=>String(s).replace(/[<>&]/g,'');

export const krieger={
 name:'krieger',suchRang:5,ctx:null,
 L:new Map,G:[],M:new Map,am:new Map,begl:new Map,leichen:[],schar:null,abwehr:null,raster_:{},frisch:3,hT:0,spaeter:null,truemmer:null,park:[],nahB:false,

 bereit(ctx){
  this.ctx=ctx;ctx.Kr=this;
  const k=ctx.v5().krieger??={};k.liegt??={};k.lager??={};k.schaden??=0;
  const e=this.el=document.createElement('ul');e.className='kr-liste';e.hidden=true;document.querySelector('#hud').append(e)},
 get v(){return this.ctx.v5().krieger},
 grad(){return Math.max(0,Math.min(2,this.ctx.ein.grad??1))},
 auf(){
  this.frisch=3;this.spaeter=null;
  // Schaden im besiegten Lager haelt bis zum naechsten Tag
  for(const s of STAEMME)if(this.v.lager[s]===this.ctx.St.tag&&this.ctx.St.steht(s))this.ctx.S.Orte.lager[s].zustand(1);
  this.pruefeLiegende()},
 ab(){this.raeume();this.aufgeraeumt();this.el.hidden=true},
 leere(){this.L.clear();this.G=[];this.M.clear();this.am.clear();this.begl.clear();this.leichen=[];this.park=[];this.schar=this.abwehr=null},
 // im offenen Tal, bei Bewusstsein und nicht in der Hoehle
 da(){const{S,J}=this.ctx;return!!this.ctx.jagd()?.d.frei&&J.an&&J.leben>0&&!S.Orte.innen},

 // Alle Spieler, die draussen und bei Bewusstsein sind: der eigene und beim Gastgeber die Huellen der Gaeste (mittiere.js)
 spieler(){const{S,J}=this.ctx,L=this.da()?[J]:[];if(S.gaeste&&this.ctx.jagd()?.d.frei)for(const H of S.gaeste)if(!H.tot&&H.leben>0)L.push(H);return L},
 abstand(p){let d=1e9;for(const j of this.spieler())d=Math.min(d,weit(j.p,p));return d},
 naechster(p){let b=null,d=1e9;for(const j of this.spieler()){const e=weit(j.p,p);if(e<d){d=e;b=j}}return b},
 // ---------- Clan gegen Clan (gegeneinander.md) ----------
 // Mitte eines Lagers, auch des eigenen
 lagerVon(id){if(id==='clan'){const[x,z]=this.ctx.S.W.lager;return{x,z}}return this.ctx.S.Orte.lager[id]},
 // der Spieler des Clans c, der p am naechsten ist
 spielerVon(c,p){let b=null,d=1e9;for(const j of this.spieler())if(parteiVon(j)===c){const e=weit(j.p,p);if(e<d){d=e;b=j}}return b},
 // Kennung eines Spielers als Person: 'du' oder 'luchse~du'
 nameVon(von){const c=parteiVon(von);return c==='clan'?'du':c+'~du'},
 // Wartet der Spieler des Clans s in seinem Lager schon auf die Angreifer?
 stellung(s){const m=this.lagerVon(s),j=this.spielerVon(s,m);return!!j&&this.frisch<=0&&weit(j.p,m)<60},
 // Gast mit eigenem Clan: seine Leute, die der Gastgeber gerade kaempfen laesst
 imNetz(){return this.ctx.S.gast&&!this.ctx.S.mitglied?[...this.L.values()].filter(o=>o.P&&o.dabei&&o.mitB):[]},
 // Den Koerper abgeben, ohne dass er verschwindet: Wer ihn in den naechsten Sekunden holt, uebernimmt ihn, wo er steht
 lasse(o){const k=o.k;if(this.L.get(o.id)===o)this.L.delete(o.id);o.k=null;o.los();if(k)this.parke(k)},
 parke(k){k.wer=PARK;k.t.v=0;this.park.push({k,t:0})},
 raeumePark(){this.park=this.park.filter(q=>{if(q.k.wer!==PARK)return false;if((q.t+=.5)<4)return true;this.ctx.S.Ko.weg(q.k);return false})},
 // Fuehrt ein anderer Spieler seinen Zug gegen unser Lager, geht das Horn, sobald er nah ist, und verstummt, wenn er abzieht
 anmarsch(){
  const{St,S}=this.ctx,v=St.v5;if(!v.sitze)return;
  const lager=this.lagerVon('clan'),fern=z=>{const p=S.mitOrt?.(z.von);return p?weit(p,lager):1e9},a=v.alarm,q=a&&v.zuege.find(z=>z.id===a.zug);
  if(a&&!v.kaempfe.some(k=>k.art==='lager'&&k.b==='clan')&&(!q||q.spieler&&q.zu!=='kampf'&&(q.gekaempft||fern(q)>420))){v.alarm=null;if(q&&!q.gekaempft)q.horn=0}
  if(v.alarm){if(v.alarm.um>St.jetzt&&v.kaempfe.some(k=>k.art==='lager'&&k.b==='clan'))v.alarm.um=St.jetzt;return}// sie sind schon da
  for(const z of v.zuege)if(z.spieler&&z.von!=='clan'&&z.ziel==='clan'&&z.zu==='spieler'&&!z.gekaempft&&!z.horn&&fern(z)<260){St.horn(z,St.jetzt+TAL.horn/STUNDE);return}},
 // Meldung an den Spieler J, den es angeht: Ein Gast liest sie in seiner Sprache
 sage(J,k,s,art){if(J?.mitspieler)J.sag({k:'satz',satz:k,s,art});else this.ctx.meldung(imSatz(this.ctx.t,k,s),art)},
 // ---------- Koerper ----------
 waffe(d){
  const z=this.ctx.v5().zuege.find(z=>z.leute.includes(d.id));
  return waffeFuer(d,z&&d.stamm!=='clan'?z.leute.indexOf(d.id):undefined)},
 fuehrt(id){return this.L.has(id)},
 // Streiter fuer d; wo() nennt den Platz, falls erst ein Koerper gebaut werden muss, oder null: noch nicht
 streiter(d,wo){
  const{S,Si,Lb}=this.ctx,da=this.L.get(d.id);
  if(da)return da.h?da:null;
  if(!istErwachsen(d)||d.tot||d.nieder!=null)return null;
  const P=d.stamm==='clan'&&Si.von(d.id);let o;
  if(P){
   if(Lb.rede?.P===P)Lb.schluss(1);
   this.am.delete(d.id);
   o=new Streiter(this,d,P.t,{P});o.tuer=this.tuerVon(P)}
  else{
   const q=S.Ko.von(d.id)?.t.g.position||wo?.();
   if(!q)return null;
   const k=S.Ko.hol(d,q.x,q.z,q.yaw??0,this,{kampf:1});
   if(!k)return null;
   o=new Streiter(this,d,k.t,{k});
   if(q.tuer){o.tuer=q.tuer;o.raus=true}
   // ein Bewohner, der gerade im Zelt ist, hat einen unsichtbaren Koerper: er kommt zur Oeffnung heraus
   else if(k.t.weit){o.tuer=this.zeltIn(d.stamm,q);o.heraus()}}
  this.L.set(d.id,o);
  return o},
 laeufer(P){
  if(this.ctx.Lb.rede?.P===P)this.ctx.Lb.schluss(1);
  const o=new Laeufer(this,P.d,P.t,{P});
  this.L.set(P.d.id,o);return o},
 // der Koerper geht an seinen Besitzer zurueck (Sippe) oder verschwindet
 frei(o){
  if(this.L.get(o.id)===o)this.L.delete(o.id);
  if(o.t.weit&&o.P)o.heraus(true);
  o.los();
  if(o.k)this.ctx.S.Ko.weg(o.k)},
 // S.Ko: jemand anderes hat den Koerper genommen
 nimmt(k){const o=this.L.get(k.id);if(!o)return;this.L.delete(k.id);if(o.t.weit)o.heraus(true);o.k=null;o.los()},
 tuerVon(P){const[lx,lz]=this.ctx.S.W.lager,o=ORT[P?.zelt]||ORT.zelt1;/* ohne P: aus einem grossen Lager dazugekommen, ohne dass man ihn vorher sah */return{x:lx+o.x,z:lz+o.z,innen:[lx+o.tuer[0],lz+o.tuer[1]]}},
 // das naechste Zelt in einem fremden Lager
 zeltIn(s,p){
  const L=this.ctx.S.Orte.lager[s];let b=null,bd=1e9;
  for(const z of L.zelte){const d=Math.hypot(L.x+z.x-p.x,L.z+z.z-p.z);if(d<bd){bd=d;b=z}}
  return{x:L.x+b.x,z:L.z+b.z,innen:[L.x+b.tuer[0],L.z+b.tuer[1]]}},
 // darf hier jemand auftauchen oder verschwinden, ohne dass man es sieht?
 unauffaellig(p,ab=70,weg=false){
  const C=this.ctx.S.K.C,d=Math.hypot(p.x-C.position.x,p.z-C.position.z);
  if(this.ctx.S.gaeste)for(const H of this.ctx.S.gaeste)if(weit(H.p,p)<ab&&H.leben>0)return false;
  if(d>175)return true;
  // nach einem Zeitsprung ist das Bild noch dunkel. Verschwinden muss dann niemand mehr, raeume() war schon da
  if(!weg&&this.frisch>0&&d>25)return true;
  C.getWorldDirection(_v);
  const im=((p.x-C.position.x)*_v.x+(p.z-C.position.z)*_v.z)/(d*Math.hypot(_v.x,_v.z)+1e-6)>.45;
  return d>(im?ab:16)},
 falleNah(p){return(this.fallen??=V5.teile.find(x=>x.name==='fallen'))?.nahe(p.x,p.z)},
 raster(x,z){
  const{S,Si,W}=this.ctx;
  if(Si.wege?.in(x,z))return Si.wege;
  for(const s of STAEMME){const o=S.Orte.lager[s];if(o.an&&Math.abs(x-o.x)<29&&Math.abs(z-o.z)<29)return this.raster_[s]??=new LagerWege(W,{x:o.x,z:o.z,seite:60})}
  for(const g of this.G)if(!g.lager){const r=g.raster??=new LagerWege(W,{x:g.ort.x,z:g.ort.z,seite:76});if(r.in(x,z))return r}
  return null},
 vorLager(i=0){const[lx,lz]=this.ctx.S.W.lager;return{x:lx+(i%2?1:-1)*(1.4+(i>>1)*1.3),z:lz+13+(i>>1),yaw:0}},
 // hinter den Spieler stellen, wo man nicht hinsieht
 nachziehen(o,i){
  const{S,J,W}=this.ctx,eng=S.Orte.innen;
  for(let k=0;k<14;k++){
   const a=J.yaw+(k&1?1:-1)*(k>>1)*.22+(i%2?.3:-.3),r=eng?1.5+.5*i:5+i*1.2+(k>>2),x=J.p.x+Math.sin(a)*r,z=J.p.z+Math.cos(a)*r;
   if(W.hw(x,z)<-.4||!W.drin(x,z))continue;
   let ok=true;W.stamm(x,z,1,(a,b,c)=>{if(Math.hypot(a-x,b-z)<c+.4)ok=false});
   if(!ok)continue;
   o.p.x=x;o.p.z=z;o.yaw=Math.atan2(J.p.x-x,J.p.z-z);o.weg=null;o.t.v=0;return}},

 // ---------- Kampf uebernehmen, fuehren, zurueckgeben ----------
 kampfPruefen(k){
  const{St,S}=this.ctx;
  if(k.echt||S.gast||St.sprung||!this.spieler().length||V5.zu('krieger','schritt')||this.G.some(g=>g.id===k.id))return;
  const wir=St.mensch(k.a)||St.mensch(k.b)||!!St.buende?.seite(k),[x,z]=k.art==='lager'&&k.b==='clan'?S.W.lager:k.ort;
  if(this.abstand({x,z})>NAH[k.art==='lager'?'lager':'feld']||!wir&&this.G.some(g=>!g.aus))return;
  if(!St.uebernimm(k.id))return;
  const g=new Gefecht(this,k);this.G.push(g);
  if(k.art==='lager'&&k.b==='clan'){this.abwehr??=new Abwehr(this,k.a,true);this.abwehr.kampf=true}
  if(wir){if(!g.still)S.ton.spiel('kriegsruf_viele',.8,_v.set(x,S.W.hoehe(x,z)+1,z));this.erklaere()}},
 // Rufen kann nur, wer nicht allein kaempft
 mitstreiter(){return!!this.schar||this.G.some(g=>!g.aus&&g.ich&&g.k[g.ich==='a'?'A':'B'].length>0)},
 erklaere(){if(this.mitstreiter())this.ctx.tipp('krieger',this.ctx.t('v5.krieger.tipp.befehl'),{eilt:1,gilt:()=>this.mitstreiter()})},
 // kam der Spieler erst dazu, als der Kampf schon lief?
 abwehrSpaet(){return!this.abwehr||this.abwehr.zt<2},
 // wo ein Kaempfender ohne Koerper dazukommt; null: jetzt nicht
 auftritt(g,r){
  const{St,S}=this.ctx,k=g.k,d=St.v5.leute[r.id],i=g.rest.indexOf(r)+g.L.length;
  // Wen ein anderer Spieler bis eben selbst gefuehrt hat, der steht dort, wo er ihn gelassen hat (mitgeher.js)
  const w0=S.mitFort?.get(r.id)?.L.at(-1)?.q;if(w0&&Math.hypot(w0[1]-g.ort.x,w0[2]-g.ort.z)<130)return{x:w0[1],z:w0[2],yaw:w0[3]};
  const z0=k.a!=='clan'&&d.stamm===k.a&&r.s==='a'&&St.v5.zuege.find(z=>z.id===k.zug&&z.spieler),H=z0&&this.spielerVon(k.a,g.ort);
  if(H){const a=H.yaw+Math.PI+(i%2?1:-1)*(.25+.22*(i>>1)),q=3+.7*(i%4),x=H.p.x+Math.sin(a)*q,z=H.p.z+Math.cos(a)*q;return{x,z,yaw:H.yaw}}
  if(g.lager&&r.s==='a'||g.lager&&k.b==='clan'){
   const zug=d.stamm===k.a&&St.v5.zuege.find(z=>z.id===k.zug),w=zug?St.wegZ(zug):St.weg(d.stamm==='clan'?k.a:d.stamm,k.b),o=w.ort(Math.max(0,w.laenge-(this.frisch>0||g.zeit<1&&this.abwehr?.zt<1?16:52)-i*1.8));
   return this.unauffaellig(o,60)||g.zeit>6?o:null}
  // Gebiete: Angreifer kommen von weitem, aus der Richtung ihres Lagers; wer angegriffen wird, kommt aus dem Zelt
  if(k.gebiet){const q=this.ctx.Sl?.auftritt(g,r,i);if(q!==undefined)return q}
  if(g.lager||this.beimLager(d.stamm,g.ort)){
   const L=S.Orte.lager[g.lager?k.b:d.stamm],z=L.zelte[i%L.zelte.length],o={x:L.x+z.x,z:L.z+z.z,innen:[L.x+z.tuer[0],L.z+z.tuer[1]]};
   return{x:o.innen[0],z:o.innen[1],yaw:Math.atan2(o.x-o.innen[0],o.z-o.innen[1]),tuer:o}}
  const[ax,az]=ORTE[r.s==='a'?k.a:k.b],l=Math.hypot(ax-g.ort.x,az-g.ort.z)||1,q=11+(i%3)*2,s=((i%2)*2-1)*(1+i*.7);
  const x=g.ort.x+(ax-g.ort.x)/l*q-(az-g.ort.z)/l*s,z=g.ort.z+(az-g.ort.z)/l*q+(ax-g.ort.x)/l*s;
  return{x,z,yaw:Math.atan2(g.ort.x-x,g.ort.z-z)}},
 // ein Zug trifft auf den Spieler und seine Begleitung
 feld(M,traf=false,J=this.ctx.J){
  const{St}=this.ctx,z=M.z,a=M.L[0]?.p||M.platz(0),B=this.begleitung(J);
  if(this.G.some(g=>g.k.zug===z.id)||z.zu==='kampf')return false;
  z.s=M.stelle();z.zu='kampf';
  if(z.wasser){this.ctx.W.seefahrer.springtAus(z,a);M.weg=St.weg(z.von,z.ziel)}
  St.beginne({art:'feld',a:z.von,b:parteiVon(J),A:[...z.leute],B,zug:z.id,zug2:null,ort:[(a.x+J.p.x)/2,(a.z+J.p.z)/2],...traf?{traf:1}:{}});
  return true},
 beimLager(s,p){const L=this.ctx.S.Orte.lager[s];return!!L&&weit(L,p)<60},
 // traf: der Spieler hat schon jemanden getroffen
 greift(s,traf=false,J=this.ctx.J){
  const{St,S}=this.ctx,z=this.schar?.z;
  if(S.gast){if(z?.ziel===s&&this.schar.nah())return this.greifAn();return!!St.steht(s)&&!!S.mitKampf?.greift(s,traf)}
  if(s===parteiVon(J))return false;
  if(!this.spieler().includes(J)||!St.steht(s)||this.G.some(g=>!g.aus&&(g.k.a===s||g.k.b===s)))return false;
  if(z?.ziel===s&&J===this.ctx.J&&this.schar.nah())return this.greifAn();
  // in ihrem Lager kommen alle, anderswo nur, wer in der Naehe steht. Ein Zug zaehlt hier nicht mit, um den kuemmert sich feld()
  const alle=s==='clan'?weit(this.lagerVon(s),J.p)<60:this.beimLager(s,J.p),B=St.kaempfer(s).filter(d=>{const t=(s==='clan'&&this.ctx.Si.von(d.id)||S.Ko.von(d.id))?.t;return alle||t&&!t.weit&&weit(t.g.position,J.p)<80}).map(d=>d.id);
  if(!B.length)return false;
  St.beginne({art:'feld',a:s,b:parteiVon(J),A:B,B:this.begleitung(J),zug:null,zug2:null,ort:[J.p.x,J.p.z],...traf?{traf:1}:{}});
  return true},
 // wer mit dem Spieler unterwegs ist und kaempfen kann
 begleitung(J=this.ctx.J){
  // die Leute eines Gasts fuehrt er selbst (mitgeher.js), bis sie kaempfen
  const{St,Si}=this.ctx,kampf=St.imKampf(),ich=J===this.ctx.J,L=new Set(ich?[]:J.begleiter?.());
  if(ich)for(const o of this.schar?.L||[])L.add(o.id);
  if(ich)for(const P of Si.L)if(P.folge&&P.fo?.zu!=='heim'&&istErwachsen(P.d))L.add(P.d.id);
  return[...L].filter(id=>{const d=St.v5.leute[id];return d&&!d.tot&&d.nieder==null&&!kampf.has(id)})},
 staerke(J=this.ctx.J){
  const{St}=this.ctx;
  return 1.9*J.leben/J.maxLeben+this.begleitung(J).reduce((n,id)=>{const d=St.v5.leute[id];return n+(.7+.6*(d.kraft??.5))*d.leben/(d.max||100)},0)},
 truppe(){
  const g=this.G.find(g=>g.ich&&!g.aus);
  if(g)return g.L.filter(o=>o.s===g.ich&&o.d.nieder==null&&!o.d.tot&&o.P||o.s===g.ich&&o.dabei);
  const N=this.imNetz();return N.length?N:this.schar?.L||[]},
 // ein Gast hat jemanden getroffen, der noch nicht kaempft
 angegriffen(o,J){
  const{St}=this.ctx,s=o.h.partei,P=parteiVon(J);if(s===P||s!=='clan'&&!STAEMME.includes(s)||o.zu==='ergibt')return;
  if(P==='clan')St.angriff(s);else if(!St.feind(P,s))St.aendere(P,s,TAL.angriff);
  if(o.zug)this.feld(o.zug,true,J);else this.greift(s,true,J)},
 kampfNah(){if(this.ctx.S.gast)return[...this.L.values()].some(o=>o.dabei&&weit(o.p,this.ctx.J.p)<120);return this.G.some(g=>!g.aus&&weit(this.ctx.J.p,g.ort)<120)},

 // ---------- Treffer, Fallen, Fliehen ----------
 getroffen(o,n,zone,von){
  const{St,S,J}=this.ctx,h=o.h;
  if(h.leben<=0)return;
  o.d.leben=Math.max(1,Math.round(h.leben));
  if(!(this.schmerzT>S.J.t)){this.schmerzT=S.J.t+.35;S.ton.spiel('schmerz_'+o.d.w,.7,o.p,.94+Math.random()*.12)}
  const ich=istSpieler(S,von);
  if(ich){o.sauer=6;o.wehre(von);if(o.G){o.G.bei(parteiVon(von)).mit=true;o.G.k.traf=1}}
  // wer dem Spieler im Lager beisteht, zieht den Angreifer auf sich
  else if(o.F===J&&o.G?.heim&&von?.d&&weit(von.p,o.p)<6)o.sauer=-2.6;
  if(o.zu==='ergibt'){
   if(ich&&!o.grausam){o.grausam=1;const c=parteiVon(von);if(c==='clan'){St.grausam(o.id);this.ctx.meldung(this.ctx.t('v5.krieger.grausam'),'boese')}else St.aendere(c,o.d.stamm,TAL.grausam);o.h.nurVon=null;this.fliehe(o,o.G)}
   return}
  if(o.G&&o.dabei&&!o.G.aus&&h.leben<h.max*TAL.flucht/100)o.G.schwer(o);
  else if(von&&!ich&&!o.F&&von.p)o.F=von},
 faellt(o,von){
  const{St,S,J}=this.ctx,d=o.d,clan=St.mensch(d.stamm),siedler=clan&&!!d.heim;
  S.ton.spiel('nieder_'+d.w,.9,o.p);
  o.zu='steh';
  if(o.G&&!o.G.aus&&o.dabei)o.G.faellt(o,von);
  else{
   const ich=istSpieler(S,von),wer=ich?this.nameVon(von):von?.d?.id||von?.art||null,grund=von&&!ich&&!von.d?'tier':'kampf';
   if(o.G&&o.G.leute)o.G.leute[o.id]={leben:0,lage:clan?'nieder':'tot',von:wer};
   if(clan)St.nieder(o.id,grund,wer);else if(o.h.ausfall){d.leben=Math.min(d.leben,20);St.vergiss(o.id);St.ausKampf(o.id)}else St.tod(o.id,grund,wer)}
  if(d.stamm!=='clan'||siedler){this.L.delete(o.id);this.leichen.push({o,zeit:siedler?LEICHE-40:0})}},
 fliehe(o,g){
  const{St}=this.ctx,k=g?.k,s=o.d.stamm;
  o.wohin=null;o.pfad=null;
  if(k?.art==='lager'&&s===k.b&&!o.hilft||this.daheim(o)){o.K?.ende();o.tuer=s==='clan'?this.tuerVon(o.P):this.zeltIn(s,o.p);o.eile=o.stil.lauf;o.locker();o.setze('insZelt');return}
  if(St.mensch(s)){const a=Math.atan2(o.p.x-(o.F?.p.x??g.ort.x),o.p.z-(o.F?.p.z??g.ort.z));o.wohin={x:o.p.x+Math.sin(a)*45,z:o.p.z+Math.cos(a)*45};o.setze('flieht');return}
  o.pfad=this.heimweg(o,g);o.setze('flieht')},
 // steht ein Fremder schon in seinem eigenen Lager?
 daheim(o){const h=this.ctx.S.Orte.lager[o.d.stamm];return!!h&&this.ctx.St.steht(o.d.stamm)&&Math.hypot(o.p.x-h.x,o.p.z-h.z)<45},
 // rueckwaerts den Weg entlang, den er gekommen ist
 heimweg(o,g){
  const{St,W}=this.ctx,z=St.v5.zuege.find(z=>z.leute.includes(o.id)),s=o.d.stamm,nach=z?z.ziel:g?.k.b!==s&&g?.k.b||'clan',w=z?.wasser?St.wegZ(z):St.weg(s,nach);
  let b=w.laenge,bd=1e9;
  for(let q=w.laenge;q>0;q-=8){const a=w.ort(q),d=Math.hypot(a.x-o.p.x,a.z-o.p.z);if(d<bd){bd=d;b=q}}
  if(bd>60){const e=W.wegTal(s,[o.p.x,o.p.z]);if(e)return{ort:q=>stelleAuf(e,q),s:e.laenge}}
  // zu den Booten, nicht in den Fluss
  return{ort:q=>w.ort(w.boot?Math.max(q,w.b+1):q),s:b-6}},

 // ---------- Danach ----------
 nachKampf(g,erg){
  const{ctx}=this,{St,S}=ctx,k=g.k,sieg=g.sieger;
  let erster=true;
  for(const o of g.L){
   if(!o.dabei)continue;
   o.dabei=false;o.lass();o.F=null;
   if(o.s===sieg){o.gejubelt=0;o.setze('jubelt');if(erster){o.ruf(1);erster=false}}
   else o.setze('steh')}
  if(k.art==='lager'&&k.b==='clan'&&sieg==='a')this.v.schaden=St.tag;
  if(k.art==='lager'&&!St.mensch(k.b)&&sieg==='a'&&St.steht(k.b)){this.v.lager[k.b]=St.tag;S.Orte.lager[k.b].zustand(1)}
  if(erg&&(k.a==='clan'||k.b==='clan'))this.ergebnis(erg)},
 // klares Ergebnis: Ausgang, Beute, Verletzte
 ergebnis(erg){
  const{ctx}=this,{t,name,S}=ctx,k=erg.kampf,v=ctx.v5(),gut=erg.sieger==='clan',lager=k.art==='lager';
  if(erg.entkommen){ctx.meldung(imSatz(t,'v5.krieger.ergebnis.entkommen',k.a));return}
  const was=lager?(k.b==='clan'?(gut?'gehalten':'geplündert'):(gut?'erobert':'abgewiesen')):gut?'sieg':erg.sieger?'geschlagen':'offen';
  const art={'geplündert':'verloren'}[was]||was,L=[imSatz(t,'v5.krieger.ergebnis.'+art+'.text',k.a==='clan'?k.b:k.a)],mit=lager&&erg.sieger===k.a?zahlSatz(t,gut?'erbeutet':'beute',erg.beute):'';
  if(mit)L.push(mit);
  const N=ids=>ids.filter(id=>v.leute[id]?.stamm==='clan').map(id=>HTML(name(v.leute[id]))).join(t('v5.zeichen.liste')),tot=N(erg.tote),nieder=N(erg.nieder.filter(id=>v.leute[id].nieder!=null)),ver=N(erg.verletzt);
  if(tot)L.push(t('v5.krieger.ergebnis.tot',tot));
  if(nieder)L.push(t('v5.krieger.ergebnis.nieder',nieder));
  if(ver)L.push(t('v5.krieger.ergebnis.verletzt',ver));
  if(!tot&&!nieder&&!ver)L.push(t('v5.krieger.ergebnis.heil'));
  ctx.karte(t('v5.krieger.ergebnis.'+art+'.titel'),L.join('<br>'),6800);
  if(gut)S.ton.spiel('erfolg',.7)},
 // zerstreutes Holz und zerbrochene Speere am Lagerplatz, bis zum naechsten Tag. Kommt und geht nur, wenn niemand hinsieht
 verwueste(){
  const{S,St}=this.ctx,[x,z]=S.W.lager,soll=!!this.v.schaden&&this.v.schaden===St.tag;
  if(soll===!!this.truemmer||!(this.frisch>0||!this.da()||this.unauffaellig(_v.set(x,0,z),75)))return;
  if(soll){S.K.D.add(this.truemmer=baueTruemmer(S.W,St.tag));S.K.fernNeu=S.W.neu=true}else this.aufgeraeumt()},
 aufgeraeumt(){
  const G=this.truemmer,{S}=this.ctx;if(!G)return;
  G.removeFromParent();for(const m of G.children){m.geometry.dispose();m.material.dispose()}
  this.truemmer=null;S.K.fernNeu=S.W.neu=true},

 // Wer keinen Kampf mehr hat, bekommt alle .5 s gesagt, wie es weitergeht
 weiter(){
  const{ctx}=this,{St,S,J}=ctx,v5=ctx.v5(),ruhig=!this.G.some(g=>!g.aus&&g.lager&&g.k.b==='clan')&&!v5.alarm&&!(S.gast&&v5.kaempfe.some(k=>k.art==='lager'&&k.b==='clan'));
  const pluendern=this.G.some(g=>g.aus&&g.lager&&g.k.b==='clan'&&g.sieger==='a'&&g.L.some(o=>o.s==='a'&&this.L.get(o.id)===o&&/jubelt|beute/.test(o.zu)));
  for(const o of[...this.L.values()]){
   if(o.mitB||o.G&&!o.G.aus&&o.dabei||o.t.lieg!=null||o.t.steht)continue;// mitB: fuehrt der Gastgeber
   const clan=!!o.P;
   if(clan){
    if(o.zu==='humpelt'){this.humpelt(o);continue}
    if(o.schar)continue;
    if(o.zuFuss){continue}
    if(o.abw||o.zu==='drin'||o.zu==='insZelt'){
     if(!ruhig||pluendern)continue;
     if(o.zu==='jubelt'||(this.ruheT-=.1)>0)continue;
     this.ruheT=.5;o.abw=null;this.frei(o);continue}
    if(o.zu==='steh'||o.zu==='flieht'&&o.zt>6)this.frei(o);
    continue}
   if(o.zu==='drin'){this.frei(o);continue}
   // Siedler gehen zurueck an ihre Arbeit
   if(o.d.heim&&(o.zu==='steh'||o.zu==='flieht'&&o.zt>6||o.zu==='jubelt'&&o.zt>5)&&this.ctx.Sl?.zurueck(o))continue;
   if(o.zu==='ergibt'){if(o.zt>WARTEN)this.geheHeim(o);continue}
   // Leute eines anderen Spielers fuehrt er nach dem Kampf wieder selbst; daheim uebernimmt sie hier das Lager (fremdleute.js)
   if(o.d.stamm!=='clan'&&St.mensch(o.d.stamm)&&!o.zug&&(o.zu==='steh'||o.zu==='flieht'&&o.zt>6)&&!(o.zu==='steh'&&o.G?.heim&&o.G.sieger==='a'&&o.s==='a')){this.lasse(o);continue}
   if(o.zu==='steh'&&!o.zug&&!o.schar&&!(o.hilft&&!ruhig)){
    const g=o.G;
    if(g?.heim&&g.sieger==='a'&&o.s==='a'){this.pluendere(o,g);continue}
    if(!v5.zuege.some(z=>z.leute.includes(o.id)))this.geheHeim(o)}
   if(o.zu==='beute'&&(o.gepackt||o.zt>20))o.setze('steh'),o.G=null;
   if((o.zu==='geht'||o.zu==='flieht')&&(this.abstand(o.p)>150||o.zt>12&&this.unauffaellig(o.p,85,true)))this.frei(o)}
  this.raeumeLeichen();this.raeumePark();
  this.G=this.G.filter(g=>!g.aus||(g.nachT=(g.nachT||0)+.5)<90&&g.L.some(o=>this.L.get(o.id)===o&&o.G===g));
  if(this.abwehr&&ruhig&&!pluendern&&!this.G.some(g=>!g.aus)&&![...this.L.values()].some(o=>o.abw)){this.abwehr.ende();this.abwehr=null}},
 raeumeLeichen(){
  const{S}=this.ctx;
  for(const l of[...this.leichen]){
   l.zeit+=.5;
   const d=l.o.d;if(l.o.k&&l.o.k.wer!==this){this.leichen.splice(this.leichen.indexOf(l),1);continue}
   // Leute eines anderen Spielers liegen, bis ihnen jemand hilft
   if(d.stamm!=='clan'&&!d.tot&&this.ctx.St.mensch(d.stamm)&&S.leute.includes(l.o.t)){
    l.zeit=Math.min(l.zeit,LEICHE);if(d.nieder!=null)continue;
    if(l.o.t.lieg!=null){if(!l.o.t.steht)S.aufstehen(l.o.t,2.6);continue}
    this.leichen.splice(this.leichen.indexOf(l),1);this.parke(l.o.k);continue}
   if(!S.leute.includes(l.o.t)||l.zeit>LEICHE&&this.unauffaellig(l.o.p,62,true)){this.leichen.splice(this.leichen.indexOf(l),1);S.Ko.weg(l.o.k)}}},
 geheHeim(o){
  o.K.ende();o.h.nurVon=null;
  if(this.daheim(o)){o.tuer=this.zeltIn(o.d.stamm,o.p);o.eile=1.8;o.setze('insZelt');return}
  o.wohin=null;o.pfad=this.heimweg(o,o.G);o.setze('geht')},
 // Sieger im Lager des Clans: zum Gestell und zum Holz, zupacken, dann fort mit dem Zug
 pluendere(o,g){
  const{x:lx,z:lz}=this.lagerVon(g.k.b),i=g.L.filter(q=>q.s==='a').indexOf(o),W=[ORT.gestell,ORT.holz,ORT.topf,ORT.kraut,ORT.rahmen][i%5];
  o.post={x:lx+W.x,z:lz+W.z,yaw:W.yaw};o.gepackt=0;o.setze('beute')},

 // ---------- Niederliegen und retten ----------
 rest(d){return Math.max(0,d.nieder-Math.max(0,this.ctx.v5().rest)*70)},
 // Koerper und Datensaetze der Niederliegenden angleichen, auch nach dem Laden oder einer gerechneten Schlacht
 pruefeLiegende(){
  const{ctx}=this,{Si,S,St}=ctx,v5=ctx.v5(),m=this.v.liegt;
  for(const d of leute(v5,'clan')){
   if(d.nieder==null||d.tot)continue;
   const P=Si.von(d.id);if(!P)continue;
   let e=this.am.get(d.id);
   if(!e){e={P,d,t:P.t,ruf:2};this.am.set(d.id,e)}
   if(P.t.lieg==null&&!P.t.steht){
    const o=this.L.get(d.id);
    if(o)this.L.delete(d.id),o.los();
    P.folge=0;P.fo=null;
    Si.dienst(P,()=>{});P.t.nach=null;P.t.weit=false;P.t.g.visible=true;P.t.v=0;
    const i=this.am.size,q=m[d.id]||(()=>{const a=this.vorLager(i);return[a.x,a.z-3]})(),p=P.t.g.position;
    p.x=q[0];p.z=q[1];P.t.lodA=1;
    // nie in einem Zelt oder am Feuer
    for(const w of S.W.sperren)if(!w.pers){const x=p.x-w[0],z=p.z-w[1],l=Math.hypot(x,z)||.01,e=w[2]+.45;if(l<e){p.x=w[0]+x/l*e;p.z=w[1]+z/l*e}}
    S.falle(P.t,{nieder:1,bleibt:1,wucht:.4,v:0})}
   if(!S.mitglied)m[d.id]=[+P.t.g.position.x.toFixed(1),+P.t.g.position.z.toFixed(1)]}
  for(const[id,e]of[...this.am]){
   if(e.d.tot||!Si.L.includes(e.P)){this.am.delete(id);delete m[id];if(this.L.has(id)){const o=this.L.get(id);this.L.delete(id);if(o.h){const i=S.kaempfer.indexOf(o.h);if(i>=0)S.kaempfer.splice(i,1)}}continue}
   if(e.d.nieder==null){this.am.delete(id);delete m[id];this.stehtAuf(e)}}},
 // gerettet: aufstehen und langsam heim
 stehtAuf(e){
  const{S,Si}=this.ctx,{P,t}=e,alt=this.L.get(P.d.id);
  if(alt)this.L.delete(P.d.id);
  if(!Si.L.includes(P))return;
  P.folge=0;P.fo=null;
  // die Kampfwaffe bleibt liegen, sonst truege sie jemand im Lager weiter
  alt?.los();t.ding=null;
  S.aufstehen(t,2.6);
  const o=this.laeufer(P),[lx,lz]=S.W.lager;
  o.wohin={x:lx+(ORT.matte.x-1.2),z:lz+3.4};
  if(Math.hypot(o.p.x-lx,o.p.z-lz)>40){const w=this.ctx.W.wegTal('clan',[o.p.x,o.p.z]);if(w)o.pfad={ort:q=>stelleAuf(w,q),s:w.laenge}}
  o.setze('humpelt')},
 humpelt(o){
  const[lx,lz]=this.ctx.S.W.lager,d=Math.hypot(o.p.x-lx,o.p.z-lz);
  if(o.pfad&&(o.pfad.s<=1||d<26)){o.pfad=null;o.wohin={x:lx+(ORT.matte.x-1.2),z:lz+3.4}}
  if(o.pfad&&o.zt>25&&this.unauffaellig(o.p,60)){const q=this.vorLager();if(this.unauffaellig(q,60)){o.p.x=q.x;o.p.z=q.z;o.pfad=null;o.wohin={x:lx+(ORT.matte.x-1.2),z:lz+3.4}}}
  if(!o.pfad&&weit(o.p,o.wohin)<1||o.zt>400)this.frei(o)},
 // wer schwer verletzt ist, sitzt tagsueber am Feuer, statt zu arbeiten; wer nur knapp ueberlebt hat (wund, siehe staemme.js), liegt im Zelt
 schone(){
  const{Si,S,St}=this.ctx,h=S.Uhr.stunde,tag=h>6.5&&h<21;
  for(const P of Si.L){
   const krank=tag&&istErwachsen(P.d)&&P.d.leben<50&&P.d.nieder==null&&P.platz;
   if(krank&&!P.fest){P.fest=P.d.wund>=St.tag&&P.zelt?{ort:P.zelt,tat:'schlaf'}:{ort:P.platz,tat:P.platz.startsWith('sitz')?'sitz':'boden'};P.schont=1}
   else if(!krank&&P.schont){P.fest=null;P.schont=0}}},
 liegende(dt){
  const{S,St,J}=this.ctx;
  for(const e of this.am.values()){
   if((e.ruf-=dt)<0){e.ruf=6+Math.random()*4;if(weit(e.t.g.position,J.p)<60)S.ton.spiel('muehe_'+e.d.w,.4,e.t.g.position,.86)}
   // im Lager hilft nach einer Weile, wer Heilkunde hat und Salbe findet
   if(e.d.nieder<34&&!this.G.some(g=>!g.aus)&&weit(e.t.g.position,J.p)>5){
    const[lx,lz]=S.W.lager,h=St.erwachsene('clan').find(d=>d.amt==='heilkunde'&&d.nieder==null&&d.id!==e.d.id);
    if(h&&Math.hypot(e.t.g.position.x-lx,e.t.g.position.z-lz)<30&&!this.L.get(h.id)?.dabei)St.rette(e.d.id,h.id)}}},
 rette(d,kraut){
  const{D,St,S,J}=this.ctx;
  if(d.nieder==null||d.tot)return;
  if(kraut){if(D.hab('salbe')<1){if(!D.zahle({kraut:3}))return;D.gib('salbe',1)}}
  if(!St.rette(d.id))return;
  S.ton.spiel('schaben',.6,J.p);this.pruefeLiegende()},
 suche(p){
  const{ctx}=this,{t,D,name}=ctx;let b=null,bd=2.5;
  for(const e of this.am.values()){const m=e.t.fall?.mitte||e.t.g.position,d=Math.hypot(m.x-p.x,m.z-p.z);if(d<bd&&e.d.nieder!=null){bd=d;b=e}}
  if(b){
   const n=HTML(name(b.d)),salbe=D.hab('salbe')>0,kraut=D.hab('kraut')>=3;
   if(!salbe&&!kraut)return{art:'retten',text:t('v5.krieger.tun.nichts',n),rang:5};
   return{art:'retten',text:t(salbe?'v5.krieger.tun.retten':'v5.krieger.tun.kraut',n),halten:salbe?2:5,tu:()=>this.rette(b.d,!salbe),rang:5}}
  b=null;bd=2.6;
  for(const o of this.L.values())if(o.zu==='ergibt'&&!o.grausam){const d=weit(o.p,p);if(d<bd){bd=d;b=o}}
  return b&&{art:'verschonen',text:t('v5.krieger.tun.lass.'+b.d.w),tu:()=>this.verschone(b),rang:8}},
 verschone(o){
  const{St,S,ctx}={...this.ctx,ctx:this.ctx};
  if(o.zu!=='ergibt')return;
  if(S.gast){S.mitKampf?.verschone(o.id);S.ton.spiel('erfolg',.35);if(!S.mitglied)ctx.meldung(imSatz(ctx.t,'v5.krieger.verschont.'+o.d.w,o.d.stamm),'gut');return}
  St.verschont(o.id);this.geheHeim(o);S.ton.spiel('erfolg',.35);
  ctx.meldung(imSatz(ctx.t,'v5.krieger.verschont.'+o.d.w,o.d.stamm),'gut')},

 // ---------- Eigener Zug ----------
 // die besten Willigen, zuerst wer das Gespraech fuehrt
 auswahl(ziel,erster,ohne=[]){
  const{St}=this.ctx,v5=this.ctx.v5(),n=zugGroesse(v5);
  const K=St.kaempfer('clan',50).filter(d=>d.zu>=TAL.willig&&!ohne.includes(d.id)),wert=d=>(d.id===erster?9:0)+(d.amt==='kampf'?2:d.amt==='jagd'?1.5:0)+(d.kraft??.5)+d.leben/100;
  return K.sort((a,b)=>wert(b)-wert(a)).slice(0,n).map(d=>d.id)},
 wahl(P,L){
  const{ctx}=this,{t,St,Lb}=ctx,v5=ctx.v5(),d=P.d;
  if(d.stamm!=='clan'||!istErwachsen(d)||ctx.S.mitglied)return;// einen gemeinsamen Zug fuehrt der Gastgeber
  if(this.schar){if(this.schar.L.some(o=>o.id===d.id))L.push({t:t('v5.krieger.zug.umkehren'),f:()=>{Lb.schluss();this.heimkehr()}});return}
  if(!darf(v5,'zug')||!St.kaempfer('clan',50).some(q=>q.id===d.id)||!STAEMME.some(s=>!St.zugGrund(s)))return;
  L.push({t:t('v5.staemme.tun.zug'),f:()=>this.waehleZiel(P)})},
 waehleZiel(P){
  const{ctx}=this,{t,St,Lb}=ctx;
  const Z=STAEMME.filter(s=>!St.zugGrund(s));
  Lb.seite(t('v5.krieger.zug.wohin'),[...Z.map(s=>({t:`${t('v5.staemme.name.'+s)} <small>${t('v5.staemme.lage.'+St.lage('clan',s))}, ${t('v5.krieger.zug.stark',St.kaempfer(s).length)}</small>`,f:()=>this.waehleLeute(P,s,[])})),{t:t('v5.krieger.zug.doch'),f:()=>Lb.schluss()}])},
 waehleLeute(P,ziel,ohne){
  const{ctx}=this,{t,St,Lb,name}=ctx,ids=this.auswahl(ziel,P.d.id,ohne),alle=this.auswahl(ziel,P.d.id).length,L=[];
  if(!ids.length){Lb.seite(t('v5.staemme.grund.will'),[{t:t('v5.krieger.zug.doch'),f:()=>Lb.schluss()}]);return}
  L.push({t:t('v5.krieger.zug.los'),f:()=>{Lb.schluss();this.fuehre(ziel,ids)}});
  // einen anderen statt des Letzten mitnehmen, solange es noch jemanden gibt
  const letzter=ids[ids.length-1],neu=[...ohne,letzter];
  if(this.auswahl(ziel,P.d.id,neu).length===alle)L.push({t:t('v5.krieger.zug.ohne',HTML(name(St.v5.leute[letzter]))),f:()=>this.waehleLeute(P,ziel,neu)});
  L.push({t:t('v5.krieger.zug.doch'),f:()=>Lb.schluss()});
  Lb.seite(imSatz(t,'v5.krieger.zug.wer',ziel,ids.map(id=>HTML(name(St.v5.leute[id]))).join(t('v5.zeichen.liste'))),L)},
 fuehre(ziel,ids){
  const{St,ctx}={...this.ctx,ctx:this.ctx};
  const g=St.zugGrund(ziel,ids);
  if(g){ctx.meldung(ctx.t('v5.staemme.grund.'+g));return false}
  return!!St.fuehre(ziel,ids)},
 greifAn(){
  const{St,S,J}=this.ctx,s=this.schar;
  if(!s||s.z.gekaempft||s.z.zu!=='spieler')return false;
  if(St.ruht(s.z.ziel)){const{t}=this.ctx;this.ctx.meldung(this.ctx.satz(t('v10.netz.sitzRuht',t('v5.staemme.die.'+s.z.ziel))));return false}
  s.befehl='angriff';s.entdeckt=true;S.ton.spiel('kriegsruf_viele',.9,J.p);
  return!!St.greifAn(s.z.id)},
 heimkehr(){
  const{St,ctx}={...this.ctx,ctx:this.ctx},s=this.schar;
  if(!s)return;
  const z=s.z,t=ctx.t;
  this.loeseSchar();
  St.heimkehr(z.id);V5.ruf('zugHeim',z);
  if(z.gekaempft)ctx.karte(t('v5.krieger.zug.heimTitel'),t('v5.krieger.zug.heimText')+(z.ernte?t('v5.zeichen.fuge')+zahlSatz(t,'mitgebracht',z.ernte):''))},
 loeseSchar(){
  const s=this.schar;if(!s)return;
  const L=[...s.L];s.ende();this.schar=null;
  for(const o of L)if(!(o.G&&!o.G.aus)){if(o.P)this.frei(o);else{o.G=null;this.geheHeim(o)}}},
 // R: Angriff und Zu mir im Wechsel
 befehl(){const g=this.G.find(g=>g.ich&&!g.aus);if(this.imNetz().length)return this.nahB?'angriff':'zumir';return g?(g.nahBei?'angriff':'zumir'):this.schar?.nah()?'angriff':null},
 tasten:{KeyR(an){
  if(!an||!this.da()||this.ctx.Lb.rede)return;
  const{S,J,t,meldung}={...this.ctx},L=this.truppe(),g=this.G.find(g=>g.ich&&!g.aus),b=this.befehl(),fern=this.imNetz().length>0;
  if(!L.length)return;
  if(!b){meldung(t('v5.krieger.befehl.keiner'));return}
  if(g)g.nahBei=b==='zumir';
  if(fern){this.nahB=b==='zumir';S.mitKampf?.befehl(this.nahB)}
  S.ton.spiel('kriegsruf_m',.55,J.p,b==='angriff'?1:.85);
  meldung(t('v5.krieger.befehl.'+b),'gut');
  let n=0;for(const o of L)if(o.dabei!==false||o.zu==='folgt'){if(n++<2&&o.K&&(!o.K.art||o.K.art==='bereit')&&b==='angriff'){o.K.ende();o.ruf(.6)}o.F=null;o.denkT=0}
  if(!g&&!fern)this.greifAn()}},
 knoepfe(){const b=this.da()&&this.truppe().length?this.befehl():null;return b?[{code:'KeyR',zeichen:b==='angriff'?'krieg':'folge',text:this.ctx.t('v5.krieger.befehl.'+b)}]:[]},

 // ---------- Raubtiere gegen die Begleitung ----------
 // Wer den Spieler auf der Jagd begleitet, bekommt eine Huelle: Raubtiere koennen ihn waehlen (ki.js), selten und mit Warnung
 huellen(){
  const{S,Si,St,J}=this.ctx;
  for(const P of Si.L){
   const soll=P.folge&&!P.dienst&&istErwachsen(P.d)&&P.d.nieder==null&&!P.d.tot&&this.da();
   let h=this.begl.get(P.d.id);
   if(soll&&!h){
    h=new Kaempfer(S,{t:P.t,d:P.d,partei:'clan',leben:P.d.leben,nieder:1,beiTreffer:(w,n)=>{P.d.leben=Math.max(1,Math.round(w.leben));S.ton.spiel('schmerz_'+P.d.w,.8,w.p)},
     beiTod:(w,zone,von)=>{this.begl.delete(P.d.id);S.ton.spiel('nieder_'+P.d.w,.9,w.p);P.folge=0;P.fo=null;Si.dienst(P,()=>{});P.t.nach=null;St.nieder(P.d.id,'tier',von?.art||null);this.pruefeLiegende()}});
    h.max=P.d.max||100;h.sicher=true;h.wuerfelT=20+Math.random()*40;this.begl.set(P.d.id,h);S.kaempfer.push(h)}
   else if(!soll&&h){this.begl.delete(P.d.id);const i=S.kaempfer.indexOf(h);if(i>=0)S.kaempfer.splice(i,1);if(P.t.huelle===h)P.t.huelle=null}
   if(soll&&h){
    h.v=P.fo?.v||0;h.schutz=1-ruestung.trupp;h.leben=Math.max(1,Math.min(h.max,P.d.leben));
    // hoechstens hin und wieder ist die Begleitung ueberhaupt ein Ziel
    const w=S.tiere.find(w=>w.feind===h&&!w.tot&&/angriff|sprung|kreisen/.test(w.zu));
    if((h.wuerfelT-=.5)<0&&!w){h.wuerfelT=70;h.sicher=Math.random()<.6}
    if(w&&!(this.warnT>J.t)){this.warnT=J.t+25;this.ctx.meldung(/^(wolf|loewe|baer)$/.test(w.art)?this.ctx.t('v5.krieger.raubtier.'+w.art,HTML(this.ctx.name(P.d))):this.ctx.t('v7.trupp.gefahr',this.ctx.t('tier.'+w.art)[0],HTML(this.ctx.name(P.d))),'boese')}}}},

 // ---------- Haken ----------
 schritt(dt){
  const{St,ctx}={...this.ctx,ctx:this.ctx},v5=ctx.v5();
  this.frisch-=dt;
  // Gaeste sehen Abbilder (mitkampf.js). Mit eigenem Clan fuehren sie ihren Zug und ihr Lager nach dem Horn selbst, bis der Kampf beginnt
  if(ctx.S.gast){
   ctx.S.mitKampf?.schritt();
   if(!ctx.S.mitglied){
    this.schar?.schritt(dt);this.abwehr?.schritt(dt);
    if(this.spaeter&&(this.spaeter.t-=dt)<0){const e=this.spaeter.erg;this.spaeter=null;this.ergebnis(e)}
    if((this.hT-=dt)<0){this.hT=.25;this.liste()}}
   this.liegende(dt);return}
  for(let i=this.G.length-1;i>=0;i--)this.G[i]?.schritt(dt);
  for(const m of this.M.values())m.schritt(dt);
  this.schar?.schritt(dt);this.abwehr?.schritt(dt);
  // die Angreifer sind schon zu sehen und fast da: der Kampf beginnt vor dem Lager, nicht erst am Feuer
  const a=v5.alarm;
  if(a&&this.abwehr&&!this.abwehr.kampf){
   const m=this.M.get(a.zug),z=m?.z;
   if(z&&z.zu==='hin'&&m.L.length&&z.strecke-m.s0<30&&!v5.kaempfe.some(k=>k.art==='lager'&&k.b==='clan')){a.um=St.jetzt;St.ankunft(z)}}
  // ebenso vor dem Lager eines anderen Spielers, der schon bereitsteht
  if(v5.sitze)for(const{z,s0,L}of this.M.values())if(z.zu==='hin'&&z.ziel!=='clan'&&!z.hilfe&&St.mensch(z.ziel)&&L.length&&z.strecke-s0<30&&this.stellung(z.ziel)&&!v5.kaempfe.some(k=>k.art==='lager'&&k.b===z.ziel)){St.ankunft(z);break}
  this.liegende(dt);
  if(this.spaeter&&(this.spaeter.t-=dt)<0){const e=this.spaeter.erg;this.spaeter=null;this.ergebnis(e);ctx.S.mitAlle?.({k:'ergebnis',erg:e})}
  if((this.hT-=dt)<0){this.hT=.25;this.liste()}},
 // das Fadenkreuz sagt, wen ein Schuss traefe: Freund oder Feind
 bild(dt){
  if((this.kT=(this.kT||0)-dt)>0)return;
  this.kT=.1;
  let art='';
  if(this.da()&&(this.G.length||this.M.size||this.schar)){
   const{J,S}=this.ctx,a=J.auge(_v),d=J.richtung(),h=Math.hypot(d.x,d.z)||1e-6,ux=d.x/h,uz=d.z/h;let bs=60;
   const pruefe=(p,was)=>{
    const x=p.x-a.x,z=p.z-a.z,s=x*ux+z*uz;
    if(s<.6||s>bs||Math.abs(x*uz-z*ux)>.42)return;
    const y=a.y+d.y/h*s-p.y;
    if(y>-.2&&y<2.1){bs=s;art=was}};
   for(const P of S.Si.L)if(!P.t.weit)pruefe(P.t.g.position,'freund');
   for(const w of S.kaempfer)if(w.d&&w.partei!=='clan'&&!w.tot)pruefe(w.p,w.kopf?.zu==='ergibt'||!this.ctx.St.feind('clan',w.d.stamm)?'freund':'feind');
   for(const o of this.L.values())if(o.hilft||o.schar)pruefe(o.p,'freund')}
  if(art===this.kreuz)return;
  this.kreuz=art;
  const e=document.querySelector('#kreuz');
  e.classList.toggle('kr-freund',art==='freund');e.classList.toggle('kr-feind',art==='feind')},
 selten(){
  const{ctx}=this,{St,S}=ctx,v5=ctx.v5(),alle=this.spieler(),fern=(o,r)=>this.abstand(o.p)>r;
  if(S.gast){
   if(S.mitglied)this.raeumeLeichen();
   else{
    this.verbirg();if(!this.imNetz().length)this.nahB=false;
    // heimgekehrt: Dem Gast sagt das niemand
    for(const o of[...this.L.values()])if(o.P&&o.zuFuss&&!v5.zuege.some(z=>z.leute.includes(o.id)))this.tritEin(o);
    this.weiter();this.anmarsch()}
   this.pruefeLiegende();this.huellen();this.schone();this.verwueste();return}
  // Zuege in Sichtweite
  const Z=[...new Set(alle.flatMap(J=>St.zuegeNahe(J.p.x,J.p.z,this.frisch>0?200:225).map(q=>q.zug)))];
  for(const z of Z)if(!this.M.has(z.id)&&z.zu!=='kampf')this.M.set(z.id,new Marsch(this,z));
  for(const[id,m]of this.M)if(!v5.zuege.includes(m.z)||!Z.includes(m.z)&&m.L.every(o=>fern(o,185))||m.z.zu==='kampf'&&m.L.every(o=>o.G)){
   this.M.delete(id);const L=[...m.L];m.ende();
   for(const o of L)if(!o.G||o.G.aus)if(o.P)this.verstecke(o);else if(fern(o,150))this.frei(o)}
  this.verbirg();this.anmarsch();
  for(const k of[...v5.kaempfe])this.kampfPruefen(k);
  // zu weit fort oder in der Hoehle: der Rest wird gerechnet
  for(const g of[...this.G])if(!g.aus){g.fernT=this.abstand(g.ort)<FERN?0:(g.fernT||0)+.5;if(g.fernT>1.5)this.gibAb(g)}
  if(!v5.alarm&&this.abwehr&&!this.abwehr.kampf&&this.abwehr.zt>2&&!v5.kaempfe.some(k=>k.b==='clan'&&k.art==='lager'))this.abwehr.kampf=true;
  this.weiter();this.pruefeLiegende();this.huellen();this.schone();this.verwueste()},
 // Leute der Sippe, die ohne den Spieler unterwegs sind, fehlen im Lager
 verbirg(){for(const z of this.ctx.v5().zuege)if(z.von==='clan'&&!z.spieler&&z.zu!=='sammeln'&&!this.M.has(z.id))for(const id of z.leute){const P=this.ctx.Si.von(id);if(P&&!this.L.has(id)&&P.d.nieder==null&&this.unauffaellig(P.t.g.position,40))this.verstecke(this.laeufer(P))}},
 tritEin(o,i=0){const q=this.vorLager(i);o.tuer={x:q.x,z:q.z,innen:[q.x,q.z+4]};o.zuFuss=0;this.frei(o)},
 verstecke(o){o.zuFuss=1;o.tuer=null;o.K?.ende();o.verschwinde()},
 gibAb(g){
  const L=g.L.filter(o=>this.L.get(o.id)===o);g.abbruch();
  this.G=this.G.filter(q=>q!==g);
  for(const o of L){if(o.schar&&!g.lager){o.G=null;o.dabei=false;o.setze('folgt');continue}if(o.t.lieg==null)this.frei(o)}},
 // alles abraeumen: Menue, Schlaf, Ohnmacht
 raeume(){
  for(const g of[...this.G])g.abbruch();
  for(const m of this.M.values())m.ende();
  this.schar?.ende();this.abwehr?.ende();
  for(const o of[...this.L.values()])if(o.t.lieg==null)this.frei(o);else this.L.delete(o.id);
  for(const l of this.leichen)if(!l.o.k||l.o.k.wer===this)this.ctx.S.Ko.weg(l.o.k);
  for(const q of this.park)if(q.k.wer===PARK)this.ctx.S.Ko.weg(q.k);
  this.park=[];
  for(const h of this.begl.values()){const L=this.ctx.S.kaempfer,i=L.indexOf(h);if(i>=0)L.splice(i,1);if(h.T.huelle===h)h.T.huelle=null}
  this.G=[];this.M.clear();this.L.clear();this.begl.clear();this.leichen=[];this.schar=this.abwehr=null},
 // Zeitsprung: die Rechnung hat schon alles uebernommen
 zeit(h,sprung){if(sprung){this.raeume();this.frisch=3;this.pruefeLiegende()}},
 // Bevor das Bild wieder hell wird, stehen alle, die man gleich sehen koennte: danach erscheint niemand mehr vor den Augen
 erwacht(){
  const{St,J,S}=this.ctx,sofort=f=>{S.Ko.bild=-1;f()};// noch ist das Bild schwarz: mehr als ein Koerper je Bild ist erlaubt
  if(!this.da()||S.gast)return;
  // ein Ueberfall, der waehrend der Ohnmacht begann, ist vorbei, ehe man zu sich kommt
  for(const k of[...St.v5.kaempfe])if(!k.echt&&k.art==='lager'&&k.b==='clan')St.fertig(k.id,St.rechne(k));
  for(const{zug}of St.zuegeNahe(J.p.x,J.p.z,225))if(zug.zu!=='kampf')this.halteAb(zug);
  this.frisch=3;this.selten();
  for(const m of this.M.values())for(let i=0;i<=m.z.leute.length;i++)sofort(()=>m.schritt(0));
  for(const g of this.G)for(let i=g.rest.length;i>=0;i--)sofort(()=>g.hole());
  this.frisch=0},
 // Ein fremder Zug, der nach dem Zeitsprung zu nah oder im Blick waere, ist noch nicht so weit (oder auf dem Heimweg schon weiter)
 halteAb(z){
  const{St}=this.ctx,W=St.weg(z.von,z.ziel),hin=z.zu==='hin',tempo=TAL.tempo*(hin?1:TAL.heimwaerts);
  const wo=()=>hin?(St.jetzt-z.ab)*tempo:z.s-(St.jetzt-z.um)*tempo,s0=wo();let s=s0;
  if(z.von==='clan'||s<=0)return;
  while(s>0&&z.leute.some((_,i)=>this.imBlick(W.ort(Math.max(0,s+(hin?-1:1)*i*1.9)))))s-=4;
  s=Math.max(0,s);
  if(s===s0)return;
  const h=(s0-s)/tempo;
  if(!hin){z.um-=h;z.an-=h;return}
  z.ab+=h;
  const a=St.v5.alarm;if(a?.zug===z.id)a.um+=h},
 // naeher als ABSTEHEN oder offen im Blickfeld, wenn der Spieler gleich die Augen aufschlaegt
 imBlick(p){
  const{J,W}=this.ctx,dx=p.x-J.p.x,dz=p.z-J.p.z,d=Math.hypot(dx,dz);
  if(d<ABSTEHEN)return true;
  if(d>175||(-Math.sin(J.yaw)*dx-Math.cos(J.yaw)*dz)/d<.45)return false;
  const y0=W.hoehe(J.p.x,J.p.z)+1.66,y1=W.hoehe(p.x,p.z)+1.7;
  for(let k=.06;k<.97;k+=.06)if(W.hoehe(J.p.x+dx*k,J.p.z+dz*k)>y0+(y1-y0)*k)return false;
  return true},
 tag(n){
  const{St,S}=this.ctx;
  for(const s in this.v.lager)if(this.v.lager[s]!==n){delete this.v.lager[s];if(St.steht(s)&&S.Orte.lager[s].n===1)S.Orte.lager[s].zustand(0)}
  if(this.v.schaden&&this.v.schaden!==n)this.v.schaden=0},
 hoert:{
  // Steht dieser Teil nach Fehlern still, bringt die Rechnung die Kaempfe zu Ende
  aus(teil,haken){
   if(teil!=='krieger'||haken!=='schritt')return;
   for(const k of this.ctx.v5().kaempfe)if(k.echt)this.ctx.St.abgeben(k.id);
   this.raeume()},
  alarm(a){
   const{St,S,J}=this.ctx;
   if(St.sprung||S.mitglied||!this.spieler().length)return;
   if(this.abstand({x:S.W.lager[0],z:S.W.lager[1]})<NAH.lager&&!this.abwehr)this.abwehr=new Abwehr(this,a.von)},
  kampf(k){this.kampfPruefen(k)},
  kampfende(erg){
   const k=erg.kampf,{St}=this.ctx,g=this.G.find(g=>g.id===k.id);
   if(g?.aus)return;
   g?.vorbei(erg.sieger===k.a?'a':erg.sieger===k.b?'b':null);
   if(k.a!=='clan'&&k.b!=='clan')return;
   if(k.art==='lager'&&k.b==='clan'&&erg.sieger!=='clan')this.v.schaden=St.tag;
   this.spaeter={erg,t:St.sprung?4.5:1.5}},
  zug(z){
   if(z.spieler&&z.von==='clan'){this.schar=new Schar(this,z);this.ctx.S.ton.spiel('horn_fest',.5);this.ctx.meldung(imSatz(this.ctx.t,'v5.krieger.zug.auf',z.ziel),'gut');this.erklaere()}},
  zugHeim(z){
   if(this.schar?.zid===z.id){this.loeseSchar();return}
   if(z.von==='clan')for(const id of z.leute){const o=this.L.get(id);if(o?.P&&o.zuFuss)this.tritEin(o,z.leute.indexOf(id))}},
  nieder(d){
   if(d.stamm!=='clan'||this.ctx.St.sprung)return;
   this.ctx.tipp('retten',this.ctx.t('v5.krieger.tipp.retten'),{eilt:1,gilt:()=>[...this.am.values()].some(e=>e.d.nieder!=null)});
   if(this.da())this.pruefeLiegende()},
  gerettet(){this.pruefeLiegende()},
  tod(d){
   // stirbt jemand anders als im Kampf, dessen Koerper dieser Teil fuehrt
   const o=this.L.get(d.id);
   if(!o||d.stamm==='clan'||o.t.lieg!=null)return;
   this.L.delete(d.id);o.los();o.t.lodA=1;this.ctx.S.falle(o.t,{});this.leichen.push({o,zeit:0})},
  treffer(e){
   const w=e.w,{St,S}=this.ctx;if(S.gast)return;
   // nur wen dieser Teil fuehrt; um Bewohner im Lager kuemmert sich der Teil fremde
   if(!e.ich||!w?.kopf||!STAEMME.includes(w.d.stamm)||w.partei==='clan'||w.kopf.G&&!w.kopf.G.aus||w.kopf.zu==='ergibt')return;
   St.angriff(w.partei);
   const M=w.kopf.zug;
   if(M)this.feld(M,true);else this.greift(w.partei,true)}},

 // ---------- Anzeige ----------
 gefahr(){
  const{J}=this.ctx;let n=this.ctx.S.gast&&this.kampfNah()?1:0;
  for(const g of this.G)if(!g.aus&&weit(J.p,g.ort)<(g.ich?90:45))n=1;
  if(this.ctx.v5().alarm&&this.abwehr)n=Math.max(n,this.ctx.St.alarmRest()<22?.6:.4);
  for(const m of this.M.values())if(m.merk>.3&&m.d<80&&this.ctx.St.feind('clan',m.z.von))n=Math.max(n,.35+.1*m.merk);
  return[n]},
 marken(){
  const L=[],{St,S}=this.ctx,a=this.ctx.v5().alarm,z=this.schar?.z;
  for(const e of this.am.values()){const p=e.t.g.position;L.push({x:p.x,z:p.z,zeichen:'nieder',text:Math.ceil(this.rest(e.d))+'',farbe:'#ff8a5c'})}
  if(a){const q=this.M.get(a.zug)?.L[0]?.p||St.zugOrt(this.ctx.v5().zuege.find(z=>z.id===a.zug)||{spieler:1})||S.mitOrt?.(a.von);if(q)L.push({x:q.x,z:q.z,zeichen:a.von,farbe:'#ff8a5c'})}
  // ein verbuendetes Lager, das um Hilfe ruft
  const H=this.ctx.v5().hilferuf;if(H)L.push({x:ORTE[H.von][0],z:ORTE[H.von][1],zeichen:H.von,farbe:'#ffd08a'});
  if(z)L.push(z.gekaempft?{x:S.W.lager[0],z:S.W.lager[1],zeichen:'clan'}:{x:ORTE[z.ziel][0],z:ORTE[z.ziel][1],zeichen:z.ziel,farbe:'#ff8a5c'});
  for(const o of this.L.values())if(o.zu==='ergibt')L.push({x:o.p.x,z:o.p.z,zeichen:'bleib'});
  return L},
 ziele(){
  const{ctx}=this,{t,name,J,St}=ctx,L=[],z=this.schar?.z;
  for(const e of this.amBoden())L.push({text:t('v5.krieger.ziel.nieder',HTML(name(e.d)),Math.ceil(this.rest(e.d))),art:'boese',frist:1});
  const g=this.G.find(g=>g.ich&&!g.aus);
  if(g&&!(g.lager&&g.ich==='b')){const s=g.ich==='a'?'b':'a';L.push({text:imSatz(t,'v5.krieger.ziel.kampf',g.k[s],g.zahl(s)),art:'boese'})}
  const N=z&&!g&&this.imNetz().length?[...this.L.values()].filter(o=>o.mitB&&o.dabei&&o.h&&o.h.partei!=='clan').length:0;
  if(N)L.push({text:imSatz(t,'v5.krieger.ziel.kampf',z.ziel,N),art:'boese'});
  else if(z&&!g){
   const n=t('v5.staemme.name.'+z.ziel);
   if(z.gekaempft)L.push(t('v5.krieger.ziel.heim'));
   else if(this.schar.nah())L.push({text:ctx.satz(t('v5.krieger.ziel.nah',n)),art:'boese'});
   else L.push(t('v5.krieger.ziel.hin',n,Math.round(Math.hypot(J.p.x-ORTE[z.ziel][0],J.p.z-ORTE[z.ziel][1])/10)*10))}
  if(this.v.schaden===St.tag&&this.v.schaden)L.push({text:t('v5.krieger.ziel.schaden'),art:'boese'});
  return L},
 // wer am Boden liegt, die knappste Frist zuerst
 amBoden(){return[...this.am.values()].sort((a,b)=>this.rest(a.d)-this.rest(b.d))},
 // Mitkaempfer unter der Zielanzeige
 liste(){
  const{name,t}=this.ctx,L=this.da()?ordneStreiter(this.truppe().filter(o=>o.h)):[],Z=[];
  for(const o of L){
   const nieder=o.d.nieder!=null,p=nieder?0:Math.round(100*o.h.leben/o.h.max),was=nieder?'liegt':!o.dabei&&o.G&&!o.G.aus?'flieht':o.dabei&&o.F?'kaempft':'';
   Z.push(`<li class="${nieder?'kr-liegt':p<35?'kr-schwach':''}"><b>${HTML(name(o.d))}</b><i><u style="width:${p}%"></u></i>${was?`<small>${t('v5.krieger.liste.'+was)}</small>`:''}</li>`)}
  // wer am Boden liegt, gehoert nicht mehr zur Truppe, aber nach vorn in die Liste
  if(L.length)for(const e of this.amBoden().reverse())Z.unshift(`<li class="kr-liegt"><b>${HTML(name(e.d))}</b><i></i><small>${t('v5.krieger.liste.liegt')}</small></li>`);
  // wie viele Platz haben und wo sie stehen, sagt anzeige.js
  streiterListe(this.el,Z)}};
