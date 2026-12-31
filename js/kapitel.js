// Kampagne: acht Kapitel im Tal, jedes fuehrt zu einer der grossen Jagden und wieder heim (V10); danach fuenf weitere (V15, kapitel2.js), zwei im Tal und drei im Weiten Land.
// Ein Kapitel ist eine Liste von Schritten, immer genau einer gilt. Stand in st.kapitel:
//  {n:1..9 (9: erzaehlt), s:Kennung des Schritts, z:{} Zaehler des Schritts, wahl:{Kapitel:Antwort}, aus, verl, neu, winter:[ab,bis], namen, runi, halvo, tag0, tote0, ende, gesehen;
//   teil:2 zweiter Teil (n 9..13, 14: erzaehlt), nemra, orrek, boot, letzt, ende2}
// Ohne st.kapitel und zu mehreren tut dieser Teil nichts, im Weiten Land nur fuer die Kapitel 11 bis 13. Sprecher haengen am Amt, nie an einer Person: jeder kann sterben.
import {WEIT,drinnen,wechsle} from './modus.js';import {dienste,istErwachsen,leute,neuePerson,namen,rolle} from './personen.js';
import {STAEMME,TAL} from './staemme.js';import {Fremdleute,Heim} from './fremdleute.js';import {gemeint} from './sippe.js';import {kennen} from './familie.js';
import {setzeWinter,setzeKampagne} from './unwetterplan.js';import {weites,zieheUm,tauscheWeit} from './speicher.js';import {RAENGE} from './rang.js';import {V5} from './anschluss.js';
import {t,fuell} from './sprache.js';import * as R from './wall.js';import {prolog} from './prolog.js';import {teil2,FREMD} from './kapitel2.js';import {naechste as naechster} from './schauplatz.js';import * as J16 from './jagden16.js';
const hyp=Math.hypot,X=(k,...a)=>t('v10.kap.'+k,...a),NACHBARN=STAEMME.filter(s=>s!=='clan');
let C=null,an=false,leute_=null,leute2=null,sp=null,direkt=false,ruheT=0,H=null;
const st=()=>C.st,v5=()=>C.v5(),K=()=>C.st.kapitel,D=()=>C.Lb.D;
export const aktiv=()=>{const k=C&&K();return!!k&&!k.aus&&!(C.S.mit>0)&&!C.S.gast&&(WEIT?k.teil===2&&k.n>=11&&k.n<=13:k.n<=(k.teil===2?10:8))};
const fertig=k=>k.teil===2?k.n>13:k.n>8;
const block=()=>Math.floor((C.S.Uhr.zeit-24)/6);// Wetter wechselt alle sechs Stunden
const stehen=()=>NACHBARN.filter(s=>C.St.steht(s)),tote=()=>Object.values(v5().leute).filter(d=>d.stamm==='clan'&&d.tot).length;
const lagerVon=s=>C.W.plaetze.find(p=>(p.stamm===s||p.id===s)&&!p.siedlung),weit=(q,r)=>!!q&&hyp(q.x-C.J.p.x,q.z-C.J.p.z)<r;
// mit wem es um die Steppe Streit gibt: wer dem Clan am wenigsten gewogen ist
const rivale=()=>{const k=K();if(k.rivale&&C.St.steht(k.rivale))return k.rivale;const L=stehen().sort((a,b)=>C.St.bez('clan',a)-C.St.bez('clan',b));return k.rivale=L[0]||null};
const mindestens=(s,n)=>C.St.setze('clan',s,Math.max(C.St.bez('clan',s),n)),hoechstens=(s,n)=>C.St.setze('clan',s,Math.min(C.St.bez('clan',s),n));
const stimmung=n=>{for(const d of leute(v5(),'clan'))if(d.id!=='du'&&istErwachsen(d))d.zu=Math.max(0,Math.min(100,d.zu+n))};
const kauf=id=>{C.st.kauf[id]=1;C.ausruesten()};
const hecke=()=>v5().wall?.clan;

