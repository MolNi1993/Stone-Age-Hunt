// Bausteine fuer den zweiten Teil der Kampagne (kapitel2.js): kleine Lager mit Leuten, Fundstellen am Boden, jemanden fuehren, gemeinsam reisen.
// Alles hier gehoert nur der Geschichte und verschwindet, sobald der Spieler weit weg ist. Der Stand selbst steht in st.kapitel.
import {T} from './kern.js';import {Form,C as F_,v3,teil,zufall,werkstoff} from './form.js';import {bausatz,kleinkram,RI,LE} from './lager.js';import {Heim} from './fremdleute.js';import {LagerWege} from './wege.js';
import {drinnen,inTiefe} from './modus.js';import {V5} from './anschluss.js';import {gemeint} from './sippe.js';
const PI=Math.PI,hyp=Math.hypot,BAUT=300,RAEUMT=360,KOERPER=150,FORT=180;

// ---------- Ein kleines Lager ----------
// o: {id, x,z, tor (Blickrichtung zum Weg), zelte:[[Winkel ab Tor, Abstand, Halbmesser, Hoehe]], farbe, gestell: Trockengestell, kajak, matten, leute:[{d, tag:[Ort,Tun], nacht}]}
export class Schauplatz{
 constructor(C,leute,o){Object.assign(this,o);this.C=C;this.F=leute;this.L=null;this.bau=null;this.planT=0;this.fort=new Set}
 get weit(){return hyp(this.C.J.p.x-this.x,this.C.J.p.z-this.z)}
 punkt(w,r){const a=this.tor+w;return[Math.sin(a)*r,Math.cos(a)*r]}
 *form(){
  const{S,W}=this.C,lx=this.x,lz=this.z,R=zufall(this.saat||31),f=new Form,h=new Form,g=new Form,steine=[],herd=[],kreise=[],orte={},kahl=[[lx,lz,6]],y=(x,z)=>W.hoehe(lx+x,lz+z);
  const stein=(...a)=>steine.push(a),{stange,zeltNach}=bausatz(W,{lx,lz,R,f,h,stein,kreis:(x,z,r)=>kreise.push([x,z,r])}),{matte,klotz,korb}=kleinkram({R,y});
  // Feuer
  const fy=y(0,0);for(let i=0;i<12;i++){const a=i/12*2*PI;herd.push(['fels'+(i%3===0?1:0),lx+Math.cos(a)*.72,lz+Math.sin(a)*.72,.13+R()*.06,R()*6,.05,.9])}
  f.platte((u,v)=>{const a=u*2*PI,r=v*.6;return v3(Math.cos(a)*r,fy+.09*(1-v*v)+.02,Math.sin(a)*r)},24,6,(u,v)=>[1.4*(1-v*v),1,1],6);
  for(let i=0;i<8;i++){const a=i/8*2*PI+R()*.4;f.rohr([v3(Math.cos(a)*.6,fy+.03,Math.sin(a)*.6),v3(Math.cos(a+.1)*.12,fy+.34+R()*.12,Math.sin(a+.1)*.12)],[.055,.045],i%3?[.9,.9,.9]:[.9,.5,1],i%3?RI:6,{seg:9,sub:8,uv:.3,rau:.06})}
  kreise.push([0,0,.95]);yield;
  // Zelte, Tueren zum Feuer
  let i=0;for(const[w,r,br,ho]of this.zelte){const[x,z]=this.punkt(w,r);yield*zeltNach(x,z,br,ho,Math.atan2(-z,-x),.9,{farbe:this.farbe,nu:100,nv:24});kahl.push([lx+x*.92,lz+z*.92,2.4]);
   const a=Math.atan2(x,z),t=r-br-.9;orte['zelt'+i]={x:Math.sin(a)*(r-.6),z:Math.cos(a)*(r-.6),yaw:a+PI,tat:'schlaf',tuer:[Math.sin(a)*t,Math.cos(a)*t]};i++;yield}
  // Sitzfelle rund ums Feuer, das erste dem Tor gegenueber
  const n=this.leute.length+1;for(let k=0;k<n;k++){const w=PI+(k-(n-1)/2)*(4.4/n),[x,z]=this.punkt(w,1.95);matte(f,x,z,.5,.42,this.tor+w,(this.farbe||[1,.85,.7]).map((q,j)=>q*[1,.86,.70][j]));orte['fell'+k]={x,z,yaw:this.tor+w+PI,tat:'boden'};const[a,b]=this.punkt(w,3.2);orte['rund'+k]={x:a,z:b,yaw:this.tor+w+PI,tat:'steh'}}
  {const[x,z]=this.punkt(.5,3.1);orte.gast={x,z,yaw:this.tor+.5,tat:'steh'};const[a,b]=this.punkt(0,5.6);orte.tor={x:a,z:b,yaw:this.tor,tat:'steh'}}
  // Arbeitsplaetze
  {const[x,z]=this.punkt(1.75,4.1),[a,b]=this.punkt(1.75,3.6);klotz(f,x,z,.21,.42);kreise.push([x,z,.25]);orte.werk={x,z,yaw:this.tor+1.75+PI,tat:'schnitz',h:.42,ax:a,az:b};const[c,d]=this.punkt(-1.9,4.0);matte(f,c,d,.6,.5,this.tor,[.95,.8,.62]);orte.naeh={x:c,z:d,yaw:this.tor-1.9+PI,tat:'naeh'}}
  for(const[w,r]of[[1.2,4.6],[-1.3,4.9],[2.6,4.4]]){const[x,z]=this.punkt(w,r);korb(f,x,z,.19+.05*R(),.26+.08*R());kreise.push([x,z,.24])}
  yield;
  // Gestell mit Fleisch- oder Fischstreifen
  if(this.gestell){const[ax,az]=this.punkt(-.75,5.4),[bx,bz]=this.punkt(-1.15,5.4),A=v3(ax,0,az),B=v3(bx,0,bz);for(const q of[A,B]){const gy=y(q.x,q.z),m=v3(B.z-A.z,0,A.x-B.x).normalize();for(const s of[-1,1])stange(v3(q.x+m.x*.45*s,gy-.1,q.z+m.z*.45*s),v3(q.x-m.x*.1*s,gy+1.75,q.z-m.z*.1*s),.028);q.y=gy+1.55;kreise.push([q.x,q.z,.4])}
   stange(A.clone().lerp(B,-.1),A.clone().lerp(B,1.1),.026);for(let k=0;k<11;k++){const o=A.clone().lerp(B,.07+k*.086),l=.28+R()*.24,b=.035+R()*.025,p=R()*6;h.platte((u,v)=>v3(o.x+(B.x-A.x)*(u-.5)*b*1.2+Math.sin(v*5+p)*.02,o.y-v*l,o.z+(B.z-A.z)*(u-.5)*b*1.2+Math.cos(v*4+p)*.02),4,9,()=>[.40,.18,.12],1)}}
  if(this.mehr)yield*this.mehr({f,h,y,stange,matte,klotz,korb,R,kreise,orte,punkt:(w,r)=>this.punkt(w,r),RI,LE,F:F_});
  yield;
  const G=new T.Group,mat=S.mat,wind=S.matWind??=werkstoff(W,{wind:1});G.position.set(lx,0,lz);G.add(teil(yield*f.geoNach(),mat,0,1,3));yield;if(h.z)G.add(teil(yield*h.geoNach(),wind,0,1,3));G.traverse(o=>{if(o.isMesh)o.frustumCulled=true});G.add(...W.steinSatz(steine),...W.steinSatz(herd,1));
  return{G,orte,kreise,kahl,fy}}
 setze(b){
  const{S,W}=this.C,q={x:this.x,y:b.fy+.55,z:this.z,k:1.1,an:true,platz:this.id};this.L={...b,licht:q};S.K.D.add(b.G);W.feuer.push(q);this.L.f=S.P.feuer(this.x,b.fy+.16,this.z,1);
  W.sperren.push(...b.kreise.map(([x,z,r])=>Object.assign([this.x+x,this.z+z,r],{platz:this.id})));W.kahl('platz_'+this.id,b.kahl);W.rode('platz_'+this.id,[[this.x,this.z,11]]);S.K.fernNeu=W.neu=true;
  this.heim=new Heim(S,'platz_'+this.id,{x:this.x,z:this.z,wege:new LagerWege(W,{x:this.x,z:this.z,seite:36}),ort:n=>typeof n==='object'?n:this.L.orte[n]||this.L.orte.gast,zelt:()=>'zelt0'});this.heim.gruss=P=>this.gruss?.(P);this.heim.wahl=(P,A)=>this.wahl?.(P,A);this.planT=0}
 async fertig(){if(this.L)return;this.bau??=this.form();for(;;){const t=performance.now();let r;do r=this.bau.next();while(!r.done&&performance.now()-t<30);if(r.done){this.bau=null;this.setze(r.value);return}await new Promise(f=>setTimeout(f,0));if(!this.bau)return}}
 raeume(){
  this.bau=null;const l=this.L;if(!l)return;this.L=null;const{S,W}=this.C;for(const e of this.leute){const P=this.F.von(e.d.id);if(P&&P.heim===this.heim)this.F.weg(P)}this.heim=null;
  for(const m of[...l.G.children])for(const o of[m,...m.children])o.geometry?.dispose();l.G.clear();l.G.removeFromParent();W.feuer=W.feuer.filter(q=>q.platz!==this.id);S.P.sys=S.P.sys.filter(s=>s.st!==l.f);W.sperren=W.sperren.filter(q=>q.platz!==this.id);W.kahl('platz_'+this.id,[]);W.rode('platz_'+this.id,[]);S.K.fernNeu=W.neu=true}
 plane(){
  const h=this.C.S.Uhr.stunde,Pl=this.heim.plan;Pl.clear();
  this.leute.forEach((e,i)=>{if(e.da&&!e.da())return;const schlaf=!e.wach?.()&&(h<6||h>=22.5),abend=h<8||h>=18.5||h>=12&&h<13;Pl.set(e.d.id,schlaf?{ort:'zelt'+i%this.zelte.length,tat:'schlaf'}:e.bleibt?{ort:e.tag[0],tat:e.tag[1]}:abend?{ort:'fell'+i,tat:i%2?'bodenEss':'boden'}:{ort:e.tag[0],tat:e.tag[1]})})}
 stelle(sofort){
  const F=this.F,S=this.C.S,d=this.weit;for(const e of this.leute){const P=F.von(e.d.id);if(d>FORT||e.da&&!e.da()){/* wer gerade mit dem Spieler unterwegs ist, gehoert nicht hierher */if(P&&P.heim===this.heim)F.weg(P);continue}if(P||d>KOERPER||S.Ko.von(e.d.id))continue;
   const z=this.heim.plan.get(e.d.id);if(!z||z.tat==='schlaf')continue;if(sofort){F.holT=0;S.Ko.bild=-1}const o=this.heim.ort(z.ort),Q=F.hole(e.d,this.heim,this.x+o.x,this.z+o.z,o.yaw);if(!Q){if(!sofort)return;continue}
   Q.gast='kapitel';if(Q.huelle){Q.huelle.sicher=1;Q.huelle.nurVon=Q.huelle}Q.stelle(z);if(!sofort)return}}
 sofort(){if(!this.L)return;this.plane();this.stelle(true)}
 schritt(dt){
  const d=this.weit;if(this.L){if(d>RAEUMT){this.raeume();return}
   if((this.planT-=dt)<=0){this.planT=2;this.plane();for(const e of this.leute){const P=this.F.von(e.d.id),z=this.heim.plan.get(e.d.id);if(P&&z&&!P.redend){if(P.befehl)continue;P.soll=z}}}
   /* den Wechsel des Platzes gehen sie selbst (fremdleute.js, waehle) */this.stelle(false)}
  else if(d<BAUT&&!drinnen(this.C.J.p)){this.bau??=this.form();const t=performance.now();let r;do r=this.bau.next();while(!r.done&&performance.now()-t<2.2);if(r.done){this.bau=null;this.setze(r.value);this.sofort()}}}
}

