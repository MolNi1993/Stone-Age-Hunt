// Stammtafel: alles, was einen Stamm ausmacht, an einer Stelle. Reine Daten, laeuft auch in node.
// Das Tal kennt drei fremde Staemme, das Weite Land elf. Ein neuer Stamm braucht hier einen Eintrag, dazu Texte (bau/v10/texte5/staemme10) und ein Zeichen (zeichen5.js)
import {WEIT,SITZ} from './modus.js';
const paar=(a,b)=>a<b?a+'|'+b:b+'|'+a;

// art: der alte Nachbar, dem ein neuer Stamm in Tageslauf, Lagerbau und Redeweise am naechsten ist; was hier oder in den Texten fehlt, kommt von dort
// ort [x,z], tor: Richtung des Lagertors, hoehe: so hoch wird der Platz geebnet (nur ausserhalb des Tals)
// wesen: stunden des Aufbruchs, lust auf Angriff, treff, wucht, fern: schiesst oder wirft zuerst, ernte, heil, mag: Lieblingsgabe
// redet: Redeweise, wenn sie von der art abweicht
// treu: haelt Buendnisse, offen: schliesst gern welche, sanft: Grundstimmung gegen andere, nacht: kommt leise im Dunkeln
// waffen: der Reihe nach verteilt. kind: Aussicht auf ein Kind je Tag und Paar
// farbe: auf Haut und Karte, schild: im dunklen Bild. ufer: Lager am Wasser mit Booten. spiegel: Grundriss gespiegelt, zelt: Faktor auf Breite und Hoehe der Zelte
export const TAFEL={
 clan:{art:'clan',farbe:'#8e2c14',schild:'#ffd08a',ort:[75.64,70],wesen:{stunden:[8,14],lust:0,treff:.31,wucht:1,fern:1,ernte:1,heil:1.2,mag:null},treu:.8,offen:.5,sanft:0,kind:.07},
 raben:{art:'raben',farbe:'#1c1614',schild:'#9aa3b5',ort:[-242,-170],wesen:{stunden:[20.5,26],lust:1,treff:.34,wucht:.88,fern:1,ernte:1,heil:1,mag:'schmuck'},treu:.5,offen:.4,sanft:-20,nacht:1,kind:.12},
 baeren:{art:'baeren',farbe:'#7a4310',schild:'#d98a4a',ort:[376,-158],wesen:{stunden:[8,14],lust:1,treff:.33,wucht:1.18,fern:0,ernte:1.05,heil:1,mag:'fleisch'},treu:.9,offen:.4,sanft:-14,kind:.12},
 otter:{art:'otter',farbe:'#3d5a5f',schild:'#7fc0cc',ufer:1,ort:[34,562],wesen:{stunden:[7,11],lust:.45,treff:.32,wucht:.92,fern:0,ernte:1.25,heil:1.7,mag:'fell'},treu:.6,offen:.9,sanft:6,kind:.12},
 // ---- nur im Weiten Land, je einer in jeder Gegend rund um das Tal ----
 luchse:{art:'raben',farbe:'#6b5a24',schild:'#c9b469',spiegel:1,zelt:[1,.94],gegend:'urwald',ort:[157,-1149],tor:-.19,hoehe:7,wesen:{stunden:[16.5,20],lust:.55,treff:.36,wucht:.9,fern:1,ernte:1.05,heil:1,mag:'fell'},treu:.75,offen:.35,sanft:-8,kind:.12,waffen:['bogen','bogen','speer']},
 fuechse:{art:'raben',farbe:'#a34a16',schild:'#f0894a',zelt:[.95,1.05],gegend:'felsenmeer',ort:[1532,-979],tor:-2.16,hoehe:19.4,wesen:{stunden:[19.5,25],lust:.8,treff:.33,wucht:.9,fern:1,ernte:1.1,heil:1,mag:'schmuck'},treu:.2,offen:.9,sanft:-6,nacht:1,kind:.12,waffen:['bogen','axt','speer']},
 adler:{art:'baeren',redet:'raben',farbe:'#4a4a58',schild:'#c8cdd8',spiegel:1,zelt:[.93,1.12],gegend:'hochland',ort:[1036,194],tor:-2.94,hoehe:142.3,wesen:{stunden:[6,9.5],lust:.7,treff:.36,wucht:1,fern:1,ernte:.95,heil:1,mag:'schmuck'},treu:.95,offen:.3,sanft:-8,kind:.12,waffen:['speer','speer','bogen']},
 kraniche:{art:'otter',farbe:'#5f6f7a',schild:'#b9cbd6',spiegel:1,zelt:[.98,1.1],gegend:'moor',ort:[1549,1537],tor:-2.55,hoehe:2.4,wesen:{stunden:[7,11],lust:.15,treff:.30,wucht:.85,fern:0,ernte:1.15,heil:2,mag:'kraut'},treu:.8,offen:.8,sanft:16,kind:.12,waffen:['speer']},
 biber:{art:'otter',farbe:'#54391f',schild:'#b98d5c',ufer:1,spiegel:1,zelt:[1.05,.9],gegend:'see',ort:[-438,1641],tor:-2.35,hoehe:2.4,wesen:{stunden:[8,12],lust:.25,treff:.31,wucht:1,fern:0,ernte:1.3,heil:1.1,mag:'fleisch'},treu:.85,offen:.7,sanft:10,kind:.12,waffen:['axt','speer','axt']},
 wisente:{art:'baeren',farbe:'#3a2a20',schild:'#c08a5e',zelt:[1.06,.96],gegend:'steppe',ort:[-1293,1268],tor:3.14,hoehe:8.9,wesen:{stunden:[8,14],lust:.85,treff:.32,wucht:1.2,fern:0,ernte:1.15,heil:1,mag:'kraut'},treu:.7,offen:.5,sanft:-10,kind:.14,waffen:['keule','speer','keule']},
 woelfe:{art:'raben',redet:'baeren',farbe:'#454a4d',schild:'#a7b0b4',zelt:[1.02,.92],gegend:'schlucht',ort:[-1541,25],tor:-2.55,hoehe:2.9,wesen:{stunden:[21,26.5],lust:1.2,treff:.35,wucht:1.05,fern:0,ernte:.95,heil:.95,mag:'fleisch'},treu:.45,offen:.55,sanft:-32,nacht:1,kind:.13,waffen:['speer','axt','speer']},
 steinboecke:{art:'baeren',farbe:'#6e6455',schild:'#d6c8ae',spiegel:1,zelt:[.96,.98],gegend:'gebirge',ort:[-1399,-1273],tor:1.77,hoehe:125.4,wesen:{stunden:[9,14],lust:.3,treff:.33,wucht:1.1,fern:1,ernte:.95,heil:1,mag:'fell'},treu:.9,offen:.25,sanft:-2,kind:.12,waffen:['speer','keule','bogen']}};

