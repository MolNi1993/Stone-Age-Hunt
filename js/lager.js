// Das Lager: Zelte, Feuerstelle, Gestelle, Stosszahn-Tor; dazu der Bausatz, aus dem auch die fremden Lager entstehen
import {fernesFeuer} from './ferne.js';import {setzeLichter} from './lichter.js';import {T,U,Q} from './kern.js';import {Form,C,v3,werkstoff,teil,zufall,speerForm} from './form.js';
export const LE=30,RI=31,RI2=29,ZH=8;// Foto-Texturen: Leder, Rinden; Zelthaut
// Kennzahl eines Zelts: bestimmt Zuschnitt, Farben und Flicken seiner Haut
export const zeltArt=(x,z)=>Math.abs(Math.round(x*7.3+z*13.7))%89+1;
const eins=[1,1,1];
// Farbe c heller oder dunkler, alle drei Anteile gleich: einzeln gewuerfelt wurden Felle und Koerbe rot und gruen fleckig
const tont=(c,a,b,R)=>{const k=a+b*(.5+1.6*((R()+R()+R())/3-.5));return c.map(e=>e*k)};
// schneidet eine Platte (nu x nv, zuletzt an f angefuegt, ab Dreieck i0 und Punkt z0) entlang g(u,v)=0 ab; behalten wird g<0
export function schneide(f,i0,z0,nu,g){
 const I=f.i.splice(i0),nv=(f.z-z0)/(nu+1)-1,G=[];for(let k=z0;k<f.z;k++){const q=k-z0;G.push(g(q%(nu+1)/nu,(q/(nu+1)|0)/nv))}
 const misch=(a,b)=>{const t=G[a-z0]/(G[a-z0]-G[b-z0]);for(const[A,n]of[[f.p,3],[f.n,3],[f.u,2],[f.c,4]])for(let k=0;k<n;k++)A.push(A[a*n+k]+(A[b*n+k]-A[a*n+k])*t);G.push(0);return f.z++};
 for(let q=0;q<I.length;q+=3){const D=[I[q],I[q+1],I[q+2]],P=[];
  D.forEach((a,k)=>{const b=D[(k+1)%3],x=G[a-z0]<0,y=G[b-z0]<0;if(x)P.push(a);if(x!==y)P.push(misch(a,b))});
  for(let k=2;k<P.length;k++)f.i.push(P[0],P[k-1],P[k])}}
