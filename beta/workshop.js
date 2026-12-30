import {rewardedPilot,openArena,closeArena,paintArena} from './smash.js'
import {models} from './coupe.js'
import * as T from './three.js'
import {garage} from './coupe.js'
const $=s=>document.querySelector(s)
const order=['ZSM','MZS','SZM','ZMS','SMZ','MSZ','ZSM','MZS','SZM'].map(row=>row+'U')
const starts={U:[.02,6.1,12.12,18.05,24.13,30.18,36.16,42.15,48.15],Z:[.25,6.21,12.05,18.16,24.18,30.28,36.28,42.45,48.5],
 S:[.62,8.75,13.16,19.61,25.85,31.76,36.36,42.81,48.6],
 M:[1,6.64,12.71,18.35,24.65,30.23,36.75,42.57,49.88]}
// Leave the original nine conversations and the Golf flyby at their saved indices.
const WARP=order.length, FIRST=WARP+1
order.push('', 'ZSMUA', 'ZASUM', 'ZUMSA', 'ZSMAU', 'WZWSWMWUWA')
const VISIT=order.length-1
let entrance=0
const playlist=['sudety','noc','beton','zakret']
let audio,buffers,beat,beacon,siren,radio,radioGain,song=-1,turn=0,scene=0,bag=[],who='',until=0,source,active=false,quiet=false,muted=false
const assets=['parked.webp','ccg.png','exhaust.webp'].map(url=>{let img=new Image();img.src=url;return img})
const [cars,logo,exhaust]=assets
const ready=img=>img.complete&&img.naturalWidth>0
let cameraAuto=true,shot='',shotTime=0
function level(){
 const t=audio.currentTime
 radioGain.gain.setTargetAtTime(muted?0:who==='W'?.034:who?.07:.25,t,.09)
 siren.gain.setTargetAtTime(quiet?0:who?.008:.034,t,.065)
}
function songNext(){
 song=(song+1+Math.floor(Math.random()*3))%4
 radio.src=playlist[song]+'.mp3'
 if(active&&!document.hidden)radio.play().catch(()=>{})
}
function cancel(){
 if(source){source.onended=null;source.stop();source=null}
 who=''
}
function shuffleScenes(skipFirst=false){
 bag=order.map((_,i)=>i).filter(i=>i!==WARP&&(!skipFirst||i!==0)&&(i<FIRST||buffers?.newCast))
 for(let i=bag.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[bag[i],bag[j]]=[bag[j],bag[i]]
 }
 if(!skipFirst&&buffers?.warp)bag.splice(Math.floor(Math.random()*bag.length),0,WARP)
 if(bag.at(-1)===scene)bag.unshift(bag.pop())
}
// The same workshop clock drives speech, camera cuts and both flybys.
let warpStart=0,flyer
function warpTime(){return audio.currentTime-warpStart}
function speakWarp(){
 if(!buffers.warp){next();return}
 who='U';level()
 warpStart=audio.currentTime
 const clip=source=audio.createBufferSource()
 clip.buffer=buffers.warp
 clip.connect(audio.destination)
 clip.onended=()=>{
  if(clip!==source)return
  source=null;next();until=audio.currentTime+1.4
 }
 clip.start(warpStart)
}
function makeFlyer(draw){
 const car=garage(null)(5)
 const cam=new T.PerspectiveCamera(36,1440/810,.1,100)
 cam.position.set(0,1.8,14)
 cam.lookAt(0,.7,0)
 const motion={wheelAngles:[0,0,0,0],roll:[0,0,0,0],reverse:false}
 const local=new T.Vector3()
 return (g,u,returning)=>{
  const dir=returning?-1:1,arc=Math.sin(Math.PI*u)
  car.position.set(dir*14*(2*u-1),.22+1.36*arc,-3+arc*5)
  car.rotation.set(.16*arc,-dir*(1.12+.94*u),dir*(u-.5)*.49,'YXZ')
  motion.roll.fill(u*60)
  car.userData.update(motion,false,true)
  car.updateMatrixWorld()
  cam.updateMatrixWorld()
  const {glow,line}=tools(g)
  for(const s of [-1,1]){
   local.set(s*.62,.66,2.08).applyMatrix4(car.matrixWorld).project(cam)
   const x=(1+local.x)*720,y=(1-local.y)*405
   const len=330+180*arc
   const trail=g.createLinearGradient(x,y,x-dir*len,y)
   trail.addColorStop(0,'#efffff');trail.addColorStop(.24,'#45eaffcc');trail.addColorStop(1,'#1173ff00')
   line(x,y,x-dir*len,y+(1-2*u)*52,trail,7)
   glow(x,y,103,42,'#16ccffcb')
  }
  g.save();draw(g,car,cam,1440,810,true);g.restore()
 }
}
function flyby(g,back,t,elapsed,start,duration,returning){
 const clamp=x=>Math.min(1,Math.max(0,x))
 const ease=x=>x*x*(3-2*x)
 const u=(elapsed-start)/duration
 const pan=ease(clamp((elapsed-start+.48)/.58))*ease(clamp((start+duration+.48-elapsed)/.58))
 const y=pan*438
 const {box,grad}=tools(g)
 g.save()
 box(0,0,1440,y+1,grad(0,y+1,'#020617','#091535'))
 for(let i=1;i<=180;i++){
  const h=(i*173)%445
  if(h<y)box((i*643)%1440,y-h,1+i%3,1+i%3,'#d7f0ffbf')
 }
 g.translate(0,y)
 paint(g,back,t)
 g.restore()
 if(u>=0&&u<=1)flyer(g,u,returning)
}
function warpShot(g,back,t){
 const a=warpTime()
 if(a>=1.8&&a<6.35)return flyby(g,back,t,a,2.28,3.59,false)
 if(a>=23.45&&a<27.75)return flyby(g,back,t,a,23.93,3.34,true)
 if(cameraAuto&&(a<1.8||(a>=6.35&&a<11.1)||(a>=16.55&&a<23.45)||a>=27.75)){
  cutaway(g,t,'U')
 }else paint(g,back,t)
}

