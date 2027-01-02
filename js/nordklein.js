// Die fuenfzehn kleinen Tiere der elf alten Landschaften (V23). Gezeichnet wie alle Kleintiere (kleintiere.js), hier Verteilung und Verhalten.
// Voegel: Trappe, Auerhahn, Steinhuhn, Kranich und Gans am Boden, Schwan auf dem Wasser, Flamingo im flachen Wasser, Papageitaucher an der Kueste, Uhu an Stamm und Fels,
// Schneeeule auf einer Kuppe, Bartgeier am Himmel. Der Riesenalk kann nicht fliegen: er watschelt zum Wasser und taucht. Dazu Murmeltier, Springmaus und Schildkroete.
// Ein fliegender Kranichzug (kleintiere.js kraniche) heisst auch 'kranich'; er traegt g.d und geht nicht durch diese Datei.
import {T,U} from './kern.js';import {steht} from './baumklettern.js';
const V=T.Vector3,PI=Math.PI,hyp=Math.hypot,zf=(a,b)=>a+Math.random()*(b-a),kl=T.MathUtils.clamp,dw=a=>Math.atan2(Math.sin(a),Math.cos(a)),aus=L=>L[Math.random()*L.length|0],_a=new V,_n=new V;
// Kern: Drehpunkte in Metern am fertigen Koerper (kleintiere.js MOD); tie: so hoch liegt der Koerper ueber der Beinunterkante, im Wasser sinkt er so weit ein
export const MODN={trappe_s:{a:1,pv:[.330,-.02,0,0],ho:[.395,.215,0,0]},trappe_f:{a:2,pv:[.062,.55,.030,0]},auerhahn_s:{a:1,pv:[.150,-.02,0,0],ho:[.215,.180,0,0]},auerhahn_f:{a:2,pv:[.060,.29,.024,0]},
 steinhuhn_s:{a:1,pv:[.062,-.01,0,0],ho:[.090,.085,0,0]},steinhuhn_f:{a:2,pv:[.034,.13,.012,0]},schwan_s:{a:1,pv:[.02,-.10,0,0],ho:[.110,.275,0,0]},schwan_f:{a:2,pv:[.090,.60,.040,0]},
 gans_s:{a:1,pv:[.130,-.02,0,0],ho:[.190,.150,0,0]},gans_f:{a:2,pv:[.055,.41,.024,0]},uhu_s:{a:1,pv:[.100,-.02,0,0],ho:[.388,.061,0,0]},uhu_f:{a:2,pv:[.055,.41,.022,0]},
 schneeeule_s:{a:1,pv:[.085,-.02,0,0],ho:[.345,.059,0,0]},schneeeule_f:{a:2,pv:[.050,.36,.020,0]},riesenalk_s:{a:1,pv:[.045,-.02,0,0],ho:[.487,.099,0,0]},
 papageitaucher_s:{a:1,pv:[.032,-.01,0,0],ho:[.164,.057,0,0]},papageitaucher_f:{a:2,pv:[.026,.14,.010,0]},flamingo_s:{a:1,pv:[.560,-.02,0,0],ho:[.640,.190,0,0]},flamingo_f:{a:2,pv:[.045,.37,.018,0]},
 bartgeier_s:{a:1,pv:[.170,-.02,0,0],ho:[.461,.195,0,0]},bartgeier_f:{a:2,pv:[.062,.66,.030,0]},kranich_s:{a:1,pv:[.560,-.02,0,0],ho:[.610,.240,0,0]},
 murmeltier_l:{a:0,pv:[.085,.100,.085,-.105],ho:[.130,.140,.190,.170]},murmeltier_s:{a:0,pv:[.200,.040,.050,-.03],ho:[.330,.030,.390,.040]},springmaus:{a:0,pv:[.060,.030,.050,-.018],ho:[.078,.026,.097,.022]},
 schildkroete_l:{a:0,pv:[.060,.085,.056,-.095],ho:[.066,.118,0,0]},schildkroete_z:{a:0,pv:[.05,.08,.05,-.09],ho:[.066,.118,0,0]}};
// Treffergroesse, Beute, h: Mitte des Koerpers ueber dem Boden; ZAEHN: so viele Treffer; FEDERN: Farbe stiebender Federn; MODWEITN: weiter weg verschwindet die Gruppe wieder
export const WERTN={trappe:{r:.30,b:3,h:.40},auerhahn:{r:.23,b:2,h:.22},steinhuhn:{r:.13,b:1},schwan:{r:.32,b:3,h:.14},gans:{r:.24,b:2,h:.20},kranich:{r:.28,b:2,h:.68},uhu:{r:.22,b:1,h:.28},schneeeule:{r:.21,b:1,h:.26},riesenalk:{r:.25,b:3,h:.36},papageitaucher:{r:.13,b:1},flamingo:{r:.25,b:2,h:.66},bartgeier:{r:.30,b:1,h:.32},murmeltier:{r:.16,b:2},springmaus:{r:.07,b:0},schildkroete:{r:.16,b:2}};
export const ZAEHN={schildkroete:3,trappe:2,bartgeier:2},FEDERN={trappe:[.46,.32,.20],auerhahn:[.10,.10,.10],steinhuhn:[.44,.40,.36],schwan:[.82,.82,.80],gans:[.42,.37,.32],kranich:[.44,.45,.46],uhu:[.40,.30,.20],schneeeule:[.82,.81,.77],riesenalk:[.10,.10,.10],papageitaucher:[.10,.10,.10],flamingo:[.66,.45,.42],bartgeier:[.18,.17,.16]};
export const MODWEITN={trappe:230,auerhahn:140,steinhuhn:150,schwan:260,gans:240,kranich:240,uhu:190,schneeeule:210,riesenalk:220,papageitaucher:230,flamingo:300,bartgeier:480,murmeltier:130,springmaus:55,schildkroete:80};
// Lange Haelse (V23). L: Mittellinie y,z vom Ansatz bis in den Kopf, in Metern am stehenden Koerper; p: der Hals biegt sich von p0 bis p1 auf den vollen Winkel, ab p2 dreht der Kopf auf den Anteil p3; n: so weit neigt sich dabei der Leib um die Huefte; b: so hoch duerfen die Beine im Leib stecken, sonst schauen sie oben durch das Gefieder
const HALS={flamingo:{L:[.690,.190,.735,.225,.810,.247,.880,.231,.950,.216,1.020,.216,1.080,.226,1.130,.248,1.152,.276,1.145,.320],p:[0,.34,.60,1.04],n:.24,b:.63},
 schwan:{L:[.085,.235,.110,.280,.225,.318,.300,.308,.365,.300,.430,.298,.495,.302,.550,.318,.577,.342,.588,.385],p:[.12,.62,.62,.80],n:0},
 kranich:{L:[.66,.245,.68,.275,.80,.325,.95,.330,1.07,.346,1.12,.376],p:[0,.34,.62,.62],n:.46,b:.60},
 trappe:{L:[.400,.215,.420,.235,.490,.262,.560,.275,.615,.300],p:[0,.60,.50,.80],n:.55,b:.31},
 gans:{L:[.225,.140,.245,.165,.320,.190,.395,.195,.440,.222],p:[0,.50,.55,.72],n:.24,b:.18}};
