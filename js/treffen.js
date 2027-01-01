// Grosses Treffen der Clans: einmal im Jahr kommen alle Staemme fuer zwei Tage an einem Platz zusammen. Zeit, Platz und Wertung rechnet treffplan.js.
//
//  Tag 1  ab 6.30 Uhr Ankunft, Markt und Wettkaempfe, 14 bis 20 Uhr ein Streit zweier Staemme, 19.12 Uhr Hochzeiten
//  Tag 2  Markt und Wettkaempfe, 17 Uhr Siegerehrung, abends noch einmal das grosse Feuer; am Morgen danach ziehen alle heim
//
// Vom Tag davor bis zur Heimkehr ruhen die Waffen (staemme.js, gebiet.js). Wer es bricht, wird verbannt.
// Ist der Spieler nicht dort, steht hinterher in der Kunde, was herauskam. Mit Gaesten im Mehrspieler wird nur gerechnet.
// Stand v5.treffen={n:Jahr,da,ruf,E:{Kunst:[{s,d,w}]},mit:[Kuenste],streit:{k,a,b,t},H:[[x,y]],braut:[x,y]|null,fest:Bits,bann,ehre,aus}
import {T,Q} from './kern.js';import {gaeste} from './menge.js';import {Form,C as F_,v3,teil,zufall,werkstoff} from './form.js';import {bausatz,kleinkram,RI,LE} from './lager.js';import {haut,clanzeichen} from './fremdlager.js';
import {Fremdleute,Heim} from './fremdleute.js';import {LagerWege} from './wege.js';import {fackelLicht} from './ausbau.js';import {gemeint} from './sippe.js';import * as FW from './fremdwort.js';
import * as TP from './treffplan.js';import * as F from './familie.js';import {PARTEIEN as STAEMME} from './staemme.js';import {istErwachsen,dienste} from './personen.js';import {WEIT} from './modus.js';
import {V5} from './anschluss.js';import {RANG} from './anschluss.js';import {Z} from './zeichen.js';import {wettkampf,beginne as wette} from './wettkampf.js';import {tag} from './segen.js';
const PI=Math.PI,hyp=Math.hypot,O=TP.ORT,SI=Math.sin(O.tor),CO=Math.cos(O.tor);
const BAUT=330,RAEUMT=380,KOERPER=165,FORT=190,REISE=3,GABE={fell:4,schmuck:1},FEST=[19.2,20.15],STREIT=[14,20],EHRE=17,KAMPF=[8,18];
const auf_=(r,q=0)=>[SI*r+CO*q,CO*r-SI*q];// Punkt auf der Achse vom Feuer zum Tor, q Meter daneben
let C=null,an=false,L=null,leute=null,heim=null,bau=null,planT=0,hoerT=0,festT=0,R=null;
const v5=()=>C.v5(),tx=(k,...a)=>C.t('v14.treffen.'+k,...a),reihe=(k,n)=>{const x=tx(k);return Array.isArray(x)?x[Math.floor(n*x.length)%x.length]:x};
const S_=()=>STAEMME.filter(s=>C.St.steht(s)),da=s=>C.t('v5.staemme.die.'+s),Da=s=>{const x=da(s);return x[0].toUpperCase()+x.slice(1)};
const uhr=()=>C.S.Uhr.stunde,tagNr=()=>-TP.bis(tag(v5()))+1;// 1 erster, 2 zweiter Tag, 3 der Morgen danach
const rechnet=()=>an&&WEIT&&!C.S.gast&&!C.S.mitglied&&!v5().runde,geht=()=>rechnet()&&!(C.S.gaeste||[]).length;
const jetzt=()=>TP.laeuft(tag(v5()),uhr()),weit=()=>hyp(C.J.p.x-O.x,C.J.p.z-O.z);

export function stand(v){
 const n=TP.jahr(tag(v));let s=v.treffen;
 if(!s||typeof s!=='object'||Array.isArray(s)||s.n!==n)s=v.treffen={n,da:0,ruf:0,E:{},mit:[],streit:null,H:null,braut:null,fest:0,bann:0,ehre:0,aus:TP.bis(tag(v))<-TP.TAGE?1:0};
 if(!s.E||typeof s.E!=='object')s.E={};if(!Array.isArray(s.mit))s.mit=[];return s}

// ---------- Aufbau ----------
const EIN=[1.15,.90,.64];
// Banner eines Stamms: Stange mit Querholz, daran Fell in den Farben seiner Zelte
function fahne({f,h,y,stange},x,z,q,s){
 const g=y(x,z),n=v3(Math.sin(q),0,Math.cos(q)),e=v3(n.z,0,-n.x),um=(a,b,c)=>v3(x,g+b,z).addScaledVector(n,a).addScaledVector(e,c),{farbe,muster}=haut(s);
 stange(um(0,-.3,0),um(.02,3.3,.02),.045,RI,[.80,.66,.54]);stange(um(.05,3.02,-.56),um(.05,3.05,.56),.022,RI,[.80,.66,.54]);
 for(let k=0;k<3;k++)f.wickel(um(.03,2.97+k*.03,0),um(.03,3.0+k*.03,0),.055,3,.007,F_.sehne);
 h.platte((u,v)=>um(.07+.05*Math.sin(v*4+u*3),3.03-v*(1.45+.09*Math.sin(u*21)+.05*Math.sin(u*47)),(u-.5)*(.96-.14*v)),22,24,(u,v)=>{const c=EIN.map((x,k)=>x*(farbe?.[k]??1));return muster?muster(u,v,c):c},1);
 for(const c of[-.44,.44])f.rohr([um(.06,3.0,c),um(.07,2.62,c*1.02)],.004,[.4,.3,.2],0,{seg:4}),f.rohr([um(.07,2.63,c*1.02),um(.08,2.45,c*1.03)],[.015,.011],F_.knochen,0,{seg:6})}
