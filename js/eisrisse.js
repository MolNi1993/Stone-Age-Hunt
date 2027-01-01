// Eis unter Last (V20): Wo etwas Schweres geht, springt das Eis in Strahlen auf; duenne, kleine Schollen halten einen Menschen nur ein paar Sekunden. Erst knackt es leise, dann laut,
// dann bricht sie. Auf Festeis und grossen Schollen bricht nichts ein. Mitte und Saat eines Risses haengen nur am Ort, gezaehlt wird nach den Plaetzen aller Spieler: zu mehreren sieht jeder dasselbe
import {RISS,RISSE} from './eis.js';import {hz} from './land.js';
const kl=(x,a,b)=>x<a?a:x>b?b:x,hyp=Math.hypot,zf=(a,b)=>a+Math.random()*(b-a),G=2.6,ALT=150;
// so lange (s) traegt eine Scholle mit Halbmesser r einen Menschen; ab DUENN beliebig lange
export const DUENN=1.7,HAELT=r=>5.5+3.5*kl((r-.9)/.8,0,1);
let L=[],an=0;
const laut=(S,n,v,p,t=1)=>{const h=S.ton?.hat?.(n);S.ton?.spiel(h?n:'eis_knarrt',h?v:v*.8,p,h?t:n==='eis_bricht'?.72:n==='eis_knackt_laut'?1.15:1.45)};
const neu=(k,x,z,saat,ziel,o={})=>{const r={k,x,z,saat,ziel,r:.12,w:0,t:0,ring:0,e:null,...o};L.push(r);if(L.length>28)L.shift();return r};
// gew: Gewicht in Menschen, aus der Schulterhoehe geschaetzt
const gew=w=>Math.pow((w.T?.A?.gr||1)*(w.gr||1),3)*1.1;
export const risse={L:()=>L,leere(){L=[]},
 // A: Schnittstelle der Schollen; brich(e) zerlegt eine
 schritt(dt,S,W,A,brich){an-=dt;const J=S.J,c=S.K.C.position,Q=W.pegel||0;
  // ---------- duenne Schollen ----------
  const M=[J.boden&&!J.reitet?J.p:null,...(S.mitOrte||[])];
  for(const e of A.L()){if(e.r>=DUENN||e.teil||e.d>60)continue;let n=0;for(const p of M)if(p&&p.y>Q-.3&&Math.abs(p.x-e.x)<e.r&&Math.abs(p.z-e.z)<e.r&&A.auf(p.x,p.z)?.e===e)n++;
   const alt=e.muede||0;if(!n){if(alt>0&&alt<.95)e.muede=Math.max(0,alt-dt*.02);continue}
   const t=e.muede=alt+dt*n/HAELT(e.r),p={x:e.x,y:Q+.3,z:e.z};let r=L.find(q=>q.e===e);
   if(!r&&t>.10){r=neu('s'+e.id,e.x,e.z,hz(e.id%9973,7,611)*60,e.r*.45,{e,u:(hz(e.id%9973,8,611)-.5)*e.r*.5,v:(hz(e.id%9973,9,611)-.5)*e.r*.5});laut(S,'eis_knackt_leise',.8,p);if(n&&M[0]&&A.steht()===e)S.eisWarnung?.(1)}
   if(r&&alt<.34&&t>=.34){r.ziel=e.r*.8;laut(S,'eis_knackt_leise',1,p,.9)}
   if(r&&alt<.62&&t>=.62){r.ziel=e.r*1.25;r.ring=1;laut(S,'eis_knackt_laut',1,p);if(A.steht()===e){S.eisWarnung?.(2);J.schuettel=Math.max(J.schuettel||0,.25)}}
   if(r&&alt<.84&&t>=.84)laut(S,'eis_knackt_laut',1.1,p,.9);
   if(t>=1){L=L.filter(q=>q!==r);laut(S,'eis_bricht',1.1,p);brich(e);break}}
  // ---------- Festeis und grosse Schollen: schwere Tiere, und Menschen nah an der Kante ----------
  if(an<0){an=.2;const P=[];if(J.boden||J.reitet)P.push([J.p,J.reitet?gew(J.reitet.w||J.reitet)+1:1]);for(const p of S.mitOrte||[])P.push([p,1]);for(const w of S.tiere||[])if(!w.tot&&!w.weit&&hyp(w.p.x-c.x,w.p.z-c.z)<80)P.push([w.p,gew(w)]);
   for(const[p,g]of P){const E=W.kueste?.(p.x,p.z);if(!E?.eis||p.y<Q)continue;const d=W.meer(p.x,p.z),rand=d>0&&d<400?W.land.ku.breite(p.x,p.z)-d:99,wo=g>6?1:rand<4?.35:0;if(!wo)continue;
    const i=Math.floor(p.x/G),j=Math.floor(p.z/G),k=i+'_'+j,r=L.find(q=>q.k===k);const ziel=g>6?kl(.9+.11*g,1.6,4.6)*(.7+.6*hz(i,j,612)):.55+.6*hz(i,j,612);
    if(r){if(r.ziel<ziel){r.ziel=ziel;r.t=0}continue}if(hz(i,j,613)>(g>6?.62:.45))continue;
    const q=neu(k,(i+.2+.6*hz(i,j,614))*G,(j+.2+.6*hz(i,j,615))*G,hz(i,j,616)*60,ziel,{ring:g>14?.7:0});laut(S,g>6?'eis_knackt_laut':'eis_knackt_leise',kl(.45+g*.03,.5,1.1)*(wo<1?.8:1),{x:q.x,y:Q+.3,z:q.z},g>6?zf(.85,1):zf(.95,1.1))}}
  // ---------- an die Grafikkarte: die naechsten sechs ----------
  for(const r of L){r.t+=dt;r.w=Math.min(1,r.w+dt*5);r.r+=(r.ziel-r.r)*(1-Math.exp(-dt*7));if(r.e){const s=Math.sin(r.e.a),k=Math.cos(r.e.a);r.x=r.e.x+r.u*k+r.v*s;r.z=r.e.z-r.u*s+r.v*k}r.d=hyp(r.x-c.x,r.z-c.z)}
  L=L.filter(r=>r.e?r.e.muede>0&&r.d<120:r.t<ALT);const N=L.length>RISSE?[...L].sort((a,b)=>a.d-b.d):L;
  for(let i=0;i<RISSE;i++){const r=N[i],a=RISS.uRiss.value,b=RISS.uRissK.value,o=i*4;if(!r){b[o+1]=0;continue}a[o]=r.x;a[o+1]=r.z;a[o+2]=r.r;a[o+3]=r.saat;b[o]=r.e?r.e.a:0;b[o+1]=r.w*(r.e?1:kl((ALT-r.t)/30,0,1));b[o+2]=r.ring}}};