// ---------- Die Geschichte ----------
// amt: mit wem zu reden ist. kosten: was dafuer noetig ist. jagd: grosse Jagd, mit: so viele kommen mit. szene: am Feuer. ok(): erfuellt.
// zahl(): [ist,soll]. wahl: Antworten. tu(antwort): was daraus folgt. start(): beim Betreten. wenn(): sonst faellt der Schritt weg. b(): zweite Fassung
const HEIM={id:'heim',szene:1},HUNGER=1.5;// so viel mehr isst der Clan im harten Winter
// eine Jagd auf die neuen Tiere, die zum Kapitel gehoert (jagden16.js): erst das Gespraech, dann laeuft sie dort; wer sie schon hinter sich hat, ueberspringt sie
const jagd16=(id,wer={amt:'jagd'})=>({id:'wild_'+id,wild:id,...wer,wenn:()=>!J16.erledigt(id),ok:()=>J16.erledigt(id)});
const KAPITEL=[
 [{id:'ankunft',amt:'aelteste'},
  {id:'alle',zahl:()=>{const L=D().sippe.filter(d=>d.id!=='du'&&d.alter>=3),n=D().fremd('du').filter(d=>d.id!=='du').length;return[L.length-n,L.length]},ok:()=>D().fremd('du').every(d=>d.id==='du')},
  {id:'hunger',amt:'feuer'},
  {id:'vorrat',n:8},
  {id:'jagd',amt:'jagd',jagd:'rentier'},HEIM],
 [{id:'stein',amt:'steinschlag',kosten:{stein:4},b:()=>!!C.st.kauf.spitzen,tu:()=>C.st.kauf.spitzen?D().gib('brand',6):kauf('spitzen')},
  {id:'kraut',amt:'heilkunde',kosten:{kraut:5},tu:()=>D().gib('salbe',2)},
  jagd16('grat'),
  {id:'jagd',amt:'jagd',jagd:'hirsch',mit:1},HEIM],
 [{id:'spuren',amt:'jagd'},
  {id:'harz',amt:'feuer',kosten:{harz:3}},
  {id:'nacht',ok:()=>dunkel()&&C.Lb.fern()<30},
  {id:'kommen',szene:1,direkt:1},
  {id:'jagd',amt:'jagd',jagd:'wolf'},
  {id:'zaun',amt:'steinschlag',kosten:{knochen:3,stein:3},b:()=>{const w=hecke();return!!w&&!!(R.grund(w,'hecke'))},tu:zaun},
  jagd16('dieb'),HEIM],
 [{id:'rauch',amt:'aelteste',wenn:()=>stehen().length>0},
  {id:'nachbar',wenn:()=>stehen().length>0,ok:()=>{const s=stehen().find(s=>weit(lagerVon(s),70));if(s)K().z.war=s;return!!s},ort:()=>stehen().map(lagerVon).filter(Boolean).sort((a,b)=>nah(a)-nah(b))[0]},
  {id:'wahl',amt:'aelteste',wenn:()=>stehen().length>0,wahl:['schenken','tauschen','staerke'],tu:a=>{for(const s of stehen())C.St.aendere('clan',s,{schenken:14,tauschen:8,staerke:-10}[a]);if(a==='schenken')D().gib('fleisch',-Math.min(4,D().hab('fleisch')))}},
  jagd16('dickicht'),
  {id:'jagd',amt:'jagd',jagd:'wisent'},HEIM],
 [jagd16('staub'),
  {id:'spur',amt:'jagd',start:()=>{const n=block();K().winter=[n+1,n+7]}},
  {id:'packen',ok:()=>D().kann(PACK)},
  {id:'hoehle',wer:'runi',jagd:'loewe',ort:()=>C.S.Orte.portal?.aussen,bereit:()=>D().kann(PACK)||K().verl,vorher:()=>{if(!K().verl)D().zahle(PACK)},nach:beitritt},HEIM],
 [{id:'rat',amt:'aelteste'},
  {id:'speere',amt:'steinschlag',kosten:{knochen:4,harz:3},b:()=>!!C.st.kauf.speere,tu:()=>C.st.kauf.speere?D().gib('brand',6):kauf('speere')},
  jagd16('ring'),
  {id:'jagd',amt:'jagd',jagd:'mammut',mit:2},HEIM],
 [{id:'bote',amt:'aelteste',b:()=>!rivale(),wahl:['frieden','bund','krieg'],start:()=>{rivale()},tu:a=>{if(a==='krieg')hoechstens(rivale(),-45)}},
  {id:'antwort',wenn:()=>/frieden|bund/.test(K().wahl[7])&&!!rivale(),ok:()=>weit(lagerVon(rivale()),32),ort:()=>lagerVon(rivale()),ende:()=>{for(const s of stehen())if(s!==rivale())C.St.aendere('clan',s,10);mindestens(rivale(),K().wahl[7]==='bund'?48:28)}},
  jagd16('nebel'),
  {id:'jagd',amt:'jagd',jagd:'nashorn',mit:2},HEIM],
 [{id:'winter',amt:'aelteste',start:()=>{const k=K();k.winter=[block()+1,1e6];k.tag8=C.S.Uhr.tag;k.tote8=tote();v5().winterHunger=HUNGER},wahl:['gleich','kinder','halb'],tu:a=>{if(a==='halb'){v5().winterHunger=.95;stimmung(-4)}if(a==='kinder')stimmung(3)}},
  {id:'krank',amt:'heilkunde',kosten:{kraut:5}},
  {id:'vorrat',n:10},
  {id:'tage',ok:()=>{const u=C.S.Uhr;return u.tag>K().tag8+2||u.tag===K().tag8+2&&u.stunde>7}},
  {id:'raub',amt:'feuer',start:()=>{const v=C.Lb.v;v.vorrat=Math.max(Math.min(3,v.vorrat),v.vorrat*.6)}},
  {id:'jagd',amt:'jagd',jagd:'baer',mit:1},
  {...HEIM,start:()=>{const k=K();k.winter=[0,block()+1];delete v5().winterHunger;setzeWinter(null)}}]];
export const JAGDID=KAPITEL.map(L=>L.find(s=>s.jagd).jagd);
const Z2=teil2({get C(){return C},jagd16,K,D,v5,X,stimmung,stehen,fuell:x=>fuell(x,worte()),weiter:()=>weiter(),springe:id=>springe(id),jetzt:()=>an?jetzt():null,namen:()=>namenVon(),datensatz:x=>datensatz(x),
 gruss:P=>{const s=faellig(P);return s?beginneRede(s,P):undefined},wahl:(P,A)=>{const s=faellig(P);if(!s)return;if(sp?.s!==s||sp.P!==P)beginneRede(s,P);A.push(...antworten().map(o=>({...o,kap:1})))},
 gerede:(x,P)=>{const L=X('gerede.'+x);return L[(C.S.Uhr.tag+P.d.id.length*3+P.d.alter)%L.length]}});
