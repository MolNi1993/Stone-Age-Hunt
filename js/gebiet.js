// Gebiete: feste Plaetze im Land, die ein Stamm einnehmen und besiedeln kann. Reine Rechnung ohne three.js, laeuft auch in node.
// Stand in v5.siedlung: {orte:{id:{herr,seit,wuchs,lager}},nahme:{id,rest,welle,weg}|null,pause:{stamm:Tag},sturm:{id,von,um,leute,horn}|null,letzter:Tag}
// Wer in einer Siedlung lebt, traegt d.heim=id und zaehlt nirgends zum Hauptlager (personen.js leute, familie.js mitglieder).
// Kaempfe laufen ueber St.beginne mit k.gebiet=id und k.wie: 'welle' (waehrend des Einnehmens), 'sturm' (auf eine Siedlung des Clans), 'angriff' (der Spieler greift an)
import {WEIT} from './modus.js';import {istErwachsen,wuerfel} from './personen.js';
import {STAEMME,ORTE,TAL} from './staemme.js';import {SIEDELN,SIEDELN_WEIT} from './plaetze.js';
import * as F from './familie.js';import * as GR from './gross.js';

const mach=L=>L.map(([id,x,z,tor])=>({id,x,z,tor}));
export const GEBIETE={tal:mach(SIEDELN),weit:mach([...SIEDELN,...SIEDELN_WEIT])};
export const PLAETZE_=GEBIETE[WEIT?'weit':'tal'];
export const GEB={
 halt:900,kreis:60,weg:60,// s zu halten; m um die Mitte; so lange darf man fort sein
 wellen:[150,360,570,780],zahl:[2,2,3,3],// s nach dem Aufstellen; Angreifer je Welle
 pause:3,preis:{fell:2,knochen:2},rang:1,// Spieltage bis zum naechsten Einnehmen
 zuzug:3,voll:6,wachs:3,// neue Leute gleich, hoechstens, alle so viele Tage einer mehr
 hoechst:{tal:2,weit:5},fremd:{tal:1,weit:3},// Siedlungen des Clans und je fremdem Stamm
 gruenden:.14,abLeuten:4,ab:3,// Lust eines Stamms je Tag, so viele Erwachsene muss er haben, ab diesem Tag
 sturm:.35,sturmAlle:3,horn:3,// je Tag und feindlichem Stamm; Tage dazwischen; Stunden Vorwarnung
 streit:.05,stirbt:.3,sack:{fleisch:12,fell:5,knochen:5},je:{fleisch:.8,fell:.25,knochen:.25}};

export class Gebiete{
 // o.weit: anderer Modus als der laufende (Tests). mit(): Leute, die gerade beim Spieler sind. nah(p): ist der Spieler dort?
 constructor(St,o={}){this.St=St;this.weit=o.weit??WEIT;this.L=GEBIETE[this.weit?'weit':'tal'];this.mit=()=>[];this.grad=()=>1;this.nah=()=>false}
 get v(){return this.St.v5}
 get s(){const s=this.v.siedlung??={};s.orte??={};s.pause??={};s.nahme??=null;s.sturm??=null;s.letzter??=0;return s}
 ort(id){return this.L.find(p=>p.id===id)}
 herr(id){return this.s.orte[id]?.herr||null}
 von(stamm){return this.L.filter(p=>this.herr(p.id)===stamm)}
 leute(id){return Object.values(this.v.leute).filter(d=>d.heim===id&&!d.tot)}
 kaempfer(id){const k=this.St.imKampf();return this.leute(id).filter(d=>istErwachsen(d)&&d.nieder==null&&!d.krank&&d.leben>=TAL.flucht+10&&!k.has(d.id))}
 // so viele Leute fasst der Platz: waechst nur bei uns (gross.js)
 fasst(id){return this.herr(id)==='clan'?GR.platz(this.v,id):GEB.voll}
 // Bei elf fremden Staemmen hat jeder hoechstens eine Siedlung, und drei Plaetze bleiben frei
 grenze(stamm){if(this.St.buende&&!this.St.mensch(stamm))return 1;return GEB[this.St.mensch(stamm)?'hoechst':'fremd'][this.weit?'weit':'tal']}
 // Tage, die der Stamm noch warten muss
 wartet(stamm='clan'){return Math.max(0,(this.s.pause[stamm]||0)-this.St.tag)}
 // Was hindert den Clan, hier sein Zeichen aufzustellen? null: nichts
 grund(id){
  const s=this.s;
  return s.nahme?'laeuft':this.herr(id)?'besetzt':this.v.stand<GEB.rang?'rang':this.von('clan').length>=this.grenze('clan')?'voll':this.wartet()?'pause':null}

