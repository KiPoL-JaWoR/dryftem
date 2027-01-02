import {loading} from './src/ui/Loading.js'
import {Voice} from './src/cartoon/Motion.js'
import {EngineVoice,TurboVoice,soundKey,isTurbo,prepare} from './src/audio/EngineSound.js'
import {BreakdownSound} from './src/audio/BreakdownSound.js'
import {SEIZE} from './src/physics/Breakdown.js'
import {exhaustOf} from './src/audio/Exhausts.js'
import {revs,makeCut,makePops} from './exhaust.js?v=exh1'
import {ReplayAudio} from './replayAudio.js?v=6e95a03ea2'
export const replayAudio=new ReplayAudio()
let cut,firePop
let driveMix
import {ThunderTalk} from './src/audio/ThunderVoice.js'
import {ThunderSound} from './src/audio/ThunderSound.js'
import {makeDeck} from './deck.js?v=burza1'
const $=s=>document.querySelector(s)
const effects=$('#sound')
const songs=[['sudety','Sudety'],['noc','Nocna zmiana'],['beton','Beton'],['zakret','Ostatni zakręt']]
const lines=['Lecę bokiem, mordy!','Całe życie bokiem, ziomeczki!','Tylko tor ASPAL, mordy!','Ale urwał!','Ziomek! Przemo! Teraz twoja kolej!','Ziomek, odpuść! Bo się porzygam!','Ale jazda!','Panie Wójcie! No co Pan! Niech Pan nie zamyka toru!']
lines.push(...["Mamo, patrz! Bez kierownicy!", "Kto mi wyłączył kontrolę trakcji?! A, to ja!", "Przemo! Dzwoń po lawetę!", "Opony były prawie nowe!", "Nie po to kupiłem BMW, żeby jeździć prosto!", "Maciek, trzymaj kebaba!", "Panie władzo, mnie po prostu zarzuciło!", "To nie wyciek oleju! To BMW znaczy teren!"])
const copLines=["Zaraz cię złapię, łobuzie!", "Kierowco BMW! Proszę przestać jechać bokiem!", "Centrala! On znowu robi bączki!", "Panie kierowco, to nie jest Fast and Furious!", "Zatrzymaj się, bo mi się paliwo kończy!", "Centrala! Potrzebuję wsparcia! Ten Compact ma chyba turbo!", "Ty bandyto! Dopiero co tu asfalt położyli!", "Panie wójcie! Mamy go! A nie... uciekł!"], copCues=[[0.17, 2.55], [3.27, 4.35], [8.07, 3.55], [12.17, 4.45], [17.17, 3.95], [21.77, 5.65], [28.07, 4.65], [33.37, 4.95]], copLine=shuffle(copLines)
const proLines=["Skrzatu jestem! Okna wstawiam prosto, beemkę bokiem!", "Kurwa, trzymaj szybę! Jeszcze nie zapianowałem!", "Kto mi tu, do cholery, poziomicę do kierownicy przykręcił?!", "Ale mnie wyniosło! Daj dwa kliny pod lewe koło!", "Piwo po robocie, mordy! Najpierw odstawiam furę!", "Miało być jedno okno uchylne, a ja cały zakręt otworzyłem!", "Ja pierdzielę! Kto mi uszczelkę z okna na felgę założył?!", "Szef pyta, czy robię nadgodziny. Robię, kurwa, nadsterowność!"],proCues=[[0.14, 4.4], [5.24, 4.4], [10.34, 4.4], [15.34, 4.5], [20.54, 4.5], [25.74, 5], [31.44, 4.8], [36.74, 5.1]]
import {cues as storyCues} from './fabula/cues.js'
const pilot=$('#pilot')
function storyWon(){try{return JSON.parse(localStorage.dryftem_aspal_story_1||'{}').done===9}catch{return false}}
window.addEventListener('aspalWon',()=>{if(adultMode)chooseEdition(true)})
const macLines=["Kurwa, kto mi wrzucił parking w środku zakrętu?!", "Ziomeczku, puść tę gałkę! To automat, do cholery!", "Panie, ta skrzynia szarpie? To pan się trzymaj!"]
const newLines={wojt:["Na paliwo brakło, ale z górki gmina jedzie bokiem!", "Lis ma pierwszeństwo, a kuna ma mój kabel od gazu!", "Uchwała przeszła! Trzy bączki na każdą wieś!"],"maniek":["Maniek za kółkiem! Szerszeń Mańka! Mały, czerwony, a jak żądli!","Skrzatu, pamiętasz ten sedan? Klocki założyłem na odwrót!","Sprzedałem Skrzatowi beemkę. Dzwoni, że ręcznego nie ma!","Mówię mu, Skrzatu, spróbuj na wstecznym! Klocki są odwrotnie!","Ręczny był! Przecież sam widziałem dźwignię!","Skrzatu chciał zwrotu kasy. Odwróciłem banknoty i oddałem!","Na fakturze napisałem, montaż klocków. O kierunku ani słowa!","Trzysta dwadzieścia koni! I ani jeden nie umie parkować!","Kurwa, Skrzatu! Miałeś kupić sedana, a nie go sprawdzać!","Jak ja to, kurwa, złożyłem? Został mi jeszcze jeden klocek!"],"japczan":["Japczan za kierownicą! Dziś na trzeźwo. Odlot gwarantowany!","Moje ufo ma gałkę na kierownicy. Jedną ręką robimy orbitę!","W banku pytali o wkład własny. Pokazałem dwie łyse opony!","Zdolność kredytowa? Żadna. Zdolność do driftu? Proszę patrzeć!","Panie, rata jest stała! Tylko tył mi trochę pływa!","Skrzatu, zatwierdziłem ci kredyt! Pod zastaw ręcznego. O, cholera!","Ja pierdolę! To miał być przelew, a wyszedł przewrót!","Ziomek, debet na koncie, dym na torze. Kurwa, bilans się zgadza!"]}
const recordings={}
function loadPilot(id){
 return recordings[id]??=clip(id).then(data=>{if(!data)delete recordings[id];return data})
}
let maciek,skrzatu,officerIndex=0
try{if(['maciek','skrzatu','maniek','japczan','wojt'].includes(localStorage.beta_dryftemPilot))pilot.value=localStorage.beta_dryftemPilot}catch{}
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
let fm
function pref(k){try{return localStorage['beta_'+k]!=='off'}catch{return true}}
function save(k,on){try{localStorage['beta_'+k]=on?'on':'off'}catch{}}
let playing=false,fx=pref('dryftemFX'),voice=pref('dryftemVoice')
let talk=null,elapsed=0,stamp=0
const status=$('#voiceInfo'),test=$('#tryVoice')
// Start and duration in seconds within a single preloaded recording.
const cues=[[.27,2.07],[3.22,2.97],[7.07,2.42],[10.37,1.82],[13.17,3.82],[17.67,3.32],[21.87,1.87],[24.72,5.32]]
cues.push(...[[0.17, 2.55], [3.37, 4.45], [8.57, 2.75], [12.07, 2.65], [15.37, 4.45], [20.57, 2.75], [24.17, 3.85], [28.77, 4.55]])
let extra,police,previewIndex=0,recording,alarm,alarmGain,nextCall=3
function clip(name){
 return fetch('../beta/'+name+'.mp3'+(name==='maciek'?'?v=clean1':'')).then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()}).then(b=>ac.decodeAudioData(b)).catch(()=>null)
}
function loadDriver(){
 if(!recording){
  recording=fetch('../beta/driver.mp3?v=clean1').then(r=>{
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
// Judge calls use a separate bus so ducking the race mix never mutes the judge.
let juryBuffer,jurySource,juryPreview=false,juryToken=0,juryNext=0,cbActive=false,podiumActive=false
const jurySwitch=$('#juryOn'),juryLevel=$('#juryLevel'),juryDemo=$('#juryDemo')
jurySwitch.checked=pref('juryVoice')
try{juryLevel.value=localStorage.beta_juryLevel||90}catch{}
const juryVolume=()=>Number(juryLevel.value)/100
let juryGain,previewIndexJ=0
function mixSpeech(){
 if(driveMix)ramp(driveMix.gain,cbActive||podiumActive ? .24 : jurySource ? .30 : 1,.06)
 if(juryGain)ramp(juryGain.gain,cbActive?0:juryVolume(),.035)
}
function endJudge(){
 juryToken++
 if(jurySource){jurySource.onended=null;jurySource.stop();jurySource.disconnect();jurySource=null}
 juryPreview=false
 mixSpeech()
}
function preloadJury(){
 if(!ac)return
 return juryBuffer??=fetch('../beta/jury.mp3?v=1').then(r=>{
  if(!r.ok)throw Error('jury')
  return r.arrayBuffer()
 }).then(b=>ac.decodeAudioData(b)).catch(()=>{juryBuffer=null;return null})
}
export function judgeCall(index,force=false,preview=false){
 if(!ac||!jurySwitch.checked||!juryVolume()||cbActive||podiumActive||document.hidden)return
 if(!force&&(performance.now()<juryNext||talk||jurySource))return
 if(force){endJudge();stopVoice()}
 juryNext=performance.now()+1200
 speakJudge(index,preview,++juryToken)
 return true
}
async function speakJudge(index,preview,token){
 const buffer=await preloadJury()
 if(token!==juryToken||!jurySwitch.checked||cbActive||podiumActive||document.hidden||talk)return
 if(!buffer||ac.state!=='running'){
  if(preview)juryDemo.textContent='Sprawdź dźwięk'
  return
 }
 juryGain??=ac.createGain()
 if(!juryGain.linked){juryGain.connect(ac.destination);juryGain.linked=true}
 const player=ac.createBufferSource()
 player.buffer=buffer;player.connect(juryGain)
 jurySource=player;juryPreview=preview
 juryNext=performance.now()+7000
 player.onended=()=>{
  player.disconnect()
  if(jurySource===player){jurySource=null;juryPreview=false;mixSpeech()}
 }
 mixSpeech()
 player.start(0,index*4,3.98)
}
jurySwitch.onchange=()=>{
 save('juryVoice',jurySwitch.checked)
 if(!jurySwitch.checked)endJudge()
}
juryLevel.oninput=()=>{
 try{localStorage.beta_juryLevel=juryLevel.value}catch{}
 mixSpeech()
}
juryDemo.onclick=()=>{
 startFX()
 jurySwitch.checked=true;jurySwitch.onchange()
 if(!juryVolume()){juryLevel.value=90;juryLevel.oninput()}
 const seat=previewIndexJ++%3
 juryDemo.textContent=['Linia ▶','Kąt ▶','Styl ▶'][seat]
 judgeCall([1,8,16][seat],true,true)
}
$('#settings').addEventListener('close',()=>{if(juryPreview)endJudge();else juryToken++})

// A remark in the storm only dips the radio, by about 7 dB.
function volume(){fm?.speech(!!talk,talk?.soft?.44:undefined)}
function stopVoice(){
 const old=talk
 talk=null;volume()
 if(old?.thunder)$('#driverSays').hidden=true
 if(old){
  clearTimeout(old.timeout)
  if(old.player){old.player.onended=null;old.player.stop()}
 }
}
async function shout(preview=false,cop=false){
 if(preview)endJudge()
 else if(jurySource||talk?.rodent)return
 stopVoice()
 const status=$('#setup').open?$('#line'):$('#voiceInfo')
 const mac=!cop&&pilot.value==='maciek'
 const pro=!cop&&pilot.value==='skrzatu'
 const id=cop?'police':pilot.value,pool=pools[id]
 const n=preview?(cop?officerIndex++:previewIndex++)%pool.ids.length:0
 const index=preview?pool.ids[n]:pool.pick()
 const job=talk={preview}
 job.timeout=setTimeout(()=>{if(job===talk)stopVoice()},10000)
 if(preview)status.textContent='Wczytywanie…'
 const bonus=id==='wojt'&&index>=3?storyCues[90+index]:null
 const buffer=ac&&await (bonus?loadPilot('../fabula/W'):newLines[id]?loadPilot(id):cop?(police??=clip('patrol')):mac?(maciek??=clip('maciek')):pro?(skrzatu??=clip('skrzatu')):index>=8?(extra??=clip('extra')):loadDriver())
 if(!buffer&&!newLines[id]){if(cop)police=null;else if(mac)maciek=null;else if(pro)skrzatu=null;else if(index>=8)extra=null}
 if(job!==talk)return
 if(!buffer||ac.state!=='running'){
  status.textContent='Dźwięk niedostępny. Sprawdź ustawienia przeglądarki.'
  clearTimeout(job.timeout)
  job.timeout=setTimeout(()=>{if(talk===job)stopVoice()},3500)
  return
 }
 const player=job.player=ac.createBufferSource()
 player.buffer=buffer
 player.connect(preview?ac.destination:driveMix)
 player.onended=()=>{
  if(talk!==job)return
  job.player=null
  stopVoice()
 }
 volume()
 const [offset,length]=bonus?bonus.slice(1):newLines[id]?[index*6+.12,5.6]:mac?[5*index+.15,4.76]:(cop?copCues:pro?proCues:cues)[index]
 player.start(0,offset,length)
 if(preview)status.textContent=(n+1)+' / '+pool.ids.length
}
function pilotLabel(){
 for(const b of document.querySelectorAll('[data-pilot]'))b.setAttribute('aria-pressed',String(b.dataset.pilot===pilot.value))
 const name=pilot.selectedOptions[0].textContent.split(' · ')[0]
 const count=pools[pilot.value].ids.length
 const bio={wojt:'Wójt. Budżet na opony uchwalony.',maniek:'Szerszeń i historia klocków.',japczan:'Bankowiec. Za kółkiem zawsze trzeźwy.',maciek:'Właściciel Zuzmatu. Naprawia automaty.',skrzatu:'Montażysta okien.',original:'Kierowca E36.'}
 const label=count+(count===1?' kwestia':count===2||count===3?' kwestie':' kwestii')
 $('#line').textContent=bio[pilot.value]+' '+label+'.'+(adultMode&&pilot.value!=='original'?' Bez cenzury.':'')
 status.textContent=name+' · '+label+' · co 30 s'
}
const edition=$('#edition'),change=$('#changeEdition')
let adultMode=false,pools={}
function chooseEdition(adult){
 stopVoice()
 adultMode=adult;previewIndex=officerIndex=0
 function pool(list,allowed){
  const ids=adult||!allowed?list.map((_,i)=>i):allowed
  return {ids,pick:shuffle(ids)}
 }
 pools={wojt:pool(adult&&storyWon()?[...newLines.wojt,93,94,95]:newLines.wojt),maniek:pool(newLines.maniek,[0,1,2,3,4,5,6,7]),japczan:pool(newLines.japczan,[0,1,2,3,4]),original:pool(lines),
  skrzatu:pool(proLines,[0,3,5]),maciek:pool(macLines,[2]),police:pool(copLines)}
 $('#rescue').hidden=$('#hang').hidden=!adult
 change.textContent=(adult?'18+ · Bez cenzury':'Poniżej 18 lat · Z cenzurą')+'   /   Zmień'
 for(const b of document.querySelectorAll('[data-pilot]')){
  const id=b.dataset.pilot
  const n=pools[id].ids.length
  const name={wojt:'Wójt',maniek:'Maniek',japczan:'Japczan',original:'Ziomek',maciek:'Maciek',skrzatu:'Skrzatu'}[id]
  const tag=adult&&id!=='original'?' · 18+':''
  pilot.querySelector('option[value="'+id+'"]').textContent=name+tag
  b.querySelector('small').textContent=n+(n===1?' kwestia':n===2||n===3?' kwestie':' kwestii')+tag
 }
 pilotLabel()
 edition.close()
}
edition.addEventListener('cancel',e=>e.preventDefault())
$('#junior').onclick=()=>chooseEdition(false)
$('#adult').onclick=()=>chooseEdition(true)
change.onclick=()=>{stopVoice();edition.showModal()}
chooseEdition(false)
loading.ready.then(()=>edition.showModal())
pilot.onchange=()=>{previewIndex=0;pilotLabel();try{localStorage.beta_dryftemPilot=pilot.value}catch{}}
for(const b of document.querySelectorAll('[data-pilot]'))b.onclick=()=>{
 stopVoice();pilot.value=b.dataset.pilot;pilot.onchange()
}
$('#listen').onclick=()=>{startFX();shout(true)}
$('#setup').onclose=()=>{if(talk?.preview)stopVoice();pilotLabel()}
$('#tryCop').onclick=()=>{startFX();shout(true,true)}
test.onclick=async()=>{startFX();if(ac&&ac.state!=='running')await ac.resume().catch(()=>{});if($('#settings').open)shout(true)}
$('#settings').addEventListener('close',()=>{if(talk?.preview)stopVoice()})
$('#voiceOn').checked=voice
$('#voiceOn').onchange=e=>{voice=e.target.checked;save('dryftemVoice',voice);if(!voice)stopVoice()}
let engineVoice,turboVoice,carId=0
// The car decides how its engine sounds. Rendering starts while still in the menu.
export function soundCar(id,setup){carId=id;prepare(soundKey(id,setup))}
let broken,ac,master,motor,skid,gravel,gravelTone,stones
const ramp=(param,value,time=.055)=>param.setTargetAtTime(value,ac.currentTime,time)
function startFX(){
 const Context=window.AudioContext||window.webkitAudioContext
 if(!Context)return
 if(!ac){
  ac=new Context()
  driveMix=ac.createGain();driveMix.connect(ac.destination)
  master=ac.createGain();master.gain.value=0;master.connect(driveMix)
  replayAudio.attach(ac,driveMix)
  alarm=ac.createOscillator();alarm.type='triangle';alarmGain=ac.createGain();alarmGain.gain.value=0
  alarm.connect(alarmGain).connect(master);alarm.start()
  motor=ac.createGain();motor.gain.value=0;firePop=makePops(ac)
  engineVoice=new EngineVoice(ac,motor);turboVoice=new TurboVoice(ac,motor)
  cut=makeCut(ac,engineVoice.detune,master);motor.connect(cut.gate)
  broken=new BreakdownSound(ac,master)
  // Filtered wheel rumble with separate short, irregular impacts in the same loop.
  const bed=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),data=bed.getChannelData(0)
  let thud=0,roll=0
  for(let i=0;i<data.length;i++){
   const n=Math.random()*2-1
   roll=.92*roll+.08*n
   thud=Math.random()<.003?.85:thud*.968
   data[i]=roll*1.05+n*(.094+thud)
  }
  stones=ac.createBufferSource();stones.buffer=bed;stones.loop=true
  gravelTone=ac.createBiquadFilter();gravelTone.type='lowpass'
  gravel=ac.createGain();gravel.gain.value=0
  stones.connect(gravelTone).connect(gravel).connect(master);stones.start()
  skid=ac.createGain();skid.gain.value=0;skid.connect(master)
  fetch('../beta/tires.mp3').then(r=>r.arrayBuffer()).then(b=>ac.decodeAudioData(b)).then(buffer=>{
   const player=ac.createBufferSource();player.buffer=buffer;player.loop=true
   player.connect(skid);player.start();skid.player=player
  }).catch(()=>{})
 }
 if(ac.state!=='running')ac.resume().catch(()=>{})
}
function syncFX(){
 if(!playing||!fx){cut?.set(false);turboVoice?.quiet();rival?.cut.set(false)}
 effects.setAttribute('aria-pressed',String(fx))
 if(playing&&(fx||voice||jurySwitch.checked))startFX()
 if(master)ramp(master.gain,playing&&fx?1:0,.012)
}
effects.onclick=()=>{fx=!fx;save('dryftemFX',fx);syncFX()}
const tyreDrivers={original:9,maciek:6,maniek:4,japczan:5,wojt:3,skrzatu:7}
const tyreClips={},tyreLines={}
function tyreClip(id){return tyreClips[id]??=clip('gumy'+id)}
// The driver reports on the radio. Spoken by the voice of the device, which has
// to be woken by a tap first: see wakeVoice.
export function wakeVoice(){
 try{if(voice){const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u)}}catch{}
}
export function report(line){
 if(!voice||!playing)return false
 try{
  const polish=speechSynthesis.getVoices().find(v=>/^pl/i.test(v.lang))
  if(!polish)return false
  stopVoice()
  const job=talk={preview:false},u=new SpeechSynthesisUtterance(line)
  u.lang='pl-PL';u.voice=polish;u.rate=1.12;u.pitch={maniek:.8,maciek:.9,japczan:1.1,skrzatu:1.15,wojt:.75}[pilot.value]||.87
  const done=()=>{if(talk===job)stopVoice()}
  u.onend=u.onerror=done;job.timeout=setTimeout(done,6000)
  speechSynthesis.cancel();speechSynthesis.speak(u)
  return true
 }catch{stopVoice();return false}
}
// A heavy slap and the clatter of the bead jumping over the rim.
export function tyreOff(){
 if(!playing||!fx||!ac)return
 const now=ac.currentTime,o=ac.createOscillator(),g=ac.createGain()
 o.frequency.setValueAtTime(140,now);o.frequency.exponentialRampToValueAtTime(34,now+.2)
 g.gain.setValueAtTime(.55,now);g.gain.exponentialRampToValueAtTime(.001,now+.34)
 o.connect(g).connect(master);o.start(now);o.stop(now+.36)
 broken?.burst(now)
}
export async function tyreHit(speed){
 if(!playing||!ac)return
 if(fx){
  const src=ac.createOscillator(),gain=ac.createGain(),now=ac.currentTime
  src.frequency.setValueAtTime(165,now);src.frequency.exponentialRampToValueAtTime(39,now+.16)
  gain.gain.setValueAtTime(Math.min(.42,speed*.025),now);gain.gain.exponentialRampToValueAtTime(.001,now+.28)
  src.connect(gain);gain.connect(master);src.start();src.stop(now+.3)
 }
 if(!voice||talk||speed<2)return
 const id=tyreDrivers[pilot.value]||9
 const choices=adultMode?[0,1,2]:id===9||id===7?[1,2]:id===6?[0,2]:[0,1,2]
 const job=talk={preview:false}
 const buffer=await tyreClip(id)
 if(talk!==job)return
 if(!buffer||!playing||!voice){if(!buffer)delete tyreClips[id];stopVoice();return}
 const idx=tyreLines[id]||0
 const player=job.player=ac.createBufferSource()
 player.buffer=buffer;player.connect(driveMix)
 player.onended=()=>{if(talk===job){job.player=null;stopVoice()}}
 volume();player.start(0,5*choices[idx%choices.length],4.99)
 tyreLines[id]=idx+1
}
export function soundState(mode){
 const now=performance.now()
 if(playing&&voice)elapsed+=now-stamp
 stamp=now
 playing=mode===1
 if(airGain)airGain.gain.setTargetAtTime(0,ac.currentTime,.015)
 if(!playing){clearTimeout(remark);remark=0;heaven?.hush()}

 if(!playing){
  stopVoice()
  if(gravel){ramp(gravel.gain,0,.01);ramp(skid.gain,0,.01)}
 }
 if(alarmGain)alarmGain.gain.value=0
 if(!mode){nextCall=3;elapsed=0}
 fm.state(mode);syncFX()
 if(!playing){endJudge();juryNext=0}
 else if(jurySwitch.checked)preloadJury()
 if(playing&&voice&&ac&&$('#race').value==='tyres'){tyreClip(tyreDrivers[pilot.value]||9);return}
 if(playing&&voice&&ac){if(newLines[pilot.value])loadPilot(pilot.value);else if(pilot.value==='maciek')maciek??=clip('maciek');else if(pilot.value==='skrzatu')skrzatu??=clip('skrzatu');else{loadDriver();extra??=clip('extra')}if(['police','night'].includes($('#race').value))police??=clip('patrol')}
}
function breakdownSound(c,fail,seize,rpm,load){
 if(c.lockUp){
  c.lockUp=false
  const [o,g,now]=broken.stop()
  o.connect(g).connect(master);o.start(now);o.stop(now+.5)
 }
 let rims=0,flat=0
 if(fail?.torn)for(let i=0;i<4;i++)if(fail.torn>>i&1){
  const pace=Math.min(1,Math.max(c.speed/13,i%2?Math.min(1,(c.spin||0)*(c.gas||0)):0))
  const bare=fail.bare>>i&1
  rims+=pace*bare*(c.sandMask?.25:1);flat+=!bare&&c.speed>.6?Math.min(1,.5+c.speed/15):0
 }
 broken.update({seize,rpm,load,rims:Math.min(1.3,rims),flat:Math.min(1,flat),v:Math.max(c.speed,8*(c.spin||0)*(c.gas||0)),duck:talk?.35:1})
}
export function soundFrame(c,dt,dry,pursuit,siren){
 if(pursuit&&pursuit.time>=nextCall&&!talk&&voice&&elapsed<23500){
  nextCall=pursuit.time+10+Math.random()*4;shout(false,true)
 }
 if(alarmGain){
  // A chasing patrol first, then the siren a player has switched on.
  const gap=pursuit?.gap??siren?.gap??999
  const loud=(pursuit||siren)&&$('#sirenOn').checked?siren&&!pursuit&&siren.own?.06:gap>140?0:Math.min(.13,1.8/(gap+6)):0
  ramp(alarmGain.gain,loud*(talk?.18:1))
  ramp(alarm.frequency,845+285*Math.sin((pursuit?.time||performance.now()/1000)*(pursuit&&gap<15?11:3.7)),.025)
 }
 const moving=c.speed>1
 const slide=moving&&!c.reverse&&(c.drifting||c.circle>.48||c.rpm&&c.spin>.7)
 // Count active game time, even at idle. Neither the throttle nor a slide resets it.
 const now=performance.now()
 if(playing&&voice)elapsed+=now-stamp
 stamp=now
 if(elapsed>=30000){
  elapsed%=30000
  if(voice&&playing&&$('#race').value!=='tyres')shout()
 }
 if(!ac||!fx)return
 const load=c.reverse?.4:c.gas
 // An engine running dry labours: lower, uneven revs under the grinding.
 const fail=c.fail,seize=fail?.boil!=null?Math.min(1,fail.boil/SEIZE):0
 const rpm=revs(c)*(1-.2*seize+.05*seize*Math.sin(ac.currentTime*23)*Math.sin(ac.currentTime*7.3))
 breakdownSound(c,fail,seize,rpm,load)
 cut.set(!!c.limiting,!!c.setup?.v8)
 // A pipe torn off in a crash sounds like no silencer at all.
 engineVoice.use(soundKey(carId,c.setup,c.pipeBroken?'open':c.setup?.exhaust))
 engineVoice.drive(rpm,rpm>0?load:0,c.limiting?.011:.055)
 turboVoice.update(isTurbo(carId,c.setup),rpm,load,dt,c.setup?.exhaust==='open')
 ramp(motor.gain,rpm>0?(c.pipeBroken?1.3:1)*(.34+.05*c.speed/48)*(talk?.19:1):0)
 const strength=slide?Math.min(1,.27+Math.abs(c.slip)*.78+c.spin*.17):0
 const loose=!!c.sandMask,pace=Math.min(1,c.speed/23)
 ramp(skid.gain,loose?0:strength*(dry?.62:.16)*(talk?.16:1),loose?.009:slide?.04:.105)
 ramp(gravel.gain,loose&&c.speed>.45?(.13+.44*pace+.15*strength)*(.5+.5*c.sand)*(talk?.25:1):0,.035)
 ramp(gravelTone.frequency,(900+pace*3100)*(1-.42*(c.grass||0)))
 ramp(stones.playbackRate,.66+pace*.62)
 if(skid.player)ramp(skid.player.playbackRate,.88+strength*.14+c.speed*.004+.022*Math.sin(ac.currentTime*12))
}

export function ignition(sec){
 if(!fx)return
 if(!ac)startFX()
 if(!ac)return
 ramp(master.gain,1)
 const rev=Math.max(0,1-Math.abs(sec-3.7)/.78)
 engineVoice.use(engineVoice.key||soundKey(carId))
 engineVoice.drive(sec<.52?360+Math.sin(sec*54)*150:930+rev*5500,sec<.52?.3:rev,.04)
 ramp(motor.gain,.36)
}
export function bang(c,lift){
 if(!fx||!ac||!playing)return
 const level=(lift?.36:.29)*(talk?.22:1)*exhaustOf(c.setup).pop
 firePop(master,!!c.setup?.v8,level,lift||Math.random()<.32)
}

fm=makeDeck(songs,shuffle,()=>{startFX();return ac},clip,()=>driveMix)

export function cbDuck(on){
 cbActive=on
 if(on)endJudge()
 mixSpeech()
}

// A second motor uses the partner's telemetry, never the microphone stream.
let rival
function makeRival(){
 const bus=ac.createGain(),tone=ac.createBiquadFilter()
 const motor=ac.createGain(),tyres=ac.createGain()
 bus.gain.value=motor.gain.value=tyres.gain.value=0
 const stereo=ac.createStereoPanner?.()
 if(stereo)bus.connect(stereo).connect(master)
 else bus.connect(master)
 tone.type='lowpass';tone.Q.value=.7
 const engine=new EngineVoice(ac,tone),cut=makeCut(ac,engine.detune,bus)
 tone.connect(motor).connect(cut.gate)
 tyres.connect(bus)
 return {bus,engine,tone,motor,tyres,stereo,cut,nextPop:0}
}
export function nearbyCar(car){
 if(!ac||!playing||!fx||!car||car.d>=55){
  if(rival){rival.cut.set(false);ramp(rival.bus.gain,0,.065)}
  return
 }
 const a=rival??=makeRival()
 const {d,pan,speed,slip,drift,brake,engine}=car
 const gas=Math.max(0,Math.min(1,engine?.[1]??.36))
 const rpm=Math.min(8100,Math.max(800,engine?.[0]||850+(Math.abs(speed)%10)*450+gas*1250+drift*1400))
 const eight=!!engine?.[2]
 const limit=!!engine&&rpm>=7550&&gas>.45
 a.cut.set(limit,eight)
 if(limit&&ac.currentTime>=a.nextPop){
  firePop(a.bus,eight,.22*(talk?.22:1),false)
  a.nextPop=ac.currentTime+.32+Math.random()*.22
 }
 // The room does not send the exhaust, so a partner always has the sport one.
 a.engine.use(soundKey(car.car,{v8:eight},'sport'))
 if(!a.player&&skid?.player?.buffer){
  const player=ac.createBufferSource();player.buffer=skid.player.buffer;player.loop=true
  player.connect(a.tyres);player.start(0,player.buffer.duration*.4);a.player=player
 }
 const proximity=(1-d/55)**2/(1+d/18)
 const squeal=speed>2?Math.min(1,(drift?.43:0)+Math.max(0,Math.abs(slip)-.14)*1.3+(brake?.09:0)):0
 if(a.stereo)ramp(a.stereo.pan,Math.min(.92,Math.max(-.92,pan)),.07)
 a.engine.drive(rpm,gas,.058)
 ramp(a.tone.frequency,900+6500*proximity,.08)
 ramp(a.motor.gain,.3,.06)
 if(a.player)ramp(a.player.playbackRate,.82+Math.min(.36,Math.abs(speed)*.006+squeal*.12),.07)
 ramp(a.tyres.gain,.40*squeal,.05)
 ramp(a.bus.gain,proximity,.07)
}

// Workshop: start the car with the chosen parts, two blips and the limiter.
let trial
export function tryEngine(id,setup){
 if(trial){
  const old=trial;trial=null;clearInterval(old.timer);ramp(old.bus.gain,0,.04);old.gate.stop()
  setTimeout(()=>{old.voice.stop();old.turbo.whine.stop();old.turbo.air.stop();old.bus.disconnect()},400)
 }
 if(!setup)return
 startFX();if(!ac)return
 const bus=ac.createGain(),voice=new EngineVoice(ac,bus),turbo=new TurboVoice(ac,bus),gate=makeCut(ac,voice.detune,ac.destination)
 bus.gain.value=0;bus.connect(gate.gate)
 const run=trial={bus,voice,turbo,gate,timer:0},shots=makePops(ac),parts={...setup},pop=exhaustOf(parts).pop
 // [time, throttle]: crank, idle, a short blip, a long pull to the limiter.
 const plan=[[0,0],[1.5,1],[1.95,0],[3.1,1],[5.2,0],[7.2,0]]
 voice.use(soundKey(id,parts)).then(()=>{
  if(trial!==run)return
  let rpm=250,gas=0,limit=false,nextShot=0,last=ac.currentTime
  const began=last
  ramp(bus.gain,.55,.03)
  run.timer=setInterval(()=>{
   const now=ac.currentTime,t=now-began,dt=Math.min(.1,now-last);last=now
   if(t>7.4){tryEngine();return}
   const want=plan.findLast(p=>t>=p[0])[1],lift=want<gas&&gas>.9
   gas+=(want-gas)*(1-Math.exp(-dt*14))
   if(t<.55)rpm=300+110*Math.sin(t*50)
   else rpm+=((want?8600:920)-rpm)*(1-Math.exp(-dt*(want?2.9:rpm<920?16:2.5)))
   limit=want&&rpm>(limit?7300:7600);rpm=Math.min(7700,rpm)
   gate.set(!!limit,!!parts.v8);voice.drive(rpm,t<.55?.3:gas,limit?.011:.04)
   turbo.update(isTurbo(id,parts),rpm,gas,dt,parts.exhaust==='open')
   if(parts.flame&&(limit||lift&&rpm>4200)&&now>=nextShot){nextShot=now+.28+Math.random()*.2;shots(bus,!!parts.v8,.5*pop,lift||Math.random()<.3)}
   if(t>6.7)ramp(bus.gain,0,.15)
  },25)
 })
}

// The recordings of the drawn scenes are also listened to, for the lips.
let lips
export const sceneLips=()=>lips||null
function listen(src){try{lips??=new Voice(ac);lips.hear(src)}catch{}}
let cupBuffer,cupSource,cupSequence=0
export async function cupVoice(action,offset){
 if(action==='judge'){podiumActive=false;judgeCall(offset,true);return}
 if(action!=='load'){
  cupSequence++
  cupSource?.stop();cupSource=null
 }
 if(action==='stop'){podiumActive=false;endJudge();return}
 if(action==='play'){stopVoice();podiumActive=true;endJudge()}
 if(!voice||!ac)return
 const seq=cupSequence
 try{
  cupBuffer??=fetch('../beta/dual-lines.mp3?v=e0aeac41e5').then(r=>r.arrayBuffer()).then(b=>ac.decodeAudioData(b))
  const buffer=await cupBuffer
  if(action!=='play'||seq!==cupSequence||!voice)return
  cupSource=ac.createBufferSource()
  cupSource.buffer=buffer;cupSource.connect(ac.destination);listen(cupSource)
  cupSource.start(0,offset,4.96)
 }catch{cupBuffer=null}
}

let serviceBuffer
export async function serviceSound(offset=-1){
 if(offset>=0&&!(offset>=10?voice:fx))return
 try{
  serviceBuffer??=fetch('../beta/service.mp3?v=7ad98e1e6b').then(r=>r.arrayBuffer()).catch(e=>{serviceBuffer=null;throw e})
  if(offset<0){await serviceBuffer;return}
  startFX()
  if(!ac)return
  const buffer=await ac.decodeAudioData((await serviceBuffer).slice(0))
  const src=ac.createBufferSource();src.buffer=buffer;src.connect(ac.destination);if(offset>=10)listen(src);src.start(0,offset,4.98)
 }catch{}
}

// Short layered transients use the same local bus as the motor and replay recorder.
let towClip
export async function towVoice(index){
 if(!voice)return
 try{
  startFX()
  if(!ac)return
  towClip??=fetch('../beta/tow.mp3').then(r=>r.arrayBuffer()).then(b=>ac.decodeAudioData(b))
  const buffer=await towClip
  if(index<0||!document.getElementById('tow').open)return
  const src=ac.createBufferSource();src.buffer=buffer;src.connect(ac.destination);listen(src);src.start(0,index*5,4.99)
 }catch{towClip=null}
}
let noise
// Short electronic confirmation, routed through the existing effects volume.
export function clipSound(flag){
 if(!ac||!fx||!master||ac.state!=='running')return
 const t=ac.currentTime,o=ac.createOscillator(),gain=ac.createGain()
 o.type=flag?'triangle':'sine'
 o.frequency.setValueAtTime(flag?1550:660,t)
 o.frequency.exponentialRampToValueAtTime(flag?650:1320,t+.095)
 gain.gain.setValueAtTime(.001,t)
 gain.gain.exponentialRampToValueAtTime(.22,t+.008)
 gain.gain.exponentialRampToValueAtTime(.001,t+.22)
 o.connect(gain).connect(master);o.start(t);o.stop(t+.23)
}
export function crashSound(k,glass,scrape){
 if(!ac||!fx||!master)return
 if(!noise){
  noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate)
  const data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 }
 function burst(f,d,v,delay,tone=false){
  const at=ac.currentTime+delay,source=tone?ac.createOscillator():ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain()
  if(tone){source.frequency.value=f;source.frequency.exponentialRampToValueAtTime(f*.58,at+d)}
  else source.buffer=noise
  filter.type=tone?'lowpass':'bandpass';filter.frequency.value=f;filter.Q.value=1.6
  gain.gain.setValueAtTime(v,at);gain.gain.exponentialRampToValueAtTime(.0001,at+d)
  source.connect(filter).connect(gain).connect(master);source.start(at);source.stop(at+d)
 }
 const vol=Math.min(.68,.09+k*.009)
 if(!scrape)burst(132,.44,vol*.66,0,true)
 burst(scrape?2450:510,.35,vol,0)
 burst(1140+Math.random()*600,.22,vol*.6,.045)
 if(glass)for(let i=0;i<7;i++)burst(3400+Math.random()*4500,.23,.15,i*.046)
}


// Reuse the engine audio context. The wind follows the same gusts as the leaves.
let airFilter,airGain,squirrel
export function stormAudio(strength){
 if(!ac||!playing)return
 if(voice&&!squirrel)squirrel=clip('squirrel')
 if(!fx)return
 if(!airGain){
  const wind=ac.createBufferSource(),noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate)
  const samples=noise.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
  airFilter=ac.createBiquadFilter();airFilter.type='bandpass';airFilter.Q.value=.82
  airGain=ac.createGain();airGain.gain.value=0
  wind.buffer=noise;wind.loop=true
  wind.connect(airFilter).connect(airGain).connect(master);wind.start()
 }
 ramp(airFilter.frequency,190+610*strength,.16)
 ramp(airGain.gain,(.11+.30*strength)*(talk?.38:1),.13)
}
// Night storm: thunder, rain and what the driver thinks about it.
let heaven,remark=0
const thunderTalk=new ThunderTalk(),thunderClips=new Map()
const DRIVERS={original:'Ziomek',skrzatu:'Skrzatu',maciek:'Maciek',maniek:'Maniek',japczan:'Japczan',wojt:'Wójt'}
const thunderClip=name=>{
 if(!thunderClips.has(name))thunderClips.set(name,clip('burza/'+name).then(b=>{if(!b)thunderClips.delete(name);return b}))
 return thunderClips.get(name)
}
export function stormRain(level){
 if(!ac||!playing)return
 heaven??=new ThunderSound(ac,master);heaven.rain(fx?level:0)
}
export function thunderClap(near){
 if(!ac||!playing)return
 heaven??=new ThunderSound(ac,master)
 if(fx)heaven.strike(near)
 // One remark at a time, after the blow itself has passed.
 if(!voice||remark||talk||jurySource||cbActive||!thunderTalk.wants(ac.currentTime))return
 const driver=pilot.value,line=thunderTalk.line(driver,adultMode)
 if(!line)return
 thunderClip(line[0])
 remark=setTimeout(()=>{remark=0;thunderRemark(line,driver)},1300+Math.random()*400)
}
async function thunderRemark([name,words],driver){
 const free=()=>playing&&voice&&ac.state==='running'&&!jurySource&&!cbActive&&!document.hidden
 if(talk||!free())return
 const job=talk={preview:false,soft:true,thunder:true}
 const buffer=await thunderClip(name)
 if(job!==talk)return
 if(!buffer||!free()){stopVoice();return}
 const src=job.player=ac.createBufferSource(),gain=ac.createGain();gain.gain.value=1.25
 src.buffer=buffer;src.connect(gain).connect(driveMix)
 src.onended=()=>{src.disconnect();gain.disconnect();if(talk===job){job.player=null;stopVoice()}}
 thunderTalk.started(ac.currentTime);volume();src.start()
 const box=$('#driverSays');box.textContent=DRIVERS[driver]+': „'+words+'”';box.hidden=false
}
export async function squirrelCall(index){
 if(!voice||!playing||!ac||talk||jurySource||cbActive)return
 const job=talk={preview:false,rodent:true}
 const buffer=await (squirrel??=clip('squirrel'))
 if(job!==talk)return
 if(!buffer||!playing||!voice||jurySource){if(!buffer)squirrel=null;stopVoice();return}
 const src=job.player=ac.createBufferSource()
 const gain=ac.createGain();gain.gain.value=.71
 src.buffer=buffer;src.connect(gain).connect(driveMix)
 src.onended=()=>{src.disconnect();gain.disconnect();if(talk===job){job.player=null;stopVoice()}}
 volume();src.start(0,index*3.7/1.44,3.54/1.44)
}
