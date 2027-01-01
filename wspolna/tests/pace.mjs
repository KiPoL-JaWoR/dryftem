// Automatic resolution against simulated devices. fps(scale, plain) is the device.
import { Pace } from '../src/visual/Pace.js'
import assert from 'node:assert/strict'
const drive = (fps, seconds, pace = new Pace()) => { let changes = 0; for (let i = 0; i < seconds; i++) changes += pace.second(fps(pace.scale, pace.plain, i), true); return [pace, changes] }
// Fast enough: full size all the time.
let [p, n] = drive(() => 60, 60)
assert.deepEqual([p.scale, p.plain, p.good, p.bad, n], [1, false, 60, 0, 0])
// A card that only needs fewer pixels settles below full size and stays there.
;[p] = drive((s) => 52 / s ** 2 > 60 ? 60 : 44 / s ** 2, 60)
assert.ok(p.scale < 1 && p.scale >= 0.65 && !p.held && !p.plain && p.bad === 0, JSON.stringify(p))
// Low Power Mode: 30 whatever the size. Back to full size, profile untouched.
;[p, n] = drive((s, f, i) => 30 + (i % 2) * 0.4, 120)
assert.deepEqual([p.scale, p.plain, p.held], [1, false, true])
assert.ok(p.bad < 6 && n <= 5, JSON.stringify([p, n]))
// Charger plugged in: 60 again.
drive(() => 60, 30, p)
assert.deepEqual([p.scale, p.held], [1, false])
// Held back by the processor: full size, but AUTO hears about it.
;[p] = drive(() => 40, 60)
assert.ok(p.scale === 1 && p.bad >= 6)
// Much too slow a card: smallest size, no filters, AUTO hears about it.
;[p] = drive((s, plain) => (plain ? 18 : 14) / s ** 2, 60)
assert.deepEqual([p.scale, p.plain], [0.65, true])
assert.ok(p.bad >= 6)
// A heavier place on the track ends the holding, and it does not come back.
;[p, n] = drive((s, f, i) => (i < 30 ? 40 : 22 / s ** 2), 90)
assert.deepEqual([p.scale, p.held], [0.65, false])
assert.ok(n < 14, String(n))
console.log('ok')
