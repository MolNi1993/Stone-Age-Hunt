// Ausbau des Lagers in vier Stufen: Arbeitsplaetze, Kochstelle, Zaun, viertes Zelt, Fackeln
import {T,U} from './kern.js';import {Form,C,v3,teil,zufall,speerForm,werkstoff} from './form.js';import {bausatz,kleinkram,LE,RI,RI2,ZH,zeltArt} from './lager.js';import {Orte} from './orte.js';
// Beete: Mitte (relativ zum Lager), halbe Breite und Tiefe
export const BEETE=[];for(let j=0;j<4;j++)for(let i=0;i<2;i++)BEETE.push([12.7+i*2.9,3.3+j*2.35]);export const BB=[.98,.62];
// Zaunlinie auf Rastermitte der Wegsuche, sonst fehlt die Spur zwischen Zaun und Beet
export const GARTEN={x0:10.75,x1:17.75,z0:1.9,z1:11.8};
// Sitzplaetze auf den drei Staemmen: Mitte, Richtung des Stamms
const STAMM=[[-2.4,1.0,1.9],[1.4,2.5,.55],[2.7,-.9,-1.25]];
export const SITZE=STAMM.flatMap(([x,z,r])=>[-1,1].map(s=>{const px=x+Math.cos(r)*.50*s,pz=z+Math.sin(r)*.50*s;let nx=-Math.sin(r),nz=Math.cos(r);if(nx*-px+nz*-pz<0){nx=-nx;nz=-nz}return{x:px,z:pz,ax:px+nx*.52,az:pz+nz*.52,yaw:Math.atan2(nx,nz),h:.505}}));
// ---- Platz fuer bis zu 32 Menschen ----
// Felle am Boden fuer alle, die auf keinem Stamm mehr Platz finden: erst die Reihe am Feuer, dann die dahinter. sippe.js setzt die Leute darauf
export const FELLE=[[-.80,2.30],[2.25,.85],[-2.35,-.40],[.10,-2.45],[-2.55,2.85],[.20,3.70],[3.15,2.10],[3.75,.45],[3.05,-2.60],[-3.35,1.70],
 [-1.5,3.0],[3.6,-.6],[1.2,3.6],[-4.2,1.1],[2.8,3.1],[2.2,-3.3],[-1.2,4.2],[-3.6,2.7],[2.3,4.2],[-2.1,-3.6],[4.0,2.7],[1.5,5.1],[3.5,-3.5],[3.7,3.9],[-4.1,3.8],[3.2,5.1]];
