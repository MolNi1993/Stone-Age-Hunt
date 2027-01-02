// Kern: Renderer, gemeinsame Shader-Bausteine, Schatten, Nachbearbeitung
import * as T from 'three';import {Belichtung,OERTLICH} from './belichtung.js';import {linse,LINSE} from './objektiv.js';import {Bildschluss,abtastungen,schaerfe} from './bildschluss.js';import {Umlicht} from './umlicht.js';import {Hautbild} from './hauttiefe.js';
import {LICHTER_Q} from './lichterform.js';import {Packer} from './packen.js';import {Sichtfrage} from './sichtfrage.js';
export {T};
// Unsichtbare Hautnetze (andere Feinheitsstufen) brauchen keine Matrizen: bei hundert Leuten sind das ueber zweitausend Umkehrungen je Bild
{const P=T.SkinnedMesh.prototype,alt=P.updateMatrixWorld;P.updateMatrixWorld=function(f){if(this.visible)alt.call(this,f)}}
// Knochen zeichnen nichts. Unsichtbar geboren (tier.js), geht der Durchlauf des Szenenbaums nur in die hinein, an denen etwas haengt (ein Pfeil im Leib)
for(const n of['add','attach']){const alt=T.Object3D.prototype[n];T.Bone.prototype[n]=function(...L){const r=alt.apply(this,L);for(const k of L)if(!k.isBone||k.visible)for(let b=this;b?.isBone;b=b.parent)b.visible=true;if(L.some(k=>!k.isBone))this.traegt=true;return r}}
// Alle Knochen einer Figur in einem Zug, Eltern zuerst: dasselbe Ergebnis wie updateMatrixWorld, ohne den Weg durch den Baum
export function knochen(L){for(let i=0,n=L.length;i<n;i++){const b=L[i],o=b.position,q=b.quaternion,s=b.scale,m=b.matrix.elements,w=b.matrixWorld.elements,P=b.parent.matrixWorld.elements;
  const x=q._x,y=q._y,z=q._z,v=q._w,x2=x+x,y2=y+y,z2=z+z,xx=x*x2,xy=x*y2,xz=x*z2,yy=y*y2,yz=y*z2,zz=z*z2,wx=v*x2,wy=v*y2,wz=v*z2,sx=s.x,sy=s.y,sz=s.z;
  const a0=m[0]=(1-(yy+zz))*sx,a1=m[1]=(xy+wz)*sx,a2=m[2]=(xz-wy)*sx,b0=m[4]=(xy-wz)*sy,b1=m[5]=(1-(xx+zz))*sy,b2=m[6]=(yz+wx)*sy,c0=m[8]=(xz+wy)*sz,c1=m[9]=(yz-wx)*sz,c2=m[10]=(1-(xx+yy))*sz,d0=m[12]=o.x,d1=m[13]=o.y,d2=m[14]=o.z;
  const p0=P[0],p1=P[1],p2=P[2],p4=P[4],p5=P[5],p6=P[6],p8=P[8],p9=P[9],p10=P[10];
  w[0]=p0*a0+p4*a1+p8*a2;w[1]=p1*a0+p5*a1+p9*a2;w[2]=p2*a0+p6*a1+p10*a2;w[4]=p0*b0+p4*b1+p8*b2;w[5]=p1*b0+p5*b1+p9*b2;w[6]=p2*b0+p6*b1+p10*b2;w[8]=p0*c0+p4*c1+p8*c2;w[9]=p1*c0+p5*c1+p9*c2;w[10]=p2*c0+p6*c1+p10*c2;w[12]=p0*d0+p4*d1+p8*d2+P[12];w[13]=p1*d0+p5*d1+p9*d2+P[13];w[14]=p2*d0+p6*d1+p10*d2+P[14];
  b.matrixWorldNeedsUpdate=false;if(b.traegt)for(const k of b.children)if(!k.isBone)k.updateMatrixWorld(true)}}
// Skeleton.update ebenso in einem Zug
export function hautzug(sk){const B=sk.bones,I=sk.boneInverses,Z=sk.boneMatrices;for(let i=0,n=B.length,o=0;i<n;i++,o+=16){const P=B[i].matrixWorld.elements,m=I[i].elements,p0=P[0],p1=P[1],p2=P[2],p4=P[4],p5=P[5],p6=P[6],p8=P[8],p9=P[9],p10=P[10];
  for(let k=0;k<16;k+=4){const a=m[k],b=m[k+1],c=m[k+2],d=k===12?1:0;Z[o+k]=p0*a+p4*b+p8*c+P[12]*d;Z[o+k+1]=p1*a+p5*b+p9*c+P[13]*d;Z[o+k+2]=p2*a+p6*b+p10*c+P[14]*d;Z[o+k+3]=d}}if(sk.boneTexture)sk.boneTexture.needsUpdate=true}
export const STUFEN={
 niedrig:{rvoll:0,px:.75,msaa:2,sch:1024,gras:.35,baum0:12,baum1:38,busch:26,ao:0,strahl:10,klein:.5,spiegel:.25,fell:10,far:1024,fs:0,weich:0,kon:0,gi:0,leute:[1.6,3.4,9],leuteZahl:[0,2,4],relief:0,druck:0,ssr:0,wolken:0,sonden:0,dunst:0,unsch:0,welle:0,sechs:0,schwung:0,haut:0,regung:0,tritt:1,stoff:0,schmutz:0,himmel:0,sterne:1,wetter:0,teil:1,feuerraum:0,flimmer:0,licht:0,wasserfeld:0,pfad:0,naesse:0,form:0,fern:0,alter:0,aniso:4,glatt:1,hoch:1,cas:.5,tiefe:0,schein:1,korn:1,dunkel:1,glanz:0,oertlich:0,objektiv:0,boeen:0,bergsch:0,erdrand:0,menge:0},
 mittel:{rvoll:0,px:1,msaa:4,sch:1536,gras:.6,baum0:17,baum1:55,busch:36,ao:1,strahl:16,klein:.75,spiegel:.4,fell:16,far:2048,fs:1,weich:0,kon:1,gi:1,leute:[2.1,4.8,13],leuteZahl:[1,2,5],relief:1,druck:0,ssr:0,wolken:0,sonden:0,dunst:0,unsch:0,welle:0,sechs:0,schwung:1,haut:1,regung:1,tritt:1,stoff:0,schmutz:1,himmel:1,sterne:2,wetter:1,teil:1,feuerraum:0,flimmer:1,licht:0,wasserfeld:1,pfad:1,naesse:1,form:0,fern:1,alter:1,aniso:8,glatt:1,hoch:1,cas:.25,tiefe:0,schein:1,korn:1,dunkel:1,glanz:1,oertlich:.6,objektiv:1,boeen:1,bergsch:0,erdrand:1,menge:0},
 hoch:{rvoll:0,px:1,msaa:4,sch:2048,gras:1,baum0:24,baum1:80,busch:48,ao:1,strahl:24,klein:1,spiegel:.5,fell:24,far:2048,fs:1,weich:2,kon:1,gi:1,leute:[2.6,6,16],leuteZahl:[2,4,6],relief:1,druck:1,ssr:1,wolken:1,sonden:1,dunst:1,unsch:1,welle:1,sechs:1,schwung:1,haut:2,regung:1,tritt:2,stoff:1,schmutz:2,himmel:1,sterne:2,wetter:1,teil:2,feuerraum:1,flimmer:1,licht:1,wasserfeld:1,pfad:1,naesse:1,form:1,fern:1,alter:1,aniso:16,glatt:1,hoch:1,cas:.25,tiefe:0,schein:1,korn:1,dunkel:1,glanz:1,oertlich:.6,objektiv:1,boeen:1,bergsch:1,erdrand:1,menge:0},
 ultra:{rvoll:0,px:1.25,msaa:4,sch:3072,gras:1.5,baum0:34,baum1:120,busch:64,ao:2,strahl:32,klein:1.2,spiegel:.75,fell:32,far:4096,fs:2,weich:3,kon:1,gi:2,leute:[3.6,8.5,22],leuteZahl:[3,6,9],relief:2,druck:2,ssr:2,wolken:2,sonden:2,dunst:2,unsch:2,welle:1,sechs:1,schwung:1,haut:2,regung:2,tritt:2,stoff:2,schmutz:2,himmel:2,sterne:3,wetter:2,teil:3,feuerraum:2,flimmer:2,licht:2,wasserfeld:2,pfad:2,naesse:2,form:2,fern:2,alter:2,aniso:16,glatt:2,hoch:1,cas:.25,tiefe:1,schein:1,korn:1,dunkel:1,glanz:2,oertlich:.6,objektiv:1,boeen:1,bergsch:1,erdrand:1,menge:1},
 // fuer starke Karten (V21): was die Technik aus V21 an Zeit spart, geht hier in Weite, Dichte und Schaerfe
 extrem:{rvoll:1,px:1.25,msaa:4,sch:4096,gras:2.2,baum0:50,baum1:200,busch:120,ao:2,strahl:32,klein:1.6,spiegel:1,fell:40,far:4096,fs:2,weich:3,kon:1,gi:2,leute:[5,12,32],leuteZahl:[6,10,14],relief:2,druck:2,ssr:2,wolken:2,sonden:2,dunst:2,unsch:2,welle:1,sechs:1,schwung:1,haut:2,regung:2,tritt:3,stoff:2,schmutz:2,himmel:2,sterne:3,wetter:2,teil:3,feuerraum:2,flimmer:2,licht:2,wasserfeld:2,pfad:2,naesse:2,form:2,fern:2,alter:2,aniso:16,glatt:2,hoch:1,cas:.25,tiefe:1,schein:1,korn:1,dunkel:1,glanz:2,oertlich:.6,objektiv:1,boeen:1,bergsch:1,erdrand:1,menge:2}};
// msaa 2, 4, 8: Abtastungen je Bildpunkt; 1 und .5: zeitliche Kantenglaettung, Guete und Tempo (Q.zeit)
const zeitVon=m=>m===1?1:m===.5?2:0;
export const Q={...STUFEN.hoch,name:'hoch',zeit:zeitVon(STUFEN.hoch.msaa)};
// Einzelne Regler (Einstellungen, „Erweitert“): jeder nimmt fuer seinen Bereich die Werte einer der vier Stufen. SOFORT: wirkt ohne Neuladen
export const REGLER={/* V23: Glanz mit voller Energie, Feuer als Flaeche, Schillern, funkelnder Schnee */glanz:['glanz'],wind:['boeen'],bergschatten:['bergsch'],uebergang:['erdrand'],schatten:['sch','far','fs','weich'],gras:['gras'],weite:['baum0','baum1','busch','klein'],/* im Wasser, dazu (ssr) auf Eis, Pfuetzen und nassem Fels aus dem fertigen Bild */spiegel:['spiegel','ssr',/* Wellenspektrum (spektrum.js) */'welle'],/* Verdeckung und Kontaktschatten, Widerschein (umlicht.js) */umgeb:['ao','kon'],gi:['gi'],/* Himmel und Widerschein in Zelten, Waeldern und Schluchten (sonden.js) */sonden:['sonden'],fell:['fell'],leute:['leute','leuteZahl',/* Haare, Fell und Saum schwingen nach (schwung.js) */'schwung'],/* Tiefe im Boden: 0 flach, 1 mit Schatten bis 13 m, 2 feiner und bis 22 m (welt.js) */relief:['relief',/* Buckel und Rinnen wirklich im Netz, 1 alle 50 cm ein Punkt, 2 alle 25 cm (bodenform.js) */'form',/* ohne sichtbare Wiederholung (sechseck.js) */'sechs'],/* Spuren druecken sich ein: 0 flache Aufkleber, 1 und 2 grob und fein (eindruck.js) */spuren:['druck'],/* 0 Fotohimmel, 1 und 2 raeumliche Wolken (wolken.js) */wolken:['wolken'],/* Dunst im Raum: 0 nur Strahlen im Bild, 1 und 2 Gitter grob und fein (dunst.js) */dunst:['dunst','strahl'],/* Bewegungsunschaerfe: 0 aus, 1 leicht, 2 wie im Film */unschaerfe:['unsch'],/* Haut mit Tiefe: 0 einfach, 1 weich, 2 dazu Feuerschein durch Finger und Ohren (hauttiefe.js) */haut:['haut'],/* Gesichter mit Regung: 0 aus, 1 nah, 2 auch entfernt (regung.js) */regung:['regung'],/* Echte Schritte: Fuesse haften am Boden, Koerper geht mit. 1 bis 28 m, 2 bis 65 m, 3 bis 130 m (tritt.js) */gang:['tritt'],/* Umhaenge: 0 Federn, 1 Stoffnetz fuer nahe Personen, 2 fuer alle nahen (tuch.js) */stoff:['stoff'],/* Schmutz und Naesse: 0 aus, 1 einfach, 2 mit Straehnen (schmutz.js) */schmutz:['schmutz'],/* Himmel: 0 Fotos, 1 und 2 berechnet, grob und fein (luft.js), dazu die Zahl der Sterne (sterne.js) */himmel:['himmel','sterne'],/* Sandwand, Schneefahnen, Regenschleier (wetterraum.js) */wetter:['wetter'],/* weiche Raender, Glut und Asche auf der Karte (teilchen.js, glut.js) */teilchen:['teil',/* Rauch in voller Aufloesung */'rvoll'],/* Flammen und Rauch als Raum (feuerraum.js) */feuer:['feuerraum'],flimmern:['flimmer'],/* Zahl der Lichter und ihrer Schatten (lichter.js) */lichter:['licht'],/* Wellenfeld um die Kamera: 0 sechs Kreise, 1 und 2 grob und fein (wellenfeld.js) */wasser:['wasserfeld'],/* niedergetretenes Gras bleibt liegen: 0 aus, 1 kurz, 2 lang (graspfad.js) */pfad:['pfad'],/* Naesse und Schnee: 0 ueberall gleich, 1 Karte am Ort, 2 dazu Rinnsale und dicker Schnee auf Zelten, Aesten und Pfosten (decke.js) */naesse:['naesse'],/* Baeume: 0 wie bisher, 1 Kronen leuchten im Gegenlicht, 2 dazu ferne Baeume mit Tiefe zwischen acht Ansichten ueberblendet (welt.js) */ferne:['fern'],/* Holz vergraut, Moos und Spuren an Waenden (verwittern.js) */alter:['alter']};
// das Spiegelbild im Wasser reicht um diesen Faktor ueber den Blick hinaus (wasser.js)
export const RAND=1.15;
// Regler mit eigenen Zahlen statt einer Stufe. aniso: Texturschaerfe, glatt: Nachglaetten, hoch: Hochrechnen, cas: Nachschaerfen (bildschluss.js), tiefe: Tiefenunschaerfe
// beim Zielen, schein, korn, dunkel: Lichtschein, Filmkorn, Randabdunklung als Faktor. Alle wirken sofort
export const ZAHLEN={/* V23: dunkle und helle Stellen einzeln belichten (belichtung.js); Blendenflecke, Farbsaum, Reif */oertlich:[0,.6,1],objektiv:[0,1,2],aniso:[2,4,8,16],glatt:[0,1,2],hoch:[0,1],cas:[0,.25,.5,1],tiefe:[0,1,2],schein:[0,.5,1,1.6],korn:[0,1,2.5],dunkel:[0,.5,1],/* Leute und Tiere: Herden im Weiten Land, Leute im Lager (menge.js) */menge:[0,1,2]};
export const SOFORT=new Set(['glanz','wind','bergschatten','uebergang','px','msaa','zeit','spiegel','umgeb','gi','sonden','leute','wolken','dunst','unschaerfe','haut','regung','gang','stoff','schmutz','wetter','teilchen','feuer','flimmern','wasser','pfad']);
// bis V16 gab es einen Regler fuer alles Licht. Wer ihn verstellt hatte, behaelt das auf den drei neuen
export function umstellen(e){if(e?.licht){for(const k of['umgeb','gi','sonden'])e[k]??=e.licht;delete e.licht}return e}
// Werte einer Stufe mit den eigenen Abweichungen {px:Zahl, msaa:Zahl, <regler>:Stufe}
// Die Sichtweite geht noch eine Stufe weiter als „extrem“: viermal so weit wie „hoch“
export const SICHT={vier:{baum0:70,baum1:320,busch:192,klein:2}};
export function werteVon(stufe,eigen){const q={...STUFEN[stufe]||STUFEN.mittel,name:stufe};for(const k in REGLER){const s=STUFEN[eigen?.[k]]||k==='weite'&&SICHT[eigen?.[k]];if(s)for(const x of REGLER[k])q[x]=s[x]}
 if(eigen?.px>0)q.px=Math.min(2,Math.max(.4,eigen.px));if(eigen?.msaa>0)q.msaa=eigen.msaa;for(const k in ZAHLEN)if(ZAHLEN[k].includes(eigen?.[k]))q[k]=eigen[k];q.zeit=zeitVon(q.msaa);return q}
