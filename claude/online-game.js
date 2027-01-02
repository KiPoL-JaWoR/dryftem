import {hurricane,stormTraffic,gust} from './hurricane.js?v=gust1'
const traffic=stormTraffic()
import {career} from './career.js?v=maniek1'
import {loading} from './src/ui/Loading.js'
import {carSheet,resultTiles} from './src/ui/Dash.js'
import {gauges} from './src/ui/Gauges.js'
import {tyreYard} from './tyre-yard.js?v=1'
import {HotEffects} from './src/visual/HotEffects.js'
import {CarSignals,telltale} from './src/visual/CarSignals.js'
import {GroundMarks} from './src/visual/GroundMarks.js'
import {makeCrash} from './crash.js'
import {tow} from './tow.js'
import {pole,condition,repair,summary} from './impact.js'
import {load as loadFail,store,mended,prepare as holdWheels,dragBody,progress,sparking,stranded,wheelNames,WHEELS,SEIZE} from './src/physics/Breakdown.js'
import {trouble} from './src/ui/Trouble.js'
import {revs,exhaustState} from './exhaust.js?v=exh1'
import {service} from './service.js?v=rs1'
import {controller} from './controller.js?v=1be61399a1'
import {wheelView} from './countersteer.js?v=easy1'
import {online} from './duo.js?v=riv1'
import {configureSteering} from './steeringLayout.js?v=8b6f5f9a3a'
import {forest} from './src/visual/Forest.js'
import {renderStudio} from './studioRaster.js'
import {replay} from './replay.js?v=g1'
import {ChaseCam} from './src/visual/ChaseCam.js'
import {prepareBoost,activate,push,meter,boosted,showSkills} from './smash.js'
import {showroom} from './showroom.js'
import {createCabin,seatOffset,turnHead,wheelTurn} from './cabin.js'
import {starterId,settings,setWear,install,spec,modified} from './customs.js'
import {beginRun,endRun} from './records.js?v=cf1'
import {updateLoads,drawLoads} from './src/physics/Loads.js'
import {tandemIntro} from './tandem.js?v=ig1'
import {VisualSettings,flags} from './src/visual/VisualSettings.js'
import {Upscaler} from './src/visual/Upscaler.js'
import {hardware,autoProfile,measured,remember,findProfile,ceiling,learned,frameCost,afterDrive} from './src/visual/Hardware.js'
import {Pace} from './src/visual/Pace.js'
import {asksAtStart,askAtStart} from './src/ui/GraphicsPick.js'
import {gpuHelp} from './src/ui/GpuHelp.js'
import {workshop} from './workshop.js'
import {patrol} from './pursuit.js'
import {effects,film} from './effects.js'
import {newCard,lineHit,judgeDrive,marks} from './jury.js?v=j1'
import {pace,zoneJudge,driftZones} from './zones.js?v=j1'
import {soundCar,report,wakeVoice,tyreOff,tryEngine,stormAudio,stormRain,thunderClap,squirrelCall,tyreHit,judgeCall,clipSound,serviceSound,replayAudio,soundState,soundFrame,ignition,bang,cbDuck,nearbyCar,cupVoice} from "./duo-sound.js?v=exh1"
import {chassis,integrate,tunes,builds} from './drift.js'
import {sprintFinish,startLine,at,bypass,junction,forkEnd,delta,circuit,mapDraw,useOriginal,lapLength,approach} from './aspal.js'
import {CHAINS,ENOUGH,climate,fitting,hardRoad,isDark,isDry,isSnowy,isSunny,isWet,roadGrip,roadNote,skiesOf,struggle} from './src/physics/Conditions.js'
import {garage,models} from './coupe.js'
import {winter} from './winter.js'
import * as T from './three.js'
import {Glare,Storm} from './src/visual/Thunder.js'
import {Beacon,NAMES} from './src/vehicles/Beacon.js'
const $=s=>document.querySelector(s),c=$('#glass'),g=c.getContext('2d'),{sin,cos,abs,min,max,exp,PI}=Math,clamp=(x,l,h)=>max(l,min(x,h)),rnd=i=>abs(sin(i*132.92+91)*7531%1)
// Reward cars use the existing two chassis. Keep earlier indices stable.
for(const [base,owner,name,plate,paint,police,taxi] of [
 [2,'Policjant','Police','POLICJA',0x0b0d12,true],
 [0,'Wójt','E36 Gminowóz','WÓJT 01',0xe8a630,false],
 [1,'Drift Taxi','Taxi','DRIFT TAXI',0xf6b70f,false,true]
]){
 const id=models.length
 models.push({...models[base],id:'aspal_reward_'+id,name,displayName:name,owner,plate,paint,color:paint,paintConfig:{color:paint},police,taxi,saloon:police||taxi,pilot:police||taxi?'original':'wojt'})
 const feel=taxi?{feel:'Kurs bokiem, licznik bije'}:police?{feel:'Bez tuningu, za to na sygnale'}:{}
 tunes.push({...tunes[base],...feel});builds.push({...builds[base],...feel})
}
// Buttons follow the car order, except those that name their car.
function lockNote(){
 const box=document.createElement('dialog');box.className='lockNote'
 box.innerHTML='<h2>Police</h2><p>Radiowóz jeździ w wersji służbowej. Nie da się go ulepszyć.</p><p>Chcesz tuningu? Wybierz inne auto.</p><button type="button">OK</button>'
 box.querySelector('button').onclick=()=>box.close();box.onclose=()=>box.remove();box.onkeydown=e=>e.stopPropagation()
 document.body.append(box);box.showModal()
}
const eachCar=fn=>document.querySelectorAll('#garage button').forEach((button,i)=>fn(button,Number(button.dataset.car??i)))
function earned(id){
 try{return id!==10||JSON.parse(localStorage.dryftem_aspal_story_1||'{}').done>=9}catch{return id!==10}
}
let duo,clipRound,noticeTimer,lastClip=-10,lastKind=''
let card=newCard(),roundKey='',lastReadout='',juryStarted=false,passTime=0,wide=0,weak=0,held=0,flips=0
let lastSign=0,lastTurn=-9,lastRemark=-9,priorZone=-1,previousSlip=0,shallow=0
const juryHUD=$('#juryLive')
function beginJudging(key=''){
 card=newCard();roundKey=key;passTime=wide=weak=held=flips=shallow=0
 lastSign=previousSlip=0;lastTurn=lastRemark=-9;priorZone=-1;juryStarted=false
}
function judgeClip(event){
 lineHit(card,event.id,event.kind)
 if(event.kind==='flag')judgeCall(3)
 else{
  // Give the rear bumper a moment to reach the flag before choosing the call.
  const current=card
  setTimeout(()=>{
   if(current===card&&mode===1&&!(card.flags&(1<<event.id))&&!duo?.celebrating)judgeCall(event.id%2?1:2)
  },760)
 }
}
function verdictCall(s){
 const category=[s.line/100,s.angle/50,s.style/50]
 const best=Math.max(...category),i=category.indexOf(best)
 return best>=.62?[6,14,22][i]:[7,15,23][category.indexOf(Math.min(...category))]
}
function judgeFrame(dt){
 if(!trackMode||chasing()||race.value==='donuts'||race.value==='tyres'){juryHUD.hidden=true;return}
 juryHUD.hidden=false
 const contest=duo?.contest
 const key=contest?.id||''
 if(key!==roundKey)beginJudging(key)
 const c=carState,live=!contest||!!duo.round,eligible=!lot&&!c.sandMask&&!c.fault&&(race.value!=='drift'||pass.moving)
 if(live){
  passTime+=dt
  const drifting=eligible&&c.drifting
  const changes=card.changes,spins=card.spins,deg=Math.abs(c.slip)*180/Math.PI
  if(eligible)judgeDrive(card,dt,v,c.slip,drifting,c.reverse)
  else judgeDrive(card,dt,0,0,false,false)
  let call=-1
  if(!juryStarted&&passTime>.35){juryStarted=true;call=0}
  if(drifting){
   const side=Math.sign(c.slip)
   if(lastSign&&lastSign!==side){flips=passTime-lastTurn<.8?flips+1:1;lastTurn=passTime}
   lastSign=side
   held=deg>=34&&deg<=53?held+dt:0
   weak=deg<20?weak+dt:0
   wide=deg>55?wide+dt:0
   shallow=Math.abs(x)<1.45?shallow+dt:0
   const pos=(z%lapLength+lapLength)%lapLength
   const turn=driftZones[lapLength].findIndex(q=>!!q.branch===short&&pos>=q.s&&pos<q.s+6)
   if(changes<card.changes)call=16
   else if(flips>=3){call=19;flips=0}
   else if(wide>.38)call=11
   else if(duo?.tandem>=3)call=21
   else if(held>2.6)call=12
   else if(turn>=0&&turn!==priorZone&&shallow>.4){priorZone=turn;call=turn%2?4:5}
   else if(held>1)call=deg>42?9:8
   else if(weak>1.3)call=10
   else if(card.streak>56&&v>16)call=17
   else if(card.streak>32&&card.changes>0)call=20
  }else{
   if(card.spins>spins)call=18
   else if(eligible&&previousSlip>.3&&deg<10&&v>10&&card.streak>18)call=13
   held=wide=weak=shallow=0
  }
  previousSlip=Math.abs(c.slip)
  if(call>=0&&(call!==lastRemark||passTime-lastCallTime>20)){
   if(judgeCall(call)){lastRemark=call;lastCallTime=passTime}
  }
 }
 const s=contest?.mark||marks(card)
 const current=s.total+' · '+s.line+' · '+s.angle+' · '+s.style
 if(current!==lastReadout){
  lastReadout=current
  $('#juryTotal').textContent=s.total
  for(const k of ['line','angle','style'])$('#juryLive .'+k).textContent=s[k]
 }
}
let lastCallTime=-30

const judge=zoneJudge((event,value)=>{
 const flag=event.kind==='flag'
 points+=value
 judgeClip(event)
 duo?.clip(event,value)
 if(flag)stage.tapFlag(event.id,t)
 clipSound(flag)
 const label=$('#zoneNotice'),combo=t-lastClip<1.6&&lastKind!==event.kind
 label.hidden=false
 label.textContent=event.id>=12?'DŁUGA ZONA · SEKTOR '+(event.part+1)+'  +'+value:combo?'ZONA + FLAGA  +750':(flag?'⚑ FLAGA':'ZONA · 2 KOŁA')+'  +'+value
 label.classList.toggle('gold',flag)
 lastClip=t;lastKind=event.kind
 clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>label.hidden=true,1550)
})
let W,H,mode=0,z=0,x=0,v=0,vel=0,angle=0,points=0,chain=0,best=0,keys={},t=0,high=false,steer=0
try{best=+localStorage.dryftem_master_best1||0}catch{}
let trackMode=true,lapTime=0,lapBest=0,lastLap=0,stage=null
let route='original',lapKey='aspalOriginalLap'
const timeText=s=>Math.floor(s/60)+':'+(s%60).toFixed(2).padStart(5,'0')
const pass={active:false,done:false}
const season=career(startCareer)
let previousMenu
const damageId=()=>season.active?season.key:activeCar
function raceSetup(){
 const s=settings(activeCar)
 if(!season.active)return s
 return season.setup({...s,v8:false,light:false,hydro:false,angle:false,lsd:false,frontGrip:120,frontBar:2.2,camber:0,rearCamber:0,counter:100,spring:0,pressure:2.2,height:0,wear:false})
}
function startCareer(id){
 previousMenu={id:activeCar,route,race:race.value,weather:sky.value,before:sky.dataset.before}
 selectRoute('original',false)
 race.value='drift';sky.disabled=false;sky.value='day'
 activeCar=id;loadBody(id);showLocation()
 document.body.classList.add('inCareer')
 $('#exitRace').textContent='DO KARIERY'
 $('#retry').textContent='DALEJ  ❯'
 $('#careerResult').hidden=true
 startHeat()
}
function startHeat(){
 straighten();x=points=lapTime=lastLap=laps=0
 resetRound();state(1);showTelemetry();judgeFrame(0)
 last=performance.now()
}
function returnCareer(){
 const back=previousMenu
 season.leave();document.body.classList.remove('inCareer')
 $('#careerResult').hidden=true
 $('#exitRace').textContent='MENU';$('#retry').textContent='JESZCZE RAZ'
 race.value=back.race;sky.disabled=back.race==='night'
 if(back.before===undefined)delete sky.dataset.before
 else sky.dataset.before=back.before
 activeCar=back.id;loadBody(activeCar);selectRoute(back.route,false)
 sky.value=back.weather
 straighten();x=points=lapTime=lastLap=laps=0
 state(0);step(0);refreshPower();season.open()
}
$('#careerOpen').onclick=()=>{if(mode===0&&!duo?.active)season.open()}
 let carState=chassis(),assist=true,laps=0,accumulator=0
