// Roter Faden: sechs Bitten, die nacheinander zu den neuen Dingen fuehren. Niemand muss, und was schon getan ist, faellt weg.
// v5.faden={reihe:[id],akt:{id,p,ja,seit}|null,fertig:{id:Tag},war:{hoehle,otter,falle,geschenk},ab,dank:{id,p}|null}
import {V5} from './anschluss.js';
import {t,fuell} from './sprache.js';
import {dienste,istErwachsen,stufe} from './personen.js';
import {anlass} from './familie.js';
import {tagVon,RAENGE} from './rang.js';
import {ORTE} from './staemme.js';
import {PORTAL} from './plaetze.js';

const X=(k,...a)=>t('v5.faden.'+k,...a);
const PAUSE=2.5,LIEGT=96,EP=6;// Stunden bis zur naechsten Bitte; so lange wartet eine, bis eine andere drankommt
const SCHRITTE={
 geschenk:{amt:'feuer',fertig:(v,w)=>w.geschenk||Object.keys(v.geschenk).length>0},
 rang:{amt:'aelteste',fertig:v=>v.stand>=1},
 hoehle:{amt:'steinschlag',fertig:(v,w)=>w.hoehle,ort:PORTAL,zeichen:'hoehle'},
 otter:{amt:'heilkunde',fertig:(v,w)=>w.otter,ort:{x:ORTE.otter[0],z:ORTE.otter[1]},zeichen:'otter',ab:v=>!v.staemme.otter.zerfallen},
 falle:{amt:'jagd',fertig:(v,w)=>w.falle||v.fallen.length>0,ab:v=>v.stand>=2},
 // erst bitten, wenn das Winseln zu hoeren war; geschafft ist es, wenn er mitkommt
 welpe:{amt:'kind',fertig:v=>/mit|tot/.test(v.welpe?.st),ab:v=>v.welpe?.st==='bau'}};

// Wie die Leute jemanden ansprechen, der etwas gilt; nur wenn sonst nichts anliegt
const rangGruss=(v,d)=>{
 if(v.stand<1||d.stamm!=='clan'||!istErwachsen(d)||Math.random()>.35)return null;
 const L=t('v5.blaetter.gruss.'+RAENGE[v.stand].id);
 return[L[Math.floor(Math.random()*L.length)]]};