// Zeitliche Kantenglaettung (Q.zeit 1 Guete, 2 Tempo): so gross wird je Richtung wirklich gerechnet, der Rest kommt aus den Bildern davor
export const ZEIT=[1,.77,.6],ZEITSCHARF=[0,.35,.55];
const halton=(i,b)=>{let f=1,r=0;for(;i>0;i=Math.floor(i/b)){f/=b;r+=f*(i%b)}return r},RUCK=Array.from({length:16},(_,i)=>[halton(i+1,2)-.5,halton(i+1,3)-.5]);
// Matrizenfeld in einem Stueck: three packt es sonst fuer jeden Stoff in jedem Durchgang neu. M[i] schreibt in das Feld
function matrizen(n){const F=new Float32Array(n*16),M=Array.from({length:n},(_,i)=>{const m=new T.Matrix4;F.set(m.elements,i*16);m.elements=F.subarray(i*16,i*16+16);return m});return{value:F,M}}
export const U={ // gemeinsame Uniforms
 /* x Energie, Verdeckung und ruhige Kanten, y Feuer als Flaeche, z Schillern, w Funkeln (Regler Glanz) */uGlanz:{value:new T.Vector4(1,0,1,0)},/* x Wind in Stufen, y Bergschatten, z Erde am Fuss der Felsen */uV23:{value:new T.Vector4(0,0,0,0)},tBerg:{value:null},
 uSonne:{value:new T.Vector3(.5,.6,.4)},uSonneF:{value:new T.Color(5,4.6,4)},uSH:{value:Array.from({length:9},()=>new T.Vector3)},uBoden:{value:new T.Color(.2,.18,.12)},/* Licht, das durchs Blaetterdach des Regenwalds sickert und zwischen den Blaettern hin und her geht (tag.js) */uDachL:{value:new T.Color(0,0,0)},
 uHimmelT:{value:null},uDreh:{value:0},uHell:{value:1},uZeit:{value:0},uWind:{value:new T.Vector4(.8,.6,.5,0)},uKam:{value:new T.Vector3},uNebel:{value:new T.Vector4(.0006,.012,0,.5)},uNebelF:{value:new T.Color(1,1,1)},
 uSchatten:{value:null},uFern:{value:null},uSM:matrizen(3),uFM:{value:new T.Matrix4},uTexel:{value:new T.Vector4(.02,.05,.15,1)},uPass:{value:0},uRausch:{value:null},uSchnee:{value:0},/* Jahreszeit: 1 Herbst, 0 Sommer, -1 Fruehling (unwetterplan.js jahreszeit) */uJz:{value:0},uNass:{value:0},uWolken:{value:.35},/* Wolkenfeld: Schwelle, Hoehe ueber dem Tal, Verschiebung in Metern */uWo:{value:new T.Vector4(.41,1500,0,0)},
 // Pegel ueber dem gewoehnlichen Wasserspiegel, Tauwetter 0..1, Pfuetzen 0..1, Regen 0..1; Brandkarte (4 m je Feld, wiederholt sich nach 1024 m) und ihre Mitte
 uPegel:{value:0},uTau:{value:0},uPfu:{value:0},uRegen:{value:0},tBR:{value:null},uBM:{value:new T.Vector2},/* Naesse und Schnee am Ort (decke.js): Mitte, 1/Breite, 1 und 2 grob und fein; Bezugshoehe */uLag:{value:new T.Vector4(0,0,1/96,0)},uLay:{value:0},
 // mit zeitlicher Kantenglaettung: Texturen eine Spur schaerfer lesen (das gerechnete Bild ist kleiner), Rauschmuster je Bild anders; sonst beide 0
 uMip:{value:0},/* Haut: 1 mit Tiefe, 1 mit Feuerschein (hauttiefe.js) */uHaut:{value:new T.Vector2},uBildNr:{value:0},
 uFeuer:{value:Array.from({length:4},()=>new T.Vector4(0,-99,0,0))},uFeuerF:{value:new T.Color(1,.42,.12)},uTiefe:{value:0},
 uFS:matrizen(10),uFA:{value:new T.Vector4},/* weitere Lichter und ihre Kacheln (lichter.js) */uLi:{value:new Float32Array(160)},uLk:{value:new Uint32Array(128)},uLm:{value:new T.Vector3(0,0,20)}};// Schatten vom Feuer (drei Seiten) und von der Fackel in der Hand, dazu ihre Staerke
