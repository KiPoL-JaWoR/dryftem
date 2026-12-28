// Planar single-track RWD model. Positive angles turn right.
// Speed in m/s, yaw rate in rad/s, slip = body heading minus velocity heading.
const {sin,cos,atan2,exp,abs,max,min,tanh,sign}=Math
const limit=(n,a,b)=>max(a,min(b,n))
const mix=(from,to,rate,h)=>from+(to-from)*(1-exp(-rate*h))
export function chassis(){
 return {speed:0,reverse:false,brakeHold:0,slip:0,yaw:0,steering:0,gas:0,brake:0,lock:0,ax:0,heading:0,spin:0,hold:0,circle:0,turns:0,arc:0,driveDir:0,cam:0,roll:[0,0,0,0],wheelAngles:[0,0,0,0]}
}
// Fictional workshop tunes. hp is metric horsepower at the engine.
export const tunes=[
 {hp:235,mass:1190,inertia:1650,thrust:6610,grip:1.00,rack:1.12,response:6.2,spin:1.10,feel:'Lekki i zwrotny'},
 {hp:310,mass:1425,inertia:2320,thrust:8190,grip:1.05,rack:.98,response:5,spin:1,feel:'Stabilny w łuku'},
 {hp:420,mass:1390,inertia:2130,thrust:10100,grip:1.02,rack:1.04,response:7.8,spin:1.17,feel:'Ostry gaz i szybka kontra'},
 {hp:192,mass:1495,inertia:2680,thrust:6230,grip:1.06,rack:.92,response:4.2,spin:.89,feel:'Cięższy, łagodny na gazie'},
 {hp:320,mass:1305,inertia:1910,thrust:8790,grip:.99,rack:1.09,response:5.7,spin:1.16,feel:'Szerszeń Mańka'},
 {hp:360,mass:1440,inertia:2310,thrust:9100,grip:1.05,rack:1.02,response:5,spin:1.02,feel:'Gałka i automat'}
]
export function integrate(c,h,input,throttle,braking,hand,assist,dry,gripScale=1,id=0,real=false){
 const tune=tunes[id],{mass,inertia}=tune
 const a=1.28,b=1.42,L=a+b,g=9.81
 // Only count uninterrupted braking at rest. The handbrake never selects R.
 c.brakeHold=!c.reverse&&braking&&!throttle&&!hand&&c.speed===0?c.brakeHold+h:0
 if(c.brakeHold>=.75-1e-9){
  c.reverse=true
  c.brakeHold=c.gas=c.brake=c.hold=c.circle=c.spin=c.arc=c.turns=c.ax=0
 }
 if(c.reverse){
  c.wheelV=c.rpm=c.gear=undefined
  const stop=hand||throttle
  const accel=stop?-(dry?7:4):braking?(dry?3.2:2.1):-2.4
  c.speed=limit(c.speed+accel*h,0,5)
  c.lock=mix(c.lock,hand?1:0,20,h)
  c.steering=mix(c.steering,input*.56,9,h)
  // Low-speed bicycle model with signed wheel travel.
  const curvature=Math.tan(c.steering)/L
  c.slip=c.speed?-Math.atan(b*curvature):0
  c.yaw=-c.speed*cos(c.slip)*curvature
  c.heading+=c.yaw*h
  if(!c.speed&&(!braking||stop))c.reverse=false
  updateWheels(c,h,L,a)
  return
 }
 if(real){for(let j=0;j<4;j++)simulate(c,h/4,input,throttle,braking,hand,assist,dry,gripScale,id);return}
 let v=c.speed,beta=c.slip,r=c.yaw
 c.gas=mix(c.gas,throttle&&!braking?1:0,throttle?tune.response:9,h)
 c.brake=mix(c.brake,braking?1:0,12,h)
 c.lock=mix(c.lock,hand?1:0,hand?23:10,h)
 const mu=(dry?1.09:.51)*gripScale
 const loadF=limit(b/L-.49*c.ax/(g*L),.30,.73)
 const front=mass*g*mu*loadF,rear=mass*g*mu*(1-loadF)*tune.grip
 // A sustained throttle and steering input can break rear grip at low speed.
 // Full lock starts a donut. Allow small thumb movements once committed.
 const power=throttle&&!braking&&!hand&&abs(input)>=(c.circle>.4?.72:.88)
 if(power&&sign(input)!==c.driveDir){c.hold=c.arc=c.turns=0;c.driveDir=sign(input)}
 c.hold=power?min(1.5,c.hold+h):0
 const tight=power&&c.hold>.52&&(v<10||abs(beta)>.83||c.circle>.4)
 c.circle=mix(c.circle,tight?1:0,tight?5:10,h)
 const correction=assist?limit((abs(beta)-.035)*5,0,1):0
 const steerRange=.105+.52/(1+(v/10)**2)
 const opposite=beta*input<0
 let wheel=input*tune.rack*(steerRange+(opposite?min(.48,abs(beta)*.94):0))
 if(assist){
  // Countersteer reacts to body slip and yaw, never to the road centreline.
  wheel=wheel*(1-correction*(opposite?.47:.54))-correction*(beta*.93+r*.077)
 }
 wheel+=(input*.57-wheel)*c.circle
 c.steering=mix(c.steering,limit(wheel,-.69,.69),(opposite||!input?12:7.6)*tune.rack,h)
 const steer=c.steering, longitudinal=max(2.6,v*cos(beta)),side=-v*sin(beta)
 const slipF=steer-atan2(side+a*r,longitudinal),slipR=-atan2(side-b*r,longitudinal)
 const drive=c.gas*min(tune.thrust*(dry?1:.54),tune.hp*735.5*.86/max(v,1))*(1-c.lock)*(assist?1-.53*limit((abs(beta)-.20)*2.7,0,1):1)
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
 // Blend the saturated rear tyres into a tight power slide, keeping momentum
 // and heading continuous. Releasing the controls restores normal grip.
 const spinDir=c.driveDir, grip=c.circle
 const targetV=dry?4.25:3.3
 const yawTarget=spinDir*tune.spin*(dry?2.23:1.88)
 const slideTarget=spinDir*(dry?.84:.93)
 const follow=1-exp(-h*5.5)
 r+=(c.yaw+(yawTarget-c.yaw)*follow-r)*grip
 beta+=(c.slip+(slideTarget-c.slip)*follow-beta)*grip
 c.speed=limit(v+accel*h*(1-grip)+(targetV-v)*grip*(1-exp(-h*3)),0,48)
 if(c.speed<.15){r=0;beta=0}
 c.yaw=limit(r,-3.6,3.6)
 c.slip=limit(beta,-1.62,1.62)
 c.heading+=c.yaw*h
 // Count signed world rotation before the road tangent changes.
 if(c.circle>.01||power&&v<10){
  c.arc+=c.yaw*h
  if(abs(c.arc)>=2*Math.PI){
   c.turns++
   c.arc-=sign(c.arc)*2*Math.PI
  }
 }else c.arc=c.turns=0
 c.spin=mix(c.spin,max(0,drive/rear-.85)+abs(beta)*c.gas+grip*.6,8,h)
 updateWheels(c,h,L,a)
}
function updateWheels(c,h,L,a){
 const steer=c.steering,velocity=c.reverse?-c.speed:c.speed
 // Each tyre rolls about its own axle. Account for the different turn radii.
 const fwd=velocity*cos(c.slip), lateral=-velocity*sin(c.slip)
 for(let i=0;i<4;i++){
  const side=(i<2?-1:1)*.799,isFront=i%2===0
  const steerAngle=isFront?atan2(L*Math.tan(steer),L-side*Math.tan(steer)):0
  c.wheelAngles[i]=steerAngle
  const roadSpeed=(fwd-side*c.yaw)*cos(steerAngle)+(lateral+a*c.yaw)*sin(steerAngle)
  const speed=isFront?roadSpeed:(c.wheelV??((roadSpeed+9*c.spin)*(1-c.lock)))
  c.roll[i]=(c.roll[i]+speed*h/.326)%(2*Math.PI)
 }
}

