import assert from 'node:assert/strict'
import {period,schedule} from '../room-sync.js'
assert.equal(period(true,0,undefined),2000)
assert.equal(period(true,450,0),450)
assert.equal(period(true,0,450),450)
assert.equal(period(true,450,170),170)
assert.equal(period(true,170,0),170)
assert.equal(period(false,0,0),140)
assert.equal(period(true,0,140),140)
assert.equal(period(true,0,12345),2000)
function trial(start,change,at,expected) {
 let time=40,count=0,pending
 const timer=schedule(()=>count++,start-40,0,()=>time>=at?change:start,()=>time,(fn,ms)=>pending=()=>{time+=ms;fn()},()=>pending=null)
 while(pending && !count)pending()
 assert.equal(time,expected)
 timer.fire()
 assert.equal(count,1)
}
trial(2000,2000,0,2000)
trial(2000,450,200,450)
trial(2000,170,50,170)
trial(2000,140,300,340)
trial(450,2000,50,450)
for(const stop of [true,false]){
 let count=0,tick
 const t=schedule(()=>count++,2000,0,()=>2000,()=>0,fn=>tick=fn,()=>{})
 if(stop)t.stop()
 t.fire();tick()
 assert.equal(count,stop?0:1)
}
