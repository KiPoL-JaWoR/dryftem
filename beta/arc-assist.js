// Rack control only. Keep enough front tyre slip to carve an arc under power.
export function arcSteer(c,request,input,a,pro){
 const {speed:v,slip:beta,yaw:r}=c
 const dir=Math.sign(beta),slip=Math.abs(beta)
 if(v<5||slip<.065||slip>1.45)return request
 const clamp=(n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n))
 const weight=clamp((slip-.065)/.10)*clamp((v-5)/3)*clamp((1.45-slip)/.35)
 const power=c.gas*(1-c.brake)
 const aim=power*clamp(.405+.19*dir*input-.27*clamp(-dir*input)**2,0,.62)
 const flow=Math.atan2(-v*Math.sin(beta)+a*r,Math.max(3,v*Math.cos(beta)))
 const yawGoal=dir*(Math.min(1,8/v)+(aim-slip)*2.1)
 const bite=dir*(pro?.046:.072)+clamp((yawGoal-r)*(pro?.115:.165),-.22,.22)
 return request+weight*(flow+bite-request)
}

// When the tail crosses over, let the rack follow the velocity through zero
// instead of holding the previous turn until the new slide is established.
export function transfer(c,wheel,h,input){
 const b=c.slip,d=Math.abs(b)
 if(c.reverse||c.speed<6||d>1.45){c.swing=0;c.transferTime=0;return wheel}
 if(d>.17&&input*b<-.105)c.swing=Math.sign(input)
 if(!input||c.swing*input<0||b*c.swing>.24)c.swing=0
 if(c.swing&&d>.15&&c.swing*b<0)c.transferTime=.62
 else c.transferTime=Math.max(0,(c.transferTime||0)-h)
 if(!c.transferTime)return wheel
 const t=Math.max(0,Math.min(1,(.25-d)/.13))
 if(c.swing&&input*c.swing>0&&c.gas>.3){
  const wanted=c.swing*(1.25+Math.abs(input)*.35)
  c.yaw+=(wanted-c.yaw)*(1-Math.exp(-h*8*t*Math.abs(input)))
 }
 return wheel+(-b-wheel)*t*t*(3-2*t)
}
