// Orte im Tal: Fluss, tiefe Stellen, Lager der Staemme, Hoehle, Furt. Ohne three.js, laeuft auch in node
import {WEIT,SITZ,SITZE} from './modus.js';import {TAFEL,FREMDE} from './stammtafel.js';
export const fluss=z=>70*Math.sin(z/310)+38*Math.sin(z/137+1.1)-40;
// Tiefe Stellen im Fluss: [z, Laenge, Vertiefung]
export const BECKEN=[[62,24,3.1],[196,26,3.3],[-306,28,3.4],[-486,26,3.2],[-806,28,3.2],[722,28,3.3]];
export const SEE=[-215,470];
export const imSee=(x,z)=>Math.hypot((x-SEE[0])/1.25,z-SEE[1])<165;
const N=1024;
const sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};

// Rand der begehbaren Welt
export const RAND=880;
// tor: Richtung, in die das Lager offen ist (0 = Sueden, +z). r0/r1: ganz eben / wie vorher.
// kahl: Trampelflaeche. frei: keine Baeume und Felsen. weit: Umkreis, der als Lager zaehlt.
const geo=s=>TAFEL[s===SITZ?'clan':s];// die Stammtafel ist auf einem Sitz schon getauscht
const ALLE=[
 {id:'raben',stamm:'raben',x:-242,z:-170,r0:15,r1:38,kahl:[10,17],frei:24,weit:24,tor:.95},
 {id:'baeren',stamm:'baeren',x:376,z:-158,r0:14,r1:24,kahl:[10,17],frei:24,weit:24,tor:-1.05},
 {id:'otter',stamm:'otter',x:34,z:562,r0:14,r1:24,kahl:[10,17],frei:24,weit:24,tor:-1.45},
 {id:'hoehle',stamm:null,x:455,z:-15,r0:0,r1:0,kahl:[4,11],frei:15,weit:20,tor:-1.18},
 // Staemme ausserhalb des Tals (fern): das Gelaende dort rechnet land.js, geebnet wird auf die Hoehe aus der Stammtafel
 ...FREMDE.filter(s=>geo(s).gegend).map(s=>({id:s,stamm:s,fern:1,x:geo(s).ort[0],z:geo(s).ort[1],h:geo(s).hoehe,r0:15,r1:36,kahl:[10,17],frei:24,weit:24,tor:geo(s).tor}))];
export const FERNLAGER=ALLE.filter(p=>p.fern);
// Hier kann der Clan eines Spielers wohnen: Felsen bleiben so weit weg, wie das groesste Lager reicht
const SITZORTE=WEIT?ALLE.filter(p=>SITZE.includes(p.id)):[];
export const felsfrei=(x,z)=>SITZORTE.some(p=>Math.abs(x-p.x)<50&&Math.hypot(x-p.x,z-p.z)<50);
// Das eigene Lager. Das Gelaende (ALLE) ist in jedem Browser dasselbe, nur wer wo wohnt, wechselt mit dem Sitz.
// Das Tor des Clans zeigt immer nach Sueden, land.js und ebne kennen weiter die alte Richtung
const TALPLATZ={x:75.64,z:70,frei:0,weit:24,tor:0},HIER=SITZ&&ALLE.find(p=>p.id===SITZ);
export const EIGEN=HIER?{id:'clan',stamm:'clan',x:HIER.x,z:HIER.z,get h(){return HIER.h},frei:0,weit:24,tor:0,fern:HIER.fern}:{id:'clan',stamm:'clan',...TALPLATZ};
// Alle fremden Plaetze
export const PLAETZE=SITZ?ALLE.map(p=>p===HIER?{id:SITZ,stamm:SITZ,...TALPLATZ}:p):ALLE;
// Eingang der Hoehle: Fusspunkt der Wand, Richtung in den Berg
export const PORTAL={x:455,z:-15,rx:.924,rz:-.383};
// Alte Lagerplaetze, die ein Stamm einnehmen kann (gebiet.js): id, x, z, Richtung des Tors. Eben, trocken, ohne Baeume und ueber dem Hochwasser.
// SIEDELN liegt im Tal, SIEDELN_WEIT nur im Weiten Land
export const SIEDELN=[['seewiese',-258,162,1.2],['westhang',-538,-20,1.5],['suedau',-314,778,2.6],['ostwiese',568,386,-1.9],['nordgrund',456,-706,-.6]];
export const SIEDELN_WEIT=[['sonnental',698,796,-2.4],['altwasser',-772,1454,2.7],['windhoehe',-1192,138,1.5],['birkengrund',-282,-926,.2],['adlerstein',1342,-212,-1.6],['lachswehr',1020,1244,-2.4],['graurand',-1528,-436,1.3],['mammutfeld',-156,-1612,0]];
// zertretener Boden dort, 0 bis 1
export const zertreten=(L,x,z)=>{for(let i=0;i<L.length;i++){const p=L[i],u=x-p[1];if(u>40||u<-40)continue;const v=z-p[2];if(v>40||v<-40)continue;const tor=p[3],d=Math.hypot(u,v),w=welle(x,z)*1.8,l=u*Math.sin(tor)+v*Math.cos(tor),q=Math.abs(u*Math.cos(tor)-v*Math.sin(tor)+2.2*Math.sin(l*.13));return Math.max(1-sm(9.5,15.5,d+w),l>0?(1-sm(.9,2.8,q))*(1-sm(20,36,l))*.7:0)}return 0};
// Inseln: id, x, z, Halbmesser, Hoehe, Wald 0..1, Fels 0..1. 'nest' liegt im Talsee, die anderen im grossen See des Weiten Landes (inseln.js)
export const INSELN=[['nest',-262,446,13,2.3,.9,0],['kreis',-270,1400,34,5.5,.30,.2],['vogel',70,1400,20,7,0,1],['feuer',330,1440,26,3.8,.25,.9],['treib',4,1600,23,1.8,0,.1],['beeren',450,1300,31,4.6,.95,.2]];
// Hoehe einer Insel an einem Ort: oben gewoelbt, flacher Strand, unter Wasser sanft hinab. In IT steht, wie weit aussen (0 Mitte, 1 Ufer)
export let IT=9;
export function inselH(q,x,z){const u=x-q[1],v=z-q[2],r=q[3];if(Math.abs(u)>r*3||Math.abs(v)>r*3)return-99;const d=Math.hypot(u,v),a=Math.atan2(u,v),t=IT=d/r*(1+.15*Math.sin(a*2+q[1])+.09*Math.sin(a*5+q[2]))+(Math.sin(x*.41+z*.23)*.5+Math.sin(z*.57-x*.19+1.7)*.35)*.045;
 return t<1?.30+q[4]*Math.pow(1-t*t,1.25)*(1+.34*Math.sin(u*2.3/r+q[1])*Math.cos(v*2.9/r+q[2])+.12*q[6]*Math.sin(u*.63)*Math.sin(v*.71+1))+(.10*Math.sin(x*.9+z*.7)+.08*Math.sin(z*1.3-x*.5))*(1-t):.30-(t-1)*r*.21}
