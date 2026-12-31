// Spielablauf: Menue, Jagden, Anzeige, Werkstatt
import {T,U,Q,STUFEN,REGLER,SOFORT,werteVon,lader,VIERK,paket4k} from './kern.js';import {Messung,messe,vorschlag} from './messung.js';import {Buehne,uInst,WERTE} from './buehne.js';import {schrift,Z} from './zeichen.js';import {Form,C as FA,v3,teil} from './form.js';
import {SPRACHEN,finde,waehle,sprache,t,satz,fuell,tastatur,zahl} from './sprache.js';import {Leben,nameVon,amtVon} from './lagerleben.js';import {wirke} from './koennen.js';
import {V5} from './anschluss.js';import {regeln} from './regeln.js';import {RAENGE} from './rang.js';import {Koerper} from './koerper.js';
import {gefallen} from './lagerleben.js';import {befestigung} from './befestigung.js';import {freibau} from './freibau.js';import {sturm} from './sturm.js';import {grosslager} from './grosslager.js';import {glaube} from './glaube.js';import {legenden} from './legenden.js';import {wettkampf} from './wettkampf.js';import {unterwegs} from './unterwegs.js';import {geschichten} from './geschichten.js';import {haendler} from './haendler.js';import {boot} from './boot.js';import {inseln} from './inseln.js';import {schollen} from './schollen.js';import {wuestenhitze} from './durst.js';import {harpune} from './harpune.js';import {robben} from './robben.js';import './lauern.js';import {krokodile} from './krokodil.js';import {giftwunde} from './gifttiere.js';import {uferwild} from './uferwild.js';import {rat} from './rat.js';import {treffen} from './treffen.js';import {seefahrer} from './seefahrer.js';import {fremde} from './fremde.js';import {krieger} from './krieger.js';import {blaetter5} from './blaetter5.js';import {graeber} from './graeber.js';import {wolf} from './wolf.js';import {fallen} from './fallen.js';import {hoehle} from './hoehle.js';import {tiefe} from './tiefe.js';import {eingabe,Ein,mobil,sperren,entsperren} from './eingabe.js';
import {begleiter,rolle} from './personen.js';import {siedlung} from './siedlung.js';import {stand,ablage,reiche} from './speicher.js';import {WEIT,wechsle} from './modus.js';import {wildnis} from './wildnis.js';import {pferd} from './pferd.js';import {brand} from './brand.js';import {unwetter} from './unwetter.js';import {landkarte} from './landkarte.js';import {ruestung} from './ruestung.js';import {balken} from './balken.js';import {nahkampf,NAH} from './nahkampf.js';import {gestalt} from './gestalt.js';import {jagdtrupp} from './jagdtrupp.js';import {durch} from './haut.js';
import * as Anzeige from './anzeige.js';import {kapitel} from './kapitel.js';import {prolog} from './prolog.js';import {staende} from './staende.js';import {dank} from './dank.js';
// Zeichen in die Seite setzen
for(const[q,n]of Object.entries({'.leben .z':'herz','.kraft .z':'lunge','.luft .z':'luft','#auge .z':'auge','#windz .z':'wind','[data-w=bogen] .z':'bogen','[data-w=speer] .z':'speer','[data-w=fackel] .z':'fackel','[data-w=keule] .z':'keule','[data-w=bola] .z':'bola','.heil .z':'salbe'}))document.querySelectorAll(q).forEach(e=>e.innerHTML=Z[n]);
const $=s=>document.querySelector(s),V=T.Vector3,kl=T.MathUtils.clamp,zf=(a,b)=>a+Math.random()*(b-a);
// ---------- Speicher ----------
// lesen, schreiben, Sicherung vom Morgen und zweites Fenster: speicher.js
const ein={stufe:null,eigen:{},rate:0,maus:1,alles:.85,musik:.55,fov:72,umschalt:false,schwank:true,schrift:1,blut:true,yinv:false,grad:1,auto:true,sprache:null,tipp:1,padm:1,links:false,vib:true,voll:true,balken:true,schulter:false,tex4k:false,...stand.ein};
const st={offen:0,fleisch:0,fell:0,knochen:0,kauf:{},best:{},frei:false,...stand.st};
const sichere=()=>ablage.sichere({ein,st}),morgen=(tag,h)=>ablage.morgen({ein,st},tag,h);
// ---------- Jagden ----------
const JAGDEN=[
 {id:'rentier',zeit:'morgen',art:'rentier',n:2,herde:7,hin:[-20,-150],von:[62,28],wind:.8,lohn:{fleisch:2,knochen:1}},
 {id:'hirsch',zeit:'abend',art:'hirsch',n:1,herde:4,hin:[222,268],von:[215,120],wind:2.6,lohn:{fell:1,knochen:2}},
 {id:'wolf',zeit:'nacht',art:'wolf',n:6,wellen:[2,2,2],von:[75.6,73],wind:1.2,lohn:{fell:2,fleisch:4}},
 {id:'wisent',zeit:'mittag',art:'wisent',n:2,herde:8,hin:[350,150],von:[196,72],wind:4.4,lohn:{fell:1,knochen:3}},
 {id:'loewe',zeit:'schnee',art:'loewe',n:1,herde:1,hin:[-8,-420],von:[66,-270],wind:3.4,lohn:{fell:3,knochen:2}},
 {id:'mammut',zeit:'daemmerung',art:'mammut',n:1,herde:4,hin:[-165,262],von:[-110,120],wind:5.6,lohn:{fleisch:10,fell:3,knochen:6}},
 {id:'nashorn',zeit:'abend',art:'nashorn',n:1,herde:2,hin:[-300,60],von:[-150,70],wind:3.2,lohn:{fleisch:7,fell:2,knochen:4}},
 {id:'baer',zeit:'daemmerung',art:'baer',n:1,herde:1,hin:[-265,-290],von:[-130,-190],wind:2.4,lohn:{fell:4,knochen:3}}];
const jt=d=>t((d.lern?'v12.':'jagd.')+d.id);
// der Prolog (prolog.js): eine eigene kleine Jagd, ihr Ort wird in jeder Welt neu gesucht
const LERNE={id:'prolog',lern:1,zeit:'morgen',art:'rentier',n:99,herde:5,wind:0,lohn:{}};
const FREI={id:'frei',zeit:'abend',frei:1,von:[92,84],wind:2,lohn:{}};
const KAUF=[
 {id:'spitzen',k:{knochen:3},i:'pfeil'},
 {id:'koecher',k:{fell:1,knochen:1},i:'fell'},
 {id:'schuhe',k:{fell:2},i:'tatze'},
 {id:'schleuder',k:{knochen:5,fell:1},i:'speer'},
 {id:'speere',k:{knochen:4,fleisch:4},i:'speer'},
 {id:'bogen',k:{knochen:4,fell:3},i:'bogen'},
 {id:'mantel',k:{fell:5,fleisch:6},i:'fell'},
 {id:'mark',k:{knochen:6,fleisch:10},i:'herz'},
 {id:'keule',k:{knochen:2},i:'keule'},
 {id:'axt',k:{knochen:4,fell:1},i:'axt'},
 {id:'schild',k:{fell:4,knochen:3},i:'deckung'},
 {id:'bola',k:{fell:2,knochen:2},i:'bola'}];
// ---------- Aufbau ----------
// Handys und Tablets haben wenig Speicher und beginnen auf niedrig, auch wenn ihre Grafik einen unbekannten Namen hat (Apple, Xclipse, Maleoon)
const stufe0=()=>{try{const g=document.createElement('canvas').getContext('webgl2');if(!g)return null;const e=g.getExtension('WEBGL_debug_renderer_info');const n=e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'';g.getExtension('WEBGL_lose_context')?.loseContext();if(/RTX (30[789]|40|50)|RX (6[89]|7[89]|90)|M\d (Max|Ultra)/i.test(n))return'hoch';if(/Intel|Iris|UHD|SwiftShader|Mali|Adreno|PowerVR/i.test(n)&&!/Arc/i.test(n)||mobil())return'niedrig';return'mittel'}catch{return'mittel'}};
let S,K,J,W,Lb,zustand='laden',jagd=null,letzte=null,letzteO={},tat=null;
const{melde,schwarz,karte,tipp,tippAus}=Anzeige;
const klick=()=>S?.ton.spiel('klick',.5);
let gefahr=0;const d5=()=>!!jagd?.d.frei;
// alle festen Texte setzen; beim Sprachwechsel auch das offene Blatt und die Anzeige
function beschrifte(neu){const h=document.documentElement;h.classList.remove('bereit');$('#logo').innerHTML=schrift(t('titel'),{saat:3});if($('#lade .titel'))$('#lade .titel').innerHTML=schrift(t('titel'),{saat:3});$('#c').setAttribute('aria-label',t('ansicht'));
 for(const e of document.querySelectorAll('[data-t]'))e.textContent=t(e.dataset.t);document.querySelectorAll('[data-ritz]').forEach((e,i)=>e.innerHTML=schrift(t(e.dataset.ritz),{saat:11+i}));
 Ein.hilfe();Ein.knoepfeNeu();
 $('#sprachwahl').innerHTML=Object.entries(SPRACHEN).map(([k,v])=>`<option value="${k}" lang="${v.html}" ${k===sprache()?'selected':''}>${v.name}</option>`).join('');
 if(neu){if(jagd){hudZiel();pauseBlatt()}const b=document.body.dataset.blatt;if(b&&b!=='ergebnis')zeige(b,1)}}
// ein anderes Geraet in der Hand: alles, was Tasten oder Knoepfe nennt, neu schreiben. Offene Textfelder bleiben, wie sie sind
function neuesGeraet(){Ein.hilfe();if(jagd){kompassMass();hudZiel();Anzeige.tippNeu()}const b=document.body.dataset.blatt;if((b==='optionen'||b&&V5.hatBlatt(b))&&!document.querySelector(`#${b} input[type=text]`))zeige(b,1)}
// fuer das Aufwaermen: was sonst erst spaeter erscheint (Kleintiere, Wasserpflanzen, Regen, Fallenring), einmal mitzeichnen. Je Stoff genuegt ein Netz
function zeigAlles(){const auf=[],da=new Set;K.S.traverse(o=>{const g=o.geometry,m=o.material;if(!g||!m||Array.isArray(m)||!/^(klein_|wasserpflanze|regen|fallenring|erde|spur)/.test(m.name)||da.has(m))return;da.add(m);
 auf.push([o,o.visible,o.frustumCulled,g.instanceCount]);o.visible=true;o.frustumCulled=false;if(g.isInstancedBufferGeometry)g.instanceCount=Math.max(1,g.instanceCount)});
 const an=()=>{for(const[o]of auf)o.visible=true};K.vorBild.push(an);// zuletzt, sonst schaltet die Uhr den Regen gleich wieder ab
 return()=>{K.vorBild.splice(K.vorBild.indexOf(an),1);for(const[o,v,f,n]of auf){o.visible=v;o.frustumCulled=f;if(o.geometry.isInstancedBufferGeometry)o.geometry.instanceCount=n}}}
// die Anzeigen einmal unter dem Ladebild malen lassen: beim ersten Mal baut der Browser eigene Grafikprogramme dafuer (sonst 0,28 s beim ersten „Heilkraut sammeln“).
// Der Zeitgeber daneben, weil ein Reiter im Hintergrund kein requestAnimationFrame bekommt
async function waermAnzeigen(){const E=['#hud','#tu','#tipp','#zone','#karte1','#angebot'].map(q=>$(q)).filter(Boolean).map(e=>[e,e.hidden,e.getAttribute('style')]);
 for(const[e]of E){e.hidden=false;e.style.setProperty('--f',.4)}
 for(let i=0;i<4;i++)await new Promise(r=>{const w=setTimeout(r,150);requestAnimationFrame(()=>{clearTimeout(w);setTimeout(r,0)})});
 for(const[e,h,s]of E){e.hidden=h;if(s===null)e.removeAttribute('style');else e.setAttribute('style',s)}}