// Auf einem Sitz: der eigene Clan am Platz des Stamms, dort im Tal der des Gastgebers
if(SITZ)for(const k of['ort','tor','hoehe','gegend']){const a=TAFEL.clan,b=TAFEL[SITZ],x=a[k];a[k]=b[k];b[k]=x}

export const ALT=['raben','baeren','otter'],NEU=['luchse','fuechse','adler','kraniche','biber','wisente','woelfe','steinboecke'];
// Die fremden Staemme dieses Modus, in fester Reihenfolge: an ihr haengt der Zufall alter Spielstaende
export const FREMDE=WEIT?[...ALT,...NEU]:ALT;
export const artVon=s=>TAFEL[s]?.art||'clan';
export const ORTE=Object.fromEntries(['clan',...FREMDE].map(s=>[s,TAFEL[s].ort]));

// ---- Beziehungen: [Anfang, Ruhelage, nach einem Neubeginn] ----
// Alte Freundschaften und Fehden; was nicht hier steht, ergibt sich aus der Grundstimmung der beiden (sanft) und daraus, ob sie Nachbarn sind
const PAARE={'baeren|raben':[-75,-75,-45],'otter|raben':[-35,-40,-28],'baeren|otter':[-10,-16,-5],'clan|raben':[-30,-42,-14],'baeren|clan':[-15,-27,-6],'clan|otter':[10,6,8],
 'wisente|woelfe':[-75,-72,-40],'adler|fuechse':[-62,-58,-30],'luchse|raben':[-45,-42,-20],'kraniche|woelfe':[-30,-30,-15],'biber|wisente':[-28,-24,-10],'steinboecke|woelfe':[-40,-36,-18],'fuechse|luchse':[-24,-22,-10],
 'biber|otter':[34,28,16],'biber|kraniche':[38,34,20],'kraniche|otter':[26,24,14],'baeren|steinboecke':[24,20,10],'adler|baeren':[18,14,8],'adler|steinboecke':[14,12,6],'raben|woelfe':[20,16,6],'fuechse|raben':[14,10,4],'luchse|steinboecke':[20,16,8],'baeren|wisente':[10,8,2],
 'clan|luchse':[-4,-8,0],'adler|clan':[-10,-14,-4],'clan|kraniche':[12,10,8],'biber|clan':[8,6,6],'clan|wisente':[-12,-16,-6],'clan|woelfe':[-32,-38,-16],'clan|fuechse':[-2,-10,0],'clan|steinboecke':[-6,-8,0]};