function*form(){
 const{S,W}=C,R_=zufall(1414),lx=O.x,lz=O.z,y=(x,z)=>W.hoehe(lx+x,lz+z),f=new Form,h=new Form,g=new Form,steine=[],herd=[],kreise=[],fackeln=[],orte={},kahl=[[lx,lz,8.8],...[11.5,15,18.5,22,25.5,29,32.5,36,39.5].map(r=>{const[x,z]=auf_(r);return[lx+x,lz+z,r<25?1.5:2.2]}),...Array.from({length:24},(_,i)=>{const a=O.tor+i*PI/12,r=i%2?13.4:11.4;return[lx+Math.sin(a)*r,lz+Math.cos(a)*r,1.7]})];
 const stein=(k,x,z,sc,r,ein,neig)=>steine.push([k,x,z,sc,r,ein,neig]),{stange,zeltNach}=bausatz(W,{lx,lz,R:R_,f,h,stein,kreis:(x,z,r)=>kreise.push([x,z,r])}),{matte,klotz,korb}=kleinkram({R:R_,y}),B={f,h,y,stange};
 // das grosse Feuer
 const fy=y(0,0);for(let i=0;i<19;i++){const a=i/19*2*PI;herd.push(['fels'+(i%3===0?1:0),lx+Math.cos(a)*1.22,lz+Math.sin(a)*1.22,.17+R_()*.08,R_()*6,.05,.9])}
 f.platte((u,v)=>{const a=u*2*PI,r=v*1.05;return v3(Math.cos(a)*r,fy+.12*(1-v*v)+.02,Math.sin(a)*r)},28,7,(u,v)=>[1.4*(1-v*v),1,1],6);
 for(let i=0;i<13;i++){const a=i/13*2*PI+R_()*.3,o=.92+R_()*.12;f.rohr([v3(Math.cos(a)*o,fy+.03,Math.sin(a)*o),v3(Math.cos(a+.1)*.16,fy+.86+R_()*.2,Math.sin(a+.1)*.16)],[.085,.065],i%3?[.9,.9,.9]:[.9,.5,1],i%3?RI:6,{seg:10,sub:9,uv:.3,rau:.06})}
 kreise.push([0,0,1.4]);yield;
 for(const s of S_()){
  const i=STAEMME.indexOf(s),l=TP.lage(i),hf=haut(s),fell=(hf.farbe||[1,1,1]).map((x,k)=>x*[1,.85,.68][k]);Object.assign(orte,l.orte);
  yield*zeltNach(...l.zelt,1.92,2.95+.12*(i%3),Math.atan2(-Math.cos(l.a),-Math.sin(l.a)),.80+.05*(i%5),{...hf,nu:104,nv:26});yield;
  if(s==='clan')clanzeichen(B,[...l.fahne,l.a+PI]);else fahne(B,...l.fahne,l.a+PI,s);kreise.push([...l.fahne,.2]);
  // Baumstamm am Feuer, quer zur Blickrichtung
  const[x,z]=l.stamm,c=Math.cos(l.a),q=-Math.sin(l.a),b=.98;f.rohr([v3(x-c*b,y(x-c*b,z-q*b)+.18,z-q*b),v3(x,y(x,z)+.19,z),v3(x+c*b,y(x+c*b,z+q*b)+.18,z+q*b)],[.21,.20,.19],[1,1,1],RI,{seg:16,sub:8,uv:.6,rau:.03});
  klotz(f,...l.klotz,.21,.42);matte(f,...l.matte,.62,.50,l.a+.4,fell);for(const m of l.felle)matte(f,...m,.52,.44,l.a+R_()-.5,fell);
  const[kx,kz]=[l.zelt[0]*.93+c*2.25,l.zelt[1]*.93+q*2.25];korb(f,kx,kz,.20+.05*R_(),.28+.08*R_());kreise.push([...l.klotz,.25]);kahl.push([lx+l.zelt[0]*.95,lz+l.zelt[1]*.95,2.5]);yield}
 // Markt: Decken mit Waren zu beiden Seiten des Wegs vor dem Tor
 for(let j=0;j<6;j++){const m=TP.markt(j),[x,z]=m.matte,s=Math.sin(m.yaw),c=Math.cos(m.yaw),P=(a,b)=>[x+s*a+c*b,z+c*a-s*b];Object.assign(orte,m.orte);matte(f,x,z,.95,.62,m.yaw,[.95-.05*j,.78,.60-.03*j]);
  if(j%3===0){for(let k=0;k<4;k++){const[a,b]=P(-.10+.16*(k%2),-.62+k*.34),[d,e]=P(.22+.16*(k%2),-.60+k*.34),q=.085+.02*R_();f.rohr([v3(a,y(a,b)+q,b),v3(d,y(d,e)+q,e)],q,[[.62,.44,.28],[.36,.26,.18],[.80,.66,.48],[.46,.32,.20]][k],LE,{seg:12,sub:3})}}
  else if(j%3===1){for(let k=0;k<2;k++)korb(f,...P(.05,-.5+k*.42),.17,.20,[.50-.1*k,.36,.20]);for(let k=0;k<5;k++){const[a,b]=P(-.18+.09*k,.52),[d,e]=P(-.12+.09*k,.86);f.rohr([v3(a,y(a,b)+.045,b),v3(d,y(d,e)+.05,e)],[.018,.013],F_.knochen,2,{seg:7,sub:3})}}
  else for(let k=0;k<9;k++){const[a,b]=P(-.22+.22*(k%3),-.62+.32*k/2),q=R_()*6;f.rohr([v3(a,y(a,b)+.045,b),v3(a+Math.sin(q)*.13,y(a,b)+.05,b+Math.cos(q)*.13)],[.034,.006],[.52,.48,.42],3,{seg:6,sub:3,flach:.45})}
  const[k1,k2]=P(-.05,0);kreise.push([k1,k2,.55]);kahl.push([lx+x,lz+z,1.7]);yield}
 // Fackeln am Tor und zwischen den Zelten
 for(const[a,b]of[auf_(20.5,-2.3),auf_(20.5,2.3),auf_(33,-2.2),auf_(33,2.2),auf_(-12.6,-1.7),auf_(-12.6,1.7),[CO*12.4,-SI*12.4],[-CO*12.4,SI*12.4]]){const q=y(a,b);stange(v3(a,q-.15,b),v3(a,q+1.65,b),.028);const P=[1.58,1.68,1.80,1.88];
  f.rohr(P.map(e=>v3(a,q+e,b)),[.03,.052,.050,.025],[.11,.075,.055],RI,{seg:11,sub:4,rau:.12,uv:.4});g.rohr(P.map(e=>v3(a,q+e,b)),[.031,.0545,.0525,.026],[.9,.25,.33],6,{seg:11,sub:4,rau:.12});fackeln.push([lx+a,q+1.84,lz+b]);kreise.push([a,b,.2])}
 // Plaetze, die zu keinem Stamm gehoeren
 const setz=(n,[x,z],yaw,tat='steh')=>{orte[n]={x,z,yaw,tat}};
 setz('gast',auf_(9.6),O.tor);setz('gast2',auf_(3.2,-1.5),O.tor);setz('spiel',auf_(-12.4),O.tor);
 setz('streit0',auf_(3.7,-.82),O.tor+PI/2);setz('streit1',auf_(3.7,.82),O.tor-PI/2);
 for(const[n,q]of[[0,-1.5],[1,1.5]]){setz('paar'+n+'a',auf_(3.1,q-.42),O.tor+PI/2);setz('paar'+n+'b',auf_(3.1,q+.42),O.tor-PI/2)}
 yield;
 const G=new T.Group,mat=S.mat,wind=S.matWind??=werkstoff(W,{wind:1});G.position.set(lx,0,lz);G.add(teil(yield*f.geoNach(),mat,0,1,3));yield;G.add(teil(yield*h.geoNach(),wind,0,1,3));yield;
 const glut=teil(g,mat,0,1,3);G.add(glut);G.traverse(o=>{if(o.isMesh)o.frustumCulled=true});glut.visible=false;yield;
 G.add(...W.steinSatz(steine),...W.steinSatz(herd,1));
 return{G,orte,kreise,kahl,A:{stufe:3,fackeln,glut},fy}}
