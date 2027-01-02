// Eingabe: Maus und Tastatur, Beruehrung, Gamepad. Drei Geraete, dieselben Handlungen, dasselbe Spiel.
// Das zuletzt benutzte Geraet gilt (modus, auch in body.dataset.modus). Danach richten sich Anzeige, Knoepfe und alle Texte (sprache.js).
//
// Ein.binde(G)      einmal beim Start; G ist der Zugang zum Spiel (spiel.js)
// Ein.schritt(echt) je Bild, ganz vorn in schritt(), auch in Pause und Menue: Gamepad, Daumenstick, Zustandswechsel
// sperren(), entsperren() Maus fangen und freigeben; mit Fingern geht es stattdessen ins Vollbild
import {RUNDE} from './modus.js';import {jagdtrupp} from './jagdtrupp.js';import {nahkampf} from './nahkampf.js';import {V5} from './anschluss.js';import {istLage} from './anzeige.js';import {Z} from './zeichen.js';import {geschont} from './personen.js';
import {t,satz,taste,tastenBild,knopfBild,nimmGeraet,padZeichen} from './sprache.js';

const $=s=>document.querySelector(s),kl=(x,a,b)=>Math.max(a,Math.min(b,x));
const bild=d=>`<svg class="bild" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const strich=(d,w)=>`<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="${w}" d="${d}"/>`;
const RING=strich('M12 2.300c5.800 0 9.700 4 9.700 9.700s-4 9.700-9.700 9.700S2.300 17.700 2.300 12 6.300 2.300 12 2.300z',1.4);
Object.assign(Z,{
 // Baum der Faehigkeiten, Daumenstick, Handy hochkant, genauer hinsehen
 naeher:bild(strich('M3 8.500V3h5.500M15.500 3H21v5.500M21 15.500V21h-5.500M8.500 21H3v-5.500',1.9)+'<circle cx="12" cy="12" r="3.300" fill="currentColor"/>'),
 handy:bild(strich('M8.300 2.500h7.400c1 0 1.800.8 1.800 1.800v15.400c0 1-.8 1.800-1.800 1.800H8.300c-1 0-1.800-.8-1.800-1.800V4.300c0-1 .8-1.800 1.800-1.800zM10.800 18.700h2.400',1.6)),
 faehig:bild(strich('M12 21.500v-7M12 14.500C11.500 11 9 9.500 5.800 8.800M12 14.500c.5-3.500 3-5 6.200-5.700M12 14.500V6',1.8)+'<g fill="currentColor"><circle cx="5" cy="8" r="2.700"/><circle cx="19" cy="8" r="2.700"/><circle cx="12" cy="4.200" r="2.900"/></g>'),
 laufen:bild(RING+'<circle cx="12" cy="10.200" r="4.300" fill="currentColor"/>'+'<path fill="currentColor" d="M12 3.300 14 5.300H10zM20.700 12l-2 2v-4zM3.300 12l2-2v4zM12 20.700l-2-2h4z"/>'),
 ...Object.fromEntries([['Kreuz','M8.500 8.500l7 7M15.500 8.500l-7 7'],['Kreis','M12 7.700a4.300 4.300 0 1 0 .1 0z'],['Quadrat','M8.300 8.300h7.400v7.400H8.300z'],['Dreieck','M12 7.300l4.600 7.900H7.400z']].map(([n,d])=>['ps'+n,bild(RING+strich(d,1.9))])),
 ...Object.fromEntries(['L1','R1','L2','R2'].map(n=>['ps'+n,bild(strich(n[1]==='2'?'M4.500 21.500C3 15 3 8 5.500 3.500c4.300-1.700 8.700-1.700 13 0C21 8 21 15 19.500 21.500z':'M2 17.500V11c1-4 5-5 10-5s9 1 10 5v6.500z',1.5)+`<text x="12" y="${n[1]==='2'?16.4:15.4}" text-anchor="middle" font-size="9.500" font-weight="700" fill="currentColor">${n}</text>`)]))});

// Handy oder Tablet ohne Maus
export const mobil=()=>navigator.maxTouchPoints>0&&matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches;
let G=null,modus='maus';
// Zugang fuer spiel.js
export const Ein={get modus(){return modus},binde,schritt,loslassen,setze,haelt,sparsam,hilfe,felder,ruettle,knoepfeNeu};
// Teil am Verteiler (anschluss.js)
export const eingabe={name:'eingabe',
 // der Reiter eines Geraets im Blatt "Steuerung"
 klick(b){if(!b.dataset.geraet)return false;hilfe(b.dataset.geraet);$(`#steuerung [data-geraet=${b.dataset.geraet}]`)?.focus({preventScroll:true});return true}};

// ---------- Welches Geraet ----------
let texteAlt=null;
function setze(m){
 if(m===modus)return;
 loslassen();modus=m;document.body.dataset.modus=m;
 if(m==='touch')fangWeg();
 nimmGeraet(m);
 // Unter einem Finger darf sich das Blatt nicht erneuern, sonst geht der Klick verloren
 clearTimeout(texteAlt);texteAlt=setTimeout(neueTexte,m==='touch'?420:0)}
function neueTexte(){if(finger.size||unten.size){texteAlt=setTimeout(neueTexte,250);return}G.neuesGeraet();knoepfeNeu()}
const textfeld=e=>!!e?.matches?.('input[type=text],input[type=search],input:not([type]),textarea,[contenteditable]');
// die Welt laeuft und hoert auf den Spieler
const spielt=()=>G.zustand==='jagd'&&!G.Lb.rede&&!haelt();
// Handy hochkant: Das Spiel wartet, bis das Geraet quer liegt. Menues gehen trotzdem
function haelt(){return modus==='touch'&&G.zustand==='jagd'&&innerHeight>innerWidth&&innerWidth<600}
// so viele Millisekunden soll ein Bild mindestens dauern: Pause und Menue sollen das Handy nicht waermen
function sparsam(){if(modus!=='touch'||G.J?.foto?.an)return 0;return G.zustand==='pause'||haelt()?200:G.zustand==='menue'?32:0}
function ruettle(stark,ms){if(!G.ein.vib)return;try{if(modus==='touch')navigator.vibrate?.(ms);else if(modus==='pad')gamepad?.vibrationActuator?.playEffect?.('dual-rumble',{duration:ms,strongMagnitude:stark,weakMagnitude:Math.min(1,stark*1.3)})?.catch?.(()=>{})}catch{}}

