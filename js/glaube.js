// Der Glaube des Clans (V12): Opferstein mit Geisterpfahl, Gunst, Segen und der Flug als Rabe. Teil am Verteiler (anschluss.js). Rechnung: segen.js
//
// Der Stein steht im Hauptlager und waechst mit der Lagerstufe: Stein, Geisterpfahl, Wolfskopf mit Federpfaehlen, Steinkreis.
// Im Flug ist J.geist gesetzt: jaeger.js gibt ihm Schritt und Maus, der Koerper kniet derweil am Boden und ist wehrlos (gestalt.js zeichnet ihn).
// S.segen(partei,k): Faktor des geltenden Segens, fuer Kampf und Bau. Werte des Spielers selbst: werte(), nach ausruesten()
import {T,U} from './kern.js';import {lagen} from './welt.js';import {drinnen} from './modus.js';import {Form,C as F,v3,teil,zufall} from './form.js';import {Bau,stoff} from './fallenform.js';import {brocken} from './wallform.js';import {SCHNITZ} from './fremdlager.js';import {RI,RI2} from './lager.js';
import {Z} from './zeichen.js';import * as G from './segen.js';
const V=T.Vector3,kl=T.MathUtils.clamp,mi=T.MathUtils.lerp,ss=T.MathUtils.smoothstep,PI=Math.PI,hyp=Math.hypot,zf=(a,b)=>a+Math.random()*(b-a);
const tx=(k,...a)=>C.t('v12.glaube.'+k,...a);
// Mitte des Platzes neben dem Lagerfeuer (relativ), Blick zum Feuer; ORT hinter dem Stein steht der Pfahl
const PLATZ=[-13,-4.5],BLICK=Math.atan2(13,4.5),STEIN=[-13+.62,-4.5+.22];
const GROSSWILD=/walross|mammut|loewe|saebel|krokodil|auerochse|moschus|baer|wisent|nashorn|riesenhirsch|elch/,SICHT=90,LEINE=250;
let C=null,an=false,B=null,alt=null,werteAlt='',funke=0,pause=0,gesehen=new Map;
const v5=()=>C.v5(),segen=()=>G.segenVon(v5());