KAPITEL.push(...Z2.LISTEN);
const PACK={salbe:1,braten:1};
const nah=q=>hyp(q.x-C.J.p.x,q.z-C.J.p.z),dunkel=()=>{const h=C.S.Uhr.stunde;return h>=19.6||h<4.5};
// Dornenhecke geschenkt: der Clan baut sie selbst zu Ende (befestigung.js)
function zaun(){const w=hecke();if(w&&!R.grund(w,'hecke'))R.beginne(w,'hecke');else D().gib('fell',2)}

// ---------- Ablauf ----------
export const NEUK=(n=1)=>({n,s:null,z:{},wahl:{},tag0:C?.S.Uhr?.tag||1,neu:1});
const liste=n=>KAPITEL[n-1]||[];
const jetzt=()=>{const k=K();return aktiv()?liste(k.n).find(s=>s.id===k.s)||null:null};
function betrete(s){const k=K();k.s=s.id;k.z={};delete k.verl;sp=null;s.start?.();wetter();C.Lb.G.ziel?.();if(an)C.sichern()}
function springe(id){const L=liste(K().n);L.find(s=>s.id===K().s)?.weg?.();betrete(L.find(s=>s.id===id))}
function weiter(){const k=K(),L=liste(k.n),i=L.findIndex(s=>s.id===k.s);L[i]?.weg?.();L[i]?.ende?.();for(let j=i+1;j<L.length;j++)if(!L[j].wenn||L[j].wenn()){betrete(L[j]);return}geschafft()}
function geschafft(){const k=K(),n=k.n;C.St.ansehen('kapitel');for(const e of[...v5().feste||[]])if(e.art==='kapitel')v5().feste.splice(v5().feste.indexOf(e),1);
 C.S.ton.spiel('erfolg',.7);if(n===8&&k.teil!==2){k.ende=ausgang();k.n=9;k.s=null;k.winter=null;ruheT=3}else if(n===13){k.ende2=Z2.ausgang();k.n=14;k.s=null;delete k.gesehen;ruheT=3}else{C.meldung(X('geschafft',n),'gut',5000);k.n=n+1;k.s=null;k.neu=1;ruheT=5}
 wetter();C.Lb.G.ziel?.();C.sichern()}
function wetter(){const k=K();setzeWinter(k&&aktiv()&&k.winter||null)}
export function ausgang(){const v=v5(),L=stehen(),k=K();
 // geeint: niemand steht feindselig da, und im Mittel ueberwiegt die Freundschaft
 const b=L.map(s=>C.St.bez('clan',s));if(L.length&&(v.geeint||k.wahl[7]!=='krieg'&&Math.min(...b)>=TAL.feind/2&&b.reduce((a,x)=>a+x,0)/b.length>=5))return'geeint';
 if(L.length<NACHBARN.length||k.wahl[7]==='krieg'||k.wahl[4]==='staerke'&&L.some(s=>C.St.bez('clan',s)<=TAL.feind))return'furcht';
 return'allein'}

// ---------- Personen ----------
// Wer ein Amt ausuebt oder vertritt und gerade da ist; notfalls der Aelteste, der da ist
const wer=amt=>{const Si=C.S.Si,P=Si.mit(amt);return P&&istErwachsen(P.d)?P:[...Si.L].filter(P=>istErwachsen(P.d)&&!P.d.tot).sort((a,b)=>b.d.alter-a.d.alter)[0]||null};
const partner=s=>s.amt?wer(s.amt):s.person?C.S.Si.von(K()[s.person])||wer(s.ersatz):null;
const nameAmt=amt=>{const P=wer(amt),d=P?.d||v5().leute[dienste(v5())[amt]];return d?C.name(d):''};
const reihe=L=>L.length<2?L.join(''):L.slice(0,-1).join(t('v5.zeichen.liste'))+t('v5.zeichen.und')+L.at(-1);
const gross=s=>s.charAt(0).toUpperCase()+s.slice(1);
// die zwei, die ueber den Pass gingen. Ihre Namen stehen fest, sobald jemand von ihnen spricht; niemand im Tal heisst so
const FORT={runi:{name:'Runi',w:'f',alter:29,modell:'jaegerin',tracht:{ton:1,leder:[.92,.70,.52],weste:[.34,.24,.16,0],schmuck:['krallen']}},halvo:{name:'Halvo',w:'m',alter:43,modell:'jaeger',tracht:{ton:0,leder:[.78,.66,.56],weste:[.26,.24,.20,1],schmuck:[],bart:true}}};
const alle=()=>K()?.teil===2?{...FORT,...FREMD}:FORT;
function namenVon(){const k=K(),A=alle();k.namen??={};if(Object.keys(A).some(x=>!k.namen[x])){const da=new Set([...Object.values(v5().leute).map(d=>d.name),...Object.values(k.namen)]);for(const x in A){if(k.namen[x])continue;const F=A[x];k.namen[x]=!da.has(F.name)?F.name:namen('clan',F.w).find(n=>!da.has(n))||F.name;da.add(k.namen[x])}}return k.namen}
const datensatz=x=>H.d[x]??={id:'k_'+x,stamm:'fahrende',gr:1,leben:100,mut:.6,kraft:.6,neigung:['rede'],amt:x==='runi'?'jagd':null,seit:0,...alle()[x],name:namenVon()[x]};
function worte(){const N=namenVon(),s=stehen(),r=K().n===7&&K().rivale,o={runi:C.name({name:N.runi}),halvo:C.name({name:N.halvo}),nachbarn:reihe(s.map(s=>t('v5.staemme.die.'+s))),zahl:C.zahl(D().sippe.filter(d=>d.id!=='du').length+1),rival:r?gross(t('v5.staemme.die.'+r)):'',rivale:r?t('v5.staemme.name.'+r):''};if(K().teil===2)for(const x in FREMD)o[x]=C.name({name:N[x]});
 for(const a of['aelteste','jagd','feuer','heilkunde','steinschlag'])o[a]=nameAmt(a);return o}
