import * as T from '../../three.js'
// Draws the finished picture at a lower size, then enlarges it along the edges
// and sharpens it. Both filters follow AMD FidelityFX Super Resolution 1
// (EASU and RCAS, MIT licence, see ASSET_LICENSES.md), rewritten for WebGL 2.
// The HUD has its own canvas and always stays at full size.
const vertex = 'void main(){gl_Position=vec4(position.xy,0.,1.);}'
// Softens stair steps first; enlarging would only make them bigger.
// A short edge blur after the idea of FXAA.
const smooth = `
uniform sampler2D uImage;uniform vec2 uIn;
vec3 at(vec2 p){return textureLod(uImage,p/uIn,0.).rgb;}
const vec3 L=vec3(.299,.587,.114);
void main(){
 vec2 p=gl_FragCoord.xy;vec3 m=at(p);
 float M=dot(m,L),a=dot(at(p+vec2(-.5,-.5)),L),b=dot(at(p+vec2(.5,-.5)),L),c=dot(at(p+vec2(-.5,.5)),L),d=dot(at(p+vec2(.5,.5)),L);
 float lo=min(M,min(min(a,b),min(c,d))),hi=max(M,max(max(a,b),max(c,d)));
 if(hi-lo<max(.03,hi*.09)){gl_FragColor=vec4(m,1.);return;}
 vec2 dir=vec2((c+d)-(a+b),(a+c)-(b+d));
 dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+max((a+b+c+d)*.03125,1./128.)),-8.,8.);
 vec3 near=.5*(at(p-dir/6.)+at(p+dir/6.)),far=near*.5+.25*(at(p-dir*.5)+at(p+dir*.5));
 float l=dot(far,L);
 gl_FragColor=vec4(l<lo||l>hi?near:far,1.);
}`
const enlarge = `
uniform sampler2D uImage;uniform vec2 uIn,uOut;
vec3 at(ivec2 p){return texelFetch(uImage,clamp(p,ivec2(0),ivec2(uIn)-1),0).rgb;}
float luma(vec3 c){return c.b*.5+(c.r*.5+c.g);}
// Direction and strength of the edge, gathered from one of the four neighbours.
void edge(inout vec2 dir,inout float len,float w,float A,float B,float C,float D,float E){
 float x=D-B,y=E-A;
 float lx=clamp(abs(x)/max(max(abs(D-C),abs(C-B)),1e-5),0.,1.),ly=clamp(abs(y)/max(max(abs(E-C),abs(C-A)),1e-5),0.,1.);
 dir+=vec2(x,y)*w;len+=(lx*lx+ly*ly)*w;
}
vec3 sum;float total;
void tap(vec2 o,vec2 dir,vec2 len,float lobe,float limit,vec3 c){
 vec2 v=vec2(dot(o,dir),dot(o,vec2(-dir.y,dir.x)))*len;
 float d=min(dot(v,v),limit),a=.4*d-1.,b=lobe*d-1.;
 a*=a;b*=b;a=1.5625*a-.5625;
 sum+=c*a*b;total+=a*b;
}
void main(){
 vec2 p=gl_FragCoord.xy*uIn/uOut-.5,f=floor(p);p-=f;ivec2 q=ivec2(f);
 vec3 b=at(q+ivec2(0,-1)),c=at(q+ivec2(1,-1)),e=at(q+ivec2(-1,0)),m=at(q),g=at(q+ivec2(1,0)),h=at(q+ivec2(2,0));
 vec3 i=at(q+ivec2(-1,1)),j=at(q+ivec2(0,1)),k=at(q+ivec2(1,1)),l=at(q+ivec2(2,1)),n=at(q+ivec2(0,2)),o=at(q+ivec2(1,2));
 float B=luma(b),C=luma(c),E=luma(e),F=luma(m),G=luma(g),H=luma(h),I=luma(i),J=luma(j),K=luma(k),L=luma(l),N=luma(n),O=luma(o);
 vec2 dir=vec2(0.);float len=0.;
 edge(dir,len,(1.-p.x)*(1.-p.y),B,E,F,G,J);
 edge(dir,len,p.x*(1.-p.y),C,F,G,H,K);
 edge(dir,len,(1.-p.x)*p.y,F,I,J,K,N);
 edge(dir,len,p.x*p.y,G,J,K,L,O);
 float r=dot(dir,dir);
 dir=r<1./32768.?vec2(1.,0.):dir/sqrt(r);
 len*=.5;len*=len;
 float stretch=1./max(abs(dir.x),abs(dir.y)),lobe=.5-.29*len;
 vec2 size=vec2(1.+(stretch-1.)*len,1.-.5*len);
 sum=vec3(0.);total=0.;float limit=1./lobe;
 tap(vec2(0.,-1.)-p,dir,size,lobe,limit,b);tap(vec2(1.,-1.)-p,dir,size,lobe,limit,c);
 tap(vec2(-1.,1.)-p,dir,size,lobe,limit,i);tap(vec2(0.,1.)-p,dir,size,lobe,limit,j);
 tap(vec2(0.,0.)-p,dir,size,lobe,limit,m);tap(vec2(-1.,0.)-p,dir,size,lobe,limit,e);
 tap(vec2(1.,1.)-p,dir,size,lobe,limit,k);tap(vec2(2.,1.)-p,dir,size,lobe,limit,l);
 tap(vec2(2.,0.)-p,dir,size,lobe,limit,h);tap(vec2(1.,0.)-p,dir,size,lobe,limit,g);
 tap(vec2(1.,2.)-p,dir,size,lobe,limit,o);tap(vec2(0.,2.)-p,dir,size,lobe,limit,n);
 // Stay within the nearest four pixels: no halos.
 gl_FragColor=vec4(clamp(sum/total,min(min(m,g),min(j,k)),max(max(m,g),max(j,k))),1.);
}`
const sharpen = `
uniform sampler2D uImage;uniform vec2 uIn;uniform float uSharp;
vec3 at(ivec2 p){return texelFetch(uImage,clamp(p,ivec2(0),ivec2(uIn)-1),0).rgb;}
void main(){
 ivec2 p=ivec2(gl_FragCoord.xy);
 vec3 b=at(p+ivec2(0,-1)),d=at(p+ivec2(-1,0)),e=at(p),f=at(p+ivec2(1,0)),h=at(p+ivec2(0,1));
 vec3 lo=min(min(b,d),min(f,h)),hi=max(max(b,d),max(f,h));
 // The strongest negative lobe that cannot push any channel out of range.
 vec3 low=min(lo,e)/max(4.*hi,vec3(1e-4)),high=(1.-max(hi,e))/min(4.*lo-4.,vec3(-1e-4));
 vec3 each=max(-low,high);
 float lobe=max(-.1875,min(max(each.r,max(each.g,each.b)),0.))*uSharp;
 // Differences as small as the film grain of SUDETY stay as they are. Sharpened
 // they turn into a visible grid on the dark sky and snow.
 vec3 range=max(hi,e)-min(lo,e);
 lobe*=smoothstep(.02,.055,max(range.r,max(range.g,range.b)));
 gl_FragColor=vec4((lobe*(b+d+f+h)+e)/(4.*lobe+1.),1.);
}`

