// Viertel: eine Feuerstelle mit vier Zelten, Sitzen und Arbeitsplaetzen, aus denen groessere Lager wachsen. Reine Rechnung ohne three.js, laeuft auch in node.
// Alle Punkte relativ zur Lagermitte: x Osten, z Sueden, yaw Blickrichtung (sin, cos)
const G=Math.PI/180;
// Lage je Lager: [Winkel zum Tor in Grad, Abstand] in der Reihenfolge, in der gebaut wird. Gesucht mit bau/v9/werk/viertel.js: eben, trocken, nicht vor dem Tor
export const LAGE={
 clan:[[186,18.5],[134,22],[-134,22],[40,28],[-40,28],[91,33],[-98,33]],
 seewiese:[[-152,19.5],[-100,18.5],[168,23],[36,21]],westhang:[[-152,18.5],[-104,18.5],[104,20],[60,20]],suedau:[[-152,18.5],[-32,20.5],[48,23],[148,20]],
 ostwiese:[[52,19.5],[104,18.5],[-88,21.5],[-156,20]],nordgrund:[[168,18.5],[88,19],[-148,23],[-108,20]],sonnental:[[-84,19.5],[148,19.5],[-160,23],[-24,23]],
 altwasser:[[160,18.5],[-64,18.5],[48,20],[112,20]],windhoehe:[[-168,19.5],[32,19],[-28,20],[-80,23]],birkengrund:[[-48,19.5],[-112,18.5],[36,23],[-160,20]],
 adlerstein:[[-176,19.5],[112,19.5],[-72,20],[52,23]],lachswehr:[[-32,18.5],[-168,20.5],[108,23],[148,20]],graurand:[[-168,18.5],[-120,18.5],[144,20],[-72,20]],
 mammutfeld:[[28,19.5],[-172,18.5],[68,23],[144,21]]};
export const WEITE=7.5;// Halbmesser eines Viertels
const blick=(x,z,X,Z)=>Math.atan2(X-x,Z-z);
const streu=(i,k)=>{const s=Math.sin(i*127.1+k*311.7)*43758.5453;return s-Math.floor(s)};
// Viertel nr eines Lagers mit Tor in Richtung tor
export function viertelPlan(id,tor,nr){
 const[w,r]=LAGE[id][nr],a=tor+w*G,X=Math.sin(a)*r,Z=Math.cos(a)*r,P=(f,d)=>[X+Math.sin(a+f*G)*d,Z+Math.cos(a+f*G)*d],s=(k)=>streu(nr+id.length*7+id.charCodeAt(0),k);
 const V={nr,id,x:X,z:Z,aussen:a,zelte:[],sitze:[],staemme:[],felle:[],orte:{},kreise:[],bauten:{},art:nr%2};
 const kreis=(x,z,r)=>V.kreise.push([x,z,r]);
 [[-37,5.1],[37,5.1],[-104,4.95],[104,4.95]].forEach(([f,d],i)=>{const[x,z]=P(f+(s(i)-.5)*3,d),l=Math.hypot(X-x,Z-z),ex=(X-x)/l,ez=(Z-z)/l,R=1.95+.14*s(i+9);
  V.zelte.push({mitte:[x,z],r:R,ho:3.05+.45*s(i+4),wand:Math.atan2(ez,ex),x:x+ex*(R+.42),z:z+ez*(R+.42),yaw:Math.atan2(-ex,-ez),tuer:[x+ex*R*.5,z+ez*R*.5]});kreis(x,z,R+.22)});
 kreis(X,Z,.72);
 // drei Staemme mit je zwei Sitzen, dazwischen und dahinter Felle
 for(const f of[0,133,-133]){const[x,z]=P(f,2.0),q=Math.atan2(x-X,z-Z),cx=Math.cos(q),cz=-Math.sin(q);V.staemme.push([x,z,Math.atan2(cz,cx)]);
  for(const e of[-1,1]){const px=x+cx*.45*e,pz=z+cz*.45*e,yaw=blick(px,pz,X,Z);V.sitze.push({x:px,z:pz,yaw,h:.505,ax:px+Math.sin(yaw)*.5,az:pz+Math.cos(yaw)*.5})}
  kreis(x+cx*.6,z+cz*.6,.36);kreis(x-cx*.6,z-cz*.6,.36);kreis(x,z,.36)}
 for(const[f,d]of[[60,1.95],[-60,1.95],[180,1.95],[72,3.05],[-72,3.05],[14,2.95],[-14,2.95],[158,3.15]]){const[x,z]=P(f,d);V.felle.push([x,z,blick(x,z,X,Z)]);V.sitze.push({x,z,yaw:blick(x,z,X,Z),h:.27,boden:1,ax:x,az:z})}
 // Arbeitsplaetze auf der Seite zum Lagerkern: a ein Gestell, b Holz oder Stein; n0, n1 zum Naehen und Reiben, s0..s2 zum Spielen
 const O=V.orte,bau=(n,f,d,R,ab,tat,o={})=>{const[x,z]=P(f,d),l=Math.hypot(X-x,Z-z),ex=(X-x)/l,ez=(Z-z)/l,q=Math.atan2(ex,ez);V.bauten[n]=[x,z,q,tat];if(tat==='spalten')kreis(x,z,R);else for(const k of tat==='schab'?[-.95,-.35,.35,.95]:[-1.2,-.45,.45,1.2])kreis(x+Math.cos(q)*k,z-Math.sin(q)*k,R);O[n]={x:x+ex*ab,z:z+ez*ab,yaw:q+Math.PI,tat,...o};
  if(o.vor){O[n].ax=x+ex*(ab+o.vor);O[n].az=z+ez*(ab+o.vor);delete O[n].vor}};
 if(V.art){bau('a',153,5.5,.36,.56,'haeng',{vor:.6});{const[x,z]=P(-152,5.0),yaw=blick(x,z,X,Z);V.bauten.b=[x,z,yaw,'schlag'];O.b={x,z,yaw,h:.47,ax:x+Math.sin(yaw)*.52,az:z+Math.cos(yaw)*.52,tat:'schlag'};kreis(x,z,.36)}}
 else{bau('a',153,5.5,.40,.49,'schab',{vor:.65});bau('b',-153,5.6,.62,1.72,'spalten')}
 const platz=(n,f,d,tat,dreh=0)=>{const[x,z]=P(f,d);O[n]={x,z,yaw:blick(x,z,X,Z)+dreh,tat}};
 platz('n0',0,3.9,'naeh',.4);platz('n1',-172,3.9,V.art?'naeh':'knuepf',-.4);
 platz('s0',180,5.1,'spiel',2.2);platz('s1',70,6.1,'spiel',-1.1);platz('s2',-70,6.1,'spiel',.7);
 return V}
