// Auf Leitern: Aus dem Fortschritt k (0 unten, 1 angekommen) folgen Ort, Neigung und alle vier Griffe. Haende und Fuesse liegen auf wirklichen Sprossen und wechseln sich
// ueber Kreuz ab; oben schwingt man sich ueber die Pfahlspitzen (wand) oder tritt auf den Boden der Plattform. Reine Rechnung ohne three.js.
//
// Raum der Leiter: e waagrecht vom Fuss zur Wand hin, y hoch, q senkrecht vor den Sprossen (zum Kletternden). Raum der Figur: x links, y hoch, z nach vorn, um neig nach vorn gekippt.
const kl=(x,a,b)=>Math.min(b,Math.max(a,x)),mi=(a,b,t)=>a+(b-a)*t,ss=(x,a,b)=>{const t=kl((x-a)/(b-a),0,1);return t*t*(3-2*t)},PI=Math.PI;
// lehn Neigung zur Wand, s Abstand der Sprossen, d0 erste Sprosse (beides entlang der Leiter), sp letzte Sprosse, n hoechster Griff (ueber sp: am Holm), h halber Griffabstand, holm halbe Breite,
// tief Fuss unter dem Boden, vor Sprossen vor den Holmen, c Abstand der Figur, phi Doppelschritte bis oben, K Anteil des Steigens, ende [e,y] wo man zum Stehen kommt
export const LEITERN={
 sturm:{lehn:Math.atan2(1.08,2.62),s:.335,d0:.28,sp:8,n:8,h:.15,holm:.23,tief:.05,vor:.035,c:.36,phi:3,K:.72,wand:1,ende:[2.18,0]},
 turm:{lehn:Math.atan2(.96,4.28),s:.4061,d0:.2437,sp:9,n:10,h:.17,holm:.25,tief:.10,vor:0,c:.36,phi:4,K:.80,ende:[1.70,3.55]},
 torhaus:{lehn:Math.atan2(.88,3.16),s:.4152,d0:.2284,sp:6,n:7,h:.17,holm:.27,tief:.15,vor:0,c:.36,phi:2.5,K:.74,ende:[1.30,2.17]},
 ausguck:{lehn:-Math.atan2(.42,3.77),s:.3512,d0:.2107,sp:9,n:10,h:.15,holm:.23,tief:.04,vor:0,c:.32,phi:3.5,K:.78,ende:[-.30,2.95]}};
export const ARTEN_L=Object.keys(LEITERN);
const GIPFEL=2.32,SPITZE=[1.16,2.54];// so hoch sind die Fuesse der Figur, wenn sie ueber die Spitzen geht (die Beine sind dabei angezogen), und wo die Haende sich aufstuetzen
// Ort der Figur im Raum der Leiter: {e,y,neig,v} v: Anteil des Uebersteigens. ende: wo sie wirklich ankommt
export function lage(L,k,ende=L.ende){
 const sn=Math.sin(L.lehn),cs=Math.cos(L.lehn),an=f=>{const d=L.d0+2*L.s*f-.04;return[d*sn-L.c*cs,d*cs+L.c*sn-L.tief]};
 if(k<L.K){const u=k/L.K,[e,y]=an(u*L.phi),q=ss(u,0,.09);return{e:mi(-L.c-.06,e,q),y:y*q,neig:L.lehn*q,v:0,f:u*L.phi,q}}
 const v=kl((k-L.K)/(1-L.K),0,1),[e0,y0]=an(L.phi);
 if(L.wand)return{e:mi(e0,ende[0],Math.pow(v,1.3)),y:v<.38?mi(y0,GIPFEL,Math.sin(v/.38*PI/2)):mi(GIPFEL,ende[1],Math.pow((v-.38)/.62,1.7)),neig:v<.38?mi(L.lehn,.82,ss(v,0,.26)):mi(.82,0,ss(v,.40,.88)),v,f:L.phi,q:1};
 return{e:mi(e0,ende[0],ss(v,.10,1)),y:mi(y0,ende[1],ss(v,0,.62)),neig:L.lehn*(1-ss(v,.05,.7)),v,f:L.phi,q:1}}
