import {rewardedPilot,openArena,closeArena,paintArena} from './smash.js'
import {models} from './coupe.js'
import * as T from './three.js'
import {garage} from './coupe.js'
import {Yard} from './src/cartoon/Yard.js'
import {Voice} from './src/cartoon/Motion.js'
import {Report,Track} from './src/cartoon/Report.js'
const $=s=>document.querySelector(s)
const order=['ZSM','MZS','ZMS','SMZ','ZSM','MZS','SZM'].map(row=>row+'U')
const starts={U:[.02,6.1,12.05,18.13,24.16,30.15,36.15],Z:[.25,6.21,12.16,18.18,24.28,30.45,36.5],
 S:[.62,8.75,13.61,19.85,24.36,30.81,36.6],
 M:[1,6.64,12.35,18.65,24.75,30.57,37.88]}
const WARP=order.length, FIRST=WARP+1
order.push('', 'ZSMUA', 'ZASUM', 'ZUMSA', 'ZSMAU', 'WZWSWMWUWA')
const VISIT=order.length-1
let entrance=0
const playlist=['sudety','noc','beton','zakret']
let audio,buffers,beat,beacon,siren,radio,radioGain,song=-1,turn=0,scene=0,bag=[],who='',until=0,source,active=false,quiet=false,muted=false
const assets=['../beta/parked.webp','../beta/ccg.png','../beta/exhaust.webp'].map(url=>{let img=new Image();img.src=url;return img})
const [cars,logo,exhaust]=assets
const ready=img=>img.complete&&img.naturalWidth>0
// The drawn scene. Dialogue, order and sound stay here; it only shows them.
const yard=new Yard({logo,exhaust});let voice
let cameraAuto=true,shot='',shotTime=0
function level(){
 const t=audio.currentTime
 radioGain.gain.setTargetAtTime(muted?0:who==='W'?.034:who?.07:.25,t,.09)
 siren.gain.setTargetAtTime(quiet?0:who?.008:.034,t,.065)
}
function songNext(){
 song=(song+1+Math.floor(Math.random()*3))%4
 radio.src='../beta/'+playlist[song]+'.mp3'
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
 clip.connect(audio.destination);voice.hear(clip)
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
 const y=pan*438;looking=pan>.02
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
let looking=false
function warpShot(g,back,t){
 looking=false
 const a=warpTime()
 if(a>=1.8&&a<6.35)return flyby(g,back,t,a,2.28,3.59,false)
 if(a>=23.45&&a<27.75)return flyby(g,back,t,a,23.93,3.34,true)
 if(cameraAuto&&(a<1.8||(a>=6.35&&a<11.1)||(a>=16.55&&a<23.45)||a>=27.75)){
  yard.close(g,t,{...state('U'),tv:true})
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
const bankLines={0:2,2:5,4:7}
let extraLine=false
function speak(){
 if(scene===WARP)return speakWarp()
 const fresh=scene>=FIRST
 extraLine=turn===order[scene].length
 who=extraLine?'U':order[scene][turn++];level()
 shotTime=performance.now()/1000
 shot=turn===1?'':who

 let clip=source=audio.createBufferSource()
 clip.buffer=fresh?buffers.newCast[who]:extraLine?buffers.bank:buffers[who];clip.connect(audio.destination);voice.hear(clip)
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
 voice=new Voice(audio)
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
  const r=await fetch(k==='W'?'../beta/wojt-garaz.mp3':'../beta/chat'+k+'.mp3')
  if(!r.ok)throw Error()
  return [k,await audio.decodeAudioData(await r.arrayBuffer())]
 })).then(Object.fromEntries).catch(()=>null)
 const warp=fetch('../beta/warp.mp3?v=fractions1').then(r=>{
  if(!r.ok)throw Error()
  return r.arrayBuffer()
 }).then(data=>audio.decodeAudioData(data)).catch(()=>null)
 loading=Promise.all(['Z','S','M','U'].map(async k=>{
  const r=await fetch('../beta/crew'+k+'.mp3?v=clean1')
  if(!r.ok)throw Error()
  return [k,await audio.decodeAudioData(await r.arrayBuffer())]
 })).then(async entries=>{
  const newCast=await fresh
  entries.push(['warp',await warp],['newCast',newCast])
  $('#visit').disabled=!newCast
  buffers=Object.fromEntries(entries);fetch('../beta/japczan.mp3').then(r=>r.arrayBuffer()).then(b=>audio.decodeAudioData(b)).then(b=>buffers.bank=b).catch(()=>{});$('#crewStatus').textContent=newCast?'':'Brak nowych rozmów. Sprawdź połączenie.'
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
 if($('#report'))reportUI(panel)
 const phone=$('#ziomekPhone'),clip=$('#phoneClip'),call=$('#phoneCall')
 const reaction=$('#phoneReaction'),voiceURL='../beta/ziomek-reaction.mp3?v=clean1'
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
  if(clip.getAttribute("src")==="../beta/kipol-2.mp4"||!phone.open||!clip.ended||document.hidden)return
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
 const second=$('#kipSecond')
 function openPhone(fromMenu){
  if(phone.open)return
  if(!fromMenu){audio.suspend();radio.pause()}
  $('#phoneClose').textContent=fromMenu?'✕ Wróć do KiPoL':'✕ Wróć do garażu'
  const src=fromMenu?'../beta/kipol-2.mp4':'../beta/ziomek-film.mp4'
  if(clip.getAttribute('src')!==src)clip.src=src
  clip.setAttribute('aria-label',fromMenu?'KiPoL · Film':'Patyk i reakcja Ziomka')
  phone.showModal()
  if(clip.error)clip.load()
  if(!fromMenu)prepareReaction()
  clip.play().catch(()=>{}) // native controls remain available
 }
 // The public game has no right to carry the cartoon itself, so there the phone opens the official
 // video and Ziomek says his line when the player comes back. The build marks the public game.
 const official='https://www.youtube.com/watch?v=K05N2jqFHc8',linkOnly='publiczna' in document.documentElement.dataset
 let away=false
 async function comeBack(){
  if(!away||document.hidden)return
  away=false
  const buffer=await voiceBuffer
  const finish=()=>{if(active&&!phone.open){audio.resume();radio.play().catch(()=>{})}}
  if(!active)return
  if(!buffer||voiceContext.state!=='running'){finish();return}
  voiceSource=voiceContext.createBufferSource()
  voiceSource.buffer=buffer
  voiceSource.connect(voiceContext.destination)
  voiceSource.onended=()=>{voiceSource=null;finish()}
  voiceSource.start()
 }
 if(linkOnly){document.addEventListener('visibilitychange',comeBack);window.addEventListener('focus',comeBack)}
 call.onclick=()=>{
  if(!active||!arena.hidden)return
  if(!linkOnly){openPhone(false);return}
  audio.suspend();radio.pause();prepareReaction()
  away=true
  window.open(official,'_blank','noopener,noreferrer')
 }
 second.onclick=()=>linkOnly?document.dispatchEvent(new CustomEvent('rolka',{detail:'DYEsFAyo_lM'})):openPhone(true)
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
 let beat=0,longest=0
 function tick(now){
  if(!active)return
  frame=requestAnimationFrame(tick)
  // The screen's own longest gap, not the gap we choose ourselves: one hitch must not hold 30 pictures for ever.
  if(beat)longest=Math.max(longest,now-beat)
  beat=now
  // As smooth as the device allows: 60 pictures a second, 30 when drawing takes long.
  if($('#report')?.open||phone.open||now-last<(yard.heavy?31:15))return
  const gap=longest;longest=0;last=now
  yard.pace(gap)
  if(!arena.hidden){paintArena(now,gap);return}
  if(buffers&&!source&&audio.currentTime>=until)speak()
  yard.fit(canvas)
  if(scene===WARP&&source)warpShot(g,back,now/1000)
  else{looking=false;paint(g,back,now/1000)}
 }
 function exit(){
  closeArena();active=false;away=false;if(voiceSource&&!phone.open)stopReaction();closePhone();cancelAnimationFrame(frame);cancel()
  radio?.pause();audio?.suspend();yard.release()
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
  frame=requestAnimationFrame(tick)
 }
 for(const img of assets)img.addEventListener('load',()=>{back=null;yard.refresh()})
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
  if(!active||$('#report')?.open)return
  if(document.hidden){audio.suspend();radio.pause()}
  else if(arena.hidden){audio.resume();radio.play().catch(()=>{})}
 })
 window.addEventListener('pagehide',()=>{if(active)exit();else closePhone()})
}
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
const cast={
 K:[0,0,'K','#191b25','#503327',1],
 A:[1050,627,'A','#ac5e11','#ffcc4c',-1],
 W:[360,650,'W','#213855','#bbbcc1',1],
 Z:[506,655,'Z','#333e59','#101626',1],
 S:[650,597,'S','#23756d','#ffac30',1],
 M:[918,654,'M','#9c3444','#4d2a27',-1],
 U:[786,600,'U','#593888','#1b2a34',-1]
}
// What the picture needs to know at this moment.
function state(focus){
 const listener=scene===WARP?'Z':order[scene][Math.max(0,turn-2)]
 return {who,turn:scene===WARP?Math.floor(warpTime()/5.6):turn,scene,shot:focus,listener,age:scene===WARP?(warpTime()%5.6):performance.now()/1000-shotTime,tv:scene===3,visit:scene===VISIT,
  now:audio.currentTime,entered:entrance,mute:scene===WARP&&warpTime()>2.12&&warpTime()<3.93,sky:looking,fresh:turn===0,voice:who?voice.read(audio.currentTime):null}
}
function paint(g,back,t){
 if(cameraAuto&&shot&&t-shotTime<5.55)yard.close(g,t,state(shot))
 else yard.wide(g,t,state(''))
}

