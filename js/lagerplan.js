// Grundrisse der fremden Lager: Zelte, Sitze, Orte, Hindernisse. Reine Rechnung ohne three.js, laeuft auch in node
// Alle Punkte sind relativ zur Lagermitte (wie ORT in sippe.js): x Osten, z Sueden, yaw Blickrichtung (sin, cos)
import {PLAETZE} from './plaetze.js';import {TAFEL,FREMDE,artVon} from './stammtafel.js';
const G=Math.PI/180;
// Orte in L.orte: x,z,yaw; mit ax,az fuehrt der Weg dorthin (Sitz, Leiter); hoch: Standhoehe ueber dem Boden
export const RIVALEN=FREMDE;
// Drei Bauweisen; welche ein Stamm hat, sagt die Stammtafel (art), dazu gespiegelt und mit eigenen Zelten
// Zelte: [Winkel zum Tor in Grad, Abstand, Radius, Hoehe]; das erste gehoert dem Anfuehrer
const ZELTE={
 raben:[[180,10.6,2.45,4.7],[62,9.7,2.0,3.9],[101,10.2,2.1,4.1],[140,10.4,2.0,3.8],[-140,10.4,2.1,4.0],[-101,10.1,2.0,3.9]],
 baeren:[[172,9.6,3.05,3.9],[82,9.9,2.75,3.5],[128,9.9,2.65,3.3],[-134,9.8,2.75,3.5]],
 otter:[[168,9.8,2.55,3.7],[72,9.8,2.25,3.4],[120,9.9,2.3,3.3],[-144,9.9,2.25,3.4],[-98,9.8,2.3,3.5]]};
// Bauten am Rand: [Winkel, Abstand, Radius des Hindernisses]
const BAUTEN={
 raben:{totem:[24,9.2,.38],gestell:[-66,6.9,.8],trocken:[-88,5.6,.7],ausguck:[-34,12.6,1.45],pfahl0:[15,13.6,.22],pfahl1:[-13,13.8,.22],pfahl2:[121,12.9,.22],pfahl3:[-121,13.0,.22],holz:[152,6.2,.75]},
 baeren:{totem:[176,5.0,.42],gestell:[-86,6.3,.85],trocken:[52,7.4,.8],fell:[-60,9.2,.85],holz:[106,5.9,.8],knochen:[-104,9.6,.9]},
 otter:{totem:[-22,7.8,.38],gestell:[38,10.6,.7],trocken:[-46,10.8,.7],holz:[142,6.0,.75],netz:[14,14.2,.3]}};
// Siedlungen (gebiet.js): vier Zelte und wenig Bauten, im Stil ihres Stamms. Auch der Clan baut so
const KLEIN={
 raben:{totem:[24,9.2,.38],gestell:[-66,6.9,.8],trocken:[-88,5.6,.7],pfahl0:[15,13.6,.22],pfahl1:[-13,13.8,.22],holz:[104,6.4,.75]},
 baeren:{totem:[176,5.0,.42],gestell:[-86,6.3,.85],trocken:[52,7.4,.8],fell:[-60,9.2,.85],holz:[106,5.9,.8]},
 otter:{totem:[-22,7.8,.38],gestell:[38,10.6,.7],trocken:[-46,10.8,.7],holz:[142,6.0,.75]},
 clan:{totem:[20,8.6,.36],gestell:[-70,7.0,.8],trocken:[-98,6.2,.75],holz:[100,6.2,.75]}};
