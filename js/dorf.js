// Das Dorf ohne Anzeige: Vorrat, Wachstum, Auftraege, Kochen, Erfahrung. ruf(was,...) meldet Ereignisse nach aussen
import {brauche,KNOTEN} from './koennen.js';
export const LEUTE=['oruna','suni','tork','dako','neva','lumi'];
// Mahlzeiten je Stueck
export const SATT={fleisch:2,beere:1,wurzel:1,korn:1};
const GRUND=['fleisch','fell','knochen'];
export const PFLANZEN=['beere','wurzel','kraut','korn','eisenhut'],SACHEN=[...PFLANZEN,'stein','harz'],GEMACHT=['braten','salbe','gift','brand'];
// g: was herauskommt, v: Mahlzeiten fuer den Vorrat
export const REZEPT=[{id:'braten',i:'braten',k:{fleisch:1},g:{braten:1}},{id:'salbe',i:'salbe',k:{kraut:2,harz:1},g:{salbe:1}},{id:'gift',i:'gift',k:{eisenhut:1},g:{gift:4}},{id:'brand',i:'brand',k:{harz:1,fell:1},g:{brand:6}},{id:'eintopf',i:'topf',k:{fleisch:1,wurzel:2},v:9},{id:'fladen',i:'fladen',k:{korn:3,beere:1},v:9}];
// typ: bring (k), koche, ernte, rede, finde, hase, erlege, jagd (mit Dako), klein
export const AUF={
 oruna1:{p:'oruna',typ:'rede',n:5,xp:60},oruna2:{p:'oruna',typ:'bring',k:{eisenhut:2},xp:60},
 suni1:{p:'suni',typ:'bring',k:{kraut:5},xp:40,lohn:{salbe:2}},suni2:{p:'suni',typ:'ernte',n:2,xp:60,lohn:{gift:4}},
 tork1:{p:'tork',typ:'bring',k:{stein:4},xp:40,lohn:{brand:6}},tork2:{p:'tork',typ:'bring',k:{knochen:5},xp:50,lohn:{fell:2}},
 dako1:{p:'dako',typ:'jagd',was:'hirsch',n:1,xp:60,lohn:{braten:2}},dako2:{p:'dako',typ:'erlege',was:'wolf',n:2,xp:60,lohn:{fell:2}},
 neva1:{p:'neva',typ:'bring',k:{fleisch:4},xp:40,lohn:{braten:2}},neva2:{p:'neva',typ:'koche',was:'braten',n:2,xp:40,lohn:{salbe:1}},
 lumi1:{p:'lumi',typ:'finde',n:1,xp:50,lohn:{harz:2,stein:1}},lumi2:{p:'lumi',typ:'hase',n:2,xp:40,lohn:{beere:3}}};
