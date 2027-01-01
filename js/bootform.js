// Modelle der Boote: Floss, Einbaum, Segel aus Haeuten, Paddel und Stange, Bauzustaende, Zeichen am Ufer. Fahren: bootfahrt.js, Spielteil: boot.js
// Bug zeigt nach +z, y=0 liegt auf der Wasserlinie.
import {T} from './kern.js';import {Form,C,v3,zufall,teil} from './form.js';import {RI,RI2,LE} from './lager.js';
const PI=Math.PI,kl=T.MathUtils.clamp,mi=(a,b,t)=>a+(b-a)*t;
const RINDE=[.92,.84,.74],SPLINT=[.46,.33,.19],KOHLE=[.060,.046,.036],SEIL=[.42,.33,.21];
let F=null;const einmal=(k,f)=>(F??={})[k]??=f();
// ---------- Floss: sieben Staemme, drei Querhoelzer, Bastseile ----------
export const STAEMME=7;
const STAMM=i=>{const R=zufall(i*37+11);return{x:(i-3)*.302+(R()-.5)*.02,r:.142+.014*R(),l:2.16+.20*R()-Math.abs(i-3)*.05,v:(R()-.5)*.16,y:-.035+.012*(R()-.5),b:[R()-.5,R()-.5,R()-.5]}};
function flossStamm(f,i){
 const s=STAMM(i),P=[-1,-.5,0,.5,1].map((t,k)=>v3(s.x+(k&&k<4?s.b[k-1]*.045:0),s.y,s.v+s.l*t));
 f.rohr(P,[s.r*.95,s.r,s.r*.99,s.r*.96,s.r*.88],RINDE,i%2?RI:RI2,{seg:12,sub:3,uv:.55,rau:.04,deckel:0,w0:i});
 // Schnittflaechen, vorn schraeg angehauen
 for(const e of[-1,1]){const o=v3(s.x,s.y,s.v+s.l*e),q=v3(s.x,s.y+(e>0?.03:0),s.v+s.l*e+e*.05);f.rohr([o,q],[e>0?s.r*.90:s.r*.96,e>0?s.r*.62:s.r*.80],SPLINT,0,{seg:12,sub:2,w0:i})}
 // Aststummel
 const R=zufall(i+5);for(let k=0;k<2;k++){const z=s.v+(R()-.5)*3.2,a=.6+R()*.5*(k?-1:1),o=v3(s.x+Math.sin(a*(k?-1:1))*s.r*.7,s.y+s.r*.72,z);f.rohr([o,v3(o.x+Math.sin(a*(k?-1:1))*.05,o.y+.045,o.z+.02)],[.026,.017],SPLINT,0,{seg:7,sub:1})}}
const QUER=[-1.52,.02,1.50];
export function flossForm(n=STAEMME,fertig=1){return einmal('floss'+n+fertig,()=>{
 const f=new Form,Y=STAMM(3);for(let i=0;i<n;i++)flossStamm(f,i);
 if(!fertig)return f.geo();
 for(const[j,z]of QUER.entries()){
  f.rohr([v3(-1.12,.150,z-.02),v3(-.4,.158,z+.02),v3(.4,.152,z-.01),v3(1.13,.155,z+.02)],[.047,.053,.051,.045],RINDE,RI,{seg:9,sub:4,uv:.3,rau:.05});
  for(const s of[-1,1])f.rohr([v3(1.125*s,.154,z+.01*s),v3(1.145*s,.154,z+.01*s)],[.045,.036],SPLINT,0,{seg:9,sub:1});
  // je Stamm ein Kreuzbund um Querholz und Stamm
  for(let i=0;i<n;i++){const q=STAMM(i),x=q.x;for(const s of[-1,1]){const P=[];for(let k=0;k<=12;k++){const a=k/12*PI*2;P.push(v3(x+s*.030+Math.cos(a)*.030*s,.070+Math.sin(a)*(k>6?.135:.142),z+Math.cos(a)*(.072+.012*Math.abs(Math.sin(a)))+s*.004))}f.rohr(P,.0098,SEIL,4,{seg:5,sub:1,deckel:0});}
   f.rohr([v3(x-.055,.206,z-.030),v3(x,.213,z),v3(x+.055,.206,z+.030)],.0098,SEIL,4,{seg:5,sub:2,deckel:0})}}
 // Fell in der Mitte, etwas verrutscht
 f.platte((u,v)=>{const a=(u-.5)*2,b=(v-.5)*2,ra=1-.10*Math.sin(u*9+v*4)*Math.abs(a)-.08*Math.sin(v*11),x=a*.60*ra,z=.92+b*.50*(1-.07*Math.sin(u*13)),w=Math.abs(Math.sin((x+3*.302+.151)*PI/.302)),p=v3(x,.118-.030*(1-w)+.004*Math.sin(u*21)*Math.sin(v*17),z);p.tu=u*1.2;p.tv=v;return p},30,14,[.95,.86,.72],LE);
 // Buendel und Seilrolle am Heck
 f.rohr([v3(-.46,.20,-1.86),v3(-.05,.215,-1.82),v3(.30,.20,-1.88)],[.070,.095,.066],C.leder,1,{seg:12,sub:5,rau:.08});for(const x of[-.27,.10])f.wickel(v3(x-.012,.208,-1.85),v3(x+.012,.208,-1.85),.092,3,.007,SEIL);
 f.wickel(v3(.72,.135,-1.86),v3(.72,.185,-1.86),t=>.13+.012*Math.sin(t*40),5,.012,SEIL);
 return f.geo()})}
