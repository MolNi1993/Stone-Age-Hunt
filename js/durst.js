// Hitze, Durst und Sandsturm in der Wueste (V15). Kein eigener Balken: erst ein Hinweis, dann fehlt die Kraft, zuletzt tut es weh.
// durst 0..1: in der Mittagshitze gut vier Minuten bis zur Erschoepfung, nachts viermal so lange. Schatten und Rast helfen, Wasser loescht ihn ganz.
// Der Wasserschlauch (Feuer, dorf.js REZEPT) fasst drei Zuege und wird von selbst gebraucht: v5.schlauch zaehlt, was noch darin ist.
// Der Sandsturm haengt nur an der Uhr der Welt: zu mehreren steckt jeder im selben
import {T,U,Q} from './kern.js';import {hz} from './land.js';import {WUESTE} from './wueste.js';import {WEIT,drinnen} from './modus.js';
const kl=T.MathUtils.clamp,sm=T.MathUtils.smoothstep,zf=(a,b)=>a+Math.random()*(b-a),hyp=Math.hypot,FASST=3,ZUG=.55;
let C=null,an=false,durst=0,dT=0,kT=0,hier={wu:0,oase:0,schatten:0,lee:0},vorn=0,sT=0,fT=0,sagt=0,eigen=0,zwang=null,zwang5=null;
const tx=(k,...a)=>C.t('v15.wueste.'+k,...a),hat=()=>C.D.hab('schlauch')>0;
// zu mehreren zaehlt jeder Gast seinen eigenen Schlauch, der Stand gehoert dem Gastgeber
const drin=()=>C.S.gast?eigen:C.v5().schlauch||0,setze=n=>{if(C.S.gast)eigen=n;else C.v5().schlauch=n};
// Staerke des Sandsturms 0..1 zu einer Weltzeit in Stunden: an etwa jedem dritten Tag einer, zwei bis dreieinhalb Stunden lang
export function sandsturm(z){const l=sturmLage(z,1);return l&&l.t>-.4&&l.t<l.d+.6?sm(l.t,-.4,.5)*(1-sm(l.t,l.d-.3,l.d+.6)):0}
// Der Sturm, der gerade kommt, da ist oder abzieht: t Stunden seit dem Eintreffen, d seine Dauer. Die Wand sieht man schon zwei Stunden vorher (wetterraum.js)
export function sturmLage(z,echt){if(zwang5)return zwang5;if(zwang!==null&&!echt)return zwang>0?{t:zwang>=1?1:-.4+.9*zwang,d:3}:null;for(let n=Math.floor(z/24),i=n-1;i<=n;i++){if(i<1||hz(i,77,915)>.34)continue;const a=i*24+8.5+hz(i,78,915)*8.5,d=2+1.5*hz(i,79,915),t=z-a;if(t>-2.4&&t<d+2.4)return{t,d}}return null}
const heiss=h=>sm(h,6.5,11)*(1-sm(h,16,20));
function schau(){const{S,J,W}=C,p=J.p;hier={wu:0,oase:0,schatten:0,lee:0};if(p.x>WUESTE.ab||drinnen(p))return;
 const o=W.land.rechne(p.x,p.z),E=W.land.wu.E;hier.wu=o.wu;hier.oase=E.gruen>.12||E.nass<1.7&&o.wu>0?1:0;
 // Schatten: Zelt, Palmen und Schirmbaeume, ein Fels zwischen Kopf und Sonne
 const s=U.uSonne.value,w=U.uWind.value;let sch=S.schutz?.(p)?1:0,lee=sch;W.stamm(p.x,p.z,3.2,()=>{sch=Math.max(sch,.7)});
 W.felsNah(p.x,p.z,7,e=>{if(e.r<.9)return;const dx=e.x-p.x,dz=e.z-p.z,d=hyp(dx,dz)||1,q=Math.max(.2,d-e.r),l=hyp(s.x,s.z)||1;if((dx*s.x+dz*s.z)/(d*l)>.72&&Math.atan2(e.r*1.1,q)>Math.asin(kl(s.y,0,1)))sch=1;if(-(dx*w.x+dz*w.y)/d>.6&&q<3.2)lee=Math.max(lee,.85)});
 hier.schatten=sch;hier.lee=lee}
// Suesswasser gleich vor den Fuessen
function amWasser(p){const W=C.W;if(p.y-(W.pegel||0)>1.5||W.meer(p.x,p.z)>-25)return false;const a=C.J.yaw;for(const r of[.5,1.2,1.9])if(W.hw(p.x-Math.sin(a)*r,p.z-Math.cos(a)*r)<-.03)return true;return false}
function trinke(){const{S,J}=C,voll=hat();durst=0;if(voll)setze(FASST);S.ton.spiel('trinken',.8,undefined,zf(.94,1.06));S.P.spritzer(J.p.x-Math.sin(J.yaw)*.8,(C.W.pegel||0)+.04,J.p.z-Math.cos(J.yaw)*.8,.25);C.W.ring(J.p.x-Math.sin(J.yaw)*.8,J.p.z-Math.cos(J.yaw)*.8,.7);C.meldung(voll?tx('voll'):tx('frisch'),'gut')}
function rechne(dt){const{S,J}=C,h=S.Uhr.stunde,H=heiss(h),st=C.W.staub||0;if(J.leben<=0)return;
 if((dT-=dt)<0){dT=.5;schau()}
 if(hier.wu>.35&&!hier.oase){const k=(.22+.78*H)*(1-.62*hier.schatten)*(1+.6*st*(1-hier.lee))*(J.tempo>4.2&&!J.reitet?1.35:1);durst=Math.min(1,durst+dt*k*hier.wu/255)}
 else durst=Math.max(0,durst-dt/(J.schw?6:150));
 if(durst>.62&&hat()&&drin()>0){setze(drin()-1);durst=Math.max(0,durst-ZUG);S.ton.spiel('trinken',.6,undefined,1.08);C.meldung(tx('schluck',drin()),'');return}
 if(durst>.34)C.tipp('durst15',tx('tipp'),{eilt:1});
 if(durst>.62)J.kraft=Math.min(J.kraft,100-150*(durst-.62));
 if(durst>.62&&sagt<1){sagt=1;C.meldung(tx('durst'),'boese',5200)}else if(durst<.3)sagt=0;
 if(durst>=1&&(kT-=dt)<0){kT=2.6;C.meldung(tx('not'),'boese');J.schaden(4,'durst')}}