// Stangen und Zelte rund um (lx,lz). f: Holz, h: Haeute, R: Zufall, stein: setzt einen Stein (Weltkoordinaten),
// kreis: Hindernis (relativ). muster(u,v,q): Bemalung der Haut, u rundum, v nach oben, q Farbe des Fells
// jede fertige Zelthaut der Welt: Ort, Halbmesser, Hoehe, Tuer. Wer hier nachsieht (naturlaute.js), prueft, ob das Zelt noch steht
export const HAUTDACH=new Map;
export function bausatz(W,{lx,lz,R,f,h,stein,kreis}){const y=(x,z)=>W.hoehe(lx+x,lz+z);
 const stange=(a,b,r,m=RI,c=[1.1,1,.9])=>f.rohr([a,a.clone().lerp(b,.5).add(v3((R()-.5)*.05,(R()-.5)*.04,(R()-.5)*.05)),b],[r*1.1,r,r*.8],c,m,{seg:8,sub:4,rau:.05,uv:.18});
 // stangen(i): [Laenge, Farbe] oder null (fehlt); loch(u,v): ueber 0 fehlt hier Haut; form(p,u,v): verschiebt die Haut
 const zeltNach=function*(cx,cz,r,ho,tuer,ton,{farbe=eins,muster=null,nu=120,nv=26,stangen=null,loch=null,form=null,nackt=false}={}){const y0=y(cx,cz),n=11,ob=.30;const sp=v3(cx,y0+ho,cz);for(let i=0;i<n;i++){const a=i/n*6.283+tuer+.29;const u=v3(cx+Math.cos(a)*r,0,cz+Math.sin(a)*r);u.y=y(u.x,u.z)-.1;const st=stangen?.(i);if(stangen&&!st)continue;const d=sp.clone().sub(u).multiplyScalar(st?.[0]??1);stange(u.clone().addScaledVector(v3(Math.cos(a),0,Math.sin(a)),-.05),u.clone().addScaledVector(d,1.13+R()*.14).add(v3((R()-.5)*.12,0,(R()-.5)*.12)),.032,...(st?.[1]?[RI,st[1]]:[]))}
  if(nackt){kreis(cx,cz,r+.25);return}// nur das Geruest
  yield;
  const farb=Array.from({length:8},()=>[.95+R()*.7,.85+R()*.6,.75+R()*.5].map((q,k)=>q*ton*farbe[k]));const mittel=[0,1,2].map(k=>farb.reduce((a,q)=>a+q[k],0)/8/[1.3,1.15,1][k]*1.36);const o=.17,sw=(u)=>u*(6.283-o*2)+o+tuer;/* alles, was nur von der Stelle rundum abhaengt, einmal: sonst fuenfmal je Punkt */const rund=new Map,an=u=>{let q=rund.get(u);if(!q){const a=sw(u),c=Math.cos(a),s=Math.sin(a);rund.set(u,q={a,c,s,f:Math.abs(Math.sin((a-tuer-.29)*n/2)),y:y(cx+c*r,cz+s*r)-.04,w:Math.sin(a*7)})}return q};
  const fn=(u,v)=>{const q=an(u),k=1-v*.90,falt=1.015-.06*q.f*k*(1.2-v)+.012*Math.sin(q.a*23+v*9),rr=r*k*falt+.03,p=v3(cx+q.c*rr,q.y+(y0+ho*.93-q.y)*v+.03*q.w*(1-v),cz+q.s*rr);p.tu=art+.0005+u*.999;p.tv=v;form?.(p,u,v);return p},art=zeltArt(cx,cz);const i0=h.i.length,z0=h.z;
  yield*h.platteNach(fn,nu,nv,(u,v)=>{const c=mittel.slice();return muster?muster(u,v,c):c},ZH);yield;
  {const id=Math.round((lx+cx)*2)+'_'+Math.round((lz+cz)*2);if(loch)HAUTDACH.delete(id);else HAUTDACH.set(id,{id,x:lx+cx,z:lz+cz,r,ho,tuer})}
  if(loch)schneide(h,i0,z0,nu,loch);else{
  // Klappe
  const ta=v=>sw(v);h.platte((u,v)=>{const a=tuer-.05-u*.42;const k=1-v*.75;const rr=r*k+.05+u*.28;const p=v3(cx+Math.cos(a)*rr,y(cx+Math.cos(a)*r,cz+Math.sin(a)*r)+v*ho*.62,cz+Math.sin(a)*rr);p.tu=art+30.1+u*.075;p.tv=.02+v*.55;return p},16,18,()=>mittel,ZH);
  f.rohr(Array.from({length:14},(_,i)=>{const a=i/13*6.283;return v3(cx+Math.cos(a)*r*.135,y0+ho*.905,cz+Math.sin(a)*r*.135)}),.011,C.sehne,4,{seg:5,sub:2})}
  for(let i=0;i<15;i++){const a=tuer+.35+i/15*5.6;stein('fels'+(i%2),lx+cx+Math.cos(a)*(r+.12),lz+cz+Math.sin(a)*(r+.12),.13+R()*.06,R()*6,.05,.9)}kreis(cx,cz,r+.25)};
 // zeltNach baut in Haeppchen, zelt in einem Zug
 const zelt=(...a)=>{for(const _ of zeltNach(...a));};
 return{y,stange,zelt,zeltNach}}
