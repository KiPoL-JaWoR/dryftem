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
 let pointer=null,key=false,speaking=false,until=0,timer,active=false,allowed=false,rx=true
 const live=()=>pc?.connectionState==='connected'||pc?.iceConnectionState==='connected'||pc?.iceConnectionState==='completed'
 const ready=()=>active&&allowed&&sender&&live()&&sender.transport?.state!=='closed'
 let reason='Czekam na drugiego kierowcę.'
 function label(msg){
  el('cbRetry').hidden=!allowed||!!ready()

  status.textContent=msg||(!allowed?'Włącz P2P w menu ONLINE.':!ready()?reason:pending?'Czekam na zgodę…':mode==='open'?'Mikrofon otwarty':mode==='hold'?'Przytrzymaj MÓW lub T.':'Mikrofon wyłączony')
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
  if(!source||!ready()||!+level.value||context.state!=='running'){say(false);return}
  meter.getFloatTimeDomainData(buffer)
  let energy=0
  for(const x of buffer)energy+=x*x
  if(energy/buffer.length>.00018)until=performance.now()+360
  say(performance.now()<until)
 }
 function gate(){
  if(mic)mic.enabled=mode==='open'||(mode==='hold'&&(pointer!==null||key))
  label()
 }
 function release(){pointer=null;key=false;gate()}
 function mute(msg){
  version++;pending=false
  if(mic){mic.enabled=false;mic.stop();mic=null}
  if(sender?.track)sender.replaceTrack(null).catch(()=>{})
  mode='off';release();label(msg)
 }
 async function enable(type){
  unlock()
  if(!ready()||pending)return
  if(mic){mode=type;release();panel.hidden=true;return}
  if(!navigator.mediaDevices?.getUserMedia){label('Brak dostępu do mikrofonu.');return}
  const id=++version,tx=sender
  pending=true;label()
  let track
  try{
   const stream=await navigator.mediaDevices.getUserMedia({video:false,audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})
   track=stream.getAudioTracks()[0];track.enabled=false
   if(id!==version||!ready()||document.hidden){track.stop();if(id===version)mute();return}
   mic=track
   track.onended=()=>{if(mic===track)mute('Utracono mikrofon. Włącz ponownie.')}
   await tx.replaceTrack(track)
   if(id!==version||!ready()){track.stop();if(id===version)mute();return}
   pending=false;mode=type;release();panel.hidden=true
  }catch(e){
   track?.stop()
   if(id===version)mute(e.name==='NotAllowedError'?'Zezwól na mikrofon w ustawieniach strony.':'Nie udało się uruchomić mikrofonu.')
  }
 }
 function reset(){
  mute();sender=null;pc=null;receiver=null;partner=''
  listen();label()
 }
 function attach(peer,transceiver){
  reset();pc=peer;sender=transceiver.sender;receiver=transceiver.receiver.track
  const change=()=>{
   if(pc!==peer)return
   if(!live()&&(mic||pending))mute()
   label()
  }
  peer.addEventListener('connectionstatechange',change)
  peer.addEventListener('iceconnectionstatechange',change)
  try{listen()}catch{source=null}
  label()
 }
 function pause(){
  active=false;mute();clearInterval(timer);listen();bar.hidden=panel.hidden=true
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
 el('cbListen').onchange=e=>{rx=e.target.checked;unlock();listen()}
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
 return {attach,reset,resume,pause,unlock,
  report(message){if(reason!==message){reason=message;if(!ready())label()}},
  name(n){partner=n},get speaking(){return speaking}}
}
