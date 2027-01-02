// Formen der neuen Waffen (V22): Steinschleuder, Blasrohr mit Dornen, Wurfholz, Dolch, Langschild. Schaft nach -z wie in form.js.
import {Form,C,v3} from './form.js';import {Z} from './zeichen.js';
const PI=Math.PI,{sin,cos,abs,max,min,sqrt}=Math;
// Stein: ein Kiesel, leicht flach
export function kieselForm(r=.026){const f=new Form;f.rohr([-1,-.86,-.5,0,.5,.86,1].map(t=>v3(0,0,r*t)),[.15,.56,.90,1,.88,.52,.12].map(k=>k*r),[.27,.25,.23],0,{seg:12,sub:3,flach:.82,rau:.05});return f}
// Dorn fuers Blasrohr: duenner Holzdorn, hinten ein Bausch Pflanzenwolle, vorn dunkel vom Gift. Ursprung in der Mitte, Spitze bei -.09
export function dornForm(){const f=new Form;f.rohr([v3(0,0,.07),v3(0,0,0),v3(0,0,-.06),v3(0,0,-.09)],[.0016,.0019,.0015,.0002],C.hell,0,{seg:6,sub:2});f.rohr([v3(0,0,-.055),v3(0,0,-.082)],[.0021,.0009],[.05,.035,.02],0,{seg:6,sub:1});
 f.rohr([v3(0,0,.040),v3(0,0,.055),v3(0,0,.075),v3(0,0,.088)],[.003,.0085,.0090,.002],[.62,.58,.48],6,{seg:10,sub:3,rau:.25});return f}
// Wurfholz: flaches, gebogenes Holz. flug: liegt in der Ebene x-z um den Schwerpunkt (so dreht es sich und so liegt es), sonst in der Hand, Griff bei 0
export function wurfholzForm(flug){const f=new Form,P=[[.11,0],[.02,-.004],[-.12,.004],[-.25,.035],[-.37,.095],[-.47,.175]],g=flug?[-.19,.045]:[0,0];
 const Q=P.map(([z,q])=>flug?v3(q-g[1],0,z-g[0]):v3(0,q,z));
 f.rohr(Q,[.0165,.0180,.0215,.0245,.0235,.0120],C.holz,0,{seg:14,sub:6,flach:flug?.42:.42,rau:.03,w0:flug?0:PI/2});
 const a=flug?v3(-g[1],0,.085-g[0]):v3(0,0,.085),b=flug?v3(-.003-g[1],0,-.02-g[0]):v3(0,-.003,-.02);f.wickel(a,b,.0190,20,.0019,C.leder);return f}
// Dolch: Klinge aus Feuerstein in einem Knochengriff, mit Sehne gebunden
export function dolchForm(){const f=new Form;
 f.rohr([v3(0,.002,.085),v3(0,0,.05),v3(0,-.002,0),v3(0,0,-.055),v3(0,0,-.075)],[.0185,.0150,.0140,.0155,.0120],C.knochen,2,{seg:12,sub:5,flach:.84,rau:.04});
 f.klinge(v3(0,0,-.058),v3(0,0,-1),v3(0,1,0),.175,.042,.015,37,C.stein,t=>t<.12?.72+t*1.6:max(.02,.96-.25*t-.68*Math.pow(t,3.4)));
 f.wickel(v3(0,0,-.040),v3(0,0,-.076),.0158,9,.0017,C.sehne);f.wickel(v3(0,0,.035),v3(0,-.001,-.018),.0150,13,.0019,C.leder);
 f.rohr([v3(0,.014,.088),v3(.004,.006,.112),v3(-.003,-.022,.104)],[.0022,.0020,.0012],C.leder,1,{seg:5,sub:4});return f}
// Blasrohr: Mundstueck bei 0, Ende bei -1.30. Zwei Halbschalen, mit Bast umwickelt
export function blasrohrForm(){const f=new Form,L=1.30;
 f.rohr([v3(0,0,.012),v3(0,0,-.03),v3(.002,-.002,-L*.5),v3(0,0,-L)],[.0195,.0165,.0148,.0138],C.holz,0,{seg:14,sub:10,rau:.03});
 f.rohr([v3(0,0,.022),v3(0,0,-.022)],[.0235,.0225],C.knochen,2,{seg:14,sub:2});
 for(let i=0;i<13;i++){const z=-.10-i*.095;f.wickel(v3(0,0,z),v3(0,0,z-.028),.0170-.0022*i/12,7,.0014,i%4===1?C.ocker.map(x=>x*.6):C.sehne)}
 f.rohr([v3(0,0,-L+.004),v3(0,0,-L-.001)],[.0098,.0096],[.012,.010,.008],0,{seg:10,sub:1});return f}
