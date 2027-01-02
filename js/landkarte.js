// Weites Land: die Landkarte auf Haut. Gezeichnet wird, was man gesehen hat (Felder von 160 m in st.v5.weit.karte)
import {T} from './kern.js';import {GEGEND,rau,ZELLE} from './land.js';import {KUESTE} from './kueste.js';import {WUESTE} from './wueste.js';import {REGENWALD} from './regenwald.js';import {drinnen} from './modus.js';import {FARBE} from './talkarte5.js';import {leiste} from './blaetter5.js';import {linien} from './pfade.js';import {V5} from './anschluss.js';
const h_=z=>z>KUESTE.ab,FE=160,SICHT=430,B=720,WEITEN=[1300,3200,8000],kl=T.MathUtils.clamp,sm=(a,b,x)=>{const t=kl((x-a)/(b-a),0,1);return t*t*(3-2*t)},mi=(a,b,t)=>a+(b-a)*t;
let C=null,F=null,an=false,letzt=null,stufe=0,hier=-1,hT=0;
const w5=()=>C.v5().weit??={},tx=(k,...a)=>C.t('v7.karte.'+k,...a),K=(i,j)=>(i+2048)*4096+j+2048;
function felder(){if(F)return F;F=new Set(w5().karte||[]);if(!F.size)for(let j=-5;j<5;j++)for(let i=-5;i<5;i++)F.add(K(i,j));return F}
function decke(x,z){const M=felder(),r=Math.ceil(SICHT/FE),a=Math.floor(x/FE),b=Math.floor(z/FE);let neu=0;for(let j=b-r;j<=b+r;j++)for(let i=a-r;i<=a+r;i++)if(Math.hypot((i+.5)*FE-x,(j+.5)*FE-z)<SICHT&&!M.has(K(i,j))){M.add(K(i,j));neu++}if(neu)w5().karte=[...M];return neu}
// Anteil des Erkundeten an einem Ort, weich zwischen den Feldern
function bekannt(x,z){const M=felder(),u=x/FE-.5,v=z/FE-.5,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,q=(p,o)=>M.has(K(p,o))?1:0;return(q(i,j)*(1-a)+q(i+1,j)*a)*(1-b)+(q(i,j+1)*(1-a)+q(i+1,j+1)*a)*b}
function male(cv){const J=C.J,W=C.W,L=W.land,p=C.S.Orte.ort(),R=WEITEN[stufe],g=cv.getContext('2d'),n=stufe===2?200:240,q=2*R/n,I=new ImageData(n,n),D=I.data,H=new Float32Array((n+1)*(n+1)),A=new Float32Array(n*n*3),EI=new Uint8Array(n*n),WU=new Float32Array(n*n),RE=new Float32Array(n*n);
 const kuN=[],X=i=>p.x-R+(i+.5)*q,Y=j=>p.z-R+(j+.5)*q;
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=X(i),z=Y(j),b=bekannt(x+rau(x/210,z/210,3)*70,z+rau(x/210,z/210,4)*70),k=j*n+i;A[k*3+2]=b;if(b<.02)continue;const o=L.rechne(x,z);H[k]=o.h;A[k*3]=o.wald;A[k*3+1]=o.hoch;WU[k]=o.wu;RE[k]=o.re;EI[k]=o.eis>.5?2:h_(z)&&o.hoch>.45?1:0}
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i,x=X(i),z=Y(j),h=H[k],b=sm(.35,.62,A[k*3+2]),ko=rau(x/q/22,z/q/22,8)*9+rau(i/5,j/5,9)*5,dr=Math.hypot(i/n-.5,j/n-.5);let c=[205+ko,170+ko,118+ko*.8];
  if(b>0){let d=[c[0],c[1],c[2]];const f=A[k*3],s=kl((H[k]-H[k+(i<n-1?1:0)]+H[k]-H[k+(j<n-1?n:0)])/q*1.1,-.5,.5);
   if(EI[k]){const m=EI[k]>1?[226,226,214]:[222,210,186],l=1+s*.5;d=m.map(v=>(v+ko*.6)*l);if(EI[k]>1&&(EI[k-1]===0||EI[k-n]===0||EI[k+1]===0||EI[k+n]===0))d=d.map(v=>v*.80)}
   else if(h<-.05){const t=kl(-h/4,0,1);d=[mi(118,74,t),mi(140,101,t),mi(134,108,t)]}
   else{d=[mi(d[0],128,f*.62),mi(d[1],116,f*.62),mi(d[2],66,f*.62)];const be=sm(90,330,h);if(WU[k]>0)d=[mi(d[0],226,WU[k]*.8),mi(d[1],188,WU[k]*.8),mi(d[2],122,WU[k]*.8)];if(RE[k]>0)d=[mi(d[0],98,RE[k]*.6*f),mi(d[1],104,RE[k]*.6*f),mi(d[2],48,RE[k]*.6*f)];d=[mi(d[0],150,be*.6),mi(d[1],118,be*.6),mi(d[2],86,be*.6)];const sn=sm(300,420,h);d=d.map((v,m)=>mi(v,[238,228,208][m],sn*.85));const l=1+s*.62;d=d.map(v=>v*l);if(h<1.1)d=d.map((v,m)=>mi(v,[190,160,120][m],.5))}
   c=c.map((v,m)=>mi(v*.80,d[m],b))}else c=c.map(v=>v*.80);
  const ra=1-sm(.42,.72,dr)*.45,e=k*4;D[e]=c[0]*ra;D[e+1]=c[1]*ra;D[e+2]=c[2]*ra;D[e+3]=255}
 const t=document.createElement('canvas');t.width=t.height=n;t.getContext('2d').putImageData(I,0,0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.clearRect(0,0,B,B);
 // unregelmaessiger Rand der Haut
 g.save();g.beginPath();for(let i=0;i<=90;i++){const a=i/90*Math.PI*2,c=Math.cos(a),s=Math.sin(a),r=B/2*Math.min(1/Math.max(Math.abs(c),Math.abs(s)),1.32)*(.962+.02*rau(c*3+5,s*3,6)+.010*rau(c*11,s*11,7));g[i?'lineTo':'moveTo'](B/2+c*r,B/2+s*r)}g.closePath();g.fillStyle='#cda976';g.fill();g.lineWidth=5;g.strokeStyle='#4a2d17';g.stroke();g.clip();g.drawImage(t,0,0,B,B);
 const zu=(x,z)=>[(x-p.x+R)/(2*R)*B,(z-p.z+R)/(2*R)*B],zf=(i,j,s)=>{let v=Math.imul(i,374761393)+Math.imul(j,668265263)+s*974711|0;v=Math.imul(v^v>>>13,1274126177);return((v^v>>>16)>>>0)/4294967296};
 // Zeichen: Berge und Baeume, mit Kohle gestrichelt. Gitter in Weltmassen, damit nichts springt
 const G=2*R/30;g.lineCap=g.lineJoin='round';for(let j=Math.floor((p.z-R)/G);j<=(p.z+R)/G;j++)for(let i=Math.floor((p.x-R)/G);i<=(p.x+R)/G;i++){const x=(i+.2+.6*zf(i,j,1))*G,z=(j+.2+.6*zf(i,j,2))*G;if(bekannt(x,z)<.7)continue;const o=L.rechne(x,z),[a,b]=zu(x,z),k=.8+.5*zf(i,j,3),h=o.h,w=o.wald;
  if(o.eis>.5||h_(z)&&o.hoch>.6&&h<60)continue;g.strokeStyle=h>150?'#33241a':'#40331c';g.lineWidth=h>150?2.1:1.7;g.beginPath();if(h>150){const s=(8+Math.min(9,h/60))*k;g.moveTo(a-s,b+s*.5);g.lineTo(a-s*.15,b-s*.8);g.lineTo(a+s*.2,b-s*.35);g.lineTo(a+s*.45,b-s*.6);g.lineTo(a+s*1.05,b+s*.5);g.moveTo(a+s*.05,b-s*.5);g.lineTo(a+s*.2,b+s*.35)}
  else if(o.re>.5){/* Regenwald: Palmen und breite Kronen */if(w>.3&&h>-.3){const s=5.8*k;if(zf(i,j,4)<.42){g.moveTo(a-s*.1,b+s);g.quadraticCurveTo(a+s*.15,b,a,b-s*.7);for(const[u,v]of[[-1,-.1],[-.75,-.95],[.75,-.95],[1,-.1]]){g.moveTo(a,b-s*.7);g.quadraticCurveTo(a+s*u*.6,b-s*(.95-v*.25),a+s*u,b+s*v*.55)}}else{g.moveTo(a,b+s);g.lineTo(a,b-s*.1);g.moveTo(a-s,b-s*.1);g.bezierCurveTo(a-s*1.1,b-s*1.3,a+s*1.1,b-s*1.3,a+s,b-s*.1);g.quadraticCurveTo(a,b-s*.45,a-s,b-s*.1)}}}
  else if(w>.42&&h>.5){const s=5.4*k;g.moveTo(a,b+s);g.lineTo(a,b-s*1.3);g.moveTo(a-s*.8,b+s*.3);g.lineTo(a,b-s*.5);g.lineTo(a+s*.8,b+s*.3);g.moveTo(a-s*.6,b-s*.4);g.lineTo(a,b-s*1.2);g.lineTo(a+s*.6,b-s*.4)}
  else if(o.wu>.5){/* Duenenkamm */if(o.sand>.5&&zf(i,j,4)<.55){const s=7*k;g.moveTo(a-s,b+2);g.quadraticCurveTo(a-s*.2,b-s*.7,a+s*.4,b-s*.35);g.quadraticCurveTo(a+s*.2,b,a+s,b+2)}}
  else if(h>1&&zf(i,j,4)<.30){g.moveTo(a-4,b);g.lineTo(a-5,b-5);g.moveTo(a,b);g.lineTo(a,b-7);g.moveTo(a+4,b);g.lineTo(a+6,b-5)}g.stroke()}
 // Name der Eiskueste: laeuft an der Uferlinie entlang, wo man sie kennt
 if(L.ku&&stufe<2)for(let i=Math.floor((p.x-R)/1500);i<=(p.x+R)/1500;i++){const x=(i+.5)*1500;kuN.push([x,L.ku.linie(x)-60])}
 // die Wueste: ein Name mitten hinein, dazu die feste Oase
 const wuN=[];if(L.wu&&p.x-R<WUESTE.x&&stufe<2)for(const z of[-1700,-300,700])wuN.push([WUESTE.x-620,z,'wueste']);
 if(L.re&&p.x+R>REGENWALD.x&&stufe<2)for(const z of[-1500,-300,600])wuN.push([REGENWALD.x+560,z,'regenwald']);
 // Trampelpfade zwischen den Lagern, soweit man sie gesehen hat
 g.lineWidth=stufe===2?1.3:2;g.strokeStyle='#5b3a1fcc';g.setLineDash(stufe===2?[3,3]:[7,5]);
 for(const P of linien()){g.beginPath();let auf=false;for(let i=0;i<P.length;i+=2){const[a,b]=zu(P[i],P[i+1]);if(a<26||b<26||a>B-26||b>B-26||bekannt(P[i],P[i+1])<.5){auf=false;continue}g[auf?'lineTo':'moveTo'](a,b);auf=true}g.stroke()}g.setLineDash([]);
 // Namen der Gegenden
 const schr=(s,x,y,gr,f,kur='')=>{g.font=`${kur} 700 ${gr}px ${getComputedStyle(document.body).fontFamily}`;g.textAlign='center';g.lineWidth=5;g.strokeStyle='#d9b98acc';g.strokeText(s,x,y);g.fillStyle=f;g.fillText(s,x,y)},voll=[];
 const frei=(x,y,w,h)=>voll.every(v=>Math.abs(v[0]-x)>(v[2]+w)/2||Math.abs(v[1]-y)>(v[3]+h)/2)&&(voll.push([x,y,w,h]),true),orte=[],inselN=[];
 const marke=(x,z,name,f,mal)=>{const[a,b]=zu(x,z);if(a<34||b<34||a>B-34||b>B-34)return;orte.push([a,b,name,f,mal]);voll.push([a,b+8,Math.max(46,name.length*9),44])};
 const zelt=(a,b,f)=>{const s=stufe?11:15;g.lineWidth=3;g.strokeStyle=f;g.fillStyle='#d2ae7b';g.beginPath();g.moveTo(a-s,b+s*.6);g.lineTo(a,b-s);g.lineTo(a+s,b+s*.6);g.closePath();g.fill();g.stroke();g.beginPath();g.moveTo(a,b-s);g.lineTo(a-s*.3,b-s*1.4);g.moveTo(a,b-s);g.lineTo(a+s*.3,b-s*1.4);g.stroke();g.fillStyle=f;g.beginPath();g.moveTo(a-s*.3,b+s*.6);g.lineTo(a,b-s*.3);g.lineTo(a+s*.3,b+s*.6);g.fill()};
 const tief=stufe<2;for(const l of C.W.plaetze){if(!l.stamm){marke(l.x,l.z,tief?C.t('v5.blaetter.karte.hoehle'):'','#1c1614',(a,b)=>{g.fillStyle='#1c1614';g.beginPath();g.ellipse(a,b,9,8,0,Math.PI,0);g.fill()});continue}if(l.stamm==='clan'&&!l.siedlung)continue;if(l.stamm!=='clan'&&bekannt(l.x,l.z)<.5&&(l.siedlung||C.St.buende&&!C.St.buende.kennt(l.stamm)))continue;marke(l.x,l.z,tief?l.siedlung?C.t('v7.siedlung.ort.'+l.siedlung):C.t('v5.staemme.name.'+l.stamm):'',FARBE[l.stamm]||'#333',(a,b)=>zelt(a,b,FARBE[l.stamm]||'#333'))}
 if(tief)for(const q of C.Sl?.liste()||[])if(!q.herr&&bekannt(q.x,q.z)>.5){const[a,b]=zu(q.x,q.z);if(a<34||b<34||a>B-34||b>B-34)continue;g.save();g.setLineDash([4,4]);g.lineWidth=2.6;g.strokeStyle=q.nahme?'#a8401f':'#2b1c10';g.beginPath();g.arc(a,b,q.nahme?10:7,0,7);g.stroke();g.restore()}
 marke(W.lager[0],W.lager[1],C.t('v5.blaetter.karte.wir'),FARBE.clan,(a,b)=>zelt(a,b,FARBE.clan));
 {const q=C.Tr?.karte();if(q)marke(q.x,q.z,tief?C.t('v14.treffen.titel'):'','#8a2f17',(a,b)=>{zelt(a-9,b+3,'#8a2f17');zelt(a+9,b+3,'#8a2f17')})}
 for(const h of w5().pferde||[])marke(h.p[0],h.p[1],J.reitet?.h.pferd===h?'':h.name,'#5a3413',(a,b)=>{g.lineWidth=4;g.strokeStyle='#5a3413';g.beginPath();g.arc(a,b,7,.75*Math.PI,.25*Math.PI);g.stroke()});
 // betretene Inseln und die eigenen Boote
 for(const q of C.W.inseln?.liste()||[]){const[a,b]=zu(q[1],q[2]),r=Math.max(4,q[3]/(2*R)*B);if(a<34||b<34||a>B-34||b>B-34)continue;g.lineWidth=2.4;g.strokeStyle='#2b1c10';g.beginPath();g.ellipse(a,b,r*1.15,r,0,0,7);g.stroke();if(stufe)continue;
  // der Name dorthin, wo noch Platz ist: darunter, darueber, daneben
  const s=C.W.inseln.name(q[0]);g.font=`700 16px ${getComputedStyle(document.body).fontFamily}`;const w=g.measureText(s).width+8;for(const[u,v]of[[0,r+15],[0,-r-9],[w/2+r+8,4],[-w/2-r-8,4]])if(a+u-w/2>30&&a+u+w/2<B-30&&frei(a+u,b+v-5,w,17)){inselN.push([s,a+u,b+v]);break}}
 for(const o of C.W.boot?.karte()||[]){const[a,b]=zu(o.x,o.z);if(a<34||b<34||a>B-34||b>B-34)continue;g.lineWidth=2.6;g.strokeStyle='#3b1f0e';g.fillStyle='#a8703a';g.beginPath();g.moveTo(a-12,b-4);g.quadraticCurveTo(a,b+1,a+12,b-4);g.quadraticCurveTo(a+7,b+6,a,b+6);g.quadraticCurveTo(a-7,b+6,a-12,b-4);g.closePath();g.fill();g.stroke()}
 const ci=Math.round(p.x/ZELLE),cj=Math.round(p.z/ZELLE),n_=Math.ceil(R/ZELLE)+1;if(stufe<2)for(let j=cj-n_;j<=cj+n_;j++)for(let i=ci-n_;i<=ci+n_;i++){const e=L.zelle(i,j);if(W.meer(e.x,e.z)>-330||e.x<WUESTE.ab&&L.wu.abstand(e.x,e.z)>-60||e.x>REGENWALD.ab&&L.re.abstand(e.x,e.z)>-60)continue;const[a,b]=zu(e.x,e.z),s=C.t('v7.gegend.'+GEGEND[e.g])[0];if(a<70||a>B-70||b<40||b>B-40||bekannt(e.x,e.z)<.6||i===0&&j===0||!frei(a,b,s.length*10+20,26))continue;schr(s,a,b,19,'#4b3017','italic')}
 for(const[x,z]of kuN){const[a,b]=zu(x,z),s=C.t('v7.gegend.eiskueste')[0];if(a<80||a>B-80||b<40||b>B-40||bekannt(x,z)<.6||!frei(a,b,s.length*10+20,26))continue;schr(s,a,b,19,'#3d3a36','italic')}
 for(const[x,z,ge]of wuN){const[a,b]=zu(x,z),s=C.t('v7.gegend.'+ge)[0];if(a<80||a>B-80||b<40||b>B-40||bekannt(x,z)<.6||!frei(a,b,s.length*10+20,26))continue;schr(s,a,b,19,ge==='wueste'?'#5a3a17':'#33391a','italic')}
 for(const[a,b,s,f,m]of orte){m(a,b);if(s)schr(s,a,b+(stufe?28:34),17,f)}
 for(const[s,x,y]of inselN)schr(s,x,y,16,'#3b2a16');
 // der Spieler
 g.translate(B/2,B/2);g.rotate(-J.yaw);g.beginPath();g.arc(0,0,15,0,7);g.fillStyle='#e9dfca';g.fill();g.lineWidth=2.5;g.strokeStyle='#1c1614';g.stroke();g.beginPath();g.moveTo(0,-11);g.lineTo(7.5,8);g.lineTo(0,4);g.lineTo(-7.5,8);g.closePath();g.fillStyle='#a8401f';g.fill();g.setTransform(1,0,0,1,0,0);
 // Massstab
 const km=[.5,1,3][stufe],l=km*1000/(2*R)*B;g.lineWidth=4;g.strokeStyle='#1c1614';g.beginPath();g.moveTo(56,B-52);g.lineTo(56+l,B-52);g.moveTo(56,B-59);g.lineTo(56,B-45);g.moveTo(56+l,B-59);g.lineTo(56+l,B-45);g.stroke();schr(C.t('v7.karte.km',String(km)),56+l/2,B-64,16,'#1c1614');g.restore()}