function setzeHin(b){
 const{S,W}=C,q={x:O.x,y:b.fy+.95,z:O.z,k:1.7,an:true,treffen:1};L={...b,licht:q,D:[],zu:null,tag:-1};S.K.D.add(b.G);W.feuer.push(q);L.f=S.P.feuer(O.x,b.fy+.22,O.z,1.5);
 W.sperren.push(...b.kreise.map(([x,z,r])=>Object.assign([O.x+x,O.z+z,r],{treffen:1})));W.kahl('treffen',b.kahl);W.rode('treffen',[[O.x,O.z,20],...[0,1,2].map(i=>{const[x,z]=auf_(24+i*6);return[O.x+x,O.z+z,6]})]);S.K.fernNeu=W.neu=true;
 heim=new Heim(S,'treffen',{x:O.x,z:O.z,wege:new LagerWege(W,{x:O.x,z:O.z,seite:84}),ort:n=>typeof n==='object'?n:L.orte[n]||L.orte.gast,zelt:id=>'zelt'+(L.D.find(e=>e.d.id===id)?.i??0)});
 heim.gruss=gruss;heim.wahl=wahl;planT=0;besetze()}
// alles auf einmal, solange das Bild schwarz ist
async function fertig(){if(L)return;bau??=form();for(;;){const t=performance.now();let r;do r=bau.next();while(!r.done&&performance.now()-t<30);if(r.done){bau=null;setzeHin(r.value);return}await new Promise(f=>setTimeout(f,0));/* schritt() baut nebenher mit und war vielleicht schneller */if(!bau)return}}
function raeume(){
 bau=null;if(!L)return;laut(0);const{S,W}=C,l=L;L=null;C.St.milde=0;for(const P of[...leute.M.values()])leute.weg(P);heim=null;R=null;
 for(const m of[...l.G.children])for(const o of[m,...m.children])o.geometry?.dispose();l.G.clear();l.G.removeFromParent();W.feuer=W.feuer.filter(q=>!q.treffen);S.P.sys=S.P.sys.filter(s=>s.st!==l.f);W.sperren=W.sperren.filter(q=>!q.treffen);W.kahl('treffen',[]);W.rode('treffen',[]);S.K.fernNeu=W.neu=true}

// ---------- Leute ----------
// Die Gastgeberin und der Spielleiter gehoeren zu keinem Stamm und stehen nie in v5.leute
const NEUTRAL=[{id:'tr_gast',amt_:'gast',name:'Sarva',w:'f',alter:63,modell:'aelteste',tracht:{ton:1,leder:[.90,.74,.52],weste:[.34,.26,.17,0],schmuck:['kranz','muscheln']}},{id:'tr_spiel',amt_:'spiel',name:'Brokan',w:'m',alter:47,modell:'jaeger',tracht:{ton:0,leder:[.74,.58,.42],weste:[.28,.21,.15,1],schmuck:['krallen'],bart:true}}]
 .map(d=>({stamm:'fahrende',gr:1,leben:100,mut:.7,kraft:.7,neigung:['rede'],amt:null,seit:0,...d}));
const ZAHL={niedrig:1,mittel:2,hoch:3,ultra:4},folgt=id=>C.S.Si.L.some(P=>P.d?.id===id&&P.folge);
// Von uns stehen Doppelgaenger dort: der eigene Koerper gehoert der Sippe und bleibt im Lager
const kopie=d=>({...d,id:'tr_'+d.id,orig:d.id,name:C.name(d)}),von=id=>leute.von(id);
function besetze(){
 const v=v5(),st=stand(v),n=gaeste(ZAHL[Q.name]||4),D=[];st.H??=paare(v);
 for(const s of S_()){const i=STAEMME.indexOf(s),muss=[...st.H.flat(),...st.braut||[],...st.streit?[st.streit.pa,st.streit.pb]:[]].map(id=>v.leute[id]).filter(d=>d&&!d.tot&&d.stamm===s);
  let A=TP.gesandte(C.St,s,s==='clan'?Math.max(2,n):n,st.n);if(s==='clan')A=A.filter(d=>!folgt(d.id)&&d.id!==dienste(v).aelteste);A=[...A.slice(0,1),...muss.filter(d=>d!==A[0]),...A.slice(1)];A=[...new Set(A)].slice(0,Math.max(s==='clan'?2:n,n,1+muss.length));
  A.forEach((d,k)=>D.push({d:s==='clan'?kopie(d):d,s,i,k,vor:muss.includes(d)?1:2+k}))}
 for(const d of NEUTRAL)D.push({d,s:null,i:d.amt_==='gast'?11:6,k:0,vor:0,rolle:d.amt_});
 // Reicht der Platz auf der Buehne nicht, kommen zuerst die, ohne die es nicht geht
 L.D=D.sort((a,b)=>a.vor-b.vor);L.tag=tag(v);const soll=new Set(D.map(e=>e.d.id));for(const P of[...leute.M.values()])if(!soll.has(P.name))leute.weg(P)}
function paare(v){const D={};for(const s of S_())if(s!=='clan'&&!C.St.mensch(s))D[s]=TP.gesandte(C.St,s,4,TP.jahr(tag(v)));return TP.brautpaare(C.St,D)}