// ---------- Mast: zwei schraege Stangen, dazwischen haengt das Segel an einer Rah ----------
export const MAST={z:.42,hoch:3.92};// weit vorn und hoch: wer am Heck steht, sieht unter dem Segel hindurch
export function mastForm(){return einmal('mast',()=>{const f=new Form,z=MAST.z;
 for(const s of[-1,1]){f.rohr([v3(.98*s,.10,z-.02),v3(.52*s,1.90,z+.01*s),v3(-.10*s,MAST.hoch+.22,z+.03*s)],[.043,.037,.024],[.80,.70,.58],RI,{seg:9,sub:6,uv:.25,rau:.05});f.wickel(v3(.985*s,.13,z-.02),v3(.95*s,.24,z-.02),.052,5,.009,SEIL)}
 f.wickel(v3(0,MAST.hoch-.10,z),v3(0,MAST.hoch+.06,z),.052,6,.010,SEIL);
 // Stage nach vorn und hinten
 for(const[x,q]of[[0,2.02],[.98,-1.50],[-.98,-1.50]])f.rohr([v3(0,MAST.hoch-.02,z),v3(x*.5,mi(MAST.hoch,.1,.52)-.05,mi(z,q,.5)),v3(x,.16,q)],.0085,SEIL,4,{seg:5,sub:6,deckel:0});
 return f.geo()})}
// Segel: vier Haeute, mit Sehnen vernaeht. Ursprung an der Rah, haengt nach -y; der Bauch steht in +z (Wind von hinten)
const SEGEL=1.72;
export function segelForm(){return einmal('segel',()=>{const f=new Form,H=SEGEL,oben=.80,unten=1.00,w=(u,v)=>mi(oben,unten,v)*(u-.5)*2;
 const tief=(u,v)=>.46*Math.sin(PI*kl(u,0,1))**.8*Math.sin(PI*kl(v*.86+.10,0,1));
 for(let j=0;j<2;j++)for(let i=0;i<2;i++){const farb=[[1.02,.88,.70],[.86,.70,.54],[.94,.80,.62],[1.08,.95,.78]][j*2+i];
  f.platte((a,b)=>{const u=(i+a)*.5,v=(j+b)*.5,r=.02*Math.sin(v*19+i*2)*(u<.02||u>.98?1:0)+.02*Math.sin(u*23)*(v>.98?1:0),p=v3(w(u,v)+r,-v*H-(v>.98?.03*Math.sin(u*9):0),tief(u,v)+.012*Math.sin(u*31+v*7)*Math.sin(v*23));p.tu=u*1.7+i*.31+j*.17;p.tv=v*1.9+j*.4;return p},12,12,farb,LE)}
 // Naehte und Saum
 for(let k=0;k<=32;k++){const v=k/32,p=v3(0,-v*H,tief(.5,v)+.006);f.rohr([v3(-.022,p.y-.01,p.z),v3(.022,p.y+.012,p.z)],.0035,C.sehne,4,{seg:4,sub:1,deckel:0})}
 for(let k=0;k<=30;k++){const u=k/30,p=v3(w(u,.5),-.5*H,tief(u,.5)+.006);f.rohr([v3(p.x-.008,p.y-.02,p.z),v3(p.x+.008,p.y+.02,p.z)],.0035,C.sehne,4,{seg:4,sub:1,deckel:0})}
 // Handzeichen des Clans in Ocker
 for(let k=0;k<5;k++){const a=-.9+k*.45+PI/2,o=v3(.02,-.80,0),l=.30;f.rohr([.42,.75,1].map(t=>{const x=o.x+Math.cos(a)*l*t,y=o.y+Math.sin(a)*l*t;return v3(x,y,tief(x/(2*.9)+.5,-y/H)+.010)}),.024,C.ocker,1,{seg:6,sub:3,flach:.35})}
 return f.geo()})}
