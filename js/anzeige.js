// Anzeige: die eine Stelle, an der steht, was auf dem Bild wem weicht. Klein geht vor:
//  1 Gefahr mit Frist   Ueberfall, Liegende mit Sekunden, Band am fremden Lager: immer zu sehen, auf dunkler Platte
//  2 was zu tun ist     Handlung #tu, Fallentafel, Knopf der Szene
//  3 Leben, Atem, Waffen, Fadenkreuz
//  4 Kompass            dort zuletzt und zuoberst die Gefahr
//  5 Mitkaempfer        Liegende zuerst, dann die Schwaechsten, der Rest als +n
//  6 Ziele              Gefahr, dann Erledigtes, dann Laufendes; der Rest als +n [Tab]. Im Kampf nur die Gefahr
//  7 Meldungen          Warnungen bleiben laenger als anderes
//  8 Hinweis            wartet auf 1, Tafeln, Szenen, Gespraeche und die Karte. Kommt Gefahr, geht er und kommt danach wieder.
//                       Nur was eilt (Rufen, Retten), darf in den Kampf
//  9 grosse Karte       wartet, bis keine Gefahr mehr da ist und niemand eine Falle aussucht
// Wie viel wovon Platz hat, steht in PLATZ. Wer wo steht und wer sich fuer wen verbirgt, steht in css/ordnung.css; body[data-lage] sagt ihr, was los ist.
import {schrift} from './zeichen.js';import {satz} from './sprache.js';
const $=s=>document.querySelector(s),da=s=>{const e=$(s);return!!e&&!e.hidden};
// Handy, auch hochkant und mit Maus oder Gamepad
export const klein=()=>innerHeight<=500||innerWidth<=600;
const PLATZ={ziele:[3,3],gefahr:[3,2],streiter:[5,4],meldungen:[3,2]};// [grosses Bild, kleines Bild]
export const platz=was=>PLATZ[was][klein()?1:0];

let G=null,lage={},text='',liegtT=0;
// g: {st,Lb,jagd,zustand,ziel()} aus spiel.js
export const binde=g=>{G=g};
export const istLage=was=>!!lage[was];
// alle Zeitschritte der Anzeige; gefahr 0 bis 1 aus V5, tier: ein Tier greift an
export function ordne(gefahr,tier){
 const v5=G.st.v5,frei=!!G.jagd?.d.frei,war=lage;
 lage={kampf:frei&&(gefahr>=.5||!!v5.alarm),frist:frei&&da('.fr-band'),liegt:war.liegt,tier:frei&&!!tier,tot:G.zustand==='tot',
  tafel:da('.fa-tafel')||da('#bl-tafel')||da('.ho-schau'),szene:document.body.classList.contains('bl-szene'),rede:!!G.Lb?.rede,karte:$('#karte1').className==='an'};
 if(--liegtT<0){
  liegtT=5;lage.liegt=frei&&!!G.Lb.liegt();
  // auf dem Handy steht ein eiliger Hinweis unter den Zeilen der Gefahr
  document.body.style.setProperty('--gefahr',$('#ziel').offsetHeight+'px')}
 const x=Object.keys(lage).filter(k=>lage[k]).join(' ');
 if(x!==text){text=document.body.dataset.lage=x;if(lage.kampf!==war.kampf||lage.liegt!==war.liegt)G.ziel()}
 if(hier&&!darf(hier))tippWeg(lage.tafel&&!droht()?1000:4000);
 if(droht()||da('.fa-tafel')){if(lage.karte)karteWeg()}else if(karten.length&&!lage.karte&&!lage.szene){
  // was warten kann (ruhig), kommt nach allen anderen und nicht, solange jemand am Boden liegt
  const i=karten.findIndex(k=>k.art!=='ruhig');if(i>=0||!lage.liegt)zeigKarte(karten.splice(Math.max(0,i),1)[0])}}
// neues Tal, Menue: nichts von vorher bleibt stehen
export function leere(){lage={};streiter=null;text=document.body.dataset.lage='';liegtT=0;karten=[];tippAus();$('#karte1').className='';$('#meldung').innerHTML=''}
const droht=()=>lage.kampf||lage.frist||lage.tot;

