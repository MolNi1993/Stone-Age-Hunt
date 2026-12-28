// Ein laufender Kampf mit Koerpern. Uebernimmt einen Kampf der Stammesrechnung (St.kampf), holt die Leute beider Seiten auf die Buehne,
// verteilt Angriffsmarken, prueft den Mut und das Ende und gibt das Ergebnis zurueck. Endet immer: spaetestens nach GRENZE Sekunden zieht der Angreifer ab.
// Was zaehlt, steht zu jedem Zeitpunkt in den Datensaetzen: Leben, Gefallene und Geflohene. Bricht der Kampf ab (Schlaf, Tod, Hoehle, Ferne),
// rechnet die Stammesrechnung von dort aus weiter.
import {ruestung} from './ruestung.js';import {TAL} from './staemme.js';
import {Q} from './kern.js';
import {GRAD,weit} from './streiter.js';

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
   ich:k.a==='clan'?'a':k.b==='clan'?'b':null,mitIch:false,dabeiT:0,nahBei:false,alleinT:0,ichUm:0,schussT:0,zugleich:GRAD[K_.grad()].zugleich,marken:new Map,abzug:false,sammeln:0});
  for(const s of['a','b'])for(const id of k[s==='a'?'A':'B'])this.rest.push({id,s});
  // Nach Menue oder Neuladen geht derselbe Kampf weiter: Anfangsstaerke und Frist bleiben, wie sie waren
  const[a0,b0]=k.stark||[0,0];
  this.am={a:Math.max(a0,k.A.length),b:Math.max(b0,k.B.length)};this.bisher=k.zeit||0;
  this.heim=this.lager&&k.b==='clan';
  // Im eigenen Lager gehen auch auf schwer hoechstens zwei zugleich auf den Spieler los, sonst liegt er nach Sekunden
  if(this.heim)this.zugleich=Math.min(2,this.zugleich);
  this.zaeh=Math.min(1,Math.max(.65,(this.am.a+1.5)/(this.am.b+1)));
  this.wut=this.heim?1+WUT[K_.grad()]*(1-this.zaeh):1;
  // Raben kommen nachts im Dunkeln heran und schiessen sofort, alle anderen stellen sich erst auf
  this.still=k.a==='raben'&&S.nacht;
  if(this.lager&&k.b==='clan'&&!K_.abwehrSpaet()&&!this.still)this.sammeln=9;
  if(this.lager&&k.b!=='clan'){const o=S.Orte.lager[k.b];this.ort.x=o.x;this.ort.z=o.z}
  else if(this.lager){[this.ort.x,this.ort.z]=S.W.lager;this.ort.z+=8}}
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
   if(this.zahlDa(r.s)>=(MIT[Q.name]||8)+(d.stamm==='clan'?4:0)&&(d.stamm!=='clan'||d.vt))continue;
   const o=this.K_.streiter(d,()=>this.K_.auftritt(this,r));
   if(!o)continue;
   if(o.raus){o.raus=false;o.heraus()}
   else if(!this.lager&&d.stamm==='clan'&&weit(o.p,this.ort)>60)this.versetze(o,r);
   this.rest.splice(i,1);this.nimm(o,r.s);return}}
 // Leute der Sippe haben immer einen Koerper. Ziehen sie ohne den Spieler, steht er noch im Lager
 versetze(o,r){
  const q=this.K_.auftritt(this,r);o.zuFuss=0;
  if(!q)return;
  o.p.x=q.x;o.p.z=q.z;o.yaw=q.yaw??o.yaw;o.t.v=0;o.weg=null;
  if(o.t.weit){o.t.weit=false;o.t.g.visible=true}}
 zahlDa(s){return this.L.reduce((n,o)=>n+(o.s===s&&o.dabei?1:0),0)}
 nimm(o,s){
  o.G=this;o.s=s;o.dabei=true;o.F=null;o.h.partei=this.k[s];o.h.schutz=this.fell(s)*(s!==undefined&&this.k[s]==='clan'&&o.P?.folge?1-.6*ruestung.trupp:1);o.h.schutzIch=this.fell(s,true);o.pause=Math.random()*1.6;
  if(o.t.weit)o.heraus();
  if(!o.t.wa||!['speer','keule','axt','bogen'].includes(o.t.wa))o.ruest(this.K_.waffe(o.d));
  else if(o.t.wa==='bogen')o.bogner=true;
  this.L.push(o);o.setze(this.sammeln>0&&s==='a'?'stellt':o.wacht?'turm':'nah')}
 // Anteil des Schadens, der bei Seite s ankommt
 fell(s,ich=false){
  const g=this.K_.grad();
  if(this.heim)return s==='a'?(ich?FELLE:WEHR)[g]*this.zaeh:1;
  return this.k[s]==='clan'?AUSZUG:this.ich?FELD[g]:1}
 // Angreifer stellen sich erst nebeneinander auf und stuermen dann zusammen
 reihe(o){
  const L=this.L.filter(q=>q.s==='a'&&q.dabei),i=L.indexOf(o),[lx,lz]=this.S.W.lager,W=this.St.weg(this.k.a,'clan'),q=W.ort(Math.max(0,W.laenge-13)),l=Math.hypot(q.x-lx,q.z-lz)||1,b=(i-(L.length-1)/2)*2.4;
  return{x:q.x-(q.z-lz)/l*b,z:q.z+(q.x-lx)/l*b,yaw:Math.atan2(lx-q.x,lz-q.z)}}
 // ---- Angriffsmarken: hoechstens zugleich Angreifer im Nahkampf an einem Ziel ----
 nimmMarke(o,F){
  let n=0;const J=this.S.J;
  for(const F2 of this.marken.values())if(F2===F)n++;
  if(n>=(F===J?this.zugleich:2))return false;
  this.marken.set(o,F);o.marke=F;return true}
 gib(o){this.marken.delete(o)}
 // Pfeile auf den Spieler kommen nacheinander, nie als Salve
 darfSchiessen(){if(this.schussT>0)return false;this.schussT=1.7/this.zugleich;return true}
 // darf o den Spieler angreifen?
 gegenIch(o){
  const J=this.S.J;
  if(J.leben<=0||!J.an||J.unter||this.S.Orte.innen)return false;
  if(this.ich)return o.s!==this.ich&&weit(J.p,this.ort)<75;
  return this.St.feind('clan',o.d.stamm)&&(o.sauer>0||weit(J.p,o.p)<16)}

 // ---- Verluste ----
 faellt(o,von){
  o.dabei=false;o.lass();
  const wer=von===this.S.J?'du':von?.d?.id||von?.partei||von?.art||null,clan=o.d.stamm==='clan';
  this.leute[o.id]={leben:0,lage:clan?'nieder':'tot',von:wer};
  if(wer==='du'){this.mitIch=true;this.k.traf=1}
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
  if(o.d.stamm!=='clan'||this.heim)this.St.ausKampf(o.id);
  if(o.d.stamm==='clan'&&this.heim)(this.k.weg??=[]).push(o.id);
  if(wie==='ergeben'){o.h.nurVon=this.S.J;o.setze('ergibt')}
  else this.K_.fliehe(o,this)}
 // zu viele der Seite fehlen: haelt der Rest stand?
 mutprobe(s){
  const L=this.seite(s),n=this.zahl(s);
  if(!n||n>this.am[s]*(this.heim&&s==='b'?HALT[this.K_.grad()]:TAL.halt))return;
  const mit=s===this.ich&&this.S.J.leben>0&&this.dabeiT>4?.14:0;
  // Im eigenen Lager entscheidet jeder fuer sich, sonst stuende der Spieler auf einen Schlag allein da
  if(this.heim&&s==='b'){for(const o of L)if(Math.random()>(o.d.mut??.5)*.8+mit)this.weicht(o,'flieht');return}
  const mut=L.reduce((m,o)=>m+(o.d.mut??.5),0)/Math.max(1,L.length)*.8+mit;
  if(Math.random()>mut)for(const o of L)this.weicht(o,'flieht')}
 // schwer verletzt: aufgeben oder fliehen
 schwer(o){
  const allein=this.zahl(o.s)===1,um=this.L.filter(q=>q.s!==o.s&&q.dabei&&weit(q.p,o.p)<7).length+(this.gegenIch(o)&&weit(this.S.J.p,o.p)<7?1:0);
  if(o.d.stamm!=='clan'&&Math.random()<(allein&&um?.6:TAL.ergibt))this.weicht(o,'ergeben');else this.weicht(o,'flieht')}

 // ---- Ablauf ----
 schritt(dt){
  this.zeit+=dt;this.schussT-=dt;
  if(this.aus)return;
  if(this.sammeln>0){
   const A=this.L.filter(o=>o.s==='a'&&o.dabei);
   this.sammeln-=dt;
   if(A.length&&A.every(o=>o.zu!=='stellt'||o.steht_)||A.some(o=>o.h.wund)||this.sammeln<=0){
    this.sammeln=0;A.forEach((o,i)=>{if(o.zu==='stellt')o.setze('nah');if(i<3)o.ruf(1)})}}
  this.hole();
  if((this.pT-=dt)>0)return;
  this.pT=.25;this.k.zeit=this.bisher+this.zeit;
  const J=this.S.J;
  for(const o of this.L)o.um=0;
  this.ichUm=0;this.vorn=this.L.some(o=>o.dabei&&o.s==='b'&&!o.huete);
  for(const o of this.L)if(o.dabei){if(o.F===J)this.ichUm++;else if(o.F?.kopf)o.F.kopf.um++}
  if(this.ich){
   const da=J.leben>0&&J.an&&!this.S.Orte.innen;
   if(da&&weit(J.p,this.ort)<28)this.dabeiT+=.25;
   if(this.dabeiT>8)this.mitIch=true;
   // hat der Spieler im Kampf etwas abbekommen? Wer unverletzt davonkommt, ohne zu treffen, hat keinen Kampf verloren (staemme.js folgen)
   if(J.leben<(this.lebenVor??J.leben)-.5)this.k.traf=1;
   this.lebenVor=J.leben;
   this.ichDa=da&&weit(J.p,this.ort)<(this.lager?45:60)}
  if(this.heim&&this.sammeln<=0)this.rufeVor();
  // allein gelassene Angreifer im Lager nehmen sich, was sie wollen
  if(this.ich&&this.ichDa&&!this.zahl(this.ich)){
   const nah=this.L.some(o=>o.dabei&&o.s!==this.ich&&weit(o.p,J.p)<13);
   this.alleinT+=nah?.06:.25;
   if(this.lager&&this.ich==='b'&&this.alleinT>14)this.ichDa=false}
  this.pruefe()}
 // Wer die Zelte huetet, kommt nach vorn, sobald dort mehr Angreifer als eigene Leute stehen, einer nach dem anderen. Einer bleibt bei den Kindern,
 // solange es geht. Vorher standen in einem grossen Lager vier vorn, und die Haelfte sah zu, bis die vier gefallen waren
 rufeVor(){
  const B=this.L.filter(o=>o.s==='b'&&o.dabei),H=B.filter(o=>o.huete),J=this.S.J;
  const vorn=B.length-H.length+(this.ichDa&&weit(J.p,this.ort)<28?1:0);
  if(H.length<2||vorn>=this.zahl('a'))return;
  const A=this.L.filter(o=>o.s==='a'&&o.dabei),nah=o=>Math.min(...A.map(q=>weit(q.p,o.p)));
  if(A.length)H.sort((x,y)=>nah(x)-nah(y))[0].huete=false}
 pruefe(){
  let a=this.zahl('a'),b=this.zahl('b');
  if(this.ichDa){if(this.ich==='a')a++;else b++}
  // eine Palisade kostet die Angreifer Zeit
  if(this.k.zeit>GRENZE[this.lager?'lager':'feld']+(this.wall??=this.S.W.wall?.geschuetzt(this.ort)?80:0)&&!this.abzug){
   // zu lange: der Angreifer zieht ab, auf freiem Feld beide
   this.abzug=true;
   for(const o of[...this.L])if(o.dabei&&(o.s==='a'||!this.lager)&&o.d.stamm!=='clan')this.weicht(o,'flieht');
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
  const erg=this.St.fertig(this.id,{sieger,spieler:this.mitIch?this.ich:null,gnade:false,leute:this.leute});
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