// Der Talsee laeuft hier in den Fluss ab: von, bis, halbe Breite, Tiefe wie an der Furt
export const ABFLUSS={ax:-52,az:473,bx:fluss(485)-4,bz:486,b:4.4,tief:.44};
export const abfluss=(x,z)=>{const A=ABFLUSS,X=A.bx-A.ax,Z=A.bz-A.az,t=Math.min(1,Math.max(0,((x-A.ax)*X+(z-A.az)*Z)/(X*X+Z*Z)));return Math.hypot(x-A.ax-t*X+1.6*Math.sin(t*5),z-A.az-t*Z+1.9*Math.sin(t*6.5))};
// Kiesbank quer durch den Fluss
export const FURT={x:-69,z:-142,tief:.45,lx:17,lz:5.5};

// vertieft das Hoehenfeld (1024 x 1024, 2 m), bevor es zur Textur wird
export function vertiefe(H){for(const[zc,l,k]of BECKEN)for(let j=0;j<N;j++){const z=(j-511.5)*2,g=Math.exp(-(((z-zc)/l)**2));if(g<.02)continue;const x0=fluss(z);for(let x=x0-34;x<=x0+34;x+=2){const i=Math.round(x/2+511.5),q=j*N+i,h=H[q];if(h<-.75)H[q]=-.75+(h+.75)*(1+k*g)}}}

// Hoehe zwischen den Rasterpunkten der inneren Karte
export function hoeheIn(H,x,z){
 const u=Math.max(0,Math.min(1022.99,x/2+511.5)),v=Math.max(0,Math.min(1022.99,z/2+511.5)),i=u|0,j=v|0,a=u-i,b=v-j,k=j*N+i;
 return(H[k]*(1-a)+H[k+1]*a)*(1-b)+(H[k+N]*(1-a)+H[k+N+1]*a)*b}
// ruft f(Index, x, z, Abstand) fuer alle Rasterpunkte im Kreis
function kreis(cx,cz,r,f){
 const i0=Math.max(0,Math.ceil((cx-r)/2+511.5)),i1=Math.min(N-1,Math.floor((cx+r)/2+511.5));
 const j0=Math.max(0,Math.ceil((cz-r)/2+511.5)),j1=Math.min(N-1,Math.floor((cz+r)/2+511.5));
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=(i-511.5)*2,z=(j-511.5)*2,d=Math.hypot(x-cx,z-cz);if(d<=r)f(j*N+i,x,z,d)}}
// sanftes Rauschen, damit Raender nicht wie mit dem Zirkel gezogen aussehen
const welle=(x,z)=>Math.sin(x*.41+z*.23)*.5+Math.sin(z*.57-x*.19+1.7)*.35+Math.sin(x*.93+z*.71+.6)*.15;

