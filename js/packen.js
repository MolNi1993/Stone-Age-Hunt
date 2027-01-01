// Texturen beim Laden auf der Grafikkarte packen (BC7): ein Viertel des Speichers, und die Karte liest sie schneller. Die Dateien bleiben, wie sie sind.
// Ein Schattierer rechnet je 4 x 4 Bildpunkte einen Block aus (Modus 6: eine Gerade durch alle vier Kanaele, 16 Stufen; Modus 5: ein Kanal fuer sich, je 4 Stufen)
// und nimmt den genaueren. Die Mipstufen entstehen vorher in linearem Licht und werden einzeln gepackt. Ohne BPTC (Handys) bleibt alles ungepackt.
// Nur rohes WebGL: kern.js ruft das zwischen zwei Bildern auf und setzt danach den Zustand von three zurueck
const V=`#version 300 es
void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,0.,1.);}`;
const F=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform sampler2D t;uniform int stufe,srgb;uniform ivec2 gr;layout(location=0) out uvec4 o;
const float G4[16]=float[16](0.,4.,9.,13.,17.,21.,26.,30.,34.,38.,43.,47.,51.,55.,60.,64.);
const float G2[4]=float[4](0.,21.,43.,64.);
vec4 p[16];
float q2(vec4 v){return dot(v,v);}
// Achse der groessten Streuung: vom entferntesten Punkt aus fuenfmal angewandt. m: je Kanal 0 oder 1, damit dieselbe Rechnung auch fuer drei Kanaele gilt
void gerade(vec4 m,out vec4 a,out vec4 b){vec4 mi=vec4(0.);for(int i=0;i<16;i++)mi+=p[i];mi*=m/16.;vec4 v=vec4(0.);float w=0.;
 for(int i=0;i<16;i++){vec4 d=p[i]*m-mi;float l=q2(d);if(l>w){w=l;v=d;}}
 if(w<1e-4){a=b=mi;return;}v/=sqrt(w);
 for(int k=0;k<5;k++){vec4 n=vec4(0.);for(int i=0;i<16;i++){vec4 d=p[i]*m-mi;n+=d*dot(d,v);}float l=length(n);if(l<1e-6)break;v=n/l;}
 float lo=1e9,hi=-1e9;for(int i=0;i<16;i++){float s=dot(p[i]*m-mi,v);lo=min(lo,s);hi=max(hi,s);}a=clamp(mi+v*lo,0.,255.);b=clamp(mi+v*hi,0.,255.);}
// Enden nach den gewaehlten Stufen neu legen (kleinste Quadrate)
void ausgleich(vec4 m,float w[16],inout vec4 a,inout vec4 b){float A=0.,B=0.,C=0.;vec4 X=vec4(0.),Y=vec4(0.);for(int i=0;i<16;i++){float u=w[i]/64.,v=1.-u;A+=v*v;B+=u*v;C+=u*u;X+=v*p[i]*m;Y+=u*p[i]*m;}
 float d=A*C-B*B;if(abs(d)<1e-4)return;a=clamp((X*C-Y*B)/d,0.,255.);b=clamp((Y*A-X*B)/d,0.,255.);}
// 7 Bit je Kanal und ein gemeinsames unterstes Bit: das passendere der beiden
ivec4 sieben(vec4 e,out int pb){ivec4 n=ivec4(clamp(floor(e*.5+.5),0.,127.)),u=ivec4(clamp(floor((e-1.)*.5+.5),0.,127.));vec4 d0=vec4(n*2)-e,d1=vec4(u*2+1)-e;if(q2(d1)<q2(d0)){pb=1;return u;}pb=0;return n;}
float modus6(out uvec4 z){vec4 a,b;gerade(vec4(1.),a,b);float best=1e12;z=uvec4(0u);
 for(int k=0;k<3;k++){int pa,pb;ivec4 ia=sieben(a,pa),ib=sieben(b,pb);vec4 ea=vec4(ia*2+pa),eb=vec4(ib*2+pb),d=eb-ea;float l=q2(d),f=0.;int ix[16];float w[16];
  for(int i=0;i<16;i++){int j=l>0.?int(clamp(floor(dot(p[i]-ea,d)/l*15.+.5),0.,15.)):0;ix[i]=j;w[i]=G4[j];f+=q2(floor((ea*(64.-w[i])+eb*w[i]+32.)/64.)-p[i]);}
  if(f<best){best=f;if(ix[0]>7){for(int i=0;i<16;i++)ix[i]=15-ix[i];ivec4 h=ia;ia=ib;ib=h;int n=pa;pa=pb;pb=n;}uvec4 A=uvec4(ia),B=uvec4(ib);
   z.x=64u|A.r<<7|B.r<<14|A.g<<21|(B.g&15u)<<28;z.y=B.g>>4|A.b<<3|B.b<<10|A.a<<17|B.a<<24|uint(pa)<<31;z.z=uint(pb)|uint(ix[0])<<1;z.w=0u;for(int i=1;i<8;i++)z.z|=uint(ix[i])<<(4*i);for(int i=8;i<16;i++)z.w|=uint(ix[i])<<(4*(i-8));}
  ausgleich(vec4(1.),w,a,b);}
 return best;}