// Grafikkarte schon beim Laden verloren: war das 4K-Paket an, einmal neu laden, dann ohne und mit dem Hinweis in den Optionen
let mit4=false;function tot4(){let weg=true;try{weg=S.K.R.getContext().isContextLost()}catch{}if(!weg||!mit4)return false;vierkZahl(9);location.reload();return true}
export async function los(){
 Ein.binde(ZUGANG);const p0=new URLSearchParams(location.search);waehle(finde(p0.get('sprache')||ein.sprache));beschrifte();$('#lade .was').textContent=t('lade')[0];tastatur().then(()=>beschrifte(1));
 const sf=stufe0();if(!sf){$('#lade .was').textContent=t('keinGL');$('#lade .balken').hidden=true;return}
 const p=new URLSearchParams(location.search);const stufe=p.get('stufe')||ein.stufe||sf;Object.assign(Q,werteVon(stufe,ein.eigen));gestartet={...ein.eigen};
 // 4K-Paket: zweimal beim Laden haengen geblieben (Reiter abgestuerzt) oder im Spiel die Grafikkarte verloren, dann von selbst zurueck
 const n4=vierkZahl();if(ein.tex4k&&await paket4k()){if(n4>1)VIERK.aus=true;else{VIERK.an=mit4=true;vierkZahl(n4+1)}}
 let f=0,still;/* kommt lange nichts nach, steht da, woran es liegen kann; die naechste Datei setzt den Text zurueck */const wach=()=>{clearTimeout(still);still=setTimeout(()=>{const l=t('ladeLang');$('#lade .was').textContent=l[0]},45e3)};wach();/* Dateien bis 85 %, danach die Grafikprogramme */lader.melde=x=>{wach();f=Math.max(f,Math.min(.97,x*.85));$('#lade .balken i').style.transform=`scaleX(${f})`;$('#lade .was').textContent=t('lade')[f<.35?0:f<.7?1:2]};
 try{S=new Buehne($('#c'));window.S=S;await Promise.all([S.lade(),S.ton.lade()])}catch(e){console.error(e);clearTimeout(still);$('#lade .was').textContent=t('ladeFehler',e.message);tot4();return}
 if(S.K.R.getContext().isContextLost()){clearTimeout(still);if(!tot4())$('#lade .was').textContent=t('v5.eingabe.verlorenText');return}
 K=S.K;J=S.J;W=S.W;Lb=new Leben({S,st,melde,blatt,schwarz,klick,sichere,morgen,sperren,entsperren,ausruesten,karte,ziel:()=>jagd&&hudZiel(),weiter:()=>TU.fortsetzen(),panne,wach(){zustand='jagd';S.tempoZiel=1}});
 // ein Stand aus V4: die Leute kennen einen schon, und beim ersten Betreten erklaert eine Karte, was neu ist. Danach loescht staemme.js altstand
 if(st.v5.altstand){st.v5.willkommen=1;for(const d of Lb.D.sippe)d.zu=Math.max(d.zu,40)}
 Anzeige.binde({st,get Lb(){return Lb},get jagd(){return jagd},get zustand(){return zustand},ziel:()=>jagd&&hudZiel()});ablage.binde({anderswo,melde,spielt:()=>zustand==='jagd'});
 S.ton.vol.alles=ein.alles;S.ton.vol.musik=ein.musik;groesse();addEventListener('resize',()=>{clearTimeout(groesse.z);groesse.z=setTimeout(groesse,150)});S.K.R.domElement.addEventListener('webglcontextlost',verloren);verbinde();ausruesten();
 {S.Ko=new Koerper(S);regeln();for(const x of[fremde,krieger,blaetter5,graeber,wolf,fallen,hoehle,tiefe,...WEIT?[wildnis,pferd,landkarte]:[],kapitel,prolog,brand,unwetter,ruestung,balken,nahkampf,gestalt,jagdtrupp,siedlung,befestigung,freibau,sturm,grosslager,glaube,legenden,wettkampf,unterwegs,geschichten,rat,treffen,boot,inseln,schollen,wuestenhitze,harpune,robben,krokodile,uferwild,giftwunde,seefahrer,haendler,staende,dank,eingabe])V5.melde(x);const wer=d=>typeof d==='string'?Lb.D.wer(d):d;V5.bereit({S,Lb,D:Lb.D,J,W,K,Si:S.Si,st,ein,v5:()=>st.v5,t,satz,fuell,zahl,name:d=>nameVon(wer(d)),amt:d=>amtVon(wer(d)),meldung:melde,karte,schwarz,blatt,zeige,tipp,sichern:()=>Lb.sichern(),sichere,zustand:()=>zustand,jagd:()=>jagd,ausruesten,/* Kampagne: grosse Jagd mit Heimkehr; weiter im Tal */jage:(id,o)=>starte(JAGDEN.find(x=>x.id===id),{...o,heim:1}),los:()=>zustand==='pause'?(zurueck='menue',TU.fortsetzen()):TU.weiter(),lehre:w=>starte(LERNE,{wieder:w}),frei:()=>starte(FREI)})}
 S.mitTakt=imHintergrund;S.beiLeere=()=>{S.Ko.leer();V5.alle('leere')};S.beiBild=dt=>V5.alle('bild',dt);
 // einmal alles zeichnen, damit im Spiel nichts nachgeladen werden muss
 // Grafikprogramme zuerst alle zusammen. Die Lagerszene steht dafuer schon einmal: das Muster der Menschengruppen (schar.js) braucht jemanden als Vorlage
 lagerSzene();await K.waerme([W.wS,S.Sch.muster()],n=>lader.melde?.(1+n*.14));
 S.wetter('mittag',1);J.setze(180,40,-1);J.an=true;for(const w of['bogen','speer','fackel']){J.waffe=w;J.zeig();J.schritt(.016);S.Ge.neu(w==='speer'?'speer':'pfeil',J.auge(),new V(0,0,-3));S.Sp.neu(1,180,38,0,.2);K.lumNeu=true;W.neu=true;S.schritt(.016);const zu=zeigAlles();S.zeichne();zu();await new Promise(r=>setTimeout(r,0))}J.an=false;J.waffe='bogen';J.zeig();await waermAnzeigen();
 lagerSzene();
 // von unserem Server geladen (bau/v10/netz): gemeinsam spielen
 if(/(^|; )clan=1/.test(document.cookie))try{for(const x of(await import('./zusammen.js')).teile)V5.melde(x)}catch(e){console.error('Netz',e)}
 clearTimeout(still);lader.melde=null;$('#lade .balken i').style.transform='scaleX(1)';zeige('menue');if(VIERK.an)vierkZahl(0);else if(VIERK.aus){ein.tex4k=false;vierkZahl(0);sichere();offen=true;zeige('optionen')}requestAnimationFrame(schleife);setTimeout(()=>$('#lade')?.classList.add('weg'),250);setTimeout(()=>$('#lade')?.remove(),1600);window.bereit=true}
let skala=1;function groesse(){K.dpr=Math.min(window.devicePixelRatio||1,1.5)*skala;K.groesse(innerWidth,innerHeight);kompassMass()}
// der Kompass zeichnet in seiner wahren Breite, sonst wird die Schrift auf kleinen Bildschirmen unlesbar
let kB=560;function kompassMass(){const k=$('#kompass'),d=Math.min(2,window.devicePixelRatio||1);kB=k.clientWidth||kB;k.width=kB*d;k.height=44*d}
// ---------- Szenen ----------
// Abend im Menue: je Amt ein Platz, alle weiteren sitzen dazu
const AM_FEUER={aelteste:['sitz3','erzaehl'],heilkunde:['sitz0','sitz'],steinschlag:['sitz1','ess'],jagd:['schnitz','schnitz'],feuer:['topf','ruehr'],kind:['sitz2','sitz']};
const amFeuer=()=>{const weg=new Set;return P=>{const[ort,tat]=AM_FEUER[rolle(P.d)]||[];if(!ort||weg.has(ort))return{ort:P.platz,tat:P.platz.startsWith('sitz')?'sitz':'boden'};weg.add(ort);return{ort,tat}}};
function lagerSzene(){J.an=false;J.zeig();S.leere();S.friedlich=true;S.wetter('abend',2.2);uInst.value=0;const[lx,lz]=W.lager;S.A.setze(Lb.v.stufe);W.gross?.stelle();S.Ga.laden(Lb.v.garten);S.Ga.ruhig=1;S.Ga.auf();S.Si.auf({fest:amFeuer()});
 S.herde('mammut',3,lx-20,lz-60,{weit:1.6});S.herde('rentier',5,lx+45,lz-48,{weit:1.4});for(let i=0;i<40;i++){for(const w of S.tiere)w.schritt(.1);S.leuteSchritt(.1)}
 K.lumNeu=true;W.neu=true;S.kam=0;K.look.rand=0;K.look.schwarz=0}
function lagerKamera(dt){S.kam+=dt;const C=K.C,t=S.kam,[lx,lz]=W.lager;const a=.10+Math.sin(t*.045)*.34,r=6.9+Math.sin(t*.031)*.35;C.fov=58;C.updateProjectionMatrix();C.position.set(lx+Math.sin(a)*r,0,lz+Math.cos(a)*r);C.position.y=W.hoehe(C.position.x,C.position.z)+1.75+.25*Math.sin(t*.06);const br=innerWidth>900?-2.3:0;C.lookAt(lx+br*Math.cos(a),S.L.y+1.25,lz-br*Math.sin(a));C.updateMatrixWorld()}
function ausruesten(){const k=st.kauf;J.werte={bogenV:k.bogen?58:47,bogenS:k.spitzen?1.35:1,speerV:k.schleuder?30.5:21,speerS:k.schleuder?1.2:1,leise:k.schuhe?.55:1,schutz:(k.mantel?.67:1)*[.6,1,1.4][ein.grad],zugT:k.bogen?1.35:1};J.max={pfeil:k.koecher?20:12,speer:k.speere?5:3,bola:k.bola?2:0};if(!(J.mun.bola>=0)||!J.max.bola)J.mun.bola=J.max.bola;J.zeig();J.maxLeben=k.mark?125:100;J.as.visible=!!k.schleuder;S.blutAn=!!ein.blut;S.Sp.uBlut.value=S.blutAn?1:0;J.sicht=ein.fov;J.yInv=ein.yinv;J.schwank=ein.schwank?1:0;S.schwer=[.75,1,1.2][ein.grad];wirke(Lb.v.koennen,J,S);ruestung.werte();haendler.werte();glaube.werte();legenden.werte()}
// ein zweiter Klick waehrend der Ueberblendung startet nicht noch einmal
let beginnt=false;
async function starte(d,o={}){if(beginnt||ablage.anderswo)return;beginnt=true;try{await beginne(d,o)}catch(e){await panne(e);return}finally{beginnt=false}
 // das Spiel ging aus, waehrend der Jaeger am Boden lag: jetzt kommt er im Lager zu sich
 if(d.frei&&st.v5.leib?.tot){await Lb.ohnmacht();return}
 // das allererste Bild laedt viel nach: noch hinter der Blende zeichnen, sonst ruckt es beim Aufblenden
 try{schritt(1/60);S.zeichne()}catch(e){console.error(e)}
 await schwarz(false,900)}