const NACHBAR=1150;
function paarung(a,b){
 const p=PAARE[paar(a,b)];if(p)return p;
 const A=TAFEL[a],B=TAFEL[b],nah=Math.hypot(A.ort[0]-B.ort[0],A.ort[1]-B.ort[1])<NACHBAR,r=Math.round((A.sanft+B.sanft)*.6-(nah?8:0));
 return[r,r,Math.round(r*.6)]}
const alle=i=>{const o={},L=['clan',...FREMDE];
 // zuerst die sechs alten Paare in ihrer Reihenfolge, dann der Rest
 for(const p in PAARE){const[a,b]=p.split('|');if(L.includes(a)&&L.includes(b))o[p]=PAARE[p][i]}
 for(let x=0;x<L.length;x++)for(let y=x+1;y<L.length;y++)o[paar(L[x],L[y])]??=paarung(L[x],L[y])[i];
 return o};
export const BEZ_ANFANG=alle(0),BEZ_RUHE=alle(1),BEZ_NEU=alle(2);

// ---- Gruendung: Geschlecht, Alter, Amt, Kraft, Mut, Partner (Platz), Eltern (Plaetze); der erste fuehrt ----
export const GRUENDER={
 raben:[['f',37,'kampf',.6,.75,1],['m',39,'jagd',.6,.55,0],['m',24,'kampf',.65,.7,3],['f',26,'kampf',.55,.65,2],['m',31,'kampf',.7,.6],['m',22,'kampf',.6,.65],['f',58,'heilkunde',.3,.5],['m',9,null,.5,.6,,[0,1]],['f',5,null,.5,.6,,[2,3]]],
 baeren:[['m',45,'kampf',.85,.85,1],['f',41,'feuer',.55,.6,0],['m',28,'kampf',.8,.75,3],['f',25,'kampf',.6,.7,2],['m',33,'kampf',.85,.7],['m',21,'kampf',.75,.8,,[0,1]],['m',57,'steinschlag',.5,.6],['f',11,null,.6,.7,,[0,1]]],
 otter:[['f',42,'jagd',.5,.6,1],['m',44,'kampf',.6,.5,0],['m',27,'kampf',.6,.5,3],['f',24,'kampf',.5,.5,2],['f',30,'kampf',.5,.55],['m',34,'heilkunde',.5,.45],['m',7,null,.5,.5,,[0,1]]],
 luchse:[['m',36,'jagd',.6,.7,1],['f',34,'jagd',.55,.7,0],['f',29,'kampf',.6,.65,3],['m',27,'kampf',.65,.6,2],['f',22,'jagd',.5,.7],['m',56,'heilkunde',.35,.5],['f',10,null,.5,.6,,[0,1]],['m',4,null,.5,.6,,[2,3]]],
 fuechse:[['f',40,'kampf',.5,.7,1],['m',37,'jagd',.6,.55,0],['m',26,'kampf',.65,.6],['m',30,'kampf',.6,.55,4],['f',28,'sammeln',.5,.5,3],['f',21,'kampf',.55,.65],['m',12,null,.5,.6,,[0,1]],['f',6,null,.5,.5,,[3,4]]],
 adler:[['m',49,'kampf',.75,.9,1],['f',45,'heilkunde',.5,.7,0],['f',27,'kampf',.65,.85,3],['m',29,'kampf',.75,.8,2],['m',23,'jagd',.7,.8,,[0,1]],['f',33,'jagd',.6,.75],['m',61,'steinschlag',.4,.7],['f',8,null,.5,.7,,[2,3]]],
 kraniche:[['f',53,'heilkunde',.4,.6],['f',35,'heilkunde',.45,.5,2],['m',38,'jagd',.6,.5,1],['m',26,'kampf',.6,.5,4],['f',25,'sammeln',.5,.45,3],['m',31,'kampf',.6,.45],['f',9,null,.5,.5,,[1,2]],['m',5,null,.5,.5,,[3,4]]],
 biber:[['m',47,'steinschlag',.75,.6,1],['f',43,'feuer',.55,.55,0],['m',30,'kampf',.75,.55,3],['f',28,'sammeln',.55,.5,2],['m',24,'kampf',.7,.55,,[0,1]],['f',32,'heilkunde',.5,.5],['m',11,null,.6,.5,,[0,1]],['f',4,null,.5,.5,,[2,3]]],
 wisente:[['f',44,'kampf',.7,.8,1],['m',46,'kampf',.85,.75,0],['m',32,'kampf',.85,.7,3],['f',30,'jagd',.6,.65,2],['m',25,'kampf',.8,.7,5],['f',23,'kampf',.6,.65,4],['m',21,'jagd',.75,.7,,[0,1]],['m',59,'heilkunde',.5,.55],['f',12,null,.6,.6,,[0,1]],['m',6,null,.6,.6,,[2,3]]],
 woelfe:[['m',34,'kampf',.8,.85,1],['f',32,'kampf',.65,.85,0],['m',28,'kampf',.75,.8],['m',25,'kampf',.75,.75,4],['f',24,'kampf',.6,.8,3],['f',29,'jagd',.6,.75],['m',52,'jagd',.6,.7],['m',10,null,.6,.7,,[0,1]],['f',3,null,.5,.7,,[3,4]]],
 steinboecke:[['f',50,'steinschlag',.6,.75,1],['m',51,'jagd',.65,.65,0],['m',27,'kampf',.75,.7,3],['f',26,'jagd',.6,.7,2],['m',35,'kampf',.8,.65],['f',22,'kampf',.6,.7,,[0,1]],['m',7,null,.5,.6,,[2,3]]]};

