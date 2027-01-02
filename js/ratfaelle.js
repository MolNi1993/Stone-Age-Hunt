// 38 weitere Faelle fuer den Rat am Feuer (V22), zusammen mit rat.js sind es 50. Gleicher Aufbau wie dort:
// v: wie eine Wahl den vier Wesensarten gefaellt [mutig,grosszuegig,stolz,neugierig]; fuer: wessen Seite; k: Preis in Dingen, m: in Mahlzeiten; tu(E): Folgen.
// wann: nur dann kommt der Fall vor; alt: die aeltere der beiden Personen klagt. W(): Zugriff auf das Spiel (erst beim Rat), eigen(d): Wesen eines Menschen
import {istErwachsen} from './personen.js';
export const mehr=(W,eigen)=>{
 const kinder=()=>Object.values(W().v5().leute).some(d=>d.stamm==='clan'&&!d.tot&&!istErwachsen(d)),schnee=()=>W().S.Uhr.schnee>.35,gruen=()=>!(W().S.Uhr.schnee>.15);
 const gluck=(E,p,gut,schlecht)=>{const g=Math.random()<p;E.wie=g?'gut':'schlecht';(g?gut:schlecht)()};
 const fuer=(s,v)=>({v,fuer:s,tu(E){const o=s==='a'?'b':'a';E.zu(s,5);E.zu(o,-4);E.groll(o,.9)}});
 const viel=n=>()=>W().D.v.vorrat>=n,nachbar=(a,b)=>n=>n>a&&n<b;
 return{
 // ---- zwischen zweien ----
 hund:{zwei:1,wahl:{behalten:{m:3,v:[.5,.6,0,.8],fuer:'a',tu(E){E.zu('a',5);E.zu('b',-3);E.groll('b',.6);E.alle(1,A=>A[3]>.3)}},freilassen:{v:[-.5,-.3,0,-.7],fuer:'b',tu(E){E.zu('b',4);E.zu('a',-4);E.groll('a',.9)}},rand:{v:[-.1,.3,-.4,.4],tu(E){E.zu('a',2);E.zu('b',1)}}}},
 axt:{zwei:1,wahl:{ersetzen:{v:[.1,-.6,.5,-.2],fuer:'a',tu(E){E.zu('a',4);E.zu('b',-3);E.groll('b',.6);E.ding('stein',2)}},vergeben:{v:[-.1,.8,-.5,0],fuer:'b',tu(E){E.zu('b',4);E.zu('a',-3);E.groll('a',.7)}},bauen:{k:{stein:2},v:[0,.5,-.4,.5],tu(E){E.zu('a',3);E.zu('b',3);E.groll('a',-.5);E.groll('b',-.5)}}}},
 lied:{zwei:1,wahl:{familie:{v:[0,-.5,.7,-.8],fuer:'a',tu(E){E.zu('a',5);E.zu('b',-3);E.groll('b',.6)}},alle:{v:[.1,.8,-.5,.2],fuer:'b',tu(E){E.zu('b',4);E.zu('a',-4);E.groll('a',.8);E.alle(1,A=>A[1]>.3)}},neu:{v:[.2,.2,-.2,.9],tu(E){E.zu('b',2);E.zu('a',1);E.alle(1)}}}},
 zeltplatz:{zwei:1,alt:1,wahl:{a:fuer('a',[-.1,.6,-.3,-.3]),b:fuer('b',[.1,-.4,.4,-.1]),wechsel:{v:[0,.4,-.5,.4],tu(E){E.zu('a',2);E.zu('b',1)}}}},
 geheim:{zwei:1,wahl:{sagen:{v:[.1,.5,-.3,.2],fuer:'a',tu(E){E.vorrat(7);E.zu('a',3);E.zu('b',-4);E.groll('b',.9)}},behalten:{v:[0,-.6,.6,-.4],fuer:'b',tu(E){E.zu('b',5);E.zu('a',-3);E.groll('a',.5)}},zeigen:{v:[-.1,.5,-.2,.7],tu(E){E.vorrat(3);E.zu('a',3);E.zu('b',1)}}}},
 lehre:{zwei:1,wann:kinder,wahl:{a:fuer('a',[-.4,.1,0,-.6]),b:fuer('b',[.6,0,.3,.6]),beide:{v:[0,.6,-.5,.2],tu(E){for(const x of'ab')if(eigen(E[x])[2]>.4)E.zu(x,-1);else E.zu(x,3)}}}},
 wette:{zwei:1,wahl:{zahlen:{v:[.2,-.4,.7,-.2],fuer:'a',tu(E){E.zu('a',4);E.zu('b',-3);E.groll('b',.5)}},erlassen:{v:[-.3,.7,-.6,0],fuer:'b',tu(E){E.zu('b',4);E.zu('a',-4);E.groll('a',.7)}},nochmal:{v:[.7,0,.3,.5],tu(E){gluck(E,.5,()=>{E.zu('b',4);E.zu('a',-1)},()=>{E.zu('a',4);E.zu('b',-1)});E.alle(1,A=>A[0]>.3)}}}},
 narbe:{zwei:1,wahl:{wahrheit:{v:[.2,-.2,-.2,-.5],fuer:'a',tu(E){E.zu('a',3);E.zu('b',-5);E.groll('b',1)}},geschichte:{v:[.1,.5,.5,.3],fuer:'b',tu(E){E.zu('b',5);E.zu('a',-2);E.groll('a',.4)}},beide:{v:[0,.4,-.4,.7],tu(E){E.zu('a',1);E.zu('b',1);E.alle(1)}}}},
 wache:{zwei:1,wahl:{strafe:{v:[.3,-.5,.7,-.2],fuer:'a',tu(E){E.zu('a',3);E.zu('b',-5);E.groll('b',1)}},nachsicht:{v:[-.3,.8,-.5,0],fuer:'b',tu(E){E.zu('b',5);E.zu('a',-3);E.groll('a',.6)}},zuzweit:{v:[-.5,.3,-.3,.2],tu(E){E.zu('a',2);E.zu('b',2)}}}},
 farbe:{zwei:1,wahl:{holen:{v:[.5,-.4,.2,.3],fuer:'b',tu(E){E.zu('b',4);E.zu('a',-3);E.groll('a',.5);E.ding('stein',1)}},lassen:{v:[0,.4,.3,.7],fuer:'a',tu(E){E.zu('a',5);E.zu('b',-4);E.groll('b',.8)}},teilen:{v:[-.2,.5,-.5,-.2],tu(E){E.zu('a',1);E.zu('b',2)}}}},
 schmuck:{zwei:1,wahl:{zurueck:{v:[-.1,.3,.2,-.7],fuer:'a',tu(E){E.zu('a',5);E.zu('b',-3);E.groll('b',.6)}},behalten:{v:[.1,-.5,.3,.3],fuer:'b',tu(E){E.zu('b',5);E.zu('a',-4);E.groll('a',1)}},grab:{v:[-.3,.2,-.5,-.6],tu(E){E.gunst(6);E.zu('a',1);E.zu('b',-1)}}}},
 weg:{zwei:1,wahl:{a:{v:[-.7,.1,-.2,-.5],fuer:'a',tu(E){E.zu('a',4);E.zu('b',-3);E.groll('b',.5);E.vorrat(4)}},b:{v:[.8,0,.4,.6],fuer:'b',tu(E){E.zu('b',4);E.zu('a',-3);E.groll('a',.5);E.ding('stein',2)}},kundschaft:{v:[-.1,.1,-.3,.6],tu(E){E.zu('a',1);E.zu('b',1);E.vorrat(2)}}}},
 netz:{zwei:1,wahl:{a:{v:[-.2,0,-.2,.6],fuer:'a',tu(E){E.vorrat(6);E.zu('a',4);E.zu('b',-4);E.groll('b',.8)}},b:{v:[.4,0,.5,-.6],fuer:'b',tu(E){E.vorrat(3);E.zu('b',4);E.zu('a',-4);E.groll('a',.8)}},zeiten:{v:[-.2,.4,-.5,.1],tu(E){E.vorrat(4);E.zu('a',2);E.zu('b',1)}}}},
 traum:{zwei:1,wahl:{hoeren:{v:[-.8,.1,-.3,-.5],fuer:'a',tu(E){E.vorrat(-3);E.zu('a',5);E.zu('b',-2);E.gunst(4)}},lachen:{v:[.6,-.3,.4,.2],fuer:'b',tu(E){E.zu('b',3);E.zu('a',-5);E.groll('a',1)}},wachen:{v:[-.3,.3,-.3,.3],tu(E){E.zu('a',2);E.zu('b',1)}}}},
 // ---- Nachbarn ----
 gast:{wann:schnee,volk:nachbar(-70,101),wahl:{pflegen:{k:{kraut:2},v:[-.1,1,-.4,.3],tu(E){E.bez(12);E.zu('a',2)}},heim:{v:[.5,.4,0,.1],tu(E){E.bez(7);E.alle(-1,A=>A[0]<-.4)}},abweisen:{v:[-.2,-1,.5,-.5],tu(E){E.bez(-10);E.alle(-1,A=>A[1]>.3)}}}},
 spiele:{volk:nachbar(-40,101),wahl:{hin:{v:[.7,0,.7,.5],tu(E){gluck(E,.6,()=>{E.bez(5);E.alle(2);E.ding('fell',2)},()=>{E.bez(8);E.alle(-1,A=>A[2]>.3)})}},absagen:{v:[-.5,-.2,-.4,-.5],tu(E){E.bez(-3);E.vorrat(4)}},einladen:{m:6,v:[.1,.8,.3,.3],tu(E){E.bez(11);E.alle(1)}}}},
 steinbruch:{volk:nachbar(-60,90),wahl:{teilen:{v:[-.2,.8,-.6,.1],tu(E){E.bez(9);E.ding('stein',2)}},allein:{v:[.6,-.8,.9,-.2],tu(E){E.bez(-12);E.ding('stein',6)}},tausch:{k:{fell:1},v:[0,.1,0,.6],tu(E){E.bez(4);E.ding('stein',4)}}}},
 furt:{volk:nachbar(-30,101),wahl:{helfen:{m:4,v:[.1,.7,-.1,.5],tu(E){E.bez(11);E.alle(1,A=>A[3]>.2)}},zusehen:{v:[-.3,-.5,.1,-.6],tu(E){E.bez(-2)}},fordern:{v:[.2,-.8,.7,.1],tu(E){E.bez(-7);E.ding('fell',2)}}}},
 dieb:{amt:'jagd',volk:nachbar(-101,80),wahl:{laufen:{v:[-.2,.8,-.7,.1],tu(E){E.vorrat(-2);E.bez(6)}},pfand:{v:[.2,-.6,.3,0],tu(E){E.ding('fell',1);E.bez(-4)}},zurueck:{v:[.5,-.1,.5,.2],tu(E){E.vorrat(3);E.bez(1);E.alle(1,A=>A[2]>.3)}}}},
 kundschaft:{volk:nachbar(-20,101),wahl:{mit:{m:3,v:[.5,.5,-.3,.2],tu(E){E.bez(10)}},allein:{v:[.2,-.3,.7,-.2],tu(E){E.bez(-2);E.alle(1,A=>A[2]>.3)}},misstrauen:{v:[-.7,-.6,.2,-.4],tu(E){E.bez(-7);E.alle(1,A=>A[0]<-.3)}}}},
 gabe:{volk:nachbar(-50,80),wahl:{erwidern:{k:{fell:1},v:[0,.9,.1,.1],tu(E){E.bez(11);E.ding('kraut',2)}},annehmen:{v:[0,-.3,0,.2],tu(E){E.bez(3);E.ding('kraut',2)}},ablehnen:{v:[.1,-.2,.9,-.5],tu(E){E.bez(-9);E.alle(1,A=>A[2]>.5)}}}},
 jagdzug:{amt:'jagd',volk:nachbar(-10,101),wahl:{mit:{v:[.8,.3,-.1,.6],tu(E){gluck(E,.7,()=>{E.vorrat(14);E.bez(7)},()=>{E.vorrat(-3);E.bez(4)})}},nein:{v:[-.7,-.1,0,-.4],tu(E){E.bez(-3)}},fuehren:{v:[.7,-.2,1,.2],tu(E){E.vorrat(9);E.bez(-2);E.alle(1,A=>A[2]>.3)}}}},
 // ---- die ganze Sippe ----
 winter:{amt:'feuer',wann:viel(12),wahl:{raeuchern:{k:{harz:1},v:[-.3,.1,0,.2],tu(E){E.vorrat(8)}},frisch:{v:[.3,.7,.1,0],tu(E){E.vorrat(-4);E.alle(2)}},graben:{v:[-.1,-.4,-.2,.5],tu(E){gluck(E,.6,()=>E.vorrat(6),()=>E.vorrat(-5))}}}},
 umzug:{wahl:{umziehen:{v:[.2,.2,0,.8],tu(E){E.vorrat(-3);E.erholt(20);E.alle(1,A=>A[3]>.2)}},bleiben:{v:[.1,-.2,.5,-.8],tu(E){E.zu('a',-3);E.groll('a',.4)}},rinne:{v:[0,.3,-.2,.3],tu(E){E.erholt(10);E.zu('a',3)}}}},
 wanderer:{wahl:{einladen:{m:3,v:[.2,.9,-.3,.6],tu(E){E.ding('kraut',1);E.ding('stein',1);E.alle(1)}},weiter:{v:[-.6,-.7,.3,-.5],tu(E){E.alle(-1,A=>A[1]>.3)}},fragen:{v:[-.1,.2,-.2,.9],tu(E){E.vorrat(5);E.zu('a',2)}}}},
 stille:{amt:'jagd',wahl:{ja:{v:[-.2,0,-.2,-.5],tu(E){E.vorrat(7);E.alle(-1,A=>A[3]>.4)}},nein:{v:[.2,.3,.1,.3],tu(E){E.zu('a',-3);E.alle(1)}},halb:{v:[-.1,.2,-.4,.1],tu(E){E.vorrat(3);E.zu('a',1)}}}},
 kinder:{wann:kinder,wahl:{mit:{v:[.8,.1,.4,.7],tu(E){E.alle(1,A=>A[0]>.2);E.alle(-1,A=>A[0]<-.4)}},hier:{v:[-.9,0,-.2,-.5],tu(E){E.zu('a',-3);E.groll('a',.3)}},spuren:{v:[-.1,.4,-.2,.5],tu(E){E.zu('a',3);E.ding('beere',2)}}}},
 vortritt:{wann:()=>kinder()&&W().D.v.vorrat>=8,wahl:{alte:{v:[-.2,.4,-.1,-.8],tu(E){E.alle(1,A=>A[3]<-.2)}},jaeger:{v:[.6,-.5,.8,0],tu(E){E.vorrat(5);E.alle(-1,A=>A[1]>.3)}},kinder:{v:[-.2,.9,-.4,.3],tu(E){E.alle(1)}}}},
 waffen:{wann:kinder,wahl:{offen:{v:[.6,0,.4,-.1],tu(E){E.zu('a',-3);E.groll('a',.4)}},ecke:{v:[-.5,.4,-.4,.3],tu(E){E.zu('a',4)}},wache:{v:[-.5,-.4,.3,-.6],tu(E){E.zu('a',2);E.alle(-1,A=>A[2]>.5)}}}},
 hoehle:{wahl:{hinein:{v:[.9,0,.4,.9],tu(E){gluck(E,.6,()=>{E.ding('stein',4);E.alle(1)},()=>{E.zu('a',-2);E.ding('knochen',1)})}},meiden:{v:[-.9,0,-.2,-.7],tu(E){E.zu('a',-2)}},zeichen:{v:[-.1,.3,.1,.2],tu(E){E.gunst(4);E.zu('a',1)}}}},
 pilze:{wann:gruen,wahl:{kosten:{v:[.8,-.1,.2,.9],tu(E){gluck(E,.55,()=>{E.vorrat(9);E.zu('a',3)},()=>{E.zu('a',-3);E.erholt(-8)})}},weg:{v:[-.8,-.3,0,-.5],tu(E){E.zu('a',-2)}},fragen:{v:[-.3,.2,-.3,-.1],tu(E){E.vorrat(4);E.zu('a',1)}}}},
 stern:{wahl:{feiern:{m:4,v:[.3,.6,.1,.5],tu(E){E.alle(2)}},opfern:{k:{kraut:1},v:[-.5,.1,-.2,-.8],tu(E){E.gunst(8);E.alle(1,A=>A[3]<-.3)}},deuten:{v:[-.1,0,0,.8],tu(E){E.zu('a',3);E.alle(1,A=>A[3]>.3)}}}},
 husten:{wahl:{abstand:{v:[-.7,-.4,0,-.1],tu(E){E.alle(-1);E.erholt(20)}},kraut:{k:{kraut:3},v:[-.2,.8,-.2,.2],tu(E){E.erholt(35);E.alle(1)}},weiter:{v:[.6,-.2,.5,-.2],tu(E){E.vorrat(4);E.erholt(-10)}}}},
 honig:{wann:gruen,wahl:{rauch:{v:[.5,-.2,.1,.5],tu(E){gluck(E,.6,()=>{E.vorrat(9);E.alle(1)},()=>{E.vorrat(2);E.zu('a',-2)})}},lassen:{v:[-.6,.1,-.2,-.5],tu(E){E.gunst(3)}},haelfte:{v:[0,.5,-.3,.2],tu(E){E.vorrat(5)}}}},
 fallen:{amt:'jagd',wahl:{ja:{v:[.1,-.4,.2,.3],tu(E){E.vorrat(8);E.alle(-1,A=>A[0]<-.3)}},nein:{v:[-.5,.4,.1,-.6],tu(E){E.zu('a',-3)}},zeichen:{k:{knochen:1},v:[-.4,.2,-.2,.4],tu(E){E.vorrat(5);E.zu('a',2)}}}},
 gedenken:{wann:kinder,wahl:{stein:{k:{stein:3},v:[0,.3,.7,-.5],tu(E){E.gunst(8);E.zu('a',4)}},feuer:{v:[.1,.5,-.1,-.2],tu(E){E.gunst(4);E.alle(1)}},still:{v:[-.2,-.1,-.5,-.1],tu(E){E.zu('a',1)}}}},
 trommeln:{wahl:{ja:{v:[.5,.4,.3,.5],tu(E){E.alle(1);E.zu('a',3);E.erholt(-5)}},nein:{v:[-.4,-.3,-.1,-.4],tu(E){E.zu('a',-4);E.groll('a',.6);E.erholt(12)}},vollmond:{v:[-.1,.2,-.2,-.2],tu(E){E.zu('a',2);E.gunst(3)}}}},
 ort:{wahl:{mut:{v:[.8,0,.7,.2],tu(E){E.alle(1,A=>A[0]>.2||A[2]>.3)}},ahne:{v:[-.2,.2,.3,-.9],tu(E){E.gunst(5);E.alle(1,A=>A[3]<-.2)}},tier:{v:[0,.2,-.3,.6],tu(E){E.alle(1,A=>A[3]>.1)}}}}}};
