// Wer reitet, sitzt nicht wie festgeschraubt: Das Becken geht mit dem Ruecken des Tiers, der Oberkoerper gleicht aus, im Trab federt er, im Galopp lehnt er sich nach vorn,
// in der Kurve nach innen, am Hang gegen die Neigung. gestalt.js ruft reitersitz fuer die eigene Figur und fuer Mitspieler, sattel (pferd.js) legt h.satt ab.
import {T} from './kern.js';
const _f=new T.Vector3,kl=T.MathUtils.clamp,ss=T.MathUtils.smoothstep,PI2=Math.PI*2;
const dazu=(pose,k,x,y=0,z=0)=>{const p=pose[k]??=[0,0,0];p[0]+=x;p[1]+=y;p[2]+=z};
// t Figur, h Tier, pose Haltung (wird ergaenzt), L Ziel der linken Hand oder null. Liefert, wie weit die Figur gegen den Sattel sinkt (m)
export function reitersitz(t,h,dt,pose,L){
 const A=h?.T;if(!A?.B||!A.gw||h.satt==null)return 0;
 let z=t.rsitz;if(!z||z.h!==h)z=t.rsitz={h,y:h.satt,l:0,n:null,v:h.v||0,a:0,lehn:0,yaw:h.yaw,kv:0};
 const e=r=>1-Math.exp(-Math.min(dt,.1)*r),gross=!!h.sitz5,v=h.v||0,M=gross?A.B.brust:A.B.lende;
 _f.set(0,0,1).transformDirection(A.g.matrixWorld);const hang=_f.y;_f.set(0,0,1).transformDirection(M.matrixWorld);const n=_f.y-hang;
 z.n=z.n===null?n:z.n+(n-z.n)*e(1.6);const nick=kl(n-z.n,-.22,.22);
 z.y+=(h.satt-z.y)*e(2.4);const b=kl(h.satt-z.y,-.14,.14);z.l+=(b-z.l)*e(13);const s=b-z.l;/* so weit haengt der Oberkoerper nach */
 if(dt>1e-4){z.a+=(kl((v-z.v)/dt,-9,9)-z.a)*e(5);z.v=v;let d=(h.yaw-z.yaw)%PI2;if(d>Math.PI)d-=PI2;if(d<-Math.PI)d+=PI2;z.kv+=(kl(d/dt,-2.5,2.5)-z.kv)*e(5);z.yaw=h.yaw}
 const geht=ss(v,.15,.8),[g0,g1,g2]=A.gw,schritt=geht*g0,trab=geht*g1,gal=geht*g2,P=A.ph*PI2;
 z.lehn+=((gross?0:.07*trab+.27*gal*ss(v,6,11.5))+kl(z.a*.035,-.14,.12)+(gross?.5:.75)*hang-z.lehn)*e(4);
 const le=z.lehn,ku=-kl(z.kv*v*.02,-.10,.10)*(gross?0:1)/* +yaw ist links, links hebt sich bei +z */,w=Math.sin(P)*(gross?.9:1)*schritt,w2=Math.cos(P)*schritt;
 dazu(pose,'becken',-nick*.75+le*.35,w*.055,w2*.045+ku*.4);
 dazu(pose,'lende',le*.45+nick*.55-s*2.2,-w*.06,-w2*.05+ku*.35);
 dazu(pose,'brust',le*.35+nick*.35-s*3.0,-w*.045,-w2*.025+ku*.2);
 // Die Schenkel bleiben am Tier, die Unterschenkel pendeln nach
 const q=s*3.2-nick*.25;for(const k of['L','R']){const f=k==='L'?1:-1;if(pose['hA'+k])dazu(pose,'hA'+k,-le*.30+nick*.45+q*.35,0,-ku*.4-w2*.04);if(pose['hB'+k])dazu(pose,'hB'+k,gal*.10+q*.9+f*w*.05);if(pose['hC'+k])dazu(pose,'hC'+k,-q*.8-gal*.08)}
 if(L){L[1]+=nick*.34-le*.16-s*.5;L[2]+=le*.42+nick*.10+(gal*Math.sin(P)*.035+w2*.015)}
 return kl(-s*.55,-.03,.03)}