// Sie kommen mit heim und gehoeren wieder zum Clan
function beitritt(){const k=K(),v=v5(),N=namenVon();for(const x in FORT){if(k[x]&&v.leute[k[x]])continue;const F=FORT[x],d=neuePerson(v,{name:N[x],w:F.w,alter:F.alter,modell:F.modell,amt:x==='runi'?'jagd':'sammeln',kraft:.62,mut:.7,seit:C.S.Uhr.tag});d.zu=55;kennen(v,d.id);C.Lb.v.geredet[d.id]=1;k[x]=d.id}}

// ---------- Gespraech ----------
const rede=s=>{if(s.wild)return{seiten:t('jagd16.'+s.wild+'.auftrag'),ja:t('jagd16.ja')};const r=X('rede.'+K().n+'.'+s.id);return s.amter?r[sp?.s===s&&sp.teil||s.amter[0]]:r},offen=s=>s.amter.filter(a=>!(K().z.L||[]).includes(a)&&wer(a));
// ist mit P jetzt etwas zu besprechen?
function faellig(P){const s=jetzt();if(!s||s.szene||s.wild&&J16.laeuft(s.wild))return null;if(s.amter)return offen(s).some(a=>wer(a)===P)?s:null;
 const id=s.wer?'k_'+s.wer:s.bei==='tr_gast'?s.bei:s.bei?'k_'+s.bei:null;if(id?P.d.id!==id:!s.amt&&!s.person||partner(s)!==P)return null;return s.kosten&&!D().kann(s.kosten)||s.kann&&!s.kann()?null:s}
const seiten=s=>{const r=rede(s),L=K().verl&&r.nochmal?[r.nochmal]:s.b?.()&&r.seitenB?r.seitenB:r.seiten;return fuell(L,worte())};
const beginneRede=(s,P)=>{sp={s,i:0,P};if(s.amter)sp.teil=offen(s).find(a=>wer(a)===P);sp.L=seiten(s);return sp.L[0]};
const zeig=()=>C.Lb.seite(sp.L[sp.i],antworten());
function antworten(){const{s,i,L}=sp,r=rede(s),{Lb}=C;
 if(i<L.length-1)return[{t:X('weiter'),f:()=>{sp.i++;zeig()}}];
 const zu={t:X('noch'),f:()=>Lb.schluss()};
 if(s.jagd){if(s.bereit&&!s.bereit())return[zu];return[{t:K().verl&&r.wieder||r.bereit||X('bereit'),f:()=>{Lb.schluss(1);aufbruch(s)}},zu]}
 if(s.zug)return[{t:`${X('ziehen')} <small>${C.t('v14.treffen.dauer',s.zug.h)}</small>`,f:()=>Z2.zieh(s.zug)},{t:X('selbst'),f:()=>Lb.schluss()}];
 if(s.auf)return[{t:X('wirGehen'),f:()=>{Lb.schluss(1);C.blatt('aufbruch')}},zu];
 if(s.amter)return[{t:r.ja||X('gut'),f:()=>{const a=sp.teil;hoerte(s,a);Lb.schluss()}}];
 if(s.wild)return[{t:r.ja,f:()=>{Lb.schluss(1);J16.beginne(s.wild)}},zu];
 if(s.wahl&&!s.b?.())return s.wahl.map(a=>({t:r[a],f:()=>{K().wahl[K().n]=a;const T_=fuell(r[a+'A'],worte());s.tu?.(a);weiter();Lb.seite(T_,[{t:X('gut'),f:()=>Lb.schluss()}])}}));
 return[{t:r.ja||X('gut'),f:()=>{if(s.kosten&&!D().zahle(s.kosten)){Lb.schluss();return}C.S.ton.spiel('fund',.5);s.tu?.();Lb.schluss();weiter()}}]}
