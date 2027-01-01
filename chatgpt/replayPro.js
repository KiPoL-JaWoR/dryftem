const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
export function orbitControls(canvas,dirty){
 const orbit={az:.76,el:.32,r:6,pan:0,lift:0}
 const fingers=new Map()
 function pose(){
  const [a,b]=fingers.values()
  return !b?a:{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
 }
 canvas.onpointerdown=e=>{
  if(fingers.size>=2)return
  canvas.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 }
 canvas.onpointermove=e=>{
  if(!fingers.has(e.pointerId))return
  const p=pose()
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  const q=pose(),dx=q.x-p.x,dy=q.y-p.y
  if(q.d||e.shiftKey){
   if(q.d)orbit.r=clamp(orbit.r*p.d/q.d,1.4,32)
   orbit.pan=clamp(orbit.pan-dx*orbit.r/550,-8,8)
   orbit.lift=clamp(orbit.lift+dy*orbit.r/550,-.46,7)
  }else{
   orbit.az-=dx*.009
   orbit.el=clamp(orbit.el+dy*.007,-.25,1.52)
  }
  dirty()
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>fingers.delete(e.pointerId)
 canvas.onwheel=e=>{e.preventDefault();orbit.r=clamp(orbit.r*Math.exp(e.deltaY*.001),1.4,32);dirty()}
 canvas.ondblclick=()=>{Object.assign(orbit,{az:.76,el:.32,r:6,pan:0,lift:0});dirty()}
 return orbit
}
// Smooth the path in recording time so seeking and slow motion give the same view.
export function followPath(frames){
 let heading,bank=0
 for(let i=0;i<frames.length;i++){
  const p=frames[i],last=frames[i-1]
  const cut=!last||p.jump||p.resetCar||p.segment!==last.segment
  const goal=p.yaw-p.slip+(p.reverse?Math.PI:0)
  if(cut){heading=goal;bank=0}
  const angle=Math.atan2(Math.sin(goal-heading),Math.cos(goal-heading))
  heading+=.085*angle
  bank+=.08*(clamp(-angle*.54,-.22,.22)-bank)
  p.flight=heading;p.bank=bank
 }
}
// Prefer sustained, fast, controlled slides. Never span a reset or a position jump.
export function picks(frames){
 const candidates=[],n=frames.length
 let start=0
 for(let i=0;i<=n;i++){
  if(i<n&&!frames[i].resetCar&&!frames[i].jump)continue
  const length=Math.min(210,i-start)
  if(length>=60){
   for(let a=start;a+length<=i;a+=6){
    let score=0,active=0
    for(let j=a;j<a+length;j++){
     const p=frames[j],angle=Math.abs(p.slip)
     if(!p.reverse&&!p.sandMask&&p.speed>3&&angle>.14&&angle<1.38){
      score+=Math.min(p.speed,34)*Math.min(angle,.92)
      active++
     }
    }
    if(active>=30)candidates.push({a,length,score})
   }
  }
  start=i
 }
 const clips=[]
 for(const c of candidates.sort((a,b)=>b.score-a.score)){
  if(clips.every(k=>k.a+k.length+12<=c.a||c.a+c.length+12<=k.a))clips.push(c)
  if(clips.length===3)break
 }
 return clips.sort((a,b)=>a.a-b.a)
}
export function montage(raw,audio,ctx,cuts){
 const frames=[]
 const count=cuts.reduce((n,c)=>n+c.length,0)
 const rate=audio?.sampleRate
 const sound=audio?ctx.createBuffer(audio.numberOfChannels,Math.round((count-1)*rate/60),rate):null
 cuts.forEach(({a,length},segment)=>{
  const offset=frames.length
  for(let j=0;j<length;j++){
   const p=raw[a+j]
   frames.push({...p,time:frames.length/60,segment,shot:['fpv','track','drone'][segment]})
  }
  if(!sound)return
  const first=Math.round(a*rate/60),dest=Math.round(offset*rate/60)
  const size=Math.min(sound.length,Math.round(frames.length*rate/60))-dest
  for(let ch=0;ch<audio.numberOfChannels;ch++){
   const src=audio.getChannelData(ch),out=sound.getChannelData(ch)
   for(let i=0;i<size;i++)out[dest+i]=(src[first+i]||0)*Math.min(1,i/(.005*rate),(size-i-1)/(.005*rate))
  }
 })
 return {frames,sound}
}
export function telemetry(ctx,p){
 const {width:w,height:h}=ctx.canvas
 ctx.save()
 ctx.translate(w-320,h-198)
 ctx.fillStyle='#061322ec';ctx.beginPath();ctx.roundRect(0,0,295,172,18);ctx.fill()
 const mint='#63f7d8',gold='#ffbf57'
 function label(x,y,t,col='white',s=18){
  ctx.fillStyle=col;ctx.font='600 '+s+'px Bahnschrift,"DIN Alternate","Roboto Condensed",Arial,sans-serif';ctx.fillText(t,x,y)
 }
 function line(x,y,r,a,color,width){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+r*Math.sin(a),y-r*Math.cos(a));ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()
 }
 ctx.fillStyle='#34455d';ctx.fillRect(46,45,46,87)
 for(let i=0;i<4;i++){
  const x=i<2?40:98,y=i%2?118:58,a=p.wheelAngles[i]
  line(x,y,13,a,gold,9);line(x,y,-13,a,gold,9)
 }
 const a=-p.slip+(p.reverse?Math.PI:0)
 if(p.speed>.2){
  line(69,88,64,a,mint,4)
  for(const s of [-1,1])line(69+64*Math.sin(a),88-64*Math.cos(a),15,a+Math.PI+s*.48,mint,4)
 }
 label(140,32,'Ruch auta',mint)
 label(140,60,'Skręt '+Math.round((p.wheelAngles[0]+p.wheelAngles[2])*90/Math.PI)+'°',gold)
 label(140,87,'Bok '+Math.round(p.slip*180/Math.PI)+'°')
 label(140,115,'Przyczepność', '#d2deef',17);label(140,132,'nawierzchni', '#d2deef',16)
 label(140,156,Math.round(p.grip*100)+'%',mint,19)
 ctx.restore()
}
