// Menschen auf der Buehne: Bewegung je Bild, Detailstufen, Fallen und Liegen, Waffen in der Hand und am Boden, Nahkampf.
// Buehne reicht die oeffentlichen Teile durch: S.falle, S.aufstehen, S.bewaffne, S.waffeWeg, S.ziele, S.schlage, S.schiesse.
import {T,U,Q} from './kern.js';import {MenschSturz} from './menschsturz.js';import {sehnenpunkt,parteiVon} from './kampf.js';import {loslassen} from './klettern.js';import {geschont} from './personen.js';
import {Form,C,v3,teil,werkstoff,speerForm,bogenForm,keulenForm,beilForm,pfeilForm} from './form.js';import {dolchForm,wurfholzForm,blasrohrForm,schleuder22Form} from './waffenform.js';
const V=T.Vector3,kl=T.MathUtils.clamp,ss=T.MathUtils.smoothstep,mi=T.MathUtils.lerp;
const _a=new V,_b=new V,_c=new V,_x=new V,_y=new V,_z=new V,_q=new T.Quaternion,_m=new T.Matrix4,OBEN=new V(0,1,0),VORN=new V(0,0,-1);
// Waffen: Enden im Raum der Waffe (Spitze, Griffende) und Dicke, damit sie am Boden richtig liegen
const WAFFE={speer:{form:speerForm,e:[[0,0,-1.08],[0,0,1.08]],r:.016},bogen:{form:bogenForm,e:[[0,.72,0],[0,-.72,0]],r:.018},
 keule:{form:keulenForm,e:[[0,0,-.58],[0,0,.13]],r:.034},axt:{form:beilForm,e:[[0,0,-.52],[0,0,.14]],r:.022},
 dolch:{form:dolchForm,e:[[0,0,-.23],[0,0,.09]],r:.016},wurfholz:{form:()=>wurfholzForm(0),e:[[0,.17,-.47],[0,0,.11]],r:.022},blas:{form:blasrohrForm,e:[[0,0,-1.30],[0,0,.02]],r:.017},stein:{form:()=>schleuder22Form(1),e:[[0,0,-.62],[0,0,0]],r:.02}};
const LIEGEN=8,DINGE=16;

export class Figuren{
 constructor(S){this.S=S;this.L=[];this.dinge=[];this.F=new T.Frustum;this.i=0;this.geo={}}
 leer(){for(const d of this.dinge)this.S.K.S.remove(d.m);this.dinge=[];this.L=[]}

