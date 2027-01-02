import * as T from '../../three.js'

// Procedural sky, drawn once per weather into a cube map on the GPU. The same
// cube is the background and the source of every reflection.
const fragmentShader = `
varying vec3 P;
uniform vec3 sun,zen,hor,glow,lit,dim,land;
uniform float cover,veil,night,disc,relief;
float h(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+1.),u.x),u.y);}
float f(vec2 p){float s=0.,a=.5;for(int i=0;i<7;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
float f3(vec2 p){return n(p)*.57+n(p*2.1+4.)*.28+n(p*4.4+9.)*.15;}
void main(){
 vec3 d=normalize(P);
 float y=max(d.y,0.),mu=max(dot(d,sun),0.);
 vec3 c=mix(zen,hor,exp(-y*y*16.)*.45+exp(-y*4.2)*.55);
 c+=glow*(.10*pow(mu,5.)+.22*pow(mu,28.)+.6*pow(mu,260.))*disc;
 float mask=0.;
 if(d.y>.005){
  vec2 q=d.xz/(d.y+.12)*1.35+vec2(3.7,1.9);
  vec2 warp=vec2(f3(q*.8),f3(q*.8+17.))*.75;
  float b=f(q+warp),near=f(q+warp+normalize(sun.xz)*.16);
  mask=smoothstep(1.-cover,1.-cover+.23,b);
  float side=clamp(.52+(b-near)*3.4,0.,1.);
  vec3 cloud=mix(dim,lit,side*(1.-.45*mask*smoothstep(.55,.8,b)));
  cloud+=glow*pow(mu,14.)*(1.-mask)*.8*disc;
  // High, combed cirrus above the cumulus
  float ci=smoothstep(.46,.86,f(vec2(q.x*.42+q.y*.3,q.y*2.1-q.x*.7)+warp*.6))*veil;
  c=mix(c,lit*.94,ci*smoothstep(.03,.3,d.y)*(1.-.4*night));
  float far=smoothstep(.0,.13,d.y);
  mask*=far;
  c=mix(c,mix(hor,cloud,.35+.65*smoothstep(.02,.34,d.y)),mask*.94);
 }
 if(night>.5){
  vec3 g=d*210.,i=floor(g);float k=h(i.xy+i.z*57.3),r=length(fract(g)-.5-.3*(vec3(h(i.xy),h(i.yz),h(i.zx))-.5));
  float star=step(.986,k)*(1.-smoothstep(.05,.24,r))*(.25+2.6*pow(h(i.zx+7.),6.));
  float band=exp(-pow(dot(d,normalize(vec3(.62,.35,.7)))*3.2,2.))*f3(d.xz*6.+d.y*4.);
  c+=(star*mix(vec3(.75,.85,1.),vec3(1.,.86,.7),h(i.yx))+vec3(.012,.014,.022)*band)*(1.-mask)*smoothstep(.02,.22,d.y);
  // Moon: a small disc with maria and a soft edge
  vec3 a=normalize(cross(sun,vec3(0,1,0))),e=cross(a,sun);
  vec2 m=vec2(dot(d,a),dot(d,e))/.0135;
  float o=(1.-smoothstep(.93,1.,length(m)))*step(0.,dot(d,sun));
  c=mix(c,vec3(2.3,2.35,2.4)*(.62+.42*smoothstep(.3,.65,f3(m*1.6+5.)))*(1.-.35*dot(m,m)),o*(1.-mask*.7));
  // Town lights beyond the woods
  float az=atan(d.x,-d.z);
  c+=vec3(.16,.075,.025)*exp(-y*15.)*(.35+.9*exp(-pow((az-2.2)*1.6,2.))+.7*exp(-pow((az+1.9)*2.,2.)));
 }else c+=glow*smoothstep(.99990,.99996,mu)*14.*disc*(1.-mask*.97);
 // Lower Silesia on the horizon: far hills, nearer woods, then open fields
 vec2 ring=normalize(d.xz);
 float el=d.y,e=.0009;
 for(int i=0;i<3;i++){
  float k=float(i);
  float top=i==0?.020+.052*pow(f3(ring*2.3+3.),1.6):i==1?.012+.034*f3(ring*4.7+21.)+.0035*n(ring*70.):.006+.017*f3(ring*9.+40.)+.0045*n(ring*160.)+.003*n(ring*420.);
  vec3 t=mix(land*(.85+.3*n(ring*(60.+90.*k))),hor,i==0?.88:i==1?.79:.70);
  // Mist collects at the foot of the woods, where the open ground ends.
  t=mix(t,hor,.85*exp(-max(el,0.)*(i==2?210.:110.)));
  c=mix(c,t,(1.-smoothstep(top-e,top+e,el))*relief);
 }
 // Below the horizon: the grey-green ground the bodywork reflects
 c=mix(c,mix(land*1.3+hor*.07,hor,exp(d.y*15.)),step(d.y,0.));
 gl_FragColor=vec4(max(c,vec3(0.)),1.);
}`
// Zenith, sun glow, cloud light, cloud shade, land; cover, cirrus, disc, hills.
const looks = {
  day: [[0.085, 0.2, 0.47], [1, 0.9, 0.72], [0.98, 0.98, 0.97], [0.47, 0.54, 0.63], [0.05, 0.075, 0.035], 0.47, 0.5, 1, 1],
  sunset: [[0.1, 0.14, 0.29], [1.25, 0.5, 0.17], [0.95, 0.5, 0.29], [0.24, 0.19, 0.26], [0.045, 0.036, 0.035], 0.5, 0.75, 1.2, 1],
  night: [[0.006, 0.011, 0.028], [0.13, 0.17, 0.25], [0.075, 0.095, 0.135], [0.017, 0.024, 0.041], [0.006, 0.01, 0.014], 0.42, 0.35, 1, 1],
  thunder: [[0.008, 0.011, 0.02], [0.1, 0.1, 0.1], [0.055, 0.065, 0.088], [0.009, 0.012, 0.019], [0.005, 0.007, 0.01], 0.94, 0, 0, 1],
  snow: [[0.42, 0.5, 0.6], [0.5, 0.5, 0.5], [0.83, 0.88, 0.93], [0.52, 0.6, 0.69], [0.34, 0.4, 0.46], 0.72, 0.4, 0.3, 0.8],
  rain: [[0.13, 0.16, 0.2], [0.1, 0.1, 0.1], [0.3, 0.34, 0.38], [0.1, 0.12, 0.15], [0.05, 0.065, 0.06], 0.86, 0, 0, 0.8],
  fog: [[0.42, 0.47, 0.51], [0.4, 0.36, 0.3], [0.52, 0.57, 0.61], [0.4, 0.46, 0.5], [0.3, 0.35, 0.36], 0.4, 0, 0.35, 0.12],
}

