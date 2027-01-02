// Gerippe der elf Tierarten: ein Netz je Gerippe, aus Art und Saat immer gleich gebaut.
//
// gerippe(S,{art,x,z,y,yaw,gr,saat,grube}) stellt eines in die Welt und liefert {weg,g,m}; es haengt an S.leute und geht mit S.leere().
//   gr: Wuchs des Tiers (Wesen.gr), y: Hoehe, sonst das Gelaende, grube: Fallgrube, in der es liegt
// gerippeNach(S,w)     dasselbe fuer ein zerlegtes Tier w (Wesen), merkt sich Platz und Gerippe an w.gerippe
// gerippeForm(art,saat,boden)  nur die Form, Masse in Schulterhoehen; boden(x,z): Gelaende dazu
//
// Gebaut wird aufrecht (vorn +z, oben +y, Wirbelsaeule bei y 0), danach kippt der Rumpf auf die Seite und sinkt ein wenig ein.
import {T} from './kern.js';
import {lagen} from './welt.js';
import {Form,v3,zufall} from './form.js';
import {ARTEN} from './tier.js';
const kl=T.MathUtils.clamp,mix=(a,b,t)=>a+(b-a)*t;
const BEIN=[.49,.415,.30],DUNKEL=[.050,.038,.028],ZAHN=[.68,.61,.46],GEWEIH=[.34,.25,.155],HORN=[.085,.068,.055],ELFEN=[.62,.52,.35],ERDE=[.62,.56,.42];

// Schaedel als Reihe von Querschnitten [z, y, halbe Breite, nach oben, nach unten] in Schaedellaengen, hinten 0, Nase 1
const SCHNITT={
 huf:[[0,0,.09,.09,.10],[.10,.02,.16,.15,.13],[.26,.03,.20,.16,.13],[.40,.01,.19,.14,.12],[.56,-.01,.13,.11,.10],[.78,-.03,.095,.08,.07],[.95,-.05,.075,.045,.05],[1,-.055,.045,.02,.03]],
 raub:[[0,.02,.07,.09,.08],[.12,.05,.18,.15,.12],[.28,.06,.20,.16,.13],[.44,.03,.18,.13,.11],[.60,-.01,.14,.11,.09],[.80,-.03,.12,.09,.07],[.95,-.04,.10,.07,.05],[1,-.045,.06,.03,.03]],
 vogel:[[0,.02,.10,.10,.10],[.12,.05,.20,.18,.14],[.28,.06,.23,.18,.14],[.42,.02,.17,.13,.10],[.56,-.02,.12,.07,.06],[.78,-.045,.10,.045,.035],[.95,-.055,.075,.03,.02],[1,-.06,.03,.012,.012]],
 nashorn:[[0,.13,.13,.11,.16],[.15,.08,.16,.10,.16],[.35,.0,.17,.10,.14],[.55,.0,.15,.13,.12],[.75,.03,.15,.14,.10],[.94,.0,.12,.10,.08],[1,-.03,.07,.05,.05]],
 mammut:[[0,.10,.20,.20,.20],[.18,.17,.29,.29,.24],[.42,.12,.30,.29,.28],[.62,-.03,.25,.22,.25],[.82,-.22,.20,.17,.18],[1,-.38,.15,.10,.10]]};

