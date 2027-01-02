// Weites Land: endlose Landschaft aus einer Formel, in der Mitte das Tal. Ohne three.js, laeuft auch in node.
// Alles haengt nur von Ort und Saat ab: Wer zurueckkommt, findet dieselbe Gegend wieder.
import {fluss,SIEDELN_WEIT,FERNLAGER,zertreten,INSELN,inselH,IT} from './plaetze.js';import {spur} from './pfade.js';import {kueste,KUESTE} from './kueste.js';import {wueste,WUESTE} from './wueste.js';import {regenwald,REGENWALD} from './regenwald.js';
const N=1024,PI=Math.PI;
const kl=(x,a,b)=>x<a?a:x>b?b:x,sm=(a,b,x)=>{const t=kl((x-a)/(b-a),0,1);return t*t*(3-2*t)},mi=(a,b,t)=>a+(b-a)*t;
// Zufall aus ganzen Zahlen, 0 bis 1. Kein Muster, das sich wiederholt
export const hz=(a,b,c=0)=>{let n=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(c|0,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);n^=n>>>16;return(n>>>0)/4294967296};
// glattes Rauschen, etwa -1 bis 1, eine Welle je zwei Einheiten. Dreiecke statt Kaestchen (Simplex), damit keine Himmelsrichtung bevorzugt ist
const GX=new Float64Array(64),GZ=new Float64Array(64);for(let i=0;i<64;i++){GX[i]=Math.cos(i/64*2*PI);GZ[i]=Math.sin(i/64*2*PI)}
const ec=(i,j,s,x,z)=>{let t=.5-x*x-z*z;if(t<=0)return 0;let n=Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(s,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);n=(n^n>>>16)&63;t*=t;return t*t*(GX[n]*x+GZ[n]*z)};
export function rau(x,z,s){x=x*.62+s*17.13;z=z*.62-s*9.71;const f=(x+z)*.3660254037844386,i=Math.floor(x+f),j=Math.floor(z+f),g=(i+j)*.21132486540518713,a=x-i+g,b=z-j+g,u=a>b?1:0,v=1-u;
 const r=99*(ec(i,j,s,a,b)+ec(i+u,j+v,s,a-u+.21132486540518713,b-v+.21132486540518713)+ec(i+1,j+1,s,a-.5773502691896257,b-.5773502691896257));return r<-1?-1:r>1?1:r}

// ---------- Gegenden ----------
export const GEGEND=['wiese','urwald','felsenmeer','hochland','moor','see','steppe','schlucht','gebirge','eiskueste','wueste','regenwald'];
const G=Object.fromEntries(GEGEND.map((k,i)=>[k,i])),AG=GEGEND.length;
export const ZELLE=1240;
// die acht neuen Gegenden rund um das Tal: Spalte, Zeile (Norden ist -z)
const KRANZ={'0,-1':'urwald','1,-1':'felsenmeer','1,0':'hochland','1,1':'moor','0,1':'see','-1,1':'steppe','-1,0':'schlucht','-1,-1':'gebirge','0,0':'wiese'};
// weiter draussen: Anteile in derselben Reihenfolge wie GEGEND
const ANTEIL=[.20,.17,.08,.12,.10,.08,.17,.05,.03,0,0,0];
// Halbe Seite des Kerns (das Vierfache des Tals): 3,52 x 3,52 km
export const KERN=1760;
const TAL0=850,TAL1=1000,AUS=620;