// Gemeinsame Werte aendern sich nur zwischen den Durchgaengen. Jedes Programm bekommt sie darum je Durchgang einmal, nicht bei jedem Netz neu:
// der Renderer fragt vor jeder Uebergabe needsUpdate. Bilder bleiben aussen vor, ihre Plaetze vergibt er der Reihe nach
const GL={durch:1,akt:null,zahl:0};
export function gemeinsam(o){for(const k in o){const u=o[k];if(u.value===null||u.value.isTexture||'needsUpdate'in u)continue;const i=GL.zahl++;Object.defineProperty(u,'needsUpdate',{get(){const a=GL.akt;if(!a)return true;if(a[i]===GL.durch)return false;a[i]=GL.durch;return true}})}return o}
gemeinsam(U);
export const GEMEIN=/*glsl*/`
precision highp float;precision highp int;
uniform vec3 uSonne,uSonneF,uSH[9],uBoden,uDachL,uKam,uNebelF;uniform float uDreh,uHell,uZeit,uPass,uSchnee,uJz,uNass,uWolken,uPegel,uTau,uPfu,uRegen;uniform vec4 uWind,uNebel,uTexel,uWo,uLag,uGlanz,uV23;uniform sampler2D tBerg;uniform sampler2D tBR;uniform vec2 uBM;uniform float uLay;
#define PI 3.14159265
#define sat(x) clamp(x,0.,1.)
// Sonne hinter fernen Bergen (bergschatten.js), 1 frei
float bergSch(vec3 p){if(uV23.y<.5)return 1.;vec4 b=textureLod(tBerg,p.xz/8192.+.5,0.);return mix(1.,smoothstep(0.,1.,(p.y+3.-b.r)/max(b.g,.5)+.5),b.b);}
float hash1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 hash2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
vec3 hash3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
// Rot und Blau ohne Gruen gibt den lila Schleier der Abendhimmel: Gruen bis fast an den kleineren der beiden heben. Warmes und Blaues bleibt, wie es ist
vec3 klarfarbe(vec3 c){return vec3(c.r,max(c.g,min(c.r,c.b)*.97),c.b);}
// verbrannt (x) und Glut (y) an einem Ort; die Karte gilt nur rund um ihre Mitte
vec2 brandAn(vec2 p){vec2 d=abs(p-uBM);float w=1.-smoothstep(440.,490.,max(d.x,d.y));return w>0.?textureLod(tBR,(vec2(384.,0.)+((p-uBM)/1024.+.5)*256.)/vec2(640.,384.),0.).rg*w:vec2(0.);}
// Naesse, Schnee und rinnendes Wasser an einem Punkt (decke.js). Was auf oder ueber einem Dach liegt, hat freien Himmel
vec3 deckeAn(vec3 p){vec3 g=vec3(uNass,uSchnee,0.);if(uLag.w<.5)return g;vec2 u=(p.xz-uLag.xy)*uLag.z;float r=max(abs(u.x),abs(u.y));if(r>.488)return g;u=(u+.5)*384.;if(p.y-uLay>texelFetch(tBR,ivec2(u),0).a-.03)return g;return mix(textureLod(tBR,u/vec2(640.,384.),0.).rgb,g,smoothstep(.40,.488,r));}
uniform float uBildNr;float ign(vec2 p){return fract(52.9829189*fract(dot(p+uBildNr*5.588238,vec2(.06711056,.00583715))));}
`;
// FEUER: Zahl der Feuerlichter (0 naechstes Feuer, 1 Fackel in der Hand, 2 und 3 weitere Feuer)
// Dunst im Raum (dunst.js): Breite, Hoehe, Tiefe des Gitters und Kacheln je Reihe; dazu Reichweite in Metern und wie schnell die Zellen nach hinten laenger werden
const DU=[null,[144,81,48,8],[192,108,64,8]],DW=220,DS=4.6;export const dunstForm=()=>{const[x,y,z,s]=DU[Q.dunst],e=Math.exp(DS)-1;return/*glsl*/`
#define GX ${x}
#define GY ${y}
#define GZ ${z}
#define SP ${s}
#define WEITE ${DW.toFixed(1)}
// Tiefe 0..1 des Gitters <-> Abstand vom Auge
float abst(float x){return WEITE*(exp(x*${DS})-1.)/${e.toFixed(4)};}
float lage(float t){return log(t*${(e/DW).toFixed(6)}+1.)/${DS};}
ivec2 ecke(int k){return ivec2((k%SP)*GX,(k/SP)*GY);}
vec4 dunstLage(sampler2D t,vec2 q,int k){vec2 g=clamp(q*vec2(GX,GY),vec2(.5),vec2(GX,GY)-.5)+vec2(ecke(k));return textureLod(t,g/vec2(GX*SP,GY*(GZ/SP)),0.);}
`},dunstMass=()=>{const[x,y,z,s]=DU[Q.dunst];return[x*s,y*z/s]};
export const JAHR=`vec3 jahrGras(vec3 c,float k){float l=dot(c,vec3(.3,.6,.1));return uJz>0.?mix(c,l*vec3(1.72,.88,.26),uJz*.62*k):mix(c,l*vec3(.86,1.16,.29),-uJz*.66*k);}`;
export const LICHT=GEMEIN+/*glsl*/`
#ifndef FEUER
#define FEUER 2
#endif
precision highp sampler2DShadow;
uniform sampler2D uHimmelT,uRausch;uniform sampler2DShadow uSchatten,uFern;uniform mat4 uSM[3],uFM;uniform vec4 uFeuer[FEUER];uniform vec3 uFeuerF;
#ifdef FS
#ifdef FSV
#define FSN 4
#define FSL 4
uniform mat4 uFS[10];
#else
#define FSN 2
#define FSL 2
uniform mat4 uFS[4];
#endif
uniform vec4 uFA;
#endif
vec2 kugelUV(vec3 d){float a=atan(-d.x,-d.z)/(2.*PI)+.5-uDreh;return vec2(fract(a),acos(clamp(d.y,-1.,1.))/PI/.56);}
vec3 himmelTief(vec3 d,float lod){d.y=max(d.y,.004);vec2 u=kugelUV(d);return textureLod(uHimmelT,vec2(u.x,min(u.y,.96)),lod).rgb*uHell;}
vec3 umgebung(vec3 n){vec3 m=normalize(vec3(n.x,abs(n.y)+.18,n.z));float c=cos(uDreh*2.*PI),s=sin(uDreh*2.*PI);m.xz=vec2(m.x*c+m.z*s,-m.x*s+m.z*c);
 vec3 e=uSH[0]*.282095+.488603*(uSH[1]*m.y+uSH[2]*m.z+uSH[3]*m.x)+uSH[4]*1.092548*m.x*m.y+uSH[5]*1.092548*m.y*m.z+uSH[6]*.315392*(3.*m.y*m.y-1.)+uSH[7]*1.092548*m.x*m.z+uSH[8]*.546274*(m.x*m.x-m.z*m.z);
 return mix(uBoden,max(e,0.)*uHell,sat(n.y*.55+.55))+uDachL*(.72+.28*n.y);}
float pcf(sampler2DShadow s,vec3 c,vec2 lo,vec2 hi,float tx){float r=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y)*tx*1.25;r+=textureLod(s,vec3(clamp(c.xy+o,lo,hi),c.z),0.);}return r/9.;}
float pcf4(sampler2DShadow s,vec3 c,vec2 lo,vec2 hi,float tx){float r=0.;for(int i=0;i<4;i++){vec2 o=(i==0?vec2(-.4,-1.):i==1?vec2(1.,-.4):i==2?vec2(.4,1.):vec2(-1.,.4))*tx;r+=textureLod(s,vec3(clamp(c.xy+o,lo,hi),c.z),0.);}return r*.25;}
// Wo am Himmel Wolken stehen (Werte unter uWo.x), m in Metern, l: wie weich (Mip-Stufe). Grosse Gruppen und Ballen. Daraus baut wolken.js die Wolken und wolken(p) ihre Schatten
float wolkFeld(vec2 m,float l){return textureLod(uRausch,m*.00042,l).r*.58+textureLod(uRausch,vec2(.6*m.x+.8*m.y,.6*m.y-.8*m.x)*.000093+.7,l-1.).r*.42;}
float wolken(vec3 p){if(uWolken<.004)return 1.;float n=wolkFeld(p.xz+uSonne.xz/max(uSonne.y,.15)*(uWo.y-p.y)+uWo.zw,1.5);return mix(1.,smoothstep(uWo.x-.12,uWo.x+.04,n),uWolken);}
#if defined(WEICH)&&WEICH>1
// Halbschatten: Die Sonne ist eine Scheibe, darum ist ein Schatten am Fuss scharf und unter der Baumkrone weich. Zuerst wird gesucht, wie weit weg das haengt, was den Punkt
// verdeckt: Das Schattenbild beantwortet nur „liegt etwas davor?“, also wird mit wachsendem Abstand (SD) und wachsendem Kreis gefragt. Daraus folgt die Breite des Randes
#if WEICH>2
#define SZ 20
#else
#define SZ 12
#endif
#define SONNE_ .0115
const float SD[8]=float[8](0.,.30,.70,1.3,2.3,4.0,7.0,12.),SB[8]=float[8](.30,.40,.60,1.0,1.7,3.0,5.0,7.0);
float blickSch(vec3 c,vec2 e,vec2 o,float dz){return textureLod(uSchatten,vec3(clamp(c.xy*.5+e+o,e+.0006,e+.4994),c.z-dz),0.);}
vec2 viertel(int i){return vec2(i==1?.5:0.,i==2?.5:0.);}
float scheibe(vec3 c,int i,float r,float steil,float w){vec2 e=viertel(i);float m=1./((i==0?uTexel.x:i==1?uTexel.y:uTexel.z)*float(textureSize(uSchatten,0).x)),s=0.,f=max(r*m,.8*1./float(textureSize(uSchatten,0).x)),dz=r*steil/299.;const mat2 G=mat2(-.7373688,.6754903,-.6754903,-.7373688);vec2 d=vec2(cos(w),sin(w));
 for(int j=0;j<SZ;j++){d=G*d;s+=blickSch(c,e,d*(sqrt((float(j)+.5)/float(SZ))*f),dz);}return s/float(SZ);}
#endif
vec3 kask(int i,vec3 p,vec3 n,float k){float t=i==0?uTexel.x:i==1?uTexel.y:uTexel.z;vec4 q=vec4(p+n*t*(1.2+2.6*k)+uSonne*t*.6,1.);return (i==0?uSM[0]*q:i==1?uSM[1]*q:uSM[2]*q).xyz;}
float schatten(vec3 p,vec3 n){float k=1.-abs(dot(n,uSonne));float fern=1.;
 float D=distance(p,uKam);int i=3;vec3 c=vec3(0.);float m=1.;
 for(int j=0;j<3;j++){if(i==3){vec3 q=kask(j,p,n,k);float e=max(abs(q.x-.5),abs(q.y-.5))+.03*ign(gl_FragCoord.xy);if(e<.488&&q.z<1.&&q.z>0.){i=j;c=q;m=e;}}}
 if(i>1){vec3 f=(uFM*vec4(p+n*(.5+1.6*k),1.)).xyz;if(all(lessThan(abs(f.xy-.5),vec2(.499)))&&f.z<1.)fern=(textureLod(uFern,f+vec3(-.7,-.7,0.)*uTexel.w,0.)+textureLod(uFern,f+vec3(.7,-.7,0.)*uTexel.w,0.)+textureLod(uFern,f+vec3(-.7,.7,0.)*uTexel.w,0.)+textureLod(uFern,f+vec3(.7,.7,0.)*uTexel.w,0.))*.25;}
 if(i==3)return fern*wolken(p);vec2 o=vec2(i==1?.5:0.,i==2?.5:0.);float tx=1./float(textureSize(uSchatten,0).x);
#if defined(WEICH)&&WEICH>1
 float s;if(dot(n,n)<.01)s=pcf4(uSchatten,vec3(c.xy*.5+o,c.z),o+.001,o+.499,tx*1.6);else{
  float w=ign(gl_FragCoord.xy)*6.2831853,tw=i==0?uTexel.x:i==1?uTexel.y:uTexel.z,me=tx/tw,da=0.,sum=0.,frei=0.;const mat2 G=mat2(-.7373688,.6754903,-.6754903,-.7373688);vec2 d=vec2(cos(w),sin(w));
  // von weit nach nah: was hinter dem Abstand j liegt, liegt auch hinter jedem kleineren
  for(int j=7;j>=0;j--){d=G*d;vec2 q=d*max(SD[j]*SONNE_*.8,j==0?tw*1.1:tw*.6)*me;float dz=SD[j]/299.,b=1.-.5*(blickSch(c,o,q,dz)+blickSch(c,o,-q,dz));da=max(da,b);sum+=da*SB[j];if(j<2)frei=max(frei,1.-b);}
  if(da<.01)s=1.;else{float r=sum/da*SONNE_,nl=max(dot(n,uSonne),.05),st=min(sqrt(1.-nl*nl)/nl,2.5);
   // breite Raender kommen aus der groeberen Stufe: dort reichen dieselben Blicke weiter, ohne zu koernen
   float g=i<2&&dot(n,uSonne)>-.05?smoothstep(2.6,4.6,r/tw):0.;s=0.;if(g<1.)s=scheibe(c,i,r,st,w)*(1.-g);if(g>0.){vec3 b=kask(i+1,p,n,k);s+=scheibe(b,i+1,r,st,w)*g;}}}
#elif defined(WEICH)
 // Raender werden mit dem Abstand zum Schattenwerfer weicher: was hoeher als 1,8 m ueber dem Punkt haengt, kommt aus der groeberen Stufe
 float s;if(dot(n,n)<.01)s=pcf4(uSchatten,vec3(c.xy*.5+o,c.z),o+.001,o+.499,tx*1.6);else{s=pcf(uSchatten,vec3(c.xy*.5+o,c.z),o+.001,o+.499,tx);
  if(i<2&&dot(n,uSonne)>-.05){vec3 f=uSonne*1.8,a=kask(i,p+f,n,k),b=kask(i+1,p+f,n,k);vec2 g=vec2(i==0?.5:0.,i==0?0.:.5);float w=min(pcf4(uSchatten,vec3(b.xy*.5+g,b.z),g+.001,g+.499,tx*(i==0?1.35:1.1)),1.-max(0.,pcf4(uSchatten,vec3(a.xy*.5+o,a.z),o+.001,o+.499,tx*1.2)-s));
   // heller als der harte Schatten nur, wo auch in der feinen Stufe Licht in der Naehe ist: In der groeberen sind die Koerper einfacher und etwas duenner, das gab helle Linien mitten im Schatten
   if(w>s+.01)w=min(w,s+1.7*pcf4(uSchatten,vec3(c.xy*.5+o,c.z),o+.001,o+.499,tx*5.));s=w;}}
#else
 float s=pcf(uSchatten,vec3(c.xy*.5+o,c.z),o+.001,o+.499,tx);
#endif
 if(i==2)s=mix(fern,s,smoothstep(.485,.40,m));return s*wolken(p);}
#ifdef FS
// Schatten im Schein des naechsten Feuers (i=0) und der Fackel (i=1): vier Felder im freien Viertel des Schattenbilds
float feuerSch(int i,vec3 p,vec3 l,float r){float w=uFA[i];if(w<.01)return 1.;int k=3;if(i!=1){float a=-l.z,b=-.8660254*l.x+.5*l.z,c=.8660254*l.x+.5*l.z;k=a>=b&&a>=c?0:b>=c?1:2;if(i>1)k+=i*3-2;}
 vec4 q=uFS[k]*vec4(p+l*(.03+.014*r),1.);if(q.w<.3)return 1.;q.xyz/=q.w;if(max(abs(q.x-.5),abs(q.y-.5))>.485||q.z>=1.)return 1.;
 const float fb=.5/float(FSN);vec2 o=.5+fb*vec2(k%FSN,k/FSN);return mix(1.,pcf4(uSchatten,vec3(o+fb*q.xy,q.z),o,o+fb,FSN>2?.00085:.00115),w);}
#endif
`+LICHTER_Q+/*glsl*/`vec3 feuer(vec3 p,vec3 n,vec3 alb){vec3 s=vec3(0.);for(int i=0;i<FEUER;i++){vec3 d=uFeuer[i].xyz-p;float r2=dot(d,d);if(uFeuer[i].w>0.&&r2<900.){float r=sqrt(r2);vec3 l=d/r;float h=1.;
#ifdef FS
 if(i<FSL&&r2<500.)h=feuerSch(i,p,l,r);
#endif
 s+=uFeuerF*uFeuer[i].w*(sat(dot(n,l))*.8*h+.2*mix(.4,1.,h))/(1.+r2)*(1.-sat(r2/900.));}}
#ifdef VIELE
 s+=mehrLicht(p,n);
#endif
 return s*alb;}
// Anteil der Spiegelung an diesem Punkt; geht als negative Zahl in den Alphakanal (SPIEGELT), der Durchgang mSpi setzt dort das Gespiegelte ein
float glanz_=0.,schnee_=0.;
#define SPIEGELT (glanz_>.004?-glanz_:1.)
vec3 envBRDF(vec3 f0,float r,float nv){vec4 c0=vec4(-1.,-.0275,-.572,.022),c1=vec4(1.,.0425,1.04,-.04),q=r*c0+c1;float a=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y;vec2 ab=vec2(-1.04,1.04)*a+q.zw;return f0*ab.x+ab.y;}
float ggx(vec3 n,vec3 v,vec3 l,float r){vec3 h=normalize(v+l);float a=r*r,a2=a*a,nh=sat(dot(n,h)),nv=sat(dot(n,v))+1e-3,nl=sat(dot(n,l)),lh=sat(dot(l,h));float d=nh*nh*(a2-1.)+1.;float D=a2/(PI*d*d);float k=(r+1.)*(r+1.)/8.;return D/(4.*(nv*(1.-k)+k)*(nl*(1.-k)+k));}
// Farbe duenner Schichten (Gefieder, Kaeferpanzer): c Blick zur Flaeche, nm Dicke
vec3 schiller(float c,float nm){float w=3.12*nm*sqrt(1.-(1.-c*c)/2.4336);return .5+.5*cos(6.28318*w/vec3(650.,540.,450.)+PI);}
// Einzelne Kristalle: jede Zelle traegt ein Plaettchen mit eigener Neigung und blitzt nur, wenn es gerade richtig steht. Die Zellen wachsen mit der Entfernung, sonst flimmert es
float funkel(vec3 p,vec3 n,vec3 v,float e){float z=max(log2(e*85.),0.),k=fract(z),s=0.;if(z>5.5)return 0.;vec3 h=normalize(v+uSonne);for(int i=0;i<2;i++){float g=85./exp2(floor(z)+float(i));vec2 q=p.xz*g,c=floor(q);vec3 r=hash3(vec3(c,floor(z)+float(i)+.5)),m=normalize(n+(vec3(r.x,r.y,fract(r.z*7.31))-.5)*1.1);float d=length(q-c-.28-.44*vec2(r.z,fract(r.x*5.7)));s+=(i==0?1.-k:k)*smoothstep(.9965,.9992,dot(m,h))*smoothstep(.30,.10,d);}return s*smoothstep(5.5,3.5,z);}
// Feuer spiegelt sich als stehende Flamme, nicht als Punkt: der Spiegelstrahl sucht sich die naechste Stelle darin
vec3 feuerGlanz(vec3 p,vec3 n,vec3 v,float rau,vec3 f0){vec3 s=vec3(0.),r=reflect(-v,n);float a=rau*rau;for(int i=0;i<FEUER;i++){vec3 d=uFeuer[i].xyz-p;float r2=dot(d,d);if(uFeuer[i].w<=0.||r2>260.)continue;
 vec3 c=dot(d,r)*r-d;c.y*=.55;vec3 q=d+c*sat(.26/max(length(c),1e-3));float l=length(q);vec3 L=q/l;float nl=sat(dot(n,L));if(nl<.01)continue;float nk=a/sat(a+.13/l);vec3 g=uFeuerF*uFeuer[i].w*PI*nl*ggx(n,v,L,max(rau,.10))*nk*nk*(f0+(1.-f0)*pow(1.-sat(dot(normalize(v+L),v)),5.))/(1.+r2)*(1.-r2/260.);
#ifdef FS
 if(i<FSL&&g.r>.003)g*=feuerSch(i,p,d/sqrt(r2),sqrt(r2));
#endif
 s+=min(g,vec3(12.));}return s;}
vec3 beleuchte(vec3 alb,float rau,vec3 f0,vec3 n,vec3 v,vec3 p,float ao,float sh){float fb=max(length(fwidth(p.xz)),1e-4)*1.1;
 if(uNass>.01||uLag.w>.5){float w=deckeAn(p).x*sat(n.y*.75+.35);alb*=1.-.36*w;rau=mix(rau,max(rau*.42,.05),w*.85);}
 /* dreht sich die Flaeche innerhalb eines Bildpunkts, ist sie dort rauer: kein Glitzern an fernen Kanten */if(uGlanz.x>.5){vec3 a=dFdx(n),b=dFdy(n);rau=pow(rau*rau*rau*rau+min(.25*(dot(a,a)+dot(b,b)),.16),.25);}
 float nl=sat(dot(n,uSonne)),nv=sat(dot(n,v));vec3 fr=f0+(1.-f0)*pow(1.-sat(dot(normalize(v+uSonne),v)),5.);
 vec3 c=alb/PI*(umgebung(n)*ao+uSonneF*nl*sh)+uSonneF*nl*sh*ggx(n,v,uSonne,max(rau,.06))*fr;
 vec3 r=reflect(-v,n);float hz=sat(1.+dot(r,vec3(0.,1.,0.))*1.6);vec3 eb=envBRDF(f0,rau,nv),sp=eb*min(1.,ao*.6+.4*sh+.25);if(uGlanz.x>.5){/* was zwischen den Rauheiten mehrmals springt, geht nicht verloren; in Mulden spiegelt sich weniger */vec3 w=envBRDF(vec3(1.),rau,nv);sp*=(1.+f0*(1./max(w.g,.2)-1.))*sat(pow(nv+ao,exp2(-16.*rau-1.))-1.+ao);}else sp*=ao;glanz_=sp.g*smoothstep(.44,.16,rau);c+=mix(uBoden/PI,himmelTief(r,rau*6.),hz*hz)*sp;
 if(uGlanz.y>.5)c+=feuerGlanz(p,n,v,rau,f0);if(uGlanz.w>.5&&schnee_>.25&&nl*sh>.02)c+=uSonneF*nl*sh*funkel(p,n,v,fb)*2.6*schnee_;
 return c+feuer(p,n,alb);}
vec3 nebel(vec3 c,vec3 p){vec3 d=p-cameraPosition;float L=length(d);d/=L;float hf=uNebel.y;float a=uNebel.x*exp(-max(cameraPosition.y,0.)*hf);float t=d.y*hf;float o=a*(abs(t*L)>1e-3?(1.-exp(-clamp(t*L,-30.,60.)))/t:L)+L*uNebel.z;float T_=exp(-o);glanz_*=T_;
 float mu=max(dot(d,uSonne),0.);vec3 in_=uNebelF*mix(himmelTief(normalize(vec3(d.x,.06,d.z)),4.),himmelTief(normalize(vec3(d.x,.35,d.z)),5.),.35)+uSonneF*(.035*pow(mu,6.)+.10*pow(mu,48.))*uNebel.w;return mix(klarfarbe(in_),c,T_);}
vec3 stoerNormal(vec3 n,vec3 p,vec2 uv,vec3 m){vec3 a=dFdx(p),b=dFdy(p);vec2 s=dFdx(uv),t=dFdy(uv);vec3 x=cross(b,n),y=cross(n,a);vec3 A=x*s.x+y*t.x,B=x*s.y+y*t.y;float d=max(dot(A,A),dot(B,B));float i=d==0.?0.:1./sqrt(d);return normalize(A*m.x*i+B*m.y*i+n*m.z);}
vec3 nrm(vec2 t){vec2 q=t*2.-1.;return vec3(q,sqrt(max(.02,1.-dot(q,q))));}
// Bei Tauwetter verschwindet er zuerst an Suedhaengen (+z) und auf allem, was frei steht, zuletzt in Mulden und an Nordhaengen
// Halme und Kraut im Lauf des Jahres: im Herbst rostgolden, im Fruehling frisch gruen; bei 0 bleibt die Farbe, wie sie ist
${JAHR}
void schneeLage(inout vec3 alb,inout float rau,vec3 n,vec3 p,float schutz,float k){if((uSchnee<.01&&uLag.w<.5)||p.y<uPegel)return;schutz+=.6*smoothstep(.10,.0,p.y-uPegel);float us=uSchnee;if(uLag.w>.5){us=deckeAn(p).y;if(us<.01)return;}if(uTau>.01){us=sat(us-uTau*(.05+.95*n.z)*(uLag.w>.5?.35:1.));k+=uTau*(k-.4)*1.5;}float s=smoothstep(.35,.62,n.y*1.05-schutz+(k-.4)*.7+us*.55-.45)*mix(smoothstep(0.,.3,us),smoothstep(.02,.16,us+(k-.4)*.45),uTau);alb=mix(alb,vec3(.80,.84,.90),s);rau=mix(rau,.62,s);schnee_=s;}
void schneeDecke(inout vec3 alb,inout float rau,vec3 n,vec3 p,float schutz){if((uSchnee<.01&&uLag.w<.5)||p.y<uPegel)return;schutz+=uTau*.25;schneeLage(alb,rau,n,p,schutz,texture(uRausch,p.xz*.21).r*.5+texture(uRausch,p.xz*.9).g*.3);}
`;
// so dick liegt der Schnee, in Metern (Boden, Steine, Spuren muessen dasselbe rechnen)
export const DICK=/*glsl*/`float schneeDick(float s){return .12*smoothstep(.22,.92,s);}`;
// Windverformung fuer Pflanzen
export const WIND=/*glsl*/`
vec3 wind(vec3 p,float flex,float ph){float t=uZeit;vec2 w=uWind.xy*uWind.z;
 /* Boeen laufen mit dem Wind uebers Land; der Stamm schwingt langsam nach, jeder Ast fuer sich */
 if(uV23.x>.5){vec2 d=uWind.xy;float x=dot(p.xz,d),y=dot(p.xz,vec2(-d.y,d.x)),bo=smoothstep(-.55,.95,sin(x*.075-t*.90+1.9*sin(y*.031+t*.13)+.7*sin(x*.013-y*.021))),k=.35+.65*bo,q=dot(p,vec3(.83,.57,.74))+ph*2.1;
  float s=sin(t*(1.15+.25*sin(ph*3.7))+ph)*.20+sin(t*2.05+ph*1.9)*.08;vec3 a=vec3(sin(t*2.3+q),.8*sin(t*2.9+q*1.31+1.7),cos(t*2.6+q*1.17))*.17*k*uWind.z;p.xz+=w*flex*((.42+.82*bo)*1.1+s*(.6+.6*bo));p+=a*flex;p.y-=flex*flex*length(w)*.25*(.6+.5*bo);return p;}
 float g=.55+.45*sin(dot(p.xz,uWind.xy)*.05-t*.9+sin(p.x*.021+t*.31)*1.7);float s=sin(t*1.7+ph+dot(p.xz,vec2(.13,.17)))*.5+sin(t*3.9+ph*2.3+p.y*.8)*.22;p.xz+=w*flex*(g*1.1+s*.55);p.y-=flex*flex*length(w)*.25;return p;}
float blaetter(vec3 p){return (sin(uZeit*7.3+p.x*9.+p.y*7.)+sin(uZeit*5.1+p.z*11.))*.5*uWind.z;}
`;
// Mit Kantenglaettung wird ein Dreieck auch dort berechnet, wo es nur eine Ecke des Bildpunkts bedeckt. Ohne centroid liegt die Stuetzstelle dann
// ausserhalb des Dreiecks: bei fast von der Seite gesehenen Dreiecken (jede Fellkante) wurden Farbe und Schatten dort riesig oder negativ
const mitte=s=>s.replace(/(flat )?\bvarying\b/g,(a,f)=>f?a:'centroid varying');
/* Lichter: 0 das naechste Feuer und die Fackel, 1 vier und sechzehn weitere, 2 vier mit Schatten und vierzig weitere */export const lichtDef=()=>({...(Q.licht?{FEUER:4,VIELE:Q.licht>1?40:16}:{}),...(Q.fs?{FS:1,...(Q.licht>1?{FSV:1}:{})}:{})});
export function material(o){const m=new T.ShaderMaterial({uniforms:{...U,...(o.uniforms||{})},vertexShader:GEMEIN+DICK+WIND+mitte(o.v),fragmentShader:LICHT+'uniform float uMip;vec4 texturB(highp sampler2DArray s,vec3 p,float b){return texture(s,p,b);}\n#define texture(a,b) texture(a,b,uMip)\n'+mitte(o.f),side:o.side??T.FrontSide,defines:{...lichtDef(),...(Q.sechs?{SECHS:1}:{}),...(Q.weich&&o.name!=='wasser'?{WEICH:Q.weich}:{}),...o.defines},transparent:!!o.transparent,depthWrite:o.depthWrite??true,depthTest:o.depthTest??true,blending:o.blending??T.NormalBlending});m.alphaToCoverage=!!o.a2c;m.name=o.name||'';return m}
// Kopie eines Stoffs mit denselben Werten (nicht kopiert, sondern geteilt); danach einzelne Werte durch eigene ersetzen
export function klon(m){const u=m.uniforms;m.uniforms={};const k=m.clone();m.uniforms=u;k.uniforms={...u};return k}
// ---------- Laden ----------
export const lader={n:0,ges:0,melde:null};
// zaehlt die gezeichneten Bilder: Skelette werden je Bild nur einmal zur Grafikkarte geschickt
export const takt={n:0};
// die kleinen Beschreibungen der Modelle liegen zusammen in daten.json (werk/daten8.mjs)
let daten;const eintrag=async u=>{daten??=fetch('assets/daten.json').then(r=>{if(!r.ok)throw Error('daten.json '+r.status);return r.json()});return(await daten)[u.slice(7,-5)]};
export async function hole(u,art='arrayBuffer'){lader.ges++;if(art==='json'){const k=await eintrag(u);if(k){lader.n++;lader.melde?.(lader.n/lader.ges);return structuredClone(k)}}const r=await fetch(u);if(!r.ok)throw Error(u+' '+r.status);const d=await r[art]();lader.n++;lader.melde?.(lader.n/lader.ges);return d}
export async function entpacke(u){const b=await hole(u);const h=new Uint8Array(b,0,2);if(h[0]!==0x1f||h[1]!==0x8b)return b;return await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}
// Auf niedrig (Handys) kommen Bilder ueber 1024 Punkte Breite nur halb so gross auf die Grafikkarte, und nacheinander,
// damit nicht viele grosse Bilder zugleich entpackt im Speicher liegen
let reihum=Promise.resolve();
export async function bild(u,gr){
 const b=await hole(u,'blob'),o={premultiplyAlpha:'none',colorSpaceConversion:'none'},hoch={resizeQuality:'high'};
 if(gr)return createImageBitmap(b,{...o,...hoch,resizeWidth:gr,resizeHeight:gr});
 if(Q.name!=='niedrig')return createImageBitmap(b,o);
 const dran=reihum.then(async()=>{const g=await createImageBitmap(b,o);if(g.width<=1024)return g;const k=await createImageBitmap(g,{...o,...hoch,resizeWidth:g.width>>1,resizeHeight:g.height>>1});g.close();return k});
 reihum=dran.catch(()=>{});return dran}
// das entpackte Bild wegwerfen, sobald es auf der Grafikkarte liegt; danach darf niemand mehr t.image lesen
export const einmal=t=>{if(Q.name==='niedrig')t.onUpdate=()=>{t.onUpdate=null;t.image?.close?.()};return t};
// Texturschaerfe: wer hier angemeldet ist, folgt dem Regler (Kern.texturen)
export const TEXTUREN=new Set;export const schaerf=t=>{t.anisotropy=Q.aniso;TEXTUREN.add(t);t.addEventListener('dispose',()=>TEXTUREN.delete(t));return t};
export function tex2(img,{srgb=0,rep=1,aniso}={}){const t=new T.Texture(img);t.flipY=false;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;if(aniso)t.anisotropy=aniso;else schaerf(t);t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;return einmal(t)}
// Bilderreihe: n gleich grosse Lagen, erst leer angelegt, dann Bild fuer Bild gefuellt
// pk: gepackt anlegen (packen.js). Die Karte bekommt dann nie die ungepackten Bilder, und three laesst die Textur in Ruhe (version bleibt 0)
export const PK={p:null};
export function leereReihe(K,w,h,n,srgb,pk){const t=new T.DataArrayTexture(null,w,h,n);t.format=T.RGBAFormat;t.type=T.UnsignedByteType;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;schaerf(t);if(pk&&PK.p?.kann)return gepackt(K,t,w,h,n,srgb);t.needsUpdate=true;
 const g=K.R.getContext();while(g.getError());K.R.initTexture(t);t.eng=g.getError()===g.OUT_OF_MEMORY||g.isContextLost();while(!g.isContextLost()&&g.getError());return t}
