// Run from game root with Playwright. BEFORE points at the 4f3be07 checkout.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path')
const assert=require('node:assert/strict')
const out=process.env.OUT||'audit'
fs.mkdirSync(out,{recursive:true})
async function run(browser,version,root){
 const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1})
 const errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text()); if(m.type()==='warning')console.error(m.text().slice(0,200))})
 await page.route('http://127.0.0.1:8144/**',r=>{
  const name=new URL(r.request().url()).pathname.slice(1)||'index.html'
  const file=path.join(root,name)
  if(name!=='game.js')return r.fulfill({path:file})
  const src=fs.readFileSync(file,'utf8').replaceAll('requestAnimationFrame(loop)','void 0')
  return r.fulfill({contentType:'text/javascript',body:src+'\n('+install.toString()+')()'})
 })
 await page.goto('http://127.0.0.1:8144/')
 assert.deepEqual(errors,[])
 const cases=['aspal-HIGH','aspal-ULTRA','sudety-HIGH']
 if(version==='after')cases.push('wet-ULTRA','night-HIGH','night-ULTRA','snow-HIGH','snow-ULTRA','A1','A2','A3','A4','A5','A6')
 if(process.env.DETAIL)cases.splice(0,cases.length,'detailOff-HIGH','detailOn-HIGH')
 for(const name of cases.filter(n=>!process.env.AB||n.startsWith('A'))){
  const count=/^(aspal|sudety|A)/.test(name)?24:0
  const {image,...data}=await page.evaluate(([name,count])=>window.measure(name,count),[name,count])
  if(image)fs.writeFileSync(path.join(out,'p4-'+version+'-'+name+'.jpg'),Buffer.from(image,'base64'))
  assert.deepEqual(errors,[])
  console.log(JSON.stringify({version,name,...data}))
 }
 await page.close()
}
function install(){
 document.querySelector('#junior').click()
 const gl=renderer.getContext(),pixel=new Uint8Array(4)
 const ext=gl.getExtension('WEBGL_debug_renderer_info')
 const gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown'
 window.measure=(name,count)=>{
  const ab=name.startsWith('A'),stage=Number(name.slice(1)),[kind,profile]=name.split('-')
  const mountain=['night','snow','sudety'].includes(kind)
  if(trackMode===mountain)selectRoute(mountain?'sudety':'original')
  mode=1
  lot=mountain?null:[141,0,-23,0]
  carState.circle=mountain?0:1
  v=20
  sky.value=({night:'night',snow:'snow',wet:'rain'})[kind]||'default'
  graphics.setProfile(ab?'HIGH':profile,false)
  const s=graphics.state
  if(ab){
   for(const [key,n] of Object.entries({shadows:2,planar:3,ao:4,bloom:5,motionBlur:6}))s[key]=stage>=n
   graphics.sync(false)
   // Benchmark-only override. Shipping HIGH never permits a planar pass.
   if(stage>=3){s.planar=true;s.mirrorScale=.5;s.reflections='planar';fx[6]=1}
  }
  if(kind==='detailOff'){s.ao=false;graphics.sync(false)}
  resize()
  const {frame,mirror,shadow}=winterFX.postFx
  function draw(){
   render()
   if(kind.startsWith('detail')){
    const car=scene.children.find(o=>o.name===models[0].id)
    camera.position.copy(car.position).add(new T.Vector3(3.1,1.08,3.8))
    camera.lookAt(car.position.x,.69,car.position.z+.45)
    camera.fov=31
    camera.updateProjectionMatrix()
    winterFX.postFx.render(scene,camera,car,false,snow,{visible:false},false,false)
   }
   gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
  }
  for(let i=0;i<(count?5:1);i++)draw()
  const samples=[]
  for(let i=0;i<count;i++){
   const start=performance.now()
   draw()
   samples.push(+(performance.now()-start).toFixed(2))
  }
  const image=ab?null:gl.canvas.toDataURL('image/jpeg',.94).split(',')[1]
  const err=gl.getError();if(err||frame.width!==1280||frame.height!==720)throw Error([name,err,frame.width,frame.height,gl.isContextLost()].join(' '))
  return {gpu,samples,image,shadow:shadow.width,mirror:mirror.width,ao:s.aoSamples,blur:s.blurSamples,bloom:s.bloomIntensity,eye:camera.position.toArray()}
 }
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--enable-unsafe-swiftshader']})
 try{
  if(process.env.BEFORE)await run(b,'before',process.env.BEFORE)
  if(!process.env.ONLY_BEFORE)await run(b,'after','.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
