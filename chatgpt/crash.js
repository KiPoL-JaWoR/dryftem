import {box,resolve,damage,condition,read,write,repair,summary} from './impact.js'
import {crashArt} from './crashArt.js'
import {crashSound} from './sound.js'
const {min,max,sin,cos,abs,hypot}=Math
const by=id=>document.getElementById(id)
export function makeCrash(scene,cpu,buzz,hot=null,rich=()=>false,airy=()=>false){
 const level=by('damageLevel'),debug=by('damageDebug'),multi=by('damageDual'),hud=by('damageBadge')
 level.value=read('dryftem_damageLevel','2')
 multi.checked=read('dryftem_damageDual','0')==='1'
 multi.onchange=()=>write('dryftem_damageDual',+multi.checked)
 level.onchange=()=>write('dryftem_damageLevel',level.value)
 const art=crashArt(scene,hot)
 let clock=0,events=[],grind=[],status='',fallen={},cool=new Map(),shake=0,slow=0,lastFX=-1,notice='',until=0,pulseEnd=0,peerPulse=0,serial=0,police=null,lastIncoming=0
 const enabled=()=>Number(level.value)
 function reset(){
  clock=shake=slow=peerPulse=lastIncoming=serial=until=0;lastFX=-1;events=[];grind=[];fallen={};cool.clear();police=null;notice=''
  hud.hidden=true;art.clear()
 }
 function snapshot(){return {clock,events,fallen,police,grind}}
 function emit(e){
  events=[...events.filter(q=>clock-q.at<8).slice(-13),{...e,at:clock}]
 }
 function tick(c,dt,id,model,pos,heading,near,unit,duo){
  clock+=dt;if(clock>pulseEnd)peerPulse=0;shake=max(0,shake-dt);slow=max(0,slow-dt)
  const real=enabled()===2
  c.crash=enabled()?condition(id):null
  c.crashHit=''
  if(!enabled())return
  const rear=model.coupe?2.37:model.wagon?2.41:2.08
  const offset=(rear-2.12)/2
  const A=box('auto',pos[0]-sin(heading)*offset,pos[2]+cos(heading)*offset,1.76,rear+2.12,heading)
  const startX=A.x,startZ=A.z
  const mass=(model.wagon?1495:model.coupe?1425:1260)+(c.setup.v8?52:0)-(c.setup.light?110:0)
  const hurt=(e,other)=>{
   const k=e.impact
   if(k<1.6)return
   const before=c.crash
   c.crash=damage(before,e.x,e.z+offset,k,real)
   repair(id,c.crash)
   c.crashHit=e.kind
   c.hitRecord=e.kind+' · '+Math.round(k)+' km/h · '+c.crash.zone
   notice=e.kind+' · '+c.crash.zone;until=clock+1.6
   if(other?.kind==='radiowóz'){
    police=damage(police,-e.x,-e.z,k,true)
    unit.hit(police,k)
   }
   if(other?.kind==='partner'){pulseEnd=clock+.38;serial=serial%7+1;peerPulse=serial*16+min(15,max(1,Math.round(k/5)))}
   const lost=(before?.parts||0)^(c.crash.parts||0)
   emit({...e,lost,glass:before?.lamps!==c.crash.lamps,color:c.setup.paint||model.paintConfig.color,yaw:heading,v:c.speed})
   shake=min(.55,.06+k*.007)
   if(k>55&&!duo.active)slow=.28
   buzz(100+min(300,k*3),min(.96,k/60),.44)
   crashSound(k,!!(before?.lamps!==c.crash.lamps),false)
  }
  const test=o=>{
   if(cpu&&o.g)return
   if(o.id!=null&&fallen[o.id])return
   const e=resolve(A,o,c,heading,mass,real)
   if(!e)return
   if(o.g&&(e.soft||o.kind==='latarnia'&&e.approach>8)){
    fallen={...fallen,[o.id]:{t:clock,dx:-e.nx,dz:-e.nz,speed:min(9,1+e.approach*.42)}}
    if(e.soft)emit({...e,scatter:true,yaw:heading,v:c.speed})
    if(e.kind==='pachołek')crashSound(4,false,false)
   }
   const key=o.mobile?o.kind:o
   if((cool.get(key)||0)<=clock&&e.impact>1.6){
    cool.set(key,clock+.33);hurt(e,o)
   }else if(!e.soft&&c.speed>4&&clock-lastFX>.13){
    lastFX=clock;emit({...e,scrape:true,yaw:heading,v:c.speed});crashSound(5,false,true)
   }
  }
  for(const o of near)test(o)
  if(unit?.time&&unit.car.visible){
   const b=unit.car
   test(Object.assign(box('radiowóz',b.position.x,b.position.z,1.78,4.35,-b.rotation.y),{mobile:true,vx:unit.vx,vz:unit.vz}))
  }
  const peer=multi.checked&&duo.contact
  if(peer){
   test(Object.assign(box('partner',peer.x,peer.z,1.76,4.32,peer.yaw),peer,{mobile:true}))
   if(peer.pulse!==lastIncoming){
    lastIncoming=peer.pulse
    if(peer.pulse&&hypot(A.x-peer.x,A.z-peer.z)<6&&(cool.get('partner')||0)<clock-.2){
     const u=(peer.x-A.x)*A.c+(peer.z-A.z)*A.s,w=(peer.z-A.z)*A.c-(peer.x-A.x)*A.s
     const impact=(peer.pulse%16)*5
     c.speed*=max(.25,1-impact/110)
     cool.set('partner',clock+.45)
     hurt({x:max(-.88,min(.88,u)),z:max(-2.1,min(2.1,w)),cx:A.x,cz:A.z,nx:0,nz:0,kind:'partner',impact})
    }
   }
  }
  if((c.frontBump+c.rearBump>.45&&c.setup.height<=-2||c.crash?.pipe)&&c.speed>6&&clock-lastFX>.18){
   lastFX=clock;emit({cx:A.x-A.s,cz:A.z+A.c,nx:-A.s,nz:A.c,scrape:true,yaw:heading,v:c.speed})
   crashSound(4,false,true)
  }
  if(A.x!==startX||A.z!==startZ)return [A.x-startX,A.z-startZ]
 }
 function mechanics(c,dt,id){
  const d=c.crash
  if(!d||enabled()!==2)return
  if(d.pull)c.yaw+=d.pull*dt*min(c.speed,18)*.33
  if(d.leak){
   c.coolant=(c.coolant??max(85,c.water||0))+dt*(1.9+c.speed*.085)
   c.water=max(c.water||0,c.coolant)
   // Boiled dry: the driver decides what happens next.
   if(c.coolant>=120){c.coolant=120;if(c.fail&&c.fail.boil==null)c.fault='engine'}
  }
 }
 // Bare rims grinding along the road. wheels: how hard each one sprays.
 let wait=[0,0,0,0]
 // The carcass has jumped off a rim and rolls away on its own.
 function shed(c,[X,,Z],heading,i){
  const u=i<2?-.8:.8,w=i%2?1.37:-1.33,C=cos(heading),S=sin(heading),way=heading-c.slip+(c.reverse?Math.PI:0),out=i<2?-1:1
  emit({shed:true,scatter:true,kind:'guma',impact:0,cx:X+C*u-S*w,cz:Z+S*u+C*w,nx:C*out,nz:S*out,yaw:way,v:c.speed})
  shake=max(shake,.5);buzz(260,.9,.9)
 }
 function rims(c,dt,[X,,Z],heading,wheels){
  if(!enabled())clock+=dt
  if(grind.length&&clock-grind[0].at>1.4)grind=grind.filter(e=>clock-e.at<1.4)
  for(let i=0;i<4;i++){
   if(!wheels[i]){wait[i]=0;continue}
   wait[i]-=dt
   if(wait[i]>0)continue
   wait[i]=.075
   const u=i<2?-.8:.8,w=i%2?1.37:-1.33,C=cos(heading),S=sin(heading),way=heading-c.slip+(c.reverse?Math.PI:0)
   // Thrown backwards, off the lower edge of the wheel.
   grind=[...grind.slice(-37),{at:clock,cx:X+C*u-S*w,cz:Z+S*u+C*w,nx:-S*.9,nz:C*.9,scrape:true,rim:wheels[i],yaw:way,v:c.speed*.7}]
  }
 }
 return {set status(text){status=text},art:art.group,reset,tick,mechanics,snapshot,enabled,rims,shed,after(){clock+=1/60},
  get real(){return enabled()===2},
  get rate(){return enabled()&&slow>0?.36:1},
  outgoing(d){return multi.checked&&enabled()?2+2*((d?.parts||0)+16*(d?.lamps||0)+256*peerPulse):0},
  draw(stage,state,pose,d,play,replay=false){
   const on=!!enabled()&&(play||replay)
   art.draw(stage,state,pose,d,on,debug.checked&&!replay&&on,rich(),airy())
   if(!replay){
    const show=on&&(d||debug.checked)||play&&status
    hud.hidden=!show
    if(show)hud.textContent=clock<until?notice:status?status:debug.checked?'Obrysy kolizji':summary(d)
   }
  },
  shake(cam,c){
   if(!enabled())return
   cam.rotation.z+=shake*.075*sin(clock*65)+(enabled()===2&&c.crash?.bent?.006*sin(clock*c.speed*4):0)
  }
 }
}
