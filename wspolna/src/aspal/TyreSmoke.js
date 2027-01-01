import * as T from '../../three.js'

const { sin, cos, abs, min, max, random, exp, floor, PI } = Math
const SMOKE = 0, DUST = 1, MIST = 2, STEAM = 3, GRAIN = 4

// The billows come from a texture baked once: computing them for every pixel of
// hundreds of overlapping puffs halved the frame rate in thick smoke.
// r: billows, g and b: their slope, a: slow swirls. Repeats every 16 units.
let billows
function bakeBillows() {
  if (billows) return billows
  const size = 256, span = 16, cells = new Float32Array(128 * 128), rough = new Float32Array(size * size), data = new Uint8Array(size * size * 4)
  let seed = 7
  for (let i = 0; i < cells.length; i++) { seed = (seed * 16807) % 2147483647; cells[i] = seed / 2147483647 }
  const noise = (x, y, period) => {
    const X = floor(x), Y = floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
    const at = (i, j) => cells[((j % period) << 7) + (i % period)]
    return (at(X, Y) * (1 - a) + at(X + 1, Y) * a) * (1 - b) + (at(X, Y + 1) * (1 - a) + at(X + 1, Y + 1) * a) * b
  }
  const unit = span / size, step = Math.round(0.35 / unit)
  for (let j = 0, k = 0; j < size; j++) for (let i = 0; i < size; i++, k++) {
    const x = i * unit, y = j * unit
    rough[k] = noise(x, y, 16) * 0.52 + noise(x * 2 + 7, y * 2 + 7, 32) * 0.3 + noise(x * 4 + 3, y * 4 + 3, 64) * 0.18
    data[k * 4 + 3] = noise(x + 5, y + 11, 16) * 255
  }
  for (let j = 0, k = 0; j < size; j++) for (let i = 0; i < size; i++, k++) {
    data[k * 4] = rough[k] * 255
    data[k * 4 + 1] = (rough[j * size + ((i + step) % size)] - rough[k]) * 127 + 128
    data[k * 4 + 2] = (rough[((j + step) % size) * size + i] - rough[k]) * 127 + 128
  }
  billows = new T.DataTexture(data, size, size)
  billows.wrapS = billows.wrapT = T.RepeatWrapping
  billows.magFilter = T.LinearFilter; billows.minFilter = T.LinearMipmapLinearFilter
  billows.generateMipmaps = true; billows.needsUpdate = true
  return billows
}