function hoerte(s,a){const q=K().z;(q.L??=[]).push(a);C.S.ton.spiel('fund',.4);C.Lb.G.ziel?.();C.sichern();if(!offen(s).length)weiter()}
function aufbruch(s){s.vorher?.();C.sichern();C.jage(s.jagd,{mit:s.mit||0})}
// niemand vom Clan lebt mehr: Der Spieler entscheidet am Feuer selbst
const verlassen=()=>!C.S.Si.L.some(P=>istErwachsen(P.d)&&!P.d.tot);
function allein(s){if(s.kosten&&!D().kann(s.kosten))return;if(s.wild){if(!J16.laeuft(s.wild))J16.beginne(s.wild);return}if(s.jagd){aufbruch(s);return}if(s.zug){Z2.zieh(s.zug);return}if(s.auf){C.blatt('aufbruch');return}if(s.kosten)D().zahle(s.kosten);if(s.wahl&&!s.b?.()){K().wahl[K().n]=s.wahl[0];s.tu?.(s.wahl[0])}else s.tu?.();C.karte(nameK(K().n),X('allein'));weiter()}

// ---------- Hoehle ----------
function hoehle(dt){const s=jetzt(),da=s?.wer&&C.S.Orte.innen;leute_.schritt(dt);
 if(!da){for(const P of[...leute_.M.values()])leute_.weg(P);return}
 const h=C.S.Orte.raum?.herde?.[0];if(!h)return;const f=v5().hoehle?.feuer;if(f)f[0]=Math.max(f[0],4);
 if(!H.o){const L=platzAm(h);if(L.length<2)return;const o=new Heim(C.S,'hoehle',{x:h.x,z:h.z,wege:null,ort:n=>n,zelt:()=>'zelt1'});o.gruss=()=>beginneRede(jetzt());o.wahl=(P,L)=>{const s=faellig(P);if(!s)return;if(sp?.s!==s)beginneRede(s);L.push(...antworten())};H.o=o;H.L=L}
 Object.keys(FORT).forEach((x,i)=>{const d=datensatz(x);if(leute_.von(d.id))return;const[a,b]=H.L[i],yaw=Math.atan2(h.x-a,h.z-b),P=leute_.hole(d,H.o,a,b,yaw);if(!P)return;P.gast='kapitel';if(P.huelle){P.huelle.sicher=1;P.huelle.nurVon=P.huelle/* die Geschichte braucht sie lebend */}if(x==='halvo')P.stumm=1;P.stelle({ort:{x:a-h.x,z:b-h.z,yaw},tat:'boden'});P.befehl=P.ziel})}
// zwei Plaetze am Feuer, auf ebenem Boden und nicht nebeneinander
function platzAm(h){const O=C.S.Orte.raum,L=[];for(const r of[1.35,1.6,1.2])for(let i=0;i<16&&L.length<2;i++){const w=i*Math.PI/8,x=h.x+Math.sin(w)*r,z=h.z+Math.cos(w)*r;if(!O.raumBei(x,z)||Math.abs(O.boden(x,z)-O.boden(h.x,h.z))>.16||O.nass(x,z)>0||O.decke(x,z)-O.boden(x,z)<1.7||L.some(q=>hyp(q[0]-x,q[1]-z)<1.3))continue;L.push([x,z])}return L}

// ---------- Szene am Feuer (feste5.js ruft) ----------
// Zeilen [Person oder null, Text]; Zeilen, deren Bedingung nicht gilt oder deren Sprecher fehlt, entfallen
export function drehbuch(F,n){const k=K();if(!k)return[];const[kap,id]=n.split(':'),L=X('szene.'+kap+'.'+id),w=worte(),e=kap==='8'?ausgang():'',wahl=k.wahl[kap]||(kap==='7'?'leer':'');if(!Array.isArray(L))return[];
 const gilt=b=>!b||b.split('|').includes(wahl)||b===e||b===(tote()>(k.tote8||0)?'tote':'alle')&&kap==='8';
 const R_=x=>x==='kind'?F.L.find(R=>rolle(R.P.d)==='kind'):FORT[x]||FREMD[x]?F.L.find(R=>R.P.d.id===k[x]):F.L.find(R=>R.P===wer(x));
 return L.filter(z=>gilt(z[2])).map(([x,text])=>[R_(x),fuell(text,w)]).filter(z=>z[0])}

// ---------- Blatt „Kapitel“ und Schluss ----------
const kn=(a,text,haupt)=>`<button class="knopf${haupt?' kap-haupt':''}" data-kap="${a}">${text}</button>`;
const gespielt=()=>!!C.st.offen||Object.keys(C.st.best).length>0||C.Lb.v.tag>1||!!C.Lb.v.geredet.oruna;
const nameK=n=>n>8?X('titelB')[Math.min(n,13)-9]:t('jagd.'+JAGDID[n-1]).titel,einstieg=()=>Math.min(C.st.offen||0,7)+1;
// die Jagden des Jagdmeisters, die schon geschafft sind, klein darunter
const getan=()=>{const w=J16.stand(K()),L=w?Object.keys(w.tot):[];return L.length?`<p class="klein kap-jagden">${t('jagd16.getan',L.map(id=>t('jagd16.'+id+'.titel')).join(' · '))}</p>`:''};
export function kopf(){if(!C||C.S.mit>0||C.S.gast||WEIT&&K()?.teil!==2)return'';const k=K(),B=X('blatt'),w=weites();let x='',b=[];
 if(WEIT){if(fertig(k))x=t('v10.kap.blatt.fertig',X('ende.'+(k.ende2||'weg')));else if(k.aus){x=t('v10.kap.blatt.ruht',k.n);b=[kn('an',B.an,1)]}else{x=t('v10.kap.blatt.laeuft',k.n,nameK(k.n));b=[kn('jetzt',B.jetzt,1),kn('aus',B.aus)]}return`<div class="kap-kopf"><p>${x}</p><div>${b.join('')}</div>${getan()}</div>`}
 if(!k){x=B.neu;const n=einstieg();b=[kn('neu',t('v10.kap.blatt.ab',n),1),...n>1?[kn('vorn',B.vorn)]:[]];if(n===1)b=[kn('vorn',X('neu'),1)]}
 else if(fertig(k)){x=t('v10.kap.blatt.fertig1',X('ende.'+(k.ende||'allein')));b=[kn('teil2',B.teil2,1),kn('aufbruch',X('aufbruch.knopf')),kn('vorn',B.nochmal)]}
 else if(k.aus){x=t('v10.kap.blatt.ruht',k.n);b=[kn('an',B.an,1)]}
 else{x=t('v10.kap.blatt.laeuft',k.n,nameK(k.n));b=[kn('jetzt',B.jetzt,1),kn('aus',B.aus)]}
 b.push(prolog.knopf());
 if(w.davor)b.push(kn('tausch',X('aufbruch.tausch')+` <small>${t('v10.kap.aufbruch.tauschT',w.davor.tag,w.davor.leute)}</small>`));
 return`<div class="kap-kopf"><p>${x}</p><div>${b.join('')}</div>${getan()}</div>`}