const KLEINZELT={raben:[ZELTE.raben[0],ZELTE.raben[1],ZELTE.raben[3],ZELTE.raben[4]],baeren:ZELTE.baeren,otter:ZELTE.otter.slice(0,4),clan:[[172,9.6,2.5,3.6],[70,9.7,2.3,3.3],[126,9.8,2.35,3.3],[-134,9.7,2.3,3.4]]};
const pol=(tor,w,r)=>[Math.sin(tor+w*G)*r,Math.cos(tor+w*G)*r];
const blick=(x,z,X,Z)=>Math.atan2(X-x,Z-z);
// o: {ort:{x,z,tor},stil} fuer eine Siedlung, sonst das Lager des Stamms id
export function lagerPlan(id,o={}){
 const ort=o.ort||PLAETZE.find(p=>p.id===id),stil=o.stil||id,bau=artVon(stil),B=TAFEL[stil]||{},sp=B.spiegel?-1:1,[zr,zh]=B.zelt||[1,1],tor=ort.tor,P=(w,r)=>pol(tor,w*sp,r),L={id,stil,x:ort.x,z:ort.z,tor,zelte:[],sitze:[],orte:{},bauten:{},kreise:[]};
 const kreis=(x,z,r)=>L.kreise.push([x,z,r]);
 // Zelte: mitte, r, ho, wand = Richtung der Oeffnung (cos, sin); x,z Platz vor der Oeffnung, tuer Punkt innen
 (o.ort?KLEINZELT[bau]:ZELTE[bau]).forEach(([w,d,r,ho],i)=>{r*=zr;ho*=zh;
  const[x,z]=P(w,d),l=Math.hypot(x,z),ex=-x/l,ez=-z/l;
  L.zelte.push({name:'zelt'+i,mitte:[x,z],r,ho,wand:Math.atan2(ez,ex),x:x+ex*(r+.45),z:z+ez*(r+.45),yaw:Math.atan2(-ex,-ez),tuer:[x+ex*r*.5,z+ez*r*.5],anfuehrer:i===0});
  kreis(x,z,r+.25)});
 // Feuer in der Mitte, drei Staemme mit je zwei Sitzen, dazwischen Felle am Boden
 L.feuer={x:0,z:0};kreis(0,0,.95);L.staemme=[];
 for(const w of[60,180,-60]){const[x,z]=P(w,2.55),q=Math.atan2(x,z),cx=Math.cos(q),cz=-Math.sin(q);
  L.staemme.push([x,z,Math.atan2(cz,cx)]);
  for(const s of[-1,1]){const px=x+cx*.5*s,pz=z+cz*.5*s,yaw=blick(px,pz,0,0);L.sitze.push({x:px,z:pz,yaw,h:.505,ax:px+Math.sin(yaw)*.52,az:pz+Math.cos(yaw)*.52})}
  kreis(x+cx*.7,z+cz*.7,.38);kreis(x-cx*.7,z-cz*.7,.38);kreis(x,z,.38)}// dicht an dicht, sonst fuehrt ein Weg mitten durch den Stamm
 L.felle=[];for(const w of[14,120,-120,-14]){const[x,z]=P(w,Math.abs(w)<20?3.1:2.9),yaw=blick(x,z,0,0);L.felle.push([x,z,yaw]);L.sitze.push({x,z,yaw,h:.27,boden:1,ax:x,az:z})}
 for(const[n,[w,d,r]]of Object.entries(o.ort?KLEIN[bau]:BAUTEN[bau])){const[x,z]=P(w,d);L.bauten[n]=[x,z,tor+w*sp*G];if(r)kreis(x,z,r)}
 // Orte zum Stehen und Arbeiten. Ausgerichtet auf das, was dort zu tun ist
 const O=L.orte,vor=(n,ziel,ab,seite=0)=>{const[x,z]=L.bauten[ziel],l=Math.hypot(x,z),ex=-x/l,ez=-z/l,X=x+ex*ab-ez*seite,Z=z+ez*ab+ex*seite;O[n]={x:X,z:Z,yaw:blick(X,Z,x,z)}};
 const ort_=(n,w,d,yaw)=>{const[x,z]=P(w,d);O[n]={x,z,yaw:yaw??tor+w*sp*G}};
 vor('totem','totem',1.15);vor('werk','gestell',bau==='otter'?.95:1.35);vor('trocken','trocken',bau==='otter'?.95:.56);vor('holz','holz',1.25);
 /* wie am Spannfell: erst davor anhalten, dann der letzte Schritt gerade heran */if(bau!=='otter'){const f=O.trocken,l=Math.hypot(f.x,f.z);f.ax=f.x-f.x/l*.65;f.az=f.z-f.z/l*.65}
 const c=L.zelte[0];O.anfuehrer={x:c.x+Math.sin(c.yaw+Math.PI)*.8,z:c.z+Math.cos(c.yaw+Math.PI)*.8,yaw:c.yaw+Math.PI};
 ort_('tor',0,14.5);ort_('wache0',11,12.4);ort_('wache1',-9,12.4);ort_('wache2',-170,13.6);
 ort_('kampf0',0,6.2,tor+Math.PI);ort_('kampf1',0,8.0,tor);
 ort_('spiel0',36,6.0,tor-2);ort_('spiel1',-30,5.6,tor+1.4);
 ort_('rund0',80,14.2);ort_('rund1',160,14.4);ort_('rund2',-155,14.4);ort_('rund3',-82,14.2);
 if(!o.ort&&bau==='raben'){
  vor('ausguck','ausguck',2.0);
  // oben auf dem Ausguck; hinauf geht es ueber die Leiter vor O.ausguck
  const[x,z,q]=L.bauten.ausguck;O.warte={x,z,yaw:q,hoch:3.5,ax:O.ausguck.x,az:O.ausguck.z}}
 if(!o.ort&&bau==='baeren'){
  vor('fell','fell',.49);{const f=O.fell,l=Math.hypot(f.x,f.z);f.ax=f.x-f.x/l*.7;f.az=f.z-f.z/l*.7}L.wall=[];for(const s of[-1,1]){for(let w=17;w<=57;w+=1.6){const[x,z]=P(w*s,14.1+.25*Math.sin(w));L.wall.push([x,z,tor+w*s*sp*G]);if(Math.round((w-17)/1.6)%3===0)kreis(x,z,.46)}}}
 alltag(L,P);
 return L}
