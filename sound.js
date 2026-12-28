const $=s=>document.querySelector(s)
const track=$('#track'), radio=$('#music'), effects=$('#sound'), caption=$('#driver')
const songs=[['sudety','Sudety'],['noc','Nocna zmiana'],['beton','Beton'],['zakret','Ostatni zakręt']]
const lines=['Lecę bokiem, mordy!','Całe życie bokiem, ziomeczki!','Tylko tor ASPAL, mordy!','Ale urwał!','Ziomek! Przemo! Teraz twoja kolej!','Maciek! Ale żeś się zjarał, mordeczko!','Ziomek, odpuść! Bo się porzygam!','Ale jazda!','Panie Wójcie! No co Pan! Niech Pan nie zamyka toru!']
function shuffle(items){
 let bag=[],last
 return ()=>{
  if(!bag.length){
   bag=items.slice()
   for(let i=bag.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[bag[i],bag[j]]=[bag[j],bag[i]]
   }
   if(bag.at(-1)===last)bag.unshift(bag.pop())
  }
  return last=bag.pop()
 }
}
const song=shuffle(songs),line=shuffle(lines)
function pref(k){try{return localStorage[k]!=='off'}catch{return true}}
function save(k,on){try{localStorage[k]=on?'on':'off'}catch{}}
let playing=false,music=pref('dryftemRadio'),fx=pref('dryftemFX'),voice=pref('dryftemVoice')
let current,failures=0,talk=null,elapsed=0,stamp=0,serial=0,worker,forced=false
const synth=window.speechSynthesis
const status=$('#voiceInfo'),test=$('#tryVoice'),local=$('#localVoice')
try{forced=localStorage.dryftemLocal==='yes'}catch{}
local.checked=forced
const polish=()=>synth?.getVoices().filter(v=>/^pl([-_]|$)/i.test(v.lang))||[]
polish()
function volume(){track.volume=talk?.045:.36}
function playRadio(){
 radio.setAttribute('aria-pressed',String(music))
 if(!music||!playing){track.pause();return}
 if(!current)choose()
 volume()
 track.play().catch(e=>{
  if(e.name==='NotAllowedError'){music=false;playRadio()}
 })
}
function choose(){
 current=song()
 track.src=current[0]+'.mp3'
 radio.title='♫ '+current[1]+' · M – radio · N – następny utwór'
 $('#titleSong').textContent=current[1]
}
track.onplaying=()=>{failures=0}
track.onended=()=>{choose();playRadio()}
track.onerror=()=>{
 if(!playing||!music)return
 if(++failures>=songs.length){music=false;current=null;playRadio();return}
 choose();playRadio()
}
radio.onclick=()=>{music=!music;save('dryftemRadio',music);playRadio()}
$('#nextSong').onclick=()=>{choose();music=true;save('dryftemRadio',true);playRadio()}
function stopVoice(){
 const old=talk
 talk=null;caption.hidden=true;volume()
 if(!old)return
 clearTimeout(old.startTimer);clearTimeout(old.limit)
 if(old.native)synth?.cancel()
 if(old.player)try{old.player.stop()}catch{}
}
function ensureWorker(){
 if(worker)return worker
 const w=new Worker('./speech-worker.js')
 worker=w
 w.onerror=()=>{
  w.terminate();worker=null
  if(talk?.local)failed(talk)
 }
 w.onmessage=async({data:{id,wav}})=>{
  const job=talk
  if(!job||id!==job.id)return
  try{
   const buffer=await ac.decodeAudioData(wav)
   if(talk!==job)return
   const player=ac.createBufferSource(),amp=ac.createGain()
   player.buffer=buffer
   // Vary the attack and final stressed syllable for each exclamation.
   const rate=job.rate,now=ac.currentTime,len=buffer.duration/rate
   player.playbackRate.setValueAtTime(rate*.96,now)
   player.playbackRate.linearRampToValueAtTime(rate*1.08,now+len*.24)
   player.playbackRate.linearRampToValueAtTime(rate*.98,now+len*.65)
   player.playbackRate.linearRampToValueAtTime(rate*(job.index===6?1.12:.9),now+len)
   amp.gain.setValueAtTime(1.13,now)
   amp.gain.linearRampToValueAtTime(.93,now+len*.32)
   amp.gain.linearRampToValueAtTime(1.16,now+len*.8)
   const comp=ac.createDynamicsCompressor()
   comp.threshold.value=-16;comp.ratio.value=5;comp.attack.value=.004
   player.connect(amp).connect(comp).connect(ac.destination)
   job.player=player
   player.onended=()=>finish(job)
   player.start()
   status.textContent='Głos wbudowany · polski'
  }catch{failed(job)}
 }
 return w
}
function failed(job){
 if(talk!==job)return
 status.textContent='Nie udało się odtworzyć głosu. Sprawdź dźwięk urządzenia.'
 job.limit=setTimeout(()=>finish(job),3500)
}
function finish(job){
 if(talk!==job)return
 job.native=false;job.player=null
 stopVoice()
}
function fallback(job){
 if(talk!==job||job.local)return
 job.local=true
 clearTimeout(job.startTimer)
 if(job.native){job.native=false;synth.cancel()}
 try{
  if(!ac)startFX()
  if(!ac)throw Error()
  status.textContent='Przygotowuję głos…'
  ensureWorker().postMessage({id:job.id,words:job.text})
 }catch{failed(job)}
}
function shout(preview=false){
 stopVoice()
 const words=preview?lines[0]:line(),index=lines.indexOf(words)
 const rate=[1.12,1.08,1.15,1.02,1.1,1.12,1.17,1.04,1.06][index]
 const job=talk={id:++serial,index,rate,text:words.replace('ASPAL','Aspal'),preview}
 if(!preview){caption.textContent=words;caption.hidden=false}
 volume()
 job.limit=setTimeout(()=>{if(job===talk)stopVoice()},12000)
 const voices=polish()
 if(forced||!voices.length||!window.SpeechSynthesisUtterance||synth.speaking||synth.pending)return fallback(job)
 try{
  const u=new window.SpeechSynthesisUtterance(job.text)
  u.lang='pl-PL';u.rate=rate;u.pitch=[1.22,1.1,1.18,1.26,1.12,1.14,1.29,1.3,1.16][index];u.volume=1
  u.voice=voices.find(v=>v.localService)||voices[0]
  job.native=true;job.utterance=u
  u.onstart=()=>{if(job===talk&&job.native){clearTimeout(job.startTimer);status.textContent='Głos systemowy · '+u.voice.name}}
  u.onend=()=>{if(job.native)finish(job)}
  u.onerror=()=>fallback(job)
  job.startTimer=setTimeout(()=>fallback(job),1500)
  synth.speak(u)
 }catch{fallback(job)}
}
test.onclick=()=>{startFX();shout(true)}
local.onchange=()=>{
 stopVoice();forced=local.checked
 try{localStorage.dryftemLocal=forced?'yes':'no'}catch{}
 status.textContent=forced?'Głos wbudowany':'Automatyczny wybór polskiego głosu'
}
$('#settings').addEventListener('close',()=>{if(talk?.preview)stopVoice()})
$('#voiceOn').checked=voice
$('#voiceOn').onchange=e=>{voice=e.target.checked;save('dryftemVoice',voice);if(!voice)stopVoice()}
let ac,master,motor,skid,filter,source
const ramp=(param,value,time=.055)=>param.setTargetAtTime(value,ac.currentTime,time)
function startFX(){
 const Context=window.AudioContext||window.webkitAudioContext
 if(!Context)return
 if(!ac){
  ac=new Context()
  master=ac.createGain();master.gain.value=0;master.connect(ac.destination)
  motor=ac.createGain();motor.gain.value=0;motor.connect(master)
  filter=ac.createBiquadFilter();filter.type='lowpass';filter.Q.value=.75;filter.connect(motor)
  // Half-order rumble and the third-order firing pulses of a straight six.
  source=ac.createOscillator()
  const harmonics=[0,.06,.22,.07,.11,.08,1,.04,.12,.02,.08,.04,.54,0,.03,0,0,0,.28,0,0,0,0,0,.14]
  source.setPeriodicWave(ac.createPeriodicWave(new Float32Array(harmonics.length),new Float32Array(harmonics)))
  source.connect(filter);source.start()
  skid=ac.createGain();skid.gain.value=0;skid.connect(master)
  fetch('./tires.mp3').then(r=>r.arrayBuffer()).then(b=>ac.decodeAudioData(b)).then(buffer=>{
   const player=ac.createBufferSource();player.buffer=buffer;player.loop=true
   player.connect(skid);player.start();skid.player=player
  }).catch(()=>{})
 }
 if(ac.state!=='running')ac.resume().catch(()=>{})
}
function syncFX(){
 effects.setAttribute('aria-pressed',String(fx))
 if(playing&&(fx||voice))startFX()
 if(master)ramp(master.gain,playing&&fx?1:0,.012)
}
effects.onclick=()=>{fx=!fx;save('dryftemFX',fx);syncFX()}
export function soundState(mode){
 const now=performance.now()
 if(playing)elapsed+=now-stamp
 stamp=now
 playing=mode===1
 if(playing&&voice&&(forced||!polish().length))try{ensureWorker()}catch{}
 if(!playing)stopVoice()
 if(!mode){current=null;elapsed=0;$('#titleSong').textContent='Losowo'}
 playRadio();syncFX()
}
export function soundFrame(c,dt,dry){
 const moving=c.speed>1
 const slide=moving&&!c.reverse&&(c.drifting||c.circle>.48)
 // Count active game time, even at idle. Neither the throttle nor a slide resets it.
 const now=performance.now()
 if(playing&&voice)elapsed+=now-stamp
 stamp=now
 if(elapsed>=30000){
  elapsed%=30000
  if(voice&&playing)shout()
 }
 if(!ac||!fx)return
 const load=c.reverse?.4:c.gas
 const gear=Math.min(4,Math.floor(c.speed/9))
 const rpm=Math.min(7200,850+(c.speed-gear*9)*460+gear*490+load*760+c.spin*2100)
 ramp(source.frequency,rpm/120,.085)
 ramp(filter.frequency,460+rpm*.19+load*750)
 ramp(motor.gain,(.105+.125*load+.045*c.speed/48)*(talk?.19:1))
 const strength=slide?Math.min(1,.27+Math.abs(c.slip)*.78+c.spin*.17):0
 ramp(skid.gain,strength*(dry?.62:.16)*(talk?.16:1),slide?.04:.105)
 if(skid.player)ramp(skid.player.playbackRate,.88+strength*.14+c.speed*.004+.022*Math.sin(ac.currentTime*12))
}
