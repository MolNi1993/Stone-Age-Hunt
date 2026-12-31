// Frei stehende Stuecke einer Befestigung: Masse, Einrasten, wer dahinter eingeschlossen ist und wie man herumkommt. Reine Rechnung, laeuft auch in node.
//
// Ein Stueck: {a:Art,x,z,w:Richtung nach aussen,h:Zustand 0..1,q:Baufortschritt 0..1 (fehlt, sobald es fertig ist)}. Stand: v5.frei[Kennung]
// Stuecke, deren Enden hoechstens BEI Meter auseinander liegen, bilden eine Gruppe. Jede Gruppe hat ein Raster: So zaehlt ein selbst gebauter
// Ring aus krummen Waenden genauso als geschlossen wie der runde um das Lager (wall.js), auch wenn er an ihm oder an einem anderen anliegt.
import {STEIN} from './wall.js';
const PI=Math.PI,hyp=Math.hypot,kl=(x,a,b)=>x<a?a:x>b?b:x;
export const MAX=64,ARTEN=['pfahl','mauer','tor','turm','hecke','spiesse'],LANG={pfahl:3,mauer:3,hecke:2.8,spiesse:2.8,tor:4.1,turm:2.6};
// h: Arbeitsstunden fuer sechs Leute, k: Preis, s: ab dieser Lagerstufe, fest: haelt nach so viel Schaden stand, weit: so weit vor dem Spieler
export const BAU={
 pfahl:{h:1,k:{fleisch:1},fest:380,weit:2.9},
 mauer:{h:2,k:{fleisch:1,knochen:1},s:2,fest:430,weit:2.9},
 tor:{h:3,k:{fell:2,knochen:2},fest:320,weit:3.4},
 turm:{h:6,k:{fell:3,knochen:3,fleisch:3},weit:4.2},
 hecke:{h:.6,k:{fleisch:1},weit:2.7},
 spiesse:{h:.8,k:{knochen:1},s:1,weit:2.7}};
export const fest=a=>a==='pfahl'||a==='mauer'||a==='tor';
export const steht=q=>q.q===undefined&&(q.h??1)>0;
// Punkt s m an der Wand entlang, d m nach aussen
export const am=(q,s,d=0)=>[q.x+Math.cos(q.w)*s+Math.sin(q.w)*d,q.z-Math.sin(q.w)*s+Math.cos(q.w)*d];
export const enden=q=>{const l=LANG[q.a]/2;return[am(q,-l),am(q,l)]};
// Lage eines Punkts zum Stueck: [entlang, nach aussen]
export const lage=(q,x,z)=>{const a=x-q.x,b=z-q.z,s=Math.sin(q.w),c=Math.cos(q.w);return[a*c-b*s,a*s+b*c]};
export const abstand=(q,x,z)=>{const[s,d]=lage(q,x,z),l=LANG[q.a]/2;return hyp(Math.max(0,Math.abs(s)-l),d)};
// Sperrkreise [x,z,r,tor]
export function kreise(q){
 if(q.a==='turm')return[-1.2,1.2].flatMap(a=>[-1.2,1.2].map(b=>[...am(q,a,b),.36]));
 if(!fest(q.a)||!steht(q))return[];
 if(q.a==='tor')return[...[-1,1].map(e=>[...am(q,e*1.86),.34]),...[-2,-1,0,1,2].map(j=>[...am(q,j*.62),.5,1])];
 const o=[];for(let j=0;j<5;j++)o.push([...am(q,(j-2)*.62),q.a==='mauer'?.66:.52]);return o}