export function rahForm(){return einmal('rah',()=>{const f=new Form;f.rohr([v3(-.94,.0,0),v3(0,.025,0),v3(.94,0,0)],[.024,.030,.022],[.85,.74,.60],RI,{seg:8,sub:6,uv:.2});for(let i=0;i<8;i++){const x=-.77+i*.22;f.wickel(v3(x-.012,.01,0),v3(x+.012,.01,0),.036,2,.006,SEIL)}return f.geo()})}
export function baumForm(){return einmal('baum',()=>{const f=new Form;f.rohr([v3(-1.10,0,0),v3(0,.012,0),v3(1.10,0,0)],[.019,.023,.018],[.85,.74,.60],RI,{seg:8,sub:5,uv:.2});return f.geo()})}
// ---------- Einbaum ----------
export const RUMPF={L:2.92,B:.41,kiel:-.21,bord:.30};
const breite=s=>RUMPF.B*Math.pow(Math.max(0,1-Math.pow(Math.abs(s),2.6)),.6),kiel=s=>RUMPF.kiel+.36*Math.pow(Math.abs(s),3.6),bord=s=>RUMPF.bord+.13*Math.pow(Math.abs(s),3);
const spant=(s,a,dw,dk)=>{const w=Math.max(0,breite(s)-dw),k=kiel(s)+dk,g=bord(s),c=Math.cos(a),q=Math.sin(a);return v3(Math.sign(c)*Math.pow(Math.abs(c),.72)*w,g-(g-k)*Math.pow(q,.82),s*RUMPF.L)};
export function einbaumForm(){return einmal('einbaum',()=>{const f=new Form,I=.885,fasen=(u,v)=>.86+.24*Math.sin(v*23+Math.sin(u*37)*2)*Math.sin(u*71);
 // aussen, innen (gebrannt und geschabt), Bordkante
 f.platte((u,v)=>{const s=(u-.5)*2,p=spant(s*.999,v*PI,0,0);p.tu=v*1.3;p.tv=s*RUMPF.L;return p},64,20,(u,v)=>{const k=fasen(u,v),t=.5+.5*Math.sin(v*PI);return[mi(.235,.115,t)*k,mi(.150,.070,t)*k,mi(.088,.044,t)*k]},0);
 f.platte((u,v)=>{const s=(u-.5)*2*I,e=Math.pow(Math.abs(u-.5)*2,9),p=spant(s,(1-v)*PI,.050,.075+.24*e);p.tu=v*1.1;p.tv=s*RUMPF.L;return p},60,18,(u,v)=>{const k=fasen(u*1.3,v*1.4),t=Math.sin(v*PI),r=.5+.5*Math.sin(u*43+v*9);return[mi(.225,mi(.050,.105,r),t)*k,mi(.145,mi(.036,.068,r),t)*k,mi(.086,mi(.026,.043,r),t)*k]},0);
 for(const q of[-1,1])f.platte((u,v)=>{const s=(u-.5)*2,i=kl(s,-I,I),a=spant(s*.999,q>0?0:PI,0,0),b=spant(i,q>0?0:PI,.050,.075);if(Math.abs(s)>I)b.x*=Math.max(0,(1-Math.abs(s))/(1-I));const p=(q>0?a.lerp(b,v):b.lerp(a,v));p.y+=.012*Math.sin(v*PI);p.tu=v*.1;p.tv=s*3;return p},56,3,[.285,.190,.110],0);
 // Endklotz oben zu
 for(const e of[-1,1])f.platte((u,v)=>{const s=e*mi(I*.985,.999,v),w=Math.max(.002,breite(s)-.0),p=v3((u-.5)*2*w*e,bord(s)+.012*Math.sin(u*PI),s*RUMPF.L);p.tu=u*.5;p.tv=v*.4;return p},10,6,[.275,.183,.106],0);
 // Sitzhoelzer, mit Bast an den Bord gebunden, darauf ein Stueck Fell
 for(const z of[.55,-.60,-1.72]){const s=z/RUMPF.L,w=breite(s)-.03,y=bord(s)-.115;f.rohr([v3(-w,y,z),v3(0,y+.008,z+.01),v3(w,y,z)],[.026,.029,.026],SPLINT,0,{seg:9,sub:4});for(const q of[-1,1])f.wickel(v3((w-.05)*q,y,z),v3((w-.02)*q,y,z),.033,3,.006,SEIL);f.platte((u,v)=>{const a=(v-.5)*2,p=v3((u-.5)*.40,y+.036-.075*a*a+.004*Math.sin(u*17),z+a*.085);p.tu=u*.5;p.tv=v*.3;return p},8,8,[.80,.66,.50],LE)}
 // Ritzband am Bug: Wellen in Ocker
 for(const q of[-1,1]){const P=[];for(let i=0;i<=14;i++){const s=.60+i*.024,w=spant(s,q>0?.33+.06*(i%2):PI-.33-.06*(i%2),-.006,0);P.push(w)}f.rohr(P,.0075,C.ocker,1,{seg:5,sub:2,flach:.6,deckel:0})}
 // Leine am Bug
 {const y=bord(.91),z=RUMPF.L*.91,w=breite(.91);for(const e of[0,.02])f.rohr([v3(-w-.012,y-.10,z+e),v3(-w-.008,y+.006,z+e),v3(0,y+.026,z+e),v3(w+.008,y+.006,z+e),v3(w+.012,y-.10,z+e)],.0085,SEIL,4,{seg:5,sub:3,deckel:0});f.wickel(v3(0,.0,RUMPF.L*.70),v3(0,.05,RUMPF.L*.70),t=>.10+.012*Math.sin(t*37),4,.0085,SEIL)}
 return f.geo()})}