export const FEUERFARBE=[9,3.6,1.0];
// Matten, Sitzkloetze, Koerbe. Die Reihenfolge der Zufallszahlen gehoert dem Aufrufer
export function kleinkram({R,y}){
 const matte=(f,x,z,rx,rz,yaw,c=[1,.85,.68])=>{const cs=Math.cos(yaw),sn=Math.sin(yaw);f.platte((u,v)=>{const a=(u-.5)*2,b=(v-.5)*2,q=1-.10*Math.sin(a*5+b*3)-.08*Math.cos(b*7-a*2);const l=Math.max(Math.abs(a),Math.abs(b))||1e-6,n=Math.hypot(a,b)||1e-6,k=(.55+.45*l/n)*q;const px=a*rx*k,pz=b*rz*k;const X=x+px*cs+pz*sn,Z=z-px*sn+pz*cs;const p=v3(X,y(X,Z)+.022+.012*Math.sin(X*9)*Math.sin(Z*8),Z);p.tu=u*rx*.9;p.tv=v*rz*.9;return p},14,14,(u,v)=>{const r=Math.max(Math.abs(u-.5),Math.abs(v-.5))*2;return tont(c,.85,.3,R).map(e=>e*(1-.35*Math.pow(r,6)))},LE)};
 const klotz=(f,x,z,r,h)=>f.rohr([v3(x,y(x,z)-.05,z),v3(x+.01,y(x,z)+h,z)],[r*1.05,r*.96],[1,1,1],RI,{seg:14,sub:9,uv:.5,rau:.05});
 const korb=(f,x,z,r,h,c=[.42,.29,.15])=>{const g=y(x,z);for(let i=0;i<9;i++){const t=i/8,q=r*(.78+.30*Math.sin(t*2.2));f.rohr(Array.from({length:25},(_,k)=>{const a=k/24*6.2832;return v3(x+Math.cos(a)*q,g+.02+t*h+.006*Math.cos(a*6+i*3.1416),z+Math.sin(a)*q)}),.013,tont(c,.75,.5,R),0,{seg:5,sub:1,deckel:0})}for(let k=0;k<12;k++){const a=k/12*6.2832;f.rohr([0,.5,1].map(t=>{const q=r*(.78+.30*Math.sin(t*2.2))+.004;return v3(x+Math.cos(a)*q,g+.01+t*h,z+Math.sin(a)*q)}),.009,c,0,{seg:4,sub:3,deckel:0})}f.rohr([v3(x,g+.01,z),v3(x,g+h*.72,z)],[r*.7,r*.9],[.05,.035,.025],1,{seg:12,sub:2})};
 return{matte,klotz,korb}}
