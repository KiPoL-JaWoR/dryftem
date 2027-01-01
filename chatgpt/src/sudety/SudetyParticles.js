import * as T from '../../three.js'
import { noiseGLSL, beamGLSL } from './SudetyLighting.js'
import { airGLSL, softGLSL } from './SudetyWeather.js'

const { sin, cos, abs, min, max, random, PI, hypot, atan2, exp } = Math
const DUST = 0, CRUMB = 1, VAPOUR = 2, DRIFT = 3, SMOKE = 4, STEAM = 5

// One pool for everything airborne except the snowfall itself. Nothing is
// allocated while driving: the oldest puff is reused.
export class SudetyParticles {
  constructor(lighting, shared, tiles) {
    const N = (this.max = 900)
    this.state = new Float32Array(N * 12)
    this.next = 0
    this.limit = N
    const geo = new T.InstancedBufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
    geo.setIndex([0, 1, 2, 0, 2, 3])
    this.a = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4)
    this.b = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4)
    this.a.setUsage(T.DynamicDrawUsage); this.b.setUsage(T.DynamicDrawUsage)
    geo.setAttribute('a', this.a); geo.setAttribute('b', this.b)
    this.material = new T.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false,
      uniforms: { ...lighting.U, ...shared, uSnowTex: { value: tiles.snow.texture } },
      vertexShader: `attribute vec4 a,b;varying vec2 q;varying vec4 c;varying vec3 v,w;varying float vz,rad;varying vec2 seed;
${noiseGLSL}${beamGLSL}${airGLSL}
void main(){
 if(b.x<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec3 e=(viewMatrix*vec4(a.xyz,1.)).xyz;
 float s=sin(b.y),k=cos(b.y);
 vec2 o=vec2(position.x*k-position.y*s,position.x*s+position.y*k)*a.w;
 if(b.z>2.5&&b.z<3.5)o=position.xy*a.w*vec2(2.6,.55);
 e.xy+=o;
 q=position.xy;rad=a.w;seed=vec2(b.y*3.7,b.w);vz=-e.z;
 w=a.xyz;v=vec3(o,b.z);
 vec3 light=airLight(a.xyz+vec3(0.,a.w*.2,0.));
 c=vec4(light*exp(-uDensity*vz*.7),b.x*smoothstep(.25,1.4,vz));
 gl_Position=projectionMatrix*vec4(e,1.);
}`,
      fragmentShader: `varying vec2 q;varying vec4 c;varying vec3 v,w;varying float vz,rad;varying vec2 seed;uniform sampler2D uSnowTex;${softGLSL}
void main(){
 float r=dot(q,q);if(r>1.)discard;
 float a;
 if(v.z>.5&&v.z<1.5)a=c.a*smoothstep(1.,.3,r);
 else{
  float n=texture2D(uSnowTex,q*.13+seed).b*.62+texture2D(uSnowTex,q*.34-seed*1.3).b*.38;
  a=c.a*pow(1.-r,1.35)*smoothstep(.22,.72,n+.16*(1.-r));
 }
 // Fade where the puff meets the ground or a body instead of cutting it.
 a*=clamp((sceneZ()-vz)/(.12+rad*.5),0.,1.);
 if(a<.003)discard;
 gl_FragColor=vec4(c.rgb*(.8+.35*q.y),a);
}`,
    })
    this.mesh = new T.Mesh(geo, this.material)
    this.mesh.frustumCulled = false
    this.emit = [0, 0, 0, 0, 0, 0, 0]
  }
  add(kind, x, y, z, dx, dy, dz, size, life, alpha) {
    const o = this.next * 12, s = this.state
    this.next = (this.next + 1) % this.limit
    s[o] = x; s[o + 1] = y; s[o + 2] = z; s[o + 3] = dx; s[o + 4] = dy; s[o + 5] = dz
    s[o + 6] = size; s[o + 7] = 0; s[o + 8] = life; s[o + 9] = alpha; s[o + 10] = kind; s[o + 11] = random() * 6.28
  }
  reset() { this.state.fill(0) }
  rate(i, dt, perSecond) {
    this.emit[i] += dt * perSecond
    const n = Math.floor(this.emit[i]); this.emit[i] -= n
    return min(n, 12)
  }
  update(dt, pose, car, wind, sky, gust, amount, chimneys, camera, others = []) {
    const s = this.state, { x, y, z, yaw } = pose, S = sin(yaw), C = cos(yaw), v = car.speed || 0
    const slip = min(1.4, abs(car.slip || 0)), travel = yaw - (car.slip || 0) + (car.reverse ? PI : 0)
    const gas = car.gas || 0, spin = max(0, car.spin || 0), dry = !sky.rain
    const at = (u, w) => [x + C * u - S * w, z + S * u + C * w]
    const bare = !!sky.bare, gone = car.lostTyres ?? car.fail?.bare ?? 0
    if (dt > 0 && amount) {
      const slide = min(1, slip * 1.5 + (car.lock > 0.6 && v > 3 ? 0.5 : 0)) * min(1, v / 7)
      const churn = min(1, spin * 0.9) * (gas > 0.2 ? 1 : 0.2)
      // On dry asphalt only sliding or spinning tyres smoke.
      const work = bare ? max(slide > 0.3 ? slide : 0, churn > 0.35 ? churn : 0) : max(slide, churn, min(0.3, v / 90))
      if (dry && work > 0.02) {
        for (let i = this.rate(DUST, dt, amount * (6 + 62 * work)); i--;) {
          const side = random() < 0.5 ? -1 : 1
          // No smoke from a rim that has lost its tyre; snow still flies.
          if (bare && gone & (side < 0 ? 2 : 8)) continue
          const [px, pz] = at(side * (0.78 + 0.1 * random()), 1.45), push = 0.6 + 2.6 * churn
          this.add(DUST, px, y + 0.14, pz, sin(travel) * v * 0.34 - S * push + (random() - 0.5) * 1.6, 0.5 + random() * (0.7 + 1.5 * work), -cos(travel) * v * 0.34 + C * push + (random() - 0.5) * 1.6,
            0.26 + 0.3 * random() + 0.3 * work, 1 + 1.3 * random(), (0.06 + 0.2 * work) * (0.4 + 0.6 * min(1, v / 11)))
        }
        if (!bare) for (let i = this.rate(CRUMB, dt, amount * 150 * max(slide * 0.8, churn)); i--;) {
          const side = random() < 0.5 ? -1 : 1, [px, pz] = at(side * (0.75 + 0.16 * random()), 1.5), kick = 1.5 + random() * 5.5 * max(churn, slide * 0.7)
          this.add(CRUMB, px, y + 0.08, pz, sin(travel) * v * 0.55 - S * kick + (random() - 0.5) * 2.4, 0.8 + random() * 3.2, -cos(travel) * v * 0.55 + C * kick + (random() - 0.5) * 2.4, 0.011 + 0.026 * random() ** 3, 0.9, 0.9)
        }
      }
      // Powder thrown up by the patrol and the second player.
      for (const o of others) {
        const m = o.motion, w = m.speed || 0, d = hypot(o.x - x, o.z - z)
        if (!dry || w < 3 || d > 90 || (bare && !m.drifting)) continue
        const a = o.yaw, Sa = sin(a), Ca = cos(a), go = a - (m.slip || 0) + (m.reverse ? PI : 0), force = min(1, (m.drifting ? 0.65 : 0.12) + w / 80)
        for (let i = this.rate(6, dt, amount * (6 + 46 * force)); i--;) {
          const u = (random() < 0.5 ? -1 : 1) * (0.78 + 0.1 * random())
          this.add(DUST, o.x + Ca * u - Sa * 1.45, 0.14, o.z + Sa * u + Ca * 1.45, sin(go) * w * 0.34 + (random() - 0.5) * 1.6, 0.5 + random() * (0.7 + 1.3 * force), -cos(go) * w * 0.34 + (random() - 0.5) * 1.6,
            0.26 + 0.3 * random() + 0.3 * force, 1 + 1.3 * random(), (0.06 + 0.2 * force) * (0.4 + 0.6 * min(1, w / 11)))
        }
      }
      // Exhaust condenses in the frost, more at idle than at speed.
      for (let i = this.rate(VAPOUR, dt, (6 + 13 * gas) * min(1, amount) * (1 - min(0.75, v / 34))); i--;) {
        const [px, pz] = at(-0.49, 2.16), out = 0.5 + 1.4 * gas
        this.add(VAPOUR, px, y + 0.22, pz, sin(travel) * v * 0.6 - S * out, 0.16 + 0.2 * random(), -cos(travel) * v * 0.6 + C * out, 0.09, 1.3 + 1.1 * random(), 0.15 + 0.1 * gas)
      }
      // Snow snakes: powder blown across the road by each gust.
      if (dry && sky.snow > 0.3) for (let i = this.rate(DRIFT, dt, amount * 9 * max(0, gust - 0.45) * min(2.4, sky.wind / 3)); i--;) {
        const f = 5 + random() * 34, side = (random() - 0.5) * 13
        const px = camera.position.x + S * f + C * side, pz = camera.position.z - C * f + S * side
        this.add(DRIFT, px, 0.16 + random() * 0.14, pz, wind.x * 1.5, 0.02, wind.z * 1.5, 0.5 + random() * 0.8, 1.4 + random(), 0.2)
      }
      for (const [cx, cy, cz] of chimneys) if (hypot(cx - x, cz - z) < 130 && random() < dt * 3.5)
        this.add(SMOKE, cx, cy, cz, wind.x * 0.4, 0.9, wind.z * 0.4, 0.35, 5, 0.3)
    }
    // Coolant boiling over after a hard hit, drawn even with snow effects off.
    if (dt > 0 && (car.crash?.leak || car.fail?.boil != null)) for (let i = this.rate(STEAM, dt, (16 + 14 * min(1, amount)) * (car.crash?.dead || car.fail?.boil != null ? 1.5 : 1)); i--;) {
      const low = random() < 0.3, [px, pz] = at((random() - 0.5) * 1.15, low ? -2.02 : -1.25 - 0.55 * random())
      this.add(STEAM, px, y + (low ? 0.5 : 0.92), pz, sin(travel) * v * 0.55 + (random() - 0.5) * 0.6, (0.9 + 1.1 * random()) * (1 - min(0.6, v / 30)) + 0.3, -cos(travel) * v * 0.55 + (random() - 0.5) * 0.6, 0.12 + 0.1 * random(), 1.4 + 1.5 * random(), 0.42 + 0.2 * random())
    }
    const A = this.a.array, B = this.b.array
    let last = 0
    for (let i = 0; i < this.max; i++) {
      const o = i * 12, k = i * 4
      if (!s[o + 8]) { B[k] = 0; continue }
      const age = (s[o + 7] += dt), life = s[o + 8], kind = s[o + 10], u = age / life
      if (u >= 1) { s[o + 8] = 0; B[k] = 0; continue }
      if (kind === CRUMB) {
        s[o + 4] -= 9.6 * dt
        if (s[o + 1] < 0.015 && s[o + 4] < 0) { s[o + 3] *= 0.2; s[o + 5] *= 0.2; s[o + 4] = 0; s[o + 1] = 0.015 }
      } else {
        const drag = exp(-dt * (kind === DUST ? 1.9 : 1.1)), blow = (1 - drag) * (kind === DRIFT ? 1.3 : 0.55)
        s[o + 3] = s[o + 3] * drag + wind.x * blow; s[o + 5] = s[o + 5] * drag + wind.z * blow
        if (kind === DUST) s[o + 4] = s[o + 4] * drag - 0.22 * dt
        s[o + 6] += dt * [0.95, 0, 0.62, 0.35, 0.75, 0.85][kind]
      }
      s[o] += s[o + 3] * dt; s[o + 1] = max(0.015, s[o + 1] + s[o + 4] * dt); s[o + 2] += s[o + 5] * dt
      A[k] = s[o]; A[k + 1] = s[o + 1]; A[k + 2] = s[o + 2]; A[k + 3] = s[o + 6]
      B[k] = s[o + 9] * (kind === CRUMB ? 1 - u * u : min(1, u * 9) * (1 - u) ** 1.4)
      B[k + 1] = s[o + 11] + age * (kind === DUST ? 0.5 : 0.25); B[k + 2] = kind; B[k + 3] = (s[o + 11] * 1.7) % 1
      last = i + 1
    }
    this.mesh.geometry.instanceCount = last
    this.mesh.visible = last > 0
    this.a.needsUpdate = this.b.needsUpdate = true
  }
  dispose() { this.mesh.geometry.dispose(); this.material.dispose() }
}