// ---------- Fundstellen ----------
// Dinge am Boden, die etwas verraten. Formen sind mit Absicht schlicht: ein paar Knochen, ein Fellfetzen, Kratzer im Holz, eine Schale
// Brocken des Baus: Form, x, z, Groesse, Drehung, wie tief im Boden, Neigung mit dem Hang, Hoehe
const BROCKEN=[['fels12',-1.06,-.12,1.02,.3,.07,.5],['fels12',1.10,-.20,1.08,2.5,.07,.5],['fels7',.10,-1.30,.72,2.9,.10,.6],['fels11',.03,-.10,1.12,.10,.05,.25,.60],['fels10',-1.75,.85,.60,2.2,.06,.8],['fels10',1.95,.62,.45,.6,.05,.8],['fels11',.62,-.62,.70,1.3,.05,.3,.62]];
const DING={
 knochen(f,R,y,_,dz=0){for(let i=0;i<5;i++){const a=R()*6.28,r=.05+R()*.28,b=R()*6.28,l=.10+R()*.12,x=Math.cos(a)*r,z=Math.sin(a)*r;f.rohr([v3(x-Math.cos(b)*l,y(x,z)+.02,dz+z-Math.sin(b)*l),v3(x,y(x,z)+.03,dz+z),v3(x+Math.cos(b)*l,y(x,z)+.02,dz+z+Math.sin(b)*l)],[.022,.012,.021],F_.knochen,2,{seg:8,sub:4})}},
 fell(f,R,y,o){kleinkram({R,y}).matte(f,0,0,.34,.25,R()*6,[.42,.30,.20])},
 // getrocknete Fleischstreifen: flach, an den Enden eingerollt, ungleich breit
 streifen(f,R,y){for(let i=0;i<6;i++){const a=R()*6.28,l=.13+R()*.13,b=.016+R()*.014,x=(R()-.5)*.55,z=(R()-.5)*.55,p=R()*6,k=.10+R()*.25,c=Math.cos(a),s=Math.sin(a),h=[.15+R()*.06,.055,.036];
  f.platte((u,v)=>{const q=(v-.5)*2,w=(u-.5)*2*b*(1-.45*q*q+.18*Math.sin(v*9+p)),e=q*l*(1-.12*k*q*q),m=Math.sin(v*4+p)*.018,X=x+c*e-s*(w+m),Z=z+s*e+c*(w+m);return v3(X,y(X,Z)+.012+k*.16*q*q*q*q+.006*Math.sin(v*11+p)+.010*Math.cos(u*3.1+p),Z)},4,14,(u,v)=>{const d=.75+.4*Math.abs(Math.sin(v*17+u*5+p));return h.map(q=>q*d)},1)}},
 // Bau unter Felsbrocken: zwei Steine, ein dritter liegt quer darueber, dazwischen ein dunkles Loch; davor aufgewuehlte Erde (lege: kahl) und die Reste
 bau(f,R,y){
  f.platte((u,v)=>{const a=(u-.5)*PI,r=.66*v,x=Math.sin(a)*r;return v3(x,y(x,-.1)-.04+Math.cos(a)*r*1.15,-.12-.25*(1-v))},14,5,()=>[.003,.002,.0015],0);
  DING.knochen(f,R,(x,z)=>y(x-.35,z+1.05)+.01,0,1.05);const g={platte:(F,...r)=>f.platte((u,v)=>{const q=F(u,v);q.z+=.95;q.x+=.42;return q},...r)};DING.streifen(g,R,(x,z)=>y(x+.42,z+.95)+.01);
  return BROCKEN},
 // kleine Feuerstelle: Aeste, die sich in der Mitte treffen, und ein Kranz kleiner Steine
 holz(f,R,y){for(let i=0;i<7;i++){const a=i*.9+R()*.4,l=.34+R()*.16,x=Math.sin(a)*l,z=Math.cos(a)*l;f.rohr([v3(x,y(x,z)+.02,z),v3(x*.5,y(x*.5,z*.5)+.09,z*.5),v3(-x*.10,y(0,0)+.17+R()*.05,-z*.10)],[.034,.030,.018],i%3?[.085,.058,.038]:[.022,.018,.015],0,{seg:7,sub:3,rau:.07})}
  return Array.from({length:9},(_,i)=>{const a=i*.698+R()*.2;return['fels'+(10+i%3),Math.sin(a)*.56,Math.cos(a)*.56,.13+R()*.05,R()*6,.03,.6]})},
 schale(f,R,y){const n=9;f.platte((u,v)=>{const a=u*2*PI,r=.05+v*.13;return v3(Math.cos(a)*r,y(0,0)+.02+v*v*.10,Math.sin(a)*r)},n*2,6,()=>[.46,.32,.20],1);f.rohr([v3(.25,y(0,0)+.02,.05),v3(.45,y(0,0)+.03,.16)],[.013,.010],F_.knochen,2,{seg:6,sub:3})},
 dung(f,R,y){for(let i=0;i<34;i++){const a=R()*6.28,r=Math.sqrt(R())*.24,x=Math.cos(a)*r,z=Math.sin(a)*r,g=.013+R()*.008,h=Math.max(0,.030-r*.13)*(i%3),b=R()*6.28,d=.7+R()*.5;f.rohr([v3(x-Math.cos(b)*g*1.5,y(x,z)+g*.8+h,z-Math.sin(b)*g*1.5),v3(x,y(x,z)+g*.95+h,z),v3(x+Math.cos(b)*g*1.5,y(x,z)+g*.8+h,z+Math.sin(b)*g*1.5)],[g*.35,g,g*.35],[.17*d,.12*d,.075*d],0,{seg:7,sub:3})}}};
