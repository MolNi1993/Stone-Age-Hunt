// Ansehen und Rang: Quellen, Verluste, Proben, Rechte. Reine Rechnung, laeuft in node
import {istErwachsen} from './personen.js';

export const TAKTE=240;// Rechenschritte je Tag, einer ist .1 Stunde
export const tagVon=v5=>Math.floor((v5.takt||TAKTE)/TAKTE);

// proben: eine der Zeilen muss ganz erfuellt sein. kinder: erlaubte Nachkommen, zug: Kaempfer im eigenen Zug
export const RAENGE=[
 {id:'niemand',ab:0,kinder:0,zug:0,proben:[]},
 {id:'helfer',ab:40,kinder:1,zug:0,proben:[{vorrat:10}]},
 {id:'jaeger',ab:120,kinder:2,zug:0,proben:[{rentier:1,hirsch:1}]},
 {id:'krieger',ab:260,kinder:3,zug:2,proben:[{sieg:1},{loewe:1},{wolf:4}]},
 {id:'jagdfuehrer',ab:450,kinder:4,zug:4,proben:[{baer:1},{mammut:1}]},
 {id:'rat',ab:700,kinder:6,zug:4,proben:[{frieden:1},{rettung:3}]},
 {id:'clanfuehrer',ab:1000,kinder:8,zug:4,proben:[{sippe:1}]}];
export const HOECHST=RAENGE.length-1;

// n: Ansehen je Einheit, tag: hoechstens so viel an einem Tag aus dieser Quelle
export const QUELLEN={
 beute:{n:.6,tag:12},fuelle:{n:3,tag:3},auftrag:{n:12,tag:24},jagd:{n:15,tag:30},erlegt:{n:1,tag:20},
 siedlung:{n:40,tag:80},abwehr:{n:35,tag:70},kampf:{n:25,tag:50},rettung:{n:20,tag:60},heilung:{n:6,tag:12},
 frieden:{n:60,tag:120},buendnis:{n:60,tag:120},geeint:{n:150,tag:150},verschont:{n:12,tag:36},
 handel:{n:2,tag:6},gabe:{n:3,tag:6},malerei:{n:3,tag:9},
 bund:{n:20,tag:20},geburt:{n:10,tag:20},findel:{n:15,tag:15},gross:{n:30,tag:60},legende:{n:40,tag:80},wettkampf:{n:10,tag:20},unterwegs:{n:12,tag:30},geschichten:{n:15,tag:15},rat:{n:8,tag:8},treffen:{n:20,tag:100},winter:{n:20,tag:40},
 insel:{n:5,tag:20},tiefe:{n:6,tag:24},kapitel:{n:45,tag:90},hunger:{n:-8,tag:8},verloren:{n:-20,tag:60},grausam:{n:-40,tag:120},angriff:{n:-10,tag:20}};
export const WILD={rentier:4,hirsch:6,wisent:8,pferd:6,wolf:3,loewe:15,saebel:20,krokodil:18,auerochse:12,moschus:12,vielfrass:10,hyaene:6,wildschwein:7,kamel:7,steinbock:7,luchs:8,strauss:7,wildesel:5,saiga:4,gazelle:4,biber:3,otter:3,wfuchs:2,mammut:20,baer:20,nashorn:18,robbe:5,walross:15,klein:1,
 /* V22 */jaguar:13,tiger:18,ozelot:6,waldelefant:20,riesenaffe:18,riesenfaultier:19,zwergflusspferd:10,gaur:14,tapir:7,pekari:4,okapi:7,bongo:8,muntjak:4,ameisenbaer:7,glyptodon:16,wasserschwein:4,nasenbaer:3,mandrill:6,bruellaffe:4,kasuar:8,waran:8};
export const RECHTE={begleiter:0,garten:0,floss:1,fallen:2,einbaum:2,wall:2,handel:2,zug:3,zug4:4,aufgaben:4,frieden:4,buendnis:5,lager:6,kriegsziel:6,nachfolger:6};
// Zustimmung: ab diesem Wert mag dich jemand; so viele muessen es sein; ab dann ist die Aelteste einverstanden
export const SIPPE={mag:50,anteil:.6,aelteste:60,mindest:2};
export const START={hoechst:4,stufe:45,auftrag:10,jagd:25,erfahrung:6};

export const darf=(v5,was)=>v5.stand>=(RECHTE[was]??0);
export const kinderGrenze=v5=>RAENGE[v5.stand].kinder;
export const zugGroesse=v5=>RAENGE[v5.stand].zug;

