// Harpune: Im Kajak und am Rand des Meers haengt der Speer an einer Leine. Wer trifft, haelt das Tier fest: es zieht das Boot, wird muede und laesst sich einholen.
// Daneben geworfen kommt der Speer an der Leine zurueck. Nichts davon braucht eine eigene Taste: werfen wie immer, [E] holt ein.
//
// Gemeinsames Spiel: Beim Gast ist das Tier nur ein Abbild. Er meldet Ort und Laenge seiner Leine (mittiere.js), gezogen wird beim Gastgeber (FERN).
//
// H={g Geschoss, w Tier, zu:'flug'|'holt'|'fest', L Leine ausgegeben, b Kajak oder null (von Hand), zug Zeit unter Zug}
import {T} from './kern.js';import {Form,C as FARBE,v3} from './form.js';import {mesh,blaseForm} from './bootform.js';import {drinnen} from './modus.js';
const V=T.Vector3,kl=T.MathUtils.clamp,hyp=Math.hypot,PI=Math.PI,dw=(a,b)=>{let d=(b-a)%(PI*2);if(d>PI)d-=PI*2;if(d<-PI)d+=PI*2;return d};
const LANG=15,RISS=9,N=11;// Meter Leine, so viel weiter darf es reissen, Stuecke im Bild
const FERN=new Map;// Tier -> {fern:1, x,z,L, b im Boot, t bis zum Vergessen}
let C=null,an=false,H=null,G=null,fH=null;const A=new V,E=new V,_a=new V,_b=new V,_p=new V,VORN=new V(0,0,-1),Z=new V(0,0,1);
const tx=(k,...a)=>C.t('v14.harpune.'+k,...a),Q=()=>C.W.pegel||0;
// Speer mit Vorschaft aus Knochen, Widerhaken und Leine am Ende
export function harpuneForm(){const f=new Form,L=2.15;
 f.rohr([v3(0,0,L*.5),v3(.004,.006,L*.18),v3(-.003,-.004,-L*.18),v3(0,0,-L*.38)],[.0110,.0150,.0155,.0135],FARBE.holz,0,{seg:12,sub:8,rau:.03});
 f.rohr([v3(0,0,-L*.36),v3(0,0,-L*.45)],[.0118,.0085],FARBE.knochen,2,{seg:9,sub:3});
 // Kopf mit drei Widerhaken je Seite
 f.rohr([v3(0,0,-L*.44),v3(0,0,-L*.47),v3(0,0,-L*.52),v3(0,0,-L*.565)],[.0100,.0125,.0100,.0016],FARBE.knochen,2,{seg:9,sub:5,flach:.62});
 for(const s of[-1,1])for(let i=0;i<3;i++){const z=-L*(.462+i*.022);f.rohr([v3(.007*s,0,z-.012),v3(.017*s,0,z+.004),v3(.025*s,0,z+.021)],[.0060,.0050,.0012],FARBE.knochen,2,{seg:6,sub:3,flach:.7})}
 f.wickel(v3(0,0,-L*.345),v3(0,0,-L*.385),.0150,13,.0016);f.wickel(v3(0,0,.10),v3(0,0,-.10),.0160,26,.0022,FARBE.leder);
 // die Leine laeuft am Schaft entlang nach hinten
 f.rohr([v3(0,-.011,-L*.455),v3(.006,-.0185,-L*.30),v3(.004,-.0195,0),v3(-.003,-.0185,L*.28),v3(0,-.012,L*.49)],.0026,FARBE.sehne,4,{seg:5,sub:6,deckel:0});for(const z of[-L*.24,L*.12,L*.38])f.wickel(v3(0,-.002,z-.010),v3(0,-.002,z+.010),.0195,4,.0018,FARBE.sehne);
 return f}