// die Karte der laufenden Jagd fuehrt ins Tal
export const karteFuer=i=>aktiv()&&K().n===i+1&&!C.st.best[JAGDID[i]];
const blaetter={
 kapitelende(el){const k=K(),e=k?.ende||'allein',u=C.S.Uhr,r=t('v5.rang.name.'+RAENGE[v5().stand].id);
  el.innerHTML=`<div class="kap-ende"><h3>${X('ende.'+e)}</h3><p>${X('ende.'+e+'T')}</p><dl><div><dt>${X('ende.tage')}</dt><dd>${C.zahl(Math.max(1,u.tag-(k?.tag0||1)+1))}</dd></div><div><dt>${X('ende.leute')}</dt><dd>${C.zahl(D().sippe.filter(d=>d.id!=='du').length+1)}</dd></div><div><dt>${X('ende.rang')}</dt><dd>${r}</dd></div><div><dt>${X('ende.tote')}</dt><dd>${C.zahl(tote())}</dd></div></dl><nav>${kn('teil2',X('blatt.teil2'),1)}${kn('aufbruch',X('aufbruch.knopf'))}${kn('bleiben',X('ende.bleiben'))}</nav></div>`;return nameK(8)},
 kapitelende2(el){const k=K(),e=k?.ende2||'weg',u=C.S.Uhr;
  el.innerHTML=`<div class="kap-ende"><h3>${X('ende.'+e)}</h3><p>${X('ende.'+e+'T')}</p><dl><div><dt>${X('ende.tage')}</dt><dd>${C.zahl(Math.max(1,u.tag-(k?.tag0||1)+1))}</dd></div><div><dt>${X('ende.leute')}</dt><dd>${C.zahl(D().sippe.filter(d=>d.id!=='du').length+1)}</dd></div><div><dt>${X('ende.rang')}</dt><dd>${t('v5.rang.name.'+RAENGE[v5().stand].id)}</dd></div><div><dt>${X('ende.tote')}</dt><dd>${C.zahl(tote())}</dd></div></dl><nav>${kn('bleiben',X('ende.weiter'),1)}</nav></div>`;return nameK(13)},
 aufbruch(el){const A=X('aufbruch'),w=weites();
  el.innerHTML=`<div class="kap-ende"><p>${A.text}</p><p>${A.tal}</p>${mitGeschichte(K())?`<p>${A.geschichte}</p>`:''}${w.jetzt?`<p class="kap-achtung">${t('v10.kap.aufbruch.schon',w.jetzt.tag,w.jetzt.leute)}</p>`:''}${w.jetzt&&w.davor?`<p class="kap-achtung">${t('v10.kap.aufbruch.weg',w.davor.tag,w.davor.leute)}</p>`:''}<nav>${kn('auf',A.ja,1)}${kn('bleiben',A.nein)}</nav></div>`;return A.titel}};
// Der Clan zieht um: eine Abschrift des Stands wird der neue Stand im Weiten Land, das Tal bleibt, wie es ist
// Mitten im zweiten Teil zieht die Geschichte mit und beginnt dort mit Kapitel 11
const mitGeschichte=k=>k?.teil===2&&k.n===10&&k.s==='aufbruch';
export function abschrift(){const s=structuredClone(C.st),v=s.v5,k=s.kapitel;delete s.kapitel;if(mitGeschichte(k))s.kapitel={...k,n:11,s:null,z:{},neu:1,winter:null,letzt:null,...k.wild?{wild:{jetzt:null,s:0,z:{},O:{},tot:{...k.wild.tot}}}:{}};v.talGeeint=v.geeint||null;v.geeint=null;v.zuege=[];v.kaempfe=[];v.feste=[];v.alarm=null;delete v.winterHunger;delete v.leib;v.umzug=1;return s}
const gefahr=()=>{const v=v5();return!!v.alarm||v.kaempfe.some(k=>k.a==='clan'||k.b==='clan')||v.zuege.some(z=>z.spieler||z.ziel==='clan'&&z.zu!=='heim')};
function ziehUm(){if(gefahr()){C.meldung(X('aufbruch.jetztNicht'),'boese',5000);return}C.Lb.sichern();C.sichere();if(!zieheUm(abschrift(),C.ein)){C.meldung(X('aufbruch.voll'),'boese',9000);return}wechsle('weit')}