let easy=false
const aid=$('#assist')
try{assist=localStorage.beta_dryftemAssist!=='off'}catch{}
function showAid(){
 aid.setAttribute('aria-pressed',String(assist))
 aid.textContent='ASYSTA '+(assist?'WŁ.':'WYŁ.')
 aid.title=easy?(assist?'H · Wyłącz stabilizację poślizgu':'H · Włącz stabilizację poślizgu'):assist?'H · Wyłącz automatyczną kontrę i stabilizację':'H · Włącz automatyczną kontrę i stabilizację'
}
aid.onclick=()=>{
 assist=!assist;showAid()
 try{localStorage.beta_dryftemAssist=assist?'on':'off'}catch{}
}
showAid()
function straighten(keepWear=false){
 const {wear,temp,water,rearTemp,rearWear,bias}=carState
 carState=Object.assign(chassis(),{setup:raceSetup(),...(keepWear?{wear,temp,water,rearTemp,rearWear,bias}:{})});carState.resetCar=true;v=angle=vel=steer=chain=accumulator=0
}
function record(){
 if(season.active)return
 if(duo?.active||(mode&&boosted)){$('#best').textContent=duo?.active?'DUAL · osobna tabela':'Moc · poza TOP 100';return}
 if(pass.active&&modified(settings(activeCar))){$('#best').textContent='Tuning · Mistrz driftu';return}
 if(pass.active&&pass.done&&points>best){
  best=Math.floor(points)
  try{localStorage.dryftem_master_best1=best}catch{}
 }
 $('#best').textContent='Mistrz driftu  /  '+best+' pkt'
}
const radio=$('#music')
const slider=$('#steering'),arrows=$('#steerButtons'),steerChoice=$('#steerChoice')
let activeArrow=null
let steeringPointer=null,analog=0,originY=0,lever=0
function centerSlider(){
 const id=steeringPointer
 steeringPointer=null;analog=lever=0;slider.removeAttribute("data-lever")
 slider.style.setProperty('--pos','50%')
 slider.setAttribute('aria-valuenow','0')
 const owner=activeArrow||slider
 activeArrow=null
 owner.classList.remove('on')
 if(id!==null&&owner.hasPointerCapture(id))owner.releasePointerCapture(id)
}
function dragSteering(e){
 if(e.pointerId!==steeringPointer)return
 if(activeCar===5){
  const dy=originY-e.clientY
  lever=dy>16?1:dy< -16?-1:0
  slider.dataset.lever=lever>0?'GAZ':lever<0?'HAMULEC':'↑ GAZ · ↓ HAMULEC'
 }
 const rail=slider.firstElementChild.getBoundingClientRect()
 const raw=clamp(2*(e.clientX-rail.left)/rail.width-1,-1,1)
 // Small centre dead zone, finer control around straight ahead.
 const amount=Math.max(0,(abs(raw)-.035)/.965)
 analog=Math.sign(raw)*amount*(.68+.32*amount)
 slider.style.setProperty('--pos',(50+50*raw)+'%')
 slider.setAttribute('aria-valuenow',String(Math.round(100*analog)))
}
slider.onpointerdown=e=>{
 if(slider.hidden||mode!==1||steeringPointer!==null||e.button!==0)return
 e.preventDefault()
 originY=e.clientY;steeringPointer=e.pointerId
 slider.setPointerCapture(e.pointerId)
 dragSteering(e)
}
slider.onpointermove=dragSteering
slider.onpointerup=slider.onpointercancel=slider.onlostpointercapture=e=>{
 if(e.pointerId===steeringPointer)centerSlider()
}
slider.oncontextmenu=e=>e.preventDefault()
window.addEventListener('resize',centerSlider)
function applySteering(){
 centerSlider()
 slider.hidden=steerChoice.value==='buttons'
 arrows.hidden=!slider.hidden
}
try{if(localStorage.getItem('beta_steering')==='buttons')steerChoice.value='buttons'}catch{}
steerChoice.onchange=()=>{
 applySteering()
 try{localStorage.setItem('beta_steering',steerChoice.value)}catch{}
}
applySteering()
// Both buttons share one pointer. A rejected second touch cannot take over on release.
for(const button of arrows.querySelectorAll('button')){
 button.onpointerdown=e=>{
  if(arrows.hidden||mode!==1||steeringPointer!==null||e.button!==0)return
  e.preventDefault()
  button.setPointerCapture(e.pointerId)
  steeringPointer=e.pointerId
  activeArrow=button
  analog=Number(button.dataset.turn)
  button.classList.add('on')
 }
 button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{
  if(activeArrow===button&&steeringPointer===e.pointerId)centerSlider()
 }
}
const hudButton=$('#toggleHud')
let cleanView=false
function setClean(on){
 cleanView=on
 document.body.classList.toggle('cleanView',on)
 hudButton.setAttribute('aria-label',on?'Pokaż HUD (U)':'Ukryj HUD (U)')
}
function placeHud(){
 if(!document.body.classList.contains('play'))return
 const middle=innerWidth/2
 let lift=0
 for(const el of document.querySelectorAll('#pad button,#steering')){
  const r=el.getBoundingClientRect()
  if(r.width&&r.left<middle+45&&r.right>middle-45)lift=Math.max(lift,innerHeight-r.top+7)
 }
 hudButton.style.setProperty('--clearPad',lift+'px')
}
const padSize=new ResizeObserver(placeHud)
document.querySelectorAll('#pad,#pad button,#steering').forEach(el=>padSize.observe(el))
window.addEventListener('resize',()=>requestAnimationFrame(placeHud))
hudButton.onclick=()=>{setClean(!cleanView);hudButton.blur()}
function finishRank(){
 if(season.active)return
 if(duo?.active||race.value!=='drift'||!pass.done){endRun(0);return}
 const s=settings(activeCar)
 const stats=spec(s,tunes[activeCar],(realistic?builds:tunes)[activeCar])
 endRun(boosted?0:points,{car:activeCar,...stats,assist,
  frontGrip:s.frontGrip,spring:s.spring,pressure:s.pressure,rearTyre:s.rearTyre,height:s.height,frontBar:s.frontBar,steerDeg:s.steerDeg,diffLock:s.diffLock,camber:s.camber,rearCamber:s.rearCamber,counter:s.counter,handPower:s.handPower,wear:s.wear,turbo:s.turbo,v8:s.v8,hydro:s.hydro,light:s.light,pipe:s.pipe,rhd:s.rhd,lsd:s.lsd,angle:s.angle})
}
function state(m){
 if(m!==1)judge.breakRun()
 if(m!==1)setClean(false)
 else requestAnimationFrame(placeHud)
 if(m!==1)keepDamage()
 if(m===1&&carState.setup?.wear)serviceSound()
 if(m!==1)gamepad.clear()
 if(!m)duo?.leave()
 if(m===2)duo?.pause()
 if(m===1)duo?.resume()
 if(m===1&&mode!==2){
  for(const s of stats)s.ms=s.n=0
  $('#carStats').textContent='Pomiar w widoku z zewnątrz po sekundzie jazdy'
  if(trackMode)stage.shuffle()
  prepareBoost();cinema.reset();parity=0;capturePose()}
 const ranked=race.value==='drift'&&!duo?.active
 const tyres=race.value==='tyres'&&!duo?.active
 document.body.classList.toggle('tyreMode',tyres&&m===1)
 $('#masterRestart').hidden=m!==1||!(ranked||tyres)
 $('#masterRestart').textContent=tyres?'↻ USTAW OPONY':'↻ RESTART'
 $('#masterRestart').setAttribute('aria-label',tyres?'Ustaw opony i auto od nowa':'Restart przejazdu od zera')
 if(m===1&&mode!==2&&ranked&&!season.active)beginRun(route,'drift',realistic,modified(settings(activeCar)),easy)
 centerSlider();pedals.clear()
 document.body.classList.toggle('paused',m===2)
 $('#garageBadge').hidden=$('#creator').hidden=m!==0
 carState.brakeHold=0
 resetFrames();mode=m;soundState(m);cinema.driving(m===1);keys={};document.querySelectorAll('#pad .on').forEach(e=>e.classList.remove('on'))
 document.body.classList.toggle('play',m===1);$('#go').textContent=m===2?'WRÓĆ NA TRASĘ  ❯❯':'JAZDA  ❯❯'
 $('#info').textContent=m===2?'Pauza  /  '+Math.floor(points)+' pkt  ·  '+((max(0,z+shift)+lotDistance)/1000).toFixed(2)+' km':trackMode?'Żeby kręcić bączki, na małej prędkości trzymaj gaz i skręt.':'Wejdź w zakręt na ręcznym i utrzymaj poślizg.'
 const online=!!duo?.active,pausedOnline=online&&m===2
 document.body.classList.toggle('duelPause',pausedOnline)
 $('#duelPit').hidden=!pausedOnline
 if(pausedOnline)$('#duelRoom').textContent='DUAL · POKÓJ '+duo.code+' · Rywal może jechać dalej'
 const menuButton=$('#backMenu')
 menuButton.hidden=!m||pausedOnline
 menuButton.textContent=season.active?'← KARIERA':online?'☰ MENU':'← MENU'
 menuButton.title=online?'Pauza, tuning i opcje (R)':'Wróć do menu (R)'
 record()
 if(!m)resetRound()
 $('#pursuit').hidden=m!==1||!chasing()
 $('#challenge').hidden=m!==1||tyres||chasing()||race.value==='free'||(race.value==='drift'&&trackMode)
}
const setup=$('#setup')
function openSetup(){
 if(mode===2)return startRound()
 refreshPower()
 describe();showSkills();setup.showModal()
}
let realistic=false
try{const preset=localStorage.beta_dryftemPhysics;realistic=preset==='pro';easy=preset==='easy'}catch{}
const vectors=$('#vectors'),loads=$('#loads'),cabinG=$('#cabinG'),driftLook=$('#driftLook'),calmView=$('#calmView')
function refreshPower(){
 showAid()
 document.body.classList.toggle('pro',realistic)
 const specs=realistic?builds:tunes,tune=specs[activeCar]
 const s=settings(activeCar),stats=spec(s,tunes[activeCar],tune)
 $('#customize').textContent=onDuty()?'Police  ·  '+stats.hp+' KM  ·  bez tuningu':'⚙  Classic Customs Garage 3D  ·  '+stats.hp+' KM'+(modified(s)?'  /  tuning':'');beaconButton()
 const golf=!!models[activeCar].golf
 setup.classList.toggle('warp',golf)
 $('#warpPower').hidden=!golf
 $('#carTune').textContent=golf?'VW Golf IV · 12,75 EW · Suwak ↑ gaz ↓ hamulec':models[activeCar].name+' · '+stats.hp+' KM · '+(easy?'Trzymaj skręt i dawkuj gaz':tune.feel)
 $('#easyDrive').setAttribute('aria-pressed',String(easy))
 $('#classicDrive').setAttribute('aria-pressed',String(!realistic&&!easy))
 $('#proDrive').setAttribute('aria-pressed',String(realistic))
 eachCar((button,id)=>{
  button.querySelector('em').innerHTML='<i>'+(models[id].golf?'Japczan':models[id].team?(id===7?'Fiolet':'Czerń'):models[id].owner)+' · </i>'+(models[id].golf?'12,75 EW':spec(settings(id),tunes[id],specs[id]).hp+' KM')
  button.title=models[id].golf?$('#warpPower q').textContent:specs[id].feel+' · '+tunes[id].mass+' kg'
 })
}
for(const button of [$('#easyDrive'),$('#classicDrive'),$('#proDrive')])button.onclick=()=>{
 realistic=button.id==='proDrive';easy=button.id==='easyDrive'
 try{localStorage.beta_dryftemPhysics=realistic?'pro':easy?'easy':'classic'}catch{}
 refreshPower();selectRoute(route)
}
// Lightning. Its clock runs only while driving, so a pause holds the sky still.
const lightning=new Storm(),glare=new Glare($('#glass')),flashOn=$('#flashOn')
let freshStrike=null
const calmEyes=matchMedia('(prefers-reduced-motion:reduce)').matches
try{const saved=localStorage.beta_flashOn;flashOn.checked=saved?saved==='on':!calmEyes}catch{flashOn.checked=!calmEyes}
flashOn.onchange=()=>{try{localStorage.beta_flashOn=flashOn.checked?'on':'off'}catch{};if(!flashOn.checked)glare.set(0)}
function showLightning(){
 const live=weather()==='thunder'&&flashOn.checked&&mode===1&&intro<0,level=live?lightning.level:0
 winterFX?.flash?.(level,live&&freshStrike);freshStrike=null
 glare.set(level)
}
// Asked once per device, before the first storm: bright flashes are not for everybody.
function warnFlashes(){
 glare.ready()
 try{if(localStorage.beta_flashAsked)return}catch{}
 const box=document.createElement('dialog');box.className='lockNote'
 box.setAttribute('aria-labelledby','flashTitle')
 box.innerHTML='<h2 id="flashTitle">Uwaga, ostre błyski ⚡</h2><p>W burzy ekran gwałtownie miga oślepiającym światłem. Może to zaszkodzić osobom wrażliwym na migające światło, na przykład z padaczką.</p><p>Błyski włączysz i wyłączysz później w OPCJACH.</p><button type="button" data-flash="on">Jadę z błyskami</button><button type="button" data-flash="off" class="plain">Wyłącz błyski</button>'
 const pick=on=>{flashOn.checked=on;flashOn.onchange();try{localStorage.beta_flashAsked='1'}catch{};box.close()}
 for(const b of box.querySelectorAll('button'))b.onclick=()=>pick(b.dataset.flash==='on')
 box.addEventListener('cancel',e=>{e.preventDefault();pick(false)})
 box.onclose=()=>box.remove();box.onkeydown=e=>e.stopPropagation()
 document.body.append(box);box.showModal()
}
// The patrol car goes as it left the station: nothing to fit, nothing to tune.
const beacon=new Beacon(),caught=new Beacon(),onDuty=()=>!!models[activeCar].police
function beaconButton(){
 const b=$('#beacon');b.hidden=!onDuty();b.textContent='🚨 '+NAMES[beacon.mode];b.setAttribute('aria-pressed',String(beacon.on))
}
$('#beacon').onclick=()=>{beacon.next();beaconButton()}
// Whose lights colour the surroundings: the chasing patrol, mine, then my partner's.
const lightSource=()=>chasing()&&unit.time?unit:beacon.on?beacon:duo?.partner&&caught.on?caught:unit
function beacons(X,Z){
 const s=performance.now()/1000,p=duo?.partner
 if(!onDuty()&&beacon.on){beacon.mode=0;beaconButton()}
 if(onDuty())beacon.show(winterFX?.car||fallbackCar,X,Z,s)
 caught.mode=p?.userData.beacon||0
 if(p)caught.show(p,p.position.x,p.position.z,s)
}
function sirenNear(){
 const mine=beacon.loud?{gap:0,own:true}:null,other=duo?.partner&&caught.loud?{gap:duo.partner.userData.gap??99}:null
 return mine||other
}
function openCustoms(){
 if(season.active)return
 if(onDuty()){lockNote();return}
 const inRoom=duo?.active&&mode===2
 if((mode!==0&&!inRoom)||$('#customs').open)return
 install($('#customs'),activeCar,models[activeCar].name,tunes[activeCar],(realistic?builds:tunes)[activeCar],()=>{
 carState.setup=settings(activeCar);refreshPower();record();soundCar(activeCar,carState.setup)
},(dialog,id)=>showroom(dialog,id,graphics),parts=>tryEngine(activeCar,parts),models[activeCar])
 const dialog=$('#customs'),pick=dialog.querySelector('#teamPick')
 for(const id of [11,10])if(earned(id))pick.add(new Option(models[id].name,id))
 pick.value=String(activeCar)
 if(inRoom){
  pick.disabled=true
  pick.title='Podczas pojedynku tuning dotyczy aktualnego auta'
  return
 }
 // Asked inside the garage: some phone browsers and in-app views block
 // confirm(), and the list then silently jumped back to the previous car.
 const form=dialog.querySelector('form'),ask=document.createElement('div')
 ask.className='ccSwitch';ask.hidden=true;ask.setAttribute('role','alertdialog');ask.setAttribute('aria-label','Niezamontowane zmiany')
 ask.innerHTML='<p></p><button type="button" data-do="mount">Zamontuj i zmień</button><button type="button" data-do="drop">Odrzuć i zmień</button><button type="button" data-do="stay">Zostań</button>'
 form.append(ask)
 const go=()=>{
  const id=Number(pick.value)
  dialog.addEventListener('close',()=>{selectCar(id,false);openCustoms()},{once:true})
 }
 pick.onchange=()=>{
  if(pick.value===String(activeCar)){ask.hidden=true;return}
  if(!form.dataset.dirty){go();dialog.close();return}
  ask.querySelector('p').textContent='Masz niezamontowane zmiany w '+models[activeCar].name+'. Co z nimi zrobić?'
  ask.hidden=false
  ask.querySelector('button').focus()
 }
 ask.onclick=e=>{
  const act=e.target.dataset.do
  if(!act)return
  ask.hidden=true
  if(act==='stay'){pick.value=String(activeCar);return}
  go()
  if(act==='drop'){dialog.close();return}
  // Mounting is switched off while the saved setup is being compared.
  const compare=dialog.querySelector('.ccCompare')
  if(compare.getAttribute('aria-pressed')==='true')compare.click()
  form.requestSubmit()
 }

}
$('#customize').onclick=$('#garageBadge').onclick=openCustoms
const story=$('#creatorStory')
$('#creator').onclick=()=>{if(mode===0&&!story.open)story.showModal()}
$('#storyClose').onclick=()=>story.close()
story.onclick=e=>{
 if(e.target!==story)return
 const b=story.getBoundingClientRect()
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)story.close()
}
$('#go').onclick=openSetup
$('#leave').onclick=()=>setup.close()
$('#launch').onclick=()=>{setup.close();if(mode===2)startRound();else checkCar(()=>askMechanics(startRound))}
$('#boost').onclick=()=>{if(mode===1&&!season.active&&!boosted){activate();if(boosted)gamepad.buzz(280,.8,1)}}
$('#pause').onclick=()=>state(2)
function restartMaster(){
 if(mode!==1||!['drift','tyres'].includes(race.value)||duo?.active||pit.active||rescue.active||document.querySelector('dialog[open]'))return
 holdDrive()
 checkCar(restartDrive,goOn)
}
function restartDrive(){
 // Close the unfinished attempt locally without submitting it to the board.
 endRun(0)
 soundState(2);gamepad.clear();straighten()
 x=points=lapTime=lastLap=laps=0
 clearTimeout(noticeTimer);lastKind='';lastCallTime=-30;lastReadout=''
 resetRound()
 if(race.value==='tyres')spawnLot()
 state(1);showTelemetry();judgeFrame(0)
 last=performance.now()
 $('#masterRestart').blur()
}
$('#masterRestart').onclick=restartMaster
function exitToMenu(){
 keepDamage()
 if(season.active)return returnCareer()
 if(!duo?.active&&(mode===1||mode===2))finishRank()
 record();straighten();x=z=points=lapTime=lastLap=laps=0;state(0);learnFromDrive();step(0)
}
$('#backMenu').onclick=()=>{
 if(!duo?.active)return exitToMenu()
 if(mode===1)state(2)
}
$('#duelExit').onclick=()=>{if(duo.active&&mode===2)exitToMenu()}
$('#duelTune').onclick=openCustoms
$('#duelOptions').onclick=()=>$('#optionsBtn').click()
window.onkeydown=e=>{
 if($('#career').open||e.target.id==='careerOpen'&&['Enter','Space'].includes(e.code))return
 if(e.target.closest?.('#duelPit')&&['Space','Enter'].includes(e.code))return
 if($('#campaign').open||e.target.id==='rescue')return
 if($('#pitStop').open||$('#tow').open)return
 if($('#cupPod').open||$('#cupList').open||e.target.closest?.('#cupBar')&&['Space','Enter'].includes(e.code))return
 if(e.target.closest?.('#cbPanel')||e.target.closest?.('#cbBar')&&['Space','Enter'].includes(e.code))return
 if($('#duoDialog').open||e.target.id==='duoOpen'&&['Enter','Space'].includes(e.code))return
 if($('#steerEditor').open||$('#gpPanel').open)return
 if($('#cinema').open||['rpOpen','rpFinish'].includes(e.target.id)&&['Space','Enter'].includes(e.code))return
 if(story.open||e.target.closest?.('#creator,#garageBadge')&&['Space','Enter'].includes(e.code))return
 if($('#ranking').open||e.target.id==='records'&&['Space','Enter'].includes(e.code))return
 if($('#edition').open){if(e.code==='Escape')e.preventDefault();return}
 if($('#gallery').open||e.target.closest?.('#films,#igProfile')) {
  if($('#gallery').open||['Space','Enter'].includes(e.code))return
 }
 if($('#customs').open||setup.open||$('#workshop').open)return
 if(mode===4){if(e.code==='Escape'||e.code==='KeyR')$('#backMenu').click();return}
 if(mode===3){
  if(e.code==='Space'||e.code==='Enter'){e.preventDefault();launch()}
  else if(e.code==='Escape'||e.code==='KeyR')$('#backMenu').click()
  else keys[e.code]=true
  return
 }
 if(e.target.tagName==='SELECT'&&!mode&&!['KeyW','KeyR'].includes(e.code))return
 if(panel.open){if(e.code==='KeyG'&&!e.repeat)panel.close();return}
 if(!e.repeat&&/^Digit[1-9]$/.test(e.code))selectCar(Number(e.code.slice(-1))-1)
 if(e.code==='KeyT'&&mode===1&&['drift','tyres'].includes(race.value)&&!duo?.active){if(!e.repeat)restartMaster();return}
 if(!e.repeat&&e.code==='KeyB'&&mode===1&&!season.active)activate()
 if(mode===1&&e.code==='KeyU'&&!document.querySelector('dialog[open]')){
  if(!e.repeat)setClean(!cleanView)
  return
 }
 if(e.target===hudButton&&['Enter','Space'].includes(e.code))return
 if(!e.repeat&&e.code==='KeyV'&&realistic){vectors.checked=!vectors.checked;vectors.onchange()}
 if(!e.repeat&&e.code==='KeyH')aid.click()
 if(!e.repeat&&e.code==='KeyF'&&mode===1){straighten(true);lapTime+=2}
 if(!e.repeat&&e.code==='KeyC')$('#view').click()
 if(!e.repeat&&e.code==='KeyK'&&mode===1&&onDuty())$('#beacon').click()
 if(!e.repeat&&e.code==='KeyJ'&&!renderer.cpu&&mode===1){$('#compare').click();return}
 if(!e.repeat&&e.code==='KeyT'&&duo.active&&!document.querySelector('dialog[open]')){
  if(mode===1)state(2)
  if(mode===2)openCustoms()
  return
 }
 if(!e.repeat&&e.code==='KeyG'){$('#optionsBtn').click();return}
 if(['Space','ArrowLeft','ArrowUp','ArrowDown','ArrowRight','Enter'].includes(e.code))e.preventDefault()
 if(!e.repeat){
 if(e.code==='KeyP'||e.code==='Escape'){if(mode)state(mode===1?2:1)}
 if(mode!==1&&['Enter','KeyW','ArrowUp'].includes(e.code)){openSetup();return}
 if(e.code==='KeyN')$('#nextSong').click()
 if(e.code==='KeyM')radio.click();if(e.code==='KeyL')$('#lights').click();if(mode&&e.code==='KeyR')$('#backMenu').click()
 }keys[e.code]=true
}
window.onkeyup=e=>keys[e.code]=false
// Mobile browsers can blur a visible window during a multi-touch gesture.
// Only hiding the document should interrupt touch driving.
window.onblur=()=>{keys={}}
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden)return
 if(mode===3)$('#backMenu').click()
 else if(mode===1&&!pit.active)state(2)
})
const gamepad=controller((id,on)=>{
 if(id==='talk')duo?.padTalk(on)
 if(id==='pause')state(mode===1?2:1)
 if(id==='launch')launch()
 if(id==='reset'){straighten(true);lapTime+=2}
 if(id==='power'){$('#boost').click()}
 if(id==='view'||id==='lights')$('#'+id).click()
})
const gp=gamepad.out
const pad=$('#pad'),pedals=new Map()
configureSteering(arrows,steerChoice)
const heldPedal=key=>pedals.has(key)||(key==='KeyW'&&lever===1)||(key==='KeyS'&&lever===-1)||(key==='KeyW'?gp.gas:key==='KeyS'?gp.brake:key==='Space'?gp.hand:key==='ShiftLeft'?gp.clutch:false)
pad.addEventListener('touchstart',e=>{
 if(mode===1&&e.cancelable)e.preventDefault()
},{passive:false})
document.querySelectorAll('#pad [data-k]').forEach(b=>{
 const key=b.dataset.k
 b.onpointerdown=e=>{
  if(mode!==1||e.button!==0||pedals.has(key))return
  e.preventDefault()
  b.setPointerCapture(e.pointerId)
  pedals.set(key,e.pointerId)
  b.classList.add('on')
 }
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>{
  if(pedals.get(key)!==e.pointerId)return
  pedals.delete(key)
  b.classList.remove('on')
 }
})
window.oncontextmenu=e=>e.preventDefault()
function updateLights(){
 const button=$('#lights'),night=lampsNeeded()
 if(!night)high=false
 button.hidden=button.disabled=!night
 button.classList.toggle('on',high)
 button.setAttribute('aria-pressed',String(high))
}
$('#lights').onclick=()=>{high=!high;updateLights()}
let renderer
try{renderer=new T.WebGLRenderer({canvas:$('#world'),antialias:false,alpha:true,powerPreference:'high-performance'})}catch(e){renderer=software()}
// The last pass of the game draws into this one, see PostFXPipeline.
const upscaler=renderer.cpu?null:renderer.output=new Upscaler(renderer)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(70,1,.06,280)
const center=s=>14*sin(s/45)+21*sin(s/73)+5*sin(s/26),slope=s=>(center(s+1)-center(s-1))/2
const graphics=new VisualSettings(matchMedia('(pointer:coarse)').matches),fx=graphics.fx,panel=$('#settings')
// A save moved from another device brings that device's profile along.
if(graphics.pick==='auto'&&graphics.state.profile!==autoProfile())graphics.chooseAuto(autoProfile())
let inside=graphics.inside,resume=false
const labels=['Tekstury proceduralne','Mapy normalnych','Chropowatość powierzchni','Okluzja otoczenia · GTAO','Niebo HDRI','Miękkie cienie · PCSS','Odbicia na drodze','Rozpraszanie podpowierzchniowe','Cząsteczki · deszcz, śnieg i rozbryzgi','Światło wolumetryczne','Rozmycie ruchu','Korekcja barw','Poświata świateł · Bloom','Dym opon','Relief poboczy i tarki','Drzewa fraktalne','Maski roślinności','Przepływ wody · Flow Map']



