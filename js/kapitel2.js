// Kampagne, zweiter Teil (V15): fuenf Kapitel nach dem ersten Winter. 9 und 10 spielen im Tal, dann zieht der Clan um, 11 bis 13 spielen im Weiten Land.
// Der Ablauf (Schritte, Gespraeche, Szenen) steht in kapitel.js; hier stehen die Schritte selbst und die Schrittarten, die es im ersten Teil nicht gibt:
//  amter: mit mehreren Leuten reden, jeder ein Gespraech   bei: mit jemandem von den Schauplaetzen reden   person: mit einem Zugezogenen reden (Feld in st.kapitel)
//  faehrte(): eine Kette von Fundstellen   fuehre: jemand geht dem Spieler nach   zug: der Clan geht gemeinsam hin
//  Haken je Schritt: start, ende, selten(dt), schritt(dt), suche(p), ort, hoert{}, zielt() (Kennung des Zieltexts), weg()
import {WEIT,HX,drinnen,inTiefe} from './modus.js';import {neuePerson,istErwachsen} from './personen.js';import {kennen} from './familie.js';import {Heim} from './fremdleute.js';import {WERTE} from './arten.js';
import {Schauplatz,Funde,Folge,reise} from './schauplatz.js';import * as TP from './treffplan.js';import {tag} from './segen.js';import {taugt} from './jagdtrupp.js';import {V5} from './anschluss.js';
import {malerei,anWand,ladeMalerei} from './malerei.js';import {stelle} from './hoehlenbau.js';import {hoehle} from './hoehle.js';import {rudel,kante} from './robben.js';
const PI=Math.PI,hyp=Math.hypot,kl=(x,a,b)=>Math.min(b,Math.max(a,x));
// Lager am Eis (gesucht mit v15/werk/platz_eis15.mjs), Rand der Wueste und Lager an der festen Oase (platz_wueste15.mjs)
export const EIS={x:-375,z:2182},RAND={x:-2080,z:-470},OASE={x:-2766,z:-350},TEICH=[-2790,-390,27,.6];
// Die Leute des zweiten Teils. Wie bei Runi und Halvo steht der Name fest, sobald jemand von ihnen spricht
// amt_: die Zeile unter dem Namen (v14.treffen.amt)
const eis=(s,o={})=>({ton:1,leder:[.80,.78,.72],weste:[.52,.50,.45,o.bart?1:0],schmuck:s,...o}),sand=(s,o={})=>({ton:2,leder:[1.06,.84,.58],weste:[.50,.33,.18,0],schmuck:s,...o});
export const FREMD={
 nemra:{name:'Nemra',w:'f',alter:33,modell:'jaegerin',tracht:sand(['muscheln'])},
 ilvar:{name:'Ilvar',w:'m',alter:58,modell:'alter',tracht:eis(['krallen'],{bart:true})},tuvi:{name:'Tuvi',w:'f',alter:27,modell:'jaegerin',tracht:eis(['krallen'])},orrek:{name:'Orrek',w:'m',alter:20,modell:'jaeger',tracht:eis([])},
 aila:{name:'Aila',w:'f',alter:41,modell:'jaegerin',tracht:eis(['muscheln'])},nuka:{name:'Nuka',w:'f',alter:9,modell:'kind',tracht:eis([])},
 maro:{name:'Maro',w:'m',alter:61,modell:'alter',tracht:sand(['muscheln'],{bart:true})},ibba:{name:'Ibba',w:'f',alter:36,modell:'jaegerin',tracht:sand(['kranz'])},arvo:{name:'Arvo',w:'m',alter:30,modell:'jaeger',tracht:sand([])},tilu:{name:'Tilu',w:'f',alter:8,modell:'kind',tracht:sand([])}};