// ---------- Einrasten ----------
const dw=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
// n: das Stueck, wie der Spieler es gerade haelt; L: vorhandene Stuecke; ringe: [{x,z,r}] Linien, an die ein Ende anschliessen kann. Aendert n
export function raste(n,L,ringe=[]){
 if(n.a==='turm')return n;let b=null,bd=1.5;
 for(const o of L){if(o.a==='turm'||fest(o.a)!==fest(n.a))continue;for(const e of enden(o))for(const k of[0,1]){const m=enden(n)[k],d=hyp(m[0]-e[0],m[1]-e[1]);if(d<bd){bd=d;b={o,e,k}}}}
 if(b){// fast gerade, fast im halben oder ganzen rechten Winkel: genau so
  let g=.2,w=n.w;for(let k=0;k<8;k++){const u=b.o.w+k*PI/4,d=dw(n.w,u);if(Math.abs(d)<g){g=Math.abs(d);w=n.w+d}}n.w=w;
  const m=enden(n)[b.k];n.x+=b.e[0]-m[0];n.z+=b.e[1]-m[1];n.an=1;return n}
 if(fest(n.a))for(const p of ringe){const E=enden(n);for(const e of E){const d=hyp(e[0]-p.x,e[1]-p.z);if(d<1||Math.abs(d-p.r)>1.3)continue;const f=(p.r-d)/d;n.x+=(e[0]-p.x)*f;n.z+=(e[1]-p.z)*f;n.an=1;return n}}
 return n}
// Liegt n auf einem anderen Stueck? Enden duerfen sich beruehren. Liefert dessen Stelle in L oder -1
export function besetzt(n,L){
 const l=LANG[n.a]/2;let b=-1,bd=1e9;
 L.forEach((o,i)=>{const lo=LANG[o.a]/2;let zu=false;
  for(let k=-2;k<=2&&!zu;k++)for(const[q,p,m]of[[n,o,l],[o,n,lo]]){const[x,z]=am(q,k/2*(m-.45));if(abstand(p,x,z)<(p.a==='turm'||q.a==='turm'?1.5:.42)){zu=true;break}}
  if(zu){const d=hyp(o.x-n.x,o.z-n.z);if(d<bd){bd=d;b=i}}});
 return b}

// ---------- Gruppen und Raster ----------
const BEI=6,RAND=7,ZOLL=80;
class Halde{constructor(){this.k=[];this.p=[]}rein(k,p){const K=this.k,P=this.p;let i=K.length;K.push(k);P.push(p);while(i){const o=i-1>>1;if(P[o]<=p)break;K[i]=K[o];P[i]=P[o];i=o}K[i]=k;P[i]=p}
 raus(){const K=this.k,P=this.p,r=K[0],q=P[0],k=K.pop(),p=P.pop(),n=K.length;if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&P[c+1]<P[c])c++;if(P[c]>=p)break;K[i]=K[c];P[i]=P[c];i=c}K[i]=k;P[i]=p}this.wert=q;return r}}
