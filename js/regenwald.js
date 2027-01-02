// Regenwald (V22): wo im Osten des Weiten Landes der warme Wald beginnt und wie Huegel, Flussschlingen, Ueberschwemmungswald, Lichtungen und der Wasserfall liegen.
// Reine Rechnung, laeuft auch in node. Alles haengt nur von Ort und Saat ab, land.js baut daraus das Gelaende (Vorbild: wueste.js).
// d ist der Abstand zum Rand: unter 0 draussen, ueber 0 im Regenwald. Nach Osten hat er kein Ende, im Norden und Sueden schon.
const kl=(x,a,b)=>x<a?a:x>b?b:x,sm=(a,b,x)=>{const t=kl((x-a)/(b-a),0,1);return t*t*(3-2*t)},mi=(a,b,t)=>a+(b-a)*t;
// fall: Becken unter dem Wasserfall und Richtung, in die das Wasser faellt. bai: grosse Lichtung mit Salzerde, dort sammeln sich die Tiere
export const REGENWALD={x:2230,ab:1500,nord:-2350,sued:1080,fall:[2820,-780,1.18],bai:[2640,260,92],H:27};
export function regenwald(rau,hz,s){
 const linie=z=>REGENWALD.x-150*rau(.7,z/1050,s+601)-75*rau(1.7,z/330,s+602)-20*rau(2.7,z/92,s+603);
 const abstand=(x,z)=>{const a=x-linie(z+30*rau(x/150,z/150,s+604)),w=240*rau(x/1100,4.7,s+605)+80*rau(x/300,6.1,s+606),n=z-REGENWALD.nord-w,q=REGENWALD.sued+w-z,m=Math.min(a,n,q);if(m>900||m<-1500)return m;return m-90*Math.log(Math.exp((m-a)/90)+Math.exp((m-n)/90)+Math.exp((m-q)/90))};
 // Fluss: Nulllinie eines grossen Rauschens. Unter .021 Wasser, das sind rund 20 m je Seite
 const fluss=(x,z)=>Math.abs(rau(x/1350+5.3,z/1350-2.1,s+611)+.22*rau(x/360,z/360,s+612)+.045*rau(x/105,z/105,s+613));
 // ---------- Lichtungen: die grosse feste, sonst je Feld von 760 m hoechstens eine. [x,z,Halbmesser] ----------
 const LF=760,[bx,bz,br]=REGENWALD.bai,bi=Math.floor(bx/LF),bj=Math.floor(bz/LF),merk=new Map;
 const lichtIn=(i,j)=>{const k=i*65536+j;let e=merk.get(k);if(e!==undefined)return e;e=null;if(i===bi&&j===bj)e=[bx,bz,br];else if(hz(i,j,s+621)<.52){const x=(i+.2+.6*hz(i,j,s+622))*LF,z=(j+.2+.6*hz(i,j,s+623))*LF;if(abstand(x,z)>160&&fluss(x,z)>.10&&Math.hypot(x-REGENWALD.fall[0],z-REGENWALD.fall[1])>330)e=[x,z,34+34*hz(i,j,s+624)]}if(merk.size>3000)merk.clear();merk.set(k,e);return e};
 const lichtBei=(x,z,r=0)=>{const i=Math.floor(x/LF),j=Math.floor(z/LF);let b=null,m=1e9;for(let a=-1;a<=1;a++)for(let c=-1;c<=1;c++){const e=lichtIn(i+a,j+c);if(!e)continue;const d=Math.hypot(x-e[0],z-e[1])-e[2];if(d<m&&d<r+95){m=d;b=e}}return b};
 // ---------- Wasserfall: o zeigt vom Fels weg, p laeuft an der Wand entlang ----------
 const[fx,fz,fr]=REGENWALD.fall,fc=Math.cos(fr),fs=Math.sin(fr),H=REGENWALD.H;
 const ort=(p,o)=>[fx+o*fs+p*fc,fz+o*fc-p*fs],lage=(x,z)=>{const u=x-fx,v=z-fz;return[u*fc-v*fs,u*fs+v*fc]};
 // die Wand schwingt wie ein Halbrund um das Becken; hier steht ihr Fuss
 const wand=p=>-15.5+p*p/150*sm(95,30,Math.abs(p))+22*sm(40,110,Math.abs(p))*.4,bach=o=>4.5*Math.sin(o/17)*sm(14,40,o),oben=o=>3.2*Math.sin(o/13)*sm(-18,-45,o);
 const SEE=[9,168,44];// Weiher am Ende des Bachs: p, o, Halbmesser
 const E={d:0,k:0,re:0,h:0,wald:0,fels:0,licht:0,nass:0,sand:0,fall:9e9};
 // h: Hoehe, k: wie sehr der Regenwald das Gelaende bestimmt, re: Boden und Pflanzen (0 Umland, 1 Regenwald), wald: Dichte, licht: Lichtung, nass: Ueberschwemmungswald, sand: Sandbank. a..f: Rauschen aus land.js
 return{E,linie,abstand,fluss,lichtIn,lichtBei,LF,ort,lage,wand,bach,oben,SEE,rechne(x,z,a,b,c,D,f){
  const d=E.d=abstand(x,z);E.k=sm(-430,-60,d);E.re=sm(-330,-30,d+b*85+c*40);E.wald=E.fels=E.licht=E.nass=E.sand=0;E.fall=9e9;if(E.k<=0&&E.re<=0){E.h=0;return E}
  let h=17+a*11+b*8+c*2.1+D*.45+f*.10,wald=.97-.35*sm(.35,.62,c*.7+b*.5)/* wo ein Riese fiel, ist der Wald lichter */,fels=.10;
  // schmale, steile Ruecken
  {const r=1-Math.abs(rau(x/820+1.7,z/820,s+614)+.2*rau(x/230,z/230,s+615)),t=sm(.80,1,r);h+=t*(19+7*b);fels+=.5*t*(1-t)*4*.35}
  // Ueberschwemmungswald: flach, von Tuempeln durchsetzt, die Baeume stehen im Wasser
  {const v=sm(.10,.42,rau(x/640+3.1,z/640,s+616)+.22*rau(x/190,z/190,s+617))*sm(20,170,d);if(v>0){h=mi(h,.22+b*.45+c*.62+D*.20,v);E.nass=v;wald=mi(wald,.82,v);fels*=1-v}}
  // Fluss in Schlingen, an den Innenseiten Sandbaenke
  {const n=fluss(x,z),t=sm(.17,.028,n)*sm(-20,90,d);if(t>0){const rand=.021,ufer=.75+(n-rand)*62+c*.5+b*.35,bett=-2.7+1.9*(n/rand)**2+.35*c,bank=sm(.18,.42,rau(x/150+4.4,z/150,s+618))*sm(.0065,.0125,n)*sm(.034,.021,n);let y=n<rand?bett:mi(-.8+.35*c,ufer,sm(rand,rand*1.32,n));y=mi(y,.34+.30*c*c+D*.06,bank);h=mi(h,Math.min(h,y),t);E.sand=bank*t;E.nass=Math.max(E.nass*(1-t),t*.55);wald*=1-bank;fels*=1-t}}
  // Lichtungen: Salzerde, Gras und seichte Lachen
  {const q=lichtBei(x,z);if(q){const r=q[2],m=Math.hypot(x-q[0],z-q[1])/r+.16*c+.13*b,l=sm(1.10,.86,m);if(l>0){const g=.95+.35*c+.15*D-1.35*sm(.12,.42,-c+.35*b)*sm(.9,.55,m);h=mi(h,Math.min(h,g+Math.max(0,m-.8)*14),sm(2.3,.95,m));h=mi(h,g,l);wald*=1-l;E.licht=l;fels*=1-l;E.nass*=1-l}else if(m<2.3)h=mi(h,Math.min(h,.95+.35*c+.15*D+(m-.8)*14),sm(2.3,.95,m))}}
  // Wasserfall mit Felskessel, Becken, Bach und Weiher
  {const[p,o]=lage(x,z),ap=Math.abs(p);if(ap<300&&o>-360&&o<290){const r=Math.hypot(p,o);E.fall=r;const ho=H*sm(215,70,ap)*sm(-350,-90,o),w=wand(p)+1.1*c+.9*D,t=sm(w+1.2,w-3.6,o),unten=.55+Math.max(0,r-15)*.030+c*.25,eben=sm(150,55,Math.hypot(p*.8,(o-30)*.7));
    h=mi(h,Math.min(h,unten+Math.max(0,r-60)*.12),eben*(1-t));if(ho>.1){const da=sm(.1,7,ho),y=h+Math.max(0,unten-h)*(1-sm(40,160,ap))*sm(34,12,o)*da,obenH=h+Math.max(0,ho+b*.8+c*.2+D*.3-h)*da;h=mi(y,obenH,t);const kante=4*t*(1-t);fels=Math.max(fels,kante*sm(3,12,ho),sm(-6,0,o-w)*sm(9,2,o-w)*sm(3,12,ho)*.9);wald*=1-Math.min(1,kante*1.4)*sm(3,12,ho)}
    // Bachbett auf der Hochflaeche
    if(o<w&&o>-130){const q=Math.abs(p-oben(o));h-=.75*sm(3.6,1.4,q)*sm(-130,-95,o)*t;wald*=1-sm(6,3.5,q)*t}
    if(r<34){const q=r+1.5*c+.8*D;h=mi(h,-2.5+2.55*sm(5,16,q),sm(18.5,14.5,q)*(1-t));wald*=sm(18,30,r)}
    if(o>8&&o<175){const q=Math.abs(p-bach(o)),br_=3.1+1.1*rau(o/23,2,s+619);h=mi(h,Math.min(h,-.75+.35*c),sm(br_+2.2,br_-.6,q));wald*=sm(3.5,7.5,q)}
    {const q=Math.hypot(p-SEE[0],o-SEE[1])+5*c+2*D;if(q<SEE[2]*2){const y=q<SEE[2]?-1.9*(1-(q/SEE[2])**2)**.8-.05:.05+(q-SEE[2])*.055;h=mi(h,Math.min(h,y),sm(SEE[2]*2,SEE[2]*1.1,q));if(q<SEE[2])h=Math.min(h,y);wald*=sm(SEE[2]*.98,SEE[2]*1.15,q);E.nass=Math.max(E.nass,sm(SEE[2]*1.6,SEE[2],q)*.7)}}}}
  E.h=h;E.wald=kl(wald,0,1)*sm(-.75,-.30,h);E.fels=kl(fels,0,1);return E}}}
