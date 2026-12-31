import {revs} from './exhaust.js?v=14f962b3ba'
// The driver's view is composed in screen space. Keep writing and scales
// upright when moving the cluster and the console to the opposite side.
const trims=[
 ['E36  /  COMPACT','#ff9d47','#444c57','FUNDUSZ NA OPONY','0,00 zł'],
 ['E46  /  COUPÉ','#ffb464','#8b98a6','TRYB ELEGANT','BOKIEM'],
 ['E46  /  SPORT','#ff6148','#932e26','AUTOMAT','NAPRAWIONY?'],
 ['E36  /  TOURING','#ffbd6d','#855036','BAGAŻNIK','8 OPON'],
 ['E46  /  TURBO','#ffcb39','#aa8325','SZERSZEŃ','BZZZ!'],
 ['GOLF  /  IV','#77acff','#405781','NAPĘD WARP','12,75 EW'],
 ['E36  /  SHIFT','#4effcf','#216459','PAKIET SZYB','3 WARSTWY']
]
const tokens={
 wojt:['WÓJT','Budżet: 0 zł','#8fe6ac'],
 original:['ZIOMEK','Trytytka trzyma!','#ffe393'],
 skrzatu:['SKRZATU','Okna na raty','#a7eaff'],
 maciek:['MACIEK','D jak drift','#ffa998'],
 maniek:['MANIEK','Klocki są?','#fbd551'],
 japczan:['JAPCZAN','Do Marsa 2 km','#9affd9']
}
const {sin,cos,PI,min,max}=Math
export function seatOffset(car){return car.setup?.rhd ? .38 : -.38}
export function wheelTurn(car){return car.steering*3.35}
// Travel equals heading minus slip. Countersteering must not flip the gaze.
export function turnHead(car,dt,enabled){
 const slip=car.viewSlip??car.slip,angle=Math.abs(slip)
 const ramp=(x,lo,hi)=>{
  const t=min(1,max(0,(x-lo)/(hi-lo)))
  return t*t*(3-2*t)
 }
 const moving=ramp(car.speed,2.5,6)
 const sideways=ramp(angle,.09,.28)*(1-ramp(angle,1.28,1.95))
 const target=enabled&&!car.reverse?moving*sideways*max(-.52,min(.52,slip*.78)):0
 const prev=car.headYaw||0
 const change=(target-prev)*(1-Math.exp(-dt*(target?6:8)))
 car.headYaw=prev+max(-dt*1.65,min(dt*1.65,change))
 if(!target&&Math.abs(car.headYaw)<.0005)car.headYaw=0
}
export function createCabin(){
 let layer,key='',last=0,swing=0,rate=0,ctx
 function fill(col){ctx.fillStyle=col;ctx.fill()}
 function stroke(col,w){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke()}
 function grad(y,h,...colors){
  const g=ctx.createLinearGradient(0,y,0,y+h)
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
 }
 function shape(...p){ctx.beginPath();ctx.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1])}
 function poly(c,...p){shape(...p);ctx.closePath();fill(c)}
 function line(c,w,...p){shape(...p);stroke(c,w)}
 function box(c,x,y,w,h,r=0){ctx.beginPath();ctx.roundRect(x,y,w,h,r);fill(c)}
 function arc(x,y,r,c,w,a=0,b=2*PI){ctx.beginPath();ctx.arc(x,y,r,a,b);stroke(c,w)}
 function disc(x,y,r,c){ctx.beginPath();ctx.arc(x,y,r,0,2*PI);fill(c)}
 function text(s,x,y,size,c='#fff',font='Arial'){
  ctx.textAlign='center';ctx.font='bold '+size+'px '+font;ctx.fillStyle=c;ctx.fillText(s,x,y)
 }
 function local(x,y,k=1,a=0){ctx.save();ctx.translate(x,y);ctx.scale(k,k);ctx.rotate(a)}
 function done(){ctx.restore()}
 function dial(x,rpm,end,ink,golf,sport){
  local(x,5,.9)
  disc(0,0,63,'#020306')
  arc(0,0,61,grad(-62,124,'#eef4ff','#414959','#10141b','#adb9c4'),sport?4:2)
  disc(0,0,57,grad(-58,113,golf?'#20377b':'#242733','#090c13','#10121a'))
  const n=rpm?8:end/20
  for(let i=0;i<=n*4;i++){
   const a=2.27+4.89*i/(n*4),major=i%4===0
   const c=rpm&&i>=26?'#ff4337':ink
   local(0,0,1,a);box(c,major?43:48,-(major?1.2:.55),major?10:5,major?2.4:1.1);done()
   if(major)text(i/4*(rpm?1:20),34*cos(a),34*sin(a)+3,rpm?11:8.5,golf?'#c3dcff':'#fff0dd')
  }
  if(rpm)arc(0,0,55,'#ed3925',3,6.24,7.16)
  text(rpm?'×1000':'km/h',0,23,8,ink)
  done()
 }
 function needle(x,value){
  local(x,5,.9,2.27+4.89*max(0,min(1,value)))
  poly('#fe3a19',-12,-2,51,-.8,51,.8,-12,2);line('#ffb08e',.9,3,0,49,0)
  disc(0,0,6,'#333844');disc(0,0,4,'#101119');done()
 }
 function vent(x,y,w){
  box('#69707b',x,y,w,42,6);box('#07090d',x+1,y+1,w-2,40,5)
  for(let i=0;i<6;i++)box('#343b45',x+4,y+5+i*6,w-8,2,1)
  box('#717986',x+w*.57,y+4,6,34,2);box('#b0b4ba',x+w*.57-4,y+18,14,4,2)
 }
 function token(p){
  const [name,joke,color]=tokens[p]||tokens.original
  local(0,0,1,-.053)
  box('#05070b88',-85,-21,176,53,5);box(color,-88,-25,176,50,5)
  box('#151a25',-84,-21,45,42,4)
  if(p==='wojt'){
   text('0 zł',-62,5,14,'#ffca57')
  }else if(p==='skrzatu'){
   box('#a2e8ff',-78,-16,33,32);line('#283950',3,-62,-16,-62,16);line('#fff',2,-76,0,-68,-10)
   line('#283950',3,-78,-4,-45,-4)
  }else if(p==='maciek'){
   text('P R',-62,-5,13);text('N',-70,12,13);box('#ef4d33',-61,-1,15,16,2);text('D',-54,12,13)
  }else if(p==='maniek'){
   disc(-62,0,16,'#a5acb5');disc(-62,0,7,'#252b35');arc(-62,0,13,'#ed4e29',9,-1,1)
   for(let i=0;i<8;i++)disc(-62+cos(i*PI/4)*10,sin(i*PI/4)*10,1,'#151820')
  }else if(p==='japczan'){
   local(-62,0,1,.65);poly('#fa6335',-6,9,0,19,6,9);poly('#ecf5ff',-10,11,-7,-4,0,-20,7,-4,10,11);disc(0,-3,4,'#235384');done()
  }else{
   local(-62,0,1,.72);box('#b6c4d2',-3,-13,6,27);disc(0,-11,8,'#b6c4d2');box('#151a25',-4,-20,8,10);arc(0,12,5,'#b6c4d2',3);done()
  }
  text(name,21,-4,12,'#414048','monospace');text(joke,23,14,12,'#141726')
  box('#fff7',-26,-30,49,10);done()
 }
 function wheel(angle,ink,golf,sport){
  local(0,116,1.09,angle)
  const metal=grad(-55,110,'#868c96','#353c47','#191d25','#606973')
  arc(0,0,189,'#0008',36)
  arc(0,0,187,grad(-190,380,'#454a52','#13181e','#060709','#202328'),31)
  arc(0,0,198,'#6d7178',1.6);arc(0,0,174,'#080a0c',4)
  ctx.setLineDash([4,4]);arc(0,0,177,ink,1.3);ctx.setLineDash([])
  for(let sign of [-1,1]){
   ctx.save();ctx.scale(sign,1)
   poly(metal,26,-18,178,-48,178,-12,50,25,24,42)
   poly('#11151a',52,-9,166,-35,153,-18,53,11)
   if(sport)for(let i=0;i<3;i++)disc(89+i*22,-9-i*5,5,'#03060a')
   else{box('#282c32',69,-22,46,21,5);text('−   +',92,-7,13,ink)}
   if(golf)poly(metal,25,19,138,121,112,148,5,45)
   done()
  }
  if(!golf)poly(metal,-37,25,37,25,16,184,-16,184)
  arc(0,0,187,ink,31,-1.61,-1.53)
  if(sport){arc(0,0,187,'#2471ef',31,-1.7,-1.65);arc(0,0,187,'#f14332',31,-1.65,-1.61)}
  disc(0,0,54,grad(-54,108,'#434951','#111419','#040506'))
  arc(0,0,51,'#0b0c11',2);disc(0,0,27,'#0b0d12');arc(0,0,26,'#d7e1eb',2)
  if(golf){
   arc(0,0,19,'#cccfd8',2);line('#e8f4ff',3,-8,-16,0,0,8,-16)
   line('#e8f4ff',3,-17,-5,-8,16,0,3,8,16,17,-5)
   disc(-151,-107,27,'#071620');arc(-151,-107,20,'#49e7de',5);text('WARP',-151,-103,10,'#89fff9')
  }else{
   for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,16,i*PI/2,(i+1)*PI/2);fill(i%2?'#1886d8':'white')}
   text('B M W',0,-17,7)
  }
  done()
 }
 function freshener(x,k,color){
  local(x,0,k,swing)
  line('#11151b',2,-7,0,0,60,7,0);line('#f4ebcb',.8,-6,0,0,60,6,0)
  // Original layered spruce silhouette, with a typeset scent tag.
  for(let j=0;j<2;j++){
   local(0,58,j?.94:1)
   poly(j?color:'#f9f0d7',0,-5,16,20,10,20,24,38,16,38,32,58,22,58,39,78,9,78,9,88,-9,88,-9,78,-39,78,-22,58,-32,58,-16,38,-24,38,-10,20,-16,20)
   done()
  }
  disc(0,62,2,'#0a1119')
  for(let i=0;i<3;i++)line('#ffffff55',1.5,-11-i*6,75+i*19,0,65+i*18,11+i*6,75+i*19)
  box('#ffefce',-39,111,78,16,3);text('WUNDER-BAUM',0,122,9.3,'#10151d')
  done()
 }
 // The outside scene stays live through the side glass. Mirror only the
 // door geometry, keeping instrument text and the steering wheel upright.
 function door(W,H,x,dash,k,trim){
  const w=Math.abs(x),left=x>0
  local(left?0:W,0);ctx.scale(left?1:-1,1)
  const edge=w+1,top=H*.024,sill=dash+min(w*.17,H*.085)
  poly('#729bc211',0,top,edge,top,edge,dash,0,sill)
  poly('#080b11',0,0,edge,0,edge,top,0,top+w*.09)
  line('#596474',max(1,2*k),0,top+w*.09,edge,top)
  poly(grad(dash,H-dash,'#414858','#151b24','#080b11'),0,sill,edge,dash,edge,H,0,H)
  line('#060910',max(3,10*k),0,sill,edge,dash)
  line(trim,max(2,5*k),0,sill+22*k,edge,dash+22*k)
  line('#758291',max(1,k),0,sill+27*k,edge,dash+27*k)
  // Outer edge of the A pillar and its rubber weather seal.
  const a=min(w, W*.026)
  poly('#090d13',w-a,0,w+1,0,w+1,dash,w-a,dash)
  line('#566070',max(1,2*k),w-a,top,w-a,dash)
  done()
 }
 // The 3D cockpit of SUDETY prints the same card and air freshener.
 paint.trims=trims
 paint.token=(g,p)=>{const old=ctx;ctx=g;token(p);ctx=old}
 paint.freshener=(g,x,k,color)=>{const old=ctx,a=swing;ctx=g;swing=0;freshener(x,k,color);ctx=old;swing=a}
 return paint
 function paint(g,W,H,car,id,pilot,t,pro,high,paintColor,touch,look=0,air=null){
  const [name,ink,trim,msg,sub]=trims[id],golf=id===5,sport=[1,2,4,6].includes(id)
  const side=car.setup?.rhd?-1:1,portrait=W<H
  const k=min(H/690,W/1060),cx=W*(.5-side*.177),cy=H*(portrait?.796:touch?.756:.79)
  const speedEnd=pro?300:200
  const next=[W,H,id,pilot,pro,side,paintColor,touch,car.setup?.v8].join('|')
  if(key!==next){
   layer??=document.createElement('canvas');layer.width=W;layer.height=H
   ctx=layer.getContext('2d')
   const dash=cy-59*k
   box(grad(0,H*.16,'#07132785','#21395b00'),0,0,W,H*.16)
   for(let sign of [-1,1]){
    local(sign>0?0:W,0);ctx.scale(sign,1)
    const w=W*(sign===side?.123:.081)
    poly('#080a0f',0,0,w,0,0,dash)
    poly(grad(0,dash,'#414957','#1b2029','#0d0f15'),0,0,w*.89,0,0,dash*.95)
    line('#838b9677',2*k,w*.88,0,0,dash*.95);done()
   }
   box('#090c10',0,0,W,H*.024)
   const hood=cy-88*k
   poly(grad(hood,38*k,'#ccdbee',paintColor,'#101620'),0,dash,W*.2,hood,W*.81,hood,W,dash,W,H,0,H)
   for(let x of [.05,.54])line('#0a1018',5*k,W*x,dash,W*(x+.28),dash-16*k,W*(x+.36),dash-15*k)
   box(grad(dash,H-dash,'#444a54','#151920','#090c12','#1c2028','#06070a'),0,dash,W,H-dash)
   box(grad(cy,35*k,'#0f1319',trim,'#13161c'),0,cy,W,35*k)
   ctx.setLineDash([6*k,4*k]);line('#cfdfff55',k,0,dash+25*k,W,dash+25*k);ctx.setLineDash([])
   local(cx,cy,k)
   const consoleX=side*338
   local(consoleX,0)
   box('#080b0f',-117,-64,234,273,golf?23:9)
   box(grad(-60,210,'#343a42','#0a0e12','#30323a'),-113,-60,226,250,10)
   for(let j of [-1,1])vent(j*55-45,-52,90)
   box('#61151c',-9,-50,18,37,3);text('△',0,-28,13,'#ffb8a2')
   box('#050609',-104,-2,208,47,5)
   for(let j of [-1,1]){disc(85*j,21,14,'#343c42');arc(85*j,21,12,ink,1.5)}
   text(name,0,17,13,ink,'monospace');text((car.setup?.v8?'V8  /  ':'')+msg,0,32,10,'#ced4de')
   for(let i=-1;i<2;i++){disc(66*i,92,25,'#101319');arc(66*i,92,23,'#797f88',2);arc(66*i,92,20,ink,3,3.8,5.1);box('#fff',66*i-1,74,3,9)}
   done()
   local(side*477,13,.83)
   box('#12171d',-49,-13,98,26,4)
   text(sub,0,5,13,ink,'monospace');done()
   local(consoleX,-86,.94);token(pilot);done()
   vent(-side*256-43,-30,86)
   ctx.beginPath();ctx.moveTo(-204,78);ctx.bezierCurveTo(-185,-101,-152,-103,0,-103);ctx.bezierCurveTo(152,-103,185,-101,204,78)
   fill(grad(-103,120,'#606771','#252b33','#090b0d','#05070a'))
   box('#08090d',-164,-73,328,154,golf?65:46)
   dial(-76,true,8,ink,golf,sport);dial(76,false,speedEnd,ink,golf,sport)
   box('#15161c',-17,-27,34,52,5)
   done();key=next
  }
  ctx=g;g.clearRect(0,0,W,H);air?.()
  const shift=Math.round(W*.43*Math.tanh(look*(portrait?2.45:1.75)))
  if(shift)door(W,H,shift,cy-59*k,k,trim)
  g.save();g.translate(shift,0);g.drawImage(layer,0,0)
  const dt=max(0,min(.05,t-last));last=t
  const target=max(-.57,min(.57,(car.latG??car.yaw*car.speed/9.81)*.43))
  rate+=((target-swing)*37-rate*4.4)*dt;swing+=rate*dt
  freshener(W*(.5+side*.21),min(H/615,W/620),['#154738','#151923','#952924','#6a402b','#77471d','#164f93','#28645f'][id])
  const gear=car.gear||min(5,1+Math.floor(car.speed/9))
  const rpm=revs(car)
  local(cx,cy,k)
  needle(-76,rpm/8000);needle(76,car.speed*3.6/speedEnd)
  text(car.reverse?'R':car.speed<.1?'N':gear,0,4,21,ink)
  if(high)text('≡D',0,-12,11,'#57c8ff')
  if(car.lock>.3)text('(!)',0,20,11,'#ff5445')
  text(Math.round(car.speed*3.6)+' km/h',0,46,14,ink,'monospace')
  wheel(wheelTurn(car),ink,golf,sport)
  done();g.restore()
 }
}
