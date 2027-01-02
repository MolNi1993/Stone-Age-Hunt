// Runden (V16): kurze Kaempfe auf eigenen Karten, allein gegen Bots oder zu mehreren. Die Regeln rechnet runde.js, die Karten stehen in karten.js,
// die Bots in rundenbots.js, die Koerper in rundenform.js. Hier: Blatt, Auf- und Abbau, Einstieg, Tod, Anzeige.
//
// Eine Runde laeuft in einer eigenen Sitzung: starte() merkt sich die Wahl in sessionStorage und laedt neu, modus.js liest daraus RUNDE. In dieser
// Sitzung gibt es keinen Clan, und nichts davon kommt in den Spielstand (speicher.js). raus() laedt wieder ohne.
import {RUNDE} from './modus.js';import {Runde,ARTEN,ZEIT,naechste} from './runde.js';import {KARTEN,IDS,mitte,punkte,halte,auswahl} from './karten.js';import {Kartenbau} from './kartenbau.js';
import {Schar} from './rundenbots.js';import {TRUPP,FARBE,Totem,Feuerplatz,Fund} from './rundenform.js';import {neuerSchild} from './schildzust.js';import {Z} from './zeichen.js';import {gestalt} from './gestalt.js';import {HALLE} from './hallenplan.js';import {kopfFrei,amFels} from './hoehle.js';
const hyp=Math.hypot,WAHL='steinzeitjagd_runde_wahl',SITZUNG='steinzeitjagd_runde',ICHB='steinzeitjagd_runde_ich',BILANZ='steinzeitjagd_runden';
const lade=(L,k)=>{try{return JSON.parse(L.getItem(k))}catch{return null}},lege=(L,k,x)=>{try{L.setItem(k,typeof x==='string'?x:JSON.stringify(x));return true}catch{return false}};
const ART=Object.keys(ARTEN),WAFFEN=['bogen','speer','axt'];// so heissen die drei Ausstattungen in runde.js
// Ausstattung: Waffen in der Hand, Vorrat, was die Werkstatt dafuer gefertigt haette
const ZEUG=[{nur:['bogen','keule'],max:{pfeil:16,speer:0,bola:0},kauf:{keule:1}},{nur:['keule','speer'],max:{pfeil:0,speer:1,bola:0},kauf:{keule:1,schild:1}},{nur:['axt','speer'],max:{pfeil:0,speer:4,bola:0},kauf:{axt:1}}];
const FUND={pfeil:6,heil:45,wieder:24},ALLEIN=8;// Sekunden sammeln, wenn sonst niemand mitspielt
let C=null,R=null,N=null,gefT=null,gefM=null,kb=null,schar=null,totems=[],feuer=null,funde=[],warte=[],ich='s1',jetzt=null,grenzeT=-9,zielT='',ende_=null,laeuft=false,heimat=null,restAlt=0;
const tx=(k,...a)=>C.t('v16.runde.'+k,...a),wahl=()=>{const w=lade(localStorage,WAHL)||{};return{art:ART.includes(w.art)?w.art:'mann',karte:IDS.includes(w.karte)?w.karte:'',w:[0,1,2].includes(w.w)?w.w:0,/* Staerke der Bots (V22); ohne eigene Wahl gilt allein die allgemeine Schwierigkeit */b:[0,1,2].includes(w.b)?w.b:C.S?.mit>0?1:C.ein.grad??1}};
let grad_=null;const grad=()=>grad_??=wahl().b;
const passt=(art,karte)=>KARTEN[karte]?.arten.includes(art),meine=()=>R?.S.L[ich];
const kampf=()=>!!R&&(R.S.zu==='kampf'||R.S.zu==='nach');