// Tagesplan: morgens am Feuer, tagsueber Arbeit, Besuche und Markt, abends sitzen alle zusammen
function plane(){
 const st=stand(v5()),h=uhr(),t=tagNr(),Pl=heim.plan,voll=new Set,block=Math.floor(h/1.55)+t*20,fest=festLaeuft();
 const setz=(e,ort,tat)=>{Pl.set(e.d.id,{ort,tat});voll.add(ort)},r=(e,k)=>TP.streu(e.d.id,block,k),frei=o=>L.orte[o]&&!voll.has(o);
 const schlaf=st.bann||h<6.2||h>=22.7||t>2||!jetzt(),ehrt=TP.bis(tag(v5()))===-1&&h>=EHRE-.25&&h<18.3,/* zur Siegerehrung kommen alle ans Feuer */abend=h>=18.3||ehrt,essen=h<8||h>=12&&h<13.3,offen=streitOffen(),P_=fest?festPaare():[];
 if(L.zu&&!wettkampf.test.stand())L.zu=null;Pl.clear();
 // zuerst, wer eine Aufgabe hat
 const rest=[];for(const e of L.D){const id=e.d.orig||e.d.id,p=P_.findIndex(x=>x.includes(id));
  if(schlaf)setz(e,'zelt'+e.i,'schlaf');else if(e.rolle==='gast')setz(e,fest||R?'gast2':'gast','steh');else if(e.rolle)setz(e,ehrt&&!fest?'gast2':abend?'rund6':'spiel','steh');
  else if(p>=0)setz(e,'paar'+p+(P_[p][0]===id?'a':'b'),'steh');else if(offen&&id===st.streit.pa)setz(e,'streit0','rede');else if(offen&&id===st.streit.pb)setz(e,'streit1','rede');
  else if(L.zu?.has(e.d.id)){const z=L.zu.get(e.d.id);Pl.set(e.d.id,z)}else rest.push(e)}
 for(const e of rest){const i=e.i,kind=!istErwachsen(e.d);
  if(abend||essen){const tat=(a,b)=>essen||r(e,1)<.4?b:a;if(e.k<2)setz(e,'sitz'+i+'ab'[e.k],abend&&e.k===0&&block%12===i?'erzaehl':tat('sitz','ess'));else if(e.k<4)setz(e,'fell'+i+(e.k>2?'b':''),tat('boden','bodenEss'));else setz(e,'rund'+i,'steh');continue}
  if(kind){setz(e,'rund'+i,r(e,1)<.6?'spiel':'huepf');continue}
  // sechs Staemme haben eine Decke auf dem Markt
  if(e.k===1&&i%2&&h>8.5&&h<17.5){setz(e,'stand'+(i>>1),'boden');continue}
  const q=r(e,2);
  if(e.k===0){if(q<.62)setz(e,'vor'+i+'a','rede');else setz(e,'sitz'+i+'a','sitz');continue}
  if(q<.20&&frei('werk'+i))setz(e,'werk'+i,'schnitz');else if(q<.38&&frei('naeh'+i))setz(e,'naeh'+i,'naeh');
  else{const j=(i+1+Math.floor(r(e,3)*11))%12,k=Math.floor(r(e,4)*6);if(q<.68&&frei('vor'+j+'b'))setz(e,'vor'+j+'b','rede');else if(frei('kauf'+k))setz(e,'kauf'+k,'steh');else if(frei('rund'+j))setz(e,'rund'+j,'steh');else setz(e,'sitz'+i+'b','sitz')}}
 // wer steht mit wem zusammen?
 const wer={};for(const[id,z]of Pl)if(typeof z.ort==='string')wer[z.ort]=id;heim.sitzt=null;
 for(const[id,z]of Pl){const P=von(id);if(!P)continue;P.partner=null;if(z.tat==='erzaehl'&&P.zu==='tut'&&P.tat==='erzaehl')heim.sitzt=P;if(z.tat!=='rede')continue;const b=/b$|1$/.test(z.ort)&&!/a$/.test(z.ort),g=z.ort.startsWith('streit')?'streit'+(b?0:1):z.ort.slice(0,-1)+(b?'a':'b');P.seite=b?1:0;P.partner=von(wer[g])||null}}
function koerper(sofort){
 const{S}=C,d=weit();if(d>FORT){for(const P of[...leute.M.values()])leute.weg(P);return}
 for(const P of[...leute.M.values()])if(P.d.tot||P.d.nieder!=null)leute.vergiss(P);
 if(d>KOERPER)return;const nah=d>70||sofort;
 for(const e of L.D){const id=e.d.id;if(leute.von(id)||e.weg||e.d.tot||e.d.nieder!=null)continue;const z=heim.plan.get(id);if(!z||z.tat==='schlaf')continue;if(S.Ko.von(id))continue;
  if(sofort){leute.holT=0;S.Ko.bild=-1}const o=nah?heim.ort(z.ort):heim.ort('zelt'+e.i),P=leute.hole(e.d,heim,O.x+(nah?o.x:o.tuer[0]),O.z+(nah?o.z:o.tuer[1]),o.yaw);if(!P){if(!sofort||!S.Ko.platz())return;continue}
  P.gast=e.s&&e.s!=='clan'?'treffen':undefined;if(P.huelle)P.huelle.sicher=1;if(nah)P.stelle(z);else{P.soll=P.neu=z;P.komm()}if(!sofort)return}}
// diese Leute muessen jetzt da sein, notfalls geht dafuer jemand anders
function sicher(ids){const D=L.D,id_=e=>e.d.orig||e.d.id;for(const e of D.filter(e=>ids.includes(id_(e))&&!leute.von(e.d.id)&&!e.weg)){if(!C.S.Ko.platz()){const q=D.findLast(q=>q.vor>1&&!ids.includes(id_(q))&&leute.von(q.d.id));if(q)leute.weg(leute.von(q.d.id))}
  leute.holT=0;C.S.Ko.bild=-1;const z=heim.plan.get(e.d.id)||{ort:'gast',tat:'steh'},o=heim.ort(z.ort),P=leute.hole(e.d,heim,O.x+o.x,O.z+o.z,o.yaw);if(P){P.gast=e.s&&e.s!=='clan'?'treffen':undefined;if(P.huelle)P.huelle.sicher=1;P.stelle(z)}}}
function stelleAlle(){if(!L)return;plane();koerper(true);for(const P of leute.M.values()){const z=heim.plan.get(P.name);if(z&&!P.redend)P.stelle(z)}plane()}

// ---------- Gespraech ----------
const neutral=P=>P.d.stamm==='fahrende',darf=(a,b)=>{const h=uhr();return h>=a&&h<b};
function gruss(P){const kap=C.Kap?.gruss5(P);if(kap)return kap;const st=stand(v5()),n=TP.streu(P.d.id,Math.floor(uhr()));
 if(P.d.amt_==='gast')return st.da>1?reihe('gast.wieder',n):(st.da=2,tx('gast.gruss'));if(P.d.amt_==='spiel')return tx(darf(...KAMPF)&&tagNr()<3?'spiel.gruss':'spiel.zu');
 return P.d.stamm==='clan'?reihe('wir',n):FW.gruss(C.Fr,P)}
