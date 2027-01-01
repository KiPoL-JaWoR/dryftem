import {serviceArt} from './workshop.js'
import {towVoice,sceneLips} from './sound.js'
import {Roadside} from './src/cartoon/Roadside.js'
const lines=['Ty miałeś jechać bokiem, a nie skracać beemkę!','Geometria? Tu już trzeba geodetę!','No pięknie! Teraz to jest kompakt!','Dobrze, żeś chociaż choinkę zapachową ocalił!','Ja ci to wczoraj spawałem! Pamiętasz?','Japczan, załatwiaj kredyt! Będzie odbudowa!']
// Times, words and sound of the tow truck. The pictures are in Roadside.js.
export function tow(done){
 const by=id=>document.getElementById(id)
 const modal=by('tow'),canvas=modal.querySelector('canvas'),g=canvas.getContext('2d'),button=modal.querySelector('button')
 const playback=by('towReplay'),open=by('rpOpen'),show=new Roadside(serviceArt.logo)
 playback.onclick=()=>open.click()
 let last=-1,age,spoken,where
 modal.oncancel=e=>e.preventDefault()
 button.onclick=()=>{modal.close();show.release();done()}
 function start(model,s){
  last=(last+1+Math.floor(Math.random()*5))%6
  age=0;spoken=false;playback.hidden=button.hidden=true
  where=by('sudety').getAttribute('aria-pressed')==='true'?'road':'track'
  show.begin(model,s.paint,by('pilot').value,last+3)
  modal.showModal();towVoice(-1);frame(0)
 }
 function frame(dt){
  if(document.hidden)return
  age+=dt
  if(age>2.75&&!spoken){towVoice(last);spoken=true}
  show.fit(canvas);show.step(Math.min(dt,.1))
  show.tow(g,age,{where,talk:age>2.75&&age<6.9,lips:sceneLips()})
  if(age>2.9&&age<7.3)show.say(g,'ZIOMEK',lines[last],age-2.9,60)
  if(age>=10.8){button.hidden=false;playback.hidden=open.hidden}
 }
 return {get active(){return modal.open},frame,start}
}
