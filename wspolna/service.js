import {serviceArt} from './workshop.js'
import {serviceSound} from './sound.js'
const jokes=["Co ty, na felgach wracasz? Dawaj, mam jedną po szwagrze!","Powietrze było za darmo, a ty je całe wypuściłeś!","Dokręcone! Teraz spróbuj chociaż dwa zakręty na tej samej gumie!","Zapasówka jak nowa! Jeszcze wczoraj była na taczce!","Ty, czajnik ci się zagotował! Herbatę z cukrem czy bez?","Maskę znalazłem u wójta na dachu! Oddał za dwa kebaby!"]
const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
const by=id=>document.getElementById(id)
let last=-1
function caption(g,text,x,y,size,color='#fff',max=1360){
 g.textAlign='center';g.font='italic 1000 '+size+'px Arial';g.lineJoin='round'
 g.strokeStyle='#0a1021';g.lineWidth=size*.14;g.strokeText(text,x,y,max);g.fillStyle=color;g.fillText(text,x,y,max)
}
function wheel(g,x,y,theta,flat=false){
 g.save();g.translate(x,y)
 if(flat){g.translate(0,17);g.scale(1,.73)}
 g.rotate(theta)
 for(const [r,c] of [[68,'#050919'],[60,'#232a36'],[52,'#101524'],[47,'#bdcfde'],[40,'#293249'],[14,'#eaf6ff']]){
  g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,7);g.fill()
 }
 for(let i=0;i<8;i++){g.rotate(Math.PI/4);g.fillStyle='#9fb0c1';g.fillRect(-5,-43,10,31);g.fillStyle='#0d1426';g.fillRect(-2,-12,4,4)}
 g.restore()
}
function sedan(g,t,engine,repair,paint,id){
 const lift=repair&&!engine?ease((t-1.6)/1.2)-ease((t-5.8)/.85):0
 const short=[0,4,5].includes(id),estate=id===3
 const u=repair?0:Math.min(1,t/1.5)
 const hood=engine&&(!repair||t<5.7)
 const {box,oval,line,grad}=serviceArt.tools(g)
 oval(760,665,490,30,'#020818bb')
 if(repair&&!engine&&t>1.3){
  box(555,653,143,17,'#172339')
  for(let d of [-1,1])line(623+d*50,650,623-d*22,615-43*lift,'#ffa632',13)
  line(560,645,435,612+22*Math.sin(t*16),'#f85c36',10)
 }
 g.save();g.translate(0,-lift*49)
 g.translate(1050,600);g.rotate(lift*.032);g.translate(-1050,-600)
 function shape(points,color,w=6){
  g.beginPath();points.forEach(([x,y])=>g.lineTo(x,y));g.closePath();g.fillStyle=color;g.fill();g.strokeStyle='#080e20';g.lineWidth=w;g.stroke()
 }
 const rear=short?354:300
 shape([[rear,603],[rear,487],[short||estate?407:453,471],[short||estate?460:592,371],[844,370],[982,461],[1170,490],[1200,592],[1172,616],[rear+10,616]],paint)
 shape([[short||estate?441:499,466],[short||estate?481:601,389],[830,389],[935,462]],grad(390,76,'#749dbb','#112338'))
 line(680,387,668,468,'#101625',19)
 line(826,403,862,449,'#bbdeed66',9)
 box(rear+10,490,1145-rear,5,'#fff6')
 box(rear,540,1190-rear,12,'#0a1422');box(608,583,322,10,'#0007')
 box(712,501,44,9,'#080c18');box(rear,502,60,28,'#ff4245');box(1120,505,62,24,'#fff6cb')
 g.save();g.translate(770,565);if(g.getTransform().a<0)g.scale(-1,1);caption(g,'#DRYFTEM',0,0,43);g.restore()
 if(hood){
  box(974,465,194,41,'#111828');box(997,451,94,34,'#798391')
  for(let i=0;i<6;i++)box(1000+i*14,455,8,28,'#354159')
 }
 for(const x of [506,1036]){oval(x,599,78,78,'#0a0d19');oval(x,599,29,29,'#99a1aa')}
 wheel(g,1036,599,repair?0:u*5)
 if(engine||!repair||t<3.15||t>=5.35)wheel(g,506,599,0,!engine&&(!repair||t<3.15))
 if(!engine&&repair&&t>=3.15&&t<5.35){
  const k=ease((t-3.15)/.95),q=ease((t-4.2)/1.15)
  wheel(g,506+770*k,599+123*ease(k*2.7),8*k,true)
  wheel(g,1280-774*q,722-123*ease((q-.7)/.3),-8*q)
 }
 if(engine){
  if(repair&&hood){
   const h=ease((t-4.2)/1.5)
   g.translate(975,463);g.rotate(-1.07*(1-h)+.14);box(0,-9,209,18,paint);box(0,-10,209,4,'#fff8')
  }else if(!repair){
   const v=Math.min(1,t/2.1)
   g.save();g.translate(1060-950*v,471-1520*v+1650*v*v);g.rotate(-v*10+.14)
   const h=12+45*Math.sin(v*Math.PI);box(-115,-h,230,h*2,'#0b1020');box(-110,5-h,220,h*2-10,paint);box(-110,5-h,220,5,'#fff9');box(-90,12-h,5,h,'#677084');box(80,12-h,5,h,'#677084');g.restore()
   const jet=clamp(1.7-t*.31)
   for(let i=0;i<210;i++){
    const a=(t+i*.314159)%1.21,x=1100+Math.sin(i*17)*180*a,y=464-(1480+i%21*22)*jet*a+1770*a*a
    if(a>t||y>487)continue
    line(x,y,x+Math.sin(i)*6,y+24*(1-a),i%3?'#8edfffce':'#f3ffff',4+i%9)
   }
   for(let i=0;i<34;i++){const a=(t*.55+i*.242)%1;oval(1060+Math.sin(i)*122*a,460-340*a,19+64*a,14+62*a,'rgba(230,250,255,'+(.22*(1-a)*jet)+')')}
  }
 }else if(!repair){
  for(let i=0;i<27;i++){
   const a=t/(.7+i%5*.18)
   if(a<1)box(505-340*a+Math.sin(i)*134*a,602-370*a*(1+Math.cos(i))+790*a*a,9+i%13,9,'#161b29')
  }
 }
 g.restore()
 if(repair){
  const walk=ease(t/1.45),work=ease((t-1.5)/.5)-ease((t-5.9)/.55)
  const x=engine?1510-314*walk:-100+486*walk
  g.save();g.translate(x,680-(1-walk)*Math.abs(Math.sin(t*15))*22);g.scale(engine?-1:1,1-.19*work)
  g.rotate(work*(.2+.034*Math.sin(t*14)))
  serviceArt.mechanic(g,t,walk<1,t>.8&&t<5.7)
  if(!engine&&t<1.6){box(34,-77,104,17,'#ec5331');line(52,-80,66,-130,'#ffa732',9)}
  if(!engine&&t>=1.6&&t<3.15){line(66,-145,118,-90,'#ffa732',10);box(105,-98,38,12,'#ef4e2f')}
  if(!engine&&((t>2.7&&t<3.2)||(t>5.3&&t<5.9)))caption(g,'TRRR!',0,-321,48,'#ffb937')
  g.restore()
 }
}
export function service(draw,finish){
 const dialog=by('pitStop'),canvas=by('pitArt'),g=canvas.getContext('2d'),button=by('pitButton'),label=by('pitTitle')
 let mode='',engine,side,id,paint,age,line,back,played=false
 dialog.oncancel=e=>e.preventDefault()
 // scene: the part to repair, chosen by the driver after a breakdown.
 function start(c,car,model,scene){
  engine=scene==='engine';side=engine?'':scene.toUpperCase()
  id=car;paint=c.setup.paint||'#'+model.paint.toString(16).padStart(6,'0')
  age=5;mode='burst';button.hidden=true;played=false
  label.textContent=engine?'CHŁODNICA • SILNIK':side
  dialog.style.background="transparent";g.clearRect(0,0,1440,810);dialog.showModal();serviceSound(engine?5:0)
 }
 button.onclick=()=>{
  if(mode==='offer'){
   mode='repair';age=0;button.hidden=true
   const choices=(engine?[4,5]:[0,1,2,3]).filter(i=>i!==last)
   last=line=choices[Math.floor(Math.random()*choices.length)]
   back??=serviceArt.background(draw)
   label.textContent=engine?'U ZIOMKA • CHŁODNICA I MASKA':'U ZIOMKA • '+side
  }else if(mode==='ready'){
   mode='';dialog.close();finish()
  }
 }
 function frame(dt){
  if(!mode||document.hidden)return
  age+=dt
  const repair=mode==='repair'||mode==='ready'
  if(mode==='burst'&&age>=10){
   mode='offer';button.hidden=false;button.textContent=engine?'Do garażu Ziomka • napraw silnik':'Zmiana koła, ziomeczku!'
  }
  if(mode==='repair'&&age>=.8&&!played){played=true;serviceSound(10+5*line)}
  if(mode==='repair'&&age>=6.8){mode='ready';button.hidden=false;button.textContent='Wracam na tor  ❯'}
  dialog.style.background=repair||age>1.3||engine?'#080c1e':'transparent'
  const {box,grad,line:stroke}=serviceArt.tools(g)
  g.clearRect(0,0,1440,810)
  g.save()
  if(repair)g.drawImage(back,0,0)
  else{
   g.globalAlpha=engine?1:ease((age-.65)/.55)
   box(0,0,1440,810,grad(0,810,'#142d4b','#ff9563'))
   for(let i=0;i<21;i++)box(i*77,260+Math.sin(i*92)*48,78,210,'#192a42')
   box(0,415,1440,395,'#323a4f')
   for(let i=0;i<24;i++)box(i*60,363,60,52,i%2?'#f9eee2':'#cd393d')
   for(let i=0;i<7;i++)box(i*260-100,717,150,13,'#fff9')
   caption(g,'ASPAL   ///   #DRYFTEM',720,326,48)
  }
  g.save()
  if(!engine&&side.startsWith('PRAWY')){g.translate(1440,0);g.scale(-1,1)}
  sedan(g,age,engine,repair,paint,id)
  g.restore();g.restore()
  if(repair){
   if(age>.8){
    box(75,191,1290,94,'#081225ee')
    caption(g,jokes[line],720,254,45,'#ffe9a7',1240)
   }
   if(mode==='ready')caption(g,engine?'ZNOWU CHŁODNY!':'NOWA GUMA!',720,390,61,'#94ffca')
  }else{
   const k=ease((age-1.3)/8.7)
   box(0,0,1440,810,'rgba(8,12,30,'+k*.91+')')
   if(age>1.1){
    const y=180+k*238
    g.save();g.translate(720,y);g.rotate(-.07);g.scale(.23+.77*k,.23+.77*k)
    for(let i=0;i<16;i++){const a=i*Math.PI/8;stroke(Math.cos(a)*530,Math.sin(a)*270,Math.cos(a)*850,Math.sin(a)*510,'#ffc03564',13)}
    caption(g,engine?'HERBATA':'GUMA',0,-6,248,'#ffcb41')
    caption(g,engine?'GOTOWA!':'WYMIĘKŁA!',0,196,211,'#fff')
    g.restore()
   }
   if(mode==='burst')caption(g,'SERWIS ZA '+Math.ceil(10-age)+' s',720,774,36)
  }
 }
 return {start,frame,get active(){return !!mode},get sliding(){return mode==='burst'&&!engine&&age<1.35}}
}
