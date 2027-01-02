// Wie die fremden Staemme ihre Lager befestigen: was, in welcher Reihenfolge und wann. Reine Rechnung ohne three.js, laeuft auch in node.
// Stand am Ring: w.ki={i,ab}: i so viele Teile des Plans sind begonnen, ab: fruehestens an diesem Tag kommt das naechste
import * as R from './wall.js';
// Jeder Stamm baut nach seiner Art: Die Kraniche wollen nur ihre Ruhe, die Baeren setzen auf Stein
export const PLAN={
 raben:['palisade','tor','spiesse','turm','erdwall','wehrgang'],
 baeren:['palisade','tor','riegel','erdwall','graben','turm','mauer','wehrgang','torhaus','pendel'],
 otter:['hecke','palisade','tor','eimer','graben','turm','wassergraben'],
 luchse:['hecke','palisade','tor','spiesse','turm'],
 fuechse:['palisade','tor','spiesse','graben','turm'],
 adler:['palisade','tor','erdwall','turm','mauer','wehrgang','ausguck'],
 kraniche:['hecke','palisade','tor'],
 biber:['palisade','tor','eimer','graben','erdwall','turm','wehrgang','torhaus','wassergraben'],
 wisente:['palisade','tor','riegel','graben','erdwall','mauer','turm'],
 woelfe:['palisade','tor','spiesse','erdwall','turm','wehrgang','pendel'],
 steinboecke:['palisade','tor','riegel','erdwall','mauer','turm','wehrgang','torhaus','rollen']};
// Tage: erst: vor dem ersten Handgriff, pause: zwischen zwei Teilen, eilig: so viel davon bleibt, wenn man sie angegriffen hat
export const TAGE={erst:[3,8],pause:[1.5,4.5],eilig:.45};
// gleicher Stamm, gleicher Schritt: gleicher Zufall
const los=(id,i)=>{let h=2166136261;for(const c of id+'|'+i)h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>13;h=Math.imul(h,1540483477);h^=h>>>15;return(h>>>0)/4294967296};
const spanne=(id,i,[a,b])=>a+(b-a)*los(id,i);
// Ein Lager faengt an: im neuen Spiel nach ein paar Tagen, in alten Staenden ebenso, nie alles auf einmal
export function beginn(w,id,tag){w.ki={i:0,ab:Math.round((tag+spanne(id,0,TAGE.erst))*10)/10};return w}
// Ein Schritt. h Stunden Tageslicht, n Erwachsene, eilig: wurde vor kurzem angegriffen. Liefert das eben fertige oder begonnene Teil als {fertig}|{neu} oder null
export function schritt(p,w,tag,h,n,eilig){
 const P=PLAN[p.id];if(!P||!w.ki||n<1)return null;const k=w.ki;
 if(w.bau){const f=R.baue(p,w,h*Math.max(.35,Math.min(1.5,n/6)));if(f){k.ab=Math.round((tag+spanne(p.id,k.i,TAGE.pause)*(eilig?TAGE.eilig:1))*10)/10;return{fertig:f}}return null}
 // Palisade und Tor gehoeren zusammen: Ohne Tor bliebe eine Luecke
 while(k.i<P.length&&w.hat[P[k.i]])k.i++;
 if(k.i>=P.length||tag<k.ab&&!(P[k.i]==='tor'&&w.hat.palisade)&&!(eilig&&tag>k.ab-3))return null;
 const t=P[k.i];if(R.grund(w,t))return null;R.beginne(w,t);k.i++;return{neu:t}}
// alles auf einmal bis zum Teil Nummer bis (Pruefungen und Bilder)
export function sofort(p,w,bis=99){const P=PLAN[p.id].slice(0,bis);for(const t of P)if(!w.hat[t]&&R.beginne(w,t))R.baue(p,w,1e4);w.ki={i:P.length,ab:0};return w}
