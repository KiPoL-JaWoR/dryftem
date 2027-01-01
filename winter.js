import * as T from './three.js'
import {garage} from './coupe.js'
function panorama(){
 const w=1024,h=512,data=new Float32Array(w*h*4)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 let a=(x/w-.5)*Math.PI*2,b=(y/h-.5)*Math.PI,delta=Math.cos(a+1.12)*Math.cos(b)*.974+Math.sin(b)*.226
 let halo=Math.pow(Math.max(0,delta),42),moon=delta>.99962?12:0,sky=Math.exp(-Math.abs(b)*4),ridge=.055+.038*Math.sin(13*a)+.02*Math.sin(32*a)+.008*Math.cos(a*109)
 let k=b<ridge?.24:1,star=b>.15&&Math.sin(x*399+y*8.331)>.999993?.6:0
 data.set([.003+.09*sky*k+.17*halo+moon+star,.009+.177*sky*k+.27*halo+moon+star,.033+.32*sky*k+.46*halo+moon+star,1],(y*w+x)*4)
 }
 let env=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType);env.mapping=T.EquirectangularReflectionMapping;env.needsUpdate=true;return env
}
function normals(){
 let N=256,data=new Uint8Array(N*N*4),h=new Float32Array(N*N)
 for(let i=0;i<h.length;i++)h[i]=Math.sin(i*432.548+Math.cos(i*17)*55)
 const f=(x,y)=>h[(x&255)+256*(y&255)]
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
 let n=new T.Vector3((f(x-1,y)-f(x+1,y))*.36,(f(x,y-1)-f(x,y+1))*.36,1).normalize()
 data.set([128+n.x*127,128+n.y*127,128+n.z*127,255],4*(x+y*N))
 }
 let map=new T.DataTexture(data,N,N);map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true;return map
}
const vertexShader=`
varying vec3 col,w;
void main(){w=position;col=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`
const fragmentShader=`
varying vec3 col,w;
uniform float fx[12],beam,pass,concrete;
uniform vec3 origin,front,patrolPos,beacon;
uniform float wet,lightOn;
uniform mat4 sunVP;
uniform sampler2D norm,mirror,shadowTex;
uniform vec2 size;
float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise(vec2 p){
 vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
float shade(vec3 pos,float radius){
 vec3 d=(sunVP*vec4(pos,1.)).xyz*.5+.5;
 if(any(greaterThan(abs(d.xy-.5),vec2(.495))))return 1.;
 float s=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)s+=step(d.z-.0019,texture2D(shadowTex,d.xy+vec2(float(i),float(j))*radius).r);
 return mix(s/9.,1.,smoothstep(.41,.49,max(abs(d.x-.5),abs(d.y-.5))));
}
float cone(vec3 p){
 float s=dot(p,front);
 float x=abs(dot(p,vec3(-front.z,0.,front.x)));
 float r=length(vec2(x-.65,p.y-.65+s*.028));
 return smoothstep(.5,2.,s)*(1.-smoothstep(.38,1.,r/(.69+s*.31)))*(1.-smoothstep(6.,43.+beam*55.,s));
}
void main(){
 bool road=w.y<.012&&w.y>=0.;
 if(pass>.5&&w.y<.012)discard;
 vec3 ray=w-cameraPosition,P=w-origin;
 float d=length(ray);ray/=max(.001,d);
 vec3 N=normalize(cross(dFdx(w),dFdy(w)));
 if(dot(N,ray)>0.)N=-N;
 float patches=noise(w.xz*.78)+.37*noise(w.xz*4.2);
 float ice=road?smoothstep(.33,1.,patches)*.68+.21:0.;
 float snow=smoothstep(.25,.72,col.b);
 vec3 nm=texture2D(norm,w.xz*.28).xyz*2.-1.;
 N=normalize(N+fx[1]*snow*vec3(nm.x,0.,nm.y)*(.41-.25*ice));
 vec3 sun=normalize(vec3(.44,.42,-.9));
 float shadow=fx[5]>.5?shade(w,.00124):1.;
 float light=cone(P)*lightOn;
 float grain=(patches-.7)*.23+(noise(w.xz*69.)-.5)*.16;
 vec3 base=col*(1.+grain*fx[0]*snow);
 float diff=max(0.,dot(N,sun));
 vec3 color=base*(vec3(.245,.358,.52)+vec3(.42,.51,.59)*diff*shadow+light*vec3(.98,.91,.76));
 if(fx[7]>.5&&snow>.1){
 float spread=fx[5]>.5?shade(w+N*.085,.0045):1.;
 float trans=pow(max(0.,dot(ray,sun)),4.)*(1.-diff);
 color+=snow*vec3(.069,.145,.20)*(max(0.,spread-shadow)+.67*trans+light*.23);
 }
 if(road){
 float gloss=mix(.14,ice,fx[2])*(1.-.84*concrete);
 gloss=mix(gloss,.6+.35*ice,wet);
 vec2 policeDelta=w.xz-patrolPos.xz;
 color+=beacon*exp(-length(policeDelta)*.39)*(.45+.42*ice);
 color+=beacon*.36*exp(-length(P.xz)*.38-length(origin.xz-patrolPos.xz)*.09);
 color+=vec3(.65,.81,1.)*pow(max(0.,dot(reflect(ray,N),sun)),12.+gloss*115.)*gloss*shadow;
 if(pass<.5&&fx[6]>.5){
 vec2 uv=gl_FragCoord.xy/size;uv.y=1.-uv.y;
 vec3 refl=texture2D(mirror,clamp(uv+N.xz*.044,.001,.999)).rgb;
 color=mix(color,refl,gloss*(.14+.52*pow(1.-abs(ray.y),3.)));
 }
 float back=-dot(P,front),side=abs(dot(P,vec3(-front.z,0.,front.x)));
 color+=vec3(.83,.041,.009)*exp(-abs(back-2.2)*1.24-abs(side-.63)*3.1);
 color*=1.-.73*(1.-smoothstep(.71,1.29,side))*(1.-smoothstep(1.7,2.52,abs(back)));
 }
 if(col.r>1.)color=vec3(1.,.35,.052)*(1.+light);
 color=mix(color,vec3(.32,.45,.61),smoothstep(17.,156.,d));
 if(fx[9]>.5){
 float fog=0.,reach=min(d,54.);
 for(int i=0;i<8;i++)fog+=cone(cameraPosition-origin+ray*reach*(float(i)+.5)/8.);
 color+=vec3(.98,.91,.76)*fog*reach*.00079;
 }
 gl_FragColor=vec4(color,1.);
}`
const postShader=`
varying vec2 uv0;
uniform sampler2D frame,depthMap;
uniform vec2 size;
uniform float fx[12],speed,turn;
float depthAt(vec2 uv){float q=texture2D(depthMap,uv).r;return .06/(1.-q*(1.-.06/280.));}
void main(){
 vec2 uv=uv0;vec3 color=texture2D(frame,uv).rgb;
 float z=depthAt(uv);
 if(fx[3]>.5&&z<65.){
 float ao=0.;
 for(int i=0;i<10;i++){
 float a=float(i)*2.4;vec2 offset=vec2(cos(a),sin(a))*min(26.,size.y*.18/z)*(.35+float(i)*.07)/size;
 float dz=z-depthAt(uv+offset);
 ao+=smoothstep(.012,.14,dz)*(1.-smoothstep(.16,1.1,dz));
 }
 color*=1.-ao*.056;
 }
 if(fx[10]>.5&&speed>.1){
 vec2 flow=((uv-.5)*min(.062,.35/z)+vec2(turn*.018,0.))*speed;
 vec3 accum=vec3(0.);
 for(int i=1;i<=6;i++)accum+=texture2D(frame,uv-flow*float(i)/6.).rgb;
 color=mix(color,accum/6.,.76);
 }
 if(fx[11]>.5){
 vec3 bloom=vec3(0.);
 for(int j=0;j<8;j++){
 float a=float(j)*.785398;
 vec2 dir=vec2(cos(a),sin(a));
 bloom+=max(texture2D(frame,uv+dir*4./size).rgb-.77,vec3(0.));
 bloom+=max(texture2D(frame,uv+dir*11./size).rgb-.84,vec3(0.));
 }
 color+=bloom*.083;
 color=(color-.32)*1.115+.312;
 color*=vec3(.98,1.025,1.064);
 color+=vec3(.045,.018,-.028)*smoothstep(.55,1.,color.r);
 color*=1.-.57*dot(uv-.5,uv-.5);
 }
 gl_FragColor=vec4(color,1.);
}`
export function winter(Tscene,camera,renderer,fx){
 const scene=Tscene,env=panorama(),choose=garage(env),mirrorCam=camera.clone(),sunCam=new T.OrthographicCamera(-32,32,32,-32,1,160)
 let car=choose(0)
 scene.add(car,new T.HemisphereLight(0xd0e9ff,0x6979aa,1.7))
 let key=new T.DirectionalLight(0xffedcd,3.8);key.position.set(.44,.42,-.9);scene.add(key)
 function target(n){let r=new T.WebGLRenderTarget(n,n);r.depthTexture=new T.DepthTexture(n,n);return r}
 let shadow=target(1024),frame=target(1),mirror=new T.WebGLRenderTarget(1,1),depth=new T.MeshDepthMaterial({side:T.DoubleSide})
 let U={wet:0,lightOn:1,beacon:new T.Vector3(),patrolPos:new T.Vector3(),fx,concrete:0,origin:new T.Vector3(),front:new T.Vector3(),sunVP:new T.Matrix4(),norm:normals(),mirror:null,shadowTex:shadow.depthTexture,size:new T.Vector2(),beam:0,pass:0,depthMap:frame.depthTexture,frame:frame.texture,speed:0,turn:0}
 for(let k in U)U[k]={value:U[k]}
 const material=new T.ShaderMaterial({side:T.DoubleSide,vertexColors:true,uniforms:U,vertexShader,fragmentShader})
 const post=new T.Scene(),screen=new T.OrthographicCamera(-1,1,1,-1,0,1)
 post.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,vertexShader:'varying vec2 uv0; void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:postShader})))
 const sprayPos=new Float32Array(360*3),geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(sprayPos,3))
 let spray=new T.Points(geo,new T.PointsMaterial({color:0xd9edff,size:.075,transparent:true,opacity:.57,depthWrite:false}));spray.frustumCulled=false;scene.add(spray)
 const plain=new T.Color(0x40567a)
 return {material,
 // Queue every shader variant without waiting, so the driver can build them in parallel.
 compile(extra){
 renderer.setRenderTarget(frame)
 renderer.compile(scene,camera)
 for(const object of extra)renderer.compile(object,camera,scene)
 scene.overrideMaterial=null;renderer.setRenderTarget(null)
 renderer.compile(post,screen)
 },car:choose,look(weather,unit,dark){
 U.wet.value=+(weather==='rain')
 U.patrolPos.value.copy(unit.car.position)
 U.beacon.value.set(unit.lamp.color.r,unit.lamp.color.g,unit.lamp.color.b).multiplyScalar(unit.lamp.intensity/18)
 U.lightOn.value=dark?0:1;car.userData.lights(!dark)
 key.intensity=weather==='night'?1.1:weather==='day'?4.7:3.8
 key.color.set(weather==='sunset'?0xffa464:0xffedcd)
 },select(id){scene.remove(car);car=choose(id);scene.add(car)},resize(w,h,ultra){
 U.size.value.set(w,h);frame.setSize(w,h);mirror.setSize(Math.ceil(w*(ultra?.75:.4)),Math.ceil(h*(ultra?.75:.4)));let n=ultra?2048:1024;shadow.setSize(n,n)
 },draw(X,z,yaw,inside,v,steer,angle,t,high,brake,snow,track,motion){
 car.position.set(X,0,-z);car.rotation.y=-yaw;car.userData.update(motion,brake,fx[2])
 U.concrete.value=+track;U.origin.value.copy(car.position);let f=U.front.value.set(Math.sin(yaw),0,-Math.cos(yaw));U.beam.value=+high;U.speed.value=v/43;U.turn.value=angle
 scene.background=fx[4]?env:plain;car.visible=true;snow.visible=spray.visible=false
 if(fx[5]){
 let p=car.position.clone().addScaledVector(f,16);sunCam.position.copy(p).addScaledVector(key.position,64);sunCam.lookAt(p);sunCam.updateMatrixWorld()
 U.sunVP.value.multiplyMatrices(sunCam.projectionMatrix,sunCam.matrixWorldInverse)
 scene.overrideMaterial=depth;renderer.setRenderTarget(shadow);renderer.render(scene,sunCam);scene.overrideMaterial=null
 }
 if(fx[6]){
 mirrorCam.copy(camera);mirrorCam.position.y*=-1;mirrorCam.rotation.x*=-1;mirrorCam.rotation.z*=-1
 U.pass.value=1;U.mirror.value=null;renderer.setRenderTarget(mirror);renderer.render(scene,mirrorCam);U.pass.value=0;U.mirror.value=mirror.texture
 }
 car.visible=!inside;snow.visible=!track&&!!fx[8];spray.visible=!!fx[8]&&!inside&&v>2&&(!track||Math.abs(angle)>.2);spray.material.opacity=track?.22:.57
 if(spray.visible){
 spray.position.copy(car.position);spray.rotation.y=-yaw
 for(let i=0;i<360;i++){
 let a=(t*1.95+i*.371)%1,s=i%2?1:-1
 sprayPos[i*3]=s*(.78+a*Math.sin(i*22)*.68)+angle*a*3
 sprayPos[i*3+1]=.07+a*(1-a)*(1+Math.cos(i)*.77)*(1+Math.abs(angle)*2)
 sprayPos[i*3+2]=1.57+a*v*.215
 }
 geo.attributes.position.needsUpdate=true
 }
 renderer.setRenderTarget(frame);renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(post,screen)
 }}
}
