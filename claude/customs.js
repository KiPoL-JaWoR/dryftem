import {condition,repair,summary} from './impact.js'
import {climate} from './src/physics/Conditions.js'
import {revs} from './exhaust.js?v=exh1'
import {EXHAUSTS,exhaustOf} from './src/audio/Exhausts.js'
import {STYLES,TEXTS,fits,stockSticker,drawSticker,W as stickerW,H as stickerH} from './src/vehicles/Stickers.js'
// Rear longitudinal and lateral limits, relative to the stock tyre.
const tyres=new Map([
 ['',{name:'Seria',traction:1,side:1}],
 ['river',{name:'Z rzeki',traction:.75,side:.83}],
 ['fresh',{name:'Prawie nowe',traction:1.16,side:1.07}],
 ['pro',{name:'Gałgany nalewatory pro',traction:1.36,side:1.14}]
])
const stock={rearTyre:'',turbo:false,lsd:false,hydro:false,angle:false,v8:false,light:false,
 frontGrip:120,frontBar:2.2,steerDeg:40,diffLock:40,camber:0,rearCamber:0,counter:100,handPower:60,spring:0,pressure:2.2,height:0,paint:'',rim:'',sticker:'',stickerStyle:'',pipe:false,exhaust:'',
 rhd:false,wear:false,smoke:true,flame:true,shake:false}
// Szerszeń Mańka. Zero spring offset corresponds to 50% in the garage.
export const starterId=4,patrolId=9
const maniekSetup={rearTyre:'',handPower:100,counter:100,steerDeg:70,diffLock:100,
 frontBar:1.9,pressure:2.5,camber:7,rearCamber:0,spring:0,frontGrip:130,
 turbo:true,v8:true,lsd:true,hydro:true,angle:true,light:true,height:-5,rhd:false}
