// Gruppen, die der Teil krieger fuehrt: Marsch (fremder Zug auf dem Talweg), Schar (eigener Zug hinter dem Spieler), Abwehr (das Lager nach dem Horn)
import {drinnen} from './modus.js';
import {TAL,ORTE,imSatz} from './staemme.js';
import {ORT} from './sippe.js';import {TAFEL} from './stammtafel.js';
import {U} from './kern.js';
import {weit,dw} from './streiter.js';import {parteiVon} from './kampf.js';
const kl=(x,a,b)=>Math.max(a,Math.min(b,x));

// ---------- Zug unterwegs ----------
const REIHE=1.9;
export class Marsch{
 constructor(K_,z){
  const S=K_.ctx.S;
  Object.assign(this,{K_,S,St:K_.ctx.St,z,id:z.id,L:[],weg:K_.ctx.St.wegZ(z),s0:0,merk:0,wach:false,wachT:0,sT:0,getan:{},warnT:0})}
 get hin(){return this.z.zu!=='heim'}
 // Raben, Fuechse und Woelfe schleichen sich nachts geduckt an ihr Ziel
 get still(){return TAFEL[this.z.von]?.nacht&&this.z.zu==='hin'&&this.S.nacht&&this.z.strecke-this.s0<120}
 stelle(){
  const z=this.z,j=this.St.jetzt;
  return z.zu==='hin'?kl((j-z.ab)*TAL.tempo,0,z.strecke):z.zu==='heim'?kl(z.s-(j-z.um)*TAL.tempo*TAL.heimwaerts,0,z.strecke):z.s||0}
 // Wer flieht, ist seinem gerechneten Platz voraus: der Zug rechnet von dort weiter, sonst liefe er zum Lager zurueck
 rueckeVor(p){
  let b=0,bd=40;
  for(let q=this.s0;q>Math.max(0,this.s0-140);q-=4){const o=this.weg.ort(q),d=Math.hypot(o.x-p.x,o.z-p.z);if(d<bd){bd=d;b=this.s0-q}}
  this.z.s-=b;this.s0-=b}
 // Platz in der Reihe, vorn: so viele Meter voraus
 platz(i,vorn=0){const r=this.hin?1:-1,o=this.weg.ort(kl(this.s0+r*(vorn-i*REIHE),0,this.z.strecke));return this.hin?o:{...o,yaw:o.yaw+Math.PI}}
 // Ziel eines Mitglieds: ein Stueck vor seinem Platz; vor: wie weit es zurueckhaengt
 punkt(o){
  const m=o.mp??={x:0,z:0,v:0,vor:0,t:-1};
  if(o.zt-m.t>.15||m.t<0||m.t>o.zt){
   const i=this.L.indexOf(o),a=this.platz(i),b=this.platz(i,1.7),dx=a.x-o.p.x,dz=a.z-o.p.z,l=Math.hypot(dx,dz);
   m.t=o.zt;m.x=b.x;m.z=b.z;m.v=TAL.tempo/70*(this.hin?1:TAL.heimwaerts);
   m.vor=l>3?l:dx*Math.sin(a.yaw)+dz*Math.cos(a.yaw)}
  return m}
 schritt(dt){
  const{K_,z,S}=this,v5=this.St.v5;
  this.s0=this.stelle();
  if(this.wachT>0&&(this.wachT-=dt)<=0)this.wach=false;
  for(const id of z.leute){
   const d=v5.leute[id],da=K_.L.get(id);
   if(da){
    // Sieger im Lager des Clans holen erst die Beute. Wer aus einem Kampf kommt, laeuft hinterher
    if(da.G?.aus&&da.G.heim&&da.G.sieger==='a'&&da.zu==='steh')continue;
    if(!this.L.includes(da)&&(!da.G||da.G.aus)&&(da.zu==='steh'||da.zu==='geht'||da.zu==='flieht'&&da.zt>4)){
     if(!this.hin)this.rueckeVor(da.p);
     da.K.ende();da.zug=this;da.G=null;da.setze('marsch');this.L.push(da)}
    continue}
   const i=this.L.length,p=this.platz(i);
   if(!K_.unauffaellig(p,95))continue;
   const o=K_.streiter(d,()=>p);
   if(o){o.ruest(K_.waffe(d));o.zug=this;o.setze('marsch');this.L.push(o)}
   break}
  this.L=this.L.filter(o=>o.zug===this&&K_.L.get(o.id)===o&&z.leute.includes(o.id));
  if((this.sT-=dt)<0){this.sT=.3;this.sinne(.3)}}
 // Sehen und Hoeren wie beim Wild: Abstand, Ducken, Gras, Wald, Nacht, Tempo
 sinne(dt){
  const{S,K_,z}=this,W=S.W,a=this.L[0];
  if(!a||z.zu==='kampf')return;
  let d=1e9,o=a,J=null;for(const j of K_.spieler())if(!j.unter)for(const q of this.L){const e=weit(q.p,j.p);if(e<d){d=e;o=q;J=j}}
  if(!J)return;this.J=J;
  this.d=d;
  const offen=W.maske(J.p.x,J.p.z,1)<.3&&W.maske(J.p.x,J.p.z,2)<.3;
  const r=72*(1-J.hock*.55)*(offen?1-.4*J.hock:1)*(1-.35*W.maske(J.p.x,J.p.z,0))*(S.nacht?.5:1)*(.55+.45*kl(J.tempo/3,0,1.3));
  const w=Math.abs(dw(o.yaw,Math.atan2(J.p.x-o.p.x,J.p.z-o.p.z)));
  let s=0;if(d<r&&w<1.9)s+=(1-d/r)*1.7+.15;if(d<J.laerm*30)s+=.6;if(d<4)s+=2;
  this.merk=kl(this.merk+(s>0?s:-.35)*dt,0,1.2);
  if(this.merk>=1)this.bemerkt(d)}
 bemerkt(d){
  const{K_,St,z,S}=this,s=z.von,P=parteiVon(this.J),lage=St.lage(P,s);// P: der Clan dessen, den sie sehen
  if(s===P)return;
  const erst=!this.getan.bemerkt;this.getan.bemerkt=1;this.wach=true;this.wachT=6;
  // wer von einem Ueberfall auf die Sippe kommt, geschlagen oder mit Beute, laeuft nur noch heim. Schlaegt der Spieler zu, wehren sie sich (treffer)
  if(z.zu==='heim'&&z.ziel===P)return;
  // vom Boot aus faengt niemand einen Kampf an
  if(S.W.seefahrer?.aufWasser(this.weg,this.s0)){if(erst&&St.feind(P,s)){this.L[0].ruf(.9);K_.sage(this.J,'v5.krieger.zug.weiter',s,'boese')}return}
  if(St.feind(P,s)||lage==='feind'||lage==='krieg'){
   // gleich am eigenen Lager gibt es den Ueberfall, nicht noch ein Gefecht davor. Ebenso am Lager eines Verbuendeten im Weiten Land
   const gleich=(z.ziel===P||!!St.buende?.eins(P,z.ziel))&&z.zu==='hin'&&z.strecke-this.s0<150;
   if(gleich)return;
   const sie=this.L.reduce((n,o)=>n+o.kraft*o.lebt(),0),wir=K_.staerke(this.J);
   if(d<62&&(sie>wir*1.02||d<9)){this.L[0].ruf(1);K_.feld(this,false,this.J);return}
   if(erst){for(const o of this.L.slice(0,2))o.ruf(.9);K_.sage(this.J,'v5.krieger.zug.weiter',s,'boese')}
   return}
  if(this.L[0].K.frei||this.L[0].K.art==='bereit')if(erst||d<9&&this.warnT<=0){this.L[0].K.ende();this.L[0].K.beginne('gruss');this.warnT=8}
  this.warnT-=.3;
  if(erst)K_.sage(this.J,lage==='kuehl'?'v5.krieger.zug.warnt':'v5.krieger.zug.gruesst',s,lage==='kuehl'?'':'gut')}
 ende(){for(const o of this.L)if(o.zug===this){o.zug=null;if(o.zu==='marsch')o.setze('steh')}this.L=[]}}

