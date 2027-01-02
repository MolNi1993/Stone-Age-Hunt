// Alles, was je Art verschieden ist: Verhalten, Koerper, Spuren, Ton, Beute. Reine Zahlen ohne three.js, laeuft auch in node.
// Kein anderer Teil des Spiels fragt nach dem Artnamen; eine neue Art braucht nur eine Zeile hier, ihr Modell und ihre Toene.
//
// Verhalten
//  leben, v [Schritt, Trab, Lauf] m/s, sicht m, nase m, ohr Faktor, wut Kampflust 0..1, reich Angriffsweite m, biss Schaden, dreh rad/s
//  verhalten  Methode in Wesen: beute | wehrhaft | wolf | loewe | baer
//  flucht     [Abflauen nach s, Tempo danach, Ende nach s (heil), Ende nach s (wund)] fuer beute
//  raub       1 Raubtier: meidet das Lager, darf Menschen angreifen, holt sich Beute
//  feuer      die Fackel haelt es auf diese Entfernung ab (0: nie)
//  weicht     weicht nach einem Stoss zurueck: 2 vor jeder Waffe, 1 nur vor der Fackel
//  treibbar   laesst sich vom Gefaehrten treiben
//  gross      Begleiter greifen es nur an, wenn es schon verletzt ist; Gefahr fuer Umstehende
//  rudel      jagt gemeinsam: ein Ziel fuer alle, einer greift an
//  standhaft  flieht nie wegen Schmerz oder Uebermacht
//  droh       wehrhaft: {t Drohzeit s, weit Angriff ab dieser Naehe m}; stoss {k, y} Wucht nach vorn und oben
//  leit       die erste Lebende der Herde fuehrt, die anderen folgen ihr; scheu Alarm, ab dem Beute flieht (sonst 1)
//  spuert     geht einem Geruch nach statt zu warten; revier Umkreis m um den Herdenort, ausserhalb laesst es ab
//  festAb     wehrhaft: ab dieser Naehe m laeuft der Angriff geradeaus (sonst 7), man kann ausweichen
//  anlauf     Beschleunigung m/s^2; frisst 1: grast in Ruhe
// Treffer
//  wucht Anstoss durch Geschosse, taumel Faktor auf die Zeit bis zum Sturz, taumelV Anteil des Laufs dabei
//  kopf eigener Schadensfaktor am Kopf, schaedel Aussicht auf Abprall dort, dick Eindringtiefe, wunde Groesse der Wunde
//  schwer 1: Erde bebt beim Sturz und im Lauf
// Koerper (tier.js, sturz.js)
//  fress Neigung von Hals, Hals, Kopf beim Fressen; vor Halsstreckung im Galopp; drohNick Kopf beim Drohen; ohren 0: legt sie nie an
//  schwanz Heben im Lauf, unter 0: haengt herab und weht nach hinten; breit halbe Breite liegend; ruessel 1: Saeulenbeine, Ruessel, kein Galopp
//  sturz {lang, kipp Kraft, kopf Masse je Punkt, beinM, beinR}
// Spur und Ton
//  spur 1 Paarhufer, 2 Pfote, 3 runder Ballen, 4 Einhufer, 5 grosse Tatze, 6 dreizehig; spurG [a,b]: Groesse a+b*Schulterhoehe
//  huf {n Klang, z Zahl der Fassungen, max, a, b: Lautstaerke a+b*v, k Faktor, r Tonhoehe}
// Sonst: haar Farbe der Haarbueschel, augen Lage der Augen fuer den Nachtglanz, ep Erfahrung, beute
import {WALD,LEIBW,HALSW} from './waldarten.js';import {NORD,LEIBN,HALSN} from './nordarten.js';
export const WERTE={
 rentier:{name:'Rentier',leben:62,v:[1.15,3.6,12.5],sicht:95,nase:85,ohr:1,wut:0,dreh:2.6,beute:{fleisch:3,fell:1,knochen:2},
  verhalten:'beute',flucht:[9,.62,12,16],treibbar:1,frisst:1,anlauf:7,ep:20,
  wucht:1,taumel:1,taumelV:.62,dick:1,wunde:1,
  fress:[.78,.50,-.36],vor:.22,drohNick:.35,ohren:1,schwanz:-1,breit:.18,sturz:{lang:1,kipp:1,kopf:.14,beinM:1,beinR:1},
  spur:1,spurG:[.06,.018],huf:{n:'huf',z:3,max:1,a:.18,b:.07,k:.8,r:1.05},haar:[.36,.30,.24]},
 hirsch:{name:'Riesenhirsch',leben:120,v:[1.3,4.4,13.5],sicht:110,nase:100,ohr:1.15,wut:.06,reich:2.6,biss:30,dreh:2.3,beute:{fleisch:6,fell:2,knochen:4},
  verhalten:'beute',flucht:[9,.62,12,16],treibbar:1,frisst:1,anlauf:7,ep:40,
  wucht:.7,taumel:1,taumelV:.62,dick:1,wunde:1,
  fress:[1.02,.62,-.42],vor:.10,drohNick:.35,ohren:0,schwanz:-1,breit:.165,sturz:{lang:1,kipp:1,kopf:.10,beinM:1,beinR:1},
  spur:1,spurG:[.06,.018],huf:{n:'huf',z:3,max:1,a:.18,b:.07,k:.8,r:1.05},haar:[.30,.18,.10]},
 wisent:{name:'Steppenwisent',leben:240,v:[1.2,3.4,11],sicht:75,nase:95,ohr:.9,wut:.55,reich:2.6,biss:42,dreh:1.7,beute:{fleisch:9,fell:3,knochen:4},
  verhalten:'wehrhaft',droh:{t:1.5,weit:38},stoss:{k:7,y:3.4},feuer:7,treibbar:1,frisst:1,anlauf:7,ep:45,
  wucht:.4,taumel:1,taumelV:.62,kopf:1.4,dick:.88,wunde:1,
  fress:[.30,.22,.02],vor:.05,drohNick:.35,ohren:1,schwanz:-1.3,breit:.21,sturz:{lang:1.25,kipp:1,kopf:.14,beinM:1,beinR:1},
  spur:1,spurG:[.06,.018],huf:{n:'huf',z:3,max:1,a:.18,b:.07,k:1.2,r:.8},haar:[.12,.07,.04]},
 wolf:{name:'Wolf',leben:58,v:[1.5,4.2,11.5],sicht:110,nase:140,ohr:1.4,wut:1,reich:1.75,biss:11,dreh:3.6,beute:{fleisch:1,fell:2,knochen:1},
  verhalten:'wolf',raub:1,rudel:1,feuer:11,weicht:2,anlauf:7,ep:15,
  wucht:1.3,taumel:.45,taumelV:.62,dick:1,wunde:1,
  fress:[.62,.45,-.05],vor:.28,drohNick:-.25,ohren:1,schwanz:-.95,breit:.135,sturz:{lang:1,kipp:1,kopf:.14,beinM:1,beinR:1},
  spur:2,spurG:[.055,0],haar:[.34,.32,.29],augen:[.0282,.8753,.690]},
 loewe:{name:'Höhlenlöwe',leben:170,v:[1.35,3.6,13.5],sicht:110,nase:110,ohr:1.3,wut:1,reich:2.3,biss:34,dreh:2.9,beute:{fleisch:3,fell:4,knochen:3},
  verhalten:'loewe',raub:1,feuer:9,weicht:1,anlauf:7,ep:80,
  wucht:.75,taumel:.65,taumelV:.62,dick:1,wunde:1,
  fress:[.55,.40,-.1],vor:.25,drohNick:-.25,ohren:1,schwanz:-1.05,breit:.145,sturz:{lang:1,kipp:1,kopf:.14,beinM:1,beinR:1},
  spur:2,spurG:[.055,0],haar:[.50,.38,.22],augen:[0.0476,0.8568,0.8099]},
 // V15: wartet, statt zu jagen (lauern.js); lauert 1: duckt sich und springt im Bogen
 saebel:{name:'Säbelzahntiger',leben:210,v:[1.25,3.5,12],sicht:70,nase:95,ohr:1.25,wut:1,reich:2.5,biss:46,dreh:2.7,beute:{fleisch:4,fell:4,knochen:4},
  verhalten:'saebel',lauert:1,raub:1,feuer:9,weicht:1,stoss:{k:7.5,y:2.6},anlauf:8,ep:100,
  wucht:.6,taumel:.7,taumelV:.60,dick:.95,wunde:1,
  fress:[.55,.40,-.1],vor:.20,drohNick:-.22,ohren:1,schwanz:-.55,breit:.165,sturz:{lang:1,kipp:1,kopf:.14,beinM:1.1,beinR:1.1},
  spur:2,spurG:[.068,0],haar:[.50,.36,.20],augen:[.0440,.9010,.7750]},
 // V15: lebt in den Oasen (krokodil.js), Gang in echse.js
 krokodil:{name:'Krokodil',spalt:1,/* Pupille als senkrechter Spalt */flosser:1,koerper:'krokodil',echse:1,glanz:.55,buesch:.1,leben:200,v:[.55,1.25,4.4],schwimm:[.5,1.3,3.6],sicht:46,nase:18,ohr:1.05,wut:1,reich:2.5,biss:36,dreh:1.7,beute:{fleisch:5,fell:3,knochen:4},
  verhalten:'flosser',lauert:1,raub:1,feuer:0,stoss:{k:4,y:1},anlauf:9,ep:90,
  wucht:.7,taumel:.5,taumelV:.3,dick:1.0,wunde:.8,
  fress:[.2,.1,0],vor:.10,drohNick:-.1,ohren:0,schwanz:0,breit:.40,sturz:{lang:1,kipp:.3,kopf:.05,beinM:1,beinR:1},
  spur:2,spurG:[.07,0],haar:[.22,.20,.13],augen:[0.0375,0.1617,0.4550]},
 // ---- V15: Wild der Waelder, Berge, Kaltsteppen und der Wueste ----
 gazelle:{name:'Gazelle',leben:38,v:[1.15,4.2,16.5],sicht:125,nase:90,ohr:1.35,wut:0,dreh:3.2,beute:{fleisch:2,fell:1,knochen:1},
  verhalten:'beute',flucht:[11,.66,14,18],scheu:.80,frisst:1,anlauf:10,ep:18,
  wucht:1.4,taumel:.9,taumelV:.62,dick:1,wunde:1,
  fress:[1.05,.62,-.42],vor:.16,drohNick:.35,ohren:0,schwanz:-.4,breit:.125,sturz:{lang:1,kipp:1,kopf:.12,beinM:1,beinR:1},
  spur:1,spurG:[.036,.012],huf:{n:'huf',z:3,max:.7,a:.08,b:.045,k:.6,r:1.35},haar:[.52,.38,.24]},
 saiga:{name:'Saiga',leben:44,v:[1.15,3.9,15],sicht:105,nase:110,ohr:1.15,wut:0,dreh:2.9,beute:{fleisch:2,fell:2,knochen:1},
  verhalten:'beute',flucht:[13,.68,16,20],scheu:.88,leit:1,treibbar:1,frisst:1,anlauf:9,ep:20,
  wucht:1.25,taumel:.95,taumelV:.62,dick:1,wunde:1,
  fress:[.84,.52,-.34],vor:.18,drohNick:.35,ohren:0,schwanz:-.5,breit:.155,sturz:{lang:1,kipp:1,kopf:.12,beinM:1,beinR:1},
  spur:1,spurG:[.040,.014],huf:{n:'huf',z:3,max:.8,a:.10,b:.05,k:.7,r:1.25},haar:[.62,.50,.36]},
 steinbock:{name:'Steinbock',leben:95,v:[1.1,3.4,11.5],sicht:120,nase:85,ohr:1.2,wut:0.18,reich:1.9,biss:24,dreh:2.9,beute:{fleisch:4,fell:2,knochen:3},
  verhalten:'beute',flucht:[9,.60,12,17],stoss:{k:5,y:2},frisst:1,anlauf:8,ep:35,
  wucht:.85,taumel:1,taumelV:.55,schaedel:.10,dick:.95,wunde:1,
  fress:[.84,.52,-.34],vor:.14,drohNick:.45,ohren:0,schwanz:.4,breit:.17,sturz:{lang:1,kipp:1,kopf:.16,beinM:1.1,beinR:1.1},
  spur:1,spurG:[.050,.016],huf:{n:'huf',z:3,max:.9,a:.16,b:.06,k:.9,r:1.12},haar:[.34,.27,.20]},
 auerochse:{name:'Auerochse',leben:340,v:[1.2,3.4,11.5],sicht:85,nase:100,ohr:1,wut:0.62,reich:3.0,biss:50,dreh:1.6,beute:{fleisch:12,fell:4,knochen:5},
  verhalten:'wehrhaft',droh:{t:1.7,weit:36},stoss:{k:8.5,y:3.8},festAb:9,feuer:6,treibbar:1,frisst:1,anlauf:6,ep:60,
  wucht:.32,taumel:1.1,taumelV:.58,kopf:1.3,schaedel:.12,dick:.84,wunde:.95,schwer:1,
  fress:[.42,.30,-.02],vor:.05,drohNick:.42,ohren:1,schwanz:-1.2,breit:.20,sturz:{lang:1.35,kipp:1.1,kopf:.15,beinM:1.2,beinR:1.2},
  spur:1,spurG:[.075,.018],huf:{n:'huf',z:3,max:1.1,a:.24,b:.08,k:1.3,r:.72},haar:[.10,.07,.05]},
 moschus:{name:'Moschusochse',leben:300,v:[1.05,3.0,10],sicht:65,nase:95,ohr:0.9,wut:0.6,reich:2.4,biss:42,dreh:1.7,beute:{fleisch:9,fell:5,knochen:4},
  verhalten:'wehrhaft',droh:{t:2.0,weit:26},stoss:{k:7.5,y:3},festAb:7,feuer:6,standhaft:1,frisst:1,anlauf:5,ep:55,
  wucht:.36,taumel:1.1,taumelV:.55,kopf:.9,schaedel:.45,dick:.80,wunde:.9,schwer:1,
  fress:[.24,.18,.02],vor:.04,drohNick:.38,ohren:1,schwanz:0,breit:.23,sturz:{lang:1.25,kipp:1.2,kopf:.14,beinM:1.2,beinR:1.3},
  spur:1,spurG:[.072,.018],huf:{n:'huf',z:3,max:1,a:.20,b:.07,k:1.2,r:.80},haar:[.16,.11,.08]},
 wildesel:{name:'Wildesel',glatt:1,leben:118,v:[1.25,4.4,15],sicht:130,nase:85,ohr:1.5,wut:0.05,reich:1.8,biss:22,dreh:2.5,beute:{fleisch:5,fell:2,knochen:3},
  verhalten:'beute',flucht:[13,.66,17,22],scheu:.80,leit:1,treibbar:1,frisst:1,anlauf:8,ep:32,
  wucht:.8,taumel:1,taumelV:.62,dick:1,wunde:1,
  fress:[1.22,.60,-.72],vor:.20,drohNick:.35,ohren:1,schwanz:-1.1,breit:.15,sturz:{lang:1.05,kipp:1,kopf:.14,beinM:1,beinR:1},
  spur:4,spurG:[.042,.020],huf:{n:'huf',z:3,max:1,a:.22,b:.07,k:1,r:1.08},haar:[.42,.35,.28]},
 kamel:{name:'Kamel',leben:230,v:[1.15,3.5,12.5],sicht:140,nase:95,ohr:1,wut:0.12,reich:2.4,biss:26,dreh:1.8,beute:{fleisch:11,fell:3,knochen:5},
  verhalten:'beute',flucht:[13,.64,16,22],scheu:.92,leit:1,treibbar:1,frisst:1,anlauf:6,ep:45,
  wucht:.5,taumel:1.15,taumelV:.58,dick:.95,wunde:1,
  fress:[1.35,.70,-.70],vor:.10,drohNick:.20,ohren:1,schwanz:-.9,breit:.17,sturz:{lang:1.2,kipp:1.1,kopf:.12,beinM:1.1,beinR:1.1},
  spur:3,spurG:[.105,0],huf:{n:'stampf',z:2,max:.5,a:.03,b:.035,k:1,r:1.7},haar:[.52,.38,.23]},
 strauss:{name:'Strauß',vogel:1,leben:92,v:[1.25,4.4,17],sicht:160,nase:12,ohr:.9,wut:.16,reich:2.0,biss:32,dreh:2.8,beute:{fleisch:6,fell:1,knochen:3},
  verhalten:'wehrhaft',droh:{t:1.3,weit:13},stoss:{k:6,y:2.6},festAb:5,feuer:8,frisst:1,anlauf:9,ep:32,
  wucht:1.0,taumel:.9,taumelV:.6,kopf:.35,dick:1,wunde:1,
  fress:[1.4,.8,-.9],vor:0,drohNick:0,ohren:0,schwanz:0,breit:.20,sturz:{lang:1.1,kipp:1,kopf:.05,beinM:.9,beinR:.9},
  spur:9,spurG:[.075,0],haar:[.24,.20,.17]},
 luchs:{name:'Luchs',leben:66,v:[1.2,3.4,13],sicht:125,nase:70,ohr:1.7,wut:0.35,reich:1.8,biss:17,dreh:3.6,beute:{fleisch:1,fell:3,knochen:1},
  verhalten:'beute',flucht:[6,.55,9,14],scheu:.90,raub:1,feuer:10,weicht:2,anlauf:10,ep:35,
  wucht:1.25,taumel:.5,taumelV:.6,dick:1,wunde:1,
  fress:[.55,.40,-.1],vor:.24,drohNick:-.25,ohren:1,schwanz:.3,breit:.125,sturz:{lang:1,kipp:1,kopf:.12,beinM:1,beinR:1},
  spur:2,spurG:[.052,0],haar:[.50,.40,.29],augen:[0.0320,0.8235,0.6450]},
 hyaene:{name:'Höhlenhyäne',leben:98,v:[1.4,3.9,12],sicht:100,nase:150,ohr:1.35,wut:1,reich:1.9,biss:19,dreh:3.1,beute:{fleisch:2,fell:2,knochen:2},
  verhalten:'wolf',raub:1,rudel:1,feuer:10,weicht:2,anlauf:6.5,ep:28,
  wucht:.95,taumel:.55,taumelV:.6,dick:1,wunde:1,
  fress:[.70,.48,-.05],vor:.24,drohNick:-.18,ohren:1,schwanz:-.7,breit:.145,sturz:{lang:1,kipp:1,kopf:.12,beinM:1,beinR:1},
  spur:2,spurG:[.060,0],haar:[.44,.35,.25],augen:[0.0293,0.8382,0.6610]},
 wfuchs:{name:'Wüstenfuchs',spalt:1,leben:14,v:[.9,2.6,9],sicht:60,nase:60,ohr:2,wut:0,dreh:4.6,beute:{fleisch:1,fell:1},
  verhalten:'beute',flucht:[5,.6,8,12],scheu:.75,anlauf:12,ep:8,
  wucht:2.2,taumel:.4,taumelV:.5,dick:1,wunde:.7,
  fress:[.62,.45,-.05],vor:.28,drohNick:-.25,ohren:1,schwanz:-.6,breit:.12,sturz:{lang:1,kipp:1,kopf:.12,beinM:1,beinR:1},
  spur:2,spurG:[.024,0],haar:[.66,.52,.36],augen:[0.0279,0.7510,0.5484]},
 vielfrass:{name:'Vielfraß',leben:92,v:[1.1,2.9,9.5],sicht:55,nase:160,ohr:1.1,wut:1,reich:1.5,biss:20,dreh:3.4,beute:{fleisch:1,fell:3,knochen:1},
  verhalten:'baer',kralle:.08,buesch:.6,droh:{t:1.8,weit:16},stoss:{k:2.5,y:1},raub:1,revier:34,feuer:7,weicht:1,frisst:1,anlauf:7,ep:35,
  wucht:1.0,taumel:.5,taumelV:.55,dick:.9,wunde:.9,
  fress:[.42,.30,.05],vor:.16,drohNick:-.30,ohren:1,schwanz:.4,breit:.20,sturz:{lang:1.1,kipp:1,kopf:.12,beinM:1.1,beinR:1.2},
  spur:5,spurG:[.062,0],haar:[.20,.13,.09],augen:[0.0328,0.6193,0.6563]},
 wildschwein:{name:'Wildschwein',leben:135,v:[1.1,3.3,11],sicht:45,nase:145,ohr:1.2,wut:0.6,reich:1.7,biss:28,dreh:2.6,beute:{fleisch:5,fell:2,knochen:2},
  buesch:.6,verhalten:'wehrhaft',/* verletzt entkommen: bleibt stehen und nimmt an, wer zu nah kommt (V17) */stellt:1,droh:{t:1.1,weit:20},stoss:{k:5,y:2.2},festAb:6,feuer:7,frisst:1,anlauf:8,ep:35,
  wucht:.7,taumel:.9,taumelV:.6,kopf:1.4,schaedel:.10,dick:.88,wunde:.95,
  fress:[.10,.12,.10],vor:.03,drohNick:.15,ohren:1,schwanz:.5,breit:.17,sturz:{lang:1.1,kipp:1,kopf:.14,beinM:1,beinR:1},
  spur:1,spurG:[.045,.012],huf:{n:'huf',z:3,max:.8,a:.10,b:.055,k:.7,r:1.1},haar:[.22,.18,.15]},
 // V15: leben am Ufer und im Wasser (uferwild.js)
 biber:{name:'Biber',flosser:1,koerper:'uferwild',paddel:.86,glanz:.6,buesch:.3,leben:34,v:[.45,1.0,2.6],schwimm:[.7,1.3,2.6],sicht:34,nase:45,ohr:1.4,wut:0,dreh:3.2,beute:{fleisch:2,fell:2,knochen:1},
  verhalten:'flosser',anlauf:6,ep:15,
  wucht:1.8,taumel:.4,taumelV:.5,dick:1,wunde:.7,
  fress:[.3,.2,.1],vor:.10,drohNick:0,ohren:0,schwanz:0,breit:.40,sturz:{lang:1,kipp:1,kopf:.12,beinM:1,beinR:1},
  spur:2,spurG:[.036,0],haar:[.34,.24,.16],augen:[0.0287,0.4108,0.5405]},
 otter:{name:'Otter',flosser:1,koerper:'uferwild',paddel:.76,glanz:.6,buesch:.3,leben:24,v:[.7,1.8,4.2],schwimm:[1.1,2.2,4.0],sicht:46,nase:45,ohr:1.4,wut:0,dreh:3.2,beute:{fleisch:1,fell:2},
  verhalten:'flosser',anlauf:6,ep:15,
  wucht:1.8,taumel:.4,taumelV:.5,dick:1,wunde:.7,
  fress:[.3,.2,.1],vor:.10,drohNick:0,ohren:0,schwanz:0,breit:.29,sturz:{lang:1,kipp:1,kopf:.12,beinM:1,beinR:1},
  spur:2,spurG:[.036,0],haar:[.30,.21,.15],augen:[0.0173,0.3417,0.5113]},
 mammut:{name:'Wollmammut',leben:950,v:[1.25,2.8,7.6],sicht:80,nase:120,ohr:.8,wut:.9,reich:4.2,biss:62,dreh:1.05,beute:{fleisch:30,fell:8,knochen:14},
  verhalten:'wehrhaft',droh:{t:2.3,weit:55},stoss:{k:9,y:4.5},feuer:0,standhaft:1,gross:1,frisst:1,anlauf:2.2,ep:120,
  wucht:.12,taumel:1.35,taumelV:.35,kopf:1.1,schaedel:.35,dick:.72,wunde:.7,schwer:1,
  fress:[.05,.05,.02],vor:.05,drohNick:.35,ohren:1,schwanz:.8,breit:.215,ruessel:1,sturz:{lang:1.7,kipp:1.7,kopf:.14,beinM:1.7,beinR:2},
  spur:3,spurG:[.21,0],huf:{n:'stampf',z:2,max:1.3,a:.45,b:.14,k:1,r:1},haar:[.20,.10,.05]},

 // ---- V5 ----
 pferd:{name:'Wildpferd',glatt:1,leben:125,v:[1.35,4.8,16],sicht:135,nase:95,ohr:1.35,wut:0,dreh:2.5,beute:{fleisch:5,fell:2,knochen:3},
  verhalten:'beute',flucht:[14,.68,18,24],scheu:.78,leit:1,treibbar:1,frisst:1,anlauf:8,ep:35,
  wucht:.75,taumel:1,taumelV:.62,dick:1,wunde:1,
  fress:[1.36,.62,-.85],vor:.24,drohNick:.35,ohren:1,schwanz:-1.15,breit:.15,sturz:{lang:1.1,kipp:1,kopf:.14,beinM:1,beinR:1},
  spur:4,spurG:[.052,.024],huf:{n:'huf',z:3,max:1.1,a:.24,b:.075,k:1.05,r:.94},haar:[.42,.27,.13]},
 nashorn:{name:'Wollnashorn',leben:620,v:[1.15,3.3,11.5],sicht:40,nase:150,ohr:1.05,wut:.95,reich:3.0,biss:56,dreh:1.35,beute:{fleisch:20,fell:5,knochen:8},
  buesch:.6,verhalten:'wehrhaft',droh:{t:1.7,weit:60},stoss:{k:9,y:4.2},festAb:10,feuer:0,standhaft:1,gross:1,revier:45,spuert:1,frisst:1,anlauf:3.4,ep:100,
  wucht:.18,taumel:1.2,taumelV:.40,kopf:1.2,schaedel:.25,dick:.76,wunde:.8,schwer:1,
  fress:[.24,.16,.10],vor:.05,drohNick:-.12,ohren:1,schwanz:-1.3,breit:.23,sturz:{lang:1.45,kipp:1.3,kopf:.14,beinM:1.5,beinR:1.6},
  spur:6,spurG:[.145,0],huf:{n:'stampf',z:2,max:1.2,a:.34,b:.10,k:1,r:1.22},haar:[.26,.14,.07]},
 baer:{name:'Höhlenbär',steht:1,leben:380,v:[1.15,3.4,12],sicht:70,nase:150,ohr:1.1,wut:1,reich:2.7,biss:44,dreh:2.3,beute:{fleisch:7,fell:5,knochen:5},
  verhalten:'baer',kralle:.12,buesch:.6,droh:{t:2.6,weit:34},stoss:{k:6,y:2.6},raub:1,gross:1,revier:40,feuer:7,weicht:1,frisst:1,anlauf:5,ep:110,
  wucht:.35,taumel:.9,taumelV:.55,kopf:1.7,schaedel:.10,dick:.85,wunde:.9,schwer:0,
  fress:[.42,.30,.05],vor:.16,drohNick:-.30,ohren:1,schwanz:.4,breit:.20,sturz:{lang:1.2,kipp:1,kopf:.14,beinM:1.2,beinR:1.4},
  spur:5,spurG:[.105,0],huf:{n:'stampf',z:2,max:.7,a:.05,b:.05,k:1,r:1.5},haar:[.17,.10,.06],augen:[.0645,.7025,.8200]},

 // ---- V14: Flossentiere der Eisküste. Verhalten und Bewegung in robben.js und flosser.js ----
 //  flosser 1, koerper Methode in Flosser, schwimm [ruhig, zuegig, Flucht] m/s, tran Fett fuer die Lampe, glanz nasses Fell
 robbe:{name:'Ringelrobbe',flosser:1,koerper:'robbe',glanz:.75,buesch:.25,leben:50,v:[.55,1.25,2.1],schwimm:[1.0,2.1,4.4],tran:2,sicht:62,nase:55,ohr:1.15,wut:0,dreh:2.1,beute:{fleisch:2,fell:1,knochen:1},
  verhalten:'flosser',anlauf:4,ep:22,
  wucht:.8,taumel:.4,taumelV:.6,dick:1,wunde:1,
  fress:[.1,.1,.1],vor:0,drohNick:0,ohren:0,schwanz:0,breit:.30,sturz:{lang:1,kipp:1,kopf:.14,beinM:1,beinR:1},
  spur:2,spurG:[.05,0],haar:[.36,.33,.29]},
 walross:{name:'Walross',flosser:1,koerper:'walross',glanz:.35,buesch:.2,leben:430,v:[.45,1.05,2.6],schwimm:[.9,1.9,4.1],tran:6,sicht:46,nase:80,ohr:.95,wut:.8,reich:2.05,biss:46,dreh:1.25,beute:{fleisch:12,fell:4,knochen:6},
  verhalten:'flosser',droh:{t:3.0,weit:7.5},stoss:{k:6,y:2.4},feuer:0,gross:1,anlauf:3,ep:90,
  wucht:.22,taumel:.8,taumelV:.6,kopf:1.3,schaedel:.20,dick:.78,wunde:.8,schwer:1,
  fress:[.1,.1,.1],vor:0,drohNick:0,ohren:0,schwanz:0,breit:.36,sturz:{lang:1.3,kipp:1,kopf:.14,beinM:1,beinR:1},
  spur:3,spurG:[.10,0],haar:[.34,.24,.17]},

 // Menschen: Koerperwerte fuer Treffer und Haltung; nie zerlegt, keine Beute, keine Erfahrung
 jaeger:{name:'Mensch',mensch:1,leben:100,v:[1.5,3.4,6.4],sicht:90,nase:0,ohr:1,wut:0,reich:1.9,biss:0,dreh:5,
  ep:0,wucht:1,taumel:0,taumelV:.6,dick:.42,wunde:.55,
  fress:[.15,.1,.1],vor:.05,drohNick:.35,ohren:1,schwanz:.8,breit:.15}};