// ---------- Opferstein und Geisterpfahl ----------
function baue(stufe){
 const{S,W}=C,[lx,lz]=W.lager,R=zufall(1201),y=(x,z)=>W.hoehe(lx+x,lz+z),f=new Form,h=new Form,s=new Bau,[X,Z_]=PLATZ,v=v3(Math.sin(BLICK),0,Math.cos(BLICK)),q=v3(v.z,0,-v.x);
 // um(a,b,c): a nach vorn zum Feuer, b hoch, c zur Seite
 const um=(a,b,c)=>v3(X,0,Z_).addScaledVector(v,a).addScaledVector(q,c).setY(y(X+v.x*a+q.x*c,Z_+v.z*a+q.z*c)+b);
 f.stange=(a,b,r,m=RI,c=[1.1,1,.9])=>f.rohr([a,a.clone().lerp(b,.5).add(v3((R()-.5)*.04,(R()-.5)*.03,(R()-.5)*.04)),b],[r*1.1,r,r*.85],c,m,{seg:8,sub:3,rau:.05,uv:.18});
 const K=F.knochen,sp=[];
 // der Stein: eine flache Platte auf zwei Brocken, davor Kiesel im Halbkreis
 for(const e of[-1,1])brocken(s,um(.62,.16,e*.34),.24,.22,.26,1.2+e,31+e);
 brocken(s,um(.62,.47,0),.42,.115,.70,BLICK-PI/2,37,.12);sp.push([.62,0,.80]);
 for(let i=0;i<11;i++){const w=-1.35+i*.27;brocken(s,um(.55+Math.cos(w)*1.35,.05,Math.sin(w)*1.45),.11+.04*R(),.08,.10+.03*R(),R()*6,60+i)}
 // auf dem Stein: Schale mit Ocker, Knochen, Kraeuterbuendel
 f.rohr([um(.66,.585,-.02),um(.66,.61,-.02),um(.66,.66,-.02),um(.66,.675,-.02)],[.07,.115,.135,.118],[.30,.22,.15],2,{seg:14,sub:3});f.rohr([um(.66,.655,-.02),um(.66,.662,-.02)],[.105,.08],[.42,.085,.03],2,{seg:12,sub:1});
 for(const[a,c,w]of[[.52,.34,.5],[.60,.42,1.3],[.72,.36,2.4]]){const o=um(a,.60,c),d=v3(Math.cos(w),0,Math.sin(w)).multiplyScalar(.15);f.rohr([o.clone().sub(d),o,o.clone().add(d)],[.020,.012,.019],K,2,{seg:7,sub:4})}
 for(let i=0;i<9;i++){const o=um(.50+R()*.05,.60+R()*.03,-.36-R()*.08),d=v3(v.x*.30+(R()-.5)*.08,.02,v.z*.30+(R()-.5)*.08);f.rohr([o,o.clone().add(d)],[.006,.002],[.12,.17,.05],0,{seg:4})}f.wickel(um(.60,.60,-.40),um(.63,.61,-.40),.030,3,.004,F.sehne);
 // Geweih, zuerst an den Stein gelehnt, dann oben am Pfahl
 const geweih=(o,k,n)=>{for(const e of[-1,1]){const P=[[0,0,.03],[-.04,.22,.18],[-.02,.50,.33],[.07,.78,.36]].map(([a,b,c])=>o(a*k,b*k,e*c*k));f.rohr(P,[.028*k,.024*k,.018*k,.007*k],K,0,{seg:8,sub:5});for(const[i,l]of[[1,.20],[2,.24]])f.rohr([P[i],o((n[i]?.[0]??.14)*k+(i===1?-.04:-.02)*k,((i===1?.22:.50)+l*.7)*k,e*((i===1?.18:.33)+.02)*k)],[.015*k,.005*k],K,0,{seg:6,sub:3})}};
 if(stufe<1){geweih((a,b,c)=>um(.20+a-.12*b,.30+b,c),1.05,{});f.stange(um(-.05,-.2,0),um(.06,.55,0),.05,RI,[.9,.75,.62])}
 // Geisterpfahl
 else{
  const H=stufe>1?3.15:2.45,ho=[.86,.70,.56];sp.push([-.55,0,.34]);
  f.rohr([um(-.55,-.35,0),um(-.55,H*.5,0),um(-.56,H,0)],[.185,.165,.145],ho,RI,{seg:14,sub:6,uv:.45,rau:.05});
  for(const[b,c]of[[.42,F.ocker],[.80,[.55,.50,.42]],[1.92,F.ocker]])f.wickel(um(-.55,b,0),um(-.55,b+.10,0),.182-b*.012,6,.011,c);
  // Baerenschaedel am Stamm
  SCHNITZ.schaedel(f,(a,b,c)=>um(-.36+a,1.42+b,c),.92);
  // Augen und Kerben ins Holz geritzt, mit Ocker
  for(let k=0;k<3;k++)for(const e of[-1,1])f.rohr([um(-.385,1.02-k*.10,e*.025),um(-.405,1.07-k*.10,e*.115)],[.009,.006],[.40,.075,.028],1,{seg:4});
  if(stufe>1){// Wolfskopf obenauf, dahinter das Geweih
   const k=.94,o=2.42;SCHNITZ.KOPF.woelfe(f,h,(a,b,c)=>um(-.50+a*k,H-.06+(b-o)*k,c*k));geweih((a,b,c)=>um(-.70+a,H+.30+b,c),1.05,{});
   for(const e of[-1,1]){SCHNITZ.rabenpfahl({f,h,y,R,stange:f.stange},X-v.x*.35+q.x*e*1.75,Z_-v.z*.35+q.z*e*1.75,2.75,BLICK);sp.push([-.35,e*1.75,.22]);
    // Schnur vom Pfahl zu den Federpfaehlen, daran Knochen und Laeppchen
    const a=um(-.55,2.30,0),b=um(-.35,2.42,e*1.75),m=a.clone().lerp(b,.5).setY((a.y+b.y)/2-.24);f.rohr([a,m,b],.008,F.sehne,4,{seg:5,sub:8});
    for(let i=1;i<6;i++){const t=i/6,p=t<.5?a.clone().lerp(m,t*2):m.clone().lerp(b,t*2-1);p.y-=.03*Math.sin(t*PI);const l=.10+.06*(i%3);if(i%2)f.rohr([p,p.clone().setY(p.y-l)],.003,F.sehne,4,{seg:4}),f.rohr([p.clone().setY(p.y-l),p.clone().setY(p.y-l-.11)],[.012,.005],K,2,{seg:6});else SCHNITZ.feder(h,p,v3(0,-1,0),q.clone(),.26,.030,i%4?[.10,.10,.13]:[.55,.52,.46])}}}
  else geweih((a,b,c)=>um(-.56+a,H-.04+b,c),1.0,{})}
 // Steinkreis: sieben stehende Steine, zum Feuer hin offen, je mit einem Zeichen aus Ocker
 if(stufe>2)for(let i=0;i<7;i++){const w=PI+(i-3)*.60,a=Math.cos(w)*2.9,c=Math.sin(w)*2.9,hoch=.62+.28*((i*5)%7)/6+(i===3?.22:0),o=um(a,hoch*.80,c);brocken(s,o,.17+.03*R(),hoch,.30+.05*R(),BLICK+w-PI/2,80+i*7,.45);sp.push([a,c,.46])}
 const D=[];const netz=(g,mat)=>{const M=teil(g,mat,0,1,3);D.push(M);M.position.set(lx,0,lz);C.S.K.S.add(M);return M};
 netz(f,S.mat);if(h.z)netz(h,S.mat);
 {const g=s.geo();g.computeVertexNormals();g.computeBoundingSphere();const M=lagen(new T.Mesh(g,B?.stoff||stoff(W)),0,1,3);M.renderOrder=6;M.position.set(lx,0,lz);S.K.S.add(M);D.push(M);var st=M.material}
 return{stufe,D,stoff:st,sp:sp.map(([a,c,r])=>[lx+X+v.x*a+q.x*c,lz+Z_+v.z*a+q.z*c,r])}}
