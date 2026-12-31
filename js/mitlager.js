// Clan gegen Clan: das Lager eines anderen Spielers. Es ist dasselbe, das er selbst sieht (lagerForm, ausbauForm), in den Farben seines Stamms.
// So stehen Zelte, Zaun und Tor bei allen am gleichen Fleck. Seine Leute laufen hier nach dem Tagesplan der fremden Lager, gerechnet wird ihr Leben bei ihm.
// Beschreibung: bau/v10/gegeneinander.md. Wer ein Spieler ist, sagt v5.sitze (mitsitz.js); sitze[S].offen.stufe ist die Lagerstufe, die jeder Besitzer meldet
import {T} from './kern.js';import {teil,werkstoff} from './form.js';import {SITZE} from './modus.js';import {V5} from './anschluss.js';
import {lagerForm,ZELT3} from './lager.js';import {ausbauForm,fackelLicht,vorm,SITZE as STAMMSITZE,FELLE,Z4,Z5} from './ausbau.js';
import {alltag} from './lagerplan.js';import {baueFremdlager,haut} from './fremdlager.js';import {beetErde,erdStoff} from './garten.js';
const PI=Math.PI,AUSLIEGEN=4,blick=(x,z,X,Z)=>Math.atan2(X-x,Z-z);

// ---------- Grundriss ----------
// Orte wie in lagerplan.js, damit der Tagesplan (fremdplan.js) sie findet. kreise: Hindernisse des eigenen Lagers, es ist ja dasselbe
function richtePlan(L,S,stufe){
 L.stufe=stufe;L.kreise=[...S.L.kreise,...S.A.sp.slice(0,stufe+1).flat()].map(q=>[q[0],q[1],q[2]]);L.orte={};
 // das groesste Zelt zuerst, dort wohnt, wer den Clan fuehrt
 L.zelte=[ZELT3[1],ZELT3[0],ZELT3[2],...stufe>1?[Z5]:[],...stufe>2?[Z4]:[]].map(([x,z,r,ho,w],i)=>({name:'zelt'+i,mitte:[x,z],r,ho,wand:w,...vorm(x,z,r,w),anfuehrer:!i}));
 L.sitze=[...STAMMSITZE,...FELLE.slice(0,AUSLIEGEN).map(([x,z])=>({x,z,yaw:blick(x,z,0,0),h:.27,boden:1,ax:x,az:z}))];
 const O=L.orte,setz=(n,x,z,yaw,o)=>{O[n]={x,z,yaw,...o}},P=(w,r)=>[Math.sin(w*PI/180)*r,Math.cos(w*PI/180)*r],ort=(n,w,d,yaw)=>{const[x,z]=P(w,d);setz(n,x,z,yaw??w*PI/180)};
 setz('trocken',5.16,2.11,blick(5.16,2.11,5.5,2.55),{ax:4.76,az:1.6});setz('werk',3.65,-3.2,PI);setz('holz',-.45,-2.75,blick(-.45,-2.75,-1.2,-4));setz('totem',-3.7,5.8,blick(-3.7,5.8,-4.4,6.7));
 const c=L.zelte[0];setz('anfuehrer',c.x+Math.sin(c.yaw+PI)*.8,c.z+Math.cos(c.yaw+PI)*.8,c.yaw+PI);
 ort('tor',0,14.5);ort('wache0',11,12.4);ort('wache1',-9,12.4);ort('wache2',-170,13.6);ort('kampf0',0,5.4,PI);ort('kampf1',0,7,0);ort('spiel0',36,5.6,-2);ort('spiel1',-30,5.6,1.4);
 // rechts vom Tor liegt der Garten: die Runde geht hinter ihm vorbei
 ort('rund0',105,12.5);ort('rund1',160,14.4);ort('rund2',-155,14.4);ort('rund3',-82,14.2);
 alltag(L,P);setz('herd',-1.25,-.95,blick(-1.25,-.95,0,0));return L}

