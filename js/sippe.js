// Die Sippe: Leute mit Tageslauf nach Amt und Alter, Wegen, Taetigkeiten; wer mitkommt, ist Jagdgefaehrte
import {T,U} from './kern.js';import {figur,wachse,bildArt,clanKleid} from './aussehen.js';import {Form,C,v3,teil,pfeilForm} from './form.js';import {SITZE,BEETE,ORTE5,FELLE} from './ausbau.js';import {LagerWege} from './wege.js';import {orteVon,platzPlan,viertelTag,ersatz} from './viertel.js';import {Q} from './kern.js';import {bein,beine,knie,ARBEIT,WERKZEUG,lege,legeVorn} from './arbeit.js';import * as Gf from './gefaehrte.js';import {leute,rolle,stufe,istErwachsen,dienste,begleiter,SECHS,NEU5} from './personen.js';
// Weg der Huefte beim Hinsetzen und Aufstehen, im Takt der Knie (sitzW in tier.js): sonst steht man erst im Stamm und gleitet dann heraus
export const huefte=k=>(1-Math.exp(-3.6*k))/.9727;
const V=T.Vector3,kl=T.MathUtils.clamp,ss=T.MathUtils.smoothstep,zf=(a,b)=>a+Math.random()*(b-a),S_=Math.sin,PI=Math.PI,dw=(a,b)=>{let d=(b-a)%(PI*2);if(d>PI)d-=PI*2;if(d<-PI)d+=PI*2;return d};
const tempo=d=>({kind:1.7,jugend:1.5,alt:.95})[stufe(d)]||(d.amt==='jagd'||d.amt==='kampf'?1.4:d.amt==='steinschlag'?1.15:1.3);
// Orte (relativ zum Lager): x,z Platz; yaw Blick; h Sitzhoehe (Klotz, Stamm); ax,az Zugang
const blick=(x,z,X,Z)=>Math.atan2(X-x,Z-z);
const klotz=(x,z,yaw,h)=>({x,z,yaw,h,ax:x+Math.sin(yaw)*.52,az:z+Math.cos(yaw)*.52});
const ORT={werk:klotz(-1.60,-2.62,blick(-1.6,-2.62,-.9,-.4),.53),schnitz:klotz(3.25,6.55,blick(3.25,6.55,1.2,5.2),.52),topf:{x:1.34,z:-1.83,yaw:blick(1.34,-1.83,.98,-1.22)},spiess:{x:-1.36,z:1.02,yaw:blick(-1.36,1.02,-.8,.55)},rahmen:{x:-5.216,z:2.695,yaw:blick(-5.216,2.695,-5.6,3.0)},matte:{x:4.62,z:.42,yaw:blick(4.62,.42,1.5,.9)},kraut:{x:-4.303,z:.199,yaw:blick(-4.303,.199,-3.92,.52),stein:1},wache:{x:-2.95,z:9.6,yaw:0},holz:{x:-1.45,z:-3.35,yaw:PI,stoss:1},gestell:{x:4.97,z:2.28,yaw:.657},spiel0:{x:-2.6,z:4.9,yaw:2.2},spiel1:{x:.6,z:5.5,yaw:-2.6},spiel2:{x:8.4,z:5.2,yaw:1.4},spiel3:{x:-6.8,z:5.6,yaw:.6},spiel4:{x:7.6,z:9.0,yaw:-.6},rund0:{x:-8.2,z:-6.4,yaw:-2.4},rund1:{x:4.6,z:-9.6,yaw:PI},rund2:{x:10.2,z:-4.4,yaw:1.9},rund3:{x:9.4,z:12.6,yaw:.7},rund4:{x:-7.2,z:9.4,yaw:-.7},wache2:{x:2.95,z:9.6,yaw:0},holz2:{x:-.35,z:-2.60,yaw:PI},
 zelt1:{x:-2.95,z:-2.05,yaw:blick(-2.95,-2.05,-5.2,-3.4),tuer:[-4.2,-2.8]},zelt2:{x:1.15,z:-3.95,yaw:PI,tuer:[1.2,-5.4]},zelt3:{x:4.35,z:-1.60,yaw:blick(4.35,-1.6,6.8,-2.6),tuer:[5.6,-2.1]},zelt4:{x:-6.70,z:1.34,yaw:blick(-6.7,1.34,-9.3,1.6),tuer:[-8.14,1.48]}};
