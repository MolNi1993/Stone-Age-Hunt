// Besuch beim eigenen Lager: Haendler und Boten kommen zu Fuss ueber den Talweg, die Otter mit dem Einbaum (seefahrer.js), sitzen am Feuer und gehen wieder.
// Wer um Aufnahme bittet (v5.gast), wartet am Rand des Lagers; angenommen wird er im Gespraech oder auf dem Blatt der Sippe.
// Wann jemand kommt und geht, steht in v5.besuch und v5.gast. Hier entstehen nur die Koerper dazu
import {ORT} from './sippe.js';
import {Heim} from './fremdleute.js';
const PI=Math.PI,STUNDE=70,GEH=1.45;// Sekunden je Stunde, Meter je Sekunde
// Meter: so nah am Spieler gibt es Koerper; so weit vom Lager beginnt ein Gast seinen Weg; so nah gruesst er
const NAH=175,ANLAUF=95,GRUSS=9;
const RAND={x:.4,z:12.9,yaw:PI};

export class Besuch{
 constructor(F){this.F=F;this.L=new Map;this.takt=0;this.heim=null;this.neu=false}
 leer(){for(const e of this.L.values())this.packEin(e);this.L.clear();this.heim=null}
 // Zeitsprung: wer jetzt da sein sollte, ist es, alle anderen sind fort
 springe(){for(const e of this.L.values()){this.packEin(e);if(e.P&&this.F.leute.von(e.id)===e.P)this.F.leute.weg(e.P)}this.L.clear();this.takt=0}
 neuerGast(){this.neu=true}

