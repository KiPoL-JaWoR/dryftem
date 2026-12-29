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
