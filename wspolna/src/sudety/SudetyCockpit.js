import * as T from '../../three.js'
import { noiseGLSL } from './SudetyLighting.js'
import { telltale } from '../visual/CarSignals.js'

// Interiors of the E36, E46 and Golf IV, in metres around the driver's eye:
// x to the right from the middle of the car, y up, z back. It has its own
// scene and camera, so the near plane never cuts the steering wheel and the
// road keeps its depth precision.
const { sin, cos, PI, min, max, abs, floor, tanh } = Math
const START = 2.27, SWEEP = 4.89
// Windscreen frame: base in the middle of the scuttle, leaning back.
const BASE = [0, -0.235, -0.98], LEAN = [0, 0.6475, 0.7621], TALL = 0.695
const PIVOT = [[-0.5, 0.005], [0.1, 0.005]], ARC = 1.78

const plastic = [0.026, 0.027, 0.03], dark = [0.012, 0.0125, 0.014], cloth = [0.17, 0.172, 0.178], alloy = [0.42, 0.43, 0.45], hide = [0.02, 0.02, 0.022]

// What sets the three interiors apart. The body frame, glass, wipers and
// mirrors are shared; dash is the section of the dashboard as [y, z].
const KINDS = {
  e36: {
    dash: [[-0.245, -1], [-0.212, -0.84], [-0.203, -0.7], [-0.208, -0.632], [-0.236, -0.604], [-0.33, -0.606], [-0.43, -0.628], [-0.7, -0.66]],
    hood: [0.405, 0.24, 0.062], hole: [0.372, 0.21, 0.05], console: [0.04, -0.17, 0.014], vent: 0.008, speed: 488, rpm: 1048, small: [128, 1408, 330, 118], lcd: 559,
  },
  e46: {
    dash: [[-0.25, -1], [-0.212, -0.85], [-0.2, -0.73], [-0.204, -0.65], [-0.226, -0.603], [-0.28, -0.588], [-0.335, -0.594], [-0.375, -0.612], [-0.45, -0.63], [-0.7, -0.66]],
    hood: [0.43, 0.246, 0.108], hole: [0.394, 0.212, 0.092], console: [0.036, -0.2, 0.04], vent: 0.016, speed: 488, rpm: 1048, small: [128, 1408, 350, 112], lcd: 559,
  },
  golf: {
    dash: [[-0.243, -1], [-0.208, -0.87], [-0.197, -0.75], [-0.196, -0.662], [-0.213, -0.616], [-0.27, -0.6], [-0.36, -0.604], [-0.46, -0.624], [-0.7, -0.66]],
    hood: [0.446, 0.236, 0.098], hole: [0.412, 0.204, 0.084], console: [0.012, -0.03, 0.022], vent: 0.006, speed: 1236, rpm: 300, small: [672, 864, 212, 92], lcd: 456,
  },
}
const kindOf = (id) => id === 5 ? 'golf' : id === 1 || id === 2 || id === 4 ? 'e46' : 'e36'

class Shell {
  constructor() { this.p = []; this.n = []; this.c = []; this.r = [] }
  // look: colour, roughness, metalness
  add(geo, color, rough = 0.72, metal = 0, matrix) {
    let g = geo.index ? geo.toNonIndexed() : geo
    if (matrix) g = g.clone().applyMatrix4(matrix)
    const p = g.attributes.position.array, n = g.attributes.normal.array
    for (let i = 0; i < p.length; i++) { this.p.push(p[i]); this.n.push(n[i]) }
    for (let i = 0; i < p.length / 3; i++) { this.c.push(...color); this.r.push(rough, metal) }
    geo.dispose()
    if (g !== geo) g.dispose()
    return this
  }
  mesh(material) {
    const g = new T.BufferGeometry()
    for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['rm', this.r, 2]]) g.setAttribute(k, new T.Float32BufferAttribute(a, s))
    return new T.Mesh(g, material)
  }
}
const at = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(1, 1, 1))
const slab = (w, h, r) => {
  const s = new T.Shape(), a = w / 2, b = h / 2
  s.moveTo(-a + r, -b).lineTo(a - r, -b).quadraticCurveTo(a, -b, a, -b + r).lineTo(a, b - r).quadraticCurveTo(a, b, a - r, b)
  s.lineTo(-a + r, b).quadraticCurveTo(-a, b, -a, b - r).lineTo(-a, -b + r).quadraticCurveTo(-a, -b, -a + r, -b)
  return s
}
const brick = (w, h, d, r = 0.006, bevel = 0.002) => {
  const g = new T.ExtrudeGeometry(slab(w - bevel * 2, h - bevel * 2, r), { depth: d - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 5 })
  return g.translate(0, 0, -d / 2 + bevel)
}
const beam = (a, b, w, d, r = 0.012) => {
  const A = new T.Vector3(...a), B = new T.Vector3(...b), l = A.distanceTo(B)
  const m = new T.Matrix4().lookAt(A, B, new T.Vector3(0, 1, 0)).setPosition(A.clone().lerp(B, 0.5))
  return brick(w, d, l, r, 0.004).applyMatrix4(m)
}
const rod = (points, r, seg = 24, sides = 7) => new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))), seg, r, sides)
const surface = (nx, ny, f) => {
  const g = new T.PlaneGeometry(1, 1, nx, ny), p = g.attributes.position, uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f(uv.getX(i), uv.getY(i)))
  g.computeVertexNormals()
  return g
}
const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
const picture = (canvas) => { const t = new T.CanvasTexture(canvas); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t }

function drawCluster(ink, end, sport, kind) {
  const K = KINDS[kind], golf = kind === 'golf', e46 = kind === 'e46'
  const c = sheet(1536, 620), g = c.getContext('2d')
  g.fillStyle = '#07080a'; g.fillRect(0, 0, c.width, c.height)
  g.textAlign = 'center'; g.textBaseline = 'middle'
  const face = (x, y, r, marks) => {
    const d = g.createRadialGradient(x, y - r * 0.4, r * 0.1, x, y, r)
    d.addColorStop(0, golf ? '#131f45' : '#15171b'); d.addColorStop(1, golf ? '#080c1a' : '#090a0c')
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = d; g.fill()
    g.lineWidth = e46 ? 10 : sport || golf ? 7 : 3; g.strokeStyle = e46 ? '#b9bec6' : sport ? '#8b9097' : golf ? '#59616f' : '#33373d'; g.stroke()
    marks()
  }
  const tick = (x, y, a, r0, r1, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x + cos(a) * r0, y + sin(a) * r0); g.lineTo(x + cos(a) * r1, y + sin(a) * r1); g.stroke() }
  const big = (x, n, step, label, red) => face(x, 300, 252, () => {
    for (let i = 0; i <= n * 4; i++) {
      const a = START + (SWEEP * i) / (n * 4), major = i % 4 === 0, col = red && i >= red * 4 ? '#ff3a26' : ink
      tick(x, 300, a, major ? 204 : i % 2 ? 224 : 214, 238, major ? 8 : 3.5, col)
      if (major) { g.fillStyle = col; g.font = `600 ${red ? 47 : 37}px Arial`; g.fillText((i / 4) * step, x + cos(a) * 168, 300 + sin(a) * 168) }
    }
    if (red) { g.strokeStyle = '#d32616'; g.lineWidth = 12; g.beginPath(); g.arc(x, 300, 244, START + (SWEEP * red) / n, START + SWEEP); g.stroke() }
    g.fillStyle = ink; g.font = '600 30px Arial'; g.fillText(label, x, 214)
  })
  big(K.speed, end / 20, 20, 'km/h'); big(K.rpm, 8, 1, '1/min ×1000', 6.5)
  if (e46) {
    // Economy scale in the lower part of the rev counter.
    g.strokeStyle = ink; g.lineWidth = 4; g.beginPath(); g.arc(K.rpm, 300, 132, PI * 0.3, PI * 0.7); g.stroke()
    for (let i = 0; i <= 4; i++) tick(K.rpm, 300, PI * (0.3 + i * 0.1), 120, 140, 5, i ? ink : '#ff3a26')
    g.fillStyle = ink; g.font = '600 22px Arial'; g.fillText('l/100 km', K.rpm, 402)
  }
  const [xf, xt, ys, rs] = K.small
  const small = (x, l, r, icon) => { g.save(); g.translate(x, ys); g.scale(rs / 118, rs / 118); g.translate(-x, -330); face(x, 330, 118, () => {
    for (let i = 0; i <= 4; i++) tick(x, 330, PI * 1.18 + (i / 4) * PI * 0.64, 84, 106, i % 2 ? 4 : 7, icon === 'T' && i === 4 || icon === 'F' && !i ? '#ff3a26' : ink)
    g.fillStyle = ink; g.font = '600 30px Arial'; g.fillText(l, x - 78, 366); g.fillText(r, x + 78, 366)
    g.strokeStyle = ink; g.lineWidth = 5
    if (icon === 'F') { g.strokeRect(x - 16, 392, 24, 32); g.beginPath(); g.moveTo(x + 8, 402); g.lineTo(x + 20, 408); g.lineTo(x + 20, 424); g.stroke() } else { g.beginPath(); g.moveTo(x, 388); g.lineTo(x, 414); g.moveTo(x, 394); g.lineTo(x + 12, 394); g.moveTo(x, 404); g.lineTo(x + 12, 404); g.moveTo(x - 22, 424); g.quadraticCurveTo(x - 11, 412, x, 424); g.quadraticCurveTo(x + 11, 436, x + 22, 424); g.stroke() }
  }); g.restore() }
  small(xf, '0', '1', 'F'); small(xt, 'C', 'H', 'T')
  return c
}

