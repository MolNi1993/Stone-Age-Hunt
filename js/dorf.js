// Das Dorf ohne Anzeige: Vorrat, Wachstum, Auftraege, Kochen, Erfahrung. ruf(was,...) meldet Ereignisse nach aussen
import {brauche,KNOTEN} from './koennen.js';import {NEU5,ergaenze,leute,rolle,stufe,nachfolge,SECHS} from './personen.js';
// Mahlzeiten je Stueck
export const SATT={fleisch:2,beere:1,wurzel:1,korn:1};
const GRUND=['fleisch','fell','knochen'];
export const PFLANZEN=['beere','wurzel','kraut','korn','eisenhut'],SACHEN=[...PFLANZEN,'stein','harz'],GEMACHT=['braten','salbe','gift','brand','schmuck','schlauch'];
// g: was herauskommt, v: Mahlzeiten fuer den Vorrat
export const REZEPT=[{id:'braten',i:'braten',k:{fleisch:1},g:{braten:1}},{id:'salbe',i:'salbe',k:{kraut:2,harz:1},g:{salbe:1}},{id:'gift',i:'gift',k:{eisenhut:1},g:{gift:4}},{id:'brand',i:'brand',k:{harz:1,fell:1},g:{brand:6}},{id:'schlauch',i:'schlauch',k:{fell:2,harz:1},g:{schlauch:1},eins:1},{id:'eintopf',i:'topf',k:{fleisch:1,wurzel:2},v:9},{id:'fladen',i:'fladen',k:{korn:3,beere:1},v:9}];
// typ: bring (k), koche, ernte, rede, finde, hase, erlege, jagd (zusammen mit der Person), klein
// Die Kennungen stammen aus V4 und stehen in Spielstaenden; wer einen Auftrag vergibt, entscheidet das Amt (REIHE)
export const AUF={
 oruna1:{typ:'rede',n:5,xp:60},oruna2:{typ:'bring',k:{eisenhut:2},xp:60},
 suni1:{typ:'bring',k:{kraut:5},xp:40,lohn:{salbe:2}},suni2:{typ:'ernte',n:2,xp:60,lohn:{gift:4}},
 tork1:{typ:'bring',k:{stein:4},xp:40,lohn:{brand:6}},tork2:{typ:'bring',k:{knochen:5},xp:50,lohn:{fell:2}},
 dako1:{typ:'jagd',was:'hirsch',n:1,xp:60,lohn:{braten:2}},dako2:{typ:'erlege',was:'wolf',n:2,xp:60,lohn:{fell:2}},
 neva1:{typ:'bring',k:{fleisch:4},xp:40,lohn:{braten:2}},neva2:{typ:'koche',was:'braten',n:2,xp:40,lohn:{salbe:1}},
 lumi1:{typ:'finde',n:1,xp:50,lohn:{harz:2,stein:1}},lumi2:{typ:'hase',n:2,xp:40,lohn:{beere:3}}};
// je Amt oder Altersstufe: erst die Reihe, dann im Wechsel die Wiederholungen
const REIHE={aelteste:['oruna1','oruna2'],heilkunde:['suni1','suni2'],steinschlag:['tork1','tork2'],jagd:['dako1','dako2'],feuer:['neva1','neva2'],kind:['lumi1','lumi2']};
// Lumi waechst schnell heran; ihre beiden Auftraege aus V4 behaelt sie in jedem Alter
const reihe=(id,amt)=>id==='lumi'?REIHE.kind:REIHE[amt]||[];
const WIEDER={
 aelteste:[['erlege','rentier',2],['bring','beere',6]],heilkunde:[['bring','kraut',4],['ernte','',2],['bring','eisenhut',2]],
 steinschlag:[['bring','stein',3],['bring','knochen',4],['bring','harz',2]],jagd:[['erlege','wisent',1],['jagd','hirsch',1],['erlege','loewe',1],['jagd','rentier',2]],
 feuer:[['bring','fleisch',5],['bring','wurzel',6],['bring','korn',5]],kind:[['bring','beere',4],['klein','hase',2],['klein','fisch',2]],
 kampf:[['jagd','wolf',1],['bring','stein',2],['jagd','wisent',1]],sammeln:[['bring','wurzel',4],['bring','korn',4],['bring','beere',5]],jugend:[['klein','huhn',2],['bring','kraut',3],['klein','fisch',2]]};
