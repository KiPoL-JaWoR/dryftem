import {period,schedule} from './room-sync.js?v=poll1'
import {pace} from './zones.js?v=j1'
import {makeDual} from './dual.js?v=rs1'
import {partnerWheels} from './countersteer.js?v=622023ac16'
import {makeCB} from './cb.js?v=3381324fd0'
import {garage,models} from './coupe.js'
import {effects} from './effects.js'
import {Vector3} from './three.js'
import {isText,isStyle} from './src/vehicles/Stickers.js'
import {serwer} from './serwer.js?v=cf1'
const endpoint=serwer+'/duo'
const by=id=>document.getElementById(id)
// Words and look of the sticker travel as one field: WORDS|look.
const packSticker=s=>(s.sticker||'')+(s.stickerStyle?'|'+s.stickerStyle:'')
function readSticker(v){
 const [text,look='',more]=typeof v==='string'?v.split('|'):[null]
 return text!==null&&more===undefined&&isText(text)&&isStyle(look)?{sticker:text,stickerStyle:look}:null
}
function appearance(s){
 return [s.paint,s.rim,packSticker(s),s.height,s.rhd,s.pipe]
}
function applyAppearance(target,look){
 if(!Array.isArray(look)||look.length!==6)return
 const [paint,rim,sticker,height,rhd,pipe]=look
 const color=v=>typeof v==='string'&&(!v||/^#[0-9a-f]{6}$/i.test(v))
 const label=readSticker(sticker)
 if(!color(paint)||!color(rim)||!label)return
 if(!Number.isFinite(height)||height<-5||height>2||typeof rhd!=='boolean'||typeof pipe!=='boolean')return
 Object.assign(target,{paint,rim,...label,height,rhd,pipe})
}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export function driftRate(p){
 if(!p[6]||p[12]||p[9]||p[3]<3||Math.abs(p[5])<.08)return 0
 return Math.min(60,p[3])*Math.min(1.3,Math.abs(p[5]))*10*pace(p[3],p[5])
}
export function bonus(a,b,d){
 if(!a[6]||!b[6]||a[12]||b[12]||d>10||d<1.6||Math.abs(wrap(a[2]-b[2]))>.85)return 0
 const gap=d-1.6
 return gap<1&&Math.abs(wrap(a[2]-b[2]))<.16&&Math.abs(a[5]-b[5])<.13?8:gap<1?5:gap<3?3:gap<5?2:1.5
}
async function request(data){
 const cancel=new AbortController(),timer=setTimeout(()=>cancel.abort(),12000)
 try{
  const res=await fetch(endpoint,{method:'POST',body:JSON.stringify(data),signal:cancel.signal,credentials:'omit',cache:'no-store',keepalive:data.action==='leave'})
  if(!res.ok)throw Error(String(res.status))
  return await res.json()
 }finally{clearTimeout(timer)}
}
export function online(scene,g,camera,profile,start,exit,cpu,duck,nearby=()=>{},voice){
 const cb=makeCB(duck)
 const menu=by('duoDialog'),nick=by('duoNick'),pin=by('duoCode'),info=by('duoMessage'),open=by('duoOpen')
 const buttons=[by('duoCreate'),by('duoJoin')]
 const choose=garage(true),q=new Vector3()
 let room=null,epoch=0,latest,other,remote,vehicle,smoke,lastUpdate,lastOK,stamp,score=0,mult=0,roll=0,shown=false,pose,modelKey
 const cup=makeDual(request,()=>room,models,voice)
 const busy=b=>buttons.forEach(el=>el.disabled=b)
 open.onclick=()=>{
  by('duoCar').textContent=models[profile().car].name+' · Twój tuning'
  info.textContent=cpu?'Do jazdy online włącz WebGL.':'Wybierz auto w menu przed połączeniem.'
  busy(cpu);menu.showModal()
 }
 menu.onclose=()=>{epoch++}
 by('duoCancel').onclick=()=>menu.close()
 pin.oninput=()=>pin.value=pin.value.replace(/\D/g,'').slice(0,6)
 function hide(){
  nearby(null)
  shown=false
  if(vehicle)vehicle.visible=false
  smoke?.reset()
 }
 // Negotiate a silent audio slot alongside telemetry. Only a user action can attach a mic.
 function demand(r){
  if(cb.relaying)return 170
  if(cup.contest||cup.celebrating||r.clips?.length||latest?.[12])return 450
  return 0
 }
 function fresh(r,now){
  // Paused peers may send telemetry only on their 450 ms poll.
  return !!r.direct && now-r.direct<(other?.[12]?750:300)
 }
 function lost(r){
  r.direct=0;r.peerDemand=0
  r.poll?.fire()
 }
 function disconnect(r){
  const pc=r.pc
  r.pc=r.channel=null;r.signal='';r.direct=0;r.received=-1
  if(pc){cb.reset();pc.close();lost(r)}
  r.started=0;r.pending=null
 }
 const resetPrefix='v=0\r\na=x-duo-reset:'
 function retry(r,manual=false){
  if(room!==r||!r.allow)return
  if(!r.guest)r.stale=r.lastAnswer||r.pc?.remoteDescription?.sdp
  disconnect(r)
  if(manual)r.failures=0
  r.retryAt=performance.now()+(manual?0:Math.min(15000,500*2**Math.min(5,r.failures||0)))
  if(r.guest&&manual){
   r.oldOffer=r.answerTo
   r.signal=resetPrefix+crypto.randomUUID()
  }
  cb.report(manual?'Ponawiam połączenie P2P…':'Auta przez serwer. Ponawiam P2P…')
 }
 by('cbRetry').onclick=()=>{if(room){cb.unlock();retry(room,true)}}
 function checkLink(r,signal){
  if(!r.allow)return
  if(!window.RTCPeerConnection){cb.report('Przeglądarka nie obsługuje WebRTC.');return}
  if(!r.guest&&signal?.startsWith(resetPrefix)){
   if(r.resetId!==signal){r.resetId=signal;retry(r,true)}
   signal=''
  }
  if(r.guest&&r.oldOffer&&signal===r.oldOffer)return
  if(r.guest&&signal)r.oldOffer=''
  const now=performance.now(),pc=r.pc
  if(pc&&r.channel?.readyState==='open'){
   r.failures=0
   cb.report('Auta połączone P2P. Brak kanału głosu. Odświeżcie obie gry.')
  }else if(pc&&(!r.pending||now-r.started>25000)&&
   (pc.connectionState==='failed'||pc.iceConnectionState==='failed'||r.channel?.readyState==='closed'||now-r.started>25000)){
   retry(r,true)
   cb.report('Nie udało się połączyć P2P. Sprawdźcie inną sieć. Ponawiam…')
   return
  }else if(!r.pending&&now>=(r.retryAt||0)){
   cb.report(!signal?(r.guest?'Czekam na P2P gospodarza.':'Czekam na odpowiedź P2P partnera.'):'Łączę głos przez P2P…')
  }
  if(now>=(r.retryAt||0))negotiate(r,signal)

 }
 async function negotiate(r,signal){
  if(!r.allow||!window.RTCPeerConnection||r.pending||room!==r)return
  if(!r.guest&&signal&&signal===r.stale)signal=''
  if(r.guest&&!signal)return
  if(r.guest&&r.pc&&r.answerTo!==signal)disconnect(r)
  if(r.pc&&(r.guest||!signal||r.pc.remoteDescription||!r.signal))return
  const attempt=r.pending={}
  try{
   if(r.pc){
    r.lastAnswer=signal
    await r.pc.setRemoteDescription({type:'answer',sdp:signal})
    return
   }
   r.started=performance.now()
   const pc=r.pc=new RTCPeerConnection({iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}]})
   const checkState=()=>{
    if(pc===r.pc&&room===r&&[pc.connectionState,pc.iceConnectionState].some(s=>['failed','disconnected','closed'].includes(s)))lost(r)
   }
   pc.addEventListener('connectionstatechange',checkState)
   pc.addEventListener('iceconnectionstatechange',checkState)
   function attach(ch){
    if(pc!==r.pc||ch.label!=='aspal')return
    r.channel=ch
    ch.onclose=ch.onerror=()=>{if(room===r&&r.channel===ch)lost(r)}
    ch.onmessage=e=>{
     if(room!==r||pc!==r.pc||!remote||typeof e.data!=='string'||e.data.length>700)return
     try{
      const [seq,p,engine,look,hint]=JSON.parse(e.data)
      if(!Number.isSafeInteger(seq)||seq<=r.received||!Array.isArray(p)||p.length!==13||!p.every(v=>Number.isFinite(v)&&Math.abs(v)<1e6))return
      if(Array.isArray(engine)&&engine.length===3&&engine.every(Number.isFinite))r.remoteEngine=engine
      applyAppearance(remote,look)
      r.peerDemand=hint??450;r.received=seq;other=p;lastUpdate=r.direct=performance.now();r.delay=.03
     }catch{}
    }
   }
   r.received=-1
   if(r.guest){
    r.answerTo=signal
    pc.ondatachannel=e=>attach(e.channel)
    await pc.setRemoteDescription({type:'offer',sdp:signal})
   }else attach(pc.createDataChannel('aspal',{ordered:false,maxRetransmits:0}))
   if(pc!==r.pc)return
   if(pc.addTransceiver){
    const audio=r.guest?pc.getTransceivers().find(t=>t.receiver.track.kind==='audio'):pc.addTransceiver('audio',{direction:'sendrecv'})
    if(audio){audio.direction='sendrecv';cb.attach(pc,audio)}
   }
   await pc.setLocalDescription(r.guest?await pc.createAnswer():await pc.createOffer())
   if(pc.iceGatheringState!=='complete')await new Promise(done=>{
    const timeout=setTimeout(done,5500)
    pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete'){clearTimeout(timeout);done()}}
   })
   if(pc===r.pc)r.signal=pc.localDescription.sdp
  }catch{
   if(room===r&&r.pending===attempt){
    r.failures=(r.failures||0)+1
    retry(r)
   }
  }finally{if(r.pending===attempt)r.pending=null}
 }
 function sendPose(r){
  if(r.channel?.readyState!=='open'||r.channel.bufferedAmount>3200)return
  const now=performance.now()
  if(now-(r.sent||0)<45)return
  r.sent=now
  try{r.channel.send(JSON.stringify([++r.seq,latest,r.engine,r.look,fresh(r,now)?demand(r):140]))}catch{}
 }
 function leave(){
  if(!room)return
  cup.reset();const old=room;room=null
  clearTimeout(old.timer);old.poll?.stop()
  cb.pause();cb.leave();disconnect(old)
  request({code:old.code,key:old.key,guest:old.guest,action:'leave'}).catch(()=>{})
  hide();other=remote=latest=stamp=null;score=mult=0
 }
 async function enter(guest){
  const name=nick.value.trim()
  if(!/[\p{L}\p{N}]/u.test(name)){info.textContent='Wpisz nick z literą lub cyfrą.';nick.focus();return}
  if(guest&&pin.value.length!==6){info.textContent='Podaj 6 cyfr od kolegi.';pin.focus();return}
  cb.unlock()
  const id=++epoch,key=crypto.randomUUID()
  busy(true);info.textContent='Łączenie z ASPAL-em…'
  try{
   const {car,setup:s}=profile()
   const profileData={dual:true,show:!!by("cupShow").checked,pilot:by("pilot").value||"original",nick:name,car,paint:s.paint,rim:s.rim,sticker:packSticker(s),height:s.height,rhd:s.rhd,pipe:s.pipe}
   const r=await request({action:guest?'join':'create',profile:profileData,code:pin.value,key})
   const next={me:profileData,guest,code:r.code,key,allow:by('duoDirect').checked,seq:0}
   if(id!==epoch||!menu.open){request({...next,action:'leave'}).catch(()=>{});return}
   menu.close()
   cb.join()
   start(guest,()=>{room=next;next.look=appearance(s)})
   lastOK=performance.now()
   next.timer=setTimeout(()=>sync(next),70)
  }catch(e){
   if(id!==epoch)return
   info.textContent=e.message==='409'?'Pokój pełny lub nieaktywny. Sprawdź kod.':'Nie udało się połączyć. Spróbuj ponownie.'
   busy(false)
  }
 }
 buttons[0].onclick=()=>enter(false)
 buttons[1].onclick=()=>enter(true)
 async function sync(r){
  if(room!==r)return
  r.poll=null
  let wait=140,watch=false
  const sent=performance.now()
  try{
   if(latest&&!document.hidden){
    // Keep a paused player visible on the direct channel as well as the room server.
    if(latest[12])sendPose(r)
    const round=cup.running
    const clips=(r.clips||[]).filter(e=>e.round===round)
    const data=await request({action:'sync',dual:true,round,clips,guest:r.guest,key:r.key,code:r.code,pose:latest,signal:r.signal,engine:r.engine,radio:cb.radio})
    if(room!==r)return
    if(r.clips)r.clips=r.clips.filter(e=>e.round===cup.running&&!clips.includes(e))
    lastOK=performance.now()
    cup.receive(data,lastOK-sent)
    if(cup.celebrating&&latest)latest[12]=1
    cb.packet(data.radio)
    r.remoteEngine=data.engine
    if(data.profile&&data.pose&&models[data.profile.car]){
     checkLink(r,data.signal)
     cb.name(data.profile.nick)
    }else if(!data.profile){
     if(r.pc)disconnect(r)
     cb.report('Czekam na drugiego kierowcę.')
    }
    if(fresh(r,lastOK)){
     watch=true
     wait=period(true,data.radio?.packets?.length?170:demand(r),r.peerDemand)
    }
    else if(!data.profile||!data.pose||!models[data.profile.car]||data.age>10000){
     if(!data.profile)disconnect(r)
     other=null;remote=null;hide();wait=data.profile?380:750
    }else if(stamp!==data.stamp){
     const key=JSON.stringify(data.profile)
     if(key!==modelKey){
      if(vehicle)scene.remove(vehicle)
      // Ten sam model, który gracz wybrał dla swojego auta (CCG albo STD).
      vehicle=choose(data.profile.car,by('hdCar').checked);scene.add(vehicle);vehicle.visible=false
      modelKey=key;remote=null
     }
     if(!remote)remote={...data.profile,...(readSticker(data.profile.sticker)||{sticker:'',stickerStyle:''})}
     stamp=data.stamp;other=data.pose;lastUpdate=lastOK
     r.grace=Math.min(8,(lastOK-sent)/1000+1);r.delay=Math.min(.25,(data.age+(lastOK-sent)/2)/1000)
    }
    wait=Math.max(15,wait-(lastOK-sent))
   }else wait=500
  }catch(e){
   if(room!==r)return
   if(e.message==='410'){exit();open.onclick();info.textContent='Pokój wygasł. Załóż nowy lub wpisz kod ponownie.';return}
   cb.report('Brak odpowiedzi serwera. Ponawiam…')
   wait=900
  }
  if(room!==r)return
  if(watch)r.poll=schedule(()=>sync(r),wait,sent,()=>period(fresh(r,performance.now()),demand(r),r.peerDemand))
  else r.timer=setTimeout(()=>sync(r),wait)
 }
 function update(local,dt,quality,engine){
  if(!room)return
  room.engine=engine;latest=local;sendPose(room)
  const now=performance.now(),age=(now-lastUpdate)/1000
  mult=0
  if(!other||age>Math.max(1.3,room.grace||0)||local[12]){if(shown)hide();return}
  const [x,z,yaw,speed,steering,slip,drift,brake,high,reverse,smoking,wheel,paused]=other
  const lead=paused?0:Math.min(.32,age+room.delay)*speed*(reverse?-1:1)
  const X=x+Math.sin(yaw-slip)*lead,Z=z-Math.cos(yaw-slip)*lead
  const p=vehicle.position
  const mix=!shown||Math.hypot(X-p.x,Z-p.z)>12?1:1-Math.exp(-dt*17)
  p.x+=(X-p.x)*mix;p.z+=(Z-p.z)*mix
  vehicle.rotation.y+=wrap(-yaw-vehicle.rotation.y)*mix
  pose=[p.x,0,p.z,-vehicle.rotation.y]
  shown=vehicle.visible=true
  roll+=paused?0:speed*dt*3*(reverse?-1:1)
  const bits=smoking>=2?Math.floor(smoking/2)-1:0
  if(vehicle.userData.bits!==bits){
   vehicle.userData.bits=bits
   vehicle.userData.hit=bits?{parts:bits&15,lamps:(bits>>4)&15}:null
  }
  const motion={crash:vehicle.userData.hit,setup:remote,steering,reverse,roll:[roll,roll,roll,roll],wheelAngles:partnerWheels(steering,wheel),brake,speed,slip,drifting:!!(smoking&1)&&!paused,lock:0,circle:0}
  vehicle.userData.sample=motion
  vehicle.userData.beacon=age<2?Math.min(2,Math.max(0,Math.trunc(high/2)))||0:0
  vehicle.userData.gap=Math.hypot(p.x-local[0],p.z-local[1])
  vehicle.userData.lights(/night$|^thunder$/.test(document.getElementById('weather').value))
  vehicle.userData.update(motion,brake,true)
  smoke??=effects(scene,g,camera,false)
  smoke.update(dt,pose,motion,quality,false,false)
  const d=Math.hypot(p.x-local[0],p.z-local[1])
  room.distance=Math.round(d)
  const pan=((p.x-local[0])*Math.cos(local[2])+(p.z-local[1])*Math.sin(local[2]))/Math.max(3,d)
  nearby(paused||age>1.8?null:{d,pan,speed,slip,drift,brake,car:remote.car,engine:room.remoteEngine})
  if(age<.55&&!paused){
   mult=bonus(local,other,d)
   score+=Math.min(.1,dt)*driftRate(local)*Math.max(1,mult)
  }
 }
 function paint(clean=false,solid=false){
  if(!room)return
  cup.paint()
  by('clock').textContent='DUO · '+room.code+' · '+(shown?(fresh(room,performance.now())?'2/2 P2P':'2/2 SERWER'):'1/2')
  by('pb').textContent=performance.now()-Math.max(lastOK,room.direct||0)>6500?'Wznawiam połączenie…':!shown?'Czekam · '+Math.floor(score)+' pkt':other[12]?'Pauza rywala · '+Math.floor(score)+' pkt':room.distance+' m · '+Math.floor(score)+' pkt'+(mult?' ×'+mult:'')
  if(!shown)return
  g.save()
  smoke.paint(pose,{brake:other[7],reverse:other[9]},null,'default',false,-1,0,remote.car,false,false,false,solid)
  if(clean){g.restore();return}
  q.set(pose[0],2.18,pose[2]).project(camera)
  if(q.z>-1&&q.z<1&&Math.abs(q.x)<1&&Math.abs(q.y)<1){
   const {width:w,height:h}=g.canvas,x=(q.x+1)*w/2,y=(1-q.y)*h/2
   const size=Math.max(12,Math.min(w,h)*.029)
   g.font='bold '+size+'px Arial';g.textAlign='center'
   const tag=(cb.speaking?'● ':'')+remote.nick
   const span=g.measureText(tag).width+size
   g.fillStyle='#061320e8';g.fillRect(x-span/2,y-size*1.14,span,size*1.55)
   g.fillStyle=cb.speaking?'#74ff89':mult?'#ffbf57':'#7bffcf';g.fillText(tag,x,y)
  }
  g.restore()
 }
 return {get partner(){return shown?vehicle:null},get contact(){
  if(!room||!shown||!other||other[12]||other[10]<2||performance.now()-lastUpdate>450)return null
  const speed=other[3]*(other[9]?-1:1),a=other[2]-other[5]
  return {x:pose[0],z:pose[2],yaw:pose[3],vx:Math.sin(a)*speed,vz:-Math.cos(a)*speed,pulse:(Math.floor(other[10]/2)-1)>>8}
 },padTalk(on){if(room)cb.controller(on)},get celebrating(){return cup.celebrating},get active(){return !!room},
 get contest(){return cup.contest},
 get tandem(){return mult},
 get code(){return room?.code},
 get round(){return cup.running},
 clip(event,value){
  if(!room)return
  score+=value
  const round=cup.running
  if(round){
   room.clips??=[]
   room.clips.push({...event,round})
   if(room.clips.length>4)room.clips.shift()
  }
 },
 leave,update,paint,
 resume(){
  if(!room)return
  room.look=appearance(profile().setup)
  cb.resume(room.allow)
 },
 pause(){
  cb.pause()
  if(latest&&room){
   latest[12]=1
   latest[6]=0
   room.sent=0
   sendPose(room)
  }
  hide()
 }}
}