// High-power RWD. Wheel peripheral speed in m/s, forces in N, angles in radians.
export const builds=[
 {hp:520,base:2.70,front:.52,lag:7,feel:'Krótka reakcja na gaz'},
 {hp:650,base:2.73,front:.51,lag:5,feel:'Stabilny w długim łuku'},
 {hp:780,base:2.73,front:.52,lag:6.5,feel:'Agresywne doładowanie'},
 {hp:580,base:2.70,front:.49,lag:4.7,feel:'Cięższy tył, płynny gaz'},
 {hp:320,base:2.73,front:.52,lag:4.9,feel:'Szerszeń Mańka'},
 {hp:600,base:2.73,front:.51,lag:5.1,feel:'Gałka i automat'}
]
const ratios=[12.1,8.35,6.03,4.63,3.72,3.06]
function simulate(c,h,input,throttle,braking,hand,assist,dry,scale,id){
 const {mass:m,inertia:I,rack,grip}=tunes[id],{hp,base:L,front,lag}=builds[id]
 const a=L*(1-front),b=L-a,v=c.speed,beta=c.slip,r=c.yaw
 const u=v*cos(beta),w=-v*sin(beta)
 c.gas=mix(c.gas,throttle&&!braking?1:0,throttle?lag:10,h)
 c.brake=mix(c.brake,braking?1:0,14,h)
 c.lock=mix(c.lock,hand?1:0,hand?24:12,h)
 const mu=(dry?1.19:.64)*scale
 const weight=limit(front-.51*c.ax/(9.81*L),.29,.75)
 const F=m*9.81*mu*weight,R=m*9.81*mu*(1-weight)*grip
 const slide=limit((abs(beta)-.04)*6,0,1),tight=abs(input)>.87&&v<10&&throttle
 const help=assist&&!tight?limit((abs(beta)-.025)*9,0,1):0
 const range=.12+.65/(1+(v/10)**2)
 const opposite=input*beta<0
 let wheel=input*rack*(range+(opposite?min(.65,abs(beta)):0))
 const counter=atan2(w+a*r,max(u,3))+limit(.22*(input*.95-r)+.15*(input*1.12-beta)+.04*input,-.22,.22)
 wheel+=(counter-wheel)*help
 c.steering=mix(c.steering,limit(wheel,-.84,.84),rack*(opposite?13:9)+help*13,h)
 const d=c.steering,cs=cos(d),sn=sin(d)
 const vf=u*cs+(w+a*r)*sn,side=(w+a*r)*cs-u*sn
 const alpha=atan2(side,max(2.4,abs(vf)))
 const fx=-.96*F*c.brake*tanh(vf)
 const fy=-Math.sqrt(max(0,F*F-fx*fx))*tanh(11*alpha)*(1-.16*slide)
 const lat=fy*cs+fx*sn
 // Shift on ground speed to prevent gratuitous upshifts during wheelspin.
 const shiftSpeed=abs(u)+min(10,abs(w)*1.8)*c.gas
 let gear=c.gear||1
 if(shiftSpeed*ratios[gear-1]*29.3>6350&&gear<6)gear++
 else if(gear>1&&shiftSpeed*ratios[gear-2]*29.3<4900)gear--
 if(c.gear&&gear!==c.gear)c.shift=.105
 c.gear=gear;c.shift=max(0,(c.shift||0)-h)
 const ratio=ratios[gear-1],wheelV=c.wheelV??u
 const rev=max(900+2400*c.gas,wheelV*ratio*29.3)
 c.rpm=mix(c.rpm||950,limit(rev,900,7600),18,h)
 const torque=hp*735.5/680*(.65+.35*Math.sin(Math.PI*min(1,rev/9900)))
 const drive=torque*ratio*.88/.326*c.gas*(1-c.lock)*limit((7650-rev)/500,0,1)*(c.shift?.15:1)*(1-help*limit(abs(beta)-.22,0,.7))
 // Locked differential, combined longitudinal and lateral rear tyre slip.
 const sx=wheelV-u,sy=b*r-w,n=Math.hypot(sx,sy)
 const slip=n/max(3,abs(u))
 const force=R*tanh(11*slip)*(1-.17*limit((slip-.13)*2,0,1))/max(.001,n)
 const rx=sx*force,ry=sy*force
 const effectiveMass=32+1.32*ratio*ratio*(1-c.lock)
 const free=wheelV+(drive-rx-((1-c.gas)*350*tanh(wheelV)))*h/effectiveMass
 c.wheelV=sign(free)*max(0,abs(free)-h*R*(.75*c.brake+2*c.lock)/effectiveMass)
 c.spin=max(0,c.wheelV-u)/9
 const ax=(fx*cs-fy*sn+rx)/m,ay=(lat+ry)/m
 c.ax=mix(c.ax,ax,9,h)
 const yaw=(a*lat-b*ry)/I-.24*r
 c.yaw=limit(r+yaw*h,-5,5)
 const du=u+ax*h,dw=w+ay*h
 c.speed=max(0,Math.hypot(du,dw)-(.19+.00055*v*v)*h)
 const slipAngle=atan2(-dw,du)+c.yaw*h
 c.slip=atan2(sin(slipAngle),cos(slipAngle))
 if(c.speed<.14&&!throttle){c.speed=c.slip=c.yaw=c.wheelV=0}
 c.heading+=c.yaw*h
 const rotating=abs(c.yaw)>.8&&abs(c.slip)>.22&&v<15
 c.circle=mix(c.circle,rotating?1:0,5,h)
 if(rotating||c.circle>.18){
  c.arc+=c.yaw*h
  if(abs(c.arc)>=2*Math.PI){c.turns++;c.arc-=sign(c.arc)*2*Math.PI}
 }else c.arc=c.turns=0
 updateWheels(c,h,L,a)
}