 // ---------- Einnehmen ----------
 beginne(id){if(this.grund(id))return false;this.s.nahme={id,rest:GEB.halt,welle:0,weg:0};this.St.melde('siedlung.zeichen',['g:'+id],'');return true}
 // dt echte Sekunden; da: der Spieler ist im Kreis. Liefert 'welle','weg' (gerade gegangen),'da' (zurueck),'verloren','gewonnen' oder null
 halte(dt,da){
  const n=this.s.nahme;if(!n)return null;
  if(!da){const neu=!n.weg;n.weg+=dt;if(n.weg>GEB.weg){this.brichAb();return'verloren'}return neu?'weg':null}
  if(n.weg){n.weg=0;return'da'}
  n.rest-=dt;
  if(n.rest<=0){this.gruende(n.id,'clan');return'gewonnen'}
  if(n.welle<GEB.wellen.length&&GEB.halt-n.rest>=GEB.wellen[n.welle]){n.welle++;return'welle'}
  return null}
 brichAb(){const n=this.s.nahme;if(!n)return;this.s.nahme=null;this.St.melde('siedlung.verfallen',['g:'+n.id],'')}
 // Wer greift an? Ein verfeindeter Stamm schickt echte Leute; ohne Feinde null, dann kommen Raubtiere
 welle(){
  const n=this.s.nahme,St=this.St;if(!n)return null;
  const w=Math.max(0,n.welle-1),B=this.mit(),zahl=Math.max(1,GEB.zahl[w]+(B.length>4?1:B.length?0:-1)+this.grad()-1),K=STAEMME.filter(s=>St.steht(s)&&!St.mensch(s)&&St.bez('clan',s)<=TAL.feind&&!this.v.kaempfe.some(k=>k.a===s||k.b===s)).map(s=>[s,St.kaempfer(s)]).filter(([,L])=>L.length>2);
  if(!K.length)return null;
  const[s,L]=F.waehle(this.v,K),p=this.ort(n.id);
  return St.beginne({art:'feld',a:s,b:'clan',A:L.sort((a,b)=>(b.kraft+b.mut-a.kraft-a.mut)*(w>2?1:-1)).slice(0,Math.min(zahl,L.length-1)).map(d=>d.id),B,zug:null,zug2:null,ort:[p.x,p.z],gebiet:n.id,wie:'welle'})}
 gruende(id,stamm){
  const s=this.s,St=this.St,tag=St.tag;
  if(s.nahme?.id===id)s.nahme=null;
  s.orte[id]={herr:stamm,seit:tag,wuchs:tag,lager:{fleisch:0,fell:0,knochen:0}};s.pause[stamm]=tag+GEB.pause;
  // Fremde schicken zwei eigene Leute mit, wenn sie genug haben; der Rest zieht neu zu
  let n=GEB.zuzug;
  if(stamm!=='clan')for(const d of St.kaempfer(stamm).filter(d=>!d.partner&&d.id!==this.v.staemme[stamm].anfuehrer).slice(0,St.erwachsene(stamm).length>5?1:0)){d.heim=id;n--}
  while(n-->0)this.neuer(id);
  St.melde('siedlung.'+(stamm==='clan'?'unser':'fremd'),['g:'+id,'s:'+stamm],stamm==='clan'?'gut':St.buende?'krieg':'wichtig');
  if(stamm==='clan')St.ansehen('siedlung');
  St.ruf('siedlung',id,stamm)}
 // Von draussen zieht jemand zu
 neuer(id){
  const v=this.v,h=this.herr(id),d=this.St.neu(h,{alter:18+Math.floor(wuerfel(v)*20),zu:h==='clan'?35:10});
  d.heim=id;d.amt=d.neigung[0]==='jagd'?'kampf':'sammeln';if(h==='clan')F.kennen(v,d.id);return d}
 // Der Platz wird frei. Wer noch lebt, geht heim ins Hauptlager
 raeume(id){for(const d of this.leute(id))this.heim(d);delete this.s.orte[id];if(this.v.gross)delete this.v.gross[id];if(this.s.sturm?.id===id)this.s.sturm=null;this.St.ruf('siedlung',id,null)}
 heim(d){delete d.heim;if(d.nieder!=null)this.St.aufstehen(d)}
 // Jemand vom Clan zieht um; id null: zurueck ins Hauptlager
 zieh(d,id){if(d.stamm!=='clan'||id&&(this.herr(id)!=='clan'||this.leute(id).length>=this.fasst(id)+2))return false;if(id)d.heim=id;else delete d.heim;return true}
 // Was die Siedler gesammelt haben
 inhalt(id){const l=this.s.orte[id]?.lager||{},r={};for(const k in l)if(l[k]>=1)r[k]=Math.floor(l[k]);return r}
 hole(id){const r=this.inhalt(id),l=this.s.orte[id].lager;for(const k in r){l[k]-=r[k];this.St.U.gib(k,r[k])}return r}

