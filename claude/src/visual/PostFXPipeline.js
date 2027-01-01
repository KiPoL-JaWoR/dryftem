import * as T from '../../three.js'
import { Lens } from './Lens.js'
const postShader = `
varying vec2 uv0;
uniform sampler2D frame,depthMap,uCabin;
uniform float uCabinOn,uSmoke;
uniform vec2 size;
uniform float fx[18],modern,speed,turn,aoSamples,blurSamples,bloomGain;
float depthAt(vec2 uv){float q=texture2DLodEXT(depthMap,uv,0.).r;return .06/(1.-q*(1.-.06/280.));}
uniform vec2 invFocal;
vec3 viewAt(vec2 uv){
 return vec3((uv*2.-1.)*invFocal,-1.)*depthAt(uv);
}
// Half-angle integral of the projected cosine between the two slice horizons.
float arc(float h,float n){
 return .25*(cos(n)+2.*h*sin(n)-cos(2.*h-n));
}
float horizonAO(vec2 uv,vec3 p,vec3 normal){
 vec3 v=normalize(-p);
 float total=0.,slices=aoSamples>=6.?3.:2.;
 float radius=clamp(size.y*.32/(-p.z*invFocal.y),3.,48.);
 for(int i=0;i<3;i++){
  if(float(i)>=slices)break;
  float a=(float(i)+.17)*3.141593/slices;
  vec2 dir=vec2(cos(a),sin(a));
  vec3 axis=normalize(cross(v,vec3(dir,0.)));
  vec3 tangent=cross(axis,v);
  vec3 pn=normal-axis*dot(normal,axis);
  float n=atan(dot(pn,tangent),max(.0001,dot(pn,v)));
  float visibility=0.;
  for(int j=0;j<2;j++){
   float signDir=j==0?-1.:1.;
   float horizon=-1.;
   for(int k=1;k<=4;k++){
    if(k==4&&aoSamples<8.)break;
    float stepPx=1.+radius*float(k*k)/(aoSamples<8.?9.:16.);
    vec3 delta=viewAt(uv+signDir*stepPx*dir/size)-p;
    float dist=length(delta);
    float h=dot(delta,v)/max(dist,.0001);
    horizon=max(horizon,mix(h,-1.,smoothstep(.12,.85,dist)));
   }
   float limit=signDir*acos(clamp(horizon,-1.,1.));
   visibility+=arc(clamp(limit,n-1.570796,n+1.570796),n);
  }
  total+=length(pn)*visibility;
 }
 return clamp(total/slices,.26,1.);
}
void main(){
 vec2 uv=uv0;vec3 color=texture2DLodEXT(frame,uv,0.).rgb;
 float z=depthAt(uv);
 vec3 p=vec3((uv*2.-1.)*invFocal,-1.)*z;
 vec3 cr=cross(dFdx(p),dFdy(p));
 vec3 normal=cr/max(length(cr),1e-10);
 // Contact shading belongs to the surfaces, not to the smoke in front of them.
 float clear=uSmoke>.5?texture2DLodEXT(frame,uv,0.).a:1.;
 if(fx[3]>.5&&z<65.&&modern>.5){
   float vis=horizonAO(uv,p,normal);
   color*=mix(1.,vis,clear*.76*(1.-smoothstep(24.,65.,z)));
 }else if(fx[3]>.5&&z<65.){
 float ao=0.;
 for(int i=0;i<10;i++){
 if(float(i)>=aoSamples)break;
 float a=float(i)*2.4;
 float radius = min(18., size.y * 0.12 / z);
 vec2 offset = vec2(cos(a), sin(a)) * radius * (0.35 + float(i) * 0.6 / aoSamples) / size;
 float dz=z-depthAt(uv+offset);
 ao+=smoothstep(.012,.14,dz)*(1.-smoothstep(.16,1.1,dz));
 }
 color*=1.-clear*ao*.56/aoSamples;
 }
 if(fx[12]>.5){
 vec3 bloom=vec3(0.);
 for(int j=0;j<4;j++){
 float a=float(j)*1.570796;
 vec2 dir=vec2(cos(a),sin(a));
 bloom+=max(texture2DLodEXT(frame,uv+dir*4./size,0.).rgb-.77,vec3(0.));
 bloom+=max(texture2DLodEXT(frame,uv+vec2(dir.x-dir.y,dir.x+dir.y)*7.5/size,0.).rgb-.84,vec3(0.));
 }
 if(modern>.5){
  for(int j=0;j<8;j++){
   float a=float(j)*.785398+.3927;
   vec2 dir=vec2(cos(a),sin(a));
   bloom+=max(texture2DLodEXT(frame,uv+dir*2./size,0.).rgb-.68,vec3(0.))*.53;
   bloom+=max(texture2DLodEXT(frame,uv+dir*14./size,0.).rgb-.95,vec3(0.))*.24;
  }
 }
 color+=bloom*bloomGain*(modern>.5?.09:.125);
 }
 if(fx[10]>.5&&speed>.1){
 vec2 flow=((uv-.5)*min(.062,.35/z)+vec2(turn*.018,0.))*speed;
 vec3 accum=vec3(0.);
 for(int i=1;i<=6;i++){if(float(i)>blurSamples)break;accum+=texture2DLodEXT(frame,uv-flow*float(i)/blurSamples,0.).rgb;}
 color=mix(color,accum/blurSamples,.76);
 }
 if(uCabinOn>.5){vec4 k=texture2DLodEXT(uCabin,uv0,0.);color=color*(1.-k.a)+k.rgb;}
 if(fx[11]>.5){
 color=(color-.18)*1.04+.18;
 color*=vec3(.98,1.025,1.064);
 color+=vec3(.045,.018,-.028)*smoothstep(.55,1.,color.r);
 color*=1.-.57*dot(uv-.5,uv-.5);
 }
 gl_FragColor=vec4(max(color,vec3(0.)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`