 schritt(dt){
  if((this.takt-=dt)<=0){this.takt=.25;this.pruefe()}
  for(const e of this.L.values())this.bewege(e,dt)}
 // Wer sollte gerade hier sein?
 pruefe(){
  const{ctx}=this.F,{St,S,Si}=ctx,v=ctx.v5(),b=v.besuch,soll=new Map;
  if(!Si.wege)return;
  if(!this.heim){const[x,z]=S.W.lager;this.heim=new Heim(S,'clan',{x,z,wege:Si.wege,ort:n=>n,zelt:()=>'zelt1'})}
  if(b&&St.jetzt>=b.ab)b.leute.forEach((id,i)=>{if(!v.leute[id]?.tot)soll.set(id,{art:b.art,von:b.von,i,kommt:b.an,geht:!!b.fort||St.feind('clan',b.von)})});
  if(v.gast)soll.set(v.gast.id,{art:'gast',von:v.gast.von,i:0,kommt:null,geht:false});
  for(const e of[...this.L.values()])if(!soll.has(e.id)){if(e.P&&e.zu!=='geht')this.geh(e);else if(!e.P)this.L.delete(e.id)}
  for(const[id,s]of soll){
   let e=this.L.get(id);
   if(!e){
    if(s.geht)continue;
    const w=s.art==='handel'&&S.W.seefahrer?.gastweg(s.von)||St.weg(s.von,'clan'),rest=s.kommt!=null?Math.max(0,(s.kommt-St.jetzt)*STUNDE*GEH):this.neu?ANLAUF:0;
    e={id,...s,d:v.leute[id],w,rest,zu:rest>0?'kommt':'da',P:null,platz:null,gegruesst:0,warenT:0};
    this.L.set(id,e)}
   if(s.geht&&e.zu!=='geht'){if(e.P)this.geh(e);else this.L.delete(id)}}
  this.neu=false;
  for(const e of this.L.values())if(!e.P)this.hole(e)}
 // Stelle, an der jemand gerade ist, auch ohne Koerper
 wo(e){
  if(e.zu==='kommt'){const q=e.w.ort(Math.max(0,e.w.laenge-e.rest));return{x:q.x,z:q.z,yaw:q.yaw}}
  const o=e.platz??=e.art==='gast'?RAND:this.platz(e.i);
  return{x:this.heim.x+o.x,z:this.heim.z+o.z,yaw:o.yaw}}
 hole(e){
  const{F}=this,q=this.wo(e),J=F.ctx.J;
  if(Math.hypot(q.x-J.p.x,q.z-J.p.z)>(e.w.boot?235:NAH))return;
  // Niemand taucht vor den Augen des Spielers auf: dann kommt er eben jetzt erst den Weg herauf
  if(!F.ungesehen(q,e.zu==='kommt'?e.w.boot?125:75:110)){if(e.zu==='da'){e.zu='kommt';e.rest=Math.min(e.w.boot?e.w.laenge-e.w.b+100:ANLAUF,e.w.laenge)}return}
  const P=F.leute.hole(e.d,this.heim,q.x,q.z,q.yaw);
  if(!P)return;
  e.P=P;P.gast=e.art;
  if(e.zu==='kommt')P.marschiere({ort:s=>e.w.ort(s),s:e.w.laenge-e.rest,seite:e.i*1.1,v:GEH,last:1,see:this.see(e,1)});
  else{P.stelle({ort:e.platz,tat:this.tat(e)});P.befehl=P.ziel}}
 // im Boot sitzen alle dieses Besuchs zusammen
 see(e,dir){return e.w.boot?{key:'besuch',i:e.i,n:[...this.L.values()].filter(q=>q.w===e.w&&q.P&&!q.P.d.tot||q===e).length,dir,w:e.w}:null}
 tat(e){
  const h=this.F.ctx.S.Uhr.stunde;
  return e.art==='gast'?'warte':h>=12&&h<13||h>=18&&h<19?'bodenEss':'boden'}
 bewege(e,dt){
  // im Gespraech bleibt man stehen
  if(e.zu==='kommt'&&!e.P?.redend&&!e.P?.marschiert?.halt)e.rest-=dt*GEH;
  const{P}=e,{F}=this,{J,S}=F.ctx;
  if(!P){if(e.zu==='kommt'&&e.rest<=0)e.zu='da';return}
  if(F.leute.von(e.id)!==P){this.packEin(e);this.L.delete(e.id);return}
  if(e.zu==='kommt'){
   P.marschiert.s=Math.max(0,e.w.laenge-e.rest);
   if(e.rest<=0){e.zu='da';this.wo(e);P.ankommen({ort:e.platz,tat:this.tat(e)})}
  }else if(e.zu==='da'){
   if(P.zu==='tut'&&P.befehl&&P.ziel===P.befehl){
    const t=this.tat(e);
    if(P.befehl.tat!==t){P.befehl.tat=t;P.tat=t;P.tatT=0}
    if(e.art==='handel'&&!e.waren&&e.i===0)this.legAus(e)}
   if(e.waren&&e.warenT<1){e.warenT=Math.min(1,e.warenT+dt*1.6);e.waren.scale.setScalar(.2+.8*e.warenT)}
   const d=Math.hypot(P.p.x-J.p.x,P.p.z-J.p.z);
   if(d<GRUSS&&P.zu==='tut'&&e.gegruesst<S.Uhr.tag&&!F.ctx.Lb.rede){e.gegruesst=S.Uhr.tag;P.gruss=1.6;P.achtet=6;if(e.i===0)F.ruf(P,'besuch.'+e.art,'gemurmel')}
  }else{
   const m=P.marschiert;if(m?.see)m.see.n=[...this.L.values()].filter(q=>q.w===e.w&&q.P&&!q.P.d.tot).length;
   if(m){if(m.s>18&&F.ungesehen(P.p)||m.s>=e.w.laenge-2){F.leute.weg(P);this.L.delete(e.id)}}
   else if(P.zu==='tut'&&P.ziel===P.befehl)this.heimwaerts(e,0)}}
 // den Weg zurueck, ab hat er davon schon hinter sich
 heimwaerts(e,ab){const w=e.w;e.P.marschiere({ort:s=>{const q=w.ort(w.laenge-s);return{...q,yaw:q.yaw+PI}},s:ab,seite:-e.i*1.1,v:GEH*(e.eilig?2.2:1),lauf:1,last:1,zurueck:w.laenge,see:this.see(e,-1)})}
 // Abschied: zum Anfang des Talwegs und dann heim
 geh(e){
  this.packEin(e);
  e.zu='geht';
  // noch auf dem Wasser: gleich dort umkehren
  if(e.w.boot&&e.P.marschiert){this.heimwaerts(e,e.w.laenge-e.P.marschiert.s);return}
  const q=e.w.ort(e.w.laenge),o={x:q.x-this.heim.x,z:q.z-this.heim.z,yaw:q.yaw+PI};
  if(e.P.marschiert)e.P.ankommen(null);
  e.P.befehl={ort:o,tat:'steh',eile:e.eilig?2.4:1};e.P.achtet=undefined}
 abschied(){for(const e of this.L.values())if(e.P&&e.art!=='gast'&&e.i===0&&e.zu==='da')this.F.ruf(e.P,'besuch.ab','gemurmel')}
 // jemand hat auf einen von ihnen geschossen
 erschrick(){for(const e of this.L.values())if(e.P&&!e.P.d.tot){e.eilig=1;if(e.zu!=='geht')this.geh(e)}}
 // gehoert jetzt zur Sippe: von nun an bewegt ihn sippe.js
 angenommen(d){
  const e=this.L.get(d?.id),P=this.F.leute.von(d?.id);
  if(d?.stamm!=='clan')return;
  if(e){this.packEin(e);this.L.delete(e.id)}
  if(P&&P.heim===this.heim)this.F.leute.weg(P)}

