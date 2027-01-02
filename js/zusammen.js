// Gemeinsam spielen: Verbindung zum Server, das Blatt dazu, der Austausch zwischen Gastgeber und Gaesten. Teil am Verteiler (anschluss.js).
//
// Wird nur geladen, wenn das Spiel von unserem Server kommt (spiel.js, bau/v10/netz). Alles dazu: bau/v10/mehrspieler.md
// Der Gastgeber rechnet die Welt. Ein Gast laedt dessen Stand in eine eigene Sitzung (?gast=1, speicher.js) und schreibt nichts in seinen eigenen.
// Pakete: [an, leicht, art, …]. art 1: Zustand eines Spielers [id, mitspieler.js], art 2: Ereignis als JSON {k,…}, art 3: Tiere (mittiere.js), art 4: Streiter (mitkampf.js)
import {T} from './kern.js';import {MODUS,WEIT,SITZ} from './modus.js';import {gegen} from './gegen.js';import {echt} from './sprache.js';import {ich} from './gestalt.js';import {Mitspieler,packe,lies,LANG} from './mitspieler.js';
import {gehetzt,packeTiere,huelle,getrieben,treibAus,getroffen,gefesselt,geleint,genommen,gegeben,zerlegt,gastAn,gastAus,nimmTiere,abbild,vergiss,uhr as tierUhr} from './mittiere.js';import {WERTE} from './arten.js';
import {packeKampf,nimmKampf,kampfAn,kampfAus,dann,getroffen as streiterGetroffen,gestossen,taumelt} from './mitkampf.js';
import {unterschied,wende,kopie} from './mitstand.js';import {rittAn,nrVon} from './mitritt.js';import {geherAn,packeGeher,nimmGeher,geherWeg,geherVon} from './mitgeher.js';import {rein} from './speicher.js';import {V5} from './anschluss.js';import {STAEMME,TAL,imSatz} from './staemme.js';import {sitzlager} from './mitlager.js';
const $=s=>document.querySelector(s),V=T.Vector3,TAKT=1/15,SITZUNG='steinzeitjagd_gast',WER='steinzeitjagd_name',ART='steinzeitjagd_runde';
export const GAST=new URLSearchParams(location.search).has('gast');
const VERSION=document.querySelector('meta[name=version]')?.content||'?';
const e=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`),lade=(o,k)=>{try{return JSON.parse(o.getItem(k))}catch{return null}},merke=(o,k,x)=>{try{o.setItem(k,JSON.stringify(x));return true}catch{return false}};
const zahl=(x,m)=>Number.isFinite(x)&&Math.abs(x)<=m,punkt=(a,m)=>Array.isArray(a)&&a.length===3&&a.every(x=>zahl(x,m));
let C=null,tx=null,ws=null,id=0,wirt=false,stand='aus',grund='',haus=null,seit=0,uhrT=0,tierT=0,geherT=0,bildAlt='',ein=0,aus=0,woher=null,ort=null,bereit=false,genau=true;// woher: Adresse, Wort und Name der Verbindung; ort: wo der Gastgeber steht; bereit: der Gast hat dessen Stand; genau: die naechste Uhrzeit hart uebernehmen
const L=new Map,enc=new TextEncoder,dec=new TextDecoder,_k=new V;
const jetzt=()=>performance.now()/1000,PVP=.6;// PVP: so viel richten Spieler aneinander an

// ---------- Leitung ----------
function sende(an,leicht,art,b){if(ws?.readyState!==1)return;const p=new Uint8Array(3+b.length);p[0]=an;p[1]=leicht;p[2]=art;p.set(b,3);aus+=p.length;ws.send(p)}
const sag=(o,an=0)=>sende(an,0,2,enc.encode(JSON.stringify(o)));
function verbinde(adr,wort,name,host,wieder){
 trenne(wieder);stand='sucht';grund='';wirt=!!host;vorbei=false;woher={adr,wort,name};bereit=false;merke(localStorage,WER,name);let w;
 try{w=ws=new WebSocket(`ws://${adr}/clan`)}catch{stand='aus';grund='netz';neu();return}
 w.binaryType='arraybuffer';const uhr=setTimeout(()=>{if(stand==='sucht'&&ws===w){grund='netz';w.close()}},9000);
 w.onopen=()=>w.send(JSON.stringify({room:wort,name,version:VERSION,host:host?1:0}));
 if(wirt&&host==='clans')gegen.oeffne();
 w.onmessage=m=>{if(ws!==w)return;try{typeof m.data==='string'?raum(JSON.parse(m.data,rein)):paket(new Uint8Array(m.data))}catch(x){console.error('Netz',x)}};
 w.onclose=z=>{clearTimeout(uhr);if(ws!==w)return;const lief=stand==='da';ws=null;grund=z.code===4006?'version':z.reason||grund||(lief?'gone':'netz');
  // Ein Gast in der Welt versucht es eine Weile weiter; so lange steht dort alles still
  if(!wirt&&spielt()&&C.S.gast&&(lief||suche)&&!vorbei&&!/^(word|wait|full|version)$/.test(grund)){if(!suche){suche={bis:jetzt()+SUCHE};C.meldung(tx('wieder'),'boese',9000)}if(jetzt()<suche.bis){schluss(true);stand='sucht';suche.z=setTimeout(()=>{if(suche)verbinde(woher.adr,woher.wort,woher.name,0,true)},1500);neu();return}}
  const war=!!suche;schluss();if(lief||war)C.meldung(tx('f.'+grund),'boese',9000);neu();if(!wirt&&GAST&&(lief||war)&&C.jagd())raus()};
 neu()}
