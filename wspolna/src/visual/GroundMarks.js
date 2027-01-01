import * as T from '../../three.js'

const { sin, cos, abs, min, max, hypot, atan2 } = Math
const FLUID = 0, RUBBER = 1, CHIP = 2, SCRATCH = 3
const hash = (n) => { const v = sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v) }

// What a wrecked car leaves on the road: drops and pools of coolant, the smear
// of a flat tyre and scraps of its rubber. Every mark remembers when it was
// made, so a replay only sets the clock and sees the road as it was then.
// It reads the ride and never writes to it.
export class GroundMarks {
  constructor(scene) {
    const N = (this.max = 2400), geo = new T.InstancedBufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1], 3))
    geo.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3))
    geo.setIndex([0, 1, 2, 0, 2, 3])
    const lane = (name) => {
      const a = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(T.DynamicDrawUsage)
      geo.setAttribute(name, a)
      return a
    }
    this.a = lane('markA') // x, z, angle, born
    this.b = lane('markB') // half width, half length, kind, seed
    this.U = { uNow: { value: 0 }, uSnowy: { value: 0 }, uCar: { value: new T.Vector4() }, uLamps: { value: new T.Vector2() } }
    const m = (this.material = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }))
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.U)
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 markA,markB;varying vec2 vQ,vAt;varying vec3 vK;uniform float uNow;`).replace('#include <begin_vertex>', `
vec3 transformed=vec3(0.);
{
 float age=uNow-markA.w;
 vK=vec3(markB.z,markB.w,age);vQ=position.xz;
 // A drop spreads for a moment; what is not there yet has no size.
 float grow=age<0.?0.:markB.z<.5?.35+.65*(1.-exp(-age*2.2)):1.;
 vec2 p=position.xz*markB.xy*grow;float c=cos(markA.z),k=sin(markA.z);
 transformed=vec3(markA.x+p.x*c+p.y*k,.028,markA.y-p.x*k+p.y*c);vAt=transformed.xz;
}`)
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vQ,vAt;varying vec3 vK;uniform float uSnowy;uniform vec4 uCar;uniform vec2 uLamps;
float mH(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float mN(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(mH(i),mH(i+vec2(1,0)),u.x),mix(mH(i+vec2(0,1)),mH(i+1.),u.x),u.y);}`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
{
 float r=length(vQ),n=mN(vQ*2.2+vK.y*91.)*.65+mN(vQ*5.3-vK.y*57.)*.35,soft=fwidth(r)+.03;
 if(vK.x<.5){
  float body=1.-smoothstep(.74-soft,.74+soft,r+(n-.5)*.75);
  // Paler rim where the film is thin and drying.
  float deep=1.-smoothstep(.1,.72,r+(n-.5)*.75);
  diffuseColor.rgb=mix(mix(vec3(.02,.17,.125),vec3(.008,.1,.075),deep),mix(vec3(.13,.56,.42),vec3(.03,.36,.25),deep),uSnowy);
  diffuseColor.a=body*mix(.5+.25*deep,.62+.25*deep,uSnowy);
  roughnessFactor=mix(.13,.55,uSnowy);
 }else if(vK.x<1.5){
  // Torn carcass: two bruised edges and a broken middle.
  float x=abs(vQ.x),g=mN(vec2(vQ.x*7.,vQ.y*2.+vK.y*40.));
  diffuseColor.rgb=vec3(.012);
  diffuseColor.a=(smoothstep(.45,.75,x)*.62+.28)*(1.-smoothstep(.86,1.,x))*smoothstep(.18,.7,g);
  roughnessFactor=.93;
 }else if(vK.x>2.5){
  // Steel on asphalt: pale thin scores, broken where the rim jumped.
  float g=mN(vec2(vQ.x*16.+vK.y*30.,vQ.y*1.3+vK.y*40.));
  diffuseColor.rgb=vec3(.36,.355,.345);
  diffuseColor.a=smoothstep(.42,.72,g)*.62*(1.-smoothstep(.7,1.,abs(vQ.x)));
  roughnessFactor=.5;
 }else{
  float a=atan(vQ.y,vQ.x),edge=.62+.22*sin(a*3.+vK.y*50.)+.12*sin(a*5.+vK.y*90.);
  diffuseColor.rgb=vec3(.017)*(.7+.8*n);
  diffuseColor.a=1.-smoothstep(edge-soft,edge+soft,r);
  roughnessFactor=.9;
 }
 if(diffuseColor.a<.004)discard;
}`)
        // The lamps of the own car, which the road knows from its own shader.
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if(uLamps.x>0.){
 vec2 to=vAt-uCar.xy;float ahead=dot(to,uCar.zw),off=abs(to.x*uCar.w-to.y*uCar.z),back=-ahead-2.1;
 float head=smoothstep(2.2,6.,ahead)*(1.-smoothstep(.16,.42,off/max(1.,ahead)))/(1.+ahead*ahead*.004);
 float tail=smoothstep(-.4,.3,back)*exp(-(max(0.,back)*.55+off*.5));
 float wet=vK.x<.5?.05:0.;
 totalEmissiveRadiance+=head*uLamps.x*(diffuseColor.rgb*mix(1.6,.7,uSnowy)+wet*.6)*vec3(1.,.96,.88)+tail*uLamps.y*(diffuseColor.rgb*mix(.7,.12,uSnowy)+wet*(1.-.6*uSnowy))*vec3(1.,.06,.03);
}`)
    }
    m.customProgramCacheKey = () => 'marks2'
    const mesh = (this.mesh = new T.Mesh(geo, m))
    // Seen by the camera only, never by the shadow passes.
    mesh.layers.set(1)
    mesh.frustumCulled = false
    mesh.renderOrder = 3
    mesh.visible = false
    scene.add(mesh)
    this.reset()
  }
  reset() {
    this.clock = this.serial = 0
    this.cars = new Map()
    this.mesh.geometry.instanceCount = 0
    this.mesh.visible = false
  }
  add(x, z, angle, w, l, kind) {
    const i = this.serial++ % this.max
    this.a.setXYZW(i, x, z, angle, this.clock)
    this.b.setXYZW(i, w, l, kind, hash(this.serial))
    for (const lane of [this.a, this.b]) { lane.addUpdateRange(i * 4, 4); lane.needsUpdate = true }
    this.mesh.geometry.instanceCount = min(this.max, this.serial)
  }
  // Sixtieth of a second of one car: { x, z, yaw, v, flat, leak, soft, off }.
  step(id, q) {
    const v = abs(q.v)
    let s = this.cars.get(id)
    if (!s) this.cars.set(id, (s = { drip: 0, wheels: [], flat: q.flat || 0 }))
    const S = sin(q.yaw), C = cos(q.yaw), at = (u, w) => [q.x + C * u - S * w, q.z + S * u + C * w]
    if (q.leak) {
      s.drip += (3 + min(26, v) * 2.6) / 60
      while (s.drip >= 1) {
        s.drip--
        const n = this.serial * 1.7, still = v < 1.2, big = hash(n) ** 3
        const [x, z] = at(0.16 + (hash(n + 1) - 0.5) * (still ? 0.5 : 0.24), -1.78 + (hash(n + 2) - 0.5) * (still ? 0.42 : 0.2))
        const w = still ? 0.14 + 0.18 * big : 0.05 + 0.15 * big
        // Drops from a moving car are thrown along the way it goes.
        this.add(x, z, -(q.yaw - (q.slip || 0)), w, w * (1 + min(2.6, v * 0.13)), FLUID)
      }
    }
    for (let i = 0; i < 4; i++) {
      if (!(q.flat & (1 << i)) || q.off & (1 << i)) { s.wheels[i] = null; continue }
      const [x, z] = at(i < 2 ? -0.78 : 0.78, i & 1 ? 1.37 : -1.33), old = s.wheels[i]
      if (!(s.flat & (1 << i))) for (let k = 0; k < (q.bare >> i & 1 ? 0 : 14); k++) this.chip(x, z, 0.9)
      if (!old) { s.wheels[i] = [x, z, 0]; continue }
      const dx = x - old[0], dz = z - old[1], d = hypot(dx, dz)
      if (d > 5) { s.wheels[i] = [x, z, 0]; continue }
      if (d < max(0.4, v * 0.05)) continue
      const a = atan2(dx, dz), across = abs(sin(a + q.yaw))
      const bare = q.bare >> i & 1
      if (!q.snowy) this.add((x + old[0]) / 2, (z + old[1]) / 2, a, (bare ? 0.075 : 0.125) + (bare ? 0.06 : 0.13) * across, d / 2 + 0.02, bare ? SCRATCH : RUBBER)
      old[2] += d
      if (old[2] > 2.6 && !bare) { old[2] = 0; this.chip(x, z, 0.35) }
      old[0] = x; old[1] = z
    }
    s.flat = q.flat || 0
  }
  chip(x, z, spread) {
    const n = this.serial * 2.3, a = hash(n) * 6.283, r = spread * hash(n + 1), w = 0.016 + 0.045 * hash(n + 2) ** 2
    this.add(x + r * cos(a), z + r * sin(a), a * 3, w, w * (0.6 + 1.6 * hash(n + 3)), CHIP)
  }
  tick() { this.clock += 1 / 60 }
  // lamps: null by day, else { x, z, yaw, high, stop } of the own car.
  show(on, now = this.clock, snowy = false, lamps = null) {
    this.mesh.visible = on && this.serial > 0
    this.U.uNow.value = now
    this.U.uSnowy.value = +snowy
    if (lamps) this.U.uCar.value.set(lamps.x, lamps.z, sin(lamps.yaw), -cos(lamps.yaw))
    this.U.uLamps.value.set(lamps ? (lamps.high ? 1.5 : 1) : 0, lamps ? (lamps.stop ? 2.4 : 1) : 0)
  }
}
