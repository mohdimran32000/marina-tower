// Turns a packed scene into drawable things: surfaces, shadows casters, clear glass, windows with rooms behind them.
import * as T from 'three';import {G,LIB,OCT,WAVE,BEND,mat} from './glsl.js';
const SWAY=`uniform float uTime;vec3 sway(vec3 P,float k){if(k<=0.)return vec3(0.);vec2 w=vec2(sin(uTime*1.05+P.x*.9+P.z*.7),cos(uTime*.87+P.z*1.1+P.x*.6))*.020+vec2(sin(uTime*2.7+P.y*4.+P.x*5.),cos(uTime*3.1+P.x*5.+P.y*3.))*.005;return vec3(w.x,-.3*abs(w.x),w.y)*k*1.6;}`;
const VERT=D=>`in vec2 nrm,uv0;${D.tint?'in vec4 tint;':''}${D.lm?'in vec2 uv2;out vec2 vL;':''}${D.vb?'in vec4 la,lb,lc;out vec3 vA,vB,vC;':''}${D.inst?'in vec4 i0,i1,i2,i3;':''}
uniform vec4 uU;uniform float uTS;uniform vec3 uTC;out vec3 vP,vN,vT;out vec2 vU;${D.inst?'out float vI;':''}${SWAY}${OCT}${D.own?WAVE+BEND:''}
void main(){vec4 p=vec4((mat3(uLo)*position)+uLoT,1.);vec3 n=oct(nrm);${D.inst?'mat4 I=mat4(i0,i1,i2,i3);p=I*p;n=mat3(I)*n;vI=fract(dot(i3.xyz,vec3(.137,.071,.193)));':''}${D.own?'p.xz=bend(p.xz);':''}vec3 P=(modelMatrix*p).xyz;${D.tint?'P+=sway(P,tint.a);vT=tint.rgb*uTS;':'vT=uTC;'}
vN=normalize(mat3(modelMatrix)*n);vU=uU.xy+uv0*uU.zw;${D.lm?'vL=uv2;':''}${D.vb?'vA=rgbe(la);vB=rgbe(lb);vC=rgbe(lc);':''}vP=P;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`.replace('mat3(uLo)*position','position*uLo').replace('in vec2 nrm','uniform vec3 uLo,uLoT;in vec2 nrm');
const HEAD=D=>`${LIB}in vec3 vP,vN,vT;in vec2 vU;${D.lm?'in vec2 vL;':''}${D.vb?'in vec3 vA,vB,vC;':''}${D.inst?'in float vI;':''}layout(location=0) out vec4 o0;uniform vec3 uCol,uEm,uTr;uniform vec4 uSc;uniform float uR,uMet,uSheen,uCoat,uNs,uF0;uniform sampler2D uC,uN,uL0,uL1,uL2;`;
const FRAG=D=>`${HEAD(D)}
void main(){if(dot(vec4(vP,1.),uClip)<0.)discard;float nz=fract(ign(gl_FragCoord.xy)+uFr*.61803);vec3 V=normalize(uCam-vP),Ng=normalize(vN);${D.two?'bool bk=dot(Ng,V)<0.;if(bk)Ng=-Ng;':'if(dot(Ng,V)<0.)Ng=normalize(Ng-V*dot(Ng,V)*1.02);'}
 vec3 al=uCol*vT;float ro=uR;vec3 N=Ng;${D.c?`vec4 tc=texture(uC,vU*uSc.x);${D.alpha?'if(tc.a<.42)discard;':''}al*=tc.rgb;`:''}
 ${D.n?'{vec3 tn=texture(uN,vU*uSc.y).xyz;ro*=tn.z;N=bumpN(vP,Ng,vU,(tn.xy*2.-1.)*uNs);}':''}ro=clamp(ro,.04,1.);
 ${D.lm?'float sv=lum(texture(uL0,vL).rgb);vec3 sb=texture(uL1,vL).rgb,il=texture(uL2,vL).rgb*uLamp;':D.vb?'float sv=lum(vA);vec3 sb=vB,il=vC*uLamp;':'float sv=.6;vec3 sb=vec3(0.),il=vec3(0.);'}
 ${D.own?'il*=1.+1.4*smoothstep(17.95,17.2,uClock);':'il*=litAt(.42);'}vec3 c=surf(vP,N,Ng,V,al,ro,uMet,uSheen,uCoat,uTr,uF0,sv,sb,il,nz);
 ${D.emit?'c+=uEm*uLamp*(.65+.35*max(dot(Ng,V),0.))*'+(D.own?'(1.+1.4*smoothstep(17.95,17.2,uClock))':'mix(litAt(.3),1.,.12)')+';':''}
 o0=vec4(min(haze(c,vP),vec3(80.)),1.);}`;