function wahl(P,A){
 const Lb=C.Lb,st=stand(v5()),t=tagNr();
 if(C.Kap?.wahl5(P,A))return;
 if(P.d.amt_==='gast'){if(streitOffen())A.push({t:`<b>${tx('streit.hoeren')}</b>`,f:hoere});A.push({t:tx('gast.was'),f:()=>Lb.anfang(tx('gast.plan'))});if(st.ehre||st.mit.length)A.push({t:tx('tafel'),f:()=>{Lb.schluss(1);C.blatt('treffen')}});if(darf(5.5,20))A.push({t:tx('heim'),f:()=>reise(false)});return}
 if(P.d.amt_==='spiel'){if(t<3&&!st.ehre&&darf(...KAMPF))for(const a of TP.KUENSTE)if(!st.mit.includes(a)){const g=bester(a);if(g)A.push({t:`${tx('spiel.'+a)} <small>${tx('gegen',C.name(g.d),da(g.d.stamm))}</small>`,f:()=>antreten(a)})}
  A.push({t:tx('tafel'),f:()=>{Lb.schluss(1);C.blatt('treffen')}});return}
 if(P.d.stamm==='clan')return;
 FW.wahl(C.Fr,P,A);
 if(C.St.anfuehrer(P.d.stamm)?.id===P.d.id&&!st.braut&&C.St.bez('clan',P.d.stamm)>=25&&t<3)A.push({t:tx('braut.frage'),f:()=>werben(P)})}

// ---------- Brautwerbung ----------
function werben(P){
 const s=P.d.stamm,Lb=C.Lb,L_=TP.fuerUns(C.St,s),v=v5();if(!L_.length){Lb.anfang(tx('braut.keine'));return}
 const preis=Object.entries(GABE).map(([k,n])=>`${n} ${k==='fell'?C.t('fell'):C.t('ding.'+k)}`).join(', ');
 Lb.seite(tx('braut.wer',preis),[...L_.map(([a,b])=>({t:tx('braut.paar',C.name(a),C.name(b)),f:()=>{
  if(!C.D.kann(GABE)){Lb.anfang(tx('braut.fehlt',preis));return}
  C.D.zahle(GABE);const st=stand(v);st.braut=[a,b];C.St.aendere('clan',s,5);C.S.ton.spiel('erfolg',.6);C.sichern();besetze();Lb.anfang(C.fuell(tx('braut.ja'),{a:C.name(a),b:C.name(b)}))}})),Lb.zurueck(tx('braut.nein'))])}

// ---------- Streit zweier Staemme ----------
const streitOffen=()=>{const e=stand(v5()).streit;return!!e&&!e.t&&tagNr()===1&&darf(...STREIT)&&!!L};
function zanke(){
 const v=v5(),st=stand(v);if(st.streit)return;const z=TP.zwei(C.St,S_(),st.n);if(!z)return;const p=s=>(L?.D.find(e=>e.s===s&&istErwachsen(e.d))?.d||C.St.anfuehrer(s))?.id;
 st.streit={k:TP.STREIT[Math.floor(TP.streu(st.n,'k')*TP.STREIT.length)],a:z[0],b:z[1],pa:p(z[0]),pb:p(z[1]),t:''};
 if(L&&weit()<150){C.meldung(C.fuell(tx('streit.ruf'),{A:Da(z[0]),b:da(z[1])}),'boese');C.S.ton.spiel('gemurmel',.8,{x:O.x,y:L.fy+1,z:O.z})}}
const Fs=(k,e)=>C.fuell(tx('streit.'+k),{a:da(e.a),A:Da(e.a),b:da(e.b),B:Da(e.b)});
function sag(P,text,A){for(const p of[R.A,R.B,R.G])if(p!==P)p?.wende(0);P.wende(1);C.Lb.spricht(P);C.Lb.seite(text,A)}
async function hoere(){
 const st=stand(v5()),e=st.streit,{Lb,J}=C;Lb.schluss(1);await C.schwarz(true,350);
 if(L&&streitOffen()){if(!L.D.some(q=>q.d.id===e.pa)||!L.D.some(q=>q.d.id===e.pb))besetze();sicher([e.pa,e.pb,'tr_gast'])}
 const A=von(e.pa),B=von(e.pb),G=von('tr_gast');
 if(!L||!streitOffen()||!A||!B||!G){await C.schwarz(false,250);C.meldung(tx('streit.stoert'));Lb.G.sperren();return}
 R={A,B,G,e,gut:0};A.stelle({ort:'streit0',tat:'rede'});B.stelle({ort:'streit1',tat:'rede'});G.stelle({ort:'gast2',tat:'steh'});plane();
 const[x,z]=auf_(5.75);J.setze(O.x+x,O.z+z,O.tor);J.pit=0;await C.schwarz(false,350);
 if(!R||!Lb.oeffne(A)){R=null;Lb.G.sperren();return}
 Lb.danach=()=>{const r=R;R=null;for(const p of r?[r.A,r.B,r.G]:[])p.wende(0);planT=0;if(r?.gut)C.sichern()};
 const W=C.t('v12.geschichten.weiter'),p=TP.guete(C.St,e.a,e.b);
 sag(A,`<b>${Fs(e.k+'.titel',e)}</b><br>${Fs(e.k+'.klage',e)}`,[{t:W,f:()=>sag(B,Fs(e.k+'.antwort',e),[{t:W,f:()=>sag(G,tx('streit.frage'),[
  {t:Fs('wahl.a',e),f:()=>schlichte('a')},{t:Fs('wahl.b',e),f:()=>schlichte('b')},{t:`${Fs('wahl.mitte',e)} <small>${tx('streit.aussicht',Math.round(p*100))}</small>`,f:()=>schlichte('mitte')},{t:Fs('wahl.still',e),f:()=>schlichte('still')}])}])}])}
function urteil(e,k,gut){
 const St=C.St,b=(x,y,n)=>St.aendere(x,y,n);e.t=k+(k==='mitte'?gut?'1':'0':'');
 if(k==='a'||k==='b'){const x=e[k],y=e[k==='a'?'b':'a'];b('clan',x,8);b('clan',y,-8);b(e.a,e.b,-4)}
 else if(k==='mitte'){b('clan',e.a,gut?6:-2);b('clan',e.b,gut?6:-2);b(e.a,e.b,gut?22:-6)}
 else b(e.a,e.b,-10)}
