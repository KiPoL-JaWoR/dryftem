import * as T from './three.js'
// Save the undamaged vertex buffers once. Rebuild only when the damage state changes,
// including when the replay cursor moves backwards. Never mutate the workshop template.
export function bodyDamage(root,wheels,rear,sculpted){
 let buffers,last=null,marks
 const inverse=new T.Matrix4(),v=new T.Vector3()
 function prepare(){
  buffers=[]
  for(const node of root.children){
   if(wheels.includes(node)||node.name==='interior')continue
   node.traverse(m=>{
    if(!m.isMesh||!m.geometry.attributes.position||m.isSkinnedMesh)return
    const a=m.geometry.attributes.position
    buffers.push({m,a,original:a.array.slice()})
   })
  }
  marks=new T.Group();root.add(marks)
 }
 // Shards of the remastered lamps take the light around them instead of glowing.
 const cracked=sculpted?new T.MeshStandardMaterial({color:0xa9c3cb,roughness:.12,metalness:.1}):new T.MeshBasicMaterial({color:0xbfe5ee}),dark=new T.MeshBasicMaterial({color:0x151b21})
 // Push the working vertex v by every dent, measured from its undamaged place.
 function press(d,x,y,z){
  for(const [u,w,k] of d.dents||[]){
   const r=((x-u)**2+(z-w)**2+(y-.61)**2*1.5)/(.28+k*1.9)
   if(r>=1)continue
   const depth=k*(1-r)**2*(.9+.1*Math.cos(z*30+x*15))
   if(Math.abs(w)>1.65)v.z-=Math.sign(w)*depth
   else v.x-=Math.sign(u)*depth
   v.y+=depth*.24*Math.sin(x*11+z*13)
  }
 }
 function update(d){
  if(last===d)return
  if(!buffers&&!d)return
  if(!buffers)prepare()
  last=d
  root.updateWorldMatrix(true,true);inverse.copy(root.matrixWorld).invert()
  const parts=d?.parts||0, lamps=d?.lamps||0
  for(const {m,a,original} of buffers){
   a.array.set(original)
   const matrix=inverse.clone().multiply(m.matrixWorld),back=matrix.clone().invert()
   if(d)for(let i=0;i<a.count;i++){
    v.fromBufferAttribute(a,i).applyMatrix4(matrix)
    const {x,y,z}=v
    const side=x<0?-1:1,bit=(x>0?2:0)+(z>0?1:0)
    if((parts&(side<0?4:8))&&Math.abs(x)>.80&&y>.865&&y<1.17&&z>-.91&&z<-.59)v.x=side*.779
    if(y<.516&&((parts&1&&z< -1.78)||(parts&2&&z>rear-.33))){
     v.z=z<0?-1.78:rear-.33;v.y=.505
    }
    if(lamps&(1<<bit)&&Math.abs(x)>.27&&y>.52&&y<.83&&(z< -2||z>rear-.13))v.z+=z<0?.16:-.16
    // A torn-off front frame leaves the car with the bumper.
    if(parts&1&&z< -2.175)v.set(x*.5,.5,-1.75)
    press(d,x,y,z)
    v.applyMatrix4(back);a.setXYZ(i,v.x,v.y,v.z)
   }
   a.needsUpdate=true
  }
  for(const m of marks.children)m.geometry.dispose()
  marks.clear()
  for(let i=0;i<4;i++)if(lamps&(1<<i)){
   // Remastered lamps sit in recesses on rounded corners: smaller, deeper shards.
   const inset=sculpted?.085:0,wide=sculpted?.7:1
   const z=i%2?rear+.018-inset:-2.155+inset,x=(i<2?-1:1)*(sculpted?.52:.554)
   for(let j=0;j<5;j++){
    const m=new T.Mesh(new T.BoxGeometry(j?.008:.426*wide,j?.15*wide:.157*wide,.019),j?cracked:dark)
    m.position.set(x+(j?(j-2.5)*.069*wide:0),sculpted?.68:.65,z+(j?(i%2?.02:-.02):0))
    m.rotation.z=j?Math.sin(j*2.7)*.78:0
    // Broken glass sits on the crumpled panel, not where the lamp used to be.
    v.copy(m.position);press(d,x,m.position.y,z);m.position.copy(v);marks.add(m)
   }
  }
  for(const [x,z,k] of d?.dents||[]){
   const m=new T.Mesh(new T.BoxGeometry(.21+k,.013,.012),cracked)
   const end=Math.abs(z)>1.65
   m.position.set(end?x:Math.sign(x)*.89,.59,end?(z<0?-2.154:rear+.015):z)
   m.rotation.y=end?0:Math.PI/2;m.rotation.z=.21
   if(k<.13)marks.add(m);else m.geometry.dispose()
  }
 }
 return update
}
