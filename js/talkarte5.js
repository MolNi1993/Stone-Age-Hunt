// Karte des Tals auf einer Tierhaut, gezeichnet aus den Daten der Welt: Fluss, See, Wald, Berge, Lager, Hoehle. Ein Meter ist eine Einheit
import {fluss,SEE,FURT,PORTAL,INSELN} from './plaetze.js';
import {ORTE} from './staemme.js';import {TAFEL} from './stammtafel.js';
import {Z} from './zeichen.js';

const X0=-560,X1=640,Z0=-560,Z1=740,HAUT='#c69f6d',KOHLE='#2a190f',ROT='#8e2c14',WEISS='#f2e6cb';
export const FARBE=Object.fromEntries(Object.entries(TAFEL).map(([s,x])=>[s,x.farbe]));
const n1=x=>x.toFixed(1),kl=(x,a,b)=>Math.max(a,Math.min(b,x));
// Zufall mit festem Anfang: die Karte sieht jedes Mal gleich aus
const zufall=s=>()=>(s=(s*16807+11)%2147483647,s/2147483647);
// glatte Linie durch Punkte
function linie(P,zu){
 const n=P.length,p=i=>zu?P[(i+n)%n]:P[kl(i,0,n-1)];
 let d='M'+P[0].map(n1);
 for(let i=0;i<(zu?n:n-1);i++){
  const[a,b,c,e]=[p(i-1),p(i),p(i+1),p(i+2)];
  d+='C'+[b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(e[0]-b[0])/6,c[1]-(e[1]-b[1])/6,c[0],c[1]].map(n1)}
 return zu?d+'z':d}
// Zeichen aus zeichen.js mitten auf die Karte; ausgesparte Stellen zeigen die Haut
export const zeichen=(name,x,y,g,farbe,grund=HAUT)=>(Z[name]||'').replace('<svg class="bild"',`<svg x="${n1(x-g/2)}" y="${n1(y-g/2)}" width="${g}" height="${g}" style="color:${farbe}"`).replaceAll('#17110d',grund);

// Umriss der gespannten Haut mit vier Zipfeln
function haut(R){
 const P=[],mx=(X0+X1)/2,mz=(Z0+Z1)/2,a=(X1-X0)/2,b=(Z1-Z0)/2;
 for(let i=0;i<48;i++){
  const w=i/48*Math.PI*2,c=Math.cos(w),s=Math.sin(w),k=1/Math.pow(Math.abs(c)**5+Math.abs(s)**5,.2),ecke=Math.pow(Math.abs(Math.sin(2*w)),6);
  const q=k*(.945-.05*(1-ecke)*Math.abs(Math.sin(w*3+1))+.045*ecke+(R()-.5)*.022);
  P.push([mx+c*a*q,mz+s*b*q])}
 return linie(P,true)}

