// Names of graphics cards, the first guess and the search for a fitting profile.
import { gpuName, guessProfile, findProfile, AUTO_ORDER } from '../src/visual/Hardware.js'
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
