// Aussehen des Wuestenbodens (V15): Sand mit Rippeln, Kiessand, Steinwueste und rissiger Lehm. Nur Text fuer die Grafikkarte, eingebaut im Gelaende (welt.js).
// Die vier Bodenbilder liegen in den Plaetzen 8 (Sand), 9 (Kiessand), 1 (Lehm) und 5 (Steinwueste) der Bodenreihe, aber nur solange das Auge in der Naehe ist (wuestenland.js, uWS 0..1), Sandstein in Platz 7.
// Ohne sie rechnet der Schattierer Farben aus dem Rauschen, das sieht von weitem gleich aus.
export const WSAND=/*glsl*/`
uniform float uWS,uWW;// uWW 0..1: der Waldboden ist ausgeblendet, seine Plaetze duerfen getauscht werden
// Rippeln quer zum Wind: x Hoehe 0..1, yz Steigung. w: Wellenlaenge in m, k: Kante. Verschwinden, wenn sie kleiner als zwei Bildpunkte werden
vec3 rippel(vec2 p,vec2 wi,float w,vec2 vz,float an){float t=(dot(p,wi)+vz.x)/w,f=fwidth(t),s=an*smoothstep(.45,.12,f);if(s<=0.)return vec3(.5,0.,0.);t=fract(t);
 float h=t<.68?t/.68:(1.-t)/.32,g=t<.68?1./.68:-1./.32;float ru=smoothstep(0.,.16,h)*smoothstep(1.,.84,h);return vec3(mix(.5,h,s),wi*g*ru*s/w);}
// Risse im Lehm: Abstand zur naechsten Kante unregelmaessiger Vielecke. x: 0 im Riss, 1 weit weg, y: Kennzahl der Platte
vec2 platten(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y)),h=hash2(i+o+.5);vec2 d=o+.15+.7*h-f;float q=dot(d,d);if(q<a){b=a;a=q;id=h.x+h.y;}else if(q<b)b=q;}return vec2(sqrt(b)-sqrt(a),fract(id*7.3));}
// Farbe, Rauheit und Neigung (Steigung in x und z) an einem Ort. sa Sand, le Lehm, st steil, h Hoehe ueber dem Meer
vec3 wuestenBoden(vec2 p,float sa,float le,float st,vec3 N,float L,vec4 r1,vec4 r2,vec4 r3,vec2 uv,vec2 dx,vec2 dy,float mk,out float ra,out vec2 ng,out vec3 nt){
 float w8=smoothstep(.30,.70,sa+(r2.r-.5)*.55+(r3.g-.5)*.18),rest=1.-w8,w1=rest*smoothstep(.35,.65,le+(r2.g-.5)*.45);rest-=w1;float w5=rest*smoothstep(.44,.60,r1.g*.55+r2.b*.45+(r3.r-.5)*.12),w9=rest-w5;
 vec3 c;nt=vec3(0.,0.,1.);ng=vec2(0.);ra=.93;
 // Farben ohne Bilder
 vec3 fs=mix(vec3(.455,.300,.165),vec3(.535,.375,.215),r1.r*.6+r2.g*.4)*(.90+.20*r3.r),fk=mix(vec3(.345,.225,.135),vec3(.430,.300,.190),r2.r)*(.78+.44*r3.g),fg=mix(vec3(.250,.165,.105),vec3(.390,.285,.195),r3.b)*(.70+.60*r3.r),fl=mix(vec3(.420,.325,.235),vec3(.500,.400,.295),r2.b)*(.92+.16*r3.r);
 c=fs*w8+fk*w9+fg*w5+fl*w1;
#ifdef RELIEF
 if(L<RW&&uWS>.5){float g=w8,l=8.,m=1.,t=.018;if(w9>g){g=w9;l=9.;t=.034;}if(w1>g){g=w1;l=1.;m=1.35;t=.038;}if(w5>g){g=w5;l=5.;m=.6;t=.060;}
  if(g>.34){float e=smoothstep(.34,.6,g)*smoothstep(.5,1.,uWS);
#ifdef SECHS
   vec3 g_=sxG;vec2 a_=sxA;if(l==1.)sechsAus();
#endif
   uv+=relief(l,uv*m,dx*m,dy*m,normalize(cameraPosition-vP),.42*m,t*e*smoothstep(RW,RW*.5,L))/m;reS=mix(1.,reS,e*smoothstep(RW,RW*.55,L));
#ifdef SECHS
   sxG=g_;sxA=a_;
#endif
  }}
#endif
 if(uWS>.002&&L<900.){sC=vec4(0.);sN=vec3(0.);sR=0.;if(w8>.02)lage(8.,w8,uv,dx,dy,mk);if(w9>.02)lage(9.,w9,uv,dx,dy,mk);if(w1>.02){
#ifdef SECHS
   vec3 g_=sxG;vec2 a_=sxA;sechsAus();
#endif
   lage(1.,w1,uv*1.35,dx*1.35,dy*1.35,mk*.4);
#ifdef SECHS
   sxG=g_;sxA=a_;
#endif
  }if(w5>.02)lage(5.,w5,uv*.6,dx*.6,dy*.6,mk);
  vec3 g=c;c=mix(g,mix(sC.rgb/sC.a*(.80+.4*r1.r),g,smoothstep(250.,900.,L)*.6),uWS);nt=mix(nt,sN/sC.a,uWS);ra=mix(ra,sR/sC.a,uWS);}
 if(w8>.02){/* feste Windrichtung: schwankt sie mit dem Ort, dreht sie die Rippeln fern vom Nullpunkt zu Wirbeln wie Fingerabdruecke. Der Versatz ist weich, damit sie nur schwingen */vec2 wi=vec2(.90,.436);vec2 rw=textureLod(uRausch,p*.0083,3.6).rg-.5;float lee=smoothstep(.40,.52,length(N.xz)/max(N.y,.2)),an=w8*(1.-lee);vec2 vz=vec2(rw.x*16.+(textureLod(uRausch,p*.043,3.).r-.5)*1.1+(r3.g-.5)*.05,0.);
  vec3 a=rippel(p,wi,.135,vz,an*smoothstep(34.,12.,L)),b=rippel(p,wi,1.9,vz+vec2(rw.y*9.,0.),an*smoothstep(260.,90.,L)*smoothstep(.35,.62,r2.b+.12));
  ng+=a.yz*.0135+b.yz*.055;c*=(1.+(a.x-.5)*.26)*(1.+(b.x-.5)*.10);
  // Leehang: glatt, mit Rutschbahnen
  if(lee>.01){float q=texture(uRausch,vec2(dot(p,vec2(-wi.y,wi.x))*.21,dot(p,wi)*.018)).r;c*=mix(1.,.90+.22*q,lee);}
  ra=mix(ra,.90,w8);}
 if(w1>.02&&L<70.){vec2 q=platten(p*1.55+(r2.rg-.5)*1.1);float f=fwidth(p.x)*3.,ri=smoothstep(.035+f,.10+f,q.x);if(uWS<.5)c=mix(c,c*mix(.32,.92+.16*q.y,ri),w1*smoothstep(70.,30.,L));}
 return c;}
`;