const ort=()=>[C.W.lager[0]+STEIN[0],C.W.lager[1]+STEIN[1]];
function raeume(ganz){if(!B)return;for(const m of B.D){C.S.K.S.remove(m);m.geometry.dispose()}C.W.sperren=(C.W.sperren||[]).filter(q=>!q.glaube);if(ganz){C.W.kahl('glaube',[]);C.W.rode('glaube',[]);B=null}}
function richte(){
 const n=kl(C.Lb.v.stufe|0,0,3),{W}=C;if(B?.stufe===n&&B.D[0].parent)return;const war=B?.stufe;raeume();B=baue(n);
 for(const q of B.sp){q.glaube=1;(W.sperren??=[]).push(q)}
 const[lx,lz]=W.lager;W.kahl('glaube',[[lx+PLATZ[0]+.5,lz+PLATZ[1]+.2,n>2?2.7:1.7]]);W.rode('glaube',[[lx+PLATZ[0],lz+PLATZ[1],n>2?5:4]]);C.S.K.fernNeu=true;if(war!==n)C.S.Si?.wegeNeu!==undefined&&(C.S.Si.wegeNeu=true)}

// ---------- Flug als Rabe ----------
const _d=new V,_c=new V,_e=new T.Euler(0,0,0,'YXZ'),_q=new T.Quaternion;
class Flug{
 constructor(){const J=C.J,K=C.K.C;this.t=G.FLUG.zeit;this.alter=0;this.leben=J.leben;this.yaw=J.yaw;this.pit=.10;this.rol=0;this.v=9;this.ph=0;this.A=.6;this.gl=0;this.sT=0;this.kT=2;this.zu=0;
  this.p=new V(J.p.x-Math.sin(J.yaw)*.8,J.p.y+1.9,J.p.z-Math.cos(J.yaw)*.8);this.von=K.position.clone();this.vonQ=K.quaternion.clone();this.ort=J.p.clone();this.inst=J.instinkt;
  J.ziel=0;J.zug=J.wurf=0;J.hieb=null;J.v.set(0,0,0);J.instinkt=1;J.greif=0}
 get tun(){return{art:'geist',text:tx('zurueck',Math.max(0,Math.ceil(this.t))),tu:()=>this.heim()}}
 maus(dx,dy,e){const J=C.J,f=.0019*e*(J.sicht/70);this.yaw-=dx*f;this.pit=kl(this.pit-dy*f*(J.yInv?-1:1),-1.25,.95);this.dreh=(this.dreh||0)-dx*f}
 // zurueck in den Koerper; hart: jemand hat ihn getroffen
 heim(hart){if(this.zu)return;if(hart){this.ende();C.J.schuettel=1;C.meldung(tx('getroffen'),'boese')}else this.zu=.001}
 ende(){const J=C.J;if(J.geist!==this)return;J.geist=null;hud(0);J.instinkt=this.inst;J.taste.sprung=J.taste.hock=J.taste.ab=0;J.ziel=0;C.K.look.schwarz=0;pause=G.FLUG.pause;C.S.ton.spiel('luftholen',.5)}
 fliege(dt){
  const J=C.J,W=C.W,k=J.taste,L=C.K.look;/* Taste losgelassen oder Pause: im Flug bleibt der Instinkt an, nach der Landung ist er aus */if(!J.instinkt){J.instinkt=1;this.inst=0}J.t+=dt;J.v.set(0,0,0);J.tempo=0;J.laerm=0;J.bew=0;J.hub=0;J.vers=0;J.hock=Math.min(1,J.hock+dt*3);this.alter+=dt;this.t-=dt;
  if(J.leben<this.leben-.01||J.leben<=0){this.heim(1);return}this.leben=J.leben;
  if(J.schw||J.reitet||drinnen(J.p)||this.ort.distanceTo(J.p)>6){this.ende();return}
  if(this.t<=0)this.heim();
  if(this.zu){this.zu+=dt/.30;L.schwarz=Math.min(1,this.zu);if(this.zu>=1.15){this.ende();return}}
  // Steuern: der Blick gibt die Richtung, vor schneller, zurueck langsamer, seitlich ausweichen, Sprung und Ducken fuer hoch und runter
  const vor=(k.v?1:0)-(k.z?1:0)-(J.stick?.[1]||0),seit=(k.r?1:0)-(k.l?1:0)+(J.stick?.[0]||0),hoch=(k.sprung?1:0)-(k.ab?1:0),start=ss(this.alter,0,1.4);
  this.yaw-=seit*dt*1.1;const ziel=mi(9,(vor>0||k.lauf?25:vor<0?8:16)*(1-.18*Math.sin(this.pit)),start);this.v+=(ziel-this.v)*(1-Math.exp(-dt*1.6));
  const pit=mi(.95,this.pit,start),cp=Math.cos(pit);_d.set(-Math.sin(this.yaw)*cp,Math.sin(pit),-Math.cos(this.yaw)*cp);const vx=_d.x*this.v,vy=_d.y*this.v+hoch*7,vz=_d.z*this.v;
  // Leine: am Rand traegt der Geist nur noch am Kreis entlang
  let ax=vx,az=vz;const ex=this.p.x-J.p.x,ez=this.p.z-J.p.z,e=hyp(ex,ez);if(e>LEINE-30){const o=(vx*ex+vz*ez)/e;if(o>0){const u=kl((e-LEINE+30)/30,0,1);ax-=ex/e*o*u;az-=ez/e*o*u;if(u>.6&&!this.sagte){this.sagte=1;C.meldung(tx('leine'))}}}
  this.p.x+=ax*dt;this.p.y+=vy*dt;this.p.z+=az*dt;if(!W.weit){this.p.x=kl(this.p.x,-880,880);this.p.z=kl(this.p.z,-880,880)}
  const b=Math.max(W.pegel||0,W.hoehe(this.p.x,this.p.z)),unten=b+(this.alter<1.5?1.6:3.2);if(this.p.y<unten)this.p.y+=(unten-this.p.y)*(1-Math.exp(-dt*9));this.p.y=Math.min(this.p.y,Math.max(b,J.p.y)+75);
  // Koerper des Raben
  this.dreh=(this.dreh||0)*Math.exp(-dt*5);const rol=kl(this.dreh*2.2-seit*.45,-.85,.85);this.rol+=(rol-this.rol)*(1-Math.exp(-dt*5));
  const segeln=pit<-.10&&this.alter>1.5&&hoch<=0||Math.sin(this.alter*.9)>.55&&pit<.12&&vor<=0;this.A+=((segeln?.06:.62)-this.A)*(1-Math.exp(-dt*5));this.gl+=((segeln?.12:.04)-this.gl)*(1-Math.exp(-dt*5));this.ph+=dt*6.283*(this.alter<1.6?4.6:3.3)*(segeln?.35:1);
  // Blick: hinter dem Raben
  const u=ss(this.alter,.05,1.15),K=C.K.C,zi=_c.copy(this.p).addScaledVector(_d,-2.7);zi.y+=.72;zi.y=Math.max(zi.y,W.hoehe(zi.x,zi.z)+1.1);this.cam?this.cam.lerp(zi,1-Math.exp(-dt*16)):this.cam=zi.clone();
  _q.setFromEuler(_e.set(pit*.92-.06,this.yaw,this.rol*.30));K.position.lerpVectors(this.von,this.cam,u);K.quaternion.slerpQuaternions(this.vonQ,_q,u);const fov=J.sicht*(1+.10*kl((this.v-16)/9,0,1));J.fov+=(fov-J.fov)*(1-Math.exp(-dt*3));if(Math.abs(K.fov-J.fov)>.01){K.fov=J.fov;K.updateProjectionMatrix()}K.updateMatrixWorld();J.wurzel.visible=false;
  if((this.kT-=dt)<0){this.kT=zf(6,11);C.S.ton.spiel(Math.random()<.5?'rabe0':'rabe1',.5)}
  if((this.sT-=dt)<0){this.sT=.25;this.schaue()}}
 // Wen der Rabe sieht, den behaelt der Jaeger eine Weile im Sinn
 schaue(){const S=C.S,p=this.p,bis=S.zeit+SICHT;let neu=0;const sieh=(w,q,art)=>{const dx=q.x-p.x,dy=q.y-p.y,dz=q.z-p.z,d=hyp(dx,dy,dz);if(d>170||(dx*_d.x+dy*_d.y+dz*_d.z)/(d||1)<.35)return;if(!gesehen.has(w)&&art==='krieg')neu++;gesehen.set(w,{bis,art})};
  for(const w of S.kaempfer)if(!w.tot&&w.partei!=='clan')sieh(w,w.p,'krieg');
  for(const w of S.tiere)if(!w.tot&&w.w?.raub)sieh(w,w.p,'tatze');if(neu&&!this.fund){this.fund=1;S.ton.spiel('fund',.6)}}
 zeichne(){if(this.alter<.12)return;C.S.Kl.zeig('rabe_f',this.p,1.12,this.yaw+PI,-Math.asin(kl(_d.y,-1,1))*.8,-this.rol,this.ph,this.A,this.gl,0)}}