// ---------- Eigener Zug ----------
const PLATZ=[[-1.7,-2.3],[1.8,-2.5],[-3.2,-3.9],[3.3,-4.1],[0,-4.6],[-1.6,-6.0],[1.7,-6.2]];
export class Schar{
 constructor(K_,z){Object.assign(this,{K_,S:K_.ctx.S,St:K_.ctx.St,zid:z.id,z0:z,L:[],befehl:'zumir',fort:false,yaw:K_.ctx.J.yaw+Math.PI,mx:K_.ctx.J.p.x,mz:K_.ctx.J.p.z,entdeckt:false})}
 // der Abgleich mit anderen Spielern darf den Eintrag ersetzen
 get z(){return this.St.v5.zuege.find(z=>z.id===this.zid)||this.z0}
 schritt(dt){
  const{K_,z,S,St}=this,J=S.J,v5=St.v5;
  for(const id of z.leute){
   const d=v5.leute[id];
   if(!d||d.tot||d.nieder!=null)continue;
   let o=K_.L.get(id);
   if(!o){o=K_.streiter(d,()=>K_.vorLager(this.L.length));if(!o)continue}
   if(o.schar!==this){o.schar=this;this.L.push(o)}
   if((!o.G||o.G.aus)&&o.zu!=='folgt'&&o.zu!=='jubelt'&&(o.zu==='steh'||o.zu==='flieht'&&o.zt>5||o.G?.aus)){o.G=null;o.K.ende();o.setze('folgt')}
   if(o.zu==='folgt'&&!o.t.wa&&o.K.frei)o.ruest(K_.waffe(d))}
  this.L=this.L.filter(o=>K_.L.get(o.id)===o&&z.leute.includes(o.id));
  // Richtung der Gruppe: wohin der Spieler wirklich geht, nicht wohin er schaut
  const dx=J.p.x-this.mx,dz=J.p.z-this.mz;
  if(Math.hypot(dx,dz)>1.2){this.yaw+=kl(dw(this.yaw,Math.atan2(dx,dz)),-.6,.6);this.mx=J.p.x;this.mz=J.p.z}
  const d=weit(J.p,{x:S.W.lager[0],z:S.W.lager[1]});
  if(d>75)this.fort=true;
  if(this.fort&&d<27&&!(S.gast?K_.imNetz().length:K_.G.some(g=>!g.aus)))K_.heimkehr();
  if(!z.gekaempft&&z.zu==='spieler'&&!S.Orte.innen&&!this.entdeckt){
   const e=Math.hypot(J.p.x-ORTE[z.ziel][0],J.p.z-ORTE[z.ziel][1]);
   // Bei Nacht sieht uns durch eine geschlossene Palisade niemand. Erst drinnen, und erst, wenn wir aufrecht gehen oder mitten unter ihnen stehen
   const zu=S.nacht&&S.W.wall?.verschlossen(z.ziel,J.p);
   if(e<(zu?zu.drin?J.hock>.5?10:15:0:S.nacht||J.hock>.5?20:28)){this.entdeckt=true;K_.ctx.meldung(K_.ctx.t('v5.krieger.zug.entdeckt'),'boese');K_.greifAn()}}}
 nah(){const z=this.z,J=this.S.J;return !z.gekaempft&&z.zu==='spieler'&&!this.S.Orte.innen&&Math.hypot(J.p.x-ORTE[z.ziel][0],J.p.z-ORTE[z.ziel][1])<95}
 // je Bild fuer jemanden im Zustand folgt
 fuehre(o,dt){
  const{S,K_}=this,J=S.J,i=Math.max(0,this.L.indexOf(o)),[a,b]=PLATZ[i%PLATZ.length],s=Math.sin(this.yaw),c=Math.cos(this.yaw),eng=S.Orte.innen?.5:1;
  const x=J.p.x+(c*a+s*b)*eng,z=J.p.z+(-s*a+c*b)*eng,d=weit(o.p,J.p),e=Math.hypot(x-o.p.x,z-o.p.z);
  if(d>70||S.Orte.innen!==drinnen(o.p)){if(d>150||K_.unauffaellig(o.p,60)||S.Orte.innen!==drinnen(o.p))K_.nachziehen(o,i);return}
  const duck=J.hock>.5&&d<26;
  if(o.last?.wer[0]?.ich){const b=S.W.sturm?.brief(o);if(b){o.t.hocke*=Math.exp(-dt*5);o.ramme(dt,b);return}}
  o.t.hocke+=((duck?.75:0)-o.t.hocke)*Math.min(1,dt*5);
  if(e>(o.laeuft?.8:1.9)){
   o.laeuft=true;o.locker();o.seh(null);
   o.lenke(dt,x,z,duck&&d<12?2.2:kl(J.tempo*1.04+(e-1)*.8,1.4,6.9),.7);return}
  o.laeuft=false;
  if(J.tempo<.4)o.wende(dt,this.yaw+a*.25,1.6);
  o.seh(d<4&&o.takt%11<3?J.p:null)}
 ende(){for(const o of this.L)o.schar=null;this.L=[]}}

