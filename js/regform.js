// Schattiererteil der Gesichtsregungen (regung.js). Eigene Datei, weil tier.js ihn beim Bau der Stoffe braucht und regung.js wiederum tier.js
import {T} from './kern.js';
export const BREIT=1024;
export const REG_V=`attribute float regV;uniform vec4 uForm[2];uniform highp sampler2D tForm;uniform float uFormH;
/* Weg und Flaechenrichtung aller Formen, die gerade wirken */void regung(inout vec3 R,inout vec3 nT){int i=int(regV+.5);if(i<1||uFormH<.5)return;int x=i%${BREIT},y=i/${BREIT},h=int(uFormH);for(int k=0;k<8;k++){float w=uForm[k>>2][k&3];if(abs(w)>.004){R+=w*texelFetch(tForm,ivec2(x,y+h*k),0).xyz;nT+=w*texelFetch(tForm,ivec2(x,y+h*(k+8)),0).xyz;}}}`;
export const regWerte=()=>({uForm:{value:[new T.Vector4,new T.Vector4]},tForm:{value:null},uFormH:{value:0}});