export const viertelListe=(id,tor,n)=>Array.from({length:Math.min(n,LAGE[id]?.length||0)},(_,i)=>viertelPlan(id,tor,i));

// ---------- Leben im Viertel ----------
export const V_=nr=>'V'+nr+'_';
// Alle Orte eines Viertels mit eindeutigen Namen: sitzV0_3 am Stamm, bodenV0_4 auf dem Fell, zeltV0_2, V0_a …
export function orteVon(V){const O={},n=V_(V.nr);V.sitze.forEach((s,i)=>O[(s.boden?'boden':'sitz')+n+i]=s);V.zelte.forEach((z,i)=>O['zelt'+n+i]=z);for(const k in V.orte)O[n+k]=V.orte[k];return O}
const zahl=id=>{let n=7;for(const c of String(id))n=(n*31+c.charCodeAt(0))%9973;return n};
// Sitz und Zelt je Person eines Viertels: die Aelteren auf den Staemmen, Familien in einem Zelt. alt: bisherige Plaetze {id:{platz,zelt}} bleiben
export function platzPlan(leute,V,alt={}){
 const M={},weg=new Set,Z=[0,0,0,0],n=V_(V.nr),L=[...leute].sort((a,b)=>b.alter-a.alter||(a.id<b.id?-1:1)),S=V.sitze.map((s,i)=>(s.boden?'boden':'sitz')+n+i);
 for(const d of L){const a=alt[d.id];if(a?.platz?.includes(n)&&S.includes(a.platz)&&!weg.has(a.platz)){M[d.id]={...a};weg.add(a.platz);if(a.zelt)Z[+a.zelt.slice(-1)]++}}
 for(const d of L){const m=M[d.id]??={};if(!m.platz){m.platz=S.find(s=>!weg.has(s))||S[S.length-1];weg.add(m.platz)}
  if(!m.zelt){const f=[d.partner,...d.eltern||[],...d.pflege||[]].map(x=>M[x]?.zelt).find(Boolean);m.zelt=f||'zelt'+n+Z.indexOf(Math.min(...Z));Z[+m.zelt.slice(-1)]++}}
 return M}
