import * as T from '../../three.js'
import { Sculptor, mix, clamp, smooth } from './Sculpt.js'

// Wheels in the hub's own axes: the axle runs along x, the outer face is +x on
// the right and -x on the left. Contact radius .327 and width stay as in the game.
const { abs, sin, cos, PI, max, min } = Math
let wall

// Sidewall lettering, one texture for every tyre in the game.
function lettering() {
  if (wall) return wall
  const c = document.createElement('canvas'), n = 1024
  c.width = c.height = n
  const g = c.getContext('2d')
  g.translate(n / 2, n / 2); g.textAlign = 'center'; g.textBaseline = 'middle'
  const arc = (text, font, r, from, gap, fill) => {
    g.font = font; g.fillStyle = fill
    let a = from
    for (const ch of text) {
      const w = (g.measureText(ch).width + gap) / r
      g.save(); g.rotate(a + w / 2); g.translate(0, -r); g.fillText(ch, 0, 0); g.restore()
      a += w
    }
  }
  const R = n / 2
  for (const k of [0, 1]) arc('#DRYFTEM', 'italic 900 46px Arial', R * 0.83, k * PI - 0.4, 5, 'rgba(205,205,198,.82)')
  for (const k of [0, 1]) arc('225/45 R17  ·  ASPAL SPORT', '600 24px Arial', R * 0.82, k * PI + 1.12, 3, 'rgba(120,120,122,.7)')
  g.strokeStyle = 'rgba(110,110,112,.28)'; g.lineWidth = 3
  for (const r of [0.735, 0.925]) { g.beginPath(); g.arc(0, 0, R * r, 0, PI * 2); g.stroke() }
  for (let i = 0; i < 180; i++) { g.save(); g.rotate((i / 180) * PI * 2); g.fillStyle = 'rgba(100,100,102,.2)'; g.fillRect(-1, -R * 0.985, 2, R * 0.05); g.restore() }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8
  wall = new T.MeshStandardMaterial({ map, transparent: true, roughness: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })
  wall.tyreWall = true
  return wall
}
// Tread blocks and scuffed shoulders are drawn by the shader from hub position.
// Each wheel has its own state, all of them share one program.
function rubberSkin() {
  const m = new T.MeshStandardMaterial({ color: 0x17181a, roughness: 0.88 })
  // Way to the ground seen from the turning hub and how flat the tyre is; wear, heat.
  const U = (m.tyre = { uDown: { value: new T.Vector3(-1, 0, 0) }, uWorn: { value: new T.Vector2() } })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTy;uniform vec3 uDown;').replace('#include <begin_vertex>', `#include <begin_vertex>
vTy=position;
if(uDown.z>0.){
 // An empty tyre lies on the road and spills over the rim, the rim stays round.
 float h=dot(position.yz,uDown.xy),r=length(position.yz);
 transformed.yz-=uDown.xy*max(0.,h-.26);
 transformed.x*=1.+.42*smoothstep(.12,.27,h)*smoothstep(.22,.27,r)*(1.-.45*smoothstep(.3,.327,r));
}`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vTy;uniform vec3 uDown;uniform vec2 uWorn;
float tH(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float tN(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(tH(i),tH(i+vec2(1,0)),u.x),mix(tH(i+vec2(0,1)),tH(i+1.),u.x),u.y);}`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
{
 float r=length(vTy.yz),a=atan(vTy.y,vTy.z)*11.4592,x=vTy.x,crown=smoothstep(.312,.322,r);
 // Swept grooves, wider towards the shoulder, siped blocks between.
 float k=fract(a+abs(x)*9.),w=fwidth(a)*1.5;
 float cut=1.-smoothstep(.05,.05+w+.03,min(k,1.-k));
 float side=smoothstep(.018,.03,abs(x));
 float sipe=1.-smoothstep(.02,.02+w,abs(fract(a*2.+.5+abs(x)*20.)-.5));
 float bald=smoothstep(.1,.8,uWorn.x);
 diffuseColor.rgb*=mix(1.,1.-(.8*cut*side+.3*sipe*side)*(1.-bald),crown*(1.-smoothstep(.25,.9,w)));
 float dust=.5+.5*sin(atan(vTy.y,vTy.z)*7.+x*40.);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.102,.092),smoothstep(.29,.322,r)*(.3+.22*dust));
 roughnessFactor=mix(.72,.95,crown);
 if(uWorn.x+uWorn.y+uDown.z>0.){
  float turn=atan(vTy.y,vTy.z),far=1.-smoothstep(.25,.9,w);
  // Scrubbed tread: fine grain across, rolled-up crumbs at the shoulders.
  float grain=tN(vec2(turn*46.,x*30.)),crumb=tN(vec2(turn*64.,x*170.));
  float used=crown*smoothstep(.02,.35,uWorn.x);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.048,.047,.047)*(.65+.7*mix(.5,grain,far)),used*.8);
  diffuseColor.rgb*=1.-used*.55*smoothstep(.6,.8,crumb)*smoothstep(.05,.085,abs(x))*far;
  // Near the end the canvas shows through on the inner shoulder.
  float cord=crown*smoothstep(.8,.97,uWorn.x)*smoothstep(.42,.62,tN(vec2(turn*3.,x*14.)+7.));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.185,.16)*(.6+.4*step(.5,fract(x*260.))),cord*.75*far);
  // Hot rubber turns sticky: darker, with a dull shine.
  float hot=crown*uWorn.y;
  diffuseColor.rgb*=1.-.45*hot;
  roughnessFactor=mix(roughnessFactor,.42+.2*grain,hot*(1.-cord));
  // Gashes of a burst carcass.
  float gash=uDown.z*smoothstep(.66,.72,tN(vec2(turn*7.,r*34.+x*9.)))*smoothstep(.25,.28,r);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.004),gash*.9);
 }
}`)
  }
  m.customProgramCacheKey = () => 'tyre2'
  return m
}

// Rim styles by name: number of spokes, how they split and how deep they sit.
const STYLES = {
  twin: { n: 5, split: 0.17, w: [0.046, 0.031], dish: 0.034, lip: 0.018 },
  cross: { n: 10, cross: 0.31, w: [0.017, 0.0125], dish: 0.03, lip: 0.026 },
  star: { n: 5, w: [0.062, 0.05], dish: 0.026, lip: 0.016 },
  double: { n: 5, split: 0.13, w: [0.031, 0.026], dish: 0.04, lip: 0.012 },
  blade: { n: 9, w: [0.028, 0.034], dish: 0.022, lip: 0.012 },
  multi: { n: 12, w: [0.021, 0.0155], dish: 0.036, lip: 0.03 },
  sport: { n: 7, w: [0.04, 0.026], dish: 0.05, lip: 0.022 },
}

export function dressWheels({ model, wheels, discs, tyres }, spec, { chrome, gap }) {
  const style = STYLES[spec.rim] || STYLES.twin, face = lettering()
  // Each axle has its own discs: they do not heat up alike.
  const irons = [0, 1].map((i) => {
    const m = new T.MeshStandardMaterial({ color: 0x8d9195, metalness: 0.85, roughness: 0.34 })
    m.hot = true
    if (discs) discs[i] = m
    return m
  })
  const hat = new T.MeshStandardMaterial({ color: 0x3c3835, metalness: 0.5, roughness: 0.7 })
  const inner = new T.MeshStandardMaterial({ color: 0x2b2d30, metalness: 0.6, roughness: 0.6 })
  for (const wheel of wheels) {
    const rubber = rubberSkin()
    if (tyres) tyres[wheels.indexOf(wheel)] = rubber.tyre
    const side = Math.sign(wheel.position.x), rearAxle = wheel.position.z > 0
    wheel.position.x = side * (spec.W - 0.128)
    const hub = wheel.children[0], caliper = wheel.children[1]
    const rim = hub.children.find((o) => o.material.metalness > 0.8).material
    rim.metalness = 0.92; rim.roughness = 0.2
    for (const o of [...hub.children]) { hub.remove(o); o.geometry.dispose() }
    const S = new Sculptor(() => hub)
    const lathe = (m, pts, seg = 64) => { const g = new T.LatheGeometry(pts.map((p) => new T.Vector2(p[0], p[1] * -side)), seg); g.rotateZ(PI / 2); m.side = T.DoubleSide; return S.add(g, m) }
    // Tyre: bead, bulged wall, square shoulder, four grooves round the tread
    const tread = []
    for (const [a, b] of [[0.094, 0.052], [0.044, 0.026], [0.018, -0.018], [-0.026, -0.044], [-0.052, -0.094]]) tread.push([0.327 - max(0, abs(a) - 0.06) * 0.09, a], [0.327 - max(0, abs(b) - 0.06) * 0.09, b], [0.319, b - 0.0012], [0.319, b - 0.0068])
    tread.length -= 2
    lathe(rubber, [[0.214, 0.084], [0.222, 0.094], [0.236, 0.101], [0.258, 0.1085], [0.282, 0.111], [0.303, 0.1085], [0.316, 0.103], [0.3225, 0.098], ...tread, [0.3225, -0.098], [0.316, -0.103], [0.29, -0.111], [0.245, -0.106], [0.214, -0.09]], 72)
    const ringGeo = new T.RingGeometry(0.236, 0.3, 72, 1), p = ringGeo.attributes.position, uv = ringGeo.attributes.uv
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); uv.setXY(i, 0.5 + x / 0.64, 0.5 + y / 0.64) }
    ringGeo.rotateY((side * PI) / 2); ringGeo.translate(side * 0.1125, 0, 0)
    S.add(ringGeo, face).userData.lettering = true
    // Barrel with a polished lip and a stepped seat for the spokes
    lathe(chrome, [[0.2235, 0.099], [0.2255, 0.103], [0.2225, 0.1065], [0.2165, 0.105], [0.2125, 0.099], [0.2095, 0.092 - style.lip]], 72)
    lathe(rim, [[0.2095, 0.092 - style.lip], [0.2, 0.086 - style.lip], [0.1965, 0.07 - style.lip], [0.199, 0.03]], 64)
    lathe(inner, [[0.199, 0.03], [0.196, -0.04], [0.2, -0.1], [0.216, -0.104]], 48)
    // Spokes: tapered blades that dish towards the hub, crowned on the face
    const x0 = 0.088 - style.lip, blade = (a0, a1, w0, w1, r0 = 0.03, r1 = 0.2) => {
      const across = [[-1, -0.022], [-0.98, -0.005], [-0.8, 0.0], [-0.3, 0.0025], [0.3, 0.0025], [0.8, 0.0], [0.98, -0.005], [1, -0.022]]
      const f = (u, v) => {
        const q = v * (across.length - 1), i = min(across.length - 2, max(0, Math.floor(q))), k = q - i
        const c = mix(across[i][0], across[i + 1][0], k), h = mix(across[i][1], across[i + 1][1], k)
        const r = mix(r0, r1, u), a = mix(a0, a1, u), w = (mix(w0, w1, u) + 0.014 * (1 - smooth(0, 0.22, u)) + 0.01 * smooth(0.84, 1, u)) / 2
        const x = x0 - style.dish * (1 - u) ** 1.7 + h
        return [side * x, r * cos(a) - c * w * sin(a), r * sin(a) + c * w * cos(a)]
      }
      S.patch(rim, 12, 21, f, { flip: side < 0 })
    }
    for (let k = 0; k < style.n; k++) {
      const a = (k / style.n) * PI * 2
      if (style.cross) { blade(a, a + style.cross, ...style.w, 0.05); blade(a, a - style.cross, ...style.w, 0.05) }
      else if (style.split) for (const s of [-1, 1]) blade(a + s * style.split * 0.62, a + s * style.split, ...style.w)
      else blade(a, a, ...style.w)
    }
    // Hub: dished centre, five bolts, cap with roundel, valve
    const xc = x0 - style.dish
    lathe(rim, [[0.071, xc - 0.02], [0.07, xc - 0.002], [0.062, xc + 0.005], [0.037, xc + 0.006], [0.034, xc + 0.001], [0.001, xc + 0.001]], 40)
    lathe(gap, [[0.032, xc + 0.001], [0.031, xc + 0.006], [0.028, xc + 0.0085], [0.001, xc + 0.0095]], 28)
    for (let j = 0; j < 5; j++) {
      const a = (j * PI * 2) / 5 + 0.3, y = 0.05 * cos(a), z = 0.05 * sin(a)
      S.place(gap, new T.CylinderGeometry(0.0105, 0.0105, 0.004, 16).rotateX(PI / 2), [side * (xc + 0.005), y, z], [side, 0, 0])
      S.place(chrome, new T.CylinderGeometry(0.0072, 0.008, 0.012, 6).rotateX(PI / 2), [side * (xc + 0.009), y, z], [side, 0, 0])
    }
    S.rod(gap, [side * (x0 - 0.004), 0.183, 0.03], [side * (x0 + 0.018), 0.176, 0.03], 0.0036)
    // Ventilated disc: friction ring, slots, hat
    const xd = -0.02, disc = rearAxle ? 0.148 : 0.158
    lathe(irons[+rearAxle], [[0.088, xd + 0.012], [disc - 0.002, xd + 0.012], [disc, xd + 0.01], [disc, xd - 0.01], [disc - 0.002, xd - 0.012], [0.088, xd - 0.012]], 56)
    lathe(hat, [[0.09, xd + 0.0125], [0.088, xd + 0.02], [0.07, xd + 0.022], [0.001, xd + 0.022]], 32)
    for (let j = 0; j < 12; j++) {
      const a = (j / 12) * PI * 2
      S.strip(gap, 5, (t, off) => { const r = mix(0.098, disc - 0.008, t), b = a + 0.34 * t; return [side * (xd + 0.0122 + off), r * cos(b), r * sin(b)] }, 0.0026, { lift: 0.0003 })
    }
    lathe(inner, [[0.187, -0.05], [0.05, -0.054]], 40)
    // Caliper: rounded casting that clasps the disc, fixed to the upright
    if (caliper) {
      const paint = caliper.material
      wheel.remove(caliper); caliper.geometry.dispose()
      const C = new Sculptor(() => wheel), fwd = rearAxle ? -1 : 1
      const casting = (r0, r1, a0, a1, x, d) => C.patch(paint, 14, 16, (u, v) => {
        const q = v * PI * 2, c = cos(q), s = sin(q), k = 1 / (abs(c) ** 5 + abs(s) ** 5) ** 0.2, a = mix(a0, a1, u), e = (1 - abs(u * 2 - 1) ** 6) ** 0.3
        return [side * (x + (d * c * k * (0.6 + 0.4 * e)) / 2), mix(r0, r1, 0.5 + (s * k * e) / 2) * sin(a), fwd * mix(r0, r1, 0.5 + (s * k * e) / 2) * cos(a)]
      })
      casting(0.104, 0.172, -0.42, 0.42, xd + 0.026, 0.034)
      casting(0.158, 0.18, -0.4, 0.4, xd, 0.08)
      C.block(new T.MeshStandardMaterial({ color: 0xe9e6de, roughness: 0.5 }), side * (xd + 0.0435), 0, fwd * 0.138, 0.0016, 0.052, 0.013, 0.0007)
      wheel.userData.caliper = true
      // Damper and spring glimpsed behind the wheel
      const steel = inner
      C.rod(steel, [-side * 0.12, 0.02, 0], [-side * 0.17, 0.33, 0], 0.024); C.tube(paint, Array.from({ length: 34 }, (_, i) => { const a = (i / 33) * PI * 10, h = i / 33; return [-side * (0.135 + 0.03 * h) + 0.042 * cos(a), 0.12 + h * 0.2, 0.042 * sin(a)] }), 0.0062, { n: 100, sides: 5 })
    }
  }
}