const hdBox=$('#hdCar'),fpsBox=$('#fpsOn'),fps=$('#carFps')
for(const input of [hdBox,fpsBox]){
 try{input.checked=localStorage['beta_'+input.id]!=='off'}catch{}
 input.onchange=()=>{
  try{localStorage['beta_'+input.id]=input.checked?'on':'off'}catch{}
  fps.hidden=!fpsBox.checked
  if(input===hdBox)loadBody(activeCar)
  resetFrames()
 }
}
fps.hidden=!fpsBox.checked
const autoSize=new Pace()
// Share of the screen's resolution drawn in 3D; never below half.
const sceneScale=()=>graphics.auto?Math.max(Math.min(graphics.scale,.5),graphics.scale*autoSize.scale):graphics.scale
const ab=[{n:0,ms:0},{n:0,ms:0}]
function compareStats(){
 $('#abStats').textContent=ab.map((s,i)=>(i?'2.0 ':'Klasyczna ')+(s.ms?(s.n*1000/s.ms).toFixed(1):'—')+' FPS').join('  /  ')
}
function changeGraphics(clear=true){
 if(clear){for(const s of ab)s.n=s.ms=0;autoSize.reset()}
 autoSize.calm();resetFrames();resize();reflectUI()
}
const stats=[{n:0,ms:0},{n:0,ms:0}]
let since=0,count=0
function resetFrames(){
 since=count=0
 fps.textContent=(hdBox.checked?'CCG':'STD')+' · — FPS'
}
function frameRate(now){
 if(mode!==1||(!fpsBox.checked&&!graphics.auto)||document.hidden){
  since=count=0
  fps.hidden=true
  return
 }
 fps.hidden=!fpsBox.checked
 if(!since){resetFrames();since=now;return}
 count++
 const ms=now-since
 if(ms<1000)return
 const rate=count*1000/ms
 if(!renderer.cpu){
  const sampleAB=ab[+graphics.next]
  sampleAB.n+=count;sampleAB.ms+=ms
  compareStats()
  if(graphics.auto && !$('#cinema').open){
   if(autoSize.second(rate,upscaler.active)){resize();reflectUI()}
  }
 }
 const sample=stats[+hdBox.checked]
 sample.n+=count;sample.ms+=ms
 fps.textContent=(hdBox.checked?'CCG':'STD')+' · '+(renderer.cpu?'':graphics.next?'2.0 · ':'1.0 · ')+Math.round(rate)+' FPS'+(graphics.auto&&!renderer.cpu?' · '+Math.round(sceneScale()*100)+'%':'')
 $('#carStats').textContent=(renderer.cpu?'CPU':'WebGL')+' · Średnia z jazdy · '+stats.map((s,i)=>(i?'CCG ':'STD ')+(s.ms?(s.n*1000/s.ms).toFixed(1)+' FPS':'—')).join(' / ')
 since=now;count=0
}
resetFrames()
const hot=renderer.cpu?null:new HotEffects(scene)
const ground=renderer.cpu?null:new GroundMarks(scene)
const winterFX=renderer.cpu?null:winter(scene,camera,renderer,graphics,hdBox.checked),material=winterFX?.material
const stages=new Map(),routeIds=['original','aspal','sudety']
// SUDETY 2.0 lives in its own modules, loaded when that route is first chosen
// and disposed when another one is, so it costs the other tracks nothing.
let sudety=null,sudetyJob=0
const newSudety=()=>!!sudety?.ready&&!trackMode&&graphics.next
function sudetyRoute(){
 if(trackMode){sudetyJob++;sudety?.dispose();sudety=null;return}
 if(sudety||renderer.cpu||!graphics.next)return
 const job=++sudetyJob
 import('./src/sudety/SudetyWorld.js').then(async({SudetyWorld})=>{
  if(job!==sudetyJob)return
  const world=sudety=new SudetyWorld({scene,camera,renderer,settings:graphics,center,hidden:()=>[snow,vfx.strips,...winterFX.extras],extra:()=>[crash.art,...(ground?[ground.mesh]:[])]})
  await world.warm(winterFX.car)
  if(job===sudetyJob){world.ready=true;updateLights()}else world.dispose()
 }).catch(e=>{console.error('SUDETY 2.0',e);if(job===sudetyJob)sudety=null})
}
// Sparks, flames and wreckage of the remastered graphics; older settings keep theirs.
const richFX=()=>!!hot&&graphics.next
const lampsNeeded=(sky=weather())=>isDark(sky)||newSudety()&&!isSunny(sky)
const airyFX=()=>richFX()&&(trackMode||newSudety())
// A patrol car hidden right in front of the camera still burns its tyres.
const rivals=still=>[unit.car,duo.partner].filter(o=>o?.userData.sample&&(o.visible||!still&&o===unit.car&&unit.time&&chasing())).map(o=>({x:o.position.x,z:o.position.z,yaw:-o.rotation.y,v:o.userData.sample.speed||0,car:o.userData.sample,motion:o.userData.sample}))
let flameAt=-9
// Indicators, hazard lights and hot discs. Shown only: nothing here reaches the ride.
const signs=new CarSignals(),others=new Map()
const signsOf=o=>others.get(o)||others.set(o,new CarSignals()).get(o)
const seen=()=>[unit.car,duo.partner].filter(o=>o?.userData.sample)
function readSignals(c){
 const hand=!!(keys.Space||heldPedal('Space'))
 if(c.resetCar){signs.reset();for(const s of others.values())s.reset()}
 const now=performance.now()
 signs.step(1/60,{speed:c.speed,steer:(c.wheelAngles[0]+c.wheelAngles[2])/2,slip:c.slip,drifting:!!c.drifting,hand,foot:!hand&&!!brakeLights(),reverse:c.reverse,dead:!!c.crash?.dead,hit:Number(/(\d+) km\/h/.exec(c.hitRecord||'')?.[1])||0},now)
 for(const o of seen()){
  const q=o.userData.sample
  signsOf(o).step(1/60,{speed:q.speed,steer:o===unit.car?0:(q.wheelAngles[0]+q.wheelAngles[2])/2,slip:q.slip,drifting:!!q.drifting,foot:!!q.brake,reverse:q.reverse},now)
 }
}
const shownOn=(o)=>{const s=signsOf(o);return {bits:o===unit.car?0:s.lit(),heat:s.heat}}
function drawSignals(own,pose,other,hidden,dark){
 const car=winterFX?.car,rich=richFX()
 telltale.bits=rich?own.bits:0
 car?.userData.signal?.(rich?own.bits:0,rich?own.heat:null)
 for(const o of seen()){
  const s=other||shownOn(o)
  o.userData.signal?.(rich?s.bits:0,rich?s.heat:null)
  if(rich&&s.bits&&o.visible)hot.blink(s.bits,[o.position.x,0,o.position.z,-o.rotation.y],o.userData.blinkers,o.position.y+(o.userData.drop||0),o.userData.sample.crash?.lamps||0,dark)
 }
 if(rich&&own.bits&&!hidden&&car.userData.ccg)hot.blink(own.bits,pose,car.userData.blinkers,(newSudety()?car.position.y:0)+(car.userData.drop||0),carState.crash?.lamps||0,dark)
}
// Wheels by number: 0, 1 left front and rear, 2, 3 right. A tyre of the wear
// mode that has just burst is flat like one torn in a crash.
const tyresOf=c=>{
 const wear=c.rearWear||[0,0],hot=(c.rearTemp||[24,24]).map(q=>min(1,max(0,(q-75)/110)))
 return {flat:(c.crash?.flat||0)|(c.fail?.torn||0),rims:c.fail?.torn?c.fail.rims.slice():null,bare:c.fail?.bare||0,wear:[0,wear[0],0,wear[1]],hot:[0,hot[0],0,hot[1]]}
}
// Coolant and torn rubber left on the road; read from the ride, shown only.
const snowyRoad=(sky=weather())=>!trackMode&&isSnowy(false,sky)
function markRoad(own,c){
 if(!ground)return
 ground.tick()
 ground.step('own',{...own,v:c.speed*(c.reverse?-1:1),slip:c.slip,flat:tyresOf(c).flat,bare:c.fail?.bare||0,leak:!!c.crash?.leak||c.fail?.boil!=null,off:c.sandMask||0,snowy:snowyRoad()})
 const patrol=unit.car,q=patrol.userData.sample
 if(q&&(patrol.visible||unit.time&&chasing()))ground.step('patrol',{x:patrol.position.x,z:patrol.position.z,yaw:-patrol.rotation.y,v:q.speed||0,slip:q.slip,flat:q.crash?.flat||0,leak:!!q.crash?.leak,off:0,snowy:snowyRoad()})
}
const standing=()=>{const p=lot||road(z,x);return {x:p[0],z:p[2],yaw:p[3]+angle}}
function drawTyres(own,now,sky=weather(),pose=standing(),stop=!!brakeLights()){
 const rich=richFX()
 winterFX?.car.userData.rubber?.(rich?own:null)
 for(const o of seen())o.userData.rubber?.(rich?{flat:o.userData.sample.crash?.flat||0}:null)
 ground?.show(rich,now,snowyRoad(sky),lampsNeeded(sky)?{...pose,high,stop}:null)
}
function drawFlame(age,pose,hidden){
 if(!richFX())return
 const car=winterFX.car
 if(!hidden)hot.flame(age,pose,car.userData.tips,newSudety()?car.position.y:0,!!carState.setup?.turbo)
 hot.commit()
}
function drawSudety(pose){
 sudety.enter()
 sudety.sync([...chunks].map(([n,m])=>[n,m.userData]))
 sudety.draw({car:winterFX.car,unit:lightSource(),others:[unit.car,duo.partner].filter(Boolean),rivals:rivals(pose.still),golf:!!models[activeCar].golf,x,...pose})
}
function selectRoute(id,reset=true){
 if(id!=='original'&&race.value==='tyres')race.value='free'
 route=id
 trackMode=id!=='sudety'
 offerModes();offerWeather()
 const original=id==='original'
 useOriginal(original)
 if(stage?.mesh)stage.mesh.visible=false
 if(trackMode){
  if(!stages.has(id)){
   const built=circuit(material)
   stages.set(id,built)
   if(built.mesh)scene.add(built.mesh)
  }
  stage=stages.get(id)
  if(stage.mesh)stage.mesh.visible=true
  lapKey=(original?'aspal920Lap':'aspalLap')+(realistic?'Pro':easy?'Easy':'')
  lapBest=0
  try{lapBest=Number(localStorage['beta_'+lapKey])||0}catch{}
  $('#preview div').textContent=lapLength+' M  /  BETON  /  12 M'
  mapDraw($('#layout'),startLine)
  mapDraw($('#routeMap'),startLine)
 }
 for(let m of chunks.values())m.visible=!trackMode
 sudetyRoute()
 showLocation()
 for(const key of routeIds){
  $('#'+key).classList.toggle('on',key===id)
  $('#'+key).setAttribute('aria-pressed',String(key===id))
 }
 $('#lap').hidden=$('#preview').hidden=$('#venue').hidden=$('#routeMap').hidden=!trackMode
 if(reset)$('#backMenu').click()
}
for(const id of routeIds)$('#'+id).onclick=()=>selectRoute(id)
function reflectUI(){
 $('#ngPanel').hidden=!!renderer.cpu
 $('#compare').textContent=graphics.next?'GRAFIKA 2.0  ⇄  Pokaż klasyczną':'KLASYCZNA  ⇄  Włącz 2.0'
 $('#compare').setAttribute('aria-pressed',String(graphics.next))
 $('#adaptive').checked=graphics.auto
 $('#upscale').checked=graphics.upscale
 $('#renderScale').value=String(graphics.render)
 $('#sharp').value=Math.round(graphics.sharp*100);$('#sharp').disabled=!graphics.upscale;$('#sharpValue').textContent=Math.round(graphics.sharp*100)+'%'
 $('#upscaleNote').hidden=!autoSize.plain
 compareStats()
 $('#view').textContent=inside?'Z ZEWN.':'KABINA'
 document.querySelectorAll('#options input').forEach((e,i)=>{
  e.checked=!!fx[i]
  if(i>=14)e.disabled=!graphics.next
  if(flags[i]==='planar')e.disabled=!graphics.getProfileConfig().planar
 })
 document.querySelectorAll('#profiles button').forEach(e=>{const on=e.dataset.profile===(graphics.pick==='auto'?'AUTO':graphics.state.profile);e.classList.toggle('on',on);e.setAttribute('aria-pressed',String(on))})
 $('#details').textContent=renderer.cpu?'Tryb uproszczony. Wszystkie efekty graficzne wymagają WebGL. Sprawdź akcelerację sprzętową przeglądarki.':(graphics.pick==='auto'?'AUTO · ':'')+graphics.state.profile+(graphics.pick==='auto'&&learned().base&&learned().base!==graphics.state.profile?' (po jeździe, pomiar '+learned().base+')':'')+(graphics.custom?' · własne':'')+' · obraz '+Math.round(sceneScale()*100)+'% · '+(fx[5]?'cienie '+winterFX.lighting.shadowSize+' px':'bez cieni')+' · '+(fx[6]?'odbicia '+Math.round(graphics.state.mirrorScale*100)+'%':graphics.state.reflections==='env'?'odbicia otoczenia':'bez odbić')
 if(graphics.inside!==inside)graphics.set('inside',inside)
}
const choose=renderer.cpu?garage(null):null
let fallbackCar,activeCar=starterId
function loadBody(id){
 soundCar(id,settings(id))
 if(choose)fallbackCar=choose(id,hdBox.checked)
 else winterFX.select(id,hdBox.checked)
}
function showLocation(){
 $('#location').textContent=(route==='original'?'/// ASPAL ORYGINALNY  /  TOMASZOWO':trackMode?'/// TOR ASPAL  /  TOMASZOWO':'/// SUDETY  /  NOCNY RAJD')+'  /  '+(models[activeCar].brand||'BMW')+' '+models[activeCar].name
}
function selectCar(id,preview=true){
 if(mode!==0||!models[id])return
 activeCar=id;carState.setup=settings(id);refreshPower();record()
 slider.classList.toggle("adapt",id===5)
 if(preview&&models[id].pilot){const driver=$('#pilot');driver.value=models[id].pilot;driver.onchange()}
 loadBody(id)
 if(preview&&inside){inside=false;reflectUI()}
 showLocation()
 eachCar((button,i)=>button.setAttribute('aria-pressed',String(i===id)))
 try{localStorage.beta_dryftemCar=String(id)}catch{}
}
eachCar((button,id)=>{
 button.onclick=()=>{
  if(mode!==0)return
  selectCar(id)
 }
})
try{const id=Number(localStorage.beta_dryftemCar);if(Number.isInteger(id)&&models[id]&&earned(id))activeCar=id}catch{}
window.addEventListener('aspalCar',e=>{
 if(mode===0&&[9,10].includes(e.detail)&&earned(e.detail)){
  selectCar(e.detail)
  openSetup()
 }
})
selectCar(activeCar,false);refreshPower()
try{
 if(activeCar===starterId&&!localStorage.beta_dryftemPilot){
  const driver=$('#pilot');driver.value='maniek';driver.onchange()
 }
}catch{}
$('#view').onclick=()=>{inside=!inside;reflectUI()}
$('#optionsBtn').onclick=()=>{resume=mode===1;if(resume)state(2);panel.showModal()}
panel.onclose=()=>{
 if(!resume||mode!==2)return
 resume=false
 const introPanel=$('#summer')
 if(introPanel.open)introPanel.addEventListener('close',()=>state(1),{once:true})
 else state(1)
}
if(renderer.cpu){$('#profiles').style.display='none'}else{
 $('#compare').onclick=()=>{graphics.set('next',!graphics.next);changeGraphics(false);sudetyRoute();updateLights()}
 $('#upscale').onchange=e=>{graphics.set('upscale',e.target.checked);changeGraphics()}
 $('#renderScale').onchange=e=>{graphics.set('render',e.target.value);changeGraphics()}
 $('#sharp').oninput=e=>{graphics.set('sharp',e.target.value/100);resize();reflectUI()}
 $('#adaptive').onchange=e=>{graphics.set('auto',e.target.checked);changeGraphics()}
 labels.forEach((name,i)=>{let l=document.createElement('label');l.innerHTML=name+'<input type="checkbox">';l.onchange=e=>{graphics.set(flags[i],e.target.checked);changeGraphics()};$('#options').append(l)})
 document.querySelectorAll('#profiles button').forEach((e,i)=>e.onclick=()=>{
  if(e.dataset.profile==='AUTO'){graphics.chooseAuto(autoProfile());graphics.set('auto',true)}
  else{graphics.pick='manual';graphics.setProfile(e.dataset.profile)}
  graphics.set('next',true);changeGraphics()
 })
 $('#askGfx').checked=asksAtStart()
 $('#askGfx').onchange=e=>askAtStart(e.target.checked)
 const help=gpuHelp()
 if(help)$('#profiles').after(help)
}
reflectUI()
const chunks=new Map()
function chunk(n){
 const poles=[],trees=[],oldPos=[],oldRgb=[]
 let pos=[],rgb=[]
 function tri(a,b,c,col){pos.push(...a,...b,...c);rgb.push(...col,...col,...col)}
 function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
 for(let i=n*40;i<n*40+40;i++){
 let point=(s,x,y)=>[center(s)+x,y,-s]
 function strip(a,b,y,h,c){quad(point(i,a,y),point(i,b,h),point(i+1,b,h),point(i+1,a,y),c)}
 strip(-4.6,4.6,0,0,[.46,.54,.64])
 for(let q of [-3,-1.35,1.35,3]){
 let offset=.13*sin(i/9+q)
 strip(q+offset-.24,q+offset+.24,.006,.006,[.32,.39,.5])
 }
 if(i===1000)for(let k=0;k<16;k++)strip(-4.6+k*.575,-4.6+(k+1)*.575,.015,.015,k%2?[1,1,1]:[.03,.03,.03])
 if(i%7<3)strip(-.052,.052,.009,.009,[.87,.85,.67])
 for(let sign of [-1,1]){
 let a=sign*4.6,b=sign*5.8
 strip(a,b,0,.49,[.88,.93,1]);strip(b,sign*85,.49,.5,[.75,.87,.96])
 if(i%12===0){
 let u=sign*4.78; poles.push(pole("słupek",center(i)+u,-i,.1))
 for(let [y,h,col] of [[0,.78,[.95,.96,1]],[.78,1.08,[.08,.09,.13]],[1.08,1.16,[1,1,1]],[.86,1,[2,.35,.1]]]){
 let j=y===.86?i-.015:i
 quad(point(j,u-.09,y),point(j,u+.09,y),point(j,u+.09,h),point(j,u-.09,h),col)
 }}
 let r=i*sign+9001
 if(rnd(r)<.46)continue
 let X=center(i)+sign*(8+15*rnd(r+4)),Z=-i,h=5+11*rnd(r+3)
 trees.push([X,Z,h,r]);const start=pos.length
 function ring(y,r,j){return [X+cos(j*PI/3)*r,y,Z+sin(j*PI/3)*r]}
 for(let j=0;j<6;j++){
 quad(ring(.3,.18,j),ring(.3,.18,j+1),ring(3,.13,j+1),ring(3,.13,j),[.14,.12,.12])
 for(let m=0;m<5;m++){
 let y=1.3+h*m*.156,w=h*(.216-.031*m),k=.51+.33*rnd(j+m+r),snow=[k*.88,k*.96,k]
 let tip=[X,y+.34*h,Z]
 tri(ring(y,w,j),ring(y,w,j+1),tip,[.065,.14,.195])
 tri(ring(y+h*.045,w*.91,j),ring(y+h*.065,w*.93,j+1),[X,y+h*.36,Z],snow)
 }}
 oldPos.push(...pos.splice(start));oldRgb.push(...rgb.splice(start))
 }
 }
 const base=pos.length/3
 pos.push(...oldPos);rgb.push(...oldRgb)
 let geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 let mesh=new T.Mesh(geo,material);mesh.renderOrder=1;forest(mesh,base,trees,true);mesh.userData.posts=poles;mesh.userData.trees=trees;mesh.userData.obstacles=poles.concat(trees.map(([x,z])=>pole("drzewo",x,z,.16)));scene.add(mesh);chunks.set(n,mesh)
}
let flakes=new Float32Array(4200),snowGeo=new T.BufferGeometry()
snowGeo.setAttribute('position',new T.BufferAttribute(flakes,3))
let snow=new T.Points(snowGeo,new T.PointsMaterial({color:0xe6f4ff,size:.043,transparent:true,opacity:.75}))
snow.castShadow=snow.receiveShadow=false
snow.frustumCulled=false;scene.add(snow)
// Points grow with the canvas, so they are set back to the size of the picture.
const pointSizes=[snow,winterFX?.extras[0]].filter(Boolean).map(o=>[o,o.material.size])
function fitPicture(w,h,on){
 upscaler.configure(W,H,w,h,{on,sharp:graphics.sharp})
 for(const [o,size] of pointSizes)o.material.size=size*upscaler.points
}
function resize(){
 const ultra=['ULTRA','EXTREME','CINEMATIC'].includes(graphics.state.profile)
 let r=min(devicePixelRatio,ultra?2:1.5,(ultra?3840:1920)/innerWidth)
 W=c.width=Math.round(innerWidth*r);H=c.height=Math.round(innerHeight*r)
 const scale=renderer.cpu?1:sceneScale()
 const w=Math.max(1,Math.round(W*scale)),h=Math.max(1,Math.round(H*scale))
 if(upscaler)fitPicture(w,h,graphics.upscale&&!autoSize.plain);else renderer.setSize(w,h,false)
 winterFX?.resize(w,h);sudety?.resize();camera.aspect=W/H;camera.fov=W<H?90:68;camera.updateProjectionMatrix()
 $('#world').style.background='radial-gradient(circle at 63% 19%,#f2fcff 0 1.6%,#91c3ef66 1.8%,transparent 13%),linear-gradient(#030a1e,#2a466c 44%)'
}
window.onresize=()=>{if(!$("#cinema").open)resize()};resize()
// PRO also counts incidental spins for scoring. Frame only deliberate donuts,
// using the Classic launch signal and entry/exit rates at the physics timestep.
function followView(car,change,dt){
 const tight=car.spinningInPlace&&!car.reverse
 const prev=car.viewCircle||0
 car.viewCircle=realistic
  ?prev+((tight?1:0)-prev)*(1-exp(-dt*(tight?5:10)))
  :car.circle
 // PRO slip wraps at +/- pi, and is unreliable at a standstill.
 // Preserve normal drift angles, fading out the look-ahead when sliding backwards.
 if(realistic){
  const slip=car.slip*clamp((PI-abs(car.slip))/(PI-1.62),0,1)*clamp(car.speed/2,0,1)
  car.viewSlip=slip
 }else car.viewSlip=car.slip
 turnHead(car,dt,driftLook.checked)
 car.cam-=change
 const cameraError=delta(car.heading-car.viewSlip*.75,car.cam)
 car.cam+=clamp(cameraError,-.36,.36)*(1-exp(-dt*9))*(1-car.viewCircle)**3
}
const chase=new ChaseCam()
// Outside view only: the weight of the camera. The still picture option turns it off.
function chaseWeight(heading,spin){
 const fov=W<H?90:68
 if(inside||mode!==1||intro>=0||calmView.checked)return chase.rest(camera,fov)
 const own=newSudety()
 if(own&&chase.kicked)chase.rest(camera,fov)
 chase.apply(camera,{t,v,yawRate:carState.yaw,heading,spin,fov,lens:!own})
}
function frameSpin(worldYaw,spin){
 const c=carState
 if(inside||spin<.001)return
 const tangent=worldYaw-c.slip
 const radius=spin**2*clamp(v*c.yaw/(c.yaw*c.yaw+.35),-2,2)
 camera.position.x+=radius*cos(tangent)
 camera.position.z+=radius*sin(tangent)
}
function brakeLights(){
 return (keys.Space||heldPedal('Space'))||(carState.reverse?(keys.KeyW||keys.ArrowUp||heldPedal('KeyW')):(keys.KeyS||keys.ArrowDown||heldPedal('KeyS')))
}
const yard=tyreYard(scene,tyreHit)
const race=$('#race'),sky=$('#weather'),introBox=$('#introOn')
const chasing=()=>race.value==='police'||race.value==='night'
const weather=()=>race.value==='night'?'night':sky.value
let intro=-1,runtime=0,turnSum=0
let lot=null,untimed=false,lotDistance=0
// The mountain road has no yard, jury or laps: only a free ride and the chase.
const allModes=[...race.options].map(o=>[o.value,o.textContent]),sudetyModes=[['free','Swobodna jazda w zakrętach'],['police','Pościg policyjny']]
function offerModes(){
 const list=trackMode?allModes:sudetyModes,now=race.value
 race.replaceChildren(...list.map(([id,name])=>new Option(name,id)))
 race.value=list.some(([id])=>id===now)?now:now==='night'?'police':'free'
 setup.classList.toggle('sudety',!trackMode)
}
let chainsAsked=false,struggling=0
// Each route names its own conditions; the one chosen before is kept where it exists.
function offerWeather(){
 const now=fitting(trackMode,sky.value)
 if(sky.dataset.before)sky.dataset.before=fitting(trackMode,sky.dataset.before)
 sky.replaceChildren(...skiesOf(trackMode).map(([id,name])=>new Option(name,id)))
 sky.value=now;chainsAsked=false
}
// Chains on the rear wheels, chosen in the menu or when the car cannot get going.
const chainBox=$('#chainsOn')
const snowChains=()=>chainBox.checked&&isSnowy(trackMode,weather())
function askChains(){
 chainsAsked=true;struggling=0
 holdDrive();gamepad.buzz(250,.6,.8)
 trouble.ask({
  title:'Nie zapomniałeś o czymś, Mordo!?',
  text:'Może łańcuchy na koła tylne, bo nigdzie nie pojedziesz xd',
  options:[['on','Zakładam łańcuchy','Tył trzyma dużo lepiej, ale trudniej o drift.'],['off','Jadę bez łańcuchów','Radzę sobie na śliskim.']],
 }).then(id=>{
  wakeVoice()
  if(id==='on')chainBox.checked=true
  if(mode===1)goOn()
 })
}
const lotStart=$('#lotStart')
function passDescription(){
 if(route==='original')return '576 m bez limitu czasu. Jedź przez pierwszy nawrót, na rozwidleniu w prawo. Meta za drugą czerwoną zoną. Wynik to drift, premie i jury.'
 return trackMode?'Jedno okrążenie 720 m bez limitu czasu. Liczą się drift, premie i jury.':'Odcinek 1 km bez limitu czasu. Zbieraj punkty za drift do mety.'
}
function resetPass(){
 const active=race.value==='drift',sprint=active&&route==='original'
 Object.assign(pass,{active,sprint,done:false,missed:false,moving:false,furthest:startLine,
  end:sprint?sprintFinish:trackMode?lapLength:1000,gate:0})
 stage?.showSprint(sprint)
}
function advancePass(oldZ){
 pass.moving=false
 if(lot||carState.reverse||z<=oldZ||pass.done||pass.missed)return false
 if(pass.sprint){
  // The main straight and the return leg overlap. Require both turns in order.
  if(short&&pass.gate<2){pass.missed=true;return false}
  if(!short&&z>=330&&z<370)pass.gate=1
  if(pass.gate===1&&!short&&z>=500&&z<570)pass.gate=2
  if(pass.gate===2&&short&&z>=630&&z<660)pass.gate=3
  if(!short&&z>640){pass.missed=true;return false}
  if(short&&z>=sprintFinish&&pass.gate!==3){pass.missed=true;return false}
 }else if(trackMode){
  if(z>=300&&z<400)pass.gate=1
  if(z>=pass.end&&!pass.gate){pass.missed=true;return false}
 }
 if(z>=pass.end&&oldZ<pass.end&&(!pass.sprint||short&&pass.gate===3))pass.done=true
 if(z<=pass.furthest)return false
 pass.furthest=z
 return pass.moving=true
}
function passLabel(){
 if(pass.sprint&&!short&&z>505)return 'W PRAWO ↱  ·  KRÓTKA PĘTLA'
 return Math.ceil(max(0,pass.end-z))+' m DO METY'
}
function spawnLot(){
 if(race.value==='tyres'){lot=[141,0,13,0];untimed=true;yard.reset(true);return}
 if(route==='original'&&!chasing()&&race.value!=='drift'&&lotStart.checked){
  lot=[141,0,1,0];untimed=true
 }
}
// Once outside a ribbon, integrate in world space until a lane is under the car again.
function moveLot(distance,bearing){
 lot[0]+=distance*sin(bearing);lot[2]-=distance*cos(bearing)
 lotDistance+=Math.abs(distance)
 const join=stage.rejoin(lot[0],lot[2])
 if(!join)return
 const [s,u,branch]=join
 base=(laps+(s<startLine?1:0))*lapLength
 shift+=z-(base+s)
 z=base+s;x=u;short=branch;lot=null
}
const tyreOrder=[1,3,0,2] // rear left/right then front left/right → mesh order
function sampleGround(car,dt){
 const [X,,Z,a]=lot||lane(z,x),yaw=a+car.heading
 const cs=cos(yaw),sn=sin(yaw),sky=realistic?weather():null
 let mask=0,count=0,grass=0
 car.ground=0
 car.jounce??=[0,0,0,0]
 car.damper??=[0,0,0,0]
 const freq=23+4*car.setup.spring
 for(let i=0;i<4;i++){
  const side=i%2?.8:-.8,back=i<2?1.37:-1.27
  const terrain=stage.surface(X+side*cs-back*sn,Z+side*sn+back*cs,true)
  const kind=terrain===3?0:terrain,w=tyreOrder[i]
  car.ground|=terrain<<(2*w)
  const target=terrain===3?.8+.2*sin(1.7*X+2.1*Z):0
  car.damper[w]+=dt*(freq*freq*(target-car.jounce[w])-1.36*freq*car.damper[w])
  car.jounce[w]=clamp(car.jounce[w]+dt*car.damper[w],-.12,1.1)
  if(realistic){
   car.surfaceGrip??=new Float64Array(4)
   car.surfaceGrip[tyreOrder[i]]=sky==='snow'?roadGrip(true,'snow'):kind===2?(isWet(sky)?.30:.45):kind===1?(isWet(sky)?.46:.60):isWet(sky)?.75:sky==='fog'?.94:1
  }
  if(kind===2)grass++
  if(kind){
   mask|=1<<i;count++
  }
 }
 car.frontBump=(car.jounce[0]+car.jounce[2])*.5
 car.rearBump=(car.jounce[1]+car.jounce[3])*.5
 car.sandMask=mask;car.sand=count/4;car.grass=grass/4
}
let short=false,base=0,shift=0,shortLaps=0,checkpoint=false
const trail=[]
function lane(s,u=0){return short?bypass(s-base,u):at(s,u)}
function takeFork(){
 const origin=short?base:Math.floor(z/lapLength)*lapLength
 if(pass.sprint&&!short&&z-origin<200)return
 // Remain on the bypass through the finish even where the lane surfaces merge.
 if(pass.sprint&&short&&z-origin>=640&&z-origin<=sprintFinish+1)return
 const change=junction(z-origin,x,short)
 if(!change)return
 const [next,offset,branch]=change
 if(short&&next<200&&checkpoint&&untimed){
  shortLaps++;checkpoint=false
 }
 // Keep patrol distance continuous and route the pursuing car down the
 // same branch. The old road frame remains usable behind the junction.
 if(chasing()){
  if(next>200&&short||next>640&&!short)trail.length=0
  else trail.push({end:z+shift,short,base,shift})
  if(trail.length>16)trail.shift()
 }
 shift+=z-origin-next
 base=origin;z=origin+next;x=offset;short=branch
}
function patrolRoad(s,u){
 if(route!=='original')return road(s,u)
 for(const segment of trail)if(s<segment.end&&s<z+shift-1e-6){
  const pos=s-segment.shift
  return segment.short?bypass(pos-segment.base,u):at(pos,u)
 }
 return lane(s-shift,u)
}
const road=(s,u)=>trackMode?lane(s,u):[center(s)+u,0,-s,Math.atan(slope(s))]
const unit=patrol(scene,patrolRoad,drawFallbackCar,$('#mirror')),vfx=effects(scene,g,camera,renderer.cpu)
for(const box of [vectors,loads,cabinG,driftLook,calmView,introBox,$('#sirenOn')]){
 try{const saved=localStorage['beta_'+box.id];box.checked=box===calmView&&!saved?matchMedia('(prefers-reduced-motion:reduce)').matches:box===cabinG||box===calmView?saved==='on':saved!=='off'}catch{}
 box.onchange=()=>{try{localStorage['beta_'+box.id]=box.checked?'on':'off'}catch{}}
}
function describe(){
 if(race.value==='night'&&!sky.disabled){sky.dataset.before=sky.value;sky.value='night'}
 if(race.value!=='night'&&sky.disabled)sky.value=sky.dataset.before||'default'
 sky.disabled=race.value==='night'
 updateLights()

 $('#info').textContent=chasing()?'Uciekaj 60 s lub zyskaj 105 m przewagi. Nie daj się zatrzymać!':
 race.value==='tyres'?'ASPAL Oryginalny · Rozbij stertę na placu! Bez punktów i limitu czasu. Ustaw opony ponownie przyciskiem lub klawiszem T.':
 race.value==='donuts'?'Masz 60 s na pełne obroty. Trzymaj gaz i skręt.':
 race.value==='drift'?passDescription():
 trackMode?'Żeby kręcić bączki, na małej prędkości trzymaj gaz i skręt.':'Wejdź w zakręt na ręcznym i utrzymaj poślizg.'
 const accessible=route==='original'&&!chasing()&&race.value!=='drift'
 $('#lotChoice').hidden=!accessible||race.value==='tyres'
 if(trackMode&&race.value==='free')$('#info').textContent='Z asystą trzymaj gaz po wejściu w drift. Skręt pogłębia kąt, odpuszczenie gazu prostuje auto. G na mapie to garaż.'
 if(trackMode)mapDraw($('#routeMap'),startLine,0,0,null,false,route==='original'&&race.value==='drift')
 $('#chainsChoice').hidden=!isSnowy(trackMode,weather())
 $('#rule').textContent=roadNote(trackMode,weather())||$('#info').textContent
 if(renderer.cpu) $('#world').style.filter=({hurricane:'brightness(.97) saturate(.83)',night:'brightness(.59) saturate(1.3)',thunder:'brightness(.5) saturate(.95)',drynight:'brightness(.59) saturate(1.3)',dry:'brightness(1.34) saturate(1.14)',day:'brightness(1.34) saturate(1.14)',sunset:'sepia(.26) saturate(1.28)',rain:'brightness(.81) saturate(.82)',snow:'brightness(1.17) saturate(.6)'})[weather()]||''
}
lotStart.onchange=describe
sky.onchange=()=>{chainsAsked=false;describe();if(sky.value==='thunder')warnFlashes()}
race.onchange=()=>{
 if(race.value==='tyres'&&route!=='original')selectRoute('original')
 describe()
}
function resetRound(){
 yard.reset(false);struggling=0
 resetPass();beginJudging();judge.reset();clipRound=null;lastClip=-10;$('#zoneNotice').hidden=true
 crash.reset()
 short=checkpoint=false;base=shortLaps=trail.length=0
 z=startLine;shift=-z
 lot=null;untimed=false;lotDistance=0
 traffic.reset();lightning.reset();freshStrike=null;glare.set(0);unit.reset(chasing()&&!renderer.cpu);vfx.reset();ground?.reset();intro=-1;runtime=turnSum=0
 $('#finish').hidden=$('#opening').hidden=true
 document.body.classList.remove('intro')
 $('#pursuit').hidden=$('#challenge').hidden=true
 describe()
}
function startRound(){
 if(mode===2){state(1);return}
 resetRound();spawnLot()
 if(!introBox.checked){state(1);return}
 intro=0;mode=3;keys={};document.body.classList.add('intro')
 $('#opening').hidden=false;$('#sceneTitle').textContent=''
 soundState(3);ignition(0)
}
function launch(){
 if(mode!==3)return
 intro=-1;$('#opening').hidden=true;document.body.classList.remove('intro')
 const held=keys;state(1);keys=held
}
$('#skip').onclick=launch
$('#retry').onclick=()=>{if(season.active)return returnCareer();$('#backMenu').click();checkCar(()=>{spawnLot();state(1)})}
$('#exitRace').onclick=()=>$('#backMenu').click()
function finish(msg){
 finishRank()
 state(4)
 $('#finish').hidden=false
 const box=$('#juryFinish'),scores=marks(card)
 box.hidden=pass.missed||!trackMode||chasing()||race.value==='donuts'
 if(!box.hidden){
  box.textContent='LINIA '+scores.line+'   ·   KĄT '+scores.angle+'   ·   STYL '+scores.style+'   /   JURY '+scores.total+' z 200'
  judgeCall(verdictCall(scores),true)
 }
 if(season.active){
  $('#careerResult').textContent=season.finish(Math.floor(points),scores,pass.done&&!pass.missed)
  $('#careerResult').hidden=false
  $('#retry').textContent='DO KARIERY  ❯'
 }
 $('#result').textContent=msg
 $('#summary').textContent=runtime.toFixed(1)+' s   /   '+Math.floor(points)+' pkt   /   '+turnSum+' × 360°'
}
function driveFrame(dt){
 const car=carState
 if(mode===3){
  intro+=dt;ignition(intro)
  const title=intro<3.12?'':intro<5?'<b>#</b>DRYFTEM<small>'+models[activeCar].name+' · '+(route==='original'?'ASPAL ORYGINALNY':trackMode?'TOR ASPAL':'SUDETY')+'</small>':intro<7.7?String(Math.ceil((7.7-intro)/.9)):'START!'
  if($('#sceneTitle').innerHTML!==title)$('#sceneTitle').innerHTML=title
  vfx.update(dt,lot||road(z,x),car,fx[13]&&car.setup.smoke?graphics.state.particles:0,false,intro>3.32&&intro<4.4)
  if(intro>=8.1)launch()
  return
 }
 runtime+=dt
 if(weather()==='hurricane'){
  stormAudio(gust(runtime))
  traffic.update(runtime,squirrelCall)
 }
 if(weather()==='thunder'){
  const {begun,clap}=lightning.step(dt)
  if(begun)freshStrike=begun
  if(clap)thunderClap(clap.near)
  stormRain(.055)
 }
 const carPose=lot?lot.slice():road(z,x);carPose[3]+=angle
 const gas=keys.KeyW||keys.ArrowUp||heldPedal('KeyW')
 const note=exhaustState(car,Number(gas)||0,dt)
 if(note.pop)bang(car,note.lift)
 const fire=car.setup.flame&&note.pop
 if(fire)flameAt=t
  vfx.update(dt,carPose,car,fx[13]&&car.setup.smoke?graphics.state.particles:0,fire&&!richFX(),false)
 const police=chasing()
 if(police){
  const result=unit.update(dt,z+shift,x,v,lot)
  unit.mirror(z+shift,x,lot?carPose:null)
  $('#distance').textContent=Math.ceil(60-runtime)+' s  ·  '+Math.round(unit.gap)+' m'+(unit.risk>0?' · GAZ!':'')
  $('#danger').style.width=unit.risk*100+'%'
  if(result){finish(result);return}
 }else if(race.value==='drift'){
  if(pass.missed){finish('Pominięto trasę');$('#summary').textContent=pass.sprint?'Na rozwidleniu skręć w prawo i przejedź drugi nawrót.':'Przejedź pełne okrążenie.';return}
  if(pass.done){
   const jury=trackMode?marks(card).total:0
   const driving=Math.floor(points)
   points=driving+jury
   finish(points+' pkt')
   $('#summary').textContent='META · '+runtime.toFixed(1)+' s · Jazda i premie '+driving+(trackMode?' + jury '+jury:'')+' pkt'
   return
  }
  $('#challenge').textContent=passLabel()
 }else if(race.value==='donuts'){
  $('#challenge').textContent=Math.ceil(60-runtime)+' s  ·  '+turnSum+' × 360°'
  if(runtime>=60){finish(turnSum+' × 360°');return}
 }
 soundFrame(car,dt,hardRoad(trackMode,weather()),police?unit:null,sirenNear())
}
function drawEffects(X,Z,a){
 beacons(X,Z)
 const opening=intro>=0
 if(unit.time)unit.car.visible=unit.car.position.distanceTo(camera.position)>3.45
 if(opening)film(camera,X,Z,a,intro,W<H)
 const lit=lampsNeeded()&&(!opening||intro>.8)
 if(fallbackCar)fallbackCar.userData.lights(lit)
 unit.car.userData.lights(lit)
 if(newSudety())return
 if(winterFX)winterFX.look(weather()==="default"?(trackMode?"day":"snow"):weather(),lightSource(),opening&&intro<.8)
 showLightning()
}
// Body-frame force vectors, shown in a small top-down inset.
function drawForces(c){
 const k=min(1,W/460,H/500)
 g.save();g.translate(W*.04,H*(W<H?.31:.44));g.scale(k,k)
 g.fillStyle='#061220e6';g.fillRect(0,0,144,157)
 g.strokeStyle='#8ba3b9';g.strokeRect(45,28,54,93)
 g.fillStyle='#f8b952';g.fillRect(51,30,42,5)
 for(let i=0;i<4;i++){
  const t=c.tyres[i],a=c.wheelAngles[i]
  g.save();g.translate(i<2?42:102,i%2?108:43);g.rotate(a)
  g.fillStyle='#fbfcff';g.fillRect(-5,-10,10,20)
  const n=Math.hypot(t.fx,t.fy)
  if(n>50){
   g.rotate(Math.atan2(t.fy,t.fx))
   const length=min(38,n/180)
   g.fillStyle=t.kappa*t.kappa+t.alpha*t.alpha>.04?'#ff8b45':'#38e9ca'
   g.fillRect(-1.5,-length,3,length)
   g.beginPath();g.moveTo(-5,-length);g.lineTo(0,-length-6);g.lineTo(5,-length);g.fill()
  }
  g.restore()
 }
 g.fillStyle='#fff';g.font='bold 11px monospace';g.textAlign='center'
 g.fillText('SIŁY OPON  ↑',72,15)
 g.fillText(Math.round(c.rpm)+' RPM  ·  '+c.gear+' BIEG',72,137)
 g.fillText(c.lock?'HYDRO':c.clutch<.1?'ROZŁĄCZONE':'LSD '+Math.round(abs(c.lsd))+' Nm',72,151)
 g.restore()
}
function cabinLoads(){
 if(mode===1&&carState.setup.shake){
  const rpm=revs(carState)
  camera.rotation.x+=sin(t*103)*.003*clamp((rpm-5100)/1800,0,1)
 }
 if(!inside||!realistic||!cabinG.checked||mode!==1||intro>=0)return
 camera.rotation.z+=clamp(carState.latG||0,-1.4,1.4)*.022
 camera.rotation.x+=clamp(carState.longG||0,-1.4,1.4)*.016
}
const cockpit=createCabin(),touchControls=matchMedia('(any-pointer:coarse), (max-width:760px)')
// Positive view yaw looks left in Three.js. Manual look takes priority.
function headYaw(){
 const manual=gp.look
 return (carState.headYaw||0)*(1-abs(manual))-manual*1.25
}
function driverView(X,Z,heading,bob=0){
 const offset=seatOffset(carState)
 camera.position.set(X+offset*cos(heading),1.32+bob+(carState.setup?.height||0)/100,Z+offset*sin(heading))
}
const cabinStyle=()=>activeCar===7?2:activeCar===8||activeCar===9||activeCar===11?1:activeCar===10?0:activeCar
function cabinSpec(){
 return {id:cabinStyle(),pilot:$('#pilot').value,pro:realistic,side:carState.setup?.rhd?-1:1,v8:!!carState.setup?.v8,art:cockpit,
  paint:carState.setup?.paint||'#'+models[activeCar].paint.toString(16).padStart(6,'0')}
}
function overlay(X,Z,a){
 const cabin=inside&&intro<0
 const windy=weather()==='hurricane'&&mode===1
 const air=windy?()=>hurricane(g,W,H,runtime):null
 if(cabin){
  const paint=carState.setup?.paint||'#'+models[activeCar].paint.toString(16).padStart(6,'0')
  if(newSudety()&&sudety.cabin||trackMode&&winterFX?.cabin){g.clearRect(0,0,W,H);air?.()}
  else cockpit(g,W,H,wheelView(carState,realistic),cabinStyle(),$('#pilot').value,t,realistic,high,paint,touchControls.matches,headYaw(),air)
 }else {g.clearRect(0,0,W,H);air?.()}
 vfx.paint([X,0,Z,a],carState,unit.car.visible?unit:null,weather(),cabin,intro,t,activeCar,!renderer.cpu&&graphics.next,fx[8],newSudety(),trackMode&&graphics.next&&!!winterFX)
 if(cleanView)return
 if(mode===1&&realistic&&loads.checked&&intro<0)drawLoads(g,carState,W,H)
 if(mode===1&&realistic&&vectors.checked&&carState.tyres)drawForces(carState)
}

