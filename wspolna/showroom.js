import {condition} from './impact.js'
import {coachwork} from './coachwork.js'
import {renderStudio} from './studioRaster.js'
import * as T from './three.js'
import {VehicleFactory} from './src/vehicles/VehicleFactory.js'
import {models} from './coupe.js'
import {exhaustLine} from './src/vehicles/Exhausts.js'
import {exhaustOf} from './src/audio/Exhausts.js'
import {engineName} from './src/audio/EngineSound.js'
import {chassis} from './drift.js'

const {sin,cos,min,max,PI,hypot}=Math
const clamp=(v,l,h)=>max(l,min(h,v))
const steel=0x9caab5, rubber=0x212933, copper=0xd77a32, teal=0x30ddc2
// A simplified inspection rig. The wheel centres and seat rails follow the game mesh.
export function rig(model){
 const {root,body,lights,glass,interior,wheels}=new VehicleFactory(true).createVehicleMesh(model,coachwork)
 const motion=chassis(),parts=new T.Group()
 const panels=[body,lights,glass]
 const sprites=root.children.filter(o=>o.isSprite)
 const mats=new Map()
 function add(group,geom,color,x,y,z){
  if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,metalness:color===rubber?.12:.56,roughness:.36}))
  const m=new T.Mesh(geom,mats.get(color));group.add(m);m.position.set(x,y,z);return m
 }
 function block(g,c,x,y,z,w,h,d){return add(g,new T.BoxGeometry(w,h,d),c,x,y,z)}
 function pipe(g,c,x,y,z,r,len,axis='z'){
  const m=add(g,new T.CylinderGeometry(r,r,len,16),c,x,y,z)
  if(axis==='z')m.rotation.x=PI/2
  if(axis==='x')m.rotation.z=PI/2
  return m
 }
 const sub=()=>{const group=new T.Group();parts.add(group);return group}
 const coils=[]
 const straight=sub(),v8=sub(),turbo=sub(),diff=sub(),lever=sub(),cage=sub(),extra=sub(),muffler=sub()
 const end=model.wagon?2.41:model.coupe?2.37:2.08
 for(const sign of [-1,1]){
  block(parts,rubber,.47*sign,.25,0,.105,.135,3.8)
  const bank=block(v8,0xbd352b,.184*sign,.64,-1.23,.264,.33,.79)
  bank.rotation.z=-sign*.51
  for(let j=0;j<4;j++){
   pipe(v8,steel,.24*sign,.79,-1.51+j*.18,.048,.075,'y')
   pipe(v8,copper,.358*sign,.47,-1.51+j*.18,.032,.31,'y')
  }
  block(cage,0xf05533,.52*sign,.65,.82,.055,1.34,.058).rotation.z=sign*.76
  for(const z of [-1.33,1.37]){
   pipe(parts,steel,.47*sign,.326,z,.045,.58,'x')
   pipe(parts,rubber,.56*sign,.49,z,.046,.44,'y')
   for(let j=0;j<6;j++){
    const coil=pipe(parts,copper,.56*sign,.36+j*.059,z,.077,.022,'y')
    if(z>0)coils.push(coil)
   }
  }
  pipe(parts,steel,.47*sign,.17,1.35,.04,1.02)
 }
 block(parts,0x354452,0,.43,-1.25,.44,.38,.84)
 block(straight,rubber,0,.67,-1.24,.39,.2,.9)
 for(let j=0;j<(model.golf?4:6);j++){
  block(straight,steel,.02,.78,-1.58+j*.135,.28,.035,.058)
  pipe(straight,copper,-.245,.55,-1.58+j*.135,.034,.29,'y')
 }
 block(v8,steel,0,.8,-1.25,.182,.13,.61)
 pipe(parts,rubber,0,.5,-1.7,.15,.07)
 pipe(parts,steel,0,.5,-1.746,.07,.032)
 add(turbo,new T.TorusGeometry(.117,.065,8,24),copper,.37,.76,-1.46)
 pipe(turbo,steel,.37,.76,-1.47,.085,.19)
 pipe(turbo,rubber,.37,.76,-1.57,.064,.016)
 pipe(turbo,teal,.37,.76,-1.15,.058,.42)
 block(turbo,steel,0,.42,-1.91,.92,.35,.08)
 for(let j=0;j<7;j++)block(turbo,rubber,0,.3+j*.04,-1.96,.89,.012,.02)
 pipe(parts,steel,0,.32,-.59,.18,.55)
 pipe(parts,steel,0,.32,.5,.057,1.61)
 block(parts,rubber,0,.324,1.37,.32,.268,.31)
 pipe(diff,teal,0,.34,1.37,.192,.25,'x')
 block(parts,0x394554,0,.22,.21,1.24,.075,1.61)
 block(extra,rubber,0,.475,1.09,1.12,.32,.43)
 pipe(lever,0xf34422,0,.59,.13,.032,.55,'y').rotation.x=-.24
 block(muffler,rubber,0,.23,end-.37,1.33,.16,.29)
 const line=exhaustLine(end);parts.add(line)
 root.add(parts)
 function update(s,cut,testSteer){
  // The vehicle caches the last configuration by identity. Never mutate the saved one.
  motion.crash=condition(models.indexOf(model))
  motion.setup={...s}
  motion.wheelAngles[0]=motion.wheelAngles[2]=motion.steering=testSteer?s.steerDeg*Math.PI/180:0
  root.userData.update(motion,false,true)
  parts.visible=cut;parts.position.y=s.height/100
  for(const o of panels)o.visible=!cut
  for(const o of sprites)o.visible=false
  muffler.visible=!line.userData.fit(s.exhaust)
  straight.visible=!s.v8;v8.visible=s.v8;turbo.visible=s.turbo||!!model.turbo
  diff.visible=s.lsd;lever.visible=s.hydro;lever.position.x=s.rhd?.115:-.115
  extra.visible=!s.light;cage.visible=s.light
  for(const coil of coils)coil.scale.y=1+.17*s.spring
  for(const wheel of wheels){
   wheel.userData.showWheel=!cut
   wheel.scale.x=1+(2.2-(wheel.position.z>0?s.pressure:s.frontBar))*.07
  }
 }
 return {end,root,update,parts,wheels,interior}
}