// Schaden je Koerperstelle
export const ZONE={Kopf:2.6,Herz:3.2,Hals:1.6,Brust:1.05,'Rücken':.85,Bauch:.8,Keule:.55,Bein:.4};
// am Menschen: Grundwert ist der Schaden des Geschosses (Pfeil etwa 36, Speer 92) gegen 100 Leben
export const ZONE_MENSCH={Kopf:2.2,Herz:2.4,Hals:1.9,Brust:1.05,'Rücken':1,Bauch:.9,Keule:.6,Bein:.42,Arm:.34};

// Trefferkoerper des Rumpfs in Schulterhoehen: Knochen, y, z, Halbachsen x y z
export const LEIB={
 hirsch:[['brust',.725,.17,.165,.235,.33],['lende',.735,-.10,.155,.20,.30],['becken',.785,-.34,.135,.17,.22],['brust',.93,.21,.07,.10,.23]],
 rentier:[['brust',.70,.16,.18,.25,.33],['lende',.69,-.12,.175,.225,.32],['becken',.77,-.36,.15,.185,.22],['brust',.89,.20,.08,.10,.22]],
 wisent:[['brust',.66,.17,.205,.30,.30],['brust',.89,.20,.095,.17,.25],['lende',.615,-.13,.185,.215,.33],['becken',.625,-.40,.15,.175,.20]],
 wolf:[['brust',.75,.18,.13,.205,.30],['lende',.80,-.13,.115,.15,.31],['becken',.82,-.42,.11,.145,.19]],
 loewe:[['brust',.71,.18,.145,.20,.32],['lende',.735,-.16,.13,.165,.34],['becken',.775,-.47,.125,.155,.20]],
 saebel:[['brust',.70,.17,.170,.255,.34],['lende',.69,-.16,.145,.165,.33],['becken',.70,-.45,.135,.155,.18]],
 krokodil:[['brust',.25,.42,.27,.20,.44],['lende',.25,-.18,.285,.205,.46],['becken',.25,-.80,.24,.17,.42],['schw1',.21,-1.45,.13,.12,.42]],
 gazelle:[['brust',.757,.20,.116,.223,.32],['lende',.757,-.12,.130,.192,.32],['becken',.800,-.38,.107,.145,.21]],
 saiga:[['brust',.729,.20,.147,.230,.33],['lende',.733,-.12,.161,.211,.33],['becken',.777,-.39,.127,.164,.21]],
 steinbock:[['brust',.691,.20,.167,.248,.32],['lende',.689,-.12,.182,.235,.32],['becken',.725,-.39,.143,.192,.21]],
 auerochse:[['brust',.691,.20,.184,.282,.33],['lende',.687,-.14,.190,.257,.33],['becken',.721,-.41,.149,.203,.22]],
 moschus:[['brust',.656,.19,.225,.320,.33],['lende',.605,-.14,.235,.300,.33],['becken',.620,-.41,.190,.240,.22]],
 wildesel:[['brust',.754,.21,.137,.212,.31],['lende',.772,-.11,.153,.200,.31],['becken',.811,-.37,.131,.167,.21]],
 kamel:[['brust',.731,.21,.153,.224,.31],['lende',.754,-.10,.172,.240,.31],['becken',.773,-.36,.131,.186,.20],['lende',1.08,-.045,.085,.13,.18]],
 strauss:[['brust',.835,.20,.185,.195,.30],['lende',.845,-.10,.215,.225,.32],['becken',.870,-.32,.160,.170,.22]],
 luchs:[['brust',.734,.21,.127,.210,.32],['lende',.755,-.12,.128,.192,.32],['becken',.802,-.39,.106,.162,.21]],
 hyaene:[['brust',.730,.21,.138,.238,.32],['lende',.697,-.11,.141,.195,.32],['becken',.690,-.37,.112,.141,.21]],
 wfuchs:[['brust',.761,.19,.125,.215,.33],['lende',.784,-.14,.122,.180,.33],['becken',.811,-.41,.105,.150,.22]],
 vielfrass:[['brust',.669,.19,.206,.310,.34],['lende',.606,-.15,.221,.257,.34],['becken',.615,-.43,.192,.199,.22]],
 wildschwein:[['brust',.684,.20,.161,.309,.32],['lende',.690,-.12,.165,.297,.32],['becken',.704,-.38,.132,.224,.21]],
 otter:[['brust',.628,.31,.273,.349,.70],['lende',.628,-.39,.296,.372,.70],['becken',.634,-.97,.253,.325,.46]],
 biber:[['brust',.598,.22,.348,.474,.56],['lende',.608,-.33,.401,.540,.56],['becken',.550,-.79,.343,.460,.36]],
 mammut:[['brust',.62,.14,.215,.29,.27],['brust',.86,.17,.115,.14,.21],['lende',.565,-.12,.21,.255,.28],['becken',.555,-.31,.185,.215,.17],['kopf',.90,.49,.13,.19,.13]],
 pferd:[['brust',.745,.17,.145,.215,.30],['brust',.91,.25,.055,.09,.18],['lende',.765,-.10,.15,.195,.30],['becken',.815,-.37,.135,.175,.20]],
 nashorn:[['brust',.64,.09,.235,.30,.33],['brust',.89,.28,.08,.11,.22],['lende',.60,-.14,.235,.265,.33],['becken',.64,-.45,.20,.24,.21]],
 baer:[['brust',.665,.11,.20,.295,.33],['brust',.90,.25,.08,.11,.21],['lende',.605,-.15,.22,.265,.32],['becken',.625,-.42,.19,.22,.20]],
 robbe:[['brust',.33,.20,.38,.32,.38],['lende',.31,-.22,.36,.30,.38],['becken',.26,-.68,.25,.21,.42]],
 walross:[['brust',.47,.16,.44,.45,.37],['lende',.40,-.28,.44,.40,.42],['becken',.33,-.72,.33,.29,.37]],
 jaeger:[['brust',1.30,0,.165,.20,.115],['lende',1.13,0,.145,.13,.105],['becken',.96,0,.165,.13,.115]]};
