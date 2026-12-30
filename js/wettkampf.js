// Kraeftemessen: Bogenschiessen, Speerwurf oder Wettlauf gegen Jaeger des eigenen Clans und gegen Fremde in Frieden oder Bund.
//
// Drei Scheiben aus Fell stehen verschieden weit weg; die nahe zaehlt einfach, die mittlere doppelt, die ferne dreifach (Mitte 3, Ring 2, Rand 1).
// Abwechselnd schiessen, der Gegner mit echten Geschossen. Waehrenddessen trifft kein Geschoss Menschen (S.Ge.sport).
// Wettlauf: vom Stamm am Boden zum Pfahl und zurueck, 68 m. Wer dauernd rennt, geraet ausser Atem (jaeger.js), der Gegner ebenso.
// Stand v5.wettkampf={siege,best:{bogen,speer,lauf in Sekunden},tag:{Kennung:Tag}}. Nur allein oder beim Gastgeber ohne Gaeste.
import {T} from './kern.js';import {Form,C as F,v3,teil} from './form.js';import {RI} from './lager.js';import {Kampfart,BOGENDREH} from './kampf.js';
import {istErwachsen} from './personen.js';import {V5} from './anschluss.js';import {ansehen} from './rang.js';import * as G from './segen.js';import {Z} from './zeichen.js';
const V=T.Vector3,kl=T.MathUtils.clamp,hyp=Math.hypot,PI=Math.PI,dw=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const tx=(k,...a)=>C.t('v12.wettkampf.'+k,...a);
export const ART={bogen:{n:5,typ:'pfeil',weit:[13,23,33],wa:'bogen'},speer:{n:4,typ:'speer',weit:[8,13,18],wa:'speer'},lauf:{lauf:1,n:1,weit:[34]}};
const R=.62,HOCH=1.22,SEIT=[-2.3,.2,2.7],NEBEN=1.9,PFAHL=.95,NAH=1.7;
Z.fahne12??='<svg class="bild" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 21.500V3M7 4h10.500l-3.200 3.600 3.200 3.600H7"/></svg>';
let C=null,an=false,W=null,laedt=0;const reste=[];
const v5=()=>C.v5();
export function stand(v){let w=v.wettkampf;if(!w||typeof w!=='object'||Array.isArray(w))w=v.wettkampf={siege:0,best:{},tag:{}};for(const k of['best','tag'])if(!w[k]||typeof w[k]!=='object')w[k]={};if(!(w.siege>=0))w.siege=0;return w}
// Punkte fuer einen Treffer r Meter neben der Mitte von Scheibe i, 0 daneben
export const punkte=(r,i)=>r>R?0:(r<R*.30?3:r<R*.66?2:1)*(i+1);

// ---------- Bahn suchen ----------
// Freie Bahn der Laenge L ab (x,z) in Richtung a: trocken, kein Baum, kein Fels, keine Wand, die Scheiben zu sehen
function bahnFrei(x,z,a,L){const Wl=C.W,s=Math.sin(a),c=Math.cos(a),y0=Wl.hoehe(x,z)+1.45,y1=Wl.hoehe(x+s*L,z+c*L)+.75;if(Math.abs(y1-y0)>L*.16)return false;let frei=true;
 for(let d=-3;d<=L+3&&frei;d+=2){const px=x+s*d,pz=z+c*d;if(Wl.hw(px,pz)<.35)return false;if(d>1&&d<L-1&&Wl.hoehe(px,pz)>y0+(y1-y0)*d/L-.45)return false;
  Wl.stamm(px,pz,3.6,(tx_,tz,r)=>{if(hyp(tx_-px,tz-pz)<r+3.1)frei=false});if(frei)Wl.felsNah(px,pz,5,f=>{if(hyp(f.x-px,f.z-pz)<f.r+2.7)frei=false});
  if(frei)for(const q of Wl.sperren||[])if(!q.pers&&hyp(q[0]-px,q[1]-pz)<(q[2]||0)+2.6){frei=false;break}
  if(frei)for(const p of Wl.plaetze||[])if(hyp(p.x-px,p.z-pz)<(p.aussen||p.ring||20)+3){frei=false;break}}
 if(frei&&Wl.wall?.wand?.(new V(x,y0,z),new V(x+s*L,y0,z+c*L)))frei=false;return frei}