// l Rumpf, t Tiefe des Brustkorbs, h Hals, hy Anstieg des Halses, k Schaedel, d Staerke der Knochen, w hohe Dornen am Widerrist,
// vb hb Laengen der Beinknochen, rollt: so weit liegt der Schaedel auf der Seite
const HUF=[.21,.27,.23],HUFH=[.26,.29,.25];
const BAU={
 rentier:{l:.98,t:.42,h:.36,hy:.20,k:.36,d:.95,w:.08,rip:11,form:'huf',vb:HUF,hb:HUFH,huf:2,rollt:.55},
 hirsch:{l:.90,t:.42,h:.40,hy:.24,k:.31,d:.95,w:.16,rip:11,form:'huf',vb:HUF,hb:HUFH,huf:2,rollt:.13},
 wisent:{l:1.02,t:.52,h:.26,hy:-.02,k:.32,d:1.25,w:.27,rip:12,form:'huf',breit:1.32,vb:[.20,.22,.14],hb:[.24,.24,.18],huf:2,rollt:.45},
 pferd:{l:.98,t:.42,h:.44,hy:.22,k:.42,d:1.05,w:.12,rip:13,form:'huf',breit:.86,vb:[.22,.28,.20],hb:[.27,.27,.24],huf:1,rollt:1.05},
 wolf:{l:.98,t:.40,h:.26,hy:.10,k:.34,d:.85,w:.04,rip:10,form:'raub',schmal:.92,vb:[.27,.28,.12],hb:[.28,.30,.16],huf:0,rollt:.95},
 loewe:{l:1.12,t:.40,h:.24,hy:.08,k:.34,d:1.15,w:.05,rip:10,form:'raub',breit:1.16,vb:[.28,.28,.12],hb:[.31,.30,.15],huf:0,rollt:.85},
 saebel:{l:1.04,t:.44,h:.27,hy:.10,k:.35,d:1.28,w:.09,rip:11,form:'raub',breit:1.08,vb:[.28,.27,.12],hb:[.29,.27,.14],huf:0,rollt:.85},
 krokodil:{l:1.95,t:.36,h:.26,hy:.0,k:.66,d:.95,w:.03,rip:15,form:'raub',schmal:.62,vb:[.16,.15,.10],hb:[.18,.17,.13],huf:0,rollt:.25},
 gazelle:{l:.90,t:.36,h:.40,hy:.24,k:.33,d:.72,w:.07,rip:11,form:'huf',vb:HUF,hb:HUFH,huf:2,rollt:.35},
 saiga:{l:.94,t:.40,h:.36,hy:.18,k:.35,d:.82,w:.07,rip:11,form:'huf',vb:HUF,hb:HUFH,huf:2,rollt:.35},
 steinbock:{l:.96,t:.44,h:.30,hy:.14,k:.30,d:1.12,w:.09,rip:11,form:'huf',vb:[.20,.22,.17],hb:[.25,.25,.20],huf:2,rollt:.10},
 auerochse:{l:1.02,t:.50,h:.32,hy:.02,k:.35,d:1.22,w:.17,rip:12,form:'huf',breit:1.15,vb:[.21,.24,.16],hb:[.25,.25,.19],huf:2,rollt:.30},
 moschus:{l:1.02,t:.54,h:.26,hy:-.02,k:.34,d:1.30,w:.24,rip:12,form:'huf',breit:1.35,vb:[.20,.21,.13],hb:[.23,.22,.16],huf:2,rollt:.15},
 wildesel:{l:.96,t:.41,h:.40,hy:.18,k:.42,d:.98,w:.09,rip:13,form:'huf',breit:.92,vb:[.22,.27,.19],hb:[.27,.27,.23],huf:1,rollt:1.05},
 kamel:{l:.92,t:.42,h:.56,hy:.30,k:.29,d:1.0,w:.20,rip:12,form:'huf',vb:[.22,.30,.22],hb:[.27,.28,.23],huf:2,rollt:.85},
 strauss:{l:.72,t:.40,h:.74,hy:.10,k:.185,d:.95,w:.02,rip:8,form:'vogel',vb:[.13,.11,.06],hb:[.26,.34,.38],huf:2,rollt:1.05},
 luchs:{l:.98,t:.38,h:.24,hy:.10,k:.29,d:.92,w:.04,rip:10,form:'raub',breit:1.20,vb:[.28,.28,.12],hb:[.32,.31,.16],huf:0,rollt:.85},
 hyaene:{l:1.0,t:.44,h:.28,hy:.12,k:.34,d:1.10,w:.08,rip:11,form:'raub',breit:1.10,vb:[.28,.27,.12],hb:[.26,.26,.14],huf:0,rollt:.85},
 wfuchs:{l:.96,t:.36,h:.26,hy:.10,k:.38,d:.80,w:.03,rip:10,form:'raub',schmal:.95,vb:[.27,.28,.12],hb:[.28,.30,.16],huf:0,rollt:.95},
 vielfrass:{l:1.15,t:.46,h:.22,hy:.02,k:.36,d:1.30,w:.05,rip:12,form:'raub',breit:1.05,vb:[.26,.23,.09],hb:[.29,.22,.10],huf:0,rollt:.75},
 wildschwein:{l:1.0,t:.50,h:.24,hy:-.02,k:.46,d:1.05,w:.13,rip:12,form:'huf',breit:.92,vb:[.20,.20,.13],hb:[.24,.22,.15],huf:2,rollt:.80},
 biber:{l:1.60,t:.60,h:.24,hy:.02,k:.42,d:1.10,w:.05,rip:12,form:'raub',breit:1.10,vb:[.24,.20,.08],hb:[.28,.24,.12],huf:0,rollt:.70},
 otter:{l:2.10,t:.44,h:.36,hy:.04,k:.40,d:.90,w:.03,rip:15,form:'raub',breit:1.10,vb:[.22,.19,.08],hb:[.24,.22,.10],huf:0,rollt:.80},
 baer:{l:1.06,t:.48,h:.22,hy:.02,k:.39,d:1.45,w:.07,rip:11,form:'raub',breit:1.08,vb:[.27,.24,.09],hb:[.30,.23,.10],huf:0,rollt:.75},
 nashorn:{l:1.22,t:.62,h:.24,hy:-.06,k:.50,d:1.6,w:.17,rip:14,form:'nashorn',vb:[.24,.22,.12],hb:[.28,.21,.12],huf:3,rollt:.30},
 robbe:{l:1.36,t:.50,h:.26,hy:.02,k:.33,d:.80,w:.03,rip:13,form:'raub',breit:1.12,vb:[.12,.12,.13],hb:[.09,.17,.22],huf:0,rollt:.80},
 walross:{l:1.24,t:.66,h:.22,hy:.02,k:.31,d:1.45,w:.06,rip:14,form:'raub',breit:1.28,vb:[.17,.16,.15],hb:[.12,.18,.20],huf:0,rollt:.20},
 mammut:{l:.86,t:.50,h:.12,hy:.06,k:.36,d:1.55,w:.10,rip:14,form:'mammut',vb:[.30,.24,.07],hb:[.36,.22,.07],huf:3,rollt:.10},
 // V22: Regenwald
 jaguar:{l:1.06,t:.42,h:.25,hy:.09,k:.34,d:1.15,w:.05,rip:10,form:'raub',breit:1.20,vb:[.28,.27,.12],hb:[.30,.29,.15],huf:0,rollt:.85},
 tiger:{l:1.12,t:.41,h:.25,hy:.09,k:.34,d:1.18,w:.06,rip:10,form:'raub',breit:1.14,vb:[.28,.28,.12],hb:[.31,.30,.15],huf:0,rollt:.85},
 ozelot:{l:1.06,t:.36,h:.27,hy:.12,k:.30,d:.85,w:.03,rip:10,form:'raub',breit:1.10,vb:[.28,.28,.12],hb:[.31,.31,.16],huf:0,rollt:.85},
 waldelefant:{l:.94,t:.56,h:.14,hy:.04,k:.34,d:1.5,w:.04,rip:14,form:'mammut',vb:[.31,.25,.07],hb:[.36,.23,.07],huf:3,rollt:.10},
 riesenaffe:{l:.90,t:.52,h:.14,hy:.08,k:.33,d:1.4,w:.02,rip:11,form:'raub',breit:1.15,vb:[.36,.34,.14],hb:[.27,.23,.15],huf:0,rollt:.80},
 riesenfaultier:{l:1.06,t:.58,h:.24,hy:.04,k:.32,d:1.6,w:.03,rip:16,form:'raub',breit:.95,vb:[.27,.25,.14],hb:[.26,.20,.15],huf:0,rollt:.75},
 zwergflusspferd:{l:1.22,t:.62,h:.22,hy:.0,k:.52,d:1.25,w:.04,rip:14,form:'nashorn',vb:[.22,.19,.11],hb:[.25,.19,.11],huf:3,rollt:.25},
 gaur:{l:1.02,t:.52,h:.30,hy:.02,k:.35,d:1.28,w:.24,rip:12,form:'huf',breit:1.18,vb:[.21,.23,.15],hb:[.25,.25,.18],huf:2,rollt:.30},
 tapir:{l:1.02,t:.48,h:.28,hy:.04,k:.40,d:1.05,w:.05,rip:14,form:'huf',breit:.80,vb:[.22,.22,.13],hb:[.26,.23,.14],huf:3,rollt:.80},
 pekari:{l:1.0,t:.48,h:.22,hy:.0,k:.44,d:.90,w:.07,rip:12,form:'huf',breit:.95,vb:[.20,.21,.14],hb:[.24,.23,.16],huf:2,rollt:.80},
 okapi:{l:.90,t:.44,h:.50,hy:.30,k:.33,d:.95,w:.12,rip:12,form:'huf',vb:[.22,.28,.22],hb:[.26,.28,.24],huf:2,rollt:.40},
 bongo:{l:.94,t:.44,h:.38,hy:.18,k:.31,d:1.0,w:.11,rip:12,form:'huf',vb:HUF,hb:HUFH,huf:2,rollt:.25},
 muntjak:{l:.94,t:.40,h:.34,hy:.20,k:.33,d:.75,w:.06,rip:11,form:'huf',vb:HUF,hb:HUFH,huf:2,rollt:.30},
 ameisenbaer:{l:1.02,t:.42,h:.24,hy:.04,k:.66,d:1.0,w:.04,rip:14,form:'raub',schmal:.45,vb:[.26,.24,.10],hb:[.28,.24,.11],huf:0,rollt:.85},
 glyptodon:{l:1.20,t:.56,h:.18,hy:.0,k:.34,d:1.7,w:.02,rip:12,form:'nashorn',breit:1.05,vb:[.20,.16,.09],hb:[.25,.17,.10],huf:3,rollt:.15},
 wasserschwein:{l:1.20,t:.56,h:.24,hy:.10,k:.44,d:1.0,w:.03,rip:13,form:'huf',breit:1.0,vb:[.22,.20,.11],hb:[.26,.22,.14],huf:3,rollt:.80},
 nasenbaer:{l:1.10,t:.38,h:.24,hy:.04,k:.50,d:.80,w:.03,rip:13,form:'raub',schmal:.62,vb:[.26,.24,.08],hb:[.29,.25,.11],huf:0,rollt:.90},
 mandrill:{l:1.0,t:.44,h:.16,hy:.10,k:.40,d:.95,w:.02,rip:12,form:'raub',breit:1.05,vb:[.32,.31,.12],hb:[.29,.27,.14],huf:0,rollt:.80},
 bruellaffe:{l:1.02,t:.42,h:.14,hy:.12,k:.28,d:.80,w:.02,rip:13,form:'raub',breit:1.10,vb:[.32,.31,.13],hb:[.29,.28,.15],huf:0,rollt:.80},
 kasuar:{l:.74,t:.40,h:.58,hy:.10,k:.22,d:.95,w:.02,rip:9,form:'vogel',vb:[.05,.05,.03],hb:[.28,.36,.34],huf:3,rollt:1.05},
 waran:{l:1.62,t:.30,h:.34,hy:.02,k:.50,d:.72,w:.01,rip:16,form:'raub',schmal:.60,vb:[.18,.16,.10],hb:[.20,.18,.12],huf:0,rollt:.25}};