 // ---------- Kampf um eine Siedlung ----------
 // Der Spieler greift eine fremde Siedlung an
 greifAn(id){
  const h=this.herr(id),p=this.ort(id);if(!h||h==='clan'||this.v.kaempfe.some(k=>k.gebiet===id))return null;
  const A=this.kaempfer(id).map(d=>d.id);
  if(this.St.bez('clan',h)>TAL.feind)this.St.aendere('clan',h,-45);else this.St.aendere('clan',h,-8);
  if(!A.length){this.falle(id,'clan');return true}
  return this.St.beginne({art:'feld',a:h,b:'clan',A,B:this.mit(),zug:null,zug2:null,ort:[p.x,p.z],gebiet:id,wie:'angriff',traf:1})}
 falle(id,an){
  const alt=this.herr(id),St=this.St;if(!alt)return;
  // manche fallen, die anderen fliehen heim. Kinder sterben nie (St.tod)
  if(!St.mensch(an)&&!St.mensch(alt))for(const d of this.leute(id))if(wuerfel(this.v)<GEB.stirbt)St.tod(d.id,'kampf',null);
  this.raeume(id);
  St.melde('siedlung.'+(alt==='clan'?'verloren':an==='clan'?'erobert':'gefallen'),['g:'+id,'s:'+alt,'s:'+an],alt==='clan'?'tod':an==='clan'?'gut':'krieg');
  if(!St.mensch(an)&&this.von(an).length<this.grenze(an)&&wuerfel(this.v)<.5)this.gruende(id,an)}
 // nach jedem Kampf (St.folgen)
 ende(erg){
  const k=erg.kampf,id=k.gebiet;if(!id)return;
  if(!this.St.welt){/* Gast: nur sein eigenes Zeichen, alles andere traegt der Gastgeber ein */if(k.wie==='welle'&&k.b==='clan'&&erg.sieger===k.a&&this.s.nahme?.id===id)this.brichAb();else if(k.wie==='sturm'&&k.b==='clan'&&erg.sieger!==k.a){this.St.melde('siedlung.gehalten',['g:'+id,'s:'+k.a],'gut');this.St.ansehen('abwehr',.5)}return}
  for(const d of this.leute(id))if(d.nieder!=null){if(wuerfel(this.v)<GEB.stirbt)this.St.tod(d.id,'kampf',null);else{this.St.aufstehen(d);d.leben=TAL.wundLeben;d.wund=this.St.tag+TAL.wundTage}}
  if(k.wie==='welle'){if(k.b==='clan'&&erg.sieger===k.a&&this.s.nahme?.id===id)this.brichAb()}
  else if(k.wie==='sturm'){if(this.herr(id)!==k.b)return;if(erg.sieger===k.a)this.falle(id,k.a);else if(k.b==='clan'){this.St.melde('siedlung.gehalten',['g:'+id,'s:'+k.a],'gut');this.St.ansehen('abwehr',.5)}}
  else if(erg.sieger===k.b&&this.herr(id)===k.a)this.falle(id,k.b)}
 // jede Rechenstunde: naht ein Angriff?
 schritt(){
  const s=this.s,St=this.St,a=s.sturm;if(!a)return;
  if(this.herr(a.id)!=='clan'||!St.steht(a.von)||!a.horn&&St.bez('clan',a.von)>TAL.feind){s.sturm=null;return}
  if(!a.horn&&St.jetzt>=a.um-GEB.horn-(St.U.warnung?.(a.id)||0)/70){a.horn=1;St.melde('siedlung.horn',['g:'+a.id,'s:'+a.von],'gefahr');St.ruf('siedlungAlarm',a)}
  if(St.jetzt<a.um)return;
  s.sturm=null;s.letzter=St.tag;
  const p=this.ort(a.id),kann=new Set(St.kaempfer(a.von).map(d=>d.id)),A=a.leute.filter(id=>kann.has(id));
  if(!A.length)return;
  St.beginne({art:'feld',a:a.von,b:'clan',A,B:[...this.kaempfer(a.id).map(d=>d.id),...this.nah(p)?this.mit():[]],zug:null,zug2:null,ort:[p.x,p.z],gebiet:a.id,wie:'sturm'})}
 // Sekunden bis zum Angriff, wenn er schon gemeldet ist
 sturmRest(stunde){const a=this.s.sturm;return a?.horn?Math.max(0,(a.um-this.St.jetzt)*stunde):null}

