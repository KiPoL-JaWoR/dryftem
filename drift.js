// Planar single-track RWD model. Positive angles turn right.
// Speed in m/s, yaw rate in rad/s, slip = body heading minus velocity heading.
const {sin,cos,atan2,exp,abs,max,min,tanh,sign}=Math
const limit=(n,a,b)=>max(a,min(b,n))
const mix=(from,to,rate,h)=>from+(to-from)*(1-exp(-rate*h))
export function chassis(){
 return {speed:0,slip:0,yaw:0,steering:0,gas:0,brake:0,lock:0,ax:0,heading:0,spin:0}
}
export function integrate(c,h,input,throttle,braking,hand,assist,dry){
 const a=1.28,b=1.42,L=a+b, mass=1280,inertia=2010,g=9.81
 let v=c.speed,beta=c.slip,r=c.yaw
 c.gas=mix(c.gas,throttle&&!braking?1:0,throttle?5:9,h)
 c.brake=mix(c.brake,braking?1:0,12,h)
 c.lock=mix(c.lock,hand?1:0,hand?23:10,h)
 const mu=dry?1.09:.51
 const loadF=limit(b/L-.49*c.ax/(g*L),.30,.73)
 const front=mass*g*mu*loadF,rear=mass*g*mu*(1-loadF)
 const correction=assist?limit((abs(beta)-.035)*5,0,1):0
 const steerRange=.105+.52/(1+(v/10)**2)
 const opposite=beta*input<0
 let wheel=input*(steerRange+(opposite?min(.48,abs(beta)*.94):0))
 if(assist){
  // Countersteer reacts to body slip and yaw, never to the road centreline.
  wheel=wheel*(1-correction*(opposite?.47:.54))-correction*(beta*.93+r*.077)
 }
 c.steering=mix(c.steering,limit(wheel,-.69,.69),opposite||!input?12:7.6,h)
 const steer=c.steering, longitudinal=max(2.6,v*cos(beta)),side=-v*sin(beta)
 const slipF=steer-atan2(side+a*r,longitudinal),slipR=-atan2(side-b*r,longitudinal)
 const drive=c.gas*min(dry?7200:3890,141000/max(v,1))*(1-c.lock)*(assist?1-.53*limit((abs(beta)-.20)*2.7,0,1):1)
 const fxF=-.92*c.brake*front
 const fxR=limit(drive-.7*c.brake*rear-c.lock*rear,-rear,.94*rear)
 // Combined braking/traction leaves only part of each tyre's grip for cornering.
 const capacity=(f,x)=>Math.sqrt(max(0,f*f-x*x))
 const tire=(alpha,f,stiff)=>f*tanh(stiff*alpha)*(1-.13*limit((abs(alpha)-.14)*2,0,1))
 const fyF=tire(slipF,capacity(front,fxF),12)*min(1,v/2)
 const fyR=tire(slipR,capacity(rear,fxR),14)*(1-.93*c.lock)
 const fx=fxF*cos(steer)-fyF*sin(steer)+fxR
 const frontSide=fyF*cos(steer)+fxF*sin(steer)
 const fy=frontSide+fyR
 const accel=(fx*cos(beta)-fy*sin(beta))/mass-.24-.003*v*v
 c.ax=mix(c.ax,fx/mass,8,h)
 const turn=(fy*cos(beta)+fx*sin(beta))/(mass*max(v,2.6))
 let yawAcc=(a*frontSide-b*fyR)/inertia-.32*r
 if(assist){
  const target=input*.56*(opposite?.5:1)*min(1,v/8)
  yawAcc+=correction*((target-r)*4.3-3.1*beta)
 }
 r+=yawAcc*h
 const low=limit((6-v)/3,0,1),kinematic=v*Math.tan(steer)/L
 r=mix(r,kinematic,low*23,h)
 beta=mix(beta+(r-turn)*h,-atan2(b*kinematic,max(v,1)),low*18,h)
 c.speed=limit(v+accel*h,0,48)
 if(c.speed<.15){r=0;beta=0}
 c.yaw=limit(r,-3.6,3.6)
 c.slip=limit(beta,-1.62,1.62)
 c.heading+=c.yaw*h
 c.spin=mix(c.spin,max(0,drive/rear-.85)+abs(beta)*c.gas,8,h)
}