// Der Stamm am Ufer: 0 roh, 1 oben abgeflacht und mit Glut gefuellt, 2 halb ausgehoehlt
export function rohlingForm(k){return einmal('roh'+k,()=>{const f=new Form,L=RUMPF.L,r=.44;
 if(!k){f.rohr([-1,-.5,0,.5,1].map((t,i)=>v3([0,.04,-.03,.03,0][i],r*.45,t*L)),[r*1.05,r,r*.98,r*.95,r*.92],RINDE,RI,{seg:16,sub:4,uv:1.2,rau:.05,deckel:0});for(const e of[-1,1])f.rohr([v3(0,r*.45,e*L),v3(0,r*.45,e*(L+.05))],[r*.95,r*.72],SPLINT,0,{seg:16,sub:1});return f.geo()}
 const t0=k===1?.13:.30,I=.80;f.platte((u,v)=>{const s=(u-.5)*2,p=spant(s*.999,v*PI,-.03,-.05);p.tu=v*1.3;p.tv=s*L;return p},44,14,(u,v)=>{const q=Math.sin(v*PI),n=.85+.3*Math.sin(u*61+v*13);return[mi(.40,.30,q)*n,mi(.28,.21,q)*n,mi(.16,.125,q)*n]},0);
 f.platte((u,v)=>{const s=(u-.5)*2,x=(v-.5)*2,w=breite(s)+.03,m=Math.max(0,1-Math.pow(Math.abs(s)/I,6))*Math.pow(Math.max(0,1-Math.pow(Math.abs(x)/.80,4)),.8),p=v3(-x*w,bord(s)-t0*m+.012*Math.sin(u*47)*Math.sin(v*31)*m,s*L);p.tu=v;p.tv=s*L;return p},48,16,(u,v)=>{const s=Math.abs(u-.5)*2,x=Math.abs(v-.5)*2,m=s<I*.97&&x<.76?1:0,n=.8+.4*Math.sin(u*83+v*29);return m?KOHLE.map(e=>e*n):[.42*n,.30*n,.17*n]},0);
 return f.geo()})}
// ---------- Kajak: Gerippe aus Treibholz und Knochen, darueber Robbenhaut ----------
export const KAJAK={L:2.55,B:.30,kiel:-.115,bord:.135,zc:-.30,rx:.205,rz:.36};
const kb=s=>KAJAK.B*Math.pow(Math.max(0,1-Math.pow(Math.abs(s),2.1)),.85),kk=s=>KAJAK.kiel+.27*Math.pow(Math.abs(s),3.2),kg=s=>KAJAK.bord+.17*Math.pow(Math.abs(s),3);
const kdeck=(x,z)=>{const s=z/KAJAK.L,b=Math.max(.004,kb(s)),q=kl(x/b,-1,1);return kg(s)+.075*(1-s*s)*(1-q*q)};
// Spant: a 0 rechts oben .. PI links oben, unten flach mit Kante
const kspant=(s,a,dw=0)=>{const w=Math.max(0,kb(s)-dw),k=kk(s)+dw,g=kg(s),c=Math.cos(a),q=Math.sin(a);return v3(Math.sign(c)*Math.pow(Math.abs(c),.62)*w,g-(g-k)*Math.pow(q,.80),s*KAJAK.L)};
const HAUT=[.50,.375,.235],RIPPE=.30;
// durch die gespannte Haut zeichnen sich Rippen und Laengshoelzer ab
const hautFarbe=(z,quer,nass)=>{const r=Math.abs(((z/RIPPE)%1+1)%1-.5)*RIPPE,rip=Math.exp(-(r*r)/.00035),n=.90+.10*Math.sin(z*17+quer*5)*Math.sin(quer*23+z*3)+.06*Math.sin(z*61+quer*41),k=n*(1-.30*rip)*(1-.34*nass);return[HAUT[0]*k,HAUT[1]*k*(1-.03*nass),HAUT[2]*k*(1-.05*nass)]};
function kajakHaut(f){
 f.platte((u,v)=>{const s=(u-.5)*2,p=kspant(s*.998,v*PI);p.tu=v*.9;p.tv=s*KAJAK.L*.8;return p},136,22,(u,v)=>{const z=(u-.5)*2*KAJAK.L,q=Math.abs(v-.5)*2,holz=Math.exp(-((q-.52)**2)/.0009)+Math.exp(-(q*q)/.0006)+Math.exp(-((q-.98)**2)/.0008);return hautFarbe(z,v*3,1-T.MathUtils.smoothstep(q,.62,.86)).map(e=>e*(1-.26*Math.min(1,holz)))},LE)}
