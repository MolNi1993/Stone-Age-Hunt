// Was in der Wueste steht (V15): Felsen, Palmen, Koecherbaeume, Schirmbaeume, Buesche, Sukkulenten und Steine. Dazu der Bodentausch:
// Solange das Auge in oder nahe der Wueste ist, liegen Sand, Kiessand, Lehm, Steinwueste und Sandstein in den Plaetzen 8, 9, 1, 5 und 7 der Bodenreihe.
// Bilder und Koerper werden erst geladen, wenn man sich naehert. Lage und Form haengen nur vom Ort ab: zu mehreren sieht jeder dieselben.
import {PF,PFAD} from './graspfad.js';import {T,U,Q,hole,entpacke,bild,leereReihe,material,VIERK,lagenTausch,streifen,lagenMip} from './kern.js';import {hz,rau} from './land.js';import {felsfrei} from './plaetze.js';import {WUESTE} from './wueste.js';
const KA=256,A='assets/wueste/',DINGE=18/* dazu als Lage 18 der gekachelte Sandstein boden4 fuer die Felsboegen */,sm=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)},kl=(x,a,b)=>x<a?a:x>b?b:x,hyp=Math.hypot;
const PLATZ=[[8,0],[9,1],[1,2],[5,3],[7,4]];// Lage der Bodenreihe, Bild boden<n> der Wueste
// dasselbe fuer den Regenwald (regenland.js): Laub, Erde, Wurzeln, bemooster Fels. Nie beides zugleich, dazwischen liegt immer der Waldboden
const ORTE={wueste:PLATZ,wald:[[1,0],[9,1],[5,2],[7,3]]};
const STREIF=64,LADEN=900,TAUSCH=-260,ZURUECK=-340;// Abstand zum Rand in m, unter 0 draussen
// Bodenbewuchs mit Kronen, der ueber die Sicht des Krauts hinaus stehen bleibt, laeuft mit den Felsen
const BAUM=/^w(palm|koech|schirm|aloe|busch[0-3])/,KRAUT=/^w(roib|sukk|stein(?!holz)|busch[45])/;
const vPfl=`${PFAD}attribute vec3 iX;attribute vec4 pos4,nor4;uniform vec4 uDrueck[8],uFrei[3];varying vec3 vP,vN;varying vec2 vU;varying vec4 vX;void main(){vec4 w=instanceMatrix*vec4(position.xyz,1.);
#ifdef NAH
 for(int i=0;i<2;i++)if(length(instanceMatrix[3].xz-uFrei[i].xy)<uFrei[i].z){gl_Position=vec4(0.,0.,-9.,1.);return;}
#endif
 vN=normalize(mat3(instanceMatrix)*normal.xyz);float f=pos4.w;vec3 p=wind(w.xyz,f*f*.085*length(instanceMatrix[1].xyz),iX.y*6.28);p.y+=blaetter(p)*.014*smoothstep(.33,.8,f);
#ifdef NAH
 {vec2 pf=pfad(instanceMatrix[3].xz)*f;p.xz+=pf*.22;p.y-=length(pf)*.14;}for(int i=0;i<8;i++){vec2 q=p.xz-uDrueck[i].xz;float l=length(q);if(l<uDrueck[i].w&&abs(p.y-uDrueck[i].y)<2.5){float k=(1.-l/uDrueck[i].w)*f;p.xz+=q/(l+.01)*k*.30;p.y-=k*.20;}}
#endif
 vP=p;vU=uv;vX=vec4(iX,nor4.w);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
// 9 Blatt des Koecherbaums, 10 Aloe, 13 Sukkulente: dick und dicht. 11 Strauch, 12 Rotbusch, 15 Laub, 17 Wedel: mit Luft dazwischen. 8, 14, 16: Rinde
const fPfl=laub=>`precision highp sampler2DArray;varying vec3 vP,vN;varying vec2 vU;varying vec4 vX;uniform sampler2DArray tDF,tDN;${laub}
void main(){float s=floor(vX.x+.5),D=distance(vP,uKam);vec4 a=texture(tDF,vec3(vU,s));bool luft=s==11.||s==12.||s==15.||s==17.;float al=luft?a.a:1.,gr=mix(.42,.20,smoothstep(30.,260.,D));if(uPass>.5){if(al<gr)discard;gl_FragColor=vec4(1.);return;}
 float Af=luft?sat((al-gr)/max(fwidth(al),.1)+.5):1.;
#ifdef NAH
 if(D>${(Q.busch-6).toFixed(1)}&&(D-${(Q.busch-6).toFixed(1)})/6.>ign(gl_FragCoord.xy))discard;
#endif
 if(Af<.04)discard;vec3 m=texture(tDN,vec3(vU,s)).rgb,n=normalize(vN)*(gl_FrontFacing?1.:-1.);n=stoerNormal(n,vP,vU,nrm(m.rg));vec3 c=a.rgb;float h=vX.y,l=dot(c,vec3(.3,.6,.1)),ro=max(.35,m.b);
 vec3 V=normalize(cameraPosition-vP);float sh=schatten(vP,vec3(0.,1.,0.));bool blatt=luft&&!(s<12.5&&vU.x>.60);
 if(s==17.){c=mix(c,l*vec3(1.55,1.32,.50),.25+.35*h);if(vU.x>1.)c=mix(c,l*vec3(2.7,1.75,.92),.85);}
 else if(s==15.)c=mix(c,l*vec3(1.35,1.28,.62),.55+.25*h);
 else if(s==11.)c=mix(c,l*vec3(1.30,1.32,.78),blatt?.5+.3*h:.2);
 else if(s==12.)c=mix(c,l*vec3(2.0,1.42,.60),blatt?.45+.4*h:.25)*1.25;
 else if(s==13.)c=mix(c,l*vec3(1.15,1.12,.86),.30+.3*h);
 else if(s==9.||s==10.)c=mix(c,l*vec3(1.18,1.22,.86),.25);
 // Staub: was unten steht, traegt die Farbe des Bodens
 c=mix(c,vec3(.40,.275,.165)*(.6+.8*l*3.),.16*sat(1.-vX.w));schneeDecke(c,ro,n,vP,.2);
 vec3 k=blatt?laubLicht(c,normalize(n+vec3(0.,.35,0.)),V,vP,vX.w,sh):beleuchte(c,ro,vec3(.03),n,V,vP,vX.w,sh);gl_FragColor=vec4(nebel(k,vP),Af);}`;
import {masse,baue,verteile,PLATZ as DPLATZ,DINGE as NEUES} from './wuestendinge.js';
export class Wuestenland{
 constructor(W){this.W=W;/* nachschub.js legt die Bodenreihe neu an: so lange darf hier nichts getauscht werden, und es braucht die Bilder, die gerade gelten */
  this.nachschub=()=>({halt:async()=>{this.halt=true;while(this.boden<0||this.boden===2)await new Promise(r=>setTimeout(r,80))},weiter:()=>{this.halt=false},namen:()=>{const L=Array.from({length:10},(_,i)=>'boden'+i);if(this.boden===1)for(const[l,n]of ORTE[this.wo])L[l]=this.wo+'/boden'+n;return L}});this.st=new Map;this.da=0;/* 0 nichts, 1 laedt, 2 steht */this.boden=0;/* 0 Wald, 1 Wueste, -1 im Wechsel, 2 halb getauscht */this.Z=[];this.nahe=0;this.wo='wueste'}
 async vor(){this.kopf=await hole(A+'wueste.json','json');this.neu={};for(const k in NEUES){this.neu[k]=baue(k);await this.pause()}}
 // Masse und Bildnummern gibt es sofort, die Kacheln rechnen damit; gezeichnet wird, sobald alles geladen ist
 einrichten(){for(const k in this.kopf.m){const{s,schicht,h}=this.kopf.m[k];this.W.G[k]={s,schicht,h,lod:[]}}Object.assign(this.W.G,masse())}
 abstand(p){return p.x<WUESTE.ab+400?this.W.land.wu.abstand(p.x,p.z):-9999}
 async laden(){if(this.da)return;this.da=1;const W=this.W,K=W.K,gr=Q.name==='niedrig'?512:0;try{
   const L=async f=>{const l=await Promise.all(Array.from({length:DINGE},(_,i)=>bild(A+'ding'+i+f,gr)));l.push(await bild(A+'boden4'+f,l[0].width));return l},[b,f,n]=await Promise.all([entpacke(A+'wueste.bin'),L('_f.webp'),L('_n.jpg')]);
   const nach=async(L,s)=>{/* je Bild eine Lage, sonst stockt es */const t=leereReihe(K,L[0].width,L[0].height,L.length,s);for(let i=0;i<L.length;i++)await this.bildlich(()=>lagenTausch(K,t,i,L[i]));await this.bildlich(()=>lagenMip(K,t));return t};
   await this.pause();const d={tDF:{value:await nach(f,true)}};d.tDN={value:await nach(n,false)};await this.pause();
   const G=W.entpackeModelle(this.kopf,b);Object.assign(G,this.neu);for(const k in G)W.G[k]=G[k];
   // Fels: derselbe Stoff wie draussen, nur mit eigenen Bildern und ohne Moos
   const mF=W.mFels.clone();for(const k in W.mFels.uniforms)mF.uniforms[k]=W.mFels.uniforms[k];Object.assign(mF.uniforms,d);mF.defines={...W.mFels.defines,WSTEIN:1};mF.name='fels';
   const pfl=nah=>material({name:nah?'kraut':'baum',side:T.DoubleSide,a2c:true,uniforms:{...d,...W.drueck,...PF},defines:nah?{NAH:1}:{},v:vPfl,f:fPfl(W.LAUB)}),mB=pfl(0),mK=pfl(1),lod=k=>W.G[k].lod.map(g0=>{const g=g0.clone();g.setAttribute('pos4',g0.attributes.position);g.setAttribute('nor4',g0.attributes.normal);return g});
   // Grafikprogramme erst im Hintergrund uebersetzen lassen, sonst stockt das Bild beim ersten Zeichnen
   if(!K.Mu){const g=new T.Group,k=Object.keys(G),n=k.find(q=>BAUM.test(q))||k[0],R=K.R,alt=R.getRenderTarget();for(const[m,e]of[[mF,G[k.find(q=>!BAUM.test(q)&&!KRAUT.test(q))||k[0]].lod[0]],[mB,lod(n)[0]],[mK,lod(n)[0]]])g.add(new T.InstancedMesh(e,m,1));R.setRenderTarget(K.rt);const p=R.compileAsync(g,K.C,K.S);R.setRenderTarget(alt);await Promise.race([p.catch(()=>0),new Promise(r=>setTimeout(r,15e3))])}
   for(const k in G){const o={bild:[0],sonne:l=>Math.max(1,l),lagen:l=>l===2?[1,2,3]:[1,3],reicht:r=>r*6};
    if(BAUM.test(k)){W.fM[k]=W.satz(lod(k),/^wbusch/.test(k)?800:/schirm/.test(k)?420:260,mB,{...o,sonne:l=>l});}
    else if(KRAUT.test(k)){const st=/stein/.test(k);W.kM[k]=W.satz(st?G[k].lod:lod(k),st?500:/busch|roib/.test(k)?260:300,st?mF:mK,{bild:[0],sonne:l=>st&&!l?-1:l,lagen:()=>[1],reicht:r=>r*6})}
    else W.fM[k]=W.satz(G[k].lod,/klippe/.test(k)?40:/bogen/.test(k)?12:/tot/.test(k)?420:/wfels/.test(k)?700:DPLATZ[k.slice(0,-1)]||420,mF,o);
    await this.pause()}
   if(K.Mu){K.Mu.fertig();await K.Mu.wartet}this.da=2;W.neu=true;W.kC?.clear()}catch(e){console.warn('Wueste:',e.message);this.da=0;this.sperre=performance.now()+2e4}}
 // zwischen grossen Schritten ein Bild abwarten, damit nichts ruckelt
 pause(){return new Promise(r=>setTimeout(r,0))}
 // ---------- Bodentausch ----------
 async tausche(hin,wo=this.wo){this.boden=-1;this.wo=wo;const PLATZ=ORTE[wo],A='assets/'+wo+'/',W=this.W,K=W.K,ws=W.gx.uWS,gr=Q.name==='niedrig'?512:0,x=W.x,w=x.tBF.value.image.width,vier=w>1024||x.tBF.value.pk,im4=n=>w>1024&&VIERK.paket?.da.includes(n);
  const hol=async u=>{if(!vier)return[await bild((hin?A:'assets/')+u,gr)]
   const n=u.replace(/_[fn]\..*$/,''),da=im4((hin?wo+'/':'')+n);return streifen((da?'assets/4k/':'assets/')+(hin?wo+'/':'')+u,w,STREIF)};
  try{this.aus=!hin;while(this.aus&&ws.value>.002)await new Promise(r=>setTimeout(r,60));this.aus=false;
   while(W.gx.uWW.value<1)await new Promise(r=>setTimeout(r,60));for(const[l,n]of PLATZ){const q=hin?n:l,[f,g]=await Promise.all([hol('boden'+q+'_f.webp'),hol('boden'+q+'_n.jpg')]);for(const[t,L]of[[x.tBF.value,f],[x.tBN.value,g]])await W.Ns.lage(t,l,L)}
   await this.bildlich(()=>lagenMip(K,x.tBF.value));await this.bildlich(()=>lagenMip(K,x.tBN.value));await W.Ns.leere();this.boden=hin?1:0;if(!hin)ws.value=0}
  catch(e){console.warn('Boden '+wo+':',e.message);/* halb getauscht: so lassen und gleich noch einmal, hin oder zurueck */this.boden=hin?2:1;this.sperre=performance.now()+(hin?6e3:2e4)}}
 // f laeuft zu Beginn des naechsten Bilds
 bildlich(f){return new Promise((ja,nein)=>this.Z.push(()=>{try{f();ja()}catch(e){nein(e)}}))}
 schritt(dt,c){this.Z.shift()?.();const W=this.W,innen=W.K.innen,d=innen?-9999:this.abstand(c);this.d=d;const dw=innen?-9999:W.rl.abstand(c),da=this.wo==='wald'?dw:d;
  /* wuestig: wie sehr hier Wuestenwetter gilt (tag.js) */W.wuestig=innen?0:sm(-160,160,d);
  const ws=W.gx.uWS;if(this.boden===1||this.aus)ws.value=this.aus||da<ZURUECK||innen&&this.raus?Math.max(0,ws.value-dt):Math.min(1,ws.value+dt*.7);
  /* Waldboden weich aus, bevor seine Bilder weichen, und wieder ein, wenn sie zurueck sind */const ww=W.gx.uWW;ww.value=this.boden===0?Math.max(0,ww.value-dt*.6):Math.min(1,ww.value+dt*.6);
  if(performance.now()<(this.sperre||0))return;
  if(d>-LADEN&&!this.da)this.laden();if(this.halt)return;if(this.boden===0&&(d>TAUSCH||dw>TAUSCH))this.tausche(true,d>TAUSCH?'wueste':'wald');else if(this.boden===2&&da>TAUSCH)this.tausche(true);else if((this.boden===1||this.boden===2)&&da<ZURUECK)this.tausche(false)}
 // ---------- Staemme ----------
 stamm(x,z,R,f){if(x>WUESTE.ab)return;for(let i=Math.floor((x-R)/16);i<=Math.floor((x+R)/16);i++)for(let j=Math.floor((z-R)/16);j<=Math.floor((z+R)/16);j++)for(const q of this.st.get(i+','+j)||[])f(q[0],q[1],q[2])}
 weg(e){for(const k of e.ws||[])this.st.delete(k);e.ws=null}
 // wo im Feld i,j (620 m) ein Felsbogen steht: [x,z,Zufall] oder null. Fester, fast ebener Grund, kein Pfad, keine Oase
 bogen(i,j){const k=i+','+j;let e=(this.bo??=new Map).get(k);if(e!==undefined)return e;e=null;const L=this.W.land,E=L.wu.E;
  for(let q=0;q<6&&!e;q++){const h=n=>hz(i*331+n+q*17,j*577-n-q*29,L.s+443);if(q===0&&h(0)>.8)break;const x=(i+.12+.76*h(1))*620,z=(j+.12+.76*h(2))*620,o=L.rechne(x,z);if(o.wu<.7||o.spur<8.9||o.sand>.45||E.lehm>.5||E.gruen>.01||E.nass<3||felsfrei(x,z))continue;
   const H=[[9,0],[-9,0],[0,9],[0,-9]].map(([a,b])=>L.hoeheR(x+a,z+b));if(Math.max(...H)-Math.min(...H)<3.2)e=[x,z,h]}
  this.bo.set(k,e);return e}
 // ---------- Kacheln ----------
 // F: Liste der Kachel (weitewelt.js waldKachel). nurBild: wird gezeichnet, ist aber kein Hindernis
 *kachel(I,J,e,F){const W=this.W,L=W.land,s=L.s,x0=I*KA,z0=J*KA,x1=x0+KA,z1=z0+KA;if(x0>WUESTE.ab+400)return;const dm=L.wu.abstand(x0+KA/2,z0+KA/2);if(dm<-420)return;
  const w=(q,r)=>hz(I*6151+q,J*9377-q*3+r*101,s+401+r),B=[],E=L.wu.E;
  const setz=(k,x,z,sc,r,ein,neig,nurBild)=>{W.fHin=F;W.felsNeu(k,x,z,sc,r,ein,neig,hz(Math.round(x*7),Math.round(z*7),s+409));W.fHin=null;if(nurBild)F.at(-1).bild=1;return F.at(-1)};
  const stamm=(x,z,r)=>{const k=Math.floor(x/16)+','+Math.floor(z/16);let l=this.st.get(k);if(!l){this.st.set(k,l=[]);(e.ws??=[]).push(k)}l.push([x,z,r]);B.push([x,z,r])};
  const frei=(x,z,r)=>{for(const b of B)if(hyp(b[0]-x,b[1]-z)<b[2]+r)return false;return!felsfrei(x,z)};
  const steil=(x,z,g)=>hyp(L.hoeheR(x+g,z)-L.hoeheR(x-g,z),L.hoeheR(x,z+g)-L.hoeheR(x,z-g))/(2*g);
  const baum=(k,x,z,sc,r,rs,ein=.1)=>{setz(k,x,z,sc,r,ein,1,1);if(W.G[k+'l'])setz(k+'l',x,z,sc,r,ein,1,1);if(rs)stamm(x,z,rs)};
  // Ort q der Reihe r: null, wenn dort keine Wueste ist
  const ort=(q,r)=>{const x=x0+w(q*5,r)*KA,z=z0+w(q*5+1,r)*KA;/* auf einer Karte der Runden steht nur, was karten.js nennt; Straeucher duerfen */if(r!==4&&L.ka?.innen(x,z,8))return null;const o=L.rechne(x,z);if(o.wu<.4&&E.gruen<.05||o.wu<=0||o.h<.12||o.spur<2.2)return null;return{x,z,o,sand:o.sand,fels:E.fels,lehm:E.lehm,gruen:E.gruen,nass:E.nass,a:w(q*5+2,r),b:w(q*5+3,r),c:w(q*5+4,r)}};
  // Palmen an den Oasen, vom Wasser weg immer lichter
  {const i0=Math.floor((x0-120)/L.wu.OF),i1=Math.floor((x1+120)/L.wu.OF),j0=Math.floor((z0-120)/L.wu.OF),j1=Math.floor((z1+120)/L.wu.OF);for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const q=L.wu.oaseIn(i,j);if(!q)continue;const n=q[2]<12?Math.round(4+q[2]*.7):Math.round(26+q[2]*.9),h=(k,r)=>hz(i*977+k,j*613-k,s+421+r);
    for(let k=0;k<n;k++){const a=k*2.39996+h(k,0)*.9,r=q[2]*(1.12+1.5*h(k,1)**1.7),c=Math.cos(q[3]),t=Math.sin(q[3]),u=Math.cos(a)*r*1.4,v=Math.sin(a)*r,x=q[0]+u*c+v*t,z=q[1]-u*t+v*c;if(x<x0||x>=x1||z<z0||z>=z1)continue;const o=L.rechne(x,z);if(o.h<.22||o.spur<2.2||!frei(x,z,1.7))continue;
     const jung=h(k,2)<.26,p=jung?3:h(k,3)*3|0,sc=jung?.62+.5*h(k,4):.82+.34*h(k,4);baum('wpalm'+p,x,z,sc,h(k,5)*6.283,jung?.30:.24*sc,.12);
     // oft stehen zwei oder drei beieinander
     if(!jung&&h(k,6)<.35){const y=x+Math.cos(a*3)*1.9,g=z+Math.sin(a*3)*1.9;if(L.rechne(y,g).h>.22&&y>=x0&&y<x1&&g>=z0&&g<z1)baum('wpalm'+(p+1)%3,y,g,sc*.82,h(k,7)*6.283,.2,.12)}}yield}}
  // Felsklippen in der Kiesebene
  for(let q=0;q<2;q++){const p=ort(q,1);if(!p||p.a>.10+.5*p.fels||p.sand>.2||p.lehm>.4||p.gruen>.02||p.nass<4||steil(p.x,p.z,7)>.28)continue;const sc=.42+.5*p.b,r=p.c*6.283,cs=Math.cos(r),sn=Math.sin(r);if(!frei(p.x,p.z,12*sc))continue;setz('wklippe',p.x,p.z,sc,r,.55*sc,.9,1);
   for(let k=-2;k<=2;k++){const u=k*4*sc,v=0,x=p.x+u*cs+v*sn,z=p.z-u*sn+v*cs;F.push({k:'wklippe',x,z,y:L.hoeheR(x,z),r:(k===2||k===-2?4.1:5.2)*sc,sch:5,z0:.5,stumm:1})}B.push([p.x,p.z,10*sc]);yield}
  // Pilzfelsen, vom Wind unten ausgeschliffen: zu zweit bis dritt
  {const p=ort(1,8);if(p&&p.a<(p.fels>.1?.55:.20)&&p.sand<.35&&p.lehm<.5&&p.gruen<.02&&p.nass>3){const n=1+p.b*2.9|0;for(let k=0;k<n;k++){const a=p.c*6.283+k*2.2,d=k?6+3.5*w(41+k,9):0,x=p.x+Math.cos(a)*d,z=p.z+Math.sin(a)*d,sc=(k?.5:.72)+.42*w(51+k,9);if(!frei(x,z,3*sc)||steil(x,z,3)>.35||L.rechne(x,z).wu<.4)continue;setz('wturm'+(w(61+k,9)<.55?0:1),x,z,sc,w(71+k,9)*6.283,.35*sc,.5,1);F.push({k:'wturm0',x,z,y:L.hoeheR(x,z),r:2.75*sc,sch:18,z0:.5,stumm:1});B.push([x,z,3*sc])}}yield}
  // Felsboegen: selten, frei in der Ebene oder am Fuss der Tafelberge. Man geht darunter durch, nur die Fuesse sperren
  {const i0=Math.floor((x0-40)/620),i1=Math.floor((x1+40)/620),j0=Math.floor((z0-40)/620),j1=Math.floor((z1+40)/620);for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const Q=this.bogen(i,j);if(!Q||L.ka?.innen(Q[0],Q[1],25))continue;const[x,z,h]=Q;if(x<x0||x>=x1||z<z0||z>=z1)continue;const k=h(3)<.6?0:1,sc=(k?.95:1.0)+.55*h(4),r=h(5)*6.283,cs=Math.cos(r),sn=Math.sin(r),l=(k?5.2:7.4)*sc,d=(k?1.8:2.3)*1.5*sc,a=L.hoeheR(x+l*cs,z-l*sn),b=L.hoeheR(x-l*cs,z+l*sn);
    const f=setz('wbogen'+k,x,z,sc,r,0,0,1);{const y=Math.min(a,b)+.5*sc;f.m.elements[13]=f.y=y}/* je Fuss zwei Kreise, am Umriss des Steins gemessen (felstest15.js FT.fuss); der Jaeger haelt .74 r + .25 Abstand (jaeger.js) */for(const[u,m]of k?[[-6.2,.1],[6.45,.1]]:[[-8.55,-.35],[8.75,.6]])for(const e of[-1,1]){const a=u*sc,b=(m+e*(k?1.1:.8))*sc,X=x+a*cs+b*sn,Y=z-a*sn+b*cs;F.push({k:'wbogen0',x:X,z:Y,y:L.hoeheR(X,Y),r:(k?3.97:4.55)*sc,sch:18,z0:.5,stumm:1})}B.push([x,z,l+d+2]);yield}}
  // Koecherbaeume auf steinigem Grund, Schirmbaeume an Trockentaelern und am Rand zur Steppe
  for(let q=0;q<30;q++){const p=ort(q,2);if(!p||p.sand>.35||p.gruen>.05||p.lehm>.75)continue;const ta=p.lehm>.12&&p.lehm<.75||p.o.wu<.9,fe=p.fels>.10;if(p.a>(fe?.66:ta?.46:.17)||!frei(p.x,p.z,3.4)||steil(p.x,p.z,1.5)>.7)continue;
   if(fe&&!(ta&&p.b<.4)||!ta&&p.b<.35){const sc=1.25+1.05*p.c;baum('wkoech',p.x,p.z,sc,p.b*17,.17*sc,.05)}else{const sc=1.5+.65*p.c;baum('wschirm',p.x,p.z,sc,p.b*17,.15*sc,.05);/* der Stamm steht im Scan schraeg, die Krone sitzt daneben */}if((q&3)===3)yield}
  yield;
  for(let q=0;q<16;q++){const p=ort(q,3);if(!p||p.sand>.4||p.lehm>.6||p.a>(p.fels>.1?.6:.20)||!frei(p.x,p.z,1.2))continue;const sc=.55+.6*p.b;baum('waloe',p.x,p.z,sc,p.c*6.283,.30*sc,.06)}
  // Straeucher
  for(let q=0;q<430;q++){const p=ort(q,4);if(!p)continue;const c=sm(-.1,.35,rau(p.x/70,p.z/70,s+431)),v=p.gruen>.08?.75:p.sand>.45?.03+.20*c*c:p.lehm>.75?.05:(p.lehm>.1?.74:p.fels>.1?.58:.60)*(.30+.70*c);if(p.a>v||!frei(p.x,p.z,1.1)||p.gruen>.3&&p.nass<1.12)continue;setz('wbusch'+(p.b*4|0),p.x,p.z,.72+.62*p.c,p.b*41,.05,.8,1);if((q&7)===7)yield}
  // totes Holz
  for(let q=0;q<7;q++){const p=ort(q,5);if(!p||p.a>(p.lehm>.1||p.fels>.1?.5:.24)||!frei(p.x,p.z,1))continue;setz('wtot'+(p.b<.55?1:0),p.x,p.z,p.b<.55?1.3+p.c*1.2:1.1+p.c*.7,p.c*29,.03,.15,1)}
  yield;
  yield*verteile({L,x0,z0,KA,w,ort,frei,steil,setz,B,F,baum});
  // Felsen: am Fuss der Tafelberge dicht, in der Ebene selten, im Sand fast keine. Je Gegend herrscht eine Farbe vor
  const n=Math.round(84+130*sm(.02,.4,L.rechne(x0+KA/2,z0+KA/2).wu>0?E.fels:0));
  for(let q=0;q<n;q++){if((q&7)===7)yield;const p=ort(q,6);if(!p||p.gruen>.35||p.a>(p.sand>.45?.012:p.lehm>.6?.05:.27+p.fels*.8))continue;const u=p.b,gr=.32+u**5*2.2+p.fels*u*u*1.9;if(p.o.spur<9&&p.o.spur<gr+1.4||!frei(p.x,p.z,gr*.8)||steil(p.x,p.z,1.5)>.75)continue;
   const art=w(q*5,7)<.3?w(q*5+1,7)*4|0:kl((rau(p.x/260,p.z/260,s+433)*1.5+.5)*4|0,0,3);setz('wfels'+art,p.x,p.z,gr/W.G['wfels'+art].s,p.c*6.283,(.16+.5*Math.min(1,steil(p.x,p.z,Math.max(.6,gr))))*gr,.7)}}
 // ---------- Bodenbewuchs je 6-m-Zelle (welt.js krautZelle) ----------
 // true: hier waechst nichts anderes mehr
 kraut(i,j,S,R,put){const x=(i+.5)*S,z=(j+.5)*S;if(x>WUESTE.ab)return false;const L=this.W.land,o=L.rechne(x,z),E=L.wu.E,wu=o.wu,gruen=E.gruen;if(wu<=.02&&gruen<=.02)return false;const sand=o.sand,fels=E.fels,lehm=E.lehm,nass=E.nass,fl=rau(x/34,z/34,L.s+441),ST=['wstein0','wstein1','wstein2','wstein3'],RO=['wroib0','wroib1','wroib2','wroib3','wroib4'],H=['halm0','halm1','halm2','halm3','halm4'];
  if(gruen>.12){put(['gras0','gras1','gras2','gras5','gras6'],gruen>.4?4:2,1,1.8);put(['halm3','halm4'],nass<1.35?5:2,nass<1.35?1.9:1,nass<1.35?3.4:2);if(R(71,1)<.35)put(['wbusch4','wbusch5'],1+R(71,2)*2|0,.8,1.4);if(nass<1.5)put(['rispe0','rispe1'],3,1.3,2.1);if(R(72,1)<.25)put(['farn0','farn1'],2,.7,1.1);if(wu<.3)return true}
  if(sand>.5){if(fl>-.30&&R(73,1)<.62)put(H,1+R(73,2)*5|0,.9,2.3);if(fl<.1&&R(74,1)<.13)put(RO,1+R(74,2)*2|0,.8,1.5);return true}
  if(R(75,1)<(fels>.1?.92:lehm>.5?.30:.55))put(ST,(fels>.1?4:1)+R(75,2)*(fels>.1?6:4)|0,.25,fels>.1?2.3:1.4,.4);
  if(lehm>.6)return true;
  if(fl>-.25&&R(76,1)<.68)put(RO,1+R(76,2)*3|0,.8,1.85);if(R(77,1)<(wu<.75?.85:.55))put(H,1+R(77,2)*(wu<.75?4:3)|0,.8,1.9);
  {/* bluehende Streifen, wo zuletzt Regen stand */const b=Math.abs(rau(x/96,z/96,L.s+447)+.25*rau(x/21,z/21,L.s+448));if(b<.055&&lehm<.5&&fels<.2)put(['blume'+(hz(Math.floor(x/120),Math.floor(z/120),L.s+449)*6|0)],3+R(80,1)*6|0,.45,.95,.3)}
  if(R(78,1)<(fels>.1?.34:.08))put(['wsukk0','wsukk1','wsukk2','wsukk3','wsukk4','wsukk5'],1+R(78,2)*3|0,.8,1.7,.8);if(R(79,1)<.10)put(['wbusch4','wbusch5'],1,.7,1.3);
  return wu>.45}
}