// in acht gleich lange Stuecke teilen
for(const a in HALS){const{L,p,n,b=9}=HALS[a],P=[],s=[0];for(let i=0;i<L.length;i+=2)P.push(new T.Vector2(L[i],L[i+1]));for(let i=1;i<P.length;i++)s.push(s[i-1]+P[i].distanceTo(P[i-1]));
 const g=s[s.length-1],K=[];for(let k=0;k<=8;k++){const d=g*k/8;let i=1;while(i<P.length-1&&s[i]<d)i++;K.push(P[i-1].clone().lerp(P[i],Math.min(1,(d-s[i-1])/(s[i]-s[i-1]))))}
 MODN[a+'_s'].hk={b,u:{uHk:{value:K},uHp:{value:new T.Vector4(...p)},uHn:{value:0}}}}
// Stelle jeder Ecke auf der Mittellinie (0 Ansatz, 1 Kopf) in die freie vierte Spalte von w4
export function halsstelle(g,s,{b:hoch,u}){const K=u.uHk.value,P=g.attributes.position,w=g.attributes.w4,p=P.array,a=w.array;for(let i=0;i<P.count;i++){if(a[i*4+1]>9)p[i*4+1]=Math.min(p[i*4+1],hoch/s*32767);if(!a[i*4])continue;const y=p[i*4+1]/32767*s,z=p[i*4+2]/32767*s;let b=1e9,t=0;for(let k=0;k<8;k++){const A=K[k],B=K[k+1],dy=B.x-A.x,dz=B.y-A.y,u=kl(((y-A.x)*dy+(z-A.y)*dz)/(dy*dy+dz*dz),0,1),e=hyp(y-A.x-u*dy,z-A.y-u*dz);if(e<b){b=e;t=(k+u)/8}}a[i*4+3]=Math.round(t*255)}}
// ort: worauf sie landen; hals: so weit beugt sich der Hals beim Fressen; flach: Schlag fein und ruhig; hz, A: Fluegelschlag; lauf: so lange rennt er vor dem Abheben
const E={
 trappe:{ort:'feld',scheu:17,weit:[80,150],streu:1.1,takt:[16,40],wirr:2.5,hoch:9,v:16,wen:1.3,steig:3.4,hz:2.9,A:.60,geh:.62,schr:5.2,hals:1.95,auf:'trappe_auf',ruf:'trappe_ruf',oft:.3,lauf:1.1},
 auerhahn:{ort:'wald',scheu:11,weit:[35,75],streu:.5,takt:[14,34],wirr:1,hoch:6,v:14,wen:2.2,steig:5,hz:6.4,A:.82,geh:.40,schr:6.5,hals:1.05,auf:'auerhahn_auf',ruf:'auerhahn_balz',oft:.35,balz:1,gleit:1},
 steinhuhn:{ort:'hang',scheu:10,weit:[40,80],streu:.35,takt:[9,22],wirr:1,hoch:4,v:15,wen:2.4,steig:5,hz:9.5,A:.85,geh:.50,schr:11,hals:1.15,auf:'steinhuhn_auf',ruf:'steinhuhn_ruf',oft:.5,rennt:1,gleit:1},
 kranich:{ort:'nass',scheu:22,weit:[90,170],streu:1.2,takt:[16,42],wirr:2.5,hoch:11,v:14,wen:1.3,steig:3.4,hz:2.5,A:.46,geh:.55,schr:3.6,hals:2.8,auf:'fluegel_gross',ruf:'kranich_ruf',oft:.45,tanz:1,lauf:.8,ein:.58},
 gans:{ort:'ufer',scheu:17,weit:[80,170],streu:.9,takt:[14,36],wirr:2.2,hoch:10,v:16,wen:1.6,steig:4,hz:4.4,A:.52,geh:.42,schr:7,hals:2.2,auf:'fluegel_gross',ruf:'gans_ruf',oft:.6,schw:1,lauf:.5,ein:.155},
 schwan:{ort:'see',scheu:14,weit:[70,180],streu:.8,takt:[12,30],wirr:2,hoch:9,v:16,wen:1.3,steig:3,hz:3.4,A:.50,geh:.3,schr:5,hals:2.5,auf:'fluegel_gross',ruf:'schwan_ruf',oft:.35,schw:1,lauf:1.6,ein:.05},
 flamingo:{ort:'flach',scheu:24,weit:[60,160],streu:1.4,takt:[20,50],wirr:3,hoch:10,v:15,wen:1.5,steig:3.6,hz:3.4,A:.50,geh:.34,schr:3.2,hals:2.9,auf:'fluegel_gross',ruf:'flamingo_ruf',oft:.7,lauf:1.1,seiht:1,ein:.61},
 papageitaucher:{ort:'kueste',scheu:9,weit:[50,140],streu:.9,takt:[14,34],wirr:2.5,hoch:8,v:17,wen:2.2,steig:5,hz:8.5,A:.66,geh:.30,schr:13,hals:.5,auf:'flattern',ruf:'papageitaucher_ruf',oft:.4,schw:1,ein:.07},
 uhu:{ort:'warte',scheu:13,weit:[45,110],streu:.1,takt:[40,110],wirr:.6,hoch:9,v:10.5,wen:1.9,steig:4,hz:2.3,A:.52,geh:.2,schr:5,hals:.25,ruf:'uhu_ruf',oft:.6,eule:1,gleit:1},
 schneeeule:{ort:'kuppe',scheu:20,weit:[70,150],streu:.1,takt:[35,90],wirr:.6,hoch:6,v:11.5,wen:1.8,steig:4,hz:2.5,A:.52,geh:.2,schr:5,hals:.25,ruf:'schneeeule_ruf',oft:.3,eule:1,gleit:1}};
for(const a in HALS)MODN[a+'_s'].hk.u.uHn.value=HALS[a].n/E[a].hals;
export const NORDKLEIN=Object.fromEntries(Object.keys(WERTN).map(a=>[a,1]));
const neig=(W,b,e)=>Math.atan2(W.hoehe(b.p.x+Math.sin(b.yaw)*e,b.p.z+Math.cos(b.yaw)*e)-W.hoehe(b.p.x-Math.sin(b.yaw)*e,b.p.z-Math.cos(b.yaw)*e),2*e),dreh=(b,zy,k)=>{b.yaw+=kl(dw(zy-b.yaw),-k,k)};
const pegel=(W,x,z)=>W.pegelAn?.(x,z)??W.pegel??0;
const frei=(W,x,z,a=.03,o=1e9)=>{const h=W.hw(x,z);let f=h>a&&h<o;if(f)W.stamm(x,z,1,(X,Z,r)=>{if(hyp(X-x,Z-z)<r+.12)f=false});return f};
function geh(W,b,v,dt,a,o){const x=b.p.x+Math.sin(b.yaw)*v*dt,z=b.p.z+Math.cos(b.yaw)*v*dt;if(frei(W,x,z,a,o)){b.p.x=x;b.p.z=z;return true}const s=b.i%2?1:-1;b.zy=b.yaw+1.6*s;b.yaw+=4*s*dt;return false}
const hoehe=(W,b)=>Math.max(W.hoehe(b.p.x,b.p.z),W.hw(b.p.x,b.p.z)<-.1?pegel(W,b.p.x,b.p.z):-1e3);
// ---------- Landeplaetze ----------
// Wasser im Umkreis r, mindestens t tief
const wasser=(W,x,z,r,t=.3)=>{for(let k=0;k<8;k++)if(W.hw(x+Math.sin(k*.785)*r,z+Math.cos(k*.785)*r)<-t)return true;return false};
const PASST={
 feld:(W,x,z)=>W.hw(x,z)>.3&&W.maske(x,z,0)<.25&&W.normale(x,z,_n).y>.90,
 wald:(W,x,z)=>W.hw(x,z)>.3&&W.maske(x,z,0)>.35&&W.normale(x,z,_n).y>.82,
 hang:(W,x,z)=>W.hw(x,z)>.4&&W.maske(x,z,0)<.45&&W.normale(x,z,_n).y>.70&&W.normale(x,z,_n).y<.985,
 nass:(W,x,z)=>{const h=W.hw(x,z);return h>-.16&&h<2.2&&W.maske(x,z,0)<.3&&W.normale(x,z,_n).y>.9},
 ufer:(W,x,z)=>{const h=W.hw(x,z);return h>.05&&h<3&&W.maske(x,z,0)<.3&&W.normale(x,z,_n).y>.88&&(wasser(W,x,z,14)||wasser(W,x,z,26))},
 see:(W,x,z)=>W.hw(x,z)<-.5&&!wasserEng(W,x,z),
 flach:(W,x,z)=>{const h=W.hw(x,z);return h<-.05&&h>-.42},
 kueste:(W,x,z)=>{const h=W.hw(x,z);return h>.5&&h<26&&(W.meer?W.meer(x,z)>-70:wasser(W,x,z,20))},
 kuppe:(W,x,z)=>{const h=W.hoehe(x,z);if(W.hw(x,z)<.6||W.maske(x,z,0)>.2)return false;let n=0;for(let k=0;k<6;k++)if(W.hoehe(x+Math.sin(k*1.047)*9,z+Math.cos(k*1.047)*9)<h-.15)n++;return n>=5}};