// ---- Bausteine ----
class Knochen extends Form{
 // alle Punkte ab Nummer ab durch die Matrix L schicken
 lege(ab,L){
  for(let i=ab*3;i<this.p.length;i+=3){
   _a.fromArray(this.p,i).applyMatrix4(L).toArray(this.p,i);
   _b.fromArray(this.n,i).transformDirection(L).toArray(this.n,i)}}
 // Roehrenknochen mit dicken Gelenken
 roehre(a,b,r,krumm=0){
  const m=v3().lerpVectors(a,b,.5);m.x+=krumm;
  return this.rohr([a,v3().lerpVectors(a,m,.5),m,v3().lerpVectors(m,b,.5),b],t=>r*(1+1.05*Math.exp(-Math.pow(t/.10,2))+.95*Math.exp(-Math.pow((1-t)/.10,2))),BEIN,2,{seg:8,sub:4,rau:.05})}
 // Koerper aus Querschnitten [z,y,b,o,u]
 laib(Q,k,breit,c,nu=16){
  const s=this.z,V=[],G=new T.CatmullRomCurve3(Q.map(q=>v3(q[0],q[1],q[2]))),H=new T.CatmullRomCurve3(Q.map(q=>v3(q[3],q[4],0))),N=(Q.length-1)*3;
  for(let j=0;j<=N;j++){const g=G.getPoint(j/N),h=H.getPoint(j/N);for(let i=0;i<=nu;i++){const w=i/nu*Math.PI*2,sx=Math.sin(w),cy=Math.cos(w);V.push(v3(sx*g.z*breit*k,(g.y+cy*(cy>0?h.x:h.y))*k,g.x*k))}}
  const at=(i,j)=>V[kl(j,0,N)*(nu+1)+((i%nu)+nu)%nu],z0=v3();
  for(let j=0;j<=N;j++)for(let i=0;i<=nu;i++){const a=v3().subVectors(at(i+1,j),at(i-1,j)),b=v3().subVectors(at(i,j+1),at(i,j-1)),n=b.cross(a);if(n.lengthSq()<1e-12)n.set(0,0,j?1:-1);n.normalize();if(n.dot(v3().subVectors(V[j*(nu+1)+i],z0.set(0,G.getPoint(j/N).y*k,V[j*(nu+1)+i].z)))<0)n.negate();this.pt(V[j*(nu+1)+i],n,i/nu,j/N,c,2)}
  for(let j=0;j<N;j++)for(let i=0;i<nu;i++){const a=s+j*(nu+1)+i,b=a+nu+1;this.i.push(a,b,a+1,a+1,b,b+1)}
  for(const e of[0,N]){const g=G.getPoint(e/N),o=this.pt(v3(0,g.y*k,g.x*k),v3(0,0,e?1:-1),.5,.5,e?DUNKEL:c,2);for(let i=0;i<nu;i++)this.i.push(o,s+e*(nu+1)+i,s+e*(nu+1)+i+1)}
  return this}
 // Knolle: kurze dicke Rolle, auch flach
 knolle(o,r,c,flach=1){return this.rohr([v3(o.x,o.y-r*.9,o.z),v3(o.x,o.y-r*.45,o.z),v3(o.x,o.y+r*.45,o.z),v3(o.x,o.y+r*.9,o.z)],t=>r*Math.sqrt(Math.max(0,1-Math.pow(t*2-1,4))),c,2,{seg:9,sub:2,flach})}}