function gepackt(K,t,w,h,n,srgb){const g=K.R.getContext(),R=K.R,z=g.TEXTURE_2D_ARRAY,q=R.properties.get(t);while(!g.isContextLost()&&g.getError());R.state.activeTexture(g.TEXTURE0);const x=PK.p.neu(w,h,n,srgb);t.eng=g.isContextLost()||g.getError()===g.OUT_OF_MEMORY;
 for(const[a,b]of[[g.TEXTURE_WRAP_S,g.REPEAT],[g.TEXTURE_WRAP_T,g.REPEAT],[g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]])g.texParameteri(z,a,b);{const e=g.getExtension('EXT_texture_filter_anisotropic');if(e)g.texParameterf(z,e.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(t.anisotropy,g.getParameter(e.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))}
 q.__webglTexture=x;q.__webglInit=true;q.__version=t.version;q.__currentAnisotropy=t.anisotropy;t.pk={srgb,x};t.addEventListener('dispose',()=>{g.deleteTexture(x);R.properties.remove(t)});R.resetState();return t}
function anReihe(K,t,tu){const g=K.R.getContext();K.R.state.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D_ARRAY,K.R.properties.get(t).__webglTexture);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);g.pixelStorei(g.UNPACK_ALIGNMENT,4);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE);tu(g);K.R.resetState()}
// einzelne Lagen im laufenden Spiel austauschen (wuestenland.js); danach einmal lagenMip
// Grosse Bilder in Streifen von h Zeilen, damit sie ueber mehrere Bilder verteilt auf die Karte gehen. Entpackt und geschnitten wird nebenher in einem
// Worker: im Spiel selbst haelt schon das Entpacken eines 4K-Bilds alles an. Ohne Worker geht es auf dem alten Weg
let schneider;const auftrag=new Map;let auftragNr=0;
export async function streifen(u,w,h){const url=new URL(u,document.baseURI).href;
 const tu=async(url,w,h)=>{const o={premultiplyAlpha:'none',colorSpaceConversion:'none'},r=await fetch(url);if(!r.ok)throw Error(url+' '+r.status);const d=await r.blob();let b=await createImageBitmap(d,o);if(b.width!==w){b.close();b=await createImageBitmap(d,{...o,resizeWidth:w,resizeHeight:w,resizeQuality:'high'})}const L=[];for(let y=0;y<w;y+=h)L.push(await createImageBitmap(b,0,y,w,Math.min(h,w-y),o));b.close();return L};
 if(schneider===undefined)try{schneider=new Worker(URL.createObjectURL(new Blob([`const tu=${tu};onmessage=async e=>{const[n,...a]=e.data;try{const L=await tu(...a);postMessage([n,L],L)}catch(f){postMessage([n,null,f.message])}}`],{type:'text/javascript'})));
  schneider.onmessage=e=>{const[n,L,f]=e.data,p=auftrag.get(n);auftrag.delete(n);L?p?.[0](L):p?.[1](Error(f))};schneider.onerror=()=>{schneider=null;for(const p of auftrag.values())p[1](Error('Worker'));auftrag.clear()}}catch{schneider=null}
 if(schneider)try{return await new Promise((ja,nein)=>{const n=++auftragNr;auftrag.set(n,[ja,nein]);schneider.postMessage([n,url,w,h])})}catch(e){if(e.message!=='Worker')throw e}
 return tu(url,w,h)}
export const lagenStreifen=(K,t,i,b,y)=>anReihe(K,t,g=>{if(t.pk)PK.p.lege(PK.p.vorlage(t.image.width,t.image.height,t.pk.srgb),b,y);else g.texSubImage3D(g.TEXTURE_2D_ARRAY,0,0,y,i,b.width,b.height,1,g.RGBA,g.UNSIGNED_BYTE,b);b.close?.()});
// bei gepackten Reihen: was nach den Streifen einer Lage noch zu tun ist, in kleinen Schritten
export const lagenSchritte=(K,t,i)=>t.pk?PK.p.schritte(PK.p.vorlage(t.image.width,t.image.height,t.pk.srgb),t.pk.x,i).map(([f,k])=>[()=>anReihe(K,t,f),k]):[];
// leere Reihe im Speicher der Karte wirklich anlegen; false: er reicht nicht
export function belege(K,t){const g=K.R.getContext();while(!g.isContextLost()&&g.getError());anReihe(K,t,()=>{if(t.pk)PK.p.belege(t.pk.x,t.image.width,t.pk.srgb);else g.texSubImage3D(g.TEXTURE_2D_ARRAY,0,0,0,0,1,1,1,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(4))});const e=g.getError();return!g.isContextLost()&&e!==g.OUT_OF_MEMORY}
export const lagenTausch=(K,t,i,b)=>anReihe(K,t,g=>{if(t.pk){PK.p.lage(t.pk.x,i,b,t.pk.srgb,t.image.width);b.close?.()}else lage(g,i,b)}),lagenMip=(K,t)=>t.pk?0:anReihe(K,t,g=>g.generateMipmap(g.TEXTURE_2D_ARRAY));
const lage=(g,i,b)=>{g.texSubImage3D(g.TEXTURE_2D_ARRAY,0,0,0,i,b.width,b.height,1,g.RGBA,g.UNSIGNED_BYTE,b);b.close?.()};
export function reihe(K,imgs,srgb){const t=leereReihe(K,imgs[0].width,imgs[0].height,imgs.length,srgb);anReihe(K,t,g=>{imgs.forEach((b,i)=>lage(g,i,b));g.generateMipmap(g.TEXTURE_2D_ARRAY)});return t}
// ---------- 4K-Paket ----------
// assets/4k ist ein eigener Download. paket.json nennt {v:1,mass:{boden:4096,…},da:[Bilder ohne Endung],mb:Bedarf auf der Grafikkarte}; ohne diese Datei gibt es keinen Schalter.
// an: das Spiel laeuft gerade damit, aus: es wurde versucht und ging nicht
export const VIERK={paket:null,an:false,aus:false};
let sucht;export const paket4k=()=>sucht??=fetch('assets/4k/paket.json').then(r=>r.ok?r.json():null).catch(()=>null).then(p=>VIERK.paket=p?.v===1?p:null);
// Die Bilder des Pakets laedt nachschub.js nach, sobald das Spiel laeuft
// ---------- Auslese ----------
// Viele gleiche Stuecke (Felsen, Buesche, Gelaendekacheln) in einem Netz. Die Liste entsteht neu, wenn das Auge ein Stueck gegangen ist (welt.js).
// Fuers Bild kommt nur auf die Karte, was im Blick liegt, fuer die Sonne nur, was bis in die jeweilige Schattenstufe reicht.
// felder: [[Attribut,Breite],...]; hin: weitere Felder je Stueck
class Satz{
 constructor(K,M,n,felder){this.M=M;this.max=n;this.n=0;this.F=felder.map(([a,b])=>({a,b,q:new Float32Array(n*b)}));this.O=new Float32Array(n*4);this.D=new Float32Array(n)}
 leer(){this.n=0}
 // Ort und Umkreis, Abstand vom Auge; liefert die Nummer oder -1, wenn das Netz voll ist
 neu(x,y,z,r,d){if(this.n>=this.max)return-1;const i=this.n++,o=i*4;this.O[o]=x;this.O[o+1]=y;this.O[o+2]=z;this.O[o+3]=r;this.D[i]=d;return i}
 stein(m,x,y,z,r,d,a,b,c){const i=this.neu(x,y,z,r,d);if(i<0)return;const[A,B]=this.F;A.q.set(m.elements,i*16);if(!B){/* gebuendelt (multi.js): die drei Werte stehen in der vierten Zeile */const q=A.q,o=i*16;q[o+3]=a;q[o+7]=b;q[o+11]=c;return}const q=B.q,o=i*3;q[o]=a;q[o+1]=b;q[o+2]=c}
 zahl(n){const M=this.M;if(M.isInstancedMesh)M.count=n;else M.geometry.instanceCount=n;M.visible=n>0;if(this.mit)for(const M of this.mit){M.geometry.instanceCount=n;M.visible=n>0}}
 fort(n){for(const f of this.F){f.a.clearUpdateRanges();if(n){f.a.addUpdateRange(0,n*f.b);f.a.needsUpdate=true}}}
 trag(i,n){for(const f of this.F){const b=f.b,q=f.q,a=f.a.array;for(let k=0,u=i*b,v=n*b;k<b;k++)a[v+k]=q[u+k]}}}
// So weit (Bogenmass) darf sich der Blick drehen, bis er ueber den Rand des Spiegelbilds hinausreicht: im Zoom weniger
const rand=m=>.8*Math.min(...[m[0],m[5]].map(e=>Math.atan(RAND/e)-Math.atan(1/e)));
export class Blick extends Satz{
 constructor(K,...a){super(K,...a);K.blicke.push(this)}
 fertig(){this.frisch=true}
 // E: Ebenen des Blicks, f: Blickrichtung, s: Hoehe des Spiegelbilds (doppelt) oder null
 waehle(E,c,f,s,v){this.frisch=false;const O=this.O;let n=0;const drin=(x,y,z,r)=>{if((x-c.x)*f.x+(y-c.y)*f.y+(z-c.z)*f.z<-r)return false;for(const e of E)if(e.normal.x*x+e.normal.y*y+e.normal.z*z+e.constant<-r)return false;return true};
  for(let i=0,o=0;i<this.n;i++,o+=4){const x=O[o],y=O[o+1],z=O[o+2],r=O[o+3]+1.8+.13*Math.hypot(x-c.x,y-c.y,z-c.z);if((drin(x,y,z,r)||s!==null&&drin(x,s-y,z,r))&&!v?.zu(x,y,z,O[o+3]))this.trag(i,n++)}
  this.fort(n);this.zahl(n)}}
export class Sonne extends Satz{
 // reicht: so weit wirft ein Stueck Schatten, als Vielfaches des Umkreises oder fest in Metern
 constructor(K,M,n,felder,reicht){super(K,M,n,felder);this.reicht=reicht;this.bis=[0,0,0,0];this.K=K;K.sonnen.push(this)}
 fertig(){const rad=this.K.kask||KASK,{n,D,O,bis}=this;let z=0;const wo=this.wo??=new Uint8Array(this.max);for(let i=0;i<n;i++){const d=D[i]-this.reicht(O[i*4+3])-2;let k=0;while(k<3&&d>rad[k]*2.2)k++;wo[i]=k}
  for(let k=0;k<4;k++){for(let i=0;i<n;i++)if(wo[i]===k)this.trag(i,z++);bis[k]=z}this.fort(z);this.zahl(z)}
 stufe(k){this.zahl(this.bis[k])}}
const KASK=[8,30,115];
// Fernbaeume (o.kasten in Weltkoordinaten): Kasten statt Kugel pruefen und Gruppen auslassen, die der Schattierer in diesem Durchgang ohnehin verwirft
// VD.v: nur waehrend des eigentlichen Bilds gesetzt, dann faellt auch weg, was hinter einem Berg oder einer Palisade liegt (verdeckt.js)
const VD={v:null},VS=new T.Sphere,OFFEN={zahl:[0,0],zu:()=>false};
{const P=T.Frustum.prototype,alt=P.intersectsObject;P.intersectsObject=function(o){const b=o.kasten;if(!b){if(!alt.call(this,o))return false;const v=VD.v;if(!v)return true;if(o.vf?.weg)return false;const s=o.boundingSphere??o.geometry?.boundingSphere;if(!s)return true;VS.copy(s).applyMatrix4(o.matrixWorld);v.zahl[0]++;if(v.zu(VS.center.x,VS.center.y,VS.center.z,VS.radius)){v.zahl[1]++;return false}return true}if(!this.intersectsBox(b))return false;const c=U.uKam.value,d=U.uPass.value;if(d>1.5)return true;
  if(d>.5&&b.distanceToPoint(c)>260)return false;const x=Math.max(c.x-b.min.x,b.max.x-c.x),y=Math.max(c.y-b.min.y,b.max.y-c.y),z=Math.max(c.z-b.min.z,b.max.z-c.z);return Math.hypot(x,y,z)>o.kNah.value-8}}
// ---------- Kern ----------
// diese Stoffe werfen im Feuerschein keinen Schatten: zu viele, zu fein oder ohnehin nie in der Naehe
const FEUER_OHNE=/^(gelaende|fernbaum|gras|klein|spur|baum|kraut|frucht|fels|wasser|himmel|regen|teilchen)/;
const VOLL=`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export class Kern{
 constructor(canvas){
  this.R=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance',stencil:false,depth:false});const R=this.R;/* three.js zaehlt die Texturen von Ecken und Flaechen zusammen, warnt aber schon ab der Grenze fuer Flaechen allein */{const g=R.getContext();R.capabilities.maxTextures=g.getParameter(g.MAX_COMBINED_TEXTURE_IMAGE_UNITS)}PK.p=new Packer(R.getContext());this.Sf=new Sichtfrage(this);R.autoClear=false;R.outputColorSpace=T.LinearSRGBColorSpace;R.toneMapping=T.NoToneMapping;R.info.autoReset=false;
  // Netze ohne ein einziges Exemplar gar nicht erst einrichten (im Lager jeder dritte Aufruf). Beim ersten Mal doch, damit der Shader rechtzeitig fertig ist
  {const r0=R.render;this.durch=0;R.render=(...a)=>{this.durch++;GL.durch++;r0.apply(R,a)}}{const g=R.getContext(),alt=g.useProgram.bind(g);g.useProgram=p=>{alt(p);GL.akt=p?p.stand??=new Uint32Array(64):null}}// Nummer des Durchgangs, fuer Sichtpruefungen (schar.js)
  {const roh=R.renderBufferDirect;R.renderBufferDirect=(c,s,g,m,o,gr)=>{if((o.isInstancedMesh?o.count===0:g.isInstancedBufferGeometry&&g.instanceCount===0)&&R.properties.get(m).currentProgram)return;if(this.nurNah&&FEUER_OHNE.test(m.name)||this.nur&&!this.nur(m.name))return;roh(c,s,g,m,o,gr)}}
  this.blicke=[];this.sonnen=[];/* Tiere, Menschen, Geschosse: {g:Object3D, kasten} */this.koerper=new Set;
  this.S=new T.Scene;this.S.matrixWorldAutoUpdate=false;/* einmal je Bild in bildRechnen */this.C=new T.PerspectiveCamera(70,16/9,.1,9500);
  // D: alles Draussen (Gelaende, Pflanzen, Himmel, Lager). In der Hoehle (innen) unsichtbar
  this.D=new T.Group;this.S.add(this.D);this.innen=false;
  // B: was draussen nicht an seinem Ort bleibt (Boote, Schollen, Leinen). Der Zwischenspeicher der Schatten haelt nur, was ruht
  this.B=new T.Group;this.D.add(this.B);
  this.quad=new T.Mesh(new T.PlaneGeometry(2,2));this.quad.frustumCulled=false;this.qS=new T.Scene;this.qS.add(this.quad);this.qC=new T.OrthographicCamera(-1,1,1,-1,0,1);
  this.sonnenKam=[0,1,2].map(()=>{const c=new T.OrthographicCamera(-1,1,1,-1,0,1);c.layers.disableAll();c.layers.enable(1);return c});this.fernKam=new T.OrthographicCamera(-1100,1100,1100,-1100,1,6000);this.fernMitte=new T.Vector3;this.fernKam.layers.disableAll();this.fernKam.layers.enable(2);this.feuerKam=new T.PerspectiveCamera(126,1,.72,30);this.feuerKam.layers.disableAll();this.feuerKam.layers.enable(1);
  this.look={belicht:1,warm:[1,1,1],saett:1.08,kontrast:1.06,hub:[0,0,0],vign:.32,korn:.008,bloom:.055,dof:0,fokus:20,blende:.0,min:.05,max:4,schaerfe:.35,anpass:.75,farbt:[1,1,1],rand:0,puls:0,schwarz:0,tropfen:0,unter:0};
  this.rausch();this.macheSchatten();this.materialien();this.groesse(canvas.clientWidth||1280,canvas.clientHeight||720);this.vorBild=[];this.nachOpak=null}
 rausch(){const n=256,d=new Uint8Array(n*n*4);const per=(s,f0)=>{const a=new Float32Array(n*n);let amp=1,tot=0;for(let f=f0;f<=128;f*=2){const g=new Float32Array(f*f);let q=s*7919+f;for(let i=0;i<f*f;i++){q=(Math.imul(q^q>>>15,2246822519)+i*3266489917)>>>0;q^=q>>>13;g[i]=(Math.imul(q,2654435761)>>>0)/4294967296}
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n*f,v=y/n*f,i=u|0,j=v|0;let a_=u-i,b=v-j;a_=a_*a_*(3-2*a_);b=b*b*(3-2*b);const h=(p,q)=>g[(q%f)*f+p%f];a[y*n+x]+=amp*((h(i,j)*(1-a_)+h(i+1,j)*a_)*(1-b)+(h(i,j+1)*(1-a_)+h(i+1,j+1)*a_)*b)}tot+=amp;amp*=.55}return a.map(v=>v/tot)};
  [per(1,4),per(2,8),per(3,16),per(4,64)].forEach((c,k)=>{for(let i=0;i<n*n;i++)d[i*4+k]=Math.max(0,Math.min(255,(c[i]-.5)*1.5*255+127))});const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;U.uRausch.value=t}
 macheSchatten(){const mk=(s,h=s)=>{const r=new T.WebGLRenderTarget(s,h,{depthBuffer:true,format:T.RedFormat,type:T.UnsignedByteType,generateMipmaps:false});r.depthTexture=new T.DepthTexture(s,h,T.UnsignedIntType);r.depthTexture.compareFunction=T.LessEqualCompare;r.depthTexture.minFilter=r.depthTexture.magFilter=T.LinearFilter;return r};this.sA?.dispose();this.sF?.dispose();this.sR?.dispose();this.sA=mk(Q.sch*2);/* die ruhenden Schatten der mittleren und der weiten Stufe nebeneinander */this.sR=Q.sch>=2048&&!window.OHNERUHE?mk(Q.sch*2,Q.sch):null;this.kaskM=null;this.sF=mk(Q.far);U.uSchatten.value=this.sA.depthTexture;U.uFern.value=this.sF.depthTexture;U.uTexel.value.w=1/Q.far;this.leer??=(()=>{const r=new T.WebGLRenderTarget(1,1);r.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);r.depthTexture.compareFunction=T.LessEqualCompare;this.R.setRenderTarget(r);this.R.clear();this.R.setRenderTarget(null);return r})();this.fernNeu=true}
 fsq(f,uniforms,o={}){const m=new T.ShaderMaterial({vertexShader:VOLL,fragmentShader:'precision highp float;varying vec2 u;\n'+f,uniforms,depthTest:false,depthWrite:false,...o});(this.vollbilder??=[]).push(m);return m}
 // Grafikprogramme aller Stoffe in Auftrag geben, bevor etwas gezeichnet wird: der Browser uebersetzt sie dann nebeneinander. Wer sofort zeichnet,
 // wartet auf eines nach dem anderen (51 Stueck, in frischem Browser ueber 20 s). melde(fertig 0..1)
 async waerme(szenen=[],melde){/* Buendel gleich bauen, damit auch ihre Programme dabei sind */this.Mu?.fertig();const R=this.R,q=new T.Scene,alt=R.getRenderTarget();for(const m of this.vollbilder)q.add(new T.Mesh(this.quad.geometry,m));
  R.setRenderTarget(this.rt);for(const s of[this.S,...szenen])R.compile(s,this.C);R.compile(q,this.qC);R.setRenderTarget(alt);
  const alle=R.info.programs.filter(p=>!p.bereit);let n=0;const t0=performance.now();
  for(;;){n=0;for(const p of alle)if(p.bereit||=p.isReady())n++;melde?.(alle.length?n/alle.length:1);if(n===alle.length||performance.now()-t0>60e3)break;await new Promise(r=>setTimeout(r,30))}if(this.Mu)this.Mu.spaet=true}
 // Mischer: setzt Bild, Verdeckung, Spiegelungen und Dunst zusammen. Haengt an der Dunststufe, darum neu gebaut, wenn sie wechselt
 mischer(){const v=x=>({value:x});if(this.mMix){this.vollbilder.splice(this.vollbilder.indexOf(this.mMix),1);this.mMix.dispose()}this.mixD=Q.dunst;
  this.mMix=this.fsq(`uniform sampler2D tF,tA,tS,tT,tG,tP,tL;uniform float ao,gi,amb,spi,son;${Q.dunst?'uniform sampler2D tDu;uniform mat4 iP;uniform float du;'+dunstForm():''}