// ---------- Blaetter ----------
const reihe=(k,titel,L,an)=>`<fieldset><legend>${titel}</legend><div>${L.map(([v,x])=>`<label><input type="radio" name="runde_${k}" data-runde-wahl="${k}" value="${v}" ${String(an)===String(v)?'checked':''}><span>${x}</span></label>`).join('')}</div></fieldset>`;
const regel=art=>tx('regel.'+art,ARTEN[art].ziel);
function wahlBlatt(el){const gast=!!N?.gast,w=wahl(),karten=IDS.filter(k=>passt(w.art,k)),b=lade(localStorage,BILANZ);if(!karten.includes(w.karte))w.karte='';
 if(gast){const o=N.lage.info;el.innerHTML=`<div class="felder runden"><p>${o?tx('art.'+o.art)+' · '+tx('karte.'+o.karte):C.t('v10.netz.wartWelt')}</p>${reihe('w',tx('wahl'),WAFFEN.map((k,i)=>[i,tx('waffe.'+k)]),w.w)}<p class="messknoepfe"><button type="button" class="knopf" data-runde="los" ${o?'':'disabled'}>${C.t('v10.netz.los')}</button><button type="button" class="knopf" data-tu="optionen">${C.t('optionen')}</button></p>${N.blattteil()}</div>`;return tx('titel')}
 el.innerHTML=`<div class="felder runden"><p>${tx('text')}</p>${reihe('art','',ART.map(a=>[a,tx('art.'+a)]),w.art)}<p class="hinweis">${regel(w.art)}</p>${reihe('karte','',[['',tx('wechselnd')],...karten.map(k=>[k,tx('karte.'+k)])],w.karte)}${reihe('w',tx('wahl'),WAFFEN.map((k,i)=>[i,tx('waffe.'+k)]),w.w)}${reihe('b',C.t('v22.runden.bots'),C.t('grade').map((g,i)=>[i,g]),w.b)}
  <p class="messknoepfe"><button type="button" class="knopf" data-runde="los">${tx('starten')}</button>${RUNDE?`<button type="button" class="knopf" data-tu="optionen">${C.t('optionen')}</button><button type="button" class="knopf" data-runde="raus">${tx('menue')}</button>`:''}</p>${b?.n?`<p class="hinweis">${tx('bilanz',b.n,b.s||0)}</p>`:''}${N?.blattteil()||''}</div>`;
 return tx('titel')}
// Tafel waehrend der Runde (Tab): wer wie viele Punkte hat, dazu die Ausstattung fuer den naechsten Einstieg
const sicher=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const name=id=>id===ich?C.t('v5.personen.du'):schar?.v.leute[id]?C.name(schar.v.leute[id]):sicher(N?.nameVon(id)||'?');
export function tafel(){if(!R)return'';const S=R.S,L=Object.entries(S.L).sort((a,b)=>b[1].p-a[1].p||a[1].f-b[1].f),zeile=([id,q])=>`<tr${id===ich?' class="ich"':''}><th>${name(id)}</th><td>${q.p}</td><td>${q.k}</td><td>${q.f}</td></tr>`;
 const teil=(m,L)=>`<table class="rundentafel"${m<0?'':` style="--m:${FARBE[m].zeichen}"`}><thead><tr><th>${m<0?'':`${tx('m'+m)} <b>${Math.floor(S.M[m])}</b>`}</th><td>${tx('punkte')}</td><td>${tx('besiegt')}</td><td>${tx('gefallen')}</td></tr></thead><tbody>${L.map(zeile).join('')}</tbody></table>`;
 return`<div class="rundentafeln">${R.A.mann?teil(0,L.filter(x=>!x[1].m))+teil(1,L.filter(x=>x[1].m)):teil(-1,L)}</div>`}
function tafelBlatt(el){el.innerHTML=`<div class="felder runden"><p>${tx('art.'+R.S.art)} · ${tx('karte.'+R.S.karte)}<br><small>${regel(R.S.art)}</small></p>${tafel()}${reihe('w',tx('wahl'),WAFFEN.map((k,i)=>[i,tx('waffe.'+k)]),meine()?.w??0)}</div>`;return tx('titel')}

// ---------- Sitzung ----------
// neu laden mit der Wahl; das Aussehen kommt mit
function starte(){const w=wahl();C.sichern?.();if(!C.reiche()||!lege(sessionStorage,SITZUNG,w.art+'.'+(passt(w.art,w.karte)?w.karte:'')))return;lege(sessionStorage,ICHB,C.v5().ich||null);location.reload()}
function raus(){N?.geh();try{sessionStorage.removeItem(SITZUNG);sessionStorage.removeItem(ICHB)}catch{}location.reload()}

