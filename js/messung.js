// Grafiktest: vier Szenen, zusammen etwa eine Minute, danach ein Vorschlag, der zum Rechner passt. Das Blatt dazu steht in spiel.js.
// Gemessen wird getrennt: Rechenzeit des Prozessors, Zeit der Grafikkarte (Zeitabfrage) und Abstand der Bilder. Die Zeitabfrage zaehlt auch die Pausen mit, in
// denen die Karte auf Befehle wartet. Darum laeuft jede Szene in drei Aufloesungen: eingestellt, klein (die Karte hat nichts zu tun, uebrig bleibt der Prozessor)
// und gross (die Karte hat genug zu tun). Aus eingestellt und gross folgt, was an der Karte fest ist und was an den Bildpunkten haengt.
import {T,Q,STUFEN,REGLER} from './kern.js';import {Kampfart} from './kampf.js';
const V=T.Vector3,ss=T.MathUtils.smoothstep,KLEIN=.5,GROSS=1.6,MAXPUNKT=9e6;
export const Messung={an:false,leer:false,kamera:null,nimm:null,karte:null};

// ---------- Uhr der Grafikkarte ----------
// Ohne die Erweiterung (Firefox) wartet mit einzeln jedes Bild auf die Karte (readPixels). Nur jedes achte warten zu lassen, erwischt alle Bilder in der Schlange
class Karte{
 constructor(gl){this.gl=gl;this.e=gl.getExtension('EXT_disjoint_timer_query_webgl2');this.frei=[];this.offen=[];this.einzeln=false;this.p=new Uint8Array(4)}
 um(f,o){const{gl,e}=this;if(!e){f();if(this.einzeln){const t=performance.now();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,this.p);o.warte=performance.now()-t}return}
  const q=this.frei.pop()||gl.createQuery();gl.beginQuery(e.TIME_ELAPSED_EXT,q);try{f()}finally{gl.endQuery(e.TIME_ELAPSED_EXT)}this.offen.push([q,o]);this.lies()}
 lies(){const{gl,e}=this;if(!e)return;if(gl.getParameter(e.GPU_DISJOINT_EXT)){for(const[q]of this.offen)this.frei.push(q);this.offen=[];return}
  while(this.offen.length&&gl.getQueryParameter(this.offen[0][0],gl.QUERY_RESULT_AVAILABLE)){const[q,o]=this.offen.shift();o.gpu=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;this.frei.push(q)}}
 weg(){for(const[q]of this.offen)this.gl.deleteQuery(q);for(const q of this.frei)this.gl.deleteQuery(q);this.offen=[];this.frei=[]}
}
// ein Bild der Schleife (spiel.js): zeit ist die Zeit des Bilds, bild rechnet und zeichnet es
Messung.bild=(zeit,bild)=>{const o={zeit,cpu:0};if(Messung.leer){Messung.nimm?.(o);return}Messung.karte.um(()=>{const t=performance.now();bild();o.cpu=performance.now()-t},o);Messung.nimm?.(o)};

