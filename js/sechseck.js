// Boeden und Waende ohne sichtbare Wiederholung: Die Flaeche ist in ein Netz aus Dreiecken geteilt, um jede Ecke liegt ein Sechseck, und jedes zeigt eine andere, zufaellig
// verschobene Stelle derselben Kachel. An den Grenzen gehen sie ineinander ueber, und zwar dort, wo das Hoehenbild es hergibt: Steine bleiben ganz, die Erde laeuft dazwischen.
// Meist zaehlt nur eine Ecke, dann bleibt es bei einem Blick ins Bild. Ohne Aufruf von sechs() liegt die Kachel wie frueher
export const SECHS=/*glsl*/`
vec3 sxG=vec3(1.,0.,0.);vec2 sxA=vec2(0.),sxB=vec2(0.),sxC=vec2(0.);
// u: Kachelmass, s: Sechsecke je Kachel
void sechs(vec2 u,float s){vec2 t=mat2(1.,0.,-.57735027,1.15470054)*u*s,b=floor(t);vec3 q=vec3(fract(t),0.);q.z=1.-q.x-q.y;float f=step(0.,-q.z),g=2.*f-1.;
 vec3 w=vec3(-q.z*g,f-q.y*g,f-q.x*g);w*=w;w*=w*w;w/=w.x+w.y+w.z;w=max(w-.02,0.);sxG=w/(w.x+w.y+w.z);sxA=hash2(b+f);sxB=hash2(b+vec2(f,1.-f));sxC=hash2(b+vec2(1.-f,f));}
void sechsAus(){sxG=vec3(1.,0.,0.);sxA=vec2(0.);}
// staerkste Ecke und ihr Vorsprung 0..1, fuer alles, was nur eine Lage vertraegt
vec3 sechsStark(){float m=max(sxG.x,max(sxG.y,sxG.z)),r=1.-m;return vec3(sxG.x>=m?sxA:sxG.y>=m?sxB:sxC,smoothstep(.05,.55,m-r));}
// Farbe (a: Hoehe) und Normale einer Lage. dx, dy: Ableitungen des Kachelmasses
void sechsLies(sampler2DArray F,sampler2DArray N,vec2 u,float l,vec2 dx,vec2 dy,out vec4 a,out vec3 n){
 if(sxG.x>.97){a=textureGrad(F,vec3(u+sxA,l),dx,dy);n=textureGrad(N,vec3(u+sxA,l),dx,dy).rgb;return;}
 vec4 A=vec4(0.),B=A,C=A;vec3 h=vec3(0.);if(sxG.x>0.){A=textureGrad(F,vec3(u+sxA,l),dx,dy);h.x=sxG.x*exp2(A.a*7.);}if(sxG.y>0.){B=textureGrad(F,vec3(u+sxB,l),dx,dy);h.y=sxG.y*exp2(B.a*7.);}if(sxG.z>0.){C=textureGrad(F,vec3(u+sxC,l),dx,dy);h.z=sxG.z*exp2(C.a*7.);}
 h/=h.x+h.y+h.z;h=max(h-.03,0.);h/=h.x+h.y+h.z;a=A*h.x+B*h.y+C*h.z;n=vec3(0.);if(h.x>0.)n+=h.x*textureGrad(N,vec3(u+sxA,l),dx,dy).rgb;if(h.y>0.)n+=h.y*textureGrad(N,vec3(u+sxB,l),dx,dy).rgb;if(h.z>0.)n+=h.z*textureGrad(N,vec3(u+sxC,l),dx,dy).rgb;}
// dasselbe fuer ein einzelnes Bild (die feine Nahlage)
void sechsLies2(sampler2D F,sampler2D N,vec2 u,vec2 dx,vec2 dy,out vec4 a,out vec3 n){
 if(sxG.x>.97){a=textureGrad(F,u+sxA,dx,dy);n=textureGrad(N,u+sxA,dx,dy).rgb;return;}
 vec4 A=vec4(0.),B=A,C=A;vec3 h=vec3(0.);if(sxG.x>0.){A=textureGrad(F,u+sxA,dx,dy);h.x=sxG.x*exp2(A.a*7.);}if(sxG.y>0.){B=textureGrad(F,u+sxB,dx,dy);h.y=sxG.y*exp2(B.a*7.);}if(sxG.z>0.){C=textureGrad(F,u+sxC,dx,dy);h.z=sxG.z*exp2(C.a*7.);}
 h/=h.x+h.y+h.z;h=max(h-.03,0.);h/=h.x+h.y+h.z;a=A*h.x+B*h.y+C*h.z;n=vec3(0.);if(h.x>0.)n+=h.x*textureGrad(N,u+sxA,dx,dy).rgb;if(h.y>0.)n+=h.y*textureGrad(N,u+sxB,dx,dy).rgb;if(h.z>0.)n+=h.z*textureGrad(N,u+sxC,dx,dy).rgb;}
`;