// ein Wert von n Bit an Stelle s des Blocks
void setz(inout uvec4 z,int s,int n,uint v){int k=s>>5,r=s&31;z[k]|=v<<r;if(r+n>32)z[k+1]|=v>>(32-r);}
// r: welcher Kanal fuer sich steht (0 Alpha, 1 Rot, 2 Gruen, 3 Blau); er tauscht den Platz mit Alpha
float modus5(int r,inout uvec4 z,float best){vec4 alt[16];if(r>0)for(int i=0;i<16;i++){alt[i]=p[i];float h=p[i].a;p[i].a=p[i][r-1];p[i][r-1]=h;}
 vec4 m=vec4(1.,1.,1.,0.),a,b;gerade(m,a,b);float lo=255.,hi=0.;for(int i=0;i<16;i++){lo=min(lo,p[i].a);hi=max(hi,p[i].a);}
 float fc=1e12;ivec3 ca,cb;int ix[16];for(int k=0;k<2;k++){ivec3 ia=ivec3(clamp(floor(a.rgb*127./255.+.5),0.,127.)),ib=ivec3(clamp(floor(b.rgb*127./255.+.5),0.,127.));vec3 ea=vec3(ia*2+ia/64),eb=vec3(ib*2+ib/64),d=eb-ea;float l=dot(d,d),f=0.;int jx[16];float w[16];
  for(int i=0;i<16;i++){int j=l>0.?int(clamp(floor(dot(p[i].rgb-ea,d)/l*3.+.5),0.,3.)):0;jx[i]=j;w[i]=G2[j];vec3 e=floor((ea*(64.-w[i])+eb*w[i]+32.)/64.)-p[i].rgb;f+=dot(e,e);}
  if(f<fc){fc=f;ca=ia;cb=ib;ix=jx;}ausgleich(m,w,a,b);}
 float fa=1e12;int sa=0,sb=0,iy[16];for(int k=0;k<2;k++){float ea=floor(lo+.5),eb=floor(hi+.5),d=eb-ea,f=0.,A=0.,B=0.,C=0.,X=0.,Y=0.;int jx[16];
  for(int i=0;i<16;i++){int j=d!=0.?int(clamp(floor((p[i].a-ea)/d*3.+.5),0.,3.)):0;jx[i]=j;float w=G2[j],e=floor((ea*(64.-w)+eb*w+32.)/64.)-p[i].a,u=w/64.,v=1.-u;f+=e*e;A+=v*v;B+=u*v;C+=u*u;X+=v*p[i].a;Y+=u*p[i].a;}
  if(f<fa){fa=f;sa=int(ea);sb=int(eb);iy=jx;}float D=A*C-B*B;if(abs(D)>1e-4){lo=clamp((X*C-Y*B)/D,0.,255.);hi=clamp((Y*A-X*B)/D,0.,255.);}}
 if(r>0)for(int i=0;i<16;i++)p[i]=alt[i];if(fc+fa>=best)return best;
 if(ix[0]>1){for(int i=0;i<16;i++)ix[i]=3-ix[i];ivec3 h=ca;ca=cb;cb=h;}if(iy[0]>1){for(int i=0;i<16;i++)iy[i]=3-iy[i];int h=sa;sa=sb;sb=h;}
 z=uvec4(32u|uint(r)<<6,0u,0u,0u);for(int c=0;c<3;c++){setz(z,8+14*c,7,uint(ca[c]));setz(z,15+14*c,7,uint(cb[c]));}setz(z,50,8,uint(sa));setz(z,58,8,uint(sb));
 setz(z,66,1,uint(ix[0]));setz(z,97,1,uint(iy[0]));for(int i=1;i<16;i++){setz(z,65+2*i,2,uint(ix[i]));setz(z,96+2*i,2,uint(iy[i]));}return fc+fa;}
