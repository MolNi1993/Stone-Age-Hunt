// Szenen im Lager: Bund am Feuer, Aufstieg, Erwachsenwerden, Fest, Bestattung. Geplantes steht in v5.feste und bleibt dort,
// bis es ganz gelaufen oder uebersprungen ist: Wer mittendrin geht, stirbt oder neu laedt, bekommt die Szene spaeter noch einmal
import {redet as mundAuf,stimme} from './regung.js';import {T} from './kern.js';
import {V5} from './anschluss.js';
import {t,fuell,satz} from './sprache.js';
import {ORT,TAT,gleite} from './sippe.js';
import {istErwachsen,dienste,stufe} from './personen.js';
import {elternVon,anlass} from './familie.js';
import {RAENGE,tagVon} from './rang.js';
import {schmuecke,schmuckTeil} from './schmuck.js';
import {karte as neuKarte} from './freischalt.js';
const neuesKleid=n=>{const s=neuKarte(n);return s?'<br>'+s:''};
import {bildVon} from './aussehen.js';
import {wetterArt} from './tag.js';

const X=(k,...a)=>t('v5.feste.'+k,...a),V=T.Vector3,kl=T.MathUtils.clamp,ss=T.MathUtils.smoothstep,PI=Math.PI,dw=(a,b)=>{let d=(b-a)%(PI*2);if(d>PI)d-=PI*2;if(d<-PI)d+=PI*2;return d};
const $=s=>document.querySelector(s);
// Buehne am Feuer, bezogen auf das Lager: der Spieler, wer geehrt wird, wer spricht. Die Felle davor bleiben frei
const PLATZ={ich:[1.62,1.22],du:[-.50,1.78],alt:[-.45,3.45]},FREI=new Set(['boden0','boden1','boden5']);
const NAH=20,KREIS=17.5;
// Stunden, in denen eine Szene beginnen darf, und nach wie vielen Tagen sie verfaellt
const ARTEN={
 bund:{von:18.5,bis:22.8,tage:6,musik:'trommel_bund',dauer:24},
 aufstieg:{von:6.4,bis:22.8,tage:999,musik:'horn_fest',dauer:19.5,nah:.6},// nah: so weit geht es waehrend der Szene an die Person heran, die spricht
 gross:{von:18.5,bis:22.8,tage:3,musik:'trommel_rang',dauer:16},
 fest:{von:18.5,bis:22.8,tage:2,musik:'trommel_bund',dauer:20,ich:[2.35,3.75]},// ich: beim Fest steht der Spieler weiter weg und sieht die ganze Runde
 kapitel:{von:0,bis:24,tage:999,musik:null,dauer:20},// eine Szene der Kampagne, Zeilen aus kapitel.js; n: 'Kapitel:Schritt'
 grab:{von:6.4,bis:11.5,tage:2,musik:null,dauer:19}};// der Rat (rat.js) kommt ueber versammle() und steht nicht in v5.feste
const RUHE=/^(angriff|drohen|sprung|kreisen|weichen|aufrecht|schlag)/;
const a_=new V,b_=new V;