export class PostFXPipeline {
  constructor(renderer, settings, camera, U, lighting, terrain, mirrorTerrain) {
    Object.assign(this, { renderer, settings, U, lighting, terrain, mirrorTerrain })
    this.mirrorCam = camera.clone()
    this.sunCam = new T.OrthographicCamera(-32, 32, 32, -32, 1, 160)
    const hdr = renderer.capabilities.isWebGL2 && renderer.extensions.has('EXT_color_buffer_float')
    this.frame = new T.WebGLRenderTarget(1, 1, { type: hdr ? T.HalfFloatType : T.UnsignedByteType })
    this.shadow = new T.WebGLRenderTarget(1, 1)
    this.mirror = new T.WebGLRenderTarget(1, 1)
    this.depth = new T.MeshDepthMaterial({ side: T.DoubleSide, colorWrite: false })
    U.depthMap.value = this.frame.depthTexture = new T.DepthTexture(1, 1)
    U.shadowTex.value = this.shadow.depthTexture = new T.DepthTexture(1, 1)
    U.frame.value = this.frame.texture
    const post = new T.Scene(),
      screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    post.add(
      new T.Mesh(
        new T.PlaneGeometry(2, 2),
        new T.ShaderMaterial({
          uniforms: U,
          vertexShader: 'varying vec2 uv0; void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',
          fragmentShader: postShader,
        }),
      ),
    )

    this.post = post
    this.screen = screen
  }
  setSize(w, h) {
    const {
      U,
      settings: { state: s },
    } = this
    U.size.value.set(w, h)
    U.aoSamples.value = s.aoSamples
    U.blurSamples.value = s.blurSamples
    U.bloomGain.value = s.bloomIntensity
    this.frame.setSize(w, h)
    this.mirror.setSize(Math.ceil(w * s.mirrorScale) || 1, Math.ceil(h * s.mirrorScale) || 1)
    const n = this.lighting.shadowSize || 1
    this.shadow.setSize(n, n)
    // Never sample a disposed depth texture while the pass is disabled.
    U.shadowTex.value = s.shadows ? this.shadow.depthTexture : null
    U.mirror.value = null
  }
  render(scene, camera, car, inside, snow, spray, showSnow, showSpray) {
    const {
      renderer,
      U,
      settings: { fx },
      sunCam,
      mirrorCam,
      shadow,
      depth,
      mirror,
      frame,
      post,
      screen,
    } = this
    const f = U.front.value,
      key = this.lighting.sunLight
    U.invFocal.value.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5])
    car.visible = true
    snow.visible = spray.visible = false
    if (this.smoke) this.smoke.mesh.visible = false
    // Nothing moves between the passes, so one matrix update serves all of them.
    scene.updateMatrixWorld()
    scene.matrixWorldAutoUpdate = false
    if (fx[5]) {
      let p = car.position.clone().addScaledVector(f, 16)
      sunCam.position.copy(p).addScaledVector(key.position, 64)
      sunCam.lookAt(p)
      sunCam.updateMatrixWorld()
      U.sunVP.value.multiplyMatrices(sunCam.projectionMatrix, sunCam.matrixWorldInverse)
      scene.overrideMaterial = depth
      renderer.setRenderTarget(shadow)
      renderer.render(scene, sunCam)
      scene.overrideMaterial = null
    }
    if (fx[6]) {
      mirrorCam.copy(camera)
      mirrorCam.position.y *= -1
      mirrorCam.rotation.x *= -1
      mirrorCam.rotation.z *= -1
      U.mirror.value = null
      const ground = scene.children.filter((o) => o.material === this.terrain)
      for (const o of ground) o.material = this.mirrorTerrain
      renderer.setRenderTarget(mirror)
      renderer.render(scene, mirrorCam)
      for (const o of ground) o.material = this.terrain
      U.mirror.value = mirror.texture
    }

    car.visible = !inside
    snow.visible = showSnow
    spray.visible = showSpray
    const smoky = this.smoke && this.smoking && this.smoke.alive, small = smoky && !this.smoke.grains
    if (this.smoke) this.smoke.mesh.visible = smoky && !small
    renderer.setRenderTarget(frame)
    renderer.render(scene, camera)
    if (small) this.smoke.drawSmall(renderer, frame, camera)
    scene.matrixWorldAutoUpdate = true
    U.uSmoke.value = this.smoke?.mesh.visible ? 1 : 0
    U.uCabinOn.value = this.cabin ? 1 : 0
    U.uCabin.value = this.cabin ? this.cabin.render(renderer) : null
    // Replays look through a lens; its shutter replaces the speed blur below.
    const speed = U.speed.value
    if (camera.userData.lens && renderer.capabilities.isWebGL2) {
      this.lens ||= new Lens(renderer, frame.texture.type)
      U.frame.value = this.lens.render(frame.texture, frame.depthTexture, camera, frame.width, frame.height, fx[10])
      U.speed.value = 0
    } else if (this.lens) { this.lens.dispose(); this.lens = null }
    // With upscaling the picture goes to a smaller buffer first.
    renderer.setRenderTarget(renderer.output?.target(true) ?? null)
    renderer.render(post, screen)
    renderer.output?.present(true)
    U.frame.value = frame.texture
    U.speed.value = speed
  }
  // Link every program up front, including those of objects still hidden
  // (patrol car, wreckage), instead of on their first frame during a run.
  compile(scene, camera) {
    this.renderer.setRenderTarget(this.frame)
    this.renderer.compile(scene, camera)
    this.smoke?.compile(this.renderer, this.frame, camera)
    this.renderer.setRenderTarget(this.frame)
    // The shadow pass draws the same objects with the depth material.
    const drawn = []
    scene.traverse((o) => {
      if (o.isMesh) drawn.push([o, o.material])
    })
    for (const [o] of drawn) o.material = this.depth
    this.renderer.compile(scene, camera)
    for (const [o, own] of drawn) o.material = own
    // The mirrored ground and the final pass have programs of their own.
    const ground = drawn.filter(([, own]) => own === this.terrain)
    for (const [o] of ground) o.material = this.mirrorTerrain
    for (const [o] of ground.slice(0, 1)) this.renderer.compile(o, camera, scene)
    for (const [o, own] of ground) o.material = own
    this.renderer.setRenderTarget(null)
    this.renderer.compile(this.post, this.screen)
  }
  dispose() {
    for (const resource of [
      this.mirrorTerrain,
      this.frame,
      this.shadow,
      this.mirror,
      this.depth,
      this.post.children[0].material,
      this.post.children[0].geometry,
    ])
      resource.dispose()
  }
}