// ---------- 7 Meldungen ----------
// Meldungen aus der Zeit, in der das Bild schwarz ist (Schlaf, Ohnmacht), kommen danach, eine nach der anderen
let dunkel=[];
export function melde(x,art='',ms=3400){
 if($('#schwarz').classList.contains('an')){dunkel.push([x,art,ms]);return}
 const m=$('#meldung'),d=document.createElement('div');d.className='m '+art;d.innerHTML=x;m.append(d);
 while(m.children.length>platz('meldungen'))([...m.children].slice(0,-1).find(e=>!e.classList.contains('boese'))||m.firstChild).remove();
 setTimeout(()=>d.classList.add('weg'),ms);setTimeout(()=>d.remove(),ms+700)}
export const schwarz=(an,t=450)=>new Promise(r=>{const e=$('#schwarz');e.style.transitionDuration=t+'ms';e.classList.toggle('an',an);if(!an){dunkel.forEach((m,i)=>setTimeout(()=>melde(...m),(t>600?t*.6:0)+i*900));dunkel=[]}setTimeout(r,t+30)});

// ---------- 8 Hinweise ----------
// Hinweise der Teile von V5, jeder kommt einmal je Spielstand, sobald nichts Wichtigeres da ist
let hinweise=[],hier=null,tippZ=0;
const darf=h=>!lage.frist&&!lage.tafel&&!lage.szene&&!lage.rede&&!lage.tot&&!lage.karte&&(!!h?.eilt||!lage.kampf&&!lage.liegt&&!lage.tier);
export const tippFrei=()=>darf();
export const tipp=(k,x,o={})=>{const T=G.st.v5.tipps??={};if(T[k])return false;T[k]=1;hinweise.push({k,x,...o});return true};
// Naechster Hinweis: hat er sich erledigt (gilt), kommt er beim naechsten Anlass wieder
export function nimmHinweis(){hinweise=hinweise.filter(h=>!h.gilt||h.gilt()||(h.k&&delete G.st.v5.tipps[h.k],false));let i=hinweise.findIndex(h=>h.eilt&&darf(h));/* Eiliges zuerst */if(i<0)i=hinweise.findIndex(darf);return i<0?null:hinweise.splice(i,1)[0]}
// auf kleinen Bildschirmen steht der Hinweis oben: --tipp haelt die Meldungen darunter
// draengt: der bisherige war vielleicht noch nicht gelesen und kommt danach noch einmal
export function zeigTipp(h,ms,draengt){
 if(draengt&&hier)tippWeg(4000);
 const e=$('#tipp');hier=h;h.seit=performance.now();e.innerHTML=satz(h.x);e.classList.add('an');document.body.style.setProperty('--tipp',e.offsetHeight+'px');clearTimeout(tippZ);tippZ=setTimeout(tippAus,ms)}
export function tippAus(){hier=null;$('#tipp').classList.remove('an');document.body.style.removeProperty('--tipp')}
// Wer weniger als ms zu lesen war, kommt noch einmal, hoechstens zweimal
function tippWeg(ms){const h=hier;tippAus();if(performance.now()-h.seit<ms&&(h.noch=(h.noch||0)+1)<3)hinweise.unshift(h)}
export const tippNeu=()=>{if(hier)$('#tipp').innerHTML=satz(hier.x)};

// ---------- 9 Grosse Karte ----------
let karten=[],karteZ=0,oben=null;
// art: von einer Art wartet nur die neueste, sonst kaeme nach Tag 8 noch die Karte von Tag 7
export function karte(titel,text,ms=4200,art=''){
 const k={titel,text,ms,art};if(art)karten=karten.filter(x=>x.art!==art);
 // Gefahr geht vor, und eine eben erst gezeigte Karte wird nicht gleich ueberschrieben
 if(droht()||da('.fa-tafel')||$('#karte1').className==='an'&&(art==='ruhig'||performance.now()-oben.seit<1800)||art==='ruhig'&&lage.liegt){karten.push(k);if(karten.length>3)karten.shift();return}
 zeigKarte(k)}