function drawConsole(ink, name, msg, sub, kind) {
  const c = sheet(768, 1024), g = c.getContext('2d')
  g.fillStyle = '#0b0c0e'; g.fillRect(0, 0, 768, 1024)
  g.textAlign = 'center'; g.textBaseline = 'middle'
  const text = (s, x, y, size, col = ink, font = 'Arial') => { g.fillStyle = col; g.font = `700 ${size}px ${font}`; g.fillText(s, x, y) }
  // Hazard switch between the vents.
  g.strokeStyle = '#ff4a30'; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); g.moveTo(384, 92); g.lineTo(410, 138); g.lineTo(358, 138); g.closePath(); g.stroke()
  // Radio with the driver's own message.
  g.fillStyle = '#050506'; g.fillRect(40, 300, 688, 176)
  g.fillStyle = '#1b0d03'; g.fillRect(190, 322, 388, 96)
  text(name.replace(/\s+/g, ' '), 384, 350, 36, ink, 'monospace'); text(msg, 384, 394, 27, ink, 'monospace')
  for (let i = 0; i < 6; i++) { g.strokeStyle = '#2b2d31'; g.lineWidth = 2; g.strokeRect(194 + i * 64, 430, 56, 32); text(i + 1, 222 + i * 64, 447, 21) }
  text(sub, 384, 516, 27, ink, 'monospace')
  if (kind === 'e46') {
    // Automatic air conditioning with its own display.
    g.fillStyle = '#050506'; g.fillRect(214, 578, 340, 100)
    g.fillStyle = '#1b0d03'; g.fillRect(226, 590, 316, 76)
    text('21,0 °C', 330, 630, 46, ink, 'monospace'); text('AUTO', 490, 616, 22, ink); text('▂▄▆', 490, 646, 24, ink)
    for (let i = 0; i < 5; i++) { g.strokeStyle = '#2b2d31'; g.lineWidth = 3; g.strokeRect(216 + i * 68, 698, 62, 44); text(['A/C', '▤', '≋', '↻', '❄'][i], 247 + i * 68, 722, 21) }
    for (const x of [110, 658]) for (let j = 0; j <= 8; j++) { const a = PI * 0.75 + (j / 8) * PI * 1.5; g.strokeStyle = ink; g.lineWidth = 5; g.beginPath(); g.moveTo(x + cos(a) * 74, 660 + sin(a) * 74); g.lineTo(x + cos(a) * 88, 660 + sin(a) * 88); g.stroke() }
    for (let i = 0; i < 5; i++) { g.strokeStyle = '#25272b'; g.lineWidth = 3; g.strokeRect(104 + i * 114, 820, 104, 58); text(['DSC', '♨', 'PDC', '♨', 'SPORT'][i], 156 + i * 114, 850, 23) }
    return c
  }
  // Heater dials.
  for (const [i, x] of [150, 384, 618].entries()) {
    for (let j = 0; j <= 8; j++) { const a = PI * 0.75 + (j / 8) * PI * 1.5; g.strokeStyle = i === 1 ? (j < 4 ? '#4b8dff' : '#ff4a30') : ink; g.lineWidth = 6; g.beginPath(); g.moveTo(x + cos(a) * 82, 660 + sin(a) * 82); g.lineTo(x + cos(a) * 97, 660 + sin(a) * 97); g.stroke() }
    text(['↔', '°C', '❄'][i], x, 772, 30)
  }
  for (let i = 0; i < 4; i++) { g.strokeStyle = '#25272b'; g.lineWidth = 3; g.strokeRect(120 + i * 136, 840, 120, 62); text(['A/C', '▤', '≋', kind === 'golf' ? 'ESP' : 'ASC'][i], 180 + i * 136, 872, 24) }
  return c
}

const plasticSurface = `vec2 gp=abs(vN.y)>.6?vP.xz:abs(vN.x)>.6?vP.zy:vP.xy;
 float g0=sNoise(gp*620.),g1=sNoise(gp*620.+vec2(.7,0.)),g2=sNoise(gp*620.+vec2(0.,.7));
 float grain=(1.-vR.y)*smoothstep(.3,.75,vR.x)*clamp(1.-fwidth(gp.x+gp.y)*340.,0.,1.);
 normal=normalize(normal+grain*.17*((g1-g0)*normalize(dFdx(vP)+1e-6)*mat3(1.)+(g2-g0)*vec3(0.,1.,0.)));
 roughnessFactor=vR.x;metalnessFactor=vR.y;
 float dust=smoothstep(.5,1.,vN.y)*sNoise(vP.xz*34.)*sNoise(vP.xz*230.);
 diffuseColor.rgb+=dust*.02*(1.-vR.y);
`

