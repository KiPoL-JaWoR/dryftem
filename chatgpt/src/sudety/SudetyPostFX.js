import * as T from '../../three.js'
import { Lens } from '../visual/Lens.js'
import { fieldGLSL } from './SudetyLighting.js'

// Frame of SUDETY: opaque world (multisampled) -> volumetric fog at reduced
// size -> fog and ambient occlusion -> snow and particles -> cockpit ->
// bloom pyramid -> exposure, ACES and grading. The other tracks keep their
// own PostFXPipeline.
const vertex = 'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}'
const depthGLSL = 'float zAt(vec2 u){float q=textureLod(uDepth,u,0.).r;return .06/(1.-q*(1.-.06/280.));}\n'

const fogShader = `
varying vec2 uv0;
uniform sampler2D uDepth;uniform mat4 uRay;uniform vec3 uFog,uWind;uniform float uDensity,uMist,uSteps,uShafts,uLampGain;
${fieldGLSL}${depthGLSL}
float shaft(int i,vec3 p){
 if(uShafts<.5||uHeadShadow<.5)return 1.;
 int k=uHeadShadow>1.5?i:0;
 vec4 q=(k==0?uHeadVP[0]:uHeadVP[1])*vec4(p,1.);
 vec3 c=q.xyz/q.w*.5+.5;
 if(q.w<.6||any(greaterThan(abs(c.xy-.5),vec2(.497)))||c.z>1.)return 1.;
 return step(c.z-.00003,textureLod(uHeadMap,vec2((c.x+float(k))*.5,c.y),0.).r);
}
void main(){
 float q=textureLod(uDepth,uv0,0.).r,z=.06/(1.-q*(1.-.06/280.));
 vec3 ray=(uRay*vec4(uv0*2.-1.,1.,1.)).xyz;
 float k=length(ray);ray/=k;
 bool sky=q>.99999;
 float d=sky?170.:z*k,reach=min(d,78.),T=1.,j=sDither(gl_FragCoord.xy);
 vec3 S=vec3(0.);float prev=0.;
 for(float i=0.;i<uSteps;i++){
  float u=(i+j)/uSteps,t=reach*u*u*(1.35-.35*u),h=t-prev;prev=t;
  vec3 p=cameraPosition+ray*t;
  float low=exp(-max(0.,p.y)*.42);
  float n=sNoise(p.xz*.07-uWind.xz*uTime*.035)*.65+sNoise(p.xz*.23+p.y*.4-uWind.xz*uTime*.07)*.35;
  float s=uDensity*(.62+uMist*low*2.1*smoothstep(.28,.85,n));
  float a=1.-exp(-s*h);
  vec3 c=uFog;
  for(int m=0;m<2;m++){vec3 l;float e=beam(m,p,l);if(e>1e-5)c+=uLampC*e*shaft(m,p)*(.052+.16*pow(max(0.,dot(-l,-ray)),6.))*uLampGain;}
  vec3 b=uTailP-p;float r=dot(b,b);c+=uTailC*smoothstep(-.2,.6,dot(-b,uTailD)*inversesqrt(r))/(r+1.)*.07;
  b=uBeacP-p;c+=uBeacC/(dot(b,b)+3.)*.09;
  S+=T*a*c;T*=1.-a;
 }
 float rest=exp(-uDensity*.85*max(0.,d-reach));
 S+=T*(1.-rest)*uFog;T*=rest;
 // Closed form of a point light in even fog: the halo around a street lamp.
 for(int i=0;i<3;i++){
  if(uSpotC[i].r<=0.)continue;
  vec3 o=uSpot[i].xyz-cameraPosition;float b=dot(o,ray),h=sqrt(max(.03,dot(o,o)-b*b));
  float g=(atan((d-b)/h)-atan(-b/h))/h;
  S+=uSpotC[i]*g*uDensity*.085*exp(-uDensity*length(o)*.8);
 }
 gl_FragColor=vec4(S,T);
}`

