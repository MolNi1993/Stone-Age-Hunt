// Steppenlaeufer (V23): vertrocknete Buesche, die der Wind ueber die Wueste rollt. Nur Zierde: kein Hindernis, jeder Mitspieler sieht seine eigenen
import {T,U,material} from './kern.js';import {WEIT} from './modus.js';import {lagen} from './welt.js';import {zufall} from './form.js';
const zf=(a,b)=>a+Math.random()*(b-a),sm=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)},V=T.Vector3,ZAHL=4;
// Ball aus Aesten, die vom Wurzelhals aus nach aussen wachsen, sich eindrehen und immer feiner verzweigen. ton.x hell/dunkel, ton.y Tiefe im Ball (0 innen, 1 aussen)
export function ballForm(saat,aeste=30){const R=zufall(saat),P=[],N=[],F=[],I=[],rv=()=>new V(R()-.5,R()-.5,R()-.5).normalize(),s=new V,n=new V,t=new V;
 const ast=(p,d,l,br,m,ton,rest)=>{p=p.clone();d=d.clone();const o=P.length/3,dreh=rv(),q=rv();for(let j=0;j<=m;j++){const u=j/m,r=p.length();
   /* aussen biegt der Zweig in die Rundung ein */if(j){n.copy(p).normalize();const k=sm(.55,1.02,r);d.addScaledVector(n,-k*Math.max(0,d.dot(n))*1.05).addScaledVector(dreh,.20).addScaledVector(rv(),.16).normalize();p.addScaledVector(d,l/m)}
   s.crossVectors(d,q).normalize();n.crossVectors(s,d).normalize();t.copy(p).normalize().multiplyScalar(.7).add(n).normalize();const g=br*(1-.72*u);for(const k of[-1,1]){P.push(p.x+s.x*g*k,(p.y+s.y*g*k)*.90,p.z+s.z*g*k);N.push(t.x+s.x*k*.5,t.y+s.y*k*.5,t.z+s.z*k*.5);F.push(ton,Math.min(1,p.length()))}
   if(j<m){const e=o+j*2;I.push(e,e+1,e+2,e+1,e+3,e+2)}
   if(rest&&j&&u>.22){const z=rest>1?2:1+(R()<.6);for(let i=0;i<z;i++){const w=rv();w.addScaledVector(d,.75).addScaledVector(n.copy(p).normalize(),.25).normalize();ast(p,w,l*(.30+.28*R()),br*.58,rest>1?4:2,Math.min(1,ton+.18*R()),rest-1)}}}};
 const fuss=new V(0,-.30,0);for(let z=0;z<aeste;z++){const d=rv();d.y+=.22;d.normalize();ast(fuss,d,1.15+.55*R(),.0125*(.75+.5*R()),6,.30+.35*R(),2)}
 const G=new T.BufferGeometry;G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('normal',new T.Float32BufferAttribute(N,3));G.setAttribute('ton',new T.Float32BufferAttribute(F,2));G.setIndex(I);G.computeBoundingSphere();return G}
let S=null,L=[],M=null,warte=8;
const stoff=()=>material({name:'rollbusch',side:T.DoubleSide,v:`attribute vec2 ton;varying vec3 vP,vN;varying vec2 vT;void main(){vT=ton;vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*p;}`,
 f:`varying vec3 vP,vN;varying vec2 vT;void main(){vec3 v=normalize(uKam-vP),n=normalize(vN);if(dot(n,v)<0.)n=-n;vec3 c=mix(vec3(.19,.135,.085),vec3(.44,.345,.225),vT.x);float ao=mix(.35,1.,smoothstep(.15,.95,vT.y));gl_FragColor=vec4(nebel(beleuchte(c,.85,vec3(.03),n,v,vP,ao,schatten(vP,n)),vP),1.);}`});
const trocken=(x,z)=>{const W=S.W;if(W.hw(x,z)<.25||W.land.wu.abstand(x,z)<40)return false;const o=W.land.rechne(x,z);return(o.wu||0)>.6&&W.land.wu.E.gruen<.05};
function neu(p){const c=S.K.C.position,w=U.uWind.value,l=Math.hypot(w.x,w.y)||1,wx=w.x/l,wz=w.y/l,d=p?0:zf(38,85),q=p?0:zf(-34,34),x=p?p[0]:c.x-wx*d-wz*q,z=p?p[1]:c.z-wz*d+wx*q;if(!trocken(x,z))return null;
 M??=[stoff(),ballForm(71),ballForm(212)];const r=zf(.26,.52),m=lagen(new T.Mesh(M[1+(Math.random()*2|0)],M[0]),0,1,3);m.scale.setScalar(r);m.name='rollbusch';S.K.D.add(m);return{m,x,z,r,y:S.W.hoehe(x,z)+r,vy:0,vx:wx*2,vz:wz*2,t:0,sp:zf(1,6)}}