const DX=[1,-1,0,0,1,1,-1,-1],DZ=[0,0,1,-1,1,-1,1,-1];
export class Gruppe{
 // L: [[Kennung,Stueck]], fremd: weitere Kreise [x,z,r,tor] (Ringe des Lagers)
 constructor(L,fremd=[]){
  this.L=L;let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const[,q]of L){x0=Math.min(x0,q.x);z0=Math.min(z0,q.z);x1=Math.max(x1,q.x);z1=Math.max(z1,q.z)}
  this.x0=x0-RAND;this.z0=z0-RAND;this.x1=x1+RAND;this.z1=z1+RAND;this.h=Math.max(.75,Math.max(x1-x0,z1-z0)/220);this.n=Math.ceil((this.x1-this.x0)/this.h);this.m=Math.ceil((this.z1-this.z0)/this.h);
  // wer: 0 frei, -1 anderes Hindernis, i+1 Stueck i; tor: 1, wo ein Tor sitzt (fuer Freunde frei)
  this.wer=new Int16Array(this.n*this.m);this.tor=new Uint8Array(this.n*this.m);this.F=new Map;
  for(const k of fremd)this.trag(k,-1);
  L.forEach(([,q],i)=>{for(const k of kreise(q))this.trag(k,i+1)})}
 trag([x,z,r,tor],wer){const{h,n,m}=this,R=r+.3;for(let j=Math.max(0,Math.floor((z-R-this.z0)/h));j<=Math.min(m-1,(z+R-this.z0)/h);j++)for(let i=Math.max(0,Math.floor((x-R-this.x0)/h));i<=Math.min(n-1,(x+R-this.x0)/h);i++)if(hyp(this.x0+(i+.5)*h-x,this.z0+(j+.5)*h-z)<R){const k=j*n+i;if(this.wer[k]&&!this.tor[k])continue;this.wer[k]=wer;this.tor[k]=tor?1:0}}
 ort(k){return[this.x0+(k%this.n+.5)*this.h,this.z0+((k/this.n|0)+.5)*this.h]}
 // naechste Zelle; von ausserhalb: der Rand
 zelle(x,z){return kl(Math.floor((z-this.z0)/this.h),0,this.m-1)*this.n+kl(Math.floor((x-this.x0)/this.h),0,this.n-1)}
 // dasselbe, aber wer dicht am Holz steht, gehoert zur naechsten freien Zelle auf seiner Seite
 freie(x,z,freund){const k=this.zelle(x,z);if(!this.zu(k,freund))return k;const i=k%this.n,j=k/this.n|0;let b=k,bd=1e9;for(let v=-3;v<=3;v++)for(let u=-3;u<=3;u++){const X=i+u,Y=j+v;if(X<0||Y<0||X>=this.n||Y>=this.m)continue;const e=Y*this.n+X;if(this.zu(e,freund))continue;const[a,c]=this.ort(e),d=hyp(a-x,c-z);if(d<bd){bd=d;b=e}}return b}
 zu(k,freund){return this.wer[k]&&!(freund&&this.tor[k])?this.wer[k]:0}
 // erste Zelle eines Hindernisses auf der Geraden; -1: frei
 trifft(ax,az,bx,bz,freund){const l=hyp(bx-ax,bz-az),n=Math.ceil(l/(this.h*.45))||1;for(let i=0;i<=n;i++){const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n;if(x<this.x0||z<this.z0||x>=this.x1||z>=this.z1)continue;const k=this.zelle(x,z);if(this.zu(k,freund))return k}return-1}
 // Wegkosten zum Ziel aus jeder Zelle. Durch Holz geht es auch, aber teuer: So findet ein Angreifer die Stelle, an der sich das Einschlagen lohnt
 feld(ziel,freund){
  const s=ziel*2+(freund?1:0);let D=this.F.get(s);if(D)return D;if(this.F.size>30)this.F.delete(this.F.keys().next().value);
  const{n,m}=this;D=new Float32Array(n*m).fill(1e9);const H=new Halde;D[ziel]=0;H.rein(ziel,0);
  while(H.k.length){const k=H.raus();if(H.wert>D[k]+1e-4)continue;const i=k%n,j=k/n|0,d=D[k];
   for(let q=0;q<8;q++){const x=i+DX[q],z=j+DZ[q];if(x<0||z<0||x>=n||z>=m)continue;const e=z*n+x;if(q>3&&(this.zu(j*n+x,freund)||this.zu(z*n+i,freund)))continue;const c=d+(q>3?1.414:1)*(this.zu(e,freund)||this.zu(k,freund)?ZOLL:1);if(c<D[e]-1e-4){D[e]=c;H.rein(e,c)}}}
  this.F.set(s,D);return D}
 // Folge der Zellen von a nach b
 bahn(ax,az,bx,bz,freund){
  const{n,m}=this,z=this.freie(bx,bz,freund),D=this.feld(z,freund),o=[];let k=this.freie(ax,az,freund);o.push(k);
  for(let s=0;s<n*m&&k!==z;s++){let b=k,bd=D[k];const i=k%n,j=k/n|0;for(let q=0;q<8;q++){const x=i+DX[q],y=j+DZ[q];if(x<0||y<0||x>=n||y>=m)continue;const e=y*n+x;if(q>3&&(this.zu(j*n+x,freund)||this.zu(y*n+i,freund)))continue;if(D[e]<bd){bd=D[e];b=e}}if(b===k)break;o.push(k=b)}
  return o}
 nah(ax,az,bx,bz){return!(Math.max(ax,bx)<this.x0||Math.min(ax,bx)>this.x1||Math.max(az,bz)<this.z0||Math.min(az,bz)>this.z1)}
 // Naechster Punkt, um von a nach b herumzukommen; null: geradeaus, oder es fuehrt kein Weg herum
 umweg(ax,az,bx,bz,freund){
  if(!this.nah(ax,az,bx,bz)||this.trifft(ax,az,bx,bz,freund)<0)return null;const B=this.bahn(ax,az,bx,bz,freund);for(const k of B)if(this.zu(k,freund))return null;
  // so weit voraus, wie der Weg gerade ist; wer am Holz klebt, tritt erst zurueck
  const[ox,oz]=this.ort(B[0]);if(this.zu(this.zelle(ax,az),freund)&&hyp(ox-ax,oz-az)>.2)return[ox+(ox-ax)*.6,oz+(oz-az)*.6];
  let l=null;for(let i=1;i<B.length;i++){const p=this.ort(B[i]);if(this.trifft(ax,az,p[0],p[1],freund)<0)l=p;else if(l)break}return l||(B.length>1?this.ort(B[1]):null)}
 // Stelle des Stuecks, durch das man muss, um von a nach b zu kommen; -1: es geht auch so, oder zuerst steht etwas anderes im Weg
 sperrt(ax,az,bx,bz){
  if(!this.nah(ax,az,bx,bz)||this.trifft(ax,az,bx,bz,false)<0)return-1;const B=this.bahn(ax,az,bx,bz,false);
  for(let i=0;i<B.length;i++){const w=this.zu(B[i],false);if(w)return w>0?w-1:-1}return-1}}
