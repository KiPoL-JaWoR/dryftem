// Fixed seeds keep the air traffic in the same place when the replay seeks.
const {sin,cos,PI,min,max}=Math
const frac=x=>x-Math.floor(x)
export const gust=t=>.5+.32*sin(t*2.9)+.18*sin(t*5.7)
export function stormTraffic(){
 let last=-1,phrase=Math.floor(Math.random()*8)
 return {
  reset(){last=-1},
  update(t,say){
   const event=Math.floor((t-2.6)/13)
   if(event>=0&&event!==last){last=event;say(phrase);phrase=(phrase+1)%8}
  }
 }
}
export function hurricane(g,W,H,t){
 const scale=min(W/650,H/510),wind=gust(t)
 g.save()
 const cloud=g.createLinearGradient(0,0,0,H*.57)
 cloud.addColorStop(0,'#1a2c48a8');cloud.addColorStop(.68,'#52637240');cloud.addColorStop(1,'#c7cdca00')
 g.fillStyle=cloud;g.fillRect(0,0,W,H*.57)
 g.lineCap='round';g.lineJoin='round'
 function oval(x,y,a,b,color,r=0){
  g.beginPath();g.ellipse(x,y,a,b,r,0,2*PI);g.fillStyle=color;g.fill()
 }
 function path(c,w,...coords){
  g.beginPath();g.moveTo(coords[0],coords[1])
  for(let i=2;i<coords.length;i+=2)g.lineTo(coords[i],coords[i+1])
  if(w){g.strokeStyle=c;g.lineWidth=w;g.stroke()}else{g.fillStyle=c;g.fill()}
 }
 function pose(x,y,a,s){g.save();g.translate(x,y);g.rotate(a);g.scale(s,s)}
 const drift=t-.13*cos(t*2.9)-.034*cos(t*5.7)
 for(let i=0;i<70;i++){
  const depth=frac(i*.618),u=frac(drift*(.31+depth*.52)+i*.3783)
  const x=(u*1.3-.15)*W,y=H*(.07+.78*frac(i*.7321)+.09*sin(8*u+i*4)-u*.11)
  const k=scale*(.29+depth*1.21)
  if(i%3===0){
   const l=k*(42+wind*98)
   path('#f5fcff47',max(.65,k),x-l,y+5*k,x,y,x+l*.4,y-5*k)
  }else if(y<H*.44||x<W*.31||x>W*.69){
   pose(x,y,t*(5+i%7)+i,k)
   oval(0,0,8,1+3*Math.abs(sin(i+t*7)),['#996024','#df992b','#718636','#d36a22','#a7aa3c'][i%5])
   path('#553615',1,-11,0,4,0);g.restore()
  }
 }
 function pigeon(idx){
  const flap=sin(21*t+idx*1.7)
  const wing=(x,k,col)=>path(col,0,x,0,x-13,-15*k,x-34,-25*k,x-25,-8*k,x-11,4)
  wing(9,-flap,'#394859')
  path('#202e41',0,-8,0,-29,-6,-28,3,-10,5)
  oval(0,0,17,8,'#93a2b5');oval(11,-4,7,9,'#276c70',.4)
  oval(15,-9,7,6,'#374761');oval(17,-10,2,2,'#ffb541')
  path('#f4b655',0,21,-10,28,-7,21,-6)
  wing(4,flap,'#566779');path('#202e41',2,1,-1,-10,-11*flap)
 }
 function squirrel(){
  const wave=sin(t*16)
  g.save();g.translate(-16,1);g.rotate(.26*wave)
  g.beginPath();g.moveTo(6,5);g.bezierCurveTo(-40,11,-68,-28,-36,-41)
  g.bezierCurveTo(-8,-51,6,-25,-22,-23);g.bezierCurveTo(-30,-18,-9,-11,7,-9)
  g.fillStyle='#963914';g.fill()
  oval(-33,-32,14,7,'#f28a31',-.24);g.restore()
  for(let s of [-1,1]){
   const y=s*(24+5*wave)
   path('#7b2c14',8,-7,4,-33,y*.75)
   path('#ba4c19',7,6,3,33,y)
   oval(34,y,6,4,'#ffb06a')
   for(let j of [-1,0,1])path('#ffb06a',2,36,y,42,y+4*j)
  }
  oval(-3,1,24,16,'#c55117',-.18);oval(2,5,16,10,'#ffe0a6')
  path('#903215',0,7,-13,4,-35,20,-21,25,-36,31,-13)
  oval(20,-10,19,17,'#e56b1b');oval(28,-3,14,9,'#ffdfaa')
  for(let x of [18,31]){
   oval(x,-14,7,9,'white');oval(x+2,-13,3,5,'#182433');oval(x+3,-15,1,1,'white')
  }
  oval(40,-5,4,3,'#211625');oval(27,4,8,6+2*wave,'#35172a')
  g.fillStyle='white';g.fillRect(23,-2,4,5);g.fillRect(28,-2,4,5)
 }
 const clock=t%13
 for(let j=0;j<5;j++){
  const u=(clock-.16*j)/1.8
  if(u<0||u>1)continue
  pose(W*(1.15-1.3*u),H*(.23+.065*sin(u*6+j)+.046*j),.18*sin(t*7+j),scale*(.69+j*.17))
  g.scale(-1,1);pigeon(j);g.restore()
 }
 const u=(clock-2.45)/2.78
 if(u>=0&&u<1){
  pose(W*(1.32*u-.16),H*(.30+.088*sin(u*7)+.035*sin(u*17)),.34*sin(u*11)-.08,scale*(.95+.42*sin(PI*u)))
  squirrel();g.restore()
 }
 // The village office sent its paperwork. The wind delivered it.
 const v=(clock-6)/2.65
 if(v>=0&&v<1){
  pose((v*1.52-.26)*W,H*(.28+.09*sin(v*8)),.42*sin(v*12)+2*PI*Math.pow(v,6),scale*1.15)
  g.fillStyle='#fff4d6';g.fillRect(-51,-31,102,62)
  g.fillStyle='#20344a';g.textAlign='center';g.font='bold 14px monospace';g.fillText('DZIERŻAWA',0,-11)
  for(let i=0;i<3;i++)path('#636971',1,-39,i*6-3,35,i*6-3)
  g.rotate(-.16);g.strokeStyle='#c33129';g.lineWidth=2;g.strokeRect(-29,4,58,21)
  g.fillStyle='#c33129';g.fillText('PILNE',0,20);g.restore()
 }
 const p=(clock-9)/2.4
 if(p>=0&&p<1){
  pose(W*(1.36*p-.18),H*(.25+.12*sin(p*6)),p*11,scale)
  path('#172535',0,-25,19,25,19,25,27,-25,27)
  path('#ff631e',0,-19,20,-4,-34,4,-34,19,20)
  path('#fff6d8',0,-12,-4,-9,-16,9,-16,12,-4)
  path('#fff6d8',0,-17,13,-15,5,15,5,17,13);g.restore()
 }
 g.restore()
}
