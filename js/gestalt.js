// Die eigene Gestalt (V8): Aussehen des Spielers, seine Figur in der Welt und der Blick ueber die Schulter. Teil am Verteiler (anschluss.js).
// Stand: v5.ich (Zahlen, siehe WAHL). Alles rein aeusserlich: Werte, Familie und Trefferflaechen bleiben davon unberuehrt.
//
// jaeger.js ruft am Ende von kamera(): J.sicht3(dt), beim Schuss, Wurf und Stoss: J.zielr(auge,weite) (Richtung zum Punkt unter dem Fadenkreuz oder null)
// spiel.js fragt im Hauptmenue gestalt.sicht() (Kamera vor der Figur, solange das Blatt offen ist) und in der Pause gestalt.pause(dt)
// Die Figur steht nicht in S.leute: Sippe, Krieger und Tiere sollen sie nicht mitzaehlen.
import {griff,haltung,Ruder,obenL} from './bootleute.js';import {T,Q,U} from './kern.js';import {drinnen} from './modus.js';import {kleide,ladeBilder,TOENE,clanFarben} from './aussehen.js';import {ruestSchmuck} from './schmuck.js';
import {BEWEGUNG,sehnenpunkt} from './kampf.js';import {haenge,loslassen} from './klettern.js';import {teil,schildForm,bolaForm,fackelForm} from './form.js';import {schildNetz} from './schildzust.js';import {HIEB} from './nahkampf.js';import {faerbe} from './tier.js';
import {reitersitz} from './reitersitz.js';import {tafel,TRACHTEN,VORSCHLAG,EIGEN,GRUND,trachtUnter} from './tracht.js';import {fallen} from './fallen.js';import {ichblatt} from './ichblatt.js';
const V=T.Vector3,PI=Math.PI,kl=T.MathUtils.clamp,mi=(a,b,t)=>a+(b-a)*t,ss=T.MathUtils.smoothstep,OBEN=new V(0,1,0);
const dw=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),weich=(dt,k)=>1-Math.exp(-dt*k);
let C=null,J=null,S=null;

// ---------- Aussehen ----------
export const WAHL={
 gross:[.93,.965,1,1.035,1.07],
 statur:[[-.009,-.006,1],[-.0045,-.003,1],[0,0,1],[.008,.008,1.012],[.016,.026,1.035]],
 gesicht:[1,2,3],
 haut:[[1.13,1.10,1.08],[1,.95,.91],TOENE[1],[.70,.59,.505],[.55,.435,.355]],
 auge:[null,[.055,.12,.23],[.05,.11,.045],[.16,.155,.145],[.20,.11,.03],[.03,.016,.008]],
 haar:[null,[.013,.012,.013],[.085,.046,.025],[.150,.044,.017],[.190,.120,.058],[.345,.230,.125],[.215,.200,.182]],// Zielfarben, siehe HAAR0
 laenge:{m:[1.70,1.60,-9],f:[1.56,1.47,-9]},
 bart:[null,1.585,1.56,-9],
 mal:[null,[3,0],[3,1],[3,2],[0,0],[1,0],[1,1]],
 malfarbe:[[.215,.040,.018],[.007,.0065,.0075],[.60,.56,.47],[.36,.21,.04]],
 narbe:[[0,0,0],[1,0,0],[0,1,0],[0,0,1]],
 kopf:[0,1],
 schnitt:[0,1],
 // Farben: vorn die alten Naturtoene je Teil, dahinter fuer alle dieselbe Tafel (tracht.js). Neue nur hinten anhaengen, gespeichert ist die Nummer
 tracht:TRACHTEN,
 weste:[[.30,.235,.19],[.46,.43,.40],[.42,.33,.22],[.36,.18,.115],[.11,.105,.12],[1.15,1.12,1.02],...tafel('weste')],
 leder:[[1,1,1],[.62,.60,.62],[1.12,.98,.78],[.86,.52,.39],[.25,.25,.29],[1.8,1.9,2.0],...tafel('leder')],
 hose:[null,...tafel('hose')],schuh:[null,...tafel('schuh')],
 pelz:[[1,1,1],[.46,.32,.22],[.27,.27,.31],[1.55,1.5,1.4],...tafel('pelz')],
 muster:[0,1,2,3,4,5],
 musterfarbe:[[.016,.015,.018],[.200,.050,.021],[.62,.58,.50],[.36,.21,.04],...tafel('musterfarbe')],
 kette:[null,'zaehne','krallen','muscheln','knochen'],
 schmuck:[null,'haengefeder','rabenfedern','krallenspange','muschelspange','kranz','strohhut']};
// Grundfarbe der Haare je Koerper (gemessen, linear, nach entf in tier.js): durch sie wird die Zielfarbe geteilt
const HAAR0={jaegerin:[.0424,.0230,.0144],heldin:[.0424,.0230,.0144],held:[.0299,.0161,.0103],jaeger:[.0356,.0202,.0134]};
const VORGABE={gestalt:0,gross:2,statur:2,gesicht:0,haut:1,auge:0,haar:0,laenge:2,bart:3,mal:0,malfarbe:0,narbe:0,kopf:0,schnitt:1,weste:0,leder:0,pelz:0,muster:0,musterfarbe:1,kette:1,schmuck:0,tracht:0,hose:0,schuh:0};
// Vorschlag einer Tracht als Nummern der Wahl; ohne Eintrag gilt die Vorgabe
export const TAFEL_AB={weste:6,leder:6,hose:1,schuh:1,pelz:4,musterfarbe:4},KLEID=['schnitt','weste','leder','hose','schuh','pelz','muster','musterfarbe','kopf','schmuck'];
const vorschlag=(i,k)=>{const x=VORSCHLAG[TRACHTEN[i]]?.[k];return x==null?VORGABE[k]:k in TAFEL_AB?x+TAFEL_AB[k]:k==='schmuck'?WAHL.schmuck.indexOf(x):x};
// Tracht wechseln: was noch dem Vorschlag der alten entspricht, folgt der neuen; eigene Farben bleiben
export function wechsle(a,i){for(const k of KLEID)if(a[k]===vorschlag(a.tracht,k))a[k]=vorschlag(i,k);a.tracht=i;return a}
// Farben fuer den ganzen Clan: nur die Nummern, damit sie im gemeinsamen Stand Platz haben
export const clanWahl=a=>({weste:a.weste,leder:a.leder,hose:a.hose,schuh:a.schuh,pelz:a.pelz,muster:a.muster,musterfarbe:a.musterfarbe});
const clanBild=w=>{if(!w)return null;const f=(k,n)=>WAHL[k][w[k]>=0&&w[k]<WAHL[k].length?w[k]|0:VORGABE[k]];return{weste:f('weste'),leder:f('leder'),hose:f('hose'),schuh:f('schuh'),pelz:f('pelz'),mus:f('muster'),musF:f('musterfarbe')}};
export const anzahl=k=>k==='gestalt'?2:k==='laenge'?3:WAHL[k].length;
// Stand des Spielers, mit der Vorgabe gefuellt. Ohne eigene Wahl richtet sich die Gestalt nach der Person im Clan
export function ich(){const v=C.v5(),e=v.ich||{},a={...VORGABE,gestalt:v.leute?.du?.w==='m'?1:0,...e};for(const k in a){const n=anzahl(k);if(!(a[k]>=0&&a[k]<n))a[k]=VORGABE[k]??0;a[k]|=0}return a}
export function bildIch(a){
 const m=a.gestalt===1,[d,ta,br]=WAHL.statur[a.statur],g=m?'mann':'frau',tr=TRACHTEN[a.tracht],eigen=EIGEN[tr]||[],K=eigen.includes('kette')?null:WAHL.kette[a.kette],Z=eigen.includes('schmuck')?null:WAHL.schmuck[a.schmuck],sicht=k=>WAHL[k][a[k]].map((x,i)=>Math.min(.75,x*GRUND[k][i])),au=WAHL.auge[a.auge],ha=WAHL.haar[a.haar],mo=m?a.kopf?'jaeger':'held':a.kopf?'heldin':'jaegerin',ba=m?WAHL.bart[a.bart]:-9;
 return{modell:mo,gr:WAHL.gross[a.gross],kopf:1,bein:1,breit:br,haut:g+WAHL.gesicht[a.gesicht],
  ton:WAHL.haut[a.haut],haar:[...(ha?ha.map((x,i)=>x/HAAR0[mo][i]):[1,1,1]),-.3],leder:WAHL.leder[a.leder],weste:[...WAHL.weste[a.weste],tr==='winter'||tr==='eis'?1:tr==='sommer'?0:a.schnitt],hose:WAHL.hose[a.hose],schuh:WAHL.schuh[a.schuh],tracht:a.tracht,trachtTon:{weste:sicht('weste'),leder:sicht('leder'),pelz:sicht('pelz'),musterfarbe:sicht('musterfarbe')},pelz:WAHL.pelz[a.pelz],mus:a.muster,musF:WAHL.musterfarbe[a.musterfarbe],
  mal:WAHL.mal[a.mal],malF:WAHL.malfarbe[a.malfarbe],kraft:1,bart:ba!==null,kette:K==='zaehne',schmuck:[K&&K!=='zaehne'?K:null,Z].filter(Boolean),
  dick:[d,ta],auge:au&&[...au,1],schnitt:[WAHL.laenge[m?'m':'f'][a.laenge],ba??-9],narbe:WAHL.narbe[a.narbe]}}