export class Upscaler {
  constructor(renderer) {
    this.renderer = renderer
    this.ok = renderer.capabilities.isWebGL2
    const pass = (fragmentShader, uniforms) => new T.ShaderMaterial({ vertexShader: vertex, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false })
    this.grow = pass(enlarge, { uImage: { value: null }, uIn: { value: new T.Vector2() }, uOut: { value: new T.Vector2() } })
    this.soft = pass(smooth, { uImage: { value: null }, uIn: { value: new T.Vector2() } })
    this.crisp = pass(sharpen, { uImage: { value: null }, uIn: { value: new T.Vector2() }, uSharp: { value: 0 } })
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.grow)
    this.quad.frustumCulled = false
    this.scene = new T.Scene().add(this.quad)
    this.camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    this.image = null // the picture of the game
    this.even = null // without stair steps
    this.large = null // enlarged, waiting to be sharpened
  }
  buffer(old, w, h, screen, filter = T.NearestFilter) {
    if (old && old.width === w && old.height === h) return old
    old?.dispose()
    const t = new T.WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: filter, magFilter: filter })
    if (screen) {
      // Treated like the canvas: tone mapping and sRGB are already in the picture.
      t.isXRRenderTarget = true
      t.texture.colorSpace = T.SRGBColorSpace
      t.texture.internalFormat = 'RGBA8'
    }
    return t
  }
  // W, H: size of the canvas. w, h: size at which the 3D picture is drawn.
  configure(W, H, w, h, { on, sharp }) {
    const { renderer } = this
    this.scaled = on && this.ok && (w < W || h < H)
    this.sharp = on && this.ok ? sharp : 0
    this.active = on && this.ok
    this.size = { x: w, y: h }
    const width = this.scaled ? W : w, height = this.scaled ? H : h
    renderer.setSize(width, height, false)
    this.image = this.active ? this.buffer(this.image, w, h, true, T.LinearFilter) : this.free(this.image)
    this.large = this.scaled && this.sharp > 0 ? this.buffer(this.large, width, height) : this.free(this.large)
    // three.js sizes points by the height of the canvas, not of this picture.
    this.points = h / height
    if (!this.active) this.even = this.free(this.even)
    this.soft.uniforms.uIn.value.set(w, h)
    this.grow.uniforms.uIn.value.set(w, h)
    this.grow.uniforms.uOut.value.set(width, height)
    this.crisp.uniforms.uIn.value.set(width, height)
    this.crisp.uniforms.uSharp.value = 2 ** (-2 * (1 - this.sharp))
  }
  free(target) { target?.dispose(); return null }
  // Where the last pass of the game has to draw. jagged: the picture comes
  // without any antialiasing of its own. A smooth one that is neither enlarged
  // nor sharpened needs no filter and goes straight to the canvas.
  target(jagged) { return this.active && (jagged || this.scaled || this.sharp > 0) ? this.image : null }
  draw(material, image, target) {
    material.uniforms.uImage.value = image.texture
    this.quad.material = material
    this.renderer.setRenderTarget(target)
    this.renderer.render(this.scene, this.camera)
  }
  present(jagged) {
    if (!this.target(jagged)) return
    let image = this.image
    if (jagged) {
      const last = !this.scaled && !this.sharp
      if (!last) this.even = this.buffer(this.even, image.width, image.height)
      this.draw(this.soft, image, last ? null : this.even)
      image = this.even
    }
    if (this.scaled) { this.draw(this.grow, image, this.large); image = this.large }
    if (this.sharp > 0) this.draw(this.crisp, image, null)
  }
  compile() {
    for (const m of [this.soft, this.grow, this.crisp]) { this.quad.material = m; this.renderer.compile(this.scene, this.camera) }
  }
}
