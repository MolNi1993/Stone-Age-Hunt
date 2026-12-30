// Der Spieler naehert sich einem fremden Lager: bemerkt werden, Gruss, Warnung, Frist, Kampf. Eine Begegnung je Lager, vier Schritte je Sekunde.
// Zustaende:
//  ruhig      niemand beachtet ihn
//  da         gegruesst oder beobachtet, Reden geht
//  weg        kuehle Leute bitten ihn, die Waffe wegzustecken
//  geh        Frist laeuft: das Lager verlassen oder die Waffe wegstecken
//  geduldet   Feinde lassen ihn mit weggesteckter Waffe reden
//  versteckt  niemand kann das Lager verteidigen, alle sind in den Zelten
//  kampf      hier wird gekaempft; die Koerper der Kaempfenden fuehrt der Teil krieger
//  danach     Schreck nach dem Kampf, alle bleiben in den Zelten
import {istErwachsen,stufe} from './personen.js';
import {TAL} from './staemme.js';
const weit=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// Ringe um die Lagermitte in Metern: ab hier reagiert ein Lager je Beziehung; erst FORT weiter gilt der Spieler als gegangen
const RING={bund:27,frieden:27,kuehl:26,feind:33,krieg:38},FORT=8;
const SEKUNDEN={weg:9,geh:10,krieg:5,letzte:4,geduld:90,danach:25,danachBis:120,versteckt:240,schreck:45};
// so viele stellen sich ihm entgegen
const VORN={kuehl:1,feind:3,krieg:5};
const UNHOEFLICH=-5;
const boese=l=>l==='feind'||l==='krieg',gut=l=>l==='bund'||l==='frieden';

export class Begegnung{
 // F: Teil fremde, H: Stammlager
 constructor(F,H){Object.assign(this,{F,H,s:H.id,zu:'ruhig',zeit:0,frist:0,ganz:1,vorn:[],d:999,mahnT:0,letzte:false,lageVor:null})}
 get lage(){return this.F.ctx.St.lage('clan',this.s)}
 // Hat der Spieler eine Waffe in der Hand? Die Fackel ist das Zeichen, dass er in Frieden kommt
 get bewaffnet(){const J=this.F.ctx.J;return(J.wneu||J.waffe)!=='fackel'}
 // 0 alle nach Plan, 1 Kinder und Alte in die Zelte, 2 nur die Wachen draussen, 3 niemand
 get rueckzug(){return this.zu==='kampf'||this.zu==='versteckt'?3:this.zu==='danach'?2:this.zu==='geh'&&boese(this.lage)?1:0}
 // Kann man hier gerade reden? null oder ein Schluessel unter v5.fremde.nicht
 redeGrund(d){
  if(this.zu==='geh'&&boese(this.lage))return'geh';
  if(this.rueckzug)return'geh';
  if(!istErwachsen(d)&&this.zu!=='da')return'kind';
  return this.lage==='kuehl'&&this.bewaffnet?'waffe':null}
 wach(){return[...this.H.menschen.values()].filter(P=>!P.drin&&!P.t.fall&&!P.d.tot&&!P.geht)}
 setze(zu,frist=0){this.zu=zu;this.zeit=0;this.frist=this.ganz=frist;this.letzte=false}
 // Nacht, Regen und Ducken verbergen ihn, eine Fackel verraet ihn
 sicht(){
  const{J,S}=this.F.ctx,h=S.Uhr.stunde,nacht=h<5.5||h>20.8;
  // Durch eine geschlossene Palisade faellt nachts nur auf, wer dicht davor laermt
  const zu=S.W.wall?.verschlossen(this.s,J.p);
  return(zu&&!zu.drin?nacht?.45:.8:1)*(nacht?(this.bewaffnet?.62:1.15):1)*(S.Uhr.w[1]>.45||S.Uhr.w[3]>.6?.8:1)*(J.hock>.5?.62:1)}
 bemerkt(){
  const J=this.F.ctx.J,r=RING[this.lage]*this.sicht(),allein=!this.H.leute?.some(istErwachsen);
  return this.d<r&&this.wach().some(P=>(allein||istErwachsen(P.d))&&weit(P.p,J.p)<r*.9)}

 schritt(dt,d){
  this.d=d;this.zeit+=dt;
  const{F}=this,{St,J,Lb}=F.ctx,l=this.lage;
  if(!St.steht(this.s)){this.ende();return}
  if(F.kampfHier(this.H)){if(this.zu!=='kampf'){this.vorn=[];this.frei();this.setze('kampf')}return}
  if(this.zu==='kampf')this.setze('danach');
  if(this.zu==='danach'){if(this.zeit>SEKUNDEN.danach&&d>RING.krieg||this.zeit>SEKUNDEN.danachBis)this.ende();return}
  if(!J.an||J.leben<=0){this.ende();return}
  if(this.zu!=='ruhig'&&d>RING[l]+FORT){this.geht();return}
  // Im Gespraech steht die Frist still
  if(Lb.rede?.P.fremd){this.lageVor??=l;if(l!==this.lageVor)this.wende(l);this.vorn.length&&this.folge();return}
  if(this.lageVor!==l&&this.zu!=='ruhig')this.neu(l);
  this.lageVor=l;
  this[this.zu](dt,l,d);
  if(this.vorn.length||this.zu==='geh')this.folge()}