const ach=new V,dr=new T.Quaternion;
function schritt(dt){if(!S?.W||!WEIT)return;const W=S.W,K=S.K,w=U.uWind.value,c=K.C.position,an=!K.innen&&!K.unter&&(W.wuestig||0)>.6&&w.z>.7&&U.uNass.value<.2;
 if((warte-=dt)<0){warte=zf(7,22)/Math.max(.6,w.z);if(an&&L.length<ZAHL){const b=neu();if(b)L.push(b)}}
 const l=Math.hypot(w.x,w.y)||1;L=L.filter(b=>{b.t+=dt;/* der Wind schiebt in Stoessen, am Hang rollt er mit */const zug=w.z*(2.6+1.9*Math.sin(b.t*.9+b.sp)+.8*Math.sin(b.t*2.3+b.sp*2)),h0=W.hoehe(b.x-.4,b.z),h1=W.hoehe(b.x+.4,b.z),g0=W.hoehe(b.x,b.z-.4),g1=W.hoehe(b.x,b.z+.4),boden=W.hoehe(b.x,b.z)+b.r*.93,auf=b.y<=boden+.03,k=1-Math.exp(-dt*(auf?1.1:.35));
   b.vx+=(w.x/l*zug-b.vx)*k-(auf?(h1-h0)/.8*5*dt:0);b.vz+=(w.y/l*zug-b.vz)*k-(auf?(g1-g0)/.8*5*dt:0);const nx=b.x+b.vx*dt,nz=b.z+b.vz*dt;let px=nx,pz=nz;W.felsNah?.(nx,nz,b.r+1.2,q=>{if(!(q.r>.3))return;let ex=px-q.x,ez=pz-q.z;const e=Math.hypot(ex,ez),weich=/^wbusch/.test(q.k),R=weich?q.r*.5:q.r*.8+b.r*.7;if(e>=R)return;
    /* ueber Straeucher huepft er hinweg, an Stein und Stamm prallt er ab und rollt seitlich vorbei */if(weich){if(auf&&b.hu!==q){b.hu=q;b.vy=Math.max(b.vy,1.3+.5*Math.random());b.vx*=.7;b.vz*=.7}return}
    if(e<.01){ex=1;ez=0}else{ex/=e;ez/=e}const u=b.vx*ex+b.vz*ez;if(u<0){b.vx-=1.35*u*ex;b.vz-=1.35*u*ez;const s=b.vx*-ez+b.vz*ex<0?-1:1;b.vx+=-ez*s*.5*dt*8;b.vz+=ex*s*.5*dt*8}const a=Math.min(R-e,dt*3);px+=ex*a;pz+=ez*a});b.x=px;b.z=pz;
   const v=Math.hypot(b.vx,b.vz);b.vy-=9.8*.55*dt;b.y+=b.vy*dt;const y=W.hoehe(b.x,b.z)+b.r*.93;if(b.y<y){b.y=y;/* unrund: er huepft */b.vy=v>1.1?Math.max(0,-b.vy*.30)+zf(.1,.85)*Math.min(1.6,v*.42):0;if(v>2.2&&Math.random()<.25&&S.P)S.P.staub?.(b.x,y-b.r*.9,b.z,.10)}
   b.m.position.set(b.x,b.y,b.z);if(v>.02){ach.set(b.vz/v,0,-b.vx/v);dr.setFromAxisAngle(ach,v*dt/b.r*.85);b.m.quaternion.premultiply(dr)}
   const d=Math.hypot(b.x-c.x,b.z-c.z);if(d<26&&v>.7&&S.ton?.hat?.('dornbusch_rollt')&&(b.ton??0)<b.t){/* 3,6 s lang: fast ohne Luecke, schneller heisst lauter */const r=zf(.92,1.10);b.ton=b.t+3.57/r*zf(.92,1.15);S.ton.spiel('dornbusch_rollt',.45+.2*Math.min(2.5,v),b.m.position,r)}
   const weg=d>130||b.t>180||!trocken(b.x,b.z)||K.innen;if(weg){b.m.removeFromParent();return false}return true})}
export const rollbusch={name:'rollbusch',bereit(c){S=c.S;S.rollbusch={stelle:(x,z)=>{const b=neu([x,z]);if(b)L.push(b);return b},get L(){return L}}},leere(){for(const b of L)b.m.removeFromParent();L=[];warte=8},bild(dt){if(dt>0)schritt(Math.min(dt,.05))}};