export class EnvironmentMaps {
  constructor(renderer) {
    this.renderer = renderer
    this.maps = new Map()
    this.generator = new T.PMREMGenerator(renderer)
    this.size = matchMedia('(pointer: coarse)').matches ? 512 : 1024
  }
  bake(name, U) {
    const [zen, glow, lit, dim, land, cover, veil, disc, relief] = looks[name] || looks.day
    const v = (a) => ({ value: new T.Vector3(...a) }), k = (value) => ({ value })
    const haze = U.haze.value
    const material = new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: 'varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader,
      uniforms: {
        sun: { value: U.sunDir.value.clone() }, zen: v(zen), hor: v([haze.r, haze.g, haze.b]), glow: v(glow), lit: v(lit), dim: v(dim), land: v(land),
        cover: k(cover), veil: k(veil), disc: k(disc), relief: k(relief), night: k(+(name === 'night')),
      },
    })
    const scene = new T.Scene(), dome = new T.Mesh(new T.BoxGeometry(10, 10, 10), material)
    scene.add(dome)
    const cube = new T.WebGLCubeRenderTarget(this.size, { type: T.HalfFloatType, generateMipmaps: false, depthBuffer: false })
    const eye = new T.CubeCamera(0.1, 20, cube)
    eye.update(this.renderer, scene)
    dome.geometry.dispose()
    material.dispose()
    return { cube, sky: cube.texture }
  }
  apply(scene, name, settings, U) {
    // Layered paint is black without a sky to reflect, also on LOW.
    const use = settings.next || settings.get('reflections') !== 'off'
    let entry = this.maps.get(name)
    if (!entry) {
      entry = this.bake(name, U)
      this.maps.set(name, entry)
      // Two skies stay in memory; an older one is baked again when needed.
      if (this.maps.size > 2) {
        const [old, map] = this.maps.entries().next().value
        this.free(map)
        this.maps.delete(old)
      }
    }
    if (use && !entry.target) entry.target = this.generator.fromCubemap(entry.sky)
    scene.environment = use ? entry.target.texture : null
    scene.background = settings.get('sky') ? entry.sky : U.haze.value
    scene.backgroundIntensity = 1
  }
  free({ cube, target }) {
    cube.dispose()
    target?.dispose()
  }
  dispose() {
    for (const map of this.maps.values()) this.free(map)
    this.maps.clear()
    this.generator.dispose()
  }
}