const mixShader = `
varying vec2 uv0;uniform sampler2D uWorld,uDepth,uVol;uniform vec2 uSize,uVolSize,uInv;uniform float uAO;
float sDither(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
${depthGLSL}
vec3 at(vec2 u){return vec3((u*2.-1.)*uInv,-1.)*zAt(u);}
void main(){
 vec3 c=textureLod(uWorld,uv0,0.).rgb;float z=zAt(uv0);
 // Upsample the fog without letting it leak across silhouettes.
 vec2 p=uv0*uVolSize-.5,i=floor(p),f=p-i;vec4 v=vec4(0.);float sum=0.;
 for(int y=-1;y<3;y++)for(int x=-1;x<3;x++){
  vec2 o=vec2(x,y),u=(i+o+.5)/uVolSize,g=abs(o-f);
  float w=max(0.,1.-g.x*.5)*max(0.,1.-g.y*.5)/(.02+abs(zAt(u)-z)/z);
  v+=textureLod(uVol,u,0.)*w;sum+=w;
 }
 v/=sum;
 if(uAO>.5&&z<60.){
  vec3 o=at(uv0),nx=dFdx(o),ny=dFdy(o),n=normalize(cross(nx,ny));
  float a=sDither(gl_FragCoord.xy)*6.283,s=0.,R=clamp(.45*uSize.y/(z*uInv.y*2.),4.,70.);
  for(float k=0.;k<uAO;k++){
   float r=(k+.6)/uAO;vec2 e=vec2(cos(a),sin(a))*r*R/uSize;a+=2.39996;
   vec3 d=at(uv0+e)-o;float l=length(d);
   s+=max(0.,dot(d,n)/max(l,1e-4)-.09)*(1.-smoothstep(.35,1.1,l));
  }
  c*=1.-min(.72,1.5*s/uAO)*(1.-smoothstep(30.,60.,z));
 }
 gl_FragColor=vec4(c*v.a+v.rgb,1.);
}`

const downShader = `
varying vec2 uv0;uniform sampler2D uFrom,uCabin;uniform vec2 uTexel;uniform float uFirst;
vec3 tap(vec2 u){vec3 c=textureLod(uFrom,u,0.).rgb;
 if(uFirst>.5){vec4 k=textureLod(uCabin,u,0.);c=c*(1.-k.a)+k.rgb;c=min(c,vec3(24.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(.5,2.2,l);}
 return c;}
void main(){vec2 o=uTexel;
 vec3 c=tap(uv0)*.25+(tap(uv0+vec2(o.x,o.y))+tap(uv0+vec2(-o.x,o.y))+tap(uv0+vec2(o.x,-o.y))+tap(uv0-o))*.125+(tap(uv0+vec2(2.*o.x,0.))+tap(uv0-vec2(2.*o.x,0.))+tap(uv0+vec2(0.,2.*o.y))+tap(uv0-vec2(0.,2.*o.y)))*.0625;
 gl_FragColor=vec4(c,1.);}`
const upShader = `
varying vec2 uv0;uniform sampler2D uFrom;uniform vec2 uTexel;
void main(){vec2 o=uTexel;vec3 c=vec3(0.);
 for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)c+=textureLod(uFrom,uv0+vec2(x,y)*o,0.).rgb*(x==0?2.:1.)*(y==0?2.:1.);
 gl_FragColor=vec4(c/16.*.82,1.);}`

