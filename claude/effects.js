import * as T from './three.js'
const {abs,min,max,sin,cos,random,PI}=Math
export function film(camera,X,Z,yaw,s,portrait){
 let a,d,h,y
 if(s<1.85){a=PI-.55+s*.19;d=4.4-s*.41;h=.5+s*.16;y=.7}
 else if(s<3.12){a=.08*(s-2.6);d=3.48-(s-1.85)*.31;h=.62;y=.55}
 else{
  const k=min(1,(s-3.12)/3.35),u=k*k*(3-2*k)
  a=1.69*(1-u);d=5.1+u*.6;h=1.02+u*1.63;y=.74
 }
 if(portrait)d+=1.2
 const b=yaw+a
 camera.position.set(X-d*sin(b),h,Z+d*cos(b))
 camera.rotation.set(-Math.atan2(h-y,d-(s<3.12?2:0)),-b,0,'YXZ')
}
export function effects(scene,g,camera,cpu){
 // Cache soft, irregular billboards instead of constructing a gradient per puff per frame.
 const plumes=cpu?[]:Array.from({length:4},(_,i)=>{
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const ctx=canvas.getContext('2d')
  for(let j=0;j<13;j++){
   const a=j*2.4+i,r=j*2.45,x=64+cos(a)*r,y=64+sin(a)*r
   const mist=ctx.createRadialGradient(x,y,0,x,y,49-j*1.6)
   mist.addColorStop(0,'rgba(239,243,248,.46)')
   mist.addColorStop(1,'rgba(186,201,218,0)')
   ctx.fillStyle=mist;ctx.fillRect(0,0,128,128)
  }
  return canvas
 })
 let grit=[],kick=0
 let particles=[],marks=[],last=null,burn=0,emit=0,index=0
 const mat=new T.MeshBasicMaterial({color:0x101217,transparent:true,opacity:.58,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
 const strips=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),mat,900),tmp=new T.Object3D()
 strips.count=0;strips.frustumCulled=false
 if(!cpu)scene.add(strips)
 function reset(){grit=[];kick=0;particles=[];marks=[];last=null;burn=index=emit=strips.count=0}
 function update(dt,pose,c,quality,fire,rev){
  let [X,,Z,a]=pose
  burn=fire?.16:max(0,burn-dt)
  const slide=!c.sandMask&&(c.drifting||c.circle>.32||c.lock>.6&&c.speed>3)
  const p=[-1,1].map(side=>[X+.8*side*cos(a)-1.37*sin(a),Z+.8*side*sin(a)+1.37*cos(a)])
  const gone=c.lostTyres??c.fail?.bare??0,rubber=p.filter((q,i)=>!(gone&(i?8:2)))
  // Ballistic grains and a slower dust wake, emitted only at unpaved contact patches.
  kick-=dt
  if(c.sandMask&&c.speed>.45&&kick<=0){
   kick=.042/(1+.24*(quality||1))
   const speed=min(1,c.speed/17+.32*abs(c.slip)),dir=a-c.slip+(c.reverse?PI:0)
   for(let i=0;i<4;i++){
    if(!(c.sandMask&(1<<i)))continue
    const side=i%2?1:-1,back=i<2?1.37:-1.27
    const x=X+.8*side*cos(a)-back*sin(a),z=Z+.8*side*sin(a)+back*cos(a)
    for(let j=0;j<2+speed*(quality||1);j++){
     const out=side*(.65+random()*2.9),trail=(.7+random()*4)*speed
     grit.push({x,z,y:.07,age:0,dx:out*cos(a)-trail*sin(dir),dz:out*sin(a)+trail*cos(dir),
      vy:(1.3+random()*3.2)*(.42+.58*speed),dust:j===0,green:c.grass>.5&&j===1})
    }
   }
  }
  for(const b of grit){
   b.x+=b.dx*dt;b.z+=b.dz*dt;b.age+=dt
   b.y+=dt*(b.dust?.72:b.vy);b.vy-=dt*12
  }
  grit=grit.filter(b=>b.y>0&&b.age<.78)
  if(slide&&last){
   for(let j=0;j<2;j++){
    if(gone&(j?8:2))continue
    const [x,z]=last[j],[u,v]=p[j],d=Math.hypot(u-x,v-z)
    if(d>.018&&d<5){
     if(cpu){marks.push([x,z,u,v]);if(marks.length>420)marks.shift()}
     else{
      tmp.position.set((x+u)/2,.027,(z+v)/2);tmp.rotation.y=Math.atan2(u-x,v-z)
      tmp.scale.set(.205,1,d+.006);tmp.updateMatrix()
      strips.setMatrixAt(index,tmp.matrix);index=(index+1)%900;strips.count=min(900,strips.count+1);strips.instanceMatrix.needsUpdate=true
     }
    }
   }
  }
  last=slide?p:null
  emit-=dt
  if(quality&&(slide||rev||(!c.sandMask&&c.spin>.68&&c.gas>.5))&&emit<=0){
   emit=[0,.092,.058,.038,.026][quality]
   if(cpu){
    for(const [x,z] of rubber)particles.push({x,z,y:.22,age:0,dx:(random()-.5)*1.6,dz:(random()-.5)*1.4})
   }else{
    const wake=min(3,c.speed*.14),travel=a-c.slip
    const load=min(1,.32+abs(c.slip)*.78+c.lock*.3+c.circle*.4)
    for(const [x,z] of rubber)particles.push({x,z,y:.19,age:0,load,
     dx:sin(travel)*wake+(random()-.5)*2.1,dz:-cos(travel)*wake+(random()-.5)*2.1,
     sprite:plumes[Math.floor(random()*4)],rise:.5+random()*.72})
   }
  }
  for(const p of particles){p.x+=dt*(p.dx+min(1,p.age)*1.45);p.z+=dt*p.dz;p.y+=dt*(p.rise??.83);p.age+=dt}
  particles=particles.filter(p=>p.age<2.8)
 }
 const q=new T.Vector3()
 function project(x,y,z){
  q.set(x,y,z).applyMatrix4(camera.matrixWorldInverse)
  if(q.z>-.24)return null
  const r=-g.canvas.height*camera.projectionMatrix.elements[5]/(2*q.z)
  return [g.canvas.width*.5+q.x*r,g.canvas.height*.5-q.y*r,r]
 }
 function glow(p,r,color,alpha=1,ratio=1){
  if(!p)return
  let [x,y,k]=p,R=min(k*r,g.canvas.width)
  if(R<.2||x< -R||x>g.canvas.width+R||y< -R||y>g.canvas.height+R)return
  g.save();g.translate(x,y);g.scale(1,ratio);g.globalAlpha=alpha
  let grad=g.createRadialGradient(0,0,0,0,0,R)
  grad.addColorStop(0,color);grad.addColorStop(.33,color+'89');grad.addColorStop(1,color+'00')
  g.fillStyle=grad;g.fillRect(-R,-R,2*R,2*R);g.restore()
 }
 function paint(pose,c,police,weather,inside,sec,now,id,modern=false,precip=true,own=false,solid=false){
  const wetAir=weather==='rain'||weather==='thunder',darkAir=weather==='night'||weather==='thunder'
  const [X,,Z,a]=pose,W=g.canvas.width,H=g.canvas.height
  camera.updateMatrixWorld()
  const at=(u,y,v)=>project(X+cos(a)*u-sin(a)*v,y,Z+sin(a)*u+cos(a)*v)
  const view=(camera.position.z-Z)*cos(a)-(camera.position.x-X)*sin(a)
  if(cpu){
   g.strokeStyle='#090c1588'
   for(let [x,z,u,v] of marks){
    let A=project(x,.02,z),B=project(u,.02,v)
    if(!A||!B||A[2]>H*.42||B[2]>H*.42)continue
    g.lineWidth=max(1,A[2]*.17);g.beginPath();g.moveTo(A[0],A[1]);g.lineTo(B[0],B[1]);g.stroke()
   }
  }
  if(!inside){
   const rear=id===5||id===0||id===4||id===6?2.08:id===3?2.41:2.37
   g.globalCompositeOperation='lighter'
   for(const side of [-1,1]){
    // A smashed lamp gives no light: bits 1, 2 are front and rear left, 4, 8 right.
    const broken=(c.crash?.lamps||0)>>(side<0?0:2)
    if(view>1.8){
     if(!own&&!(broken&2)&&(darkAir||c.brake>.1))glow(at(side*(id===5?.691:.60),id===5?.70:.65,rear),.54,'#ff240c',c.brake>.1?.88:.38,.51)
     if(c.reverse)glow(at(side*(id===5?.691:.466),.74,rear),.27,'#ebfaff',.82)
     if(burn&& (side<0||id===1||id===2)){
      const reach=burn*(c.setup?.turbo?5:3.4),h=.18+(c.setup?.height||0)/100
      for(let j=0;j<7;j++){
       const f=j/7
       glow(at(side*.53,h+.055*f*sin(now*94+j),rear+.06+f*reach),.15*(1-f)+.045,j<2?'#8aaaff':j<4?'#ffe486':'#ff580d',.94-f*.4)
      }
      glow(at(side*.53,h,rear+.19),.51,'#ff4a00',.99,.64);glow(at(side*.53,h,rear+.27),.21,'#fff6b0',.98)
     }
    }
    if(!own&&!(broken&1)&&darkAir&&view< -1.65&&(sec<0||sec>.8)){
     glow(at(side*.55,.66,-2.14),.85,'#d7eaff',.86)
     glow(at(side*.55,.66,-2.14),1.25,'#cfefff',.45,.048)
    }
   }
   g.globalCompositeOperation='source-over'
   for(const b of solid?[]:grit){
    const hit=project(b.x,b.y,b.z)
    if(!hit)continue
    const [x,y,k]=hit
    if(k>H*.83)continue
    const wet=wetAir,fade=1-b.age/.78
    if(b.dust){
     glow(hit,.33+b.age*1.55,wet?'#342315':'#5c412a',fade*(wet?.19:.45),.72)
    }else{
     const r=min(5,max(1,k*(wet?.044:.028)))
     g.globalAlpha=fade
     g.fillStyle=b.green?'#455022':wet?'#241911':'#392819'
     g.fillRect(x,y,r,r*1.28)
    }
   }
   g.globalAlpha=1
   for(const p of own||solid?[]:particles){
    const screen=project(p.x,p.y,p.z)
    if(cpu){glow(screen,.35+p.age*.96,'#e4edf4',.43*(1-p.age/2.8));continue}
    if(!screen)continue
    const [x,y,k]=screen,r=k*(.43+p.age*(.95+.64*p.load))
    if(x<-r||y<-r||x>W+r||y>H+r)continue
    const fade=min(1,H/(k*3))*(1-p.age/2.8)
    const density=wetAir?.105:darkAir?.14:.23
    g.globalAlpha=density*p.load*fade
    if(modern){
     g.save()
     g.translate(x+sin(p.age*2+p.x)*r*.15,y)
     g.rotate(sin(p.z)*p.age*.41)
     g.drawImage(p.sprite,-r,-r*.8,r*2,r*1.6)
     if(weather==='sunset'||darkAir){
      g.globalCompositeOperation='lighter'
      glow([0,0,k],r*.72/k,weather==='sunset'?'#ffaf5d':'#ed4738',.065*fade)
     }
     g.restore()
    }else g.drawImage(p.sprite,x-r,y-r*.8,r*2,r*1.6)
   }
   g.globalAlpha=1
  }
  // SUDETY 2.0 draws the lamps, snow and smoke in 3D.
  if(own)return
  if(police){
   const color=police.red?'#ff1624':'#168aff',p=police.car.position
   glow(project(p.x,1.56,p.z),1.45,color,.76)
   glow(project(p.x,.06,p.z),5,color,.4,.32)
   g.fillStyle=color;g.globalAlpha=min(.14,1.1/max(1,police.gap));g.fillRect(0,0,W,H);g.globalAlpha=1
  }
  if(weather==='fog'||weather==='sunset'){
   const f=g.createLinearGradient(0,0,0,H)
   f.addColorStop(0,weather==='fog'?'#d3dfea9a':'#fe772627');f.addColorStop(.42,weather==='fog'?'#d7dfeaa8':'#ff903b2e');f.addColorStop(1,'#00000000')
   g.fillStyle=f;g.fillRect(0,0,W,H)
  }
  if((wetAir&&!modern)||(weather==='snow'&&(!modern||precip))){
   let rain=wetAir;g.strokeStyle=rain?'#c5e8ff68':'#ffffffae';g.lineWidth=rain?1:2;g.beginPath()
   for(let i=0;i<190;i++){const y=((i*.2783+now*(rain?1.6:.23)*(1+i%4*.18))%1)*H,x=((i*.61803+1+sin(now+i)*.04)%1)*W
    g.moveTo(x,y);g.lineTo(x+(rain?-5:1),y+(rain?17:2))}
   g.stroke()
  }
 }
 return {reset,update,paint,strips}
}
