// Judges score one run. DUAL evaluates the same rules using server telemetry.
export function newCard(){
 return {zones:0,flags:0,meters:0,angle:0,flow:0,streak:0,side:0,changes:0,gap:0,last:0,spins:0,spinning:false}
}
export function lineHit(card,id,kind){
 if(kind==='zone')card.zones|=1<<id
 if(kind==='flag')card.flags|=1<<id
}
export function judgeDrive(card,dt,speed,slip,drifting,reverse){
 const deg=Math.abs(slip)*180/Math.PI
 if(!drifting||reverse||deg<10||deg>63||speed<6){
  card.gap+=dt
  if(card.gap>.65){card.streak=0;card.side=0}
  if(!reverse&&speed>=6&&deg>72&&!card.spinning){
   card.spins++;card.spinning=true;card.streak=0;card.side=0
  }
  if(deg<45)card.spinning=false
  return
 }
 const dist=dt*Math.min(36,speed),sign=Math.sign(slip)
 if(card.side&&sign!==card.side){
  if(card.streak>=12&&card.gap<.65)card.changes++
  card.streak=0
 }
 const stable=card.side===sign&&card.gap===0?Math.max(.25,1-Math.max(0,Math.abs(slip-card.last)-dt*.8)*.4/Math.max(.01,dt)):1
 card.last=slip;card.gap=0;card.side=sign;card.streak+=dist
 card.meters+=dist
 card.angle+=dist*Math.max(0,Math.min(1,(deg-8)/28,(68-deg)/16))*stable
 card.flow+=dist*Math.min(1,card.streak/18)*Math.min(1,speed/16)
}
function count(bits){let n=0;while(bits){bits&=bits-1;n++}return n}
export function marks(card){
 const line=20*Math.min(4,count(card.zones))+5*Math.min(4,count(card.flags))
 const angle=Math.min(50,Math.round(50*card.angle/Math.max(120,card.meters)))
 const style=Math.max(0,Math.round(35*Math.min(1,card.flow/145)+5*Math.min(3,card.changes)-6*card.spins))
 return {line,angle,style,total:line+angle+style}
}