// Plaetze am Boden: am Feuer (die Felle, ausbau.js), wenn die sechs Sitze voll sind, und fuer stille Arbeit, wenn der eigene Platz besetzt ist.
// Alle liegen einen Schritt auseinander, vor keinem Zelt und nicht auf dem Weg vom Tor: s2_lager.mjs prueft das mit 25 Leuten
const BODEN=[...FELLE],GRUND=[[-.60,6.60],[-3.10,3.90],[6.30,4.40],[-1.30,-4.70],[5.60,.90],[-4.60,-.75],[-6.6,-.6],[4.6,4.9],[-2.2,-6.2],[-5.2,4.5],[7.5,1.3],[3.8,-4.8],[-2.2,5.8]];
Object.assign(ORT,ORTE5);BODEN.forEach(([x,z],i)=>ORT['boden'+i]={x,z,yaw:blick(x,z,0,0)});GRUND.forEach(([x,z],i)=>ORT['grund'+i]={x,z,yaw:blick(x,z,0,0)+(i%2?.5:-.5)});
SITZE.forEach((s,i)=>ORT['sitz'+i]=s);BEETE.forEach(([x,z],i)=>{const s=i%2?1:-1;ORT['beet'+i]={x:x+s*1.36,z,yaw:-s*PI/2}});
// angestammter Sitz und angestammtes Zelt je Amt
const PLATZ={aelteste:3,heilkunde:0,steinschlag:1,jagd:5,feuer:4,kind:2},ZELT={aelteste:'zelt3',heilkunde:'zelt1',steinschlag:'zelt2',jagd:'zelt2',feuer:'zelt3',kind:'zelt3'};
// Ausweichplaetze, wenn am Ort schon jemand arbeitet
const reihe=(n,k)=>Array.from({length:k},(_,i)=>n+i),STATT=[[/^beet/,reihe('beet',8)],[/^(rund|wache)/,['wache2',...reihe('rund',5)]],[/^spiel/,reihe('spiel',5)]];
export {beine};
// ---- Taetigkeiten: setzen Haltung (Winkel) und Ziele der Haende im Raum der Figur ----
const TAT={
 steh(P,p,H){const t=P.t0,w=S_(t*.31+P.s)*.5+.5;p.becken=[0,.10*S_(t*.17+P.s),.028*(w-.5)];p.lende=[.02,0,-.02*(w-.5)];p.brust=[.03+.01*S_(t*1.3),.06*S_(t*.21),0];p.hAL=[-.03,0,.075];p.hAR=[-.05,0,-.085];if(P.art%2)H.R.set(-.13,1.02+.004*S_(t*1.3),.155),P.nutz.R=1;else H.L.set(.15,1.0,.15),P.nutz.L=1},
 sitz(P,p,H){const t=P.t0,q=ss(S_(t*.19+P.s*2),.25,.6)*(P.warm?1:0);p.becken=[-.05,0,0];beine(p,P.h-.03,.40+.03*S_(P.s),.44,.13,-.05);p.lende=[.16+.10*q,.05*S_(t*.13+P.s),0];p.brust=[.12,.05*S_(t*.17),0];const f=.012*S_(t*2.1);H.L.set(.13-.03*q,P.h+.08+.20*q+f*q,.33+.18*q);H.R.set(-.13+.03*q,P.h+.08+.21*q-f*q,.34+.17*q);P.nutz.L=P.nutz.R=1},
 ess(P,p,H){TAT.sitz(P,p,H);const c=(P.t0*.23+P.s)%1,q=ss(c,.30,.42)*(1-ss(c,.58,.70));H.R.set(-.10*(1-q)-.02,P.h+.10+q*(.60-.02),.30-.14*q);H.L.set(.07,P.h+.12,.28);p.lende=[.14,0,0];p.kopf=[.10*q,0,0];P.halt(P,'R','bissen',[.55-.25*q,.35+.5*q,.75-1.1*q])},
 erzaehl(P,p,H){TAT.sitz(P,p,H);const t=P.t0*1.15+P.s,a=.5+.5*S_(t*.37),b=.5+.5*S_(t*.53+2);H.R.set(-.20-.12*S_(t*.9)*a,P.h+.34+.13*S_(t*1.4)*a+.10*b,.34+.08*S_(t*.7));H.L.set(.20+.10*S_(t*.8+1)*b,P.h+.28+.14*S_(t*1.1+2)*b,.34+.07*S_(t*.9+1));p.brust=[.05,.12*S_(t*.33),0];p.lende=[.08,0,0]},
 schlag(P,p,H,dt){const t=P.t0,z=t%9.2,pr=z>6.6;p.becken=[-.02,0,0];beine(p,P.h-.03,.36,.42,.17,-.02);const c=pr?0:(z*1.05)%1,hoch=ss(c,.0,.55)*(1-ss(c,.70,.80));p.lende=[.26,0,0];p.brust=[.20-.05*hoch,-.06*hoch,0];p.kopf=[.20,0,0];if(pr){const k=ss(z,6.6,7.2)*(1-ss(z,8.6,9.2));H.L.set(.08-.02*k,P.h+.15+.30*k,.31+.02*k);H.R.set(-.16,P.h+.12,.30);p.kopf=[.20-.10*k,.12*S_(t*1.6)*k,0]}else{H.L.set(.08,P.h+.15,.31);H.R.set(-.05-.17*hoch,P.h+.215+.27*hoch,.34-.06*hoch);if(c>.79&&!P.schl){P.schl=1;P.S.beiSchlag?.(P)}if(c<.5)P.schl=0}P.nutz.L=P.nutz.R=1;P.halt(P,'L','kern',[.2,1,.3]);P.halt(P,'R','schlaegel',[-.55,.55,.8])},
 schnitz(P,p,H){const t=P.t0,c=(t*.62)%1,q=ss(c,0,.45)*(1-ss(c,.55,.95));p.becken=[-.03,0,0];beine(p,P.h-.03,.40,.44,.18,-.03);p.lende=[.22,0,0];p.brust=[.16,0,0];p.kopf=[.24,0,0];H.L.set(.15,P.h+.16,.25);H.R.set(.03-.10*q,P.h+.20-.03*q,.33+.17*q);P.nutz.L=P.nutz.R=1;P.halt(P,'L','stock',[-.42,-.12,.9]);P.halt(P,'R','schaber',[0,-.4,1]);if(c>.4&&!P.schl){P.schl=1;P.S.beiSchab?.(P,.10,1.35)}if(c<.3)P.schl=0},
 ruehr(P,p,H){const t=P.t0*2.3;P.sitz=.47;p.becken=[.05,0,0];const a=bein(.44,.36,.10,.05);p.hAL=[a[0],0,.16];p.hBL=[a[1],0,0];p.hCL=[a[2],0,-.1];p.hAR=[-.42,0,-.10];p.hBR=[1.95,0,0];p.hCR=[.55,0,0];p.lende=[.16,0,0];p.brust=[.12,0,0];p.kopf=[.18,0,0];H.R.set(-.02+.045*Math.cos(t),1.06+.012*S_(t*.5),.64+.045*S_(t));H.L.set(.16,.62,.32);P.nutz.L=P.nutz.R=1;P.halt(P,'R','loeffel',[.02+.10*Math.cos(t),-1,.12+.10*S_(t)])},
 // am Boden sitzen, auf den Fersen: ruhen und essen
 boden(P,p,H){const t=P.t0,q=ss(S_(t*.19+P.s*2),.25,.6);P.sitz=.275;knie(p,.245,.13);p.lende=[.10+.06*q,.05*S_(t*.13+P.s),0];p.brust=[.10,.05*S_(t*.17),0];const f=.012*S_(t*2.1);H.L.set(.13-.03*q,.40+.18*q+f*q,.24+.20*q);H.R.set(-.13+.03*q,.40+.19*q-f*q,.25+.19*q);P.nutz.L=P.nutz.R=1},
 bodenEss(P,p,H){TAT.boden(P,p,H);const c=(P.t0*.23+P.s)%1,q=ss(c,.30,.42)*(1-ss(c,.58,.70));H.R.set(-.10+.03*q,.42+q*.38,.27+.02*q);H.L.set(.07,.43,.26);p.lende=[.12,0,0];p.kopf=[.10*q,0,0];P.halt(P,'R','bissen',[.55-.25*q,.35+.5*q,.75-1.1*q])},
 giess(P,p,H,dt){const t=P.t0;p.becken=[.12,0,0];p.hAL=[-.34,0,.10];p.hBL=[.34,0,0];p.hCL=[-.08,0,0];p.hAR=[-.10,0,-.11];p.hBR=[.18,0,0];p.hCR=[-.16,0,0];p.lende=[.42,0,0];p.brust=[.20,.10*S_(t*.6),0];p.kopf=[.12,0,0];const x=.12*S_(t*.6);H.L.set(.09+x,.93,.52);H.R.set(-.07+x,.86,.60);P.nutz.L=P.nutz.R=1;P.halt(P,'L','schlauch',[-.15,-.55,.9]);P.guss=(P.guss||0)+dt*46;const q=P.hand.R;while(P.guss>1){P.guss--;if(P.nah<30)P.S.S.P.neu({art:2,x:q.x+zf(-.02,.02),y:q.y-.05,z:q.z+zf(-.02,.02),vx:S_(P.yaw)*.5+zf(-.12,.12),vy:-.2,vz:Math.cos(P.yaw)*.5+zf(-.12,.12),g:9.8,s0:.007,l:.8,a:.7,c:[.7,.78,.85],boden:3})}},
 wache(P,p,H){const t=P.t0;p.hAL=[-.02,0,.09];p.hAR=[-.05,0,-.10];p.becken=[0,.25*S_(t*.11),0];p.brust=[.02,.16*S_(t*.11),0];H.R.set(-.27,1.14,.20);P.nutz.R=1;P.halt(P,'R','speer',[.04,1,.03])},
 spiel(P,p,H){const t=P.t0;P.sitz=.34;p.becken=[.12,0,0];beine(p,.31,.30,.24,.20,.10,.10,.10);p.lende=[.34,0,0];p.brust=[.22,.06*S_(t*.7),0];p.kopf=[-.02,0,0];H.R.set(-.06+.12*S_(t*2.3),.13+.02*S_(t*5),.60+.09*Math.cos(t*1.7));H.L.set(.17,.44,.36);P.nutz.L=P.nutz.R=1;P.halt(P,'R','zweig',[.1,-.8,.45])},
 huepf(P,p,H){const t=P.t0*5.2,q=Math.abs(S_(t));P.t.hoch=.20*q;p.hAL=[-.25*q,0,.06];p.hBL=[.5*q,0,0];p.hAR=[-.25*q,0,-.06];p.hBR=[.5*q,0,0];H.L.set(.42,1.25+.35*q,.05);H.R.set(-.42,1.25+.35*q,.05);P.nutz.L=P.nutz.R=1},
 // Schneeball: aufheben, ausholen, werfen, meist auf das Schneemammut (unwetter.js), manchmal auf den Spieler, wenn er vorn in der Naehe steht
 wirf(P,p,H,dt){const S=P.S.S,c=((P.t0+P.s*3)%3.6)/3.6,b=ss(c,.02,.16)*(1-ss(c,.30,.44)),a=ss(c,.46,.60)*(1-ss(c,.64,.70)),w=ss(c,.64,.70)*(1-ss(c,.78,.92));
  if(b>.03){P.sitz=.88-.42*b;beine(p,P.sitz-.03,.10+.14*b,.04+.10*b,.13,0,.10,.10)}else{p.hAL=[-.22*a-.30*w,0,.09];p.hBL=[.20*a+.34*w,0,0];p.hAR=[.10*a+.18*w,0,-.10];p.hBR=[.12+.10*w,0,0]}
  p.lende=[.42*b-.08*a+.16*w,0,0];p.brust=[.26*b-.10*a+.16*w,-.42*a+.34*w,0];p.kopf=[-.22*b,.30*a-.20*w,0];
  const r=1-b-a-w,m=(i,j,k,l)=>i*b+j*a+k*w+l*r;H.R.set(m(-.10,-.40,.06,-.20),m(.20,1.50,1.18,1.0),m(.46,-.16,.46,.22));H.L.set(m(.10,.26,.24,.18),m(.20,1.30,.98,1.0),m(.46,.34,.10,.22));P.nutz.L=P.nutz.R=1;
  if(c>.20&&c<.665)P.halt(P,'R','ball',[0,0,-1]);if(c<.5)P.wf=0;
  if(c>.665&&!P.wf){P.wf=1;const q=P.hand.R,J=S.J,g=P.t.g.position,m=S.W.sperren?.find(s=>s.schnee),dx=J.p.x-g.x,dz=J.p.z-g.z,e=Math.hypot(dx,dz),du=J.an&&!P.S.still&&e>2.5&&e<11&&Math.abs(dw(P.yaw,Math.atan2(dx,dz)))<.8&&Math.random()<.4;if(P.nah<45&&(du||m)){const y=du?S.K.C.position.y-.10:S.W.hoehe(m[0],m[1])+zf(.45,.95),z=du?[J.p.x,y,J.p.z]:[m[0]+zf(-.2,.2),y,m[1]+zf(-.2,.2)],l=Math.hypot(z[0]-q.x,z[2]-q.z),k=du?1:1-Math.min(.7,.62/Math.max(l,.1)),T=Math.max(.16,l*k/8.5);z[0]=q.x+(z[0]-q.x)*k;z[2]=q.z+(z[2]-q.z)*k;
    S.P.neu({art:3,x:q.x,y:q.y,z:q.z,vx:(z[0]-q.x)/T,vy:(z[1]-q.y)/T+4.9*T,vz:(z[2]-q.z)/T,g:9.8,s0:.05,s1:.05,l:T*1.02,a:1,ein:.01,c:[.86,.89,.95]});P.flug={t:T,z,du};if(P.nah<20)S.ton.spiel('schwung',.16,q,1.5)}}
  const f=P.flug;if(f&&(f.t-=dt)<=0){P.flug=null;const[x,y,z]=f.z,J=S.J,trifft=f.du&&Math.hypot(J.p.x-x,J.p.z-z)<.6;if(f.du&&!trifft)return;let X=x,Z=z;if(f.du){const e=P.t.g.position,k=.65/Math.max(1,Math.hypot(e.x-x,e.z-z));X+=(e.x-x)*k;Z+=(e.z-z)*k;J.wackel.y+=.012;P.S.schneeTreffer=(P.S.schneeTreffer||0)+1}
   S.P.schnee(X,y-.1,Z,f.du?.55:.3);for(let i=0;i<(f.du?20:8);i++)S.P.neu({art:3,x:X,y,z:Z,vx:zf(-1.1,1.1),vy:zf(.2,1.6),vz:zf(-1.1,1.1),g:9.8,s0:.012,s1:.008,l:.6,a:.9,ein:.01,c:[.86,.89,.95]});if(P.nah<25){S.ton.spiel('schritt_schnee'+(Math.random()*4|0),f.du?.7:.4,{x:X,y,z:Z},1.35);if(f.du||Math.random()<.25)S.ton.spiel('kind_lacht'+(Math.random()*2|0),.4,P.t.g.position)}}},
 // Arbeiten mit Werkzeug: arbeit.js
 ...ARBEIT};
