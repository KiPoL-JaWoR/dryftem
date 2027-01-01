// Names of graphics cards, the first guess and the search for a fitting profile.
import { gpuName, guessProfile, findProfile, frameCost, afterDrive, AUTO_ORDER } from '../src/visual/Hardware.js'
import assert from 'node:assert/strict'
const cards = [
  ['ANGLE (NVIDIA, NVIDIA GeForce RTX 3070 (0x00002484) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'NVIDIA GeForce RTX 3070', false, 'ULTRA'],
  ['ANGLE (NVIDIA, NVIDIA GeForce GTX 1660 Direct3D11 vs_5_0 ps_5_0, D3D11)', 'NVIDIA GeForce GTX 1660', false, 'HIGH'],
  ['ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Laptop GPU (0x000028E0) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'NVIDIA GeForce RTX 4060 Laptop GPU', false, 'HIGH'],
  ['ANGLE (AMD, AMD Radeon RX 7800 XT (0x0000747E) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'AMD Radeon RX 7800 XT', false, 'ULTRA'],
  ['ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'AMD Radeon Graphics', false, 'MEDIUM'],
  ['ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00003EA0) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'Intel UHD Graphics 620', false, 'LOW'],
  ['ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Pro, Unspecified Version)', 'Apple M2 Pro', false, 'ULTRA'],
  ['Apple GPU', 'Apple GPU', true, 'MEDIUM'], ['Adreno (TM) 740', 'Adreno 740', true, 'MEDIUM'], ['Mali-G52', 'Mali-G52', true, 'LOW'],
  ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)', null, false, 'LOW'],
]
for (const [raw, name, touch, profile] of cards) {
  if (name) assert.equal(gpuName(raw), name)
  assert.equal(guessProfile({ raw, webgl: true, touch }), profile, raw)
}
assert.equal(guessProfile({ raw: '', webgl: false, touch: false }), 'LOW')
const run = async (ms, start, top) => { const seen = []; const { profile: p } = await findProfile((id) => { seen.push(id); return ms[AUTO_ORDER.indexOf(id)] }, start, top); return [p, seen.length] }
assert.deepEqual(await run([2, 3, 4, 8, 15], 'HIGH', 'EXTREME'), ['ULTRA', 2])
assert.deepEqual(await run([2, 3, 5, 14, 20], 'HIGH', 'EXTREME'), ['HIGH', 2])
assert.deepEqual(await run([1, 1, 1, 1, 1], 'LOW', 'HIGH'), ['HIGH', 3])
assert.deepEqual(await run([9, 14, 20, 40, 60], 'ULTRA', 'EXTREME'), ['LOW', 4])
assert.deepEqual(await run([500, 900, 900, 900, 900], 'ULTRA', 'EXTREME'), ['LOW', 2])

// An M chip in an iPad: Safari hides the name, the cores give it away.
assert.equal(guessProfile({ raw: 'Apple GPU', webgl: true, touch: true, cores: 8 }), 'HIGH')
assert.equal(guessProfile({ raw: 'Apple GPU', webgl: true, touch: true, cores: 6 }), 'MEDIUM')
// Slow first frames after a change of settings must not decide.
const device = (cpu, gpu, cold) => {
  let t = 0, ready = 0, n = 0
  return [() => { t += cpu + (cold[n++] || 0); ready = Math.max(ready, t) + gpu }, () => { t = Math.max(t, ready) + 1 }, async () => { t += 1 }, () => t]
}
const tablet = await frameCost(...device(3, 6, [140, 60, 30]))
assert.ok(tablet < 8, 'tablet ' + tablet)
assert.ok(await frameCost(...device(3, 25, [90])) > 12)
const weak = device(20, 300, [])
assert.ok(await frameCost(...weak) > 60 && weak[3]() < 1100)
// Corrections after a drive.
const measuredHigh = { base: 'HIGH', falls: 0 }
assert.deepEqual(afterDrive('LOW', 'HIGH', 25, 0), { profile: 'MEDIUM', falls: 0 })
assert.equal(afterDrive('HIGH', 'HIGH', 90, 0, measuredHigh), null)
assert.equal(afterDrive('MEDIUM', 'HIGH', 90, 2, measuredHigh), null)
// A few spins in thick smoke are not a slow drive.
assert.equal(afterDrive('HIGH', 'HIGH', 60, 12, measuredHigh), null)
assert.deepEqual(afterDrive('HIGH', 'HIGH', 5, 30, measuredHigh), { profile: 'MEDIUM', falls: 1 })
// Never further than one step below the measurement, and up again when smooth.
assert.equal(afterDrive('MEDIUM', 'HIGH', 0, 60, { base: 'HIGH', falls: 1 }), null)
assert.equal(afterDrive('MEDIUM', 'HIGH', 40, 0, { base: 'HIGH', falls: 1 }), null)
assert.deepEqual(afterDrive('MEDIUM', 'HIGH', 65, 0, { base: 'HIGH', falls: 1 }), { profile: 'HIGH', falls: 1 })
assert.equal(afterDrive('MEDIUM', 'HIGH', 65, 0, { base: 'HIGH', falls: 2 }), null)
assert.equal(afterDrive('LOW', 'HIGH', 0, 30), null)
// One enormous frame time does not condemn a fast card to LOW.
{ let n = 0; const fast = [2, 3, 5, 14, 20], r = await findProfile((id) => (n++ ? fast[AUTO_ORDER.indexOf(id)] : 400), 'HIGH', 'HIGH'); assert.deepEqual(r, { profile: 'HIGH', settled: true }) }

// Out of time (Codex, audit of PR 24): an unmeasured profile is not a result.
const late = async (ms, start, top, step) => { let t = 0; return findProfile((id) => { t += step; return ms[AUTO_ORDER.indexOf(id)] }, start, top, { budget: 3500, now: () => t }) }
assert.deepEqual(await late([5, 8, 11, 15, 30], 'ULTRA', 'EXTREME', 4000), { profile: 'HIGH', settled: false })
assert.deepEqual(await late([5, 8, 11, 15, 30], 'ULTRA', 'EXTREME', 1000), { profile: 'HIGH', settled: true })
assert.deepEqual(await late([2, 3, 4, 5, 6], 'HIGH', 'EXTREME', 4000), { profile: 'HIGH', settled: true })
assert.deepEqual(await late([14, 20, 30, 40, 50], 'LOW', 'HIGH', 4000), { profile: 'LOW', settled: true })
// Such a profile is the starting point next time, but is measured again.
const store = {}
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v } }
globalThis.devicePixelRatio = 1
globalThis.matchMedia = () => ({ matches: false })
globalThis.screen = { width: 1920, height: 1080 }
globalThis.document = { createElement: () => ({ getContext: () => null }) }
const { remember, measured, autoProfile, learned } = await import('../src/visual/Hardware.js')
remember('ULTRA', { settled: false })
assert.deepEqual([measured(), autoProfile()], [null, 'ULTRA'])
remember('HIGH')
assert.deepEqual([measured(), autoProfile(), learned()], ['HIGH', 'HIGH', { base: 'HIGH', falls: 0 }])
// Results of earlier versions, too low on an iPad, are measured again.
for (const k in store) { const d = JSON.parse(store[k]); d.method = 2; store[k] = JSON.stringify(d) }
assert.equal(measured(), null)
