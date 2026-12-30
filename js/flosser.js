// Bewegung der Flossentiere (V14): Robbe und Walross haben dieselben Knochen wie alle Tiere, aber keinen Gang mit vier Beinen.
// An Land schiebt sich die Robbe wie eine Raupe auf dem Bauch voran, das Walross watschelt auf den Flossen; im Wasser treibt beide der Hinterleib an.
// Reine Haltung, kein Verhalten (robben.js). tier.js ruft das statt der Beinrechnung, darum gilt es auch fuer Abbilder im Mehrspieler.
//
// T_.fl={nass 0..1 im Wasser, hoch 0..1 Kopf oben, schlaff 0..1 tot, hieb 0..1 Stoss mit den Zaehnen, seite -1|1}; T_.ruhe 0..1 schlaeft
import {T} from './kern.js';
const V=T.Vector3,kl=T.MathUtils.clamp,S=Math.sin,_a=new V,_q=new T.Quaternion;
export const lage5=T_=>T_.fl??={nass:0,hoch:0,schlaff:0,hieb:0,seite:Math.random()<.5?-1:1,im:0,b:0};
export function flossengang(T_,dt,{blick=null,droh=0,kurve=0}={}){
 const A=T_.A,gr=A.gr,B=T_.B,k0=T_.k0,w=T_.wert,F=lage5(T_),gross=!!w.schwer,f=k=>1-Math.exp(-dt*k),t=T_.t+=dt,v=Math.abs(T_.v);
 // die Uebergaenge laufen hier weich, wer sie setzt, darf springen
 F.wa=(F.wa??F.nass)+(F.nass-(F.wa??F.nass))*f(3.5);F.ho=(F.ho||0)+(F.hoch-(F.ho||0))*f(F.hoch>.5?4.5:2.2);F.sl=(F.sl||0)+(F.schlaff-(F.sl||0))*f(2.6);F.ru=(F.ru||0)+((T_.ruhe||0)-(F.ru||0))*f(1.6);
 const wa=F.wa,la=1-wa,sl=F.sl,leb=1-sl,ho=F.ho*leb,ru=F.ru*leb*la;
 const G=T_.geh=(T_.geh??0)+(Math.min(1,v/(.22*gr))*leb-(T_.geh??0))*f(6);
 // Takt: an Land ein Schub je Koerperstueck, im Wasser Flossenschlaege
 const land=v/((gross?.92:.80)*gr),see=.42+v/(gr*(gross?2.6:3.4));T_.ph=(T_.ph+dt*leb*Math.min(gross?1.9:2.7,land*la+see*wa))%1;const P=T_.ph*Math.PI*2;
 T_.atem+=dt*(gross?.95:1.35)*(1+.6*G);const at=S(T_.atem)*.011*leb;
 // Stoesse durch Treffer, wie bei allen Tieren
 const zz=Math.max(0,T_.zuck);T_.zuck=Math.max(0,T_.zuck-dt*2.2);const fe=T_.fe,fv=T_.fv;
 if(fv[5]){let e=0;const n=Math.max(1,Math.ceil(dt*120)),h=dt/n;for(let q=0;q<n;q++)for(let i=0;i<5;i++){fv[i]+=(-fe[i]*150-fv[i]*13)*h;fe[i]+=fv[i]*h}for(let i=0;i<5;i++)e+=Math.abs(fe[i])+Math.abs(fv[i]);if(e<1e-3)fv[5]=0}
 const be=B.becken,h=G*la*(1-sl),s=wa*leb*(.30+.70*G);be.position.copy(k0.becken.a);let hub=0,nick=0,gier=0,roll=0,l=[0,0,0],b=[0,0,0],n1=0,n2=0,ko=0;
 if(gross){// Walross: vorn heben, vorwerfen, Hinterleib nachziehen
  hub+=h*gr*.030*Math.max(0,S(P));nick+=h*.045*S(P+.4);roll+=h*.045*S(P*.5*2);gier+=h*.05*S(P);l[0]-=h*.07*S(P-.4);l[1]-=h*.06*S(P);b[0]+=h*.06*S(P-1.0);n1-=h*.07*S(P-1.3);ko+=h*.05*S(P-1.6)}
 else{// Robbe: Welle durch den ganzen Koerper
  hub+=h*gr*.075*Math.max(0,S(P+.3));nick+=h*.17*S(P);l[0]-=h*.30*S(P-.35);b[0]+=h*.24*S(P-1.15);n1-=h*.16*S(P-1.5);n2-=h*.08*S(P-1.8);ko+=h*.12*S(P-2.0)}
 // schwimmen: der Hinterleib schlaegt zur Seite, vorn bleibt ruhig
 const q=s*(gross?.17:.23);gier+=q*S(P);l[1]-=q*1.05*S(P-.25);b[1]+=q*.12*S(P-.8);l[1]+=kurve*.16*wa;b[1]+=kurve*.16*wa;gier-=kurve*.14*wa;
 // Kopf hoch: Brust und Hals richten sich auf, der Blick bleibt waagerecht
 const a=ho*(gross?.62:1);l[0]-=.09*a;b[0]-=.20*a;n1-=.34*a;n2-=.24*a;ko+=.70*a;
 // schlafen: der Kopf liegt auf, der Leib sackt leicht zur Seite
 n1+=ru*(gross?.16:.10);n2+=ru*(gross?.12:.06);ko+=ru*(gross?.20:.05);roll+=ru*.05*F.seite;b[2]+=ru*.05*F.seite;
 // tot
 n1+=sl*la*(gross?.22:.12);ko+=sl*(gross?.26:.12);n2+=sl*.06*wa;b[1]+=sl*.10*F.seite;l[1]+=sl*.10*F.seite;
 const K=T_.kopf;let zy=0,zp=0;if(blick){_a.copy(blick).applyQuaternion(_q.copy(T_.g.quaternion).invert());zy=kl(Math.atan2(_a.x,_a.z),-1.25,1.25);zp=kl(-Math.atan2(_a.y,Math.hypot(_a.x,_a.z)),-.6,.45)}else zy=(S(t*.23)*.12*(1-ru)+kurve*.4)*leb;const kf=f(blick?4.5:2);K.yaw+=(zy-K.yaw)*kf;K.pit+=(zp*leb-K.pit)*kf;K.nick=0;K.dr=(K.dr||0)+(droh*leb-(K.dr||0))*f(4);
 // drohen: Kopf in den Nacken, die Zaehne nach vorn, wiegen
 const D=K.dr;n1-=D*.16;n2-=D*.14;ko-=D*(gross?.34:.10);gier+=D*S(t*2.1)*.045;const sw=D*S(t*2.1-.6)*.10;
 // Stoss: ausholen, herabschlagen, zurueck
 const x=F.hieb,st=x<=0||x>=1?0:x<.42?-Math.sin(x/.42*Math.PI/2):x<.60?-1+2.15*((x-.42)/.18):1.15*(1-(x-.60)/.40);b[0]+=st*.12;n1+=st*.30;n2+=st*.24;ko+=st*.30;
 hub-=zz*.03*gr;be.position.x+=fe[0]*gr*.5;be.position.z+=fe[1]*gr*.5;be.position.y+=hub;
 be.rotation.set(nick+fe[1]*.4,gier,roll+fe[2]*.6);B.lende.rotation.set(l[0],l[1],l[2]-roll*.5);B.brust.rotation.set(b[0]+at*.4,b[1]+(fv[5]?fe[3]:0),b[2]);B.brust.scale.set(1+at*1.5,1+at,1);B.lende.scale.set(1+at,1+at*.6,1);
 B.hals1.rotation.set(n1+K.pit*.25,K.yaw*.30+sw,0);B.hals2.rotation.set(n2+K.pit*.30,K.yaw*.35+sw,0);B.kopf.rotation.set(ko+K.pit*.45,K.yaw*.35,-K.yaw*.08);
 const maul=kl((T_.maul||0)+D*.25*(gross?1:0)+sl*.06,0,1);if(B.kiefer)B.kiefer.rotation.x=maul*(gross?.45:.75);
 if(B.schw1){B.schw1.rotation.set(0,-q*.8*S(P-.8),0);B.schw2.rotation.set(0,-q*.6*S(P-1.2),0)}
 // ---------- Flossen ----------
 for(const[sn,r]of[['L',1],['R',-1]]){
  const o=r>0?0:Math.PI,A_=B['vA'+sn],B_=B['vB'+sn],C_=B['vC'+sn],D_=B['vD'+sn];
  // vorn. An Land stuetzen und schieben sie, im Wasser liegen sie an und steuern
  const an=wa*(1-.75*Math.max(0,1-G*1.6))*(1-Math.abs(kurve)*.6),pa=wa*(1-G)*leb,ru5=S(t*1.7+o*.5)*.22*pa;
  if(gross){const p=P+(r>0?0:.9);A_.rotation.set(-h*.20*S(p),r*(.75*an+.10*sl),r*(ru5-.10*sl));B_.rotation.set(h*.10*S(p-.5),r*(.22*an+h*.16*S(p)),r*(ru5*.8-ho*.05));C_.rotation.set(0,r*.15*an,r*ru5*.7);D_.rotation.set(h*.18*Math.max(0,S(p+.6)),r*.10*an,0)}
  else{A_.rotation.set(h*.16*S(P-.6),r*(.62*an+h*.30*S(P-.9)+.15*sl),r*(ru5+h*.10*S(P-.3)));B_.rotation.set(0,r*(.30*an+h*.26*S(P-1.1)),r*(ru5*.9+.10*ru));C_.rotation.set(0,r*.22*an,r*(ru5*.7-h*.12*Math.max(0,S(P-.4))));D_.rotation.set(0,r*.12*an,0)}
  // hinten. Beim Walross zeigen sie an Land zur Seite und schieben mit, im Wasser liegen sie zusammen und schlagen
  const H=['hA','hB','hC','hD'].map(k=>B[k+sn]),z=s*(gross?.24:.34);
  if(gross){H[0].rotation.set(0,r*(.35*wa)-z*.5*S(P-.8),0);H[1].rotation.set(0,r*(.62*wa-h*.20*S(P+o))-z*.6*S(P-1.2),0);H[2].rotation.set(0,r*(.38*wa-h*.12*S(P+o-.4))-z*.7*S(P-1.6),0);H[3].rotation.set(wa*.0,r*(.16*wa)-z*.8*S(P-2.0),wa*r*.9)}
  else{const zu=la*(.05+.05*S(t*.7+o));H[0].rotation.set(h*.10*S(P-2.2),-r*zu*.4-z*.5*S(P-.8),0);H[1].rotation.set(h*.08*S(P-2.5),-r*zu-z*.7*S(P-1.2),0);H[2].rotation.set(0,r*.06*S(P)*wa-z*.8*S(P-1.7),0);H[3].rotation.set(0,r*(.10+.08*S(P*1))*wa-z*.9*S(P-2.1),0)}}
 for(const e of T_.b)e.boden=1;
 T_.g.updateMatrixWorld(true);T_.haltung(dt)}
