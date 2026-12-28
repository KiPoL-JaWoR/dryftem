import * as T from '../../three.js'
const postShader = `
varying vec2 uv0;
uniform sampler2D frame,depthMap;
uniform vec2 size;
uniform float fx[14],speed,turn,aoSamples,blurSamples,bloomGain;
float depthAt(vec2 uv){float q=texture2D(depthMap,uv).r;return .06/(1.-q*(1.-.06/280.));}
void main(){
 vec2 uv=uv0;vec3 color=texture2D(frame,uv).rgb;
 float z=depthAt(uv);
 if(fx[3]>.5&&z<65.){
 float ao=0.;
 for(int i=0;i<10;i++){
 if(float(i)>=aoSamples)break;
 float a=float(i)*2.4;
 float radius = min(18., size.y * 0.12 / z);
 vec2 offset = vec2(cos(a), sin(a)) * radius * (0.35 + float(i) * 0.6 / aoSamples) / size;
 float dz=z-depthAt(uv+offset);
 ao+=smoothstep(.012,.14,dz)*(1.-smoothstep(.16,1.1,dz));
 }
 color*=1.-ao*.56/aoSamples;
 }
 if(fx[12]>.5){
 vec3 bloom=vec3(0.);
 for(int j=0;j<4;j++){
 float a=float(j)*1.570796;
 vec2 dir=vec2(cos(a),sin(a));
 bloom+=max(texture2D(frame,uv+dir*4./size).rgb-.77,vec3(0.));
 bloom+=max(texture2D(frame,uv+vec2(dir.x-dir.y,dir.x+dir.y)*7.5/size).rgb-.84,vec3(0.));
 }
 color+=bloom*bloomGain*.125;
 }
 if(fx[10]>.5&&speed>.1){
 vec2 flow=((uv-.5)*min(.062,.35/z)+vec2(turn*.018,0.))*speed;
 vec3 accum=vec3(0.);
 for(int i=1;i<=6;i++){if(float(i)>blurSamples)break;accum+=texture2D(frame,uv-flow*float(i)/blurSamples).rgb;}
 color=mix(color,accum/blurSamples,.76);
 }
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
  constructor(renderer, settings, camera, U, lighting) {
    Object.assign(this, { renderer, settings, U, lighting })
    this.mirrorCam = camera.clone()
    this.sunCam = new T.OrthographicCamera(-32, 32, 32, -32, 1, 160)
    const hdr = renderer.capabilities.isWebGL2 && renderer.extensions.has('EXT_color_buffer_float')
    this.frame = new T.WebGLRenderTarget(1, 1, { type: hdr ? T.HalfFloatType : T.UnsignedByteType })
    this.shadow = new T.WebGLRenderTarget(1, 1)
    this.mirror = new T.WebGLRenderTarget(1, 1)
    this.depth = new T.MeshDepthMaterial({ side: T.DoubleSide })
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
    car.visible = true
    snow.visible = spray.visible = false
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
      U.pass.value = 1
      U.mirror.value = null
      renderer.setRenderTarget(mirror)
      renderer.render(scene, mirrorCam)
      U.pass.value = 0
      U.mirror.value = mirror.texture
    }

    car.visible = !inside
    snow.visible = showSnow
    spray.visible = showSpray
    renderer.setRenderTarget(frame)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    renderer.render(post, screen)
  }
  dispose() {
    for (const resource of [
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
