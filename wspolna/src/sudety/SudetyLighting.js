import * as T from '../../three.js'

// One light model for everything seen in SUDETY: road, forest, props, cars,
// falling snow and fog all call the same beam() so the picture stays coherent.
// Nothing here adds lights to the shared scene, so the other tracks keep the
// exact shader programs they had.

// key: colour, strength, elevation. sky: zenith, horizon, ground (linear).
// fog: colour, density per metre, height falloff. snow: amount 0-1, wind m/s.
export const skies = {
  // Late winter night on the pass. The default weather of the route.
  default: { lamps: 1, key: [0x9fb8e8, 0.05, 0.55], zenith: [0.011, 0.0155, 0.025], horizon: [0.037, 0.046, 0.064], ground: [0.044, 0.053, 0.07], fog: [0.025, 0.032, 0.046], density: 0.0145, snow: 1, wind: 3.4, exposure: 1.45, stars: 0, moon: 0, mist: 1 },
  night: { lamps: 1, key: [0xa9c2ff, 0.3, 0.42], zenith: [0.006, 0.011, 0.028], horizon: [0.024, 0.036, 0.066], ground: [0.032, 0.041, 0.062], fog: [0.02, 0.03, 0.052], density: 0.0052, snow: 0.12, wind: 1.2, exposure: 1.4, stars: 1, moon: 1, mist: 0.7 },
  snow: { lamps: 1, beam: 0.36, key: [0xdfe8f5, 0.5, 0.8], zenith: [0.3, 0.35, 0.42], horizon: [0.46, 0.51, 0.57], ground: [0.42, 0.45, 0.5], fog: [0.43, 0.48, 0.54], density: 0.0125, snow: 0.9, wind: 2.8, exposure: 0.92, stars: 0, moon: 0, mist: 0.5 },
  day: { lamps: 0, key: [0xffefd9, 3.4, 0.5], zenith: [0.13, 0.27, 0.56], horizon: [0.5, 0.62, 0.76], ground: [0.46, 0.5, 0.57], fog: [0.47, 0.58, 0.72], density: 0.0031, snow: 0, wind: 1, exposure: 0.86, stars: 0, moon: 0, mist: 0.15 },
  sunset: { lamps: 1, beam: 0.6, key: [0xff9550, 2.3, 0.15], zenith: [0.07, 0.11, 0.24], horizon: [0.62, 0.33, 0.2], ground: [0.2, 0.19, 0.25], fog: [0.36, 0.22, 0.19], density: 0.0048, snow: 0.05, wind: 1, exposure: 0.96, stars: 0, moon: 0, mist: 0.4 },
  rain: { lamps: 1, beam: 0.85, key: [0xb9c6d8, 0.12, 0.8], zenith: [0.045, 0.055, 0.07], horizon: [0.085, 0.1, 0.12], ground: [0.06, 0.068, 0.08], fog: [0.07, 0.083, 0.1], density: 0.011, snow: 0, rain: 1, wind: 2, exposure: 1.06, stars: 0, moon: 0, mist: 0.8 },
  fog: { lamps: 1, beam: 0.55, key: [0xd6dee8, 0.2, 0.8], zenith: [0.16, 0.18, 0.2], horizon: [0.24, 0.265, 0.29], ground: [0.2, 0.22, 0.24], fog: [0.22, 0.245, 0.27], density: 0.034, snow: 0.05, wind: 0.6, exposure: 1, stars: 0, moon: 0, mist: 1 },
  hurricane: { lamps: 1, beam: 0.8, key: [0xaebccb, 0.15, 0.7], zenith: [0.05, 0.06, 0.072], horizon: [0.12, 0.135, 0.15], ground: [0.09, 0.1, 0.115], fog: [0.1, 0.115, 0.13], density: 0.018, snow: 0.75, wind: 15, exposure: 1.05, stars: 0, moon: 0, mist: 0.9 },
  // Snow-free asphalt: bare turns off everything white on the route.
  dry: { bare: 1, lamps: 0, key: [0xfff0da, 3.3, 0.55], zenith: [0.12, 0.26, 0.56], horizon: [0.48, 0.6, 0.72], ground: [0.13, 0.14, 0.1], fog: [0.42, 0.53, 0.66], density: 0.0026, snow: 0, wind: 1.1, exposure: 0.92, stars: 0, moon: 0, mist: 0.1 },
  drynight: { bare: 1, lamps: 1, key: [0xa9c2ff, 0.3, 0.42], zenith: [0.006, 0.011, 0.028], horizon: [0.022, 0.033, 0.06], ground: [0.014, 0.018, 0.018], fog: [0.017, 0.025, 0.043], density: 0.0042, snow: 0, wind: 1.1, exposure: 1.45, stars: 1, moon: 1, mist: 0.5 },
}