function lighting(scene){
 scene.add(new T.HemisphereLight(0xe4f3ff,0x637084,1.72))
 for(const [x,y,z,c,p] of [[4,7,3,0xffefd8,2.4],[-5,3,-4,0x97eaff,3.1],[-1,4,4,0xffb875,1.1]]){
  const l=new T.DirectionalLight(c,p);l.position.set(x,y,z);scene.add(l)
 }
 const card=document.createElement('canvas');card.width=512;card.height=256
 const g=card.getContext('2d')
 g.fillStyle='#182234';g.fillRect(0,0,512,256)
 for(let i=0;i<6;i++){
  g.fillStyle=i%2?'#b8e4ff':'#fff7dd';g.fillRect(i*86,64,76,15);g.fillRect(i*86,94,5,39)
 }
 g.fillStyle='#64778a';g.fillRect(0,134,512,122)
 const env=new T.CanvasTexture(card);env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace
 scene.environment=env
 const shade=document.createElement('canvas');shade.width=shade.height=128
 const ctx=shade.getContext('2d'),rad=ctx.createRadialGradient(64,64,0,64,64,64)
 rad.addColorStop(0,'#000');rad.addColorStop(.58,'#000b');rad.addColorStop(1,'#0000')
 ctx.fillStyle=rad;ctx.fillRect(0,0,128,128)
 const shadow=new T.Mesh(new T.PlaneGeometry(3.55,6.6),new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false}))
 shadow.rotation.x=-PI/2;scene.add(shadow)
 for(const r of [2.67,2.74]){
  const ring=new T.Mesh(new T.RingGeometry(r,r+.012,96),new T.MeshBasicMaterial({color:0x84e1e9,transparent:true,opacity:.32,depthWrite:false}))
  ring.rotation.x=-PI/2;ring.position.y=-.012;scene.add(ring)
 }
}

