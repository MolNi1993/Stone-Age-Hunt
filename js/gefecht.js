// Ein laufender Kampf mit Koerpern. Uebernimmt einen Kampf der Stammesrechnung (St.kampf), holt die Leute beider Seiten auf die Buehne,
// verteilt Angriffsmarken, prueft den Mut und das Ende und gibt das Ergebnis zurueck. Endet immer: spaetestens nach GRENZE Sekunden zieht der Angreifer ab.
// Was zaehlt, steht zu jedem Zeitpunkt in den Datensaetzen: Leben, Gefallene und Geflohene. Bricht der Kampf ab (Schlaf, Tod, Hoehle, Ferne),
// rechnet die Stammesrechnung von dort aus weiter.
import {TAFEL} from './stammtafel.js';import {ruestung} from './ruestung.js';import {STAEMME,TAL} from './staemme.js';
import {Q} from './kern.js';import {streiter} from './menge.js';
import {GRAD,weit} from './streiter.js';import {istSpieler,parteiVon} from './kampf.js';

// Wer ein Lager ueberfaellt, traegt dicke Felle: Anteil des Schadens, den der Spieler durchbringt, je Schwierigkeit.
// Gegen eine Uebermacht schicken die Staemme ihre Zaehesten (zaeh), sonst waere ein grosses Lager nie in Gefahr
const FELLE=[.60,.41,.43];
// Dasselbe fuer die Verteidiger der Sippe. Hoeher, sonst faellt das ganze Lager, waehrend der Spieler nur zusieht
const WEHR=[.85,.67,.70];
// Auch im Feld und im eigenen Lager halten Gegner des Spielers mehr aus als Fremde untereinander: allein gegen sechs ist kein Kampf, den man gewinnt
const FELD=[.80,.62,.52];
// Zieht die Sippe selbst aus, ist sie geruestet. Gemessen: So gewinnt sie im Feld etwa so oft wie in der Rechnung
const AUSZUG=.70;
// Das Lager der Sippe: Gegen viele Verteidiger schlagen die Angreifer haerter zu (WUT mal fehlende Staerke, nicht gegen den Spieler),
// und der Mut wankt frueher (HALT: ab diesem Anteil), sonst gewinnt ein grosses Lager jeden Kampf ohne den Spieler
const WUT=[.9,1.35,1.2],HALT=[.6,.65,.65];
const GRENZE={lager:150,feld:100},MIT={niedrig:6,mittel:8,hoch:10,ultra:10};// Sekunden; Koerper je Seite hoechstens

