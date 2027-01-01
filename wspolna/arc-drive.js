import {arcSteer,transfer,donut} from './arc-assist.js?v=a1bd0c17df'
import {settings,dynamics,thermal} from './customs.js'
import {freeRevs} from './exhaust.js?v=brk1'
import {simulate,frontLateralGrip} from './arc-pro.js?v=sud2'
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
 {hp:360,mass:1440,inertia:2310,thrust:9100,grip:1.05,rack:1.02,response:5,spin:1.02,feel:'Gałka i automat'},
 {hp:250,mass:1300,inertia:2020,thrust:7000,grip:1.02,rack:1.08,response:6.1,spin:1.07,feel:'Szybka kontra'}
]
export function integrate(c,h,input,throttle,braking,hand,assist,dry,gripScale=1,id=0,real=false,clutch=false){
 throttle=Number(throttle)||0; braking=Number(braking)||0
 const s=c.setup??=settings(id)
 const pressure=hand?(s.handPower??60)/100:0
 thermal(c,s,h,throttle&&!braking&&!c.reverse)
 const base=tunes[id],motor=builds[id]
 if(c.stalled)throttle=0
 const found=s.careerHP
  ?dynamics(c,s,{...base,hp:s.careerHP,thrust:base.thrust*s.careerHP/base.hp},{...motor,hp:s.careerHP})
  :dynamics(c,s,base,motor)
 return drive(c,h,input,throttle,braking,hand,assist,dry,gripScale,id,real,clutch,s,pressure,...weaken(c.power??1,found))
}
// An engine running dry gives less and less.
const weaken=(k,[tune,build])=>k<1?[{...tune,hp:tune.hp*k,thrust:tune.thrust*k},{...build,hp:build.hp*k}]:[tune,build]
function drive(c,h,input,throttle,braking,hand,assist,dry,gripScale,id,real,clutch,s,pressure,tune,build){
 const {mass,inertia}=tune
 const a=1.28,b=1.42,L=a+b,g=9.81
 // Only count uninterrupted braking at rest. The handbrake never selects R.
 c.brakeHold=!c.reverse&&braking&&!throttle&&!hand&&c.speed===0?c.brakeHold+h:0
 if(c.brakeHold>=.75-1e-9){
  c.reverse=true
  c.brakeHold=c.gas=c.brake=c.hold=c.circle=c.spin=c.arc=c.turns=c.ax=0
 }
 if(c.reverse){
  if(real)c.tyres=null
  if(c.easy)c.arcPower=0
  c.wheelV=c.rpm=c.gear=undefined;c.revMix=0
  const stop=hand||throttle
  const accel=stop?-(2.4+(dry?4.6:1.6)*(throttle?1:pressure)):braking?braking*(dry?3.2:2.1):-2.4
  c.speed=limit(c.speed+accel*h,0,5)
  c.lock=mix(c.lock,pressure,20,h)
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
 if(real)return simulate(c,h,input,throttle,braking,hand,assist,dry,gripScale,tune,build,clutch,pressure)
 let v=c.speed,beta=c.slip,r=c.yaw
 c.gas=mix(c.gas,braking?0:throttle,throttle?tune.response:dry&&gripScale>.6?12.5:9,h)
 c.brake=mix(c.brake,braking,12,h)
 c.lock=mix(c.lock,pressure,hand?(s.hydro?65:23):10,h)
 // Store engine energy only while the driver holds the clutch under power.
 c.kick=max(0,(c.kick||0)-h)
 if(clutch){c.wind=min(1,(c.wind||0)*Math.exp(-h*2.6*(1-throttle))+h*throttle*5);c.kick=0}
 else if(c.wind){if(throttle>.3&&!braking&&!hand)c.kick=.24*c.wind;c.wind=0}
 const kick=c.kick/.24
 freeRevs(c,h,clutch,tune.response)
 // Smoothly restore the rear contact patch off power on asphalt only.
 const road=dry?limit((gripScale-.60)/.15,0,1):0
 const easy=!!c.easy
 const coast=(easy?1-.85*abs(input):1)*.5*road*(1-c.gas)*(1-c.lock)*(1-c.brake)
 const sliding=coast*limit((abs(beta)-.025)*9,0,1)
 const mu=(dry?1.09:.51)*gripScale*(1+road*(.075+.1*(1-gripScale)))
 const loadF=limit(b/L-(.49+s.height/100)*(c.pitchAx??c.ax)/(g*L),.30,.73)
 // Damaged wheels: the outer side of a turn carries more, so it matters which.
 const W=c.wheelGrip,sure=c.sure??1,lean=W?.25*limit(v*c.yaw/12,-1,1):0
 const hold=i=>W?W[i]*(.5+lean)+W[i+2]*(.5-lean):1
 const front=mass*g*mu*loadF*hold(0),rear=mass*g*mu*(1-loadF)*tune.grip*(1+.18*coast)*hold(1)*(c.chains||1)
 // A sustained throttle and steering input can break rear grip at low speed.
 // Full lock starts a donut. Allow small thumb movements once committed.
 const tight=!easy&&donut(c,h,input,clutch||sure===0?0:throttle,braking,hand)
 if(tight)c.spinSide=c.driveDir
 c.circle=mix(c.circle,tight?1:0,tight?5:10,h)
 const strength=(c.padAssist??1)*(s.counter??100)/100*sure
 const correction=assist?strength*limit((abs(beta)-.035)*5,0,1):0
 const steerRange=.105+.52/(1+(v/10)**2)
 const opposite=beta*input<0
 let wheel=input*tune.rack*(steerRange+(opposite?min(.48,abs(beta)*.94):0))
 if(easy){
  // Direct rack. Speed limits steering at road speeds, never pedal position.
  const range=.12+.48/(1+(max(0,v-7)/7)**2)
  wheel=input*tune.rack*range
 }else if(assist){
  // Countersteer reacts to body slip and yaw, never to the road centreline.
  wheel=wheel*(1-correction*(opposite?.47:.54))-correction*(beta*.93+r*.077)
 }
 if(!easy&&assist)wheel+=strength*(arcSteer(c,wheel,input,a,false)-wheel)
 wheel+=(input*.57-wheel)*c.circle
 const rackLimit=s.steerDeg*Math.PI/180
 c.steering=mix(c.steering,limit(wheel,-rackLimit,rackLimit),easy?13:((opposite||!input?12+coast*5:7.6)+correction*19)*tune.rack,h)
 if(!easy&&assist&&c.circle<.2&&strength)c.steering+=strength*(transfer(c,c.steering,h*strength,input)-c.steering)
 c.steering=limit(c.steering,-rackLimit,rackLimit)
 r=c.yaw
 const steer=c.steering, longitudinal=max(2.6,v*cos(beta)),side=-v*sin(beta)
 const slipF=steer-atan2(side+a*r,longitudinal)
 // Rear contact patch relaxation. Keep response fast near standstill.
 const rearAngle=-atan2(side-b*r,longitudinal)
 const slipR=c.rearAngle=mix(c.rearAngle??rearAngle,rearAngle,Math.max(32,v/.32),h)
 // Recover longitudinal force lost to wheelspin, bounded by the same engine power.
 const pull=1+((tune.traction??1)-1)*.68*limit(abs(beta)*4,0,1)
 const drive=(clutch?0:c.gas*(1+.35*kick))*min(tune.thrust*pull*(dry?1:c.chains?.72:.54),tune.hp*735.5*.86/max(v,1))*(1-c.lock)*(assist?1-.38*strength*limit((abs(beta)-.65)*4,0,1):1)
 const fxF=-.92*c.brake*front
 // Approximate the automatic gear from road speed in the single-track model.
 const ratio= v<14?12.1:v<23?8.35:v<34?6.03:4.63
 const drag=clutch?0:coast*min(1,v/5)*(12+.033*v*ratio/.326)*ratio*.91/.326
 const longitudinalLimit=rear*(tune.traction??1)
 const fxR=limit(drive-drag-.7*c.brake*rear-c.lock*longitudinalLimit,-longitudinalLimit,.94*longitudinalLimit)
 // Combined braking/traction leaves only part of each tyre's grip for cornering.
 const capacity=(f,x)=>Math.sqrt(max(0,f*f-x*x))
 const tire=(alpha,f,stiff)=>f*tanh(stiff*alpha)*(1-.13*limit((abs(alpha)-.14)*2,0,1))
 const fyF=(1-.06*(c.frontBump||0))*(frontLateralGrip(s)*(1-.16*coast))*tire(slipF,capacity(front,fxF),12)*min(1,v/2)
 // Sustained wheelspin reduces rear side grip, especially on heavy cars.
 const spinning=assist&&strength&&!clutch?strength*c.gas*limit((abs(beta)-.045)*9,0,1)*limit((v-5)/4,0,1):0
 const fyR=(1-.06*(c.rearBump||0))*(1-spinning*(.22+.16*limit((5.5-tune.thrust/mass)/1.3,0,1)))*tire(slipR,capacity(rear,fxR/(tune.traction??1))*(tune.sideGrip??1),16-s.diffLock*.05)*(1-.93*c.lock)*(1-.12*(s.diffLock-40)/60*c.gas*min(1,abs(beta)*4))*(1-.55*kick)
 const fx=fxF*cos(steer)-fyF*sin(steer)+fxR
 const frontSide=fyF*cos(steer)+fxF*sin(steer)
 const fy=frontSide+fyR
 const accel=(fx*cos(beta)-fy*sin(beta))/mass-.24-.003*v*v
 c.ax=mix(c.ax,fx/mass,8,h)
 c.pitchAx=mix(c.pitchAx??0,c.ax,18+3*s.spring,h)
 const turn=(fy*cos(beta)+fx*sin(beta))/(mass*max(v,2.6))
 let yawAcc=(a*frontSide-b*fyR)/inertia-(.32+sliding*(r*beta>0?3.5:.65))*r
 if(easy){
  // Dampen excess rotation without moving the rack. Let momentum carry a
  // short lift, and respond immediately to a change in steering direction.
  const pace=limit((v-2)/4,0,1)*sure
  const target=limit(v*Math.tan(steer)/L,-1.7,1.7)
  const yawHelp=assist?strength:0
  yawAcc+=(target-r)*(4+3*yawHelp)*pace
  yawAcc-=beta*(3+4*yawHelp)*pace
 }else if(assist){
  const target=input*.56*(opposite?.5:1)*min(1,v/8)
  yawAcc+=correction*(1-c.gas)*((target-r)*3.2-2.2*beta)
 }
 r+=yawAcc*h
 const low=(easy?limit((4-v)/2,0,1):limit((6-v)/3,0,1))*(.25+.75*sure),kinematic=v*Math.tan(steer)/L
 r=mix(r,kinematic,low*23,h)
 beta=mix(beta+(r-turn)*h,-atan2(b*kinematic,max(v,1)),low*18,h)
 // Blend the saturated rear tyres into a tight power slide, keeping momentum
 // and heading continuous. Releasing the controls restores normal grip.
 const spinDir=c.spinSide||0, grip=c.circle
 // At full lock balance wheel thrust against scrub, without setting a speed.
 const scrub=(dry?.23:.3)*v*v
 const spinAccel=limit(drive/mass-scrub,-5,4)
 const yawTarget=spinDir*tune.spin*(dry?2.23:1.88)
 const slideTarget=spinDir*(dry?.84:.93)
 const follow=1-exp(-h*5.5)
 r+=(c.yaw+(yawTarget-c.yaw)*follow-r)*grip
 beta+=(c.slip+(slideTarget-c.slip)*follow-beta)*grip
 let net=accel*(1-grip)+spinAccel*grip
 if(easy){
  // Carry a powered arc through short lifts. Brake, clutch and loss of
  // steering release it immediately. No residual propulsion off throttle.
  const effort=sure*limit(abs(steer)/.45,0,1)*limit((v-1)/2,0,1)*limit((18-v)/6,0,1)
  const power=clutch||braking||hand?0:Number(throttle)
  c.arcPower=mix(c.arcPower||0,power,power?8:2.7,h)
  const arc=effort*(hand||braking||clutch?0:limit(c.arcPower*2.7,0,1))
  const help=assist?strength:0
  const side=sign(steer)
  const curve=side*min(1.95,v*.29,(dry?12:8)*gripScale/max(v,1))*min(1,abs(steer)/.65)
  const slide=side*(.14+(.66-.07*help)*c.arcPower)*min(1,abs(steer)/.5)
  r+=(mix(c.yaw,curve,5+2*help,h)-r)*arc
  beta+=(mix(c.slip,slide,4+help,h)-beta)*arc
  net+=(min(drive/mass,4.5, longitudinalLimit/mass)*(throttle?1:0)-.034*v*v-.22-net)*arc
  if(!throttle)net=min(net,-.22)
 }
 c.speed=easy?limit(v+net*h,0,48):limit(v+accel*h*(1-grip)+spinAccel*h*grip,0,48)
 if(c.speed<.15){r=0;beta=0}
 c.yaw=limit(r,-3.6,3.6)
 c.slip=limit(beta,-1.62,1.62)
 c.heading+=c.yaw*h
 // Count signed world rotation before the road tangent changes.
 if(c.circle>.01||(abs(c.yaw)>.8&&abs(beta)>.22&&v<15)){
  c.arc+=c.yaw*h
  if(abs(c.arc)>=2*Math.PI){
   c.turns++
   c.arc-=sign(c.arc)*2*Math.PI
  }
 }else c.arc=c.turns=0
 c.spin=mix(c.spin,kick+(W?min(1.5,max(0,drive/longitudinalLimit-.85)):max(0,drive/longitudinalLimit-.85))+abs(beta)*c.gas+grip*.6,8,h)
 updateWheels(c,h,L,a)
}
function updateWheels(c,h,L,a){
 const steer=c.steering,velocity=c.reverse?-c.speed:c.speed
 // Each tyre rolls about its own axle. Account for the different turn radii.
 const fwd=velocity*cos(c.slip), lateral=-velocity*sin(c.slip)
 for(let i=0;i<4;i++){
  const side=(i<2?-1:1)*.799,isFront=i%2===0
  const steerAngle=isFront?atan2(L*Math.tan(steer),L-side*Math.tan(steer)):0
  c.wheelAngles[i]=limit(steerAngle,-c.setup.steerDeg*Math.PI/180,c.setup.steerDeg*Math.PI/180)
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
 {hp:600,base:2.73,front:.51,lag:5.1,feel:'Gałka i automat'},
 {hp:400,base:2.70,front:.53,lag:6.2,feel:'Płynne oddawanie mocy'}
]

// Team liveries retain the two in-game E46 setups.
for(const i of [2,1]){
 tunes.push({...tunes[i]})
 builds.push({...builds[i]})
}