let studio
function createStudio(){
 let canvas=document.createElement('canvas'),renderer
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.04,60)
 try{
  renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.23
  lighting(scene)
 }catch{renderer=null;canvas=document.createElement('canvas')}
 const mirror=camera.clone(),rt=new T.WebGLRenderTarget(1,1)
 const floor=new T.Mesh(new T.CircleGeometry(2.81,112),new T.ShaderMaterial({
  uniforms:{imageFloor:{value:rt.texture},viewportSize:{value:new T.Vector2()}},
  vertexShader:`varying vec2 tile;
  void main(){tile=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 tile;
  uniform sampler2D imageFloor;
  uniform vec2 viewportSize;
  void main(){
   vec2 st=gl_FragCoord.xy/viewportSize;st.y=1.-st.y;
   float grain=fract(sin(dot(floor(tile*220.),vec2(12.9898,78.233)))*43758.54);
   vec2 dx=vec2(2.,0.)/viewportSize,dy=vec2(0.,3.)/viewportSize;
   vec3 shine=(texture2D(imageFloor,st+dx).rgb+texture2D(imageFloor,st-dx).rgb+
    texture2D(imageFloor,st+dy).rgb+texture2D(imageFloor,st-dy).rgb)*.25;
   float d=length(tile);
   vec3 base=vec3(.026,.039,.056)*(.88+.21*grain+.21*cos(tile.y*2.));
   base+=vec3(.12,.42,.49)*(1.-smoothstep(.0,.072,abs(d-2.7)));
   gl_FragColor=vec4(base+shine*.31*(1.-smoothstep(2.,2.8,d)),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 }))
 floor.rotation.x=-PI/2;floor.position.y=-.018
 floor.visible=false;scene.add(floor)
 return {canvas,scene,camera,renderer,cars:new Map(),floor,mirror,rt}
}
export function showroom(dialog,id,graphics){
 studio??=createStudio()
 const {scene,camera,canvas,renderer,cars}=studio
 const stage=dialog.querySelector('.ccStage'),screen=stage.querySelector('.ccScreen'),caption=stage.querySelector('.ccCaption')
 screen.prepend(canvas)
 canvas.tabIndex=0;canvas.setAttribute('aria-label','Obrót auta strzałkami, przybliżenie klawiszami plus i minus')
 if(!cars.has(id))cars.set(id,rig(models[id]))
 const car=cars.get(id)
 scene.add(car.root)
 let state,yaw=-.82,pitch=.29,zoom=1,cut=false,testSteer=false,focus='all',frame=0
 const fingers=new Map()
 function draw(){
  frame=0
  const w=screen.clientWidth,h=screen.clientHeight
  if(!dialog.open||!state||!w||!h)return
  const ratio=min(fingers.size && !renderer ? 1 : max(2,window.devicePixelRatio||1),1650/w,1460/h)
  const W=Math.round(w*ratio),H=Math.round(h*ratio)
  if(canvas.width!==W||canvas.height!==H){
   if(renderer)renderer.setSize(W,H,false)
   else{canvas.width=W;canvas.height=H}
  }
  const aspect=W/H
  const dist=max(5.65,9.7/aspect)/zoom
  const target=focus==='pipes'?new T.Vector3(-.5,.23,car.end-.1):new T.Vector3(0,cut?.52:.7,focus==='front'?-.58:focus==='engine'?-1.15:focus==='back'?1.27:0)
  camera.aspect=aspect;camera.updateProjectionMatrix()
  camera.position.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)).multiplyScalar(dist).add(target)
  camera.lookAt(target);camera.updateMatrixWorld()
  if(renderer){
   const {mirror,rt,floor}=studio
   floor.visible=false
   if(graphics?.next && graphics.state.profile!=='LOW' && !cut){
    rt.setSize(Math.ceil(W*.5),Math.ceil(H*.5))
    mirror.copy(camera)
    mirror.position.y=-camera.position.y-.036
    target.y=-target.y-.036
    mirror.lookAt(target)
    renderer.setRenderTarget(rt)
    renderer.render(scene,mirror)
    renderer.setRenderTarget(null)
    floor.material.uniforms.viewportSize.value.set(W,H)
    floor.visible=true
   }
   renderer.render(scene,camera)
  }
  else{
   renderStudio(canvas.getContext('2d'),car.root,camera,W,H)
  }
 }
 function request(){if(!frame)frame=requestAnimationFrame(draw)}
 function update(s,field){
  state=s
  if(['lsd','diffLock','hydro','light','rhd'].includes(field))view('cut')
  if(['turbo','v8'].includes(field)&&!cut)view('engine')
  if(field==='paint'&&cut)view('all')
  if(field==='exhaust'&&!cut&&focus!=='pipes')view('pipes')
  if(['sticker','pipe'].includes(field)&&focus!=='back')view('back')
  if(['rim','height'].includes(field)&&focus!=='side')view('side')
  if(['spring'].includes(field)&&(!cut||focus==='engine'))view('cut')
  if(['pressure','frontBar'].includes(field))view(field==='pressure'?'back':'front')
  if(field==='camber'||field==='rearCamber')view(field==='camber'?'front':'back')
  if(field==='angle'||field==='steerDeg'){view('side');testSteer=true}
  if(field==='reset')view('all')
  car.update(s,cut,testSteer)
  const installed=[engineName(id,s),s.exhaust&&exhaustOf(s).name,s.lsd&&'Szpera',s.hydro&&'Hydro',s.angle&&'Skręt +',s.light&&'Bez kanapy',s.pipe&&'XL',s.rhd?'RHD':'LHD'].filter(Boolean)
  caption.textContent=installed.join(' · ')
  stage.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===(focus==='all'&&cut?'cut':focus==='pipes'?'back':focus))))
  request()
 }
 function view(id){
  focus=id==='cut'?'all':id
  cut=id==='cut'||id==='engine';testSteer=false
  ;[yaw,pitch,zoom]=({all:[-2.33,.245,1.05],front:[-2.98,.14,1.28],side:[-PI/2,.095,1.02],back:[-.22,.19,1.33],pipes:[-.38,.1,2.9],cut:[-2.27,.62,.94],engine:[-2.73,.79,1.95]})[id]
 }
 function scale(n){zoom=clamp(n,.72,focus==='pipes'?3.6:focus==='all'||focus==='side'?1.83:2.13);request()}
 function turn(x,y){yaw+=x;pitch=clamp(pitch+y,.045,1.42);request()}
 function gap(){const [a,b]=fingers.values();return hypot(a.x-b.x,a.y-b.y)}
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 }
 canvas.onpointermove=e=>{
  const pt=fingers.get(e.pointerId);if(!pt)return
  const before=fingers.size===2?gap():0
  const dx=e.clientX-pt.x,dy=e.clientY-pt.y
  pt.x=e.clientX;pt.y=e.clientY
  if(before>2)scale(zoom*gap()/before)
  else if(fingers.size===1)turn(-dx*.011,dy*.008)
 }
 canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{if(fingers.delete(e.pointerId))request()}
 canvas.onwheel=e=>{e.preventDefault();scale(zoom*Math.exp(-e.deltaY*.0015))}
 canvas.onkeydown=e=>{
  const move={ArrowRight:[.16,0],ArrowLeft:[-.16,0],ArrowUp:[0,.12],ArrowDown:[0,-.12]}[e.key]
  if(move)turn(...move)
  else if(['+','=','-'].includes(e.key))scale(zoom*(e.key==='-'?.85:1.16))
  else return
  e.preventDefault()
 }
 stage.onclick=e=>{
  const b=e.target.closest('button');if(!b)return
  if(b.dataset.view){view(b.dataset.view);update(state)}
  if(b.dataset.zoom)scale(zoom*Number(b.dataset.zoom))
 }
 const observer=new ResizeObserver(request);observer.observe(screen)
 dialog.addEventListener('close',()=>{
  observer.disconnect();cancelAnimationFrame(frame);scene.remove(car.root)
  canvas.onpointerdown=canvas.onpointermove=canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=canvas.onwheel=canvas.onkeydown=null
  canvas.remove()
 },{once:true})
 return update
}