function schlichte(k){
 if(!R){C.Lb.schluss();return}const{e,G,A,B}=R,gut=k==='mitte'&&Math.random()<TP.guete(C.St,e.a,e.b),vor=[C.St.bez('clan',e.a),C.St.bez('clan',e.b)];urteil(e,k,gut);R.gut=1;
 if(gut){C.St.ansehen('treffen',2);C.merke?.('schlichtung',e.a,e.b);A.gruss=B.gruss=1.6}
 C.S.ton.spiel(gut?'jubel':k==='mitte'?'muehe':'gemurmel',.6);const z=[e.a,e.b].map((s,i)=>[s,Math.round(C.St.bez('clan',s)-vor[i])]).filter(x=>x[1]).map(([s,n])=>`${C.t('v5.staemme.name.'+s)}&nbsp;${n>0?'+':'−'}${Math.abs(n)}`);
 sag(G,`${Fs('folge.'+(k==='mitte'?gut?'gut':'schlecht':k),e)}${z.length?`<br><small>${z.join(' · ')}</small>`:''}`,[{t:tx('gut'),f:()=>C.Lb.schluss()}])}

// ---------- Wettkaempfe ----------
function bester(art){let b=null,w=-1;const st=stand(v5());for(const P of leute.M.values()){const d=P.d;if(!istErwachsen(d)||d.alter>=60||neutral(P)||d.stamm==='clan'||d.nieder!=null||d.tot||[st.streit?.pa,st.streit?.pb].includes(d.id)&&streitOffen())continue;const k=TP.koennen(d)+.12*TP.streu(d.id,art);if(k>w){w=k;b=P}}return b}
async function antreten(art){
 const G=bester(art),Lb=C.Lb;Lb.schluss(1);if(!G){C.meldung(tx('keiner'));Lb.G.sperren();return}Lb.G.sperren();
 await wette(G,art,{platz:{x:O.x,z:O.z,r:31,w:O.tor+PI},bereit:b=>zuschauer(b,G),fertig:e=>gewertet(art,G,e)})}
// beiderseits der Bahn, dort wo geschossen oder losgelaufen wird
function zuschauer(b,G){
 const s=Math.sin(b.a),c=Math.cos(b.a);L.zu=new Map;let i=0;
 for(const P of leute.M.values()){if(P===G||neutral(P)||L.zu.size>=12||P.d.id===stand(v5()).streit?.pa||P.d.id===stand(v5()).streit?.pb)continue;
  const e=i%2?1:-1,l=-2.2+(i>>1)*1.55+TP.streu(P.name,'l')*.5,q=e*(4.7+TP.streu(P.name,'q')*1.1)+.8,x=b.x+s*l+c*q-O.x,z=b.z+c*l-s*q-O.z;i++;L.zu.set(P.d.id,{ort:{x,z,yaw:Math.atan2(b.x+s*(l+5)-O.x-x,b.z+c*(l+5)-O.z-z)},tat:'steh'})}
 plane();for(const P of leute.M.values())if(L.zu.has(P.name))P.stelle(heim.plan.get(P.name))}
function gewertet(art,G,e){
 const v=v5(),st=stand(v),lauf=art==='lauf',ich=lauf?+(e.zeit+(e.sieg?0:1.4)).toFixed(1):e.du,er=lauf?+(e.zeit+(e.sieg?.7:0)).toFixed(1):e.er;
 st.E[art]=TP.liste(C.St,S_(),art,st.n,{w:ich},{s:G.d.stamm,d:G.d.id,w:er});st.mit.push(art);if(L)L.zu=null;planT=0;
 const p=st.E[art].findIndex(x=>x.s==='clan')+1;C.S.ton.spiel(p<4?'jubel':'gemurmel',.7);C.St.aendere('clan',G.d.stamm,3);
 C.karte(tx('platz',p),tx('punkte',tx('kunst.'+art),TP.PUNKTE[p-1]||0,TP.KUENSTE.length-st.mit.length),6500);C.sichern()}
// was noch nicht ausgetragen wurde, ohne den Spieler auswerten
function auszaehlen(st){for(const a of TP.KUENSTE)st.E[a]??=TP.liste(C.St,S_(),a,st.n);return TP.tafel(TP.summe(st.E))}
function ehre(){
 const v=v5(),st=stand(v);if(st.ehre)return;const A=auszaehlen(st),p=Math.max(1,A.findIndex(x=>x[0]==='clan')+1),nah=!!L&&weit()<80&&!st.bann;st.ehre=p;
 C.St.melde('tr.sieg',['s:'+A[0][0]],p===1?'gut':'bez');
 if(st.bann||!nah&&!st.mit.length)return;preis(A,p,nah)}
// auch wer die Siegerehrung verschlaeft oder schon fort ist, bekommt seinen Preis
function preis(A,p,nah){
 const gibt=p===1?{schmuck:3,fell:4}:p<4?{schmuck:1,fell:3}:{fell:1};for(const k in gibt)C.D.gib(k,gibt[k]);C.St.ansehen('treffen',p===1?4:p<4?2.5:1);C.merke?.('treffen',p);
 C.S.ton.spiel('horn_fest',.8,L?{x:O.x,y:L.fy+2,z:O.z}:undefined);if(nah){setTimeout(()=>an&&C.S.ton.spiel('jubel',.9),1400);for(const P of leute.M.values())if(Math.random()<.7)P.gruss=.8+Math.random()*.8}
 C.karte(tx('ehre.titel',p),`${p===1?tx('ehre.wir'):C.fuell(tx('ehre.sieger'),{Volk:Da(A[0][0])})} ${tx('ehre.preis',Object.entries(gibt).map(([k,n])=>`${n} ${Z[k]||''}`).join(' '))}`,8500);C.sichern()}

// ---------- Hochzeiten ----------
const lebt=id=>{const d=v5().leute[id];return!!d&&!d.tot&&d.nieder==null&&!d.partner};
const festPaare=()=>{const st=stand(v5()),t=tagNr();return[...t===1?st.H||[]:[],...st.braut?[st.braut]:[]].filter(p=>p.every(lebt)).slice(-2)};
const festLaeuft=()=>{const st=stand(v5()),t=tagNr();return(t===1||t===2&&!!st.braut&&(!(st.fest&4)||!!(st.fest&2)))&&darf(...FEST)&&!st.bann&&festPaare().length>0};
function fest(dt){
 const st=stand(v5()),t=tagNr();if(!festLaeuft()||weit()>80)return;const o={x:O.x,y:L.fy+1,z:O.z};
 if(!(st.fest&t)){st.fest|=t;if(st.braut)st.fest|=4;planT=0;festT=2;const A=festPaare();plane();sicher(A.flat());C.S.ton.spiel('horn_fest',.7,o);C.karte(tx('fest.titel'),A.map(([a,b])=>tx('fest.paar',C.name(a),C.name(b))).join(' '),7500);if(st.braut&&t===2)st.fest|=2}
 if((festT-=dt)<0){festT=3.6+Math.random()*2;C.S.ton.spiel(Math.random()<.62?'trommel_bund':'jubel',.55+.2*Math.random(),o);let n=0;for(const P of leute.M.values())if(P.zu==='tut'&&!P.redend&&Math.random()<.3&&n++<8)P.gruss=1.6}}