// m.r, m.w: so weit draussen und in dieser Richtung zuerst suchen (Grosses Treffen)
export function suche(m,L){const p=(C.W.plaetze||[]).find(q=>hyp(q.x-m.x,q.z-m.z)<4),r0=m.r||(p?.aussen||p?.ring||22)+7,start=m.w??Math.random()*2*PI;
 for(const r of[r0,r0+8,r0+17,r0+28,r0+42])for(let i=0;i<24;i++){const w=start+(m.r?(i%2?1:-1)*(i+1>>1):i)*PI/12,x=m.x+Math.sin(w)*r,z=m.z+Math.cos(w)*r;for(const e of[0,.55,-.55,1.15,-1.15])if(bahnFrei(x,z,w+e,L))return{x,z,a:w+e}}
 return null}

// ---------- Scheiben ----------
// Gespanntes Fell in einem Reifen auf drei Beinen, mit Ocker und Kohle bemalt
function scheibe(f,o,n){const u=v3(0,1,0).cross(n).normalize(),h=n.clone().cross(u).normalize(),um=(r,w,t=0)=>o.clone().addScaledVector(u,Math.cos(w)*r).addScaledVector(h,Math.sin(w)*r).addScaledVector(n,t),ring=(r,d,c,m,t,fl=1)=>f.rohr(Array.from({length:25},(_,i)=>um(r,i/24*2*PI,t)),d,c,m,{seg:6,sub:2,flach:fl,deckel:0});
 f.platte((a,b)=>um(Math.max(.002,b*R),a*2*PI,.03*(1-b*b)),40,6,[.60,.50,.36],1);ring(R+.015,.026,F.holz,0,-.01);
 for(let i=0;i<20;i++){const w=i/20*2*PI;f.wickel(um(R-.035,w,.012),um(R+.045,w,-.005),.012,2,.004,F.sehne)}
 ring(R*.66,.020,[.10,.085,.075],1,.026,.4);ring(R*.30,.018,F.ocker,1,.034,.4);f.platte((a,b)=>um(Math.max(.002,b*R*.13),a*2*PI,.036),16,2,F.ocker,1);
 const y=C.W.hoehe(o.x,o.z),fuss=(a,b,z)=>{const p=o.clone().addScaledVector(u,a).addScaledVector(n,b);p.y=C.W.hoehe(p.x,p.z)-.12;f.rohr([p,p.clone().lerp(z,.5),z],[.032,.028,.022],[.82,.68,.54],RI,{seg:8,sub:4,uv:.3,rau:.05})};
 fuss(-.55,-.02,o.clone().addScaledVector(n,-.17).setY(y+HOCH+R+.22));fuss(.55,-.02,o.clone().addScaledVector(n,-.17).setY(y+HOCH+R+.22));fuss(0,-.95,o.clone().addScaledVector(n,-.21).setY(y+HOCH+R+.18))}
// Pfahl zum Umkehren: Ockerbaender, oben ein Fellstreifen
function pfahl(f,x,z,s,c){const y=C.W.hoehe(x,z),o=(h,a=0,e=0)=>v3(x+c*a+s*e,y+h,z-s*a+c*e);f.rohr([o(-.3),o(.9,.01),o(1.7,-.012),o(2.45,.01)],[.062,.056,.050,.036],[.80,.66,.52],RI,{seg:10,sub:6,uv:.3,rau:.05});for(const h of[1.05,1.45,1.85])f.rohr([o(h-.06),o(h+.06)],.060,F.ocker,1,{seg:12,sub:2});f.wickel(o(2.10),o(2.24),.048,7,.006,F.sehne);
 for(const e of[-1,1])f.platte((u,v)=>o(2.20-v*(.62+.10*Math.sin(u*9)),e*(.05+(u-.5)*(.20-.08*v)+.05*Math.sin(v*2.6)),.055*Math.sin(u*PI)+.05*v*e),10,8,e>0?[.56,.44,.30]:[.40,.30,.21],1);return{x,z}}
