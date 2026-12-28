// Zeichen und Ueberschriften in die Seite setzen
import {Z} from './zeichen.js';
const s=(q,n)=>document.querySelectorAll(q).forEach(e=>e.innerHTML=Z[n]);
s('.leben .z','herz');s('.kraft .z','lunge');s('.luft .z','luft');s('#auge .z','auge');s('#windz .z','wind');s('[data-w=bogen] .z','bogen');s('[data-w=speer] .z','speer');s('[data-w=fackel] .z','fackel');s('[data-w=keule] .z','keule');s('[data-w=bola] .z','bola');s('.heil .z','salbe');
