// Was den Regenwald lebendig macht (V22): Wasserfall mit Gischt, Gluehwuermchen und Falter unter den Kronen, Dunst nach dem Schauer, Tropfen von den Blaettern und der Klang des Waldes.
// Alles echte Aufnahmen; fehlt eine, bleibt es still. Nichts davon beeinflusst das Spiel, darum eigener Zufall
import {T,U} from './kern.js';import {WEIT,drinnen} from './modus.js';import {REGENWALD} from './regenwald.js';import {wasserfall} from './wasserfall.js';import {WALD} from './waldarten.js';import {ladeTier} from './tier.js';import {liste} from './ton.js';import {nahe} from './herdenton.js';
const sm=T.MathUtils.smoothstep,V=T.Vector3;let z_=771203;const r=()=>((z_=Math.imul(z_,1664525)+1013904223>>>0)/4294967296);
export class Waldleben{
 constructor(S){this.S=S;this.K=S.K;this.t=0;this.zeit=0;this.g=0;this.pause={};this.f=null;this.tau=0;const alt=S.ton.dazu;S.ton.dazu=(g,v)=>this.tritt(g,v)||!!alt?.(g,v)}
 ruf(n,v,p,pause,rate=1){if(!this.S.ton.hat?.(n)||this.zeit<(this.pause[n]||0))return false;this.pause[n]=this.zeit+pause*(.7+.6*r());this.S.ton.spiel(n,v,p,rate);return true}
 // die einundzwanzig grossen Tiere des Waldes: eins nach dem anderen, in kleinen Portionen, sobald seine Baeume stehen
 async tiere(){if(this.tl)return;this.tl=1;const ruhe=()=>new Promise(q=>setTimeout(q,this.S.J.an?24:0)),da=(await liste()).tiere||[];for(const n in WALD){if(!da.includes(n)||this.S.gibtArt(n))continue;await ladeTier(n,ruhe).catch(e=>console.warn('Koerper '+n,e));await ruhe()}this.tl=2}
 // dickes, nasses Laub unter dem Fuss
 tritt(g,v){const S=this.S,p=S.J.p;if(!WEIT||g!=='laub'&&g!=='gras'&&g!=='erde'||drinnen(p)||p.x<REGENWALD.ab||!S.ton.hat('schritt_dschungel')||S.W.verbrannt?.(p.x,p.z))return false;const o=S.W.land.rechne(p.x,p.z);if(o.re<.6||o.wald<.3)return false;S.ton.spiel('schritt_dschungel',.66*v);/* im Laufen reisst man Ranken mit */if(S.J.tempo>3&&o.wald>.6&&r()<.07)this.ruf('liane_reisst',.32,null,8,.95+r()*.1);return true}
 schritt(dt){if(!WEIT)return;this.zeit+=dt;const S=this.S,W=S.W,K=this.K,c=K.C.position,tr=W.tropisch||0,rl=W.rl;if(!rl)return;if(!this.tl&&rl.da===2)this.tiere();const[fx,fz]=REGENWALD.fall,d=Math.hypot(c.x-fx,c.z-fz),frei=!K.innen&&!K.unter&&!drinnen(c);
  // Wasserfall: gebaut, sobald man in die Naehe kommt
  if(!this.f&&rl.da===2&&d<900){this.f=wasserfall(W);this.f.M.visible=false;const R=K.R,a=R.getRenderTarget();R.setRenderTarget(K.rt);const p=R.compileAsync(this.f.M,K.C,K.S);R.setRenderTarget(a);Promise.race([p.catch(()=>0),new Promise(q=>setTimeout(q,8e3))]).then(()=>{K.D.add(this.f.M);this.f.fertig=1})}
  const f=this.f;if(f?.fertig){f.M.visible=!K.innen&&d<1400;if(f.M.visible&&d<170&&S.P){this.g+=dt*(d<70?15:8);while(this.g>1){this.g--;const k=r(),a=r()*6.283,q=Math.sqrt(r())*2.4;
     if(k<.45)S.P.neu({art:0,x:f.unten.x+Math.cos(a)*q,y:.3+r()*1.6,z:f.unten.z+Math.sin(a)*q,vx:Math.cos(a)*(.5+r()),vy:.5+r()*.9,vz:Math.sin(a)*(.5+r()),br:.35,w:.30,s0:.8+r()*.8,s1:4.2+r()*3,a:.085,ein:.25,l:4+r()*4,c:[.80,.86,.90]});
     else if(d<60)S.P.neu({art:3,x:f.unten.x+Math.cos(a)*q*.7,y:.1,z:f.unten.z+Math.sin(a)*q*.7,vx:Math.cos(a)*(.8+2*r()),vy:1.6+2.6*r(),vz:Math.sin(a)*(.8+2*r()),g:9.8,br:.1,s0:.010+r()*.016,l:.9,a:.8,c:[.9,.94,.97],ein:.02});
     else if(k>.8)S.P.neu({art:0,x:f.oben.x+(f.unten.x-f.oben.x)*.8+r()*2-1,y:f.hoch*(.2+.5*r()),z:f.oben.z+(f.unten.z-f.oben.z)*.8+r()*2-1,vy:-1.4,br:.5,w:.5,s0:.7,s1:3.2,a:.06,ein:.3,l:3.5,c:[.80,.86,.90]})}}}
  // Gluehwuermchen und Falter
  if(frei&&tr>.4&&S.P){const nass=U.uRegen.value,g=S.nacht?tr*(1-nass):0,fa=S.nacht||nass>.2?0:tr;this.w=(this.w||0)+dt*(g*9+fa*1.1);while(this.w>1){this.w--;const a=r()*6.283,q=3+Math.sqrt(r())*19,x=c.x+Math.cos(a)*q,z=c.z+Math.sin(a)*q,h=W.hoehe(x,z);if(h<-.6||h>c.y+5)continue;const y=Math.max(h,0);
    if(g>0)S.P.neu({art:1,x,y:y+.35+r()*2.6,z,irr:.04,br:.9,s0:.030+r()*.008,l:6+r()*5,c:[6.2,8.6,1.2],ein:.15,bl:1.3+r()*1.3});
    else{const k=r(),v=S.P.neu({art:8,x,y:y+.7+r()*1.8,z,irr:.34,br:1.1,s0:.040+r()*.034,l:9+r()*7,c:k<.45?[.05,.13,.34]:k<.7?[.44,.20,.04]:k<.88?[.50,.47,.36]:[.12,.20,.10],ein:.06});v.r=(r()-.5)*.9}}}
  // nach dem Schauer dampft der Wald
  const reg=U.uRegen.value;if(reg>.3)this.tau=1;else this.tau=Math.max(0,this.tau-dt/110);
  if(frei&&tr>.5&&this.tau>.05&&reg<.25&&S.P&&!S.nacht&&r()<dt*2.4*this.tau){const a=r()*6.283,q=12+r()*34,x=c.x+Math.cos(a)*q,z=c.z+Math.sin(a)*q,h=Math.max(0,W.hoehe(x,z));if(h<c.y+14)S.P.neu({art:0,x,y:h+.6,z,vx:(r()-.5)*.3,vy:.35+r()*.3,vz:(r()-.5)*.3,br:.1,w:.18,s0:1.6,s1:6+r()*4,a:.045,ein:.4,l:9+r()*5,c:[.78,.83,.84]})}
  if((this.t-=dt)>0)return;this.t=.25;const ton=S.ton;if(!ton?.dauer)return;const st=S.Uhr?.stunde??12,mo=sm(st,4.4,5.4)*(1-sm(st,7.4,8.8)),na=S.nacht?1-mo:0,tg=S.nacht?0:1-mo;const L=frei?tr*(1-.45*Math.min(1,reg)):0;
  // der Klang des Waldes; die Stimmen des Nordens treten dafuer zurueck (ton.js umgebung)
  const k=Math.round(L*20)/20;if(k!==(ton.rw||0)){ton.rw=k;if(ton.u)ton.umgebung(ton.u)}ton.dauer('regenwald_tag',.80*L*tg,null,2.5);ton.dauer('regenwald_nacht',.85*L*na,null,2.5);ton.dauer('regenwald_morgen',.85*L*mo,null,2.5);
  ton.dauer('wasserfall',f?.fertig&&!K.innen?1.5*(1-sm(d,150,330))*(K.unter?.5:1):0,f?f.unten:new V(fx,0,fz),.8);
  // der Regen trommelt auf das Blaetterdach; der gewoehnliche tritt zurueck
  const dach=frei?tr*sm(W.maske(c.x,c.z,0),.15,.6):0;ton.dauer('tropenregen',.95*dach*sm(reg,.05,.5),null,1.6);const rt=Math.round((1-.75*dach)*20)/20;if(rt!==(ton.regenT??1)){ton.regenT=rt;if(ton.u)ton.umgebung(ton.u)}
  if(frei&&tr>.5){const fern=(n,v,pause)=>{const a=r()*6.283;this.ruf(n,v,nahe(c,new V(c.x+Math.cos(a)*90,c.y+4,c.z+Math.sin(a)*90),9),pause,.95+r()*.1)};
   /* Bruellaffen morgens und abends, nachts weit weg ein Tiger, im Wind bricht oben ein Ast */if((mo>.3||st>17.3&&st<19.4)&&reg<.3&&r()<.03)fern('bruellaffe_ruf',.5,38);if(na>.6&&r()<.006)fern('tiger_bruell_fern',.55,170);if(r()<.0012+.012*sm(U.uWind.value.z,1.1,2)){const a=r()*6.283,q=14+r()*26,x=c.x+Math.cos(a)*q,z=c.z+Math.sin(a)*q;if(W.maske(x,z,0)>.4)this.ruf('ast_kracht',.9,new V(x,W.hoehe(x,z)+6,z),45,.94+r()*.12)}
   /* grosse Koerper im Blattwerk */for(const w of S.tiere)if(!w.tot&&w.v>1.1&&w.T.A.gr>.75&&!w.T.klettert){const e=Math.hypot(w.p.x-c.x,w.p.z-c.z);if(e<38&&W.maske(w.p.x,w.p.z,0)>.35){if(r()<.10*Math.min(2,w.v*.5))this.ruf('dickicht',.55*(1-sm(e,18,38))+.1,w.p,6,.92+r()*.16);break}}}
  ton.dauer('blaetter_tropfen',frei?.5*tr*this.tau*(1-Math.min(1,reg*3)):0,null,2)}
}
