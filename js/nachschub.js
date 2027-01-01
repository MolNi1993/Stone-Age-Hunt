// Texturen nach Bedarf: Das Spiel startet mit den kleinen Bildern aus assets/. Die grossen aus dem 4K-Paket (oder dieselben kleinen, gepackt, auf Karten mit
// wenig Speicher) kommen danach im Hintergrund, Streifen fuer Streifen, und werden reihenweise getauscht. Ein Worker laedt und entpackt (streifen in kern.js),
// gepackt wird auf der Grafikkarte (packen.js). Geht der Speicher aus, bleibt es bei dem, was schon da ist
import {T,Q,VIERK,PK,leereReihe,streifen,lagenStreifen,lagenSchritte,lagenMip,belege} from './kern.js';
const ZEILEN=64,EIN=1.4;// Zeilen je Streifen, Sekunden bis zur vollen Schaerfe
// Speicher der Karte in GB nach ihrem Namen, grob. Der Browser verraet ihn nicht
export function kartenGB(gl){let n='';try{const e=gl.getExtension('WEBGL_debug_renderer_info');n=String(gl.getParameter(e?e.UNMASKED_RENDERER_WEBGL:gl.RENDERER))}catch{}
 if(/mali|adreno|powervr|apple gpu|apple a\d/i.test(n)||/swiftshader|llvmpipe|basic render/i.test(n))return 2;if(/apple m/i.test(n))return 8;
 if(/intel/i.test(n))return/arc.*\b[ab][57]\d\d/i.test(n)?8:4;if(/radeon\(tm\) graphics|radeon (graphics|vega \d+ graphics|\d{3}m)/i.test(n))return 4;
 const z=+(/(?:rtx|gtx|rx|quadro rtx)\s*(\d{3,4})/i.exec(n)?.[1]||0),ti=/\bti\b|super|xtx?\b/i.test(n);
 if(/rtx/i.test(n))return z>=5070&&z%100>=70||z>=4070&&z<5000&&z%100>=70||z===3090||z===3080&&ti||z>=6800&&z<8000?16:/laptop|max-q/i.test(n)&&z%100<=50?4:z===3050||z===2050?4:8;
 if(/gtx/i.test(n))return z>=1070&&z<1600?8:z>=1650?4:z>=1060?4:2;if(/rx/i.test(n))return z>=6800||z===9070?16:z>=5500||z===580||z===570||z===590?8:4;return 8}