// Neuer Ort fuer ORT in sippe.js: Eingang des Familienzelts (ab Stufe 2)
export const vorm=(cx,cz,r,w)=>({x:cx+Math.cos(w)*(r+.45),z:cz+Math.sin(w)*(r+.45),yaw:Math.atan2(-Math.cos(w),-Math.sin(w)),tuer:[cx+Math.cos(w)*r*.5,cz+Math.sin(w)*r*.5]});
export const Z5=[7.1,-8.2,2.35,3.6,2.18],Z4=[-9.3,1.6,2.15,3.35,-.10];// Mitte, Halbmesser, Hoehe, Tuer: ab Stufe 2, ab Stufe 3
export const ORTE5={zelt5:vorm(Z5[0],Z5[1],Z5[2],Z5[4])};
// Schlafplaetze: [ab Lagerstufe, wie viele]. Zusammen 17
export const SCHLAF={zelt1:[0,3],zelt2:[0,4],zelt3:[0,3],zelt5:[2,4],zelt4:[3,3]};
// Alle Stufen als Ablauf in Schritten, an jedem Ort (siehe lagerForm in lager.js). D: Gruppe, in die alles kommt. A: {G: Teile je Stufe, sp: Hindernisse je Stufe, fackeln, glut, fell}
export function*ausbauForm(S,{lx,lz,D,stein,haut={}}){const W=S.W,mat=S.mat,y=(x,z)=>W.hoehe(lx+x,lz+z);const R=zufall(311);const A={stufe:-1,G:[],sp:[[],[],[],[]]};
 const neu=()=>{const f=new Form;f.stange=(a,b,r,m=RI,c=[1.1,1,.9])=>f.rohr([a,a.clone().lerp(b,.5).add(v3((R()-.5)*.04,(R()-.5)*.03,(R()-.5)*.04)),b],[r*1.1,r,r*.85],c,m,{seg:7,sub:3,rau:.05,uv:.18});return f};
 const{matte,klotz,korb}=kleinkram({R,y});
 // ---- Grundausstattung (immer) ----
 {const f=neu();// Tork: Sitzklotz, Leder mit Abschlaegen
  klotz(f,-1.60,-2.62,.20,.40);matte(f,-1.45,-1.95,.62,.50,.4,[.80,.66,.52]);for(let i=0;i<34;i++){const a=R()*6.283,r=Math.sqrt(R())*.55,x=-1.45+Math.cos(a)*r,z=-1.95+Math.sin(a)*r*.8,l=.025+R()*.055;f.klinge(v3(x,y(x,z)+.030,z),v3(Math.cos(a*3),.05,Math.sin(a*3)).normalize(),v3(-Math.sin(a*3),0,Math.cos(a*3)),l,l*.55,.010,i+3)}for(let i=0;i<4;i++){const x=-2.0+R()*.25,z=-2.2+i*.13;f.klinge(v3(x,y(x,z)+.05,z),v3(1,.1,.3).normalize(),v3(-.3,0,1).normalize(),.16,.12,.09,60+i)}A.sp[0].push([-1.6,-2.62,.42]);
  // Neva: Kochbeutel am Dreibein, Kochsteine
  {const cx=.98,cz=-1.22,g=y(cx,cz),sp=v3(cx,g+1.32,cz);for(let i=0;i<3;i++){const a=i*2.094+2.1,u=v3(cx+Math.cos(a)*.62,g-.05,cz+Math.sin(a)*.62);f.stange(u,sp.clone().addScaledVector(sp.clone().sub(u),.10),.021)}f.wickel(v3(cx,g+1.27,cz),v3(cx,g+1.37,cz),.045,6,.005,C.leder);const by=g+.62;f.rohr([v3(cx,by-.20,cz),v3(cx,by-.17,cz),v3(cx,by-.08,cz),v3(cx,by+.05,cz),v3(cx,by+.15,cz),v3(cx,by+.19,cz)],t=>.02+.20*Math.pow(Math.sin(Math.min(1,t*1.05+.06)*1.9),.6)*(1-.10*Math.sin(t*3)),[1.0,.72,.50],LE,{seg:20,sub:5,uv:.9,deckel:0,rau:.03});f.platte((u,v)=>{const a=u*6.2832,q=v*.185;return v3(cx+Math.cos(a)*q,by+.115+.006*Math.sin(a*5+v*9),cz+Math.sin(a)*q)},18,4,(u,v)=>[.16+.05*Math.sin(u*40),.085+.02*Math.sin(v*23),.035],1);f.rohr(Array.from({length:15},(_,i)=>{const a=i/14*6.2832;return v3(cx+Math.cos(a)*.185,by+.175,cz+Math.sin(a)*.185)}),.013,C.hell,0,{seg:6,sub:1});for(let i=0;i<3;i++){const a=i*2.094+2.1;f.rohr([v3(cx+Math.cos(a)*.185,by+.175,cz+Math.sin(a)*.185),sp.clone().setY(g+1.28)],.0045,C.sehne,4,{seg:4,sub:1})}A.topf=v3(lx+cx,by+.12,lz+cz);A.sp[0].push([cx,cz,.55])}
  // Fleischspiesse am Feuer
  for(let i=0;i<4;i++){const a=2.55+i*.24,q=1.08,x=Math.cos(a)*q,z=Math.sin(a)*q,g=y(x,z),o=v3(x,g-.08,z),e=v3(Math.cos(a)*.62,g+.72+.05*R(),Math.sin(a)*.62);f.stange(o,e,.010,0,C.hell);const d=e.clone().sub(o).normalize();for(let k=0;k<3;k++){const m=e.clone().addScaledVector(d,-.06-k*.085);f.rohr([m.clone().addScaledVector(d,-.036),m.clone().addScaledVector(d,-.012),m.clone().addScaledVector(d,.012),m.clone().addScaledVector(d,.036)],[.014,.036+.008*R(),.034,.012],[.26+.05*R(),.085,.035],1,{seg:9,sub:3,rau:.18})}}
  // Suni: Matte, Reibstein, Kraeuterbuendel, Korb
  matte(f,-4.25,.25,.85,.62,-.2);{const x=-3.92,z=.52,g=y(x,z);f.rohr([v3(x,g-.03,z),v3(x,g+.06,z),v3(x,g+.118,z),v3(x,g+.148,z)],[.18,.205,.20,.15],[.20,.185,.165],2,{seg:14,sub:4,rau:.12});f.rohr([v3(x,g+.144,z),v3(x,g+.151,z)],[.13,.10],[.34,.30,.22],2,{seg:12,sub:1,rau:.05})}korb(f,-4.95,.10,.17,.22);
  // Oruna: Matte mit Fell und Ruecklehne
  matte(f,4.62,.42,.80,.66,.5,[1.2,.98,.78]);
  // Dako: Sitzstein am Tor, Schnitzspaene
  klotz(f,3.25,6.55,.21,.39);for(let i=0;i<26;i++){const a=R()*6.283,r=.25+R()*.5,x=3.05+Math.cos(a)*r,z=6.75+Math.sin(a)*r;f.rohr([v3(x,y(x,z)+.012,z),v3(x+.03*Math.cos(a*5),y(x,z)+.016,z+.03*Math.sin(a*5))],.0035,C.hell,0,{seg:3})}A.sp[0].push([3.25,6.55,.42]);
  // Beeteinfassung aus Steinen
  for(const[x,z]of BEETE){const n=15;for(let i=0;i<n;i++){const u=(i+.5*R())/n*4,s=u|0,k=u-s;const[a,b]=s===0?[k*2-1,-1]:s===1?[1,k*2-1]:s===2?[1-k*2,1]:[-1,1-k*2];stein('fels'+(i%3?1:0),lx+x+a*(BB[0]+.10),lz+z+b*(BB[1]+.10),.105+R()*.055,R()*6,.045,.9)}}
  A.G[0]=[teil(f,mat,0,1,3)]}
 yield;
 // ---- Stufe 1: Koerbe, Holzvorrat ----
 {const f=neu();korb(f,-3.05,-1.55,.22,.30);korb(f,-2.62,-1.25,.16,.20,[.36,.24,.13]);korb(f,10.30,3.0,.20,.27);for(let i=0;i<9;i++){const r=i<5?0:1,k=i<5?i:i-5+.5,x=-.70+k*.17,z=-4.02,g=y(-.4,-4);f.rohr([v3(x,g+.08+r*.15,z-.40-R()*.08),v3(x+.01,g+.08+r*.15,z+.40+R()*.08)],.08,[1,1,1],i%2?RI:RI2,{seg:10,sub:9,uv:.35,rau:.04})}A.sp[1].push([-2.85,-1.42,.38]);A.G[1]=[teil(f,mat,0,1,3)]}
 yield;
 // ---- Stufe 2: Flechtzaun um den Garten, zweites Trockengestell, Felle ----
 {const f=neu(),G_=GARTEN,eck=[[G_.x0,8.2],[G_.x0,G_.z1],[G_.x1,G_.z1],[G_.x1,G_.z0],[G_.x0,G_.z0],[G_.x0,5.9]];for(let e=0;e<eck.length-1;e++){const[a,b]=[eck[e],eck[e+1]],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(2,Math.round(L/.62));const pt=t=>{const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;return[x,z]};const nx=-(b[1]-a[1])/L,nz=(b[0]-a[0])/L;for(let i=0;i<=n;i++){const[x,z]=pt(i/n);const g=y(x,z);f.stange(v3(x,g-.12,z),v3(x+(R()-.5)*.05,g+.78+R()*.16,z+(R()-.5)*.05),.022)}for(let k=0;k<6;k++){const P=[];for(let i=0;i<=n*2;i++){const[x,z]=pt(i/(n*2)),g=y(x,z),s=(i%2?0:((i/2+k)%2?1:-1))*.030;P.push(v3(x+nx*s,g+.09+k*.115+.02*Math.sin(i*1.7+k),z+nz*s))}f.rohr(P,.0115+.004*R(),[.34+.12*R(),.23+.07*R(),.13],0,{seg:5,sub:2,deckel:0,uv:.3})}const m=Math.ceil(L/.5);for(let i=0;i<=m;i++){const[x,z]=pt(i/m);A.sp[2].push([x,z,.30])}}
  // zweites Trockengestell
  const a=v3(8.4,0,-.4),b=v3(9.7,0,-2.5);for(const q of[a,b]){const g=y(q.x,q.z),n=v3(b.z-a.z,0,a.x-b.x).normalize();for(const s of[-1,1])f.stange(v3(q.x+n.x*.45*s,g-.1,q.z+n.z*.45*s),v3(q.x-n.x*.11*s,g+1.75,q.z-n.z*.11*s),.027);q.y=g+1.54}f.stange(a.clone().lerp(b,-.1),a.clone().lerp(b,1.1),.026);const d=b.clone().sub(a),dn=d.clone().setY(0).normalize();for(let i=0;i<14;i++){const o=a.clone().addScaledVector(d,.07+i*.066),l=.30+R()*.3,w=.034+R()*.028,ph=R()*6;f.platte((u,v)=>{const p=o.clone().addScaledVector(dn,(u-.5)*w*2*(1-.3*v));p.y+=.03-v*l;p.x+=Math.sin(v*5+ph)*.016;p.z+=Math.cos(v*4+ph)*.016;return p},3,7,()=>[.19,.05,.032],1)}A.sp[2].push([9.05,-1.45,.55]);
  const sf=speerForm().geo(),G=[teil(f,mat,0,1,3)];for(let i=0;i<3;i++){const x=2.62+i*.15,z=-4.35+i*.04,m=teil(sf,mat,0,1,3);m.position.set(x,y(x,z)+1.02,z);m.rotation.set(Math.PI/2-.20,0,(i-1)*.06,'YXZ');G.push(m)}A.G[2]=G}
 yield;
 // ---- Stufe 3: viertes Zelt, Schaedelpfahl, Fackeln am Tor ----
 {const f=neu();const[cx,cz,r,ho,tuer]=Z4,ton=.88,n=11,ob=y(cx,cz),sp=v3(cx,ob+ho,cz);for(let i=0;i<n;i++){const a=i/n*6.283+tuer+.29,u=v3(cx+Math.cos(a)*r,0,cz+Math.sin(a)*r);u.y=y(u.x,u.z)-.1;const d=sp.clone().sub(u);f.stange(u,u.clone().addScaledVector(d,1.13+R()*.14).add(v3((R()-.5)*.12,0,(R()-.5)*.12)),.031)}const art=zeltArt(cx,cz),o=.17,sw=u=>u*(6.283-o*2)+o+tuer,farb=Array.from({length:8},()=>[.95+R()*.7,.85+R()*.6,.75+R()*.5].map(q=>q*ton));f.platte((u,v)=>{const a=sw(u),k=1-v*.90,falt=1.015-.06*Math.abs(Math.sin((a-tuer-.29)*n/2))*k*(1.2-v)+.012*Math.sin(a*23+v*9),rr=r*k*falt+.03,X=cx+Math.cos(a)*rr,Z=cz+Math.sin(a)*rr,yb=y(cx+Math.cos(a)*r,cz+Math.sin(a)*r)-.04,p=v3(X,yb+(ob+ho*.93-yb)*v+.03*Math.sin(a*7)*(1-v),Z);p.tu=art+.0005+u*.999;p.tv=v;return p},120,24,()=>[ton*1.36,ton*1.36,ton*1.36],ZH);f.platte((u,v)=>{const a=tuer-.05-u*.42,k=1-v*.75,rr=r*k+.05+u*.28,p=v3(cx+Math.cos(a)*rr,y(cx+Math.cos(a)*r,cz+Math.sin(a)*r)+v*ho*.62,cz+Math.sin(a)*rr);p.tu=art+30.1+u*.075;p.tv=.02+v*.55;return p},16,18,()=>[ton*1.36,ton*1.36,ton*1.36],ZH);A.sp[3].push([cx,cz,r+.25]);
  // Pfahl mit Hirschgeweih und Fellstreifen
  {const x=-4.4,z=6.7,g=y(x,z);f.rohr([v3(x,g-.2,z),v3(x+.02,g+1.2,z),v3(x,g+2.35,z)],[.085,.075,.06],[1.2,1.05,.9],RI,{seg:11,sub:5,uv:.4,rau:.05});for(const s of[-1,1]){const b=v3(x+s*.05,g+2.22,z);const st=[b,v3(x+s*.30,g+2.42,z+.05),v3(x+s*.62,g+2.86,z+.02),v3(x+s*.60,g+3.30,z-.05)];f.rohr(st,[.034,.030,.022,.006],C.knochen,2,{seg:8,sub:5});for(const[t,l]of[[1,.26],[1.6,.34],[2.2,.30]]){const i=t|0,p=st[i].clone().lerp(st[Math.min(3,i+1)],t-i);f.rohr([p,p.clone().add(v3(s*.10,l*.6,.10)),p.clone().add(v3(s*.10,l,.16))],[.019,.014,.004],C.knochen,2,{seg:7,sub:4})}}f.rohr([v3(x,g+2.18,z+.02),v3(x,g+2.28,z+.12),v3(x,g+2.18,z+.30),v3(x,g+2.10,z+.44)],[.075,.105,.075,.035],C.knochen,2,{seg:11,sub:5,flach:.85});for(let i=0;i<9;i++){const a=i*.7,l=.35+R()*.35;f.platte((u,v)=>v3(x+Math.cos(a)*(.085+.02*v)+(u-.5)*.05*Math.sin(a),g+1.92-v*l+.02*Math.sin(v*6+i),z+Math.sin(a)*(.085+.02*v)-(u-.5)*.05*Math.cos(a)),2,6,()=>i%3?[.30,.10,.05]:[.42,.36,.28],1)}for(let k=0;k<4;k++)f.wickel(v3(x,g+.7+k*.32,z),v3(x,g+.78+k*.32,z),.083-k*.004,5,.006,k%2?C.ocker:C.sehne);A.sp[3].push([x,z,.35])}
  // Fackeln
  A.fackeln=[];const fg=neu();for(const[x,z]of[[-2.75,8.9],[2.75,8.9],[10.42,8.5]]){const g=y(x,z);f.stange(v3(x,g-.15,z),v3(x,g+1.55,z),.026);f.rohr([v3(x,g+1.48,z),v3(x,g+1.58,z),v3(x,g+1.70,z),v3(x,g+1.78,z)],[.03,.052,.050,.025],[.11,.075,.055],RI,{seg:11,sub:4,rau:.12,uv:.4});/* Glut: nur im Dunkeln zu sehen */fg.rohr([v3(x,g+1.475,z),v3(x,g+1.58,z),v3(x,g+1.70,z),v3(x,g+1.785,z)],[.031,.0545,.0525,.026],[.9,.25,.33],6,{seg:11,sub:4,rau:.12});A.fackeln.push([lx+x,g+1.74,lz+z]);A.sp[3].push([x,z,.22])}
  A.G[3]=[teil(f,mat,0,1,3)];const m=A.glut=teil(fg,mat,0,1,3);m.position.set(lx,0,lz);m.visible=false;D.add(m)}
 yield;
 mehrPlatz();
 for(const L of A.G)for(const m of L){m.position.x+=lx;m.position.z+=lz;m.visible=false;D.add(m)}
 // eigene Zufallsreihe, damit alles Bisherige gleich bleibt
 function mehrPlatz(){
  const R=zufall(517),f=new Form,h=new Form,b=bausatz(W,{lx,lz,R,f,h,stein,kreis:(x,z,r)=>A.sp[2].push([x,z,r])}),k=kleinkram({R,y}),[cx,cz,r,ho,tuer]=Z5;
  b.zelt(cx,cz,r,ho,tuer,.90,haut);k.korb(f,cx+Math.cos(tuer+.75)*(r+.35),cz+Math.sin(tuer+.75)*(r+.35),.18,.24);k.matte(f,cx+Math.cos(tuer)*(r+.6),cz+Math.sin(tuer)*(r+.6),.62,.5,-tuer);
  A.G[2].push(teil(f,mat,0,1,3),teil(h,S.matWind??=werkstoff(W,{wind:1}),0,1,3));
  const s=new Form;A.bis=[0];
  for(const[x,z]of FELLE){k.matte(s,x,z,.58,.50,Math.atan2(-x,-z)+.6*(R()-.5),[.85+.35*R(),.62+.2*R(),.44+.15*R()]);A.bis.push(s.i.length)}
  const m=A.fell=teil(s,mat,0,1,3);m.position.set(lx,0,lz);m.visible=false;D.add(m)}
 return A}