let grund=null;
// alles, was sich nicht aendert; einmal je Sitzung
function untergrund(W){
 if(grund)return grund;
 const R=zufall(41),Baum=[],Berg=[],Gras=[];
 for(let z=Z0+60;z<Z1-40;z+=33)for(let x=X0+60;x<X1-40;x+=31){
  const X=x+(R()-.5)*24,Y=z+(R()-.5)*24,h=W.hoehe(X,Y),los=R();
  if(h<.3||Math.abs(X-fluss(Y))<20||Object.values(ORTE).some(([a,b])=>Math.hypot(a-X,b-Y)<62)||Math.hypot(PORTAL.x-X,PORTAL.z-Y)<48)continue;
  if(h>24){if(los<.34&&!Berg.some(([a,b])=>Math.abs(a-X)<62&&Math.abs(b-Y)<44))Berg.push([X,Y,.75+.5*kl(h/70,0,1)+.2*R()]);continue}
  const m=W.maske(X,Y,0);
  if(m>.42){const g=.85+.4*R();Baum.push(`M${n1(X)} ${n1(Y)}v${n1(-22*g)}M${n1(X-8*g)} ${n1(Y-4*g)}l${n1(8*g)} ${n1(-7*g)} ${n1(8*g)} ${n1(7*g)}M${n1(X-6*g)} ${n1(Y-11*g)}l${n1(6*g)} ${n1(-7*g)} ${n1(6*g)} ${n1(7*g)}`)}
  else if(los<.07)Gras.push(`M${n1(X-5)} ${n1(Y)}l-2-8M${n1(X)} ${n1(Y)}v-10M${n1(X+5)} ${n1(Y)}l3-7`)}
 const berge=Berg.sort((a,b)=>a[1]-b[1]).map(([x,y,g])=>{
  const p=(a,b)=>`${n1(x+a*g)} ${n1(y+b*g)}`;
  return`<path fill="${HAUT}" d="M${p(-34,0)}L${p(-9,-40)} ${p(0,-29)} ${p(13,-47)} ${p(37,0)}z"/><path d="M${p(-34,0)}L${p(-9,-40)} ${p(0,-29)} ${p(13,-47)} ${p(37,0)}M${p(17,-31)}L${p(25,-1)}M${p(12,-24)}L${p(16,-3)}M${p(-6,-27)}L${p(-3,-6)}"/>`}).join('');
 const ufer=[];
 for(let z=Z0-10;z<=Z1+10;z+=22)ufer.push([fluss(z)+(R()-.5)*5,z]);
 const see=Array.from({length:22},(_,i)=>{const w=i/22*Math.PI*2,q=.97+.09*R();return[SEE[0]+Math.cos(w)*206*q,SEE[1]+Math.sin(w)*165*q]}),wellen=[];
 for(const[x,z,l]of[[-290,400,60],[-190,430,70],[-320,480,54],[-220,510,80],[-130,480,50],[-270,560,56],[-170,570,52]])wellen.push(`M${x} ${z}q${l/6}-10 ${l/3} 0t${l/3} 0 ${l/3} 0`);
 for(let z=Z0+40;z<Z1-30;z+=88)if(Math.abs(z-FURT.z)>40)wellen.push(`M${n1(fluss(z)-5)} ${z}q9 14 ${n1(fluss(z+26)-fluss(z)+4)} 28`);
 // die Insel im See mit zwei Kiefern
 const[,ix,iz]=INSELN[0],insel=`<ellipse cx="${ix}" cy="${iz}" rx="25" ry="19" fill="${HAUT}" stroke="#35494d" stroke-width="4"/><path d="M${ix-7} ${iz+8}v-20m-7 14l7-7 7 7m-12-6l5-7 5 7M${ix+9} ${iz+10}v-17m-6 12l6-6 6 6" stroke="#3a2c17" stroke-width="3"/>`;
 const flecken=Array.from({length:9},()=>`<ellipse cx="${n1(X0+R()*(X1-X0))}" cy="${n1(Z0+R()*(Z1-Z0))}" rx="${n1(50+R()*120)}" ry="${n1(40+R()*90)}" fill="${R()<.5?'#7c5228':'#e2c391'}" opacity="${(.10+.12*R()).toFixed(2)}"/>`).join('');
 return grund=`<defs><radialGradient id="bl-haut" cx=".5" cy=".46" r=".72"><stop offset="0" stop-color="#d2ae7b"/><stop offset=".62" stop-color="${HAUT}"/><stop offset="1" stop-color="#8f6337"/></radialGradient><clipPath id="bl-rand"><path d="${haut(zufall(9))}"/></clipPath></defs>
<path d="${haut(zufall(9))}" fill="url(#bl-haut)" stroke="#4a2d17" stroke-width="7"/>
<g clip-path="url(#bl-rand)">${flecken}
<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${linie(ufer)}" stroke="#4c666b" stroke-width="25" opacity=".9"/><path d="${linie(see,true)}" fill="#4c666b" stroke="#35494d" stroke-width="5" opacity=".9"/>
<path d="${wellen.join('')}" stroke="#a9c1bd" stroke-width="3.4" opacity=".75"/><path d="M${FURT.x-20} ${FURT.z}h0m13 5h0m13-6h0m13 4h0" stroke="${WEISS}" stroke-width="8"/>${insel}
<path d="${Gras.join('')}" stroke="#6d4b27" stroke-width="2.6" opacity=".7"/><path d="${Baum.join('')}" stroke="#3a2c17" stroke-width="3.1"/><g stroke="${KOHLE}" stroke-width="4">${berge}</g></g></g>`}