export const faden={
 name:'faden',ctx:null,
 bereit(ctx){this.ctx=ctx;this.stand()},
 get v(){return this.ctx.v5()},
 stand(){return this.v.faden??={reihe:Object.keys(SCHRITTE),akt:null,fertig:{},war:this.v.willkommen?{geschenk:1}:{},ab:0,dank:null}},
 // Wer die Bitte vortraegt; null: es ist niemand da
 geber(id){
  const v=this.v,amt=SCHRITTE[id].amt,L=Object.values(v.leute).filter(d=>d.stamm==='clan'&&!d.heim&&!d.tot&&d.id!=='du');
  if(amt==='kind'){const K=L.filter(d=>stufe(d)==='kind'||stufe(d)==='jugend');if(K.length)return(K.find(d=>d.id==='lumi')||K[0]).id}
  return dienste(v)[amt]||L.find(istErwachsen)?.id||null},
 // hat das Spiel schon richtig begonnen? Erst kommen die ersten Schritte aus V4
 bereitFuer(){const{D}=this.ctx;return!!D.v.geredet.oruna&&(D.v.tag>=2||Object.keys(D.v.erl).some(id=>D.auf(id)?.typ!=='rede'))},
 selten(){
  const{S,St,Lb,J}=this.ctx,v=this.v,F=this.stand(),war=F.war,jetzt=St.jetzt;
  if(S.Orte.innen)war.hoehle=1;
  if(!war.otter&&Math.hypot(J.p.x-ORTE.otter[0],J.p.z-ORTE.otter[1])<38)war.otter=1;
  if(v.fallen.length)war.falle=1;
  if(F.akt){
   const A=F.akt,s=SCHRITTE[A.id];
   if(s.fertig(v,war)){this.fertig(A);return}
   if(s.ab&&!s.ab(v)||!v.leute[A.p]||v.leute[A.p].tot){
    const p=this.geber(A.id);
    if(s.ab&&!s.ab(v)||!p){F.akt=null;return}
    A.p=p}
   if(jetzt-A.seit>LIEGT&&!A.ja){F.akt=null;F.reihe.push(...F.reihe.splice(F.reihe.indexOf(A.id),1));F.ab=jetzt+PAUSE}
   return}
  if(jetzt<F.ab||!this.bereitFuer())return;
  // Was von selbst geschah, braucht keine Bitte mehr
  for(const id of[...F.reihe])if(SCHRITTE[id].fertig(v,war)){F.reihe.splice(F.reihe.indexOf(id),1);F.fertig[id]=tagVon(v)}
  const id=F.reihe.find(id=>!SCHRITTE[id].ab||SCHRITTE[id].ab(v)),p=id&&this.geber(id);
  if(p){F.akt={id,p,ja:0,seit:jetzt};Lb.G.ziel?.()}},
 fertig(A){
  const{D,St,S,meldung}=this.ctx,F=this.stand();
  F.akt=null;F.fertig[A.id]=tagVon(this.v);F.reihe=F.reihe.filter(x=>x!==A.id);F.ab=St.jetzt+PAUSE;F.dank={id:A.id,p:A.p};
  D.ep(EP);
  anlass(this.v,A.p,'auftrag');
  // Der Rang selbst bringt kein Ansehen
  if(A.id!=='rang')St.ansehen('auftrag');
  S.ton.spiel('erfolg',.5);
  meldung(`${X('geschafft')}${t('v5.zeichen.fuge')}${X('ziel.'+A.id)} &nbsp; ${t('ruf.ep',EP)}`,'gut');
  this.ctx.Lb.G.ziel?.()},
 text(id){return X('bitte.'+id)},
 gruss(P){
  const F=this.stand();
  if(F.dank?.p===P.d.id){const id=F.dank.id;F.dank=null;return[X('dank.'+id)]}
  return F.akt&&!F.akt.ja&&F.akt.p===P.d.id?[X('ruf')]:rangGruss(this.v,P.d)},
 wahl(P,L){
  const F=this.stand(),A=F.akt,{Lb,S}=this.ctx;
  if(!A||A.p!==P.d.id)return;
  if(A.ja){L.unshift({t:X('ziel.'+A.id),f:()=>Lb.anfang(X('mehr.'+A.id))});return}
  L.unshift({t:X('frage'),f:()=>Lb.seite(this.text(A.id),[
   {t:X('ja'),f:()=>{A.ja=1;A.seit=this.ctx.St.jetzt;S.ton.spiel('fund',.4);this.ctx.sichern();Lb.schluss();Lb.G.ziel?.()}},
   {t:X('nein'),f:()=>{F.akt=null;F.reihe.push(...F.reihe.splice(F.reihe.indexOf(A.id),1));F.ab=this.ctx.St.jetzt+PAUSE*4;Lb.anfang(X('schade'));Lb.G.ziel?.()}}])})},
 // Schlafende und wer auf einem Zug ist, kann man nicht ansprechen: solange stehen sie auch nicht als Ziel da
 fort(id){const P=this.ctx.Si.von(id);return!P||P.t.weit||this.ctx.St.unterwegs().has(id)},
 ziele(){
  const A=this.stand().akt;
  return!A||A.ja&&A.id==='welpe'||!A.ja&&this.fort(A.p)?[]:[{text:A.ja?X('ziel.'+A.id):fuell(X('sprechen'),{name:this.ctx.name(A.p)}),art:A.ja?'':'gut'}]},
 marken(){
  const A=this.stand().akt;
  if(!A)return[];
  if(A.ja){const s=SCHRITTE[A.id];return s.ort?[{x:s.ort.x,z:s.ort.z,zeichen:s.zeichen,text:'',farbe:'#ffd08a'}]:[]}
  const P=this.ctx.Si.von(A.p);
  return P&&!this.fort(A.p)?[{x:P.t.g.position.x,z:P.t.g.position.z,zeichen:'mund',text:'',farbe:'#ffd08a'}]:[]},
 hoert:{geschenk(){this.stand().war.geschenk=1}}};
