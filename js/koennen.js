// Faehigkeiten: vier Aeste mit je acht Knoten (V22, vorher drei mit fuenf), Erfahrung und Wirkung
// i: Zeichen, p: Preis in Punkten, v: Voraussetzung. Reihenfolge: Wurzel, dann links und rechts im Wechsel, zuletzt der Abschluss, der beide Seiten braucht
export const AESTE=[
 {id:'jagd',i:'bogen',L:[{id:'hand',i:'hand',p:1},{id:'zug',i:'bogen',p:1,v:'hand'},{id:'wurf',i:'speer',p:1,v:'hand'},{id:'doppel',i:'doppel',p:2,v:'zug'},{id:'herz',i:'herz',p:2,v:'wurf'},{id:'koecher',i:'pfeil',p:2,v:'doppel'},{id:'fern',i:'w_stein',p:2,v:'herz'},{id:'wunde',i:'gift',p:3,v:['koecher','fern']}]},
 {id:'pirsch',i:'tatze',L:[{id:'tritt',i:'tatze',p:1},{id:'faehrte',i:'auge',p:1,v:'tritt'},{id:'atem',i:'luft',p:1,v:'tritt'},{id:'wind',i:'boe',p:2,v:'faehrte'},{id:'schatten',i:'mond',p:2,v:'atem'},{id:'lauf',i:'ausweichen',p:2,v:'wind'},{id:'katze',i:'hoehle',p:2,v:'schatten'},{id:'wildnis',i:'bleib',p:3,v:['lauf','katze']}]},
 {id:'sippe',i:'leute',L:[{id:'klinge',i:'klinge',p:1},{id:'garten',i:'korn',p:1,v:'klinge'},{id:'kraut',i:'kraut',p:1,v:'klinge'},{id:'vorrat',i:'korb',p:2,v:'garten'},{id:'rudel',i:'leute',p:2,v:'kraut'},{id:'handel',i:'schmuck',p:2,v:'vorrat'},{id:'bau',i:'axt',p:2,v:'rudel'},{id:'alles',i:'fleisch',p:3,v:['handel','bau']}]},
 {id:'kampf',i:'keule',L:[{id:'stand',i:'deckung',p:1},{id:'hieb',i:'axt',p:1,v:'stand'},{id:'pflege',i:'langschild',p:1,v:'stand'},{id:'schritt',i:'ausweichen',p:2,v:'hieb'},{id:'parade',i:'schloss',p:2,v:'pflege'},{id:'meuchel',i:'dolch',p:2,v:'schritt'},{id:'zaeh',i:'herz',p:2,v:'parade'},{id:'fuehrt',i:'folge',p:3,v:['meuchel','zaeh']}]}];
export const KNOTEN=Object.fromEntries(AESTE.flatMap(a=>a.L.map(k=>[k.id,k])));
// Erfahrung bis zum naechsten Punkt, wenn schon n Punkte verdient sind
// V22: ab dem 20. Punkt bleibt es gleich, sonst waere der groessere Baum nie voll
export const brauche=n=>60+12*Math.min(n,20);
export const EP={rentier:20,hirsch:40,wisent:45,wolf:15,loewe:80,mammut:120,klein:5,herz:10,sauber:10,ernte:4};
// 'hat' gelernt | 'frei' kaufbar | 'arm' zu wenig Punkte | 'zu' Voraussetzung fehlt
// was davor noch fehlt
export const fehlt=(v,id)=>[KNOTEN[id].v||[]].flat().find(q=>!v.koennen[q]);
export const lage=(v,id)=>{const k=KNOTEN[id];return v.koennen[id]?'hat':fehlt(v,id)?'zu':v.punkte>=k.p?'frei':'arm'};
export function lerne(v,id){if(lage(v,id)!=='frei')return false;v.punkte-=KNOTEN[id].p;v.koennen[id]=1;return true}
// Werte des Jaegers und der Welt anpassen (nach der Ausruestung aufrufen)
export function wirke(k,J,S){const w=J.werte;
 if(k.hand)w.ruhe=.6;if(k.zug){w.zugT*=1.25;w.bogenV*=1.06}if(k.wurf){w.speerS*=1.2;w.speerV*=1.08}if(k.doppel)w.doppel=1;w.herz=k.herz?1.35:1;
 if(k.tritt)w.leise*=.65;w.faehrte=k.faehrte?1:0;if(k.atem){w.luftT=1.6;w.atemT=1.6}if(k.wind)w.nase=.6;if(k.schatten)w.duck=.35;
 w.klinge=(k.klinge?1.6:1)*(k.alles?1.35:1);w.gift=k.kraut?1.6:1;w.heil=k.kraut?1.5:1;S.Ga.bonus=k.garten?1.35:1;S.Ga.mehr=k.garten?1:0;for(const P of S.Si.L)if(P.fo)P.fo.fest=!!k.rudel;
 // V22
 if(k.koecher){J.max.pfeil+=6;J.max.speer+=1}w.mehr=k.koecher?1.4:1;if(k.fern)w.fernS=(w.fernS||1)*1.25;w.blut=k.wunde?1.6:1;
 if(k.lauf)w.puste=(w.puste||1)*.75;w.sturz=k.katze?.5:1;w.steig=k.katze?1.4:1;if(k.wildnis){w.geist=(w.geist||1)*.8;w.erholt=(w.erholt||1)*1.6}
 w.handel=k.handel?.8:1;w.bau=k.bau?1.35:1;
 w.stand=k.stand?.68:1;if(k.hieb)w.nahS=(w.nahS||1)*1.2;w.pflege=k.pflege?.6:1;w.aus=k.schritt?.55:1;w.fenster=k.parade?1.35:1;w.hinter=k.meuchel?4.5:0;if(k.zaeh)J.maxLeben+=20;w.fuehrt=k.fuehrt?1:0;
 J.hw?.voll?.(J.max)}