export function kajakForm(){return einmal('kajak',()=>{const f=new Form,{L,zc,rx,rz}=KAJAK,GR=.52;kajakHaut(f);
 // Deck vorn und hinten, um die Luke ein Feld, das vom Rand der Luke nach aussen laeuft
 const deck=(x,z)=>{const p=v3(x,kdeck(x,z),z);p.tu=x*1.4+.5;p.tv=z*.8;return p},farbe=(x,z)=>hautFarbe(z,x*4+7,0).map(e=>e*(1-.22*Math.exp(-(x*x)/.00012)));
 for(const[a,b,n]of[[zc+GR,L*.998,56],[-L*.998,zc-GR,46]])f.platte((u,v)=>{const z=mi(a,b,u),w=kb(z/L);return deck((v-.5)*2*w,z)},n,12,(u,v)=>{const z=mi(a,b,u);return farbe((v-.5)*2*kb(z/L),z)},LE);
 const feld=(u,v)=>{const a=u*PI*2,c=Math.cos(a),s=Math.sin(a),x0=c*rx,z0=s*rz;let t=GR/Math.max(1e-4,Math.abs(s));for(let i=0;i<3;i++){const b=kb((zc+s*Math.min(t,GR/Math.max(1e-4,Math.abs(s))))/L);t=Math.min(GR/Math.max(1e-4,Math.abs(s)),b/Math.max(1e-4,Math.abs(c)))}return[mi(x0,c*t,v),zc+mi(z0,s*t,v)]};
 f.platte((u,v)=>deck(...feld(1-u,v)),56,6,(u,v)=>farbe(...feld(1-u,v)),LE);
 // Luke: der Blick hinein endet im Dunkeln auf einem Fell
 f.platte((u,v)=>{const a=u*PI*2,k=v<.3?1+.10*v/.3:mi(1.10,0,(v-.3)/.7),x=Math.cos(a)*rx*k,z=zc+Math.sin(a)*rz*k,y=mi(kdeck(x,z),KAJAK.kiel+.045,Math.pow(kl(v/.62,0,1),.8));const p=v3(x,y,z);p.tu=x*1.6;p.tv=z*1.6;return p},30,10,(u,v)=>{const k=mi(.20,.34,kl(v*1.4-.4,0,1));return[k*.62,k*.46,k*.31]},LE);
 // Suellrand aus gebogenem Holz, mit Sehne angenaeht
 {const P=[];for(let i=0;i<=26;i++){const a=i/26*PI*2,x=Math.cos(a)*rx,z=zc+Math.sin(a)*rz;P.push(v3(x,kdeck(x,z)+.020,z))}f.rohr(P,.0125,C.hell,0,{seg:8,sub:2,deckel:0});for(let i=0;i<40;i++){const a=(i+.5)/40*PI*2,x=Math.cos(a),z=Math.sin(a);f.rohr([v3(x*(rx-.013),kdeck(x*rx,zc+z*rz)+.024,zc+z*(rz-.013)),v3(x*(rx+.004),kdeck(x*rx,zc+z*rz)+.035,zc+z*(rz+.004)),v3(x*(rx+.024),kdeck(x*(rx+.024),zc+z*(rz+.024))+.003,zc+z*(rz+.024))],.0026,C.sehne,4,{seg:4,sub:2,deckel:0})}}
 // Naht auf dem Deck
 for(const[a,b]of[[zc+rz+.05,L*.93],[-L*.93,zc-rz-.05]])for(let z=a;z<b;z+=.052)f.rohr([v3(-.014,kdeck(0,z)+.0015,z-.008),v3(0,kdeck(0,z)+.0045,z),v3(.014,kdeck(0,z)+.0015,z+.008)],.0021,C.sehne,4,{seg:4,sub:1,deckel:0});
 // Riemen quer ueber dem Deck, mit Knebeln aus Knochen
 for(const z of[.36,.74,1.22,-.86,-1.22]){const w=kb(z/L),P=[];for(let i=0;i<=8;i++){const x=(i/4-1)*w*.995;P.push(v3(x,kdeck(x,z)+.006,z))}f.rohr(P,.0052,C.leder,1,{seg:6,sub:2,flach:.7,deckel:0});f.rohr([v3(.07,kdeck(.07,z)+.012,z-.016),v3(.07,kdeck(.07,z)+.013,z+.016)],[.0060,.0060],C.knochen,2,{seg:7,sub:2})}
 // Leinenteller vor der Luke, dahinter zwei Haken fuer die Harpune
 {const z=.24,y=kdeck(0,z);for(const s of[-1,1])f.rohr([v3(.085*s,y-.01,z-.07),v3(.080*s,y+.045,z-.06)],[.008,.006],C.hell,0,{seg:6,sub:2});f.wickel(v3(0,y+.012,z),v3(0,y+.052,z),t=>.098+.010*Math.sin(t*47),6,.0055,SEIL);for(const q of[.62,1.02]){const x=.155*(1-q*.18),h=kdeck(x,q);f.rohr([v3(x,h-.005,q),v3(x+.004,h+.030,q),v3(x+.030,h+.040,q)],[.0070,.0062,.0045],C.knochen,2,{seg:6,sub:3})}}
 // Bug und Heck: Beschlag aus Geweih
 for(const e of[-1,1]){const y=(kk(1)+kg(1))/2;f.rohr([v3(0,y-.075,L*.965*e),v3(0,y-.01,L*1.004*e),v3(0,y+.085,L*1.006*e)],[.010,.016,.009],C.knochen,2,{seg:8,sub:3});f.wickel(v3(0,y+.02,L*.985*e),v3(0,y+.05,L*.985*e),.020,4,.0026,C.sehne)}
 return f.geo()})}
