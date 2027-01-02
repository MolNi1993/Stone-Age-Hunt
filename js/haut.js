// Haut, Fell und Fett der Tiere: wie viel vom Schaden einer Waffe innen ankommt. Dazu Stoffe und Werte der Ruestung.
// Reine Zahlen, ohne Bild und Welt, damit Pruefungen ohne Browser damit rechnen koennen.
// [Pfeil, Speer, Hieb]: 1 geht alles durch. Beim Mammut bleibt ein Pfeil in Fell und Fett stecken, ein Speer kommt durch
import {HAUTN} from './nordarten.js';
export const HAUT={wolf:[1,1,1],rentier:[1,1,1],hirsch:[.95,1,1],pferd:[.95,1,1],loewe:[.88,1,.95],saebel:[.84,1,.92],krokodil:[.30,.82,.40],gazelle:[1,1,1],saiga:[1,1,1],steinbock:[.92,1,.95],auerochse:[.55,.93,.65],moschus:[.42,.90,.55],wildesel:[.95,1,1],kamel:[.80,.98,.9],luchs:[1,1,1],strauss:[.95,1,.9],hyaene:[.95,1,.95],wfuchs:[1,1,1],vielfrass:[.72,.95,.8],wildschwein:[.66,.95,.75],biber:[.9,1,.95],otter:[.95,1,1],wisent:[.60,.95,.7],baer:[.52,.90,.65],nashorn:[.28,.84,.35],mammut:[.20,.80,.25],robbe:[.92,1,.95],walross:[.24,.80,.30],
 /* V22: Regenwald */jaguar:[.94,1,.97],tiger:[.86,1,.94],ozelot:[1,1,1],waldelefant:[.22,.82,.28],riesenaffe:[.58,.93,.72],riesenfaultier:[.36,.86,.48],zwergflusspferd:[.48,.92,.58],gaur:[.50,.92,.62],tapir:[.72,.96,.82],pekari:[.92,1,.95],okapi:[.95,1,1],bongo:[.95,1,1],muntjak:[1,1,1],ameisenbaer:[.88,1,.9],glyptodon:[.08,.42,.36],wasserschwein:[.96,1,1],nasenbaer:[1,1,1],mandrill:[.96,1,.98],bruellaffe:[1,1,1],kasuar:[.90,1,.9],waran:[.72,.95,.78]};
// duenne Stellen: Anteil, um den die Haut dort weniger schuetzt
const DUENN={Bauch:.30,Hals:.18,Bein:.15,Keule:.05};
// gepanzert (Glyptodon): der Panzer deckt den Leib, Hals, Bauch und Beine liegen frei
const PANZER={Bauch:.80,Hals:.85,Bein:.70,Kopf:.35};
export function durch(art,zone,typ){
 const h=HAUT[art];if(!h||!typ)return 1;
 const k=typ==='pfeil'?h[0]:typ==='speer'||typ==='dolch'?h[1]:typ==='keule'||typ==='axt'||typ==='fackel'?h[2]:1;
 return k+(1-k)*((art==='glyptodon'?PANZER:DUENN)[zone]||0)}
// dickhaeutig: ein Pfeil richtet kaum etwas aus
Object.assign(HAUT,HAUTN);
export const dickhaeuter=art=>(HAUT[art]?.[0]??1)<.4;

// ---------- Ruestung ----------
export const PLATZ=['kopf','rumpf','glieder'],STOFF=['fell','leder','knochen'];
// abgehaltener Anteil gegen Stich (Pfeil, Speer), Hieb (Keule, Axt, Baum) und Biss
export const HALT={fell:{stich:.14,hieb:.22,biss:.24},leder:{stich:.27,hieb:.28,biss:.36},knochen:{stich:.46,hieb:.34,biss:.48}};
// so viel abgehaltenen Schaden vertraegt ein Stueck, bis es zerfaellt
export const DAUER={fell:70,leder:140,knochen:190};
export const KOSTEN={
 kopf:{fell:{fell:2},leder:{fell:3,harz:1},knochen:{knochen:5,fell:1}},
 rumpf:{fell:{fell:4},leder:{fell:6,harz:2},knochen:{knochen:10,fell:3}},
 glieder:{fell:{fell:2},leder:{fell:4,harz:1},knochen:{knochen:6,fell:2}}};
// Ruestung fuer alle, die mitkommen: Stufe 1 Leder, Stufe 2 Knochen
export const TRUPP=[null,{k:{fell:8,harz:2},halt:.20},{k:{knochen:16,fell:4},halt:.34}];
// Waerme gegen Frost, Gewicht (Tempo) und Laerm der Schritte
export const WARM={fell:{kopf:.12,rumpf:.22,glieder:.12},leder:{kopf:.04,rumpf:.10,glieder:.05},knochen:{kopf:0,rumpf:.03,glieder:0}};
export const LAST={fell:0,leder:.006,knochen:.022},KLAPPER={fell:0,leder:.02,knochen:.09};
// welcher Art ein Schaden ist; null: Ruestung hilft nicht
export const artVon=a=>/^(pfeil|speer)$/.test(a)?'stich':/^(keule|axt|dolch|baum|treibholz)$/.test(a)?'hieb':/^(luft|kaelte|durst|sturz|brand|blitz|gift|falle|blutung|hunger)$/.test(a)?null:'biss';
export const platzVon=z=>z==='Kopf'||z==='Hals'?'kopf':z==='Bein'||z==='Arm'||z==='Keule'?'glieder':'rumpf';
// flicken: die halbe Hauptzutat, je nachdem, wie viel fehlt
export function flickpreis(p,s,h){const k=KOSTEN[p][s],a=s==='knochen'?'knochen':'fell';return{[a]:Math.max(1,Math.ceil(k[a]*.5*(1-h)))}}
// ein Treffer: {n: was durchkommt, ab: was abgehalten wurde}
export function haelt(stoff,haltbar,n,art){const q=HALT[stoff]?.[art]||0;if(!q||haltbar<=0)return{n,ab:0};const f=q*(haltbar<.25?.6:1);return{n:n*(1-f),ab:n*f}}
