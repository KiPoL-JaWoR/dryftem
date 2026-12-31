// A mono recording branch only. The live game mix goes directly to the speakers.
class ReplayTap extends AudioWorkletProcessor {
 constructor(){
  super()
  this.enabled=false
  this.port.onmessage=e=>{this.enabled=e.data;this.used=0}
 }
 process(inputs){
  const samples=inputs[0][0]
  if(!this.enabled||!samples)return true
  if(!this.used){
   this.from=currentFrame
   this.data=new Float32Array(Math.max(1024,samples.length))
  }
  this.data.set(samples,this.used)
  this.used+=samples.length
  if(this.used===this.data.length){
   this.port.postMessage([this.from,this.data],[this.data.buffer])
   this.used=0
  }
  return true
 }
}
registerProcessor('dryftem-replay',ReplayTap)
