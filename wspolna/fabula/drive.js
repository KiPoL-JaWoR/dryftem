import {Ring} from '../src/cartoon/Ring.js'
export function drive({g,ui,btn,free,id,rondo,fx,say,play,finish,talk}){
 const tau=2*Math.PI,ring=new Ring(id,rondo)
 const held=new Map(),keys=new Set()
 let a=0,spin=0,r=207,time=65,lap=0,combo=0,rpm=.22,elapsed=0,stall=false,empty=0,hits=0,glass=false,done=false,next=1,call=Math.floor(Math.random()*7),ended=0
 const cones=Array.from({length:12},(_,i)=>({a:i*tau/12,r:i%2?272:145,hit:false}))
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
    for(const c of cones)if(!c.hit&&Math.hypot(x-c.r*Math.cos(c.a),y-c.r*Math.sin(c.a))<33){hits++;c.hit=true;fx(180,.18,'square')}
    if(!glass&&Math.hypot(x+288,y)<54){glass=true;fx(2800,.36,'sawtooth')}
   }
   if(elapsed>=next){say([79,80,81,82,83,84,85][call++%7]);next=elapsed+5.9}
   if(!free&&(lap===3||time<=0)){done=true;ended=1.35}
  }else if((ended-=dt)<=0){finish(lap>=3,points(),lap);return}
  state.textContent=(free?'∞':Math.max(0,Math.ceil(time))+' s')+'  ·  '+(empty>3?'GAZ!':Math.round(rpm*100)+'%')+'  ·  '+(glass?'SZYBA!':hits?'SŁUPKI '+hits:'CZYSTO')
  ring.draw(g,dt,{a,spin,r,rpm,gas,turn,brake,lap,combo,empty,stall,hits,glass,done,free,cones,...talk()})
 }
 return {step,destroy(){ring.release();window.removeEventListener('keydown',key,true);window.removeEventListener('keyup',key,true);window.removeEventListener('blur',release)}}
}
