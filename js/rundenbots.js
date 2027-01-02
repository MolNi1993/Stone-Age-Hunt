// Bots fuer die Runden (V16): kaempfen wie die Leute der Staemme (streiter.js), laufen aber einem Ziel der Runde nach (runden.js).
// Die Wege rechnet ein Raster ueber die ganze Karte: zu steile, zu nasse und verbaute Zellen sind gesperrt.
import {T} from './kern.js';import {Streiter,weit,dw,freieBahn} from './streiter.js';import {LagerWege} from './wege.js';import {istSpieler,parteiVon} from './kampf.js';import {neuePerson} from './personen.js';
import {TRUPP} from './rundenform.js';
const zf=(a,b)=>a+Math.random()*(b-a);

// ---------- Wege ----------
const TIEF=-.95,STEIL=.80;// tiefer watet niemand; Neigung wie Math.cos(37 Grad)
export class KartenWege extends LagerWege{
 // r: Halbmesser, den die Karte braucht
 constructor(W,x,z,r=112){super(W,{x,z,seite:2*r})}
 baue(){
  const{W}=this,h=this.h=1.1,n=this.n=Math.round(this.seite/h),F=this.F=new Uint8Array(n*n),H=new Float32Array((n+1)*(n+1));
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)H[j*(n+1)+i]=W.hoehe(this.x0+i*h,this.z0+j*h);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const a=H[j*(n+1)+i],b=H[j*(n+1)+i+1],c=H[(j+1)*(n+1)+i],d=H[(j+1)*(n+1)+i+1],gx=(b+d-a-c)/(2*h),gz=(c+d-a-b)/(2*h);
   if(1/Math.sqrt(1+gx*gx+gz*gz)<STEIL||(a+b+c+d)/4<TIEF)F[j*n+i]=1}
  const sp=(x,z,r)=>{const i0=Math.max(0,Math.floor((x-r-this.x0)/h)),i1=Math.min(n-1,Math.ceil((x+r-this.x0)/h)),j0=Math.max(0,Math.floor((z-r-this.z0)/h)),j1=Math.min(n-1,Math.ceil((z+r-this.z0)/h));
   for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)if(Math.hypot(this.x0+(i+.5)*h-x,this.z0+(j+.5)*h-z)<r)F[j*n+i]=1};
  const R=this.seite*.75;
  for(const q of W.sperren||[])if(!q.pers&&!q.torw&&Math.hypot(q[0]-this.x,q[1]-this.z_)<R)sp(q[0],q[1],q[2]+.35);
  for(let a=-R;a<=R;a+=24)for(let b=-R;b<=R;b+=24){W.stamm(this.x+a,this.z_+b,18,(x,z,r)=>sp(x,z,r+.4));W.felsNah(this.x+a,this.z_+b,18,q=>{if(q.r>.55)sp(q.x,q.z,q.r*.74+.45)})}}
 // liegt dieser Punkt auf begehbarem Grund?
 geht(x,z){if(!this.in(x,z))return false;const[i,j]=this.z(x,z);return!this.F[j*this.n+i]}}

// ---------- Ein Bot ----------
// so kaempft jeder gleich gut; nur die Waffe unterscheidet sie
const STIL={kraft:1,lauf:5.1,pause:[1.3,2.5],block:.36,fern:[16,30],ruf:.12,ring:0,ich:1.15};
// leicht, normal, schwer: wie oft sie decken und wie lange sie Luft holen. Zu mehreren trifft auch ihr Schlag verschieden hart; allein regelt das der Schutz des Spielers (runden.js)
const STILE=[{block:.20,pause:[2,3.6],ich:.75},{},{block:.50,pause:[.9,1.8],ich:1.35}];
const stilVon=(g,mehrere)=>{const q=STILE[g]||{};return{...STIL,...q,ich:STIL.ich*(mehrere?q.ich||1:1)}};
const WAFFE=['bogen','keule','speer'],SEHEN=52,GEDUCKT=30,RUNDUM=9,MERKT=3.2;
// Dasselbe unter der Erde: frei ist, was weit genug von der Wand liegt
export class HallenWege extends KartenWege{
 constructor(W,x,z,r=54){super(W,x,z,r)}
 baue(){const R=this.W.raumAn(this.x,this.z_),h=this.h=.5,n=this.n=Math.round(this.seite/h),F=this.F=new Uint8Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(R.wand(this.x0+(i+.5)*h,this.z0+(j+.5)*h)<.5)F[j*n+i]=1}}
