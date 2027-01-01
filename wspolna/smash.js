import {Fight,HERO} from './src/cartoon/Fight.js'
import {Voice} from './src/cartoon/Motion.js'
const $=id=>document.getElementById(id)
const cast={
 wojt:["Wójt", "#357b62", "W gminie kasy brak! Tłukę społecznie!", "Rolnicy z obu wsi! Kto tu siał śruby?!", "Lis za kółkiem, kuna na kablach!", "Jenot skarbnikiem! Budżet zjedzony!"],
 original:['Ziomek','#ffb33f','To się jeszcze wyklepie!','Trytytka trzyma!','Gdzie jest maska?!','Naprawione! Został sam paragon!'],
 skrzatu:['Skrzatu','#84f4d0','Wymiana okien gratis!','Szyba poszła!','Pianka to utrzyma!','Teraz masz pełną wentylację!'],
 maciek:['Maciek','#ff675d','Automat? To ja mu ręcznie!','Reset młotkiem!','Jeszcze raz, do cholery!','Wrzuciłem P. Jak prasowanie!'],
 maniek:['Maniek','#a596ff','Kto klocki założył odwrotnie?!','Jeszcze dokręcę!','O kurde, gwint poszedł!','Teraz hamuje nawet na lawecie!'],
 japczan:['Japczan','#d3e2ef','Bank mi odmówił. A ty?!','Rata leci!','Gdzie jest mój Golf?!','Kredyt został. Auto spłaczone!']
}
const tools=['Klucz 46','Patelnia','Przepychacz','Młot z gumy','Bagietka']
const pick=a=>a[Math.floor(Math.random()*a.length)]
const name=p=>cast[p][0],level=r=>Math.min(5,Math.floor(r.xp/100))
const key=p=>'beta_rozwałka_v1_'+p
const cache={}
function read(p){
 let r=cache[p]
 try{r=JSON.parse(localStorage.getItem(key(p)))||r}catch{}
 return r||{xp:0,ready:false,warp:false}
}
function save(p,r){
 cache[p]=r
 try{localStorage.setItem(key(p),JSON.stringify(r))}catch{}
}
const boost=$('boost'),skill=$('skill'),adult=()=>!$('hang').hidden
function pilot(){return $('pilot').value}
export function showSkills(){
 $('skillBox').hidden=!adult()
 if(!adult())return
 for(const b of document.querySelectorAll('[data-pilot]')){
  const r=read(b.dataset.pilot)
  if(r.xp)b.querySelector('small').textContent=(r.ready?'⚡ ':'')+r.xp+' RP'
 }
 const r=read(pilot())
 $('renown').textContent=name(pilot())+' · '+r.xp+' RP · '+(r.ready?'⚡ 1/1':'0/1 · Ładuj w Rozwałce')
 skill.disabled=!r.ready||r.xp<200
 skill.textContent=(r.warp?'Warp Zone':'Super Speed')+' · '+level(r)+'/5'+(r.xp<200?'  /  Warp od 200 RP':'  ⇄ Zmień')
}
skill.onclick=()=>{
 const p=pilot(),r=read(p)
 if(r.xp>=200&&r.ready){r.warp=!r.warp;save(p,r);showSkills()}
}
$('crew').addEventListener('click',showSkills)
let charge,owner,left=0,total=0
export let boosted=false
export function prepareBoost(){
 owner=pilot();charge=adult()&&read(owner)
 boosted=false;left=0
 boost.disabled=false;boost.hidden=!charge?.ready
 boost.textContent=(charge?.warp?'⚡ WARP ZONE':'⚡ SUPER SPEED')+' [B]'
 boost.classList.remove('burn')
}
export function activate(){
 if(!adult()||boosted||!charge?.ready||owner!==pilot()||!read(owner).ready)return
 boosted=true
 save(owner,{...charge,ready:false})
 total=left=charge.warp?1.4+level(charge)*.15:3+level(charge)*.5
 boost.disabled=true;boost.classList.add('burn')
}
export function push(car,h,braking){
 if(left<=0)return
 left=Math.max(0,left-h)
 if(!braking&&!car.reverse){
  const force=charge.warp?18+level(charge)*2:6+level(charge)
  car.speed+=Math.min(force*h,Math.max(0,(charge.warp?47:42)-car.speed))
 }
 if(!left)boost.hidden=true
}
export function meter(){
 if(left>0){
  boost.textContent=(charge.warp?'WARP':'SPEED')+' · '+left.toFixed(1)+' s'
  boost.style.setProperty('--fuel',left/total*100+'%')
 }
}
const arena=$('arena'),canvas=$('brawl'),hit=$('smack'),again=$('again')
let p,tool,car,hp,combo,clock,last,finish,ac,voice,spoken,previous
const maxHP=500
const logo=new Image();logo.src='../beta/ccg.png'
let show=null,lips=null,talk=null
// Who moves the lips and for how long; the recording is only listened to.
function speaks(id,sec,node){
 if(node){lips??=new Voice(ac);lips.hear(node)}
 talk={id:HERO[id],until:performance.now()+sec*1000,node}
}
const excuses={"wojt": ["Proszę władzy, będę grzeczny! Nawet sesję rady wyciszę!", "To nie ja, to jenot! Ja tylko trzymałem klucz!", "Już nie będę! Wpiszcie mi to do protokołu!"], "original": ["Proszę władzy, będę grzeczny! Od jutra klucze z gąbki!", "Już nie będę! Ja tylko sprawdzałem, co tak stuka!", "Panie władzo, to nie hałas! To geometria na słuch!"], "skrzatu": ["Ja już nie będę! Wstawię wam dźwiękoszczelne okna!", "Proszę władzy, będę grzeczny! Piankę też wyciszę!", "To szyba pękła ze śmiechu! Ja mam świadków!"], "maciek": ["Proszę władzy! Ja już będę grzeczny, na manualu!", "Ja tylko szukałem trybu cichego! Już znalazłem!", "Już nie będę! Ten automat sam zaczął!"], "maniek": ["Proszę władzy, ja już nie będę! Nawet klocki odwrócę!", "Będę grzeczny! Dokręcę ostatnią śrubkę szeptem!", "To był klucz dynamometryczny! Kliknął trochę za głośno!"], "japczan": ["Już nie będę! A mandat można na raty?", "Proszę władzy, będę grzeczny! Tylko nie dzwońcie do banku!", "Ja tylko próbowałem obniżyć ratę młotkiem!"], "police": ["Policja! Za zakłócanie ciszy zapraszamy do radiowozu!", "Koniec koncertu! Narzędzie na ziemię i do radiowozu!", "Sąsiedzi chcą spać! Pan pojedzie z nami!"]}
const timer=$('rageTime'),queues={},lastLine={}
let deadline,pausedAt=null,busted=null,phase=0
function nextLine(id){
 const bag=queues[id]??=[]
 if(!bag.length){
  const first=pick([0,1,2].filter(i=>i!==lastLine[id]))
  const rest=[0,1,2].filter(i=>i!==first)
  if(Math.random()<.5)rest.reverse()
  bag.push(first,...rest)
 }
 return lastLine[id]=bag.shift()
}
function countdown(now){
 if(finish||busted!==null||pausedAt!==null)return
 const sec=Math.max(0,Math.ceil((deadline-now)/1000))
 timer.textContent='00:'+String(sec).padStart(2,'0')
 timer.style.color=sec<=5?'#ff785f':'#88fce2'
 if(sec)return
 busted=now;phase=0;talk=null
 hit.disabled=true;hit.textContent='KONIEC CZASU'
 $('shout').textContent='Zgłoszenie • Zakłócanie ciszy'
 stopAudio()
 if(!ac)return
 bus=ac.createGain();bus.gain.value=.78;bus.connect(ac.destination)
 if($('sirenOn')?.checked===false)return
 const t=ac.currentTime,osc=ac.createOscillator(),gain=ac.createGain()
 osc.type='triangle'
 for(let i=0;i<9;i++)osc.frequency.linearRampToValueAtTime(i%2?1080:510,t+i*.31)
 gain.gain.setValueAtTime(.001,t)
 gain.gain.linearRampToValueAtTime(.21,t+.55)
 gain.gain.exponentialRampToValueAtTime(.024,t+1.55)
 gain.gain.exponentialRampToValueAtTime(.001,t+2.47)
 osc.connect(gain).connect(bus);osc.start(t);osc.stop(t+2.5)
}
async function say(id){
 const k=nextLine(id),ticket=++cue
 $('shout').textContent=(id==='police'?'Patrol':name(id))+' • '+excuses[id][k]
 const buf=await loadAudio('straz-'+id)
 if(ticket===cue&&!arena.hidden)speaks(id,buf?4.49:3,play(buf,k*4.5,4.49,.95))
}
function arrest(t){
 if(t>=1.45&&phase===0){phase=1;say('police')}
 if(t>=6.15&&phase===1){phase=2;say(p)}
 if(t>=10.6&&phase===2){
  phase=3;$('shout').textContent='Zakłócanie ciszy • Przejazd na komisariat'
  if(bus)ring(136,.19,.23,0,.32)
 }
 if(t>=12.8){
  hit.hidden=true;again.hidden=$('prize').hidden=false
  $('prize').textContent=name(p)+' • 0 RP za rundę • Bez doładowania'
 }
}

