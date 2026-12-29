import assert from 'node:assert/strict'
import {integrate, chassis, tunes} from '../drift.js'
import {updateLoads} from '../src/physics/Loads.js'
function turn(id,side,grip,steer,gas=true,assist=true){
 const c=chassis()
 c.speed=19
 let angle,peak=0
 for(let i=0;i<650;i++){
   const {speed,slip,heading}=c
   integrate(c,1/120,i>=48&&i<300?side*steer:0,i>=108&&i<300&&gas,false,false,assist,true,grip,id,true)
   updateLoads(c,speed,slip,heading,1/120)
   peak=Math.max(peak,Math.hypot(c.latG,c.longG))
   if(i===299)angle=side*c.slip*180/Math.PI
 }
 assert(Number.isFinite(peak)&&peak<1.6)
 return [angle,Math.abs(c.slip)*180/Math.PI]
}
for(let id=0;id<tunes.length;id++){
 const [angle]=turn(id,1,1,.38)
 const [coast]=turn(id,1,1,.38,false)
 console.log(id,angle.toFixed(2),coast.toFixed(2))
 assert(angle>coast+10&&angle<35)
 for(const grip of [1,.75,.45,.25])for(const steer of [.38,.75]){
   const [right,exit]=turn(id,1,grip,steer)
   const [left,exitL]=turn(id,-1,grip,steer)
   assert(Math.abs(left-right)<.1&&Math.max(exit,exitL)<2)
 }
 for(const assist of [true,false]){
   const [straight]=turn(id,1,1,0,true,assist)
   assert(Math.abs(straight)<.01)
 }
}
for(const sign of [-1,1]){
 const c={speed:20,slip:0,heading:sign*.4905/120}
 for(let i=0;i<120;i++)updateLoads(c,20,0,0,1/120)
 assert(Math.abs(c.latG-sign)<.001)
 const d={speed:20+sign*9.81/120,slip:0,heading:0}
 for(let i=0;i<120;i++)updateLoads(d,20,0,0,1/120)
 assert(Math.abs(d.longG-sign)<.001)
}