const _a=v3(),_b=v3();

// ---- Schaedel mit Unterkiefer, Augenhoehlen, Zaehnen ----
function schaedel(f,art,B){
 const k=B.k,b=B.breit||B.schmal||1,Q=SCHNITT[B.form],raub=B.form==='raub',mam=B.form==='mammut',nas=B.form==='nashorn',p=(x,y,z)=>v3(x*k,y*k,z*k);
 f.laib(Q,k,b,BEIN);
 for(const s of[-1,1]){
  // Augenhoehle: dunkle Mulde mit Knochenrand
  const[ex,ey,ez,er]=mam?[.265,.02,.55,.060]:nas?[.150,.03,.50,.042]:raub?[.165*b,.055,.50,.052]:[.172*b,.045,.41,.052];
  f.rohr([p(s*(ex-.035),ey,ez),p(s*(ex+.012),ey+.004,ez+.012)],[er*k*.95,er*k*.86],DUNKEL,2,{seg:12,sub:1});
  f.rohr(Array.from({length:13},(_,i)=>{const w=i/12*Math.PI*2;return p(s*(ex+.010+.010*Math.cos(w)),ey+Math.sin(w)*er*1.05,ez+.012+Math.cos(w)*er*1.05)}),er*k*.17,BEIN,2,{seg:6,sub:1,deckel:0});
  // Jochbein
  if(raub)f.rohr([p(s*.15*b,-.02,.17),p(s*.275*b,-.035,.30),p(s*.265*b,-.045,.45),p(s*.15*b,-.05,.60)],[.022*k,.026*k,.026*k,.034*k],BEIN,2,{seg:7,sub:4,flach:.6});
  else if(!mam)f.rohr([p(s*.13*b,.0,.15),p(s*.205*b,-.012,.27),p(s*.19*b,-.035,.48)],[.016*k,.022*k,.026*k],BEIN,2,{seg:7,sub:4});
  // Unterkiefer: aufsteigender Ast und Koerper, vorn verwachsen
  const u=mam?-.36:0,ku=mam?[[.24,-.02,.26],[.23,-.30,.34],[.16,-.47,.58],[.06,-.52,.84]]:nas?[[.15,-.05,.14],[.15,-.25,.20],[.11,-.255,.55],[.05,-.17,.93]]:raub?[[.15*b,-.04,.19],[.15*b,-.185,.24],[.115*b,-.205,.55],[.055*b,-.13,.94]]:[[.14*b,-.04,.14],[.145*b,-.225,.20],[.095*b,-.205,.55],[.045*b,-.135,.96]];
  f.rohr(ku.map(q=>p(s*q[0],q[1],q[2])),t=>k*(mam?.075:raub?.048:.043)*(t<.25?1.15:1.15-.5*t),BEIN,2,{seg:9,sub:4,flach:.62});
  f.rohr([p(s*ku[1][0],ku[1][1],ku[1][2]-.01),p(s*ku[0][0]*1.02,ku[0][1]+.05,ku[0][2]+.05)],[.045*k,.018*k],BEIN,2,{seg:7,sub:3,flach:.5});
  // Backenzaehne oben und unten
  if(B.form==='vogel');else if(!mam)for(let i=0;i<6;i++){const z=(raub?.52:.46)+i*(raub?.055:.052),x=mix(.105,.075,i/5)*b;f.rohr([p(s*x,-.075-.01*(i/5),z),p(s*x,-.125,z)],[.021*k,raub?.006*k:.017*k],ZAHN,2,{seg:5,sub:1});f.rohr([p(s*x*.95,-.185,z),p(s*x*.95,-.135,z)],[.019*k,raub?.006*k:.016*k],ZAHN,2,{seg:5,sub:1})}
  else f.rohr([p(s*.10,-.26,.55),p(s*.09,-.34,.66)],[.050*k,.045*k],ZAHN,2,{seg:7,sub:2});
  if(raub){
   f.rohr([p(s*.075*b,-.07,.925),p(s*.080*b,-.145,.945),p(s*.074*b,-.225,.925)],[.030*k,.024*k,.003*k],ZAHN,2,{seg:8,sub:4});
   f.rohr([p(s*.055*b,-.15,.955),p(s*.062*b,-.090,.985),p(s*.060*b,-.035,.985)],[.026*k,.019*k,.003*k],ZAHN,2,{seg:8,sub:4})}
  if(art==='pferd'||nas===false&&!raub&&!mam&&B.form!=='vogel')for(let i=0;i<3;i++)f.rohr([p(s*(.012+.018*i),-.165+.006*i,.955-.012*i),p(s*(.012+.018*i),-.108,.995-.012*i)],[.010*k,.008*k],ZAHN,2,{seg:5,sub:1})}
 // Nasenoeffnung
 if(!mam)f.rohr([p(0,raub?.0:.005,raub?.93:.76),p(0,raub?-.005:-.012,raub?1.01:.985)],[.045*k*b,.036*k*b],DUNKEL,2,{seg:10,sub:3,flach:.6});
 else f.rohr([p(0,.02,.70),p(0,.0,.745)],[.10*k,.085*k],DUNKEL,2,{seg:12,sub:2,flach:.55})}