// Was bei so viel Speicher gilt. voll: 4K-Breite je Art (Boden, Rinde, Dinge); pack: 0 nichts, 1 nur die 4K-Bilder, 2 auch die kleinen
export const plan=gb=>gb<=2?{voll:{boden:2048,rinde:1024,ding:1024},pack:2}:gb<=4?{voll:{boden:4096,rinde:2048,ding:2048},pack:2}:gb<=8?{voll:{boden:4096,rinde:4096,ding:2048},pack:1}:{voll:{boden:4096,rinde:4096,ding:2048},pack:0};
// Wie viel je Bild: Jeder Schritt hat Kosten in Millionen Bildpunkten, takt ist, was je Bild dazukommt. Bleibt die Bildzeit nahe der ohne Nachladen, waechst
// takt langsam, sonst faellt er sofort. Alle 24 Bilder ruht es kurz: So bleibt bekannt, wie lange ein Bild ohne Nachladen dauert
export class Nachschub{
 constructor(K){this.K=K;this.L=[];this.Z=[];this.weich=[];this.fertig=new Promise(r=>this.ja=r);this.stand='wartet';this.n=this.ges=0;this.takt=.3;this.gut=0;this.grund=0;this.nr=0;this.kette=Promise.resolve();K.vorBild.push(()=>this.bild())}
 // art: Name im Paket; namen: Bilder der Reihe; ziel: [{value:Farbe},{value:Normalen}]
 melde(art,namen,ziel){this.L.push({art,namen,ziel})}
 // zu Beginn jedes Bilds; zeichnet gerade nichts (Reiter im Hintergrund), geht es trotzdem langsam weiter
 bild(){const t=performance.now(),dt=t-(this.zuletzt||t);this.zuletzt=t;if(this.Z.length||PK.p.off.length){const p=this.nr++%24;if(dt>0&&dt<400){if(p===0)this.grund=this.grund?this.grund*.6+dt*.4:dt;else if(p>3&&this.grund)this.takt=dt>this.grund*1.3+1.5?Math.max(.27,this.takt*.7):Math.min(5,this.takt*1.05)}this.arbeite(p<20)}
  if(this.weich.length){const g=this.K.R.getContext(),dt=Math.min(.1,this.K.dt||1/60);for(const w of this.weich){w.s=Math.max(0,w.s-dt*w.von/EIN);this.K.R.state.activeTexture(g.TEXTURE0);this.K.R.state.bindTexture(g.TEXTURE_2D_ARRAY,w.x);g.texParameterf(g.TEXTURE_2D_ARRAY,g.TEXTURE_MIN_LOD,w.s)}this.weich=this.weich.filter(w=>w.s>0)}}
 arbeite(neu=1){if(PK.p.raeume())this.K.R.resetState();if(!neu)return;this.gut=Math.min(this.gut+this.takt,Math.max(this.takt,this.Z[0]?.[1]||0));while(this.Z.length&&this.Z[0][1]<=this.gut+1e-6){const z=this.Z.shift();this.gut-=z[1];z[0]()}}
 // Schritte [was, Kosten] der Reihe nach, verteilt ueber die Bilder
 alle(L){return L.length?new Promise((ja,nein)=>{let n=L.length,aus=0;for(const[f,k]of L)this.Z.push([()=>{if(aus)return;try{f()}catch(e){aus=1;nein(e);return}if(!--n)ja()},k||0]);this.uhr??=setInterval(()=>{if(performance.now()-(this.zuletzt||0)>250){this.arbeite();if(!this.Z.length&&!PK.p.off.length){clearInterval(this.uhr);this.uhr=null}}},16)}):Promise.resolve()}
 // Eine Lage nach der anderen, auch wenn die Wueste gleichzeitig tauscht: Das Zwischenbild gibt es je Groesse nur einmal
 lage(t,i,S){const K=this.K,m=t.image.width/1e6,v=this.kette,h=S[0].height;/* vorher merken: nach dem Hochladen ist der Streifen freigegeben und hat Hoehe 0 */return this.kette=(async()=>{await v.catch(()=>0);await this.alle([...S.map((b,y)=>[()=>lagenStreifen(K,t,i,b,y*h),b.height*m*.2]),...lagenSchritte(K,t,i)])})()}
 // Zwischenbilder freigeben, sobald keine Lage mehr in Arbeit ist
 leere(){return this.kette=this.kette.catch(()=>0).then(()=>PK.p.leere())}
 async ruhe(){while(PK.p.off.length)await new Promise(r=>setTimeout(r,20))}
 async los(gb){const K=this.K,P=plan(gb),vier=VIERK.an&&VIERK.paket,pack=(vier?P.pack>0:true)&&PK.p.kann,was=vier?this.L:P.pack>1&&pack?this.L:[];this.gb=gb;if(!was.length){this.stand='klein';this.ja(this.stand);return}
  this.stand='laedt';this.ges=was.reduce((s,j)=>s+j.namen.length*2,0);const neu=[];
  try{/* Speicher gleich jetzt, noch hinter dem Ladebildschirm; der Boden zuerst: den sieht man immer */
   for(const j of[...was].sort((a,b)=>(a.art!=='boden')-(b.art!=='boden')))for(const k of[0,1]){const w=vier?Math.min(P.voll[j.art],VIERK.paket.mass[j.art]):j.ziel[0].value.image.width,t=leereReihe(K,w,w,j.namen.length,!k,pack);neu.push({j,k,w,t});if(t.eng||!belege(K,t))throw Error('Grafikspeicher')}
   if(pack&&!await PK.p.bereit())throw Error('Packen geht nicht');for(const q of[...neu]){await this.reihe(q,vier);neu.shift()}this.stand=vier?'vier':'gepackt'}
  catch(e){console.warn('Texturen:',e.message);this.stand='eng';/* ist die Karte ganz weg, merkt sich verloren() in spiel.js den Rueckfall: dafuer muss an stehen bleiben */if(vier&&!K.R.getContext().isContextLost()){VIERK.an=false;VIERK.aus=true}}
  await this.leere();for(const q of neu)q.t.dispose();clearInterval(this.uhr);this.uhr=null;K.R.resetState();this.ja(this.stand)}
 async reihe({j,k,w,t},vier){const K=this.K,g=K.R.getContext(),n=j.namen.length;/* der Boden wird in der Wueste getauscht (wuestenland.js): so lange hier gebaut wird, ruht das */const sperre=j.art==='boden'?this.boden:null;await sperre?.halt();
  try{const hole=i=>{if(i>=n)return null;const a=(sperre?.namen?.()||j.namen)[i],da=vier&&vier.da.includes(a),p=streifen((da?'assets/4k/':'assets/')+a+(k?'_n.jpg':'_f.webp'),w,ZEILEN);p.catch(()=>0);return p},V=[hole(0),hole(1)];
   for(let i=0;i<n;i++){const S=await V.shift();V.push(hole(i+2));await this.lage(t,i,S);this.n++}
   if(!t.pk)await this.alle([[()=>lagenMip(K,t),n*w*w/1e6*.05]]);await this.ruhe();if(g.isContextLost()||g.getError()===g.OUT_OF_MEMORY)throw Error('Grafikspeicher');
   await this.alle([[()=>{const alt=j.ziel[k].value;j.ziel[k].value=t;/* nicht aufspringen: erst so scharf wie vorher, dann langsam schaerfer */const d=Math.log2(w/alt.image.width),x=K.R.properties.get(t).__webglTexture;if(d>0&&!window.HALT){const q={x,s:d,von:d};this.weich.push(q);K.R.state.activeTexture(g.TEXTURE0);K.R.state.bindTexture(g.TEXTURE_2D_ARRAY,x);g.texParameterf(g.TEXTURE_2D_ARRAY,g.TEXTURE_MIN_LOD,d)}alt.dispose()},0]])}finally{sperre?.weiter()}}
}
