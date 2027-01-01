// Treibeis an der Eisküste (V14): Schollen schwimmen, drehen sich, schaukeln in den Wellen und tragen, wer darauf steht.
// Lage und Form haengen nur von Ort, Saat und Uhrzeit ab: zu mehreren sieht jeder dieselben. Festeis und Packeis stehen im Gelaende (kueste.js).
import {T,U,material} from './kern.js';import {WEIT,drinnen} from './modus.js';import {KUESTE} from './kueste.js';import {hz} from './land.js';import {EIS,RISS} from './eis.js';import {risse} from './eisrisse.js';import {see} from './see.js';
const V=T.Vector3,zf=(a,b)=>a+Math.random()*(b-a),kl=T.MathUtils.clamp,hyp=Math.hypot,PI2=Math.PI*2,sm=(a,b,x)=>{const t=kl((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const ZE=22,SICHT=430,NAH=70,DRIFT=2.1,EN=72,HOECHST=150,OBEN=.34;
let C=null,an=false,G=null,Z=new Map,L=[],ort=[1e9,0],steht=null,brT=0;
// ---------- Formen: sechs gebrochene Platten. RA: Abstand des Rands je Richtung (Halbmesser 1) ----------
const RA=Array.from({length:6},(_,f)=>{const n=7+f%4,E=[];for(let i=0;i<n;i++){const a=(i+.55*(hz(f,i,501)-.5))/n*PI2,r=.80+.20*hz(f,i,502);E.push([Math.sin(a)*r,Math.cos(a)*r,a])}
 const R=new Float32Array(EN+1);for(let k=0;k<EN;k++){const a=k/EN*PI2,s=Math.sin(a),c=Math.cos(a);let b=.6;for(let i=0;i<n;i++){const p=E[i],q=E[(i+1)%n],dx=q[0]-p[0],dz=q[1]-p[1],d=s*dz-c*dx;if(Math.abs(d)<1e-6)continue;const t=(p[0]*dz-p[1]*dx)/d,u=(p[0]*c-p[1]*s)/d;if(t>0&&u>=-.001&&u<=1.001)b=t}R[k]=b}
 // Bruchrand: lange Wellen, kleine Zacken und ein, zwei ausgebrochene Buchten
 const w=(k,m,s)=>{const u=k/EN*m,i=Math.floor(u),t=u-i,q=t*t*(3-2*t);return hz(f*9+i%m,s,505)*(1-q)+hz(f*9+(i+1)%m,s,505)*q-.5};
 for(let k=0;k<EN;k++){let b=1+.13*w(k,9,1)+.075*w(k,24,2)+.045*(hz(f*90+k,3,505)-.5);for(let j=0;j<2;j++){const m=hz(f,j,506)*EN,d=Math.abs(((k-m)%EN+EN*1.5)%EN-EN/2)/(2.2+3.4*hz(f,j,507));if(d<1)b-=(.05+.13*hz(f,j,508))*(1-d*d)}R[k]*=b}
 R[EN]=R[0];return R});
const rand=(f,a)=>{const u=((a/PI2)%1+1)%1*EN,i=u|0,t=u-i;return RA[f][i]*(1-t)+RA[f][i+1]*t};
// oben flach mit leichtem Buckel und aufgeworfenem Rand, darunter die blaue Kante, unter Wasser schmaler
function form(f,fein){const n=fein?EN:EN/3,st=EN/n,P=[],I=[],o=(k,q,y,j)=>{const a=k*st/EN*PI2,r=RA[f][k*st]*q,g=Math.max(0,Math.cos(a-f*1.7))**5+.6*Math.max(0,Math.cos(a-f*1.7-2.4))**9;/* auf einer Seite aufgeschoben */P.push(Math.sin(a)*r,y+j*(hz(f*50+k,q*100|0,503)-.5)+(q>.8&&q<.97?.13:q>.5?.045:0)*g*(.6+.8*hz(f*50+k,q*100|0,509)),Math.cos(a)*r)};
 const oben=fein?[[.35,.02,.05],[.68,.00,.05],[.90,.04,.06],[.965,.01,.05],[.995,-.07,.09]]:[[.6,.01,.03],[.985,.02,.03]];P.push(0,.03,0);for(const[q,y,j]of oben)for(let k=0;k<n;k++)o(k,q,y,j);
 for(let k=0;k<n;k++)I.push(0,1+k,1+(k+1)%n);for(let r=0;r<oben.length-1;r++)for(let k=0;k<n;k++){const a=1+r*n+k,b=1+r*n+(k+1)%n;I.push(a,a+n,b,b,a+n,b+n)}
 const g0=new T.BufferGeometry;g0.setAttribute('position',new T.Float32BufferAttribute(P,3));g0.setIndex(I);g0.computeVertexNormals();
 // Kante mit eigenen, harten Flaechen; nimmt den oberen Rand genau auf
 const l=(1+(oben.length-1)*n)*3,K=[],ring=k=>[P[l+(k%n)*3],P[l+(k%n)*3+1],P[l+(k%n)*3+2]],tief=(k,q,y)=>{const e=ring(k),z=.92+.16*hz(f*70+k%n,y*-100|0,504);return[e[0]*q*z,y,e[2]*q*z]},S=fein?[[1.01,-.20],[.95,-.62],[.70,-1.05]]:[[1,-.30],[.75,-1.05]];
 const vier=(a,b,c,d)=>K.push(...a,...c,...b,...b,...c,...d);for(let k=0;k<n;k++){let a=ring(k),b=ring(k+1);for(const[q,y]of S){const c=tief(k,q,y),d=tief(k+1,q,y);vier(a,b,c,d);a=c;b=d}}
 const g1=new T.BufferGeometry;g1.setAttribute('position',new T.Float32BufferAttribute(K,3));g1.computeVertexNormals();
 const g=new T.BufferGeometry,A=g0.attributes,B=g1.attributes,m=P.length/3,ind=[...I];for(let i=0;i<K.length/3;i++)ind.push(m+i);
 for(const k of['position','normal']){const q=new Float32Array(A[k].array.length+B[k].array.length);q.set(A[k].array);q.set(B[k].array,A[k].array.length);g.setAttribute(k,new T.BufferAttribute(q,3))}g.setIndex(ind);return g}
function netze(){if(G)return G;
 /* Das Muster im Eis haengt an der Scholle: Ort in ihrem eigenen Mass (vL), dazu ein fester Wert je Scholle (vS) aus ihrer Dicke. Aus der Lage genommen, sprang es, sobald sie schaukelte */const mat=material({name:'scholle',uniforms:{...RISS},v:`varying vec3 vP,vN;varying vec2 vL,vA;varying float vY,vS;void main(){mat4 m=modelMatrix*instanceMatrix;vec4 w=m*vec4(position,1.);vP=w.xyz;vY=position.y;vS=fract(length(instanceMatrix[1].xyz)*37.7);vL=position.xz*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz));vA=normalize(instanceMatrix[0].xz);mat3 n=mat3(m);vN=normalize(n*(normal/vec3(dot(n[0],n[0]),dot(n[1],n[1]),dot(n[2],n[2]))));gl_Position=projectionMatrix*viewMatrix*w;}`,
  f:`varying vec3 vP,vN;varying vec2 vL,vA;varying float vY,vS;${EIS()}void main(){if(uPass>.5){gl_FragColor=vec4(1.);return;}vec3 n=normalize(vN),V=cameraPosition-vP;float L=length(V);V/=L;float r,s;eV=V;eO=vP.xz;eA=normalize(vA);vec3 c=eisFarbe(vL+vS*61.,vP.y-uPegel,n,L,.03+uSchnee*.3,r,s);float y=vP.y-uPegel;c*=mix(.72,1.,smoothstep(.02,.16,y));r*=mix(.5,1.,smoothstep(.02,.14,y));float sh=schatten(vP,n);c=beleuchte(c,r,vec3(.03),n,V,vP,1.,sh);c=nebel(c,vP);gl_FragColor=vec4(c,SPIEGELT);}`});
 G={g:new T.Group,m:[0,1].map(l=>RA.map((_,f)=>{const m=new T.InstancedMesh(form(f,!l),mat,HOECHST);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;m.count=0;m.visible=false;m.name='schollen';m.layers.disableAll();m.layers.enable(0);if(!l)m.layers.enable(3);m.matrixAutoUpdate=false;return m}))};
 for(const l of G.m)G.g.add(...l);C.S.K.D.add(G.g);return G}
// Platten an Land, gekippt aufgestellt (kartenbau.js): L [{f,x,y,z,r,w,kipp}] in die Gruppe g
export function scholle(L,g,S){C??={S,W:S.W};/* in einer Runde ist dieser Teil nicht angemeldet */const G=netze(),m4=new T.Matrix4,q=new T.Quaternion,e=new T.Euler(0,0,0,'YXZ'),p=new V,s=new V;for(let f=0;f<6;f++){const N=L.filter(o=>o.f===f);if(!N.length)continue;const n=G.m[0][f],m=new T.InstancedMesh(n.geometry,n.material,N.length);m.geteilt=1;N.forEach((o,i)=>{e.set(o.kipp,o.w,.08);m.setMatrixAt(i,m4.compose(p.set(o.x,o.y,o.z),q.setFromEuler(e),s.set(o.r,o.r*.62,o.r)))});m.name='schollen';m.layers.mask=n.layers.mask;m.layers.enable(1);m.frustumCulled=false;g.add(m)}}
// ---------- Wo Schollen liegen ----------
const land=()=>C.W.land,dichte=(x,z,d)=>{const E=land().ku,w=E.breite(x,z);return(.20+.34*sm(330,690,d)+.30*sm(70,8,d-Math.max(0,w)))*(1-.75*E.offen(x)*sm(420,120,d))};
function zelle(i,j){const k=(i+32768)*65536+j;let e=Z.get(k);if(e)return e;if(Z.size>6000)Z.clear();Z.set(k,e=[]);
 const x=(i+.5)*ZE,z=(j+.5)*ZE;if(z<KUESTE.ab)return e;const E=land().ku,d=E.abstand(x,z);if(d<14||d>1500)return e;const D=dichte(x,z,d);
 const neu=(X,Z_,r,q)=>{const H=land().hoehe;for(let a=0;a<6;a++)if(land().hoehe(X+Math.sin(a*1.05)*(r+DRIFT+.8),Z_+Math.cos(a*1.05)*(r+DRIFT+.8))>-.75)return;if(land().hoehe(X,Z_)>-1)return;
  e.push({id:k*8+q,x0:X,z0:Z_,r,f:hz(i,j*8+q,511)*6|0,a0:hz(i,j*8+q,512)*PI2,p:hz(i,j*8+q,513)*PI2,q:hz(i,j*8+q,514)*PI2,w:.9+.8*hz(i,j*8+q,515),x:X,z:Z_,y:0,a:0,nx:0,nz:0,ox:0,oz:0,vx:0,vz:0,last:0,d:0})};
 if(hz(i,j,516)<D){const r=2.6+4.6*Math.pow(hz(i,j,517),1.7),s=Math.max(0,ZE/2-r-DRIFT);neu(x+(hz(i,j,518)-.5)*2*s,z+(hz(i,j,519)-.5)*2*s,r,0)}
 else for(let q=0;q<4;q++)if(hz(i,j*4+q,520)<D*.95){const r=.9+1.5*hz(i,j*4+q,521);neu(x+(q&1?1:-1)*(ZE/4+(hz(i,j*4+q,522)-.5)*2),z+(q&2?1:-1)*(ZE/4+(hz(i,j*4+q,523)-.5)*2),r,q+1)}
 return e}
// Umkreis neu sammeln, wenn man ein Stueck weiter ist
function sammle(c){ort=[c.x,c.z];const R=Math.ceil(SICHT/ZE),ci=Math.floor(c.x/ZE),cj=Math.floor(c.z/ZE);L=[];for(let j=cj-R;j<=cj+R;j++)for(let i=ci-R;i<=ci+R;i++)if(hyp((i+.5)*ZE-c.x,(j+.5)*ZE-c.z)<SICHT)for(const e of zelle(i,j))L.push(e)}
// Ort und Drehung zur Spielzeit t (Stunden). Ein Umlauf dauert rund eine Spielstunde
function lage(e,t){const w=e.w*5.2;e.x=e.x0+DRIFT*(.7*Math.sin(t*w+e.p)+.3*Math.sin(t*w*2.3+e.q))+e.ox;e.z=e.z0+DRIFT*(.7*Math.cos(t*w*.83+e.q)+.3*Math.sin(t*w*1.9+e.p))+e.oz;e.a=e.a0+.35*Math.sin(t*w*.61+e.p)}
// ---------- je Bild ----------
const M4=new T.Matrix4,_n=new T.Vector3,_q=new T.Quaternion,_y=new T.Quaternion,_s=new T.Vector3,_p=new T.Vector3,AUF=new T.Vector3(0,1,0);
function bild(dt){
 const S=C.S,W=C.W,c=S.K.C.position,da=WEIT&&an&&!S.K.innen&&c.z>KUESTE.ab+500&&W.meer(c.x,c.z)>-SICHT;
 if(!da){if(G?.g.visible){G.g.visible=false;L=[];ort=[1e9,0]}steht=null;return}
 netze();G.g.visible=true;if(hyp(c.x-ort[0],c.z-ort[1])>ZE)sammle(c);
 /* im Boot fragt niemand mehr nach dem Boden */if(S.J.reitet)steht=null;
 const t=S.Uhr.zeit,Q=W.pegel||0,N=[new Array(6).fill(0),new Array(6).fill(0)],J=S.J;
 for(const e of L){const x=e.x,z=e.z,a=e.a;
  // angestossen: rutscht weg und kehrt langsam zurueck
  if(e.vx||e.vz||e.ox||e.oz){e.ox+=e.vx*dt;e.oz+=e.vz*dt;const k=Math.exp(-dt*.8);e.vx=e.vx*k-e.ox*dt*.05;e.vz=e.vz*k-e.oz*dt*.05;const o=hyp(e.ox,e.oz);if(o>6){e.ox*=6/o;e.oz*=6/o}if(o<.02&&hyp(e.vx,e.vz)<.01)e.ox=e.oz=e.vx=e.vz=0}
  lage(e,t);const d=e.d=hyp(e.x-c.x,e.z-c.z);
  if(d<170){// auf den Wellen: grosse Schollen mitteln sie weg
   const k=Math.min(.75,1.6/e.r),h=W.welle(e.x,e.z),r=e.r*.6,gx=(W.welle(e.x+r,e.z)-W.welle(e.x-r,e.z))/(2*r),gz=(W.welle(e.x,e.z+r)-W.welle(e.x,e.z-r))/(2*r),q=1-Math.exp(-dt*3);
   e.last+=((steht===e?1:0)-e.last)*(1-Math.exp(-dt*2.5));let lx=0,lz=0;if(e.last>.01){const u=kl((J.p.x-e.x)/e.r,-1,1),v=kl((J.p.z-e.z)/e.r,-1,1),m=e.last*Math.min(.16,.34/(e.r*e.r));lx=-u*m;lz=-v*m}
   e.y+=(Q+h*k-e.last*Math.min(.12,.20/(e.r*e.r))-e.y)*q;e.nx+=(gx*k+lx*-1-e.nx)*q;e.nz+=(gz*k+lz*-1-e.nz)*q}else{e.y=Q;e.nx=e.nz=0}
  // wer darauf steht, faehrt mit
  if(steht===e&&J.boden&&!J.reitet){const s=Math.sin(e.a-a),k=Math.cos(e.a-a),u=J.p.x-x,v=J.p.z-z;if(Math.abs(e.x-x)+Math.abs(e.z-z)<1.5){J.p.x=e.x+u*k+v*s;J.p.z=e.z-u*s+v*k;J.yaw+=e.a-a}}
  const g=d<NAH?0:1,m=G.m[g][e.f],i=N[g][e.f];if(i>=HOECHST)continue;const klein=sm(SICHT,SICHT-60,d);if(klein<.02)continue;N[g][e.f]++;
  _q.setFromUnitVectors(AUF,_n.set(-e.nx,1,-e.nz).normalize()).multiply(_y.setFromAxisAngle(AUF,e.a));M4.compose(_p.set(e.x,e.y+OBEN*dick(e)-(1-klein)*.6,e.z),_q,_s.set(e.r*klein,dick(e),e.r*klein));M4.toArray(m.instanceMatrix.array,i*16)}
 risse.schritt(dt,S,W,API,brich);
 for(const g of S.Ge?.L||[])if(g.eis5)trifft(g);
 for(const g of[0,1])for(let f=0;f<6;f++){const m=G.m[g][f],n=N[g][f];m.count=n;m.visible=n>0;if(n){m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,n*16);m.instanceMatrix.needsUpdate=true}}}
const dick=e=>.72+.06*e.r;
// Duenne Scholle bricht (eisrisse.js): drei Stuecke treiben auseinander, keines traegt noch jemanden
function brich(e){const k=Math.floor(e.id/8),A=Z.get(k),S=C.S,Q=C.W.pegel||0;const neu=[0,1,2].map(i=>{const w=e.a+i*2.094+hz(e.id%9973,i,617)*.8,d=e.r*.52;return{...e,id:e.id+.1*(i+1),teil:1,muede:0,r:e.r*(.46+.10*hz(e.id%9973,i,618)),f:(e.f+1+i)%6,ox:e.ox+Math.sin(w)*d,oz:e.oz+Math.cos(w)*d,vx:Math.sin(w)*.55,vz:Math.cos(w)*.55,last:.8,nx:Math.sin(w)*.5,nz:Math.cos(w)*.5,p:e.p,q:e.q,a0:e.a0+hz(e.id%9973,i,619)*2}});
 for(const M of[A,L]){const i=M?M.indexOf(e):-1;if(i>=0)M.splice(i,1,...neu)}for(const g of S.Ge?.L||[])if(g.eis5===e){g.eis5=neu[0];g.eisO=null}
 if(steht===e){steht=null;C.J.boden=false}for(let i=0;i<5;i++){const a=i*1.26;S.P.spritzer(e.x+Math.sin(a)*e.r*.4,Q+.05,e.z+Math.cos(a)*e.r*.4,.9)}S.ton.spiel('platsch',1.1,new V(e.x,Q,e.z),1)}
// Pfeil oder Speer steckt im Eis und faehrt mit der Scholle (jaeger.js setzt eis5)
function trifft(g){const e=g.eis5,m=g.m;if(!g.eisO){g.eisO={u:m.position.x-e.x,v:m.position.z-e.z,y:m.position.y-e.y,a:e.a,da:0};return}
 const o=g.eisO,w=e.a-o.a,s=Math.sin(w),k=Math.cos(w);m.position.set(e.x+o.u*k+o.v*s,e.y+o.y,e.z-o.u*s+o.v*k);g.p.copy(m.position);if(!(g.zit>0)){m.rotateOnWorldAxis(AUF,w-o.da);o.da=w}}
// Oberkante an einem Ort: Neigung eingerechnet; null: hier ist keine Scholle. rd: Rand, der noch mitzaehlt
function auf(x,z,rd=.12){for(const e of L){if(e.teil)continue;const u=x-e.x,v=z-e.z;if(Math.abs(u)>e.r+rd||Math.abs(v)>e.r+rd)continue;const d=hyp(u,v);if(d<rand(e.f,Math.atan2(u,v)-e.a)*e.r+rd)return{e,y:e.y+OBEN*dick(e)+e.nx*u+e.nz*v,innen:e.r-d}}return null}
export const API={auf,L:()=>L,OBEN,
 // Boote stossen an: ruft f(x, z, Halbmesser) fuer Schollen um einen Ort; der Rueckstoss kommt ueber stoss
 nah(x,z,r,f){for(const e of L){const u=x-e.x,v=z-e.z,d=hyp(u,v);if(d>e.r+r+.2)continue;f(e.x,e.z,rand(e.f,Math.atan2(u,v)-e.a)*e.r*.97,e)}},
 stoss(e,nx,nz,k){const m=k*Math.min(1,3/(e.r*e.r));e.vx-=nx*m;e.vz-=nz*m},
 // naechste Scholle, auf die ein Schwimmer klettern kann
 rand(p,weit){let b=null,bd=weit;for(const e of L){const u=p.x-e.x,v=p.z-e.z,d=hyp(u,v)-rand(e.f,Math.atan2(u,v)-e.a)*e.r;if(e.r>1.05&&d<bd){bd=d;b=e}}return b},
 steht:()=>steht,
 // durchs kalte Meer gerollt (boot.js)
 nass(k){const p=C.J.p;if(C.W.meer(p.x,p.z)>-12)kalt=Math.min(.95,kalt+k)}};
// Fusshoehe des Spielers (jaeger.js podest): auf der Scholle, solange er nicht darunter taucht
function podest(p,h){const q=L.length?auf(p.x,p.z):null;if(q&&p.y>q.y-.55&&q.y>h){steht=q.e;return q.y}steht=null;return h}
// aus dem Wasser auf Scholle oder Festeis
function hoch(x,z,y){const J=C.J;J.schw=0;J.unter=false;J.zugP=0;J.K.look.tropfen=1;J.ton?.unterWasser?.(false);J.vers=J.p.y-y;J.p.set(x,y,z);J.v.set(0,0,0);J.boden=true;J.zeig();C.S.ton.spiel('platsch_klein',.7,J.p,.9);C.S.P.spritzer(x,(C.W.pegel||0)+.05,z,.7);J.kraft=Math.max(0,J.kraft-12)}
 // ---------- Eiskaltes Wasser ----------
// kalt 0..1: nach gut 25 s im Meer sinkt die Kraft, nach gut 40 s tut es weh. An Land waermt man sich wieder auf, am Feuer schneller
let kalt=0,kT=0,eT=9;
function kaelte(dt){const J=C.J,S=C.S,p=J.p,drin=an&&J.schw&&J.leben>0&&C.W.meer(p.x,p.z)>-12;
 if(!drin){if(kalt>0){let feuer=0;for(const f of C.W.feuer||[])if(f.an!==false&&hyp(f.x-p.x,f.z-p.z)<6)feuer=1;kalt=Math.max(0,kalt-dt*(feuer?.10:.03))}return}
 kalt=Math.min(1,kalt+dt/42*(J.werte.schutz>0?Math.min(1.2,J.werte.schutz):1));
 if(kalt>.35)C.tipp('eis14',C.t('v14.eis.tipp'),{eilt:1});
 if(kalt>.62)J.kraft=Math.max(0,J.kraft-dt*22);
 if(kalt>=1&&(kT-=dt)<0){kT=1.8;C.meldung(C.t('v14.eis.kalt'),'boese');J.schaden(6,'kaelte')}}
export const schollen={name:'schollen',kalt5:()=>kalt,schritt(dt){if(C&&WEIT)kaelte(dt)},L:()=>L,lage5:lage,zelle5:zelle,
 bereit(ctx){C=ctx;if(!WEIT)return;C.W.schollen=API;C.S.eisWarnung=()=>C.tipp('eis20',C.t('v20.eis.tipp'),{eilt:1});const J=C.J,alt=J.podest;J.podest=(p,h)=>podest(p,alt?alt(p,h):h);
  // [E] im Wasser: an der Kante hochziehen
  C.W.eiskante=p=>{const e=API.rand(p,.95),t=()=>C.t('v14.eis.hoch');if(e){return{art:'eiskante',rang:22,text:t(),tu:()=>{const u=p.x-e.x,v=p.z-e.z,d=hyp(u,v)||1,r=rand(e.f,Math.atan2(u,v)-e.a)*e.r-.45;hoch(e.x+u/d*r,e.z+v/d*r,e.y+OBEN*dick(e))}}}
   if(C.W.meer(p.x,p.z)<-20)return null;for(const r of[.9,1.6,2.3])for(let i=0;i<10;i++){const a=J.yaw+(i&1?-1:1)*(i>>1)*.5,x=p.x-Math.sin(a)*r,z=p.z-Math.cos(a)*r,h=C.W.hw(x,z);if(h>.12&&h<1.3&&C.W.kueste(x,z)?.eis)return{art:'eiskante',rang:22,text:t(),tu:()=>hoch(x-Math.sin(a)*.5,z-Math.cos(a)*.5,C.W.hoehe(x-Math.sin(a)*.5,z-Math.cos(a)*.5))}}return null}},
 auf(){an=true;ort=[1e9,0]},ab(){an=false;C?.S.ton?.dauer?.('meer',0,null,.6);L=[];steht=null;if(G)G.g.visible=false},leere(){steht=null;kalt=0;risse.leere()},
 // Klang der Kueste: Brandung, und ab und zu arbeitet das Eis
 selten(){if(!C||!WEIT)return;const S=C.S,p=C.J.p,d=an&&!drinnen(p)?C.W.meer(p.x,p.z):-9999;S.ton.dauer('meer',d<-260?0:.62*Math.exp(Math.min(0,d)/85)*(d>60?.8:1),null,1.4);
  // bei Sturm bricht nah am Ufer eine einzelne Welle
  if(d>-55&&d<25&&see.stark>.72&&S.zeit>brT){brT=S.zeit+zf(3.5,8.5);const m=(x,z)=>C.W.meer(x,z),gx=(m(p.x+3,p.z)-m(p.x-3,p.z))/6,gz=(m(p.x,p.z+3)-m(p.x,p.z-3))/6,q=zf(-20,20);S.ton.spiel('welle_bricht',kl((see.stark-.5)*2,.4,1.1),{x:p.x-gx*(d-2)-gz*q,y:.3,z:p.z-gz*(d-2)+gx*q})}
  if(d>-90&&(eT-=.5)<0){eT=zf(13,40);const a=Math.random()*6.28,r=zf(14,55);S.ton.spiel(d>-5&&Math.random()<.45&&S.ton.hat('eis_singt')?'eis_singt':'eis_knarrt',zf(.35,.8),new V(p.x+Math.sin(a)*r,(C.W.pegel||0),p.z+Math.cos(a)*r),zf(.8,1.1))}},
 bild(dt){if(C&&WEIT)bild(dt)}};