 // ---------- Platz am Feuer ----------
 // wo am Feuer niemand sitzt und nichts steht; der Zweite setzt sich neben den Ersten
 platz(i){
  const da=Object.entries(ORT).filter(([n])=>!/^(rund|spiel|zelt)/.test(n)).map(([,o])=>[o.x,o.z,.55]),W=this.F.ctx.S.W,[lx,lz]=W.lager,erster=[...this.L.values()].find(e=>e.platz&&e.art!=='gast')?.platz;
  for(const q of W.sperren)if(!q.pers)da.push([q[0]-lx,q[1]-lz,q[2]+.3]);
  let b=null,bd=-99;
  for(let r=2.7;r<=5.6;r+=.3)for(let w=0;w<48;w++){
   const a=w/48*2*PI,x=Math.sin(a)*r,z=Math.cos(a)*r;
   let n=Math.min(1.1,...da.map(q=>Math.hypot(q[0]-x,q[1]-z)-q[2]))*3-r*.35;
   if(i&&erster){const e=Math.hypot(erster.x-x,erster.z-z);n-=e<1.05?9:Math.abs(e-1.2)*1.5}
   if(n>bd){bd=n;b={x,z,yaw:Math.atan2(-x,-z)}}}
  return b}
 // Waren des Haendlers auf einer Matte neben ihm
 legAus(e){
  const{F}=this,S=F.ctx.S,o=e.platz,c=Math.cos(o.yaw),s=Math.sin(o.yaw),x=this.heim.x+o.x-c*.72+s*.22,z=this.heim.z+o.z+s*.72+c*.22,m=e.waren=F.leute.ding('auslage');
  m.position.set(x,S.W.hoehe(x,z)+.012,z);m.rotation.y=o.yaw;e.warenT=0;m.scale.setScalar(.2);
  // zur Ware hin dreht sich der Haendler nur mit Ruecken und Kopf, sonst kniete er darin
  e.P.raum=[-.8,3.98];
  m.visible=true}
 packEin(e){if(e.P)e.P.raum=null;if(e.waren){this.F.ctx.S.K.S.remove(e.waren);e.waren=null}}

 marken(){
  const J=this.F.ctx.J,o=[];
  for(const e of this.L.values()){
   if(!e.P||e.i||e.zu==='geht'||e.P.t.weit)continue;
   const d=Math.hypot(e.P.p.x-J.p.x,e.P.p.z-J.p.z);
   if(d>3&&d<120)o.push({x:e.P.p.x,z:e.P.p.z,zeichen:e.art==='handel'?'handel':e.art==='gast'?'mund':'frieden',text:'',farbe:'#ffd08a'})}
  return o}}