// ---- Schmuck: Geweih, Hoerner, Stosszaehne (Masse in Schulterhoehen) ----
const GEWEIHE={
 rentier(f,s,k,R){
  const o=v3(s*.045,.045,.045),P=[o,v3(s*.13,.20,-.06),v3(s*.30,.43,-.16),v3(s*.37,.66,-.05),v3(s*.33,.84,.10)];
  f.rohr(P,[.021,.018,.017,.014,.006],GEWEIH,2,{seg:8,sub:6,rau:.05});
  // Augsprosse als Schaufel, Eissprosse, hintere Sprosse, Enden der Stange
  for(const[a,b,c,r]of[[[.055,.06,.07],[.07,.13,.20],[.05,.17,.34],.014],[[.10,.15,-.02],[.17,.24,.16],[.21,.37,.25],.013],[[.27,.40,-.15],[.30,.48,-.26],[.31,.55,-.30],.010],[[.36,.62,-.07],[.43,.73,-.09],[.45,.82,-.06],.010],[[.36,.70,.0],[.41,.83,.05],[.41,.92,.10],.009],[[.21,.37,.25],[.24,.43,.31],[.23,.48,.36],.008],[[.19,.31,.21],[.17,.37,.31],[.15,.41,.36],.008]]){
   const w=q=>v3(s*q[0]*(1+.06*(R()-.5)),q[1]*(1+.08*(R()-.5)),q[2]);f.rohr([w(a),w(b),w(c)],[r,r*.8,r*.25],GEWEIH,2,{seg:7,sub:5})}
  if(s>0)f.rohr([v3(.05,.17,.30),v3(.045,.14,.37),v3(.03,.19,.40)],[.018,.026,.006],GEWEIH,2,{seg:7,sub:4,flach:.35})},
 hirsch(f,s,k,R){
  // Schaft, gewoelbte Schaufel mit rundem Rand und Sprossen, die aus der Flaeche herauswachsen: gleiche Form wie am lebenden Tier (geweih5.py)
  const W=(x,y,z)=>v3(s*(.036+x),.052+y,.034+z);
  f.rohr([W(0,-.01,0),W(.085,.044,-.048),W(.185,.068,-.096),W(.305,.106,-.124),W(.400,.156,-.127)],[.023,.019,.0175,.016,.008],GEWEIH,2,{seg:9,sub:9,rau:.07});
  const L=new T.CatmullRomCurve3([W(.285,.100,-.122),W(.435,.176,-.128),W(.560,.278,-.114),W(.668,.400,-.104),W(.738,.520,-.118)]),g=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
  const S=(u,v)=>{const p=L.getPoint(Math.min(1,u)),d=L.getTangent(Math.min(1,u)),q=g(0,1,u),w=v3(s*mix(.05,-.40,q),mix(.02,.58,q),mix(1,.80,q));w.addScaledVector(d,-w.dot(d)).normalize();const n=v3().crossVectors(d,w);let um=-1;if(n.y<0){n.negate();um=1}
   const hv=.016+.124*g(-.06,.36,u)-.030*g(.78,1,u),hh=.016+.074*g(-.04,.44,u)-.020*g(.75,1,u),b=v>0?v*hv:v*hh;
   p.addScaledVector(w,b).addScaledVector(n,.62*b*b/(hv+.02)*(v>0?1:.1)+.24*Math.max(-b,0)+.010*Math.sin(u*7.5+v*2.1));return{p,d,w,n,um}};
  f.platte((u,v)=>{const a=v*Math.PI*2,e=u>.86?Math.sqrt(Math.max(0,1-((u-.86)/.14)**2)):1,q=S(u,Math.cos(a)*(.93+.05*Math.sin(u*19))*(.25+.75*e));return q.p.addScaledVector(q.n,q.um*Math.sin(a)*.0095*e*(1+.25*Math.sin(u*9+v*13)))},16,18,GEWEIH,2);
  for(const[u,v,w,l,b,h]of[[.17,1,64,.150,.10,.05],[.34,1,57,.205,.52,.07],[.52,1,50,.235,.16,.09],[.70,1,40,.250,.60,.06],[.87,.96,27,.240,.24,.10],[.97,.55,12,.225,.66,.05],[.97,0,-4,.185,.30,.09],[.95,-.65,-27,.140,.62,.04],[.42,-1,-66,.125,-.30,.02]]){
   const o=S(u-.05,v*.86),a=(w+8*(R()-.5))*Math.PI/180,r=v3().addScaledVector(o.d,Math.cos(a)).addScaledVector(o.w,Math.sin(a)),m=l*(.9+.2*R()),P=q=>o.p.clone().addScaledVector(r,1.1*q*m).addScaledVector(o.n,q*q*b*.55*m).add(v3(0,q*q*h*2.2*m,0));
   f.rohr([P(-.22),P(.06),P(.36),P(.70),P(1)],[.0085,.0165,.0125,.0085,.0015],GEWEIH,2,{seg:7,sub:6})}
  f.rohr([W(.018,.010,.004),W(.034,.022,.060),W(.050,.058,.118),W(.056,.112,.162),W(.044,.176,.190)],[.014,.0135,.012,.009,.0015],GEWEIH,2,{seg:7,sub:6});
  f.rohr([W(.045,.044,.100),W(.074,.066,.142),W(.108,.112,.170),W(.126,.168,.176)],[.010,.0095,.007,.0015],GEWEIH,2,{seg:7,sub:5})},
 wisent(f,s,k){
  f.rohr([v3(s*.050,.030,.050),v3(s*.115,.030,.040),v3(s*.175,.070,.030),v3(s*.190,.135,.040),v3(s*.165,.185,.055)],[.031,.029,.023,.014,.003],HORN,2,{seg:10,sub:5,rau:.04})},
 mammut(f,s,k){
  f.rohr([v3(s*.050,-.10,.33),v3(s*.085,-.20,.42),v3(s*.19,-.33,.60),v3(s*.32,-.32,.84),v3(s*.36,-.12,1.02),v3(s*.24,.08,1.05),v3(s*.12,.16,.98)],[.036,.036,.034,.031,.025,.017,.004],ELFEN,2,{seg:12,sub:8,rau:.02})},
 gazelle(f,s,k){f.rohr([v3(s*.018,.035,.045),v3(s*.030,.12,-.005),v3(s*.055,.21,-.045),v3(s*.055,.29,-.030),v3(s*.040,.34,.0)],[.0130,.0125,.0100,.0070,.0015],HORN,2,{seg:9,sub:6,rau:.10})},
 saiga(f,s,k){f.rohr([v3(s*.022,.035,.065),v3(s*.038,.12,.030),v3(s*.050,.20,.005),v3(s*.040,.30,.020)],[.0150,.0135,.0095,.0015],HORN,2,{seg:9,sub:6,rau:.10})},
 steinbock(f,s,k){f.rohr([v3(s*.022,.035,.060),v3(s*.038,.18,.040),v3(s*.062,.33,-.060),v3(s*.085,.40,-.220),v3(s*.102,.36,-.380),v3(s*.108,.26,-.460)],[.029,.028,.023,.018,.011,.002],HORN,2,{seg:10,sub:7,rau:.11})},
 auerochse(f,s,k){f.rohr([v3(s*.045,.040,.030),v3(s*.135,.050,.025),v3(s*.200,.060,.080),v3(s*.200,.095,.165),v3(s*.150,.150,.230)],[.027,.027,.022,.015,.002],HORN,2,{seg:11,sub:7,rau:.03})},
 moschus(f,s,k){f.rohr([v3(s*.004,.060,.070),v3(s*.080,.055,.065),v3(s*.125,-.020,.095),v3(s*.140,-.085,.150),v3(s*.150,-.045,.215)],[.036,.034,.024,.015,.002],HORN,2,{seg:11,sub:7,flach:.75,rau:.04})},
 wildschwein(f,s,k){f.rohr([v3(s*.040,-.075,.345),v3(s*.062,-.050,.365),v3(s*.066,-.005,.350)],[.0095,.0085,.0015],ELFEN,2,{seg:8,sub:5})},
 // Saebel: flach, nach hinten gebogen
 saebel(f,s,k){
  f.rohr([v3(s*.030,-.03,.300),v3(s*.034,-.10,.312),v3(s*.035,-.19,.302),v3(s*.032,-.27,.272)],[.0165,.0165,.0125,.002],ZAHN,2,{seg:10,sub:6,flach:.55,rau:.01})},
 walross(f,s,k){
  f.rohr([v3(s*.035,-.02,.265),v3(s*.040,-.10,.290),v3(s*.044,-.22,.292),v3(s*.040,-.36,.262)],[.017,.018,.014,.003],ELFEN,2,{seg:10,sub:6,rau:.02})},
 nashorn(f,s,k){if(s<0)return;
  f.rohr([v3(0,.045,.415),v3(0,.17,.47),v3(0,.33,.485),v3(0,.52,.44)],[.062,.050,.032,.004],HORN,2,{seg:12,sub:6,flach:.62,rau:.04});
  f.rohr([v3(0,.050,.275),v3(0,.12,.300),v3(0,.20,.300)],[.050,.036,.004],HORN,2,{seg:11,sub:5,flach:.7,rau:.04})}};