const glassShader = `
varying vec2 gp;varying float vk;
uniform sampler2D uLit,uGauges;uniform vec2 uSize;uniform vec3 uHorizon,uGround,uInk,uCabinGlow;
uniform float uTime,uFall,uRainy,uPeriod,uLamps,uSpeedy,uDriver;
${noiseGLSL}
float since(vec2 p,vec2 piv){
 vec2 d=p-piv;float r=length(d),a=atan(d.y,d.x);
 if(uPeriod<=0.||r<.125||r>.575||a<.02||a>${ARC.toFixed(2)})return 60.;
 float x=acos(1.-2.*a/${ARC.toFixed(2)})/3.14159,tu=.72*x,td=1.44-tu,ph=mod(uTime,uPeriod);
 return ph>td?ph-td:ph>tu?ph-tu:ph+uPeriod-td;
}
void main(){
 vec2 uv=gl_FragCoord.xy/uSize;
 vec3 amb=uHorizon*1.1+uGround*.5+vec3(1.,.74,.45)*.03*uLamps+uCabinGlow;
 float age=vk>.5?60.:min(since(gp,vec2(${PIVOT[0].join('.0,').replace('.0,', ',')})),since(gp,vec2(${PIVOT[1].join(',')})));
 float open=step(50.,age),fall=max(uFall,uRainy);
 vec3 c=vec3(0.);float a=0.;
 // Flakes land at random moments, melt into drops and wait for the wiper.
 for(int l=0;l<2;l++){
  float s=l==0?58.:104.;vec2 q=gp*s+float(l)*7.3;
  if(uRainy>.5||vk>.5)q.y+=uTime*(vk>.5?.0:.12)*float(l);
  vec2 i=floor(q);
  float h=sHash(i),h2=sHash(i+17.3),come=h*(l==0?15.:11.)/max(.12,fall)*(vk>.5?3.:1.);
  float t=min(age,mod(uTime+h2*9.,18.)*(open>.5?1.:9.))-come*(open>.5?.9:1.);
  if(t<0.||fall<.04)continue;
  float rad=(.1+.24*h2*h2+.05*h2)*smoothstep(0.,.12,t);
  vec2 o=(fract(q)-.5-(vec2(h2,sHash(i+5.1))-.5)*.45)/rad;
  float d=length(o*vec2(1.,.86));
  if(d>1.)continue;
  float white=(1.-uRainy)*(1.-smoothstep(.1,1.5,t)),m=smoothstep(1.,.72,d);
  vec3 w=textureLod(uLit,clamp(uv-o*vec2(.022,.034)*(.6+d*d),vec2(.002),vec2(.998)),0.).rgb*(1.06-.5*d*d)+amb*.14*pow(max(0.,1.-length(o-vec2(-.3,.45))),3.);
  w=mix(w,amb*.85+w*.25,white*.8);
  c=mix(c,w,m);a=max(a,m);
 }
 // Thin water film right behind the blade.
 float wet=(1.-open)*exp(-age*3.5)*(.4+.6*sNoise(vec2(length(gp-vec2(-.5,0.))*260.,1.)))*step(.01,uPeriod);
 c=mix(c,textureLod(uLit,uv+vec2(0.,.004),0.).rgb,wet*.35*(1.-a));a=max(a,wet*.35);
 // Frost creeps in from the seals and stays wherever no blade can reach.
 vec2 e=vk>.5?vec2(.5-abs(gp.x),min(gp.y,.4-gp.y)):vec2(.7-.14*gp.y/${TALL}-abs(gp.x),min(gp.y,${TALL}-gp.y));
 float n=sNoise(gp*17.)*.6+sNoise(gp*61.)*.28+sNoise(gp*190.)*.12,edge=min(e.x,e.y);
 float ice=uFall*(smoothstep(.105,.0,edge+(n-.35)*.11)*.92+open*(1.-vk)*smoothstep(.42,.75,n)*.5);
 ice*=mix(.35+.65*open,1.,smoothstep(.05,.0,edge));
 float fern=.7+.6*sNoise(vec2(gp.x*140.+n*9.,gp.y*46.));
 c=mix(c,amb*fern*.8,ice);a=max(a,ice);
 // Road film catches the light, most of it low on the glass.
 float film=.012+.02*smoothstep(.25,.0,gp.y)*n;c+=amb*film*(1.-a);
 vec3 add=vec3(0.);
 if(vk<.5){vec2 r=vec2((gp.x-uDriver)/.36+.5,.98-(gp.y-.03)/.15);
  if(all(greaterThan(r,vec2(0.)))&&all(lessThan(r,vec2(1.))))add=textureLod(uGauges,r,2.).rgb*uInk*.028*uLamps;}
 gl_FragColor=vec4(c*a+amb*film*(1.-a)+add,a);
}`

