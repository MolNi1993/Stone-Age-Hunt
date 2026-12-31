import {SECHS} from './sechseck.js';
// Fels aus einem Abstandsfeld: Rauschen und Oberflaeche. feld(x,y,z) < 0 ist Luft, die Flaechen blicken zur Luft
const TAB=new Float32Array(32768);{let q=90127;for(let i=0;i<32768;i++){q=Math.imul(q^q>>>15,2246822519)+i>>>0;q^=q>>>13;TAB[i]=(Math.imul(q,2654435761)>>>0)/4294967296-.5}}
// weiches Rauschen in drei Richtungen, -.5 bis .5, wiederholt sich nach 32
export function rausch(x,y,z){
 const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);let a=x-i,b=y-j,c=z-k;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);
 const g=(p,q,r)=>TAB[((r&31)<<10)+((q&31)<<5)+(p&31)],l=(q,r)=>g(i,q,r)*(1-a)+g(i+1,q,r)*a;
 return(l(j,k)*(1-b)+l(j+1,k)*b)*(1-c)+(l(j,k+1)*(1-b)+l(j+1,k+1)*b)*c}
// weiches Minimum
export const smin=(a,b,k)=>{const e=Math.min(1,Math.max(0,.5+.5*(a-b)/k));return a+(b-a)*e-k*e*(1-e)};
// Ein Punkt je Zelle, in der das Vorzeichen wechselt, Vierecke dazwischen. Unterbricht sich, damit man es ueber mehrere Bilder verteilen kann.
// leer(x,z): in dieser Saeule ist sicher nur Fels. Ergebnis: P Punkte, I Dreiecke, G das Raster der Feldwerte {F,nx,ny,nz}
export function*oberflaeche(feld,[x0,x1,y0,y1,z0,z1],h,leer=null){
 const nx=Math.ceil((x1-x0)/h)+1,ny=Math.ceil((y1-y0)/h)+1,nz=Math.ceil((z1-z0)/h)+1,F=new Float32Array(nx*ny*nz).fill(2),o=(i,j,k)=>(k*ny+j)*nx+i;
 const voll=new Uint8Array(nx*nz);
 for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){
  if(leer?.(x0+i*h,z0+k*h))continue;
  voll[k*nx+i]=1;
  for(let j=0;j<ny;j++)F[o(i,j,k)]=feld(x0+i*h,y0+j*h,z0+k*h);
  if(i%8===0)yield}
 const V=new Int32Array(nx*ny*nz).fill(-1),P=[],I=[],c=new Float32Array(8);
 for(let k=0;k<nz-1;k++){
  for(let i=0;i<nx-1;i++){
   if(!voll[k*nx+i])continue;
   for(let j=0;j<ny-1;j++){
    let neg=0,X=0,Y=0,Z=0,n=0;
    for(let e=0;e<8;e++)if((c[e]=F[o(i+(e&1),j+(e>>1&1),k+(e>>2))])<0)neg++;
    if(!neg||neg===8)continue;
    for(let e=0;e<8;e++)for(let b=1;b<8;b*=2){
     if(e&b)continue;
     const f=c[e],g=c[e|b];
     if(f<0===g<0)continue;
     const t=f/(f-g);
     X+=(e&1)+(b===1?t:0);Y+=(e>>1&1)+(b===2?t:0);Z+=(e>>2)+(b===4?t:0);n++}
    V[o(i,j,k)]=P.length/3;P.push(x0+(i+X/n)*h,y0+(j+Y/n)*h,z0+(k+Z/n)*h)}}
  if(k%4===3)yield}
 // fehlt einem Viereck eine Ecke, bleibt es weg: ein Verweis auf -1 verschoebe fuer die Grafikkarte alle folgenden Dreiecke
 const q=(a,b,c,d,um)=>a<0||b<0||c<0||d<0?0:um?I.push(a,c,b,b,c,d):I.push(a,b,c,b,d,c);
 for(let k=1;k<nz-1;k++){
  for(let i=1;i<nx-1;i++){
   if(!voll[k*nx+i]&&!voll[k*nx+i+1]&&!voll[(k+1)*nx+i])continue;
   for(let j=1;j<ny-1;j++){
    const f=F[o(i,j,k)]<0;
    if(f!==F[o(i+1,j,k)]<0)q(V[o(i,j-1,k-1)],V[o(i,j,k-1)],V[o(i,j-1,k)],V[o(i,j,k)],f);
    if(f!==F[o(i,j+1,k)]<0)q(V[o(i-1,j,k-1)],V[o(i-1,j,k)],V[o(i,j,k-1)],V[o(i,j,k)],f);
    if(f!==F[o(i,j,k+1)]<0)q(V[o(i-1,j-1,k)],V[o(i,j-1,k)],V[o(i-1,j,k)],V[o(i,j,k)],f)}}
  if(k%4===3)yield}
 return{P,I,G:{F,nx,ny,nz}}}