// Verbindung zweier Lager: gebogen, damit sich die Linien nicht decken
const STRICH={krieg:{f:ROT,b:7},feind:{f:ROT,b:5,d:'16 13'},kuehl:{f:'#5b4128',b:3.4,d:'3 13'},frieden:{f:WEISS,b:5.5},bund:{f:WEISS,b:10}};
function verbindung({a,b,lage},wo=ORTE,R=58){
 const[ax,az]=wo[a],[bx,bz]=wo[b],l=Math.hypot(bx-ax,bz-az),ex=(bx-ax)/l,ez=(bz-az)/l,s=.10*l,mx=(ax+bx)/2+ez*s,mz=(az+bz)/2-ex*s,S=STRICH[lage];
 const p=t=>[(1-t)**2*ax+2*t*(1-t)*mx+t*t*bx,(1-t)**2*az+2*t*(1-t)*mz+t*t*bz],r=R/l,P=Array.from({length:15},(_,i)=>p(r+(1-2*r)*i/14));
 let zacken='';
 // Krieg: Speerspitzen quer zur Linie
 if(lage==='krieg')for(const i of[4,7,10]){const[x,y]=P[i],[u,v]=[P[i+1][0]-P[i-1][0],P[i+1][1]-P[i-1][1]],q=13/Math.hypot(u,v);zacken+=`M${n1(x-v*q-u*q*.6)} ${n1(y+u*q-v*q*.6)}L${n1(x+v*q+u*q*.6)} ${n1(y-u*q+v*q*.6)}M${n1(x-v*q+u*q*.6)} ${n1(y+u*q+v*q*.6)}L${n1(x+v*q-u*q*.6)} ${n1(y-u*q-v*q*.6)}`}
 return`<g fill="none" stroke-linecap="round"><path d="${linie(P)}" stroke="${KOHLE}" stroke-width="${S.b+3}" opacity="${lage==='kuehl'?0:.55}" ${S.d?`stroke-dasharray="${S.d}"`:''}/><path d="${linie(P)}" stroke="${S.f}" stroke-width="${S.b}" ${S.d?`stroke-dasharray="${S.d}"`:''}/>${lage==='bund'?`<path d="${linie(P)}" stroke="${ROT}" stroke-width="2.6"/>`:''}${zacken?`<path d="${zacken}" stroke="${ROT}" stroke-width="5.500"/>`:''}</g>`}
const zelt=(x,z,f,g=1)=>{const p=(a,b)=>`${n1(x+a*g)} ${n1(z+b*g)}`;return`<path fill="${HAUT}" stroke="${f}" stroke-width="5.500" stroke-linejoin="round" stroke-linecap="round" d="M${p(-24,14)}L${p(0,-24)} ${p(24,14)}z"/><path stroke="${f}" stroke-width="5" stroke-linecap="round" fill="none" d="M${p(0,-24)}l${n1(-7*g)} ${n1(-9*g)}M${p(0,-24)}l${n1(7*g)} ${n1(-9*g)}"/><path fill="${f}" d="M${p(-7,14)}L${p(0,-7)} ${p(7,14)}z"/>`};
const schrift=(x,y,text,f=KOHLE,klasse='')=>`<text x="${n1(x)}" y="${n1(y)}" fill="${f}" class="${klasse}">${text}</text>`;