const wasserEng=(W,x,z)=>{for(let k=0;k<6;k++)if(W.hw(x+Math.sin(k*1.047)*4,z+Math.cos(k*1.047)*4)>-.3)return true;return false};
// hoechster Punkt eines Felsblocks oder Stumpfs, aus seinem Netz gelesen und dort gemerkt
function spitze(W,e){if(e.sp)return e.sp;const g=W.G?.[e.k]?.lod?.[0],P=g?.attributes.position,o=[e.x,W.hoehe(e.x,e.z),e.z];if(P&&e.m){const v=new V;let m=-1e9;for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(e.m);if(v.y>m){m=v.y;o[0]=v.x;o[1]=v.y;o[2]=v.z}}o[1]-=.015}return e.sp=o}
// ein Sitz fuer den Uhu: Felskante oder Stamm
function warte(K,x,z,R){const W=K.S.W,J=K.S.J,L=[],F=[];W.felsNah(x,z,R,f=>{if(f.r>.9&&hyp(f.x-x,f.z-z)<R)F.push(f)});
 W.stamm(x,z,R,(X,Z,r)=>{if(r<.15||r>1.3||J.an&&hyp(X-J.p.x,Z-J.p.z)<15)return;L.push([X,Z,r])});
 if(L.length){const s=aus(L);return{x:s[0],z:s[1],r:s[2],a:Math.random()*2*PI,y:zf(3.6,7),baum:1}}
 for(let i=0;i<4&&F.length;i++){const[X,Y,Z]=spitze(W,F.splice(Math.random()*F.length|0,1)[0]);if(Y>(W.hw(X,Z)<0?pegel(W,X,Z):-1e3)+.35&&Y>W.hoehe(X,Z)+.15)return{x:X,z:Z,y:Y,fels:1}}return null}
function platz(K,g,e,von,w0){const W=K.S.W,J=K.S.J,m=g.mitte;
 for(let i=0;i<34;i++){const w=von?Math.atan2(m.x-von.x,m.z-von.z)+zf(-1,1)*(1+i*.05):w0??Math.random()*2*PI,q=zf(...e.weit)*(1-i*.012),x=m.x+Math.sin(w)*q,z=m.z+Math.cos(w)*q;
  if(!W.drin(x,z,860)||W.fremd(x,z)||J.an&&hyp(x-J.p.x,z-J.p.z)<e.scheu*1.8)continue;
  if(e.ort==='warte'){const s=warte(K,x,z,13);if(s)return s;continue}
  if(PASST[e.ort](W,x,z)||e.schw&&i>22&&PASST.see(W,x,z))return{x,z}}
 // nichts Passendes in der Runde: weg muss es trotzdem, dann genuegt freier, trockener Boden
 if(von)for(let i=0;i<14;i++){const w=Math.atan2(m.x-von.x,m.z-von.z)+zf(-1.2,1.2)*(1+i*.1),q=zf(...e.weit)*(1-i*.03),x=m.x+Math.sin(w)*q,z=m.z+Math.cos(w)*q;if(W.drin(x,z,860)&&!W.fremd(x,z)&&W.hw(x,z)>.3&&W.maske(x,z,0)<.5&&W.normale(x,z,_n).y>.84)return{x,z}}
 return null}
// wo genau das Tier b landet
function fleck(K,g,b,o){const W=K.S.W,s=b.st;if(s?.baum){const r=s.r*(1-.02*s.y)+.03;return o.set(s.x+Math.sin(s.a)*r,W.hoehe(s.x,s.z)+s.y,s.z+Math.cos(s.a)*r)}if(s?.fels)return o.set(s.x,s.y,s.z);const x=g.ziel.x+b.o.x,z=g.ziel.z+b.o.z;return o.set(x,Math.max(W.hoehe(x,z),W.hw(x,z)<-.1?pegel(W,x,z):-1e3),z)}