// ---------- Auf- und Abbau ----------
function raeume(){halleZu();for(const t of totems)t.weg();totems=[];feuer?.weg();feuer=null;for(const f of funde)f.weg();funde=[];warte=[];kb?.weg();schar?.raeume();if(C.W.grenze)C.W.grenze=null;C.W.kahl('karte',[]);C.W.kahl('runde',[]);C.J.nur=null;R=null;ende_=null;laeuft=false}
const orte=()=>{const o={},J=C.J;for(const id in R.S.L){if(id===ich){if(J.leben>0&&C.zustand()!=='tot')o[id]=[J.p.x,J.p.z]}else{const b=schar.da(id);if(b)o[id]=[b.p.x,b.p.z];else{const H=N?.figur(id);if(H)o[id]=[H.p.x,H.p.z]}}}return o};
// aus Sicht dieses Rechners: 'clan' sind der Spieler und seine Leute
const partei=id=>{const a=R.S.L[id],b=meine();return!R.A.mann?(id===ich?'clan':id):a&&b&&a.m===b.m?'clan':'gegner'};
const idVon=von=>!von?null:von===C.J?ich:von.rk||von.kopf?.rk||N?.kennung(von)||null;
// vor den Augen dessen, der gerade einsteigt: hinter der schwarzen Blende von beginne() in spiel.js. Liefert Platz und Blickpunkt
// „Die Halle“: ein eigener Grundriss im Hoehlenbau (orte.js). Beim ersten Mal wird der Fels gerechnet, danach steht er
let halle=null;
async function halleAuf(){const O=C.S.Orte;O.selbst=false;O.plan=HALLE;const R_=O.bereite();while(O.bau){O.weiter(24);await new Promise(r=>setTimeout(r,0))}halle=R_;for(let i=0;i<R_.herde.length;i++)R_.setzeHerd(i,1);const T=C.S.ton;if(T.hallBau)for(const _ of T.hallBau());T.hall(.8);T.dauer('hoehle',1,null,1.2)}
function halleZu(){if(!halle)return;for(let i=0;i<halle.herde.length;i++)halle.setzeHerd(i,0);halle.still(C.S.P);halle=null;C.S.ton.hall(0);C.S.ton.dauer('hoehle',0,null,1.2)}
async function betrete(){
 raeume();grad_=null;const[a,k]=String(RUNDE).split('.'),L=auswahl().filter(o=>(!ART.includes(a)||o.art===a)&&(!KARTEN[k]||o.karte===k)),w=wahl();
 if(N?.an)ich=N.kenn;const fern=!!N?.gast;
 if(fern)jetzt=await N.naechste();else{jetzt=runden.vorgabe||naechste(L.length?L:auswahl(),jetzt);N?.sage({art:jetzt.art,karte:jetzt.karte})}runden.vorgabe=null;
 const{S,W,J}=C,K=KARTEN[jetzt.karte],[x,z]=mitte(jetzt.karte),u=S.Uhr;
 u.beiTag=null;u.fest='klar';u.setze({tag:3,stunde:K.zeit.stunde,schnee:K.zeit.schnee?1:0,nass:0,pfu:0,tau:0});u.laeuft=0;
 if(K.boden==='wueste'){const wl=W.wl;wl.laden();for(let i=0;i<900&&wl.da!==2;i++){wl.Z.shift()?.();await new Promise(r=>setTimeout(r,8))}}
 if(K.drin)await halleAuf();else await W.springeWeich(x,z);
 // erst weiter, wenn auch der Boden der Wueste liegt, sonst steht man anfangs auf Waldboden
 if(K.boden==='wueste')for(let i=0,c={x,y:0,z};i<700&&!(W.wl.boden===1&&W.gx.uWS.value>.99);i++){W.wl.schritt(.05,c);await new Promise(r=>setTimeout(r,8))}
 (kb??=new Kartenbau(S)).stelle(jetzt.karte);
 // auf dem Eis waechst nichts
 if(K.boden==='eis')W.kahl('karte',[[x,z,112]]);
 C.v5().frei=Object.fromEntries((K.bauten||[]).map(([a,u,v,w],i)=>['r'+i,{a,x:x+u,z:z+v,w,h:1,p:'clan'}]));
 const r=new Runde(jetzt.art,jetzt.karte,punkte(jetzt.karte));let platz;
 if(fern){// der Gastgeber fuehrt die Runde: Platz und Stand kommen von ihm
  let a=null;for(let i=0;i<6&&!a&&N.gast;i++){a=await N.bin(w.w);if(a&&a.karte!==jetzt.karte){/* inzwischen ist die naechste Karte dran */runden.vorgabe=null;return betrete()}}
  if(!a){setTimeout(raus,1500);throw Error('Kein Platz in der Runde')}
  r.fern=1;r.S=a.S;Object.assign(schar.v.leute,a.leute);platz=a.p;R=r}
 else{R=r;R.beitritt(ich,{w:w.w});R.fuelle(i=>'b'+i);R.ereignisse();if(!(S.mit>0))R.S.t=ZEIT.sammeln-ALLEIN;platz=R.einstieg(ich,{})}
 const[px,pz,,yaw]=heimat=platz;return[px,pz,px-Math.sin(yaw)*9,pz-Math.cos(yaw)*9]}