// o: {inseln:[{x,z,name}], boote:[{x,z}], W, linien:St.linien(), lager:[{id,name,zerfallen}], zuege:[{von,x,z,zx,zz,text}], ich:{x,z,yaw}|null, hoehle, titel}
export function talkarte(o){
 let s=o.linien.map(l=>verbindung(l)).join('');
 s+=zeichen('hoehle',PORTAL.x+8,PORTAL.z-6,64,KOHLE)+schrift(PORTAL.x+6,PORTAL.z+56,o.hoehle,KOHLE,'klein');
 for(const l of o.lager){
  const[x,z]=ORTE[l.id],f=l.zerfallen?'#7b6347':FARBE[l.id];
  s+=`<g class="bl-ort" ${l.id==='clan'?'':`data-bl-stamm="${l.id}"`}><circle cx="${x}" cy="${z}" r="66" fill="${HAUT}" opacity=".62"/>${zelt(x-22,z+6,f)}${zeichen(l.id,x+27,z-2,50,f)}${schrift(x,z+56,l.name,f)}</g>`}
 // Siedlungen als kleine Zelte, freie Plaetze als Feuerstelle
 for(const w of o.siedlungen||[]){const q={...w,x:kl(w.x,X0+140,X1-110),z:kl(w.z,Z0+66,Z1-84)},f=FARBE[q.herr]||KOHLE;// was ausserhalb liegt, steht am Rand
  s+=q.herr?`<g class="bl-siedlung"><circle cx="${q.x}" cy="${q.z}" r="30" fill="${HAUT}" opacity=".62"/>${zelt(q.x,q.z,f,.72)}${q.herr==='clan'?schrift(q.x,q.z+38,q.name,f,'klein'):''}</g>`:`<circle cx="${q.x}" cy="${q.z}" r="${q.nahme?17:9}" fill="none" stroke="${q.nahme?ROT:KOHLE}" stroke-width="${q.nahme?6:4}" stroke-dasharray="5 6" opacity="${q.nahme?1:.7}"/>`}
 for(const q of o.inseln||[])s+=schrift(q.x,q.z-30,q.name,WEISS,'klein');
 // eigene Boote; was am Lager liegt, steckt nicht unter dem Zelt
 for(const q of o.boote||[])if(q.x>X0+40&&q.x<X1-40&&q.z>Z0+40&&q.z<Z1-40)s+=`<path fill="#a8703a" stroke="${KOHLE}" stroke-width="4" stroke-linejoin="round" d="M${n1(q.x-21)} ${n1(q.z-7)}q21 9 42 0q-8 18-21 18t-21-18z"/>`;
 for(const q of o.zuege){
  const w=Math.atan2(q.zz-q.z,q.zx-q.x),c=Math.cos(w),n=Math.sin(w),f=FARBE[q.von];
  s+=`<g class="bl-zug" stroke="${f}" stroke-linecap="round" fill="none"><path d="M${n1(q.x)} ${n1(q.z)}L${n1(q.zx-c*70)} ${n1(q.zz-n*70)}" stroke-width="4" stroke-dasharray="2 15"/><g class="bl-puls"><circle cx="${n1(q.x)}" cy="${n1(q.z)}" r="27" fill="${HAUT}" stroke-width="5"/>${[-9,0,9].map(d=>`<path stroke-width="4.500" d="M${n1(q.x-c*13-n*d)} ${n1(q.z-n*13+c*d)}L${n1(q.x+c*(15-Math.abs(d)*.5)-n*d)} ${n1(q.z+n*(15-Math.abs(d)*.5)+c*d)}"/>`).join('')}</g></g>${q.text?schrift(q.x,q.z-38,q.text,f,'klein'):''}`}
 if(o.ich){
  // im Lager steht der Pfeil daneben, sonst verdeckt er die Zelte
  const{x,z,yaw}=o.ich,nah=Object.values(ORTE).find(([a,b])=>Math.hypot(a-x,b-z)<62),X=nah?nah[0]-78:kl(x,X0+50,X1-50),Y=nah?nah[1]-6:kl(z,Z0+50,Z1-50);
  s+=`<g transform="translate(${n1(X)} ${n1(Y)}) rotate(${n1(-yaw*57.296)})"><circle r="25" fill="${WEISS}" stroke="${KOHLE}" stroke-width="4"/><path d="M0-19 12.500 14 0 6.500-12.500 14z" fill="${ROT}"/></g>`}
 return`<svg class="bl-karte" viewBox="${X0} ${Z0} ${X1-X0} ${Z1-Z0}" role="img" aria-label="${o.titel}">${untergrund(o.W)}<g clip-path="url(#bl-rand)">${s}</g></svg>`}

