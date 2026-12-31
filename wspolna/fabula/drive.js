import {tools,actor} from './art.js'
export function drive({g,ui,btn,free,id,rondo,fx,say,play,finish}){
 const {box,oval,line,word,glow,grad}=tools(g)
 const tau=2*Math.PI,gold='#ffc35a',ink='#071125',white='#eaf3ff'
 const held=new Map(),keys=new Set()
 let a=0,spin=0,r=207,time=65,lap=0,combo=0,rpm=.22,elapsed=0,stall=false,empty=0,hits=0,glass=false,done=false,next=1,call=Math.floor(Math.random()*7),ended=0
 const trail=[],cones=Array.from({length:12},(_,i)=>({a:i*tau/12,r:i%2?272:145,hit:false}))
 const row=document.createElement('div');row.className='pedals';ui.append(row)
 const state=document.createElement('span')
 const mapping={ArrowLeft:'L',KeyA:'L',ArrowRight:'R',KeyD:'R',KeyW:'G',ArrowUp:'G',ArrowDown:'B',KeyS:'B',Space:'B'}
 function key(e){if(mapping[e.code]){e.preventDefault();if(e.type==='keydown')keys.add(e.code);else keys.delete(e.code)}}
 function release(){held.clear();keys.clear()}
 window.addEventListener('keydown',key,true);window.addEventListener('keyup',key,true);window.addEventListener('blur',release)
 const buttons={}
 for(const [code,label] of [['L','◀'],['R','▶'],['B','HAM.'],['G','GAZ']]){
  if(code==='B')row.append(state)
  const b=buttons[code]=btn(label,()=>{},'',row)
  b.setAttribute('aria-label',({L:'Lewo',R:'Prawo',G:'Gaz',B:'Hamulec'})[code])
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);held.set(e.pointerId,code)}
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>held.delete(e.pointerId)
  b.oncontextmenu=e=>e.preventDefault()
 }
 if(free){const quit=btn('Zakończ',()=>finish(true,0,lap),'',ui);quit.style='pointer-events:auto;position:absolute;top:17%;right:5%'}
 let motor
 play('engine',0,undefined,.24,true).then(s=>motor=s)
 const points=()=>100+[0,500,1500,3500][Math.min(3,lap)]+(!stall?250:0)+(!hits?500:0)+(!glass?1000:0)
 function step(dt){
  const down=k=>[...held.values()].includes(k)||[...keys].some(c=>mapping[c]===k)
  for(const k in buttons)buttons[k].classList.toggle('on',down(k))
  const gas=down('G'),turn=Number(down('R'))-Number(down('L')),brake=down('B')
  if(!done){
   elapsed+=dt;time-=dt
   rpm=Math.max(0,Math.min(1,rpm+dt*(brake?-1.5:gas?.66:-.45)))
   empty=rpm<.04?empty+dt:0
   if(empty>3)stall=true
   if(motor)motor.playbackRate.value=.68+rpm*.64
   spin+=(turn*rpm*1.03-spin)*Math.min(1,dt*3.4)
   const change=spin*dt
   a+=change
   combo+=change
   if(Math.abs(combo)>=tau){lap++;combo-=Math.sign(combo)*tau;fx(1040,.2)}
   r+=dt*((gas&&rpm>.85?12:-22)+(!turn?15:0)+Math.sin(a*2)*4)
   r=Math.max(161,Math.min(309,r))
   const x=r*Math.cos(a),y=r*Math.sin(a)
   if(Math.abs(spin)>.25){
    trail.push([x,y,a,spin]);if(trail.length>210)trail.shift()
    for(const c of cones)if(!c.hit&&Math.hypot(x-c.r*Math.cos(c.a),y-c.r*Math.sin(c.a))<33){hits++;c.hit=true;fx(180,.18,'square')}
    if(!glass&&Math.hypot(x+288,y)<54){glass=true;fx(2800,.36,'sawtooth')}
   }
   if(elapsed>=next){say([79,80,81,82,83,84,85][call++%7]);next=elapsed+5.9}
   if(!free&&(lap===3||time<=0)){done=true;ended=1.35}
  }else if((ended-=dt)<=0){finish(lap>=3,points(),lap);return}
  state.textContent=(free?'∞':Math.max(0,Math.ceil(time))+' s')+'  ·  '+(empty>3?'GAZ!':Math.round(rpm*100)+'%')+'  ·  '+(glass?'SZYBA!':hits?'SŁUPKI '+hits:'CZYSTO')
  box(0,0,1440,810,grad(0,810,'#3b5064','#182037'))
  for(let i=0;i<1100;i++)box(i*317%1440,i*i*173%810,3,2,'#ffffff11')
  for(let x=0;x<1440;x+=88){box(x,90,84,16,x%176?'#b62f41':white);box(x,740,84,16,x%176?white:'#b62f41')}
  if(rondo)for(let y of [113,380,647])for(let x of [342,1080]){box(x-30,y,105,66,'#193d43');oval(x+20,y+28,44,37,'#41705a')}
  actor(g,elapsed,'Z',200,578,1.52,1);actor(g,elapsed,'S',1230,577,1.5,-1)
  word(213,215,id===10?'GMINOWÓZ':id===9?'POLICJA':'E36 COMPACT',39,white)
  word(213,262,id===10?'WÓJT 01':id===9?'PLAC ZAMKNIĘTY':'ZIOMEK E36',28,gold)
  word(1220,214,rondo?'RONDO WÓJTA':'ASPAL',39,gold)
  word(1220,258,'KIEROWCA   /   WÓJT',25,white)
  g.save();g.translate(720,413)
  oval(0,0,145,145,'#bfc9bf');oval(0,0,136,136,rondo?'#29604d':ink)
  g.lineWidth=9;g.strokeStyle=gold;g.beginPath();g.arc(0,0,123,-Math.PI/2,Math.abs(combo)-Math.PI/2);g.stroke()
  word(0,-15,done&&lap===3?'BRAWO!':'BĄCZKI',31,white);word(0,49,lap+(free?'':' / 3'),54,gold)
  for(const [x,y,b,s] of trail){g.save();g.translate(x,y);g.rotate(b+Math.sign(s)*.47);box(-16,-28,6,14,'#03081b55');box(10,-28,6,14,'#03081b55');g.restore()}
  for(const c of cones){
   g.save();g.rotate(c.a);box(c.r-11,-11,22,22,ink);oval(c.r,0,10,10,c.hit?'#856351':'#ff793b');oval(c.r,0,5,5,white);g.restore()
  }
  if(!glass){box(-308,-40,35,80,white);for(let y of [-36,2])box(-304,y,27,34,'#66cadd')}
  for(let i=1;i<=Math.min(trail.length,34);i++){
   const [x,y]=trail[trail.length-i];oval(x+Math.sin(i*17)*12,y,9+i,10+i,'rgba(215,232,245,'+(.32-i*.009)+')')
  }
  g.rotate(a);g.translate(r,0);g.rotate((spin<0?Math.PI:0)+(spin<0?-.44:.44))
  for(let x of [-23,23])for(let y of [-29,29])box(x-4,y-10,8,20,ink)
  box(-24,-49,48,98,ink);box(-21,-47,42,92,id===10?'#f7be45':id===9?'#e1eaf2':'#242f41')
  box(-20,-32,40,52,'#7c97ae');box(-18,-24,36,29,id===9?'#3250a0':'#111a29')
  if(id===9)box(-15,-13,30,7,elapsed%.6>.3?'red':'cyan')
  for(let x of [-17,8]){box(x,-46,10,5,'#ff453d');box(x,41,10,5,'#fff2bb');glow(x+5,70,26,51,'#ffe89866')}
  g.restore()
 }
 return {step,destroy(){window.removeEventListener('keydown',key,true);window.removeEventListener('keyup',key,true);window.removeEventListener('blur',release)}}
}