// windows of other buildings: a simple room behind each pane, lit or dark, with sky reflected in front
const WIN=D=>`${HEAD(D)}
void main(){if(dot(vec4(vP,1.),uClip)<0.)discard;vec3 V=normalize(uCam-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;float nz=fract(ign(gl_FragCoord.xy)+uFr*.61803);float id=floor(vT.r*997.)${D.inst?'+floor(vI*331.)':''};
 float fl=floor((vU.y+20.)/100.),h=vU.y-fl*100.${D.inst?';fl+=floor(vP.y/3.1)':''};float W=3.4+1.4*h21(vec2(id,3.)),H=3.1;vec2 q=vec2(vU.x/W,clamp(h/H,0.,.999));vec2 ce=vec2(floor(q.x),fl);vec2 f=vec2(fract(q.x)*W,q.y*H);float r1=h31(vec3(ce,id)),r2=h31(vec3(ce.yx+7.,id+3.)),r3=h31(vec3(ce,id+11.));
 vec3 T_=normalize(cross(vec3(0,1,0),N));vec3 d=vec3(dot(-V,T_),-V.y,max(dot(V,N),.02));float De=3.5+3.*r3;vec3 p=vec3(f,0.);vec3 t3=vec3(d.x>0.?(W-p.x)/d.x:-p.x/d.x,d.y>0.?(H-p.y)/d.y:-p.y/d.y,De/d.z);float t=min(t3.x,min(t3.y,t3.z));vec3 x=p+d*t;
 vec3 wc=mix(vec3(.80,.72,.62),mix(vec3(.52,.42,.34),vec3(.62,.70,.72),r3),step(.55,r2));vec3 rc=t==t3.y?(d.y>0.?vec3(.85):vec3(.42,.33,.25)):wc*(t==t3.z?1.:.78);
 if(t==t3.z){vec2 z=abs(x.xy-vec2(W*(.3+.4*r2),1.5));rc=mix(rc,vec3(r1,r2*.7,r3*.6)*.7,step(max(z.x*.7,z.y),.42));rc*=x.y<.75&&abs(x.x-W*.5)<W*.36?.55:1.;}
 float fall=exp(-x.z*.16);vec3 lc=mix(vec3(1.,.56,.25),vec3(1.,.80,.58),step(.80,r2)*.9);float far=smoothstep(180.,900.,length(vP-uCam));float gp=h31(vec3(floor(ce.x/2.),ce.y,id+41.));float bs=.17+.15*h21(vec2(id,17.)),on=litAt(.15+gp*1.9)*step(gp,bs),br=.16+.84*pow(h31(vec3(ce,id+23.)),2.6);on*=br*mix(1.,.72,far);
 vec3 gc=vT.g<.12?vec3(.86,.90,.92):vT.g<.38?vec3(.50,.74,1.08):vT.g<.62?vec3(.52,.86,.92):vT.g<.88?vec3(.82,.93,1.05):vec3(1.05,.80,.58);vec2 lp=x.xy-vec2(W*.5,H);float li=.55+1.6*exp(-dot(lp,lp)*.35);
 vec3 room=rc*(shE(N)*.10*fall+lc*on*li*uLamp*(.8+1.0*r3));
 float cu=step(.45,r3)*(1.-smoothstep(.0,.02,abs(f.x-W*(.5+.5*sign(r2-.5)))-W*(.18+.62*r2*r2)));vec3 cc=vec3(.82,.77,.69)*(shE(N)*.30+lc*on*uLamp*.62)*(.85+.15*sin(f.x*26.));room=mix(room,cc,cu*.85);
 float fw=fwidth(vU.x)/W;vec3 av=vec3(.45,.38,.30)*(shE(N)*.10+lc*on*uLamp*.95);room=mix(room,av,smoothstep(.25,1.1,fw));
 float nv=max(dot(N,V),.02);vec2 wo=(vec2(h31(vec3(ce,id+5.)),h31(vec3(ce,id+6.)))-.5)*.016;vec3 Nr=normalize(N+T_*wo.x+vec3(0.,wo.y,0.));float F=.09+.91*pow(1.-nv,5.);float sv=${D.vb?'lum(vA)':'.8'};vec3 R=reflect(-V,Nr);R.y=max(R.y,-.2);F=mix(F,1.,vT.g<.12?.05:.13);float fa=smoothstep(120.,420.,length(vP-uCam))*(1.-min(on,1.)*.7);vec3 g3=mix(gc,gc*gc,.8);vec3 c=room*mix(mix(gc,vec3(1.),.45),g3*.8,fa*.75)*(1.-F)+env(R,1.)*F*mix(gc,g3,fa*.6)*1.12*clamp(sv*2.2,.25,1.)+mix(gc*gc,g3,fa)*shE(N)*mix(.030,.050,fa);
 float ndl=dot(N,uSun);if(ndl>0.&&uSunC.x>0.){float sh=shadow(vP,N,nz);vec3 Hv=normalize(uSun+V);c+=uSunC*sh*(ggx(max(dot(Nr,Hv),0.),.10)*F*.25*ndl*PI+rc*.05*ndl*(1.-cu)+cu*vec3(.5,.46,.40)*ndl*.55);}
 o0=vec4(min(haze(c,vP),vec3(80.)),1.);}`;
