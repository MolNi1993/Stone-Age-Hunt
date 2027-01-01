// Verdecktes nicht zeichnen. Statt der Grafikkarte zu glauben, was sie vor ein, zwei Bildern gesehen hat, rechnet das hier den Horizont rund ums Auge aus:
// fuer AZ Richtungen und RN Entfernungen der steilste Blick, den Gelaende und Palisaden bis dorthin versperren. Was mit seiner Oberkante darunter bleibt, ist
// unsichtbar. Das gilt ringsum, darum taucht auch bei schneller Drehung nichts zu spaet auf. Gerechnet wird ueber mehrere Bilder verteilt und so vorsichtig,
// dass es gilt, solange das Auge hoechstens WEG m (und HOCH m in der Hoehe) vom Ort der Rechnung entfernt ist
const AZ=384,RN=54,R0=6,QU=1.12,DA=Math.PI*2/AZ,LQ=1/Math.log(QU),WEG=2.2,HOCH=.8,LUFT=.5;
const RAD=Float32Array.from({length:RN},(_,k)=>R0*QU**k),SI=Float32Array.from({length:AZ},(_,a)=>Math.sin((a+.5)*DA)),CO=Float32Array.from({length:AZ},(_,a)=>Math.cos((a+.5)*DA));
// Tiefste Stelle je Zelle: 4 m nah, 16 und 32 m fern. Zellen fuellen sich erst, wenn jemand hinsieht
class Zellen{
 constructor(s){this.s=s;this.k=new Float64Array(65536).fill(NaN);this.h=new Float32Array(65536)}
 tief(W,x,z){const s=this.s,i=Math.floor(x/s),j=Math.floor(z/s),k=i*1048576+j,o=(i*7349+j*9151)&65535;if(this.k[o]===k)return this.h[o];const a=i*s,b=j*s;let h=W.boden(a+s*.5,b+s*.5);for(let q=0;q<4;q++)h=Math.min(h,W.boden(a+(q&1)*s,b+(q>>1)*s));this.k[o]=k;return this.h[o]=h}}
