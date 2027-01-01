// Laute zu Himmel, Wetter und Feuer (V19): die Sandwand von fern und beim Eintreffen, Schneefegen, grosses Feuer von nah, zischende Glut im Regen,
// Schritte in Asche, Fischschwaerme und das Knistern am Meeresgrund. Alles echte Aufnahmen; fehlt eine, bleibt es still. Nur fuers Ohr, eigener Zufall
import {T,U} from './kern.js';import {drinnen} from './modus.js';import {sturmLage,wuestenhitze} from './durst.js';
const sm=T.MathUtils.smoothstep,kl=(x,a,b)=>x<a?a:x>b?b:x;let z_=530917;const r=()=>((z_=Math.imul(z_,1664525)+1013904223>>>0)/4294967296);
export class Wetterlaute{
 constructor(S){this.S=S;this.K=S.K;this.t=0;this.zeit=0;this.pause={};this.vor=null;/* nach den nassen Schritten (laute.js) fragen */const alt=S.ton.dazu;S.ton.dazu=(g,v)=>this.asche(g,v)||!!alt?.(g,v)}
 ruf(n,v,p,pause,rate=1){if(!this.S.ton.hat?.(n)||this.zeit<(this.pause[n]||0))return false;this.pause[n]=this.zeit+pause*(.7+.6*r());this.S.ton.spiel(n,v,p,rate);return true}
 // verbrannter Boden unter dem Fuss, solange er trocken ist und kein Schnee darauf liegt
 asche(g,v){const S=this.S,p=S.J.p;if(g==='wasser'||g==='eis'||g==='schnee'||g==='holz'||drinnen(p)||U.uNass.value>.6||!S.W.verbrannt?.(p.x,p.z)||!S.ton.hat('schritt_asche'))return false;S.ton.spiel('schritt_asche',.62*v);return true}
 schwarm(x,y,z){const S=this.S;if(this.K.unter)this.ruf('fischschwarm_unten',.55,new T.Vector3(x,y,z),2.5);else if(y>-1.6)this.ruf('fischschwarm',.6,new T.Vector3(x,0,z),4)}
 schritt(dt){this.zeit+=dt;if((this.t-=dt)>0)return;this.t=.25;const S=this.S,W=S.W,K=this.K,ton=S.ton,c=K.C.position,frei=!K.innen&&!K.unter&&!drinnen(c),wz=W.wuestig||0;if(!ton?.dauer)return;
  // Sandsturm: Grollen, solange er noch anrueckt; ein Schwall in dem Augenblick, da er da ist; Prasseln, wo man geschuetzt sitzt
  const l=S.Uhr.an&&wz>.3?sturmLage(S.Uhr.zeit):null,t=l?.t??null;ton.dauer('sandwand_fern',frei&&t!==null?.8*sm(t,-1.7,-.12)*(1-sm(t,.02,.35))*sm(wz,.3,.8):0,null,1.4);
  if(frei&&t!==null&&this.vor!==null&&this.vor<-.05&&t>=-.05&&t<.12)this.ruf('sandwand_trifft',.95*sm(wz,.3,.8),null,40);this.vor=t;
  const st=W.staub||0,lee=wuestenhitze.hier5?.().lee||0;ton.dauer('sand_prasselt',frei&&st>.1?.7*st*lee:0,null,.8);
  // trockener Schnee, den der Wind treibt
  const wi=U.uWind.value.z;ton.dauer('schneefegen',frei?.6*sm(U.uSchnee.value,.35,.8)*sm(wi,1.0,2.0)*(1-U.uNass.value)*(1-.7*sm(c.y-Math.max(W.hoehe(c.x,c.z),0),6,30)):0,null,1.2);
  // Feuer: das naechste grosse von nah, Holz bricht, Regen zischt
  let nah=null,gr=null;for(const q of W.feuer||[]){if(!q.an||q.k<.25)continue;const d=Math.hypot(q.x-c.x,q.y-c.y,q.z-c.z);if(d<9&&(!nah||d<nah.d))nah={d,q};if((q.k>1.05||q.brand)&&d<34&&(!gr||d<gr.d))gr={d,q}}
  ton.dauer('feuer_nah_gross',gr?.95*(1-sm(gr.d,3,34)):0,gr?gr.q:this.ort||null,.5);if(gr){this.ort=gr.q;if(gr.d<22&&r()<.008)this.ruf('holz_bricht_glut',.8,new T.Vector3(gr.q.x,gr.q.y,gr.q.z),18,.94+r()*.12)}
  if(nah&&!K.innen&&U.uRegen.value>.15&&r()<.10*kl(U.uRegen.value*2,0,1))this.ruf('glut_zischt',.45,new T.Vector3(nah.q.x,nah.q.y-.4,nah.q.z),1.3,.92+r()*.2);
  // Grund des Meeres
  ton.dauer('grund_knistert',K.unter&&(W.meer?.(c.x,c.z)??-1e4)>-12?.6*sm(-c.y,.3,2):0,null,.4)}
}
