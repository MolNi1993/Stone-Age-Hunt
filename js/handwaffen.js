// Neue Waffen des Spielers (V22): Steinschleuder, Blasrohr, Wurfholz. Der Dolch und der Langschild gehoeren zum Nahkampf (nahkampf.js), nur ihre Formen kommen von hier.
// jaeger.js ruft ueber J.hw: hat(w), druck(an), tempo(w), waffen(dt,ox,oy), zeig(). Die Geschosse fliegen in Geschosse (jaeger.js), ihre Eigenschaften stehen in ART.
// Kein eigenes Feld am Bildschirm: Sie teilen sich das Feld des Speers, die Taste 2 blaettert (wie die 4 bei Keule und Axt).
import {T} from './kern.js';import {Glied} from './tier.js';import {teil,v3} from './form.js';import {kieselForm,dornForm,wurfholzForm,blasrohrForm,schleuder22Form} from './waffenform.js';
const V=T.Vector3,mi=(a,b,t)=>a+(b-a)*t,ss=T.MathUtils.smoothstep,zf=(a,b)=>a+Math.random()*(b-a);
// Geschossart: v0 volles Tempo (Schaden danach), lang halbe Laenge, cw Luftwiderstand, wind, auf: so viel m/s² traegt die Luft, rk: so nah zaehlt es bei Kleintieren,
// stumpf: prallt ab statt zu stecken, als: wirkt wie diese Waffe (haut.js), dreh: dreht sich flach
export const ART={
 stein:{kasten:[0,0,0,.05,.05,.05],lang:.03,v0:37,cw:.0024,wind:.3,auf:0,rk:.055,stumpf:1,als:'keule',wucht:.55},
 dorn:{kasten:[0,0,0,.03,.03,.1],lang:.09,v0:36,cw:.0085,wind:2.2,auf:0,rk:.035,als:'pfeil',wucht:.06,tief:.05,raus:.11},
 wurfholz:{kasten:[0,0,0,.35,.06,.35],lang:.05,v0:21,cw:.0032,wind:.5,auf:5.2,rk:.20,stumpf:1,als:'keule',wucht:.8,dreh:25}};
// mun: Munition und Geschossart; zieh: je s; ab: ab hier geht es los; weit: auf diese Strecke trifft das Fadenkreuz; krach: wie laut fuer das Wild
export const FERN={
 stein:{mun:'stein',zieh:.85,ab:.30,v:[17,37],weit:22,schaden:38,lade:.95,krach:.22,kraft:6,ton:'schleuder_los',ersatz:['schwung',1,1.35]},
 blas:{mun:'dorn',zieh:2.4,ab:.55,v:[30,36],weit:16,schaden:9,lade:1.5,krach:.03,kraft:2,ton:'blasrohr',ersatz:['schwung',.35,1.9],gift:.85},
 wurfholz:{mun:'wurfholz',zieh:1.9,ab:.40,v:[12,21],weit:16,schaden:44,lade:.9,krach:.20,kraft:9,ton:'wurfholz',ersatz:['schwung',.8,1.1]}};