function next(){
 cancel();turn=0;shot='';shotTime=performance.now()/1000
 if(!bag.length)shuffleScenes()
 begin(bag.pop())
}
function begin(id){
 scene=id;turn=0;shot=''
 entrance=audio.currentTime
 until=entrance+(scene===VISIT?2.45:.25);level()
}
// A banking punchline after selected workshop conversations.
const bankLines={0:2,3:5,6:7}
let extraLine=false
function speak(){
 if(scene===WARP)return speakWarp()
 const fresh=scene>=FIRST
 extraLine=turn===order[scene].length
 who=extraLine?'U':order[scene][turn++];level()
 shotTime=performance.now()/1000
 shot=turn===1?'':who

 let clip=source=audio.createBufferSource()
 clip.buffer=fresh?buffers.newCast[who]:extraLine?buffers.bank:buffers[who];clip.connect(audio.destination)
 clip.onended=()=>{
  if(clip!==source)return
  source=null;who='';level()
  if(turn===order[scene].length&&!extraLine&&buffers.bank&&scene in bankLines){until=audio.currentTime+.4;return}
  if(turn===order[scene].length){next();until=audio.currentTime+2.6}
  else until=audio.currentTime+.16
 }
 if(fresh){
  const row=who==='W'?Math.floor((turn-1)/2):scene-FIRST
  clip.start(0,7*row+.04,who==='W'?6.75:6.1)
  return
 }
 if(extraLine){clip.start(0,6*bankLines[scene]+.12,5.6);return}
 const start=starts[who][scene]
 clip.start(0,start,scene*6+5.73-start)
}
function initAudio(){
 audio=new (window.AudioContext||window.webkitAudioContext)()
 radio=new Audio();radio.playsInline=true;radio.onended=songNext
 radioGain=audio.createGain();audio.createMediaElementSource(radio).connect(radioGain).connect(audio.destination)
 beacon=audio.createOscillator();beacon.type='triangle'
 siren=audio.createGain();siren.gain.value=0;beacon.connect(siren).connect(audio.destination)
 beat=audio.createOscillator();beat.frequency.value=.68
 let depth=audio.createGain();depth.gain.value=244;beat.connect(depth).connect(beacon.frequency)
 beacon.frequency.value=835;beat.start();beacon.start()
}
let loading
function loadVoices(){
 if(buffers||loading)return
 $('#crewStatus').textContent='Ładowanie rozmów…'
 const fresh=Promise.all(Array.from('ZSMUAW',async k=>{
  const r=await fetch(k==='W'?'./wojt-garaz.mp3':'./chat'+k+'.mp3')
  if(!r.ok)throw Error()
  return [k,await audio.decodeAudioData(await r.arrayBuffer())]
 })).then(Object.fromEntries).catch(()=>null)
 const warp=fetch('./warp.mp3?v=fractions1').then(r=>{
  if(!r.ok)throw Error()
  return r.arrayBuffer()
 }).then(data=>audio.decodeAudioData(data)).catch(()=>null)
 loading=Promise.all(['Z','S','M','U'].map(async k=>{
  const r=await fetch('./crew'+k+'.mp3')
  if(!r.ok)throw Error()
  return [k,await audio.decodeAudioData(await r.arrayBuffer())]
 })).then(async entries=>{
  const newCast=await fresh
  entries.push(['warp',await warp],['newCast',newCast])
  $('#visit').disabled=!newCast
  buffers=Object.fromEntries(entries);fetch('./japczan.mp3').then(r=>r.arrayBuffer()).then(b=>audio.decodeAudioData(b)).then(b=>buffers.bank=b).catch(()=>{});$('#crewStatus').textContent=newCast?'':'Brak nowych rozmów. Sprawdź połączenie.'
  if(active)queueOpening()
 }).catch(()=>{$('#crewStatus').textContent='Brak nagrań. Kliknij „Następna”, by spróbować ponownie.'}).finally(()=>loading=null)
}
function queueOpening(){
 shuffleScenes(true)
 bag.push(0)
 if(buffers.newCast){
  bag=bag.filter(k=>k!==VISIT&&k!==FIRST)
  if(buffers.warp)bag.push(WARP)
  bag.push(FIRST)
  begin(VISIT)
 }else begin(WARP)
}
export function workshop(drawCar){
 const panel=$('#workshop'),canvas=$('#yard'),g=canvas.getContext('2d')
 const arena=$('#arena')
 let back,frame=0,last=-1
 reportUI(panel,()=>back??=background(drawCar))
 const phone=$('#ziomekPhone'),clip=$('#phoneClip'),call=$('#phoneCall')
 const reaction=$('#phoneReaction'),voiceURL='./ziomek-reaction.mp3'
 let voiceContext,voiceBuffer,voiceSource,manualVoice,session=0
 function prepareReaction(){
  // Unlock from the original tap, independently of the paused garage.
  try{
   voiceContext??=new (window.AudioContext||window.webkitAudioContext)()
   voiceContext.resume().catch(()=>{})
   voiceBuffer??=fetch(voiceURL).then(r=>{
    if(!r.ok)throw Error('voice')
    return r.arrayBuffer()
   }).then(data=>voiceContext.decodeAudioData(data)).catch(()=>{voiceBuffer=null;return null})
  }catch{}
 }
 function stopReaction(){
  session++
  if(voiceSource){voiceSource.stop();voiceSource=null}
  if(manualVoice){manualVoice.pause();manualVoice=null}
  reaction.hidden=true
 }
 function showReaction(label){
  reaction.textContent=label
  reaction.hidden=false
 }
 clip.onplay=stopReaction
 clip.onended=async ()=>{
  if(clip.getAttribute("src")==="./kipol-2.mp4"||!phone.open||!clip.ended||document.hidden)return
  stopReaction()
  const id=session
  showReaction('▶ Posłuchaj Ziomka')
  const buffer=await voiceBuffer
  if(id!==session||!buffer||voiceContext.state!=='running')return
  try{
   voiceSource=voiceContext.createBufferSource()
   voiceSource.buffer=buffer
   voiceSource.connect(voiceContext.destination)
   voiceSource.onended=()=>{
    if(id===session){voiceSource=null;showReaction('↻ Powtórz kwestię')}
   }
   voiceSource.start()
   showReaction('🔊 Ziomek · powtórz')
  }catch{voiceSource=null}
 }
 // Direct playback on tap also works if automatic audio was blocked.
 reaction.onclick=()=>{
  stopReaction()
  const id=session
  manualVoice=new Audio(voiceURL)
  showReaction('↻ Powtórz kwestię')
  manualVoice.play().catch(()=>{if(id===session)showReaction('▶ Spróbuj ponownie')})
 }
 function closePhone(){
  if(!phone.open)return
  stopReaction()
  voiceContext?.suspend().catch(()=>{})
  clip.pause()
  if(clip.readyState)clip.currentTime=0
  phone.close()
  if(active&&!document.hidden){
   audio.resume()
   radio.play().catch(()=>{})
   call.focus()
  }
 }
 const logo=$('#kipFilm'),second=$('#kipSecond')
 function openPhone(fromMenu){
  if(phone.open)return
  if(!fromMenu){audio.suspend();radio.pause()}
  $('#phoneClose').textContent=fromMenu?'✕ Wróć do KiPoL':'✕ Wróć do garażu'
  const src=fromMenu===second?'./kipol-2.mp4':fromMenu?'./kipol-spontan.mp4':'./ziomek-film.mp4'
  if(clip.getAttribute('src')!==src)clip.src=src
  clip.setAttribute('aria-label',fromMenu===second?'KiPoL · Film 2':fromMenu?'KiPoL · Spontan 18+':'Patyk i reakcja Ziomka')
  phone.showModal()
  if(clip.error)clip.load()
  if(fromMenu!==second)prepareReaction()
  clip.play().catch(()=>{}) // native controls remain available
 }
 call.onclick=()=>{if(active&&arena.hidden)openPhone(false)}
 second.onclick=()=>openPhone(second)
 let requested=false
 logo.onclick=()=>{
  if($('#hang').hidden){requested=true;$('#changeEdition').click();return}
  openPhone(logo)
 }
 $('#junior').addEventListener('click',()=>{requested=false})
 $('#adult').addEventListener('click',()=>{if(requested&&$('#creatorStory').open)openPhone(logo);requested=false})
 $('#phoneClose').onclick=closePhone
 phone.oncancel=e=>{e.preventDefault();e.stopPropagation();closePhone()}
 $('#smash').onclick=()=>{
  if(!active||!arena.hidden)return
  audio.suspend();radio.pause()
  openArena(models)
 }
 function resumeScene(){
  closeArena();audio.resume();radio.play().catch(()=>{})
  $('#smash').focus()
 }
 $('#scenes').onclick=resumeScene
 function tick(now){
  if(!active)return
  frame=requestAnimationFrame(tick)
  if($('#report').open||phone.open||now-last<33)return
  last=now
  if(!arena.hidden){paintArena(now);return}
  if(buffers&&!source&&audio.currentTime>=until)speak()
  if(!back)back=background(drawCar)
  if(scene===WARP&&source)warpShot(g,back,now/1000)
  else paint(g,back,now/1000)
 }
 function exit(){
  closeArena();active=false;closePhone();cancelAnimationFrame(frame);cancel()
  radio?.pause();audio?.suspend()
  if(panel.open)panel.close()
 }
 $('#hang').onclick=()=>{
  if($('#hang').hidden||panel.open)return
  panel.showModal();active=true
  if(!audio)initAudio()
  audio.resume();loadVoices();scene=WARP;turn=0;shot=""
  $('#visit').disabled=!buffers?.newCast
  if(buffers)queueOpening()
  flyer??=makeFlyer(drawCar)
  level();songNext()
  if(!back)back=background(drawCar)
  frame=requestAnimationFrame(tick)
 }
 for(const img of assets)img.addEventListener('load',()=>{back=null})
 $('#cameraMode').onclick=e=>{cameraAuto=!cameraAuto;e.currentTarget.setAttribute('aria-pressed',String(cameraAuto))}
 $('#yardExit').onclick=exit
 $('#toMenu').onclick=()=>{
  const id=rewardedPilot()
  exit()
  if(id){$('#pilot').value=id;$('#pilot').onchange();$('#go').click()}
 }
 panel.oncancel=e=>{e.preventDefault();if(!arena.hidden)resumeScene();else exit()}
 $('#visit').onclick=()=>{
  if(!buffers?.newCast)return
  audio.resume();cancel();bag=bag.filter(k=>k!==VISIT);begin(VISIT)
 }
 $('#crewNext').onclick=()=>{audio.resume();loadVoices();if(buffers)next()}
 $('#yardRadio').onclick=e=>{muted=!muted;e.currentTarget.setAttribute('aria-pressed',String(!muted));level();if(!muted)radio.play().catch(()=>{})}
 $('#yardSiren').onclick=e=>{quiet=!quiet;e.currentTarget.setAttribute('aria-pressed',String(!quiet));level()}
 document.addEventListener('visibilitychange',()=>{
  if(phone.open){
   if(document.hidden){clip.pause();stopReaction()}
   else if(clip.ended)showReaction('▶ Posłuchaj Ziomka')
   return
  }
  if(!active||$('#report').open)return
  if(document.hidden){audio.suspend();radio.pause()}
  else if(arena.hidden){audio.resume();radio.play().catch(()=>{})}
 })
 window.addEventListener('pagehide',()=>{if(active)exit();else closePhone()})
}
const ink='#070f21'
function tools(g){
 const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const oval=(x,y,w,h,c)=>{g.beginPath();g.ellipse(x,y,w,h,0,0,7);g.fillStyle=c;g.fill()}
 const glow=(x,y,w,h,c)=>{
  g.save();g.translate(x,y);g.scale(w,h);g.globalCompositeOperation='lighter'
  let a=g.createRadialGradient(0,0,0,0,0,1);a.addColorStop(0,c);a.addColorStop(1,'#0000')
  box(-1,-1,2,2,a);g.restore()
 }
 const word=(x,y,s,size,c)=>{g.textAlign='center';g.fillStyle=c;g.font='italic 900 '+size+'px Arial';g.fillText(s,x,y)}
 const line=(x,y,u,v,c,w)=>{g.beginPath();g.strokeStyle=c;g.lineWidth=w;g.moveTo(x,y);g.lineTo(u,v);g.stroke()}
 const grad=(y,h,a,b)=>{let f=g.createLinearGradient(0,y,0,y+h);f.addColorStop(0,a);f.addColorStop(1,b);return f}
 return {box,oval,glow,word,line,grad}
}
function background(draw){
 const c=document.createElement('canvas');c.width=1440;c.height=810
 const g=c.getContext('2d'),{box,oval,glow,word,line,grad}=tools(g)
 let seed=7
 function random(){seed=seed*16807%2147483647;return seed/2147483647}
 box(0,0,1440,390,grad(0,360,'#091535','#be5971'))
 for(let i=0;i<200;i++)box(random()*1440,random()*280,2,2,'#fffa')
 glow(1280,119,150,150,'#ffb69244');oval(1280,119,39,39,'#ffe9bd')
 for(let i=0;i<46;i++){
  let x=i*33,y=245+random()*77
  box(x,y,34,150,ink)
  for(let j=0;j<5;j++)box(x+6,y+10+j*14,17,5,random()>.6?'#f388494f':'#152742')
 }
 for(let x of [70,1340]){
  box(x,150,9,250,ink);box(x-30,168,70,6,ink)
  g.beginPath();g.moveTo(x-550,125);g.quadraticCurveTo(x-200,275,x,160);g.quadraticCurveTo(x+200,250,x+565,145);g.lineWidth=3;g.strokeStyle=ink;g.stroke()
 }
 box(0,375,1440,435,grad(375,415,'#38405c','#080d1b'))
 for(let i=0;i<2700;i++)box(random()*1440,375+random()*435,random()*23,random()*3,random()>.4?'#0002':'#ede7ff0c')
 for(let i=-5;i<=5;i++)line(720+i*130,375,720+i*297,820,'#07122970',2)
 for(let y of [435,550,750])box(0,y,1440,2,'#0005')
 box(138,114,1062,280,'#263448')
 for(let x=138;x<1200;x+=10)box(x,114,3,278,'#162035')
 box(1200,114,24,280,ink);box(120,103,1114,22,ink);box(121,103,1110,4,'#7484a1')
 box(138,345,1060,49,'#112038')
 for(let x of [180,512,844]){
  box(x-11,203,307,191,ink)
  box(x,215,285,175,grad(215,175,'#25344a','#121b30'))
  for(let i=0;i<13;i++)box(x,215+i*13,285,2,ink)
  for(let j=0;j<5;j++)box(x+8+j*55,263,48,20,'#56627a')
  box(x+43,191,199,5,'#fffada');glow(x+142,198,168,72,'#feb46b66')
  glow(x+142,415,215,150,'#f77b4055')
 }
 box(519,220,271,173,grad(220,162,'#623644','#ffc275'))
 for(let x of [532,742]){box(x,220,22,170,'#282336');box(x+5,224,5,158,'#c66445')}
 for(let j=0;j<3;j++){
  box(564,266+34*j,160,6,ink)
  for(let i=0;i<10;i++)box(568+i*15,265+34*j,10,-7-random()*17,random()>.4?'#351f2a':'#ab4237')
 }
 box(565,335,150,55,'#8a2731');for(let i=0;i<4;i++)box(570,340+11*i,140,4,'#332130')
 for(let x of [142,450,808,1155])for(let i=0;i<4;i++){
  box(x,374-17*i,46,16,ink);box(x+4,374-17*i,38,3,'#33415b')
 }
 box(365,70,593,111,ink);box(370,75,583,101,'#182134');box(376,81,571,89,ink)
 glow(654,117,356,124,'#ff501b40')
 sign(g,383,82,551,87)
 word(322,315,'#DRYFTEM',33,'#f3f5ff');word(980,315,'ZUZMAT',32,'#b3c9e6')
 let get
 for(let [j,[id,x,y,angle,size]] of [[3,790,416,.78,69],[0,458,457,-.83,71],[2,190,539,2.1,77],['police',1216,495,1.04,81]].entries()){
  oval(x,y+3,size*2.35,size*.49,'#010817be')
  if(ready(cars)){park(g,j,x,y,size);continue}
  get??=garage(null)
  const car=get(id),cam=new T.OrthographicCamera(-720/size,720/size,405/size,-405/size,.1,80)
  car.rotation.y=angle;cam.position.set(0,4,20);cam.lookAt(0,0,0)
  g.save();g.translate(x-720,y-405)
  draw(g,car,cam,1440,810,true);g.restore()
 }
 glow(211,552,144,76,'#ff411125');glow(685,585,450,138,'#ff884627')
 return c
}
function park(g,j,x,y,size){
 if(ready(cars))g.drawImage(cars,0,j*480,960,480,x-2.7*size,y-2.2*size,5.4*size,2.7*size)
}
function sign(g,x,y,w,h){
 g.save();g.translate(x,y)
 if(ready(logo)){
  g.save();g.beginPath();g.arc(h/2,h/2,h/2,0,Math.PI*2);g.clip();g.drawImage(logo,0,0,h,h);g.restore()
 }
 g.textAlign='center';g.fillStyle='white';g.font='italic 900 '+h*.45+'px Arial'
 g.fillText('Classic Customs Garage',(w+h)/2,h*.54,w-h-15)
 g.fillStyle='#ffbd60';g.font='bold '+h*.29+'px Arial';g.fillText('Custom made 🤘',(w+h)/2,h*.91)
 g.restore()
}
function group(g,t,x,y,k,shirt,cap,dir,service=null){
 const {box,oval,word,line}=tools(g)
 const speaking=service?service.talking:who===k&&!(scene===WARP&&warpTime()>2.12&&warpTime()<3.93),v=speaking?Math.sin(17*t):0
 g.save();g.translate(x,y);g.scale(dir,1)
 const walk=service?service.walk:k==='W'?Math.max(0,1-(audio.currentTime-entrance)/2.25):0
 const stride=walk?Math.sin(13*(service?t:audio.currentTime-entrance)):0
 oval(0,1,53,10,'#0008')
 for(let side of [-1,1]){
  const a=side*(16+9*stride)
  box(a-11,-83,23,77,'#0b1424');box(a-9,-72,13,57,'#233348')
  box(a-12,-15,31,15,ink);box(a-12,-4,32,4,'#bbc7ce')
 }
 g.translate(0,Math.sin(t*2+x)*1.6)
 if(k==='U')g.rotate(.052*Math.sin(2*t)+.024*Math.sin(3*t))
 box(-32,-152,64,78,ink);box(-29,-149,58,68,shirt);box(-29,-149,9,68,'#0004')
 box(-27,-89,54,4,'#0005');box(-25,-145,52,4,'#ffffff3b')
 if(k==='W'){
  box(-9,-148,18,52,'#d4e4f1');box(-3,-144,6,40,'#b83338')
  box(6,-122,21,11,'#e7e6df')
 }
 g.save();g.scale(dir,1);word(k==='W'?dir*16:-dir*2,k==='W'?-114:-123,({K:'',Z:'Ziomek',M:'Maciek',S:'Skrzatu',U:'Japczan',A:'Maniek',W:'WÓJT'})[k],k==='W'?7:k==='U'?11:k==='S'?11:12,k==='W'?ink:'#ffffff');g.restore()
 if(k==='K'){
  // Black jacket and white shirt, swept-back hair and beard from the supplied portrait.
  for(let i=0;i<9;i++)box(-16+i,-149+5*i,32-2*i,5,'#f5f6fa')
  box(-28,-148,9,20,'#373846');box(20,-148,8,19,'#373846')
 }
 const skin=k==='K'?'#f0ab88':'#f8b17a'
 if(k==='U'){
  g.lineCap='round';line(-29,-136,-35,-98,ink,18);line(-28,-136,-34,-98,shirt,14)
  line(-34,-98,-10,-92+Math.sin(t)*1.3,skin,11)
 }else{box(-36,-137,14,54,ink);box(-34,-136,12,30,shirt);box(-33,-106,10,22,skin)}
 g.save();g.translate(0,Math.round(v*2));box(-21,-193,46,44,ink);box(-17,-187,39,36,skin);box(-21,-173,8,11,skin)
 box(-17,-186,10,20,'#bc6748');box(21,-171,5,7,skin)
 box(-18,-192,41,10,cap);box(-20,-185,15,13,cap)
 if(k==='W'){box(-10,-189,26,10,skin);box(-5,-178,30,7,'#313e52');box(-3,-177,11,4,'#afd5ef');box(13,-177,10,4,'#afd5ef')}
 if(k!=='M'&&k!=='W'&&k!=='K'){box(-22,-200,46,14,cap);box(-23,-190,57,6,cap)}
 if(k==='K'){
  box(-19,-196,36,9,'#432728');box(-13,-199,23,4,'#653e33')
  for(let i=0;i<4;i++)line(-11+i*7,-190,-17+i*7,-196,'#895548',1.6)
  box(-8,-189,30,6,skin);box(-15,-184,8,11,'#aa7260')
  box(-16,-167,10,12,'#462323');box(-13,-160,35,12,'#351c1e')
  box(-7,-151,26,6,'#26171a');box(-1,-166,23,6,'#4c2820')
  box(-3,-180,11,2,'#633c31');box(13,-180,10,2,'#633c31')
  box(1,-174,5,4,'#77908c');box(16,-174,5,4,'#77908c')
 }
 if(k==='M'){box(-10,-189,29,8,skin);box(-8,-167,31,16,'#633f38')}
 if(k==='U'){box(-17,-201,38,12,cap);box(-22,-191,47,8,'#92f3b4');box(-13,-165,13,16,'#573727');box(-9,-156,31,9,'#573727')}
 if(k==='S'){box(-4,-178,31,10,ink);box(1,-176,7,3,'#c8ebff')}
 else{box(0,-178,7,3,ink);box(15,-178,7,3,ink);box(3,-173,4,4,ink);box(17,-173,4,4,ink)}
 box(6,-163,13,speaking?5+3*v:2,k==='K'?'#fff':ink);g.restore()
 const lift=service?.news?0:speaking||k==='W'?0:Math.min(1,Math.max(0,(Math.sin(t*1.12+k.charCodeAt(0))-.43)*2.65))
 const a=49-14*lift,b=-107-46*lift+(speaking?v*5:0)
 const elbowX=34+21*lift,elbowY=-101-22*lift
 g.lineCap='round';line(28,-134,elbowX,elbowY,ink,19);line(28,-134,elbowX,elbowY,shirt,14)
 line(elbowX,elbowY,a,b,skin,11)
 g.translate(a,b);g.rotate(-1.07*lift)
 if(service?.news){
  if(k==='K'){
   g.rotate(.22)
   box(-4,-38,8,54,ink);oval(0,-42,10,13,'#232738')
   box(-12,-34,24,16,'#c71a38');word(0,-22,'0',12,'#fff')
  }
  box(-7,-4,15,10,skin);g.restore();return
 }
 if(service){
  box(-6,-42,12,59,'#bec9d0');box(-13,-49,26,13,'#c7dafe');box(-5,-52,10,9,ink);box(-8,-5,18,12,skin)
  g.restore();return
 }
 if(k==='W'){
  g.rotate(-.16)
  box(-14,-10,32,41,'#935a2a');box(-11,-7,26,34,'#fff2d6')
  box(-8,-2,20,3,'#33445a')
  for(let i=0;i<4;i++)box(-8,6+i*4,15,1,'#697492')
  box(-12,-3,14,7,skin)
 }else box(-9,-25,19,30,'#ffc040');if(k!=='W'){box(-9,-25,19,5,'#fff2ca');box(-7,-19,4,19,'#fff6');box(10,-16,6,16,'#ffdf95');box(-8,-3,19,6,skin)}
 g.restore()
}
const cast={
 K:[0,0,'K','#191b25','#503327',1],
 A:[1050,627,'A','#ac5e11','#ffcc4c',-1],
 W:[360,650,'W','#213855','#bbbcc1',1],
 Z:[506,655,'Z','#333e59','#101626',1],
 S:[650,597,'S','#23756d','#ffac30',1],
 M:[918,654,'M','#9c3444','#4d2a27',-1],
 U:[786,600,'U','#593888','#1b2a34',-1]
}
function actor(g,t,k,x,y,scale,dir){
 const [,,name,shirt,cap]=cast[k]
 g.save();g.translate(x,y);g.scale(scale,scale);group(g,t,0,0,name,shirt,cap,dir);g.restore()
}
function cutaway(g,t,k){
 const {box,glow,word,line,grad,oval}=tools(g)
 const left=k==='Z'||k==='S',focus=left?430:1010,opposite=left?1060:380
 const dir=left?1:-1
 const listener=scene===WARP?'Z':order[scene][Math.max(0,turn-2)]
 box(0,0,1440,810,grad(0,810,'#132336','#050c17'))
 for(let i=0;i<1440;i+=54)box(i,0,3,565,'#0004')
 box(0,540,1440,270,grad(540,265,'#394460','#080e1d'))
 for(let x of [60,1380]){box(x,30,28,525,'#da5434');box(x+6,30,7,525,'#ffb96a')}
 box(194,64,1052,8,'#ffe7c0');glow(720,75,690,210,'#ffc47155')
 const boardX=left?710:110
 box(boardX,102,620,128,ink);sign(g,boardX+14,115,592,100)
 if(k==='U'||scene===4){
  box(boardX,238,620,242,'#050a14')
  if(ready(exhaust))g.drawImage(exhaust,boardX+7,245,606,224)
  box(boardX,476,620,16,'#7899ba')
 }else{
  oval(opposite,544,411,58,'#060915')
  park(g,left?5:4,opposite,537,167)
 }
 glow(opposite,506,580,256,k==='M'?'#ff3e1a30':'#227aff33')
 actor(g,t,listener,opposite,738,1.79,-dir)
 actor(g,t,k,focus,868,3.55,dir)
 oval(720,809,404,120,'#432625')
 oval(720,790,404,117,'#b37042')
 for(let x of [646,694,802]){
  box(x,639,31,84,'#49241a');box(x+8,605,15,37,'#67381d');box(x+5,605,21,6,'#cf9852')
  box(x,662,31,34,'#f3b443');box(x+3,645,5,14,'#ffc8886b')
 }
}
function paint(g,back,t){
 if(cameraAuto&&shot&&t-shotTime<5.55&&ready(cars)){
  cutaway(g,t,shot);return
 }

 g.drawImage(back,0,0)
 const {box,glow,oval}=tools(g)
 let left=t%.88<.44,flash=t%.22<.15
 if(flash){
  let x=left?1189:1225,c=left?'#006aff':'#ff162c'
  glow(x,377,242,179,c+'72');glow(x,377,73,35,c)
  glow(x,535,238,93,c+'6a');glow(x,596,45,190,c+'3b')
  box(x-9,374,19,6,'#efffff')
 }
 if(scene===VISIT){
  const walk=Math.min(1,Math.max(0,(audio.currentTime-entrance)/2.25))
  group(g,t,-60+420*walk,650+Math.sin(walk*Math.PI*10)*3,'W','#213855','#bbbcc1',1)
 }
 for(const k of 'SUZMA'){
  const [x,y,id,shirt,cap,dir]=cast[k]
  group(g,t,x,y,id,shirt,cap,scene===VISIT&&who==='W'?-1:dir)
 }
 oval(711,662,91,16,'#02081a88')
 box(649,582,123,72,'#152137')
 for(let i=0;i<4;i++){box(646,583+i*18,129,15,'#060e1b');box(653,584+i*18,106,3,'#303a47')}
 oval(710,583,76,15,'#a26548');oval(710,579,76,13,'#dc965b')
 for(let x of [675,690,732]){box(x,550,10,28,'#613a17');box(x+3,541,5,16,'#613a17');box(x,557,10,10,'#e6bd60')}
 box(748,569,16,7,'#162336');box(759,570,11,3,'#c6cfdc')
}