// ---------- Szenen ----------
const auge=(S,x,z,yaw,neig=0,h=1.65)=>{const C=S.K.C;C.position.set(x,Math.max(S.W.hoehe(x,z),0)+h,z);C.rotation.set(neig,yaw,0,'YXZ');C.fov=66;C.updateProjectionMatrix();C.updateMatrixWorld()};
const LEUTE=['jaeger','jaegerin','held','heldin'];
const frei=(W,x,z,r=.8)=>{if(W.hw(x,z)<.25)return false;let ok=true;W.stamm(x,z,r+.6,()=>ok=false);return ok&&!(W.sperren||[]).some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]+r)};
// alle Szenen liefern die Kamera: k(dt), je Bild einmal gerufen
const SZENEN=[
 // dichtester Wald in der Naehe, auf dem Weg mit den wenigsten Staemmen
 ({S})=>{const W=S.W,b=W.bI,[lx,lz]=W.lager;let best=[lx+60,lz+60],m=-1;S.wetter('mittag',1);for(let i=0;i<b.n;i+=Math.max(1,b.n/400|0)){const x=b.x[i],z=b.z[i],d=Math.hypot(x-lx,z-lz);if(d<90||d>620||W.hw(x,z)<1.5)continue;let n=0;W.stamm(x,z,28,()=>n++);if(n>m){m=n;best=[x,z]}}
  let a=0,w=1e9;for(let i=0;i<16;i++){let n=0;for(let s=-12;s<=12;s+=3)W.stamm(best[0]+Math.sin(i*.3927)*s,best[1]+Math.cos(i*.3927)*s,1.6,()=>n++);if(n<w){w=n;a=i*.3927}}
  S.herde('rentier',5,best[0]+Math.sin(a)*34,best[1]+Math.cos(a)*34,{weit:.8});let t=0;return dt=>{t+=dt;const s=-12+t*1.5;auge(S,best[0]+Math.sin(a)*s,best[1]+Math.cos(a)*s,a+Math.PI+Math.sin(t*.42)*.7)}},
 // volles Lager bei Nacht: die Sippe und 60 weitere Leute um das Feuer
 ({S,lager})=>{lager();S.wetter('nacht',2.2);const W=S.W,[lx,lz]=W.lager;let n=0;for(let i=0;i<400&&n<60;i++){const a=i*2.399,r=4.5+Math.sqrt(i/400)*24,x=lx+Math.sin(a)*r,z=lz+Math.cos(a)*r;if(!frei(W,x,z,.5))continue;
    const p=S.mensch(x,z,a,null,LEUTE[n%4],{}),geht=n%3===0;p.lodA=1;let u=n;p.tu=(dt,t)=>{u+=dt;if(!geht)return;const g=t.g,X=g.position.x+Math.sin(g.rotation.y)*.9*dt,Z=g.position.z+Math.cos(g.rotation.y)*.9*dt;if(frei(W,X,Z,.3)&&Math.hypot(X-lx,Z-lz)<32&&Math.hypot(X-lx,Z-lz)>3){g.position.x=X;g.position.z=Z;t.v=.9;g.rotation.y+=Math.sin(u*.5)*.3*dt}else{g.rotation.y+=1.9*dt;t.v=0}};n++}
  let t=0;return dt=>{t+=dt;const a=.1+t*.10,r=13-Math.min(5,t*.5);auge(S,lx+Math.sin(a)*r,lz+Math.cos(a)*r,a+Math.sin(t*.3)*.25,-.04,1.9)}},
 // am Ufer entlang, Blick ueber das Wasser
 ({S})=>{const W=S.W,[lx,lz]=W.lager;S.wetter('abend',1.4);let p=null;for(let r=12;r<700&&!p;r+=5)for(let a=0;a<6.28&&!p;a+=.08){const x=lx+Math.sin(a)*r,z=lz+Math.cos(a)*r;if(W.hw(x,z)>.3&&W.hw(x,z)<1.2&&W.hw(x+Math.sin(a)*11,z+Math.cos(a)*11)<-.6&&W.hw(x+Math.sin(a)*24,z+Math.cos(a)*24)<-.6&&frei(W,x,z,1.5))p=[x,z,a]}
  p??=[lx,lz,0];const[x,z,a]=p;S.herde('hirsch',4,x-Math.sin(a)*26+20,z-Math.cos(a)*26,{weit:.8});let t=0;return dt=>{t+=dt;const s=Math.sin(t*.25)*4;auge(S,x+Math.cos(a)*s,z-Math.sin(a)*s,a+Math.PI+Math.sin(t*.38)*.5,-.09)}},
 // Zweikaempfe im Schneesturm: Hiebe, Stiche und Paraden, niemand wird getroffen
 ({S})=>{const W=S.W,[lx,lz]=W.lager,o=S.platz(lx+30,lz-70,60,{wald:.3}),[x0,z0]=o;S.wetter('schnee',1.2,{nebel:[.0085,.012,.0009,.5],wind:1.6});S.Uhr.probe=.8;S.mengeF=2;let n=0;
  for(let i=0;i<120&&n<18;i++){const a=i*2.399,r=2.4+Math.sqrt(i/120)*20,x=x0+Math.sin(a)*r,z=z0+Math.cos(a)*r;if(!frei(W,x,z,1.4))continue;const w=i*1.7,P=[0,1].map(k=>{const q=k?1:-1,wa=(n+k)%2?'speer':'keule',p=S.mensch(x+Math.sin(w)*.95*q,z+Math.cos(w)*.95*q,w+(k?Math.PI:0),null,LEUTE[(n+k*2)%4],{});S.bewaffne(p,wa);p.lodA=1;p.kampf=new Kampfart(p);p.wa_=wa;return p});
   let u=n*.37%1.5,dran=n%2;const tu=(dt,t)=>{if(t===P[0]&&(u+=dt)>1.5){u=0;const a=P[dran],b=P[dran^=1];a.kampf.beginne(a.wa_==='speer'?'stich':'keule',{ziel:b.g.position,hoch:1.15});b.kampf.beginne('block',{ziel:a.g.position,hoch:1.15})}else if(t===P[0]&&u>.95)for(const p of P)if(p.kampf.art==='block')p.kampf.ende();if(t.kampf.frei)t.kampf.beginne('bereit',{ziel:P[t===P[0]?1:0].g.position,hoch:1.15});t.kampf.schritt(dt)};for(const p of P)p.tu=tu;n++}
  let t=0;return dt=>{t+=dt;const a=t*.11,r=11-Math.min(4.5,t*.6);auge(S,x0+Math.sin(a)*r,z0+Math.cos(a)*r,a+Math.sin(t*.4)*.2,-.05,1.75)}}];

