// Unpacks the stored scenes: geometry, light, images.
import * as T from 'three';
export const gun=async(u,on)=>{const r=await fetch(u);if(!r.ok)throw new Error(u+' '+r.status);const n=+r.headers.get('content-length')||0;let got=0;const s=r.body.pipeThrough(new TransformStream({transform(c,k){got+=c.length;on&&on(got,n);k.enqueue(c)}}));const b=new Uint8Array(await new Response(s).arrayBuffer());if(b[0]!==31||b[1]!==139)return b;return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())}; // some hosts unpack it for us
function col(B,r,Ty){const {o,n,k,w,d}=r,A=new Ty(n*k),U=w===1?new Uint8Array(A.buffer):w===2?new Uint16Array(A.buffer):new Uint32Array(A.buffer);let p=o;
  for(let c=0;c<k;c++){for(let b=0;b<w;b++,p+=n){const sh=8*b;if(b===0)for(let i=0,j=c;i<n;i++,j+=k)U[j]=B[p+i];else for(let i=0,j=c;i<n;i++,j+=k)U[j]|=B[p+i]<<sh}
    if(d){let a=0;if(w===1)for(let i=0,j=c;i<n;i++,j+=k){a=(a+U[j])&255;U[j]=a}else for(let i=0,j=c;i<n;i++,j+=k){const z=U[j];a+=(z>>>1)^-(z&1);U[j]=a}}}return A}
export const planes=(B,o,n)=>{const A=new Uint32Array(n);for(let i=0;i<n;i++)A[i]=(B[o+i]|B[o+n+i]<<8|B[o+2*n+i]<<16|B[o+3*n+i]<<24)>>>0;return A};
export const hdr=(A,w,h)=>{const t=new T.DataTexture(A,w,h,T.RGBFormat,T.UnsignedInt5999Type);t.internalFormat='RGB9_E5';t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t};
// phones have little graphics memory: colour images at most 1024, bump images 512
const SMALL=!new URLSearchParams(location.search).has('hi')&&(matchMedia('(pointer:coarse)').matches||innerWidth<760);
const TX={};
export const tex=n=>TX[n]??=(async()=>{const r=await fetch(`data/tex/${n}.webp`);if(!r.ok)throw new Error('image '+n);const b=await r.blob(),o={imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'},cap=n.endsWith('_c')?SMALL?1024:2048:SMALL?512:1024;let im=await createImageBitmap(b,o);const k=cap/Math.max(im.width,im.height);if(k<1){const w=Math.round(im.width*k),h=Math.round(im.height*k);im.close();im=await createImageBitmap(b,{...o,resizeWidth:w,resizeHeight:h,resizeQuality:'high'})}const t=new T.Texture(im);t.onUpdate=()=>{im.close();t.onUpdate=null};t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.colorSpace=n.endsWith('_c')?T.SRGBColorSpace:T.NoColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;return t})();
export async function images(mats){const o={};await Promise.all(Object.values(mats).flatMap(d=>[d.c&&d.c+'_c',d.n&&d.n+'_n'].filter(Boolean)).map(async n=>{o[n]=await tex(n)}));return o}
const FREE=function(){this.array=null}; // the graphics card has its own copy
export async function pack(name,on){
  const J=await(await fetch(`data/${name}/scene.json`)).json(),[B,L,TXs]=await Promise.all([gun(`data/${name}/geo.bin`,on),J.lm?gun(`data/${name}/light.bin`,on):null,images(J.mats)]);
  let LM=null;if(J.lm){let o=0;LM=J.lm.map(n=>{const t=hdr(planes(L,o,n*n),n,n);o+=n*n*4;return t})}
  const geos=J.meshes.map(m=>{const g=m.inst?new T.InstancedBufferGeometry:new T.BufferGeometry,at=(n,A,k,nm)=>g.setAttribute(n,new T.BufferAttribute(A,k,nm).onUpload(FREE));at('position',col(B,m.p,Uint16Array),3,true);at('nrm',col(B,m.n,Int16Array),2,true);at('uv0',col(B,m.u,Uint16Array),2,true);if(m.t)at('tint',col(B,m.t,Uint8Array),4,true);if(m.l2)at('uv2',col(B,m.l2,Uint16Array),2,true);if(m.a){at('la',col(B,m.a,Uint8Array),4,true);at('lb',col(B,m.b,Uint8Array),4,true);at('lc',col(B,m.c,Uint8Array),4,true)}
    let I=col(B,m.i,Uint32Array);if(m.nv<65536)I=Uint16Array.from(I);g.setIndex(new T.BufferAttribute(I,1).onUpload(FREE));if(m.inst){const M=new Float32Array(m.inst.flat()),ib=new T.InstancedInterleavedBuffer(M,16);for(let k=0;k<4;k++)g.setAttribute('i'+k,new T.InterleavedBufferAttribute(ib,4,k*4));g.instanceCount=m.inst.length}return g});
  return{J,TX:TXs,LM,geos}}