const finalShader = `
varying vec2 uv0;uniform sampler2D uLit,uCabin,uBloom,uDepth;uniform vec2 uSize;
uniform float uBloomGain,uGrade,uBlur,uSpeed,uTurn,uTime,uSmooth,uCabinOn,uNight;
${depthGLSL}
float luma(vec3 c){return dot(c,vec3(.3,.59,.11))/(1.+dot(c,vec3(.3,.59,.11)));}
vec3 world(vec2 u){
 vec3 c=textureLod(uLit,u,0.).rgb;
 if(uSmooth>.5){
  // Edge filter for the profiles without multisampling.
  vec2 e=1./uSize;float m=luma(c),n=luma(textureLod(uLit,u+vec2(0.,e.y),0.).rgb),s=luma(textureLod(uLit,u-vec2(0.,e.y),0.).rgb),w=luma(textureLod(uLit,u-vec2(e.x,0.),0.).rgb),r=luma(textureLod(uLit,u+vec2(e.x,0.),0.).rgb);
  float hi=max(m,max(max(n,s),max(w,r))),lo=min(m,min(min(n,s),min(w,r)));
  if(hi-lo>max(.02,hi*.13)){vec2 d=normalize(vec2(-(n-s),w-r)+1e-5)*e;d=vec2(d.x,-d.y);
   c=.5*(textureLod(uLit,u+d*.5,0.).rgb+textureLod(uLit,u-d*.5,0.).rgb);}
 }
 return c;
}
void main(){
 vec3 c=world(uv0);
 if(uBlur>.5&&uSpeed>.12){
  float z=zAt(uv0);vec2 flow=((uv0-vec2(.5,.52))*min(.05,.3/z)+vec2(uTurn*.012,0.))*uSpeed;
  for(float i=1.;i<=uBlur;i++)c+=textureLod(uLit,uv0-flow*i/uBlur,0.).rgb;
  c/=uBlur+1.;
 }
 if(uCabinOn>.5){vec4 k=textureLod(uCabin,uv0,0.);c=c*(1.-k.a)+k.rgb;}
 c+=textureLod(uBloom,uv0,0.).rgb*uBloomGain;
 if(uGrade>.5){
  float l=dot(c,vec3(.25,.65,.1));
  // Cold shadows, neutral highlights: the lamps stay the only warm thing.
  c*=mix(vec3(.93,.99,1.1),vec3(1.02,1.,.97),smoothstep(.015,.5,l));
  c=mix(vec3(l),c,1.04);
  c*=1.-.62*dot(uv0-.5,uv0-.5);
 }
 gl_FragColor=vec4(max(c,vec3(0.)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 // Fine grain hides banding in the dark sky and fog.
 float g=fract(52.9829189*fract(dot(gl_FragCoord.xy+fract(uTime*7.3)*61.,vec2(.06711056,.00583715))));
 gl_FragColor.rgb+=(g-.5)*(1.6+uGrade*uNight*3.)/255.;
}`