const KU={x:0,z:0,g:G.eiskueste,i:0,j:9999,q:.5};// die Kueste ist ein Streifen, keine Zelle; die Wueste (V15) genauso
const WU={x:0,z:0,g:G.wueste,i:9999,j:0,q:.5},RE={x:0,z:0,g:G.regenwald,i:-9999,j:0,q:.5};// der Regenwald (V22) ebenso
export class Land{
 // tal: {H, MI} Hoehen und Masken des Tals (1024 x 1024, 2 m), schon geebnet
 constructor(tal=null,saat=7){this.tal=tal;if(tal)this.rand=this.randHoehen();this.s=saat|0;this.w=new Float64Array(AG);this.zell=new Map;this.kahlB={};this.kahlZ=new Map;this.o={h:0,wald:0,kies:0,hoch:0,pfad:0,ao:1,fels:0,feucht:0,spur:9,eis:0,wu:0,sand:0,re:0};this.ku=kueste(rau,hz,this.s);this.wu=wueste(rau,hz,this.s);this.re=regenwald(rau,hz,this.s);this.ka=null/* Karten der Runden (karten.js), setzt weitewelt.js */}
 // Kahle Erde draussen (weitewelt.js kahl): je Name Kreise [x,z,r], dazu Zellen zu 16 m
 setzeKahl(name,L){if(L.length)this.kahlB[name]=L;else delete this.kahlB[name];const Z=this.kahlZ=new Map;
  for(const q of Object.values(this.kahlB).flat()){const a=q[2]+2.6;for(let i=Math.floor((q[0]-a)/16);i<=Math.floor((q[0]+a)/16);i++)for(let j=Math.floor((q[1]-a)/16);j<=Math.floor((q[1]+a)/16);j++){const k=i*65536+j;let l=Z.get(k);if(!l)Z.set(k,l=[]);l.push(q)}}}
 kahl(x,z){const L=this.kahlZ.get(Math.floor(x/16)*65536+Math.floor(z/16));let m=0;if(L)for(const q of L){const t=(q[2]+2.6-Math.hypot(x-q[0],z-q[1]))/2.6;if(t>0){const s=t>1?1:t*t*(3-2*t);if(s>m)m=s}}return m}
 // Hoehe des Tals bei 900 m vom Mittelpunkt, je Seite 0 Ost, 1 West, 2 Sued, 3 Nord, alle 8 m, auf rund 90 m geglaettet
 randHoehen(){const H=this.tal.H,n=257,o=[];for(let q=0;q<4;q++){const r=new Float64Array(n);for(let i=0;i<n;i++){let s=0,g=0;for(let k=-14;k<=14;k++)for(let l=-2;l<=2;l++){const a=kl((i-128)*8+k*8,-1000,1000),b=(q&1?-1:1)*(900+l*16),x=q<2?b:a,z=q<2?a:b,w=Math.exp(-k*k/60);s+=w*H[Math.round(z/2+511.5)*N+Math.round(x/2+511.5)];g+=w}r[i]=s/g}o.push(r)}return o}
 // Randhoehe, die zu einem Ort draussen gehoert; an den Ecken gehen die Seiten ineinander ueber
 randBei(x,z){const f=(q,t)=>{const u=kl(t,-1000,1000)/8+128,i=Math.min(255,u|0),a=u-i,r=this.rand[q];return r[i]*(1-a)+r[i+1]*a},a=Math.abs(x),b=Math.abs(z),k=sm(-160,160,a-b);return f(x>0?0:1,z)*k+f(z>0?2:3,x)*(1-k)}
 // Mittelpunkt und Art einer Zelle
 zelle(i,j){const k=(i+1048576)*2097152+j+1048576;let e=this.zell.get(k);if(e)return e;if(this.zell.size>4000)this.zell.clear();
  const fest=KRANZ[i+','+j],w=fest?.10:.27,s=this.s;let g;if(fest)g=G[fest];else{let r=hz(i,j,s+91);for(g=0;g<G.gebirge;g++)if((r-=ANTEIL[g])<0)break}
  e={x:(i+(hz(i,j,s+92)-.5)*2*w)*ZELLE,z:(j+(hz(i,j,s+93)-.5)*2*w)*ZELLE,g,i,j,q:hz(i,j,s+94)};this.zell.set(k,e);return e}
 // Anteile der Gegenden an einem Ort in this.w; die Grenzen sind verzogen und gehen weich ineinander ueber
 gewichte(x,z){const s=this.s,W=this.w;W.fill(0);const X=x+rau(x/430,z/430,s+1)*230+rau(x/140,z/140,s+3)*46,Z=z+rau(x/430,z/430,s+2)*230+rau(x/140,z/140,s+4)*46;
  const ci=Math.round(X/ZELLE),cj=Math.round(Z/ZELLE);let m=1e9;const D=this._d??=new Float64Array(9),E=this._e??=[];let n=0;
  for(let j=cj-1;j<=cj+1;j++)for(let i=ci-1;i<=ci+1;i++){const e=this.zelle(i,j),d=Math.hypot(e.x-X,e.z-Z);D[n]=d;E[n++]=e;if(d<m)m=d}
  let S=0;for(let k=0;k<9;k++){const q=(D[k]-m)/330;if(q<1){const g=(1-q)*(1-q)*(1-q);W[E[k].g]+=g;S+=g}}for(let k=0;k<AG;k++)W[k]/=S;return W}
 // die Zelle, in der man steht
 gegend(x,z){const s=this.s;if(Math.max(Math.abs(x),Math.abs(z))<900)return this.zelle(0,0);if(z>KUESTE.ab&&this.ku.abstand(x,z)>-330)return KU;if(x<WUESTE.ab&&this.wu.abstand(x,z)>-120)return WU;if(x>REGENWALD.ab&&this.re.abstand(x,z)>-120)return RE;const X=x+rau(x/430,z/430,s+1)*230+rau(x/140,z/140,s+3)*46,Z=z+rau(x/430,z/430,s+2)*230+rau(x/140,z/140,s+4)*46,ci=Math.round(X/ZELLE),cj=Math.round(Z/ZELLE);let b=null,m=1e9;
  for(let j=cj-1;j<=cj+1;j++)for(let i=ci-1;i<=ci+1;i++){const e=this.zelle(i,j),d=Math.hypot(e.x-X,e.z-Z);if(d<m){m=d;b=e}}return b}
 // Bergketten am Horizont: 0 bis 1. Ein Kranz um den Kern mit Luecken, weiter draussen eigene Zuege; am grossen Fluss bleibt ein breites Tal
 kette(x,z,fd){const s=this.s,r=Math.hypot(x,z),n=rau(x/2600,z/2600,s+11)*.65+rau(x/1100,z/1100,s+12)*.35;
  const k=sm(1950,2900,r)*sm(5600,3900,r)*sm(-.42,.05,n),f=sm(3200,5200,r)*sm(.12,.42,n);return Math.max(k,f)*sm(330,1150,fd)}
 // Hoehe und Boden an einem Ort. Ergebnis in this.o (wird wiederverwendet)
 rechne(x,z){
  const o=this.o,s=this.s,e=Math.max(Math.abs(x),Math.abs(z)),T=this.tal;o.spur=9;o.eis=o.wu=o.sand=o.re=0;
  if(T&&e<=TAL0){this.talWert(x,z,o);return o}
  const W=this.gewichte(x,z);
  const a=rau(x/520,z/520,s+21),b=rau(x/190,z/190,s+22),c=rau(x/64,z/64,s+23),d=rau(x/21,z/21,s+24),f=rau(x/7.3,z/7.3,s+25);
  const klein=c*.55+d*.24+f*.07,fd=Math.abs(x-fluss(z));
  let h=0,wald=0,fels=0,feucht=0;
  let w;
  if((w=W[G.wiese])>0){h+=w*(9+a*7+b*4.5+klein*1.1);wald+=w*sm(.02,.30,b*.6+a*.45+c*.15);fels+=w*.12}
  if((w=W[G.urwald])>0){h+=w*(24+a*17+b*11+c*2.6+klein);wald+=w*sm(-.62,-.30,b*.6+c*.5+a*.2);fels+=w*.22}
  if((w=W[G.felsenmeer])>0){const q=Math.abs(b);h+=w*(30+a*16+(1-q)*(1-q)*13+Math.abs(c)*4.2+klein*2);wald+=w*.75*sm(.30,.55,a*.5+b*.6);fels+=w}
  if((w=W[G.hochland])>0){const st=a*.62+b*.38+c*.085+d*.034+f*.010,t=st*3,q=Math.floor(t),r=(q+sm(.52,.94,t-q))/3;h+=w*(108+r*46+b*4+klein*1.7);wald+=w*.8*sm(.34,.55,b*.8-a*.35);fels+=w*.5}
  if((w=W[G.moor])>0){const t=b*.34+c*.52+d*.18;h+=w*(1.05+a*.7+t*2.35);wald+=w*.7*sm(.18,.5,b*.7+c*.4);feucht+=w;fels+=w*.03}
  if((w=W[G.see])>0){const t=a*.45+b*.6+c*.10;h+=w*(-6.5+sm(.12,.74,t)*22+klein*.6);wald+=w*sm(.36,.62,t);fels+=w*.2}
  if((w=W[G.steppe])>0){h+=w*(15+a*9+b*2.2+c*.5+d*.12);wald+=w*.6*sm(.60,.74,b*.7+c*.45);fels+=w*.05}
  if((w=W[G.schlucht])>0){const n=Math.abs(rau(x/760+7.7,z/760,s+31)+.16*rau(x/170,z/170,s+32)),t=sm(.035,.17,n+.02*c),q=sm(.012,.045,n);h+=w*(mi(-1.7+q*4.6,62+a*24+b*9+klein*1.6,t*t*(1.55-.55*t)));wald+=w*(t>.9?sm(.05,.35,b*.7+a*.3):.35*sm(.1,.5,c));fels+=w*mi(.7,.18,t)}
  // Kueste im Sueden (kueste.js); vor dem Meer laufen die Berge aus
  const ku=z>KUESTE.ab?this.ku.rechne(x,z,a,b,c,d,f):null;
  // Wueste im Westen (wueste.js); die Berge halten Abstand
  const wu=x<WUESTE.ab?this.wu.rechne(x,z,a,b,c,d,f):null;
  // Regenwald im Osten (regenwald.js)
  const re=x>REGENWALD.ab?this.re.rechne(x,z,a,b,c,d,f):null;
  // Gebirge: gefaltete Grate, dazu die Ketten am Horizont
  const ke=T&&e<1150?0:this.kette(x,z,fd)*(ku?sm(-160,-780,ku.d):1)*(wu?sm(-60,-700,wu.d):1)*(re?sm(-60,-700,re.d):1),gb=Math.max(W[G.gebirge],ke);
  if(gb>0){let q=0,am=1,su=0,l=1500,v=1;for(let k=0;k<7;k++){const n=rau(x/l+k*3.7,z/l-k*2.3,s+41+k),r=1-Math.sqrt(n*n+.012+.02*k),y=k<2?r*r:r*r*.75+.12;q+=y*am*v;su+=am;v=kl(.35+y*.95,.2,1);am*=k<1?.42:.50;l*=.47}q/=su;q=sm(.02,.98,q)*.55+q*.45;
   const g0=W[G.gebirge],hoch=400+380*sm(-.12,.25,ke-g0);if(g0>0){const t=g0-Math.min(g0,ke);h+=g0*(26+q*430);wald+=t*.85*sm(-.1,.25,b*.6+c*.3)*sm(250,150,h)}if(ke>0)h+=ke*ke*(20+q*hoch);fels+=gb*.35}
  // Nebenfluesse folgen der Nulllinie eines grossen Rauschens
  {const n=rau(x/1700+3.1,z/1700-5.2,s+51)+.20*rau(x/420,z/420,s+52)+.045*rau(x/120,z/120,s+53),t=Math.abs(n),br=mi(.085,.26,kl(h/160,0,1)),k=sm(br,.012,t)*sm(300,150,h);if(k>0){const furt=sm(.25,.6,rau(x/90,z/90,s+54)),bett=-1.55+furt*1.25,au=.9+t*22+klein*.4,soll=t<.0115?bett+(t/.0115)**2*(.9-bett):au;if(h>soll||t<.012&&k>.99)h=mi(h,Math.min(h,soll),k);feucht=Math.max(feucht,k*.4)}}
  if(ku&&ku.k>0){h=mi(h,ku.h,ku.k);fels=mi(fels,ku.klippe*.5*sm(8,-30,ku.d),ku.k);feucht*=1-ku.k;wald*=1-ku.kahl}
  if(wu&&wu.kahl>0){h=mi(h,wu.h,wu.k);fels=mi(fels,wu.fels,wu.k);feucht=mi(feucht,wu.gruen,wu.k);wald*=1-wu.kahl}
  if(re&&re.k>0){h=mi(h,re.h,re.k);fels=mi(fels,re.fels,re.k);feucht=mi(feucht,re.nass,re.k);wald=mi(wald,re.wald,re.k)}
  // der grosse Fluss mit seiner Aue
  if(fd<520){const br=190+70*a,au=1.3+Math.max(0,fd-17)*.028+klein*.45+Math.max(0,b)*1.2,bett=-1.75+.5*rau(z/70,3.3,s+55)+(fd/15)**2*2.2,soll=fd<16?Math.min(bett,au):au,k=sm(br+260,40+br*.35,fd);h=mi(h,Math.min(h,soll),k*Math.max(sm(1,.86,W[G.see]),sm(30,9,fd))*(ku?sm(62,34,ku.d):1));feucht=Math.max(feucht,k*.3)}
  // die Berge am Talrand laufen draussen aus, statt abzubrechen
  if(T&&e<TAL1+AUS*1.4){const ra=this.randBei(x,z),l=AUS*(1+.38*a+.20*b),r=Math.max(0,Math.hypot(Math.max(0,Math.abs(x)-900),Math.max(0,Math.abs(z)-900))),k=sm(l,0,r);if(k>0){const zu=ra*k*(1+(b*.30+c*.13)*sm(0,120,r));if(zu>h)h=h+(zu-h)*sm(0,14,zu-h)*sm(12,70,fd)*sm(0,.15,k)}}
  // Uebergang zum Tal
  let hoch=sm(205,330,h+c*26+b*36),kies=0,pfad=0,ao=1;
  if(T&&e<TAL1+64){const k=sm(TAL1,TAL0,e+(b*.6+c*.4)*62*sm(TAL0,TAL0+50,e)),h1=h,w1=wald;this.talWert(kl(x,-1021,1021),kl(z,-1021,1021),o);h=mi(h1,o.h,k);wald=mi(w1,o.wald,k);kies=o.kies*k;pfad=o.pfad*k;ao=mi(1,o.ao,k);fels*=1-k;feucht*=1-k;hoch*=1-k}
  // Inseln im grossen See
  if(z>1200&&z<1740&&x>-400&&x<560)for(let i=1;i<INSELN.length;i++){const q=INSELN[i],y=inselH(q,x,z);if(y>h){h=y+(d*.25+f*.12)*sm(.3,1.5,y);wald=q[5]*sm(.92,.55,IT)*sm(-.5,.1,c+q[5]*.8-.4);fels=q[6];feucht=0;kies=q[6]===1?1:q[6]>.8?sm(-.12,.18,c+d*.5):q[0]==='treib'?sm(.40,.56,IT):0}}
  // Der Fluss bleibt am Talrand schiffbar
  if(T&&e>840&&e<1260&&fd<13){const y=-1.25+(fd/10)**2*1.5;if(y<h)h=mi(h,y,sm(840,880,e)*sm(1260,1200,e))}
  // Trampelpfade zwischen den Lagern; wo sie durch tiefes Wasser fuehren, liegt eine Furt wie im Tal
  let sp=T&&e>860&&e<1810&&!this.ohnePfade?spur(x,z):9;if(sp<7&&h<-.40)h=mi(h,-.42+klein*.05,sm(6.5,2.6,sp));
  // Lager der Staemme draussen: eben, am Rand weich auslaufend. Wo Wasser ist, bleibt es (Ufer der Biber)
  let lager=null,ld=0;if(T&&e>900&&e<1800)for(const p of FERNLAGER){const u=x-p.x,v=z-p.z;if(u>48||u<-48||v>48||v<-48)continue;ld=Math.hypot(u,v);lager=p;if(h>.2||ld<18){const k=1-sm(p.r0,p.r1,ld);h=mi(h,p.h+klein*.05,k);fels*=1-k;feucht*=1-k*.6}}
  // Ufer: Kies am Wasser, kein Wald im Nassen und ueber der Baumgrenze
  kies=Math.max(kies,sm(1.05,.35,h+d*.35+f*.15)*(1-feucht*.55*(1-sm(0,.4,W[G.see]))));
  /* im Regenwald reicht der Wald bis ins Wasser, statt Kies liegt dort Schlamm */const rw=re?re.re:0;if(rw>0){kies=mi(kies,re.sand,rw);hoch*=1-rw;o.re=rw}
  wald*=mi(sm(.7,1.7,h),sm(-.75,-.30,h),rw)*(1-sm(215,285,h+b*30))*(1-kies);
  if(T&&e>=740){const q=zertreten(SIEDELN_WEIT,x,z);if(q>0){pfad=Math.max(pfad,q);wald*=1-q}}
  if(sp<9){const k=sm(860,890,e);pfad=Math.max(pfad,.85*k*sm(2.5,.7,sp+c*.5+d*.45)*sm(-.1,.15,h));wald*=1-k*sm(5.2,2.1,sp)}
  if(lager){pfad=Math.max(pfad,zertreten([[0,lager.x,lager.z,lager.tor]],x,z));wald*=sm(17,30,ld)}
  if(this.kahlZ.size)pfad=Math.max(pfad,this.kahl(x,z));
  // Eis und Schnee der Kueste: hoch und kies zusammen heisst Eis (welt.js), hoch allein Schnee
  if(ku&&ku.k>0){if(ku.eis&&h>.05){o.eis=1;hoch=1;kies=1;fels=0}else if(ku.d>0){hoch=0}else{hoch=Math.max(hoch*(1-ku.k),ku.schnee*sm(.5,1.6,h));if(hoch>.4)kies=Math.min(kies,.45)}}
  // Wueste: kies ist dort Lehm, dazu Sand und Trockenheit in den freien Kanaelen der Masken (Fenster)
  if(wu&&wu.wu>0){hoch=0;o.wu=wu.wu;o.sand=wu.sand*wu.wu;kies=mi(kies,wu.nass<2.2?kies:wu.lehm,wu.wu)}
  // Karten der Runden (V16): ihre Form gilt innen allein und laeuft am Rand ins Land aus
  const ka=this.ka?.bei(x,z);if(ka&&ka.k>0){const k=ka.k;h=mi(h,ka.h,k);wald=mi(wald,ka.wald,k);fels=mi(fels,ka.fels,k);feucht=mi(feucht,ka.feucht,k);pfad*=1-k;ao=mi(ao,1,k);if(k>.5)sp=9;
   if(ka.schnee){if(k>.5){if(ka.eis>.5&&h>.05&&ka.h<1.75){o.eis=1;hoch=1;kies=1;fels=0}else{o.eis=0;hoch=h>.05?1:0;kies=1/* auf den Wehen waechst nichts */}}}
   else if(ka.wu){o.wu=mi(o.wu,1,k);o.sand=mi(o.sand,ka.sand,k);kies=mi(kies,ka.lehm,k);hoch*=1-k}
   else{hoch*=1-k;kies=mi(kies,Math.max(ka.kies*.8,sm(1.05,.35,h+f*.15)),k);pfad=Math.max(pfad,ka.lehm*.9*k,this.kahlZ.size?this.kahl(x,z):0)}}
  o.h=h;o.wald=kl(wald,0,1);o.kies=kies;o.hoch=hoch;o.pfad=pfad;o.ao=ao;o.fels=fels;o.feucht=feucht;o.spur=lager&&ld<27?0:sp;return o}
 talWert(x,z,o){const{H,MI}=this.tal,u=x/2+511.5,v=z/2+511.5,i=kl(u|0,0,1022),j=kl(v|0,0,1022),a=u-i,b=v-j,k=j*N+i;
  o.h=(H[k]*(1-a)+H[k+1]*a)*(1-b)+(H[k+N]*(1-a)+H[k+N+1]*a)*b;const q=(Math.round(v)*N+Math.round(u))*4;
  o.wald=MI[q]/255;o.pfad=MI[q+1]/255;o.kies=MI[q+2]/255;o.ao=MI[q+3]/255;o.hoch=0;o.fels=0;o.feucht=0}
 hoehe(x,z){return this.rechne(x,z).h}
 // wie im Fenster zu 2 m: zwischen den Rasterpunkten gerade verbunden
 hoeheR(x,z,c=2){const u=x/c+511.5,v=z/c+511.5,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,X=(i-511.5)*c,Z=(j-511.5)*c;
  return(this.hoehe(X,Z)*(1-a)+this.hoehe(X+c,Z)*a)*(1-b)+(this.hoehe(X,Z+c)*(1-a)+this.hoehe(X+c,Z+c)*a)*b}
}