const hud=an=>document.querySelector('#hud')?.classList.toggle('fliegt',!!an);
const kannFliegen=()=>{const J=C.J;return segen()==='rabe'&&v5().glaube.s.n>0&&!J.geist&&!J.schw&&!J.reitet&&J.leben>0&&J.boden&&!drinnen(J.p)&&!C.Lb.rede&&!(J.schneid>0)&&!J.handAn&&!J.steigt};
function flieg(){
 if(!kannFliegen()||pause>0)return false;const s=v5().glaube.s,J=C.J;s.n--;J.geist=new Flug;hud(1);C.S.ton.spiel('flattern',.8);C.S.ton.spiel('rabe0',.9);C.tipp('flug12',tx('tippFlug'),{eilt:1});C.sichern();return true}

// ---------- Segen ----------
// Werte des Spielers; laeuft nach ausruesten(), das alles neu setzt
function werte(){if(!C)return;const w=C.J.werte,a=an?segen():null,s=a&&G.SEGEN[a]||{};if(s.schutz)w.schutz*=s.schutz;if(s.hieb){w.nahS=(w.nahS||1)*s.hieb;w.speerS*=s.hieb}if(s.leise)w.leise*=s.leise;w.geist=(w.geist||1)*(s.sinne||1);w.puste=(w.puste||1)*(s.atem||1);w.erholt=(w.erholt||1)*(s.heil||1);werteAlt=a||''}
const STIMME={rabe:['rabe0'],baer:['tier','baer','droh'],wolf:['tier','wolf','heul'],hirsch:['tier','hirsch','droh'],stier:['tier','wisent','droh'],ahnen:['horn_alarm']};
function gerufen(a){const S=C.S,q=STIMME[a];S.ton.spiel('aufstieg',.7);setTimeout(()=>{q[0]==='tier'?S.ton.tier(q[1],q[2],C.J.p):S.ton.spiel(q[0],a==='ahnen'?.35:.9)},500);funke=3.2;C.ausruesten();C.karte(tx('art.'+a),C.satz(tx('gilt.'+a)),6500);C.sichern()}
function freude(k){const n=G.anlass(v5(),k);if(n>=8&&an)C.meldung(tx('freude',n),'gut')}
// Rauch und Funken ueber dem Stein, wenn die Geister antworten
function glut(dt){if(!(funke>0))return;funke-=dt;const[x,z]=ort(),y=C.W.hoehe(x,z)+.66,P=C.S.P;for(let i=0;i<2;i++)if(Math.random()<dt*46)P.neu({art:1,x:x+zf(-.12,.12),y,z:z+zf(-.12,.12),vx:zf(-.25,.25),vy:zf(.8,2.2),vz:zf(-.25,.25),br:.5,s0:.004,s1:.001,l:zf(.7,1.8),c:[14,4.4,.8]});if(Math.random()<dt*9)P.neu({art:0,x,y:y+.1,z,vy:.7,s0:.12,s1:.55,l:zf(1.4,2.4),a:.22,ein:.3})}