// ---- Handel: gib und nimm sind Waren aus dem Beutel; fisch sind Mahlzeiten ----
export const TAUSCH={
 raben:[{gib:{fleisch:2},nimm:{pfeile:6}},{gib:{knochen:3},nimm:{harz:3}},{gib:{fell:2},nimm:{schmuck:1}}],
 baeren:[{gib:{kraut:3},nimm:{fell:2}},{gib:{fleisch:3},nimm:{schmuck:1}},{gib:{fell:1},nimm:{harz:2}}],
 otter:[{gib:{fell:1},nimm:{fisch:4}},{gib:{knochen:2},nimm:{fisch:3}},{gib:{kraut:3},nimm:{pfeile:6}},{gib:{fleisch:3},nimm:{schmuck:1}}],
 luchse:[{gib:{fleisch:2},nimm:{pfeile:7}},{gib:{stein:3},nimm:{harz:3}},{gib:{schmuck:1},nimm:{fell:3}}],
 fuechse:[{gib:{fleisch:2},nimm:{stein:4}},{gib:{fell:2},nimm:{schmuck:1}},{gib:{harz:2},nimm:{pfeile:6}},{gib:{kraut:3},nimm:{knochen:3}}],
 adler:[{gib:{fleisch:3},nimm:{pfeile:9}},{gib:{harz:2},nimm:{stein:3}},{gib:{fell:2},nimm:{schmuck:1}}],
 kraniche:[{gib:{fell:1},nimm:{kraut:4}},{gib:{fleisch:2},nimm:{kraut:5}},{gib:{knochen:2},nimm:{fisch:3}}],
 biber:[{gib:{fell:1},nimm:{fisch:4}},{gib:{stein:2},nimm:{harz:3}},{gib:{kraut:3},nimm:{fell:2}}],
 wisente:[{gib:{kraut:3},nimm:{fleisch:3}},{gib:{stein:2},nimm:{fell:2}},{gib:{schmuck:1},nimm:{fell:3}}],
 woelfe:[{gib:{fleisch:3},nimm:{fell:2}},{gib:{harz:2},nimm:{knochen:4}}],
 steinboecke:[{gib:{fleisch:2},nimm:{stein:4}},{gib:{kraut:3},nimm:{knochen:4}},{gib:{fell:2},nimm:{schmuck:1}}]};