const CLEAR=D=>`${HEAD(D)}
void main(){if(dot(vec4(vP,1.),uClip)<0.)discard;vec3 V=normalize(uCam-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;float nv=max(dot(N,V),0.),F=.05+.95*pow(1.-nv,5.);vec3 R=reflect(-V,N);R.y=max(R.y,-.3);vec3 c=env(R,.5)*F*1.3;vec3 H=normalize(uSun+V);c+=uSunC*ggx(max(dot(N,H),0.),.07)*F*.2;vec3 tn=uCol;float a=${D.cup?'.45':'.05'};c+=${D.cup?'tn*(shE(N)*.25+vec3(1.,.7,.42)*uLamp*.35)*a':'vec3(0.)'};float L=length(vP-uCam);c*=exp(-L/2300.*uHaze);o0=vec4(c,clamp(F*.8+a,0.,1.));}`;
const DEPTH=D=>`precision highp float;in vec2 vU;layout(location=0) out vec4 o0;${D.alpha?'uniform sampler2D uC;uniform vec4 uSc;':''}void main(){${D.alpha?'if(texture(uC,vU*uSc.x).a<.4)discard;':''}o0=vec4(gl_FragCoord.z);}`;
const DV=D=>VERT({...D,lm:0,vb:0}).replace('vN=normalize(mat3(modelMatrix)*n);','vN=n;');
export function build(P,opt={}){ // -> {main, clear, shad} groups
  const {J,TX,LM,geos}=P,main=new T.Group,clear=new T.Group,shad=new T.Group;
  J.meshes.forEach((m,i)=>{const d=J.mats[m.m]||{col:[1,1,1],r:.5},g=geos[i],cl=!!d.glass,win=!!d.win;
    const D={c:!!d.c,n:!!d.n,alpha:!!d.alpha,tint:!!m.t,lm:!!m.l2,vb:!!m.a,two:!!d.two,emit:!!d.emit,inst:!!m.inst,own:!!opt.own,cup:['amber','smoke'].includes(m.m)};
    const es=d.emit?Math.min(d.es||5,opt.esMax||60):0,V3=a=>new T.Vector3(...a),u={uLo:{value:V3(m.s)},uLoT:{value:V3(m.lo)},uU:{value:new T.Vector4(...m.ul,...m.us)},uTS:{value:m.ts||1},uTC:{value:V3(m.tc||[1,1,1])},uCol:{value:V3(d.col)},uEm:{value:V3(d.emit||[0,0,0]).multiplyScalar(m.m==='red'?90:es)},uTr:{value:V3(d.trans||[0,0,0])},uSc:{value:new T.Vector4(1/(d.sc||1),1/(d.sn||1),0,0)},uR:{value:d.r},uMet:{value:d.metal||0},uSheen:{value:d.sheen||0},uCoat:{value:d.coat||0},uNs:{value:d.ns||1},uF0:{value:d.trans?.028:.04},uFh:{value:opt.home||27},uC:{value:TX[d.c+'_c']||null},uN:{value:TX[d.n+'_n']||null},uL0:{value:LM?.[0]||null},uL1:{value:LM?.[1]||null},uL2:{value:LM?.[2]||null}};
    const put=(s,mt)=>{const o=new T.Mesh(g,mt);o.userData=m;o.frustumCulled=!m.inst||!opt.own;s.add(o);return o};
    {const b=new T.Box3(V3(m.lo),V3(m.lo).add(V3(m.s)));if(m.inst&&!opt.own){const q=new T.Box3,M=new T.Matrix4;m.inst.forEach(a=>q.union(b.clone().applyMatrix4(M.fromArray(a))));g.boundingBox=q.expandByScalar(.2)}else g.boundingBox=b;g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere)}
    const mt=mat({uniforms:u,vertexShader:VERT(D),fragmentShader:cl?CLEAR(D):win?WIN(D):FRAG(D),side:T.DoubleSide});
    if(cl){mt.transparent=true;mt.depthWrite=false;mt.blending=T.CustomBlending;mt.blendSrc=T.OneFactor;mt.blendDst=T.OneMinusSrcAlphaFactor;mt.blendSrcAlpha=T.ZeroFactor;mt.blendDstAlpha=T.OneFactor;put(clear,mt);return}
    const o=put(main,mt);if(D.alpha)o.renderOrder=2;if(!d.emit&&!opt.noShadow?.(m))put(shad,mat({uniforms:u,vertexShader:DV(D),fragmentShader:DEPTH(D),side:T.DoubleSide}));
  });return{main,clear,shad}}
