// Short, independently encrypted blocks. The room server only forwards ciphertext.
const alg={name:'ECDH',namedCurve:'P-256'}
const encode=b=>btoa(String.fromCharCode(...new Uint8Array(b)))
const decode=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0))
const rate=8000,block=1280
export function voiceLink(play,changed){
 let pair,pub='',peer='',secret,seen=0,seq=0,out=[],epoch=0,chain=Promise.resolve()
 function clear(){
  epoch++;pair=null;pub='';peer='';secret=null;seen=seq=0;out=[]
 }
 async function start(){
  clear()
  const id=epoch
  const p=await crypto.subtle.generateKey(alg,false,['deriveKey'])
  const pk=await crypto.subtle.exportKey('raw',p.publicKey)
  if(id===epoch){pair=p;pub=encode(pk)}
 }
 async function seal(bytes){
  if(!secret)return
  const id=++seq,key=secret,iv=crypto.getRandomValues(new Uint8Array(12))
  const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,bytes)
  if(key!==secret)return
  const body=new Uint8Array(12+encrypted.byteLength)
  body.set(iv);body.set(new Uint8Array(encrypted),12)
  out.push([id,encode(body),performance.now()])
  out.sort((a,b)=>a[0]-b[0]);out=out.slice(-24)
 }
 function get(){
  if(!pub)return null
  out=out.filter(p=>performance.now()-p[2]<4100)
  return {pub,ack:seen,packets:out.map(([i,b])=>[i,b])}
 }
 async function receive(msg){
  if(!pair)return
  if(!msg?.pub||msg.pub===pub){
   if(peer){peer='';secret=null;out=[];seen=0;changed(false)}
   return
  }
  if(peer!==msg.pub){
   const p=pair
   if(peer){secret=null;peer='';out=[];seen=0;changed(false)}
   const pk=await crypto.subtle.importKey('raw',decode(msg.pub),alg,false,[])
   const key=await crypto.subtle.deriveKey({...alg,public:pk},p.privateKey,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
   if(pair!==p)return
   peer=msg.pub;secret=key;changed(true)
  }
  out=out.filter(p=>p[0]>msg.ack)
  for(const [id,s] of msg.packets){
   if(id<=seen)continue
   const bytes=decode(s),key=secret
   try{
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12))
    if(key!==secret)return
    if(plain.byteLength!==block)continue
    seen=id
    const samples=Float32Array.from(new Int8Array(plain),v=>Math.sign(v)*(256**(Math.abs(v)/127)-1)/255)
    play(samples,rate)
   }catch{}
  }
 }
 return {start,clear,get,seal,get ready(){return !!secret},
  read(msg){const id=epoch;return chain=chain.then(()=>id===epoch&&receive(msg)).catch(()=>{})}}
}
// Low-pass by averaging each group of input samples, then compress to 8-bit voice.
export function encoder(sampleRate,send){
 let samples=new Int8Array(block),n=0,phase=0,count=0,sum=0
 return function push(data){
  if(!data){sum=count=n=phase=0;return}
  for(const v of data){
   sum+=v;count++;phase+=rate
   if(phase<sampleRate)continue
   phase-=sampleRate
   const x=Math.min(1,Math.max(-1,sum/count))
   samples[n++]=Math.round(127*Math.sign(x)*Math.log1p(255*Math.abs(x))/Math.log(256))
   sum=count=0
   if(n===block){send(samples);n=0;samples=new Int8Array(block)}
  }
 }
}
export async function captureVoice(ctx,track,send){
 const source=ctx.createMediaStreamSource(new MediaStream([track]))
 const push=encoder(ctx.sampleRate,send)
 const accept=data=>push(track.enabled?data:null)
 let node
 if(ctx.audioWorklet&&window.AudioWorkletNode){
  try{
   await ctx.audioWorklet.addModule(new URL('./cb-tap.js?v=1',import.meta.url))
   node=new AudioWorkletNode(ctx,'duo-voice',{channelCount:1,channelCountMode:'explicit',outputChannelCount:[1]})
   node.port.onmessage=e=>accept(e.data)
  }catch{}
 }
 if(!node){
  node=ctx.createScriptProcessor(2048,1,1)
  node.onaudioprocess=e=>accept(e.inputBuffer.getChannelData(0))
 }
 const silent=ctx.createGain();silent.gain.value=0
 source.connect(node).connect(silent).connect(ctx.destination)
 return ()=>{source.disconnect();node.disconnect();silent.disconnect();if(node.port)node.port.close();else node.onaudioprocess=null}
}