// Tracks pressed into the snow by all four wheels. Purely visual: grip comes
// from the game as before.
export class SudetyTracks {
  constructor(lighting, tiles) {
    const N = (this.max = 2600), plane = new T.PlaneGeometry(1, 1).rotateX(-PI / 2)
    this.data = new T.InstancedBufferAttribute(new Float32Array(N * 2), 2)
    plane.setAttribute('mark', this.data)
    this.material = lighting.dress(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), {
      key: 'tracks', wrap: 0.25, uniforms: { uSnowTex: { value: tiles.snow.texture } },
      vertexHead: 'attribute vec2 mark;varying vec2 vMark,vAt;varying vec3 vAcross;',
      vertex: 'vMark=mark;vAt=position.xz;vAcross=normalize((instanceMatrix*vec4(1.,0.,0.,0.)).xyz);',
      head: 'varying vec2 vMark,vAt;varying vec3 vAcross;uniform sampler2D uSnowTex;\n',
      surface: `{
 float x=vAt.x*2.,n=texture2D(uSnowTex,sW.xz*.9).b-.5,e=abs(x)+n*.3;
 float floorA=1.-smoothstep(.62,.8,e),wall=smoothstep(.55,.72,e)*(1.-smoothstep(.8,1.,e));
 float d=length(vViewPosition),near=1.-smoothstep(4.,15.,d);
 float tread=vMark.y*near*floorA*smoothstep(.2,.4,abs(fract((dot(sW.xz,normalize(vec2(-vAcross.z,vAcross.x)))+abs(fract(x*2.2)-.5)*.06)/.05)-.5)*2.);
 vec3 w=normalize(vec3(0.,1.,0.)-vAcross*sign(x)*wall*1.1+vec3(n,0.,-n)*.35);
 normal=normalize((viewMatrix*vec4(w,0.)).xyz);
 diffuseColor.rgb=mix(vec3(.5,.54,.6),vec3(.84,.88,.94),wall)*(1.-.22*tread)*(.9+.3*n);
 roughnessFactor=mix(.42,.9,max(wall,1.-vMark.x));
 diffuseColor.a=max(floorA*.62,wall*.8)*vMark.x*smoothstep(1.,.93,abs(vAt.y)*2.);
}`,
    })
    this.mesh = new T.InstancedMesh(plane, this.material, N)
    this.mesh.count = 0
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 2
    this.index = 0
    this.last = [null, null, null, null]
    this.tmp = new T.Object3D()
  }
  reset() { this.last.fill(null); this.index = this.mesh.count = 0 }
  update(pose, car, on) {
    const { x, z, yaw } = pose, S = sin(yaw), C = cos(yaw), slip = min(1, abs(car.slip || 0))
    let touched = false
    for (let i = 0; i < 4; i++) {
      const u = i & 1 ? 0.76 : -0.76, w = i < 2 ? -1.33 : 1.37
      const px = x + C * u - S * w, pz = z + S * u + C * w, old = this.last[i]
      if (!on) { this.last[i] = null; continue }
      if (!old) { this.last[i] = [px, pz]; continue }
      const dx = px - old[0], dz = pz - old[1], d = hypot(dx, dz)
      if (d > 6) { this.last[i] = [px, pz]; continue }
      if (d < 0.34) continue
      const a = atan2(dx, dz), skew = abs(sin(a + yaw)), o = this.tmp
      o.position.set((px + old[0]) / 2, 0.012, (pz + old[1]) / 2)
      o.rotation.set(0, a, 0)
      o.scale.set((0.27 + 0.32 * skew) * (1 + 0.2 * slip), 1, d + 0.05)
      o.updateMatrix()
      this.mesh.setMatrixAt(this.index, o.matrix)
      this.data.setXY(this.index, min(1, 0.5 + slip * 1.1 + min(0.5, car.spin || 0)), slip < 0.12 ? 1 : 0)
      this.index = (this.index + 1) % this.max
      this.mesh.count = min(this.max, this.mesh.count + 1)
      this.last[i] = [px, pz]
      touched = true
    }
    if (touched) { this.mesh.instanceMatrix.needsUpdate = true; this.data.needsUpdate = true }
  }
  dispose() { this.mesh.geometry.dispose(); this.mesh.dispose(); this.material.dispose() }
}