export class Bot extends Streiter{
 // B: die Schar, q: Eintrag in runde.js, partei: aus Sicht dieses Rechners
 constructor(B,id,d,k,w,partei){
  super(B.K_,d,k.t,{k,partei});
  this.B=B;this.rk=id;this.w=w;this.s=partei;this.dabei=true;this.stil=stilVon(B.A.grad(),this.S.mit>0);this.kraft=1;this.geuebt=true;this.sieht=new Map;this.zp=null;this.zpT=0;this.sinnT=Math.random()*.3;this.stehT=0;
  this.G=B.gefecht(this);this.h.rk=id;this.h.max=this.h.leben=100;this.h.panzer=null;this.h.liegenT=1.1;
  this.ruest(WAFFE[w]);if(w===2)this.wurf=1;if(w===0)this.bogner=true}
 // Tore stehen in der Runde jedem offen (Palisadenhof), fuer Waende zaehlt darum keine Partei
 get partei(){return'clan'}
 // wer den Bogen weglegt, nimmt die Keule; nach dem Wurf kommt die Axt in die Hand
 zieh(art){super.zieh(this.w===0&&art==='axt'?'keule':this.w===2&&art==='speer'&&!this.neuerSpeer?'axt':art)}
 feind(h){return(h===this.S.J?'clan':h.mitspieler?parteiVon(h):h.partei)!==this.h.partei}
 // wen er gerade sieht oder noch im Kopf hat
 schaue(){
  const S=this.S,p=this.p,t=this.takt,wand=S.W.wall,pr=h=>{
   if(h===this.h||h.tot||h.leben<=0||!this.feind(h)||h.nurVon===h||h.unverwundbar||h.unter)return;const d=weit(h.p,p);if(d>((h.hock||h.T?.hocke||0)>.5?GEDUCKT:SEHEN))return;
   const vorn=Math.abs(dw(this.yaw,Math.atan2(h.p.x-p.x,h.p.z-p.z)))<1.75;if(d>RUNDUM&&!vorn&&!this.sieht.has(h))return;
   if(d>2.5&&(!freieBahn(S,p,h.p,null)||this.hang(h.p,d)))return;if(wand?.trennt(p,h.p))return;this.sieht.set(h,t)};
  for(const h of S.kaempfer)pr(h);for(const j of this.B.spieler())pr(j);
  for(const[h,z]of this.sieht)if(t-z>MERKT||h.tot||h.leben<=0)this.sieht.delete(h)}
 // steht Gelaende dazwischen? Augenhoehe gegen Brusthoehe
 hang(q,d){const p=this.p,W=this.S.W,Rm=W.raumAn(p.x,p.z);if(Rm)return!Rm.frei(p,q,.08);const n=Math.min(9,Math.ceil(d/4));for(let i=1;i<n;i++){const u=i/n,x=p.x+(q.x-p.x)*u,z=p.z+(q.z-p.z)*u;if(W.hoehe(x,z)>p.y+1.6+(q.y+1.2-p.y-1.6)*u)return true}return false}
 denke(){
  if(this.zx!==null){this.umw=null;this.bahn(this.zx,this.zz)}
  if(this.K.art==='taumel'||this.h.unten)return;
  if(this.B.ruht){this.lass();this.F=null;this.sieht.clear();if(this.zu!=='wartet')this.setze('wartet');return}
  this.schaue();this.G.fuelle(this);
  const traegt=this.B.traegt(this.rk);
  // wer das Totem traegt, laeuft; nur wer ihm auf den Leib rueckt, haelt ihn auf
  if(traegt&&![...this.sieht.keys()].some(h=>weit(h.p,this.p)<3)){this.lass();this.F=null}else super.waehle();
  const F=this.F;if(F&&!(F===this.S.J||F.mitspieler||this.S.kaempfer.includes(F))){this.lass();this.F=null}
  // wer weiter weg ist, lockt niemanden von seiner Aufgabe
  const nah=this.F?this.B.wichtig(this):0;if(nah&&weit(this.F.p,this.p)>nah*(this.t.wa==='bogen'?2.3:1)){this.lass();this.F=null}
  if(!this.F){this.lass();if(this.zu!=='strebt')this.setze('strebt')}
  this.duck()}
 // vor dem Beginn und danach: auf der Stelle stehen, sich umsehen
 wartet(dt){this.locker();this.seh(null);this.wende(dt,this.B.blick(this),2.2);this.vz=0}
 // zum Ziel der Runde
 strebt(dt){
  this.seh(null);if(this.K.art&&this.K.art!=='bereit'&&this.K.art!=='griff')return;
  if((this.zpT-=dt)<0||!this.zp){this.zpT=zf(1.2,2.2);const z=this.B.ziel(this);if(!this.zp||Math.hypot(z.x-this.zp.x,z.z-this.zp.z)>1.5)this.zp=z;else this.zp.halt=z.halt}
  // der Bogen kommt wieder in die Hand, sobald niemand mehr nah ist
  if(this.w===0&&this.t.wa!=='bogen'&&!this.K.art&&this.zt>1.6&&![...this.sieht.keys()].some(h=>weit(h.p,this.p)<15))this.zieh('bogen')
  if(this.w===2&&this.t.wa==='axt'&&!this.K.art&&this.zt>5){this.neuerSpeer=1;this.zieh('speer');this.neuerSpeer=0;this.wurf=1}
  const z=this.zp,e=this.lenke(dt,z.x,z.z,this.stil.lauf*(this.B.traegt(this.rk)?.94:1),z.halt??1);
  if(e<(z.halt??1)+.4){this.bereit();if((this.stehT-=dt)<0){this.stehT=zf(1.2,3);this.um_=this.B.blick(this)+zf(-1.1,1.1)}this.wende(dt,this.um_??this.yaw,2)}
  else this.locker()}}

