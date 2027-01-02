// Haar fuer die Ferne (V23): aus schar.js herausgeloest, damit auch einzelne Figuren und Tiere es nutzen
import {T} from './kern.js';
// Nur jede n-te Straehne, dafuer breiter. Eine Straehne beginnt mit zwei Punkten an der Wurzel (huv.y 0), danach folgen Paare links und rechts
export function duenn(g,n=6,breit=2.1){return g.userData.duenn??=(()=>{
 const u=g.attributes.huv.array,p=g.attributes.position.array,z=g.attributes.position.count,I=g.index.array,neu=new Int32Array(z).fill(-1),L=[];let s=-1,nimm=false;
 for(let i=0;i<z;i++){if(!u[i*4+1]&&(!i||u[i*4-3])){s++;nimm=Math.imul(s+1,2654435761)>>>0<4294967296/n}if(nimm){neu[i]=L.length;L.push(i)}}
 const G=new T.BufferGeometry,fertig=new Map;
 for(const k in g.attributes){const a=g.attributes[k];if(fertig.has(a)){G.setAttribute(k,fertig.get(a));continue}
  const A=new a.array.constructor(L.length*a.itemSize);L.forEach((i,j)=>{for(let q=0;q<a.itemSize;q++)A[j*a.itemSize+q]=a.array[i*a.itemSize+q]});
  const b=new T.BufferAttribute(A,a.itemSize,a.normalized);fertig.set(a,b);G.setAttribute(k,b)}
 const P=G.attributes.position.array;
 for(let j=0;j+1<L.length;j++){const a=L[j],b=a+1;if(L[j+1]!==b||u[a*4+1]!==u[b*4+1])continue;
  for(let q=0;q<3;q++){const m=(p[a*4+q]+p[b*4+q])/2;P[j*4+q]=Math.max(-32767,Math.min(32767,m+(p[a*4+q]-m)*breit));P[(j+1)*4+q]=Math.max(-32767,Math.min(32767,m+(p[b*4+q]-m)*breit))}j++}
 const J=[];for(let i=0;i<I.length;i+=3)if(neu[I[i]]>=0&&neu[I[i+1]]>=0&&neu[I[i+2]]>=0)J.push(neu[I[i]],neu[I[i+1]],neu[I[i+2]]);
 G.setIndex(new T.BufferAttribute(L.length<65536?Uint16Array.from(J):Uint32Array.from(J),1));G.boundingSphere=g.boundingSphere;return G})()}
// Die beiden groben Stufen eines Koerpers ausduennen. Eine Jaegerin hatte zwischen 8 und 22 m noch 88.000 Haardreiecke, dahinter 29.000, bei einem Kopf von ein paar Bildpunkten
export function fernhaar(H){if(!(H?.length>3))return;const h=[...H];for(const[l,n,b]of[[2,2,1.5],[3,3.5,1.9]])if(h[l]&&h[l]!==h[l-1]){const g=duenn(h[l],n,b);g.userData.je=n;H[l]=g}}
