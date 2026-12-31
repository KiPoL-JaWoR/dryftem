import * as T from './three.js'
// instagram.com/dryftem/p/Dd3sjJ4iFgo/ (JPGarage), /p/DdYZP9gCM4r/ and the two reel covers.
const ids=['0','drift2','second','team2','DhVWMpYoDck','DhdwqhIIKcX']
let posters
function poster(id,index){
 const c=document.createElement('canvas')
 c.width=640;c.height=360
 const g=c.getContext('2d'),map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace
 const image=new Image()
 function paint(){
  g.fillStyle='#101924';g.fillRect(0,0,640,360)
  if(image.naturalWidth)g.drawImage(image,6,6,628,348)
  const fade=g.createLinearGradient(0,230,0,355)
  fade.addColorStop(0,'#05081300');fade.addColorStop(1,'#050813ef')
  g.fillStyle=fade;g.fillRect(6,230,628,124)
  g.font='italic 1000 48px Arial';g.fillStyle='#ffb631';g.fillText('#',19,337)
  g.fillStyle='white';g.fillText('DRYFTEM',46,337)
  g.textAlign='right';g.font='bold 23px Arial'
  g.fillText(index<2?'FOT. @jpgarage.og':'@dryftem',617,335)
  g.textAlign='left';g.fillStyle='#ffb631';g.fillRect(6,349,628,5)
  map.needsUpdate=true
 }
 paint();image.onload=paint;image.src='../beta/boards/'+id+'.webp'
 return new T.MeshBasicMaterial({map,toneMapped:false})
}
export function billboards(mesh,original,at){
 posters??=ids.map(poster)
 const layout=original?[-28,-173,-289,-405,-555,-742]:[-29,-123,238,-350,499,-603]
 const plane=new T.PlaneGeometry(9,5.0625),steel=new T.MeshBasicMaterial({color:0x303949})
 const pole=new T.BoxGeometry(.23,2.1,.22)
 const boards=layout.map(s=>{
  const side=Math.sign(s),[x,,z,a]=at(Math.abs(s),16.5*side)
  const angle=-a-side*.57,dx=Math.cos(angle),dz=-Math.sin(angle)
  const panels=[]
  if(mesh){
   const root=new T.Group()
   root.position.set(x,0,z);root.rotation.y=angle
   for(const k of [-1,1]){
    const leg=new T.Mesh(pole,steel);leg.position.set(k*2.85,1.05,0);root.add(leg)
    const panel=new T.Mesh(plane,posters[0]);panel.position.set(0,4.45,k*.025)
    if(k<0)panel.rotation.y=Math.PI
    root.add(panel);panels.push(panel)
   }
   mesh.add(root)
  }
  return {x,z,dx,dz,panels}
 })
 function shuffle(){
  const pool=posters.slice()
  for(let i=pool.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1))
   ;[pool[i],pool[j]]=[pool[j],pool[i]]
  }
  if(pool[0]===boards[0].material)pool.push(pool.shift())
  boards.forEach((b,i)=>{
   b.material=pool[i]
   for(const p of b.panels)p.material=pool[i]
  })
 }
 shuffle()
 // Narrow projected strips approximate perspective without a second 3D renderer.
 function draw(ctx,cam,W,H,queue,sn,cs){
  cam.updateMatrixWorld()
  const v=new T.Vector3(),eye=cam.position
  for(const b of boards){
   const {x,z,dx,dz}=b,rx=eye.x-x,rz=eye.z-z
   const distance=Math.hypot(rx,rz),dot=dx*rz-dz*rx
   if(distance>154||Math.abs(dot)<.05*distance)continue
   const project=(u,y)=>{
    v.set(x+u*dx,y,z+u*dz).project(cam)
    return [(v.x+1)*W/2,(1-v.y)*H/2,v.z]
   }
   const point=(t,y)=>project((t-.5)*9*Math.sign(dot),y)
   const top=t=>point(t,6.98125),bottom=t=>point(t,1.91875)
   const corners=[top(0),top(1),bottom(0),bottom(1)]
   if(corners.some(p=>p[2]<0||p[2]>1)||corners.every(p=>p[0]<0)||corners.every(p=>p[0]>W))continue
   queue.push({face:{layer:3},d:rz*cs-rx*sn,paintBoard(){
   ctx.save();ctx.strokeStyle='#303949'
   for(const u of [-2.85,2.85]){
    const a=project(u,0),d=project(u,2)
    ctx.lineWidth=Math.max(1,Math.hypot(a[0]-d[0],a[1]-d[1])*.115)
    ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(d[0],d[1]);ctx.stroke()
   }
   const n=distance<40?18:6
   for(let j=0;j<n;j++){
    const a=top(j/n),d=bottom(j/n),b1=top((j+1)/n),b2=bottom((j+1)/n)
    const ux=(b1[0]+b2[0]-a[0]-d[0])/2,uy=(b1[1]+b2[1]-a[1]-d[1])/2
    ctx.setTransform(ux,uy,d[0]-a[0],d[1]-a[1],a[0],a[1])
    ctx.drawImage(b.material.map.image,j*640/n,0,640/n,360,0,0,1+.65/Math.max(1,Math.hypot(ux,uy)),1)
   }
   ctx.restore()
   }})
  }
 }
 return {shuffle,draw,boards}
}