export function baueAusbau(S){const K=S.K,W=S.W,[lx,lz]=W.lager,g=ausbauForm(S,{lx,lz,D:K.D,stein:W.felsNeu});let r;while(!(r=g.next()).done);const A=r.value;
 // die ersten n Felle liegen aus
 A.felle=n=>{n=Math.min(n,FELLE.length);if(n===A.liegt)return;A.liegt=n;A.fell.visible=n>0;A.fell.geometry.setDrawRange(0,A.bis[n]);K.fernNeu=true};
 A.setze=n=>{if(n===A.stufe)return;A.stufe=n;W.kahl('familie',n>1?[[lx+Z5[0],lz+Z5[1],Z5[2]]]:[]);A.G.forEach((L,i)=>L.forEach(m=>m.visible=i<=n));W.sperren=(W.sperren||[]).filter(q=>!q.aus);A.sp.forEach((L,i)=>{if(i<=n)for(const[x,z,r]of L){const q=[lx+x,lz+z,r];q.aus=1;W.sperren.push(q)}});K.fernNeu=true;A.neu?.()};
 A.sicht=an=>A.G.forEach((L,i)=>L.forEach(m=>m.visible=an&&i<=A.stufe));
 const O=S.Orte=new Orte(S);
 A.schritt=(dt,dunkel,C)=>{O.schritt(dt);if(S.Si?.an){let n=0;for(const P of S.Si.L)if(P.platz?.startsWith('boden')){const k=+P.platz.slice(5);/* bodenV2_6 liegt in einem Viertel, nicht hier */if(k>=0)n=Math.max(n,k+1)}A.felle(n)}fackelLicht(S,A,dt,dunkel,C)};
 return A}
// Fackeln am Tor, auch die im Lager eines anderen Spielers
export function fackelLicht(S,A,dt,dunkel,C){const an=A.stufe>2&&dunkel>.25;A.glut.visible=an;if(!an)return;A.ft=(A.ft||0)+dt*34;while(A.ft>1){A.ft--;for(const[x,Y,z]of A.fackeln){if(Math.hypot(x-C.x,z-C.z)>45)continue;const s=.14+Math.random()*.14;S.P.neu({art:5,x:x+(Math.random()-.5)*.05,y:Y+s*.4,z:z+(Math.random()-.5)*.05,vy:.3,s0:s,s1:s*.5,l:.22+Math.random()*.18,a:.55,ein:.2});if(Math.random()<.04)S.P.neu({art:1,x,y:Y+.1,z,vx:(Math.random()-.5)*.4,vy:.9,vz:(Math.random()-.5)*.4,br:.6,w:.3,tr:.6,s0:.0035,s1:.001,l:1.2,c:[14,4.4,.8]})}}}