// ---------- Zeichen am Himmel ----------
// Nordlicht, Sternschnuppen, Finsternis (unwetterplan.js, tag.js): Gaben zaehlen doppelt, und wer eine Weile hinaufschaut, erfreut die Geister einmal je Zeichen
let hoch=0,gesagt=0;
const zeichen=()=>{const u=C.S.Uhr,z=u?.an&&u.zei;return z&&z.s>.3&&!G.aus(v5())?z:null},zid=z=>Math.round(z.z.ab*10);
function ansage(){const z=zeichen();if(!z||gesagt===zid(z)||drinnen(C.J.p)||C.J.geist)return;gesagt=zid(z);if(z.art==='finsternis')C.merke?.('finsternis');hoch=0;C.karte(...C.t('v12.zeichen.'+z.art),8000);C.S.ton.spiel('aufstieg',.45)}
function schaueHoch(dt){
 const z=zeichen(),J=C.J;if(!z||C.S.mitglied||J.geist||C.Lb.rede||drinnen(J.p)||G.glaube(v5()).zei===zid(z)){hoch=0;return}
 C.K.C.getWorldDirection(_c);if(z.art==='finsternis'?_c.dot(U.uSonne.value)<.85:_c.y<.24){hoch=Math.max(0,hoch-dt);return}
 if((hoch+=dt)>3){hoch=0;v5().glaube.zei=zid(z);freude('zeichen');C.sichern()}}