export const noiseGLSL = `
float sHash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float sNoise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(sHash(i),sHash(i+vec2(1,0)),u.x),mix(sHash(i+vec2(0,1)),sHash(i+1.),u.x),u.y);}
float sDither(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`
export const beamGLSL = `
uniform vec3 uLampP[2],uLampF,uLampC;
uniform vec2 uLampOn;
uniform float uHigh;
// Relative luminous intensity of one lamp. x and y are tangents of the angle
// to the lamp axis. The dipped beam of right-hand traffic climbs 15 degrees
// on the right and is cut off sharply on the left.
float pattern(float x,float y){
 float c=y+.014-.268*clamp(x,0.,.4);
 float below=smoothstep(.02,-.017,c);
 float low=below*(.3*exp(-x*x*2.1+min(0.,c)*4.6)+1.35*exp(-x*x*10.-c*c*150.))+.034*exp(-x*x*2.-y*y*3.);
 float high=1.5*exp(-x*x*16.-(y-.006)*(y-.006)*46.)+.3*exp(-x*x*2.6-y*y*11.);
 return (low+uHigh*high)*(.93+.07*sin(x*47.+2.*sin(x*19.)));
}
float beam(int i,vec3 p,out vec3 toLamp){
 vec3 d=p-uLampP[i];float r2=dot(d,d);d*=inversesqrt(max(r2,1e-4));toLamp=-d;
 float f=dot(d,uLampF);
 if(f<.06)return 0.;
 vec3 R=normalize(vec3(-uLampF.z,0.,uLampF.x)),U=cross(R,uLampF);
 return uLampOn[i]*pattern(dot(d,R)/f,dot(d,U)/f)*smoothstep(.06,.4,f)/(.55*r2+165.);
}
`
// Uniforms and shadow lookups, also used by the fog and by particles.
export const fieldGLSL = `
uniform mat4 uHeadVP[2],uKeyVP;
uniform sampler2D uHeadMap,uKeyMap;
uniform float uHeadShadow,uKeyShadow,uHeadTexel,uKeyTexel;
uniform vec3 uKeyD,uKeyC,uTailP,uTailD,uTailC,uBeacP,uBeacC,uSpotC[3];
uniform vec4 uSpot[3];
uniform float uTime,uBare;
` + noiseGLSL + beamGLSL + `
float headShadow(int i,vec3 p,vec3 l){
 if(uHeadShadow<.5)return 1.;
 int k=uHeadShadow>1.5?i:0;
 vec4 q=(k==0?uHeadVP[0]:uHeadVP[1])*vec4(p+l*.09,1.);
 if(q.w<.6)return 1.;
 vec3 c=q.xyz/q.w*.5+.5;
 if(any(greaterThan(abs(c.xy-.5),vec2(.497)))||c.z>1.)return 1.;
 float a=sDither(gl_FragCoord.xy)*6.283,s=0.;
 for(int j=0;j<4;j++){
  vec2 o=vec2(cos(a),sin(a))*uHeadTexel*(.7+float(j)*.55);a+=2.4;
  vec2 u=clamp(c.xy+o*vec2(1.,2.),.002,.998);
  s+=step(c.z-.00002,textureLod(uHeadMap,vec2((u.x+float(k))*.5,u.y),0.).r);
 }
 return s*.25;
}
float keyShadow(vec3 p,vec3 n){
 if(uKeyShadow<.5)return 1.;
 vec3 c=(uKeyVP*vec4(p+n*.07,1.)).xyz*.5+.5;
 float e=max(abs(c.x-.5),abs(c.y-.5));
 if(e>.49)return 1.;
 float a=sDither(gl_FragCoord.xy)*6.283,s=0.;
 for(int j=0;j<8;j++){
  vec2 o=vec2(cos(a),sin(a))*uKeyTexel*(.5+float(j)*.42);a+=2.4;
  s+=step(c.z-.0009,textureLod(uKeyMap,c.xy+o,0.).r);
 }
 return mix(s*.125,1.,smoothstep(.4,.49,e));
}
`
const lightGLSL = 'varying vec3 sW;' + fieldGLSL
// Runs after three.js has evaluated its own lights, inside the same BRDF.
const injectGLSL = `
{
 IncidentLight sl;sl.visible=true;
 vec3 wn=inverseTransformDirection(normal,viewMatrix);
 #define S_LIGHT(DIR,COL,WRAP) sl.direction=normalize((viewMatrix*vec4(DIR,0.)).xyz);sl.color=COL;RE_Direct(sl,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);reflectedLight.directDiffuse+=sl.color*(WRAP)*(.5+.5*dot(geometryNormal,sl.direction))*BRDF_Lambert(material.diffuseColor);
 vec3 eye=normalize(cameraPosition-sW);
 for(int i=0;i<2;i++){
  vec3 l;float e=beam(i,sW,l);
  if(e<1e-6)continue;
  e*=headShadow(i,sW,l);
  vec3 c=uLampC*e;
  S_LIGHT(l,c,S_WRAP)
  #ifdef S_RETRO
  // Micro-prismatic sheeting sends the beam back along its own path.
  totalEmissiveRadiance+=c*diffuseColor.rgb*S_RETRO*pow(max(0.,dot(l,eye)),60.)*max(0.,dot(wn,l));
  #endif
  #ifdef S_GLINT
  totalEmissiveRadiance+=c*sGlint;
  #endif
 }
 if(uKeyC.r+uKeyC.g>.001){float s=dot(wn,uKeyD)>-S_WRAP?keyShadow(sW,wn):0.;S_LIGHT(uKeyD,uKeyC*s,S_WRAP*.6)
  #ifdef S_GLINT
  totalEmissiveRadiance+=uKeyC*s*sGlint*.35;
  #endif
 }
 {vec3 d=uTailP-sW;float r2=dot(d,d);d*=inversesqrt(r2);S_LIGHT(d,uTailC*smoothstep(-.25,.5,dot(-d,uTailD))/(r2+.7),S_WRAP)}
 if(uBeacC.r+uBeacC.b>.001){vec3 d=uBeacP-sW;float r2=dot(d,d);S_LIGHT(d*inversesqrt(r2),uBeacC/(r2+3.),S_WRAP)}
 for(int i=0;i<3;i++){vec3 d=uSpot[i].xyz-sW;float r2=dot(d,d);if(r2>900.)continue;S_LIGHT(d*inversesqrt(r2),uSpotC[i]*(1.-smoothstep(500.,900.,r2))/(r2+1.5),S_WRAP)}
}
`
// Takes the baked snow off foliage: snow is bluish grey, needles and twigs are not.
export const thawGLSL = `
vec3 sThaw(vec3 c,vec3 under,vec3 p){
 float w=uBare*smoothstep(.72,.95,c.b/max(c.g,.0001));
 return mix(c,under*(.45+.9*sNoise(p.xz*9.+p.y*13.))*(.35+1.1*c.g),w);
}
`
const capGLSL = `
{
 vec3 cn=inverseTransformDirection(normal,viewMatrix);
 float cap=S_CAP*(1.-uBare)*smoothstep(.3,.72,cn.y+(sNoise(sW.xz*5.+sW.y)-.5)*.55);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.84,.9),cap);
 roughnessFactor=mix(roughnessFactor,.92,cap);metalnessFactor*=1.-cap;
}
`

