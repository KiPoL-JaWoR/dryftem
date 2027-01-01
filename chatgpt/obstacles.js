import * as T from './three.js'
import {box,pole,spatial} from './impact.js'
import {Sculptor} from './src/vehicles/Sculpt.js'
import {batch} from './src/vehicles/VehicleFactory.js'
import {palette} from './src/aspal/Dress.js'
// Every kind is modelled once; copies share geometry and materials.
const shapes=new WeakMap()
function shape(M,kind){
 if(!shapes.has(M))shapes.set(M,{})
 const kept=shapes.get(M)
 if(kept[kind])return kept[kind]
 const g=new T.Group(),S=new Sculptor(()=>g)
 const lathe=(m,pts,y=0,n=24)=>S.add(new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),n).translate(0,y,0),m)
 if(kind==='latarnia'){
  lathe(M.concrete,[[.001,.1],[.2,.1],[.22,.06],[.22,-.02]],0,8)
  lathe(M.steel,[[.095,.1],[.09,.9],[.075,.95],[.045,7.05],[.001,7.08]],0,8);S.block(M.dark,.0,.72,.088,.09,.32,.012,.004)
  for(const s of [-1,1]){
   S.tube(M.steel,[[0,6.7,0],[0,7.1,s*.2],[0,7.24,s*.8]],.026,{n:12,sides:8})
   S.block(M.dark,0,7.27,s*.98,.27,.1,.62,.045);S.block(M.lamp,0,7.215,s*1.0,.19,.012,.44,.004)
  }
 }else if(kind==='opony'){
  const tyre=[[.2,-.085],[.23,-.1],[.31,-.105],[.36,-.08],[.375,-.05],[.365,-.045],[.365,-.03],[.375,-.025],[.375,.025],[.365,.03],[.365,.045],[.375,.05],[.36,.08],[.31,.105],[.23,.1],[.2,.085]]
  for(let i=0;i<4;i++){const g=new T.LatheGeometry(tyre.map(p=>new T.Vector2(...p)),30);g.rotateY(i*1.7).translate(.014*Math.sin(i*5),.106+.21*i,.014*Math.cos(i*3));S.add(g,i===2?M.white:M.rubber)}
 }else if(kind==='pachołek'){
  S.block(M.black,0,.025,0,.42,.05,.42,.018)
  lathe(M.orange,[[.165,.045],[.15,.075],[.115,.22]]);lathe(M.white,[[.1155,.22],[.0935,.32]]);lathe(M.orange,[[.093,.32],[.073,.41]]);lathe(M.white,[[.0735,.41],[.057,.49]]);lathe(M.orange,[[.0565,.49],[.034,.6],[.02,.612],[.018,.56]])
 }else{
  // Steel guard rail: rolled W-profile on posts
  const w=[[-.155,.0],[-.135,.045],[-.08,.05],[-.035,0],[.035,0],[.08,.05],[.135,.045],[.155,0]]
  for(const s of [-1,1])S.patch(M.steel,1,w.length-1,(u,v)=>{const i=Math.max(0,Math.min(w.length-2,Math.floor(v*(w.length-1)))),t=v*(w.length-1)-i;return [(u-.5)*5,.5+w[i][0]*(1-t)+w[i+1][0]*t,s*(.045+w[i][1]*(1-t)+w[i+1][1]*t)]},{vs:w.map((_,i)=>i/(w.length-1))})
  for(const x of [-2.23,0,2.23]){S.block(M.steel,x,.32,0,.1,.66,.07,.008);for(const s of [-1,1])S.rod(M.dark,[x,.5,s*.045],[x,.5,s*.062],.016,.016,6)}
  for(const s of [-1,1])for(const k of [-1,1])S.block(k*s>0?M.red:M.white,s*2.35,.5,k*.099,.2,.13,.008,.003)
 }
 batch(g)
 return kept[kind]=g.children.map(m=>[m.geometry,m.material])
}
export function prop(parent,kind,x,z,a=0){
 const g=new T.Group()
 for(const [geo,mat] of shape(palette(parent.material.uniforms),kind))g.add(new T.Mesh(geo,mat))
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
