// Lebensbalken ueber Menschen im Kampf und ueber angeschossenem Wild. Nur Anzeige; Schalter: ein.balken
import {T} from './kern.js';import {WERTE} from './arten.js';import {freieBahn} from './streiter.js';import {geschont} from './personen.js';
const V=T.Vector3,kl=T.MathUtils.clamp,N=14,WEIT=62;
let C=null,wurzel=null,L=[],takt=0,ziele=[];const _v=new V,_d=new V,sieht=new WeakMap,zeit=new WeakMap;
export const balken={name:'balken',
 bereit(ctx){C=ctx;wurzel=document.createElement('div');wurzel.id='balken';wurzel.setAttribute('aria-hidden','true');
  for(let i=0;i<N;i++){const e=document.createElement('div');e.hidden=true;e.innerHTML='<b></b><i><u></u><s></s></i>';wurzel.append(e);L.push({e,b:e.firstChild,u:e.querySelector('u'),s:e.querySelector('s'),w:null,name:'',p:-1,art:'',alt:1})}
  document.querySelector('#hud').prepend(wurzel)},
 ab(){for(const x of L){x.e.hidden=true;x.w=null}ziele=[]},leere(){this.ab()},
 hoert:{treffer(e){if(e.w)zeit.set(e.w,C.J.t)}},
 // wer einen Balken bekommt; zehnmal je Sekunde neu
 waehle(){
  const{S,J}=C,c=S.K.C.position,R=J.richtung(_d),A=[];
  const nimm=(w,art)=>{const d=Math.hypot(w.p.x-c.x,w.p.z-c.z);if(d>WEIT)return;const x=(w.p.x-c.x)/(d||1),z=(w.p.z-c.z)/(d||1),l=Math.hypot(R.x,R.z)||1,vor=(x*R.x+z*R.z)/l;if(vor<.35&&d>2)return;
   const wund=w.leben<w.max-.5,an=vor>Math.cos(Math.atan(.9/Math.max(1,d))+.035);
   if(art==='feind'?!(wund||an&&d<45||w.K?.art&&d<30):art==='freund'?!(wund&&d<34):!(wund&&J.t-(zeit.get(w)??-99)<16))return;
   A.push({w,art,d:d-(an?20:0)-(art==='feind'?6:0)})};
  for(const w of S.kaempfer)if(!w.tot&&!w.kind&&!geschont(w)&&w.T?.g.visible)nimm(w,w.partei==='clan'?'freund':'feind');
  for(const w of S.tiere)if(!w.tot&&!w.zahm&&WERTE[w.art])nimm(w,'tier');
  A.sort((a,b)=>a.d-b.d);A.length=Math.min(N,A.length);
  // hinter Baeumen und Felsen nichts verraten
  for(const x of A)sieht.set(x.w,freieBahn(S,c,x.w.p,null));
  ziele=A.filter(x=>sieht.get(x.w))},
 bild(dt){
  const{S,ein}=C,jagd=C.jagd(),an=ein.balken!==false&&jagd&&C.zustand()==='jagd';
  if(!an){if(L[0].w||ziele.length)this.ab();return}
  if((takt-=dt)<0){takt=.1;this.waehle()}
  const K=S.K.C,B=innerWidth,H=innerHeight;
  // Plaetze behalten, damit die Balken nicht springen
  for(const x of L)if(x.w&&!ziele.some(z=>z.w===x.w)){x.w=null;x.e.hidden=true}
  for(const z of ziele){let x=L.find(q=>q.w===z.w);if(!x){x=L.find(q=>!q.w);if(!x)continue;x.w=z.w;x.p=-1;x.alt=z.w.leben/z.w.max;const n=z.art==='tier'?C.t('tier.'+z.w.art)[0]:z.w.d?C.name(z.w.d):'';if(n!==x.name){x.name=n;x.b.textContent=n}if(z.art!==x.art){x.art=z.art;x.e.className='ba-'+z.art}}
   const w=z.w,t=w.T,g=t.A.gr*(w.gr||1);
   if(t.B?.kopf)t.punkt('kopf',_v,.6);else _v.set(w.p.x,w.p.y+g,w.p.z);
   _v.y+=z.art==='tier'?.24*Math.max(1,g*.7):.30;_v.project(K);
   if(_v.z>1||Math.abs(_v.x)>1.1||Math.abs(_v.y)>1.1){x.e.hidden=true;continue}
   const p=kl(w.leben/w.max,0,1);x.alt+=(p-x.alt)*(1-Math.exp(-dt*2.2));if(x.alt<p)x.alt=p;
   const s=kl(1.15-z.w.p.distanceTo(K.position)/90,.55,1.1);
   x.e.style.transform=`translate(${((_v.x*.5+.5)*B).toFixed(1)}px,${((.5-_v.y*.5)*H).toFixed(1)}px) translate(-50%,-100%) scale(${s.toFixed(2)})`;
   if(Math.abs(p-x.p)>.004){x.p=p;x.u.style.width=(p*100).toFixed(1)+'%';x.e.classList.toggle('knapp',p<.3)}
   x.s.style.width=(x.alt*100).toFixed(1)+'%';x.e.hidden=false}},
 get da(){return L.filter(x=>x.w&&!x.e.hidden).map(x=>({name:x.name,art:x.art,p:x.p}))}};