export class SudetyLighting {
  constructor(renderer) {
    this.renderer = renderer
    const v = () => new T.Vector3()
    this.U = {
      uLampP: { value: [v(), v()] }, uLampF: { value: new T.Vector3(0, 0, -1) }, uLampC: { value: v() },
      uLampOn: { value: new T.Vector2() }, uHigh: { value: 0 },
      uHeadVP: { value: [new T.Matrix4(), new T.Matrix4()] }, uHeadMap: { value: null }, uHeadShadow: { value: 0 }, uHeadTexel: { value: 0 },
      uKeyVP: { value: new T.Matrix4() }, uKeyMap: { value: null }, uKeyShadow: { value: 0 }, uKeyTexel: { value: 0 },
      uKeyD: { value: new T.Vector3(0, 1, 0) }, uKeyC: { value: v() },
      uTailP: { value: v() }, uTailD: { value: v() }, uTailC: { value: v() },
      uBeacP: { value: v() }, uBeacC: { value: v() },
      uSpot: { value: [new T.Vector4(), new T.Vector4(), new T.Vector4()] }, uSpotC: { value: [v(), v(), v()] },
      uTime: { value: 0 },
      uFog: { value: v() }, uDensity: { value: 0 }, uMist: { value: 0 },
      uZenith: { value: v() }, uHorizon: { value: v() }, uGround: { value: v() },
      uMoon: { value: 0 }, uStars: { value: 0 }, uWind: { value: v() }, uSnowfall: { value: 0 }, uBare: { value: 0 },
    }
    this.maps = new Map()
    this.headCam = [0, 1].map(() => new T.PerspectiveCamera(46, 2.3, 0.6, 75))
    this.keyCam = new T.OrthographicCamera(-34, 34, 34, -34, 1, 170)
    this.headMap = this.keyMap = null
    this.sky = this.dome()
  }

