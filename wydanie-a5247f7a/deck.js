// One player from the menu to the finish. The engine has its own gain bus.
const by=id=>document.getElementById(id)
export function makeDeck(classics,shuffle,unlock,decode,output=ctx=>ctx.destination){
 const audio=by('track'),toggle=by('music'),filter=by('fmStyle'),level=by('fmLevel'),host=by('fmHost')
 const styles=[
  ['Hip-hop','Bit z Jawora','beat'],['Metal','Odcięcie','heavy'],
  ['Disco polo','Remiza na zakręcie','disco'],['Pop','Światła Bolkowa','pop']
 ]
 const tracks=styles.map(([genre,name,id])=>({name,genre,url:'fm/'+id+'.mp3'}))
 const rapGenre='Gangsta Rap'
 const rapOption=new Option(rapGenre+' · 18+',rapGenre)
 const rapTracks=[1,2,3,4].map(n=>({
  genre:rapGenre,name:'#DRYFTEM – Nie ma umowy, jest drift · Wersja '+n+(n<3?' (1 min)':''),
  url:'fm/gangsta-'+n+'.mp3'
 }))
 const read=(key,d)=>{try{return localStorage.getItem('beta_'+key)??d}catch{return d}}
 const save=(key,v)=>{try{localStorage.setItem('beta_'+key,v)}catch{}}
 let enabled=read('dryftemRadio','on')!=='off',ready=false,adult=false,mode=0
 let ctx,bed,voiceBus,source,active=null,pick,queue=[],errors=0,duck=false,selected=false,pending=false,serial=0
 const clips=new Map(),liners=shuffle([['z',.93,5.75],['w',0,6.6],['z',7.1,6.7],['w',7.04,6.78]])
 const blockers=['edition','summer','workshop','campaign','ziomekPhone','gallery','cinema'].map(by)
 const vip=new Audio(),panel=by('vipPanel'),button=by('vipOpen'),status=by('vipStatus'),volume=by('vipVolume')
 let vipOn=false,vipBus
 const list=by('vipSong')
 const titles=`0:00 Bedboysem
2:42 Gra
4:42 Głos z piwnicy
6:08 Kminię
8:36 Hator
11:19 Jestem
12:58 Podaj wiarę losu
16:38 Wystarczy
18:25 Wzdycham
20:27 I wszystko jasne
22:45 10tki bomb
24:44 Bedboysem
27:27 No to tak
29:55 Maik Jordan
32:13 Hokus pokus
34:40 Big Price
37:20 Męski rap
40:45 Na wizji
42:30 Muzyki szafa
44:27 Rap Ultimate
47:20 Człowiek czynu
49:48 Boombox
51:39 Widzę
53:13 Nie z przypadku
54:27 Nr 1
56:17 Za wszystkie czyny
58:16 Krokodyl Dundee
59:26 To co chcę
1:01:59 Beng
1:06:00 Wanted
1:08:39 Na wizji
1:09:42 137 sekund
1:11:49 Jak chcesz wiedzieć
1:15:18 Bosnie
1:17:26 Nie za chajs
1:18:41 A ja
1:19:41 Mówię to tak`.split('\n')
 // Absolute seconds, part number and MP3 frame boundary for this version of the mix.
 const cuts=[[0,0,0],[162,0,3887647],[282,0,6767804],[368,1,1751667],[516,1,5303902],[679,2,2135353],[778,2,4511451],[998,3,2711511],[1105,3,5279452],[1227,4,1127863],[1365,4,4439353],[1484,5,215666],[1647,5,4127764],[1795,6,599354],[1933,6,3911471],[2080,7,359863],[2240,7,4199863],[2445,8,2039432],[2550,8,4559726],[2667,9,287765],[2840,9,4439353],[2988,10,911569],[3099,10,3575432],[3193,10,5831785],[3267,11,527256],[3377,11,3167295],[3496,11,6023628],[3566,12,623177],[3719,12,4295157],[3960,13,2999275],[4119,13,6815452],[4182,14,1247608],[4309,14,4295157],[4518,15,2231276],[4646,15,5303276],[4721,16,23197],[4781,16,1463275]]
 const stamp=t=>(t>=3600?Math.floor(t/3600)+':':'')+String(Math.floor(t/60)%60).padStart(t>=3600?2:1,'0')+':'+String(t%60).padStart(2,'0')
 let current=0,base=0,skip=0,request
 list.add(new Option('Lista utworów · '+titles.length,''))
 titles.forEach((name,i)=>list.add(new Option(name,String(i))))
 list.onchange=()=>{if(list.value!=='')choose(+list.value)}
 by('vipPrev').onclick=()=>choose((current+titles.length-1)%titles.length)
 by('vipNext').onclick=()=>choose((current+1)%titles.length)
 function choose(i){
  current=i
  vip.pause();release();begin(i);startVip()
 }
 function vipGain(){
  const v=volume.value/100*(duck?.12:1)
  if(vipBus)vipBus.gain.setTargetAtTime(v,ctx.currentTime,.04)
  else vip.volume=v
 }
 function vipStatus(message){
  button.setAttribute('aria-pressed',String(vipOn))
  by('vipPlay').textContent=vipOn?'Wyłącz VIP':'▶ Włącz Radio VIP'
  list.value=vipOn?String(current):''
  status.textContent=message||(vipOn?'Ładowanie · '+titles[current]:'')
 }
 function vipStop(){
  clearTimeout(stuck);vipOn=false;vip.pause();vipStatus()
 }
 function vipFail(){
  if(!vipOn||vip.error?.code===1)return
  vipStop();sync();vipStatus('Nie udało się uruchomić miksu. Sprawdź połączenie i spróbuj ponownie.')
  if(!panel.open&&mode===0&&!document.querySelector('dialog[open]'))panel.showModal()
 }
 let revision=0,retries=0,stuck,checkpoint=0,desired=0
 const canPlayVip=()=>vipOn&&ready&&!document.hidden&&(mode===0||mode===1)&&!blockers.some(p=>p.open)
 function progress(){
  clearTimeout(stuck)
  if(!canPlayVip())return
  const token=revision,from=vip.currentTime
  stuck=setTimeout(()=>{
   if(token!==revision||!canPlayVip())return
   if(!vip.paused&&vip.currentTime>from+.1)progress()
   else recover()
  },9500)
 }
 function recover(){
  if(!vipOn)return
  if(retries>=2){failed=true;vipFail();return}
  retries++
  const at=Math.max(desired,checkpoint)
  const part=Math.min(count-1,Math.floor(at/partSeconds))
  status.textContent='Ponawiam odtwarzanie · '+titles[current]
  vip.pause()
  nativePart(part,at-part*partSeconds)
  vipSync()
 }
 function vipSync(){
  if(!canPlayVip()){clearTimeout(stuck);vip.pause();return}
  if(failed){failed=false;recover();return}
  if(ctx&&ctx.state!=='running')ctx.resume().catch(()=>{})
  pump()
  progress()
  const token=revision
  if(vip.paused)vip.play().catch(e=>{
   if(token!==revision||!canPlayVip()||e.name==='AbortError')return
   if(e.name==='NotAllowedError'){vipFail();return}
   recover()
  })
 }
 button.onclick=()=>{by('vipArt').src='./vip/cmaz.png';panel.showModal();panel.scrollTop=0}
 by('vipClose').onclick=by('vipBack').onclick=()=>panel.close()
 panel.onkeydown=e=>e.stopPropagation()
 button.onkeydown=e=>{if(['Space','Enter'].includes(e.code))e.stopPropagation()}
 volume.value=read('vipVolume','36')
 volume.oninput=()=>{save('vipVolume',volume.value);vipGain()}
 // Stream the original MP3 frames. Only fetch the next block towards the end of this one.
 const urlFor=i=>'./vip/'+String(i).padStart(2,'0')+'.mp3'
 const count=17,partSeconds=295
 let media,buffer,busy=false,index=0,fallback=false,objectURL,failed=false
 function release(){
  revision++;clearTimeout(stuck)
  request?.abort();vip.onloadedmetadata=null
  if(objectURL)URL.revokeObjectURL(objectURL)
  objectURL=null;media=buffer=null;busy=false
 }
 function nativePart(i,offset=0){
  release();fallback=true;index=i
  base=i*partSeconds
  if(offset)vip.onloadedmetadata=()=>{vip.onloadedmetadata=null;vip.currentTime=offset}
  vip.src=urlFor(i)
 }
 // Start decoding while the part is still arriving. Never append data from an older selection.
 async function pump(){
  if(!canPlayVip()||fallback||busy||!buffer||buffer.updating||media.readyState!=='open')return
  if(index===count){media.endOfStream();return}
  const ranges=buffer.buffered
  if(ranges.length&&ranges.end(ranges.length-1)-vip.currentTime>45)return
  if(ranges.length&&ranges.start(0)<vip.currentTime-330){buffer.remove(0,vip.currentTime-45);return}
  const owner=media,sb=buffer
  busy=true
  const controller=request=new AbortController()
  const signal=controller.signal
  function append(data){
   return new Promise((ok,fail)=>{
    if(signal.aborted||media!==owner){fail();return}
    const clear=()=>{sb.removeEventListener('updateend',done);signal.removeEventListener('abort',cancel)}
    const done=()=>{clear();ok()}
    const cancel=()=>{clear();fail()}
    sb.addEventListener('updateend',done)
    signal.addEventListener('abort',cancel)
    try{sb.appendBuffer(data)}catch(e){clear();fail(e)}
   })
  }
  let timeout
  function deadline(){clearTimeout(timeout);timeout=setTimeout(()=>controller.abort(),15000)}
  try{
   let r
   for(let attempt=0;attempt<2;attempt++){
    try{
     deadline()
     r=await fetch(urlFor(index),{signal,headers:skip&&!attempt?{Range:'bytes='+skip+'-'}:{},cache:attempt?'reload':'default'})
     if(!r.ok)throw Error('VIP')
     break
    }catch(e){
     if(attempt||signal.aborted)throw e
     await new Promise(resolve=>setTimeout(resolve,300))
    }
   }
   if(media!==owner)return
   let discard=r.status===200?skip:0,total=0
   const reader=r.body?.getReader()
   if(reader){
    while(true){
     deadline()
     const {value,done}=await reader.read()
     if(done)break
     if(value.length<=discard){discard-=value.length;continue}
     const chunk=value.subarray(discard);discard=0
     await append(chunk);total+=chunk.length
    }
   }else{
    const chunk=(await r.arrayBuffer()).slice(discard)
    await append(chunk);total=chunk.byteLength
   }
   if(!total)throw Error('Empty part')
   if(media!==owner)return
   skip=0;index++
  }catch{
   if(media===owner){
    if(canPlayVip())recover()
    else{failed=true;release()}
   }
   return
  }finally{clearTimeout(timeout);if(media===owner)busy=false}
  pump()
 }
 function begin(i=0){
  checkpoint=desired=cuts[i][0];retries=0
  failed=fallback=false
  ;[base,index,skip]=cuts[i]
  const nativeStart=()=>nativePart(index,base-index*partSeconds)
  if(!window.MediaSource?.isTypeSupported('audio/mpeg')){nativeStart();return}
  const owner=media=new MediaSource()
  owner.addEventListener('sourceopen',()=>{
   if(media!==owner||buffer)return
   try{
    buffer=owner.addSourceBuffer('audio/mpeg')
    buffer.onupdateend=pump
    buffer.onerror=()=>{if(media===owner)recover()}
    pump()
   }catch{nativeStart();vipSync()}
  },{once:true})
  vip.src=objectURL=URL.createObjectURL(owner)
 }
 vip.ontimeupdate=()=>{
  pump()
  if(!vipOn||vip.readyState<1||vip.seeking||vip.onloadedmetadata)return
  if(vip.paused||vip.currentTime<=0)return
  const position=base+vip.currentTime
  if(position>checkpoint+.08){checkpoint=position;progress()}
  const t=Math.floor(position)
  const next=cuts.findIndex(c=>c[0]>t)
  const at=next<0?cuts.length-1:next-1
  if(at!==current){current=at;list.value=String(at)}
  status.textContent=stamp(t)+' / 1:22:00 · '+titles[current].split(' ').slice(1).join(' ')
 }
 vip.onended=()=>{
  if(fallback&&index<count-1){checkpoint=desired=(index+1)*partSeconds;retries=0;nativePart(index+1);vipSync();return}
  vipStop();release();vip.removeAttribute('src');vip.load();index=current=base=skip=0;sync()
 }

 vip.onerror=()=>{if(vip.error&&vip.error.code!==1&&vipOn)recover()}
 by('vipPlay').onclick=()=>{
  if(vipOn){vipStop();sync();return}
  if(!vip.src||failed||vip.error){release();begin(current)}
  startVip();panel.close()
 }
 function startVip(){
  connect()
  if(ctx&&!vipBus){
   try{
    const input=ctx.createMediaElementSource(vip)
    vipBus=ctx.createGain();input.connect(vipBus).connect(ctx.destination);vip.volume=1
   }catch{}
  }
  vipOn=true;vipStatus();sync()
 }
 vipStatus()
 const allowed=()=>!vipOn&&ready&&enabled&&!document.hidden&&(mode===0||mode===1||by('airPanel').open)&&!blockers.some(p=>p.open)
 function gain(){
  vipGain()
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
  toggle.setAttribute('aria-pressed',String(enabled||vipOn))
  by('fmToggle').textContent=vipOn?'Wyłącz VIP':enabled?'Ⅱ Wyłącz':'▶ Włącz'
  by('fmToggle').setAttribute('aria-pressed',String(enabled||vipOn))
  by('fmTitle').textContent=active?.name||'Wybierz stację'
  by('titleSong').textContent=active?.name||'Losowo'
  by('fmStatus').textContent=vipOn?'RADIO VIP':!enabled?'WYŁĄCZONE':audio.paused?'GOTOWE':'NA ANTENIE'
  toggle.title=vipOn?'Radio VIP · M – wyłącz':(active?.name||'#DRYFTEM RADIO')+' · M – radio · N – następny utwór'
 }
 function tune(){
  const value=filter.value
  const old=classics.map(([id,name])=>({genre:'Klasyki gry',url:id+'.mp3',name}))
  old.push({genre:'Klasyki gry',name:'Serce',url:adult?'serce.mp3':'serce-clean.mp3'})
  try{if(JSON.parse(localStorage.dryftem_aspal_story_1||'{}').done===9)old.push({genre:'Klasyki gry',url:'../fabula/song.mp3',name:'Dzierżawa przedłużona'})}catch{}
  const available=adult?tracks.concat(rapTracks):tracks
  queue=value==='old'?old:value==='mix'?available.concat(old):available.filter(t=>t.genre===value)
  // Start each rotation with a different song, keeping all tracks in the cycle.
  let remaining=[]
  pick=()=>{
   if(!remaining.length){
    const draw=shuffle(queue)
    remaining=queue.map(()=>draw())
    if(remaining.length>1&&remaining.at(-1).url===active?.url)remaining.unshift(remaining.pop())
   }
   return remaining.pop()
  }
 }
 function next(){
  silence()
  active=pick();pending=true
  audio.src=active.url;show()
 }
 function sync(){
  vipSync()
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
  vipStop();enabled=on;save('dryftemRadio',on?'on':'off')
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
 toggle.onclick=by('fmToggle').onclick=()=>{if(vipOn){vipStop();set(false)}else set(!enabled)}
 by('fmNext').onclick=by('nextSong').onclick=by('fmSkip').onclick=()=>set(true,true)
 for(const id of ['adult','junior'])by(id).addEventListener('click',()=>{
  adult=id==='adult';ready=true
  if(adult)filter.add(rapOption)
  else rapOption.remove()
  filter.value=read('fmStyle','mix')
  if(!filter.value)filter.value='mix'
  if(enabled)connect()
  errors=0
  tune()
  if(!selected||!queue.some(t=>t.url===active?.url)){selected=true;next()}
  sync()
 })
 window.addEventListener('aspalWon',tune)
 const watch=new MutationObserver(sync)
 for(const p of [...blockers,by('airPanel')])watch.observe(p,{attributes:true,attributeFilter:['open']})
 document.addEventListener('visibilitychange',sync)
 window.addEventListener('pagehide',()=>{silence();audio.pause();vip.pause()})
 window.addEventListener('pageshow',sync)
 gain();show()
 return {
  state(m){mode=m;sync()},
  speech(on){duck=on;if(on)silence();else gain()}
 }
}

