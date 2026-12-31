import {orbitControls,followPath,picks,montage,telemetry} from './replayPro.js?v=g1'
import {smoothPath,direct,extraShot,finishShot,expose} from './src/replay/Shots.js?v=g1'
const FACE='Bahnschrift,"DIN Alternate","Roboto Condensed","Helvetica Neue",Arial,sans-serif'
const $=id=>document.getElementById(id)
const turn=(a,b,k)=>a+k*Math.atan2(Math.sin(b-a),Math.cos(b-a))
export function interpolate(a,b,time){
 if(time>=b.time)return {...b}
 if(a.segment!==b.segment)return {...(time>=b.time?b:a)}
 const k=b.time===a.time?0:(time-a.time)/(b.time-a.time),p={...a,time}
 for(const key of ['X','Z','sx','sz','speed','steering','slip','z','x'])p[key]+=k*(b[key]-a[key])
 for(const key of ['yaw','bearing','flight'])p[key]=turn(a[key],b[key],k)
 p.roll=a.roll.map((r,i)=>turn(r,b.roll[i],k))
 p.wheelAngles=a.wheelAngles.map((r,i)=>r+k*(b.wheelAngles[i]-r))
 return p
}
// Place fixed tripods along the driven line. Cut halfway between stations.
export function tripods(frames){
 const stations=[]
 let length=0,last=frames[0]
 for(const p of frames){
  if(p.segment!==last.segment)length=32
  else length+=Math.hypot(p.X-last.X,p.Z-last.Z)
  last=p
  if(!stations.length||length>=32){
   const side=stations.length%2?-11:11
   stations.push({X:p.X+side*Math.cos(p.bearing),Z:p.Z+side*Math.sin(p.bearing),time:p.time,segment:p.segment})
   length=0
  }
  p.station=stations.length-1
  p.distance=length
 }
 for(const p of frames)if(p.distance>16&&stations[p.station+1]&&stations[p.station+1].segment===p.segment)p.station++
 return stations
}
export function cameraShot(cam,p,stations,view,vertical,orbit){
 let x=p.X,y=.64,z=p.Z
 cam.rotation.order='YXZ'
 const extra=extraShot(cam,p,view,vertical)
 if(extra)[x,y,z]=extra
 else if(view==='free'){
  const a=orbit.az-p.yaw,c=Math.cos(a),s=Math.sin(a),d=orbit.r*Math.cos(orbit.el)
  x+=orbit.pan*c;z-=orbit.pan*s;y+=orbit.lift
  cam.position.set(x+s*d,Math.max(.16,y+orbit.r*Math.sin(orbit.el)),z+c*d)
  cam.fov=vertical?74:48
 }else if(view==='fpv'){
  const a=p.flight,c=Math.cos(a),s=Math.sin(a),d=(vertical?8:6)+Math.min(3,p.speed*.09)
  cam.position.set(p.sx-d*s+1.25*c,2.1+Math.min(p.speed*.055,2),p.sz+d*c+1.25*s)
  x+=s*1.6;z-=c*1.6
  cam.fov=vertical?69:49
 }else if(view==='wheel'||view==='front'){
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw),r=view==='front'?-1.33:1.37
  x-=.8*c+r*s;z+=r*c-.8*s;y=.36
  const side=vertical?1.54:1.1,back=view==='front'?-.18:.66
  cam.position.set(x-side*c-back*s,.56,z+back*c-side*s)
  cam.fov=vertical?63:48
 }else if(view==='track'){
  const s=stations[p.station]
  cam.position.set(s.X,2.2,s.Z)
  cam.fov=360/Math.PI*Math.atan((vertical?5.8:2.7)/Math.hypot(x-s.X,z-s.Z,1.56))
 }else{
  const c=Math.cos(p.bearing),s=Math.sin(p.bearing)
  cam.position.set(p.sx+4*c-7.6*s,9,p.sz+4*s+7.6*c)
  cam.fov=vertical?62:42
 }
 cam.aspect=vertical?9/16:16/9
 cam.lookAt(x,y,z)
 if(view==="fpv")cam.rotateZ(p.bank)
 finishShot(cam,p,view)
 cam.updateProjectionMatrix()
 cam.updateMatrixWorld()
 return [x,y,z]
}
// `film` tells whether this machine should start with the cinema lens on.
export function replay(draw,restore,audio,film=()=>false){
 const panel=$('cinema'),canvas=$('take'),ctx=canvas.getContext('2d'),seek=$('timeline'),play=$('rpPlay')
 const portrait=$('portrait'),save=$('rpSave'),link=$('rpLink'),note=$('rpNote'),speed=$('rpRate')
 let frames=[],stations=[],time=0,start=0,end=0,cursor=0,playing=false,vertical=false,view='drone',job=null,dirty=true
 let clip=null,source=null,baseTime=0,baseCursor=0,rate=1,waiting=0
 const diag=$('rpDiag'),box=$('rpData'),jump=$('rpJump'),read=$('rpRead')
 const orbit=orbitControls(canvas,()=>dirty=true)
 const shots=$('rpShot'),highlights=$('rpBest'),hud=$('rpHud'),lens=$('rpLens')
 let optics=null
 lens.onclick=()=>{optics=!optics;lens.setAttribute('aria-pressed',String(optics));dirty=true}
 let raw=null,originalClip=null,cuts=[],edited=false,overlay=false
 function switchView(){
  view=shots.value;dirty=true
  canvas.style.pointerEvents=view==='free'?'auto':'none'
  canvas.style.cursor=view==='free'?'grab':'auto'
  if(!job)note.textContent=view==='free'?'Przeciągnij · Zsuń palce · Podwójne stuknięcie resetuje':edited?'Montaż · '+cuts.length+(cuts.length===1?' ujęcie':' ujęcia'):clip?'Dźwięk z przejazdu':'Brak dźwięku z jazdy'
 }
 shots.onchange=switchView
 hud.onclick=()=>{overlay=!overlay;hud.setAttribute('aria-pressed',String(overlay));dirty=true}
 highlights.onclick=()=>{
  if(!cuts.length){note.textContent='Za mało driftu · utrzymaj poślizg przez co najmniej pół sekundy';return}
  run(false);edited=!edited
  if(edited){
   const edit=montage(raw,originalClip,audio?.ctx,cuts)
   frames=edit.frames;clip=edit.sound
  }else{frames=raw;clip=originalClip}
  if(edited)shots.value="auto"
  setupTimeline()
  run(true)
 }
 let events=[]
 function diagnose(p){
  const prev=frames.at(-1)
  if(!prev)return
  const metres=Math.hypot(p.X-prev.X,p.Z-prev.Z)
  p.error=Math.abs(metres-(p.speed+prev.speed)/120)
  const base=frames[Math.max(0,frames.length-15)]
  p.drop=(base.speed-p.speed)*3.6
  p.jump=p.error>.20||Math.abs(turn(prev.yaw,p.yaw,1)-prev.yaw)>.14
  p.event=p.resetCar?'Reset auta':p.jump?'Skok pozycji lub kąta':
   prev.speed-p.speed>1.1||p.drop>=6?'Gwałtowne zwolnienie':''
  if(p.hitRecord)p.event=p.hitRecord
  p.mark=!!p.event&&(p.event!==prev.event)
 }
 diag.onclick=()=>{
  box.hidden=!box.hidden
  diag.setAttribute('aria-pressed',String(!box.hidden))
  dirty=true
 }
 jump.onclick=()=>{
  const next=events.find(p=>p.time>cursor+.008)||events[0]
  if(next){run(false);position(next.time)}
 }
 function report(i){
  const p=frames[i],ground=['asfalt','piasek','trawa','tarka']
  const surface=k=>p.snow?'śnieg':ground[p.ground>>(k*2)&3]
  let drive=0,road=0,controls=0,reason='',reset=false
  for(let j=Math.max(1,i-14);j<=i;j++){
   const q=frames[j]
   if(q.segment!==p.segment||frames[j-1].segment!==q.segment)continue
   drive+=q.driveLoss;road+=q.roadLoss;controls|=q.controls
   reason=q.impact||reason;reset||=q.resetCar
  }
  const action=['gaz','hamulec','ręczny','sprzęgło'].filter((_,k)=>controls&(1<<k))
  const state=reset?'Reset auta':p.event||'Jazda'
  const where=p.lot?'poza osią toru':p.short?'łącznik':p.sim
  const delta=n=>(-n*3.6).toFixed(1).replace('-0.0','0.0')
  read.textContent=[
   state+' · '+where+' · '+(p.time-start).toFixed(2)+' s · '+Math.round(p.speed*3.6)+' km/h',
   'Przód L/P '+surface(0)+' / '+surface(2)+' · Tył L/P '+surface(1)+' / '+surface(3),
   'Poślizg '+Math.round(p.slip*57.296)+'° · Sterowanie '+Math.round(p.turnInput*100)+'% · '+(action.join(' + ')||'bez pedałów')+(p.spinning?' · bączek':''),
   'Δ km/h (do 0,25 s) · fizyka '+delta(drive)+' · tor '+delta(road)+(reason?' · '+reason:'')+(p.jump?' · odchyłka '+p.error.toFixed(2)+' m':'')
  ].join('\n')
 }
 function silence(){
  if(!source)return
  source.stop();source.disconnect();source=null
 }
 function listen(){
  silence()
  if(!playing||!clip||cursor>=end)return
  const ac=audio.ctx
  if(ac.state!=='running')ac.resume().catch(()=>{})
  const node=ac.createBufferSource()
  node.buffer=clip
  rate=Number(speed.value)
  node.playbackRate.value=rate
  node.connect(ac.destination)
  if(job?.sink)node.connect(job.sink)
  baseCursor=cursor;baseTime=ac.currentTime
  node.start(baseTime,cursor-start)
  source=node;waiting=0
 }

 function reset(){
  silence();clip=null;audio?.reset()
  frames=[];time=0;cursor=0
  $('rpOpen').hidden=$('rpFinish').hidden=true
 }
 function sample(p){
  p.time=time++/60
  diagnose(p)
  frames.push(p)
  if(frames.length>1801)frames.shift()
  if(frames.length===2)$('rpOpen').hidden=$('rpFinish').hidden=false
 }
 function run(on){
  playing=on;listen()
  play.textContent=on?'Ⅱ Pauza':'▶ Odtwórz'
 }
 function position(value){
  cursor=Math.min(end,Math.max(start,value))
  seek.value=cursor-start
  $('rpTime').textContent=(cursor-start).toFixed(1)+' / '+(end-start).toFixed(1)+' s'
  dirty=true
 }
 function open(){
  if(frames.length<2)return
  raw=frames;cuts=picks(raw);edited=false
  if(optics===null)lens.setAttribute('aria-pressed',String(optics=film()))
  originalClip=clip=audio?.snapshot(raw[0].time,raw.at(-1).time)
  setupTimeline();panel.showModal();run(true)
 }
 function setupTimeline(){
  highlights.setAttribute('aria-pressed',String(edited))
  highlights.textContent=edited?'Cały przejazd':'Auto-montaż'
  followPath(frames);smoothPath(frames);direct(frames)
  events=frames.filter(p=>p.mark)
  jump.disabled=!events.length
  jump.textContent=events.length?'Zdarzenia ('+events.length+') ›':'Brak zdarzeń'
  stations=tripods(frames)
  start=frames[0].time;end=frames.at(-1).time
  seek.max=end-start
  position(start);switchView()
 }
 $('rpOpen').onclick=$('rpFinish').onclick=open
 $('rpClose').onclick=()=>panel.close()
 panel.onclose=()=>{
  run(false);stop(true);frames=raw||frames;raw=originalClip=clip=null;edited=false;clearLink();restore()
 }
 function clearLink(){
  if(link.href)URL.revokeObjectURL(link.href)
  link.removeAttribute('href');link.hidden=true
 }
 speed.onchange=listen
 play.onclick=()=>{if(cursor>=end)position(start);run(!playing)}
 seek.oninput=()=>{run(false);position(start+Number(seek.value))}
 function format(on){
  vertical=on
  portrait.textContent=on?'9:16':'16:9'
  save.textContent='Nagraj '+portrait.textContent
  canvas.width=on?720:1280;canvas.height=on?1280:720;dirty=true
 }
 portrait.onclick=()=>format(!vertical)
 // The ride as it was when the shutter opened, 1/90 s of playback earlier.
 function opened(p,i){
  const open=Number(speed.value)/90,time=cursor-open,k=time<start?-1:Math.floor((time-start)*60)
  if(k<0||frames[k].segment!==p.segment||[k+1,i,i+1].some(n=>frames[n].jump||frames[n].resetCar))return null
  const q={...interpolate(frames[k],frames[k+1],time),station:p.station,shot:p.shot,shotAt:p.shotAt}
  const o=p.otherFrame,n=frames[i+1].otherFrame
  q.otherFrame=o&&n&&o.obj===n.obj?{X:o.X-(n.X-o.X)*open*60,Z:o.Z-(n.Z-o.Z)*open*60,rotation:o.rotation-(turn(o.rotation,n.rotation,1)-o.rotation)*open*60}:null
  return q
 }
 function paint(){
  const i=Math.max(0,Math.min(frames.length-2,Math.floor((cursor-start)*60)))
  if(!box.hidden)report(Math.min(frames.length-1,Math.round((cursor-start)*60)))
  const p=interpolate(frames[i],frames[i+1],cursor)
  const shot=view==="auto"?(p.shot||"drone"):view
  p.closeUp=shot==='front'||shot==='wheel'||shot==='mount'
  draw(ctx,p,cam=>{
   let target
   const place=q=>{target=cameraShot(cam,q,stations,shot,vertical,orbit)}
   if(optics)cam.userData.lens=expose(cam,p,opened(p,i),shot,()=>target,place)
   else place(p)
  },frames,i)
  const w=canvas.width,h=canvas.height
  const fade=ctx.createLinearGradient(0,0,0,h)
  fade.addColorStop(0,'#030913af');fade.addColorStop(.21,'#03091300')
  fade.addColorStop(.76,'#03091300');fade.addColorStop(1,'#030913cb')
  ctx.fillStyle=fade;ctx.fillRect(0,0,w,h)
  ctx.font='italic 1000 46px Arial';ctx.fillStyle='#ffb749';ctx.fillText('#',38,76)
  ctx.fillStyle='white';ctx.fillText('DRYFTEM',64,76)
  ctx.font='600 22px '+FACE;ctx.fillText(p.title,42,110,w-88)
  ctx.fillStyle='#ffb749';ctx.fillRect(42,h-94,6,56)
  ctx.font='bold 36px '+FACE;ctx.fillText(Math.round(Math.abs(p.speed)*3.6)+' km/h',63,h-68)
  ctx.fillStyle='white';ctx.font='600 20px '+FACE;ctx.fillText(p.car,63,h-38,w-100)
  if(overlay)telemetry(ctx,p)
  if(p.crash){
   ctx.font='600 18px '+FACE;ctx.fillStyle='#ffbc72'
   ctx.fillText('Uszkodzenia '+Math.round(p.crash.total)+'% · '+p.crash.zone,42,141,w-100)
  }
  dirty=false
 }
 function lock(on){
  for(const b of [portrait,play,speed,seek,highlights])b.disabled=on
  jump.disabled=on||!events.length
  save.textContent=on?'■ Zakończ':'Nagraj '+portrait.textContent
 }
 function stop(discard=false){
  if(!job)return
  const j=job
  j.discard||=discard
  if(j.rec.state!=='inactive')j.rec.stop()
  if(discard){job=null;lock(false);j.stream.getTracks().forEach(t=>t.stop())}
 }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&panel.open){run(false);stop()}
 })
 save.onclick=()=>{
  if(job){run(false);stop();return}
  run(false);clearLink()
  let stream
  try{
   if(!canvas.captureStream||!window.MediaRecorder)throw Error()
   position(start);paint()
   stream=canvas.captureStream(30)
   let sink=null
   if(clip){
    sink=audio.ctx.createMediaStreamDestination()
    const track=sink.stream.getAudioTracks()[0]
    if(!track||track.readyState==='ended')throw Error()
    stream.addTrack(track)
   }
   const types=clip?
    ['video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/webm;codecs=vp8,opus','video/mp4','video/webm']:
    ['video/mp4','video/webm']
   let rec
   for(const mimeType of [...types,'']){
    try{
     if(mimeType&&MediaRecorder.isTypeSupported&&!MediaRecorder.isTypeSupported(mimeType))continue
     rec=new MediaRecorder(stream,{...(mimeType?{mimeType}:{}),videoBitsPerSecond:5500000,...(clip?{audioBitsPerSecond:128000}:{})})
     rec.start()
     break
    }catch{rec=null}
   }
   if(!rec)throw Error()
   const chunks=[],j=job={rec,stream,sink}
   rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
   rec.onerror=()=>{j.failed=true}
   rec.onstop=()=>{
    stream.getTracks().forEach(t=>t.stop())
    if(job!==j)return
    job=null;lock(false);run(false)
    if(!chunks.length||j.failed){note.textContent='Nie udało się zapisać filmu';return}
    const mimeType=chunks[0].type||rec.mimeType||'video/webm'
    const ext=mimeType.includes('mp4')?'mp4':'webm'
    link.download='DRYFTEM-'+Date.now()+'.'+ext
    link.href=URL.createObjectURL(new Blob(chunks,{type:mimeType.split(';')[0]}))
    link.textContent='Pobierz '+ext.toUpperCase();link.hidden=false
    note.textContent=canvas.width+' × '+canvas.height+' · '+(sink?'z dźwiękiem':'bez audio')
   }
   lock(true);run(true);dirty=true
   note.textContent=sink?'● Nagrywanie z dźwiękiem':'● Nagrywanie bez audio'
  }catch{
   run(false);stop(true);stream?.getTracks().forEach(t=>t.stop());job=null;lock(false)
   note.textContent='Nagrywanie niedostępne w tej przeglądarce'
  }
 }
 return {reset,sample,
  driving(on){audio?.driving(on,frames.at(-1)?.time||0)},
  sync(){audio?.sync(frames.at(-1)?.time||0)},
  tick(dt){
  if(!panel.open)return false
  if(playing){
   if(source&&audio.ctx.state==='running'){waiting=0;position(baseCursor+(audio.ctx.currentTime-baseTime)*rate)}
   else if(!source)position(cursor+dt*Number(speed.value))
   else if((waiting+=dt)>1.5||audio.ctx.state==='closed'||audio.ctx.state==='interrupted'){
    run(false);stop();note.textContent='Dźwięk przerwany. Wznów odtwarzanie.'
   }
  }
  if(dirty)paint()
  if(cursor>=end&&playing){run(false);stop()}
  return true
 }}
}