// Wetter im Regenwald: an sieben von zehn Tagen ein Schauer am Nachmittag, morgens Nebel, danach dampft der Wald. Folgt nur aus Tag und Stunde, rechnet also bei jedem gleich.
// [Bedeckung, Regen, Nebel, Schnee, Naesse des Bodens, Pfuetzen]
const wuerfel=n=>{n=Math.imul(n^n>>>15,2246822519);n=Math.imul(n^n>>>13,3266489917);return((n^n>>>16)>>>0)/4294967296};
export function tropenwetter(tag,h){const g=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)},w=n=>wuerfel(tag*7+n+1),ja=w(5)<.7,a=13+w(3)*3.5,e=a+1.1+1.4*w(4),s=ja?g(a,a+.25,h)*(1-g(e,e+.4,h)):0,vor=ja?g(a-1.7,a-.2,h)*(1-g(e+.2,e+1.7,h)):0,dampf=ja?g(e,e+.3,h)*(1-g(e+.6,e+1.8,h)):0,mo=g(3.6,5.2,h)*(1-g(7,9.2,h)),na=ja?g(a,a+.4,h)*(1-g(e+.3,e+4.5,h)):0;
 return[Math.max(.14+.22*w(6),vor*.66,s*.95),s*.94,Math.max(.60*mo,.34*dampf),0,Math.max(.34,.55*mo,na),Math.max(.16,na*.85)]}
