// Laute zu Wasser, Boden und Pflanzen (V20): Regen auf Zelthaut und auf stillem Wasser, Tauwasser, abrutschender Schnee, Schritte in tiefem Schnee und hohem Gras,
// rutschendes Geroell am Hang. Alles echte Aufnahmen; fehlt eine, bleibt es still. Nur fuers Ohr, eigener Zufall
import {T,U} from './kern.js';import {WEIT,drinnen} from './modus.js';import {HAUTDACH} from './lager.js';
const sm=T.MathUtils.smoothstep,V=T.Vector3;let z_=640211;const r=()=>((z_=Math.imul(z_,1664525)+1013904223>>>0)/4294967296);
// dieselbe Rauschkarte wie im Gras-Schattierer (welt.js), Kanal 0 bis 3
const ra=(x,z,k)=>{const b=U.uRausch.value?.image,n=b?.width;if(!n)return .5;return b.data[((((Math.floor(z*n)%n)+n)%n)*n+((Math.floor(x*n)%n)+n)%n)*4+k]/255};
export class Naturlaute{
 constructor(S){this.S=S;this.K=S.K;this.t=0;this.zeit=0;this.pause={};this.such=0;this.zelt=null;this.see=0;this.N=new V;
  /* vor den anderen fragen: Asche und nasse Schritte steigen bei Schnee sofort aus */const alt=S.ton.dazu;S.ton.dazu=(g,v)=>this.tritt(g,v)||!!alt?.(g,v)}
 ruf(n,v,p,pause,rate=1){if(!this.S.ton.hat?.(n)||this.zeit<(this.pause[n]||0))return false;this.pause[n]=this.zeit+pause*(.7+.6*r());this.S.ton.spiel(n,v,p,rate);return true}
 // so hoch steht hier das Gras: 0 kurz oder keins, 1 mannshoch. Gleiche Flecken wie im Bild
 gras(x,z){const W=this.S.W,frei=(1-sm(W.maske(x,z,1),.1,.4))*(1-sm(W.maske(x,z,2),.3,.7))*(1-.9*sm(W.maske(x,z,0),.3,.6));if(frei<.05||W.verbrannt?.(x,z))return 0;
  const a=ra(x*.0071,z*.0071,0),b=ra(x*.043,z*.043,1),d=ra(x*.043,z*.043,0);return frei*sm(a*.55+b*.5,.42,.68)*(.4+.6*sm(d,.25,.5))}
 // Dicke der Schneedecke in Metern, wie schneeDick in kern.js
 tief(){return .12*sm(U.uSchnee.value,.22,.92)*(1-.45*U.uTau.value)}
 tritt(g,v){const S=this.S,p=S.J.p,ton=S.ton;if(drinnen(p))return false;
  if(g==='schnee'){if(this.tief()<.065||S.W.kueste?.(p.x,p.z)?.hoch>.5||!ton.hat('schritt_tiefschnee'))return false;ton.spiel('schritt_tiefschnee',.8*v);return true}
  if(g==='kies'||g==='fels'){this.geroell(v);return false}
  if(g==='gras'&&U.uSchnee.value<.3&&ton.hat('schritt_hochgras')){const k=this.gras(p.x,p.z);if(k<.3)return false;ton.spiel('schritt_hochgras',.62*v*(.45+.55*k));return k>.6&&U.uNass.value<.5}
  return false}
 // am Hang kommen lose Steine mit, bergab oefter
 geroell(v){const{S}=this,J=S.J,n=S.W.normale(J.p.x,J.p.z,this.N),steil=1-n.y;if(steil<.04)return;const ab=(J.v?.x||0)*n.x+(J.v?.z||0)*n.z>.2?1:.3;if(r()<.4*ab*Math.min(1,.4+v)*sm(steil,.04,.18))this.ruf('geroell_rutscht',.3+.35*v,new V(J.p.x+n.x,J.p.y,J.p.z+n.z),5,.94+r()*.12)}
 // steht das Zelt noch? Lager ziehen um und verfallen, darum einmal von oben nachsehen
 steht(q){const{S}=this,y=S.W.hoehe(q.x,q.z),s=this.rc??=new T.Raycaster,L=[];s.ray.origin.set(q.x-Math.cos(q.tuer)*q.r*.45,y+q.ho+2,q.z-Math.sin(q.tuer)*q.r*.45);s.ray.direction.set(0,-1,0);s.far=q.ho+1.2;let ja=false;
  const geh=o=>{if(ja||!o.visible)return;if(o.isMesh&&!o.isSkinnedMesh&&!o.isInstancedMesh&&o.material?.name==='werk0'&&o.name!=='schneehaut')o.raycast(s,L);if(L.length){ja=true;return}for(const k of o.children)geh(k)};geh(S.K.S);return ja}
 suche(c){let nah=null,d=18;for(const q of HAUTDACH.values()){const e=Math.hypot(q.x-c.x,q.z-c.z);if(e<d){d=e;nah=q}}
  if(nah){if(this.zeit>=(nah.bis||0)){nah.bis=this.zeit+8;nah.da=this.steht(nah)}if(!nah.da)nah=null}this.zelt=nah}
 schritt(dt){this.zeit+=dt;if((this.t-=dt)>0)return;this.t=.25;const S=this.S,W=S.W,K=this.K,ton=S.ton,c=K.C.position,frei=!K.innen&&!K.unter&&!drinnen(c);if(!ton?.dauer)return;
  const reg=frei?U.uRegen.value:0,sn=frei?U.uSchnee.value:0,tau=U.uTau.value;if((this.such-=.25)<=0){this.such=1;if(reg>.03||sn>.03)this.suche(c);else this.zelt=null;
   /* stilles Wasser in der Naehe; auf dem Meer nimmt der Regen dieselbe Aufnahme, leiser */this.see=0;if(reg>.03){if(WEIT&&W.meer(c.x,c.z)>-6)this.see=.6;else{const se=S.uferArt?.(c)?.[0]||0;if(se>.05)this.see=se*(1-sm(S.wasserAb(c),3,26))}}}
  const z=this.zelt,d=z?Math.hypot(z.x-c.x,z.z-c.z):99,drin=z&&d<z.r*.85;if(z)this.ort=(this.ort||new V).set(z.x,W.hoehe(z.x,z.z)+z.ho*.55,z.z);
  const rz=z?sm(reg,.03,.5)*(1-sm(d,z.r+2,z.r+13)):0,rs=sm(reg,.03,.5)*this.see;ton.dauer('regen_zelt',.95*rz,this.ort||null,.8);ton.dauer('regen_see',.8*rs,null,1.4);
  /* der gewoehnliche Regen macht dafuer Platz, sonst gehen beide darin unter */const f=Math.round((1-Math.max(drin?.6:.3*rz,.45*rs))*20)/20;if(f!==(ton.regenF??1)){ton.regenF=f;if(ton.u)ton.umgebung(ton.u)}
  // Wald am Tag: irgendwo trommelt ein Specht; nachts ruft der Uhu. Am See quaken im Fruehling und Sommer abends die Froesche (V22)
  const gr=(1-(W.wuestig||0))*(1-(W.tropisch||0)),st=S.Uhr?.stunde??12;if(frei&&gr>.6&&reg<.3&&r()<.03){const a=r()*6.283,q=28+r()*60,x=c.x+Math.cos(a)*q,y=c.z+Math.sin(a)*q;
   if(W.maske(x,y,0)>.45&&(!WEIT||W.meer(x,y)<-60)){const p=new V(x,W.hoehe(x,y)+9,y);if(S.nacht)this.ruf('eule',.85,p,50,.95+r()*.1);else if(st>6&&st<18)this.ruf('specht',.75,p,42,.95+r()*.1)}}
  const ab=(st>18?sm(st,18.5,20.5):1-sm(st,1.5,4)),warm=S.winter||U.uSchnee.value>.08||U.uJz.value>.45||st>4&&st<18.4?0:1;let fr=0;if(frei&&gr>.6&&warm){const se=S.uferArt?.(c)?.[0]||0;if(se>.05)fr=se*(1-sm(S.wasserAb(c),4,40))}ton.dauer('froesche',Math.round(.62*fr*ab*20)/20,null,3);
  // es taut: von Zelten und Zweigen tropft es
  let baum=null;if(sn>.03&&tau>.2)W.stamm(c.x,c.z,12,(x,y)=>{const e=Math.hypot(x-c.x,y-c.z);if(!baum||e<baum.e)baum={x,z:y,e}});const nah=Math.max(z?1-sm(d,z.r+1,z.r+10):0,baum?.85*(1-sm(baum.e,2,11)):0);
  ton.dauer('tauwasser',(.15+.55*nah)*sm(tau,.25,.9)*sm(sn,.03,.25)*(S.nacht?.4:1),null,1.8);
  // schwerer Schnee rutscht ab: beim Tauen oder wenn der Wind ruettelt
  if(sn>.35&&r()<.004+.010*sm(tau,.2,.8)+.006*sm(U.uWind.value.z,1,2)){const q=z&&(!baum||r()<.6)?{x:z.x,z:z.z,r:z.r*.9,h:z.ho*.45}:baum?{x:baum.x,z:baum.z,r:1.3,h:3.2}:null;if(q){const a=Math.atan2(c.z-q.z,c.x-q.x)+(r()-.5)*2.2,x=q.x+Math.cos(a)*q.r,y=q.z+Math.sin(a)*q.r,b=W.hoehe(x,y);
    if(this.ruf('schnee_rutscht',.75,new V(x,b+q.h*.5,y),16,.94+r()*.12))for(let i=0;i<4;i++)S.P?.schnee?.(x+(r()-.5)*.5,b+q.h*(1-i/3)+.1,y+(r()-.5)*.5,.5)}}}
}
