// Anschluss: ein Verteiler, an dem alle Teile von V5 haengen. Das uebrige Spiel ruft nur ihn, die Teile kennen sich nicht.
//
// import {V5} from './anschluss.js';
// V5.melde({name:'fallen',            Name fuer Fehlermeldungen
//  bereit(ctx){},                     einmal nach dem Laden (sofort, wenn schon geladen ist)
//  auf(){}, ab(){},                   das offene Tal beginnt / endet
//  leere(){},                         aus S.leere(): eigene Koerper, Netze und Listen wegraeumen
//  schritt(dt,echt){},                Regeln je Bild: nur offenes Tal, nicht in Pause, Blatt oder Tod
//  bild(dt){},                        am Ende von S.schritt, immer (auch Menue und klassische Jagd)
//  selten(){},                        alle .5 s im offenen Tal
//  zeit(h,sprung){},                  vergangene Spielstunden; sprung=true bei Schlaf und Ohnmacht, sonst je Bild
//  erwacht(){},                       nach Schlaf und Ohnmacht: der Spieler steht, das Bild ist noch schwarz. Was dann da sein soll, stellt sich jetzt hin
//  tag(n){},                          Mitternacht. Beim Schlafen kommt tag vor zeit, im Wachen danach
//  suchRang:45,                       Rang aller eigenen Kontexthandlungen, klein geht vor (siehe RANG)
//  suche(p){},                        {art,text,tu,halten?,rang?} oder null; halten: Sekunden, die [E] gedrueckt bleiben muss
//  wahl(P,liste){},                   Gespraech mit P (P.d ist der Datensatz): liste.push({t:text,f(){}})
//  gruss(P){},                        [text]: was P statt der ueblichen Begruessung sagt, der erste Teil mit einer Antwort gewinnt
//  person(d){},                       [text | {text,zeichen,art:'gut'|'boese'}]: Zeilen auf dem Blatt einer Person
//  sippeBlatt(el){},                  das Blatt der Sippe wurde neu gefuellt
//  marken(){},                        [{x,z,zeichen,text,farbe}] fuer den Kompass; zeichen: Name aus zeichen.js oder kurzer Text
//  ziele(){},                         [text | {text,art:'gut'|'boese',frist}] fuer die Zielanzeige; frist:1, wenn Sekunden zaehlen
//  blatt:{id(el){}},                  eigene Blaetter, geoeffnet mit ctx.blatt(id) oder einem Knopf data-blatt="id"; el ist der leere
//                                     Inhalt, wird bei jedem Oeffnen und beim Sprachwechsel neu gefuellt; Rueckgabe: Ueberschrift
//  klick(b){},                        Knopf angeklickt, den das Spiel nicht selbst kennt; true = erledigt
//  tasten:{KeyG(an){}},               eigene Taste im Spiel (code); an: true beim Druecken ohne Wiederholung, false beim Loslassen
//  knoepfe(){},                       [{code:'KeyG',zeichen,text}]: was davon gerade geht, fuer Beruehrung und Gamepad
//  musik(){},                         [Name]: Musik, die hier statt der gewoehnlichen laufen soll, solange nicht gekaempft wird
//  gefahr(){},                        [0..1]: so sehr droht Kampf mit Menschen; ab .5 Kampfmusik und rotes Auge
//  hoert:{tod(d){},geburt(d){},bund(a,b){},aufstieg(n){},alarm(z){},ansehen(n,grund){},treffer(e){},erlegt(e){},auftrag(id,a){},…}});
// V5.ruf('tod',d);                    Ereignis an alle, die es hoeren
//
// Diese Ereignisse kommen aus dem Spiel selbst:
//  tod(d)          nach Lb.tod(id,grund,von), auch fuer Leute anderer Staemme
//  auftrag(id,a)   Auftrag abgeschlossen; a.p: wer ihn vergeben hat, a.typ, a.xp
//  treffer(e)      {w,zone,p,von,ich,waffe,g}: ein Geschoss oder Stoss hat ein Tier oder einen Menschen getroffen
//  erlegt(e)       {art,w,zone,meins,allein,frei}: Beute des Spielers, seiner Begleitung oder einer Falle. Kleintiere: art 'klein', was
//  zerlegt(w)      der Spieler zerlegt ein Tier
//  vorrat(m)       der Spieler hat m Mahlzeiten in den Vorrat gebracht
//  jagd(id,haende) grosse Jagd geschafft
//  gespraech(d)    ein Gespraech beginnt
//  karte()         die Landkarte wurde aufgeschlagen
//  geschenk(d,k)   der Spieler hat d etwas geschenkt (k aus GABEN); gezeigt(d,art): er hat einem Kind etwas gezeigt
// Diese aus der Stammesrechnung (staemme.js), auch mitten in einem Zeitsprung (ctx.St.sprung):
//  kunde(e)        Nachricht {n,tag,stunde,k,w,art}, Text mit kundeText(e,t,v5,ctx.name). Als Meldung zeigt sie regeln.js
//  alarm(z)        Horn, {zug,von,um,helfer}; kampf(k), kampfende(erg,e); zug(z), zugHeim(z)
//  geburt(d), erwachsen(d), neu(d), bund(a,b), gast(d), findel(f), krank(d), nieder(d), gerettet(d,durch)
//  ansehen(n,grund), aufstieg(n), zerfall(stamm,ziel,leute), geeint()
// Und aus dieser Datei: aus(teil,haken), wenn ein Haken abgeschaltet wird
//
// ctx={S,Lb,D,J,W,K,Si,st,ein,        Buehne, Leben, Dorf, Jaeger, Welt, Kern, Sippe, Spielstand, Einstellungen
//  v5(),                              st.v5
//  t,satz,fuell,name(d),amt(d),       Texte; name und amt nehmen Datensatz oder Kennung und passen zur Sprache
//  meldung(text,art,ms),karte(titel,text,ms),schwarz(an,ms),  Karten und Hinweise warten, solange Gefahr droht: anzeige.js
//  blatt(id),zeige(id),               blatt: aus dem Spiel heraus, die Welt haelt an; zeige: nur umblaettern
//  St,                                Stammesrechnung (staemme.js), gesetzt von regeln.js
//  tipp(k,text,{gilt,eilt}),          Hinweis unten im Bild, je Kennung k genau einmal im Spielstand. gilt(): passt er noch, wenn er
//                                     an die Reihe kommt? eilt: auch mitten im Kampf
//  sichern(),zustand(),jagd()}        zustand: 'menue','jagd','pause','tot','ende'; jagd: laufende Jagd, jagd.d.frei im offenen Tal
//
// Ein Fehler in einem Teil haelt das Spiel nicht an: Er steht einmal als 'V5 <teil> <haken>' in der Konsole,
// nach 20 Fehlern hintereinander ist dieser Haken des Teils abgeschaltet: Ereignis aus(teil,haken), dann nach 5 s ein neuer Versuch,
// nach jedem Fehlschlag doppelt so spaet. Wer das offene Tal neu betritt, beginnt mit allen Haken.