// ---------- Maus fangen ----------
// freie: Umgebung faengt die Maus nicht (eingebettete Fenster); dann drehen Mausbewegung und Bildrand
let freie=false,kante=0,hatte=false,fehl=0,seit=0;
const nein=()=>{if(modus!=='maus')return;fehl++;if(!hatte)freie=true},zu=()=>document.pointerLockElement===$('#c');
export function sperren(){
 if(modus==='touch')ganz();
 if(modus!=='maus')return;
 const c=$('#c');
 try{const p=c.requestPointerLock?.({unadjustedMovement:true});if(p?.catch)p.catch(()=>{const q=c.requestPointerLock();q?.catch?.(()=>{})});else if(!c.requestPointerLock)freie=true}catch{nein()}
 setTimeout(()=>{if(!zu()&&!hatte&&!freie)nein()},700)}
export function entsperren(){try{document.exitPointerLock?.()}catch{}}
// Reihenfolge wichtig: ohne hatte=false waere die Freigabe eine Pause
function fangWeg(){hatte=false;freie=false;kante=0;entsperren()}
function fangGewechselt(){
 if(zu()){hatte=true;freie=false;fehl=0;seit=performance.now();return}
 if(!hatte||G.zustand!=='jagd'||G.Lb.rede)return;
 if(performance.now()-seit<200){/* sofort wieder freigegeben */hatte=false;freie=true;fehl=Math.max(fehl,2)+1}else G.pause()}
// Handy und Tablet: Vollbild im Querformat, wo es das gibt. Nur unmittelbar aus einem Tippen heraus
function ganz(){
 const d=document.documentElement;
 if(!G.ein.voll||document.fullscreenElement||!d.requestFullscreen)return;
 try{d.requestFullscreen({navigationUI:'hide'}).then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{})}catch{}}

// ---------- Handlungen, gleich fuer Finger und Gamepad ----------
// an: true beim Druecken, false beim Loslassen
let wartet=false;
const TAT={
 // wer beim Nachladen schon drueckt, spannt, sobald der naechste Pfeil aufliegt
 schuss(an){const J=G.J;wartet=!!an&&J.waffe==='bogen'&&J.lade>0;if(!an)J.druck(false);else if(!(J.schneid>0))J.druck(true)},
 zweit(an){G.J.druck2(an)},
 abbruch(an){if(an){G.J.ziel=G.J.zoom=G.J.ausholen=G.J.holt=0;wartet=false}},
 // im Wasser ab und auf; wer hockt, steht zum Springen erst auf
 ducken(an){const J=G.J;J.taste.ab=an?1:0;if(an&&!J.schw)J.taste.hock=J.taste.hock?0:1},
 sprung(an){const J=G.J;if(an&&J.taste.hock&&!J.schw){J.taste.hock=0;return}J.taste.sprung=an?1:0},
 tun(an){const J=G.J;J.greif=an?1:0;if(!an)return;if(G.tat?.art==='heim')G.ende(true);else if(G.jagd.d.frei)G.Lb.greife()},
 instinkt(an){G.J.instinkt=an?1:0},
 heil(an){if(an)G.Lb.heile()},
 treiben(an){if(an&&(G.jagd.d.frei||jagdtrupp.leute.length))jagdtrupp.taste()},
 befehl(an,w){if(an)jagdtrupp.nimm(+w)},
 // wie die Taste 1: erst der Bogen, dann die Pfeile
 pfeile(an){const J=G.J;if(!an)return;if(J.waffe==='bogen'&&!J.wneu&&!J.schw)G.Lb.pfeilwahl();else J.nimm('bogen')},
 waffe(an,w){if(!an)return;if(w==='bogen')TAT.pfeile(1);else if(w==='keule'||w==='axt'||w==='dolch')nahkampf.nimmHand();else if(w==='speer'||G.J.hw?.hat(w))G.J.hw?G.J.hw.nimm():G.J.nimm('speer');else if(w==='bola')nahkampf.bola();else G.J.nimm(w)},
 // steht das Band mit der Frist da, zaehlt nur eins: Waffe weg
 naechste(an){if(an)istLage('frist')?G.J.nimm('fackel'):blaettern(1)},
 sippe(an){if(an)G.blatt('sippe')},
 faehig(an){if(an)G.blatt('faehig')},
 pause(an){if(an)G.pause()}};
const tat=(n,an,w)=>an&&G.J.geist&&!/^(tun|sprung|ducken|pause|sippe|faehig|KeyN)$/.test(n)?0:n.startsWith('Key')?code(n,an):TAT[n]?.(an,w);
function blaettern(d){const J=G.J,L=nahkampf.liste,n=L.length;J.nimm(L[(L.indexOf(J.wneu||J.waffe)+(d>0?1:n-1)+n)%n])}
// Tasten der anderen Teile (G, V, R, B …), auch wenn ein Finger oder Knopf sie drueckt
const codes=new Set;
function code(c,an){if(an?!G.jagd?.d.frei||G.J.geist&&c!=='KeyN':!codes.has(c))return;an?codes.add(c):codes.delete(c);V5.taste(c,an)}
const kennt=c=>V5.teile.some(x=>typeof x.tasten?.[c]==='function');
// alles loslassen: anderes Geraet, Fenster ohne Fokus, neuer Zustand
function loslassen(){
 fingerWeg();for(const c of[...codes])code(c,false);wartet=false;
 const J=G?.J;if(J){J.decke?.(false);J.ausholen=J.holt=0;J.taste={};J.stick=null;J.instinkt=0;J.greif=0;J.ziel=0;J.zoom=0}kante=0}