// ---------- Voegel ----------
// o: {scheu, ruhig} fuer die Legenden
export function vogel(K,g,dt,o={}){
 const S=K.S,W=S.W,J=S.J,art=g.art,e=E[art],gd=K.gefahr(g.mitte),m=_a.set(0,0,0),nacht=S.nacht,wach=e.eule?nacht||art==='schneeeule':!nacht;let am=0,n=0;
 for(const b of g.L)if(b.zu!=='tot'){m.add(b.p);n++;if(b.zu==='da')am++}if(n)g.mitte.copy(m).multiplyScalar(1/n);
 if(!g.da23){g.da23=1;g.t=zf(...e.takt)*.6;g.rt=zf(1,9);if(e.ort==='warte'){const s=warte(K,g.mitte.x,g.mitte.z,22);for(const b of g.L)if(s){b.st={...s};if(s.fels)b.o.set(0,0,0),g.ziel.set(s.x,0,s.z);fleck(K,g,b,b.p)}}}
 if(g.L[0]?.st?.baum&&(g.pr=(g.pr??1)-dt)<0){g.pr=1;for(const b of g.L)if(b.zu==='da'&&b.st?.baum&&!steht(W,b.st))g.schreck??=b.p.clone()}
 const scheu=(o.scheu??e.scheu)*(J.werte.abz?.has(art)?.6:1);
 if(am&&(gd<scheu||g.schreck)){const q=(g.schreck||K.gq||K.ref).clone();
  /* das Steinhuhn rennt erst bergauf davon, fliegt nur, wenn es eng wird */if(e.rennt&&!g.schreck&&gd>scheu*.45){g.renn=1.2;g.rq=q}
  else if(!(g.pl>0)){g.pl=.4;const z=platz(K,g,e,q);if(z){g.ziel.set(z.x,0,z.z);for(const b of g.L)if(b.zu==='da'){if(e.ort==='warte')b.st={...z};b.zu='los';b.t=Math.random()*e.streu}g.t=zf(...e.takt);if(e.auf)S.ton.spiel(e.auf,1,g.mitte);if(!e.eule&&Math.random()<.7)S.ton.spiel(e.ruf,.9,g.mitte)}}}
 else if(g.t<0){g.t=zf(...e.takt);if(am&&wach&&Math.random()<(e.eule?.8:.28)){const z=platz(K,g,e,null);if(z){g.ziel.set(z.x,0,z.z);for(const b of g.L)if(b.zu==='da'){if(e.ort==='warte')b.st={...z};b.zu='los';b.t=Math.random()*e.streu*2}}}else if(am){/* ein Stueck weiter aesen */const a=Math.random()*2*PI,x=g.mitte.x+Math.sin(a)*6,z=g.mitte.z+Math.cos(a)*6;if(e.ort!=='warte'&&(PASST[e.ort](W,x,z)||e.schw&&W.hw(x,z)<-.3))g.ziel.set(x,0,z)}}
 if((g.rt-=dt)<0){g.rt=zf(7,22);if(n&&wach&&!o.stumm&&Math.random()<e.oft*(art==='schneeeule'&&!nacht?.4:1)){S.ton.spiel(e.ruf,e.balz?.85:.75,g.mitte,zf(.95,1.05));if(e.balz)g.balzT=4;if(e.tanz&&Math.random()<.5)g.tanzT=zf(5,9)}}
 if(art==='flamingo'&&n>4&&gd<70&&(g.sch=(g.sch??2)-dt)<0){g.sch=24;S.ton.spiel('flamingo_schar',.5,g.mitte)}
 g.pl=Math.max(0,(g.pl||0)-dt);g.renn=Math.max(0,(g.renn||0)-dt);g.balzT=Math.max(0,(g.balzT||0)-dt);g.tanzT=Math.max(0,(g.tanzT||0)-dt);
 const s_=K.m[art+'_s'].s;
 for(const b of g.L){if(b.zu==='tot'){K.totSchritt(g,b,dt);continue}b.t-=dt;
  if(b.zu==='los'&&b.t<0){b.zu='flug';b.vh=b.st0==='nass'?3:2;b.v.set(0,e.lauf?.5:2.2,0);b.ft=0;b.anlauf=(e.lauf||0)*zf(.8,1.15);const q=fleck(K,g,b,_a);if(b.auf){b.p.x-=Math.sin(b.yaw)*.25;b.p.z-=Math.cos(b.yaw)*.25}b.auf=0;b.yaw=Math.atan2(q.x-b.p.x,q.z-b.p.z)+zf(-.4,.4);if(W.hw(b.p.x,b.p.z)<-.15){S.P.spritzer(b.p.x,pegel(W,b.p.x,b.p.z),b.p.z,.4);W.ring(b.p.x,b.p.z,.8)}else if(b.p.distanceTo(K.ref)<35&&Math.random()<.4)K.feder(b.p,1,FEDERN[art])}
  if(b.zu==='flug'){b.ft+=dt;const q=fleck(K,g,b,_a),qx=q.x,qy=q.y,qz=q.z,s=b.st?.baum?b.st:null,d=hyp(qx-b.p.x,qz-b.p.z),bod=Math.max(hoehe(W,b),0),nah=d<12,w=b.ft*1.4+b.i*2;
   const ox=s?Math.sin(s.a)*kl(d-.4,0,3):nah?0:Math.sin(w)*e.wirr,oz=s?Math.cos(s.a)*kl(d-.4,0,3):nah?0:Math.cos(w*.8)*e.wirr;
   // schwere Voegel laufen an und steigen flach; vor dem Aufsetzen sinken sie auf einer langen Bahn
   const steig=b.ft<b.anlauf?.6:e.steig,zy=b.ft<b.anlauf?bod+.25:s?(nah?qy:Math.max(bod+e.hoch*(.8+.35*b.z),qy)):d<e.hoch*3.4?Math.max(qy+Math.max(.02,(d-.7)*.30),bod+.1):bod+e.hoch*(.75+.5*b.z);
   const D=K.flieg(b,qx+ox,zy,qz+oz,dt,{v:d<6?Math.max(2.2,d*1.5):e.v,wen:nah?5:e.wen,steig});const gleit=e.gleit?Math.sin(b.ft*1.6+b.i)>.0&&b.ft>1:Math.sin(b.ft*.9+b.i*2)>.9;
   K.schlag(b,dt,e.hz*(nah||b.ft<1.5?1.25:1),e.A*(nah||b.ft<1.5?1.15:1),gleit&&!nah);
   if(b.ft<b.anlauf&&W.hw(b.p.x,b.p.z)<-.1&&(b.sz=(b.sz||0)-dt)<0){b.sz=.16;S.P.spritzer(b.p.x,pegel(W,b.p.x,b.p.z),b.p.z,.22);W.ring(b.p.x,b.p.z,.5)}
   if((s?hyp(qx-b.p.x,qz-b.p.z)<.75&&Math.abs(qy-b.p.y)<1.1:D<.7&&b.p.y<qy+.7)||b.ft>60&&D<8||b.ft>100){const nass=W.hw(b.p.x,b.p.z)<-.35;b.zu='da';b.t=zf(.4,2);b.tu=2;b.A=0;b.rol=b.pit=0;b.v.set(0,0,0);b.auf=s?1:0;b.ein=0;b.vy=b.yaw;(b.vp??=new V).copy(b.p);b.gleit=nass?Math.min(3,b.vh):0;if(nass){const y=pegel(W,b.p.x,b.p.z);S.P.spritzer(b.p.x,y,b.p.z,.5);W.ring(b.p.x,b.p.z,1.2);S.ton.spiel('platsch_klein',.6,b.p,.9)}}
   K.zeig(art+'_f',b.p,b.s,b.yaw,b.pit,b.rol,b.ph,b.A,b.gl=(b.gl||0)+((gleit?.10:.03)-(b.gl||0))*.1);continue}
  // sitzt am Stamm oder auf dem Fels: kaum eine Regung, der Kopf folgt dem, was kommt
  if(b.auf||e.ort==='warte'){const q=fleck(K,g,b,_a),s=b.st,z=s?.baum?s.a+PI:b.yaw;if(b.ein<1&&b.vp){b.ein=Math.min(1,b.ein+dt*5);b.p.lerpVectors(b.vp,q,b.ein);b.yaw=b.vy+dw(z-b.vy)*b.ein}else{b.p.copy(q);b.yaw=z}
   if(gd<scheu*1.6&&!b.knapp){b.knapp=1;S.ton.spiel('uhu_knappt',.6,b.p)}else if(gd>scheu*2.4)b.knapp=0;b.ex+=((gd<30?-.12:.16)-b.ex)*(1-Math.exp(-dt*3));K.zeig(art+'_s',b.p,b.s,b.yaw,0,.03*Math.sin(S.zeit*.7+b.i),0,0,b.ex);continue}
  const hw=W.hw(b.p.x,b.p.z),nass=hw<-(e.ort==='flach'?.55:e.ort==='nass'?.35:.16),zx=g.ziel.x+b.o.x,zz=g.ziel.z+b.o.z,d=hyp(zx-b.p.x,zz-b.p.z);b.st0=nass?'nass':'';
  if(nass){/* schwimmen */if(b.t<0){b.t=zf(1.5,6);b.tu=Math.random()<(nacht?0:.3)?1:0}const v=(gd<scheu*1.6?.75:d>.8?.34:.05)+(b.gleit=(b.gleit||0)*Math.exp(-dt*1.1));if(gd<scheu*1.6&&K.gq)dreh(b,Math.atan2(b.p.x-K.gq.x,b.p.z-K.gq.z),1.3*dt);else if(d>.8)dreh(b,Math.atan2(zx-b.p.x,zz-b.p.z),1.0*dt);
   const x=b.p.x+Math.sin(b.yaw)*v*dt,z=b.p.z+Math.cos(b.yaw)*v*dt;if(e.ort==='see'?W.hw(x,z)<-.18:frei(W,x,z,-99)){b.p.x=x;b.p.z=z}else{b.yaw+=dt*1.6;if(d<2)g.t=Math.min(g.t,1)}b.p.y=pegel(W,b.p.x,b.p.z)+.012*Math.sin(S.zeit*1.5+b.i*2);if(v>.2&&(b.rg=(b.rg||0)-dt)<0){b.rg=.9;W.ring(b.p.x,b.p.z,.35)}
   const ex=b.tu===1&&b.t>.5?e.hals*.95:gd<scheu*1.8?-.16:.05*Math.sin(S.zeit*.9+b.i);b.ex+=(ex-b.ex)*(1-Math.exp(-dt*3));_a.copy(b.p).y-=(e.ein??K.MODT?.[art]??.72*MODN[art+'_s'].pv[0])*b.s;K.zeig(art+'_s',_a,b.s,b.yaw,.025*Math.sin(S.zeit*1.2+b.i),0,S.zeit*2,.3,b.ex);continue}
  // am Boden
  const rn=g.renn>0;if(b.t<0){const r=Math.random();b.tu=gd<scheu*1.7?2:nacht&&!e.eule?0:e.eule?(r<.06?3:0):r<(e.seiht?.62:.48)?1:r<.80?3:0;b.t=b.tu===3?zf(.8,3):b.tu===1?zf(e.seiht?3:1.2,e.seiht?9:4):zf(1,4);b.zy=(d>1.5?Math.atan2(zx-b.p.x,zz-b.p.z):b.yaw)+zf(-.8,.8)}
  let A=0,ex=.04*Math.sin(S.zeit*.8+b.i),rol=0,v=0,hue=0;
  if(rn){const q=g.rq;if(!(b.bg>0)){/* von sieben Richtungen die, in der es am steilsten hinaufgeht */b.bg=.6;let h=-99;const w0=Math.atan2(b.p.x-q.x,b.p.z-q.z);for(let i=-3;i<=3;i++){const w=w0+i*.35,y=W.hoehe(b.p.x+Math.sin(w)*6,b.p.z+Math.cos(w)*6);if(y>h){h=y;b.zy=w}}}b.bg-=dt;dreh(b,b.zy,8*dt);v=3.1;ex=-.15}
  else if(b.tu===3){dreh(b,b.zy,2.6*dt);v=e.geh}
  else if(b.tu===1){const t=S.zeit*(e.seiht?1.3:2.1)+b.i*1.7;ex=e.seiht?e.hals*(.96+.03*Math.sin(t))*(1-.30*kl((-hw-.20)/.35,0,1)):Math.sin(t)>-.3?e.hals*(.86+.14*Math.max(0,Math.sin(t*3))):.15;if(e.seiht){v=.10;dreh(b,b.yaw+.25*Math.sin(t*.7),.5*dt)}}
  else if(b.tu===2){ex=-.18;if(K.gq)dreh(b,Math.atan2(K.gq.x-b.p.x,K.gq.z-b.p.z)+(b.i%2?.7:-.7),1.4*dt)}
  if(e.balz&&g.balzT>0&&b.i===0){ex=-.42+.05*Math.sin(S.zeit*13);v=.18}
  if(e.tanz&&g.tanzT>0&&b.i<2){/* zwei tanzen: verbeugen, aufspringen */const t=S.zeit*1.15+b.i*PI,o_=g.L[1-b.i];ex=.75*Math.max(0,Math.sin(t*2));hue=Math.pow(Math.max(0,Math.sin(t*2+1.9)),3)*.55;v=0;if(o_&&o_.zu==='da')dreh(b,Math.atan2(o_.p.x-b.p.x,o_.p.z-b.p.z),2*dt)}
  if(v){const a=e.ort==='flach'?-.5:e.ort==='nass'?-.3:e.schw?-9:.04;if(!geh(W,b,v,dt,a,e.ort==='flach'?.12:1e9)&&e.ort==='flach'){b.zy=Math.atan2(g.ziel.x-b.p.x,g.ziel.z-b.p.z);b.tu=3}b.ph+=dt*e.schr*(v/e.geh)*(rn?.55:1)*1.5;A=rn?.85:.5;if(art==='gans'||art==='papageitaucher')rol=.09*Math.sin(b.ph)}
  b.ex+=(ex-b.ex)*(1-Math.exp(-dt*(e.hals>1.3?4:10)));b.p.y=W.hoehe(b.p.x,b.p.z);_a.copy(b.p).y+=hue;if(!v&&e.ort==='flach'&&b.tu===0)rol=.03*Math.sin(S.zeit*.5+b.i);
  if(e.ort==='flach'&&hw<-.05&&v&&(b.rg=(b.rg||0)-dt)<0){b.rg=1.1;W.ring(b.p.x,b.p.z,.3)}
  K.zeig(art+'_s',_a,b.s,b.yaw,0,rol,b.ph,A,b.ex)}
 void s_}