// Nach dem Treffen zieht um, wer geheiratet hat. y geht zum Stamm von x
function vollziehe([a,b]){
 const v=v5(),St=C.St,x=v.leute[a],y=v.leute[b];if(!lebt(a)||!lebt(b)||x.stamm===y.stamm||!St.steht(x.stamm)||!St.steht(y.stamm)||!F.darfPaar(v,x,y))return false;const clan=x.stamm==='clan',alt=y.stamm;
 if(clan?F.platzNeben(v)+F.FAMILIE.zuPlatz<=0:F.platz(v,x.stamm)<=0)return false;
 St.wechsle(y,x.stamm);F.verbinde(v,x,y);St.aendere(x.stamm,alt,6);St.melde('heirat',['p:'+a,'p:'+b,'s:'+x.stamm],clan?'gut':'');if(clan){F.kennen(v,b);y.zu=Math.max(y.zu,30);St.ruf('neu',y)}St.ruf('bund',x,y);return true}

// Stimmengewirr ueber dem Platz, beim Fest die Trommeln
let lautT=0;
function laut(d){
 const T_=C.S.ton,o={x:O.x,y:(L?.fy||0)+1.2,z:O.z},h=uhr(),wach=d&&jetzt()&&!stand(v5()).bann?Math.min(1,[...leute.M.values()].filter(P=>P.zu!=='drin'&&!P.t.weit).length/26):0,k=wach*(h<7||h>21.8?.45:1);
 T_.dauer('menge',d&&d<150?.75*k:0,o,1.6);T_.dauer('tanz',d&&d<150&&festLaeuft()?.6:0,o,1.6)}

// ---------- Anfang und Ende ----------
function abschluss(st){
 if(st.aus)return;st.aus=1;const St=C.St,v=v5(),S=S_();if(S.length<3)return;
 if(!st.ehre){const A=auszaehlen(st);st.ehre=Math.max(1,A.findIndex(x=>x[0]==='clan')+1);St.melde('tr.sieg',['s:'+A[0][0]],'bez');if(st.mit.length&&!st.bann)preis(A,st.ehre,false)}
 zanke();const e=st.streit;if(e&&!e.t){const g=TP.streu(st.n,'u')<.4;St.aendere(e.a,e.b,g?14:-12);e.t='aus';St.melde(g?'tr.friede':'tr.streit',['s:'+e.a,'s:'+e.b],'bez')}
 st.H??=paare(v);for(const p of[...st.H,...st.braut?[st.braut]:[]])vollziehe(p);
 for(const a of S)for(const b of S)if(a<b)St.aendere(a,b,2);St.buende?.knuepfe?.();C.sichern()}
function bann(P){
 const st=stand(v5());if(st.bann)return;st.bann=1;for(const s of S_())if(s!=='clan')C.St.aendere('clan',s,-15);if(C.Lb.rede?.P.fremd)C.Lb.schluss(1);if(wettkampf.test.stand())wettkampf.test.abbruch();
 C.S.ton.spiel('horn_alarm',.9);C.karte(tx('bann.titel'),tx('bann.text'),8000);for(const q of leute.M.values())q.stumm=1;planT=0;C.sichern()}
// Der weite Weg zu Fuss, zusammen mit den Abgesandten
async function reise(hin){
 const{J,W,S,Lb}=C;Lb.schluss(1);await C.schwarz(true,700);
 const[a,b]=auf_(31),x=hin?O.x+a:W.lager[0],z=hin?O.z+b:W.lager[1]+11,yaw=hin?O.tor:0;
 try{if(W.springeWeich)await W.springeWeich(x,z);J.setze(x,z,yaw);J.pit=0;Lb.vergeh(REISE);if(hin&&geht()&&jetzt())await fertig();V5.alle('erwacht');for(const P of S.Si.L)if(P.folge)S.Si.zumir(P);
 }finally{S.K.lumNeu=true;C.sichern();Lb.G.sperren();await C.schwarz(false,900)}}
const reiseZeit=()=>{const b=TP.bis(tag(v5())),h=uhr();return b===0&&h>=5.5&&h<17||b===-1&&h>=5&&h<14};

