// Faehigkeiten: drei Aeste mit je fuenf Knoten, Erfahrung und Wirkung
// i: Zeichen, p: Preis in Punkten, v: Voraussetzung
export const AESTE=[
 {id:'jagd',i:'bogen',L:[{id:'hand',i:'hand',p:1},{id:'zug',i:'bogen',p:1,v:'hand'},{id:'wurf',i:'speer',p:1,v:'hand'},{id:'doppel',i:'doppel',p:2,v:'zug'},{id:'herz',i:'herz',p:2,v:'wurf'}]},
 {id:'pirsch',i:'tatze',L:[{id:'tritt',i:'tatze',p:1},{id:'faehrte',i:'auge',p:1,v:'tritt'},{id:'atem',i:'luft',p:1,v:'tritt'},{id:'wind',i:'boe',p:2,v:'faehrte'},{id:'schatten',i:'mond',p:2,v:'atem'}]},
 {id:'sippe',i:'leute',L:[{id:'klinge',i:'klinge',p:1},{id:'garten',i:'korn',p:1,v:'klinge'},{id:'kraut',i:'kraut',p:1,v:'klinge'},{id:'vorrat',i:'korb',p:2,v:'garten'},{id:'rudel',i:'leute',p:2,v:'kraut'}]}];
export const KNOTEN=Object.fromEntries(AESTE.flatMap(a=>a.L.map(k=>[k.id,k])));
// Erfahrung bis zum naechsten Punkt, wenn schon n Punkte verdient sind
export const brauche=n=>60+12*n;
export const EP={rentier:20,hirsch:40,wisent:45,wolf:15,loewe:80,mammut:120,klein:5,herz:10,sauber:10,ernte:4};
// 'hat' gelernt | 'frei' kaufbar | 'arm' zu wenig Punkte | 'zu' Voraussetzung fehlt
export const lage=(v,id)=>{const k=KNOTEN[id];return v.koennen[id]?'hat':k.v&&!v.koennen[k.v]?'zu':v.punkte>=k.p?'frei':'arm'};
export function lerne(v,id){if(lage(v,id)!=='frei')return false;v.punkte-=KNOTEN[id].p;v.koennen[id]=1;return true}
// Werte des Jaegers und der Welt anpassen (nach der Ausruestung aufrufen)
export function wirke(k,J,S){const w=J.werte;
 if(k.hand)w.ruhe=.6;if(k.zug){w.zugT*=1.25;w.bogenV*=1.06}if(k.wurf){w.speerS*=1.2;w.speerV*=1.08}if(k.doppel)w.doppel=1;w.herz=k.herz?1.35:1;
 if(k.tritt)w.leise*=.65;w.faehrte=k.faehrte?1:0;if(k.atem){w.luftT=1.6;w.atemT=1.6}if(k.wind)w.nase=.6;if(k.schatten)w.duck=.35;
 w.klinge=k.klinge?1.6:1;w.gift=k.kraut?1.6:1;w.heil=k.kraut?1.5:1;S.Ga.bonus=k.garten?1.35:1;S.Ga.mehr=k.garten?1:0;const D=S.Si.von('dako');if(D?.fo)D.fo.fest=!!k.rudel}
