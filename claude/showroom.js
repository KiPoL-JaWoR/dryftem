import {condition} from './impact.js'
import {renderStudio} from './studioRaster.js'
import * as T from './three.js'
import {garageHall} from './src/garage/GarageHall.js'
import {VehicleFactory,batch} from './src/vehicles/VehicleFactory.js'
import {Sculptor,mix} from './src/vehicles/Sculpt.js'
import {models,coachwork} from './coupe.js'
import {exhaustLine} from './src/vehicles/Exhausts.js'
import {exhaustOf} from './src/audio/Exhausts.js'
import {engineName} from './src/audio/EngineSound.js'
import {chassis} from './drift.js'

const {sin,cos,min,max,PI,hypot}=Math
const clamp=(v,l,h)=>max(l,min(h,v))
// A simplified inspection rig. The wheel centres and seat rails follow the game mesh.
export function rig(model){
 const {root,body,lights,glass,interior,wheels}=new VehicleFactory(true).createVehicleMesh(model,coachwork)
 const motion=chassis(),parts=new T.Group()
 const panels=[body,lights,glass]
 const sprites=root.children.filter(o=>o.isSprite)
 const std=(color,metalness,roughness)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide})
 const M={alu:std(0xb4b7b8,.9,.42),cast:std(0x47443f,.6,.62),steel:std(0x92979b,.9,.34),dark:std(0x1b1d1f,.2,.62),frame:std(0x24282c,.35,.55),heat:std(0x8a5a3c,.85,.38),
  spring:std(0xb8541a,.15,.38),red:std(0x9c1611,.1,.38),blue:std(0x1b5fa0,.1,.35),gold:std(0xb98a34,.85,.35),rubber:std(0x131415,0,.9)}
 const sub=()=>{const group=new T.Group();parts.add(group);return group},on=g=>new Sculptor(()=>g)
 const lathe=(S,m,pts,[x,y,z],axis='z',seg=32)=>{
  const g=new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),seg)
  if(axis==='z')g.rotateX(PI/2);if(axis==='x')g.rotateZ(PI/2)
  g.translate(x,y,z);return S.add(g,m)
 }
 const coils=[]
 const base=sub(),straight=sub(),v8=sub(),turbo=sub(),diff=sub(),lever=sub(),cage=sub(),extra=sub(),muffler=sub()
 const end=model.wagon?2.41:model.coupe?2.37:2.08
 const P=on(base),I=on(straight),V=on(v8),U=on(turbo),D=on(diff),L=on(lever),C=on(cage),E=on(extra),X=on(muffler)
 // Floor pan, rails, tunnel
 P.patch(M.frame,40,30,(u,v)=>{const x=(u*2-1)*.64,z=mix(-.72,1.02,v);return [x,.215+.15*Math.exp(-((x/.12)**4))+.006*Math.abs(sin(u*40))*(Math.abs(x)>.16?1:0),z]},{flip:false})
 for(const s of [-1,1]){
  P.block(M.frame,.47*s,.27,-1.3,.085,.13,1.3,.012);P.block(M.frame,.47*s,.25,1.45,.085,.12,1.1,.012);P.block(M.frame,.66*s,.24,.12,.1,.13,1.75,.015)
  for(const z of [-1.33,1.37]){
   const back=z>0
   // Wishbones, hub carrier, damper with a real coil
   P.rod(M.dark,[.2*s,.25,z-.17],[.66*s,.24,z],.024,.02);P.rod(M.dark,[.2*s,.25,z+.17],[.66*s,.24,z],.024,.02)
   if(back)P.rod(M.dark,[.22*s,.47,z],[.64*s,.44,z],.02,.017)
   P.block(M.cast,.665*s,.326,z,.07,.24,.1,.03);P.rod(M.steel,[.2*s,.326,z],[.68*s,.326,z],back?.026:.016)
   P.rod(M.gold,[.62*s,.3,z],[.575*s,.52,z],.031);P.rod(M.steel,[.575*s,.52,z],[.54*s,.72,z],.012);lathe(P,M.alu,[[.001,0],[.075,0],[.07,.02],[.001,.03]],[.54*s,.72,z],'y')
   const g=new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:61},(_,i)=>{const a=i/60*PI*11;return new T.Vector3(.062*cos(a)-.045*s*(i/60-.5),(i/60-.5)*.27,.062*sin(a))})),150,.0085,8)
   const coil=new T.Mesh(g,M.spring);coil.position.set(.578*s,.56,z);base.add(coil);if(z>0)coils.push(coil)
  }
  P.rod(M.steel,[.2*s,.3,-1.5],[.66*s,.3,-1.45],.013)
 }
 P.rod(M.dark,[-.42,.3,-1.5],[.42,.3,-1.5],.03);P.tube(M.steel,[[-.6,.26,-1.35],[-.5,.22,-1.62],[.5,.22,-1.62],[.6,.26,-1.35]],.011,{n:40})
 // Oil pan, gearbox, propshaft, axle casing, exhaust, tank of water at the nose
 P.block(M.alu,0,.29,-1.2,.27,.16,.72,.05)
 lathe(P,M.alu,[[.001,-.32],[.19,-.32],[.2,-.29],[.18,-.2],[.12,-.02],[.105,.02],[.1,.24],[.06,.27],[.055,.42],[.001,.42]],[0,.37,-.5])
 lathe(P,M.steel,[[.001,-.66],[.05,-.66],[.05,-.6],[.034,-.57],[.034,.57],[.05,.6],[.05,.66],[.001,.66]],[0,.36,.6]);lathe(P,M.rubber,[[.001,-.02],[.07,-.02],[.07,.02],[.001,.02]],[0,.36,-.03])
 P.block(M.cast,0,.34,1.37,.24,.24,.27,.075);for(let i=0;i<6;i++)P.block(M.cast,-.09+i*.036,.34,1.525,.008,.19,.05,.003)
 X.tube(M.steel,[[-.3,.3,-.9],[-.22,.2,-.5],[-.2,.18,.3],[-.34,.2,1.0],[-.42,.2,1.55]],.028,{n:60});lathe(X,M.steel,[[.028,-.24],[.075,-.2],[.08,0],[.075,.2],[.028,.24]],[-.2,.19,.2]);X.block(M.steel,-.42,.21,end-.36,.34,.17,.4,.07)
 P.block(M.dark,0,.5,-1.93,.72,.42,.035,.01);for(const y of [.29,.71])P.block(M.dark,0,y,-1.93,.76,.05,.055,.012)
 for(let i=0;i<26;i++)P.block(M.alu,-.34+i*.0272,.5,-1.95,.004,.38,.02,.001)
 for(let i=0;i<7;i++){const a=i/7*PI*2;P.rod(M.dark,[.02*cos(a),.5+.02*sin(a),-1.86],[.17*cos(a+.3),.5+.17*sin(a+.3),-1.875],.012,.026,4)}
 lathe(P,M.steel,[[.001,-.02],[.09,-.02],[.082,0],[.09,.02],[.001,.02]],[0,.36,-1.66]);lathe(P,M.steel,[[.001,-.015],[.055,-.015],[.055,.015],[.001,.015]],[.17,.52,-1.66]);lathe(P,M.alu,[[.001,-.09],[.07,-.09],[.075,0],[.07,.08],[.001,.08]],[.22,.5,-1.54])
 P.tube(M.rubber,[[.09,.36,-1.66],[.2,.57,-1.66],[.12,.56,-1.66],[-.02,.45,-1.66],[-.09,.36,-1.66]],.008,{n:40})
 // In-line engine: block, head, cover, six (or four) runners each side
 const n=model.golf?4:6,len=model.golf?.62:.84,z0=-1.24
 I.block(M.cast,0,.47,z0,.25,.27,len,.02);I.block(M.alu,0,.65,z0,.24,.11,len,.012);I.block(M.dark,0,.735,z0,.19,.075,len-.03,.032);I.block(M.alu,0,.775,z0,.05,.012,len-.2,.005)
 for(let j=0;j<n;j++){
  const z=z0+(j-(n-1)/2)*(len-.12)/(n-1)
  I.tube(M.alu,[[.1,.65,z],[.21,.69,z],[.29,.62,z],[.3,.53,z]],.021,{n:20,sides:10});I.tube(M.heat,[[-.11,.63,z],[-.2,.6,z],[-.24,.48,z*.7+z0*.3],[-.25,.36,z*.35+z0*.65]],.018,{n:20,sides:10})
  I.block(M.dark,.0,.79,z,.045,.03,.05,.008);I.tube(M.red,[[0,.8,z],[.06,.81,z],[.1,.77,z0]],.005,{n:10,sides:5})
 }
 lathe(I,M.alu,[[.001,-len/2],[.052,-len/2+.02],[.055,len/2-.02],[.001,len/2]],[.31,.51,z0]);I.tube(M.dark,[[.31,.51,z0-len/2],[.33,.52,-1.8],[.45,.55,-1.85]],.036,{n:20,sides:12});I.block(M.dark,.5,.58,-1.72,.18,.2,.26,.03)
 lathe(I,M.gold,[[.001,0],[.032,0],[.034,.018],[.001,.022]],[0,.775,z0+len/2-.12],'y',18)
 // V8: two banks, crossing plenum, coil packs, manifolds
 V.block(M.cast,0,.46,z0,.26,.24,.66,.03)
 for(const s of [-1,1]){
  V.block(M.alu,.17*s,.62,z0,.17,.24,.64,.02,[0,0,-s*.76]);V.block(M.red,.235*s,.705,z0,.14,.06,.6,.022,[0,0,-s*.76])
  for(let j=0;j<4;j++){const z=z0-.225+j*.15;V.tube(M.alu,[[.13*s,.72,z],[.09*s,.82,z],[-.02*s,.84,z]],.024,{n:16,sides:10});V.tube(M.heat,[[.24*s,.56,z],[.33*s,.52,z],[.33*s,.4,z*.6+z0*.4],[.29*s,.3,z0+.25]],.02,{n:20,sides:10});V.block(M.dark,.245*s,.755,z,.05,.03,.05,.008,[0,0,-s*.76])}
 }
 V.block(M.alu,0,.86,z0,.2,.09,.58,.035);V.rod(M.alu,[0,.86,z0-.28],[0,.86,z0-.4],.045);V.tube(M.dark,[[0,.86,z0-.4],[.08,.8,-1.8],[.36,.7,-1.86]],.046,{n:24,sides:12})
 // Turbo: snail housings, wastegate, charge pipes to the intercooler
 const tc=[-.37,.66,-1.5],scroll=(m,z,r,w,f)=>U.patch(m,48,16,(u,v)=>{const a=u*PI*1.9*f,k=w*(.45+.55*u),b=v*PI*2;const R=r+k*.8+k*cos(b);return [tc[0]+R*cos(a),tc[1]+R*sin(a),tc[2]+z+k*sin(b)]})
 scroll(M.alu,-.07,.045,.036,1);scroll(M.cast,.07,.042,.034,-1);U.rod(M.cast,[tc[0],tc[1],tc[2]-.05],[tc[0],tc[1],tc[2]+.05],.042);lathe(U,M.alu,[[.03,.02],[.05,-.03],[.055,-.06]],[tc[0],tc[1],tc[2]-.1]);lathe(U,M.gold,[[.001,-.03],[.04,-.03],[.042,.03],[.001,.035]],[tc[0]-.02,tc[1]-.14,tc[2]+.05])
 for(let j=0;j<9;j++){const a=j/9*PI*2;U.rod(M.steel,[tc[0],tc[1],tc[2]-.14],[tc[0]+.03*cos(a),tc[1]+.03*sin(a),tc[2]-.12],.003,.003,4)}
 U.block(M.alu,0,.35,-2.0,.86,.24,.07,.008);for(let j=0;j<9;j++)U.block(M.dark,0,.25+j*.025,-2.037,.84,.007,.006,.001);for(const s of [-1,1])U.block(M.alu,.46*s,.35,-2.0,.08,.25,.085,.03)
 U.tube(M.blue,[[-.44,.58,-1.56],[-.52,.52,-1.72],[-.52,.38,-1.92],[-.47,.36,-2.0]],.031,{n:30,sides:14});U.tube(M.alu,[[.47,.36,-2.0],[.55,.42,-1.88],[.5,.6,-1.72],[.34,.6,-1.6]],.031,{n:30,sides:14})
 // Locking differential, hydraulic lever, cage, rear seat
 lathe(D,M.gold,[[.001,-.13],[.11,-.13],[.135,-.09],[.135,.09],[.11,.13],[.001,.13]],[0,.34,1.37],'x',40);for(let j=0;j<10;j++){const a=j/5*PI;D.rod(M.steel,[.1,.34+.12*cos(a),1.37+.12*sin(a)],[.142,.34+.12*cos(a),1.37+.12*sin(a)],.008,.008,6)}
 L.rod(M.alu,[0,.47,.2],[0,.86,.06],.012);L.rod(M.rubber,[0,.75,.1],[0,.88,.053],.02);L.block(M.red,0,.47,.2,.07,.06,.16,.012);L.rod(M.alu,[0,.49,.27],[0,.49,.38],.018)
 const bar=[[-.56,.3,.72],[-.56,1.02,.74],[-.44,1.26,.76],[.44,1.26,.76],[.56,1.02,.74],[.56,.3,.72]];C.tube(M.red,bar,.021,{n:80,sides:12})
 for(const s of [-1,1]){C.rod(M.red,[.5*s,1.16,.76],[.52*s,.5,1.4],.019);C.rod(M.red,[.55*s,.4,.73],[-.44*s,1.24,.76],.017);C.tube(M.red,[[.56*s,1.0,.74],[.58*s,1.2,.1],[.6*s,.85,-.55],[.62*s,.35,-.62]],.02,{n:40,sides:12})}
 E.block(M.dark,0,.46,1.06,1.12,.2,.46,.06)
 for(const g of parts.children){const own=coils.map(c=>c);for(const c of own)if(c.parent===g)g.remove(c);batch(g);for(const c of own)if(g===base)g.add(c)} root.add(parts)
 const line=exhaustLine(end);parts.add(line)
 function update(s,cut,testSteer){
  // The vehicle caches the last configuration by identity. Never mutate the saved one.
  motion.crash=condition(models.indexOf(model))
  motion.setup={...s}
  motion.wheelAngles[0]=motion.wheelAngles[2]=motion.steering=testSteer?s.steerDeg*Math.PI/180:0
  root.userData.update(motion,false,true)
  parts.visible=cut;parts.position.y=s.height/100
  for(const o of panels)o.visible=!cut
  // The open view shows the mechanics: no headliner or rear bench over them.
  for(const o of interior.children)if(o.material?.userData.shell)o.visible=!cut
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

// Final pass: gentle depth of field round the car, bloom on the tubes, film finish.
const finish=`varying vec2 st;uniform sampler2D frame,depthMap;uniform vec2 size;uniform float focus,near,far,blur;
float zAt(vec2 p){float d=texture2D(depthMap,p).r;return near*far/(far-d*(far-near));}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){
 float z=zAt(st),coc=clamp(abs(z-focus)-1.9,0.,6.)/6.*blur;
 vec3 c=min(texture2D(frame,st).rgb,vec3(9.)),sum=c,glow=vec3(0.);float w=1.;
 for(int i=0;i<28;i++){
  float a=float(i)*2.39996+h(gl_FragCoord.xy)*.9,r=sqrt((float(i)+.5)/28.);
  vec2 o=vec2(cos(a),sin(a))*r;
  if(coc>.02){vec2 q=st+o*coc*size.y*.0075/size;float k=step(z-1.2,zAt(q));sum+=min(texture2D(frame,q).rgb,vec3(1.3))*k;w+=k;}
  // Blurred copies of the frame keep the glow smooth, whatever is glinting.
  glow+=max(textureLod(frame,st+o*size.y*.045/size,5.).rgb-1.4,vec3(0.))*(1.-r*.7);
 }
 c=sum/w+min(glow/28.,vec3(3.))*.16;
 c*=1.-.42*dot(st-.5,st-.5);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(h(gl_FragCoord.xy+.37)-.5)*.012;
}`
let studio
function createStudio(){
 let canvas=document.createElement('canvas'),renderer
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.1,60)
 const out={canvas,scene,camera,cars:new Map(),mirror:camera.clone(),redraw(){}}
 try{
  renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.3
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
  scene.background=new T.Color(0x07090b)
  const hall=garageHall(()=>out.redraw());scene.add(hall.root)
  // The paint reflects this very hall: one capture from the middle of the bay.
  const cube=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType}),eye=new T.CubeCamera(.1,40,cube)
  eye.position.set(0,1.05,0);eye.update(renderer,scene)
  const bake=new T.PMREMGenerator(renderer);scene.environment=bake.fromCubemap(cube.texture).texture
  bake.dispose();cube.dispose()
  const rt=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType}),frame=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:4,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  frame.depthTexture=new T.DepthTexture(1,1)
  const pass=new T.ShaderMaterial({uniforms:{frame:{value:frame.texture},depthMap:{value:frame.depthTexture},size:{value:new T.Vector2()},focus:{value:7},near:{value:.1},far:{value:60},blur:{value:1}},
   vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:finish,depthTest:false,depthWrite:false})
  const post=new T.Scene(),quad=new T.Mesh(new T.PlaneGeometry(2,2),pass);quad.frustumCulled=false;post.add(quad)
  Object.assign(out,{hall,rt,frame,pass,post})
  const shade=document.createElement('canvas');shade.width=shade.height=128
  const ctx=shade.getContext('2d'),rad=ctx.createRadialGradient(64,64,0,64,64,64)
  rad.addColorStop(0,'#000e');rad.addColorStop(.6,'#000a');rad.addColorStop(1,'#0000')
  ctx.fillStyle=rad;ctx.fillRect(0,0,128,128)
  const shadow=new T.Mesh(new T.PlaneGeometry(2.7,5.3),new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false,toneMapped:false}))
  shadow.rotation.x=-PI/2;shadow.position.y=.002;scene.add(shadow)
 }catch(e){console.warn('Garaż 3D bez WebGL',e);renderer=null;out.canvas=document.createElement('canvas')}
 out.renderer=renderer
 return out
}export function showroom(dialog,id,graphics){
 studio??=createStudio()
 const {scene,camera,canvas,renderer,cars}=studio
 const stage=dialog.querySelector('.ccStage'),screen=stage.querySelector('.ccScreen'),caption=stage.querySelector('.ccCaption')
 screen.prepend(canvas)
 canvas.tabIndex=0;canvas.setAttribute('aria-label','Obrót auta strzałkami, przybliżenie klawiszami plus i minus')
 if(!cars.has(id))cars.set(id,rig(models[id]))
 const car=cars.get(id)
 scene.add(car.root)
 if(!car.cast){car.cast=true;car.root.traverse(o=>{if(o.isMesh&&!o.material.transparent){o.castShadow=true;o.receiveShadow=true}})}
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
   const {mirror,rt,hall,frame:view,pass,post}=studio,low=graphics?.state.profile==='LOW'
   const M=hall.mirror
   M.uMirrorOn.value=0
   for(const l of hall.spots)if(l.shadow.autoUpdate!==!low)l.shadow.autoUpdate=!low
   hall.look(camera)
   if(graphics?.next && !low){
    rt.setSize(Math.ceil(W*.5),Math.ceil(H*.5));hall.floor.visible=false
    mirror.copy(camera)
    mirror.position.y=-camera.position.y
    target.y=-target.y
    mirror.lookAt(target)
    renderer.setRenderTarget(rt)
    renderer.render(scene,mirror)
    hall.floor.visible=true
    M.uMirror.value=rt.texture;M.uView.value.set(W,H);M.uMirrorOn.value=1
   }
   if(view.width!==W||view.height!==H)view.setSize(W,H)
   renderer.setRenderTarget(view);renderer.render(scene,camera);renderer.setRenderTarget(null)
   const u=pass.uniforms
   u.size.value.set(W,H);u.focus.value=dist-.4;u.blur.value=low?0:1
   renderer.render(post,camera)
  }
  else{
   renderStudio(canvas.getContext('2d'),car.root,camera,W,H)
  }
 }
 function request(){if(!frame)frame=requestAnimationFrame(draw)}
 studio.redraw=request
 function update(s,field){
  state=s
  if(['lsd','diffLock','hydro','light','rhd'].includes(field))view('cut')
  if(['turbo','v8'].includes(field)&&!cut)view('engine')
  if(field==='paint'&&cut)view('all')
  if(field==='exhaust'&&!cut&&focus!=='pipes')view('pipes')
  if(['sticker','stickerStyle','pipe'].includes(field)&&focus!=='back')view('back')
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
