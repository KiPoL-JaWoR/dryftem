// The arcade drivetrain estimates revs from road speed and rear-wheel slip.
// Pro already supplies crankshaft RPM, including its 7650 rpm torque cut.
export function revs(c){
 if(c.fault==='engine'||c.stalled)return 0
 if(c.rpm>0)return c.rpm
 const gear=Math.min(4,Math.floor(c.speed/9))
 const slip=Math.min(1.7,Math.max(0,c.spin||0))
 const rpm=Math.min(7800,900+(c.speed-gear*9)*540+c.gas*960+slip*(700+3060*c.gas))
 return c.revMix?rpm+(c.freeRevs-rpm)*c.revMix:rpm
}

// With the clutch held the engine of the arcade drivetrain runs free of the
// wheels. Releasing it brings the revs back to road speed within a moment.
export function freeRevs(c,h,clutch,response){
 if(clutch){
  if(!c.revMix)c.freeRevs=revs(c)
  c.revMix=1
  const target=900+7500*c.gas,rate=target>c.freeRevs?response*.9:2.6
  c.freeRevs=Math.min(7800,c.freeRevs+(target-c.freeRevs)*(1-Math.exp(-h*rate)))
 }else if(c.revMix){
  c.revMix*=Math.exp(-h*12)
  if(c.revMix<.01)c.revMix=0
 }
}

export function exhaustState(c,throttle,dt){
 const rpm=revs(c),pro=c.rpm>0
 const was=!!c.limiting
 c.limiting=!c.reverse&&!c.fault&&throttle>.45&&c.gas>.45&&rpm>=(was?(pro?7280:7440):(pro?7550:7790))
 const lift=!c.reverse&&!c.fault&&throttle<.16&&c.hotLift>0
 c.hotLift=throttle>.48&&rpm>4200?.18:Math.max(0,(c.hotLift||0)-dt)
 if(lift)c.hotLift=0
 c.popWait=Math.max(0,(c.popWait||0)-dt)
 const pop=!c.popWait&&(c.limiting||lift)
 if(pop)c.popWait=c.limiting?.28+Math.random()*.23:.38
 return {rpm,pop,lift}
}

// Audio-rate ignition cuts. A short ramp on either edge avoids digital clicks.
// The same shape gates the firing pulses and pulls the pitch down during cuts.
export function makeCut(ctx,osc,output){
 const gate=ctx.createGain(),depth=ctx.createGain(),pitch=ctx.createGain()
 gate.connect(output);depth.connect(gate.gain);depth.connect(pitch);pitch.connect(osc)
 depth.gain.value=0;pitch.gain.value=94
 const n=Math.round(ctx.sampleRate*.126),b=ctx.createBuffer(1,n,ctx.sampleRate)
 const data=b.getChannelData(0)
 for(let i=0;i<n;i++){
  const t=i/n
  data[i]=-.83*Math.max(0,Math.min(1,t/.038,(.43-t)/.073))
 }
 const loop=ctx.createBufferSource();loop.buffer=b;loop.loop=true
 loop.connect(depth);loop.start()
 // Low-frequency pipe resonance and the uneven return of combustion
 // after each cut. Use the same audio clock as the pitch envelope.
 const bark=ctx.createBuffer(1,n*8,ctx.sampleRate),wave=bark.getChannelData(0)
 let low=0,mid=0
 for(let i=0;i<wave.length;i++){
  const phase=(i%n)/n,x=Math.max(0,phase-.395)*.126,cycle=Math.floor(i/n)
  const noise=Math.random()*2-1
  low+=.032*(noise-low);mid+=.19*(noise-mid)
  const p=2*Math.PI*((96+cycle%3*9)*x+1.6*(1-Math.exp(-x*165)))
  const env=Math.min(1,x*1300,(1-phase)*16)*Math.exp(-x*26)
  wave[i]=env*Math.tanh((low*3.1+mid*.54+Math.sin(p)*.52+Math.sin(2.2*p)*.2)*1.6)
 }
 const pipe=ctx.createBufferSource(),volume=ctx.createGain()
 pipe.buffer=bark;pipe.loop=true;
 volume.gain.value=0
 pipe.connect(volume);volume.connect(output);pipe.start()
 let active=false
 return {gate,set(on,eight=false){
  if(on===active)return
  active=on
  pipe.playbackRate.value=loop.playbackRate.value=eight?.88:1
  volume.gain.setTargetAtTime(on?.135:0,ctx.currentTime,.009)
  depth.gain.setTargetAtTime(on?1:0,ctx.currentTime,.007)
 },
 // Both loops run for ever, so an engine that is switched off has to end them.
 stop(){
  this.set(false)
  const end=ctx.currentTime+.3
  loop.stop(end);pipe.stop(end)
  pipe.onended=()=>{gate.disconnect();volume.disconnect();pitch.disconnect()}
 }}
}

// Build a small pool once. Each shot layers a fast crack, the falling
// resonance of the pipe and a quieter, delayed reflection.
export function makePops(ctx){
 const buffers=[]
 for(let j=0;j<4;j++){
  const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.34),ctx.sampleRate)
  const data=b.getChannelData(0),lag=Math.floor(ctx.sampleRate*(.048+j*.006))
  let smooth=0,body=0
  for(let i=0;i<data.length;i++){
   const t=i/ctx.sampleRate,n=Math.random()*2-1
   smooth+=.39*(n-smooth);body+=.055*(smooth-body)
   const phase=2*Math.PI*((82+6*j)*t+2.9*(1-Math.exp(-45*t)))
   const knock=(Math.sin(phase)*.5+body*1.35)*Math.exp(-t*24)
   const crack=(n*.32+smooth*1.15)*Math.exp(-t*(95+j*13))
   data[i]=Math.tanh(knock+crack)*Math.min(1,t*2600)+(i>lag?.15*data[i-lag]:0)
  }
  buffers.push(b)
 }
 return (bus,eight,level,double)=>{
  function hit(delay,volume){
   const src=ctx.createBufferSource(),gain=ctx.createGain()
   src.buffer=buffers[Math.floor(Math.random()*4)]
   src.playbackRate.value=(eight?.79:1)*(.94+Math.random()*.13)
   gain.gain.value=level*volume
   src.connect(gain);gain.connect(bus);src.start(ctx.currentTime+delay)
  }
  hit(0,1)
  if(double)hit(.075+Math.random()*.053,.48)
 }
}