// Radien der Kapseln: Halsansatz, Hals, Kopf, Beine
export const HALS={hirsch:[.13,.09,.075,.035],rentier:[.16,.115,.08,.042],wisent:[.19,.155,.13,.052],wolf:[.14,.12,.09,.042],loewe:[.165,.14,.11,.05],saebel:[.185,.155,.12,.058],krokodil:[.19,.155,.125,.055],
 gazelle:[.145,.078,.060,.034],saiga:[.177,.117,.068,.034],steinbock:[.199,.139,.070,.050],auerochse:[.230,.170,.095,.045],moschus:[.249,.192,.105,.055],wildesel:[.181,.109,.092,.040],kamel:[.167,.080,.060,.041],strauss:[.075,.036,.040,.022],luchs:[.184,.135,.114,.054],hyaene:[.200,.147,.095,.054],
 wfuchs:[.169,.120,.106,.049],vielfrass:[.229,.175,.126,.060],wildschwein:[.262,.185,.102,.046],otter:[.268,.203,.148,.060],biber:[.327,.243,.152,.060],
 mammut:[.20,.18,.001,.08],
 pferd:[.165,.115,.085,.04],nashorn:[.22,.17,.13,.055],baer:[.22,.17,.125,.05],robbe:[.25,.19,.125,.055],walross:[.34,.24,.165,.085],jaeger:[.065,.065,.105,.050]};

// V22: die Tiere des Regenwalds stehen in einer eigenen Datei und haengen hinten an, damit die Nummern der alten Arten bleiben
Object.assign(WERTE,WALD,NORD);Object.assign(LEIB,LEIBW,LEIBN);Object.assign(HALS,HALSW,HALSN);
// Liste der Tierarten ohne den Menschen
export const TIERE=Object.keys(WERTE).filter(a=>!WERTE[a].mensch);
