// Mitspieler: der Zustand eines Spielers als kleines Paket (packe, lies) und seine Figur in der Welt. Netz und Raum: zusammen.js
//
// Die Haltung rechnet gestalt.js, dieselbe wie beim eigenen Spieler; statt des Jaegers bekommt sie Z, das Abbild des Mitspielers.
// Gezeigt wird, was vor SPAET Sekunden war: so liegt immer ein Paket davor und eins danach, und nichts ruckt.
import {T} from './kern.js';import {zweite} from './gestalt.js';import {HIEB} from './nahkampf.js';import {ARTEN_L} from './klettern.js';import {nrVon,fuehre,loese} from './mitritt.js';
const V=T.Vector3,PI=Math.PI,kl=T.MathUtils.clamp,mi=(a,b,t)=>a+(b-a)*t,dw=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
import {bild as schildBild} from './schildzust.js';
const WAFFEN=['bogen','speer','fackel','keule','axt','bola','dolch','wurfholz','stein','blas'],HIEBE=[null,'rechts','links','schwer','dolchA','dolchB','dolchC'];
export const LANG=60,SPAET=.13;
// Zahlen 0..Hoechstwert als ein Byte
const BYTE=[['hock',1],['zug',1],['heb',1],['hebA',1],['wurf',1],['stoss',1],['nach',1],['lade',1.5],['wechsel',1],['dk',1],['holt',1],['lande',1],['aus',.5],['leben',200]];
const JA=['leer','ziel','deckt','ausholen','gefecht','boden','schw','unter','rudert','sitzt','tot'];// je ein Bit
// d: DataView, o: Beginn, j: der Jaeger, jetzt: ms der eigenen Uhr
export function packe(d,o,j,jetzt,tot){
 d.setUint32(o,jetzt>>>0);d.setFloat32(o+4,j.p.x);d.setFloat32(o+8,j.p.y);d.setFloat32(o+12,j.p.z);
 const v=j.v;[v.x,v.y,v.z].forEach((x,i)=>d.setInt16(o+16+i*2,kl(x,-300,300)*100));
 d.setUint16(o+22,((j.yaw/(2*PI)%1+1)%1)*65535);d.setInt16(o+24,kl(j.pit,-1.6,1.6)*20000);
 BYTE.forEach(([k,m],i)=>d.setUint8(o+26+i,kl((j[k]||0)/m,0,1)*255));
 let b=0;const z={...j,ausholen:j.ausholen,sitzt:!!j.reitet,tot};JA.forEach((k,i)=>{if(z[k])b|=1<<i});if(j.nah?.schild)b|=2048;if(j.mun.speer>0)b|=4096;if(j.mun.bola>0)b|=8192;if((j.ausQ||0)<0)b|=16384;const sp=j.sprosse;if(sp)b|=32768;
 d.setUint16(o+40,b);d.setUint8(o+42,Math.max(0,WAFFEN.indexOf(j.waffe))|(j.nah?.schild==='langschild'?64:0)|/* wie zerschlagen der Schild ist */(j.nah?.schild?[0,32,128][schildBild(j.nah.schildZ??1)]:0));
 const h=j.hieb,n=h?Math.max(0,HIEBE.findIndex(k=>k&&HIEB[k]===h.H)):0;d.setUint8(o+43,n);d.setUint8(o+44,h?kl(h.t,0,1)*255:0);if(sp){d.setUint8(o+43,ARTEN_L.indexOf(sp.art));d.setUint8(o+44,sp.k*255)}
 d.setUint8(o+45,j.schw?((j.zugP||0)%1)*255:0);d.setFloat32(o+46,j.gang||0);d.setFloat32(o+50,j.reitet?.h?.yaw??sp?.yaw??j.yaw);
 // worauf er sitzt (mitritt.js): 1 Reittier (dazu 4 Rentier, 8 Mammut), 2 Floss, 3 Einbaum, 3+4 Kajak
 const r=j.reitet,bt=r?.boot?r.b:null;d.setUint8(o+54,(!r?0:!bt?1|({rentier:4,mammut:8,wildesel:12}[r.h.art]||0):bt.art==='floss'?2:bt.art==='kajak'?7:3)|(bt?.segel?16:0)|(j.rudert?32:0)|(r?.stake||r?.roll5?64:0)|(r?.angel?128:0));d.setUint16(o+55,!r?0:bt?bt.d?.id||0:nrVon(r.h.pferd?.name));
 d.setUint8(o+57,kl(r?.ph||0,0,1)*255);d.setUint8(o+58,((r?.s||1)>0?128:0)|kl(r?.rege||0,0,1)*127);d.setUint8(o+59,kl(bt?bt.auf:(r?.h.gr||0)/2,0,1)*255);
 return o+LANG}