export const kapitel={name:'kapitel',suchRang:19,aktiv,kopf,karteFuer,drehbuch,ausgang,abschrift,KAPITEL,Z2,get leute2(){return leute2},get jetzt(){return jetzt()},weiter,wer,
 // im Grossen Treffen hat die Gastgeberin ein eigenes Gespraech (treffen.js)
 gruss5(P){const s=an&&aktiv()&&faellig(P);return s&&s.bei?beginneRede(s,P):undefined},
 wahl5(P,L){const s=an&&aktiv()&&faellig(P);if(!s||!s.bei)return false;if(sp?.s!==s||sp.P!==P)beginneRede(s,P);L.push(...antworten());return true},
 bereit(ctx){C=ctx;ctx.Kap=this;setzeKampagne(()=>!WEIT&&aktiv());leute2=new Fremdleute(ctx.S);leute2.beiTreffer=()=>{};leute2.beiTod=()=>{};Z2.bereit(leute2);H={d:{},o:null,L:[]};leute_=new Fremdleute(ctx.S);leute_.beiTreffer=()=>{};leute_.beiTod=()=>{};wetter()},
 auf(){an=true;sp=null;direkt=false;ruheT=3.5;H.o=null;
  // Ein neues Spiel beginnt mit der Geschichte, ein gespieltes Tal bleibt, wie es war
  if(!K()&&!WEIT&&!(C.S.mit>0)&&!C.S.gast&&!gespielt())C.st.kapitel=NEUK();Z2.auf();wetter()},
 ab(){Z2.leere();leute2?.leer();an=false;sp=null;setzeWinter(null)},
 leere(){Z2.leere();leute2?.leer();leute_?.leer();if(H)H.o=null},
 schritt(dt){if(!an)return;if(!WEIT&&(aktiv()||leute_.M.size))hoehle(dt);if(K()?.teil===2){Z2.schritt(dt);if(leute2.M.size)leute2.schritt(dt)}},
 selten(){if(!an)return;const k=K();if(!k||k.aus||C.S.mit>0)return;ruheT-=.5;const Fe=V5.teile.find(x=>x.name==='feste');
  if(fertig(k)){if(!k.gesehen&&ruheT<0&&Fe?.ruhig(60)){k.gesehen=1;C.blatt(k.teil===2?'kapitelende2':'kapitelende')}return}
  if(!aktiv())return;
  if(!k.s||!jetzt()){const s=liste(k.n).find(s=>!s.wenn||s.wenn());betrete(s)}
  if(k.neu&&ruheT<=0&&(!Fe||Fe.ruhig(400))){delete k.neu;C.karte(nameK(k.n),`<b class="kap-nr">${X('nr',k.n)}</b><br>${k.n>8?X('karteB')[k.n-9]:X('karte')[k.n-1]}`,7000,'kapitel');C.S.ton.spiel('horn_fest',.35);C.sichern()}
  const s=jetzt();if(!s)return;
  if(s.jagd&&direkt){direkt=false;if(C.zustand()==='jagd'&&!v5().alarm){aufbruch(s);return}}
  if(s.szene){const n=k.n+':'+s.id;if(!v5().feste.some(e=>e.art==='kapitel'&&e.n===n))Fe?.plane({art:'kapitel',n})}
  if(k.teil===2){Z2.selten();if(jetzt()!==s)return}
  if(!C.Lb.rede&&(s.n?(k.z.n||0)>=s.n:s.amter?!D().sippe.some(d=>d.id!=='du'&&istErwachsen(d))/* niemand mehr da, dem man zuhoeren koennte */:s.ok?.()))weiter()},
 gruss(P){if(!an||P.fremd)return;const s=faellig(P);return s?[beginneRede(s,P)]:undefined},
 wahl(P,L){if(!an||P.fremd)return;const s=faellig(P);if(!s)return;if(sp?.s===s&&sp.P===P)L.push(...antworten().map(o=>({...o,kap:1})));else L.push({t:`<b>${X('weiter')}</b>`,kap:1,auch:1,f:()=>{beginneRede(s,P);zeig()}})},
 suche(p){if(!an)return null;if(leute2?.M.size){const P=naechster(leute2,C.J);if(P)return{art:'reden',rang:20,wer:P,wert:gemeint(C.J,P,2.6),text:C.t('tun.reden',C.name(P.d)),tu:()=>C.Lb.sprich(P)}}
  const q=Z2.suche(p);if(q)return q;if(!aktiv())return null;const s=jetzt();if(!s)return null;
  if(s.wer&&leute_.M.size){const P=leute_.naechste(C.J);if(P)return{art:'reden',rang:20,wer:P,wert:gemeint(C.J,P,2.6),text:C.t('tun.reden',C.name(P.d)),tu:()=>C.Lb.sprich(P)}}
  if((s.amt||s.person||s.jagd&&!s.wer)&&!(s.wild&&J16.laeuft(s.wild))&&!drinnen(p)&&C.Lb.fern()<3.4&&verlassen()&&(!s.kosten||D().kann(s.kosten)))return{art:'reden',rang:19,text:s.jagd?X('aufbrechen'):zielText(s),tu:()=>allein(s)};
  return null},
 ziele(){const s=an&&jetzt();return s&&!(s.wild&&J16.laeuft(s.wild))?[{text:zielText(s),kapitel:1,art:'kapitel'}]:[]},
 marken(){const s=an&&jetzt();if(!s||s.wild&&J16.laeuft(s.wild)/* die Jagd zeigt selbst, wohin */)return[];let q=null;if(s.amter)return offen(s).map(wer).filter(P=>P&&!P.t.weit).map(P=>({x:P.t.g.position.x,z:P.t.g.position.z,zeichen:'ziel',farbe:'#ffb84d',text:''}));
  if(s.ort)q=s.ort();else if((s.amt||s.person)&&(!s.kosten||D().kann(s.kosten))){const P=partner(s);q=P&&!P.t.weit?P.t.g.position:null}else if(s.szene)q={x:C.W.lager[0],z:C.W.lager[1]};return q?[{x:q.x,z:q.z,zeichen:'ziel',farbe:'#ffb84d',text:s.ort?String(Math.round(nah(q))):''}]:[]},
 blatt:blaetter,
 klick(b){const a=b.dataset.kap;if(!a)return false;const k=K();C.S.ton.spiel('klick',.5);
  if(a==='jetzt'){C.los();return true}
  if(a==='bleiben'){C.los();return true}
  if(a==='aufbruch'){C.zeige('aufbruch');return true}
  if(a==='teil2'){k.teil=2;k.n=9;k.s=null;k.z={};k.neu=1;k.winter=null;delete k.aus;k.gesehen=1;ruheT=2;wetter();C.sichere();C.los();return true}
  if(a==='auf'){ziehUm();return true}
  if(a==='tausch'){if(!tauscheWeit())C.meldung(X('aufbruch.voll'),'boese',9000);C.zeige('jagden');return true}
  if(a==='aus'){jetzt()?.weg?.();k.aus=1;C.st.v5.feste=(v5().feste||[]).filter(e=>e.art!=='kapitel');delete v5().winterHunger}
  else if(a==='an'){delete k.aus;if(k.n===8&&k.s!=='heim'&&k.tag8)v5().winterHunger=k.wahl[8]==='halb'?.95:HUNGER}
  else{C.st.kapitel=NEUK(a==='neu'?einstieg():1);delete v5().winterHunger;C.st.v5.feste=(v5().feste||[]).filter(e=>e.art!=='kapitel')}
  wetter();C.sichere();C.zeige('jagden');return true},
 // aus spiel.js: vor der Heimkehr (noch im Dunkeln, die Sippe steht noch nicht) und danach
 vorHeim(id,sieg){const s=jetzt();if(s?.jagd!==id)return 0;if(sieg)s.nach?.();return s.wer&&!sieg?1.5:4},
 heimkehr(id,sieg){const s=jetzt();if(s?.jagd!==id)return;if(sieg){weiter();return}K().verl=1;if(s.wer){const a=C.S.Orte.portal?.aussen;if(a)C.J.setze(a.x,a.z,a.yaw)}C.Lb.G.ziel?.();C.sichern()},
 hoert:{
  gespraech(d){sp=null;an&&jetzt()?.hoert?.gespraech?.(d)},
  erlegt(e){an&&jetzt()?.hoert?.erlegt?.(e)},
  vorrat(m){const s=an&&jetzt();if(s?.n){const k=K();k.z.n=Math.min(s.n,(k.z.n||0)+m);C.Lb.G.ziel?.()}},
  szene(e){if(e.art!=='kapitel')return;const s=jetzt();if(!s||e.n!==K().n+':'+s.id)return;const d=s.direkt;weiter();direkt=!!d}}};