// ---------- Haltungen ----------
// wie in kampf.js: R, L Hand, w Richtung der Waffe, v Verschiebung, b Brust, l Lende, h Becken, k Kopf, s Hocke, f Fuesse, g Gewicht nach vorn
const WACH={R:[-.24,1.02,.24],L:[.16,1.12,.40],w:[.10,.30,1],v:0,b:[.10,-.12,0],l:[.04,-.05,0],h:[0,-.14,0],k:[0,.22,0],s:.16,f:[.17,-.17],g:0};
const WACHK={...WACH,R:[-.30,1.12,.26],L:[.28,1.06,.24],w:[-.05,.90,.45]};
// Rueckhand: von der linken Schulter nach rechts unten
const LINKS=[[0,{}],
 [.30,{R:[.15,1.46,.24],L:[.34,1.00,.04],w:[.62,.66,-.42],b:[.04,.56,0],l:[0,.20,0],h:[0,.16,0],k:[0,-.62,0],s:.14,f:[.28,-.24],g:-.04}],
 [.46,{R:[-.08,1.30,.58],L:[.34,1.02,.0],w:[.15,.10,1],b:[.18,.02,0],l:[.08,0,0],h:[.02,0,0],k:[-.12,-.02,0],s:.24,f:[.36,-.24],g:.12}],
 [.60,{R:[-.44,1.02,.34],L:[.30,1.06,.10],w:[-.78,-.36,.50],b:[.26,-.46,-.04],l:[.12,-.16,0],h:[.04,-.12,0],k:[-.18,.50,0],s:.30,f:[.36,-.24],g:.14}],
 [1.05,{}]];
const LEER3=[0,0,0],TEILE3=['R','L','w','b','l','h','k'];
function an(F,z,R){let i=0;while(i<F.length-2&&z>=F[i+1][0])i++;const[a,A]=F[i],[b,B]=F[i+1],u=ss(z,a,b),o={};
 for(const k of TEILE3){const p=A[k]??R[k],q=B[k]??R[k];o[k]=[mi(p[0],q[0],u),mi(p[1],q[1],u),mi(p[2],q[2],u)]}
 const f=A.f??R.f,h=B.f??R.f;o.f=[mi(f[0],h[0],u),mi(f[1],h[1],u)];for(const k of['v','s','g'])o[k]=mi(A[k]??R[k],B[k]??R[k],u);return o}
function misch(A,B,u){if(u<=0)return A;if(u>=1)return B;const o={};for(const k of TEILE3)o[k]=A[k].map((x,i)=>mi(x,B[k][i],u));o.f=A.f.map((x,i)=>mi(x,B.f[i],u));for(const k of['v','s','g'])o[k]=mi(A[k],B[k],u);return o}
// beide Knie am Boden, wie in kampf.js
const KNIET={hAL:[-.12,0,0],hBL:[1.62,0,0],hCL:[.75,0,0],hAR:[-.12,0,0],hBR:[1.62,0,0],hCR:[.75,0,0]};
const ELB=new V(-.75,.16,-.62),BOGEN=1.02;
const _a=new V,_b=new V,_c=new V,_d=new V,_e=new V,_h=new V,_bt=new V,_m=new T.Matrix4,_q=new T.Quaternion,_p=new T.Quaternion;

