// Teil Hoehle: Feuerstellen, Bilder und ihre Geschichten, die Wand der Haende, Tropfen und Hall, Schlaf am Feuer, der Baer.
// Raum und Licht: raum.js; Einrichtung: hoehlenbau.js; Baer: hoehlenbaer.js. Gespeichert wird nur st.v5.hoehle
import {drinnen} from './modus.js';
import {T} from './kern.js';
import {istErwachsen,stufe} from './personen.js';
import {ladeMalerei,saatVon,MOTIVE} from './malerei.js';
import {richteEin,legeHand,legeTat,nimmTat,platzFuer,FARBEN} from './hoehlenbau.js';
import {stand as legendenStand,IDS} from './legenden.js';import {anlass} from './segen.js';
import {Hausbaer} from './hoehlenbaer.js';

const V=T.Vector3,kl=(x,a,b)=>x<a?a:x>b?b:x,zf=(a,b)=>a+Math.random()*(b-a),dw=(a,b)=>{let d=(b-a)%6.28318;if(d>Math.PI)d-=6.28318;if(d<-Math.PI)d+=6.28318;return d};
const BRENNT=6,GLIMMT=2,HOLZ=3;                  // Spielstunden Feuer je Lage Holz, Nachgluehen, Lagen je Feuerstelle
const EP_BILD=6,EP_ALLE=40,EP_TAT=25;
const SCHLAF=.6;                                 // Erholung gegenueber dem Zelt
// Nachhall je Raum
const HALL={ende:.25,tor:.3,g1:.35,g2:.45,g3:.6,h1:.95,h2:1,n1:.85,k1:.5,k2:.6,s1:.25,s2:.25,v1:.5,v2:.55};
const _p=new V,_r=new V;

// Das Auge haelt Abstand vom Fels, auch beim Springen und unter Ueberhaengen
export function kopfFrei(S,R){
 const{J,K}=S,C=K.C.position,zu=C.y+.22-R.decke(J.p.x,J.p.z);
  if(zu>0&&!J.boden){C.y-=zu;J.p.y=Math.max(R.boden(J.p.x,J.p.z),J.p.y-zu);J.v.y=Math.min(0,J.v.y)}
  for(let i=0;i<3;i++){
   const x=C.x-R.mx,y=C.y-R.my,z=C.z-R.mz,f=R.fels(x,y,z);if(f<-.2)return;
   const gx=R.fels(x+.04,y,z)-f,gy=R.fels(x,y+.04,z)-f,gz=R.fels(x,y,z+.04)-f,l=Math.hypot(gx,gy,gz)||1,w=(f+.21)/l;
   C.x-=gx*w;C.y-=gy*w;C.z-=gz*w}}
// Pfeile und Speere bleiben am Fels haengen
export function amFels(S,R){
  for(const g of S.Ge.L){
   if(!g.frei||!drinnen(g.p))continue;
   const f=k=>R.fels(g.p.x+g.d.x*k-R.mx,g.p.y+g.d.y*k-R.my,g.p.z+g.d.z*k-R.mz);
   if(f(g.lang)<0)continue;
   let k=g.lang;while(k>-2.2&&f(k)>=0)k-=.06;
   const p=g.p.clone().addScaledVector(g.d,k);g.frei=0;S.Ge.lege(g,p.clone().addScaledVector(g.d,-.25));R.schieb(g.p,.1);g.m.position.copy(g.p);S.Ge.beiBoden?.(g,p,'stein')}}

