import * as T from '../../three.js'

// The lens of the replay camera: a real shutter (each pixel is smeared along
// the way it moved, the car stays sharp because the camera moves with it) and
// depth of field from the aperture, the focal length and the focus distance.
const vertex = 'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}'
const shutter = `
varying vec2 uv0;
uniform sampler2D uColor,uDepth;uniform vec2 uSize;uniform mat4 uStill,uMoved[2],uBody[2];
int carAt(vec3 c){
 for(int i=0;i<2;i++){
  vec4 b=(i==0?uBody[0]:uBody[1])*vec4(c,1.);vec3 p=b.xyz/b.w;
  if(abs(p.x)<1.12&&abs(p.z)<2.6&&p.y>.05&&p.y<1.8)return i;
 }
 return -1;
}
vec3 clipAt(vec2 u){return vec3(u,textureLod(uDepth,u,0.).r)*2.-1.;}
void main(){
 vec4 own=textureLod(uColor,uv0,0.);vec3 c=clipAt(uv0);int me=carAt(c);
 vec4 was=(me==0?uMoved[0]:me==1?uMoved[1]:uStill)*vec4(c,1.);
 vec2 v=was.w>.01?(c.xy-was.xy/was.w)*.5:vec2(0.);
 float n=length(v*uSize);
 if(n<.7){gl_FragColor=own;return;}
 v*=min(1.,uSize.y*.075/n);
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 vec4 sum=own;float w=1.;
 for(int i=0;i<14;i++){
  vec2 u=uv0+v*((float(i)+j)/14.-.5);
  if(carAt(clipAt(u))!=me)continue;
  sum+=textureLod(uColor,u,0.);w++;
 }
 gl_FragColor=sum/w;
}`
const iris = `
varying vec2 uv0;
uniform sampler2D uColor,uDepth;uniform vec2 uSize;uniform float uFocus,uGain;
float zAt(vec2 u){float q=textureLod(uDepth,u,0.).r;return .06/(1.-q*(1.-.06/280.));}
float coc(float z){return clamp(uGain*abs(1./uFocus-1./z)-.6,0.,uSize.y*.0165);}
void main(){
 vec4 own=textureLod(uColor,uv0,0.);float z=zAt(uv0),me=coc(z),R=uSize.y*.0165;
 vec3 sum=own.rgb;float w=1.;
 float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832;
 for(int i=0;i<56;i++){
  float r=sqrt((float(i)+.5)/56.)*R;a+=2.39996;
  vec2 u=uv0+vec2(cos(a),sin(a))*r/uSize;
  float d=zAt(u),k=coc(d);
  // What lies behind must not bleed over a sharp edge in front of it.
  if(d>z)k=min(k,me*1.6);
  sum+=mix(sum/w,min(textureLod(uColor,u,0.).rgb,vec3(12.)),smoothstep(r-.7,r+.7,k));w++;
 }
 gl_FragColor=vec4(sum/w,own.a);
}`

export class Lens {
  constructor(renderer, type) {
    this.renderer = renderer
    this.type = type
    const v = (value) => ({ value }), M = () => new T.Matrix4()
    this.U = { uColor: v(null), uDepth: v(null), uSize: v(new T.Vector2()), uStill: v(M()), uMoved: v([M(), M()]), uBody: v([M(), M()]), uFocus: v(10), uGain: v(0) }
    const pass = (fragmentShader) => new T.ShaderMaterial({ uniforms: this.U, vertexShader: vertex, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false })
    this.shutter = pass(shutter)
    this.iris = pass(iris)
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.shutter)
    this.quad.frustumCulled = false
    this.flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    this.targets = [0, 1].map(() => new T.WebGLRenderTarget(1, 1, { type, depthBuffer: false }))
  }
  // Returns the texture to show instead of `color`.
  render(color, depth, camera, w, h, blur) {
    const { U, renderer, targets } = this, shot = camera.userData.lens
    for (const t of targets) t.setSize(w, h)
    U.uDepth.value = depth
    U.uSize.value.set(w, h)
    U.uFocus.value = shot.focus
    U.uGain.value = shot.aperture * camera.projectionMatrix.elements[5] * h / 2
    const pass = (material, target) => {
      U.uColor.value = color
      this.quad.material = material
      renderer.setRenderTarget(target)
      renderer.render(this.quad, this.flat)
      color = target.texture
    }
    if (blur && shot.still) {
      U.uStill.value = shot.still
      U.uMoved.value = shot.moved
      U.uBody.value = shot.body
      pass(this.shutter, targets[0])
    }
    if (shot.aperture > 0) pass(this.iris, targets[1])
    U.uColor.value = U.uDepth.value = null
    return color
  }
  dispose() {
    for (const o of [...this.targets, this.shutter, this.iris, this.quad.geometry]) o.dispose()
  }
}