const REIHE={oruna:['oruna1','oruna2'],suni:['suni1','suni2'],tork:['tork1','tork2'],dako:['dako1','dako2'],neva:['neva1','neva2'],lumi:['lumi1','lumi2']};
const WIEDER={oruna:[['erlege','rentier',2],['bring','beere',6]],suni:[['bring','kraut',4],['ernte','',2],['bring','eisenhut',2]],tork:[['bring','stein',3],['bring','knochen',4],['bring','harz',2]],dako:[['erlege','wisent',1],['jagd','hirsch',1],['erlege','loewe',1],['jagd','rentier',2]],neva:[['bring','fleisch',5],['bring','wurzel',6],['bring','korn',5]],lumi:[['bring','beere',4],['klein','hase',2],['klein','fisch',2]]};
const MAX=120;
export const NEU=()=>({tag:1,stunde:8,schnee:0,nass:0,vorrat:15,wachs:0,stufe:1,hunger:0,xp:0,rang:0,punkte:0,koennen:{},gut:{},garten:null,auf:{},erl:{},geredet:{},erz:{},anfang:0,letzt:{}});
export class Dorf{
 constructor(S,st,ruf){this.S=S;this.st=st;this.ruf=ruf;const alt=st.v4,v=st.v4={...NEU(),...(alt||{})};for(const a of[...SACHEN,...GEMACHT])v.gut[a]??=0;
  // wer schon in V3 gejagt hat, bringt Erfahrung mit
  if(!alt){const n=Object.keys(st.best||{}).length;if(n)this.ep(40*n,1)}}
 get v(){return this.st.v4}
 // ---- Besitz ----
 hab(a){return GRUND.includes(a)?this.st[a]||0:this.v.gut[a]||0}
 gib(a,n){if(GRUND.includes(a))this.st[a]=(this.st[a]||0)+n;else this.v.gut[a]=(this.v.gut[a]||0)+n}
 kann(k){return Object.entries(k).every(([a,n])=>this.hab(a)>=n)}
 zahle(k){if(!this.kann(k))return false;for(const a in k)this.gib(a,-k[a]);return true}
 // ---- Erfahrung ----
 ep(n,still){const v=this.v;v.xp+=n;let neu=0;while(v.xp>=brauche(v.rang)){v.xp-=brauche(v.rang);v.rang++;v.punkte++;neu++}if(neu&&!still)this.ruf('punkt',neu);return neu}
 // ---- Vorrat ----
 get jeTag(){return 6*(this.v.koennen.vorrat?.7:1)}
 get tage(){return this.v.vorrat/this.jeTag}
 // alles Essbare, das man gerade traegt (ohne Braten): [[art,n,mahlzeiten]…]
 essbar(){return Object.keys(SATT).map(a=>[a,this.hab(a),this.hab(a)*SATT[a]]).filter(x=>x[1]>0)}
 liefere(L){let m=0;for(const[a,n]of L){const k=Math.min(n,this.hab(a));this.gib(a,-k);m+=k*SATT[a]}return this.lege(m)}
 lege(m){const v=this.v;v.vorrat=Math.min(MAX,v.vorrat+m);v.wachs+=m/10;this.stufe();return m}
 vergeht(h){if(!(h>0))return;const v=this.v,q=this.jeTag/24*h;if(v.vorrat>=q){v.vorrat-=q;v.hunger=Math.max(0,v.hunger-h*2);v.wachs+=h/24*.6}else{v.hunger+=h*(1-v.vorrat/q);v.vorrat=0;if(v.hunger>=20){v.hunger=0;v.wachs=Math.max(-1,Math.min(v.wachs,10)-3);this.ruf('hunger')}}this.stufe()}
 // Lagerstufe aus dem Wachstum: 0 karg, 1 Lager, 2 mit Zaun, 3 mit viertem Zelt
 stufe(){const v=this.v,w=v.wachs,s=w<-.5?0:w<4?1:w<10?2:3;if(s!==v.stufe){const auf=s>v.stufe;v.stufe=s;this.ruf(auf?'waechst':'karg',s)}}
 // Anteil bis zur naechsten Stufe
 get fort(){const w=this.v.wachs;return w<-.5?(w+1)/.5:w<4?Math.max(0,w)/4:w<10?(w-4)/6:1}
 // ---- Kochen ----
 koche(id){const r=REZEPT.find(x=>x.id===id);if(!r||!this.zahle(r.k))return null;const mehr=id==='salbe'&&this.v.koennen.kraut?1:0;if(r.g)for(const a in r.g)this.gib(a,r.g[a]+mehr);if(r.v)this.lege(r.v);this.ereignis('koche',id,1);return r}
 // ---- Auftraege: je Person hoechstens einer ----
 // {id,p,typ,was,k,n,xp,lohn} aus der Kennung; Wiederholungen heissen w:typ:was:n:person
 auf(id){if(AUF[id])return{id,...AUF[id]};const[,typ,was,n,p]=id.split(':'),k=+n;return{id,p,typ,was,n:k,k:typ==='bring'?{[was]:k}:null,xp:typ==='erlege'||typ==='jagd'?50:30,w:1}}
 aktiv(p){const a=this.v.auf[p];return a?{...this.auf(a.id),z:a.z}:null}
 get offene(){return Object.keys(this.v.auf).map(p=>this.aktiv(p))}
 stand(a){return a.k?Math.min(...Object.entries(a.k).map(([x,n])=>Math.min(1,this.hab(x)/n))):Math.min(1,(a.z||0)/a.n)}
 fertig(a){return a&&this.stand(a)>=1}
 // was die Person als Naechstes braucht; null, wenn heute schon etwas erledigt wurde
 angebot(p){const v=this.v;if(v.auf[p])return null;const r=REIHE[p].find(id=>!v.erl[id]);if(r){if(r==='lumi2'&&v.stufe>=2)return this.auf('w:bring:beere:4:lumi');if(p!=='oruna'&&r.endsWith('2')&&v.letzt[p]===v.tag)return null;return this.auf(r)}if(v.letzt[p]===v.tag)return null;const L=WIEDER[p],[typ,was,n]=L[(v.tag+p.length)%L.length];return this.auf(`w:${typ}:${was}:${n}:${p}`)}
 nimm(p){const a=this.angebot(p);if(!a)return null;this.v.auf[p]={id:a.id,z:a.typ==='rede'?Object.keys(this.v.geredet).filter(x=>x!=='oruna').length:0};return a}
 schliesse(p){const a=this.aktiv(p);if(!this.fertig(a))return null;if(a.k)this.zahle(a.k);const v=this.v;delete v.auf[p];if(!a.w)v.erl[a.id]=v.tag;else if(p==='lumi'&&v.stufe>=2)v.erl.lumi2??=v.tag;v.letzt[p]=v.tag;if(a.lohn)for(const x in a.lohn)this.gib(x,a.lohn[x]);
  // Essen, das jemand bekommt, landet im Vorrat
  if(a.k)for(const x in a.k)if(SATT[x])this.lege(a.k[x]*SATT[x]);this.ep(a.xp);return a}
 ereignis(typ,was='',n=1,mitDako=false){for(const p in this.v.auf){const e=this.v.auf[p],a=this.auf(e.id);if(a.k||e.z>=a.n)continue;const passt=a.typ===typ&&(!a.was||a.was===was)||a.typ==='jagd'&&typ==='erlege'&&a.was===was&&mitDako;if(!passt)continue;e.z=Math.min(a.n,e.z+n);this.ruf('stand',{...a,z:e.z})}}
 rede(p){const v=this.v;if(v.geredet[p])return false;v.geredet[p]=1;if(p!=='oruna')this.ereignis('rede');return true}
}
void KNOTEN;