const parts=['rearTyre','frontBar','steerDeg','diffLock','camber','rearCamber','counter','turbo','lsd','hydro','angle','v8','light','frontGrip','spring','pressure','height']
const cache=new Map()
const ranges={frontGrip:[80,150],spring:[-2,2],pressure:[1.5,4.5],height:[-5,2],frontBar:[1.5,3.5],steerDeg:[35,70],diffLock:[0,100],camber:[0,10],rearCamber:[0,10],counter:[0,100],handPower:[10,100]}
function decode(data){
 const s={...stock}
 for(const k in s)if(typeof data?.[k]===typeof s[k])s[k]=data[k]
 for(const [k,[min,max]] of Object.entries(ranges))if(!(s[k]>=min&&s[k]<=max))s[k]=stock[k]
 if(!tyres.has(s.rearTyre))s.rearTyre=stock.rearTyre
 if(!EXHAUSTS.has(s.exhaust))s.exhaust=stock.exhaust
 if(data?.steerDeg==null&&s.angle)s.steerDeg=53
 if(data?.diffLock==null&&s.lsd)s.diffLock=80
 s.angle=s.steerDeg>40;s.lsd=s.diffLock>=60
 return s
}
export function settings(id){
 if(!cache.has(id)){
  let data
  try{data=JSON.parse(localStorage.getItem('beta_ccg1_'+id))}catch{}
  // The patrol car keeps its service setup; only wear can be switched.
  const s=decode(id===patrolId?{wear:data?.wear}:data??(id===starterId?maniekSetup:null))
  cache.set(id,s)
 }
 return cache.get(id)
}
const chassisTuned=s=>parts.some(k=>s[k]!==stock[k])
export const modified=s=>chassisTuned(s)||(s.handPower??60)!==stock.handPower
export function spec(s,base,build){
 const mass=base.mass+(s.v8?52:0)+(s.turbo?17:0)-(s.light?110:0)
 const factor=(s.v8?1.26:1)*(s.turbo?1.32:1)
 return {mass,hp:Math.round(build.hp*factor)}
}
const SUMMER=climate(true,'day')
// Chosen before a drive: do tyres and engine wear out and fail?
export function setWear(id,on){
 const s=settings(id);s.wear=on
 try{localStorage.setItem('beta_ccg1_'+id,JSON.stringify(s))}catch{}
}
export function thermal(c,s,h,gas){
 const heat=Math.min(1,Math.abs(c.speed*Math.sin(c.slip))/10+c.spin*.38+c.circle*.65+c.lock*c.speed*.045)*(c.sandMask?.25:1)
 c.boost=(c.boost||0)+((gas?1:0)-(c.boost||0))*(1-Math.exp(-h*(gas?2.1:5)))
 if(!s.wear)return
 if(c.fault)return
 c.bias??=Math.random()<.5?-.08:.08
 const side=Math.max(-.24,Math.min(.24,c.bias+c.slip*.22))
 // A part lasts twice as long in summer sun as it once did, longer still when it is cold.
 const W=c.climate||SUMMER,tyrePace=.42/W.tyre,enginePace=.5/W.engine
 c.rearTemp??=[Math.max(0,W.air),Math.max(0,W.air)];c.rearWear??=[0,0]
 for(let i=0;i<2;i++){
  // A tyre already torn has nothing left to burst.
  if(c.fail?.torn>>(i?3:1)&1){c.rearTemp[i]=Math.max(W.air,c.rearTemp[i]-h*6);continue}
  // Only a sliding or spinning tyre heats up. One that rolls cools down.
  const load=(heat<.1?0:heat)*(1+(i?-side:side)),T=c.rearTemp[i],rolls=1-Math.min(1,load*4)
  const cooling=(1-rolls)*tyrePace*(.028+c.speed*.00085)+rolls*(.03+c.speed*.0011)*W.cool
  c.rearTemp[i]=Math.min(200,T+h*(load*13*tyrePace-(T-W.air)*cooling))
  c.rearWear[i]=Math.min(.99,c.rearWear[i]+h*tyrePace*load*(.003+Math.max(0,T-85)*.00014))
 }
 c.temp=Math.max(...c.rearTemp);c.wear=Math.max(...c.rearWear)
 // The engine overheats near the limiter and cools at any lower revs.
 const high=gas?Math.max(0,Math.min(1,(revs(c)-5700)/1400)):0,over=(c.water??82)-80
 c.water=Math.min(120,80+over+h*(high*enginePace*(1.94+Number(s.turbo)*.37)*(.35+.65*c.gas)
  -over*(high*enginePace*(.029+c.speed*.0023)+(1-high)*(.035+c.speed*.0023)*W.cool)))
 if(c.water>=120&&c.fail?.boil==null)c.fault='engine'
 else if(c.temp>=200){
  const i=c.rearTemp[0]===c.rearTemp[1]?Number(side<0):Number(c.rearTemp[1]>c.rearTemp[0])
  c.fault=i?'right':'left';c.rearWear[i]=c.wear=1
 }
}
export function repaired(c){
 if(c.fault==='engine')c.water=82
 else{
  const i=Number(c.fault==='right')
  c.rearTemp[i]=24;c.rearWear[i]=0
 }
 c.rearTemp=c.rearTemp.map(v=>24+(v-24)*.68)
 c.wear=Math.max(...c.rearWear);c.temp=Math.max(...c.rearTemp)
 c.water=82+((c.water??82)-82)*.65;c.fault=null
}
export function dynamics(c,s,base,build){
 if(!chassisTuned(s)&&!s.wear)return [base,build]
 const {mass}=spec(s,base,build)
 const tyre=tyres.get(s.rearTyre)||tyres.get("")
 const power=(s.v8?1.26:1)*(s.turbo?1+.32*c.boost:1)*(c.water>115?.69:1)
 const grip=(1-(s.pressure-2.2)*.105-s.spring*.018)*(c.wear===1?.43:1-(c.wear||0)*.13-Math.max(0,(c.temp||0)-105)*.0015)
 return [{...base,mass,traction:tyre.traction,sideGrip:tyre.side,inertia:base.inertia*mass/base.mass*(1-s.spring*.037),grip:base.grip*grip*(1-.0017*(s.rearCamber||0)**2),
  rack:base.rack*(1+(s.steerDeg-40)*.014),response:base.response*(s.v8?1.28:1),hp:base.hp*power,
  thrust:base.thrust*power*(s.v8?1.09:1),spin:base.spin*(1+(s.diffLock-40)*.0025)},
  {...build,hp:build.hp*power,lag:build.lag*(s.v8?1.28:1)}]
}
export function install(dialog,id,name,base,build,apply,preview,listen,model={}){
 const s={...settings(id)}
 const items=(pairs)=>pairs.map(([k,title,detail])=>`<label><input type="checkbox" name="${k}"><span>${title}<small>${detail}</small></span></label>`).join('')
 const slider=(k,title,min,max,step,unit)=>`<label class="ccrange"><span>${title} <output id="out${k}"></output>&nbsp;${unit}</span><input name="${k}" type="range" min="${min}" max="${max}" step="${step}"></label>`
 const select=(k,title,opts)=>`<label>${title}<select name="${k}"><option value="">Seria</option>${opts.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></label>`
 dialog.innerHTML=`<form><header><small>Classic Customs Garage</small>
 <select id="teamPick" aria-label="Wybierz samochód · #DRYFTEM Official Team">
 <optgroup label="#DRYFTEM Official Team"><option value="7">#DRYFTEM 01 · Fioletowa rama</option><option value="8">#DRYFTEM 02 · Czarna rama</option></optgroup>
 <optgroup label="Garaż"><option value="0">E36 Compact</option><option value="1">E46 Coupé · czarne</option><option value="2">E46 Coupé · czerwone</option><option value="3">E36 Touring</option><option value="4">E46 Compact Turbo</option><option value="5">Golf IV</option><option value="6">E36 Kameleon</option></optgroup></select><button type="button" aria-label="Anuluj">×</button></header>
 <div class="ccStage">
 <div class="ccScreen">
 <button type="button" class="ccCompare" aria-pressed="false">Porównaj</button>
 <div class="ccZoom"><button type="button" data-zoom="1.17" aria-label="Przybliż">+</button><button type="button" data-zoom=".855" aria-label="Oddal">−</button></div>
 <div class="ccHint">Przeciągnij, aby obrócić · Zbliż dwoma palcami</div>
 </div>
 <div class="ccViews">${[['all','Auto'],['front','Przód'],['side','Bok'],['back','Tył'],['cut','Podwozie'],['engine','Silnik']].map(([key,title])=>`<button type="button" data-view="${key}">${title}</button>`).join('')}</div>
 <div class="ccCaption"></div>
 </div>
 <div class="ccOptions"><h2>${name}</h2><strong></strong><p></p>
 <nav>${['Wygląd','Mechanika','Kabina','Efekty','Tuning'].map((title,i)=>`<button type="button" data-panel="${i}">${title}</button>`).join('')}</nav>
 <div class="ccScroll">
 <div data-page="0">
 <div class="swatches" aria-label="Kolory nadwozia"></div><section>
 ${select('paint','Lakier',[['#e64415','Lawa'],['#253bea','Kobalt'],['#e9edf4','Perła'],['#16191d','Grafit'],['#95ca19','Limonka']])}
 ${select('rim','Felgi',[['#d49335','Złote'],['#f7f8ff','Białe'],['#34353b','Grafitowe']])}
 ${items([['pipe','Wydech XL','Większe końcówki']])}</section>
 <fieldset class="ccStickers"><legend>Naklejka na tylnej szybie</legend>
 <label>Napis<select name="sticker"><option value="">Seria</option>${TEXTS.map(([group,list])=>`<optgroup label="${group}">${list.map(v=>`<option>${v}</option>`).join('')}</optgroup>`).join('')}</select></label>
 <div role="radiogroup" aria-label="Rodzaj naklejki">${STYLES.map(([v,title])=>`<label><input type="radio" name="stickerStyle" value="${v}"><canvas width="${stickerW/2}" height="${stickerH/2}" aria-hidden="true"></canvas><span>${title}</span></label>`).join('')}</div>
 </fieldset>
 </div>
 <div data-page="1"><section>
 <button type="button" id="ccFix"></button>
 <button type="button" id="ccTune">Tuning zaawansowany · zapisz zestaw ›</button>
 ${slider('frontGrip','Przyczepność przodu',80,150,1,'%')}
 <div class="ccGrip" role="group" aria-label="Ustawienia przyczepności przodu">
 ${[[100,'Standard'],[110,'Sport'],[120,'Drift'],[130,'Pro Drift']].map(([value,label])=>`<button type="button" data-grip="${value}">${label}<br>${value}%</button>`).join('')}
 </div>
 ${items([['turbo','Turbo +32%','Moc narasta z opóźnieniem'],['v8','Swap V8 +26%','Mocniejszy dół i bas · +52 kg'],['lsd','Ciaśniejsza szpera','Łatwiej utrzymać bok'],['hydro','Hydro Sport','Szybsze zerwanie przyczepności'],['angle','Większy skręt','Więcej miejsca na kontrę'],['light','Odchudzanie','−110 kg · szybsza reakcja']])}
 ${slider('height','Wysokość',-5,2,1,'cm')}
 </section></div>
 <div data-page="4">
 <div class="ccSlots"><select aria-label="Zestaw dla tego auta" id="ccSlot"><option value="1">Zestaw 1</option><option value="2">Zestaw 2</option><option value="3">Zestaw 3</option></select><button type="button" id="ccLoad">Wczytaj</button><button type="button" id="ccSave">Zapisz</button></div>
 ${id===starterId?'<button type="button" id="ccManiek" style="width:100%">Nastawy Mańka · V8 Turbo</button>':''}
 <small id="ccInfo" role="status"></small>
 <section class="ccExhaust">
 <label class="ccTyres">Wydech
 <select name="exhaust">${Array.from(EXHAUSTS,([key,e])=>`<option value="${key}">${e.name}</option>`).join('')}</select>
 <small id="exhaustInfo"></small></label>
 <button type="button" id="ccRev">▶ Odpal i przegazuj</button>
 </section>
 <section>
 <label class="ccTyres">Opony tylne
 <select name="rearTyre">${Array.from(tyres,([key,t])=>`<option value="${key}">${t.name}</option>`).join('')}</select>
 <small id="rearTyreInfo"></small></label>
 ${slider('handPower','Siła ręcznego',10,100,5,'%')}
 ${slider('counter','Siła kontry',0,100,1,'%')}
 ${slider('steerDeg','Kąt skrętu',35,70,1,'°')}
 ${slider('diffLock','Blokada dyfra',0,100,1,'%')}
 ${slider('frontBar','Ciśnienie przodu',1.5,3.5,.1,'bar')}
 ${slider('pressure','Ciśnienie tyłu',1.5,4.5,.1,'bar')}
 ${slider('camber','Negatyw przodu',0,10,.5,'°')}
 ${slider('rearCamber','Negatyw tyłu',0,10,.5,'°')}
 ${slider('spring','Zawieszenie',0,100,1,'%')}
 </section><small>Kontra działa z włączoną asystą. Na padzie siła zależy też od ustawień kontrolera. Aby kopnąć sprzęgło, przytrzymaj gaz, wciśnij sprzęgło i puść je po chwili.</small>
 </div>
 <div data-page="2"><h3>Kabina · <span id="ccSide"></span></h3><section>
 ${items([['rhd','Przekładka JDM','Kierownica i fotel kierowcy po prawej']])}
 <small class="ccNote">Widok zmienisz przyciskiem KABINA lub klawiszem C. Przekładka nie wpływa na ranking.</small>
 </section></div>
 <div data-page="3"><section>${items([['wear','Zużycie','Wystrzał opony przy 200°C · awaria chłodnicy przy 120°C'],['smoke','Dym z opon','Zależny od jakości grafiki'],['flame','Ogień i strzały','Przy odjęciu gazu'],['shake','Drgania kamery','Wysokie obroty']])}</section>
</div>
 </div></div>
 <footer><button type="button" id="ccCancel">Anuluj</button><button type="button" id="ccReset">Seria</button><button type="submit">Zamontuj ✓</button></footer></form>`
 const f=dialog.querySelector('form')
 const display=preview(dialog,id)
 const fix=f.querySelector('#ccFix')
 function status(){
  const damage=condition(id)
  fix.textContent=damage?'Napraw samochód · '+summary(damage):'Samochód sprawny'
  fix.disabled=!damage
 }
 fix.onclick=()=>{repair(id);display(s,'reset');status()}
 status()
 const compare=f.querySelector('.ccCompare')
 const paint=f.elements.namedItem('paint')
 const swatches=f.querySelector('.swatches')
 for(const option of paint.options){
  const b=document.createElement('button')
  b.type='button';b.title=option.textContent;b.setAttribute('aria-label','Lakier · '+b.title)
  b.style.background=option.value||'linear-gradient(135deg,#45536a 47%,#fff 48% 52%,#121a27 53%)'
  b.dataset.paint=option.value
  b.onclick=()=>{paint.value=option.value;s.paint=paint.value;update('paint')}
  swatches.append(b)
 }
 function describe(shown){
  const stats=spec(shown,base,build)
  const tyre=tyres.get(shown.rearTyre)||tyres.get('')
  f.querySelector('#rearTyreInfo').textContent=tyre.name+' · Trakcja '+Math.round(100*tyre.traction)+'% · Przyczepność boczna '+Math.round(100*tyre.side)+'%'
  f.querySelector('#exhaustInfo').textContent=exhaustOf(shown).detail+' · zmienia dźwięk i wygląd, nie moc'
  const plain=spec(stock,base,build),gain=(now,was)=>now===was?'':(now>was?'+':'−')+Math.abs(now-was)
  f.querySelector('strong').innerHTML=[['Moc',stats.hp+' KM',gain(stats.hp,plain.hp)],['Masa',stats.mass+' kg',gain(stats.mass,plain.mass)],['Przód',shown.frontGrip+'%','']].map(([name,value,more])=>`<span>${name}<b>${value}${more&&`<i>${more}</i>`}</b></span>`).join('')
  f.querySelector('p').textContent=modified(shown)?'TOP 100 · tuning · poza rekordami serii':'Ustawienia seryjne · TOP 100'
 }
 function compareMode(on){
  f.querySelector('#ccSave').disabled=on
  compare.setAttribute('aria-pressed',String(on))
  compare.textContent=on?'Zapisane · wróć do projektu':'Porównaj'
  describe(on?settings(id):s)
  display(on?settings(id):s)
  f.querySelector('[type=submit]').disabled=on
 }
 compare.onclick=()=>compareMode(compare.getAttribute('aria-pressed')!=='true')
 const pages=f.querySelectorAll('[data-page]'),tabs=f.querySelectorAll('[data-panel]')
 function page(n){
  pages.forEach(el=>el.hidden=Number(el.dataset.page)!==n)
  tabs.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===n)))
  f.querySelector('.ccScroll').scrollTop=0
 }
 tabs.forEach((el,i)=>el.onclick=()=>page(i))
 f.querySelector('#ccTune').onclick=()=>page(4)
 const slot=f.querySelector('#ccSlot'),info=f.querySelector('#ccInfo'),load=f.querySelector('#ccLoad')
 const slotKey=()=>'dryftem_tune_'+id+'_'+slot.value
 function refresh(){
  try{load.disabled=!localStorage.getItem(slotKey())}catch{load.disabled=true}
  info.textContent=load.disabled?'Wolne miejsce · zapis obejmuje całe auto.':'Zajęte miejsce · Zapisz zastąpi ten zestaw.'
 }
 if(id===starterId)f.querySelector('#ccManiek').onclick=()=>{
  Object.assign(s,maniekSetup);f.dataset.dirty='1';fill()
  info.textContent='Nastawy Mańka wczytane. Zatwierdź przyciskiem Zamontuj.'
 }
 slot.onchange=refresh
 refresh()
 f.querySelector('#ccSave').onclick=()=>{
  try{
   localStorage.setItem(slotKey(),JSON.stringify(s));refresh()
   info.textContent='Zapisano na tym urządzeniu. Wybierz Zamontuj, aby jechać.'
  }catch{info.textContent='Brak miejsca na zapis.'}
 }
 load.onclick=()=>{
  try{
   const data=JSON.parse(localStorage.getItem(slotKey()))
   if(!data)throw Error()
   Object.assign(s,decode(data));f.dataset.dirty='1';fill()
   info.textContent='Wczytano zestaw. Zatwierdź przyciskiem Zamontuj.'
  }catch{info.textContent='Nie można odczytać zestawu.'}
 }
 page(1)
 const presets=f.querySelectorAll('[data-grip]')
 for(const b of presets)b.onclick=()=>{
  s.frontGrip=Number(b.dataset.grip)
  f.elements.frontGrip.value=s.frontGrip
  update('frontGrip')
 }
 const sheet=document.createElement('canvas');sheet.width=stickerW;sheet.height=stickerH
 let shownText
 function samples(){
  const text=s.sticker||stockSticker(model)
  if(text===shownText)return
  shownText=text
  if(!fits(text,s.stickerStyle)){s.stickerStyle='';f.elements.namedItem('stickerStyle').value=''}
  f.querySelectorAll('.ccStickers canvas').forEach((c,i)=>{
   c.parentElement.hidden=!fits(text,STYLES[i][0])
   drawSticker(sheet.getContext('2d'),text,STYLES[i][0])
   const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);g.drawImage(sheet,0,0,c.width,c.height)
  })
 }
 function update(field){
  samples()
  if(field!=='reset')f.dataset.dirty='1'
  f.querySelector('#ccSave').disabled=false
  compare.setAttribute('aria-pressed','false')
  compare.textContent='Porównaj'
  f.querySelector('[type=submit]').disabled=false
  for(const b of swatches.children)b.setAttribute('aria-pressed',String(b.dataset.paint===s.paint))
  display(s,field)
  f.querySelector('#ccSide').textContent=s.rhd?'prawa strona':'lewa strona'
  describe(s)
  for(const b of presets)b.setAttribute('aria-pressed',String(Number(b.dataset.grip)===s.frontGrip))
  for(const k in ranges)f.querySelector('#out'+k).textContent=k==='spring'?Math.round(50+25*s[k]):k==='pressure'||k==='frontBar'?s[k].toFixed(1):s[k]
 }
 function fill(){
  for(const k in s){const el=f.elements.namedItem(k);if(el.type==='checkbox')el.checked=s[k];else el.value=k==='spring'?50+25*s[k]:s[k]}
  update("reset")
 }
 f.oninput=({target:e})=>{if(!e.name)return;s[e.name]=e.type==='checkbox'?e.checked:e.type==='range'?+e.value:e.value
  if(e.name==='spring')s.spring=(+e.value-50)/25
  if(e.name==='angle')f.elements.steerDeg.value=s.steerDeg=s.angle?53:40
  if(e.name==='steerDeg')f.elements.angle.checked=s.angle=s.steerDeg>40
  if(e.name==='lsd')f.elements.diffLock.value=s.diffLock=s.lsd?80:40
  if(e.name==='diffLock')f.elements.lsd.checked=s.lsd=s.diffLock>=60
  update(e.name)}
 f.querySelector('#ccRev').onclick=()=>listen?.(compare.getAttribute('aria-pressed')==='true'?settings(id):s)
 dialog.addEventListener('close',()=>listen?.(null),{once:true})
 f.querySelector('#ccCancel').onclick=f.querySelector('header button').onclick=()=>dialog.close()
 f.querySelector('#ccReset').onclick=()=>{f.dataset.dirty='1';Object.assign(s,stock);fill();dialog.scrollTop=0}
 f.onsubmit=e=>{
  e.preventDefault();if(compare.getAttribute("aria-pressed")==="true")return
  cache.set(id,{...s})
  try{localStorage.setItem('beta_ccg1_'+id,JSON.stringify(s))}catch{}
  apply();dialog.close()
 }
 fill();dialog.showModal();dialog.scrollTop=0
}
