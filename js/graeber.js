// Graeber: das Grabfeld am Lagerrand, Bestattung am Morgen oder von Hand, Tafel am Grab, Gaben, Trauer.
// v5.graeber=[{id,tag,p?,h?,gabe?,name?,alter?,grund?,wolf?}]. p: Platz 0..23, h: im gemeinsamen Huegel, ohne beides: noch nicht bestattet
//
// Fuer andere Teile:
//  graeber.bestatte(id)                              jemand aus v5.leute
//  graeber.bestatte({name,id?,alter?,tag?,grund?,art:'wolf'})  der Wolf oder ein anderer Gefaehrte; liefert die Kennung des Grabs
//  Der Wolf liegt gleich im Grab, ebenso alle mit {sofort:1}; von Menschen nimmt die Sippe am naechsten Morgen gemeinsam Abschied
import {T} from './kern.js';
import {t,fuell} from './sprache.js';
import {tagVon} from './rang.js';
import {elternVon} from './familie.js';
import {istErwachsen} from './personen.js';
import {schmuckTeil} from './schmuck.js';
import {Z} from './zeichen.js';
import {feste} from './feste5.js';

const X=(k,...a)=>t('v5.graeber.'+k,...a),PI=Math.PI;
export const PLAETZE=24;
// Anfang des Feldes, bezogen auf das Lager: westlich auf der Wiese zum Fluss, vom Feuer aus zu sehen. quer, tief: Abstand der Graeber
const FELD={x:-15.5,z:5.5,quer:2.5,tief:3.7};
const GABE=['kraut','beere','pilz'],WELKT=3,NAH=2.3,MORGEN=[6.4,11.5];
const TAUGT=(W,x,z,r)=>{
 if(W.hoehe(x,z)<.4)return false;
 let ok=true;
 W.stamm(x,z,r,()=>ok=false);
 if(ok)W.felsNah(x,z,r,q=>{if(q.r>.35&&Math.hypot(q.x-x,q.z-z)<q.r+r*.8)ok=false});
 if(!ok)return false;
 const h=[[r,0],[-r,0],[0,r],[0,-r]].map(([a,b])=>W.hoehe(x+a,z+b));
 return Math.max(...h)-Math.min(...h)<.9};

