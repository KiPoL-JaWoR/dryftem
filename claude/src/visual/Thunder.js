import * as T from '../../three.js'

// One storm: when lightning strikes, how bright it is and where the bolt falls.
// A strike has two or three pulses and never more than three within a second.
const DECAY = 0.055
export class Storm {
  constructor(random = Math.random) { this.random = random; this.reset() }
  reset() { this.time = 0; this.next = 2.5 + this.random() * 2.5; this.strike = null; this.id = 0; this.claps = [] }
  // Returns the strike that begins and the clap that arrives in this step, if any.
  step(dt) {
    this.time += dt
    let begun = null, clap = null
    if (this.time >= this.next) {
      const near = this.random(), r = this.random
      const pulses = [[0, 1], [0.1 + r() * 0.06, 0.55 + r() * 0.45]]
      if (r() < 0.6) pulses.push([0.3 + r() * 0.18, 0.5 + r() * 0.5])
      begun = this.strike = { id: ++this.id, at: this.time, near, power: 0.75 + 0.25 * near, pulses, side: r() * 2 - 1, seed: r() }
      this.claps.push({ due: this.time + 0.3 + (1 - near) * 2.7, near, id: begun.id })
      this.next = this.time + 5 + r() * 8
    }
    if (this.claps.length && this.time >= this.claps[0].due) clap = this.claps.shift()
    return { begun, clap }
  }
  get level() {
    const s = this.strike
    if (!s) return 0
    const t = this.time - s.at
    if (t > 1.2) return 0
    let v = 0
    for (const [at, p] of s.pulses) if (t >= at) v = Math.max(v, p * (t - at < 0.035 ? 1 : Math.exp(-(t - at - 0.035) / DECAY)))
    return v < 0.01 ? 0 : v * s.power
  }
}

// The bolt itself: a jagged ribbon with branches, far behind the trees.
export class Bolt {
  constructor(scene) {
    this.mesh = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: new T.Color(26, 30, 42), side: T.DoubleSide, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false }))
    this.mesh.visible = false; this.mesh.frustumCulled = false; this.mesh.name = 'bolt'; scene.add(this.mesh)
  }
  show(strike, camera) {
    const f = new T.Vector3(); camera.getWorldDirection(f)
    const a = Math.atan2(f.x, -f.z) + strike.side * 0.62, far = 95 + 75 * (1 - strike.near), sx = Math.cos(a), sz = Math.sin(a)
    let seed = Math.floor(strike.seed * 1e6) + 1
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const pos = [], ribbon = (pts, w) => { for (let i = 1; i < pts.length; i++) { const [x, y] = pts[i - 1], [u, v] = pts[i], k = w * (1 - (0.6 * i) / pts.length); for (const [p, q] of [[x - k, y], [x + k, y], [u + k, v], [x - k, y], [u + k, v], [u - k, v]]) pos.push(p * sx, q, p * sz) } }
    const walk = (x, y, end, step, lean) => { const l = [[x, y]]; while (y > end) { y -= step * (0.5 + r()); x += (r() - 0.5) * step * 1.7 + lean * step; l.push([x, Math.max(end, y)]) } return l }
    const main = walk((r() - 0.5) * 20, 78, 0, 3.4, (r() - 0.5) * 0.5)
    ribbon(main, 0.34)
    for (let i = 0; i < 6; i++) { const [x, y] = main[2 + Math.floor(r() * (main.length * 0.7))]; ribbon(walk(x, y, Math.max(3, y - 10 - r() * 22), 2.3, (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.6)), 0.13) }
    this.mesh.geometry.dispose(); this.mesh.geometry = new T.BufferGeometry()
    this.mesh.geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    this.mesh.position.set(camera.position.x + Math.sin(a) * far, 0, camera.position.z - Math.cos(a) * far)
  }
  light(level) { this.mesh.visible = level > 0.04; this.mesh.material.opacity = Math.min(1, level * 1.3) }
}

// White-out over the picture. On an HDR display a second layer goes past ordinary white.
export class Glare {
  constructor(under) {
    this.box = document.createElement('div'); this.box.id = 'glare'; this.box.hidden = true; this.box.setAttribute('aria-hidden', 'true')
    under.after(this.box)
  }
  async ready() {
    if (this.asked) return
    this.asked = true
    try {
      if (!navigator.gpu || !matchMedia('(dynamic-range: high)').matches) return
      const device = await (await navigator.gpu.requestAdapter())?.requestDevice()
      if (!device) return
      const canvas = document.createElement('canvas'), c = canvas.getContext('webgpu')
      canvas.width = canvas.height = 8
      c.configure({ device, format: 'rgba16float', colorSpace: 'display-p3', toneMapping: { mode: 'extended' }, alphaMode: 'opaque' })
      this.box.append(canvas)
      this.paint = () => {
        const e = device.createCommandEncoder()
        e.beginRenderPass({ colorAttachments: [{ view: c.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store', clearValue: [4, 4.2, 4.6, 1] }] }).end()
        device.queue.submit([e.finish()])
      }
      device.lost.then(() => { this.paint = null; canvas.remove() })
    } catch { this.paint = null }
  }
  set(level) {
    const on = level > 0.02
    if (this.box.hidden === on) { this.box.hidden = !on; if (on) try { this.paint?.() } catch { this.paint = null } }
    if (on) this.box.style.opacity = Math.min(1, level * level * 1.1).toFixed(3)
  }
}
