// Runden zu mehreren (V16): derselbe Server wie beim gemeinsamen Spiel (zusammen.js), aber ein eigener, kleiner Austausch. Wird nur in einer
// Rundensitzung geladen (spiel.js), zusammen.js dann nicht.
//
// Der Gastgeber fuehrt die Regeln (runde.js) und die Bots. Jeder entscheidet selbst, ob ihn etwas trifft (Deckung und Ausweichen so, wie er sie sieht),
// und meldet, wen von den Bots er trifft. Ein Gast bekommt den Stand der Runde viermal in der Sekunde und jedes Ereignis sofort.
// Pakete wie in zusammen.js: [an, leicht, art, …]. art 1: Zustand eines Spielers, art 2: JSON {k,…}, art 4: Bots (mitkampf.js)
// k vom Gast:       hallo bild bin waehle faellt ktreffer kstoss ktaumel phieb schuss
// k vom Gastgeber:  runde (welche Karte), rein (Platz und Stand), stand, platz (Wiedereinstieg), biss stoss pfeil (Bots), dazu bild phieb schuss weitergereicht
import {T} from './kern.js';import {Mitspieler,packe,lies,LANG} from './mitspieler.js';import {huelle} from './mittiere.js';import {packeKampf,nimmKampf,kampfAn,kampfAus,dann,getroffen,gestossen,taumelt} from './mitkampf.js';
import {ich as bild} from './gestalt.js';import {rein} from './speicher.js';import {TRUPP} from './rundenform.js';import {runden} from './runden.js';
const V=T.Vector3,WER='steinzeitjagd_name',HIN='steinzeitjagd_runde_netz',VERSION=document.querySelector('meta[name=version]')?.content||'?',PVP=.6,SUCHE=60,TAKT=1/15;
const e=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`),lade=(o,k)=>{try{return JSON.parse(o.getItem(k))}catch{return null}},merke=(o,k,x)=>{try{o.setItem(k,JSON.stringify(x));return true}catch{return false}};
const zahl=(x,m)=>Number.isFinite(x)&&Math.abs(x)<=m,punkt=(a,m)=>Array.isArray(a)&&a.length===3&&a.every(x=>zahl(x,m)),jetzt=()=>performance.now()/1000,enc=new TextEncoder,dec=new TextDecoder,_k=new V;
let C=null,tx=null,ws=null,id=0,wirt=false,stand='aus',grund='',haus=null,woher=null,suche=null,vorbei=false,info=null,seit=0,standT=0,kampfT=0,bildAlt='',still=false,ver=null,Kr=null,neuT=0;
const L=new Map,E=[];let warteInfo=[],warteRein=null;
const fort=new Map;// Name -> Punkte dessen, der gerade ging: kommt er nach einem Abriss wieder, behaelt er sie
const kenn=i=>'s'+i,nummer=k=>typeof k==='string'&&k[0]==='s'?+k.slice(1):0,von_=k=>L.get(nummer(k)),R=()=>runden.R,spielt=()=>!!C.jagd()?.d.runde&&!!R();

// ---------- Leitung ----------
function sende(an,leicht,art,b){if(ws?.readyState!==1)return;const p=new Uint8Array(3+b.length);p[0]=an;p[1]=leicht;p[2]=art;p.set(b,3);ws.send(p)}
const sag=(o,an=0)=>sende(an,0,2,enc.encode(JSON.stringify(o)));
function verbinde(adr,wort,name,host,wieder){
 if(!wieder)trenne();stand='sucht';grund='';wirt=!!host;vorbei=false;woher={adr,wort,name};merke(localStorage,WER,name);let w;
 try{w=ws=new WebSocket(`ws://${adr}/clan`)}catch{stand='aus';grund='netz';neu();return}
 w.binaryType='arraybuffer';const uhr=setTimeout(()=>{if(stand==='sucht'&&ws===w){grund='netz';w.close()}},9000);
 w.onopen=()=>w.send(JSON.stringify({room:wort,name,version:VERSION,host:host?1:0}));
 w.onmessage=m=>{if(ws!==w)return;try{typeof m.data==='string'?raum(JSON.parse(m.data,rein)):paket(new Uint8Array(m.data))}catch(x){console.error('Rundennetz',x)}};
 w.onclose=z=>{clearTimeout(uhr);if(ws!==w)return;const lief=stand==='da';ws=null;grund=z.code===4006?'version':z.reason||grund||(lief?'gone':'netz');fertig();
  // mitten in der Runde: eine Weile weiter versuchen
  if(!wirt&&!vorbei&&spielt()&&(lief||suche)&&!/^(word|wait|full|version)$/.test(grund)){if(!suche){suche={bis:jetzt()+SUCHE};C.meldung(tx('wieder'),'boese',9000)}if(jetzt()<suche.bis){stand='sucht';suche.z=setTimeout(()=>suche&&verbinde(woher.adr,woher.wort,woher.name,0,true),1500);neu();return}}
  const war=!!suche;suche=null;if(lief||war)C.meldung(vorbei?tx('f.gone'):tx('f.'+grund),'boese',9000);neu();if(!wirt&&(lief||war)&&C.jagd())setTimeout(()=>runden.raus(),2600)};
 neu()}
