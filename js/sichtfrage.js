// Wer hinter einem Zelt, einer Wand oder einem Felsen steht, wird im Bild nicht gezeichnet. Dazu kommt am Ende des Bilds um jede Figur ein unsichtbarer Kasten,
// und die Grafikkarte zaehlt, ob davon etwas durchkommt. Die Antwort ist ein, zwei Bilder alt, darum ist der Kasten groesser, je schneller sich etwas bewegt,
// und wer neu ins Blickfeld kommt, gilt als sichtbar. Dreht sich nur der Kopf, aendert sich an der Verdeckung nichts
import * as T from 'three';
const NAH=4,FERN=95,MAX=72,ALT=5;
export class Sichtfrage{
 constructor(K){this.K=K;this.an=true;this.bild=0;this.M=[];this.frei=[];this.offen=[];this.auge=new T.Vector3(1e9,0,0);this.v=0;this.zahl=[0,0];this.sprung=0;/* so viele Meter Abstand je Schritt des Auges: 20 ist gemessen, darunter wird im Gehen niemand mehr ausgelassen */this.teil=20;this.p=new T.Vector3;this.m=new T.Matrix4;
  this.geo=new T.BoxGeometry(2,2,2);this.stoff=new T.MeshBasicMaterial({name:'sichtfrage',colorWrite:false,depthWrite:false,side:T.DoubleSide,transparent:true})}
 kasten(i){const g=this.K.R.getContext();return this.M[i]??=(()=>{const M=new T.Mesh(this.geo,this.stoff);M.layers.set(0);M.matrixAutoUpdate=M.matrixWorldAutoUpdate=false;M.frustumCulled=false;M.renderOrder=1e5;M.visible=false;this.K.S.add(M);
   M.onBeforeRender=()=>{const f=M.f;if(!f||this.laeuft)return;f.q=this.frei.pop()||g.createQuery();g.beginQuery(g.ANY_SAMPLES_PASSED_CONSERVATIVE,f.q);this.laeuft=f};
   M.onAfterRender=()=>{const f=M.f;if(!f||this.laeuft!==f)return;g.endQuery(g.ANY_SAMPLES_PASSED_CONSERVATIVE);this.laeuft=null;this.offen.push(f);M.f=null};return M})()}
 aus(){for(const M of this.M)M.visible=false;for(const t of this.K.koerper)if(t.vf)t.vf.weg=t.vf.zu=false}
 // vor dem eigentlichen Bild
 schritt(){const K=this.K,g=K.R.getContext(),c=K.C.position,F=K.wahl?.F;this.bild++;
  for(let i=0;i<this.offen.length;i++){const f=this.offen[i];if(!g.getQueryParameter(f.q,g.QUERY_RESULT_AVAILABLE)){if(this.bild-f.bild>30){g.deleteQuery(f.q);this.offen.splice(i--,1);f.vf.frage=0}continue}
   f.vf.zu=!g.getQueryParameter(f.q,g.QUERY_RESULT)&&f.bild>this.sprung;f.vf.ab=f.bild;f.vf.frage=0;this.frei.push(f.q);this.offen.splice(i--,1)}
  const w=this.auge.distanceTo(c);this.auge.copy(c);this.zahl[0]=this.zahl[1]=0;/* nach einem Ortswechsel gilt keine alte Antwort mehr */if(w>2){this.sprung=this.bild;this.v=0;this.aus();return}this.v=Math.max(w,this.v*.8);if(!this.an||!F){this.aus();return}
  let n=0;for(const t of K.koerper){const vf=t.vf;if(!vf)continue;vf.weg=false;if(!t.g.visible||t.weit||t.schar)continue;const e=t.g.matrixWorld.elements,d=Math.hypot(e[12]-c.x,e[13]-c.y,e[14]-c.z);if(d<NAH||d>FERN)continue;
   const k=t.kasten,gr=Math.max(Math.hypot(e[0],e[1],e[2]),.01),r=Math.max(k[3],k[4],k[5])*gr*1.8;this.p.set(e[12],e[13]+k[1]*gr,e[14]);if(!K.imBlick(this.p,r+1)){vf.ab=-99;continue}/* halb ausserhalb des Bilds zaehlt die Karte nichts: zeichnen, sonst fehlt er beim Umdrehen */if(!K.imBlick(this.p,-r*.6)){vf.zu=false;continue}
   const fig=vf.o?Math.hypot(e[12]-vf.o[0],e[14]-vf.o[2]):1;(vf.o??=[])[0]=e[12];vf.o[2]=e[14];
   this.zahl[0]++;if(vf.zu&&this.bild-vf.ab<=ALT){vf.weg=true;this.zahl[1]++}
   // Verdeckte jedes Bild, Sichtbare reihum jedes vierte
   const ra=.12+(this.v*Math.max(1,d/this.teil)+Math.min(.3,fig))*3;/* Steht das Auge im Kasten, sieht es nur dessen Rueckwand: dann lieber zeichnen */if(d<Math.hypot(k[3],k[4],k[5])*gr+ra*1.8+.5){vf.zu=vf.weg=false;continue}
   if(vf.frage||n>=MAX||!(vf.zu&&vf.weg)&&(this.bild+t.sk.id_)%4)continue;const M=this.kasten(n++),f=vf.f??={vf};f.bild=this.bild;vf.frage=1;M.f=f;M.visible=true;
   M.matrixWorld.copy(t.g.matrixWorld).multiply(this.m.makeScale(k[3]+ra/gr,k[4]+ra/gr,k[5]+ra/gr).setPosition(k[0],k[1],k[2]))}
  for(let i=n;i<this.M.length;i++)this.M[i].visible=false}
}