// ---------- Ablauf ----------
// Kartenzeit an den Bildpunkten geteilt durch die feste, je Szene bei 1920 x 1080, gemessen mit einer sicher ausgelasteten Karte (kostentafel.mjs)
export const ANTEIL=[0.54,1.55,0.57,0.41];
// cpu: Zeit des Prozessors samt dem, was der Browser fuer die Befehle braucht; fest und punkt: Kartenzeit in der eingestellten Aufloesung; abst: Abstand der Bilder
export const trenne=(a,k,g,i)=>{const r=g.punkte/a.punkte-1,q=ANTEIL[i]*a.punkte/2073600,ges=r>0?Math.min(a.gpu,g.gpu/(1+r*q/(1+q)*.85)):a.gpu,punkt=Math.max(0,Math.min(ges,(g.gpu-ges)/(r||1)));
 return{cpu:Math.min(a.cpu,k.cpu*1.1),fest:r>0?ges-punkt:Math.max(0,a.gpu-(a.gpu-g.gpu)/-r),punkt:r>0?punkt:Math.max(0,(a.gpu-g.gpu)/-r),abst:a.abst,klein:k.abst}};
const mitte=(L,q=.5)=>{const a=L.filter(x=>x!=null).sort((x,y)=>x-y);return a.length?a[Math.min(a.length-1,a.length*q|0)]:null};
// Durchschnitt ohne die groessten 3 %: Bilder kommen oft stossweise, der mittlere Wert taeuscht dann
const schnitt=L=>{const a=[...L].sort((x,y)=>x-y),n=Math.max(1,Math.ceil(a.length*.97));return a.length?a.slice(0,n).reduce((x,y)=>x+y,0)/n:16.7};
// sammelt Bilder ueber die Dauer (s); die ersten weg Sekunden zaehlen nicht
const sammle=(dauer,weg,ab)=>new Promise(r=>{const L=[];let t0=null,vor=null;Messung.nimm=o=>{if(ab()){Messung.nimm=null;return r(null)}t0??=o.zeit;const t=(o.zeit-t0)/1000;if(vor!==null&&t>weg){o.abst=o.zeit-vor;L.push(o)}vor=o.zeit;if(t>=dauer){Messung.nimm=null;r(L)}}});
// {S, lager: stellt die Lagerszene, schwarz(an,ms), melde(nr), ab(): abgebrochen, groesse, kurz} -> {takt, L: je Szene {cpu, fest, punkt, abst}} in ms oder null
export async function messe({S,lager,schwarz,melde,ab,groesse,kurz=0}){
 const px=Q.px,L=[],K=S.K;let takt=16.7;Messung.karte=new Karte(K.R.getContext());Messung.an=true;const warte=n=>sammle(n,0,ab);
 try{for(let i=0;i<SZENEN.length;i++){
   await schwarz(true,250);if(ab())return null;
   if(!i){Messung.leer=true;const l=await sammle(.6,.1,ab);Messung.leer=false;if(!l)return null;takt=Math.min(34,Math.max(4,schnitt(l.map(o=>o.abst))))}
   Q.px=px;groesse();S.mengeF=undefined;S.leere();S.friedlich=true;S.J.an=false;S.J.zeig();Messung.kamera=SZENEN[i]({S,lager});K.lumNeu=S.W.neu=K.fernNeu=true;Messung.kamera(0);melde(i);
   if(!await warte(.5))return null;await schwarz(false,250);
   const stueck=async(f,dauer,weg,einzeln=true)=>{Messung.karte.einzeln=einzeln;Q.px=px*f;groesse();const L=await sammle(dauer,weg,ab);if(!L||!await warte(.12))return null;Messung.karte.lies();
     return{cpu:mitte(L.map(o=>o.cpu),.6),gpu:mitte(L.map(o=>o.gpu??(o.warte==null?null:o.warte+o.cpu*.6)),.6)??0,abst:schnitt(L.map(o=>o.abst)),punkte:K.W*K.H}};
   const a=await stueck(1,kurz?2.6:6,kurz?.7:1.2);if(!a)return null;const k=await stueck(KLEIN,kurz?1.8:3,.5,false);if(!k)return null;
   // auf sehr grossen Bildschirmen nicht noch groesser, das braeuchte zu viel Speicher: dann gilt das kleine Bild als zweiter Punkt
   const f=Math.min(GROSS,Math.sqrt((window.GRAFIKMAX||MAXPUNKT)/a.punkte)),g=f>1.2||!Messung.karte.e?await stueck(f>1.2?f:KLEIN,kurz?1.8:3,.5):k;if(!g)return null;L.push({a,k,g,...trenne(a,k,g,i)})}
  return{takt:Math.min(takt,...L.map(e=>Math.min(e.abst,e.klein))),L}}
 finally{Messung.an=Messung.leer=false;Messung.kamera=Messung.nimm=null;Messung.karte.weg();S.mengeF=undefined;Q.px=px;groesse()}}