function baue(b,q){const s=Math.sin(b.a),c=Math.cos(b.a),Z=[];if(q.lauf){const d=q.weit[0],g=new Form,x=b.x+s*d+c*PFAHL,z=b.z+c*d-s*PFAHL,um=pfahl(g,x,z,s,c),M=stelle(g,b,s,c);C.W.kahl('wettkampf',[[b.x+c*.6,b.z-s*.6,2.6],[x,z,1.6]]);C.W.rode('wettkampf',[[x,z,1.8]]);C.S.K.fernNeu=true;return{M,Z,um}}q.weit.forEach((d,i)=>{const x=b.x+s*d+c*SEIT[i],z=b.z+c*d-s*SEIT[i],n=v3(b.x-x,.10*d,b.z-z).normalize();Z.push({m:v3(x,C.W.hoehe(x,z)+HOCH,z),n,i})});
 // gebaut in Weltkoordinaten, dann um die Linie gelegt, damit die Zahlen klein bleiben
 const g=new Form;for(const t of Z)scheibe(g,t.m,t.n);const M=stelle(g,b,s,c);
 C.W.kahl('wettkampf',[[b.x+c*.6,b.z-s*.6,2.6],...Z.map(t=>[t.m.x,t.m.z,1.3])]);C.W.rode('wettkampf',Z.map(t=>[t.m.x,t.m.z,1.6]));C.S.K.fernNeu=true;return{M,Z}}
// dazu der Stamm am Boden, hinter dem man steht
function stelle(g,b,s,c){const l=(e,t)=>{const x=b.x+s*t+c*e,z=b.z+c*t-s*e;return v3(x,C.W.hoehe(x,z)+.035,z)};g.rohr([l(-1.9,.75),l(-.4,.79),l(1.2,.74),l(3.4,.78)],[.035,.042,.040,.028],[.86,.72,.58],RI,{seg:8,sub:6,uv:.3,rau:.06});
 for(let i=0;i<g.p.length;i+=3){g.p[i]-=b.x;g.p[i+2]-=b.z}const M=teil(g,C.S.mat,0,1,3);M.position.set(b.x,0,b.z);C.S.K.S.add(M);return M}
// Strecke a-b durch eine Scheibe; liefert dasselbe wie ein Baum in Geschosse.pruefe, dazu ziel(p,g)
const _p=new V;
function ziel(a,b){let best=null;for(const t of W?.Z||reste[0]?.Z||[]){const da=_p.copy(a).sub(t.m).dot(t.n),db=_p.copy(b).sub(t.m).dot(t.n);if(!(da>0&&db<=0))continue;const k=da/(da-db),r=_p.copy(a).lerp(b,k).distanceTo(t.m);if(r<R+.03&&(!best||k<best.t))best={t:k,x:t.m.x,z:t.m.z,ziel(p,g){g.punkte=punkte(r,t.i);g.scheibe=t.i;C.S.ton.spiel('treffer_fleisch',.55,p,1.25)}}}return best}
function raeume(){for(const r of reste.splice(0)){C.S.K.S.remove(r.M);r.M.geometry.dispose();for(const g of r.g)if(C.S.Ge.L.includes(g))C.S.Ge.weg(g)}C.W.ziel=null;C.W.kahl('wettkampf',[]);C.W.rode('wettkampf',[]);C.S.K.fernNeu=true}