export class SudetyPostFX {
  constructor(renderer, lighting) {
    this.renderer = renderer
    const hdr = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float')
    this.type = hdr ? T.HalfFloatType : T.UnsignedByteType
    // Shared with particles and glass, which read the depth themselves.
    this.shared = { uDepth: { value: null }, uSize: { value: new T.Vector2() }, uLit: { value: null } }
    const v = (x) => ({ value: x })
    this.U = {
      ...lighting.U, ...this.shared, uWorld: v(null), uVol: v(null), uVolSize: v(new T.Vector2()), uInv: v(new T.Vector2()), uRay: v(new T.Matrix4()),
      uSteps: v(16), uShafts: v(0), uLampGain: v(1), uAO: v(0), uFrom: v(null), uTexel: v(new T.Vector2()), uFirst: v(0), uCabin: v(null), uCabinOn: v(0), uBloom: v(null), uBloomGain: v(0),
      uGrade: v(1), uBlur: v(0), uSpeed: v(0), uTurn: v(0), uSmooth: v(0), uNight: v(1),
    }
    const pass = (fragmentShader, more = {}) => new T.ShaderMaterial({ uniforms: this.U, vertexShader: vertex, fragmentShader, depthTest: false, depthWrite: false, ...more })
    this.passes = { fog: pass(fogShader), mix: pass(mixShader), down: pass(downShader), up: pass(upShader, { blending: T.AdditiveBlending, transparent: true }), out: pass(finalShader) }
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.passes.out)
    this.quad.frustumCulled = false
    this.flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    this.air = new T.Scene()
    this.levels = []
  }
  target(w, h, options = {}) {
    return new T.WebGLRenderTarget(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), { type: this.type, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, ...options })
  }
  setSize(w, h, q) {
    const key = [w, h, q.samples, q.fogScale, q.bloom].join()
    if (key === this.key) return
    this.free()
    this.key = key
    this.world = this.target(w, h, { depthBuffer: true, samples: q.samples })
    this.world.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType)
    this.lit = this.target(w, h)
    this.cabin = this.target(w, h, { depthBuffer: true, samples: q.samples })
    this.vol = this.target(w * q.fogScale, h * q.fogScale, { minFilter: T.NearestFilter, magFilter: T.NearestFilter })
    this.levels = []
    for (let i = 0, s = 2; i < (q.bloom ? 5 : 1); i++, s *= 2) this.levels.push(q.bloom ? this.target(w / s, h / s) : this.target(1, 1))
    const { U, shared } = this
    shared.uSize.value.set(w, h)
    shared.uDepth.value = this.world.depthTexture
    shared.uLit.value = this.lit.texture
    U.uWorld.value = this.world.texture
    U.uVol.value = this.vol.texture
    U.uVolSize.value.set(this.vol.width, this.vol.height)
    U.uCabin.value = this.cabin.texture
    U.uBloom.value = this.levels[0].texture
    U.uSteps.value = q.steps
    U.uShafts.value = q.shafts ? 1 : 0
    U.uSmooth.value = q.samples ? 0 : 1
    // The upper half of the pyramid must be black until the first bloom pass.
    this.renderer.setRenderTarget(this.levels[0]); this.renderer.clear(); this.renderer.setRenderTarget(null)
  }
  draw(name, target) {
    this.quad.material = this.passes[name]
    this.renderer.setRenderTarget(target)
    this.renderer.render(this.quad, this.flat)
  }
  render(scene, camera, cockpit, bloomGain) {
    const { renderer, U } = this
    camera.updateMatrixWorld()
    renderer.setRenderTarget(this.world)
    renderer.render(scene, camera)
    U.uInv.value.set(1 / camera.projectionMatrix.elements[0], 1 / camera.projectionMatrix.elements[5])
    // View direction per pixel, scaled so that its view depth is one metre.
    const m = camera.matrixWorld.elements, x = U.uInv.value.x, y = U.uInv.value.y
    U.uRay.value.set(m[0] * x, m[4] * y, -m[8], 0, m[1] * x, m[5] * y, -m[9], 0, m[2] * x, m[6] * y, -m[10], 0, 0, 0, 0, 0)
    this.draw('fog', this.vol)
    this.draw('mix', this.lit)
    const auto = renderer.autoClear
    renderer.autoClear = false
    renderer.setRenderTarget(this.lit)
    renderer.render(this.air, camera)
    renderer.autoClear = auto
    // Replays look through a lens; its shutter replaces the speed blur.
    let lit = this.lit
    const speed = U.uSpeed.value
    if (camera.userData.lens) {
      this.lens ||= new Lens(renderer, this.type)
      const { width, height } = lit
      lit = { width, height, texture: this.lens.render(lit.texture, this.world.depthTexture, camera, width, height, U.uBlur.value > 0) }
      this.shared.uLit.value = lit.texture
      U.uSpeed.value = 0
    } else if (this.lens) { this.lens.dispose(); this.lens = null }
    U.uCabinOn.value = cockpit ? 1 : 0
    if (cockpit) cockpit.render(renderer, this.cabin)
    else if (this.cabinUsed) { renderer.setRenderTarget(this.cabin); renderer.setClearColor(0, 0); renderer.clear() }
    this.cabinUsed = !!cockpit
    U.uBloomGain.value = bloomGain
    if (bloomGain && this.levels.length > 1) {
      let from = lit
      U.uFirst.value = 1
      for (const level of this.levels) {
        U.uFrom.value = from.texture
        U.uTexel.value.set(1 / from.width, 1 / from.height)
        this.draw('down', level)
        U.uFirst.value = 0
        from = level
      }
      renderer.autoClear = false
      for (let i = this.levels.length - 1; i > 0; i--) {
        U.uFrom.value = this.levels[i].texture
        U.uTexel.value.set(1 / this.levels[i].width, 1 / this.levels[i].height)
        this.draw('up', this.levels[i - 1])
      }
      renderer.autoClear = auto
    }
    this.draw('out', renderer.output?.target(false) ?? null)
    renderer.output?.present(false)
    this.shared.uLit.value = this.lit.texture
    U.uSpeed.value = speed
  }
  free() {
    this.key = ''
    for (const t of [this.world, this.lit, this.cabin, this.vol, ...this.levels]) { t?.depthTexture?.dispose(); t?.dispose() }
    this.world = this.lit = this.cabin = this.vol = null
    this.levels = []
  }
  dispose() {
    this.free()
    this.key = ''
    for (const p of Object.values(this.passes)) p.dispose()
    this.quad.geometry.dispose()
  }
}
