// Feuer, das sich ausbreitet: Felder von 4 m brennen und stecken Nachbarn an, mit dem Wind schnell, gegen ihn kaum.
// Naesse, Schnee, Wege, Kies, Wasser und die Lager halten es auf, Regen loescht es. Verbranntes bleibt schwarz und waechst nach
import {T,U,Q} from './kern.js';import {drinnen} from './modus.js';
const FE=4,N=256,FENSTER=500,MAX=220,WEIT_=2400,LAGER=27,NACH=6*24,TAKT=.4,kl=T.MathUtils.clamp,sm=T.MathUtils.smoothstep,zf=(a,b)=>a+Math.random()*(b-a);
const D=new Uint8Array(N*N*2),tex=new T.DataTexture(D,N,N,T.RGFormat,T.UnsignedByteType);export const BRAND=tex;/* decke.js malt es in das Bild, aus dem alle lesen */tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true;U.tBR.value=tex;
const K=(i,j)=>(i+1048576)*2097152+j+1048576,I=k=>Math.floor(k/2097152)-1048576,J_=k=>k%2097152-1048576;
let C=null,an=false,gesamt=0,takt=0,neuT=0,neu=false,warAn=0,gemeldet=0,schonT=0,rein=false;
const B=new Map,A=new Map;// brennende Felder; verbrannte: Feld -> Zeit in Spielstunden
const _n=new T.Vector3,tx=(k,...a)=>C.t('v7.brand.'+k,...a),zeit=()=>C.S.Uhr.zeit;
const punkt=(i,j,r,g)=>{const o=((j&255)*N+(i&255))*2;D[o]=r*255;D[o+1]=g*255;tex.needsUpdate=true};
const nah=(i,j)=>Math.abs((i+.5)*FE-U.uBM.value.x)<FENSTER&&Math.abs((j+.5)*FE-U.uBM.value.y)<FENSTER;
// frisch schwarz mit Glut, nach zwei Tagen gruent es, nach sechsen ist nichts mehr zu sehen
const alt=t=>{const a=zeit()-t;return[1-sm(a,48,NACH),a<3?(1-a/3)*.55*(1-C.S.Uhr.nass):0]};
function mitte(x,z){U.uBM.value.set(Math.round(x/FE)*FE,Math.round(z/FE)*FE);D.fill(0);for(const[k,t]of A){const i=I(k),j=J_(k);if(nah(i,j))punkt(i,j,...alt(t))}tex.needsUpdate=true;neu=true}
// wie gut ein Feld brennt: Grasland gut, Nadelwald besser, Weg, Kies, Fels, Hochgebirge und Lager nicht
function futter(x,z){const W=C.W,h=W.hw(x,z);if(h<.25||W.lagerBei(x,z).d<LAGER)return 0;
 return(.75+.5*W.maske(x,z,0))*(1-.9*W.maske(x,z,1))*(1-.95*W.maske(x,z,2))*sm(W.normale(x,z,_n).y,.62,.82)*(1-sm(h,170,300))}