function zeigKarte(k){const e=$('#karte1');oben=k;k.seit=performance.now();e.innerHTML=schrift(k.titel,{saat:k.titel.length*7})+`<p>${k.text}</p>`;e.className='an';clearTimeout(karteZ);karteZ=setTimeout(()=>e.className='',k.ms);if(hier)tippWeg(4000)}
function karteWeg(){$('#karte1').className='';if(oben&&performance.now()-oben.seit<2500)karten.unshift(oben)}

// ---------- 5 und 6: Listen links ----------
// Bis hierher darf eine Liste links reichen: Oberkante dessen, was darunter steht
function grenze(e){
 const a=e.getBoundingClientRect();let g=innerHeight-8;
 for(const q of document.querySelectorAll('#koerper,#sinne,#ei .ei-l .ei-k,#ei .ei-stock i,.fa-tafel')){const b=q.getBoundingClientRect();if(b.width&&b.top>a.top+20&&b.left<a.right&&b.right>a.left)g=Math.min(g,b.top)}
 return g}
// bau(n) setzt n Zeilen; so viele, wie Platz haben, wenigstens eine
export function passe(e,n,bau){for(bau(n);n>1&&e.getBoundingClientRect().bottom>grenze(e);)bau(--n)}
// Ziele nach Dringlichkeit: Frist, Gefahr, Erledigtes, Laufendes
const DRINGT=x=>x.frist?0:x.art==='boese'?1:x.kapitel?1.5:x.art==='gut'?2:3;
export function ordneZiele(L){return L.map((x,i)=>[x,i]).sort((a,b)=>DRINGT(a[0])-DRINGT(b[0])||a[1]-b[1]).map(x=>x[0])}
// n Zeilen als HTML, der Rest als Zahl mit dem Weg ins Blatt der Sippe; im Kampf nur, was draengt
export function zielZeilen(L,n){
 const eng=lage.kampf||lage.liegt,Z=ordneZiele(eng?L.filter(x=>x.art==='boese'):L).slice(0,n),rest=L.length-Z.length;
 return Z.map(x=>`<li class="${x.art||''}">${x.text}</li>`).join('')+(rest>0?`<li class="mehr">+${rest} ${satz('[Tab]')}</li>`:'')}
// flaches Handy, und Mitkaempfer sind dabei: ein Ziel, sonst liegt ihre Liste auf den Knoepfen
export const zielPlatz=()=>lage.kampf||lage.liegt?platz('gefahr'):innerHeight<=500&&da('.kr-liste')?1:platz('ziele');
// Mitkaempfer: wer liegt, dann wer am wenigsten Leben hat; in Vierteln, sonst huepfen die Zeilen
const NOT=o=>o.d.nieder!=null?-1:Math.floor(4*o.h.leben/o.h.max);
export const ordneStreiter=L=>L.sort((a,b)=>NOT(a)-NOT(b));
// Z: Zeilen als HTML, die wichtigste zuerst. Die Liste steht unter den Zielen
let listeT='',streiter=null;
// die Ziele sind gewachsen oder geschrumpft: Platz und Zahl der Zeilen im selben Schritt neu
export const ruecke=()=>{if(streiter&&!streiter[0].hidden)streiterListe(...streiter)};
export function streiterListe(e,Z){
 streiter=[e,Z];
 e.hidden=!Z.length;if(!Z.length){listeT='';return}
 const z=$('#ziel'),u=z.offsetTop+z.offsetHeight+10,x=Z.join('')+u+text+innerWidth+'x'+innerHeight+document.body.dataset.modus;
 if(x===listeT)return;listeT=x;
 e.style.setProperty('--unter',u+'px');
 passe(e,Math.min(Z.length,platz('streiter')),n=>{e.innerHTML=Z.slice(0,n).join('')+(Z.length>n?`<li class="kr-mehr">+${Z.length-n}</li>`:'')})}
