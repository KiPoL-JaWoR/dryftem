import {voiceLink,captureVoice} from './radio-link.js?v=45ca671d97'
// The CB receiver never connects to the game or replay buses.
export function makeCB(duck){
 const el=id=>document.getElementById(id)
 const bar=el('cbBar'),toggle=el('cbToggle'),panel=el('cbPanel'),status=el('cbStatus'),talk=el('cbTalk'),level=el('cbLevel')
 const off=el('cbOff'),open=el('cbOpen'),hold=el('cbHold'),fx=el('cbFx')
 // Keep the receiver stream attached for browsers that only start decoding
 // remote audio when it is also bound to a media element.
 const sink=typeof Audio==='function'?new Audio():null
 if(sink){sink.muted=true;sink.autoplay=true;sink.playsInline=true}
 let pc,sender,mic,mode='off',pending=false,version=0,partner='',receiver,context,gain,source,meter,buffer
 let pointer=null,padTalk=false,key=false,speaking=false,until=0,timer,active=false,allowed=false,rx=true
 const force=el('cbServer'),scheduled=new Set()
 let viaServer=false,stopTap,nextTime=0,lastPacket=0
 function flush(){
  for(const s of scheduled)s.stop()
  scheduled.clear();nextTime=lastPacket=0
 }
 const relay=voiceLink((data,rate)=>{
  if(!active||!rx||!context||context.state!=='running')return
  const now=context.currentTime
  if(nextTime>now+4)return
  const b=context.createBuffer(1,data.length,rate)
  b.copyToChannel(data,0)
  const src=context.createBufferSource()
  src.buffer=b;src.connect(meter)
  if(nextTime<now)nextTime=now+.14
  src.start(nextTime);nextTime+=b.duration;scheduled.add(src)
  lastPacket=nextTime+.15
  src.onended=()=>{scheduled.delete(src);src.disconnect()}
 },ok=>{
  if(!ok){flush();if(viaServer)mute()}
  label()
 })
 const live=()=>pc?.connectionState==='connected'||pc?.iceConnectionState==='connected'||pc?.iceConnectionState==='completed'
 const direct=()=>active&&allowed&&sender&&live()&&sender.transport?.state!=='closed'
 const ready=()=>active&&(relay.ready||(!force.checked&&direct()))
 const serverMode=()=>viaServer||(!mic&&(force.checked||!direct()))
 let reason='Czekam na drugiego kierowcę.'
 function label(msg){
  el('cbRetry').hidden=!allowed||!!direct()

  const path=serverMode()?'SERWER':'P2P'
  const state=pending?'Czekam na zgodę…':mode==='open'?'Mikrofon otwarty':mode==='hold'?'Przytrzymaj MÓW lub T.':'Mikrofon wyłączony'
  status.textContent=msg||(ready()?path+' · '+state:force.checked||!allowed?'Czekam na CB partnera przez serwer.':reason)
  for(const [b,type] of [[off,'off'],[open,'open'],[hold,'hold']])b.setAttribute('aria-pressed',String(type===mode))
  open.disabled=hold.disabled=!ready()||pending
  talk.hidden=mode!=='hold'
  talk.setAttribute('aria-pressed',String(!!mic?.enabled))
  toggle.textContent=mode==='open'?'● WYCISZ':mode==='hold'?'CB ⚙':'CB RADIO'
  toggle.title=mode==='open'?'Wyłącz mikrofon':'Ustawienia CB'
  toggle.classList.toggle('cbLive',!!mic?.enabled)
 }
 function say(on){
  if(on===speaking)return
  speaking=on
  const tag=el('cbName')
  tag.hidden=!on;tag.textContent=on?'● '+partner:''
  duck(on)
  if(fx.checked&&+level.value&&rx)crackle()
 }
 function crackle(){
  if(!context||context.state!=='running')return
  const n=context.createBuffer(1,Math.floor(context.sampleRate*.075),context.sampleRate)
  const data=n.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=(Math.random()-.5)*.11*(1-i/data.length)
  const s=context.createBufferSource();s.buffer=n;s.connect(gain);s.start()
 }
 function listen(){
  source?.disconnect();source=null
  if(sink)sink.srcObject=null
  say(false)
  if(!context||!receiver||!active||!rx)return
  const stream=new MediaStream([receiver])
  if(sink){sink.srcObject=stream;sink.play().catch(()=>{})}
  source=context.createMediaStreamSource(stream)
  source.connect(meter)
 }
 function unlock(){
  try{
   if(!context){
    context=new (window.AudioContext||window.webkitAudioContext)()
    gain=context.createGain();gain.gain.value=+level.value/100;gain.connect(context.destination)
    meter=context.createAnalyser();meter.fftSize=1024;meter.connect(gain)
    buffer=new Float32Array(meter.fftSize)
    listen()
   }
   context.resume().catch(()=>label('Dotknij CB, aby wznowić odsłuch.'))
  }catch{label('Brak obsługi dźwięku CB.')}
 }
 function sample(){
  if(!active)return
  if(!context||(!source&&context.currentTime>=lastPacket)||!+level.value||context.state!=='running'){say(false);return}
  meter.getFloatTimeDomainData(buffer)
  let energy=0
  for(const x of buffer)energy+=x*x
  if(energy/buffer.length>.00018)until=performance.now()+360
  say(performance.now()<until)
 }
 function gate(){
  if(mic)mic.enabled=mode==='open'||(mode==='hold'&&(pointer!==null||key||padTalk))
  label()
 }
 function release(){pointer=null;key=false;padTalk=false;gate()}
 function mute(msg){
  version++;pending=false
  stopTap?.();stopTap=null;viaServer=false
  if(mic){mic.enabled=false;mic.stop();mic=null}
  if(sender?.track)sender.replaceTrack(null).catch(()=>{})
  mode='off';release();label(msg)
 }
 async function enable(type){
  unlock()
  if(!ready()||pending)return
  if(mic){mode=type;release();panel.hidden=true;return}
  if(!navigator.mediaDevices?.getUserMedia){label('Brak dostępu do mikrofonu.');return}
  viaServer=serverMode()
  const id=++version,tx=sender,server=viaServer
  pending=true;label()
  let track
  try{
   const stream=await navigator.mediaDevices.getUserMedia({video:false,audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})
   track=stream.getAudioTracks()[0];track.enabled=false
   if(id!==version||!ready()||document.hidden){track.stop();if(id===version)mute();return}
   mic=track
   track.onended=()=>{if(mic===track)mute('Utracono mikrofon. Włącz ponownie.')}
   if(server){
    const stop=await captureVoice(context,track,bytes=>{
     if(id===version&&track.enabled&&relay.ready)relay.seal(bytes).catch(()=>{})
    })
    if(id!==version){stop();track.stop();return}
    stopTap=stop
   }else await tx.replaceTrack(track)
   if(id!==version||!ready()){track.stop();if(id===version)mute();return}
   pending=false;mode=type;release();panel.hidden=true
  }catch(e){
   track?.stop()
   if(id===version)mute(e.name==='NotAllowedError'?'Zezwól na mikrofon w ustawieniach strony.':'Nie udało się uruchomić mikrofonu.')
  }
 }
 function reset(){
  if(!viaServer)mute()
  sender=null;pc=null;receiver=null
  listen();label()
 }
 function attach(peer,transceiver){
  reset();pc=peer;sender=transceiver.sender;receiver=transceiver.receiver.track
  const change=()=>{
   if(pc!==peer)return
   if(!live()&&!viaServer&&(mic||pending))mute()
   label()
  }
  peer.addEventListener('connectionstatechange',change)
  peer.addEventListener('iceconnectionstatechange',change)
  const receive=()=>{if(pc===peer)try{listen()}catch{source=null}}
  receiver?.addEventListener?.('unmute',receive)
  peer.addEventListener('track',e=>{if(pc===peer&&e.track.kind==='audio'){receiver=e.track;receive()}})
  receive()
  label()
 }
 function pause(){
  active=false;flush();mute();clearInterval(timer);listen();bar.hidden=panel.hidden=true
 }
 function resume(p2p){
  if(!partner)reason='Czekam na drugiego kierowcę.'
  active=true;allowed=p2p;bar.hidden=false;label();listen()
  clearInterval(timer);timer=setInterval(sample,70)
 }
 toggle.onclick=()=>{
  unlock()
  if(mode==='open'){mute();panel.hidden=false;return}
  panel.hidden=!panel.hidden;label()
 }
 el('cbClose').onclick=()=>panel.hidden=true
 off.onclick=()=>mute()
 open.onclick=()=>enable('open')
 hold.onclick=()=>enable('hold')
 level.oninput=()=>{if(gain)gain.gain.value=+level.value/100}
 force.onchange=()=>{mute();unlock();label()}
 el('cbListen').onchange=e=>{rx=e.target.checked;if(!rx)flush();unlock();listen()}
 talk.onpointerdown=e=>{
  if(mode!=='hold'||pointer!==null)return
  e.preventDefault();talk.setPointerCapture(e.pointerId);pointer=e.pointerId;gate()
 }
 talk.onpointerup=talk.onpointercancel=talk.onlostpointercapture=e=>{
  if(e.pointerId===pointer){pointer=null;gate()}
 }
 window.addEventListener('keydown',e=>{
  if(mode==='hold'&&e.code==='KeyT'&&!e.repeat&&!e.target.matches?.('input,textarea')){key=true;gate()}
 })
 window.addEventListener('keyup',e=>{if(e.code==='KeyT'&&key){key=false;gate()}})
 window.addEventListener('blur',release)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)mute()})
 return {attach,reset,resume,pause,unlock,controller(on){padTalk=mode==="hold"&&on;gate()},
  join(){relay.start().catch(()=>label('CB przez serwer niedostępne.'))},
  leave(){relay.clear();partner='';flush()},
  get radio(){return relay.get()},
  get relaying(){return viaServer||scheduled.size>0},
  packet(msg){return relay.read(msg)},
  report(message){if(reason!==message){reason=message;if(!ready())label()}},
  name(n){partner=n},get speaking(){return speaking}}
}