// ---------- Vorschlag ----------
// Je Szene: um welchen Anteil eine Stufe gegenueber „hoch“ [Prozessor, festen Kartenteil, Punktanteil] aendert. Mit dem Grafiktest selbst gemessen (kosten.mjs, kostentafel.mjs)
export const KOSTEN=[{schatten:{niedrig:[-.22,-.34,-.06],mittel:[-.13,-.15,-.04],ultra:[.38,.61,.05]},gras:{niedrig:[-.13,-.16,-.02],mittel:[-.11,-.1,0],ultra:[.09,.14,0]},weite:{niedrig:[-.11,-.16,0],mittel:[0,0,0],ultra:[0,.15,0]},spiegel:{niedrig:[0,0,-.02],mittel:[0,0,-.02],ultra:[0,.06,0]},umgeb:{niedrig:[-.01,0,-.05],mittel:[0,0,0],ultra:[0,0,.03]},gi:{niedrig:[-.01,0,-.06],mittel:[0,0,0],ultra:[0,0,.09]},sonden:{niedrig:[-.01,0,-.02],mittel:[-.01,0,-.02],ultra:[0,0,.01]},fell:{niedrig:[-.02,0,0],mittel:[0,0,0],ultra:[.02,.13,0]},leute:{niedrig:[0,0,0],mittel:[-.04,-.02,0],ultra:[0,0,0]},relief:{niedrig:[0,-.01,-.08],mittel:[0,-.01,-.08],ultra:[0,.01,.04]},spuren:{niedrig:[-.01,-.02,-.01],mittel:[-.01,-.02,-.01],ultra:[0,.02,.01]},wolken:{niedrig:[0,-.02,-.02],mittel:[0,-.02,-.02],ultra:[0,.02,.02]},msaa:{1:[0,-.16,-.16],2:[0,-.12,-.03],8:[0,.12,.06],.5:[0,-.26,-.26]},dunst:{niedrig:[-.01,0,-.05],mittel:[0,0,0],ultra:[.07,.06,.01]},unschaerfe:{niedrig:[0,0,-.02],mittel:[0,0,-.02],ultra:[0,0,.01]},haut:{niedrig:[0,-.08,0],mittel:[0,0,0],ultra:[0,0,0]},regung:{niedrig:[-.04,0,0],mittel:[0,0,0],ultra:[0,0,0]},stoff:{niedrig:[0,0,0],mittel:[0,0,0],ultra:[0,0,0]},schmutz:{niedrig:[0,0,0],mittel:[0,0,0],ultra:[0,0,0]}},{schatten:{niedrig:[0,0,-.09],mittel:[0,0,-.04],ultra:[.05,.36,.05]},gras:{niedrig:[0,-.3,0],mittel:[0,0,-.04],ultra:[.03,.28,0]},weite:{niedrig:[-.03,0,-.03],mittel:[-.03,0,0],ultra:[0,.18,0]},spiegel:{niedrig:[-.03,0,-.02],mittel:[0,0,-.02],ultra:[.04,.2,0]},umgeb:{niedrig:[-.01,0,-.03],mittel:[0,0,0],ultra:[0,0,.01]},gi:{niedrig:[-.01,0,-.03],mittel:[0,0,0],ultra:[0,0,.05]},sonden:{niedrig:[-.01,0,-.01],mittel:[-.01,0,-.01],ultra:[0,0,.01]},fell:{niedrig:[0,0,-.04],mittel:[0,0,-.02],ultra:[0,.22,0]},leute:{niedrig:[-.08,-.19,-.11],mittel:[0,0,-.04],ultra:[.05,.63,0]},relief:{niedrig:[0,-.01,-.08],mittel:[0,-.01,-.08],ultra:[0,.01,.04]},spuren:{niedrig:[-.01,-.02,-.01],mittel:[-.01,-.02,-.01],ultra:[0,.02,.01]},wolken:{niedrig:[0,-.02,-.02],mittel:[0,-.02,-.02],ultra:[0,.02,.02]},msaa:{1:[0,-.16,-.16],2:[0,-.19,-.05],8:[0,.42,0],.5:[0,-.26,-.26]},dunst:{niedrig:[-.01,0,-.03],mittel:[0,-.04,0],ultra:[0,.09,.01]},unschaerfe:{niedrig:[0,0,-.02],mittel:[0,0,-.02],ultra:[0,0,.01]},haut:{niedrig:[0,0,0],mittel:[0,0,-.04],ultra:[0,0,0]},regung:{niedrig:[-.22,0,0],mittel:[0,0,0],ultra:[0,0,0]},stoff:{niedrig:[-.05,0,-.06],mittel:[0,0,0],ultra:[0,0,0]},schmutz:{niedrig:[0,0,0],mittel:[0,0,0],ultra:[0,0,0]}},{schatten:{niedrig:[-.05,-.18,-.09],mittel:[0,-.1,-.06],ultra:[.02,.16,.11]},gras:{niedrig:[0,-.22,0],mittel:[0,-.12,-.02],ultra:[0,.1,.02]},weite:{niedrig:[-.1,-.08,0],mittel:[-.1,-.19,0],ultra:[.07,.05,0]},spiegel:{niedrig:[-.02,0,-.02],mittel:[0,0,-.02],ultra:[.05,.05,0]},umgeb:{niedrig:[-.01,0,-.08],mittel:[0,0,0],ultra:[0,0,.04]},gi:{niedrig:[-.01,0,-.1],mittel:[0,0,0],ultra:[0,0,.14]},sonden:{niedrig:[-.01,0,-.03],mittel:[-.01,0,-.03],ultra:[0,0,.02]},fell:{niedrig:[0,0,0],mittel:[-.02,-.02,0],ultra:[0,0,0]},leute:{niedrig:[-.05,-.04,0],mittel:[0,-.07,0],ultra:[0,0,0]},relief:{niedrig:[0,-.01,-.08],mittel:[0,-.01,-.08],ultra:[0,.01,.04]},spuren:{niedrig:[-.01,-.02,-.01],mittel:[-.01,-.02,-.01],ultra:[0,.02,.01]},wolken:{niedrig:[0,-.02,-.02],mittel:[0,-.02,-.02],ultra:[0,.02,.02]},msaa:{1:[0,-.16,-.16],2:[0,-.16,0],8:[0,.16,0],.5:[0,-.26,-.26]},dunst:{niedrig:[.01,0,-.08],mittel:[0,-.03,0],ultra:[.02,0,.01]},unschaerfe:{niedrig:[0,0,-.02],mittel:[0,0,-.02],ultra:[0,0,.01]},haut:{niedrig:[-.04,-.04,0],mittel:[0,0,0],ultra:[0,0,0]},regung:{niedrig:[-.21,-.06,0],mittel:[0,0,0],ultra:[0,0,0]},stoff:{niedrig:[-.06,0,0],mittel:[0,0,0],ultra:[0,0,0]},schmutz:{niedrig:[0,0,0],mittel:[0,0,0],ultra:[0,0,0]}},{schatten:{niedrig:[0,-.19,-.08],mittel:[0,-.12,-.06],ultra:[.04,.11,.08]},gras:{niedrig:[0,-.18,0],mittel:[0,-.16,0],ultra:[0,.07,0]},weite:{niedrig:[0,-.16,0],mittel:[-.04,0,0],ultra:[.03,.02,0]},spiegel:{niedrig:[-.03,0,-.02],mittel:[0,0,-.02],ultra:[0,0,0]},umgeb:{niedrig:[-.01,0,-.05],mittel:[0,0,0],ultra:[0,0,.02]},gi:{niedrig:[-.01,0,-.06],mittel:[0,0,0],ultra:[0,0,.09]},sonden:{niedrig:[-.01,0,-.02],mittel:[-.01,0,-.02],ultra:[0,0,.01]},fell:{niedrig:[0,-.09,0],mittel:[0,-.07,0],ultra:[0,0,0]},leute:{niedrig:[-.08,-.26,0],mittel:[-.03,-.16,0],ultra:[.11,.18,.07]},relief:{niedrig:[0,-.01,-.08],mittel:[0,-.01,-.08],ultra:[0,.01,.04]},spuren:{niedrig:[-.01,-.02,-.01],mittel:[-.01,-.02,-.01],ultra:[0,.02,.01]},wolken:{niedrig:[0,-.02,-.02],mittel:[0,-.02,-.02],ultra:[0,.02,.02]},msaa:{1:[0,-.16,-.16],2:[0,-.14,-.04],8:[0,.05,.1],.5:[0,-.26,-.26]},dunst:{niedrig:[0,0,-.05],mittel:[0,0,0],ultra:[0,0,.01]},unschaerfe:{niedrig:[0,0,-.02],mittel:[0,0,-.02],ultra:[0,0,.01]},haut:{niedrig:[0,-.04,0],mittel:[0,0,0],ultra:[0,0,0]},regung:{niedrig:[-.21,-.07,0],mittel:[0,0,0],ultra:[0,0,0]},stoff:{niedrig:[0,0,0],mittel:[0,0,0],ultra:[0,0,0]},schmutz:{niedrig:[0,0,0],mittel:[0,0,0],ultra:[0,0,0]}}];
const PX=[.5,.67,.75,1,1.25,1.5],VIER=['niedrig','mittel','hoch','ultra'];
// was ein Schritt nach unten dem Bild schadet: von ultra auf hoch, von hoch auf mittel, von mittel auf niedrig
const WERT={schatten:[1,2.2,4],gras:[1,2.2,3.5],weite:[1,3,4.5],spiegel:[.5,1,1.6],umgeb:[.5,.2,2.6],gi:[.4,.1,1.8],sonden:[.3,1.4,.2],fell:[.7,1.6,2.6],haut:[.9,1.8,.1],regung:[.8,.1,1.2],stoff:[.1,1.2,1.4],schmutz:[1,1.2,.1],leute:[.8,2,3.2],relief:[.5,1.4,.3],spuren:[.4,1,.3],wolken:[.3,1.6,.5],dunst:[.3,1.2,.2],unschaerfe:[.2,.4,.1]},GLATT=[.5,1,2,4],GLATTWERT=[4,2.6,3.5],PXWERT={.67:9,.75:5,1:6,1.25:1.6,1.5:1};
const teil=(n,w,i)=>{let s=1;const t=KOSTEN[n];for(const k in REGLER)s+=t?.[k]?.[w[k]]?.[i]??0;return Math.max(.15,s+(t?.msaa?.[w.msaa]?.[i]??0))};
// Zeiten einer Szene mit anderen Werten. Ist schon beim kleinen Bild der Abstand groesser, als Prozessor und Bildschirmtakt erklaeren, bremst die Befehlsannahme im Browser: zaehlt zum Prozessor
const rechne=(e,n,von,nach,takt)=>{const roh=Math.max(e.cpu,e.fest+e.punkt*KLEIN*KLEIN),c=e.klein>Math.max(roh*1.15,takt*Math.ceil(roh/takt-.05)*1.1)?e.klein:e.cpu;
 return{cpu:c*teil(n,nach,0)/teil(n,von,0),gpu:e.fest*teil(n,nach,1)/teil(n,von,1)+e.punkt*teil(n,nach,2)/teil(n,von,2)*(nach.px/von.px)**2}};
