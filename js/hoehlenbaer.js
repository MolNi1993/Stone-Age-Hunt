// Der Baer, dem die hintere Kammer gehoert. Tags schlaeft er in seiner Mulde, nachts sucht er vor der Hoehle nach Futter.
// Verhalten wie jeder Hoehlenbaer (ki.js, baer), drinnen aber mit Wegen durch die Gaenge und in ruhigerem Tempo.
import {T} from './kern.js';
const V=T.Vector3,kl=(x,a,b)=>x<a?a:x>b?b:x,dw=(a,b)=>{let d=(b-a)%6.28318;if(d>Math.PI)d-=6.28318;if(d<-Math.PI)d+=6.28318;return d};
const FRUEH=5.5,SPAET=20.5;     // in dieser Zeit schlaeft er
export const LEER_TAGE=4;       // so lange bleibt die Kammer leer, wenn er erlegt wurde
const HELL=9;                   // so weit stoert ihn der Schein einer Fackel, Meter
// hierhin folgt er nicht: der Gang zum Ausgang und der enge Durchschlupf
const SICHER=/^(ende|tor|g1|g2|s1|s2|v1|v2)$/;

export class Hausbaer{
 // stand(): st.v5.hoehle; tag(): Kalendertag
 constructor(S,Lb,stand){Object.assign(this,{S,Lb,stand,w:null,drin:false,pause:0})}
 get R(){return this.S.Orte.raum}
 lebt(){const b=this.stand().baer;return !b||this.S.Uhr.tag-b>=LEER_TAGE}
 schlafenszeit(){const h=this.S.Uhr.stunde;return h>=FRUEH&&h<SPAET}
 get mulde(){const[x,z]=this.R.plan.lager;return new V(x+this.R.mx,0,z+this.R.mz)}
 vergiss(){this.w=null}
 weg(){if(this.w){this.Lb.raus(this.w);this.S.herden=this.S.herden.filter(h=>h!==this.H);this.w=null}}

 setze(drin,x,z){
  const H=this.H=this.S.herde('baer',1,x,z,{weit:.1}),w=this.w=H.L[0];
  if(!w)return;// der Koerper fehlt
  this.drin=drin;H.hoehle=drin?new V(x,0,z):null;H.schlaf=drin?1:0;
  if(drin){
   w.p.set(x,this.S.W.hoehe(x,z),z);w.yaw=w.zy=w.zyy=-2.3;w.setz('schlafen');w.T.ruhe=1;w.bau=this;
   w.verhalten='inDerHoehle';w.inDerHoehle=drinnen;w.fern=()=>SICHER.test(this.R.raumBei(w.F.p.x,w.F.p.z));w.heim=function(){this.herde.schlaf=1;this.alarm=0;this.wund=0;this.setz('wandern')}}}

 // alle .5 s: erscheinen und verschwinden, immer ungesehen
 selten(innen){
  const{S}=this,w=this.w;if(S.gast)return;// den Baeren fuehrt der Gastgeber
  if(w&&!S.tiere.includes(w)){this.vergiss();return}
  if(w?.tot){if(this.stand().baer!==S.Uhr.tag&&!w.gezaehlt){w.gezaehlt=1;this.stand().baer=S.Uhr.tag}
   // was liegen blieb, ist am naechsten Tag fort, wenn niemand dabei ist
   if(innen!==this.drin&&this.stand().baer!==S.Uhr.tag)this.weg();return}
  if(!this.lebt())return;
  if(innen){
   if(w&&!this.drin){this.weg();return}
   if(!w&&this.schlafenszeit()){const m=this.mulde;if([S.J,...S.gaeste||[]].every(q=>Math.hypot(q.p.x-m.x,q.p.z-m.z)>7))this.setze(true,m.x,m.z)}
   return}
  if(w&&this.drin){this.weg();return}
  const O=S.Orte.portal.aussen,d=Math.hypot(S.J.p.x-O.x,S.J.p.z-O.z);
  if(w){if((this.schlafenszeit()||d>330)&&w.d>70&&!/angriff|schlag|drohen|aufrecht/.test(w.zu))this.weg();return}
  if(this.schlafenszeit()||d>240||(this.pause-=.5)>0)return;
  this.pause=6;
  for(let i=0;i<12;i++){
   const a=Math.random()*6.283,r=25+Math.random()*60,x=O.x+Math.cos(a)*r,z=O.z+Math.sin(a)*r;
   if([S.J,...S.gaeste||[]].some(q=>Math.hypot(q.p.x-x,q.p.z-z)<55)||S.W.hoehe(x,z)<.5||S.W.normale(x,z).y<.86)continue;
   this.setze(false,x,z);return}}