export function gerippeForm(art,saat=1,boden=()=>0){
 const B=BAU[art]||BAU.rentier,R=zufall(saat*1103+17),f=new Knochen,{l,t,h,hy,d}=B,r0=.0165*d;
 // Lage des Rumpfs: auf der Seite, Kopf etwas zur Seite gedreht
 const roll=mix(1.22,1.40,R()),dreh=(R()-.5)*.25;
 const lage=new T.Matrix4().makeRotationZ(roll);
 // Wirbel: Kette mit Dornen; am Widerrist lang
 const sp=x=>v3(0,.035*Math.sin((x/l+.5)*Math.PI),x),n=Math.round(15+l*4);
 f.rohr([-.5,-.25,0,.25,.5].map(q=>sp(q*l)),q=>r0*1.5*(1+.26*Math.cos(q*n*6.283)),BEIN,2,{seg:8,sub:26,rau:.04});
 for(let i=0;i<n;i++){const q=(i+.5)/n,z=(q-.5)*l,o=sp(z),b=Math.exp(-Math.pow((q-.80)/.13,2)),hh=(.045+B.w*b)*(.85+.3*R());
  if(R()<.10)continue;
  f.rohr([o,v3(0,o.y+hh*.6,z-hh*.16),v3(0,o.y+hh,z-hh*.30)],[r0*.75,r0*.42,r0*.36],BEIN,2,{seg:5,sub:2,flach:.5});
  if(q<.30)for(const s of[-1,1])f.rohr([o,v3(s*.075*d,o.y-.006,z+.012)],[r0*.55,r0*.18],BEIN,2,{seg:5,sub:2,flach:.4})}
 // Schwanz
 f.rohr([sp(-l*.5),v3(.01,-.03,-l*.5-.10),v3(.03,-.10,-l*.5-.19),v3(.05,-.15,-l*.5-.24)],q=>r0*(1.1-.85*q)*(1+.22*Math.cos(q*60)),BEIN,2,{seg:6,sub:10});
 // Rippen: oben am weitesten, unten offen; einzelne fehlen oder sind gebrochen
 for(let i=0;i<B.rip;i++)for(const s of[-1,1]){
  const q=i/(B.rip-1),z=mix(.44,-.13,q)*l,tief=t*(.72+.42*Math.sin(Math.min(1,q*1.15+.18)*2.6)),br=tief*.44*(.62+.52*q),weg=.06+.16*q,kurz=q>.72?1-.45*(q-.72)/.28:1;
  if(R()<(s<0?.10:.16))continue;
  const bruch=R()<.13?.55:1,e=o=>v3(o[0]*s,o[1],o[2]),P=[[0,.012,z],[br*.62,.006,z-.02],[br*1.0,-tief*.30,z-weg*.35],[br*.92,-tief*.66*kurz,z-weg*.55],[br*.42,-tief*.97*kurz,z-weg*.45+.02]].map(e);
  f.rohr(bruch<1?P.slice(0,4):P,bruch<1?[r0*.7,r0*.8,r0*.72,r0*.35]:[r0*.7,r0*.8,r0*.75,r0*.65,r0*.45],BEIN,2,{seg:6,sub:4,flach:.55})}
 // Brustbein
 f.rohr([v3(0,-t*.98,l*.36),v3(0,-t*1.04,l*.20),v3(0,-t*1.02,l*.04)],q=>r0*1.05*(1+.25*Math.cos(q*32)),BEIN,2,{seg:7,sub:8,flach:.7});
 for(const s of[-1,1]){
  // Schulterblatt und Becken
  const z=l*.36,x=t*.33;
  f.platte((u,v)=>v3(s*(x+.012*Math.sin(v*3)+.02*v),-.02-.30*v*(t/.42)*.8,z-.055-.02*v+(u-.5)*mix(.20,.055,Math.pow(v,.8))),5,7,BEIN,2);
  f.rohr([v3(s*(x+.012),-.03,z-.06),v3(s*(x+.034),-.13,z-.065),v3(s*(x+.028),-.02-.24*(t/.42),z-.072)],[r0*.4,r0*.55,r0*1.3],BEIN,2,{seg:6,sub:4});
  const hz=-l*.5;
  f.rohr([v3(s*.115*d,.040,hz+.125),v3(s*.085*d,.005,hz+.060),v3(s*.070*d,-.055,hz-.015),v3(s*.060*d,-.075,hz-.130)],[r0*2.6,r0*1.5,r0*1.9,r0*1.4],BEIN,2,{seg:8,sub:5,flach:.55});
  f.rohr([v3(s*.070*d,-.058,hz-.02),v3(s*.022,-.105,hz+.01),v3(0,-.112,hz-.01)],[r0*1.2,r0*.8,r0*.9],BEIN,2,{seg:7,sub:4});
  // Beine: gekippt liegen sie flach vor dem Bauch
  const kn=(o,L,w,x1)=>{let a=o;L.forEach((lg,i)=>{const b=v3(a.x+x1[i],a.y-Math.cos(w[i])*lg,a.z+Math.sin(w[i])*lg);f.roehre(a,b,r0*(i===2?.85:1.12-.14*i)*(B.huf===3?1.35:1),(R()-.5)*.01);a=b});
   if(B.huf===2||B.huf===1){const g=v3(a.x,a.y-.035,a.z+.022);f.rohr([a,g],[r0*1.0,r0*.9],BEIN,2,{seg:7});for(const q of B.huf===2?[-1,1]:[0])f.rohr([v3(g.x+q*.013,g.y,g.z),v3(g.x+q*.016,g.y-.045,g.z+.035)],[r0*(B.huf===1?1.7:1.05),r0*(B.huf===1?1.9:.8)],HORN,2,{seg:8,sub:2})}
   else for(let q=0;q<4;q++){const kz=B.huf?.55:1,c=(q-1.5)*.016*d,g=v3(a.x+c,a.y-.055*kz,a.z+.030*kz);f.rohr([v3(a.x+c*.5,a.y,a.z),g],[r0*.62,r0*.55],BEIN,2,{seg:5});f.rohr([g,v3(g.x+c*.2,g.y-.022*kz,g.z+.036*kz)],[r0*.5,r0*(B.huf?.35:.12)],B.huf?BEIN:HORN,2,{seg:5,sub:2})}};
  const j=()=>(R()-.5)*.22;
  kn(v3(s*(x+.02),-.30*(t/.42),z-.075),B.vb,[-.55+j(),.42+j(),.10+j()],s>0?[-.05,-.13,-.08]:[.02,0,0]);
  kn(v3(s*.080*d,-.065,hz-.01),B.hb,[.62+j(),-.62+j(),.12+j()],s>0?[-.02,-.10,-.07]:[-.02,-.01,0])}
 // Hals und Kopf: der Kopf liegt am Ende des Halses und kippt fuer sich
 const a0=sp(l*.5),ende=v3(dreh*.4,hy,l*.5+h*.92);
 const o=ende.clone().applyMatrix4(lage),K=new T.Matrix4().makeRotationFromEuler(new T.Euler(.10+(R()-.5)*.12,dreh*1.4+(R()-.5)*.3,B.rollt+(R()-.5)*.18,'YXZ'));
 K.setPosition(o.x,o.y,o.z);
 f.lege(0,lage);
 const kopf=f.z;schaedel(f,art,B);
 const G=GEWEIHE[art];if(G)for(const s of[-1,1])G(f,s,B.k,R);
 f.lege(kopf,K);
 // Rumpf und Kopf sinken jeder fuer sich in den Boden; unten sind sie von Erde und Moos gefaerbt
 let sinkt=0;
 const setze=(ab,bis,tief)=>{
  let min=1e9;for(let i=ab;i<bis;i++)min=Math.min(min,f.p[i*3+1]);
  sinkt=-min-tief;
  for(let i=ab;i<bis;i++){
   let y=f.p[i*3+1]-min-tief;if(y<0)y*=.45;
   const e=kl(1-y/.10,0,1)*.62;
   for(let q=0;q<3;q++)f.c[i*4+q]*=mix(1,ERDE[q],e);
   f.p[i*3+1]=y+boden(f.p[i*3],f.p[i*3+2])}};
 const oben=f.z;
 setze(0,kopf,.085+.02*d);
 const A=a0.clone().applyMatrix4(lage);A.y+=sinkt;
 setze(kopf,oben,art==='hirsch'?.045:art==='rentier'?.11:art==='mammut'?.10:.03);
 // der Hals verbindet beide, wie sie jetzt liegen
 const E=v3(0,0,.03*B.k).applyMatrix4(K);E.y+=sinkt;
 const zu=v3().subVectors(E,A),hal=(q,x)=>{const P=v3().copy(A).addScaledVector(zu,q);P.y=Math.max(.02,P.y-x*h);P.y+=boden(P.x,P.z);return P};
 f.rohr([hal(0,0),hal(.33,.05),hal(.68,.07),hal(1,0)],q=>r0*(1.75-.25*q)*(1+.24*Math.cos(q*7*6.283)),BEIN,2,{seg:8,sub:16,rau:.05});
 return f}