export class Funde{
 constructor(C){this.C=C;this.L=[]}
 // L: [{x,z,ding,spur:[Art,Groesse]|null}], n: so viele sind schon gesehen
 lege(L){this.weg();const{S,W}=this.C;L.forEach((q,i)=>{const f=new Form,R=zufall(91+i*7),y0=W.hoehe(q.x,q.z),y=(x,z)=>W.hoehe(q.x+x,q.z+z)-y0;const st=(DING[q.ding]||DING.knochen)(f,R,y,q),m=teil(f.geo(),S.mat,0,1,3);m.position.set(q.x,y0,q.z);m.frustumCulled=true;S.K.D.add(m);const dazu=Array.isArray(st)?W.steinSatz(st.map(s=>[s[0],s[1]+q.x,s[2]+q.z,...s.slice(3)])):[];if(dazu.length)S.K.D.add(...dazu);this.L.push({q,m,dazu})});for(const q of L)if(q.ding==='bau')for(const[x,z,r]of[[-1.1,-.1,.75],[1.15,-.2,.8],[.05,-.9,.8]])W.sperren.push(Object.assign([q.x+x,q.z+z,r],{platz:'kapfund'}));W.kahl('kapfund',L.filter(q=>q.ding==='bau').map(q=>[q.x,q.z+.7,1.7]));S.K.fernNeu=W.neu=true;this.stand=L}
 // die Spur laeuft von Stelle zu Stelle, bei q.weg ueber die Punkte dazwischen
 spuren(L,von=0){const S=this.C.S;for(let i=von;i<L.length-1;i++){const s=L[i].spur;if(!s)continue;const Q=[[L[i].x,L[i].z],...L[i].weg||[],[L[i+1].x,L[i+1].z]];let k=0,rest=1.2;for(let j=0;j<Q.length-1;j++){const[ax,az]=Q[j],[bx,bz]=Q[j+1],l=hyp(bx-ax,bz-az),w=Math.atan2(bx-ax,bz-az);let d=rest;for(;d<l-(j===Q.length-2?.8:0);d+=s[2]||.62,k++){if(k%9>6)continue;const m=Q.length>2?0:Math.sin(d*.21+i)*1.1,q=(k%2?.5:-.5)*s[1]*2.2+m;S.Sp.neu(s[0],ax+Math.sin(w)*d+Math.cos(w)*q,az+Math.cos(w)*d-Math.sin(w)*q,w+(Q.length>2?0:Math.cos(d*.21+i)*.2),s[1])}rest=d-l}}}
 weg(){for(const e of this.L)for(const m of[e.m,...e.dazu]){m.geometry.dispose();m.removeFromParent()}if(this.stand?.some(q=>q.ding==='bau')){const W=this.C.W;W.sperren=W.sperren.filter(q=>q.platz!=='kapfund');W.kahl('kapfund',[]);this.C.W.neu=true}this.L=[];this.stand=null}}

