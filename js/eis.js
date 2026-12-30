// Aussehen von Eis: gemeinsam fuer Festeis und Packeis im Gelaende (welt.js) und die treibenden Schollen (schollen.js). Nur Text fuer die Grafikkarte
// p Ort, y Hoehe ueber dem Wasser, n Normale, L Abstand vom Auge, mehr: zusaetzlicher Schnee. Liefert die Farbe, dazu Rauheit und Schneedecke
export const EIS=/*glsl*/`
vec3 eisFarbe(vec2 p,float y,vec3 n,float L,float mehr,out float ra,out float sn){
 vec4 a=texture(uRausch,p*.0083),b=texture(uRausch,p*.047),c=texture(uRausch,p*.29);
 sn=smoothstep(.42,.60,a.g*.45+b.r*.38+c.g*.20+mehr)*smoothstep(.70,.93,n.y);
 vec3 e=mix(vec3(.205,.275,.305),vec3(.46,.535,.565),smoothstep(.30,.68,b.b*.65+a.r*.45));
 // Risse: helle Adern, die mit dem Abstand verschwinden
 if(L<90.){float r=abs(texture(uRausch,p*.021+.3).b-.5),q=abs(texture(uRausch,p*.055+b.r*.03).r-.5);e=mix(e,vec3(.70,.78,.82),(smoothstep(.012,.0,r)+.55*smoothstep(.016,.0,q))*smoothstep(90.,45.,L)*.75);}
 // Bruchkanten: tiefes Blau, zum Wasser hin dunkler, oben weiss angeraut
 float w=smoothstep(.82,.50,n.y);e=mix(e,mix(vec3(.115,.245,.295),vec3(.56,.655,.69),smoothstep(-.9,.45,y+(c.r-.5)*.5))*(.78+.44*c.g),w);
 ra=mix(mix(.22,.45,w),.64,sn);return mix(e,vec3(.80,.84,.90)*(.94+.10*c.r),sn);}
`;