// alles, was an der Verbindung haengt
function fertig(){stand='aus';id=0;for(const p of L.values())p.weg();L.clear();C.S.gaeste=C.S.mitOrte=null;C.S.mit=0;takte(false);kampfAus();C.S.gast=0;warteRein?.(null);warteRein=null;info=null;ver=null;document.querySelector('#mitnamen')?.replaceChildren()}
function trenne(){const w=ws;ws=null;clearTimeout(suche?.z);suche=null;if(w){w.onclose=null;w.close()}fertig()}
function geh(){if(ws&&wirt)sag({k:'ende'});merke(sessionStorage,HIN,null);trenne()}
let uhrwerk=null;// Takt fuer ein Fenster im Hintergrund, wie in zusammen.js
function takte(an){if(!an){uhrwerk?.terminate();uhrwerk=null}else if(!uhrwerk)try{const u=URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'],{type:'text/javascript'}));uhrwerk=new Worker(u);uhrwerk.onmessage=()=>C.S.mitTakt?.();setTimeout(()=>URL.revokeObjectURL(u),5000)}catch(x){console.warn('Takt',x)}}
const figur=()=>({ich:bild(),ruest:C.v5().ruest?.an||{}});
function kommt(p){if(!L.has(p.id))L.set(p.id,new Mitspieler(p.id,String(p.name).slice(0,20),C.S))}
function raum(o){
 if(o.t==='you'){stand='da';id=o.id;takte(true);for(const p of o.who)if(p.id!==id)kommt(p);bildAlt=JSON.stringify(figur());if(!wirt){merke(sessionStorage,HIN,woher);sag({k:'hallo',...figur()})}else if(R()&&!R().fern)runden.benenne(kenn(id));C.S.mit=L.size}
 else if(o.t==='join'){kommt(o);C.meldung(tx('da',e(o.name)),'gut');C.S.ton.spiel('fund',.4)}
 else if(o.t==='leave'){const p=L.get(o.id);if(p){p.weg();p.el?.remove();L.delete(o.id);C.meldung(tx('weg',e(p.name)));if(wirt&&R()){const q=R().S.L[kenn(o.id)];if(q)fort.set(p.name,{R:R(),t:jetzt(),p:q.p,k:q.k,f:q.f});R().geht(kenn(o.id));runden.fuelle()}}}
 C.S.mit=L.size;neu()}
function paket(b){
 const von=b[0],art=b[2];
 if(art===1){const p=b[3];if(p===id||wirt&&p!==von)return;const q=L.get(p);if(!q||b.length<4+LANG)return;const z=lies(new DataView(b.buffer,b.byteOffset),4);if(z)q.nimm(z,jetzt());if(wirt&&L.size>1)for(const x of L.keys())if(x!==von)sende(x,1,1,b.subarray(3));return}
 if(art===4){if(wirt||!spielt()||!Kr||b.length<8)return;const t=new DataView(b.buffer,b.byteOffset+3).getUint32(0)/1000,v=jetzt()-t;ver=ver===null||Math.abs(v-ver)>5||v<ver?v:ver+(v-ver)*.004;C.S.zeitN=jetzt()-ver;nimmKampf(b.subarray(3));return}
 if(art!==2)return;const o=JSON.parse(dec.decode(b.subarray(3)),rein);wirt?vomGast(o,von,L.get(von)):vomWirt(o)}

// ---------- Gastgeber ----------
const KAMPF={ktreffer:(o,H)=>getroffen(Kr,o,H),kstoss:(o,H)=>gestossen(Kr,o,H),ktaumel:(o,H)=>taumelt(Kr,o,H)};
function vomGast(o,von,p){
 if(!p)return;o.id=von;const k=o.k,r=R(),weiter=()=>{for(const x of L.keys())if(x!==von)sag(o,x)};
 if(k==='hallo'||k==='bild'){p.bild(o.ich,o.ruest||{});if(k==='hallo'){p.w=0;for(const q of L.values())if(q!==p&&q.ich)sag({k:'bild',id:q.id,ich:q.ich,ruest:q.ruest},von);sag({k:'bild',id,...figur()},von);sag({k:'runde',...info||{}},von)}o.k='bild';weiter();neu();return}
 if(k==='bin'){p.w=[0,1,2].includes(o.w)?o.w:0;p.will=true;nimmAuf(p);return}
 if(!r||r.fern)return;const q=r.S.L[kenn(von)];
 if(k==='waehle'){p.w=[0,1,2].includes(o.w)?o.w:0;r.waehle(kenn(von),p.w)}
 else if(k==='faellt'){if(q){const P=p.Z.p;r.faellt(kenn(von),typeof o.durch==='string'&&r.S.L[o.durch]?o.durch:null,[P.x,P.z]);standT=0}}
 else if(KAMPF[k]){if(p.H&&q&&!q.tot&&runden.kampf())KAMPF[k](o,p.H)}
 else if(k==='phieb'){if(o.an===id)phieb(o);else if(L.has(o.an))sag(o,o.an)}
 else if(k==='schuss'){schuss(o);weiter()}}
// ein Gast steht bereit: Platz geben. Laedt der Gastgeber noch, wartet er bis auf()
function nimmAuf(p){const r=R();if(!p.will||!r||r.fern||!runden.laeuft)return;p.will=false;const k=kenn(p.id);if(!r.S.L[k]&&!r.beitritt(k,{w:p.w}))return;const a=fort.get(p.name);fort.delete(p.name);if(a?.R===r&&jetzt()-a.t<90){const q=r.S.L[k];q.p=a.p;q.k=a.k;q.f=a.f}runden.fuelle();sag({k:'rein',p:r.einstieg(k,runden.orte()),S:r.S,leute:runden.schar.v.leute,karte:r.S.karte},p.id);standT=0}

// ---------- Gast ----------
function vomWirt(o){const k=o.k,J=C.J;
 if(k==='bild')L.get(o.id)?.bild(o.ich,o.ruest||{});
 else if(k==='runde'){info=o.karte?{art:o.art,karte:o.karte}:null;const w=warteInfo;warteInfo=[];if(info)for(const f of w)f(info);else warteInfo=w;neu();if(info&&spielt()&&!w.length)/* nach einem Abriss steht dieselbe Karte meist noch */suche&&R().S.karte===info.karte&&R().S.art===info.art?runden.wieder():runden.weiter()}
 else if(k==='rein'){suche=null;const f=warteRein;warteRein=null;f?.(o)}
 else if(k==='welt'){vorbei=true;grund='host';trenne();grund='host';neu()}
 else if(k==='ende')vorbei=true;
 else if(!spielt()||!R().fern)return;
 else if(k==='stand'){runden.stand(o.S,o.E||[],o.leute)}
 else if(k==='platz'){if(Array.isArray(o.p)&&zahl(o.p[0],1e6)&&zahl(o.p[1],1e6))runden.steigEin(o.p)}
 else if(k==='phieb')phieb(o);
 else if(k==='schuss')schuss(o);
 else if(C.zustand()==='tot')return;
 else if(k==='biss'&&o.n>0&&o.n<400){if(o.kid)dann(+o.t||0,()=>hieb(o))}
 else if(k==='pfeil')dann(+o.t||0,()=>pfeil(o));
 else if(k==='stoss'&&punkt(o.v,40)){J.v.x+=o.v[0];J.v.z+=o.v[2];if(o.v[1]>0){J.v.y=o.v[1];J.boden=false}}}

// ---------- Kampf ----------
const gegner=p=>{const r=R(),k=kenn(p.id),q=r?.S.L[k];return!!q&&p.da&&!p.Z.tot&&!q.tot&&r.feind(runden.ich,k)};
function stossen(p,w,v){if(!zahl(w,3))return;const J=C.J,dx=J.p.x-p.x,dz=J.p.z-p.z,n=1/(Math.hypot(dx,dz)||1),k=J.wehrte?.(v)?J.abw.art==='deckung'?1.1*w:0:2.2*w;J.v.x+=dx*n*k;J.v.z+=dz*n*k}
// ein anderer Spieler schlaegt nach mir
function phieb(o){const J=C.J,p=L.get(o.id);if(!spielt()||!p||!gegner(p)||C.zustand()==='tot'||J.unverwundbar||!zahl(o.n,400)||!(o.n>0)||Math.hypot(p.Z.p.x-J.p.x,p.Z.p.z-J.p.z)>6)return;
 J.schaden(o.n*PVP,/^(speer|keule|axt)$/.test(o.art)?o.art:'keule',p.Z);stossen(p.Z.p,o.w,p.Z)}
function hiebAuf(waffe,n,wucht,weite){const J=C.J;let b=null,bd=weite+.35;if(stand!=='da'||!runden.kampf())return null;
 for(const p of L.values()){if(!gegner(p))continue;const x=p.Z.p.x-J.p.x,z=p.Z.p.z-J.p.z,d=Math.hypot(x,z),w=Math.atan2(-x,-z)-J.yaw;if(d<bd&&Math.abs(Math.atan2(Math.sin(w),Math.cos(w)))<.6&&Math.abs(p.Z.p.y-J.p.y)<2.2){bd=d;b=p}}
 if(!b)return null;const p=new V(b.Z.p.x,b.Z.p.y+1.2,b.Z.p.z);C.S.ton.spiel('treffer_fleisch',.8,p);sag({k:'phieb',an:b.id,id,n:+n.toFixed(1),art:waffe,w:wucht},wirt?b.id:0);return{w:{mitspieler:1,tot:false},zone:'Brust',p}}
// ein Bot trifft mich (Gast)
function hieb(o){const J=C.J,v=runden.schar.da(o.kid)?.h;if(!spielt()||C.zustand()==='tot'||!v||o.r&&Math.hypot(v.p.x-J.p.x,v.p.z-J.p.z)>o.r)return;J.schaden(o.n,String(o.art),v);stossen(v.p,o.w,v)}
function flug(o,von,partei,s){still=true;try{C.S.Ge.neu(o.typ,_k.set(...o.o),new V(...o.v),{schaden:Math.min(160,Math.max(0,+o.s||0))*s,von,partei,netz:1});C.S.ton.spiel(o.typ==='pfeil'?'sehne':'schwung',.7,_k)}finally{still=false}}
const echt=o=>/^(pfeil|speer)$/.test(o.typ)&&punkt(o.o,1e6)&&punkt(o.v,120)&&spielt();
function pfeil(o){const v=runden.schar.da(o.von)?.h;if(echt(o)&&v)flug(o,v,runden.partei(o.von),1)}
function schuss(o){const p=L.get(o.id);if(p&&echt(o)&&R().S.L[kenn(p.id)])flug(o,p.Z,runden.partei(kenn(p.id)),PVP)}
function lausche(){const G=C.S.Ge,neu_=G.neu;G.neu=function(typ,o,v,x={}){const g=neu_.call(this,typ,o,v,x);if(still||!ws||!L.size)return g;const q={typ,o:[g.p.x,g.p.y,g.p.z],v:[g.v.x,g.v.y,g.v.z],s:g.schaden};
  if(wirt&&x.von?.kopf)sag({k:'pfeil',von:x.von.kopf.id,t:Math.round(performance.now()),...q});else if(x.von===C.J)sag({k:'schuss',id,...q});return g};
 // Geschosse der anderen stecken nur: wen sie treffen, meldet der Schuetze selbst
 const me=G.beiMensch;G.beiMensch=(w,zone,g,p,d,kn,k)=>{if(!g.netz)return me(w,zone,g,p,d,kn,k);C.S.einschlag(w,zone,p,d,k,g.typ);if(!w.tot)w.T?.ruck?.(d,.7,true)}}

// ---------- Fuer runden.js ----------
export const rnetz={name:'rundennetz',
 get an(){return stand==='da'},get wirt(){return stand==='da'&&wirt},get gast(){return!wirt&&(stand==='da'||!!suche)},get kenn(){return kenn(id)},get lage(){return{stand,grund,wirt,id,haus,info,suche:!!suche}},get L(){return L},
 verbinde,geh,abriss(){ws?.close()},/* nur fuer Pruefungen */
 // Gastgeber: diese Karte kommt jetzt. Gast: warten, bis sie feststeht
 sage(o){info=o;if(wirt&&ws)sag({k:'runde',...o})},
 naechste:()=>info?Promise.resolve(info):new Promise(r=>warteInfo.push(r)),
 bin:w=>new Promise(r=>{warteRein=r;sag({k:'bin',w});setTimeout(()=>{if(warteRein===r){warteRein=null;r(null)}},20000)}),
 // die Karte steht
 auf(){Kr=runden.schar;if(wirt)for(const p of L.values())nimmAuf(p);else{C.S.gast=1;C.S.zeitN=jetzt()-(ver??0);kampfAn(C.S,Kr,o=>sag(o),()=>id,n=>L.get(n)?.Z)}},
 ereignis(e_){if(wirt&&L.size){E.push(e_);standT=0}},
 platz(k,p){if(von_(k))sag({k:'platz',p},nummer(k))},
 faellt(durch){sag({k:'faellt',durch})},waehle(w){sag({k:'waehle',w})},
 nameVon:k=>k===kenn(id)?null:von_(k)?.name,
 figur(k){const p=von_(k);return p?.da&&!p.Z.tot?{p:p.Z.p,yaw:p.Z.yaw+Math.PI}:null},
 kennung(w){if(w?.mit)return kenn(w.mit.id);for(const p of L.values())if(p.H===w)return kenn(p.id);return null},
 async bereit(ctx){C=ctx;tx=(k,...a)=>C.t('v10.netz.'+k,...a);lausche();C.S.mitHieb=hiebAuf;runden.netz=rnetz;
  const h=lade(sessionStorage,HIN);if(h?.adr)verbinde(h.adr,h.wort,h.name||'?');
  try{const r=await fetch(new URL('clan/room',location.href));if(r.ok){haus=await r.json();neu()}}catch{/* nur Gast */}},
 bild(dt){
  if(stand!=='da'||!C)return;const j=jetzt(),J=C.J,S=C.S,r=R(),da=spielt();
  for(const p of L.values()){if(!da){if(p.F)p.weg();continue}const q=r.S.L[kenn(p.id)];p.clan=q?runden.partei(kenn(p.id)):'clan';p.schritt(dt,j);const t=p.F?.t,m=q&&r.A.mann?q.m:-1;if(t&&(t!==p.gefT||m!==p.gefM)){p.gefT=t;p.gefM=m;TRUPP.kleide(S,t,m,kenn(p.id))}}
  S.mitOrte=da?[...L.values()].filter(p=>p.da&&p.still<3).map(p=>p.Z.p):null;
  if(da&&!wirt){if(ver!==null)S.zeitN=j-ver;S.mitKampf?.schritt()}
  if(da&&j-seit>=TAKT){seit=j;const b=new Uint8Array(1+LANG);b[0]=id;packe(new DataView(b.buffer),1,J,performance.now(),C.zustand()==='tot');sende(0,1,1,b)}
  if(wirt){const G=da?[...L.values()].filter(p=>p.da&&p.still<3&&r.S.L[kenn(p.id)]):[];S.gaeste=G.length?G.map(p=>p.H??=huelle(p.Z,o=>sag(o,p.id))):null;
   for(const p of G)p.H.nurVon=r.S.L[kenn(p.id)].frisch>0?p.H:null;
   if(G.length&&j-kampfT>=.1){kampfT=j;const nr=F=>F===J?id:G.find(q=>q.H===F)?.id||0;for(const p of G)sende(p.id,1,4,packeKampf(Kr,p.Z.p,nr,p.clan))}
   if(da&&L.size&&(E.length||j-standT>=.25)){standT=j;const l=neuT!==(neuT=Object.keys(runden.schar.v.leute).length)?{leute:runden.schar.v.leute}:{};sag({k:'stand',S:r.S,E:E.splice(0),...l})}}
  namen(da)},
 selten(){if(stand!=='da')return;const f=JSON.stringify(figur());if(f!==bildAlt){bildAlt=f;sag({k:'bild',id,...figur()})}},
 // ---------- Blatt (Teil des Blatts „Runden“) ----------
 blattteil(){const n=lade(localStorage,WER)||'',f=grund?`<p class="nz-f" role="alert">${tx('f.'+grund)}</p>`:'';if(stand==='sucht')return`<h3>${tx('titel')}</h3><p>${tx('warte')}</p>`;
  if(stand==='da'){const W=`<h3>${tx('wer')}</h3><ul class="nz-wer">${[[id,n||'?'],...[...L.values()].map(p=>[p.id,p.name])].sort((a,b)=>a[0]-b[0]).map(([i,x])=>`<li><b>${e(x)}</b>${i===id?' '+tx('du'):''}</li>`).join('')}</ul>`;
   return(wirt?`<h3>${tx('titel')}</h3><p>${tx('offen')}</p><p class="nz-wort">${e(haus?.room||'')}</p><p class="nz-adr">${(haus?.at||[]).map(a=>`<code>http://${e(a)}:${haus.port}/</code>`).join(' ')}</p>`:'')+W+`<nav><button type="button" data-rnetz="geh">${tx(wirt?'schliess':'geh')}</button></nav>`}
  if(!haus)return f;if(!haus.open)return`<p class="hinweis">${tx('zu')}</p>`;
  return`${f}<h3>${tx('titel')}</h3><label><span>${tx('name')}</span><input type="text" name="rname" maxlength="20" autocomplete="off" value="${e(n)}"></label><nav><button type="button" data-rnetz="oeffne">${tx('oeffne')}</button></nav>`},
 klick(b){const k=b?.dataset?.rnetz;if(!k)return false;C.S.ton.spiel('klick',.5);if(k==='oeffne')verbinde(location.host,haus.room,document.querySelector('input[name=rname]')?.value.trim()||'?',1);else if(wirt){geh();neu()}else runden.raus();return true}};
const neu=()=>runden.zeichne?.();
// Namen ueber den Koepfen: die eigenen Leute immer, Gegner nur aus der Naehe
function namen(an){const K=C.S.K.C,b=innerWidth,h=innerHeight;let H=document.querySelector('#mitnamen');if(!H){H=document.createElement('div');H.id='mitnamen';H.setAttribute('aria-hidden','true');document.querySelector('#hud').append(H)}
 for(const p of L.values()){if(!p.el?.isConnected){p.el=document.createElement('span');p.el.textContent=p.name;H.append(p.el)}
  const q=p.kopf(_k),d=q.distanceTo(K.position),weit=p.clan==='clan'?90:16;q.project(K);const da=an&&p.F&&!p.Z.tot&&q.z<1&&q.z>-1&&d<weit;p.el.hidden=!da;if(da){p.el.style.transform=`translate(-50%,-100%) translate(${((q.x+1)/2*b).toFixed(1)}px,${((1-q.y)/2*h).toFixed(1)}px)`;p.el.style.opacity=Math.min(1,(weit-d)/(weit*.3)).toFixed(2)}}}