// Normale zur Luft und Verschattung in Spalten an einem Punkt
export function lage(feld,x,y,z,e=.12){
 let a=feld(x-e,y,z)-feld(x+e,y,z),c=feld(x,y-e,z)-feld(x,y+e,z),d=feld(x,y,z-e)-feld(x,y,z+e);const l=Math.hypot(a,c,d)||1;a/=l;c/=l;d/=l;
 let ao=0;for(const[s,g]of[[.35,.9],[.9,.42],[2.1,.17]])ao+=g*Math.max(0,s+feld(x+a*s,y+c*s,z+d*s));return[a,c,d,Math.exp(-ao*1.15)]}
// GLSL: Textur aus drei Richtungen; Farbe als Ergebnis, Normale in fN, Rauheit in fR
export const DREI=/*glsl*/`
precision highp sampler2DArray;uniform sampler2DArray tBF,tBN;vec3 fN;float fR;
#ifdef SECHS
${SECHS}
vec3 drei(float l,vec3 p,vec3 n,float s){vec3 w=pow(abs(n),vec3(5.));w/=w.x+w.y+w.z;w=max(w-.015,0.);w/=w.x+w.y+w.z;vec3 P=p*s,X_=dFdx(P),Y_=dFdy(P),f=vec3(0.),m;vec4 e;fN=n;fR=0.;
 if(w.x>0.){sechs(P.zy,1.2);sechsLies(tBF,tBN,P.zy,l,X_.zy,Y_.zy,e,m);vec3 t=nrm(m.rg);f+=e.rgb*w.x;fR+=m.b*w.x;fN+=vec3(0.,t.y,t.x)*w.x*1.5;}
 if(w.y>0.){sechs(P.xz+.37,1.2);sechsLies(tBF,tBN,P.xz+.37,l,X_.xz,Y_.xz,e,m);vec3 t=nrm(m.rg);f+=e.rgb*w.y;fR+=m.b*w.y;fN+=vec3(t.x,0.,t.y)*w.y*1.5;}
 if(w.z>0.){sechs(P.xy+.71,1.2);sechsLies(tBF,tBN,P.xy+.71,l,X_.xy,Y_.xy,e,m);vec3 t=nrm(m.rg);f+=e.rgb*w.z;fR+=m.b*w.z;fN+=vec3(t.x,t.y,0.)*w.z*1.5;}
 fN=normalize(fN);return f;}
#else
vec3 drei(float l,vec3 p,vec3 n,float s){vec3 w=pow(abs(n),vec3(5.));w/=w.x+w.y+w.z;vec2 a=p.zy*s,b=p.xz*s+.37,c=p.xy*s+.71;vec3 f=texture(tBF,vec3(a,l)).rgb*w.x+texture(tBF,vec3(b,l)).rgb*w.y+texture(tBF,vec3(c,l)).rgb*w.z;
 vec3 x=texture(tBN,vec3(a,l)).rgb,y=texture(tBN,vec3(b,l)).rgb,z=texture(tBN,vec3(c,l)).rgb;vec3 X=nrm(x.rg),Y=nrm(y.rg),Z=nrm(z.rg);
 fN=normalize(n+vec3(0.,X.y,X.x)*w.x*1.5+vec3(Y.x,0.,Y.y)*w.y*1.5+vec3(Z.x,Z.y,0.)*w.z*1.5);fR=x.b*w.x+y.b*w.y+z.b*w.z;return f;}
#endif
`;