for(const x in FREMD)FREMD[x].amt_=x==='nemra'?'berg':/ilvar|tuvi|orrek|aila|nuka/.test(x)?'eis':'oase';
// Drei Bilder in der Tiefe: Standpunkt und Blick wie bei FUNDE in tiefenbau.js. Sie haengen dort immer, auch ohne Geschichte
const BILDER=[{k:'eis',wand:[18.5,30,.92,-.4],hoch:1.75,breite:3},{k:'kreis',wand:[37.5,2.5,-.6,.8],hoch:1.8,breite:2.6},{k:'sonne',wand:[42.5,-18.5,.7,-.7],hoch:1.6,breite:2.1}];
const GROTTE=[60.4,-10.6];// hier sitzt, wer im Berg gerufen hat
const HEIM={id:'heim',szene:1};

export function teil2(E){
 const C_=()=>E.C,k=()=>E.K(),z=()=>k().z,D=()=>E.D(),v5=()=>E.v5(),X=E.X,S=()=>E.C.S,W=()=>E.C.W,J=()=>E.C.J,nah=q=>hyp(q.x-J().p.x,q.z-J().p.z),bei=(q,r)=>nah(q)<r&&!drinnen(J().p);
 const stimmung=E.stimmung,modul=n=>V5.teile.find(x=>x.name===n);
 let F=null,fu=null,fo=null,PL=null,einzel=null,stuermt=false,rufT=0,wegT=0;
 const portal=()=>S().Orte.portal?.aussen,draussen=q=>drinnen(J().p)?null:q;

 // ---------- Faehrte ----------
 const faehrte=(id,spur,o={})=>({id,...o,start(){o.start?.();z().L=spur();z().i=0},zahl:()=>[z().i||0,(z().L||[]).length],ok:()=>!!z().L&&z().i>=z().L.length,ort:()=>draussen(z().L?.[z().i]),
  selten(){const q=z();if(!q.L)q.L=spur(),q.i=0;const d=Math.min(...q.L.map(nah));if(fu.stand!==q.L&&d<230){fu.lege(q.L);if(q.i<q.L.length)fu.spuren(q.L,Math.max(0,q.i-1))}else if(fu.stand&&d>300)fu.weg()},
  suche(p){const q=z(),a=q.L?.[q.i];if(!a||drinnen(p)||hyp(a.x-p.x,a.z-p.z)>2.7)return null;return{art:'spur',rang:19,text:X('ansehen'),tu(){const i=q.i++;C_().S.ton.spiel('fund',.5);C_().karte(X('spur.titel'),E.fuell(X('spur.'+k().n+'.'+id)[i]),6500);D().ep(6);if(i+1<q.L.length)fu.spuren(q.L.slice(i,i+2));C_().Lb.G.ziel?.();C_().sichern();if(q.i>=q.L.length){k().letzt=[a.x,a.z];E.weiter()}}}},
  weg(){fu.weg()}});
 // eine begehbare Kette von Punkten: von (x,z) aus in Richtung a, die Winkel daneben werden mitversucht
 const kette=(x,z,a0,R,wert)=>{const w=W();let b=null,bw=-1e9;for(let i=0;i<24;i++){const a=a0+(i%2?-1:1)*Math.ceil(i/2)*(a0===null?0:.12)+(a0===null?i*PI/12:0),L=[];let s=-(i>>1)*.1,vx=x,vz=z;
   for(const[j,r]of R.entries()){const q=S().platz(x+Math.sin(a+.16*Math.sin(j*2.1))*r,z+Math.cos(a+.16*Math.sin(j*2.1))*r,9),n=Math.ceil(hyp(q[0]-vx,q[1]-vz)/4);for(let m=1;m<=n;m++){const h=w.hoehe(vx+(q[0]-vx)*m/n,vz+(q[1]-vz)*m/n),g=w.hoehe(vx+(q[0]-vx)*(m-1)/n,vz+(q[1]-vz)*(m-1)/n);if(h<.15)s-=3;if(Math.abs(h-g)>3.4)s-=2}
    for(const p of w.plaetze)if(p.id!=='clan'&&hyp(p.x-q[0],p.z-q[1])<60)s-=2;L.push({x:+q[0].toFixed(1),z:+q[1].toFixed(1)});[vx,vz]=q}
   s+=wert?.(L)||0;if(s>bw){bw=s;b=L}}return b};
 // Rand des Festeises bei x; unter den Klippen der schmale Streifen davor
 const rand=x=>{const w=W(),q=kante(x);if(q!==null)return+(q-6).toFixed(1);const l=w.land.ku.linie(x);for(let z=l+14;z>l-26;z-=1.5)if(w.hoehe(x,z)>.2&&w.hoehe(x,z-2.5)<2.2)return+(z-2).toFixed(1);return null};
 const ding=(L,A)=>L.map((q,i)=>({...q,...A[i]}));

 // ---------- Jemand geht mit ----------
 const allein=x=>einzel?.x===x?einzel:einzel={x,H:null,P:null};
 function hole(x,wx,wz,yaw){const e=allein(x),d=E.datensatz(x);e.H??=new Heim(S(),'einzel_'+x,{x:wx,z:wz,wege:null,ort:n=>n,zelt:()=>'zelt1'});e.H.gruss=P=>E.gruss(P);e.H.wahl=(P,A)=>E.wahl(P,A);const da=F.von(d.id);if(da)F.weg(da);F.holT=0;const P=F.hole(d,e.H,wx,wz,yaw);if(!P)return null;P.gast='kapitel';if(P.huelle){P.huelle.sicher=1;P.huelle.nurVon=P.huelle}e.P=P;return P}
 function setze(x,wx,wz,yaw,tat='boden'){const d=E.datensatz(x);if(F.von(d.id))return;const P=hole(x,wx,wz,yaw);if(!P)return;P.stelle({ort:{x:wx-einzel.H.x,z:wz-einzel.H.z,yaw},tat});P.befehl=P.ziel}
 const fort=x=>{const P=F?.von('k_'+x);if(P&&P.heim===einzel?.H)F.weg(P);if(einzel?.x===x)einzel=null};
 const fuehre=(id,x,ziel,o)=>({id,fuehre:x,...o,ok:()=>!drinnen(J().p)&&!!fo.P&&ziel(),
  schritt(dt){if(!fo.P&&F.von('k_'+x)&&einzel?.P){fo.nimm(einzel.P);einzel.P.stumm=1}fo.schritt(dt,(a,b,y)=>{const P=hole(x,a,b,y);if(P)P.stumm=1;return P})},weg(){fo.aus()},/* nur am Ziel, nicht wenn die Geschichte ruht */ende(){o.fertig?.()}});
 // wer im Berg sass, gehoert von nun an zum Clan
 function nimmAuf(){const K=k(),v=v5(),f=FREMD.nemra;if(K.nemra&&v.leute[K.nemra]){fort('nemra');return}const P=F.von('k_nemra'),[lx,lz]=W().lager,o=P?[P.p.x-lx,P.p.z-lz]:[3,14];
  const d=neuePerson(v,{name:E.namen().nemra,w:f.w,alter:f.alter,modell:f.modell,amt:'sammeln',kraft:.55,mut:.8,seit:S().Uhr.tag});d.zu=50;kennen(v,d.id);C_().Lb.v.geredet[d.id]=1;K.nemra=d.id;fort('nemra');S().Si.dazu(d,{ort:o})}

 // ---------- Treffen ----------
 const T_=()=>tag(v5()),trefft=()=>TP.laeuft(T_(),S().Uhr.stunde),Tr=()=>C_().Tr?.test?.stand?.(),viele=()=>Math.min(4,E.stehen().length),geht=()=>E.stehen().length>=3;
 // Der Kalender rueckt so, dass das naechste Treffen in zwei Tagen beginnt; danach geht es von dort im gewohnten Takt weiter
 function termin(){const v=v5(),b=TP.bis(T_());if(b>=1&&b<=3&&!v.treffen?.aus)return;const J_=TP.JAHR;v.treffSchub=(((T_()-(TP.AB-2))%J_)+J_)%J_;TP.setzeSchub(v.treffSchub);delete v.treffen}
 const vorbei=()=>!trefft()&&TP.bis(T_())<0;
 const amTreffen=s=>({wenn:geht,ort:()=>nah(TP.ORT)>60?TP.ORT:null,...s,selten(){if(vorbei()&&!C_().Lb.rede){k().wahl[12]??='vorbei';E.springe('heim')}else if(s.verfaellt?.()&&!C_().Lb.rede)E.springe('bitte')}});

 // ---------- Die Geschichte ----------
 const LISTEN=[
  // 9 Der Riss im Rat
  [{id:'streit',amt:'aelteste'},
   {id:'hoeren',amter:['jagd','feuer','heilkunde','steinschlag']},
   faehrte('faehrte',()=>{const[lx,lz]=W().lager,L=kette(lx,lz,null,[34,78,126,176],L=>{const q=L.at(-1);return Math.abs(W().maske?.(q.x,q.z,0)||0)*2});return ding(L,[{ding:'streifen',spur:[5,.075]},{ding:'knochen',spur:[5,.075]},{ding:'fell',spur:[5,.075]},{ding:'bau'}])},{start(){const v=C_().Lb.v;v.vorrat=Math.max(Math.min(2,v.vorrat),v.vorrat-4)}}),
   {id:'dieb',ort:()=>draussen({x:k().letzt[0],z:k().letzt[1]}),ok:()=>!!z().holt,
    selten(){const q=k().letzt,d=hyp(q[0]-J().p.x,q[1]-J().p.z);if(d<230&&!fu.stand)fu.lege([{x:q[0],z:q[1],ding:'bau'}]);if(z().tot||z().h?.L?.some?.(w=>!w.tot&&!w.weg)||S().herden.some(h=>h.art==='vielfrass'&&h.kap&&h.L.some(w=>!w.tot&&!w.weg)))return;if(d<150){const h=S().herde('vielfrass',1,...S().platz(q[0]+5,q[1]+5,8));h.kap=1;h.ort?.set?.(q[0],0,q[1])}},
    suche(p){const q=k().letzt;if(hyp(q[0]-p.x,q[1]-p.z)>2.4)return null;const w=S().tiere.find(w=>w.art==='vielfrass'&&!w.tot&&!w.weg&&hyp(w.p.x-q[0],w.p.z-q[1])<16);return w?{art:'kapbau',rang:19,text:X('bauVoll')}:{art:'kapbau',rang:19,halten:1.6,text:X('bauHolen'),tu(){z().holt=1;S().ton.spiel('schaben',.7);D().gib('fleisch',3);C_().meldung(X('bauDa'),'gut',5000)}}},
    hoert:{erlegt(e){if(e.art==='vielfrass')z().tot=1}},weg(){fu.weg();for(const h of S().herden)if(h.kap)h.kap=0}},
   {id:'zeigen',amt:'aelteste',wahl:['wut','still','lachen'],tu:a=>stimmung({wut:-3,still:2,lachen:4}[a])},
   {id:'zusammen',zahl:()=>{const n=noetig();return[Math.min(n,mit()),n]},zielt:()=>mit()>=noetig()?'zusammenB':'zusammen',ok:()=>!!z().tot,hoert:{erlegt(e){if(e.w&&e.frei&&!WERTE[e.w.art]?.raub&&mit()>=noetig())z().tot=1}}},
   {...HEIM,ende:()=>stimmung(4)}],
  // 10 Die Stimmen im Berg
  [{id:'stimmen',amt:'heilkunde'},
   {id:'seil',wenn:()=>!v5().tiefe?.seil,ok:()=>!!v5().tiefe?.seil,ort:()=>draussen(portal())},
   {id:'zeichen',zahl:()=>[(z().L||[]).length,BILDER.length],ok:()=>(z().L||[]).length>=BILDER.length&&!hoehle.schau,ort:()=>draussen(portal())},
   {id:'ruf',bei:'nemra',ort:()=>draussen(portal()),schritt(dt){grotte(dt)}},
   fuehre('heraus','nemra',()=>C_().Lb.fern()<17,{ort:()=>draussen({x:W().lager[0],z:W().lager[1]}),fertig:nimmAuf}),
   // lebt ausser Nemra niemand mehr, spraeche Nemra hier ueber sich selbst: dann gleich weiter
   {id:'pflege',amt:'heilkunde',wenn:()=>D().sippe.some(d=>d.id!=='du'&&d.id!==k().nemra&&istErwachsen(d)),kosten:{kraut:4},tu:()=>D().gib('salbe',1)},
   {id:'erzaehlt',person:'nemra',ersatz:'heilkunde',wahl:['trauen','pruefen','fordern'],tu:a=>stimmung({trauen:2,pruefen:0,fordern:-2}[a])},
   HEIM,
   {id:'aufbruch',amt:'aelteste',auf:1}],
  // 11 Das Volk vom Eis
  [{id:'weg',amt:'jagd',zug:{q:EIS,h:7,r:13},ok:()=>bei(EIS,38),ort:()=>EIS},
   {id:'gruss',bei:'ilvar',ort:()=>EIS},
   {id:'kajak',start:boot,ok:()=>{const q=k().boot;return!!J().reitet?.boot&&!!q&&hyp(q[0]-J().p.x,q[1]-J().p.z)>45},ort:()=>{const q=k().boot;return q?{x:q[0],z:q[1]}:EIS},selten(){if(!k().boot)boot()}},
   {id:'robbe',start(){z().vor=v5().tran||0},ok:()=>(v5().tran||0)>=1&&(v5().tran||0)>(z().vor||0),// erst Robben, die schon da sind; sonst das naechste Rudel, das beim Naeherkommen erscheint (robben.js: ab 150 m)
    ort:()=>{const p=J().p;let b=null,m=600;for(const w of S().tiere)if(w.art==='robbe'&&!w.tot&&!w.weg&&nah(w.p)<m){m=nah(w.p);b=w.p}if(b)return b;m=1600;{const q=rudelNah();if(q)return q}for(let i=-9;i<=9;i++){const q=rudel(Math.floor(p.x/236)+i);if(q&&q.art==='robbe'&&nah(q)<m&&nah(q)>155){m=nah(q);b=q}}return b},selten(){robbenHer()}},
   // liegt das naechste Rudel gleich am Lager, erscheint es, sobald niemand hinsieht
   {id:'licht',bei:'tuvi',ort:()=>EIS,kann:()=>(v5().tran||0)>=1,tu(){v5().tran-=1;D().gib('fell',3)}},
   faehrte('scholle',()=>{const L=[];for(let x=EIS.x+75,a=null;x>=EIS.x-212;x-=9.5){const q=rand(x);if(q===null)continue;const p={x,z:q};if(!a||[-25,-95,-210].some((d,i)=>L.length===i+1&&x<=EIS.x+d+4)&&L.length<4){L.push(a=p);a.weg=[]}else a.weg.push([x,q])}return ding(L,[{ding:'schale',spur:[7,.12,.7]},{ding:'streifen',spur:[7,.12,.7]},{ding:'fell',spur:[7,.12,.7]},{ding:'knochen'}])}),
   {id:'fund',bei:'orrek',ort:()=>({x:k().letzt[0],z:k().letzt[1]}),schritt(){const[x,q]=k().letzt;if(nah({x,z:q})<120)setze('orrek',x+1.6,q-1.2,0)}},
   fuehre('tragen','orrek',()=>bei(EIS,13),{ort:()=>EIS,fertig(){fort('orrek');k().orrek=1;PL.eis.planT=0}}),
   {id:'gabe',bei:'ilvar',ort:()=>EIS,wahl:['bund','lied','lohn'],tu(a){if(a==='lohn'){D().gib('fell',6);D().gib('knochen',4)}if(a==='bund')C_().St.ansehen('kapitel')}},
   HEIM],
  // 12 Das Grosse Treffen
  [{id:'bote',amt:'aelteste',kosten:{fell:4,braten:2},start(){if(geht())termin()}},
   {id:'hin',wenn:geht,ok:()=>trefft()&&nah(TP.ORT)<34,ort:()=>TP.ORT,zielt:()=>trefft()?'hin':'warten',selten(){if(TP.bis(T_())<0&&!trefft())termin()}},
   amTreffen({id:'gesichter',zahl:()=>[(z().S||[]).length,viele()],ok:()=>(z().S||[]).length>=viele(),hoert:{gespraech(d){if(!d?.stamm||d.stamm==='clan'||d.amt_||!C_().Tr?.steht()||nah(TP.ORT)>60)return;const L=z().S??=[];if(!L.includes(d.stamm)){L.push(d.stamm);C_().Lb.G.ziel?.()}}}}),
   amTreffen({id:'spiele',zahl:()=>[Math.min(2,Tr()?.mit.length||0),2],ok:()=>(Tr()?.mit.length||0)>=2||!!Tr()?.ehre}),
   amTreffen({id:'streit',wenn:()=>geht()&&!!C_().Tr?.schlichtbar5?.(),/* nur am ersten Tag bis zum Abend; danach geht es ohne ihn weiter */verfaellt:()=>!C_().Tr?.schlichtbar5?.(),ok:()=>!!Tr()?.streit?.t}),
   amTreffen({id:'bitte',bei:'tr_gast',ort:()=>TP.ORT,wahl:['wasser','leute','allein'],tu(a){for(const s of E.stehen())C_().St.aendere('clan',s,{wasser:4,leute:6,allein:-2}[a])}}),
   HEIM],
  // 13 Der Durst
  [{id:'bach',amt:'aelteste'},
   {id:'schlauch',zielt:()=>D().hab('schlauch')>0?'schlauchB':'schlauch',ok:()=>D().hab('schlauch')>0&&(v5().schlauch||0)>=2},
   {id:'rand',amt:'jagd',zug:{q:RAND,h:7,r:0},ok:()=>bei(RAND,55),ort:()=>RAND},
   faehrte('faehrte',()=>ding(kette(RAND.x,RAND.z,Math.atan2(OASE.x-RAND.x,OASE.z-RAND.z),[70,190,320,455]),[{ding:'dung',spur:[1,.10,.9]},{ding:'schale',spur:[7,.12,.7]},{ding:'knochen',spur:[7,.12,.7]},{ding:'dung'}])),
   {id:'sturm',start(){z().t=0},ok:()=>z().t>=70,/* wer unterdessen woanders ist, etwa nach dem Laden, findet zurueck */ort:()=>{const q=k().letzt;return q&&nah({x:q[0],z:q[1]})>260?{x:q[0],z:q[1]}:null},schritt(dt){const q=z(),st=W().staub||0;if(J().p.x<-1900)q.t=(q.t||0)+dt;const t=q.t,H=modul('durst');stuermt=true;H?.setz5(H.durst5(),kl(t/14,0,1)*kl((70-t)/14,0,1)*.92);if(!q.r&&t>1){q.r=1;C_().meldung(X('sturmKommt'),'boese',6500)}},weg(){sturmAus()}},
   {id:'oase',bei:'maro',ort:()=>OASE},
   {id:'krokodil',start:kroko,ok:()=>!!z().tot,ort:()=>({x:TEICH[0],z:TEICH[1]}),selten(){if(nah({x:TEICH[0],z:TEICH[1]})<150&&!S().tiere.some(w=>w.art==='krokodil'&&!w.tot&&!w.weg&&hyp(w.p.x-TEICH[0],w.p.z-TEICH[1])<70)&&!z().tot)kroko()},hoert:{erlegt(e){if(e.art==='krokodil')z().tot=1}}},
   {...E.jagd16('wasserloch',{bei:'ibba'}),ort:()=>OASE},
   {...E.jagd16('gift',{bei:'ibba'}),ort:()=>OASE},
   {id:'teilen',bei:'maro',ort:()=>OASE,wahl:['beide','tausch','weiter'],tu(a){if(a==='tausch'){D().gib('stein',8);D().gib('fell',-Math.min(3,D().hab('fell')))}stimmung({beide:5,tausch:2,weiter:-3}[a])}},
   HEIM]];
 const mit=()=>S().Si.L.filter(P=>P.folge&&!P.d.tot).length,noetig=()=>Math.min(2,S().Si.L.filter(P=>taugt(P.d,v5())).length);
 function sturmAus(){stuermt=false;const H=modul('durst');H?.setz5(H.durst5(),null)}
 // das Rudel vor dem Eislager; robben.js stellt es sonst nur hin, wenn man von weiter weg kommt
 const rudelNah=()=>{for(let i=-9;i<=9;i++){const q=rudel(Math.floor(EIS.x/236)+i);if(q&&q.art==='robbe'&&hyp(q.x-EIS.x,q.z-EIS.z)<230&&nah(q)<500)return q}return null};
 const robbenHer=immer=>{const q=rudelNah();if(!q||S().tiere.some(w=>w.art==='robbe'&&!w.tot&&!w.weg&&nah(w.p)<400))return;const dx=q.x-J().p.x,dz=q.z-J().p.z,d=hyp(dx,dz);if(immer||d>45&&(d>150||-(dx*Math.sin(J().yaw)+dz*Math.cos(J().yaw))/d<.3))modul('robben')?.hole5(q)};
 function kroko(){modul('krokodile')?.setze5(TEICH,1)}
 // Das geliehene Kajak liegt am Wasser vor dem Lager
 function boot(){const w=W();let q=null;for(let dx=0;!q&&dx<160;dx+=8)for(const s of[1,-1]){const x=EIS.x+dx*s;for(let y=EIS.z+16;y<EIS.z+150;y+=1.5)if(w.hoehe(x,y)<-.35&&w.hoehe(x,y+5)<-.6){q=[x,y+1];break}if(q)break}
  if(!q)return;const B=w.boot;if(!v5().boot?.L?.some(b=>b.art==='kajak'&&hyp(b.p[0]-q[0],b.p[1]-q[1])<60))modul('boot')?.neu5('kajak',q[0],q[1],0);k().boot=q}

 // ---------- Unter der Erde ----------
 function grotte(dt){const O=S().Orte;if(!O.unten||!O.tiefe)return;const R=O.tiefe,x=R.mx+GROTTE[0],q=R.mz+GROTTE[1];const L=modul('tiefe')?.stand().lampen;setze('nemra',x,q,-1.3);const P=F.von('k_nemra');
  if((rufT-=dt)<0){rufT=5+Math.random()*5;if(P&&!P.redend&&hyp(J().p.x-x,J().p.z-q)>5)S().ton.spiel('gemurmel',.9,P.p,1.12)}}
 function*maleBilder(R){const O=S().Orte;let da=false;ladeMalerei().then(()=>da=true,()=>da=true);while(!da&&!O.eilig)yield'warte';
  for(const b of BILDER){const w=stelle(R,b.wand,b.wand.slice(2),b.hoch,b.breite*.9);yield;if(!w){console.warn('Bild ohne Wand',b.k);continue}b.p=w.p.clone();b.n=w.n.clone();b.fern=2.4+b.breite*.9;R.G.add(anWand(malerei(b.k,{breite:b.breite,kraft:.96,satt:.55,grund:.4}),w.p,w.n,{treffer:w.treffer}));yield}}
 const _b=p=>{const O=S().Orte;if(!O.unten||hoehle.schau||!modul('tiefe')?.fertig)return null;const e=J().auge(),vx=-Math.sin(J().yaw)*Math.cos(J().pit),vy=Math.sin(J().pit),vz=-Math.cos(J().yaw)*Math.cos(J().pit);
  for(const b of BILDER){if(!b.p)continue;const dx=b.p.x-e.x,dy=b.p.y-e.y,dz=b.p.z-e.z,d=hyp(dx,dy,dz);if(d>b.fern||(dx*vx+dy*vy+dz*vz)/d<.84||!S().fackel)continue;return b}return null};
 function siehBild(b){const s=E.jetzt(),L=k()?.teil===2&&k().n===10&&s?.id==='zeichen'?z().L??=[]:null,neu=L&&!L.includes(b.k);if(neu){L.push(b.k);S().ton.spiel('fund',.4);D().ep(12)}
  const[titel,text]=X('bild.'+b.k);hoehle.zeigText(b,titel,E.fuell(text),L?L.length+'/'+BILDER.length:'');if(neu){C_().Lb.G.ziel?.();C_().sichern()}}

 // ---------- Schauplaetze ----------
 // einer wacht nachts am Feuer, und wer gerade gefragt ist, bleibt auf
 const leute=(...L)=>L.map(([x,ort,tat,o],i)=>({get d(){return E.datensatz(x)},tag:[ort,tat],wach:()=>!i||E.jetzt()?.bei===x,...o}));
 const zelte=[[2.05,7.7,1.9,2.3],[3.14,8.2,2.2,2.6],[-2.05,7.7,1.8,2.2]];
 function plaetze(){PL={eis:new Schauplatz(E.C,F,{id:'eis',...EIS,tor:Math.atan2(-EIS.x,-EIS.z),saat:71,zelte,farbe:[.94,.92,.88],gestell:1,leute:leute(['ilvar','fell0','boden'],['tuvi','naeh','naeh'],['aila','werk','schnitz'],['nuka','rund3','steh'],['orrek','fell2','boden',{da:()=>!!k()?.orrek}])}),
   oase:new Schauplatz(E.C,F,{id:'oase',...OASE,tor:Math.atan2(-OASE.x,-OASE.z),saat:83,zelte,farbe:[1.10,.90,.66],gestell:1,leute:leute(['maro','fell0','boden'],['ibba','naeh','naeh'],['arvo','werk','schnitz'],['tilu','rund2','steh'])})};
  for(const x in PL){PL[x].gruss=P=>E.gruss(P)??E.gerede(x,P);PL[x].wahl=(P,A)=>{E.wahl(P,A);C_().J16?.biete(P,A);if(C_().Lb.fern()>300&&!A.some(o=>o.kap))A.push({t:`${X('nachHause')} <small>${E.C.t('v14.treffen.dauer',7)}</small>`,f:()=>zieh(null)})}}}
 const offen=x=>WEIT&&k()?.teil===2&&!k().aus&&k().n>={eis:11,oase:13}[x]&&!(S().mit>0)&&!S().gast;
 // gemeinsamer Zug: q null heisst heim
 function zieh(q){const c=C_(),[lx,lz]=W().lager,p=q&&Object.values(PL||{}).find(p=>p.x===q.q.x&&p.z===q.q.z),a=q?Math.atan2(-q.q.x,-q.q.z):0,[x,y]=q?q.r?[q.q.x+Math.sin(a)*q.r,q.q.z+Math.cos(a)*q.r]:S().platz(q.q.x,q.q.z,10):[lx,lz+11];
  return reise(c,x,y,q?a:0,q?.h||7,async()=>{if(p){await p.fertig();p.sofort();if(p===PL.eis&&k().n===11)robbenHer(true)}})}

 return{LISTEN,FREMD,EIS,RAND,OASE,BILDER,GROTTE,zieh,nimmAuf,termin,boot,siehBild,get PL(){return PL},get fu(){return fu},get fo(){return fo},hole,setze,
  bereit(leute_){F=leute_;fu=new Funde(E.C);fo=new Folge(E.C);if(WEIT)plaetze();S().Orte?.einrichtenT.push(maleBilder)},
  auf(){TP.setzeSchub(v5().treffSchub||0);rufT=0},
  leere(){for(const x in PL||{})PL[x].raeume();fu?.weg();fo?.aus();einzel=null;sturmAus()},
  schritt(dt){for(const x in PL||{}){if(offen(x))PL[x].schritt(dt);else if(PL[x].L||PL[x].bau)PL[x].raeume()}const s=E.jetzt();if(stuermt&&s?.id!=='sturm')/* etwa wenn jemand beitritt und die Geschichte ruht */sturmAus();s?.schritt?.(dt)},
  selten(){TP.setzeSchub(v5().treffSchub||0);E.jetzt()?.selten?.()},
  suche(p){const s=E.jetzt()?.suche?.(p);if(s)return s;const b=_b(p);return b?{art:'bild',rang:18,text:C_().t('v14.tiefe.ansehen'),tu:()=>siehBild(b)}:null},
  // Punkte im zweiten Teil: warme Antworten gegen kalte, daraus der Schluss
  ausgang(){const w=k().wahl,n=[w[9]==='lachen'||w[9]==='still',w[10]==='trauen',w[11]==='bund'||w[11]==='lied',w[12]==='leute'||w[12]==='wasser',w[13]==='beide'].filter(Boolean).length;return n>=4?'feuer':n>=2?'weg':'mauer'}}}
