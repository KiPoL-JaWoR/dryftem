// Each engine keeps its firing order, loops close cleanly and exhausts differ.
import { renderLayer, soundKey, engineName, LAYERS, RATE } from '../src/audio/EngineSound.js'
import { EXHAUSTS } from '../src/audio/Exhausts.js'
import { spec, modified, settings } from '../customs.js'
import { tunes, builds } from '../arc-drive.js'
import assert from 'node:assert/strict'
const order = (x, f) => { const c = 2 * Math.cos((2 * Math.PI * f) / RATE); let a = 0, b = 0; for (const v of x) { const t = v + c * a - b; b = a; a = t } return Math.sqrt(Math.max(0, a * a + b * b - c * a * b)) }
const rms = (x) => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length)
const level = {}
for (const [car, v8, wanted] of [[0, false, 6], [5, false, 4], [1, true, 8]])
  for (const exhaust of EXHAUSTS.keys()) {
    const key = soundKey(car, { v8, exhaust })
    for (const rpm of LAYERS) for (const load of [1, 0]) {
      const { data, rpm: real } = renderLayer(key, rpm, load)
      assert(data.every(Number.isFinite) && Math.abs(real / rpm - 1) < 0.01, key)
      let jump = 0, top = 0
      for (let i = 1; i < data.length; i++) { jump = Math.max(jump, Math.abs(data[i] - data[i - 1])); top = Math.max(top, Math.abs(data[i])) }
      assert(Math.abs(data[0] - data.at(-1)) <= jump && top <= 1, key + ' seam')
      if (rpm === 3000 && load) {
        // Tones per cycle: an even engine sounds at multiples of its cylinders,
        // the cross-plane V8 also burbles strongly in between.
        const f = real / 120, own = [], odd = []
        for (let n = 1; n <= 24; n++) (n % wanted ? odd : own).push(order(data, f * n) ** 2)
        const sum = (a) => a.reduce((t, v) => t + v, 0), share = sum(odd) / (sum(own) + sum(odd))
        assert(v8 ? share > 0.6 : share < 0.35, `${key}: uneven share ${share.toFixed(2)}`)
        level[key] = rms(data)
      }
    }
  }
assert(level[soundKey(0, {})] < level[soundKey(0, { exhaust: 'sport' })] && level[soundKey(0, { exhaust: 'sport' })] < level[soundKey(0, { exhaust: 'open' })])
assert.equal(engineName(5, {}), 'R4'); assert.equal(engineName(1, { v8: true, turbo: true }), 'V8 Turbo')
// Sound only: neither power nor the ranking class may change.
const plain = settings(0), loud = { ...plain, exhaust: 'ziomek' }
assert.deepEqual(spec(loud, tunes[0], builds[0]), spec(plain, tunes[0], builds[0])); assert.equal(modified(loud), modified(plain))
