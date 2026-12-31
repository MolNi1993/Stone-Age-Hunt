// Alle Orte ausserhalb des eigenen Lagers: fremde Lager, Hoehle, Graeber. Haengt am Ausbau, laeuft in jedem Bild
import {drinnen,inTiefe} from './modus.js';
import {U,takt} from './kern.js';import {FEUERFARBE} from './lager.js';import {baueFremdlager} from './fremdlager.js';import {RIVALEN} from './lagerplan.js';import {bauePortal} from './portal.js';import {Raum,TIEFE} from './raum.js';import {Graeber} from './grab.js';
export class Orte{
 constructor(S){this.S=S;this.lager={};for(const id of RIVALEN)this.lager[id]=baueFremdlager(S,id);
  this.portal=bauePortal(S);this.graeber=new Graeber(S);this.raum=null;this.bau=null;
  // die Tiefe unter der Hoehle (tiefe.js): eigener Raum, gebaut erst, wenn man oben ist. unten: die Kamera ist dort
  this.tiefe=null;this.bauT=null;this.unten=false;this.beiTiefe=[];this.einrichtenT=[];
  this.plan=undefined;
  // selbst: durch den Eingang gehen genuegt. darf(an): kann das Betreten oder Verlassen verhindern. beiWechsel: Funktionen (an)
  this.selbst=true;this.darf=null;this.beiWechsel=[];this.einrichten=[];this.gang=null}
 // Stellt ein Grab auf, siehe grab.js
 stelleGrab(x,z,seed,o){return this.graeber.stelle(x,z,seed,o)}
 // ---- Hoehle ----
 get innen(){return this.S.K.innen}
 // der Raum, in dem gerade gezeichnet wird
 get hier(){return this.unten?this.tiefe:this.raum}
 // Standort im Tal, fuer Kompass und Entfernungen: drinnen zaehlt der Eingang
 ort(){return this.innen?this.portal.aussen:this.S.J.p}
 bereite(){if(!this.raum){this.raum=this.S.W.raum=new Raum(this.S.W,this.plan);/* plan: in einer Runde ein anderer Grundriss (runden.js) */this.bau=this.baue(this.raum)}return this.raum}
 fertig(){const r=this.bereite();this.eilig=true;while(this.bau)this.weiter();this.eilig=false;return r}
 bereiteT(){if(!this.tiefe){this.bereite();this.tiefe=this.S.W.tiefe=new Raum(this.S.W,TIEFE);this.bauT=this.baueT(this.tiefe)}return this.tiefe}
 fertigT(){this.fertig();const r=this.bereiteT();this.eilig=true;while(this.bauT)this.weiterT();this.eilig=false;return r}
 *baueT(r){yield*r.baue();for(const f of this.einrichtenT)yield*f(r);yield*this.waerme(r.G)}
 weiterT(ms=1e9){const t=performance.now();do{const r=this.bauT.next();if(r.done){this.bauT=null;return}if(r.value==='warte'&&!this.eilig)return}while(performance.now()-t<ms)}
 // am Seil hinab (true) oder hinauf (false), mit Abblende
 steige(ab){if(this.gang||!this.innen||ab===this.unten)return false;if(ab)this.bereiteT();this.gang={an:true,steig:ab?1:-1,t:0,da:false};return true}
 // oben neben dem Loch, mit dem Ruecken dazu
 rand(){const R=this.fertig(),[sx,sz,sr]=R.plan.schacht,[vx,vz]=R.plan.knoten.v1,l=Math.hypot(vx-sx,vz-sz),x=(vx-sx)/l,z=(vz-sz)/l;return{x:R.mx+sx+x*(sr+.75),z:R.mz+sz+z*(sr+.75),yaw:Math.atan2(-x,-z)}}
 // baut hoechstens ms Millisekunden lang weiter
 weiter(ms=1e9){
  const t=performance.now();
  do{const r=this.bau.next();if(r.done){this.bau=null;return}if(r.value==='warte'&&!this.eilig)return}while(performance.now()-t<ms)}
 // erst der Fels, dann die Einrichtung: Funktionen *(raum), von anderen Teilen eingetragen
 *baue(raum){yield*raum.baue();for(const f of this.einrichten)yield*f(raum);yield*this.waerme(raum.G)}
 // Programme uebersetzen, solange man noch draussen ist, sonst stockt das erste Bild drinnen
 *waerme(G){
  const{K}=this.S,R=K.R,alt=R.getRenderTarget();let da=false;
  R.setRenderTarget(K.rt);R.compileAsync(G,K.C,K.S).then(()=>da=true,()=>da=true);R.setRenderTarget(alt);
  while(!da&&!this.eilig)yield'warte'}
 // betreten (true) oder verlassen (false), mit Abblende
 gehe(an){if(this.gang||an===this.innen||this.darf&&!this.darf(an))return false;this.gang={an,t:0,da:false};return true}
 // Solange beim Betreten der Schirm schwarz ist, schaut die Kamera ein Bild lang hinaus ins Tal: das haengt drinnen am Ausgang.
 // Liefert true, wenn es fertig ist. Ohne gezeichnetes Bild bleibt der gemalte Ausblick (raum.js, blende)
 schauHinaus(g){const{K,J,W}=this.S,C=K.C,a=this.portal.aussen;
  if(g.n===undefined){this.fertig();g.n=takt.n;for(const q of[J.gB,J.gS,J.gF,J.gW])q.visible=false;
   C.fov=80;C.updateProjectionMatrix();C.position.set(a.x,W.hoehe(a.x,a.z)+1.6,a.z);C.rotation.set(0,a.yaw,0);W.neu=K.lumNeu=true;return false}
  if(takt.n>g.n)this.raum.merke(this.S,80);
  J.zeig();return true}
 // sofort, ohne Blende
 versetze(an){const J=this.S.J,q=an?this.fertig().ein:this.portal.aussen;J.setze(q.x,q.z,q.yaw)}
 // Der Standort der Kamera entscheidet, ob drinnen gezeichnet wird. So stimmt nach Tod, Menue oder Ortswechsel alles von selbst
 um(an){const{K,W,Uhr,P}=this.S;K.innen=an;K.D.visible=!an;if(an)this.fertig();else{this.raum.still(P);this.tiefe?.still(P);this.unten=false;U.uFeuerF.value.setRGB(...FEUERFARBE)}this.zeigeRaum();
  Uhr.uk=null;if(Uhr.an)Uhr.rechne(1);W.neu=K.lumNeu=K.fernNeu=true;for(const f of this.beiWechsel)f(an)}
 zeigeRaum(){if(this.raum?.G)this.raum.G.visible=this.innen&&!this.unten;if(this.tiefe?.G)this.tiefe.G.visible=this.innen&&this.unten}
 // zwischen Hoehle und Tiefe
 umT(u){const{K,W,Uhr,P}=this.S;this.unten=u;(u?this.raum:this.tiefe).still(P);this.zeigeRaum();Uhr.uk=null;if(Uhr.an)Uhr.rechne(1);W.neu=K.lumNeu=true;for(const f of this.beiTiefe)f(u)}
 // offen: im offenen Tal laeuft die Uhr, in Menue und klassischen Jagden nicht
 schritt(dt){const{S}=this,{K,J}=S,offen=!!S.Uhr.an,c=K.C.position;
  // das Knistern kommt vom naechsten Feuer
  if((this.kT=(this.kT||0)-dt)<0){this.kT=.4;const f=S.W.feuer.reduce((b,q)=>{const d=q.an&&q.k>0?Math.hypot(q.x-c.x,q.z-c.z):1e9;return d<b.d?{d,q}:b},{d:1e9}).q;if(f)S.ton.dauer('feuer',.9*Math.min(1,f.k),f)}
  const drin=offen&&!!this.raum&&drinnen(c);if(drin!==K.innen)this.um(drin);
  const tu=drin&&!!this.tiefe?.fertig&&inTiefe(c);if(tu!==this.unten)this.umT(tu);
  // die Tiefe entsteht, waehrend man oben durch die Halle geht; beim Gastgeber auch, wenn ein Gast dort ist
  if(!this.tiefe&&(drin&&J.p.x>this.raum.mx+4||S.gaeste?.some(g=>inTiefe(g.p))))this.bereiteT();if(this.bauT&&!this.gang?.steig)this.weiterT(3.5);
  if(this.gang){const g=this.gang;if(!offen||J.leben<=0){this.gang=null;if(J.leben>0)K.look.schwarz=0}
   else if(g.steig){g.t+=dt*1.5;if(g.t>=1&&!g.da){K.look.schwarz=1;if(g.steig>0&&this.bauT){this.weiterT(30);g.t=1}else{g.da=true;const q=g.ziel||(g.steig>0?this.tiefe.ein:this.rand());J.setze(q.x,q.z,q.yaw)}}else K.look.schwarz=g.da?Math.max(0,Math.min(1,2.1-g.t)):Math.min(1,g.t);if(g.t>=2.1){K.look.schwarz=0;this.gang=null}}
   else{g.t+=dt*2.4;if(g.t>=1&&g.an&&this.bau){g.t=1;K.look.schwarz=1}/* es bleibt dunkel, bis die Hoehle steht */
    else if(g.t>=1&&g.an&&!g.da&&!this.schauHinaus(g)){g.t=1;K.look.schwarz=1}
    else if(g.t>=1&&!g.da){g.da=true;K.look.schwarz=1;this.versetze(g.an)}else if(g.t<1)K.look.schwarz=g.t;else K.look.schwarz=Math.max(0,1.35-g.t);if(g.t>=1.35){K.look.schwarz=0;this.gang=null}}}
  if(this.unten){this.tiefe.schritt(S.P);return}
  if(drin){this.raum.schritt(S.P);const a=this.raum.aus;if(this.selbst&&J.an&&(J.p.x-a.x)*a.rx+(J.p.z-a.z)*a.rz<.6)this.gehe(false);return}
  for(const id in this.lager)this.lager[id].schritt(dt,offen);
  this.graeber.schritt(offen);this.portal.zeige(c);
  if(!offen)return;const d=Math.hypot(c.x-this.portal.aussen.x,c.z-this.portal.aussen.z);
  if(d<170)this.bereite();if(this.bau)this.weiter(this.gang?24:d<20?7:4);
  if(this.selbst&&J.an&&d<9&&this.portal.tief(J.p.x,J.p.z)>.5)this.gehe(true)}}
