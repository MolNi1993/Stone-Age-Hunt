// Menschen im Kampf: Bewegungen mit Zeitangaben und die Huelle, die Tiere, Geschosse und Nahkampf treffen koennen.
// Wer wann was tut, entscheidet krieger.js. Hier steht nur, wie es aussieht und wann es trifft.
//
//  const a=new Kampfart(t);              t ist eine Figur aus S.mensch(...)
//  a.beginne('stich',{ziel,hoch});       ziel: V3 in der Welt oder Funktion, die es liefert; hoch: Trefferhoehe ueber ziel
//  a.schritt(dt)                         je Bild VOR S.leuteSchritt; liefert 'wirkt' im Bild des Treffers oder Loslassens, 'fertig' am Ende
//  Beim Wurf und Bogenschuss gibt der Aufrufer bei 'wirkt' das Geschoss frei: S.schiesse(huelle,{ziel})
//  a.art, a.zeit, a.ende(), a.frei       laufende Bewegung, Zeit in s, abbrechen, true wenn nichts laeuft
//  BEWEGUNG[name]={dauer,wirkt,bis,weite,schutz}   Zeiten in s; das Trefferfenster geht von wirkt bis bis; schutz: Anteil abgewehrten Schadens
//
// Raum der Figur: +z vorn, +x links, y ueber der Sohle, Masse fuer Koerpergroesse 1 (t.A.gr).
import {T} from './kern.js';import {WERTE,ZONE_MENSCH} from './arten.js';import {geschont} from './personen.js';
const V=T.Vector3,kl=T.MathUtils.clamp,ss=T.MathUtils.smoothstep,mi=(a,b,t)=>a+(b-a)*t;