// ---------- Das eigene Lager nach dem Horn ----------
export class Abwehr{
 // sofort: alle stehen schon, weil der Spieler gerade erst dazukommt
 constructor(K_,von,sofort=false){
  const{S,St,Si}=K_.ctx,[lx,lz]=S.W.lager,w=St.weg(von,'clan'),o=w.ort(w.laenge),a=Math.atan2(o.x-lx,o.z-lz);
  Object.assign(this,{K_,S,St,von,yaw:a,L:[],kampf:false,ende_:false,zt:0});
  const K=St.kaempfer('clan'),vorn=[],hinten=[],schutz=[];
  for(const d of K){const P=Si.von(d.id);if(!P||P.d.nieder!=null||K_.L.get(d.id)?.schar)continue;
   const wa=K_.waffe(d);(d.amt==='kampf'||d.amt==='jagd'?wa==='bogen'?hinten:vorn:schutz).push([d,wa])}
  // vorn stehen hoechstens vier, alle weiteren bleiben bei den Zelten
  while(vorn.length+hinten.length>4)schutz.push((hinten.length>2?hinten:vorn).pop());
  // je eine Wache auf Turm und Torhaus: auf den Turm am liebsten mit dem Bogen, ins Torhaus jemand von den Zelten
  const M=S.W.wall,Po=S.gast?[]:M?.posten({x:lx,z:lz})||[],fest=M?.geschuetzt({x:lx,z:lz}),wer=art=>{if(art==='torhaus'){const i=schutz.findIndex(q=>q[1]==='speer'||q[1]==='bogen');if(schutz.length>2&&i>=0)return schutz.splice(i,1)[0]}return vorn.length+hinten.length>(art==='turm'?1:2)?hinten.length?hinten.pop():vorn.pop():null},
   oben=Po.map(q=>[q,wer(q.art)]).filter(q=>q[1]);
  // ist niemand fuer die vordere Reihe da, stellen sich die anderen hinein
  if(!vorn.length)vorn.push(...schutz.splice(0,Math.ceil(schutz.length/2)));
  const reihe=(R,r,b,huete,gang)=>R.forEach(([d,waffe],i)=>{
   const q=(i-(R.length-1)/2)*b,x=lx+Math.sin(a)*r+Math.cos(a)*q,z=lz+Math.cos(a)*r-Math.sin(a)*q,A=Si.wege,[u,v]=A.frei(...A.z(x,z)),P=Si.von(d.id),zelt=ORT[P.zelt]||ORT.zelt1;
   const o=K_.streiter(d);if(!o)return;
   o.post={x:A.x0+(u+.5)*A.h,z:A.z0+(v+.5)*A.h,yaw:a,hole:[lx+zelt.x,lz+zelt.z],waffe};o.huete=huete;const g=gang&&M?.gangBei({x:lx,z:lz},a,i);if(g){o.post.x=g.x;o.post.z=g.z;o.post.yaw=g.yaw}o.abw=this;this.L.push(o);
   if(sofort){o.p.x=o.post.x;o.p.z=o.post.z;o.yaw=a;o.ruest(waffe);o.setze('wache')}else o.setze('holt')});
  reihe(vorn,fest?17.2:11.2,2.3,false);reihe(hinten,fest?13.6:7.4,3.4,false,!!fest);reihe(schutz,5.4,3.6,true);
  for(const[tu,q]of oben){reihe([q],fest?15:9,1,false);const o=K_.L.get(q[0].id);if(o){o.wacht=tu;if(sofort){o.yaw=tu.yaw;o.aufLeiter(tu,1);o.auT=9;o.setze('turm')}}}
  // Kinder, Alte, Kranke: hinein
  for(const P of[...Si.L])if(!K_.L.has(P.d.id)&&P.d.nieder==null){
   const drin=P.zu==='fort'||sofort,o=K_.laeufer(P);
   o.abw=this;this.L.push(o);o.tuer=K_.tuerVon(P);o.eile=P.d.alter<18?3.5:P.d.alter>=60?2.1:3.0;
   if(drin)o.verschwinde();else o.setze('insZelt')}}
 // alle bereit? Verbuendete kommen dazu
 schritt(dt){
  this.zt+=dt;
  const al=this.St.v5.alarm;
  if(al)for(const id of al.helfer){
   if(this.K_.L.has(id))continue;
   const d=this.St.v5.leute[id];if(!d||d.tot)continue;
   const w=this.St.weg(d.stamm,'clan'),o=this.K_.streiter(d,()=>w.ort(Math.max(0,w.laenge-70)));
   if(o){o.ruest(this.K_.waffe(d));o.h.partei='clan';const[lx,lz]=this.S.W.lager,a=this.yaw,q=(al.helfer.indexOf(id)%2?1:-1)*5.2;
    o.post={x:lx+Math.sin(a)*10+Math.cos(a)*q,z:lz+Math.cos(a)*10-Math.sin(a)*q,yaw:a,hole:[0,0],waffe:o.t.wa};o.hilft=1;o.setze('wache')}
   break}}
 ende(){for(const o of this.L)o.abw=null;this.L=[]}}
