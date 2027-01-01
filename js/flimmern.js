// Hitzeflimmern (V19): Ueber heissem Boden und ueber Feuern zittert die Luft, in der Ferne spiegelt sich darin der Himmel. Hier nur die Staerke, verschoben wird beim Endbild (kern.js, heiss)
import {T,U,Q} from './kern.js';import {brand} from './brand.js';
const sm=T.MathUtils.smoothstep,STARK=[0,.5,.9];
export class Flimmern{
 constructor(S){this.S=S;const K=this.K=S.K;this.b=0;K.heiss=(m,tT)=>this.setze(m,tT);this.probe=null}
 // Boden: hohe Sonne, trocken, kein Schnee, kaum Wind; in der Wueste stark, ueber sommerlichem Gras ein Hauch
 boden(){const S=this.S,Z=S.Uhr,W=S.W;if(this.probe!==null)return this.probe;if(!Z.an||this.K.innen)return 0;const el=Math.asin(T.MathUtils.clamp(U.uSonne.value.y,-1,1))*57.3,wz=W.wuestig||0,tag=Z.sEl>0?1:0;
  return tag*sm(el,20,42)*(1-(Z.w?.[0]||0)*.85)*(1-(W.staub||0))*(1-sm(U.uSchnee.value,.02,.2))*(1-U.uNass.value)*(1-.45*sm(S.H.wind||0,.8,1.8))*(wz+(1-wz)*.20)}
 setze(m,tT){const K=this.K,c=K.C,k=STARK[Q.flimmer]||0,f=m.uFl.value;if(!k||K.unter){f.set(0,0,0,0);return}const b=this.b+=(this.boden()-this.b)*.05,p=c.position,L=[];
  for(const q of this.S.W.feuer||[]){if(!q.an||q.k<.25)continue;const d=Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z);if(d<28)L.push([d,q.x,q.y-(q.brand?1.3:.5),q.z,(q.brand?2.6:1.05)*Math.min(1.6,.55+.5*q.k)])}
  L.sort((x,y)=>x[0]-y[0]);for(let i=0;i<4;i++){const l=L[i],v=m.uFq.value[i];if(l)v.set(l[1],l[2],l[3],l[4]*(1-sm(l[0],20,28)));else v.set(0,0,0,0)}
  f.set(b*k,L.length?k:0,b>.35?(b-.35)*1.4*(k>.6?1:.5):0,0);if(f.x+f.y+f.z<.004)return;m.tT.value=tT;m.fkp.value.copy(p);m.fPV.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);m.fiPV.value.multiplyMatrices(c.matrixWorld,c.projectionMatrixInverse);m.fnf.value.set(c.near,c.far)}
}
