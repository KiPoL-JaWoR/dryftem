// The saved choices of the upscaler and the size drawn in 3D.
import assert from 'node:assert/strict'
const store = {}
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v } }
const { VisualSettings } = await import('../src/visual/VisualSettings.js')
const KEY = 'beta_dryftem_gfx_v1'
const s = new VisualSettings()
assert.deepEqual([s.upscale, s.sharp, s.render, s.scale], [true, 0.7, 0, 1])
s.setProfile('LOW')
assert.equal(s.scale, 0.7)
s.set('render', '0.59'); s.set('sharp', 0.25); s.set('upscale', false)
assert.equal(s.scale, 0.59)
const again = new VisualSettings()
assert.deepEqual([again.upscale, again.sharp, again.render], [false, 0.25, 0.59])
again.setProfile('ULTRA')
assert.equal(again.scale, 0.59)
s.set('render', '0.1'); s.set('sharp', 7)
assert.deepEqual([s.render, s.sharp], [0, 1])
// Saves from before the upscaler, and damaged ones.
store[KEY] = JSON.stringify({ profile: 'HIGH', pick: 'manual', auto: false, revision: 3, sharp: 'x', render: 3 })
const old = new VisualSettings()
assert.deepEqual([old.upscale, old.sharp, old.render, old.auto, old.state.profile], [true, 0.7, 0, false, 'HIGH'])

// Which passes draw the picture. jagged: ASPAL, smooth: SUDETY.
const { Upscaler } = await import('../src/visual/Upscaler.js')
const passes = (on, size, sharp, jagged) => {
  const seen = []
  let to = null
  const up = new Upscaler({ capabilities: { isWebGL2: true }, setSize() {}, setRenderTarget(t) { to = t }, render() { seen.push([up.soft, up.grow, up.crisp].indexOf(up.quad.material)); last = to } })
  let last = up
  up.configure(100, 100, size, size, { on, sharp })
  const buffered = !!up.target(jagged)
  up.present(jagged)
  // Whatever is drawn, the last pass ends on the canvas.
  assert.equal(seen.length > 0, buffered)
  if (buffered) assert.equal(last, null)
  return seen.map((i) => ['smooth', 'enlarge', 'sharpen'][i]).join()
}
assert.equal(passes(true, 100, 0, false), '')
assert.equal(passes(true, 100, 0.01, false), 'sharpen')
assert.equal(passes(true, 50, 0, false), 'enlarge')
assert.equal(passes(true, 50, 0.7, false), 'enlarge,sharpen')
assert.equal(passes(true, 100, 0, true), 'smooth')
assert.equal(passes(true, 100, 0.7, true), 'smooth,sharpen')
assert.equal(passes(true, 50, 0, true), 'smooth,enlarge')
assert.equal(passes(true, 50, 0.7, true), 'smooth,enlarge,sharpen')
assert.equal(passes(false, 50, 0.7, true), '')
console.log('ok')