// ---------- Das ganze Weite Land ----------
// Dieselbe Haut, aber ein Punkt sind rund drei Meter. Land steht nur da, wo man schon war; wo die Staemme lagern, weiss jeder ungefaehr
const WX=x=>30+x*.315,WZ=z=>18+z*.36,WO=Object.fromEntries(Object.entries(ORTE).map(([s,[x,z]])=>[s,[WX(x),WZ(z)]]));
// Im Tal stehen vier Lager dicht beisammen: auf der Karte ruecken sie auseinander
Object.assign(WO,{raben:[WO.raben[0]-34,WO.raben[1]-22],baeren:[WO.baeren[0]+22,WO.baeren[1]-26],otter:[WO.otter[0]-8,WO.otter[1]+10],clan:[WO.clan[0]+16,WO.clan[1]]});
for(const s in WO)WO[s]=[kl(WO[s][0],X0+132,X1-140),kl(WO[s][1],Z0+84,Z1-112)];
function weitgrund(W,bekannt){
 const R=zufall(77),Baum=[],Berg=[],Gras=[],See=[],land=W.land;
 for(let y=Z0+52;y<Z1-50;y+=27)for(let x=X0+52;x<X1-50;x+=26){
  const X=x+(R()-.5)*17,Y=y+(R()-.5)*17,wx=(X-30)/.315,wz=(Y-18)/.36,g=.7+.35*R(),los=R();
  if(!land||bekannt(wx,wz)<.5)continue;
  const o=land.rechne(wx,wz);
  if(o.h<-.2){See.push(`<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="21" ry="20"/>`);continue}
  if(Object.values(WO).some(([a,b])=>Math.abs(a-X)<46&&Y-b>-40&&Y-b<62))continue;
  if(o.h>150){if(los<.55&&!Berg.some(([a,b])=>Math.abs(a-X)<34&&Math.abs(b-Y)<24))Berg.push([X,Y,.42+.3*kl((o.h-150)/250,0,1)+.1*R()])}
  else if(o.wald>.42){Baum.push(`M${n1(X)} ${n1(Y)}v${n1(-19*g)}M${n1(X-7*g)} ${n1(Y-4*g)}l${n1(7*g)} ${n1(-7*g)} ${n1(7*g)} ${n1(7*g)}M${n1(X-5*g)} ${n1(Y-10*g)}l${n1(5*g)} ${n1(-6*g)} ${n1(5*g)} ${n1(6*g)}`)}
  else if(los<.12)Gras.push(`M${n1(X-4)} ${n1(Y)}l-2-6M${n1(X)} ${n1(Y)}v-8M${n1(X+4)} ${n1(Y)}l3-6`)}
 const berge=Berg.sort((a,b)=>a[1]-b[1]).map(([x,y,g])=>{const p=(a,b)=>`${n1(x+a*g)} ${n1(y+b*g)}`;return`<path fill="${HAUT}" d="M${p(-34,0)}L${p(-9,-40)} ${p(0,-29)} ${p(13,-47)} ${p(37,0)}z"/><path d="M${p(-34,0)}L${p(-9,-40)} ${p(0,-29)} ${p(13,-47)} ${p(37,0)}M${p(17,-31)}L${p(25,-1)}"/>`}).join('');
 const rand=haut(zufall(9));
 return`<defs><radialGradient id="bl-haut" cx=".5" cy=".46" r=".72"><stop offset="0" stop-color="#d2ae7b"/><stop offset=".62" stop-color="${HAUT}"/><stop offset="1" stop-color="#8f6337"/></radialGradient><clipPath id="bl-rand"><path d="${rand}"/></clipPath></defs>
<path d="${rand}" fill="url(#bl-haut)" stroke="#4a2d17" stroke-width="7"/><g clip-path="url(#bl-rand)"><g fill="#4c666b" opacity=".85">${See.join('')}</g><g fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".75"><path d="${Gras.join('')}" stroke="#6d4b27" stroke-width="2.2"/><path d="${Baum.join('')}" stroke="#3a2c17" stroke-width="2.5"/><g stroke="${KOHLE}" stroke-width="3">${berge}</g></g></g>`}
// o: {W, titel, bekannt(x,z), wahl:Stamm|null, ich, lager:[{id,name,kennt,zerfallen}], buende:[{kopf,mit,f}], linien, zuege:[{von,x,z,zx,zz}]}
export function weitkarte(o){
 let s='';const R=36;
 // Buendnisse: breite helle Bahnen vom ersten zu den uebrigen, alle im Bund mit demselben Ring
 const ring={};
 for(const b of o.buende)for(const m of b.mit){ring[m]=b.f;if(m!==b.kopf)s+=verbindung({a:b.kopf,b:m,lage:'bund'},WO,R+6)}
 s+=o.linien.map(l=>verbindung(l,WO,R+6)).join('');
 for(const l of o.lager){const[x,z]=WO[l.id],f=l.zerfallen?'#7b6347':FARBE[l.id],an=o.wahl===l.id,halb=[...l.name].reduce((s,c)=>s+(c>'\u2e80'?16:9.5),0);/* lange Namen am Rand ruecken nach innen */
  s+=`<g class="bl-ort" ${l.id==='clan'?'':`data-bl-stamm="${l.id}"`} opacity="${l.kennt?1:.55}"><circle cx="${n1(x)}" cy="${n1(z)}" r="${R}" fill="${an?WEISS:HAUT}" stroke="${ring[l.id]||f}" stroke-width="${ring[l.id]?7:2.5}" ${l.kennt?'':'stroke-dasharray="7 8"'}/>${zeichen(l.id,x,z,48,f,an?WEISS:HAUT)}${schrift(Math.max(X0+45+halb,Math.min(X1-45-halb,x)),z+62,l.name,f)}</g>`}
 for(const q of o.zuege){const x=WX(q.x),z=WZ(q.z),zx=WX(q.zx),zz=WZ(q.zz),w=Math.atan2(zz-z,zx-x),c=Math.cos(w),n=Math.sin(w),f=FARBE[q.von],l=Math.hypot(zx-x,zz-z);
  s+=`<g class="bl-zug" stroke="${f}" stroke-linecap="round" fill="none">${l>60?`<path d="M${n1(x)} ${n1(z)}L${n1(zx-c*44)} ${n1(zz-n*44)}" stroke-width="4" stroke-dasharray="2 13"/>`:''}<g class="bl-puls"><circle cx="${n1(x)}" cy="${n1(z)}" r="19" fill="${HAUT}" stroke-width="4.500"/>${[-6,0,6].map(d=>`<path stroke-width="3.500" d="M${n1(x-c*9-n*d)} ${n1(z-n*9+c*d)}L${n1(x+c*(10-Math.abs(d)*.5)-n*d)} ${n1(z+n*(10-Math.abs(d)*.5)+c*d)}"/>`).join('')}</g></g>`}
 if(o.ich){const{x,z,yaw}=o.ich,nah=Object.entries(ORTE).find(([,[a,b]])=>Math.hypot(a-x,b-z)<90),X=nah?WO[nah[0]][0]-52:kl(WX(x),X0+50,X1-50),Y=nah?WO[nah[0]][1]-6:kl(WZ(z),Z0+50,Z1-50);
  s+=`<g transform="translate(${n1(X)} ${n1(Y)}) rotate(${n1(-yaw*57.296)}) scale(.8)"><circle r="25" fill="${WEISS}" stroke="${KOHLE}" stroke-width="4"/><path d="M0-19 12.500 14 0 6.500-12.500 14z" fill="${ROT}"/></g>`}
 return`<svg class="bl-karte" viewBox="${X0} ${Z0} ${X1-X0} ${Z1-Z0}" role="img" aria-label="${o.titel}">${weitgrund(o.W,o.bekannt)}<g clip-path="url(#bl-rand)">${s}</g></svg>`}