function werte(){const J=C.J,w=meine()?.w??wahl().w,Q=ZEUG[w];C.st.kauf={...Q.kauf};neuerSchild(C.st);J.nur=Q.nur;J.max={...Q.max};J.maxLeben=100;Object.assign(J.werte,{bogenV:52,bogenS:1.1,zugT:1.15,speerV:26,speerS:1.1,leise:1,schutz:C.S.mit>0?.8:[.55,.8,1.1][grad()]});J.as.visible=false}
function ruesteIch(){const J=C.J;/* jeder Einstieg beginnt heil */C.v5().wunden={blut:0,bein:0,arm:0};J.lahm=0;C.ausruesten();J.mun={...J.max};J.waffe=J.nur[meine()?.w===2?1:0];J.wneu=null;J.wechsel=0;J.nahW=J.nur.includes('axt')?'axt':'keule';J.zeig()}

// ---------- Einstieg und Tod ----------
function steigEin(p){const{S,J,K}=C,q=heimat=p||R.einstieg(ich,orte());if(C.zustand()==='tot')S.ichAuf(J.maxLeben);J.setze(q[0],q[1],q[3]);J.leben=J.maxLeben;J.kraft=J.atem=100;J.roll=0;J.schuettel=0;J.lahm=0;J.taste={};J.hock=0;J.ziel=0;J.zug=0;J.wurf=0;ruesteIch();K.look.schwarz=0;K.look.rand=0;K.lumNeu=true;S.ton.spiel('horn',.35)}
function tot(art,von){if(!R)return;const J=C.J,id=idVon(von);if(R.fern){if(meine())meine().tot=ZEIT.tot;N?.faellt(id);return}if(!R.faellt(ich,id,[J.p.x,J.p.z])&&meine())meine().tot=ZEIT.tot}

// ---------- Ablauf ----------
function hoere(e){const{S}=C,m=meine()?.m??0,mein=e.m===m,laut=(k,v=.7)=>S.ton.spiel(k,v),wo=q=>q&&{x:q[0],y:S.W.boden(q[0],q[1])+.6,z:q[1]},tot=i=>{const o=R.S.totem[i];return o&&wo([o.x,o.z])},dort=(k,q,v=1)=>q&&S.ton.spiel(k,v,q),sag=(x,a='',ms)=>C.meldung(x,a,ms);
 if(e.was==='kommt'&&e.id!==ich||e.was==='wechselt'){if(R.fern){const b=schar.da(e.id);if(b)schar.frei(b)}else if(R.S.L[e.id]?.bot)stelle(e.id,e.was==='wechselt')}
 else if(e.was==='weg'){const b=schar.da(e.id);if(b)schar.frei(b);warte=warte.filter(x=>x!==e.id)}
 else if(e.was==='los'){laut('runde_start',.8);C.karte(tx('los'),regel(R.S.art),3200,'runde')}
 else if(e.was==='faellt'){if(e.id===ich)sag(e.durch?`${name(e.durch)} ${Z.angriff}`:tx('sturz',name(ich)),'boese');else if(e.durch===ich){sag(`${name(e.id)} ${Z.nieder}`,'gut');laut('fund',.4)}}
 else if(e.was==='feuer_an'){sag(tx(mein?'feuerWir':'feuerSie'),mein?'gut':'boese',4200);dort('feuer_gross_an',wo(R.K.feuer),1.3)}
 else if(e.was==='feuer_aus')dort('feuer_gross_aus',wo(R.K.feuer),1.2);
 else if(e.was==='totem_faellt')dort('totem_faellt',tot(e.m));
 else if(e.was==='totem_weg'){dort('totem_nimm',tot(e.m));if(mein){sag(tx('totemWeg'),'boese',4200);laut('horn_alarm',.45)}else{sag(e.id===ich?tx('totemIch'):tx('totemHaben'),'gut',4200);laut('fund',.7)}}
 else if(e.was==='totem_heim'){dort('totem_setz',tot(e.m));sag(tx(mein?'totemHeim':'totemHeimSie'),mein?'gut':'')}
 else if(e.was==='totem_punkt'){dort('totem_setz',wo(R.K.totem?.[e.m]),1.2);sag(tx(mein?'totemPunkt':'totemPunktSie'),mein?'gut':'boese',5000);laut(mein?'erfolg':'horn_alarm',.6)}
 else if(e.was==='verlaengert'){C.karte(tx('nach'),'',4200,'runde');laut('horn_alarm',.6)}
 else if(e.was==='ende')schluss(e.sieg);
 else if(e.was==='naechste'&&!R.fern)runden.weiter()}