 // je Bild nach der Bewegung: er bleibt im Raum und geht nachts hinaus
 bild(){
  const w=this.w,R=this.R;if(!w||!this.drin)return;
  const wo=R.raumBei(w.p.x,w.p.z);
  if(!w.tot||w.tau>0){R.schieb(w.p,/^[gt]/.test(wo)?.5:.85);w.p.y+=(R.boden(w.p.x,w.p.z)-w.p.y)*.4}
  if(!w.tot&&w.hinaus&&/^(tor|ende)$/.test(wo))this.weg()}}

// Verhalten drinnen, laeuft statt baer(). this: das Wesen
function drinnen(dt,d){
 const B=this.bau,{R,S}=B,H=this.herde,F=this.F,J=S.J,ich=F===J,ruhig=!/angriff|schlag|drohen|aufrecht|weichen|flucht|kauern/.test(this.zu);
 // naher Lichtschein weckt ihn langsam
 if(this.zu==='schlafen'&&(ich?S.fackel:F.mitspieler&&F.fackel)&&d<HELL&&!S.friedlich&&F.leben>0&&R.frei(this.p,F.p,.05))this.alarm+=dt*(.05+.30*(1-d/HELL));
 // am Abend steht er auf und geht hinaus
 if(!B.schlafenszeit()&&!this.hinaus){this.hinaus=1;H.schlaf=0;if(this.zu==='schlafen')this.setz('schauen');S.ton?.tier('baer','ruhe',this.p)}
 // hinter Fels merkt er nichts Genaues
 if(this.zu!=='schlafen'&&ruhig&&d>6&&!R.frei(this.p,F.p,.05))this.alarm=Math.min(this.alarm,.28);
 // lange genug gewittert: er trollt sich in seine Kammer, auch wenn weit weg noch jemand steht
 this.wart=this.zu==='wachsam'&&d>12?(this.wart||0)+dt:0;if(this.wart>7)this.satt=25;
 if((this.satt=Math.max(0,(this.satt||0)-dt))>0&&d>10&&!this.wund&&ruhig){this.alarm=Math.min(this.alarm,.28);if(!this.hinaus)H.schlaf=1}
 if(this.hinaus&&ruhig&&this.alarm<.3){
  if(this.zu!=='wandern')this.setz('wandern');
  this.o.fressen=0;this.o.blick=null;this.nah(new V(R.aus.x,0,R.aus.z),this.w.v[0]*1.25)}
 else{
  this.baer(dt,d);
  // ruhig geworden: nach einer Weile legt er sich wieder hin
  this.still=ruhig&&this.alarm<.3?(this.still||0)+dt:0;if(this.still>5&&!this.hinaus)H.schlaf=1;
  if(/grasen/.test(this.zu)){this.setz('schauen');this.vz=0;this.ziel=null}}
 // Weg durch die Gaenge; wohin er nicht passt, dahin folgt er nicht
 if(this.ziel&&this.vz>0){
  const q=R.weg(this.p,this.ziel,.8,false);
  if(!q){this.ziel=null;this.vz=0;if(this.zu==='angriff')this.heim()}else this.ziel=new V(q.x,0,q.z)}
 // Gehen und Drehen selbst: die Vorausschau fuer das offene Tal wuerde vor jeder Wand umkehren
 const eng=!R.frei(this.p,{x:this.p.x+Math.sin(this.yaw)*3.5,z:this.p.z+Math.cos(this.yaw)*3.5},.6),soll=Math.min(this.vz,eng?3.6:6.4);
 if(this.ziel)this.zy=Math.atan2(this.ziel.x-this.p.x,this.ziel.z-this.p.z);
 // dicht am Ziel dreht er auf der Stelle, statt im Kreis zu laufen
 const quer=Math.abs(dw(this.yaw,this.zy)),k=soll*(d<4?1-.93*kl((quer-.45)/.7,0,1):1-.7*kl(quer-.4,0,1));
 this.gv=(this.gv||0)+kl(k-(this.gv||0),-7*dt,4.5*dt);
 // Wesen.schritt bremst ohne Tempo um 6 m/s je Sekunde, das gleicht der Zuschlag aus
 this.vz=0;this.ziel=null;this.v=this.gv>.02?this.gv+6*dt:0}