// ---------- Gegner ----------
const huelle=P=>P.huelle||(P.hw??={T:P.t,partei:P.d.stamm||'clan',art:'jaeger',d:P.d,tot:false,gr:P.t.g.scale.x,get p(){return P.t.g.position},get yaw(){return P.yaw},auge(o=new V){const p=P.t.g.position;return o.set(p.x,p.y+1.6,p.z)}});
// Koennen 0..1: Jaeger und Krieger besser, jeder Mensch ein wenig anders
export const koennen=d=>{let h=7;for(const c of String(d.id))h=(h*31+c.charCodeAt(0))%997;return kl(.34+h/997*.34+(/jagd|kampf/.test(d.amt||'')?.16:0),0,.9)};
function nimm(P){if(P.fremd){P.t.tu=dt=>gegner(P,dt);P.t.nach=null;P.t.pose={};P.t.hand={L:null,R:null};P.t.sitzH=null;P.t.hocke=0;P.redend=0;for(const k in P.dg)P.dg[k].visible=false}else C.S.Si.dienst(P,gegner)}
function lass(P){const w=W;if(w?.K?.art)w.K.raeume();P.t.spann=0;if(P.t.fall||P.d.tot)return;C.S.bewaffne(P.t,null);if(P.fremd){P.t.tu=dt=>P.schritt(dt);P.t.nach=()=>P.dinge();const z=P.ziel;P.soll=null;if(z)P.geh(z)}else C.S.Si.frei(P)}
function gegner(P,dt){const w=W,t=P.t;if(!w||w.P!==P)return;const p=t.g.position;t.v=0;t.sitzH=null;t.hoch=0;p.y=C.W.hoehe(p.x,p.z);if(w.um){laeuft(P,dt);return}const q=ART[w.art],dran=w.st==='er',Z=w.Z[w.wahl??1],zy=Math.atan2(Z.m.x-p.x,Z.m.z-p.z),soll=dran?zy-(w.art==='bogen'?BOGENDREH:0):w.st==='ende'?Math.atan2(C.J.p.x-p.x,C.J.p.z-p.z):w.b.a-.25;
 P.yaw=t.g.rotation.y;const d=dw(P.yaw,soll);P.yaw+=kl(d,-dt*3.2,dt*3.2);t.g.rotation.y=P.yaw;if(P.t0!==undefined)P.t0+=dt;
 const K=w.K;if(dran&&!w.g&&!K.art&&Math.abs(d)<.2&&(w.ruhe-=dt)<0){if(t.wa!==q.wa)K.beginne('griff');else{w.punkt=Z.m.clone();K.beginne(w.art==='bogen'?'bogen':'wurf',{ziel:w.punkt,hoch:0})}}
 if(K.art){const art=K.art,r=K.schritt(dt);if(r==='wirkt'){if(art==='griff')C.S.bewaffne(t,q.wa);else if(dran&&!w.g){const g=C.S.schiesse(huelle(P),{ziel:w.punkt,streu:(w.art==='bogen'?.030:.050)*(1.08-w.k),schaden:1});if(g){w.g=g;w.gT=0;w.reste.push(g)}else werte(0)}}}
 else{t.pose={};t.hand={L:null,R:null}}}

// Laeufer: zum Pfahl, wenden, zurueck. Erst schnell, nach siebeneinhalb Sekunden geht auch ihm die Puste aus; liegt er weit vorn, laesst er es ruhiger angehen
function laeuft(P,dt){const w=W,t=P.t,p=t.g.position,b=w.b,s=Math.sin(b.a),c=Math.cos(b.a),los=w.st==='lauf',L=ART.lauf.weit[0],hin=!w.erUm,d=hin?L-.5:-1.2,e=hin?PFAHL+.75:NEBEN,x=b.x+s*d+c*e,z=b.z+c*d-s*e,soll=los?Math.atan2(x-p.x,z-p.z):b.a;
 P.yaw=t.g.rotation.y;const q=dw(P.yaw,soll);P.yaw+=kl(q,-dt*7,dt*7);t.g.rotation.y=P.yaw;if(P.t0!==undefined)P.t0+=dt;t.pose={};t.hand={L:null,R:null};if(!los)return;
 const vorn=w.erUm-w.duUm,luft=w.zeit<7.5?6.15:4.75,ziel=luft*(.86+.23*w.k)*Math.max(.3,Math.cos(q))*(vorn>0&&hyp(C.J.p.x-p.x,C.J.p.z-p.z)>9?.93:1);
 w.v+=(ziel-w.v)*(1-Math.exp(-dt*3.5));t.v=w.v;p.x+=Math.sin(P.yaw)*w.v*dt;p.z+=Math.cos(P.yaw)*w.v*dt;p.y=C.W.hoehe(p.x,p.z);
 if(hin){if(hyp(w.um.x-p.x,w.um.z-p.z)<1.3)w.erUm=1}else if((p.x-b.x)*s+(p.z-b.z)*c<.8)w.erDa=1}