// Ein Fehler beim Betreten, Schlafen oder Aufwachen laesst das Bild nicht schwarz: zurueck ins Hauptmenue
async function panne(e){console.error('Spiel haelt an',e);try{Lb.ab()}catch(e){console.error(e)}jagd=null;zustand='menue';zurueck='menue';$('#hud').hidden=true;Anzeige.leere();entsperren();try{lagerSzene()}catch(e){console.error(e)}zeige('menue');await schwarz(false);melde(t('v5.anzeige.panne'),'boese',9000)}
async function beginne(d,o={}){klick();zurueck='menue';sperren();S.ton.start();await schwarz(true);Lb.ab();letzte=d;letzteO=o;if(d.lern)d={...d,...prolog.ort(W)};zeige(null);S.leere();S.Si.ab();S.Ga.ab();S.Ga.ruhig=0;S.A.setze(Lb.v.stufe);W.gross?.stelle();ausruesten();S.friedlich=false;if(!d.frei)S.wetter(d.zeit,d.wind);uInst.value=0;
 jagd={d,o,t:0,tot:0,zerlegt:0,stat:{schuesse:0,treffer:0,schaden:0,weit:0,tiere:{}},beute:{fleisch:0,fell:0,knochen:0},fertig:0,tipp:0,tippT:5,ohneT:0,ruhe:0,welle:0,wT:4};J.stat=jagd.stat;
 let px,pz,hx,hz;if(d.frei){[px,pz,hx,hz]=Lb.auf();const o=WEIT&&st.v5.weit?.ort;if(o&&W.hw(o[0],o[1])>.2){[px,pz]=o;hx=px-Math.sin(o[2])*9;hz=pz-Math.cos(o[2])*9}if(W.weit){const e=$('#schwarz');e.dataset.text=t('lade')[1];laedt=true;try{await W.springeWeich(px,pz)}finally{laedt=false;delete e.dataset.text}}}else{[px,pz]=S.platz(...d.von,d.id==='wolf'?1:14);hx=px;hz=pz-50}
 if(d.hin){const[x,z]=S.platz(...d.hin,40);hx=x;hz=z;S.herde(d.art,d.herde,x,z,{weit:d.art==='mammut'?1.5:1.15});if(d.id!=='loewe'&&!d.lern)S.herde(d.id==='rentier'?'hirsch':'rentier',4,...S.platz(d.hin[0]+150,d.hin[1]-110,60),{weit:1.3});faehrte(d.art,px,pz,x,z)}
 J.setze(px,pz,Math.atan2(-(hx-px),-(hz-pz)));J.leben=J.maxLeben;J.kraft=100;J.atem=100;J.mun={...J.max};if(d.frei)Lb.leib();J.roll=0;J.schuettel=0;J.an=true;J.taste={};J.stick=null;J.hock=0;J.ziel=0;J.zug=0;J.wurf=0;J.waffe=d.id==='wolf'?'speer':'bogen';J.wneu=null;J.wechsel=0;J.zeig();J.fov=J.sicht;if(d.id==='wolf')J.yaw=.6;
 if(!d.frei&&!d.lern){/* zu den Dickhaeutern geht niemand allein */const ru=Lb.v.koennen.rudel,ids=begleiter(st.v5).slice(0,Math.max(o.mit||0,(ru?1:0)+(d.art==='mammut'||d.art==='nashorn'?2:0))).map(x=>x.id);if(ids.length){S.Si.auf({nur:ids});for(const id of ids){const P=S.Si.von(id);S.Si.komm(P);P.fo.fest=!!ru;S.Si.zumir(P)}}}
 if(d.frei)V5.alle('auf');
 Anzeige.leere();J.instinkt=0;J.greif=0;J.schneid=0;J.lahm=0;K.lumNeu=true;W.neu=true;K.look.schwarz=0;S.tempo=1;S.tempoZiel=1;zustand='jagd';ablage.sag();$('#hud').hidden=false;kompassMass();if(d.lern){prolog.fertig=fertig;prolog.los(hx,hz)}hudZiel();S.ton.musik(d.frei?'musik_lager':'musik_pirsch');if(d.frei){if(!o.still)begruesse()}else karte(jt(d).titel,jt(d).ort)}
// Wer mit einem Stand aus V4 kommt, erfaehrt einmal, was im Tal neu ist
function begruesse(){const v=st.v5;if(v.umzug){delete v.umzug;karte(t('v10.kap.aufbruch.da'),t('v10.kap.aufbruch.daT'),9000);return}if(!v.willkommen){karte(t('tag',Lb.v.tag),t('stufe')[Lb.v.stufe],undefined,'tag');return}delete v.willkommen;
 karte(t('v5.anzeige.alt.titel'),satz(t('v5.anzeige.alt.text',t('v5.rang.name.'+RAENGE[v.stand].id))),11000);tipp('sippe5',t('v5.blaetter.tipp.sippe'));tipp('tal5',t('v5.blaetter.tipp.tal'))}
function faehrte(art,ax,az,bx,bz){const L=Math.hypot(bx-ax,bz-az);const e=WERTE[art],ty=e.spur,s={1:.085,2:.075,3:.21}[ty]||e.spurG[0]+e.spurG[1]*1.4;const nx=-(bz-az)/L,nz=(bx-ax)/L;let vx=ax,vz=az;const n=Math.min(260,L/.75|0);for(let i=14;i<n*.93;i++){const t=i/n,w=Math.sin(t*9+ax)*9*Math.sin(t*Math.PI)+Math.sin(t*23)*2;const x=ax+(bx-ax)*t+nx*w,z=az+(bz-az)*t+nz*w;const y=Math.atan2(x-vx,z-vz);vx=x;vz=z;const q=(i%2?1:-1)*({3:.42,5:.26,6:.34}[ty]||.13);S.Sp.neu(ty,x+Math.cos(y)*q,z-Math.sin(y)*q,y,s*zf(.9,1.1))}}
// Gerippe nach dem Zerlegen
function gerippe(w){S.knochen.push(w.p.clone());const f=new Form,g=w.T.A.gr*w.gr,k=[.62,.54,.42];f.rohr([v3(0,.05*g,-.52*g),v3(0,.10*g,0),v3(0,.09*g,.35*g),v3(.05*g,.04*g,.62*g)],.018*g,k,2,{seg:7,sub:8,rau:.3});for(let i=0;i<9;i++)for(const s of[-1,1]){const z=(-.2+i*.058)*g,h=(.30-.02*Math.abs(i-4))*g;f.rohr([v3(0,.10*g,z),v3(s*.13*g,.16*g+h*.3,z+.01*g),v3(s*.17*g,h*.55,z+.03*g),v3(s*.13*g,.0,z+.05*g)],[.010*g,.009*g,.004*g],k,2,{seg:5,sub:4})}f.rohr([v3(.05*g,.04*g,.62*g),v3(.07*g,.07*g,.72*g),v3(.08*g,.04*g,.88*g)],[.045*g,.062*g,.022*g],k,2,{seg:9,sub:5});const m=teil(f,S.mat,0,1,3);m.position.copy(w.p);m.position.y=W.hoehe(w.p.x,w.p.z);m.rotation.y=w.yaw;K.S.add(m);const h=[];S.leute.push({weg:()=>K.S.remove(m),g:{position:m.position,rotation:m.rotation,updateMatrixWorld(){}},animiere(){}});return h}
// ---------- Ereignisse ----------
function verbinde(){const G=S.Ge;
 G.beiTreffer=(w,zone,g,p,d,kn,k)=>{const ich=g.von===J;S.einschlag(w,zone,p,d,k,g.typ);if(w.tot){w.st?.stosse(p,d,g.typ==='speer'?1.2:.4);return}const v=g.v.length(),v0=g.typ==='pfeil'?J.werte.bogenV:J.werte.speerV;const he=ich&&(zone==='Herz'||zone==='Hals')?J.werte.herz||1:1;if(ich)w.meineT=(w.meineT||0)+1;else if(g.dako)w.dakoT=(w.dakoT||0)+1;if(g.gift){w.gift=14;w.giftS=(4+.006*(WERTE[w.art]?.leben||w.max||60))*(J.werte.gift||1)*(.45+.55*durch(w.art,zone,'pfeil'))}if(g.brand&&!g.nass)w.brennt=5;w.treffer(zone,g.schaden*he*kl(v/v0,.45,1.1),d,ich?J:g.von,{p,k:kn,typ:g.typ,wucht:(g.typ==='speer'?1:.42)*k});V5.ruf('treffer',{w,zone,p,von:g.von,ich,waffe:g.typ,g});if(!ich)return;const e=J.p.distanceTo(p);if(jagd&&WERTE[w.art]){jagd.stat.treffer++;jagd.stat.weit=Math.max(jagd.stat.weit,e)}trefferZeichen(zone,w.tot,e)};
 G.beiAbprall=(w,g,p,d)=>{S.ton.spiel('treffer_knochen',.9,p,1.25);if(WERTE[w.art])S.P.haare(p,d,[.3,.2,.12],6);if(!w.tot){w.T.ruck(d,.12,1);w.alarm=1.5;w.herde?.alarm(w,J)}};
 G.beiKlein=(k,g)=>{if(g.von!==J)return;if(jagd)jagd.stat.treffer++;$('#kreuz').animate?.([{transform:'scale(1.25)'},{transform:'none'}],160)};
 G.beiBoden=(g,p,s)=>{if(g.brand&&!g.nass&&s!=='wasser')V5.ruf('brand',p);S.Kl.schreck(p.clone(),s==='wasser'?4:9);if(s==='wasser'){S.ton.spiel('platsch_klein',.8,p,g.typ==='speer'?.85:1.15);return}S.ton.spiel('treffer_'+s,.8,p);if(s==='holz')S.P.spaene(p,7);else if(s==='boden')U.uSchnee.value>.4?S.P.schnee(p.x,p.y,p.z,.4):S.P.staub(p.x,p.y,p.z,.35);else S.P.neu({art:1,x:p.x,y:p.y,z:p.z,vy:1,g:6,s0:.01,l:.4,c:[14,8,3]});for(const w of S.tiere)w.hoere(p,16)};
 // Beute zaehlt nur, wenn der Spieler, seine Begleitung oder eine seiner Fallen getroffen hat
 S.beiTod=(w,zone)=>{if(!jagd||!w.meineT&&!w.dakoT&&!w.falleT){if(jagd&&w.gastT&&!S.gast&&!st.v5.runde)V5.ruf('gastErlegt',{art:w.art,w});/* ein Mitglied des Clans allein: zaehlt fuer Jagdbuch und Legende */return}jagd.stat.tiere[w.art]=(jagd.stat.tiere[w.art]||0)+1;if(w.art===jagd.d.art)jagd.tot++;w.meins=zone!=='Blut'&&!!w.meineT;melde(`${t('tier.'+w.art)[zone==='Blut'?2:1]} &nbsp; ${t('ruf.ep',Lb.erlegt(w,zone))}`,'gut');V5.ruf('erlegt',{art:w.art,w,zone,meins:!!w.meineT,allein:w.meineT===1&&!w.dakoT,frei:!!jagd.d.frei});if(jagd.d.id==='wolf'&&jagd.tot>=jagd.d.n)setTimeout(()=>jagd&&fertig(),1200);hudZiel()};
 // Zeitlupe, sobald der Koerper wirklich faellt
 S.beiSturz=w=>{if(jagd&&w.meins&&Math.hypot(w.p.x-J.p.x,w.p.z-J.p.z)<70&&zustand==='jagd'){S.tempoZiel=.26;S.zeitlupe=.85}};
 J.beiSchaden=(n,art,von)=>{if(jagd)jagd.stat.schaden+=n;V5.ruf('verletzt',{n,art,von});Ein.ruettle(.75,160);const e=$('#wunde');e.classList.remove('an');void e.offsetWidth;e.classList.add('an')};
 J.beiTod=(art,von)=>{Lb.schluss(1);S.ton.musik(null);S.ton.spiel('niederlage',.9);zustand='tot';J.ziel=0;const durch=(jagd??{}).durch=[art,von?.d?.stamm??von?.partei];if(d5()){if(WERTE[art]?.raub&&J.waffe!=='fackel'&&st.v5.tipps)delete st.v5.tipps.raubtier;st.v5.leib={tot:1,durch};sichere()}const weiter=()=>ende(false);if(!S.mitAm?.(weiter))setTimeout(weiter,2600)};
 S.ichAuf=n=>{if(zustand!=='tot'||J.leben>0)return false;J.leben=n;J.roll=0;J.taste={};J.lahm=0;K.look.schwarz=0;K.look.rand=0;delete st.v5.leib;/* sonst laege man gleich wieder */wuestenhitze.setz5(Math.min(wuestenhitze.durst5(),.5));if(st.v5.wunden?.gift)st.v5.wunden.gift=0;zustand='jagd';S.tempoZiel=1;S.ton.musik('musik_lager');return true};
 J.beiPfeil=g=>{Ein.ruettle(.22,35);Lb.verschossen(g)};
 J.beiLeer=typ=>{const j=performance.now();if(j-(J.lT||0)<1500)return;J.lT=j;melde(t(typ==='nass'?'nurSpeer':typ==='pfeil'?'keinePfeile':typ==='bola'?'v8.kampf.keineBola':'keineSpeere'))};
 // Stoss und Schlag aus der Hand. Liefert den Treffer oder null; Werte je Waffe in nahkampf.js
 J.beiStoss=(waffe,schwer=0)=>{
  if(waffe==='fackel')V5.ruf('fackel');
  const q=NAH[waffe]||NAH.fackel,s=schwer?q.schwer:q,schlag=waffe==='keule'||waffe==='axt',a=J.auge(),d=J.zielr?.(a,6)||J.richtung();let best=null;
  // ein Hieb ist breiter als ein Stoss
  const facher=schlag?[[0,0],[.22,0],[-.22,0],[.46,-.05],[-.46,-.05],[0,-.25],[0,.2],[.3,-.4],[-.3,-.4]]:[[0,0],[.22,0],[-.22,0],[0,-.25],[0,.2],[.1,-.45]];
  for(const w of[...S.tiere,...(S.kaempfer||[]).filter(w=>w.T&&w.partei!=='clan'&&!w.kind)]){
   if(w.tot)continue;
   for(const[x,y]of facher){
    const e=d.clone();e.y+=y;e.x+=Math.cos(J.yaw)*x;e.z-=Math.sin(J.yaw)*x;
    const t=w.T.treffer(a,a.clone().addScaledVector(e.normalize(),q.weite));if(t&&(!best||t.t<best.t))best={...t,w,e}}}
  if(!best){
   const m=S.mitHieb?.(waffe,s.schaden*(waffe==='speer'?J.werte.speerS:schlag?J.werte.nahS||1:1),waffe==='speer'?.8:s.wucht,q.weite);if(m){trefferZeichen(m.zone,0,0);return m}// ein anderer Spieler (zusammen.js)
   const k=S.Kl.treffe(a.clone().addScaledVector(d,.4),a.clone().addScaledVector(d,waffe==='speer'?2.5:1.9),.09);
   if(k){S.Kl.erlege(k,d.clone().multiplyScalar(4));if(waffe==='speer'&&J.schw&&['forelle','lachs','hecht'].includes(k.g.art))k.t.sp=1}
   return null}
  const p=a.clone().addScaledVector(best.e,best.t*q.weite),w=best.w,wucht=waffe==='speer'?.8:s.wucht;
  // ein schwerer Hieb bricht die Deckung
  const bricht=schwer&&w.K?.art==='block'&&!!w.kopf?.taumelt;if(bricht){S.ton.spiel('schild',1,p,.8);S.P.spaene(p,6)}
  S.einschlag(w,best.zone,p,best.e,waffe==='speer'?.9:waffe==='fackel'?.4:schwer?1.1:.7,waffe);
  if(waffe==='keule')S.ton.spiel('treffer_knochen',schwer?.9:.6,p,.75);
  w.meineT=(w.meineT||0)+1;
  w.treffer(best.zone,s.schaden*(waffe==='speer'?J.werte.speerS:schlag?J.werte.nahS||1:1)*(/Herz|Hals/.test(best.zone)?J.werte.herz||1:1),best.e,J,{p,k:best.k,typ:waffe,wucht,schwer,bricht});if(bricht&&!w.tot)w.kopf.taumelt(1.0);
  // die Keule wirft Menschen um
  if(schwer&&waffe==='keule'&&w.kopf&&!w.tot&&!w.unten&&w.K?.art!=='taumel')w.stoss(best.e.x*2.6,best.e.z*2.6,3.4);
  trefferZeichen(best.zone,w.tot,0);V5.ruf('treffer',{w,zone:best.zone,p,von:J,ich:true,waffe,g:null});
  const we=WERTE[w.art]?.weicht;
  if(!w.tot&&(we===2||we===1&&(waffe==='fackel'||schwer))){w.setz('weichen');w.kt=zf(1.2,2.4);w.herde.dran=null;w.herde.pause=zf(.6,1.6)}
  return{w,zone:best.zone,p}}}
