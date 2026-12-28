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
let eligible=true,current,failures=0,talk=null,elapsed=0,sliding=false,captionTime=0
const synth=window.speechSynthesis
synth?.getVoices()
function volume(){track.volume=talk?.12:.36}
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
 talk=null;caption.hidden=true;captionTime=0;volume()
 if(old)synth?.cancel()
}
function shout(){
 const words=line()
 caption.textContent=words;caption.hidden=false
 captionTime=Math.max(2.4,words.length*.082)
 elapsed=0;eligible=false
 if(!synth||!window.SpeechSynthesisUtterance||synth.speaking||synth.pending)return
 const voices=synth.getVoices()
 const polish=voices.filter(v=>/^pl([-_]|$)/i.test(v.lang))
 if(voices.length&&!polish.length)return
 const u=new window.SpeechSynthesisUtterance(words.replace('ASPAL','Aspal'))
 u.lang='pl-PL';u.rate=1.09;u.pitch=1.08;u.volume=1
 if(polish.length)u.voice=polish.find(v=>v.localService)||polish[0]
 talk=u;volume()
 u.onend=u.onerror=()=>{if(talk===u){talk=null;volume()}}
 try{synth.speak(u)}catch{u.onerror()}
}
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
 if(playing&&fx)startFX()
 if(master)ramp(master.gain,playing&&fx?1:0,.012)
}
effects.onclick=()=>{fx=!fx;save('dryftemFX',fx);syncFX()}
export function soundState(mode){
 playing=mode===1
 if(!playing)stopVoice()
 if(!mode){current=null;eligible=true;elapsed=0;sliding=false;$('#titleSong').textContent='Losowo'}
 playRadio();syncFX()
}
export function soundFrame(c,dt,dry){
 const moving=c.speed>1
 const slide=moving&&!c.reverse&&(c.drifting||c.circle>.48)
 if(!caption.hidden)captionTime-=dt
 if(voice&&moving&&!talk)elapsed+=dt
 if(elapsed>=10)eligible=true
 if(talk&&captionTime< -4)stopVoice()
 if(captionTime<=0&&!talk)caption.hidden=true
 if(voice&&moving&&!talk&&caption.hidden&&((slide&&!sliding&&eligible)||(elapsed>=30)))shout()
 sliding=slide
 if(!ac||!fx)return
 const load=c.reverse?.4:c.gas
 const gear=Math.min(4,Math.floor(c.speed/9))
 const rpm=Math.min(7200,850+(c.speed-gear*9)*460+gear*490+load*760+c.spin*2100)
 ramp(source.frequency,rpm/120,.085)
 ramp(filter.frequency,460+rpm*.19+load*750)
 ramp(motor.gain,(.105+.125*load+.045*c.speed/48)*(talk?.48:1))
 const strength=slide?Math.min(1,.27+Math.abs(c.slip)*.78+c.spin*.17):0
 ramp(skid.gain,strength*(dry?.62:.16)*(talk?.45:1),slide?.04:.105)
 if(skid.player)ramp(skid.player.playbackRate,.88+strength*.14+c.speed*.004+.022*Math.sin(ac.currentTime*12))
}