// Wohin die Jaeger und Sammler gehen: so viele Ziele draussen (drauss0 …) und Posten am Ring (ring0 …)
export const DRAUSS=6,POSTEN=8;
// Wer aus der Sammelgruppe die Felder bestellt, die anderen ziehen ins Tal
// (d.feld setzt teileEin in gross.js; in Aussenposten ohne feste Gruppen entscheidet die Nummer)
export const aufFeld=d=>d.arbeit==='sammeln'&&!!d.feld;
const feldOrt=(F,i)=>{for(let f=0;f<F.length;f++){if(i<F[f])return'feld'+f+'_'+i;i-=F[f]}return null};
// Was jemand aus einem Viertel jetzt tut: {ort,tat}. o: {h,tag,regen,kalt,still,gefahr,platz,zelt,felder}, felder: Arbeitsplaetze je Feld. Haengt nur an Uhr und Person
export function viertelTag(d,V,o){
 const{h,tag,regen,platz,zelt}=o,nr=zahl(d.id),e=nr%13*.055,n=V_(V.nr),boden=!platz.startsWith('sitz'),alt=d.alter>=55,gross=d.alter>=18,g=d.arbeit||['jagd','sammeln','bau','wache','sammeln'][nr%5];
 const Fz=!regen&&!o.kalt&&!o.still&&!o.gefahr&&o.felder?.length?o.felder.reduce((a,b)=>a+b,0):0,feld=()=>{const k=nr*7+Math.floor(h/1.4)*5;return{ort:feldOrt(o.felder,k%Fz),tat:h<9.6?'giess':k%5?'jaet':'giess'}};
 const am=tat=>({ort:platz,tat:boden?tat==='ess'?'bodenEss':'boden':tat}),schlaf={ort:zelt,tat:'schlaf'};
 if(!gross){
  if(o.gefahr||h<6.9+e||h>=20.3+e)return schlaf;if(h<7.8+e||h>=12&&h<13||h>=18)return am(h<13||h<19.3?'ess':'sitz');if(regen||o.kalt&&(h<10||h>16))return schlaf;
  if(Fz&&d.alter>=12&&nr%2&&h>=9&&h<11.6)return feld();
  if(d.alter>=12&&h>=9&&h<11)return{ort:n+(nr%2?'n0':'n1'),tat:'naeh'};
  const k=Math.floor(h*2.2)+nr;return o.still?am('sitz'):o.schnee>4&&k%3===0?{ort:'schnee'+(4+nr%3),tat:'wirf'}:{ort:o.schnee?'schnee'+k%4:n+'s'+k%3,tat:k%4===1?'huepf':'spiel'}}
 // Wachen: drei Schichten, nachts und am Tag
 if(g==='wache'&&!alt&&!d.krank){const u=(h+3)%24,schicht=Math.floor(u/4);if((schicht+nr)%3===tag%3&&!(h>=12&&h<12.7))return{ort:'ring'+(nr*3+Math.floor(h*.8))%POSTEN,tat:'wache'}}
 if(o.gefahr&&alt||h<5.7+e||h>=21.6+e-(alt?.6:0))return schlaf;
 if(h<7.1+e)return am(h<6.5+e?'sitz':'ess');
 if(d.krank||d.leben<40)return h<17?schlaf:am('sitz');
 if(Fz&&g==='sammeln'&&!d.krank&&(d.arbeit?d.feld:!alt&&nr%2===0)&&(h<12||h>=13&&h<17.4+e))return feld();
 if((g==='jagd'||g==='sammeln')&&!alt&&!regen&&!o.still&&!o.gefahr&&(tag+nr)%6&&h<15.8+e*2)return{ort:'drauss'+nr%DRAUSS,tat:'schlaf'};
 if(h>=12&&h<13||h>=18)return am(h<13||h<19.3?'ess':(Math.floor(h*1.5)+nr)%9===0?'erzaehl':'sitz');
 if(regen)return nr%3?am('sitz'):schlaf;
 const W=[[n+'a',V.orte.a.tat],[n+'b',V.orte.b.tat],[n+'n0','naeh'],[n+'n1',V.orte.n1.tat],[platz,boden?'boden':'schnitz']],k=(Math.floor(h/1.6)+nr)%5,w=alt?W[2+k%3]:W[k];
 return{ort:w[0],tat:w[1]}}
