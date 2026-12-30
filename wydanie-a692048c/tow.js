import {serviceArt} from './workshop.js'
import {towVoice} from './sound.js'
const lines=['Ty miałeś jechać bokiem, a nie skracać beemkę!','Geometria? Tu już trzeba geodetę!','No pięknie! Teraz to jest kompakt!','Dobrze, żeś chociaż choinkę zapachową ocalił!','Ja ci to wczoraj spawałem! Pamiętasz?','Japczan, załatwiaj kredyt! Będzie odbudowa!']
const clip=t=>Math.min(1,Math.max(0,t)),ease=t=>clip(t)**2*(3-2*clip(t))
export function tow(done){
 const modal=document.getElementById('tow'),g=modal.querySelector('canvas').getContext('2d'),button=modal.querySelector('button')
 const playback=document.getElementById("towReplay"),open=document.getElementById("rpOpen")
 playback.onclick=()=>open.click()
 const {box,oval,line,word,glow,grad}=serviceArt.tools(g)
 let last=-1,age,spoken,paint,name
 modal.oncancel=e=>e.preventDefault()
 button.onclick=()=>{modal.close();done()}
 function start(model,s){
  last=(last+1+Math.floor(Math.random()*5))%6
  age=0;spoken=false;playback.hidden=button.hidden=true
  paint=s.paint||'#'+model.paintConfig.color.toString(16).padStart(6,'0')
  name=model.name
  modal.showModal();towVoice(-1);frame(0)
 }
 function tyre(x,y,r){
  oval(x,y,r,r,'#101523');oval(x,y,r*.61,r*.61,'#a6b1be');oval(x,y,r*.32,r*.32,'#364159')
 }
 function frame(dt){
  if(document.hidden)return
  age+=dt
  const t=age,arrive=1-ease((t-.35)/2),walk=ease((t-2.2)/1.4)-ease((t-7)/1.6),load=ease((t-6.2)/3.2),away=ease((t-9.6)/1.7)
  if(t>2.75&&!spoken){towVoice(last);spoken=true}
  box(0,0,1440,810,grad(0,510,'#101629','#dd7351'))
  for(let i=0;i<18;i++){box(i*84,300+Math.sin(i*9)*60,89,320,'#162336');box(i*84+5,400,63,14,'#dc9d60')}
  box(0,533,1440,277,'#303a47')
  for(let i=0;i<12;i++)box(i*133,708,75,8,'#dcd3b3')
  word(720,100,'AUTO UNIERUCHOMIONE',65,'#ffb945')
  word(720,156,'#DRYFTEM   /   '+name+'   /   POMOC DROGOWA',29,'#fff')
  const x=600+900*arrive+1500*away
  g.save();g.translate(x,0)
  box(514,397,205,212,'#ffa72f');box(703,478,61,142,'#f08918')
  box(538,418,157,86,'#172a43');box(552,510,70,6,'#332a25')
  box(565,364,81,31,'#ffae22')
  glow(607,375,225,129,'rgba(255,154,24,'+(.6+.4*Math.sin(16*t))+')')
  box(0,552,528,45,'#0e162a');box(0,551,524,7,'#ffb140')
  word(257,585,'CLASSIC CUSTOMS GARAGE',27,'#fff')
  tyre(115,618,55);tyre(647,618,55)
  g.restore()
  if(t>2&&t<9.5){
   line(x-278,668,x,554,'#111828',17)
   line(x-278,659,x,545,'#9dacba',4)
  }
  const carX=37+605*load+1500*away
  if(t>4&&t<9.4)line(carX+453,613-115*load,x+498,533,'#ccd5df',4)
  g.save();g.translate(carX+221,671-122*load);g.rotate(-.16*Math.sin(load*Math.PI))
  box(-226,-110,441,75,paint);box(-122,-178,219,83,paint);box(-105,-166,81,59,'#36516b');box(-13,-166,99,59,'#36516b')
  box(141,-122,43,35,paint);box(187,-92,35,21,'#0b111c')
  word(-20,-57,'#DRYFTEM',33,'#fff')
  tyre(-143,-42,43);tyre(142,-42,43)
  g.restore()
  if(walk>0){
   g.save();g.translate(1180-562*walk,692);g.scale(.87,.87);serviceArt.mechanic(g,t,walk<1,t>2.75&&t<7.5);g.restore()
  }
  if(t>2.7&&t<7.65){box(75,193,1290,92,'#091625');word(720,255,lines[last],40,'#ffdf9a')}
  if(t>=10.8){button.hidden=false;playback.hidden=open.hidden}
 }
 return {get active(){return modal.open},frame,start}
}