export const serviceArt={tools,background,mechanic(g,t,walk,talking){
 g.save();g.scale(1.42,1.42);group(g,t,0,0,'Z','#333e59','#101626',1,{walk,talking});g.restore()
}}

const yardPhoto=new Image()
yardPhoto.src='./porzadki.webp'
const newsLines=[
 [0,'S','Skrzatu','Stanowski z Kanału Zero? Oglądam pana w telewizji! Co pan tu robi?'],
 [6.5,'C','Realizatorka','Skrzatu, ty nawet telewizora nie masz! Zakładałeś mu okna i tyle!'],
 [12.5,'K','Krzysztof Stanowski','Siema! Dacie lekcję driftu? Podobno tu same zacne persony, skill sto procent!'],
 [17.5,'Z','Ziomek','Jasne, tylko się śpiesz. Wójt nie przedłuża dzierżawy. Mogą nam zamknąć tor.'],
 [23.5,'K','Krzysztof Stanowski','No jak to, kurwa?! To gdzie ludzie mają trenować? Dobra, pomogę wam!'],
 [28.5,'K','Krzysztof Stanowski','Zrobię materiał. Zaproszę gminę, mieszkańców i ekipę. Pogadamy przy jednym stole.'],
 [33.5,'C','Realizatorka','Panie Krzysztofie, niech pan zajrzy do Maćka. W Zuzmacie już szykują konferencję!'],
 [39.5,'A','Maniek','Na odwrocie zaproszenia jest faktura za wymianę skrzyni. Maciek, ty to masz łeb!'],
 [45.5,'K','Krzysztof Stanowski','Chwila. Co tu się jara? Maciek, ty tu zioło uprawiasz?!'],
 [50.5,'M','Maciek','To bazylia do pizzy! Jara się gumowa rolka w drukarce!'],
 [54.5,'C','Realizatorka','Uwaga, wyniki! Drukarka, dwieście punktów. Pierwszy drift w historii na papierze A4!'],
 [60.5,'','Jury','Linia 100 • Kąt 50 • Styl 50. Protest odrzucony. Złożono go na papierze A3.'],
 [63,'','Drukarka','Drukuję załącznik…'],
 [65,'K','Krzysztof Stanowski','No, no, chłopaki! To wyście to wszystko na własnej krwawicy wysprzątali?'],
 [71,'K','Krzysztof Stanowski','A drukarka mi mówi, że skończył się czarny. Przecież tu jest ze trzy hektary czarnego!']
]
function reportUI(panel,backgroundFrame){
 const dialog=$('#report'),letter=$('#torLetter'),film=$('#reportFilm'),ctx=film.getContext('2d')
 const song=$('#reportAudio'),timeline=$('#reportTime'),pause=$('#reportPause'),mail=$('#envelope')
 let paused=false,raf=0,prior=-1,failed=false,stamp=0,position=0
 const running=()=>dialog.open&&!letter.open&&!document.hidden&&!paused
 function draw(t){
  let n=newsLines.length-1;while(n>0&&newsLines[n][0]>t)n--
  const [start,k,name,words]=newsLines[n]
  if(prior!==n){
   prior=n
   const label=document.createElement('b')
   label.textContent=name+'  /  '
   $('#reportText').replaceChildren(label,words)
   mail.hidden=n<6||n>=10
  }
  timeline.value=t
  drawReport(ctx,backgroundFrame(),t,n,k,t-start)
 }
 function update(){
  if(!dialog.open)return
  const now=performance.now()
  if(running()){
   position=failed?Math.min(79,position+(now-stamp)/1000):Math.min(79,song.currentTime)
   draw(position)
   if(position>=79||song.ended){paused=true;sync()}
  }
  stamp=now
  raf=requestAnimationFrame(update)
 }
 function sync(){
  pause.textContent=paused?'▶ WZNÓW':'Ⅱ PAUZA'
  stamp=performance.now()
  if(!running()){song.pause();return}
  if(!failed)song.play().catch(e=>{
   if(!running()||e.name==='AbortError')return
   if(song.error){failed=true;pause.title='Dźwięk niedostępny. Scenka z napisami.'}
   else{paused=true;sync()}
  })
 }
 function seek(t){position=t;if(!failed)song.currentTime=t;draw(t);stamp=performance.now()}
 function replay(){paused=false;seek(0);sync()}
 $('#newsVisit').onclick=()=>{
  if(!active||!panel.open||!$('#arena').hidden||$('#hang').hidden)return
  audio.suspend();radio.pause()
  dialog.showModal();prior=-1
  if(song.error){failed=false;song.load()}
  replay();update()
 }
 pause.onclick=()=>{if(song.ended||position>=79)return replay();paused=!paused;sync()}
 $('#reportAgain').onclick=replay
 timeline.oninput=()=>seek(+timeline.value)
 $('#leaveReport').onclick=()=>dialog.close()
 mail.onclick=$('#openMail').onclick=()=>{letter.showModal();sync()}
 $('#closeLetter').onclick=()=>letter.close()
 letter.addEventListener('close',()=>{if(dialog.open)sync()})
 dialog.addEventListener('close',()=>{
  cancelAnimationFrame(raf);song.pause()
  if(active&&panel.open&&!document.hidden){audio.resume();radio.play().catch(()=>{})}
 })
 for(const d of [dialog,letter])for(const ev of ['keydown','keyup'])d.addEventListener(ev,e=>e.stopPropagation())
 document.addEventListener('visibilitychange',()=>{if(dialog.open)sync()})
 window.addEventListener('pagehide',()=>{if(dialog.open){letter.close();dialog.close()}})
}
function drawReport(g,back,t,n,k,local){
 const {box,glow,word,line,grad,oval}=tools(g)
 const office=n>=6,fire=t>=44,progress=Math.min(1,local/1.7)
 const pulse=Math.sin(t*7),gold='#ffca55',ice='#80ffea'
 const crew=(id,x,y,size,dir,walk=false)=>{
  const [,,,shirt,cap]=cast[id]
  g.save();g.translate(x,y);g.scale(size,size)
  if(n===3&&id!=='K')g.rotate(dir*.095)
  group(g,t,0,0,id,shirt,cap,dir,{news:true,talking:id===k,walk})
  g.restore()
 }
 g.save()
 if(!office){
  g.drawImage(back,0,0)
  box(0,0,1440,810,grad(0,810,'#0000','#050d20a8'))
  const zoom=n===4?1+.35*progress:n===3?1.19:1
  const focus=n===3?900:395
  g.translate(focus,405);g.scale(zoom,zoom);g.translate(-focus,-405)
  crew('A',1190,618,1.56,-1)
  crew('S',660,610,1.56,n===1?1:-1)
  crew('Z',887,680,1.98,-1)
  crew('K',n===0?-95+456*progress:361,671,2.1,1,n===0&&progress<1)
  if(n===3){word(860,229,'…',75,'#eef5ff');box(0,0,1440,810,'#16245335')}
  if(n===4&&local<1)word(496,229,'?!',66+8*pulse,gold)
 }else{
  box(0,0,1440,810,grad(0,810,'#112346','#070e1e'))
  for(let i=0;i<1440;i+=48)box(i,0,2,810,'#05142988')
  for(const x of [70,1040]){
   box(x,92,334,294,ink);box(x+9,101,316,276,grad(90,265,'#10204c','#fb7565'))
   for(let i=0;i<13;i++){
    const a=x+10+i*24,h=35+65*Math.abs(Math.sin(i*5))
    box(a,376-h,24,h,'#101937')
    for(let j=0;j<3;j++)box(a+5,380-h+j*12,6,6,j%2?'#e49545':'#486191')
   }
   box(x+155,95,10,282,ink)
  }
  glow(695,117,470,180,'#00ffff24')
  word(710,137,'ZUZMAT',78,ice);word(710,182,'BIURO  /  SKRZYNIE AUTOMATYCZNE',19,'#aec7db')
  crew('A',1265,618,1.62,-1)
  crew('K',202,691,2.16,1)
  crew('M',1052,657,1.91,-1)
  box(341,509,828,270,'#132439');box(332,497,846,33,'#945534');box(332,497,846,7,'#faca85')
  for(let i=0;i<6;i++)box(350,550+i*36,800,3,'#0a1428')
  box(646,409,49,82,ink);box(593,485,153,12,'#405271')
  box(494,232,352,222,ink);box(505,244,330,196,grad(244,196,'#0b4670','#0b1c42'))
  word(670,285,'POCZTA  /  MACIEK',21,ice);word(670,319,'1 NOWA WIADOMOŚĆ',15,'#fff')
  glow(668,372,179,73,'#ffd85d30')
  if(n>=10)word(670,382,'BŁĄD  200',35,gold)
  const tilt=Math.sin(t*3)*.06
  box(393,433,78,64,'#bf562a');box(385,425,95,14,'#f98547')
  for(let i=0;i<7;i++){const dx=Math.sin(i*9)*44;line(431,426,431+dx,402-i*9,'#48aa50',5);oval(433+dx,401-i*9,13,22,i%2?'#7cd749':'#359866')}
  word(432,470,'BAZYLIA',14,'#fff')
  const drift=Math.min(1,Math.max(0,(t-54.5)/4.3))
  const px=928-369*drift,py=452+209*Math.sin(drift*1.83)
  if(fire)for(let i=0;i<17;i++){
   const h=((t*92+i*32)%390)
   oval(px+47+Math.sin(h*.024+t)*h*.19,py-h,15+h*.19,23+h*.16,'#cbd7e927')
  }
  if(drift)for(const d of [-43,43])for(let i=0;i<drift;i+=.013)box(928-369*i+d,499+209*Math.sin(i*1.83),9,7,'#060912')
  g.save();g.translate(px,py);g.rotate(drift*.48+(fire?Math.sin(50*t)*.03:tilt))
  const feed=Math.min(1,Math.max(0,(t-38)/2))
  box(-59,-39-feed*125,118,147,'#fff9de')
  if(feed>.7){word(0,-17-feed*125,'FAKTURA',16,'#991c24');word(0,7-feed*125,'AUTOMAT',13,ink)}
  box(-91,-50,182,93,ink);box(-83,-45,166,77,'#8eabc4');box(-74,-16,148,29,ink)
  box(51,-36,17,9,fire?'#fa2237':ice)
  if(fire)glow(58,-32,68,49,'#ff4400aa')
  if(n>=10&&n<12){box(-57,0,114,106,'#fff');word(0,39,'200',36,ink);word(0,71,'PKT',22,ink)}
  g.restore()
  if(n>=12){
   const q=Math.min(1,(t-63)/2),ease=q*q*(3-2*q)
   g.save()
   g.translate(px+(826-px)*ease,py+(384-py)*ease)
   g.rotate(.48*(1-ease)-.025*ease)
   const size=.116+.92*ease
   g.scale(size,size)
   g.beginPath();g.rect(-480,-305,960,610*Math.min(1,q*2.7));g.clip()
   g.shadowColor='#0009';g.shadowBlur=26;g.shadowOffsetY=14
   box(-473,-299,946,598,'#fdf7e5');g.shadowColor='transparent'
   if(yardPhoto.width)g.drawImage(yardPhoto,-451,-278,902,512)
   word(0,275,'ASPAL    /    ZDJĘCIE Z MATERIAŁU ZERO.PL',24,ink)
   g.restore()
   if(t>71){
    box(532,714,563,62,'#151826')
    word(814,755,'BRAK CZARNEGO TUSZU',30,'#ffb840')
   }
  }
  if(n===11){box(350,256,740,190,'#061428f5');word(720,329,'DRUKARKA • 200 / 200',49,gold);word(720,401,'LINIA 100    KĄT 50    STYL 50',32,ice)}
 }
 g.restore()
 const caption=office?'ZUZMAT   /   BIURO MAĆKA':'U ZIOMKA   /   TOMASZOWO'
 box(36,28,410,52,'#06152bea');box(36,28,8,52,gold);word(242,62,caption,23,'#fff')
 box(1175,28,232,52,'#08132bea');oval(1203,54,9,9,pulse>0?'#ff5362':'#9b2939');word(1304,62,'SATYRA   18+',22,'#fff')
 if(k==='C'){box(459,683,522,62,ink);word(720,724,'GŁOS ZZA KAMERY',27,ice)}
 if((n===0||n===3||n===9)&&local>.1){
  const x=n===9?991:n===3?869:651
  box(x-121,194,242,43,'#fff7e2');word(x,223,n===9?'TO BAZYLIA!':n===3?'CZAS UCIEKA…':'TO ON!',23,ink)
 }
}
