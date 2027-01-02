// Pick a storage context before any game module reads the garage or career.
import {serwer} from './serwer.js?v=cf1'
import {przygotuj} from './haslo.js?v=cf3'
import {loading} from './src/ui/Loading.js'
import {askGraphics} from './src/ui/GraphicsPick.js'
import {showRelease} from './src/ui/Release.js'
import {testsOpen,admit,watch} from './src/ui/Testers.js'
const by=id=>document.getElementById(id)
const gate=by('driverGate'),form=by('driverForm'),fields=form.elements
const report=by('driverReport'),status=by('driverStatus'),switcher=by('driverSwitch')
const api=serwer+'/beta/profile',testApi=serwer+'/testerzy'
const recordKey='driver-beta-ticket-v1'
let native
try{native=window.localStorage}catch{}
const allowed=/^(?:beta_(?:dryftem(?:Car|Pilot|Assist|Physics|Pad1|Radio|FX|Voice|Settings|_gfx_v1)|juryLevel|juryVoice|summer|steering|arrowLayout|ccg1_\d+|rozwałka_v1_\w+|aspal(?:920)?Lap(?:Pro|Easy)?|hdCar|fpsOn|vectors|loads|cabinG|driftLook|introOn|sirenOn|fmStyle|fmLevel|fmHost|vipVolume)|dryftem_(?:beta_career_v1|aspal_story_1|master_best1|tune_\d+_[123]|damageLevel|damageDual|damage_(?:career_v1_)?\d+))$/
function extract(source){
 return Object.fromEntries(Object.keys(source||{}).filter(k=>allowed.test(k)&&typeof source[k]==='string').map(k=>[k,source[k]]))
}
let saved
try{saved=JSON.parse(native.getItem(recordKey));if(saved?.until<=Date.now()){native.removeItem(recordKey);saved=null}}catch{}
const resume=by('resumeDriver')
if(saved?.token){resume.textContent='Kontynuuj jako '+saved.nick;resume.hidden=false}
let page,op,active,working=false
function view(section,title){
 page=section
 for(const el of [by('driverHome'),form,by('rescueDriver'),by('driverManage')])el.hidden=el.id!==section
 by('driverTitle').textContent=title
 report.textContent=''
 gate.scrollTop=0
}
function edit(action){
 op=action
 const remove=op==='delete',login=op==='login'||remove,recover=op==='recover'
 const title=remove?'Usuń konto':login?'Zaloguj się':recover?'Ustaw nowe hasło':'Załóż konto'
 view('driverForm',title)
 form.reset()
 fields.nick.value=remove?active.nick:saved?.nick||''
 fields.nick.parentElement.hidden=fields.remember.parentElement.hidden=remove
 fields.password.autocomplete=login?'current-password':'new-password'
 by('passTitle').textContent=recover?'Nowe hasło':'Hasło'
 fields.code.required=recover;fields.code.parentElement.hidden=!recover
 fields.repeat.required=!login;fields.repeat.parentElement.hidden=login
 fields.copy.parentElement.hidden=op!=='register'||!Object.keys(extract(native)).length
 by('driverHelp').textContent=remove?'Usuniesz konto, garaż, postępy i ankiety z serwera. Tego nie da się cofnąć. Wynik w TOP 100 usuwamy na prośbę: kontakt@dryftem.pl.':login?'':recover?'Użyj kodu z rejestracji. Poprzedni kod i wszystkie sesje wygasną.':'Serwer zapisze nick, ustawienia, garaż i postępy w becie. Użyj osobnego hasła. Nick może być widoczny online i w rankingu.'
 by('lostDriver').hidden=!login||remove
 form.querySelector('[type=submit]').textContent=title
 ;(remove?fields.password:fields.nick).focus()
}
async function request(op,body,keepalive=false,url=api){
 let res,data
 try{
  res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,...body}),credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(18000),keepalive})
  data=await res.json()
 }catch{throw Error('Brak połączenia z serwerem profili. Spróbuj ponownie.')}
 if(!res.ok)throw Object.assign(Error(data.error||'Błąd serwera profili.'),{status:res.status})
 return data
}
async function run(fn){
 if(working)return
 working=true
 gate.querySelectorAll('button').forEach(b=>b.disabled=true)
 report.textContent='Chwileczkę…'
 try{await fn()}catch(err){report.textContent=err.message;report.scrollIntoView({block:'nearest'})}
 finally{working=false;gate.querySelectorAll('button').forEach(b=>b.disabled=false)}
}
let version=0,dirty=false,pending,conflict=false,timer,store,failed=''
function warn(msg=''){
 failed=msg;status.hidden=!msg;status.textContent=msg
 by('driverState').textContent=msg||(dirty?'Trwa zapis zmian…':'Zapis na serwerze jest aktualny.')
 by('discardDriver').hidden=!msg
}
function schedule(){
 dirty=true
 clearTimeout(timer)
 timer=setTimeout(()=>sync(),800)
}
async function sync(leaving=false){
 if(!active||conflict)return !conflict
 if(pending){await pending;return dirty&&!failed?sync(leaving):!dirty}
 if(!dirty)return true
 const data=extract(store)
 dirty=false
 pending=request('save',{data,revision:version,token:active.token},leaving).then(r=>{
  version=r.revision;warn()
 }).catch(e=>{
  dirty=true;conflict=e.status===409||e.status===401
  warn('Nie zapisano zmian. '+e.message)
 }).finally(()=>{pending=null})
 await pending
 return dirty&&!failed?sync(leaving):!dirty
}
function useProfile(){
 document.body.dataset.driver='member'
 version=active.revision
 store=Object.assign(Object.create(null),extract(active.data),{beta_lastNick:active.nick})
 function set(k,v){
  if(store[k]===String(v))return
  store[k]=String(v)
  if(allowed.test(k))schedule()
 }
 const methods={
  getItem:k=>store[k]??null,setItem:set,
  removeItem(k){delete store[k];if(allowed.test(k))schedule()},
  key:i=>Object.keys(store)[i]??null,
  clear(){for(const k of Object.keys(store))methods.removeItem(k)}
 }
 // Keep the guest's real storage untouched, including when two tabs use different accounts.
 Object.defineProperty(window,'localStorage',{configurable:true,value:new Proxy(store,{
  get:(obj,k)=>k==='length'?Object.keys(obj).length:Object.hasOwn(methods,k)?methods[k]:obj[k],
  set(obj,k,v){set(k,v);return true},
  deleteProperty(obj,k){methods.removeItem(k);return true}
 })})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)sync(true)})
 window.addEventListener('online',()=>sync())
 window.addEventListener('pagehide',()=>sync(true))
 window.addEventListener('beforeunload',e=>{if(dirty||pending){sync(true);e.preventDefault();e.returnValue=true}})
 setInterval(()=>{if(dirty&&!document.hidden)sync()},30000)
 by('duoNick').value=by('rankName').value=active.nick
}
async function play(){
 if(tests.zapisy){
  if(!active)return view('driverHome','Profil kierowcy')
  try{await admit(active)}
  catch(e){
   if(!e.quiet)throw e
   active=null;view('driverHome','Profil kierowcy');return
  }
 }
 if(active)useProfile()
 switcher.textContent=active?'Profil · '+active.nick+' · Wyloguj':'Gość · Zaloguj się'
 gate.close()
 await askGraphics().catch(e=>console.error('Wybór grafiki',e))
 loading.open()
 try{
  await import('./online-game.js?v=ig1')
  if(tests.zapisy)watch()
  for(const path of ['./gallery.js?v=ig1','./stations.js?v=rel1','./fabula/story.js?v=sat1'])import(path).catch(()=>console.warn('Nie wczytano modułu',path))
 }catch{
  loading.abort()
  if(!gate.open)gate.showModal()
  view('driverHome','Nie udało się uruchomić gry')
  by('driverHome').innerHTML='<button class="primary" onclick="location.reload()">Odśwież grę</button>'
 }
}
function forget(){
 try{if(JSON.parse(native.getItem(recordKey))?.token===active.token)native.removeItem(recordKey)}catch{}
}
async function exit(discard=false){
 if(!discard&&!await sync())throw Error(failed)
 if(discard&&!confirm('Odrzucić niezapisane zmiany na tym urządzeniu?'))return
 await request('logout',{token:active.token}).catch(()=>{})
 forget();dirty=false;conflict=true;location.reload()
}
form.onsubmit=e=>{
 e.preventDefault()
 run(async()=>{
  if(op!=='login'&&op!=='delete'&&fields.password.value!==fields.repeat.value)throw Error('Hasła muszą być identyczne.')
  const remember=fields.remember.checked
  if(op==='delete'){
   const klucz=await przygotuj('delete',active.nick,fields.password.value,request)
   await request('delete',{token:active.token,...klucz})
   forget();dirty=false;pending=null;conflict=true;location.reload();return
  }
  const nick=fields.nick.value,klucz=await przygotuj(op,nick,fields.password.value,request)
  const result=await request(op,{nick,...klucz,remember,code:fields.code.value,
   data:op==='register'&&fields.copy.checked?extract(native):{}})
  form.reset()
  active=result
  report.textContent=''
  if(!remember&&saved?.nick===result.nick){try{native.removeItem(recordKey)}catch{}}
  if(remember){
   const {token,nick,until}=result
   try{native.setItem(recordKey,JSON.stringify({token,nick,until}))}catch{report.textContent='Nie można zapamiętać konta w tej przeglądarce.'}
  }
  if(result.rescue){
   view('rescueDriver','Kod ratunkowy')
   by('driverKey').textContent=result.rescue;delete result.rescue
  }else await play()
 })
}
resume.onclick=()=>run(async()=>{
 try{active={...saved,...await request('load',{token:saved.token})}}
 catch(e){if(e.status===401){resume.hidden=true;native.removeItem(recordKey)}throw e}
 await play()
})
by('copyDriver').onclick=async()=>{
 try{await navigator.clipboard.writeText(by('driverKey').textContent);report.textContent='Skopiowano kod.'}
 catch{report.textContent='Przytrzymaj kod, żeby go zaznaczyć i skopiować.'}
}
by('playDriver').onclick=()=>run(async()=>{by('driverKey').textContent='';await play()})
by('guestDriver').onclick=()=>run(play)
by('loginDriver').onclick=()=>edit('login')
by('newDriver').onclick=()=>edit('register')
by('lostDriver').onclick=()=>edit('recover')
by('backDriver').onclick=()=>{form.reset();if(op==='delete')manage();else view('driverHome','Profil kierowcy')}
switcher.onclick=()=>{
 if(!active){if(confirm('Wrócić do logowania? Zapis gościa pozostanie na urządzeniu.'))location.reload();return}
 manage();gate.showModal()
}
function manage(){view('driverManage','Kierowca · '+active.nick);warn(failed)}
by('deleteDriver').onclick=()=>edit('delete')
by('backGame').onclick=()=>gate.close()
by('saveDriver').onclick=()=>run(async()=>{report.textContent=await sync()?'Zapis aktualny.':failed})
by('exitDriver').onclick=()=>run(()=>exit())
by('discardDriver').onclick=()=>run(()=>exit(true))
gate.addEventListener('cancel',e=>{e.preventDefault();if(working)return;if(page==='driverManage')gate.close();else if(page==='driverForm')by('backDriver').click()})
gate.onkeydown=e=>e.stopPropagation()
view('driverHome','Profil kierowcy')
showRelease()
gate.showModal()
// With test sign-ups on, the game needs an account. Without them everything stays as it was.
let tests={zapisy:false}
// Until the answer comes, the guest button stays out of sight so nobody slips past the sign-up.
by('guestDriver').hidden=true
testsOpen((op,body)=>request(op,body,false,testApi)).then(t=>{
 tests=t
 if(!t.zapisy){by('guestDriver').hidden=false;return}
 by('guestDriver').remove()
 by('homeLead').textContent=t.otwarte?'Gra jest w testach. Załóż konto, zapisz się i masz godzinę jazdy.':'Gra jest w testach, a wszystkie miejsca są zajęte. Zajrzyj później.'
 by('homeGuest').remove()
 by('newDriver').textContent='Zostań testerem'
 by('newDriver').classList.replace('mint','primary')
 by('newDriver').hidden=!t.otwarte
 by('loginDriver').before(by('newDriver'))
})
