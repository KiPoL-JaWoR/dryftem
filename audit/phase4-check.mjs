// Run from game root with node --input-type=module < audit/phase4-check.mjs
import assert from 'node:assert/strict'
import {VisualSettings} from './src/visual/VisualSettings.js'
import {VehicleFactory} from './src/vehicles/VehicleFactory.js'
import {VEHICLES,police} from './src/vehicles/VehicleLibrary.js'
import {chassis,integrate} from './drift.js'

globalThis.localStorage={
 data:JSON.stringify({profile:'HIGH',motionBlur:true,planar:true}),
 getItem(){return this.data},setItem(_,data){this.data=data}
}
const prefs=new VisualSettings()
assert.equal(prefs.state.blurSamples,0)
assert.equal(prefs.fx[6],0)
prefs.set('motionBlur',true)
assert.equal(new VisualSettings().state.blurSamples,3)
for(const [profile,ao,blur,scale] of [
 ['LOW',0,0,0],['MEDIUM',4,0,0],['HIGH',4,0,0],
 ['ULTRA',6,3,.5],['EXTREME',6,4,.5]
]){
 prefs.setProfile(profile)
 for(const enabled of [true,false,true]){
  prefs.set('planar',enabled)
  const {state:s,fx}=new VisualSettings()
  assert.deepEqual([s.aoSamples,s.blurSamples,s.mirrorScale,fx[6]],
    [ao,blur,enabled?scale:0,+(enabled&&scale>0)])
 }
}
// Stub the two canvas operations used for textures. No WebGL required for transform checks.
globalThis.document={createElement:()=>({getContext:()=>({
 fillRect(){},fillText(){},createRadialGradient:()=>({addColorStop(){}})
})})}
for(const [i,model] of [...VEHICLES,police].entries()){
 const detailed=model!==police
 const {root,wheels}=new VehicleFactory(detailed).createVehicleMesh(model)
 const materials=new Map()
 let paint
 root.traverse(o=>{
  const m=o.material
  if(m?.emissive)materials.set(m.emissive.getHex(),m)
  if(m?.color.getHex()===model.paintConfig.color)paint=m
 })
 const tail=materials.get(0xff2914),reverse=materials.get(0xa6b2bd)
 assert.equal(wheels.length,4)
 for(const backwards of [false,true]){
  const c=chassis()
  // Police uses the same visual contract. Feed a synthetic reverse drive from the coupe.
  for(let n=0;n<150;n++){
   integrate(c,1/120,0,!backwards,backwards,false,true,true,1,detailed?i:1)
   root.userData.update(c,false,true)
  }
  assert.equal(c.reverse,backwards)
  assert.ok(c.speed>0)
  assert.equal(tail.emissiveIntensity,.4)
  assert.equal(reverse.emissiveIntensity,backwards?1.5:0)
  assert.equal(paint.roughness,.18)
  const spin=w=>detailed?w.children[0].rotation.x:w.rotation.x
  const old=wheels.map(spin)
  integrate(c,1/120,.25,!backwards,backwards,false,true,true,1,detailed?i:1)
  root.userData.update(c,true,false)
  wheels.forEach((w,j)=>{
   assert.equal(spin(w),-c.roll[j])
   assert.equal(w.rotation.y,-c.wheelAngles[j])
   assert.equal(Math.sign(Math.sin(spin(w)-old[j])),backwards?1:-1)
  })
  assert.equal(tail.emissiveIntensity,3)
  assert.equal(paint.roughness,.38)
 }
 console.log(model.id,'OK')
}