const ELL=v3(.40,-.60,-.10),ELLL=v3(-.42,-.52,-.05);
let C=null,J=null;const hat=k=>!!C.st.kauf[k];
const KAUF={stein:'steinschleuder',blas:'blasrohr',wurfholz:'wurfholz'};
export const handwaffen={name:'handwaffen',
 bereit(ctx){C=ctx;J=C.J;J.hw=this;
  ART.stein.geo=kieselForm().geo();ART.dorn.geo=dornForm().geo();ART.wurfholz.geo=wurfholzForm(1).geo();Object.assign(C.S.Ge.ART,ART);
  const G=()=>{const g=new T.Group;J.wurzel.add(g);g.visible=false;return g};
  this.g={stein:G(),blas:G(),wurfholz:G()};this.h={};
  this.s=[0,1,2].map(a=>{const m=teil(schleuder22Form(a),J.mat,0);m.visible=false;this.g.stein.add(m);return m});
  const H=(k,s=-1)=>{const h=new Glied(J.K,'faust',s);this.g[k].add(h.o);return h};
  this.h.stein=H('stein');
  // das Rohr liegt auf -z; beide Haende greifen darum wie um den Speer
  this.g.blas.add(teil(blasrohrForm(),J.mat,0));const y=v3(0,0,-1),z=v3(.34,-.94,0).normalize(),x=v3().crossVectors(y,z),q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
  this.h.blas=H('blas');this.h.blas.o.quaternion.copy(q);this.h.blas.o.position.z=-.16;this.h.blasL=H('blas',1);this.h.blasL.o.quaternion.copy(q);this.h.blasL.o.position.z=-.40;
  this.wh=teil(wurfholzForm(0),J.mat,0);this.wh.rotation.x=Math.PI/2;this.g.wurfholz.add(this.wh);this.h.wurfholz=H('wurfholz')},
 auf(){if(J){this.letzt='speer';this.w=0}},
 hat:w=>w in FERN,tempo:w=>FERN[w]?.zieh,mun:w=>FERN[w]?.mun,
 // Munition nach ausruesten()
 voll(max){const m=J.werte?.mehr>1?1:0;max.stein=hat('steinschleuder')?15+5*m:0;max.dorn=hat('blasrohr')?12+4*m:0;max.wurfholz=hat('wurfholz')?2+m:0;for(const k of['stein','dorn','wurfholz'])if(!(J.mun[k]>=0)||!max[k])J.mun[k]=max[k]},
 // was im Feld des Speers steckt
 get habe(){return['speer',...Object.keys(KAUF).filter(k=>hat(KAUF[k]))].filter(w=>!J.nur||J.nur.includes(w))},
 get jetzt(){const L=this.habe,w=J.wneu||J.waffe;return L.includes(w)?w:L.includes(this.letzt)?this.letzt:L[0]||'speer'},
 // Taste 2: was man zuletzt hatte, noch einmal blaettert. Im Wasser geht nur der Speer
 nimm(){const L=this.habe,a=J.wneu||J.waffe,i=L.indexOf(a);if(J.schw){J.nimm('speer');return}
  const w=i>=0&&!J.leer?L[(i+1)%L.length]:this.jetzt;if(i>=0&&L.length<2&&!J.leer)return;this.letzt=w;J.nimm(w)},
 zeig(){const an=J.an&&!J.schw;for(const k in this.g)this.g[k].visible=an&&J.waffe===k;if(J.waffe in this.g)this.letzt=J.waffe},
 verberge(){for(const k in this.g)this.g[k].visible=false},
 druck(an){const F=FERN[J.waffe];
  if(an){if(J.lade>0)return;if(!(J.mun[F.mun]>0)){J.beiLeer?.(F.mun);return}J.ziel=1;this.sT=0}
  else if(J.ziel){if(J.wurf>=F.ab)this.los(F);J.ziel=0}},
 los(F){const S=C.S,z=J.wurf,o=J.auge(new V),d=J.zielr?.(o)||J.richtung(),re=v3(Math.cos(J.yaw),0,-Math.sin(J.yaw)),v=mi(F.v[0],F.v[1],z),A=ART[F.mun];
  d.y+=Math.atan((9.81-A.auf)*F.weit/(2*v*v));d.normalize();
  if(J.waffe==='blas')o.addScaledVector(d,1.05).y-=.045;else{o.addScaledVector(re,.14).addScaledVector(d,.25);o.y+=.10}
  const g=J.Ge.neu(F.mun,o,d.multiplyScalar(v).add(v3(J.v.x*.5,0,J.v.z*.5)),{schaden:F.schaden*(J.werte.fernS||1)*(.35+.65*z),von:J,gift:!!F.gift,giftK:F.gift});
  J.mun[F.mun]--;J.lade=F.lade;J.wurf=0;J.nach=1;J.krach=F.krach;J.letzt=J.t;J.kraft=Math.max(0,J.kraft-F.kraft);if(J.stat)J.stat.schuesse++;
  this.ton(F.ton,F.ersatz);J.beiFern?.(g)},
 ton(n,[e,v,r]){const t=C.S.ton;if(t.hat?.(n+'0')||t.hat?.(n))t.spiel(n,.9);else t.spiel(e,v,undefined,r)},
 // Bild in der Hand, nach jaeger.waffen
 waffen(dt,ox,oy){const w=J.waffe,g=this.g[w];if(!g)return;const z=J.wurf,n=J.nach,L=J.lf||0,da=J.mun[FERN[w].mun]>0;
  if(w==='stein'){
   const a=ss(z,0,.25),[h,k,leer]=this.s;this.w=(this.w||0)+dt*(7+15*z)*(a>.1?1:0);
   h.visible=a<.35&&n<=.02&&J.lade<.35;k.visible=a>=.35;leer.visible=!h.visible&&!k.visible;h.scale.y=1;
   // kreist seitlich ueber der Hand, schraeg nach vorn geneigt
   k.rotation.set(0,0,0);k.quaternion.setFromEuler(_e.set(.42,0,-.30,'YXZ')).multiply(_q.setFromAxisAngle(HOCH,-this.w));leer.rotation.set(mi(-1.15,.25,n),.1,0);
   h.rotation.set(Math.sin(J.gang*Math.PI)*.14*J.bew,0,Math.cos(J.gang*Math.PI)*.10*J.bew);
   g.position.set(mi(.27,.31,a)+ox-n*.16+Math.cos(this.w)*.014*a,mi(-.15,.09,a)+oy-n*.10+Math.sin(this.w)*.014*a-L*.05,mi(-.50,-.55,a)-n*.26);g.rotation.set(-n*.6,mi(.1,0,a),0,'YXZ');
   if(z>.15&&(this.sT-=dt)<0){const t=C.S.ton;if(t.hat?.('schleuder_dreht')){t.spiel('schleuder_dreht',.5);this.sT=1.6}else{t.spiel('schwung',.16+.14*z,undefined,1.3+.5*z);this.sT=6.283/(7+15*z)}}
   this.h.stein.ellbogen(g,ELL)}
  else if(w==='blas'){
   // in Ruhe quer vor dem Koerper, beim Zielen am Mund; nach dem Stoss zuckt es kaum
   const a=ss(z,0,.45),ld=J.lade>0?ss(J.lade,0,.5)*(1-ss(J.lade,1.1,1.5)):0;
   g.position.set(mi(.20,.012,a)+ox*(1-.6*a)+ld*.05,mi(-.33,-.088,a)+oy*(1-.6*a)-ld*.12-L*.06,mi(-.28,-.085,a)+n*.012);g.rotation.set(mi(.20,.012,a)+ld*.30-L*.10,mi(.42,-.006,a)+ld*.25+L*.25,0,'YXZ');
   this.h.blas.ellbogen(g,ELL);this.h.blasL.ellbogen(g,ELLL)}
  else{const a=ss(z,0,.6),weg=!da||n>0&&n<.86||J.lade>.45;this.wh.visible=!weg;
   g.position.set(mi(.28,.34,a)+ox-n*.26,mi(-.36,.04,a)+oy-n*.02-L*.05,mi(-.54,-.34,a)-n*.34);g.rotation.set(mi(-.40,.75,a)-n*1.5-L*.35,mi(.16,-.25,a)+n*.3,mi(-.18,-.55,a)+n*.5,'YXZ');this.h.wurfholz.ellbogen(g,ELL)}}};
const _e=new T.Euler,_q=new T.Quaternion,HOCH=new V(0,1,0);