// Steinschleuder. art 0: haengt in der Hand, 1: kreist gestreckt (nach -z), 2: leer nach dem Wurf
export function schleuder22Form(art=0){const f=new Form,l=art===0?.50:.58,an=art===0?(t,s)=>v3(s*.014*sin(t*PI),-l*t,s*.006):(t,s)=>v3(s*.018*sin(t*PI),s*.004-.02*sin(t*PI),-l*t);
 for(const s of[-1,1])f.rohr([0,.25,.5,.75,1].map(t=>an(t*.9,s)),.0030,C.sehne,4,{seg:6,sub:4,deckel:0});
 const e=an(1,0),d=art===0?v3(0,-1,0):v3(0,0,-1);
 // Lederbeutel, offen; bei 0 und 1 liegt der Stein darin
 f.rohr([-.055,-.030,0,.030,.050].map(t=>v3(e.x+d.x*t,e.y+d.y*t+(art===2?-.01:0),e.z+d.z*t)),[.005,.022,.030,.024,.004],C.leder,1,{seg:12,sub:4,flach:art===2?.35:.9,rau:.06});
 if(art<2)f.rohr([-1,-.5,0,.5,1].map(t=>v3(e.x+d.x*.026*t,e.y+d.y*.026*t,e.z+d.z*.026*t)).map(p=>art===0?p.add(v3(0,0,-.012)):p.add(v3(0,.012,0))),[.006,.022,.026,.022,.006],[.27,.25,.23],0,{seg:11,sub:3,rau:.05});
 f.wickel(v3(0,.022,0),v3(0,-.022,0),.0075,10,.0022,C.leder);return f}
// Langschild: gespaltene Staebe in einem gebogenen Rahmen, vorn Leder mit Ocker, 1,02 m hoch. w wie beim Flechtschild: 0 heil, 1 angeschlagen, 2 fast hin
export function langschildForm(w=0){const f=new Form,H=.51,B=.255,N=9,tief=x=>-.045*(1-(x/B)**2);
 const rand=a=>{const c=cos(a),s=sin(a),k=Math.pow(abs(c),.72)*Math.sign(c)*B,y=Math.pow(abs(s),.80)*Math.sign(s)*H;return v3(k,y,tief(k)*.9)};
 const bruch=w===0?{}:w===1?{1:[.16,1],2:[.27,1],6:[-.24,-1]}:{0:[-.05,1],1:[.02,1],2:[.12,1],5:[.24,1],6:[-.10,-1],7:[.02,-1],8:[.12,1]};
 // Staebe; gebrochene enden gesplittert, der Rest fehlt
 for(let i=0;i<N;i++){const x=-B*.86+i/(N-1)*B*1.72,h=H*Math.pow(1-Math.pow(abs(x)/B,1.35),.42)*.985,q=bruch[i];let u=-h,o=h;if(q){if(q[1]>0)o=q[0];else u=q[0]}const z=tief(x)+.026,r=t=>.0252-.005*Math.pow(abs(t*2-1),5);
  f.rohr([v3(x,u,z+.004),v3(x+.002,(u+o)/2,z-.004),v3(x,o,z+.004)],r,i%2?C.hell:C.holz,0,{seg:10,sub:7,rau:.05});
  if(q)for(let k=0;k<4;k++){const e=q[1]>0?o:u,s=q[1]>0?1:-1,d=(k-1.5)*.010;f.rohr([v3(x+d,e-s*.02,z),v3(x+d*1.5,e+s*(.03+.022*((k*7+i)%4)),z-.006*k)],[.0060,.0004],C.hell,0,{seg:5,sub:2})}}
 // Querhoelzer hinten, Lederband
 for(const y of[-.30,0,.30])f.rohr([v3(-B*.88,y,.052),v3(0,y,.016),v3(B*.88,y,.052)],.0105,C.dunkel,0,{seg:7,sub:5});
 // Rahmen: bei fast hin fehlt oben ein Stueck
 {const P=[],a0=w===2?PI*.5+.55:0,a1=w===2?PI*2.5-.25:PI*2;for(let i=0;i<=40;i++)P.push(rand(a0+(a1-a0)*i/40));f.rohr(P,.0165,C.leder,1,{seg:8,sub:2,deckel:w===2?1:0,rau:.05});
  for(let k=0;k<26;k++){const a=a0+(a1-a0)*(k+.5)/26,p=rand(a-.03),q=rand(a+.03);f.wickel(p,q,.0188,2,.0016,C.sehne)}}
 // Leder vorn: drei Bahnen mit Ockerstreifen; die zerrissenen haengen kuerzer
 const bahn=(y0,y1,c,riss=0)=>f.platte((u,v)=>{const x=(u-.5)*2*B*.90*Math.pow(1-Math.pow(abs(y0+(y1-y0)*v)/H*.98,2.6),.36),y=y0+(y1-y0)*v*(1-riss*(.35+.5*abs(sin(u*11+2))));return v3(x,y,tief(x)-.020-.003*sin(u*9)*sin(v*PI))},18,6,c,1);
 const le=C.leder.map(x=>x*1.5),oc=C.ocker.map(x=>x*.75);
 const lo=C.leder.map(x=>x*1.15);if(w<2)bahn(.415,.262,lo,w?.75:0);bahn(.258,.212,oc,w===2?.5:0);bahn(.208,.030,le,w===2?.75:w===1?.30:0);bahn(.026,-.026,oc,w===2?.9:0);bahn(-.030,-.208,le,w===2?.45:0);bahn(-.212,-.258,oc);bahn(-.262,-.415,lo,w===2?.85:w===1?.35:0);
 f.platte((u,v)=>{const a=u*PI*2,r=.062*v*(1+.05*sin(a*4));return v3(cos(a)*r,sin(a)*r*1.15-.015,-.088-.020*(1-v*v))},22,5,C.leder,1);
 f.rohr([v3(0,-.10,.030),v3(0,-.075,.068),v3(0,0,.078),v3(0,.075,.068),v3(0,.10,.030)],.0108,C.leder,1,{seg:8,sub:5});return f}