export class Verdeckt{
 constructor(W){this.W=W;this.an=true;this.n=0;this.Z=[new Zellen(4),new Zellen(16),new Zellen(32)];this.H=new Float32Array(AZ*RN);this.B=new Float32Array(AZ*RN);this.g=new Float32Array(AZ);this.c=null;this.bau=null;/* Palisaden und Mauern: ()=>[[x0,z0,x1,z1,Oberkante],...] */this.mauern=null;this.zahl=[0,0]}
 leer(){this.c=null;this.bau=null;this.n++;for(const z of this.Z)z.k.fill(NaN)}
 // einmal je Bild. c: Ort des Auges
 schritt(c){if(!this.an||this.W.K.innen||this.W.K.unter){if(this.c){this.c=null;this.bau=null;this.n++}this.gilt=false;return}
  const v=this.war?Math.hypot(c.x-this.war.x,c.z-this.war.z):0;(this.war??={}).x=c.x;this.war.z=c.z;const ab=q=>Math.max(Math.hypot(c.x-q.x,c.z-q.z)/WEG,Math.abs(c.y-q.y)/HOCH);
  if(this.bau&&ab(this.bau)>1)this.bau=null;if(!this.bau&&(!this.c||ab(this.c)>.3||this.alt))this.bau={x:c.x,y:c.y,z:c.z,a:0};
  if(this.bau){/* so schnell, dass es vor dem Ende des alten Bereichs fertig ist */const rest=this.c?Math.max(1,Math.min(8,Math.floor((1-ab(this.c))*WEG/Math.max(v,.02))-1)):1;this.teil(Math.ceil(AZ/rest));if(this.bau.a>=AZ)this.fertig()}
  this.gilt=!!this.c&&ab(this.c)<=1}
 teil(n){const b=this.bau,W=this.W,B=this.B,y=b.y+HOCH+LUFT,bis=Math.min(AZ,b.a+n);for(let a=b.a;a<bis;a++){const s=SI[a],k_=CO[a];for(let k=0,o=a*RN;k<RN;k++,o++){/* fern ist das gezeichnete Gelaende groeber als das gerechnete */const r=RAD[k],h=this.Z[r<260?0:r<1000?1:2].tief(W,b.x+s*r,b.z+k_*r)-y-r*.005;B[o]=h>0?h/(r+WEG):h/(r-WEG)}}b.a=bis}
 fertig(){const b=this.bau,B=this.B,g=this.g;
  // seitlich: das Auge darf WEG m danebenstehen, also muss die Deckung so breit sein
  for(let k=0;k<RN;k++){const w=Math.min(60,Math.ceil(WEG/RAD[k]/DA));for(let a=0;a<AZ;a++){let m=1e9;for(let d=-w;d<=w;d++){const v=B[((a+d+AZ)%AZ)*RN+k];if(v<m)m=v}g[a]=m}for(let a=0;a<AZ;a++)B[a*RN+k]=g[a]}
  const M=this.mauern?.(b);if(M)for(const m of M)this.mauer(b,m);
  for(let a=0;a<AZ;a++)for(let k=1,o=a*RN+1;k<RN;k++,o++)if(B[o-1]>B[o])B[o]=B[o-1];
  [this.H,this.B]=[this.B,this.H];this.c=b;this.bau=null;this.alt=false;this.n++}
 mauer(b,[x0,z0,x1,z1,h]){const ax=x0-b.x,az=z0-b.z,bx=x1-b.x,bz=z1-b.z,l=Math.hypot(bx-ax,bz-az),t=l>0?Math.max(0,Math.min(1,-(ax*(bx-ax)+az*(bz-az))/l/l)):0,nah=Math.hypot(ax+(bx-ax)*t,az+(bz-az)*t),r=Math.max(Math.hypot(ax,az),Math.hypot(bx,bz));if(nah<R0||r>400)return;
  let p=Math.atan2(ax,az),d=Math.atan2(bx,bz)-p;d-=Math.round(d/Math.PI/2)*Math.PI*2;if(d<0){p+=d;d=-d}const m=WEG/nah;if(d<=2*m)return;const a0=Math.ceil((p+m)/DA),a1=Math.floor((p+d-m)/DA)-1,k=Math.ceil(Math.log(r/R0)*LQ);if(k>=RN)return;const y=h-b.y-HOCH-.15,v=y>0?y/(r+WEG):y/(nah-WEG);for(let a=a0;a<=a1;a++){const o=((a%AZ)+AZ)%AZ*RN+k;if(v>this.B[o])this.B[o]=v}}
 // Waende in der Naehe genau fuer das Auge von jetzt, fuer alles, was ohnehin jedes Bild neu ausgesucht wird (Gras)
 nahdran(c){const M=this.an&&!this.W.K.innen&&!this.W.K.unter&&this.mauern?.(c);this.nahe=false;if(!M?.length)return;const N=this.N??=new Float32Array(AZ*RN);N.fill(-9);this.ng=c;
  for(const[x0,z0,x1,z1,h]of M){const ax=x0-c.x,az=z0-c.z,bx=x1-c.x,bz=z1-c.z,r=Math.max(Math.hypot(ax,az),Math.hypot(bx,bz)),l=Math.hypot(bx-ax,bz-az),t=Math.max(0,Math.min(1,-(ax*(bx-ax)+az*(bz-az))/l/l)),nah=Math.hypot(ax+(bx-ax)*t,az+(bz-az)*t);if(nah<1.5||r>300)continue;let p=Math.atan2(ax,az),d=Math.atan2(bx,bz)-p;d-=Math.round(d/Math.PI/2)*Math.PI*2;if(d<0){p+=d;d=-d}
   /* die Nachbarn stossen an: halbe Faecher zaehlen mit, sonst bliebe zwischen zwei Abschnitten immer einer offen */const a0=Math.floor(p/DA+.5),a1=Math.ceil((p+d)/DA-.5)-1,k=Math.max(0,Math.ceil(Math.log(r/R0)*LQ)),y=h-c.y,v=y>0?y/r:y/nah;if(k<RN)for(let a=a0;a<=a1;a++){const o=((a%AZ)+AZ)%AZ*RN+k;if(v>N[o])N[o]=v}}
  for(let a=0;a<AZ;a++)for(let k=1,o=a*RN+1;k<RN;k++,o++)if(N[o-1]>N[o])N[o]=N[o-1];this.nahe=true}
 // Walze mit Halbmesser r und Oberkante y
 hinter(x,z,r,y){if(!this.nahe)return false;const c=this.ng,dx=x-c.x,dz=z-c.z,D=Math.sqrt(dx*dx+dz*dz),nah=D-r;if(nah<R0)return false;const k=Math.min(RN-1,Math.floor(Math.log(nah/R0)*LQ)),o=y-c.y,t=o>0?o/nah:o/(D+r),w=Math.asin(Math.min(1,r/D)),p=Math.atan2(dx,dz),a0=Math.floor((p-w)/DA),a1=Math.floor((p+w)/DA),N=this.N;for(let a=a0;a<=a1;a++)if(N[((a%AZ)+AZ)%AZ*RN+k]<=t)return false;return true}
 // Kugel um (x,y,z) mit Halbmesser r
 zu(x,y,z,r){if(!this.gilt)return false;const c=this.c,dx=x-c.x,dz=z-c.z,D=Math.sqrt(dx*dx+dz*dz),nah=D-r;if(nah<R0+WEG)return false;const k=Math.min(RN-1,Math.floor(Math.log((nah-WEG)/R0)*LQ));if(k<0)return false;
  const o=y+r-c.y-HOCH,t=o>0?o/nah:o/(D+r),w=Math.asin(Math.min(1,r/D)),p=Math.atan2(dx,dz),a0=Math.floor((p-w)/DA),a1=Math.floor((p+w)/DA);if(a1-a0>90)return false;const H=this.H;for(let a=a0;a<=a1;a++)if(H[((a%AZ)+AZ)%AZ*RN+k]<=t)return false;return true}
}