export const werte=(stufe,eigen={})=>{const s=STUFEN[stufe]||STUFEN.mittel,w={px:eigen.px||s.px,msaa:eigen.msaa||s.msaa};for(const k in REGLER)w[k]=eigen[k]||(STUFEN[stufe]?stufe:'mittel');return w};
// ziel 0 fluessig (90 Bilder je Sekunde), 1 ausgewogen (60), 2 schoen (ab 40). Liefert {stufe,eigen,szenen:[{jetzt,dann,wer}],knapp,gleich}
export function vorschlag({takt,L:erg},ziel,stufe,eigen){
 const Z=[10.6,15.4,23][ziel],von=werte(stufe,eigen),w={px:1.25,msaa:4};for(const k in REGLER)w[k]='ultra';
 // zu viel ist, was ueber dem Ziel liegt, Prozessor und Karte getrennt; ein wenig Luft fuer unruhige Bilder beim Prozessor
 const zuviel=q=>{let s=0;erg.forEach((e,n)=>{const r=rechne(e,n,von,q,takt);s+=Math.max(0,r.cpu*1.08-Z)+Math.max(0,r.gpu-Z)});return s};
 // immer den Schritt, der am meisten Zeit je Schaden am Bild spart; was fast nichts bringt, bleibt schoen
 let s=zuviel(w);while(s>.01){let best=null,m=.05;const pruef=(k,v,schaden)=>{const q={...w,[k]:v},g=(s-zuviel(q))/schaden;if(g>m){m=g;best=q}};
   for(const k in REGLER){const i=VIER.indexOf(w[k]);if(i>0)pruef(k,VIER[i-1],WERT[k][3-i])}{const i=PX.indexOf(w.px);if(i>0)pruef('px',PX[i-1],PXWERT[w.px])}{/* 4x, 2x, zeitlich, zeitlich mit kleinerem Bild */const i=GLATT.indexOf(w.msaa);if(i>0)pruef('msaa',GLATT[i-1],GLATTWERT[i-1])}
   if(!best)break;Object.assign(w,best);s=zuviel(w)}
 // zurueck nach oben, was am Ende doch nicht noetig war, das Wichtigste zuerst
 for(let neu=true;neu;){neu=false;const H=[];for(const k in REGLER){const i=VIER.indexOf(w[k]);if(i<3)H.push([WERT[k][2-i],k,VIER[i+1]])}const i=PX.indexOf(w.px);if(w.px<1.25)H.push([PXWERT[PX[i+1]],'px',PX[i+1]]);{const i=GLATT.indexOf(w.msaa);if(i<3)H.push([GLATTWERT[i],'msaa',GLATT[i+1]])}
  for(const[,k,v]of H.sort((a,b)=>b[0]-a[0]))if(zuviel({...w,[k]:v})<=s+.02){w[k]=v;neu=true;break}}
 // die Grundstufe ist die, bei der am wenigsten einzeln abweicht; bei Gleichstand die hoehere
 const gleichQ=(k,a,b)=>REGLER[k].every(f=>JSON.stringify(STUFEN[a][f])===JSON.stringify(STUFEN[b][f]));/* „niedrig“ und „mittel“ sind bei manchen Reglern dasselbe */
 let st='hoch',n=99;for(const g of[...VIER].reverse()){const x=Object.keys(REGLER).filter(k=>!gleichQ(k,w[k],g)).length+(STUFEN[g].px!==w.px)+(STUFEN[g].msaa!==w.msaa);if(x<n){n=x;st=g}}
 for(const k in REGLER)if(gleichQ(k,w[k],st))w[k]=st;
 const e={};for(const k in REGLER)if(w[k]!==st)e[k]=w[k];if(STUFEN[st].px!==w.px)e.px=w.px;if(STUFEN[st].msaa!==w.msaa)e.msaa=w.msaa;
 let knapp=false;const bps=r=>Math.round(1000/Math.max(takt,r.cpu,r.gpu)),szenen=erg.map((x,i)=>{const a=rechne(x,i,von,von,takt),b=rechne(x,i,von,w,takt);if(1000/Math.max(b.cpu,b.gpu)<[90,60,40][ziel]*.97)knapp=true;return{jetzt:bps(a),dann:bps(b),wer:Math.max(a.cpu,a.gpu)<Z?'luft':a.cpu>a.gpu?'prozessor':'karte'}});
 return{stufe:st,eigen:e,werte:w,von,szenen,knapp,gleich:Object.keys(w).every(k=>w[k]===von[k])}}
