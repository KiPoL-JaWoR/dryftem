// Tyre and coolant temperatures by weather, cooling, and the HUD scales.
import { integrate, chassis } from '../arc-drive.js'
import { settings } from '../customs.js'
import { climate, hardRoad, roadGrip } from '../src/physics/Conditions.js'
import { cluster, shownRevs, shownBoost } from '../src/ui/Gauges.js'
import assert from 'node:assert/strict'
const H = 1 / 120
const cars = [{ name: 'E36 Compact' }, { name: 'E46 Coupé' }, { name: 'E36 Touring' }, { name: 'E46 Compact Turbo' }, { name: 'Golf IV', golf: true }, { name: 'E46 Team 01' }]
const make = (id, easy, track, sky) => Object.assign(chassis(), { setup: { ...settings(id), wear: true, turbo: true }, easy: !!easy, climate: climate(track, sky), bias: 0.08 })
// Full lock and full throttle until something gives way, in seconds.
function donut(id, real, easy, track, sky) {
  const c = make(id, easy, track, sky), out = { tyre: Infinity, engine: Infinity }
  for (let i = 0; i < 120 * 240; i++) {
    integrate(c, H, 1, 1, false, false, true, hardRoad(track, sky), roadGrip(track, sky), id, !!real, false)
    if (c.fault === 'engine') { out.engine = Math.min(out.engine, i * H); c.water = 82; c.fault = null }
    else if (c.fault) { out.tyre = Math.min(out.tyre, i * H); c.rearTemp = [30, 30]; c.fault = null }
    if (out.tyre < 999 && out.engine < 999) break
  }
  return out
}
// The same donut with the values used before this change, full sun.
const before = { easy: [18, 49], classic: [16, 30], pro: [15, 26] }
for (const [name, real, easy] of [['easy', 0, 1], ['classic', 0, 0], ['pro', 1, 0]]) {
  const sun = donut(4, real, easy, true, 'day'), frost = donut(4, real, easy, false, 'default'), [t, e] = before[name]
  assert(sun.tyre > t * 1.7 && sun.tyre < t * 2.5, `${name}: opona ${sun.tyre}`)
  assert(sun.engine > e * 1.7 && sun.engine < e * 2.5, `${name}: silnik ${sun.engine}`)
  assert(frost.tyre > sun.tyre * 1.4 && frost.engine > sun.engine * 1.15, `${name}: zima ${frost.tyre} ${frost.engine}`)
  // Straight on at part throttle both cool down.
  const c = make(4, easy, true, 'day'); c.rearTemp = [170, 170]; c.water = 114; c.speed = 14
  if (real) for (let i = 0; i < 5; i++) integrate(c, H, 0, 0.3, false, false, true, true, 1, 4, true, false)
  const seen = [c.rearTemp[0], c.water]
  for (let i = 0; i < 120 * 12; i++) integrate(c, H, 0, c.speed > 14 ? 0 : 0.3, false, false, true, true, 1, 4, !!real, false)
  assert(c.rearTemp[0] < seen[0] - 35 && c.water < seen[1] - 12, `${name}: stygnie ${c.rearTemp[0]} ${c.water}`)
}
// Dials: the limiter of the game falls just inside the red field of each car.
for (const car of cars) for (const v8 of [false, true]) {
  const spec = cluster(car, { v8 })
  assert(shownRevs(7600, spec) >= spec.red * 1000 && shownRevs(7800, spec) <= spec.top * 1000, car.name)
  assert(shownRevs(5000, spec) < 5000 && shownRevs(900, spec) === 900)
}
assert.equal(cluster(cars[4], {}).top, 8); assert.equal(cluster(cars[1], {}).top, 7)
assert(shownBoost({ gas: 0, boost: 0 }, 2000) < -0.5 && shownBoost({ gas: 1, boost: 1 }, 6000) > 0.8 && shownBoost({}, 0) === 0)
console.log('temperatury i zegary: OK')
