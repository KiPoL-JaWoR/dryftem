import * as T from './three.js'
const {cos,sin,min,max,PI}=Math
export function crashArt(scene){
 const group=new T.Group();scene.add(group)
 const mat=new T.MeshBasicMaterial(),m=new T.Object3D(),color=new T.Color()
 const pool=[new T.BoxGeometry(),new T.TorusGeometry(.292,.108,7,16),new T.SphereGeometry(1,7,5)].map((g,i)=>{
  const mesh=new T.InstancedMesh(g,i===2?new T.MeshBasicMaterial({transparent:true,opacity:.22,depthWrite:false}):mat,i?32:190)
  // Allocate the colours now, so the shader is ready before the first impact.
  mesh.setColorAt(0,color)
  mesh.count=0;mesh.frustumCulled=false;group.add(mesh);return mesh
 })
 function part(i,x,y,z,w,h,d,rot,ry,rz,tint){
  const mesh=pool[i],n=mesh.count
  if(n>=mesh.instanceMatrix.count)return
  m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(rot,ry,rz);m.updateMatrix()
  mesh.setMatrixAt(n,m.matrix);mesh.setColorAt(n,color.set(tint));mesh.count++
 }
 let wire=null,current=null,seen
 function clear(){group.visible=false;if(wire)wire.visible=false}
 function draw(stage,state,pose,d,on,debug){
  clear()
  if(stage!==current||debug&&seen!==state.fallen){
   seen=state.fallen
   if(wire){scene.remove(wire);wire.geometry.dispose();wire.material.dispose();wire=null}
   current=stage
  }
  if(!stage)return
  const {clock:t,fallen,events}=state
  if(debug&&!wire){
   const lines=[]
   for(const o of stage.objects){
    if(o.id!=null&&fallen[o.id])continue
    const c=o.c??1,s=o.s??0
    const points=o.r?Array.from({length:16},(_,i)=>[o.r*cos(i*PI/8),o.r*sin(i*PI/8)]):[[-o.w,-o.l],[o.w,-o.l],[o.w,o.l],[-o.w,o.l]]
    const vec=([x,z])=>new T.Vector3(o.x+x*c-z*s,.13,o.z+z*c+x*s)
    points.forEach((p,i)=>lines.push(vec(p),vec(points[(i+1)%points.length])))
   }
   wire=new T.LineSegments(new T.BufferGeometry().setFromPoints(lines),new T.LineBasicMaterial({color:0x50ffab,depthTest:false,transparent:true}));wire.renderOrder=99;scene.add(wire)
  }
  if(wire)wire.visible=debug
  for(const o of stage.props){
   const hit=on&&fallen[o.id],g=o.g
   g.position.set(o.x,0,o.z);g.rotation.set(0,-o.a,0);g.visible=true
   if(!hit)continue
   const age=max(0,t-hit.t),r=min(1,age*1.35)
   if(o.kind==='latarnia'){
    g.rotation.order='YXZ';g.rotation.y=Math.atan2(hit.dx,hit.dz);g.rotation.x=1.55*r*r
   }else if(o.kind==='opony')g.visible=false
   else{
    const dist=hit.speed*(1-Math.exp(-age*1.6))
    g.position.set(o.x+hit.dx*dist,.17*r+2.6*r*(1-r),o.z+hit.dz*dist)
    g.rotation.set(4.71*r,3*r,0);g.visible=age<8
   }
  }
  if(!on)return
  group.visible=true
  for(const p of pool)p.count=0
  for(const e of events){
   const a=t-e.at
   if(a<0||a>8)continue
   const travel=1-Math.exp(-a*1.9)
   if(e.scatter&&e.kind==='opony')for(let j=0;j<4;j++){
    const dx=2.1*sin(j*6.9)-e.nx*3,dz=2.1*cos(j*4)-e.nz*3
    part(1,e.cx+travel*dx,.39+Math.abs(sin(a*6+j)) * Math.exp(-a*1.7),e.cz+travel*dz,1,1,1,0,Math.atan2(dx,dz)+PI/2,a*8,j===2?0xeeeeee:0x191925)
   }
   for(let j=0;j<4;j++)if(e.lost&(1<<j)){
    const mirror=j>=2
    const x=e.cx+travel*(e.nx*1.9+cos(j*3)),z=e.cz+travel*(e.nz*1.9+sin(j*3))
    const y=.12+Math.abs(sin(1.4+a*7))*Math.exp(-a*2)*(mirror?1.32:.78)
    part(0,x,y,z,mirror?.22:1.64,mirror?.14:.24,.19,travel*3.14,-e.yaw+travel*2,0,e.color)
   }
   if(a<1.6)for(let j=0;j<(e.scrape?7:15);j++){
    const spark=e.scrape||j%3===0,glass=e.glass&&j%3===1
    const x=e.cx+(e.nx*2+sin(j*39)*2)*travel,z=e.cz+(e.nz*2+cos(j*21)*2)*travel
    const y=max(.025,(spark?.08:.6)+a*(1.3+j%5)-5*a*a)
    if(spark&&y<.03)continue
    part(0,x,y,z,spark?.018:.062,spark?.028:.038,spark?.32:.08,a*j,j,a*8,spark?0xffbe35:glass?0xc0eaff:0x24283a)
   }
  }
  if(d?.leak){
   const [x,,z,angle]=pose
   for(let i=0;i<18;i++){
    const u=(i/18+t*.72)%1,r=.07+.27*u
    part(2,x+sin(angle)*1.6+sin(i*4+u)*r,.78+u*1.45,z-cos(angle)*1.6+u*.44,r,r,r,0,0,0,0xeafaff)
   }
   for(const e of events)if(e.z< -1.65&&e.impact>=38)part(2,e.cx,.021,e.cz,.88,.014,.61,0,0,0,0x27dbb4)
  }
  for(const mesh of pool){
   mesh.visible=mesh.count>0
   if(mesh.visible){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
  }
 }
 return {draw,clear}
}