export class Gefecht{
 constructor(K_,k){
  const S=K_.ctx.S;
  Object.assign(this,{K_,S,St:K_.ctx.St,k,id:k.id,L:[],rest:[],leute:{},zeit:0,pT:0,aus:false,sieger:undefined,ort:{x:k.ort[0],z:k.ort[1]},lager:k.art==='lager',
   ich:k.a==='clan'?'a':k.b==='clan'?'b':K_.ctx.St.buende?.seite(k)??null,wer:{},s_:{},ichUm:0,schussT:0,um:new Map,vorher:new Map,zugleich:GRAD[K_.grad()].zugleich,marken:new Map,abzug:false,sammeln:0});
  for(const s of['a','b'])for(const id of k[s==='a'?'A':'B'])this.rest.push({id,s});
  // Nach Menue oder Neuladen geht derselbe Kampf weiter: Anfangsstaerke und Frist bleiben, wie sie waren
  const[a0,b0]=k.stark||[0,0];
  this.am={a:Math.max(a0,k.A.length),b:Math.max(b0,k.B.length)};this.bisher=k.zeit||0;
  // heim: ein Lager, das ein Mensch fuehrt; duell: Menschen auf beiden Seiten, da gleicht nichts aus
  this.heim=this.lager&&this.St.mensch(k.b);this.duell=this.St.mensch(k.a)&&this.St.mensch(k.b);
  // Im eigenen Lager gehen auch auf schwer hoechstens zwei zugleich auf den Spieler los, sonst liegt er nach Sekunden
  if(this.heim)this.zugleich=Math.min(2,this.zugleich);
  this.zaeh=this.duell?1:Math.min(1,Math.max(.65,(this.am.a+1.5)/(this.am.b+1)));
  this.wut=this.heim?1+WUT[K_.grad()]*(1-this.zaeh):1;
  // Raben kommen nachts im Dunkeln heran und schiessen sofort, alle anderen stellen sich erst auf
  this.still=TAFEL[k.a]?.nacht&&S.nacht||!!k.leise;
  if(this.heim&&!this.duell&&!this.still&&(k.b==='clan'?!K_.abwehrSpaet():K_.stellung(k.b)))this.sammeln=9;
  if(this.lager){const m=K_.lagerVon(k.b);this.ort.x=m.x;this.ort.z=m.z+(this.heim?8:0)}}
 // ---- Die Spieler, jeder fuer seinen Clan ----
 // zeit: Sekunden dabei, mit: hat mitgekaempft, da: steht noch im Kampf, allein: Sekunden ohne eigene Leute, nah: ruft seine Leute zu sich
 bei(c='clan'){return this.wer[c]??={zeit:0,mit:false,da:false,allein:0,nah:false}}
 get mitIch(){return this.bei().mit}
 set mitIch(x){this.bei().mit=x}
 get ichDa(){return this.bei().da}
 set ichDa(x){this.bei().da=x}
 get nahBei(){return this.bei().nah}
 set nahBei(x){this.bei().nah=x}
 // Auf welcher Seite steht der Clan c? 'a', 'b' oder null
 seiteVon(c){if(c==='clan')return this.ich;const k=this.k;return this.s_[c]!==undefined?this.s_[c]:this.s_[c]=c===k.a?'a':c===k.b?'b':this.St.mensch(c)?this.St.buende?.seite(k,c)??null:null}
 // kaempft hier jemand mit, der einen Menschen als Gegner hat?
 get menschen(){return!!this.ich||this.St.mensch(this.k.a)||this.St.mensch(this.k.b)||this.St.fern().some(c=>this.seiteVon(c))}
 // Der Spieler, der o gerade zu sich ruft (Taste R), oder null. Verbuendete folgen jedem auf ihrer Seite, die Leute eines Spielers nur ihm
 ruftZu(o){
  for(const c in this.wer){
   if(!this.wer[c].nah||this.seiteVon(c)!==o.s||o.d.stamm!==c&&this.St.mensch(o.d.stamm))continue;
   const j=c==='clan'?this.S.J:this.K_.spielerVon(c,o.p);if(j)return j}
  return null}
 seite(s){return this.L.filter(o=>o.s===s&&o.dabei)}
 zahl(s){return this.L.reduce((n,o)=>n+(o.s===s&&o.dabei?1:0),0)+this.rest.reduce((n,r)=>n+(r.s===s?1:0),0)}
 // Koerper nach und nach auf die Buehne; wer schon einen Streiter hat, macht sofort mit
 hole(){
  for(let i=0;i<this.rest.length;i++){
   const r=this.rest[i],d=this.St.v5.leute[r.id];
   if(!d||d.tot||d.nieder!=null){this.rest.splice(i--,1);continue}
   const da=this.K_.L.get(r.id);
   // gerade erst gerettet: kaempft nicht. Wer nur auf dem Weg ins Zelt war, kommt mit der Waffe wieder heraus
   if(da&&!da.h){if(da.zu==='humpelt')this.rest.splice(i--,1);else this.K_.frei(da);continue}
   if(da){this.rest.splice(i--,1);if(da.zuFuss)this.versetze(da,r);this.nimm(da,r.s);continue}
   if(this.zahlDa(r.s)>=streiter(MIT[Q.name]||10)+(d.stamm==='clan'?4:0)&&(d.stamm!=='clan'||d.vt))continue;
   const o=this.K_.streiter(d,()=>this.K_.auftritt(this,r));
   if(!o)continue;
   if(o.raus){o.raus=false;o.heraus()}
   else if(!this.lager&&this.St.mensch(d.stamm)&&weit(o.p,this.ort)>60)this.versetze(o,r);
   this.rest.splice(i,1);this.nimm(o,r.s);return}}
 // Leute der Sippe haben immer einen Koerper. Ziehen sie ohne den Spieler, steht er noch im Lager
 versetze(o,r){
  const q=this.K_.auftritt(this,r);o.zuFuss=0;
  if(!q)return;
  o.p.x=q.x;o.p.z=q.z;o.yaw=q.yaw??o.yaw;o.t.v=0;o.weg=null;
  if(o.t.weit){o.t.weit=false;o.t.g.visible=true}}
 zahlDa(s){return this.L.reduce((n,o)=>n+(o.s===s&&o.dabei?1:0),0)}
 nimm(o,s){
  o.G=this;o.s=s;o.dabei=true;o.F=null;o.h.partei=this.k[s];o.h.schutz=this.fell(s)*(s!==undefined&&this.k[s]==='clan'&&o.P?.folge?1-.6*ruestung.trupp:1);o.h.schutzIch=this.fell(s,true);o.pause=Math.random()*1.6+(this.k.leise&&s==='b'?2+Math.random()*3.5:0);
  if(o.t.weit)o.heraus();
  if(!o.t.wa||!['speer','keule','axt','bogen'].includes(o.t.wa))o.ruest(this.K_.waffe(o.d));
  else if(o.t.wa==='bogen')o.bogner=true;
  if(this.burg?.q===s||s==='b'&&this.ohneHorn)this.wache(o);
  this.L.push(o);const br=o.last?.wer[0]?.ich&&this.S.W.sturm?.brief(o);if(br)o.br=br;o.setze(br?'bricht':this.sammeln>0&&s==='a'?'stellt':o.wacht?'turm':'nah')}
 // Das befestigte Lager eines Stamms, um das es hier geht, und seine Seite q: im Lagerkampf b. Gehen die Bewohner auf den Spieler los, der vor
 // ihrer Wand steht, sind sie die Angreifer, dann a
 get burg(){
  if(this.burg_!==undefined)return this.burg_;const q=this.lager?'b':'a',id=this.k[q];
  if(this.heim&&this.lager||this.St.mensch(id)||!STAEMME.includes(id))return this.burg_=null;const m=this.K_.lagerVon(id);
  return this.burg_=m&&weit(m,this.ort)<95?{q,ort:{x:m.x,z:m.z}}:null}
 // Ueberfall auf das eigene Lager, ohne dass jemand das Horn geblasen hat (oder mitten im Kampf geladen): Es gibt keine geordnete Abwehr
 // (trupp.js), Turm und Torhaus besetzen die Verteidiger dann selbst
 get ohneHorn(){return this.lager&&this.k.b==='clan'&&!this.S.gast&&!this.K_.abwehr?.L.some(q=>q.h)}
 // Ein Stamm stellt in seinem befestigten Lager je einen auf Turm und Torhaus, auf den Turm mit dem Bogen
 wache(o){
  if(o.wacht||this.am[o.s]<4)return;this.posten??=[...this.S.W.wall?.posten(this.burg?.ort||{x:this.S.W.lager[0],z:this.S.W.lager[1]})||[]];const q=this.posten[0];if(!q)return;
  // Wer schon einen Bogen hat, geht zuerst. Ist keiner mehr uebrig, holt sich der Naechste einen
  if(o.t.wa!=='bogen'&&this.rest.some(r=>r.s===o.s&&this.K_.waffe(this.St.v5.leute[r.id]||o.d)==='bogen'))return;
  this.posten.shift();o.wacht=q;if(q.art==='turm'?o.t.wa!=='bogen':!/speer|bogen/.test(o.t.wa))o.ruest(q.art==='turm'?'bogen':'speer')}
 // Die Verteidiger eines Stamms warten nicht ewig hinter der Wand: Sind sie deutlich mehr oder ist draussen nur noch der Spieler, kommen sie heraus
 ausfall(){
  const{q,ort}=this.burg,g=q==='a'?'b':'a',M=this.S.W.wall,s=M?.geschuetzt(ort);if(!s||s.offen||this.lager&&this.zeit<15)return;
  const a=this.zahl(g),B=this.L.filter(o=>o.s===q&&o.dabei&&!o.wacht&&weit(o.p,s.p)<s.p.r),b=B.length;
  if(this.L.some(o=>o.s===g&&o.dabei&&weit(o.p,s.p)<s.p.r-.5)||b<2)return;
  this.rausT=Math.max(0,(this.rausT||0)+(b>=a*1.7+1?.25:-.25));if(this.rausT<(a?24:this.lager?8:4))return;this.rausT=0;M.ausfall(s,12);B.slice(0,2).forEach(o=>o.ruf(1))}
 // Anteil des Schadens, der bei Seite s ankommt
 fell(s,ich=false){
  const g=this.K_.grad();
  if(this.heim&&!this.duell)return s==='a'?(ich?FELLE:WEHR)[g]*this.zaeh:1;
  return this.St.mensch(this.k[s])?AUSZUG:this.menschen?FELD[g]:1}
 // Angreifer stellen sich erst nebeneinander auf und stuermen dann zusammen
 reihe(o){
  const L=this.L.filter(q=>q.s==='a'&&q.dabei),i=L.indexOf(o),{x:lx,z:lz}=this.K_.lagerVon(this.k.b),W=this.St.weg(this.k.a,this.k.b),q=W.ort(Math.max(0,W.laenge-13)),l=Math.hypot(q.x-lx,q.z-lz)||1,b=(i-(L.length-1)/2)*2.4;
  return{x:q.x-(q.z-lz)/l*b,z:q.z+(q.x-lx)/l*b,yaw:Math.atan2(lx-q.x,lz-q.z)}}
 // ---- Angriffsmarken: hoechstens zugleich Angreifer im Nahkampf an einem Ziel ----
 nimmMarke(o,F){
  let n=0;
  for(const F2 of this.marken.values())if(F2===F)n++;
  if(n>=(istSpieler(this.S,F)?this.zugleich:2))return false;
  this.marken.set(o,F);o.marke=F;return true}
 gib(o){this.marken.delete(o)}
 // Pfeile auf den Spieler kommen nacheinander, nie als Salve
 darfSchiessen(){if(this.schussT>0)return false;this.schussT=1.7/this.zugleich;return true}
 // darf o den Spieler angreifen?
 gegenIch(o,J=this.K_.naechster(o.p)){
  if(!J||J.leben<=0||!J.an||J.unter||J===this.S.J&&this.S.Orte.innen)return false;
  const c=parteiVon(J),s=this.seiteVon(c);
  if(s)return o.s!==s&&weit(J.p,this.ort)<75;
  return this.St.feind(c,o.d.stamm)&&(o.sauer>0||weit(J.p,o.p)<16)}

