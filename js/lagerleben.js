// Leben im Lager: das freie Tal mit Sippe, Garten, Feuer, Gespraechen, Schlaf und Auftraegen
import {EIGEN} from './plaetze.js';import {taugt} from './jagdtrupp.js';import {nameIn} from './namen5.js';
import {T,U} from './kern.js';import {WERTE} from './arten.js';import {t,satz,zahl,fuell} from './sprache.js';import {Z} from './zeichen.js';import {Dorf,REZEPT,AUF,PFLANZEN,SACHEN,GEMACHT} from './dorf.js';import {AESTE,EP,brauche,lage,lerne,fehlt} from './koennen.js';import {ANBAU} from './garten.js';import {fluss} from './welt.js';
import {redet,stimme} from './regung.js';import {trauert} from './familie.js';import {V5,RANG} from './anschluss.js';import {ruestung} from './ruestung.js';import {gemeint} from './sippe.js';import {zielZeilen,ordneZiele} from './anzeige.js';import {imSatz,STAEMME} from './staemme.js';import {SECHS,istErwachsen,istDu,rolle,dienste,kannMit,nachfolge,leute} from './personen.js';
const $=s=>document.querySelector(s),V=T.Vector3,kl=T.MathUtils.clamp,zf=(a,b)=>a+Math.random()*(b-a),PI=Math.PI,dw=(a,b)=>{let d=(b-a)%(PI*2);if(d>PI)d-=PI*2;if(d<-PI)d+=PI*2;return d};
// Wer oder was den Jaeger zu Boden brachte: durch=[Art des Schadens, Stamm]. Darunter steht, was daraus wird
export const gefallen=durch=>{const[a,s]=durch||[],k='v5.anzeige.tod.'+a,x=STAEMME.includes(s)?imSatz(t,'v5.anzeige.tod.stamm',s):TOD.includes(a)?t(k):'';return(x?`<b>${x}</b><br>`:'')+t('verloren')};
const TOD=['elch','oryx','yak','elasmotherium','warzenschwein','stachelschwein','eisbaer','dachs','leopard','schneeleopard','rothund','klappmuetze','rothirsch','mufflon','wildkatze','makak','auerhahn','schwan','uhu','schneeeule','bartgeier','wolf','loewe','saebel','krokodil','hyaene','vielfrass','strauss','gift','auerochse','moschus','wildschwein','steinbock','baer','mammut','nashorn','walross','wisent','hirsch','sturz','luft','falle','brand','blitz','kaelte','durst','baum','treibholz','steinschlag','jaguar','tiger','waldelefant','riesenaffe','riesenfaultier','zwergflusspferd','gaur','pekari','bongo','ameisenbaer','glyptodon','mandrill','kasuar','waran','anakonda','harpyie'];
// Herden im Tal: Art, Zahl, Ort, Suchkreis, Streuung
// Auf welcher Seite des Flusses liegt das Lager? Streunende Woelfe bleiben auf dieser Seite, mindestens r Meter vom Wasser
const SEITE=EIGEN.fern?0:Math.sign(EIGEN.x-fluss(EIGEN.z)),hueben=(x,z,r)=>!SEITE||(x-fluss(z))*SEITE>r;
const HERDEN=[['rentier',7,-25,-155,40,1.3],['hirsch',4,222,268,40,1],['wisent',7,350,140,50,1.3],['mammut',4,-165,262,40,1.5],['wolf',3,120,-330,50,1.4],['loewe',1,-120,-430,60,1],
 ['pferd',8,150,-95,45,1.4],['nashorn',2,-300,60,50,1.4],['baer',1,-265,-290,40,1]];