const ZAHLT=(a,n)=>`<b>${a}/${n}</b>`;
function zielText(s){if(s.wild){const P=s.bei?null:wer(s.amt);return s.bei?t('jagd16.hin',C.name({name:namenVon()[s.bei]}),t('jagd16.'+s.wild+'.titel')):P?t('jagd16.hin',C.name(P.d),t('jagd16.'+s.wild+'.titel')):X('allein')}
 const k=K(),w=worte(),id=s.zielt?.()||s.id,z=fuell(X('ziel.'+k.n+'.'+id),w);
 if(s.wer&&!s.bereit())return fuell(X('ziel.5.packen'),w);
 if(s.n)return`${z} ${ZAHLT(Math.floor(k.z.n||0),s.n)}`;
 if(s.amter)return`${z} ${ZAHLT((k.z.L||[]).length,s.amter.length)}`;
 if(s.zahl&&id===s.id)return`${z} ${ZAHLT(...s.zahl())}`;
 if(s.kosten&&!D().kann(s.kosten)){const E=Object.entries(s.kosten);return`${z} ${E.map(([a,n])=>`${E.length>1&&C.Fr?.ware?C.Fr.ware(a)+' ':''}${ZAHLT(Math.min(n,D().hab(a)),n)}`).join(' · ')}`}
 if(s.amt&&!s.ort){const P=wer(s.amt);if(!P)return X('allein');if(P.t.weit&&P.tat==='schlaf')return X('schlaeft',C.name(P.d));if(s.kosten)return X('hin',C.name(P.d))}
 return z}