// ebnet die Lagerplaetze und hebt die Furt. H: Hoehen, MI: Masken (Wald, Pfad, Kies, Verschattung)
export function ebne(H,MI,plaetze=ALLE){
 for(const p of plaetze){if(p.fern)continue;
  if(p.r1){
   const L=[];
   kreis(p.x,p.z,15,o=>L.push(H[o]));
   L.sort((a,b)=>a-b);
   p.h=L[L.length>>1];
   kreis(p.x,p.z,p.r1,(o,x,z,d)=>{H[o]+=(p.h-H[o])*(1-sm(p.r0,p.r1,d))});
  }else p.h=hoeheIn(H,p.x,p.z);
  // Trampelflaeche, dazu ein Stueck Weg vor dem Tor
  const tx=Math.sin(p.tor),tz=Math.cos(p.tor);
  if(MI)kreis(p.x,p.z,44,(o,x,z,d)=>{
   const w=welle(x,z)*1.8,l=(x-p.x)*tx+(z-p.z)*tz,q=Math.abs((x-p.x)*tz-(z-p.z)*tx+2.2*Math.sin(l*.13));
   const weg=l>0?(1-sm(1.1,3.4,q))*(1-sm(26,42,l)):0,k=Math.max(1-sm(p.kahl[0],p.kahl[1],d+w),weg*.85);
   MI[o*4+1]=Math.max(MI[o*4+1],255*k);
   if(p.stamm)MI[o*4]*=sm(17,30,d+w)});
 }
 if(MI)for(const s of WEIT?[...SIEDELN,...SIEDELN_WEIT.filter(q=>Math.max(Math.abs(q[1]),Math.abs(q[2]))<900)]:SIEDELN)kreis(s[1],s[2],38,(o,x,z)=>{const k=zertreten([s],x,z);MI[o*4+1]=Math.max(MI[o*4+1],255*k);MI[o*4]*=1-.9*k});
 // Kerbe im Hang: der Hoehleneingang fuehrt ein Stueck in den Berg
 const E=PORTAL,he=hoeheIn(H,E.x,E.z);
 kreis(E.x,E.z,9,(o,x,z)=>{
  const l=(x-E.x)*E.rx+(z-E.z)*E.rz,q=Math.abs((z-E.z)*E.rx-(x-E.x)*E.rz);
  H[o]+=(he-H[o])*(1-sm(2.9,4.9,q))*(1-sm(5.2,7.4,l))*sm(-4,-1,l)});
 {const A=ABFLUSS;kreis((A.ax+A.bx)/2,(A.az+A.bz)/2,46,(o,x,z)=>{const d=abfluss(x,z),s=-A.tief+Math.max(0,d-A.b)*.36+.05*welle(x*1.7,z*1.7);if(d<17&&H[o]>s){H[o]=s;if(MI&&s<1.5){MI[o*4+2]=Math.max(MI[o*4+2],240*(1-sm(.9,1.5,s)));MI[o*4]*=sm(.8,1.6,s)}}})}
 {const q=INSELN[0];kreis(q[1],q[2],q[3]*3,(o,x,z)=>{const h=inselH(q,x,z);if(h>H[o]){H[o]=h;if(MI){MI[o*4+2]=240*(1-sm(.6,1.1,h));MI[o*4+1]=0;MI[o*4]=255*q[5]*sm(1.1,1.7,h)}}})}
 const F=FURT;
 kreis(F.x,F.z,F.lx+8,(o,x,z)=>{
  // die Bank liegt leicht schraeg und ist unterschiedlich breit
  const dz=z-F.z-(x-F.x)*.16+1.4*Math.sin(x*.29),b=F.lz+1.3*Math.sin(x*.41+2);
  const k=(1-sm(b-2.2,b+4.2,Math.abs(dz)))*(1-sm(F.lx-4,F.lx+4,Math.abs(x-F.x)));
  const soll=-F.tief+.09*welle(x*1.7,z*1.7);
  if(k>0&&H[o]<soll)H[o]+=(soll-H[o])*k;
  if(MI&&k>.3)MI[o*4+2]=Math.max(MI[o*4+2],235*k)});
}
// naechster Platz, sein Abstand steht in `d`
export function naechster(x,z,plaetze=ALLE){
 let b=null,d=1e9;
 for(const p of plaetze){const e=Math.hypot(x-p.x,z-p.z);if(e<d){d=e;b=p}}
 return{p:b,d}}
// steht hier ein Lagerplatz, der frei bleiben muss?
export const belegt=(x,z,rand=0)=>ALLE.some(p=>p.stamm&&Math.hypot(x-p.x,z-p.z)<p.frei+rand);