const trocken=()=>{const u=C.S.Uhr;return kl(1-u.nass*1.15,0,1)*kl(1-u.schnee*1.7,0,1)*(1-.95*u.w[1])*(1-.4*u.pfu)};
function lege(i,j,f){const x=(i+.5)*FE+zf(-1,1),z=(j+.5)*FE+zf(-1,1),w=C.W.maske(x,z,0),l=(11+20*w)*zf(.8,1.25);B.set(K(i,j),{i,j,x,z,y:C.W.hoehe(x,z),h:C.W.hoehe((i+.5)*FE,(j+.5)*FE),w,f,l,br:l,a:0,k:0,s:Math.random()});gesamt++;neu=true}
export const brand={name:'brand',B,A,
 bereit(ctx){C=ctx;C.W.verbrannt=(x,z)=>an&&D[((Math.floor(z/FE)&255)*N+(Math.floor(x/FE)&255))*2]>110;C.S.P.extra=(P,F,Q,n)=>male(P,F,Q,n)},
 auf(){an=true;B.clear();A.clear();const L=C.v5().brand||[];for(let i=0;i+1<L.length;i+=2)A.set(L[i],L[i+1]);gesamt=0;warAn=0;gemeldet=0;mitte(C.J.p.x,C.J.p.z);licht([])},
 ab(){merke();an=false;B.clear();D.fill(0);tex.needsUpdate=true;licht([])},
 leere(){B.clear();licht([])},
 // zuenden: wahr, wenn es brennt. k: wie leicht (Blitz leichter als ein Funke)
 zuende(x,z,k=1){if(!an||drinnen({x,z}))return false;const i=Math.floor(x/FE),j=Math.floor(z/FE),q=K(i,j);if(B.has(q)||zeit()-(A.get(q)??-1e9)<48)return false;const f=futter(x,z);if(f*trocken()*k<.24||B.size>=MAX)return false;if(!B.size)gesamt=0;lege(i,j,f);return true},
 trocken:()=>trocken(),futter,
 schritt(dt){const S=C.S,J=C.J,W=C.W,u=S.Uhr;if(!an)return;
  if(!drinnen(J.p)&&Math.hypot(J.p.x-U.uBM.value.x,J.p.z-U.uBM.value.y)>64)mitte(J.p.x,J.p.z);
  if((takt+=dt)<TAKT)return;dt=takt;takt=0;
  if((schonT+=dt)>9&&A.size){schonT=0;for(const[k,t]of A){if(zeit()-t>NACH){A.delete(k);if(nah(I(k),J_(k)))punkt(I(k),J_(k),0,0)}else if(zeit()-t<4&&nah(I(k),J_(k)))punkt(I(k),J_(k),...alt(t))}}
  if(!B.size){if(warAn){warAn=0;licht([]);merke()}return}
  const w=U.uWind.value,wi=Math.min(2.7,w.z/(1+.2*Math.random())),tro=trocken(),reg=u.w[1],L=[];
  for(const[k,e]of B){e.a+=dt;e.br-=dt*(1+8*reg+2.5*u.nass+3*u.schnee);e.k=Math.min(1,e.a/2.6)*kl(e.br/6,0,1);
   if(e.br<=0||!nah(e.i,e.j)){B.delete(k);A.set(k,zeit());if(nah(e.i,e.j))punkt(e.i,e.j,1,.55);continue}
   punkt(e.i,e.j,kl(e.a/7,0,1),e.k);L.push(e);
   if(gesamt>WEIT_||tro<.05||B.size>=MAX)continue;
   for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){if(!a&&!b)continue;const l=Math.hypot(a,b),c=(a*w.x+b*w.y)/l,i=e.i+a,j=e.j+b;let p=.055*tro*e.k*Math.exp(1.15*wi*c-.25*wi)/l*dt;const m=Math.min(1,p*3.4);if(Math.random()>m)continue;
    const q=K(i,j);if(B.has(q)||zeit()-(A.get(q)??-1e9)<48)continue;const x=(i+.5)*FE,z=(j+.5)*FE;p*=futter(x,z)*Math.exp(kl((W.hoehe(x,z)-e.h)/FE*1.5,-.9,1.1));if(Math.random()*m<p)lege(i,j,1)}}
  while(A.size>5200)A.delete(A.keys().next().value);
  // Funken im Sturm ueberspringen Wege und Baeche
  if(wi>1.3&&tro>.3&&L.length>12&&Math.random()<.10*wi*dt){const e=L[Math.random()*L.length|0],r=zf(14,38);this.zuende(e.x+w.x*r+zf(-6,6),e.z+w.y*r+zf(-6,6),1)}
  warAn=1;if(!L.length)return;this.wirke(L,dt);licht(L);
  if((neuT-=dt)<0&&neu){neuT=1.4;neu=false;W.neu=true}
  if(L.length>26&&!gemeldet){gemeldet=1;const e=naechst(L,J.p);if(e.d<330)C.karte(tx('titel'),tx('text'),6500)}
  if(L.length<4&&gesamt>26&&reg>.3&&gemeldet<2){gemeldet=2;C.meldung(tx('regen'),'gut')}},
 // Hitze: Tiere fliehen, wer drinsteht, verbrennt sich
 wirke(L,dt){const{S,J}=C;
  if(J.leben>0&&!J.unter){let k=0;for(const e of L)if(Math.abs(e.x-J.p.x)<2.7&&Math.abs(e.z-J.p.z)<2.7&&Math.abs(e.y-J.p.y)<2)k=Math.max(k,e.k);if(k>.25&&C.W.hw(J.p.x,J.p.z)>-.5){J.schaden(8.5*k*dt,'brand');if(!rein){rein=true;C.meldung(tx('heiss'),'boese')}}else if(k===0)rein=false}
  for(const w of S.tiere){if(w.tot||w.zahm)continue;const e=naechst(L,w.p);if(e.d<2.6&&e.k>.3)w.brennt=Math.max(w.brennt||0,1.1);if(e.d<30){w.alarm=Math.max(w.alarm,1.1);w.not5=1.5;const l=e.d+.01;w.notX=w.p.x+(w.p.x-e.e.x)/l*26;w.notZ=w.p.z+(w.p.z-e.e.z)/l*26;w.vorFeuer=1}}
  for(const w of S.kaempfer||[]){if(w.tot||w.kind||w.partei==='clan')continue;const e=naechst(L,w.p);if(e.d<2.3&&e.k>.3)w.brennt=Math.max(w.brennt||0,.9)}
  const e=L[Math.random()*L.length|0];S.Kl.schreck(_n.set(e.x,e.y,e.z).clone(),16)},
 zeit(h,sprung){if(sprung&&B.size){for(const k of B.keys())A.set(k,zeit()-h);B.clear();licht([]);mitte(C.J.p.x,C.J.p.z)}else if(sprung&&A.size)mitte(C.J.p.x,C.J.p.z)},
 marken(){if(B.size<9)return[];const e=naechst([...B.values()],C.J.p).e;return[{x:e.x,z:e.z,zeichen:'brand',text:tx('marke'),farbe:'#ff9a4a'}]},
 hoert:{brand(p){if(brand.zuende(p.x,p.z))funke(p)},
  fackel(){const J=C.J;if(J.pit>-.42||J.schw||J.reitet)return;const x=J.p.x-Math.sin(J.yaw)*1.7,z=J.p.z-Math.cos(J.yaw)*1.7;if(brand.zuende(x,z))funke({x,y:C.W.hoehe(x,z),z});else if(futter(x,z)>.3&&trocken()<.4)C.meldung(tx('nass'))},
  blitz(p){if(brand.zuende(p.x,p.z,2.2))funke(p)}}};
