// Wann kommt welches Unwetter? Ganz aus dem Tag berechnet, damit ein Spielstand dasselbe Wetter behaelt.
// Je zwei Tage hoechstens eines, die ersten Tage bleiben ruhig. Zeit in Spielstunden (Tag 1, 0 Uhr = 24)
import {neumond} from './mond.js';
import {WEIT} from './modus.js';
export const FLUT=1.35;// so hoch steigt der Fluss; mehr vertragen die Lager am Ufer nicht
export const DAUER={gewitter:3.6,sturm:6,orkan:4.6,schneesturm:6,flut:15};
const kl=(x,a,b)=>Math.max(a,Math.min(b,x)),gl=(x,a,b)=>{const t=kl((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const wu=n=>{let q=Math.imul(n+1301,2654435761)>>>0;q^=q>>>15;q=Math.imul(q,2246822519)>>>0;q^=q>>>13;return(q>>>0)/4294967296};
// Unwetter des Doppeltags b: {art,ab,bis,trocken} oder null
export function plan(b){
 if(b<2||wu(b*13+1)>.74)return null;
 const r=wu(b*13+2),art=r<.28?'gewitter':r<.46?'sturm':r<.60?'orkan':r<.78?'schneesturm':'flut',ab=(b*2+(wu(b*13+3)<.5?0:1))*24+(art==='flut'?5:6.5)+wu(b*13+4)*(art==='flut'?3:7);
 return{art,ab,bis:ab+DAUER[art],trocken:art==='gewitter'&&wu(b*13+5)<.4}}
// das laufende oder naechste Unwetter
export function naechstes(zeit,zwang){
 if(zwang)return zwang;
 for(let b=Math.max(0,Math.floor(zeit/48)-1),i=0;i<12;i++,b++){const p=planW(b);if(p&&p.bis>zeit&&!stoert(p))return p}
 return null}
// Winter der Kampagne (kapitel.js): [ab,bis) in Abschnitten zu sechs Stunden, dann faellt Schnee, und anderes Unwetter bleibt aus
let winter=null,kampagne=()=>false;export const setzeWinter=w=>{winter=w},setzeKampagne=f=>{kampagne=f};
// Ausserhalb der Kampagne kehrt der Winter wieder: am 12. Tag um sechs Uhr zum ersten Mal, dann alle vierzehn Tage, je zwei Tage lang. {nr,ab,bis} des laufenden oder naechsten
const WAB=12*24+6,WLANG=48,WJAHR=14*24;
export const jahrAn=()=>!winter&&!kampagne();
export function jahreswinter(zeit){const i=Math.max(0,Math.ceil((zeit-WAB-WLANG)/WJAHR)),ab=WAB+WJAHR*i;return{nr:i+1,ab,bis:ab+WLANG}}
// Jahreszeit im Endlosspiel: knapp fuenf Tage vor dem Winter faerbt sich das Land (bis 1), unter dem Schnee schlaegt sie um, danach zwei Tage frisches Gruen (-1), das in drei Tagen zum Sommer wird (0)
const weich=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
export function jahreszeit(zeit){if(!jahrAn())return 0;const w=jahreswinter(zeit);if(zeit>=w.ab)return 1-2*weich((zeit-w.ab-24)/20);const seit=w.nr>1?zeit-w.bis+WJAHR:1e9;return weich((114-(w.ab-zeit))/84)-(1-weich((seit-48)/72))}
const jahr=n=>{const k=n-(WAB-24)/6;return k>=0&&k%(WJAHR/6)<WLANG/6?k%(WJAHR/6):-1};
export const winterlich=n=>winter?n>=winter[0]&&n<winter[1]:!kampagne()&&jahr(n)>=0;
// Wetter der acht Abschnitte: erst faellt der Schnee, dann ein klarer Frostmorgen, am zweiten Nachmittag der Sturm (planW)
export const winterArt=n=>winter?'schnee':['schnee','schnee','wolkig','klar','klar','wolkig','schnee','klar'][jahr(n)]||'schnee';
const planW=b=>{if(jahrAn()&&b>=WAB/48-.2&&(b*2-12)%14===0)return{art:'schneesturm',ab:(b*2+1)*24+13+wu(b*13+4)*3,bis:(b*2+1)*24+19+wu(b*13+4)*3,trocken:false};/* Grosses Treffen am zehnten und elften Tag: gutes Wetter */if(WEIT&&jahrAn()&&b%7===5)return null;const p=plan(b);/* Schnee nur, wenn es Herbst oder Winter ist, sonst ein Gewitter */return p?.art==='schneesturm'&&jahrAn()&&jahreszeit(p.ab)<.5?{...p,art:'gewitter',bis:p.ab+DAUER.gewitter}:p};
const stoert=p=>{if(p.art==='schneesturm')return false;if(winter)return Math.floor((p.ab-24)/6)<winter[1]&&Math.floor((p.bis-24)/6)>=winter[0];if(kampagne())return false;const w=jahreswinter(p.ab);return p.ab<w.bis&&p.bis>w.ab};
const RUHE={art:null,k:0,sturm:0,dicht:0,pegel:0,blitz:0,w:[0,0,0,0]};
// Lage zur Zeit: k Staerke 0..1, w Mindestwerte fuer bedeckt, Regen, Nebel, Schnee
export function lage(zeit,zwang){
 const p=naechstes(zeit,zwang);if(!p||zeit<p.ab-.8||zeit>=p.bis)return RUHE;
 const t=zeit-p.ab,D=p.bis-p.ab,vor=gl(t,-.8,.1),k=gl(t,0,.6)*(1-gl(t,D-.9,D)),aus=1-gl(t,D-.5,D),o={art:p.art,p,t,k,sturm:0,dicht:0,pegel:0,blitz:0,w:[vor*aus,0,0,0]};
 if(p.art==='gewitter'){o.sturm=.42*k;o.w[1]=(p.trocken?.10:1)*k;o.blitz=k;o.w[0]*=.97}
 else if(p.art==='sturm'){o.sturm=.62*k;o.w[0]*=.6}
 else if(p.art==='orkan'){o.sturm=k;o.w[1]=.8*k;o.blitz=.25*k}
 else if(p.art==='schneesturm'){o.sturm=.72*k;o.w[3]=k;o.dicht=k}
 else{const re=gl(t,0,.8)*(1-gl(t,6,7.5));o.w[0]=Math.max(vor*(1-gl(t,8,11)),re);o.w[1]=re;o.sturm=.22*re;o.k=re;o.pegel=FLUT*gl(t,2.6,6)*(1-gl(t,9.5,15));o.blitz=.12*re}
 return o}

// Die grosse Wanderung (unterwegs.js): in jedem Abschnitt von sechs Tagen an einem davon, die ersten Tage noch nicht
export const wandertag=t=>t>=3&&t%6===Math.floor(wu(Math.floor(t/6)*17+30011)*6);

// ---------- Zeichen am Himmel ----------
// Ebenso aus dem Tag berechnet: in manchen klaren Naechten Nordlicht oder Sternschnuppen, selten eine Sonnenfinsternis. Nie waehrend eines Unwetters
const FREI=1.3;// so viele Stunden vorher reisst der Himmel auf
export function zeichenAm(t){
 const o=[],r=wu(t*7+20012);if(t<3)return o;
 /* nur bei Neumond kann der Mond vor der Sonne stehen; so selten wie frueher */if(t>5&&neumond(t)&&wu(t*7+20011)<.60){const ab=t*24+10.4+wu(t*7+20013)*3.2;o.push({art:'finsternis',ab,bis:ab+2.2})}
 if(r<.30)o.push({art:r<.16?'nordlicht':'sterne',ab:t*24+21.4,bis:t*24+27.6});
 return o.filter(z=>{for(let b=Math.floor(z.ab/48)-1;b*48<z.bis+48;b++){const p=b<0?null:planW(b);if(p&&!stoert(p)&&p.ab<z.bis+1&&p.bis>z.ab-FREI)return false}return true})}
// Zeichen zur Zeit oder null. s Staerke 0..1, frei wie weit die Wolken weg sind; Finsternis: x Stand des Mondes vor der Sonne (Scheibenradien, 0 Mitte), a bedeckter Teil 0..1
export function himmelszeichen(zeit,zwang){
 const t=Math.floor(zeit/24),z=zwang||[...zeichenAm(t-1),...zeichenAm(t)].find(z=>zeit>z.ab-FREI&&zeit<z.bis+1);if(!z)return null;
 const o={art:z.art,z,s:gl(zeit,z.ab,z.ab+.8)*(1-gl(zeit,z.bis-.8,z.bis)),frei:gl(zeit,z.ab-FREI,z.ab)*(1-gl(zeit,z.bis,z.bis+1)),x:9,a:0};
 if(z.art==='finsternis'){const m=(z.ab+z.bis)/2,q=zeit-m,h=(z.bis-z.ab)/2-.25,w=kl((Math.abs(q)-.25)/h,0,1);o.x=Math.sign(q)*w*2+q*.12;o.a=2/Math.PI*(Math.acos(w)-w*Math.sqrt(1-w*w));o.s=gl(o.a,.25,.8)}
 return o}