// Plaetze fuer den Alltag, die sich aus dem Grundriss ergeben: neben den Zelten, am Herd, zum Reden und zum Spielen
export function alltag(L,P){
 const O=L.orte,da=[],
  // Abstand zum naechsten Hindernis und zu allen schon vergebenen Plaetzen
  luft=(x,z)=>Math.min(...L.kreise.map(k=>Math.hypot(k[0]-x,k[1]-z)-k[2]),...da.map(q=>Math.hypot(q.x-x,q.z-z)-.45)),
  belege=(n,x,z,yaw)=>{O[n]={x,z,yaw};da.push(O[n])},
  // der Platz mit der meisten Luft im Bogen w0..w1 zwischen den Abstaenden r0 und r1
  suche=(w0,w1,r0,r1)=>{let b=null,bd=-9;for(let w=w0;w<=w1;w+=6)for(let r=r0;r<=r1;r+=.4){const[x,z]=P(w,r),d=Math.min(1.6,luft(x,z))-Math.abs(r-(r0+r1)/2)*.05;if(d>bd){bd=d;b=[x,z]}}return b};
 for(const n in O)if(!/^(rund|tor|kampf|warte)/.test(n))da.push(O[n]);
 for(const z of L.zelte)da.push(z);
 // Am Herd kniet, wer kocht, zwischen zwei Baumstaemmen
 {const[x,z]=P(90,1.55);belege('herd',x,z,blick(x,z,0,0))}
 // Neben den Zelten: Naehen, Reiben, Schnitzen. Die Oeffnung bleibt frei
 L.zelte.forEach((q,i)=>{
  let b=null,bd=.12;
  for(const s of[-1,1])for(const d of[1.15,1.4,1.7]){
   const ex=-Math.sin(q.yaw),ez=-Math.cos(q.yaw),x=q.x+ez*s*d+ex*.25,z=q.z-ex*s*d+ez*.25,l=luft(x,z);
   if(l>bd){bd=l;b=[x,z]}}
  if(b)belege('zelt'+i+'vor',b[0],b[1],blick(b[0],b[1],0,0)+.35)});
 // Zwei stehen beieinander und reden
 [[70,130],[-130,-70],[-20,20]].forEach(([a,b],i)=>{
  const m=suche(a,b,4.4,6.4),q=blick(m[0],m[1],0,0)+Math.PI/2,s=.58;
  const A=[m[0]+Math.sin(q)*s,m[1]+Math.cos(q)*s],B=[m[0]-Math.sin(q)*s,m[1]-Math.cos(q)*s];
  O['rede'+i+'a']={x:A[0],z:A[1],yaw:blick(...A,...B)};O['rede'+i+'b']={x:B[0],z:B[1],yaw:blick(...B,...A)};
  da.push({x:m[0],z:m[1]},O['rede'+i+'a'],O['rede'+i+'b'])});
 for(let i=2;i<5;i++){const m=suche(i===2?20:-70,i===2?80:70,4.4,7.6);belege('spiel'+i,m[0],m[1],i*2.1)}}
// Ufer eines Lagers am Wasser: Punkte am Wasser vom Lager aus in Blickrichtung des Tors
export function otterUfer(W,plan){
 const O=[];
 for(const s of[-7.5,-2.5,5]){let d=16;const px=Math.sin(plan.tor),pz=Math.cos(plan.tor),q=t=>[px*t+pz*s,pz*t-px*s];
  for(;d<46;d+=.25){const[x,z]=q(d);if(W.hoehe(plan.x+x,plan.z+z)<.12)break}
  O.push([...q(d),plan.tor])}
 return O}