// Ausweichplaetze, wenn am Ort schon jemand arbeitet
export const ersatz=(V,ort,felder)=>{const n=V_(V.nr);if(ort.startsWith('feld')&&felder){const L=[];felder.forEach((m,f)=>{for(let i=0;i<m;i++)L.push(['feld'+f+'_'+i,(f+i)%4?'jaet':'giess'])});return L}if(ort.startsWith('ring'))return Array.from({length:POSTEN},(_,i)=>['ring'+i,'wache']);if(ort.startsWith(n+'s'))return[0,1,2].map(i=>[n+'s'+i,'spiel']);return['n0','n1','a','b'].map(k=>[n+k,V.orte[k].tat])};

// ---------- Felder ----------
// [Winkel zum Tor, Abstand, Drehung in Grad, gross] in der Reihenfolge, in der sie dazukommen. Das kleine liegt im Ring, die grossen vor dem Tor.
// Gesucht mit VT.felder und VT.draussen in bau/v9/werk/viertel.js: eben, trocken, weg vom Torweg, von den Vierteln und den Pfaden
export const FELD_LAGE={
 clan:[[-70,18.5,30,0],[60,49.5,150,1],[-32,49.5,60,1],[76,52.5,60,1],[60,63,150,1]],
 seewiese:[[-55,17.75,30,0],[-36,44,60,1],[24,39.5,120,1]],westhang:[[160,18.5,60,0],[96,39.5,0,1],[-20,48.5,90,1]],suedau:[[90,17.75,0,0],[32,39.5,120,1],[-56,39.5,30,1]],
 ostwiese:[[-50,18.5,30,0],[-40,42.5,150,1],[64,39.5,150,1]],nordgrund:[[40,18.5,120,0],[-44,42.5,150,1],[56,39.5,150,1]],sonnental:[[-125,18.5,150,0],[-28,39.5,60,1],[72,42.5,90,1]],
 altwasser:[[-150,17.75,120,0],[24,39.5,120,1],[-24,39.5,60,1]],windhoehe:[[-120,17.75,150,0],[60,39.5,150,1],[-76,42.5,120,1]],birkengrund:[[155,17.75,60,0],[20,44,90,1],[48,41,120,1]],
 adlerstein:[[-115,17.75,150,0],[36,39.5,120,1],[96,39.5,0,1]],lachswehr:[[70,18.5,150,0],[-24,39.5,60,1],[36,42.5,120,1]],graurand:[[95,17.75,0,0],[-96,39.5,0,1],[56,39.5,150,1]],
 mammutfeld:[[-125,17.75,150,0],[24,39.5,120,1],[84,39.5,0,1]]};
// Mit dem Lager waechst der Vorwall. Er reicht zuletzt bis dorthin, wo die grossen Felder des Hauptlagers lagen: Sie wandern mit hinaus, abseits der Wege. Gesucht mit bau/v12/werk/feldprobe.mjs
export const FELD_FERN={2:[0,[-46,50.1,30,1]],3:[0,[-34,57,150,1],[54,57,120,1]],4:[0,[-30,60.5,60,1],[58,63.5,120,1],[34,62,30,1],[70,71,150,1]]};
// Reihen laufen laengs (b) im Abstand REIHE quer (a), in der Mitte bleibt eine Gasse. orte: Arbeitsplaetze am Rand und in der Gasse
export const REIHE=.62;
// stufe: Lagerstufe
export function feldPlan(id,tor,nr,stufe=0){
 const[w,r,dr,gross]=id==='clan'&&FELD_FERN[stufe]?.[nr]||FELD_LAGE[id][nr],a=tor+w*G,f=tor+dr*G,c=Math.cos(f),s=Math.sin(f),x=Math.sin(a)*r,z=Math.cos(a)*r,A=gross?5:3.6,B=gross?7:4.8,orte={},P=(p,q)=>[x+p*c+q*s,z-p*s+q*c];
 const platz=(i,p,q,da)=>{const[X,Z]=P(p,q);orte['feld'+nr+'_'+i]={x:X,z:Z,yaw:Math.atan2(da*c,-da*s)}};
 if(gross)[[-A+.35,-4.6,1],[A-.35,-3.2,-1],[0,-5.2,1],[-A+.35,.4,1],[A-.35,2.2,-1],[0,1.6,-1],[-A+.35,5.0,1],[0,5.4,1]].forEach((o,i)=>platz(i,...o));
 else[[-A+.35,-2.4,1],[A-.35,-1.2,-1],[0,2.6,1],[-A+.35,2.2,1]].forEach((o,i)=>platz(i,...o));
 return{nr,id,gross:!!gross,x,z,c,s,A,B,orte,weite:Math.max(Math.abs(x),Math.abs(z))+Math.hypot(A,B)}}
