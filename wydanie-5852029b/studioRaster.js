import * as T from './three.js'
// Depth-tested fallback for the garage only. Interpolate the studio lighting
// across shared vertices, then resolve the supersampled frame in the browser.
const {min,max,abs,round,ceil,floor,pow}=Math
let depth,image,points=new Float32Array(0)
const textures=new WeakMap()
export function renderStudio(ctx,root,cam,W,H){
 if(!image||image.width!==W||image.height!==H){
  image=ctx.createImageData(W,H);depth=new Float32Array(W*H)
 }
 const out=image.data;out.fill(0);depth.fill(2)
 root.updateMatrixWorld();cam.updateMatrixWorld()
 const projection=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
 const normal=new T.Matrix3(),p=new T.Vector3(),n=new T.Vector3(),view=new T.Vector3()
 const tint=new T.Color(),light=new T.Vector3(-.44,.84,.31).normalize()
 root.traverseVisible(o=>{
  if(!o.isMesh)return
  const geo=o.geometry,{position,normal:norm,uv}=geo.attributes,idx=geo.index.array,m=o.material
  const count=position.count,metal=m.metalness||0,body=m.userData.enamel,glass=m.userData.window
  if(points.length<count*6)points=new Float32Array(count*6)
  const v=points
  normal.getNormalMatrix(o.matrixWorld)
  let tex
  if(m.map){
   const src=m.map.image,prev=textures.get(m.map)
   tex=prev?.version===m.map.version?prev:src.getContext('2d').getImageData(0,0,src.width,src.height)
   tex.version=m.map.version;textures.set(m.map,tex)
  }
  tint.copy(m.color).convertLinearToSRGB()
  for(let i=0,k=0;i<count;i++,k+=6){
   p.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld)
   const height=p.y
   view.subVectors(cam.position,p).normalize()
   p.applyMatrix4(projection)
   v[k]=(1+p.x)*W*.5;v[k+1]=(1-p.y)*H*.5;v[k+2]=p.z
   if(tex){v[k+3]=uv.getX(i);v[k+4]=uv.getY(i);continue}
   n.fromBufferAttribute(norm,i).applyNormalMatrix(normal)
   if(n.dot(view)<0)n.negate()
   const facing=n.dot(view),edge=1-facing,rx=2*facing*n.x-view.x,ry=2*facing*n.y-view.y
   const diffuse=.58+.36*max(0,n.dot(light))+.13*n.y
   const band=max(0,1-abs(ry-.44-.13*rx)*5.7)
   const reflection=(body||glass?1:metal)*(.19*max(0,ry)+.35*band*band+.27*pow(edge,3)+.19*max(0,1-abs(ry+.21)*12))
   const ao=m.emissiveIntensity&&m.emissive?.getHex()?.93:clampLight(height)*diffuse
   let r=tint.r,g=tint.g,b=tint.b
   if(m.userData.chameleon){r=.05+.71*edge**2;g=.75*(1-edge);b=.63+.33*edge}
   v[k+3]=255*(ao*r+reflection*.79)
   v[k+4]=255*(ao*g+reflection*.91)
   v[k+5]=255*(ao*b+reflection)
  }
  for(let j=0;j<idx.length;j+=3){
   const a=idx[j]*6,b=idx[j+1]*6,c=idx[j+2]*6
   const x=v[a],y=v[a+1],bx=v[b],by=v[b+1],cx=v[c],cy=v[c+1]
   const det=(bx-x)*(cy-y)-(cx-x)*(by-y)
   if(abs(det)<.001||v[a+2]<-1||v[b+2]<-1||v[c+2]<-1)continue
   const x0=max(0,ceil(min(x,bx,cx))),x1=min(W-1,floor(max(x,bx,cx)))
   const y0=max(0,ceil(min(y,by,cy))),y1=min(H-1,floor(max(y,by,cy)))
   if(x1<x0||y1<y0)continue
   const du=(cy-y)/det,dv=(y-by)/det,eu=(x-cx)/det,ev=(bx-x)/det
   for(let row=y0;row<=y1;row++){
    let u=(x0-x)*du+(row-y)*eu,w=(x0-x)*dv+(row-y)*ev
    for(let col=x0,index=row*W+x0;col<=x1;col++,index++,u+=du,w+=dv){
     if(u<-.00001||w<-.00001||u+w>1.00001)continue
     const f=1-u-w,z=f*v[a+2]+u*v[b+2]+w*v[c+2]
     if(z>=depth[index])continue
     const t=index*4
     const r=f*v[a+3]+u*v[b+3]+w*v[c+3],g=f*v[a+4]+u*v[b+4]+w*v[c+4]
     if(tex){
      const offset=4*(round(r*(tex.width-1))+round((1-g)*(tex.height-1))*tex.width)
      if(tex.data[offset+3]<98)continue
      out[t]=tex.data[offset];out[t+1]=tex.data[offset+1];out[t+2]=tex.data[offset+2]
     }else{
      out[t]=r;out[t+1]=g;out[t+2]=f*v[a+5]+u*v[b+5]+w*v[c+5]
     }
     out[t+3]=255;depth[index]=z
    }
   }
  }
 })
 ctx.putImageData(image,0,0)
}
function clampLight(h){return min(1,.55+max(0,h)*1.58)}
