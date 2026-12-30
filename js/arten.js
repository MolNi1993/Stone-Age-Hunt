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
  spur:2,spurG:[.055,0],haar:[.50,.38,.22],augen:[.0394,.8514,.785]},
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
 baer:{name:'Höhlenbär',leben:380,v:[1.15,3.4,12],sicht:70,nase:150,ohr:1.1,wut:1,reich:2.7,biss:44,dreh:2.3,beute:{fleisch:7,fell:5,knochen:5},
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
 mammut:[['brust',.62,.14,.215,.29,.27],['brust',.86,.17,.115,.14,.21],['lende',.565,-.12,.21,.255,.28],['becken',.555,-.31,.185,.215,.17],['kopf',.90,.49,.13,.19,.13]],
 pferd:[['brust',.745,.17,.145,.215,.30],['brust',.91,.25,.055,.09,.18],['lende',.765,-.10,.15,.195,.30],['becken',.815,-.37,.135,.175,.20]],
 nashorn:[['brust',.64,.09,.235,.30,.33],['brust',.89,.28,.08,.11,.22],['lende',.60,-.14,.235,.265,.33],['becken',.64,-.45,.20,.24,.21]],
 baer:[['brust',.665,.11,.20,.295,.33],['brust',.90,.25,.08,.11,.21],['lende',.605,-.15,.22,.265,.32],['becken',.625,-.42,.19,.22,.20]],
 robbe:[['brust',.33,.20,.38,.32,.38],['lende',.31,-.22,.36,.30,.38],['becken',.26,-.68,.25,.21,.42]],
 walross:[['brust',.47,.16,.44,.45,.37],['lende',.40,-.28,.44,.40,.42],['becken',.33,-.72,.33,.29,.37]],
 jaeger:[['brust',1.30,0,.165,.20,.115],['lende',1.13,0,.145,.13,.105],['becken',.96,0,.165,.13,.115]]};
// Radien der Kapseln: Halsansatz, Hals, Kopf, Beine
export const HALS={hirsch:[.13,.09,.075,.035],rentier:[.16,.115,.08,.042],wisent:[.19,.155,.13,.052],wolf:[.14,.12,.09,.042],loewe:[.165,.14,.11,.05],mammut:[.20,.18,.001,.08],
 pferd:[.165,.115,.085,.04],nashorn:[.22,.17,.13,.055],baer:[.22,.17,.125,.05],robbe:[.25,.19,.125,.055],walross:[.34,.24,.165,.085],jaeger:[.065,.065,.105,.050]};

// Liste der Tierarten ohne den Menschen
export const TIERE=Object.keys(WERTE).filter(a=>!WERTE[a].mensch);
