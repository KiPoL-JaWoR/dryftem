import * as T from './three.js'
export function compact(env){
 const car=new T.Group(), wheels=[], glow=[]
 const mat=(color,roughness=.38,metalness=.32)=>new T.MeshStandardMaterial({color,roughness,metalness,envMap:env,envMapIntensity:1.55})
 const black=mat(0x10131a,.21,.76),glass=mat(0x102032,.13,.55),rubber=mat(0x0b0c10,.87,0),silver=mat(0xc3cbd3,.25,.72),trim=mat(0x242731),lamp=color=>new T.MeshBasicMaterial({color}),red=lamp(0xff2914),white=lamp(0xfff6df),amber=lamp(0xff8024)
 function mesh(geo,m,x,y,z,parent=car){let a=new T.Mesh(geo,m);a.position.set(x,y,z);parent.add(a);return a}
 function box(x,y,z,w,h,d,m,parent){return mesh(new T.BoxGeometry(w,h,d),m,x,y,z,parent)}
 function shell(levels,m){
 let pts=[],idx=[]
 levels.forEach(([y,w,f,b],i)=>{
 for(let [x,z] of [[-w+.10,f],[w-.10,f],[w,f+.12],[w,b-.10],[w-.1,b],[-w+.1,b],[-w,b-.1],[-w,f+.12]])pts.push(x,y,z)
 for(let j=0;j<8;j++){let a=i*8+j,b=i*8+(j+1)%8;if(i)idx.push(a-8,a,b,b,b-8,a-8);if(i===levels.length-1&&j>0&&j<7)idx.push(i*8,b,a)}
 })
 let geo=new T.BufferGeometry();geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.computeVertexNormals();m.side=T.DoubleSide;mesh(geo,m,0,0,0)
 }
 shell([[.17,.77,-2.03,1.94],[.32,.865,-2.11,2.08],[.68,.88,-2.09,2.04],[.84,.85,-2,2],[.92,.82,-1.05,1.88]],black)
 shell([[.89,.819,-1.02,1.85],[1.365,.663,-.31,1.15]],glass)
 shell([[1.35,.67,-.34,1.18],[1.405,.636,-.27,1.09]],black)
 box(0,.41,2.063,1.68,.075,.05,trim);box(0,.21,1.984,1.51,.075,.07,rubber)
 box(0,.94,1.91,1.63,.045,.18,black)
 box(0,1.35,1.193,.44,.024,.026,red)
 for(let j=0;j<9;j++)box(0,1+j*.035,1.694-j*.0516,1.19,.004,.007,trim)
 function rod(A,B,w,m){
 let a=new T.Vector3(...A),b=new T.Vector3(...B),p=a.clone().lerp(b,.5),r=box(...p.toArray(),w,w,a.distanceTo(b),m);r.lookAt(b)
 }
 rod([-.08,.958,1.763],[.47,1.01,1.69],.023,rubber)
 for(let s of [-1,1]){
 for(let [a,b,w] of [[-1.02,-.31,.066],[.47,.47,.091],[1.78,1.11,.135]])rod([s*.809,.89,a],[s*.65,1.37,b],w,black)
 box(s*.895,.97,-.78,.205,.117,.15,black);box(s*.899,.974,-.696,.16,.078,.013,glass)
 box(s*.874,.48,0,.026,.057,3.87,trim);box(s*.86,.793,.35,.035,.038,.19,trim)
 box(s*.604,.683,2.051,.419,.205,.049,rubber)
 box(s*.61,.641,2.082,.382,.085,.02,red);box(s*.703,.731,2.08,.181,.06,.02,amber);box(s*.514,.731,2.08,.166,.06,.02,white)
 box(s*.557,.657,-2.102,.448,.139,.032,white);box(s*.139,.667,-2.11,.23,.145,.028,silver);box(s*.139,.667,-2.13,.205,.12,.028,rubber)
 for(let z of [-1.33,1.37]){
 let root=new T.Group();car.add(root);root.position.set(.799*s,.326,z);wheels.push(root)
 function disc(x,r,len,m){let a=mesh(new T.CylinderGeometry(r,r,len,env?28:12),m,x,0,0,root);a.rotation.z=Math.PI/2}
 disc(0,.327,.216,rubber);disc(.111*s,.234,.015,silver);disc(.121*s,.202,.012,trim);disc(.134*s,.063,.022,silver)
 for(let k=0;k<5;k++)box(.132*s,0,0,.018,.414,.024,silver,root).rotation.x=k*Math.PI/5
 }
 
 }
 for(let x of [-.54,-.437]){mesh(new T.CylinderGeometry(.051,.051,.23,18),silver,x,.18,2).rotation.x=Math.PI/2;mesh(new T.CircleGeometry(.039,18),rubber,x,.18,2.119)}
 function decal(y,z,w,h,text,bg,fg){
 let c=document.createElement('canvas');c.width=512;c.height=112;let g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,512,112);g.fillStyle=fg;g.font=text==='Ziomek E36'?'bold 86px Arial':'italic 1000 88px Arial';g.textAlign='center';g.fillText(text,256,89,480)
 let map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true}),0,y,z)
 }
 decal(.561,2.088,.645,.137,'Ziomek E36','#e9edff','#13151b')
 decal(1.218,1.41,.835,.154,'#DRYFTEM','transparent','#ffffff').rotation.x=-.97
 decal(.786,2.043,.082,.068,'BMW','#113457','white')
 let c=document.createElement('canvas');c.width=c.height=128;let g=c.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'#fff');gr.addColorStop(.56,'#ffffffaa');gr.addColorStop(1,'#ffffff00');g.fillStyle=gr;g.fillRect(0,0,128,128)
 let map=new T.CanvasTexture(c)
 for(let s of [-1,1]){let sp=new T.Sprite(new T.SpriteMaterial({map,color:0xff280a,blending:T.AdditiveBlending,opacity:.48,depthWrite:false}));sp.position.set(.61*s,.646,2.113);sp.scale.set(.96,.41,1);car.add(sp)}
 car.userData.update=(v,steer,brake,rough)=>{for(let w of wheels){w.rotation.x=-v/.326;if(w.position.z<0)w.rotation.y=-steer*.32}red.color.set(brake?0xff7350:0xff2511);black.roughness=rough?.205:.75}
 return car
}
