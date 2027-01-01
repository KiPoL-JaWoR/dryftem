// Run the real client loop with a simulated clock, peer and HTTP transport.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {period,schedule} from '../room-sync.js'
import {runInNewContext} from 'node:vm'
const code=readFileSync(new URL('../duo.js',import.meta.url),'utf8').replace(/^import .*$/gm,'').replace(/^export /gm,'')
const elements={},calls=[],timers=new Map(),pose=Array(13).fill(0)
let now=1,id=0,seq=0,peer,room
const channel={label:'aspal',readyState:'open',bufferedAmount:0,send(){}}
const cup={reset(){},receive(){}}
const cb={unlock(){},join(){},name(){},report(){},packet(){},leave(){},reset(){},pause(){}}
class PC{
 constructor(){peer=this}
 iceGatheringState='complete'
 addEventListener(name,fn){this[name]=fn}
 createDataChannel(){return channel}
 createOffer(){return {sdp:'v=0'}}
 setLocalDescription(d){this.localDescription=d}
 close(){}
}
const context={
 serwer:'https://proba',
 document:{getElementById:key=>elements[key]??={value:'Tester',open:true,checked:true,close(){}}},
 makeDual:(_,get)=>{room=get;return cup},makeCB:()=>cb,garage:()=>()=>({}),models:[{}],Vector3:class{},
 performance:{now:()=>now},window:{RTCPeerConnection:PC},RTCPeerConnection:PC,crypto,AbortController,
 setTimeout(fn,delay){timers.set(++id,{at:now+delay,fn});return id},clearTimeout:key=>timers.delete(key),period,
 schedule:(fn,delay,start,interval)=>schedule(fn,delay,start,interval,()=>now,context.setTimeout,context.clearTimeout),
 fetch:async(_,opts)=>{
  const req=JSON.parse(opts.body)
  if(req.action==='sync')calls.push({at:now,req})
  return {ok:true,json:async()=>({code:'123456',profile:{car:0},pose,stamp:now,age:0})}
 }
}
const online=runInNewContext(code+'\nonline',context)
const client=online({add(){}},null,null,()=>({car:0,setup:{}}),(_,go)=>go())
const flush=()=>new Promise(resolve=>setImmediate(resolve))
async function advance(ms,hint=0){
 const end=now+ms
 while(now<end){
  if(hint!==null&&channel.onmessage)channel.onmessage({data:JSON.stringify([++seq,pose,null,null,hint])})
  const [key,t]=[...timers].sort((a,b)=>a[1].at-b[1].at)[0]||[]
  now=Math.min(now+40,end,t?.at??Infinity)
  if(t&&t.at===now){timers.delete(key);t.fn();await flush()}
 }
}
elements.duoCreate.onclick();await flush()
assert(room())
client.update(pose,0,0,null)
await advance(210)
assert.equal(calls.length,2)
await advance(1999)
assert.equal(calls.length,2)
await advance(1)
assert.equal(calls.length,3)
cup.contest={};cup.running='R';client.clip({id:1},0)
await advance(450)
assert.equal(calls.at(-1).req.clips.length,1)
assert.equal(calls.length,4)
cb.relaying=true
await advance(170)
assert.equal(calls.length,5)
cb.relaying=false;cup.contest=cup.running=null
await advance(170)
await advance(170,170)
assert.equal(calls.length,7)
await advance(170)
await advance(350,null)
assert.equal(calls.length,9)
await advance(140)
await advance(100)
const before=calls.length
channel.onclose();await flush()
assert.equal(calls.length,before+1)
await advance(140)
peer.connectionState='failed';peer.connectionstatechange();await flush()
assert.equal(calls.length,before+3)
client.leave()
await advance(2200,null)
assert.equal(calls.length,before+3)