function trefferZeichen(zone,tot,d){Ein.ruettle(tot?.6:.3,tot?110:45);const e=$('#kreuz');e.classList.remove('hit','tod');void e.offsetWidth;e.classList.add(tot?'tod':'hit');const z=$('#zone');z.textContent=(t('zone')[zone]||'')+(d>25?' · '+t('schritt',d|0):'');z.classList.remove('an');void z.offsetWidth;z.classList.add('an')}
// im Tal: so viele Zeilen, wie Platz haben (anzeige.js)
let zielT='';function zeigZiele(){const L=Lb.zielListe(),x=JSON.stringify(L)+Lb.zielKopf()+Anzeige.zielPlatz()+document.body.dataset.lage+document.body.dataset.modus+innerWidth+'x'+innerHeight;if(x===zielT&&$('#ziel').firstChild)return;zielT=x;Anzeige.passe($('#ziel'),Anzeige.zielPlatz(),n=>setzZiel(Lb.zielText(n)));Anzeige.ruecke()}
let zielA='';const setzZiel=h=>{if(h!==zielA||!$('#ziel').firstChild)$('#ziel').innerHTML=zielA=h};
function hudZiel(){const d=jagd.d;if(d.frei){zeigZiele();return}if(d.lern){setzZiel(prolog.ziel());return}let u='';if(jagd.fertig)u=satz(t('geschafft'));else if(d.id==='wolf')u=t('woelfe',jagd.tot,d.n);else u=jagd.tot>=d.n?satz(t('zerlegt',jagd.zerlegt,d.n)):t('erlegt',jagd.tot,d.n);setzZiel(`<strong>${jt(d).ziel}</strong><span>${u}</span>`)}
function fertig(){if(jagd.fertig)return;jagd.fertig=1;const d=jagd.d;for(const k in d.lohn){jagd.beute[k]+=d.lohn[k]}S.ton.musik(null);S.ton.spiel('erfolg',.9);karte(t(d.lern?'v12.prolog.da':'vollendet'),satz(t('enterLager')),5200);hudZiel();setTimeout(()=>jagd?.fertig&&zustand==='jagd'&&S.ton.musik('musik_pirsch'),9000)}
// das freie Tal verlassen: speichern und ins Hauptmenue
async function verlasse(){zustand='ende';zurueck='menue';entsperren();await schwarz(true,500);Lb.ab();jagd=null;$('#hud').hidden=true;Anzeige.leere();lagerSzene();S.ton.musik('musik_lager');zeige('menue');await schwarz(false,700)}
// Das erste Raubtier, das es auf den Jaeger abgesehen hat: was hilft, steht sofort da. Wer ohne Fackel faellt, liest es beim naechsten noch einmal
const hetzt=(m,wie=/angriff|sprung|kreisen|drohen|aufrecht|weichen/)=>S.tiere.some(w=>!w.tot&&WERTE[w.art]?.raub&&w.d<m&&wie.test(w.zu));
function raubtier(){if(J.waffe==='fackel'||Lb.fern()<20||zustand!=='jagd'||!tipp('raubtier',t('v5.anzeige.raubtier'),{eilt:1,gilt:()=>J.waffe!=='fackel'&&hetzt(70)}))return;jagd.tippT=Math.min(jagd.tippT,6)}
async function ende(sieg){if(!jagd)return;if(jagd.d.frei){if(sieg)verlasse();else Lb.ohnmacht();return}
 if(jagd.d.lern){const{o,beute:b}=jagd;zustand='ende';if(sieg&&!ein.prolog)for(const k in b)st[k]+=b[k];prolog.aus();if(o.wieder)verlasse();else starte(FREI);return}
 const j=jagd;zustand='ende';zurueck='menue';tippAus();entsperren();await schwarz(true,600);const d=j.d,s=j.stat;const q=s.schuesse?s.treffer/s.schuesse:0;let h=0,ep=0;if(sieg){h=1+(q>=.5?1:0)+(s.schaden<25?1:0);ep=30+15*h;Lb.D.ep(ep);st.best[d.id]=Math.max(st.best[d.id]||0,h);const i=JAGDEN.indexOf(d);st.offen=Math.max(st.offen,i+1);V5.ruf('jagd',d.id,h)}for(const k of['fleisch','fell','knochen']){if(!sieg)j.beute[k]=Math.floor(j.beute[k]/2);st[k]+=j.beute[k]}sichere();if(j.o.heim){await heimkehr(j,sieg,h);return}jagd=null;$('#hud').hidden=true;lagerSzene();S.ton.musik('musik_lager');
 const i=JAGDEN.indexOf(d),n=JAGDEN[i+1];$('#ergebnis').innerHTML=schrift(t(sieg?'reiche':'gefallen'),{saat:sieg?4:9})+(sieg?`<div class="haende" role="img" aria-label="${t('haende',h)}">${[0,1,2].map(k=>`<i class="${k<h?'ja':''}">${Z.hand}</i>`).join('')}</div><ul class="gruende">${[1,q>=.5,s.schaden<25].map((k,i)=>`<li class="${k?'ja':''}">${t('gruende')[i]}</li>`).join('')}</ul>`:`<p>${gefallen(j.durch)}</p>`)+
 `<dl><div><dt>${t('getroffen')}</dt><dd>${t('von',s.treffer,s.schuesse)}</dd></div><div><dt>${t('weit')}</dt><dd>${t('schritt',s.weit|0)}</dd></div><div><dt>${t('dauer')}</dt><dd>${t('min',(j.t/60|0)+':'+String(j.t%60|0).padStart(2,'0'))}</dd></div></dl><div class="beute">${beute(j.beute,1)}${ep?`<span>${Z.auge}<b>${t('ruf.ep',ep)}</b></span>`:''}</div><nav>${sieg&&n?`<button data-tu="naechste">${t('naechste')}</button>`:''}<button data-tu="nochmal">${t(sieg?'nochmal':'versuch')}</button><button data-tu="lager">${t('insLager')}</button><button data-tu="werkstatt">${t('werkstatt')}</button><button data-tu="menue">${t('hauptmenue')}</button></nav>`;zeige('ergebnis');await schwarz(false,700)}
// Eine Jagd der Kampagne endet im Lager: ein paar Stunden sind vergangen, die Beute ist dabei
async function heimkehr(j,sieg,h){beginnt=true;try{const zeit=kapitel.vorHeim(j.d.id,sieg);jagd=null;await beginne(FREI,{still:1});if(zeit)Lb.vergeh(Math.max(.1,Math.min(zeit,Lb.horn(zeit)??zeit)));if(!sieg)J.leben=J.maxLeben*.6;kapitel.heimkehr(j.d.id,sieg);Lb.sichern();V5.alle('erwacht');schritt(1/60);S.zeichne()}catch(e){await panne(e);return}finally{beginnt=false}
 karte(t('v10.kap.heim'),sieg?`${t('v10.kap.beute',beute(j.beute,1))}${h>1?` <span class="haende klein">${[0,1,2].map(k=>`<i class="${k<h?'ja':''}">${Z.hand}</i>`).join('')}</span>`:''}`:gefallen(j.durch)+' '+t('v10.kap.leer'),5200);await schwarz(false,1100)}
