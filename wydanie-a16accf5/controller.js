const defs={gas:['Gaz',7],brake:['Hamulec / wsteczny',6],hand:['Ręczny',1],clutch:['Sprzęgło · Pro',4],view:['Kamera',3],power:['Supermoc',0],reset:['Wyprostuj auto',2],talk:['CB · przytrzymaj',5],lights:['Światła',12],pause:['Pauza / wznów',9]}
const names=['✕ / A','○ / B','□ / X','△ / Y','L1 / LB','R1 / RB','L2 / LT','R2 / RT','Share / View','Options / Menu','L3 / LS','R3 / RS','↑','↓','←','→']
const defaults={dead:12,gain:100,curve:135,assist:100,buzz:70,hide:true,on:true}
const ranges={dead:['Martwa strefa',0,40],gain:['Czułość skrętu',50,160],curve:['Krzywa skrętu',70,220],assist:['Siła automatycznej kontry',0,100],buzz:['Wibracje',0,100]}
const key='beta_dryftemPad1',clamp=x=>Math.min(1,Math.max(0,x))
const neutral={turn:0,gas:0,brake:0,hand:false,clutch:false,look:0,pitch:0,talk:false,strength:1}
export function axis(v,d,g=100,k=100){
 return Math.sign(v||0)*clamp(clamp((Math.abs(v||0)-d/100)/(1-d/100))**(k/100)*g/100)
}
export function controller(action){
 const $=id=>document.getElementById(id)
 let config={},map={},device=null,last=[],status='',armed=false,next=0,focused=true
 let prior={},ptt=false,using=false,noticeTimer,waiting=false
 const ui=$('gpPanel'),out={...neutral}
 function init(data={}){
  config={...defaults}
  for(const [id,[,min,max]] of Object.entries(ranges))if(Number.isFinite(data[id]))config[id]=Math.min(max,Math.max(min,data[id]))
  for(const id of ['hide','on'])if(typeof data[id]==='boolean')config[id]=data[id]
  map=Object.fromEntries(Object.entries(defs).map(([id,[,n]])=>[id,n]))
  if(data.map){
   const b=Object.keys(map).map(id=>data.map[id])
   if(new Set(b).size===b.length&&b.every(n=>Number.isInteger(n)&&n>=0&&n<16))for(const id in map)map[id]=data.map[id]
  }
 }
 try{init(JSON.parse(localStorage.getItem(key)||'{}')||{})}catch{init()}
 function save(){try{localStorage.setItem(key,JSON.stringify({...config,map}))}catch{}}
 function refresh(){
  for(const id in ranges){
   $('gp'+id).value=config[id]
   $('gpVal'+id).textContent=id==='curve'?(config[id]/100).toFixed(2):config[id]+'%'
  }
  for(const id of ['on','hide'])$('gp'+id).checked=config[id]
  for(const id in map)$('bind'+id).value=map[id]
 }
 $('gpRanges').innerHTML=Object.entries(ranges).map(([id,[label,min,max]])=>
  '<label>'+label+' <output id="gpVal'+id+'"></output><input type="range" min="'+min+'" max="'+max+'" id="gp'+id+'"></label>').join('')
 const options=names.map((name,i)=>'<option value="'+i+'">'+name+'</option>').join('')
 $('gpBinds').innerHTML=Object.entries(defs).map(([id,[title]])=>'<label>'+title+'<select id="bind'+id+'">'+options+'</select></label>').join('')
 for(const id in ranges)$('gp'+id).oninput=e=>{config[id]=+e.target.value;refresh();save()}
 for(const id of ['on','hide'])$('gp'+id).onchange=e=>{config[id]=e.target.checked;armed=false;save()}
 for(const id in map)$('bind'+id).onchange=e=>{
  const n=+e.target.value,other=Object.keys(map).find(k=>map[k]===n)
  if(other)map[other]=map[id]
  map[id]=n;refresh();save()
 }
 refresh()
 $('gpReset').onclick=()=>{init();refresh();save()}
 $('gpOpen').onclick=()=>ui.showModal()
 $('gpClose').onclick=()=>ui.close()
 function buzz(ms,strong,weak=strong,test=false){
  if(!config.buzz||!device||(!test&&(!using||performance.now()<next)))return
  const actuator=device.vibrationActuator
  const scale=config.buzz/100
  const fail=()=>{if(test)$('gpFeedback').textContent='Wibracje niedostępne w tej przeglądarce lub na tym padzie.'}
  next=performance.now()+ms
  try{
   if(actuator?.playEffect)Promise.resolve(actuator.playEffect('dual-rumble',{duration:ms,startDelay:0,strongMagnitude:strong*scale,weakMagnitude:weak*scale})).then(x=>{if(x===false)fail()},fail)
   else if(device.hapticActuators?.[0]?.pulse)Promise.resolve(device.hapticActuators[0].pulse(strong*scale,ms)).catch(fail)
   else fail()
  }catch{fail()}
 }
 $('gpTest').onclick=()=>{
  $('gpFeedback').textContent=!device?'Najpierw podłącz pad.':!config.buzz?'Zwiększ siłę wibracji.':'Test wibracji • 0,35 s'
  buzz(350,1,.65,true)
 }
 function gate(on){
  if(on!==ptt){ptt=on;action('talk',on)}
 }
 function clear(){
  Object.assign(out,neutral);gate(false);armed=using=false;prior={}
  document.body.classList.remove('padActive')
 }
 window.addEventListener('blur',()=>{focused=false;clear()})
 window.addEventListener('focus',()=>{focused=true})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()})
 window.addEventListener('gamepaddisconnected',e=>{if(device?.index===e.gamepad.index)clear()})
 const val=(b,i)=>clamp(b[i]?.value??Number(!!b[i]?.pressed))
 function poll(mode,blocked){
  let pads=[]
  try{pads=Array.from(navigator.getGamepads?.()||[]).filter(p=>p&&p.connected!==false)}catch{}
  const standard=pads.filter(p=>p.mapping==='standard')
  const current=standard.find(g=>g.index===device?.index)
  const active=g=>g.buttons.some(b=>b.pressed)||g.axes.some(v=>Math.abs(v)>.25)
  const p=current&&active(current)?current:standard.find(active)||current||standard[0]
  if(p?.index!==device?.index||p?.id!==device?.id){
   clear();last=[];waiting=false
   const toast=$('gpToast')
   toast.textContent=p?'🎮 Pad połączony':'Pad odłączony · dotyk i klawiatura aktywne'
   clearTimeout(noticeTimer);toast.hidden=false;noticeTimer=setTimeout(()=>toast.hidden=true,2300)
   $('gpFeedback').textContent=''
  }
  device=p
  const msg=p?p.id:!navigator.getGamepads?'Przeglądarka nie obsługuje padów.':pads.length?'Niestandardowy układ pada. Spróbuj innego trybu połączenia.':'Podłącz pad i naciśnij dowolny przycisk.'
  if(status!==msg){status=msg;$('gpStatus').textContent=msg;$('gpOpen').textContent=p?'🎮 Kontroler · połączony':'🎮 Kontroler'}
  if(!p){if(ui.open)$('gpRead').textContent='Brak sygnału';return}
  const b=p.buttons,a=p.axes,values={}
  for(const id in map){const v=val(b,map[id]);values[id]=id==='gas'||id==='brake'?clamp((v-.035)/.965):v>.5}
  const turn=axis(a[0],config.dead,config.gain,config.curve)
  const look=axis(a[2],config.dead),pitch=axis(a[3],config.dead)
  const edge=id=>values[id]&&!last[id]
  if(ui.open){
   const held=names.filter((_,i)=>val(b,i)>.1).join(' + ')
   $('gpRead').textContent='Skręt '+Math.round(turn*100)+'%  ·  Gaz '+Math.round(values.gas*100)+'%  ·  Hamulec '+Math.round(values.brake*100)+'%\nKamera '+Math.round(look*100)+' / '+Math.round(pitch*100)+'   '+held
  }
  if(!config.on||!focused||document.hidden||blocked||ui.open||!mode||mode===4){
   if(armed||using||ptt)clear()
   if(waiting){waiting=false;$('gpToast').hidden=true}
   last=values;return
  }
  if(!armed){
   armed=!Object.values(values).some(Boolean)&&!turn&&!look&&!pitch
   if(!armed&&!waiting){
    waiting=true
    const toast=$('gpToast')
    toast.textContent='Puść przyciski i wycentruj gałki, aby aktywować pad.'
    clearTimeout(noticeTimer);toast.hidden=false
   }else if(armed&&waiting){waiting=false;$('gpToast').hidden=true}
   last=values;return
  }
  if(edge('pause')&&(mode===1||mode===2)){last=values;clear();action('pause');return}
  if(mode===3&&(edge('power')||edge('pause')))action('launch')
  if(mode!==1){last=values;return}
  if(turn||look||pitch||Object.values(values).some(Boolean))using=true
  document.body.classList.toggle('padActive',using&&config.hide)
  Object.assign(out,{turn,look,pitch,gas:values.gas,brake:values.brake,hand:values.hand,clutch:values.clutch,strength:using?config.assist/100:1})
  gate(values.talk)
  for(const id of ['view','reset','lights','power'])if(edge(id))action(id)
  last=values
 }
 function feedback(c){
  if(!using)return
  const gear=c.gear||0,sand=!!(c.sand||c.off),flat=c.wear>=1,limit=c.rpm>=7350
  if(flat&&!prior.flat)buzz(290,.95,.8)
  else if(gear&&prior.gear&&gear!==prior.gear)buzz(65,.3,.5)
  else if(limit)buzz(90,.18,.6)
  else if(sand&&c.speed>4)buzz(115,.2,.26)
  prior={gear,flat}
 }
 return {out,poll,feedback,buzz,clear}
}