// ---------- Blatt ----------
const BILD={rabe:'raben',baer:'baeren',wolf:'wolf',hirsch:'hirsch12',stier:'wisente',ahnen:'ahnen12'};
const S_=d=>`<svg class="bild" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
Z.hirsch12??=S_('<path d="M12 21.500c-1.800-1.300-2.800-3.700-2.900-6.200l1.300-2.300h3.200l1.300 2.300c-.1 2.500-1.100 4.900-2.900 6.200zM10.300 13C7.500 12 5.700 9.800 5.500 6.500M7 10.300C5 10 3.300 8.800 2.500 7M5.600 7.200 3.700 3M6.300 8.200 8.300 4.500M13.700 13c2.800-1 4.600-3.200 4.800-6.500M17 10.300c2-.3 3.700-1.500 4.500-3.300M18.400 7.200 20.300 3M17.700 8.200l-2-3.700"/>');
Z.ahnen12??=S_('<circle cx="12" cy="5.300" r="2.300"/><path d="M12 8.300c-1.700 0-2.500 1.400-2.500 3.400l.3 5h4.400l.3-5c0-2-.8-3.400-2.500-3.400zM4.800 9.500a1.700 1.700 0 1 1 .1 0M3.200 17.500c-.3-3.700.3-5.700 1.700-5.700s1.800 1.500 1.800 3.500M19.100 9.500a1.700 1.700 0 1 1 .1 0M20.800 17.500c.3-3.700-.3-5.700-1.700-5.700s-1.800 1.500-1.800 3.500M2 21c4-1.300 16-1.300 20 0"/>');
function blatt(el){
 const v=v5(),g=G.glaube(v),jetzt=segen(),mal=zeichen()?2:1,gabe=k=>{const n=G.gabeNein(v,k),q=G.GABEN[k],da=C.D.hab(k)>=q.n,frei=!n&&da;
  return`<button class="wa-teil ${n==='heute'?'steht':''}" ${frei?`data-opfer="${k}"`:'disabled'}><i>${Z[k]}</i><strong>${C.t('v12.glaube.gabe.'+k)}</strong>${n?`<small>${tx('nein.'+n)}</small>`:`<span class="preis"><b class="${da?'':'fehlt'}">${q.n}${Z[k]}</b></span><small class="gut">+${q.g*mal} ${tx('gunst')}</small>`}</button>`};
 const seg=a=>{const n=G.segenNein(v,a),frei=!n&&!G.aus(v);
  return`<button class="wa-teil ${jetzt===a?'laeuft':''}" ${frei?`data-segen="${a}"`:'disabled'}><i>${Z[BILD[a]]}</i><strong>${tx('art.'+a)}</strong><p>${C.satz(tx('was.'+a))}</p><small class="${jetzt===a?'gut':n==='gunst'?'boese':''}">${jetzt===a?tx('noch',Math.max(1,Math.ceil(G.rest(v)))):n==='heute'?tx('nein.morgen'):tx('kostet',G.SEGEN[a].preis)}</small></button>`};
 el.innerHTML=`<div class="wa-blatt gl-blatt"><p>${tx('text')}</p><div class="gl-gunst"><strong>${tx('gunst')}</strong><span class="strich"><i style="transform:scaleX(${(g.g/G.HOECHST).toFixed(3)})"></i></span><b>${Math.round(g.g)}</b></div>${G.aus(v)?`<p>${tx('aus')}</p>`:''}<section><h3>${tx('segen')}</h3><div class="wa-reihe">${Object.keys(G.SEGEN).map(seg).join('')}</div></section><section><h3>${tx('opfer')}</h3><div class="wa-reihe gl-gaben">${Object.keys(G.GABEN).map(gabe).join('')}</div><small>${mal>1?C.t('v12.zeichen.doppelt'):tx('quellen')}</small></section></div>`;
 return tx('titel')}

export const glaube={name:'glaube',
 get platz(){return ort()},baut5:()=>B,flug5:()=>flieg(),
 bereit(ctx){C=ctx;/* Faehigkeit Anfuehrer: eigene Leute treffen haerter und stecken mehr weg */C.S.segen=(partei,k)=>G.faktor(C.v5(),partei,k)*(partei==='clan'&&C.J.werte?.fuehrt?k==='rudelHieb'?1.2:k==='rudelSchutz'?.85:1:1);C.S.Kl.mehr.push(()=>C.J.geist?.zeichne())},
 werte,
 auf(){an=true;/* was von einer Runde Clan gegen Clan uebrig ist, gilt allein nicht mehr */if(!C.S.gast&&!C.S.clans)delete v5().runde;G.glaube(v5());pause=hoch=gesagt=0;gesehen=new Map;richte();alt=segen()},
 ab(){if(C.J.geist)C.J.geist.ende();raeume(1);an=false},
 leere(){if(C.J.geist)C.J.geist.ende();if(B)raeume(1);gesehen=new Map},
 erwacht(){if(C.J.geist)C.J.geist.ende();if(an)richte()},
 schritt(dt){if(pause>0)pause-=dt;glut(dt);if(an)schaueHoch(dt)},
 // Unter einem Zeichen reden alle davon, aber nicht jedes Mal
 gruss(P){const z=an&&!P.fremd&&zeichen();if(!z||Math.random()<.35)return;const L=C.t('v12.zeichen.gruss')[z.art];return[L[Math.random()*L.length|0]]},
 selten(){
  if(!an)return;richte();ansage();const a=segen(),v=v5();
  if((a||'')!==werteAlt)C.ausruesten();
  if(alt&&!a){C.meldung(tx('vorbei',tx('art.'+alt)));C.J.geist?.heim()}alt=a;
  // Clan gegen Clan: Der Gastgeber sagt allen, wer gerade unter einem Segen steht
  if(v.runde&&!C.S.gast){const s={};for(const p of['clan',...Object.keys(v.sitze||{})]){const q=G.segenVon(v,p);if(q)s[p]=q}if(JSON.stringify(s)!==JSON.stringify(v.runde.s||{}))v.runde.s=s}
  if(gesehen.size)for(const[w,q]of gesehen)if(w.tot||w.weg||q.bis<C.S.zeit)gesehen.delete(w);
  const[x,z]=ort(),d=hyp(x-C.J.p.x,z-C.J.p.z);if(d<22&&!G.aus(v)&&G.tag(v)>=2&&!Object.keys(G.glaube(v).o).length)C.tipp('glaube12',tx('tipp'),{gilt:()=>!Object.keys(G.glaube(v5()).o).length})},
 suche(p){if(!an||G.aus(v5()))return null;const[x,z]=ort(),d=hyp(x-p.x,z-p.z);if(d>2.35)return null;const J=C.J;if(((x-p.x)*-Math.sin(J.yaw)+(z-p.z)*-Math.cos(J.yaw))/(d||1)<.35)return null;return{art:'glaube',rang:58,text:tx('tun'),tu:()=>C.blatt('glaube')}},
 suchRang:58,
 blatt:{glaube:blatt},
 klick(b){
  const o=b.dataset.opfer,s=b.dataset.segen;
  if(o){const q=G.GABEN[o];if(q&&C.D.hab(o)>=q.n&&!G.gabeNein(v5(),o)){C.D.gib(o,-q.n);G.opfere(v5(),o,zeichen()?2:1);C.S.ton.spiel('feuer',.6);C.S.ton.spiel('pfluecken0',.6);funke=2.2;C.Lb.G?.ziel?.();C.sichern()}C.zeige('glaube');return true}
  if(s){if(G.rufe(v5(),s)){alt=s;gerufen(s)}C.zeige('glaube');return true}
  return false},
 tasten:{KeyN(a){if(a&&segen()==='rabe'){if(C.J.geist)C.J.geist.heim();else if(!flieg()&&pause>0&&v5().glaube.s.n>0)C.meldung(tx('ruht',Math.ceil(pause)))}}},
 knoepfe(){return kannFliegen()&&!(pause>0)?[{code:'KeyN',zeichen:'raben',text:tx('flieg',v5().glaube.s.n)}]:[]},
 marken(){const o=[];for(const[w,q]of gesehen)if(!w.tot)o.push({x:w.p.x,z:w.p.z,zeichen:q.art,text:'',farbe:q.art==='krieg'?'#ff6a4a':'#e8b07a'});return o},
 ziele(){const a=segen();return a?[{text:tx('ziel',tx('art.'+a),Math.max(1,Math.ceil(G.rest(v5())))),art:'gut'}]:[]},
 hoert:{
  szene(e){if(C.S.mitglied)return;if(e.art==='fest'||e.art==='grab')freude(e.art)},
  bund(a,b){if(!C.S.mitglied&&[a,b].some(x=>v5().leute[x?.id??x]?.stamm==='clan'))freude('bund')},
  geburt(d){if(!C.S.mitglied&&d?.stamm==='clan')freude('geburt')},
  aufstieg(){if(!C.S.mitglied)freude('aufstieg')},
  jagd(){freude('jagd')},
  erlegt(e){if(e.meins&&GROSSWILD.test(e.art))freude('wild')}}};