// Haltung je Zeitpunkt: L, R Hand (null: frei), w Richtung der Waffe, v Verschiebung der Waffe entlang ihrer Richtung,
// b Brust, l Lende, h Becken als Drehung [x,y,z], k Kopf, s Hocke, f Fuesse vor (+) oder hinter dem Koerper [links, rechts],
// g Gewicht nach vorn (m). Zwischen den Zeitpunkten wird weich ueberblendet; im Gehen (t.v > .5) bleiben die Beine beim Gang.
// Bogen in der gesenkten linken Hand, die rechte am Koecher
const STANDB={R:[-.26,.98,.10],L:[.24,.98,.34],w:[.30,.10,1],v:0,b:[.06,-.10,0],l:[.03,-.04,0],h:[0,-.10,0],k:[0,.16,0],s:.10,f:[.15,-.15],g:0};
const STAND={R:[-.24,1.02,.24],L:[.16,1.12,.40],w:[.10,.30,1],v:0,b:[.10,-.12,0],l:[.04,-.05,0],h:[0,-.14,0],k:[0,.22,0],s:.16,f:[.17,-.17],g:0};
const TRAGE={R:[-.31,.92,.22],L:[-.12,.98,.38],w:[0,.1,1],b:[.10,-.14,0],l:[.06,-.08,0],h:[0,-.06,0],k:[0,.18,0],s:.14,f:[.15,-.17]};
const DACH={R:[-.34,1.84,.12],L:[.34,1.84,.12],w:[.1,1,.1],b:[-.02,0,0],l:[-.02,0,0],k:[-.04,0,0],s:.12,f:[.12,-.12]};
const SCHULTER={R:[-.25,1.52,.30],L:[.24,1.02,.18],w:[0,.1,1],b:[.10,-.06,-.04],l:[.05,-.02,0],h:[0,-.03,0],k:[0,.08,.04],s:.08,f:[.12,-.12]};
export const BEWEGUNG={
 // Speer mit beiden Haenden: zurueckziehen, aus der Huefte stossen, zurueck
 stich:{dauer:.95,wirkt:.34,bis:.50,weite:2.6,waffe:'speer',folge:[
  [0,{}],
  [.22,{R:[-.30,1.10,-.16],L:[.10,1.20,.30],w:[.05,.02,1],v:-.10,b:[.02,-.42,0],l:[-.02,-.20,0],h:[0,-.32,0],k:[0,.70,0],s:.26,f:[.17,-.20],g:-.10}],
  [.38,{R:[-.12,1.20,.66],L:[.10,1.24,.78],w:[.02,-.02,1],v:.34,b:[.26,.26,0],l:[.12,.14,0],h:[.06,.16,0],k:[-.20,-.36,0],s:.34,f:[.50,-.26],g:.22}],
  [.52,{R:[-.12,1.18,.62],L:[.10,1.22,.74],w:[.02,-.02,1],v:.30,b:[.24,.22,0],l:[.12,.12,0],h:[.06,.14,0],k:[-.18,-.32,0],s:.32,f:[.50,-.26],g:.22}],
  [.95,{}]]},
 // Speerwurf ueber der Schulter, Loslassen bei .58
 wurf:{dauer:1.25,wirkt:.58,bis:.60,weite:24,waffe:'speer',folge:[
  [0,{}],
  [.42,{R:[-.36,1.62,-.30],L:[.30,1.44,.46],w:[.02,.14,1],v:.05,b:[-.16,-.62,-.06],l:[-.08,-.26,0],h:[0,-.34,0],k:[.10,.96,0],s:.12,f:[.26,-.26],g:-.12}],
  [.58,{R:[-.20,1.76,.36],L:[.28,1.10,.18],w:[0,.06,1],v:.12,b:[.14,.22,.04],l:[.10,.12,0],h:[.02,.12,0],k:[-.10,-.24,0],s:.16,f:[.44,-.26],g:.14}],
  [.76,{R:[.04,1.06,.50],L:[.28,1.00,-.02],w:[0,-.4,1],v:0,b:[.40,.44,.06],l:[.20,.18,0],h:[.08,.20,0],k:[-.36,-.50,0],s:.26,f:[.44,-.22],g:.24}],
  [1.25,{}]]},
 // Keule oder Beil von oben rechts nach unten links
 keule:{dauer:1.05,wirkt:.42,bis:.56,weite:1.9,waffe:'keule',folge:[
  [0,{}],
  [.30,{R:[-.30,1.72,-.10],L:[.24,1.24,.40],w:[-.10,.72,-.70],b:[-.16,-.50,-.10],l:[-.10,-.18,0],h:[0,-.24,0],k:[.08,.66,0],s:.08,f:[.20,-.22],g:-.08}],
  [.42,{R:[-.16,1.56,.44],L:[.26,1.10,.24],w:[.10,.55,.85],b:[.16,.06,0],l:[.10,.04,0],h:[.02,.04,0],k:[-.10,-.02,0],s:.20,f:[.42,-.24],g:.12}],
  [.56,{R:[.12,.98,.46],L:[.28,1.02,.04],w:[.42,-.62,.66],b:[.42,.46,.08],l:[.22,.18,0],h:[.08,.18,0],k:[-.40,-.52,0],s:.36,f:[.42,-.24],g:.20}],
  [.70,{R:[.16,.90,.32],L:[.28,1.00,.04],w:[.62,-.66,.30],b:[.40,.48,.08],l:[.20,.18,0],h:[.08,.18,0],k:[-.36,-.52,0],s:.34,f:[.42,-.24],g:.18}],
  [1.05,{}]]},
 // Bogen: anheben, ziehen, halten; geloest wird mit a.los() oder von selbst bei wirkt
 bogen:{dauer:1.90,wirkt:1.35,bis:1.40,weite:45,waffe:'bogen',folge:null},
 // Waffe quer vor den Koerper; bleibt, bis ende() gerufen wird
 block:{dauer:Infinity,wirkt:.16,bis:Infinity,weite:0,schutz:.75,folge:[
  [0,{}],
  [.16,{R:[-.30,1.30,.34],L:[.26,1.46,.36],w:[.95,.32,.08],b:[-.10,-.06,0],l:[-.04,0,0],h:[0,-.06,0],k:[.16,.08,0],s:.30,f:[.24,-.22],g:-.06}]]},
 // pariert: die Waffe fliegt zur Seite, zwei Schritte zurueck, dann wieder fangen
 taumel:{dauer:1.25,wirkt:.02,bis:.03,weite:0,folge:[
  [0,{}],
  [.15,{R:[-.52,1.36,.02],L:[.46,1.22,.12],w:[-.55,.60,.30],b:[-.28,-.36,-.10],l:[-.15,-.12,0],h:[-.06,-.10,0],k:[.24,.30,.06],s:.10,f:[-.10,.22],g:-.18}],
  [.52,{R:[-.42,.94,.14],L:[.42,.98,.22],w:[-.30,-.25,.9],b:[.24,-.16,.08],l:[.13,-.06,0],h:[.04,0,0],k:[.12,.10,.10],s:.44,f:[.02,.26],g:-.10}],
  [.92,{R:[-.36,.96,.20],L:[.34,1.02,.28],w:[-.10,-.05,1],b:[.20,-.12,.04],l:[.10,-.05,0],h:[.03,0,0],k:[.06,.12,.05],s:.34,f:[.10,.0],g:-.04}],
  [1.25,{}]]},
 // wegducken, eine Hand ueber dem Kopf
 ducken:{dauer:.80,wirkt:.14,bis:.56,weite:0,schutz:.35,folge:[
  [0,{}],
  [.14,{R:[-.24,.66,.36],L:[.06,1.10,.50],w:[.2,.25,1],b:[.50,.12,.10],l:[.34,.06,0],h:[.12,0,0],k:[-.24,-.10,0],s:.86}],
  [.54,{R:[-.24,.66,.36],L:[.06,1.10,.50],w:[.2,.25,1],b:[.50,.12,.10],l:[.34,.06,0],h:[.12,0,0],k:[-.24,-.10,0],s:.86}],
  [.80,{}]]},
 // kampfbereit: Waffe vor dem Koerper, atmet und wiegt sich; bleibt, bis etwas anderes beginnt. Der Oberkoerper bleibt dem Ziel zugewandt
 bereit:{dauer:Infinity,wirkt:0,bis:0,weite:0,folge:[[0,{}],[9,{}]]},
 // Waffe wechseln oder ziehen: Griff an die Huefte, bei wirkt hat die Hand die neue
 griff:{dauer:.70,wirkt:.34,bis:.36,weite:0,folge:[
  [0,{}],
  [.34,{R:[-.30,.98,-.12],L:[.20,1.06,.30],w:[-.1,.1,1],b:[.16,-.34,0],l:[.08,-.12,0],k:[.06,.40,0],s:.18}],
  [.70,{}]]},
 // Waffe hochreissen und rufen
 jubel:{dauer:2.3,wirkt:.30,bis:.40,weite:0,folge:[
  [0,{}],
  [.30,{R:[-.30,1.98,.16],L:[.30,1.30,.30],w:[.05,.80,.45],b:[-.18,-.10,0],l:[-.10,-.04,0],k:[-.26,.10,0],s:.02}],
  [.65,{R:[-.28,1.74,.22],L:[.30,1.36,.30],w:[.05,.80,.55],b:[-.10,-.08,0],l:[-.06,-.04,0],k:[-.20,.10,0],s:.10}],
  [1.0,{R:[-.30,2.00,.16],L:[.30,1.30,.30],w:[.05,.80,.45],b:[-.18,-.10,0],l:[-.10,-.04,0],k:[-.26,.10,0],s:.02}],
  [1.35,{R:[-.28,1.74,.22],L:[.30,1.36,.30],w:[.05,.80,.55],b:[-.10,-.08,0],l:[-.06,-.04,0],k:[-.20,.10,0],s:.10}],
  [1.7,{R:[-.30,1.98,.16],L:[.30,1.30,.30],w:[.05,.80,.45],b:[-.18,-.10,0],l:[-.10,-.04,0],k:[-.26,.10,0],s:.02}],
  [2.3,{}]]},
 // linke Hand offen heben: Gruss oder „halt“
 gruss:{dauer:1.9,wirkt:.35,bis:.40,weite:0,folge:[
  [0,{}],
  [.35,{L:[.30,1.62,.34],b:[.02,.06,0],k:[.02,.02,0],s:.04}],
  [1.45,{L:[.32,1.64,.34],b:[.02,.06,0],k:[.02,.02,0],s:.04}],
  [1.9,{}]]},
 // vorgebeugt am Boden oder am Gestell zupacken
 packen:{dauer:2.4,wirkt:1.9,bis:2.0,weite:0,folge:[
  [0,{}],
  [.5,{R:[-.16,.70,.46],L:[.18,.72,.48],w:[-.5,-.2,1],b:[.44,.05,0],l:[.34,0,0],h:[.12,0,0],k:[.10,0,0],s:.52}],
  [1.1,{R:[-.10,.60,.50],L:[.22,.80,.42],w:[-.5,-.2,1],b:[.50,.16,0],l:[.36,.04,0],h:[.12,0,0],k:[.10,.1,0],s:.58}],
  [1.8,{R:[-.18,.82,.40],L:[.16,.64,.50],w:[-.5,-.2,1],b:[.44,-.12,0],l:[.34,-.03,0],h:[.12,0,0],k:[.10,-.1,0],s:.50}],
  [2.4,{}]]},
 // Stein mit beiden Haenden aufnehmen, ueber den Kopf heben und hinunterwerfen
 steinwurf:{dauer:1.6,wirkt:.92,bis:.95,weite:0,folge:[
  [0,{}],
  [.34,{R:[-.17,.56,.42],L:[.17,.56,.42],w:[.9,0,.2],b:[.48,0,0],l:[.34,0,0],h:[.12,0,0],k:[-.10,0,0],s:.60}],
  [.72,{R:[-.17,1.78,.16],L:[.17,1.78,.16],w:[.9,.3,0],b:[-.14,0,0],l:[-.10,0,0],k:[.05,0,0],s:.08,f:[.20,-.16],g:-.06}],
  [.92,{R:[-.16,1.36,.66],L:[.16,1.36,.66],w:[.9,.2,.2],b:[.30,0,0],l:[.18,0,0],k:[.20,0,0],s:.16,f:[.30,-.20],g:.12}],
  [1.6,{}]]},
 // mit beiden Haenden etwas Schweres von sich wegdruecken
 stemmen:{dauer:1.3,wirkt:.82,bis:.86,weite:0,folge:[
  [0,{}],
  [.34,{R:[-.22,1.20,.30],L:[.22,1.20,.30],w:[.1,1,.1],b:[.10,0,0],l:[.08,0,0],k:[-.10,0,0],s:.34,f:[.12,-.24],g:-.08}],
  [.82,{R:[-.20,1.42,.66],L:[.20,1.42,.66],w:[.1,1,.2],b:[.32,0,0],l:[.22,0,0],h:[.08,0,0],k:[-.20,0,0],s:.20,f:[.40,-.30],g:.20}],
  [1.3,{}]]},
 // Leiter hinauf: Haende und Fuesse im Wechsel
 klettern:{dauer:Infinity,wirkt:0,bis:0,weite:0,folge:[
  [0,{R:[-.17,1.80,.36],L:[.17,1.40,.38],w:[0,1,.1],b:[.10,.10,0],l:[.06,0,0],k:[-.35,0,0],s:.30,f:[.26,.02],g:.05}],
  [.42,{R:[-.17,1.40,.38],L:[.17,1.80,.36],w:[0,1,.1],b:[.10,-.10,0],l:[.06,0,0],k:[-.35,0,0],s:.30,f:[.02,.26],g:.05}],
  [.84,{R:[-.17,1.80,.36],L:[.17,1.40,.38],w:[0,1,.1],b:[.10,.10,0],l:[.06,0,0],k:[-.35,0,0],s:.30,f:[.26,.02],g:.05}]]},
 // Leiter auf der rechten Schulter
 schultern:{dauer:Infinity,wirkt:0,bis:0,weite:0,folge:[[0,SCHULTER],[9,SCHULTER]]},
 // Stamm an der rechten Seite tragen, und damit zustossen
 tragen:{dauer:Infinity,wirkt:0,bis:0,weite:0,folge:[[0,TRAGE],[9,TRAGE]]},
 ramme:{dauer:2.1,wirkt:1.12,bis:1.2,weite:0,folge:[
  [0,TRAGE],
  [.62,{...TRAGE,R:[-.34,.94,-.16],L:[-.16,1.00,.04],b:[-.04,-.26,0],f:[.12,-.26],g:-.16}],
  [1.12,{...TRAGE,R:[-.28,.92,.58],L:[-.08,.98,.74],b:[.28,.08,0],l:[.16,.04,0],s:.30,f:[.46,-.24],g:.22}],
  [1.36,{...TRAGE,R:[-.28,.92,.50],L:[-.08,.98,.66],b:[.24,.04,0],l:[.14,.02,0],s:.28,f:[.46,-.24],g:.18}],
  [2.1,TRAGE]]},
 // ein Dach auf Beinen ueber sich halten
 dach:{dauer:Infinity,wirkt:0,bis:0,weite:0,folge:[[0,DACH],[9,DACH]]},
 // Flucht: vorgebeugt, Blick immer wieder ueber die Schulter. Die Beine macht der Gang (t.v)
 flucht:{dauer:Infinity,wirkt:0,bis:0,weite:0,folge:null},
 // hinknien, Waffe ablegen (bei wirkt), leere Haende zeigen
 ergeben:{dauer:Infinity,wirkt:.80,bis:.85,weite:0,folge:null}};