// Raenge der Kontexthandlungen aus V4. Eigene Teile ohne Angabe kommen nach allen anderen
export const RANG={fund:10,reden:20,wild:30,wasser:40,beet:50,feuer:60,zelt:70,sonst:80};
const HOECHSTENS=20,PAUSE=5e3;
const fehler=new Map,folge=new Map,bis=new Map;// Fehler im Ganzen (ohne die neuen Versuche) und hintereinander; bis wann abgeschaltet
function patzer(teil,haken,e){
 const k=teil.name+' '+haken,n=(fehler.get(k)||0)+1,f=(folge.get(k)||0)+1;
 folge.set(k,f);
 if(f<=HOECHSTENS)fehler.set(k,n);
 if(n===1)console.error('V5 '+k,e?.stack||e);
 if(f<HOECHSTENS)return;
 bis.set(k,performance.now()+PAUSE*2**Math.min(5,f-HOECHSTENS));
 if(f===HOECHSTENS)V5.ruf('aus',teil.name,haken)}
const zu=(teil,haken)=>{const k=teil.name+' '+haken;return folge.get(k)>=HOECHSTENS&&performance.now()<bis.get(k)};
// eine Funktion eines Teils rufen (this ist immer der Teil); undefined, wenn sie fehlt, abgeschaltet ist oder scheitert
function rufe(teil,wo,haken,name,a){
 const f=wo?.[haken];
 if(typeof f!=='function'||zu(teil,name))return;
 try{const r=f.apply(teil,a);if(folge.size)folge.delete(teil.name+' '+name);return r}catch(e){patzer(teil,name,e)}}

export const V5={
 teile:[],ctx:null,
 melde(teil){
  if(!teil?.name)throw Error('V5: Teil ohne Namen');
  if(this.teile.some(x=>x.name===teil.name))throw Error('V5: Teil doppelt: '+teil.name);
  this.teile.push(teil);
  if(this.ctx)rufe(teil,teil,'bereit','bereit',[this.ctx]);
  return teil},
 bereit(ctx){this.ctx=ctx;this.alle('bereit',ctx)},
 // Haken bei allen Teilen rufen
 alle(haken,...a){
  if(haken==='auf')folge.clear();
  for(const x of this.teile)rufe(x,x,haken,haken,a)},
 // Haken rufen und die gelieferten Listen aneinanderhaengen
 sammle(haken,...a){
  const L=[];
  for(const x of this.teile){const r=rufe(x,x,haken,haken,a);if(Array.isArray(r))for(const y of r)if(y)L.push(y)}
  return L},
 // Ereignis an alle; ein Ereignis darf weitere ausloesen
 ruf(was,...a){for(const x of this.teile)rufe(x,x.hoert,was,'hoert.'+was,a)},
 // die Handlung mit dem kleinsten Rang, bei Gleichstand der zuerst angemeldete Teil
 suche(p){
  let b=null;
  for(const x of this.teile){
   const r=rufe(x,x,'suche','suche',[p]);
   if(!r)continue;
   r.rang??=x.suchRang??RANG.sonst;
   // zwei zum Reden: der, den man ansieht (wert, siehe gemeint() in sippe.js)
   if(!b||r.rang<b.rang||r.rang===b.rang&&r.wert<b.wert)b=r}
  return b},
 // Taste an den ersten Teil, der sie kennt; true, wenn es einen gibt
 taste(code,an){for(const x of this.teile)if(typeof x.tasten?.[code]==='function'){rufe(x,x.tasten,code,'tasten.'+code,[an]);return true}return false},
 klick(b){return this.teile.some(x=>rufe(x,x,'klick','klick',[b])===true)},
 hatBlatt(id){return this.teile.some(x=>typeof x.blatt?.[id]==='function')},
 fuelle(id,el){const x=this.teile.find(x=>typeof x.blatt?.[id]==='function');return x&&rufe(x,x.blatt,id,'blatt.'+id,[el])},
 // ist ein Haken abgeschaltet? V5.zu('staemme','zeit')
 zu(name,haken){return zu({name},haken)},
 // Fehlerzahlen fuer Pruefungen: {'teil haken':n}
 get fehler(){return Object.fromEntries(fehler)}};