// ---------- Bartgeier ----------
// Kreist hoch am Hang, sucht Gefallenes und laesst Knochen auf Fels fallen. o.knochen(K,g,b): die Legende zielt damit
export function bartgeier(K,g,dt,o={}){
 const S=K.S,W=S.W;let n=0;const m=_a.set(0,0,0);for(const b of g.L)if(b.zu!=='tot'){m.add(b.p);n++}if(n){g.mitte.x=m.x/n;g.mitte.z=m.z/n;g.mitte.y=m.y/n}
 if(!g.da23){g.da23=1;g.ort=g.ziel.clone();g.kt=zf(9,26);g.rt=zf(3,12);for(const b of g.L){b.zu='flug';b.p.y+=zf(26,40);b.v.set(5,0,0);b.w0=Math.random()*6}}
 if((g.rt-=dt)<0){g.rt=zf(14,34);if(n&&!S.nacht)S.ton.spiel('bartgeier_ruf',.85,g.mitte,zf(.96,1.05))}
 if(g.t<0){g.t=zf(18,40);const a=Math.random()*2*PI,x=g.ort.x+Math.sin(a)*zf(10,70),z=g.ort.z+Math.cos(a)*zf(10,70);g.ziel.set(x,0,z)}
 for(const b of g.L){if(b.zu==='tot'){K.totSchritt(g,b,dt);continue}b.w0+=dt*10/(24+9*b.i);const R=24+9*b.i,zx=g.ziel.x+Math.cos(b.w0)*R,zz=g.ziel.z+Math.sin(b.w0)*R,zy=Math.max(0,W.hoehe(g.ziel.x,g.ziel.z))+(o.hoch??34)+7*b.i+(b.wund?12:0)+4*Math.sin(S.zeit*.13+b.i);
  K.flieg(b,zx,zy,zz,dt,{v:10.5,wen:1.1,steig:3.2});const gleit=Math.sin(S.zeit*.43+b.z*9)<.86;K.schlag(b,dt,1.9,.50,gleit);
  if(b.i===0&&!S.nacht&&(g.kt-=dt)<0){g.kt=o.takt?.()??zf(26,60);const k=o.ziel?.(b)??[b.p.x+Math.sin(b.yaw)*5,b.p.z+Math.cos(b.yaw)*5];knochen(K,b,k)}
  K.zeig('bartgeier_f',b.p,b.s,b.yaw,b.pit,b.rol,b.ph,b.A,gleit?.10:.04)}
 for(const k of g.K??=[]){k.v.y-=9.8*dt;k.p.addScaledVector(k.v,dt);k.t+=dt;const h=W.hoehe(k.p.x,k.p.z);if((k.zi=(k.zi||0)-dt)<0){k.zi=.035;S.P.neu({art:1,x:k.p.x,y:k.p.y,z:k.p.z,s0:.055,s1:.05,l:.06,a:.95,c:[.62,.58,.48],ein:0})}
  if(k.p.y<h+.05||k.t>9){k.weg=1;S.ton.spiel('knochen_faellt',1,k.p);for(let i=0;i<9;i++)S.P.neu({art:0,x:k.p.x,y:h+.06,z:k.p.z,vx:zf(-1.8,1.8),vy:zf(.6,2.6),vz:zf(-1.8,1.8),g:7,s0:zf(.012,.03),s1:zf(.02,.05),l:zf(.5,1),a:.8,ein:.02,c:[.64,.60,.50]});o.trifft?.(k.p)}}
 g.K=g.K.filter(k=>!k.weg)}