export const graeber={
 name:'graeber',ctx:null,suchRang:45,
 G:new Map,// Platz oder 'huegel' -> {g,kranz}
 plaetze:null,
 bereit(ctx){this.ctx=ctx},
 get v(){return this.ctx.v5()},
 // Wer im Grab liegt: ein Mensch aus v5.leute oder der Eintrag selbst
 wer(id){return this.v.leute[id]||this.v.graeber.find(g=>g.id===id)||null},
 // 63 Winter, gefallen im Kampf, am 12. Tag
 zeile(d){
  const g=this.v.graeber.find(g=>g.id===d.id),grund=d.tot?.grund||d.grund||'sonst',tag=d.tot?.tag??g?.tag??0;
  return[d.alter!=null&&!d.wolf?X('winter',Math.floor(d.alter)):null,X('grund.'+(d.wolf?'wolf':grund)),X('tag',tag)].filter(Boolean).map(x=>x.replace(/(\d) | (?=\d)/g,'$1\u00a0')).join(' · ')},// Zahl und Wort bleiben beim Umbruch zusammen
 offen(){return this.v.graeber.filter(g=>g.p==null&&!g.h)},

 // ---------- Plaetze ----------
 // Reihen im Raster; steht dort ein Baum oder Fels, rueckt der Platz weiter nach aussen
 lege(){
  if(this.plaetze)return this.plaetze;
  const{W}=this.ctx,[lx,lz]=W.lager,L=[],yaw=Math.atan2(-FELD.x,-FELD.z);
  const c=Math.cos(yaw),s=Math.sin(yaw);
  for(let r=0;r<14&&L.length<PLAETZE+1;r++)for(const i of[0,-1,1,-2,2,-3,3]){
   const a=(i+(r%2)*.5)*FELD.quer,b=-r*FELD.tief,x=lx+FELD.x+a*c+b*s,z=lz+FELD.z-a*s+b*c;
   if(L.length<=PLAETZE&&TAUGT(W,x,z,1.25))L.push({x,z,yaw:yaw+Math.sin(L.length*3.7)*.09})}
  // der erste Platz, dem Lager am naechsten, bleibt dem gemeinsamen Huegel
  return this.plaetze=L},
 ort(p){const L=this.lege();return p==='huegel'?L[0]:L[1+p%(L.length-1)]},
 stelle(p,wolf=false){
  if(this.G.has(p))return this.G.get(p).g;
  const{S}=this.ctx,o=this.ort(p);
  if(!o)return null;
  const g=S.Orte.stelleGrab(o.x,o.z,p==='huegel'?77:p+3,{stamm:'clan',yaw:o.yaw,gr:p==='huegel'?1.55:wolf?.72:1});
  this.G.set(p,{g,kranz:null});
  return g},
 nimm(p){
  const q=this.G.get(p);
  if(!q)return;
  q.kranz?.removeFromParent();
  this.ctx.S.Orte.graeber.nimm(q.g);
  this.G.delete(p)},
 freierPlatz(){
  const da=new Set(this.v.graeber.filter(g=>g.p!=null).map(g=>g.p));
  for(let p=0;p<PLAETZE;p++)if(!da.has(p))return p;
  // alles belegt: das aelteste Grab geht in den gemeinsamen Huegel ueber
  const alt=this.v.graeber.filter(g=>g.p!=null).sort((a,b)=>a.tag-b.tag)[0],p=alt.p;
  delete alt.p;delete alt.gabe;
  alt.h=1;
  this.nimm(p);
  this.stelle('huegel');
  return p},
 // Graeber anlegen; liefert das zuletzt angelegte (fuer die Szene)
 begrabe(ids){
  let g=null;
  for(const id of ids){
   const e=this.v.graeber.find(e=>e.id===id);
   if(!e)continue;
   if(e.p==null&&!e.h)e.p=this.freierPlatz();
   g=e.h?this.stelle('huegel'):this.stelle(e.p,!!e.wolf)||g}
  this.ctx.Lb.G.ziel?.();
  return g},
 bestatte(o,{sofort=0}={}){
  const v=this.v,tag=tagVon(v),wolf=o.art==='wolf';
  let id=o;
  if(typeof o==='object'){
   let n=1;
   while(v.graeber.some(g=>g.id==='g'+n))n++;
   id=o.id||'g'+n;
   if(!v.graeber.some(g=>g.id===id))v.graeber.push({id,tag:o.tag??tag,name:String(o.name||''),alter:o.alter??null,grund:o.grund||'sonst',...wolf?{wolf:1}:{}})}
  else if(!v.graeber.some(g=>g.id===id))v.graeber.push({id,tag:v.leute[id]?.tot?.tag??tag});
  // Den Wolf legt der Spieler selbst ins Grab, wolf.js sagt es an
  if(sofort||wolf)this.begrabe([id]);
  this.ctx.sichern();
  return id},

 // ---------- Trauer ----------
 get trauer(){return tagVon(this.v)<=(this.v.trauer||0)},
 // Wer vor wenigen Tagen starb und dieser Person nahe war: {d,was}
 verlust(d){
  const tag=tagVon(this.v);
  for(const q of Object.values(this.v.leute)){
   if(!q.tot||tag-q.tot.tag>3||q.id===d.id)continue;
   if(d.fruehere?.includes(q.id)||q.partner===d.id)return{d:q,was:'partner'};
   if(elternVon(q).includes(d.id))return{d:q,was:'kind'};
   if(elternVon(d).includes(q.id))return{d:q,was:istErwachsen(d)?'eltern':'waise'}}
  return null},
 gruss(P){
  if(P.d.stamm!=='clan')return null;
  const n=this.verlust(P.d);
  if(n&&(this.trauer||Math.random()<.5))return[fuell(X('nah.'+n.was),{name:this.ctx.name(n.d)})];
  if(!this.trauer)return null;
  const L=X(istErwachsen(P.d)?'trauer':'trauerKind');
  return[L[(P.art+tagVon(this.v))%L.length]]},

 // ---------- Haken ----------
 auf(){
  const v=this.v,tag=tagVon(v);
  // Was in frueheren Tagen starb (alte Spielstaende, lange Abwesenheit), liegt schon im Feld
  const alt=this.offen().filter(g=>tag-g.tag>1).map(g=>g.id);
  if(alt.length)this.begrabe(alt);
  for(const g of v.graeber)if(g.p!=null)this.stelle(g.p,!!g.wolf);
  if(v.graeber.some(g=>g.h))this.stelle('huegel');
  this.kraenze()},
 leere(){
  for(const p of[...this.G.keys()])this.nimm(p);
  this.tafel(null)},
 ab(){this.tafel(null)},
 selten(){
  const{S,St,Lb,Si}=this.ctx,h=S.Uhr.stunde,tag=tagVon(this.v);
  Si.still=Lb.trauer=this.trauer;
  this.kraenze();
  if(St.sprung||feste.laeuft||S.mitglied)return;
  const reif=this.offen().filter(g=>g.tag<tag);
  if(!reif.length)return;
  const ids=reif.map(g=>g.id),e=this.v.feste.find(e=>e.art==='grab');
  if(h>=MORGEN[0]&&h<MORGEN[1]-.4){if(e)e.ids=ids;else feste.plane({art:'grab',ids})}
  else if(h>=MORGEN[1]-.4||reif.some(g=>tag-g.tag>1)){
   // Niemand wartet laenger: die anderen haben es allein getan
   if(e)feste.streiche(e);
   this.begrabe(ids);
   this.ctx.meldung(fuell(X(Si.L.length?'ohneDich':'allein'),{name:ids.map(id=>this.ctx.name(this.wer(id))).join(t('v5.zeichen.liste'))}))}},
 schritt(){if(this.ctx.Lb.rede||feste.laeuft)this.tafel(null)},
 // Kraenze auf den Graebern, solange sie frisch sind
 kraenze(){
  const tag=tagVon(this.v);
  for(const[p,q]of this.G){
   const L=this.v.graeber.filter(g=>p==='huegel'?g.h:g.p===p),frisch=L.some(g=>g.gabe!=null&&tag-g.gabe<=WELKT);
   if(frisch&&!q.kranz){
    const m=q.kranz=schmuckTeil('kranz',this.ctx.S.mat),W=this.ctx.W,k=-1.42*q.g.gr+.085,x=q.g.x+Math.sin(q.g.yaw)*k,z=q.g.z+Math.cos(q.g.yaw)*k;
    // haengt aufrecht am Pfahl, zum Grab hin
    m.position.set(x,W.hoehe(x,z)+.74*q.g.gr,z);m.rotation.set(PI/2-.14,q.g.yaw,0,'YXZ');m.scale.setScalar(1.75);
    this.ctx.K.S.add(m)}
   else if(!frisch&&q.kranz){q.kranz.removeFromParent();q.kranz=null}}},
 // Tafel am Grab: Name, Alter, Ursache
 tafel(p){
  if(p===this.zeigt)return;
  this.zeigt=p;
  let e=document.querySelector('#bl-tafel');
  if(p===null){e?.remove();return}
  e??=document.body.appendChild(Object.assign(document.createElement('div'),{id:'bl-tafel'}));
  if(p==='huegel'){
   const L=this.v.graeber.filter(g=>g.h).map(g=>this.ctx.name(this.wer(g.id))),n=L.length-8;
   e.innerHTML=`${Z.grab}<p><strong>${X('huegel')}</strong><small>${L.slice(-8).join(t('v5.zeichen.liste'))}${n>0?' '+X('weitere',n):''}</small></p>`;return}
  const g=this.v.graeber.find(g=>g.p===p),d=this.wer(g.id);
  e.innerHTML=`${g.wolf?Z.wolf:Z.grab}<p><strong>${this.ctx.name(d)}</strong><small>${this.zeile(d)}</small></p>`},
 suche(p){
  // ein Toter, der noch daliegt
  for(const P of this.ctx.Si.tote){
   const q=P.t.g.position;
   if(P.t.weit||Math.hypot(q.x-p.x,q.z-p.z)>2)continue;
   this.tafel(null);
   return{art:'grab',text:fuell(X('bestatten'),{name:this.ctx.name(P.d)}),halten:2.4,tu:()=>this.vonHand(P)}}
  // stehen zwei gleich nah, gilt das, auf das man schaut
  const yaw=this.ctx.J.yaw;
  let nah=null,b=1e9;
  for(const[k,q]of this.G){
   const dx=q.g.x-p.x,dz=q.g.z-p.z,d=Math.hypot(dx,dz)-.5*(q.g.gr-1),w=d+.9*(dx*Math.sin(yaw)+dz*Math.cos(yaw))/(d||1);
   if(d<NAH&&w<b){b=w;nah=k}}
  this.tafel(nah);
  if(nah===null)return null;
  const tag=tagVon(this.v),L=this.v.graeber.filter(g=>nah==='huegel'?g.h:g.p===nah),ware=GABE.find(w=>this.ctx.D.hab(w)>0);
  if(!ware||L.some(g=>g.gabe!=null&&tag-g.gabe<1))return null;
  return{art:'grab',text:X('gabe'),halten:.8,tu:()=>{
   this.ctx.D.gib(ware,-1);
   for(const g of L)g.gabe=tag;
   this.ctx.S.ton.spiel('pfluecken0',.6);
   this.kraenze();
   this.ctx.meldung(X('danke')[tag%X('danke').length]);
   this.ctx.sichern()}}},
 // Von Hand: nah am Lager gleich ins Feld, draussen holt die Sippe den Leichnam heim
 async vonHand(P){
  const{Lb,S,J,schwarz}=this.ctx,d=P.d,nah=Lb.fern()<70;
  S.ton.spiel('graben',.7);
  if(!nah){
   Lb.begrabe(q=>q===P);
   this.ctx.meldung(fuell(X('heim'),{name:this.ctx.name(d)}));return}
  await schwarz(true,600);
  if(!Lb.an||J.leben<=0){schwarz(false,300);return}
  Lb.begrabe(q=>q===P);
  const g=this.begrabe([d.id]);
  if(g){
   const x=g.x+Math.sin(g.yaw)*2.3,z=g.z+Math.cos(g.yaw)*2.3;
   J.setze(x,z,Math.atan2(-(g.x-x),-(g.z-z)));J.pit=-.35}
  S.ton.spiel('graben',.7);
  this.ctx.sichern();
  await schwarz(false,900)},
 person(d){
  const o=[],n=!d.tot&&d.stamm==='clan'&&this.verlust(d);
  if(n)o.push({zeichen:'grab',text:fuell(X('trauertUm'),{name:this.ctx.name(n.d)})});
  if(d.tot&&this.v.graeber.some(g=>g.id===d.id&&(g.p!=null||g.h)))o.push({zeichen:'grab',text:X('liegt')});
  return o}};
