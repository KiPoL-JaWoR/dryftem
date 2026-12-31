const [cars,logo,exhaust]=['../beta/parked.webp','../beta/ccg.png','../beta/exhaust.webp'].map(url=>{let img=new Image();img.src=url;return img})
const ready=i=>i.complete&&i.naturalWidth
const VISIT=1,scene=1,entrance=0,audio={currentTime:5}
let chapter=0,who='',partner='Z',back,parked=false
const ink='#070f21'
function tools(g){
 const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const oval=(x,y,w,h,c)=>{g.beginPath();g.ellipse(x,y,w,h,0,0,7);g.fillStyle=c;g.fill()}
 const glow=(x,y,w,h,c)=>{
  g.save();g.translate(x,y);g.scale(w,h);g.globalCompositeOperation='lighter'
  let a=g.createRadialGradient(0,0,0,0,0,1);a.addColorStop(0,c);a.addColorStop(1,'#0000')
  box(-1,-1,2,2,a);g.restore()
 }
 const word=(x,y,s,size,c)=>{g.textAlign='center';g.fillStyle=c;g.font='italic bold '+size+'px Arial';g.fillText(s,x,y)}
 const line=(x,y,u,v,c,w)=>{g.beginPath();g.strokeStyle=c;g.lineWidth=w;g.moveTo(x,y);g.lineTo(u,v);g.stroke()}
 const grad=(y,h,a,b)=>{let f=g.createLinearGradient(0,y,0,y+h);f.addColorStop(0,a);f.addColorStop(1,b);return f}
 return {box,oval,glow,word,line,grad}
}
function background(draw){
 const c=document.createElement('canvas');c.width=1440;c.height=810
 const g=c.getContext('2d'),{box,oval,glow,word,line,grad}=tools(g)
 let seed=7
 function random(){seed=seed*16807%2147483647;return seed/2147483647}
 box(0,0,1440,390,grad(0,360,'#091535','#be5971'))
 for(let i=0;i<200;i++)box(random()*1440,random()*280,2,2,'#fffa')
 glow(1280,119,150,150,'#ffb69244');oval(1280,119,39,39,'#ffe9bd')
 for(let i=0;i<46;i++){
  let x=i*33,y=245+random()*77
  box(x,y,34,150,ink)
  for(let j=0;j<5;j++)box(x+6,y+10+j*14,17,5,random()>.6?'#f388494f':'#152742')
 }
 for(let x of [70,1340]){
  box(x,150,9,250,ink);box(x-30,168,70,6,ink)
  g.beginPath();g.moveTo(x-550,125);g.quadraticCurveTo(x-200,275,x,160);g.quadraticCurveTo(x+200,250,x+565,145);g.lineWidth=3;g.strokeStyle=ink;g.stroke()
 }
 box(0,375,1440,435,grad(375,415,'#38405c','#080d1b'))
 for(let i=0;i<2700;i++)box(random()*1440,375+random()*435,random()*23,random()*3,random()>.4?'#0002':'#ede7ff0c')
 for(let i=-5;i<=5;i++)line(720+i*130,375,720+i*297,820,'#07122970',2)
 for(let y of [435,550,750])box(0,y,1440,2,'#0005')
 box(138,114,1062,280,'#263448')
 for(let x=138;x<1200;x+=10)box(x,114,3,278,'#162035')
 box(1200,114,24,280,ink);box(120,103,1114,22,ink);box(121,103,1110,4,'#7484a1')
 box(138,345,1060,49,'#112038')
 for(let x of [180,512,844]){
  box(x-11,203,307,191,ink)
  box(x,215,285,175,grad(215,175,'#25344a','#121b30'))
  for(let i=0;i<13;i++)box(x,215+i*13,285,2,ink)
  for(let j=0;j<5;j++)box(x+8+j*55,263,48,20,'#56627a')
  box(x+43,191,199,5,'#fffada');glow(x+142,198,168,72,'#feb46b66')
  glow(x+142,415,215,150,'#f77b4055')
 }
 box(519,220,271,173,grad(220,162,'#623644','#ffc275'))
 for(let x of [532,742]){box(x,220,22,170,'#282336');box(x+5,224,5,158,'#c66445')}
 for(let j=0;j<3;j++){
  box(564,266+34*j,160,6,ink)
  for(let i=0;i<10;i++)box(568+i*15,265+34*j,10,-7-random()*17,random()>.4?'#351f2a':'#ab4237')
 }
 box(565,335,150,55,'#8a2731');for(let i=0;i<4;i++)box(570,340+11*i,140,4,'#332130')
 for(let x of [142,450,808,1155])for(let i=0;i<4;i++){
  box(x,374-17*i,46,16,ink);box(x+4,374-17*i,38,3,'#33415b')
 }
 box(365,70,593,111,ink);box(370,75,583,101,'#182134');box(376,81,571,89,ink)
 glow(654,117,356,124,'#ff501b40')
 sign(g,383,82,551,87)
 word(322,315,'#DRYFTEM',33,'#f3f5ff');word(980,315,'ZUZMAT',32,'#b3c9e6')
 for(let [j,[id,x,y,angle,size]] of [[3,790,416,.78,69],[0,458,457,-.83,71],[2,190,539,2.1,77],['police',1216,495,1.04,81]].entries()){
  oval(x,y+3,size*2.35,size*.49,'#010817be')
  if(ready(cars)){park(g,j,x,y,size);continue}
  box(x-110,y-66,220,53,'#344360');box(x-75,y-103,118,37,'#689bb4')
  for(const a of [-69,69])oval(x+a,y-17,21,21,ink)
 }
 glow(211,552,144,76,'#ff411125');glow(685,585,450,138,'#ff884627')
 return c
}
function park(g,j,x,y,size){
 if(ready(cars))g.drawImage(cars,0,j*480,960,480,x-2.7*size,y-2.2*size,5.4*size,2.7*size)
}
function sign(g,x,y,w,h){
 g.save();g.translate(x,y)
 if(ready(logo)){
  g.save();g.beginPath();g.arc(h/2,h/2,h/2,0,Math.PI*2);g.clip();g.drawImage(logo,0,0,h,h);g.restore()
 }
 g.textAlign='center';g.fillStyle='white';g.font='italic 900 '+h*.45+'px Arial'
 g.fillText('Classic Customs Garage',(w+h)/2,h*.54,w-h-15)
 g.fillStyle='#ffbd60';g.font='bold '+h*.29+'px Arial';g.fillText('Custom made 🤘',(w+h)/2,h*.91)
 g.restore()
}
function group(g,t,x,y,k,shirt,cap,dir,service=null){
 const {box,oval,word,line}=tools(g)
 const speaking=service?service.talking:who===k,v=speaking?Math.sin(17*t):0
 g.save();g.translate(x,y);g.scale(dir,1)
 const walk=service?service.walk:k==='W'?Math.max(0,1-(audio.currentTime-entrance)/2.25):0
 const stride=walk?Math.sin(13*(service?t:audio.currentTime-entrance)):0
 oval(0,1,53,10,'#0008')
 for(let side of [-1,1]){
  const a=side*(16+9*stride)
  box(a-11,-83,23,77,'#0b1424');box(a-9,-72,13,57,'#233348')
  box(a-12,-15,31,15,ink);box(a-12,-4,32,4,'#bbc7ce')
 }
 g.translate(0,Math.sin(t*2+x)*1.6)
 if(k==='U')g.rotate(.052*Math.sin(2*t)+.024*Math.sin(3*t))
 box(-32,-152,64,78,ink);box(-29,-149,58,68,shirt);box(-29,-149,9,68,'#0004')
 box(-27,-89,54,4,'#0005');box(-25,-145,52,4,'#ffffff3b')
 if(k==='W'){
  box(-9,-148,18,52,'#d4e4f1');box(-3,-144,6,40,'#b83338')
  box(6,-122,21,11,'#e7e6df')
 }
 g.save();g.scale(dir,1);word(k==='W'?dir*16:-dir*2,k==='W'?-114:-123,({Z:'Ziomek',M:'Maciek',S:'Skrzatu',U:'Japczan',A:'Maniek',W:'WÓJT',P:'POLICJA'})[k],k==='W'?7:k==='U'?11:k==='S'?11:12,k==='W'?ink:'#ffffff');g.restore()
 const skin='#f8b17a'
 if(k==='U'){
  g.lineCap='round';line(-29,-136,-35,-98,ink,18);line(-28,-136,-34,-98,shirt,14)
  line(-34,-98,-10,-92+Math.sin(t)*1.3,skin,11)
 }else{box(-36,-137,14,54,ink);box(-34,-136,12,30,shirt);box(-33,-106,10,22,skin)}
 g.save();g.translate(0,Math.round(v*2));box(-21,-193,46,44,ink);box(-17,-187,39,36,skin);box(-21,-173,8,11,skin)
 box(-17,-186,10,20,'#bc6748');box(21,-171,5,7,skin)
 box(-18,-192,41,10,cap);box(-20,-185,15,13,cap)
 if(k==='P'){box(-9,-199,15,12,'#ffc156');box(-6,-197,9,7,'#efefff')}
 if(k==='W'){box(-10,-189,26,10,skin);box(-5,-178,30,7,'#313e52');box(-3,-177,11,4,'#afd5ef');box(13,-177,10,4,'#afd5ef')}
 if(k!=='M'&&k!=='W'){box(-22,-200,46,14,cap);box(-23,-190,57,6,cap)}
 if(k==='M'){box(-10,-189,29,8,skin);box(-8,-167,31,16,'#633f38')}
 if(k==='U'){box(-17,-201,38,12,cap);box(-22,-191,47,8,'#92f3b4');box(-13,-165,13,16,'#573727');box(-9,-156,31,9,'#573727')}
 if(k==='S'){box(-4,-178,31,10,ink);box(1,-176,7,3,'#c8ebff')}
 else{box(0,-178,7,3,ink);box(15,-178,7,3,ink);box(3,-173,4,4,ink);box(17,-173,4,4,ink)}
 box(6,-163,13,speaking?5+3*v:2,ink);g.restore()
 const lift=speaking||k==='W'?0:Math.min(1,Math.max(0,(Math.sin(t*1.12+k.charCodeAt(0))-.43)*2.65))
 const a=49-14*lift,b=-107-46*lift+(speaking?v*5:0)
 const elbowX=34+21*lift,elbowY=-101-22*lift
 g.lineCap='round';line(28,-134,elbowX,elbowY,ink,19);line(28,-134,elbowX,elbowY,shirt,14)
 line(elbowX,elbowY,a,b,skin,11)
 g.translate(a,b);g.rotate(-1.07*lift)
 if(service){
  box(-6,-42,12,59,'#bec9d0');box(-13,-49,26,13,'#c7dafe');box(-5,-52,10,9,ink);box(-8,-5,18,12,skin)
  g.restore();return
 }
 if(k==='P'){box(-6,-24,18,30,ink);box(-5,-25,14,12,'#e4d7a2');box(7,-37,3,14,ink)}
 else if(k==='W'){
  g.rotate(-.16)
  box(-14,-10,32,41,'#935a2a');box(-11,-7,26,34,'#fff2d6')
  box(-8,-2,20,3,'#33445a')
  for(let i=0;i<4;i++)box(-8,6+i*4,15,1,'#697492')
  box(-12,-3,14,7,skin)
 }else box(-9,-25,19,30,'#ffc040');if(k!=='W'&&k!=='P'){box(-9,-25,19,5,'#fff2ca');box(-7,-19,4,19,'#fff6');box(10,-16,6,16,'#ffdf95');box(-8,-3,19,6,skin)}
 g.restore()
}
const cast={P:[265,640,'P','#224fa0','#132344',1],
 A:[1050,627,'A','#ac5e11','#ffcc4c',-1],
 W:[360,650,'W','#213855','#bbbcc1',1],
 Z:[506,655,'Z','#333e59','#101626',1],
 S:[650,597,'S','#23756d','#ffac30',1],
 M:[918,654,'M','#9c3444','#4d2a27',-1],
 U:[786,600,'U','#593888','#1b2a34',-1]
}
function actor(g,t,k,x,y,scale,dir){
 const [,,name,shirt,cap]=cast[k]
 g.save();g.translate(x,y);g.scale(scale,scale);group(g,t,0,0,name,shirt,cap,dir);g.restore()
}
function cutaway(g,t,k){
 const {box,glow,word,line,grad,oval}=tools(g)
 const left=k==='Z'||k==='S',focus=left?430:1010,opposite=left?1060:380
 const dir=left?1:-1
 const listener=partner
 box(0,0,1440,810,grad(0,810,'#132336','#050c17'))
 for(let i=0;i<1440;i+=54)box(i,0,3,565,'#0004')
 box(0,540,1440,270,grad(540,265,'#394460','#080e1d'))
 for(let x of [60,1380]){box(x,30,28,525,'#da5434');box(x+6,30,7,525,'#ffb96a')}
 box(194,64,1052,8,'#ffe7c0');glow(720,75,690,210,'#ffc47155')
 const boardX=left?710:110
 box(boardX,102,620,128,ink);sign(g,boardX+14,115,592,100)
 if(k==='U'){
  box(boardX,238,620,242,'#050a14')
  if(ready(exhaust))g.drawImage(exhaust,boardX+7,245,606,224)
  box(boardX,476,620,16,'#7899ba')
 }else{
  oval(opposite,544,411,58,'#060915')
  park(g,left?5:4,opposite,537,167)
 }
 glow(opposite,506,580,256,k==='M'?'#ff3e1a30':'#227aff33')
 actor(g,t,listener,opposite,738,1.79,-dir)
 actor(g,t,k,focus,868,3.55,dir)
 if(chapter===1){box(596,293,206,287,'#e7dccc');for(let x of [605,703])box(x,302,90,266,'#528ca4');line(615,431,647,399,'#ddf8ff',5)}
 if(chapter===2||chapter===3){
  oval(720,581,99,99,ink);oval(720,581,85,85,'#8894a8');oval(720,581,46,46,'#3b4658')
  for(let i=0;i<6;i++)oval(720+34*Math.cos(i*1.047),581+34*Math.sin(i*1.047),7,7,ink)
  box(755,504,63,109,chapter===3?'#d6493a':'#313b52')
 }
 oval(720,809,404,120,'#432625')
 oval(720,790,404,117,'#b37042')
 for(let x of [646,694,802]){
  box(x,639,31,84,'#49241a');box(x+8,605,15,37,'#67381d');box(x+5,605,21,6,'#cf9852')
  box(x,662,31,34,'#f3b443');box(x+3,645,5,14,'#ffc8886b')
 }
}
function paint(g,back,t){


 g.drawImage(back,0,0)
 const {box,glow,oval}=tools(g)
 let left=t%2<1,flash=t%1<.7
 if(chapter===5&&flash){
  let x=left?1189:1225,c=left?'#006aff':'#ff162c'
  glow(x,377,242,179,c+'72');glow(x,377,73,35,c)
  glow(x,535,238,93,c+'6a');glow(x,596,45,190,c+'3b')
  box(x-9,374,19,6,'#efffff')
 }
 if(chapter===5)actor(g,t,'P',335,648,1.04,1)
 if(chapter>=6){
  const walk=Math.min(1,Math.max(0,(audio.currentTime-entrance)/2.25))
  group(g,t,-60+420*walk,650+Math.sin(walk*Math.PI*10)*3,'W','#213855','#bbbcc1',1)
 }
 for(const k of 'SUZMA'){
  const [x,y,id,shirt,cap,dir]=cast[k]
  group(g,t,x,y,id,shirt,cap,scene===VISIT&&who==='W'?-1:dir)
 }
 oval(711,662,91,16,'#02081a88')
 box(649,582,123,72,'#152137')
 for(let i=0;i<4;i++){box(646,583+i*18,129,15,'#060e1b');box(653,584+i*18,106,3,'#303a47')}
 oval(710,583,76,15,'#a26548');oval(710,579,76,13,'#dc965b')
 for(let x of [675,690,732]){box(x,550,10,28,'#613a17');box(x+3,541,5,16,'#613a17');box(x,557,10,10,'#e6bd60')}
 box(748,569,16,7,'#162336');box(759,570,11,3,'#c6cfdc')
}


