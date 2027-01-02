// Real duel client, deterministic clock, scripted replies. No HTTP, audio or canvas.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const code=readFileSync(new URL('../dual.js',import.meta.url),'utf8')
 .replace(/^import .*$/gm,'').replace(/^export /gm,'')
const els={},timers=new Map(),requests=[]
let now=100,id=0,room={code:'123456',guest:false,key:'fixture',me:{nick:'A'}}
function advance(ms){
 const end=now+ms
 for(;;){
  const next=[...timers].sort((a,b)=>a[1].at-b[1].at)[0]
  if(!next||next[1].at>end)break
  const [key,{fn,at}]=next
  timers.delete(key);now=at;fn()
 }
 now=end
 cup.paint()
}
const makeDual=runInNewContext(code+'\nmakeDual',{
 document:{getElementById:key=>els[key]??={
  dataset:{},classList:{toggle(){}},replaceChildren(){},open:false,shows:0,
  showModal(){this.open=true;this.shows++},close(){this.open=false;this.onclose?.()}
 }},
 performance:{now:()=>now},Date:{now:()=>now},
 setTimeout(fn,ms){timers.set(++id,{fn,at:now+ms});return id},clearTimeout:key=>timers.delete(key),
 requestAnimationFrame:()=>1,cancelAnimationFrame(){},HERO:{},serviceArt:{},Roadside:class{begin(){} release(){}}
})
const cup=makeDual(req=>{
 const pending=Promise.withResolvers()
 requests.push({req,...pending})
 return pending.promise
},()=>room,[])
const data=(race,stamp=now)=>({now:stamp,ready:true,profile:{nick:'B',dual:true},race})
const live=id=>({id,phase:'live',start:now+3000,x:0,y:0})
const result=id=>({id,phase:'done',x:10,y:30})
function click(button,op,id){
 assert.equal(els[button].disabled,false)
 els[button].onclick()
 const {req,resolve}=requests.shift()
 assert.equal(req.action,'race')
 assert.equal(req.op,op)
 assert.equal(req.id,id)
 assert.equal(req.code,room.code)
 assert.equal(req.key,room.key)
 return async response=>{resolve(response);await new Promise(done=>setImmediate(done))}
}
cup.receive(data(null))
advance(8999)
assert.equal(els.cupBtn.disabled,false)
advance(1)
assert.equal(els.cupBtn.disabled,true)
cup.receive(data(null))
await click('cupBtn','start','')(data(live('A')))
assert.equal(cup.contest.id,'A')
for(const n of [3,2,1]){
 assert.equal(Number(els.cupFlag.textContent),n)
 assert.equal(cup.running,null)
 assert(els.cupFinish.disabled)
 advance(1000)
}
assert.equal(cup.running,'A')
assert.equal(els.cupFlag.textContent,'BOKIEM!')
assert.equal(els.cupFinish.disabled,false)

const late=data(result('A'))
advance(100)
await click('cupRestart','restart','A')(data(live('B')))
cup.receive(late)
assert.equal(cup.contest.id,'B')
assert.equal(cup.running,null)
assert.equal(els.cupPod.shows,0)
advance(3000)
assert.equal(cup.running,'B')
await click('cupCancel','cancel','B')(data(null))
assert.equal(cup.contest,null)
assert.equal(cup.running,null)
assert.match(els.cupBtn.textContent,/anulowany/)
assert.equal(els.cupPod.shows,0)
advance(2200)

// A duplicate result must not reopen a dismissed podium or suppress the next race.
for(const [id,previous,count] of [['C','',1],['D','C',2]]){
 await click('cupBtn','start',previous)(data(live(id)))
 advance(3000)
 assert.equal(cup.running,id)
 await click('cupFinish','finish',id)(data(result(id)))
 assert.equal(cup.running,null)
 assert(cup.celebrating)
 assert.match(els.cupP0.textContent,/1\. B · 30 pkt/)
 assert.match(els.cupP1.textContent,/2\. A · 10 pkt/)
 cup.receive(data(result(id)))
 els.cupReturn.onclick()
 advance(1)
 cup.receive(data(result(id)))
 assert.equal(els.cupPod.shows,count)
 assert(!cup.celebrating)
}

// A pending finish belongs to the old room even when a new one opens immediately.
await click('cupBtn','start','D')(data(live('E')))
advance(3000)
const finish=click('cupFinish','finish','E')
cup.reset();room=null
assert.equal(cup.contest,null)
assert.equal(cup.running,null)
assert(els.cupBar.hidden&&els.cupFlag.hidden&&els.cupOps.hidden)
assert.equal(timers.size,0)
room={code:'654321',guest:true,key:'next',me:{nick:'C'}}
await finish(data(result('E')))
assert.equal(els.cupPod.shows,2)
assert.equal(timers.size,0)
cup.receive(data(null,1))
assert.equal(els.cupBtn.disabled,false)
cup.receive(data(result('C'),2))
assert.equal(els.cupPod.shows,3)
cup.reset()
assert(!cup.celebrating)
assert.equal(timers.size,0)
