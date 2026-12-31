import * as T from './three.js'
import {box,pole,spatial} from './impact.js'
const ink=new T.MeshBasicMaterial({color:0x222836}),bright=new T.MeshBasicMaterial({color:0xf9f9e3}),orange=new T.MeshBasicMaterial({color:0xff5414})
const cube=new T.BoxGeometry(),rubber=new T.TorusGeometry(.292,.108,7,16),cone=new T.CylinderGeometry(.038,.19,.52,9)
export function prop(parent,kind,x,z,a=0){
 const g=new T.Group()
 function mesh(geo,mat,y,w=1,h=1,d=1){
  const m=new T.Mesh(geo,mat);m.position.y=y;m.scale.set(w,h,d);g.add(m);return m
 }
 if(kind==='latarnia'){
  mesh(cube,ink,3.5,.14,7,.14);mesh(cube,bright,7.2,.45,.5,2)
 }else if(kind==='opony'){
  for(let i=0;i<4;i++)mesh(rubber,i===2?bright:ink,.11+.21*i).rotation.x=1.57
 }else if(kind==='pachołek'){
  mesh(cube,ink,.03,.44,.06,.44);mesh(cone,orange,.305)
  mesh(cube,bright,.34,.21,.08,.21)
 }else{
  mesh(cube,bright,.49,5,.34,.18)
  for(const s of [-1,1]){
   mesh(cube,ink,.24,.14,.48,.14).position.x=s*2.23
   mesh(cube,orange,.5,.5,.29,.2).position.x=s*1.8
  }
 }
 g.position.set(x,0,z);g.rotation.y=-a;parent.add(g)
 return Object.assign(kind==='bariera'?box(kind,x,z,5,.18,a):pole(kind,x,z,kind==='opony'?.40:kind==='latarnia'?.085:.19),{g,a})
}
export function arena(mesh,objects,trees,ads,original){
 for(const [x,z] of trees)objects.push(pole('drzewo',x,z,.17))
 for(const b of ads.boards)for(const d of [-2.85,2.85])objects.push(box('billboard',b.x+d*b.dx,b.z+d*b.dz,.23,.22,Math.atan2(b.dz,b.dx)))
 objects.push(box('garaż',-61,-93,30,10))
 if(mesh){
  for(const x of [-106,-100,-94,-88])objects.push(prop(mesh,'pachołek',x,-79))
  for(const x of [-109,-108,-107,-106])objects.push(prop(mesh,'opony',x,-53))
  for(const x of [-89,-84,-79])objects.push(prop(mesh,'bariera',x,-49))
  if(original){
   for(const z of [-35,-28,-21,-14])objects.push(prop(mesh,'pachołek',141,z))
   for(const z of [-38,-33,-28,-23])objects.push(prop(mesh,'bariera',187,z,Math.PI/2))
   for(const z of [-38,-37,-36,-35,-34])objects.push(prop(mesh,'opony',185,z))
  }
 }
 const props=objects.filter(o=>o.g)
 props.forEach((o,i)=>o.id=i)
 return {objects,props,near:spatial(objects)}
}