// Die ersten drei Zelte: Mitte, Halbmesser, Hoehe, Tuer (Winkel), Ton
export const ZELT3=[[-5.2,-3.4,2.3,3.5,.55,.95],[1.2,-7.0,2.6,3.9,1.60,.78],[6.8,-2.6,2.2,3.4,2.75,1.05]];
// Zelte, Feuerstelle, Gestelle und Tor als Ablauf in kleinen Schritten, an jedem Ort: das eigene Lager und das eines anderen Spielers (spielerlager.js) sind dasselbe.
// G: hier kommen die Speere hinein. stein, kreis: wie beim Bausatz. haut: Farbe und Muster der Zelte (fremdlager.js). Liefert {f,h,fy}
export function*lagerForm(W,{lx,lz,G,mat,stein,kreis,haut={}}){
 const f=new Form,h=new Form,R=zufall(77),{y,stange,zelt}=bausatz(W,{lx,lz,R,f,h,stein,kreis});
 for(const q of ZELT3){zelt(...q,haut);yield}
 // Feuerstelle
 const fy=y(0,0);for(let i=0;i<13;i++){const a=i/13*6.283;stein('fels'+(i%3===0?1:0),lx+Math.cos(a)*.74,lz+Math.sin(a)*.74,.135+R()*.07,R()*6,.05,.9)}f.platte((u,v)=>{const a=u*6.283,r=v*.62;return v3(Math.cos(a)*r,fy+.09*(1-v*v)+.02,Math.sin(a)*r)},24,6,(u,v)=>[1.4*(1-v*v),1,1],6);
 for(let i=0;i<8;i++){const a=i/8*6.283+R()*.4;f.rohr([v3(Math.cos(a)*.62,fy+.03,Math.sin(a)*.62),v3(Math.cos(a+.1)*.12,fy+.34+R()*.12,Math.sin(a+.1)*.12)],[.055,.045],i%3?[.9,.9,.9]:[.9,.5,1],i%3?RI:6,{seg:9,sub:9,uv:.3,rau:.06})}kreis(0,0,.95);
 // Sitzstaemme
 for(const[x,z,r]of[[-2.4,1.0,1.9],[1.4,2.5,.55],[2.7,-.9,-1.25]]){const dx=Math.cos(r),dz=Math.sin(r);const L=.95;f.rohr([v3(x-dx*L,y(x-dx*L,z-dz*L)+.18,z-dz*L),v3(x,y(x,z)+.19,z),v3(x+dx*L,y(x+dx*L,z+dz*L)+.18,z+dz*L)],[.21,.20,.19],[1,1,1],RI,{seg:16,sub:8,uv:.6,rau:.03})}
 yield;
 // Trockengestell mit Fleisch
 {const a=v3(4.4,0,3.4),b=v3(6.6,0,1.7);for(const q of[a,b]){const g=y(q.x,q.z);const n=v3(b.z-a.z,0,a.x-b.x).normalize();for(const s of[-1,1])stange(v3(q.x+n.x*.5*s,g-.1,q.z+n.z*.5*s),v3(q.x-n.x*.12*s,g+1.85,q.z-n.z*.12*s),.03);q.y=g+1.62}stange(a.clone().lerp(b,-.12),a.clone().lerp(b,1.12),.028);const d=b.clone().sub(a);for(let i=0;i<15;i++){const t=.06+i*.063,o=a.clone().addScaledVector(d,t),l=.34+R()*.3,w=.035+R()*.03,dn=d.clone().setY(0).normalize(),ph=R()*6;h.platte((u,v)=>{const p=o.clone().addScaledVector(dn,(u-.5)*w*2*(1-.35*v));p.y+=.03-v*l;p.x+=Math.sin(v*5+ph)*.018;p.z+=Math.cos(v*4+ph)*.018;return p},3,8,()=>[.20,.045,.03],1)}kreis(5.5,2.55,.5)}
 yield;
 // Aufgespanntes Fell
 {const c=v3(-5.6,0,3.0),g=y(c.x,c.z);const dx=v3(.62,0,.78),W_=1.15,H_=1.7,n=v3(-.78,.18,.62);const e=(u,v)=>c.clone().addScaledVector(dx,(u-.5)*W_*2).add(v3(0,g+.15+v*H_,0)).addScaledVector(n,v*.35);stange(e(0,-.12),e(0,1.12),.035);stange(e(1,-.12),e(1,1.12),.035);stange(e(-.07,.0),e(1.07,.0),.03);stange(e(-.07,1),e(1.07,1),.03);const form=(u,v)=>{const q=.80+.10*Math.sin(u*9+v*4)+.10*Math.cos(v*11);const a=(u-.5)*q+.5,b=(v-.5)*(q*.97)+.5;const p=e(a,b);p.tu=u*1.4;p.tv=v*1.3;return p};h.platte(form,16,16,(u,v)=>{const r=Math.hypot(u-.5,v-.5);const s=Math.sin(u*31)*Math.sin(v*27);return[1.9,1.6,1.25].map(q=>q*(.8+.25*r+.08*s))},LE);for(let i=0;i<22;i++){const t=i/22*4,s=t|0,k=t-s;const uv=s===0?[k,0]:s===1?[1,k]:s===2?[1-k,1]:[0,1-k];f.rohr([form(...uv),e(...uv)],.0035,C.sehne,4,{seg:4,sub:1})}stange(e(.5,1).addScaledVector(n,-1.3).setY(g-.1),e(.5,1),.03);for(const k of[-.75,0,.75])kreis(c.x-.08+dx.x*k,c.z+.06+dx.z*k,.47)/* schmal entlang des Rahmens: wer daran schabt, steht dicht davor */}
 // Stosszahn-Tor am Eingang (Sueden)
 for(const s of[-1,1]){const g=y(s*1.75,8.2);f.rohr([v3(s*1.85,g-.3,8.2),v3(s*2.25,g+.9,8.15),v3(s*1.95,g+2.1,8.1),v3(s*.95,g+2.95,8.1),v3(s*.05,g+3.15,8.15)],[.12,.118,.10,.07,.02],[.74,.64,.46],2,{seg:14,sub:9});for(let i=0;i<4;i++)stein('fels'+(i%2),lx+s*1.85+Math.cos(i*1.6)*.3,lz+8.2+Math.sin(i*1.6)*.3,.22+R()*.08,R()*6,.06,.9);kreis(s*2,8.2,.4)}f.wickel(v3(-.14,y(0,8.2)+3.08,8.13),v3(.14,y(0,8.2)+3.08,8.13),.062,12,.006,C.leder);
 yield;
 // Holzstapel
 for(let i=0;i<14;i++){const r=i<6?0:i<11?1:2,k=i<6?i:i<11?i-6+.5:i-11+1;const x=-1.9+k*.17,z=-4.0,g=y(-1.5,-4);f.rohr([v3(x,g+.08+r*.15,z-.42-R()*.08),v3(x+.01,g+.08+r*.15,z+.42+R()*.08)],.08,[1,1,1],i%2?RI:RI2,{seg:10,sub:9,uv:.35,rau:.04})}
 // Speerstaender
 {const sf=speerForm().geo();for(let i=0;i<4;i++){const x=3.4+i*.16,z=-4.2+i*.05,m=new T.Mesh(sf,mat);m.position.set(x,y(x,z)+1.02,z);m.rotation.set(Math.PI/2-.22-i*.03,0,(i-1.5)*.05,'YXZ');G.add(m)}stange(v3(3.1,y(3.1,-4.5)-.1,-4.55),v3(3.1,y(3.1,-4.5)+1.35,-4.55),.03);stange(v3(4.2,y(4.2,-4.5)-.1,-4.5),v3(4.2,y(4.2,-4.5)+1.35,-4.5),.03);stange(v3(2.95,y(3.1,-4.5)+1.28,-4.55),v3(4.35,y(4.2,-4.5)+1.28,-4.5),.025)}
 return{f,h,fy}}