const beute=(b,p)=>['fleisch','fell','knochen'].map(k=>`<span>${Z[k]}<b>${p?'+':''}${b[k]||0}</b> ${t(k)}</span>`).join('');
// ---------- Schleife ----------
let laedt=false,zuletzt=0,mT=0,mN=0,ruhig=0,hoch_=0;let bildT=0,faellig=0;
// Ein Fenster im Hintergrund bekommt keine Bilder. Zu mehreren muss die Welt trotzdem weiterlaufen, denn die anderen sehen sie: zusammen.js ruft dies dann im Takt eines Hilfsprogramms, gerechnet wird ohne Bild
function imHintergrund(){const j=performance.now();if(j-bildT<250||window.HALT||laedt||!(S.mit>0))return;let r=Math.min(.25,(j-zuletzt)/1000);zuletzt=j;for(;r>.004;r-=.05)schritt(Math.min(.05,r))}
function schleife(jetzt){requestAnimationFrame(schleife);bildT=performance.now();if(window.HALT||laedt)return;const spar=Ein.sparsam();if(jetzt-zuletzt<spar)return;/* Obergrenze fuer Bilder je Sekunde: im Mittel genau, auch wenn sie nicht glatt in den Takt des Bildschirms passt */if(ein.rate&&!Messung.an){if(jetzt<faellig-1)return;faellig=Math.max(faellig,jetzt-1000/ein.rate)+1000/ein.rate}let dt=Math.min(.05,(jetzt-zuletzt)/1000||.016);const echt=(jetzt-zuletzt)/1000;zuletzt=jetzt;if(document.hidden)return;
 if(ein.auto&&!Messung.an&&echt<.3&&!spar){mT+=echt;mN++;if(mN>=45){const m=mT/mN*1000;mT=mN=0;const soll=ein.rate?1000/ein.rate:0;if(m>Math.max(21,soll*1.2)&&skala>.55){skala=Math.max(.55,skala*(m>32?.78:.88));ruhig=0;groesse()}else if(m<Math.max(17.4,soll*1.06)&&skala<1){if(++ruhig>14&&hoch_<2){ruhig=0;hoch_++;skala=Math.min(1,skala*1.1);groesse()}}else ruhig=0}}
 if(Messung.an)Messung.bild(jetzt,()=>{schritt(dt);S.zeichne()});else{schritt(dt);S.zeichne()}}
export function schritt(dt){Ein.schritt(dt);if(zustand==='pause')gestalt.pause(dt);/* S.mit: Mitspieler (zusammen.js). Dann haelt die Welt auch vor einem offenen Blatt nicht an */const mit=S.mit>0&&!gestalt.vorschau;if(zustand==='pause'&&!mit||Ein.haelt())return;if(mit)S.tempoZiel=S.tempo=1;/* zu mehreren keine Zeitlupe */S.tempo+=((S.tempoZiel??1)-S.tempo)*(1-Math.exp(-dt*(S.tempoZiel<1?16:5)));if(S.zeitlupe>0){S.zeitlupe-=dt;if(S.zeitlupe<=0)S.tempoZiel=1}const d2=dt*S.tempo;S.Si.raeume();S.Ko.raeume();
 if(zustand==='jagd'||zustand==='tot'||zustand==='pause'&&mit){jagdSchritt(d2,dt);Lb.flammen(d2);S.schritt(d2);if(S.Uhr.an)K.look.saett=S.H.z.look.saett*(1-.42*uInst.value);if(J.schneid>0||Lb.rede){J.gB.visible=J.gS.visible=J.gW.visible=false;nahkampf.verberge();if(J.schneid>0)J.gF.visible=false}hud(dt)}else S.schritt(d2,Messung.kamera||gestalt.sicht()||lagerKamera)}
function jagdSchritt(dt,echt){const d=jagd.d,L=K.look,lz=S.H.z.look;jagd.t+=dt;
 // Instinkt
 const ist=J.instinkt&&zustand==='jagd'?1:0;uInst.value+=(ist-uInst.value)*(1-Math.exp(-echt*7));if(uInst.value<.002)uInst.value=0;const q=uInst.value;L.saett=lz.saett*(1-.42*q);L.vign=.32+.5*q;
 J.puls=Math.max(0,(J.puls||0)-echt*1.6);const arm=kl(1-J.leben/38,0,1);if(zustand==='jagd')L.rand=Math.max(J.puls*.55,arm*(.55+.25*Math.sin(S.zeit*7)));if(arm>.1&&(J.hT=(J.hT||0)-echt)<0){J.hT=1.15-.4*arm;S.ton.spiel('herz',.5+.4*arm)}
 if(zustand==='tot'){J.roll+=(1.25-J.roll)*(1-Math.exp(-echt*2.4));J.taste={hock:1};J.pit+=(-.12-J.pit)*(1-Math.exp(-echt*2));L.schwarz=Math.min(S.wartet?.62:1,L.schwarz+echt*.34);L.rand=.8;return}
 // Pfeile und Speere einsammeln
 for(const g of[...S.Ge.L]){if(g.frei||g.halt)continue;const p=g.m.position;if((J.schw?Math.hypot(p.x-J.p.x,p.y-J.p.y-1.4,p.z-J.p.z)<1.7:Math.hypot(p.x-J.p.x,p.z-J.p.z)<1.5&&Math.abs(p.y-J.p.y)<2.4)&&J.mun[g.typ]<J.max[g.typ]){J.mun[g.typ]++;S.Ge.weg(g);S.ton.spiel('fund',.35);melde(t(g.typ==='pfeil'?'pfeilAuf':'speerAuf'))}}
 {const k=S.Kl.nimm(J);if(k){if(d.frei)Lb.beute({fleisch:k.b});else jagd.beute.fleisch+=k.b;Lb.klein(k);S.ton.spiel('fund',.5);melde(`${t('klein.'+k.art)} &nbsp; +${k.b} ${t('fleisch')}`,'gut')}}
 if(J.schw&&!jagd.schwT&&!st.schwimmt){jagd.schwT=1;st.schwimmt=1;sichere();jagd.tippT=Math.max(jagd.tippT,14);Anzeige.zeigTipp({x:t('schwimmTipp')},9000,1)}
 // Zerlegen
 let nah=null,nd=9e9;for(const w of S.tiere){if(J.geist||!w.tot||w.zerlegt||!(w.st?.zeit>1.7))continue;const e=Math.hypot(w.p.x-J.p.x,w.p.z-J.p.z)-w.T.A.gr*.55;if(e<2.4&&e<nd){nd=e;nah=w}}const tu=$('#tu');if(nah&&J.greif&&!J.ziel){J.schneid=(J.schneid||0)+echt*(J.werte.klinge||1)/(1.4+nah.T.A.gr*.5);J.taste.v=J.taste.z=J.taste.l=J.taste.r=0;J.pit+=(-.75-J.pit)*(1-Math.exp(-echt*4));if((J.sT=(J.sT||0)-echt)<0){J.sT=1.0;S.ton.spiel('zerlegen',.8);if(ein.blut)S.P.blut(nah.p.clone().add(new V(0,.3,0)),{x:0,y:.4,z:0},.25)}if(J.schneid>=1){J.schneid=0;J.greif=0;J.zeig();zerlege(nah)}}else if(J.schneid>0){J.schneid=0;J.zeig()}
 if(d.frei)Lb.schritt(dt,echt,!nah);const ak=nah?null:d.frei?Lb.akt:null;/* was der Handlungsknopf gerade tut, fuer Finger und Gamepad auch der Weg ins Lager */tat=nah?{art:'zerlegen',text:t('tier.'+nah.art)[3],halten:1}:ak?.text?ak:jagd.fertig&&Ein.modus!=='maus'?{art:'heim',text:t('insLager'),tu:1}:null;const tx=tat?.text||'';tu.hidden=!tx;if(tx){const e=tu.querySelector('span');if(e.textContent!==tx)e.textContent=tx;tu.classList.toggle('nur',!tat.halten&&!tat.tu);tu.style.setProperty('--f',nah?J.schneid||0:Math.max(0,Lb.hz||0))}
 // Wellen in der Nacht
 if(d.wellen&&jagd.welle<d.wellen.length){const leb=S.tiere.filter(w=>!w.tot&&!w.weg).length;if(leb===0||jagd.welle&&jagd.wT<-40)jagd.wT=jagd.wT<-39?0:jagd.wT-echt*0;if(leb<=(jagd.welle?0:9))jagd.wT-=echt;if(jagd.wT<=0){const n=d.wellen[jagd.welle++];jagd.wT=6;const a=Math.random()*6.28;const h=S.herde('wolf',n,J.p.x+Math.sin(a)*62,J.p.z+Math.cos(a)*62,{weit:1});h.jagd=1;for(const w of h.L){w.alarm=1.2;w.sinnT=0}S.ton.tier('wolf','heul',h.L[0].p);melde(t(jagd.welle===1?'kommen':'mehr'),'boese')}}
 if(d.wellen){const fl=S.tiere.filter(w=>w.weg&&!w.gez);for(const w of fl){w.gez=1;jagd.tot++;hudZiel();melde(t('geflohen'));if(jagd.tot>=d.n)setTimeout(()=>jagd&&fertig(),900)}}
 // Musik
 const kampf=S.tiere.some(w=>!w.tot&&w.d<62&&/angriff|drohen|sprung|kreisen|weichen|aufrecht|schlag/.test(w.zu)||!w.tot&&w.art==='loewe'&&w.zu==='schleichen'&&w.d<45||!w.tot&&w.d<40&&/ducken|packen/.test(w.zu)&&!(w.w.flosser&&w.zu==='ducken'&&!w.ruf))||gefahr>=.5;jagd.ruhe=kampf?0:jagd.ruhe+echt;if(!jagd.fertig){if(kampf)S.ton.musik('musik_kampf');else if(jagd.ruhe>7)S.ton.musik(V5.sammle('musik')[0]||(d.frei&&Lb.fern()<(S.ton.wunsch==='musik_lager'?62:36)?Lb.trauer?null:'musik_lager':'musik_pirsch'))}
 // Hinweise
 jagd.tippT-=echt;
 if(d.frei){
  if(jagd.tippT<=6){const h=Anzeige.nimmHinweis();if(h){jagd.tippT=16;Anzeige.zeigTipp(h,9500)}}
  if(jagd.tippT<=0&&!kampf&&Anzeige.tippFrei()){const h=ersterTipp();if(h){jagd.tippT=16;Anzeige.zeigTipp(h,8500)}}}
 else if(!d.lern){const ti=jt(d).tipps;if(jagd.tippT<=0&&jagd.tipp<ti.length&&!kampf){Anzeige.zeigTipp({x:ti[jagd.tipp++]},8500);jagd.tippT=16}}}
// Grundlagen im freien Tal: [Text, Anlass, schon getan]. Jeder Hinweis kommt, wenn er gebraucht wird, und nie, wenn er sich erledigt hat;
// wer lange keinen Anlass findet, bekommt ihn trotzdem. v4.anfang zaehlt wie in V4, v5.gelernt merkt sich die einzelnen
const herde=m=>S.tiere.some(w=>!w.tot&&w.herde&&w.d<m&&!w.w.raub);
const ANFANG=[
 [()=>t('jagd.frei').tipps[0],()=>1,()=>Lb.v.geredet.oruna],
 [()=>t('jagd.frei').tipps[1],()=>S.Ga.nah?.some(e=>S.Ga.voll(e)&&Math.hypot(e.x-J.p.x,e.z-J.p.z)<30),()=>Object.values(Lb.v.gut).some(n=>n>0)],
 [()=>t('jagd.rentier').tipps[3],()=>herde(120),()=>jagd.stat.schuesse>2],
 [()=>t('jagd.rentier').tipps[1],()=>herde(120),()=>0],
 [()=>t('jagd.frei').tipps[2],()=>Lb.fern()>40,()=>S.W.weit?1:0]/* Fluss, Osten und See gibt es so nur im Tal */,
 [()=>t('jagd.rentier').tipps[2],()=>herde(120),()=>0],
 [()=>t('jagd.frei').tipps[3],()=>Lb.D.essbar().length>0,()=>st.v5.proben.vorrat>0],
 [()=>t('jagd.frei').tipps[4],()=>S.Uhr.stunde>18.5||S.Uhr.stunde<4,()=>0]];
