// Jede Landschaft im Weiten Land hat einen leisen eigenen Ton, der ueber der Tageszeit liegt: die Wueste etwas waermer, die Eiskueste kuehler und blasser, das Moor
// matt, der Urwald satt gruen. Wer die Grenze ueberschreitet, merkt den Wechsel nicht, er zieht sich ueber etwa zwanzig Sekunden.
import {WEIT} from './modus.js';import {GEGEND} from './land.js';
// w: Rot, Gruen, Blau als Faktor; s: Saettigung; k: Kontrast
const TON={urwald:[.985,1.012,.965,1.03,1.01],felsenmeer:[1,1,1.006,.97,1.015],hochland:[1.01,1,.985,.985,1],moor:[.985,1,.985,.93,.98],see:[.985,1,1.014,1,1],steppe:[1.018,1.004,.965,.99,1],schlucht:[1.02,.998,.97,1,1.02],gebirge:[.985,1,1.02,.96,1.015],eiskueste:[.973,1,1.03,.93,1.01],wueste:[1.026,1.002,.948,.97,1.01],regenwald:[.992,1.014,.962,1.03,1.02]},OHNE=[1,1,1,1,1];
const jetzt=[...OHNE];let ziel=OHNE,wann=0,frisch=true,dach=0,dachZ=0;/* unter dem Blaetterdach des Regenwalds gewoehnt sich das Auge ans Dunkel */
export const landton={werte:jetzt,
 // Nach einem Sprung (Reise, Laden, Erwachen) gilt der neue Ton sofort. lo: K.look, nachdem die Uhr es gesetzt hat. nacht 0..1: im Dunkeln bleibt nur ein Drittel davon
 auf(W,K,lo,nacht){if(!WEIT)return;const dt=Math.min(.1,K.dt||0),p=K.C.position;if(K.lumNeu===true)frisch=true;if(frisch||(wann-=dt)<=0){wann=.5;ziel=K.innen||!W.gegend?OHNE:TON[GEGEND[W.gegend(p.x,p.z)?.g]]||OHNE;const tr=K.innen?0:W.tropisch||0;dachZ=tr>.01&&p.y-W.hoehe(p.x,p.z)<16?tr*Math.min(1,W.maske(p.x,p.z,0)*1.25):0}
  dach+=(dachZ-dach)*(frisch?1:1-Math.exp(-dt/2.2));if(dach>.002)lo.belicht*=1+.42*dach*(1-.5*nacht);
  const k=frisch?1:1-Math.exp(-dt/(K.innen?.8:7)),n=1-.66*nacht;frisch=false;for(let i=0;i<5;i++)jetzt[i]+=(ziel[i]-jetzt[i])*k;const f=i=>1+(jetzt[i]-1)*n;
  lo.warm=[lo.warm[0]*f(0),lo.warm[1]*f(1),lo.warm[2]*f(2)];lo.saett*=f(3);lo.kontrast*=f(4)}};
