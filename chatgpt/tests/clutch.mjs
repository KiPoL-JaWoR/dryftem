// Clutch and throttle together: the engine revs freely and the car does not pull.
import { integrate, chassis, tunes } from '../arc-drive.js'
import { revs } from '../exhaust.js'
import { settings } from '../customs.js'
import assert from 'node:assert/strict'
for (const [real, easy] of [[false, true], [false, false], [true, false]])
  for (let id = 0; id < tunes.length; id++) {
    const c = Object.assign(chassis(), { setup: settings(id), easy }), name = `${real ? 'pro' : easy ? 'easy' : 'classic'} ${id}`
    const run = (t, gas, clutch, input = 0) => { for (let i = 0; i < t * 120; i++) integrate(c, 1 / 120, input, gas, false, false, true, true, 1, id, real, clutch) }
    run(0.5, 0, false)
    run(2, 1, true, 1)
    assert(revs(c) > 7400 && c.speed === 0 && c.yaw === 0, `${name}: revs ${revs(c)}, speed ${c.speed}`)
    run(2, 0, true)
    assert(revs(c) < 6000, `${name}: revs fall`)
    run(1, 1, true)
    run(1.5, 1, false)
    assert(c.speed > 4, `${name}: pulls after release`)
    if (!real) assert.equal(c.revMix, 0)
  }
