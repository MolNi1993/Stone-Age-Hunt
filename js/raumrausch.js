// Rauschen im Raum: ein Wuerfel aus 64 x 64 x 64 Punkten, an allen Seiten nahtlos, einmal gerechnet (etwa 60 ms). r: weiche Schwaden, g: feine, ausgefranste Kanten
import {T} from './kern.js';
let t=null;
export function raumrausch(){if(t)return t;const N=64,A=new Float32Array(N*N*N),B=new Float32Array(N*N*N);
 const lage=(Z,f,a,s,grat)=>{const g=new Float32Array(f*f*f);let q=s*7919+f*131+1;for(let i=0;i<g.length;i++){q=(Math.imul(q^q>>>15,2246822519)+i*3266489917)>>>0;q^=q>>>13;g[i]=(Math.imul(q,2654435761)>>>0)/4294967296}
  const I=new Int32Array(N),J=new Int32Array(N),W=new Float32Array(N);for(let i=0;i<N;i++){const x=i*f/N,k=Math.floor(x),r=x-k;I[i]=k;J[i]=(k+1)%f;W[i]=r*r*r*(r*(r*6-15)+10)}
  let o=0;for(let z=0;z<N;z++){const z0=I[z]*f*f,z1=J[z]*f*f,wz=W[z];for(let y=0;y<N;y++){const a0=z0+I[y]*f,a1=z0+J[y]*f,b0=z1+I[y]*f,b1=z1+J[y]*f,wy=W[y];for(let x=0;x<N;x++,o++){const i=I[x],j=J[x],w=W[x],p=g[a0+i]+(g[a0+j]-g[a0+i])*w,r=g[a1+i]+(g[a1+j]-g[a1+i])*w,u=g[b0+i]+(g[b0+j]-g[b0+i])*w,v=g[b1+i]+(g[b1+j]-g[b1+i])*w,m=p+(r-p)*wy,n=u+(v-u)*wy,e=m+(n-m)*wz;Z[o]+=a*(grat?1-Math.abs(2*e-1):e)}}}};
 lage(A,4,.52,1);lage(A,8,.27,2);lage(A,16,.14,3);lage(A,32,.07,4);lage(B,8,.5,5,1);lage(B,16,.3,6,1);lage(B,32,.2,7,1);
 const D=new Uint8Array(N*N*N*2),str=(Z,k)=>{let a=1e9,b=-1e9;for(const v of Z){if(v<a)a=v;if(v>b)b=v}for(let i=0;i<Z.length;i++)D[i*2+k]=Math.round((Z[i]-a)/(b-a)*255)};str(A,0);str(B,1);
 t=new T.Data3DTexture(D,N,N,N);t.format=T.RGFormat;t.type=T.UnsignedByteType;t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.unpackAlignment=2;t.needsUpdate=true;return t}