export function stage(g,t,i,k='',other='Z',wide=false,talking=true){
 chapter=i;who=talking?k:'';partner=other
 if(!back||(!parked&&ready(cars))){back=background();parked=ready(cars)}
 const {box,word,oval,grad,line}=tools(g)
 if(i===9){
  g.drawImage(back,0,0);box(0,0,1440,810,'#000d24a8')
  actor(g,t,'W',525,775,2.65,1)
  oval(525,244,81,50,'#eef5ff');box(447,233,163,26,ink)
  for(let y=450;y<570;y+=23)box(449,y,150,9,'#6896cb')
  box(604,338,34,72,ink);box(608,343,26,58,'#87d2e7')
  word(982,274,'03:47',97,'#ffbe53');word(980,332,'ASPAL  /  POD BRAMĄ',32,'white')
  word(981,450,'☎   ZIOMEK',47,k==='Z'?'#65e4cc':'white')
 }else if(i===4){
  box(0,0,1440,810,grad(0,810,'#102b42','#207872'))
  for(let x=0;x<1440;x+=130)box(x,0,6,810,'#0e3344')
  box(130,87,1180,120,ink);word(720,164,'BANK  /  KREDYTY NA ZAKRĘCIE',52,'#7ef4cc')
  for(let j=0;j<20;j++)box(483+j*23,434,16,-45-105*Math.abs(Math.sin(j*.68+t*.35)),j%3?'#5ee3be':'#ffb74b')
  actor(g,t,k==='U'?other:k||'Z',340,850,3.04,1)
  actor(g,t,'U',1090,860,3,-1)
  box(0,635,1440,180,ink);box(0,638,1440,13,'#6eeee5')
  box(648,451,306,191,'#1d3346');box(658,461,286,159,'#060f22')
  word(801,526,'ZDOLNOŚĆ',33,'#8ff4ce');word(801,584,'???',42,'#ffb556')
  word(1090,718,'JAPCZAN  /  DORADCA',24,'#eef4ff')
 }else if(i===8&&k){
  g.drawImage(back,0,0);box(0,0,1440,810,'#0e17369c')
  actor(g,t,'W',390,770,3.15,1);actor(g,t,k==='W'?'A':k,1060,766,2.78,-1)
  box(562,308,316,348,'#9b6829');box(574,319,292,326,'#ffe8b8')
  word(720,385,'DZIERŻAWA',38,ink);word(720,440,'ASPAL',50,ink)
  for(let j=0;j<4;j++)box(615,472+j*17,210,4,'#887255')
  g.save();g.translate(720,586);g.rotate(-.16);word(0,0,'+ 1 ROK',42,'#a72f20');g.restore()
 }else if(i>=6&&i<=7){
  box(0,0,1440,810,grad(0,810,'#42334b','#96624b'))
  for(let x=0;x<1440;x+=62)box(x,390,59,420,'#402531')
  box(520,82,406,269,ink);box(533,94,380,245,'#dcd2ae')
  for(let a=0;a<6;a++)line(719,210,719+155*Math.cos(a*1.04),210+100*Math.sin(a*1.04),'#aa9472',12)
  oval(719,210,67,61,'#647267');oval(719,210,44,40,'#babe86');word(720,322,'RONDO  /  PLAN',23,ink)
  box(65,97,279,166,'#cc9f62');box(72,104,265,151,'#fff0c7');word(205,163,'DOŻYNKI',32,ink);word(205,208,'ZA UDZIAŁ',21,ink)
  for(let j=0;j<12;j++)box(1020,87+j*23,357,20,i===7?'#252339':'#7da3be')
  actor(g,t,k==='W'?other:k||'Z',440,805,2.55,1)
  actor(g,t,'W',1075,840,3,-1)
  box(0,659,1440,160,ink);box(0,662,1440,28,'#b47241');word(1010,751,'URZĄD GMINY',36,'#ffcc7c')
 }else if(wide||!k)paint(g,back,t)
 else cutaway(g,t,k)
}
export {actor,tools}