// die sechs aus V4 wechseln wie dort, alle anderen nach der Zahl in ihrer Kennung
const versatz=id=>SECHS[id]?id.length:parseInt(id.replace(/\D/g,''))||0;
import {vorratMax} from './gross.js';
export const NEU=()=>({tag:1,stunde:8,schnee:0,nass:0,vorrat:15,wachs:0,stufe:1,hunger:0,xp:0,rang:0,punkte:0,koennen:{},gut:{},garten:null,auf:{},erl:{},geredet:{},erz:{},anfang:0,letzt:{}});
export class Dorf{
 constructor(S,st,ruf){this.S=S;this.st=st;this.ruf=ruf;const alt=st.v4,v=st.v4={...NEU(),...(alt||{})};for(const a of[...SACHEN,...GEMACHT])v.gut[a]??=0;
  st.v5=st.v5?ergaenze(st.v5):NEU5(alt,{...st,saat:Math.random()*4294967296});nachfolge(st.v5,'clan');this.raeumeAuf();
  // wer schon in V3 gejagt hat, bringt Erfahrung mit
  if(!alt){const n=Object.keys(st.best||{}).length;if(n)this.ep(40*n,1)}}
 get v(){return this.st.v4}
 get v5(){return this.st.v5}
 // ---- Leute ----
 // die Lebenden der Sippe, ohne den Spieler
 get sippe(){return leute(this.v5,'clan')}
 wer(id){return this.v5.leute[id]||null}
 lebt(id){const d=this.wer(id);return!!d&&!d.tot&&d.stamm==='clan'&&id!=='du'}
 // Auftraege von Toten und Fortgegangenen loeschen, sonst haelt der Beutel ihre Waren fuer immer zurueck
 raeumeAuf(){const v=this.v;for(const p in v.auf)if(!this.lebt(p))delete v.auf[p];if(!this.lebt('oruna'))v.geredet.oruna??=1}
 // ---- Besitz ----
 hab(a){return GRUND.includes(a)?this.st[a]||0:this.v.gut[a]||0}
 gib(a,n){if(GRUND.includes(a))this.st[a]=(this.st[a]||0)+n;else this.v.gut[a]=(this.v.gut[a]||0)+n}
 kann(k){return Object.entries(k).every(([a,n])=>this.hab(a)>=n)}
 zahle(k){if(!this.kann(k))return false;for(const a in k)this.gib(a,-k[a]);return true}
 // ---- Erfahrung ----
 ep(n,still){const v=this.v;v.xp+=n;let neu=0;while(v.xp>=brauche(v.rang)){v.xp-=brauche(v.rang);v.rang++;v.punkte++;neu++}if(neu&&!still)this.ruf('punkt',neu);return neu}
 // ---- Vorrat ----
 // eine Mahlzeit je Kopf und Tag, Saeuglinge die Haelfte; der Spieler versorgt sich selbst (sechs Leute wie in V4: 6)
 get jeTag(){return Math.max(1,this.sippe.reduce((n,d)=>n+(stufe(d)==='saeugling'?.5:1),0))*(this.v.koennen.vorrat?.7:1)*(this.v5?.haendler?.hab?.salz?.9:1)*(this.v5?.winterHunger||1)}
 get tage(){return this.v.vorrat/this.jeTag}
 // alles Essbare, das man gerade traegt (ohne Braten): [[art,n,mahlzeiten]…]
 essbar(){return Object.keys(SATT).map(a=>[a,this.hab(a),this.hab(a)*SATT[a]]).filter(x=>x[1]>0)}
 liefere(L){let m=0;for(const[a,n]of L){const k=Math.min(n,this.hab(a));this.gib(a,-k);m+=k*SATT[a];this.rechneAn(a,k)}return this.bringe(m)}
 // Essen fuer den Vorrat ist genau das, worum die Feuerstelle bittet: es zaehlt fuer ihren Auftrag
 rechneAn(x,n){for(const a of this.offene)if(a.k?.[x]>0&&rolle(this.wer(a.p))==='feuer'){const k=Math.min(n,a.k[x]);this.v.auf[a.p].z=(a.z||0)+k;n-=k}}
 // was der Spieler selbst bringt oder kocht
 bringe(m){if(m>0)this.ruf('satt',m);return this.lege(m)}
 lege(m){const v=this.v;v.vorrat=Math.min(vorratMax(this.v5),v.vorrat+m);v.wachs+=m/10;this.stufe();return m}
 vergeht(h){if(!(h>0))return;h=this.vH=(this.vH||0)+h;if(h<.01)return;this.vH=0;/* in kleinen Happen, nicht in jedem Bild */const v=this.v,q=this.jeTag/24*h;if(v.vorrat>=q){v.vorrat-=q;v.hunger=Math.max(0,v.hunger-h*2);v.wachs+=h/24*.6}else{v.hunger+=h*(1-v.vorrat/q);v.vorrat=0;if(v.hunger>=20){v.hunger=0;v.wachs=Math.max(-1,Math.min(v.wachs,10)-3);this.ruf('hunger')}}this.stufe()}
 // Lagerstufe aus dem Wachstum: 0 karg, 1 Lager, 2 mit Zaun, 3 mit viertem Zelt
 stufe(){const v=this.v,w=v.wachs,s=w<-.5?0:w<4?1:w<10?2:3;if(s!==v.stufe){const auf=s>v.stufe;v.stufe=s;this.ruf(auf?'waechst':'karg',s)}}
 // Anteil bis zur naechsten Stufe
 get fort(){const w=this.v.wachs;return w<-.5?(w+1)/.5:w<4?Math.max(0,w)/4:w<10?(w-4)/6:1}
 // ---- Kochen ----
 koche(id){const r=REZEPT.find(x=>x.id===id);if(!r||r.eins&&this.hab(id)>0||!this.zahle(r.k))return null;const mehr=id==='salbe'&&this.v.koennen.kraut?1:0;if(r.g)for(const a in r.g)this.gib(a,r.g[a]+mehr);if(r.v)this.bringe(r.v);this.ereignis('koche',id,1);return r}
 // ---- Auftraege: je Person hoechstens einer ----
 // {id,p,typ,was,k,n,xp,lohn} aus der Kennung; Wiederholungen heissen w:typ:was:n:person
 auf(id,p){if(AUF[id])return{id,p,...AUF[id]};const[,typ,was,n,q]=id.split(':'),k=+n;return{id,p:q,typ,was,n:k,k:typ==='bring'?{[was]:k}:null,xp:typ==='erlege'||typ==='jagd'?50:30,w:1}}
 // was schon abgegeben ist (z), fehlt nicht mehr
 aktiv(p){const e=this.v.auf[p];if(!e)return null;const a={...this.auf(e.id,p),z:e.z};if(a.k&&a.z){const x=Object.keys(a.k)[0];a.k={[x]:Math.max(0,a.k[x]-a.z)}}
  // wer nicht mehr lebt, muss auch nicht mehr angesprochen werden
  if(a.typ==='rede')a.n=Math.min(a.n,(a.z||0)+this.fremd(p).length);return a}
 // mit wem aus der Sippe noch nie geredet wurde
 fremd(p){return this.sippe.filter(d=>d.id!==p&&stufe(d)!=='saeugling'&&!this.v.geredet[d.id])}
 get offene(){return Object.keys(this.v.auf).map(p=>this.aktiv(p))}
 stand(a){return a.k?Math.min(...Object.entries(a.k).map(([x,n])=>n>0?Math.min(1,this.hab(x)/n):1)):a.n>0?Math.min(1,(a.z||0)/a.n):1}
 fertig(a){return a&&this.stand(a)>=1}
 // was die Person als Naechstes braucht; null, wenn heute schon etwas erledigt wurde
 angebot(p){const v=this.v;if(v.auf[p]||!this.lebt(p))return null;const amt=rolle(this.wer(p)),L=WIEDER[amt];if(!L)return null;
  const r=reihe(p,amt).find(id=>!v.erl[id]&&!Object.values(v.auf).some(e=>e.id===id));
  if(r){if(r==='lumi2'&&v.stufe>=2)return this.auf('w:bring:beere:4:'+p);if(amt!=='aelteste'&&r.endsWith('2')&&v.letzt[p]===v.tag)return null;return this.auf(r,p)}
  if(v.letzt[p]===v.tag)return null;const[typ,was,n]=L[(v.tag+versatz(p))%L.length];return this.auf(`w:${typ}:${was}:${n}:${p}`)}
 nimm(p){const a=this.angebot(p);if(!a)return null;this.v.auf[p]={id:a.id,z:a.typ==='rede'?Object.keys(this.v.geredet).filter(x=>x!==p&&this.wer(x)?.stamm==='clan').length:0};return a}
 schliesse(p){const a=this.aktiv(p);if(!this.fertig(a))return null;if(a.k)this.zahle(a.k);const v=this.v;delete v.auf[p];if(!a.w)v.erl[a.id]=v.tag;else if(v.stufe>=2&&(p==='lumi'||rolle(this.wer(p))==='kind'))v.erl.lumi2??=v.tag;v.letzt[p]=v.tag;if(a.lohn)for(const x in a.lohn)this.gib(x,a.lohn[x]);
  // Essen, das jemand bekommt, landet im Vorrat
  if(a.k)for(const x in a.k)if(SATT[x])this.bringe(a.k[x]*SATT[x]);this.ep(a.xp);return a}
 // mit: Kennungen der Begleiter; ein gemeinsamer Auftrag zaehlt nur, wenn die Person dabei ist
 ereignis(typ,was='',n=1,mit=[]){for(const p in this.v.auf){const e=this.v.auf[p],a=this.auf(e.id,p);if(a.k||e.z>=a.n)continue;const passt=a.typ===typ&&(!a.was||a.was===was)||a.typ==='jagd'&&typ==='erlege'&&a.was===was&&mit.includes(p);if(!passt)continue;e.z=Math.min(a.n,e.z+n);this.ruf('stand',{...a,z:e.z})}}
 // erstes Gespraech: true. Fuer den Auftrag der Aeltesten zaehlen nur Leute der Sippe, nicht sie selbst
 rede(p){const v=this.v;if(v.geredet[p])return false;const zaehlt=this.wer(p)?.stamm==='clan'&&this.aktiv(p)?.typ!=='rede';v.geredet[p]=1;if(zaehlt)this.ereignis('rede');return true}
}
void KNOTEN;