const kajak=()=>{const b=C.J.reitet?.boot?C.J.reitet.b:null;return b?.art==='kajak'?b:null};
// am Rand des Eises oder auf einer Scholle; dazu muss der Clan ein Kajak haben, denn daran haengt das Geraet
function amEis(){const J=C.J,W=C.W;if(!W.meer||!W.schollen||J.reitet||J.schw||drinnen(J.p)||!W.boot?.kajak?.())return false;if(W.schollen.steht())return true;return W.meer(J.p.x,J.p.z)>-16&&!!W.kueste(J.p.x,J.p.z)?.eis}
const darf=()=>an&&!C.S.sport&&(!!kajak()||amEis());
function netze(){if(G)return G;const f=new Form;f.rohr([v3(0,0,0),v3(0,0,1)],.0036,[.44,.34,.21],4,{seg:5,sub:1,deckel:0});const g=f.geo();G={L:Array.from({length:N},()=>mesh(g,C.S)),b:mesh(blaseForm(),C.S),k:0};C.S.K.B.add(...G.L,G.b);zeig(0);return G}
const zeig=x=>{if(G){for(const m of G.L)m.visible=!!x;G.b.visible=x===2}};
// wo die Leine beginnt: am Teller vor der Luke oder in der Hand
function anker(o){if(H.b)return H.b.ort(0,.30,.27,o);return o.set(.22,-.36,-.50).applyMatrix4(C.K.C.matrixWorld)}
const ende5=o=>{const g=H.g;g.m.updateWorldMatrix(true,false);return o.setFromMatrixPosition(g.m.matrixWorld)};
function schluss(zurueck){
 if(!H)return;const{g,w,b}=H,J=C.J;if(w){w.leine=null;if(w.mitNr&&C.S.gast)C.S.mitTier?.leine(w)}if(b?.bild?.blase)b.bild.blase.visible=true;zeig(0);H=null;
 if(zurueck){C.S.Ge.weg(g);J.mun.speer=Math.min(J.max.speer,J.mun.speer+1);C.S.ton.spiel('schaben',.3,J.p,1.2)}}
// Vom Wasser aus liegt das Ziel tief und nah: der Wurf geht dorthin, wo der Blick ein Tier oder das Wasser trifft (der Speer ist sonst auf 12 m eingestellt)
function richt(g){const J=C.J,o=J.auge(new V),d=J.zielr?.(o)||J.richtung(),v=g.v.length();let D=kl(d.y<-.005?(o.y-Q()-.06)/-d.y:LANG,2.5,LANG-1);
 for(const w of C.S.tiere){if(w.tot)continue;_a.copy(w.p).sub(o);const s=_a.dot(d);if(s>1.5&&s<D+2&&_a.addScaledVector(d,-s).length()<.5+w.T.A.gr*(w.gr||1)*.7)D=Math.min(D,s)}
 _a.copy(o).addScaledVector(d,D).sub(g.p);const t=_a.length()/v;g.v.copy(_a.normalize()).multiplyScalar(v);g.v.y+=9.81*t*.5;C.S.Ge.richte?.(g)}
function wurf(g){if(H||!darf()||!g)return;richt(g);netze();H={g,w:null,zu:'flug',L:LANG,b:kajak(),zug:0,t:0,ruck:0};C.S.ton.spiel('leine',.4,C.J.p,1.3);g.harpune=g.bruch=1;g.m.geometry=(fH??=harpuneForm().geo());G.k=0;C.tipp('harpune14',tx('tipp'))}
// wie kraeftig ein Tier zieht: Robbe .3, Hirsch .6, Walross 1.1, Mammut 1.6
const kraft=w=>kl(.42*Math.pow(w.T.A.gr*(w.gr||1),1.9)*(w.jung?.5:1),.15,1.6);
// an der Leine eines Gasts: dasselbe Ziehen und Ermueden wie unten, nur ohne eigenes Boot
function fern(dt){for(const[w,f]of FERN){if((f.t-=dt)<0||w.weg||w.zerlegt){if(w.leine===f)w.leine=null;FERN.delete(w);continue}
 if(w.leine&&w.leine!==f)continue;w.leine=f;const dx=w.p.x-f.x,dz=w.p.z-f.z,d=hyp(dx,dz)||1e-3,e=d-f.L;if(!(e>0))continue;const ux=dx/d,uz=dz/d,m=kraft(w);
 if(w.tot){const st=w.st;if(st){st.ruht=0;st.still=0;st.zeit=Math.min(st.zeit,40);const v=Math.min(2.4,.35+e*1.6),k=1-Math.exp(-dt*3.2);for(const p of st.L){p.vx+=(-ux*v-p.vx)*k;p.vz+=(-uz*v-p.vz)*k}}continue}
 w.mued5=Math.min(1,(w.mued5||0)+dt/(8+20*m));const halt=Math.min(e,dt*(f.b?2:3)*Math.min(1.4,e)/(.35+m));w.p.x-=ux*halt;w.p.z-=uz*halt}}
