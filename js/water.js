// The canal and the sea: one flat sheet with moving ripples. It mirrors the real scene, stretched by the ripples the way lights stretch on water.
import * as T from 'three';import {G,LIB,mat} from './glsl.js';
export const WY=-3.2;
export function water(){const g=new T.PlaneGeometry(1,1);g.rotateX(-Math.PI/2);const m=new T.Mesh(g,mat({uniforms:{uPl:{value:1}},vertexShader:`out vec3 vP;void main(){vP=vec3(position.x*36000.,${WY.toFixed(2)},position.z*36000.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,fragmentShader:`${LIB}
in vec3 vP;layout(location=0) out vec4 o0;uniform sampler2D uRefl;uniform mat4 uReflM;uniform float uPl;
vec2 rip(vec2 p,float fw,out float lost){float t=uTime,f=.55,a=.42;vec2 g=vec2(0.);lost=0.;vec2 q=p+3.*vec2(vn(p*.05+t*.05),vn(p*.05+17.-t*.04));for(int i=0;i<9;i++){float an=float(i)*2.4+.5+.5*sin(float(i)*1.7);vec2 d=vec2(cos(an),sin(an));float k=smoothstep(2.6,.6,fw*f);g+=d*cos(dot(q,d)*f+t*sqrt(f*9.8)*.55+float(i)*1.3)*a*k;lost+=a*a*(1.-k*k)*.5;f*=1.55;a*=.80;q+=g*.25;}
 float fz=smoothstep(1.2,.2,fw*4.);g+=(vec2(vn(p*3.1+t*vec2(.6,.4)),vn(p*3.1+31.-t*vec2(.5,.7)))-.5)*.9*fz;return g*.030;}
void main(){if(uClip.y>0.)discard;vec3 V=uCam-vP;float L=length(V);V/=L;float nz=fract(ign(gl_FragCoord.xy)+uFr*.61803),n2=fract(ign(gl_FragCoord.yx+31.)+uFr*.7548);float fw=max(length(dFdx(vP.xz)),length(dFdy(vP.xz))),lo;float gust=.55+.75*vn(vP.xz*.013+uTime*.012);float sea=smoothstep(-420.,-700.,vP.x);float am=mix(.62,1.5,sea)*gust;vec2 g=rip(vP.xz,fw,lo)*am;
 // the ripples too small to draw become blur: pick a random one of them for each dot, the clean-up step averages them
 float sg=sqrt(lo+.10)*.026*am;vec2 j=sqrt(-2.*log(max(n2,1e-3)))*vec2(cos(nz*6.2831),sin(nz*6.2831))*sg;vec3 N=normalize(vec3(-g.x-j.x,1.,-g.y-j.y));float nv=max(dot(N,V),.02);vec3 R=reflect(-V,N);R.y=max(R.y,.012);R=normalize(R);float F=.02+.98*pow(1.-nv,5.);F=min(F,.86);
 vec3 rf=sky(R,1.);if(uPl>.5){float D=60.+L*.25;vec4 q=uReflM*vec4(vP+R*D,1.);vec2 s=q.xy/q.w*.5+.5;float ed=smoothstep(0.,.03,s.x)*smoothstep(1.,.97,s.x)*smoothstep(0.,.03,s.y)*smoothstep(1.,.97,s.y)*step(0.,q.w);rf=mix(rf,textureLod(uRefl,clamp(s,.002,.998),clamp(log2(1.+sg*70.),0.,3.)).rgb,ed);}
 vec3 body=mix(vec3(.012,.052,.055),vec3(.010,.036,.052),sea)*(shE(vec3(0,1,0))*1.0+uSunC*.18*max(uSun.y,0.)*3.);
 vec3 c=body*(1.-F)+rf*F;if(uSunC.x>0.){vec3 H=normalize(uSun+V);vec3 Ng=normalize(vec3(-g.x,1.,-g.y));float r=.13+.10*sqrt(lo)*am;float sh=shadow(vP,vec3(0,1,0),nz);c+=uSunC*sh*min(ggx(max(dot(Ng,H),0.),r)*.25/max(nv,.12),14.)*(.02+.98*pow(1.-max(dot(V,H),0.),5.))*PI*.55;}
 o0=vec4(min(haze(c,vP),vec3(80.)),1.);}`}));m.frustumCulled=false;m.renderOrder=3;return m}
