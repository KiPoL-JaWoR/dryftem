// Run from the game root with Node and Playwright. Intercepted requests serve local files.
const {chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--enable-unsafe-swiftshader']})
 try {
 for(const [name,width,height,dpr,profile,route] of [['desktop',1280,720,1,1,'original'],['phone',390,844,2,0,'original'],['mountain',1280,720,1,1,'sudety'],['low',1280,720,1,0,'original'],['ultra',1280,720,1,2,'original']]){
 const errors=[],mobile=name==='phone'
 const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:dpr})
 page.setDefaultTimeout(90000)
 page.on('pageerror',e=>errors.push(String(e)))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
 await page.route('http://127.0.0.1:8144/**',r=>{const p=new URL(r.request().url()).pathname.slice(1)||'index.html';if(!require('fs').existsSync(p))throw Error(p);return r.fulfill({path:p})})
 await page.route('**/game.js*',async r=>{
  const src=require('fs').readFileSync('game.js','utf8')
  await r.fulfill({contentType:'text/javascript',body:src+'\nwindow.stats=()=>({renderer,mode,profile:graphics.state.profile,v,route,W:renderer.domElement.width,H:renderer.domElement.height,fx:Array.from(fx),z,carState});renderer.info.autoReset=false;'})
 })
 await page.goto('http://127.0.0.1:8144/')
 await page.click('#junior')
 await page.click('#optionsBtn');await page.locator('#profiles button').nth([0,2,3][profile]).click();await page.uncheck('#introOn');await page.keyboard.press('Escape')
 await page.click('#go');await page.click('#'+route)
 if(route==='original')await page.check('#lotStart')
 await page.click('#launch')
 await page.waitForFunction(()=>window.stats().mode===1)
 await page.keyboard.down('w');if(route==='original')await page.keyboard.down('d')
 const data=await page.evaluate(async()=>{
  const {renderer:r,profile,route,W,H}=stats(),gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
  const raf=()=>new Promise(resolve=>requestAnimationFrame(resolve))
  for(let i=0;i<5;i++)await raf()
  const rows=[]
  let last=performance.now();r.info.reset()
  for(let i=0;i<24;i++){
   await raf();const now=performance.now()
   rows.push([now-last,r.info.render.calls,r.info.render.triangles]);last=now;r.info.reset()
  }
  return {profile,route,W,H,gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',rows,memory:r.info.memory,programs:r.info.programs.length,speed:stats().v}
 })
 await page.screenshot({path:'after-'+name+'.jpg',quality:85,scale:'css'})
 console.log(JSON.stringify({name,width,height,dpr,...data,errors}))
 await page.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