 // ---- Waffen ----
 // 'speer' | 'bogen' | 'keule' | 'axt' | null. Der Bogen bekommt Sehne und Pfeil, t.spann 0..1 zieht ihn
 bewaffne(t,art){
  if(t.w)this.S.K.S.remove(t.w);
  t.w=null;t.wa=art||null;t.sehne=null;
  if(!art)return null;
  const S=this.S,w=WAFFE[art],b=art==='bogen',mat=b?werkstoff(S.W,{bogen:1}):S.mat;
  const m=t.w=teil(this.geo[art]??=w.form().geo(),mat,0,1,3);
  if(b){
   this.geo.sehne??=(()=>{const f=new Form;f.rohr([v3(0,0,0),v3(0,1,0)],.0019,C.sehne,4,{seg:5,sub:1,deckel:0});return f.geo()})();
   this.geo.pfeil??=pfeilForm().geo();
   const s=[1,-1].map(()=>{const q=teil(this.geo.sehne,S.mat,0);m.add(q);return q}),pf=teil(this.geo.pfeil,S.mat,0,1);
   m.add(pf);pf.visible=false;t.sehne={mat,s,pf};this.spanne(t,0)}
  S.K.S.add(m);return m}
 spanne(t,z){
  const q=t.sehne,[k,y0,z0,nz]=sehnenpunkt(z);
  q.mat.uniforms.uBieg.value=k;
  q.s.forEach((s,i)=>{const d=_a.set(0,(i?-1:1)*y0,z0-nz),l=d.length();s.position.set(0,0,nz);s.quaternion.setFromUnitVectors(OBEN,d.divideScalar(l));s.scale.set(1,l,1)});
  q.pf.visible=z>.03;q.pf.position.set(.012,.006,nz+.006)}
 // Auf der Leiter braucht er beide Haende: Die Waffe haengt schraeg auf dem Ruecken
 amRuecken(t){
  const w=t.w,m=_m.extractRotation(t.B.brust.matrixWorld),q=_q.setFromRotationMatrix(m),f=_f.set(-.42,.90,.05).normalize().applyQuaternion(q),bogen=!!t.sehne;
  t.punkt('brust',w.position,.45);w.position.add(_a.set(0,0,bogen?-.17:-.19).applyQuaternion(q));
  if(bogen){this.spanne(t,0);_y.copy(f);_z.set(0,0,-1).applyQuaternion(q);_z.addScaledVector(_y,-_y.dot(_z)).normalize();_x.crossVectors(_y,_z);w.quaternion.setFromRotationMatrix(_m.makeBasis(_x,_y,_z));return}
  w.position.addScaledVector(f,t.wa==='speer'?-.22:-.26);
  if(t.wa==='speer'){w.quaternion.setFromUnitVectors(VORN,f);return}
  _z.copy(f).negate();_y.set(0,0,-1).applyQuaternion(q);_x.crossVectors(_y,_z).normalize();_y.crossVectors(_z,_x);w.quaternion.setFromRotationMatrix(_m.makeBasis(_x,_y,_z))}
 // Waffe in die Hand legen (nach der Bewegung des Koerpers)
 halte(t,dt=1/60){
  if(t.sprosse){this.amRuecken(t);return}
  const w=t.w,d=t.richt,speer=t.wa==='speer';
  t.punkt(t.wa==='bogen'||!WAFFE[t.wa]?'vDL':'vDR',w.position,.55);
  const f=_f.set(d.x,d.y,d.z).applyAxisAngle(OBEN,t.g.rotation.y).normalize();
  if(speer){w.quaternion.setFromUnitVectors(VORN,f);const z=this.stoesst(dt,t,f);w.position.addScaledVector(f,t.vers-z)}
  else if(t.wq)w.quaternion.copy(t.wq);
  else if(t.sehne){
   // aufrecht in Schussrichtung, leicht verkantet; ungespannt haengt er schraeg nach vorn
   this.spanne(t,t.spann||0);
   _y.copy(OBEN).addScaledVector(f,-f.y).normalize().applyAxisAngle(f,.16);_z.copy(f).negate();_x.crossVectors(_y,_z);
   w.quaternion.slerp(_q.setFromRotationMatrix(_m.makeBasis(_x,_y,_z)),t.wq0?.35:1);t.wq0=1}
  else if(!WAFFE[t.wa]||t.wa==='bogen')w.rotation.set(0,t.g.rotation.y+Math.PI,d.x*.3);
  else{
   // Hiebwaffe: die Schneide zeigt nach vorn unten
   _y.set(0,-.55,.85).applyAxisAngle(OBEN,t.g.rotation.y);_y.addScaledVector(f,-_y.dot(f));
   if(_y.lengthSq()<1e-3)_y.set(1,0,0).addScaledVector(f,-f.x);
   _y.normalize().negate();_z.copy(f).negate();_x.crossVectors(_y,_z);w.quaternion.setFromRotationMatrix(_m.makeBasis(_x,_y,_z));/* das Rohr beginnt hinter der Hand, am Mund */if(t.wa==='blas')w.position.addScaledVector(f,-.17)}}
 // Speerstoss: Die Spitze bleibt im Koerper des Gegners, statt hinten wieder herauszukommen. Dafuer gleitet der Schaft durch die Haende zurueck.
 // Nur fuers Auge, Treffer und Schaden rechnet schlage. w.position steht noch auf der Hand; liefert, wie weit der Schaft zurueck muss
 stoesst(dt,t,f){
  const h=t.huelle,K=h?.K,stich=K?.art==='stich';
  // im Stoss bleibt es bei dem Gegner, auf den er zielte, auch wenn der gerade faellt; bereitstehend haelt er die Spitze knapp vor ihm
  if(!stich||K.zeit<.1)t.stZiel=stich||K?.art==='bereit'?h.kopf?.F?.T:null;
  let z=0;
  if(t.stZiel?.treffer&&t.stZiel!==t){const a=_a.copy(t.w.position).addScaledVector(f,-.6),l=.6+t.vers+1.08,r=t.stZiel.treffer(a,_b.copy(a).addScaledVector(f,l));if(r)z=Math.max(0,l*(1-r.t)-(stich?mi(-.04,.12,ss(K.zeit,.20,.34)):-.04))}
  return t.stZu=Math.max(z,(t.stZu||0)-dt*2.5)}
 // Waffe loslassen: sie faellt als Ding zu Boden und bleibt liegen. Liefert {art,m,p,ruht} oder null
 waffeWeg(t,stoss=null){
  const art=t.wa,m=t.w;
  if(!m||!WAFFE[art]||!m.visible)return null;
  const w=WAFFE[art],s=t.sehne;if(s){this.spanne(t,0);t.sehne=null}
  t.w=null;t.wa=null;t.wq0=0;m.updateMatrixWorld(true);
  // Sie dreht sich aus der Hand: Das obere Ende kippt nach aussen (rechts vom Koerper) und in Richtung des Schlags. Ohne Schlag wird sie nur sanft hingelegt
  const v=this.tempo(t),y=t.g.rotation.y,sx=stoss?.x||0,sz=stoss?.z||0,E=w.e.map(q=>new V(...q).applyMatrix4(m.matrixWorld)),o=E[0].y>E[1].y?0:1,l=E[0].distanceTo(E[1]);
  let kx=(E[o].x-E[1-o].x)/l*1.4-Math.cos(y)*.8+sx*.12+(Math.random()-.5)*.7,kz=(E[o].z-E[1-o].z)/l*1.4+Math.sin(y)*.8+sz*.12+(Math.random()-.5)*.7;const kn=Math.hypot(kx,kz)||1;kx/=kn;kz/=kn;
  const u=(stoss?2.7:.9)*Math.pow(l,.4)*(.85+Math.random()*.4),s0=stoss?.45:.15,h0=stoss?.2+Math.random()*.4:0,h1=(Math.random()-.5)*(stoss?.9:.2);
  const e=E.map((p,i)=>{const k=i===o?u:-.25*u;return{p,v:new V(v.x+sx*.3-Math.cos(y)*s0+kx*k,h0+(i?h1:-h1),v.z+sz*.3+Math.sin(y)*s0+kz*k)}});
  const d={art,m,e,r:w.r,l:e[0].p.distanceTo(e[1].p),lok:new V(...w.e[0]).sub(_b.set(...w.e[1])).normalize(),mitte:new V(...w.e[0]).add(_b.set(...w.e[1])).multiplyScalar(.5),
   q0:m.quaternion.clone(),d0:new V,p:new V,t:0,ruht:0,kx,kz};
  d.d0.subVectors(e[0].p,e[1].p).normalize();this.dinge.push(d);
  while(this.dinge.length>DINGE)this.nimmDing(this.dinge[0]);
  return d}
 nimmDing(d){this.S.K.S.remove(d.m);const i=this.dinge.indexOf(d);if(i>=0)this.dinge.splice(i,1);return d.art}
 tempo(t){const y=t.g.rotation.y;return _c.set(Math.sin(y)*(t.v||0),0,Math.cos(y)*(t.v||0))}
 // Stab aus zwei Enden: Schwerkraft, Boden, Reibung
 ding(d,dt){
  const W=this.S.W,[a,b]=d.e;d.t+=dt;let v=0,auf=0,mitte=0;
  for(const e of d.e){
   e.o=(e.o||new V).copy(e.p);e.v.y-=9.81*dt;e.p.addScaledVector(e.v,dt)}
  for(let i=0;i<4;i++){
   _a.subVectors(b.p,a.p);const l=_a.length(),k=(l-d.l)/l*.5;a.p.addScaledVector(_a,k);b.p.addScaledVector(_a,-k);
   for(const e of d.e){const h=W.hoehe(e.p.x,e.p.z)+d.r;if(e.p.y<h){e.p.y=h;e.auf=1}}
   // auf einer Kuppe liegt der Stab dazwischen auf
   for(const u of[.25,.5,.75]){const h=W.hoehe(mi(a.p.x,b.p.x,u),mi(a.p.z,b.p.z,u))+d.r-mi(a.p.y,b.p.y,u);if(h>-.002){mitte=1;if(h>0){const k=h/(1-2*u+2*u*u);a.p.y+=k*(1-u);b.p.y+=k*u}}}}
  // steht er auf einem Ende, kippt er um und bleibt nicht stehen
  const liegt=(a.auf?1:0)+(b.auf?1:0)+mitte,ho=a.p.y>b.p.y?a:b,steil=Math.abs(a.p.y-b.p.y)/d.l;
  if(liegt===1&&!ho.auf&&!mitte&&steil>.5){const k=5*dt*dt*ss(steil,.5,.8);ho.p.x+=d.kx*k;ho.p.z+=d.kz*k}
  for(const e of d.e){
   e.v.subVectors(e.p,e.o).divideScalar(dt);
   if(e.auf||mitte){const f=Math.exp(-dt*9);e.v.x*=f;e.v.z*=f;if(!e.war&&e.v0<-1.2)auf=Math.max(auf,-e.v0);e.v.y=Math.min(e.v.y,.25*Math.max(0,-(e.v0||0)));e.war=1}
   e.v0=e.v.y;e.auf=0;v=Math.max(v,e.v.lengthSq())}
  if(auf&&!d.ton){d.ton=1;this.S.ton?.spiel('treffer_holz',.35,a.p,d.art==='speer'?.9:1.15)}
  // Lage: Enden geben die Richtung, die Breitseite legt sich beim Liegen flach
  const r=_a.subVectors(a.p,b.p).normalize();
  _q.setFromUnitVectors(d.d0,r).multiply(d.q0).normalize();d.m.quaternion.copy(_q);d.q0.copy(_q);d.d0.copy(r);// von Schritt zu Schritt, sonst springt sie, wenn sie sich ueberschlaegt
  const n=W.normale(b.p.x,b.p.z,_b),f=ss(d.t,.25,.9);
  if(f>0){
   const flach=_x.set(1,0,0).applyQuaternion(_q);flach.addScaledVector(r,-flach.dot(r)).normalize();
   const z=_y.copy(n).addScaledVector(r,-n.dot(r));
   const zl=z.lengthSq();if(zl>.05){z.normalize();if(zl>.4)d.seite??=flach.dot(z)<0?-1:1;if((d.seite??(flach.dot(z)<0?-1:1))<0)z.negate();const w=Math.atan2(_z.crossVectors(flach,z).dot(r),flach.dot(z));d.m.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(r,w*f*ss(zl,.05,.5)))}}
  d.p.addVectors(a.p,b.p).multiplyScalar(.5);
  d.m.position.copy(d.p).sub(_c.copy(d.mitte).applyQuaternion(d.m.quaternion));
  if(d.t>1&&v<.004&&(liegt>1||mitte)||d.t>6)d.ruht=1}

 // ---- Fallen und Liegen ----
 // o: {zone, d Richtung des Treffers, wucht m/s, v Lauftempo, nieder 1: verletzt, lebt noch; bleibt 1: nicht wegraeumen}
 falle(t,{zone='Blut',d=null,wucht=1,v=t.v||0,nieder=0,bleibt=0,waffe=1}={}){
  loslassen(t);
  // wer schon verletzt daliegt und jetzt stirbt, hoert auf zu atmen
  if(t.fall){if(!nieder){t.nieder=0;t.bleibt=bleibt;t.stil=null}return t.fall}
  t.steht=null;
  const y=t.g.rotation.y,s=d?{x:d.x*wucht,z:d.z*wucht}:null;
  t.ding=waffe?this.waffeWeg(t,s||{x:0,z:0}):null;
  t.lieg??=0;t.nieder=nieder;t.bleibt=bleibt;t.stil=null;
  t.fall=new MenschSturz(t,this.S.W,{v:{x:Math.sin(y)*v,y:0,z:Math.cos(y)*v},zone,stoss:s});
  t.fall.glatt=U.uSchnee.value>.4;
  this.L.push(t);this.raeume();
  if(t.huelle?.K?.art)t.huelle.K.raeume();
  return t.fall}
 // hoechstens LIEGEN Koerper: der aelteste ohne bleibt geht zuerst, zuerst einer, den man nicht sieht
 raeume(){
  this.L=this.L.filter(t=>t.fall&&this.S.leute.includes(t));
  while(this.L.length>LIEGEN){
   const frei=this.L.slice(0,-1).filter(t=>!t.bleibt&&!t.nieder);if(!frei.length)return;
   this.weg(frei.find(t=>!t.sicht)||frei[0])}}
 // Koerper ganz entfernen, samt steckender Geschosse. Leute der Sippe raeumt die Sippe selbst weg
 weg(t){
  const S=this.S;this.L=this.L.filter(q=>q!==t);
  if(t.P&&S.Si?.fort){S.Si.fort(t.P);return}
  for(const g of[...S.Ge.L])if(g.halt?.T===t)S.Ge.weg(g);
  const i=S.leute.indexOf(t);if(i>=0)S.leute.splice(i,1);
  t.beiWeg?.();t.weg()}
 // vom Liegen ueber die Hocke wieder hoch, dauer s. Solange t.steht gesetzt ist, ruht t.tu; danach gehoert die Figur wieder ihrem Besitzer
 aufstehen(t,dauer=2.2){
  if(!t.fall)return;
  const f=t.fall,vorn=_a.set(0,0,1).applyQuaternion(f.F.q),kopf=_b.subVectors(f.K.c,f.H.c);
  // Blickrichtung nach dem Aufstehen: wer auf dem Ruecken liegt, setzt sich nach den Fuessen auf
  const k=vorn.y>0?-1:1,yaw=Math.atan2(kopf.x*k,kopf.z*k);
  t.merkeLage(dauer*.5);t.steht={z:0,dauer,vorn:vorn.y<=0};
  const g=t.g,alt=_q.copy(g.quaternion);g.rotation.order='YXZ';g.rotation.set(0,yaw,0);
  const um=g.quaternion.clone().invert().multiply(alt);
  t.ueber.q[0].premultiply(um);t.ueber.p.applyQuaternion(um);
  for(const n in t.k0)if(t.k0[n].e)t.B[n].position.subVectors(t.k0[n].a,t.k0[t.k0[n].e].a);
  t.B.brust.scale.set(1,1,1);t.fall=null;t.lieg=null;t.nieder=0;t.stil=null;t.v=0;t.pose={};t.hand={};t.hocke=0;t.sitzH=null;
  this.L=this.L.filter(q=>q!==t)}
 erhebe(dt,t){
  this.lider(dt,t,false);
  const u=t.steht,z=(u.z+=dt)/u.dauer,h=1-ss(z,.5,.97),b=1-ss(z,.62,.9);
  t.v=0;t.hocke=1.45*h;
  // die fallen gelassene Waffe kommt mit hoch
  if(z>.45&&t.ding){if(!t.w&&this.dinge.includes(t.ding))this.bewaffne(t,this.nimmDing(t.ding));t.ding=null}
  t.pose=z<.9?{kopf:[-.34*h,0,0]}:{};
  t.hand={};
  if(b>0){
   // erst am Boden abstuetzen, dann auf den Knien
   const k=ss(z,.42,.6),y=mi(.62,.50,h);
   t.hand.L=u.vorn?new V(mi(.24,.20,k),mi(.10,y,k),mi(.44,.36,k)):new V(.20,y,.36);
   t.hand.R=new V(mi(-.30,-.20,k),mi(.10,y,k),mi(u.vorn?.44:-.16,.36,k))}
  if(z>=1){t.steht=null;t.hocke=0;t.pose={};t.hand={}}}
 liege(dt,t){
  const S=this.S,f=t.fall,W=S.W;t.lieg+=dt;this.lider(dt,t,!(t.huelle?.um>0));
  if(!f.ruht){
   f.schritt(dt);
   const c=f.mitte;
   if(f.schlag>1&&f.zeit-(t.schl??-1)>.35){
    t.schl=f.zeit;const k=kl(f.schlag/4,.25,1),h=W.hoehe(c.x,c.z);
    if(h>-.05){const ue=f.grube?h+.06:undefined;U.uSchnee.value>.4?S.P.schnee(c.x,h,c.z,k,ue):S.P.staub(c.x,h,c.z,k*.8,undefined,ue);S.ton?.spiel('sturz',.7*k,c,1.18)}
    for(const w of S.tiere)w.hoere(c,14)}
   if(f.nass>.04&&!t.platsch){t.platsch=1;S.P.spritzer(c.x,0,c.z,.9);W.ring(c.x,c.z,1.2);S.ton?.spiel('platsch',.6,c)}}
  else if(t.nieder)this.atme(dt,t);
  // nur umgeworfen: kommt wieder hoch
  const u=t.huelle;if(u?.um>0&&!u.tot&&f.zeit>.8&&(u.um-=dt)<=0)this.aufstehen(t,1.9);
  t.bluten?.(dt);
  // Lache unter der Wunde
  const w=t.huelle?.wu;
  if(w&&f.zeit>1.4&&S.blutAn!==false&&W.hoehe(f.mitte.x,f.mitte.z)>.02&&(t.lg??0)<1){
   if(!t.lache){const p=t.wundeWelt(w,_a);t.lache=S.Sp.neu(0,p.x,p.z,Math.random()*6,.05)}
   else{t.lg=Math.min(1,(t.lg||0)+dt*.05);S.Sp.wachse(t.lache,.05+(t.nieder?.16:.27)*Math.sqrt(t.lg))}}}
 // Lider: wer bewusstlos oder tot liegt, hat die Augen zu; wer nur umgeworfen ist oder wieder aufsteht, macht sie auf
 lider(dt,t,zu){const l=t.lid;if(l)l.value=kl(l.value+(zu?dt/.7:-dt/.35),0,1)}
 // Verletzt am Boden: atmet, hebt ab und zu den Kopf, eine Hand sucht die Wunde
 atme(dt,t){
  const B=t.B;t.stil??={t:0,q:['brust','hals1','hals2','kopf','vAR','vBR','hBL'].map(n=>[n,B[n].quaternion.clone()])};
  const s=t.stil,z=s.t+=dt,at=Math.sin(z*2.6),heb=Math.max(0,Math.sin(z*.55))**3*ss(z,0,1.5),um=Math.sin(z*.9)*.10;
  const D={brust:[at*.020,0,0],hals1:[.20*heb,0,0],hals2:[.16*heb,um*heb,0],kopf:[.10*heb,um,0],vAR:[-.10*heb,0,.05*heb],vBR:[-.35*heb+.02*at,0,0],hBL:[.10*Math.max(0,Math.sin(z*.4+1)),0,0]};
  for(const[n,q]of s.q)B[n].quaternion.copy(q).multiply(_q.setFromEuler(_e.set(...D[n])));
  B.brust.scale.set(1+at*.016,1,1+at*.02);t.g.updateMatrixWorld(true)}

 // Stoss abbauen: schiebt die Figur, nicht durch Baeume und nicht ins tiefe Wasser
 schiebe(dt,t,s){
  const p=t.g.position,W=this.S.W;
  if(t.lieg==null){
   let x=p.x+s.x*dt,z=p.z+s.z*dt;
   W.stamm(x,z,1.5,(a,b,r)=>{const ex=x-a,ez=z-b,l=Math.hypot(ex,ez),R=r+.28;if(l<R&&l>.01){x=a+ex/l*R;z=b+ez/l*R}});
   if(W.hoehe(x,z)>-.6){p.x=x;p.z=z}}
  const f=Math.exp(-dt*6);s.x*=f;s.z*=f;if(Math.hypot(s.x,s.z)<.05)s.x=s.z=0}

 // ---- je Bild ----
 schritt(dt){
  const S=this.S,K=S.K,C=K.C,W=S.W,fk=Math.tan(C.fov*Math.PI/360)/.7,viele=S.leute.length>10,menge=S.leute.length>24;this.i++;
  if(viele){this.F.setFromProjectionMatrix(_m.multiplyMatrices(C.projectionMatrix,_m2.copy(C.matrixWorld).invert()));this.verteile()}
  for(const d of this.dinge)if(!d.ruht)this.ding(d,Math.min(dt,.033));
  let nr=0;
  for(const t of[...S.leute]){
   nr++;
   t.g.ruht=false;
   const st=t.huelle?.stossV;if(st&&(st.x||st.z))this.schiebe(dt,t,st);
   if(t.steht)this.erhebe(dt,t);
   else if(t.lieg==null&&t.tu&&!t.P?.fern)t.tu(dt,t);
   if(t.weit)continue;
   const p=t.g.position;
   if(t.lodA||t.lieg!=null){
    const x=p.x-C.position.x,z=p.z-C.position.z,f=x*x+z*z>(t.fern?165*165:178*178);
    if(f!==!!t.fern){t.fern=f;t.g.visible=!f;if(t.w&&t.wa)t.w.visible=!f}
    if(f&&(t.lieg==null||t.fall?.ruht))continue}
   if(t.lieg!=null){
    if(!t.fall)this.falle(t);
    this.stufe(t,fk,viele);this.liege(dt,t);continue}
   t.g.position.y=W.hoehe(p.x,p.z)+(t.hoch||0);
   if(t.lodA)this.stufe(t,fk,viele);
   // ausserhalb des Bilds reicht jedes dritte Bild; sind viele da, bewegen sich die fernen im Bild jedes zweite, die ganz fernen jedes dritte
   let h=dt;const takt_=!viele||t.dk<=12?1:!t.sicht?3:!menge||t.dk<18?1:t.dk<42?2:3;
   if(takt_>1){t.rest=(t.rest||0)+dt;if((this.i+nr)%takt_){t.g.ruht=true;continue}h=t.rest}
   t.rest=0;
   t.animiere(h,W,t.o||{});t.g.updateMatrixWorld(true);t.nach?.(h,t);
   if((S.kalt||S.Ei)&&(t.dk??99)<45)this.frost(t,h);
   if(t.w)this.halte(t,h)}}
 // In der Kaelte: sichtbarer Atem, und wer durch den Schnee geht, laesst Stapfen zurueck
 frost(t,h){
  const S=this.S,g=t.g,gr=g.scale.y||1;
  if(t.v>.25&&!t.hoch&&!(t.sitzt>0)&&(U.uSchnee.value>.28||S.Ei)){t.sf=(t.sf||0)+t.v*h;if(t.sf>(t.v>2.4?1.05:.66)*gr){t.sf=0;t.sl=!t.sl;if(Math.hypot(g.position.x-S.J.p.x,g.position.z-S.J.p.z)<24)/* sonst verdraengen die Leute des Lagers die eigene Spur */S.stapfe(g.position.x,g.position.z,g.rotation.y,t.sl,gr)}}
  if(!S.kalt||t.dk>26||S.K.innen||(t.at=(t.at??Math.random()*3)-h)>0)return;t.at=(t.v>2.4?1.2:2.3)+Math.random()*1.5;
  const k=t.k0?.kopf,B=t.B?.kopf;if(!k||!B)return;const m=_a.copy(k.b).sub(k.a).multiplyScalar(.10);m.z+=.14;m.applyMatrix4(B.matrixWorld);
  const d=_b.set(0,-.12,1).transformDirection(B.matrixWorld),q=g.rotation.y;S.P.atem(m,d,.45*Math.min(1,gr),{x:Math.sin(q)*t.v,z:Math.cos(q)*t.v})}
 stufe(t,fk,viele){
  const C=this.S.K.C,d=t.g.position.distanceTo(C.position)*fk,G=Q.leute||[2.6,6,15],l=t.l||0;t.dk=d;
  let n=d<G[0]?0:d<G[1]?1:d<G[2]?2:3;if(n<l&&d>G[n]*.88)n=Math.min(l,n+1);/* sonst bliebe, wer aus der Ferne ganz nah herankommt, in der groben Stufe stehen */
  if(viele){
   _kugel.center.copy(t.g.position);_kugel.center.y+=.9;t.sicht=this.F.intersectsSphere(_kugel);
   n=Math.max(n,t.lmin||0)}
  if(n!==l)t.setzeLod(n);if(n&&d<G[n-1]*1.35+2.5)this.S.Vl.merke(t,n-1);
  t.schatten(!viele||d<45)}
 // Mehr als zehn Leute im Bild: nur die naechsten behalten die feinen Stufen
 verteile(){
  const L=this.S.leute.filter(t=>t.sicht&&!t.fern&&!t.weit&&t.g.visible);
  if(L.length<=10){for(const t of this.S.leute)t.lmin=0;return}
  const Z=Q.leuteZahl;
  L.sort((a,b)=>a.dk-b.dk);
  L.forEach((t,i)=>{t.lmin=i<Z[0]?0:i<Z[0]+Z[1]?1:i<Z[0]+Z[1]+Z[2]?2:3})}

 // ---- Schuss und Wurf ----
 // Geschoss aus der Hand auf den Punkt ziel (V3), Steigung nach der Flugbahn. Ein geworfener Speer ist danach aus der Hand (bewaffne gibt einen neuen)
 schiesse(von,{ziel,streu=.014,v,schaden}={}){
  const S=this.S,t=von.T,speer=t.wa==='speer';if(!t.w||!speer&&t.wa!=='bogen')return null;
  const V0=v??(speer?19:45),cw=speer?.0012:.0028,lang=speer?1.12:.80,o=t.w.position.clone();
  // Wind einrechnen, wie er in Geschosse.schritt wirkt
  const l0=Math.hypot(ziel.x-o.x,ziel.z-o.z),w=U.uWind.value,ab=w.z*(speer?.4:1.6)*.5*(l0/V0)**2*1.12;
  const x=ziel.x-w.x*ab-o.x,z=ziel.z-w.y*ab-o.z,l=Math.max(1,Math.hypot(x,z)),y=ziel.y-o.y,yaw=Math.atan2(x,z)+(Math.random()-.5)*2*streu;
  let el=Math.atan2(y,l);
  for(let k=0;k<5;k++){
   // Bahn mit Luftwiderstand bis zur Entfernung des Ziels, Fehler in die Steigung. Die Spitze neigt sich mit der Flugrichtung
   let px=speer?0:-.58*Math.cos(el),py=speer?0:-.58*Math.sin(el),vx=V0*Math.cos(el),vy=V0*Math.sin(el),s=V0;
   for(let i=0;i<300&&px+vx/s*lang<l;i++){const h=.012,c=1-cw*s*h;vy-=9.81*h;vx*=c;vy*=c;px+=vx*h;py+=vy*h;s=Math.hypot(vx,vy)}
   el=kl(el+(y-py-vy/s*lang)/l*.95,-1.2,.75)}
  el+=(Math.random()-.5)*2*streu;
  const d=new V(Math.sin(yaw)*Math.cos(el),Math.sin(el),Math.cos(yaw)*Math.cos(el));
  if(!speer)o.addScaledVector(d,-.58);
  const g=S.Ge.neu(speer?'speer':'pfeil',o,d.multiplyScalar(V0),{schaden:schaden??(speer?55:23),von,partei:von.partei});
  if(speer){this.bewaffne(t,null);S.ton?.spiel('schwung',.6,o)}else{S.ton?.spiel('sehne',.7,o,1.04);S.ton?.spiel('pfeilflug',.25,o)}
  return g}

 // ---- Nahkampf ----
 // alle, die jemand mit dieser Partei treffen darf: Tiere, Fremde, zahme Tiere der anderen. Kinder sind nie dabei
 ziele(partei='clan'){
  const S=this.S,ok=w=>!w.tot&&!geschont(w)&&w.partei!==partei;
  return[...S.tiere.filter(w=>!w.tot),...S.kaempfer.filter(ok),...S.gefolge.filter(ok)]}
 // Hieb oder Stich eines Kaempfers. von: Huelle; o: {weite, schaden, typ, ziel, breite}. ziel: nur diesen treffen (Huelle oder Spieler)
 // Liefert {w,zone,p} oder null
 schlage(von,{weite=1.9,schaden=18,typ='keule',ziel=null,wucht=.7}={}){
  const S=this.S,J=S.J,a=von.auge(new V);a.y-=.28*von.gr;
  const ich=ziel&&(ziel===J||ziel.mitspieler),sp=ich?[ziel]:!ziel?[J,...S.gaeste||[]].filter(q=>parteiVon(q)!==von.partei):[],L=ich?[]:ziel?[ziel]:this.ziele(von.partei);
  let best=null;
  for(const w of L)if(w!==von&&!geschont(w)&&!w.tot){
   const z=_a.set(w.p.x,w.p.y+w.T.A.gr*(w.gr||1)*(w.art==='jaeger'?.70:.62),w.p.z);
   if(Math.hypot(z.x-a.x,z.z-a.z)>weite+w.T.A.gr*.9)continue;
   if(!ziel&&Math.abs(drehung(von.yaw,Math.atan2(z.x-a.x,z.z-a.z)))>.75)continue;
   const r=_b.subVectors(z,a).normalize();
   for(const h of[0,.18,-.22,-.5,.34]){
    const e=_c.set(r.x,r.y+h/Math.max(1,weite),r.z).normalize(),t=w.T.treffer(a,_z.copy(a).addScaledVector(e,weite+.35));
    if(t&&(!best||t.t*(weite+.35)<best.l))best={w,zone:t.zone,k:t.k,l:t.t*(weite+.35),d:e.clone(),p:a.clone().addScaledVector(e,t.t*(weite+.35))}}}
  for(const q of sp)if(q.an&&q.leben>0&&!q.unter){
   const dx=q.p.x-von.p.x,dz=q.p.z-von.p.z,l=Math.hypot(dx,dz);
   if(l<weite+.3&&Math.abs(q.p.y-von.p.y)<1.6&&Math.abs(drehung(von.yaw,Math.atan2(dx,dz)))<.7&&(!best||l<best.l)){
    // ein Gast: Ob er abwehrt oder ausweicht, entscheidet sich bei ihm
    if(q!==J){q.schaden(schaden,typ,von,{w:wucht,r:weite+1.2});return{w:q,zone:'Brust',p:q.auge(new V)}}
    J.schaden(schaden,typ,von);const n=1/(l||1),k=J.wehrte?.(von)?J.abw.art==='deckung'?1.1*wucht:0:2.2*wucht;J.v.x+=dx*n*k;J.v.z+=dz*n*k;
    return{w:J,zone:'Brust',p:J.auge(new V)}}}
  if(!best)return null;
  const{w,zone,p,d,k}=best;S.einschlag(w,zone,p,d,wucht,typ);
  w.treffer(zone,schaden,d,von,{p,k,typ,wucht});return best}
}
const _m2=new T.Matrix4,_f=new V,_e=new T.Euler,_kugel=new T.Sphere(new V,1.2);
const drehung=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
