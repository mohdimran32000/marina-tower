// The sky at any minute between 16:45 and 20:30: seven physically worked-out skies blended, thin cloud added, plus the sun, the lamps' switch-on and the camera's exposure.
import * as T from 'three';import {G,mat} from './glsl.js';import {gun,planes,hdr} from './load.js';
const lerp=(a,b,t)=>a+(b-a)*t,cv=(P,x)=>{let i=0;while(i<P.length-2&&x>P[i+1][0])i++;const a=P[i],b=P[i+1],t=Math.min(1,Math.max(0,(x-a[0])/(b[0]-a[0])));return a.slice(1).map((v,k)=>lerp(v,b[k+1],t))};
const SUN=[[16.75,15,9.6,5.2],[17.1667,11,5.3,2.05],[17.4167,5.6,1.75,.42],[17.55,1.1,.24,.04],[17.60,0,0,0],[21,0,0,0]]; // colour and strength of direct sun
const EXPO=[[16.75,.21],[17.1667,.31],[17.4167,.52],[17.5833,.92],[17.8333,2.9],[18.1667,5.2],[18.6667,6.3],[20.5,6.6]];
const LAMP=[[16.75,.12],[17.4167,.13],[17.5833,.17],[17.8333,.30],[18.1667,.34],[20.5,.33]];
const GLOW=[[16.75,0,0,0],[17.8333,0,0,0],[18.1667,.0030,.0022,.0016],[18.6667,.0050,.0033,.0022],[20.5,.0050,.0032,.0021]]; // the city's own light in the night air
export class Sky{
  async load(){this.J=await(await fetch('data/sky/sky.json')).json();const B=await gun('data/sky/sky.bin'),n=512*256;this.K=this.J.t.map((_,i)=>hdr(planes(B,i*n*4,n),512,256));this.K.forEach(t=>{t.wrapS=T.RepeatWrapping});
    this.rt=new T.WebGLRenderTarget(1024,512,{type:T.HalfFloatType,format:T.RGBAFormat,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,wrapS:T.RepeatWrapping});G.uSky.value=this.rt.texture;
    this.m=new T.ShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,uniforms:{A:{value:null},B:{value:null},a:{value:0},b:{value:0},uS:G.uSun,uC:{value:new T.Vector3},gl:{value:new T.Vector3},st:{value:0},me:{value:1}},vertexShader:`out vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`precision highp float;in vec2 vU;layout(location=0) out vec4 o;uniform sampler2D A,B;uniform float a,b,st,me;uniform vec3 uS,uC,gl;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){float s=0.,w=.5;for(int i=0;i<6;i++){s+=n(p)*w;p=mat2(1.62,1.1,-1.1,1.62)*p+3.7;w*=.52;}return s;}
void main(){float la=(vU.y-.5)*3.14159265,lo=(vU.x-.5)*6.2831853;vec3 d=vec3(cos(la)*sin(lo),sin(la),-cos(la)*cos(lo));vec2 u=vec2(vU.x,max(vU.y,.5035));vec3 c=texture(A,u).rgb*a+texture(B,u).rgb*b;{float L=dot(c,vec3(.2126,.7152,.0722)),k=me*2.6;if(L>k){float z=k+(L-k)/(1.+(L-k)/(me*7.));c*=z/L;c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.18);c=max(c,0.);}}
 float y=max(d.y,0.);c+=gl*exp(-y*5.5)*2.4+gl.r*vec3(.16,.30,.72)*(.55+.45*exp(-y*2.));
 if(d.y>0.){vec2 p=d.xz/(d.y+.10);p=mat2(.86,.5,-.5,.86)*p;vec2 w=vec2(fb(p*.55+7.),fb(p*.55+19.))-.5;float k=fb(p*vec2(.34,1.25)+w*1.5),k2=fb(p*vec2(1.1,3.6)+w*2.4+31.);float cl=smoothstep(.40,.80,k*.80+k2*.30)*smoothstep(.02,.16,d.y)*(1.-smoothstep(.75,1.,d.y)*.5);float m=max(dot(d,uS),0.);vec3 lit=uC*(.10+.55*pow(m,3.)+1.1*pow(m,14.))*(.6+.6*k2);c=mix(c,c*.80+lit*1.35,cl*.72);}
 float s=h(floor(vec2(lo*cos(la),la)*260.));if(st>0.&&d.y>.12)c+=vec3(.9,.95,1.1)*step(.9986,s)*st*pow(h(vec2(s*91.,7.)),3.)*smoothstep(.12,.5,d.y);
 o=vec4(c,1.);}`});
    this.sc=new T.Scene;this.sc.add(new T.Mesh(new T.PlaneGeometry(2,2),this.m));this.sc.children[0].frustumCulled=false;this.oc=new T.OrthographicCamera(-1,1,1,-1,0,1);return this}
  set(R,t){const J=this.J,n=J.t.length;let i=0;while(i<n-2&&t>J.t[i+1])i++;let f=Math.min(1,Math.max(0,(t-J.t[i])/(J.t[i+1]-J.t[i])));
    const el=t<J.t[n-1]?lerp(J.el[i],J.el[i+1],f):-14,az=Math.atan2(-.592,-.786),e=Math.max(el,.25)*Math.PI/180;G.uSun.value.set(Math.sin(az)*Math.cos(e),Math.sin(e),Math.cos(az)*Math.cos(e));
    // brightness falls by powers of ten after sunset, so blend by ratio, not by amount
    const la=Math.log(J.mean[i][1]),lb=Math.log(J.mean[i+1][1]),tot=Math.exp(lerp(la,lb,f)),wa=(1-f)*tot/J.mean[i][1],wb=f*tot/J.mean[i+1][1],gl=cv(GLOW,t),su=cv(SUN,t);
    const u=this.m.uniforms;u.A.value=this.K[i];u.B.value=this.K[i+1];u.a.value=wa/J.mean[i][3];u.b.value=wb/J.mean[i+1][3];u.gl.value.set(...gl);u.me.value=tot;u.st.value=t>18?Math.min(1,(t-18)/.6)*.016:0;const aft=cv([[16.75,1,.62,.36],[17.1667,.95,.42,.17],[17.4167,.80,.26,.10],[17.5833,.46,.12,.07],[17.75,.10,.026,.022],[17.95,0,0,0],[21,0,0,0]],t),k=cv([[16.75,7],[17.1667,6],[17.4167,4.6],[17.6,2.6],[17.75,1.4],[21,1]],t)[0];u.uC.value.set(...aft).multiplyScalar(k);
    G.uSH.value.forEach((v,q)=>{for(let c=0;c<3;c++)v.setComponent(c,J.sh[i][q][c]*wa+J.sh[i+1][q][c]*wb);if(q===0)v.add(new T.Vector3(gl[0]*1.6,gl[0]*1.35,gl[0]*1.7).multiplyScalar(2.6));if(q===1)v.add(new T.Vector3(...gl).multiplyScalar(-.2))});
    G.uSunC.value.set(...su);G.uLamp.value=cv(LAMP,t)[0];G.uClock.value=t;this.exp=cv(EXPO,t)[0];R.setRenderTarget(this.rt);R.render(this.sc,this.oc);R.setRenderTarget(null)}
}
export function dome(){const m=new T.Mesh(new T.SphereGeometry(1,48,24),mat({side:T.BackSide,depthWrite:false,vertexShader:`uniform vec3 uCam;out vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*viewMatrix*vec4(position*3000.+uCam,1.);gl_Position=p.xyww;}`,fragmentShader:`precision highp float;in vec3 vD;layout(location=0) out vec4 o0;uniform sampler2D uSky;uniform vec3 uSun,uSunC;uniform float uClock;uniform vec4 uClip;
void main(){vec3 d=normalize(vD);vec2 u=vec2(.5+atan(d.x,-d.z)/6.2831853,max(.5+asin(clamp(d.y,-1.,1.))/3.14159265,.5035));vec3 c=textureLod(uSky,u,0.).rgb;float a=dot(d,uSun);c+=uSunC*(smoothstep(.99994,.99998,a)*60.+pow(max(a,0.),900.)*.5+pow(max(a,0.),90.)*.05);o0=vec4(min(c,vec3(400.)),1.);}`}));m.frustumCulled=false;m.renderOrder=9;return m}
