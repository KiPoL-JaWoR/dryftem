// One player from the menu to the finish. The engine has its own gain bus.
const by=id=>document.getElementById(id)
export function makeDeck(classics,shuffle,unlock,decode,output=ctx=>ctx.destination){
 const audio=by('track'),toggle=by('music'),filter=by('fmStyle'),level=by('fmLevel'),host=by('fmHost')
 const styles=[
  ['Hip-hop','Bit z Jawora','beat'],['Metal','Odcięcie','heavy'],
  ['Disco polo','Remiza na zakręcie','disco'],['Pop','Światła Bolkowa','pop']
 ]
 const tracks=styles.map(([genre,name,id])=>({name,genre,url:'fm/'+id+'.mp3'}))
 const read=(key,d)=>{try{return localStorage.getItem('beta_'+key)??d}catch{return d}}
 const save=(key,v)=>{try{localStorage.setItem('beta_'+key,v)}catch{}}
 let enabled=read('dryftemRadio','on')!=='off',ready=false,adult=false,mode=0
 let ctx,bed,voiceBus,source,active=null,pick,queue=[],errors=0,duck=false,selected=false,pending=false,serial=0
 const clips=new Map(),liners=shuffle([['z',.93,5.75],['w',0,6.6],['z',7.1,6.7],['w',7.04,6.78]])
 const blockers=['edition','summer','workshop','ziomekPhone','gallery','cinema'].map(by)
 const allowed=()=>ready&&enabled&&!document.hidden&&(mode===0||mode===1||by('airPanel').open)&&!blockers.some(p=>p.open)
 function gain(){
  const v=Number(level.value)/100,amount=v*(duck?.12:source?.23:1)
  by('fmPercent').textContent=level.value+'%'
  if(bed){
   bed.gain.setTargetAtTime(amount,ctx.currentTime,.045)
   voiceBus.gain.setTargetAtTime(Math.min(1,v*1.65),ctx.currentTime,.03)
  }else audio.volume=amount
 }
 function connect(){
  ctx=unlock()
  if(!ctx||bed)return
  try{
   const player=ctx.createMediaElementSource(audio)
   bed=ctx.createGain();voiceBus=ctx.createGain()
   const destination=output(ctx)
   player.connect(bed).connect(destination);voiceBus.connect(destination)
   audio.volume=1;gain()
  }catch{bed=null;gain()}
 }
 function silence(){
  serial++
  if(source){source.onended=null;source.stop();source.disconnect();source=null}
  gain()
 }
 async function announce(){
  pending=false
  if(!voiceBus||!host.checked||duck||!allowed()||+level.value===0)return
  const token=++serial,[id,start,duration]=liners()
  if(!clips.has(id))clips.set(id,decode('fm/'+id))
  const buffer=await clips.get(id)
  if(!buffer){clips.delete(id);return}
  if(token!==serial||!allowed()||duck||audio.paused||!host.checked)return
  const line=source=ctx.createBufferSource()
  line.buffer=buffer;line.connect(voiceBus)
  line.onended=()=>{line.disconnect();if(source===line){source=null;gain()}}
  gain();line.start(0,start,duration)
 }
 function show(){
  toggle.setAttribute('aria-pressed',String(enabled))
  by('fmToggle').textContent=enabled?'Ⅱ Wyłącz':'▶ Włącz'
  by('fmToggle').setAttribute('aria-pressed',String(enabled))
  by('fmTitle').textContent=active?.name||'Wybierz stację'
  by('titleSong').textContent=active?.name||'Losowo'
  by('fmStatus').textContent=!enabled?'WYŁĄCZONE':audio.paused?'GOTOWE':'NA ANTENIE'
  toggle.title=(active?.name||'#DRYFTEM RADIO')+' · M – radio · N – następny utwór'
 }
 function tune(){
  const value=filter.value
  const old=classics.map(([id,name])=>({genre:'Klasyki gry',url:id+'.mp3',name}))
  old.push({genre:'Klasyki gry',name:'Serce',url:adult?'serce.mp3':'serce-clean.mp3'})
  queue=value==='old'?old:value==='mix'?tracks.concat(old):tracks.filter(t=>t.genre===value)
  pick=shuffle(queue)
 }
 function next(){
  silence()
  let item=pick()
  if(item.url===active?.url&&queue.length>1)item=pick()
  active=item;pending=true
  audio.src=active.url;show()
 }
 function sync(){
  if(!allowed()){
   silence();audio.pause();show();return
  }
  if(!active||audio.ended||audio.error)next()
  gain();show()
  if(audio.paused)audio.play().catch(e=>{
   if(e.name==='NotAllowedError'&&allowed()&&audio.paused){
    enabled=false;show();by('fmStatus').textContent='NACIŚNIJ WŁĄCZ'
   }
  })
 }
 function set(on,skip=false){
  if(!ready)return
  enabled=on;save('dryftemRadio',on?'on':'off')
  if(on){connect();if(skip){errors=0;next()}}
  sync()
 }
 audio.onplaying=()=>{errors=0;show();if(pending)announce()}
 audio.onended=()=>{if(allowed()){next();sync()}}
 audio.onerror=()=>{
  if(!allowed())return
  if(++errors>=queue.length){enabled=false;silence();show();by('fmStatus').textContent='BŁĄD AUDIO';return}
  next();sync()
 }
 for(const [genre] of styles)filter.add(new Option(genre,genre))
 filter.add(new Option('Klasyki gry','old'))
 filter.value=read('fmStyle','mix')
 if(!filter.value)filter.value='mix'
 level.value=read('fmLevel','36')
 host.checked=read('fmHost','on')!=='off'
 host.onchange=()=>{save('fmHost',host.checked?'on':'off');if(!host.checked)silence()}
 level.oninput=()=>{save('fmLevel',level.value);gain()}
 filter.onchange=()=>{save('fmStyle',filter.value);tune();set(true,true)}
 toggle.onclick=by('fmToggle').onclick=()=>set(!enabled)
 by('fmNext').onclick=by('nextSong').onclick=by('fmSkip').onclick=()=>set(true,true)
 for(const id of ['adult','junior'])by(id).addEventListener('click',()=>{
  adult=id==='adult';ready=true
  if(enabled)connect()
  tune()
  if(!selected||active?.name==='Serce'){selected=true;next()}
  sync()
 })
 const watch=new MutationObserver(sync)
 for(const p of [...blockers,by('airPanel')])watch.observe(p,{attributes:true,attributeFilter:['open']})
 document.addEventListener('visibilitychange',sync)
 window.addEventListener('pagehide',()=>{silence();audio.pause()})
 window.addEventListener('pageshow',sync)
 gain();show()
 return {
  state(m){mode=m;sync()},
  speech(on){duck=on;if(on)silence();else gain()}
 }
}