export const feste={
 name:'feste',ctx:null,suchRang:0,
 F:null,// laufende Szene
 pT:0,letzt:null,zur:null,
 bereit(ctx){
  this.ctx=ctx;
  const v=ctx.v5();
  v.feste??=[];
  ctx.Si.beiBau=P=>this.trage(P)},
 get v(){return this.ctx.v5()},
 get laeuft(){return!!this.F},
 // e: {art, …}. Zweimal dasselbe wird nur einmal gefeiert
 plane(e){
  const L=this.v.feste;
  if(!L.some(x=>x.art===e.art&&x.id===e.id&&x.n===e.n))L.push({...e,tag:tagVon(this.v)})},
 streiche(e){const L=this.v.feste,i=L.indexOf(e);if(i>=0)L.splice(i,1)},

 // ---------- Schmuck, den man geschenkt bekam ----------
 trage(P,extra=[]){
  const d=P.d,g=d.traegt||{},L=[...extra],tag=tagVon(this.v);
  if(g.kranz>=tag)L.push('kranz');
  if(g.kette)L.push('kette');
  if(!L.length&&!P.tragSchon)return;
  P.tragSchon=1;
  const o={kranz:L.includes('kranz')?1:0,kette:L.includes('kette')?1:0},S=this.ctx.S;
  if(P.t.bild)schmuecke(P.t,P.t.bild.modell,S.mat,bildVon(d,o).schmuck);
  else schmuecke(P.t,d.modell,S.mat,[...o.kranz?['kranz']:[],...o.kette?['knochen']:[]])},

 // ---------- Wann? ----------
 // Ist es im Lager gerade ruhig genug fuer eine Szene oder ein Blatt?
 ruhig(r=NAH){
  const{Lb,S,J,St}=this.ctx,v=this.v;
  return Lb.an&&this.ctx.zustand()==='jagd'&&!!this.ctx.jagd()?.d.frei&&!Lb.rede&&!St.sprung&&!v.alarm&&J.leben>0&&!J.schw&&!J.ziel&&!S.Orte.innen&&!S.Orte.gang&&Lb.fern()<r&&!$('#schwarz').classList.contains('an')
   &&!v.kaempfe.some(k=>k.b==='clan'||k.a==='clan')&&!v.zuege.some(z=>z.spieler)&&!Object.values(v.leute).some(d=>d.stamm==='clan'&&!d.heim&&d.nieder!=null&&!d.tot)
   &&!V5.sammle('gefahr').some(n=>n>=.3)&&!S.tiere.some(w=>!w.tot&&w.d<48&&RUHE.test(w.zu))},
 // die naechste Szene, die jetzt passt; erledigt unterwegs, was nicht mehr geht
 naechste(){
  const v=this.v,tag=tagVon(v),h=this.ctx.S.Uhr.stunde;
  for(const e of[...v.feste]){
   const A=ARTEN[e.art],d=e.id&&v.leute[e.id];
   if(!A||tag-e.tag>A.tage||e.id&&(!d||d.tot||d.stamm!=='clan')||e.art==='bund'&&v.partner!==e.id||e.n==='winter'&&v.wetter?.win?.s!==2){this.streiche(e);continue}
   if(e.art==='grab'&&!e.ids.length){this.streiche(e);continue}
   // noch unterwegs oder gerade erst eingezogen: warten, bis die Person da ist
   if(e.id&&!this.ctx.Si.von(e.id))continue;
   if(h<(e.n==='winter'?20.6:A.von)||h>A.bis||(this.warte||0)>this.ctx.St.jetzt)continue;
   return e}
  return null},
 schritt(dt,echt){
  if(this.F){this.lauf(dt,echt);return}
  if(this.zur)this.zurueck(dt);
  if((this.pT-=echt)>0)return;
  this.pT=.5;
  if(!this.v.feste.length||!this.ruhig())return;
  const e=this.naechste();
  if(e)this.beginne(e)},
 // Wer mitmacht: alle der Sippe mit Koerper, auch Schlafende und die Begleitung
 async beginne(e){
  const{S,J,schwarz}=this.ctx,A=ARTEN[e.art],F=this.F={e,A,t:0,zu:'dunkel',i:0,L:[],takte:[],dauer:A.dauer,leben:J.leben,s0:J.sicht,blick:null,dinge:[],wort:null};
  document.body.classList.add('bl-szene');$('#hud').classList.add('rede');
  if(this.ctx.jagd())this.ctx.jagd().ruhe=0;
  S.ton.musik(null);
  await schwarz(true,620);
  if(this.F!==F){schwarz(false,300);return}
  try{this.stelle(F)}catch(x){console.error('V5 Szene',x);this.streiche(e);this.brichAb();schwarz(false,300);return}
  F.zu='laeuft';
  await schwarz(false,900)},

 // Rat (rat.js): dieselbe Buehne, gesprochen wird aber im Gespraech. A:{ich,alt,zwei: Plaetze; b: wer dort als Zweiter steht; ab(): gestoert}. raeume(true) loest die Runde auf
 async versammle(e,A){
  if(this.F)return null;
  const{S,J,schwarz}=this.ctx,F=this.F={e,A:{...A,frei:1},t:0,zu:'dunkel',i:0,L:[],takte:[],dauer:1e9,leben:J.leben,s0:J.sicht,blick:null,dinge:[],wort:null};
  $('#hud').classList.add('rede');
  if(this.ctx.jagd())this.ctx.jagd().ruhe=0;
  await schwarz(true,480);
  if(this.F!==F){schwarz(false,300);return null}
  try{this.stelle(F)}catch(x){console.error('V14 Rat',x);this.raeume(true);schwarz(false,300);return null}
  F.zu='laeuft';
  S.ton.spiel('trommel_rang',.35);
  schwarz(false,800);
  return F},
 takte_rat(F){
  const R=F.L.find(R=>R.P.d.id===F.A.b);
  if(!R)return;
  const[lx,lz]=this.ctx.W.lager,x=lx+F.A.zwei[0],z=lz+F.A.zwei[1],hin=(R,x,z,zu)=>{Object.assign(R,{x,z,zu,ort:null,yaw:undefined,tat:'steh'});const g=R.P.t.g;g.position.x=x;g.position.z=z;R.P.yaw=g.rotation.y=Math.atan2(zu[0]-x,zu[1]-z);R.P.t.sitzW=0};
  hin(R,x,z,F.ich);R.rolle='zwei';
  for(const Q of F.L)if(Q!==R&&Q.rolle==='zuschauer'&&Math.hypot(Q.x-x,Q.z-z)<.85){Q.x=1e9;const[a,b]=this.dahinter(F);hin(Q,a,b,[lx,lz])}},

 // ---------- Aufstellung ----------
 stelle(F){
  const{S,Si,J,W}=this.ctx,[lx,lz]=W.lager,v=this.v,e=F.e,grab=e.art==='grab';
  const du=e.id&&Si.von(e.id),alt=Si.von(dienste(v).aelteste);
  F.du=du||null;
  F.sprecher=alt&&alt!==du?alt:Si.L.find(P=>P!==du&&istErwachsen(P.d)&&P.d.id!==v.partner)||Si.L.find(P=>P!==du&&istErwachsen(P.d))||null;
  const O=grab?this.amGrab(F):null,am=([x,z])=>[lx+x,lz+z],ich=grab?O.ich:am(F.A.ich||PLATZ.ich);
  F.ich=F.ab=ich;
  $('#karte1').className='';
  J.setze(ich[0],ich[1],0);J.pit=-.04;J.taste={};
  // Zuschauer: jeder auf seinem Platz am Feuer; wessen Fell auf der Buehne oder beim Spieler liegt, rueckt auf ein freies
  const weg=o=>FREI.has(o)||!grab&&!!ORT[o]&&Math.hypot(lx+ORT[o].x-ich[0],lz+ORT[o].z-ich[1])<1.2,besetzt=new Set(Si.L.map(P=>P.platz)),rest=Object.keys(ORT).filter(o=>o.startsWith('boden')&&!besetzt.has(o)&&!weg(o));
  let k=0;
  // am Grab steht vorn, wer spricht, und wer dem Toten nahe war
  const nahe=P=>P===F.sprecher?0:istErwachsen(P.d)&&this.standNah(P.d,e.ids)?1:2,L=grab?[...Si.L].sort((a,b)=>nahe(a)-nahe(b)):Si.L;
  for(const P of L){
   const R={P,rolle:'zuschauer',jubel:0,wort:0,sag:Math.random()*6};
   if(grab){const q=O.platz(k++);Object.assign(R,{x:q[0],z:q[1],zu:O.mitte,tat:'steh'})}
   else if(P===F.du||P===F.sprecher){
    // ist niemand zu ehren als der Spieler, steht, wer spricht, vorn am Feuer
    const[x,z]=am(P===F.du||!F.du?PLATZ.du:F.A.alt||PLATZ.alt);
    Object.assign(R,{x,z,zu:ich,tat:'steh',rolle:P===F.du?'du':'sprecher'})}
   else{
    const ort=weg(P.platz)?rest.shift():P.platz,o=!F.L.some(R=>R.ort===ort)&&ORT[ort];
    if(!o){const[x,z]=this.dahinter(F);Object.assign(R,{x,z,zu:[lx,lz],tat:'steh'})}
    else Object.assign(R,{x:lx+o.x,z:lz+o.z,ort,tat:ort.startsWith('sitz')?'sitz':'boden',yaw:o.yaw,zu:[lx,lz]})}
   if(grab&&P===F.sprecher)R.rolle='sprecher';
   F.L.push(R);
   Si.dienst(P,(P,dt)=>this.spiel(F,R,dt));
   const g=P.t.g,p=g.position;
   p.x=R.x;p.z=R.z;P.yaw=g.rotation.y=R.yaw??Math.atan2(R.zu[0]-R.x,R.zu[1]-R.z);
   P.t.v=0;P.v=0;P.t.weit=false;g.visible=true;P.t.sitzW=R.tat==='steh'?0:1}
  // Am Festabend haelt der Himmel dicht: Regen und Schnee setzen aus, bis das Wetter ohnehin umschlaegt
  if(!grab&&S.Uhr.w[1]+S.Uhr.w[3]>.1&&!S.Uhr.fest){S.Uhr.fest=e.n==='winter'?'klar':'wolkig';this.trocken=true;S.Uhr.wetterLage()}
  this['takte_'+e.art](F);
  const b=F.blick||F.L.find(R=>R.rolle==='du')||F.L.find(R=>R.rolle==='sprecher');
  F.blick=b||null;
  this.schaue(F,9);
  if(F.A.musik)S.ton.spiel(F.A.musik,.75);
  S.K.lumNeu=true;W.neu=true},
 // Sind alle Plaetze am Feuer besetzt, stehen die uebrigen in einer Reihe dahinter, nie zwischen Spieler und Buehne
 dahinter(F){
  const W=this.ctx.W,[lx,lz]=W.lager,voll=['werk','holz','holz2','topf','rahmen','kraut','matte'].map(o=>ORT[o]);
  for(const r of[3.9,4.7,5.5,6.3,7.1])for(let i=0;i<16;i++){
   const w=PI*.25+(i%2?1:-1)*Math.ceil(i/2)*.2+PI,x=lx+Math.sin(w)*r,z=lz+Math.cos(w)*r;
   if(F.L.every(R=>Math.hypot(R.x-x,R.z-z)>.8)&&!W.sperren.some(q=>!q.pers&&Math.hypot(q[0]-x,q[1]-z)<q[2]+.35)&&!voll.some(o=>Math.hypot(lx+o.x-x,lz+o.z-z)<.95))return[x,z]}
  return[lx-4,lz+4]},
 // Partner, Eltern oder Kind eines der Toten
 standNah(d,ids){return ids.some(id=>{const x=this.v.leute[id];return!!x&&(d.fruehere?.includes(id)||elternVon(x).includes(d.id)||elternVon(d).includes(id))})},
 // Bestattung: um das neue Grab herum, der Spieler am Fussende
 amGrab(F){
  const G=V5.teile.find(x=>x.name==='graeber'),g=G.begrabe(F.e.ids),W=this.ctx.W;
  F.grab=g;
  const c=Math.cos(g.yaw),s=Math.sin(g.yaw),welt=(a,b)=>[g.x+a*c+b*s,g.z-a*s+b*c],frei=(x,z)=>{let ok=W.hoehe(x,z)>.3;W.stamm(x,z,1.2,()=>ok=false);return ok&&!W.sperren.some(q=>!q.pers&&Math.hypot(q[0]-x,q[1]-z)<q[2]+.3)};
  const L=[];
  // Bogen neben und hinter dem Zeichen, bei grosser Sippe vier; das Fussende bleibt offen
  for(const[r,n,b]of[[2.35,7,1.85],[3.35,8,1.95],[4.3,11,1.95],[5.25,12,1.95]])for(let i=0;i<n;i++){const w=PI+(i/(n-1)-.5)*2*b,q=welt(Math.sin(w)*r,Math.cos(w)*r);if(frei(...q))L.push(q)}
  L.sort((p,q)=>Math.hypot(p[0]-g.x,p[1]-g.z)-Math.hypot(q[0]-g.x,q[1]-g.z));
  if(!L.length)L.push(welt(-2,-1));
  // sind alle Plaetze vergeben, stehen die Naechsten dahinter und auf Luecke
  const platz=k=>{const[x,z]=L[k%L.length],n=Math.floor(k/L.length),r=Math.hypot(x-g.x,z-g.z)+.7*n,w=Math.atan2(x-g.x,z-g.z)+.35*n;return[g.x+Math.sin(w)*r,g.z+Math.cos(w)*r]};
  return{ich:welt(.35,2.7),mitte:[g.x,g.z],platz}},

 // ---------- Drehbuecher: [Sekunde, Funktion] ----------
 sag(F,R,text,w={}){
  const P=R?.P;
  F.wort=R||null;
  const e=$('#bl-wort')||document.body.appendChild(Object.assign(document.createElement('div'),{id:'bl-wort'}));
  e.setAttribute('role','status');
  e.innerHTML=`${P?`<p class="wer"><b>${this.ctx.name(P.d)}</b></p>`:''}<p class="wort">${satz(fuell(text,w))}</p><button data-bl-weiter="1">${satz(X('weiter'),'kbd')}</button>`;
  e.classList.remove('neu');void e.offsetWidth;e.classList.add('neu')},
 namen(F){return{name:F.du?this.ctx.name(F.du.d):'',amt:F.du?this.ctx.amt(F.du.d):''}},
 rolle(F,r){return F.L.find(R=>R.rolle===r)||null},
 jubel(F,sek=2.6){for(const R of F.L)R.jubel=sek*(.8+.4*Math.random());this.ctx.S.ton.spiel('jubel',.55)},
 funken(n=70){
  const{S,W}=this.ctx,[lx,lz]=W.lager,y=W.hoehe(lx,lz)+.35;
  for(let i=0;i<n;i++){const a=Math.random()*6.283,q=Math.random()*.22;S.P.neu({art:1,x:lx+Math.cos(a)*q,y:y+Math.random()*.3,z:lz+Math.sin(a)*q,vx:(Math.random()-.5)*1.1,vy:1.4+Math.random()*2.4,vz:(Math.random()-.5)*1.1,br:.8,s0:.006,s1:.001,l:1.1+Math.random()*1.5,c:[14,4.4,.8]})}},
 ding(F,name,o){const m=schmuckTeil(name,this.ctx.S.mat,o);this.ctx.K.S.add(m);F.dinge.push(m);m.visible=false;return m},
 // Etwas aus den Haenden einer Person dem Spieler umlegen: Kranz oder Kette
 reiche(F,R,m,t0){R.reicht={m,t0}},

 takte_bund(F){
  const w=this.namen(F),du=this.rolle(F,'du'),alt=this.rolle(F,'sprecher'),n=tagVon(this.v);
  du.P.d.traegt={...du.P.d.traegt,kranz:n+2};// drei Tage, wie es bei der Feier gesagt wird
  this.trage(du.P);
  const m=this.ding(F,'kranz'),Y=k=>{const L=X(k);return L[n%L.length]};
  F.takte=alt?[
   [1.2,()=>{F.blick=alt;this.sag(F,alt,Y('bund.anfang'),w)}],
   [6.0,()=>{F.blick=du;this.sag(F,du,Y('bund.partner'),w)}],
   [10.6,()=>{this.sag(F,alt,Y('bund.kranz'),w);this.reiche(F,du,m,F.t)}],
   [15.6,()=>{F.blick=du;this.jubel(F,3.4);this.funken();this.karte(X('bund.titel'),fuell(X('bund.karte'),w));this.still(F)}],
   [20.5,()=>this.sag(F,du,Y('bund.ende'),w)]]
  :[[1.2,()=>this.sag(F,null,X('bund.allein'),w)],
   [6.4,()=>this.sag(F,du,Y('bund.partner'),w)],
   [11,()=>{this.still(F);this.reiche(F,du,m,F.t)}],
   [15.6,()=>{this.funken(40);this.karte(X('bund.titel'),fuell(X('bund.karte'),w))}]]},
 takte_aufstieg(F){
  const alt=this.rolle(F,'sprecher'),n=F.e.n,id=RAENGE[n].id,zeig=()=>{this.jubel(F,3.4);this.funken();this.ctx.S.ton.spiel('aufstieg',.7);this.karte(t('v5.rang.name.'+id),`${t('v5.rang.neu.'+id)}<br>${X('aufstieg.kinder',RAENGE[n].kinder)}${neuesKleid(n)}`,5200)};
  if(!alt){F.dauer=9;F.takte=[[.6,()=>this.sag(F,null,X('aufstieg.allein'))],[3.6,zeig]];return}
  const m=this.ding(F,'rang',{n});
  F.takte=[
   [1.4,()=>this.sag(F,alt,X('aufstieg.ruf'))],
   [4.8,()=>{this.sag(F,alt,X('aufstieg.wort.'+id));this.ctx.S.ton.spiel('trommel_rang',.5)}],
   [9.6,()=>{this.still(F);this.reiche(F,alt,m,F.t)}],
   [12.6,zeig]]},
 takte_gross(F){
  const du=this.rolle(F,'du'),alt=this.rolle(F,'sprecher'),w=this.namen(F),n=tagVon(this.v),Y=k=>{const L=X(k);return L[n%L.length]};
  const mein=elternVon(F.du.d).includes('du');
  F.takte=[
   [1.0,()=>{F.blick=alt||du;this.sag(F,alt,X(mein?'gross.mein':'gross.anfang'),w)}],
   [5.6,()=>{F.blick=du;this.sag(F,du,Y('gross.antwort'),w)}],
   [9.8,()=>{this.sag(F,alt,X('gross.aufgabe'),w)}],
   [12.4,()=>{this.jubel(F,2.6);this.funken(40)}]]},
 takte_fest(F){
  const alt=this.rolle(F,'sprecher'),lang=F.e.n==='winter',Y=k=>lang?t('v12.winter.'+(k==='anfang'?'festAnfang':'festMitte')):X('fest.'+k);// die laengste Nacht (unwetter.js) hat eigene Worte
  F.takte=[
   [1.2,()=>{F.blick=alt;this.sag(F,alt,Y('anfang'))}],
   [6,()=>{this.still(F);F.blick={x:this.ctx.W.lager[0],z:this.ctx.W.lager[1],h:.9};this.jubel(F,4);this.funken(90)}],
   [11,()=>{F.singt=1;this.sag(F,null,Y('mitte'))}],
   [15,()=>{this.jubel(F,3);this.funken(60)}]]},
 takte_kapitel(F){
  const L=V5.teile.find(x=>x.name==='kapitel')?.drehbuch(F,F.e.n)||[];let s=1.2;F.takte=[];
  for(const[R,text]of L){F.takte.push([s,()=>{F.blick=R;this.sag(F,R,text)}]);s+=Math.max(3.4,1.7+text.length*.058)}
  F.dauer=s+.4;if(L.length){F.blick=L[0][0];if(/heim$/.test(F.e.n))F.takte.push([s-1.2,()=>{this.still(F);this.jubel(F,2.4);this.funken(50)}])}F.dauer+=/heim$/.test(F.e.n)?1.6:0},
 takte_grab(F){
  const G=V5.teile.find(x=>x.name==='graeber'),ids=F.e.ids,D=ids.map(id=>G.wer(id)).filter(Boolean),d=D[0],alt=this.rolle(F,'sprecher');
  const w={name:D.map(x=>this.ctx.name(x)).join(t('v5.zeichen.liste'))},nah=F.L.find(R=>R!==alt&&istErwachsen(R.P.d)&&this.standNah(R.P.d,ids));
  F.blick={x:F.grab.x,z:F.grab.z,h:.7};
  F.takte=[
   [1,()=>this.sag(F,null,`<b>${w.name}</b><br><small>${D.length>1?X('grab.mehrere'):d?G.zeile(d):''}</small>`)],
   [5.2,()=>{if(alt){F.blick=alt;this.sag(F,alt,X('grab.wort.'+(D.length>1?'mehrere':['kampf','alter','jagd','tier','hunger','krankheit'].includes(d?.tot?.grund)?d.tot.grund:'sonst')),w)}else this.sag(F,null,X('grab.allein'),w)}],
   [10.4,()=>{F.blick=nah||{x:F.grab.x,z:F.grab.z,h:.5};this.sag(F,nah||null,X(nah?'grab.nah':'grab.stille'),w)}],
   [15,()=>{F.blick={x:F.grab.x,z:F.grab.z,h:.5};this.still(F)}]]},
 karte(titel,text,ms=4600){this.ctx.karte(titel,`<span class="feier">${text}</span>`,ms)},// feier: die Karte steht auch nach der Szene unten, die Leute stehen ja noch da (css/ordnung.css)
 still(F){F.wort=null;$('#bl-wort')?.classList.remove('neu')},

 // ---------- Spiel je Person und Bild ----------
 spiel(F,R,dt){
  const P=R.P,t=P.t,p=t.g.position,H=P.H,pose={},grab=F.e.art==='grab';
  P.nutz={};P.greif={};P.sitz=null;P.hocke=0;t.hoch=0;
  const o=R.ort?ORT[R.ort]:null,sitzt=R.tat!=='steh';
  P.h=o?.h||.5;
  TAT[R.tat](P,pose,H,dt);
  if(F.wort===R)mundAuf(t,.4);if(grab&&!((R.gt=(R.gt||0)-dt)>0)){R.gt=1;stimme(t,'traurig',1.5)}
  t.sitzH=R.tat==='sitz'?o.h:P.sitz;
  const h=sitzt?(t.sitzH||.5)-.95:0,redet=F.wort===R;
  // Blick: wer spricht, sonst auf den Grund des Abends
  const ziel=grab&&!redet?null:redet||R.reicht?F.ich:F.wort&&F.wort!==R?[F.wort.P.t.g.position.x,F.wort.P.t.g.position.z]:R.rolle==='zuschauer'&&F.du?[F.du.t.g.position.x,F.du.t.g.position.z]:F.ich;
  const w=R.yaw??Math.atan2((R.zu||F.ich)[0]-p.x,(R.zu||F.ich)[1]-p.z),dreh=!sitzt&&ziel?Math.atan2(ziel[0]-p.x,ziel[1]-p.z):w;
  P.yaw+=kl(dw(P.yaw,dreh),-dt*1.8,dt*1.8);
  if(grab&&!redet){pose.kopf=[.42,0,0];pose.brust=[.10,0,0];H.L.set(.05,.98,.17);H.R.set(-.05,1.0,.19);P.nutz.L=P.nutz.R=1}
  if(redet){const q=P.t0*1.25,a=.5+.5*Math.sin(q*.6);H.L.set(.20+.05*Math.sin(q),1.10+h+.12*a,.32+.05*Math.sin(q*.8));P.nutz.L=1;if(!grab){H.R.set(-.21-.04*Math.sin(q*.9),1.06+h+.10*(1-a),.31);P.nutz.R=1}pose.kopf=[0,0,0]}
  // Beim Lied wiegen sich alle im selben Takt und klatschen mit, jeder ein wenig anders
  if(F.singt&&!(R.jubel>0)&&!redet){
   const q=ss(F.t,11,12.2),w=F.t*3.3,s=Math.sin(w+R.sag*.08),k=.03+.10*Math.abs(Math.sin(w+R.sag*.05));
   pose.brust=[0,0,.085*s*q];pose.kopf=[-.05*q,0,-.05*s*q];
   H.L.set(k,1.06+h+.10*q,.34);H.R.set(-k,1.06+h+.10*q,.34);P.nutz.L=P.nutz.R=1;P.greif={}}
  const jubelt=R.jubel>0;
  if(jubelt){
   R.jubel-=dt;
   const q=ss(R.jubel,0,.35),s=Math.sin(P.t0*7+P.s)*.07;
   // Unter dem schweren Umhang hebt niemand die Arme: dort wird geklatscht
   if(P.d.modell==='aelteste'){const k=.035+.07*Math.abs(Math.sin(P.t0*8));H.L.set(k,1.02+h+.16*q,.36);H.R.set(-k,1.02+h+.16*q,.36)}
   else{H.L.set(.13+.13*q,1.1+h+(.62+s)*q,.22);H.R.set(-.13-.13*q,1.1+h+(.62-s)*q,.22)}
   P.nutz.L=P.nutz.R=1;P.greif={};pose.kopf=[-.12*q,0,0]}
  if(R.reicht)this.gib(F,R,H,P);
  gleite(P,R.reicht?'gib':jubelt?'jubel':redet?'redet':F.singt?'singt':grab?'grab':'fest'+R.tat,dt);
  t.o={blick:ziel?a_.set(ziel[0]-p.x,(ziel===F.ich?1.6:1.35)-(sitzt?1.12:1.55)*P.o.gr,ziel[1]-p.z).normalize().clone():null};
  t.pose=pose;t.v+=(0-t.v)*(1-Math.exp(-dt*7));t.g.rotation.y=P.yaw;
  t.hand.L=P.nutz.L?H.L:null;t.hand.R=P.nutz.R?H.R:null},
 // Der Kranz (oder die Kette) wandert aus beiden Haenden zum Spieler, ueber die Augen hinweg und ist umgelegt
 gib(F,R,H,P){
  const{m,t0}=R.reicht,q=F.t-t0,hoch=ss(q,.2,1.5),weg=ss(q,1.5,2.7),C=this.ctx.S.K.C.position,y0=this.ctx.W.hoehe(P.t.g.position.x,P.t.g.position.z);
  if(q>3.4){R.reicht=null;m.visible=false;return}
  const back=ss(q,2.6,3.4),hx=.115,y=(1.02+.36*hoch)*(1-back)+1.0*back,z=.30+.22*hoch+.10*weg-.31*back;// die Haende bleiben unter dem Gesicht
  H.L.set(hx+.02*back,y,z);H.R.set(-hx-.02*back,y,z);P.nutz.L=P.nutz.R=1;P.greif={};
  m.visible=q<2.75;
  const s=Math.sin(P.yaw),c=Math.cos(P.yaw);
  a_.set(P.t.g.position.x+s*z*P.o.gr,y0+(y+.02)*P.o.gr,P.t.g.position.z+c*z*P.o.gr);
  const kranz=F.e.art==='bund';
  // Kranz: ueber den Kopf; Kette: ueber den Kopf und auf die Brust
  b_.set(C.x,C.y+(kranz?.24:.20),C.z);
  m.position.lerpVectors(a_,b_,weg);
  if(!kranz&&weg>.75)m.position.y-=(weg-.75)*1.6;
  m.rotation.set(kranz?.25*(1-weg):0,P.yaw,0);
  m.scale.setScalar(1.12)},

 // ---------- Ablauf ----------
 // Kamera: der Spieler steht still und sieht zu dem, um den es gerade geht
 schaue(F,k){
  const{J}=this.ctx,B=F.blick;
  if(!B)return;
  // ein wenig zum Feuer hin, damit es im Bild bleibt
  const p=B.P?B.P.t.g.position:B,e=J.auge(b_),am=F.e.art!=='grab'&&B.P&&B.rolle!=='zuschauer'?.16:0,[fx,fz]=this.ctx.W.lager,sitz=B.P&&B.tat!=='steh',h=B.P?(sitz?1.05:1.47)*B.P.o.gr:B.h,y=B.P?p.y:this.ctx.W.hoehe(B.x,B.z);
  const dx=p.x+(fx-p.x)*am-e.x,dz=p.z+(fz-p.z)*am-e.z,d=Math.hypot(p.x-e.x,p.z-e.z)||1;
  J.yaw+=dw(J.yaw,Math.atan2(-dx,-dz))*Math.min(1,k);J.pit+=(Math.atan2(y+h-e.y,d)-.05-J.pit)*Math.min(1,k)},
 lauf(dt,echt){
  const F=this.F,{J,S,Lb}=this.ctx,v=this.v;
  if(F.A.frei){if(F.zu!=='laeuft')return;F.t+=dt;if(v.alarm||J.leben<=0||J.leben<F.leben-3||v.kaempfe.some(k=>k.b==='clan'))F.A.ab?.();return}
  J.taste={};J.ziel=J.zug=J.wurf=0;J.instinkt=0;J.wneu=null;
  const jagd=this.ctx.jagd();
  if(jagd)jagd.ruhe=0;
  if(v.alarm||J.leben<=0||J.leben<F.leben-3||Lb.rede||v.kaempfe.some(k=>k.b==='clan')){this.brichAb();return}
  if(F.zu!=='laeuft')return;
  F.t+=dt;
  const R=F.A.nah&&this.rolle(F,'sprecher'),m=R?F.A.nah*ss(F.t,1,F.dauer-2)/Math.hypot(R.x-F.ab[0],R.z-F.ab[1]):0;
  if(m)F.ich=[F.ab[0]+(R.x-F.ab[0])*m,F.ab[1]+(R.z-F.ab[1])*m];
  J.p.x+=(F.ich[0]-J.p.x)*Math.min(1,dt*5);J.p.z+=(F.ich[1]-J.p.z)*Math.min(1,dt*5);
  J.sicht+=(F.s0*.80-J.sicht)*(1-Math.exp(-echt*2));
  this.schaue(F,1-Math.exp(-echt*2.6));
  while(F.i<F.takte.length&&F.t>=F.takte[F.i][0])F.takte[F.i++][1]();
  if(F.t>=F.dauer)this.ende(false)},
 // [E]: was noch kommt, wird uebersprungen, gilt aber
 suche(){return this.F?{art:'szene',text:'',rang:0,tu:()=>{if(this.F?.zu==='laeuft'&&this.F.t>.4)this.ende(true)}}:null},
 klick(b){if(b.dataset.blWeiter){if(this.F?.zu==='laeuft')this.ende(true);return true}return false},
 // ganz gelaufen oder uebersprungen: erledigt
 ende(vorher){
  const F=this.F,e=F.e;
  if(vorher&&e.art==='aufstieg'&&F.t<12.6){const id=RAENGE[e.n].id;this.ctx.S.ton.spiel('aufstieg',.7);this.karte(t('v5.rang.name.'+id),`${t('v5.rang.neu.'+id)}<br>${X('aufstieg.kinder',RAENGE[e.n].kinder)}${neuesKleid(e.n)}`)}
  if(vorher&&e.art==='bund'&&F.t<15.6)this.karte(X('bund.titel'),fuell(X('bund.karte'),this.namen(F)));
  if(e.art==='fest')for(const R of F.L)anlass(this.v,R.P.d.id,'fest');
  this.streiche(e);
  this.raeume(true);
  this.letzt={art:e.art,wie:vorher?'uebersprungen':'ganz'};
  this.ctx.sichern();
  V5.ruf('szene',e)},
 // abgebrochen: spaeter noch einmal
 brichAb(){
  this.letzt={art:this.F?.e.art,wie:'abgebrochen'};
  this.warte=this.ctx.St.jetzt+.7;
  this.raeume(true)},
 // koerper: die Leute gibt es noch; sonst raeumt gerade jemand die ganze Buehne
 raeume(koerper){
  const F=this.F;
  if(!F)return;
  this.F=null;
  const{S,Si,J}=this.ctx;
  for(const m of F.dinge)this.ctx.K.S.remove(m);
  if(koerper)for(const R of F.L){
   if(!R.P.dienst||!Si.L.includes(R.P))continue;
   R.P.t.hand={L:null,R:null};
   Si.frei(R.P,R.ort&&!this.v.alarm?{ort:R.ort,tat:R.tat}:null)}
  this.zur=koerper&&J.leben>0&&!this.v.alarm?this.luft():null;
  J.sicht=F.s0;J.taste={};J.zeig();
  document.body.classList.remove('bl-szene');$('#hud').classList.remove('rede');
  $('#bl-wort')?.remove()},
 // Auf der Buehne stand der Spieler dicht vor den anderen, und gleich gehen alle wieder an ihre Plaetze. Damit ihm danach niemand vor der Nase
 // steht, tritt er zur naechsten Stelle zurueck, an der ringsum Luft ist. Wer selbst geht, bleibt Herr ueber seine Schritte
 luft(){
  const{S,Si,J,W}=this.ctx,[lx,lz]=W.lager,L=[];
  for(const P of Si.L){
   if(!P.t.weit)L.push([P.t.g.position.x,P.t.g.position.z]);
   const o=ORT[P.platz];if(o)L.push([lx+o.x,lz+o.z])}
  for(let r=0;r<4.2;r+=.35)for(let i=0;i<(r?16:1);i++){
   const w=i*PI/8,x=J.p.x+Math.sin(w)*r,z=J.p.z+Math.cos(w)*r;
   if(L.every(q=>Math.hypot(q[0]-x,q[1]-z)>1.45)&&W.hoehe(x,z)>.3&&Math.hypot(x-lx,z-lz)>1.7&&!W.sperren.some(q=>!q.pers&&Math.hypot(q[0]-x,q[1]-z)<q[2]+.45))return r?{x,z,ab:[J.p.x,J.p.z],t:0,da:.5+r*.45}:null}
  return null},
 zurueck(dt){
  const{J}=this.ctx,z=this.zur;
  z.t+=dt;
  if(z.t>z.da||J.leben<=0||J.stick||this.ctx.Lb.rede||Object.values(J.taste).some(Boolean)){this.zur=null;return}
  const k=ss(z.t,0,z.da),k0=ss(z.t-dt,0,z.da);
  J.p.x+=(z.x-z.ab[0])*(k-k0);J.p.z+=(z.z-z.ab[1])*(k-k0)},
 // Wer stirbt, dessen Schritt laeuft nicht mehr: dann raeumt das Bild auf
 bild(){if(this.F){const J=this.ctx.J;if(J.leben<=0){this.brichAb();return}J.gB.visible=J.gS.visible=J.gF.visible=J.gW.visible=false;J.nah?.verberge();J.hw?.verberge()}},
 zeit(h,sprung){if(sprung){if(this.F)this.brichAb();this.nass()}},
 nass(){if(this.trocken){this.trocken=false;this.ctx.S.Uhr.fest=null}},
 ab(){if(this.F){this.letzt={art:this.F.e.art,wie:'abgebrochen'};this.raeume(true)}},
 leere(){this.raeume(false);this.nass()},
 // verwelkte Kraenze abnehmen
 selten(){
  const tag=tagVon(this.v),U=this.ctx.S.Uhr,n=Math.floor((U.zeit-24)/6);
  if(this.trocken&&!this.F&&![n,n+1].some(i=>/regen|schnee/.test(wetterArt(i))))this.nass();
  for(const P of this.ctx.Si.L)if(P.d.traegt?.kranz<tag){delete P.d.traegt.kranz;this.trage(P)}},
 // Was am Feuer wartet, steht in der Zielanzeige, solange man nicht da ist
 ziele(){
  const e=this.v.feste.find(e=>e.art==='aufstieg')||this.v.feste.find(e=>e.art==='bund'&&this.ctx.S.Uhr.stunde>15);
  return!e||this.F||this.ctx.Lb.fern()<NAH?[]:[{text:X('wartet.'+e.art),art:'gut'}]},
 hoert:{
  bund(a,b){if(a.id==='du')this.plane({art:'bund',id:b.id})},
  aufstieg(n){this.v.feste=this.v.feste.filter(e=>e.art!=='aufstieg');this.plane({art:'aufstieg',n})},
  erwachsen(d){if(d.stamm==='clan')this.plane({art:'gross',id:d.id})},
  alarm(){const F=this.F;if(F?.A.frei&&F.A.ab)F.A.ab();else if(F)this.brichAb()},
  tod(d){
   const F=this.F;
   if(!F)return;
   if(F.du?.d===d||F.sprecher?.d===d)this.brichAb();
   else F.L=F.L.filter(R=>R.P.d!==d)}}};
