// Which cards get the Windows instructions, and what they say.
import assert from 'node:assert/strict'
import { slowCard } from '../src/visual/Hardware.js'
import { isWindows, browser, advice } from '../src/ui/GpuHelp.js'
const d3d = (vendor, name) => `ANGLE (${vendor}, ${name} (0x000046A3) Direct3D11 vs_5_0 ps_5_0, D3D11-32.0.101.5542)`
for (const [raw, kind] of [
  [d3d('Intel', 'Intel(R) UHD Graphics'), 'integrated'], // owner's laptop, before
  [d3d('NVIDIA', 'NVIDIA GeForce RTX 4050 Laptop GPU'), null], // and after
  [d3d('Intel', 'Intel(R) Iris(R) Xe Graphics'), 'integrated'],
  [d3d('Intel', 'Intel(R) Arc(TM) Graphics'), 'integrated'],
  [d3d('Intel', 'Intel(R) Arc(TM) A770 Graphics'), null],
  [d3d('AMD', 'AMD Radeon(TM) Graphics'), 'integrated'],
  [d3d('AMD', 'AMD Radeon(TM) Vega 8 Graphics'), 'integrated'],
  [d3d('AMD', 'AMD Radeon 780M Graphics'), 'integrated'],
  [d3d('AMD', 'AMD Radeon(TM) 780M'), 'integrated'],
  [d3d('AMD', 'AMD Radeon RX 7800 XT'), null], [d3d('AMD', 'Radeon RX Vega 56'), null],
  [d3d('Microsoft', 'Microsoft Basic Render Driver'), 'software'],
  ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)', 'software'],
  ['', null], // some browsers hide the name: no claims then
]) assert.equal(slowCard(raw), kind, raw)
const nt = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36'
assert.ok(isWindows({ userAgent: nt }))
assert.ok(!isWindows({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/18.0 Safari/605.1.15' }))
assert.equal(browser(nt + ' Edg/159.0.0.0').exe, 'msedge.exe')
assert.equal(browser(nt + ' OPR/120.0.0.0').exe, 'opera.exe')
assert.equal(browser(nt).exe, 'chrome.exe')
for (const agent of [nt, nt + ' Edg/159.0', 'Firefox/150.0', 'inna']) assert.ok(!/undefined/.test(JSON.stringify(advice('', browser(agent)))))
console.log('gpu-help ok')