export function fremdeLeine(w,o){if(o.aus){const f=FERN.get(w);if(f)f.t=0;return}
 const f=FERN.get(w)||{fern:1};f.x=o.x;f.z=o.z;f.L=o.l;f.b=o.b;f.t=1.5;FERN.set(w,f);if(o.zug&&!w.tot)w.alarm=1.5}
function schritt(dt){
 if(FERN.size)fern(dt);
 if(!H)return;const{S,J,W}=C,g=H.g;H.t+=dt;H.ruck=Math.max(0,H.ruck-dt*1.6);
 if(J.leben<=0||J.schw||drinnen(J.p)||J.reitet&&!kajak()){schluss();return}
 const kj=kajak();if(kj!==H.b){if(H.b?.bild?.blase)H.b.bild.blase.visible=true;H.b=kj}
 if(!S.Ge.L.includes(g)){/* schon aufgehoben: nicht doppelt zaehlen */schluss(H.zu!=='fest'&&H.t<30&&!(J.mun.speer>H.mun));return}H.mun=J.mun.speer;
 anker(A);
 if(H.zu!=='fest'&&g.halt){const w=H.w=g.halt;H.zu='fest';H.zug=0;w.leine=H;ende5(E);H.L=Math.min(LANG,hyp(E.x-A.x,E.z-A.z)+1.2);G.b.position.copy(E);if(!w.tot){H.ruck=1;C.tipp('leine14',tx('tippFest'),{eilt:1})}S.ton.spiel('spannen',.5,J.p,.7)}
 if(H.zu==='flug'){
  const d=g.p.distanceTo(A);if(d>LANG){g.v.multiplyScalar(Math.exp(-dt*9));if(!H.straff){H.straff=1;S.ton.spiel('spannen',.4,J.p,.8)}}
  if(g.frei?g.nass&&g.t>1||g.t>4:H.t>1.1){H.zu='holt';g.frei=0;g.halt=null;g.eis5=g.eisO=null;g.zit=0;ende5(E);if(g.m.parent!==S.K.S)S.K.S.attach(g.m);g.p.copy(g.m.position);H.v=0}
  return}
 if(H.zu==='holt'){
  _a.copy(A).sub(g.p);const d=hyp(_a.x,_a.z);if(d<1.15){schluss(1);return}H.v=Math.min(6.5,H.v+dt*7);const k=Math.min(d,H.v*dt)/d;g.p.x+=_a.x*k;g.p.z+=_a.z*k;
  const h=W.hw(g.p.x,g.p.z),y=h<-.05?Q()+W.welle(g.p.x,g.p.z)-.01:W.hoehe(g.p.x,g.p.z)+.05,q=1-Math.exp(-dt*7);g.p.y+=((d<3.5?Math.max(y,A.y-.12*d):y)-g.p.y)*q;
  g.m.position.copy(g.p);_b.set(-_a.x/d,-.05,-_a.z/d).normalize();g.m.quaternion.slerp(_q.setFromUnitVectors(VORN,_b),q);
  if((H.rT=(H.rT||0)-dt)<0&&h<-.05){H.rT=.16;W.ring(g.p.x,g.p.z,.3)}return}
 // ---------- ein Tier haengt daran ----------
 const w=H.w;if(w.weg||w.zerlegt){schluss();return}
 const dx=w.p.x-A.x,dz=w.p.z-A.z,d=hyp(dx,dz)||1e-3,ux=dx/d,uz=dz/d,e=d-H.L,m=kraft(w),b=H.b;
 if(w.mitNr&&S.gast&&(H.mT=(H.mT||0)-dt)<0){H.mT=.15;S.mitTier?.leine(w,A,H.L,b,H.holte);H.holte=0}
 if(d>LANG+RISS){S.ton.spiel('schaft_bricht',.8,J.p,1.2);C.meldung(tx('riss'),'boese');schluss();return}
 if(w.tot){// die Beute treibt an der Blase und wird herangezogen; beim Zerlegen haelt man sie an der Bordwand fest
  if(J.greif&&d<w.T.A.gr*.55+3)H.L=Math.max(1.3,Math.min(H.L,d)-dt*1.5);
  const st=w.st;if(st&&e>0){if(!S.gast){st.ruht=0;st.still=0;st.zeit=Math.min(st.zeit,40);const v=Math.min(2.4,.35+e*1.6),k=1-Math.exp(-dt*3.2);for(const p of st.L){p.vx+=(-ux*v-p.vx)*k;p.vz+=(-uz*v-p.vz)*k}}if(b){b.v.x+=ux*Math.min(1.4,e)*m*.5*dt;b.v.z+=uz*Math.min(1.4,e)*m*.5*dt}}
  return}
 if(e>0){
  /* die Leine laeuft ueber die Kante */if((H.lT=(H.lT||0)-dt)<0&&e>.25){H.lT=1.3+Math.random();S.ton.spiel('leine',Math.min(.7,.25+e*.3),J.p,.85+.2*Math.random())}
  H.zug+=dt;H.ruck=Math.max(H.ruck,Math.min(1,e*.6));if(!S.gast)w.mued5=Math.min(1,(w.mued5||0)+dt/(8+20*m));
  if(b){const a=Math.min(6.5,e*5)*m;b.v.x+=ux*a*dt;b.v.z+=uz*a*dt;b.w+=Math.sin(dw(b.yaw,Math.atan2(ux,uz)))*Math.min(1,e)*(.5+m)*1.5*dt;J.schuettel=Math.max(J.schuettel||0,Math.min(.35,e*.12*m))}
  else if(m>.7){H.L=Math.min(LANG+RISS,H.L+dt*2.6*m);J.v.x+=ux*m*3*dt;J.v.z+=uz*m*3*dt}
  /* beim Gast haelt der Gastgeber */if(S.gast)return;const halt=Math.min(e,dt*(b?2.0:3.0)*Math.min(1.4,e)/(.35+m));w.p.x-=ux*halt;w.p.z-=uz*halt}
 else H.zug=Math.max(0,H.zug-dt)}