// Sand in der Luft, Druck im Ruecken
function weht(dt){const{S,J,W}=C,c=C.K.C.position,Z=S.Uhr,soll=an&&!C.K.innen&&!drinnen(J.p)?(zwang??sandsturm(Z.zeit))*sm(W.wuestig||0,.3,.9):0;
 W.staub=vorn+=(soll-vorn)*(1-Math.exp(-dt*.7));if(vorn<.004)W.staub=vorn=0;const st=vorn;
 if((sT-=dt)<0){sT=.4;S.ton?.wueste?.(an&&!C.K.innen&&!C.K.unter?Math.round(sm(W.wuestig||0,.25,.85)*(1-.7*st)*20)/20:0,!!S.nacht);S.ton?.dauer?.('sandsturm',st>.03?.75*st*(1-.45*hier.lee):0,null,1.2)}
 if(st<.03||C.K.unter)return;const w=U.uWind.value;
 if(Q.teil>1){/* die Koerner rechnet die Karte (glut.js), hier nur die Schwaden */fT+=dt*st*15;while(fT>1){fT--;const a=Math.random()*6.283,r=zf(1.5,13),v=9+9*st,x=c.x+Math.cos(a)*r*1.6-w.x*9,z=c.z+Math.sin(a)*r*1.6-w.y*9;S.P.neu({art:0,x,y:W.hoehe(x,z)+zf(.1,.7),z,vx:w.x*v*.8,vz:w.y*v*.8,br:.15,w:1,s0:zf(.7,1.4),s1:zf(2.4,4.2),l:zf(1.4,2.4),a:.16*st,c:[.55,.38,.23],ein:.25})}return}
 fT+=dt*st*150;while(fT>1){fT--;const a=Math.random()*6.283,r=zf(1.5,13),v=9+9*st;S.P.neu({art:3,x:c.x+Math.cos(a)*r-w.x*4,y:c.y+zf(-1.6,2.2),z:c.z+Math.sin(a)*r-w.y*4,vx:w.x*v,vy:zf(-.5,.5),vz:w.y*v,br:.1,w:1.2,tr:1.1,s0:zf(.0022,.0052),l:zf(.6,1.1),a:.75,c:[.62,.44,.27],ein:.1});
  // tief ziehende Schwaden
  if(Math.random()<.10){const x=c.x+Math.cos(a)*r*1.6-w.x*9,z=c.z+Math.sin(a)*r*1.6-w.y*9;S.P.neu({art:0,x,y:W.hoehe(x,z)+zf(.1,.7),z,vx:w.x*v*.8,vz:w.y*v*.8,br:.15,w:1,s0:zf(.7,1.4),s1:zf(2.4,4.2),l:zf(1.4,2.4),a:.16*st,c:[.55,.38,.23],ein:.25})}}}
export const wuestenhitze={name:'durst',suchRang:41,durst5:()=>durst,setz5(d,s){durst=d;if(s!==undefined)zwang=s},/* Probe: Lage des Sturms festhalten */lage5(l){zwang5=l},hier5:()=>hier,schlauch5:drin,
 bereit(ctx){C=ctx},auf(){an=true;durst=0;sagt=0;dT=0},ab(){an=false;vorn=0;if(C){C.W.staub=0;C.S.ton?.dauer?.('sandsturm',0,null,.6);C.S.ton?.wueste?.(0,false)}},leere(){durst=0;zwang=zwang5=null},erwacht(){durst=Math.min(durst,.3)},
 schritt(dt){if(!WEIT)return;rechne(dt);const{J}=C,st=C.W.staub||0;
  if(st>.25&&!J.reitet&&J.leben>0){const w=U.uWind.value,p=(st-.2)*1.5*(1-.75*J.hock)*(1-.85*hier.lee)*(.8+.35*Math.sin(J.t*1.7)+.2*Math.sin(J.t*4.1));J.v.x+=w.x*p*(J.boden&&!J.schw?9:2)*dt;J.v.z+=w.y*p*(J.boden&&!J.schw?9:2)*dt}},
 bild(dt){if(C&&WEIT)weht(dt)},
 // Vorwarnung: der Horizont wird gelb
 selten(){if(!WEIT||C.J.p.x>WUESTE.ab)return;const z=C.S.Uhr.zeit,j=sandsturm(z),v=sandsturm(z+.6),n=Math.floor(z/24);if((C.W.wuestig||0)>.5&&j<.05&&v>.05&&this.tag5!==n){this.tag5=n;C.meldung(tx('sturm'),'boese',6500)}},
 suche(p){if(!WEIT||C.J.schw||C.J.reitet||!(durst>.12||hat()&&drin()<FASST/* fuellen geht an jedem Suesswasser */)||!amWasser(p))return null;return{art:'trinken',rang:41,text:tx('trink'),tu:trinke}}};
