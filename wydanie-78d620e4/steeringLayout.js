// Dimensions in CSS pixels. Reserve a separate strip for all three pedals.
const presets={
 thumb:[86,80,16,24,30],
 large:[106,96,20,20,28],
 wide:[92,78,32,24,24]
}
function available(w){
 const pedal=w<=360?44:Math.min(90,Math.max(49,w*.1))
 return Math.floor(w*.97-3*pedal-22)
}
export function fitLayout(w,h,values){
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi))
 const edge=available(w)
 const gap=clamp(values[2],12,Math.min(44,edge-96))
 const width=clamp(values[0],44,Math.min(116,Math.floor((edge-8-gap)/2)))
 const left=clamp(values[3],8,Math.min(160,edge-width*2-gap))
 const height=clamp(values[1],50,Math.min(110,Math.floor(h*.38)))
 const bottom=clamp(values[4],12,Math.min(130,Math.floor(h*.48)-height))
 return [width,height,gap,left,bottom]
}
export function configureSteering(arrows,choice){
 const get=id=>document.getElementById(id)
 const dialog=get('steerEditor'),open=get('adjustSteer'),fields=[...dialog.querySelectorAll('input')]
 const preview=arrows.cloneNode(true)
 preview.id='testSteering';preview.hidden=false
 dialog.append(preview)
 let pointer=null,orientation,draft,saved={}
 try{
  const v=JSON.parse(localStorage.getItem('beta_arrowLayout'))
  for(const key of ['portrait','landscape']){
   if(Array.isArray(v?.[key])&&v[key].length===5&&v[key].every(Number.isFinite))saved[key]=v[key]
  }
 }catch{}
 const current=()=>innerWidth>innerHeight?'landscape':'portrait'
 function render(){
  const key=current()
  if(key!==orientation){
   orientation=key
   draft=[...(saved[key]||presets.thumb)]
  }
  open.hidden=choice.value!=='buttons'
  const dims=fitLayout(innerWidth,innerHeight,draft)
  const live=fitLayout(innerWidth,innerHeight,saved[key]||presets.thumb)
  for(const [i,name] of ['width','height','gap','left','bottom'].entries()){
   arrows.style.setProperty('--turn-'+name,live[i]+'px')
   preview.style.setProperty('--turn-'+name,dims[i]+'px')
   fields[i].value=dims[i]
   fields[i].nextElementSibling.textContent=dims[i]+' px'
  }
  dialog.style.setProperty('--reserve',dims[1]+dims[4]+12+'px')
  get('steerOrientation').textContent=key==='landscape'?'Poziomo':'Pionowo'
 }
 function release(){
  pointer=null
  for(const b of preview.children)b.classList.remove('on')
 }
 for(const b of preview.children){
  b.onpointerdown=e=>{
   if(pointer!==null||e.button!==0)return
   e.preventDefault();pointer=e.pointerId;b.setPointerCapture(pointer);b.classList.add('on')
  }
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{if(pointer===e.pointerId)release()}
 }
 open.onclick=()=>{orientation=null;render();dialog.showModal()}
 dialog.onclose=release
 get('steerCancel').onclick=()=>dialog.close()
 get('steerSave').onclick=()=>{
  saved[orientation]=fitLayout(innerWidth,innerHeight,draft)
  try{localStorage.setItem('beta_arrowLayout',JSON.stringify(saved))}catch{}
  render();dialog.close()
 }
 for(const b of dialog.querySelectorAll('[data-layout]'))b.onclick=()=>{
  draft=[...presets[b.dataset.layout]];render()
 }
 fields.forEach((f,i)=>f.oninput=()=>{
  draft=fields.map(el=>Number(el.value))
  // Let the player move the pair even on narrow screens by reducing its width.
  if(i===3){
   const room=available(innerWidth)
   draft[0]=Math.max(44,Math.min(draft[0],Math.floor((room-draft[2]-draft[3])/2)))
  }
  render()
 })
 choice.addEventListener('change',render)
 window.addEventListener('resize',()=>{release();render()})
 render()
}