export const gestalt={name:'gestalt',
 t:null,w:0,f:1,zi:0,vorschau:null,
 bereit(ctx){
  C=ctx;J=C.J;S=C.S;ichblatt.bereit(ctx,this);
  J.foto=foto;J.sicht3=dt=>this.kamera(dt);J.zielr=(o,weit)=>this.zielr(o,weit);
  this.dinge();
  this.haende()},
 dinge(){
  this.hd={L:new V(.3,.95,.1),R:new V(-.3,.95,.1)};this.ri=new V(0,.3,1);this.fk=new V;this.jp=new V;this.pos=new V;
  this.sch=teil(schildForm(),S.mat,0,1,3);this.sch.visible=false;
  this.bola=[bolaForm(1),bolaForm(0)].map(f=>{const m=teil(f,S.mat,0,1,3);m.visible=false;return m});
  this.fak=teil(fackelForm(),S.mat,0,1,3);this.fak.visible=false;
  S.K.S.add(this.sch,this.fak,...this.bola)},
 // Blick ueber die Schulter gewuenscht?
 get schulter(){return!!C.ein.schulter},
 schalte(an=!C.ein.schulter){C.ein.schulter=an;C.sichere?.()},
 tasten:{KeyO(an){if(an&&C.zustand()==='jagd'){gestalt.schalte();S.ton.spiel('klick',.4)}}},
 blatt:{aussehen(el){return ichblatt.zeichne(el)},foto(el){foto.blatt(el);return C.t('v12.foto.titel')}},
 klick:b=>b.dataset.foto?foto.klick(b):ichblatt.klick(b),

 // ---------- Figur ----------
 fort(){const t=this.t;if(!t)return;this.t=null;t.weg();this.ohneDing()},
 ohneDing(){for(const m of[this.sch,this.fak,...this.bola])m.visible=false},
 auf(){this.haende();this.clan()},
 leere(){this.fort()},
 ab(){this.fort()},
 neu(a=ich()){if(S)S.eigeneTracht??=()=>TRACHTEN[ich().tracht];
  const b=bildIch(a),t=S.mensch(J.p.x,J.p.z,J.yaw+PI,null,b.modell,{gr:b.gr});S.leute.splice(S.leute.indexOf(t),1);
  kleide(t,b,S);t.hand={L:null,R:null};t.posenTempo=16;t.handT=14;t.v=0;t.hocke=0;this.ruest(t);return t},
 baue(){this.fort();const t=this.t=this.neu();this.wurf_=0;t.lagen=null;this.lage=-1;return t},
 // was die Ruestung hergibt: Brustplatte und Kappe
 ruest(t,r=C.v5().ruest?.an||{}){const f=s=>s==='fell'?'leder':s||null;ruestSchmuck(t,{brust:f(r.rumpf),kopf:t.bild.modell==='jaeger'||t.bild.modell==='heldin'?null:f(r.kopf)},S.mat);trachtUnter(t,{brust:r.rumpf,kopf:t.bild.modell==='jaeger'||t.bild.modell==='heldin'?null:r.kopf});t.ruestT=(r.rumpf||'')+(r.kopf||'')},
 // nach einer neuen Wahl im Blatt
 frisch(){this.haende();this.fort();/* die Figur in der Welt entsteht beim naechsten Bild neu */if(this.vorschau){const y=this.vorschau.dreh;this.vorschau.t.weg();this.vorschau.t=this.neu();this.vorschau.dreh=y}},
 // Clanfarben (V13): stehen im gemeinsamen Stand, also traegt sie der Clan auch bei den Mitspielern
 clan(){const w=C.v5().clanfarbe||null,s=JSON.stringify(w);if(this.clanS===s)return;this.clanS=s;clanFarben(S,clanBild(w))},
 selten(){this.clan()},
 // Haut, Leder und Pelz der Haende in der Ich-Ansicht
 haende(){const a=ich();faerbe({ton:WAHL.haut[a.haut],leder:/winter|wueste|eis/.test(TRACHTEN[a.tracht])?WAHL.weste[a.weste].map((x,i)=>x*(TRACHTEN[a.tracht]==='winter'?.62:.8)/GRUND.leder[i]):WAHL.leder[a.leder],pelz:WAHL.pelz[a.pelz]})},

 // ---------- Kamera ----------
 // darf jetzt ueber die Schulter geschaut werden? Im Wasser, im Gespraech und bei Handarbeit nicht
 darf(){return!J.schw&&!C.Lb.rede&&!(J.schneid>0)&&!fallen.tun&&!J.handAn&&(C.jagd()?true:false)},
 kamera(dt){
  if(J.geist){this.w=0;J.wurzel.visible=false;return}
  const will=this.schulter&&this.darf()?1:0;this.w=kl(this.w+(will?dt:-dt)/.30,0,1);
  const w=ss(this.w,0,1),K=C.K.C;if(w<=0){J.wurzel.visible=true;this.f=.3;return}
  const reit=!!J.reitet,gross=reit&&J.reitet.h?.art==='mammut'?1:0,zi=this.zi+=((J.ziel||J.zoom?1:0)-this.zi)*weich(dt,8),d=_d.set(0,0,-1).applyQuaternion(K.quaternion),r=_b.set(Math.cos(J.yaw),0,-Math.sin(J.yaw));
  const o=J.auge(_a);o.y+=.06-J.hub*.7;
  const ziel=_c.copy(o).addScaledVector(r,reit?mi(.30,.50,zi)+gross*.35:mi(.52,.46+.22*kl(J.pit,0,.8),zi)).addScaledVector(d,-(reit?mi(4.3,2.3,zi)+gross*mi(2.9,1.6,zi):mi(2.45,1.45+.35*kl(J.pit,0,.8),zi)));ziel.y+=reit?mi(.55,.25,zi)+gross*.35:mi(.16,.10,zi);
  const f=this.freiBis(o,ziel);this.f=f<this.f?Math.max(f,this.f-dt*14):this.f+(f-this.f)*weich(dt,4);if(this.f>f+.12)this.f=f+.12;
  _e.copy(o).lerp(ziel,this.f);_e.y=Math.max(_e.y,C.W.hoehe(_e.x,_e.z)+.26);
  K.position.lerp(_e,w);K.rotation.z*=1-w;K.updateMatrixWorld();
  this.nah=K.position.distanceTo(o)<.62;
  const hand=w<.5;J.wurzel.visible=hand;
  if(hand)J.wurzel.matrix.copy(K.matrixWorld);
  else if(J.gF.visible){// Licht und Flamme der Fackel haengen an J.gF: es rueckt dorthin, wo die Figur sie haelt
   _h.set(0,.37,0).applyEuler(J.gF.rotation).add(J.gF.position);J.wurzel.matrix.makeTranslation(this.fk.x+J.p.x-this.jp.x-_h.x,this.fk.y+J.p.y-this.jp.y-_h.y,this.fk.z+J.p.z-this.jp.z-_h.z)}
  J.wurzel.matrixWorldNeedsUpdate=true},
 // Anteil des Wegs vom Kopf zur Kamera, der frei von Boden, Staemmen, Felsen und Zelten ist
 freiBis(a,b){
  const W=C.W,dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l2=dx*dx+dz*dz+1e-6;let f=1;
  const Rm=drinnen(J.p)&&W.raumAn(J.p.x,J.p.z);if(Rm){const R=Rm;for(let i=1;i<=16;i++){const u=i/16;if(R.fels(a.x+dx*u-R.mx,a.y+dy*u-R.my,a.z+dz*u-R.mz)>-.24)return(i-1)/16}return 1}
  for(let i=1;i<=8;i++){const u=i/8;if(a.y+dy*u<W.hoehe(a.x+dx*u,a.z+dz*u)+.24){f=Math.max(0,(i-1)/8);break}}
  const rund=(x,z,r,hoch)=>{const u=kl(((x-a.x)*dx+(z-a.z)*dz)/l2,0,1),e=Math.hypot(a.x+dx*u-x,a.z+dz*u-z);if(e<r&&a.y+dy*u<hoch){const l=Math.sqrt(l2),v=u-Math.sqrt(Math.max(0,r*r-e*e))/l;f=Math.min(f,Math.max(0,v))}};
  const mx=(a.x+b.x)/2,mz=(a.z+b.z)/2,R=Math.sqrt(l2)/2+1;
  W.stamm(mx,mz,R,(x,z,r)=>rund(x,z,r+.16,1e9));
  W.felsNah(mx,mz,R+3,q=>{if(q.r>.55)rund(q.x,q.z,q.r*.85+.2,W.hoehe(q.x,q.z)+q.r*.95)});
  for(const q of W.sperren||[])if(q[2]>.9)rund(q[0],q[1],q[2]+.1,W.hoehe(q[0],q[1])+2.4);
  return f},
 // Richtung vom Auge zu dem Punkt, auf dem das Fadenkreuz liegt. null: Ich-Ansicht, dort stimmt J.richtung()
 zielr(o,weit=130){
  if(this.w<.5||J.schw)return null;
  const W=C.W,K=C.K.C.position,d=J.richtung(new V),v=Math.max(.5,_a.subVectors(o,K).dot(d)+.35),a=K.clone().addScaledVector(d,v),b=a.clone().addScaledVector(d,weit);let u=1;
  for(const w of[...S.tiere,...S.kaempfer]){if(w.tot||w.partei==='clan'||!w.T)continue;const t=w.T.treffer(a,b);if(t&&t.t<u)u=t.t}
  const n=Math.ceil(weit/1.5);for(let i=1;i<=n;i++){const q=i/n;if(q>=u)break;const x=mi(a.x,b.x,q),y=mi(a.y,b.y,q),z=mi(a.z,b.z,q);if(y<W.hoehe(x,z)){u=q;break}
   if(i%2){let s=0;W.stamm(x,z,2,(X,Z,r)=>{if(Math.hypot(X-x,Z-z)<r+.9){const l2=(b.x-a.x)**2+(b.z-a.z)**2,k=((X-a.x)*(b.x-a.x)+(Z-a.z)*(b.z-a.z))/l2;if(Math.hypot(a.x+(b.x-a.x)*k-X,a.z+(b.z-a.z)*k-Z)<r)s=k}});if(s>0&&s<u){u=s;break}}}
  const p=a.lerp(b,u);p.sub(o);const l=p.length();return l<.8?d:p.divideScalar(l)},

 // ---------- je Bild ----------
 bild(dt){
  if(foto.an&&C.zustand()!=='pause')foto.ende();if(this.vorschau&&C.zustand()==='jagd')this.schlussVorschau();
  const jagd=C.jagd(),an=!!jagd&&J.an&&!this.vorschau;
  if(!an){if(this.t&&!this.vorschau)this.fort();if(!jagd)J.wurzel.visible=true;return}
  const tot=C.zustand()==='tot';
  let t=this.t;if(!t||t.fall&&!tot)t=this.baue();
  if(J.schw){this.zeig(t,0);this.pos.copy(J.p);return}
  const da=J.geist?1:this.w>=.5&&!this.nah?1:this.w>=.5?0:2;
  if(tot&&this.w>=.5){if(!t.fall){S.Fi.falle(t,{v:Math.min(4,J.tempo)});this.ohneDing()}S.Fi.liege(dt,t);this.zeig(t,1);return}
  if(tot){this.zeig(t,0);return}
  const r=C.v5().ruest?.an||{};if((r.rumpf||'')+(r.kopf||'')!==t.ruestT){this.ruest(t);this.lage=-1}
  this.nimm(t);this.halte(dt,t);this.zeig(t,da)},
 // 0 unsichtbar, 1 ganz, 2 nur Schatten und Spiegelbild (Ich-Ansicht)
 zeig(t,was){
  const k=was*10+(t.w?1:0)+(t.schmuck?.length||0)*100;if(this.lage===k&&this.lageW===t.w)return;this.lage=k;this.lageW=t.w;
  const maske=o=>o.traverse(m=>{if(!m.isMesh)return;const l=m.userData.ich??=m.layers.mask;m.layers.mask=was===2?l&~1:l});
  t.g.visible=was>0;maske(t.g);if(t.w){t.w.visible=was>0;maske(t.w)}
  for(const m of[this.sch,this.fak,...this.bola])maske(m);if(!was)this.ohneDing()
  t.setzeLod(was===2?Math.min(2,t.lod.length-1):Q.leute?.[0]>2?0:1)},
 // die Waffe, die der Jaeger in der Hand hat
 nimm(t){
  let w=J.leer&&!J.sprosse||J.geist?null:J.waffe;if(w==='bola'||w==='fackel')w=null;if(w==='wurfholz'&&J.lade>.45)w=null;if(w==='speer'&&(!(J.mun.speer>0)||J.lade>.45&&!J.schw))w=null;
  if((t.wa||null)!==w){S.Fi.bewaffne(t,w);t.wq=null;t.wq0=0;this.lage=-1}},

 halte(dt,t){
  if(J.sprosse){this.klimmt(dt,t,J.sprosse);return}loslassen(t);
  const W=C.W,w=J.leer||J.geist?'leer':J.waffe,v=J.tempo,front=J.yaw+PI,n=J.pit,reit=J.reitet,H=this.hd,schild=C.S&&J.nah?.schild;
  let P=null,L=null,R=null,wr=null,vers=0,spann=0,dreh=0,s0=0,pol=null,lz=0,rasch=14,st=null;
  const bog=w==='bogen'?Math.max(ss(J.zug,0,.22),(J.hebA||0)*ss(J.heb||0,0,.82)):0;
  const fest=J.ziel||J.deckt||J.dk>.05||J.hieb||J.ausholen||J.stoss>0||J.wurf>.05||J.nach>0&&w!=='bogen'||bog>.02||J.gefecht&&J.nahw&&v<4.2;
  this.fe=fest?1:Math.max(0,(this.fe||0)-dt*2.2);const wach=fest||this.fe>0;
  // ---- Koerper drehen ----
  let gang=v,yaw=this.yaw??front;
  if(reit){yaw=reit.h.yaw;gang=0}
  else if(wach){
   const q=v>.35?dw(front,Math.atan2(J.v.x,J.v.z)):0,rueck=Math.abs(q)>PI/2+.1,e=rueck?dw(front,Math.atan2(-J.v.x,-J.v.z)):q;
   const z=front-BOGEN*bog+kl(e,-.75,.75)*(1-bog)*kl(v,0,1);yaw+=dw(yaw,z)*weich(dt,13);if(v>.35)gang=v*Math.cos(dw(yaw,Math.atan2(J.v.x,J.v.z)));if(Math.abs(gang)<v*.45)gang=v*.45*(gang<0?-1:1)}
  else if(v>.45){yaw+=kl(dw(yaw,Math.atan2(J.v.x,J.v.z))*weich(dt,11),-dt*11,dt*11)}
  else{const q=dw(yaw,front);if(Math.abs(q)>1.05)this.um=1;if(this.um){yaw+=kl(q*weich(dt,8),-dt*5,dt*5);gang=Math.min(.9,Math.abs(q)*1.2);if(Math.abs(q)<.12)this.um=0}}
  this.yaw=yaw;const del=dw(yaw,front),dl=kl(del,-1.35,1.35);// Oberkoerper zur Blickrichtung
  // ---- Haltung je Waffe ----
  const ph=t.ph*PI*2,lauf=ss(v,3.4,5.2),sw=Math.sin(ph)*Math.min(1,v);
  if(w==='bogen'){
   spann=J.zug;
   if(bog>.001){const r=_h.set(Math.sin(del),Math.sin(n)*1.02+.02,Math.cos(del)).normalize(),nz=sehnenpunkt(J.zug)[3];L=[mi(.24,.03+r.x*.60,bog),mi(.98,1.43+r.y*.60,bog),mi(.20,.02+r.z*.60,bog)];
    const k=ss(J.zug,0,.2)*(J.ziel?1:0),hq=J.heb>0&&!J.ziel?.72:.60-nz;R=[mi(-.22,.03+r.x*hq,Math.max(k,bog*.9)),mi(1.0,1.43+r.y*hq,Math.max(k,bog*.9)),mi(.2,.02+r.z*hq,Math.max(k,bog*.9))];
    wr=[mi(0,r.x,bog),mi(-.5,r.y,bog),mi(.8,r.z,bog)];pol={R:ELB};s0=.05;st={brust:[-.04*bog,.10*bog,0],lende:[0,.06*bog,0]};rasch=22;P=0}
   else{L=[.28+.02*lauf,.96+.10*lauf,.17+(.05+.09*lauf)*-sw];wr=[0,-.58,.81]}}
  else if(w==='speer'){
   if(wach){P=an([[0,{}],[1,{}]],0,WACH);if(J.wurf>0)P=misch(P,an(BEWEGUNG.wurf.folge,.42,WACH),ss(J.wurf,0,.6));
    if(J.nach>0)P=an(BEWEGUNG.wurf.folge,.58+(1-J.nach)*.3,WACH);
    if(J.stoss>0){const q=1-J.stoss;P=an(BEWEGUNG.stich.folge,q<.28?mi(.10,.38,q/.28):mi(.38,.95,(q-.28)/.72),WACH);rasch=30}
    P=misch(P,an(BEWEGUNG.block.folge,.16,WACH),J.dk||0)}
   else if(v<.3){R=[-.30,1.02,.26];wr=[.04,2.2,.9];vers=.10}
   else{R=[-.27-.02*lauf,.98+.08*lauf,.16+(.04+.08*lauf)*sw];wr=[.06,.20+.10*lauf+.35*J.hock,1];vers=.10}}
  else if(w==='keule'||w==='axt'||w==='dolch'){
   if(wach){P=an([[0,{}],[1,{}]],0,WACHK);if(J.holt>0)P=misch(P,an(BEWEGUNG.keule.folge,.30,WACHK),ss(J.holt,.12,.75));
    const z=J.hieb;if(z){const F=z.H===HIEB.links?LINKS:BEWEGUNG.keule.folge;P=an(F,z.t<z.H.wirkt?mi(.18,.46,z.t/z.H.wirkt):mi(.46,1.05,(z.t-z.H.wirkt)/(z.H.dauer-z.H.wirkt)),WACHK);rasch=34}
    if(J.dk>0)P=misch(P,schild?{...P,R:[-.32,1.30,.08],w:[-.12,.95,.10],b:[.10,.18,0],k:[0,-.12,0],s:.26,f:[.22,-.2]}:an(BEWEGUNG.block.folge,.16,WACHK),J.dk);
    if(schild)P={...P,L:[mi(.27,.10,J.dk),mi(1.12,1.30,J.dk),mi(.30,.42,J.dk)]}}
   else{R=[-.28,.92+.10*lauf,.12+(.05+.09*lauf)*sw];wr=[.02,.10+.35*lauf,1];if(schild)L=[.32,1.02+.06*lauf,.20-.06*sw]}}
  else if(w==='fackel'){
   const q=J.stoss>0?Math.sin((1-J.stoss)*PI):0;R=[mi(-.31,-.14,q),mi(1.20,1.24,q)+.02*sw,mi(.34,.66,q)];wr=[mi(-.06,.02,q),1,mi(.10,1.3,q)];if(q>0)rasch=26;
   if(J.dk>0){R=[mi(R[0],-.16,J.dk),mi(R[1],1.34,J.dk),mi(R[2],.44,J.dk)];wr=[mi(wr[0],.8,J.dk),mi(wr[1],.8,J.dk),mi(wr[2],.2,J.dk)]}}
  // Steinschleuder kreist ueber dem Kopf; Blasrohr mit beiden Haenden am Mund; Wurfholz wie eine Keule ausgeholt
  else if(w==='stein'){const a=ss(J.wurf,0,.3),q=J.nach,u=this.swU=(this.swU||0)+dt*(a>.05?8+15*J.wurf:0);R=[mi(-.30,-.20,a),mi(.96,1.90,a)-q*.45,mi(.14,.06,a)+q*.5];wr=a>.05&&!(q>0)?[Math.cos(u),.28,Math.sin(u)]:q>0?[0,.1,1]:[0,-1,.12];if(a>0||q>0)rasch=26}
  else if(w==='blas'){const a=Math.max(ss(J.wurf,0,.4),J.nach>.2?1:0),s=Math.sin(n),c=Math.cos(n);R=[mi(-.26,-.03,a),mi(1.0,1.52,a)+.16*s*a,mi(.22,.22*c,a)];L=[mi(.14,.03,a),mi(1.10,1.50,a)+.40*s*a,mi(.42,.44*c,a)];wr=[mi(.45,0,a),mi(.55,s,a),mi(.75,c,a)];if(a>0)rasch=18}
  else if(w==='wurfholz'){const a=ss(J.wurf,0,.6),q=J.nach;if(wach){P=an([[0,{}],[1,{}]],0,WACHK);if(a>0)P=misch(P,an(BEWEGUNG.keule.folge,.30,WACHK),a);if(q>0){P=an(BEWEGUNG.keule.folge,.46+(1-q)*.55,WACHK);rasch=34}}else{R=[-.28,.92+.10*lauf,.12+(.05+.09*lauf)*sw];wr=[.02,.10+.35*lauf,1]}}
  else if(w==='bola'){const a=ss(J.wurf,0,.35),q=J.nach;R=[mi(-.31,-.26,a),mi(.95,1.86,a)-q*.5,mi(.12,.06,a)+q*.55];if(q>0)rasch=26}
  // Leiter, Rammbock oder Schutzdach in den Haenden
  const tr=J.traegt;if(tr){P=an(BEWEGUNG[tr.h].folge,tr.z||0,WACH);rasch=tr.h==='ramme'?30:18}
  // Waffenwechsel: Griff an die Huefte
  if(J.wechsel>.05&&!P&&R){const q=J.wechsel;R=[mi(R[0],-.30,q),mi(R[1],.98,q),mi(R[2],-.12,q)]}
  // ---- anwenden ----
  let bsz=0;const pose={},hoch=(!J.boden&&!reit)?1:0;let hk=Math.max(s0,.74*J.hock,(J.lande||0)*.45,J.aus>0?.42:0);
  const nn=P?n:n*.8,cn=Math.cos(nn),sn=Math.sin(nn),cd=Math.cos(dl),sd=Math.sin(dl);
  // aus dem Raum der Blickrichtung in den der Figur: erst die Neigung um die Schulterhoehe, dann die Drehung zum Unterkoerper
  const um=(q,o,neig,punkt)=>{let x=q[0],y=q[1],z=q[2];if(neig){const y1=punkt?y-1.25:y;y=(punkt?1.25:0)+y1*cn+z*sn;z=z*cn-y1*sn}return o.set(x*cd+z*sd,y,z*cd-x*sd)};
  if(P){
   hk=Math.max(hk,P.s);R=P.R;L=P.L;wr=P.w;vers=P.v;
   pose.brust=[P.b[0]-nn*.35,P.b[1]+dl*.5,P.b[2]];pose.lende=[P.l[0]-nn*.2,P.l[1]+dl*.35,P.l[2]];pose.becken=[...P.h];pose.kopf=[P.k[0]-nn*.4,P.k[1]+dl*.15,P.k[2]];
   if(v<.4&&!reit&&!hoch){const f=t.fuss??={L:new V,R:new V};f.L.set(.13,0,P.f[0]);f.R.set(-.13,0,P.f[1]);t.vor=P.g}else{t.fuss=null;t.vor=0}}
  else{t.fuss=null;t.vor=0;if(st)Object.assign(pose,st);else if(wach||reit){pose.brust=[.03-nn*.25,dl*.5,0];pose.lende=[.03,dl*.35,0]}else if(v<.3)pose.brust=[.03,.08*Math.sin(J.t*.35),0]}
  if(hoch){const u=kl(J.v.y/5,-1,1);pose.hAL=[-.75-.15*u,0,0];pose.hBL=[1.15,0,0];pose.hAR=[-.10,0,0];pose.hBR=[.70+.2*u,0,0]}
  if(J.aus>0)pose.becken=[.05,0,-J.ausQ*.22*Math.sin(PI*kl(1-J.aus/.34,0,1))];
  // Der Geist fliegt als Rabe: Der Koerper kniet, die Haende auf den Schenkeln, der Kopf sinkt nach vorn
  if(J.geist){const at=.012*Math.sin(J.t*1.7);L=[.15,.66+at,.36];R=[-.15,.66+at,.36];wr=null;Object.assign(pose,KNIET,{brust:[.16+at,0,0],lende:[.12,0,0],becken:[.10,0,0],kopf:[.42,0,0]});hk=0}
  const bt=reit?.boot?reit:null;if(bt){const BA=bt.b.A,st=BA.sitz[0][2],ra=BA.ruder||(bt.stake?'stange':'paddel'),pd=!!J.rudert&&!bt.angel,z={},s=-bt.s;haltung(t,st,z,BA.sitzH,pd?bt.ph:.98,s,pd&&bt.rege>.2);for(const k in z)if(/^h/.test(k)||pd&&!P)pose[k]=z[k];hk=0;bsz=st==='steh'?0:BA.sitzH-.92;if(pd&&!P){const[o,u]=griff(ra,bt.ph,s,bsz,_h,_bt,bt.rege);const l=obenL(ra,s);L=l?[o.x,o.y,o.z]:[u.x,u.y,u.z];R=l?[u.x,u.y,u.z]:[o.x,o.y,o.z];rasch=26}else{for(const q of[L,R])if(q&&!pd)q[1]+=bsz}}else if(J.geist){t.sitzT=6;t.sitzH=.46}else t.sitzH=null;
  if(reit&&!bt&&reit.h.art==='mammut'){/* der Nacken ist breit: Knie weit auseinander, die Unterschenkel liegen seitlich am Fell */pose.hAL=[-1.01,0,.88];pose.hAR=[-1.01,0,-.88];pose.hBL=[.90,0,0];pose.hBR=[.90,0,0];pose.hCL=[-.10,0,0];pose.hCR=[-.10,0,0];hk=0;if(!L&&w!=='bogen')L=[.09,1.02,.38]}
  else if(reit&&!bt){pose.hAL=[-1.12,0,.46];pose.hAR=[-1.12,0,-.46];pose.hBL=[1.16,0,-.10];pose.hBR=[1.16,0,.10];pose.hCL=[-.18,0,0];pose.hCR=[-.18,0,0];hk=0;if(!L&&w!=='bogen')L=[.07,.98,.36]}
  const sitzt=reit&&!bt?reitersitz(t,reit.o||reit.h,dt,pose,P||w==='bogen'?null:L):0;if(!reit)t.rsitz=null;
  t.pose=pose;t.pol=pol;t.v+=(gang-t.v)*weich(dt,12);t.hocke+=(hk-t.hocke)*weich(dt,10);
  const sink=(t.hocke-(P?P.s:0))*.44,f=weich(dt,rasch),bogW=w==='bogen'&&bog>.001;
  for(const[k,q]of[['L',L],['R',R]]){const h=H[k];if(!q){t.hand[k]=null;continue}
   if(bogW||bt&&J.rudert)_c.set(...q);else um(q,_c,!!P,true);if(reit&&!bt&&k==='L'&&!P&&w!=='bogen')_c.set(...q);_c.y-=sink;
   if(!t.hand[k])h.copy(_c);else h.lerp(_c,f);t.hand[k]=h}
  if(wr){if(bogW)_c.set(...wr);else um(wr,_c,!!P,false);this.ri.lerp(_c.normalize(),weich(dt,rasch));t.richt.copy(this.ri).normalize()}
  t.vers=vers;t.spann=spann;
  t.o={blick:P?null:J.richtung(this._bl??=new V)};
  const p=t.g.position;if(bt){const[a,z]=bt.b.A.sitz[0];bt.b.ort(a,z,bt.b.A.deck,p)}else p.set(J.p.x,J.p.y+(reit?(1-t.g.scale.y)*.95-.02+sitzt:0),J.p.z);
  if(!reit&&!J.geist&&this.w<.5){p.x+=Math.sin(J.yaw)*.24;p.z+=Math.cos(J.yaw)*.24}// der Schatten faellt nicht auf die eigenen Haende
  if(bt)t.g.rotation.set(-bt.b.nick,yaw,bt.b.roll+(bt.b.dreh||0),'YXZ');else if(reit?.h.sitz5){/* auf dem Mammut neigt und dreht sich die Figur mit dem Brustkorb, um die Huefte */const q=reit.h.sitz5;t.g.quaternion.copy(q.q);p.addScaledVector(q.u,-.86);p.y+=.86}else if(t.rsitz){/* mit dem Pferd in die Kurve, um die Huefte gekippt */t.g.rotation.set(0,yaw,(t.rsitz.h.kipp||0)*.88,'YXZ');_c.set(0,1,0).applyQuaternion(t.g.quaternion);p.addScaledVector(_c,-.86);p.y+=.86}else t.g.rotation.set(0,yaw,0);
  t.animiere(dt,W,t.o);t.g.updateMatrixWorld(true);
  if(bt||this.ruder){const r=this.ruder??=new Ruder(S),z=bt&&J.rudert&&!bt.angel&&t.g.visible;r.zeige(z,bt?.b.A.ruder||(bt?.stake?'stange':'paddel'),bt?.sitzt?1:1.35);if(z){r.bild(t,-bt.s,yaw);const ich=(this.lage/10|0)%10===2;for(const m of[r.p,r.st,r.d]){const l=m.userData.ich??=m.layers.mask;m.layers.mask=ich?l&~1:l}}}
  if(t.w)S.Fi.halte(t,dt);
  const fa=this.fak;fa.visible=w==='fackel';
  if(fa.visible){t.punkt('vDR',fa.position,.55);fa.quaternion.setFromUnitVectors(OBEN,_c.copy(t.richt).applyAxisAngle(OBEN,yaw).normalize());this.fk.set(0,.37,0).applyQuaternion(fa.quaternion).add(fa.position)}
  else t.punkt('vDR',this.fk,.6);
  // Schild am linken Unterarm
  const sc=this.sch;sc.visible=!!schild;if(schild){const g=schildNetz(J.nah.schildZ??1,schild===true?'schild':schild);if(sc.geometry!==g)sc.geometry=g}
  if(sc.visible){t.punkt('vDL',sc.position,.3);sc.quaternion.setFromEuler(_eu.set(mi(-.10,-n,J.dk),front+PI+mi(-.75,-.10,J.dk),mi(.10,0,J.dk),'YXZ'));if(schild==='langschild')sc.position.y-=.12}
  this.bolen(dt,t,w);this.jp.copy(J.p)},
 // auf einer Leiter: beide Haende an den Sprossen, Waffe und Schild auf dem Ruecken
 klimmt(dt,t,q){
  const H=this.hd,sc=this.sch;this.yaw=q.yaw;for(const k of['L','R'])t.hand[k]??=H[k];haenge(t,q.art,q.k,V);t.o={blick:null};
  t.g.position.copy(J.p);t.g.rotation.y=q.yaw;t.animiere(dt,C.W,t.o);t.g.updateMatrixWorld(true);if(t.w)S.Fi.halte(t,dt);
  this.fak.visible=false;t.punkt('vDR',this.fk,.6);
  if(sc.visible=!!(C.S&&J.nah?.schild)){t.punkt('brust',sc.position,.35);sc.quaternion.setFromRotationMatrix(_m.extractRotation(t.B.brust.matrixWorld));sc.position.add(_a.set(0,0,-.25).applyQuaternion(sc.quaternion))}
  this.bolen(dt,t,'leer');this.jp.copy(J.p)},
 bolen(dt,t,w){
  const[hang,kreis]=this.bola,a=ss(J.wurf,0,.35),da=w==='bola'&&J.mun.bola>0&&J.lade<.4;hang.visible=da&&a<.4;kreis.visible=da&&a>=.4;if(!da)return;
  t.punkt('vDR',_a,.6);
  if(hang.visible){hang.position.copy(_a);hang.rotation.set(Math.sin(t.ph*PI*2)*.12*Math.min(1,J.tempo),J.yaw,0)}
  else{this.bw=(this.bw||0)+dt*(6+15*J.wurf);kreis.position.copy(_a);kreis.position.y+=.10;kreis.rotation.set(.12,-this.bw,-.10,'ZXY')}},

 // ---------- Vorschau hinter dem Blatt ----------
 // im Hauptmenue vor dem Lagerfeuer, in der Pause dort, wo der Jaeger steht
 zeigVorschau(){
  if(this.vorschau)return;const menue=C.zustand()==='menue',W=C.W;
  this.vorschau={menue,dreh:0,soll:0,nah:0,t:null,frei:1,weg:new Map,x:J.p.x,z:J.p.z,yaw:J.yaw+PI};const v=this.vorschau;
  if(menue){const[lx,lz]=W.lager;v.x=lx+3.0;v.z=lz+4.4;v.yaw=.55}
  else{// im Sattel steht sie neben dem Pferd, im Wasser am naechsten Ufer
   if(J.reitet&&!J.reitet.boot){const y=J.reitet.h.yaw+PI/2;v.x+=Math.sin(y)*1.5;v.z+=Math.cos(y)*1.5;v.yaw=y}else if(J.schw||J.reitet||W.hw(v.x,v.z)<-.3){const[a,b]=S.platz(v.x,v.z,45);v.x=a;v.z=b}
   let b=null;for(let i=0;i<12;i++){const y=v.yaw+(i%2?1:-1)*Math.ceil(i/2)*PI/6,q=this.vorn(v,y,0),f=this.freiBis(new V(v.x,q.h+1.5,v.z),q.o);if(!b||f>b[1]+.02)b=[y,f];if(f>.98)break}
   v.yaw=b[0];v.frei=b[1]}
  if(this.t){this.t.g.visible=false;if(this.t.w)this.t.w.visible=false;this.lage=-1;this.ohneDing()}
  v.t=this.neu();v.t.lid.value=0;if(!menue){J.wurzel.visible=false;/* die Flamme der eigenen Fackel hinge sonst allein in der Luft */for(const p of S.P.d)if(p.an&&p.an===S._fA)p.t=-1;S.P.schritt(0,W)}},
 schlussVorschau(){
  const v=this.vorschau;if(!v)return;this.vorschau=null;v.t.weg();for(const[g,an]of v.weg)g.visible=an;const K=C.K;
  if(!v.menue){J.wurzel.visible=true;if(this.t){this.lage=-1}J.kamera(.0001,false);C.W.neu=true;C.W.schritt(.0001,K.C);K.lumNeu=K.fernNeu=true}},
 // Kameraplatz vor der Figur, k 0 ganz, 1 Gesicht. Breit steht sie rechts neben der Tafel, hochkant darueber
 vorn(v,yaw,k){
  const br=innerWidth/innerHeight,quer=br>1.15,fov=quer?34:50,ab=quer?mi(3.5,1.05,k):mi(4.9,1.25,k),fx=Math.sin(yaw),fz=Math.cos(yaw),seite=quer?Math.tan(fov*PI/360)*ab*br*.46:0,gr=WAHL.gross[ich().gross],h=C.W.hoehe(v.x,v.z);
  return{h,fov,pit:quer?-.02:-mi(.25,.22,k),o:new V(v.x+fx*ab-fz*seite,h+(quer?mi(.99,1.66,k):mi(1.2,1.62,k))*gr,v.z+fz*ab+fx*seite)}},
 // je Bild: Figur atmen lassen, Kamera davor
 stelleVor(dt){
  const v=this.vorschau,t=v.t,K=C.K.C,W=C.W;v.dreh+=(v.soll-v.dreh)*weich(dt,9);v.k=(v.k??v.nah)+(v.nah-(v.k??v.nah))*weich(dt,6);
  const q=this.vorn(v,v.yaw,v.k),h=q.h,gr=t.g.scale.y;t.g.position.set(v.x,h,v.z);t.g.rotation.set(0,v.yaw+v.dreh,0);t.v=0;
  if(v.frei<1){const f=mi(v.frei,1,v.k);q.o.x=mi(v.x,q.o.x,f);q.o.z=mi(v.z,q.o.z,f)}
  K.fov=q.fov;K.updateProjectionMatrix();K.position.copy(q.o);K.position.y=Math.max(K.position.y,W.hoehe(K.position.x,K.position.z)+.3);
  K.rotation.set(q.pit,v.yaw,0,'YXZ');K.updateMatrixWorld();this.raeume(v,K.position);
  t.pose={brust:[.03,.03*Math.sin(t.t*.5),0]};t.animiere(dt,W,{blick:Math.abs(v.dreh)<.9?_a.copy(K.position).sub(_b.set(v.x,h+1.6*gr,v.z)).normalize().clone():null});t.g.updateMatrixWorld(true);t.setzeLod(0)},
 // wer zwischen Kamera und Figur steht, ist so lange nicht zu sehen
 raeume(v,o){
  const dx=v.x-o.x,dz=v.z-o.z,l2=dx*dx+dz*dz,fort=(g,r)=>{if(!g||v.weg.has(g))return;const x=g.position.x,z=g.position.z,u=kl(((x-o.x)*dx+(z-o.z)*dz)/l2,-.1,1);if(Math.hypot(o.x+dx*u-x,o.z+dz*u-z)<r)v.weg.set(g,g.visible)};
  for(const t of S.leute){fort(t.g,1.0);if(t.w&&v.weg.has(t.g)&&!v.weg.has(t.w))v.weg.set(t.w,t.w.visible)}
  for(const w of[...S.tiere,...S.gefolge])if(w.T!==J.reitet?.h.T)fort(w.T?.g,1.4);
  for(const g of v.weg.keys())g.visible=false},
 // spiel.js: Kamera im Hauptmenue, null: die uebliche Fahrt ums Lager
 sicht(){if(document.body.dataset.blatt==='aussehen'){this.zeigVorschau();return dt=>this.stelleVor(dt)}this.schlussVorschau();return null},
 // spiel.js: waehrend der Pause steht die Welt still, nur die Vorschau lebt
 pause(dt){
  if(document.body.dataset.blatt==='foto'){if(S.mit>0){/* jemand ist beigetreten, die Welt laeuft weiter */foto.ende();C.zeige('pause')}else foto.schritt(dt);return}foto.ende();
  if(document.body.dataset.blatt==='aussehen'){if(!this.vorschau)this.zeigVorschau()}else if(this.vorschau){this.schlussVorschau();return}
  if(!this.vorschau)return;this.stelleVor(dt);const K=C.K;C.W.neu=true;C.W.schritt(.0001,K.C);K.lumNeu='hell'/* nur die Belichtung, nicht die Vorgeschichte der Kantenglaettung */;K.fernNeu=true}};
