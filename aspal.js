import * as T from './three.js'
// Reference points read by eye from the venue diagram. Distances along the closed spline are in metres.
const pts=[[740,560],[586,560],[388,554],[350,548],[308,520],[259,498],[220,506],[176,529],[125,534],[88,515],[74,479],[87,443],[119,432],[181,462],[264,432],[304,449],[348,484],[383,491],[430,443],[465,444],[530,490],[567,495],[604,470],[635,431],[684,411],[757,405],[871,405],[900,413],[906,446],[906,523],[897,552],[862,560]]
// Centreline traced in the supplied ASPAL Tomaszowo artwork, clockwise from the lower straight.
const original=[
 [1530,1149],[1280,1149],[1030,1143],[820,1135],[749,1131],[710,1118],
 [663,1076],[600,1037],[535,1020],[475,1028],[403,1069],[338,1094],[278,1099],
 [222,1087],[178,1054],[154,1007],[154,951],[173,911],[206,888],[252,885],
 [297,902],[343,932],[389,947],[440,933],[491,902],[543,884],[596,895],
 [650,933],[708,985],[758,1008],[804,1000],[839,963],[878,915],[920,900],
 [967,914],[1021,959],[1077,1002],[1131,1022],[1186,1007],[1233,968],[1276,912],
 [1317,885],[1364,866],[1448,832],[1540,827],[1710,826],[1794,828],
 [1831,841],[1852,872],[1855,930],[1855,1048],[1849,1101],[1825,1137],[1782,1149]
]
function spline(points,cx,cy,closed=true){
 const path=new T.CatmullRomCurve3(points.map(([x,y])=>new T.Vector3(x-cx,0,y-cy)),closed)
 path.arcLengthDivisions=6000
 return path
}
const classic=spline(pts,490,490),photo=spline(original,1004,987)
const link=spline([[1317,885],[1360,904],[1393,955],[1401,1015],[1384,1064],[1348,1091],[1294,1103],[1242,1102],[1170,1128],[1090,1145]],1004,987,false)
let curve,scale
export function useOriginal(enabled){
 curve=enabled?photo:classic
 scale=720/curve.getLength()
}
useOriginal(false)
export function at(s,u=0,y=0){
 const t=((s%720)+720)%720/720,p=curve.getPointAt(t).multiplyScalar(scale),f=curve.getTangentAt(t)
 return [p.x-u*f.z,y,p.z+u*f.x,Math.atan2(f.x,-f.z)]
}
export function delta(a,b){return Math.atan2(Math.sin(a-b),Math.cos(a-b))}
export function mapDraw(canvas,s,offset=0,heading=0){
 let c=canvas.getContext('2d')
 c.clearRect(0,0,600,154);c.lineJoin=c.lineCap='round'
 const factor=curve===photo?.318:.675
 function point(i,u=0){let [x,,z]=at(i,u);return [300+x*factor/scale,76+z*factor/scale]}
 if(curve===photo){
  c.fillStyle='#455366';c.fillRect(441,37,103,77)
  c.beginPath()
  for(let i=0;i<=36;i++){const p=link.getPointAt(i/36);c.lineTo(300+p.x*factor,76+p.z*factor)}
  c.strokeStyle='#77889f';c.lineWidth=9;c.stroke()
 }
 c.beginPath()
 for(let i=0;i<=720;i+=2)c.lineTo(...point(i))
 c.closePath();c.strokeStyle='#657790';c.lineWidth=13;c.stroke()
 c.strokeStyle='#e3ecff';c.lineWidth=7;c.stroke()
 c.beginPath();for(let i=0;i<s%720;i+=2)c.lineTo(...point(i))
 c.lineTo(...point(s));c.strokeStyle='#ffae30';c.stroke()
 let [x,y]=point(0);c.fillStyle='#ffb749';c.fillRect(x-3,y-14,6,28)
 c.save();c.translate(...point(s,offset));c.rotate(at(s)[3]+heading)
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
 // Infield service apron and connector. The timed line stays on the outer loop.
 const pt=(x,z,h=-.017)=>[(x-1004)*scale,h,(z-987)*scale]
 quad(pt(1451,862),pt(1778,862),pt(1778,1105),pt(1451,1105),[.39,.42,.46],0)
 for(let i=0;i<2;i++){
  const z=890+i*160
  quad(pt(1775,z),pt(1825,z),pt(1825,z+26),pt(1775,z+26),gray,0)
 }
 function spur(i,side){
  const p=link.getPointAt(i/48),f=link.getTangentAt(i/48)
  return [p.x*scale-side*f.z,-.012,p.z*scale+side*f.x]
 }
 for(let i=0;i<48;i++)quad(spur(i,-5.7),spur(i,5.7),spur(i+1,5.7),spur(i+1,-5.7),gray,0)
 for(let i=0;i<9;i++){
  const x=1470+32*i
  quad(pt(x,883,-.01),pt(x+1.4,883,-.01),pt(x+1.4,954,-.01),pt(x,954,-.01),white,1)
 }
 }
 for(let i=0;i<720;i+=2){
 function band(a,b,y,col,layer=1){quad(at(i,a,y),at(i,b,y),at(i+2,b,y),at(i+2,a,y),col,layer)}
 band(-6,6,0,i%6? [.512,.537,.57]:[.49,.514,.55],0)
 if(!(i%6))quad(at(i,-6,.002),at(i,6,.002),at(i+.048,6,.002),at(i+.048,-6,.002),gray,1)
 for(let k of [-1,1]){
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
 let s=687+i*9
 block(s,15,0,7,4.35,8.92,gray);block(s,11.44,0,.15,3.55,7.6,dark)
 block(s,11.4,3.64,.2,.42,8.92,i%2?red:white)
 }
 for(let i=0;i<80;i++){
 let a=i*.39,h=6+Math.sin(7*i)*3,x=Math.cos(a)*184,z=Math.sin(a)*67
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