// ---- Namen: erfunden, kurz, in allen Sprachen sprechbar (die alten vier stehen in personen.js) ----
export const NAMEN_NEU={
 luchse:{f:'Silva Rinka Yssa Leska Mirka Tavi Fenja Ylva Kaska Risna Selka Vinja Aska Liska Nessa Tirsa Jaska Oska',m:'Lysko Rinko Velsko Tavo Silvo Yaro Kesko Finjo Rasto Tirko Lesko Mirro Jorsko Askan Selko Vinko Oskan Risto'},
 fuechse:{f:'Rena Vixa Fira Rusa Zinna Kitta Rossa Tikka Finka Ziva Rikka Pira Rufa Yenna Mikka Sikka Vinna Lixa',m:'Renko Vixo Firro Rusko Zinno Kitto Rosko Tikko Finko Zivo Rikko Pirro Rufo Yenno Mikko Sikko Vinno Lixo'},
 adler:{f:'Arna Orla Hedra Svea Talva Ariva Yrsa Eska Alura Norra Hilda Thora Vigda Aura Erna Solva Runa Idra',m:'Arn Orlo Hedro Svarn Talvo Arivo Eskar Aluro Norro Hildo Thoro Vigo Auro Erno Solvo Runar Idro Halden'},
 kraniche:{f:'Lelia Noema Isalu Amala Seluna Oluna Miala Elama Naluna Wilea Ulana Iluna Samea Lioma Amea Noluna Velia Ylama',m:'Lelio Noemo Isalo Amalo Selun Olun Mialo Elamo Nalun Wileo Ulano Ilun Sameo Liomo Ameo Nolun Velio Ylamo'},
 biber:{f:'Bodila Nalda Dumma Holda Rolla Bibba Wanda Tolla Modda Lodda Hedda Gudda Rodda Nolda Babba Dorda Wolda Bolla',m:'Bodo Naldo Dumbo Holdo Rollo Bibbo Wando Tollo Moddo Loddo Heddo Guddo Roddo Noldo Babbo Dordo Woldo Bollo'},
 wisente:{f:'Urda Wisa Horna Gerda Stura Thurga Wenda Mursa Grala Hurda Branda Tessa Orda Wulfa Garda Rumma Sturda Hersa',m:'Urdo Wiso Horno Gerdo Sturn Thurgo Wendo Murso Gralo Hurdo Brando Tesso Ordo Bullo Gardo Rummo Sturdo Herso'},
 woelfe:{f:'Skolla Ulva Garma Fenra Hatta Varka Grisa Raska Ylga Freka Morga Varda Skadra Ulga Harka Vargha Greta Losna',m:'Skoll Ulvo Garm Fenro Hatto Varko Griso Ravko Ylgo Freko Morgu Vardo Skadro Ulgo Harko Vargo Greto Losno'},
 steinboecke:{f:'Kapra Petra Alma Berga Ibra Klippa Grana Tinna Firna Senna Zacka Halla Kolma Granda Steina Marla Bertha Orna',m:'Kapro Petro Almo Bergo Ibro Klippo Grano Tinno Firno Senno Zacko Hallo Kolmo Grando Steino Marlo Berto Orno'}};