// ---------- Verbinden ----------
function binde(g){
 G=g;if(mobil()){modus='touch';nimmGeraet(modus)}
 document.body.dataset.modus=modus;document.body.dataset.hand=g.ein.links?'links':'rechts';baue();
 document.addEventListener('pointerlockerror',nein);document.addEventListener('pointerlockchange',fangGewechselt);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)G.pause()});
 addEventListener('keydown',tasteAn);addEventListener('keyup',tasteAus);addEventListener('blur',loslassen);
 addEventListener('mousemove',mausZieht);addEventListener('mousedown',mausDrueckt);addEventListener('mouseup',mausLaesst);
 addEventListener('contextmenu',e=>{if((G.zustand==='jagd'||G.zustand==='pause')&&!textfeld(e.target)&&!e.target.closest?.('.fo-da'))e.preventDefault()});
 addEventListener('wheel',e=>{if(G.zustand!=='jagd')return;if(G.Lb.rede)G.Lb.rad(e.deltaY);else if(jagdtrupp.offen)jagdtrupp.rad(e.deltaY);else blaettern(e.deltaY)},{passive:true});
 for(const[n,f]of[['pointerdown',fingerAuf],['pointermove',fingerZieht],['pointerup',e=>fingerAb(e,0)],['pointercancel',e=>fingerAb(e,1)],['click',schluck]])addEventListener(n,f,{capture:true,passive:n!=='click'});
 addEventListener('gamepaddisconnected',()=>{if(modus==='pad')G.pause()});
 // Bildschirmtastatur: das Feld darueber holen
 addEventListener('focusin',e=>{if(modus==='touch'&&textfeld(e.target))setTimeout(()=>e.target.scrollIntoView({block:'center',behavior:'smooth'}),320)})}