// Welcher Kanal am wenigsten mit den anderen geht, also fuer sich stehen soll: Streuung, die neben der Verwandtschaft mit den uebrigen bleibt
int wahl(){vec4 m=vec4(0.);for(int i=0;i<16;i++)m+=p[i]/16.;mat4 C=mat4(0.);for(int i=0;i<16;i++){vec4 d=p[i]-m;C+=outerProduct(d,d);}
 vec4 e=vec4(C[0][0],C[1][1],C[2][2],C[3][3]),w;for(int k=0;k<4;k++){vec4 c=C[k]*C[k]/max(e*e[k],1e-3);c[k]=0.;w[k]=e[k]*(1.-min(1.,max(max(c.x,c.y),max(c.z,c.w))));}
 return w.a>=max(w.r,max(w.g,w.b))?0:w.r>=max(w.g,w.b)?1:w.g>=w.b?2:3;}
void main(){ivec2 e=ivec2(gl_FragCoord.xy)*4;for(int i=0;i<16;i++){vec4 c=texelFetch(t,min(e+ivec2(i&3,i>>2),gr-1),stufe);if(srgb==1)c.rgb=mix(c.rgb*12.92,1.055*pow(max(c.rgb,1e-6),vec3(1./2.4))-.055,step(.0031308,c.rgb));p[i]=clamp(c,0.,1.)*255.;}
 uvec4 z;float f=modus6(z);/* fast genau: fertig */if(f>24.)f=modus5(wahl(),z,f);o=z;}`;

const RING=262144;
export class Packer{
 constructor(g){this.g=g;this.e=g.getExtension('EXT_texture_compression_bptc');this.kann=!!this.e;this.zw={};this.anzahl=0;/* Ring kleiner Puffer: erst packen lassen, ein paar Bilder spaeter abholen */this.off=[];this.frei=[];this.ringe=0;this.nr=0}
 format(s){return s?this.e.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:this.e.COMPRESSED_RGBA_BPTC_UNORM_EXT}
 // frueh anstossen: das Uebersetzen dauert unter Windows einige Sekunden, mit dieser Erweiterung nebenher
 vor(){const g=this.g;if(!this.kann||this.p||this.w)return;this.ex=g.getExtension('KHR_parallel_shader_compile');const p=this.w=g.createProgram();for(const[a,q]of[[g.VERTEX_SHADER,V],[g.FRAGMENT_SHADER,F]]){const s=g.createShader(a);g.shaderSource(s,q);g.compileShader(s);g.attachShader(p,s);g.deleteShader(s)}g.linkProgram(p)}
 // wartet, bis das Programm steht, ohne den Start anzuhalten. false: auf dieser Karte geht es nicht
 async bereit(){if(!this.kann)return false;this.vor();if(this.ex)for(let i=0;i<1500&&!this.p&&!this.g.getProgramParameter(this.w,this.ex.COMPLETION_STATUS_KHR);i++)await new Promise(r=>setTimeout(r,20));try{this.programm()}catch(e){console.warn(e.message)}return this.kann}
 programm(){if(this.p)return this.p;this.vor();const g=this.g,p=this.w;if(!g.getProgramParameter(p,g.LINK_STATUS)){this.kann=false;throw Error('packen: '+g.getProgramInfoLog(p))}this.u={};for(const k of['t','stufe','srgb','gr'])this.u[k]=g.getUniformLocation(p,k);return this.p=p}
 // leere gepackte Reihe (n Lagen) oder, mit n = 0, ein einzelnes Bild. Liefert das rohe WebGL-Bild, gebunden
 neu(w,h,n,srgb){const g=this.g,z=n?g.TEXTURE_2D_ARRAY:g.TEXTURE_2D,x=g.createTexture(),l=Math.floor(Math.log2(Math.max(w,h)))+1;g.bindTexture(z,x);if(n)g.texStorage3D(z,l,this.format(srgb),w,h,n);else g.texStorage2D(z,l,this.format(srgb),w,h);return x}
 // Zwischenbild in der Groesse der Vorlage, ungepackt, mit allen Mipstufen
 vorlage(w,h,srgb){const g=this.g,k=w+'x'+h+(srgb?'s':'');let v=this.zw[k];if(!v){v=this.zw[k]={w,h,srgb,l:Math.floor(Math.log2(Math.max(w,h)))+1,x:g.createTexture()};g.bindTexture(g.TEXTURE_2D,v.x);g.texStorage2D(g.TEXTURE_2D,v.l,srgb?g.SRGB8_ALPHA8:g.RGBA8,w,h);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST_MIPMAP_NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST)}else g.bindTexture(g.TEXTURE_2D,v.x);return v}
 // b: Bild oder Streifen ab Zeile y
 lege(v,b,y=0){const g=this.g;g.bindTexture(g.TEXTURE_2D,v.x);g.texSubImage2D(g.TEXTURE_2D,0,0,y,b.width,b.height,g.RGBA,g.UNSIGNED_BYTE,b)}
 mip(v){const g=this.g;g.bindTexture(g.TEXTURE_2D,v.x);g.generateMipmap(g.TEXTURE_2D)}
 // Stufe s der Vorlage packen und in Lage i von x legen (i < 0: einzelnes Bild). nach: Stufe im Ziel, falls die Vorlage kleiner ist. y0, yn: nur ein Streifen, in Zeilen (durch 4 teilbar)
 stufe(v,s,x,i,nach=s,y0=0,yn=0,e=null){const g=this.g,w=Math.max(1,v.w>>s),H=Math.max(1,v.h>>s),h=yn?Math.min(yn,H-y0):H,bw=Math.ceil(w/4),bh=Math.ceil(h/4),b0=y0>>2,n=bw*bh*16,f=this.format(v.srgb);this.programm();
  const B=Math.max(1024,v.w>>2,v.h>>2);if(!this.r||this.rg<B){if(this.r){g.deleteTexture(this.r);g.deleteFramebuffer(this.f)}this.rg=B;this.r=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.r);g.texStorage2D(g.TEXTURE_2D,1,g.RGBA32UI,B,B);this.f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,this.f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,this.r,0);this.va??=g.createVertexArray()}
  if(!e&&!(this.bg>=B)){this.b??=g.createBuffer();g.bindBuffer(g.PIXEL_PACK_BUFFER,this.b);g.bufferData(g.PIXEL_PACK_BUFFER,B*B*16,g.STREAM_COPY);g.bindBuffer(g.PIXEL_PACK_BUFFER,null);this.bg=B}
  g.bindFramebuffer(g.FRAMEBUFFER,this.f);for(const k of[g.BLEND,g.DEPTH_TEST,g.STENCIL_TEST,g.SCISSOR_TEST,g.CULL_FACE,g.RASTERIZER_DISCARD,g.SAMPLE_ALPHA_TO_COVERAGE])g.disable(k);g.colorMask(true,true,true,true);g.viewport(0,b0,bw,bh);g.useProgram(this.p);g.bindVertexArray(this.va);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,v.x);g.bindSampler(0,null);
  g.uniform1i(this.u.t,0);g.uniform1i(this.u.stufe,s);g.uniform1i(this.u.srgb,v.srgb?1:0);g.uniform2i(this.u.gr,w,H);g.drawArrays(g.TRIANGLES,0,3);
  // vom Ziel in den Puffer und aus dem Puffer in die Textur. Unter Windows liest der Browser den Puffer dafuer auf dem Prozessor: gleich hintereinander
  // wartet alles auf die Karte. Mit e (Ring) kommt der zweite Teil deshalb erst, wenn die Karte fertig ist (raeume)
  g.pixelStorei(g.PACK_ALIGNMENT,4);g.pixelStorei(g.PACK_ROW_LENGTH,0);const pb=e?e.b:this.b,po=e?e.o:0;g.bindBuffer(g.PIXEL_PACK_BUFFER,pb);g.readPixels(0,b0,bw,bh,g.RGBA_INTEGER,g.UNSIGNED_INT,po);g.bindBuffer(g.PIXEL_PACK_BUFFER,null);g.bindFramebuffer(g.FRAMEBUFFER,null);
  const ab=()=>{g.bindBuffer(g.PIXEL_UNPACK_BUFFER,pb);if(i<0){g.bindTexture(g.TEXTURE_2D,x);g.compressedTexSubImage2D(g.TEXTURE_2D,nach,0,y0,w,h,f,n,po)}else{g.bindTexture(g.TEXTURE_2D_ARRAY,x);g.compressedTexSubImage3D(g.TEXTURE_2D_ARRAY,nach,0,y0,i,w,h,1,f,n,po)}g.bindBuffer(g.PIXEL_UNPACK_BUFFER,null)};if(e){e.o+=n;e.L.push(ab)}else ab();g.bindVertexArray(null);this.anzahl++}
 // ganzes Bild b in Lage i; ist es um eine ganze Zahl von Stufen kleiner als das Ziel (W), bleiben dessen grosse Stufen leer. Liefert die erste gefuellte
 lage(x,i,b,srgb,W=b.width){const v=this.vorlage(b.width,b.height,srgb),d=Math.round(Math.log2(W/b.width));this.lege(v,b);this.mip(v);for(let s=0;s<v.l;s++)this.stufe(v,s,x,i,s+d);return d}
 // ein Platz im Ring: RING Byte, das reicht fuer RING Bildpunkte
 platz(){const g=this.g;if(!this.frei.length&&this.ringe>=24)this.raeume(1);let e=this.frei.pop();if(!e){e={b:g.createBuffer(),o:0,L:[]};g.bindBuffer(g.PIXEL_PACK_BUFFER,e.b);g.bufferData(g.PIXEL_PACK_BUFFER,RING,g.STREAM_COPY);g.bindBuffer(g.PIXEL_PACK_BUFFER,null);this.ringe++}return e}
 ab(e){e.s=this.g.fenceSync(this.g.SYNC_GPU_COMMANDS_COMPLETE,0);e.t=this.nr;this.off.push(e)}
 // Fertiges abholen, einmal je Bild. n: so viele auf jeden Fall, auch wenn die Karte noch rechnet. Liefert, ob etwas geschah (dann sind Bindungen verstellt)
 raeume(n=0){const g=this.g;let k=0;if(!n)this.nr++;while(this.off.length){const e=this.off[0];if(k>=n&&!(this.nr-e.t>10||g.getSyncParameter(e.s,g.SYNC_STATUS)===g.SIGNALED))break;this.off.shift();g.deleteSync(e.s);g.activeTexture(g.TEXTURE0);for(const f of e.L)f();e.L=[];e.o=0;this.frei.push(e);k++}return k>0}
 // dasselbe in kleinen Schritten [was, Millionen Bildpunkte], damit im laufenden Spiel kein Bild stockt: die Vorlage liegt schon (lege)
 schritte(v,x,i){const m=v.w*v.h/1e6,L=[[()=>this.mip(v),m*.05]],dazu=(f,k)=>L.push([()=>{const e=this.platz();f(e);this.ab(e)},k]);for(let s=0;s<v.l;s++){const w=v.w>>s,h=v.h>>s,z=Math.floor(RING/Math.max(4,w)/4)*4;if(h>z)for(let y=0;y<h;y+=z)dazu(e=>this.stufe(v,s,x,i,s,y,z,e),w*z/1e6);else if(w>256)dazu(e=>this.stufe(v,s,x,i,s,0,0,e),w*h/1e6);else{dazu(e=>{for(let q=s;q<v.l;q++)this.stufe(v,q,x,i,q,0,0,e)},.09);break}}return L}
 // jede Stufe einmal anfassen: erst dann belegt und leert der Browser den Speicher wirklich. Bei 4K haelt das alles an, deshalb im Ladebildschirm
 belege(x,w,srgb){const g=this.g,f=this.format(srgb),n=new Uint8Array(16);g.bindTexture(g.TEXTURE_2D_ARRAY,x);for(let s=0;w>>s;s++){const q=Math.min(4,w>>s);g.compressedTexSubImage3D(g.TEXTURE_2D_ARRAY,s,0,0,0,q,q,1,f,n)}}
 // Vorlagen wegwerfen, sobald alles geladen ist
 leere(){const g=this.g;this.raeume(1e9);for(const e of this.frei)g.deleteBuffer(e.b);this.frei=[];this.ringe=0;for(const k in this.zw)g.deleteTexture(this.zw[k].x);this.zw={};if(this.r){g.deleteTexture(this.r);g.deleteFramebuffer(this.f);g.deleteBuffer(this.b);this.r=this.f=this.b=null;this.rg=this.bg=0}}
}