export function gruppen(S,fremd=()=>[]){
 const L=Object.entries(S),n=L.length,v=L.map((_,i)=>i),f=i=>v[i]===i?i:v[i]=f(v[i]),E=L.map(([,q])=>[...enden(q),[q.x,q.z]]);
 for(let i=0;i<n;i++)for(let j=0;j<i;j++)if(f(i)!==f(j)&&hyp(L[i][1].x-L[j][1].x,L[i][1].z-L[j][1].z)<BEI+4&&E[i].some(a=>E[j].some(b=>hyp(a[0]-b[0],a[1]-b[1])<BEI)))v[f(i)]=f(j);
 const G=new Map;L.forEach((x,i)=>{const k=f(i);G.has(k)?G.get(k).push(x):G.set(k,[x])});
 return[...G.values()].filter(l=>l.some(([,q])=>fest(q.a)&&steht(q))).map(l=>new Gruppe(l,fremd(l)))}
// Trifft die Strecke a-b ein stehendes Stueck? auf(Kennung): Tor offen. Liefert {t,x,z,id}
export function quer(L,ax,az,bx,bz,auf){
 let b=null;for(const[id,q]of L){if(!fest(q.a)||!steht(q))continue;const[s0,d0]=lage(q,ax,az),[s1,d1]=lage(q,bx,bz);if(d0>0===d1>0)continue;const t=d0/(d0-d1),s=s0+(s1-s0)*t;if(Math.abs(s)>LANG[q.a]/2||q.a==='tor'&&auf(id)&&Math.abs(s)<1.6)continue;if(!b||t<b.t)b={t,x:ax+(bx-ax)*t,z:az+(bz-az)*t,id}}
 return b}
// Ein Hieb mit n Schaden. true: jetzt ist es zerbrochen
export function hieb(q,n,wa){if(!steht(q)||!BAU[q.a].fest)return false;const w=q.a==='mauer'?STEIN[wa]??.3:1;q.h=Math.max(0,(q.h??1)-n*w/BAU[q.a].fest);if(q.h<1e-3)q.h=0;return!q.h}
// h Arbeitsstunden an einem Stueck; true: eben fertig
export function arbeite(q,h){if(q.q===undefined)return false;q.q+=h/BAU[q.a].h;if(q.q<1-1e-6)return false;delete q.q;q.h=1;return true}
// Stand aus dem Speicher oder von einem Mitspieler: nur, was es gibt
export function glatt(S){for(const id in S){const q=S[id];if(!q||!ARTEN.includes(q.a)||![q.x,q.z,q.w].every(Number.isFinite)){delete S[id];continue}if(q.q!==undefined&&!Number.isFinite(q.q))delete q.q;q.h=Number.isFinite(q.h)?kl(q.h,0,1):1}return S}
