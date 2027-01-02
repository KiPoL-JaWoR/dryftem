const by=id=>document.getElementById(id)
export function tandemIntro(){
 const modal=by('summer'),video=by('tandem'),mirror=by('ocean'),ctx=mirror.getContext('2d')
 const enabled=by('summerOn'),mute=by('summerMute'),skip=by('summerSkip')
 // The public game has no right to the music in this file: it opens the reel instead, and only on request.
 const reel='publiczna' in document.documentElement.dataset
 if(reel)enabled.parentElement.hidden=true
 let first=true,frame=-1,session=0
 try{enabled.checked=localStorage.beta_summer!=='off'}catch{}
 enabled.onchange=()=>{try{localStorage.beta_summer=enabled.checked?'on':'off'}catch{}}

 // One decoder. Only the dim reflections are rendered at reduced resolution.
 function reflect(){
  if(!modal.open)return false
  if(video.readyState<2||!video.videoWidth||!ctx)return true
  const w=Math.max(1,Math.round(mirror.clientWidth*.45)),h=Math.max(1,Math.round(mirror.clientHeight*.45))
  if(w===mirror.width&&h===mirror.height&&frame===video.currentTime)return true
  frame=video.currentTime
  if(mirror.width!==w||mirror.height!==h){mirror.width=w;mirror.height=h}
  const scale=Math.min(w/video.videoWidth,h/video.videoHeight)
  const a=video.videoWidth*scale,b=video.videoHeight*scale
  const nx=Math.ceil((w-a-.01)/(2*a)),ny=Math.ceil((h-b-.01)/(2*b))
  for(let i=-nx;i<=nx;i++)for(let j=-ny;j<=ny;j++){
   ctx.setTransform(i%2?-1:1,0,0,j%2?-1:1,w/2+i*a,h/2+j*b)
   ctx.drawImage(video,-a/2,-b/2,a+.5,b+.5)
  }
  return true
 }
 function stop(){
  session++
  video.pause()
  if(modal.open)modal.close()
 }
 function label(){
  mute.textContent=video.muted?'WŁĄCZ DŹWIĘK':'WYCISZ'
 }
 async function start(){
  const current=++session
  label()
  try{await video.play()}catch(e){
   if(current!==session||document.hidden)return
   if(e.name==='NotAllowedError'&&!video.muted){
    video.muted=true;return start()
   }
   mute.textContent='▶ ODTWÓRZ'
  }
 }
 function play(){
  if(modal.open)return
  if(reel){document.dispatchEvent(new CustomEvent('rolka',{detail:'DhVWMpYoDck'}));return}
  frame=-1
  video.muted=by('music').getAttribute('aria-pressed')==='false'
  video.volume=.8
  if(video.error)video.load()
  video.currentTime=0
  modal.showModal()
  start()
 }
 video.onended=stop
 video.onerror=()=>{mute.textContent='▶ SPRÓBUJ PONOWNIE'}
 mute.onclick=()=>{
  if(video.error)video.load()
  if(video.paused){video.muted=false;start()}
  else{video.muted=!video.muted;label()}
 }
 skip.onclick=stop
 modal.oncancel=e=>{e.preventDefault();stop()}
 modal.onkeydown=e=>{
  e.stopPropagation()
  if(e.code==='Space'&&e.target!==mute){e.preventDefault();stop()}
 }
 document.addEventListener('visibilitychange',()=>{
  if(!modal.open)return
  if(document.hidden){session++;video.pause()}else start()
 })
 by('summerReplay').onclick=()=>{
  if(by('settings').open)by('settings').close()
  play()
 }
 for(const id of ['adult','junior'])by(id).addEventListener('click',()=>{
  if(!first)return
  first=false
  if(enabled.checked&&!reel)play()
 })
 return reflect
}
