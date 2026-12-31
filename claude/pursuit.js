import * as T from './three.js'
import {garage} from './coupe.js'
import {chassis} from './drift.js'
const {sin,cos,min,max,abs,exp,PI}=Math
const clamp=(n,a,b)=>min(b,max(a,n))
export function patrol(scene,road,draw,canvas){
 // The plain mesh feeds the software-drawn mirror; the road gets the full car.
 const plain=garage(null)('police'),motion=chassis()
 let car=plain
 const lamp=new T.PointLight(0x278bff,0,14,1.5)
 car.visible=false;scene.add(car,lamp)
 const cam=new T.PerspectiveCamera(26,420/114,.1,95),g=canvas.getContext('2d')
 let free,s,u,speed,elapsed,close,delay,slide,steer,lastFrame
 const state={get car(){return car},lamp,reset,update,mirror,hit(d,k){motion.crash=d;speed*=max(0,1-k/95);slide=0;free=true}}
 function reset(full){
  if(full&&car===plain){
   scene.remove(plain);plain.visible=true
   car=garage(true)('police',true);scene.add(car)
  }
  motion.crash=null;state.vx=state.vz=0;free=false;s=-23;u=1.6;speed=elapsed=close=slide=steer=0;delay=8;lastFrame=-1
  car.visible=false;lamp.intensity=0;state.gap=23;state.risk=0;state.time=0;state.red=false
 }
 reset()
 function update(dt,z,x,v,lot){
  elapsed+=dt
  const p=lot||road(z,x)
  let X,Z,yaw,turn,target
  if(lot)free=true
  if(free){
   // Pursue in world space after leaving the road. Never snap to a nearer bend.
   const dx=p[0]-car.position.x,dz=p[2]-car.position.z,d=Math.hypot(dx,dz)
   const heading=-car.rotation.y,err=Math.atan2(dx,-dz)-heading
   turn=Math.atan2(sin(err),cos(err))
   delay-=dt
   if(delay<=0&&abs(turn)>.58&&speed>10){slide=.76;delay=6+Math.random()*4}
   slide=max(0,slide-dt)
   const rate=slide?.65:2.35
   yaw=heading+clamp(turn,-dt*rate,dt*rate)
   target=min(33,max(0,(d-4)*1.25+v*.78))*max(.2,cos(turn))
   speed+=clamp(target-speed,-12*dt,5.6*dt)
   speed*=motion.crash?.dead?0:1;const advance=min(max(0,d-3.8),speed*dt)
   X=car.position.x+sin(yaw)*advance;Z=car.position.z-cos(yaw)*advance
   steer=slide?Math.sign(turn)*3:0
  }else{
  const gap=z-s,bend=road(s+14,0)[3]-road(s,0)[3]
  turn=Math.atan2(sin(bend),cos(bend))
  delay-=dt
  if(delay<=0&&abs(turn)>.28&&speed>11){delay=6+Math.random()*5;slide=1.25}
  slide=max(0,slide-dt)
  target=min(39,44/(1+abs(turn)*1.6),max(0,v*.83+(gap-4)*1.35))*(slide?.44:1)
  speed+=clamp(target-speed,-13*dt,6.7*dt)
  s+=clamp(gap-4.65,-5.5*dt,speed*dt)
  const aim=clamp(x*.86+sin(elapsed*1.6)*.52+turn*(slide?5:1),-3.4,3.4)
  steer+=clamp((aim-u)*2-steer,-7*dt,7*dt)
  u+=steer*dt
  ;[X,,Z,yaw]=road(s,u)
  }
  state.vx=sin(yaw)*speed;state.vz=-cos(yaw)*speed;car.position.set(X,0,Z);car.rotation.y=-yaw-Math.atan2(steer,max(speed,5))*.65
  motion.roll=motion.roll.map(a=>a+speed*dt/.326)
  motion.wheelAngles[0]=motion.wheelAngles[2]=clamp(turn*.45+steer*.08,-.45,.45)
  // Shown only: how far the body points away from its path, for the tyre smoke.
  const drift=Math.atan2(steer,max(speed,5))*.65
  car.userData.sample={...motion,wheelAngles:motion.wheelAngles.slice(),brake:target<speed-2,speed,slip:drift,drifting:slide>0&&speed>4,lock:target<speed-9&&speed>7?1:0}
  car.userData.update(motion,target<speed-2,true)
  const dist=Math.hypot(X-p[0],Z-p[2])
  const red=state.red=(elapsed%.8)<.4,flash=elapsed%.2<.135
  car.userData.flash(red,flash)
  lamp.position.set(X,1.85,Z);lamp.color.set(red?0xff1525:0x1675ff);lamp.intensity=flash?24:3
  car.visible=true
  close=clamp(close+dt*(dist<7&&v<8?1:-1.6),0,3)
  state.gap=dist;state.risk=close/3;state.time=elapsed
  if(close>=3)return 'Zatrzymany!'
  if(elapsed>=60||(free?dist:z-s)>=105)return 'Uciekłeś!'
 }
 function mirror(z,x,pose){
  if(elapsed-lastFrame<.066)return
  lastFrame=elapsed
  const [X,,Z,a]=pose||road(z,x),px=car.position.x,pz=car.position.z
  cam.position.set(X,1.78,Z)
  cam.rotation.set(-.085,-a+PI,0,'YXZ');cam.updateMatrixWorld()
  if(car!==plain){
   plain.position.copy(car.position);plain.rotation.copy(car.rotation)
   plain.userData.update(motion,car.userData.sample?.brake,true);plain.userData.flash(state.red,elapsed%.2<.135)
  }
  const proj=(x,y,z)=>{let p=new T.Vector3(x,y,z).project(cam);return [(p.x+1)*210,(1-p.y)*57,p.z]}
  const sky=g.createLinearGradient(0,0,0,114);sky.addColorStop(0,'#1c355a');sky.addColorStop(.33,'#7695ad');sky.addColorStop(.34,'#1c292f');sky.addColorStop(1,'#101929')
  g.fillStyle=sky;g.fillRect(0,0,420,114)
  for(let i=64;!pose&&i>1;i-=2){
   const quad=(l,r,c)=>{
    g.beginPath()
    for(const [d,side] of [[i,l],[i,r],[i+2,r],[i+2,l]]){
     const [a,,b]=road(z-d,side),[X,Y,D]=proj(a,0,b)
     if(D>1||D<0)return
     g.lineTo(X,Y)
    }
    g.closePath();g.fillStyle=c;g.fill()
   }
   quad(-5.6,5.6,'#465263');quad(-5.6,-5.27,i%4?'#d94435':'#fff');quad(5.27,5.6,i%4?'#d94435':'#fff')
  }
  const [cx,cy,d]=proj(px,1.55,pz)
  if(d>0&&d<1&&cx>-90&&cx<510&&state.gap>2.8){
   draw(g,plain,cam,420,114,true)
   const size=min(120,500/state.gap),glow=g.createRadialGradient(cx,cy,0,cx,cy,size)
   glow.addColorStop(0,'#fff');glow.addColorStop(.23,state.red?'#ff1627cc':'#007bffdd');glow.addColorStop(1,'#00000000')
   g.fillStyle=glow;g.fillRect(cx-size,cy-size,2*size,2*size)
  }
 }
 return state
}