export function baueLager(K,W,P){const[lx,lz]=W.lager,G=new T.Group;const mat=werkstoff(W),matF=werkstoff(W,{wind:1});W.sperren=W.sperren||[];const kreise=[];
 const g=lagerForm(W,{lx,lz,G,mat,stein:W.felsNeu,kreis:(x,z,r)=>{kreise.push([x,z,r]);W.sperren.push([lx+x,lz+z,r])}});let r;while(!(r=g.next()).done);const{f,h,fy}=r.value;
 G.add(teil(f,mat,0,1,3),teil(h,matF,0,1,3));G.position.set(lx,0,lz);G.traverse(o=>{if(o.isMesh){o.layers.enable(1)}});K.D.add(G);
 const L={G,x:lx,z:lz,y:fy,an:1,kreise};U.uFeuer.value[0].set(lx,fy+.65,lz,1);U.uFeuerF.value.setRGB(...FEUERFARBE);const eig={x:lx,y:fy+.65,z:lz,k:1,an:true};W.feuer=[eig];
 L.zuendeAn=()=>{if(P&&!P.sys.some(s=>s.st===L.f))L.f=P.feuer(lx,fy+.10,lz,1)};
 // Alle Feuerstellen der Welt stehen in W.feuer {x,y,z,k,an}. Das naechste brennende leuchtet in uFeuer[0], mit vier Lichtern die zwei folgenden in [2] und [3]
 // Fackeln der Mitspieler stehen in W.fackeln (mitspieler.js): Sie leuchten nur und waermen nicht. Das Feuer in der Naehe behaelt den ersten Platz
 const fF={};let t0=0;
 L.schritt=(t,nacht)=>{eig.an=!!L.an;if(P){const q=K.C.position;fernesFeuer({P,dunkel:nacht},fF,lx,fy,lz,L.an&&L.f&&!K.innen?Math.hypot(q.x-lx,q.z-lz):0,Math.min(.1,Math.max(0,t-t0)));t0=t}const F=U.uFeuer.value,c=K.C.position,ab=q=>(q.x-c.x)**2+(q.z-c.z)**2;
  let nah=W.feuer.length>1?W.feuer.filter(q=>q.an&&q.k>0).sort((a,b)=>ab(a)-ab(b)):W.feuer.filter(q=>q.an);
  if(W.fackeln?.length){const fk=W.fackeln.filter(q=>q.an).sort((a,b)=>ab(a)-ab(b));if(fk.length)nah=nah[0]&&ab(nah[0])<1600?[nah[0],...fk,...nah.slice(1)]:[...fk,...nah]}
  const setze=(v,q,p)=>{if(!q){v.set(0,-99,0,0);return}const fl=.82+.12*Math.sin(t*11+p)+.10*Math.sin(t*17.3+1+p)+.07*Math.sin(t*29+2+p);v.set(q.x+Math.sin(t*9+p)*.03,q.y,q.z,fl*q.k*(q.fackel?1:1+.6*nacht))};
  setze(F[0],nah[0],0);if(Q.licht){setze(F[2],nah[1],2.1);setze(F[3],nah[2],4.4);setzeLichter(nah.slice(3),c,t,nacht)}};
 return L}