// der Knochen faellt so, dass er bei (x,z) aufschlaegt
function knochen(K,b,[x,z]){const h=Math.max(1,b.p.y-K.S.W.hoehe(x,z)),t=Math.sqrt(2*h/9.8);(b.gK=K.G.find(g=>g.L.includes(b)))&&(b.gK.K??=[]).push({p:b.p.clone(),v:new V((x-b.p.x)/t,0,(z-b.p.z)/t),t:0})}

// ---------- Riesenalk ----------
// Steht in Gruppen auf der Uferplatte. Naht jemand, watschelt alles zum Wasser, taucht ab und kommt weiter draussen wieder hoch
export function alk(K,g,dt,o={}){
 const S=K.S,W=S.W,J=S.J,gd=K.gefahr(g.mitte),scheu=(o.scheu??13)*(J.werte.abz?.has('riesenalk')?.6:1);let n=0;const m=_a.set(0,0,0);for(const b of g.L)if(b.zu!=='tot'){m.add(b.p);n++}if(n)g.mitte.copy(m).multiplyScalar(1/n);g.ufer??=g.ziel.clone();
 if((g.rt=(g.rt??zf(1,6))-dt)<0){g.rt=zf(5,14);if(n&&!S.nacht)S.ton.spiel('riesenalk_ruf',.75,g.mitte,zf(.94,1.06))}
 if((gd<scheu||g.schreck)&&n){const q=g.schreck||K.gq;g.flT=zf(18,34);g.fq=q?.clone?.()||null}g.flT=(g.flT||0)-dt;
 for(const b of g.L){if(b.zu==='tot'){K.totSchritt(g,b,dt);continue}b.t-=dt;const hw=W.hw(b.p.x,b.p.z),nass=hw<-.22;
  if(nass){// tauchen, auftauchen, zurueck, wenn es ruhig ist
   const y=pegel(W,b.p.x,b.p.z),weg=g.flT>0;if(b.zu!=='bau'&&b.zu!=='da')b.zu='da';if(b.t<0){if(b.zu==='bau'){b.zu='da';b.t=zf(3,8);W.ring(b.p.x,b.p.z,.9);S.ton.spiel('platsch_klein',.35,b.p,1.1)}else if(weg||Math.random()<.5){b.zu='bau';b.t=zf(2.5,6);W.ring(b.p.x,b.p.z,.9);S.P.spritzer(b.p.x,y,b.p.z,.25)}else b.t=zf(2,6)}
   const zx=weg&&g.fq?b.p.x*2-g.fq.x:g.ufer.x+b.o.x,zz=weg&&g.fq?b.p.z*2-g.fq.z:g.ufer.z+b.o.z,v=b.zu==='bau'?2.6:.5;dreh(b,Math.atan2(zx-b.p.x,zz-b.p.z)+.3*Math.sin(S.zeit*.5+b.i),1.6*dt);const x=b.p.x+Math.sin(b.yaw)*v*dt,z=b.p.z+Math.cos(b.yaw)*v*dt;if(!weg||W.hw(x,z)<-.4&&hyp(x-g.ufer.x,z-g.ufer.z)<70){b.p.x=x;b.p.z=z}b.p.y=y;
   if(b.zu==='bau')continue;_a.copy(b.p).y-=.145*b.s;K.zeig('riesenalk_s',_a,b.s,b.yaw,1.0/* liegt flach im Wasser, der Leib halb eingetaucht */,.04*Math.sin(S.zeit*1.6+b.i),0,0,-.92);continue}
  b.zu='da';let v=0,ex=.05*Math.sin(S.zeit+b.i);if(g.flT>0&&gd<60){/* zum Wasser: wohin faellt das Ufer */if((b.wt=(b.wt||0)-dt)<0){b.wt=.7;let t=1e9;for(let i=0;i<12;i++){const a=i*.5236,h=Math.min(W.hw(b.p.x+Math.sin(a)*4,b.p.z+Math.cos(a)*4),W.hw(b.p.x+Math.sin(a)*12,b.p.z+Math.cos(a)*12)+.2);if(h<t){t=h;b.zy=a}}}v=1.25;ex=-.2;dreh(b,b.zy??b.yaw,4*dt)}
  else{if(b.t<0){b.tu=Math.random()<.35?3:Math.random()<.4?1:0;b.t=zf(1,5);const d=hyp(g.ufer.x+b.o.x-b.p.x,g.ufer.z+b.o.z-b.p.z);b.zy=(d>2?Math.atan2(g.ufer.x+b.o.x-b.p.x,g.ufer.z+b.o.z-b.p.z):b.yaw)+zf(-.8,.8)}if(b.tu===3){v=.28;dreh(b,b.zy,2*dt)}else if(b.tu===1)ex=.5*Math.max(0,Math.sin(S.zeit*2.4+b.i))}
  if(v){geh(W,b,v,dt,-9);b.ph+=dt*(5+v*4.5)}b.ex+=(ex-b.ex)*(1-Math.exp(-dt*6));b.p.y=W.hoehe(b.p.x,b.p.z);K.zeig('riesenalk_s',b.p,b.s,b.yaw,v>1?.10:0,v?.17*Math.sin(b.ph):.01*Math.sin(S.zeit+b.i),b.ph,v?.6:0,b.ex)}}

