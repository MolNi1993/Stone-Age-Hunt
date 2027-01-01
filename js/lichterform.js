// Schattiererteil zu lichter.js. Eigene Datei ohne Einbindungen, weil kern.js ihn schon beim Laden braucht
export const LICHTER_Q=/*glsl*/`
#ifdef VIELE
uniform vec4 uLi[VIELE];uniform highp uvec4 uLk[32];uniform vec3 uLm;
vec3 mehrLicht(vec3 p,vec3 n){vec2 g=(p.xz-uLm.xy)/uLm.z+4.;if(any(lessThan(g,vec2(0.)))||any(greaterThanEqual(g,vec2(8.))))return vec3(0.);int k=int(g.y)*8+int(g.x);uvec4 z=uLk[k>>1];uvec2 b=(k&1)==0?z.xy:z.zw;vec3 s=vec3(0.);
 for(int i=0;i<8;i++){uint e=((i<4?b.x:b.y)>>uint(8*(i&3)))&255u;if(e==0u)break;vec4 f=uLi[e-1u];vec3 d=f.xyz-p;float r2=dot(d,d);if(r2>=900.)continue;s+=uFeuerF*f.w*(sat(dot(n,d)*inversesqrt(r2+1e-4))*.8+.2)/(1.+r2)*(1.-r2/900.);}
 return s;}
#endif
`;
