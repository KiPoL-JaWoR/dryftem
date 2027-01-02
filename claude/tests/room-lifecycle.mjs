// Exercise the real room client offline. Only the transport, UI and rendering are fakes.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {period,schedule} from '../room-sync.js'

const code=readFileSync(new URL('../duo.js',import.meta.url),'utf8')
 .replace(/^import .*$/gm,'').replace(/^export /gm,'')
const flush=()=>new Promise(resolve=>setImmediate(resolve))
const pose=x=>[x,...Array(12).fill(0)]
const ok=data=>({ok:true,json:async()=>data})
const code6='123456'

function setup(direct=false){
 let now=100,id=0,reply,exits=0
 const timers=new Map(),els={},calls=[],channels=[],reports=[]
 function later(fn,ms){timers.set(++id,{fn,at:now+ms});return id}
 const cancel=k=>timers.delete(k)
 async function advance(ms){
  const end=now+ms
  await flush()
  for(;;){
   const next=[...timers].sort((a,b)=>a[1].at-b[1].at)[0]
   if(!next||next[1].at>end)break
   const [key,{fn,at}]=next
   timers.delete(key);now=at;fn();await flush()
  }
  now=end
 }
 const document={hidden:false,getElementById:key=>els[key]??={
  checked:direct,open:false,value:'',showModal(){this.open=true},
  close(){this.open=false;this.onclose?.()}
 }}
 class Peer{
  iceGatheringState='complete'
  addEventListener(){}
  createDataChannel(label){
   const ch={label,readyState:'open',bufferedAmount:0,send(){}}
   channels.push(ch);return ch
  }
  createOffer(){return {sdp:'v=0'}}
  setLocalDescription(d){this.localDescription=d}
  close(){}
 }
 const noop=()=>{}
 const cb={unlock:noop,join:noop,leave:noop,pause:noop,reset:noop,packet:noop,name:noop,report:s=>reports.push(s)}
 const context={
  document,performance:{now:()=>now},setTimeout:later,clearTimeout:cancel,period,
  schedule:(fn,delay,start,interval)=>schedule(fn,delay,start,interval,()=>now,later,cancel),
  crypto,AbortController,serwer:'https://offline.invalid',window:{RTCPeerConnection:Peer},RTCPeerConnection:Peer,
  makeDual:()=>({reset:noop,receive:noop,paint:noop}),makeCB:()=>cb,Vector3:class{},models:[{name:'Test'}],
  garage:()=>()=>({position:{x:0,z:0},rotation:{y:0},userData:{lights:noop,update:noop}}),
  effects:()=>({reset:noop,update:noop,paint:noop}),partnerWheels:noop,
  fetch:async(_,opts)=>{
   const req=JSON.parse(opts.body)
   calls.push(req)
   if(reply){const fn=reply;reply=null;return fn(req)}
   if(req.action==='sync')return ok({profile:{car:0,nick:'B'},pose:pose(20),age:0,stamp:now})
   return ok({code:code6})
  }
 }
 const online=runInNewContext(code+'\nonline',context)
 const client=online({add:noop,remove:noop},{save:noop,restore:noop},null,
  ()=>({car:0,setup:{}}),(_,go)=>go(),()=>{exits++;client.leave()})
 els.duoOpen.onclick();els.duoNick.value='A';els.duoCode.value=code6
 const update=()=>client.update(pose(0),.016,0,null)
 return {els,client,advance,channels,document,reports,update,get exits(){return exits},
  next:fn=>{reply=fn},requests:action=>calls.filter(r=>r.action===action),
  async enter(guest=false){
   await (guest?els.duoJoin:els.duoCreate).onclick()
   assert.equal(client.code,code6)
   assert.equal(els.duoDialog.open,false)
   update()
  }}
}

// Join rejection leaves the dialog usable. Expiry returns to it and stops polling.
{
 const h=setup()
 h.next(()=>({ok:false,status:409}))
 await h.els.duoJoin.onclick()
 assert.match(h.els.duoMessage.textContent,/pełny/)
 assert.equal(h.els.duoJoin.disabled,false)
 assert(h.els.duoDialog.open&&!h.client.active)
 await h.enter(true)
 assert.equal(h.requests('join')[1].code,code6)
 await h.advance(70)
 assert.equal(h.requests('sync')[0].guest,true)
 h.next(()=>({ok:false,status:410}))
 await h.advance(140)
 assert.equal(h.exits,1)
 assert(!h.client.active&&h.els.duoDialog.open)
 assert.match(h.els.duoMessage.textContent,/wygasł/)
 await h.advance(3000)
 assert.equal(h.requests('sync').length,2)
}

// A late success after cancelling must release exactly that reservation.
for(const guest of [false,true]){
 const h=setup()
 const pending=Promise.withResolvers()
 h.next(()=>pending.promise)
 const entering=(guest?h.els.duoJoin:h.els.duoCreate).onclick()
 h.els.duoCancel.onclick()
 pending.resolve(ok({code:code6}))
 await entering
 await h.advance(3000)
 const [reservation]=h.requests(guest?'join':'create')
 assert.equal(h.requests('leave').length,1)
 const [leave]=h.requests('leave')
 assert.equal(leave.key,reservation.key)
 assert.equal(leave.guest,guest)
 assert.equal(leave.code,code6)
 assert(!h.client.active)
 assert.equal(h.requests('sync').length,0)
}

// Offline, retry, hidden tab, resume, then leave while a sync is in flight.
{
 const h=setup()
 await h.enter()
 h.next(()=>{throw Error('offline')})
 await h.advance(70)
 assert.match(h.reports.at(-1),/Ponawiam/)
 await h.advance(899)
 assert.equal(h.requests('sync').length,1)
 await h.advance(1)
 assert.equal(h.requests('sync').length,2)
 h.update();assert.equal(h.client.partner.position.x,20)
 h.document.hidden=true
 await h.advance(2140)
 assert.equal(h.requests('sync').length,2)
 h.document.hidden=false
 await h.advance(500)
 assert.equal(h.requests('sync').length,3)
 const pending=Promise.withResolvers()
 h.next(()=>pending.promise)
 await h.advance(140)
 assert.equal(h.requests('sync').length,4)
 h.client.leave()
 pending.resolve(ok({}))
 await h.advance(13000)
 assert.equal(h.requests('sync').length,4)
 assert.equal(h.requests('leave').length,1)
 assert.equal(h.client.partner,null)
}

// Check the rendered rival position as well as the transport indicator.
{
 const h=setup(true)
 await h.enter()
 await h.advance(70)
 assert.equal(h.requests('sync')[0].guest,false)
 function check(x,label){
  h.update();h.client.paint(true)
  assert.equal(h.client.partner.position.x,x)
  assert(h.els.clock.textContent.endsWith(label))
 }
 const packet=(ch,x)=>ch.onmessage({data:JSON.stringify([1,pose(x),null,null,0])})
 const [first]=h.channels
 packet(first,60);check(60,'P2P')
 await h.advance(140)
 first.readyState='closed';first.onclose()
 await h.advance(0)
 check(20,'SERWER')
 await h.advance(140)
 assert.equal(h.channels.length,2)
 packet(first,90);check(20,'SERWER')
 packet(h.channels[1],80);check(80,'P2P')
 await h.advance(140)
 const count=h.requests('sync').length
 h.client.leave()
 await h.advance(5000)
 assert.equal(h.requests('sync').length,count)
}