// Zelte: Mitte, Halbmesser, Tuer (relativ zum Lager)
const ZELTE=[[-5.2,-3.4,2.3,-4.2,-2.8],[1.2,-7.0,2.6,1.2,-5.4],[6.8,-2.6,2.2,5.6,-2.1]];
const FISCH=/^(forelle|lachs|hecht)$/,GRUND=/^(fleisch|fell|knochen)$/;
const ding=a=>t(GRUND.test(a)?a:'ding.'+a),bild=a=>Z[a]||'';
// ---- Texte je Person ----
// Die sechs aus V4 sprechen mit eigenen Worten, solange sie ihr altes Amt haben; alle anderen mit den Texten ihres Amts
const eigen=d=>!!SECHS[d.id]&&rolle(d)===(SECHS[d.id].amt||'kind');
export const nameVon=d=>!d?'':d.id==='du'?t('v5.personen.du'):SECHS[d.id]?t('leute.'+d.id)[0]:nameIn(String(d.name)).replace(/[<>&]/g,'');
const amtName=(amt,d)=>t('v5.personen.amt.'+amt)[d.w==='m'?1:0];
export const amtVon=d=>d.amt_?t('v14.treffen.amt.'+d.amt_):d.haendler?t('v9.haendler.amt')[d.w==='m'?1:0]:eigen(d)?t('leute.'+d.id)[1]:amtName(rolle(d),d);
// [Vorstellung, Satz, Satz, Satz]
const worte=d=>eigen(d)?t('leute.'+d.id).slice(2):fuell(t('v5.personen.rede.'+rolle(d)),{name:nameVon(d)});
// Reihenfolge der Handlungen, die [E] ausloest, wie in V4
const RANGE={mammut:RANG.fund,reden:RANG.reden,wild:RANG.wild,wasser:RANG.wasser,beet:RANG.beet,feuer:RANG.feuer,zelt:RANG.zelt};
const abend=(h=0)=>h>=19.9||h<5.4;
export class Leben{
 // G: Zugriff auf das Spiel {S,st,melde,blatt,schwarz,klick,sichere,sperren,entsperren,ausruesten,weiter,wach,karte,ziel}
 constructor(G){this.G=G;this.S=G.S;G.S.traurig=t=>!!(t.person&&this.D?.v5&&trauert(this.D.v5,t.person));this.an=false;this.rede=null;this.akt=null;this.H=[];this.D=new Dorf(G.S,G.st,(w,...a)=>this.ruf(w,...a));
  const S=this.S;S.beiHase=()=>{if(this.an&&this.fern()<60)this.G.melde(t('ruf.hasen'),'boese')};S.beiHaseWeg=()=>{if(this.an&&this.fern()<60){this.G.melde(t('ruf.hasenWeg'));this.D.ereignis('hase')}};S.Si.stand=()=>this.D.v5;S.Si.beiRuf=(P,k)=>this.G.melde(this.zuruf(k,P),'gut')}
 name(id){return nameVon(this.D.wer(id))}
 // Zeilen weglassen, die von jemandem erzaehlen, der nicht mehr da ist
 passt(x){return!Object.keys(SECHS).some(id=>!this.D.lebt(id)&&x.includes(t('leute.'+id)[0]))}
 // was die Begleitung ruft: von Dako und ueber ihn wie in V4, sonst mit Namen
 zuruf(k,P){const x=t('v5.personen.ruf')[k],dako=P?P.name==='dako':this.D.lebt('dako');return!x||dako?t('ruf.'+k):fuell(x,{name:P?nameVon(P.d):''})}
 get v(){return this.D.v}
 fern(){const p=this.S.Orte.ort(),[lx,lz]=this.S.W.lager;return Math.hypot(p.x-lx,p.z-lz)}
 // ---------- Welt auf- und abbauen ----------
 auf(){const{S,v}=this,U_=S.Uhr,[lx,lz]=S.W.lager;this.an=true;U_.fest=null;U_.laeuft=1;U_.beiTag=n=>this.neuerTag(n);U_.setze({tag:v.tag,stunde:v.stunde,schnee:v.schnee,nass:v.nass,pfu:v.pfu||0,tau:v.tau||0,halt:1});this.wind();S.Ga.laden(v.garten);S.Ga.auf();S.Si.auf();S.schutz=p=>Math.hypot(p.x-lx,p.z-lz)<(S.W.plaetze[0].schutz||16);
  this.H=HERDEN.map(d=>({d,h:this.herde(d),leer:0}));this.sT=30;this.kT=0;this.aT=0;this.akt=null;this.weg={fleisch:0,fell:0,knochen:0};this.nachtS=abend(U_.stunde);this.dunkelT=0;this.saat=null;this.hz=0;this.begrabe();this.fundort();return[lx+.5,lz+11.6,lx-.3,lz]}
 ab(){if(!this.an)return;this.schluss(1);V5.alle('ab');this.sichern();this.an=false;this.S.schutz=null;this.S.Uhr.beiTag=null;this.S.Si.ab();this.S.Ga.ab();this.akt=null;this.fuellt=0;if(this.fd){this.S.K.S.remove(this.fd.m);this.fd=null}this.H=[]}
 herde([art,n,x,z,r,weit]){return this.S.herde(art,n,...this.S.platz(x,z,r),{weit})}
 wind(){const h=this.S.Uhr.zeit,a=2.2+1.1*Math.sin(h*.19)+.6*Math.sin(h*.071+2),w=U.uWind.value;w.x=Math.sin(a);w.y=Math.cos(a)}
 sichern(){const{S,v}=this,u=S.Uhr;if(this.an)this.merkLeib();if(this.an)Object.assign(v,{tag:u.tag,stunde:+u.stunde.toFixed(3),schnee:+u.schnee.toFixed(3),nass:+u.nass.toFixed(3),pfu:+u.pfu.toFixed(3),tau:+u.tau.toFixed(3),garten:S.Ga.sichern()});this.G.sichere();if(this.an)this.G.morgen?.(u.tag,u.stunde)}
 // Leben und Pfeile bleiben, wie sie sind, solange ein Ueberfall laeuft oder jemand liegt: das Hauptmenue heilt dann nicht.
 // v5.leib={leben,pfeil,speer}, oder {tot:1,durch}: das Spiel ging aus, waehrend der Jaeger am Boden lag (spiel.js)
 merkLeib(){const v5=this.D.v5,J=this.S.J;if(v5.leib?.tot)return;if(this.unruhe()&&J.leben>0)v5.leib={leben:Math.round(J.leben),pfeil:J.mun.pfeil,speer:J.mun.speer};else delete v5.leib}
 leib(){const l=this.D.v5.leib,J=this.S.J;if(!l||l.tot||!this.unruhe())return;J.leben=Math.max(1,Math.min(J.maxLeben,l.leben||1));for(const k of['pfeil','speer'])J.mun[k]=Math.max(0,Math.min(J.max[k],l[k]||0))}
 // wer von der Sippe gerade am Boden liegt, auch der Wolf
 liegt(){const v5=this.D.v5,d=this.D.sippe.find(d=>d.nieder!=null);return d?nameVon(d):v5.welpe?.st==='mit'&&v5.welpe.nieder!=null?v5.welpe.name:null}
 gefahr(){const v5=this.D.v5;return!!v5.alarm||v5.kaempfe.some(k=>k.b==='clan')}
 unruhe(){return this.gefahr()||this.liegt()!==null}
 // warum man jetzt nicht schlafen kann, oder null
 wach(){return this.gefahr()?t('v5.anzeige.schlaf.gefahr'):this.liegt()!==null?t('v5.anzeige.schlaf.liegt',this.liegt()):null}
 // ---------- Meldungen des Dorfs ----------
 ruf(was,x){const{melde}=this.G,{S,D}=this;if(was==='punkt'){S.ton.spiel('aufstieg',.7);melde(satz(t('ruf.punkt')),'gut')}
  else if(was==='waechst'){S.A.setze(x);if(this.an){S.ton.spiel('erfolg',.6);melde(t('ruf.auf'+x),'gut')}}
  else if(was==='karg'){S.A.setze(x);if(this.an)melde(t('ruf.karg'),'boese')}
  else if(was==='hunger'){const j=performance.now();if(this.an&&!(j-(this.hT||-1e9)<90000)){this.hT=j;const d=D.wer(dienste(D.v5).feuer);melde(!d?t('v5.personen.ruf.hungerLeer'):d.id==='neva'?t('ruf.hunger'):fuell(t('v5.personen.ruf.hunger'),{name:nameVon(d)}),'boese')}}
  else if(was==='satt')V5.ruf('vorrat',x);
  else if(was==='stand')this.pruefe();this.G.ziel?.()}
 // erledigte Auftraege einmal melden
 pruefe(){for(const a of this.D.offene){const e=this.v.auf[a.p],f=this.D.fertig(a);if(f&&!e.ok){e.ok=1;this.S.ton.spiel('fund',.6);this.G.melde(t('ruf.bereit',this.name(a.p)),'gut')}else if(!f)e.ok=0}}
 // etwas in den Beutel stecken
 nimm(a,n,laut=1){this.D.gib(a,n);if(laut)this.G.melde(`+${n} ${ding(a)}`,'gut');this.pruefe();this.G.ziel?.()}
 // Beute vom Tier; verloren geht nur, was seit dem letzten Lagerbesuch dazukam
 beute(b){for(const k in b){this.D.gib(k,b[k]);if(this.weg&&k in this.weg)this.weg[k]+=b[k]}this.pruefe()}
 // Erfahrung fuer erlegte Tiere
 erlegt(w,zone){const{D}=this,mit=this.S.Si.L.filter(P=>P.folge).map(P=>P.name),allein=!w.meineT;let n=EP[w.art]||WERTE[w.art]?.ep||10;if(zone==='Herz'||zone==='Hals')n+=EP.herz;if(w.meineT===1&&!w.dakoT)n+=EP.sauber;if(allein)n=Math.round(n/2);if(w.jung)n=Math.ceil(n/4);D.ereignis('erlege',w.art,1,mit);D.ep(n);return n}
 klein(k){const a=FISCH.test(k.art)?'fisch':k.art;this.D.ereignis('klein',a);if(a==='hase')this.D.ereignis('hase');this.D.ep(EP.klein);V5.ruf('erlegt',{art:'klein',was:a,w:null,meins:true,allein:true,frei:this.an})}
 // ---------- Ablauf ----------
 schritt(dt,echt,frei){const{S,D}=this,J=S.J,u=S.Uhr;if(u.vergangen&&!S.mitglied){D.vergeht(u.vergangen);V5.alle('zeit',u.vergangen,false)}/* wer im Clan des Gastgebers mitspielt, fuer den rechnet der (zusammen.js) */this.wind();if((this.sT-=echt)<0){this.sT=30;this.sichern()}if((this.kT-=echt)<0){this.kT=.5;this.selten();V5.alle('selten')}V5.alle('schritt',dt,echt);
  if(this.rede){this.blick(echt);this.akt=null;return}if((this.aT-=echt)<0){this.aT=.09;this.akt=frei?this.suche():null}this.halte(echt)}
 // Handlungen, die Zeit brauchen: [E] halten, Fortschritt hz 0..1. Danach erst wieder nach dem Loslassen
 halte(echt){const a=this.akt,J=this.S.J;if(!J.greif||!a?.halten){if(!J.greif||this.hz>0)this.hz=0;return}if(this.hz<0)return;if(this.hk!==a.art){this.hk=a.art;this.hz=0}this.hz+=echt/a.halten;if(this.hz>=1){this.hz=-1;a.tu?.()}}
 // [E] gedrueckt
 greife(){const a=this.akt;if(a&&!a.halten)a.tu?.()}
 selten(){const{S,D,v}=this,J=S.J,u=S.Uhr,[lx,lz]=S.W.lager,L=this.fern(),weit=w=>Math.hypot(w.p.x-J.p.x,w.p.z-J.p.z);v.tag=u.tag;v.stunde=+u.stunde.toFixed(3);if(L<18)for(const k in this.weg)this.weg[k]=0;this.G.ziel?.();
  // wer ausserhalb von tod() gegangen ist, hinterlaesst keine Auftraege
  if(Object.keys(v.auf).some(p=>!D.lebt(p))){D.raeumeAuf();this.fundort()}S.Si.gleiche();if(S.Si.tote.length)this.begrabe(P=>weit({p:P.t.g.position})>60&&u.zeit-P.seit>8);
  // wer giesst, giesst wirklich
  for(const P of S.Si.L)if(P.tat==='giess'&&P.zu==='tat'&&P.tatT>5){const b=S.Ga.beete[+P.ziel.ort.slice(4)];if(b)b.f=1}
  // Herden kommen nach einem halben Tag wieder, wenn niemand hinsieht, auch wenn sie weit vertrieben wurden
  for(const e of this.H){const l=e.h.L.filter(w=>!w.tot&&!w.weg);if(l.filter(w=>!w.jung).length>e.d[1]*.4&&Math.hypot(e.h.mitte.x-e.d[2],e.h.mitte.z-e.d[3])<240||l.some(w=>w.verhalten)){e.leer=0;continue}e.leer||=u.zeit;if(u.zeit-e.leer>12&&Math.hypot(J.p.x-e.d[2],J.p.z-e.d[3])>240&&l.every(w=>w.d>190)){for(const w of l)this.raus(w);this.ohne(e.h);e.h=this.herde(e.d);e.leer=0}}
  for(const w of[...S.tiere])if(w.tot&&weit(w)>190&&(w.alt=(w.alt||0)+.5)>150)this.raus(w);
  // Nacht: Woelfe streifen ums Lager, bleiben aber dem Feuer fern
  const n=abend(u.stunde);if(n&&!this.nachtS&&L<200)this.G.melde(t('ruf.nacht'));this.nachtS=n;this.pruefe();
  // am Lager werden Koecher und Speere aufgefuellt
  if(L<13&&J.waffe&&Object.keys(J.max).some(k=>J.mun[k]<J.max[k])&&!J.ziel){J.mun={...J.max};if(!V5.sammle('gefahr').some(n=>n>=.5)&&!(S.Uhr.zeit-this.vollZeit<1)){this.vollZeit=S.Uhr.zeit;S.ton.spiel('fund',.3);this.G.melde(t('ruf.koecher'))}}
  if(this.rudel){const l=this.rudel.L.filter(w=>!w.tot&&!w.weg);if(!l.length||!n&&l.every(w=>w.d>110))this.rudelFort();
   // im Bogen um den Feuerschein traben
   else if((this.rudel.umT-=.5)<0){const R=this.rudel;R.umT=zf(6,10);for(let k=0;k<6;k++){R.wi+=zf(.35,.75)*R.dir;const q=n?S.winter?zf(25,38):zf(36,54):170,x=lx+Math.sin(R.wi)*q,z=lz+Math.cos(R.wi)*q;if(S.W.hoehe(x,z)>.4&&hueben(x,z,10)){R.m.set(x,0,z);break}if(k===2)R.dir*=-1}}}
  else if(!S.gast&&(u.stunde>21.2||u.stunde<4)){this.dunkelT+=.5;if(this.dunkelT>(S.winter?15:45)&&L<140){const a=Math.random()*6.283,q=S.platz(lx+Math.sin(a)*88,lz+Math.cos(a)*88,24);if(hueben(q[0],q[1],12)&&Math.hypot(q[0]-J.p.x,q[1]-J.p.z)>45){const R=this.rudel=S.herde('wolf',2+(v.tag>3?1:0)+(S.winter?2:0),q[0],q[1],{weit:.6});R.streift=1;R.umT=2;R.wi=Math.atan2(q[0]-lx,q[1]-lz);R.dir=Math.random()<.5?-1:1;R.zt=1e9;S.ton.tier('wolf','heul',this.rudel.L[0].p)}}}}
 raus(w){const S=this.S,i=S.tiere.indexOf(w);if(i>=0){for(const g of[...S.Ge.L])if(g.halt===w)S.Ge.weg(g);S.tiere.splice(i,1);w.T.weg();w.weg=1}}
 ohne(h){const L=this.S.herden,i=L.indexOf(h);if(i>=0)L.splice(i,1)}
 neuerTag(n){this.v.tag=n;this.v.stunde=0;this.G.ziel?.();if(!this.S.mitglied)V5.alle('tag',n)}
 // ---------- Was [E] gerade tut ----------
 suche(){const J=this.S.J;if(J.geist)return J.geist.tun;if(J.reitet)return J.reitet.wild||J.ziel?null:this.S.W.sturm?.imSattel()||(J.reitet.h.v>2.5?null:J.reitet.tun);if(J.schw&&!J.ziel&&J.leben>0)return this.S.W.boot?.schwimmer(J.p)||(J.unter?null:this.S.W.eiskante?.(J.p))||null;if(J.schw||J.ziel||J.leben<=0)return null;const a=this.lagerTun(),b=V5.suche(J.p),r=b&&(!a||b.rang<RANGE[a.art]||b.tu&&!a.tu||b.wert<a.wert)?b:a;J.meint=r?.wer||null;return r}
 lagerTun(){const{S,D}=this,J=S.J,p=J.p,Ga=S.Ga,[lx,lz]=S.W.lager,sx=-Math.sin(J.yaw),sz=-Math.cos(J.yaw),vor=(x,z)=>{const d=Math.hypot(x-p.x,z-p.z)||1;return((x-p.x)*sx+(z-p.z)*sz)/d};
  if(this.fd&&Math.hypot(this.fd.x-p.x,this.fd.z-p.z)<2.3)return{art:'mammut',text:t(D.aktiv('lumi')?.id==='lumi1'?'tun.mammut':'v5.personen.mammut'),tu:()=>this.hebAuf()};
  const P=S.Si.naechste(J);if(P)return{art:'reden',wer:P,wert:gemeint(J,P,2.5),text:t('tun.reden',nameVon(P.d)),tu:()=>this.sprich(P)};
  const g=Ga.naechstes(J);if(g?.typ==='wild')return{art:'wild',text:t('tun.sammeln',ding(g.art)),tu:()=>{const r=Ga.pfluecke(g.e);D.ep(1);this.nimm(r.art,r.n)}};
  if(g?.typ==='wasser')return{art:'wasser',text:t('tun.wasser'),tu:()=>{Ga.schoepfe(g);this.G.melde(t('ruf.wasser'))}};
  if(g?.typ==='beet'){const b=g.b;if(!b.art)return{art:'beet',text:t('tun.pflanzen'),tu:()=>this.setzen(g.i)};if(b.w>=1)return{art:'beet',text:t('tun.ernten',ding(b.art)),tu:()=>{const r=Ga.ernte(g.i);D.ereignis('ernte');D.ep(EP.ernte);this.nimm(r.art,r.n)}};
   if(b.f<.35)return Ga.wasser>0?{art:'beet',text:t('tun.giessen',Ga.wasser),tu:()=>Ga.giesse(g.i)}:{art:'beet',text:t('tun.durst')};return{art:'beet',text:t('tun.waechst',ding(b.art),Math.floor(b.w*100))}}
  if(Math.hypot(p.x-lx,p.z-lz)<2.5&&vor(lx,lz)>.55)return{art:'feuer',text:t('tun.kochen'),tu:()=>this.G.blatt('feuer')};
  for(const[x,z,r,a,b]of ZELTE){const dx=p.x-lx-x,dz=p.z-lz-z;if(Math.hypot(dx,dz)<r+1.25&&Math.abs(dw(Math.atan2(dx,dz),Math.atan2(a-x,b-z)))<.62&&vor(lx+x,lz+z)>.5){const nein=this.wach();return nein?{art:'zelt',text:nein}:{art:'zelt',text:t('tun.schlafen'),tu:()=>{this.zelt=[x,z,r,a,b];this.G.blatt('schlafen')}}}}
  return null}
 // ---------- Beete ----------
 setzen(i){const k=this.saat,j=performance.now();this.beet=i;if(k&&j-this.saatT<40000&&this.D.hab(k)>0){this.pflanze(k);return}this.G.blatt('setzen')}
 pflanze(a){if(this.D.hab(a)<1)return;this.D.gib(a,-1);this.S.Ga.pflanze(this.beet,a);this.saat=a;this.saatT=performance.now();this.G.ziel?.()}
 // ---------- Das kleine Mammut am Fluss ----------
 fundort(){const soll=this.D.offene.some(a=>a.typ==='finde'&&!this.D.fertig(a));if(!soll){if(this.fd){this.S.K.S.remove(this.fd.m);this.fd=null}return}if(this.fd)return;const S=this.S,W=S.W,[,lz]=W.lager;let b=[W.lager[0]-30,lz];suche:for(let z=lz+34;z>lz-40;z-=4)for(let x=fluss(z);x<W.lager[0];x+=.5){const h=W.hoehe(x,z);if(h<.22)continue;let frei=h<.9;W.stamm(x,z,2,()=>frei=false);W.felsNah(x,z,3,()=>frei=false);if(frei){b=[x+.4,z];break suche}break}
  const m=S.Si.ding('figur');m.scale.setScalar(1.9);m.position.set(b[0],W.hoehe(...b)-.012,b[1]);m.rotation.set(.05,2.3,.10);this.fd={x:b[0],z:b[1],m}}
 hebAuf(){this.S.ton.spiel('pfluecken0',.7);this.D.ereignis('finde');this.fundort()}
 // ---------- Heilen und Pfeile ----------
 heile(){const{S,G}=this,J=S.J,g=this.v.gut,f=J.maxLeben-J.leben;if(J.leben<=0||J.unter)return;const wu=ruestung.wunden;if(!(g.salbe>0)&&ruestung.verbinde())return;if(f<1&&!(g.salbe>0&&wu.blut+wu.bein+wu.arm+(wu.gift||0)>.12)){G.melde(t('ruf.gesund'));return}if(g.braten>0&&(f<=45||!g.salbe)&&!(g.salbe>0&&wu.blut+wu.bein+wu.arm+(wu.gift||0)>.12)){g.braten--;J.leben=Math.min(J.maxLeben,J.leben+40);S.ton.spiel('essen',.8);G.melde(t('ruf.braten'),'gut')}else if(g.salbe>0){g.salbe--;ruestung.heile(1);J.leben=J.maxLeben;S.ton.spiel('schaben',.5);G.melde(t('ruf.salbe'),'gut')}else G.melde(t('ruf.keinHeil'))}
 pfeilwahl(){const J=this.S.J,g=this.v.gut,L=[null,...['gift','brand'].filter(a=>g[a]>0)];if(L.length<2){J.pfeilart=null;this.G.melde(t('ruf.keineArt'));return}const a=J.pfeilart=L[(L.indexOf(J.pfeilart??null)+1)%L.length];this.S.ton.spiel('klick',.4);this.G.melde(a?ding(a)+t('v5.zeichen.doppel')+g[a]:t('ruf.spitze'))}
 verschossen(g){const v=this.v.gut,J=this.S.J,a=g.gift?'gift':g.brand?'brand':null;if(!a)return;v[a]=Math.max(0,v[a]-1);if(!v[a])J.pfeilart=null}
 // brennende Pfeile: Flamme an der Spitze, im Wasser aus
 flammen(dt){const P=this.S.P;for(const g of this.S.Ge.L){if(!g.brand||g.nass||(g.bT=(g.bT||0)+dt)>8)continue;const p=g.m.localToWorld(_p.set(0,0,-g.lang*(g.halt?.55:.94))),s=g.bT>6?(8-g.bT)/2:1;g.fl=(g.fl||0)+dt*(g.frei?90:30);while(g.fl>1){g.fl--;P.neu({art:5,x:p.x+zf(-.015,.015),y:p.y+zf(0,.03),z:p.z+zf(-.015,.015),vy:g.frei?.1:.5,s0:.10*s*zf(.7,1.2),s1:.03,l:g.frei?.16:.32,a:.6,ein:.2})}if(Math.random()<dt*6)P.neu({art:1,x:p.x,y:p.y+.04,z:p.z,vx:zf(-.3,.3),vy:zf(.5,1.4),vz:zf(-.3,.3),br:.6,s0:.0035,s1:.001,l:zf(.5,1.2),c:[14,4.4,.8]});if(!g.frei&&Math.random()<dt*3)P.neu({art:0,x:p.x,y:p.y+.1,z:p.z,vy:.5,s0:.05,s1:.25,a:.14,l:1.8,c:[.2,.19,.18]})}}
 treib(){const Si=this.S.Si,P=Si.gefaehrte(),r=Si.treibe(P||undefined);this.G.melde(this.zuruf(r,P),r==='treibGeht'?'gut':'')}
 // ---------- Tod ----------
 // Einziger Weg, auf dem jemand aus dem Spielstand stirbt. grund: kampf, tier, jagd, hunger, krankheit, alter;
 // von: Kennung oder Partei des Urhebers. Liefert den Datensatz, null bei Kindern, beim Spieler und bei schon Toten
 tod(id,grund='sonst',von=null){const{S,D,v,G}=this,d=D.wer(id);if(!d||istDu(id)||d.tot||!istErwachsen(d))return null;
  const clan=d.stamm==='clan',P=S.Si.von(id),vorher=dienste(D.v5);
  Object.assign(d,{tot:{tag:this.an?S.Uhr.tag:v.tag,grund,von},nieder:null,leben:0,krank:0});
  if(this.rede?.n===id){this.danach=null;this.schluss()}this.akt=null;
  if(P){const mit=P.folge;P.seit=S.Uhr.zeit;S.Si.falle(P);if(mit)G.ausruesten()}
  if(S.kaempfer)S.kaempfer=S.kaempfer.filter(w=>w.d!==d);
  this.begrabe();D.raeumeAuf();this.fundort();nachfolge(D.v5,d.stamm);
  if(clan){G.melde(fuell(t('v5.personen.tod')[grund]||t('v5.personen.tod.sonst'),{name:nameVon(d)}),'boese');const jetzt=dienste(D.v5);for(const amt in jetzt)if(jetzt[amt]&&jetzt[amt]!==vorher[amt]){const q=D.wer(jetzt[amt]);G.melde(fuell(t('v5.personen.neueAufgabe'),{name:nameVon(q),amt:amtName(amt,q)}))}}
  // gesichert wird in regeln.js, wenn die laufende Rechnung fertig ist
  V5.ruf('tod',d);G.ziel?.();return d}
 // Tote der Sippe, deren Koerper nicht (mehr) daliegt, bekommen ein Grab in v5.graeber; wann(P): diese Koerper jetzt wegraeumen
 begrabe(wann){const{S,D}=this,g=D.v5.graeber;for(const P of[...S.Si.tote])if(wann?.(P))S.Si.fort(P);if(S.mitglied)return;
  for(const d of leute(D.v5))if(d.tot&&d.stamm==='clan'&&d.id!=='du'&&!g.some(x=>x.id===d.id)&&!S.Si.tote.some(P=>P.d===d))g.push({id:d.id,tag:d.tot.tag-(d.tot.nacht||0)})}
 // ---------- Schlafen, ohnmaechtig werden ----------
 stunden(w){const h=this.S.Uhr.stunde,b=z=>{let d=z-h;while(d<.5)d+=24;return d};return w==='morgen'?b(6.5):w==='abend'?b(18):3}
 // Wer bis in den Tag schlaeft, trifft das Rudel der Nacht nicht mehr: sonst wartet es am Morgen vor dem Lager, etwa auf dem Weg zum Bau des Welpen
 rudelFort(){for(const w of this.rudel.L)if(!w.tot&&!w.weg)this.raus(w);this.ohne(this.rudel);this.rudel=null;this.dunkelT=0}
 vergeh(h){const{S,D}=this;S.Uhr.vor(h);if(!abend(S.Uhr.stunde)&&this.rudel&&!this.rudel.L.some(w=>w.verhalten))this.rudelFort();S.Ga.schritt(0,h);D.vergeht(h);V5.alle('zeit',h,true);this.begrabe(()=>h>=3);for(const P of S.Si.L)if(P.folge)S.Si.zumir(P);else{P.rede=0;P.zuvor=null;S.Si.stelle(P,S.Si.plan(P))}this.nachtS=abend(S.Uhr.stunde);this.dunkelT=0;for(const h_ of S.herden){h_.panik=0;h_.jagd=0;h_.dran=null}S.K.lumNeu=true}
 // als Gast: Die Uhr ist gesprungen, jeder steht, wo er jetzt hingehoert
 springe(){const{S}=this;for(const n of['krieger','fremde','haendler','seefahrer'])V5.teile.find(x=>x.name===n)?.zeit(1,true);for(const P of S.Si.L)if(P.folge)S.Si.zumir(P);else if(!P.rede){P.zuvor=null;S.Si.stelle(P,S.Si.plan(P))}this.nachtS=abend(S.Uhr.stunde);S.K.lumNeu=true}
 // Stunden bis zum naechsten Horn oder null; ein Fehler in der Vorausschau darf niemanden wach halten
 horn(h){try{return V5.ctx.St.horcht(h)}catch(e){console.error('V5 horcht',e);return null}}
 schlafe(w){if(this.wach()||this.S.mitSchlaf?.(w)){this.G.weiter();return}return this.schlaf(w).catch(e=>this.G.panne(e))}
 wielange(w){const h=this.stunden(w);return Math.max(.1,Math.min(h,this.horn(h)??h))}
 async schlaf(w,h=this.wielange(w)){const{S,G}=this,J=S.J;$('#schlafen').hidden=true;S.ton.pause(false);await G.schwarz(true,700);const m=J.maxLeben;if(S.mitglied){await S.mitNacht?.();this.springe()}else this.vergeh(h);J.leben=Math.min(m,J.leben+m*h/7);J.kraft=100;if(this.zelt){const[x,z,r,a,b]=this.zelt,[lx,lz]=S.W.lager,q=Math.atan2(a-x,b-z);J.setze(lx+x+Math.sin(q)*(r+.7),lz+z+Math.cos(q)*(r+.7),q+PI);J.pit=0}this.sichern();G.weiter();V5.alle('erwacht');G.karte(t('tag',S.Uhr.tag),t('reicht',zahl(this.D.tage,1)),undefined,'tag');await G.schwarz(false,1300)}
 ohnmacht(){return this.sinkt().catch(e=>this.G.panne(e))}
 async sinkt(){const{S,G,D}=this,J=S.J,[lx,lz]=S.W.lager;await G.schwarz(true,900);const durch=D.v5.leib?.durch;delete D.v5.leib;for(const k in this.weg){const n=Math.floor(this.weg[k]/2);D.gib(k,-Math.min(n,D.hab(k)));this.weg[k]=0}for(const P of S.Si.L)if(P.folge)S.Si.da(P);for(const w of[...S.tiere])if(!w.tot&&WERTE[w.art].raub&&Math.hypot(w.p.x-lx,w.p.z-lz)<140)this.raus(w);if(!(S.mit>0))this.vergeh(7);/* zu mehreren laeuft die Zeit weiter */J.leben=J.maxLeben*.5;J.kraft=100;J.roll=0;J.hock=0;J.taste={};J.lahm=0;J.setze(lx+2.1,lz+4.4,.42);J.pit=-.05;S.K.look.schwarz=0;S.K.look.rand=0;this.sichern();G.wach();V5.alle('erwacht');G.karte(t('gefallen'),gefallen(durch),6500);await G.schwarz(false,1500)}
 // ---------- Gespraech ----------
 // P: jemand der Sippe aus Si.L, oder mit fremd:1 jeder andere Koerper {name:Kennung,d:Datensatz,t:Figur,o:{gr},fremd:1,wende(an){}};
 // Fremde haben nur die Wahl, die die Teile ueber den Haken wahl(P,liste) anbieten. gruss(P) liefert [Text] statt der ueblichen Begruessung
 sprich(P){const{S,D,G}=this,J=S.J;if(this.rede)return;J.taste={};J.instinkt=0;J.greif=0;J.ziel=0;J.zug=J.wurf=0;if(P.fremd)P.wende?.(1);else if(!P.folge)S.Si.rede(P,1);this.rede={P,n:P.name,L:[],w:0,s0:J.sicht};this.danach=null;this.akt=null;G.entsperren();$('#rede').hidden=false;$('#hud').classList.add('rede');$('#karte1').className='';const neu=!P.fremd&&D.rede(P.name),W=worte(P.d);P.d.kennenAlter??=P.d.alter;V5.ruf('gespraech',P.d);const gruss=neu?null:P.heim?.gruss?P.heim.gruss(P):V5.sammle('gruss',P)[0];this.anfang(neu?W[0]:gruss?gruss:this.macht('feuer')&&this.v.vorrat<.5?t('antwort.hunger'):W[1+((this.redeN=(this.redeN??(Math.random()*3|0))+1)%3)]);G.ziel?.()}
 // Gespraech mit mehreren, die reihum sprechen (rat.js): ohne Begruessung, der Spieler bleibt stehen, wo er ist
 oeffne(P){const{S,G}=this,J=S.J;if(this.rede)return false;J.taste={};J.instinkt=0;J.greif=0;J.ziel=0;J.zug=J.wurf=0;this.rede={P,n:P.name,L:[],w:0,s0:J.sicht,steht:1};this.danach=null;this.akt=null;G.entsperren();$('#rede').hidden=false;$('#hud').classList.add('rede');$('#karte1').className='';return true}
 spricht(P){const r=this.rede;if(r){r.P=P;r.n=P.name}}
 // hat oder vertritt die Person im Gespraech dieses Amt?
 macht(amt){const d=this.rede.P.d;return rolle(d)===amt||dienste(this.D.v5)[amt]===d.id}
 seite(text,L){const r=this.rede;if(!r)return;/* der Mund geht, solange man etwa laese */if(r.P.t)redet(r.P.t,Math.min(9,.8+String(text||'').length/17));r.L=L;r.w=0;$('#rede .wer').innerHTML=`<b>${nameVon(r.P.d)}</b> ${amtVon(r.P.d)}`;const w=$('#rede .wort');w.innerHTML=satz(text);w.style.animation='none';void w.offsetWidth;w.style.animation='';$('#rede .wahl').innerHTML=L.map((o,i)=>`<li><button data-wahl="${i}"><kbd>${i+1}</kbd><span>${o.t}</span></button></li>`).join('');this.zeigWahl()}
 zeigWahl(){document.querySelectorAll('#rede .wahl button').forEach((b,i)=>b.classList.toggle('an',i===this.rede.w))}
 waehle(i){const o=this.rede?.L[i];if(!o)return;this.S.ton.spiel('klick',.3);o.f()}
 // Tasten im Gespraech
 taste(e){const r=this.rede,c=e.code,n=r.L.length;if(e.repeat&&!/Arrow|KeyW|KeyS/.test(c))return;const z=c.match(/^(?:Digit|Numpad)(\d)$/);if(z){this.waehle(+z[1]-1)}else if(c==='ArrowDown'||c==='KeyS'){r.w=(r.w+1)%n;this.zeigWahl()}else if(c==='ArrowUp'||c==='KeyW'){r.w=(r.w+n-1)%n;this.zeigWahl()}else if(c==='KeyE'||c==='Enter'||c==='Space')this.waehle(r.w);else if(c==='Escape'||c==='Backspace')this.schluss();else return;e.preventDefault()}
 rad(d){const r=this.rede,n=r.L.length;r.w=(r.w+(d>0?1:n-1))%n;this.zeigWahl()}
 // stumm: ohne die Maus wieder einzufangen (ein Blatt oder ein Szenenwechsel folgt)
 schluss(stumm){const r=this.rede;if(!r)return;this.rede=null;$('#rede').hidden=true;$('#hud').classList.remove('rede');if(r.P.fremd)r.P.wende?.(0);else if(!r.P.folge)this.S.Si.rede(r.P,0);const f=this.danach,J=this.S.J;this.danach=null;J.sicht=r.s0;J.taste={};f?.();J.zeig();if(!stumm)this.G.sperren();this.G.ziel?.()}
 blick(dt){const P=this.rede.P,J=this.S.J,p=P.t.g.position,e=J.auge(_p),w=P.t.sitzW||0,h=w*((P.t.sitzH||.45)+.66*P.o.gr)+(1-w)*1.50*P.o.gr,dx=p.x-e.x,dz=p.z-e.z,d=Math.hypot(dx,dz)||1,k=1-Math.exp(-dt*6);
  // zu Sitzenden und zum Kind hinunterbeugen, naeher heran
  const klein=P.o.gr<.8,steht=this.rede.steht;J.taste=(w>.4||klein)&&!steht?{hock:1}:{};const z=klein?1.15:w>.4?1.30:1.40,q=(d-z)*(1-Math.exp(-dt*3));if(!P.folge&&!steht){J.p.x+=dx/d*q;J.p.z+=dz/d*q}J.sicht+=(this.rede.s0*.74*(steht?Math.max(.6,Math.min(1,2.5/d)):1)-J.sicht)*k;J.yaw+=dw(J.yaw,Math.atan2(-dx,-dz))*k;J.pit+=(Math.atan2(p.y+h-e.y,d)-this.ueber(dt)-J.pit)*k}
 // so weit sieht man an der Person vorbei nach unten, dass ihr Gesicht ueber dem Textfeld steht: auf flachen und schmalen Bildschirmen mehr. mT: nicht in jedem Bild messen
 ueber(dt){const r=this.rede;if((r.mT=(r.mT??0)-dt)<=0){r.mT=.25;r.oben=$('#rede').getBoundingClientRect().top/innerHeight}return Math.max(.13,Math.atan((1-2*Math.max(.17,r.oben-.115))*Math.tan(this.S.K.C.fov*Math.PI/360)))}
 bald(){return{t:t('wahl.bald'),f:()=>this.schluss()}}
 zurueck(text){return{t:t('wahl.spaeter'),f:()=>this.anfang(text)}}
 wasText(a){return a.typ==='bring'?ding(Object.keys(a.k)[0]):a.typ==='klein'?(a.was==='fisch'?t('fisch'):t('klein.'+a.was)):a.was&&a.typ!=='koche'?t('tier.'+a.was)[0]:''}
 // [Bitte, Kurzform, Dank] eines festen Auftrags: die eigenen Worte der sechs, sonst die neutralen
 aufText(a){const d=this.D.wer(a.p),T_=t('auf.'+a.id);return eigen(d)&&this.passt(T_[0])?T_:fuell(t('v5.personen.auf.'+a.id),{name:nameVon(d)})}
 kurz(a){if(AUF[a.id])return this.aufText(a)[1];const n=this.name(a.p),x=this.wasText(a);return a.typ==='jagd'&&a.p!=='dako'?fuell(t('v5.personen.jagdMit',x),{name:n}):t('aufK.'+a.typ,x,n)}
 lang(a){return AUF[a.id]?this.aufText(a)[0]:t('aufW.'+a.typ,a.n,this.wasText(a))}
 zahlen(a){if(a.k){const[x,n]=Object.entries(a.k)[0],da=a.z||0;return`${da+Math.min(n,this.D.hab(x))}/${da+n}`}return`${Math.min(a.n,a.z||0)}/${a.n}`}
 anfang(text){const{S,D,G}=this,J=S.J,n=this.rede.n,P=this.rede.P,L=[],erz=(k,x)=>()=>{const F=t(x).filter(y=>this.passt(y));this.v.erz[k]=((this.v.erz[k]??-1)+1)%F.length;this.anfang(F[this.v.erz[k]])},W=k=>t('wahl.'+k),antw=(x,...a)=>this.anfang(t('antwort.'+x,...a)),a=D.aktiv(n),blatt=k=>()=>{this.schluss(1);G.blatt(k)};
  if(P.fremd){if(P.heim?.wahl)P.heim.wahl(P,L);else V5.alle('wahl',P,L);L.push(this.bald());this.seite(text,L);return}
  if(a&&D.fertig(a))L.push({t:W(a.k?'geben':'getan'),f:()=>this.erledigt(n)});else if(a)L.push({t:`${this.kurz(a)} <small>${this.zahlen(a)}</small>`,f:()=>this.anfang(this.lang(a))});else L.push({t:W('aufgabe'),f:()=>{const b=D.angebot(n);if(!b){antw('heute');return}this.seite(this.lang(b),[{t:W('ja'),f:()=>{D.nimm(n);this.fundort();this.pruefe();S.ton.spiel('fund',.4);this.schluss()}},this.zurueck(worte(P.d)[1])])}});
  if(this.macht('aelteste'))L.push({t:W('lernen'),f:blatt('faehig')},{t:W('frueher'),f:erz('f','frueher')});
  // wer das Amt nur vertritt, heilt die halbe Wunde
  if(this.macht('heilkunde'))L.push({t:W('heilen'),f:()=>{const wu=ruestung.wunden;if(J.leben<J.maxLeben-1||wu.blut+wu.bein+wu.arm>.05){const ganz=P.d.amt==='heilkunde';ruestung.heile(ganz);J.leben+=(J.maxLeben-J.leben)*(ganz?1:.5);S.ton.spiel('schaben',.5);if(ganz)antw('geheilt');else this.anfang(t('v5.personen.heilHalb'))}else antw('gesund')}},{t:W('beete'),f:()=>antw('beete')});
  if(this.macht('steinschlag'))L.push({t:W('werk'),f:blatt('werkstatt')});
  if(kannMit(P.d,D.v5)||taugt(P.d,D.v5)){if(P.folge&&P.fo?.zu!=='heim')L.push({t:W('treib'),f:()=>{this.schluss();this.treib()}},{t:W('heim'),f:()=>{this.danach=()=>S.Si.heim(P);this.seite(t('antwort.heim'),[this.bald()])}});else L.push({t:W('mit'),f:()=>{this.danach=()=>{for(const q of S.Si.komm(P))G.melde(fuell(t('v5.personen.tausch'),{name:nameVon(q.d)}));G.ausruesten()};this.seite(t('antwort.mit'),[this.bald()])}})}
  if(this.macht('jagd'))L.push({t:W('jagden'),f:blatt('jagden')});
  if(this.macht('feuer'))L.push({t:W('essen'),f:()=>this.essen()},{t:W('kochen'),f:blatt('feuer')});
  if(!istErwachsen(P.d))L.push({t:W('neues'),f:erz('n','neues')});
  V5.alle('wahl',P,L);/* die Kampagne spricht zuerst; mitten in ihrer Rede gibt es nichts anderes */if(L.some(o=>o.kap)){const q=L.filter(o=>o.kap);if(!q[0].auch)L.length=0;else L.splice(0,L.length,...L.filter(o=>!o.kap));L.unshift(...q)}L.push(this.bald());this.seite(text,L)}
 erledigt(n){const{D,S,G}=this,a=D.schliesse(n);if(!a)return;S.ton.spiel('erfolg',.45);if(this.rede?.P?.t)stimme(this.rede.P.t,'froh',4);const l=Object.entries(a.lohn||{}).map(([x,k])=>`+${k} ${ding(x)}`);G.melde([t('ruf.ep',a.xp),...l].join(' &nbsp; '),'gut');this.sichern();this.pruefe();const d=D.wer(n);V5.ruf('auftrag',a.id,a);this.anfang(AUF[a.id]?this.aufText(a)[2]:eigen(d)?t('dank.'+n):t('v5.personen.dank.'+rolle(d)));G.ziel?.()}
 // Essen fuer den Vorrat: alles oder eine Sorte; was ein Auftrag braucht, bleibt im Beutel
 essbar(){const r={};for(const a of this.D.offene)if(a.k&&rolle(this.D.wer(a.p))!=='feuer')for(const x in a.k)r[x]=(r[x]||0)+a.k[x];return this.D.essbar().map(([a,n])=>[a,Math.max(0,n-(r[a]||0))]).filter(x=>x[1]>0)}
 essen(){const L=this.essbar(),T_=x=>()=>{const m=this.D.liefere(x);this.S.ton.spiel('fund',.5);this.sichern();this.anfang(t('antwort.essen',m,zahl(this.D.tage,1)))};if(!L.length){this.anfang(t('antwort.leer'));return}const d=this.rede.P.d;this.seite(d.id==='neva'&&eigen(d)?worte(d)[2]:t('v5.personen.hungrig'),[{t:t('blatt.ablegen'),f:T_(L)},...(L.length>1||L[0][1]>1?L.map(([a,n])=>({t:`${ding(a)} <small>${n}</small>`,f:T_([[a,n]])})):[]),this.zurueck(worte(d)[1])])}
 // ---------- Anzeige ----------
 // alle Ziele: was die Teile melden und die Auftraege. Wie viele davon zu sehen sind und in welcher Folge, sagt anzeige.js
 zielListe(){const{D}=this;return[...V5.sammle('ziele').map(x=>typeof x==='string'?{text:x}:x),...D.offene.map(a=>D.fertig(a)?{text:t('ruf.bereit',this.name(a.p)),art:'gut'}:{text:`${this.kurz(a)} <b>${this.zahlen(a)}</b>`})]}
 zielKopf(){const u=this.S.Uhr,T_=this.D.tage;return`<strong>${Z[abend(u.stunde)?'mond':'sonne']}${t('tag',u.tag)}</strong><span class="${T_<1?'boese':''}">${t('reicht',zahl(T_,T_<10?1:0))}</span>`}
 zielText(n=3){const z=zielZeilen(this.zielListe(),n);return this.zielKopf()+(z?`<ul>${z}</ul>`:`<span>${this.v.geredet.oruna?t('blatt.keine'):t('jagd.frei').ziel}</span>`)}
 // Zeichen auf dem Kompass: [x,z,farbe,text]
 punkte(inst){const S=this.S,D=this.D,o=[],p=S.J.p,v=this.v,wer=new Set;if(this.fd)o.push([this.fd.x,this.fd.z,'#ffd08a','']);const r1=D.offene.find(a=>a.typ==='rede');if(!v.geredet.oruna)wer.add('oruna');else if(r1)for(const d of D.fremd(r1.p))wer.add(d.id);for(const a of D.offene)if(D.fertig(a))wer.add(a.p);for(const n of wer){const P=S.Si.von(n);if(P&&!P.t.weit)o.push([P.t.g.position.x,P.t.g.position.z,'#ffd08a',wer.size<3?this.name(n):''])}
  if(inst>.3){const L=S.Ga.nah.filter(e=>S.Ga.voll(e)).map(e=>[e,Math.hypot(e.x-p.x,e.z-p.z)]).sort((a,b)=>a[1]-b[1]).slice(0,12);for(const[e]of L)o.push([e.x,e.z,e.art==='stein'?'#b9c0c4':e.art==='harz'?'#e39a3a':'#a5cf6a',''])}return o}
 // ---------- Blaetter ----------
 blatt(n){if(n==='faehig')this.faehigBlatt();else if(n==='sippe')this.sippeBlatt();else if(n==='feuer')this.feuerBlatt();else if(n==='setzen')this.setzBlatt();else if(n==='schlafen')this.schlafBlatt()}
 preis(k){return Object.entries(k).map(([a,n])=>`<b class="${this.D.hab(a)>=n?'':'fehlt'}" title="${ding(a)}">${n}${bild(a)}</b>`).join('')}
 feuerBlatt(){const{D}=this;$('#feuer .vorrat').innerHTML=['fleisch','fell',...SACHEN.filter(a=>D.hab(a)>0),...GEMACHT.filter(a=>D.hab(a)>0)].map(a=>`<span>${bild(a)}<b>${D.hab(a)}</b> ${ding(a)}</span>`).join('');$('#feuer .waren').innerHTML=REZEPT.map(r=>{const[n,x]=t('rezept.'+r.id);return`<button class="ware" data-koche="${r.id}" ${D.kann(r.k)&&!(r.eins&&D.hab(r.id)>0)?'':'disabled'}>${bild(r.i)}<span><strong>${n}</strong><small>${x}</small></span><span class="preis">${this.preis(r.k)}</span></button>`}).join('')}
 setzBlatt(){const{D}=this,L=PFLANZEN.filter(a=>ANBAU[a]&&D.hab(a)>0);$('#setzen .waren').innerHTML=L.map(a=>`<button class="ware" data-setz="${a}">${bild(a)}<span><strong>${ding(a)}</strong><small>${t('blatt.hast',D.hab(a))}</small></span></button>`).join('')||`<p>${t('blatt.nichts')}</p>`}
 schlafBlatt(){$('#schlafen nav').innerHTML=['morgen','abend','drei'].map(w=>`<button data-schlaf="${w}">${t('blatt.'+w)}</button>`).join('')+`<button data-tu="menue">${t('zurueck')}</button>`}
 sippeBlatt(){const{D,v}=this,nah=this.an&&this.fern()<22,es=this.essbar(),T_=D.tage;
  $('#sippe .leute').innerHTML=D.sippe.map(d=>{const a=D.aktiv(d.id);return`<div><strong>${nameVon(d)}</strong> <small>${amtVon(d)}</small><p>${a?D.fertig(a)?`<b>✓</b> ${this.kurz(a)}`:`${this.kurz(a)} <b>${this.zahlen(a)}</b>`:t('blatt.keine')}</p></div>`}).join('');
  const ziele=this.an?V5.sammle('ziele').map(x=>typeof x==='string'?{text:x}:x):[];$('#sippe .ziele').innerHTML=ordneZiele(ziele).map(x=>`<li class="${x.art||''}">${x.text}</li>`).join('');$('#sippe .lage').innerHTML=`<h3 class="${T_<1?'boese':''}">${t('reicht',zahl(T_,1))}</h3><div class="strich"><i style="transform:scaleX(${kl(v.vorrat/60,0,1)})"></i></div><button class="knopf" data-ablegen="1" ${nah&&es.length?'':'disabled'}>${t('blatt.ablegen')}</button><h3>${t('stufe')[v.stufe]}</h3><div class="strich"><i style="transform:scaleX(${kl(D.fort,0,1)})"></i></div>${v.stufe<3?`<small>${t('blatt.wachsen')}</small>`:''}`;
  const L=['fleisch','fell','knochen',...SACHEN,...GEMACHT.filter(a=>a!=='schmuck'&&a!=='schlauch'||D.hab(a))];$('#sippe .beutel').innerHTML=L.map(a=>`<span class="${D.hab(a)?'':'leer'}">${bild(a)}<b>${D.hab(a)}</b>${ding(a)}</span>`).join('');V5.alle('sippeBlatt',$('#sippe'))}
 faehigBlatt(){const v=this.v,b=brauche(v.rang);$('#faehig .punkte').innerHTML=`<p class="gross">${t('blatt.punkte',v.punkte)}</p><div><div class="strich"><i style="transform:scaleX(${kl(v.xp/b,0,1)})"></i></div><small>${t('blatt.naechster')}${t('v5.zeichen.doppel')}${Math.floor(v.xp)}/${b}</small></div>`;
  $('#faehig .aeste').innerHTML=AESTE.map(a=>`<section class="ast"><h3>${bild(a.i)}${t('ast.'+a.id)}</h3><div>${a.L.map(k=>{const l=lage(v,k.id),[n,x0]=t('knoten.'+k.id),x=this.passt(x0)?x0:t('v5.personen.rudel'),w=l==='hat'?t('blatt.gelernt'):l==='zu'?t('blatt.zuerst',t('knoten.'+fehlt(v,k.id))[0]):l==='frei'?`${t('blatt.lernen')} (${k.p})`:t('blatt.kostet',k.p);return`<button class="kn ${l}" data-lerne="${k.id}" ${l==='frei'?'':'aria-disabled="true"'}><i class="ring">${bild(k.i)}</i><strong>${n}</strong><small>${x}</small><em>${w}</em></button>`}).join('')}</div></section>`).join('')}
 // Klick auf einen Knopf in den neuen Blaettern; true, wenn er hierher gehoert
 klick(b){const d=b.dataset,{S,G,D}=this;if(d.wahl!==undefined){this.waehle(+d.wahl);return true}
  if(d.lerne){if(lerne(this.v,d.lerne)){S.ton.spiel('aufstieg',.8);G.ausruesten();this.sichern();this.faehigBlatt();$(`[data-lerne=${d.lerne}]`)?.focus({preventScroll:true})}return true}
  if(d.koche){const r=D.koche(d.koche);if(r){S.ton.spiel('braten',.8);const l=r.v?`+${r.v} ${t('blatt.vorrat')}`:Object.entries(r.g).map(([a,n])=>`+${n+(a==='salbe'&&this.v.koennen.kraut?1:0)} ${ding(a)}`).join(' ');G.melde(l,'gut');this.pruefe();this.sichern();this.feuerBlatt();$(`[data-koche=${d.koche}]`)?.focus({preventScroll:true})}return true}
  if(d.setz){G.weiter();this.pflanze(d.setz);return true}
  if(d.schlaf){this.schlafe(d.schlaf);return true}
  if(d.ablegen){const m=D.liefere(this.essbar());if(m){S.ton.spiel('fund',.6);G.melde(t('antwort.essen',m,zahl(D.tage,1)),'gut')}this.sichern();this.sippeBlatt();return true}
  return false}
}
const _p=new V;
