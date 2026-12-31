// Grundriss der Hoehle als reine Rechnung, laeuft in node. Aus dem Plan entsteht ein Abstandsfeld;
// Fels, Boden, Wandabstand, Wege und Tropfsteine kommen alle daraus, darum passen Bild und Kollision zusammen.
import {HX,TZ} from './modus.js';
import {rausch,smin} from './netz.js';
const kl=(x,a,b)=>x<a?a:x>b?b:x;
const sm=(a,b,x)=>{const t=kl((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export const RAS=.25;

// Alles relativ zur Mitte, x nach Osten (tiefer hinein), z nach Sueden.
//  knoten     [x, z, Bodenhoehe, halbe Breite, Hoehe der Decke]; kanten verbinden sie zu Kammern und Gaengen
//  aus        Knoten am Ausgang
//  glatt      [x, z, Umkreis, 0..1]: hier ist die Wand ruhiger, Platz fuer Bilder
//  saeulen    [x, z, halbe Dicke]: Stalagmit und Stalaktit sind zusammengewachsen
//  brocken    [x, z, halbe Breite, Hoehe]: Blockschutt, von der Decke gestuerzt
//  teich      Mitte, Umkreis des Wassers, Tiefe, Spiegel; tropf: Stellen, an denen es von der Decke tropft
//  lager      Mulde des Baeren: [x, z, Umkreis, Tiefe]
//  feuer      alte Feuerstellen [x, z, Helligkeit]
//  zonen      [x, z, Umkreis, Zahl der Tropfsteine, Groesse]
// zapfen (Ergebnis): {x, z, y Ansatz, l Laenge, r Halbmesser, art 0 haengt, 1 steht, 2 verwachsen, 3 loser Stein, s Saat}
export const HOEHLE={mitte:[HX,0],hoch:10,aus:'tor',
 knoten:{
  ende:[-54,-1.5,.1,1.7,2.7],tor:[-47,0,0,1.65,2.7],
  g1:[-39,2.4,-.2,1.6,2.6],g2:[-29,-1.6,-.8,1.9,3.0],g3:[-19,1.2,-1.2,2.3,3.6],
  h1:[-7,0,-1.5,6.8,6.2],h2:[6,3,-1.7,8.2,7.8],
  n1:[11,14,-2.0,4.7,4.8],
  k1:[17,-7,-1.5,1.9,2.8],k2:[27,-14,-1.3,5.4,4.3],
  s1:[18.2,17.4,-1.85,.92,2.38],s2:[23.6,15.2,-1.6,.88,2.32],v1:[28.6,9.0,-1.25,3.5,3.7],v2:[35.6,12.4,-1.45,2.5,4.4]},
 kanten:[['ende','tor'],['tor','g1'],['g1','g2'],['g2','g3'],['g3','h1'],['h1','h2'],['h2','n1'],['h2','k1'],['k1','k2'],['n1','s1'],['s1','s2'],['s2','v1'],['v1','v2']],
 schacht:[36.3,12.7,.72,5.2],// Loch im Boden der hintersten Kammer: x, z, halbe Breite, Tiefe. Hier geht es hinab in die Tiefe
 glatt:[[-3,-7,7.5,.72],[-7,7,4.2,.75],[7.5,-6,4.6,.65],[4,13.6,2.6,.6],[30,6,3.5,.6],[27.5,7,3,.6],[27,-19,3.5,.5],[-23.8,-2.3,1.9,.45],[-34.9,3,1.5,.45],[19.2,-11.3,2.4,.5],[11.3,18.4,2.4,.6],[20.8,14.9,1.3,.4]],
 saeulen:[[5.6,10.4,.42],[14.9,8.2,.36],[-1.6,5.4,.30]],
 brocken:[[12.6,2.9,1.15,.95],[12.9,4.7,.75,.6],[-11.4,-3.6,.8,.55],[23.9,-8.9,.75,.6],[12.4,9.6,.6,.45]],
 teich:{x:12.2,z:15.2,r:2.7,tief:.55,spiegel:-2.08,tropf:[[12.0,14.6],[13.3,16.1],[11.2,16.2]]},
 lager:[30.0,-15.6,1.9,.34],
 feuer:[[-1.6,-.6,.95],[7.4,11.2,.7],[30.0,10.0,.5]],
 // Blick auf die Bilder, hier wachsen keine Stalagmiten: Strecken [x0, z0, x1, z1]
 sicht:[[-9.5,-4.4,5,-4.2],[5,-4.2,11,-4.6],[-10,3.2,-2,6.2],[8,14,8,11],[20,-9.4,24,-12.4]],
 zonen:[[-6,0,8,26,1],[6,3,9.5,46,1.25],[11,14,5.5,34,1],[27,-14,6,18,.8],[28.6,9,4,20,.75],[-19,1,4,10,.7],[-30,-1,8,8,.5]]};

// Die Tiefe: verzweigte Gaenge unter der alten Hoehle, erreichbar durch den Schacht. Zusaetzlich zu oben:
//  lampen   Steinlampen statt Feuerstellen: kein Steinkreis, sie stehen auf einem flachen Block
//  kluefte  Spalten im Boden: [ax,az,bx,bz, halbe Breite, Tiefe, Auslauf]; an beiden Enden laeuft sie als Rampe aus. grat: Felsruecken darueber [ax,az,bx,bz,halbe Breite]
//  steine   einzelne Bloecke [x,z,Halbmesser,Saat]: die ersten drei tragen Funde (tiefenbau.js), die anderen umgeben das Grab
//  unten    tiefster Punkt des Netzes; der See ist die tiefste begehbare Stelle, alles andere liegt ueber seinem Spiegel
export const TIEFE={mitte:[HX-42,TZ],hoch:10,aus:'schacht',einAb:1.7,unten:-8.4,lampen:1,geroell:260,
 knoten:{
  schacht:[0,0,.2,2.3,8.6],a1:[7,3.4,-.2,1.6,2.7],gabel:[15,1.4,-.8,3.5,4.1],
  b1:[18.6,-8,-1.0,1.6,2.6],b2:[15.4,-17.5,-1.3,1.8,2.8],loewen:[24,-28,-1.7,6.0,4.8],b3:[35,-26.5,-2.0,1.45,2.4],b4:[42.5,-18.5,-2.4,1.8,2.9],
  c1:[25,5.4,-1.5,1.8,2.9],dom:[40,0,-2.7,9.2,9.8],kr0:[52,-8.6,-2.3,.95,2.2],kristall:[59.5,-12,-2.1,3.3,3.9],
  d1:[13.6,11.6,-.2,1.25,2.35],d2:[9.6,20.4,1.0,.95,2.2],kluft:[18.5,32.5,1.7,7.4,7.4],d3:[32.5,37.5,.2,1.7,2.7],d4:[39.5,28.5,-2.6,2.0,3.0],
  e1:[50,7.4,-3.5,2.9,4.6],see1:[57,14.6,-4.0,7.4,8.4],see2:[70.5,20.6,-4.1,7.0,7.2],ufer:[80.5,24.4,-3.9,3.5,4.0],
  f1:[84.6,16.6,-3.8,1.3,2.35],ahnen:[86,6.4,-3.6,5.2,5.4]},
 kanten:[['schacht','a1'],['a1','gabel'],['gabel','b1'],['b1','b2'],['b2','loewen'],['loewen','b3'],['b3','b4'],['b4','dom'],['gabel','c1'],['c1','dom'],['dom','kr0'],['kr0','kristall'],
  ['gabel','d1'],['d1','d2'],['d2','kluft'],['kluft','d3'],['d3','d4'],['d4','see1'],['dom','e1'],['e1','see1'],['see1','see2'],['see2','ufer'],['ufer','f1'],['f1','ahnen']],
 glatt:[[86,.6,4.6,.75],[91,6,3.6,.7],[81.4,6,3.4,.7],[20,-1.4,2.4,.5],[59.5,-15,3.0,.3],[12.6,39.4,3.6,.75],[34,8,3.2,.5]],
 saeulen:[[36.4,-3.6,.62],[44.6,3.4,.5],[41.8,-6.2,.44],[34.6,4.4,.36],[17.6,3.6,.34],[52.6,10.6,.4]],
 brocken:[[26.5,-24.6,1.1,.9],[20.6,-30.6,.9,.6],[46.6,-3.6,1.2,1.0],[34.6,35.4,.7,.5],[82.6,22.4,.8,.6],[25.6,30.2,1.0,.8]],
 teich:{x:64.2,z:17.8,r:8.7,tief:3.3,spiegel:-4.25,tropf:[[58.6,16.2],[62.4,14.6],[66.8,19.4],[70.4,18.2],[63.4,20.6]]},
 kluefte:[[24.2,26.6,12.8,38.6,1.5,5.0,8.6]],grat:[[11,24,18.5,32.5,.34],[18.5,32.5,27,35.6,.34]],
 lager:[25.4,-30.2,1.9,.30],
 steine:[[42.8,1.4,.44,3],[28.4,-30.6,.30,5],[86.8,3.0,.38,9],...Array.from({length:11},(_,i)=>[89+Math.cos(i*.571)*1.42,8.6+Math.sin(i*.571)*.98,.13+.05*(i%3),20+i])],
 feuer:[[-1.3,1.2,.42],[17.2,-1.2,.44],[33.4,3.2,.5],[48.6,9.6,.46],[13.2,24.6,.42],[80.4,26.6,.46],[83.4,8.8,.52]],
 sicht:[[80,6,91,6],[86,0,86,11]],
 zonen:[[40,0,9.4,74,1.7],[15,1,3.6,12,.7],[24,-28,6,20,.9],[59.5,-12,3.4,16,.7],[18.5,32.5,7.4,26,1.1],[50,7,3.4,12,.9],[57,14,7,14,1.2],[71,21,7,18,1.2],[80,24,3.6,9,.8],[86,6,5,12,.8],[0,0,2.4,6,.6]]};

const zufall=s=>()=>{s=s+0x6d2b79f5>>>0;let t=Math.imul(s^s>>>15,1|s);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296};
// Abstand eines Punkts zur Strecke a-b in der Ebene
const strecke=(x,z,ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,t=kl(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-ax-dx*t,z-az-dz*t)};

export class Gewoelbe{
 constructor(plan=HOEHLE){
  this.plan=plan;[this.mx,this.mz]=plan.mitte;this.my=plan.hoch;
  const N=plan.knoten;
  this.E=plan.kanten.map(([a,b])=>{const p=N[a],q=N[b],dx=q[0]-p[0],dz=q[1]-p[1];
   return{a,b,x:p[0],z:p[1],y:p[2],r:p[3],h:p[4],dx,dz,dy:q[2]-p[2],dr:q[3]-p[3],dh:q[4]-p[4],l2:dx*dx+dz*dz,eng:Math.min(p[3],q[3])<1.2}});
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,y0=1e9,y1=-1e9;
  for(const k in N){const[x,z,y,r,h]=N[k];
   x0=Math.min(x0,x-r);x1=Math.max(x1,x+r);z0=Math.min(z0,z-r);z1=Math.max(z1,z+r);y0=Math.min(y0,y);y1=Math.max(y1,y+h)}
  if(plan.unten!==undefined)y0=Math.min(y0,plan.unten+1.2);if(plan.schacht)y0=Math.min(y0,-3.6);
  const s=this.saum=plan.saum??1.9;/* so weit neben den Gaengen kann der Fels noch ausgehoehlt sein */this.box=[x0-s,x1+s,y0-1.2,y1+s,z0-s,z1+s];
  const[a,b,,,c,d]=this.box;
  this.nx=Math.ceil((b-a)/RAS)+1;this.nz=Math.ceil((d-c)/RAS)+1;
  this.B=new Float32Array(this.nx*this.nz).fill(N[plan.aus][2]);this.D=new Float32Array(this.nx*this.nz).fill(-2);
  this.zapfen=[];
  // Ausgang: Mitte und Richtung hinein; ein: hier steht man nach dem Eintreten
  const e=N[plan.aus],n=N[plan.kanten.find(k=>k.includes(plan.aus)&&!k.includes('ende')).find(k=>k!==plan.aus)],l=Math.hypot(n[0]-e[0],n[1]-e[1]),rx=(n[0]-e[0])/l,rz=(n[1]-e[1])/l;
  this.aus={x:this.mx+e[0],z:this.mz+e[1],rx,rz};
  const ab=plan.einAb??2.6;this.ein={x:this.aus.x+rx*ab,z:this.aus.z+rz*ab,yaw:Math.atan2(-rx,-rz)};
  // Wasserspiegel in Metern (Welt): danach richtet sich, wo man schwimmt
  this.pegel=plan.lampen?this.my+plan.teich.spiegel:0}

 // ---- Abstandsfeld (relativ zur Mitte): kleiner 0 ist Luft ----
 // sicher nur Fels, auf jeder Hoehe
 leer(x,z){
  for(const e of this.E){const ex=x-e.x,ez=z-e.z,t=kl((ex*e.dx+ez*e.dz)/e.l2,0,1);if(Math.hypot(ex-e.dx*t,ez-e.dz*t)<e.r+e.dr*t+this.saum)return false}
  return true}
 grund(x,z){
  let s=0,w=0,m=9;
  for(const e of this.E){
   const ex=x-e.x,ez=z-e.z,t=kl((ex*e.dx+ez*e.dz)/e.l2,0,1),d=Math.hypot(ex-e.dx*t,ez-e.dz*t)/(e.r+e.dr*t),g=1/(.04+d*d)**2;
   s+=g*(e.y+e.dy*t);w+=g;if(d<m)m=d}
  const P=this.plan;let k=1;
  for(const[fx,fz]of P.feuer)k=Math.min(k,P.lampen?sm(.3,1.1,Math.hypot(x-fx,z-fz)):sm(.7,2.2,Math.hypot(x-fx,z-fz)));
  let y=s/w+k*(.30*rausch(x*.45,3,z*.45)+.10*rausch(x*1.7,7,z*1.7))+.40*sm(.62,1.15,m);
  // Mulde, in der der Baer liegt
  const[lx,lz,lr,lt]=P.lager,l=Math.hypot(x-lx,z-lz)/lr;
  if(l<1.4)y-=lt*sm(1.35,.25,l)-.10*sm(1.4,1.1,l)*sm(.8,1.1,l);
  // Spalten: steile Waende, an beiden Enden eine Rampe nach oben; ein Felsruecken fuehrt hinueber
  if(P.kluefte)for(const[ax,az,bx,bz,hb,ti,lauf]of P.kluefte){
   const d=strecke(x,z,ax,az,bx,bz)+.7*rausch(x*.5,21,z*.5);if(d>hb+.5)continue;
   const L=Math.hypot(bx-ax,bz-az),t=((x-ax)*(bx-ax)+(z-az)*(bz-az))/L;let g=9;for(const q of P.grat)g=Math.min(g,strecke(x,z,...q)-q[4]+.24*rausch(x*1.1,4,z*1.1));
   y-=ti*sm(hb+.45,hb-.35,d)*sm(L+.5,L-lauf,t)*sm(-.5,lauf,t)*sm(-.05,.5,g)}
  // der Schacht hinab in die Tiefe
  if(P.schacht){const[sx,sz,sr,st]=P.schacht,d=Math.hypot(x-sx,z-sz)+.16*rausch(x*1.4,8,z*1.4);if(d<sr+.6)y-=st*sm(sr+.16,sr-.22,d)-.12*sm(sr+.6,sr+.2,d)}
  // Teich: das Ufer steigt sanft an, darunter ein Becken
  const T=P.teich,q=Math.hypot(x-T.x,(z-T.z)*1.12)+1.15*rausch(x*.42,11,z*.42)+.4*rausch(x*1.3,17,z*1.3);
  if(q<T.r+2.4){const u=q-T.r,ufer=T.spiegel+(u>0?u*.17:-T.tief*sm(0,T.r*.62,-u))+.03*rausch(x*2.1,5,z*2.1);y+=(ufer-y)*sm(T.r+2.4,T.r+.5,q)}
  return y}
 fels(x,y,z){
  let m=9,rm=2,kern=9;
  for(const e of this.E){
   const ex=x-e.x,ez=z-e.z,t=kl((ex*e.dx+ez*e.dz)/e.l2,0,1),r=e.r+e.dr*t,q=Math.hypot(ex-e.dx*t,ez-e.dz*t);
   if(q>r+3.6)continue;
   const h=e.h+e.dh*t,hoch=y-e.y-e.dy*t,u=q/r;let v=hoch/h;if(v<0)v*=.3;
   const d=(Math.sqrt(u*u+v*v)-1)*Math.min(r,h),k=kl(.5+.5*(m-d)/1.3,0,1);
   if(d<m)rm=r;
   m=m+(d-m)*k-1.3*k*(1-k);
   // Durchgang, den kein Rauschen verengt
   const c=Math.max(q-Math.min(r*.72,1.2),hoch-Math.min(h*.9,2.3),(this.plan.kluefte?-7:-1.5)-hoch);if(c<kern)kern=c}
  // Schacht: ein Rohr nach unten durch den Fels
  if(this.plan.schacht){const[sx,sz,sr,st]=this.plan.schacht,c=Math.max(Math.hypot(x-sx,z-sz)-sr-.12,y+.6,-st-2.2-y);if(c<kern)kern=c}
  if(m>2.2&&kern>1)return m;
  if(m>-2.4){
   let s=kl(rm/5,.42,1);
   for(const[gx,gz,gr,gk]of this.plan.glatt)s*=1-gk*sm(gr+1.5,gr-1,Math.hypot(x-gx,z-gz));
   m-=s*(1.5*rausch(x*.33+9,y*.42,z*.33)+.62*rausch(x*.95,y*1.25+5,z*.95)+.16*Math.sin(y*3.1+x*.35+4*rausch(x*.2,y*.2,z*.2)))+.16*Math.min(1,s*2)*rausch(x*2.6,y*2.9,z*2.6)}
  m=smin(m,kern,.35);
  // Saeulen werden an Boden und Decke breiter, Bloecke liegen halb im Boden
  for(const[sx,sz,sr]of this.plan.saeulen){const d=Math.hypot(x-sx,z-sz);if(d<2.2){const u=this.plan.lampen||this.plan.zu?y-this.unter(sx,sz):y+1.6,b=sr+.34*Math.exp(-Math.max(0,u)*1.6)+.10*Math.sin(u*2.3+sx)+.22*rausch(x*1.1,y*.9,z*1.1)+.5*sm(3.6,6.6,u);m=-smin(-m,d-b,.35)}}
  for(const[bx,bz,br,bh]of this.plan.brocken){const dx=x-bx,dz=z-bz;if(Math.abs(dx)<br+1&&Math.abs(dz)<br+1){const g=this.unter(bx,bz),d=(Math.sqrt((dx*dx+dz*dz)/(br*br)+((y-g)/bh)**2)-1)*Math.min(br,bh)+.30*rausch(x*1.3+bx,y*1.6,z*1.3);m=-smin(-m,d,.12)}}
  return m}
 // ruhige Wand an dieser Stelle, 0..1
 glatt(x,z){let k=0;for(const[gx,gz,gr]of this.plan.glatt)k=Math.max(k,sm(gr+1.5,gr-1,Math.hypot(x-gx,z-gz)));return k}
 // Bodenhoehe unter einem Block, einmal gerechnet
 unter(x,z){const k=x+'|'+z;return(this._u??=new Map).get(k)??(this._u.set(k,this.grund(x,z)),this._u.get(k))}
 feld(x,y,z,b){return Math.max(this.fels(x,y,z),b-y)}

 // ---- Raster: Boden und Wandabstand; danach die Tropfsteine, die im Weg stehen ----
 *raster(){
  const[a,,,,c]=this.box,{nx,nz,B,D}=this;
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
   const x=a+i*RAS,z=c+j*RAS;
   if(this.leer(x,z))continue;
   const h=this.grund(x,z),o=j*nx+i;
   B[o]=h;D[o]=-Math.max(this.fels(x,h+.4,z),this.fels(x,h+1,z),this.fels(x,h+1.65,z));
   if(i%16===0)yield}
  // ausserhalb faellt der Wandabstand weiter, damit schieb() eine Richtung hat
  yield*this.tropfsteine();
  this.genau=true}
 // Decke ueber einem Punkt (relativ), gemessen am Feld
 deckeBei(x,z,von){let y=von+1.2;while(y<von+12&&this.fels(x,y,z)<0)y+=.2;let u=y-.2;for(let i=0;i<5;i++){const k=(u+y)/2;if(this.fels(x,k,z)<0)u=k;else y=k}return y}
 *tropfsteine(){
  const P=this.plan,R=zufall(7741),L=this.zapfen=[],frei=(x,z)=>this.wand(x+this.mx,z+this.mz);
  const imWeg=(x,z,r)=>this.E.some(e=>strecke(x,z,e.x,e.z,e.x+e.dx,e.z+e.dz)<Math.min(1.5,.62*(e.r+e.dr*.5))+r)||P.feuer.some(f=>Math.hypot(x-f[0],z-f[1])<2.4+r)||Math.hypot(x-P.lager[0],z-P.lager[1])<P.lager[2]+.9+r||P.sicht.some(s=>strecke(x,z,...s)<1.1+r);
  for(const[zx,zz,zr,n,g]of P.zonen)for(let i=0,v=0;i<n&&v<n*9;v++){
   if(v%6===5)yield;
   const w=R()*6.283,q=Math.sqrt(R())*zr,x=zx+Math.cos(w)*q,z=zz+Math.sin(w)*q,d=frei(x,z),a=R(),b=R(),c=R(),e=R();
   if(d<.12||L.some(t=>Math.hypot(t.x-x,t.z-z)<.55))continue;
   const u=this.grund(x,z),o=this.deckeBei(x,z,u),H=o-u;
   const nass=Math.hypot(x-P.teich.x,z-P.teich.z)<P.teich.r+.3;
   i++;
   // von der Decke; ueber begehbarem Boden bleibt Platz fuer einen Kopf
   let l=(.16+.84*a*a)*Math.min(1.9*g,H*.34);
   if(d>.2)l=Math.min(l,H-2.35);
   const r=(.05+.10*b)*(.7+.5*g)*(.6+.6*Math.min(1,l));
   // vom Boden, manchmal beide verwachsen
   const steh=c<.42&&!imWeg(x,z,.35)&&!nass,ganz=steh&&H<3.9&&e<.45;
   const rs=(.12+.16*b)*(.8+.3*g),hs=ganz?H:(.22+.9*e)*g*Math.min(1,H/3.2);
   if(!ganz&&l>.12)L.push({x,z,y:o,l,r,art:0,s:R()*99});
   if(steh){L.push({x,z,y:u,l:hs,r:rs,art:ganz?2:1,s:R()*99});this.sperre(x,z,rs*(ganz?1.05:1.2))}
   else R()}
  // Geroell am Fuss der Waende, Steinkreise um die Feuerstellen
  const viel=P.geroell||150;for(let i=0,v=0;i<viel&&v<viel*16;v++){
   if(v%24===23)yield;
   const e=this.E[Math.floor(R()*this.E.length)],t=R(),w=R()*6.283,q=(.72+.4*R())*(e.r+e.dr*t),x=e.x+e.dx*t+Math.cos(w)*q,z=e.z+e.dz*t+Math.sin(w)*q,d=frei(x,z),r=.03+.17*R()**2.6;
   if(d<.08||d>.95||Math.hypot(x-P.teich.x,z-P.teich.z)<P.teich.r&&R()<.7)continue;
   i++;L.push({x,z,y:this.grund(x,z),l:r,r,art:3,s:R()*99});if(r>.15&&e.r>3)this.sperre(x,z,r*.7)}
  for(const[x,z,r,s]of P.steine||[]){L.push({x,z,y:this.grund(x,z),l:r,r,art:3,s,sockel:1});this.sperre(x,z,r*.9)}
  if(P.schacht)this.sperre(P.schacht[0],P.schacht[1],P.schacht[2]+.05);
  for(const[x,z]of P.feuer){
   if(P.lampen){L.push({x,z,y:this.grund(x,z),l:.34,r:.34,art:3,s:x+z,sockel:1});this.sperre(x,z,.30);continue}
   const n=9;for(let i=0;i<n;i++){const w=(i+.3*R())/n*6.283,r=.11+.06*R(),q=.50+.05*R(),X=x+Math.cos(w)*q,Z=z+Math.sin(w)*q;L.push({x:X,z:Z,y:this.grund(X,Z),l:r,r,art:3,s:R()*99})}
   this.sperre(x,z,.5)}}
 // ein Hindernis mit Halbmesser r in den Wandabstand eintragen
 sperre(x,z,r){
  const[a,,,,c]=this.box,n=Math.ceil((r+1.6)/RAS),i0=Math.round((x-a)/RAS),j0=Math.round((z-c)/RAS);
  for(let j=Math.max(0,j0-n);j<=Math.min(this.nz-1,j0+n);j++)for(let i=Math.max(0,i0-n);i<=Math.min(this.nx-1,i0+n);i++){
   const o=j*this.nx+i,d=Math.hypot(a+i*RAS-x,c+j*RAS-z)-r;if(d<this.D[o])this.D[o]=d}}

 // ---- Weltkoordinaten ----
 hol(A,x,z,fern){
  const u=(x-this.mx-this.box[0])/RAS,v=(z-this.mz-this.box[4])/RAS;
  if(!(u>=0&&v>=0&&u<this.nx-1&&v<this.nz-1))return fern;
  const i=u|0,j=v|0,a=u-i,b=v-j,o=j*this.nx+i;
  return(A[o]*(1-a)+A[o+1]*a)*(1-b)+(A[o+this.nx]*(1-a)+A[o+this.nx+1]*a)*b}
 boden(x,z){return this.my+this.hol(this.B,x,z,this.plan.knoten[this.plan.aus][2])}
 // Abstand zur Wand in Metern, kleiner 0 im Fels
 wand(x,z){return this.hol(this.D,x,z,-3)}
 // schiebt einen Koerper mit Radius r aus der Wand. Tief im Fels, wo das Raster keine Richtung kennt, zum naechsten Gang
 schieb(p,r=.35){
  for(let i=0;i<8;i++){
   const d=this.wand(p.x,p.z)-r;if(d>=0)break;
   const e=.3;let gx=this.wand(p.x+e,p.z)-this.wand(p.x-e,p.z),gz=this.wand(p.x,p.z+e)-this.wand(p.x,p.z-e),l=Math.hypot(gx,gz);
   if(l<1e-4||d<-1.6){const q=this.gang(p.x,p.z);gx=q.x-p.x;gz=q.z-p.z;l=Math.hypot(gx,gz)||1}
   const k=Math.min(-d*1.05+.002,.6)/l;p.x+=gx*k;p.z+=gz*k}
  return p}
 // naechster Punkt auf der Mittellinie der Gaenge (Welt)
 gang(x,z){let b=null,bd=1e9;for(const e of this.E){const ex=x-this.mx-e.x,ez=z-this.mz-e.z,t=kl((ex*e.dx+ez*e.dz)/e.l2,0,1),d=Math.hypot(ex-e.dx*t,ez-e.dz*t);if(d<bd){bd=d;b={x:this.mx+e.x+e.dx*t,z:this.mz+e.z+e.dz*t}}}return b}
 // kommt ein Koerper mit Radius r geradeaus von a nach b?
 frei(a,b,r=.35){const dx=b.x-a.x,dz=b.z-a.z,n=Math.ceil(Math.hypot(dx,dz)/.3);for(let i=1;i<n;i++)if(this.wand(a.x+dx*i/n,a.z+dz*i/n)<r)return false;return true}
 // naechster Punkt auf dem Weg von a nach b; eng: auch durch den Durchschlupf. null, wenn es keinen Weg gibt
 weg(a,b,r=.35,eng=true){
  if(this.frei(a,b,r))return b;
  const N=this.plan.knoten,K=Object.keys(N),O=k=>({x:this.mx+N[k][0],z:this.mz+N[k][1]});
  const nah=p=>{let g=null,gd=1e9;for(const k of K){const q=O(k),d=Math.hypot(q.x-p.x,q.z-p.z)+(this.frei(p,q,r)?0:60);if(d<gd){gd=d;g=k}}return g};
  const s=nah(a),z=nah(b),von={[z]:z},L=[z];
  for(const k of L)for(const e of this.E){if(e.eng&&!eng)continue;const q=e.a===k?e.b:e.b===k?e.a:null;if(q&&!(q in von)){von[q]=k;L.push(q)}}
  if(!(s in von))return null;
  // so weit vorn auf dem Weg, wie man sehen kann
  let k=s,bild=O(s);
  while(k!==z){
   k=von[k];const q=O(k);
   if(!this.frei(a,q,r)){
    // der naechste Knoten liegt um die Ecke: auf der Mittellinie dorthin ein Stueck weiter
    const dx=q.x-bild.x,dz=q.z-bild.z,l=Math.hypot(dx,dz),t=kl(((a.x-bild.x)*dx+(a.z-bild.z)*dz)/l/l,0,1);
    if(Math.hypot(bild.x+dx*t-a.x,bild.z+dz*t-a.z)<1.3){const w=Math.min(1,t+1.8/l);bild={x:bild.x+dx*w,z:bild.z+dz*w}}
    break}
   bild=q}
  // im selben Raum wie das Ziel, nur etwas im Weg: am Knoten vorbei gerade darauf zu
  const e=O(z);return k===z&&bild.x===e.x&&bild.z===e.z&&(s===z||Math.hypot(e.x-a.x,e.z-a.z)<1.3)&&Math.hypot(e.x-a.x,e.z-a.z)<this.plan.knoten[z][3]?b:bild}
 // in welchem Raum: Name des naechsten Knotens
 raumBei(x,z){let g=null,gd=1e9;for(const[k,n]of Object.entries(this.plan.knoten)){const d=Math.hypot(this.mx+n[0]-x,this.mz+n[1]-z)/n[3];if(d<gd){gd=d;g=k}}return g}}