const _z=new V,_h=new V;
export class Kampfart{
 constructor(t){this.t=t;this.art=null;this.zeit=0;this.gewirkt=0;this.merk=null}
 get frei(){return !this.art}
 // laeuft das Trefferfenster gerade?
 get offen(){const b=BEWEGUNG[this.art];return!!b&&this.zeit>=b.wirkt&&this.zeit<=b.bis}
 // Anteil des Schadens, den die laufende Bewegung abwehrt, wenn der Angriff von vorn kommt (winkel: Abstand zur Blickrichtung)
 schutz(winkel=0){const b=BEWEGUNG[this.art];return b?.schutz&&this.offen&&Math.abs(winkel)<1.1?b.schutz:0}
 beginne(art,{ziel=null,hoch=1.15,tempo=1}={}){
  if(this.art===art)return;
  const t=this.t;
  if(this.art)this.raeume();
  Object.assign(this,{art,ziel,hoch,tempo,zeit:0,gewirkt:0,fertig:0,ruhe:t.wa==='bogen'?STANDB:STAND});
  if(!this.merk){this.merk={tempo:t.posenTempo,hand:t.handT,pol:t.pol}}
  t.posenTempo=24;t.handT=26}
 // Bewegung beenden: zurueck in die Ausgangshaltung, danach gehoert die Figur wieder ihrem Besitzer
 ende(){if(this.art)this.fertig=1}
 // Bogen vorzeitig loslassen
 los(){if(this.art==='bogen'&&this.zeit<BEWEGUNG.bogen.wirkt)this.zeit=Math.max(this.zeit,BEWEGUNG.bogen.wirkt-.001)}
 raeume(){
  const t=this.t;t.pose={};t.hand={};t.hocke=0;t.vers=0;t.sitzH=null;t.pol=this.merk?.pol;t.spann=0;t.fuss=null;t.vor=0;
  if(this.merk){t.posenTempo=this.merk.tempo;t.handT=this.merk.hand}
  this.art=null;this.merk=null}
 schritt(dt){
  if(!this.art)return null;
  const b=BEWEGUNG[this.art],vor=this.zeit;
  this.zeit+=dt*this.tempo;
  if(this.fertig||this.zeit>=b.dauer){this.raeume();return'fertig'}
  const z=typeof this.ziel==='function'?this.ziel():this.ziel;
  if(this.art==='bogen')this.bogen(z);
  else if(this.art==='flucht')this.fliehe();
  else if(this.art==='ergeben')this.knie();
  else if(this.art==='klettern'){this.zeit%=.84;this.stelle(b.folge,null)}
  else if(this.art==='schultern'||this.art==='tragen'){this.zeit%=8;this.stelle(b.folge,null)}
  else if(this.art==='bereit'){this.zeit%=8;this.stelle(b.folge,z,Math.sin(this.zeit*Math.PI*.75))}
  else this.stelle(b.folge,z);
  if(!this.gewirkt&&vor<b.wirkt&&this.zeit>=b.wirkt){this.gewirkt=1;return'wirkt'}
  return null}
 // Neigung zum Ziel (Bogenmass, aufwaerts positiv) und Abstand
 zum(z,y0){
  const t=this.t;if(!z)return{n:0,w:0,l:3};
  _z.copy(z).sub(t.g.position);const l=Math.hypot(_z.x,_z.z),w=Math.atan2(_z.x,_z.z)-t.g.rotation.y;
  return{n:kl(Math.atan2(_z.y+this.hoch-y0,Math.max(.4,l)),-.8,.8),w:kl(Math.atan2(Math.sin(w),Math.cos(w)),-.7,.7),l}}
 // at: Atem und Wiegen (-1..1) im Bereitstehen
 stelle(F,z,at=0){
  const t=this.t,R=this.ruhe;let i=0;while(i<F.length-2&&this.zeit>=F[i+1][0])i++;
  const[a0,A]=F[i],[b0,B]=F[i+1],u=ss(this.zeit,a0,b0),H=(k,j)=>mi((A[k]??R[k])[j],(B[k]??R[k])[j],u);
  const e=(k)=>mi(A[k]??R[k],B[k]??R[k],u);
  // auf das Ziel richten: Arme und Waffe drehen sich um die Schulterhoehe
  const{n,w}=this.zum(z,1.25),wk=Math.sin(ss(this.zeit,0,.2)*Math.PI/2),dn=n*wk;
  const hand=(k,o)=>{const x=H(k,0),y=H(k,1)-1.25,zz=H(k,2),c=Math.cos(dn),s=Math.sin(dn);return o.set(x,1.25+y*c+zz*s,zz*c-y*s)};
  t.hand??={L:new V,R:new V};t.hand.L??=new V;t.hand.R??=new V;hand('L',t.hand.L);hand('R',t.hand.R);
  if(at){t.hand.L.y+=at*.012;t.hand.R.y+=at*.014}
  const wx=H('w',0),wy=H('w',1),wz=H('w',2),c=Math.cos(dn),s=Math.sin(dn);t.richt.set(wx,wy*c+wz*s,wz*c-wy*s).normalize();
  t.vers=e('v');t.hocke=e('s')+at*.02;
  this.fuesse(H('f',0),H('f',1),e('g'),Math.sin(u*Math.PI)*.07);
  t.pose={brust:[H('b',0)-dn*.35+at*.012,H('b',1)+w*.4,H('b',2)],lende:[H('l',0)-dn*.2,H('l',1)+w*.3,H('l',2)],becken:[H('h',0),H('h',1),H('h',2)],kopf:[H('k',0)-dn*.4,H('k',1)+w*.3,H('k',2)]}}
 // Fuesse setzen; wer versetzt wird, wird dabei angehoben
 fuesse(l,r,vor,hub=0,x=.13){
  const t=this.t;if(Math.abs(t.v||0)>.5){t.fuss=null;return}
  const n=!t.fuss,f=t.fuss??={L:new V,R:new V},h=(p,z)=>!n&&Math.abs(p.z-z)>.004?hub:0;
  f.L.set(x,h(f.L,l),l);f.R.set(-x,h(f.R,r),r);t.vor=vor}
 // Seitlich zum Ziel, linker Arm haelt den Bogen, die rechte Hand zieht an der Wange an. Koerper vorher auf Ziel minus BOGENDREH stellen
 bogen(z){
  const t=this.t,q=this.zeit,b=BEWEGUNG.bogen,heb=ss(q,0,.45),zug=q<b.wirkt?ss(q,.42,1.15):Math.max(0,1-(q-b.wirkt)*14),ab=ss(q,1.55,1.9);
  const{n,l}=this.zum(z,1.43),r=_h.set(Math.sin(BOGENDREH),Math.tan(n+l*.0045),Math.cos(BOGENDREH)).normalize();
  const nz=sehnenpunkt(zug)[3],a=heb*(1-ab);
  t.hand??={};t.hand.L=(t.hand.L??new V).set(.30,1.02,.24).lerp(_z.set(.03,1.43,.02).addScaledVector(r,.60),a);
  t.hand.R=(t.hand.R??new V).set(-.20,1.02,.22).lerp(_z.set(.03,1.43,.02).addScaledVector(r,.60-nz),ss(q,.2,.5)*(1-ab));
  this.fuesse(.10,-.08,0,0,.20);
  t.pol={R:POL_R};t.richt.copy(r);t.spann=zug;t.hocke=.06;
  t.pose={brust:[-.04*a,.10*a,0],lende:[0,.06*a,0],kopf:[0,BOGENDREH*.82*a,0],hals2:[0,.12*a,0]}}
 fliehe(){
  const t=this.t,q=this.zeit,um=Math.max(0,Math.sin(q*1.35))**6*(Math.sin(q*.61)>0?1:-1);
  t.hand={};t.richt.set(.15,.55,.8);t.vers=0;
  t.pose={brust:[.22,um*.35,0],lende:[.16,um*.12,0],kopf:[-.22,um*1.0,0]}}
 knie(){
  const t=this.t,q=this.zeit,k=ss(q,.05,.75),r=ss(q,.70,1.35),at=Math.sin(q*3.4)*.012*r;
  t.sitzT=6;t.sitzH=.46;t.hand??={};
  t.hand.L=(t.hand.L??new V).set(mi(.22,.30,r),mi(.72,1.02,r)+at,mi(.40,.34,r));
  t.hand.R=(t.hand.R??new V).set(mi(-.24,-.30,r),mi(.60,1.02,r)+at,mi(.44,.34,r));
  t.richt.set(.9,-.05,.4);
  t.pose={becken:[.10*k,0,0],lende:[.12*k,0,0],brust:[.16*k,0,0],kopf:[.26*r,0,0],
   hAL:KNIE[0],hBL:KNIE[1],hCL:KNIE[2],hAR:KNIE[0],hBR:KNIE[1],hCR:KNIE[2]}}
}
// Koerperdrehung beim Bogenschuss: Koerper zeigt um diesen Winkel rechts am Ziel vorbei
export const BOGENDREH=1.02;
const POL_R=new V(-.75,.16,-.62);
// beide Knie am Boden, Fuesse nach hinten
const KNIE=[[-.12,0,0],[1.62,0,0],[.75,0,0]];
// Sehne bei Zug z (0..1): [Biegung, Hoehe der Sehnennocke, ihre Tiefe, Tiefe des Pfeilendes hinter dem Griff]
export function sehnenpunkt(z){
 const k=.50+z*.62;let y=0,q=0;
 for(let i=0;i<6;i++){const t=.795*(i+.5)/6,w=k*t*(.55+.75*t);y+=Math.cos(w)*.795/6;q+=Math.sin(w)*.795/6}
 return[k,y,q,q+z*.415]}