function funke(p){C.S.ton.spiel('schwung',.4,new T.Vector3(p.x,p.y,p.z),.6);C.tipp('brand7',tx('tipp'))}
function naechst(L,p){let b=null,d=1e18;for(const e of L){const q=(e.x-p.x)**2+(e.z-p.z)**2;if(q<d){d=q;b=e}}return{e:b,d:Math.sqrt(d),k:b?.k||0}}
function merke(){if(!C||!an)return;const L=[];for(const[k,t]of A)if(zeit()-t<NACH)L.push(k,Math.round(t*10)/10);for(const k of B.keys())L.push(k,Math.round(zeit()*10)/10);if(L.length)C.v5().brand=L;else delete C.v5().brand}
// bis zu drei Lichter: das naechste Feuer und zwei andere Stellen mit Abstand
const LI=Array.from({length:12},()=>({x:0,y:-99,z:0,k:0,an:false,brand:1}));
function licht(L){const W=C?.W;if(!W)return;for(const l of LI)if(!W.feuer.includes(l))W.feuer.push(l);if(!L.length){for(const l of LI){l.an=false;l.k=0}return}
 const p=C.J.p,wahl=[];for(const e of L)e.q=(e.x-p.x)**2+(e.z-p.z)**2;const S=L.filter(e=>e.k>.4).sort((a,b)=>a.q-b.q);for(const e of S){if(wahl.every(o=>(o.x-e.x)**2+(o.z-e.z)**2>180)){wahl.push(e);if(wahl.length>(Q.licht?11:2))break}}
 LI.forEach((l,i)=>{const e=wahl[i];if(!e){l.k*=.6;if(l.k<.05)l.an=false;return}const f=!l.an||Math.hypot(l.x-e.x,l.z-e.z)>14?1:.3;l.x+=(e.x-l.x)*f;l.y+=(e.y+1.3-l.y)*f;l.z+=(e.z-l.z)*f;l.an=true;l.k+=(1.9*e.k-l.k)*.5})}
