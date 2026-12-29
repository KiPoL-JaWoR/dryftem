const url='https://dryftem-top20.captivatingbug32.chatgpt.site/scores'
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
  return await res.json()
 }finally{clearTimeout(timeout)}
}
export function beginRun(){
 if(!active)active=api({action:'begin'}).then(r=>r.run).catch(()=>null)
}
function show(){
 generation++
 focusId=null
 pending=null
 clearTimeout(timer)
 entry.hidden=table.hidden=by('rankRetry').hidden=true
 by('rankTitle').textContent='Rekordy'
 status.textContent='Pobieram wyniki…'
 panel.showModal()
 panel.scrollTop=0
 return generation
}
function draw(rows){
 table.hidden=false
 const body=by('rankRows')
 body.replaceChildren()
 rows.forEach(({id,nick,points},i)=>{
  const tr=body.insertRow()
  if(id===focusId)tr.className='mine'
  for(const field of [String(i+1).padStart(2,'0'),nick,fmt.format(points)])tr.insertCell().textContent=field
 })
 if(!rows.length){
  const cell=body.insertRow().insertCell()
  cell.colSpan=3;cell.textContent='Pusto na podium. Zdobądź pierwsze punkty!'
 }
}
async function refresh(token){
 if(token!==generation||!panel.open)return
 if(!document.hidden){
  try{
   const {rows}=await api()
   if(token!==generation)return
   draw(rows)
   status.textContent='Aktualizacja co 10 s · '+rows.length+' / 20'
  }catch{if(token===generation)status.textContent='Brak połączenia. Ponawiam za 10 s…'}
 }
 if(token===generation)timer=setTimeout(()=>refresh(token),10000)
}
function board(token,rows,message){
 entry.hidden=true
 by('rankTitle').textContent='Rekordy'
 draw(rows)
 status.textContent=message
 timer=setTimeout(()=>refresh(token),10000)
}
async function check(token){
 const run=pending
 if(!run)return
 by('rankRetry').hidden=true
 try{
  const {rows}=await api()
  if(token!==generation)return
  const place=rows.filter(r=>r.points>=run.points).length+1
  if(place>20){
   panel.close()
   return
  }
  by('rankTitle').textContent=place===1?'Nowy rekord!':'Jesteś w TOP 20!'
  status.textContent=fmt.format(run.points)+' pkt · miejsce '+place
  entry.hidden=false
  by('rankSave').disabled=false
  const name=by('rankName')
  name.value=''
  try{name.value=localStorage.beta_lastNick||''}catch{}
  name.select()
 }catch{
  if(token!==generation)return
  status.textContent='Nie udało się sprawdzić wyniku. Spróbuj ponownie.'
  by('rankRetry').hidden=false
 }
}
export function endRun(total){
 const session=active
 active=null
 const points=Math.floor(total)
 if(!session||!points)return
 const token=show()
 pending={session,points}
 check(token)
}
by('rankRetry').onclick=()=>check(generation)
by('records').onclick=()=>refresh(show())
by('rankClose').onclick=by('rankSkip').onclick=()=>panel.close()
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
  const result=await api({nick,points:run.points,run:key})
  if(token!==generation)return
  if(result.expired){entry.hidden=true;status.textContent='Sesja wygasła lub wynik nie przeszedł weryfikacji.';return}
  focusId=result.id
  const place=result.rows.findIndex(r=>r.id===focusId)+1
  if(place)try{localStorage.beta_lastNick=nick}catch{}
  board(token,result.rows,place?'Zapisano · miejsce '+place:'Inny gracz zajął ostatnie miejsce.')
 }catch{
  if(token!==generation)return
  if(!await run.session){
   entry.hidden=true
   status.textContent='Przejazd rozpoczął się bez połączenia z rankingiem. Zachowano lokalny rekord.'
  }else{
   by('rankSave').disabled=false
   status.textContent='Nie potwierdzono zapisu. Spróbuj ponownie.'
  }
 }
}