export class SudetyCockpit {
  constructor(lighting, shared) {
    this.lighting = lighting
    this.shared = shared
    this.scene = new T.Scene()
    this.camera = new T.PerspectiveCamera(68, 16 / 9, 0.03, 12)
    this.camera.rotation.order = 'YXZ'
    this.hemi = new T.HemisphereLight(0xffffff, 0x222222, 1)
    this.road = new T.DirectionalLight(0xffc48a, 0)
    this.road.position.set(0, 0.25, -1)
    this.sun = new T.DirectionalLight(0xffffff, 0)
    this.lamp = new T.PointLight(0xff8a30, 0, 1.2, 2)
    this.pass = new T.DirectionalLight(0xffffff, 0)
    this.scene.add(this.hemi, this.road, this.sun, this.lamp, this.pass, this.road.target, this.sun.target, this.pass.target)
    this.body = new T.Group()
    this.scene.add(this.body)
    this.mirror = new T.WebGLRenderTarget(4, 1, { type: T.HalfFloatType })
    this.rear = new T.PerspectiveCamera(24, 4, 0.3, 220)
    this.swing = this.swingRate = this.nod = this.nodRate = 0
    this.key = ''
    this.ready = false
    const U = lighting.U
    this.G = { uTime: U.uTime, uHorizon: U.uHorizon, uGround: U.uGround, uLit: shared.uLit, uSize: shared.uSize, uGauges: { value: null }, uInk: { value: new T.Color() }, uCabinGlow: { value: new T.Vector3() }, uFall: { value: 0 }, uRainy: { value: 0 }, uPeriod: { value: 0 }, uLamps: { value: 0 }, uSpeedy: { value: 0 }, uDriver: { value: -0.38 } }
    this.glass = new T.ShaderMaterial({
      uniforms: this.G, transparent: true, premultipliedAlpha: true, depthWrite: false, side: T.DoubleSide,
      vertexShader: 'attribute vec3 g;varying vec2 gp;varying float vk;void main(){gp=g.xy;vk=g.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: glassShader,
    })
    this.trim = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide })
    this.trim.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 rm;varying vec2 vR;varying vec3 vP,vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=rm;vP=position;vN=normal;')
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vR;varying vec3 vP,vN;\n' + noiseGLSL).replace('#include <lights_physical_fragment>', plasticSurface + '#include <lights_physical_fragment>')
    }
    this.bonnet = new T.MeshPhysicalMaterial({ color: 0x111111, metalness: 0.45, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.12 })
    this.bonnet.onBeforeCompile = (s) => {
      s.uniforms.uFall = this.G.uFall
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;')
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;uniform float uFall;\n' + noiseGLSL).replace('#include <lights_physical_fragment>', `float sn=sNoise(vP.xz*7.)*.6+sNoise(vP.xz*31.)*.4;
 float ly=uFall*step(vP.z,-1.)*smoothstep(.45,.8,sn*.6+smoothstep(.3,.68,abs(vP.x))*.5+smoothstep(-1.2,-1.02,vP.z)*.5);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.82,.88),ly);roughnessFactor=mix(roughnessFactor,.95,ly);metalnessFactor*=1.-ly;
 #include <lights_physical_fragment>`)
    }
    this.view = new T.ShaderMaterial({
      uniforms: { uRear: { value: this.mirror.texture }, uGain: { value: 1 }, uAmb: { value: new T.Color() } },
      vertexShader: 'varying vec2 u;varying float vk;attribute float side;void main(){u=uv;vk=side;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u;varying float vk;uniform sampler2D uRear;uniform float uGain;uniform vec3 uAmb;
void main(){vec2 p=u;vec3 c;
 if(vk>.5){c=texture2D(uRear,vec2(1.-(p.x*.4+(vk>1.5?.6:.0)),p.y*.8+.1)).rgb*uGain;}
 else{c=texture2D(uRear,vec2(1.-p.x,p.y)).rgb*uGain;
  // Rear window opening, pillars and the two head restraints.
  vec2 q=abs(vec2(p.x-.5,p.y-.56))-vec2(.4-.09*(p.y-.5),.36);float w=1.-smoothstep(-.015,.02,max(q.x,q.y));
  float h=1.-smoothstep(.0,.02,max(abs(abs(p.x-.5)-.25)-.055,p.y-.4));
  c=mix(uAmb*.05,c,w*(1.-h));c*=.72+.28*step(.2,fract(p.y*17.))*step(.3,w);}
 gl_FragColor=vec4(c+uAmb*.02,1.);}`,
    })
  }

  build({ id, pilot, pro, paint, side, art, v8 }) {
    for (const o of [...this.body.children]) this.body.remove(o)
    this.clear()
    const own = (this.owned = []), keep = (o) => (own.push(o), o)
    const [name, ink, accentTrim, msg, sub] = art.trims[id], sport = [1, 2, 4, 6].includes(id), end = pro ? 300 : 200
    const kind = kindOf(id), K = KINDS[kind], golf = kind === 'golf', e46 = kind === 'e46'
    const lining = id === 2 ? [0.06, 0.061, 0.066] : cloth, inlay = new T.Color(accentTrim).lerp(new T.Color(0x9aa0a8), e46 ? 0.35 : 0).toArray()
    const D = -0.38 * side, s = new Shell()
    this.D = D
    const put = (mesh) => { own.push(mesh.geometry); this.body.add(mesh); return mesh }

    // Dashboard: one swept section, deeper towards the doors.
    const curve = new T.CatmullRomCurve3(K.dash.map(([y, z]) => new T.Vector3(0, y, z)))
    s.add(surface(150, 40, (u, v) => { const x = (u - 0.5) * 1.5, p = curve.getPoint(1 - v), e = (abs(x) / 0.75) ** 4, open = abs(x - D) < 0.178 && p.y < -0.215 ? 0.19 : 0; return [x, p.y - 0.012 * e, p.z + 0.075 * e * (p.z + 1.1) - open] }), plastic, 0.78)
    // Inlay across the passenger side, following the dashboard.
    if (kind !== 'e36') {
      const line = Array.from({ length: 81 }, (_, i) => curve.getPoint(0.4 + i * 0.0075)), skin = (y) => line.reduce((a, b) => abs(b.y - y) < abs(a.y - y) ? b : a).z
      const [low, high] = golf ? [-0.262, -0.25] : [-0.352, -0.318]
      s.add(surface(40, 6, (u, v) => { const x = side * (0.19 + 0.555 * u), e = (abs(x) / 0.75) ** 4, y = low + (high - low) * v, z = skin(y); return [x, y - 0.012 * e, z + 0.075 * e * (z + 1.1) + 0.0035 + 0.003 * sin(PI * v)] }), inlay, golf ? 0.42 : 0.3, golf ? 0.4 : 0.75)
    } else s.add(rod([[0.2 * side, -0.262, -0.602], [0.45 * side, -0.262, -0.596], [0.68 * side, -0.262, -0.535]], 0.0016, 30, 5), dark, 0.6)
    for (const x of [-0.36, 0.3]) for (let i = 0; i < 9; i++) s.add(brick(0.05, 0.004, 0.012, 0.0015, 0), dark, 0.9, 0, at(x + (i - 4) * 0.057, -0.2235, -0.9, -PI / 2 + 0.12))
    // Instrument hood.
    const arch = slab(...K.hood), hole = slab(...K.hole)
    arch.holes.push(new T.Path(hole.getPoints(8).reverse()))
    s.add(new T.ExtrudeGeometry(arch, { depth: 0.2, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.008, bevelSegments: 3, curveSegments: 9 }), plastic, 0.74, 0, at(D, -0.268, -0.742, kind === 'e36' ? 0.1 : 0.035))
    s.add(new T.PlaneGeometry(K.hole[0] + 0.02, 0.23), dark, 0.9, 0, at(D, -0.293, -0.725, -0.34))

    // Gauges.
    const gauges = keep(picture(drawCluster(ink, end, sport, kind)))
    this.G.uGauges.value = gauges
    this.face = keep(new T.MeshStandardMaterial({ map: gauges, emissiveMap: gauges, emissive: 0xffffff, roughness: 0.5 }))
    const dash = new T.Group()
    dash.position.set(D, kind === 'e36' ? -0.288 : -0.301, -0.7); dash.rotation.x = -0.34
    const plate = new T.Mesh(new T.PlaneGeometry(0.348, 0.1405), this.face)
    own.push(plate.geometry); dash.add(plate)
    this.red = keep(new T.MeshStandardMaterial({ color: 0xd8300f, emissive: 0xff3c10, roughness: 0.5 }))
    const px = 0.348 / 1536, hand = (x, y, l, w) => {
      const pivot = new T.Group(), sh = new T.Shape()
      sh.moveTo(-0.24 * l, -w).lineTo(l, -w * 0.3).lineTo(l, w * 0.3).lineTo(-0.24 * l, w)
      const m = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.0009, bevelEnabled: false }), this.red), cap = new T.Mesh(new T.CylinderGeometry(w * 4.6, w * 5, 0.003, 18).rotateX(PI / 2), this.trim)
      cap.geometry.setAttribute('color', new T.Float32BufferAttribute(new Array(cap.geometry.attributes.position.count).fill(dark).flat(), 3))
      cap.geometry.setAttribute('rm', new T.Float32BufferAttribute(new Array(cap.geometry.attributes.position.count).fill([0.4, 0]).flat(), 2))
      own.push(m.geometry, cap.geometry)
      pivot.position.set((x - 768) * px, (310 - y) * px, 0.004); cap.position.z = 0.0015
      pivot.add(m, cap); dash.add(pivot)
      return pivot
    }
    this.hands = { speed: hand(K.speed, 300, 0.051, 0.0011), rpm: hand(K.rpm, 300, 0.051, 0.0011), fuel: hand(K.small[0], K.small[2], K.small[3] * 1.86e-4, 0.0008), temp: hand(K.small[1], K.small[2], K.small[3] * 1.86e-4, 0.0008) }
    // On-board display: gear, speed, warning lights.
    this.lcd = sheet(512, 128)
    this.lcdMap = keep(picture(this.lcd))
    this.lcdSkin = keep(new T.MeshStandardMaterial({ map: this.lcdMap, emissiveMap: this.lcdMap, emissive: 0xffffff, roughness: 0.35 }))
    const lcd = new T.Mesh(new T.PlaneGeometry(0.094, 0.0235), this.lcdSkin)
    own.push(lcd.geometry); lcd.position.set(0, kind === 'e36' ? -0.0565 : (310 - K.lcd) * px, 0.0015); dash.add(lcd)
    this.said = ''; this.ink = ink; this.end = end
    this.body.add(dash)

    // Centre console, turned towards the driver.
    const C = at(K.console[0] * side, -0.405, -0.543, -0.2, K.console[1] * side), on = (x, y, z, rx = 0, ry = 0, rz = 0) => C.clone().multiply(at(x, y, z, rx, ry, rz))
    s.add(brick(0.318, 0.43, 0.09, K.console[2], 0.005), plastic, 0.7, 0, on(0, 0, -0.05))
    this.panel = keep(picture(drawConsole(ink, name, (v8 ? 'V8 / ' : '') + msg, sub, kind)))
    this.panelSkin = keep(new T.MeshStandardMaterial({ map: this.panel, emissiveMap: this.panel, emissive: 0xffffff, roughness: 0.42 }))
    const board = new T.Mesh(new T.PlaneGeometry(0.29, 0.29 * 1024 / 768), this.panelSkin)
    own.push(board.geometry); board.applyMatrix4(on(0, 0, -0.0035)); this.body.add(board)
    const vent = (m, w, h) => {
      const f = slab(w, h, K.vent); f.holes.push(new T.Path(slab(w - 0.014, h - 0.014, K.vent * 0.625).getPoints(4).reverse()))
      s.add(new T.ExtrudeGeometry(f, { depth: 0.01, bevelEnabled: true, bevelSize: 0.0015, bevelThickness: 0.0015, bevelSegments: 2 }), plastic, 0.55, 0, m.clone().multiply(at(0, 0, 0)))
      s.add(new T.PlaneGeometry(w - 0.01, h - 0.01), [0.002, 0.002, 0.002], 1, 0, m.clone().multiply(at(0, 0, 0.0005)))
      for (let i = 1; i < 6; i++) s.add(new T.BoxGeometry(w - 0.013, 0.0018, 0.011), plastic, 0.6, 0, m.clone().multiply(at(0, (i / 6 - 0.5) * (h - 0.01), 0.006, 0.35)))
      for (let i = 1; i < 5; i++) s.add(new T.BoxGeometry(0.0014, h - 0.014, 0.006), dark, 0.7, 0, m.clone().multiply(at((i / 5 - 0.5) * w, 0, 0.0035)))
      s.add(brick(0.02, 0.006, 0.01, 0.002, 0.001), [0.05, 0.05, 0.055], 0.5, 0, m.clone().multiply(at(w * 0.18, 0, 0.013)))
    }
    for (const q of [-1, 1]) vent(on(q * 0.079, 0.146, 0), 0.112, 0.068)
    for (const q of [-1, 1]) s.add(new T.CylinderGeometry(0.0125, 0.0135, 0.014, 22).rotateX(PI / 2), [0.03, 0.03, 0.033], 0.42, 0, on(q * 0.105, 0.0475, 0.005))
    if (e46) for (const q of [-1, 1]) s.add(new T.BoxGeometry(0.003, 0.36, 0.004), inlay, 0.3, 0.75, on(q * 0.1515, -0.01, 0.0005))
    for (let i = -1; i < 2; i++) {
      if (e46 && !i) continue
      const x = i * (e46 ? 0.1035 : 0.0884), y = -0.0558
      s.add(new T.CylinderGeometry(0.0235, 0.026, 0.017, 28).rotateX(PI / 2), [0.028, 0.028, 0.03], 0.5, 0, on(x, y, 0.006))
      s.add(new T.TorusGeometry(0.0238, 0.0011, 6, 30), alloy, 0.3, 1, on(x, y, 0.0135))
      s.add(new T.BoxGeometry(0.0022, 0.017, 0.002), [0.8, 0.8, 0.8], 0.5, 0, on(x, y + 0.012, 0.0152, 0, 0, 0))
    }
    // Gear lever and tunnel.
    s.add(brick(0.24, 0.5, 0.18, 0.03, 0.01), plastic, 0.75, 0, at(0.02 * side, -0.68, -0.34, -PI / 2 + 0.1))
    s.add(new T.ConeGeometry(0.052, 0.12, 20, 4, true), hide, 0.6, 0, at(0, -0.55, -0.4))
    s.add(rod([[0, -0.55, -0.4], [0, -0.47, -0.41], [0, -0.44, -0.412]], 0.006, 8), alloy, 0.3, 1)
    s.add(new T.SphereGeometry(0.024, 20, 14).scale(1, 1.15, 1), hide, 0.42, 0, at(0, -0.425, -0.414))

    // Outer vents, light switch, glovebox and passenger grab line.
    vent(at(-0.655, -0.302, -0.533, -0.12, 0.3), 0.092, 0.066)
    vent(at(0.655, -0.302, -0.533, -0.12, -0.3), 0.092, 0.066)
    s.add(new T.CylinderGeometry(0.018, 0.02, 0.016, 24).rotateX(PI / 2), [0.03, 0.03, 0.033], 0.45, 0, at(D - 0.245 * side, -0.41, -0.592, -0.15, 0.2 * side))
    s.add(brick(0.4, 0.17, 0.012, 0.012, 0.004), plastic, 0.68, 0, at(0.41 * side, -0.4, -0.612, -0.22))
    s.add(brick(0.07, 0.018, 0.012, 0.005, 0.002), dark, 0.4, 0, at(0.41 * side, -0.345, -0.592, -0.22))

    // Doors, sills and side window frames.
    for (const q of [-1, 1]) {
      s.add(surface(20, 10, (u, v) => { const z = 0.75 - 1.65 * u, h = [[-0.205, 0.735], [-0.198, 0.715], [-0.2, 0.69], [-0.235, 0.672], [-0.34, 0.676], [-0.42, 0.69], [-0.44, 0.655], [-0.475, 0.648], [-0.5, 0.69], [-0.65, 0.7], [-0.9, 0.7]][Math.round((1 - v) * 10)]; return [q * h[1], h[0] - 0.03 * u, z] }), plastic, 0.72)
      s.add(brick(0.5, 0.13, 0.012, 0.02, 0.005), [0.05, 0.051, 0.056], 0.92, 0, at(q * 0.678, -0.35, -0.2, 0, -q * PI / 2))
      s.add(brick(0.11, 0.028, 0.02, 0.008, 0.003), dark, 0.4, 0, at(q * 0.664, -0.37, -0.3, 0, -q * PI / 2))
      s.add(beam([q * 0.745, -0.25, -1], [q * 0.578, 0.217, -0.45], 0.062, 0.058, 0.02), plastic, 0.66)
      s.add(beam([q * 0.578, 0.217, -0.465], [q * 0.56, 0.255, 0.75], 0.055, 0.05, 0.016), lining, 0.95)
      s.add(beam([q * 0.735, -0.21, 0.32], [q * 0.57, 0.24, 0.25], 0.09, 0.04, 0.012), plastic, 0.7)
      if (e46) s.add(brick(0.62, 0.02, 0.008, 0.008, 0.002), inlay, 0.3, 0.75, at(q * 0.6705, -0.275, -0.22, 0, -q * PI / 2))
      // Pull handle of the Golf stands upright in front of the armrest.
      if (golf) s.add(rod([[q * 0.668, -0.4, -0.42], [q * 0.636, -0.37, -0.42], [q * 0.632, -0.29, -0.43], [q * 0.664, -0.252, -0.44]], 0.011, 16, 9), dark, 0.5)
      // Mirror triangle and tweeter grille.
      s.add(brick(0.12, 0.1, 0.014, 0.03, 0.003), plastic, 0.66, 0, at(q * 0.715, -0.165, -0.79, 0.2, -q * 1.3))
    }
    // Roof lining, header, visors.
    s.add(surface(16, 12, (u, v) => { const x = (u - 0.5) * 1.16; return [x, 0.222 + 0.045 * v ** 0.6 - 0.03 * (abs(x) / 0.58) ** 3, -0.475 + 1.2 * v] }), lining, 0.97)
    s.add(beam([-0.58, 0.216, -0.462], [0.58, 0.216, -0.462], 0.06, 0.034, 0.01), lining, 0.95)
    for (const q of [-1, 1]) {
      s.add(brick(0.37, 0.13, 0.017, 0.022, 0.006), lining.map((v) => v * 0.9), 0.95, 0, at(q * 0.335, 0.216, -0.37, PI / 2 + 0.12))
    }
    // Black ceramic edge around the glass.
    const G = (x, y, z = 0) => [x, BASE[1] + LEAN[1] * y - LEAN[2] * z, BASE[2] + LEAN[2] * y + LEAN[1] * z]
    s.add(rod([G(-0.7, 0), G(-0.56, TALL), G(-0.4, TALL + 0.008), G(0.4, TALL + 0.008), G(0.56, TALL), G(0.7, 0)], 0.011, 60, 6), dark, 0.7)
    // Scuttle behind the bonnet.
    s.add(surface(20, 2, (u, v) => [(u - 0.5) * 1.42, -0.25 + 0.005 * v, -1.13 + 0.13 * v]), dark, 0.85)

    // Interior mirror.
    const M = at(-0.01 * side, 0.112, -0.5, 0.12, -0.52 * side)
    s.add(brick(0.236, 0.066, 0.026, 0.022, 0.006), dark, 0.5, 0, M)
    s.add(rod([[-0.01 * side, 0.12, -0.512], [0, 0.165, -0.512], [0, 0.215, -0.465]], 0.009, 10, 8), dark, 0.6)
    const looking = (w, h, k, m) => {
      const g = new T.ShapeGeometry(slab(w, h, h * 0.26), 6), p = g.attributes.position, uv = g.attributes.uv
      for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5)
      g.setAttribute('side', new T.Float32BufferAttribute(new Array(p.count).fill(k), 1))
      put(new T.Mesh(g.applyMatrix4(m), this.view))
    }
    looking(0.222, 0.054, 0, M.clone().multiply(at(0, 0, 0.0142)))
    for (const q of [-1, 1]) looking(0.148, 0.09, q < 0 ? 1 : 2, at(q * 0.88, -0.165, -0.755, 0, -q * (q === -side ? 0.36 : 0.72)))

    put(s.mesh(this.trim))

    // Bonnet and door mirrors carry the colour of the car.
    this.bonnet.color.set(paint)
    const nose = new Shell()
    nose.add(surface(36, 24, (u, v) => {
      const k = (u - 0.5) * 2, z = -1.075 - (golf ? 0.86 : 1.02) * v, w = 0.735 - 0.06 * v * v
      // Short, falling bonnet of the Golf; power dome and long creases on the E46.
      if (golf) return [k * w, -0.245 - 0.1 * v - 0.075 * v * v - 0.03 * k ** 4 + 0.008 * Math.exp(-(((abs(k) - 0.72 + 0.1 * v) * 12) ** 2)) - 0.9 * max(0, v - 0.94), z]
      if (e46) return [k * w, -0.243 - 0.07 * v - 0.058 * v * v - 0.04 * k ** 4 + 0.014 / (1 + Math.exp((abs(k) - 0.5 + 0.2 * v) * 34)) - 0.9 * max(0, v - 0.94), z]
      const rib = 0.012 * Math.exp(-(((abs(k) - 0.55 + 0.12 * v) * 13) ** 2))
      return [k * w, -0.243 - 0.075 * v - 0.055 * v * v - 0.035 * k ** 4 + rib - 0.1 * max(0, v - 0.94) * 9, z]
    }), [1, 1, 1])
    for (const q of [-1, 1]) nose.add(brick(0.185, 0.118, 0.075, 0.03, 0.012), [1, 1, 1], 0.3, 0, at(q * 0.885, -0.165, -0.8, 0, -q * 0.3))
    put(nose.mesh(this.bonnet))

    // Steering wheel; everything on it turns about the column.
    this.column = new T.Group()
    this.column.position.set(D, -0.304, -0.425); this.column.rotation.x = -0.42
    this.turn = new T.Group()
    this.column.add(this.turn)
    const w = new Shell(), c = new T.Color(ink), accent = [c.r, c.g, c.b], R = golf ? 0.183 : e46 ? 0.181 : 0.178
    w.add(new T.TorusGeometry(R, 0.0148, 16, 96), hide, 0.5)
    for (const a of [0.55, PI - 0.55, -0.62, PI + 0.62]) w.add(new T.TorusGeometry(R, 0.0165, 14, 12, 0.34), hide, 0.46, 0, at(0, 0, 0, 0, 0, a - 0.17))
    for (let i = 0; i < 132; i++) { const a = (i / 132) * PI * 2; w.add(new T.BoxGeometry(0.0046, 0.0011, 0.0011), accent.map((v) => v * 0.55), 0.8, 0, at(cos(a) * (R - 0.0133), sin(a) * (R - 0.0133), 0.0066, 0, 0, a + 0.95)) }
    w.add(new T.TorusGeometry(R, 0.0153, 14, 6, 0.085), accent, 0.55, 0, at(0, 0, 0, 0, 0, PI / 2 - 0.0425))
    if (e46) for (const [i, k] of [[0.02, 0.12, 0.72], [0.72, 0.05, 0.03]].entries()) w.add(new T.TorusGeometry(R, 0.0153, 14, 4, 0.05), k, 0.55, 0, at(0, 0, 0, 0, 0, PI / 2 + 0.0425 + i * 0.05))
    const spokes = golf ? [0.08, PI - 0.08, -0.82, PI + 0.82] : e46 ? [0.1, PI - 0.1, -PI / 2 - 0.2, -PI / 2 + 0.2] : [0.06, PI - 0.06, -PI / 2]
    for (const [n, a] of spokes.entries()) {
      const sh = new T.Shape(), l = R - 0.008, e = e46 && n > 1 ? 0.0115 : golf && n > 1 ? 0.018 : 0.024, sport = e46 ? n > 1 : id === 6
      sh.moveTo(0.035, -e).quadraticCurveTo(0.1, -e * 0.62, l, -e * 0.78).lineTo(l, e * 0.78).quadraticCurveTo(0.1, e * 0.62, 0.035, e)
      w.add(new T.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.004, bevelSegments: 3, curveSegments: 10 }), sport ? [0.2, 0.2, 0.21] : hide, sport ? 0.35 : 0.55, sport ? 0.9 : 0, at(0, 0, -0.016, 0, 0, a))
      for (let i = 0; i < 3; i++) if (sport && !e46) w.add(new T.CylinderGeometry(0.0055, 0.0055, 0.0185, 14).rotateX(PI / 2), [0.004, 0.004, 0.004], 1, 0, at(cos(a) * (0.085 + i * 0.026), sin(a) * (0.085 + i * 0.026), -0.012))
    }
    if (kind === 'e36') {
      w.add(new T.CylinderGeometry(0.047, 0.058, 0.03, 40).rotateX(PI / 2), hide, 0.6, 0, at(0, 0, 0.003))
      w.add(new T.SphereGeometry(0.0475, 32, 10, 0, PI * 2, 0, PI / 2).rotateX(PI / 2).scale(1, 1, 0.2), hide, 0.55, 0, at(0, 0, 0.018))
    } else {
      // Airbag pad: a soft shield on the E46, a wide cushion on the Golf.
      w.add(golf ? brick(0.17, 0.118, 0.036, 0.04, 0.009) : brick(0.128, 0.112, 0.036, 0.046, 0.009), hide, 0.58, 0, at(0, golf ? -0.004 : -0.006, 0.0085))
      w.add(golf ? brick(0.178, 0.126, 0.018, 0.043, 0.003) : brick(0.136, 0.12, 0.018, 0.049, 0.003), dark, 0.7, 0, at(0, golf ? -0.004 : -0.006, -0.002))
    }
    w.add(new T.TorusGeometry(0.0205, 0.0014, 8, 36), alloy, 0.25, 1, at(0, 0, 0.0275))
    for (const q of [-1, 1]) if (kind === 'e36') w.add(brick(0.034, 0.013, 0.006, 0.004, 0.0015), [0.035, 0.035, 0.038], 0.5, 0, at(q * 0.078, 0.004 , 0.0015))
    else if (e46) for (const h of [0, 1]) w.add(brick(0.03, 0.012, 0.006, 0.004, 0.0015), [0.045, 0.045, 0.049], 0.45, 0, at(q * 0.092, 0.003 + h * 0.0145, 0.0005, 0, 0, q * 0.1))
    const rim = w.mesh(this.trim)
    own.push(rim.geometry); this.turn.add(rim)
    const badge = sheet(256, 256), b = badge.getContext('2d')
    b.fillStyle = '#08090b'; b.fillRect(0, 0, 256, 256)
    if (golf) {
      b.fillStyle = '#0d1c3c'; b.fillRect(0, 0, 256, 256)
      b.strokeStyle = '#dfe6ee'; b.lineWidth = 13; b.lineJoin = 'miter'
      b.beginPath(); b.arc(128, 128, 104, 0, 7); b.stroke()
      b.beginPath(); b.moveTo(88, 40); b.lineTo(128, 122); b.lineTo(168, 40); b.stroke()
      b.beginPath(); b.moveTo(43, 84); b.lineTo(95, 210); b.lineTo(128, 138); b.lineTo(161, 210); b.lineTo(213, 84); b.stroke()
    } else {
      for (let i = 0; i < 4; i++) { b.beginPath(); b.moveTo(128, 128); b.arc(128, 128, 74, (i * PI) / 2, ((i + 1) * PI) / 2); b.fillStyle = i % 2 ? '#1886d8' : '#f2f4f6'; b.fill() }
      b.strokeStyle = '#cfd5db'; b.lineWidth = 5; b.beginPath(); b.arc(128, 128, 74, 0, 7); b.stroke()
      b.fillStyle = '#fff'; b.font = 'bold 34px Arial'; b.textAlign = 'center'; b.fillText('B M W', 128, 43)
    }
    this.badge = keep(new T.MeshStandardMaterial({ map: keep(picture(badge)), roughness: 0.3 }))
    const logo = new T.Mesh(new T.CircleGeometry(0.0202, 36), this.badge)
    own.push(logo.geometry); logo.position.z = 0.0282; this.turn.add(logo)
    this.warp = null
    if (golf) {
      // Japczan's warp drive has its button on the left spoke.
      const key = sheet(256, 256), q = key.getContext('2d')
      q.fillStyle = '#071620'; q.fillRect(0, 0, 256, 256)
      q.strokeStyle = '#49e7de'; q.lineWidth = 16; q.beginPath(); q.arc(128, 128, 104, 0, 7); q.stroke()
      q.fillStyle = '#89fff9'; q.font = 'bold 58px Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('WARP', 128, 132)
      const map = keep(picture(key))
      this.warp = keep(new T.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, roughness: 0.4 }))
      const knob = new T.Mesh(new T.CircleGeometry(0.0165, 32), this.warp)
      own.push(knob.geometry); knob.position.set(-0.124, 0.012, 0.003); this.turn.add(knob)
    }
    const st = new Shell()
    st.add(new T.CylinderGeometry(0.036, 0.045, 0.16, 26).rotateX(PI / 2), plastic, 0.7, 0, at(0, 0, -0.11))
    for (const q of [-1, 1]) { st.add(rod([[q * 0.03, 0.012, -0.05], [q * 0.1, 0.03, -0.045], [q * 0.158, 0.042, -0.036]], 0.0055, 12, 8), plastic, 0.5); st.add(brick(0.03, 0.013, 0.01, 0.004, 0.002), plastic, 0.45, 0, at(q * 0.166, 0.0435, -0.035, 0, 0, q * 0.2)) }
    const stalks = st.mesh(this.trim)
    own.push(stalks.geometry); this.column.add(stalks)
    this.body.add(this.column)

    // Wipers lie on the outside of the glass.
    const frame = new T.Group()
    frame.position.set(...BASE)
    frame.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(1, 0, 0), new T.Vector3(...LEAN), new T.Vector3(0, -LEAN[2], LEAN[1])))
    this.wipers = PIVOT.map(([x, y]) => {
      const k = new Shell(), g = new T.Group()
      k.add(rod([[0, 0, -0.03], [0.1, 0.004, -0.034], [0.345, 0, -0.02]], 0.0052, 14, 6), dark, 0.55)
      k.add(new T.CylinderGeometry(0.012, 0.014, 0.02, 14).rotateX(PI / 2), dark, 0.5, 0, at(0, 0, -0.026))
      k.add(brick(0.45, 0.008, 0.007, 0.002, 0.001), dark, 0.6, 0, at(0.35, 0, -0.013)).add(new T.BoxGeometry(0.446, 0.003, 0.011), [0.004, 0.004, 0.004], 0.9, 0, at(0.35, -0.001, -0.007))
      const m = k.mesh(this.trim)
      own.push(m.geometry); g.position.set(x, y, 0); g.add(m); frame.add(g)
      return g
    })
    this.body.add(frame)

    // Glass: windscreen and two door windows.
    const p = [], gp = [], pane = (f, x0, x1, y1, k) => {
      const quad = [[x0(0), 0], [x1(0), 0], [x1(1), y1], [x0(1), y1]]
      for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...f(...quad[i])); gp.push(...quad[i], k) }
    }
    pane(G, (v) => -0.7 + 0.14 * v, (v) => 0.7 - 0.14 * v, TALL, 0)
    for (const q of [-1, 1]) pane((x, y) => [q * (0.735 - 0.38 * y), -0.205 + y, x - 0.32], (v) => -0.55 + 0.38 * v, () => 0.62, 0.44, 1)
    const panes = new T.BufferGeometry()
    panes.setAttribute('position', new T.Float32BufferAttribute(p, 3)); panes.setAttribute('g', new T.Float32BufferAttribute(gp, 3))
    const glass = put(new T.Mesh(panes, this.glass))
    glass.renderOrder = 9; glass.frustumCulled = false
    this.G.uInk.value.set(ink); this.G.uDriver.value = D

    // Air freshener on the mirror and the driver's own card on the dash.
    const tree = sheet(256, 420), tg = tree.getContext('2d')
    tg.setTransform(3.1, 0, 0, 3.1, 0, 0)
    art.freshener(tg, 41, 1, ['#154738', '#151923', '#952924', '#6a402b', '#77471d', '#164f93', '#28645f'][id])
    this.scent = keep(new T.MeshStandardMaterial({ map: keep(picture(tree)), alphaTest: 0.45, side: T.DoubleSide, roughness: 0.85 }))
    this.hang = new T.Group()
    this.hang.position.set(0.02 * side, 0.094, -0.478); this.hang.rotation.order = 'YXZ'
    const leaf = new T.Mesh(new T.PlaneGeometry(0.092, 0.151), this.scent)
    own.push(leaf.geometry); leaf.position.y = -0.0755; leaf.rotation.y = -0.5 * side; this.hang.add(leaf)
    this.body.add(this.hang)
    const card = sheet(560, 200), cg = card.getContext('2d')
    cg.setTransform(3, 0, 0, 3, 276, 105)
    art.token(cg, pilot)
    this.card = keep(new T.MeshStandardMaterial({ map: keep(picture(card)), alphaTest: 0.4, roughness: 0.8, side: T.DoubleSide }))
    const note = new T.Mesh(new T.PlaneGeometry(0.15, 0.0536), this.card)
    own.push(note.geometry); this.rest = golf ? -0.172 : -0.181; note.position.set(0.06 * side, this.rest, -0.7); note.rotation.set(-0.35, -0.4 * side, 0, 'YXZ'); this.body.add(note)
    this.note = note; this.side = side
  }

  // Returns false until the shaders are ready; the drawn cockpit fills in.
  prepare(spec, renderer, target) {
    const key = [spec.id, spec.pilot, spec.pro, spec.paint, spec.side, spec.v8].join('|')
    if (key !== this.key) {
      this.key = key
      this.build(spec)
      if (!this.linked && !this.linking) {
        this.linking = true
        this.scene.environment = this.lighting.environment('default')
        renderer.setRenderTarget(target)
        const job = renderer.compileAsync(this.scene, this.camera)
        renderer.setRenderTarget(null)
        job.then(() => { this.linked = true }, (e) => console.error('SUDETY 2.0 kokpit', e))
      }
    }
    this.ready = !!this.linked
    return this.ready
  }

  update(dt, { car, speed, rpm, gear, high, t, turn, sway, camera, pose, sky, name, night }) {
    const U = this.lighting.U, ink = this.ink, lamps = sky.lamps
    // Same view direction as the outside camera, relative to the body.
    const cam = this.camera
    cam.fov = camera.fov; cam.aspect = camera.aspect; cam.updateProjectionMatrix()
    cam.position.set(this.D + sway.x, sway.y, sway.z)
    const body = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -pose.yaw)
    cam.quaternion.copy(body.invert()).multiply(camera.quaternion)

    this.turn.rotation.z = -turn
    // A tall screen shows only the driver's half: bring both keepsakes there.
    const tall = camera.aspect < 0.9, q = this.side
    this.hang.position.x = tall ? this.D + 0.125 * q : 0.02 * q
    if (tall) this.note.position.set(this.D + 0.07 * q, -0.122, -0.66); else this.note.position.set(0.06 * q, this.rest, -0.7)
    const ease = (h, v) => { h.at = h.at === undefined ? v : h.at + (v - h.at) * (1 - Math.exp(-dt * 22)); h.rotation.z = -(START + SWEEP * min(1.02, max(0, h.at))) }
    const { hands } = this
    ease(hands.speed, (speed * 3.6) / this.end); ease(hands.rpm, rpm / 8000)
    const little = (h, v) => { h.rotation.z = PI * 0.82 - v * PI * 0.64 }
    little(hands.fuel, 0.62 + 0.01 * sway.roll); little(hands.temp, 0.5 - 0.32 * Math.exp(-t / 25))
    const lit = [gear, Math.round(speed * 3.6), high ? 1 : 0, car.lock > 0.3 ? 1 : 0, car.crash?.dead ? 1 : 0, telltale.bits].join('|')
    if (lit !== this.said) {
      this.said = lit
      const g = this.lcd.getContext('2d')
      g.fillStyle = '#120a04'; g.fillRect(0, 0, 512, 128)
      g.textBaseline = 'middle'; g.fillStyle = ink; g.textAlign = 'left'; g.font = 'bold 78px monospace'; g.fillText(gear, 22, 68)
      g.textAlign = 'right'; g.font = 'bold 66px monospace'; g.fillText(Math.round(speed * 3.6) + ' km/h', 372, 68)
      g.textAlign = 'center'; g.font = 'bold 44px Arial'
      if (high) { g.fillStyle = '#57a8ff'; g.fillText('≡D', 412, 66) }
      if (car.lock > 0.3) { g.fillStyle = '#ff3b26'; g.fillText('(!)', 474, 66) }
      // Repeaters of the indicators in the top corners of the display.
      g.fillStyle = '#3dff7c'
      for (const [bit, x, k] of [[1, 440, -1], [2, 492, 1]]) if (telltale.bits & bit) { g.beginPath(); g.moveTo(x + 15 * k, 22); g.lineTo(x - 9 * k, 6); g.lineTo(x - 9 * k, 38); g.fill() }
      this.lcdMap.needsUpdate = true
    }

    // Interior light: sky through the glass, snow lit by the beams, gauges.
    const z = U.uHorizon.value, k = this.lighting.U.uLampOn.value
    this.scene.environment = this.lighting.environment(name)
    this.hemi.color.setRGB(z.x, z.y, z.z); this.hemi.groundColor.setRGB(z.x * 0.25, z.y * 0.25, z.z * 0.25)
    this.hemi.intensity = night ? 11 : 1.7
    this.road.intensity = 0.16 * (k.x + k.y) * (high ? 1.5 : 1)
    const c = U.uKeyC.value, d = U.uKeyD.value, a = pose.yaw, e = 1e-5 + max(c.x, c.y, c.z)
    this.sun.color.setRGB(c.x / e, c.y / e, c.z / e)
    this.sun.intensity = e * (night ? 0.5 : 0.75)
    this.sun.position.set(d.x * cos(a) + d.z * sin(a), d.y, -d.x * sin(a) + d.z * cos(a))
    this.lamp.position.set(this.D, -0.2, -0.56); this.lamp.color.set(ink); this.lamp.intensity = lamps ? 0.011 : 0
    // Passing street lamps and the patrol beacon sweep across the cabin.
    let best = 0
    this.pass.intensity = 0
    for (const [p, col] of [...U.uSpot.value.map((v, i) => [v, U.uSpotC.value[i]]), [U.uBeacP.value, U.uBeacC.value]]) {
      const x = p.x - pose.x, y = p.y - 1.3, w = p.z - pose.z, r = x * x + y * y + w * w, f = max(col.x, col.z) / (r + 2)
      if (f <= best) continue
      best = f
      this.pass.color.setRGB(col.x, col.y, col.z).multiplyScalar(1 / max(col.x, col.y, col.z))
      this.pass.intensity = f * 1.1
      this.pass.position.set(x * cos(a) + w * sin(a), y, -x * sin(a) + w * cos(a))
    }
    const glow = lamps ? (night ? 0.8 : 0.45) : 0.02
    this.face.emissiveIntensity = glow; this.panelSkin.emissiveIntensity = glow * 0.75; this.lcdSkin.emissiveIntensity = lamps ? glow : 0.5
    this.red.emissiveIntensity = lamps ? 1.4 : 0.12
    if (this.warp) this.warp.emissiveIntensity = lamps ? glow * 1.3 : 0.35
    this.view.uniforms.uAmb.value.setRGB(z.x, z.y, z.z)

    // Freshener: a damped pendulum driven by the same forces as the driver.
    this.swingRate += ((max(-0.6, min(0.6, sway.latG * 0.5)) - this.swing) * 41 - this.swingRate * 3.2) * dt; this.swing += this.swingRate * dt
    this.nodRate += ((max(-0.45, min(0.45, sway.longG * 0.4)) - this.nod) * 41 - this.nodRate * 3.2) * dt; this.nod += this.nodRate * dt
    this.hang.rotation.set(-this.nod, 0, -this.swing)

    const G = this.G
    G.uFall.value = sky.snow; G.uRainy.value = sky.rain ? 1 : 0; G.uLamps.value = lamps; G.uSpeedy.value = speed
    G.uCabinGlow.value.set(this.pass.color.r, this.pass.color.g, this.pass.color.b).multiplyScalar(best * 0.07)
    const fall = max(sky.snow, sky.rain ? 1 : 0), P = (G.uPeriod.value = fall > 0.6 ? 1.75 : fall > 0.03 ? 6 : 0)
    const ph = P ? (U.uTime.value % P) / 0.72 : 0, at0 = ph < 2 ? 0.5 - 0.5 * cos(PI * ph) : 0
    for (const g of this.wipers) g.rotation.z = 0.02 + (ARC - 0.02) * at0
  }

  // The world behind the car, seen in the mirrors.
  reflect(renderer, scene, pose, size) {
    if (this.mirror.width !== size * 4) this.mirror.setSize(size * 4, size)
    const r = this.rear, f = [sin(pose.yaw), -cos(pose.yaw)]
    r.position.set(pose.x - f[0] * 1.6, pose.y + 1.25, pose.z - f[1] * 1.6)
    r.lookAt(r.position.x - f[0], r.position.y - 0.035, r.position.z - f[1])
    renderer.setRenderTarget(this.mirror)
    renderer.render(scene, r)
  }

  render(renderer, target) {
    renderer.setRenderTarget(target)
    renderer.setClearColor(0, 0)
    renderer.render(this.scene, this.camera)
  }

  clear() { for (const o of this.owned || []) o.dispose(); this.owned = [] }
  dispose() {
    this.clear()
    for (const o of [this.glass, this.trim, this.bonnet, this.view, this.mirror]) o.dispose()
    this.ready = false
  }
}