// ---------- Alle Bots der Runde ----------
export class Schar{
 // C: Kontext der Teile, A: Auskunft der Runde {art(),phase(),ziel(bot),traegt(id),wichtig(bot)→0 oder Meter, bis zu denen ein Gegner ablenkt,mitte:[x,z],faellt(id,von),partei(id),spieler(),grad()}
 constructor(C,A){
  this.C=C;this.A=A;this.S=C.S;/* fuer das Netz (mitkampf.js) hat die Schar dieselben Zugaenge wie krieger.js */this.leichen=[];this.ctx={S:C.S,v5:()=>this.v,Si:{von:()=>null}};this.L=new Map;this.weg_=null;this.marken=new Map;this.schuss=new Map;this.v={leute:{}};this.nr=0;this.offen=[];
  const B=this;this.K_={ctx:{S:C.S,J:C.J,W:C.W,ein:C.ein,v5:()=>B.v,St:{mensch:()=>false,feind:()=>false,v5:B.v},Kr:null},grad:()=>A.grad(),raster:(x,z)=>B.weg_?.in(x,z)?B.weg_:null,falleNah:()=>null,naechster:p=>null,
   getroffen(o,n,zone,von){const h=o.h;if(h.leben<=0)return;const J=B.S.J;if(!(o.auT_>J.t)){o.auT_=J.t+.35;B.S.ton.spiel('schmerz_'+o.d.w,.7,o.p,.94+Math.random()*.12)}if(von){o.sieht.set(von,o.takt);if(istSpieler(B.S,von))o.wehre(von);if(!o.F&&von.p)o.F=von}B.A.traf?.(o.rk,von,n)},
   faellt(o,von){B.S.ton.spiel('nieder_'+o.d.w,.9,o.p);B.begrabe(o);B.leichen.push({o,zeit:0});B.A.faellt(o.rk,von,[o.p.x,o.p.z])}}}
 get ruht(){const p=this.A.phase();return p!=='kampf'&&p!=='nach'}
 spieler(){return this.A.spieler()}
 traegt(id){return this.A.traegt(id)}
 wichtig(o){return this.A.wichtig(o)}
 ziel(o){return this.A.ziel(o)}
 blick(o){const[x,z]=this.A.mitte;return Math.atan2(x-o.p.x,z-o.p.z)}
 // Regeln des Kampfs fuer einen Bot; Marken und Schuesse teilen sich alle
 gefecht(o){const B=this,S=this.S;return{S,K_:B.K_,L:[],um:new Map,ichUm:0,wut:1,heim:null,vorn:0,aus:false,ich:'clan',marken:B.marken,zugleich:[1,2,3][B.A.grad()],ort:{x:B.A.mitte[0],z:B.A.mitte[1]},k:{},
   ruftZu:()=>null,bei:()=>({}),schwer(){},faellt(){},zahl:()=>9,
   fuelle(o){this.L=[...B.L.values()].filter(q=>q!==o&&(q.s===o.s||o.sieht.has(q.h)))},
   nimmMarke(o,F){let n=0;for(const q of B.marken.values())if(q===F)n++;if(n>=(istSpieler(S,F)?this.zugleich:2))return false;B.marken.set(o,F);o.marke=F;return true},
   gib(o){B.marken.delete(o)},
   darfSchiessen(o){const F=o.F,t=S.zeit;if((B.schuss.get(F)??-9)>t)return false;B.schuss.set(F,t+1.3/this.zugleich);return true},
   gegenIch:(o,j)=>!!j&&j.leben>0&&o.sieht.has(j)}}
 // Person zu einer Kennung: bleibt die ganze Runde dieselbe
 person(id,o={}){return this.v.leute[id]??=neuePerson(this.v,{id,w:this.nr++%2?'m':'f',alter:20+((this.nr*7)%19),stamm:'clan',amt:'jagd',kraft:.5,mut:.6,leben:100,...o})}
 wege(x,z){this.weg_=new(this.C.W.raumAn(x,z)?HallenWege:KartenWege)(this.C.W,x,z)}
 da(id){return this.L.get(id)||null}
 // stellt einen Bot hin; true, sobald er steht (hoechstens ein Koerper je Bild)
 stelle(id,w,partei,m,x,z,yaw){
  if(this.L.has(id))return true;const d=this.person(id),k=this.S.Ko.hol(d,x,z,yaw,this,{kampf:1});if(!k)return false;
  k.t.g.position.set(x,this.C.W.hoehe(x,z),z);k.t.g.rotation.y=yaw;TRUPP.kleide(this.S,k.t,m,id);const o=new Bot(this,id,d,k,w,partei);if(w===1)TRUPP.schild(this.S,k.t);this.L.set(id,o);return true}
 nimmt(){}
 // der Koerper bleibt liegen, bis die Buehne ihn wegraeumt; die Kennung ist wieder frei
 begrabe(o){o.lass();o.dabei=false;o.t.schildAb?.();const k=o.k;if(this.L.get(o.rk)===o)this.L.delete(o.rk);o.zu='steh';o.los();if(k)this.S.Ko.M.delete(k.id)}
 // Abbild eines Bots beim Gast (mitkampf.js fuehrt es)
 streiter(d,wo){const o=this.L.get(d.id);if(o)return o;const q=this.A.eintrag(d.id);if(!q||q.tot)return null;const p=wo();if(!this.stelle(d.id,q.w,this.A.partei(d.id),this.A.farbe(q),p.x,p.z,p.yaw))return null;const n=this.L.get(d.id);n.d.stamm=n.h.partei==='clan'?'gegner':n.h.partei;return n}
 laeufer(){return null}
 tuerVon(){return null}
 angegriffen(){}
 frei(o){this.L.delete(o.rk);o.lass();o.los();const i=this.S.kaempfer.indexOf(o.h);if(i>=0)this.S.kaempfer.splice(i,1);if(o.k)this.S.Ko.weg(o.k)}
 raeume(){for(const o of[...this.L.values()])this.frei(o);this.marken.clear();this.schuss.clear()}
 // die Buehne hat schon alles weggeraeumt
 vergiss(){this.leichen=[];this.L.clear();this.marken.clear();this.schuss.clear()}
 schritt(dt=0){
  if(this.leichen.length)this.leichen=this.leichen.filter(l=>(l.zeit+=dt)<3);
  for(const o of this.L.values()){o.um=0;o.h.nurVon=this.ruht||this.A.schutz(o.rk)?o.h:null}
  for(const F of this.marken.values())if(F?.kopf)F.kopf.um++;
  for(const o of this.L.values())o.G.ichUm=[...this.marken.values()].filter(F=>F===this.S.J).length}}
