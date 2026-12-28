import * as T from './three.js'
export const models=[
 {name:'E36 Compact',paint:0x10131a,label:'Czarny',plate:'Ziomek E36'},
 {name:'E46 Coupé',paint:0x0b0c12,label:'Czarny',plate:'Ziomek E46',coupe:true},
 {name:'E46 Coupé',paint:0xe81422,label:'Czerwony',plate:'Maciek E46',coupe:true},
 {name:'E36 Touring',paint:0xb1bdc9,label:'Srebrny · Zuzmat',plate:'Ziomek E36',wagon:true},
 {name:'E46 Compact Turbo',paint:0xff2027,label:'Szerszeń Mańka',plate:'Szerszeń Mańka',turbo:true},
 {name:'Golf IV',paint:0xbec5ce,label:'Srebrny',plate:'JAPCZAN',golf:true,brand:'Volkswagen'}
]
export function garage(env){
 const cache=[]
 return id=>cache[id]??(cache[id]=buildCar(env,id==='police'?{coupe:true,police:true,paint:0xc9d5e0,plate:'POLICJA'}:models[id]))
}
function buildCar(env,model){
 const {coupe,wagon}=model,tail=coupe?.29:wagon?.33:0
 const rear=2.08+tail
 const car=new T.Group(), wheels=[]
 const mat=(color,roughness=.38,metalness=.32)=>new T.MeshStandardMaterial({color,roughness,metalness,envMap:env,envMapIntensity:1.55})
 const paint=mat(model.paint,.21,model.paint>0x800000?.38:.76),glass=mat(0x102032,.13,.55),rubber=mat(0x0b0c10,.87,0),silver=mat(0xc3cbd3,.25,.72),trim=mat(0x242731),lamp=color=>new T.MeshBasicMaterial({color}),red=lamp(0xff2914),white=lamp(0xfff6df),amber=lamp(0xff8024)
 function mesh(geo,m,x,y,z,parent=car){let a=new T.Mesh(geo,m);a.position.set(x,y,z);parent.add(a);return a}
 function box(x,y,z,w,h,d,m,parent){return mesh(new T.BoxGeometry(w,h,d),m,x,y,z,parent)}
 function shell(levels,m){
 let pts=[],idx=[]
 levels.forEach(([y,w,f,b],i)=>{
 for(let [x,z] of [[-w+.10,f],[w-.10,f],[w,f+.12],[w,b-.10],[w-.1,b],[-w+.1,b],[-w,b-.1],[-w,f+.12]])pts.push(x,y,z)
 for(let j=0;j<8;j++){let a=i*8+j,b=i*8+(j+1)%8;if(i)idx.push(a-8,a,b,b,b-8,a-8)
 if(m!==glass&&i===levels.length-1&&j>0&&j<7)idx.push(i*8,b,a)}
 })
 // Subdivide long panels for the software renderer's depth ordering.
 if(!env){
  const triangles=idx;idx=[]
  function mid(a,b){
   let i=pts.length/3
   for(let j=0;j<3;j++)pts.push((pts[a*3+j]+pts[b*3+j])/2)
   return i
  }
  function split(a,b,c,depth){
   const length=(u,v)=>Math.hypot(pts[u*3]-pts[v*3],pts[u*3+2]-pts[v*3+2])
   let ab=length(a,b),bc=length(b,c),ca=length(c,a)
   if(depth===0||Math.max(ab,bc,ca)<.75){idx.push(a,b,c);return}
   if(bc>ab&&bc>=ca)[a,b,c]=[b,c,a]
   else if(ca>=ab&&ca>=bc)[a,b,c]=[c,a,b]
   const d=mid(a,b);split(a,d,c,depth-1);split(d,b,c,depth-1)
  }
  for(let k=0;k<triangles.length;k+=3)split(triangles[k],triangles[k+1],triangles[k+2],4)
 }
 let geo=new T.BufferGeometry();geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.computeVertexNormals();m.side=T.DoubleSide;mesh(geo,m,0,0,0)
 }
 const roof=model.golf?1.426:wagon?1.455:coupe?1.33:1.365
 const glassBase = model.golf ? 2.015 : wagon?2.23:coupe?1.735:1.85
 const glassTop = model.golf ? 1.797 : model.turbo?1.31:wagon?2.035:coupe?.91:1.15
 const backAt=y=>glassBase+(glassTop-glassBase)*(y-.89)/(roof-.89)
 shell(model.golf ? [
      [.155,.78,-1.99,1.96],[.27,.85,-2.10,2.057],
      [.43,.867,-2.104,2.08],[.64,.872,-2.086,2.054],
      [.8,.851,-1.968,2.032],[.91,.826,-1.02,2.015]
    ] : coupe ?[[.14,.795,-2.07,rear-.16],[.27,.89,-2.14,rear-.02],[.43,.893,-2.15,rear],[.68,.884,-2.11,rear-.055],[.84,.85,-1.96,rear-.079],[.935,.795,-1.09,rear-.13]]:
 [[.17,.77,-2.03,rear-.14],[.32,.865,-2.11,rear],[.68,.88,-2.09,rear-.04],[.84,.85,-2,rear-.08],[.92,.82,-1.05,rear-.2]],paint)
 shell([[.89,.819,-1.02,glassBase],[roof,.663,-.31,glassTop]],glass)
 shell([[roof-.015,.675,-.34,glassTop+.04],[roof+.04,.636,-.27,glassTop-.04]],paint)
 box(0,.41,rear-.017,1.68,.075,.05,coupe?paint:trim);box(0,.21,rear-.096,1.51,.075,.07,rubber)
 if(!model.golf) box(0,.94,rear-.17,1.63,.045,.18,paint)
 if(coupe){
  box(0,.953,rear-.105,1.54,.038,.12,paint)
  box(0,.981,rear-.082,1.47,.02,.065,trim)
  box(0,.818,rear-.065,.73,.027,.059,silver)
  box(0,.33,rear+.004,1.44,.048,.03,rubber)
 }
 if(model.turbo){
  box(0,roof+.04,glassTop+.07,1.43,.048,.22,trim)
  box(0,.27,-2.116,1.19,.18,.04,silver)
  for(let j=0;j<4;j++)box(0,.21+j*.04,-2.14,1.18,.014,.01,rubber)
  for(const k of [-1,1])box(k*.76,.325,rear-.008,.19,.035,.02,amber)
 }
 if (model.golf) {
      // Short hatch, roof lip and single grille with three horizontal bars.
      box(0, roof+.02, glassTop+.07, 1.34,.045,.15,paint)
      box(0,.655,-2.116,.69,.165,.032,rubber)
      for(const y of [.60,.655,.71]) box(0,y,-2.138,.66,.017,.022,paint)
      box(0,.316,-2.116,1.34,.108,.022,rubber)
      box(0,.59,rear-.003,.73,.182,.035,trim)
      box(0,.72,rear-.014,.208,.023,.052,rubber)
    }
    if (wagon){
  box(0,roof+.01,glassTop+.052,1.36,.055,.14,paint)
  box(0,.69,rear-.029,.72,.035,.075,trim)
 }
 box(0,roof-.023,backAt(roof-.023)+.015,.44,.024,.026,red)
 for(let j=0;j<9;j++){let y=1+j*.035;box(0,y,backAt(y)+.007,1.19,.004,.007,trim)}
 function rod(A,B,w,m){
 let a=new T.Vector3(...A),b=new T.Vector3(...B),p=a.clone().lerp(b,.5),r=box(...p.toArray(),w,w,a.distanceTo(b),m);r.lookAt(b)
 }
 if(!coupe)rod([-.08,.958,backAt(.958)+.018],[.47,1.01,backAt(1.01)+.02],.023,rubber)
 for(let s of [-1,1]){
 const pillars=model.golf ? [[-1.02,-.31,.069],[.23,.27,.088],[glassBase-.115,glassTop-.12,.225]] : [[-1.02,-.31,.066],[wagon?.16:.47,wagon?.16:.47,.091],[glassBase-.075,glassTop-.04,coupe?.17:.135]]
 if(wagon){
  pillars.push([1.13,1.1,.09])
  box(.52*s,roof+.106,.91,.05,.058,1.97,trim)
  for(let z of [.02,.94,1.8])box(.52*s,roof+.064,z,.064,.08,.105,trim)
  box(s*.861,.79,1.025,.038,.039,.19,trim)
  box(s*.884,.595,.16,.015,.42,.015,rubber)
 }
 for(let [a,b,w] of pillars)rod([s*.809,.89,a],[s*.65,roof,b],w,paint)
 box(s*.895,.97,-.78,.205,.117,.15,paint);box(s*.899,.974,-.696,.16,.078,.013,glass)
 box(s*.874,.48,0,.026,.057,3.87,trim);box(s*.86,.793,.35,.035,.038,.19,trim)
 if (model.golf) {
        box(s*.878,.67,.23,.012,.39,.014,trim)
        box(s*.863,.788,1.23,.036,.035,.18,trim)
        box(s*.691,.744,rear-.049,.29,.26,.062,rubber)
        box(s*.691,.672,rear-.012,.266,.093,.027,red)
        box(s*.691,.754,rear-.021,.266,.052,.025,white)
        box(s*.691,.83,rear-.026,.266,.081,.026,red)
        box(s*.842,.731,rear-.153,.038,.187,.21,red)
      } else if (coupe) {
        box(s*.584,.687,rear-.021,.492,.208,.05,rubber)
  box(s*.594,.637,rear+.01,.435,.076,.024,red)
  box(s*.675,.74,rear+.011,.281,.064,.024,red)
  box(s*.45,.74,rear+.011,.136,.064,.024,white)
  box(s*.859,.682,rear-.245,.041,.14,.275,red)
  box(s*.705,.315,rear+.006,.16,.023,.02,red)
 }else{
 box(s*.604,.683,rear-.029,.419,.205,.049,rubber)
 box(s*.61,.641,rear+.002,.382,.085,.02,red);box(s*.703,.731,rear,.181,.06,.02,amber);box(s*.514,.731,rear,.166,.06,.02,white)
 }
 if(model.golf){
        box(s*.559,.66,-2.095,.43,.175,.038,trim)
        for(const [x,r] of [[.451,.074],[.628,.085]])
          mesh(new T.CylinderGeometry(r,r,.047,20),white,x*s,.663,-2.112).rotation.x=Math.PI/2
        box(s*.768,.657,-2.107,.046,.131,.021,amber)
      } else if (model.turbo) {
        for (const x of [.435,.664])mesh(new T.CylinderGeometry(.098,.098,.064,16),white,x*s,.663,-2.106).rotation.x=Math.PI/2
 }else box(s*.557,.657,-2.102,.448,.139,.032,white)
 if(!model.golf) box(s*.139,.667,-2.11,.23,.145,.028,silver);if(!model.golf) box(s*.139,.667,-2.13,.205,.12,.028,rubber)
 for(let z of [-1.33,1.37]){
 let root=new T.Group();car.add(root);root.position.set(.799*s,.326,z);root.rotation.order="YXZ";wheels.push(root)
 function disc(x,r,len,m){let a=mesh(new T.CylinderGeometry(r,r,len,env?28:12),m,x,0,0,root);a.rotation.z=Math.PI/2}
 disc(0,.327,.216,rubber);disc(.111*s,.234,.015,silver);disc(.121*s,.202,.012,trim);disc(.134*s,.063,.022,silver)
 const spokes=model.turbo?7:coupe?8:wagon?6:5
 for(let k=0;k<spokes;k++)box(.132*s,0,0,.018,.414,coupe?.017:.024,silver,root).rotation.x=k*Math.PI/spokes
 }
 
 }
 for(let x of (coupe?[-.59,-.48,.48,.59]:[-.54,-.437])){mesh(new T.CylinderGeometry(.051,.051,.23,18),silver,x,.18,rear-.08).rotation.x=Math.PI/2;mesh(new T.CircleGeometry(.039,18),rubber,x,.18,rear+.039)}
 function decal(y,z,w,h,text,bg,fg){
 let c=document.createElement('canvas');c.width=512;c.height=112;let g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,512,112);g.fillStyle=fg;g.font=text===model.plate?'bold 86px Arial':'italic 1000 88px Arial';g.textAlign='center';g.fillText(text,256,89,480)
 let map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true}),0,y,z)
 }
 decal(model.golf ? .59 : coupe ? .527 :.561,rear+.024,model.turbo?.81:.645,.137,model.plate,'#e9edff','#13151b')
 const decalY=wagon?1.24:coupe?1.157:1.218
 decal(decalY,backAt(decalY)+.051,wagon?.96:.835,wagon?.216:.154,model.turbo?'SZERSZEŃ':model.golf ? 'GOLF IV':model.police?'POLICJA':wagon?'Zuzmat':'#DRYFTEM','transparent','#ffffff').rotation.x=Math.atan2(glassTop-glassBase,roof-.89)
 if(model.golf){
      decal(.805,rear+.006,.117,.092,'VW','#152134','#f0f3f6')
      decal(.66,-2.156,.125,.09,'VW','#152134','#f0f3f6').rotation.y=Math.PI
      decal(.585,rear-.012,.155,.05,'GOLF','transparent','#202832').position.x=-.465
    } else decal(.786,rear-.037,.082,.068,'BMW','#113457','white')
 let c=document.createElement('canvas');c.width=c.height=128;let g=c.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'#fff');gr.addColorStop(.56,'#ffffffaa');gr.addColorStop(1,'#ffffff00');g.fillStyle=gr;g.fillRect(0,0,128,128)
 let map=new T.CanvasTexture(c)
 for(let s of [-1,1]){let sp=new T.Sprite(new T.SpriteMaterial({map,color:0xff280a,blending:T.AdditiveBlending,opacity:.48,depthWrite:false}));sp.position.set(.61*s,.646,rear+.033);sp.scale.set(.96,.41,1);car.add(sp)}
 if(model.police){
  const blue=lamp(0x0062d4),r=lamp(0xff1226),b=lamp(0x009dff)
  box(0,1.414,.2,1.24,.062,.28,rubber)
  box(0,1.48,.2,.44,.09,.235,white)
  for(const s of [-1,1]){
   box(.412*s,1.49,.2,.38,.115,.24,s>0?r:b)
   box(.894*s,.64,.03,.021,.22,3.78,blue)
   box(.896*s,.778,.03,.021,.033,3.78,lamp(0xdfff36))
   const panel=decal(.64,.02,1.25,.211,'POLICJA','#0062d4','#ffffff')
   panel.position.x=.91*s;panel.rotation.y=s*Math.PI/2
  }
  box(0,.39,-2.16,1.64,.18,.04,blue)
  decal(.4,-2.19,.9,.16,'POLICJA','#0062d4','white').rotation.y=Math.PI
  car.userData.flash=(red,on)=>{r.color.set(red&&on?0xff7373:0x650a13);b.color.set(!red&&on?0x72deff:0x062580)}
 }
 car.userData.lights=on=>white.color.set(on?0xfff6df:0x3e4853)
 car.userData.update=(motion,brake,rough)=>{
  wheels.forEach((wheel,i)=>{
   // Steering about the vertical axis is the parent transformation of axle roll.
   wheel.rotation.set(-motion.roll[i],-motion.wheelAngles[i],0,'YXZ')
  })
  red.color.set(brake?0xff7350:0xff2511);paint.roughness=rough?.205:.75}
 return car
}
