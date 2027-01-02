import {serwer} from './serwer.js?v=cf1'
const url=serwer+'/scores'
const by=id=>document.getElementById(id)
const panel=by('ranking'), entry=by('rankEntry'), table=by('rankTable'), status=by('rankStatus')
const fmt=new Intl.NumberFormat('pl-PL')
let active=null, generation=0, pending=null, focusId=null, timer
async function api(data){
 const cancel=new AbortController(),timeout=setTimeout(()=>cancel.abort(),8000)
 try{
  const res=await fetch(url,{method:data?'POST':'GET',body:data?JSON.stringify(data):undefined,credentials:'omit',cache:'no-store',signal:cancel.signal})
  if(res.status===409)return {expired:true}
  if(!res.ok)throw Error()
  const result=await res.json()
  if(Array.isArray(result.rows))result.rows=result.rows.filter(row=>row.mode==='drift')
  return result
 }finally{clearTimeout(timeout)}
}
const tracks={original:'ASPAL oryginalny',aspal:'ASPAL klasyczny',lot:'ASPAL · start na placu',sudety:'Sudety'}
const modes={free:'Swobodny drift',donuts:'Król bączków',drift:'Mistrz driftu',police:'Pościg policyjny',night:'Nocny łobuz'}
const setups={easy:'Łatwa','easy-tuned':'Łatwa · tuning',classic:'Klasyczna',pro:'PRO','classic-tuned':'Klasyczna · tuning','pro-tuned':'PRO · tuning'}
const retryKey='dryftem_pending_rank_v1'
function saved(){
 try{
  const item=JSON.parse(localStorage.getItem(retryKey))
  if(item?.details?.mode==="drift"&&item.until>Date.now())return item
  localStorage.removeItem(retryKey)
 }catch{}
}
function forget(run){
 try{if(saved()?.run===run)localStorage.removeItem(retryKey)}catch{}
}
export function beginRun(track,mode,pro,tuned,easy=false){
 if(mode!=="drift"||active)return
 const details={track,mode,setup:(pro?'pro':easy?'easy':'classic')+(tuned?'-tuned':'')}
 const current=active={details}
 current.session=(async()=>{
  for(let i=0;i<4;i++){
   try{
    const {run}=await api({action:'begin',...details})
    if(run)return run
   }catch{}
   if(active!==current||i===3)break
   await new Promise(resolve=>setTimeout(resolve,750*(i+1)))
   if(active!==current)break
  }
  return null
 })()
}
function show(){
 generation++
 focusId=null
 pending=null
 clearTimeout(timer)
 entry.hidden=table.hidden=true
 by('rankTitle').textContent='Mistrz driftu'
 status.textContent='Pobieram wyniki…'
 panel.showModal()
 panel.scrollTop=0
 return generation
}
const cars=['E36 Compact · Ziomek','E46 Coupé · Ziomek','E46 Coupé · Maciek','E36 Touring · Zuzmat','E46 Compact Turbo · Maniek','Golf IV · Japczan','E36 Kameleon · Skrzatu','E46 Team 01','E46 Team 02','Police','E36 Gminowóz · Wójt','Taxi · Drift Taxi']
const card=by('runCard')
by('runClose').onclick=()=>card.close()
function showCar(row,place){
 const {nick,points,track,mode,setup}=row
 by('runTitle').textContent=place+'. '+nick
 by('runInfo').textContent=[fmt.format(points)+' pkt',tracks[track],modes[mode],setups[setup]].filter(Boolean).join(' · ')
 const body=by('runBody')
 body.replaceChildren()
 function add(tag,txt,parent=body){
  const el=document.createElement(tag)
  el.textContent=txt
  parent.append(el)
  return el
 }
 let s
 try{s=JSON.parse(row.tune)}catch{}
 if(!s||!cars[s.car])add('p','Przy tym wyniku nie zapisano ustawień auta.')
 else{
  add('h3',cars[s.car])
  add('strong',fmt.format(s.hp)+' KM  /  '+fmt.format(s.mass)+' kg')
  add('h4','Tuning')
  const parts={turbo:'Turbo +32%',v8:'Swap V8',light:'Odchudzanie',hydro:'Hydro Sport',lsd:'Ciaśniejsza szpera',angle:'Większy skręt',pipe:'Wydech XL',rhd:'Przekładka JDM'}
  add('p',Object.keys(parts).filter(k=>s[k]).map(k=>parts[k]).join(' · ')||'Bez dodatkowych części')
  add('h4','Nastawy na koniec przejazdu')
  const dl=add('dl','')
  function item(label,value){add('dt',label,dl);add('dd',value,dl)}
  const bar=v=>v.toFixed(1).replace('.',',')+' bar'
  item('Przyczepność przodu',s.frontGrip+'%')
  item('Ciśnienie przodu',bar(s.frontBar))
  item('Ciśnienie tyłu',bar(s.pressure))
  item('Negatyw przodu',fmt.format(s.camber)+'°')
  item('Negatyw tyłu',fmt.format(s.rearCamber)+'°')
  item('Kąt skrętu',s.steerDeg+'°')
  item('Siła kontry',s.counter+'%')
  item('Blokada dyfra',s.diffLock+'%')
  item('Zawieszenie',Math.round(50+25*s.spring)+'%')
  item('Wysokość',s.height+' cm')
  item('Asysta',s.assist?'Wł.':'Wył.')
  item('Zużycie',s.wear?'Wł.':'Wył.')
 }
 card.showModal()
 card.scrollTop=0
}
function draw(rows){
 table.hidden=false
 const body=by('rankRows')
 body.replaceChildren()
 rows.forEach(({id,nick,points,track,mode,setup},i)=>{
  const tr=body.insertRow()
  if(id===focusId)tr.className='mine'
  for(const field of [String(i+1).padStart(2,'0'),nick,tracks[track]||'—',modes[mode]||'—',fmt.format(points)])tr.insertCell().textContent=field
  const btn=document.createElement('button')
  btn.type='button'
  btn.dataset.row=String(id)
  btn.textContent=nick
  btn.setAttribute('aria-label','Ustawienia auta · '+nick+' · miejsce '+(i+1))
  btn.setAttribute('aria-haspopup','dialog')
  tr.cells[1].replaceChildren(btn)
  tr.onclick=()=>showCar(rows[i],i+1)
  if(setups[setup]){
   const detail=document.createElement('span')
   detail.textContent=setups[setup];tr.cells[3].append(detail)
  }
 })
 if(!rows.length){
  const cell=body.insertRow().insertCell()
  cell.colSpan=5;cell.textContent='Pusto na podium. Zdobądź pierwsze punkty!'
 }
}
async function refresh(token){
 if(token!==generation||!panel.open)return
 if(!document.hidden&&!card.open){
  try{
   const {rows}=await api()
   if(token!==generation)return
   if(!card.open){
    const focused=table.contains(document.activeElement)?document.activeElement.dataset.row:null
    draw(rows)
    if(focused)Array.from(table.querySelectorAll('button')).find(b=>b.dataset.row===focused)?.focus({preventScroll:true})
   }
   status.textContent='Aktualizacja co 10 s · '+rows.length+' / 100 · — brak danych'
  }catch{if(token===generation)status.textContent='Brak połączenia. Ponawiam za 10 s…'}
 }
 if(token===generation)timer=setTimeout(()=>refresh(token),10000)
}
function board(token,rows,message){
 entry.hidden=true
 by('rankTitle').textContent='Mistrz driftu'
 draw(rows)
 status.textContent=message
 timer=setTimeout(()=>refresh(token),10000)
}
function offer(run){
 const token=show()
 pending=run
 const {track,mode,setup}=run.details
 const summary=fmt.format(run.points)+' pkt · '+tracks[track]+' · '+modes[mode]+' · '+setups[setup]
 status.textContent=summary
 by('rankTitle').textContent=run.nick?'Ponów zapis':'Twój wynik'
 entry.hidden=false
 by('rankSave').disabled=false
 const name=by('rankName')
 name.value=run.nick||''
 try{if(!name.value)name.value=localStorage.beta_lastNick||''}catch{}
 name.select()
 if(run.nick)return
 // The preflight ranking is advisory. POST remains available if GET times out.
 api().then(({rows})=>{
  if(token!==generation||by('rankSave').disabled||entry.hidden)return
  const place=rows.filter(r=>r.points>=run.points).length+1
  if(place>100){
   board(token,rows,'Wynik poza TOP 100 · '+summary+' · Próg do pobicia: '+fmt.format(rows[99].points)+' pkt')
   return
  }
  by('rankTitle').textContent=place===1?'Nowy rekord!':'Jesteś w TOP 100!'
  status.textContent=summary+' · miejsce '+place
 }).catch(()=>{})
}
export function endRun(total,tune){
 const current=active
 active=null
 const points=Math.floor(total)
 if(current?.details.mode!=='drift'||!(points>0))return
 offer({...current,points,tune})
}
by('records').onclick=()=>{
 const item=saved()
 if(item)offer({...item,session:Promise.resolve(item.run)})
 else refresh(show())
}
by('rankClose').onclick=()=>panel.close()
by('rankSkip').onclick=()=>{if(pending?.run)forget(pending.run);panel.close()}
panel.addEventListener('close',()=>{generation++;clearTimeout(timer);pending=null})
entry.onsubmit=async event=>{
 event.preventDefault()
 if(!pending||by('rankSave').disabled)return
 const nick=by('rankName').value.normalize('NFC').trim()
 if(!/^[\p{L}\p{N}_. -]{1,16}$/u.test(nick)||!/[\p{L}\p{N}]/u.test(nick)){
  status.textContent='Wpisz nick do 16 znaków. Użyj liter, cyfr, spacji lub . _ -'
  return
 }
 const token=generation,run=pending
 by('rankSave').disabled=true
 status.textContent='Zapisuję wynik…'
 try{
  const key=await run.session
  if(!key)throw Error()
  if(token!==generation)return
  try{localStorage.setItem(retryKey,JSON.stringify({nick,points:run.points,run:key,details:run.details,tune:run.tune,until:Date.now()+86400000}))}catch{}
  const result=await api({nick,points:run.points,run:key,tune:run.tune})
  forget(key)
  if(token!==generation)return
  if(result.expired){entry.hidden=true;status.textContent='Sesja wygasła lub wynik nie przeszedł weryfikacji.';return}
  focusId=result.id
  const place=result.rows.findIndex(r=>r.id===focusId)+1
  if(place)try{localStorage.beta_lastNick=nick}catch{}
  board(token,result.rows,place?'Zapisano · miejsce '+place: 'Wynik poza TOP 100.')
 }catch{
  if(token!==generation)return
  if(!await run.session){
   entry.hidden=true
   status.textContent='Przejazd rozpoczął się bez połączenia z rankingiem. Nie można potwierdzić czasu jazdy. Sprawdź połączenie przed kolejnym startem.'
  }else{
   by('rankSave').disabled=false
   status.textContent='Nie potwierdzono zapisu. Spróbuj ponownie.'
  }
 }
}

