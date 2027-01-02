// Abzeichen (V22): fuer jede erlegte Legende eines, dazu ein dauerhafter Vorteil bei der Jagd auf die gewoehnliche Art.
// Kein eigener Stand: Ein Abzeichen hat, wer die Legende in v5.legenden.tot stehen hat, auch in alten Spielstaenden.
// legenden.werte() legt die Arten nach jedem ausruesten() als J.werte.abz ab; gefragt wird mit abz(J,art). So gilt es auch bei Mitspielern, jeder mit dem eigenen J.
import {Z} from './zeichen.js';import {LEGENDEN,ALLE,NEU,stand,nameVon,dortLebt} from './legenden.js';import {WERTE} from './arten.js';
// Schaden und Beute mal so viel; sinn: so viel merkt das Tier noch von dir; gift: so stark wirken Biss und Stich; nah: auf diesen Anteil der Entfernung lassen dich Kleintiere heran
export const ABZ={schaden:1.2,beute:1.25,sinn:.85,gift:.5,nah:.6};
export const abz=(J,art)=>!!J?.werte?.abz?.has(art);
const GIFT=new Set(['viper','skorpion']),tx=(k,...a)=>C.t('v22.abz.'+k,...a);let C=null;
export const artName=art=>{const s=C.t((WERTE[art]?'tier.':'klein.')+art);return Array.isArray(s)?s[0]:s};
const nutzen=art=>tx(WERTE[art]?'gross':GIFT.has(art)?'gift':'klein');
const stueck=(k,da)=>{const q=LEGENDEN[k],n=artName(q.art);
 return`<li class="abz ${da?'da':''}"><i aria-hidden="true">${Z[q.bild]}</i><span><strong>${n}</strong><small>${da?nutzen(q.art):tx('offen')}</small>${da?`<small class="von">${nameVon(k)} · ${C.t('tag',da)}</small>`:''}</span></li>`};
function blatt(el){const L=stand(C.v5()),S=ALLE.filter(k=>L.tot[k]||dortLebt(k,L)),da=S.filter(k=>L.tot[k]);
 el.innerHTML=`<div class="abz-blatt"><p>${tx('was')}</p><p class="abz-zahl"><b>${da.length}</b> ${tx('von',S.length)}</p><ul>${[...da,...S.filter(k=>!L.tot[k])].map(k=>stueck(k,L.tot[k])).join('')}</ul><p><button class="knopf" data-blatt="legenden">${C.t('v12.legenden.titel')}</button></p></div>`;return tx('titel')}
export const abzeichen={name:'abzeichen',bereit(ctx){C=ctx;ctx.V5abz=k=>this.satz(k)},blatt:{abzeichen:blatt},zahl:()=>Object.keys(stand(C.v5()).tot).length,
 // gerade errungen: der Satz zur Karte
 satz:k=>{const a=LEGENDEN[k].art;return tx('neu',artName(a))+' '+nutzen(a)}};
