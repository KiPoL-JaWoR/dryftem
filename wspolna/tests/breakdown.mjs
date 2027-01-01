// Driving on with a boiled engine or flat tyres, in all three driving modes.
import { integrate, chassis, tunes } from '../arc-drive.js'
import { revs } from '../exhaust.js'
import { settings } from '../customs.js'
import { fresh, load, store, mended, prepare, dragBody, progress, sparking, stranded, hubHeight, settle, SEIZE, FLAP } from '../src/physics/Breakdown.js'
import assert from 'node:assert/strict'
const H = 1 / 120, show = process.argv.includes('-v')
const modes = [['easy', false, true], ['classic', false, false], ['pro', true, false]]
function car(id, easy, fail = {}) { const c = Object.assign(chassis(), { setup: settings(id), easy }); c.fail = { ...fresh(), ...fail }; return c }
function run(c, id, real, seconds, { gas = 1, input = 0, brake = 0, assist = true, wear = true, each } = {}) {
  const events = []
  for (let i = 0; i < seconds * 120; i++) {
    prepare(c, c.fail)
    integrate(c, H, typeof input === 'function' ? input(c) : input, gas, brake, false, assist, true, 1, id, real, false)
    if (!real) dragBody(c, H)
    const e = wear ? progress(c, c.fail, H) : ''
    if (e) events.push([e, i / 120])
    assert(Number.isFinite(c.speed + c.yaw + c.slip + c.heading), 'finite')
    each?.(c, i / 120)
  }
  return events
}
for (const [name, real, easy] of modes) for (let id = 0; id < tunes.length; id++) {
  const at = `${name} ${id}`
  // Engine: still pulls at first, then slower and slower until it locks after a minute.
  {
    const c = car(id, easy); run(c, id, real, 8); const v0 = c.speed
    c.fail.boil = 0
    const seen = []; const ev = run(c, id, real, 75, { each: (q, t) => { if (Math.abs(t % 10) < H / 2) seen.push(q.speed) } })
    if (show && id < 2) console.log(at, 'silnik', v0.toFixed(1), seen.map((v) => v.toFixed(1)).join(' '), ev.map((e) => e[0] + '@' + e[1].toFixed(1)).join())
    assert(seen[1] > 10, `${at}: still drives after 10 s ${seen[1]}`)
    for (let i = 2; i < 7; i++) assert(seen[i] < seen[i - 1] + 0.01, `${at}: slower each time`)
    assert.equal(ev[0][0], 'seized'); assert(Math.abs(ev[0][1] - SEIZE) < 0.1)
    assert.equal(c.speed, 0); assert.equal(revs(c), 0)
    run(c, id, real, 3); assert.equal(c.speed, 0, `${at}: stays put`)
  }
  // One flat tyre pulls to its own side.
  for (const [mask, side] of [[1, -1], [2, -1], [4, 1], [8, 1]]) {
    const c = car(id, easy); run(c, id, real, 3, { gas: 0.5 }); c.speed = 15; if (c.tyres) for (const t of c.tyres) t.omega = 15 / 0.326
    const h0 = c.heading; c.fail.torn = mask
    run(c, id, real, 2, { gas: 0.3, assist: false, wear: false })
    if (show && id === 1) console.log(at, 'guma', mask, 'skret', ((c.heading - h0) * 57.3).toFixed(1), 'v', c.speed.toFixed(1))
    assert((c.heading - h0) * side > 0.005, `${at}: wheel ${mask} turns the car ${c.heading - h0}`)
    assert(c.speed > 4)
  }
  // Both rear tyres: the tail steps out far more than on sound ones.
  {
    const slide = (torn) => { const c = car(id, easy); run(c, id, real, 5, { gas: 1 }); c.speed = 14; if (c.tyres) for (const t of c.tyres) t.omega = 14 / 0.326; c.fail.torn = torn; let most = 0; run(c, id, real, 2.5, { gas: 0.6, input: 0.35, wear: false, each: (q) => { most = Math.max(most, Math.abs(q.slip)) } }); return most }
    const good = slide(0), bad = slide(10)
    if (show && id < 3) console.log(at, 'poslizg', good.toFixed(2), bad.toFixed(2))
    assert(bad > good + 0.12, `${at}: slides ${good} -> ${bad}`)
  }
  // After about a minute the rims are gone: the engine revs, the car stays.
  {
    const c = car(id, easy, { torn: 10 }), seen = []
    const ev = run(c, id, real, 85, { each: (q, t) => { if (Math.abs(t % 10) < H / 2) seen.push(q.speed) } })
    if (show && id < 2) console.log(at, 'felgi', seen.map((v) => v.toFixed(1)).join(' '), ev.map((e) => e[0] + '@' + e[1].toFixed(1)).join(), 'rpm', Math.round(revs(c)), 'spin', c.spin.toFixed(2))
    const stuck = ev.find((e) => e[0] === 'stuck')
    assert(stuck && stuck[1] > 60 && stuck[1] < 80, `${at}: stuck at ${stuck?.[1]}`)
    assert(stranded(c.fail) && c.speed < 0.3, `${at}: stays ${c.speed}`)
    assert(revs(c) > 3500, `${at}: revs ${revs(c)}`)
    assert(sparking(c, c.fail, 1) > 0.3 && !sparking(c, c.fail, 0), `${at}: sparks at the rear`)
    const a = c.roll[1]; run(c, id, real, 0.05); assert(c.roll[1] !== a, `${at}: wheels turn`)
    run(c, id, real, 3, { gas: 0 }); assert(c.speed < 0.3)
  }
}
// The carcass flaps first, then jumps off with a jerk; sparks and wear start only then.
for (const [name, real, easy] of modes) {
  const c = car(1, easy); run(c, 1, real, 3); c.fail.torn = 8
  let before = null, off = null
  run(c, 1, real, 12, { gas: 0.4, each: (q, t) => { if (off === null && q.fail.bare) { off = t; assert(q.speed < before[0] * 0.9 && q.yaw > before[1] + 0.3, `${name}: jerk ${before} -> ${q.speed} ${q.yaw}`); assert.equal(q.fail.shed, 8) } if (off === null) { assert(!sparking(q, q.fail, 3) && !q.fail.rims[3]) } before = [q.speed, q.yaw] } })
  assert(off > FLAP - 0.1 && off < FLAP + 4, `${name}: off after ${off}`)
  assert(c.fail.rims[3] > 0 && sparking(c, c.fail, 3) > 0, `${name}: bare rim`)
}
// The rim gets smaller and the body settles on it, lowest at that corner.
assert(hubHeight(1, 0, 0) > hubHeight(1, 1, 0) && hubHeight(1, 1, 0) > hubHeight(1, 1, 0.5) && hubHeight(1, 1, 1) < 0.1)
{ const s = settle([0.326, 0.326, 0.326, 0.1]); assert(s.down > 0 && s.pitch > 0 && s.roll > 0); assert.deepEqual(settle([0.326, 0.326, 0.326, 0.326]), { down: 0, pitch: 0, roll: 0 }) }
// Kept with the car, and repaired without touching the dents.
const hurt = store({ dents: [[0, -2, 0.1]], total: 30, leak: true, bent: 1 }, { ...fresh(), torn: 2, bare: 2, rims: [0, 0.5, 0, 0], seized: true })
assert.deepEqual([load(hurt).torn, load(hurt).rims[1], load(hurt).seized, load(hurt).bare], [2, 0.5, true, 2])
const fixed = mended(hurt)
assert.deepEqual([fixed.flat, fixed.seized, fixed.leak, fixed.dents.length], [undefined, undefined, undefined, 1])
assert.equal(mended(store(null, { ...fresh(), torn: 8 })), null)
assert.deepEqual(load(null), fresh())
console.log('ok')