export function lies(d,o){
 const f=d.getUint16(o+40),z={ts:d.getUint32(o),x:d.getFloat32(o+4),y:d.getFloat32(o+8),z:d.getFloat32(o+12),vx:d.getInt16(o+16)/100,vy:d.getInt16(o+18)/100,vz:d.getInt16(o+20)/100,yaw:d.getUint16(o+22)/65535*2*PI,pit:d.getInt16(o+24)/20000};
 BYTE.forEach(([k,m],i)=>z[k]=d.getUint8(o+26+i)/255*m);JA.forEach((k,i)=>z[k]=!!(f>>i&1));z.schild=!!(f&2048);z.speer=!!(f&4096);z.bola=!!(f&8192);z.ausQ=f&16384?-1:1;
 z.waffe=WAFFEN[d.getUint8(o+42)&31]||'bogen';if(z.schild&&d.getUint8(o+42)&64)z.schild='langschild';z.schildZ=d.getUint8(o+42)&128?.2:d.getUint8(o+42)&32?.5:1;z.hart=HIEBE[d.getUint8(o+43)]||null;z.ht=d.getUint8(o+44)/255;if(f&32768){z.leiter=ARTEN_L[d.getUint8(o+43)]||'sturm';z.hart=null}z.zugP=d.getUint8(o+45)/255;z.gang=d.getFloat32(o+46);z.sy=d.getFloat32(o+50);
 const q=d.getUint8(o+54);z.sitz=q&3;z.tier=q>>2&3;z.segel=!!(q&16);z.rudert=q>>5&1;z.stake=!!(q&64);z.angel=!!(q&128);z.sitzNr=d.getUint16(o+55);z.ph=d.getUint8(o+57)/255;const g=d.getUint8(o+58);z.s=g&128?1:-1;z.rege=(g&127)/127;z.auf=d.getUint8(o+59)/255;
 for(const k of['x','y','z','gang','sy'])if(!Number.isFinite(z[k]))return null;return z}