 // ---- Verluste ----
 faellt(o,von){
  o.dabei=false;o.lass();
  const ich=istSpieler(this.S,von),wer=ich?this.K_.nameVon(von):von?.d?.id||von?.partei||von?.art||null,clan=this.St.mensch(o.d.stamm);
  this.leute[o.id]={leben:0,lage:clan?'nieder':'tot',von:wer};
  if(ich){this.bei(parteiVon(von)).mit=true;this.k.traf=1}
  if(clan)this.St.nieder(o.id,'kampf',wer);
  // in eine Grube gefallen: verletzt aus dem Kampf, aber am Leben
  else if(o.h.ausfall){this.leute[o.id].lage='flieht';this.St.ausKampf(o.id)}
  else{(this.k.tote??=[]).push(o.id);this.St.tod(o.id,'kampf',wer)}
  this.mutprobe(o.s)}
 // gibt auf oder laeuft davon; das Leben steht im Datensatz. Fuer die Rechnung zaehlt er nicht mehr mit. Wer aus dem eigenen Lager ins Zelt geflohen ist (weg),
 // bleibt auch nach Menue und Neuladen darin
 weicht(o,wie){
  if(!o.dabei)return;
  o.dabei=false;o.lass();o.K.ende();
  this.leute[o.id]={leben:o.h.leben,lage:wie,von:null};
  const mensch=this.St.mensch(o.d.stamm),daheim=this.heim&&o.s==='b';
  if(!mensch||daheim)this.St.ausKampf(o.id);
  if(mensch&&daheim)(this.k.weg??=[]).push(o.id);
  if(wie==='ergeben'){o.h.nurVon=this.S.J;o.setze('ergibt')}
  else this.K_.fliehe(o,this)}
 // zu viele der Seite fehlen: haelt der Rest stand?
 mutprobe(s){
  const L=this.seite(s),n=this.zahl(s);
  if(!n||n>this.am[s]*(this.heim&&s==='b'?HALT[this.K_.grad()]:TAL.halt))return;
  const mit=this.K_.spieler().length&&Object.keys(this.wer).some(c=>this.wer[c].zeit>4&&this.seiteVon(c)===s)?.14:0;
  // Im eigenen Lager entscheidet jeder fuer sich, sonst stuende der Spieler auf einen Schlag allein da
  if(this.heim&&s==='b'){for(const o of L)if(Math.random()>(o.d.mut??.5)*.8+mit)this.weicht(o,'flieht');return}
  const mut=L.reduce((m,o)=>m+(o.d.mut??.5),0)/Math.max(1,L.length)*.8+mit;
  if(Math.random()>mut)for(const o of L)this.weicht(o,'flieht')}
 // schwer verletzt: aufgeben oder fliehen
 schwer(o){
  const allein=this.zahl(o.s)===1,um=this.L.filter(q=>q.s!==o.s&&q.dabei&&weit(q.p,o.p)<7).length+this.K_.spieler().filter(J=>weit(J.p,o.p)<7&&this.gegenIch(o,J)).length;
  if(!this.St.mensch(o.d.stamm)&&Math.random()<(allein&&um?.6:TAL.ergibt))this.weicht(o,'ergeben');else this.weicht(o,'flieht')}