// Flammen und Rauch: eigene Vierecke vor den Teilchen, groesste zuerst nach Entfernung
const RAUCH=200,FLAMME=620,ord=[];
function male(P,F,Q,n){if(!B.size||!an)return n;const c=C.K.C.position,w=U.uWind.value,t=U.uZeit.value;ord.length=0;for(const e of B.values()){e.q=(e.x-c.x)**2+(e.z-c.z)**2;ord.push(e)}ord.sort((a,b)=>b.q-a.q);
 const setz=(x,y,z,s,r,g,b,a,art,dr,ue,sa)=>{const i=n*4;P[i]=x;P[i+1]=y;P[i+2]=z;P[i+3]=s;F[i]=r;F[i+1]=g;F[i+2]=b;F[i+3]=a;Q[i]=art;Q[i+1]=dr;Q[i+2]=ue;Q[i+3]=sa;n++};
 const je=Math.max(1,Math.ceil(ord.length/RAUCH));let m=0;
 for(let o=0;o<ord.length&&m<RAUCH;o+=je){const e=ord[o],h=15+20*e.w,hoch=e.koerper>.5?.22:0;const je2=Math.max(1,Math.min(6,Math.floor(RAUCH/ord.length)));for(let q=0;q<je2;q++){const s=(e.s*7.3+q/je2)%1,a=hoch+(1-hoch)*((t*.075+s)%1),y=a*h*(1.4-.16*Math.min(3,w.z)),v=a*h*w.z*.55;setz(e.x+w.x*v+Math.sin(t*.6+s*40)*a*1.6,e.y+.8+y,e.z+w.y*v+Math.cos(t*.5+s*60)*a*1.6,1.5+a*(6.5+4*e.w),.055+.13*a,.052+.13*a,.050+.13*a,(.30+.62*e.k)*Math.min(1,a*7)*(1-a),0,s*6.28+a*.8,0,s);m++}}
 /* nachts weniger grell, sonst bleibt von der Zeichnung nichts */const he=.20+.80*T.MathUtils.smoothstep(C.K.himmelLicht?.()??1,.05,.9);let f=0;for(const e of ord){if(e.koerper>.5)continue;const v=e.q<2500&&ord.length<90?11:e.q<3600?7:e.q<25600?4:2,g=e.q<2500?.72:e.q<25600?1:1.6;for(let i=0;i<v&&f<FLAMME;i++,f++){const s=(e.s*13.7+i*.381)%1,r=(e.s*5.1+i*.618)%1,k=e.k*(.75+.25*Math.sin(t*(5+4*s)+s*50));if(k<.04)continue;const gz=(s*7.31+r*3.17)%1,z=(.75+1.0*r+2.6*e.w*r+2.1*gz*gz*gz)*g*(.35+.65*k),wa=Math.min(1.4,w.z)*.30*z;setz(e.x+(s-.5)*FE*1.7+w.x*wa,e.y+z*.64/* der untere Rand laeuft weich in den Boden, siehe teilchen.js */,e.z+(r-.5)*FE*1.7+w.y*wa,z,he,he,he,.95*Math.min(1,k*1.5),5,0,0,s)}}
 return n}
