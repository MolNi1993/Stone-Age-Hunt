// Verhalten der Tiere: Herden, Sinne, Flucht, Angriff, Verletzung
import {klettern as aufBaum,insWasser} from './baumklettern.js';import {nord23,gestochen} from './nordwild.js';
import {durch} from './haut.js';import {drinnen} from './modus.js';
import {T,U} from './kern.js';import {Tier} from './tier.js';import {Sturz} from './sturz.js';import {WERTE,ZONE} from './arten.js';import {geschont} from './personen.js';
export {WERTE};
const V=T.Vector3,kl=T.MathUtils.clamp,ss=T.MathUtils.smoothstep,zf=(a,b)=>a+Math.random()*(b-a),dw=(a,b)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d};
// Sekunden, die ein toedlich getroffenes Tier noch auf den Beinen bleibt
const TAUMEL={Kopf:[0,0],Hals:[.05,.30],Herz:[.8,1.7],Brust:[1.2,2.4],'Rücken':[0,0],Bauch:[1.7,3],Keule:[1.4,2.6],Bein:[1.4,2.6],Blut:[1.4,2.4]};
const JAGT=/angriff|sprung|schlag|kreisen|ducken|packen/;
// Sprung aus der Lauer (lauern.js): Dauer und Hoehe des Bogens; das Tempo bestimmt die Weite
export const FLUG=.60,bogen=(t,v)=>{const u=kl(t/FLUG,0,1);return 4*(.20+.055*v)*u*(1-u)};
export const BRUNFT=2.1;// Abstand zweier ringender Hirsche in Koerpergroessen
export class Wesen{
 constructor(S,art,x,z,yaw,herde){this.S=S;this.art=art;this.w=WERTE[art];this.T=new Tier(S.K,art);const s=zf(.92,1.06);this.gr=s;this.T.g.scale.setScalar(s);this.leben=this.max=this.w.leben*(S.schwer||1);this.p=this.T.g.position;this.p.set(x,S.W.hoehe(x,z),z);this.yaw=yaw??Math.random()*6.28;this.v=0;this.vz=0;this.zy=this.yaw;this.herde=herde;herde.L.push(this);this.zu='grasen';this.zt=zf(0,4);this.alarm=0;this.blut=0;this.tat=0;this.o={fressen:0,blick:null,droh:0,ruessel:0,kurve:0};this.ziel=null;this.sinnT=Math.random()*.3;this.last=0;this.ausw=0;this.spur=0;this.seite=Math.random()<.5?-1:1;this.schlau=zf(.85,1.15);this.kt=0}
 get tot(){return this.zu==='tot'}
 get partei(){return'wild'}
 // Ziel: gewaehlter Gegner (Huelle aus S.kaempfer oder S.gefolge), sonst der Spieler
 get F(){return this.feind||this.S.J}
 // haelt der, den es angeht, eine Fackel?
 get licht(){const F=this.feind;return F?.mitspieler?F.fackel:this.S.fackel}
 // Zielwahl unter Menschen und zahmen Woelfen. Raubtiere nehmen den naechsten, Wild flieht vor Fremden, Gereizte bleiben am Angreifer.
 waehle(dt){
  const S=this.S,w=this.w,J=S.J,H=this.herde;
  this.d=Math.hypot(J.p.x-this.p.x,J.p.z-this.p.z);
  if(this.feindT>0)this.feindT-=dt;
  const taugt=x=>x&&!x.tot&&!x.sicher&&!geschont(x)&&x.leben>0&&!S.schutz?.(x.p),weit=x=>Math.hypot(x.p.x-this.p.x,x.p.z-this.p.z);
  if(this.feind&&(!taugt(this.feind)||S.friedlich||weit(this.feind)>(this.feindT>0?120:w.raub?75:55)||!(this.feindT>0)&&!w.raub))this.setzFeind(null);
  if(S.friedlich||this.feindT>0)return;
  // das Rudel jagt gemeinsam
  if(w.rudel){const a=H.L.find(x=>!x.tot);if(a!==this){if(this.feind!==a.feind)this.setzFeind(a.feind);return}}
  const da=J.leben>0&&J.an&&!J.unter&&!S.schutz?.(J.p);
  let b=null,bd=w.raub?Math.min(60,w.sicht*.5):32;
  // S.gaeste: Mitspieler (mittiere.js). Vor ihnen flieht Wild wie vor dem Spieler
  for(const L of S.gaeste?[S.kaempfer,S.gefolge,S.gaeste]:[S.kaempfer,S.gefolge])for(const x of L){
   if(!taugt(x)||!w.raub&&x.partei==='clan'&&!x.mitspieler)continue;
   const d=weit(x)*(x===this.feind?.7:1);
   if(d<bd&&(!da||d<this.d*.8)){bd=d;b=x}}
  if(b&&b!==this.feind){this.setzFeind(b);if(!w.raub)this.feindT=9}
  else if(!b&&this.feind&&da&&this.d<weit(this.feind)*.7)this.setzFeind(null)}
 setzFeind(x){if((this.feind||null)===x)return;this.feind=x;this.feindT=0;this.fl=0;this.herde.fa=undefined;if(x)this.df=Math.hypot(x.p.x-this.p.x,x.p.z-this.p.z)}
 // von jemandem gereizt: bleibt eine Weile an ihm dran
 reize(wer){if(wer===this.S.J){if(this.feind)this.setzFeind(null)}else if(wer?.T&&wer.partei&&!geschont(wer)&&!wer.tot){this.setzFeind(wer);this.feindT=14}}
 // dieselben Sinne gegen einen anderen als den Spieler (ohne Hocke, Gras und Faehigkeiten)
 sinneF(){
  const F=this.feind,w=this.w,dx=F.p.x-this.p.x,dz=F.p.z-this.p.z,d=this.df=Math.hypot(dx,dz),wind=U.uWind.value;let s=0;
  const gegen=-(dx*wind.x+dz*wind.y)/(d+.1),na=w.nase*(.55+.45*wind.z);if(gegen>.25&&d<na)s+=(gegen-.2)*(1-d/na)*.55;
  const wi=Math.abs(dw(this.yaw+(this.T.kopf.yaw||0),Math.atan2(dx,dz))),r=w.sicht*(this.S.nacht?.45:1)*(.45+.55*kl(F.v/3,0,1.4))*(F.hock?1-.62*F.hock:1);
  if(wi<2.3&&d<r)s+=(1-d/r)*(wi<1.2?1.5:.7);if(d<5)s+=1.6;
  return(s+(d<30?(1-d/30)*.5:0))*this.schlau}
 // im Schlaf: nur Laerm und ganz nahe Beruehrung
 sinneS(){
  const J=this.S.J,F=this.F,d=Math.hypot(F.p.x-this.p.x,F.p.z-this.p.z);if(F===J)this.d=d;else this.df=d;
  if(F===J&&(this.S.friedlich||!J.an||J.leben<=0))return 0;
  const r=(F===J?J.laerm:kl(F.v/5,.05,1))*30*this.w.ohr;
  return(d<r?(1-d/r)*1.3:0)+(d<1.7?.5:0)}
 auge(o=new V){return o.set(this.p.x,this.p.y+this.T.A.gr*this.gr*.95,this.p.z)}
 // Biss oder Hieb ohne genaue Stelle, wie J.schaden
 schaden(n,art,von){const d=von?new V(this.p.x-von.p.x,0,this.p.z-von.p.z).normalize():new V(0,0,1);this.treffer('Brust',n,d,von,{wucht:.8})}
 // Wucht eines Angriffs auf das Ziel: k nach vorn, y nach oben (m/s)
 stosse(F,k,y){
  if(F===this.S.J){if(F.wehrte?.(this)){if(F.abw.art!=='deckung')return;k*=.4;y=0}F.v.x+=Math.sin(this.yaw)*k;F.v.z+=Math.cos(this.yaw)*k;if(y){F.v.y=y;F.boden=false}}
  else F.stoss?.(Math.sin(this.yaw)*k,Math.cos(this.yaw)*k,y||0)}
 blickzu(p,h=1.5){const k=this._b??=new V;k.set(p.x-this.p.x,(p.y+h)-(this.p.y+this.T.A.gr*1.1),p.z-this.p.z).normalize();return k}
 setz(z){if(this.zu===z||this.tot)return;this.zu=z;this.zt=0}
 // Wahrnehmung des Jaegers
 sinne(dt){const J=this.S.J,w=this.w;const dx=J.p.x-this.p.x,dz=J.p.z-this.p.z,d=Math.hypot(dx,dz);this.d=d;if(J.leben<=0||this.S.friedlich||J.unter||this.S.schutz?.(J.p)&&d>5)return 0;const W=this.S.W;const rw=Math.atan2(dx,dz);const wi=Math.abs(dw(this.yaw+(this.T.kopf.yaw||0),rw));let s=0;
  const wind=U.uWind.value;const gegen=-(dx*wind.x+dz*wind.y)/(d+.1);const na=w.nase*(.55+.45*wind.z)*(J.werte.nase||1);if(gegen>.25&&d<na)s+=(gegen-.2)*(1-d/na)*.55; // Wind traegt Geruch zum Tier
  const hoch=(1-J.hock*.62)*(1-(J.werte.duck||0)*J.hock),gras=W.maske(J.p.x,J.p.z,1)<.3&&W.maske(J.p.x,J.p.z,2)<.3&&W.maske(J.p.x,J.p.z,0)<.5?1-.45*J.hock:1;const wald=1-.35*W.maske(J.p.x,J.p.z,0);const li=this.S.nacht?.45:1;const bw=.45+.55*kl(J.tempo/3,0,1.4);const r=w.sicht*hoch*gras*wald*li*bw;this.sichtW=r;if(wi<2.3&&d<r)s+=(1-d/r)*(wi<1.2?1.5:.7);if(d<5&&this.zu!=='tot')s+=1.6;
  const lr=J.laerm*48*w.ohr;if(d<lr)s+=(1-d/lr)*1.1;return s*this.schlau*(J.werte.geist||1)*(J.werte.abz?.has(this.art)?.85:1)/* Abzeichen: ABZ.sinn */}
 hoere(p,st){if(this.tot)return;const d=this.p.distanceTo(p);if(d<st*this.w.ohr)this.alarm=Math.max(this.alarm,.45+.5*(1-d/st)),this.merk=p.clone()}
 // Schlag auf den Kopf (Steinschleuder, Wurfholz): ein paar Sekunden benommen, grosse Tiere kaum oder gar nicht
 benimm(k=1){const gr=this.T.A.gr*(this.gr||1);if(this.tot||gr>1.9)return 0;this.ben=Math.max(this.ben||0,kl(3.1/gr-.9,.5,3)*k);if(this.zu==='angriff'||this.zu==='sprung')this.setz(this.w.wut>.5?'drohen':'flucht');return this.ben}
 treffer(zone,schaden,d,wer,info){if(this.tot)return 0;if(this.w.dorn)gestochen(this,wer,info);if(this.offen>this.S.J.t&&wer===this.S.J)schaden*=1.5;const hd=durch(this.art,zone,info?.typ),pz=this.art==='glyptodon'&&hd<.5&&info?.typ&&this.S.ton?.spiel('glyptodon_panzer',1,this.p),n=schaden*(zone==='Kopf'&&this.w.kopf||ZONE[zone])*hd*(wer?.partei&&wer!==this.S.J&&!wer.mitspieler?this.S.segen?.(wer.partei,'rudelHieb')??1:1);this.leben-=n;this.blut+=n*(wer&&wer===this.S.J?wer.werte.blut||1:1)*(zone==='Bauch'?.05:zone==='Herz'?.09:zone==='Hals'?.07:.03);this.T.zuck=Math.min(1,.2+n/this.max);const T_=this.T,vorn=!/Bauch|Keule/.test(zone)&&!/^h/.test(info?.k||'');T_.ruck(d,kl((info?.wucht??.5)*this.w.wucht*(.7+n/this.max),.02,1.5),vorn);if(info?.p&&this.S.blutAn!==false){const w=T_.wunde(info.p,info.k,T_.A.gr*(zone==='Bein'?.035:zone==='Kopf'?.05:.075)*(info.typ==='speer'?1.45:1)*this.w.wunde*zf(.85,1.2));this.wu=w}if((zone==='Bein'||zone==='Keule')&&hd>.4){this.lahm=Math.max(this.lahm||0,.35);const s=info?.k&&/[LR]$/.test(info.k)?info.k.slice(-1):T_.wu.length&&this.wu&&this.wu.q.x*T_.k0.hAL.a.x>0?'L':'R';T_.lahm=1+['vL','vR','hL','hR'].indexOf((/^v/.test(info?.k||'')?'v':'h')+s)}this.alarm=1.5;this.wund=1;this.reize(wer);this.herde.alarm(this,wer);/* wer ein Junges trifft, hat die wehrhaften Alten gegen sich */if(this.jung)for(const x of this.herde.L)if(!x.tot&&!x.jung&&x.w.wut>.5&&/grasen|wandern|schauen|wachsam/.test(x.zu)){x.alarm=1.5;x.wund=1;x.reize(wer);x.setz('drohen')}if(this.leben<=0)this.stirb(zone,d,n);else{this.S.ton?.tier(this.art,'schmerz',this.p);if(info?.stumpf&&zone==='Kopf')this.benimm(info.stumpf)}return n}
 stirb(zone,d,n=0){const nah=this.zu==='sprung'||this.zu==='angriff';this.zu='tot';this.zt=0;this.zone=zone;this.td=d?.clone?.();let z=zf(...(TAUMEL[zone]||TAUMEL.Blut))*this.w.taumel;if(nah)z=Math.min(z,.2);if(n>this.max*1.3)z*=.6;if(this.v>9)z*=.6;this.tau=this.tau0=z;this.taV=/Herz|Brust|Hals/.test(zone)?Math.max(this.v,this.w.v[2]*this.w.taumelV):Math.max(this.v*.8,this.w.v[0]);this.taY=this.v>1.5?this.yaw:this.yaw+kl(dw(this.yaw,Math.atan2(this.p.x-this.F.p.x,this.p.z-this.F.p.z)),-.9,.9);this.taS=Math.random()*6;this.S.ton?.tier(this.art,'tod',this.p);this.S.beiTod?.(this,zone)}
 // toedlich getroffen, aber noch auf den Beinen: weglaufen, langsamer werden, wanken
 taumle(dt,o){this.tau-=dt;const f=1-this.tau/this.tau0;this.T.schwach=f*f*(3-2*f);this.vz=this.taV*(1-.72*f*f);const a=this.taY+Math.sin(this.zt*2.1+this.taS)*.5*f;this.ziel=new V(this.p.x+Math.sin(a)*20,0,this.p.z+Math.cos(a)*20);o.fressen=0;o.blick=null;this.T.maul=.10*f;this.d=Math.hypot(this.S.J.p.x-this.p.x,this.S.J.p.z-this.p.z);if(this.stau>.2)this.tau=0}
 // der Koerper gibt nach: ab hier rechnet die Physik
 sturz(dt,dc){const S=this.S,W=S.W,T_=this.T,gr=T_.A.gr*this.gr,m=this.w.schwer;if(!this.st){const sx=Math.cos(this.yaw),sz=-Math.sin(this.yaw),q=this.td?this.td.x*sx+this.td.z*sz:0,se=Math.abs(q)>.15?Math.sign(q):Math.abs(this.nr||0)>.03?-Math.sign(this.nr):this.seite;const v={x:Math.sin(this.yaw)*this.v,y:0,z:Math.cos(this.yaw)*this.v};/* und niemand rutscht im Fallen aus der Welt */if(!drinnen(this.p)&&!W.weit)for(const a of['x','z'])if(this.p[a]*Math.sign(v[a])>879)v[a]=0;const k=.55*this.w.wucht;this.st=(this.w.flosser||this.w.echse)&&S.treibkoerper&&!(this.w.paddel&&this.im!=='wasser')?S.treibkoerper(this,v):new Sturz(T_,W,{v,zone:this.zone,seite:se,stoss:this.td?{x:this.td.x*k,z:this.td.z*k}:null});this.st.glatt=U.uSchnee.value>.4;this.v=0;S.beiSturz?.(this)}
  const st=this.st;if(!st.ruht){st.schritt(dt);const c=st.mitte;if(st.schlag>1&&this.zt-(this.sl??-1)>.3){this.sl=this.zt;const k=kl(st.schlag/4,.25,1.2);if(W.hoehe(c.x,c.z)>-.05){const y=W.hoehe(c.x,c.z),ue=st.grube?y+.06:undefined,kg=k*(st.grube?.65:1);for(const q of[-.3,.25])U.uSchnee.value>.4?S.P.schnee(c.x+Math.sin(this.yaw)*q*gr,y,c.z+Math.cos(this.yaw)*q*gr,kg*Math.min(2,gr*.8),ue):S.P.staub(c.x+Math.sin(this.yaw)*q*gr,y,c.z+Math.cos(this.yaw)*q*gr,kg*Math.min(2.4,gr*.85),undefined,ue)}S.ton?.spiel(m?'sturz_gross':'sturz',Math.min(1.2,k*Math.min(1.3,.25+gr*.42)),this.p,m?1:kl(1.35-gr*.22,.75,1.25));if(m&&dc<45)S.J.schuettel=Math.max(S.J.schuettel,k*(1-dc/50));for(const w of S.tiere)if(w!==this)w.hoere(this.p,10+gr*6)}
   if(st.nass>.04&&!this.pl){this.pl=1;S.P.spritzer(c.x,0,c.z,Math.min(3,gr));W.ring(c.x,c.z,1.6);S.ton?.spiel('platsch',Math.min(1.2,.4+gr*.3),this.p)}}
  if(this.blut>0&&st.zeit>1.5&&S.blutAn!==false&&W.hoehe(this.p.x,this.p.z)>.02){if(!this.lache){const p=this.wu?T_.wundeWelt(this.wu):this.p;this.lache=S.Sp.neu(0,p.x,p.z,Math.random()*6,.06)}else if(this.lg===undefined||this.lg<1){this.lg=Math.min(1,(this.lg||0)+dt*.055);S.Sp.wachse(this.lache,.06+(.24+.17*gr)*Math.sqrt(this.lg)*(this.blut>4?1:.7))}}T_.bluten(dt);this.lod(dc)}
 nah(ziel,v){this.ziel=ziel;this.vz=v}
 // Hindernisse in der Naehe, in ihrer Reihenfolge. Mit zwei Ringen um das Lager sind es ueber tausend Kreise, die sonst jedes Tier zweimal je Bild durchginge.
 // Neu gesucht wird nach 4 m, 0,3 s oder wenn die Liste sich aendert; Torfluegel wandern und sind darum immer dabei
 umher(dt){const L=this.S.W.sperren||[],p=this.p;let c=this.um_;if(c&&c.L===L&&c.n===L.length&&(c.t-=dt)>0&&Math.abs(p.x-c.x)<4&&Math.abs(p.z-c.z)<4)return c.N;c??=this.um_={N:[]};c.L=L;c.n=L.length;c.t=.3;c.x=p.x;c.z=p.z;c.N=[];const r=this.T.A.gr*.42+14;for(const q of L)if(!q.pers&&(q.torw||Math.abs(p.x-q[0])<q[2]+r&&Math.abs(p.z-q[1])<q[2]+r))c.N.push(q);return c.N}
 schritt(dt){const S=this.S,W=S.W,J=S.J,w=this.w,o=this.o,offen=S.Uhr.an;this.zt+=dt;const T_=this.T;const dc=S.K.C.position.distanceTo(this.p);
  if(this.tot&&!(this.tau>0)){if(offen)this.d=Math.hypot(J.p.x-this.p.x,J.p.z-this.p.z);this.sturz(dt,dc);return}if(dc<60)T_.bluten(dt);
  // Blutverlust
  if(this.blut>0&&!this.tot){this.leben-=this.blut*dt*.9;this.blut=Math.max(0,this.blut-dt*.012*this.max*.05);this.bt=(this.bt||0)+this.v*dt+dt*.4;if(this.bt>zf(1.1,3)){this.bt=0;S.Sp.neu(0,this.p.x+zf(-.25,.25),this.p.z+zf(-.25,.25),zf(0,6),zf(.07,.17),this);const wp=this.wu?T_.wundeWelt(this.wu,this._wp??=new V):this._wp=(this._wp||new V).set(this.p.x,this.p.y+T_.A.gr*.6,this.p.z);if(dc<30&&S.blutAn!==false)S.P.neu({art:2,x:wp.x,y:wp.y,z:wp.z,g:9.8,s0:.009,l:1.4,c:[.16,.006,.004],boden:1})}if(this.leben<=0){this.stirb('Blut');return}}
  if(this.gift>0&&!this.tot){this.gift-=dt;this.leben-=this.giftS*dt;if(Math.random()<dt*1.5&&dc<40)S.P.neu({art:2,x:this.p.x,y:this.p.y+T_.A.gr*.95,z:this.p.z,g:6,s0:.008,l:.8,c:[.5,.55,.35],a:.6});if(this.leben<=0){this.stirb('Blut');return}}
  if(this.brennt>0){this.brennt-=dt;if(!this.tot){this.leben-=9*dt;this.alarm=1.6;this.herde.panik=Math.max(this.herde.panik,.5)}const wp=this.wu?T_.wundeWelt(this.wu,this._bp??=new V):(this._bp??=new V).set(this.p.x,this.p.y+T_.A.gr*.8,this.p.z);if(dc<70){this.bf=(this.bf||0)+dt*30;while(this.bf>1){this.bf--;const s=.10+Math.random()*.13;S.P.neu({art:5,x:wp.x+zf(-.05,.05),y:wp.y+s*.35,z:wp.z+zf(-.05,.05),vx:Math.sin(this.yaw)*this.v*.6,vz:Math.cos(this.yaw)*this.v*.6,vy:.5,s0:s,s1:s*.4,l:.25,a:.6,ein:.2});if(Math.random()<.15)S.P.neu({art:0,x:wp.x,y:wp.y+.15,z:wp.z,vy:.7,s0:.08,s1:.4,l:1.3,a:.22,c:[.08,.07,.06]})}}if(this.leben<=0&&!this.tot){this.stirb('Blut');return}}
  this.sinnT-=dt;if(this.sinnT<=0&&!this.tot){this.sinnT=.18;if(!this.zahm&&(S.kaempfer.length||S.gefolge.length||S.gaeste?.length||this.feind))this.waehle(.18);const s=this.zu==='schlafen'?this.sinneS():this.feind?this.sinneF():this.sinne(.18);this.reiz=s;if(s>.12)this.alarm=Math.min(1.6,this.alarm+s*.18*2.1);else this.alarm=Math.max(0,this.alarm-.18*.075);/* im grossen Zug ist jedes Tier ruhiger, solange nichts geschieht */if(this.herde.zug&&this.herde.panik<0&&(this.d??99)>17)this.alarm=Math.min(this.alarm,.25);/* wer ringt, merkt wenig */if(this.brunft&&!this.wund&&this.herde.panik<0&&(this.d??99)>10)this.alarm=Math.min(this.alarm,.2)}
  const d=this.feind?this.df:this.d??99;o.droh=0;this.auf=this.ruhe=0;o.ruessel=0;T_.maul=0;const F=this[this.verhalten||w.verhalten];if(this.tot)this.taumle(dt,o);else if(w.raub&&!this.feind&&!this.zahm&&S.schutz?.(J.p)&&d<75){this.herde.jagd=0;this.herde.dran=null;this.alarm=Math.min(this.alarm,.24);if(d<27||this.schu&&d<44){this.fliehe(dt,J.p,w.v[1]);if(this.zu!=='flucht')this.setz('flucht');this.schu=1}else{if(this.schu||!/grasen|wandern|schauen/.test(this.zu)){this.schu=0;this.fl=0;this.herde.fa=undefined;this.setz('schauen')}this.weide(dt);if(this.zu==='schauen')o.blick=this.blickzu(J.p)}}else{/* wer sich wehrt, folgt niemandem bis ans Feuer: er laesst ab und zieht weg */if(w.verhalten==='wehrhaft'&&!this.feind&&!this.zahm&&/drohen|angriff/.test(this.zu)&&S.schutz?.(J.p)){this.durch=this.stossT=this.ruf=0;this.alarm=Math.min(this.alarm,.3);this.setz('flucht')}if(this.schu){this.schu=0;this.fl=0;this.herde.fa=undefined;this.zu='grasen';this.zt=0}F.call(this,dt,d)}
  /* Sprint, Hang, Stacheln (nordwild.js) */if(!this.tot&&(w.sprint||w.fels||w.dorn))nord23(this,dt,d);
  /* auf den Baum (baumklettern.js) */if(w.baum&&aufBaum(this,dt,dc))return;
  if(this.auf||T_.auf)T_.auf=nahe(T_.auf||0,this.auf,dt*2.4);if(this.ruhe||T_.ruhe)T_.ruhe=nahe(T_.ruhe||0,this.ruhe,dt*.8);
  // vor Feuer und Flut: weg, was immer es gerade tat (brand.js, unwetter.js)
  if(this.not5>0&&!this.tot&&!this.zahm){this.not5-=dt;this.ziel=(this.notP??=new V).set(this.notX,0,this.notZ);this.vz=Math.max(this.vz,this.w.v[2]*.85);o.fressen=0;this.ruhe=this.auf=0;if(!/angriff|sprung|schlag/.test(this.zu))this.setz('flucht')}
  // Steuern
  const Z=this.ziel;let vz=this.vz*(1-(this.lahm||0))*(this.wund?.94:1)*(this.gift>0?.72:1);/* an der Leine der Harpune wird es muede */if(this.mued5>0){vz*=1-.6*this.mued5;if(!this.leine)this.mued5-=dt*.03}/* Bola um die Beine */if(this.festT>0){this.festT-=dt;vz=Math.min(vz,.35)}if(Z){this.zy=Math.atan2(Z.x-this.p.x,Z.z-this.p.z)}
  /* schwimmend langsamer */if(w.nass&&vz>w.v[1]&&W.hw(this.p.x,this.p.z)<-.5*T_.A.gr)vz=w.v[1];
  if(vz>.2&&!w.flosser&&!this.kl5?.nah){let ax=Math.sin(this.zy),az=Math.cos(this.zy);const vor=1.5+this.v*.55,rr=T_.A.gr*.42+.35;W.stamm(this.p.x+Math.sin(this.yaw)*vor*.6,this.p.z+Math.cos(this.yaw)*vor*.6,vor+rr,(x,z,r)=>{const ex=x-this.p.x,ez=z-this.p.z,l=Math.hypot(ex,ez)+.01,f=(ex*Math.sin(this.yaw)+ez*Math.cos(this.yaw))/l;if(f<.1)return;const q=ex*Math.cos(this.yaw)-ez*Math.sin(this.yaw);if(Math.abs(q)<r+rr*1.3){const k=(1.6-l/(vor+rr))*1.1*(q>0?-1:1);ax+=Math.cos(this.yaw)*k;az+=-Math.sin(this.yaw)*k}});W.felsNah(this.p.x,this.p.z,8,q=>{if(q.r<.6)return;const ex=q.x-this.p.x,ez=q.z-this.p.z,l=Math.hypot(ex,ez)+.01;if(l<q.r+rr+vor*.7){const s=ex*Math.cos(this.yaw)-ez*Math.sin(this.yaw);const k=1.2*(s>0?-1:1);ax+=Math.cos(this.yaw)*k;az+=-Math.sin(this.yaw)*k}});
   for(const b of S.tiere){if(b===this||b.tot)continue;const ex=this.p.x-b.p.x,ez=this.p.z-b.p.z,l=Math.hypot(ex,ez),R=(T_.A.gr+b.T.A.gr)*.75;if(l<R&&l>.01){ax+=ex/l*(1-l/R)*1.8;az+=ez/l*(1-l/R)*1.8}}
   // Um Zelte und Gestelle macht nur einen Bogen, wer nicht gerade jemanden angeht; Angreifer gleiten unten daran entlang, sonst waere man neben einem Zelt sicher.
   // In den grossen Jagden laufen Tiere hindurch wie in V4: der Bogen machte die Woelfe am Lagerfeuer deutlich harmloser
   if(offen&&!JAGT.test(this.zu))for(const q of this.umher(dt)){const ex=this.p.x-q[0],ez=this.p.z-q[1],R=q[2]+rr+1.6+this.v*.35;if(Math.abs(ex)>R||Math.abs(ez)>R)continue;const l=Math.hypot(ex,ez)+.01;if(l<R){const k=(1-l/R)*2.4;ax+=ex/l*k;az+=ez/l*k}}
   for(const q of S.meidet){const ex=this.p.x-q[0],ez=this.p.z-q[1],l=Math.hypot(ex,ez)+.01;if(l<q[2]&&!(this.feindT>0)){const k=(1-l/q[2])*3+.5;ax+=ex/l*k;az+=ez/l*k}}
   // Am Rand der Welt biegt jedes Tier ab, sonst laege Beute, wo der Spieler nicht hinkommt. In den grossen Jagden erst dort, wo auch er nicht weiterkann: davor ist alles wie in V4
   const rand=offen?850:880,am=!drinnen(this.p)&&!W.drin(this.p.x,this.p.z,rand);if(am){if(Math.abs(this.p.x)>rand&&ax*Math.sign(this.p.x)>-.7)ax=-.7*Math.sign(this.p.x);if(Math.abs(this.p.z)>rand&&az*Math.sign(this.p.z)>-.7)az=-.7*Math.sign(this.p.z)}
   const px=this.p.x+ax*vor,pz=this.p.z+az*vor;const h1=W.hw(px,pz);const tief=w.nass?-40:-.45*T_.A.gr;if(h1<tief||W.normale(px,pz,this._n??=new V).y<.70||!am&&!W.drin(px,pz,870)){this.stau=(this.stau||0)+dt;const a=this.yaw+this.seite*1.2;ax=Math.sin(a);az=Math.cos(a);if(this.stau>1.5){this.ziel=null;this.neuZiel=1;this.stau=0;this.seite*=-1}}this.zyy=Math.atan2(ax,az)}else this.zyy=this.zy;
  const dy=dw(this.yaw,this.zyy),dr=w.dreh*(vz>5?1:.8);const da=kl(dy*3,-dr,dr);this.dreh=(this.dreh||0)+(da-(this.dreh||0))*(1-Math.exp(-dt*6));if(this.v>.1||Math.abs(dy)>.25||this.vz>0)this.yaw+=this.dreh*dt*(this.v<.3&&this.vz<.1?.45:1);vz*=1-.45*kl(Math.abs(dy)-.5,0,1);if(this.ben>0){this.ben-=dt;vz*=.10;this.T.schwach=.6*kl(this.ben/.7,0,1)}const be=vz>this.v?w.anlauf:6;this.v+=kl(vz-this.v,-be*dt,be*dt);
  const nx=this.p.x+Math.sin(this.yaw)*this.v*dt,nz=this.p.z+Math.cos(this.yaw)*this.v*dt;this.p.x=nx;this.p.z=nz;W.stamm(nx,nz,2.5,(x,z,r)=>{const ex=nx-x,ez=nz-z,l=Math.hypot(ex,ez),R=r+T_.A.gr*.17;if(l<R&&l>.01){this.p.x=x+ex/l*R;this.p.z=z+ez/l*R}});if(offen)for(const q of this.umher(0)){const ex=this.p.x-q[0],ez=this.p.z-q[1],R=q[2]+T_.A.gr*.17;if(Math.abs(ex)<R&&Math.abs(ez)<R){const l=Math.hypot(ex,ez);if(l<R&&l>.01){this.p.x=q[0]+ex/l*R;this.p.z=q[1]+ez/l*R}}}
  if(!offen&&!drinnen(this.p))W.halte(this.p,881);
  if(this.feind&&!this.tot){const F=this.feind,ex=this.p.x-F.p.x,ez=this.p.z-F.p.z,l=Math.hypot(ex,ez),R=T_.A.gr*this.gr*.62+.25;if(l<R&&l>.01&&this.zu!=='sprung'){this.p.x=F.p.x+ex/l*R;this.p.z=F.p.z+ez/l*R}}
  const h=W.hoehe(this.p.x,this.p.z);/* Abbild einer Robbe: Eis, Schollen und Wasser (robben.js) */if(w.flosser&&S.flosser)S.flosser(this,dt);else{const hs=Math.max(h,W.pegelAn(this.p.x,this.p.z)-.5*T_.A.gr),dh=hs-(this.hs5??hs);/* Steigen und Fallen mitnehmen: sonst haengt der Koerper im schnellen Lauf am Hang bis zu .6 m hinter dem Boden her */this.hs5=hs;if(dt>1e-4)this.vy5=Math.abs(dh)>dt*20+.05?0:(this.vy5||0)+(dh/dt-(this.vy5||0))*(1-Math.exp(-dt*7));this.p.y+=this.vy5*dt;this.p.y+=(hs-this.p.y)*(1-Math.exp(-dt*12));const n=W.normale(this.p.x,this.p.z,this._n??=new V);const vorw=-(n.x*Math.sin(this.yaw)+n.z*Math.cos(this.yaw)),qu=-(n.x*Math.cos(this.yaw)-n.z*Math.sin(this.yaw));this.np=(this.np||0)+(-Math.atan(vorw/n.y)*.75-(this.np||0))*(1-Math.exp(-dt*6));this.nr=(this.nr||0)+(Math.atan(qu/n.y)*.35-(this.nr||0))*(1-Math.exp(-dt*6));let nk=this.np;if(w.lauert){const im=this.zu==='sprung'&&this.zt<FLUG&&!this.tot,u=this.zt/FLUG;T_.duck=nahe(T_.duck||0,this.tot||im?0:this.zu==='ducken'?1:this.zu==='schleichen'?.62:0,dt*3.4);T_.satz=im?Math.min(1,this.zt/.07,(FLUG-this.zt)/.05):0;T_.satzU=u;if(im){this.p.y=Math.max(h,W.pegelAn(this.p.x,this.p.z)-.5*T_.A.gr)+bogen(this.zt,this.v);nk-=.42*(1-2*u)}}T_.g.rotation.set(nk,this.yaw,this.nr-this.dreh*this.v*.010,'YXZ')}
  T_.v=this.v/this.gr;o.kurve=kl(this.dreh*.35,-.6,.6);if(dc<130||(S.bild%3===0))T_.animiere(dc<130?dt:dt*3,W,o);this.lod(dc);
  // Spuren, Staub, Huftritte
  this.spur+=this.v*dt;const sl=T_.A.gr*(.75+.06*this.v);if(this.spur>sl&&!w.flosser){this.spur=0;this.li=!this.li;const q=(this.li?1:-1)*T_.A.gr*.10;if(dc<260)S.Sp.neu(w.spur,this.p.x+Math.cos(this.yaw)*q,this.p.z-Math.sin(this.yaw)*q,this.yaw,w.spurG[0]+w.spurG[1]*T_.A.gr,this);if(this.v>5&&dc<70){U.uSchnee.value>.4?S.P.schnee(this.p.x,this.p.y,this.p.z,.5*T_.A.gr*.7):S.P.staub(this.p.x,this.p.y,this.p.z,.45*T_.A.gr*.7)}if(dc<60&&!this.geritten)S.ton?.huf(this.art,this.p,this.v,W.maske(this.p.x,this.p.z,0)>.4&&U.uSchnee.value<.3);/* beim Reiten klingt jeder Huf einzeln, siehe pferd.js */if(h<(W.pegel||0))W.ring(this.p.x,this.p.z,1);if(w.schwer&&this.v>4&&dc<25)J.schuettel=Math.max(J.schuettel,.45*(1-dc/25))}
  if(dc<150&&!this.tot&&w.augen)this.augen(dc,dt);
  if(S.kalt&&dc<35){this.at=(this.at||0)-dt;if(this.at<=0){this.at=zf(1.4,2.6)-Math.min(1,this.v*.1);this.hauch(dt)}}}
 // sichtbarer Atem in der Kaelte
 // aus der Schnauze, dorthin, wohin sie gerade zeigt: Mit gesenktem Kopf stand er sonst neben den Augen
 hauch(dt=0){const[m,d]=this.schnauze(dt);d.y-=.12;this.S.P.atem(m,d,this.T.A.gr*.6,{x:Math.sin(this.yaw)*this.v,z:Math.cos(this.yaw)*this.v})}
 // Ende der Schnauze und ihre Richtung in der Welt, so wie der Kopf in diesem Bild steht. dt: So weit zieht die Wolke noch im selben Bild mit, darum beginnt sie um dieses Stueck dahinter
 schnauze(dt=0){const T_=this.T,k=T_.k0.kopf,M=frisch(T_.B.kopf,_m5),d=k.b.clone().sub(k.a),m=d.clone().multiplyScalar(.95).applyMatrix4(M);m.x-=Math.sin(this.yaw)*this.v*.9*dt;m.z-=Math.cos(this.yaw)*this.v*.9*dt;return[m,d.transformDirection(M)]}
 // Nachts leuchten die Augen von Wolf und Loewe, wenn sie herschauen (heller nahe an Feuer und Fackel). Der Punkt lebt genau ein Bild, sonst zieht der Kopf ihm davon
 augen(dc,dt){const S=this.S,nk=1-ss(U.uSonneF.value.g,.30,1.2);if(nk<.03)return;this.lid=(this.lid??Math.random()*5)-dt;if(this.lid<0){if(this.lid<-.12)this.lid=zf(2,6);return}const k=this.T.sk,b=k.bones[5],M=_m4.multiplyMatrices(b.matrixWorld,k.boneInverses[5]),[x,y,z]=this.T.auge?[this.T.auge.x,this.T.auge.y,this.T.auge.z]:this.w.augen.map(q=>q*this.T.A.s),c=S.K.C.position;/* wo der Kopf jetzt steht: Er hat sich seit der letzten Rechnung noch gedreht. Am Gerippe selbst bleibt alles, wie es ist, und der Zufall wird gleich oft gefragt (wie_v4) */const F=frisch(b,_m5).multiply(k.boneInverses[5]),tag=1-ss(U.uSH.value[0].y*U.uHell.value,3,9);/* uHell: In der Hoehle bleibt der Himmel von draussen gemerkt, leuchtet aber nicht herein. Ohne das erlosch der Widerschein dort bei Tag */if(this.zahm)M.copy(F);const licht=nk*tag*(.30+(S.fackel?1.1*Math.exp(-dc/16):0)+1.5*Math.exp(-S.feuerAb(c)/24-S.feuerAb(this.p)/80));for(const s of[-1,1]){_e1.set(x*s,y,z).applyMatrix4(M);_e2.set(x*s*2.2,y,z+.1).applyMatrix4(M).sub(_e1).normalize();const l=_e3.copy(c).sub(_e1).length()||1,f=ss(_e2.dot(_e3)/l,.45,.9);if(f<.02)continue;_e1.set(x*s,y,z).applyMatrix4(F);_e3.copy(c).sub(_e1);_e1.addScaledVector(_e3,Math.min(.32,l*.06)/l);const h=f*licht*(this.zahm?.06+.94*ss(l,1.6,4.5):1)/* der eigene Wolf dicht vor einem: nur ein Schimmer im Auge */;S.P.neu({art:1,x:_e1.x,y:_e1.y,z:_e1.z,s0:Math.max(this.zahm?.011*this.gr:Math.min(.016,.006+.012*this.T.A.gr)/* kleine Tiere, kleine Augen */,dc*.0032),l:dt*1.5,a:tag>.03?1:0/* nicht am Tag unter Wolken */,ein:.001,c:[6*h,7.5*h,2.6*h]})}}
 lod(d){const g=this.T.A.gr,G=[4+g*2.6,13+g*4,36+g*12],n=d<G[0]?0:d<G[1]?1:d<G[2]?2:3;this.T.setzeLod(n);if(n&&d<G[n-1]*1.3+2)this.S?.Vl?.merke(this.T,n-1);this.T.g.visible=d<650}
 // ---- Verhalten ----
 // Ruhelaute nur fuer Arten, die welche haben (sonst wuerde ein zusaetzlicher Zufallswert die alten Arten veraendern)
 // Brunft (unwetter.js brunft): zwei Hirsche gehen aufeinander zu, roehren, rennen an und schieben Geweih an Geweih. H.br={a,b,x,z,w,f,t,n,k}
 ringe(dt){
  const S=this.S,H=this.herde,R=H.br,o=this.o,erst=this===R?.a,G=erst?R.b:R?.a;
  if(!R||G.tot||G.weg||this.wund||G.wund||H.panik>0||!/grasen|wandern|schauen/.test(G.zu)||(this.d??99)<8){if(R){R.a.brunft=R.b.brunft=0;H.br=null}this.brunft=0;return false}
  const s=erst?1:-1,gr=this.T.A.gr,K=gr*BRUNFT,sx=Math.sin(R.w)*s,sz=Math.cos(R.w)*s,e=Math.hypot(G.p.x-this.p.x,G.p.z-this.p.z),weiter=f=>{R.f=f;R.t=0;R.a.br1=R.b.br1=0};
  if(erst)R.t+=dt;this.setz('schauen');o.fressen=0;o.blick=null;this.ziel=null;this.vz=0;this.zy=Math.atan2(G.p.x-this.p.x,G.p.z-this.p.z);
  if(R.f===0){const x=R.x+sx*gr*3.4,z=R.z+sz*gr*3.4,q=Math.hypot(x-this.p.x,z-this.p.z);if(q>1.4&&!this.br1){this.setz('wandern');this.ziel=new V(x,0,z);this.vz=this.w.v[q>9?1:0]*(q>9?.7:1.2)}else this.br1=1;if(R.a.br1&&R.b.br1)weiter(1);else if(R.t>16){R.a.brunft=R.b.brunft=0;H.br=null}}
  else if(R.f===1){// roehren, einer nach dem andern
   const j=erst?R.t:R.t-1.7;if(j>0&&j<1.5){o.blick=new V(sx*-1,.42,sz*-1);this.T.maul=Math.sin(Math.min(1,j/1.3)*Math.PI)*.8;if(!this.br1){this.br1=1;S.ton?.tier(this.art,'droh',this.p)}}if(R.t>3.6)weiter(2)}
  else if(R.f===2){o.droh=1;o.fressen=.25;this.vz=this.w.v[1]*.95;if(e<K+.35)this.stossen(R,G,1);if(e<K+.35)weiter(3);else if(R.t>7)weiter(4)}
  else if(R.f===3){// Geweih an Geweih: die Mitte wandert, beide schieben
   o.droh=1;o.fressen=.42;if(erst){R.kz=(R.kz||0)-dt;if(R.kz<0){R.kz=zf(.7,1.6);R.kv=zf(-1,1)*.75;this.stossen(R,G,.45)}R.k=kl((R.k||0)+R.kv*dt,-2.2,2.2)}
   const mx=(this.p.x+G.p.x)/2,mz=(this.p.z+G.p.z)/2,cx=R.x+Math.sin(R.w)*R.k,cz=R.z+Math.cos(R.w)*R.k,f=1-Math.exp(-dt*4);if(erst&&R.t<dt*1.5){R.x=mx-Math.sin(R.w)*R.k;R.z=mz-Math.cos(R.w)*R.k}
   this.p.x+=(cx+sx*K/2-this.p.x)*f;this.p.z+=(cz+sz*K/2-this.p.z)*f;this.v=-s*(R.kv||0)*.9;this.vz=this.v;
   if(erst&&R.t>(R.d??=zf(4,8))){R.d=undefined;R.n++;weiter(R.n<(R.m??=2+(Math.random()*2|0))?4:5)}}
  else if(R.f===4){this.vz=-1.5;if(R.t>2.3)weiter(R.n&&Math.random()<.4?1:2)}
  else{// der Unterlegene trabt davon, der andere roehrt ihm nach
   if(erst){if(R.t<.1)S.ton?.tier(this.art,'droh',this.p);o.blick=this.blickzu(G.p);if(R.t>6){R.a.brunft=R.b.brunft=0;H.br=null}}
   else{this.setz('wandern');this.ziel=new V(this.p.x+sx*20,0,this.p.z+sz*20);this.vz=this.w.v[1]*.8}}
  return true}
 stossen(R,G,k){const S=this.S,m=new V((this.p.x+G.p.x)/2,this.p.y+this.T.A.gr*.75,(this.p.z+G.p.z)/2);S.ton?.spiel('treffer_knochen',.55+.6*k,m,.8+Math.random()*.25);S.ton?.spiel('treffer_holz',.5+.5*k,m,1.1+Math.random()*.3);for(const w of[this,G])w.T.ruck(new V(-Math.sin(w.yaw),0,-Math.cos(w.yaw)),.10+.3*k,true);if(k>.8&&(this.d??99)<90)S.P.staub(m.x,this.p.y,m.z,1.1)}
 // Jungtier: bleibt bei der Mutter, holt sie ein und tollt ab und zu im Kreis um sie herum
 beiMutter(dt){
  const o=this.o,H=this.herde,weit=x=>Math.hypot(x.p.x-this.p.x,x.p.z-this.p.z);let M=this.mutter;
  if(!M||M.tot||M.weg){M=null;for(const x of H.L)if(!x.tot&&!x.weg&&!x.jung&&(!M||weit(x)<weit(M)))M=x;this.mutter=M;if(!M)return false}
  const e=weit(M),nah=1.8+this.T.A.gr*1.4,lauf=v=>{if(this.zu!=='wandern')this.setz('wandern');o.fressen=0;o.blick=null;this.vz=v;return true};
  this.tollT=(this.tollT??zf(6,25))-dt;
  if(this.tollT<0){if(this.tollT<-5.5||M.v>2||e>nah*3.5)this.tollT=zf(18,50);else{const a=Math.atan2(this.p.x-M.p.x,this.p.z-M.p.z)+.7*this.seite,r=nah*1.45;this.ziel=new V(M.p.x+Math.sin(a)*r,0,M.p.z+Math.cos(a)*r);return lauf(this.w.v[1]*1.1)}}
  if(e>nah*1.7||this.holt&&e>nah){this.holt=1;this.ziel=new V(M.p.x,0,M.p.z);return lauf(e>13?this.w.v[1]:this.w.v[0]*1.3)}
  this.holt=0;if(this.zu==='wandern')this.setz('grasen');return false}
 weide(dt){const o=this.o,H=this.herde,st=H.streift;if(H.zug){H.zug.folge(this,dt);return}if(this.brunft&&this.ringe(dt))return;if(this.jung&&this.beiMutter(dt))return;if((this.d??99)<90&&this.S.ton?.hat(this.art+'_ruhe')&&Math.random()<dt*.05/H.L.length)this.S.ton.tier(this.art,this.w.leit&&Math.random()<.25?'wiehern':'ruhe',this.p);if(this.zu==='grasen'){if(this.tr&&this.trinke(dt,o))return;this.vz=0;this.ziel=null;o.fressen=this.w.frisst||0;o.blick=null;if(this.zt>this.kt){this.kt=st?zf(.8,3):zf(5,14);const r=Math.random();if(!st&&Math.random()<.14&&this.ufer())return;if(r<(st?.8:.45)){this.setz('wandern');const a=Math.random()*6.28,q=zf(4,13);this.ziel=new V(H.m.x+Math.sin(a)*q*H.weit,0,H.m.z+Math.cos(a)*q*H.weit)}else if(r<.75)this.setz('schauen');else this.zt=0}}
  else if(this.zu==='wandern'){o.fressen=0;o.blick=null;this.vz=st?this.w.v[1]*.75:this.w.v[0]*(H.zieht?1.15:1);if(!this.ziel||Math.hypot(this.ziel.x-this.p.x,this.ziel.z-this.p.z)<2||this.zt>(this.tr?55:14)||this.neuZiel){this.neuZiel=0;this.setz('grasen');this.kt=st?zf(.5,2.5):zf(4,12)}}
  else if(this.zu==='schauen'){o.fressen=0;this.vz=0;this.ziel=null;o.blick=null;if(this.zt>3){this.setz('grasen');this.kt=zf(5,12)}}else{this.setz('grasen')}}
 // Trinken (V20): ein grasendes Tier geht ab und zu ans nahe Wasser, tritt mit dem Maul ueber den Spiegel und saeuft. Fuer alle anderen Regeln grast es dabei
 ufer(){const W=this.S.W,p=this.p;if(!this.w.frisst||this.w.flosser||this.jung||this.herde.verhalten||(this.S.Uhr?.schnee||0)>.5||drinnen(p))return false;let best=null,bw=1e9;const a0=Math.random()*6.28;
  for(let i=0;i<14;i++){const a=a0+i*.4488,s=Math.sin(a),c=Math.cos(a);for(let q=3;q<36;q+=3){if(W.hw(p.x+s*q,p.z+c*q)>-.05)continue;if(W.meer?.(p.x+s*q,p.z+c*q)>0)break;let u=q-3;while(u<q&&W.hw(p.x+s*u,p.z+c*u)>.03)u+=.25;const x=p.x+s*u,z=p.z+c*u;if(u<bw&&W.hw(x+s*1.2,z+c*1.2)<-.06&&W.normale(x-s,z-c).y>.9&&W.hw(x-s*3.5,z-c*3.5)<.5+.35*this.T.A.gr&&!this.herde.L.some(b=>b!==this&&!b.tot&&Math.hypot((b.tr||b.p).x-x,(b.tr||b.p).z-z)<.7+1.5*this.T.A.gr)){bw=u;best=[x,z,a]}break}}
  if(!best)return false;const r=1.5*this.T.A.gr*this.gr+1.2;this.tr={x:best[0],z:best[1],a:best[2],t:zf(8,16),w:0};this.setz('wandern');this.ziel=new V(best[0]-Math.sin(best[2])*r,0,best[1]-Math.cos(best[2])*r);return true}
 trinke(dt,o){const t=this.tr,T_=this.T,W=this.S.W;t.w+=dt;if(t.w>45||Math.hypot(t.x-this.p.x,t.z-this.p.z)>3+2.6*T_.A.gr){this.tr=null;return false}
  this.ziel=null;this.zy=t.a;o.blick=null;o.fressen=1;/* mit gesenktem Kopf vortreten, bis das Maul ueber dem Wasser ist */const nass=T_.maulN>.5&&W.hw(T_.maulX,T_.maulZ)<-.03&&T_.maulY<(W.pegel||0)+.09,tief=W.hw(this.p.x+Math.sin(t.a)*T_.A.gr*.4,this.p.z+Math.cos(t.a)*T_.A.gr*.4)<-.34*T_.A.gr;
  this.vz=!nass&&!tief&&Math.abs(dw(this.yaw,t.a))<.5?.19/* langsam, und unter .2 dreht das Tier nicht vor dem Wasser ab */:0;if(nass||tief)t.t-=dt;if(t.t<0){this.tr=null;this.setz('wandern');const H=this.herde;this.ziel=new V(H.m.x+zf(-6,6),0,H.m.z+zf(-6,6))}return true}
 fliehe(dt,von,v=this.w.v[2]){const o=this.o,H0=this.herde;if(H0.von){if((this.d??99)<17){H0.von=null;H0.fa=undefined}else von=H0.von}o.fressen=0;o.blick=null;this.vz=v;const H=this.herde;if(!this.fl||H.fa===undefined||this.zt<.05||this.neuZiel){this.neuZiel=0;const a=Math.atan2(this.p.x-von.x,this.p.z-von.z)*1;H.fa=H.fa!==undefined&&Math.abs(dw(H.fa,a))<1.1?H.fa:a+zf(-.4,.4)*(H.von?.25:1);if(this.w.nass)H.fa=insWasser(this,a);this.fl=1}const q=this.zt*.0;const a=H.fa+Math.sin(this.S.zeit*.35+H.id)*.35;this.ziel=new V(this.p.x+Math.sin(a)*30+(H.mitte.x-this.p.x)*.35,0,this.p.z+Math.cos(a)*30+(H.mitte.z-this.p.z)*.35)}
 beute(dt,d){const o=this.o,J=this.F;if(this.w.leit&&this.leite(dt,d))return;
  if(this.zu==='flucht'){const fl=this.w.flucht;this.fliehe(dt,J.p,this.w.v[2]*(this.zt>fl[0]?fl[1]:1));const lang=fl[this.wund?3:2];if(this.zt>lang&&d>70||this.zt>34){this.fl=0;this.herde.fa=undefined;this.alarm=.3;this.herde.m.copy(this.p);this.setz('schauen')}return}
  if(this.alarm>(this.w.scheu||1)||this.herde.panik>0){this.setz('flucht');this.herde.panik=Math.max(this.herde.panik,1.2);this.S.ton?.tier(this.art,'alarm',this.p);return}
  if(this.alarm>.32){this.setz('wachsam');o.fressen=0;this.vz=0;this.ziel=null;o.blick=this.blickzu(J.p);if(Math.abs(dw(this.yaw,Math.atan2(J.p.x-this.p.x,J.p.z-this.p.z)))>1.5)this.zy=Math.atan2(J.p.x-this.p.x,J.p.z-this.p.z);return}
  if(this.zu==='wachsam')this.setz('grasen');this.weide(dt)}
 wehrhaft(dt,d){const o=this.o,J=this.F,w=this.w,el=w.ruessel;
  if(this.zu==='flucht'){this.fliehe(dt,J.p,this.w.v[2]*(this.zt>9?.6:.95));const sd=w.stellt&&this.wund&&!(this.brennt>0);if(sd&&this.zt>6&&d>32||this.zt>14&&d>60||this.zt>28){this.fl=0;this.herde.fa=undefined;this.alarm=.35;this.herde.m.copy(this.p);if(sd)this.deck=1;this.setz('schauen')}return}
  if(this.zu==='drohen'){this.vz=0;this.ziel=null;this.zy=Math.atan2(J.p.x-this.p.x,J.p.z-this.p.z);o.fressen=0;o.blick=this.blickzu(J.p);o.droh=1;o.ruessel=el?ss(this.zt,.2,1.0)*(1-ss(this.zt,2,2.6)):0;T_maul(this,el&&this.zt<2?.45:0);if(this.zt>.25&&!this.ruf){this.ruf=1;this.S.ton?.tier(this.art,'droh',this.p)}if(this.zt>w.droh.t){this.ruf=0;if(d<w.droh.weit&&(this.wund||d<22||this.alarm>1.1)){this.setz('angriff');this.stossT=0}else if(d>45&&this.alarm<.5)this.setz('schauen');else if(this.zt>5)this.setz(Math.random()<this.w.wut?'angriff':'flucht')}return}
  if(this.zu==='angriff'){o.fressen=0;o.droh=1;o.blick=d<9?this.blickzu(J.p,.8):null;this.vz=this.w.v[2];if(this.fern(1.9)&&!this.wund){this.heim();return}if(this.zt<.1||d>(w.festAb||7)){const jv=vel(J,this.S);this.ziel=new V(J.p.x+jv.x*.35,0,J.p.z+jv.z*.35)}else if(this.ziel&&!this.durch){this.durch=1;const a=Math.atan2(J.p.x-this.p.x,J.p.z-this.p.z);this.ziel=new V(this.p.x+Math.sin(a)*24,0,this.p.z+Math.cos(a)*24)}
   if(d<this.w.reich&&!this.stossT&&this.v>2){const f=Math.abs(dw(this.yaw,Math.atan2(J.p.x-this.p.x,J.p.z-this.p.z)));if(f<1.15){this.stossT=1;if(w.vogel)this.T.tritt=1;J.schaden(this.w.biss*(.6+.4*this.v/this.w.v[2]),this.art,this);this.stosse(J,w.stoss.k,w.stoss.y)}}
   if(this.licht&&d<w.feuer&&Math.random()<dt*1.2){this.durch=0;this.setz('flucht')}if(this.zt>1.5&&(this.durch&&d>15||this.neuZiel)||this.zt>11||J.leben<=0){this.neuZiel=0;this.durch=0;this.stossT=0;this.setz(J.leben<=0?'schauen':this.leben<this.max*.35&&!w.standhaft?'flucht':'drohen')}return}
  // verletzt und in Deckung: steht still, warnt einmal hoerbar, nimmt dann an. Ein neuer Treffer oder Panik in der Rotte beendet das
  if(this.deck){if(this.herde.panik>0||this.zt>240&&d>80)this.deck=0;
   else if(d<8&&J.leben>0){this.deck=0;this.durch=0;this.stossT=0;this.setz('angriff');return}
   else{if(d>25)this.warnt=0;else if(d<16&&!this.warnt){this.warnt=1;this.S.ton?.tier(this.art,'droh',this.p)}o.fressen=0;this.vz=0;this.ziel=null;o.blick=d<45?this.blickzu(J.p):null;if(d<30)this.zy=Math.atan2(J.p.x-this.p.x,J.p.z-this.p.z);if(this.zu!=='wachsam')this.setz('wachsam');return}}
  if(this.alarm>.95||this.herde.panik>0){const k=this.wund||d<24;if(w.standhaft||k&&Math.random()<this.w.wut||this===this.herde.L[0]&&Math.random()<this.w.wut*.7)this.setz('drohen');else{this.setz('flucht');this.S.ton?.tier(this.art,'alarm',this.p)}return}
  if(this.alarm>.32){this.setz('wachsam');o.fressen=0;this.vz=0;this.ziel=null;o.blick=this.blickzu(J.p);if(w.spuert&&!this.fern(1)){if(this.zt>1.2)this.nah(this.nase(J,d),w.v[0]);if(this.zt>1&&!this.ruf2){this.ruf2=1;this.S.ton?.tier(this.art,'ruhe',this.p)}}return}this.ruf2=0;if(this.zu==='wachsam')this.setz('grasen');this.weide(dt)}
 // ausserhalb des eigenen Reviers (k: Vielfaches des Umkreises)
 fern(k){const O=this.herde.ort,r=this.w.revier;return!!(O&&r)&&Math.hypot(this.p.x-O.x,this.p.z-O.z)>r*k}
 heim(){const H=this.herde;this.durch=0;this.stossT=0;this.alarm=.25;H.m.copy(H.ort);this.setz('wandern');this.ziel=H.ort.clone()}
 // Richtung nach dem Geruch: je weiter weg, desto ungenauer
 nase(J,d){const a=Math.atan2(J.p.x-this.p.x,J.p.z-this.p.z)+Math.sin(this.zt*.7+this.herde.id)*Math.min(.9,d/70);return new V(this.p.x+Math.sin(a)*8,0,this.p.z+Math.cos(a)*8)}
 // Herde mit Leitstute: sie ist die erste Lebende, warnt als Erste und gibt auf der Flucht Richtung und Tempo vor
 leite(dt,d){
  const H=this.herde,w=this.w,l=H.L.find(x=>!x.tot);
  if(l===this){
   if(this.zu==='wachsam'&&this.zt>.8&&!this.ruf){this.ruf=1;this.S.ton?.tier(this.art,'droh',this.p);for(const x of H.L)if(!x.tot)x.alarm=Math.max(x.alarm,.5)}
   if(this.zu!=='wachsam')this.ruf=0;
   return false}
  const weit=Math.hypot(l.p.x-this.p.x,l.p.z-this.p.z);
  if(this.zu==='flucht'){
   if(l.zu!=='flucht'){if(this.zt<1.5)return false;this.fl=0;this.alarm=.3;this.setz('schauen');return true}
   const n=H.L.indexOf(this),r=2.4+1.5*n,q=(n%2?1:-1)*(1.3+.45*(n%3)),s=Math.sin(l.yaw),c=Math.cos(l.yaw);
   const hx=l.p.x-s*r+c*q,hz=l.p.z-c*r-s*q,vor=(hx-this.p.x)*s+(hz-this.p.z)*c;
   this.ziel=new V(hx+s*14,0,hz+c*14);this.vz=Math.min(w.v[2]*1.06,l.vz*kl(1+vor*.05,.7,1.12));
   this.o.fressen=0;this.o.blick=null;return true}
  if(weit>20&&/grasen|schauen/.test(this.zu)){this.setz('wandern');this.ziel=l.p.clone()}
  return false}
 // Hoehlenbaer. Schlaeft (herde.schlaf) oder sucht Futter; stoert ihn jemand in seinem Revier, warnt er, richtet sich auf,
 // greift an, schlaegt mit der Tatze zu, weicht kurz und beginnt von vorn. Schwer verletzt trottet er zu herde.hoehle (sonst Herdenort).
 baer(dt,d){
  const o=this.o,J=this.F,H=this.herde,S=this.S,w=this.w,ton=(k)=>{if(k==='droh')this.T.tbis=this.T.t+2.2;/* Brusttrommeln, tier.js */S.ton?.tier(this.art,k,this.p)},zu=()=>Math.atan2(J.p.x-this.p.x,J.p.z-this.p.z);
  o.fressen=0;const tot=J.leben<=0,angst=this.licht&&d<w.feuer;
  if(this.pranke&&this.zu!=='schlag'){this.pranke.zielW=0;this.pranke=null}
  if(this.leben<this.max*.25&&this.zu!=='schlag'){
   const z=H.hoehle||H.ort,q=Math.hypot(z.x-this.p.x,z.z-this.p.z);
   if(q>3&&!(d<4&&this.zt>2.5)){this.setz('flucht');this.nah(new V(z.x,0,z.z),w.v[2]*.62);return}
   if(d>9||tot){this.setz('kauern');this.vz=0;this.ziel=null;this.ruhe=1;o.blick=d<30?this.blickzu(J.p):null;return}
   if(this.zu==='flucht'||this.zu==='kauern')this.setz('aufrecht')}
  if(this.zu==='schlafen'){
   this.vz=0;this.ziel=null;this.ruhe=1;o.blick=null;o.fressen=.45*ss(this.T.ruhe||0,.6,1);this.alarm=Math.max(0,this.alarm-dt*(d<9?0:.16));
   if(this.alarm>.62||this.wund||d<3.2&&S.J.laerm>.1){H.schlaf=0;this.setz('drohen');ton('droh')}return}
  if(this.zu==='drohen'){ // auf allen vieren, Kopf tief, Brummen
   this.vz=0;this.ziel=null;this.zy=zu();o.droh=1;o.blick=this.blickzu(J.p);T_maul(this,.2+.12*Math.sin(this.zt*5));
   if(this.zt>1.5||this.wund&&this.zt>.7){if(d<w.droh.weit)this.setz('aufrecht');else if(this.zt>4)this.setz('schauen')}return}
  if(this.zu==='aufrecht'){ // hoch auf die Hinterbeine
   this.vz=0;this.ziel=null;this.zy=zu();o.blick=this.blickzu(J.p);T_maul(this,this.zt>.45&&this.zt<2?.5:.1);
   this.auf=this.zt<w.droh.t-.45?1:0;if(this.zt>.4&&!this.ruf){this.ruf=1;ton('angriff')}
   if(this.zt>w.droh.t){this.ruf=0;
    if(tot||d>w.droh.weit*1.25&&!this.wund)this.setz('schauen');
    else if(angst){this.setz('weichen');this.kt=zf(1.5,3)}
    else{this.schein=!this.wund&&!this.gescheint&&d>7;this.gescheint=1;this.setz('angriff')}}return}
  if(this.zu==='angriff'){
   this.vz=w.v[2];o.droh=1;o.blick=this.blickzu(J.p,1);T_maul(this,.35);this.ziel=J.p.clone().addScaledVector(vel(J,S),Math.min(.5,d*.03));
   if(tot||this.fern(2)&&!this.wund){this.heim();return}
   if(this.schein&&d<5.5){this.schein=0;this.v*=.4;this.setz('aufrecht');return} // Scheinangriff
   if(angst&&Math.random()<dt*2.5){this.setz('aufrecht');return}
   if(d<w.reich+this.v*.12&&Math.abs(dw(this.yaw,zu()))<1){this.setz('schlag');this.hieb=0;this.rechts=Math.random()<.5;ton('angriff');return}
   if(this.zt>9){this.setz('weichen');this.kt=1.5}return}
  if(this.zu==='schlag'){ // Prankenhieb: ausholen .22 s, Treffer bei .34 s
   const b=this.pranke=this.T.b[this.rechts?1:0],s=this.rechts?-1:1,t=this.zt;
   this.vz=d>1.9?w.v[0]:0;if(d<2.6)this.v*=Math.exp(-dt*9);this.zy=zu();this.ziel=d>1.9?J.p.clone():null;this.auf=t<.62?.38:0;o.blick=this.blickzu(J.p,1);o.droh=1;T_maul(this,.45);
   const q=ss(t,.18,.42);b.hieb??=new V;b.hieb.set(s*(.42-.62*q),.16-.42*q,.34+.30*Math.sin(q*Math.PI));b.zielW=ss(t,0,.2)*(1-ss(t,.5,.8));
   if(t>.34&&!this.hieb){this.hieb=1;if(d<w.reich*1.15&&Math.abs(dw(this.yaw,zu()))<1.2){J.schaden(w.biss*zf(.85,1.1),this.art,this);this.stosse(J,w.stoss.k,w.stoss.y);J.lahm=Math.max(J.lahm||0,.5)}}
   if(t>.85){if(!tot&&d<w.reich*1.1&&!this.zwei&&Math.random()<.45){this.zwei=1;this.rechts=!this.rechts;b.zielW=0;this.zt=0;this.hieb=0}else{this.zwei=0;this.setz('weichen');this.kt=zf(.7,1.3)}}return}
  if(this.zu==='weichen'){
   const a=zu()+Math.PI+this.seite*.8;this.nah(new V(this.p.x+Math.sin(a)*7,0,this.p.z+Math.cos(a)*7),w.v[1]);o.blick=this.blickzu(J.p,1);
   if(this.zt>this.kt)this.setz(tot?'schauen':d<5?'angriff':'aufrecht');return}
  if(!tot&&(this.wund&&this.alarm>.5||this.alarm>.62&&(!this.fern(1.2)||d<12)&&d<w.droh.weit*1.4)){this.setz('drohen');ton('droh');return}
  if(this.alarm>.3&&!tot){this.setz('wachsam');this.vz=0;this.ziel=null;o.blick=this.blickzu(J.p);this.auf=d<45&&this.zt>1&&this.zt<3.5?.8:0;return} // stellt sich auf und wittert
  if(H.schlaf&&H.hoehle){const q=Math.hypot(H.hoehle.x-this.p.x,H.hoehle.z-this.p.z);if(q<2){this.setz('schlafen');return}this.setz('wandern');this.nah(new V(H.hoehle.x,0,H.hoehle.z),w.v[0]);return}
  if(H.schlaf){this.setz('schlafen');return}
  if(this.zu==='wachsam')this.setz('grasen');this.weide(dt)}
 wolf(dt,d){const o=this.o,J=this.F,H=this.herde;o.fressen=0;const angst=this.licht&&d<this.w.feuer;if(this.leben<this.max*.35||H.mut<.25){this.fliehe(dt,J.p);if(this.zu!=='flucht')this.setz('flucht');if(d>150)this.weg=1;return}
  if(H.jagd||this.alarm>.8){if(!H.jagd){H.jagd=1;this.S.ton?.tier(this.art,'heul',this.p)}
   if(this.zu==='sprung'){this.vz=this.w.v[2];this.ziel=J.p.clone();o.droh=1;T_maul(this,.4);if(angst&&Math.random()<dt*4){this.setz('kreisen');this.kt=zf(2,4);H.dran=null;return}if(d<this.w.reich&&this.zt>.15){J.schaden(this.w.biss,this.art,this);if(this.S.blutAn!==false&&!(J===this.S.J&&J.wehrte?.(this)))this.S.P.blut(J.auge().setY(J.p.y+1),{x:0,y:.2,z:0},.35);this.setz('weichen');this.kt=zf(1,1.8)+(this.offen>this.S.J.t?1.3:0);H.dran=null;H.pause=zf(.4,1.3)+(this.offen>this.S.J.t?.8:0)}else if(this.zt>5){this.setz('kreisen');H.dran=null}return}
   if(this.zu==='weichen'){this.vz=this.w.v[1]*1.4;const a=Math.atan2(this.p.x-J.p.x,this.p.z-J.p.z)+this.seite*.7;this.ziel=new V(this.p.x+Math.sin(a)*8,0,this.p.z+Math.cos(a)*8);if(this.zt>this.kt){this.setz('kreisen');this.kt=zf(1.5,4)}return}
   if(this.zu!=='kreisen'){this.setz('kreisen');this.kt=zf(2.5,6)}const n=H.L.filter(x=>!x.tot).indexOf(this);const R=angst?13:zf(8.6,8.9)+n*.9;const a=Math.atan2(this.p.x-J.p.x,this.p.z-J.p.z)+this.seite*(d<20?.55:.2);this.ziel=new V(J.p.x+Math.sin(a)*R,0,J.p.z+Math.cos(a)*R);this.vz=d>26?this.w.v[2]*.85:d>13?this.w.v[1]*1.5:this.w.v[1]*(angst&&d<9?1.8:.8);o.blick=this.blickzu(J.p,1);o.droh=d<14?.8:.2;T_maul(this,d<12?.12:0);if(Math.random()<dt*.35&&d<16)this.S.ton?.tier(this.art,'knurr',this.p);if(this.zt>this.kt&&!H.dran&&H.pause<=0&&d<17&&!angst){H.dran=this;this.setz('sprung');this.S.ton?.tier(this.art,'knurr',this.p)}if(Math.random()<dt*.08)this.seite*=-1;return}
  if(this.alarm>.3){this.vz=0;this.ziel=null;o.blick=this.blickzu(J.p);return}this.weide(dt)}
 loewe(dt,d){const o=this.o,J=this.F;o.fressen=0;const angst=this.licht&&d<this.w.feuer;
  if(this.leben<this.max*.18){this.fliehe(dt,J.p,this.w.v[2]*.7);if(this.zu!=='flucht')this.setz('flucht');return}
  if(this.zu==='sprung'){this.vz=this.w.v[2];this.ziel=J.p.clone().addScaledVector(vel(J,this.S),.25);o.droh=1;T_maul(this,.55);if(d<this.w.reich&&this.zt>.2){J.schaden(this.w.biss,this.art,this);this.stosse(J,6);J.lahm=.6;this.setz('weichen');this.kt=zf(2,3.5)}else if(this.zt>6||angst&&Math.random()<dt*3){this.setz('weichen');this.kt=2}return}
  if(this.zu==='weichen'){this.vz=this.w.v[1]*1.6;const a=Math.atan2(this.p.x-J.p.x,this.p.z-J.p.z)+this.seite*.6;this.ziel=new V(this.p.x+Math.sin(a)*12,0,this.p.z+Math.cos(a)*12);if(this.zt>this.kt){this.setz('schleichen');this.kt=zf(2,5)}return}
  if(this.alarm>.55||this.zu==='schleichen'||this.wund){if(this.zu!=='schleichen'){this.setz('schleichen');this.kt=zf(4,8);this.S.ton?.tier('loewe','droh',this.p)}const a=Math.atan2(this.p.x-J.p.x,this.p.z-J.p.z)+this.seite*(d<28?.8:.12),R=d>30?16:Math.max(11,d-.6);this.ziel=new V(J.p.x+Math.sin(a)*R,0,J.p.z+Math.cos(a)*R);this.vz=d>45?this.w.v[1]*1.3:this.w.v[0]*1.5;o.blick=this.blickzu(J.p,1);o.droh=.55;const weg=Math.abs(dw(J===this.S.J?J.yaw+Math.PI:J.yaw,Math.atan2(this.p.x-J.p.x,this.p.z-J.p.z)));if((this.zt>this.kt&&d<30||weg>1.7&&d<24&&this.zt>1.2)&&!angst){this.setz('sprung');this.S.ton?.tier('loewe','angriff',this.p)}return}
  if(this.alarm>.25){this.vz=0;o.blick=this.blickzu(J.p);return}this.weide(dt)}
}
function T_maul(w,m){w.T.maul=m}
const nahe=(a,b,s)=>a<b?Math.min(b,a+s):Math.max(b,a-s);
// Geschwindigkeit eines Ziels als Vektor (Huellen fuehren nur das Tempo)
const _vel=new V,vel=(F,S)=>F===S.J?F.v:_vel.set(Math.sin(F.yaw)*F.v,0,Math.cos(F.yaw)*F.v);
let hid=0;const _m4=new T.Matrix4,_m5=new T.Matrix4,_m6=new T.Matrix4,frisch=(b,m)=>{m.compose(b.position,b.quaternion,b.scale);for(let p=b.parent;p;p=p.parent)m.premultiply(_m6.compose(p.position,p.quaternion,p.scale));return m},_e1=new V,_e2=new V,_e3=new V;
// Zahmes Tier: Koerper, Wege, Treffer und Sturz wie bei Wesen, aber ohne Sinne und eigenen Willen. Steht in S.gefolge, nicht in S.tiere.
//  const h=new Zahm(S,'wolf',x,z,yaw,{gr:.55,jung:1});   gr Groesse, jung 1: Welpenform (grosser Kopf und Pfoten)
//  h.tu=(dt,h)=>{h.nah(ziel,tempo);h.o.blick=...;h.liegt=0|1;h.sitzt=0|1}   einmal je Bild; ohne nah() bleibt es stehen
//  h.geh(x,z,tempo,halt,durch)  wie nah(), findet aber um Zelte, Felsen und Staemme herum; true, sobald es naeher als halt ist.
//                         Bremst rechtzeitig ab, mit durch=1 laeuft es in vollem Tempo durch den Punkt
//  h.wasser=1             darf schwimmen (sonst bleibt es am Ufer); h.nass: es schwimmt gerade
//  h.kind=1               nie ein Ziel, keine Wunden (Welpe); h.beiNieder=h=>{…}: statt zu sterben faellt es hin und ruft das
//  h.beisst(w): Biss auf eine Huelle oder ein Wesen in Reichweite; h.waechst(gr,jung); h.fort(): aus der Welt nehmen
export class Zahm extends Wesen{
 constructor(S,art,x,z,yaw=0,{gr=1,jung=0}={}){
  const H=new Herde(S,art,0,x,z);super(S,art,x,z,yaw,H);
  this.zahm=1;this.verhalten='zahmes';this.liegt=this.sitzt=0;this.waechst(gr,jung);S.gefolge.push(this);
  // Wesen.schritt sieht die Welt durch diese Brille: tiefes Wasser traegt, fremde Lager stossen nicht ab. Wilde Tiere behalten ihre Welt
  const h=this,W=S.W,B=Object.create(W);
  B.hoehe=(x,z)=>Math.max(W.hoehe(x,z),W.pegelAn(x,z)-h.tief);
  // Drinnen kein Blick voraus: in engen Gaengen saehe Wesen.schritt immer Fels und boege ab. geh() plant, halte() haelt es von der Wand
  const voraus=(x,z)=>drinnen({x,z})&&Math.hypot(x-h.p.x,z-h.p.z)>.5;
  B.drin=(x,z,r)=>voraus(x,z)||W.drin(x,z,r);
  B.normale=(x,z,o=new V)=>voraus(x,z)?o.set(0,1,0):W.hw(x,z)<-h.tief-.03?o.set(0,h.wasser||h.nass?1:.5,0):W.normale(x,z,o);
  B.ring=(...a)=>W.ring(...a);
  // Den weiten Bogen wilder Tiere um Zelte und Gestelle braucht es nicht: geh() plant selbst, an() haelt es draussen. Mit beidem kreiste es im Lager
  B.sperren=[];
  this.S=Object.create(S,{W:{value:B},meidet:{value:[]}});this.welt=W}
 // so tief liegt der Koerper beim Schwimmen
 get tief(){return this.T.A.gr*.44*this.T.g.scale.y}
 get partei(){return'clan'}
 // von den eigenen Augen aus, so wie der Kopf gerade steht: Ein Welpe sieht zwei Handbreit ueber dem Boden, im Liegen und Sitzen gilt wieder etwas anderes.
 // Die Richtung zur Seite bleibt die vom Leib aus, sonst kippte sie bei allem, was dicht vor der Schnauze liegt
 blickzu(p,h=1.5){const e=this.T.auge;if(!e)return super.blickzu(p,h);const k=this.T.sk,a=_e1.set(0,e.y,e.z).applyMatrix4(k.boneInverses[5]).applyMatrix4(k.bones[5].matrixWorld).sub(this.p),x=p.x-this.p.x,z=p.z-this.p.z,d=Math.hypot(x,z)||.01,y0=e.y*this.gr,gut=a.y>.03&&a.y<y0*1.5&&Math.hypot(a.x,a.z)<1.6*this.gr;
  const n=Math.max(.25*this.gr,d-(gut?Math.hypot(a.x,a.z):0))/d;return(this._b??=new V).set(x*n,p.y+h-this.p.y-(gut?a.y:y0),z*n).normalize()}
 // so gross wie das Tier und dorthin, wohin die Schnauze zeigt
 hauch(dt=0){const T_=this.T,[m,d]=this.schnauze(dt);const j=T_.welpe?.j||0,P=this.S.P;/* der Kleine: ein Hauch, der nach unten wegzieht und das Gesicht frei laesst */if(j){d.y-=1.5*j;m.y-=.012*j}P.atem(m.addScaledVector(d,.05*(1-.6*j)),d,T_.A.gr*.6*this.gr*(1-.35*j),{x:Math.sin(this.yaw)*this.v,z:Math.cos(this.yaw)*this.v});if(j)for(let i=1;i<4;i++)P.d[(P.i-i+P.d.length)%P.d.length].a*=1-.5*j}
 waechst(gr,jung=0){this.gr=gr;this.T.wuchs(gr,{kopf:1+.6*jung,schnauze:1-.2*jung,pfote:1+.25*jung,bein:1+.25*jung,rute:1-.4*jung,ohr:1})}
 sinne(){const p=this.S.J.p;this.d=Math.hypot(p.x-this.p.x,p.z-this.p.z);return 0}
 zahmes(dt){
  this.gr=this.T.g.scale.y;this.vz=0;this.ziel=null;this.o.fressen=0;this.o.blick=null;this.tu?.(dt,this);
  if(this.liegt||this.sitzt)this.vz=0;
  this.ruhe=this.liegt?1:0;this.T.sitz=nahe(this.T.sitz||0,this.sitzt&&!this.liegt?1:0,dt*2)}
 schritt(dt){
  const W=this.welt,p=this.p,x=p.x,z=p.z;
  if(this.nass)this.vzMax=1.9*Math.sqrt(this.gr)+.3;else this.vzMax=0;
  super.schritt(dt);if(this.tot)return;
  // im Wasser traegt es nur langsam
  if(this.vzMax&&this.v>this.vzMax)this.v+=(this.vzMax-this.v)*(1-Math.exp(-dt*5));
  if(drinnen(p))W.halte(p,undefined,.3+.25*this.gr);else this.an(p);
  const nass=W.hw(p.x,p.z)<-this.tief-.02?1:0;
  if(nass!==(this.nass||0)){this.nass=nass;if(nass){this.S.P.spritzer(p.x,0,p.z,.25+.5*this.gr);W.ring(p.x,p.z,1);this.S.ton?.spiel('platsch_klein',.6,p)}this.beiWasser?.(nass)}
  this.weg_=(this.weg_||0)+Math.hypot(p.x-x,p.z-z)}
 // nicht in Zelte und Gestelle; imBau: der eigene Bau (Sperren mit .bau) haelt es nicht auf
 an(p){const W=this.welt,rr=.10+.14*this.gr;for(const q of W.sperren||[]){if(q.pers||this.imBau&&q.bau)continue;const ex=p.x-q[0],ez=p.z-q[1],R=q[2]+rr;if(Math.abs(ex)>=R||Math.abs(ez)>=R)continue;const l=Math.hypot(ex,ez);if(l<R&&l>.01){const y=this.S.W.hoehe(p.x,p.z);p.x=q[0]+ex/l*R;p.z=q[1]+ez/l*R;p.y+=this.S.W.hoehe(p.x,p.z)-y}}}
 // ---- Wege ----
 // Ist der Weg von (x,z) in Richtung a auf w Meter frei? r: halbe Breite, tief: so tief darf das Wasser sein
 static frei(W,x,z,a,w,{r=.3,tief=.35,bau=0}={}){
  const s=Math.sin(a),c=Math.cos(a),im=(X,Z,R)=>{const ex=X-x,ez=Z-z,v=ex*s+ez*c;if(v<-R*.5||v>w+R)return false;const q=ex*c-ez*s,l=Math.hypot(ex,ez);/* wer schon zu nah steht, darf noch zur Seite und zurueck */return Math.abs(q)<R&&!(l<R&&v<l*.35)};
  let ok=true;const mx=x+s*w*.5,mz=z+c*w*.5;
  for(const q of W.sperren||[])if(!q.pers&&!(bau&&q.bau)&&im(q[0],q[1],q[2]+r)){ok=false;break}
  if(ok)W.stamm(mx,mz,w*.5+1,(X,Z,R)=>{if(ok&&im(X,Z,R+r))ok=false});
  if(ok)W.felsNah(mx,mz,w*.5+4,q=>{if(ok&&q.r>.5&&im(q.x,q.z,q.r*.76+r))ok=false});
  for(let e=1.2;ok&&e<=w+.01;e+=Math.max(1.2,w/4)){const X=x+s*e,Z=z+c*e;if(W.hw(X,Z)<-tief||W.normale(X,Z,_nf).y<.72||!W.drin(X,Z))ok=false}
  return ok}
 // Richtung nahe a, in der es w Meter weit frei ist; seite: diese Seite zuerst. null: rundum zu
 static ausweg(W,x,z,a,w,o={}){
  if(Zahm.frei(W,x,z,a,w,o))return a;const s=o.seite||1;
  for(const k of[.35,.7,1.05,1.45,1.9,2.4])for(const q of[s,-s])if(Zahm.frei(W,x,z,a+q*k,w*(k>1?.6:.85),o))return a+q*k;
  return null}
 // Zu einem Punkt gehen, einmal je Bild aus tu() rufen
 geh(x,z,v,halt=.6,durch){
  const p=this.p,W=this.welt,G=this.g_??={t:0,um:0,st:0,seite:1,wx:p.x,wz:p.z,w:null,wt:0,hn:0},S=this.S,t=S.zeit;
  const dt=Math.min(.1,Math.max(0,t-(G.zt??t)));G.zt=t;
  const e=Math.hypot(x-p.x,z-p.z);if(e<halt){G.st=0;G.hn=0;G.um=0;this.vz=0;return true}
  // durch das Tor der Palisade
  const tor=W.wall?.umweg(p.x,p.z,x,z,1);if(tor)[x,z]=tor;
  // im Lager auf dem Raster der Wege
  let X=x,Z=z;const wg=this.raster(x,z);
  if(wg&&e>1.6){if((G.wt-=dt)<=0||!G.w||Math.hypot(G.zx-x,G.zz-z)>1.2){G.wt=1.1;G.zx=x;G.zz=z;G.w=wg.suche(p.x,p.z,x,z);G.i=0}
   if(G.w){while(G.i<G.w.length-1&&Math.hypot(G.w[G.i][0]-p.x,G.w[G.i][1]-p.z)<.7+.16*this.v)G.i++;const q=G.w[G.i];if(q){X=q[0];Z=q[1]}}}
  else G.w=null;
  // in der Hoehle durch die Gaenge, um die Ecken (raum.weg gibt den naechsten Wegpunkt oder das Ziel selbst)
  const Rm=drinnen(p)?W.raumAn(p.x,p.z):null;if(Rm&&e>1.2){if((G.wt-=dt)<=0||Math.hypot(G.zx-x,G.zz-z)>.8){const b={x,z},q=Rm.weg({x:p.x,z:p.z},b,.2+.08*this.gr);G.wt=.25;G.zx=x;G.zz=z;G.eck=q===b?null:q}if(G.eck){X=G.eck.x;Z=G.eck.z}}
  const E=Math.hypot(X-p.x,Z-p.z);let a=Math.atan2(X-p.x,Z-p.z);
  // haengt es, geht es erst zur Seite
  G.st+=dt;if(G.st>.9){const g=Math.hypot(p.x-G.wx,p.z-G.wz);G.wx=p.x;G.wz=p.z;G.st=0;if(g<.22*Math.min(2,v)&&!this.liegt&&!this.sitzt){G.hn++;G.um=.7+.35*Math.min(4,G.hn);G.seite*=-1;G.w=null}else if(G.um<=0)G.hn=Math.max(0,G.hn-.5)}
  if(G.um>0){G.um-=dt;a+=G.seite*(1.1+.25*Math.min(4,G.hn));G.t=0}
  if((G.t-=dt)<=0){G.t=.2;const tief=this.wasser||this.nass?99:.35,b=Zahm.ausweg(W,p.x,p.z,a,Math.min(E,2+this.v*.7),{r:.16+.22*this.gr,tief,seite:G.seite,bau:this.imBau});
   G.ab=b===null?0:dw(a,b);if(G.ab)G.seite=Math.sign(G.ab)}
  // enge Kurve zu einem nahen Punkt: nur so schnell, wie der Wendekreis es zulaesst, sonst kreist es darum. Wegpunkte in Gaengen muss es nicht genau treffen
  const kv=Math.abs(dw(this.yaw,a));if(kv>.35)v=Math.min(v,Math.max(.4,.34*this.w.dreh*(drinnen(p)&&G.eck?E+2:E)/Math.sin(Math.min(kv,1.571))));
  a+=G.ab||0;const R=Math.min(E,3+this.v*.4);
  this.nah((this._z??=new V).set(p.x+Math.sin(a)*R,0,p.z+Math.cos(a)*R),durch?v:Math.min(v,.35+Math.sqrt(8*Math.max(0,e-halt))));return false}
 // Wegeraster des Lagers, in dem Start und Ziel liegen. h.wegeBau=l=>new LagerWege(…) liefert es fuer fremde Lager
 raster(x,z){
  const S=this.S,p=this.p,W=this.welt;if(drinnen(p))return null;const{p:l,d}=W.lagerBei?.(p.x,p.z)||{};if(!l||d>Math.max(26,(l.ring||0)+4)||l.siedlung)return null;
  const M=this.wg_??={},w=l.stamm==='clan'?S.Si?.wege:M[l.stamm]??=this.wegeBau?.(l)||null;
  return w&&w.in(x,z)&&w.in(p.x,p.z)?w:null}
 // ---- Treffer ----
 treffer(...a){return this.kind||this.liegtNieder?0:super.treffer(...a)}
 stirb(zone,d,n){
  if(this.beiNieder&&!this.ende){this.leben=1;this.blut=0;this.gift=this.brennt=0;if(!this.liegtNieder){this.liegtNieder=1;this.kind=1;this.beiNieder(this)}return}
  super.stirb(zone,d,n)}
 beisst(w,n=this.w.biss){
  if(!w||w.tot||geschont(w)||Math.hypot(w.p.x-this.p.x,w.p.z-this.p.z)>this.w.reich+w.T.A.gr*.35)return false;
  const d=new V(w.p.x-this.p.x,0,w.p.z-this.p.z).normalize();T_maul(this,.4);
  this.S.ton?.spiel('biss',.5,this.p);w.treffer('Keule',n*this.gr,d,this,{wucht:.3});return true}
 fort(){const L=this.S.gefolge,i=L.indexOf(this);if(i>=0)L.splice(i,1);this.T.weg()}}
