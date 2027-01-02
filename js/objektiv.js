// Wie durch ein Objektiv gesehen (V23): Blendenflecke und Strahlenkranz, wenn die Sonne wirklich im Bild steht, ein Hauch Farbsaum am Rand, Reif bei Frost und Perlen im Regen.
// Gerechnet wird im Endbild (kern.js, mEnd). Ob die Sonne frei steht, liest der Schattierer am Lichtschein an ihrer Stelle ab: Wolken, Staemme und Berge zaehlen so von selbst mit
import * as T from 'three';import {U} from './kern.js';
export const LINSE=/*glsl*/`uniform vec4 uObj,uRei;// Sonne im Bild x, y, Kraft, Farbsaum | Reif, Perlen, Zeit
void saum(sampler2D s,vec2 w,vec2 q,float r2,inout vec3 c){vec2 o=q*r2*.0052*uObj.w;c.r+=texture2D(s,w+o).r-texture2D(s,w).r;c.b+=texture2D(s,w-o).b-texture2D(s,w).b;c=max(c,0.);}
vec3 flecken(sampler2D s,float ex,vec2 q,float f){if(uObj.z<.01)return vec3(0.);vec3 h=texture2D(s,clamp(uObj.xy,.002,.998)).rgb*ex;float k=smoothstep(1.2,7.,max(h.r,max(h.g,h.b)))*uObj.z;if(k<.01)return vec3(0.);h/=max(h.r,max(h.g,h.b));vec2 a=vec2(f,1.),o=(uObj.xy-.5)*a,p=(q-.5)*a;vec3 c=vec3(0.);
 /* Strahlenkranz: sieben Lamellen, vierzehn Strahlen */vec2 d=p-o;float r=length(d),w=atan(d.y,d.x);c+=h*(pow(abs(cos(w*3.5+.4)),90.)*.55+pow(abs(cos(w*3.5+1.95)),140.)*.30)*exp(-r*9.)*smoothstep(.0,.03,r)*.9;
 /* Flecken auf der Geraden durch die Bildmitte */for(int i=0;i<5;i++){float m=i==0?-.32:i==1?-.58:i==2?-1.05:i==3?.42:-1.45,g=i==0?.030:i==1?.055:i==2?.105:i==3?.022:.17;vec2 e=p-o*m;float l=length(e)*(1.+.035*cos(atan(e.y,e.x)*7.)),x=smoothstep(g,g*.86,l)*(.35+.65*smoothstep(g*.3,g,l));vec3 t=i==0?vec3(.9,1.,.7):i==1?vec3(.55,.9,1.):i==2?vec3(1.,.72,.45):i==3?vec3(1.,.9,.7):vec3(.45,.65,1.);c+=x*t*h*(i==4?.008:i==2?.012:.020);}
 return c*k;}
vec3 reif(sampler2D r,sampler2D s,vec3 c,float ex,vec2 q,float f){vec2 a=vec2(f,1.),p=(q-.5)*a;if(uRei.x>.01){float d=length((q-.5)*vec2(1.02,1.))*1.41,n=texture2D(r,q*a*1.3).r*.6+texture2D(r,q*a*4.1).g*.4,k=uRei.x*smoothstep(.62,1.12,d+(n-.5)*.75),x=abs(texture2D(r,q*a*vec2(3.,7.)).b-.5)+abs(texture2D(r,q*a*vec2(8.,3.)+.3).g-.5);c=mix(c,texture2D(s,q).rgb*ex*1.05+vec3(.012,.014,.017),k*(.42+.5*smoothstep(.16,.02,x)));}
 if(uRei.y>.01)for(int i=0;i<2;i++){float g=i==0?9.:17.,z=uRei.z/(i==0?9.:6.)+float(i)*.37;vec2 o=p*g+float(i)*7.7,b=floor(o);float t=z+hash1(b+3.);vec2 h=hash2(b+floor(t)*13.7);if(h.x>.10*uRei.y)continue;vec2 e=fract(o)-.5-(hash2(b+floor(t)*5.1)-.5)*.5;e.y*=.86;float m=.07+.13*h.y,l=length(e)/m,u_=fract(t);if(l>1.)continue;float al=smoothstep(1.,.78,l)*smoothstep(0.,.03,u_)*smoothstep(1.,.75,u_);vec3 b2=texture2D(s,clamp(q-e/m*.11/a,.002,.998)).rgb*ex;c=mix(c,b2*(.72+.55*smoothstep(.2,-.7,e.y/m))+vec3(.02)*smoothstep(.35,.1,length(e/m-vec2(-.35,.4))),al*.8);}
 return c;}
`;
const _v=new T.Vector4;let reif_=0,nass_=0,alt=0;
export function linse(K,m,stufe){const o=m.uObj.value,r=m.uRei.value,c=K.C;if(!stufe||K.unter){o.set(0,0,0,0);r.set(0,0,0,0);return}
 const s=U.uSonne.value;let z=0;if(!K.innen&&s.y>-.02&&U.uSonneF.value.g>.35){_v.set(s.x*4e3,s.y*4e3,s.z*4e3,0).applyMatrix4(c.matrixWorldInverse);if(_v.z<0){_v.w=1;_v.applyMatrix4(c.projectionMatrix);const x=_v.x/_v.w*.5+.5,y=_v.y/_v.w*.5+.5;if(x>-.02&&x<1.02&&y>-.02&&y<1.02){o.x=x;o.y=y;const rand=Math.min(x,1-x,y,1-y);z=T.MathUtils.clamp((rand+.02)/.06,0,1)}}}
 o.z=z*(stufe>1?1:.5);o.w=stufe>1?1:.5;const t=U.uZeit.value,dt=Math.min(.1,Math.max(0,t-alt));alt=t;const k=1-Math.exp(-dt*.35);reif_+=((K.innen?0:K.frost23||0)-reif_)*k;nass_+=((K.innen?0:U.uRegen.value||0)-nass_)*k;
 r.set(reif_*(stufe>1?1:.55),stufe>1?nass_:0,t,0)}