export const serviceArt={get logo(){return logo}}

const yardPhoto=new Image()
yardPhoto.src='../beta/porzadki.webp'
// The visit of the reporter stays in the closed beta. The build leaves it out of the public game.
const newsLines=[
 [0,'S','Skrzatu','Stanowski z Kanału Zero? Oglądam pana w telewizji! Co pan tu robi?'],
 [6.5,'C','Realizatorka','Skrzatu, ty nawet telewizora nie masz! Zakładałeś mu okna i tyle!'],
 [12.5,'K','Krzysztof Stanowski','Siema! Dacie lekcję driftu? Podobno tu same zacne persony, skill sto procent!'],
 [17.5,'Z','Ziomek','Jasne, tylko się śpiesz. Wójt nie przedłuża dzierżawy. Mogą nam zamknąć tor.'],
 [23.5,'K','Krzysztof Stanowski','No jak to, kurwa?! To gdzie ludzie mają trenować? Dobra, pomogę wam!'],
 [28.5,'K','Krzysztof Stanowski','Zrobię materiał. Zaproszę gminę, mieszkańców i ekipę. Pogadamy przy jednym stole.'],
 [33.5,'C','Realizatorka','Panie Krzysztofie, niech pan zajrzy do Maćka. W Zuzmacie już szykują konferencję!'],
 [39.5,'A','Maniek','Na odwrocie zaproszenia jest faktura za wymianę skrzyni. Maciek, ty to masz łeb!'],
 [45.5,'C','Realizatorka','Uwaga, wyniki! Drukarka, dwieście punktów. Pierwszy drift w historii na papierze A4!'],
 [51.5,'','Jury','Linia 100 • Kąt 50 • Styl 50. Protest odrzucony. Złożono go na papierze A3.'],
 [54,'','Drukarka','Drukuję załącznik…'],
 [56,'K','Krzysztof Stanowski','No, no, chłopaki! To wyście to wszystko na własnej krwawicy wysprzątali?'],
 [62,'K','Krzysztof Stanowski','A drukarka mi mówi, że skończył się czarny. Przecież tu jest ze trzy hektary czarnego!']
]
function reportUI(panel){
 const dialog=$('#report'),letter=$('#torLetter'),film=$('#reportFilm'),ctx=film.getContext('2d')
 const song=$('#reportAudio'),timeline=$('#reportTime'),pause=$('#reportPause'),mail=$('#envelope')
 let paused=false,raf=0,prior=-1,failed=false,stamp=0,position=0
 const show=new Report({logo,exhaust},yard),track=new Track();show.shown=yardPhoto
 let painted=0,beat=0,longest=0
 const running=()=>dialog.open&&!letter.open&&!document.hidden&&!paused
 function draw(t){
  let n=newsLines.length-1;while(n>0&&newsLines[n][0]>t)n--
  const [start,k,name,words]=newsLines[n]
  if(prior!==n){
   prior=n
   const label=document.createElement('b')
   label.textContent=name+'  /  '
   $('#reportText').replaceChildren(label,words)
   mail.hidden=n<6||n>=8
  }
  timeline.value=t
  show.fit(film);show.frame(ctx,t,{n,k,voice:track.read(t)})
 }
 function update(){
  if(!dialog.open)return
  const now=performance.now()
  if(beat)longest=Math.max(longest,now-beat)
  beat=now
  // Sound leads, pictures follow: 60 a second, 30 when drawing takes long
  if(running()&&now-painted>=(show.heavy?31:15)){
   show.pace(longest);longest=0;painted=now
   position=failed?Math.min(70,position+(now-stamp)/1000):Math.min(70,song.currentTime)
   draw(position)
   if(position>=70||song.ended){paused=true;sync()}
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
  dialog.showModal();prior=-1;beat=0;longest=0
  show.prepare();track.load(audio,song.getAttribute('src'))
  if(song.error){failed=false;song.load()}
  replay();update()
 }
 pause.onclick=()=>{if(song.ended||position>=70)return replay();paused=!paused;sync()}
 $('#reportAgain').onclick=replay
 timeline.oninput=()=>seek(+timeline.value)
 $('#leaveReport').onclick=()=>dialog.close()
 mail.onclick=$('#openMail').onclick=()=>{letter.showModal();sync()}
 $('#closeLetter').onclick=()=>letter.close()
 letter.addEventListener('close',()=>{if(dialog.open)sync()})
 dialog.addEventListener('close',()=>{
  cancelAnimationFrame(raf);song.pause();show.release()
  if(active&&panel.open&&!document.hidden){audio.resume();radio.play().catch(()=>{})}
 })
 for(const d of [dialog,letter])for(const ev of ['keydown','keyup'])d.addEventListener(ev,e=>e.stopPropagation())
 document.addEventListener('visibilitychange',()=>{if(dialog.open)sync()})
 window.addEventListener('pagehide',()=>{if(dialog.open){letter.close();dialog.close()}})
}