 // ---------- Einmal am Tag ----------
 morgen(){
  const v=this.v,St=this.St,s=this.s,tag=St.tag;
  for(const p of this.L){
   const o=s.orte[p.id];if(!o||!St.mein(o.herr))continue;
   // Ein Stamm, der vergeht oder kaum noch Leute hat, ruft die Siedler heim
   if(o.herr!=='clan'&&(!St.steht(o.herr)||St.erwachsene(o.herr).length<3)){this.raeume(p.id);continue}
   const L=this.leute(p.id),n=L.filter(istErwachsen).length;
   if(!n&&tag-o.seit>1){St.melde('siedlung.leer',['g:'+p.id],o.herr==='clan'?'wichtig':'');this.raeume(p.id);continue}
   const mal=o.herr==='clan'?GR.platz(v,p.id)/GEB.voll:1;for(const k in GEB.je)o.lager[k]=Math.min(GEB.sack[k]*mal,(o.lager[k]||0)+n*GEB.je[k]*(St.kalt()?.5:1));
   if(o.herr==='clan'&&GR.stufeVon(v,p.id)){for(let i=GR.zuzug(v,p.id,L.length,9);i>0;i--)this.neuer(p.id);continue}
   if(tag-o.wuchs>=GEB.wachs&&L.length<GEB.voll){o.wuchs=tag;this.neuer(p.id)}}
  if(St.seit()<GEB.ab)return;
  if(St.welt)for(const h of STAEMME){
   const los=wuerfel(v),wahl=wuerfel(v);
   if(!St.steht(h)||St.mensch(h))continue;
   if(this.von(h).length<this.grenze(h)&&!this.wartet(h)&&St.erwachsene(h).length>=GEB.abLeuten&&los<GEB.gruenden){
    const[x,z]=ORTE[h],frei=this.L.filter(p=>!this.herr(p.id)&&s.nahme?.id!==p.id&&!this.nah(p)).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z)).slice(0,3);
    // ein Platz bleibt immer fuer den Clan
    if(St.buende?frei.length&&Math.hypot(frei[0].x-x,frei[0].z-z)<1500&&this.L.filter(p=>!this.herr(p.id)).length>3:frei.length>1||this.weit&&frei.length)this.gruende(frei[Math.floor(wahl*frei.length)].id,h);continue}
   // Fremde nehmen einander Siedlungen ab
   const Z=STAEMME.filter(b=>b!==h&&!St.mensch(b)&&St.bez(h,b)<=TAL.feind).flatMap(b=>this.von(b)).filter(p=>!this.nah(p));
   if(Z.length&&los>1-GEB.streit*(St.buende?.3:1))this.falle(Z[Math.floor(wahl*Z.length)].id,h)}
  if(s.sturm||tag-s.letzter<GEB.sturmAlle||St.friedenszeit)return;
  const M=this.von('clan').filter(p=>tag-s.orte[p.id].seit>=2);
  for(const h of STAEMME){
   const los=wuerfel(v);if(!M.length||!St.steht(h)||St.mensch(h)||St.bez('clan',h)>TAL.feind||los>=GEB.sturm)continue;
   const L=St.kaempfer(h);if(L.length<3)continue;
   const p=F.waehle(v,M);
   s.sturm={id:p.id,von:h,um:St.jetzt+4+8*wuerfel(v),leute:L.sort((a,b)=>b.kraft+b.mut-a.kraft-a.mut).slice(0,Math.min(4,L.length-1)).map(d=>d.id)};return}}}