// Tyre smoke, dust and spray of ASPAL as lit volumes standing in the scene.
// It only reads the slip that the physics reports. The pool is fixed, so
// nothing is allocated while driving.
export class TyreSmoke {
  constructor(U) {
    const N = (this.max = 520)
    this.S = new Float32Array(N * 12)
    this.next = 0
    this.due = [0, 0, 0, 0, 0]
    const geo = new T.InstancedBufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
    geo.setIndex([0, 1, 2, 0, 2, 3])
    this.a = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(T.DynamicDrawUsage)
    this.b = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(T.DynamicDrawUsage)
    geo.setAttribute('a', this.a); geo.setAttribute('b', this.b)
    this.light = { uBillow: { value: bakeBillows() }, uDepth: { value: null }, uSmall: { value: new T.Vector3() }, uLens: { value: new T.Vector2() }, uSun: { value: new T.Vector3() }, uSunD: { value: new T.Vector3(0, 1, 0) }, uAir: { value: new T.Vector3() }, uCar: { value: new T.Vector3() }, uNose: { value: new T.Vector3() }, uHead: { value: 0 }, uTail: { value: 0 }, uInside: { value: 0 } }
    this.mesh = new T.Mesh(geo, new T.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: this.light,
      // The alpha of the frame keeps how much of the world still shows through.
      blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
      vertexShader: `uniform vec3 uCar;uniform float uInside;attribute vec4 a,b;varying vec2 q,seed;varying vec3 at,right,up;varying float age,alpha,kind,wide,far;
void main(){
 if(b.x<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
 float s=sin(b.y),k=cos(b.y);
 vec3 e=(viewMatrix*vec4(a.xyz,1.)).xyz;
 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
 e.xy+=position.xy*a.w*vec2(1.,.82);far=-e.z;
 at=a.xyz+(right*position.x+up*position.y*.82)*a.w;
 q=position.xy;seed=vec2(b.y*5.3,b.y*2.1)+vec2(k,s)*.2;age=b.w;kind=b.z;wide=a.w;
 // Puffs right in front of the lens dissolve instead of filling the screen.
 alpha=b.x*smoothstep(.5,2.4,-e.z);
 alpha*=mix(1.,.16+.6*smoothstep(7.,26.,-e.z),uInside);
 // The driver must see the car: smoke between it and the camera stays thin.
 vec3 k3=(viewMatrix*vec4(uCar,1.)).xyz,c3=(viewMatrix*vec4(a.xyz,1.)).xyz;
 float off=length(c3.xy/max(.5,-c3.z)-k3.xy/max(.5,-k3.z))*max(1.,-k3.z);
 alpha*=1.-.86*(1.-smoothstep(1.6+a.w,3.4+a.w,off))*smoothstep(-.6,1.2,c3.z-k3.z);
 if(kind>3.5)alpha=b.x;
 gl_Position=projectionMatrix*vec4(e,1.);
}`,
      fragmentShader: `varying vec2 q,seed;varying vec3 at,right,up;varying float age,alpha,kind,wide,far;
uniform vec3 uSun,uSunD,uAir,uCar,uNose;uniform float uHead,uTail;uniform sampler2D uBillow,uDepth;uniform vec3 uSmall;uniform vec2 uLens;
void main(){
 float r=dot(q,q);if(r>1.)discard;
 // The small buffer has no depth of its own: compare with the finished scene.
 float room=1.;
 if(uSmall.z>.5){
  float solid=uLens.y/(texture2D(uDepth,gl_FragCoord.xy/uSmall.xy).r*2.-1.+uLens.x);
  room=clamp((solid-far)*5.+.5,0.,1.);if(room<=0.)discard;
 }
 if(kind>3.5){gl_FragColor=vec4(vec3(.2,.165,.125)*(1.+.4*sin(seed.x*3.))*(uAir*.7+uSun*.3),alpha*smoothstep(1.,.6,r));return;}
 vec2 p=q*(1.5+.5*wide)+seed*9.;
 p+=vec2(texture2D(uBillow,(p*.8+age*1.7)/16.).a,texture2D(uBillow,(p*.8+9.-age*1.3)/16.).a)*.9;
 vec3 b=texture2D(uBillow,p/16.).rgb;
 float d=b.r,body=pow(1.-r,1.1);
 // Old smoke is eaten away from the edges, so puffs merge into one cloud.
 float a=room*alpha*body*smoothstep(.2+.22*age,.74+.12*age,d+.34*body);
 a*=smoothstep(.0,.16+.2*wide,at.y);
 if(a<.004)discard;
 // Bulging normal with the noise relief on top.
 float gx=b.g*2.-1.,gy=b.b*2.-1.;
 vec3 N=normalize(right*(q.x-gx*3.2)+up*(q.y-gy*3.2)+cross(right,up)*sqrt(max(.05,1.-r)));
 vec3 ray=normalize(at-cameraPosition);
 float through=pow(max(0.,dot(ray,uSunD)),6.);
 vec3 tint=kind<.5?vec3(.86,.87,.89):kind<1.5?vec3(.5,.4,.29):kind<2.5?vec3(.8,.86,.92):kind<3.5?vec3(.95,.97,1.):vec3(.3,.25,.19);
 vec3 c=tint*(uSun*(.13+.17*max(0.,.4+.6*dot(N,uSunD))+.3*through*(1.-a))+uAir*(.62+.3*N.y));
 vec3 w=at-uCar;float f=dot(w,uNose),m=length(w-uNose*f);
 c+=tint*vec3(1.,.93,.8)*uHead*smoothstep(1.5,4.,f)*smoothstep(.55,.0,m/max(1.,f))*9./(8.+f*f);
 vec3 t=w+uNose*2.3-vec3(0.,.65,0.);
 c+=tint*vec3(1.,.07,.02)*uTail/(1.2+dot(t,t)*1.6);
 gl_FragColor=vec4(c,a);
}`,
    }))
    this.mesh.frustumCulled = false
    this.mesh.visible = false
    this.mesh.renderOrder = 6
    this.U = U
  }
  // Smoke is soft, so a quarter of the pixels is enough. In thick smoke every
  // pixel is covered by dozens of puffs, which makes this the heaviest part of
  // the picture. Stones are too small for it and stay in the full picture.
  prepareSmall(frame) {
    const w = Math.ceil(frame.width / 2), h = Math.ceil(frame.height / 2)
    if (!this.small) {
      this.small = new T.WebGLRenderTarget(w, h, { type: frame.texture.type, depthBuffer: false })
      const copy = new T.ShaderMaterial({
        uniforms: { uSmoke: { value: this.small.texture } }, depthTest: false, depthWrite: false, transparent: true, toneMapped: false,
        // The small picture holds light, its alpha what still shows through.
        blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.SrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.SrcAlphaFactor,
        vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: 'varying vec2 u;uniform sampler2D uSmoke;void main(){gl_FragColor=texture2D(uSmoke,u);}',
      })
      this.copy = new T.Mesh(new T.PlaneGeometry(2, 2), copy)
      this.copy.frustumCulled = false
    }
    if (this.small.width !== w || this.small.height !== h) this.small.setSize(w, h)
  }
  // Linked while the game loads, not in the first slide.
  compile(renderer, frame, camera) {
    this.prepareSmall(frame)
    renderer.setRenderTarget(this.small); renderer.compile(this.mesh, camera)
    renderer.setRenderTarget(frame); renderer.compile(this.copy, camera)
  }
  drawSmall(renderer, frame, camera) {
    this.prepareSmall(frame)
    const { width: w, height: h } = this.small, L = this.light
    const P = camera.projectionMatrix.elements, auto = renderer.autoClear, alpha = renderer.getClearAlpha(), color = renderer.getClearColor(new T.Color())
    L.uDepth.value = frame.depthTexture; L.uSmall.value.set(w, h, 1); L.uLens.value.set(P[10], P[14])
    this.mesh.visible = true
    renderer.autoClear = false
    renderer.setRenderTarget(this.small)
    renderer.setClearColor(0, 1); renderer.clear(true, false, false); renderer.setClearColor(color, alpha)
    renderer.render(this.mesh, camera)
    L.uDepth.value = null; L.uSmall.value.z = 0
    renderer.setRenderTarget(frame)
    renderer.render(this.copy, camera)
    renderer.autoClear = auto
  }
  reset() { this.S.fill(0); this.mesh.visible = false; this.last = null }
  add(kind, x, y, z, dx, dy, dz, size, life, alpha) {
    const o = this.next * 12, s = this.S
    this.next = (this.next + 1) % this.limit
    s[o] = x; s[o + 1] = y; s[o + 2] = z; s[o + 3] = dx; s[o + 4] = dy; s[o + 5] = dz
    s[o + 6] = size; s[o + 7] = 0; s[o + 8] = life; s[o + 9] = alpha; s[o + 10] = kind; s[o + 11] = random() * 6.28
  }
  count(kind, dt, rate) {
    this.due[kind] += dt * rate
    const n = floor(this.due[kind]); this.due[kind] -= n
    return min(n, 8)
  }
  // amount: particle setting of the profile, 0 when smoke is switched off.
  update({ t, x, z, yaw, v, car, amount, wet, storm, sun, night, brake, lamps, inside, others = [] }) {
    let dt = this.last == null ? 0 : t - this.last
    this.last = t
    // A replay that jumps, or a new run, starts with clean air.
    if (dt < 0 || dt > 0.6) { this.reset(); this.last = t; dt = 0 }
    dt = min(dt, 0.05)
    this.limit = [1, 130, 240, 380, 520][amount] || 520
    this.light.uInside.value = inside ? 1 : 0
    const L = this.light, U = this.U, haze = U.haze.value, C = cos(yaw), S = sin(yaw)
    L.uSun.value.set(sun.color.r, sun.color.g, sun.color.b).multiplyScalar(sun.intensity * (night ? 0.12 : 0.8))
    L.uSunD.value.copy(U.sunDir.value)
    L.uAir.value.set(haze.r, haze.g, haze.b)
    L.uCar.value.set(x, 0.6, z); L.uNose.value.set(S, 0, -C)
    L.uHead.value = lamps * (night ? 1 : 0.35); L.uTail.value = lamps * (brake ? 0.9 : 0.28)
    const wind = storm ? 7 : 0.75
    if (dt && amount) {
      this.emit(dt, { x, z, yaw, v, car, wet, amount, share: 1 })
      // The patrol and the second player burn their tyres in the same air.
      for (const o of others) if (abs(o.x - x) + abs(o.z - z) < 110) this.emit(dt, { ...o, wet, amount, share: 0.6 })
    }
    if (dt && (car.crash?.leak || car.fail?.boil != null)) this.boil(dt, x, z, yaw, v, car, amount)
    this.advance(dt, wind)
  }
  // Coolant boiling over: out of the grille and along the gap of the bonnet.
  boil(dt, x, z, yaw, v, car, amount) {
    const C = cos(yaw), S = sin(yaw), travel = yaw - (car.slip || 0) + (car.reverse ? PI : 0), calm = 1 - min(0.6, v / 30)
    for (let i = this.count(STEAM, dt, (13 + 7 * max(1, amount)) * (car.crash?.dead || car.fail?.boil != null ? 1.5 : 1)); i--;) {
      const u = (random() - 0.5) * 1.15, low = random() < 0.3, w = low ? -2.02 : -1.25 - 0.55 * random()
      this.add(STEAM, x + C * u - S * w, low ? 0.5 : 0.92, z + S * u + C * w, sin(travel) * v * 0.55 + (random() - 0.5) * 0.6, (0.9 + 1.1 * random()) * calm + 0.3, -cos(travel) * v * 0.55 + (random() - 0.5) * 0.6,
        0.1 + 0.1 * random(), 1.3 + 1.5 * random(), 0.3 + 0.2 * random())
    }
  }
  emit(dt, { x, z, yaw, v, car, wet, amount, share }) {
    const C = cos(yaw), S = sin(yaw)
    const slip = min(1.4, abs(car.slip || 0)), gas = car.gas || 0, spin = max(0, car.spin || 0), travel = yaw - (car.slip || 0) + (car.reverse ? PI : 0)
    {
      const slide = car.drifting || car.circle > 0.32 || (car.lock > 0.6 && v > 3), burn = spin > 0.68 && gas > 0.5
      const many = (0.45 + 0.2 * amount) * share, thin = 1.35 - 0.11 * amount
      const puff = (kind, side, w, size, life, alpha, lift, drag, push) => {
        const u = side * (0.74 + 0.14 * random())
        this.add(kind, x + C * u - S * w, 0.16, z + S * u + C * w,
          sin(travel) * v * drag - S * push + (random() - 0.5) * 1.5, lift * (0.5 + random()), -cos(travel) * v * drag + C * push + (random() - 0.5) * 1.5, size * (0.8 + 0.5 * random()), life * (0.75 + 0.5 * random()), alpha * thin)
      }
      const side = () => (random() < 0.5 ? -1 : 1)
      // A rear rim without its tyre has nothing left that could smoke.
      const gone = car.lostTyres ?? car.fail?.bare ?? 0, rubber = [-1, 1].filter((s) => !(gone & (s < 0 ? 2 : 8)))
      if (!car.sandMask && (slide || burn)) {
        const load = min(1, 0.3 + slip * 0.85 + (car.lock || 0) * 0.3 + (car.circle || 0) * 0.45 + (burn ? 0.35 : 0))
        if (!wet && rubber.length) for (let i = this.count(SMOKE, dt, many * 0.5 * rubber.length * (26 + 62 * load)); i--;) puff(SMOKE, rubber[Math.floor(random() * rubber.length)], 1.5, 0.34 + 0.2 * load, 1.7 + 1.9 * load, 0.18 + 0.34 * load, 0.45 + 0.75 * load, 0.3, 0.5 + 2.2 * min(1, spin))
      }
      // Stones and clods fly on their own arcs, hidden by the car like anything solid.
      if (car.sandMask && v > 0.6) {
        const force = min(1, v / 17 + 0.32 * slip)
        for (let i = this.count(GRAIN, dt, many * (12 + 95 * force)); i--;) {
          const u = side() * (0.74 + 0.14 * random()), w = random() < 0.75 ? 1.42 : -1.25, out = Math.sign(u) * (0.4 + 2.4 * random()), kick = (0.5 + 3.6 * random()) * force
          this.add(GRAIN, x + C * u - S * w, 0.06, z + S * u + C * w, C * out + sin(travel) * v * 0.5 - S * kick, (1.2 + 3 * random()) * (0.4 + 0.6 * force), S * out - cos(travel) * v * 0.5 + C * kick, 0.009 + 0.022 * random() ** 3, 0.75, 1)
        }
        const k = min(1, v / 16 + 0.4 * slip)
        for (let i = this.count(DUST, dt, many * (8 + 46 * k)); i--;) puff(DUST, side(), 1.45, 0.3, 1.2 + 1.2 * k, (wet ? 0.08 : 0.3) * (0.35 + 0.65 * k), 0.5 + 0.7 * k, 0.4, 0.6)
      } else if (wet && v > 4) {
        const k = min(1, v / 26 + 0.4 * slip)
        for (let i = this.count(MIST, dt, many * 58 * k); i--;) puff(MIST, side(), random() < 0.7 ? 1.55 : -1.2, 0.2 + 0.2 * k, 0.6 + 0.5 * k, 0.17 + 0.17 * k, 0.8 + 1.1 * k, 0.45, 0.4)
      }
    }
  }
  advance(dt, wind) {
    const A = this.a.array, B = this.b.array, s = this.S
    let last = 0, grains = 0
    for (let i = 0; i < this.max; i++) {
      const o = i * 12, k = i * 4
      if (!s[o + 8]) { B[k] = 0; continue }
      const age = (s[o + 7] += dt), u = age / s[o + 8], kind = s[o + 10]
      if (u >= 1) { s[o + 8] = 0; B[k] = 0; continue }
      if (kind === GRAIN) {
        grains++
        s[o + 4] -= 9.6 * dt
        s[o] += s[o + 3] * dt; s[o + 1] += s[o + 4] * dt; s[o + 2] += s[o + 5] * dt
        if (s[o + 1] < 0.015) { s[o + 1] = 0.015; s[o + 4] = 0; s[o + 3] *= 0.6; s[o + 5] *= 0.6 }
        A[k] = s[o]; A[k + 1] = s[o + 1]; A[k + 2] = s[o + 2]; A[k + 3] = s[o + 6]
        B[k] = min(1, 5 - 5 * u); B[k + 1] = s[o + 11]; B[k + 2] = kind; B[k + 3] = u
        last = i + 1
        continue
      }
      const drag = exp(-dt * 1.6), sway = sin(age * 2.3 + s[o + 11] * 3) * 0.5
      s[o + 3] = s[o + 3] * drag + (wind + sway) * (1 - drag); s[o + 5] = s[o + 5] * drag + (wind * 0.35 - sway) * (1 - drag)
      s[o + 4] = s[o + 4] * exp(-dt * 0.8) - (kind === SMOKE ? 0 : kind === STEAM ? -0.35 * dt : 0.5 * dt)
      s[o + 6] += dt * (kind === SMOKE ? 1.05 : kind === DUST ? 0.8 : 0.95) * (1 - 0.45 * u)
      s[o] += s[o + 3] * dt; s[o + 1] = max(0.08, s[o + 1] + s[o + 4] * dt); s[o + 2] += s[o + 5] * dt
      A[k] = s[o]; A[k + 1] = s[o + 1] + s[o + 6] * 0.35; A[k + 2] = s[o + 2]; A[k + 3] = s[o + 6]
      B[k] = s[o + 9] * min(1, u * 14) * (1 - u) ** 1.25
      B[k + 1] = s[o + 11]; B[k + 2] = kind; B[k + 3] = u
      last = i + 1
    }
    this.mesh.geometry.instanceCount = last
    this.alive = last > 0
    this.grains = grains
    this.a.needsUpdate = this.b.needsUpdate = true
  }
}