const richtung=(dx,dz)=>C.t('wind')[Math.round(((Math.atan2(dx,-dz)/(Math.PI*2)+1)%1)*8)%8];
export const landkarte={name:'landkarte',bekannt,male5:cv=>male(cv),setz5:n=>stufe=n,
 bereit(ctx){C=ctx},auf(){an=true;F=null;letzt=null;hier=-1;C.tipp('karte7',C.satz(tx('tipp')))},ab(){an=false},
 selten(){if(!an||drinnen(C.J.p))return;const p=C.J.p;if(C.J.an&&C.J.leben>0)w5().ort=[+p.x.toFixed(1),+p.z.toFixed(1),+C.J.yaw.toFixed(2)];if(!letzt||Math.hypot(p.x-letzt[0],p.z-letzt[1])>50){letzt=[p.x,p.z];decke(p.x,p.z)}
  // zum ersten Mal in einer neuen Gegend: ihr Name steht gross im Bild
  const g=C.W.gegend(p.x,p.z).g;if(g!==hier){if(hier<0){hier=g;hT=0;return}if((hT+=.5)<3)return;hier=g;hT=0;const w=w5().war??={};const n=GEGEND[g];if(!w[n]&&n!=='wiese'){w[n]=1;const[a,b]=C.t('v7.gegend.'+n);C.karte(a,b,5200);C.S.ton.spiel('fund',.4);C.D.ep(15)}}else hT=0},
 blatt:{landkarte(el){V5.ruf('karte');const p=C.S.Orte.ort(),[lx,lz]=C.W.lager,d=Math.hypot(lx-p.x,lz-p.z),n=felder().size*FE*FE/1e6,G=Object.keys(w5().war||{}),sp=C.jagd?.()?.d.frei;
  el.innerHTML=`${leiste('landkarte')}<div class="lk"><canvas width="${B}" height="${B}" role="img" aria-label="${tx('titel')}"></canvas><div class="lk-seite"><div class="lk-zoom">${['nah','mittel','fern'].map((k,i)=>`<button class="knopf ${i===stufe?'an':''}" data-lk="${i}">${tx(k)}</button>`).join('')}</div><p>${tx('erkundet',C.zahl(n,1))}</p>${sp&&d>40?`<p>${tx('lager',C.zahl(d/1000,1),richtung(lx-p.x,lz-p.z))}</p>`:''}<ul>${['urwald','felsenmeer','hochland','moor','see','steppe','schlucht','gebirge','eiskueste','wueste','regenwald'].filter(k=>G.includes(k)).map(k=>`<li><b>${C.t('v7.gegend.'+k)[0]}</b><small>${C.t('v7.gegend.'+k)[1]}</small></li>`).join('')}</ul>${G.length<11?`<p class="lk-offen">${tx('offen',11-G.length)}</p>`:''}</div></div>`;
  male(el.querySelector('canvas'));return tx('titel')}},
 klick(b){if(b.dataset.lk===undefined)return false;stufe=+b.dataset.lk;C.S.ton.spiel('klick',.4);C.zeige('landkarte');return true},
 tasten:{KeyL(a){if(a)C.blatt('landkarte')}},
 knoepfe(){return C.Lb.fern()>=60&&!drinnen(C.J.p)?[{code:'KeyL',zeichen:'karte',text:tx('titel')}]:[]}};