// ---------- Form ----------
function*form(S,L){
 const{W}=S,{x:lx,z:lz}=L,G=new T.Group,D=new T.Group,steine=[],stein=(...a)=>steine.push(a),mat=S.mat,wind=S.matWind??=werkstoff(W,{wind:1}),farbe=haut(L.id);
 const q=yield*lagerForm(W,{lx,lz,G,mat,stein,kreis(){},haut:farbe});G.add(teil(q.f,mat,0,1,3));yield;G.add(teil(q.h,wind,0,1,3));yield;
 const A=yield*ausbauForm(S,{lx,lz,D,stein,haut:farbe});for(const m of[...D.children]){m.position.x-=lx;m.position.z-=lz;G.add(m)}yield;
 A.fell.visible=true;A.fell.geometry.setDrawRange(0,A.bis[AUSLIEGEN]);
 G.traverse(o=>{if(o.isMesh)o.frustumCulled=true});
 const e=new T.Mesh(beetErde(W,lx,lz),erdStoff(W,{value:new Float32Array(8).fill(.3)}));e.layers.mask=G.children[0].layers.mask;e.frustumCulled=false;G.add(e);yield;
 G.add(...W.steinSatz(steine));L.A=A;zeig(L);return G}
function zeig(L){const A=L.A;if(!A)return;A.stufe=L.stufe;A.G.forEach((T_,i)=>T_.forEach(m=>m.visible=i<=L.stufe))}

export function baueSpielerlager(S,id,{x,z},stufe=0){
 const plan=richtePlan({id,stil:id,x,z,tor:0,spieler:1,bauten:{},feuer:{x:0,z:0}},S,stufe),L=baueFremdlager(S,id,{plan,form:()=>form(S,plan)}),schritt=L.schritt,weg=L.weg;
 // es brennt nie nieder und wird nie verlassen, solange jemand den Clan fuehrt
 L.zustand=()=>{};
 const kahl=()=>S.W.kahl('sitz_'+id,L.stufe>1?[[x+Z5[0],z+Z5[1],Z5[2]]]:[]);kahl();
 L.setze=n=>{if(n===L.stufe)return false;richtePlan(L,S,n);L.sperre();zeig(L);kahl();S.K.fernNeu=S.W.neu=true;return true};
 L.schritt=(dt,offen)=>{schritt(dt,offen);if(L.A&&L.G.visible)fackelLicht(S,L.A,dt,S.dunkel??0,S.K.C.position)};
 L.weg=()=>{S.W.kahl('sitz_'+id,[]);weg()};
 return L}

// ---------- Teil am Verteiler ----------
let C=null,an=false,da={};// da: {Stamm:{ring,gross,wall}} was gerade einem Spieler gehoert
const teil_=n=>V5.teile.find(x=>x.name===n),platz=s=>C.S.W.plaetze.find(p=>p.id===s&&!p.siedlung),stufe=s=>Math.max(0,Math.min(3,C.St.v5.sitze?.[s]?.offen?.stufe|0));
function kommt(s){
 const{S}=C,p=platz(s);if(!p||da[s])return;da[s]={tor:p.tor,ring:p.ring};S.Orte.lager[s].weg();Object.assign(p,{spieler:1,tor:0});
 S.Orte.lager[s]=baueSpielerlager(S,s,p,stufe(s));teil_('fremde')?.umzug?.(s);waechst(s)}
function geht(s){
 const{S}=C,p=platz(s),q=da[s];if(!q)return;delete da[s];S.Orte.lager[s].weg();S.W.gross?.weg(s);delete p.spieler;p.tor=q.tor;if(q.ring===undefined)delete p.ring;else p.ring=q.ring;
 S.Orte.lager[s]=baueFremdlager(S,s);teil_('fremde')?.umzug?.(s);teil_('befestigung')?.nach();teil_('freibau')?.nach();teil_('regeln')?.lager?.(true)}
// Viertel, Ring und Palisade nach dem Stand
function waechst(s){if(C.St.v5.gross?.[s])C.S.W.gross?.richte(s);if(C.St.v5.wall?.[s])teil_('befestigung')?.nach()}
function gleiche(){
 if(!an)return;for(const s of SITZE){const soll=C.St.mensch(s);if(soll&&!da[s])kommt(s);else if(!soll&&da[s])geht(s);else if(soll&&C.S.Orte.lager[s].setze?.(stufe(s)))teil_('fremde')?.umzug?.(s)}}
export const sitzlager={name:'sitzlager',
 bereit(ctx){C=ctx;C.fremdeLager=s=>teil_('fremde')?.lager?.[s]||null},
 auf(){an=true;gleiche();for(const s in da)waechst(s)},
 ab(){for(const s in da)geht(s);an=false},
 selten(){melde();gleiche()},
 gleiche,waechst,da:()=>da};
// Was alle ueber das eigene Lager wissen duerfen
function melde(){const o=C.St.v5.sitze?.clan?.offen;if(!o)return;const n=C.D.v.stufe|0,r=C.St.v5.stand;if(o.stufe!==n)o.stufe=n;if(o.rang!==r)o.rang=r}
