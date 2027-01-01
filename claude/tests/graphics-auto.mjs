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
const run = async (ms, start, top) => { const seen = []; const p = await findProfile((id) => { seen.push(id); return ms[AUTO_ORDER.indexOf(id)] }, start, top); return [p, seen.length] }
assert.deepEqual(await run([2, 3, 4, 8, 15], 'HIGH', 'EXTREME'), ['ULTRA', 2])
assert.deepEqual(await run([2, 3, 5, 14, 20], 'HIGH', 'EXTREME'), ['HIGH', 2])
assert.deepEqual(await run([1, 1, 1, 1, 1], 'LOW', 'HIGH'), ['HIGH', 3])
assert.deepEqual(await run([9, 14, 20, 40, 60], 'ULTRA', 'EXTREME'), ['LOW', 4])
assert.deepEqual(await run([500, 900, 900, 900, 900], 'ULTRA', 'EXTREME'), ['LOW', 1])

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
assert.deepEqual(afterDrive('LOW', 'HIGH', 25, 0), { profile: 'MEDIUM' })
assert.equal(afterDrive('HIGH', 'HIGH', 90, 0), null)
assert.equal(afterDrive('MEDIUM', 'HIGH', 90, 2), null)
assert.deepEqual(afterDrive('HIGH', 'HIGH', 0, 9), { profile: 'MEDIUM', limit: 'MEDIUM' })
assert.equal(afterDrive('MEDIUM', 'MEDIUM', 90, 0), null)
assert.equal(afterDrive('LOW', 'HIGH', 0, 30), null)