const _nf=new V;
export class Herde{constructor(S,art,n,x,z,{weit=1,zieht=0}={}){this.id=hid++*1.7;this.S=S;this.art=art;this.L=[];this.m=new V(x,0,z);this.mitte=new V(x,0,z);this.weit=weit;this.zieht=zieht;this.panik=0;this.mut=1;this.pause=0;for(let i=0;i<n;i++){let a,q,px,pz,k=0;do{a=Math.random()*6.28;q=Math.sqrt(Math.random())*(3+n*1.7)*weit;px=x+Math.sin(a)*q;pz=z+Math.cos(a)*q;k++}while(k<30&&(S.W.hw(px,pz)<.15||S.tiere.some(b=>Math.hypot(b.p.x-px,b.p.z-pz)<2.6)));S.tiere.push(new Wesen(S,art,px,pz,undefined,this))}}
 alarm(von,wer){this.panik=1.5;for(const w of this.L)if(w!==von)w.alarm=Math.max(w.alarm,1.05)}
 schritt(dt){this.panik-=dt;this.pause-=dt;const l=this.L.filter(x=>!x.tot);if(l.length){this.mitte.set(0,0,0);for(const w of l)this.mitte.add(w.p);this.mitte.multiplyScalar(1/l.length)}this.mut=l.length/this.L.length;if(this.L.length===1)this.mut=1;if(this.L.length>1&&WERTE[this.art].rudel&&l.length===1)this.mut=.2;if(this.dran?.tot)this.dran=null;
  // Zug der Herde
  this.zt=(this.zt||20)-dt;if(this.zt<0&&this.panik<0&&!this.zug&&!this.heimweg()){this.zt=zf(25,55);const a=Math.random()*6.28,q=zf(18,45);const x=this.m.x+Math.sin(a)*q,z=this.m.z+Math.cos(a)*q;if(this.S.W.hw(x,z)>.4&&this.S.W.normale(x,z).y>.9&&(this.S.W.weit||Math.max(Math.abs(x),Math.abs(z))<700)&&(this.ort?Math.hypot(x-this.ort.x,z-this.ort.z)<(WERTE[this.art].revier||120):1))this.m.set(x,0,z)}}
 // Im offenen Tal zieht eine vertriebene Herde grasend in ihr Revier zurueck, um Wasser, Steilhang und Lager herum
 heimweg(){
  const W=this.S.W,m=this.m,o=this.ort,weit=o?Math.hypot(o.x-m.x,o.z-m.z):0;
  if(!this.S.Uhr.an||this.falle||drinnen(m)||weit<=(WERTE[this.art].revier||120))return false;
  this.zt=zf(9,18);
  // erst nachkommen lassen
  if(Math.hypot(this.mitte.x-m.x,this.mitte.z-m.z)>26)return true;
  const a=Math.atan2(o.x-m.x,o.z-m.z),s=Math.random()<.5?-1:1;
  for(let i=0;i<12;i++){
   const b=a+(i%2?s:-s)*Math.ceil(i/2)*.45,q=zf(24,42),x=m.x+Math.sin(b)*q,z=m.z+Math.cos(b)*q;
   if(W.drin(x,z,820)&&W.hw(x,z)>.4&&W.normale(x,z).y>.9&&W.lagerBei(x,z).d>45){m.set(x,0,z);break}}
  return true}}