// Riegel vor dem Lichtschein: ein einzelner Punkt mit unmoeglichem Licht (negativ, unendlich, keine Zahl) wird durch seine Nachbarn ersetzt
bool heil(vec3 c){return min(c.r,min(c.g,c.b))>-.01&&max(c.r,max(c.g,c.b))<16000.;}
vec3 riegel(vec3 c){if(heil(c))return max(c,0.);vec2 p=1./vec2(textureSize(tF,0));vec4 m=vec4(0.);for(int i=0;i<4;i++){vec3 n=texture2D(tF,u+(i<2?vec2(float(i)*2.-1.,0.):vec2(0.,float(i)*2.-5.))*p*2.).rgb;if(heil(n))m+=vec4(max(n,0.),1.);}return m.a>0.?m.rgb/m.a:vec3(0.);}
void main(){vec3 c=riegel(texture2D(tF,u).rgb);if(son>.5&&texture2D(tT,u).r<1.)c*=texture2D(tL,u).rgb;if(ao+gi>.5&&texture2D(tT,u).r<1.){vec4 k=ao>.5?texture2D(tA,u):vec4(1.);float a=mix(k.r,1.,.25);float m=max(c.r,max(c.g,c.b))+1e-5;c*=a*mix(.52,1.,k.b);if(gi>.5)c+=c/m*min(m*3.1416/amb,.45)*texture2D(tG,u).rgb*(.35+.65*k.r);if(!(dot(c,c)<1e12))c=vec3(0.);}if(spi>.5){float k=-texture2D(tF,u).a;if(k>.004)c=max(c+k*texture2D(tP,u).rgb,c*.2);}${Q.dunst?`if(du>.5){vec4 e=iP*vec4(vec3(u,texture2D(tT,u).r)*2.-1.,1.);float s=lage(min(length(e.xyz/e.w),WEITE))*float(GZ)-1.;vec4 k;if(s<0.)k=mix(vec4(0.,0.,0.,1.),dunstLage(tDu,u,0),s+1.);else{int i=min(int(s),GZ-2);k=mix(dunstLage(tDu,u,i),dunstLage(tDu,u,i+1),s-float(i));}c=c*k.a+k.rgb;}else `:''}c+=texture2D(tS,u).rgb;gl_FragColor=vec4(min(c,vec3(400.)),1.);}`,{tDu:v(null),iP:v(new T.Matrix4),du:v(0),tP:v(null),spi:v(0),tL:v(null),son:v(0),tF:v(null),tA:v(null),tS:v(null),tT:v(null),tG:v(null),ao:v(1),gi:v(0),amb:v(1)});}
 materialien(){const k={value:null},v=(x)=>({value:x});this.lum=[0,1].map(()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false}));
  this.mStr=this.fsq(LICHT.replace('precision highp float;precision highp int;','')+`uniform sampler2D tT;uniform mat4 iPV;uniform float dicht,maxd;uniform int nS;uniform vec3 kp;
void main(){float d=texture2D(tT,u).r;vec4 c=iPV*vec4(vec3(u,d)*2.-1.,1.);vec3 p=c.xyz/c.w,v=p-kp;float L=length(v);v/=L;L=min(L,maxd);float mu=dot(v,uSonne);float g=.72;float ph=(1.-g*g)/(4.*PI*pow(1.+g*g-2.*g*mu,1.5))+.03;float j=ign(gl_FragCoord.xy);float s=0.,T_=1.;for(int i=0;i<nS;i++){float a=(float(i)+j)/float(nS);float t=L*a*a;float dt=L*(2.*a)/float(nS);vec3 q=kp+v*t;float den=dicht*exp(-max(q.y,0.)*.035)*(.45+1.1*textureLod(uRausch,q.xz*.008+uZeit*.004*uWind.xy+q.y*.01,0.).r);
 float sh=1.;vec3 k;bool ok=false;for(int m=0;m<3;m++){k=(uSM[m]*vec4(q,1.)).xyz;if(all(lessThan(abs(k.xy-.5),vec2(.48)))&&k.z<1.&&k.z>0.){vec2 o=vec2(m==1?.5:0.,m==2?.5:0.);sh=textureLod(uSchatten,vec3(k.xy*.5+o,k.z),0.);ok=true;break;}}if(!ok){k=(uFM*vec4(q,1.)).xyz;if(all(lessThan(abs(k.xy-.5),vec2(.49)))&&k.z<1.)sh=textureLod(uFern,k,0.);}
 T_*=exp(-den*dt);s+=den*dt*T_*sh;}
gl_FragColor=vec4(uSonneF*s*ph*wolken(kp+v*30.),L);}`,{...U,tT:v(null),iPV:v(new T.Matrix4),dicht:v(.004),maxd:v(220),nS:v(24),kp:v(new T.Vector3)});
  this.mUn=this.fsq(`uniform sampler2D t;uniform vec2 d;uniform float ao;void main(){vec4 c=texture2D(t,u);float z=ao>.5?c.g:c.a;vec4 s=c;float w=1.;for(int i=-3;i<=3;i++){if(i==0)continue;vec4 q=texture2D(t,u+d*float(i));float zq=ao>.5?q.g:q.a;float k=exp(-float(i*i)*.12)*max(0.,1.-abs(zq-z)/(.06*z+.15));s+=q*k;w+=k;}s/=w;if(ao>.5)s.g=c.g;else s.a=c.a;gl_FragColor=s;}`,{t:v(null),d:v(new T.Vector2),ao:v(0)});
  // Spiegelungen aus dem fertigen Bild, in halber Groesse: vom spiegelnden Punkt aus dem Strahl durch die Tiefe folgen. Heraus kommt der Unterschied zum Himmel,
  // den die Beleuchtung dort schon eingesetzt hat; findet der Strahl nichts, bleibt es beim Himmel. a: Abstand, fuer das Glaetten
  this.mSpi=this.fsq(LICHT.replace('precision highp float;precision highp int;','')+`uniform sampler2D tT,tF;uniform mat4 iP,mP,iV;uniform vec2 px;uniform float nah,fern,himmel,gr;uniform int nS;
float lin(float d){return 2.*nah*fern/(fern+nah-(d*2.-1.)*(fern-nah));}
float tz(vec2 q){return lin(texelFetch(tT,clamp(ivec2(q/px),ivec2(0),textureSize(tT,0)-1),0).r);}
vec3 vp(ivec2 g){g=clamp(g,ivec2(0),textureSize(tT,0)-1);vec4 c=iP*vec4(vec3((vec2(g)+.5)*px,texelFetch(tT,g,0).r)*2.-1.,1.);return c.xyz/c.w;}
void main(){ivec2 g=ivec2(gl_FragCoord.xy)*2;float k=-texelFetch(tF,g,0).a;gl_FragColor=vec4(0.,0.,0.,99999.);if(k<.004)return;
 vec3 p=vp(g),a=vp(g+ivec2(2,0))-p,b=p-vp(g-ivec2(2,0)),c=vp(g+ivec2(0,2))-p,e=p-vp(g-ivec2(0,2));vec3 n=cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e);n/=max(length(n),1e-12);
 // Pfuetzen und Eis liegen waagerecht, auch wenn das Netz darunter leicht schief ist
 vec3 nw=normalize(mat3(iV)*n);nw=normalize(mix(nw,vec3(0.,1.,0.),smoothstep(.93,.985,nw.y)));float j=ign(gl_FragCoord.xy);nw=normalize(nw+(hash3(vec3(gl_FragCoord.xy,uBildNr))-.5)*vec3(.012,0.,.012));
 n=normalize(nw*mat3(iV));vec3 v=normalize(p),r=reflect(v,n);gl_FragColor.a=-p.z;if(dot(r,n)<.01)return;
 vec3 q=p+n*(.015+.003*-p.z);float L=160.;if(r.z>0.)L=min(L,(-.15-q.z)/r.z*.98);if(L<.05)return;
 vec4 A=mP*vec4(q,1.),B=mP*vec4(q+r*L,1.);float ka=1./A.w,kb=1./B.w;vec2 sa=A.xy*ka*.5+.5,sb=B.xy*kb*.5+.5,d=sb-sa;
 float te=1.;for(int i=0;i<2;i++){if(d[i]>1e-6)te=min(te,(1.-sa[i])/d[i]);else if(d[i]<-1e-6)te=min(te,-sa[i]/d[i]);}
 float t0=0.,z0=1./ka,hit=0.,t=0.;
 for(int i=0;i<nS;i++){float f=(float(i)+.25+j*.75)/float(nS);t=te*f*sqrt(f);float w=1./mix(ka,kb,t),z=tz(sa+d*t);
  if(w>z&&w-z<max((w-z0)*1.5,.25+.04*z)){float u=t0,o=t;for(int m=0;m<5;m++){float h=(u+o)*.5;if(1./mix(ka,kb,h)>tz(sa+d*h))o=h;else u=h;}t=o;float wz=1./mix(ka,kb,t),zz=tz(sa+d*t);if(zz<fern*.9&&wz-zz<.12+.03*zz){hit=1.;break;}/* die Suche blieb an etwas Duennem davor haengen: dann gilt der Schritt selbst */t=te*f*sqrt(f);if(z<fern*.9&&w-z<.5+.06*z){hit=1.;break;}}
  t0=t;z0=w;}
 vec3 rw=normalize(mat3(iV)*r);vec2 s=sa+d*t;
 // Ferne Berge und Waldraender: von hier aus gesehen liegen sie in derselben Richtung wie vom Auge aus
 if(hit<.5){if(r.z>-.05)return;vec4 F=mP*vec4(r*1e3,1.);s=F.xy/F.w*.5+.5;if(any(lessThan(s,vec2(0.)))||any(greaterThan(s,vec2(1.))))return;float z=tz(s);if(z<90.||z>fern*.9)return;hit=1.;}
 vec2 ra=smoothstep(vec2(0.),vec2(.07),s)*smoothstep(vec2(1.),vec2(.93),s);hit*=ra.x*ra.y*smoothstep(.55,.15,r.z);
 vec3 bild=min(max(textureLod(tF,s,0.).rgb,0.),vec3(gr));if(!(dot(bild,bild)<1e9))return;gl_FragColor.rgb=(bild-himmelTief(rw,.8)*himmel)*hit;}`,{...U,tT:v(null),tF:v(null),iP:v(new T.Matrix4),mP:v(new T.Matrix4),iV:v(new T.Matrix4),px:v(new T.Vector2),nah:v(.1),fern:v(9500),himmel:v(1),gr:v(40),nS:v(20)});
  this.mischer();
  this.figZ={I:Array.from({length:10},()=>new T.Matrix4),V:Array.from({length:10},()=>new T.Matrix4),R:Array.from({length:10},()=>new T.Vector4),W:Array.from({length:10},()=>new T.Vector4),S:new Float32Array(10),n:v(0)};
  this.mTief=this.fsq(`uniform sampler2D tT;uniform float nah,fern;void main(){gl_FragColor=vec4(2.*nah*fern/(fern+nah-(texture2D(tT,u).r*2.-1.)*(fern-nah)),0.,0.,1.);}`,{tT:v(null),nah:v(.1),fern:v(9500)});
  // Zeitliche Kantenglaettung: jedes Bild sitzt um einen Bruchteil eines Punkts versetzt; hier kommt es zu den Bildern davor. Verglichen wird so hell, wie das Auge es
  // gerade sieht, in Helligkeit und Farbe getrennt. Was im alten Bild nicht zur Umgebung passt (Bewegung, Verdecktes), wird auf sie begrenzt. In a steht, wie viel schon beisammen ist
  this.mZeit=this.fsq(`uniform sampler2D tF,tT,tV,tL,tD,tA;uniform mat4 zurueck,figI[10],figV[10];uniform vec4 figR[10],figW[10];uniform float figS[10];uniform int figN;uniform vec2 gr,ag,ruck;uniform float neu,hell,anp,mn,mx,nah,fern,viel;
vec3 rein(vec3 c,float e){c*=e;c/=1.+max(c.r,max(c.g,c.b));return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}
vec3 raus(vec3 y,float e){vec3 c=max(vec3(y.x+y.y-y.z,y.x+y.z,y.x-y.y-y.z),0.);return c/max(1.-max(c.r,max(c.g,c.b)),1e-3)/e;}
vec4 alt(vec2 q){vec2 p=q*ag,m=floor(p-.5)+.5,f=p-m,a=f*(-.5+f*(1.-.5*f)),b=1.+f*f*(-2.5+1.5*f),c=f*(.5+f*(2.-1.5*f)),d=f*f*(-.5+.5*f),e=b+c,h=(m+c/e)/ag,l=(m-1.)/ag,r=(m+2.)/ag;
 vec4 s=texture2D(tV,vec2(h.x,l.y))*e.x*a.y+texture2D(tV,vec2(l.x,h.y))*a.x*e.y+texture2D(tV,h)*e.x*e.y+texture2D(tV,vec2(r.x,h.y))*d.x*e.y+texture2D(tV,vec2(h.x,r.y))*e.x*d.y;return max(s/(e.x*a.y+a.x*e.y+e.x*e.y+d.x*e.y+e.x*d.y),0.);}