function schluss(sieg){const m=meine()?.m,gut=R.A.mann?sieg===m:sieg===ich,b=lade(localStorage,BILANZ)||{n:0,s:0};b.n++;if(gut)b.s++;lege(localStorage,BILANZ,b);ende_=sieg;C.S.ton.spiel('runde_ende',.8);{const mann=R.A.mann&&sieg!=='gleich';setTimeout(()=>{if(R)C.S.ton.spiel(mann?gut?'jubel_gross':'raunen':gut?'erfolg':'niederlage',.8)},1300)}
 if(C.zustand()==='tot'&&!R.fern)steigEin();
 C.karte(sieg==='gleich'?tx('gleich'):R.A.mann?tx(gut?'sieg':'verloren'):gut?tx('siegIch'):tx('siegWer',name(sieg)),tafel(),ZEIT.ende*1e3-1500,'runde')}
const stelle=(id,neu)=>{const b=schar.da(id);if(b&&neu)schar.frei(b);if(!warte.includes(id))warte.push(id)};
function schritt(dt){
 const{S,J}=C;if(halle){kopfFrei(S,halle);amFels(S,halle)}J.unverwundbar=!kampf()||(meine()?.frisch>0)?1:0;
 // die Figur des Spielers (von hinten gesehen) traegt die Farbe seiner Mannschaft
 const g=gestalt.t,gm=R.A.mann?meine()?.m??-1:-1;if(g&&(g!==gefT||gm!==gefM)){gefT=g;gefM=gm;TRUPP.kleide(S,g,gm,ich)}
 if(R.fern){R.S.t+=dt;for(const k in R.S.L){const q=R.S.L[k];if(q.tot)q.tot=Math.max(.01,q.tot-dt);if(q.frisch>0)q.frisch=Math.max(0,q.frisch-dt)}}
 else for(const id of R.schritt(dt,orte())){if(id===ich)steigEin();else if(R.S.L[id].bot)stelle(id);else N?.platz(id,R.einstieg(id,orte()))}
 for(const e of R.ereignisse()){N?.ereignis(e);hoere(e);if(!R)return}
 // Trommel: noch eine halbe Minute, und in den letzten sechs Sekunden (letzter Schlag nach 5,4 s)
 if(R.S.zu==='kampf'||R.S.zu==='nach'){const q=R.rest();if(q!==restAlt){if(q<restAlt&&(q===30||q===6))S.ton.spiel('runde_knapp',q===30?.5:.85);restAlt=q}}else restAlt=0;
 // je Bild hoechstens ein neuer Koerper
 if(warte.length){const id=warte[0],q=R.S.L[id];if(!q||!q.bot)warte.shift();else if(!q.tot){const o=orte(),s=R.einstieg(id,o);if(schar.stelle(id,q.w,partei(id),R.A.mann?q.m:-1,s[0],s[1],Math.atan2(-Math.sin(s[3]),-Math.cos(s[3]))))warte.shift()}}
 schar.schritt(dt);
 for(const[m,t]of totems.entries()){const o=R.S.totem[m],b=o.bei&&(o.bei===ich?{p:J.p,yaw:J.yaw+Math.PI,ich:!S.J.schulter}:schar.da(o.bei)||N?.figur(o.bei));t.zeig(o,b?{p:b.p,yaw:b.yaw,ich:b.ich===true}:null)}
 feuer?.brenne(R.S.feuer.h>=0&&R.S.feuer.z>.5);
 for(const f of funde){f.schritt(dt);if(f.da&&J.leben>0&&C.zustand()==='jagd'&&hyp(J.p.x-f.x,J.p.z-f.z)<1.5)nimmFund(f)}}
