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
export let lapLength=720
let curve,scale
export function useOriginal(enabled){
 lapLength=enabled?920:720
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
export function mapDraw(canvas,s,offset=0,heading=0,free=null,short=false){
 let c=canvas.getContext('2d')
 c.clearRect(0,0,600,154);c.lineJoin=c.lineCap='round'
 const factor=curve===photo?.208:.675
 const plot=(x,z)=>curve===photo?[300+(x-23)*factor/scale,76+(z+23)*factor/scale]:[300+x*factor/scale,76+z*factor/scale]
 function point(i,u=0){let [x,,z]=at(i,u);return plot(x,z)}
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
 c.beginPath();for(let i=0;i<s%lapLength;i+=2)c.lineTo(...(short&&i>=first?plot(...xz(i)):point(i)))
 function xz(i){const [x,,z]=bypass(i);return [x,z]}
 c.lineTo(...(short?plot(...xz(s)):point(s)));c.strokeStyle='#ffae30';c.stroke()
 let [x,y]=point(0);c.fillStyle='#ffb749';c.fillRect(x-3,y-14,6,28)
 const pose=short?bypass(s,offset):free
 c.save();c.translate(...(pose?plot(pose[0],pose[2]):point(s,offset)));c.rotate((pose?pose[3]:at(s)[3])+heading)
 c.beginPath();c.moveTo(0,-16);c.lineTo(10,11);c.lineTo(0,7);c.lineTo(-10,11);c.closePath();c.fillStyle='#ff4929';c.fill();c.strokeStyle='white';c.lineWidth=4;c.stroke();c.restore()
}
export function circuit(material){
 const faces=[],pos=[],rgb=[],red=[.94,.115,.08],white=[.92,.94,.98],dark=[.088,.107,.144],gray=[.365,.401,.46]
 function quad(a,b,c,d,col,layer=0){
 let pts=[a,b,c,d].map(p=>p.slice(0,3))
 for(let i of [0,1,2,0,2,3]){pos.push(...pts[i]);rgb.push(...col)}
 faces.push({pts,col,layer,x:(a[0]+c[0])/2,z:(a[2]+c[2])/2})
 }
 function block(s,u,y,w,h,l,col){
 let p=(a,b,c)=>at(s+a*l/2,u+b*w/2,y+c*h)
 for(let i of [-1,1]){
 quad(p(i,-1,0),p(i,1,0),p(i,1,1),p(i,-1,1),col,3)
 quad(p(-1,i,0),p(1,i,0),p(1,i,1),p(-1,i,1),col,3)
 }
 quad(p(-1,-1,1),p(-1,1,1),p(1,1,1),p(1,-1,1),col,3)
 }
 quad([-235,-.05,-175],[235,-.05,-175],[235,-.05,175],[-235,-.05,175],[.125,.22,.186],-1)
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
  strip(-6,6,-.004,i%4?[.512,.537,.57]:[.49,.514,.55],0)
  for(const k of [-1,1]){
   const [x,,z]=bypass((a+b)/2,k*5.7)
   if(lanes.some(([fn,,X,,Z])=>fn===at&&(x-X)**2+(z-Z)**2<38))continue
   strip(k*5.33,k*5.5,.004,white,1)
   strip(k*5.55,k*6,.006,i%2?red:white,1)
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
 band(k*5.33,k*5.5,.004,white);band(k*5.55,k*6,.006,i%4?red:white)
 let a=k*.8+1.6*Math.sin(i*.039)
 band(a,a+.19,.003,gray)
 if(i%10===0){
 block(i,k*6.38,0,.32,.49,.32,[1.6,.33,.06]);block(i,k*6.38,.49,.22,.14,.22,white)
 }
 if(i%40===0&&k===-1){
 block(i,-8,0,.14,7,.14,dark);block(i,-8,7,.45,.55,2,[.99,1,1])
 }
 }
 }
 for(let i=0;i<24;i++)for(let j=0;j<2;j++){
 let a=i*.5-6,b=a+.5,s=j*.5
 quad(at(s,a,.009),at(s,b,.009),at(s+.5,b,.009),at(s+.5,a,.009),(i+j)%2?white:dark,2)
 }
 for(let k of [-1,1])block(0,6.85*k,0,.45,5.9,.45,dark)
 block(0,0,5.4,14.4,1.1,.55,dark)
 for(let i=0;i<12;i++)block(0,i-5.5,5.32,.93,.1,.61,i%2?white:red)
 for(let i=0;i<7;i++){
 let s=curve===photo?96+i*9:687+i*9
 const side=curve===photo?-1:1
 block(s,15*side,0,7,4.35,8.92,gray);block(s,11.44*side,0,.15,3.55,7.6,dark)
 block(s,11.4*side,3.64,.2,.42,8.92,i%2?red:white)
 }
 // Keep the lightweight silhouettes for the software renderer.
 if(material){
  const tree=(x,z,h,seed)=>{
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
   const R=k*(curve===photo?228:179),D=k*(curve===photo?112:70)
   tree(x*(R+8*Math.sin(i*9)),z*(D+7*Math.cos(i*13)),8+4*Math.sin(i*17),a)
  }
 }else for(let i=0;i<80;i++){
 let a=i*.39,h=6+Math.sin(7*i)*3,x=Math.cos(a)*(curve===photo?224:184),z=Math.sin(a)*(curve===photo?155:67)
 quad([x-4,0,z],[x+4,0,z],[x+1,h,z],[x-1,h,z],[.06,.12,.14],3)
 }
 let mesh=null
 if(material){
 let geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 mesh=new T.Mesh(geo,material)
 }
 return {mesh,paint(ctx,cam,W,H){
 let yaw=-cam.rotation.y,cs=Math.cos(yaw),sn=Math.sin(yaw),pitch=cam.rotation.x,cp=Math.cos(pitch),sp=Math.sin(pitch),F=H*.5/Math.tan(cam.fov*Math.PI/360)
 let sky=ctx.createLinearGradient(0,0,0,H*.51);sky.addColorStop(0,'#061327');sky.addColorStop(.7,'#405f87');sky.addColorStop(1,'#ffb48c')
 ctx.fillStyle=sky;ctx.fillRect(0,0,W,H)
 let hy=H*.5+F*Math.tan(pitch)
 ctx.fillStyle='#223c39';ctx.fillRect(0,hy,W,H)
 let list=[]
 for(let face of faces){
 if(face.layer<0)continue
 let dx=face.x-cam.position.x,dz=face.z-cam.position.z,d=dx*sn-dz*cs
 if(d< -9||d>185||Math.abs(dx*cs+dz*sn)>d*W/F*.5+14)continue
 list.push({face,d})
 }
 for(let {face,d} of list.sort((a,b)=>a.face.layer-b.face.layer||b.d-a.d)){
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
