// Runden im Mehrspieler (V16): Regeln, Punkte, Mannschaften, Wiedereinstieg. Reine Rechnung beim Gastgeber, laeuft in node.
//
//   jeder  Jeder gegen jeden        mann  zwei Mannschaften, Punkte fuer Treffer
//   feuer  eine Feuerstelle halten  totem  das Totem der anderen ins eigene Lager bringen
// Stand (wird so an die Gaeste geschickt): {art,karte,zu:'sammeln'|'kampf'|'nach'|'ende', t: Sekunden in diesem Abschnitt,
//   L:{Kennung:{m:0|1 Mannschaft, p Punkte, k Gegner, f gefallen, w Ausstattung, bot, tot: Sekunden bis zum Einstieg oder 0, frisch: Sekunden Schutz}},
//   M:[Punkte,Punkte], feuer:{h:Mannschaft|-1, z:Anteil 0..1, wer:-1|0|1|2 strittig}, totem:[{bei:Kennung|null,x,z,weg:Sekunden am Boden, daheim}], sieg:null|Kennung|0|1|'gleich'}
// Nie ein Feld n in den Eintraegen (Regel der Leitung).
export const ARTEN={jeder:{mann:0,ziel:20,zeit:480},mann:{mann:1,ziel:40,zeit:480},feuer:{mann:1,ziel:120,zeit:480},totem:{mann:1,ziel:3,zeit:600}};
export const ZEIT={sammeln:20,nach:60,ende:15,tot:4,frisch:2,liegt:20,nimmt:1.6,feuer:4},PLAETZE=8,AUSSTATTUNG=['bogen','speer','axt'];
const hyp=Math.hypot;
export class Runde{
 // K: {start:[[x,z,m,yaw]…] (m 0|1, bei Jeder gegen jeden gleichgueltig), feuer:[x,z,r], totem:[[x,z],[x,z]]}
 constructor(art,karte,K,{zufall=Math.random,voll=PLAETZE}={}){if(!ARTEN[art])throw Error('Rundenart '+art);this.K=K;this.zufall=zufall;this.voll=voll;this.E=[];this.S={art,karte,zu:'sammeln',t:0,L:{},M:[0,0],feuer:{h:-1,z:0,wer:-1},totem:[0,1].map(m=>({bei:null,x:K.totem?.[m]?.[0]||0,z:K.totem?.[m]?.[1]||0,weg:0,daheim:true})),sieg:null}}
 get A(){return ARTEN[this.S.art]}
 sag(was,o={}){this.E.push({was,...o})}
 ereignisse(){const e=this.E;this.E=[];return e}
 zahl(m,bot){return Object.values(this.S.L).filter(q=>(m==null||q.m===m)&&(bot==null||!!q.bot===bot)).length}
 // kommt mitten hinein: in die kleinere Mannschaft, bei Gleichstand in die, die hinten liegt. Ein Bot macht Platz
 beitritt(id,{bot=false,w=0}={}){const S=this.S;if(S.L[id])return S.L[id];if(!bot&&this.zahl()>=this.voll){const a=this.zahl(0),b=this.zahl(1),B=Object.keys(S.L).filter(k=>S.L[k].bot).sort((x,y)=>(this.A.mann?(a>b?S.L[x].m-S.L[y].m:S.L[y].m-S.L[x].m):0)||S.L[x].p-S.L[y].p)[0];if(!B)return null;this.geht(B)}
  const a=this.zahl(0),b=this.zahl(1),m=!this.A.mann?0:a!==b?(a<b?0:1):S.M[0]<=S.M[1]?0:1;S.L[id]={m,p:0,k:0,f:0,w:w%3,bot:bot?1:0,tot:0,frisch:ZEIT.frisch};this.sag('kommt',{id});return S.L[id]}
 geht(id){const q=this.S.L[id];if(!q)return;this.verliert(id);delete this.S.L[id];this.sag('weg',{id})}
 // Bots fuellen auf und gleichen Mannschaften aus
 fuelle(namen){let i=0;while(this.zahl()<this.voll){while(this.S.L[namen(i)])i++;this.beitritt(namen(i),{bot:true,w:i})}
  if(this.A.mann)for(let g=0;g<8;g++){const a=this.zahl(0),b=this.zahl(1);if(Math.abs(a-b)<2)break;const m=a>b?0:1,B=Object.keys(this.S.L).find(k=>this.S.L[k].bot&&this.S.L[k].m===m);if(!B)break;this.verliert(B);this.S.L[B].m=1-m;this.sag('wechselt',{id:B})}}
 waehle(id,w){const q=this.S.L[id];if(q&&w>=0&&w<3)q.w=w|0}
 feind(a,b){const L=this.S.L;return a!==b&&!!L[a]&&!!L[b]&&(!this.A.mann||L[a].m!==L[b].m)}
 // darf a dem b jetzt schaden?
 trifft(a,b){const q=this.S.L[b];return(this.S.zu==='kampf'||this.S.zu==='nach')&&this.feind(a,b)&&!q.tot&&!(q.frisch>0)}
 faellt(id,durch,ort){const S=this.S,q=S.L[id];if(!q||q.tot||S.zu==='sammeln'||S.zu==='ende')return false;q.tot=ZEIT.tot;q.f++;this.verliert(id,ort);const t=durch!=null&&this.feind(durch,id)?S.L[durch]:null;
  if(t){t.k++;t.p++;if(S.art==='mann')S.M[t.m]++}else if(S.art==='jeder'&&q.p>0)q.p--;/* selbst gestuerzt */this.sag('faellt',{id,durch:t?durch:null});return true}
 verliert(id,ort){for(const[m,o]of this.S.totem.entries())if(o.bei===id){o.bei=null;o.weg=ZEIT.liegt;if(ort){o.x=ort[0];o.z=ort[1]}this.sag('totem_faellt',{m,id})}}
 heim(m){const o=this.S.totem[m];o.bei=null;o.x=this.K.totem[m][0];o.z=this.K.totem[m][1];o.weg=0;o.daheim=true}
 // Einstieg: der Platz, der von Gegnern am weitesten weg ist, mit etwas Zufall unter den besten drei
 einstieg(id,orte){const q=this.S.L[id],P=this.K.start.filter(s=>!this.A.mann||s[2]===q.m),F=Object.keys(orte).filter(k=>k!==id&&this.S.L[k]&&!this.S.L[k].tot),W=P.map(s=>{let f=1e3,e=1e3;for(const k of F){const d=hyp(orte[k][0]-s[0],orte[k][1]-s[1]);if(this.feind(id,k))f=Math.min(f,d);else e=Math.min(e,d)}return{s,w:Math.min(f,60)-(e<2.5?30:0)}}).sort((a,b)=>b.w-a.w);return W[Math.floor(this.zufall()*Math.min(3,W.filter(o=>o.w>W[0].w-12).length))].s}
 // orte: {Kennung:[x,z]} der Stehenden. Gibt Kennungen zurueck, die jetzt wieder einsteigen
 schritt(dt,orte){const S=this.S,A=this.A,zurueck=[];S.t+=dt;
  if(S.zu==='sammeln'){if(S.t>=ZEIT.sammeln){S.zu='kampf';S.t=0;for(const k in S.L)S.L[k].frisch=ZEIT.frisch;this.sag('los')}return zurueck}
  if(S.zu==='ende'){if(S.t>=ZEIT.ende&&!S.fertig){S.fertig=1;this.sag('naechste')}return zurueck}
  for(const k in S.L){const q=S.L[k];if(q.tot){q.tot=Math.max(0,q.tot-dt);if(!q.tot){q.frisch=ZEIT.frisch;zurueck.push(k)}}else if(q.frisch>0)q.frisch=Math.max(0,q.frisch-dt)}
  const da=(x,z,r)=>Object.keys(orte).filter(k=>S.L[k]&&!S.L[k].tot&&hyp(orte[k][0]-x,orte[k][1]-z)<r);
  if(S.art==='feuer'){const[x,z,r]=this.K.feuer,D=da(x,z,r),a=D.filter(k=>S.L[k].m===0).length,b=D.length-a,f=S.feuer;f.wer=a&&b?2:a?0:b?1:-1;
   // einnehmen: erst den Besitz der anderen loeschen, dann anzuenden; mehr Leute gehen schneller (hoechstens doppelt)
   if(f.wer===0||f.wer===1){const v=dt/ZEIT.feuer*Math.min(2,.5+.5*Math.max(a,b));if(f.h===f.wer)f.z=Math.min(1,f.z+v);else{f.z-=v;if(f.z<=0){if(f.h>=0)this.sag('feuer_aus',{m:f.h});f.h=f.wer;f.z=Math.min(1,-f.z);f.neu=1}}if(f.neu&&f.h===f.wer&&f.z>=1){delete f.neu;this.sag('feuer_an',{m:f.h})}}
   if(f.h>=0&&f.z>=1&&f.wer!==2&&f.wer!==1-f.h){const alt=S.M[f.h];S.M[f.h]+=dt;if(Math.floor(S.M[f.h]/10)>Math.floor(alt/10))for(const k of D)if(S.L[k].m===f.h)S.L[k].p++}}
  if(S.art==='totem')for(let m=0;m<2;m++){const o=S.totem[m];
   if(o.bei){if(orte[o.bei]){o.x=orte[o.bei][0];o.z=orte[o.bei][1]}const h=this.K.totem[1-m];if(S.totem[1-m].daheim&&hyp(o.x-h[0],o.z-h[1])<ZEIT.nimmt+.9){const id=o.bei;S.M[1-m]++;S.L[id].p+=5;this.heim(m);this.sag('totem_punkt',{m:1-m,id})}continue}
   const D=da(o.x,o.z,ZEIT.nimmt),frei=D.filter(k=>S.L[k].m===m),raub=D.filter(k=>S.L[k].m!==m);
   if(!o.daheim){o.weg-=dt;if(frei.length){S.L[frei[0]].p++;this.heim(m);this.sag('totem_heim',{m,id:frei[0]});continue}if(o.weg<=0){this.heim(m);this.sag('totem_heim',{m,id:null});continue}}
   if(raub.length){o.bei=raub[0];o.daheim=false;o.weg=0;this.sag('totem_weg',{m,id:raub[0]})}}
  this.schluss();return zurueck}
 stand(){const S=this.S;if(this.A.mann)return[Math.floor(S.M[0]),Math.floor(S.M[1])];const P=Object.entries(S.L).sort((a,b)=>b[1].p-a[1].p||a[1].f-b[1].f);return P.map(([k,q])=>[k,q.p])}
 schluss(){const S=this.S,A=this.A;let wer=null,gleich=false;if(A.mann){wer=S.M[0]>=A.ziel&&S.M[0]>S.M[1]?0:S.M[1]>=A.ziel&&S.M[1]>S.M[0]?1:null;gleich=Math.floor(S.M[0])===Math.floor(S.M[1])}else{const P=this.stand();if(P.length&&P[0][1]>=A.ziel&&(P[1]?.[1]??-1)<P[0][1])wer=P[0][0];gleich=P.length>1&&P[0][1]===P[1][1]}
  // Gleichstand am Ende: hoechstens eine Minute, der naechste Punkt entscheidet
  if(wer==null&&(S.zu==='kampf'&&S.t>=A.zeit||S.zu==='nach')){if(!gleich)wer=A.mann?(S.M[0]>S.M[1]?0:1):this.stand()[0]?.[0]??'gleich';else if(S.zu==='kampf'){S.zu='nach';S.t=0;this.sag('verlaengert');return}else if(S.t>=ZEIT.nach)wer='gleich'}
  if(wer==null)return;S.sieg=wer;S.zu='ende';S.t=0;for(const k in S.L){S.L[k].tot=0;S.L[k].frisch=0}this.sag('ende',{sieg:wer})}
 rest(){const S=this.S;return Math.max(0,Math.ceil(({sammeln:ZEIT.sammeln,kampf:this.A.zeit,nach:ZEIT.nach,ende:ZEIT.ende})[S.zu]-S.t))}}
// Karten und Arten im Wechsel: nie zweimal hintereinander dieselbe Karte
export function naechste(liste,letzte,zufall=Math.random){const L=liste.filter(o=>o.karte!==letzte?.karte);return(L.length?L:liste)[Math.floor(zufall()*(L.length||liste.length))]}
