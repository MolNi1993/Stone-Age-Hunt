// Stilles Wasser: An Seen und Oasen schnappt ab und zu ein Fisch nach einer Fliege, und wer durch das hohe Gras am Ufer geht, hoert es streifen.
// Nur fuer Auge und Ohr; nichts im Spiel haengt daran, zu mehreren hat jeder seine eigenen Ringe
import {U} from './kern.js';import {drinnen} from './modus.js';
const zf=(a,b)=>a+Math.random()*(b-a);
let C=null,an=false,nah=0,schau=0,fT=8,gT=1;
export const ruhwasser={name:'ruhwasser',bereit(ctx){C=ctx},auf(){an=true;nah=0;schau=0;fT=zf(5,12);gT=1},ab(){an=false;nah=0},
 schritt(dt){if(!an||!C)return;const{S,J,W}=C,p=J.p;
  if((schau-=dt)<0){schau=.7;nah=drinnen(p)||J.schw?0:(S.uferArt?.(p)?.[0]||0)*(S.wasserAb(p)<14?1:0)}
  if(nah<.6)return;
  // Fisch: nicht im Winter, nicht im Regen
  if((fT-=dt)<0){fT=zf(20,60);if(U.uSchnee.value<.3&&(U.uRegen?.value||0)<.25)for(let i=0;i<10;i++){const a=Math.random()*6.283,r=zf(5,16),x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r;if(W.hw(x,z)>-.45)continue;
   W.ring(x,z,zf(.45,.75));S.P.spritzer(x,(W.pegel||0)+.03,z,.16);S.ton?.spiel?.('fisch_schnappt',zf(.3,.5),{x,y:W.pegel||0,z},zf(.92,1.1));break}}
  if(J.tempo>.7&&!J.reitet&&(gT-=dt)<0){gT=zf(2,3.6);const h=W.hw(p.x,p.z);if(h>.02&&h<.9&&S.wasserAb(p)<=6)S.ton?.spiel?.('schilf_streift',Math.min(.55,.3+.08*J.tempo)*(J.hock?.55:1),undefined,zf(.94,1.08))}}};