// ---------- Jemanden fuehren ----------
// P geht dem Spieler auf dessen eigener Spur nach. Durch Seil und Hoehlenausgang kommt er mit
export class Folge{
 constructor(C){this.C=C;this.Sp=[];this.P=null;this.raum='';this.T=null}
 wo(){const p=this.C.J.p;return inTiefe(p)?'t':drinnen(p)?'h':'d'}
 nimm(P){this.P=P;this.Sp=[];this.raum=this.wo();this.T=null;P.befehl=null;P.marschiere({s:0,seite:0,v:2,ort:()=>this.ziel(P)})}
 // Punkt, zu dem P jetzt geht: der naechste seiner Spur, der noch nicht erreicht ist; steht der Spieler nah, bleibt P stehen
 ziel(P){
  const J=this.C.J,p=P.p,d=hyp(p.x-J.p.x,p.z-J.p.z),m=P.marschiert,S=this.Sp;m.v=Math.min(4.1,1.35+Math.max(0,d-2.2)*.55);
  if(d<2.3||J.leben<=0){S.length=0;return{x:p.x,z:p.z,yaw:Math.atan2(J.p.x-p.x,J.p.z-p.z)}}
  while(S.length>1&&hyp(S[0][0]-p.x,S[0][1]-p.z)<.7)S.shift();const q=S[0];if(!q)return{x:p.x,z:p.z,yaw:P.yaw};
  // naeher als sechs Meter bleiben, sonst springt marsch() hin
  const e=hyp(q[0]-p.x,q[1]-p.z),k=Math.min(1,4/(e||1));return{x:p.x+(q[0]-p.x)*k,z:p.z+(q[1]-p.z)*k,yaw:P.yaw}}
 // hol(x,z,yaw): stellt den Koerper hin, wenn der Raum gewechselt hat oder er zu weit zurueckblieb
 schritt(dt,hol){
  const{J,S}=this.C,P=this.P,w=this.wo(),l=this.Sp.at(-1);if(!l||hyp(l[0]-J.p.x,l[1]-J.p.z)>.8)this.Sp.push([J.p.x,J.p.z]);if(this.Sp.length>90)this.Sp.shift();
  if(P&&w===this.raum&&P.k&&S.Ko.von(P.name)===P.k&&hyp(P.p.x-J.p.x,P.p.z-J.p.z)<34){this.T=null;return}
  this.T=(this.T??1.4)-dt;if(this.T>0||S.Orte.gang||J.leben<=0||J.schw)return;
  // schraeg hinter den Spieler, wo Platz ist
  for(const a of[.6,-.6,0,1.3,-1.3,2.4,PI]){const x=J.p.x+Math.sin(J.yaw+a)*1.6,z=J.p.z+Math.cos(J.yaw+a)*1.6;if(w!=='d'){const R=S.Orte.raum;if(!(w==='t'?S.Orte.tiefe:R)?.raumBei?.(x,z))continue}else if(S.W.hoehe(x,z)<.2)continue;const Q=hol(x,z,Math.atan2(J.p.x-x,J.p.z-z));if(Q)this.nimm(Q);return}}
 aus(){const P=this.P;if(P?.marschiert)P.ankommen(null);this.P=null;this.Sp=[];this.T=null}}

// ---------- Gemeinsam unterwegs ----------
// Schwarzblende, hin, Stunden vergehen, wer mitgeht, steht daneben
export async function reise(C,x,z,yaw,stunden,vorher){
 const{J,W,S,Lb}=C;Lb.schluss(1);await C.schwarz(true,700);
 try{if(W.springeWeich)await W.springeWeich(x,z);J.setze(x,z,yaw);J.pit=0;Lb.vergeh(stunden);await vorher?.();V5.alle('erwacht');for(const P of S.Si.L)if(P.folge)S.Si.zumir(P)}
 finally{S.K.lumNeu=true;C.sichern();Lb.G.sperren();await C.schwarz(false,900)}}
export const naechste=(leute,J,r=2.6)=>{let b=null,bw=9;for(const P of leute.M.values()){if(P.t.weit||P.hoehe||P.stumm)continue;const w=gemeint(J,P,r);if(w<bw){bw=w;b=P}}return b};