 // ---- Zustaende ----
 ruhig(dt,l){
  if(!this.bemerkt())return;
  const{F}=this,{J,S}=F.ctx;
  F.tippLager();
  if(gut(l)){
   this.setze('da');
   const L=this.wach().sort((a,b)=>weit(a.p,J.p)-weit(b.p,J.p)),h=S.Uhr.stunde,leise=h<5.5||h>21.7;
   L.slice(0,4).forEach((P,i)=>{P.achtet=12;P.grussAb=.3+i*.55});
   F.ruf(L.find(P=>P.tat==='wache')||L[0],leise?'leise':'gruss.'+this.s,'gemurmel');
   return}
  if(l==='kuehl'){
   const W=this.stell();
   if(this.bewaffnet){this.setze('weg',SEKUNDEN.weg);F.ruf(W,'waffe','ernst')}
   else{this.setze('da');F.ruf(W,'kuehl.'+this.s,'gemurmel')}
   return}
  // Wer kann das Lager verteidigen? Sind alle fort, bleibt nur das Zelt
  if(!F.ctx.St.kaempfer(this.s).length){F.ruf(this.wach().find(P=>istErwachsen(P.d)),'bitte','ernst');this.setze('versteckt');return}
  const W=this.stell();
  if(!this.bewaffnet){this.setze('geduldet');F.ruf(W,'duldung','ernst');return}
  this.setze('geh',l==='krieg'?SEKUNDEN.krieg:SEKUNDEN.geh);
  F.ruf(W,(l==='krieg'?'krieg.':'geh.')+this.s,l==='krieg'?'viele':'ruf')}
 da(dt,l,d){
  const{F}=this,J=F.ctx.J,zielt=J.ziel||J.zug>.2;
  if(l==='kuehl'){
   if(this.bewaffnet&&d<20){const W=this.stell();this.setze('weg',SEKUNDEN.weg);F.ruf(W,'waffe','ernst')}
   // nach einer Weile ist der Gast nichts Neues mehr
   else if(this.zeit>7&&this.vorn.length)this.loese();
   return}
  // am Feuer gruesst noch einmal, wer gerade am naechsten ist
  if(!this.amFeuer&&d<8&&this.zeit>5){
   const P=this.naechster(),h=F.ctx.S.Uhr.stunde;
   if(P&&weit(P.p,J.p)<9&&h>5.5&&h<21.7){this.amFeuer=true;P.gruss=1.6;P.achtet=9;F.ruf(P,'gruss.'+this.s,'gemurmel')}}
  // auch Freunde moegen es nicht, wenn jemand im Lager den Bogen spannt
  if((this.mahnT-=dt)<=0&&zielt&&this.bewaffnet&&d<16){this.mahnT=12;F.ruf(this.naechster(),'ziel','ernst')}}
 weg(dt){
  const{F}=this;
  if(!this.bewaffnet){this.setze('da');F.ruf(this.vorn[0],'danke','gemurmel');return}
  if((this.frist-=dt)<=0){this.setze('geh',SEKUNDEN.geh);F.ruf(this.vorn[0],'geh.'+this.s,'ruf')}}
 geh(dt,l){
  const{F}=this,v=F.ctx.v5().staemme[this.s],tag=F.ctx.St.tag;
  if(!this.bewaffnet){
   this.setze(boese(l)?'geduldet':'da');
   F.ruf(this.vorn[0],boese(l)?'duldung':'danke',boese(l)?'ernst':'gemurmel');return}
  this.frist-=dt;
  // die anderen lassen die Arbeit und schauen her
  for(const P of this.wach())if(!this.vorn.includes(P))P.achtet=30;
  if(this.frist<SEKUNDEN.letzte&&!this.letzte&&boese(l)){this.letzte=true;F.ruf(this.vorn[0],'letzte','ruf')}
  if(this.frist>0)return;
  if(boese(l)){if(!F.greift(this.s))this.setze('versteckt');return}
  // Ohne Feindschaft kein Kampf, aber es bleibt etwas haengen, einmal am Tag
  if(v.unhoeflich!==tag){v.unhoeflich=tag;F.aendere(this.s,UNHOEFLICH);F.ruf(this.vorn[0],'unhoeflich','ernst')}
  this.setze('weg',30)}
 geduldet(dt,l){
  const{F}=this;
  if(this.bewaffnet&&this.zeit>.5){this.setze('geh',l==='krieg'?3:SEKUNDEN.letzte+1);F.ruf(this.vorn[0],'letzte','ruf');this.letzte=true;return}
  if(this.zeit>SEKUNDEN.geduld){this.setze('geh',SEKUNDEN.geh);F.ruf(this.vorn[0],'geh.'+this.s,'ruf')}}
 versteckt(dt,l){if(this.zeit>(boese(l)?SEKUNDEN.versteckt:SEKUNDEN.schreck))this.ende()}

