import {serviceArt} from './workshop.js'
import {serviceSound,sceneLips} from './sound.js'
import {Roadside} from './src/cartoon/Roadside.js'
const jokes=["Co ty, na felgach wracasz? Dawaj, mam jedną po szwagrze!","Powietrze było za darmo, a ty je całe wypuściłeś!","Dokręcone! Teraz spróbuj chociaż dwa zakręty na tej samej gumie!","Zapasówka jak nowa! Jeszcze wczoraj była na taczce!","Ty, czajnik ci się zagotował! Herbatę z cukrem czy bez?","Maskę znalazłem u wójta na dachu! Oddał za dwa kebaby!"]
const by=id=>document.getElementById(id)
let last=-1
// Rules, times, words and sound of the stop. The pictures are in Roadside.js.
export function service(draw,finish){
 const dialog=by('pitStop'),canvas=by('pitArt'),g=canvas.getContext('2d'),button=by('pitButton'),label=by('pitTitle')
 const show=new Roadside(serviceArt.logo)
 let mode='',engine,side,age,line,view,played=false
 dialog.oncancel=e=>e.preventDefault()
 // scene: the part to repair, chosen by the driver after a breakdown.
 function start(c,car,model,scene){
  engine=scene==='engine';side=engine?'':scene.toUpperCase()
  age=5;mode='burst';button.hidden=true;played=false
  view={engine,front:/PRZÓD/.test(side),dir:engine||side.startsWith('PRAWY')?1:-1,where:by('sudety').getAttribute('aria-pressed')==='true'?'road':'track'}
  show.begin(model,c.setup.paint,by('pilot').value,Math.ceil(Math.random()*99))
  label.textContent=engine?'CHŁODNICA • SILNIK':side
  dialog.style.background='#080c1e';dialog.showModal();serviceSound(engine?5:0)
 }
 button.onclick=()=>{
  if(mode==='offer'){
   mode='repair';age=0;button.hidden=true
   const choices=(engine?[4,5]:[0,1,2,3]).filter(i=>i!==last)
   last=line=choices[Math.floor(Math.random()*choices.length)]
   label.textContent=engine?'U ZIOMKA • CHŁODNICA I MASKA':'U ZIOMKA • '+side
  }else if(mode==='ready'){
   mode='';dialog.close();show.release();finish()
  }
 }
 function frame(dt){
  if(!mode||document.hidden)return
  age+=dt
  if(mode==='burst'&&age>=10){
   mode='offer';button.hidden=false;button.textContent=engine?'Do garażu Ziomka • napraw silnik':'Zmiana koła, ziomeczku!'
  }
  if(mode==='repair'&&age>=.8&&!played){played=true;serviceSound(10+5*line)}
  if(mode==='repair'&&age>=6.8){mode='ready';button.hidden=false;button.textContent='Wracam na tor  ❯'}
  show.fit(canvas);show.step(Math.min(dt,.1))
  if(mode==='repair'||mode==='ready'){
   show.repair(g,age,{...view,talk:age>.8&&age<5.7,lips:sceneLips()})
   if(age>.8&&age<6.2)show.say(g,'ZIOMEK',jokes[line],age-.8)
  }else{
   show.broken(g,age-5,view)
   if(mode==='burst')show.countdown(g,Math.ceil(10-age))
  }
 }
 return {start,frame,get active(){return !!mode},get sliding(){return mode==='burst'&&!engine&&age<1.35}}
}