function renderCircuit(){
 const spin=carState.viewCircle||0
 if(race.value==='tyres'&&!renderer.cpu)yard.paint()
 stage.animateFlags(t)
 const [X,,Z,yaw]=lot||lane(z,x),heading=yaw+carState.cam+gp.look*2.7
 let back=(W<H?6.6:5.7)+spin*1.15
 camera.rotation.order='YXZ'
 camera.position.set(X-back*sin(heading),2.65+spin*2.15,Z+back*cos(heading))
 frameSpin(yaw+angle,spin)
 camera.rotation.set(-.19-.24*spin,-heading,-vel*.002,'YXZ')
 if(inside){
 driverView(X,Z,yaw+angle);camera.rotation.set(-.058,-yaw-angle+headYaw(),-vel*.003,'YXZ')
 }else if(!mode&&W>H){
 camera.position.set(X+5.25,1.63,Z+2.55);camera.lookAt(X-.7,.98,Z+.68)
 }
 chaseWeight(heading,spin)
 drawEffects(X,Z,yaw+angle)
 if(mode===1)crash.shake(camera,carState)
 camera.rotation.x-=gp.pitch*(inside?.34:.24)
 cabinLoads()
 if(winterFX)winterFX.rivals=rivals()
 if(winterFX)winterFX.draw(X,-Z,yaw+angle,inside&&intro<0,v,steer,carState.slip,t,high,brakeLights(),snow,true,wheelView(carState,realistic),{spec:cabinSpec(),rpm:revs(carState),turn:wheelTurn(wheelView(carState,realistic)),calm:calmView.checked||!mode,x})
 else renderer.render(scene,camera)
 overlay(X,Z,yaw+angle)
 if(mode===1){
 mapDraw($('#minimap'),(z%lapLength+lapLength)%lapLength,x,angle,lot,short,pass.sprint)
 $('#clock').textContent=lot?(carState.off?'POBOCZE':lot[0]<0?'U ZIOMKA':'PLAC DRIFTU'):short?'KRÓTKA PĘTLA':untimed&&shortLaps?'PĘTLE  ·  '+shortLaps:untimed?'DO LINII STARTU':'OKR. '+(1+laps)+'  ·  '+timeText(lapTime)
 $('#pb').textContent=lot?turnSum+' × 360°  ·  '+Math.floor(lotDistance)+' m':short?'POWRÓT NA PROSTĄ':untimed?'POMIAR OD STARTU':lastLap&&lapTime<5?'OSTATNIE  '+timeText(lastLap):boosted||modified(carState.setup)?'TRENING':lapBest?'REKORD  '+timeText(lapBest):'DO METY  '+Math.ceil(startLine+(laps+1)*lapLength-z)+' m'
  if(race.value==='drift'){
  $('#clock').textContent='PRZEJAZD  ·  '+timeText(runtime)
  $('#pb').textContent=passLabel()
  if(season.active)$('#clock').textContent=season.target
 }
 if(race.value==='tyres'){
  $('#clock').textContent='ROZWAŁKA'
  $('#pb').textContent='PLAC  ·  '+Math.round(Math.hypot(X-141,Z+23))+' m'
 }
 if(duo.active)duo.paint(cleanView,airyFX())
 }
}
function updateChunks(){
 let n=Math.floor(z/40)
 for(let j=n-5;j<n+6;j++)if(!renderer.cpu&&!chunks.has(j))chunk(j)
 for(let [j,m] of chunks)if(j<n-5||j>n+5){scene.remove(m);m.traverse(o=>o.geometry?.dispose());chunks.delete(j)}
 const old=!trackMode&&!newSudety()
 for(const m of chunks.values())m.visible=old
}
function render(){
 const spin=carState.viewCircle||0
 carState.crash=crash.enabled()?condition(damageId()):null
 const p=lot||road(z,x)
 crash.draw(area(),crash.snapshot(),[p[0],0,p[2],p[3]+angle],carState.crash,mode===1||mode===2||mode===4)
 if(carState.fault||carState.crash?.dead||pit.active)signs.step(0,{dead:true})
 drawSignals({bits:signs.lit(),heat:signs.heat},[p[0],0,p[2],p[3]+angle],null,inside&&intro<0,lampsNeeded())
 drawTyres(tyresOf(carState))
 drawFlame(t-flameAt,[p[0],0,p[2],p[3]+angle],inside&&intro<0)
 if(sudety?.active&&!newSudety())sudety.leave()
 if(trackMode)return renderCircuit()
 updateChunks()
 let X=center(z)+x,dir=Math.atan(slope(z))+angle-headYaw()
 driverView(X,-z,Math.atan(slope(z))+angle,.009*sin(z*2))
 camera.rotation.order='YXZ';camera.rotation.set(-.054,-dir,-vel*.004)
 if(!inside){
 let back=(W<H?6.6:5.7)+spin*1.15,heading=Math.atan(slope(z))+carState.cam+gp.look*2.7
 camera.position.set(X-back*sin(heading),2.48+spin*2.15+.012*sin(z*2),-z+back*cos(heading))
 frameSpin(Math.atan(slope(z))+angle,spin)
 camera.rotation.set(-.178-.24*spin,-heading,-vel*.002,'YXZ')
 if(!mode&&W>H){
 camera.position.set(X-4.1,1.42,-z+4.05);camera.lookAt(X-1.42,1.02,-z-1.21)
 }
 }
 chaseWeight(Math.atan(slope(z))+carState.cam+gp.look*2.7,spin)
 if(!newSudety())for(let i=0;i<flakes.length;i+=3){
 let d=(rnd(i)*60+3600000-z%60)%60-30
 flakes[i]=X+((rnd(i+1)*54+t*.42)%54)-27
 flakes[i+1]=12-((rnd(i+2)*14+t*2.35)%14)
 flakes[i+2]=-z-d
 }
 snowGeo.attributes.position.needsUpdate=true
 drawEffects(X,-z,Math.atan(slope(z))+angle)
 if(mode===1)crash.shake(camera,carState)
 camera.rotation.x-=gp.pitch*(inside?.34:.24)

 cabinLoads()
 if(newSudety())drawSudety({X,z,yaw:Math.atan(slope(z))+angle,inside:inside&&intro<0,v,slip:carState.slip,t,high,brake:brakeLights(),motion:wheelView(carState,realistic),weather:weather(),spec:cabinSpec(),rpm:revs(carState),turn:wheelTurn(wheelView(carState,realistic)),calm:calmView.checked||!mode})
 else if(winterFX)winterFX.draw(X,z,Math.atan(slope(z))+angle,inside&&intro<0,v,steer,carState.slip,t,high,brakeLights(),snow,false,wheelView(carState,realistic))
 else renderer.render(scene,camera)
 overlay(X,-z,Math.atan(slope(z))+angle)
}
function winterArena(){
 const mid=Math.floor(z/40),objects=[]
 for(let n=mid-1;n<=mid+1;n++){
  const chunk=chunks.get(n)
  if(chunk)objects.push(...chunk.userData.obstacles)
 }
 return {objects,props:[],near:()=>objects}
}
let winterColliders,winterCell
function area(){
 if(trackMode)return stage.arena
 const cell=chunks.get(Math.floor(z/40))
 if(!winterColliders||cell!==winterCell){winterColliders=winterArena();winterCell=cell}
 return winterColliders
}
function roadAngle(s){return trackMode?lane(s)[3]:Math.atan(slope(s))}
const roadPosition=road
function step(dt){
 if(!dt){showTelemetry();return}
 const input=pit.active?0:steeringPointer!==null?analog:gp.turn||Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft))
 const gas=keys.KeyW||keys.ArrowUp||heldPedal('KeyW'),brake=keys.KeyS||keys.ArrowDown||heldPedal('KeyS'),car=carState
 
 const oldZ=z,road=lot?0:roadAngle(z)
 const before=car.turns
 const surface=weather()
 const loose=car.sand||0,turf=car.grass||0
 const grip=roadGrip(trackMode,surface)
 const groundGrip=trackMode && surface==='snow' ? grip : grip*(1-loose)+(loose-turf)*(isWet(surface)?.46:.60)+turf*(isWet(surface)?.30:surface==='snow'?.25:.45)
 const clutch=!!(keys.ShiftLeft||keys.ShiftRight||heldPedal('ShiftLeft'))

 car.crash=crash.enabled()?condition(damageId()):null
 const broken=crash.real&&car.crash
 car.pipeBroken=!!broken?.pipe
 const fail=car.fail??=loadFail(crash.real?car.crash:null)
 holdWheels(car,fail)
 const priorSpeed=car.reverse?-car.speed:car.speed, priorSlip=car.slip, priorHeading=car.heading
 car.replayGrip=groundGrip
 car.padAssist=gp.strength
 car.controls=(gas?1:0)|(brake?2:0)|((keys.Space||heldPedal('Space'))?4:0)|(clutch?8:0)
 car.easy=easy
 car.turnInput=input
 car.chains=snowChains()?CHAINS:0
 car.climate=climate(trackMode,surface)
 integrate(car,dt,input,broken?.turbo?Number(gas||0)*.62:gas,brake,(keys.Space||heldPedal('Space')),assist,hardRoad(trackMode,surface),groundGrip,activeCar,realistic,clutch)
 if(!chainsAsked&&!car.chains&&isSnowy(trackMode,surface))struggling=struggle(car,struggling,dt)
 crash.mechanics(car,dt,damageId())
 car.driveLoss=priorSpeed===0?0:abs(priorSpeed)-car.speed
 const afterDrive=car.speed
 if(car.fault)breakDown(car)
 if(!realistic)dragBody(car,dt)
 const event=progress(car,fail,dt)
 if(event==='seized'){car.lockUp=true;gamepad.buzz(500,1,1)}
 if(event==='seized'||event==='stuck'){trip(event);keepDamage()}
 if(!fail.seized&&!stranded(fail))push(car,dt,brake||keys.Space||heldPedal('Space'))
 if(realistic)updateLoads(car,priorSpeed,priorSlip,priorHeading,dt)
 if(car.turns>before)turnSum++
 if(trackMode&&(v>0||gas||car.speed>0||lapTime>0))lapTime+=dt
 const travel=delta(car.heading,car.slip)+(car.reverse?Math.PI:0)
 v=car.speed;vel=v*sin(travel)
 // In track coordinates, the inside and outside of a corner have different lengths.
 if(lot){
  moveLot(dt*v,travel)
  vel=0
 }else if(trackMode){
  const k=delta(roadAngle(z+.65),roadAngle(z-.65))/1.3
  z+=dt*v*cos(travel)/clamp(1-k*x,.48,1.65)
  x+=vel*dt
  if(route==='original'){
   if(!short&&oldZ<laps*lapLength+340&&z>=laps*lapLength+340)checkpoint=true
   takeFork()
   if(short&&z-base>622&&z-base<660)untimed=true
  }
  if(abs(x)>6||(route==='original'&&!short&&x>=5&&approach(z,.51))){
   lot=lane(z,x);lot[3]=0;untimed=true;x=0;vel=0;short=false;checkpoint=false
  }
  if(race.value!=='drift'&&z>=startLine+(laps+1)*lapLength){
   checkpoint=false
   if(untimed){
    shift+=lapLength;z-=lapLength;untimed=false;lapTime=lastLap=0
   }else{
   if(race.value==='free'&&!duo?.contest){
    const s=marks(card)
    if(card.meters>5){
     judgeCall(verdictCall(s),true)
     $('#zoneNotice').textContent='JURY  '+s.total+' / 200'
     $('#zoneNotice').hidden=false
     clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#zoneNotice').hidden=true,3500)
    }
    beginJudging()
   }
   laps++
   const over=dt*clamp((z-startLine-laps*lapLength)/max(.000001,z-oldZ),0,1)
   lastLap=lapTime-over;lapTime=over
   if(race.value!=='tyres'&&!boosted&&!modified(car.setup)&&(!lapBest||lastLap<lapBest)){lapBest=lastLap;try{localStorage['beta_'+lapKey]=lapBest}catch{}}
   }
  }
 }else{
  const path=road+travel
  z+=dt*v*cos(path)
  x+=v*sin(path)*dt+center(oldZ)-center(z)
 }
 const change=delta(lot?0:roadAngle(z),road)
 car.heading-=change
 followView(car,change,dt)
 if(trackMode){
  sampleGround(car,dt)
  car.speed*=exp(-dt*.105*car.sand)
 }
 const edge=3.88,off=trackMode?car.sand>0:abs(x)>edge
 const lost=abs(car.slip)>1.21||(!lot&&abs(travel)>1.63)
 if(off&&!trackMode){
  car.speed*=exp(-dt*1.75)
  const side=Math.sign(x)
  if((!crash.enabled()||renderer.cpu)&&abs(x)>edge+.46){
   // Only absorb the outward component at the boundary. Never realign the car.
   x=side*(edge+.46)
   if(vel*side>0){
    if(abs(vel)>2)gamepad.buzz(150,.8,.55)
    car.speed*=exp(-dt*5*abs(sin(travel)))
    vel=0
   }
  }
 }
 if(crash.enabled()){
  const pos=lot||roadPosition(z,x)
  const correction=crash.tick(car,dt,damageId(),models[activeCar],pos,pos[3]+car.heading,area().near(pos[0],pos[2]),chasing()?unit:null,duo)
  if(correction){
   const [dx,dz]=correction
   if(lot){lot[0]+=dx;lot[2]+=dz}
   else if(trackMode){
    const a=pos[3]
    x+=dx*cos(a)+dz*sin(a);z+=dx*sin(a)-dz*cos(a)
    const adjust=delta(roadAngle(z),a);car.heading-=adjust;car.cam-=adjust
   }else{
    const a=pos[3];z-=dz;x=pos[0]+dx-center(z)
    const adjust=delta(roadAngle(z),a);car.heading-=adjust;car.cam-=adjust
   }
  }
  if(crash.real&&car.crash?.dead)car.speed=car.gas=car.yaw=0
  const torn=crash.real?(car.crash?.flat||0)&~fail.torn:0
  if(torn&&!car.crash.dead){fail.torn|=torn;trip('tyre')}
 }else car.crash=null
 if(fail.torn){
  const p=lot||roadPosition(z,x)
  if(fail.shed){
   for(let i=0;i<4;i++)if(fail.shed>>i&1)crash.shed(car,p,p[3]+car.heading,i)
   fail.shed=0;tyreCameOff()
  }
  crash.rims(car,dt,p,p[3]+car.heading,[0,1,2,3].map(i=>car.sandMask?0:sparking(car,fail,i)))
 }
 car.accRoad=(car.accRoad||0)+afterDrive-car.speed
 car.accDrive=(car.accDrive||0)+car.driveLoss
 car.impact=fail.boil!=null||fail.torn||fail.seized?'awaria':!trackMode&&off?'krawędź':trackMode&&car.sand?'pobocze':''
 angle=car.heading;steer=car.steering/(realistic?.84:.69);v=car.speed
 const slip=abs(car.slip)
 car.drifting=!car.reverse&&(trackMode||!off)&&slip>.16&&slip<1.09&&(lot!==null||abs(travel)<.85)&&v>6&&abs(car.yaw)<2.45
 chain=car.drifting?chain+dt:(off||v<6||lost?0:max(0,chain-dt*.72))
 car.multi=min(5,1+Math.floor(chain))
 const tyres=race.value==='tyres'
 if(tyres&&mode===1){
  const pos=lot||lane(z,x)
  yard.step(dt,pos,pos[3]+angle,v,pos[3]+angle-car.slip+(car.reverse?PI:0))
 }
 const scoring=!tyres&&(race.value!=='drift'||advancePass(oldZ))
 if(scoring&&!car.fault&&car.drifting)points+=dt*v*slip*car.multi*6*(trackMode?pace(v,slip):1)
 car.off=off
 if(scoring&&mode===1&&trackMode&&!lot&&!pit.active&&!car.fault&&car.drifting&&!car.sandMask){
  const round=duo?.round
  if(round&&round!==clipRound){judge.reset();clipRound=round}
  const [X,,Z,yaw]=lane(z,x)
  judge.check(lapLength,z,[X,Z,yaw+angle,v,car.slip],activeCar,performance.now(),short)
 }else judge.breakRun()
}
const gauge=gauges(repairOffer)
carSheet();resultTiles()
function showTelemetry(){
 const car=carState
 meter()
 gauge({rpm:revs(car),inside,model:models[activeCar],car,hand:mode===1&&!!(keys.Space||heldPedal('Space')),live:mode===1})
 const el=$('#condition')
 el.textContent=modified(car.setup)?'TRENING':''
 if(season.active)el.textContent='KARIERA'
 if(mode===1&&boosted)el.textContent='TRENING · MOC  '+el.textContent
 el.style.color='#69f2db'
 $('#combo').textContent=race.value==='tyres'?'':car.brakeHold>0?'TRZYMAJ HAMULEC → R':car.circle>.5?(car.turns?'360° × '+car.turns:'BĄCZEK · '+Math.floor(Math.abs(car.arc)*180/PI)+'°'):car.off?'POBOCZE':car.drifting?'DRIFT ×'+car.multi:''
 $('#slip').textContent=Math.round(abs(car.slip)*180/PI)+'°'
 $('#needle').style.left=(50+clamp(car.slip*43,-49,49))+'%'
 $('#slip').style.color=abs(car.slip)>1.09?'#ff6047':car.drifting?'#ffbd50':'white'
 $('#score').textContent=Math.floor(points);$('#km').textContent=((max(0,z+shift)+lotDistance)/1000).toFixed(2)+' km'
 $('#clutch').classList.toggle('on',!!(keys.ShiftLeft||keys.ShiftRight||heldPedal('ShiftLeft')))
 $('#reverse').hidden=!car.reverse
 $('#speed').textContent=Math.round(v*3.6)
}
let parity=0,shotSize='',takeBrake=null
const cinema=replay(drawTake,()=>{shotSize='';resize()},replayAudio,()=>!renderer.cpu&&graphics.state.profile!=='LOW')
function otherFrame(){
 const obj=duo.partner||(chasing()&&unit.car.visible?unit.car:null)
 if(!obj||!obj.userData.sample)return null
 const s=shownOn(obj)
 return {obj,X:obj.position.x,Z:obj.position.z,rotation:obj.rotation.y,motion:obj.userData.sample,signs:{bits:s.bits,heat:s.heat.slice()}}
}
function capturePose(){
 const [X,,Z,bearing]=lot||road(z,x),c=wheelView(carState,realistic)
 readSignals(c)
 markRoad({x:X,z:Z,yaw:bearing+angle},c)
 cinema.sample({tyres:tyresOf(c),marksAt:ground?.clock,signs:{bits:signs.lit(),heat:signs.heat.slice()},skyType:weather(),airTime:runtime,otherFrame:otherFrame(),crash:c.crash||null,damageState:crash.snapshot(),hitRecord:carState.hitRecord,grip:c.replayGrip??1,lostTyres:c.fail?.bare||0,chains:c.chains||0,X,Z,bearing,z,x,snow:!trackMode,jounce:c.jounce?.slice(),ground:c.ground||0,
  controls:c.controls||0,turnInput:c.turnInput||0,spinning:!!c.spinningInPlace,impact:c.impact||'',
  sim:realistic?'Pro':easy?'Łatwa':'Klasyczna',yawRate:c.yaw,short:!!short,lot:!!lot,resetCar:!!c.resetCar,
  driveLoss:c.accDrive||0,roadLoss:c.accRoad||0,yaw:bearing+angle,speed:v,steering:c.steering,slip:c.slip,
  roll:[...c.roll],wheelAngles:[...c.wheelAngles],reverse:c.reverse,high,stop:!!brakeLights(),sandMask:c.sandMask,
  flame:t-flameAt<.2?t-flameAt:-1,gas:c.gas||0,spin:c.spin||0,lock:c.lock||0,circle:c.circle||0,drifting:!!c.drifting,
  smoke:fx[13]&&c.setup.smoke&&!c.sandMask&&((c.fail?.bare||0)&10)!==10&&(c.drifting||c.circle>.32||c.lock>.6&&v>3)})
 carState.hitRecord=null;carState.accRoad=carState.accDrive=0;carState.resetCar=false
}
function drawTake(ctx,p,place,frames,i){
 const {width:w,height:h}=ctx.canvas,world=$('#world')
 if(shotSize!==w){
  // Draw the take larger and scale it down: smooth edges in the film too.
  const k=renderer.cpu?1:{HIGH:1.5,ULTRA:2,EXTREME:2,CINEMATIC:2}[graphics.state.profile]||1
  if(upscaler)fitPicture(w*k,h*k,false);else renderer.setSize(w*k,h*k,false)
  winterFX?.resize(w*k,h*k);sudety?.resize();shotSize=w
 }
 place(camera)
 const saved=[W,H,z,x,lot,angle,inside,carState,unit.car.visible]
 const other=p.otherFrame,obj=other?.obj
 const restoreCar=obj&&[obj.position.x,obj.position.z,obj.rotation.y,obj.visible]
 try{
  W=w;H=h;z=p.z;x=p.x;lot=[p.X,0,p.Z,p.bearing];angle=p.yaw-p.bearing
  carState={...carState,...p};inside=false;unit.car.visible=false;takeBrake=p.stop
  if(obj){
   obj.position.set(other.X,0,other.Z);obj.rotation.y=other.rotation;obj.visible=true
   obj.userData.update(other.motion,other.motion.brake,true)
  }
  crash.draw(area(),p.damageState,[p.X,0,p.Z,p.yaw],p.crash,true,true)
  const skyType=p.skyType??weather()
  drawTyres(p.tyres||{flat:0},p.marksAt,skyType,{x:p.X,z:p.Z,yaw:p.yaw},!!p.stop)
  drawSignals(p.signs||{bits:0,heat:[0,0]},[p.X,0,p.Z,p.yaw],other?.signs,false,lampsNeeded(skyType))
  drawFlame(p.flame??-1,[p.X,0,p.Z,p.yaw],false)
  if(fallbackCar)fallbackCar.userData.lights(isDark(skyType))
  if(winterFX){
   if(!trackMode)updateChunks()
   if(newSudety())drawSudety({X:p.X,z:-p.Z,x:p.X-center(-p.Z),yaw:p.yaw,inside:false,v:p.speed,slip:p.slip,t:p.time,high:p.high,brake:p.stop,motion:carState,weather:skyType,still:true})
   else{
   winterFX.look(skyType==='default'?(trackMode?'day':'snow'):skyType,unit,false)
    winterFX.rivals=rivals(true)
    if(trackMode)winterFX.prime(p.time,()=>frames.slice(max(0,i-150),i).filter((q,n)=>n%3===0&&q.segment===p.segment).map(q=>({t:q.time,x:q.X,z:q.Z,yaw:q.yaw,v:q.speed,car:{...q,crash:q.crash},brake:q.stop,others:q.otherFrame?[{x:q.otherFrame.X,z:q.otherFrame.Z,yaw:-q.otherFrame.rotation,v:q.otherFrame.motion.speed||0,car:q.otherFrame.motion}]:[]})))
    winterFX.draw(p.X,-p.Z,p.yaw,false,p.speed,p.steering,p.slip,p.time,p.high,p.stop,snow,trackMode,carState)
   }
  }else renderer.render(scene,camera)
  ctx.fillStyle='#21395a';ctx.fillRect(0,0,w,h);ctx.drawImage(world,0,0,w,h)
  if(skyType==='hurricane')hurricane(ctx,w,h,p.airTime)
 }finally{
  if(obj)[obj.position.x,obj.position.z,obj.rotation.y,obj.visible]=restoreCar
  ;[W,H,z,x,lot,angle,inside,carState,unit.car.visible]=saved
  takeBrake=null
  camera.userData.lens=null
 }
 // Reconstruct the tyre smoke from the timeline, including after a seek.
 const v3=new T.Vector3()
 for(let n=i-4;n>=0&&n>i-85;n-=4){
  const q=frames[n],age=p.time-q.time
  if(q.segment!==p.segment)break
  if(!q.smoke||p.closeUp||airyFX())continue
  for(const side of [-.8,.8]){
   if((q.lostTyres||0)&(side<0?2:8))continue
   v3.set(q.X+side*cos(q.yaw)-1.4*sin(q.yaw)+age*.7,.29+age*.64,q.Z+side*sin(q.yaw)+1.4*cos(q.yaw)).project(camera)
   if(v3.z<0||v3.z>=1||abs(v3.x)>2||abs(v3.y)>2)continue
   const u=(v3.x+1)*w/2,b=(1-v3.y)*h/2,r=min(h*.55,(.4+age)*h*camera.projectionMatrix.elements[5]*(1-v3.z)/.24)
   const fog=ctx.createRadialGradient(u,b,0,u,b,r)
   fog.addColorStop(0,'rgba(229,236,242,'+max(0,.27-age*.19)+')');fog.addColorStop(1,'#c7d7e300')
   ctx.fillStyle=fog;ctx.fillRect(u-r,b-r,2*r,2*r)
  }
 }
 p.title=(route==='original'?'ASPAL  /  ORYGINALNY':trackMode?'TOR ASPAL':'SUDETY')
 p.car=models[activeCar].name+'   /   '+($('#rankName').value.trim()||$('#pilot').selectedOptions[0]?.textContent.split(' ·')[0]||'KiPoL')
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&pit.active)last=performance.now()})
const crash=makeCrash(scene,renderer.cpu,(...args)=>gamepad.buzz(...args),hot,richFX,airyFX)
const rescue=tow(()=>{
 if(season.active){returnCareer();last=performance.now();return}
 if(duo.active){
  straighten(true);crash.reset();state(2)
 }else exitToMenu()
 last=performance.now();openCustoms()
})
function stopWreck(){
 capturePose();render()
 for(let i=0;i<60;i++){crash.after();capturePose()}
 duo.pause();keys={};pedals.clear();centerSlider();soundState(2);cinema.driving(false)
 accumulator=0;rescue.start(models[activeCar],carState.setup)
}
const pit=service(drawFallbackCar,()=>{
 const c=carState
 // New tyres, a cool engine; worn but sound parts stay as they were.
 c.rearTemp=c.rearTemp?.map((q,i)=>c.fail?.torn>>(i?3:1)&1?24:24+(q-24)*.68)
 c.rearWear=c.rearWear?.map((q,i)=>c.fail?.torn>>(i?3:1)&1?0:q)
 if(c.rearWear){c.wear=Math.max(...c.rearWear);c.temp=Math.max(...c.rearTemp)}
 c.water=82
 if(crash.enabled()&&condition(damageId()))repair(damageId(),mended(condition(damageId())))
 const heading=c.heading
 straighten(true);carState.heading=carState.cam=angle=heading
 vfx.reset();untimed=true;last=performance.now()
 soundState(1);duo.resume();showTelemetry()
})
// Something has just failed. The drive goes on: a lamp burns until the repair.
function trip(){gamepad.buzz(350,1,1);wakeVoice()}
// A failed part: kept with the car, so the next drive starts by asking.
function keepDamage(){
 const f=carState.fail
 if(crash.real&&mode&&f&&(f.torn||f.seized))repair(damageId(),store(condition(damageId()),f))
}
function breakDown(c){
 const f=c.fail,part=c.fault
 c.fault=null
 if(part==='engine'){
  f.boil=0;trip('boil')
  if(crash.real&&!condition(damageId())?.leak)repair(damageId(),store({...condition(damageId()),leak:true},f))
 }else{
  const bit=part==='left'?2:8
  c.rearWear[part==='left'?0:1]=.9;c.wear=Math.max(...c.rearWear)
  f.torn|=bit;trip('tyre');keepDamage()
 }
}
let saying
function tyreCameOff(){
 const line='Panie, opona zleciała z felgi!',who=$('#pilot').selectedOptions[0]?.textContent.split(' ·')[0]||'Kierowca'
 tyreOff();report(line)
 $('#driverSays').textContent=who+': „'+line+'”';$('#driverSays').hidden=false
 clearTimeout(saying);saying=setTimeout(()=>$('#driverSays').hidden=true,5000)
}
function holdDrive(){
 gamepad.clear();keys={};pedals.clear();centerSlider()
 document.querySelectorAll('#pad .on').forEach(e=>e.classList.remove('on'))
 duo.pause();soundState(2);accumulator=0
}
function goOn(){last=performance.now();soundState(1);duo.resume()}
function toZiomek(){
 if(season.active){returnCareer();last=performance.now();return}
 const f=carState.fail,i=[1,3,0,2].find(i=>f?.torn>>i&1)
 stopForService(f?.seized||f?.boil!=null||i==null?'engine':WHEELS[i])
}
// Opened by a tap on a burning lamp, never by the failure itself.
function repairOffer(){
 const f=carState.fail
 if(mode!==1||pit.active||rescue.active||trouble.open||!f)return
 const tyres=wheelNames(f.torn).map((w,i,all)=>'opona: '+w),over=f.seized,stuck=stranded(f),engine=f.boil!=null
 holdDrive()
 const garage=season.active?['fix','Do garażu','Koniec przejazdu. Naprawisz auto w karierze.']:['fix','Naprawa w garażu u Ziomka','Ziomek naprawi awarię i wracasz na trasę.']
 trouble.ask({
  title:over?'Silnik się zatarł':stuck?'Felgi starte do zera':[engine&&'Woda się zagotowała',tyres.length&&(tyres.length>1?'Złapałeś kilka gum':'Złapałeś gumę')].filter(Boolean).join(' i '),
  text:'Co robimy?',
  facts:[...tyres,engine&&!over&&'silnik stanie za '+Math.ceil(SEIZE-f.boil)+' s'].filter(Boolean),
  options:[garage,over?['menu','Zostaw auto i wróć do menu','Silnik pozostanie zatarty do naprawy.']:['go','Jadę dalej','Kontrolka zostanie na ekranie do naprawy.']],
 }).then(id=>{
  wakeVoice()
  if(mode!==1)return
  if(id==='fix')toZiomek()
  else{goOn();if(id==='menu')exitToMenu()}
 })
}
// Before every drive from the menu, unless rules are set elsewhere.
function askMechanics(go){
 if(season.active||duo?.active||trouble.open)return go()
 const id=activeCar,was=settings(id).wear
 const yes=['on','Tak, pełna mechanika','Opony pękają z gorąca, a silnik może się przegrzać.'],no=['off','Nie, jadę bez awarii','Opony i silnik wytrzymają wszystko.']
 trouble.ask({
  title:'Włączyć zniszczenia opon i silnika?',
  text:'Uszkodzenia od zderzeń ustawiasz osobno w OPCJACH.',
  options:was?[yes,no]:[no,yes],
 }).then(answer=>{
  wakeVoice();last=performance.now()
  setWear(id,answer==='on')
  go()
 })
}
// Before a drive: never start a damaged car without asking.
function checkCar(go,back=()=>{}){
 const id=activeCar,d=crash.enabled()&&!season.active&&!duo?.active?condition(id):null
 if(!d||trouble.open)return go()
 const total=Math.round(d.total||0),still=d.dead||d.seized
 trouble.ask({
  title:'Auto jest uszkodzone',
  text:models[id].name+(total?' · '+total+'% szkód. ':'. ')+(still?'W tym stanie nie pojedzie.':'Naprawić przed jazdą?'),
  facts:[...summary(d).split(' · ').slice(1).filter(s=>s!=='opona'&&s!=='laweta'),...wheelNames(d.flat||0).map(w=>'opona: '+w)],
  options:[['fix','Napraw i jedź','Ziomek naprawia całe auto od ręki.'],...(still?[]:[['go','Jadę uszkodzonym','Auto pojedzie z tymi uszkodzeniami.']]),['back','Wróć','Jeszcze nie jadę.']],
 }).then(answer=>{
  wakeVoice()
  last=performance.now()
  if(answer==='fix'){repair(id);carState.crash=null;carState.fail=null}
  if(answer==='fix'||answer==='go')go();else back()
 })
}
function stopForService(scene){
 gamepad.buzz(350,1,1);gamepad.clear();keys={};pedals.clear();centerSlider()
 document.querySelectorAll('#pad .on').forEach(e=>e.classList.remove('on'))
 duo.pause();soundState(2);accumulator=0
 pit.start(carState,activeCar,models[activeCar],scene)
}
const showIntro=tandemIntro()
let last=performance.now()
function loop(now){
 const elapsedPit=Math.max(0,(now-last)/1000),dt=clamp(elapsedPit,0,.25),h=1/120
 last=now
 gamepad.poll(mode,!!document.querySelector("dialog[open]")||duo.celebrating)
 if(rescue.active){if(!cinema.tick(dt))rescue.frame(elapsedPit);requestAnimationFrame(loop);return}
 if(trouble.open){requestAnimationFrame(loop);return}
 if(pit.active){
  if(pit.sliding&&!document.hidden){
   accumulator+=dt
   while(accumulator>=h){accumulator-=h;step(h);if(++parity%2===0)markRoad(standing(),carState)}
   render()
  }
  pit.frame(elapsedPit);requestAnimationFrame(loop);return
 }
 if(cinema.tick(dt)){requestAnimationFrame(loop);return}
 t+=dt
 if(showIntro()){requestAnimationFrame(loop);return}
 frameRate(now)
 if(duo.celebrating){keys={};pedals.clear();centerSlider()}
 if(mode===1&&!duo.celebrating){
  accumulator+=dt*crash.rate
  while(accumulator>=h){accumulator-=h;step(h);if(crash.real&&carState.crash?.dead){stopWreck();requestAnimationFrame(loop);return}if(struggling>ENOUGH&&!season.active){askChains();requestAnimationFrame(loop);return}if(++parity%2===0)capturePose();if(pass.done||pass.missed){accumulator=0;break}}
  gamepad.feedback(carState)
  cinema.sync()
  judgeFrame(dt)
  driveFrame(dt)
  if(duo.active){
   const [X,,Z,yaw]=lot||lane(z,x),c=wheelView(carState,realistic)
   duo.update([X,Z,yaw+angle,v,(c.wheelAngles[0]+c.wheelAngles[2])/2,c.slip,+!!c.drifting,+!!brakeLights(),+!!high+2*beacon.mode,+!!c.reverse,
    crash.outgoing(c.crash)+Number(!!(c.setup.smoke&&!c.sandMask&&((c.fail?.bare||0)&10)!==10&&(c.drifting||c.circle>.32||c.lock>.6&&v>3))),c.wheelAngles[0],0],dt,fx[13]?graphics.state.particles:0,
    [revs(c),c.gas,+!!c.setup.v8])
  }
  showTelemetry()
 }
 if(mode===3)driveFrame(dt)
 if(!$('#career').open&&!$('#campaign').open&&!story.open&&!$('#customs').open&&!$('#workshop').open&&!$('#gallery').open&&!$('#ranking').open)render();requestAnimationFrame(loop)
}
duo=online(scene,g,camera,()=>({car:activeCar,setup:settings(activeCar)}),(guest,connect)=>{
 race.value='free';sky.disabled=false;sky.value='default'
 selectRoute('original')
 resetRound()
 x=guest?1.8:-1.8
 z=startLine+(guest?0:4);shift=-z
 connect()
 const [X,,Z,yaw]=lane(z,x)
 duo.update([X,Z,yaw,0,0,0,0,0,0,0,0,0,0],0,0,[0,0,0])
 state(1)
},()=>{
 resume=false
 for(const d of [panel,$('#customs')])if(d.open)d.close()
 exitToMenu()
},!!renderer.cpu,cbDuck,nearbyCar,cupVoice)
window.addEventListener('pagehide',()=>duo.leave())
workshop(drawFallbackCar);selectRoute('original');window.onpagehide=record
// Link the shaders and draw the first frames behind the loading screen.
// The driver works in parallel, so the page stays responsive meanwhile.
// Times real frames of this game. Reading one pixel back waits for the card.
async function tuneGraphics(pause){
 const gl=renderer.getContext(),pixel=new Uint8Array(4)
 const flush=()=>{renderer.setRenderTarget(null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)}
 const {profile,settled}=await findProfile(id=>{
  graphics.chooseAuto(id,false);changeGraphics()
  return frameCost(render,flush,()=>pause(0))
 },graphics.state.profile,ceiling())
 graphics.chooseAuto(profile);changeGraphics();remember(profile,{settled});render()
}
// The measurement sees only the start of the track; drives correct AUTO.
// Called in the menu, where a new profile may take a moment to load.
function learnFromDrive(){
 const {good,bad}=autoSize.take()
 if(renderer.cpu||graphics.pick!=='auto'||!graphics.auto||graphics.render||graphics.custom||!graphics.next)return
 const {base,falls}=learned(),next=afterDrive(graphics.state.profile,ceiling(),good,bad,{base,falls})
 if(!next)return
 graphics.chooseAuto(next.profile);remember(next.profile,{base:base||graphics.state.profile,falls:next.falls});changeGraphics()
}
async function prepare(){
 if(!winterFX)return
 const pause=ms=>new Promise(done=>setTimeout(done,ms))
 loading.show(.35,'Kompilacja szejderów')
 await pause(30)
 winterFX.look(weather()==='default'?'day':weather(),unit,false)
 winterFX.compile();upscaler.compile()
 const limit=performance.now()+20000
 for(;;){
  const all=renderer.info.programs,ready=all.filter(p=>p.isReady()).length
  loading.show(.35+.5*ready/all.length,'Kompilacja szejderów '+ready+'/'+all.length)
  if(ready===all.length||performance.now()>limit)break
  await pause(40)
 }
 loading.show(.88,'Rozgrzewam opony')
 await pause(30)
 render()
 if(graphics.pick==='auto'&&!measured()){loading.show(.9,'Dobieram grafikę do sprzętu');await pause(30);await tuneGraphics(pause)}
 loading.show(.96)
 await pause(30)
}
prepare().catch(e=>console.error('Przygotowanie grafiki',e)).then(()=>loading.finish()).then(()=>{
 last=performance.now();requestAnimationFrame(loop)
})
function software(){
 const b=$('#world'),ctx=b.getContext('2d')
 function renderCPU(){
 if(trackMode){
 stage.paint(ctx,camera,W,H)
 yard.cpu(ctx,camera,W,H)
 if(!inside||intro>=0){
 let [cx,,cz]=lot||lane(z,x),pt=new T.Vector3(cx,.05,cz);camera.updateMatrixWorld();pt.project(camera)
 ctx.fillStyle='#061024ab';ctx.beginPath();ctx.ellipse(W*(pt.x+1)/2,H*(1-pt.y)/2,...(takeBrake===null?[Focal()*.24,Focal()*.07]:[H*.065,H*.017]),0,0,PI*2);ctx.fill()
 if(unit.car.visible&&unit.car.position.clone().applyMatrix4(camera.matrixWorldInverse).z< -2.7)drawFallbackCar(ctx,unit.car,camera,W,H,true)
 drawFallbackCar(ctx,fallbackCar)
 }
 return
 }
 function Focal(){return H*.5/Math.tan(camera.fov*PI/360)}

 let yaw=-camera.rotation.y,cs=cos(yaw),sn=sin(yaw),F=H*.5/Math.tan(camera.fov*PI/360),X=camera.position.x,hy=H*.5+F*Math.tan(camera.rotation.x),cz=-camera.position.z,cy=camera.position.y
 ctx.clearRect(0,0,W,H)
 let sky=ctx.createLinearGradient(0,0,0,hy);sky.addColorStop(0,'#061029');sky.addColorStop(1,'#577296');ctx.fillStyle=sky;ctx.fillRect(0,0,W,hy+1)
 let moon=ctx.createRadialGradient(W*.63,hy*.47,0,W*.63,hy*.47,H*.17);moon.addColorStop(0,'#fff');moon.addColorStop(.12,'#efffff');moon.addColorStop(.13,'#c7e9ff88');moon.addColorStop(1,'#a8cdff00');ctx.fillStyle=moon;ctx.fillRect(0,0,W,hy)
 const proj=(s,u,y)=>{
 let dx=center(s)+u-X,d=(s-cz)*cs+dx*sn
 let scale=F/max(.1,d)
 return [W/2+(dx*cs-(s-cz)*sn)*scale,hy+(cy-y)*scale,scale,d]
 }
 function paint(color,...pts){
 ctx.fillStyle=color;ctx.beginPath()
 for(let p of pts)ctx.lineTo(p[0],p[1])
 ctx.closePath();ctx.fill()
 }
 let range=high?100:45
 let lamp=ctx.createRadialGradient(W/2,hy+F*.2,0,W/2,hy+F*.2,F*.65)
 lamp.addColorStop(0,'#e1e4df');lamp.addColorStop(1,'#476182')
 const night=isDark(weather()),clear=isDry(weather())
 ctx.fillStyle=clear?(night?'#1b1f17':'#5b6244'):night?lamp:'#8193aa';ctx.fillRect(0,hy+F*.013,W,H)
 const viewSign=cos(yaw-Math.atan(slope(z)))>=0?1:-1
 for(let i=100;i>=-12;i--){
 let s=Math.floor(z)+i*viewSign
 let l=proj(s,-4.6,0),r=proj(s,4.6,0),a=proj(s+1,-4.6,0),d=proj(s+1,4.6,0)
 if(max(a[3],d[3])<=0)continue
 let f=night?clamp(1-i/range,0,1):.53,h=Math.round((46+f*97)*(clear?.55:1))
 let col=clear?'rgb('+h+','+h+','+(h+4)+')':'rgb('+h+','+(h+18)+','+(h+37)+')'
 paint(col,l,r,d,a);ctx.strokeStyle=col;ctx.lineWidth=1;ctx.stroke()
 for(let u of [-3,-1.35,1.35,3])paint('#162d4938',proj(s,u-.25,0),proj(s,u+.25,0),proj(s+1,u+.25,0),proj(s+1,u-.25,0))
 if(i>0&&s%7<3)paint('#fff4bb80',proj(s,-.05,0),proj(s,.05,0),proj(s+1,.05,0),proj(s+1,-.05,0))
 for(let side of [-1,1]){
 let e=side*4.6,o=side*5.8
 paint(clear?'#4c4a30':'#e6f4ff99',proj(s,e,0),proj(s,o,.49),proj(s+1,o,.49),proj(s+1,e,0))
 }}
 for(let i=142;i>=-12;i--){
 let s=Math.floor(z)+i*viewSign
 for(let side of [-1,1]){
 let r=s*side+9001,[u,y,k,d]=proj(s,side*(7+15*rnd(r+4)),.45)
 if(d>1&&rnd(r)>.46&&u>-4*k&&u<W+4*k){
 ctx.globalAlpha=clamp(1.3-d/115,0,1)
 let height=k*(5+11*rnd(r+3))
 ctx.fillStyle='#0c1525';ctx.fillRect(u-.16*k,y-height*.3,.32*k,.3*height)
 for(let j=0;j<5;j++){
 let t=y-height*(.09+j*.156),w=height*(.216-.031*j),top=t-height*.34
 paint('#0a182a',[u-w,t],[u,top],[u+w,t])
 paint('#577497',[u-w*.91,t-height*.05],[u,top],[u+w*.9,t-height*.05],[u,t-height*.12])
 paint('#344865',[u,top],[u+w*.9,t-height*.05],[u,t-height*.12])
 }
 ctx.globalAlpha=1
 }
 if(s%12===0){
 let [a,b,k,d]=proj(s,side*4.78,0)
 if(d>1){ctx.fillStyle='#c2daf0';ctx.fillRect(a,b-1.16*k,.18*k,1.16*k);ctx.fillStyle='#142035';ctx.fillRect(a,b-1.08*k,.18*k,.3*k);ctx.fillStyle='#ff7332';ctx.fillRect(a,b-k,.18*k,.14*k)}
 }
 }}
 if(!inside||intro>=0){
 let pt=new T.Vector3(center(z)+x,.05,-z);camera.updateMatrixWorld();pt.project(camera)
 ctx.fillStyle='#050a16a8';ctx.beginPath();ctx.ellipse(W*(pt.x+1)/2,H*(1-pt.y)/2,...(takeBrake===null?[F*.275,F*.075]:[H*.065,H*.017]),0,0,PI*2);ctx.fill()
 if(unit.car.visible&&unit.car.position.clone().applyMatrix4(camera.matrixWorldInverse).z< -2.7)drawFallbackCar(ctx,unit.car,camera,W,H,true)
 drawFallbackCar(ctx,fallbackCar)
 }
 ctx.fillStyle='#effaffaa'
 if(weather()!=='hurricane'&&snowyRoad())for(let i=0;i<flakes.length;i+=3){
 let dx=flakes[i]-X,d=(-flakes[i+2]-cz)*cs+dx*sn
 if(d<1)continue
 let k=F/d
 ctx.fillRect(W/2+(dx*cs+(flakes[i+2]+cz)*sn)*k,hy+(cy-flakes[i+1])*k,min(4,k*.04),min(7,k*.06))
 }
 }
 return {setSize(w,h){b.width=w;b.height=h},render:renderCPU,cpu:true}
}
// Depth-test the CCG mesh separately, then composite it over the software track.
let carLayer
function drawFallbackCar(ctx,car,cam=camera,width=W,height=H,police=false,preview=false){
 if(!police){
 if(trackMode){let [X,,Z,yaw]=lot||lane(z,x);car.position.set(X,0,Z);car.rotation.y=-yaw-angle}
 else{car.position.set(center(z)+x,0,-z);car.rotation.y=-Math.atan(slope(z))-angle}
 car.userData.update(takeBrake===null?wheelView(carState,realistic):carState,takeBrake??brakeLights(),1)
 if(car.userData.ccg){
  carLayer??=document.createElement('canvas')
  const ratio=min(1,960/max(width,height)),w=Math.round(width*ratio)||1,h=Math.round(height*ratio)||1
  if(carLayer.width!==w||carLayer.height!==h){carLayer.width=w;carLayer.height=h}
  renderStudio(carLayer.getContext('2d'),car,cam,w,h)
  ctx.drawImage(carLayer,0,0,width,height)
  return
 }
 }
 car.updateMatrixWorld();cam.updateMatrixWorld()
 let vp=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),faces=[],q=new T.Vector3(),N=new T.Vector3(),light=new T.Vector3(-.6,.8,.2)
 const eye=car.worldToLocal(cam.position.clone())
 car.traverseVisible(o=>{
 if(!o.isMesh)return
 if(o.material.map&&eye.clone().sub(o.position).applyQuaternion(o.quaternion.clone().invert()).z<0)return
 const wheel=preview?o.parent.userData.showWheel:o.parent!==car
 if(wheel&&Math.abs(eye.x)<.96&&o.parent.position.z*eye.z<0)return
 if(wheel&&Math.abs(eye.x)>1.05&&o.parent.position.x*eye.x<0)return
 const nearWheel=wheel&&Math.sign(o.parent.position.x)*eye.x>1.05
 // Depth-sort the visible rim as one unit so the tyre cannot cover moving spokes.
 let rimDepth=null
 if(wheel&&o.position.x!==0){
  const fromWheel=eye.clone().sub(o.parent.position).applyQuaternion(o.parent.quaternion.clone().invert())
  if(fromWheel.x*Math.sign(o.position.x)<.12)return
  const centre=o.parent.position.clone().applyMatrix4(car.matrixWorld).applyMatrix4(vp)
  const layer=Math.abs(o.position.x)
  rimDepth=centre.z*3-.004-(layer-.1)*.025
 }
 let geo=o.geometry,idx=geo.index.array,mat=o.material,m=new T.Matrix4().multiplyMatrices(vp,o.matrixWorld),pts=[]
 for(let i=0;i<geo.attributes.position.count;i++){
 q.fromBufferAttribute(geo.attributes.position,i).applyMatrix4(m)
 pts.push([(q.x+1)*width/2,(1-q.y)*height/2,q.z])
 }
 for(let i=0;i<idx.length;i+=3){
 let a=pts[idx[i]],b=pts[idx[i+1]],c=pts[idx[i+2]]
 if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>=0&&!mat.side)continue
 N.fromBufferAttribute(geo.attributes.normal,idx[i]).transformDirection(o.matrixWorld)
 let k=Math.max(0,N.dot(light)),color=mat.color.clone()
 if(mat.userData.chameleon){
  const edge=1-abs(N.dot(cam.position.clone().sub(car.position).normalize()))
  color.set(0x08bd98).lerp(new T.Color(0x2454ee),clamp((edge-.08)/.42,0,1)).lerp(new T.Color(0xd722cc),clamp((edge-.42)/.43,0,1))
 }
 if(!mat.isMeshBasicMaterial)color.multiplyScalar(.47+.84*k)
 if(mat.metalness>.48){let r=.009+.092*k*k;color.r+=r*.48;color.g+=r*.72;color.b+=r}
 faces.push({a,b,c,depth:(rimDepth??(a[2]+b[2]+c[2]))-(nearWheel?.009:0)-(mat.isMeshBasicMaterial&&o.position.z*eye.z>1?(mat.map?.024:.016):0),color:color.getStyle(),map:mat.map,i,pts})
 }
 })
 ctx.lineWidth=.68;ctx.lineJoin='round'
 for(let {a,b,c,color,map,i,pts} of faces.sort((a,b)=>b.depth-a.depth)){
 if(map){
 if(i===0){let [p,q,r]=pts;ctx.save();ctx.transform((q[0]-p[0])/512,(q[1]-p[1])/512,(r[0]-p[0])/112,(r[1]-p[1])/112,p[0],p[1]);ctx.drawImage(map.image,0,0);ctx.restore()}
 continue
 }
 ctx.fillStyle=ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);ctx.closePath();ctx.fill();ctx.stroke()
 }
}