const SITZT={sitz:1,ess:1,erzaehl:1,schlag:1,schnitz:1},UNTEN={naeh:1,boden:1,bodenEss:1,knuepf:1};
// ---- Ansprechen: wer angesprochen wird, wendet sich weich dem Spieler zu, danach ebenso zurueck (auch fremdleute.js) ----
// fest: Richtung des Platzes; zu: Richtung zum Spieler, undefined heisst zurueck; raum [von,bis]: so weit darf der Koerper gegen fest, ohne raum ganz herum.
// Was dem Koerper fehlt, machen Ruecken (P.kehr) und Kopf. P.wen ist der Rest der Drehung, 0 heisst: sitzt wieder wie vorher
export const AMSTAMM=[-.85,.85];
export function zuwenden(P,fest,zu,raum,dt,eil){
 let q,rest;const voll=PI*2;
 if(raum){const[a,b]=raum,auf=x=>a-.2+((x-a+.2)%voll+voll)%voll,e=auf(zu===undefined?0:dw(fest,zu)),ist=auf(dw(fest,P.yaw)),um=e>b&&e-b-(ist>(a+b)/2?.4:-.4)>=a+voll-e;q=(um||e<a?a:Math.min(e,b))-ist;rest=(um?e-voll:e)-ist}
 else q=rest=dw(P.yaw,zu??fest);
 P.wv=(P.wv||0)+(kl(q*4.5,-eil,eil)-(P.wv||0))*(1-Math.exp(-dt*12));P.yaw+=P.wv*dt;P.rest=rest;
 const r=Math.abs(rest-q)>.01?.85:.35;P.kehr=(P.kehr||0)+(kl(zu===undefined?0:rest,-r,r)-(P.kehr||0))*(1-Math.exp(-dt*5));
 P.wen=Math.max(.001,Math.abs(q));if(zu===undefined&&P.wen<.012&&Math.abs(P.kehr)<.01)P.wen=P.wv=P.kehr=0}
// Ruecken mitdrehen, die redende Hand mit; geht die rechte Schulter zurueck, rutscht die Hand auf dem Schenkel nach
export function kehre(P,p,H,dt){if(P.kehr&&P.zu!=='tat'&&P.zu!=='tut'){P.kehr*=Math.exp(-dt*5);if(Math.abs(P.kehr)<.01)P.kehr=0}const k=P.kehr;if(!k)return;(p.lende??=[.02,0,0])[1]+=k*.45;(p.brust??=[.03,0,0])[1]+=k*.55;const h=H.L,c=Math.cos(k),s=S_(k),x=h.x;h.x=x*c+h.z*s;h.z=h.z*c-x*s;if(k<0)H.R.z+=k*.2}
// auf dem Baumstamm bleiben die Beine vorn ueber der Kante, nur Huefte und Ruecken drehen sich: sonst stuende ein Unterschenkel im Holz
export function beinevorn(P,p,fest){const e=dw(fest,P.yaw),s=e>0?'L':'R',b=.12*Math.min(1,Math.abs(e)/.85);if(!p.hAL)return;p.hAL[2]-=e;p.hAR[2]-=e;/* die Seite, die zuruecksteht, stellt den Fuss etwas vor */p['hB'+s][0]-=b;p['hC'+s][0]+=b}
// auf den Knien dreht sich niemand im Sitzen: kurz von den Fersen hoch und wieder nieder
export function kniehub(P,p,dt){P.hub=(P.hub||0)+(ss(Math.abs(P.wv||0),.2,1.1)-(P.hub||0))*(1-Math.exp(-dt*5));P.sitz=.275+.12*P.hub;knie(p,.245+.12*P.hub,.13)}
// Wechselt die Geste, gleiten die Haende von der letzten Stelle zur neuen, statt in einem Bild zu springen: tier.js zieht nur das Gewicht der Haende weich nach, nicht ihr Ziel
export function gleite(P,art,dt){const w=P.t.hw,h=P.ha??={art:'',z:1,L:new V,R:new V,dL:new V,dR:new V,m:new T.Matrix4};if(h.art!==art){h.neu=!h.art;if(!h.art&&P.t.hz)for(const s of'LR')h[s].copy(P.t.hz[s]);h.art=art;h.z=0;for(const s of'LR')if(P.nutz[s]){/* eine Hand, die bisher hing, beginnt dort, wo sie haengt */if(!((w?.[s]||0)>.04))h.neu?h[s].copy(P.H[s]):h[s].setFromMatrixPosition(P.t.B['vC'+s].matrixWorld).applyMatrix4(h.m.copy(P.t.g.matrixWorld).invert());h['d'+s].subVectors(h[s],P.H[s])}else h['d'+s].set(0,0,0)}
 h.z=Math.min(1,h.z+dt/.55);const k=1-ss(h.z,0,1);for(const s of'LR')if(P.nutz[s])h[s].copy(P.H[s].addScaledVector(h['d'+s],k))}
