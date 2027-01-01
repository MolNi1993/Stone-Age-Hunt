// Viele Feuer zugleich (V19): Die vier naechsten Lichter rechnet jeder Bildpunkt einzeln (kern.js, uFeuer). Alle weiteren stehen in einer Liste, und der Boden um das Auge ist in
// acht mal acht Kacheln geteilt. Jede Kachel kennt die bis zu acht Lichter, die dort am meisten ausmachen; ein Bildpunkt liest nur die seiner Kachel.
// So leuchtet im grossen Lager jedes Feuer seine Umgebung aus, und die Bildzeit waechst kaum mit
import {T,U,Q} from './kern.js';
const SEITE=8,JE=8,WEITE=30,kl=(x,a,b)=>Math.max(a,Math.min(b,x));
export const LICHTZAHL=[0,16,40];
let z8=null;
// L: {x,y,z,k,fackel}, nach Entfernung sortiert, ohne die, die schon in uFeuer stehen
export function setzeLichter(L,c,t,nacht){const n=LICHTZAHL[Q.licht]||0;if(!n)return 0;const li=U.uLi.value,lk=U.uLk.value,g=Q.licht>1?26:18;z8??=new Uint8Array(lk.buffer);const mx=Math.round(c.x/g)*g,mz=Math.round(c.z/g)*g;U.uLm.value.set(mx,mz,g);z8.fill(0);let m=0;
 const K=[];for(const q of L){if(m>=n)break;const d=Math.max(Math.abs(q.x-mx),Math.abs(q.z-mz));if(d>g*4+WEITE)continue;const p=(q.x*3.7+q.z*5.3)%6.283,fl=.82+.12*Math.sin(t*11+p)+.10*Math.sin(t*17.3+1+p)+.07*Math.sin(t*29+2+p),w=fl*q.k*(q.fackel?1:1+.6*nacht);li[m*4]=q.x;li[m*4+1]=q.y;li[m*4+2]=q.z;li[m*4+3]=w;K.push([q.x,q.z,q.k,++m])}
 if(!m)return 0;const nah=[];for(let j=0;j<SEITE;j++)for(let i=0;i<SEITE;i++){const x0=mx+(i-4)*g,z0=mz+(j-4)*g;nah.length=0;for(const q of K){const dx=q[0]-kl(q[0],x0,x0+g),dz=q[1]-kl(q[1],z0,z0+g),r=dx*dx+dz*dz;if(r<WEITE*WEITE)nah.push([q[2]/(1+r)*(1-r/(WEITE*WEITE)),q[3]])}
  if(nah.length>JE)nah.sort((a,b)=>b[0]-a[0]);const o=(j*SEITE+i)*JE;for(let k=0;k<Math.min(JE,nah.length);k++)z8[o+k]=nah[k][1]}
 return m}