 // Die Beziehung hat sich in der Begegnung geaendert, durch ein Gespraech, einen Pfeil oder eine Nachricht aus dem Tal
 neu(l){
  if(this.zu==='versteckt')return;
  if(gut(l)){this.loese();this.setze('da');return}
  this.vorn.slice(VORN[l]).forEach(P=>this.gibFrei(P));this.vorn.length=Math.min(this.vorn.length,VORN[l]);
  this.stell();
  if(l==='kuehl'){this.setze(this.bewaffnet?'weg':'da',SEKUNDEN.weg);return}
  if(this.bewaffnet){this.setze('geh',SEKUNDEN.geh);this.F.ruf(this.vorn[0],'geh.'+this.s,'ruf')}
  else this.setze('geduldet')}
 // dasselbe mitten im Gespraech: wer zum Feind wird, hoert auf zu reden
 wende(l){
  const schlechter=boese(l)&&!boese(this.lageVor),P=this.F.ctx.Lb.rede.P;
  if(schlechter&&P.heim===this.H){this.lageVor=l;this.zu='ruhig';this.F.brichAb('umschwung')}
  else if(!schlechter)this.lageVor=l}
 geht(){
  if(this.zu==='geh'||this.zu==='geduldet')this.F.ruf(this.vorn[0],'fort','gemurmel');
  this.ende()}
 ende(){this.amFeuer=false;this.loese();if(this.zu!=='ruhig')this.setze('ruhig');this.frei()}
 frei(){for(const P of this.H.menschen.values()){P.achtet=undefined;if(!P.geht)P.befehl=null}}

 // ---- Wer sich ihm entgegenstellt ----
 naechster(){const J=this.F.ctx.J;return this.wach().filter(P=>istErwachsen(P.d)&&!P.hoehe).sort((a,b)=>weit(a.p,J.p)-weit(b.p,J.p))[0]||null}
 // holt so viele nach vorn, wie die Lage verlangt, notfalls aus den Zelten; liefert den Ersten, der auch spricht
 stell(){
  const{F,H,lage:l}=this,{St,J}=F.ctx,fuehrt=St.anfuehrer(this.s)?.id;
  this.vorn=this.vorn.filter(P=>!P.d.tot&&H.menschen.get(P.name)===P);
  const da=d=>H.menschen.get(d.id),K=H.leute.filter(d=>istErwachsen(d)&&stufe(d)!=='alt'&&d.leben>TAL.flucht&&!d.krank),n=Math.min(VORN[l]||1,Math.ceil(K.length*.7));
  const wert=d=>{const P=da(d);return(P&&!P.drin?weit(P.p,J.p)+(P.hoehe?9:0):35)+(/kampf|jagd/.test(d.amt)?0:12)-(d.id===fuehrt&&boese(l)?6:0)};
  for(const d of K.sort((a,b)=>wert(a)-wert(b))){
   if(this.vorn.length>=n)break;
   const P=da(d)||F.wecke(H,d);
   if(P&&!this.vorn.includes(P)&&!P.redend)this.vorn.push(P)}
  this.vorn.forEach((P,i)=>{P.befehl??={ort:this.platz(i),tat:this.haltung(),blick:1,eile:boese(l)?1.9:1.2};P.achtet=30});
  return this.vorn[0]||null}
 haltung(){return boese(this.lage)?this.zu==='geduldet'?'halt':'droh':this.zu==='geh'?'weise':this.zu==='da'?'wache':'halt'}
 // Platz i im Halbkreis zwischen dem Spieler und der Lagermitte
 platz(i){
  const{H}=this,J=this.F.ctx.J,x=J.p.x-H.x,z=J.p.z-H.z,d=Math.hypot(x,z)||1,q=Math.atan2(x,z),o={};
  const r=Math.max(3.2,Math.min(d-(boese(this.lage)?4.6:3.2),14.5))-.6*(i>0),w=q+(i%2?1:-1)*Math.ceil(i/2)*2.2/Math.max(r,4);
  o.x=Math.sin(w)*r;o.z=Math.cos(w)*r;
  // nicht in ein Zelt, nicht ins Feuer
  for(let k=0;k<3;k++)for(const[a,b,c]of H.L.kreise){const e=Math.hypot(o.x-a,o.z-b),m=c+.45;if(e<m&&e>.01){o.x=a+(o.x-a)/e*m;o.z=b+(o.z-b)/e*m}}
  o.yaw=Math.atan2(x-o.x,z-o.z);
  return o}
 folge(){
  const tat=this.haltung();
  if(this.zeit>.5)this.stell();
  this.vorn.forEach((P,i)=>{
   const b=P.befehl,neu=this.platz(i);
   if(!b)return;
   if(weit(b.ort,neu)>1.7)Object.assign(b.ort,neu);
   if(b.tat!==tat){b.tat=tat;if(P.zu==='tut'){P.tat=tat;P.tatT=0}}})}
 gibFrei(P){P.befehl=null;P.achtet=8}
 loese(){for(const P of this.vorn)this.gibFrei(P);this.vorn=[]}}
