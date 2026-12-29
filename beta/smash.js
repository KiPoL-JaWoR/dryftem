const $=id=>document.getElementById(id)
const cast={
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
const arena=$('arena'),g=$('brawl').getContext('2d'),hit=$('smack'),again=$('again')
let p,tool,car,hp,combo,clock,last,finish,parts,ac,voice,spoken,previous
const maxHP=500
let gagAt=0,session=0,cue=0,bus
const samples=new Map()
function loadAudio(id){
 if(!ac)return Promise.resolve(null)
 if(!samples.has(id))samples.set(id,fetch('./rage-'+id+'.mp3')
  .then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()})
  .then(data=>ac.decodeAudioData(data))
  .catch(()=>{samples.delete(id);return null}))
 return samples.get(id)
}
function stopAudio(){
 session++;cue++
 if(spoken){speechSynthesis.cancel();spoken=null}
 bus?.disconnect();bus=null
}
function play(buffer,start,len,level,rate=1,delay=0){
 if(!buffer||!bus)return
 const src=ac.createBufferSource(),gain=ac.createGain()
 src.buffer=buffer;src.playbackRate.value=rate
 gain.gain.value=level;src.connect(gain).connect(bus)
 src.start(ac.currentTime+delay,start,len)
}
async function shout(i){
 const line=cast[p][2+i],id=++cue
 $('shout').textContent='„'+line+'”'
 const buffer=await loadAudio(p)
 if(id!==cue||arena.hidden)return
 if(buffer){play(buffer,3.3*i/1.22,3.22/1.22,.84);return}
 try{
  if(!voice)return
  if(spoken)speechSynthesis.cancel()
  spoken=new SpeechSynthesisUtterance(line)
  spoken.lang='pl-PL';spoken.voice=voice;spoken.rate=1.17
  spoken.pitch=[.8,1.22,.95,1.05,1.4][Object.keys(cast).indexOf(p)]
  speechSynthesis.speak(spoken)
 }catch{}
}
async function joke(){
 const id=++cue,short=Math.random()<.6
 const [fx,laugh]=await Promise.all([loadAudio('fx'),loadAudio(p)])
 if(id!==cue||arena.hidden||finish)return
 $('shout').textContent='Prrrt!  Ha ha ha!'
 play(fx,short?10:12,short?.48:1.04,.64,1.12)
 play(laugh,13.2/1.22,2.8/1.22,.7,1.11,short?.32:.77)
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
 if(!arena.hidden&&ac){if(document.hidden)ac.suspend();else ac.resume()}
})
export function rewardedPilot(){return finish?p:null}
export function closeArena(){
 arena.hidden=true;$('yardHead').inert=$('yardFoot').inert=false
 try{stopAudio();ac?.suspend()}catch{}
}
export function openArena(models){
 arena.hidden=false;$('yardHead').inert=$('yardFoot').inert=true
 try{ac??=new AudioContext();ac.resume();voice=speechSynthesis.getVoices().find(v=>v.localService&&/^pl/i.test(v.lang))}catch{}
 function roll(){
  p=pick(Object.keys(cast));tool=pick([0,1,2,3,4]);car=pick(models)
  stopAudio()
  if(ac){bus=ac.createGain();bus.gain.value=.76;bus.connect(ac.destination);loadAudio('fx');loadAudio(p)}
  gagAt=Math.random()<.4?135:0
  clock=0;last=-5;previous=performance.now();hp=maxHP;combo=0;finish=false;parts=[]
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
 if(arena.hidden||finish||clock-last<.28)return
 combo=clock-last<.85?combo+1:1;last=clock
 const final=hp<=10,before=hp,cross=n=>before>n&&hp<=n
 hp=final?0:Math.max(10,hp-7-Math.min(5,combo))
 health();clang(final,cross)
 if(before===maxHP)shout(0)
 if(cross(375))shout(1)
 if(cross(250))shout(2)
 if(gagAt&&cross(gagAt))joke()
 for(let i=0;i<(final?66:15);i++){
  parts.push({x:final?255+Math.random()*245:251,y:178,vx:(Math.random()-.4)*330,vy:-70-Math.random()*245,c:pick(['#ffce42','#fff4ba','#ff613f','#b7edff']),size:2+Math.random()*6})
 }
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
const ink='#100e22',cream='#fff0c8'
function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)}
function txt(s,x,y,size,c){
 g.fillStyle=c;g.textAlign='center';g.font='italic 1000 '+size+'px Arial';g.fillText(s,x,y)
}
function poly(c,...a){
 g.fillStyle=c;g.beginPath();for(let i=0;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);g.closePath();g.fill()
}
function disc(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
function shop(){
 box(0,0,640,300,'#191a35')
 for(let j=0;j<14;j++)for(let i=-1;i<17;i++)box(i*41+j%2*20,j*15,39,13,(i*7+j)%5?'#292744':'#342e52')
 box(93,0,454,220,ink);for(let y=0;y<216;y+=12)box(105,y,430,10,y<100?'#3e4260':'#30354e')
 for(let x of [78,542]){
  box(x,0,20,222,'#545076');box(x+4,0,4,220,'#9180a6')
  for(let i=0;i<5;i++)poly('#ffb438',x,122+i*19,x+20,112+i*19,x+20,121+i*19,x,131+i*19)
 }
 box(0,210,640,90,'#252341');box(0,210,640,3,'#151326')
 for(let y of [228,254,293])box(0,y,640,2,'#3b3557')
 for(let i=-4;i<=4;i++)poly('#443957',320+i*74,210,323+i*74,210,324+i*106,300,320+i*106,300)
 for(let x of [130,410]){
  poly('#8eeeff15',x,16,x+100,16,x+175,209,x-85,209)
  box(x,9,100,10,'#7cf9ff');box(x,10,100,5,'white')
 }
 box(211,12,218,49,ink);box(215,16,210,41,'#703351');box(217,18,206,37,'#281931')
 txt('U ZIOMKA',320,46,29,'#ffb25d')
 for(let i=0;i<5;i++){box(567,195-i*16,60,15,ink);box(570,197-i*16,54,4,'#47435d')}
 box(3,146,69,65,ink);for(let i=0;i<4;i++){box(5,149+i*15,64,12,'#bc3b51');box(20,149+i*15,32,3,'#f4af87')}
}
function fighter(a){
 const c=cast[p][1],skin='#ffb182',swing=a<.3?Math.sin(Math.PI*Math.pow(a/.3,.57)):0
 g.save();g.translate(150+18*swing,234-(finish?Math.abs(Math.sin(clock*6))*12:0));g.scale(4,4)
 const r=(x,y,w,h,col=ink)=>box(x,y,w,h,col)
 r(-10,-9,8,9);r(3,-9,8,9);r(-12,-2,11,3);r(3,-2,11,3)
 r(-9,-9,6,6,'#42507c');r(4,-9,6,6,'#42507c')
 r(-8,-21,17,14);r(-7,-20,15,11,c);r(-7,-18,4,9,'#06162b60');r(2,-19,2,10,ink)
 r(-11,-17,5,8);r(-10,-15,4,5,skin)
 r(-6,-32,15,13);r(-4,-30,12,9,skin);r(7,-26,3,3,skin);r(5,-27,2,2);r(3,-28,3,1);r(5,-23,4,2)
 if(p==='original'||p==='maciek'){r(-5,-24,8,5,'#4c2832');r(2,-21,5,2,'#4c2832')}
 if(p==='japczan'||p==='skrzatu'){r(-2,-27,12,3);r(5,-27,2,2,'#84ffe4')}
 if(p==='maniek'){r(-6,-33,10,5,'#f4bd6d');r(-6,-35,5,3,'#f4bd6d')}
 else{r(-6,-34,14,5,c);r(p==='maciek'?-10:0,-30,12,2,c)}
 g.translate(5,-16);g.rotate(-1.85+2.17*swing)
 r(-2,-3,13,6);r(-1,-2,7,4,c);r(6,-2,5,4,skin)
 r(8,-1,16,3);r(8,-1,16,2,'#b1d5e0')
 if(tool===0){r(19,-4,5,9,'#9cc0d7');r(22,-5,5,3,cream);r(22,3,5,3,cream)}
 if(tool===1){disc(23,0,6,'#bab9c2');disc(23,0,5,'#33324b')}
 if(tool===2){r(10,-1,14,2,'#ebaf6a');r(21,-4,4,9,'#ff5844');r(24,-6,2,13,'#c32349')}
 if(tool===3){r(19,-6,7,13);r(20,-4,5,9,'#726579')}
 if(tool===4){r(9,-2,19,5,'#e8933a');r(11,-3,15,5,'#ffc752');for(let x=13;x<26;x+=4)r(x,-3,2,3,cream)}
 g.restore()
}
function wreck(a,percent){
 const c=car.paint<0x151515?'#41455e':'#'+car.paint.toString(16).padStart(6,'0')
 const dent=1-percent/100,crush=finish?Math.min(1,a*3):0
 const kick=Math.max(0,1-a*4),hood=car.golf?315:340,end=car.wagon?528:car.coupe?461:490
 g.save();g.translate(8*kick,240-9*kick);g.scale(1,1-.23*dent-.52*crush);g.translate(0,-240)
 poly(ink,235,222,239,166,hood-29,155,hood+24,113,end,113,531,151,550,157,554,222)
 poly(c,240,217,244,170,hood-26,159,hood+25,118,end-3,118,527,155,546,161,548,217)
 poly('#10172e',hood-19,156,hood+30,122,end-6,122,car.coupe?493:520,156)
 if(percent>34){
  poly('#4986a4',hood-9,152,hood+31,126,403,126,403,152)
  poly('#39667c',412,126,end-10,126,car.coupe?483:509,152,412,152)
  poly('#baf2ff88',hood+34,126,hood+55,126,hood+28,152,hood+5,152)
 }
 if(percent<=75)for(let i=0;i<6;i++)poly('#b2ecff',365,141,365+20*Math.sin(i),141+17*Math.cos(i),366,144)
 box(243,175,303,5,'#ffffff66');box(242,192,305,6,ink);box(243,205,306,12,'#0005')
 box(536,165,14,18,'#ff424b');box(387,166,17,5,ink)
 txt('#DRYFTEM',404,198,16,'white')
 if(percent>80)box(239,173,29,13,cream)
 if(percent<65)poly(ink,239,171,287,156,270,179,311,190,258,188,270,209,238,202)
 if(percent<=48)poly(c,250,124,320,158,316,164,244,135)
 if(percent<=82){g.save();g.translate(235,211);g.rotate(.66);box(0,0,49,11,'#817689');g.restore()}
 g.restore()
 for(const x of [307,484]){
  const t=finish?Math.min(1,a):0
  g.save();g.translate(x+t*(x===307?-72:110),215-105*Math.sin(t*Math.PI)+t*18);g.rotate(t*10)
  disc(0,0,29,ink);disc(0,0,19,'#9bacca');disc(0,0,15,'#2f314a')
  for(let i=0;i<5;i++){g.rotate(Math.PI*2/5);box(-2,-17,5,17,'#e1e3e7')}
  disc(0,0,5,ink);g.restore()
 }
 if(percent<50)for(let i=0;i<7;i++){
  const t=(clock*1.2+i/7)%1
  disc(262+Math.sin(7*t)*9+32*t,164-93*t,5+15*t,'#8596ad77')
 }
 if(finish){
  const t=Math.min(1,a*.8)
  g.save();g.translate(407+t*124,167-136*Math.sin(Math.PI*t)+91*t);g.rotate(t*12)
  box(-41,-10,83,21,ink);box(-39,-8,79,17,cream);txt(car.plate,0,5,12,ink);g.restore()
 }
}
export function paintArena(now){
 const dt=Math.max(0,Math.min(.06,(now-previous)/1000));previous=now;clock+=dt
 const a=clock-last
 g.save()
 if(a<.14&&!matchMedia('(prefers-reduced-motion: reduce)').matches)g.translate(Math.round(4*Math.sin(a*130)),Math.round(3*Math.cos(a*90)))
 shop()
 box(104,232,444,10,'#0c0d23')
 wreck(a,100*hp/maxHP);fighter(a)
 for(const b of parts){
  b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=610*dt
  box(b.x,b.y,b.size,b.size,b.c)
 }
 parts=parts.filter(b=>b.y<285)
 if(a<.45&&!finish){
  txt(pickWord(combo),249,102-50*a,31,ink);txt(pickWord(combo),247,99-50*a,31,'#ffce42')
 }
 if(finish){
  txt('FATALITY!',322,106,52,ink);txt('FATALITY!',319,101,52,'#ff5e43')
  if(a>.86&&!hit.hidden){hit.hidden=true;again.hidden=$('prize').hidden=false}
 }
 g.restore()
}
const pickWord=n=>['ŁUP!','BĘC!','TRACH!','BACH!'][n%4]