export class Mitspieler{
 constructor(id,name,S){this.id=id;this.name=name;this.S=S;this.L=[];this.ver=null;this.da=false;this.still=0;
  this.Z={p:new V,v:new V,nah:{schild:false},mun:{speer:1,bola:0},t:0,yaw:0,pit:0,tempo:0,boden:true,waffe:'bogen',get partei(){return this.mit.clan||'clan'},mit:this,leben:100,hub:0,
   richtung(o=new V){return o.set(-Math.sin(this.yaw)*Math.cos(this.pit),Math.sin(this.pit),-Math.cos(this.yaw)*Math.cos(this.pit))},
   auge(o=new V){return o.set(this.p.x,this.p.y+mi(1.66,1,this.hock||0),this.p.z)},
   get nahw(){return this.waffe!=='bogen'&&this.waffe!=='bola'}}}
 // Aussehen und Ruestung; kommt auch mitten im Spiel neu
 bild(ich,ruest){this.ich=ich;this.ruest=ruest;this.F?.weg();this.F=null}
 // ein Paket ist da; jetzt: Sekunden der eigenen Uhr
 nimm(z,jetzt){const t=z.ts/1000,v=jetzt-t;
  // Versatz der Uhren: das am wenigsten verspaetete Paket gibt ihn an, langsam nachgefuehrt
  if(this.ver===null||Math.abs(v-this.ver)>5){this.ver=v;this.L=[]}else this.ver=v<this.ver?v:this.ver+(v-this.ver)*.004;
  z.t=t;const n=this.L.at(-1);if(n&&t<=n.t)return;if(n&&Math.hypot(z.x-n.x,z.z-n.z)>25)this.L=[];this.L.push(z);if(this.L.length>40)this.L.shift();this.still=0;this.da=true}
 schritt(dt,jetzt){
  this.still+=dt;const L=this.L,Z=this.Z;if(!L.length)return;const t=jetzt-this.ver-SPAET;while(L.length>2&&L[1].t<=t)L.shift();
  const a=L[0],b=L[1]||a,w=b===a?0:kl((t-a.t)/(b.t-a.t),0,1);
  Z.p.set(mi(a.x,b.x,w),mi(a.y,b.y,w),mi(a.z,b.z,w));Z.v.set(mi(a.vx,b.vx,w),mi(a.vy,b.vy,w),mi(a.vz,b.vz,w));
  // bleibt das naechste Paket aus, laeuft er noch einen Augenblick weiter
  const vor=b===a||t>b.t?kl(t-b.t,0,.25):0;if(vor)Z.p.addScaledVector(Z.v,vor);if(this.still>.6)Z.v.multiplyScalar(Math.exp(-dt*6));
  // Bei anderer Bodenform (Regler, bodenform.js) liegt der Boden hier bis zu zwei Handbreit anders als bei ihm: wer auf der Erde geht, geht auf der eigenen
  if(b.boden&&!b.sitz&&!b.schw&&!b.leiter){const h=this.S.W.hoehe(Z.p.x,Z.p.z),u=Math.abs(Z.p.y-h);if(u<.28)Z.p.y=h+(Z.p.y-h)*kl((u-.18)/.10,0,1)}
  Z.yaw=a.yaw+dw(a.yaw,b.yaw)*w;Z.pit=mi(a.pit,b.pit,w);for(const[k]of BYTE)Z[k]=b[k]<a[k]-.5&&/zug|wurf|holt/.test(k)?b[k]:mi(a[k],b[k],w);
  const n=w<.5?a:b;for(const k of JA)Z[k]=n[k];Z.waffe=n.waffe;Z.nah.schild=n.schild;Z.nah.schildZ=n.schildZ;Z.mun.speer=n.speer?1:0;Z.mun.bola=n.bola?1:0;Z.ausQ=n.ausQ;Z.zugP=n.zugP;Z.gang=mi(a.gang,b.gang,w);
  Z.hieb=n.hart?{H:HIEB[n.hart],t:n===a&&b.hart===a.hart&&b.ht>a.ht?mi(a.ht,b.ht,w):n.ht}:null;Z.rudert=n.rudert;Z.sprosse=n.leiter?{art:n.leiter,k:a.leiter===b.leiter?mi(a.ht,b.ht,w):n.ht,yaw:n.sy}:null;const kj=n.sitz===3&&n.tier===1;Z.reitet=n.sitz>0&&n.sitz<4?{art:kj?4:n.sitz,tier:n.tier,nr:n.sitzNr,boot:n.sitz>1?1:0,sitzt:n.sitz===3,h:{yaw:a.sy+dw(a.sy,b.sy)*w,art:n.sitz===1&&n.tier===2?'mammut':undefined},segel:n.segel,stake:n.stake&&!kj,rollt:n.stake&&kj,angel:n.angel,s:n.s,rege:mi(a.rege,b.rege,w),ph:b.ph>=a.ph?mi(a.ph,b.ph,w):n.ph,auf:mi(a.auf,b.auf,w),gr:n.auf*2}:null;
  Z.tempo=Math.hypot(Z.v.x,Z.v.z);Z.t+=dt;if(!this.ich)return;
  const C=this.S.K.C.position,d=Math.hypot(C.x-Z.p.x,C.z-Z.p.z);fuehre(this,dt,d<=420);if(Z.reitet?.boot&&!Z.reitet.b)Z.reitet=null;// ohne Boot in Sicht keine Haltung dafuer
  if(d>420){this.F?.weg();this.F=null;this.leuchte(dt,d);return}
  // Stiefelspur in Schnee, Sand und nasser Erde, in der Naehe des eigenen Spielers (V17)
  if(Z.boden&&Z.tempo>.4&&!Z.reitet&&!Z.schw&&!Z.sprosse&&(this.sfW=(this.sfW||0)+Z.tempo*dt)>(Z.tempo>3.6?1.1:.72)){this.sfW=0;const E=this.S.J.p;if(Math.hypot(E.x-Z.p.x,E.z-Z.p.z)<24&&Z.p.y-this.S.W.hoehe(Z.p.x,Z.p.z)<.2)this.S.stapfe?.(Z.p.x,Z.p.z,Z.yaw+PI,this.sfS=!this.sfS)}
  (this.F??=zweite(Z,this.ich,this.ruest)).schritt(dt,Z);
  /* Naesse und Schmutz laufen auch in der Ferne mit, damit jeder ihn gleich sieht (schmutz.js) */const kt=this.F.t;if(kt){kt.immer=1;if(!kt.sm&&this.sm5)kt.sm=this.sm5;this.sm5=kt.sm||this.sm5}
  this.leuchte(dt,d)}
 // Licht und Flamme seiner Fackel, wie die eigene in buehne.js; den Platz im Licht vergibt lager.js
 leuchte(dt,d){
  const g=this.F?.g,an=!!g?.fak.visible&&d<160;if(!an&&!this.licht)return;const W=this.S.W,l=this.licht??=(q=>((W.fackeln??=[]).push(q),q))({x:0,y:-99,z:0,k:.55,an:false,fackel:1});l.an=an;if(!an){this.fV=null;return}
  const p=g.fk,P=this.S.P,v=this.Z.v;l.x=p.x;l.y=p.y+.12;l.z=p.z;const fV=this.fV??=p.clone(),fA=(this.fA??=new V).subVectors(p,fV);if(fA.length()>1.5)fA.set(0,0,0);fV.copy(p);this.fl=Math.min(4,(this.fl||0)+dt*34);
  while(this.fl>1){this.fl--;const s=.15+Math.random()*.15,q=()=>(Math.random()-.5)*.045;P.neu({art:5,x:p.x+q(),y:p.y+s*.5-.07,z:p.z+q(),vy:.25,an:fA,s0:s,s1:s*.55,l:.2+Math.random()*.18,a:.6,ein:.2});if(Math.random()<.1)P.neu({art:1,x:p.x,y:p.y+.1,z:p.z,vx:v.x*.6+Math.random()*.6-.3,vy:.8+Math.random(),vz:v.z*.6+Math.random()*.6-.3,br:.6,w:.3,tr:.6,s0:.0035,s1:.001,l:.8+Math.random()*1.2,c:[14,4.4,.8]})}}
 // Stelle ueber dem Kopf
 kopf(o){return o.set(this.Z.p.x,this.Z.p.y+(this.Z.schw?1.95:mi(2.02,1.45,this.Z.hock||0)+(this.Z.reitet?.55:0)),this.Z.p.z)}
 weg(){loese(this);if(this.licht){this.S.W.fackeln=this.S.W.fackeln.filter(q=>q!==this.licht);this.licht=null}this.F?.weg();this.F=null;this.L=[]}}
