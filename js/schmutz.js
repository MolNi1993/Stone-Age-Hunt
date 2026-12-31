// Nass, schmutzig, verschneit (V18). Jeder Koerper in der Naehe hat vier Werte: nass, Schlamm, Staub, Schnee, dazu die Hoehe, bis zu der Naesse und Schlamm reichen.
// Sie kommen aus Boden, Wetter und Wasser und bauen sich langsam ab; Wasser waescht Schlamm, Staub und Schnee ab. Gezeichnet werden sie in tier.js (schmier()).
// Zu mehreren rechnet jeder aus denselben Orten und demselben Wetter und kommt so auf dasselbe Bild; nichts davon beeinflusst das Spiel.
import {T,Q,U} from './kern.js';
import {drinnen} from './modus.js';
import {weicherBoden} from './eindruck.js';
const kl=(x,a,b)=>x<a?a:x>b?b:x,WEIT=70;
export class Schmutz{
 constructor(S){this.S=S;this.K=S.K;this.t=0;this.n=0}
 neu(t){const s={n:0,s:0,st:0,w:0,hn:0,hs:0,sch:0,ruhe:0,war:0,x:t.g.position.x,z:t.g.position.z};/* wer schon im Schneesturm oder Regen steht, kommt nicht trocken ins Bild */const S=this.S;if(!drinnen(t.g.position)&&!this.K.innen){if(S.art==='schnee')s.w=.35+.4*kl(S.menge/300,0,1);if(U.uRegen.value>.1){s.n=.7*kl(U.uRegen.value*1.6,0,1);s.hn=9}}return s}
 schritt(dt){this.t+=dt;if(this.t<.1)return;dt=this.t;this.t=0;this.n=0;const an=Q.schmutz|0;if(!an){if(this.war){this.war=0;for(const t of this.K.koerper)t.uSm?.value.set(0,0,0,0)}return}this.war=1;
  const S=this.S,W=S.W,c=this.K.C.position,innen=!!this.K.innen,schneit=S.art==='schnee'?kl(S.menge/300,0,1.7):0,regen=U.uRegen.value,sonne=kl(U.uSonneF.value.g*.25,0,1)*(U.uSonne.value.y>.05?1:0),sturm=S.Uhr?.un?.art==='sandsturm'?1:0;
  for(const t of this.K.koerper){if(!t.uSm)continue;const p=t.g.position;if(!t.immer&&(!t.g.visible||!t.g.parent||p.distanceToSquared(c)>WEIT*WEIT)){if(t.sm&&p.distanceToSquared(c)>WEIT*WEIT*2)t.sm=null;continue}this.n++;
   const m=t.sm??=this.neu(t),gr=t.A.gr,dach=innen||drinnen(p),tief=innen?-1:-W.hw(p.x,p.z),v=Math.min(12,Math.hypot(p.x-m.x,p.z-m.z)/dt);m.x=p.x;m.z=p.z;
   if(tief>.03){/* im Wasser: nass bis zur Wasserlinie, darunter wird alles abgewaschen */const h=Math.max(0,tief-(p.y-W.hoehe(p.x,p.z)))+.05;if(h>.04){m.n=Math.min(1,m.n+dt*3);m.hn=Math.max(m.hn,h);const ab=dt*(h>m.hs?.5:.15);m.s=Math.max(0,m.s-ab);m.st=Math.max(0,m.st-dt*.35*kl(h/gr,0,1));if(h>gr*.6)m.w=Math.max(0,m.w-dt*.6);m.war=1}}
   else{const feuer=this.feuer(p);if(m.n>0)m.n=Math.max(0,m.n-dt*(.006+.010*sonne+.030*feuer));if(m.n<=0)m.hn=0;
    if(!dach){if(regen>.08){m.n=Math.min(1,m.n+dt*regen/14);m.hn=9;m.st=Math.max(0,m.st-dt*regen/25);if(regen>.4)m.s=Math.max(0,m.s-dt*regen/160)}
     if(schneit>.05)m.w=Math.min(1,m.w+dt*schneit/(28+v*14))}
    m.w=Math.max(0,m.w-dt*(dach?.05:schneit>.05?0:.004+.012*sonne)-dt*.05*feuer);
    if(!innen&&v>.3){const wu=W.weit&&W.land?.rechne&&p.x<-1500?W.land.rechne(p.x,p.z):null;if(wu?.wu>.5){if(m.n<.3)m.st=Math.min(1,m.st+dt*v/260)}else if(U.uSchnee.value<.2){const ufer=-tief<.30&&-tief>-.03,weich=weicherBoden(S,p.x,p.z);if(ufer||weich&&U.uNass.value>.35){m.s=Math.min(1,m.s+dt*v/(ufer?18:34));m.hs=Math.max(m.hs,Math.min(.60*gr,.10*gr+.045*v*gr))}else if(!t.wert.mensch&&m.n<.2&&U.uNass.value<.2)m.st=Math.min(.28,m.st+dt*v/900)}}
    if(sturm&&!dach)m.st=Math.min(1,m.st+dt/50);
    if(m.s>0&&m.n<.2)m.s=Math.max(0,m.s-dt/420);if(m.s<=0)m.hs=0;m.st=Math.max(0,m.st-dt/900);
    /* Tiere schuetteln sich, sobald sie aus dem Wasser sind und stehen oder langsam gehen; ebenso unter einer Schneedecke */if(!t.wert.mensch&&!t.wert.vogel&&!t.wert.flosser&&!t.tot&&!t.wert.schwer&&!t.selbst){m.ruhe=v<1.6?m.ruhe+dt:0;if(!m.sch&&m.ruhe>1.1&&(m.war&&m.n>.6&&m.hn>gr*.35||m.w>.92)){/* die grosse Aufnahme endet mit einem Pferdeschnauben: nur fuer Huftiere, Baeren bekommen die kleine, tiefer */const huf=gr>.95&&t.wert.huf;m.sch=t.schuettel=t.schuettelD=huf?1.6:1.25;m.war=0;S.ton?.spiel?.(huf?'schuetteln_gross':'schuetteln_klein',.7,p,gr>.95?huf?1:.7:1)}}}
   if(m.sch>0){m.sch-=dt;m.n=Math.max(.25*m.n,m.n-dt*.55*m.n);m.w=Math.max(0,m.w-dt*.42);/* auf dem Ruecken bleibt etwas liegen */if(m.n>.15&&p.distanceToSquared(c)<900)S.P?.spritzer?.(p.x+(Math.random()-.5)*gr,p.y+gr*(.5+.5*Math.random()),p.z+(Math.random()-.5)*gr,.10+.10*gr);if(m.sch<=0){m.sch=0;m.hn=Math.min(m.hn,gr*1.2)}}
   t.uSm.value.set(m.n,m.s,m.st,m.w);t.uSh.value.set(m.hn,m.hs)}}
 feuer(p){let h=0;for(const f of U.uFeuer.value)if(f.w>0)h=Math.max(h,kl(1.4-Math.hypot(f.x-p.x,f.y-p.y,f.z-p.z)/3.2,0,1));return h}
}