void main(){float e=hell*.235/pow(clamp(texture2D(tL,vec2(.5)).r,mn,mx),anp);vec2 x=u*gr+ruck;ivec2 b=ivec2(floor(x)),R=ivec2(gr)-1;vec3 s=vec3(0.),m1=vec3(0.),m2=vec3(0.),lo=vec3(9.),ho=vec3(-9.);float w=0.,d=2.,wm=0.,marke=0.;ivec2 di=b;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ivec2 g=clamp(b+ivec2(i,j),ivec2(0),R);vec3 c=rein(texelFetch(tF,g,0).rgb,e);vec2 o=vec2(b+ivec2(i,j))+.5-x;float k=exp(-3.6*dot(o,o));s+=c*k;w+=k;wm=max(wm,k);m1+=c;m2+=c*c;lo=min(lo,c);ho=max(ho,c);float t=texelFetch(tT,g,0).r;if(t<d){d=t;di=g;}marke=max(marke,texelFetch(tA,g,0).a);}
 s/=w;m1/=9.;m2=sqrt(max(m2/9.-m1*m1,0.));
 // wo lag diese Stelle im vorigen Bild? Haende und Waffe gehen mit dem Auge mit: bei allem Nahen gilt die der beiden Stellen, die besser zur Umgebung passt
 vec2 q=(vec2(di)+.5)/gr,r=q-ruck/gr;vec4 v=zurueck*vec4(vec3(q,d)*2.-1.,1.);float z=2.*nah*fern/(fern+nah-(d*2.-1.)*(fern-nah));vec2 weg=v.xy/v.w*.5+.5-r;if(z<2.){vec3 g=m2+.01,a=abs(rein(texture2D(tV,u).rgb,e)-s)/g,f=abs(rein(texture2D(tV,u+weg).rgb,e)-s)/g;if(z<.8||dot(a,vec3(1.))*1.5<dot(f,vec3(1.)))weg=vec2(0.);}
 // bewegte Koerper: liegt die Stelle im Kasten eines Tiers, gilt dessen Bewegung, wenn sie besser passt als die ruhende Landschaft
 float zu=1.;bool fig=false,nah_=false;
 for(int i=0;i<10;i++){if(i>=figN)break;if(all(lessThan(abs(r-figW[i].xy),figW[i].zw)))nah_=true;if(any(greaterThan(abs(r-figR[i].xy),figR[i].zw)))continue;vec4 l=figI[i]*vec4(vec3(q,d)*2.-1.,1.);l/=l.w;if(max(abs(l.x),max(abs(l.y),abs(l.z)))>1.)continue;vec4 f=figV[i]*l;if(f.w<=0.)continue;vec2 w2=f.xy/f.w*.5+.5-r;vec3 g=m2+.01,a=abs(rein(texture2D(tV,u+w2).rgb,e)-s)/g,b2=abs(rein(texture2D(tV,u+weg).rgb,e)-s)/g;if(dot(a,vec3(1.))<dot(b2,vec3(1.))+.35||figS[i]>.5){weg=w2;fig=true;if(figS[i]>.5)zu=.12;}break;}
 if(marke>3.2)zu=.12;// kleintiere.js
 // eben noch vom Koerper verdeckt: das alte Bild zeigt dort ihn, nicht diese Stelle
 if(nah_&&!fig){ivec2 h=ivec2((u+weg)*gr);float t=9e9;for(int k=0;k<5;k++)t=min(t,texelFetch(tD,clamp(h+(k==0?ivec2(0):k==1?ivec2(1,0):k==2?ivec2(-1,0):k==3?ivec2(0,1):ivec2(0,-1)),ivec2(0),R),0).r);if(t<v.w*z*.96-.12)zu=.08;}
 vec2 p=u+weg;
 float k=wm*wm;vec3 c=s;float n=0.;
 if(neu<.5&&v.w>0.&&all(greaterThan(p,vec2(0.)))&&all(lessThan(p,vec2(1.)))){vec4 a=alt(p);vec3 h=rein(a.rgb,e);float still=1.-smoothstep(.2,3.,length(weg*ag));
  vec3 g=m2*mix(1.15,1.5,still)+.002,un=max(m1-g,mix(lo,min(lo,m1-g),still)),ob=min(m1+g,mix(ho,max(ho,m1+g),still)),mi=(un+ob)*.5,ha=max((ob-un)*.5,vec3(1e-4)),dv=h-mi,t=abs(dv/ha);float mt=max(t.x,max(t.y,t.z));if(mt>1.)h=mi+dv/mt;
  n=min(a.a,viel*mix(.85,1.,still))*mix(1.,.35,smoothstep(1.,3.,mt))*zu;c=(h*n+s*k)/(n+k);}
 gl_FragColor=vec4(min(raus(c,e),vec3(400.)),n+k);}`,{tF:v(null),tT:v(null),tV:v(null),tL:v(null),tD:v(null),tA:v(null),zurueck:v(new T.Matrix4),gr:v(new T.Vector2),ag:v(new T.Vector2),ruck:v(new T.Vector2),figI:{value:this.figZ.I},figV:{value:this.figZ.V},figR:{value:this.figZ.R},figW:{value:this.figZ.W},figS:{value:this.figZ.S},figN:this.figZ.n,neu:v(1),hell:v(1),anp:v(.75),mn:v(.05),mx:v(4),nah:v(.1),fern:v(9500),viel:v(9)});
  this.mAb=this.fsq(`uniform sampler2D t;uniform vec2 px;uniform float erst;vec3 s(vec2 o){vec3 c=texture2D(t,u+o*px).rgb;if(erst>.5)c/=1.+max(c.r,max(c.g,c.b))*.08;return c;}void main(){vec3 a=s(vec2(0.))*.125+(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125;a+=(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.))+s(vec2(0.,2.)))*.0625+(s(vec2(-2.,-2.))+s(vec2(2.,-2.))+s(vec2(-2.,2.))+s(vec2(2.,2.)))*.03125;gl_FragColor=vec4(a,1.);}`,{t:v(null),px:v(new T.Vector2),erst:v(0)});
  this.mAuf=this.fsq(`uniform sampler2D t;uniform vec2 px;void main(){vec3 a=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)a+=texture2D(t,u+vec2(x,y)*px).rgb*(x==0?2.:1.)*(y==0?2.:1.);gl_FragColor=vec4(a/16.*.9,1.);}`,{t:v(null),px:v(new T.Vector2)},{blending:T.AdditiveBlending,transparent:true});
  
  this.mDof=this.fsq(`uniform sampler2D t,tT,tK;uniform float nah,fern,fok,bl,selbst;uniform vec2 px;float z(vec2 q){float d=texture2D(tT,q).r*2.-1.;return 2.*nah*fern/(fern+nah-d*(fern-nah));}float fo;float co(float s){float c=clamp(bl*(s-fo)/max(s,.05),-1.,1.);/* beim Zielen bleiben Haende und Waffe fast scharf */return selbst>.5&&c<0.?c*.12:c;}
void main(){fo=selbst>.5?texture2D(tK,vec2(.5)).r:fok;float zc=z(u),c0=abs(co(zc));vec3 s=texture2D(t,u).rgb;float w=1.;float an=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283;for(int i=1;i<56;i++){float r=sqrt(float(i)/56.);an+=2.39996;vec2 o=vec2(cos(an),sin(an))*r;vec2 q=u+o*px*22.;float zq=z(q),cq=abs(co(zq));if(zq>zc)cq=min(cq,c0*1.5);float k=smoothstep(r-.12,r+.04,cq);vec3 c=texture2D(t,q).rgb;c=min(c,vec3(60.));s+=c*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`,{t:v(null),tT:v(null),tK:v(null),selbst:v(0),nah:v(.1),fern:v(9500),fok:v(10),bl:v(0),px:v(new T.Vector2)});
  // Bewegungsunschaerfe: mVel misst je Bildpunkt, wie weit er seit dem letzten Bild gewandert ist (Kamera, dazu die zehn auffaelligsten Koerper), mMax merkt sich den schnellsten je
  // Kachel und mit den Nachbarn, mBew verwischt entlang davon. Naehere Koerper verdecken fernere, die Waffe in der eigenen Hand bleibt scharf
  this.mVel=this.fsq(`uniform sampler2D tT;uniform mat4 zurueck,figI[10],figV[10];uniform vec4 figR[10];uniform int figN;uniform float nah,fern,zeit,kam;uniform vec2 gr;
void main(){ivec2 g=min(ivec2(gl_FragCoord.xy)*2,ivec2(gr)-1);float d=texelFetch(tT,g,0).r,z=2.*nah*fern/(fern+nah-(d*2.-1.)*(fern-nah));vec2 q=(vec2(g)+.5)/gr,w=vec2(0.);vec4 h=vec4(vec3(q,d)*2.-1.,1.),v=zurueck*h;if(z>1.3&&v.w>0.)w=(q-v.xy/v.w*.5-.5)*kam*smoothstep(1.3,1.9,z);
 for(int i=0;i<10;i++){if(i>=figN)break;if(any(greaterThan(abs(q-figR[i].xy),figR[i].zw)))continue;vec4 l=figI[i]*h;l/=l.w;if(max(abs(l.x),abs(l.z))>1.||l.y>1.||l.y<-.93)continue;vec4 f=figV[i]*l;if(f.w<=0.)continue;w=q-f.xy/f.w*.5-.5;break;}
 w*=zeit*.5;float p=length(w*gr),m=gr.y*.021;if(p>m)w*=m/p;gl_FragColor=vec4(w,z,1.);}`,{tT:v(null),zurueck:v(new T.Matrix4),figI:{value:this.figZ.I},figV:{value:this.figZ.V},figR:{value:this.figZ.R},figN:this.figZ.n,nah:v(.1),fern:v(9500),zeit:v(.4),kam:v(1),gr:v(new T.Vector2)});
  this.mMax=this.fsq(`uniform sampler2D t;uniform float nb;void main(){ivec2 g=ivec2(gl_FragCoord.xy),R=textureSize(t,0)-1;vec2 b=vec2(0.);float m=-1.;if(nb>.5){for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 v=texelFetch(t,clamp(g+ivec2(x,y),ivec2(0),R),0).xy;float l=dot(v,v);if(l>m){m=l;b=v;}}}else for(int y=0;y<12;y+=1)for(int x=0;x<12;x+=1){vec2 v=texelFetch(t,min(g*12+ivec2(x,y),R),0).xy;float l=dot(v,v);if(l>m){m=l;b=v;}}gl_FragColor=vec4(b,0.,1.);}`,{t:v(null),nb:v(0)});
  this.mBew=this.fsq(GEMEIN+`uniform sampler2D t,tV,tN;uniform vec2 gr;uniform int nS;
float nahe(float a,float b){return sat(1.-(a-b)/(.04*min(a,b)+.12));}float kegel(float d,float v){return sat(1.-d/max(v,1e-4));}float stab(float d,float v){return 1.-smoothstep(.95*v,1.05*v+1e-3,d);}
void main(){vec3 c=texture2D(t,u).rgb;float j=ign(gl_FragCoord.xy);vec2 vm=texture2D(tN,u+(vec2(j,fract(j*7.3))-.5)*14./gr).xy;float l=length(vm*gr);if(l<.35){gl_FragColor=vec4(c,1.);return;}
 vec4 vc=textureLod(tV,u,0.);float lc=length(vc.xy*gr),w=1./max(lc,.5);vec3 s=c*w;
 for(int i=0;i<nS;i++){float k=(float(i)+.5+(j-.5)*.95)/float(nS)*2.-1.;vec2 q=u+vm*k;if(any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.))))continue;vec4 vq=textureLod(tV,q,0.);float lq=length(vq.xy*gr),d=abs(k)*l;
  float a=nahe(vq.z,vc.z)*kegel(d,lq)+nahe(vc.z,vq.z)*kegel(d,lc)+stab(d,lq)*stab(d,lc)*2.;s+=a*min(textureLod(t,q,0.).rgb,vec3(80.));w+=a;}
 gl_FragColor=vec4(s/w,1.);}`,{t:v(null),tV:v(null),tN:v(null),gr:v(new T.Vector2),nS:v(10),uBildNr:U.uBildNr});
  const L=this.look;this.mEnd=this.fsq(GEMEIN+`uniform sampler2D t,tB,tL;uniform vec2 px;uniform float belicht,saett,kontrast,vign,korn,bloom,mn,mx,schaerfe,anpass,rand,puls,schwarz,saat,tropfen,unter;uniform vec3 warm,farbt;
// Hitzeflimmern (flimmern.js): uFl x Staerke ueber heissem Boden, y ueber Feuern, z Spiegelung am Boden in der Ferne; uFq Feuer: Ort und Groesse
uniform vec4 uFl,uFq[4];uniform mat4 fiPV,fPV;uniform sampler2D tO;uniform float oert,uP3;vec3 weit3(vec3 c){c=sign(c)*pow(abs(c),vec3(2.2));c=mat3(.822462,.0331942,.0170826,.177538,.9668058,.0723974,0.,0.,.9105199)*c;return pow(max(c,0.),vec3(1./2.2));}`+OERTLICH+LINSE+`
uniform vec3 fkp;uniform sampler2D tT,tR;uniform vec2 fnf;
float tief(vec2 q){float d=texture2D(tT,q).r;return fnf.x*fnf.y/(fnf.y-d*(fnf.y-fnf.x));}
vec2 heiss(vec2 w,out vec4 luft){luft=vec4(0.);vec4 h=fiPV*vec4(w*2.-1.,1.,1.);vec3 v=normalize(h.xyz/h.w-fkp);float z=tief(w),a=uFl.x*smoothstep(28.,240.,z)*smoothstep(.20,.0,abs(v.y+.012)),b=0.;
 if(uFl.y>0.)for(int i=0;i<4;i++){if(uFq[i].w<=0.)continue;vec2 o=uFq[i].xz-fkp.xz;float l=dot(v.xz,v.xz);if(l<1e-4)continue;float t=dot(o,v.xz)/l;if(t<.3||z<t*.9)continue;vec3 p=fkp+v*t;float r=length(p.xz-uFq[i].xz),y=(p.y-uFq[i].y)/uFq[i].w;b+=smoothstep(1.,.15,r/(uFq[i].w*(.42+.20*y)))*smoothstep(.05,.7,y)*smoothstep(4.6,1.2,y)*min(1.,6./t+.25);}
 b=min(b,1.)*uFl.y;if(a+b<.004)return w;float az=atan(v.x,v.z);vec2 k=vec2(az*7.,v.y*34.);vec2 n=texture2D(tR,k*.16+vec2(0.,-uZeit*.055)).rg-.5,m=texture2D(tR,k*.43+vec2(uZeit*.02,-uZeit*.13)).gb-.5,f=texture2D(tR,vec2(az*2.2,v.y*2.-uZeit*.42)).rg-.5,g=texture2D(tR,vec2(az*5.3,v.y*4.6-uZeit*.95)).gb-.5;
 vec2 q=w+(n*.6+m*.5)*vec2(.0070,.0112)*a+(f*.7+g*.6)*vec2(.0085,.0075)*b;
 /* fern ueber dem Boden spiegelt sich der Himmel wie Wasser */
 if(uFl.z>0.&&v.y<-.0005&&v.y>-.022&&z>120.&&z<fnf.y*.8){float s=uFl.z*smoothstep(.022,.007,-v.y)*smoothstep(120.,380.,z)*smoothstep(.40,.60,texture2D(tR,vec2(az*1.7,.37)).r*.7+texture2D(tR,vec2(az*6.,v.y*3.+.1)).g*.3);if(s>.01){vec4 e=fPV*vec4(fkp+vec3(v.x,-v.y*1.15+.003,v.z)*3000.,1.);vec2 r=e.xy/e.w*.5+.5+(n*.6+m*.6)*.004;luft=vec4(texture2D(t,clamp(r,.001,.999)).rgb,s);}}
 /* nichts Nahes in die flimmernde Flaeche ziehen: Waffe und Haende bleiben ruhig */
 return tief(q)<min(z*.55,20.)?w:q;}
// Tropfen auf dem Auge nach dem Auftauchen
vec2 tropf(vec2 q,float k){vec2 o=vec2(0.);for(int i=0;i<2;i++){float s=i==0?7.:15.;vec2 g=vec2(q.x*s*px.y/px.x,q.y*s+(1.-k)*(i==0?5.:3.));vec2 z=floor(g);vec2 h=hash2(z+float(i)*37.);if(h.x>k*.62)continue;vec2 f=fract(g)-.5-(hash2(z+9.)-.5)*.5;f.y*=.8;float r=.10+.17*h.y;o+=f/r*smoothstep(r,r*.55,length(f))*-.055/s*7.;}return o;}
vec3 agx(vec3 v){const mat3 m=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);v=max(m*v,1e-6);v=(clamp(log2(v),-12.47393,4.026069)+12.47393)/16.499999;vec3 a=v*v,b=a*a;return 15.5*b*a-40.14*b*v+31.96*b-6.868*a*v+.4298*a+.1191*v-.00232;}
vec3 raus(vec3 v){return mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116)*v;}
void main(){vec2 q=u-.5;vec2 w=u;if(tropfen>.01)w+=tropf(u,tropfen)+vec2(0.,sin(u.x*23.+uZeit*3.)*.006*max(0.,tropfen-.75)*4.);if(unter>.01)w+=vec2(sin(u.y*17.+uZeit*1.9),cos(u.x*14.+uZeit*1.4))*.0016*unter;vec4 lu=vec4(0.);if(uFl.x+uFl.y+uFl.z>.004)w=heiss(w,lu);vec3 c=mix(texture2D(t,w).rgb,lu.rgb,lu.a);float r2=dot(q,q);if(uObj.w>.01)saum(t,w,q,r2,c);
 vec3 n=(texture2D(t,w+vec2(px.x,0.)).rgb+texture2D(t,w-vec2(px.x,0.)).rgb+texture2D(t,w+vec2(0.,px.y)).rgb+texture2D(t,w-vec2(0.,px.y)).rgb)*.25;vec3 lc=c/(1.+c),ln=n/(1.+n);vec3 sh=clamp(lc+(lc-ln)*schaerfe,0.,.995);c=sh/(1.-sh);
 c=mix(c,texture2D(tB,u).rgb,bloom);float l=clamp(texture2D(tL,vec2(.5)).r,mn,mx);float ex=belicht*.235/pow(l,anpass);if(oert>.01)c*=exp2(oert*oertlich(tO,w,log2(max(dot(c,vec3(.2126,.7152,.0722))*ex,1e-5))));c*=ex*warm;if(uObj.w>.01)c+=flecken(tB,ex,u,px.y/px.x)*warm;/* Augen gewoehnen sich ans Dunkel unter Wasser */c*=1.+unter*clamp(.9-l*3.2,.12,.75);
 /* Feuer (fast ohne Blau) bleibt auch ganz hell gelb bis orange. Ohne Grenze wird es reinweiss, und unter jeder Abdunkelung graugruen oder graublau */{float m=max(c.r,1e-3);if(m>2.6)c*=mix(1.,(2.6+(m-2.6)/(1.+(m-2.6)*.42))/m,smoothstep(.20,.12,c.b/m));}c*=1.-vign*smoothstep(.08,.62,r2*1.25);
 if(uRei.x+uRei.y>.01)c=reif(tR,tB,c,ex,u,px.y/px.x);
 c=agx(c);float g=dot(c,vec3(.2126,.7152,.0722));c=pow(max(c,0.),vec3(1.24*kontrast))*1.10;c=g+(c-g)*1.26*saett;c*=farbt;{float a=max(c.r,max(c.g,c.b)),s=(a-min(c.r,min(c.g,c.b)))/max(a,1e-3);c=mix(c,klarfarbe(c),.85*smoothstep(.42,.20,s));}c=raus(c);if(uP3>.5)c=weit3(c);
 float k=hash1(gl_FragCoord.xy+fract(saat*.917)*911.)+hash1(gl_FragCoord.yx+fract(saat*.533)*577.)-1.;c+=k*korn*(1.-.6*g);c=mix(c,vec3(.30,.015,.01)*(1.2-g*.6),rand*smoothstep(.10,.42,r2+puls*.03));c*=1.-schwarz;
 gl_FragColor=vec4(c,1.);}`,{t:v(null),tB:v(null),tL:v(null),px:v(new T.Vector2),...Object.fromEntries(Object.keys(L).filter(k=>typeof L[k]==='number').map(k=>[k,v(L[k])])),mn:v(.1),mx:v(3),warm:v(new T.Vector3(1,1,1)),farbt:v(new T.Vector3(1,1,1)),saat:v(0),uZeit:U.uZeit,uFl:v(new T.Vector4),uFq:v(Array.from({length:4},()=>new T.Vector4)),fiPV:v(new T.Matrix4),fPV:v(new T.Matrix4),fkp:v(new T.Vector3),tT:v(null),tR:U.uRausch,fnf:v(new T.Vector2(.1,9e3)),tO:v(null),oert:v(0),uP3:v(0),uObj:v(new T.Vector4),uRei:v(new T.Vector4)});
  this.mKopie=this.fsq(`uniform sampler2D t;uniform float k;void main(){gl_FragColor=vec4(texture2D(t,u).rgb,k);}`,{t:v(null),k:v(1)},{transparent:true});this.mKopieA=this.fsq(`uniform sampler2D t;void main(){gl_FragColor=texture2D(t,u);}`,{t:v(null)},{blending:T.NoBlending});
  /* halbes Bild auf das volle: von den vier Nachbarn zaehlen die, deren Tiefe zu diesem Bildpunkt passt. So franst Rauch nicht ueber Kanten */
  this.mHalb=this.fsq(`uniform sampler2D t,tT;uniform vec2 gr,we;float lin(float d){return we.x*we.y/(we.y-d*(we.y-we.x));}