const _q=new T.Quaternion;
function hol(){const J=C.J,w=H.w,d=hyp(w.p.x-A.x,w.p.z-A.z);if(J.kraft<6){C.S.ton.spiel('muehe_'+(C.v5().leute.du?.w||'m'),.3,J.p);return}J.kraft-=w.tot?2.5:5;H.L=Math.max(1.9,Math.min(H.L,d)-(w.tot?2.4:1.6));H.ruck=.7;C.S.ton.spiel('leine',.5,J.p,1.15);H.holte=1;if(w.leine&&!w.tot)w.alarm=1.5}
// [E] mit einem Tier an der Leine; ist die Beute da, macht das Zerlegen weiter
const tun=()=>{if(!H||H.zu!=='fest')return null;const w=H.w,d=hyp(w.p.x-C.J.p.x,w.p.z-C.J.p.z);if(w.tot&&(d-w.T.A.gr*.55<2.3||!w.st))return null;return{art:'leine',rang:1,text:tx('hol'),tu:hol}};
// ---------- Bild ----------
const leg=(m,p,q)=>{const d=_b.copy(q).sub(p),l=d.length()||1e-4;m.position.copy(p);m.quaternion.setFromUnitVectors(Z,d.divideScalar(l));const f=kl(m.position.distanceTo(C.K.C.position)*.16,1,3);m.scale.set(f,f,l);m.updateMatrixWorld(true)};
const P0=new V,P1=new V;
function bild(dt){
 const s=C.J.sp,mit=darf()||!!H;if(s){s.userData.sp??=s.geometry;const g=mit?(fH??=harpuneForm().geo()):s.userData.sp;if(s.geometry!==g)s.geometry=g}
 if(!H)return;const W=C.W,g=H.g,w=H.w;if(!C.S.Ge.L.includes(g))return;anker(A);ende5(E);const d=A.distanceTo(E),fest=H.zu==='fest',spiel=fest?Math.max(0,H.L-d):H.zu==='holt'?.15:Math.max(0,Math.min(2,(LANG-d)*.12)),tief=Math.min(1.3,.35*Math.sqrt(spiel*d*.35)),t=C.J.t;
 zeig(fest?2:1);G.k=Math.min(1,G.k+dt*4);
 const ort=(u,o)=>{o.lerpVectors(A,E,u);const q=4*u*(1-u);o.y-=tief*q;if(H.ruck>0)o.y+=.03*H.ruck*Math.sin(t*46+u*19)*q;const h=W.hw(o.x,o.z),y=h<-.05?Q()+W.welle(o.x,o.z)+.012:W.hoehe(o.x,o.z)+.02;/* das Ende am Tier darf unter Wasser liegen */const f=fest&&h<-.05?kl((u-.72)/.2,0,1):0;if(o.y<y)o.y+=(y-o.y)*(1-f);return o};
 ort(0,P0);for(let i=0;i<N;i++){ort((i+1)/N,P1);leg(G.L[i],P0,P1);P0.copy(P1)}
 if(fest){if(H.b?.bild?.blase)H.b.bild.blase.visible=false;ort(Math.max(.35,1-1.7/Math.max(2,d)),_p);const h=W.hw(_p.x,_p.z),y=h<-.05?Q()+W.welle(_p.x,_p.z)+.045-.10*H.ruck:W.hoehe(_p.x,_p.z)+.13,k=1-Math.exp(-dt*7),b=G.b;b.position.x+=(_p.x-b.position.x)*k;b.position.z+=(_p.z-b.position.z)*k;b.position.y=y;b.rotation.set(.18*Math.sin(t*1.7)-.3*H.ruck,Math.atan2(E.x-A.x,E.z-A.z),.14*Math.sin(t*1.3),'YXZ');b.updateMatrixWorld(true);
  if((G.r=(G.r||0)-dt)<0){G.r=H.ruck>.2?.22:.9;if(h<-.05)W.ring(b.position.x,b.position.z,.35+.5*H.ruck);if(w&&!w.tot&&H.ruck>.35&&W.hw(w.p.x,w.p.z)<-.2)C.S.P.spritzer(b.position.x,Q()+.03,b.position.z,.3*H.ruck)}}}
export const harpune={name:'harpune',H:()=>H,darf5:darf,hol5:()=>H?.zu==='fest'&&hol(),
 bereit(ctx){C=ctx;C.S.fremdeLeine=fremdeLeine;C.W.harpune={tun,an:()=>!!H,los:()=>schluss()};C.J.beiWurf=wurf},
 auf(){an=true},ab(){schluss();FERN.clear();an=false},leere(){schluss();FERN.clear()},erwacht(){schluss()},
 suchRang:1,suche(){return C.J.reitet?null:tun()},
 schritt,bild};
