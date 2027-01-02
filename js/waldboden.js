// Aussehen des Regenwaldbodens (V22): Laubstreu, nasse Erde, Wurzeln, Moos, im Freien Gras. Nur Text fuer die Grafikkarte, eingebaut im Gelaende (welt.js).
// Die Bilder liegen in den Plaetzen 1 (Laub), 9 (Erde), 5 (Wurzeln) und 7 (bemooster Fels) der Bodenreihe, solange das Auge in der Naehe ist (wuestenland.js, uWS 0..1); 8 ist das Moos, das immer da ist.
export const WBODEN=/*glsl*/`
// na Naesse 0..1, wa Waldanteil, sa Sandbank, pf Pfad, wy Hoehe ueber dem Wasser
vec3 waldBoden(vec2 p,float na,float wa,float sa,float pf,float wy,float L,vec4 r1,vec4 r2,vec4 r3,vec2 uv,vec2 dx,vec2 dy,float mk,out float ra,out vec3 nt){
 float frei=smoothstep(.62,.30,wa+(r2.g-.5)*.35)*(1.-sa),sb=smoothstep(.3,.7,sa+(r2.r-.5)*.4)*smoothstep(-.55,.02,wy),rest=1.-sb;
 float schlamm=sat(smoothstep(.55,.02,wy+(r2.b-.5)*.5)+pf*.9);
 float w0=rest*frei*(1.-.8*schlamm);rest-=w0;
 float w8=rest*smoothstep(.52,.66,r1.b*.45+r2.g*.40+r3.r*.18)*(1.-schlamm)*.9;rest-=w8;
 float w5=rest*smoothstep(.50,.66,r2.a*.5+r1.g*.42+(r3.b-.5)*.25+.25*schlamm);rest-=w5;
 float w9=rest*sat(smoothstep(.40,.62,r2.b*.6+r1.r*.35+(r3.g-.5)*.2)*.7+schlamm*.8+na*.35),w1=rest-w9;
 // Farben ohne Bilder
 vec3 c=vec3(.036,.024,.010)*(.75+.5*r3.r)*w1+vec3(.040,.021,.009)*(.75+.5*r3.g)*w9+vec3(.056,.035,.017)*(.75+.5*r3.b)*(w5+sb)+mix(vec3(.050,.070,.016),vec3(.085,.100,.026),r3.r)*w8+mix(vec3(.060,.082,.020),vec3(.110,.120,.034),r2.r)*w0;
 nt=vec3(0.,0.,1.);ra=.9;
#ifdef RELIEF
 if(L<RW&&uWS>.5){float g=w1,l=1.,t=.046;if(w9>g){g=w9;l=9.;t=.026;}if(w5+sb>g){g=w5+sb;l=5.;t=.050;}if(w8>g){g=w8;l=8.;t=.060;}
  if(g>.34){float e=smoothstep(.34,.6,g)*smoothstep(.5,1.,uWS);uv+=relief(l,uv,dx,dy,normalize(cameraPosition-vP),.42,t*e*smoothstep(RW,RW*.5,L));reS=mix(1.,reS,e*smoothstep(RW,RW*.55,L));}}
#endif
 if(uWS>.002&&L<900.){sC=vec4(0.);sN=vec3(0.);sR=0.;if(w1>.02)lage(1.,w1,uv,dx,dy,mk);if(w9>.02)lage(9.,w9,uv,dx,dy,mk);if(w5+sb>.02)lage(5.,w5+sb,uv,dx,dy,mk);if(w8>.02)lage(8.,w8,uv,dx,dy,mk*.8);if(w0>.02)lage(0.,w0,uv,dx,dy,mk);
  vec3 g=sC.rgb/sC.a*(.80+.4*r1.r);g=mix(g,dot(g,vec3(.33,.55,.12))*vec3(.92,1.12,.36),w0*.75+w8*.35);g*=mix(vec3(1.),vec3(.66,.72,.98),w8);c=mix(c,mix(g,c,smoothstep(250.,900.,L)*.6),uWS);nt=mix(nt,sN/sC.a,uWS);ra=mix(ra,sR/sC.a,uWS);}
 c*=mix(1.,.70,w0);/* lichte Haenge nicht heller als die Wiesen draussen */c=mix(c,c*vec3(2.5,2.3,1.95),sb*.8);/* Sandbank: dieselbe Erde, trocken und hell */
 float nn_=sat(schlamm*(1.-sb*.6)+na*.35);c*=mix(1.,.62,nn_);ra=mix(ra,mix(.34,.55,r3.g),nn_*(1.-w0)*(1.-w8));nt=normalize(mix(nt,vec3(0.,0.,1.),nn_*.45));
 return c;}
`;
