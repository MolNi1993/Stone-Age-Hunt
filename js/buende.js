// Buendnisse im Weiten Land: hoechstens vier Staemme schliessen sich zusammen, ziehen gemeinsam los, helfen einander und gehen wieder auseinander. Reine Rechnung, laeuft auch in node.
// Stand in v5.buende: [{id,kopf:Stamm,mit:[Staemme, auch 'clan'],seit:Tag,da:{stamm:Tag}}], dazu v5.einladung {von,bis} und v5.hilferuf {zug,von,gegen,um}.
// Haengt an St.buende und ist im Tal null: dort gelten die Buendnisse zu zweit aus staemme.js
import {wuerfel} from './personen.js';import {TAFEL,ALT} from './stammtafel.js';import * as R from './rang.js';
import {TAL,STAEMME,PARTEIEN} from './staemme.js';// nur in Funktionen benutzt, die beiden Dateien kennen einander

export const BUND={
 max:4,ab:5,lust:.34,// Mitglieder; ab diesem Tag; Lust je Tag, mal offen aus der Stammtafel
 auf:30,mitFeind:8,feind:-35,// Beziehung, ab der man sich findet, allein oder gegen einen gemeinsamen Feind; wer als solcher zaehlt
 eng:63,uebrige:34,duldet:-14,// Beziehung nach dem Schwur, zum Partner und zu den uebrigen; schlechter darf es mit keinem stehen
 halt:14,verrat:.03,not:.12,lang:16,zank:.1,frist:5,ruhe:7,bruch:-26,bruchClan:-18,// Bruch: Schnitt darunter, Untreue, Hunger, ohne Feind nach so vielen Tagen; frueheste Tage; Pause danach; was es kostet
 wandel:16,bleibt:.985,wandelClan:.3,verbunden:1.1,// alte Freundschaften und Fehden wandern: Schritt je Tag, was davon bleibt, beim Clan weniger, im Bund waechst sie
 vorfall:.5,vorfallN:[7,20],// Aussicht je Tag auf ein Fest oder einen Streit zwischen zweien, und wie viel das ausmacht
 freund:.5,schwur:2.6,// Feind meines Feindes je Tag; was den Bund gegen die alte Fehde zusammenhaelt
 einladung:36,einladungAb:7,einladungLust:.4,einladungTage:3,einladungPause:5,aelteste:42,
 nah:2300,rufPause:4,hilft:.75,mitzug:.6,mitleid:-5,mitgefangen:-3,dank:11,allein:-9,wacht:14};
const paar=(a,b)=>a<b?a+'|'+b:b+'|'+a,kl=(x,a,b)=>Math.max(a,Math.min(b,x));