void main(){vec4 m=texture2D(t,u);if(max(m.a,max(m.r,max(m.g,m.b)))<.0005)discard;vec2 p=u*gr-.5,f=fract(p);ivec2 i=ivec2(floor(p)),E=ivec2(gr)-1;float z=lin(texture2D(tT,u).r),w=0.;vec4 s=vec4(0.);
 for(int k=0;k<4;k++){ivec2 o=ivec2(k&1,k>>1),q=clamp(i+o,ivec2(0),E);float zq=lin(texture2D(tT,(vec2(q)+.5)/gr).r),b=(o.x==1?f.x:1.-f.x)*(o.y==1?f.y:1.-f.y),g=(b+.004)/(.015+abs(zq-z)/max(z,.4));s+=texelFetch(t,q,0)*g;w+=g;}
 gl_FragColor=s/w;}`,{t:v(null),tT:v(null),gr:v(new T.Vector2),we:v(new T.Vector2)},{transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor});this.schluss=new Bildschluss(this,Q);this.um=new Umlicht(this);this.ht=new Hautbild(this);this.Be=new Belichtung(this);this.abtast=abtastungen(this.R)}
 // Texturschaerfe im laufenden Spiel umstellen
 texturen(n){Q.aniso=n;schaerfe(this.R,TEXTUREN,n)}
 // so viele Abtastungen, wie die Karte bei diesem Bildformat hergibt
 probenZahl(n){let b=0;for(const k of this.abtast)if(k<=n)b=k;return b}
 groesse(w,h){this.w=w;this.h=h;if(this.mixD!==Q.dunst)this.mischer();if(this.fr)this.fr.p=null;/* das Spiegelbild ist gleich weg: sofort ein neues */const d=Q.px*(this.dpr||Math.min(window.devicePixelRatio||1,1.5));const A=Math.max(2,Math.round(w*d)),E=Math.max(2,Math.round(h*d)),kl=ZEIT[Q.zeit]||1,W=Math.max(2,Math.round(A*kl)),H=Math.max(2,Math.round(E*kl));/* W, H: gerechnetes Bild; AW, AH: Ausgabe */this.W=W;this.H=H;this.AW=A;this.AH=E;this.zP=null;U.uMip.value=Q.zeit?Math.log2(kl)-.35:0;U.uBildNr.value=0;this.R.setPixelRatio(1);{/* dprVoll: ohne das, was die Automatik abzieht. Auf diese Groesse wird hochgerechnet */const v=Math.max(this.dprVoll||0,this.dpr||Math.min(window.devicePixelRatio||1,1.5));this.R.setSize(...this.schluss.groesse(A,E,Math.max(2,Math.round(w*v)),Math.max(2,Math.round(h*v))),false)}this.C.aspect=w/h;this.C.updateProjectionMatrix();
  for(const k of['bv','bw','bm','bn','rt','rt2','rt3','tw','tk','s1','s2','sp','p1','p2','l1','l2','z1','z2','z3','zD'])this[k]?.dispose();for(const b of this.bl||[])b.dispose();
  const o={type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false};this.rt=new T.WebGLRenderTarget(W,H,{...o,depthBuffer:true,samples:this.probenZahl(Q.zeit?2:Q.msaa)});this.rt.depthTexture=new T.DepthTexture(W,H,T.UnsignedIntType);this.rt.depthTexture.minFilter=this.rt.depthTexture.magFilter=T.NearestFilter;
  this.rt2=new T.WebGLRenderTarget(W,H,o);this.rt3=new T.WebGLRenderTarget(W,H,o);/* Zwischenbild fuer weiche Teilchen und Wetter im Raum */this.tw=Q.wetter||Q.teil>1||Q.feuerraum?new T.WebGLRenderTarget(W,H,o):null;const a=W>>1,b=H>>1;/* weiche Teilchen in halber Aufloesung; nur „extrem“ rechnet sie voll */this.tk=Q.teil>1&&!Q.rvoll?new T.WebGLRenderTarget(a,b,o):null;this.um.groesse(W,H);this.s1=new T.WebGLRenderTarget(a,b,o);this.s2=new T.WebGLRenderTarget(a,b,o);if(Q.unsch){const N=T.NearestFilter,e={...o,minFilter:N,magFilter:N},x=Math.ceil(a/12),y=Math.ceil(b/12);this.bv=new T.WebGLRenderTarget(a,b,e);this.bm=new T.WebGLRenderTarget(x,y,e);this.bn=new T.WebGLRenderTarget(x,y,e);this.bw=new T.WebGLRenderTarget(A,E,o)}if(Q.ssr){this.p1=new T.WebGLRenderTarget(a,b,o);this.p2=new T.WebGLRenderTarget(a,b,o)}this.l1=this.l2=null;if(Q.sonden){this.l1=new T.WebGLRenderTarget(a,b,o);this.l2=new T.WebGLRenderTarget(a,b,o)}
  this.sp=new T.WebGLRenderTarget(Math.max(2,W*Q.spiegel*RAND|0),Math.max(2,H*Q.spiegel*RAND|0),{...o,depthBuffer:true});if(Q.zeit){for(const k of['z1','z2','z3'])this[k]=new T.WebGLRenderTarget(A,E,o);this.zD=new T.WebGLRenderTarget(W,H,{...o,format:T.RedFormat,minFilter:T.NearestFilter,magFilter:T.NearestFilter})}this.bl=[];let x=A,y=E;for(let i=0;i<6;i++){x=Math.max(2,x>>1);y=Math.max(2,y>>1);this.bl.push(new T.WebGLRenderTarget(x,y,o))}}
 // Ausgabe in Display P3, wenn es gewuenscht ist und der Bildschirm es kann
 farbraum(an){const g=this.R.getContext();this.p3=!!an&&'drawingBufferColorSpace'in g&&matchMedia('(color-gamut: p3)').matches;if('drawingBufferColorSpace'in g)g.drawingBufferColorSpace=this.p3?'display-p3':'srgb'}
 voll(m,z,cl){this.quad.material=m;this.R.setRenderTarget(z);if(cl)this.R.clear();this.R.render(this.qS,this.qC)}
 schatten(){const s=U.uSonne.value,R=this.R,c=this.C;const f=new T.Vector3;c.getWorldDirection(f);const rad=this.kask||KASK;const up=Math.abs(s.y)>.95?new T.Vector3(1,0,0):new T.Vector3(0,1,0);const B=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
  U.uPass.value=1;U.uSchatten.value=U.uFern.value=this.leer.depthTexture;const sz=Q.sch;R.setRenderTarget(this.sA);this.sA.scissorTest=true;
  // Die nahe Stufe entsteht jedes Bild ganz. In der mittleren und der weiten liegt alles Ruhende (D ohne B) in einem Zwischenspeicher sR und wird nur neu gezeichnet, wenn das
  // Auge ein Stueck weiter ist, sich etwas geaendert hat oder ein paar Bilder vorbei sind (Wind in den Kronen, Lauf der Sonne). Leute und Tiere kommen jedes Bild frisch darueber,
  // in der weiten Stufe jedes zweite. Ohne Zwischenspeicher: die mittlere jedes zweite Bild, die weite jedes vierte
  const KM=this.kaskM??=[0,1,2].map(()=>({m:new T.Vector3,r:0})),alle=this.lumNeu||this.fernNeu||this.warInnen;this.warInnen=false;const zug=this.zug=((this.zug||0)+1)%4;
  for(let i=0;i<3;i++){const k=this.sonnenKam[i],r=rad[i];const m=f.clone().multiplyScalar(r*.78).add(c.position),ruht=i&&!alle&&KM[i].r===r&&KM[i].m.distanceTo(m)<r*.07,x=i===1?sz:0,y=i===2?sz:0;if(ruht&&!this.sR&&(i===1?zug&1:zug!==1))continue;if(this.sR&&i){KM[i].n=(KM[i].n||0)+1;if(ruht&&KM[i].n<(i===1?4:14)){if(i===1||zug&1)this.schattenDrauf(i,k,x,y,sz);continue}KM[i].n=0}KM[i].m.copy(m);KM[i].r=r;const tx=2*r/sz;U.uTexel.value.setComponent(i,tx);k.position.copy(s);k.up.copy(up);k.lookAt(0,0,0);k.updateMatrixWorld();const inv=k.matrixWorld.clone().invert();const l=m.applyMatrix4(inv);l.x=Math.round(l.x/tx)*tx;l.y=Math.round(l.y/tx)*tx;l.applyMatrix4(k.matrixWorld);k.position.copy(l).addScaledVector(s,140);k.left=-r;k.right=r;k.top=r;k.bottom=-r;k.near=1;k.far=300;k.updateProjectionMatrix();k.updateMatrixWorld();
    U.uSM.M[i].copy(B).multiply(k.projectionMatrix).multiply(k.matrixWorldInverse);U.uTiefe.value=i;for(const s of this.sonnen)s.stufe(i);this.vorStufe?.(i,k);if(this.sR&&i){const a=this.sR,b=(i-1)*sz;a.scissorTest=true;a.viewport.set(b,0,sz,sz);a.scissor.set(b,0,sz,sz);R.setRenderTarget(a);R.clear();if(!this.innen&&this.D.visible){const D=this.D;D.matrixWorldAutoUpdate=this.B.visible=false;R.render(D,k);D.matrixWorldAutoUpdate=this.B.visible=true}this.schattenDrauf(i,k,x,y,sz);continue}
    this.sA.viewport.set(x,y,sz,sz);this.sA.scissor.set(x,y,sz,sz);R.setRenderTarget(this.sA);R.clear();R.render(this.S,k);}
  if(Q.fs)this.feuerSchatten(sz,alle);
  if(this.fernNeu){this.fernNeu=false;const k=this.fernKam;k.position.copy(s).multiplyScalar(3000).add(this.fernMitte);k.up.copy(up);k.lookAt(this.fernMitte);k.updateProjectionMatrix();k.updateMatrixWorld();U.uFM.value.copy(B).multiply(k.projectionMatrix).multiply(k.matrixWorldInverse);U.uPass.value=2;const alt=U.uKam.value.clone();U.uKam.value.set(0,9e5,0);for(const s of this.sonnen)s.stufe(3);R.setRenderTarget(this.sF);R.clear();R.render(this.S,k);U.uKam.value.copy(alt)}U.uPass.value=0;U.uSchatten.value=this.sA.depthTexture;U.uFern.value=this.sF.depthTexture}
 // das Ruhende aus dem Zwischenspeicher holen, dann alles Bewegte darueber
 schattenDrauf(i,k,x,y,sz){const R=this.R,g=R.getContext(),D=this.D,da=D.visible,b=(i-1)*sz,f=this.sR;this.sA.viewport.set(x,y,sz,sz);this.sA.scissor.set(x,y,sz,sz);R.setRenderTarget(this.sA);R.state.bindFramebuffer(g.READ_FRAMEBUFFER,R.properties.get(f).__webglFramebuffer);g.blitFramebuffer(b,0,b+sz,sz,x,y,x+sz,y+sz,g.DEPTH_BUFFER_BIT,g.NEAREST);
  U.uTiefe.value=i;if(da&&this.B.children.length){const B=this.B;B.matrixWorldAutoUpdate=false;R.render(B,k);B.matrixWorldAutoUpdate=true}D.visible=false;R.render(this.S,k);D.visible=da}
 // Schatten vom naechsten Feuer (drei Seiten zu 120 Grad) und von der Fackel in der Hand (eine Seite, Blickrichtung). Je Bild nur Q.fs Seiten:
 // die Flamme flackert ohnehin, und ihr Ort (uFeuer) wandert von Bild zu Bild ein wenig, das bewegt die Schatten
 feuerSchatten(sz,alle){const F=U.uFeuer.value,c=this.C.position,R=this.R,A=U.uFA.value,k=this.feuerKam,B=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),st=T.MathUtils.smoothstep;
  const d=Math.hypot(F[0].x-c.x,F[0].y-c.y,F[0].z-c.z);A.x=F[0].w>0?1-st(d,34,46):0;A.y=F[1].w>0?.9:0;/* im hellen Sonnenschein sieht man sie nicht */{const h=1-st(U.uSonneF.value.g*Math.max(U.uSonne.value.y,0),1.1,2.2);A.x*=h;A.y*=h;A.z=A.w=0;if(Q.licht>1)for(const i of[2,3]){const q=F[i],e=Math.hypot(q.x-c.x,q.y-c.y,q.z-c.z),s=q.w>0?(1-st(e,30,42))*h:0;if(i===2)A.z=s;else A.w=s}}const L=[];if(A.x>0)L.push(0,1,2);if(A.y>0)L.push(3);if(A.z>0)L.push(4,5,6);if(A.w>0)L.push(7,8,9);if(!L.length)return;const viel=Q.licht>1,quelle=i=>i<3?0:i===3?1:i<7?2:3,seite=i=>i<3?i:(i-4)%3;
  const da_=this.feuerDa??=[0,1,2,3].map(()=>new T.Vector3(0,-1e4,0)),wo=new T.Vector3,muss=[];for(const i of viel?[0,2,3]:[0])if(alle||da_[i].distanceTo(wo.copy(F[i]))>.8){da_[i].copy(F[i]);for(const k of L)if(quelle(k)===i)muss.push(k)}if(alle&&A.y>0)muss.push(3);const neu=muss.length>0,n=neu?muss.length:Math.min(L.length,Q.fs+(viel&&L.length>4?1:0)),h=viel?sz>>2:sz>>1;
  // Reihenfolge: Seiten, deren Schatten im Bild liegen, dreimal so oft wie die uebrigen
  this.C.updateMatrixWorld();const pv=new T.Matrix4().multiplyMatrices(this.C.projectionMatrix,this.C.matrixWorldInverse),da=i=>{if(i===3)return true;const p=new T.Vector4,f=F[quelle(i)];for(const r of[1.5,4,9])for(const b of[-.8,0,.8]){const a=seite(i)*2.0943951+b;p.set(f.x+Math.sin(a)*r,f.y-.6,f.z+Math.cos(a)*r,1).applyMatrix4(pv);if(p.w>0&&Math.abs(p.x)<p.w*1.1&&Math.abs(p.y)<p.w*1.2)return true}return false},V=L.filter(da),W=L.filter(i=>!V.includes(i)),dran=()=>{const z=this.fsN=((this.fsN??0)+1)%840;return W.length&&(z%4===3||!V.length)?W[(z>>2)%W.length]:V[(z-(W.length?z>>2:0))%V.length]};this.nurNah=true;
  for(let j=0;j<n;j++){const i=neu?muss[j]:dran(),f=F[quelle(i)],fn=viel?4:2,x=sz+(i%fn)*h,y=sz+Math.floor(i/fn)*h,t=U.uZeit.value;k.near=i===3?.42:.72;k.updateProjectionMatrix();
   k.position.set(f.x,f.y,f.z);if(i!==3){k.position.x+=Math.sin(t*7.3)*.035;k.position.y+=.05+Math.sin(t*9.1+1)*.045;k.position.z+=Math.cos(t*6.1)*.035;const a=seite(i)*2.0943951;k.lookAt(k.position.x+Math.sin(a),k.position.y-.12,k.position.z+Math.cos(a))}else k.quaternion.copy(this.C.quaternion);
   k.updateMatrixWorld();U.uFS.M[i].copy(B).multiply(k.projectionMatrix).multiply(k.matrixWorldInverse);this.sA.viewport.set(x,y,h,h);this.sA.scissor.set(x,y,h,h);R.setRenderTarget(this.sA);R.clear();R.render(this.S,k)}
  this.nurNah=false}
 // Was im Blick liegt, neu auslesen: nach einer neuen Liste, einer Drehung um gut sechs Grad oder einem Schritt
 lies(){const c=this.C,w=this.wahl??={q:new T.Quaternion,p:new T.Vector3(1e9,0,0),P:new T.Matrix4,F:new T.Frustum,m:new T.Matrix4,f:new T.Vector3,s:null},s=this.wasserAn?2*U.uPegel.value:null,v=this.Vd;c.updateMatrixWorld();
  const neu=w.q.angleTo(c.quaternion)>.11||w.p.distanceToSquared(c.position)>.36||(s===null)!==(w.s===null)||!w.P.equals(c.projectionMatrix)||v&&(w.vn!==v.n||w.vg!==v.gilt);if(v){w.vn=v.n;w.vg=v.gilt}if(neu){w.q.copy(c.quaternion);w.p.copy(c.position);w.P.copy(c.projectionMatrix);w.s=s;w.F.setFromProjectionMatrix(w.m.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));c.getWorldDirection(w.f)}
  const E=w.E??=w.F.planes.slice(0,4);for(const b of this.blicke)if(neu||b.frisch)b.waehle(E,w.p,w.f,w.s,v)}
 // liegt eine Kugel im Blickfeld? Immer nach der Kamera von jetzt
 imBlick(p,r){const c=this.C,m=this.ibM??=new T.Matrix4,F=this.ibF??=new T.Frustum;if(this.ibN!==this.Sf.bild){this.ibN=this.Sf.bild;F.setFromProjectionMatrix(m.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse))}for(const e of F.planes)if(e.distanceToPoint(p)<-r)return false;return true}
 // Im Spiegelbild reicht von nahen Leuten und Tieren eine groebere Form. Liefert das Zuruecktauschen
 fuerSpiegel(L=this.figuren?.()||[]){for(const s of this.sonnen)s.stufe(3);const z=Q.name==='ultra'||Q.name==='extrem'?1:2,W=[];for(const t of L){const l=t.l;if(!(l<z)||!t.g.visible||t.welpe||!t.lod[z])continue;const m=t.lod[l][0].matrixWorld;for(const M of t.lod[l])M.visible=false;for(const M of t.lod[z]){M.visible=true;M.matrixWorld.copy(m)}W.push(t)}
  return()=>{for(const t of W){for(const M of t.lod[z])M.visible=false;for(const M of t.lod[t.l])M.visible=true}}}
 // Ist vom Wasser gerade nichts zu sehen (Baeume, Gelaende davor), braucht es kein Spiegelbild; sonst reicht jedes vierte Bild, solange das Auge am Ort bleibt und sich nicht ueber den Rand hinaus dreht
 frage(an){const g=this.R.getContext(),Z=this.fr??={q:[],an:0};if(an){if(Z.q.length<4){Z.an=g.createQuery();g.beginQuery(g.ANY_SAMPLES_PASSED,Z.an)}}else if(Z.an){g.endQuery(g.ANY_SAMPLES_PASSED);Z.q.push(Z.an);Z.an=0}}
 spiegelRuht(){const g=this.R.getContext(),Z=this.fr??={q:[],an:0},c=this.C;while(Z.q.length&&g.getQueryParameter(Z.q[0],g.QUERY_RESULT_AVAILABLE)){const q=Z.q.shift();Z.da=!!g.getQueryParameter(q,g.QUERY_RESULT);g.deleteQuery(q)}
  const war=Z.wasser===takt.n-1;Z.wasser=takt.n;if(!war)Z.da=true;const ruhig=Z.p&&Z.p.distanceTo(c.position)<.35&&Z.r.angleTo(c.quaternion)<rand(c.projectionMatrix.elements);
  /* sonst jedes vierte Bild, und zwar das, in dem nur die nahe Schattenstufe dran ist (zug 3 in schatten): so bleiben die Bilder gleich schwer */const alt=takt.n-Z.n;if(!this.lumNeu&&war&&(!Z.da||ruhig&&(alt<2||alt<5&&this.zug!==3)))return true;Z.n=takt.n;(Z.p??=new T.Vector3).copy(c.position);(Z.r??=new T.Quaternion).copy(c.quaternion);return false}
 // Beleuchtung einer waagrechten Flaeche durch den Himmel (gruen), aus den Kugelfunktionen
 himmelLicht(){const s=U.uSH.value;return Math.max(.01,(s[0].y*.282+s[1].y*.489+s[6].y*.631)*U.uHell.value)}
 // Die zehn auffaelligsten bewegten Koerper im Bild: aus der Bildstelle in ihren Kasten (I), von dort in das vorige Bild (V), dazu ihr Rechteck im Bild (R)
 bewegt(gilt){const Z=this.figZ,c=this.C,L=[],n=takt.n,o=c.position,h=.5/Math.tan(c.fov*Math.PI/360);
  for(const t of this.koerper){const g=t.g;if(!g.visible||!g.parent)continue;const m=g.matrixWorld,e=m.elements,a=t.zM?.elements,war=t.zN===n-1;
   if(gilt&&war){const d=Math.hypot(e[12]-o.x,e[13]-o.y,e[14]-o.z);if(d<140){const k=t.kasten,gr=Math.max(k[3],k[4],k[5]),w=Math.hypot(e[12]-a[12],e[13]-a[13],e[14]-a[14])+gr*(Math.abs(e[0]-a[0])+Math.abs(e[8]-a[8])+Math.abs(e[5]-a[5]));const px=w/Math.max(d,.5)*h*this.AH;if(px>.15&&w<6)L.push([Math.min(px,6)*gr/Math.max(d,.5),t])}}}
  L.sort((x,y)=>y[0]-x[0]);let i=0;const B=this.zB??=[new T.Matrix4,new T.Matrix4,new T.Matrix4,new T.Vector4,new T.Vector4,new T.Matrix4];
  for(const[,t]of L){if(i>9)break;const k=t.kasten,b=B[0].makeScale(k[3],k[4],k[5]).setPosition(k[0],k[1],k[2]),mb=B[1].multiplyMatrices(t.g.matrixWorld,b),P=B[2].multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse).multiply(mb);let x0=9,x1=-9,y0=9,y1=-9,nah=0;
   for(let j=0;j<8;j++){const p=B[3].set(j&1?1:-1,j&2?1:-1,j&4?1:-1,1).applyMatrix4(P);if(p.w<.05){nah=1;break}x0=Math.min(x0,p.x/p.w);x1=Math.max(x1,p.x/p.w);y0=Math.min(y0,p.y/p.w);y1=Math.max(y1,p.y/p.w)}
   if(nah){x0=y0=-1;x1=y1=1}else if(x0>1||x1<-1||y0>1||y1<-1)continue;Z.R[i].set((x0+x1)*.25+.5,(y0+y1)*.25+.5,(x1-x0)*.25+.004,(y1-y0)*.25+.004);
   {/* dasselbe Rechteck, um den Weg des Koerpers erweitert */const p=B[3].set(k[0],k[1],k[2],1).applyMatrix4(t.zM).applyMatrix4(this.zPV),q=(B[4]??=new T.Vector4).set(k[0],k[1],k[2],1).applyMatrix4(t.g.matrixWorld).applyMatrix4(B[5].multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)),dx=p.w>.05&&q.w>.05?Math.abs(p.x/p.w-q.x/q.w)*.5:1,dy=p.w>.05&&q.w>.05?Math.abs(p.y/p.w-q.y/q.w)*.5:1;Z.W[i].copy(Z.R[i]);Z.W[i].z+=dx*1.5;Z.W[i].w+=dy*1.5}
   Z.S[i]=t.flug?1:0;Z.I[i].copy(P).invert();Z.V[i].multiplyMatrices(this.zPV,t.zM).multiply(b);i++}
  Z.n.value=i;for(const t of this.koerper)if(t.g.visible){(t.zM??=new T.Matrix4).copy(t.g.matrixWorld);t.zN=n}}
 // q: fertiges Bild. Liefert das verwischte oder null, wenn sich nichts Nennenswertes bewegt
 verwische(q,tT,ruck){const c=this.C,p=c.position,PV=(this.bM??=[new T.Matrix4,new T.Matrix4])[takt.n&1].multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse),alt=this.bPV,da=alt&&this.bT===takt.n-1&&this.bP.distanceTo(p)<3;
  if(!ruck){this.zPV=alt;this.bewegt(!!da)}this.bPV=PV;this.bT=takt.n;(this.bP??=new T.Vector3).copy(p);if(!da)return null;
  let still=true;for(let i=0;i<16;i++)if(Math.abs(PV.elements[i]-alt.elements[i])>1e-3+Math.abs(alt.elements[i])*2e-4){still=false;break}if(still&&!this.figZ.n.value)return null;
  const m=this.mVel.uniforms,film=Q.unsch>1;m.tT.value=tT;m.zurueck.value.multiplyMatrices(alt,c.matrixWorld).multiply(c.projectionMatrixInverse);m.nah.value=c.near;m.fern.value=c.far;m.zeit.value=Math.min(1,(film?.0125:.0065)/Math.max(this.dt||.0167,.004));m.kam.value=film?.85:.5;m.gr.value.set(this.W,this.H);this.voll(this.mVel,this.bv);
  const n=this.mMax.uniforms;n.t.value=this.bv.texture;n.nb.value=0;this.voll(this.mMax,this.bm);n.t.value=this.bm.texture;n.nb.value=1;this.voll(this.mMax,this.bn);
  const b=this.mBew.uniforms;b.t.value=q.texture;b.tV.value=this.bv.texture;b.tN.value=this.bn.texture;b.gr.value.set(this.AW,this.AH);b.nS.value=film?16:10;this.voll(this.mBew,this.bw);return this.bw}
 bildRechnen(ziel=null){takt.n++;U.uHaut.value.set(Q.haut?1:0,Q.haut>1?1:0);U.uV23.value.set(Q.boeen?1:0,Q.bergsch?1:0,Q.erdrand&&!this.innen?1:0,0);U.uGlanz.value.set(Q.glanz?1:0,Q.glanz>1?1:0,Q.glanz?1:0,Q.glanz>1?1:0);const R=this.R,c=this.C,L=this.look;R.info.reset();U.uKam.value.copy(c.position);c.updateMatrixWorld();this.S.updateMatrixWorld();const hart=this.lumNeu===true;
  for(const f of this.vorBild)f();this.Vd?.schritt(c.position);if(!this.innen)this.lies();if(this.innen){U.uSchatten.value=U.uFern.value=this.leer.depthTexture;this.fernNeu=this.warInnen=true;U.uFA.value.set(0,0,0,0)}else this.schatten();this.Son?.schritt();this.Dk?.schritt();this.spiegelBild?.();
  // Kamera um einen Bruchteil eines Bildpunkts versetzen; alles davor (Auswahl, Spiegelbild) sieht sie noch gerade
  const zE=c.projectionMatrix.elements,z8=zE[8],z9=zE[9],ruck=Q.zeit?RUCK[takt.n%16]:null;let zPV=null,vd=null,ws=null;this.geradeP=(this.gP??=new T.Matrix4).copy(c.projectionMatrix);if(ruck){U.uBildNr.value=takt.n%64;zPV=(this.zM??=[new T.Matrix4,new T.Matrix4])[takt.n&1].multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);zE[8]-=2*ruck[0]/this.W;zE[9]-=2*ruck[1]/this.H;c.projectionMatrixInverse.copy(c.projectionMatrix).invert()}
  this.Sf.schritt();R.setRenderTarget(this.rt);R.setClearColor(0,1);R.clear();VD.v=this.Vd?.gilt?this.Vd:OFFEN;try{R.render(this.S,c)}finally{VD.v=null;for(const M of this.Sf.M)M.visible=false}
  this.nachOpak?.(this.rt,this.rt3);let q=this.wasserAn?this.rt3:this.rt;const tT=this.rt.depthTexture;q=this.ht.rechne(q,tT);if(this.tw&&this.weicheTeilchen)q=this.weicheTeilchen(q,tT,this.tw);const px2=new T.Vector2(2/this.W,2/this.H);
  const amb=Math.max(this.innen?.12:.05,this.himmelLicht()*1.4);
  if((Q.ao||Q.gi)&&!this.unter){this.um.beginn(takt.n,hart);const sf=U.uSonneF.value,sy=T.MathUtils.smoothstep(U.uSonne.value.y,.02,.12);
   if(Q.ao)vd=this.um.verdeckt(tT,Q.kon&&!this.innen?.85*sy*sf.g/(sf.g+1.2*this.himmelLicht()):0);if(Q.gi)ws=this.um.schein(tT,q,this.innen?.9:Math.max(1.8,sf.r*.5),amb)}
  const son=this.Son?.an&&this.l1;if(son){this.Son.bild(tT,this.l1);const n=this.mUn.uniforms;n.ao.value=0;n.t.value=this.l1.texture;n.d.value.set(px2.x,0);this.voll(this.mUn,this.l2);n.t.value=this.l2.texture;n.d.value.set(0,px2.y);this.voll(this.mUn,this.l1)}
  const du=Q.dunst&&this.Du&&!this.unter?this.Du.rechne(c,this.mStr.uniforms.dicht.value,this.innen):null;
  if(!du){const m=this.mStr.uniforms;m.tT.value=tT;m.iPV.value.multiplyMatrices(c.matrixWorld,c.projectionMatrixInverse);m.kp.value.copy(c.position);m.nS.value=Q.strahl;if(this.unter||this.innen){R.setRenderTarget(this.s1);R.setClearColor(0,1);R.clear()}else this.voll(this.mStr,this.s1);const n=this.mUn.uniforms;n.ao.value=0;for(const[s,z,x,y]of[[this.s1,this.s2,1,0],[this.s2,this.s1,0,1],[this.s1,this.s2,2,0],[this.s2,this.s1,0,2]]){n.t.value=s.texture;n.d.value.set(px2.x*x,px2.y*y);this.voll(this.mUn,z)}}
  const spi=Q.ssr&&!this.unter;if(spi){const m=this.mSpi.uniforms;m.tT.value=tT;m.tF.value=q.texture;m.iP.value.copy(c.projectionMatrixInverse);m.mP.value.copy(c.projectionMatrix);m.iV.value.copy(c.matrixWorld);m.px.value.set(1/this.W,1/this.H);m.nah.value=c.near;m.fern.value=c.far;m.himmel.value=this.innen?0:1;m.gr.value=this.innen?.35:40;/* die Fackel in der eigenen Hand soll drinnen nicht glitzern */m.nS.value=Q.ssr>1?44:24;this.voll(this.mSpi,this.p1);const n=this.mUn.uniforms;n.ao.value=0;n.t.value=this.p1.texture;n.d.value.set(px2.x*.6,0);this.voll(this.mUn,this.p2);n.t.value=this.p2.texture;n.d.value.set(0,px2.y*.6);this.voll(this.mUn,this.p1)}
  {const m=this.mMix.uniforms;m.du.value=du?1:0;m.tDu.value=du;m.iP.value.copy(c.projectionMatrixInverse);m.son.value=son?1:0;m.tL.value=this.l1?.texture??null;m.spi.value=spi?1:0;m.tP.value=this.p1?.texture??null;m.tF.value=q.texture;m.tA.value=vd?.texture??null;m.tS.value=this.s1.texture;m.tT.value=tT;m.ao.value=this.unter||!vd?0:1;m.gi.value=ws?1:0;m.tG.value=ws?.texture??null;m.amb.value=amb;this.voll(this.mMix,this.rt2);q=this.rt2}
  if(this.tw&&this.We)q=this.We.male(q,tT,this.tw);
  if(ruck){const m=this.mZeit.uniforms,p=c.position;m.tF.value=q.texture;m.tT.value=tT;m.tV.value=this.z1.texture;m.tL.value=this.lum[0].texture;m.gr.value.set(this.W,this.H);m.ag.value.set(this.AW,this.AH);m.ruck.value.set(...ruck);m.neu.value=!this.zP||this.lumNeu===true||this.zP.distanceTo(p)>4||this.zT!==takt.n-1?1:0;if(!m.neu.value)m.zurueck.value.multiplyMatrices(this.zPV,c.matrixWorld).multiply(c.projectionMatrixInverse);
   this.bewegt(!m.neu.value);m.hell.value=L.belicht;m.anp.value=L.anpass;m.mn.value=L.min;m.mx.value=L.max;m.nah.value=c.near;m.fern.value=c.far;m.tD.value=this.zD.texture;m.tA.value=this.rt.texture;this.voll(this.mZeit,this.z2);{const m=this.mTief.uniforms;m.tT.value=tT;m.nah.value=c.near;m.fern.value=c.far;this.voll(this.mTief,this.zD)}[this.z1,this.z2]=[this.z2,this.z1];q=this.z1;this.zPV=zPV;(this.zP??=new T.Vector3).copy(p);this.zT=takt.n;zE[8]=z8;zE[9]=z9;c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
   // Regen, Funken, Flocken, Blaetter: zu schnell und zu fein zum Verrechnen, sie kaemen fast unsichtbar heraus. Darum erst jetzt, in voller Groesse (z2 ist bis zum naechsten Bild frei)
   const F=(this.flink||[]).filter(f=>f.an());if(F.length){const w=this.fW??={tTiefe:{value:null},uGr:{value:new T.Vector2}};w.tTiefe.value=tT;w.uGr.value.set(this.AW,this.AH);const k=this.mKopie.uniforms;k.t.value=q.texture;k.k.value=1;this.voll(this.mKopie,this.z2);for(const f of F)f.mal(this.z2,w);q=this.z2}}
  if(Q.unsch&&!this.unter)q=this.verwische(q,tT,ruck)||q;
  const zi=L.blende>.001||!Q.tiefe||this.unter?0:(Q.tiefe>1?.03+.20*(this.zielt||0):.11*(this.zielt||0));
  if(L.blende>.001||zi>.004){const m=this.mDof.uniforms;m.selbst.value=zi?1:0;if(zi)m.tK.value=this.um.fokus(tT,this.zi?this.dt||.016:-1);this.zi=zi;m.t.value=q.texture;m.tT.value=tT;m.fok.value=L.fokus;m.bl.value=zi||L.blende;m.nah.value=c.near;m.fern.value=c.far;m.px.value.set(1/this.H*this.H/this.W,1/this.H).multiplyScalar(this.H/1080);{const z=ruck?this.z3:this.rt3;this.voll(this.mDof,z);q=z}}
  let s=q,sx=this.AW,sy=this.AH;this.bl.forEach((b,i)=>{const m=this.mAb.uniforms;m.t.value=s.texture;m.px.value.set(1/sx,1/sy);m.erst.value=i?0:1;this.voll(this.mAb,b);s=b;sx=b.width;sy=b.height});
  /* vor dem Aufaddieren: bl[1] ist jetzt noch das reine Bild in einem Viertel der Groesse */const oe=Q.oertlich&&!this.unter?Q.oertlich*(this.innen?.45:1):0,tO=oe?this.Be.rechne(this.bl[1],L):null;
  const lumNeu=this.lumNeu;this.lumNeu=false;  this.um.auge(this.bl[4],lumNeu?-1:this.dt||.016);
  for(let i=5;i>0;i--){const m=this.mAuf.uniforms;m.t.value=this.bl[i].texture;m.px.value.set(1/this.bl[i].width,1/this.bl[i].height);this.voll(this.mAuf,this.bl[i-1])}
  {const m=this.mEnd.uniforms;m.t.value=q.texture;m.tB.value=this.bl[0].texture;m.tL.value=this.lum[0].texture;m.px.value.set(1/this.AW,1/this.AH);for(const k in L)if(m[k]&&typeof L[k]==='number')m[k].value=L[k];if(ruck)m.schaerfe.value+=ZEITSCHARF[Q.zeit];m.mn.value=L.min;m.mx.value=L.max;m.warm.value.fromArray(L.warm);m.farbt.value.fromArray(L.farbt);m.bloom.value*=Q.schein;m.vign.value*=Q.dunkel;m.korn.value*=Q.korn;m.saat.value=(this.saat=(this.saat||0)+1)%977;this.heiss?.(m,tT);m.tO.value=tO;m.oert.value=tO?oe:0;linse(this,m,Q.objektiv);m.uP3.value=this.p3?1:0;
   const S=this.schluss,z=S.ziel,k=m.korn.value;if(z){m.korn.value=0;if(Q.cas>0)m.schaerfe.value=0}this.voll(this.mEnd,z??ziel);if(z)S.male(k*(1-L.schwarz),ziel)}}
}