// ---------- Tastatur ----------
const LAUF={KeyW:'v',ArrowUp:'v',KeyS:'z',ArrowDown:'z',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r',ShiftLeft:'lauf',ShiftRight:'lauf',Space:'sprung'};
// Blaetter, die Escape und B nicht schliessen
const STEHT=['menue','ergebnis','pause','verloren','anderswo'];
const IMFLUGZU=/^(Digit\d|KeyF|KeyT|KeyH|KeyQ)$/;
let tabHalt=false;// Tab hat das Blatt geoeffnet und ist noch unten
function tasteAn(e){
 const c=e.code,{J,Lb,jagd,zustand,TU}=G,b=document.body.dataset.blatt;
 if(!J||!Lb||textfeld(e.target)&&(c!=='Escape'||e.isComposing))return;
 if(c)setze('maus');
 if(c==='Tab'&&e.repeat&&tabHalt)e.preventDefault();
 if(zustand==='jagd'&&Lb.rede)Lb.taste(e);
 else if(zustand==='jagd'){
  if(J.geist&&IMFLUGZU.test(c));// als Rabe hat man keine Haende
  else if(LAUF[c]){if(LAUF[c]==='lauf'&&G.ein.umschalt&&!J.ziel){if(!e.repeat){rennUm=!rennUm;J.taste.lauf=rennUm?1:0}}else if(!(c==='Space'&&e.repeat))J.taste[LAUF[c]]=1;e.preventDefault()}
  else if(c==='KeyC'){J.taste.ab=1;if(!e.repeat&&!J.schw)J.taste.hock=J.taste.hock?0:1}
  else if(c==='KeyQ')J.instinkt=1;
  else if(c==='KeyE'){J.greif=1;if(!e.repeat&&jagd.d.frei)Lb.greife()}
  else if(c==='KeyH'&&!e.repeat)Lb.heile();
  else if(c==='KeyT'&&!e.repeat){if(!RUNDE&&jagd.d.frei||jagdtrupp.leute.length)jagdtrupp.taste()}
  else if(jagdtrupp.offen&&/^Digit[1-9]$/.test(c)){if(!e.repeat)jagdtrupp.nimm(+c[5]-1)}
  else if(jagdtrupp.offen&&c==='Enter')jagdtrupp.taste();
  else if(jagdtrupp.offen&&c==='Escape'&&!e.repeat)jagdtrupp.zu();
  else if((c==='Tab'||c==='KeyK')&&!e.repeat){tabHalt=c==='Tab';G.blatt(tabHalt?'sippe':'faehig');e.preventDefault()}
  else if(c==='Digit1'){if(J.waffe==='bogen'&&!J.wneu&&!J.schw){if(!e.repeat)Lb.pfeilwahl()}else J.nimm('bogen')}
  else if(c==='Digit2'){if(!e.repeat)J.hw?J.hw.nimm():J.nimm('speer')}
  else if(c==='Digit3'||c==='KeyF')J.nimm('fackel');
  else if(c==='Digit4'){if(!e.repeat)nahkampf.nimmHand()}
  else if(c==='Digit5'){if(!e.repeat)nahkampf.bola()}
  else if((c==='Escape'||c==='KeyP')&&!e.repeat)G.pause();
  else if(c==='Enter'&&jagd.fertig)G.ende(true);
  else if(!e.repeat)code(c,true)}
 else if(zustand==='pause'&&G.zurueck==='welt'&&!e.repeat&&(c==='KeyK'&&b==='faehig'||c==='Tab'&&(b==='sippe'||b==='rundentafel')||c==='KeyB'&&b==='staemme')){e.preventDefault();TU.fortsetzen()}
 else if(c==='Escape'&&!e.repeat){if(zustand==='pause'&&b==='pause')TU.fortsetzen();else if(b&&!STEHT.includes(b))TU.schliesse();else if(zustand==='messung')TU.messab()}
 if((e.key?.toLowerCase()==='m'||c==='KeyM'&&!/^[a-z,;]$/i.test(e.key||''))&&!e.repeat)G.stumm()}
// Rennen umschalten statt halten (Einstellungen): endet beim Stehenbleiben und beim Zielen, dort haelt die Taste den Atem an
let rennUm=false;
function rennTakt(J,echt){if(!rennUm){stehT=0;return}const k=J.taste,geht=k.v||k.z||k.l||k.r;stehT=geht?0:stehT+echt;if(J.ziel||!G.ein.umschalt||stehT>.4){rennUm=false;k.lauf=0;stehT=0}else k.lauf=1}
let stehT=0;
function tasteAus(e){
 const c=e.code,J=G.J;if(!J)return;
 if(LAUF[c]&&!(LAUF[c]==='lauf'&&rennUm))J.taste[LAUF[c]]=0;
 if(c==='KeyC')J.taste.ab=0;if(c==='KeyQ')J.instinkt=0;if(c==='KeyE')J.greif=0;if(c==='Tab')tabHalt=false;
 code(c,false)}

// ---------- Maus ----------
function mausZieht(e){
 if(modus!=='maus'||G.zustand!=='jagd'||G.Lb.rede||!(zu()||freie))return;
 if(Math.abs(e.movementX)<400)G.J.maus(e.movementX,e.movementY,G.ein.maus);
 const x=e.clientX/innerWidth;kante=freie?(x>.88?(x-.88)/.12:x<.12?(x-.12)/.12:0):0}
function mausDrueckt(e){
 if(modus!=='maus'||G.zustand!=='jagd'||G.Lb.rede||e.target.closest?.('button'))return;
 if(!zu()&&!freie){sperren();return}
 if(freie&&fehl<4)sperren();
 const J=G.J;if(J.schneid>0)return;
 if(jagdtrupp.offen){if(e.button===0)jagdtrupp.taste();else jagdtrupp.zu();return}
 if(e.button===0)J.druck(true);if(e.button===2)J.druck2(true)}
function mausLaesst(e){
 if(modus!=='maus'||!G.J)return;
 if(G.zustand!=='jagd'){if(e.button===2)G.J.zoom=0;return}
 if(e.button===0)G.J.druck(false);if(e.button===2)G.J.druck2(false)}

// ---------- Beruehrung ----------
// Jeder Finger bekommt beim Aufsetzen eine Rolle und behaelt sie: laufen, schauen oder ein Knopf
const finger=new Map,unten=new Set,TOT=.12,WEG=56,RENN=1.5;
let stock=null,rennt=false,atem=false,imSpiel=false,knoten={},listeA='';
// Name, Bild, Ort: r beim rechten Daumen, l ueber dem linken, o oben am Rand
const KNOEPFE=[['schuss','ziel','r'],['zweit','deckung','r'],['sprung','sprung','r'],['ducken','ducken','r'],['tun','hand','r'],['instinkt','instinkt','r'],['atem','lunge','l'],['abbruch','abbruch','l'],['treiben','treiben','l'],['sippe','leute','o'],['faehig','faehig','o'],['KeyB','zelt','o'],['pause','pause','o']];
const NAME={schuss:'ML',zweit:'MR',sprung:'Space',ducken:'C',tun:'E',instinkt:'Q',atem:'Atem',abbruch:'Halt',treiben:'T',sippe:'Tab',faehig:'K',KeyB:'B',pause:'Esc'};
const knopf=(n,b)=>`<button type="button" tabindex="-1" class="ei-k ei-${n}" data-ei="${n}">${Z[b]||b}</button>`;
function baue(){
 $('#ei').innerHTML=['r','l','o'].map(o=>`<div class="ei-${o}">${KNOEPFE.filter(k=>k[2]===o).map(k=>knopf(k[0],k[1])).join('')}</div>`).join('')+'<div class="ei-stock"><i></i><b></b></div>';
 $('#drehen i').innerHTML=Z.handy;
 knoten=Object.fromEntries([...$('#ei').querySelectorAll('[data-ei]')].map(e=>[e.dataset.ei,e]))}
const links=()=>G.ein.links;
function fingerAuf(e){
 nachT=-1e4;if(e.pointerType==='mouse'){setze('maus');return}
 unten.add(e.pointerId);setze('touch');
 imSpiel=spielt();if(!imSpiel){const b=knopfBei(e.target);if(b)getippt.set(e.pointerId,{b,x:e.clientX,y:e.clientY});return}
 const el=e.target.closest?.('[data-ei],[data-befehl],#waffen>div,#tu,#bl-wort button'),x=e.clientX,y=e.clientY,f={x,y,x0:x,y0:y,el,seit:performance.now()};
 if(el?.dataset.ei)f.name=el.dataset.ei;
 else if(el?.dataset.befehl){f.name='befehl';f.w=el.dataset.befehl}
 else if(el?.id==='tu'||el?.dataset.blWeiter)f.name='tun';
 else if(el){f.name=el.dataset.w?'waffe':'heil';f.w=el.dataset.w}
 else{
  const u=(links()?innerWidth-x:x);
  // am aeussersten Rand liegt das Zurueckwischen des Geraets
  if(u<24)return;
  f.name=u<innerWidth*.45&&![...finger.values()].some(q=>q.name==='laufen')?'laufen':'schauen'}
 finger.set(e.pointerId,f);el?.classList.add('druck');
 if(f.name==='laufen')stockBild(f);else druecke(f,true)}
function druecke(f,an){
 const J=G.J,n=f.name;
 if(n==='schauen')return;
 // Blick schaerfen und Instinkt brauchen sonst einen dritten Daumen: kurz tippen schaltet um, halten gilt nur so lange
 if(n==='zweit'&&!J.nahw){if(an)J.zoom=J.zoom?0:1;return}
 if(n==='instinkt'){if(an){f.war=J.instinkt;J.instinkt=1}else J.instinkt=f.war||performance.now()-f.seit>350?0:1;return}
 if(n==='atem'){atem=an;return}
 tat(n,an,f.w)}
function fingerZieht(e){
 if(e.pointerType==='mouse'){if(modus!=='maus')ruckelt(e);return}
 const f=finger.get(e.pointerId);if(!f)return;
 const dx=e.clientX-f.x,dy=e.clientY-f.y;f.x=e.clientX;f.y=e.clientY;
 if(f.name==='laufen')stockBild(f);
 // der Schussknopf ist zugleich Blickflaeche: druecken, zielen, loslassen mit einem Daumen
 else if((f.name==='schauen'||f.name==='schuss')&&spielt())G.J.maus(dx,dy,1.8*G.ein.tipp*reibung)}
// ein Stoss gegen den Tisch ist noch keine Maus in der Hand
let ruck=0,ruckT=0;
function ruckelt(e){const j=performance.now();if(j-ruckT>400)ruck=0;ruckT=j;if((ruck+=Math.hypot(e.movementX||0,e.movementY||0))>14){ruck=0;setze('maus')}}
function fingerAb(e,verloren){
 unten.delete(e.pointerId);
 const q=getippt.get(e.pointerId);if(q){getippt.delete(e.pointerId);if(!verloren)klickNach(q,e)}
 const f=finger.get(e.pointerId);if(!f)return;
 finger.delete(e.pointerId);f.el?.classList.remove('druck');
 if(f.name==='laufen'){stockBild(null);return}
 if(!spielt())return;
 // verlorene Finger (Anruf, Wischgeste) loesen keinen Schuss aus
 if(verloren&&f.name==='schuss')TAT.abbruch(true);else druecke(f,false)}
function fingerWeg(){for(const f of finger.values())f.el?.classList.remove('druck');finger.clear();stockBild(null);atem=false}
// Der Klick, der auf ein Tippen im Spiel folgt, trifft sonst das Blatt oder Gespraech, das gerade aufgegangen ist
function schluck(e){if(imSpiel&&modus==='touch'&&e.detail||e.isTrusted&&e.detail&&performance.now()-nachT<600){e.stopPropagation();e.preventDefault()}else klickT=performance.now()}
// Liegt noch ein zweiter Daumen auf oder lag er eben noch dort, macht der Browser aus dem Tippen keinen Klick: dann loest der Knopf hier aus
const getippt=new Map,knopfBei=e=>e?.closest?.('input,select,textarea')?null:e?.closest?.('button,label');let klickT=-1e4,nachT=-1e4;
function klickNach({b,x,y},e){
 if(Math.hypot(e.clientX-x,e.clientY-y)>14||knopfBei(document.elementFromPoint(e.clientX,e.clientY))!==b)return;
 const t=performance.now();setTimeout(()=>{if(klickT>=t||!b.isConnected||!b.getClientRects().length)return;b.click();nachT=performance.now()},45)}
// Daumenstick: entsteht, wo der Daumen aufsetzt. Bis zum inneren Ring gehen, ueber den aeusseren hinaus nach vorn rennen; der Ring kommt nach
function stockBild(f){
 const e=$('.ei-stock');if(!e)return;
 e.classList.toggle('an',!!f);e.classList.toggle('rennt',!!f&&rennt);
 if(!f){stock=null;rennt=false;e.style.cssText='';e.lastChild.style.cssText='';return}
 let dx=f.x-f.x0,dy=f.y-f.y0,l=Math.hypot(dx,dy);const weit=WEG*1.75;
 if(l>weit){const q=(l-weit)/l;f.x0+=dx*q;f.y0+=dy*q;dx=f.x-f.x0;dy=f.y-f.y0;l=weit}
 const s=l/WEG,q=s<TOT?0:Math.min(1,(s-TOT)/(1-TOT))/(l||1);stock=[dx*q,dy*q];
 rennt=s>(rennt?RENN-.25:RENN)&&-dy>l*.6;e.classList.toggle('rennt',rennt);
 e.style.cssText=`left:${f.x0}px;top:${f.y0}px;right:auto;bottom:auto`;e.lastChild.style.cssText=`transform:translate(${dx}px,${dy}px)`}

// ---------- Hilfe beim Zielen ohne Maus: ueber einem Ziel wird der Blick zaeher ----------
let reibung=1,reibT=0;
function reibe(){
 const{S,J}=G,a=J.auge(),d=J.richtung();reibung=1;
 for(const w of[...S.tiere,...(S.kaempfer||[]).filter(w=>w.partei!=='clan'&&!geschont(w))]){
  if(w.tot||!w.p||!w.T)continue;
  const g=(w.T.A?.gr||1.7)*(w.gr||1),x=w.p.x-a.x,y=w.p.y+g*.6-a.y,z=w.p.z-a.z,L=Math.hypot(x,y,z);
  if(L<2||L>90)continue;
  if(Math.acos(kl((x*d.x+y*d.y+z*d.z)/L,-1,1))<Math.atan(g*.55/L)+.025){reibung=.5;return}}}

// ---------- Gamepad ----------
// Knoepfe der Standardbelegung: 0 A 1 B 2 X 3 Y 4 LB 5 RB 6 LT 7 RT 8 Select 9 Start 10 L3 11 R3 12 hoch 13 runter 14 links 15 rechts
let gamepad=null,an=[],stummP=new Set,ruhe=null,padRennt=false,fremd=false,tonHinweis=false,feldNr=-1,wdh=0,wdhR='';
const SPIELKNOPF={0:'sprung',1:'ducken',2:'tun',3:'naechste',4:'instinkt',6:'zweit',7:'schuss',8:'sippe',9:'pause',12:'heil',13:'KeyG',14:'pfeile',11:'KeyV'};
function finde(){let L=[];try{L=[...navigator.getGamepads?.()||[]]}catch{/* eingebettet ohne Erlaubnis */}const q=L.filter(p=>p?.connected!==false&&p?.buttons);return q.find(p=>p.mapping==='standard')||q[0]||null}
// Rohwerte in die Standardbelegung bringen: k Knoepfe 0 bis 1, a die zwei Sticks
function lies(p){
 const wert=b=>b?typeof b==='object'?Math.max(b.value||0,b.pressed?1:0):+b:0,b=p.buttons.map(wert),a=[...p.axes].map(x=>Number.isFinite(x)?x:0);
 if(p.mapping==='standard')return{k:b,a};
 // Achsen, die sich noch nie bewegt haben, zaehlen nicht: Trigger liegen dort oft bei -1 oder 0
 if(ruhe?.id!==p.id)ruhe={id:p.id,a:[...a],los:[]};
 a.forEach((x,i)=>{if(Math.abs(x-ruhe.a[i])>.1)ruhe.los[i]=1});
 const tr=i=>ruhe.los[i]?(a[i]+1)/2:0,s=i=>a[i]||0,k=x=>x?1:0;
 if(a.length===8)// uebliche Anordnung unter Linux
  return{k:[b[0],b[1],b[2],b[3],b[4],b[5],tr(2),tr(5),b[6],b[7],b[9],b[10],k(s(7)<-.5),k(s(7)>.5),k(s(6)<-.5),k(s(6)>.5)],a:[s(0),s(1),s(3),s(4)]};
 if(a.length>=10){// einfache Gamepads unter Windows, das Kreuz ist Achse 9 in Achtelschritten
  const h=s(9),n=h>1.05?-1:Math.round((h+1)*3.5),in_=(...L)=>k(L.includes(n));
  return{k:[b[1],b[2],b[0],b[3],b[4],b[5],b[6],b[7],b[8],b[9],b[10],b[11],in_(0,1,7),in_(3,4,5),in_(5,6,7),in_(1,2,3)],a:[s(0),s(1),s(2),s(5)]}}
 return{k:b,a:[s(0),s(1),s(2),s(3)]}}
// runde tote Zone, darueber von 0 bis 1
const zone=(x,y,tot=.15)=>{const l=Math.hypot(x,y);if(!(l>tot))return[0,0,0];const q=Math.min(1,(l-tot)/(.95-tot));return[x/l*q,y/l*q,q]};
function pad(echt){
 const p=gamepad=finde();if(!p){an=[];return}
 const{k,a}=lies(p),alt=an,neu=[];
 // Trigger mit Spielraum: an ab .35, aus unter .2
 an=Array.from({length:16},(_,i)=>alt[i]?k[i]>.2:k[i]>=.35);
 an.forEach((x,i)=>{if(!x)stummP.delete(i);else if(!alt[i])neu.push(i)});
 if(modus!=='pad'){if(!neu.length&&!a.slice(0,4).some(x=>Math.abs(x)>.5))return;setze('pad');padZeichen(p.id);
  if(p.mapping!=='standard'&&!fremd){fremd=true;G.melde(t('v5.eingabe.fremdesPad'))}}
 const[lx,ly,ll]=zone(a[0],a[1]),[rx,ry,rl]=zone(a[2]||0,a[3]||0);
 if(!spielt()){if(neu.length)tonAn();if(G.zustand==='jagd'&&G.Lb.rede)redePad(neu,lx,ly,echt);else if(G.J?.foto?.an){G.J.foto.pad(lx,ly,rx,ry,an,echt);blattPad(neu,0,0,0,echt)}else if(document.body.dataset.blatt)blattPad(neu,lx,ly,ry,echt);return}
 const J=G.J;
 for(let i=0;i<16;i++)if(an[i]!==!!alt[i]&&!stummP.has(i)){let n=SPIELKNOPF[i];if(i===15)n=an[i]&&angebot.some(q=>q.code==='KeyR')||codes.has('KeyR')?'KeyR':'treiben';if(i===14&&(an[5]&&an[i]&&kennt('KeyX')||codes.has('KeyX')))n='KeyX';if(i===12&&(an[5]&&an[i]&&angebot.some(q=>q.code==='KeyN')||codes.has('KeyN')))n='KeyN';if(jagdtrupp.offen&&an[i]){if(i===14||i===15){jagdtrupp.rad(i===15?1:-1);continue}if(i===0){jagdtrupp.taste();stummP.add(0);continue}if(i===1){jagdtrupp.zu();stummP.add(1);continue}}if(n&&spielt())tat(n,an[i])}
 if(!spielt())return;
 if(neu.includes(10))padRennt=!padRennt;if(ll<.5||ly>-.2)padRennt=false;
 stock=ll?[lx,ly]:null;rennt=padRennt||!!an[5];atem=!!an[5];
 if(rl){const q=Math.pow(rl,.6)*(J.ziel?.55:1)*reibung;J.maus(rx*q*1400*echt,ry*q*900*echt,G.ein.padm)}}
// der Browser gibt den Ton erst nach Klick, Taste oder Tippen frei, ein Gamepad zaehlt nicht
function tonAn(){const T=G.S?.ton;if(!T||tonHinweis||T.ac?.state==='running')return;T.start().catch?.(()=>{});setTimeout(()=>{if(T.ac?.state!=='running'&&!tonHinweis){tonHinweis=true;G.melde(t('v5.eingabe.tonKlick'))}},900)}
// Richtung aus Kreuz oder Stick, mit Wiederholung beim Halten
function richtung(neu,lx,ly,echt){
 const K=[[12,'hoch'],[13,'runter'],[14,'links'],[15,'rechts']].find(([i])=>an[i]&&!stummP.has(i))?.[1],r=K||(Math.max(Math.abs(lx),Math.abs(ly))<.5?'':Math.abs(lx)>Math.abs(ly)?lx>0?'rechts':'links':ly>0?'runter':'hoch');
 if(r!==wdhR){wdhR=r;wdh=.38;return r}
 if(r&&(wdh-=echt)<0){wdh=.11;return r}return''}
function redePad(neu,lx,ly,echt){
 const Lb=G.Lb,r=Lb.rede,n=r.L.length,w=richtung(neu,lx,ly,echt),sp=getComputedStyle($('#rede .wahl')).gridTemplateColumns.split(' ').length;
 if(w&&n){const d={hoch:-sp,runter:sp,links:-1,rechts:1}[w],z=r.w+d;r.w=z>=0&&z<n?z:sp>1&&(w==='hoch'||w==='runter')?r.w:(z+n)%n;Lb.zeigWahl();$('#rede .wahl .an')?.scrollIntoView({block:'nearest'})}
 if(neu.includes(0)||neu.includes(2))Lb.waehle(r.w);else if(neu.includes(1))Lb.schluss()}
const offenesBlatt=()=>document.querySelector('.blatt:not([hidden])');
const felderIn=b=>[...b.querySelectorAll('button:not([disabled]),select,textarea,input')].filter(e=>!e.disabled&&e.getClientRects().length);
const rahmen=e=>(e.type==='radio'||e.type==='checkbox'?e.closest('label')||e:e).getBoundingClientRect();
function fasse(e){e.focus({preventScroll:true});(e.type==='radio'?e.closest('label')||e:e).scrollIntoView({block:'nearest'})}
function blattPad(neu,lx,ly,roll,echt){
 const b=offenesBlatt(),{TU}=G;if(!b&&G.zustand==='messung'&&neu.includes(1))TU.messab();if(!b||$('#schwarz').classList.contains('an'))return;
 if(roll)b.scrollTop+=roll*1100*echt;
 const L=felderIn(b);let e=document.activeElement;
 // nach dem Druecken baut sich manches Blatt neu auf: dort weiter, wo man war
 if(!L.includes(e)){e=null;if(feldNr>=0&&L.length){e=L[Math.min(feldNr,L.length-1)];fasse(e)}}
 const w=richtung(neu,lx,ly,echt);
 if(w){
  if(!e){if(L[0])fasse(L[0])}
  else if((w==='links'||w==='rechts')&&(e.type==='range'||e.tagName==='SELECT'))stelle(e,w==='rechts'?1:-1);
  else{const z=nachbar(e,L,w);if(z)fasse(z);else if(w==='runter'||w==='hoch')b.scrollBy({top:w==='runter'?160:-160,behavior:'smooth'})}}
 e=document.activeElement;feldNr=L.indexOf(e);
 if(neu.includes(0)&&feldNr>=0){if(e.tagName==='SELECT')stelle(e,1);else if(e.type!=='range')e.click();return}
 const n=b.id;
 if(neu.includes(1)){if(n==='pause')TU.fortsetzen();else if(!STEHT.includes(n))TU.menue()}
 else if(neu.includes(9)&&n==='pause')TU.fortsetzen();
 else if(neu.includes(8)&&G.zurueck==='welt')TU.schliesse();
 else if(neu.includes(3)&&(n==='sippe'||n==='faehig')){feldNr=-1;G.zeige(n==='sippe'?'faehig':'sippe')}
 else if(neu.includes(4)||neu.includes(5)){
  // durch die Reiter, wie sie oben im Blatt stehen
  const R=[...b.querySelectorAll('.bl-leiste [data-blatt]')].map(e=>e.dataset.blatt),i=R.indexOf(b.querySelector('.bl-leiste .an')?.dataset.blatt);
  if(n==='faehig'){feldNr=-1;G.zeige('sippe')}
  else if(i>=0){feldNr=-1;G.zeige(R[(i+(neu.includes(5)?1:R.length-1))%R.length])}}}
function stelle(e,d){
 if(e.tagName==='SELECT')e.selectedIndex=(e.selectedIndex+d+e.options.length)%e.options.length;
 else{const v=(e.max-e.min)/20;e.value=+e.value+d*Math.max(v,+e.step||0)}
 e.dispatchEvent(new Event('input',{bubbles:true}))}
// das naechste Feld in einer Richtung: Abstand nach vorn, seitlicher Versatz zaehlt doppelt
function nachbar(e,L,w){
 const a=rahmen(e),senk=w==='hoch'||w==='runter',vor=w==='runter'||w==='rechts';let best=null,bd=1e9;
 for(const x of L){if(x===e)continue;const b=rahmen(x);
  const d=senk?vor?b.top-a.bottom:a.top-b.bottom:vor?b.left-a.right:a.left-b.right;if(d<-6)continue;
  const v=senk?Math.max(0,b.left-a.right,a.left-b.right):Math.max(0,b.top-a.bottom,a.top-b.bottom);if(!senk&&v>4)continue;
  const m=senk?Math.abs(b.left+b.right-a.left-a.right):Math.abs(b.top+b.bottom-a.top-a.bottom),q=Math.max(0,d)+v*2+m*.05;
  if(q<bd){bd=q;best=x}}
 return best}

// ---------- Je Bild ----------
let lage='',angebot=[],angT=0;
function schritt(echt){
 if(!G.J||!G.Lb)return;
 const l=G.zustand+(G.Lb.rede?' rede':'')+(haelt()?' quer':'')+' '+(document.body.dataset.blatt||'');
 if(l!==lage){lage=l;wartet=false;fingerWeg();for(const c of[...codes])code(c,false);an.forEach((x,i)=>{if(x)stummP.add(i)});feldNr=-1;angT=0;$('#drehen').hidden=!haelt()}
 pad(echt);
 const J=G.J,los=spielt();
 if((angT-=echt)<0&&los){angT=.2;anbieten()}
 if(modus==='maus'){if(los)rennTakt(J,echt);if(freie&&los&&Math.abs(kante)>0)J.maus(kante*900*echt,0,G.ein.maus);return}
 if(!los){J.stick=null;return}
 if((reibT-=echt)<0){reibT=.08;reibe()}
 // je Bild neu, weil Blatt, Gespraech und Tod J.taste austauschen
 if(wartet&&!(J.lade>0)){wartet=false;J.druck(true)}
 J.stick=stock&&!(J.schneid>0)?stock:null;J.taste.lauf=(J.ziel?atem:rennt)?1:0;
 if(modus==='touch')knoepfeZeigen()}
// was die anderen Teile gerade anbieten: Knoepfe fuer Finger, kleine Hinweise fuer Tastatur und Gamepad
function anbieten(){
 angebot=G.jagd?.d.frei&&!G.J.geist?V5.sammle('knoepfe').filter(q=>q.code&&(modus!=='touch'||q.code!=='KeyB')):[];
 for(const q of angebot)knopfBild(q.code.slice(3),q.zeichen);
 const a=modus+angebot.map(q=>q.code+q.zeichen+q.text).join('|');if(a===listeA)return;listeA=a;
 $('#angebot').innerHTML=modus==='touch'?'':angebot.map(q=>`<div>${tastenBild(q.code.slice(3),'kbd')}<span>${q.text||''}</span></div>`).join('');
 $('.ei-l').querySelectorAll('[data-ei^=Key]').forEach(e=>e.remove());
 if(modus==='touch')$('.ei-l').insertAdjacentHTML('beforeend',angebot.map(q=>knopf(q.code,Z[q.zeichen]||q.code.slice(3)).replace('>',` aria-label="${(q.text||'').replace(/["<>&]/g,'')}">`)).join(''))}
const zeig=(n,ja)=>{const e=knoten[n];if(e.hidden===ja)e.hidden=!ja};
function knoepfeZeigen(){
 const{J,Lb,S,tat:k}=G,z=!!J.ziel,frei=G.jagd.d.frei,sp=J.nahw,aw=J.gefecht?'ausweichen':'sprung';
 if(knoten.sprung.dataset.b!==aw){knoten.sprung.dataset.b=aw;knoten.sprung.innerHTML=Z[aw]}
 zeig('atem',z);zeig('abbruch',z);zeig('zweit',!z&&!J.schw);zeig('tun',!!k&&!!(k.tu||k.halten));
 zeig('KeyB',!!frei&&kennt('KeyB'));zeig('treiben',!z&&!!frei&&!!S.Si.L.some(P=>P.folge));
 for(const e of document.querySelectorAll('.ei-l [data-ei^=Key]'))e.hidden=z;
 for(const[n,x]of[['instinkt',J.instinkt],['ducken',J.taste.hock],['zweit',J.zoom&&!sp],['faehig',0]])knoten[n].classList.toggle('an',!!x);
 knoten.faehig.classList.toggle('neu',Lb.v.punkte>0);
 if(knoten.zweit.dataset.b!==(sp?'deckung':'naeher')){knoten.zweit.dataset.b=sp?'deckung':'naeher';knoten.zweit.innerHTML=Z[knoten.zweit.dataset.b];knoten.zweit.setAttribute('aria-label',taste(sp?'MR':'Nah'))}}
// Namen der Knoepfe und Tasten in der Anzeige neu setzen: andere Sprache, anderes Geraet
function knoepfeNeu(){
 listeA='';angT=0;
 if(modus==='pad'){const c=document.body.style;c.setProperty('--zur',`"${taste('C')}"`);c.setProperty('--vor',`"${taste('Q')}"`);c.setProperty('--nach',`"${taste('Atem')}"`);c.setProperty('--anders',`"${taste('2')}"`);for(const k of['faehig','sippe'])c.setProperty('--'+k,`"${t(document.querySelector(`#${k} h2`).dataset.ritz)}"`)}
 for(const n in knoten)knoten[n].setAttribute('aria-label',taste(NAME[n]));delete knoten.zweit.dataset.b;
 for(const e of document.querySelectorAll('#hud [data-taste]')){const h=document.createElement('i');h.innerHTML=tastenBild(e.dataset.taste,'kbd');const k=h.firstChild;k.dataset.taste=e.dataset.taste;e.replaceWith(k)}}

// ---------- Blatt "Steuerung" und Einstellungen ----------
function hilfe(g=modus){
 const E=k=>t('v5.eingabe.'+k),{Lb}=G,da=z=>!z[2]||kennt('Key'+z[2]);
 const zeile=([a,b])=>`<div><dt>${satz(a,'kbd',g)}</dt><dd>${satz(!Lb||Lb.passt(b)?b:t('v5.personen.treiben'),'b',g)}</dd></div>`;
 const trupp=E('hilfe.pad').find(z=>z[0]==='[T]');
 const R=[...g==='maus'?t('tasten').map(z=>z[0]==='[T]'?trupp:z):[],...E('hilfe.'+g).filter(da)],h=Math.ceil(R.length/2);
 $('#steuerung .tasten').dataset.g=g;
 $('#steuerung .tasten').innerHTML=`<div class="ei-geraete">${['maus','touch','pad'].map((k,i)=>`<button data-geraet="${k}" class="${k===g?'an':''}">${E('geraete')[i]}</button>`).join('')}</div><dl>${R.slice(0,h).map(zeile).join('')}</dl><dl>${R.slice(h).map(zeile).join('')}</dl>`}
// Einstellungen des Geraets in der Hand; r Regler und w Wahl aus optionenBlatt()
function felder(r,w,zu,zahl){
 const E=k=>t('v5.eingabe.'+k),vib=modus==='pad'||navigator.vibrate?w('vib',E('vib'),[...zu].reverse()):'';
 if(modus==='touch')return r('tipp',E('tipp'),.3,3,.05,zahl)+w('links',E('links'),zu)+vib;
 if(modus==='pad')return r('padm',E('padm'),.2,3,.05,zahl)+vib;
 return r('maus',t('maus'),.2,3,.05,zahl)+w('umschalt',t('v12.hilfen.rennen'),t('v12.hilfen.rennenWie').map((x,i)=>[!!i,x]))}