// ---------- Ablauf ----------
// o: {platz:{x,z,r,w}, bereit(b): die Bahn steht, das Bild ist noch schwarz, fertig({du,er,zeit,sieg}): statt Karte und Lohn}
export async function beginne(P,art,o={}){
 if(W||laedt)return false;const{S,J}=C,q=ART[art],m=o.platz?o.platz:P.fremd?{x:P.heim.x,z:P.heim.z}:{x:C.W.lager[0],z:C.W.lager[1]},b=suche(m,q.weit[q.weit.length-1]+1);if(!b){C.meldung(tx(q.lauf?'platzLauf':'platz'));return false}
 laedt=1;await C.schwarz(true,420);laedt=0;if(!an||!(J.leben>0)||P.d.tot||P.t.weg&&!P.t.g.parent){await C.schwarz(false,300);return false}
 raeume();const s=Math.sin(b.a),c=Math.cos(b.a),{M,Z,um}=baue(b,q);J.setze(b.x,b.z,b.a+PI);J.pit=0;
 W={P,art,b,M,Z,fertig:o.fertig,n:0,du:0,er:0,st:'du',g:null,gT:0,k:koennen(P.d),K:new Kampfart(P.t),reste:[],alt:new Set(S.Ge.L),mun:J.mun[q.typ],wa:J.waffe,ruhe:0,warT:0};
 reste.push({M,Z,g:W.reste,t:30});if(um){Object.assign(W,{um,st:'stell',warT:3.2,zeit:0,v:0,duUm:0,erUm:0,erDa:0});J.kraft=100;J.ersch=0;J.taste={}}else{C.W.ziel=ziel;S.Ge.sport=1;J.mun[q.typ]=Math.max(J.mun[q.typ]||0,q.n);if(J.waffe!==q.wa){J.waffe=q.wa;J.wneu=null;J.wechsel=0;J.zeig()}}
 nimm(P);const p=P.t.g.position;p.set(b.x+c*NEBEN,0,b.z-s*NEBEN);p.y=C.W.hoehe(p.x,p.z);P.t.g.rotation.y=P.yaw=b.a-.25;P.t.weit=false;P.t.g.visible=true;C.S.bewaffne(P.t,q.wa||null);
 stand(v5()).tag[P.d.id]=G.tag(v5());C.tipp('wettkampf12_'+art,tx(um?'regelLauf':'regel'),{eilt:1});o.bereit?.(b);await C.schwarz(false,420);return true}
function werte(n){const w=W,ich=w.st==='flug';if(ich){w.du+=n;C.meldung(n?tx('punkte',n):tx('daneben'),n?'gut':'',2600)}else{w.er+=n;C.meldung(n?tx('erPunkte',C.name(w.P.d),n):tx('erDaneben',C.name(w.P.d)),'',2600)}w.g=null;w.warT=.9;w.dann=ich?'er':'du';w.st='pause';
 if(!ich&&++w.n>=ART[w.art].n)w.dann='schluss'}
function zurueck(){const w=W,{J}=C,q=ART[w.art];if(q.typ){J.mun[q.typ]=w.mun;J.zeig();C.S.Ge.sport=0}w.st='ende';lass(w.P);W=null}
function schluss(){if(W.fertig){const w=W,s=stand(v5()),sieg=w.du>w.er;if(!w.um)s.best[w.art]=Math.max(s.best[w.art]||0,w.du);else if(sieg)s.best.lauf=Math.min(s.best.lauf>0?s.best.lauf:1e9,+w.zeit.toFixed(1));if(sieg)s.siege++;zurueck();w.fertig({du:w.du,er:w.er,zeit:w.zeit||0,sieg});return}
 const w=W,v=v5(),s=stand(v),name=C.name(w.P.d),st=w.P.d.stamm,fremd=w.P.fremd,sieg=w.du>w.er,gleich=w.du===w.er;let lohn='';
 if(!w.um)s.best[w.art]=Math.max(s.best[w.art]||0,w.du);else if(sieg)s.best.lauf=Math.min(s.best.lauf>0?s.best.lauf:1e9,+w.zeit.toFixed(1));if(sieg){s.siege++;const g=ansehen(v,'wettkampf');if(g)V5.ruf('ansehen',g,'wettkampf');if(fremd){C.D.gib('fell',1);lohn=' '+tx('lohn',name)}}if(fremd)C.St.aendere('clan',st,sieg||gleich?4:3);
 C.S.ton.spiel(sieg?'aufstieg':'gemurmel',.7);C.karte(tx(sieg?'sieg':gleich?'gleich':'verloren'),C.satz((w.um?sieg?tx('laufSieg',C.zahl(w.zeit,1)):tx('laufAus',name):tx('stand',w.du,name,w.er))+lohn),6500);zurueck();C.sichern()}
// Wettlauf: aufstellen, los, um den Pfahl, zurueck
function lauf(w,vor,dt){const{J}=C;
 if(w.st==='stell'){if(vor>1.1){C.meldung(tx('frueh'));J.setze(w.b.x,w.b.z,J.yaw);J.taste={};w.warT=2.6;w.ruf=0;return}w.warT-=dt;J.kraft=100;if(!w.ruf&&w.warT<1.7){w.ruf=1;C.meldung(tx('bereit'),'',1500)}if(w.warT<0){w.st='lauf';C.meldung(tx('los'),'gut',1500);C.S.ton.spiel('kriegsruf_'+(w.P.d.w==='f'?'f':'m'),.6,w.P.t.g.position)}return}
 if(w.st==='lauf'){w.zeit+=dt;if(!w.duUm&&hyp(w.um.x-J.p.x,w.um.z-J.p.z)<NAH){w.duUm=1;C.S.ton.spiel('knacks',.35,J.p,1.2)}const da=w.duUm&&vor<.9;if(da||w.erDa||w.zeit>60){w.du=da?1:0;w.er=da?0:1;schluss()}}}