// Griffe im Raum der Figur: {neig,L,R,fL,fR,vor,brust,lende,kopf}; L,R null: Hand frei
export function griffe(L,k){
 const o=lage(L,k),{f,v,neig}=o,sn=Math.sin(L.lehn),cs=Math.cos(L.lehn),sN=Math.sin(neig),cN=Math.cos(neig);
 // Punkt der Leiter (Laenge d, Abstand q davor) in den Raum der Figur
 const an=(x,d,q)=>{const e=d*sn-q*cs-o.e,y=d*cs+q*sn-L.tief-o.y;return[x,e*sN+y*cN,e*cN-y*sN]};
 const j=Math.floor(f+1e-6),t=f-j,m=Math.max(2,Math.round(1.72/L.s-1.1)),w1=ss(t,.05,.45),w2=ss(t,.55,.95);
 // eine Hand oder ein Fuss auf dem Weg von Sprosse a nach b, im Bogen davor
 const auf=(x,a,b,w,q,bogen)=>an(x,L.d0+L.s*mi(a,b,w),q+bogen*Math.sin(w*PI)*(b>a?1:0));
 const hand=(s,a,w)=>{const A=Math.min(L.n,a),B=Math.min(L.n,a+2),i=mi(A,B,w),x=mi(L.h,L.holm,ss(i,L.sp,L.sp+.6));return auf(s*x,A,B,w,L.vor+.015,.11)};
 let R=hand(-1,2*j+m,w1),H=hand(1,2*j+m+1,w2);
 const fuss=(s,a,w)=>{const p=auf(s*.115,a,a+2,w,L.vor+.10,.14);p[1]+=.02-.10*sN;return p};
 let fL=fuss(1,2*j,w1),fR=fuss(-1,2*j+1,w2);const mix=(a,b,w)=>a.map((x,i)=>mi(x,b[i],w)),zug=ss(f,L.phi-1.1,L.phi),dreh=.09*Math.cos((f-.25)*2*PI);
 let brust=[.05+.26*zug,dreh*(1-v),0],lende=[.05+.22*zug,dreh*.5*(1-v),0],kopf=[-.40+.10*zug,0,0],frei=0;
 if(o.q<1){// vom Boden an die Leiter
  fL=mix([.12,0,.02],fL,o.q);fR=mix([-.12,0,-.04],fR,o.q)}
 if(v>0){
  if(L.wand){// Haende auf die Pfahlspitzen, abdruecken, die Beine angezogen hinueber, federnd landen
   const hoch=[[.15,.54,-.08],[-.16,.58,-.04]],steh=[[.15,0,.16],[-.15,0,-.12]],[se,sy]=SPITZE,auf_=x=>[x,(se-o.e)*sN+(sy-o.y)*cN,(se-o.e)*cN-(sy-o.y)*sN];
   fL=mix(mix(fL,hoch[0],ss(v,.0,.24)),steh[0],ss(v,.55,.88));fR=mix(mix(fR,hoch[1],ss(v,.05,.29)),steh[1],ss(v,.62,.95));
   H=mix(H,auf_(.24),ss(v,.0,.12));R=mix(R,auf_(-.24),ss(v,.08,.20));frei=ss(v,.32,.56);
   const b=ss(v,.02,.24)*(1-ss(v,.42,.82));brust=[.10+.22*b,0,0];lende=[.14+.22*b,0,0];kopf=[mi(-.42,.05,ss(v,.35,.8)),0,0]}
  else{fL=mix(fL,[.12,0,.05],ss(v,.42,.80));fR=mix(fR,[-.12,0,-.03],ss(v,.10,.50));frei=ss(v,.35,.70);brust=[brust[0]*(1-ss(v,.2,.9)),0,0];lende=[lende[0]*(1-ss(v,.2,.9)),0,0];kopf=[mi(-.30,0,v),0,0]}
  const los=L.wand?[[.36,1.12,.34],[-.36,1.10,.32]]:[[.33,1.06,.24],[-.33,1.06,.24]];H=mix(H,los[0],frei);R=mix(R,los[1],frei)}
 return{neig,L:H,R,fL,fR,vor:.02*(1-v),brust,lende,kopf,frei,q:o.q}}
// Weltort: fuss {x,z,yaw} der Leiter mit Blick zur Wand, y0 Boden dort, y1 Boden am Ende; ziel {x,z}: wo er ankommt (Plattform), von {x,y,z}: woher er kommt
export function wohin(L,fuss,k,y0,y1,ziel=null,von=null){
 const s=Math.sin(fuss.yaw),c=Math.cos(fuss.yaw),o=lage(L,k,[ziel?(ziel.x-fuss.x)*s+(ziel.z-fuss.z)*c:L.ende[0],y1-y0]);let x=fuss.x+s*o.e,z=fuss.z+c*o.e;
 if(ziel&&o.v>0){const q=(ziel.x-fuss.x)*c-(ziel.z-fuss.z)*s,w=ss(o.v,.35,1);x+=c*q*w;z-=s*q*w}
 let y=y0+o.y;if(von&&o.q<1){x=mi(von.x,x,o.q);z=mi(von.z,z,o.q);y=mi(von.y,y0,o.q)+o.y}
 return{x,z,y,yaw:fuss.yaw,neig:o.neig,v:o.v}}
// Eine Figur (tier.js) an die Leiter art haengen, k wie oben. Den Ort setzt der Aufrufer; bis loslassen haengt ihre Waffe auf dem Ruecken (figuren.js)
export function haenge(t,art,k,V){
 const g=griffe(LEITERN[art],k),h=t.hand??={},f=t.fuss??={L:new V,R:new V},w=g.q<1?.2+.8*g.q:1;
 for(const s of['L','R'])(h[s]??=new V(s==='L'?.30:-.30,1,.22)).lerp(_ziel(V).set(...g[s]),w);
 f.L.set(...g.fL);f.R.set(...g.fR);t.sprosse={art,k};
 t.fussFrei=1;t.fussKipp=g.neig;t.vor=g.vor;t.ver=null;t.pol=null;t.sitzH=null;t.hocke=0;t.vers=0;t.spann=0;t.v=0;t.pose={brust:g.brust,lende:g.lende,kopf:g.kopf,becken:[0,0,0]};
 t.g.rotation.order='YXZ';t.g.rotation.x=g.neig;t.g.rotation.z=0;return g}
let ziel_=null;const _ziel=V=>ziel_??=new V;
export function loslassen(t){if(!t?.sprosse)return;t.sprosse=null;t.fussFrei=0;t.fussKipp=0;t.fuss=null;t.vor=0;t.pose={};t.hand={};t.g.rotation.x=0}