function nimmFund(f){const J=C.J;if(f.art==='pfeil'){const k=J.max.pfeil?'pfeil':'speer',n=Math.min(k==='pfeil'?FUND.pfeil:2,J.max[k]-J.mun[k]);if(n<=0)return;J.mun[k]+=n;C.meldung(`+${n} ${Z[k]}`,'gut')}else{if(J.leben>J.maxLeben-4)return;J.leben=Math.min(J.maxLeben,J.leben+FUND.heil);C.meldung(Z.herz,'gut')}f.nimm(FUND.wieder);C.S.ton.spiel('fund',.6)}
// Fundstellen: seitlich der Linie zwischen den Startplaetzen, auf begehbarem Grund, fuer beide Seiten gleich
function legeFunde(){const[x,z]=mitte(jetzt.karte),W=schar.weg_,s=KARTEN[jetzt.karte].start[0],a=Math.atan2(s[1],s[0]);for(const[art,r,w]of[['pfeil',46,.95],['heil',30,1.62],['pfeil',22,-.9],['heil',56,-.75]])for(const d of[0,Math.PI]){let q=null;for(let i=0;i<40&&!q;i++){const g=a+w+d+(i%2?1:-1)*(i>>1)*.05,l=r+((i*3)%7-3),u=x+Math.cos(g)*l,v=z+Math.sin(g)*l;if([[0,0],[1.4,0],[-1.4,0],[0,1.4],[0,-1.4]].every(([e,f])=>W.geht(u+e,v+f))&&C.W.hw(u,v)>.15)q=[u,v]}if(q)funde.push(new Fund(C.S,art,q[0],q[1]))}
 // rund um Fundstellen, Totems und Feuer steht kein hohes Gras
 C.W.kahl('runde',[...funde.map(f=>[f.x,f.z,.7]),...totems.map(t=>[t.x,t.z,1.3]),...feuer?[[feuer.x,feuer.z,1.7]]:[]])}

// ---------- Was die Bots wissen muessen ----------
const auskunft={get mitte(){return mitte(jetzt.karte)},phase:()=>R?.S.zu||'sammeln',grad,schutz:id=>R?.S.L[id]?.frisch>0,eintrag:id=>R?.S.L[id]?.bot?R.S.L[id]:null,partei:id=>partei(id),farbe:q=>R.A.mann?q.m:-1,traegt:id=>!!R&&R.S.art==='totem'&&R.S.totem.some(o=>o.bei===id),
 spieler(){const{S,J}=C,L=J.an&&J.leben>0&&C.zustand()!=='tot'?[J]:[];if(S.gaeste)for(const H of S.gaeste)if(!H.tot&&H.leben>0)L.push(H);return L},
 faellt(id,von,ort){R?.faellt(id,idVon(von),ort)},
 // geht es gerade um etwas Wichtigeres als den naechsten Gegner? 0 = nein, sonst: bis zu wie vielen Metern er trotzdem ablenkt
 wichtig(o){if(!R)return 0;const S=R.S,q=S.L[o.rk];if(!q)return 0;if(S.art==='totem'){const eig=S.totem[q.m];return eig.bei?9:o.rolle==='raub'?4.2:0}if(S.art==='feuer'){const[x,z,r]=R.K.feuer;return hyp(o.p.x-x,o.p.z-z)>r*.9?9:0}return 0},
 // wohin ein Bot laeuft, der gerade niemanden sieht
 ziel(o){const S=R.S,q=S.L[o.rk],p=o.p,nah=(x,z,r)=>{for(let i=0;i<12;i++){const a=Math.random()*6.28,l=r*Math.sqrt(Math.random()),u=x+Math.cos(a)*l,v=z+Math.sin(a)*l;if(schar.weg_.geht(u,v))return{x:u,z:v}}return{x,z}};
  if(!q)return{x:p.x,z:p.z};
  if(S.art==='feuer'){const[x,z,r]=R.K.feuer;return o.platz&&hyp(o.platz.x-x,o.platz.z-z)<r?o.platz:o.platz={...nah(x,z,r*.7),halt:1.1}}
  if(S.art==='totem'){const eig=S.totem[q.m],ihr=S.totem[1-q.m],heim=R.K.totem[q.m];if(ihr.bei===o.rk)return{x:heim[0],z:heim[1],halt:.4};
   // die Haelfte raubt, wer als Waechter geboren ist, bleibt am Totem; liegt eines am Boden, holt es, wer naeher ist
   const mit=Object.keys(S.L).filter(k=>S.L[k].m===q.m&&S.L[k].bot).sort();o.rolle=mit.indexOf(o.rk)%3===2?'wache':'raub';
   if(!eig.daheim&&!eig.bei)return{x:eig.x,z:eig.z,halt:.4};if(eig.bei&&(o.rolle==='wache'||hyp(eig.x-p.x,eig.z-p.z)<45))return{x:eig.x,z:eig.z,halt:.8};
   if(o.rolle==='wache')return o.platz&&hyp(o.platz.x-p.x,o.platz.z-p.z)>2&&o.platz.w?o.platz:o.platz={...nah(heim[0],heim[1],9),halt:1.2,w:1};
   if(ihr.bei){const t=schar.da(ihr.bei)||(ihr.bei===ich?C.J:N?.figur(ihr.bei));return t?{x:t.p.x,z:t.p.z,halt:4}:nah(heim[0],heim[1],12)}return{x:ihr.x,z:ihr.z,halt:.4}}
  // Streife: dorthin, wo zuletzt gekaempft wurde, sonst quer ueber die Karte
  if(o.platz&&hyp(o.platz.x-p.x,o.platz.z-p.z)>4&&C.S.zeit<o.platz.bis)return o.platz;
  const F=Object.entries(orte()).filter(([k])=>R.feind(o.rk,k)).map(([,v])=>v),f=F.length&&Math.random()<.7?F[Math.floor(Math.random()*F.length)]:null,[x,z]=mitte(jetzt.karte);
  return o.platz={...(f?nah(f[0],f[1],16):nah(x,z,KARTEN[jetzt.karte].weite||70)),halt:1.5,bis:C.S.zeit+18}}};

