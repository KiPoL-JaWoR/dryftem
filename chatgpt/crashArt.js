import * as T from './three.js'
import {flight,hash} from './src/visual/HotEffects.js'
const {cos,sin,min,max,abs,PI}=Math
// Pressed bumper skin: a C-shaped section swept around the corners of the car.
function shell(){
 const section=[[-.5,.36],[-.44,.5],[-.12,.47],[.12,.5],[.4,.42],[.5,.2]],n=18,pos=[],idx=[]
 for(let i=0;i<=n;i++){
  const u=i/n*2-1,bend=-.95*abs(u)**5
  for(const [y,z] of section)pos.push(u*.5*(1-.03*abs(y)),y,z+bend)
 }
 const m=section.length
 for(let i=0;i<n;i++)for(let j=0;j<m-1;j++){const a=i*m+j,b=a+m;idx.push(a,b,a+1,b,b+1,a+1)}
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals()
 return g
}
// Jagged flake of plastic or glass, one unit across.
function flake(thick){
 const g=new T.ExtrudeGeometry(new T.Shape([[-.5,-.31],[.1,-.5],[.5,-.05],[.22,.42],[-.28,.33]].map(p=>new T.Vector2(...p))),{depth:thick,bevelEnabled:false})
 return g.translate(0,0,-thick/2)
}
const tyre=()=>new T.LatheGeometry([[.2,-.085],[.235,-.1],[.33,-.112],[.38,-.095],[.4,-.05],[.4,.05],[.38,.095],[.33,.112],[.235,.1],[.2,.085],[.2,-.085]].map(p=>new T.Vector2(...p)),30).rotateX(PI/2)
function blot(){
 const s=new T.Shape(),r=a=>.76+.13*sin(a*3+1)+.05*sin(a*5)
 for(let i=0;i<=72;i++){const a=i*PI/36;s[i?'lineTo':'moveTo'](cos(a)*r(a),sin(a)*r(a))}
 return new T.ShapeGeometry(s).rotateX(-PI/2)
}
export function crashArt(scene,hot=null){
 const group=new T.Group();scene.add(group)
 const mat=new T.MeshBasicMaterial(),m=new T.Object3D(),color=new T.Color(),P=[0,0,0]
 const make=(g,material,n)=>{
  const mesh=new T.InstancedMesh(g,material,n)
  // Allocate the colours now, so the shader is ready before the first impact.
  mesh.setColorAt(0,color)
  mesh.count=0;mesh.frustumCulled=false;group.add(mesh);return mesh
 }
 const pool=[new T.BoxGeometry(),new T.TorusGeometry(.292,.108,7,16),new T.SphereGeometry(1,7,5)].map((g,i)=>
  make(g,i===2?new T.MeshBasicMaterial({transparent:true,opacity:.22,depthWrite:false}):mat,i?32:190))
 // Remastered wreckage takes the light of the scene.
 const std=(roughness,metalness=0,more={})=>new T.MeshStandardMaterial({color:0xffffff,roughness,metalness,side:T.DoubleSide,...more})
 const BUMPER=3,MIRROR=4,PLASTIC=5,GLASS=6,TYRE=7,COOLANT=8
 if(hot)pool.push(
  make(shell(),std(.34),28),
  make(new T.SphereGeometry(.5,18,12),std(.3),28),
  make(flake(.09),std(.62),240),
  make(flake(.05),std(.06,.1,{envMapIntensity:1.8}),420),
  make(tyre(),std(.88),32),
  make(blot(),std(.05,0,{transparent:true,opacity:.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),14))
 function part(i,x,y,z,w,h,d,rot,ry,rz,tint){
  const mesh=pool[i],n=mesh.count
  if(n>=mesh.instanceMatrix.count)return
  m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(rot,ry,rz);m.updateMatrix()
  mesh.setMatrixAt(n,m.matrix);mesh.setColorAt(n,color.set(tint));mesh.count++
 }
 let wire=null,current=null,seen
 function clear(){group.visible=false;if(wire)wire.visible=false;hot?.clear()}
 // Flakes and shards fly, tumble and come to rest flat on the road.
 function scatter(e,a){
  const base=e.at*7.3,v=min(26,e.v||0),fx=sin(e.yaw||0),fz=-cos(e.yaw||0),k=min(1.5,.5+e.impact*.02)
  const many=min(16,3+e.impact*.3),shards=e.glass?34:0
  for(let j=0;j<many+shards;j++){
   const glass=j>=many,p=hash(base+j*1.9),q=hash(base+j*2.7+3),s=hash(base+j*3.3+9)
   const turn=q*6.283,out=(.5+1.9*p)*k,vy=.7+2.5*s*k
   const vx=e.nx*1.5*k+cos(turn)*out+fx*v*(.1+.3*s),vz=e.nz*1.5*k+sin(turn)*out+fz*v*(.1+.3*s)
   flight(P,a,e.cx+(p-.5)*.7,.62-.16*s,e.cz+(s-.5)*.5,vx,vy,vz)
   const rest=min(1,a/(.5+.3*vy)),spin=(1-(1-rest)**2),size=glass?.018+.045*p*p:.035+.09*p*s
   part(glass?GLASS:PLASTIC,P[0],P[1]+.004,P[2],size,size,size,PI/2+(1-spin)*(5+9*p),q*6+(1-spin)*4,(1-spin)*7*s,
    glass?(j%7?0x8fa9b0:0xd9741c):j%3?0x17181b:e.color)
  }
 }
 function draw(stage,state,pose,d,on,debug,rich=false,airy=false){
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
  const grind=(state.grind||[]).filter(e=>t>=e.at&&t-e.at<1.4)
  if(rich)for(const e of grind)hot.sparks(e,t-e.at)
  const loose=state.events.filter(e=>e.shed&&t>=e.at&&t-e.at<8)
  if(!on&&!loose.length&&(rich||!grind.length))return
  group.visible=true
  for(const p of pool)p.count=0
  if(!rich)for(const e of grind){
   const a=t-e.at
   if(a<.5)for(let j=0;j<4;j++){
    const y=.06+a*(1+j*.5)-5*a*a
    if(y>.02)part(0,e.cx+(e.nx*3+sin(j*39+e.at*50))*a,y,e.cz+(e.nz*3+cos(j*21+e.at*50))*a,.018,.02,.2,a*j,j,a*8,0xffbe35)
   }
  }
  for(const e of loose){
   // Rolls on ahead of the slowing car, curves away and falls over.
   const a=t-e.at,run=(1-Math.exp(-a*.55))/.55,v=min(17,e.v*.8+1.5),bend=.25*a*a*Math.exp(-a*.5)
   const x=e.cx+sin(e.yaw)*v*run+e.nx*(.35+bend*3+run*.9),z=e.cz-cos(e.yaw)*v*run+e.nz*(.35+bend*3+run*.9)
   const fall=min(1,max(0,a-1.9)/.7)**2,hop=abs(sin(a*7))*Math.exp(-a*1.6)*.55
   const spin=v*run/.33,turn=-e.yaw+PI/2-bend*.5*Math.sign(e.nx*cos(e.yaw)+e.nz*sin(e.yaw)||1)
   if(rich)part(TYRE,x,.33*(1-fall)+.1*fall+hop,z,.82,.82,1.05,fall*PI/2,turn*(1-fall),-spin,0x1b1b1d)
   else part(1,x,.33*(1-fall)+.1*fall+hop,z,.85,.85,1,fall*PI/2,turn,-spin,0x191925)
  }
  if(!on)d=null
  if(on)for(const e of events){
   const a=t-e.at
   if(a<0||a>8)continue
   const travel=1-Math.exp(-a*1.9)
   if(e.scatter&&e.kind==='opony')for(let j=0;j<4;j++){
    const dx=2.1*sin(j*6.9)-e.nx*3,dz=2.1*cos(j*4)-e.nz*3
    if(rich){
     // Rolls away, loses speed and drops onto its side.
     const fall=min(1,max(0,a-.7-j*.12)/.55)**2,roll=Math.atan2(dx,dz)+PI/2
     part(TYRE,e.cx+travel*dx,.4*(1-fall)+.115*fall+abs(sin(a*6+j))*Math.exp(-a*2.4)*.8,e.cz+travel*dz,1,1,1,fall*PI/2,roll*(1-fall),travel*8,j===2?0xdadada:0x1b1b1d)
     continue
    }
    part(1,e.cx+travel*dx,.39+Math.abs(sin(a*6+j)) * Math.exp(-a*1.7),e.cz+travel*dz,1,1,1,0,Math.atan2(dx,dz)+PI/2,a*8,j===2?0xeeeeee:0x191925)
   }
   for(let j=0;j<4;j++)if(e.lost&(1<<j)){
    const mirror=j>=2
    const x=e.cx+travel*(e.nx*1.9+cos(j*3)),z=e.cz+travel*(e.nz*1.9+sin(j*3))
    const y=.12+Math.abs(sin(1.4+a*7))*Math.exp(-a*2)*(mirror?1.32:.78)
    if(rich){
     const h=mirror?.07:.13,Y=h+abs(sin(1.4+a*7))*Math.exp(-a*2)*(mirror?1.1:.6)
     part(mirror?MIRROR:BUMPER,x,Y,z,mirror?.21:1.62,mirror?.14:.25,mirror?.13:.3,travel*(mirror?6.6:PI*1.5),-e.yaw+travel*2,mirror?travel*.4:.05*sin(j),e.color)
     continue
    }
    part(0,x,y,z,mirror?.22:1.64,mirror?.14:.24,.19,travel*3.14,-e.yaw+travel*2,0,e.color)
   }
   if(rich){
    hot.sparks(e,a)
    if(e.impact&&!e.scatter)scatter(e,a)
    continue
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
   // The tracks with volumetric smoke draw the steam themselves.
   if(!airy)for(let i=0;i<18;i++){
    const u=(i/18+t*.72)%1,r=.07+.27*u
    part(2,x+sin(angle)*1.6+sin(i*4+u)*r,.78+u*1.45,z-cos(angle)*1.6+u*.44,r,r,r,0,0,0,0xeafaff)
   }
   for(const e of events)if(e.z< -1.65&&e.impact>=38){
    if(rich){const r=.35+.65*min(1,(t-e.at)*.4);part(COOLANT,e.cx,.02,e.cz,r,1,r*.75,0,e.at*9,0,0x0a4a3b)}
    else part(2,e.cx,.021,e.cz,.88,.014,.61,0,0,0,0x27dbb4)
   }
  }
  for(const mesh of pool){
   mesh.visible=mesh.count>0
   if(mesh.visible){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
  }
 }
 return {draw,clear,group}
}