export function gerippe(S,{art,x,z,y=null,yaw=0,gr=1,saat=1,grube=null}){
 const W=S.W,g=(ARTEN[art]?.gr??1)*gr,c=Math.cos(yaw),s=Math.sin(yaw),y0=y??W.hoehe(x,z);
 const boden=y===null?(a,b)=>(W.hoehe(x+(a*c+b*s)*g,z+(b*c-a*s)*g)-y0)/g:undefined;
 const f=gerippeForm(art,saat,boden);
 // unten in der Grube kommt wenig Licht an
 if(grube)for(let i=0;i<f.c.length;i++)if(i%4<3)f.c[i]*=.42;
 const m=lagen(new T.Mesh(f.geo(),S.mat),0,1,3);
 m.position.set(x,y0,z);m.rotation.y=yaw;m.scale.setScalar(g);m.renderOrder=2;
 S.K.S.add(m);grube?.hinein(m);
 // hoch: S.leuteSchritt stellt alles in S.leute auf das Gelaende
 const h={m,hoch:y0-W.hoehe(x,z),g:{position:m.position,rotation:m.rotation,updateMatrixWorld(){}},animiere(){},weg(){S.K.S.remove(m);m.geometry.dispose();const i=S.leute.indexOf(h);if(i>=0)S.leute.splice(i,1)}};
 S.leute.push(h);
 return h}
// Gerippe eines zerlegten Tiers; spiel.js ruft es als S.gerippe und merkt sich den Platz fuer die Raben
export function gerippeNach(S,w){
 /* im Wasser oder auf einer Scholle bleibt nichts liegen */if(w.w.flosser&&(w.e||w.im==='wasser'))return 1;
 const G=w.st?.grube||null,x=G?G.o.x:w.p.x,z=G?G.o.z:w.p.z;
 return w.gerippe=gerippe(S,{art:w.art,x,z,y:G?S.W.hoehe(x,z)-G.tiefe+.03:null,yaw:G?G.o.yaw+.25:w.yaw,gr:w.gr,saat:Math.abs(Math.round((w.p.x*7+w.p.z*13)*10))%9973+1,grube:G})}