function abbruch(k){if(!W)return;if(k)C.meldung(tx('abbruch'));zurueck()}

export const wettkampf={name:'wettkampf',
 test:{beginne,abbruch,suche,stand:()=>W,raeume},
 bereit(ctx){C=ctx},
 auf(){an=true;W=null;laedt=0},
 ab(){if(W)abbruch();raeume();an=false},
 leere(){if(W){C.S.Ge.sport=0;if(!W.um)C.J.mun[ART[W.art].typ]=W.mun;W=null}raeume()},
 erwacht(){if(W)abbruch();raeume()},
 schritt(dt){
  if(!W){if(reste.length&&(reste[0].t-=dt)<0&&hyp(reste[0].M.position.x-C.J.p.x,reste[0].M.position.z-C.J.p.z)>55)raeume();return}
  const w=W,{J,S}=C,b=w.b,s=Math.sin(b.a),c=Math.cos(b.a),dx=J.p.x-b.x,dz=J.p.z-b.z,vor=dx*s+dz*c;
  if(!(J.leben>0)||hyp(dx,dz)>45||w.P.d.tot||w.P.d.nieder!=null||v5().alarm||J.reitet||J.schw){abbruch(1);return}
  if(w.um){lauf(w,vor,dt);return}
  if(w.st==='pause'){if((w.warT-=dt)<0){if(w.dann==='schluss'){schluss();return}w.st=w.dann;w.ruhe=.5;w.wahl=Math.random()<w.k*.75?2:Math.random()<.7?1:0}return}
  const neu=S.Ge.L.filter(g=>g.von===J&&!w.alt.has(g));for(const g of neu)w.alt.add(g);
  if(w.st==='du'){const g=neu.find(g=>g.typ===ART[w.art].typ);if(!g)return;w.reste.push(g);if(vor>1.3){C.meldung(tx('linie'));J.mun[g.typ]++;J.zeig();return}w.g=g;w.gT=0;w.st='flug';return}
  if(w.g){w.gT+=dt;const g=w.g;if(g.punkte!==undefined||!g.frei||!S.Ge.L.includes(g)||w.gT>5)werte(g.punkte||0)}
  else if(w.st==='er'&&(w.gT+=dt)>14){w.gT=0;werte(0)}},
 wahl(P,L){if(W||laedt||!P.d||!istErwachsen(P.d)||P.d.nieder!=null||P.folge||C.S.gast||C.S.mitglied||(C.S.gaeste||[]).length)return;const v=v5();
  if(P.fremd){if(!P.heim||P.heim.wahl||!/frieden|bund/.test(C.St.lage('clan',P.d.stamm)))return}else if(P.d.stamm!=='clan'||!/jagd|kampf/.test(P.d.amt||'')&&P.d.id!=='dako')return;
  if(stand(v).tag[P.d.id]===G.tag(v))return;const Lb=C.Lb,los=a=>({t:tx(a),f:()=>{Lb.schluss();beginne(P,a)}});
  L.push({t:tx('frage'),f:()=>Lb.seite(tx('womit'),[los('bogen'),los('speer'),los('lauf'),{t:tx('nein'),f:()=>Lb.schluss()}])})},
 marken(){const w=W;if(!w?.um||w.st!=='lauf')return[];const o=w.duUm?w.b:w.um;return[{x:o.x,z:o.z,zeichen:'fahne12',text:'',farbe:'#e9c46a'}]},
 ziele(){if(!W)return[];const w=W;if(w.um)return[{text:tx(w.st==='stell'?'bereit':w.duUm?'laufHeim':'laufHin'),art:'gut'}];return[{text:tx('ziel',w.du,C.name(w.P.d),w.er,Math.max(0,ART[w.art].n-w.n-(w.st==='flug'||w.st==='er'||w.st==='pause'&&w.dann==='er'?1:0))),art:'gut'}]},
 hoert:{alarm(){if(W)abbruch(1)}}};
