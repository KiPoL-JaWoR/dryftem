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
let current,failures=0,talk=null,elapsed=0,stamp=0
const status=$('#voiceInfo'),test=$('#tryVoice')
// Start and duration in seconds within a single preloaded recording.
const cues=[[0.27,2.07],[3.22,2.97],[7.07,2.42],[10.37,1.82],[13.17,3.82],[17.87,3.77],[22.67,3.32],[26.87,1.87],[29.72,5.32]]
let recording,previewIndex=0
function loadDriver(){
 if(!recording){
  recording=fetch('./driver.mp3').then(r=>{
   if(!r.ok)throw Error('driver.mp3')
   return r.arrayBuffer()
  }).then(data=>ac.decodeAudioData(data)).catch(()=>{
   recording=null
   status.textContent='Błąd pobierania nagrań. Spróbuj ponownie.'
   return null
  })
 }
 return recording
}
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
 if(old){
  clearTimeout(old.timeout)
  if(old.player){old.player.onended=null;old.player.stop()}
 }
}
async function shout(preview=false){
 stopVoice()
 const index=preview?previewIndex++%lines.length:lines.indexOf(line())
 const job=talk={preview}
 job.timeout=setTimeout(()=>{if(job===talk)stopVoice()},10000)
 if(preview)status.textContent='Wczytywanie…'
 const buffer=ac&&await loadDriver()
 if(job!==talk)return
 if(!buffer||ac.state!=='running'){
  if(!ac||buffer)status.textContent='Dźwięk niedostępny. Sprawdź ustawienia przeglądarki.'
  if(!preview){caption.textContent=lines[index];caption.hidden=false}
  clearTimeout(job.timeout)
  job.timeout=setTimeout(()=>{if(talk===job)stopVoice()},3500)
  return
 }
 const player=job.player=ac.createBufferSource()
 player.buffer=buffer
 player.connect(ac.destination)
 player.onended=()=>{
  if(talk!==job)return
  job.player=null
  stopVoice()
 }
 volume()
 const [offset,length]=cues[index]
 player.start(0,offset,length)
 if(preview)status.textContent=(index+1)+' / 9 · '+lines[index]
 else{caption.textContent=lines[index];caption.hidden=false}
}
test.onclick=async()=>{startFX();if(ac&&ac.state!=='running')await ac.resume().catch(()=>{});if($('#settings').open)shout(true)}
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
 if(playing&&voice)elapsed+=now-stamp
 stamp=now
 playing=mode===1

 if(!playing)stopVoice()
 if(!mode){current=null;elapsed=0;$('#titleSong').textContent='Losowo'}
 playRadio();syncFX()
 if(playing&&voice&&ac)loadDriver()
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