// Im Bau: 0 Kiel und Bordhoelzer, 1 alle Rippen, 2 die Haut ist unten aufgespannt
export function kajakBau(k){return einmal('kajakbau'+k,()=>{const f=new Form,{L}=KAJAK,H=[.42,.30,.18],n=Math.round(L*1.8/RIPPE);
 const lang=(a,r)=>{const P=[];for(let i=0;i<=16;i++)P.push(kspant((i/8-1)*.99,a,.014));f.rohr(P,r,H,0,{seg:7,sub:2,rau:.05})};
 lang(.02,.013);lang(PI-.02,.013);lang(PI/2,.014);if(k){lang(PI*.24,.009);lang(PI*.76,.009)}
 for(let i=0;i<=n;i++){const s=(i/n-.5)*1.8,z=s*L;if(!k&&i%4)continue;const P=[];for(let j=0;j<=10;j++)P.push(kspant(s,j/10*PI,.016));f.rohr(P,.0085,[.36,.25,.14],0,{seg:6,sub:2});if(Math.abs(z-KAJAK.zc)>KAJAK.rz&&i%2===0){const w=kb(s)-.012;f.rohr([v3(-w,kg(s)-.004,z),v3(0,kg(s)+.055*(1-s*s),z),v3(w,kg(s)-.004,z)],.0095,H,0,{seg:6,sub:3})}for(const a of[.02,PI/2,PI-.02]){const p=kspant(s,a,.014);f.wickel(v3(p.x,p.y,z-.009),v3(p.x,p.y,z+.009),.0165,3,.0024,C.sehne)}}
 if(k>1)kajakHaut(f);return f.geo()})}