// Blick zum Spieler (Welt), um den gedrehten Ruecken berichtigt; hinter dem Ruecken schaut man zuerst ueber die Schulter, zu der man sich dreht
export function blickzu(P,e){const h=Math.hypot(e.x,e.z),w=P.yaw+kl(P.rest??0,-2.2,2.2)-(P.kehr||0);if(P.wen){e.x=S_(w)*h;e.z=Math.cos(w)*h}return e}
// Wen sieht der Spieler an? Kleiner ist besser: erst der Winkel zur Blickrichtung, dann die Entfernung; wer gerade genannt ist (J.meint), bleibt es bei Gleichstand
export function gemeint(J,P,weit){const p=P.t.g.position,dx=p.x-J.p.x,dz=p.z-J.p.z,d=Math.hypot(dx,dz),w=Math.abs(dw(Math.atan2(-S_(J.yaw),-Math.cos(J.yaw)),Math.atan2(dx,dz)));return d>weit||w>=.55+.35*(1-d/weit)?9:w+.05*d-(J.meint===P?.08:0)}
// ---- Dinge in der Hand (Griff im Ursprung, Laenge entlang -z) ----
const DING={ball:f=>f.rohr([.056,.049,.030,0,-.030,-.049,-.056].map(z=>v3(0,0,z-.045)),[.006,.027,.047,.056,.047,.027,.006],[.80,.84,.89],0,{seg:12,sub:2}),kern:f=>{f.klinge(v3(0,-.05,0),v3(0,1,0),v3(1,0,0),.13,.12,.085,41)},schlaegel:f=>f.rohr([v3(0,0,.05),v3(.004,.01,-.06),v3(0,.0,-.17)],[.014,.017,.026],C.knochen,2,{seg:9,sub:5}),schaber:f=>f.klinge(v3(0,0,.02),v3(0,0,-1),v3(1,0,0),.085,.055,.014,17),stock:f=>f.rohr([v3(0,0,.35),v3(.01,.005,-.1),v3(0,0,-.75)],[.013,.014,.012],C.hell,0,{seg:9,sub:6,rau:.04}),loeffel:f=>{f.rohr([v3(0,0,.12),v3(0,.004,-.15),v3(0,0,-.42)],[.010,.011,.012],C.hell,0,{seg:8,sub:5});f.rohr([v3(0,0,-.40),v3(0,0,-.44),v3(0,0,-.50)],[.012,.033,.014],C.holz,0,{seg:9,sub:4,flach:.5})},schlauch:f=>f.rohr([v3(0,.0,.16),v3(0,-.02,.05),v3(0,-.03,-.08),v3(0,-.01,-.20),v3(0,0,-.26)],[.03,.085,.095,.035,.018],[.95,.70,.50],30,{seg:14,sub:6,uv:.5}),zweig:f=>f.rohr([v3(0,0,.12),v3(.008,.004,-.2),v3(0,0,-.55)],[.006,.007,.003],C.holz,0,{seg:6,sub:4}),figur:f=>{/* kleines Mammut, aus Knochen geschnitzt: steht auf y=0, Kopf nach -z */const K=C.knochen,D=[.30,.22,.13],r=(P,q,c=K,o={})=>f.rohr(P,q,c,2,{seg:10,sub:5,...o});r([v3(0,.040,.052),v3(0,.052,.030),v3(0,.061,.002),v3(0,.066,-.022),v3(0,.058,-.038)],[.010,.024,.027,.026,.014]);r([v3(0,.060,-.026),v3(0,.084,-.040),v3(0,.070,-.058),v3(0,.052,-.064)],[.016,.019,.017,.009]);r([v3(0,.060,-.062),v3(0,.040,-.074),v3(0,.018,-.074),v3(0,.008,-.064)],[.0085,.0068,.0052,.0036]);for(const s of[-1,1]){r([v3(s*.010,.054,-.062),v3(s*.020,.034,-.078),v3(s*.022,.030,-.100),v3(s*.011,.044,-.112)],[.0040,.0042,.0036,.0014],[.80,.76,.66],{seg:7});for(const z of[-.022,.034])r([v3(s*.013,.046,z),v3(s*.015,.022,z),v3(s*.015,0,z)],[.0125,.0095,.0110]);f.rohr([v3(s*.015,.066,-.036),v3(s*.021,.060,-.033),v3(s*.022,.050,-.031)],[.0040,.0085,.0040],K,2,{seg:8,sub:4,flach:.45});f.rohr([v3(s*.0135,.070,-.052),v3(s*.0175,.070,-.053)],[.0022,.0018],D,2,{seg:6})}r([v3(0,.050,.055),v3(0,.036,.064)],[.0034,.0018],K,{seg:6});for(let i=0;i<5;i++)f.rohr([v3(-.0262,.069,.022-.010*i),v3(-.0266,.056,.025-.010*i)],[.0012,.0009],D,2,{seg:5});for(let i=0;i<5;i++)f.rohr([v3(.0262,.069,.022-.010*i),v3(.0266,.056,.025-.010*i)],[.0012,.0009],D,2,{seg:5})}};
Object.assign(DING,WERKZEUG);
export class Sippe{
 // L: Lebende mit Koerper {name:Kennung,d:Datensatz,t:Figur,…}; tote: liegende Koerper bis zur Bestattung
 // stand(): liefert st.v5 und kommt vom Spiel, ohne Spiel (Filmskripte) stehen die sechs da; folgeMax: so viele koennen mitkommen
 constructor(S){this.S=S;this.L=[];this.tote=[];this.ab_=[];this.dm={};this.folgeMax=1;let v=null;this.stand=()=>v??=NEU5()}
 get wach(){return this.L.filter(p=>!p.t.weit)}
 // Wer bei schwacher Grafik keinen Koerper bekommt: in grossen Lagern stehen dann weniger Leute aus den Vierteln da
 sichtbar(L){const n={niedrig:36,mittel:64}[Q.name]||999;return L.length<=n?L:[...L].sort((a,b)=>(a.vt||0)-(b.vt||0)).slice(0,n)}
 // Viertel eines grossen Lagers (grosslager.js): V Plaene aus viertel.js, mehr weitere Orte (drauss0 …, ring0 …), relativ zum Lager
 viertel(V,mehr={}){for(const k in ORT)if(/V\d+_|^drauss|^ring|^feld/.test(k)&&!(k in mehr))delete ORT[k];Object.assign(ORT,mehr);this.V=V;for(const v of V)Object.assign(ORT,orteVon(v));
  for(const P of this.L){const da=P.d.vt&&this.V[P.d.vt-1]?'V'+(P.d.vt-1)+'_':'';if(P.platz&&(da?!P.platz.includes(da):/V\d+_/.test(P.platz)||!ORT[P.platz]))P.platz=P.zelt=null}if(this.L.length)this.plaetze()}
 wohnt(P){return P.d.vt?this.V?.[P.d.vt-1]:null}
 von(n){return this.L.find(p=>p.name===n)}
 // wer ein Amt ausuebt oder vertritt, null wenn niemand da ist
 mit(amt){return this.von(dienste(this.stand())[amt])||this.L.find(P=>P.d.amt===amt)||null}
 // wer mitgeht oder als Naechster mitginge
 gefaehrte(){const F=this.L.filter(P=>P.folge);return F.find(P=>P.fo.zu!=='heim')||F[0]||this.von(begleiter(this.stand())[0]?.id)||null}
 // Die sechs haben ihr festes Aussehen; nur Lumi waechst zwischen Kind und Frau ueber figur() mit den Koerpermassen ihres Alters
 bau(d){const S=this.S,W=S.W,[lx,lz]=W.lager,i=Object.keys(SECHS).indexOf(d.id),art=i>=0?i:6+(parseInt(d.id.replace(/\D/g,''))||0)%97,t=i>=0&&(d.modell==='kind'||istErwachsen(d))?S.mensch(lx,lz,0,null,d.modell,{haut:S.haeute?.[d.haut]||(d.haut==='haut_neva'?S.hautNeva:null),haar:d.haar,leder:d.leder,gr:d.gr}):figur(S,d,lx,lz);clanKleid(t,d);t.lodA=1;t.hand={L:null,R:null};t.posenTempo=11;
  const P={name:d.id,d,t,art,links:art%9===4,s:art*1.7,S:this,o:{gr:t.bild?.gr??d.gr,v:tempo(d)},dgr:d.gr,bild:t.bild?bildArt(d):d.modell+d.haut,yaw:0,t0:Math.random()*20,zu:'tat',tat:'steh',ort:null,nutz:{},H:{L:new V,R:new V},hand:{L:new V,R:new V},halt:halte,dg:{},nah:99,v:0,warm:1,sp:[0,-9999,.36]};
  P.sp.pers=1;W.sperren.push(P.sp);t.tu=(dt)=>this.person(P,dt);t.nach=()=>this.dinge(P);t.P=P;const w0=t.weg;t.weg=()=>{for(const k in P.dg)P.dg[k].weg();P.dg={};w0()};this.beiBau?.(P);return P}
 // Sitz am Feuer und Zelt vergeben: angestammte zuerst, dann freie, dann der Boden; Familien teilen ein Zelt
 plaetze(){for(const V of this.V||[]){const L=this.L.filter(P=>P.d.vt===V.nr+1),M=platzPlan(L.map(P=>P.d),V,Object.fromEntries(L.map(P=>[P.name,{platz:P.platz,zelt:P.zelt}])));for(const P of L)Object.assign(P,M[P.name])}
  const L=this.L.filter(P=>!this.wohnt(P)),sz=new Set(L.map(P=>P.platz)),frei=(n,k)=>reihe(n,k).find(x=>!sz.has(x)),gib=(P,x)=>{P.platz=x;sz.add(x)};
  for(const P of L){const w='sitz'+PLATZ[rolle(P.d)];if(!P.platz&&ORT[w]&&!sz.has(w))gib(P,w)}
  for(const P of[...L].sort((a,b)=>b.d.alter-a.d.alter))if(!P.platz)gib(P,frei('sitz',6)||frei('boden',BODEN.length)||this.weiter());
  const Z=['zelt1','zelt2','zelt3',...this.S.A?.stufe>1?['zelt5']:[],...this.S.A?.stufe>2?['zelt4']:[]],wer=z=>L.filter(P=>P.zelt===z).length;
  for(const P of L)if(!P.zelt&&SECHS[P.name])P.zelt=ZELT[rolle(P.d)];
  for(const P of L)if(!P.zelt){const nah=[P.d.partner,...P.d.eltern,...P.d.pflege||[]].map(id=>id&&this.von(id)?.zelt).find(Boolean);P.zelt=nah||Z.reduce((a,b)=>wer(b)<wer(a)?b:a)}}
 // Selbst die Felle reichen nicht: der naechste freie Fleck um das Feuer herum, einen Schritt von allem weg
 weiter(){const W=this.S.W,[lx,lz]=W.lager,A=this.wege,voll=Object.values(ORT);let p=null;
  for(let r=6;r<16&&!p;r+=.7)for(let i=0;i<40&&!p;i++){const w=i/40*PI*2,x=S_(w)*r,z=Math.cos(w)*r;if(z>3.5&&Math.abs(x)<1.1||x>9&&z>1)continue;const[a,b]=A?A.z(lx+x,lz+z):[0,0];
   if(!(A&&A.F[b*A.n+a])&&W.sperren.every(q=>q.pers||Math.hypot(q[0]-lx-x,q[1]-lz-z)>q[2]+.45)&&voll.every(o=>Math.hypot(o.x-x,o.z-z)>1))p=[x,z]}
  const[x,z]=p||[0,14+BODEN.length*.1],n='boden'+BODEN.length;BODEN.push([x,z]);ORT[n]={x,z,yaw:blick(x,z,0,0)};return n}
 // alle auf ihre Plaetze stellen (nach S.leere())
 // fest: feste Plaetze, {Kennung:{ort,tat}} oder Funktion P→{ort,tat}; nur: nur diese Kennungen
 // Wegeraster des Lagers; es waechst mit dem Ring (grosslager.js)
 wegeGross(){const W=this.S.W;const seite=Math.max(54,2*((W.plaetze[0].aussen||W.plaetze[0].ring||22.5)+5),2*Math.ceil((W.gross?.weite('clan')||0)+2));if(this.wege&&this.wege.seite!==seite)this.wege=null;this.wege??=new LagerWege(W,{seite,mehr:sp=>{const[lx,lz]=W.lager;for(const[x,z]of BEETE)for(const d of[-.6,-.2,.2,.6])sp(lx+x+d,lz+z,.68);SITZE.forEach((s,i)=>{sp(lx+s.x,lz+s.z,.38);const a=SITZE[i^1];/* Mitte und Ende des Stamms */for(const k of[.5,-.45])sp(lx+s.x+(a.x-s.x)*k,lz+s.z+(a.z-s.z)*k,.38)});W.gross?.meide('clan',sp)}});this.wege.baue()}
 auf({fest=null,nur=null}={}){const W=this.S.W;this.wegeGross();W.sperren=W.sperren.filter(q=>!q.pers);this.tote=[];this.ab_=[];this.alle=!nur;
  this.L=this.sichtbar(leute(this.stand(),'clan').filter(d=>stufe(d)!=='saeugling'&&(!nur||nur.includes(d.id)))).map(d=>this.bau(d));this.plaetze();
  for(const P of this.L){const z=typeof fest==='function'?fest(P):fest?.[P.name];if(z)P.fest=z;this.stelle(P,z||this.plan(P))}this.an=true}
 ab(){this.an=false;this.S.W.sperren=(this.S.W.sperren||[]).filter(q=>!q.pers);this.L=[];this.tote=[];this.ab_=[]}
 // ---- Kommen und Gehen ----
 // eine Person der Sippe bekommt einen Koerper; ort: 'zelt' oder [x,z] relativ zum Lager, von dort geht sie an ihre Arbeit
 dazu(d,{ort=null}={}){if(!this.an||d.tot||stufe(d)==='saeugling')return null;const da=this.von(d.id);if(da)return da;const P=this.bau(d),[lx,lz]=this.S.W.lager;this.L=[...this.L,P];this.plaetze();const z=this.plan(P);this.stelle(P,z);if(ort&&z.tat!=='schlaf'){const p=P.t.g.position,[x,y]=ort==='zelt'?[ORT[P.zelt].x,ORT[P.zelt].z]:ort;p.x=lx+x;p.z=lz+y;P.neu=z;P.t.sitzW=0;this.los(P)}return P}
 // Koerper entfernen. Darf auch aus der Schleife der Leute gerufen werden: weggeraeumt wird erst in raeume()
 fort(P){if(!P||this.ab_.includes(P))return;if(P.folge&&P.fo?.h)P.fo.h.von=null;P.folge=0;this.L=this.L.filter(q=>q!==P);this.tote=this.tote.filter(q=>q!==P);this.S.W.sperren=this.S.W.sperren.filter(q=>q!==P.sp);P.t.tu=null;P.t.weit=true;P.t.g.visible=false;if(P.t.w)P.t.w.visible=false;for(const k in P.dg)P.dg[k].visible=false;this.ab_.push(P)}
 // vor S.schritt gerufen, nie waehrend leuteSchritt
 raeume(){if(!this.ab_.length)return;const S=this.S;for(const P of this.ab_){for(const g of[...S.Ge.L])if(g.halt&&(g.halt===P||g.halt.P===P))S.Ge.weg(g);const i=S.leute.indexOf(P.t);if(i>=0){S.leute.splice(i,1);P.t.weg()}}this.ab_=[]}
 // aus Lebenden wird ein liegender Koerper: kein Plan, kein Gespraech, kein Hindernis; das Fallen macht leuteSchritt ueber t.lieg
 falle(P){this.L=this.L.filter(q=>q!==P);this.S.W.sperren=this.S.W.sperren.filter(q=>q!==P.sp);if(P.folge&&P.fo?.h)P.fo.h.von=null;P.folge=0;P.rede=0;P.weg=null;if(P.t.weit){this.fort(P);return}const t=P.t,v=t.v;t.tu=null;t.nach=null;t.sitzH=null;t.pol=null;t.hocke=0;t.hoch=0;for(const k in P.dg)P.dg[k].visible=false;if(this.S.falle)this.S.falle(t,{v});else{t.lieg??=0;if(t.w)t.w.visible=false}t.hand={};t.v=0;t.pose={};this.tote.push(P);while(this.tote.length>8)this.fort(this.tote[0])}
 // Koerper an die Datensaetze angleichen: wer neu dabei ist, kommt; wer fort ist, geht; wer waechst, bekommt einen neuen Koerper.
 // Hoechstens ein neuer Koerper je Aufruf
 gleiche(){if(!this.an||!this.alle)return;for(const P of this.L)if((P.d.tot||P.d.stamm!=='clan')&&!P.rede)this.fort(P);
  for(const d of this.sichtbar(leute(this.stand(),'clan').filter(d=>stufe(d)!=='saeugling'))){const P=this.von(d.id);if(!P){this.dazu(d,{ort:istErwachsen(d)?[0,Math.max(12.5,(this.S.W.plaetze[0].aussen||this.S.W.plaetze[0].ring||0)+4)]:'zelt'});return}P.o.v=tempo(d);if(P.dgr!==d.gr){P.dgr=d.gr;if(P.t.bild)P.o.gr=wachse(P.t,d);else{P.o.gr=d.gr;P.t.g.scale.setScalar(d.gr)}}
   if(P.bild!==(P.t.bild?bildArt(d):d.modell+d.haut)&&!P.folge&&!P.rede&&(P.zu==='fort'||P.nah>25)){const{platz,zelt}=P;this.fort(P);const Q=this.bau(d);Q.platz=platz;Q.zelt=zelt;this.L=[...this.L,Q];this.stelle(Q,this.plan(Q));return}}}
 // ---- Tagesplan ----
 plan(P){return this.baut(P)||this.verteile().get(P)||this.tagesplan(P)}
 // Solange am Lager eine Befestigung entsteht, arbeiten drei daran, drei weitere am Boot (befestigung.js und boot.js sagen, wo)
 baut(P){
  const W=this.S.W,U_=this.S.Uhr,h=U_.stunde;if(!W.wall||this.still||h<8||h>=18||U_.w[1]>.45)return null;
  const gr=this.L.some(q=>q.d.arbeit==='bau');if(gr&&P.d.arbeit!=='bau')return null;
  const nr=this.L.filter(q=>!q.folge&&!q.dienst&&istErwachsen(q.d)&&q.d.nieder==null&&(gr?q.d.arbeit==='bau':/^(kampf|sammeln|jagd|)$/.test(q.d.amt||''))).slice(0,gr?12:6).indexOf(P);if(nr<0)return null;
  const wall=W.wall.baustelle(nr%3),zelte=W.gross?.baustelle(nr%3),mehr=gr&&W.gross?.baustelle(nr%3+3),B=[wall,zelte,W.boot?.baustelle(nr%3),mehr].filter(Boolean),o=B[nr/3|0];if(!o||(o===wall||o===zelte||o===mehr)&&h>=12&&h<13)return null;
  const n='wall_'+o.k,[lx,lz]=W.lager;ORT[n]={...o,x:o.x-lx,z:o.z-lz};return{ort:n,tat:o.tat}}
 // Weg im Lager ueber das feine Raster; zur Bootswerft und zurueck durch das Tor und ueber das Tal
 bahn(ax,az,bx,bz){
  const g=this.wege,a=g.in(ax,az),b=g.in(bx,bz),r=a&&b?null:this.S.W.wegTal?.(a?'clan':[ax,az],b?'clan':[bx,bz])?.p;if(!r?.length)return g.suche(ax,az,bx,bz);
  const L=r.map(q=>[...q]);if(a)return[...g.suche(ax,az,...L[0]),...L.slice(1),[bx,bz]];if(b)return[...L,...g.suche(...L.at(-1),bx,bz)];return[...L,[bx,bz]]}
 // still: Trauertag, gesetzt von graeber.js
 // Vorhaben aller: Wollen zwei an denselben Ort, weicht der Spaetere in der Liste aus.
 // Haengt nur an Uhr und Liste, nicht daran, wer gerade wo steht: sonst liefe man hin und her
 verteile(){const M=new Map,weg=new Set,rest=[];
  for(const P of this.L){if(P.folge||P.dienst)continue;const z=this.tagesplan(P);if(z.tat!=='schlaf'&&weg.has(z.ort))rest.push([P,z]);else{weg.add(z.ort);M.set(P,z)}}
  for(const[P,z]of rest){const V=this.wohnt(P),L=V?null:STATT.find(([r])=>r.test(z.ort))?.[1],sitz={ort:P.platz,tat:P.platz.startsWith('sitz')?'sitz':'boden'};
   const frei=[...V?ersatz(V,z.ort,this.S.W.gross?.felder()).map(([ort,tat])=>({ort,tat})):L?L.map(ort=>({ort,tat:z.tat})):reihe('grund',GRUND.length).map(ort=>({ort,tat:'naeh'})),sitz].filter(a=>!weg.has(a.ort)),a=frei.find(a=>this.gl(a,P.neu||P.ziel))||frei[0]||sitz;
   weg.add(a.ort);M.set(P,a)}
  return M}
 tagesplan(P){const V_=this.wohnt(P);if(V_&&P.platz){const U=this.S.Uhr;return viertelTag(P.d,V_,{h:U.stunde,tag:U.tag,regen:U.w[1]>.45,kalt:U.w[3]>.6,still:this.still,schnee:this.S.schneetier&&ORT.schnee0?ORT.schnee4?7:4:0,gefahr:!!this.stand().alarm,platz:P.platz,zelt:P.zelt,felder:this.S.winter?null:this.S.W.gross?.felder()})}
  const U_=this.S.Uhr,h=U_.stunde,reg=U_.w[1]>.45||U_.w[3]>.6,n=rolle(P.d),sz=P.platz,unten=!sz.startsWith('sitz'),k=Math.floor(h*2+P.art*.37);
  // An den Beeten und Kraeutern arbeitet niemand im Regen (der giesst selbst) und niemand im Schnee: dann ins Zelt oder ans Feuer
  const z=(ort,tat)=>{if(/^(beet|kraut)/.test(ort)){if(reg)return schlaf;if(this.S.winter){ort=sz;tat='sitz'}}if(this.still){if(tat==='erzaehl')tat='sitz';if(tat==='spiel'||tat==='huepf'||tat==='wirf'){ort=sz;tat='sitz'}}return{ort,tat:unten&&ort===sz?tat==='ess'?'bodenEss':'boden':tat}},schlaf=z(P.zelt,'schlaf');
  if(n==='aelteste'){if(h<5.8||h>=21.7)return schlaf;if(h<8||h>=12&&h<13)return z(sz,h>=12?'ess':'sitz');if(h<17)return reg?schlaf:z('matte','naeh');return z(sz,h>18.5?'erzaehl':'sitz')}
  if(n==='heilkunde'){if(h<6||h>=21.9)return schlaf;if(h<6.6)return z(sz,'sitz');if(h<8.2)return z('beet'+(k%8),'giess');if(h<12)return z('beet'+((k*3)%8),'jaet');if(h<13)return z(sz,'ess');if(h<16)return z('kraut','reib');if(h<18)return z('beet'+((k*5)%8),k%2?'giess':'jaet');return z(sz,'sitz')}
  if(n==='steinschlag'){if(h<6.4||h>=22)return schlaf;if(h<7.4)return z(sz,'sitz');if(h>=12&&h<13)return z(sz,'ess');if(h<18)return h>10&&h<10.6?z('holz','leg'):z('werk','schlag');return z(sz,h<19.2?'ess':'sitz')}
  if(n==='jagd'){if(h>=1.5&&h<6.2)return schlaf;if(h<1.5||h>=20.4)return z('wache','wache');if(h<7.2)return z(sz,'sitz');if(h<9.5)return z('rund'+(Math.floor(h*4)%5),'wache');if(h<12)return z('schnitz','schnitz');if(h<13)return z(sz,'ess');if(h<15)return z('gestell','haeng');if(h<18)return z('rund'+(Math.floor(h*4)%5),'wache');return z(sz,h<19.2?'ess':'sitz')}
  if(n==='feuer'){if(h<5.4||h>=22)return schlaf;if(h<8)return z('topf','ruehr');if(h<11)return z('rahmen','schab');if(h<12.2)return z('topf','ruehr');if(h<13)return z(sz,'ess');if(h<14.5)return z('holz','leg');if(h<16.5)return z('rahmen','schab');if(h<17.4)return z('spiess','spiess');if(h<18.8)return z('topf','ruehr');return z(sz,h<20?'ess':'sitz')}
  if(n==='kampf'){if(h<5.6||h>=22)return schlaf;if(h<7)return z(sz,'sitz');if(h<10)return z('rund'+((Math.floor(h*3)+P.art)%5),'wache');if(h<12)return z('holz2','spalten');if(h<13)return z(sz,'ess');if(h<15)return z('gestell','haeng');if(h<18)return z('wache2','wache');return z(sz,h<19.2?'ess':'sitz')}
  if(n==='sammeln'){if(h<6||h>=(stufe(P.d)==='alt'?21.2:22))return schlaf;if(h<6.8)return z(sz,'sitz');if(h<9)return z('beet'+((k*5+P.art)%8),'giess');if(h<12)return stufe(P.d)==='alt'?z('grund0','naeh'):z('gestell','haeng');if(h<13)return z(sz,'ess');if(h<15.5)return z('kraut','reib');if(h<18)return z('beet'+((k*3+P.art)%8),'jaet');return z(sz,h<19.2?'ess':'sitz')}
  if(n==='jugend'){if(h<6.5||h>=21.3)return schlaf;if(h<7.3)return z(sz,'sitz');if(h<9)return z('beet'+((k+P.art)%8),'giess');if(h<10.5)return z('holz2','spalten');if(h>=12&&h<13||h>=18)return z(sz,h<13||h<19.2?'ess':'sitz');if(reg)return schlaf;if(h<12||h>=15&&h<16.5)return z('spiel'+((Math.floor(h*2)+P.art)%5),'spiel');return h<15?z('beet'+((k*3+P.art)%8),'jaet'):z('holz2','spalten')}
  if(h<7.3||h>=20.6)return schlaf;if(h>=12&&h<13||h>=18)return z(sz,h>=19.6||h<13&&h>12.6?'sitz':'ess');if(reg)return schlaf;if(this.S.schneetier&&ORT.schnee4&&(Math.floor(h*2.5)+P.art)%3===0)return z('schnee'+(4+P.art%3),'wirf');return z(this.S.schneetier&&ORT.schnee0?'schnee'+((Math.floor(h*2)+P.art)%4):'spiel'+((Math.floor(h*3)+Math.max(0,P.art-5))%5),Math.floor(h*3)%4===1?'huepf':'spiel')}
 gl(a,b){return a&&b&&a.ort===b.ort&&a.tat===b.tat}
 // sofort hinstellen
 stelle(P,z){z=this.gibts(P,z);const[lx,lz]=this.S.W.lager,o=ORT[z.ort],sz=SITZT[z.tat]&&o.h;P.ziel=z;P.ort=o;P.tat=z.tat;P.weg=null;const p=P.t.g.position;p.x=lx+o.x;p.z=lz+o.z;P.yaw=o.yaw;P.t.g.rotation.y=o.yaw;P.zu=z.tat==='schlaf'?'fort':'tat';P.t.weit=z.tat==='schlaf';P.t.g.visible=!P.t.weit;P.h=o.h||.5;P.t.sitzH=sz?o.h:null;if(sz)P.t.sitzW=1;P.v=0;P.tatT=0}
 geh(P,z){P.neu=z;if(P.zu==='tat'){P.zu='auf';P.zT=0}else if(P.zu==='fort'){const[lx,lz]=this.S.W.lager,o=this.woher(P);P.t.g.position.x=lx+o.x;P.t.g.position.z=lz+o.z;P.yaw=o.yaw+PI;P.t.weit=false;P.t.g.visible=true;this.los(P)}else this.los(P)}
 // Wo jemand ohne sichtbaren Koerper wieder auftaucht: draussen, wenn er dort jagt, sonst am Zelt
 woher(P){return/^drauss/.test(P.ziel?.ort||'')&&ORT[P.ziel.ort]||ORT[P.zelt]}
 // Den Platz gibt es nicht mehr (Schneemammut geschmolzen, Feld oder Posten weg): zurueck an den eigenen
 gibts(P,z){if(z&&ORT[z.ort])return z;const ort=ORT[P.platz]?P.platz:'sitz0';return{ort,tat:ort.startsWith('sitz')?'sitz':'boden'}}
 los(P){const z=this.gibts(P,P.neu||P.ziel),o=ORT[z.ort],[lx,lz]=this.S.W.lager,p=P.t.g.position;P.ziel=z;P.neu=P.flug=null;P.ort=o;P.weg=this.bahn(p.x,p.z,lx+(o.ax??o.x),lz+(o.az??o.z));P.zu='geh';P.t.sitzH=null;P.zT=0}
 // Hand haelt ein Ding; d: Richtung im Raum der Figur
 dinge(P){const t=P.t;for(const s of'LR')t.punkt('vC'+s,P.hand[s],.85);for(const k in P.dg)P.dg[k].visible=false;if(t.weit)return;
  if(P.nah<40){const hole=n=>P.dg[n]??=this.S.Gr.griff(this.dingGeo(n));for(const s of'LR'){const e=P.greif?.[s];if(e&&(t.hw?.[s]??0)>=.5)lege(P,t,s,e,hole,P.o.gr,P.yaw)}legeVorn(P,t,hole,P.o.gr,this.S.W)}
  if(t.wa&&t.w){t.w.visible=!t.weit&&P.nah<170&&!P.boot5;if(!P.boot5)Gf.lage(P)}}
 dingGeo(n){const S=this.S;let g=this.dm[n];if(!g){if(n==='speer')g=S.Ge.sp;else if(n==='pfeil')g=S.Ge.pf;else{const f=new Form;DING[n](f);g=f.geo()}this.dm[n]=g}return g}
 // ein eigenes Netz fuer Dinge, die irgendwo stehen; was jemand in der Hand hat, sammelt schar.js (Griffe)
 ding(n){const S=this.S,m=teil(this.dingGeo(n),S.mat,0,1,3);m.frustumCulled=true;S.K.S.add(m);return m}
 // ---- je Person und Bild ----
 person(P,dt){const S=this.S,t=P.t,[lx,lz]=S.W.lager,p=t.g.position,J=S.J,C=S.K.C.position;P.t0+=dt;P.nah=Math.hypot(p.x-C.x,p.z-C.z);P.vorn=null;if((P.dienst||P.folge)&&P.fest_){P.fest_=0;t.fuss=t.ver=null;t.posenTempo=11}if(P.dienst){P.dienst(P,dt);P.sp[0]=p.x;P.sp[1]=p.z;return}if(P.folge){this.folge(P,dt);P.sp[0]=0;P.sp[1]=-9999;return}
  // Aufgabe nach der Uhr
  P.pT=(P.pT??Math.random())-dt;if(P.pT<0&&!P.rede){P.pT=.8+Math.random()*.6;const z=P.fest||this.plan(P);if(!this.gl(z,P.neu||P.ziel)&&(P.tatT>6||P.zu==='fort'||P.zu==='geh'))this.geh(P,z)}
  const pose={},H=P.H;P.nutz={};P.greif={};P.sitz=null;P.hocke=0;P.fuss=P.ver=null;P.tempo=0;t.hoch=0;let vz=0;const o=P.ort;
  if(P.zu==='fort'){P.tatT+=dt;P.sp[1]=-9999;return}
  if(P.zu==='auf'){P.zT+=dt;const D=o.ax!==undefined?.9:.7,k=Math.min(1,P.zT/D);t.sitzH=null;if(o.ax!==undefined){const q=huefte(k);p.x=lx+o.x+(o.ax-o.x)*q;p.z=lz+o.z+(o.az-o.z)*q}if(k>=1)P.rede?this.halt_(P):this.los(P)}
  else if(P.zu==='geh'){const w=P.weg[0];if(!w){P.zu='dreh'}else{const dx=w[0]-p.x,dz=w[1]-p.z,d=Math.hypot(dx,dz),letz=P.weg.length===1;if(d<(letz?.10:.35)){P.weg.shift()}else{const a=Math.atan2(dx,dz),dy=dw(P.yaw,a);P.yaw+=kl(dy,-dt*4.2,dt*4.2);vz=P.o.v*(P.eile||1)*kl(1.25-Math.abs(dy)*.9,.12,1);if(letz)vz=Math.min(vz,d*2.6+.25);
     // dem Spieler und den anderen ausweichen; wer sich gegenseitig aufhaelt, geht nach 1,6 s am anderen vorbei
     let aus=0;P.vorbei=(P.vorbei||0)-dt;const wei=(x,z,r,vorbei)=>{const ex=x-p.x,ez=z-p.z,e=Math.hypot(ex,ez);if(e<r&&e>1e-3){const vor=(ex*S_(P.yaw)+ez*Math.cos(P.yaw))/e;if(vor>.2){aus+=(1-e/r)*(ex*Math.cos(P.yaw)-ez*S_(P.yaw)>0?-1:1);vz*=vorbei?.8:kl((e-.55)/.6,0,1)}}};if(J.an)wei(J.p.x,J.p.z,1.3);for(const q of this.L)if(q!==P&&!q.t.weit)wei(q.t.g.position.x,q.t.g.position.z,.95,P.vorbei>0);P.stau=vz<.12?(P.stau||0)+dt:0;if(P.stau>1.6){P.stau=0;P.vorbei=.9;aus=1;vz=.6}
     if(letz)aus*=kl(d/.9-.1,0,1);// kurz vor dem Ziel nicht mehr ausweichen, sonst kreist man darum
     p.x+=(S_(P.yaw)*vz+Math.cos(P.yaw)*aus*.8)*dt;p.z+=(Math.cos(P.yaw)*vz-S_(P.yaw)*aus*.8)*dt}}}
  if(P.zu==='dreh'){const dy=dw(P.yaw,o.yaw);P.yaw+=kl(dy,-dt*4,dt*4);if(P.ziel.tat==='schlaf'){const q=P.zT+=dt,tr=o.tuer;p.x+=(lx+tr[0]-p.x)*dt*1.2;p.z+=(lz+tr[1]-p.z)*dt*1.2;vz=.6;if(q>1.1){P.zu='fort';P.tatT=0;t.weit=true;t.g.visible=false;for(const k in P.dg)P.dg[k].visible=false;return}}else if(Math.abs(dy)<.10){P.zu='hin';P.zT=0;P.h=o.h||.5}}
  if(P.zu==='hin'){P.zT+=dt;if(o.ax!==undefined){const k=Math.min(1,P.zT/.9),q=huefte(k);t.sitzH=o.h;p.x=lx+o.ax+(o.x-o.ax)*q;p.z=lz+o.az+(o.z-o.az)*q;TAT.sitz(P,pose,H);if(k>=1)P.zu='tat'}else P.zu='tat';P.tat=P.ziel.tat;P.tatT=0}
  if(P.zu==='tat'){P.tatT+=dt;const st=SITZT[P.tat],un=UNTEN[P.tat];if(P.wen)zuwenden(P,o.yaw,P.rede?Math.atan2(J.p.x-p.x,J.p.z-p.z):undefined,st&&/^sitz/.test(P.ziel.ort)?AMSTAMM:null,dt,un?2.3:st?1.9:3);else P.yaw+=kl(dw(P.yaw,o.yaw),-dt*3,dt*3);TAT[P.rede||P.wen>.5?st?'sitz':un?'boden':'steh':P.tat](P,pose,H,dt);if(un&&P.wen)kniehub(P,pose,dt);if(P.wen&&st&&/^sitz/.test(P.ziel.ort))beinevorn(P,pose,o.yaw);t.sitzH=st&&o.h?o.h:P.sitz}
  // Gruss und Gesten im Gespraech
  if(P.gruss>0){P.gruss-=dt;const q=ss(P.gruss,0,.3)*(1-ss(P.gruss,1.3,1.6)),h=(t.sitzW>.5?(t.sitzH||.5)-.95:0);H.R.set(-.30,1.45+h+.02*S_(P.t0*9),.26);if(q>.1)P.nutz.R=1;P.greif.R=null}
  if(P.rede){const w=P.t0*1.3,h=(t.sitzW>.5?(t.sitzH||.5)-.95:0),a=.5+.5*S_(w*.6);H.L.set(.19+.05*S_(w),1.08+h+.10*a,.30+.05*S_(w*.8));P.nutz.L=1;P.greif={};pose.kopf=[0,0,0];if(UNTEN[P.tat]){pose.lende=[.05,0,0];pose.brust=[.06,0,0]}}
  kehre(P,pose,H,dt);gleite(P,P.gruss>0?'gruss':P.rede?'rede':P.zu+P.tat,dt);
  // Blick
  const dJ=J.an?Math.hypot(J.p.x-p.x,J.p.z-p.z):99;let bl=null;const vw=Math.abs(dw(P.yaw,Math.atan2(J.p.x-p.x,J.p.z-p.z)));if(J.an&&dJ<(P.rede?6:Math.max(3.4,this.ehre||0))&&(vw<2||P.rede)){const e=b_.set(J.p.x-p.x,(J.p.y+1.62-.66*J.hock)-(p.y+(t.sitzW>.4?1.12:1.6)*P.o.gr),J.p.z-p.z).normalize();bl=e;if(!P.gsehn&&dJ<(this.ehre||3.2)&&vw<(this.ehre?1.8:1.2)&&!P.rede&&P.zu==='tat'){P.gsehn=1;P.gruss=1.6;this.beiGruss?.(P)}}else if(dJ>17)P.gsehn=0;
  // Steht ein Zeichen am Himmel, schauen sie immer wieder hinauf
  const ze=this.S.Uhr?.zei;if(!bl&&ze?.s>.35&&P.zu==='tat'&&!/schlaf|lieg/.test(P.tat)&&S_(P.t0*.45+p.x*3)>-.15)bl=ze.art==='finsternis'?b_.copy(U.uSonne.value):b_.set(.15,.75,-.62);
  if(!bl&&P.zu==='tat'&&/^(sitz|ess|boden)/.test(P.tat)){const e=this.L.find(q=>q.tat==='erzaehl'&&q.zu==='tat');if(e&&e!==P){const q=e.t.g.position;bl=b_.set(q.x-p.x,.1,q.z-p.z).normalize()}else bl=b_.set(lx-p.x+zf(0,0),-.35,lz-p.z).normalize()}
  if(bl&&P.kehr)P.rede?blickzu(P,bl):bl.applyAxisAngle(OBEN,-P.kehr);t.o={blick:bl};P.v=vz;t.v+=(vz-t.v)*(1-Math.exp(-dt*7));t.pose=pose;t.hocke=(t.hocke||0)+((P.hocke||0)-(t.hocke||0))*(1-Math.exp(-dt*5));t.hand.L=P.nutz.L?H.L:null;t.hand.R=P.nutz.R?H.R:null;t.g.rotation.y=P.yaw;P.sp[0]=p.x;P.sp[1]=p.z;fest(P,t,dt)}
 // ---- Begleitung ----
 folge(P,dt){Gf.folge(this,P,dt)}
 // mehr als folgeMax gehen nicht mit: wer am laengsten dabei ist, geht heim. Liefert, wer heimgeht
 komm(P=this.gefaehrte()){if(!P||!istErwachsen(P.d)||P.d.tot)return[];const F=this.L.filter(q=>q.folge&&q!==P&&q.fo.zu!=='heim').sort((a,b)=>b.fo.t-a.fo.t),weg=F.slice(0,Math.max(0,F.length+1-this.folgeMax));for(const q of weg)Gf.heim(this,q);this.stand().gefaehrte=P.name;Gf.komm(this,P);return weg}
 heim(P=this.gefaehrte()){if(P)Gf.heim(this,P)}
 da(P){Gf.ende(this,P,true)}
 treibe(P=this.gefaehrte()){return P?Gf.treibe(this,P):'treibAllein'}
 // Fuer Kampf, Fest und Trauer: solange tu gesetzt ist, bewegt nur tu(P,dt) die Person, Tagesplan und Begleitung ruhen.
 // Der eigene Weg geht ueber this.wege oder W; frei() schickt sie von dort, wo sie steht, wieder an ihre Arbeit
 dienst(P,tu){if(P.dienst){P.dienst=tu;return}if(P.fo?.K?.art)P.fo.K.raeume();if(P.zu==='fort'){const[lx,lz]=this.S.W.lager,o=ORT[P.zelt],p=P.t.g.position;p.x=lx+o.x;p.z=lz+o.z;P.t.weit=false;P.t.g.visible=true}
  P.dienst=tu;P.weg=null;P.neu=null;P.zuvor=null;P.t.sitzH=null;P.t.hoch=0;P.t.hocke=0;P.t.pose={};P.t.hand={L:null,R:null};P.greif={};for(const k in P.dg)P.dg[k].visible=false}
 // z={ort,tat}: sie ist schon dort und macht das, von da an gilt wieder der Tagesplan
 frei(P,z=null){if(!P.dienst)return;P.dienst=null;P.gang_=null;P.t.tu=dt=>this.person(P,dt);P.t.nach=()=>this.dinge(P);P.yaw=P.t.g.rotation.y;if(P.folge)return;if(z){z=this.gibts(P,z);const o=ORT[z.ort];P.ziel=z;P.ort=o;P.tat=z.tat;P.zu='tat';P.tatT=3;P.weg=null;P.neu=null;P.h=o.h||.5;return}P.neu=this.plan(P);this.los(P)}
 // Fuer Dienste: ein Schritt auf dem Weg nach (x,z), Weltkoordinaten. true, wenn sie angekommen ist (naeher als nah). v: Tempo
 gang(P,dt,x,z,v=P.o.v,nah=.2){const t=P.t,p=t.g.position,J=this.S.J;let G=P.gang_;if(!G||Math.hypot(G.x-x,G.z-z)>.7&&(G.alt+=dt)>.4)G=P.gang_={x,z,alt:0,L:this.wege.suche(p.x,p.z,x,z)};
  const da=Math.hypot(x-p.x,z-p.z)<nah;let vz=0;P.yaw=t.g.rotation.y;while(!da&&G.L.length>1&&Math.hypot(G.L[0][0]-p.x,G.L[0][1]-p.z)<.35)G.L.shift();const w=G.L[0];
  if(!da&&w){const dx=w[0]-p.x,dz=w[1]-p.z,d=Math.hypot(dx,dz);if(d<.12)G.L.shift();else{const dy=dw(P.yaw,Math.atan2(dx,dz));P.yaw+=kl(dy,-dt*4.6,dt*4.6);vz=v*kl(1.25-Math.abs(dy)*.9,.12,1);if(G.L.length===1)vz=Math.min(vz,d*2.6+.25);let aus=0;P.vorbei=(P.vorbei||0)-dt;const wei=(a,b,r,vorbei)=>{const ex=a-p.x,ez=b-p.z,e=Math.hypot(ex,ez);if(e<r&&e>1e-3&&(ex*S_(P.yaw)+ez*Math.cos(P.yaw))/e>.2){aus+=(1-e/r)*(ex*Math.cos(P.yaw)-ez*S_(P.yaw)>0?-1:1);vz*=vorbei?.8:kl((e-.5)/.6,0,1)}};if(J.an)wei(J.p.x,J.p.z,1.2);for(const q of this.L)if(q!==P&&!q.t.weit)wei(q.t.g.position.x,q.t.g.position.z,.9,P.vorbei>0);P.stau=vz<.12?(P.stau||0)+dt:0;if(P.stau>1.6){P.stau=0;P.vorbei=.9;aus=1;vz=.6}
    p.x+=(S_(P.yaw)*vz+Math.cos(P.yaw)*aus*.8)*dt;p.z+=(Math.cos(P.yaw)*vz-S_(P.yaw)*aus*.8)*dt}}
  t.sitzH=null;t.hoch=0;t.v+=(vz-t.v)*(1-Math.exp(-dt*7));t.g.rotation.y=P.yaw;return da}
 zumir(P=this.gefaehrte()){if(P?.folge)Gf.stell(this,P)}
 // naechste Person zum Ansprechen
 naechste(J){let b=null,bw=9;for(const P of this.L){if(P.t.weit||P.dienst||P.d.nieder!=null)continue;const w=gemeint(J,P,2.5);if(w>=bw)continue;const p=P.t.g.position,dx=p.x-J.p.x,dz=p.z-J.p.z;if(P.zu==='tat'&&P.tat==='schab'&&-(dx*S_(P.yaw)+dz*Math.cos(P.yaw))/Math.hypot(dx,dz)>.45)continue;bw=w;b=P}return b}
 // wer gerade aufsteht oder sich setzt, macht das erst fertig (person)
 rede(P,an){P.rede=an?1:0;if(an){P.wen=1;if(P.zu==='geh'||P.zu==='dreh')this.halt_(P)}else if(P.zuvor){P.neu=P.zuvor;P.zuvor=null;this.los(P)}}
 halt_(P){P.zuvor=P.neu||P.ziel;P.neu=null;P.zu='tat';P.tat='steh';P.ort={...P.ort,x:0,z:0,ax:undefined,h:undefined,yaw:P.yaw};P.weg=null}
 beiSchlag(P){const S=this.S;if(P.nah<32){S.ton.spiel('stein'+(Math.random()*2|0),.55,P.hand.L,zf(.9,1.12));if(P.nah<16)for(let i=0;i<4;i++)S.P.neu({art:0,x:P.hand.L.x,y:P.hand.L.y,z:P.hand.L.z,vx:zf(-.7,.7),vy:zf(.1,.9),vz:zf(-.7,.7),g:9,s0:.006,s1:.004,l:.4,a:.8,c:[.25,.24,.23]})}}
 beiSchab(P,v,r){if(P.nah<18)this.S.ton.spiel('schaben',v,P.hand.R,r*zf(.92,1.08))}
 // Ein Hieb, Stich oder Wurf sitzt (arbeit.js): Ton und was davonfliegt. x,y,z im Raum der Figur
 beiWerk(P,art,x,y,z){if(P.nah>60)return;const S=this.S,g=P.o.gr,c=Math.cos(P.yaw),s=S_(P.yaw),p=P.t.g.position,q=c_.set(p.x+(x*c+z*s)*g,p.y+y*g,p.z+(z*c-x*s)*g),nah=P.nah<20,ton=(n,v,h)=>S.ton.spiel(n,v,q,h*zf(.93,1.07)),
  erde=(n,vx,vy,vz,b)=>{for(let i=0;i<n;i++)S.P.neu({art:0,x:q.x+zf(-b,b),y:q.y+zf(0,b),z:q.z+zf(-b,b),vx:vx+zf(-.5,.5),vy:vy+zf(-.3,.6),vz:vz+zf(-.5,.5),g:9.4,s0:zf(.010,.026),s1:.010,l:.75,a:.95,ein:.01,c:[.13,.09,.06]})};
  if(art==='hacken'){ton('treffer_holz',.42,1.12);if(nah)S.P.spaene(q,5)}
  else if(art==='spalten'){ton('treffer_holz',.62,.86);ton('knacks'+(Math.random()*3|0),.3,1.1);if(nah)S.P.spaene(q,9)}
  else if(art==='hammer'){ton('treffer_holz',.5,.74);if(nah)S.P.spaene(q,1)}
  else if(art==='stampfen'){ton('treffer_boden',.5,.72);if(nah){erde(3,0,.7,0,.10);S.P.staub(q.x,q.y,q.z,.25)}}
  else if(art==='stechen')ton('graben',.34,1);
  else if(art==='werfen'){ton('treffer_boden',.2,1.25);if(nah)erde(9,c*1.1,.3,-s*1.1,.09)}
  else if(art==='binden')ton('schaben',.16,.7);
  else if(art==='hecke')ton('knacks'+(Math.random()*3|0),.2,1.3);
  else if(art==='legen')ton('treffer_holz',.24,.66)}
 beiZupf(P){if(P.nah<16)this.S.ton.spiel('pfluecken'+(Math.random()*2|0),.35,P.hand.R)}
}
const a_=new V,b_=new V,c_=new V,OBEN=new V(0,1,0),VORN=new V(0,0,-1);
// Bei der Arbeit stehen beide Fuesse fest, das Becken arbeitet darueber (P.ver), und die Haltung folgt den Schlaegen ohne Verzug (P.tempo)
export function fest(P,t,dt){const f=P.fuss,an=f&&t.v<.35;P.fest_=an?1:0;if(an){const q=P.stand_??={L:new V,R:new V};q.L.set(f[0],0,f[1]);q.R.set(f[2],0,f[3]);t.fuss=q;t.ver=P.ver}else t.fuss=t.ver=null;t.posenTempo=P.tempo?t.posenTempo+(P.tempo-t.posenTempo)*(1-Math.exp(-dt*3)):11}
function halte(P,s,n,d){P.greif[s]=[n,d]}
export {ORT,TAT};