export const treffen={name:'treffen',suchRang:RANG.reden,schlichtbar5(){const e=stand(v5()).streit;return!!e&&!e.t&&tagNr()===1&&darf(...STREIT)},
 test:{TP,stand:()=>stand(v5()),da:()=>L,heim:()=>heim,leute:()=>leute,reise,fertig,raeume,plane,stelleAlle,besetze,zanke,hoere,schlichte,antreten,bester,ehre,abschluss,bann,fest,festPaare,vollziehe,werben,auf_,get R(){return R}},
 bereit(ctx){
  C=ctx;ctx.Tr=this;leute=new Fremdleute(ctx.S);
  leute.beiTreffer=(P,n,wer)=>{if(!neutral(P)&&P.d.stamm!=='clan')P.d.leben=Math.max(1,Math.round(P.huelle.leben));C.S.ton.spiel('schmerz_'+P.d.w,.7,P.p);if(wer===C.J)bann(P)};
  leute.beiTod=(P,wer)=>{P.stumm=1;const e=L?.D.find(e=>e.d.id===P.d.id);if(e)e.weg=1;if(wer===C.J)bann(P);if(neutral(P))return;if(P.d.orig)C.St.tod(P.d.orig,wer===C.J||wer?.d?'kampf':'tier',wer===C.J?'du':wer?.d?.id||wer?.art||null);else C.Fr.faellt(P,wer)}},
 auf(){TP.setzeSchub(v5().treffSchub||0);an=true;planT=0;hoerT=8;if(rechnet())stand(v5())},
 ab(){if(C)laut(0);raeume();an=false},
 leere(){if(L){leute.leer();}raeume()},
 // laeuft es gerade hier? unterwegs.js und die Wildnis lassen den Platz dann in Ruhe
 belegt:(x,z,r=0)=>!!(L||bau)&&hyp(x-O.x,z-O.z)<45+r,
 steht:()=>!!L,
 // Bis zu welcher Stunde die Haendler hier Markt halten, null: gerade kein Treffen. j: Stunde seit Beginn
 markt(j){if(!geht())return null;const t=Math.floor(j/24);return TP.laeuft(t,j-t*24)&&!stand(v5()).bann?(t+TP.bis(t)+TP.TAGE)*24+TP.ENDE:null},
 karte(){if(!rechnet())return null;const b=TP.bis(tag(v5()));return b<=2&&b>=-TP.TAGE&&(b>-TP.TAGE||jetzt())?{x:O.x,z:O.z}:null},
 schritt(dt){
  if(bau){const t=performance.now();while(performance.now()-t<2.2){const r=bau.next();if(r.done){bau=null;setzeHin(r.value);break}}return}
  if(!L)return;const d=weit();leute.schritt(dt);fackelLicht(C.S,L.A,dt,C.S.dunkel??0,C.S.K.C.position);
  if(d>FORT+20){laut(0);return}if((planT-=dt)<0){planT=2;plane()}koerper();if((lautT-=dt)<0){lautT=.8;laut(d)}if(jetzt())fest(dt);
  if(d<45&&(hoerT-=dt)<0){hoerT=5+Math.random()*7;const A=[...leute.M.values()].filter(P=>!P.t.weit);if(A.length>5){const P=A[Math.floor(Math.random()*A.length)],k=!istErwachsen(P.d);C.S.ton.spiel(k?'kind_lacht'+(Math.random()<.5?0:1):'gemurmel',k?.4:.28,P.p);if(wettkampf.test.stand()&&L.zu&&Math.random()<.5)C.S.ton.spiel('jubel',.35,P.p)}}},
 selten(){
  TP.setzeSchub(v5().treffSchub||0);if(!rechnet()){if(L||bau)raeume();return}
  const v=v5(),alt=v.treffen,t=tag(v);if(alt&&typeof alt==='object'&&!alt.aus&&alt.n<TP.jahr(t))abschluss(alt);
  const st=stand(v),b=TP.bis(t),h=uhr(),lauft=jetzt(),d=weit();if(S_().length<3)return;
  if(!st.aus&&b<=-TP.TAGE&&!lauft)abschluss(st);
  if(!geht()){if(L||bau){if(R)C.Lb.schluss(1);raeume()}if(b===1&&!st.mehr&&h>8){st.mehr=1;C.meldung(tx('mehrere'),'',9000);C.sichern()}return}
  if(b<=2&&b>=1&&!st.ruf){st.ruf=1;C.S.ton.spiel('horn_fest',.35);C.karte(tx('titel'),tx('ruf')[b-1],8000);C.sichern()}
  if(b===0&&h>=5.5&&st.ruf<2){st.ruf=2;C.meldung(tx('heute'),'gut');C.tipp('treffen14',tx('tipp'),{gilt:reiseZeit})}
  if(lauft&&!L&&!bau&&d<BAUT)bau=form();
  if(L&&(d>RAEUMT||!lauft&&d>FORT)){raeume();return}
  if(!L)return;
  C.St.milde=lauft&&d<60&&!st.bann?1:0;if(L.tag!==t&&!R)besetze();
  if(lauft&&!st.da&&d<34){st.da=1;C.karte(tx('titel'),tx('da'),7000)}
  if(b===0&&h>=STREIT[0]&&h<STREIT[1]&&!st.streit&&!st.bann){zanke();planT=0}
  if(b===-1&&h>=EHRE&&!st.ehre&&!wettkampf.test.stand()&&!C.Lb.rede)ehre()},
 zeit(h,sprung){if(sprung&&L)planT=0},
 erwacht(){if(L)stelleAlle()},
 suche(p){
  if(!L)return null;const P=leute.naechste(C.J);if(P)return{art:'reden',rang:RANG.reden,wer:P,wert:gemeint(C.J,P,2.6),text:C.t('tun.reden',C.name(P.d)),tu:()=>C.Lb.sprich(P)};
  // unser Zelt steht gleich links vom Tor
  const o=L.orte.zelt0,x=O.x+o.x-p.x,z=O.z+o.z-p.z;if(!o||hyp(x,z)>1.7||stand(v5()).bann)return null;const nein=C.Lb.wach();return nein?{art:'zelt',rang:RANG.zelt,text:nein}:{art:'zelt',rang:RANG.zelt,text:C.t('tun.schlafen'),tu:()=>{C.Lb.zelt=null;C.blatt('schlafen')}}},
 wahl(P,A){if(!geht()||P.fremd||P.folge||P.d?.id!==dienste(v5()).aelteste||!reiseZeit()||stand(v5()).bann||C.Lb.fern()>60)return;A.push({t:`<b>${tx('aufbrechen')}</b> <small>${tx('dauer',REISE)}</small>`,f:()=>reise(true)})},
 marken(){if(!geht()||weit()<40)return[];const b=TP.bis(tag(v5()));return b<=1&&b>-TP.TAGE?[{x:O.x,z:O.z,zeichen:'zelt',text:'',farbe:'#e9c46a'}]:[]},
 ziele(){if(!geht()||stand(v5()).bann)return[];const st=stand(v5()),t=tagNr();if(!jetzt())return[];if(L&&weit()<60)return streitOffen()&&!R?[{text:tx('ziel.streit')}]:t===2&&!st.ehre&&darf(15.5,EHRE)?[{text:tx('ziel.ehre'),art:'gut'}]:[];return!st.da&&t<3&&C.Lb.fern()<45?[{text:tx('ziel.los'),art:'gut'}]:[]},
 musik(){return L&&weit()<45&&(uhr()>18.3||uhr()<5)?['musik_lager']:[]},
 blatt:{treffen(el){
  const st=stand(v5()),P=TP.summe(st.E),A=S_().map(s=>[s,P[s]||0]).sort((a,b)=>b[1]-a[1]),w=(a,s)=>{const i=(st.E[a]||[]).findIndex(x=>x.s===s);return i<0?'–':`${a==='lauf'?C.zahl(st.E[a][i].w,1)+' s':C.zahl(st.E[a][i].w)} <small>+${TP.PUNKTE[i]||0}</small>`};
  el.innerHTML=`<table class="tr-tafel"><thead><tr><th></th><th></th>${TP.KUENSTE.map(a=>`<th>${tx('kunst.'+a)}</th>`).join('')}<th>${tx('summe')}</th></tr></thead><tbody>${A.map(([s,n],i)=>`<tr${s==='clan'?' class="wir"':''}><td>${i+1}</td><th scope="row">${C.t('v5.staemme.name.'+s)}</th>${TP.KUENSTE.map(a=>`<td>${w(a,s)}</td>`).join('')}<td><b>${n}</b></td></tr>`).join('')}</tbody></table><p class="hinweis">${tx(st.ehre?'tafelAus':'tafelOffen')}</p>`;return tx('tafel')}},
 hoert:{alarm(){}}};