// Ansehen aendern; gibt zurueck, was wirklich dazukam. Sinkt nie unter die Grenze des erreichten Rangs
export function ansehen(v5,quelle,menge=1){
 const q=QUELLEN[quelle],tag=tagVon(v5);
 if(!q||!(menge>0))return 0;
 if(v5.heute?.tag!==tag)v5.heute={tag};
 const schon=v5.heute[quelle]||0,n=Math.min(Math.abs(q.n)*menge,q.tag-schon);
 if(n<=0)return 0;
 v5.heute[quelle]=schon+n;
 const alt=v5.ansehen;
 v5.ansehen=Math.max(RAENGE[v5.stand].ab,alt+Math.sign(q.n)*n);
 return v5.ansehen-alt}
// Zaehler fuer die Proben; sie zaehlen von Anfang an, nicht erst ab dem Rang davor
export function zaehle(v5,was,n=1){v5.proben[was]=(v5.proben[was]||0)+n}
export function erlegt(v5,art){
 zaehle(v5,art);
 return WILD[art]?ansehen(v5,'erlegt',WILD[art]):0}
export function gebracht(v5,mahlzeiten){
 zaehle(v5,'vorrat',mahlzeiten);
 return ansehen(v5,'beute',mahlzeiten)}

// Zustimmung der Sippe fuer den letzten Schritt
export function zustimmung(v5){
 const L=Object.values(v5.leute).filter(d=>d.id!=='du'&&d.stamm==='clan'&&!d.heim&&!d.tot&&istErwachsen(d));
 const ja=L.filter(d=>d.zu>=SIPPE.mag).length,anteil=L.length?ja/L.length:0;
 // Nur die erste Aelteste hat ein Wort mitzureden, nach ihrem Tod gilt ihr Platz als Zustimmung
 const a=v5.leute.oruna,aelteste=!a||!!a.tot||a.zu>=SIPPE.aelteste;
 return{ja,von:L.length,anteil,aelteste,gut:L.length>=SIPPE.mindest&&anteil>SIPPE.anteil&&aelteste}}

const erfuellt=(v5,p)=>Object.entries(p).every(([k,n])=>k==='sippe'?zustimmung(v5).gut:(v5.proben[k]||0)>=n);
export const probeGut=(v5,n)=>{const P=RAENGE[n].proben;return !P.length||P.some(p=>erfuellt(v5,p))};
export const bereit=v5=>v5.stand<HOECHST&&v5.ansehen>=RAENGE[v5.stand+1].ab&&probeGut(v5,v5.stand+1);
// eine Stufe hoeher; liefert den neuen Rang oder null
export function steigeAuf(v5){
 if(!bereit(v5))return null;
 return ++v5.stand}
// alles, was ein Blatt ueber den Weg zum naechsten Rang wissen muss
export function fortschritt(v5){
 const n=v5.stand+1,R=RAENGE[n]||null;
 return{stand:v5.stand,id:RAENGE[v5.stand].id,ansehen:v5.ansehen,naechster:R&&R.id,ab:R&&R.ab,
  anteil:R?Math.min(1,(v5.ansehen-RAENGE[v5.stand].ab)/(R.ab-RAENGE[v5.stand].ab)):1,
  proben:R?R.proben.map(p=>Object.entries(p).map(([k,soll])=>({k,soll,ist:k==='sippe'?+zustimmung(v5).gut:Math.min(soll,v5.proben[k]||0)}))):[],
  probe:!!R&&probeGut(v5,n),bereit:bereit(v5),sippe:n===HOECHST?zustimmung(v5):null}}

// Alte Spielstaende: Ansehen aus Lagerstufe, Auftraegen, Jagden und Erfahrung, hoechstens Rang 4
export function startrang(v4={},st={}){
 const zahl=o=>Object.keys(o||{}).length;
 const p=Math.max(0,(v4.stufe??1)-1)*START.stufe+zahl(v4.erl)*START.auftrag+zahl(st.best)*START.jagd+(v4.rang||0)*START.erfahrung;
 const gespielt=p>0||(v4.tag||1)>1||(v4.xp||0)>0;
 let stand=gespielt?1:0;
 while(stand<START.hoechst&&p>=RAENGE[stand+1].ab)stand++;
 return{stand,ansehen:Math.max(RAENGE[stand].ab,Math.min(p,RAENGE[START.hoechst+1].ab-1))}}