// Schwimmblase aus einer aufgeblasenen Haut
export function blaseForm(){return einmal('blase',()=>{const f=new Form;f.rohr([-.27,-.20,-.07,.08,.20,.27].map((z,i)=>v3(0,.006*Math.sin(i*2),z)),[.022,.098,.128,.122,.080,.020],[.27,.20,.135],LE,{seg:14,sub:5,uv:.8,rau:.035});for(const e of[-1,1]){f.rohr([v3(0,0,.262*e),v3(0,.004,.315*e)],[.017,.022],C.knochen,2,{seg:8,sub:2});f.wickel(v3(0,0,.258*e),v3(0,0,.272*e),.0235,4,.0028,C.sehne)}for(const z of[-.10,.10])f.wickel(v3(0,.0,z-.005),v3(0,.0,z+.005),.1295,2,.0045,C.leder);return f.geo()})}
// Glut in der Mulde
export function glutForm(){return einmal('glut',()=>{const f=new Form,R=zufall(77);for(let i=0;i<34;i++){const z=(R()-.5)*3.6,x=(R()-.5)*.34,l=.06+.10*R(),a=R()*6.28;f.rohr([v3(x,0,z),v3(x+Math.cos(a)*l,.02*R(),z+Math.sin(a)*l)],[.030,.022],[.9*R(),.25,.18],6,{seg:7,sub:2,rau:.12})}return f.geo()})}
// ---------- Paddel und Stange: Griff oben im Ursprung, Blatt nach -y ----------
export const PADDEL=1.62,STANGE=3.5;
export function paddelForm(){return einmal('paddel',()=>{const f=new Form,L=PADDEL;f.rohr([v3(0,.02,0),v3(.003,-L*.35,.002),v3(-.002,-L*.72,0),v3(0,-L*.96,0)],[.0155,.0150,.0145,.008],C.hell,0,{seg:12,sub:6,rau:.03});f.rohr([v3(-.058,.020,0),v3(-.054,.021,0),v3(-.040,.023,0),v3(0,.026,0),v3(.040,.023,0),v3(.054,.021,0),v3(.058,.020,0)],[.002,.0095,.0135,.0165,.0135,.0095,.002],C.holz,0,{seg:14,sub:4});
 f.platte((u,v)=>{const a=u*PI*2,w=.086*Math.pow(Math.sin(PI*Math.pow(v*.93+.05,.78)),.62),p=v3(Math.cos(a)*w,-L*.66-v*.56,Math.sin(a)*(.0045+.006*(1-v)));p.tu=u*.3;p.tv=v*.6;return p},18,14,[.40,.28,.165],0);
 f.wickel(v3(0,-L*.62,0),v3(0,-L*.68,0),.0185,7,.0028,C.sehne);f.wickel(v3(0,-L*.34,0),v3(0,-L*.44,0),.0175,14,.0024,C.leder);
 // Ockerstreifen auf dem Blatt
 for(const y of[.80,.86])f.rohr([v3(-.070,-L*y,.0115),v3(0,-L*y-.014,.0125),v3(.070,-L*y,.0115)],.0045,C.ocker,1,{seg:5,sub:3,flach:.4,deckel:0});
 return f.geo()})}
export function stangeForm(){return einmal('stange',()=>{const f=new Form,L=STANGE;f.rohr([v3(0,.35,0),v3(.012,-L*.28,.008),v3(-.010,-L*.62,-.006),v3(0,-L*.9,0)],[.0170,.0205,.0215,.0170],[.80,.69,.56],RI,{seg:9,sub:6,uv:.14,rau:.05});f.rohr([v3(0,-L*.895,0),v3(0,-L*.925,0)],[.0172,.004],SPLINT,0,{seg:8,sub:2});f.wickel(v3(0,-.05,0),v3(0,.10,0),.0205,16,.0030,C.leder);return f.geo()})}
// Doppelpaddel: Mitte im Ursprung, je ein schmales Blatt nach +y und -y
export const DOPPEL=1.13;
export function doppelForm(){return einmal('doppel',()=>{const f=new Form,L=DOPPEL;f.rohr([v3(0,-L*.80,0),v3(.002,-L*.4,.001),v3(0,0,0),v3(-.002,L*.4,-.001),v3(0,L*.80,0)],[.0115,.0150,.0165,.0150,.0115],C.hell,0,{seg:12,sub:5,rau:.03});
 for(const e of[-1,1]){f.platte((u,v)=>{const a=u*PI*2*e,w=.012+.044*Math.pow(Math.sin(PI*Math.pow(kl(v*.80+.10,0,1),.9)),.7)*Math.min(1,(1-v)*9+.35),p=v3(Math.cos(a)*w,e*(L*.50+v*L*.50),Math.sin(a)*(.0048+.0085*(1-v)));p.tu=u*.3;p.tv=v*.6;return p},16,16,[.40,.285,.17],0);
  f.rohr([v3(0,e*L*.985,0),v3(0,e*L*1.004,0)],[.020,.012],C.knochen,2,{seg:9,sub:2,flach:.32});f.wickel(v3(0,e*L*.50,0),v3(0,e*L*.545,0),.0165,8,.0026,C.sehne);f.wickel(v3(0,e*L*.40,0),v3(0,e*L*.415,0),.0190,3,.0042,C.leder)}
 for(const e of[-1,1])f.wickel(v3(0,e*.215,0),v3(0,e*.365,0),.0172,16,.0022,C.leder);
 return f.geo()})}
