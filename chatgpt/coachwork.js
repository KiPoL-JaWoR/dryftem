import {teamKit} from './team.js?v=76e955e10d'
import * as T from './three.js'
const {abs,sin,cos,sqrt,PI,min,max,exp}=Math
const mix=(a,b,t)=>a+(b-a)*t
// Garage bodywork. Coordinates follow the same wheel centres and suspension
// as the driving model. Each glasshouse has its own longitudinal stations.
export function coachwork({model,body,windows,lights,paint,glass,rubber,silver,sticker,rear,wheels,lamps}){
 const {golf,coupe,wagon,turbo}=model,e46=coupe||turbo
 const plate=body.children.find(o=>o.material.map&&o!==sticker&&o.position.y<.65&&o.position.z>rear)
 for(const group of [body,windows,lights]){
  for(const part of [...group.children]){
   if(part===plate||part===sticker)continue
   group.remove(part);part.geometry.dispose();part.material.map?.dispose()
  }
 }
 const mat=(color,metalness=.1,roughness=.34)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const seal=mat(0x101419),chrome=mat(0xb9c6d1,.72,.24),lens=mat(0x33404b,.46,.17)
 const glow=c=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.12,roughness:.18})
 const ruby=glow(0xb00610),amber=glow(0xf58a18),ice=glow(0xe4f6ff),red=lamps?.red??glow(0xfa1720)
 const head=lamps?.white??ice,back=lamps?.reverse??ice
 paint.userData.enamel=true
 glass.userData.window=true
 glass.opacity=.89;glass.color.set(0x142334);glass.depthWrite=true
 function mesh(geo,m,x=0,y=0,z=0){
  const o=new T.Mesh(geo,m);o.position.set(x,y,z);(m===glass?windows:body).add(o);return o
 }
 function surface(m,n,k,point,reverse=false){
  const pos=[],index=[]
  for(let i=0;i<=n;i++)for(let j=0;j<=k;j++){
   pos.push(...point(i/n,j/k,i,j))
   if(i&&j){const a=i*(k+1)+j;index.push(a-k-2,a-1,a,a-k-2,a,a-k-1)}
  }
  if(reverse)for(let i=0;i<index.length;i+=3){const a=index[i];index[i]=index[i+1];index[i+1]=a}
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(index);geo.computeVertexNormals()
  m.side=T.DoubleSide;return mesh(geo,m)
 }
 function round(m,x,y,z,w,h,d,r=.015){
  const a=w/2,b=h/2,c=d/2
  r=min(a,b,c,r)
  const geo=new T.BoxGeometry(w,h,d,6,6,4),p=geo.attributes.position,n=geo.attributes.normal
  const v=new T.Vector3(),q=new T.Vector3()
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i)
   // Concentrate the subdivisions at the bevel, not across the flat faces.
   const edge=(x,t)=>Math.sign(x)*max(0,t-r+abs(x)*r/t)
   v.set(edge(v.x,a),edge(v.y,b),edge(v.z,c))
   q.set(max(r-a,min(a-r,v.x)),max(r-b,min(b-r,v.y)),max(r-c,min(c-r,v.z)))
   v.sub(q).normalize();n.setXYZ(i,v.x,v.y,v.z)
   q.addScaledVector(v,r);p.setXYZ(i,q.x,q.y,q.z)
  }
  return mesh(geo,m,x,y,z)
 }
 function rod(m,a,b,r){
  const p=new T.Vector3(...a),q=new T.Vector3(...b),mid=p.clone().lerp(q,.5)
  const o=mesh(new T.CylinderGeometry(r,r,p.distanceTo(q),8),m,...mid.toArray())
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q.sub(p).normalize())
 }
 function line(m,points,r=.006){
  for(let j=1;j<points.length;j++)rod(m,points[j-1],points[j],r)
 }
 function disc(m,x,y,z,r,depth=.014){
  const o=mesh(new T.CylinderGeometry(r,r,depth,32),m,x,y,z);o.rotation.x=PI/2;return o
 }
 const front=golf?-2.063:coupe?-2.154:-2.119
 const width=golf?.871:e46?.894:.867
 const belt=golf?.91:e46?.934:.895
 const radius=golf?.29:e46?.229:.168
 const [start,wind,roof,top,base,post]=golf?[-1.137,-.39,1.416,1.765,2.016,.13]:
 wagon?[-1.026,-.355,1.401,1.957,2.248,.135]:
 coupe?[-1.11,-.31,1.312,.837,1.797,.492]:
 turbo?[-1.124,-.327,1.351,1.24,1.983,.484]:
 [-1.035,-.345,1.337,1.101,1.894,.431]
 const nose=front+radius,tail=rear-radius
 const swell=z=>.024*exp(-((z+1.33)**2)/.19)+.029*exp(-((z-1.37)**2)/.2)
 const shoulder=z=>belt-.092*max(0,(start-z)/(start-nose))**1.45+.011*sin(1.7*z)
 const side=(y,z)=>width+swell(z)-.045*((y-.54)/.45)**2
 const xs=(z,y)=>side(y,z)+(golf?.011:0)*sin(PI*(y-.16)/.8)
 const flat=.153,arch=.384
 const sections=[nose]
 for(const centre of [-1.33,1.37]){
  const lo=centre-arch,hi=centre+arch
  const first=sections.at(-1)
  for(let i=1;i<=12;i++)sections.push(mix(first,lo,i/12))
  for(let j=1;j<=36;j++)sections.push(centre-arch*cos(PI*j/36))
  sections.push(hi+.001)
 }
 const last=sections.at(-1)
 for(let i=1;i<=8;i++)sections.push(mix(last,tail,i/8))
 const bottom=z=>{
  if(model.team&&z< -1.33)return Math.max(.542,.322+sqrt(max(0,arch*arch-(z+1.33)**2)))
  const d=min(abs(z+1.33),abs(z-1.37))
  return d>arch+.000001?flat:.322+sqrt(max(0,arch*arch-d*d))
 }
 const deck=(u,z)=>shoulder(z)+.034*(1-u*u)-.015*u**12
 for(const s of [-1,1]){
  // Roll the outer skin over a proper opening and inwards into the wheel well.
  // The grid faces -X. Reverse the right flank so both sides face out
  // and double-sided lighting respects the hand-smoothed normals below.
  const flank=surface(paint,sections.length-1,13,(u,v,i,j)=>{
   const z=sections[i],y0=bottom(z),h=shoulder(z)
   const datum=min(.715,h-.079)
   const y=j<=7?mix(y0,datum,j/7):j===13?h-.015:mix(datum,h-.04,(j-7)/5)
   return [s*(xs(z,y)-(j===13?.031:0)),y,z]
  },s>0)
  // Keep the side-panel highlight continuous where rows converge at the arch.
  const {position,normal}=flank.geometry.attributes
  for(let i=0;i<position.count;i++){
   const y=position.getY(i),z=position.getZ(i),j=i%14
   const dy=(xs(z,y+.004)-xs(z,y-.004))/.008
   const dz=(xs(z+.004,y)-xs(z-.004,y))/.008
   const N=new T.Vector3(s,-dy+(j===13?1.8:j===12?.38:0),-dz).normalize()
   normal.setXYZ(i,N.x,N.y,N.z)
  }
  for(const centre of [-1.33,1.37]){
   if(model.team&&centre<0){
    for(const [material,r] of [[rubber,arch],[paint,arch+.038]]){
     surface(material,36,3,(u,v)=>{
      const a=.615+u*(PI-.615),radius=material===rubber?r:r-.038*(1-v)
      const y=.322+radius*sin(a),z=centre-radius*cos(a)
      return [s*(material===rubber?mix(xs(z,y),.51,v):xs(z,y)+.004+.014*sin(PI*v)),y,z]
     })
    }
    continue
   }
   surface(rubber,38,1,(u,v,i)=>{
    const a=PI*max(0,min(1,(i-1)/36)),z=centre-arch*cos(a),y=i===0||i===38?flat:.322+arch*sin(a)
    return [s*mix(xs(z,y),.51,v),y,z]
   })
   surface(paint,36,3,(u,v)=>{
    const r=arch+.038*v,y=.322+r*sin(PI*u),z=centre-r*cos(PI*u)
    return [s*(xs(z,y)+.004+.014*sin(PI*v)),y,z]
   })
  }
  round(paint,s*(width-.022),.172,.02,.092,.091,1.917,.032)
  round(seal,s*(width-.016),.132,.02,.085,.023,1.94)
  if(!model.team)for(const [a,b] of [[nose,-1.72],[-.936,.976],[1.767,tail]]){
   if(b<=a)continue
   surface(golf||!coupe?seal:paint,18,5,(u,v)=>{
    const z=mix(a,b,u),y=.438+.048*v+.015*z
    return [s*(xs(z,y)+.004+.011*sin(v*PI)),y,z]
   })
  }
  const doors=golf||wagon?[post,1.121]:[post]
  for(const z of [-.807,...doors]){
   line(seal,Array.from({length:13},(_,i)=>{
    const t=i/12,b=z-(z>1?.173:.017)*sin(t*PI/2),y=mix(shoulder(z)-.026,z>1?.477:.225,t)
    return [s*(xs(b,y)+.003),y,b]
   }),.004)
  }
  for(const z of doors){
   const handle=z-(z>1?.221:.153)
   round(golf?paint:seal,s*(xs(handle,.76)+.012),.76,handle,.026,.043,.166,.012)
  }
  round(amber,s*(width+.012),.692,-.913,.016,.028,.083)
 }
 // Radiused corners joining the two flanks. Ends taper into the hood and boot.
 for(const sign of [-1,1]){
  const z=sign<0?nose:tail
  function endAt(u,v){
   const a=abs(u),angle=max(0,(a-.655)/.345)*PI/2
   const h=shoulder(z),y=mix(model.team&&sign<0?.542:flat,h-.015,v)
   const w=xs(z,y)-.031*v**16
   const x=(w-radius)*min(1,a/.655)+radius*sin(angle)
   const bulge=radius*cos(angle)-(.025*(1-v)**6+.041*v**9+.014*a*a)*cos(angle)
   return [Math.sign(u)*x,y,z+sign*bulge]
  }
  surface(paint,64,16,(u,v)=>endAt(u*2-1,v))
  surface(paint,64,5,(u,v)=>{
   const [x,y,b]=endAt(2*u-1,1),t=x/(xs(z,y)-.031)
   return [x,mix(y,deck(t,z),v),mix(b,z,v)]
  })
 }
 surface(paint,52,24,(t,u)=>{
  const z=mix(nose,tail,t),x=u*2-1
  return [x*(xs(z,shoulder(z)-.015)-.031),deck(x,z),z]
 })
 // A bowed windscreen, tumblehome, sloping rear glass and a crowned roof.
 function cab(t){return [mix(width-.078,.645,t)+.019*sin(t*PI),mix(belt-.008,roof,t),mix(start,wind,t)-.046*sin(t*PI),mix(base,top,t)+.042*sin(t*PI)]}
 const edge=(t,z)=>{const [w,,a,b]=cab(t);return w+.026*sin(PI*(z-a)/(b-a))}
 for(const dir of [-1,1]){
  function pane(t,u){
   const [w,y,a,b]=cab(t)
   return [u*w,y,(dir<0?a:b)+dir*.061*(1-u*u)]
  }
  surface(glass,18,22,(t,u)=>pane(t,u*2-1))
  for(const t of [.073,.977])line(seal,Array.from({length:21},(_,j)=>pane(t,j/10-1)),.012)
 }
 for(const s of [-1,1]){
  function strip(m,left,right,offset=0){
   surface(m,19,10,(t,u)=>{
    const [,y,a,b]=cab(t),z=mix(left(t,a,b),right(t,a,b),u)
    return [s*(edge(t,z)+offset),y,z]
   })
  }
  const A=(t,a)=>a,C=(t,a,b)=>b
  const rearWindow=(t,a,b)=>b-(golf?.291:wagon?.209:.206)-(!wagon&&!golf?.33*(1-t)**6:0)
  strip(glass,A,C)
  strip(paint,(t,a)=>a-.017,(t,a)=>a+.068,.009)
  strip(paint,rearWindow,(t,a,b)=>b+.02,.011)
  for(const z of wagon||golf?[post,1.12]:[post])strip(seal,t=>z-.055+.038*t,t=>z+.03+.038*t,.008)
  
  // Close the gap between the curved sill and the lower edge of the glass.
  surface(paint,36,3,(u,v)=>{
   const [,y,a,b]=cab(.07),z=mix(a,b,u)
   return [s*mix(edge(.07,z)+.005,xs(z,shoulder(z)-.015)-.031,v),mix(y,shoulder(z)-.019,v),z]
  })
  for(const t of [.07,.981]){
   const [,y,a,b]=cab(t)
   line(seal,Array.from({length:21},(_,i)=>{const z=mix(a,b,i/20);return [s*(edge(t,z)+.011),y,z]}),.014)
  }
  line(seal,Array.from({length:17},(_,j)=>{const t=j/16,[,y,a,b]=cab(t),z=rearWindow(t,a,b);return [s*(edge(t,z)+.014),y,z]}),.01)
  surface(paint,18,4,(t,u)=>{
   const [w,y,a,b]=cab(t)
   return [s*(w+.012-u*.018),y,a-.018-u*.021]
  })
  surface(paint,24,4,(u,t)=>{
   const z=mix(wind-.058,top+.058,u)
   return [s*mix(.643,.661,t),roof-.026+t*.018,z]
  })
  rod(seal,[s*.771,belt+.054,-.777],[s*.934,belt+.098,-.77],.034)
  const mirror=mesh(new T.SphereGeometry(1,18,12),paint,s*.943,belt+.119,-.752)
  mirror.scale.set(.121,.064,.089)
  round(lens,s*.946,belt+.12,-.688,.17,.082,.021)
  if(wagon){
   rod(seal,[s*.528,roof+.1,-.12],[s*.528,roof+.1,1.862],.023)
   for(const z of [-.12,.84,1.86])rod(seal,[s*.528,roof,z],[s*.528,roof+.093,z],.024)
  }
 }
 surface(paint,24,28,(t,u)=>{
  const x=2*u-1
  return [x*.661,roof-.008+.051*(1-x**6)+.033*sin(t*PI),mix(wind-.058,top+.058,t)]
 })
 for(const dir of [-1,1])surface(paint,24,3,(u,t)=>{
  const x=2*u-1,z=dir<0?wind:top
  return [x*.661,mix(roof-.026,roof-.008+.051*(1-x**6),t),z+dir*.058]
 })
 if(wagon||golf||turbo)round(turbo?seal:paint,0,roof+.019,top+.061,1.339,.048,.161,.021)
 if(coupe||model.chameleon){
  round(paint,0,belt+.026,rear-.151,1.468,.054,.145,.024)
  round(paint,0,belt-.012,rear-.161,1.358,.066,.132,.026)
 }
 const t=.677,[,sy,,sz]=cab(t)
 sticker.position.set(0,sy,sz+.076);sticker.rotation.x=Math.atan2(top-base+.042*PI*cos(t*PI),roof-belt+.008)
 for(let i=0;i<8;i++){
  const [,y,,z]=cab(.16+i*.059)
  line(seal,Array.from({length:11},(_,j)=>[(j-5)*.11,y,z+.065-.039*((j-5)/5)**2]),.002)
 }
 // Model-specific fascias, separate reflectors and twin optics.
 const dark=mat(0x080b0f)
 const fy=golf?.635:.647,face=front+.013
 if(!model.team)round(paint,0,.331,front+.102,1.696,.335,.276,.118)
 round(paint,0,.324,rear-.108,1.678,.275,.253,.107)
 round(paint,0,.656,front+.084,1.565,.213,.183,.081)
 round(paint,0,.658,rear-.092,1.565,.286,.19,.076)
 if(model.team)teamKit({surface,mesh,round,mat,rod,cab,xs,deck,shoulder,edge,model,front,rear,chrome,seal,dark,paint})
 else {
 round(seal,0,.303,front-.023,e46?1.36:1.41,.148,.068,.032)
 for(let j=0;j<3;j++)round(lens,0,.261+.039*j,front-.060,1.31,.011,.012)
 round(seal,0,.163,front+.029,1.571,.041,.161)
 round(golf||!coupe?seal:paint,0,.457,front+.001,1.538,.058,.103,.025)
 }
 round(seal,0,.423,rear-.025,1.563,.054,.096)
 round(seal,0,.234,rear-.071,1.467,.061,.118)
 round(seal,0,plate.position.y,rear-.009,turbo?.852:.695,.176,.057,.024)
 plate.position.z=rear+.023
 if(golf){
  round(dark,0,fy,face,.723,.184,.076,.036)
  for(const y of [.577,.633,.69])round(paint,0,y,face-.044,.696,.018,.019)
 }
 for(const s of [-1,1]){
  if(!golf){
   const w=e46?.268:.235,x=s*(w/2+.011)
   round(model.team===1?seal:chrome,x,fy,face,w,.156,.09,.042)
   round(dark,x,fy,face-.037,w-.029,.129,.036,.018)
   for(let j=-3;j<=3;j++)round(lens,x+j*w*.104,fy,face-.058,.01,.111,.011)
  }
  const lampX=golf?.562:e46?.536:.522
  if(!turbo)round(lens,s*lampX,fy,front+.024,golf?.43:.476,golf?.189:.158,.091,.04)
  for(const [j,x] of (golf?[.444,.628]:turbo?[.407,.645]:[.4,.593]).entries()){
   const r=turbo?.095:golf&&j?.081:.065
   disc(dark,x*s,fy,front-.021,r+.009)
   if(model.team){
    if(!j){
     disc(lens,x*s,fy,front-.035,r*.78)
     mesh(new T.TorusGeometry(.049,.009,8,32),model.team===1?ice:amber,x*s,fy,front-.047)
     if(model.team===2)disc(amber,x*s,fy,front-.044,.034)
    }
    continue
   }
   disc(chrome,x*s,fy,front-.029,r)
   disc(lens,x*s,fy,front-.035,r*.8)
   disc(chrome,x*s,fy,front-.043,r*.57)
   disc(head,x*s,fy,front-.051,r*.31)
   mesh(new T.TorusGeometry(r*.88,.005,6,32),e46?head:chrome,x*s,fy,front-.045)
  }
  if(!model.team&&!turbo)round(e46?ice:amber,s*(golf?.752:.727),fy,front-.024,.067,.137,.061,.024)
  if(!model.team)round(head,s*.607,.302,front-.056,.161,.064,.043,.018)
  if(!turbo){
   round(chrome,s*lampX,fy+.068,front-.023,golf?.375:.42,.008,.014)
   if(e46)round(paint,s*.565,fy+.084,front-.022,.439,.021,.054)
  }
  if(!model.team)round(seal,s*.488,.3,front-.064,.035,.15,.014)
  const x=s*(golf?.636:.578),h=golf?.735:.689,w=golf?.271:coupe?.464:.416
  round(paint,s*(width-.147),h-.024,rear-.135,.276,.249,.263,.102)
  round(ruby,s*(width-.086),h-.014,rear-.118,.135,.145,.194,.053)
  round(paint,s*(width-.155),model.team?.65:fy-.024,front+.129,.298,model.team?.211:.256,.276,.109)
  if(!turbo)round(e46?lens:amber,s*(width-.111),fy,front+.045,.11,.123,.14,.045)
  round(seal,x,h,rear-.045,w+.026,golf?.288:.204,.131,.042)
  round(ruby,x,h,rear+.006,w,golf?.264:.18,.053,.025)
  if(turbo){
   for(const a of [.486,.665]){
    disc(lens,s*a,h,rear+.035,.083)
    disc(red,s*a,h,rear+.046,.067)
    disc(a>.6?amber:back,s*a,h,rear+.055,.032)
   }
  }else{
   round(golf?ice:amber,x+s*w*.245,h+(golf?.009:.042),rear+.033,w*.46,.058,.019)
   round(back,x-s*w*.24,h+(golf?.009:.042),rear+.033,w*.452,.058,.019)
   round(red,x,h-.049,rear+.035,w*.925,.027,.014)
   if(golf)round(red,x,h+.09,rear+.035,w*.91,.027,.014)
  }
  line(seal,Array.from({length:15},(_,j)=>{
   const z=mix(nose,start,j/14),u=mix(.41,.736,j/14)
   return [s*u*(xs(z,shoulder(z)-.015)-.031),deck(u,z)+.004,z]
  }),.004)
 }
 // Roundels sit on the panel rather than on a large rectangular sticker.
 for(const sign of [-1,1]){
  const z=sign<0?front-(golf?.059:.021):rear+.026,y=sign>0?(golf?.791:.78):golf?fy:.746,r=golf?.079:.042
  disc(chrome,0,y,z,r)
  disc(dark,0,y,z+sign*.009,r*.88)
  if(golf){
   const points=[[-.39,.72],[0,.01],[.39,.72],[-.83,.24],[-.39,-.68],[0,-.045],[.39,-.68],[.83,.24]].map(([u,v])=>[u*r,y+r*v,z+sign*.02])
   line(chrome,points.slice(0,3),.007);line(chrome,points.slice(3),.007)
  }else{
   const blue=mat(0x1784d4)
   for(let j=0;j<4;j++)mesh(new T.CircleGeometry(r*.64,10,j*PI/2,PI/2),j%2?blue:ice,0,y,z+sign*.019).rotation.y=sign<0?PI:0
  }
 }
 for(const wheel of wheels){
  wheel.position.x=Math.sign(wheel.position.x)*(width-.119)
  const hub=wheel.children[0],s=Math.sign(wheel.position.x)
  const barrel=new T.Mesh(new T.CylinderGeometry(.204,.204,.014,48),model.team?dark:lens)
  barrel.rotation.z=PI/2;barrel.position.x=.094*s;hub.add(barrel)
  for(let j=0;j<5;j++){
   const a=j*PI*.4
   const bolt=new T.Mesh(new T.CylinderGeometry(.008,.008,.015,8),seal)
   bolt.position.set(.142*s,.038*cos(a),.038*sin(a));bolt.rotation.z=PI/2;hub.add(bolt)
  }
 }
}