let suche=null,vorbei=false;const SUCHE=90,raus=()=>{const T_=globalThis.test;if(/^(jagd|tot|pause)$/.test(C.zustand()))T_.TU.aufgeben()};// suche: der Gast versucht, wieder hineinzukommen. vorbei: der Gastgeber hat die Runde selbst geschlossen
function geh(){if(wirt)sag({k:'ende'});trenne()}
function schluss(wieder){stand='aus';id=0;for(const p of L.values()){geherWeg(p);p.weg()}L.clear();C.S.gaeste=C.S.mitOrte=null;C.S.mitAlle=null;if(!wieder){clearTimeout(suche?.z);suche=null;C.S.mit=0;takte(false);gastAus();kampfAus();ab_=null}betten.clear();fuss=null;C.S.wartet=0;schlaeft=0;gegen.schluss()}
function trenne(wieder){const w=ws;ws=null;grund='';if(w){w.onclose=null;w.close()}schluss(wieder)}
// Taktgeber fuer ein Fenster im Hintergrund: Zeitgeber der Seite selbst bremst der Browser dort auf einen Schlag je Sekunde, ein Hilfsprogramm nicht
let uhrwerk=null;
function takte(an){if(!an){uhrwerk?.terminate();uhrwerk=null}else if(!uhrwerk)try{const u=URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'],{type:'text/javascript'}));uhrwerk=new Worker(u);uhrwerk.onmessage=()=>{C.S.mitTakt?.()};setTimeout(()=>URL.revokeObjectURL(u),5000)}catch(x){console.warn('Takt',x)}}
// Nachrichten des Servers: wer im Raum ist
function raum(o){
 if(o.t==='you'){stand='da';id=o.id;takte(true);for(const p of o.who)if(p.id!==id)kommt(p);if(!wirt){sag({k:'hallo',...figur(),...SITZ?{sitz:SITZ}:{}})}bildAlt=JSON.stringify(figur())}
 else if(o.t==='join'){kommt(o);C.meldung(tx('da',e(o.name)),'gut');C.S.ton.spiel('fund',.4)}
 else if(o.t==='leave'){const p=L.get(o.id);if(p){geherWeg(p);if(wirt)treibAus(C.S);gegen.fort(p);p.weg();L.delete(o.id);C.meldung(tx('weg',e(p.name)))}}
 C.S.mit=L.size;neu()}
function kommt(p){if(!L.has(p.id))L.set(p.id,new Mitspieler(p.id,String(p.name).slice(0,20),C.S))}
const figur=()=>({ich:ich(),ruest:C.v5().ruest?.an||{}});
// Der Stand fuer einen Gast. Jeder geht als er selbst: Aussehen und Einstellungen bleiben die eigenen
function welt(an){const J=C.J;gleiche();beete(1);const s=(C.jagd()?.d.frei&&C.Lb.sichern?.(),structuredClone(C.st));delete s.v5.ich;sag({k:'welt',modus:MODUS,st:s,uhr:uhr(),ort:[J.p.x,J.p.z,J.yaw],laeuft:!!C.jagd()?.d.frei,bilder:[...L.values()].filter(p=>p.ich).map(p=>({id:p.id,ich:p.ich,ruest:p.ruest})).concat({id,...figur()})},an)}
const uhr=()=>{const U=C.S.Uhr;return{tag:U.tag,stunde:U.stunde,schnee:U.schnee,nass:U.nass,pfu:U.pfu,tau:U.tau,zwang:U.zwang||null}};
// Der Gast folgt der Uhr des Gastgebers: kleine Abweichungen weich, grosse (Schlaf, Laden) sofort
function stelle(u){const U=C.S.Uhr;if(schlaeft||!U.an||!C.jagd()?.d.frei||!zahl(u?.tag,1e6)||!zahl(u.stunde,24))return;const d=(u.tag-U.tag)*24+u.stunde-U.stunde;U.zwang=u.zwang;if(genau||Math.abs(d)>.4){genau=false;U.setze({...u,halt:1});if(Math.abs(d)>.4)nachtDa?.()}else{U.stunde=Math.max(0,U.stunde+d*.3);if(U.stunde>=24){U.stunde-=24;U.tag++}for(const k of['schnee','nass','pfu','tau'])if(zahl(u[k],2))U[k]+=(u[k]-U[k])*.3}}

function paket(b){
 ein+=b.length;const von=b[0],art=b[2];
 if(art===1){const p=b[3];if(p===id||wirt&&p!==von)return;const q=L.get(p);if(!q||b.length<4+LANG)return;const z=lies(new DataView(b.buffer,b.byteOffset),4);if(z)q.nimm(z,jetzt());
  if(wirt&&L.size>1)for(const x of L.keys())if(x!==von)sende(x,1,1,b.subarray(3));return}
 if(art===3){if(!wirt)nimmTiere(b.subarray(3),C.Lb,jetzt());return}
 if(art===4){if(!wirt&&spielt())nimmKampf(b.subarray(3));return}
 if(art!==2)return;const o=JSON.parse(dec.decode(b.subarray(3)),rein);
 // Was Gaeste melden, prueft der Gastgeber und reicht es weiter. o.id ist dann der wahre Absender
 if(wirt){o.id=von;if(o.k==='hallo'){L.get(von)?.bild(o.ich,o.ruest||{});gegen.an?gegen.hallo(L.get(von),o):welt(von)}else if(gegen.an&&gegen.post(o,L.get(von)))return;else if(o.k==='rudel')return gehetzt(C.S,o,L.get(von)?.H);else if(o.k==='treffer')return getroffen(C.S,o,L.get(von)?.H);else if(o.k==='zerlegt')return zerlegt(C.S,C.Lb,o.nr);else if(o.k==='fest')return gefesselt(C.S,o);else if(o.k==='leine')return geleint(C.S,o,L.get(von)?.H);else if(o.k==='treib')return getrieben(C.S,o,L.get(von)?.H);else if(o.k==='nimm')return genommen(C.S,C.Lb,o.nr);else if(o.k==='gib')return gegeben(C.S,o);else if(o.k==='stand'){nachziehen(wende(C.st,o.o,true));return}else if(o.k==='beet')return beet(o);else if(KAMPF[o.k])return void(spielt()&&KAMPF[o.k](o,L.get(von)?.H));else if(o.k==='bett')return bett(von,o);else if(o.k==='phieb')return void(o.an===id?phieb(o):L.has(o.an)&&sag(o,o.an));else if(o.k==='hoch'&&o.an!==id)return void(L.has(o.an)&&sag({k:'hoch',id:von},o.an));else if(!/^(bild|schuss|hoch|sagt|ruf|geher)$/.test(o.k))return;
  if(L.size>1)for(const x of L.keys())if(x!==von)sag(o.k==='hallo'?{...o,k:'bild'}:o,x)}
 if(!wirt&&o.k==='runde')return zurRunde(o);
 if(!wirt&&gegen.post(o))return;
 if(o.k==='bild')L.get(o.id)?.bild(o.ich,o.ruest||{});
 else if(o.k==='phieb')phieb(o);
 else if(o.k==='schuss')schuss(o);
 else if(o.k==='geher'){const p=L.get(o.id);if(p?.da&&spielt())nimmGeher(p,o)}
 else if(o.k==='ruf'){const p=L.get(o.id),P=teil('pferd'),h=p?.da&&spielt()&&P?.alle().find(h=>!h.wild&&!h.mitR&&nrVon(h.pferd?.name)===o.nr);if(h)P.komm(h,p.Z.p,Array.isArray(o.p)&&o.p.length===2&&o.p.every(x=>zahl(x,1e6))?o.p:null)}
 else if(o.k==='welt'&&!wirt)ankunft(o);
 else if(o.k==='hoch')hoch(o.id);
 else if(o.k==='sagt')sagt(o);
 else if(o.k==='uhr'&&!wirt)stelle(o);
 else if(o.k==='leiterweg'&&!wirt)C.S.W.sturm?.leiterWeg();
 else if(o.k==='ende'&&!wirt)vorbei=true;
 else if(o.k==='stand'&&!wirt)empfange(o.o);
 else if(o.k==='beete'&&!wirt){const w=C.S.Ga.wasser;C.st.v4.garten=o.g;if(spielt()){C.S.Ga.laden(o.g);C.S.Ga.wasser=w}}
 else if(o.k==='nacht'&&!wirt){betten.clear();if(spielt()&&C.zustand()!=='tot'){const h=zahl(o.h,24)&&o.h>0?o.h:undefined;/* mit eigenem Clan rechnet man die Stunden selbst, solange gilt die alte Uhr */if(gegen.an)schlaeft=1;C.Lb.schlaf(o.w,h).catch(()=>{}).then(()=>{schlaeft=0;genau=true})}}
 else if(!wirt&&C.zustand()!=='menue'){const J=C.J;
  if(o.k==='biss'&&o.kid&&o.n>0&&o.n<400)dann(+o.t||0,()=>hieb(o));
  else if(o.k==='pfeil')dann(+o.t||0,()=>pfeil(o));
  else if(o.k==='satz'&&/^v5\.krieger\.zug\.\w+$/.test(o.satz))C.meldung(imSatz(C.t,o.satz,dreh(o.s)),o.art==='boese'||o.art==='gut'?o.art:'');
  else if(o.k==='ergebnis')setTimeout(()=>{try{C.Kr.ergebnis(o.erg)}catch(x){console.warn('ergebnis',x)}},700);
  else if(o.k==='biss'&&o.n>0&&o.n<400)J.schaden(o.n,String(o.art),abbild(o.nr)||(zahl(o.x,1e6)&&zahl(o.z,1e6)?{p:new V(o.x,J.p.y,o.z)}:null));
  else if(o.k==='ramm'&&punkt(o.v,30)){const r=J.reitet;if(r?.boot&&r.b){r.b.v.x+=o.v[0];r.b.v.z+=o.v[2];r.b.w=(r.b.w||0)+o.v[1];J.schuettel=Math.max(J.schuettel||0,.6);C.S.ton.spiel('treffer_holz',1,r.b.p,.7);if(o.um&&r.b.art!=='floss'&&!r.roll5)r.kipp=2}}
  else if(o.k==='stoss'&&punkt(o.v,40)){J.v.x+=o.v[0];J.v.z+=o.v[2];if(o.v[1]>0){J.v.y=o.v[1];J.boden=false}}}}

// ---------- Gemeinsamer Stand (mitstand.js) ----------
let schlaeft=0,nachtDa=null;// der Gast wartet im Dunkeln, bis die neue Uhrzeit da ist
let ab_=null,letzteKunde=0;// ab_: Abschrift des Stands, den alle haben
const spielt=()=>!!C.jagd()?.d.frei,teil=n=>V5.teile.find(x=>x.name===n),abschrift=()=>{letzteKunde=Math.max(0,...(C.st.v5.kunde||[]).map(q=>q.n));return kopie(C.st)};
// was hier neu ist, geht an die anderen
function gleiche(){if(gegen.an)return gegen.hinaus();if(!wirt&&!spielt())return;if(!ab_){ab_=abschrift();return}const O=JSON.parse(JSON.stringify(unterschied(ab_,C.st,!wirt)));if(!O.length)return;wende(ab_,O);gesendet?.(O);for(let i=0;i<O.length;i+=250)sag({k:'stand',o:O.slice(i,i+250)})}
let gesendet=null;// nur fuer Pruefungen
function empfange(O){gleiche();if(ab_)wende(ab_,O);nachziehen(wende(C.st,O))}
// Was am Stand haengt und sich nicht von selbst nachstellt. Teile werden neu aufgestellt, wenn sich ihre Liste geaendert hat
const neuAuf=n=>{const x=teil(n);if(!x)return;x.leere?.();x.auf?.()},FOLGT=[
 [/^v4\.stufe$/,()=>C.S.A.setze(C.D.v.stufe)],[/^v4\.koennen|^v4\.rang|^v5\.legenden\.tot/,()=>globalThis.test.ausruesten()],
 [/^v5\.fallen(\.-?\d+(\.zu)?)?$/,()=>neuAuf('fallen')],[/^v5\.weit\.pferde(\.-?\d+(\.(waise|gr|kalb(\.w)?))?)?$/,()=>teil('pferd')?.gleich()],
 [/^v5\.boot\.(L(\.-?\d+)?(\.segel)?|bau(\.\w+)?(\.h)?)$/,()=>teil('boot')?.gleich()],[/^v5\.gross(\.\w+)?(\.(L|zelte|felder|stufe)(\.-?\d+)?)?$/,()=>teil('grosslager')?.auf()],
 [/^v5\.gross\.[\w+]+\.(s|bau)(\.\w+)?$/,()=>teil('grosslager')?.gleich()],[/^v5\.(wall|gross\.[\w+]+(\.s)?$)/,()=>teil('befestigung')?.nach()],[/^v5\.frei(\.|$)/,()=>teil('freibau')?.nach()],
 [/^v5\.siedlung/,()=>{const s=teil('siedlung');s?.auf()}],[/^v5\.staemme\.\w+\.(tot|zerfallen|ziel)|^v5\.krieger\.lager/,()=>{const r=teil('regeln');if(r)r.umbau=true}],
 [/^v5\.welpe(\.st)?$/,()=>C.S.gast&&neuAuf('wolf')],[/^v5\.hoehle\.haende/,()=>teil('hoehle')?.auf()]];
function nachziehen(P){if(!P.length||!spielt())return;for(const[r,f]of FOLGT)if(P.some(p=>r.test(p)))try{f()}catch(x){console.error('V5 zusammen nachziehen '+r,x)}
 if(!wirt&&!gegen.an){for(const q of C.st.v5.kunde||[])if(q?.n>letzteKunde){letzteKunde=q.n;V5.ruf('kunde',q)}if(P.includes('v5.alarm')&&C.st.v5.alarm)V5.ruf('alarm',C.st.v5.alarm)}
 C.Lb.G.ziel?.()}
// Der Garten waechst beim Gastgeber; Handgriffe der Gaeste gehen einzeln zu ihm
let beetAlt='',eigenes=false;
function beete(alle){if(!wirt||gegen.an||!spielt())return;const g=C.S.Ga.sichern(),k=JSON.stringify([g.b.map(b=>[b[0],+b[1].toFixed(1),+b[2].toFixed(1)]),g.weg.length,g.weg.at(-1)]);if(k===beetAlt&&!alle)return;beetAlt=k;if(!alle&&L.size)sag({k:'beete',g})}
function lauscheGarten(){const G=C.S.Ga;for(const n of['pflanze','ernte','giesse','pfluecke']){const f=G[n];G[n]=function(...a){const r=f.apply(this,a);if(!wirt&&!gegen.an&&ws&&L.size&&!eigenes)sag({k:'beet',was:n,i:n==='pfluecke'?a[0].k:a[0],art:a[1]});return r}}}
function beet(o){const G=C.S.Ga;if(!spielt())return;if(o.was==='pfluecke'){if(typeof o.i==='number'||typeof o.i==='string')G.weg.set(o.i,G.jetzt);return}const b=G.beete[o.i];if(!b)return;
 if(o.was==='pflanze'&&!b.art&&/^(beere|wurzel|kraut|korn|eisenhut)$/.test(o.art))G.pflanze(o.i,o.art);else if(o.was==='ernte'&&b.art)G.ernte(o.i);else if(o.was==='giesse')b.f=1}

// ---------- Schlafen: Die Zeit springt erst, wenn sich alle hingelegt haben ----------
const betten=new Map,WACH=90;
function bett(wer,o){const j=jetzt();for(const[k,b]of betten)if(j-b.t>WACH||k!==id&&!L.has(k))betten.delete(k);betten.set(wer,{w:/^(morgen|abend)$/.test(o.w)?o.w:'kurz',t:j});
 const fehlt=[id,...L.keys()].filter(k=>!betten.has(k)&&(k===id||L.get(k).da));
 if(fehlt.length){const n=name(wer);sagt({t:'schlafMag',n,ohne:wer});sag({k:'sagt',t:'schlafMag',n,ohne:wer});return}
 const W=[...betten.values()].map(b=>b.w),w=W.includes('kurz')?'kurz':W.includes('abend')?'abend':'morgen';betten.clear();
 if(C.zustand()==='tot'||C.Lb.wach())return;const h=C.Lb.wielange(w);sag({k:'nacht',w,h});C.Lb.schlaf(w,h).then(()=>sag({k:'uhr',...uhr()}),()=>{})}
const name=i=>i===id?lade(localStorage,WER)||'?':L.get(i)?.name||'?';
function sagt(o){if(!/^(schlafMag|amBoden|steht)$/.test(o.t)||o.ohne===id||!spielt())return;C.meldung(tx(o.t,e(String(o.n).slice(0,20))),o.t==='amBoden'?'boese':'gut',6000)}

// ---------- Am Boden: Wer in der Naehe ist, kann aufhelfen ----------
let fuss=null;const HILFE=25,HILFWEIT=90;
function liege(j){if(C.zustand()!=='tot'){fuss=null;C.S.wartet=0;return}if(j<fuss.bis)return;const f=fuss.weiter;fuss=null;C.S.wartet=0;f()}
function hoch(wer){if(!fuss)return;if(C.S.ichAuf(C.J.maxLeben*.35)){fuss=null;C.S.wartet=0;C.meldung(tx('hoch',e(name(wer))),'gut')}}

// ---------- Kampf (mitkampf.js) ----------
const KAMPF={ktreffer:(o,H)=>streiterGetroffen(C.Kr,o,H),kstoss:(o,H)=>gestossen(C.Kr,o,H),ktaumel:(o,H)=>taumelt(C.Kr,o,H),kleiter:(o,H)=>C.S.W.wall?.kippeVon(o.n,H),krollen:(o,H)=>C.S.W.wall?.rollenVon(o.s,o.i,H),klehne:(o,H)=>C.S.W.sturm?.lehneVon(o,H),klege:(o,H)=>C.S.W.sturm?.legeVon(o,H),
 greift:(o,H)=>{if(!H||!(STAEMME.includes(o.s)||o.s==='clan'&&gegen.an))return;const P=H.partei,St=C.St;if(o.traf&&P!=='clan'&&o.s!==P&&!St.feind(P,o.s))St.aendere(P,o.s,TAL.angriff);C.Kr.greift(o.s,!!o.traf,H)},
 verschone:(o,H)=>{const w=C.Kr.L.get(o.kid);if(!w)return;if(!gegen.an)C.Kr.verschone(w);else if(H&&w.zu==='ergibt'){C.St.aendere(H.partei,w.d.stamm,TAL.verschont);C.Kr.geheHeim(w)}},
 befehl:(o,H)=>{const c=H?.partei,g=c&&c!=='clan'&&C.Kr.G.find(g=>!g.aus&&g.seiteVon(c));if(!g)return;g.bei(c).nah=!!o.nah;for(const x of g.L)if(x.d.stamm===c){x.F=null;x.denkT=0}}};
// Als Gast mit eigenem Clan heissen die Staemme beim Gastgeber anders
const dreh=s=>gegen.G&&typeof s==='string'?gegen.G.D.wort(s):s,melder=o=>sag(o.k==='greift'?{...o,s:dreh(o.s)}:o);
// Ein anderer Spieler schlaegt zu (Clan gegen Clan). Ob Deckung oder Ausweichen hilft, entscheidet sich bei dem, der getroffen wird
const gegner=p=>gegen.an&&p.da&&!p.Z.tot&&!!p.clan&&p.clan!=='clan';
function phieb(o){const J=C.J,p=L.get(o.id);if(!p||!gegner(p)||C.zustand()!=='jagd'||!zahl(o.n,400)||!(o.n>0)||Math.hypot(p.Z.p.x-J.p.x,p.Z.p.z-J.p.z)>6)return;
 J.schaden(o.n*PVP,/^(speer|keule|axt|dolch|fackel)$/.test(o.art)?o.art:'keule',p.Z);if(!zahl(o.w,3))return;const dx=J.p.x-p.Z.p.x,dz=J.p.z-p.Z.p.z,n=1/(Math.hypot(dx,dz)||1),k=J.wehrte?.(p.Z)?J.abw.art==='deckung'?1.1*o.w:0:2.2*o.w;J.v.x+=dx*n*k;J.v.z+=dz*n*k}
function hiebAuf(waffe,n,wucht,weite){const J=C.J;let b=null,bd=weite+.35;if(stand!=='da')return null;
 for(const p of L.values()){if(!gegner(p))continue;const x=p.Z.p.x-J.p.x,z=p.Z.p.z-J.p.z,d=Math.hypot(x,z),w=Math.atan2(-x,-z)-J.yaw;if(d<bd&&Math.abs(Math.atan2(Math.sin(w),Math.cos(w)))<.6&&Math.abs(p.Z.p.y-J.p.y)<2.2){bd=d;b=p}}
 if(!b)return null;const p=new V(b.Z.p.x,b.Z.p.y+1.2,b.Z.p.z);C.S.ton.spiel('treffer_fleisch',.8,p);sag({k:'phieb',an:b.id,id,n:+n.toFixed(1),art:waffe,w:wucht},wirt?b.id:0);return{w:{mitspieler:1,tot:false},zone:'Brust',p}}
// Hieb eines Streiters gegen mich: Abwehr und Ausweichen zaehlen so, wie ich sie sehe
function hieb(o){const J=C.J,w=C.Kr.L.get(o.kid),v=w?.h;if(C.zustand()!=='jagd')return;if(v&&o.r&&Math.hypot(v.p.x-J.p.x,v.p.z-J.p.z)>o.r)return;
 J.schaden(o.n,String(o.art),v||null);if(!v||!zahl(o.w,3))return;const dx=J.p.x-v.p.x,dz=J.p.z-v.p.z,n=1/(Math.hypot(dx,dz)||1),k=J.wehrte?.(v)?J.abw.art==='deckung'?1.1*o.w:0:2.2*o.w;J.v.x+=dx*n*k;J.v.z+=dz*n*k}
// Geschoss eines Streiters: Ob es mich trifft, entscheidet sich hier, alles andere beim Gastgeber
function pfeil(o){if(!/^(pfeil|speer)$/.test(o.typ)||!punkt(o.o,1e6)||!punkt(o.v,120)||!spielt())return;const v=C.Kr.L.get(o.von)?.h||null;still=true;try{C.S.Ge.neu(o.typ,_k.set(...o.o),new V(...o.v),{schaden:Math.min(160,Math.max(0,+o.s||0)),von:v,partei:dreh(String(o.partei)),netz:1});C.S.ton.spiel(o.typ==='pfeil'?'sehne':'schwung',.7,_k)}finally{still=false}}

// ---------- Schuesse ----------
let still=false;
function schuss(o){const p=L.get(o.id);if(!p||!C.jagd()?.d.frei||!/^(pfeil|speer|stein|dorn|wurfholz)$/.test(o.typ)||!punkt(o.o,1e6)||!punkt(o.v,120))return;const S=C.S;
 if(Math.hypot(o.o[0]-S.K.C.position.x,o.o[2]-S.K.C.position.z)>500)return;
 still=true;try{S.Ge.neu(o.typ,_k.set(...o.o),new V(...o.v),{schaden:wirt||gegen.an?Math.min(160,Math.max(0,+o.s||0))*(gegen.an?PVP:1):0,von:p.Z,partei:p.clan||'clan',gift:!!o.gift,brand:!!o.brand,netz:1});S.ton.spiel(o.typ==='pfeil'?'sehne':'schwung',.7,_k)}finally{still=false}}
function lausche(){const G=C.S.Ge,neu=G.neu;G.neu=function(typ,o,v,x={}){const g=neu.call(this,typ,o,v,x);if(!still&&wirt&&ws&&L.size&&x.von?.kopf)sag({k:'pfeil',von:x.von.kopf.id,partei:x.partei,t:Math.round(performance.now()),typ,o:[g.p.x,g.p.y,g.p.z],v:[g.v.x,g.v.y,g.v.z],s:g.schaden});
 if(!still&&ws&&L.size&&(x.von===C.J||x.von?.d&&!x.von.kopf&&C.S.Si.von(x.von.d.id)?.folge))sag({k:'schuss',id,typ,o:[g.p.x,g.p.y,g.p.z],v:[g.v.x,g.v.y,g.v.z],s:g.schaden,gift:g.gift?1:0,brand:g.brand?1:0});return g};
 // Pfeile der anderen stecken nur: Wen sie treffen, meldet der Schuetze selbst
 const tr=G.beiTreffer;G.beiTreffer=(w,zone,g,p,d,kn,k)=>g.netz&&WERTE[w.art]?C.S.einschlag(w,zone,p,d,k,g.typ):tr(w,zone,g,p,d,kn,k);
 // ebenso bei Menschen, sonst zaehlte derselbe Pfeil zweimal
 const me=G.beiMensch;G.beiMensch=(w,zone,g,p,d,kn,k)=>{if(!g.netz)return me(w,zone,g,p,d,kn,k);C.S.einschlag(w,zone,p,d,k,g.typ);if(w.tot)w.st?.stosse(p,d,.35);else w.T?.ruck?.(d,.7,true)}}

// ---------- Ankunft eines Gasts ----------
function ankunft(o){
 ort=punkt(o.ort,1e6)?o.ort:null;for(const b of o.bilder||[])if(b.id!==id)L.get(b.id)?.bild(b.ich,b.ruest||{});
 if(o.sitz){if(!gegen.ankunft(o)){neu();return}clearTimeout(suche?.z);const war=suche&&spielt();suche=null;genau=true;stelle(o.uhr);bereit=true;if(war){gastAn(C.S,sag,1);kampfAn(C.S,C.Kr,melder,()=>id,n=>L.get(n)?.Z);C.meldung(tx('zurueck'),'gut')}neu();return}
 const da=GAST&&lade(sessionStorage,SITZUNG);
 // nach einem Abriss mitten in der Welt: gleich weiter, ohne neu zu laden
 if(suche&&spielt()&&MODUS===o.modus){clearTimeout(suche.z);suche=null;gleiche();gastAn(C.S,sag);kampfAn(C.S,C.Kr,sag,()=>id,n=>L.get(n)?.Z);nachziehen(wende(C.st,unterschied(C.st,o.st)));const w=C.S.Ga.wasser;C.st.v4.garten=o.st.v4.garten;C.S.Ga.laden(o.st.v4.garten);C.S.Ga.wasser=w;ab_=abschrift();genau=true;stelle(o.uhr);bereit=true;C.meldung(tx('zurueck'),'gut');neu();return}
 if(da&&da.modus===o.modus&&MODUS===o.modus&&da.frisch){wende(C.st,unterschied(C.st,o.st));C.st.v4.garten=o.st.v4.garten;ab_=abschrift();merke(sessionStorage,SITZUNG,{...da,frisch:0});bereit=true;neu();return}
 const s=o.st;s.v5.ich=GAST&&da?.st?.v5?.ich||ich();if(s.v5.weit)s.v5.weit.ort=ort&&[ort[0]+2.2,ort[1]+1.4,ort[2]];s.v4.tag=o.uhr.tag;s.v4.stunde=o.uhr.stunde;
 if(!merke(sessionStorage,SITZUNG,{st:s,ein:C.ein,modus:o.modus,frisch:1,...woher})){grund='netz';trenne();neu();return}
 const u=new URL(location.href);u.searchParams.set('gast','1');u.searchParams.set('modus',o.modus);location.replace(u.href)}
// Der Gastgeber spielt gerade Runden (rundennetz.js): mit derselben Verbindung in eine Rundensitzung wechseln
function zurRunde(o){C.sichern?.();C.reiche();try{sessionStorage.setItem('steinzeitjagd_runde',o.karte?o.art+'.'+o.karte:'.');sessionStorage.setItem('steinzeitjagd_runde_ich',JSON.stringify(ich()))}catch{grund='netz';trenne();neu();return}merke(sessionStorage,'steinzeitjagd_runde_netz',woher);const u=new URL(location.href);for(const k of['gast','sitz'])u.searchParams.delete(k);location.replace(u.href)}
// mit eigenem Clan: Stand merken und die Seite an dessen Platz neu laden
function zumSitz(st,S){if(!merke(sessionStorage,SITZUNG,{st,ein:C.ein,modus:'weit',sitz:S,...woher})){grund='netz';trenne();neu();return}const u=new URL(location.href);for(const[k,x]of[['gast','1'],['modus','weit'],['sitz',S]])u.searchParams.set(k,x);location.replace(u.href)}
export function heim(){try{sessionStorage.removeItem(SITZUNG)}catch{/* gesperrt */}const u=new URL(location.href);u.searchParams.delete('gast');u.searchParams.delete('sitz');location.replace(u.href)}

// ---------- Blatt ----------
const neu=()=>{if(document.body.dataset.blatt==='netz'){const el=$('#netz .inhalt');if(el&&!el.contains(document.activeElement?.matches?.('input')?document.activeElement:null)||stand!=='aus')netz.blatt.netz(el)}
 const k=$('#menue [data-blatt=netz] small');if(k)k.textContent=stand==='da'?tx('dabei',L.size+1):''};
const runde=()=>{try{return localStorage.getItem(ART)==='clans'?'clans':'koop'}catch{return'koop'}},clanVon=i=>{if(!gegen.an)return'';const s=i===id?(wirt?null:SITZ):L.get(i)?.clan;/* beim Gast steht unter dem eigenen Platz der Clan des Gastgebers */return s&&!(!wirt&&i===1)?` <small>${gegen.stamm(s)}</small>`:''};
const leute=()=>`<ul class="nz-wer">${[[id,lade(localStorage,WER)||'?'],...[...L.values()].map(p=>[p.id,p.name])].sort((a,b)=>a[0]-b[0]).map(([i,n])=>`<li><b>${e(n)}</b>${i===id?' '+tx('du'):''}${clanVon(i)}</li>`).join('')}</ul>`;
// Was spiel.js beim Verteiler anmeldet, wenn dieses Spiel zu mehreren laufen kann
export const teile=[];
export const netz={name:'netz',
 get L(){return L},set gesendet(f){gesendet=f},get ab(){return ab_},get lage(){return{stand,grund,id,wirt,ein,aus,gast:GAST,bereit,haus,plaetze:gegen.plaetze}},gegen,waehle:s=>gegen.waehle(s),verbinde,trenne:geh,abriss(){ws?.close()},/* nur fuer Pruefungen */
 async bereit(ctx){
  C=ctx;tx=(k,...a)=>C.t('v10.netz.'+k,...a);lausche();lauscheGarten();
  gegen.leihe(C,{sag,hier:spielt,bereit:()=>bereit&&stand==='da',jetzt,L,nachziehen,neu,uhr,tx,e,name:()=>name(id)||'',art:runde,merke:zumSitz,bilder:p=>[...L.values()].filter(q=>q.ich&&q!==p).map(q=>({id:q.id,ich:q.ich,ruest:q.ruest})).concat({id,...figur()}),halt(){bereit=false;if(C.jagd())raus();C.meldung(tx('halt'),'boese',9000);neu()}});
  rittAn(C.S,teil,()=>gegen.an);geherAn(C.S,jetzt,()=>id,()=>gegen.an?C.Kr:null);C.S.mitHieb=hiebAuf;C.S.mitOrt=c=>{for(const p of L.values())if(p.da&&p.clan===c)return p.Z.p;return null};C.S.mitRuf=(name,p)=>{if(stand==='da'&&L.size&&!gegen.an)sag({k:'ruf',id,nr:nrVon(name),p:[+p.x.toFixed(1),+p.z.toFixed(1)]})};
  C.S.mitSchlaf=w=>{if(stand!=='da'||!L.size)return false;if(wirt)bett(id,{w});else sag({k:'bett',w});if(betten.size||!wirt)C.meldung(tx('schlafWarte'),'gut',6000);return true};
  C.S.mitNacht=()=>new Promise(r=>{nachtDa=r;setTimeout(r,9000)}).then(()=>nachtDa=null);
  C.S.mitAm=weiter=>{if(stand!=='da'||!L.size)return false;const n=lade(localStorage,WER)||'?',nah=[...L.values()].some(p=>p.da&&!p.Z.tot&&Math.hypot(p.Z.p.x-C.J.p.x,p.Z.p.z-C.J.p.z)<HILFWEIT);sag({k:'sagt',t:'amBoden',n,ohne:id});if(!nah)return false;fuss={weiter,bis:jetzt()+HILFE};C.S.wartet=1;C.meldung(tx('liegt'),'boese',9000);return true};
  const n=document.createElement('button');n.dataset.blatt='netz';n.innerHTML=`<span data-t="v10.netz.titel">${tx('titel')}</span> <small></small>`;$('#menue nav [data-tu=modus]').after(n);
  if(GAST){$('#menue [data-tu=modus]').hidden=true;const s=lade(sessionStorage,SITZUNG);if(s?.adr)verbinde(s.adr,s.wort,s.name)}
  try{const r=await fetch(new URL('clan/room',location.href));if(r.ok){haus=await r.json();neu()}}catch{/* nur Gast */}},
 auf(){if(ws&&stand==='da')gegen.auf()},
 ab(){if(ws&&stand==='da')gegen.ab()},
 bild(dt){
  if(!ws||stand!=='da'||!C)return;const j=jetzt(),J=C.J,spielt=!!C.jagd()?.d.frei;
  for(const p of L.values())spielt?p.schritt(dt,j):p.F&&p.weg();
  C.S.mitOrte=spielt?[...L.values()].filter(p=>p.da&&p.still<3).map(p=>p.Z.p):null;// bei Gastgeber und Gast: danach steht die Wetterfront (wetterraum.js)
  if(wirt){const G=[...L.values()].filter(p=>p.da&&p.still<3);C.S.gaeste=spielt&&G.length?G.map(p=>p.H??=Object.assign(huelle(p.Z,o=>sag(o,p.id)),{begleiter:()=>geherVon(p)})):null;if(spielt&&j-tierT>=.1){tierT=j;const h=teil('wolf')?.koerper(),wolf=h&&!gegen.an&&!h.tot&&h.T.g.visible&&C.S.gefolge.includes(h)?h:null;C.S.mitAlle=G.length&&!gegen.an?o=>{gleiche();sag(o)}:null;for(const p of G){sende(p.id,1,3,packeTiere(C.S,p.Z.p,wolf));/* auch ohne Kampf: angelehnte Leitern und abgelegtes Geraet */const zg=C.S.W.wall?.geraete?.(p.Z.p,230).length||0;if(C.Kr.L.size||C.Kr.leichen.length||zg||p.kampf){p.kampf=C.Kr.L.size+zg;sende(p.id,1,4,packeKampf(C.Kr,p.Z.p,F=>F===C.J?id:L.get(G.find(q=>q.H===F)?.id)?.id||0,p.clan||'clan'))}}}}else tierUhr(j);
  if(spielt&&j-seit>=TAKT){seit=j;const b=new Uint8Array(1+LANG);b[0]=id;packe(new DataView(b.buffer),1,J,performance.now(),C.zustand()==='tot');sende(0,1,1,b)}
  if(spielt&&L.size&&j-geherT>=.125){geherT=j;const G=packeGeher();if(G)sag({k:'geher',id,t:Math.round(performance.now()),L:G})}
  if(spielt&&fuss)liege(j);
  if(wirt&&spielt&&j-uhrT>2){uhrT=j;sag({k:'uhr',...uhr()})}
  namen(spielt)},
 hoert:{kunde(q){if(q?.n>letzteKunde)letzteKunde=q.n},/* was ich selbst ausgeloest habe, ist schon gesagt */zerlegt(w){if(ws&&!wirt&&w.mitNr){vergiss(w);sag({k:'zerlegt',nr:w.mitNr})}},sag(S,was,a){if(ws&&stand==='da')gegen.sagt(S,was,a)},bitte(was,a){if(ws&&stand==='da')gegen.bitte(was,a)}},
 selten(){if(!ws||stand!=='da')return;if(L.size){gleiche();beete()}gegen.takt();const f=JSON.stringify(figur());if(f!==bildAlt){bildAlt=f;sag({k:'bild',id,...figur()})}},
 erwacht(){if(wirt&&stand==='da'&&L.size){gleiche();sag({k:'uhr',...uhr()});uhrT=jetzt()}},
 suchRang:12,
 suche(p){if(stand!=='da')return null;for(const q of L.values())if(q.da&&q.Z.tot&&Math.hypot(q.Z.p.x-p.x,q.Z.p.z-p.z)<2.4)return{art:'reden',halten:2.5,text:tx('hilf',e(q.name)),tu:()=>{C.S.ton.spiel('fund',.6);sag({k:'hoch',an:q.id,id},wirt?q.id:0)}};return null},
 marken(){return stand==='da'?[...L.values()].filter(p=>p.da&&Math.hypot(p.Z.p.x-C.J.p.x,p.Z.p.z-C.J.p.z)>14).map(p=>({x:p.Z.p.x,z:p.Z.p.z,zeichen:'leute',text:e(p.name),farbe:'#9fd0ff'})):[]},
 blatt:{netz(el){
  const name=lade(localStorage,WER)||'',f=grund?`<p class="nz-f" role="alert">${tx('f.'+grund)}</p>`:'';let h=f;
  if(stand==='sucht')h+=`<p>${tx('warte')}</p>`;
  else if(stand==='da'){
   if(wirt)h+=`<p>${tx('offen')}</p><p class="nz-wort">${e(haus?.room||'')}</p><p class="nz-adr">${(haus?.at||[]).map(a=>`<code>http://${e(a)}:${haus.port}/</code>`).join(' ')}</p>`;
   else if(gegen.plaetze||SITZ)h+=`<p>${SITZ?tx('gastClan',echt('v5.staemme.die.'+SITZ),e(L.get(1)?.name||'?')):''}</p>${gegen.wahl()}`;
   else h+=`<p>${tx('gast',e(L.get(1)?.name||'?'))}</p>`;
   h+=`<h3>${tx('wer')}</h3>${leute()}${gegen.ruhende()}<nav>${!wirt&&bereit&&!C.jagd()?`<button data-netz="los">${tx('los')}</button>`:''}<button data-netz="geh">${tx(wirt?'schliess':'geh')}</button></nav>`}
  else{
   const adr=haus?'':location.host;
   h+=`<form class="nz"><label><span>${tx('name')}</span><input type="text" name="name" maxlength="20" autocomplete="off" value="${e(name)}"></label>`;
   if(!GAST&&haus?.open)h+=`${gegen.art()}<nav><button type="button" data-netz="oeffne">${tx('oeffne')}</button></nav><h3>${tx('oder')}</h3>`;
   h+=`<label><span>${tx('adresse')}</span><input type="text" name="adr" inputmode="url" autocomplete="off" placeholder="192.168.…:8765" value="${e(adr)}"></label><label><span>${tx('wort')}</span><input type="text" name="wort" maxlength="8" autocomplete="off" autocapitalize="characters"></label><nav><button type="button" data-netz="bei">${tx('bei')}</button>${GAST?`<button type="button" data-netz="geh">${tx('eigen')}</button>`:''}</nav></form>`;
   if(!GAST&&haus&&!haus.open)h+=`<p class="hinweis">${tx('zu')}</p>`}
  el.innerHTML=h;const F=el.querySelector('form');if(F)F.onsubmit=x=>{x.preventDefault();netz.klick(F.querySelector('[data-netz=bei]'))};return tx('titel')}},
 klick(b){
  const k=b?.dataset?.netz;if(!k)return false;const F=$('#netz form'),w=n=>F?.elements[n]?.value.trim()||'',name=w('name')||'?';C.S.ton.spiel('klick',.5);
  if(k==='oeffne'){const a=F?.elements.art?.value==='clans'&&WEIT?'clans':'koop';try{localStorage.setItem(ART,a)}catch{/* gesperrt */}if(F?.elements.segen)gegen.merkeSegen(F.elements.segen.checked);verbinde(location.host,haus.room,name,a==='clans'?a:1)}
  else if(k==='setz')gegen.waehle(b.dataset.s);
  else if(k==='frei')gegen.frei(b.dataset.s);
  else if(k==='bei'){const a=w('adr').replace(/^\w+:\/\//,'').replace(/\/.*$/,'')||location.host;verbinde(/:\d+$/.test(a)?a:a+':8765',w('wort').toUpperCase(),name)}
  else if(k==='geh'){geh();if(GAST)heim();else neu()}
  else if(k==='los')netz.los();
  document.activeElement?.blur?.();neu();return true},
 async los(){genau=true;gastAn(C.S,sag,gegen.an);if(gegen.an)gegen.los();kampfAn(C.S,C.Kr,melder,()=>id,n=>L.get(n)?.Z);await globalThis.test.starte(globalThis.test.FREI);if(ort&&MODUS==='tal')C.J.setze(ort[0]+2.2,ort[1]+1.4,ort[2])}};

// ---------- Namen ueber den Koepfen ----------
function namen(an){
 const K=C.S.K.C,b=innerWidth,h=innerHeight;let H=$('#mitnamen');if(!H){H=document.createElement('div');H.id='mitnamen';H.setAttribute('aria-hidden','true');$('#hud').append(H)}
 for(const p of L.values()){if(!p.el){p.el=document.createElement('span');p.el.textContent=p.name;H.append(p.el);const w=p.weg.bind(p);p.weg=()=>{w();if(!L.has(p.id)||!ws){p.el?.remove();p.el=null}}}
  const q=p.kopf(_k),d=q.distanceTo(K.position);q.project(K);const da=an&&p.F&&q.z<1&&q.z>-1&&d<90;p.el.hidden=!da;if(da){p.el.style.transform=`translate(-50%,-100%) translate(${((q.x+1)/2*b).toFixed(1)}px,${((1-q.y)/2*h).toFixed(1)}px)`;p.el.style.opacity=Math.min(1,(90-d)/30).toFixed(2)}}
 for(const s of[...H.children])if(![...L.values()].some(p=>p.el===s))s.remove()}
teile.push(netz,sitzlager);
