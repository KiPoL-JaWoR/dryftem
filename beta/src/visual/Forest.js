import * as T from '../../three.js'

// Bake recursively forked twigs once, share the cutouts across track segments.
const materials=new Map()
function cutout(kind){
 if(materials.has(kind))return materials.get(kind)
 const canvas=document.createElement('canvas')
 canvas.width=256;canvas.height=512
 const g=canvas.getContext('2d')
 let seed=547
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function branch(x,y,a,l,w,n){
  const u=x+l*Math.cos(a),v=y+l*Math.sin(a)
  g.strokeStyle=n>3?'#44392d':kind==='snow'&&a<0&&a>-Math.PI?'#d4e4ee':['#274530','#365b3d','#61814a','#52703c'][Math.floor(rand()*4)]
  g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
  if(!n)return
  for(const s of [-1,1])branch(u,v,a+s*(.25+rand()*.63),l*(.54+rand()*.26),w*.74,n-1)
 }
 g.lineCap='round'
 if(kind==='grass'){
  for(let i=0;i<115;i++)branch(256*rand(),512,-1.82+rand()*.5,90+rand()*266,3+rand()*6,0)
 }else{
  g.fillStyle='#594432';g.fillRect(123,36,10,476)
  for(let i=0;i<92;i++){
   const k=i/92,s=i%2?1:-1
   branch(128,26+405*k,(s<0?Math.PI:0)+s*(k*.73-.41+rand()*.32),9+k*37,5+k*6,5)
  }
  branch(128,44,-1.57,18,4,4)
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const m=new T.MeshLambertMaterial({map,alphaTest:.39,side:T.DoubleSide,vertexColors:true})
 materials.set(kind,m)
 return m
}
function cards(parent,points,kind){
 const p=[],uv=[],rgb=[]
 for(const [x,z,h,a] of points){
  const grass=kind==='grass',y=kind==='snow'?.34:-.04
  for(let j=0;j<2;j++){
   const r=h*(grass?.84:.266),u=r*Math.cos(a+j*1.571),v=r*Math.sin(a+j*1.571)
   for(const [s,t] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){
    p.push(x+s*u,y+h*t,z+s*v);uv.push((s+1)/2,t)
    const b=(.48+.52*t)*(.88+.12*Math.sin(a*21))
    rgb.push(b,b,b)
   }
  }
 }
 const geo=new T.BufferGeometry()
 for(const [key,data,n] of [['position',p,3],['uv',uv,2],['color',rgb,3]])geo.setAttribute(key,new T.Float32BufferAttribute(data,n))
 geo.computeVertexNormals()
 const mesh=new T.Mesh(geo,cutout(kind))
 mesh.layers.set(1)
 parent.add(mesh)
 return mesh
}
export function forest(parent,base,trees,snow=false,grass=[]){
 if(!parent.material.uniforms?.modern)return
 const pines=cards(parent,trees,snow?'snow':'pine')
 const verge=grass.length?cards(parent,grass,'grass'):null
 const U=parent.material.uniforms
 function refresh(){
  const modern=U.modern.value,fx=U.fx.value
  pines.visible=!!(modern&&fx[15])
  if(verge)verge.visible=!!(modern&&fx[16])
  parent.geometry.setDrawRange(0,pines.visible?base:Infinity)
 }
 parent.userData.refreshForest=refresh
 refresh()
}
