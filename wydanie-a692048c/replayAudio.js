// Match the simulation clock, excluding menus and time spent watching a replay.
export class ReplayAudio {
 reset(){
  this.wanted=false
  this.active=false
  this.node?.port?.postMessage(false)
  this.until=0
  this.ring?.fill(0)
  this.offset=0
 }
 attach(context,mix){
  this.ctx=context
  this.rate=context.sampleRate
  this.mix=mix
  const wanted=this.wanted
  this.reset()
  if(wanted)this.driving(true,this.gameTime||0)
  const legacy=()=>{
   if(!context.createScriptProcessor)return
   const node=context.createScriptProcessor(1024,1,1)
   node.onaudioprocess=e=>{
    if(this.active)this.write(this.now()-e.inputBuffer.length,e.inputBuffer.getChannelData(0))
   }
   this.connect(node)
  }
  if(context.audioWorklet&&window.AudioWorkletNode){
   context.audioWorklet.addModule(new URL('./replayTap.js?v=1',import.meta.url)).then(()=>{
    const node=new AudioWorkletNode(context,'dryftem-replay',{channelCount:1,channelCountMode:'explicit',outputChannelCount:[1]})
    node.port.onmessage=e=>this.write(...e.data)
    this.connect(node)
   }).catch(legacy)
  }else legacy()
 }
 connect(node){
  this.node=node
  this.mix.connect(node)
  // The recorder's output is silent, including in the legacy callback.
  node.connect(this.ctx.destination)
  node.port?.postMessage(!!this.active)
 }
 now(){return Math.round(this.ctx.currentTime*this.rate)}
 driving(on,time){
  this.wanted=on
  this.gameTime=time
  if(!this.ctx)return
  this.active=on
  this.node?.port?.postMessage(on)
  if(on){
   this.ring??=new Float32Array(31*this.rate)
   this.from=this.now()
   this.offset=Math.round(time*this.rate)-this.from
   this.until=Infinity
  }else this.until=this.now()
 }
 sync(time){
  this.gameTime=time
  if(!this.active)return
  // The game limits simulation catch-up after a long frame.
  const drift=this.now()+this.offset-Math.round(time*this.rate)
  if(Math.abs(drift)>.15*this.rate)this.offset-=drift
 }
 write(from,data){
  if(!this.ring||from>=this.until)return
  const n=Math.min(data.length,this.until-from)
  for(let i=Math.max(0,this.from-from);i<n;i++){
   const k=from+i+this.offset
   if(k>=0)this.ring[k%this.ring.length]=data[i]
  }
 }
 snapshot(start,end){
  if(!this.ring||!this.node)return null
  const offset=Math.round(start*this.rate),n=Math.round((end-start)*this.rate)
  if(n<1)return null
  const buffer=this.ctx.createBuffer(1,n,this.rate),out=buffer.getChannelData(0)
  let audible=false
  for(let i=0;i<n;i++){
   out[i]=this.ring[(offset+i)%this.ring.length]
   if(Math.abs(out[i])>.0001)audible=true
  }
  return audible?buffer:null
 }
}
