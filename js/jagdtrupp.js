// Jagdtrupp: bis zu acht Leute der Sippe gehen mit und folgen Befehlen. Wie sie laufen, schiessen und werfen, steht in gefaehrte.js.
// Befehlsleiste (T, Steuerkreuz rechts, Knopf): umzingeln, treiben, warten, angreifen, zu mir, heim
import {T} from './kern.js';import {WERTE} from './arten.js';import {Z} from './zeichen.js';import {V5} from './anschluss.js';
import {istErwachsen,stufe} from './personen.js';import {ruestung} from './ruestung.js';import {drinnen} from './modus.js';
const V=T.Vector3,kl=T.MathUtils.clamp,PI=Math.PI,dw=(a,b)=>{let d=(b-a)%(PI*2);if(d>PI)d-=PI*2;if(d<-PI)d+=PI*2;return d},$=s=>document.querySelector(s);
export const MAX=8;
const tx=(k,...a)=>C.t('v7.trupp.'+k,...a),weit=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const BEFEHL=[['umzingeln','umzingeln'],['treiben','treiben'],['warten','warten'],['angriff','angriff'],['folge','folge'],['heim','zelt']];
let C=null,el=null,stand=null,an=0,wahl=0,offenT=0,L_=[],sagT=0,text='',ring=null;const _d=new V;
// Wer mitkann: gesunde Erwachsene. Alte, Schwangere und Verletzte bleiben im Lager
export const taugt=(d,v5)=>istErwachsen(d)&&!d.tot&&d.nieder==null&&d.stamm==='clan'&&d.id!=='du'&&stufe(d)!=='alt'&&d.amt!=='aelteste'&&!d.krank&&d.leben>(d.max||100)*.4&&!(v5.erwartet||[]).some(e=>d.w==='f'&&e.eltern.includes(d.id));
const lebt=h=>h.L.some(w=>!w.tot&&!w.weg);
export const jagdtrupp={name:'jagdtrupp',
 bereit(ctx){C=ctx;C.S.Si.folgeMax=MAX;
  el=document.createElement('div');el.id='befehl';el.hidden=true;$('#hud').append(el);
  stand=document.createElement('div');stand.className='jt-stand';stand.hidden=true;$('#koerper').prepend(stand)},
 auf(){this.zu();ring=null},ab(){this.zu();ring=null},leere(){ring=null},
 get leute(){return C?C.S.Si.L.filter(P=>P.folge&&P.fo&&P.fo.zu!=='heim'&&!P.dienst):[]},
 get offen(){return!!an},
 // ---------- Zusammenrufen ----------
 frei(){const v5=C.v5(),S=C.S;return S.Si.L.filter(P=>!P.folge&&!P.dienst&&!P.rede&&taugt(P.d,v5)&&!S.Ko?.von?.(P.d.id)?.dienst)
  .sort((a,b)=>this.rang(b.d)-this.rang(a.d))},
 rang:d=>(d.id==='dako'?4:0)+(d.amt==='jagd'?2:0)+(d.amt==='kampf'?1.5:0)+(d.mut||0)*.5+(d.kraft||0)*.5-(d.amt==='heilkunde'?1:0)-(d.amt==='feuer'?.6:0),
 imLager(){const[lx,lz]=C.S.W.lager,p=C.J.p;return Math.hypot(p.x-lx,p.z-lz)<70},
 rufe(){const S=C.S,platz=MAX-this.leute.length,L=this.frei().slice(0,Math.max(0,platz));if(!L.length)return 0;
  for(const P of L)S.Si.komm(P);C.meldung(tx('gerufen',this.leute.length),'gut');S.ton.spiel('kriegsruf_viele',.3,C.J.p,1.15);
  C.tipp('v7trupp',tx('tipp'),{gilt:()=>this.leute.length>0,eilt:true});return L.length},
 // im Gespraech
 wahl(P,L){if(!istErwachsen(P.d)||this.frei().filter(q=>q!==P).length<1||!(P.d.amt==='jagd'||P.d.amt==='kampf'||P.d.id==='dako'))return;
  const Lb=C.Lb;L.push({t:tx('rufen'),f:()=>{Lb.schluss();this.rufe()}})},
 // ---------- Befehlsleiste ----------
 // Taste T: oeffnen, noch einmal: ausfuehren
 taste(){if(an){this.nimm(wahl);return}
  const F=this.leute;L_=F.length?BEFEHL.map(b=>b[0]):this.imLager()&&this.frei().length?['rufen']:[];
  if(!L_.length){C.Lb.treib();return}
  an=1;offenT=7;const h=this.herde();wahl=F.length?!h?4:F.some(P=>P.fo.zu==='platz'&&P.fo.da)?3:WERTE[h.art].treibbar?1:3:0;this.male()},
 rad(d){if(!an)return;wahl=(wahl+(d>0?1:L_.length-1))%L_.length;offenT=7;this.male();C.S.ton.spiel('klick',.25)},
 nimm(i){if(!an||!L_[i])return false;const b=L_[i];this.zu();b==='rufen'?this.rufe():this.befiehl(b);return true},
 zu(){an=0;if(el)el.hidden=true},
 male(){const F=this.leute,h=this.herde(),alle=F.length&&F.every(P=>P.fo.zu===F[0].fo.zu)?F[0].fo.zu:'';
  const jetzt={platz:F[0]?.fo.h?'umzingeln':'warten',treib:'treiben',angriff:'angriff',folge:'folge'}[alle];
  el.innerHTML=`<p>${L_[0]==='rufen'?tx('bereit',this.frei().length):`<b>${tx('leute',F.length)}</b> ${h?tx('ziel',C.t('tier.'+h.art)[0],Math.round(weit(h.mitte,C.J.p))):tx('keinZiel')}`}</p><ol>`+
   L_.map((b,i)=>`<li><button type="button" data-befehl="${i}" class="${i===wahl?'an':''}${b===jetzt?' gilt':''}">${Z[b==='rufen'?'leute':BEFEHL[i][1]]}<span>${tx('b.'+b)}</span><kbd>${i+1}</kbd></button></li>`).join('')+'</ol>';el.hidden=false},
 // ---------- Ziel ----------
 // die Herde, zu der man schaut; nahe zaehlt mehr
 herde(m=230){const S=C.S,J=C.J,r=J.richtung(_d),l=Math.hypot(r.x,r.z)||1;let b=null,bw=1e9;if(drinnen(J.p))return null;
  for(const h of S.herden){if(!lebt(h))continue;const x=h.mitte.x-J.p.x,z=h.mitte.z-J.p.z,d=Math.hypot(x,z);if(d>m)continue;const w=Math.acos(kl((x*r.x+z*r.z)/((d||1)*l),-1,1)),q=d*(1+1.6*w);if(q<bw){bw=q;b=h}}return b},
 tier(h){const J=C.J,L=(h?h.L:C.S.tiere).filter(w=>!w.tot&&!w.weg&&!w.zahm&&(h||weit(w.p,J.p)<70&&(w.wund||/angriff|sprung|kreisen/.test(w.zu))));
  return L.sort((a,b)=>weit(a.p,J.p)-(a.wund?40:0)-weit(b.p,J.p)+(b.wund?40:0))[0]||null},
 // ---------- Befehle ----------
 befiehl(b){
  const{S,J}=C,Si=S.Si,F=this.leute;if(!F.length)return null;const sag=(k,a='',...x)=>{C.meldung(tx(k,...x),a);return k};
  S.ton.spiel('klick',.4);const los=P=>{const f=P.fo;if(f.h&&f.h.von&&f.zu==='treib')f.h.von=null;f.h=null;f.hg=null;f.tr=null;f.da=0;f.t=0;f.o=null};
  if(b==='folge'){for(const P of F){los(P);P.fo.zu='folge'}ring=null;return sag('folgt','gut')}
  if(b==='heim'){for(const P of F){los(P);Si.heim(P)}ring=null;return sag('gehtHeim')}
  if(b==='warten'){for(const P of F){los(P);const p=P.t.g.position;Object.assign(P.fo,{zu:'platz',px:p.x,pz:p.z,da:1})}ring=null;return sag('wartet','gut')}
  const h=this.herde();
  if(b==='treiben'){
   // einer allein treibt wie bisher; mehrere teilen sich: die Haelfte geht herum, der Rest lauert beim Jaeger
   if(F.length===1){const r=Si.treibe(F[0]);C.meldung(C.Lb.zuruf(r,F[0]),r==='treibGeht'?'gut':'');return r}
   const n=kl(Math.ceil(F.length/2),1,4),nah=[...F].sort((a,b)=>(a.fo.speer?0:1)-(b.fo.speer?0:1)),T_=nah.slice(0,n);let r='';const tr={L:T_,da:0,t:0,p:new V};
   for(const P of F)if(P.fo.zu!=='folge'){los(P);P.fo.zu='folge'}
   T_.forEach((P,i)=>{r=Si.treibe(P);if(r==='treibGeht'){P.fo.tr=tr;P.fo.sp=(i-(n-1)/2)*.42}});
   if(r==='treibGeht'){const hd=T_[0].fo.h,a=Math.atan2(hd.mitte.x-J.p.x,hd.mitte.z-J.p.z);nah.slice(n).forEach((P,i)=>{const s=i%2?1:-1,q=7+5*(i>>1);los(P);Object.assign(P.fo,{zu:'platz',px:J.p.x+Math.cos(a)*s*q+Math.sin(a)*2,pz:J.p.z-Math.sin(a)*s*q+Math.cos(a)*2,da:1})});return sag('treibt','gut',n)}
   C.meldung(C.Lb.zuruf(r,T_[0]),'');return r}
  if(!h)return sag('keinZiel');
  if(b==='umzingeln'){
   const m=h.mitte,a0=Math.atan2(J.p.x-m.x,J.p.z-m.z),n=F.length,gr=WERTE[h.art].gross;ring={h,t:0,steht:0,n};
   // Plaetze auf dem Bogen gegenueber dem Jaeger, der Naechste nimmt den naechsten Platz
   const W_=Array.from({length:n},(_,i)=>a0+PI+(n>1?(i/(n-1)-.5)*Math.min(4.3,1.15*(n-1)):0)),frei=[...F];
   for(const w of W_){frei.sort((p,q)=>Math.abs(dw(this.winkel(p,m),w))-Math.abs(dw(this.winkel(q,m),w)));const P=frei.shift();los(P);Object.assign(P.fo,{zu:'platz',h,wi:w,R:gr?46:38,dr:Math.sign(dw(this.winkel(P,m),w))||1,mx:m.x,mz:m.z})}
   return sag('umzingelt','gut')}
  if(b==='angriff'){const w=this.tier(h)||this.tier(null);if(!w)return sag('keinZiel');
   for(const P of F){los(P);Object.assign(P.fo,{zu:'angriff',h:w.herde||h,o:w})}ring=null;return sag('greiftAn','gut',C.t('tier.'+(w.art)).at(0))}},
 winkel(P,m){const p=P.t.g.position;return Math.atan2(p.x-m.x,p.z-m.z)},
 // ---------- je Bild ----------
 schritt(dt){
  if(an&&(offenT-=dt)<0)this.zu();
  if(!ring)return;const h=ring.h;ring.t+=dt;
  if(!lebt(h)){ring=null;return}
  const F=this.leute.filter(P=>P.fo.zu==='platz'&&P.fo.h===h);if(!F.length){ring=null;return}
  if(!ring.steht&&F.every(P=>P.fo.da)){ring.steht=1;C.meldung(tx('ringSteht'),'gut');C.S.ton.spiel('klick',.5)}
  // Fluechtende scheuen vor den Leuten im Ring und drehen um; nach einer Weile brechen sie durch
  if(ring.steht&&(ring.auf||h.L.some(w=>w.zu==='flucht'))){ring.auf=(ring.auf||0)+dt;
   if(ring.auf<20&&(ring.dT=(ring.dT||0)-dt)<0)for(const P of F){const p=P.t.g.position,w=h.L.find(w=>!w.tot&&w.zu==='flucht'&&weit(w.p,p)<15&&Math.abs(dw(w.yaw,Math.atan2(p.x-w.p.x,p.z-w.p.z)))<1.15);
    if(w){ring.dT=1.1;h.von=null;h.fa=Math.atan2(h.mitte.x-p.x,h.mitte.z-p.z)+(Math.random()-.5)*1.1;for(const q of h.L){q.fl=1;q.neuZiel=0}C.S.ton.spiel('treffer_holz',1,p,1.3);break}}
   if(ring.auf>32)ring=null}},
 // in den klassischen Jagden laeuft schritt nicht
 bild(dt){const j=C.jagd();if(!j||j.d.frei||C.zustand()!=='jagd')return;this.schritt(dt);if((sagT-=dt)<0){sagT=.5;this.selten()}},
 selten(){
  const F=this.leute,v=stand,S=C.S;
  // Verletzte gehen von selbst heim
  for(const P of F)if(P.d.leben<(P.d.max||100)*.28&&!P.fo.wz){P.fo.wz=1;S.Si.heim(P);C.meldung(tx('verletzt',C.name(P.d)),'boese')}
  // im Angriff und im Ring sind sie fuer Tiere ein richtiges Ziel
  for(const P of F){const h=P.t.huelle;if(h&&/angriff|platz/.test(P.fo.zu)&&!P.fo.nurWarten)h.sicher=false}
  const neu=F.length>1||F.some(P=>P.fo.zu!=='folge')?tx('leute',F.length)+' · '+tx('zu.'+this.lage(F)):'';
  if(neu!==text){text=neu;v.hidden=!neu;v.innerHTML=neu?Z.leute+`<span>${neu}</span>`:''}
  if(an)this.male()},
 lage(F){const z=new Set(F.map(P=>P.fo.zu));if(z.has('treib'))return'treiben';if(z.has('angriff'))return'angriff';if(z.has('platz'))return F.some(P=>P.fo.h)?(ring?.steht?'steht':'umzingeln'):'warten';return'folge'},
 knoepfe(){return!an&&!this.leute.length&&this.imLager()&&this.frei().length>1?[{code:'KeyT',zeichen:'leute',text:tx('b.rufen')}]:[]},
 tasten:{KeyT(x){if(x)jagdtrupp.taste()}},
 klick(b){return false}};