let gagAt=0,session=0,cue=0,bus
const samples=new Map()
function loadAudio(id){
 if(!ac)return Promise.resolve(null)
 if(!samples.has(id))samples.set(id,fetch('../beta/rage-'+id+'.mp3')
  .then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()})
  .then(data=>ac.decodeAudioData(data))
  .catch(()=>{samples.delete(id);return null}))
 return samples.get(id)
}
function stopAudio(){
 session++;cue++
 if(spoken){speechSynthesis.cancel();spoken=null}
 bus?.disconnect();bus=null;talk=null
}
function play(buffer,start,len,level,rate=1,delay=0){
 if(!buffer||!bus)return null
 const src=ac.createBufferSource(),gain=ac.createGain()
 src.buffer=buffer;src.playbackRate.value=rate
 gain.gain.value=level;src.connect(gain).connect(bus)
 src.start(ac.currentTime+delay,start,len)
 return gain
}
async function shout(i){
 const line=cast[p][2+i],id=++cue
 $('shout').textContent='„'+line+'”'
 const buffer=await loadAudio(p)
 if(id!==cue||arena.hidden)return
 if(buffer){speaks(p,3.22/1.22,play(buffer,3.3*i/1.22,3.22/1.22,.84));return}
 try{
  if(!voice)return
  if(spoken)speechSynthesis.cancel()
  spoken=new SpeechSynthesisUtterance(line)
  spoken.lang='pl-PL';spoken.voice=voice;spoken.rate=1.17
  spoken.pitch=[.87,.8,1.22,.95,1.05,1.4][Object.keys(cast).indexOf(p)]
  speechSynthesis.speak(spoken);speaks(p,2.4)
 }catch{}
}
async function joke(){
 const id=++cue,short=Math.random()<.6
 const [fx,laugh]=await Promise.all([loadAudio('fx'),loadAudio(p)])
 if(id!==cue||arena.hidden||finish)return
 $('shout').textContent='Prrrt!  Ha ha ha!'
 play(fx,short?10:12,short?.48:1.04,.64,1.12)
 speaks(p,3,play(laugh,13.2/1.22,2.8/1.22,.7,1.11,short?.32:.77))
}
function ring(f,level,d,delay,drop){
 const o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime+delay
 o.frequency.setValueAtTime(f,t)
 o.frequency.exponentialRampToValueAtTime(f*drop,t+d)
 v.gain.setValueAtTime(level,t);v.gain.exponentialRampToValueAtTime(.0001,t+d)
 o.connect(v).connect(bus);o.start(t);o.stop(t+d)
}
async function clang(big,cross){
 if(!bus)return
 const current=session
 ring(big?110:145+Math.random()*65,big?.35:.15,big?.55:.14,0,.24)
 const glass=cross(375)||cross(170)
 if(glass||big)for(let i=0;i<16;i++)
  ring(1900+Math.random()*4700,.027,.09+Math.random()*.23,Math.random()*.38,.99)
 const fx=await loadAudio('fx')
 if(session!==current||!fx)return
 const kind=big?7:glass?3:cross(410)||cross(240)?4:pick([0,1,2])
 const rate=[1.06,1.27,.85,.77,.94][tool]*(.88+Math.random()*.24)
 play(fx,kind*2,kind<3?.62:1.51,kind<3?.31:.46,rate)
 if(big)play(fx,6,1.45,.31,1.17,.12)
}
document.addEventListener?.('visibilitychange',()=>{
 if(arena.hidden)return
 const now=performance.now()
 if(document.hidden){pausedAt=now;ac?.suspend()}
 else if(pausedAt!==null){
  deadline+=now-pausedAt
  if(busted!==null)busted+=now-pausedAt
  if(talk)talk.until+=now-pausedAt
  pausedAt=null;previous=now;ac?.resume()
 }
})
export function rewardedPilot(){return finish?p:null}
export function closeArena(){
 show?.release();show=null
 arena.hidden=true;$('yardHead').inert=$('yardFoot').inert=false
 try{stopAudio();ac?.suspend()}catch{}
}
export function openArena(models){
 arena.hidden=false;show??=new Fight(logo);$('yardHead').inert=$('yardFoot').inert=true
 try{ac??=new AudioContext();ac.resume();voice=speechSynthesis.getVoices().find(v=>v.localService&&/^pl/i.test(v.lang))}catch{}
 function roll(){
  p=pick(Object.keys(cast));tool=pick([0,1,2,3,4]);car=pick(models)
  stopAudio()
  if(ac){bus=ac.createGain();bus.gain.value=.76;bus.connect(ac.destination);loadAudio('fx');loadAudio(p);loadAudio('straz-police');loadAudio('straz-'+p)}
  gagAt=Math.random()<.4?135:0
  clock=0;last=-5;previous=performance.now();hp=maxHP;combo=0;finish=false;show.roll(p,tool,car)
  deadline=previous+30000;pausedAt=null;busted=null
  const r=read(p)
  $('fighter').textContent=name(p)+'  /  '+tools[tool]+'  ·  '+r.xp+' RP'
  $('victim').textContent=car.name
  $('prize').hidden=again.hidden=true
  $('toMenu').textContent='← MENU'
  hit.hidden=false;hit.disabled=false;hit.textContent='UDERZ  •  SPACJA'
  $('shout').textContent='Klikaj w rytmie, żeby zwiększyć serię!'
  health();paintArena(previous);hit.focus({preventScroll:true})
 }
 again.onclick=roll
 roll()
}
function health(){
 $('hpFill').style.width=hp/maxHP*100+'%'
 $('hpText').textContent=hp+' / '+maxHP
 $('hpFill').style.background=hp<150?'#ff5364':hp<300?'#ffbd42':'#5fffc9'
}
function strike(){
 if(arena.hidden||finish||pausedAt!==null)return
 countdown(performance.now())
 if(busted!==null||clock-last<.28)return
 combo=clock-last<.85?combo+1:1;last=clock
 const final=hp<=10,before=hp,cross=n=>before>n&&hp<=n
 hp=final?0:Math.max(10,hp-7-Math.min(5,combo))
 health();clang(final,cross)
 if(before===maxHP)shout(0)
 if(cross(375))shout(1)
 if(cross(250))shout(2)
 if(gagAt&&cross(gagAt))joke()
 show.hit({before,hp,max:maxHP,combo,final,word:pickWord(combo)})
 if(final){
  $('toMenu').textContent='JAZDA · '+name(p)
  finish=true;hit.disabled=true;hit.textContent='FATALITY!'
  const r=read(p);r.xp+=100;r.ready=true;save(p,r)
  shout(3)
  $('prize').textContent=name(p)+'  +100 RP  ·  '+r.xp+' RP  ·  '+(r.warp?'Warp Zone':'Super Speed')+' '+level(r)+'/5  ⚡ 1/1'+(r.xp===200?'  ·  Warp odblokowany!':'')
 }else hit.textContent=hp<=10?'★  FATALITY  ★':'UDERZ  ×'+combo
}
hit.onclick=strike
$('brawl').onclick=strike
window.addEventListener('keydown',e=>{
 if(arena.hidden||e.code!=='Space'||finish)return
 e.preventDefault();if(!e.repeat)strike()
})
export function paintArena(now,gap=0){
 if(pausedAt!==null)return
 countdown(now)
 const quiet=!talk||now>talk.until
 const s={hp,max:maxHP,bust:busted===null?null:(now-busted)/1000,talk:quiet?null:{id:talk.id,voice:talk.node?lips.read(now/1000):{open:.35+.35*Math.sin(now/60),wide:.3,round:0,teeth:.3,loud:.5}}}
 if(gap)show.pace(gap)
 if(busted!==null){arrest(s.bust);show.frame(canvas,now,s);return}
 const dt=Math.max(0,Math.min(.06,(now-previous)/1000));previous=now;clock+=dt
 const a=clock-last
 show.frame(canvas,now,s)
 if(finish&&a>.86&&!hit.hidden){hit.hidden=true;again.hidden=$('prize').hidden=false}
}
const pickWord=n=>['ŁUP!','BĘC!','TRACH!','BACH!'][n%4]
