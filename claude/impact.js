// Planar rigid contacts. World +Z is the back of a car at yaw zero.
const {sin,cos,abs,min,max,hypot,sign}=Math
const clip=(n,a,b)=>max(a,min(b,n))
export const box=(kind,x,z,w,l,a=0)=>({kind,x,z,w:w*.5,l:l*.5,a,c:cos(a),s:sin(a)})
export const pole=(kind,x,z,r)=>({kind,x,z,r})
export function contact(A,B){
 const dx=A.x-B.x,dz=A.z-B.z
 const u=dx*A.c+dz*A.s,v=dz*A.c-dx*A.s
 if(B.r){
  const ex=u-clip(u,-A.w,A.w),ez=v-clip(v,-A.l,A.l),d=hypot(ex,ez)
  if(d>=B.r)return
  let a=d?ex/d:0,b=d?ez/d:0,depth=B.r-d
  if(!d){
   if(A.w-abs(u)<A.l-abs(v)){a=sign(u)||1;depth+=A.w-abs(u)}
   else{b=sign(v)||1;depth+=A.l-abs(v)}
  }
  return {nx:a*A.c-b*A.s,nz:a*A.s+b*A.c,depth,x:clip(-u,-A.w,A.w),z:clip(-v,-A.l,A.l)}
 }
 let depth=Infinity,nx,nz
 for(const o of [A,B])for(const axis of [0,1]){
  const x=axis?-o.s:o.c,z=axis?o.c:o.s,d=x*dx+z*dz
  const projection=t=>t.w*abs(x*t.c+z*t.s)+t.l*abs(z*t.c-x*t.s)
  const overlap=projection(A)+projection(B)-abs(d)
  if(overlap<=0)return
  if(overlap<depth){depth=overlap;nx=x*(sign(d)||1);nz=z*(sign(d)||1)}
 }
 const a=nx*A.c+nz*A.s,b=nz*A.c-nx*A.s
 const cc=abs(A.c*B.c+A.s*B.s),ss=abs(A.c*B.s-A.s*B.c)
 const mid=(d,w,r)=>(max(-w,-d-r)+min(w,-d+r))*.5
 return {depth,nx,nz,x:abs(a)<.03?mid(u,A.w,B.w*cc+B.l*ss):-sign(a)*A.w,z:abs(b)<.03?mid(v,A.l,B.w*ss+B.l*cc):-sign(b)*A.l}
}
export function spatial(objects){
 const cells=new Map(),key=(x,z)=>Math.floor(x/10)+4096*Math.floor(z/10)
 for(const o of objects){
  const d=3+(o.r||hypot(o.w,o.l))
  for(let i=Math.floor((o.x-d)/10);i<=Math.floor((o.x+d)/10);i++)
   for(let j=Math.floor((o.z-d)/10);j<=Math.floor((o.z+d)/10);j++){
    const k=i+4096*j
    if(!cells.has(k))cells.set(k,[])
    cells.get(k).push(o)
   }
 }
 const empty=[]
 return (x,z)=>cells.get(key(x,z))||empty
}
export function damage(old,x,z,k,real=true){
 const d={...old},side=x<0?-1:1,front=z<0,end=abs(z)>1.65
 const corner=(front?0:1)+(side>0?2:0)
 const part=end?(front?'przód':'tył'):abs(z)>1?'błotnik':'drzwi'
 const key=part+(end?'':(x<0?' L':' P'))+(part==='błotnik'?(front?' przód':' tył'):'')
 d.zone=key
 d.zones={...d.zones,[key]:min(100,(d.zones?.[key]||0)+k)}
 d.dents=[...(d.dents||[]).slice(-11),[x,z,min(.53,.012+k*.005)]]
 d.total=min(100,(d.total||0)+k*.57)
 if(k>=12&&abs(z)>1.5){
  d.lamps=(d.lamps||0)|(1<<corner)
  if(abs(x)<.32&&k>22)d.lamps|=front?5:10
 }
 if(k>=22&&end)d.parts=(d.parts||0)|(front?1:2)
 if(k>=13&&abs(x)>.55&&z<.42&&!end)d.parts=(d.parts||0)|(side<0?4:8)
 if(real){
  if(k>=24&&abs(x)>.36&&abs(z)>.55){
   d.pull=clip((d.pull||0)+side*k*.0018,-.19,.19)
   d.bent=(d.bent||0)|(1<<corner)
   if(k>=48)d.flat=(d.flat||0)|(1<<corner)
  }
  if(front&&end&&k>=38)d.leak=true
  if(front&&end&&k>=52)d.turbo=true
  if(!front&&end&&k>=31)d.pipe=true
  if(k>=91||d.total>=100){d.dead=true;d.total=100}
 }
 return d
}
export function resolve(A,B,c,heading,mass,real){
 const hit=contact(A,B)
 if(!hit)return
 const {nx,nz,x,z,depth}=hit
 const angle=heading-c.slip,vel=c.speed*(c.reverse?-1:1)
 let vx=vel*sin(angle),vz=-vel*cos(angle)
 const approach=max(0,((B.vx||0)-vx)*nx+((B.vz||0)-vz)*nz)
 const soft=B.kind==='pachołek'||B.kind==='opony'
 const strength=soft?(B.kind==='opony'?.34:.025):B.kind==='latarnia'&&approach>8?.57:B.mobile?.57:1
 const impact=approach*3.6*strength*Math.sqrt(mass/1400)
 const cx=A.x+A.c*x-A.s*z,cz=A.z+A.s*x+A.c*z
 if(!soft){
  A.x+=nx*(depth+.002);A.z+=nz*(depth+.002)
 }
 if(approach>.01){
  const impulse=approach*strength*(1+min(.24,approach*.013))
  const drag=min(.26,.04*impulse/max(1,c.speed))
  vx=(vx+nx*impulse)*(1-drag);vz=(vz+nz*impulse)*(1-drag)
  const along=vx*A.s-vz*A.c
  c.reverse=along<0
  c.speed=min(48,hypot(vx,vz))
  c.slip=c.speed<.18?0:Math.atan2(-(vx*A.c+vz*A.s)*(c.reverse?-1:1),abs(along))
  if(c.speed<.18)c.speed=0
  const torque=x*(nz*A.c-nx*A.s)-z*(nx*A.c+nz*A.s)
  c.yaw=clip(c.yaw+torque*impulse*.18,-3,3)
  if(impact>8){c.circle=0;c.spinningInPlace=false;c.hold=0;c.armedForSpin=0}
 }
 return {impact,approach,x,z,cx,cz,nx,nz,kind:B.kind,soft,depth}
}
const cache=new Map()
export function read(key,def){try{return localStorage.getItem(key)??def}catch{return def}}
export function write(key,val){try{localStorage.setItem(key,val)}catch{}}
export function condition(id){
 if(!cache.has(id)){
  let d=null
  try{
   const data=JSON.parse(read('dryftem_damage_'+id,'null'))
   if(Array.isArray(data?.dents)&&data.dents.length<=12&&data.dents.every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)))d=data
  }catch{}
  cache.set(id,d)
 }
 return cache.get(id)
}
export function repair(id,d=null){
 cache.set(id,d);write('dryftem_damage_'+id,JSON.stringify(d))
}
export function summary(d){
 if(!d)return 'Auto sprawne'
 return [Math.round(d.total)+'% szkód',d.zone,d.lamps&&'lampy',d.parts&&'nadwozie',d.pull&&'geometria',d.flat&&'opona',d.turbo&&'turbo',d.pipe&&'wydech',d.leak&&'chłodnica',d.seized&&'silnik zatarty',d.dead&&'laweta'].filter(Boolean).join(' · ')
}
