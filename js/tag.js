// Tageslauf: Uhr, wandernde Sonne und Mond, weich ueberblendete Himmel, Wetter
import {T,U,material} from './kern.js';import {ZEITEN,HIMMEL_Q} from './himmel.js';import {lagen} from './welt.js';
const kl=T.MathUtils.clamp,gl=T.MathUtils.smoothstep,mi=(a,b,t)=>a+(b-a)*t,mv=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
export const STUNDE=70;// echte Sekunden je Spielstunde
export const AUF=5.9,UNTER=19.6;
// Stunde -> Himmel; N: an Nebeltagen ueber den dunstigen Morgen
const LAUF=[[0,'nacht'],[4.6,'nacht'],[5.7,'daemmerung'],[6.8,'daemmerung'],[9.6,'mittag'],[16.3,'mittag'],[18.3,'abend'],[19.2,'abend'],[20.1,'spaet'],[21.3,'nacht'],[24,'nacht']];
const LAUF_N=[[0,'nacht'],[4.6,'nacht'],[5.7,'daemmerung'],[6.5,'daemmerung'],[7.6,'morgen'],[9.0,'morgen'],[11.2,'mittag'],[16.3,'mittag'],[18.3,'abend'],[19.2,'abend'],[20.1,'spaet'],[21.3,'nacht'],[24,'nacht']];
const Z={...ZEITEN,spaet:{...ZEITEN.daemmerung,hell:.30,nebel:[.0016,.015,.00006,.8],nf:[1,.98,1.0],look:{...ZEITEN.daemmerung.look,belicht:.92,min:.10}}};
// Sonnenfarbe nach Hoehe ueber dem Horizont
const FARBE=[[-.5,0,0,0],[1.2,1.9,.62,.18],[4,6.2,2.7,1.0],[7,9.5,4.9,2.0],[12,10.5,6.9,4.0],[20,12,9.4,6.9],[32,13.1,11.5,9.4],[47,13.5,12.4,10.6]];
const farbe=el=>{for(let i=1;i<FARBE.length;i++)if(el<FARBE[i][0]){const a=FARBE[i-1],b=FARBE[i],t=kl((el-a[0])/(b[0]-a[0]),0,1);return[1,2,3].map(k=>mi(a[k],b[k],t))}return FARBE.at(-1).slice(1)};
// Wetter: bedeckt, Regen, Nebel, Schneefall
const ART={klar:[0,0,0,0],wolkig:[.52,0,.08,0],regen:[.94,1,.30,0],nebel:[.34,0,1,0],schnee:[.90,0,.42,1]};
const wuerfel=n=>{let q=Math.imul(n+77,2654435761)>>>0;q^=q>>>15;q=Math.imul(q,2246822519)>>>0;q^=q>>>13;return(q>>>0)/4294967296};
// alle sechs Stunden kann das Wetter umschlagen; ganz aus Tag und Stunde berechnet, damit ein Spielstand dasselbe Wetter behaelt
export function wetterArt(n){if(n<4)return'klar';const r=wuerfel(n),t=n%4;if(wuerfel(Math.floor(n/2)+9000)<.055)return'schnee';if(t===1&&r<.24||t===0&&r<.12)return'nebel';return r<.50?'klar':r<.76?'wolkig':'regen'}
const LK=['belicht','saett','kontrast','min','max'];
// Regenschleier: vier Zylinder um das Auge mit fallenden Streifen
function schleier(K){const p=[],e=[],ix=[];const n=28;[1.5,3.2,6.5,13].forEach((r,l)=>{const o=p.length/3;for(let i=0;i<=n;i++)for(const y of[-1,1]){const a=i/n*6.2831853;p.push(Math.cos(a)*r,y*(2.5+r*1.1),Math.sin(a)*r);e.push(i/n,l)}for(let i=0;i<n;i++){const a=o+i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}});const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('e',new T.Float32BufferAttribute(e,2));g.setIndex(ix);
 const m=material({name:'regen',transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{uMenge:{value:0}},v:`attribute vec2 e;varying vec2 q;varying float vR,vH;varying vec3 vP;void main(){float R=length(position.xz);vec3 w=cameraPosition+position;vP=w;vR=R;vH=position.y/(2.5+R*1.1);vec2 t=normalize(vec2(-position.z,position.x));q=vec2(e.x*6.2831853*R,w.y);q.x+=dot(uWind.xy,t)*uWind.z*.24*position.y;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  f:`varying vec2 q;varying float vR,vH;varying vec3 vP;uniform float uMenge;void main(){if(uPass>.5)discard;float cw=.045+vR*.011;float px=length(vec2(dFdx(q.x),dFdy(q.x)));float a=0.;for(int k=0;k<2;k++){float x=q.x/cw+float(k)*.5+vR*3.7;float id=floor(x);vec2 h=hash2(vec2(id,float(k)*17.+floor(vR*7.)));float L=1.1+vR*.16;float y=(q.y+uZeit*(8.2+2.2*h.y))/L+h.x*61.;float j=floor(y),f=fract(y);vec2 h2=hash2(vec2(id*1.7+3.,j));if(h2.x>uMenge*.62)continue;float len=.13+.10*h2.y;float s=smoothstep(0.,.05,f)*smoothstep(len+.05,len,f);float br=.0011+.0009*h.x;float d=abs(fract(x)-.5-(h.x-.5)*.6)*cw;s*=smoothstep(max(br,px)*1.3,0.,d)*min(1.,br*2.2/px);a+=s;}
   a*=smoothstep(1.,.55,abs(vH))*.55*min(1.,uMenge*1.5);if(a<.004)discard;vec3 V=normalize(cameraPosition-vP);vec3 c=(umgebung(vec3(0.,1.,0.))*1.25+uSonneF*(.2+2.*pow(sat(dot(-V,uSonne)),6.)))/PI+feuer(vP,V,vec3(1.))*.22;gl_FragColor=vec4(nebel(c,vP),a);}`});
 const M=lagen(new T.Mesh(g,m),0);M.frustumCulled=false;M.renderOrder=951;M.visible=false;M.menge=m.uniforms.uMenge;K.S.add(M);return M}
export class Uhr{
 constructor(S){this.S=S;const K=this.K=S.K;this.R=schleier(K);this.an=false;this.tag=1;this.stunde=8;this.schnee=0;this.nass=0;this.w=[0,0,0,0];this.zug=new T.Vector2;this.laeuft=1;this.tempo=1;
  this.rt=new T.WebGLRenderTarget(512,144,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,wrapS:T.RepeatWrapping,wrapT:T.ClampToEdgeWrapping});
  const n=S.H.uni;this.mat=K.fsq(`uniform sampler2D uTA,uTB,uRausch;uniform vec4 uA,uB,uGrau;uniform vec2 uZug;${HIMMEL_Q}void main(){vec2 a=himmelUV(u,uA);vec3 c=textureLod(uTA,vec2(a.x,min(a.y,.985)),0.).rgb*uA.y;if(uB.y>0.){a=himmelUV(u,uB);c+=textureLod(uTB,vec2(a.x,min(a.y,.985)),0.).rgb*uB.y;}float th=u.y*.56*3.14159265,p=(u.x-.5)*6.2831853;vec3 e=vec3(-sin(p)*sin(th),max(cos(th),.002),-cos(p)*sin(th));gl_FragColor=vec4(decke(c,e,uGrau,uRausch,uZug),1.);}`,{uTA:n.uTA,uTB:n.uTB,uA:n.uA,uB:n.uB,uGrau:n.uGrau,uZug:n.uZug,uRausch:U.uRausch});
  K.vorBild.push(()=>{const m=this.R.menge;m.value=this.an?this.w[1]:0;this.R.visible=m.value>.03&&!K.unter&&!K.innen;if(this.an&&this.backe){this.backe=0;K.voll(this.mat,this.rt)}})}
 get zeit(){return this.tag*24+this.stunde}
 // hart setzen (Laden, Schlafen, Szenenwechsel)
 setze(o={}){Object.assign(this,o);this.an=true;this.sEl=null;this.wetterLage();if(o.schnee===undefined&&this.w[3]<.1&&!o.halt)this.schnee=0;if(o.nass===undefined)this.nass=this.w[1]*.8;this.rechne(1);this.K.lumNeu=true;this.K.fernNeu=true}
 aus(){this.an=false}
 // Stunden vergehen lassen (Schlaf); gibt die vergangenen Stunden zurueck
 vor(h){this.stunde+=h;while(this.stunde>=24){this.stunde-=24;this.tag++;this.beiTag?.(this.tag)}for(let i=0;i<h*4;i++)this.belag(.25);this.setze({halt:1,schnee:this.schnee,nass:this.nass});return h}
 wetterLage(){if(this.fest){this.w=[...ART[this.fest]];return}const x=(this.zeit-24)/6,n=Math.floor(x),t=x-n;const a=ART[wetterArt(n)],b=ART[wetterArt(n+1)];this.w=mv(a,b,gl(t,.84,1));this.name=this.w[3]>.4?'schnee':this.w[1]>.35?'regen':this.w[2]>.5?'nebel':this.w[0]>.3?'wolkig':'klar'}
 belag(h){const w=this.w;this.schnee=kl(this.schnee+(w[3]>.3?h*.30*w[3]:-h*.16),0,.92);this.nass=kl(this.nass+(w[1]>.15?h*1.5*w[1]:-h*.45),0,1)}
 schritt(dt){this.vergangen=0;if(!this.an)return;const h=this.vergangen=dt/STUNDE*this.laeuft*this.tempo;this.stunde+=h;if(this.stunde>=24){this.stunde-=24;this.tag++;this.beiTag?.(this.tag)}this.wetterLage();this.belag(h);this.zug.x+=dt*.00042*(1+this.w[1]);this.zug.y+=dt*.00026;this.rechne(0)}
 rechne(hart){const{S,K}=this,H=S.H,n=H.uni,h=this.stunde,[bed,reg,neb,sch]=this.w;
  // zwei benachbarte Himmel
  const L=wetterArt(Math.floor((this.tag*24-24)/6)+1)==='nebel'?LAUF_N:LAUF;let i=1;while(i<L.length-1&&h>=L[i][0])i++;const a=Z[L[i-1][1]],b=Z[L[i][1]],t0=(h-L[i-1][0])/(L[i][0]-L[i-1][0]),t=a===b?0:gl(t0,0,1);
  // Gestirn: tags die Sonne, nachts der Mond; beim Wechsel ist das Licht aus
  const tags=h>AUF-.15&&h<UNTER+.3;let el,az,son,nacht=0;
  if(tags){const s=(h-AUF)/(UNTER-AUF);el=47*Math.sin(Math.PI*s);az=78+204*s;son=farbe(el)}
  else{const s=((h<12?h+24:h)-19.9)/9.75;el=7+31*Math.sin(Math.PI*kl(s,0,1));az=100+155*s;const k=h>12?gl(h,20.1,21.4):1-gl(h,4.3,5.5);nacht=Math.max(.001,k);son=[.20*k,.25*k,.36*k]}
  // in kleinen Schritten, damit Schatten nicht flimmern
  const eq=Math.max(tags?.6:4,el);if(hart||this.sEl==null||Math.abs(eq-this.sEl)>.16||Math.abs(az-this.sAz)>.22||tags!==this.sT){this.sEl=eq;this.sAz=az;this.sT=tags;const A=az*Math.PI/180,E=eq*Math.PI/180;U.uSonne.value.set(Math.sin(A)*Math.cos(E),Math.sin(E),-Math.cos(A)*Math.cos(E)).normalize();const j=performance.now();if(hart||j-(this.fT||0)>1700){this.fT=j;K.fernNeu=true}}
  const sf=(1-bed)**1.6*(1-.55*neb*(1-bed));son=son.map(x=>x*sf);U.uSonneF.value.setRGB(...son);
  // Himmelshelligkeit logarithmisch ueberblenden, sonst kippt die Daemmerung ploetzlich
  const inf=z=>z._i??=Object.entries(H.info).find(([k])=>k.startsWith(z.h))[1],ia=inf(a),ib=inf(b),lum=v=>v[0]*.25+v[1]*.6+v[2]*.15;const la=lum(ia.mittel)*a.hell,lb=lum(ib.mittel)*b.hell,l=Math.exp(mi(Math.log(la),Math.log(lb),t)),k=l/((1-t)*la+t*lb),ha=a.hell*(1-t)*k,hb=b.hell*t*k;
  const d=U.uSonne.value,dr=Math.atan2(-d.x,-d.z)/(2*Math.PI)+.5;const px=(z,q)=>{const e0=90-q.sonneV*180;return z.h.includes('misty')||z.nacht?1:kl(Math.log(Math.max(e0,3)/90)/Math.log(kl(this.sEl,3,80)/90),.55,1.4)};
  const da=dr-ia.sonneU,db=dr-ib.sonneU;n.uTA.value=H.tief[a.h];n.uFein.value=H.fein[a.h];n.uTB.value=H.tief[b.h];n.uFeinB.value=H.fein[b.h];n.uA.value.set(da,ha,px(a,ia),0);n.uB.value.set(db,t>.001?hb:0,px(b,ib),0);
  // Bedeckung: helles Grau aus der Helligkeit des freien Himmels
  const g=l*mi(1.15,.80,reg)*(1+.9*Math.max(0,this.sEl)/47*(tags?1:0));const gf=[.93*g,g,1.09*g];n.uGrau.value.set(...gf,bed);n.uZug.value.copy(this.zug);n.uNacht.value=nacht;n.uSchein.value=1;
  U.uHimmelT.value=this.rt.texture;U.uDreh.value=0;U.uHell.value=1;this.backe=1;
  // Umgebungslicht: beide Koeffizientensaetze gedreht, gewichtet, dazu der gleichmaessig graue Himmel
  const o=this.sh??=Array.from({length:9},()=>[0,0,0]);for(const v of o)v[0]=v[1]=v[2]=0;const frei=1-Math.min(1,bed*1.1);for(const[q,dd,w]of[[ia,da,ha],[ib,db,hb]]){if(w<=0)continue;const c=Math.cos(dd*2*Math.PI),s=Math.sin(dd*2*Math.PI),c2=c*c-s*s,s2=2*s*c,Y=q.sh,W=w*frei;for(let j=0;j<3;j++){o[0][j]+=Y[0][j]*W;o[1][j]+=Y[1][j]*W;o[2][j]+=(Y[2][j]*c+Y[3][j]*s)*W;o[3][j]+=(Y[3][j]*c-Y[2][j]*s)*W;o[4][j]+=(Y[4][j]*c-Y[5][j]*s)*W;o[5][j]+=(Y[5][j]*c+Y[4][j]*s)*W;o[6][j]+=Y[6][j]*W;o[7][j]+=(Y[7][j]*c2+Y[8][j]*s2)*W;o[8][j]+=(Y[8][j]*c2-Y[7][j]*s2)*W}}for(let j=0;j<3;j++){o[0][j]+=gf[j]*Math.PI*.78/.282095*(1-frei);o[1][j]+=gf[j]*Math.PI*.24/.488603*(1-frei);}o[0][1]=Math.max(o[0][1],Math.min(o[0][0],o[0][2])*.97);o.forEach((v,j)=>U.uSH.value[j].fromArray(v));
  const mit=[0,1,2].map(j=>(ia.mittel[j]*ha+ib.mittel[j]*hb)*frei+gf[j]*(1-frei)),sn=this.schnee,sy=Math.max(d.y,0);U.uBoden.value.setRGB(...[0,1,2].map(j=>[.17,.145,.09][j]*(1+gl(sn,.1,.7)*3.4)*(1-.3*this.nass)*(mit[j]*Math.PI+son[j]*sy*.55)));
  // Dunst, Wolkenschatten, Schnee, Naesse
  const nb=mv(a.nebel,b.nebel,t),dn=Math.max(neb*(tags?1:.6),reg*.42,sch*.5);U.uNebel.value.set(mi(nb[0],.0085,dn),mi(nb[1],.012,dn),mi(nb[2],.00030,dn),nb[3]*(1-.7*bed));U.uNebelF.value.setRGB(...mv(mv(a.nf,b.nf,t),[1,1,1],bed));U.uWolken.value=mi(mi(a.wolken,b.wolken,t),0,bed)*(1-bed)+.5*bed*(1-bed);U.uSchnee.value=sn;U.uNass.value=this.nass;K.mStr.uniforms.dicht.value=mi(mi(a.strahl,b.strahl,t),.0045,neb*.6)*(1-.85*bed);
  const wind=mi(a.wind,b.wind,t)*(1+.7*reg+.5*sch-.4*neb),lo=K.look,A=a.look,B=b.look,df={belicht:1,saett:1.08,kontrast:1.06,min:.1,max:4};for(const x of LK)lo[x]=mi(A[x]??df[x],B[x]??df[x],t);lo.warm=mv(mv(A.warm,B.warm,t),[1,1,1],bed*.6);lo.saett*=1-.10*bed;lo.anpass=.75;if(sn>.3)lo.belicht*=1+.22*gl(sn,.3,.8);
  const nz=nacht>.55?1:0;H.zeit=nz?'nacht':sn>.5?'schnee':L[i-(t<.5?1:0)][1];const alt=H.z;H.z={wind,nacht:nz,schnee:sn>.45?1:0,nebel:nb,look:{...lo,warm:lo.warm},hell:l};H.wind=wind;
  S.nacht=!!nz;S.kalt=sn>.25||h<8||h>20.5;S.dunkel=tags?1-gl(this.sEl,1,9):1;S.art=sch>.3?'schnee':reg>.12?'regen':nz?null:h>9&&h<17?'laub':'pollen';S.menge=S.art==='schnee'?300*sch:S.art==='regen'?230*reg:S.art==='laub'?1.4:bed>.5?6:26;
  const u=K.innen?'innen':`${nz}${sn>.45?1:0}${Math.round(wind*8)}${Math.round(reg*5)}`;if(u!==this.uk||hart){this.uk=u;S.ton.umgebung(K.innen?{wind:0,nacht:0,schnee:1,regen:0,innen:1}:{wind,nacht:nz,schnee:sn>.45,regen:reg,feuer:{x:S.L.x,y:S.L.y,z:S.L.z}})}
  if(K.innen)S.W.raum.licht(S)}
}