// Zeichen fuer Werkstatt und Waffenfeld
const S=i=>`<svg class="bild" viewBox="0 0 24 24" aria-hidden="true">${i}</svg>`,st='fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"';
Object.assign(Z,{
 /* 'stein' ist schon der Baustoff */w_stein:S(`<path ${st} stroke-width="1.3" d="M4 3.500C7 9 9 12.500 13.500 15.500M4 3.500c4.500 3 8.500 5 13.500 8"/><path fill="currentColor" d="M12.500 15.800c-.8-2.600 2.200-5.300 5-4.300 2.400.9 3 4 1.200 6-1.900 2-5.400 1.300-6.200-1.700z"/><path ${st} stroke-width="1.600" d="M3 5.500 5.500 2.500"/>`),
 blas:S(`<path ${st} stroke-width="2.400" d="M2.800 17.500 16 8.500"/><path ${st} stroke-width="1" d="m5.500 13.800 1.900 2.800M9.500 11l1.900 2.800"/><path fill="currentColor" d="m22.500 4-4.300 2.100.9 1.300z"/><path ${st} stroke-width="1.200" d="M18.800 6.700 17 7.900"/>`),
 wurfholz:S(`<path fill="currentColor" d="M3.500 21.500c-1-.6-1.200-1.700-.6-2.700 3.300-5.300 4.300-9.800 9.300-13.300 3.300-2.300 7.300-2.600 9-2.400 1 .1 1.100 1.500.2 1.900-3.800 1.500-6.900 2.600-9.100 6-2 3.200-3 7.200-6 10.300-.8.8-2 .8-2.800.2z"/><path ${st} stroke-width="1" d="m19.500 9 2 1.600M17 11.500l1.600 2.300"/>`),
 dolch:S(`<path fill="currentColor" d="M21.500 2.500c.4 4.500-2.600 9-7.700 12.300l-3.800-3.700C13.200 6 17.300 2.800 21.500 2.500z"/><path ${st} stroke-width="2.600" d="m10.500 13.500-6 6.300"/><path ${st} stroke-width="1.700" d="m8.600 11.400 4.200 4.200"/>`),
 langschild:S(`<path ${st} stroke-width="1.900" d="M12 2.200c4.300 0 6.300 2.800 6.300 9.800S16.300 21.800 12 21.800 5.700 19 5.700 12 7.700 2.200 12 2.200z"/><path ${st} stroke-width="1.100" d="M9 3v18M15 3v18M6 8.300h12M6 15.700h12"/><circle cx="12" cy="12" r="1.900" fill="currentColor"/>`)});
