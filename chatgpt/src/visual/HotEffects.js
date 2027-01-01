import * as T from '../../three.js'
import { hotLight } from '../vehicles/Finish.js'

const { sin, cos, abs, min, max, exp, sqrt } = Math
const STREAK = 0, FIRE = 1, HALO = 2, POOL = 3
const G = 9.81

// Everything that glows by itself: grinding sparks, exhaust flames and the
// light they throw on the road. One additive draw call with a fixed pool. The
// whole picture is a function of time, so a replay can be wound to any moment.
export class HotEffects {
  constructor(scene) {
    const N = (this.max = 640), geo = new T.InstancedBufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
    geo.setIndex([0, 1, 2, 0, 2, 3])
    const lane = (name) => {
      const a = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(T.DynamicDrawUsage)
      geo.setAttribute(name, a)
      return a
    }
    this.a = lane('a'); this.b = lane('b'); this.c = lane('c')
    this.n = 0
    const mesh = (this.mesh = new T.Mesh(geo, new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide,
      // Adds light only: the alpha of the frame belongs to the smoke.
      blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
      vertexShader: `attribute vec4 a,b,c;varying vec2 q;varying vec3 tint;varying float kind,seed,high;
void main(){
 high=1.;
 q=position.xy;kind=b.w;seed=c.w;tint=c.rgb;
 vec4 e=viewMatrix*vec4(a.xyz,1.);
 if(kind<.5){
  vec4 f=viewMatrix*vec4(b.xyz,1.);
  vec3 d=f.xyz-e.xyz,s=cross(d,mix(e.xyz,f.xyz,.5));
  float z=max(.1,-mix(e.z,f.z,.5)),w=max(a.w,z*.0011);
  // Far streaks keep a visible width and lose brightness instead.
  tint*=a.w/w;
  e.xyz=mix(e.xyz,f.xyz,position.y*.5+.5)+normalize(s+vec3(1e-6,0.,0.))*w*position.x;
 }else if(kind<2.5){
  e.xy+=position.xy*a.w;
  // Height above the road, to melt the glow into it instead of cutting it.
  high=a.y+(position.x*viewMatrix[1][0]+position.y*viewMatrix[1][1])*a.w;
 }
 else e=viewMatrix*vec4(a.xyz+vec3(position.x,0.,position.y)*a.w,1.);
 gl_Position=projectionMatrix*e;
}`,
      fragmentShader: `varying vec2 q;varying vec3 tint;varying float kind,seed,high;
float h(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+1.),u.x),u.y);}
void main(){
 float k;
 if(kind<.5)k=(1.-q.x*q.x)*smoothstep(-1.,.7,q.y);
 else{
  float r=dot(q,q);if(r>1.)discard;
  k=(1.-r)*(1.-r);
  if(kind<1.5){
   float d=n(q*2.3+seed)*.6+n(q*5.1-seed*1.7)*.4;
   k=smoothstep(.3,.95,(1.-r)*.95+d*.62-.2);
  }else k*=k*smoothstep(0.,.3,high);
 }
 gl_FragColor=vec4(tint*k,0.);
}`,
    })))
    // Layer 1 is seen by the player's camera only, never by the shadow passes.
    mesh.layers.set(1)
    mesh.frustumCulled = false
    mesh.visible = false
    mesh.renderOrder = 7
    scene.add(mesh)
  }
  clear() {
    this.n = 0; this.mesh.visible = false
    for (const c of hotLight.uHotC.value) c.set(0, 0, 0)
  }
  // Light on the bodywork: 0 the flames, 1 the strongest contact.
  shine(i, x, y, z, r, g, b) {
    const c = hotLight.uHotC.value[i]
    if (r <= c.x) return
    c.set(r, g, b); hotLight.uHotP.value[i].set(x, y, z)
  }
  // Glow of burning indicators round the lenses and, after dark, on the road.
  // spots: centres of the lenses in the axes of the car.
  blink(bits, [X, , Z, yaw], spots, lift, broken, dark) {
    const S = sin(yaw), C = cos(yaw)
    for (const [a, y, b] of spots || []) {
      const s = a < 0 ? -1 : 1, end = b > 0 ? 1 : -1, flank = abs(b) < 1.5
      if (!(bits & (s < 0 ? 1 : 2)) || (!flank && broken & (1 << ((s > 0 ? 2 : 0) + (end > 0 ? 1 : 0))))) continue
      const x = a + 0.05 * s, z = b + (flank ? 0 : 0.07 * end), k = (dark ? 0.3 : 0.1) * (flank ? 0.6 : 1)
      this.put(HALO, X + C * x - S * z, y + lift, Z + S * x + C * z, flank ? 0.1 : 0.27, 0, 0, 0, k, k * 0.36, k * 0.04, 0)
      if (!dark || flank) continue
      const u = a + 0.3 * s, w = b + 0.5 * end
      this.put(POOL, X + C * u - S * w, lift + 0.035, Z + S * u + C * w, 1.15, 0, 0, 0, 0.09, 0.034, 0.004, 0)
    }
  }
  put(kind, x, y, z, w, X, Y, Z, r, g, b, seed) {
    if (this.n >= this.max) return
    const i = this.n++ * 4, { a: { array: A }, b: { array: B }, c: { array: C } } = this
    A[i] = x; A[i + 1] = y; A[i + 2] = z; A[i + 3] = w
    B[i] = X; B[i + 1] = Y; B[i + 2] = Z; B[i + 3] = kind
    C[i] = r; C[i + 1] = g; C[i + 2] = b; C[i + 3] = seed
  }
  commit() {
    if (!(this.mesh.visible = this.n > 0)) return
    this.mesh.geometry.instanceCount = this.n
    this.a.needsUpdate = this.b.needsUpdate = this.c.needsUpdate = true
  }

  // Red-hot metal torn off by a contact `age` seconds ago.
  sparks(e, age) {
    if (e.scatter || age > 1.5) return
    const wood = /świerk|drzew|zaspa|choin|krzak/i.test(e.kind || ''), hit = e.impact || 0
    const count = e.rim ? 5 + 9 * e.rim : e.scrape ? 16 : min(74, 8 + hit * 0.95) * (wood ? 0.15 : 1)
    const v = min(30, e.v || 0), fx = sin(e.yaw || 0), fz = -cos(e.yaw || 0), base = e.at * 13.7
    const force = e.rim ? 1.3 + 1.7 * e.rim : e.scrape ? 1.6 : 1.8 + min(5, hit * 0.075), y0 = e.rim ? 0.02 : e.scrape ? 0.3 : 0.42
    for (let j = 0; j < count; j++) {
      const p = hash(base + j), q = hash(base + j * 1.7 + 5), s = hash(base + j * 2.3 + 11), u = hash(base + j * 3.1 + 17)
      const life = 0.28 + 0.95 * u * u
      if (age >= life) continue
      const turn = p * 6.283, wide = force * (0.35 + s)
      const vx = e.nx * force * (0.3 + q) + cos(turn) * wide + fx * v * (0.25 + 0.5 * q)
      const vz = e.nz * force * (0.3 + q) + sin(turn) * wide + fz * v * (0.25 + 0.5 * q)
      const vy = 0.5 + (e.scrape ? 2.2 : 3.6) * s * s + 1.1 * p
      const near = e.rim ? 0.1 : 0.3, x = e.cx + (p - 0.5) * near, z = e.cz + (s - 0.5) * near, y = (e.rim ? 0.02 : 0.1) + y0 * q
      const back = max(0, age - 0.02)
      flight(A3, age, x, y, z, vx, vy, vz)
      flight(B3, back, x, y, z, vx, vy, vz)
      // Cooling steel: white, yellow, orange, dull red.
      const heat = 1 - age / life, glow = 9 * heat * heat
      this.put(STREAK, B3[0], B3[1], B3[2], 0.0035 + 0.0035 * u, A3[0], A3[1], A3[2], glow * 1.25, glow * (0.16 + 0.62 * heat), glow * 0.42 * heat * heat, 0)
    }
    const flash = (e.rim ? 0.45 : 1) * exp(-age * (e.scrape ? 16 : 11)) * (e.scrape ? 0.22 : min(1, 0.12 + hit * 0.02)) * (wood ? 0.1 : 1)
    if (flash > 0.01) {
      this.put(POOL, e.cx, 0.035, e.cz, 1.5, 0, 0, 0, flash * 1.1, flash * 0.55, flash * 0.17, 0)
      this.put(HALO, e.cx, 0.4, e.cz, 0.55, 0, 0, 0, flash * 0.7, flash * 0.36, flash * 0.12, 0)
      // The burst hangs just outside the panel it came from.
      this.shine(1, e.cx + e.nx * 0.25, 0.45, e.cz + e.nz * 0.25, flash * 3, flash * 1.5, flash * 0.5)
    }
  }

  // Unburnt mixture lighting up behind the pipes. tips: outlets in the axes of the car.
  flame(age, [X, , Z, yaw], tips, lift, turbo) {
    const u = age / 0.17
    if (u < 0 || u >= 1 || !tips) return
    const S = sin(yaw), C = cos(yaw), at = tips.userData.at || [], power = min(1, u * 9 + 0.35) * (1 - u) ** 0.7
    const groups = []
    // A twin outlet burns as one tongue.
    for (const [x, y, z] of at) {
      const near = groups.find((g) => abs(g[0] - x) < 0.2)
      if (near) { near[0] = (near[0] + x) / 2; near[3] = 1 } else groups.push([x, y * tips.scale.y + tips.position.y + lift, z, 0])
    }
    // Both sides of a double exhaust make one light behind the bumper.
    const cx = groups.reduce((q, g) => q + g[0], 0) / (groups.length || 1), cz = (groups[0]?.[2] ?? 2.3) + 0.3
    this.shine(0, X + C * cx - S * cz, 0.24 + lift, Z + S * cx + C * cz, 2.6 * power, 1.05 * power, 0.28 * power)
    const reach = (turbo ? 0.95 : 0.62) * (0.45 + 0.75 * sin(min(1, u * 1.7) * 1.57))
    for (const [x, y, z, twin] of groups) {
      const spot = (d, up) => [X + C * x - S * (z + d), y + up, Z + S * x + C * (z + d)]
      for (let j = 0; j < 9; j++) {
        const f = j / 8, d = 0.02 + reach * f ** 1.15, wob = sin(age * 95 + j * 1.9 + x * 7) * 0.03 * f
        const p = spot(d, 0.07 * f * f + wob), g = power * (1 - 0.72 * f)
        const w = (0.07 + 0.075 * sin(f * 2.6)) * (twin ? 1.15 : 1) * (1 + 0.25 * u)
        // Blue at the outlet, white-yellow in the heart, orange where it tears.
        const r = f < 0.2 ? 0.9 + 9 * f : 2.7, gr = f < 0.2 ? 1.5 + 2 * f : 1.75 * (1 - f) ** 0.9 + 0.32, b = f < 0.2 ? 3.6 - 13 * f : 0.75 * (1 - f) ** 3
        this.put(FIRE, p[0], p[1], p[2], w, 0, 0, 0, r * g, gr * g, b * g, age * 41 + j * 3.7 + x * 9)
      }
      const h = spot(0.24, 0.02), p = spot(0.4, 0)
      this.put(HALO, h[0], h[1], h[2], 0.75, 0, 0, 0, 0.75 * power, 0.3 * power, 0.09 * power, 0)
      this.put(POOL, p[0], lift + 0.035, p[2], 1.35, 0, 0, 0, 0.62 * power, 0.25 * power, 0.07 * power, 0)
    }
  }
}

const A3 = [0, 0, 0], B3 = [0, 0, 0]
const hash = (n) => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }

// Closed-form flight with air drag and up to three bounces off the road.
function flight(out, t, x, y, z, vx, vy, vz) {
  const reach = (1 - exp(-1.5 * t)) / 1.5
  out[0] = x + vx * reach; out[2] = z + vz * reach
  let left = t, up = vy, from = y
  for (let i = 0; i < 3; i++) {
    const land = (up + sqrt(up * up + 2 * G * max(0, from - 0.012))) / G
    if (left < land) { out[1] = max(0.012, from + up * left - 0.5 * G * left * left); return }
    left -= land; up = (G * land - up) * 0.38; from = 0.012
  }
  out[1] = 0.012
}
export { flight, hash }
