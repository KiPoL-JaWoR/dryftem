import {driftZones,flagPoint} from './zones.js?v=j1'
import {arena,prop} from './obstacles.js'
import {box,pole} from './impact.js'
import {forest} from './src/visual/Forest.js'
import {billboards} from './boards.js?v=fa634997e3'
import * as T from './three.js'
// Reference points read by eye from the venue diagram. Distances along the closed spline are in metres.
const pts=[[740,560],[586,560],[388,554],[350,548],[308,520],[259,498],[220,506],[176,529],[125,534],[88,515],[74,479],[87,443],[119,432],[181,462],[264,432],[304,449],[348,484],[383,491],[430,443],[465,444],[530,490],[567,495],[604,470],[635,431],[684,411],[757,405],[871,405],[900,413],[906,446],[906,523],[897,552],[862,560]]
// Centreline traced in the supplied ASPAL Tomaszowo artwork, clockwise from the lower straight.
const original=[
 [1960,1149],[1710,1149],[1460,1149],[1280,1149],[1030,1143],[820,1135],[749,1131],[710,1118],
 [663,1076],[600,1037],[535,1020],[475,1028],[403,1069],[338,1094],[278,1099],
 [222,1087],[178,1054],[154,1007],[154,951],[173,911],[206,888],[252,885],
 [297,902],[343,932],[389,947],[440,933],[491,902],[543,884],[596,895],
 [650,933],[708,985],[758,1008],[804,1000],[839,963],[878,915],[920,900],
 [967,914],[1021,959],[1077,1002],[1131,1022],[1186,1007],[1233,968],[1276,912],
 [1317,885],[1360,844],[1380,760],[1399,638],[1440,571],[1530,571],[1710,571],[1960,571],[2040,571],
 [2104,610],[2124,693],[2124,1012],[2105,1109],[2062,1143],[2020,1149]
]
function spline(points,cx,cy,closed=true){
 const path=new T.CatmullRomCurve3(points.map(([x,y])=>new T.Vector3(x-cx,0,y-cy)),closed)
 path.arcLengthDivisions=6000
 return path
}
const classic=spline(pts,490,490),photo=spline(original,1004,987)
export const sprintFinish=674
export let lapLength=720,startLine=0
let curve,scale
export function useOriginal(enabled){
 lapLength=enabled?920:720
 startLine=enabled?98:0
 curve=enabled?photo:classic
 scale=lapLength/curve.getLength()
}
useOriginal(false)
export function at(s,u=0,y=0){
 const t=((s%lapLength)+lapLength)%lapLength/lapLength,p=curve.getPointAt(t).multiplyScalar(scale),f=curve.getTangentAt(t)
 return [p.x-u*f.z,y,p.z+u*f.x,Math.atan2(f.x,-f.z)]
}
export function delta(a,b){return Math.atan2(Math.sin(a-b),Math.cos(a-b))}
// The bypass shares the position and tangent of the main road at both ends.
useOriginal(true)
const first=600,last=130
function anchor(s,d=0){
 const [x,,z,a]=at(s)
 return new T.Vector3(x+d*Math.sin(a),0,z-d*Math.cos(a))
}
const link=new T.CurvePath(),point3=(x,z)=>new T.Vector3(x,0,z)
link.add(new T.CubicBezierCurve3(anchor(first),anchor(first,14),point3(74,-15),point3(74,5)))
link.add(new T.CubicBezierCurve3(point3(74,5),point3(74,21),anchor(last,-17),anchor(last)))
const length=link.getLength()
export const forkEnd=first+length
export function bypass(s,u=0,y=0){
 if(s<=first)return at(s,u,y)
 if(s>=forkEnd)return at(last+s-forkEnd,u,y)
 const t=(s-first)/length,p=link.getPoint(t),f=link.getTangent(t)
 return [p.x-u*f.z,y,p.z+u*f.x,Math.atan2(f.x,-f.z)]
}
const lanes=[]
for(const [fn,start,end] of [[at,86,134],[at,596,634],[bypass,first,forkEnd]]){
 for(let i=start;i<=end;i+=.5)lanes.push([fn,i,...fn(i)])
}
useOriginal(false)
// Project onto the other lane only inside a fork. Hysteresis keeps a slide
// through the shared asphalt from repeatedly flipping the camera frame.
export function junction(s,u,short){
 if(short&&(s<=first||s>=forkEnd))return [s<=first?s:last+s-forkEnd,u,false]
 if(!short&&(!(s>90&&s<last||s>first&&s<630)||u<.35))return
 const [x,,z]=(short?bypass:at)(s,u)
 const other=short?at:bypass
 let best=Infinity,q
 for(const [fn,i,X,,Z] of lanes){
  if(fn!==other)continue
  const d=(X-x)**2+(Z-z)**2
  if(d<best){best=d;q=i}
 }
 if(Math.sqrt(best)+.28>=Math.abs(u))return
 let side
 for(let j=0;j<4;j++){
  const [X,,Z,a]=other(q)
  side=(x-X)*Math.cos(a)+(z-Z)*Math.sin(a)
  const along=(x-X)*Math.sin(a)-(z-Z)*Math.cos(a)
  if(Math.abs(along)<.001)break
  q+=along
 }
 if(!short&&(q<=first||q>=forkEnd))return
 const p=other(q,side)
 if(Math.hypot(p[0]-x,p[2]-z)<.05)return [q,side,!short]
}
// Two level approaches to the infield, in world metres.
export const apron={left:93,right:189,top:-67,bottom:21}
export const gates=[
 {s:8,end:68,mid:38,side:1},
 {s:714,end:760,mid:737,side:-1}
]
export function portal(g){
 const [X,,Z]=at(g.mid),half=(g.end-g.s)/2
 return {left:X-half,right:X+half,edge:Z-g.side*5,axis:Z,X}
}
export function approach(s,margin=0){
 const local=((s%lapLength)+lapLength)%lapLength
 return gates.find(g=>local>=g.s+margin&&local<=g.end-margin)
}
// Shared service yard, north of the western esses.
const yard=[[-112,-88,70,40],[-99,-49,10,39],[-64,-49,10,46]]
export function mapDraw(canvas,s,offset=0,heading=0,free=null,short=false,sprint=false){
 let c=canvas.getContext('2d')
 c.clearRect(0,0,600,154);c.lineJoin=c.lineCap='round'
 const factor=curve===photo?.208:.55
 const plot=(x,z)=>curve===photo?[300+(x-23)*factor/scale,76+(z+23)*factor/scale]:[300+x*factor/scale,97+z*factor/scale]
 function point(i,u=0){let [x,,z]=at(i,u);return plot(x,z)}
 for(const [x,z,w,h] of yard){
  const [a,b]=plot(x,z),[r,d]=plot(x+w,z+h)
  c.fillStyle='#be9055';c.fillRect(a,b,r-a,d-b)
 }
 const [gx,gy]=plot(-77,-68)
 c.fillStyle='#151b25';c.font='bold 14px Arial';c.textAlign='center';c.fillText('G',gx,gy+5)
 if(curve===photo){
  const [a,b]=plot(apron.left,apron.top),[d,e]=plot(apron.right,apron.bottom)
  c.fillStyle='#126961';c.fillRect(a,b,d-a,e-b)
  c.strokeStyle='#7dffdb';c.lineWidth=2;c.strokeRect(a,b,d-a,e-b)
  for(const g of gates){
   const q=portal(g),[u,w]=plot(q.left,q.axis)
   c.fillStyle='#7dffdb';c.fillRect(u,w,(q.right-q.left)*factor/scale,-g.side*15)
  }
  c.fillStyle='#d5fff6';c.font='bold 21px Arial';c.textAlign='center';c.fillText('DRIFT',(a+d)/2,(b+e)/2+7)
  c.beginPath()
  for(let i=0;i<=36;i++){const p=link.getPoint(i/36);c.lineTo(...plot(p.x,p.z))}
  c.strokeStyle='#657790';c.lineWidth=13;c.stroke()
 }
 c.beginPath()
 for(let i=0;i<=lapLength;i+=2)c.lineTo(...point(i))
 c.closePath();c.strokeStyle='#657790';c.lineWidth=13;c.stroke()
 if(curve===photo){const p=link.getPoint(0);c.moveTo(...plot(p.x,p.z));for(let i=1;i<=48;i++){const q=link.getPoint(i/48);c.lineTo(...plot(q.x,q.z))}}
 c.strokeStyle='#e3ecff';c.lineWidth=7;c.stroke()
 if(sprint){
  c.beginPath()
  for(let i=startLine;i<=sprintFinish;i+=2)c.lineTo(...plot(...xz(i)))
  c.strokeStyle='#ffcb54';c.lineWidth=4;c.stroke()
 }
 const progress=(s-startLine+lapLength)%lapLength
 c.beginPath();for(let i=startLine;i<startLine+progress;i+=2)c.lineTo(...(short&&i>=first?plot(...xz(i)):point(i)))
 function xz(i){const [x,,z]=bypass(i);return [x,z]}
 c.lineTo(...(short?plot(...xz(s)):point(s)));c.strokeStyle='#ffae30';c.stroke()
 for(const zone of driftZones[lapLength]){
  c.beginPath()
  for(const [a,b,n,m] of zone.line)c.lineTo(...plot(a+3.4*n,b+3.4*m))
  c.strokeStyle='#003e42';c.lineWidth=7;c.stroke()
  c.strokeStyle=zone.span?'#ff365a':'#35ffc5';c.lineWidth=4;c.stroke()
  if(zone.span)continue
  c.beginPath();c.arc(...plot(...flagPoint(zone)),3.3,0,Math.PI*2);c.fillStyle='#ff8b16';c.fill()
 }
 if(sprint){
  const [u,v]=plot(...xz(sprintFinish))
  c.fillStyle='#061225';c.fillRect(u-5,v-12,10,24)
  c.fillStyle='#fff'
  for(let i=0;i<4;i++)c.fillRect(u-5+5*(i%2),v-12+i*6,5,6)
 }
 let [x,y]=point(startLine);c.fillStyle='#ffb749';c.fillRect(x-3,y-14,6,28)
 const pose=free||(short?bypass(s,offset):null)
 c.save();c.translate(...(pose?plot(pose[0],pose[2]):point(s,offset)));c.rotate((pose?pose[3]:at(s)[3])+heading)
 c.beginPath();c.moveTo(0,-16);c.lineTo(10,11);c.lineTo(0,7);c.lineTo(-10,11);c.closePath();c.fillStyle='#ff4929';c.fill();c.strokeStyle='white';c.lineWidth=4;c.stroke();c.restore()
}
export function circuit(material){
 const objects=[],faces=[],pos=[],rgb=[],red=[.94,.115,.08],white=[.92,.94,.98],dark=[.088,.107,.144],gray=[.365,.401,.46]
 function quad(a,b,c,d,col,layer=0){
 let pts=[a,b,c,d].map(p=>p.slice(0,3))
 for(let i of [0,1,2,0,2,3]){pos.push(...pts[i]);rgb.push(...col)}
 faces.push({pts,col,layer,x:(a[0]+c[0])/2,z:(a[2]+c[2])/2})
 }
 function block(s,u,y,w,h,l,col){
 let p=(a,b,c)=>at(s+a*l/2,u+b*w/2,y+c*h)
 if(y===0&&h>1){
  const [x,,z,a]=at(s,u)
  if(w>2){
   const points=[p(-1,-1,0),p(1,-1,0),p(1,1,0),p(-1,1,0)]
   for(let j=0;j<4;j++){
    const [X,,Z]=points[j],[U,,V]=points[(j+1)%4]
    objects.push(box('hala',(X+U)/2,(Z+V)/2,Math.hypot(U-X,V-Z),.09,Math.atan2(V-Z,U-X)))
   }
  }else if(w>.2)objects.push(box('brama',x,z,w,l,a))
 }
 for(let i of [-1,1]){
 quad(p(i,-1,0),p(i,1,0),p(i,1,1),p(i,-1,1),col,3)
 quad(p(-1,i,0),p(1,i,0),p(1,i,1),p(-1,i,1),col,3)
 }
 quad(p(-1,-1,1),p(-1,1,1),p(1,1,1),p(1,-1,1),col,3)
 }
 quad([-450,-.025,-450],[450,-.025,-450],[450,-.025,450],[-450,-.025,450],[.105,.18,.069],-1)
 function slab(x,z,w,d,y,col,l){
  quad([x,y,z],[x+w,y,z],[x+w,y,z+d],[x,y,z+d],col,l)
 }
 const dirt=[.24,.159,.087]
 for(const [x,z,w,d] of yard){
  slab(x-4,z-4,w+8,d+8,-.019,dirt,-2)
  for(let i=0;i<w;i+=5)for(let j=0;j<d;j+=5)
   slab(x+i,z+j,Math.min(w-i,5),Math.min(d-j,5),-.003,[.42,.43,.45],0)
 }
 for(let i=0;i<10;i++)slab(-108+i*3,-84,.12,6,.003,white,1)
 for(const x of [-91,-63])for(let i=0;i<60;i++){
  const arc=(j,r)=>[x+Math.cos(j*Math.PI/30)*r,.004,-65+Math.sin(j*Math.PI/30)*r]
  if(i%3)quad(arc(i,10),arc(i+1,10),arc(i+1,10.15),arc(i,10.15),white,1)
 }
 // Workshop frontage and roller doors.
 function panel(x,y,z,w,h,col){
  quad([x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],col,3)
 }
 panel(-76,0,-88,30,7,dark)
 panel(-76,6.65,-87.88,30,.32,red)
 for(let i=0;i<4;i++){
  const x=-75+i*7.4
  panel(x,0,-87.94,5.8,4.35,gray)
  for(let j=1;j<10;j++)panel(x,j*.43,-87.91,5.8,.038,dark)
  panel(x+.15,3.06,-87.9,5.5,.58,[.15,.23,.28])
 }
 for(const x of [-76,-46])quad([x,0,-88],[x,0,-98],[x,7,-98],[x,7,-88],dark,3)
 panel(-76,0,-98,30,7,dark);slab(-76,-98,30,10,7,dark,3)
 if(curve===photo)slab(89,-71,104,96,-.02,dirt,-2)
 for(let i=0;i<lapLength;i+=2)
  quad(at(i,-11,-.016),at(i,11,-.016),at(i+2,11,-.016),at(i+2,-11,-.016),dirt,-2)

 if(curve===photo){
 // Subdivide the slab so the software camera can clip nearby tiles.
 function tile(x,z,w,d,col,h=0){
  quad([x,h,z],[x+w,h,z],[x+w,h,z+d],[x,h,z+d],col,h>0?1:0)
 }
 const mint=[.18,.95,.72],chalk=[.71,.76,.8]
 for(let x=93;x<189;x+=8)for(let z=-67;z<21;z+=8){
  tile(x,z,8,8,((x+z-2)/8)%2?[.423,.45,.5]:[.434,.46,.51])
  tile(x,z,.035,8,gray,.002);tile(x,z,8,.035,gray,.002)
 }
 for(const g of gates){
  const q=portal(g),edge=g.side>0?21:-67
  for(let a=q.left;a<q.right;a+=2)tile(a,Math.min(edge,q.axis),2,Math.abs(edge-q.axis),[.36,.41,.45],-.008)
  for(let a=q.left+4;a<q.right-2;a+=8){
   const z=q.axis-3.8*g.side
   for(const k of [-1,1])quad([a,.018,z-g.side],[a+k*1.6,.018,z+g.side*.4],[a+k*1.6,.018,z+g.side],[a,.018,z-g.side*.4],mint,2)
  }
  for(let x=93;x<189;x+=2)if(x<q.left||x>q.right)tile(x,edge-.09,1.8,.18,mint,.008)
 }
 for(let z=-67;z<21;z+=2)for(let x of [93,188.75])tile(x,z,.25,1.8,mint,.008)
 for(let [x,z,r] of [[121,-23,14],[161,-23,14],[141,-23,36]]){
  function arc(i,rad){return [x+rad*Math.cos(i*Math.PI/60),.008,z+rad*Math.sin(i*Math.PI/60)]}
  for(let j=0;j<120;j++)if(j%4!==3)quad(arc(j,r),arc(j+1,r),arc(j+1,r+.18),arc(j,r+.18),chalk,1)
 }
 // Paint both roads at the fork, leaving the shared pavement clear.
 const n=Math.ceil(length/1.5)
 for(let i=0;i<n;i++){
  const a=first+i*length/n,b=first+(i+1)*length/n
  function strip(u,v,h,col,layer){quad(bypass(a,u,h),bypass(a,v,h),bypass(b,v,h),bypass(b,u,h),col,layer)}
  quad(bypass(a,-11,-.017),bypass(a,11,-.017),bypass(b,11,-.017),bypass(b,-11,-.017),dirt,-2)
  strip(-6,6,-.004,i%4?[.512,.537,.57]:[.49,.514,.55],0)
  for(const k of [-1,1]){
   const [x,,z]=bypass((a+b)/2,k*5.7)
   if(lanes.some(([fn,,X,,Z])=>fn===at&&(x-X)**2+(z-Z)**2<38))continue
   strip(k*5.33,k*5.5,.004,white,1)
   strip(k*5.55,k*6,.006,i%2?red:white,1);faces.at(-1).curb=true
  }
 }
 }
 for(let i=0;i<lapLength;i+=2){
 function band(a,b,y,col,layer=1){quad(at(i,a,y),at(i,b,y),at(i+2,b,y),at(i+2,a,y),col,layer)}
 band(-6,6,0,i%6? [.512,.537,.57]:[.49,.514,.55],0)
 if(!(i%6))quad(at(i,-6,.002),at(i,6,.002),at(i+.048,6,.002),at(i+.048,-6,.002),gray,1)
 for(let k of [-1,1]){
 if(curve===photo&&k===1){
  if(approach(i+1))continue
  if(i>=86&&i<=130||i>=598&&i<=632){
   const [x,,z]=at(i+1,5.7)
   if(lanes.some(([fn,,X,,Z])=>fn===bypass&&(x-X)**2+(z-Z)**2<46))continue
  }
 }
 band(k*5.33,k*5.5,.004,white);band(k*5.55,k*6,.006,i%4?red:white);faces.at(-1).curb=true
 let a=k*.8+1.6*Math.sin(i*.039)
 band(a,a+.19,.003,gray)
 
 if(i%40===0&&k===-1){
 if(!material){block(i,-8,0,.14,7,.14,dark);block(i,-8,7,.45,.55,2,[.99,1,1]);const [x,,z]=at(i,-8);objects.push(pole('latarnia',x,z,.08))}
 }
 }
 }
 for(let i=0;i<24;i++)for(let j=0;j<2;j++){
 let a=i*.5-6,b=a+.5,s=startLine+j*.5
 quad(at(s,a,.009),at(s,b,.009),at(s+.5,b,.009),at(s+.5,a,.009),(i+j)%2?white:dark,2)
 }
 for(let k of [-1,1])block(startLine,6.85*k,0,.45,5.9,.45,dark)
 block(startLine,0,5.4,14.4,1.1,.55,dark)
 for(let i=0;i<12;i++)block(startLine,i-5.5,5.32,.93,.1,.61,i%2?white:red)
 for(let i=0;i<7;i++){
 let s=curve===photo?96+i*9:687+i*9
 const side=curve===photo?-1:1
 block(s,15*side,0,7,4.35,8.92,gray);block(s,11.44*side,0,.15,3.55,7.6,dark)
 block(s,11.4*side,3.64,.2,.42,8.92,i%2?red:white)
 }
 // Short guard rails behind each flexible target, outside the 12 m road.
 for(const {s,side,span} of driftZones[lapLength]){
  if(span)continue
  const offset=side*7.15
  for(const u of [s+3,s+6,s+9])block(u,offset,0,.15,.79,.15,gray)
  for(const u of [s+4.5,s+7.5]){
   block(u,offset,.32,.21,.38,3.04,[.7,.76,.83])
   block(u,offset-side*.12,.42,.045,.15,2.4,[1,.32,.025])
   const [x,,z,yaw]=at(u,offset)
   objects.push(box('barierka',x,z,.24,3.04,yaw))
  }
 }
 const base=pos.length/3,trees=[],grass=[]
 // Keep the lightweight silhouettes for the software renderer.
 if(material){
  const tree=(x,z,h,seed)=>{
   trees.push([x,z,h,seed])
   for(let level=0;level<3;level++){
    const y=h*level*.22,r=h*(.24-.045*level)
    const ring=j=>[x+Math.cos(j*Math.PI/3+seed)*r,y,z+Math.sin(j*Math.PI/3+seed)*r]
    const tip=[x,y+h*.56,z]
    const light=.68+.21*level+.19*Math.sin(seed*57)
    for(let j=0;j<6;j++){
     pos.push(...ring(j),...ring(j+1),...tip)
     for(let v=0;v<3;v++)rgb.push(.043*light,.129*light,.099*light)
    }
   }
  }
  for(let i=0;i<320;i++){
   const a=i*2.39996,x=Math.cos(a),z=Math.sin(a)
   // Superellipse around both layouts, including the corners of the eastern loop.
   const k=Math.pow(x**8+z**8,-1/8)
   const R=k*(curve===photo?228:179),D=k*119
   tree(x*(R+8*Math.sin(i*9)),z*(D+7*Math.cos(i*13)),8+4*Math.sin(i*17),a)
  }
 }else for(let i=0;i<80;i++){
 let a=i*.39,h=6+Math.sin(7*i)*3,x=Math.cos(a)*(curve===photo?224:184),z=Math.sin(a)*(curve===photo?155:67)
 trees.push([x,z]);quad([x-4,0,z],[x+4,0,z],[x+1,h,z],[x-1,h,z],[.06,.12,.14],3)
 }
 // Elevated paint stays clear of the asphalt seams and outside the collision mesh.
 const pins=[],paintStart=pos.length/3
 // A separate finish stripe on the short course. Show only during a judged pass.
 const finishFaces=[]
 if(curve===photo)for(let i=0;i<20;i++)for(let j=0;j<2;j++){
  const a=i*.6-6,b=a+.6,s=sprintFinish+j*.6
  quad(bypass(s,a,.037),bypass(s,b,.037),bypass(s+.6,b,.037),bypass(s+.6,a,.037),(i+j)%2?[1,1,1]:[.015,.02,.04],2)
  faces.at(-1).finishStripe=true;finishFaces.push(faces.at(-1))
 }
 const mint=[.12,1,.67],gold=[1,.52,.025],ink=[.025,.04,.085],chalk=[.95,1,1]
 for(const zone of driftZones[lapLength]){
  const end=zone.line.length-1,paint=zone.span?[1,.035,.115]:mint
  const point=(i,d,h=.026)=>{
   const [x,z,n,m]=zone.line[i]
   return [x+n*d,h,z+m*d]
  }
  for(let i=0;i<end;i++){
   for(const d of [1.55,5.04])quad(point(i,d),point(i,d+.16),point(i+1,d+.16),point(i+1,d),paint,2)
   if(i%2===0)quad(point(i,4.35),point(i,4.8),point(i+1,4.25),point(i+1,3.8),paint,2)
  }
  for(const [i,j] of [[0,1],[end,end-1]]){
   const edge=d=>point(i,d).map((v,k)=>v*.88+point(j,d)[k]*.12)
   quad(point(i,1.55),point(i,5.2),edge(5.2),edge(1.55),paint,2)
  }
  if(zone.span){
   for(let i=6;i<end;i+=6)quad(point(i,1.55),point(i,5.2),point(i+1,5.2).map((v,k)=>v*.09+.91*point(i,5.2)[k]),point(i+1,1.55).map((v,k)=>v*.09+.91*point(i,1.55)[k]),paint,2)
   continue
  }
  const [x,z]=flagPoint(zone),[,,nx,nz]=zone.line[7],index=pos.length/3,start=faces.length
  const flag=(u,h,t=0)=>[x+nx*u+nz*t,h,z+nz*u-nx*t]
  for(const cross of [false,true]){
   const stem=(w,h)=>cross?flag(0,h,w):flag(w,h)
   quad(stem(-.055,0),stem(.055,0),stem(.055,1.95),stem(-.055,1.95),gold,3)
  }
  quad(flag(0,1.12),flag(1.15,1.32),flag(1.15,1.83),flag(0,1.96),gold,3)
  for(let a=0;a<4;a++)for(let b=0;b<2;b++){
   const tile=(u,h)=>flag(.09+.2*u,1.38+.2*h,.012*zone.side)
   quad(tile(a,b),tile(a+1,b),tile(a+1,b+1),tile(a,b+1),(a+b)%2?ink:chalk,4)
  }
  pins.push({index,start,end:faces.length,x,z,dx:nz*zone.side,dz:-nx*zone.side,hit:-10})
 }
 const stripes=new T.BufferGeometry()
 stripes.setAttribute('position',new T.Float32BufferAttribute(pos.splice(paintStart*3),3))
 stripes.setAttribute('color',new T.Float32BufferAttribute(rgb.splice(paintStart*3),3))
 function tapFlag(id,now){pins[id].hit=now}
 function animateFlags(now){
  for(const pin of pins){
   const age=now-pin.hit
   if(age>1.3&&!pin.moving)continue
   pin.moving=age<=1.3
   const bend=pin.moving?1.9*Math.sin(13*age)*Math.exp(-3.8*age):0
   let idx=pin.index-paintStart
   for(let i=pin.start;i<pin.end;i++){
    const face=faces[i]
    face.rest??=face.pts.map(p=>p.slice())
    for(let k=0;k<4;k++){
     const [a,h,b]=face.rest[k],d=h*Math.sin(bend)
     face.pts[k]=[a+pin.dx*d,h*Math.cos(bend),b+pin.dz*d]
    }
    if(mesh)for(const k of [0,1,2,0,2,3])stripes.attributes.position.setXYZ(idx++,...face.pts[k])
   }
   if(mesh)stripes.attributes.position.needsUpdate=true
  }
 }
 let mesh=null
 if(material){
 let geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;mesh.renderOrder=1 // after the car: hidden ground is not shaded
 const marks=new T.Mesh(stripes,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}))
 marks.frustumCulled=false;mesh.add(marks)
 for(let i=0;i<lapLength;i+=.57){
  for(const side of [-1,1]){
   const [x,,z]=at(i,side*(7.6+1.6*Math.sin(i*42)**2))
   if(lanes.some(([, ,X,,Z])=>(x-X)**2+(z-Z)**2<51))continue
   if(yard.some(([a,b,w,d])=>x>a-1&&x<a+w+1&&z>b-1&&z<b+d+1))continue
   grass.push([x,z,.24+.31*Math.sin(i*8)**2,i])
  }
 }
 forest(mesh,base,trees,false,grass)
 const board=document.createElement('canvas');board.width=1024;board.height=96
 const ctx=board.getContext('2d')
 ctx.fillStyle='#101419';ctx.fillRect(0,0,1024,96)
 ctx.fillStyle='white';ctx.font='italic 900 51px sans-serif'
 ctx.fillText('CLASSIC CUSTOMS',115,65)
 ctx.fillStyle='#ffae35';ctx.fillText('GARAGE  /  ZIOMEK',615,65,390)
 const map=new T.CanvasTexture(board);map.colorSpace=T.SRGBColorSpace
 const logo=new Image()
 logo.onload=()=>{ctx.drawImage(logo,8,2,92,92);map.needsUpdate=true}
 logo.src='../beta/ccg.png'
 const sign=new T.Mesh(new T.PlaneGeometry(19,1.78),new T.MeshBasicMaterial({map}))
 sign.position.set(-61,5.5,-87.83);mesh.add(sign)
 }
 // Bucket the actual paved triangles, including the apron, both links and the bypass.
 const grid=new Map(),cell=(x,z)=>Math.floor(x/8)+1024*Math.floor(z/8)
 function index(points,entry,pad=0){
  const xs=points.map(p=>p[0]),zs=points.map(p=>p[2])
  for(let i=Math.floor((Math.min(...xs)-pad)/8);i<=Math.floor((Math.max(...xs)+pad)/8);i++)
   for(let j=Math.floor((Math.min(...zs)-pad)/8);j<=Math.floor((Math.max(...zs)+pad)/8);j++){
    const k=i+j*1024
    if(!grid.has(k))grid.set(k,[])
    grid.get(k).push(entry)
   }
 }
 for(const f of faces)if(f.layer===0||f.layer===-2||f.curb)index(f.pts,f)
 for(const fn of curve===photo?[at,bypass]:[at]){
  for(let i=fn===at?0:first;i<(fn===at?lapLength:forkEnd);i+=1){
   const point=fn(i)
   index([point],{fn,i,point},6)
  }
 }
 function surface(x,z,withCurb=false){
  const list=grid.get(cell(x,z))
  let kind=2 // grass, sand or pavement
  if(!list)return kind
  for(const f of list){
   if(!f.pts)continue
   let pos=false,neg=false
   for(let i=0;i<4;i++){
    const a=f.pts[i],b=f.pts[(i+1)%4]
    const cross=(x-a[0])*(b[2]-a[2])-(z-a[2])*(b[0]-a[0])
    if(cross>.00001)pos=true
    if(cross<-.00001)neg=true
   }
   if(pos!==neg){
    if(f.curb){if(withCurb)return 3;continue}
    if(f.layer===0){if(!withCurb)return 0;kind=0}
    else if(kind===2)kind=1
   }
  }
  return kind
 }
 function rejoin(x,z){
  let nearest,best=5.8**2
  for(const e of grid.get(cell(x,z))||[]){
   if(!e.point)continue
   const d=(x-e.point[0])**2+(z-e.point[2])**2
   if(d<best){best=d;nearest=e}
  }
  if(!nearest)return
  const {fn,i}=nearest
  let q=i
  for(let j=0;j<6;j++){
   const [X,,Z,a]=fn(q)
   const along=(x-X)*Math.sin(a)-(z-Z)*Math.cos(a)
   if(Math.abs(along)<.001)break
   q+=along
  }
  const [X,,Z,a]=fn(q),u=(x-X)*Math.cos(a)+(z-Z)*Math.sin(a)
  const p=fn(q,u)
  if(Math.abs(u)>5.7||Math.hypot(p[0]-x,p[2]-z)>.015)return
  if(fn===bypass&&(q<first||q>forkEnd))return
  return [(q+lapLength)%lapLength,u,fn===bypass]
 }
 const ads=billboards(mesh,curve===photo,at)
 if(mesh)for(let i=0;i<lapLength;i+=40){const [x,,z,a]=at(i,-8);objects.push(prop(mesh,'latarnia',x,z,a))}
 let sprintOn=false
 const showSprint=on=>{
  sprintOn=on
  if(mesh)stripes.setDrawRange(on?0:finishFaces.length*6,Infinity)
 }
 showSprint(false)
 return {showSprint,tapFlag,animateFlags,arena:arena(mesh,objects,trees,ads,curve===photo),mesh,surface,rejoin,shuffle:ads.shuffle,paint(ctx,cam,W,H){
 let yaw=-cam.rotation.y,cs=Math.cos(yaw),sn=Math.sin(yaw),pitch=cam.rotation.x,cp=Math.cos(pitch),sp=Math.sin(pitch),F=H*.5/Math.tan(cam.fov*Math.PI/360)
 let sky=ctx.createLinearGradient(0,0,0,H*.51);sky.addColorStop(0,'#061327');sky.addColorStop(.7,'#405f87');sky.addColorStop(1,'#ffb48c')
 ctx.fillStyle=sky;ctx.fillRect(0,0,W,H)
 let hy=H*.5+F*Math.tan(pitch)
 ctx.fillStyle='#334826';ctx.fillRect(0,hy,W,H)
 let list=[]
 for(let face of faces){
 if(face.layer===-1||(!sprintOn&&face.finishStripe))continue
 let dx=face.x-cam.position.x,dz=face.z-cam.position.z,d=dx*sn-dz*cs
 if(d< -9||d>185||Math.abs(dx*cs+dz*sn)>d*W/F*.5+14)continue
 list.push({face,d})
 }
 ads.draw(ctx,cam,W,H,list,sn,cs)
 for(let {face,d,paintBoard} of list.sort((a,b)=>a.face.layer-b.face.layer||b.d-a.d)){
 if(paintBoard){paintBoard();continue}
 let arr=face.pts.map(([x,y,z])=>{
 x-=cam.position.x;z-=cam.position.z;y-=cam.position.y
 let depth=x*sn-z*cs
 return [x*cs+z*sn,y*cp-depth*sp,depth*cp+y*sp]
 })
 let pts=[]
 for(let i=0;i<4;i++){
 let a=arr[i],b=arr[(i+1)%4]
 if(a[2]>.1)pts.push(a)
 if((a[2]>.1)!=(b[2]>.1)){let t=(.1-a[2])/(b[2]-a[2]);pts.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),.1])}
 }
 if(pts.length<3)continue
 let fog=Math.min(.83,Math.max(0,d/180)),k=.64+.34*Math.exp(-Math.abs(d)/28)
 if(face.col[0]>.9)k=1
 ctx.fillStyle='rgb('+face.col.map((v,i)=>Math.round(v*k*(1-fog)*255+fog*[84,112,140][i])).join(',')+')'
 ctx.beginPath();for(let [x,y,z] of pts)ctx.lineTo(W/2+F*x/z,H/2-F*y/z)
 ctx.closePath();ctx.fill()
 if(face.layer===0){ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=1;ctx.stroke()}
 }
 }}
}
