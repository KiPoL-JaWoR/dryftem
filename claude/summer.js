import * as T from './three.js'
import {garage} from './coupe.js'
import {chassis} from './drift.js'

const {sin,cos,min,max,PI}=Math
const clip=x=>max(0,min(1,x))
const ease=x=>clip(x)**2*(3-2*clip(x))
const by=id=>document.getElementById(id)
const duration=30

// A moving frame around a coastal bend. Longitudinal distance is measured
// along the centreline, so tyre smoke and markings stay in road coordinates.
export function summer(renderer,world,softwareCar){
 const modal=by('summer'),canvas=by('ocean'),g=canvas.getContext('2d')
 const panorama=new Image(),score=by('summerScore')
 panorama.src='../beta/sea.webp'
 const cam=new T.PerspectiveCamera(45,1,.05,160),stage=new T.Scene()
 const sun=new T.DirectionalLight(0xffefd7,3.8)
 sun.position.set(6,8,-4)
 stage.add(sun,new T.HemisphereLight(0xc5efff,0x939ab0,2.1))
 let cars,clock=null,offset=0,muted=false
 const motion=[chassis(),chassis()]
 const R=46
 function road(s,u=0,y=0){
  return new T.Vector3((R+u)*cos(s/R)-R,y,-(R+u)*sin(s/R))
 }
 function stop(){
  score.pause();score.currentTime=0;clock=null
  if(modal.open)modal.close()
 }
 function play(){
  if(!cars){
   const make=garage(!renderer.cpu)
   cars=[make(2),make(0)]
   for(const car of cars){stage.add(car);car.userData.lights(true)}
  }
  stage.environment=world.environment
  muted=by('music').getAttribute('aria-pressed')==='false'
  by('summerMute').textContent=muted?'DŹWIĘK WYŁ.':'DŹWIĘK WŁ.'
  offset=0;clock=performance.now()
  modal.showModal()
  paint(0)
  score.currentTime=0;score.muted=muted;score.volume=.72
  score.play().catch(()=>{by('summerMute').textContent='WŁĄCZ DŹWIĘK'})
 }
 by('summerMute').onclick=()=>{
  muted=score.paused?false:!muted;score.muted=muted
  if(score.paused){score.currentTime=offset;score.play().catch(()=>{})}
  by('summerMute').textContent=muted?'DŹWIĘK WYŁ.':'DŹWIĘK WŁ.'
 }
 by('summerSkip').onclick=stop
 modal.oncancel=e=>{e.preventDefault();stop()}
 modal.onkeydown=e=>{
  e.stopPropagation()
  if(e.code==='Space'||e.code==='Enter'&&e.target!==by('summerMute')){e.preventDefault();stop()}
 }
 document.addEventListener('visibilitychange',()=>{
  if(!modal.open)return
  if(document.hidden){score.pause();clock=null}
  else {clock=performance.now();score.currentTime=offset;score.play().catch(()=>{})}
 })
 by('summerReplay').onclick=()=>{by('settings').close();play()}
 let first=true
 for(const id of ['adult','junior'])by(id).addEventListener('click',()=>{
  if(!first)return
  first=false
  if(by('summerOn').checked)play()
 })
 const enabled=by('summerOn')
 try{enabled.checked=localStorage.beta_summer!=='off'}catch{}
 enabled.onchange=()=>{try{localStorage.beta_summer=enabled.checked?'on':'off'}catch{}}

 function paint(t){
  const scale=min(1.5,devicePixelRatio,1800/max(innerWidth,innerHeight))
  const W=Math.round(innerWidth*scale),H=Math.round(innerHeight*scale)
  if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
  const portrait=W<H
  const p=t<5?t/5:t<10?(t-5)/5:t<14?(t-10)/4:t<19?(t-14)/5:t<23?(t-19)/4:t<27?(t-23)/4:(t-27)/3
  const u=ease(p),wide=max(1,(1.06*H/W)**.74)
  const speed=14,travel=t*speed
  // Lens, camera offset, elevation, viewing angle and aim height.
  const [lens,dist,height,bearing,aim]=t<5?[43,13,2.5,1.4,1]:
   t<10?[44,10-4*u,1.2-.67*u,2.95-.85*u,1.5-.55*u]:
   t<14?[37,5.65+1.5*u,.47+.5*u,1.24-.72*u,.64]:
   t<19?[48,12+6*u,8+6*u,1.45-.85*u,.2]:
   t<23?[42,6+3*u,.65+u,2.37+.65*u,1.15]:
   t<27?[46,7+2*u,1.05+1.35*u,.27+u,1.35]:
   [50,10+6*u,2+.4*u,1.35,2.3]
  const target=road(t>=14&&t<19?-3:0)
  cam.aspect=W/H;cam.fov=lens;cam.updateProjectionMatrix()
  cam.position.set(target.x-dist*wide*sin(bearing),height*wide,target.z+dist*wide*cos(bearing))
  cam.lookAt(target.x,aim*wide,target.z);cam.updateMatrixWorld()
  const F=H*.5/Math.tan(lens*PI/360)
  function project(v){
   v.applyMatrix4(cam.matrixWorldInverse)
   return [W/2-v.x*F/v.z,H/2+v.y*F/v.z,-v.z]
  }
  const aerial=t>=14&&t<19
  const skyH=max(H*1.14,W/2.5),skyW=skyH*2.5
  const pan=.5+.38*sin(.16*t-1)
  g.fillStyle='#248de2';g.fillRect(0,0,W,H)
  if(panorama.naturalWidth){
   const iw=panorama.naturalWidth,ih=panorama.naturalHeight
   // Look down into the bay on the overhead shot. Water continues below the viaduct.
   const horizon=t<5?.66:aerial?.10:.585-.205*ease((height-1.25)/1.15)
   const top=H*horizon-.66*skyH
   g.drawImage(panorama,(W-skyW)*pan,top,skyW,skyH)
   const end=top+skyH
   if(end<H){
    g.save();g.translate(0,end-1);g.scale(1,-1)
    g.drawImage(panorama,0,ih*.725,iw,ih*.275,(W-skyW)*pan,end-H-2,skyW,H-end+2)
    g.restore()
   }
  }
  // Sparkles track the waterline. Seabirds fly on separate arcs.
  g.fillStyle='#fff'
  for(let i=0;i<110;i++){
   const x=W*(.5+.49*sin(48*i+t*.014)),y=H*(.7+.3*Math.abs(sin(i*1.7)))
   g.globalAlpha=.78*max(0,sin(t*3+i*53))**8
   g.fillRect(x,y,W*.003,H*.002)
  }
  g.globalAlpha=1
  for(let i=0;i<6&&!aerial;i++){
   const x=W*((.09*t+.087*i+.07)%1.3-.1),y=H*(.28+.078*sin(t*.71+i*4))
   const r=H*(.009+.004*(i%3)),flap=sin(t*4+i)*r*.45
   g.beginPath();g.moveTo(x-r,y+flap);g.quadraticCurveTo(x-r*.45,y-r*.6,x,y)
   g.quadraticCurveTo(x+r*.48,y-r*.6,x+r,y+flap)
   g.strokeStyle='#174067';g.lineWidth=max(1,r*.145);g.stroke()
  }
  function poly(color,...points){
   // Clip polygons to the camera near plane before projection.
   const a=points.map(v=>v.applyMatrix4(cam.matrixWorldInverse))
   g.beginPath()
   for(let j=0;j<a.length;j++){
    const v=a[j],b=a[(j+1)%a.length]
    if(v.z<-.08)g.lineTo(W/2-F*v.x/v.z,H/2+F*v.y/v.z)
    if((v.z<-.08)!==(b.z<-.08)){
     const q=(-.08-v.z)/(b.z-v.z)
     g.lineTo(W/2+F*(v.x+q*(b.x-v.x))/.08,H/2-F*(v.y+q*(b.y-v.y))/.08)
    }
   }
   g.closePath();g.fillStyle=color;g.fill()
  }
  if(t>=5){
   const asphalt=g.createLinearGradient(0,H*.3,0,H)
   asphalt.addColorStop(0,'#a7c1d0');asphalt.addColorStop(1,'#34445d')
   const strip=(s,d,x,w,y,color)=>poly(color,road(s,x,y),road(s+d,x,y),road(s+d,x+w,y),road(s,x+w,y))
   for(let j=-28;j<=28;j++){
    const s=2*j-travel%2
    poly('#425977',road(s,-6),road(s+2.03,-6),road(s+2.03,-6,-.84),road(s,-6,-.84))
    poly('#bed6df',road(s,-6),road(s+2.03,-6),road(s+2.03,-6,-.14),road(s,-6,-.14))
    if((j+Math.floor(travel/2))%6===0)
     poly('#617d93',road(s,-4,-.6),road(s+1.6,-4,-.6),road(s+1.6,-4,-12),road(s,-4,-12))
   }
   for(let j=-28;j<=28;j++){
    const s=2*j-travel%2
    strip(s,2.035,-6,12,0,asphalt)
    for(let n=0;n<10;n++){
     const seed=(j+Math.floor(travel/2))*37+n*131
     strip(s+.55*sin(seed),1.1+.65*cos(seed),5.22*sin(seed*52),.02+.035*(n%2),0,'#19243618')
    }
    for(const k of [-1,1])strip(s,2.02,k*5.42,.14,0,'#fff8dd')
    for(const k of [-1,1])strip(s,2.02,k*.072,.048,0,'#ffd77c')
    for(const k of [-2.4,-.78,.78,2.4])strip(s,2,k,.19,0,'#1d33482b')
   }
   for(let i=-16;i<16;i++){
    const s=3.5*i-travel%3.5,x=5.84
    poly('#607a92',road(s,x),road(s+.11,x),road(s+.11,x,.78),road(s,x,.78))
    for(const y of [.38,.67]){
     poly('#e3f5ff',road(s,x,y),road(s+3.5,x,y),road(s+3.5,x,y+.095),road(s,x,y+.095))
     poly('#7a92a3',road(s,x,y),road(s+3.5,x,y),road(s+3.5,x,y-.038),road(s,x,y-.038))
    }
    strip(s,.2,.1,.76,0,'#fff3c868')
   }
   const pair=t>=14&&t<23
   const smoke=[]
   for(let i=0;i<2;i++){
    const car=cars[i],m=motion[i]
    car.visible=!i||pair
    if(!car.visible)continue
    const s=i?-7.7+.8*sin(t*1.3):0
    const lane=i?1.8:-.72,beta=.43+.19*sin(t*1.6+i)
    car.position.copy(road(s,lane));car.rotation.y=s/R+beta
    m.wheelAngles[0]=m.wheelAngles[2]=beta*.76
    for(let n=0;n<4;n++)m.roll[n]=travel/.326*(n%2?1.52:1)
    car.userData.update(m,false,true)
    const local=(x,z)=>new T.Vector3(x,0,z).applyQuaternion(car.quaternion).add(car.position)
    poly('#0c183cd9',local(-.96,-2.14),local(.97,-2.14),local(.97,2.2),local(-.96,2.2))
    for(let j=0;j<35;j++){
     const age=(j/35+t*1.1)%1
     const pos=road(s-1.42-speed*age,lane+.86+(j%2?1:-1)*.76+age*sin(j)*1.6,.18+age*(1.15+.6*sin(8*j)))
     const [x,y,z]=project(pos)
     if(z<1)continue
     const r=F*(.27+age*1.7)/z
     smoke.push([x,y,r,age])
    }
   }
   for(const [x,y,r,a] of smoke){
    if(x<-r||x>W+r)continue
    const puff=g.createRadialGradient(x,y,0,x,y,r)
    puff.addColorStop(0,'#f6fcff');puff.addColorStop(1,'#d7eaff00')
    g.globalAlpha=(1-a)*.49;g.fillStyle=puff;g.fillRect(x-r,y-r,2*r,2*r)
   }
   g.globalAlpha=1
   if(renderer.cpu){
    for(const car of [...cars].reverse())if(car.visible)softwareCar(g,car,cam,W,H,true)
   }else{
    renderer.render(stage,cam)
    g.drawImage(renderer.domElement,0,0,W,H)
   }
   g.globalAlpha=1
  }
  const flare=g.createRadialGradient(W*.9,H*.05,0,W*.9,H*.05,H*.65)
  flare.addColorStop(0,'#fff8cf99');flare.addColorStop(1,'#ffeabd00')
  g.fillStyle=flare;g.fillRect(0,0,W,H)
  const fade=max(1-ease(t/.75),ease((t-29.4)/.6))
  if(t>26.7||t<5){
   const final=t>26.7
   g.save();g.globalAlpha=final?ease((t-26.7)/.5):ease(t-.6)*(1-ease((t-3.7)/.9))
   g.translate(W/2,H*(final?.36:.75));g.transform(1,0,-.15,1,0,0)
   g.textAlign='center';g.fillStyle='#fff';g.shadowColor='#063977';g.shadowBlur=14
   const font=min(W*.15,H*.22)
   g.font='900 '+font+'px Arial,sans-serif'
   if(final){
    g.fillText('#DRYFTEM',0,0,W*.87)
    g.fillStyle='#ffbd48';g.fillRect(-font*1.9,font*.13,font*3.8,font*.044)
   }
   g.font='bold '+min(W*.032,H*.044)+'px monospace'
   g.fillText(final?'ASPAL   /   TOMASZOWO':'K i P o L    /    P R E Z E N T U J E',0,final?font*.43:0,W*.9)
   g.restore()
  }
  g.fillStyle='rgba(255,251,238,'+max(0,1-Math.abs(t-5)*4)+')';g.fillRect(0,0,W,H)
  g.fillStyle='rgba(2,12,26,'+fade+')';g.fillRect(0,0,W,H)
  g.fillStyle='#fff';g.fillRect(0,H-4,W*t/duration,4)
 }
 return function frame(now){
  if(!modal.open)return false
  if(clock===null)return true
  offset+=max(0,now-clock)/1000;clock=now
  if(offset>=duration){stop();return false}
  paint(offset)
  return true
 }
}
