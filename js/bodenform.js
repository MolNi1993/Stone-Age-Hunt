// Boden mit echter Form (V20): Die Hoehenkarte hat einen Punkt alle 2 m, dazwischen war der Boden glatt wie ein Tuch. Hier kommen Buckel von gut einer Handbreit
// dazu und Rinnen, die das Wasser an den Haengen gegraben hat. Die Rechnung steht zweimal da, einmal fuer die Grafikkarte (FORM_Q) und einmal fuers Spiel (Bodenform.h),
// mit ganzzahligen Zufallszahlen, damit beide auf den Millimeter gleich sind: sonst schweben Fuesse oder versinken. Auf Wegen, in Lagern und an der Wasserlinie bleibt es eben (darunter nicht, sonst sehen Boeschungen im See wie Bretter aus), auf Kies etwas flacher
import {Q} from './kern.js';
const Z=4.6,LA=2.7,BU=.18,BK=.07,RI=.24;
export const FORM_Q=/*glsl*/`
float fzh(ivec2 p,uint s){uint n=uint(p.x)*374761393u+uint(p.y)*668265263u+s*1274126177u;n=(n^(n>>13))*1274126177u;n^=n>>16;return float(n>>8)/16777216.;}
float fvn(vec2 p,uint s){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);ivec2 k=ivec2(i);return mix(mix(fzh(k,s),fzh(k+ivec2(1,0),s),f.x),mix(fzh(k+ivec2(0,1),s),fzh(k+ivec2(1,1),s),f.x),f.y);}
// Gefaelle an den vier Ecken der Zelle
void formEcken(vec2 p,out ivec2 i,out vec2 g[4]){i=ivec2(floor(p/${Z}));for(int k=0;k<4;k++){vec2 c=vec2(i+ivec2(k&1,k>>1))*${Z};g[k]=vec2(hoehe(c+vec2(2.,0.))-hoehe(c-vec2(2.,0.)),hoehe(c+vec2(0.,2.))-hoehe(c-vec2(0.,2.)))*.25;}}
// x Hoehe, y wie sehr Rinne
vec2 formAn(vec2 p,ivec2 i,vec2 g[4]){float h=(fvn(p*.61,1u)-.5)*${BU}+(fvn(p*1.73,2u)-.5)*${BK};vec2 f=clamp(p/${Z}-vec2(i),0.,1.);f=f*f*(3.-2.*f);float r=0.;
 for(int k=0;k<4;k++){ivec2 c=i+ivec2(k&1,k>>1);float s=length(g[k]);if(s<.06)continue;vec2 q=vec2(-g[k].y,g[k].x)/s;r+=((k&1)==0?1.-f.x:f.x)*((k>>1)==0?1.-f.y:f.y)*cos(dot(p-vec2(c)*${Z},q)*${(6.283185/LA).toFixed(6)}+fzh(c,3u)*6.283185)*clamp((s-.06)/.34,0.,1.);}
 r=max(r,0.);r*=r*(.55+.9*fvn(p*.23,4u));return vec2(h-${RI}*r,r);}
// wo der Boden ueberhaupt eine Form hat: h Hoehe, m Maske (g Weg, b Kies)
float formDa(float h,vec4 m){return clamp((abs(h)-.3)/.7,0.,1.)*(1.-clamp(m.g*1.6,0.,1.))*(1.-.3*clamp(m.b*1.4,0.,1.));}`;
const H=(x,y,s)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);n^=n>>>16;return(n>>>8)/16777216};
const vn=(x,y,s)=>{const i=Math.floor(x),j=Math.floor(y);let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);const p=H(i,j,s),q=H(i+1,j,s),r=H(i,j+1,s),t=H(i+1,j+1,s);return(p+(q-p)*a)*(1-b)+(r+(t-r)*a)*b};
const M=64,kl=x=>x<0?0:x>1?1:x;
export class Bodenform{
 constructor(W){this.W=W;this.gi=new Int32Array(M*M*2).fill(0x7fffffff);this.gg=new Float32Array(M*M*2)}
 static an(){return Q.form>0}
 // Gefaelle an einer Ecke, gemerkt: dieselben Stellen werden staendig gefragt
 ecke(i,j){const o=(((j&M-1)*M)+(i&M-1))*2,G=this.gi;if(G[o]!==i||G[o+1]!==j){const W=this.W,x=i*Z,z=j*Z;G[o]=i;G[o+1]=j;this.gg[o]=(W.boden(x+2,z)-W.boden(x-2,z))*.25;this.gg[o+1]=(W.boden(x,z+2)-W.boden(x,z-2))*.25}return o}
 // die Welt hat andere Hoehen bekommen (Lager geebnet, Karte gewandert)
 neu(){this.gi.fill(0x7fffffff)}
 maske(x,z){const W=this.W,F=W.FN,A=F?F.M:W.MI;let u=x/2+511.5,v=z/2+511.5,w=1;if(F){/* im Weiten Land wandert das nahe Bild mit und laeuft rundum; in der Wueste gibt es eigene Wellen */if(Math.abs(x-F.x)>1000||Math.abs(z-F.z)>1000)return 0;w=kl((x+1540)/40);if(!w)return 0}else if(u<0||v<0||u>=1023||v>=1023)return 0;const i=Math.floor(u),j=Math.floor(v),k=((j&1023)*1024+(i&1023))*4,k1=((j&1023)*1024+(i+1&1023))*4,k2=((j+1&1023)*1024+(i&1023))*4,k3=((j+1&1023)*1024+(i+1&1023))*4;u-=i;v-=j;const f=c=>((A[k+c]*(1-u)+A[k1+c]*u)*(1-v)+(A[k2+c]*(1-u)+A[k3+c]*u)*v)/255;return w*(1-kl(f(1)*1.6))*(1-.3*kl(f(2)*1.4))}
 h(x,z,h){const a=kl((Math.abs(h)-.3)/.7);if(a<=0)return 0;const m=a*this.maske(x,z);if(m<=.002)return 0;const ux=x/Z,uz=z/Z,i=Math.floor(ux),j=Math.floor(uz);let fx=ux-i,fz=uz-j;fx=fx*fx*(3-2*fx);fz=fz*fz*(3-2*fz);let r=0;
  for(let k=0;k<4;k++){const ci=i+(k&1),cj=j+(k>>1),o=this.ecke(ci,cj),gx=this.gg[o],gz=this.gg[o+1],s=Math.sqrt(gx*gx+gz*gz);if(s<.06)continue;r+=(k&1?fx:1-fx)*(k>>1?fz:1-fz)*Math.cos(((x-ci*Z)*-gz+(z-cj*Z)*gx)/s*(6.283185/LA)+H(ci,cj,3)*6.283185)*kl((s-.06)/.34)}
  if(r>0)r*=r*(.55+.9*vn(x*.23,z*.23,4));else r=0;return((vn(x*.61,z*.61,1)-.5)*BU+(vn(x*1.73,z*1.73,2)-.5)*BK-RI*r)*m}
}