  // Give a standard or physical material the shared light model.
  dress(material, { wrap = 0.12, cap = 0, retro = 0, glint = false, head = '', surface = '', vertex = '', vertexHead = '', uniforms = {}, key = '' } = {}) {
    const U = this.U, before = material.onBeforeCompile, own = material.customProgramCacheKey?.() || ''
    const f = (n) => Number(n).toFixed(3)
    const defs = `#define S_WRAP ${f(wrap)}\n${cap ? `#define S_CAP ${f(cap)}\n` : ''}${retro ? `#define S_RETRO ${f(retro)}\n` : ''}${glint ? '#define S_GLINT\nfloat sGlint=0.;\n' : ''}`
    material.onBeforeCompile = (shader, renderer) => {
      before?.call(material, shader, renderer)
      Object.assign(shader.uniforms, U, uniforms)
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 sW;\n' + vertexHead)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vertex)
        .replace('#include <project_vertex>', `#include <project_vertex>
 vec4 sWorld=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 sWorld=instanceMatrix*sWorld;
 #endif
 sW=(modelMatrix*sWorld).xyz;`)
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\n' + defs + lightGLSL + head)
        .replace('#include <lights_physical_fragment>', surface + (cap ? capGLSL : '') + '\n#include <lights_physical_fragment>')
        .replace('#include <lights_fragment_end>', injectGLSL + '#include <lights_fragment_end>')
    }
    material.customProgramCacheKey = () => ['sudety', key, defs, own].join('|')
    return material
  }