const _eu=new T.Euler;

// ---------- Fotomodus ----------
// In der Pause steht die Welt still, die Kamera fliegt frei um den Jaeger, begrenzt auf REICH Meter. Bild ohne Anzeigen als PNG.
// Steuerung hier und nicht in eingabe.js, weil sie nur gilt, solange das Blatt offen ist; das Gamepad ruft foto.pad()
const REICH=[16,6],BLENDE=[0,.35,.85],FARBE=[1,1.28,.62,0],WEG={KeyW:'v',ArrowUp:'v',KeyS:'z',ArrowDown:'z',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r',Space:'h',KeyC:'t',ShiftLeft:'s',ShiftRight:'s'};
export const foto={an:false,k:{},st:[0,0,0],F:new Map,
 darf(){return C.zustand()==='pause'&&!(S.mit>0)&&!!C.jagd()&&!J.geist},
 start(){
  if(!gestalt.t)gestalt.bild(.0001);// nach einem Wechsel des Aussehens in derselben Pause fehlt die Figur noch
  const K=C.K,L=K.look,k=J.auge(new V),in_=drinnen(J.p);this.an=true;this.k={};this.F.clear();this.alt={saett:L.saett,blende:L.blende,fokus:L.fokus,rand:L.rand,vign:L.vign};this.b=0;this.f=0;this.ich=J.schw?0:1;this.fov=46;this.tief=!!K.unter;this.letzt=null;this.n=0;this.fo=S.fackel&&S._fV?S._fV.clone():null;L.rand=0;L.vign=.32;
  // schoenster freier Platz schraeg vor der Figur
  const g=(gestalt.yaw??J.yaw+PI);let b=null;for(const w of[.5,-.5,.9,-.9,0,1.5,-1.5,2.4,-2.4,PI]){const y=g+w,o=new V(k.x+Math.sin(y)*3.1,k.y-.12,k.z+Math.cos(y)*3.1),f=gestalt.freiBis(k,o);if(!b||f>b.f+.05)b={f,o};if(f>.97)break}
  this.p=k.clone().lerp(b.o,Math.max(.35,b.f));if(in_&&!this.frei(this.p))this.p.copy(k);
  const zx=k.x-this.p.x,zy=k.y-.38-this.p.y,zz=k.z-this.p.z;this.yaw=Math.atan2(-zx,-zz);this.pit=Math.atan2(zy,Math.hypot(zx,zz)||1);
  this.figur();this.stelle(true)},
 // eigene Figur zeigen oder nicht; die Haende der Ich-Ansicht nie. Die Flamme der Fackel wandert zur Figur oder erlischt mit ihr
 figur(){
  const g=gestalt,t=g.t;J.wurzel.visible=false;if(t){t.lid&&(t.lid.value=0);g.zeig(t,this.ich?1:0);if(this.ich){t.setzeLod(0);g.fak.visible=J.waffe==='fackel'&&!J.leer;g.sch.visible=!!J.nah?.schild}}
  if(this.fo)this.flamme(_c.copy(g.fk).setY(g.fk.y-(this.ich?0:500)))},
 // Flamme und Licht der eigenen Fackel dorthin ruecken (buehne.js haengt sie an die Hand der Ich-Ansicht)
 flamme(z){const o=this.fo,x=z.x-o.x,y=z.y-o.y,w=z.z-o.z,F=U.uFeuer.value[1];for(const p of S.P.d)if(p.t>=0&&p.an&&p.an===S._fA){p.x+=x;p.y+=y;p.z+=w}F.x+=x;F.y+=y;F.z+=w;o.copy(z)},
 frei(p){const R=C.W.raumAn(p.x,p.z);return!(drinnen(J.p)&&R)||R.fels(p.x-R.mx,p.y-R.my,p.z-R.mz)<=-.22},
 // Grenzen: Umkreis, Boden, Wasserspiegel, nicht in Leute hinein
 halt(p){
  const W=C.W,in_=drinnen(J.p),k=J.p,r=REICH[in_?1:0],dx=p.x-k.x,dy=p.y-k.y-1.2,dz=p.z-k.z,d=Math.hypot(dx,dy,dz);if(d>r){const q=r/d;p.set(k.x+dx*q,k.y+1.2+dy*q,k.z+dz*q)}
  if(in_)return;let tief=.26;for(const g of[this.ich?gestalt.t:null,...S.leute]){if(!g?.g.visible)continue;const o=g.g.position,x=p.x-o.x,z=p.z-o.z,e=Math.hypot(x,z);if(e<2.4&&Math.abs(p.y-o.y)<2.6){tief=.6;if(e<.75){const q=.75/(e||1);p.x=o.x+(e?x*q:.75);p.z=o.z+z*q}}}
  const h=W.hoehe(p.x,p.z),w=h-W.hw(p.x,p.z);p.y=Math.max(p.y,h+tief);if(w>h){if(this.tief)p.y=Math.min(p.y,Math.max(h+.2,w-.25));else p.y=Math.max(p.y,w+.22)}},
 // Schaerfe auf das, was in der Bildmitte steht: Leute, Tiere, sonst der Boden dahinter
 weite(){
  const p=this.p,d=_d.set(-Math.sin(this.yaw)*Math.cos(this.pit),Math.sin(this.pit),-Math.cos(this.yaw)*Math.cos(this.pit));let b=null;
  const pruefe=(o,hoch,r)=>{const x=o.x-p.x,y=o.y+hoch-p.y,z=o.z-p.z,v=x*d.x+y*d.y+z*d.z;if(v<.4||v>60)return;const q=Math.sqrt(Math.max(0,x*x+y*y+z*z-v*v));if(q<r+v*.09&&(!b||v<b))b=v};
  if(this.ich&&gestalt.t)pruefe(gestalt.t.g.position,1.25,.6);for(const t of S.leute)if(t.g.visible)pruefe(t.g.position,1.25,.5);for(const w of S.tiere)if(w.T?.g.visible)pruefe(w.p,(w.T.A?.gr||1)*.7,(w.T.A?.gr||1)*.7);
  if(b)return b;for(let s=1;s<60;s*=1.12)if(p.y+d.y*s<C.W.hoehe(p.x+d.x*s,p.z+d.z*s))return s;return 60},
 schritt(dt){
  if(!this.an)this.start();const k=this.k,[sx,sz,sy]=this.st,vx=(k.r?1:0)-(k.l?1:0)+sx,vz=(k.z?1:0)-(k.v?1:0)+sz,vy=(k.h?1:0)-(k.t?1:0)+sy,T_=(k.s?7:2.6)*dt;
  if(vx||vy||vz){const c=Math.cos(this.yaw),s=Math.sin(this.yaw),n=this.p.clone();n.x+=(vx*c+vz*s)*T_;n.z+=(vz*c-vx*s)*T_;n.y+=vy*T_*.7;if(this.frei(n))this.p.copy(n)}
  this.stelle()},
 dreh(dx,dy){const f=.0021*this.fov/60;this.yaw-=dx*f;this.pit=kl(this.pit-dy*f,-1.35,1.35)},
 zoom(f){this.fov=kl(this.fov*f,12,88)},
 pad(lx,ly,rx,ry,an,dt){this.st=[lx,ly,(an[7]?1:0)-(an[6]?1:0)];if(rx||ry)this.dreh(rx*1100*dt,ry*750*dt);if(an[4]||an[5])this.zoom(Math.exp((an[4]?1:-1)*dt*1.1))},
 stelle(neu){
  const K=C.K,c=K.C,L=K.look;this.halt(this.p);c.position.copy(this.p);c.rotation.set(this.pit,this.yaw,0,'YXZ');if(Math.abs(c.fov-this.fov)>.01){c.fov=this.fov;c.updateProjectionMatrix()}c.updateMatrixWorld();
  if(neu||!this.letzt||this.letzt.distanceToSquared(this.p)>1){this.letzt=this.p.clone();if(neu)C.W.neu=true;K.fernNeu=true;for(const t of S.leute)if(t.g.visible&&t.g.position.distanceToSquared(this.p)<64)t.setzeLod(0)}
  C.W.schritt(.0001,c);S.P.schritt(0,C.W);K.lumNeu='hell';const fo=this.weite();L.fokus=neu||!this.b?fo:L.fokus+(fo-L.fokus)*.18;L.blende=BLENDE[this.b];L.saett=this.alt.saett*FARBE[this.f]},
 ende(){if(!this.an)return;this.an=false;if(this.fo)this.flamme(S._fV);this.fo=null;this.k={};this.st=[0,0,0];Object.assign(C.K.look,this.alt);if(this.url)setTimeout(URL.revokeObjectURL,3e4,this.url);this.url=null;
  J.wurzel.visible=true;gestalt.lage=-1;J.kamera(.0001,false);if(gestalt.t&&gestalt.w<.5)gestalt.zeig(gestalt.t,J.schw?0:2);C.W.neu=true;C.W.schritt(.0001,C.K.C);C.K.lumNeu=C.K.fernNeu=true},
 // volle Aufloesung, auch wenn das Spiel gerade kleiner rechnet; das Bild muss im selben Zug aus der Leinwand, danach ist sie leer
 knips(){
  const K=C.K,D=K.dpr,c=document.querySelector('#c');K.dpr=Math.max(1,Math.min(devicePixelRatio||1,1.5));if(D!==K.dpr)K.groesse(innerWidth,innerHeight);this.stelle();C.K.look.fokus=this.weite();/* zeitliche Glaettung braucht eine Reihe von Bildern */for(let i=Q.zeit?24:1;i--;)S.zeichne();S.ton.spiel('klick',.6);
  const n=`hunt-of-the-clans-${C.v5().tag??C.Lb.v.tag}-${++this.n}.png`;
  return new Promise(r=>c.toBlob(b=>{if(D!==K.dpr){K.dpr=D;K.groesse(innerWidth,innerHeight)}if(!b||!this.an){r(null);return}
   if(this.url)setTimeout(URL.revokeObjectURL,3e4,this.url);const u=this.url=URL.createObjectURL(b);Object.assign(document.createElement('a'),{href:u,download:n}).click();
   const e=document.querySelector('#foto .fo-da');if(e){e.hidden=false;e.innerHTML=`<img src="${u}" alt=""><span>${C.t('v12.foto.da')}</span>`}r(b)},'image/png'))},
 leiste(){const x=k=>C.t('v12.foto.'+k),g=document.body.dataset.modus||'maus',kn=(k,a)=>`<button class="knopf" data-foto="${k}">${a}</button>`;
  return`<div class="fo-da" hidden></div><p>${C.satz(x('hilfe.'+(g==='pad'||g==='touch'?g:'maus')))}</p><div class="fo-reihe">${kn('knips',x('knips'))}${kn('schaerfe',x('schaerfe')[this.b||0])}${kn('farbe',x('farbe')[this.f||0])}${J.schw?'':kn('figur',x('figur')[this.ich??1])}<button class="knopf" data-tu="menue">${C.t('zurueck')}</button></div>`},
 blatt(el){
  if(!this.an){this.b=this.f=0;this.ich=1}/* sonst nur ein anderes Eingabegeraet: Bild und Blick bleiben */el.innerHTML=this.leiste();const s=el.closest('section');requestAnimationFrame(()=>el.querySelector('button')?.focus({preventScroll:true}));if(s.dataset.foto)return;s.dataset.foto='1';const F=this.F;
  s.addEventListener('pointerdown',e=>{if(e.target.closest('button,img'))return;F.set(e.pointerId,[e.clientX,e.clientY]);try{s.setPointerCapture(e.pointerId)}catch{}});
  s.addEventListener('pointermove',e=>{const a=F.get(e.pointerId);if(!a||!this.an)return;const dx=e.clientX-a[0],dy=e.clientY-a[1];if(F.size>1){const o=[...F].find(q=>q[0]!==e.pointerId)[1],v=Math.hypot(a[0]-o[0],a[1]-o[1]),n=Math.hypot(e.clientX-o[0],e.clientY-o[1]);if(v>20&&n>20)this.zoom(v/n)}else this.dreh(dx,dy);a[0]=e.clientX;a[1]=e.clientY});
  for(const n of['pointerup','pointercancel'])s.addEventListener(n,e=>F.delete(e.pointerId));
  s.addEventListener('wheel',e=>{if(this.an)this.zoom(Math.exp(kl(e.deltaY,-150,150)*.0011))},{passive:true});
  addEventListener('keydown',e=>{const q=WEG[e.code];if(!this.an||!q||e.ctrlKey||e.metaKey||e.altKey)return;this.k[q]=1;e.preventDefault()},true);
  addEventListener('keyup',e=>{const q=WEG[e.code];if(!q)return;if(this.an&&e.code==='Space')e.preventDefault();this.k[q]=0},true);addEventListener('blur',()=>{this.k={}})},
 klick(b){const k=b.dataset.foto;if(!k||!this.an)return false;if(k==='knips'){this.knips();return true}
  S.ton.spiel('klick',.4);const x=C.t('v12.foto.'+k);if(k==='schaerfe')b.textContent=x[this.b=(this.b+1)%BLENDE.length];if(k==='farbe')b.textContent=x[this.f=(this.f+1)%FARBE.length];if(k==='figur'){b.textContent=x[this.ich=1-this.ich];this.figur()}return true}};

// ---------- Mitspieler ----------
// Die Figur eines Mitspielers (mitspieler.js): dieselbe Haltung wie oben, aus dessen Abbild Z statt aus dem Jaeger. r: {rumpf,kopf}
export function zweite(Z,a,r={}){
 const g=Object.create(gestalt),als=f=>{const j=J;J=Z;try{return f()}finally{J=j}};
 Object.assign(g,{t:null,w:1,f:1,zi:0,fe:0,um:0,bw:0,yaw:Z.yaw+PI,lage:-1,lageW:null,ruder:null,_bl:null,vorschau:null});g.dinge();
 const voll={...VORGABE,...a};for(const k in VORGABE){const n=anzahl(k);voll[k]=voll[k]>=0&&voll[k]<n?voll[k]|0:VORGABE[k]}
 const t=g.t=als(()=>g.neu(voll));g.ruest(t,r);t.lagen=null;
 return{g,get t(){return g.t},
  schritt(dt){als(()=>{
   if(Z.tot){if(!t.fall){S.Fi.falle(t,{v:Math.min(4,Z.tempo)});g.ohneDing()}S.Fi.liege(dt,t);g.zeig(t,1);return}
   if(t.fall){t.weg();const n=g.t=g.neu(voll);g.ruest(n,r);n.lagen=null;g.lage=-1;return}
   if(Z.schw){schwimmt(dt,g,t,Z);return}
   t.g.rotation.x=0;g.nimm(t);g.halte(dt,t);g.zeig(t,1)})},
  weg(){g.fort();S.K.S.remove(g.sch,g.fak,...g.bola);if(g.ruder)for(const m of[g.ruder.p,g.ruder.st])m?.parent?.remove(m)}}}
// im Wasser: flach nach vorn, die Arme im Brustzug, die Beine stossen nach
function schwimmt(dt,g,t,Z){
 if(t.wa)S.Fi.bewaffne(t,null);g.ohneDing();const ph=(Z.zugP||0)*PI*2,rege=kl(Z.tempo/.8,0,1),lage=mi(.35,1.25,rege),yaw=g.yaw+=dw(g.yaw,Z.tempo>.3?Math.atan2(Z.v.x,Z.v.z):Z.yaw+PI)*weich(dt,6);
 const auf=.5+.5*Math.cos(ph);t.hand.L=g.hd.L.set(mi(.42,.10,auf),mi(1.35,1.75,auf),mi(.30,.20,auf));t.hand.R=g.hd.R.set(-g.hd.L.x,g.hd.L.y,g.hd.L.z);t.fuss=null;t.vor=0;t.v+=(0-t.v)*weich(dt,8);t.hocke+=(0-t.hocke)*weich(dt,8);
 const b=.5+.5*Math.cos(ph+1.2);t.pose={kopf:[-lage*.62,0,0],brust:[-.10,0,0],hAL:[-.55*b,0,.30*b],hAR:[-.55*b,0,-.30*b],hBL:[1.1*b,0,0],hBR:[1.1*b,0,0]};t.pol=null;t.o={blick:null};
 // Drehpunkt sind die Schultern: sie bleiben an der Wasserlinie bzw. auf der Tauchtiefe
 const s=1.42*t.g.scale.y,n=lage+(Z.unter?-Z.pit*.6:0);t.g.position.set(Z.p.x-Math.sin(yaw)*Math.sin(n)*s,Z.p.y+1.50-Math.cos(n)*s,Z.p.z-Math.cos(yaw)*Math.sin(n)*s);t.g.rotation.set(n,yaw,0,'YXZ');
 t.animiere(dt,C.W,t.o);t.g.updateMatrixWorld(true);g.zeig(t,1)}