export class Buende{
 constructor(St){this.St=St;
  const v=St.v5,da=new Set,alt=!Array.isArray(v.buende);v.buende=(Array.isArray(v.buende)?v.buende:[]).filter(b=>b&&Array.isArray(b.mit)).map(b=>({...b,mit:b.mit.filter(s=>PARTEIEN.includes(s)&&!da.has(s)&&da.add(s)),da:b.da||{}})).filter(b=>b.mit.length>1);
  const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);for(const b of v.buende)if(!b.mit.includes(b.kopf))b.kopf=b.mit[0];
  if(!obj(v.einladung)||!STAEMME.includes(v.einladung.von))v.einladung=null;
  if(!obj(v.hilferuf)||!STAEMME.includes(v.hilferuf.von)||!PARTEIEN.includes(v.hilferuf.gegen))v.hilferuf=null;
  if(!obj(v.wandel))v.wandel={};if(!obj(v.entdeckt))v.entdeckt={};
  // Ein Stand aus der Zeit vor den Buendnissen: Wer dem Clan verbunden war, bleibt es
  if(alt&&v.bez){const L=ALT.filter(s=>St.steht(s)&&St.bez('clan',s)>=TAL.bund).sort((a,b)=>St.bez('clan',b)-St.bez('clan',a)).slice(0,BUND.max-1),t=St.tag;
   if(L.length)v.buende.push({id:'b'+v.nr++,kopf:'clan',mit:['clan',...L],seit:t,da:Object.fromEntries(['clan',...L].map(s=>[s,t]))})}}
 get v(){return this.St.v5}
 get L(){return this.v.buende}
 von(s){return this.L.find(b=>b.mit.includes(s))||null}
 mit(s){return this.von(s)?.mit.filter(x=>x!==s&&this.St.steht(x))||[]}
 // Wem ist man schon begegnet? Die drei aus dem Tal kennt jeder
 kennt(s){return ALT.includes(s)||!!this.v.entdeckt?.[s]||!!this.v.sitze?.[s]}
 entdecke(s){if(this.kennt(s))return false;(this.v.entdeckt??={})[s]=this.St.tag;return true}
 eins(a,b){return a!==b&&!!this.von(a)?.mit.includes(b)}
 // Stehen zwei Buende gegeneinander?
 gegner(a,b){const A=this.von(a),B=this.von(b);return!!A&&!!B&&A!==B&&A.mit.some(x=>B.mit.some(y=>this.St.bez(x,y)<TAL.krieg))}
 feinde(a,b){return PARTEIEN.filter(c=>c!==a&&c!==b&&this.St.steht(c)&&this.St.bez(a,c)<=BUND.feind&&this.St.bez(b,c)<=BUND.feind).length}

 // ---------- Schliessen und Brechen ----------
 // Warum a und b nicht zusammenkommen: null, 'schon', 'anderer' (beide sind gebunden), 'voll', 'mitglied' (einer dort will nicht)
 grund(a,b){const A=this.von(a),B=this.von(b),X=A||B;if(A&&A===B)return'schon';if(A&&B)return'anderer';if(!X)return null;
  if(X.mit.length>=BUND.max)return'voll';const neu=A?b:a,wen=A?a:b;return X.mit.some(m=>m!==wen&&this.St.bez(neu,m)<BUND.duldet)?'mitglied':null}
 schliesse(a,b){if(this.grund(a,b))return null;const{St,v}=this,A=this.von(a),neu=A||this.von(b);let X=neu;
  if(X){const s=A?b:a;X.mit.push(s);X.da[s]=St.tag}
  else{const stark=s=>St.mensch(s)?99:St.erwachsene(s).length;X={id:St.kennung('b'),kopf:stark(a)>=stark(b)?a:b,mit:[a,b],seit:St.tag,da:{[a]:St.tag,[b]:St.tag}};this.L.push(X)}
  St.still=true;for(const x of X.mit)for(const y of X.mit)if(x<y)St.setze(x,y,Math.max(St.bez(x,y),x===a&&y===b||x===b&&y===a?BUND.eng:BUND.uebrige));St.still=false;
  // Wer schon gegeneinander unterwegs ist, kehrt um
  for(const z of[...v.zuege])if(!z.hilfe&&(z.zu==='hin'||z.zu==='sammeln')&&X.mit.includes(z.von)&&X.mit.includes(z.ziel))St.kehrt(z);
  if(X.mit.includes('clan')){v.einladung=null;for(const s of X.mit)if(s!=='clan')this.entdecke(s)}
  St.ruf('buendnis',X,neu?1:0);return X}
 geht(s,wie='zank'){const{St,v}=this,b=this.von(s);if(!b)return false;
  b.mit=b.mit.filter(x=>x!==s);delete b.da[s];if(s!=='clan'&&v.staemme[s])v.staemme[s].bundPause=St.tag+BUND.ruhe;
  St.still=true;if(St.steht(s))for(const m of b.mit)St.aendere(s,m,m==='clan'||s==='clan'?BUND.bruchClan:BUND.bruch);St.still=false;
  const clan=s==='clan'||b.mit.includes('clan');
  if(b.mit.length<2){this.L.splice(this.L.indexOf(b),1);if(St.steht(s))St.melde('bd.aus',['s:'+s,'s:'+b.mit[0]],clan?'wichtig':'bez')}
  else{if(b.kopf===s)b.kopf=b.mit.includes('clan')?'clan':[...b.mit].sort((x,y)=>St.erwachsene(y).length-St.erwachsene(x).length)[0];if(St.steht(s))St.melde('bd.geht.'+wie,['s:'+s,'s:'+b.kopf],clan?'wichtig':'bez')}
  if(v.hilferuf&&!this.eins('clan',v.hilferuf.von))v.hilferuf=null;
  St.ruf('bundbruch',s,b);return true}

 // ---------- Jeden Morgen ----------
 morgen(){const{St,v}=this;
  if(St.welt)for(const b of[...this.L])for(const s of[...b.mit])if(!St.steht(s))this.geht(s);
  if(v.hilferuf&&!v.zuege.some(z=>z.id===v.hilferuf.zug))v.hilferuf=null;
  if(v.geeint)return;
  if(St.welt){this.treibe();this.brich();this.knuepfe()}this.lade()}
 // Der Feind meines Feindes ist mein Freund, der Freund meines Feindes nicht
 treibe(){const{St,v}=this,L=PARTEIEN.filter(s=>St.steht(s)&&!St.ruht(s)),n=L.length,M=L.map(a=>L.map(b=>St.bez(a,b)));
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const p=paar(L[i],L[j]);v.wandel[p]=+kl((v.wandel[p]||0)*BUND.bleibt+(wuerfel(v)-.5)*BUND.wandel*(St.mensch(L[i])||St.mensch(L[j])?BUND.wandelClan:1)+(this.eins(L[i],L[j])?BUND.verbunden:0),-60,60).toFixed(1)}
  const los=wuerfel(v),a=wuerfel(v),b=wuerfel(v),gut=wuerfel(v),viel=wuerfel(v),F=L.filter(s=>!St.mensch(s));
  if(los<BUND.vorfall&&F.length>1){const x=F[Math.floor(a*F.length)],R=F.filter(s=>s!==x),y=R[Math.floor(b*R.length)],[u,o]=BUND.vorfallN;St.aendere(x,y,(gut<(this.eins(x,y)?.7:.55)?1:-1)*(u+(o-u)*viel))}
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){let z=0;
   for(let c=0;c<n;c++){if(c===i||c===j)continue;const x=M[i][c],y=M[j][c];if(x<TAL.feind&&y<TAL.feind)z++;else if(x>TAL.frieden&&y<TAL.feind||y>TAL.frieden&&x<TAL.feind)z--}
   z=kl(z,-3,3)*BUND.freund*(St.mensch(L[i])||St.mensch(L[j])?.4:1);
   if(this.eins(L[i],L[j]))z=Math.max(z,0)+(M[i][j]<BUND.eng?BUND.schwur:0);else if(this.gegner(L[i],L[j]))z-=.6;
   if(Math.abs(z)>.05)St.aendere(L[i],L[j],z)}}
 brich(){const{St,v}=this;for(const b of[...this.L]){
  for(const s of b.mit){const los=wuerfel(v);if(St.mensch(s))continue;const T=TAFEL[s],rest=b.mit.filter(x=>x!==s),schnitt=rest.reduce((n,m)=>n+St.bez(s,m),0)/rest.length,alt=St.tag-(b.da[s]??b.seit),hunger=v.staemme[s].hunger>=2;
   const zank=schnitt<BUND.halt,p=zank?.5:alt<BUND.frist?0:(1-T.treu)*(BUND.verrat+(hunger?BUND.not:0)+(alt>BUND.lang&&!rest.some(m=>this.feinde(s,m))?BUND.zank:0));
   if(los<p){this.geht(s,zank?'zank':hunger?'not':T.treu<.5?'verrat':'zank');break}}}}
 knuepfe(){const{St,v}=this;if(St.seit()<BUND.ab)return;
  for(const[,s]of STAEMME.map(s=>[wuerfel(v),s]).sort((a,b)=>a[0]-b[0])){const los=wuerfel(v),S=v.staemme[s];
   if(!St.steht(s)||St.mensch(s)||this.von(s)||(S.bundPause||0)>St.tag||los>=BUND.lust*TAFEL[s].offen)continue;let best=null,w=-1e9;
   for(const z of STAEMME){if(z===s||!St.steht(z)||St.mensch(z)||this.grund(s,z)||(v.staemme[z].bundPause||0)>St.tag)continue;const B=this.von(z);if(B?.mit.some(m=>St.mensch(m)))continue;/* in unseren Bund kommt niemand ungefragt */
    const n=St.bez(s,z),g=this.feinde(s,z);if(n<(g?BUND.mitFeind:BUND.auf))continue;const x=n+14*Math.min(g,2)-St.weg(s,z).laenge/120;if(x>w){w=x;best=z}}
   if(!best)continue;const alt=this.von(best),X=this.schliesse(s,best);if(X)St.melde(alt?'bd.dazu':'bd.neu',['s:'+s,'s:'+(alt?X.kopf:best)],'bez')}}

 // ---------- Der eigene Clan ----------
 lade(){const{St,v}=this,los=wuerfel(v),wahl=wuerfel(v),E=v.einladung;
  if(E){
   if(!St.steht(E.von)||this.grund('clan',E.von))v.einladung=null;
   else if(St.tag>E.bis){v.einladung=null;St.aendere('clan',E.von,-4)}
   return}
  if(St.seit()<BUND.einladungAb||St.tag<(v.einladungAb||0)||los>=BUND.einladungLust)return;
  const L=STAEMME.filter(s=>St.steht(s)&&!St.mensch(s)&&St.bez('clan',s)>=BUND.einladung&&(v.staemme[s].bundPause||0)<=St.tag&&!this.grund('clan',s));if(!L.length)return;
  // Wer noch nichts zu sagen hat, dem nehmen die Aeltesten die Antwort ab
  const s=L[Math.floor(wahl*L.length)];v.einladung={von:s,bis:St.tag+BUND.einladungTage};v.einladungAb=St.tag+BUND.einladungPause;this.entdecke(s);
  if(!R.darf(v,'buendnis')){if(St.bez('clan',s)>=BUND.aelteste)this.nimmAn(true);v.einladung=null;return}
  St.melde('bd.laedt',['s:'+s],'wichtig');St.ruf('einladung',s)}
 nimmAn(aelteste=false){const{St,v}=this,E=v.einladung;if(!E||!aelteste&&!R.darf(v,'buendnis'))return false;const X=this.schliesse('clan',E.von);v.einladung=null;if(!X)return false;
  St.melde(aelteste?'bd.aelteste':'bd.wir',['s:'+E.von],'gut');const S=v.staemme[E.von];if(!S.bundTag){S.bundTag=St.tag;St.ansehen('buendnis')}return true}
 lehnAb(){const E=this.v.einladung;if(!E)return false;this.v.einladung=null;this.St.aendere('clan',E.von,-4);return true}
 darfGehen(){return R.darf(this.v,'buendnis')&&!!this.von('clan')}
 verlasse(){return this.darfGehen()&&this.geht('clan')}

 // ---------- Krieg ----------
 // Lust auf einen Ueberfall: Verbuendete nie, weite Wege selten, starke Buende schrecken ab
 lust(p,s,z){if(this.eins(s,z))return 0;const l=this.St.weg(s,z).laenge,n=this.mit(z).length;return p*Math.min(1,(1000/l)**(this.St.mensch(z)?.75:1.7))*(1-.13*n)*(this.gegner(s,z)?1.35:1)}
 // wer mitzieht: hoechstens zwei, je einer aus einem nahen verbuendeten Lager
 mitzug(z){const{St,v}=this,o=[];for(const m of this.mit(z.von)){const los=wuerfel(v);if(o.length>1||St.mensch(m)||m===z.ziel||los>=BUND.mitzug||St.bez(m,z.ziel)>TAL.frieden||St.weg(m,z.von).laenge>BUND.nah)continue;const K=St.kaempfer(m,TAL.leben);if(K.length>3)o.push(K[1].id)}return o}
 // Ein Zug bricht auf: Gilt er einem von uns Verbuendeten, ruft der um Hilfe
 bricht(z){const{St,v}=this;if(z.hilfe||z.ziel==='clan'||z.von==='clan'||!this.eins('clan',z.ziel)||v.hilferuf||St.tag<(v.hilferufAb||0))return;v.hilferufAb=St.tag+BUND.rufPause;
  v.hilferuf={zug:z.id,von:z.ziel,gegen:z.von,um:z.ab+z.strecke/TAL.tempo};St.melde('bd.hilfe',['s:'+z.ziel,'s:'+z.von],'wichtig');St.ruf('hilferuf',v.hilferuf)}
 // wer dem Angegriffenen beisteht, wenn der Zug ankommt
 beistand(z){const{St,v}=this,o=[];for(const m of this.mit(z.ziel)){const los=wuerfel(v);if(St.mensch(m)||m===z.von||o.length>1||los>=BUND.hilft||St.weg(m,z.ziel).laenge>BUND.nah)continue;const K=St.kaempfer(m,TAL.leben);if(K.length>2)o.push(K[1].id)}
  for(const h of v.zuege)if(h.hilfe&&h.ziel===z.ziel&&(h.zu==='wacht'||h.zu==='hin'&&h.ab+h.strecke/TAL.tempo-St.jetzt<1))o.push(...h.leute);return o}
 // Verbuendete, die zum Horn oder auf einen eigenen Zug kommen: die drei naechsten
 helfer(ohne){const{St}=this;return this.mit('clan').filter(s=>s!==ohne&&!St.ruht(s)&&St.weg('clan',s).laenge<BUND.nah).sort((a,b)=>St.weg('clan',a).laenge-St.weg('clan',b).laenge).slice(0,3)}
 // Auf wessen Seite steht der Spieler (oder ein anderer Clan c) in einem Kampf unter Fremden?
 seite(k,c='clan'){const a=this.eins(c,k.a),b=this.eins(c,k.b);return a===b?null:a?'a':'b'}
 folgen(k,e){const{St,v}=this,W=St.welt;St.still=true;
  if(W)for(const m of this.mit(k.b))if(m!==k.a)St.aendere(m,k.a,BUND.mitleid);
  if(W)for(const m of this.mit(k.a))if(m!==k.b)St.aendere(m,k.b,BUND.mitgefangen);St.still=false;
  const H=v.hilferuf,wir=['a','b'].find(s=>this.eins('clan',k[s])),half=wir&&(e.spieler===wir||k.halfen||k.halfer?.includes('clan'));
  if(half){St.aendere('clan',k[wir],BUND.dank);St.melde('bd.dank',['s:'+k[wir]],'gut');St.ansehen('kampf')}
  if(H&&H.zug===k.zug){v.hilferuf=null;if(!half){St.aendere('clan',H.von,BUND.allein);St.melde('bd.allein',['s:'+H.von],'wichtig')}}
  if(W)for(const h of v.zuege)if(h.hilfe&&h.ziel===k.b&&(h.zu==='wacht'||h.zu==='kampf'))St.kehrt(h,h.strecke)}
 // Kaempfer zu einem Verbuendeten schicken. null: es geht
 hilfeGrund(ids=[]){const{St,v}=this,H=v.hilferuf,K=new Set(St.kaempfer('clan',50).map(d=>d.id));if(!H||!St.steht(H.von))return'vorbei';if(!R.darf(v,'zug'))return'rang';if(v.zuege.some(z=>z.von==='clan'))return'schon';
  if(ids.length>R.zugGroesse(v))return'zahl';if(!ids.every(id=>K.has(id)))return'kann';return ids.every(id=>v.leute[id].zu>=TAL.willig)?null:'will'}
 // Kommen sie noch rechtzeitig an?
 rechtzeitig(){const{St,v}=this,H=v.hilferuf;return!!H&&St.jetzt+St.weg('clan',H.von).laenge/TAL.tempo<H.um+.5}
 schicke(ids){if(!ids.length||this.hilfeGrund(ids))return null;const{St,v}=this,z={id:St.kennung('z'),von:'clan',ziel:v.hilferuf.von,hilfe:1,zu:'hin',ab:St.jetzt,leute:[...ids],strecke:St.weg('clan',v.hilferuf.von).laenge,beute:0};v.zuege.push(z);St.ruf('zug',z);return z}
}