// ---------- Zeichen am Ufer: Pfahl mit Querholz, daran ein Paddel, ein Fisch aus Holz und Baender ----------
export function uferForm(){return einmal('ufer',()=>{const f=new Form,R=zufall(31);
 f.rohr([v3(0,-.4,0),v3(.02,.9,.01),v3(-.01,1.75,0),v3(0,2.25,0)],[.075,.068,.060,.052],RINDE,RI,{seg:11,sub:4,uv:.45,rau:.05});f.rohr([v3(0,2.24,0),v3(0,2.36,0)],[.050,.012],SPLINT,0,{seg:9,sub:2});
 f.rohr([v3(-.62,1.90,.05),v3(0,1.93,.07),v3(.60,1.89,.05)],[.026,.031,.025],RINDE,RI,{seg:8,sub:5,uv:.2});f.wickel(v3(0,1.86,.02),v3(0,1.99,.02),.075,5,.010,SEIL);
 for(const y of[1.20,1.32,1.44])f.wickel(v3(0,y,0),v3(0,y+.03,0),.0675,2,.012,C.ocker);
 // Fisch
 f.platte((u,v)=>{const a=u*PI*2,s=v,w=.105*Math.pow(Math.sin(PI*Math.pow(s*.94+.03,.7)),.9)+(s>.86?(s-.86)*.75:0),p=v3(-.40+(s-.5)*.52,1.60+Math.sin(a)*w,.06+Math.cos(a)*(.020*(1-s)+.006));p.tu=u*.4;p.tv=s*.5;return p},16,18,[.44,.31,.18],0);for(const x of[-.56,-.26])f.rohr([v3(x,1.67,.06),v3(x,1.90,.06)],.0045,SEIL,4,{seg:4,sub:1,deckel:0});
 f.rohr([v3(-.575,1.62,.085),v3(-.570,1.62,.090)],.011,C.dunkel,0,{seg:7,sub:1});
 // Baender
 for(let i=0;i<4;i++){const x=.20+i*.10,l=.30+.16*R();f.platte((u,v)=>v3(x+(u-.5)*.032,1.885-v*l,.06+.03*Math.sin(v*5+i)),2,8,i%2?C.ocker:C.leder,1)}
 // Schleifspur aus Rundhoelzern zum Wasser hin
 for(let i=0;i<4;i++){const z=1.15+i*.62;f.rohr([v3(-.10-.72,.035,z+.03*i),v3(-.10+.80,.045,z-.02*i)],[.060,.054],RINDE,RI2,{seg:9,sub:3,uv:.35,rau:.05})}
 return f.geo()})}
// Schwimmer und Schnur zum Angeln
export function korkForm(){return einmal('kork',()=>{const f=new Form;f.rohr([v3(0,-.05,0),v3(0,0,0),v3(0,.05,0),v3(0,.17,0)],[.016,.040,.030,.006],[.95,.72,.50],RI2,{seg:9,sub:4,uv:.1});f.rohr([v3(0,.075,0),v3(0,.20,0)],[.020,.010],C.ocker,1,{seg:7,sub:2});return f.geo()})}
export const mesh=(g,S)=>teil(g,S.mat,0,1,3);

// Ein Boot im Bild: Rumpf, Mast und Segel. K: Gruppe, die bootfahrt.js bewegt
export class Bootbild{
 constructor(S,art,{segel=0}={}){this.S=S;this.art=art;this.g=new T.Group;this.g.rotation.order='YXZ';this.g.add(mesh(art==='floss'?flossForm():art==='kajak'?kajakForm():einbaumForm(),S));if(art==='kajak'){const b=this.blase=mesh(blaseForm(),S);b.position.set(0,kdeck(0,-1.04)+.118,-1.04);this.g.add(b)}this.voll=0;this.rahw=0;S.K.B.add(this.g);if(segel)this.mast()}
 mast(){if(this.sg)return;const{S}=this;this.g.add(this.ma=mesh(mastForm(),S));this.sg=new T.Group;this.sg.position.set(0,MAST.hoch-.28,MAST.z+.05);this.sg.rotation.order='YXZ';this.se=mesh(segelForm(),S);this.ba=mesh(baumForm(),S);this.sg.add(mesh(rahForm(),S),this.se,this.ba);this.g.add(this.sg)}
 // auf 0..1 gesetzt, bauch 0..1 vom Wind gefuellt, dreh: Stellung der Rah, flatter: es steht falsch und schlaegt
 segel(auf,bauch,dreh,flatter,t){if(!this.sg)return;const h=mi(.10,1,auf),b=mi(.06,1,bauch)*auf+.03+flatter*.10*Math.sin(t*11)*auf;this.se.scale.set(1,h,b);this.ba.position.set(0,-(SEGEL+.01)*h,.03+.18*b);this.sg.rotation.set(-.10*bauch*auf,dreh+flatter*.10*Math.sin(t*7.3),0)}
 weg(){this.g.removeFromParent()}}