// ---------- Murmeltier ----------
// Einer steht aufrecht und haelt Wache. Pfeift er, rennt alles zum Bau, und das uebrige Wild in der Naehe hoert es auch
export function murmel(K,g,dt,o={}){
 const S=K.S,W=S.W,J=S.J,R=(o.scheu??19)*(J.werte.abz?.has('murmeltier')?.6:1);g.mitte.copy(g.ziel);g.bau??=g.L.map((b,i)=>new V(g.ziel.x+Math.cos(i*2.4)*(1+i*.9),0,g.ziel.z+Math.sin(i*2.4)*(1+i*.9)));
 const gd=K.gefahr(g.ziel),q=K.gq;if((gd<R||g.schreck)&&!(g.al>0)){g.al=zf(10,18);if(g.L.some(b=>b.zu!=='tot'&&b.zu!=='bau')){const w=g.L.find(b=>b.zu!=='tot')||g.L[0];S.ton.spiel('murmeltier_pfiff',1,w.p,zf(.96,1.05));o.pfeift?.(w);for(const t of S.tiere)if(!t.tot&&!t.pferd&&!t.w.raub&&hyp(t.p.x-g.ziel.x,t.p.z-g.ziel.z)<45)t.alarm=Math.max(t.alarm||0,.5)}}
 if(gd<R)g.al=Math.max(g.al,5);g.al=(g.al||0)-dt;
 for(const b of g.L){if(b.zu==='tot'){K.totSchritt(g,b,dt);continue}b.t-=dt;const h=g.bau[b.i%g.bau.length],dh=hyp(h.x-b.p.x,h.z-b.p.z);let v=0;b.tief=b.tief||0;
  if(b.zu==='bau'){b.tief=Math.min(1,b.tief+dt*4);if(!(g.al>0)&&b.t<0){b.zu='da';b.tu=0;b.t=zf(2,5)}continue}
  if(g.al>0){b.zy=Math.atan2(h.x-b.p.x,h.z-b.p.z);v=dh>.15?3.9:0;dreh(b,b.zy,12*dt);if(dh<.25){b.tief+=dt*3;if(b.tief>=1){b.zu='bau';b.t=zf(2,12);continue}}}
  else{b.tief=Math.max(0,b.tief-dt*1.5);if(b.t<0){b.tu=b.i===0?(Math.random()<.75?2:1):aus([0,0,1,1,2]);b.t=b.tu===1?zf(.5,1.8):b.tu===2?zf(4,12):zf(2,6);b.zy=dh>7?Math.atan2(h.x-b.p.x,h.z-b.p.z):b.yaw+zf(-1.8,1.8)}if(b.tu===1){v=.8;dreh(b,b.zy,4*dt)}else if(b.tu===2&&gd<50&&q)dreh(b,Math.atan2(q.x-b.p.x,q.z-b.p.z),1.5*dt)}
  if(v)geh(W,b,v,dt,.1);b.p.y=W.hoehe(b.p.x,b.p.z);const st=neig(W,b,.18);_a.copy(b.p).y-=b.tief*.24;
  if(v){b.ph+=dt*(6+v*2.6);_a.y+=Math.max(0,Math.sin(b.ph))*.03*Math.min(1,v/3);K.zeig('murmeltier_l',_a,b.s,b.yaw,-st-.10*Math.cos(b.ph)*Math.min(1,v/3),0,b.ph,v>2?.9:.5,0)}
  else if(b.tu===2&&!(g.al>0)){b.ex+=((.10*Math.sin(S.zeit*.9+b.i))-b.ex)*(1-Math.exp(-dt*5));K.zeig('murmeltier_s',_a,b.s,b.yaw,0,0,0,0,b.ex)}
  else{b.ex+=((.55+.10*Math.sin(S.zeit*5+b.i))-b.ex)*(1-Math.exp(-dt*5));K.zeig('murmeltier_l',_a,b.s,b.yaw,-st,0,0,0,b.ex)}}}

// ---------- Springmaus ----------
// Nur in der Daemmerung und nachts. Huepft auf zwei Beinen, auf der Flucht in weiten Haken
export function springmaus(K,g,dt,o={}){
 const S=K.S,W=S.W,R=(o.scheu??4.5)*(S.J.werte.abz?.has('springmaus')?.6:1);g.mitte.copy(g.L[0]?.p||g.mitte);
 for(const b of g.L){if(b.zu==='tot'){K.totSchritt(g,b,dt);continue}b.t-=dt;const d=K.gefahr(b.p),q=K.gq,angst=d<R||g.schreck;if(angst&&b.zu!=='flucht'){b.zu='flucht';b.t=zf(2.5,5);S.ton.spiel('springmaus_huscht',.6,b.p,zf(.95,1.08));g.huscht?.(b)}else if(b.zu==='flucht'&&b.t<0&&d>R*2){b.zu='da';b.t=zf(1,3)}
  if(b.sp>0){b.sp-=dt/b.sd;const k=1-Math.max(0,b.sp);b.p.lerpVectors(b.v0,b.v1,k);const y=b.p.y;b.p.y+=4*k*(1-k)*b.sh;K.zeig('springmaus',b.p,b.s,b.yaw,-.55*(1-2*k)*b.w5,0,1.57+1.4*Math.sin(PI*k),.9*Math.min(1,b.w5+.3),0);b.p.y=y;if(b.sp<=0){b.p.copy(b.v1);b.halt=b.zu==='flucht'?0:zf(.15,2.6)}continue}
  if((b.halt=(b.halt||0)-dt)<0){const fl=b.zu==='flucht',w=fl?zf(.9,1.7)*(o.weit||1):zf(.10,.28);b.yaw=fl&&q?Math.atan2(b.p.x-q.x,b.p.z-q.z)+zf(-1.15,1.15):hyp(b.p.x-g.ziel.x,b.p.z-g.ziel.z)>7?Math.atan2(g.ziel.x-b.p.x,g.ziel.z-b.p.z)+zf(-.5,.5):b.yaw+zf(-1.2,1.2);
   const x=b.p.x+Math.sin(b.yaw)*w,z=b.p.z+Math.cos(b.yaw)*w;if(frei(W,x,z,.1)){b.v0=b.p.clone();b.v1=new V(x,W.hoehe(x,z),z);b.sp=1;b.sd=fl?.20+w*.10:.16;b.sh=fl?.16+w*.16:.05;b.w5=fl?1:.3}else{b.halt=.05;b.yaw+=1.5}}
  b.p.y=W.hoehe(b.p.x,b.p.z);b.ex+=((.25+.12*Math.sin(S.zeit*9+b.i))-b.ex)*(1-Math.exp(-dt*8));K.zeig('springmaus',b.p,b.s,b.yaw,-neig(W,b,.06),0,0,0,b.ex)}
 if(g.t<0){g.t=zf(20,50);g.ziel.set(g.mitte.x+zf(-8,8),0,g.mitte.z+zf(-8,8))}}

