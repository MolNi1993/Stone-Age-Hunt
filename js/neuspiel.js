// Neues Spiel (V22): die Welt, in der man gerade ist, beginnt wieder am ersten Tag. Der alte Stand geht nie verloren:
// Er kommt zuerst auf einen freien Platz (staende.js), und ladeStand() hebt ihn zusaetzlich auf Platz 0 auf („vor dem letzten Laden“).
// Einstellungen, freigeschaltete Trachten und die andere Welt bleiben, sie liegen unter eigenen Schluesseln.
import {ablage,legeAb,ladeStand,huelle,frei,plaetze} from './speicher.js';import {MODUS} from './modus.js';
const tx=(k,...a)=>C.t('v22.neu.'+k,...a);let C=null,frage=false,fehler='';
const darf=()=>!C.S.gast&&!C.S.mitglied&&!(C.S.mit>0)&&!ablage.anderswo;
// noch nichts gespielt: dann braucht es den Knopf nicht
export const frisch=v=>!v.geredet?.oruna&&v.tag===1&&v.stunde===8;
function blatt(el){
 if(document.body.dataset.blatt!=='neuspiel'){frage=false;fehler=''}
 if(!darf()){el.innerHTML=`<p>${C.t('v13.stand.nichtHier')}</p>`;return tx('titel')}
 const h=huelle({st:C.st},MODUS),i=frei(MODUS);
 el.innerHTML=`<div class="neu-blatt"><p>${tx('was',MODUS==='tal'?tx('tal'):C.t('v7.modus.'+MODUS))}</p><ul><li>${tx('jetzt',C.t('tag',h.tag),C.t('v13.stand.leute',h.leute))}</li><li>${i?tx('platz',i):tx('voll')}</li><li>${tx('bleibt')}</li></ul>${fehler?`<p class="hinweis boese" role="status">${fehler}</p>`:''}<p class="neu-tun"><button class="knopf${frage?' frage':''}" data-neu="los">${tx(frage?'wirklich':'los')}</button> <button class="knopf" data-tu="menue">${tx('nein')}</button></p></div>`;
 return tx('titel')}
// sichern, leeren, neu laden. Gibt false zurueck, wenn etwas nicht geht; dann ist der alte Stand unveraendert
export function beginne(){
 C.sichern();if(!C.sichere())return false;
 const h=huelle({st:C.st},MODUS),i=frei(MODUS);
 if(i&&(!legeAb(h,i)||plaetze(MODUS)[i]?.tag!==h.tag))return false;
 return ladeStand({...huelle({st:{}},MODUS),st:{}},C.ein)}
export const neuspiel={name:'neuspiel',bereit(ctx){C=ctx},blatt:{neuspiel:blatt},
 klick(b){if(b.dataset.neu!=='los')return false;if(!darf())return true;C.S.ton.spiel('klick',.5);
  if(!frage){frage=true;fehler='';C.zeige('neuspiel',1);document.querySelector('[data-neu=los]')?.focus();return true}
  frage=false;if(beginne()){location.reload();return true}
  fehler=C.t('v13.stand.voll');C.zeige('neuspiel',1);return true}};
