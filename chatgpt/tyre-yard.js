import * as T from './three.js'
// Coordinates in metres, origin at the centre of the ASPAL skid pad.
export function tyreYard(scene,hit){
 const rings=[],root=new T.Group(),dummy=new T.Object3D()
 let rubber,shade,active=false,cool=0
 function build(){
  // Cross section revolved about Y. Recessed twin grooves, bevels and open centre.
  const profile=[[.198,-.09],[.218,-.122],[.32,-.122],[.365,-.093],[.365,-.05],[.353,-.045],[.353,-.034],[.365,-.029],[.365,.029],[.353,.034],[.353,.045],[.365,.05],[.365,.093],[.32,.122],[.218,.122],[.198,.09],[.198,-.09]]
  const geo=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),20)
  rubber=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.89,side:T.DoubleSide}),rings.length)
  shade=new T.InstancedMesh(new T.CircleGeometry(.39,14).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x05080d,transparent:true,opacity:.32,depthWrite:false}),rings.length)
  for(const m of [rubber,shade]){m.frustumCulled=false;root.add(m)}
  for(let i=0;i<rings.length;i++)rubber.setColorAt(i,new T.Color([0x222328,0x15161a,0x303036,0x202126,0x1b1c21][i%5]))
  scene.add(root)
 }
 function reset(on){
  active=root.visible=on
  if(!on)return
  cool=0;rings.length=0
  for(let j=-3;j<=3;j++)for(let i=-5;i<=5;i++){
   const height=Math.ceil(6.6-1.11*Math.hypot(i,j*1.52))
   for(let h=0;h<height;h++)rings.push({x:141+i*.78+(j%2)*.34+.04*Math.sin(h*21+i),z:-23+j*.73,y:.16+h*.252,
    a:h===height-1?.34*Math.sin(i+3*j):.01,b:0,u:0,v:0,w:0,spin:0,wait:0,loose:false,top:h===height-1})
  }
  for(let i=-3;i<=3;i++)rings.push({x:141+i*.84,z:-17,y:.16,a:0,b:0,u:0,v:0,w:0,spin:0,wait:0,loose:false,top:true})
  if(!rubber)build()
  paint()
 }
 function paint(){
  if(!active)return
  rings.forEach((p,i)=>{
   dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(p.a,p.b,0,'YXZ');dummy.updateMatrix();rubber.setMatrixAt(i,dummy.matrix)
   dummy.position.y=.045;dummy.rotation.set(0,0,0);dummy.updateMatrix();shade.setMatrixAt(i,dummy.matrix)
  })
  rubber.instanceMatrix.needsUpdate=shade.instanceMatrix.needsUpdate=true
 }
 function step(dt,pose,yaw,speed,travel){
  if(!active||!dt)return
  const [x,,z]=pose,s=Math.sin(yaw),c=Math.cos(yaw)
  cool-=dt
  let impact=false
  const space=new Map()
  for(const p of rings){
   p.wait-=dt
   const dx=p.x-x,dz=p.z-z,l=dx*c+dz*s,f=dx*s-dz*c
   if(Math.abs(l)<1.22&&Math.abs(f)<2.57&&p.y<1.73&&speed>1&&p.wait<=0){
    const kick=Math.min(34,2+.99*speed)*(.68+Math.random()*.54)
    const dir=travel+(l<0?-1:1)*(.05+.92*Math.random())
    p.u=Math.sin(dir)*kick;p.v=-Math.cos(dir)*kick;p.w=1.5+Math.random()*Math.min(9,kick*.45)
    p.spin=(Math.random()-.5)*24;p.loose=true;p.wait=.25;impact=true
   }
   if(!p.loose)continue
   p.w-=17*dt;p.y+=p.w*dt;p.a+=p.spin*dt;p.b+=p.spin*.22*dt
   if(p.y<=.158+.2*Math.abs(Math.sin(p.a))){
    if(p.w< -1.6){p.y=.16+.2*Math.abs(Math.sin(p.a));p.w*=-.46;p.spin*=.73}
    else {p.w=0;p.spin=0;p.a*=Math.exp(-12*dt);p.y=.16+.2*Math.abs(Math.sin(p.a))}
    const drag=Math.exp(-.59*dt);p.u*=drag;p.v*=drag
   }
   p.x+=dt*p.u;p.z+=dt*p.v
   if(p.y>.49)continue
   // Resting and sliding tyres exchange impulses only with neighbours.
   const cell=Math.floor(p.x)+1024*Math.floor(p.z)
   for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
    const near=space.get(cell+i+1024*j)
    if(!near)continue
    for(const q of near){
     const x=p.x-q.x,z=p.z-q.z,d=Math.hypot(x,z)
     if(d>=.726||d<1e-6)continue
     const nx=x/d,nz=z/d,push=(.726-d)*.5
     p.x+=nx*push;p.z+=nz*push;q.x-=nx*push;q.z-=nz*push
     const a=Math.max(0,((q.u-p.u)*nx+(q.v-p.v)*nz)*.76)
     p.u+=a*nx;p.v+=a*nz;q.u-=a*nx;q.v-=a*nz
    }
   }
   if(!space.has(cell))space.set(cell,[])
   space.get(cell).push(p)
  }
  if(impact&&cool<=0){hit(speed);cool=.42}
 }
 function cpu(ctx,cam,W,H){
  if(!active)return
  cam.updateMatrixWorld()
  const pts=[]
  for(const p of rings){
   const q=new T.Vector3(p.x,p.y,p.z).project(cam)
   if(Math.abs(q.z)>1||Math.abs(q.x)>1.2)continue
   const r=.18*H*cam.projectionMatrix.elements[5]/cam.position.distanceTo(new T.Vector3(p.x,p.y,p.z))
   pts.push([r,W*(1+q.x)/2,H*(1-q.y)/2,p.a])
  }
  for(const [r,x,y,a] of pts.sort((a,b)=>a[0]-b[0])){
   ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(r,r)
   for(const [dy,col] of [[.28,'#0c0d10'],[0,'#383940']]){
    ctx.beginPath();ctx.ellipse(0,dy,1,.46,0,0,Math.PI*2);ctx.ellipse(0,dy,.55,.23,0,0,Math.PI*2)
    ctx.fillStyle=col;ctx.fill('evenodd')
   }
   ctx.restore()
  }
 }
 return {reset,step,paint,cpu}
}