// ---------- Trümmer ----------
// Das geplünderte Lager der Sippe: zerstreutes Holz, heruntergerissene Häute, umgekippte Körbe, zerbrochene Speere und steckende Pfeile.
// Liegt bis zum nächsten Tag. krieger.js ruft baueTruemmer nach einer Niederlage und setzt die Gruppe ein, wenn niemand hinsieht.
export function baueTruemmer(W,saat=1){
 const[lx,lz]=W.lager,R=zufall(saat*131+7),y=(x,z)=>W.hoehe(lx+x,lz+z),f=new Form,h=new Form,G=new T.Group;
 const{matte,korb}=kleinkram({R,y});
 // freie Stelle um das Feuer: nicht in einem Zelt, nicht in der Glut
 const platz=(r0,r1,frei)=>{
  for(let i=0;i<40;i++){
   const a=R()*6.283,r=r0+(r1-r0)*R(),x=Math.cos(a)*r,z=1+Math.sin(a)*r;
   if(W.sperren.every(q=>Math.hypot(q[0]-lx-x,q[1]-lz-z)>q[2]+frei))return[x,z]}
  return null};
 const liegt=(x,z,w,l,r,c,m,hoch=0)=>{
  const dx=Math.cos(w)*l/2,dz=Math.sin(w)*l/2;
  f.rohr([v3(x-dx,y(x-dx,z-dz)+r,z-dz),v3(x,y(x,z)+r*1.1+hoch*.4,z),v3(x+dx,y(x+dx,z+dz)+r+hoch,z+dz)],[r*1.05,r,r*.9],c,m,{seg:8,sub:4,rau:.05,uv:.2})};
 // Feuerholz, weit verstreut
 for(let i=0;i<17;i++){const p=platz(2.2,8.5,.3);if(p)liegt(...p,R()*6.28,.55+R()*.45,.045+R()*.03,[1.05,.95,.85],RI,i%5?0:.10)}
 // Stangen, von denen die Haeute gerissen wurden
 for(let i=0;i<4;i++){const p=platz(4,8.5,1);if(p)liegt(...p,R()*6.28,1.7+R()*.6,.03,[1.1,1,.9],RI,i%2?.16:0)}
 for(let i=0;i<5;i++){const p=platz(2.8,8,.8);if(p)matte(h,...p,.45+R()*.3,.35+R()*.25,R()*6.28,[[1,.8,.62],[.8,.62,.48],[1.2,1.02,.84]][i%3])}
 // Koerbe: einer steht noch, daneben liegt, was darin war
 for(let i=0;i<3;i++){
  const p=platz(3,7,.5);if(!p)continue;
  const g=y(...p),w=R()*6.28,r=.19+R()*.05,q=[0,.33,.66,1].map(t=>v3(p[0]+Math.cos(w)*t*.34,g+r*(.82+.18*t),p[1]+Math.sin(w)*t*.34));
  if(i)f.rohr(q,t=>r*(.72+.30*Math.sin(t*2.2)),[.42,.29,.15],0,{seg:14,sub:9,rau:.06,deckel:0});else korb(f,...p,r,.26);
  for(let k=0;k<9;k++){const a=w+(R()-.5)*1.5,d=.45+R()*.6,x=p[0]+Math.cos(a)*d,z=p[1]+Math.sin(a)*d,b=.022+R()*.02;f.rohr([v3(x,y(x,z)+.004,z),v3(x+.01,y(x,z)+b*1.7,z)],[b,b*.7],i%2?[.34,.07,.06]:[.36,.24,.13],0,{seg:7,sub:2})}}
 // zerbrochene Speere: zwei Haelften im Winkel
 for(let i=0;i<4;i++){
  const p=platz(4,10,.4);if(!p)continue;
  const w=R()*6.28,k=w+2.5+R()*.5,x=p[0]+Math.cos(k)*.62,z=p[1]+Math.sin(k)*.62;
  liegt(...p,w,1.15,.014,C.holz,0,.05);liegt(x,z,k,.85,.014,C.holz,0);
  const e=v3(p[0]+Math.cos(w)*.56,y(p[0]+Math.cos(w)*.56,p[1]+Math.sin(w)*.56)+.07,p[1]+Math.sin(w)*.56);
  f.klinge(e,v3(Math.cos(w),0,Math.sin(w)),v3(-Math.sin(w),0,Math.cos(w)),.16,.05,.013,9+i)}
 // steckende Pfeile
 for(let i=0;i<11;i++){
  const p=platz(5,12,.3);if(!p)continue;
  const d=v3((R()-.5)*1.1,1,(R()-.5)*1.1).normalize(),o=v3(p[0],y(...p),p[1]).addScaledVector(d,-.06),e=o.clone().addScaledVector(d,.64);
  f.rohr([o,e],.0065,C.hell,0,{seg:5});
  for(let k=0;k<3;k++){const a=k*2.09,n=v3(Math.cos(a),0,Math.sin(a)).addScaledVector(d,-(Math.cos(a)*d.x+Math.sin(a)*d.z)).normalize();f.feder(e.clone().addScaledVector(d,-.02),d.clone().negate(),n,.12,.018,k?C.feder:C.feder2)}}
 G.add(teil(f,werkstoff(W),0,1,3),teil(h,werkstoff(W),0,1,3));
 G.position.set(lx,0,lz);
 return G}