// ---------- Mitwanderndes Fenster ----------
// 1024 x 1024 Punkte im Abstand c. Punkt i der Welt liegt an der Stelle i mod 1024, deshalb bleibt beim Weitergehen fast alles stehen.
export class Fenster{
 // nah: true: Masken Wald, Pfad, Kies, Verschattung; sonst Wald, Hochlage, frei, Verschattung und dazu die Bergbilder (be: Normale, Licht; bm: Rinnen, Schutt, Schnee)
 constructor(land,c,nah){this.L=land;this.c=c;this.nah=nah;this.H=new Float32Array(N*N);this.M=new Uint8Array(N*N*4);if(!nah){/* beide in einem Stueck, sie gehen als eine Reihe zur Grafikkarte (weitewelt.js) */this.B2=new Uint8Array(N*N*8);this.BE=this.B2.subarray(0,N*N*4);this.BM=this.B2.subarray(N*N*4)}this.ci=null;this.cj=null;this.arbeit=null;this.x=this.z=0}
 // Mitte in Metern; Schritt in Punkten. Liefert true, wenn neu gerechnet werden muss
 ziel(x,z,schritt){const s=schritt,i=Math.round(x/this.c/s)*s,j=Math.round(z/this.c/s)*s;if(this.arbeit)return true;if(i===this.ci&&j===this.cj||this.ci!==null&&Math.abs(x/this.c-this.ci)<s*.75&&Math.abs(z/this.c-this.cj)<s*.75)return false;this.arbeit=this.lauf(i,j);return true}
 *lauf(ci,cj){const h=N/2,a=this.ci,b=this.cj,F=[];
  if(a===null||Math.abs(ci-a)>=N||Math.abs(cj-b)>=N)F.push([ci-h,ci+h,cj-h,cj+h]);
  else{if(ci>a)F.push([a+h,ci+h,cj-h,cj+h]);else if(ci<a)F.push([ci-h,a-h,cj-h,cj+h]);
   const x0=Math.max(ci,a)-h,x1=Math.min(ci,a)+h;if(cj>b)F.push([x0,x1,b+h,cj+h]);else if(cj<b)F.push([x0,x1,cj-h,b-h])}
  const c=this.c,H=this.H,M=this.M,L=this.L,B=N-1;let n=0;
  for(const[i0,i1,j0,j1]of F)for(let j=j0;j<j1;j++){for(let i=i0;i<i1;i++){const o=L.rechne((i+.5)*c,(j+.5)*c),k=(j+512&B)*N+(i+512&B);H[k]=o.h;const q=k*4;M[q]=o.wald*255;M[q+3]=o.ao*255;/* westlich des Tals ist die Verschattung immer 1: dort steht nah der Sand, fern die Trockenheit, und fern statt Wald der Sand (welt.js) */if(o.re>0)M[q+3]=255-(this.nah?L.re.E.nass:1)*o.re*255;/* oestlich des Tals ebenso: fern der Anteil des Regenwalds, nah wie nass der Boden ist */if(o.wu>0){M[q+3]=255-(this.nah?o.sand:o.wu)*255;if(!this.nah)M[q]=(o.wald*(1-o.wu)+o.sand)*255}if(this.nah){M[q+1]=o.pfad*255;M[q+2]=o.kies*255}else{M[q+1]=o.hoch*255;M[q+2]=o.fels*255}
    if((++n&511)===0)yield}}
  const hang=(x,z,ny)=>sm(-60,40,L.re.abstand(x,z))*sm(.50,.66,ny);
  // zweiter Gang: was von den Nachbarn abhaengt, mit einem Rand, damit auch die alten Nachbarn stimmen
  const r=this.nah?1:4,at=(i,j)=>H[(j+512&B)*N+(i+512&B)],u=ci-h+r,v=ci+h-r,U=cj-h+r,V=cj+h-r;
  for(const[i0,i1,j0,j1]of F)for(let j=Math.max(U,j0-r);j<Math.min(V,j1+r);j++)for(let i=Math.max(u,i0-r);i<Math.min(v,i1+r);i++){
   const k=(j+512&B)*N+(i+512&B),q=k*4,y=H[k],dx=at(i-1,j)-at(i+1,j),dz=at(i,j-1)-at(i,j+1),l=1/Math.hypot(dx,2*c,dz),ny=2*c*l;
   if(this.nah){const st=sm(.74,.86,ny);const t=(i+.5)*c,s=(j+.5)*c;/* im Regenwald stehen die Baeume auch am steilen Hang, nur an Waenden nicht */if(Math.max(Math.abs(t),Math.abs(s))>930)M[q]=Math.min(M[q],255*(st<1&&t>REGENWALD.ab?Math.max(st,hang(t,s,ny)):st))}
   else{const kr=(at(i-4,j)+at(i+4,j)+at(i,j-4)+at(i,j+4))/4-y,kn=(at(i-1,j)+at(i+1,j)+at(i,j-1)+at(i,j+1))/4-y,x=(i+.5)*c,z=(j+.5)*c,no=rau(x/90,z/90,5),E=this.BE,D=this.BM,ste=sm(.93,.80,ny);
    E[q]=(dx*l*.5+.5)*255;E[q+1]=(dz*l*.5+.5)*255;E[q+2]=kl(1-kr*.012-kn*.03,.45,1)*255;E[q+3]=255;
    D[q]=kl(kn*.10+kr*.012+no*.1,0,1)*ste*255;D[q+1]=sm(.9,.82,ny)*sm(.60,.76,ny)*sm(0,14,kr+no*8)*255;D[q+2]=sm(250,430,y+no*70+kr*1.2)*sm(.42,.68,ny)*255;D[q+3]=255;
    if(ny<.80){const st=sm(.68,.80,ny);M[q]*=x>REGENWALD.ab?Math.max(st,hang(x,z,ny)):st}}
   if((++n&1023)===0)yield}
  this.ci=ci;this.cj=cj;this.x=ci*c;this.z=cj*c}
 // Pfad um x,z neu rechnen: dort liegt jetzt kahle Erde oder keine mehr
 pfad(x,z,r){const c=this.c,h=N/2,a=r+2.6+c,B=N-1;if(this.ci===null)return;for(let j=Math.max(this.cj-h,Math.floor((z-a)/c));j<=Math.min(this.cj+h-1,Math.ceil((z+a)/c));j++)for(let i=Math.max(this.ci-h,Math.floor((x-a)/c));i<=Math.min(this.ci+h-1,Math.ceil((x+a)/c));i++)this.M[((j+512&B)*N+(i+512&B))*4+1]=this.L.rechne((i+.5)*c,(j+.5)*c).pfad*255}
 // rechnet hoechstens ms Millisekunden weiter. true: gerade fertig geworden
 weiter(ms){if(!this.arbeit)return false;const t=performance.now();do{if(this.arbeit.next().done){this.arbeit=null;return true}}while(performance.now()-t<ms);return false}
 fertig(){while(this.arbeit)this.weiter(1e9)}
 hoehe(x,z){const c=this.c,B=N-1,u=x/c+511.5,v=z/c+511.5,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,H=this.H,p=(j&B)*N,q=(j+1&B)*N,r=i&B,s=i+1&B;return(H[p+r]*(1-a)+H[p+s]*a)*(1-b)+(H[q+r]*(1-a)+H[q+s]*a)*b}
}