export const runden={name:'runden',vorgabe:null,suchRang:4,
 bereit(ctx){C=ctx;
  if(RUNDE){// die Stammesrechnung laeuft hier nicht: was andere Teile von ihr wissen wollen, ist immer Nein
   const nein=()=>false;C.St??={v5:C.v5(),mensch:nein,feind:nein,steht:nein,welt:false,jetzt:0,tag:1,wege:{},weg:()=>null};schar=new Schar(C,auskunft)}
  document.addEventListener('input',e=>{const k=e.target.dataset?.rundeWahl;if(!k)return;const w=wahl();w[k]=k==='w'||k==='b'?+e.target.value:e.target.value;lege(localStorage,WAHL,w);grad_=null;if(k==='b')return;if(k==='w'){if(R){R.waehle(ich,w.w);if(R.fern)N?.waehle(w.w)}}else{const el=e.target.closest('.inhalt');wahlBlatt(el);el.querySelector(`[data-runde-wahl="${k}"][value="${e.target.value}"]`)?.focus()}})},
 blatt:{runden:wahlBlatt,rundentafel(el){return R?tafelBlatt(el):wahlBlatt(el)}},
 klick(b){const k=b.dataset.runde;if(!k)return!!N?.klick(b);C.S.ton.spiel('klick',.5);if(k==='raus')raus();else if(k==='los'){if(RUNDE&&N?.gast)C.runde();else if(RUNDE){const w=wahl();lege(sessionStorage,SITZUNG,w.art+'.'+w.karte);jetzt=null;runden.vorgabe=naechste(auswahl().filter(o=>o.art===w.art&&(!passt(w.art,w.karte)||o.karte===w.karte)),null);C.runde()}else starte()}return true},
 betrete,werte,tot,raus,orte,partei,kampf,steigEin,set netz(n){N=n},get netz(){return N},get laeuft(){return laeuft},
 // Stand und Ereignisse vom Gastgeber
 stand(S,E,leute){if(!R?.fern||S.karte!==R.S.karte)return;if(leute)Object.assign(schar.v.leute,leute);const alt=R.S;R.S=S;/* zwischen zwei Staenden zaehlt die eigene Uhr */if(alt.zu===S.zu&&Math.abs(alt.t-S.t)<.4)S.t=alt.t;for(const e of E){hoere(e);if(!R)return}},
 fuelle(){if(R&&!R.fern)R.fuelle(i=>'b'+i)},
 // die eigene Kennung aendert sich, wenn der Gastgeber die Runde oeffnet
 benenne(neu){if(!R||neu===ich||R.S.L[neu])return;R.S.L[neu]=R.S.L[ich];delete R.S.L[ich];for(const o of R.S.totem)if(o.bei===ich)o.bei=neu;ich=neu},
 zeichne(){const b=document.body.dataset.blatt,el=document.querySelector('#blatt .inhalt,#runden .inhalt');if(b==='runden'&&el&&!el.contains(document.activeElement?.matches?.('input[type=text]')?document.activeElement:null))wahlBlatt(el)},
 kopf:()=>R?tx('art.'+R.S.art)+' · '+tx('karte.'+R.S.karte):tx('titel'),
 weiter(){C.runde()},
 // die Verbindung war weg, dieselbe Runde laeuft noch: nur Platz und Stand neu holen
 async wieder(){const k=jetzt.karte,a=await N.bin(meine()?.w??wahl().w);if(!R||!N.gast)return;if(!a||a.karte!==k||a.S.art!==R.S.art)return C.runde();ich=N.kenn;for(const b of[...schar.L.values()])schar.frei(b);Object.assign(schar.v.leute,a.leute);R.S=a.S;N.auf();steigEin(a.p)},
 get funde(){return funde},get R(){return R},get schar(){return schar},get ich(){return ich},set ich(v){ich=v},
 // die Karte steht, der Spieler auch
 auf(){if(!RUNDE||!R)return;document.body.classList.add('runde');const[x,z]=mitte(jetzt.karte),{S,W,J}=C;
  schar.vergiss();schar.wege(x,z);ruesteIch();
  if(R.S.art==='totem')totems=[0,1].map(m=>new Totem(S,m,...R.K.totem[m]));if(R.S.art==='feuer')feuer=new Feuerplatz(S,...R.K.feuer);legeFunde();
  W.grenze=p=>{if(!R)return;let raus_=halte(jetzt.karte,p);if(p===J.p&&R.S.zu==='sammeln'){const d=hyp(p.x-heimat[0],p.z-heimat[1]);if(d>9){p.x=heimat[0]+(p.x-heimat[0])/d*9;p.z=heimat[1]+(p.z-heimat[1])/d*9}}
   if(raus_&&p===J.p&&performance.now()-grenzeT>4e3){grenzeT=performance.now();C.meldung(tx('grenze'),'boese')}};
  if(!R.fern)for(const id in R.S.L)if(R.S.L[id].bot)stelle(id);laeuft=true;N?.an&&N.auf();
  C.karte(tx('karte.'+jetzt.karte),`${tx('art.'+jetzt.art)}. ${regel(jetzt.art)}${R.A.mann?`<br>${tx('du',`<b style="color:${FARBE[meine().m].zeichen}">${tx('m'+meine().m)}</b>`)}`:''}`,5200,'runde')},
 ab(){if(RUNDE&&laeuft)raeume()},
 leere(){schar?.vergiss();warte=[]},
 bild(dt){if(laeuft&&R&&C.jagd()?.d.runde)schritt(dt)},
 // Anzeige oben links: Art, Stand und Rest der Zeit; darunter hoechstens eine Zeile, die sagt, worum es gerade geht
 ziel(){if(!R)return'';const S=R.S,s=R.rest(),uhr=`${s/60|0}:${String(s%60).padStart(2,'0')}`,q=meine();let a='',b='';
  if(S.zu==='sammeln')a=tx('sammeln',s);
  else if(R.A.mann){const M=m=>`<b style="color:${FARBE[m].zeichen}">${tx('m'+m)} ${Math.floor(S.M[m])}</b>`;a=`${M(q?.m||0)} : ${M(1-(q?.m||0))} · ${uhr}`}
  else{const P=R.stand(),i=P.findIndex(x=>x[0]===ich);a=`<b>${name(ich)} ${P[i]?.[1]??0}</b>${P[0]&&P[0][0]!==ich?` · ${name(P[0][0])} ${P[0][1]}`:P[1]?` · ${name(P[1][0])} ${P[1][1]}`:''} · ${uhr}`}
  if(q?.tot)b=tx('wieder',Math.ceil(q.tot));else if(S.art==='feuer'&&S.feuer.wer===2)b=tx('strittig');
  else if(S.art==='totem'&&q){const e=S.totem[q.m],i=S.totem[1-q.m];b=i.bei===ich?tx(e.daheim?'totemIch':'totemErst'):!e.daheim?tx('totemWeg'):i.bei?tx('totemHaben'):''}
  return`<strong>${tx('art.'+S.art)}</strong><span>${a}</span>${b?`<span>${b}</span>`:''}`},
 gefahr(){if(!R||!kampf())return[];const J=C.J;return[...schar.L.values()].some(o=>o.F===J&&hyp(o.p.x-J.p.x,o.p.z-J.p.z)<34)?[.8]:[]},
 musik(){return RUNDE&&R?['musik_pirsch']:[]},
 marken(){if(!R)return[];const L=[],S=R.S,q=meine();if(!q)return L;
  if(R.A.mann)for(const[id,o]of Object.entries(orte()))if(id!==ich&&S.L[id].m===q.m)L.push({x:o[0],z:o[1],text:'',farbe:FARBE[q.m].zeichen,rang:2});
  if(S.art==='feuer')L.push({x:R.K.feuer[0],z:R.K.feuer[1],zeichen:'brand',text:'',farbe:S.feuer.h<0?'#e9dcc0':FARBE[S.feuer.h].zeichen,rang:0});
  if(S.art==='totem')for(let m=0;m<2;m++)L.push({x:S.totem[m].x,z:S.totem[m].z,zeichen:'clan',text:'',farbe:FARBE[m].zeichen,rang:0});
  return L}};