// Ist w ein Spieler? Der eigene Jaeger oder die Huelle eines Mitspielers (mittiere.js)
export const istSpieler=(S,w)=>w===S.J||!!w?.mitspieler;
// Fuer welchen Clan ein Spieler steht: der eigene heisst immer 'clan', die Huelle eines anderen nennt seinen (Clan gegen Clan)
export const parteiVon=J=>J?.partei||'clan';
// Alter unter 18 kommt nie bis hierher; ist kind gesetzt, bleibt jede Wirkung aus (zweiter Riegel neben S.kaempfer, dritter in Geschosse)
export class Kaempfer{
 // o: {t Figur, partei, leben, d Datensatz (Pflicht fuer jede Person aus v5.leute), P Person im Lager (ersetzt d), kind, schutz Faktor auf Schaden, schutzIch derselbe fuer Treffer des Spielers (sonst schutz),
 //  nieder 1: geht bei 0 Leben nur zu Boden und bleibt dort liegen (Leute der Sippe), nurVon: allein dieser kann sie noch verletzen, beiTod(w,zone,von), beiTreffer(w,n,zone,von)}
 constructor(S,o){
  const t=o.t;Object.assign(this,{S,T:t,art:'jaeger',partei:'clan',kind:false,wund:0,v:0,schutz:1,schutzIch:null,herde:null,liegenT:1.4,um:0,nieder:0,nurVon:null},o);
  this.d=o.d||o.P?.d||null;this.kind=t.A.name==='kind'||geschont({kind:o.kind,d:this.d});this.leben=this.max=o.leben??WERTE.jaeger.leben;this.gr=t.g.scale.x;this.tot=false;this.stossV=new V;t.huelle=this}
 get p(){return this.T.g.position}
 get yaw(){return this.T.g.rotation.y}
 get st(){return this.T.fall||null}
 auge(o=new V){return o.set(this.p.x,this.p.y+(1.66-.55*(this.T.hocke||0))*this.gr,this.p.z)}
 // Schnittstelle wie Wesen.treffer: Geschoss oder Hieb an einer Koerperstelle
 treffer(zone,schaden,d,wer,info){
  if(this.tot||this.kind)return 0;
  // nach einer Parade offen: mehr Schaden, und keine Deckung haelt
  const ich=istSpieler(this.S,wer);if(this.offen>this.S.J.t&&ich)schaden*=1.5;
  // Auge in Auge ist der Kopf selten frei: nur Geschosse treffen ihn mit voller Wirkung
  const f=ZONE_MENSCH[zone]??1,nah=wer?.p&&Math.hypot(wer.p.x-this.p.x,wer.p.z-this.p.z)<3.6;
  // Wer kaempft, haelt Arme und Waffe vor der Brust. Den Stoss des Spielers aus der Naehe haelt der Arm nur halb auf, sonst blieben zwei von drei Stoessen auf die Brust fast ohne Wirkung
  const n0=schaden*(nah?zone==='Arm'&&ich?.8:Math.min(f,1.2):f)*(1-(info?.bricht?.3:this.K?.schutz(this.winkel(wer))||0));
  const n=(ich?Math.min(n0,this.max*(info?.typ==='speer'?/Kopf|Hals|Herz/.test(zone)?9:.8:info?.schwer||this.offen>this.S.J.t?.9:.62)):n0)*(ich&&this.panzer&&/Brust|Rücken|Bauch|Herz/.test(zone)?this.panzer:1);
  this.zone=zone;if(zone==='Arm')this.armBis=this.S.J.t+14;
  this.T.ruck(d,kl((info?.wucht??.6)*(1.5+2.6*n/this.max),.3,2.4),!/Bauch|Keule/.test(zone));
  if(info?.p&&this.S.blutAn!==false)this.wu=this.T.wunde(info.p,info.k,.055*(info.typ==='speer'?1.4:1)*WERTE.jaeger.wunde);
  if(zone==='Bein')this.lahm=Math.max(this.lahm||0,.35);
  this.nimm(n,zone,d,wer);return n}
 // Schnittstelle wie J.schaden: Biss, Hieb, Sturz ohne genaue Stelle
 schaden(n,art,von){
  if(this.tot||this.kind)return;
  const w=this.winkel(von);n*=1-(this.K?.schutz(w)||0);
  const d=von?_h.set(this.p.x-von.p.x,0,this.p.z-von.p.z).normalize().clone():new V(0,0,1).applyQuaternion(this.T.g.quaternion);
  this.T.ruck(d,kl(.8+2*n/this.max,.3,2.4));this.nimm(n,'Brust',d,von)}
 winkel(von){if(!von?.p)return Math.PI;const w=Math.atan2(von.p.x-this.p.x,von.p.z-this.p.z)-this.yaw;return Math.atan2(Math.sin(w),Math.cos(w))}
 nimm(n,zone,d,von){
  const ich=istSpieler(this.S,von);if(this.nurVon&&von!==this.nurVon&&!(ich&&this.nurVon===this.S.J))return;
  n*=ich?this.schutzIch??this.schutz:this.schutz;/* Segen des Wolfs auf einer der beiden Seiten */if(this.S.segen)n*=this.S.segen(this.partei,'rudelSchutz')*(von?.partei&&!ich?this.S.segen(von.partei,'rudelHieb'):1);this.leben-=n;this.wund=1;this.von=von;
  this.beiTreffer?.(this,n,zone,von);
  if(this.leben<=0){
   this.leben=0;this.tot=true;this.K?.ende();
   for(const L of[this.S.kaempfer,this.S.gefolge]){const i=L.indexOf(this);if(i>=0)L.splice(i,1)}
   this.S.falle(this.T,{zone,d,v:this.v,wucht:.9+Math.min(1.2,n/60),nieder:this.nieder,bleibt:this.nieder});
   this.beiTod?.(this,zone,von)}}
 // Stoss (m/s) durch Tier oder Hieb. Figuren schiebt die Figur damit weiter; ab y 3 wirft er um, nach liegenT Sekunden steht sie wieder auf
 stoss(x,z,y=0){
  if(this.kind||this.tot)return;
  this.stossV.x+=x;this.stossV.z+=z;
  if(y>3&&!this.T.fall){const l=Math.hypot(x,z)||1;this.um=this.liegenT;this.S.falle(this.T,{zone:'Brust',d:{x:x/l,z:z/l},wucht:l*.42,v:this.v,nieder:1})}}
 // liegt am Boden oder steht gerade auf: bis dahin kann sie nichts tun
 get unten(){return!!(this.T.fall||this.T.steht)}
 hoere(){}
}