 // ---- Ablauf ----
 schritt(dt){
  this.zeit+=dt;this.schussT-=dt;
  if(this.aus)return;
  if(this.sammeln>0){
   const A=this.L.filter(o=>o.s==='a'&&o.dabei);
   this.sammeln-=dt;
   if(A.length&&A.every(o=>o.zu!=='stellt'||o.steht_)||A.some(o=>o.h.wund)||this.sammeln<=0){
    this.sammeln=0;A.forEach((o,i)=>{if(o.zu==='stellt')o.setze('nah');if(i<3)o.ruf(1)})}}
  this.hole();this.S.W.wall?.belagerung(this,dt);
  if((this.pT-=dt)>0)return;
  this.pT=.25;this.k.zeit=this.bisher+this.zeit;
  const J=this.S.J,alle=this.K_.spieler();
  for(const o of this.L)o.um=0;
  this.ichUm=0;this.um.clear();this.vorn=this.L.some(o=>o.dabei&&o.s==='b'&&!o.huete);
  for(const o of this.L)if(o.dabei){if(istSpieler(this.S,o.F)){this.um.set(o.F,(this.um.get(o.F)||0)+1);if(o.F===J)this.ichUm++}else if(o.F?.kopf)o.F.kopf.um++}
  // jeder Clan, dessen Spieler auf einer Seite steht
  const mit=new Map;if(this.ich)mit.set('clan',[]);
  for(const j of alle){const c=parteiVon(j);if(this.seiteVon(c))mit.has(c)?mit.get(c).push(j):mit.set(c,[j])}
  for(const c in this.wer)if(!mit.has(c))this.wer[c].da=false;
  for(const[c,A]of mit){
   const w=this.bei(c),nah=r=>A.some(j=>weit(j.p,this.ort)<r);
   if(nah(28))w.zeit+=.25;
   if(w.zeit>8)w.mit=true;
   w.da=nah(this.lager?45:60)}
  // hat der Spieler im Kampf etwas abbekommen? Wer unverletzt davonkommt, ohne zu treffen, hat keinen Kampf verloren (staemme.js folgen)
  for(const j of[J,...this.S.gaeste||[]])if(this.seiteVon(parteiVon(j))){if(j.leben<(this.vorher.get(j)??j.leben)-.5)this.k.traf=1;this.vorher.set(j,j.leben)}
  if(this.heim&&this.sammeln<=0)this.rufeVor();else if(this.burg)this.ausfall();
  // allein gelassene Angreifer im Lager nehmen sich, was sie wollen
  for(const[c,A]of mit){
   const s=this.seiteVon(c),w=this.wer[c];if(!w.da||this.zahl(s))continue;
   w.allein+=this.L.some(o=>o.dabei&&o.s!==s&&A.some(j=>weit(o.p,j.p)<13))?.06:.25;
   if(this.lager&&s==='b'&&w.allein>14)w.da=false}
  this.pruefe()}
 // Wer die Zelte huetet, kommt nach vorn, sobald dort mehr Angreifer als eigene Leute stehen, einer nach dem anderen. Einer bleibt bei den Kindern,
 // solange es geht. Vorher standen in einem grossen Lager vier vorn, und die Haelfte sah zu, bis die vier gefallen waren
 rufeVor(){
  const B=this.L.filter(o=>o.s==='b'&&o.dabei),H=B.filter(o=>o.huete);
  const vorn=B.length-H.length+this.K_.spieler().filter(J=>weit(J.p,this.ort)<28&&this.seiteVon(parteiVon(J))==='b').length;
  if(H.length<2||vorn>=this.zahl('a'))return;
  const A=this.L.filter(o=>o.s==='a'&&o.dabei),nah=o=>Math.min(...A.map(q=>weit(q.p,o.p)));
  if(A.length)H.sort((x,y)=>nah(x)-nah(y))[0].huete=false}
 pruefe(){
  let a=this.zahl('a'),b=this.zahl('b');
  for(const c in this.wer)if(this.wer[c].da){const s=this.seiteVon(c);if(s==='a')a++;else if(s)b++}
  // eine Palisade kostet die Angreifer Zeit
  if(this.k.zeit>GRENZE[this.lager?'lager':'feld']+(this.wall??=this.S.W.wall?.geschuetzt(this.ort)?80:0)&&!this.abzug){
   // zu lange: der Angreifer zieht ab, auf freiem Feld beide
   this.abzug=true;
   for(const o of[...this.L])if(o.dabei&&(o.s==='a'||!this.lager)&&!this.St.mensch(o.d.stamm))this.weicht(o,'flieht');
   this.ende(this.lager?'b':null);return}
  if(a&&b)return;
  this.ende(a?'a':b?'b':this.lager?'b':null)}
 ende(sieger){
  this.aus=true;this.sieger=sieger;
  for(const o of this.L)if(o.dabei){o.lass();this.leute[o.id]={leben:o.h.leben,lage:'steht',von:null}}
  for(const r of this.rest)this.leute[r.id]={leben:this.St.v5.leute[r.id].leben,lage:'steht',von:null};
  this.rest=[];
  // wer schon wieder aufgestanden ist, weil ihm jemand half, faellt am Ende nicht ein zweites Mal
  for(const[id,x]of Object.entries(this.leute)){const d=this.St.v5.leute[id];if(x.lage==='nieder'&&d&&!d.tot&&d.nieder==null)this.leute[id]={leben:d.leben,lage:'steht',von:null}}
  // welche anderen Spieler mitgekaempft haben, und auf welcher Seite
  const mit=Object.fromEntries(Object.keys(this.wer).filter(c=>c!=='clan'&&this.wer[c].mit&&this.seiteVon(c)).map(c=>[c,this.seiteVon(c)]));
  const erg=this.St.fertig(this.id,{sieger,spieler:this.mitIch?this.ich:null,...Object.keys(mit).length?{mit}:{},gnade:false,leute:this.leute});
  this.K_.nachKampf(this,erg)}
 // die Rechnung hat ihn beendet, waehrend hier noch gekaempft wurde (Zeitsprung, Frist): wer noch steht, hoert auf
 vorbei(sieger){
  if(this.aus)return;
  this.aus=true;this.sieger=sieger;this.rest=[];
  for(const o of this.L)if(o.dabei&&(o.d.tot||o.d.nieder!=null)){o.dabei=false;o.lass();o.F=null}
  this.K_.nachKampf(this,null)}
 // zurueck an die Rechnung, so wie es gerade steht
 abbruch(){
  if(this.aus)return;
  this.aus=true;
  for(const o of this.L)if(o.dabei)o.d.leben=Math.max(1,Math.round(o.h.leben));
  if(!this.St.sprung)this.St.abgeben(this.id)}}
