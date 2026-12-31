// Laute zu Haut, Fell und Stoff (V18): nasse und matschige Schritte, Umhang im Wind, Seufzen, Lachen und Erschrecken der Leute, Hecheln und Schnauben nach der Hetzjagd.
// Alles echte Aufnahmen; fehlt eine, bleibt es still. Damit es nicht schwatzt, gibt es je Art eine Pause. Nur fuers Ohr, eigener Zufall
import {T,U} from './kern.js';
import {drinnen} from './modus.js';
import {weicherBoden} from './eindruck.js';
const kl=(x,a,b)=>x<a?a:x>b?b:x;let z_=770131;const r=()=>((z_=Math.imul(z_,1664525)+1013904223>>>0)/4294967296);
const WER={jaeger:'m',held:'m',jaegerin:'f',heldin:'f',alter:'a',aelteste:'f'},UMHANG=/^(haeuptling|wueste|tarnung)$/;
export class Laute{
 constructor(S){this.S=S;this.K=S.K;this.t=0;this.nass=0;this.pause={};S.ton.dazu=(g,v)=>this.schritt(g,v)}
 // Name aus dem Vorrat, sonst nichts; pause in Sekunden je Art
 ruf(n,v,p,pause,rate=1){const j=this.K.zeitL=(this.zeit||0);if(!this.S.ton.hat?.(n)||j<(this.pause[n]||0))return false;this.pause[n]=j+pause*(.7+.6*r());this.S.ton.spiel(n,v,p,rate);return true}
 // zu jedem eigenen Schritt (ton.js): durchnaesst quatscht der Stiefel, im Schlamm schmatzt er
 schritt(g,v){const S=this.S,p=S.J.p;if(g==='wasser'||g==='eis'||g==='schnee'||g==='holz')return;if(!drinnen(p)&&g!=='sand'&&g!=='fels'&&U.uNass.value>.5&&weicherBoden(S,p.x,p.z)){if(S.ton.hat('schritt_matsch')){S.ton.spiel('schritt_matsch',.62*v);return true/* ersetzt den gewoehnlichen Schritt */}}else if(this.nass>.25&&S.ton.hat('schritt_nass'))S.ton.spiel('schritt_nass',.5*v*this.nass);return false}
 tuch(v=.5){this.ruf('umhang_rauscht',v,null,.6)}
 stimme(t,was,v,pause){let w=WER[t.A.name];if(!w)return false;if(w==='a'&&was==='schreck')w='m';/* am Kopf, damit das Gesicht mitgeht (regung.js) */const e=t.B.kopf?.matrixWorld.elements;return this.ruf(was+'_'+w,v,e?new T.Vector3(e[12],e[13],e[14]):t.g.position,pause,t.A.name==='aelteste'?.93:1)}
 schreitet(dt){this.zeit=(this.zeit||0)+dt;if((this.t-=dt)>0)return;const S=this.S,J=S.J;this.t=.25;if(!J?.p)return;const W=S.W,p=J.p,im=!drinnen(p)&&W.hw(p.x,p.z)<-.12&&p.y<.4,feuer=S.Sz?.feuer?.(p)||0;this.nass=im?1:Math.max(0,this.nass-.25*(1/110+feuer/18));
  /* Umhang im Wind: der eigene und die der Naechsten */const w=U.uWind.value.z,frei=!this.K.innen&&!drinnen(p),eigen=UMHANG.test(S.eigeneTracht?.()||'')?1:0,nah=S.Tu?.nah<4?.45:0;S.ton.dauer?.('umhang_flattert',frei?kl((w-.95)*.7,0,.6)*Math.max(eigen,nah):0,null,.8);
  let hech=null;for(const t of this.K.koerper){if(!t.g.visible||!t.g.parent||t.tot)continue;const d=t.g.position.distanceTo(p);if(d>26)continue;
   if(t.wert?.mensch){if(d>14)continue;const m=t.reg;if(!m?.an)continue;/* am Feuer: ab und zu lacht oder seufzt jemand */if(S.traurig?.(t)){if(r()<.012)this.stimme(t,'seufzen',.45,30)}else if((t.sitzW||0)>.6&&r()<.0035)this.stimme(t,m.redet>0||r()<.7?'lachen':'seufzen',.42,24)}
   else if(t.puste>.55&&Math.abs(t.v)<2.4){if(t.wert.raub&&/wolf|hund|welpe/.test(t.art)){if(!hech||d<hech.d)hech={d,t}}else if(t.wert.huf)this.ruf('schnauben_muede',.7,t.g.position,3.4,kl(1.15-t.A.gr*.12,.8,1.1))}}
  /* ein Hecheln, das naechste; es klingt aus, wenn das Tier zu Atem kommt */S.ton.dauer?.('hecheln_wolf',hech?.95*kl(hech.t.puste*1.3-.3,0,1):0,hech?hech.t.g.position:null,.9)}
}