function ersterTipp(){const v=Lb.v;if(v.anfang>=ANFANG.length)return null;
 const g=st.v5.gelernt??=ANFANG.map((_,i)=>i<v.anfang?1:0);ANFANG.forEach(([x,,schon],i)=>{if(!g[i]&&(schon()||!Lb.passt(x())))g[i]=1});
 let i=ANFANG.findIndex((a,i)=>!g[i]&&a[1]());if(i<0&&jagd.t-jagd.ohneT>150)i=g.indexOf(0);
 if(i>=0){g[i]=1;jagd.ohneT=jagd.t}v.anfang=g.filter(x=>x).length;return i<0?null:{x:ANFANG[i][0](),gilt:()=>!ANFANG[i][2]()}}
async function zerlege(w){w.zerlegt=1;V5.ruf('zerlegt',w);const b={...WERTE[w.art].beute},kg=J.werte.klinge||1;if(w.jung)for(const k in b)b[k]=Math.ceil(b[k]*.25);b.fleisch=Math.round(b.fleisch*(1+(kg-1)*.6));b.fell=Math.round(b.fell*(1+(kg-1)*.6)+(kg>1?.2:0));/* ein Reittier in der Naehe traegt mit (pferd.js) */const last=jagd?.d.frei&&S.traglast?.(w.p);if(last)for(const k in b)b[k]=Math.round(b[k]*(1+last.k));await schwarz(true,220);for(const g of[...S.Ge.L])if(g.halt===w){if(Math.random()<.8&&J.mun[g.typ]<J.max[g.typ])J.mun[g.typ]++;S.Ge.weg(g)}/* Gerippe je Art: S.gerippe(w) baut es und gibt true zurueck, sonst dieses eine fuer alle */if(S.gerippe?.(w))S.knochen.push(w.p.clone());else gerippe(w);S.tiere.splice(S.tiere.indexOf(w),1);w.T.weg();S.Sp.neu(0,w.p.x,w.p.z,1,.7*w.T.A.gr);if(jagd){if(jagd.d.frei)Lb.beute(b);else for(const k in b)jagd.beute[k]+=b[k];if(w.art===jagd.d.art)jagd.zerlegt++;melde(`${['fleisch','fell','knochen'].filter(k=>b[k]>0).map(k=>`+${b[k]} ${t(k)}`).join(' &nbsp; ')}${last?' &nbsp; '+t('v13.tier.traegt',last.wer):''}`,'gut');S.ton.spiel('fund',.6);if(!jagd.d.frei&&jagd.zerlegt>=jagd.d.n)fertig();else hudZiel()}await schwarz(false,350)}
// ---------- Anzeige ----------
const kx=()=>$('#kompass').getContext('2d');let hT=0;
function hud(dt){const C=$('#hud').style;C.setProperty('--leben',J.leben/J.maxLeben);C.setProperty('--kraft',J.kraft/100);C.setProperty('--atem',J.atem/100);C.setProperty('--luft',J.luft/100);$('#koerper').classList.toggle('taucht',J.unter||J.luft<99);$('#koerper').classList.toggle('knapp',J.luft<25);const zi=J.ziel?Math.max(J.zug,J.wurf):0;C.setProperty('--zug',zi);$('#kreuz').classList.toggle('zielt',!!J.ziel);$('#kreuz').classList.toggle('voll',zi>.97);$('#kreuz').classList.toggle('halt',!!J.halte);
 if((hT-=dt)>0)return;hT=.05;{const g=Lb.v.gut,n=g.salbe+g.braten,e=$('#waffen .heil'),a=J.pfeilart,x=$('#art');if(e.dataset.n!=n){e.dataset.n=n;e.querySelector('b').textContent=n;e.hidden=!n}const k=a?a+g[a]:'';if(x.dataset.k!==k){x.dataset.k=k;x.innerHTML=a?Z[a]+`<span>${g[a]}</span>`:''}}
 document.querySelectorAll('#waffen>div[data-w]').forEach(e=>{const w=e.dataset.w;e.classList.toggle('an',(J.wneu||J.waffe)===w);if(e.dataset.nah){const L=nahkampf.habe,k=L.includes(J.waffe)?J.waffe:L.includes(J.nahW)?J.nahW:L[0]||'';if(e.hidden!==!k)e.hidden=!k;if(k&&k!==w){e.dataset.w=k;e.querySelector('.z').innerHTML=Z[k]}e.classList.toggle('mit',nahkampf.hat('schild'));return}if(w==='bola'){const da=nahkampf.hat('bola');if(e.hidden===da)e.hidden=!da}if(w!=='fackel'){const n=J.mun[w==='bogen'?'pfeil':w];const b=e.querySelector('b');if(b.textContent!=n)b.textContent=n;e.classList.toggle('leer',!n)}});
 let a=0,ge=0,ang=0;const w=U.uWind.value;for(const q of S.tiere){if(q.tot||q.d===undefined||!WERTE[q.art])continue;if(q.d<170)a=Math.max(a,kl(q.alarm,0,1));const dx=J.p.x-q.p.x,dz=J.p.z-q.p.z;if(-(dx*w.x+dz*w.y)/(q.d+.1)>.3&&q.d<WERTE[q.art].nase*.8)ge=1;if(/angriff|sprung|schlag/.test(q.zu)&&q.d<60)ang=1}if(jagd?.d.lern)ge=prolog.rot;if(d5()&&!st.v5.tipps?.raubtier&&hetzt(45))raubtier();gefahr=d5()?Math.max(0,...V5.sammle('gefahr')):0;if(gefahr>=.5)ang=1;a=Math.max(a,gefahr);C.setProperty('--alarm',a);Anzeige.ordne(gefahr,d5()&&ang);$('#auge').className=ang?'boese':a>.32?'wach':'';$('#windz').classList.toggle('boese',!!ge);const r=Math.atan2(w.x,-w.y)+(J.geist||J).yaw;$('#windz .bild').style.transform=`rotate(${r}rad)`;$('#laerm').style.transform=`scaleX(${kl(J.laerm,0,1)})`;
 // Kompass
 const c=kx(),B=c.canvas.width,H_=c.canvas.height,s=B/kB,mi=kB/2,gr=kB*.41964;c.setTransform(s,0,0,s,0,0);c.clearRect(0,0,kB,44);const blick=-(J.geist||J).yaw;const o=g=>{let d=(g-blick)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d};c.textAlign='center';const wi=t('wind'),sf_=getComputedStyle(document.body).fontFamily;for(let g=0;g<360;g+=15){const d=o(g*Math.PI/180);if(Math.abs(d)>1.15)continue;const x=mi+d*gr,al=1-Math.abs(d)/1.15;c.globalAlpha=al;c.fillStyle='#e9dcc0';const n=g%45?null:wi[g/45];if(n){c.font=(g%90?'600 12px ':'700 17px ')+sf_;c.fillText(n,x,17)}else c.fillRect(x-.7,7,1.4,7)}
 // Erst alle Marken sammeln: rang 0 Gefahr, 1 Leute, Ziele und Lager, 2 Wild und Pflanzen. Am Rand steht ein Pfeil
 const L=[],marke=({x,z,zeichen,text='',farbe='#ffd08a',rang=/^#ff[68]/.test(farbe)?0:1})=>{const p=J.geist?.p||S.Orte.ort(),d=o(Math.atan2(x-p.x,-(z-p.z))),aus=Math.abs(d)>1.1;L.push({X:mi+kl(d,-1.1,1.1)*gr,aus:aus?Math.sign(d):0,b:!aus&&zeichen&&markenBild(zeichen,farbe),zeichen,text:aus?'':String(text),farbe,rang})},punkt=(x,z,farbe,text,rang=1)=>marke({x,z,farbe,text,rang});
 punkt(W.lager[0],W.lager[1],'#d7892e');if(uInst.value>.3)for(const h of S.herden){const l=h.L.filter(t=>!t.tot),e=Math.hypot(h.mitte.x-J.p.x,h.mitte.z-J.p.z);if(l.length&&e<(J.werte.faehrte?700:290))punkt(h.mitte.x,h.mitte.z,'#f0e4c8',(e|0)+'',2)}if(jagd?.d.frei){for(const[x,z,f,n]of Lb.punkte(uInst.value))punkt(x,z,f,n,f==='#ffd08a'?1:2);if(--markenT<0){markenT=4;marken=V5.sammle('marken')}for(const m of marken)marke(m)}else if(jagd?.d.lern)for(const m of prolog.zeichen())marke(m);for(const t of S.tiere)if(t.tot&&!t.zerlegt&&Math.hypot(t.p.x-J.p.x,t.p.z-J.p.z)<300)punkt(t.p.x,t.p.z,'#c5432a','',1);
 c.font='600 11px '+sf_;for(const m of ordneMarken(L,x=>c.measureText(x).width).reverse()){c.globalAlpha=m.aus&&m.rang?.8:1;c.fillStyle=m.farbe;const X=m.X;c.beginPath();
  if(m.aus){c.moveTo(X+m.aus*7,32);c.lineTo(X-m.aus*3,26);c.lineTo(X-m.aus*3,38);c.fill();continue}
  if(m.b){if(m.b.complete&&m.b.naturalWidth)c.drawImage(m.b,X-8,24,16,16)}else if(m.zeichen){c.font='700 14px '+sf_;c.fillText(m.zeichen,X,37)}else{c.moveTo(X,25);c.lineTo(X+5.5,32);c.lineTo(X,39);c.lineTo(X-5.5,32);c.fill()}
  if(m.text){c.font='600 11px '+sf_;c.textAlign='left';c.fillText(m.text,X+10,36);c.textAlign='center'}}c.globalAlpha=1}
// Wichtiges zuerst an seinen Platz; was darauf laege, rueckt zur Seite (Gefahr bis 60 Punkte, anderes 22), verliert die Schrift oder faellt weg.
// Liefert die Wichtigsten zuerst, gemalt wird umgekehrt: die Gefahr liegt oben
export function ordneMarken(L,breit){
 const da=[],frei=(X,w)=>da.every(q=>X+8+w<=q.l||X-8>=q.r),setze=(m,X,w)=>{m.X=X;da.push({l:X-8,r:X+8+w});return true};
 return L.sort((a,b)=>a.rang-b.rang).filter(m=>{
  // am Rand hoechstens zwei Pfeile hintereinander, und keiner auf einem Zeichen oder seiner Schrift
  if(m.aus){
   if(da.filter(q=>q.aus===m.aus).length>1)return false;
   for(let s=0;s<=(m.rang?52:91);s+=13){const X=m.X-m.aus*s;if(da.every(q=>X+7<=q.l||X-7>=q.r)){m.X=X;da.push({l:X-7,r:X+7,aus:m.aus});return true}}
   return false}
  if(m.rang===2&&!m.text)return frei(m.X,-4);
  const w=m.text?breit(m.text)+4:0;
  for(const b of w?[w,0]:[0]){for(let s=0;s<=(m.rang?22:60);s+=2)for(const X of[m.X+s,m.X-s])if(frei(X,b)){if(!b)m.text='';return setze(m,X,b)}}
  return false})}
let marken=[],markenT=0;const bilder={};
function markenBild(n,farbe){if(!Z[n])return null;const k=n+farbe;if(!bilder[k]){const b=bilder[k]=new Image;b.src='data:image/svg+xml,'+encodeURIComponent(Z[n].replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" ').replaceAll('currentColor',farbe))}return bilder[k]}
// ---------- Menue ----------
// Blaetter der Teile entstehen beim ersten Oeffnen
function teilBlatt(n){let e=document.getElementById(n);if(!e){e=document.createElement('section');e.id=n;e.className='blatt breit';e.innerHTML='<header><h2></h2><button class="zur" data-tu="menue"></button></header><div class="inhalt"></div>';$('#menue').parentElement.append(e)}e.querySelector('.zur').textContent=t('zurueck');const i=e.querySelector('.inhalt');i.innerHTML='';const x=V5.fuelle(n,i);e.querySelector('h2').innerHTML=x?schrift(x,{saat:n.length*5}):''}
function zeige(n,still){const war=document.body.dataset.blatt;if(ablage.anderswo)n='anderswo';if(n!=='person')herkunft=null;else if(war&&war!=='person')herkunft={id:war,roll:document.getElementById(war).scrollTop,wer:document.activeElement?.dataset.blPerson};
 if(n&&V5.hatBlatt(n))teilBlatt(n);for(const e of document.querySelectorAll('.blatt'))e.hidden=e.id!==n;document.body.dataset.blatt=n||'';if(n==='menue'){zustand='menue';const v=Lb.v;$('#weiter span').innerHTML=v.geredet.oruna?`${t('weiterspielen')} <small>${t('tag',v.tag)}</small>`:v.tag===1&&v.stunde===8?t(WEIT?'v7.modus.auf':'v5.anzeige.insTal'):t('weiterspielen');$('#vorrat').innerHTML=beute(st);const p=$('#menue [data-tu=faehig]');p.classList.toggle('neu',v.punkte>0);$('#menue [data-tu=jagden]').hidden=WEIT;$('#menue [data-tu=modus]').innerHTML=`${t(WEIT?'v7.modus.tal':'v7.modus.weit')} <small>${t(WEIT?'v7.modus.talText':'v7.modus.weitText')}</small>`}if(n==='pause')pauseBlatt();Lb?.blatt(n);if(n==='jagden')jagdenBlatt();if(n==='werkstatt')werkstattBlatt();if(n==='optionen')optionenBlatt();if(n==='messung')messungBlatt();if(n==='steuerung'){Ein.hilfe();$('#steuerung .lehre').innerHTML=zustand==='menue'&&!S.gast&&!(S.mit>0)?prolog.knopf():''}const f=n&&!still&&(document.querySelector(`#${n} :is([data-setz],[data-schlaf],[data-koche]):not([disabled])`)||document.querySelector(`#${n} button:not([disabled])`));if(f)f.focus({preventScroll:true})}
function jagdenBlatt(){const kopf=kapitel.kopf();let e=$('#jagden .kap-oben');if(!e)$('#jagden .karten').before(e=Object.assign(document.createElement('div'),{className:'kap-oben'}));e.innerHTML=kopf;$('#jagden .karten').innerHTML=JAGDEN.map((d,i)=>{const hier=kapitel.karteFuer(i),zu=i>st.offen&&!hier;return`<button class="jk${hier?' hier':''}" ${hier?'data-kap="jetzt"':`data-jagd="${i}"`} ${zu?'disabled':''} style="--bild:url(assets/karten/${d.id}.jpg)"><span class="t">${schrift(jt(d).titel,{saat:d.id.length*7})}</span><small>${t('v10.kap.nr',i+1)} · ${jt(d).ort}</small><em>${zu?t('jagdZu',jt(JAGDEN[i-1]).titel):jt(d).text}</em>${zu?'':`<span class="haende klein">${[0,1,2].map(k=>`<i class="${k<(st.best[d.id]||0)?'ja':''}">${Z.hand}</i>`).join('')}</span>`}${zu?Z.schloss:''}</button>`}).join('')}
function werkstattBlatt(){$('#werkstatt .vorrat').innerHTML=beute(st);$('#werkstatt .waren').innerHTML=KAUF.map(k=>{const hat=st.kauf[k.id],geht=Object.entries(k.k).every(([a,n])=>st[a]>=n);return`<button class="ware ${hat?'hat':''}" data-kauf="${k.id}" ${hat||!geht?'disabled':''}>${Z[k.i]}<span><strong>${t('kauf.'+k.id)[0]}</strong><small>${t('kauf.'+k.id)[1]}</small></span><span class="preis">${hat?t('gefertigt'):Object.entries(k.k).map(([a,n])=>`<b class="${st[a]>=n?'':'fehlt'}">${n}${Z[a]}</b>`).join('')}</span></button>`}).join('');ruestung.neuVorrat=v=>{v.innerHTML=beute(st)};ruestung.werkstatt()}
// Grafik: eine der vier Stufen, dazu im eingeklappten Teil einzelne Abweichungen (ein.eigen). gestartet: damit laeuft das Spiel gerade
let gestartet={},offen=false;const VIER=['niedrig','mittel','hoch','ultra'],grundstufe=()=>STUFEN[ein.stufe]?ein.stufe:Q.name;
const eigenAn=()=>Object.keys(ein.eigen).length,musLaden=()=>grundstufe()!==Q.name||!!VIERK.paket&&!!ein.tex4k!==VIERK.an||Object.keys(REGLER).some(k=>!SOFORT.has(k)&&(ein.eigen[k]||Q.name)!==(gestartet[k]||Q.name));
const stufeHinweis=()=>musLaden()?`<button data-tu="neuladen">${t('jetztLaden')}</button>`:t('neuLaden');
function erweitert(w){const g=grundstufe(),e=ein.eigen,W=werteVon(g,e),G=k=>'v11.grafik.'+k,vier=VIER.map((k,i)=>[k,t('stufen')[i]]);
 return`<p class="mehr"><button type="button" data-tu="erweitert" aria-expanded="${offen}" aria-controls="grafikMehr">${t(G('erweitert'))}<small>${eigenAn()?t(G('eigene'),eigenAn()):''}</small></button>${zustand==='menue'?`<button type="button" class="knopf test" data-tu="messung">${t('v11.messung.titel')}</button>`:''}</p><div id="grafikMehr" class="felder" ${offen?'':'hidden'}>`
 +w('px',t(G('px')),[.5,.67,.75,1,1.25,1.5].map(v=>[v,t('prozent',Math.round(v*100))]),W.px)+w('msaa',t(G('msaa')),[...[2,4,8].map(v=>[v,v+'×']),[1,t('v15.grafik.guete')],[.5,t('v15.grafik.tempo')]],W.msaa)+(W.zeit?`<p class="hinweis">${t('v15.grafik.zeitText')}</p>`:'')
 +Object.keys(REGLER).map(k=>w(k,t(G(k)),vier,e[k]||g)).join('')+w('rate',t(G('rate')),[[0,t(G('frei'))],...[30,60,90,120].map(v=>[v,v])])
 +(VIERK.paket?w('tex4k',t('v12.tex.titel'),[[false,t('aus')],[true,t('an')]])+`<p class="hinweis">${t(VIERK.aus?'v12.tex.aus':'v12.tex.text',zahl(VIERK.paket.mb/1024,1))}</p>`:'')
 +(eigenAn()?`<p class="hinweis"><button type="button" data-tu="wieStufe">${t(G('zurueck'))}</button></p>`:'')+'</div>'}
// was ohne Neuladen geht, sofort uebernehmen. Die Grundstufe wechselt erst beim Laden
function grafikSofort(){if(grundstufe()!==Q.name)return;const n=werteVon(Q.name,ein.eigen);let neu=false;for(const k of['px','msaa','zeit','spiegel','ssr','wolken','ao','gi','kon','strahl','sonden','leute','leuteZahl'])if(Q[k]!==n[k]){Q[k]=n[k];neu=true}if(neu)groesse()}
function setzeEigen(k,v){const g=grundstufe(),n=typeof v==='number',vor=n?STUFEN[g][k]:g;if(v===vor)delete ein.eigen[k];else ein.eigen[k]=v;sichere();grafikSofort();
 const f=document.activeElement===document.querySelector(`#optionen [data-eigen="${k}"][value="${v}"]`);optionenBlatt();if(f)document.querySelector(`#optionen [data-eigen="${k}"][value="${v}"]`)?.focus()}
// ---------- Grafiktest (messung.js) ----------
let testZiel=1,testAb=false,testErg=null;const M=k=>t('v11.messung.'+k);
function messungBlatt(){const el=$('#messung .felder'),e=testErg&&vorschlag(testErg.erg,testZiel,testErg.stufe,testErg.eigen);
 const ziele=`<fieldset><legend>${M('ziel')}</legend><div>${M('ziele').map((x,i)=>`<label><input type="radio" name="testziel" data-ziel="${i}" ${i===testZiel?'checked':''}><span>${x}</span></label>`).join('')}</div></fieldset><p class="hinweis">${M('zielText')[testZiel]}</p>`;
 if(!e){el.innerHTML=`<p>${M('text')}</p>${ziele}<p><button type="button" class="knopf" data-tu="messlos">${M('los')}</button></p>`;return}
 const name=(k,v)=>k==='px'?t('prozent',Math.round(v*100)):k==='msaa'?v>1?v+'×':t('v15.grafik.'+(v===1?'guete':'tempo')):t('stufen')[VIER.indexOf(v)],wer=['prozessor','karte'].map(w=>[w,e.szenen.filter(s=>s.wer===w).length]).sort((a,b)=>b[1]-a[1])[0],neu=Object.keys(e.werte).filter(k=>e.werte[k]!==e.von[k]);
 el.innerHTML=`${ziele}<table class="messwerte"><thead><tr><th></th><th>${M('jetzt')}</th>${e.gleich?'':`<th>${M('vorschlag')}</th>`}</tr></thead><tbody>${e.szenen.map((s,i)=>`<tr><th>${M('szenen')[i]}</th><td>${t('v11.messung.bilder',s.jetzt)}</td>${e.gleich?'':`<td>${t('v11.messung.bilder',s.dann)}</td>`}</tr>`).join('')}</tbody></table>
 <p>${wer[1]?M(wer[0]):M('luft')}${e.knapp?' '+M('knapp'):''}</p>${e.gleich?`<p>${M('passt')}</p>`:`<ul class="messneu">${neu.map(k=>`<li>${t('v11.grafik.'+k)}: ${name(k,e.von[k])} → <b>${name(k,e.werte[k])}</b></li>`).join('')}</ul>`}
 <p class="messknoepfe">${e.gleich?'':`<button type="button" class="knopf" data-tu="messnimm">${M('nehmen')}</button>`}<button type="button" class="knopf" data-tu="optionen">${M('lassen')}</button><button type="button" class="knopf" data-tu="messlos">${M('nochmal')}</button></p>`}
async function messLauf(kurz=0){if(zustand!=='menue'||Messung.an)return null;zustand='messung';testAb=false;testErg=null;zeige(null);const alt=skala;skala=1;const l=$('#messlauf');l.querySelector('button').textContent=M('abbrechen');let erg=null;
 const weg=()=>{if(document.hidden)testAb=true};document.addEventListener('visibilitychange',weg);
 try{erg=await messe({S,lager:lagerSzene,schwarz,groesse,kurz,ab:()=>testAb,melde(i){l.hidden=false;l.querySelector('span').textContent=t('v11.messung.laeuft',i+1,M('szenen')[i]);l.querySelector('i').style.width=(i+1)*25+'%'}})}catch(e){console.error('Grafiktest',e)}
 finally{document.removeEventListener('visibilitychange',weg);l.hidden=true;skala=alt;groesse();await schwarz(true,250);zustand='menue';lagerSzene();if(erg)window.GRAFIKERG=erg;if(erg)testErg={erg,stufe:Q.name,eigen:{...gestartet,...Object.fromEntries(Object.entries(ein.eigen).filter(([k])=>SOFORT.has(k)))}};zeige('messung');await schwarz(false,400)}return erg}
const SCHRIFT=[1,1.15,1.3],schriftGross=()=>document.documentElement.style.setProperty('--sg',SCHRIFT.includes(+ein.schrift)?+ein.schrift:1);schriftGross();
function optionenBlatt(){const r=(k,n,a,b,s,f)=>`<label><span>${n}</span><input type="range" data-ein="${k}" min="${a}" max="${b}" step="${s}" value="${ein[k]}"><output>${f(ein[k])}</output></label>`;const w=(k,n,L,e)=>`<fieldset><legend>${n}</legend><div>${L.map(([v,x])=>`<label><input type="radio" name="${k}" data-${e===undefined?'ein':'eigen'}="${k}" value="${v}" ${String(e??(k==='stufe'?grundstufe():k==='sprache'?sprache():ein[k]))===String(v)?'checked':''}><span>${x}</span></label>`).join('')}</div></fieldset>`;const an=[[true,t('an')],[false,t('aus')]],zu=[[false,t('aus')],[true,t('an')]];$('#optionen .felder').innerHTML=w('sprache',t('sprache'),Object.entries(SPRACHEN).map(([k,v])=>[k,v.name]))+w('stufe',t('grafik'),['niedrig','mittel','hoch','ultra'].map((k,i)=>[k,t('stufen')[i]]))+`<p class="hinweis" id="stufeH">${stufeHinweis()}</p>`+erweitert(w)+w('auto',t('auto'),an)+(S.gast?'':`<p class="mehr"><button type="button" data-blatt="staende">${t('v13.stand.titel')}</button></p>`)+w('grad',t('schwer'),t('grade').map((g,i)=>[i,g]))+w('blut',t('blut'),an)+w('balken',t('v7.ruest.balken'),an)+w('schulter',t('v8.ich.sicht'),[[false,t('v8.ich.augen')],[true,t('v8.ich.ueber')]])+w('yinv',t('yinv'),zu)+Ein.felder(r,w,zu,v=>wert('maus',v))+r('fov',t('fov'),55,95,1,v=>wert('fov',v))+w('schwank',t('v12.hilfen.schwank'),an)+w('schrift',t('v12.hilfen.schrift'),t('v12.hilfen.schriftWie').map((x,i)=>[SCHRIFT[i],x]))+r('alles',t('alles'),0,1,.01,v=>wert('alles',v))+r('musik',t('musik'),0,1,.01,v=>wert('musik',v))+`<p class="mehr"><button type="button" data-blatt="dank">${t('v15.dank.titel')}</button></p>`}
const wert=(k,v)=>/^(maus|tipp|padm)$/.test(k)?zahl(+v,2):k==='fov'?v+'°':t('prozent',Math.round(v*100));
// ein Blatt mitten im Spiel oeffnen; die Welt haelt an
function blatt(n){if(zustand!=='jagd')return;Lb.schluss(1);klick();zustand='pause';J.taste={};J.instinkt=0;J.greif=0;J.ziel=0;J.zoom=0;zurueck='welt';if(d5())Lb.sichern();entsperren();zeige(n)}
// Vom Blatt einer Person geht es zurueck dorthin, wo man sie angeklickt hat, an dieselbe Stelle
let herkunft=null;const heimwaerts=()=>{const h=herkunft;herkunft=null;if(!h||document.body.dataset.blatt!=='person')return false;klick();zeige(h.id,1);const e=document.getElementById(h.id);e.scrollTop=h.roll;(e.querySelector(`[data-bl-person="${h.wer}"]`)||e.querySelector('.zur'))?.focus({preventScroll:true});return true};
let zurueck='menue';const aus=()=>{klick();zurueck=zustand==='pause'?'pause':'menue'};const TU={menue(){if(heimwaerts())return;TU.schliesse()},schliesse(){herkunft=null;if(zurueck==='welt'){TU.fortsetzen();return}klick();if(zurueck==='pause'){zeige('pause')}else zeige('menue')},jagden(){aus();zeige('jagden')},faehig(){aus();zeige('faehig')},sippe(){aus();zeige('sippe')},lager(){starte(FREI)},werkstatt(){aus();zeige('werkstatt')},optionen(){aus();zeige('optionen')},aussehen(){aus();zeige('aussehen')},foto(){if(!J.foto.darf())return;aus();zeige('foto')},steuerung(){aus();zeige('steuerung')},weiter(){if(prolog.fragt()){aus();zeige('prologwahl');return}starte(FREI)},modus(){klick();if(zustand!=='menue')return;sichere();reiche(ein);wechsle(WEIT?'tal':'weit')},naechste(){starte(JAGDEN[JAGDEN.indexOf(letzte)+1]||FREI)},nochmal(){starte(letzte,letzteO)},fortsetzen(){if(ablage.anderswo)return;klick();zeige(null);zustand='jagd';S.ton.pause(false);sperren();zuletzt=performance.now()},aufgeben(){zustand='jagd';S.ton.pause(false);zurueck='menue';ende(!!jagd.fertig||!!jagd.d.frei)},pause(){pause()},vollbild(){klick();const d=document.documentElement;ein.voll=!document.fullscreenElement;sichere();if(!d.requestFullscreen){melde(t('v5.eingabe.keinVoll'));return}try{document.fullscreenElement?document.exitFullscreen():d.requestFullscreen({navigationUI:'hide'}).then(()=>Ein.modus==='touch'&&screen.orientation?.lock?.('landscape').catch(()=>{})).catch(()=>melde(t('keinVoll')))}catch{}}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!S)return;S.ton.start().then(()=>{if(zustand==='menue'&&!S.ton.mu)S.ton.musik('musik_lager')});if(ablage.anderswo&&b.dataset.tu!=='neuladen')return;if(TU[b.dataset.tu]){TU[b.dataset.tu]();return}if(b.dataset.blatt){if(zurueck==='welt'&&zustand==='pause')klick();else aus();zeige(b.dataset.blatt);return}if(Lb.klick(b)||V5.klick(b))return;if(b.dataset.jagd!==undefined){zurueck='menue';starte(JAGDEN[+b.dataset.jagd])}if(b.dataset.kauf){const k=KAUF.find(x=>x.id===b.dataset.kauf);if(st.kauf[k.id]||!Object.entries(k.k).every(([a,n])=>st[a]>=n))return;for(const a in k.k)st[a]-=k.k[a];st.kauf[k.id]=1;sichere();S.ton.spiel('fund',.7);ausruesten();werkstattBlatt()}});
function sprich(id){ein.sprache=waehle(id);sichere();beschrifte(1)}
document.addEventListener('input',e=>{if(e.target.id==='sprachwahl'){sprich(e.target.value);$('#sprachwahl').focus();return}if(e.target.dataset?.ziel){testZiel=+e.target.dataset.ziel;messungBlatt();$(`#messung [data-ziel="${testZiel}"]`).focus();return}const eig=e.target.dataset?.eigen;if(eig){const v=e.target.value;setzeEigen(eig,Number.isNaN(+v)?v:+v);return}const k=e.target.dataset?.ein;if(!k)return;let v=e.target.value;if(k==='sprache'){sprich(v);document.querySelector(`[data-ein=sprache][value=${v}]`)?.focus();return}v=v==='true'?true:v==='false'?false:Number.isNaN(+v)?v:+v;ein[k]=v;sichere();const o=e.target.parentElement.querySelector('output');if(o)optionenText(o,k,v);if(k==='alles'||k==='musik'){S.ton.vol[k]=v;S.ton.laut()}if(k==='auto'&&!v){skala=1;groesse()}if(k==='links')document.body.dataset.hand=v?'links':'rechts';if(k==='rate')faellig=0;if(k==='schrift')schriftGross();if(k==='tex4k'){VIERK.aus=false;vierkZahl(0);optionenBlatt();document.querySelector(`#optionen [name=tex4k][value=${v}]`)?.focus()}if(k==='stufe'){ein.eigen={};sichere();grafikSofort();optionenBlatt();document.querySelector(`#optionen [name=stufe][value=${v}]`)?.focus()}ausruesten()});
TU.neuladen=()=>{sichere();location.reload()};TU.erweitert=()=>{klick();offen=!offen;optionenBlatt();document.querySelector('#optionen [data-tu=erweitert]').focus();if(offen&&!VIERK.paket)paket4k().then(p=>{if(p&&offen&&document.body.dataset.blatt==='optionen')optionenBlatt()})};TU.messung=()=>{klick();testErg=window.GRAFIKPROBE?{erg:window.GRAFIKPROBE,stufe:Q.name,eigen:{}}:null;zeige('messung')};TU.messlos=()=>{klick();messLauf(window.GRAFIKKURZ)};TU.messab=()=>{klick();testAb=true};TU.messnimm=()=>{const e=vorschlag(testErg.erg,testZiel,testErg.stufe,testErg.eigen);klick();ein.stufe=e.stufe;ein.eigen=e.eigen;if(musLaden())TU.neuladen();else{sichere();grafikSofort();zeige('optionen')}};TU.wieStufe=()=>{klick();ein.eigen={};sichere();grafikSofort();optionenBlatt();document.querySelector('#optionen [data-tu=erweitert]').focus()};const optionenText=(o,k,v)=>o.textContent=wert(k,v);
// ---------- Pause ----------
function pause(){if(zustand!=='jagd')return;Lb.schluss(1);if(jagd?.d.frei)Lb.sichern();zustand='pause';J.taste={};J.instinkt=0;J.greif=0;J.ziel=0;J.zoom=0;zurueck='pause';entsperren();S.ton.pause(true);zeige('pause')}
function pauseBlatt(){if(!jagd)return;const f=jagd.d.frei;$('#pause .info').textContent=f?t('tag',Lb.v.tag)+' · '+t('reicht',zahl(Lb.D.tage,1)):jt(jagd.d).titel+' · '+jt(jagd.d).ziel;$('#pause .stand').textContent=ablage.voll?t('v5.anzeige.stand.pause'):'';$('#pause nav').innerHTML=[['fortsetzen',f?'weiterspielen':'fortsetzen'],...f?[['sippe','sippe']]:[],['faehig','faehig'],['aussehen','v8.ich.titel'],...S.mit>0||J.geist?[]:[['foto','v12.foto.titel']],['steuerung','steuerung'],['optionen','optionen'],...f?[]:[['nochmal','neu']],['aufgeben',f?ablage.voll?'v5.anzeige.stand.menue':'zumMenue':jagd.d.lern?`v12.prolog.${jagd.o.wieder||jagd.fertig?'raus':'ueber'}`:jagd.fertig?'heim':'abbrechen']].map(([a,b])=>`<button data-tu="${a}">${t(b)}</button>`).join('')+(f&&prolog.fuehrt?`<button data-prolog="wegaus">${t('v12.prolog.wegAus')}</button>`:'')}
// Der Browser hat die Grafikkarte weggenommen (Handys tun das bei Speichermangel): sichern und neu laden anbieten
const vierkZahl=n=>{try{if(n===undefined)return+localStorage.getItem('steinzeitjagd4k')||0;if(n)localStorage.setItem('steinzeitjagd4k',n);else localStorage.removeItem('steinzeitjagd4k')}catch{}return 0};
function verloren(){if(VIERK.an)vierkZahl(9);if(zustand==='jagd')pause();if(mobil())ein.stufe='niedrig';sichere();window.HALT=1;zeige('verloren')}
// In einem anderen Fenster geht es weiter: hier steht alles still, bis neu geladen wird
function anderswo(){if(zustand==='jagd')pause();window.HALT=1;S.ton.pause(true);zeige('anderswo')}
// Maus, Tastatur, Finger und Gamepad stehen in eingabe.js
const ZUGANG={get S(){return S},get J(){return J},get Lb(){return Lb},get jagd(){return jagd},get zustand(){return zustand},get zurueck(){return zurueck},get tat(){return tat},ein,TU,zeige,blatt,pause,ende,melde,neuesGeraet,stumm(){S.ton.stumm=!S.ton.stumm;S.ton.laut();melde(t(S.ton.stumm?'tonAus':'tonAn'))}};
// fuer Tests
export const test={V5,prolog,LERNE,Anzeige,ablage,ausruesten,starte,ende,schritt,JAGDEN,FREI,st,ein,TU,zeige,blatt,pause,get Lb(){return Lb},get jagd(){return jagd},get zustand(){return zustand},set zustand(v){zustand=v}};window.test=test;
los();