export const hoehle={name:'hoehle',suchRang:55,

 bereit(ctx){
  const{S}=ctx,O=S.Orte;Object.assign(this,{ctx,S,hell:[0,0,0],faellt:[],tT:1,eT:20,sT:0,nT:0});
  if(!O)return;
  this.haus=new Hausbaer(S,ctx.Lb,()=>this.stand());
  O.einrichten.push(R=>this.baue(R));O.beiWechsel.push(an=>this.wechsel(an));
  const el=document.createElement('div');el.className='ho-schau';el.hidden=true;el.setAttribute('role','status');document.querySelector('#hud').append(el);this.el=el;
  const n=document.createElement('div');n.className='ho-name';n.hidden=true;document.querySelector('#hud').append(n);this.elN=n},

 // eigene Felder im Spielstand; feuer: Stunden, die es noch brennt, unter 0 glimmt es nach
 stand(){
  const h=this.ctx.v5().hoehle;
  h.bilder??=[];h.haende??=[];h.bitte??=[];h.besuche??=0;h.baer??=0;
  h.feuer??=[-9,-9,-9];h.holz??=[HOLZ,HOLZ,HOLZ];
  return h},
 *baue(R){
  yield*richteEin(this,R);
  let bild=null;ladeMalerei().then(t=>bild=t,()=>bild=0);
  while(bild===null&&!this.S.Orte.eilig)yield'warte';
  if(bild){this.S.K.R.initTexture(bild);yield}
  for(const e of this.stand().haende){legeHand(this,e);yield}
  this.taetig();yield;
  // Der Hall wird beim ersten Mal gerechnet, das soll nicht beim Eintreten geschehen
  if(this.S.ton.hallBau)yield*this.S.ton.hallBau();this.S.ton.hall(.001);this.S.ton.hall(0);yield;
  this.fertig=true},
 get R(){return this.S.Orte.raum},
 get innen(){return this.fertig&&this.S.K.innen&&!this.S.Orte.unten&&!!this.S.Uhr.an},

 // ---- Beginn und Ende ----
 auf(){
  // anderer Spielstand, andere Haende
  if(this.wand){for(const{M}of this.wand.haende.values()){this.G.remove(M);M.geometry.dispose()}this.wand.haende.clear();for(const e of this.stand().haende)legeHand(this,e)}
  if(this.taten)this.taetig();/* was beim Verlassen noch trocknete, ist jetzt fertig */for(const q of this.trocknet||[])if(q.b.D){q.b.D[0].material.uniforms.uKraft.value=.96;if(q.b.D[1])q.b.D[1].material.uniforms.uKraft.value=1}this.trocknet=null;
  this.schlaf=null;this.hell=[0,0,0]},
 ab(){this.schluss();this.elN.hidden=true},
 leere(){this.haus?.vergiss();this.faellt=[];this.schluss()},
 wechsel(an){
  const{S}=this,h=this.stand();
  S.ton.hall(an?.4:0);S.ton.dauer('hoehle',an?1:0,null,1.2);
  if(!an){this.schluss();this.elN.hidden=true;for(let i=0;i<3;i++){this.R.setzeHerd(i,0);this.hell[i]=0}return}
  if(!S.Uhr.an)return;
  h.besuche++;this.tT=.6;
  this.hell=h.feuer.map(r=>this.soll(r));
  this.ctx.tipp('hoehle1',this.ctx.t('v5.hoehle.tipp.licht'));
  this.familie()},

 // ---- je Bild ----
 bild(dt){
  // in der Tiefe zeigt tiefe.js seine Funde mit derselben Anzeige
  if(!this.innen){if(this.schau&&!this.S.Orte.unten)this.schluss();return}
  this.haus.bild();this.kopf();this.feuer(dt);this.tropfen(dt);this.waende();this.spuren(dt);
  if(this.schau)this.schaue(dt);if(this.trocknet)this.trockne(dt);
  if((this.nT-=dt)<0){this.nT=.12;this.zeigeName()}
  if(this.schlaf&&this.ctx.zustand()==='jagd')this.wach()},
 selten(){
  if(!this.fertig)return;
  this.haus.selten(this.S.K.innen);
  document.body.classList.toggle('ho-innen',!!this.S.K.innen);
  if(!this.innen)return;
  const J=this.S.J,wo=this.R.raumBei(J.p.x,J.p.z);
  if(wo!==this.wo){this.wo=wo;this.S.ton.hall(HALL[wo]??.5)}
  if(/^k/.test(wo)&&this.haus.w&&!this.haus.w.tot)this.ctx.tipp('hoehle2',this.ctx.t('v5.hoehle.tipp.baer'))},
 zeit(h,sprung){
  const s=this.stand();
  for(let i=0;i<3;i++)if(s.feuer[i]>-GLIMMT)s.feuer[i]=Math.max(-GLIMMT,s.feuer[i]-h*(sprung?.5:1));
  if(sprung&&this.schlaf){if(this.S.J.leben>0)this.schlaf.h+=h;else this.schlaf=null}},
 tag(){
  const s=this.stand();
  for(let i=0;i<3;i++)s.holz[i]=Math.min(HOLZ,s.holz[i]+1);
  // wer darum gebeten wurde, war heute frueh dort
  const da=s.bitte.splice(0).filter(id=>this.setzeHand(id));
  if(da.length)this.meldeHaende(da)},

 // ---- Feuerstellen ----
 soll(rest){return rest>0?kl(rest/1.2,.3,1):0},
 feuer(dt){
  const s=this.stand();
  for(let i=0;i<3;i++){
   const z=this.soll(s.feuer[i]),v=this.hell[i],H=this.herde[i];
   this.hell[i]=v<z?Math.min(z,v+dt*.35):Math.max(z,v-dt*.2);this.R.setzeHerd(i,this.hell[i]);
   H.glut.visible=s.feuer[i]>-GLIMMT;H.stapel.forEach((m,k)=>m.visible=k<s.holz[i])}},
 legeNach(i){
  const s=this.stand(),{S}=this,h=this.R.herde[i];
  if(s.holz[i]<1)return;
  s.holz[i]--;s.feuer[i]=Math.max(0,s.feuer[i])+BRENNT;
  this.hell[i]=Math.max(this.hell[i],.12);
  S.ton.spiel('treffer_holz',.5,_p.set(h.x,h.y,h.z).clone(),.8);S.ton.spiel('knacks',.7,_p.clone(),.9);
  for(let k=0;k<14;k++)S.P.neu({art:1,x:h.x+zf(-.2,.2),y:h.y+.2,z:h.z+zf(-.2,.2),vx:zf(-.5,.5),vy:zf(.8,2.2),vz:zf(-.5,.5),g:-.3,br:.7,s0:.008,l:zf(.7,1.6),a:1,c:[7,2.2,.4]})},
 brennt(x,z,weit){return this.R.herde.some((h,i)=>this.hell[i]>.2&&Math.hypot(h.x-x,h.z-z)<weit&&this.R.frei({x,z},h,.05))},
 // faellt genug Licht auf diese Stelle?
 licht(p){return this.S.fackel&&this.S.J.p.distanceTo(p)<8||this.brennt(p.x,p.z,11)},

 kopf(){kopfFrei(this.S,this.R)},

 // ---- Tropfen, Ringe, Hall ----
 tropfen(dt){
  const{S,R}=this,C=S.K.C.position,t=R.plan.teich;
  // ueber dem Teich hat jede Stelle ihren eigenen Takt, 5 bis 11 s; anderswo tropft es unregelmaessig
  const takt=this.takt??=t.tropf.map((q,i)=>1+i*1.7),i=takt.findIndex(q=>q<=0),w=i>=0;
  takt.forEach((q,k)=>takt[k]=q-dt);
  if(w||(this.tT-=dt)<0){
   let x,z,y0;if(w)takt[i]=(5.1+i*2.3%6)*zf(.96,1.04);else this.tT=zf(1.2,4.6);
   if(w){const q=t.tropf[i];x=q[0]+R.mx+zf(-.06,.06);z=q[1]+R.mz+zf(-.06,.06);y0=R.decke(x,z)-.05}
   else{const L=this.zapfen??=R.zapfen.filter(q=>q.art===0&&q.l>.3),q=L[Math.random()*L.length|0];x=q.x+R.mx;z=q.z+R.mz;y0=q.y+R.my-q.l-.05}
   if(Math.hypot(x-C.x,z-C.z)<24){
    const y1=w?t.spiegel+R.my:R.boden(x,z),l=Math.sqrt(2*Math.max(.1,y0-y1)/9.81);
    S.P.neu({art:2,x,y:y0,z,g:9.81,s0:.0085,s1:.0085,l,a:.95,c:[.75,.82,.84],ein:.01});this.faellt.push({t:l,x,y:y1,z,w})}}
  this.faellt=this.faellt.filter(q=>{
   if((q.t-=dt)>0)return true;
   const p=new V(q.x,q.y,q.z);
   if(q.w){R.ring(q.x,q.z,.9);S.ton.spiel('tropfen',.55,p,zf(.85,1.1))}else S.ton.spiel('tropfen',.20,p,zf(1.2,1.6));
   for(let i=0;i<(q.w?5:3);i++)S.P.neu({art:2,x:q.x,y:q.y+.01,z:q.z,vx:zf(-.35,.35),vy:zf(.4,1.1),vz:zf(-.35,.35),g:9.81,s0:.003,l:.22,a:.8,c:[.75,.82,.84],ein:.01});
   return false});
  // ab und zu loest sich weit hinten ein Stein
  if((this.eT-=dt)<0){this.eT=zf(35,95);const a=zf(0,6.28);S.ton.spiel('steinecho',.35,new V(C.x+Math.cos(a)*22,C.y,C.z+Math.sin(a)*22),zf(.85,1.1))}},
 waende(){amFels(this.S,this.R)},
 // Ringe, wo jemand durch den Teich geht
 spuren(dt){
  if((this.sT-=dt)>0)return;this.sT=.33;
  const{S,R}=this,L=[[S.J.p,S.J.tempo],...S.tiere.map(w=>[w.p,w.v]),...S.gefolge.map(w=>[w.p,w.v]),...S.Si.L.filter(P=>P.folge).map(P=>[P.t.g.position,P.v||0])];
  for(const[p,v]of L)if(v>.3&&drinnen(p)&&R.nass(p.x,p.z)>.02){R.ring(p.x+zf(-.1,.1),p.z+zf(-.1,.1),1.5);if(p===S.J.p&&S.J.grund()!=='wasser')S.ton.schritt('wasser',.5)}},

 // ---- Handlungen mit [E] ----
 suche(p){
  if(!this.innen)return null;
  const{ctx,S,R}=this,t=k=>ctx.t('v5.hoehle.tun.'+k),J=S.J,s=this.stand();
  if(this.schau)return{art:'bild',text:t('weiter'),tu:()=>this.schluss()};
  const e=J.auge(_p),vx=-Math.sin(J.yaw),vz=-Math.cos(J.yaw),vor=(x,z)=>{const d=Math.hypot(x-e.x,z-e.z)||1;return((x-e.x)*vx+(z-e.z)*vz)/d};
  // 1: genau in der Bildmitte
  const mitte=(x,y,z)=>{const c=Math.cos(J.pit);_r.set(x-e.x,y-e.y,z-e.z).normalize();return _r.x*vx*c+_r.y*Math.sin(J.pit)+_r.z*vz*c};
  // Bild vor den Augen
  let b=null,bk=.80;
  for(const q of[...this.bilder,...this.offeneTaten()]){
   const d=q.p.distanceTo(e);if(d>1.3+q.breite*1.25)continue;
   const k=vor(q.p.x,q.p.z)-.02*d;if(k>bk&&this.licht(q.p)){bk=k;b=q}}
  // Feuerstelle
  for(let i=0;i<3;i++){
   const h=R.herde[i],d=Math.hypot(h.x-p.x,h.z-p.z);if(d>2||vor(h.x,h.z)<.45||b&&mitte(b.p.x,b.p.y,b.p.z)>mitte(h.x,h.y+.3,h.z))continue;
   if(s.feuer[i]<=0){
    if(s.holz[i]<1)return{art:'feuer',text:t('keinHolz')};
    if(!S.fackel&&s.feuer[i]<=-GLIMMT)return{art:'feuer',text:t('fackel'),tu:()=>J.nimm('fackel')};
    return{art:'feuer',text:t('feuer'),halten:.7,tu:()=>this.legeNach(i)}}
   if(s.feuer[i]<BRENNT*.4&&s.holz[i]>0)return{art:'feuer',text:t('holz'),tu:()=>this.legeNach(i)};
   if(this.gefahr())return null;
   return{art:'feuer',text:t('schlafen'),tu:()=>this.legeSchlafen(i)}}
  // Wand der Haende
  const W=this.wand;
  if(W&&Math.hypot(W.p.x-e.x,W.p.z-e.z)<3.6&&vor(W.p.x,W.p.z)>.6&&(!b||vor(W.p.x,W.p.z)>bk)){
   const wer=this.naechsteHand();
   if(wer&&this.licht(W.p))return{art:'hand',text:wer==='du'?t('hand'):ctx.fuell(t('handP'),{name:ctx.name(wer)}),halten:.8,tu:()=>{if(this.setzeHand(wer,true))ctx.sichern()}}}
  if(b?.tat&&!b.netz)return{art:'bild',text:ctx.t('v12.wand.tun',ctx.t('v12.legenden.name.'+b.k)),halten:1.8,tu:()=>this.male(b)};
  return b?{art:'bild',text:t('ansehen'),tu:()=>this.sieh(b)}:null},
 gefahr(){return this.S.tiere.some(w=>!w.tot&&drinnen(w.p)&&/angriff|schlag|drohen|aufrecht|weichen/.test(w.zu))?1:0},

 // ---- Ein Bild ansehen ----
 sieh(b){
  if(b.tat){const{ctx,S}=this,L=this.tatStand();this.zeigText(b,ctx.t('v12.legenden.name.'+b.k),ctx.t('v12.wand.bild.'+b.k),ctx.t('v12.legenden.erlegt',L.tot[b.k])+' · '+ctx.t('v12.wand.gemalt',L.wand[b.k]));return}
  const{ctx,S}=this,s=this.stand(),neu=!s.bilder.includes(b.m);
  if(neu){s.bilder.push(b.m);ctx.D.ep(EP_BILD);ctx.St?.ansehen('malerei');S.ton.spiel('fund',.35)}
  const n=s.bilder.length,[titel,text]=ctx.t('v5.hoehle.bilder.'+b.m);
  this.zeigText(b,titel,text,ctx.fuell(ctx.t('v5.hoehle.zahl'),{n,von:MOTIVE.length}));
  if(neu&&n===MOTIVE.length){ctx.D.ep(EP_ALLE);this.danach=()=>ctx.karte(ctx.t('v5.hoehle.alle')[0],ctx.t('v5.hoehle.alle')[1])}
  if(neu)ctx.sichern()},
 zeigText(b,titel,text,klein){
  this.schau={b,t:0,s0:this.S.J.sicht,leben:this.S.J.leben};
  this.el.innerHTML=`<h2>${titel}</h2><p>${text}</p><small>${klein}</small>`;
  this.el.hidden=false;this.el.classList.remove('an');void this.el.offsetWidth;this.el.classList.add('an');this.el.parentNode.classList.add('ho-ruhe')},
 schaue(dt){
  const q=this.schau,J=this.S.J,e=J.auge(_p),{p,breite}=q.b,k=1-Math.exp(-dt*3.2),dx=p.x-e.x,dy=p.y-e.y,dz=p.z-e.z;q.t+=dt;
  if(J.taste.v||J.taste.z||J.taste.l||J.taste.r||J.leben<q.leben-.5||J.leben<=0||J.ziel||q.t>20||this.gefahr()||this.ctx.zustand()!=='jagd'){this.schluss();return}
  // ruhig hinsehen; das Bild fuellt etwa zwei Drittel der Breite
  const d=Math.hypot(dx,dy,dz),fov=kl(2*Math.atan(breite*.62/d)*57.3,24,q.s0);
  J.yaw+=dw(J.yaw,Math.atan2(-dx,-dz))*k;J.pit+=(Math.atan2(dy-breite*.10,Math.hypot(dx,dz))-J.pit)*k;J.sicht+=(fov-J.sicht)*k},
 schluss(){
  if(!this.schau)return;
  const q=this.schau;this.schau=null;this.S.J.sicht=q.s0;this.el.classList.remove('an');this.el.hidden=true;this.el.parentNode.classList.remove('ho-ruhe');
  const f=this.danach;this.danach=null;if(this.S.J.leben>0)f?.()},

 // ---- Die Wand der Haende ----
 hat(id){return this.stand().haende.some(e=>e.id===id)},
 // wer jetzt hier seine Hand setzen kann: erst du, dann deine Begleitung
 naechsteHand(){
  if(!this.hat('du'))return'du';
  return this.S.Si.L.find(P=>P.folge&&drinnen(P.t.g.position)&&!this.hat(P.d.id))?.d.id||null},
 setzeHand(id,jetzt=false){
  const s=this.stand(),d=this.ctx.v5().leute[id];
  if(!d||d.tot||this.hat(id)||!this.wand&&jetzt||stufe(d)==='saeugling')return false;
  // ohne gebaute Hoehle bekommt die Hand ihren Platz beim naechsten Bau
  const nah=id==='du'||d.partner==='du'||[...d.eltern||[],...d.pflege||[]].includes('du'),q=saatVon(id);
  const e={id,tag:this.S.Uhr.tag,alter:Math.round(d.alter*10)/10,w:d.w,farbe:id==='du'?'roetel':FARBEN[q%4],art:d.alter<9&&q%3===0?'abdruck':'schablone',platz:-1};
  if(this.wand){e.platz=platzFuer(this,new Set(s.haende.map(h=>h.platz)),{alter:e.alter,nah});if(e.platz<0)return false}
  s.haende.push(e);
  if(this.wand){const M=legeHand(this,e);if(jetzt&&M)this.spruehe(e)}
  return true},
 // ---- Die Wand der Taten ----
 // Stand in st.v5.legenden: tot[k] Tag der Jagd, wand[k] Tag des Bildes
 tatStand(){const L=legendenStand(this.ctx.v5());if(!L.wand||typeof L.wand!=='object'||Array.isArray(L.wand))L.wand={};return L},
 taetig(){const L=this.tatStand(),du=this.ctx.v5().leute.du;for(const b of this.taten){const da=!!(L.wand[b.k]&&L.tot[b.k]);if(da&&!b.netz)legeTat(this,b,du);else if(!da&&b.netz)nimmTat(this,b)}},
 offeneTaten(){if(!this.taten)return[];const L=this.tatStand();return this.taten.filter(b=>b.netz||L.tot[b.k]&&!this.S.gast)},
 male(b){
  const{ctx,S}=this,L=this.tatStand();if(b.netz||!L.tot[b.k])return;
  L.wand[b.k]=S.Uhr.tag;legeTat(this,b,ctx.v5().leute.du);(this.trocknet??=[]).push({b,t:0,alle:IDS.every(k=>L.wand[k])});for(const m of b.D)m.material.uniforms.uKraft.value=0;
  for(let i=0;i<14;i++){const a=zf(-.5,.5)*b.breite,h=zf(-.3,.3)*b.breite;S.P.neu({art:0,x:b.p.x+b.n.x*.15-b.n.z*a,y:b.p.y+h,z:b.p.z+b.n.z*.15+b.n.x*a,vx:b.n.x*.12,vy:-.06,vz:b.n.z*.12,br:2,s0:.03,s1:.18,a:.2,l:zf(.8,1.8),c:[.30,.10,.05]})}
  S.ton.spiel('blasen',.30,b.p,1.4);S.ton.spiel('fund',.5);ctx.D.ep(EP_TAT);ctx.St?.ansehen('malerei');const g=anlass(ctx.v5(),'wand');ctx.meldung(ctx.t('v12.wand.fertig',Math.round(g)),'gut');
  ctx.sichern()},
 trockne(dt){for(const q of this.trocknet){q.t+=dt/3.2;const k=Math.min(1,q.t);if(q.b.D){q.b.D[0].material.uniforms.uKraft.value=.96*k;if(q.b.D[1])q.b.D[1].material.uniforms.uKraft.value=kl(k*2-1,0,1)}if(k>=1&&q.alle)this.ctx.karte(...this.ctx.t('v12.wand.alle'))}this.trocknet=this.trocknet.filter(q=>q.t<1);if(!this.trocknet.length)this.trocknet=null},
 // Farbe durch ein Knochenrohr ueber die Hand geblasen
 spruehe(e){
  const{S}=this,W=this.wand,h=W.haende.get(e.id),c={ocker:[.62,.30,.09],roetel:[.42,.10,.05],kohle:[.07,.06,.055],kalk:[.80,.76,.68]}[e.farbe];
  S.ton.spiel('blasen',.30,h.p,1.6);S.ton.spiel('fund',.4);
  for(let i=0;i<16;i++){const a=zf(0,6.28),r=zf(.05,.22);S.P.neu({art:0,x:h.p.x+W.n.x*.12+zf(-r,r),y:h.p.y+Math.sin(a)*r,z:h.p.z+W.n.z*.12+zf(-r,r),vx:W.n.x*zf(.05,.25),vy:-.05,vz:W.n.z*zf(.05,.25),br:2,s0:.03,s1:.16,a:.22,l:zf(.8,1.6),c})}},
 // Partner und Kinder kommen von selbst, sobald deine Hand hier ist
 familie(){
  if(!this.hat('du'))return;
  const L=Object.values(this.ctx.v5().leute).filter(d=>!d.tot&&d.stamm==='clan'&&(d.partner==='du'||[...d.eltern||[],...d.pflege||[]].includes('du'))&&!this.hat(d.id));
  const da=L.slice(0,3).filter(d=>this.setzeHand(d.id)).map(d=>d.id);
  if(da.length)this.meldeHaende(da)},
 meldeHaende(ids){this.ctx.meldung(this.ctx.fuell(this.ctx.t('v5.hoehle.wand.neu'),{namen:ids.map(id=>this.ctx.name(id)).join(this.ctx.t('v5.zeichen.liste'))}),'gut')},
 wahl(P,liste){
  const{ctx}=this,id=P.d.id,s=this.stand();
  if(!this.hat('du')||this.hat(id)||s.bitte.includes(id)||P.d.stamm!=='clan'||stufe(P.d)==='saeugling')return;
  liste.push({t:ctx.t('v5.hoehle.wahl.bitte'),f:()=>{s.bitte.push(id);ctx.Lb.seite(ctx.t('v5.hoehle.wahl.'+(istErwachsen(P.d)?'ja':'jaKind')),[ctx.Lb.bald()])}})},
 // Name der Hand, die man gerade ansieht
 zeigeName(){
  const W=this.wand,J=this.S.J;let b=null;
  if(W&&!this.schau&&W.p.distanceTo(J.p)<6.5){
   const e=J.auge(_p),r=this.S.K.C.getWorldDirection(_r);let bw=.11;
   for(const h of W.haende.values()){const d=h.p.distanceTo(e);if(d>4.2)continue;const w=Math.sqrt(Math.max(0,1-(r.dot(h.p.clone().sub(e))/d)**2))*Math.min(1,d);if(w<bw){bw=w;b=h.e}}
   if(b&&!this.licht(W.p))b=null}
  if(b===this.name)return;this.name=b;
  if(!b){this.elN.hidden=true;return}
  const d=this.ctx.v5().leute[b.id],t=this.ctx.t;
  this.elN.innerHTML='<b></b><small></small>';
  this.elN.firstChild.textContent=b.id==='du'?t('v5.hoehle.wand.du'):this.ctx.name(b.id);
  this.elN.lastChild.textContent=d?.tot?this.ctx.fuell(t('v5.hoehle.wand.tot'),{tag:d.tot.tag}):this.ctx.fuell(t('v5.hoehle.wand.seit'),{tag:b.tag});
  this.elN.hidden=false},

 // ---- Schlaf am Feuer ----
 legeSchlafen(i){
  const{ctx,S}=this;
  // Platz im Zelt vergessen, sonst wacht man im Lager auf
  ctx.Lb.zelt=null;this.schlaf={leben:S.J.leben,h:0,i};ctx.blatt('schlafen')},
 // aufgewacht: am Feuer erholt man sich langsamer als im Zelt
 wach(){
  const q=this.schlaf,J=this.S.J;this.schlaf=null;
  if(q.h>0){J.leben=Math.min(J.leben,q.leben+J.maxLeben*q.h/7*SCHLAF);this.ctx.sichern()}},

 hoert:{
  alarm(){this.schluss()},
  tod(){this.name=null}}};