// ---------- Schildkroete ----------
// Zieht sich ein, sobald jemand nahe ist. Eingezogen haelt der Panzer einen Treffer mehr aus (ZAEHN)
export function schildkroete(K,g,dt,o={}){
 const S=K.S,W=S.W;
 for(const b of g.L){if(b.zu==='tot'){b.tt=(b.tt||0)+dt;b.lag=1;b.p.y=W.hoehe(b.p.x,b.p.z);b.rol+=((b.wr<0?-1:1)*2.7-b.rol)*(1-Math.exp(-dt*4));_a.copy(b.p).y+=.19*b.s*Math.min(1,Math.abs(b.rol)/2.7);K.zeig('schildkroete_z',_a,b.s,b.yaw,0,b.rol,0,0,0);continue}
  b.t-=dt;const d=K.gefahr(b.p),zu=d<(o.scheu??4.2)||g.schreck;if(zu&&!(b.eng>0))S.ton.spiel('schildkroete_zischt',.7,b.p,zf(.95,1.05));b.eng=zu?zf(4,7):Math.max(0,(b.eng||0)-dt);
  if(b.t<0){b.tu=b.tu?0:1;b.t=b.tu?zf(4,14):zf(3,10);b.zy=hyp(b.p.x-g.ziel.x,b.p.z-g.ziel.z)>16?Math.atan2(g.ziel.x-b.p.x,g.ziel.z-b.p.z):b.yaw+zf(-.9,.9)}
  const v=b.eng>0||!b.tu||S.nacht?0:(o.v||.16);if(v){dreh(b,b.zy,.6*dt);geh(W,b,v,dt,.1)}b.ph+=dt*v*26;b.p.y=W.hoehe(b.p.x,b.p.z);
  if(b.eng>0){K.zeig('schildkroete_z',b.p,b.s,b.yaw,-neig(W,b,.15),0,0,0,0)}else{b.ex+=((b.tu?.05*Math.sin(S.zeit+b.i):.55+.08*Math.sin(S.zeit*2.3+b.i))-b.ex)*(1-Math.exp(-dt*3));_a.copy(b.p).y+=.006*Math.abs(Math.sin(b.ph));K.zeig('schildkroete_l',_a,b.s,b.yaw,-neig(W,b,.15),.025*Math.sin(b.ph),b.ph,v?.5:0,b.ex)}}
 if(g.L[0])g.mitte.copy(g.L[0].p);if(g.t<0){g.t=zf(60,140);g.ziel.set(g.mitte.x+zf(-14,14),0,g.mitte.z+zf(-14,14))}}

const SONST={bartgeier,riesenalk:alk,murmeltier:murmel,springmaus,schildkroete};
export const nordklein=(K,g,dt,o)=>(SONST[g.art]||vogel)(K,g,dt,o);
// beim Tod: wie die Art liegt (kleintiere.js totSchritt zeichnet _s und _f; diese haben andere Namen)
export const TOTN={riesenalk:['riesenalk_s','riesenalk_s'],murmeltier:['murmeltier_l','murmeltier_l'],springmaus:['springmaus','springmaus'],schildkroete:['schildkroete_z','schildkroete_z']};

// ---------- Verteilung ----------
// je Landschaft: [Art, von, bis, Streuung, Gruppen zugleich, Wahrscheinlichkeit je Nachfuellen, [naechste, fernste Entfernung], Zeit: t Tag, n Nacht und Daemmerung, '' immer, Winter 0/1]
const WO_={
 wiese:[['trappe',2,5,4,1,.10,[60,150],'t',0],['kranich',2,5,4,1,.10,[60,150],'t',0],['gans',5,11,3.4,1,.14,[50,140],'t',0]],
 urwald:[['auerhahn',1,3,3,1,.16,[24,80],'t',1],['uhu',1,1,1,1,.10,[30,90],'',1]],
 felsenmeer:[['murmeltier',3,6,3,1,.20,[26,80],'t',0],['uhu',1,1,1,1,.07,[35,90],'',1],['steinhuhn',5,9,2.6,2,.20,[28,85],'t',1],['bartgeier',1,2,1,1,.07,[60,170],'t',1]],
 hochland:[['murmeltier',3,7,3,2,.20,[26,80],'t',0],['schneeeule',1,1,1,1,.10,[40,120],'',1],['bartgeier',1,2,1,1,.06,[60,170],'t',1]],
 moor:[['auerhahn',1,3,3,1,.10,[24,80],'t',1],['kranich',2,6,4,1,.20,[55,150],'t',0],['schwan',2,4,4,1,.14,[40,150],'',0],['gans',6,12,3.4,1,.16,[50,140],'t',0]],
 see:[['schwan',2,4,4,1,.20,[40,150],'',0],['gans',6,14,3.4,1,.20,[50,140],'t',0],['kranich',2,5,4,1,.12,[55,150],'t',0]],
 steppe:[['murmeltier',3,6,3,1,.16,[26,80],'t',0],['springmaus',2,5,2.4,1,.20,[9,30],'n',0],['trappe',2,6,4,1,.18,[60,150],'t',0],['kranich',2,6,4,1,.08,[60,150],'t',0]],
 schlucht:[['uhu',1,1,1,1,.12,[30,90],'',1],['steinhuhn',5,10,2.6,2,.22,[28,85],'t',1],['bartgeier',1,2,1,1,.10,[60,170],'t',1]],
 gebirge:[['murmeltier',3,7,3,2,.22,[26,80],'t',0],['auerhahn',1,2,3,1,.08,[24,80],'t',1],['steinhuhn',5,9,2.6,1,.18,[28,85],'t',1],['bartgeier',1,2,1,1,.12,[60,170],'t',1]],
 eiskueste:[['schneeeule',1,1,1,1,.12,[40,120],'',1],['riesenalk',6,13,3.4,1,.30,[35,120],'',1],['papageitaucher',6,14,3.2,1,.24,[35,120],'t',0],['schwan',2,3,4,1,.06,[50,150],'',0],['gans',5,10,3.4,1,.08,[50,140],'t',0]],
 wueste:[['springmaus',2,5,2.4,2,.26,[9,32],'n',1],['schildkroete',1,2,3,1,.10,[18,55],'t',1],['steinhuhn',4,8,2.6,1,.12,[28,85],'t',1],['trappe',2,5,4,1,.12,[60,150],'t',1],['flamingo',8,18,5,1,.50,[40,190],'',1]]};
const PASST2={uhu:(W,x,z)=>W.hw(x,z)>.3,bartgeier:(W,x,z)=>W.hoehe(x,z)>2,riesenalk:(W,x,z)=>{const h=W.hw(x,z);return h>.12&&h<2.4&&wasser(W,x,z,10,.4)},murmeltier:(W,x,z)=>W.hw(x,z)>.6&&W.maske(x,z,0)<.15&&W.normale(x,z,_n).y>.84,springmaus:(W,x,z)=>W.hw(x,z)>.3&&W.normale(x,z,_n).y>.9&&W.maske(x,z,0)<.2,schildkroete:(W,x,z)=>W.hw(x,z)>.3&&W.normale(x,z,_n).y>.93};
// n(art): so viele Gruppen sind da. gegend: Name der Landschaft, in der die Mitte liegt
export function fuelleNord(K,n,nacht,nah,schnee,gegend){const S=K.S,W=S.W,k=K.menge,L=WO_[gegend];if(!L)return;const st=S.Uhr?.stunde??12,dunkel=nacht||st>18.8||st<5.4,kalt=schnee||S.winter||U.uSchnee.value>.25;
 for(const[art,a,b,r,zahl,w,[d0,d1],zeit,wi]of L){if(!K.m[art+'_s']&&!K.m[art]&&!K.m[art+'_l']&&!K.m[art+'_f'])continue;if(zeit==='t'&&nacht||zeit==='n'&&!dunkel||!wi&&kalt||n(art)>=Math.max(1,Math.round(zahl*k))||Math.random()>w*(nah?3:1))continue;
  const e=E[art],ok=PASST2[art]||((W,x,z)=>PASST[e.ort](W,x,z)),p=K.suche(nah?d0*.6:d0,d1,(x,z)=>ok(W,x,z)&&hyp(x-W.lager[0],z-W.lager[1])>30);if(!p)continue;
  K.gruppe(art,p,a+Math.random()*(b-a+1)|0,r);return/* hoechstens eine neue Gruppe auf einmal */}}
