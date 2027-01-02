// Die Welt im Modus „Weites Land“: das Tal in der Mitte, rundherum endlose Landschaft aus land.js.
// Zwei Raster (2 m und 8 m) wandern mit dem Auge mit; Baeume und Felsen entstehen kachelweise und verschwinden wieder
import {draussen,weltweg,umRing} from './pfade.js';import {T,U,Q,entpacke,bild,tex2,schaerf} from './kern.js';
import {Welt,baumArt,bK,h32} from './welt.js';
import {Land,Fenster,GEGEND,rau,hz} from './land.js';
import {RAND,felsfrei} from './plaetze.js';import {KUESTE} from './kueste.js';import {REGENWALD} from './regenwald.js';import {HX,RUNDE} from './modus.js';import {karten} from './karten.js';import {kartenStuecke} from './kartenbau.js';import {Wuestenland} from './wuestenland.js';import {Regenland} from './regenland.js';
const N=1024,KA=256,FERN=1024,MASCHE=5.6,FMASCHE=21,PLATZ=2300,RING=4,sm=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const G=Object.fromEntries(GEGEND.map((k,i)=>[k,i]));
const ms_=()=>performance.now();

export class WeiteWelt extends Welt{
 constructor(K){super(K);this.weit=true;this.t.uWM={value:new T.Vector2};this.uTR={uTR:{value:new T.Vector4(0,0,0,0)}};this.kach=new Map;this.fern=new Map;this.fW=new Map;this.arbeit=null;this.beiKachel=[];this.wl=new Wuestenland(this);this.rl=new Regenland(this);this.wuestig=this.tropisch=0}
 // Bergbilder werden hier gerechnet, geladen wird nur die Felswand
 async berge(){const w=await bild('assets/wand.webp',Q.name==='niedrig'?512:0);this.bx={tBG:{value:null},tWA:{value:tex2(w)}}}
 async nachDaten(){await Promise.all([this.wl.vor(),this.rl.vor()]);
  this.talH=this.H;this.talMI=this.MI;this.HA=null;this.MA=null;this.bA={n:0,x:[],y:[],z:[],t:[],s:[],r:[]};
  this.land=new Land({H:this.talH,MI:this.talMI},7);if(RUNDE)this.land.ka=karten(rau,this.land.s);
  const F=this.FN=new Fenster(this.land,2,true),D=this.FF=new Fenster(this.land,8,false),[lx,lz]=this.lager;
  F.ziel(lx,lz,16);D.ziel(lx,lz,8);
  while(F.arbeit||D.arbeit){F.weiter(40);D.weiter(40);await new Promise(r=>setTimeout(r,0))}
  const rep=t=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true;return t},hoch=d=>rep(this.basis(d)),mk=d=>{const t=new T.DataTexture(d,N,N);t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;schaerf(t);return rep(t)};
  this.t.tHI.value=hoch(F.H);this.t.tMI.value=mk(F.M);this.t.tHA.value=hoch(D.H);this.t.tMA.value=mk(D.M);{const t=new T.DataArrayTexture(D.B2,N,N,2);t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;schaerf(t);this.bx.tBG.value=rep(t)}
  this.wasserStellen()}
 // Baeume des Tals stehen nur bis 900 m, dahinter waechst neuer Wald
 ohne(x,z){return Math.max(Math.abs(x),Math.abs(z))>=900}
 boden(x,z){const R=this.raumAn(x,z);if(R)return R.boden(x,z);const F=this.FN;return Math.abs(x-F.x)<950&&Math.abs(z-F.z)<950?F.hoehe(x,z):this.land.hoeheR(x,z)}
 maske(x,z,c){if(this.raumAn(x,z))return c===1||c===2?1:0;const F=this.FN;
  if(Math.abs(x-F.x)<950&&Math.abs(z-F.z)<950)return F.M[((Math.round(z/2+511.5)&1023)*N+(Math.round(x/2+511.5)&1023))*4+c]/255;
  const o=this.land.rechne(x,z);return c===0?o.wald:c===1?o.pfad:c===2?o.kies:o.ao}
 // Kahle Stellen werden im Tal gemerkt; liegt es im Raster, gleich dorthin uebernehmen (gleiche Nummern, siehe land.js)
 kahl(name,L){this.MI=this.talMI;super.kahl(name,L);const F=this.FN,M=F.M,A=this.talMI;
  for(let j=90;j<934;j++){if(Math.abs((j-511.5)*2-F.z)>1020)continue;for(let i=90;i<934;i++)if(Math.abs((i-511.5)*2-F.x)<=1020){const k=(j*N+i)*4+1;M[k]=A[k]}}
  // ausserhalb des Tals merkt sich das Land die Stellen, das Raster holt sie sich dort
  const weit=L.filter(q=>Math.max(Math.abs(q[0]),Math.abs(q[1]))>836),alt=this.land.kahlB[name]||[];if(!weit.length&&!alt.length)return;
  this.land.setzeKahl(name,weit);for(const q of[...alt,...weit])F.pfad(...q);this.hochNah()}
 // Wege: im Tal sucht das Raster, draussen gibt es Trampelpfade. Zu einem Lager mit Ring dort fuehren sie aussen herum bis ans Tor
 wegTal(a,b){if(!draussen(a,b))return super.wegTal(a,b);const w=weltweg(a,b,(u,v)=>super.wegTal(u,v)),E=q=>typeof q==='string'&&this.plaetze.find(p=>p.id===q&&p.fern&&(p.id==='clan'||p.spieler)),A=E(a),B=E(b);if(!w||!A&&!B)return w;
  const nass=(x,z)=>this.hoehe(x,z)<-.4;let p=w.p,l=0;if(B)p=umRing(p,B,B.aussen||B.ring||22.5,nass);if(A)p=umRing([...p].reverse(),A,A.aussen||A.ring||22.5,nass).reverse();
  for(let i=1;i<p.length;i++)l+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return{p,laenge:l}}
 // Die Welt hat keinen Rand
 drin(x,z){const R=this.raumAn(x,z);return R?R.wand(x,z)>.3:true}
 halte(p,rand=RAND,r=.35){this.grenze?.(p);/* Rand der Karte in einer Runde: runden.js */const R=this.raumAn(p.x,p.z);return R?R.schieb(p,r):p}
 // Art der Gegend, siehe land.js GEGEND
 gegend(x,z){return this.land.gegend(x,z)}
 // Eis oder Schnee der Kueste an einem Ort, sonst null
 kueste(x,z){if(z<KUESTE.ab)return null;const o=this.land.rechne(x,z);return o.eis||o.hoch>.3&&o.h<60?{eis:o.eis,hoch:o.hoch}:null}
 // Abstand zur Uferlinie des Meeres: ueber 0 Meer, unter 0 Land; weit weg -9999
 meer(x,z){return z<KUESTE.ab?-9999:this.land.ku.abstand(x,z)}

 // ---------- Kacheln: Baeume und Felsen ----------
 baeume(){super.baeume();this.wl.einrichten();this.rl.einrichten();
  // Vorrat fuer die Kacheln hinter den Baeumen des Tals
  const b=this.bI,n=b.n,S=(2*RING+1)**2+8,g=n+S*PLATZ;for(const k of'xyzsrm'){const a=new Float32Array(g);a.set(b[k]);b[k]=a}
  b.id=new Int32Array(g);for(let i=0;i<n;i++)b.id[i]=i;const t=new Float32Array(g);t.set(b.t);b.t=t;for(const k of['a','weg']){const a=new Uint8Array(g);a.set(b[k]);b[k]=a}
  this.frei=Array.from({length:S},(_,i)=>n+i*PLATZ).reverse();
  // die Fernansichten der Talbaeume stehen immer, neue Kacheln kommen mit eigenem Stoff, der ferne Wald laesst das Nahe aus
  this.fernMatW=this.fernMat.map(m=>{const c=m.clone();for(const k in m.uniforms)c.uniforms[k]=k==='uTR'?this.uTR.uTR:m.uniforms[k];return c});
  for(const m of this.fernMat)m.uniforms.uTR={value:new T.Vector4(0,0,0,0)}}
 // Wald einer Gegend: Dichte, Groesse, Anteil junger Baeume, Laerchen
 wuchs(x,z){const W=this.land.gewichte(x,z),la=sm(.15,.55,rau(x/330,z/330,this.land.s+71));
  return{d:W[G.urwald]*.25+W[G.moor]*-.35+W[G.hochland]*-.35+W[G.steppe]*-.3,g:1+W[G.urwald]*.30-W[G.moor]*.28-W[G.hochland]*.22-W[G.gebirge]*.12,jung:.40-W[G.urwald]*.14+W[G.moor]*.3+W[G.hochland]*.2,la:la*.75+W[G.hochland]*.35}}
 *waldKachel(I,J,e){
  const L=this.land,b=this.bI,s=L.s,x0=I*KA,z0=J*KA,x1=x0+KA,z1=z0+KA,q=this.wuchs(x0+KA/2,z0+KA/2),von=e.von;let n=0,k=0;
  for(let j=Math.ceil(z0/MASCHE-.5);j*MASCHE<z1+MASCHE;j++)for(let i=Math.ceil(x0/MASCHE-.5);i*MASCHE<x1+MASCHE;i++){
   if((++k&63)===0)yield;
   const x=(i+(hz(i,j,s+61)-.5)*.8)*MASCHE,z=(j+(hz(i,j,s+62)-.5)*.8)*MASCHE;if(x<x0||x>=x1||z<z0||z>=z1||n>=PLATZ||!this.ohne(x,z))continue;
   const o_=L.rechne(x,z);if(o_.re>.5+(hz(i,j,s+889)-.5)*.5){/* Regenwald: eigene Baeume, auch im flachen Wasser */const W=this.rl.wahl(i,j,x,z,o_),y=o_.h;if(!W||Math.hypot(L.hoeheR(x-1.5,z)-L.hoeheR(x+1.5,z),L.hoeheR(x,z-1.5)-L.hoeheR(x,z+1.5))/3>.95)continue;const o=von+n++;b.x[o]=x;b.y[o]=y-.05;b.z[o]=z;b.t[o]=W[0]>11?3:0;b.s[o]=W[1];b.r[o]=hz(i,j,s+69)*6.283;b.a[o]=W[0];b.m[o]=W[1];b.weg[o]=this.gerodet?.(x,z)?2:0;b.id[o]=Math.imul(i,73856093)^Math.imul(j,19349663);const key=bK(Math.floor(x/32),Math.floor(z/32));let l=this.bZ.get(key);if(!l||!l.w){this.bZ.set(key,l=l?[...l]:[]);l.w=1;e.zb.push(key)}l.push(o);continue}
   const w=o_.wald,p=w*Math.sqrt(w)*(.80+q.d);if(p<.004||hz(i,j,s+63)>p)continue;
   const a=L.hoeheR(x-1.5,z),c=L.hoeheR(x+1.5,z),d=L.hoeheR(x,z-1.5),f=L.hoeheR(x,z+1.5),st=Math.hypot(a-c,d-f)/3;if(st>.85)continue;
   // auf scharfen Kaemmen laege das ferne Gelaende tiefer
   const h=(a+c+d+f)/4;if(h<.5)continue;
   const r=hz(i,j,s+64),jung=hz(i,j,s+65)<q.jung+(w<.6?.2:0),la=hz(i,j,s+66)<q.la,o=von+n++;
   b.x[o]=x;b.y[o]=L.hoeheR(x,z)-Math.min(.5,st*.3);b.z[o]=z;b.t[o]=(jung?3:0)+(r*3|0)+(la?8:0);b.s[o]=(.97+(hz(i,j,s+67)+hz(i,j,s+68)-1)*.3)*q.g*(w<.5?.88:1);b.r[o]=hz(i,j,s+69)*6.283;
   const[A,m]=baumArt(b.t[o],x,z);b.a[o]=A;b.m[o]=b.s[o]*m;b.weg[o]=this.gerodet?.(x,z)?2:0;b.id[o]=Math.imul(i,73856093)^Math.imul(j,19349663);
   const key=bK(Math.floor(x/32),Math.floor(z/32));let l=this.bZ.get(key);if(!l||!l.w){this.bZ.set(key,l=l?[...l]:[]);l.w=1;e.zb.push(key)}l.push(o)}
  e.n=n;yield;
  e.netze=n?this.fernGruppen([[b,0,von,von+n]]):[];yield;if(n&&x1>REGENWALD.ab){e.netze.push(...this.fernGruppen([[b,0,von,von+n]],[this.rl.fernMat.nah],1));yield}
  // Felsen
  const F=[];this.fHin=null;const wahl=q=>hz(I*7919+q,J*104729-q,s+77),fe=L.rechne(x0+KA/2,z0+KA/2).fels,A=Math.round(34+fe*210);
  for(let i=0;i<A;i++){if((i&7)===7)yield;this.einFels(wahl,i,x0,z0,F)}
  // umgestuerzte Staemme und Stuempfe im Wald
  for(let i=von;i<von+n;i+=19){const h=h32(b.id[i],5);if(h>.5||b.a[i]>7)continue;const x=b.x[i]+3.2*Math.cos(i),z=b.z[i]+3.2*Math.sin(i);if(x<x0||x>=x1||z<z0||z>=z1||felsfrei(x,z)||L.ka?.innen(x,z)||L.rechne(x,z).wald<.35)continue;const y=L.o.h;if(y<.4)continue;this.fHin=F;const g=h32(b.id[i],6),r=h32(b.id[i],7)*6.28;if(h<.32)this.felsNeu('stamm'+(h<.16?0:1),x,z,1.1+g*1.3,r,.05,1);else this.felsNeu('stumpf',x,z,.7+g*.4,r,.05,.6);this.fHin=null;yield}
  yield*this.wl.kachel(I,J,e,F);yield*this.rl.kachel(I,J,e,F);if(L.ka)kartenStuecke(this,x0,z0,x1,z1,F);
  for(const f of F){if(f.bild)continue;const key=bK(Math.floor(f.x/16),Math.floor(f.z/16));let l=this.fW.get(key);if(!l)this.fW.set(key,l=[]);if(!e.zf.includes(key))e.zf.push(key);l.push(f)}
  e.F=F;e.fertig=true;this.kC?.clear();this.neu=true;for(const f of this.beiKachel)f(e,true)}
 stamm(x,z,R,f){super.stamm(x,z,R,f);this.wl.stamm(x,z,R,f);this.rl.nah(x,z,R,f)}
 // sehr ferner Wald: weniger, etwas groessere Baeume je 1024 m
 // Ein Fels der Kachel, die bei x0,z0 beginnt: alles folgt aus seiner Nummer i, darum findet fernKachel dieselben grossen Bloecke wie spaeter waldKachel
 einFels(wahl,i,x0,z0,F){const L=this.land,x=x0+wahl(i*8)*KA,z=z0+wahl(i*8+1)*KA;if(!this.ohne(x,z))return;const o=L.rechne(x,z),l=o.fels,h=o.h,sp=o.spur;if(felsfrei(x,z)||L.ka?.innen(x,z,8)||h<-2.5||o.eis||o.wu>.3||o.re>.3&&l<.35||sp<1.6||wahl(i*8+2)>.22+l*.8)return;
  const u=wahl(i*8+3),gr=u>.985&&l>.5?2.6+wahl(i*8+4)*2.6:.42+u**4*2.1+l*u*u*.8,t=gr>1.6?[0,1,2,3][wahl(i*8+5)*4|0]:wahl(i*8+5)*14|0;if(sp<9&&sp<gr+1.4)return;const hg=Math.hypot(L.hoeheR(x+gr,z)-L.hoeheR(x-gr,z),L.hoeheR(x,z+gr)-L.hoeheR(x,z-gr))/(2*gr);this.fHin=F;this.felsNeu("fels"+t,x,z,gr*(t===0?1.3:1),wahl(i*8+6)*6.283,(.14+.5*Math.min(1,hg))*gr,.7);this.fHin=null}
 *fernKachel(I,J,e){const L=this.land,s=L.s,x0=I*FERN,z0=J*FERN,b={x:[],y:[],z:[],t:[],m:[],r:[],a:[],id:[],n:0};let k=0;
  for(let j=Math.ceil(z0/FMASCHE);j*FMASCHE<z0+FERN;j++)for(let i=Math.ceil(x0/FMASCHE);i*FMASCHE<x0+FERN;i++){if((++k&127)===0)yield;
   const x=(i+(hz(i,j,s+81)-.5)*.9)*FMASCHE,z=(j+(hz(i,j,s+82)-.5)*.9)*FMASCHE,o=L.rechne(x,z),w=o.wald,h=o.h;if(o.re>.5){const W=this.rl.wahlFern(i,j,x,z,o);if(!W)continue;b.x.push(x);b.y.push(h-.4);b.z.push(z);b.t.push(0);b.a.push(W[0]);b.m.push(W[1]);b.r.push(hz(i,j,s+87)*6.283);b.id.push(Math.imul(i,73856093)^Math.imul(j,19349663));b.n++;continue}if(h<.5||hz(i,j,s+83)>w*w*.95)continue;
   const t=(hz(i,j,s+84)*3|0)+(hz(i,j,s+85)<.25?8:0),[a,m]=baumArt(t,x,z);b.x.push(x);b.y.push(h-.4);b.z.push(z);b.t.push(t);b.a.push(a);b.m.push(m*(1.0+.35*hz(i,j,s+86)));b.r.push(hz(i,j,s+87)*6.283);b.id.push(Math.imul(i,73856093)^Math.imul(j,19349663));b.n++}
  yield;e.netze=b.n?this.fernGruppen([[b,0]],this.fernMatW):[];yield;if(b.n&&x0+FERN>REGENWALD.ab){e.netze.push(...this.fernGruppen([[b,0]],[this.rl.fernMat.weit],1));yield}
  // die grossen Felsen, nach Nahkacheln sortiert: steht die, kommen sie aus ihr
  e.B=[];for(let b=0;b<FERN/KA;b++)for(let a=0;a<FERN/KA;a++){const i0=I*(FERN/KA)+a,j0=J*(FERN/KA)+b,x=i0*KA,z=j0*KA,wahl=q=>hz(i0*7919+q,j0*104729-q,s+77),A=Math.round(34+L.rechne(x+KA/2,z+KA/2).fels*210),F=[];for(let i=0;i<A;i++){const u=wahl(i*8+3);if(u>.93)this.einFels(wahl,i,x,z,F)}if(F.length)e.B.push({k:bK(i0,j0),F});yield}
  e.fertig=true;this.neu=true}
 weg(e){this.wl.weg(e);for(const M of e.netze||[]){this.K.D.remove(M);M.geometry.dispose()}
  if(e.zb){for(const k of e.zb){const l=this.bZ.get(k)?.filter(o=>o<e.von||o>=e.von+PLATZ);if(l?.length){this.bZ.set(k,l)}else this.bZ.delete(k)}for(const k of e.zf)this.fW.delete(k);this.frei.push(e.von);for(const f of this.beiKachel)f(e,false)}}
 // Welche Kacheln braucht der Ort? Fertigt je Aufruf hoechstens ms Millisekunden lang, naechste zuerst. true: alles steht
 kachelArbeit(c,ms){
  const t=ms_(),ci=Math.round(c.x/KA),cj=Math.round(c.z/KA),fi=Math.round(c.x/FERN),fj=Math.round(c.z/FERN);
  if(ci!==this.kI||cj!==this.kJ||fi!==this.kFi||fj!==this.kFj){this.kI=ci;this.kJ=cj;this.kFi=fi;this.kFj=fj;
   // Wer gerade gebaut wird und nicht mehr gebraucht wird, faellt weg
   const nah=(I,J)=>I>=ci-RING&&I<ci+RING&&J>=cj-RING&&J<cj+RING,fe=(I,J)=>I>=fi-4&&I<fi+4&&J>=fj-4&&J<fj+4;
   for(const[k,e]of this.kach)if(!nah(e.I,e.J)){if(this.arbeit?.e===e)this.arbeit=null;this.weg(e);this.kach.delete(k)}
   for(const[k,e]of this.fern)if(!fe(e.I,e.J)){if(this.arbeit?.e===e)this.arbeit=null;this.weg(e);this.fern.delete(k)}
   const W=this.offen=[];for(let J=cj-RING;J<cj+RING;J++)for(let I=ci-RING;I<ci+RING;I++)if(!this.kach.has(bK(I,J)))W.push({nah:1,I,J,d:Math.hypot((I+.5)*KA-c.x,(J+.5)*KA-c.z)});
   for(let J=fj-4;J<fj+4;J++)for(let I=fi-4;I<fi+4;I++)if(!this.fern.has(bK(I,J)))W.push({I,J,d:600+Math.hypot((I+.5)*FERN-c.x,(J+.5)*FERN-c.z)});
   W.sort((a,b)=>b.d-a.d)}
  do{
   if(!this.arbeit){const w=this.offen.pop();if(!w){this.rahmen();return true}
    const e={I:w.I,J:w.J,netze:[]};if(w.nah){e.zb=[];e.zf=[];e.F=[];e.n=0;e.von=this.frei.pop();if(e.von===undefined){this.offen.push(w);return false}this.kach.set(bK(w.I,w.J),e)}else this.fern.set(bK(w.I,w.J),e);
    this.arbeit={e,g:w.nah?this.waldKachel(w.I,w.J,e):this.fernKachel(w.I,w.J,e)}}
   if(this.arbeit.g.next().done)this.arbeit=null}while(ms_()-t<ms);
  return false}
 // Rechteck, in dem der nahe Wald steht: dort laesst der ferne ihn aus
 rahmen(){const u=this.uTR.uTR.value,ci=this.kI,cj=this.kJ;u.set((ci-RING)*KA,(cj-RING)*KA,(ci+RING)*KA,(cj+RING)*KA)}
 // Wie weit ein Fels zu sehen ist, haengt an seiner Groesse. Auf dem letzten Stueck versinkt er im Boden, statt auf einmal zu fehlen
 felsListe(c){const L=[],k=330*(Q.klein||1),nimm=f=>{const R=120+f.r*k,dx=f.x-c.x,dz=f.z-c.z;if(dx>R||dx<-R||dz>R||dz<-R)return;const u=Math.sqrt(dx*dx+dz*dz)/R;if(u>=1)return;f.m.elements[13]=f.y-(u>.86?(u-.86)/.14*f.r*1.7:0);L.push(f)};
  if(Math.abs(c.x)<1900&&Math.abs(c.z)<1900)for(const f of this.fL)nimm(f);
  for(const e of this.kach.values())if(e.fertig)for(const f of e.F)if(!f.stumm/* nur Hindernis, wuestenland.js */)nimm(f);
  for(const e of this.fern.values())if(e.fertig&&e.B)for(const b of e.B)if(!this.kach.get(b.k)?.fertig)for(const f of b.F)nimm(f);return L}
 wurzeln(c,f){const S=2048,a=Math.floor((c.x-3860)/S),b=Math.floor((c.x+3860)/S),d=Math.floor((c.z-3860)/S),e=Math.floor((c.z+3860)/S);for(let j=d;j<=e;j++)for(let i=a;i<=b;i++)f(i*S,j*S,S)}

 // ---------- Wasser ----------
 // Sichtpunkte: je 64 m ein Punkt, wo das ferne Raster unter dem Wasserspiegel liegt
 wasserStellen(){const D=this.FF,H=D.H,M=new Map;for(let j=D.cj-490;j<D.cj+490;j++)for(let i=D.ci-490;i<D.ci+490;i++)if(H[(j+512&1023)*N+(i+512&1023)]<(this.pegel||0)-.1){const k=bK(i>>3,j>>3),e=M.get(k);if(!e)M.set(k,[i,i,j,j]);else{if(i<e[0])e[0]=i;if(i>e[1])e[1]=i;if(j>e[3])e[3]=j}}/* Mitte und halbe Groesse der Wasserflaeche im Feld: danach wird das Spiegelbild zugeschnitten (wasser.js) */this.wPw=[...M.values()].map(([a,b,c,d])=>{const v=new T.Vector3((a+b+1)*4,0,(c+d+1)*4);v.ex=(b-a+1)*4+9;v.ey=(d-c+1)*4+9;return v});if(this.wP)this.wP=this.wPw}
 // Wasser weit weg: gezeichnet ohne Spiegelbild, nur mit Himmel darin
 fernWasser(p,s){const K=this.K,u=this.uw.uFW;if(this.wP!==this.wPw)this.wP=this.wPw;u.value=0;if(K.wasserAn||K.innen||K.unter)return;
  if(this.wP.some(q=>{s.center.copy(q);s.radius=58;return q.distanceToSquared(p)<1.4e7&&this.fr.intersectsSphere(s)})){K.wasserAn=true;u.value=1}}

 // ---------- je Bild ----------
 // alles fuer einen neuen Ort sofort rechnen (Laden, Ortswechsel hinter der Blende)
 springe(x,z){const c={x,z},F=this.FN,D=this.FF;F.fertig();D.fertig();F.ziel(x,z,16);D.ziel(x,z,8);F.fertig();D.fertig();this.hochNah();this.hochFern(3);while(!this.kachelArbeit(c,1e9));this.neu=true}
 // dasselbe in kleinen Stuecken beim Betreten des Spiels: der Browser bleibt ansprechbar, die Musik laeuft weiter. Beim Betreten ruht die Bildschleife (spiel.js), auf Reisen laeuft sie weiter: dann darf schritt() das Gelaende nicht zum alten Ort zurueckziehen, sonst wird die Reise nie fertig
 async springeWeich(x,z){const weich=this.weich={x,z,da:0};try{await this.springeWeich_(x,z)}finally{weich.da=performance.now()}}
 async springeWeich_(x,z){const c={x,z},F=this.FN,D=this.FF,luft=()=>new Promise(r=>setTimeout(r,0));F.fertig();D.fertig();F.ziel(x,z,16);D.ziel(x,z,8);while(F.arbeit||D.arbeit){F.weiter(25);D.weiter(25);await luft()}
  this.hochNah();this.hochFern(3);await luft();while(!this.kachelArbeit(c,40))await luft();this.neu=true}
 hochNah(){this.t.tHI.value.needsUpdate=this.t.tMI.value.needsUpdate=true;this.neu=true;this.kC?.clear()}
 // die Bilder der Ferne nacheinander hochladen, damit kein Bild stockt
 hochFern(alle){const q=[this.t.tHA,this.t.tMA,this.bx.tBG],b=this.bx.tBG.value;if(alle){b.clearLayerUpdates();for(const t of q)t.value.needsUpdate=true;this.nochF=0;this.wasserStellen()}else{const i=4-this.nochF;/* 2 und 3: die beiden Lagen der Bergbilder nacheinander */if(i>1)b.addLayerUpdate(i-2);q[Math.min(i,2)].value.needsUpdate=true;if(--this.nochF===0)this.wasserStellen()}}
 schritt(dt,C){const c=C.position;this.wl.schritt(dt,c);this.rl.schritt(dt,c);if(Math.abs((this.pegel||0)-(this.pegelW||0))>.15||!this.pegel&&this.pegelW){this.pegelW=this.pegel||0;this.wasserStellen()}
  /* bis das Auge am Ziel ist */const q=this.weich;if(q&&q.da&&(Math.hypot(c.x-q.x,c.z-q.z)<130||performance.now()-q.da>2500))this.weich=null;
  if(!this.weich&&!this.K.innen&&(Math.abs(c.x-HX)>200||Math.abs(c.z)>500)){
   const F=this.FN,D=this.FF;this.t.uWM.value.set(c.x,c.z);
   if(Math.max(Math.abs(c.x-F.x),Math.abs(c.z-F.z))>130)this.springe(c.x,c.z);
   if(this.nochF)this.hochFern();
   else if(F.ziel(c.x,c.z,16)){if(F.weiter(1.4))this.hochNah()}
   else if(D.ziel(c.x,c.z,8)){if(D.weiter(1.4))this.nochF=4}
   else this.kachelArbeit(c,1.6);
   // der ferne Schatten folgt in Schritten
   const m=this.K.fernMitte,x=Math.round(c.x/160)*160,z=Math.round(c.z/160)*160;if(Math.abs(c.x-m.x)>130||Math.abs(c.z-m.z)>130){m.set(x,0,z);this.K.fernNeu=true}}
  super.schritt(dt,C)}
}