  dome() {
    const mesh = new T.Mesh(
      new T.SphereGeometry(250, 32, 20),
      new T.ShaderMaterial({
        side: T.BackSide, depthWrite: false, uniforms: this.U,
        vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.999999;}',
        fragmentShader: `varying vec3 d;uniform vec3 uZenith,uHorizon,uGround,uFog,uKeyD,uKeyC;uniform float uMoon,uStars,uTime,uSnowfall,uBare;${noiseGLSL}
float fbm(vec2 p){return sNoise(p)*.55+sNoise(p*2.1+3.)*.28+sNoise(p*4.3+7.)*.17;}
void main(){
 vec3 r=normalize(d);float a=atan(r.x,-r.z),y=r.y;
 vec3 c=mix(uHorizon,uZenith,pow(clamp(y*1.25,0.,1.),.55));
 float cl=fbm(r.xz/(abs(y)+.22)*1.6+uTime*.004);
 c*=mix(1.,.62+.75*cl,.85);
 float sun=max(0.,dot(r,uKeyD));
 c+=uKeyC*(.035*pow(sun,6.)+.3*pow(sun,90.)*(1.-uMoon*.8));
 // The moon disc with a soft terminator and seas, veiled by thin cloud.
 float m=smoothstep(.99955,.99972,sun)*uMoon;
 c+=m*vec3(.86,.9,1.)*(1.1+.7*fbm(r.xy*90.))*(1.-.55*cl);
 c+=(1.-uMoon)*uKeyC*3.*smoothstep(.9996,.9998,sun)*(1.-uSnowfall);
 vec2 g=vec2(a*140.,y*150.);float st=sHash(floor(g));
 c+=uStars*step(.9965,st)*smoothstep(.42,.1,length(fract(g)-.5))*smoothstep(.12,.4,y)*(1.-cl)*fract(st*771.)*.9;
 // Three ranges of the Karkonosze, each one paler with distance.
 for(int i=0;i<3;i++){
  float k=float(i),s=2.2+k*1.7;
  float h=.17-.043*k+.07*(1.-.2*k)*(fbm(vec2(a*s+k*17.,k))-.45)+.012*sNoise(vec2(a*(38.+k*22.),k*9.))*(.4+k*.3);
  float e=smoothstep(h+.0022,h-.0022,y);
  float snowy=smoothstep(.35,.75,fbm(vec2(a*21.+k*5.,y*34.)))*(1.-uBare*.85);
  vec3 rock=mix(uGround*.16,uGround*.85+uKeyC*.09,snowy*(.8-.25*k));
  c=mix(c,mix(rock,uHorizon,.62-.22*k),e*(1.-.0*k));
 }
 gl_FragColor=vec4(c,1.);
}`,
      }),
    )
    mesh.frustumCulled = false
    mesh.renderOrder = 5
    return mesh
  }

  // Small image-based light of the same sky, with the forest on the horizon.
  environment(name) {
    if (this.maps.has(name)) return this.maps.get(name).texture
    const s = skies[name], w = 256, h = 128, data = new Float32Array(w * h * 4)
    const el = s.key[2], key = new T.Color(s.key[0])
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const a = (x / w) * Math.PI * 2, b = ((y + 0.5) / h - 0.5) * Math.PI, o = (y * w + x) * 4
        const tree = 0.2 + 0.09 * Math.sin(a * 19) * Math.sin(a * 7.3 + 1) + 0.07 * Math.abs(((a * 11.3) % 1) - 0.5)
        const sun = Math.max(0, Math.cos(a - 4.25) * Math.cos(b) * Math.sqrt(1 - el * el) + Math.sin(b) * el)
        for (let i = 0; i < 3; i++) {
          let c = b < 0 ? s.ground[i] * (0.75 + 0.25 * Math.exp(b * 3)) : s.horizon[i] + (s.zenith[i] - s.horizon[i]) * Math.pow(Math.min(1, Math.sin(b) * 1.25), 0.55)
          if (b > 0) c += [key.r, key.g, key.b][i] * s.key[1] * (0.05 * sun ** 6 + 1.2 * sun ** 160)
          if (b > -0.02 && b < tree) c *= 0.3
          data[o + i] = c
        }
        data[o + 3] = 1
      }
    const map = new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType)
    map.mapping = T.EquirectangularReflectionMapping
    map.minFilter = map.magFilter = T.LinearFilter
    map.needsUpdate = true
    this.generator ||= new T.PMREMGenerator(this.renderer)
    const target = this.generator.fromEquirectangular(map)
    map.dispose()
    this.maps.set(name, target)
    return target.texture
  }

  weather(name) {
    const s = skies[name] || skies.default, U = this.U
    this.now = s
    if (this.name === name) return s
    this.name = name
    const set = (k, a) => U[k].value.fromArray(a)
    set('uFog', s.fog); set('uZenith', s.zenith); set('uHorizon', s.horizon); set('uGround', s.ground)
    U.uDensity.value = s.density
    U.uMist.value = s.mist
    U.uMoon.value = s.moon
    U.uStars.value = s.stars
    U.uSnowfall.value = s.snow
    U.uBare.value = s.bare || 0
    const c = new T.Color(s.key[0]), e = s.key[2]
    U.uKeyC.value.set(c.r, c.g, c.b).multiplyScalar(s.key[1])
    U.uKeyD.value.set(-0.9 * Math.sqrt(1 - e * e), e, -0.44 * Math.sqrt(1 - e * e)).normalize()
    return s
  }

  // Lamps sit on the real body, so the beams follow its heading in a drift.
  car(x, y, z, yaw, pitch, motion, brake, high, golf) {
    const U = this.U, s = this.now, fx = Math.sin(yaw), fz = -Math.cos(yaw)
    U.uLampF.value.set(fx * Math.cos(pitch), Math.sin(pitch), fz * Math.cos(pitch))
    for (const i of [0, 1]) {
      const side = i ? 0.56 : -0.56
      U.uLampP.value[i].set(x - fz * side + fx * 2.1, y + 0.665, z + fx * side + fz * 2.1)
    }
    const broken = motion.crash?.lamps || 0
    U.uLampOn.value.set(s.lamps && !(broken & 1) ? 1 : 0, s.lamps && !(broken & 4) ? 1 : 0)
    U.uHigh.value = high ? 1 : 0
    U.uLampC.value.set(1, 0.74, 0.45).multiplyScalar(2500 * (s.beam ?? 1))
    const rear = golf ? 2.1 : 2.25
    U.uTailP.value.set(x - fx * rear, y + 0.62, z - fz * rear)
    U.uTailD.value.set(-fx, -0.12, -fz)
    U.uTailC.value.set(1, 0.045, 0.012).multiplyScalar(brake ? 7.5 : s.lamps ? 1.15 : 0)
  }

  resize(shadowSize, beams) {
    const U = this.U
    U.uHeadShadow.value = shadowSize ? beams : 0
    U.uKeyShadow.value = shadowSize ? 1 : 0
    const n = Math.min(2048, shadowSize || 0)
    if (n === this.size && beams === this.beams) return
    this.size = n
    this.beams = beams
    this.headMap?.dispose(); this.headMap?.depthTexture.dispose()
    this.keyMap?.dispose(); this.keyMap?.depthTexture.dispose()
    this.headMap = this.keyMap = U.uHeadMap.value = U.uKeyMap.value = null
    if (!n) return
    const make = (w, h) => {
      const t = new T.WebGLRenderTarget(w, h, { minFilter: T.NearestFilter, magFilter: T.NearestFilter })
      t.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType)
      return t
    }
    this.headMap = make(n * 2, n / 2)
    this.keyMap = make(n, n)
    U.uHeadMap.value = this.headMap.depthTexture
    U.uKeyMap.value = this.keyMap.depthTexture
    U.uHeadTexel.value = 1 / n
    U.uKeyTexel.value = 1 / n
  }

  // Casters live on layer 2 and carry their own depth material for foliage.
  shadows(scene, casters, centre) {
    if (!this.size) return
    const { U, renderer } = this, swapped = []
    for (const o of casters) {
      swapped.push([o, o.material])
      o.material = o.userData.depth
    }
    const auto = renderer.autoClear, env = scene.environment
    renderer.autoClear = false
    if (U.uLampOn.value.x + U.uLampOn.value.y > 0) {
      renderer.setRenderTarget(this.headMap)
      renderer.clear()
      const two = U.uHeadShadow.value > 1.5, n = this.size
      for (let i = 0; i < (two ? 2 : 1); i++) {
        const cam = this.headCam[i], p = U.uLampP.value
        cam.position.copy(p[i])
        if (!two) cam.position.lerp(p[1], 0.5)
        cam.lookAt(cam.position.clone().add(U.uLampF.value))
        cam.layers.set(2)
        cam.updateMatrixWorld()
        U.uHeadVP.value[i].multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
        this.headMap.viewport.set(i * n, 0, n, n / 2)
        renderer.setRenderTarget(this.headMap)
        renderer.render(scene, cam)
      }
      this.headMap.viewport.set(0, 0, n * 2, n / 2)
    }
    if (U.uKeyC.value.x > 0.1) {
      const cam = this.keyCam, step = 68 / this.size
      // Whole-texel steps keep the shadow edges still while the car moves.
      cam.position.copy(centre).addScaledVector(U.uKeyD.value, 80)
      cam.lookAt(centre)
      cam.updateMatrixWorld()
      const local = cam.position.clone().applyMatrix4(new T.Matrix4().extractRotation(cam.matrixWorldInverse))
      const shift = new T.Vector3(Math.round(local.x / step) * step - local.x, Math.round(local.y / step) * step - local.y, 0)
      cam.position.add(shift.applyMatrix4(new T.Matrix4().extractRotation(cam.matrixWorld)))
      cam.layers.set(2)
      cam.updateMatrixWorld()
      U.uKeyVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
      renderer.setRenderTarget(this.keyMap)
      renderer.clear()
      renderer.render(scene, cam)
    }
    renderer.autoClear = auto
    scene.environment = env
    for (const [o, m] of swapped) o.material = m
  }

  dispose() {
    for (const t of this.maps.values()) t.dispose()
    this.maps.clear()
    this.generator?.dispose()
    this.generator = null
    this.name = ''
    this.size = -1
    this.headMap?.depthTexture.dispose(); this.headMap?.dispose()
    this.keyMap?.depthTexture.dispose(); this.keyMap?.dispose()
    this.headMap = this.keyMap = this.U.uHeadMap.value = this.U.uKeyMap.value = null
    this.sky.geometry.dispose()
    this.sky.material.dispose()
  }
}
