// Klang: Umgebung, Musik, Tierstimmen im Raum
import {Q} from './kern.js';import {fluss} from './welt.js';import {WERTE} from './arten.js';
const L=k=>[0,1,2,3].slice(0,k);
const NAMEN=['musik_lager','musik_pirsch','musik_kampf','erfolg','niederlage','wind','wald','nacht','feuer','wasser','regen','stein0','stein1','schaben','giessen','pfluecken0','pfluecken1','graben','braten','essen','aufstieg','sehne','spannen','schwung','pfeilflug','treffer_holz','treffer_boden','treffer_stein','treffer_fleisch','treffer_knochen','schaft_bricht','sturz','sturz_gross','platsch','platsch_klein','abtauchen','luftholen','blasen','unterwasser','schwimm0','schwimm1','schwimm2','zug_unter','flattern','huhn_ruf','rabe0','rabe1','zwitschern0','zwitschern1','ente_ruf','kranich','adler','schmerz','biss','zerlegen','herz','klick','fund','sprung','schnauben','wolf_heul','wolf_knurr','wolf_schmerz','wolf_tod','loewe_angriff','loewe_droh','loewe_schmerz','loewe_tod','mammut_droh','mammut_alarm','mammut_schmerz','mammut_tod','mammut_grollen','hirsch_droh','hirsch_alarm','hirsch_schmerz','hirsch_tod','rentier_alarm','rentier_schmerz','rentier_tod','wisent_droh','wisent_alarm','wisent_schmerz','wisent_tod',...L(3).map(i=>'huf'+i),...L(2).map(i=>'stampf'+i),...L(3).map(i=>'knacks'+i),...['gras','laub','kies','schnee','wasser'].flatMap(g=>L(4).map(i=>`schritt_${g}${i}`))];
// Weitere Klaenge kommen ohne Aenderung hier dazu: Datei nach assets/ton legen, node bau/skripte/mehr5.mjs <spielordner> traegt sie in
// assets/mehr.json ein. Fassungen heissen name0, name1 ...: spiel('name') waehlt dann eine davon. Tierstimmen: <art>_<ruhe|alarm|droh|angriff|schmerz|tod>
// Klaenge, die unter Wasser direkt am Ohr sind
const NAH=new Set(['abtauchen','luftholen','blasen','zug_unter']);
const ERSATZ={alarm:'droh',droh:'alarm',angriff:'droh',knurr:'droh',heul:'droh'};
// Nachtraeglich dazugekommene Dateien {ton:[],tiere:[]}, von mehr5.mjs aus dem Ordner erzeugt; fehlt die Liste, gilt sie als leer
let mehr;export const liste=()=>mehr??=fetch('assets/mehr.json').then(r=>r.ok?r.json():{}).catch(()=>({}));
export class Ton{
 constructor(C){this.C=C;this.roh={};this.b={};this.vol={alles:.85,musik:.55};this.sl={};this.zul={};this.mu=null;this.n=0;this.fass={}}
 async lade(){const mehr=(await liste()).ton||[];await Promise.all([...new Set([...NAMEN,...mehr])].map(async n=>{try{const r=await fetch(`assets/ton/${n}.mp3`);if(r.ok)this.roh[n]=await r.arrayBuffer()}catch{}}))}
 // nur aus einem Klick heraus aufrufen
 async start(){if(this.ac){try{await this.ac.resume()}catch{}return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;let ac;try{ac=new A({latencyHint:'interactive'})}catch{return}this.ac=ac;this.m=ac.createGain();const k=ac.createDynamicsCompressor();k.threshold.value=-14;k.ratio.value=5;k.attack.value=.004;k.release.value=.22;this.fil=ac.createBiquadFilter();this.fil.type='lowpass';this.fil.frequency.value=20000;this.fil.Q.value=.4;this.m.connect(k).connect(ac.destination);this.eff=ac.createGain();this.eff.connect(this.fil);this.fil.connect(this.m);this.nah=ac.createGain();this.nah.connect(this.m);this.umg=ac.createGain();this.umg.connect(this.fil);this.mus=ac.createGain();this.mus.connect(this.fil);this.laut();ac.resume?.().catch(()=>{});
  /* Handys: 24 statt 48 kHz halbiert die entpackten Klaenge (300 MB); wo der Browser das nicht kann, bleibt es wie sonst */let de=ac;if(Q.name==='niedrig')try{de=new(window.OfflineAudioContext||window.webkitOfflineAudioContext)(2,1,24000)}catch{}
  await Promise.all(Object.entries(this.roh).map(async([n,d])=>{try{this.b[n]=await de.decodeAudioData(d.slice(0))}catch{}}));this.roh={};for(const n in this.b){const m=/^(.+?)(\d)$/.exec(n);if(m)this.fass[m[1]]=Math.max(this.fass[m[1]]||0,+m[2]+1)}this.bereit=1;if(this.hw)this.hall(this.hw);if(this.wunsch)this.musik(this.wunsch,1);if(this.u)this.umgebung(this.u)}
 laut(){if(!this.ac)return;const t=this.ac.currentTime;this.m.gain.setTargetAtTime(this.stumm?0:this.vol.alles,t,.05);this.mus.gain.setTargetAtTime(this.vol.musik,t,.2)}
 hat(n){return!!this.b[n]||!!this.fass[n]}
 spiel(n,v=1,p=null,r=1){if(!this.b[n]&&this.fass[n])n+=Math.random()*this.fass[n]|0;const b=this.b[n];if(!b||this.n>42||this.ac.state!=='running')return;const ac=this.ac,s=ac.createBufferSource();s.buffer=b;s.playbackRate.value=r*(.96+Math.random()*.08);const g=ac.createGain();g.gain.value=v;s.connect(g);let e=g,t=0;if(p){const d=this.C.position.distanceTo(p);if(d>420){return}const q=ac.createPanner();q.panningModel='equalpower';q.distanceModel='inverse';q.refDistance=6;q.rolloffFactor=.9;q.maxDistance=500;q.positionX.value=p.x;q.positionY.value=p.y+1;q.positionZ.value=p.z;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=Math.max(900,16000*Math.exp(-d/90));g.connect(f).connect(q);e=q;t=Math.min(.9,d/343)}e.connect(NAH.has(n)?this.nah:this.eff);this.n++;s.onended=()=>{this.n--;try{e.disconnect()}catch{}};s.start(ac.currentTime+t);return s}
 // unter Wasser klingt alles von oben dumpf
 unterWasser(an){this.uw=an;if(!this.fil)return;const t=this.ac.currentTime;this.fil.frequency.cancelScheduledValues(t);this.fil.frequency.setTargetAtTime(an?430:20000,t,an?.04:.09)}
 // Rechnung zum Nachhall, unterbricht sich nach je 12000 Werten
 *hallBau(){
  if(this.hg||!this.bereit)return;
  const ac=this.ac,n=ac.sampleRate*2.6|0,b=ac.createBuffer(2,n,ac.sampleRate),c=ac.createConvolver();
  for(let j=0;j<2;j++){const d=b.getChannelData(j);let y=0;for(let i=0;i<n;i++){const q=i/n,a=.9-.75*q;y+=((Math.random()*2-1)-y)*a;d[i]=y*Math.pow(1-q,3.2)*(i<ac.sampleRate*.012?0:1);if(i%12000===0)yield}}
  c.buffer=b;yield;if(this.hg)return;
  this.hg=ac.createGain();this.hg.gain.value=0;this.eff.connect(c).connect(this.hg).connect(this.fil)}
 // Nachhall fuer Hoehlen: k 0 aus, 1 grosse Halle. Der Hall entsteht aus gerechnetem Rauschen, Wind und Wald treten zurueck
 hall(k){this.hw=k;if(!this.bereit)return;const ac=this.ac,t=ac.currentTime;
  if(!this.hg){if(!k)return;for(const _ of this.hallBau());}
  this.hg.gain.setTargetAtTime(k*.55,t,.5);this.umg.gain.setTargetAtTime(1-.8*k,t,.6)}
 schritt(g,v){this.spiel(`schritt_${g}${Math.random()*4|0}`,v*(g==='schnee'?.8:.62));if(g==='laub'&&Math.random()<.035*v)this.spiel('knacks'+(Math.random()*3|0),.5*v)}
 tier(art,was,p){const j=performance.now(),k=art+was;if(j-(this.zul[k]||0)<(was==='schmerz'||was==='tod'?120:650))return;this.zul[k]=j;let n=`${art}_${was}`;if(!this.hat(n))n=`${art}_${ERSATZ[was]}`;this.spiel(n,was==='knurr'?.8:1.25,p,.94+Math.random()*.12)}
 huf(art,p,v){const h=WERTE[art].huf;if(h)this.spiel(h.n+(Math.random()*h.z|0),Math.min(h.max,h.a+v*h.b)*h.k,p,h.r)}
 dauer(n,v,p,t=1.2){if(!this.bereit)return;let s=this.sl[n];const ac=this.ac;if(!s){if(v<=0||!this.b[n])return;const q=ac.createBufferSource();q.buffer=this.b[n];q.loop=true;const g=ac.createGain();g.gain.value=0;q.connect(g);let e=g;if(p){e=ac.createPanner();e.panningModel='equalpower';e.distanceModel='inverse';e.refDistance=2.5;e.rolloffFactor=1.3;e.positionX.value=p.x;e.positionY.value=p.y;e.positionZ.value=p.z;g.connect(e)}e.connect(this.umg);q.start(0,Math.random()*q.buffer.duration);s=this.sl[n]={q,g,e}}if(p&&s.e.positionX){s.e.positionX.value=p.x;s.e.positionY.value=p.y;s.e.positionZ.value=p.z}if(s.v!==v){s.v=v;s.g.gain.setTargetAtTime(v,ac.currentTime,t)}}
 umgebung(o){this.u=o;if(!this.bereit)return;this.dauer('wind',.16+.5*o.wind);this.dauer('wald',o.nacht||o.schnee?0:.34*(1-.8*(o.regen||0)));this.dauer('regen',.62*(o.regen||0));this.dauer('nacht',o.nacht?.42:0);if(o.feuer)this.dauer('feuer',.9,o.feuer)}
 musik(n,sofort){this.wunsch=n;if(!this.bereit)return;if(this.mu?.n===n&&!sofort)return;const ac=this.ac,t=ac.currentTime;if(this.mu){const a=this.mu;a.g.gain.setTargetAtTime(0,t,n==='musik_kampf'?.25:1.1);setTimeout(()=>{try{a.q.stop()}catch{}},6000);this.mu=null}if(!n||!this.b[n])return;const q=ac.createBufferSource();q.buffer=this.b[n];q.loop=true;const g=ac.createGain();g.gain.value=0;g.gain.setTargetAtTime(n==='musik_pirsch'?.75:1,t,n==='musik_kampf'?.15:1.4);q.connect(g).connect(this.mus);q.start();this.mu={n,q,g}}
 schrittBild(){const ac=this.ac;if(!this.bereit)return;const l=ac.listener,c=this.C,e=c.matrixWorld.elements,p=c.position;if(l.positionX){l.positionX.value=p.x;l.positionY.value=p.y;l.positionZ.value=p.z;l.forwardX.value=-e[8];l.forwardY.value=-e[9];l.forwardZ.value=-e[10];l.upX.value=e[4];l.upY.value=e[5];l.upZ.value=e[6]}else{l.setPosition(p.x,p.y,p.z);l.setOrientation(-e[8],-e[9],-e[10],e[4],e[5],e[6])}
  if((this.i=(this.i||0)+1)%20===0){const d=Math.max(0,Math.abs(p.x-fluss(p.z))-9);this.dauer('wasser',.5*Math.exp(-d/16),null,.6);this.dauer('unterwasser',this.uw?.75:0,null,.12)}}
 pause(an){if(!this.ac)return;(an?this.ac.suspend():this.ac.resume()).catch?.(()=>{})}
}
