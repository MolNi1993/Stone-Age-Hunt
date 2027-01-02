// Wueste (V15): wo im Westen des Weiten Landes, hinter Schlucht und Steppe, der Sand beginnt und wie Duenen, Kiesebene, Trockental, Tafelberge und Oasen liegen.
// Reine Rechnung, laeuft auch in node. Alles haengt nur von Ort und Saat ab, land.js baut daraus das Gelaende (Vorbild: kueste.js).
// d ist der Abstand zum Rand: unter 0 draussen, ueber 0 in der Wueste. Nach Westen hat sie kein Ende, im Norden und Sueden schon.
const kl=(x,a,b)=>x<a?a:x>b?b:x,sm=(a,b,x)=>{const t=kl((x-a)/(b-a),0,1);return t*t*(3-2*t)},mi=(a,b,t)=>a+(b-a)*t;
export const WUESTE={x:-2230,ab:-1500,nord:-2350,sued:1080,oase:[-2790,-390]};
export function wueste(rau,hz,s){
 const linie=z=>WUESTE.x+170*rau(.5,z/1150,s+301)+80*rau(1.5,z/330,s+302)+20*rau(2.5,z/92,s+303);
 // drei Raender, an den Ecken weich verrundet
 const abstand=(x,z)=>{const a=linie(z+30*rau(x/150,z/150,s+304))-x,w=260*rau(x/1100,3.7,s+305)+90*rau(x/300,5.1,s+306),n=z-WUESTE.nord-w,q=WUESTE.sued+w-z,m=Math.min(a,n,q);if(m>900||m<-1500)return m;return m-90*Math.log(Math.exp((m-a)/90)+Math.exp((m-n)/90)+Math.exp((m-q)/90))};
 // Oasen: eine feste nahe am Rand, sonst je Feld von 1700 m hoechstens eine. [x,z,Halbmesser des Wassers,Drehung]
 const OF=1700,[ox,oz]=WUESTE.oase,fi=Math.floor(ox/OF),fj=Math.floor(oz/OF),oMerk=new Map;
 const oaseIn=(i,j)=>{const k=i*65536+j;let e=oMerk.get(k);if(e!==undefined)return e;e=null;if(i===fi&&j===fj)e=[ox,oz,27,.6];else if(hz(i,j,s+311)<.58){const x=(i+.2+.6*hz(i,j,s+312))*OF,z=(j+.2+.6*hz(i,j,s+313))*OF;if(abstand(x,z)>330)e=[x,z,16+15*hz(i,j,s+314),hz(i,j,s+315)*6.283]}else{const x=(i+.2+.6*hz(i,j,s+312))*OF,z=(j+.2+.6*hz(i,j,s+313))*OF;if(abstand(x,z)>330)e=[x,z,7+3.5*hz(i,j,s+314),hz(i,j,s+315)*6.283]}oMerk.set(k,e);return e};
 // naechste Oase in Reichweite oder null
 const oaseBei=(x,z,r=420)=>{let b=null,m=r;const i0=Math.floor((x-r)/OF),i1=Math.floor((x+r)/OF),j0=Math.floor((z-r)/OF),j1=Math.floor((z+r)/OF);for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const e=oaseIn(i,j);if(!e)continue;const d=Math.hypot(x-e[0],z-e[1]);if(d<m){m=d;b=e}}return b};
 // wie weit vom Wasser, 1 ist das Ufer; laenglich und gebuchtet
 const oaseMass=(e,x,z)=>{const u=x-e[0],v=z-e[1],c=Math.cos(e[3]),n=Math.sin(e[3]),a=(u*c-v*n)/1.5,b=u*n+v*c;const m=Math.hypot(a,b)/e[2],k=sm(6,1.5,m);return m+(.17*rau(x/31,z/31,s+316)+.07*rau(x/11,z/11,s+317))*k};
 // Duenenfelder: Quer zum Wind liegende Kaemme. Luv flach, Lee so steil, wie Sand liegen bleibt (rund 31 Grad)
 const feld=(x,z,d)=>sm(-.14,.22,rau(x/1500,z/1500,s+321)+.26*rau(x/380,z/380,s+322)+.05)*sm(40,230,d);
 const LEE=.27,prof=t=>{if(t<1-LEE){const p=t/(1-LEE);return p*(.35+.65*p*(2-p))}const q=(t-1+LEE)/LEE;return q<.8?1-q*1.06:.152*(1-(q-.8)/.2)**2};
 const kamm=(u,v,L,H,q)=>{const t=u/L,i=Math.floor(t),f=t-i,am=k=>.22+.78*sm(-.55,.45,rau(v/(L*1.9),k*7.3,s+q)),A=mi(am(i),am(i+1),sm(.86,1,f));return prof(f)*A*H};
 // Tafelberge: je Feld von 640 m hoechstens einer, [x,z,Halbmesser,Hoehe,Drehung]
 const FB=640,bergIn=(i,j)=>{if(hz(i,j,s+331)>.52)return null;const x=(i+.25+.5*hz(i,j,s+332))*FB,z=(j+.25+.5*hz(i,j,s+333))*FB,d=abstand(x,z);if(d<150||feld(x,z,d)>.35)return null;const o=oaseBei(x,z,330);if(o)return null;return[x,z,34+52*hz(i,j,s+334),20+30*hz(i,j,s+335),hz(i,j,s+336)*6.283]};
 const bMerk=new Map,berg=(i,j)=>{const k=i*65536+j;let e=bMerk.get(k);if(e===undefined){e=bergIn(i,j);if(bMerk.size>3000)bMerk.clear();bMerk.set(k,e)}return e};
 const E={d:0,k:0,h:0,wu:0,sand:0,lehm:0,fels:0,kahl:0,gruen:0,nass:9};
 // h: Hoehe, k: wie sehr die Wueste das Gelaende bestimmt, wu: Boden (0 Steppe, 1 Wueste), sand/lehm/fels: Anteile, gruen: Bewuchs der Oase, nass: Abstand vom Wasser. a..f: Rauschen aus land.js
 return{E,linie,abstand,oaseIn,oaseBei,oaseMass,OF,bergIn,FB,feld,rechne(x,z,a,b,c,D,f){
  const d=E.d=abstand(x,z);E.k=sm(-430,-60,d);E.kahl=sm(-540,-230,d+b*70+c*30);E.wu=sm(-360,-50,d+b*95+c*45);E.sand=E.lehm=E.fels=E.gruen=0;E.nass=9;if(E.k<=0){E.h=0;return E}
  const grund=17+a*6+b*1.5+c*.35+D*.10;let h=grund;
  const du=feld(x,z,d);
  // Trockental: Nulllinie eines grossen Rauschens, unter hohen Duenen verschuettet
  {const n=Math.abs(rau(x/1250+9.1,z/1250,s+341)+.20*rau(x/300,z/300,s+342)+.05*rau(x/85,z/85,s+343)),w=(1-sm(.25,.6,du))*sm(-60,120,d);if(w>0&&n<.06){const wa=sm(.042,.019,n+.004*c),t=6.5+2.2*b;h-=wa*w*t;E.lehm=sm(.35,.95,wa)*w*(.55+.45*sm(-.25,.2,c+b*.4));E.fels=Math.max(E.fels,4*wa*(1-wa)*w*.75)}}
  // Salztonebenen: flache helle Pfannen zwischen den Duenen
  {const p=sm(.34,.50,rau(x/420+3.3,z/420,s+345)+.12*c)*(1-sm(.15,.5,du))*sm(60,200,d);if(p>0){h=mi(h,grund-1.3-c*.25,p);E.lehm=Math.max(E.lehm,p)}}
  if(du>0){const wx=.90,wz=.436,u0=x*wx+z*wz,v0=-x*wz+z*wx,u=u0+58*rau(x/430,z/430,s+351)+15*rau(x/120,z/120,s+352),v=v0;
   const g=kamm(u,v,158,23,353),k=kamm(u*1.02+v*.24+7*rau(x/60,z/60,s+355),v-u*.2,41,2.5,357)*sm(1,6,g+3);
   const hd=(g+k*(1-.6*sm(12,22,g)))*du;h=mi(h,grund,sm(0,.3,du))+hd;E.sand=du*sm(.5,2.6,hd+c*.7);E.lehm*=1-E.sand;E.fels*=1-E.sand}
  // Tafelberg: mehrere Ebenen schneiden den Umriss, Stufen in der Wand, Schutt am Fuss
  {const i=Math.floor(x/FB),j=Math.floor(z/FB),q=berg(i,j);if(q){const u=x-q[0],w=z-q[1],r=Math.hypot(u,w);if(r<q[2]*2.1){const ro=q[4],A=u*Math.cos(ro)-w*Math.sin(ro),B=u*Math.sin(ro)+w*Math.cos(ro);let e=-9;for(let k=0;k<7;k++){const p=k*.898+.5*hz(i,j,s+360+k),t=(A*Math.cos(p)+B*Math.sin(p))/(q[2]*(.74+.40*hz(i,j,s+370+k)));if(t>e)e=t}
   e+=.07*c+.035*D;const bank=t=>{const n=3,y=t*n,g=Math.floor(y);return(g+sm(.25,.95,y-g))/n},wand=sm(1.02,.80,e),fuss=sm(1.55,.98,e),y=q[3]*(.22*fuss+.78*bank(wand))+wand*(b*2+c*.8);if(y>.05){h=Math.max(h,grund+y);const fe=sm(.02,.25,wand);E.fels=Math.max(E.fels,Math.max(fe,.55*fuss));E.sand*=1-Math.max(fe,.8*fuss);E.lehm*=1-fuss}}}}
  // Oase: weite Senke bis unter den Grundwasserspiegel, am Wasser gruen
  const o=oaseBei(x,z);if(o){const m=oaseMass(o,x,z),r=m*o[2],R=o[2]<12?130:300;if(r<R){E.nass=m;const t=r/R,becken=m<1?-2.1*(1-m*m)**.7+.12:.12+(r-o[2])*.045+c*.35*sm(1,2,m),k=sm(R,R*.30,r);h=mi(h,Math.min(h,mi(becken,becken+(r-60)*.05,sm(60,200,r))),k);
    E.gruen=sm(3.4,1.5,m+c*.8+D*.3);E.sand=mi(E.sand,.8*(1-E.gruen),k);E.lehm*=1-k;E.fels*=1-k;E.wu*=1-.96*E.gruen}}
  E.h=h;return E}}}
