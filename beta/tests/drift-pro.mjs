// The beta import map serves arc-drive.js as drift.js. Test what the game runs.
import { integrate, chassis as blank, tunes, builds } from '../arc-drive.js'
import { settings, spec } from '../customs.js'
import assert from 'node:assert/strict'
for (let id = 0; id < tunes.length; id++) {
  // Factory setup of this car, with full handbrake travel to lock the rear wheels.
  const setup = { ...settings(id), handPower: 100 }
  const mass = spec(setup, tunes[id], builds[id]).mass
  const chassis = () => ({ ...blank(), setup })
  let c = chassis()
  const run = (
    n,
    input = 0,
    gas = true,
    brake = false,
    hand = false,
    clutch = false,
    assist = true,
    scale = 1,
  ) => {
    for (let i = 0; i < n; i++) {
      integrate(c, 1 / 120, input, gas, brake, hand, assist, true, scale, id, true, clutch)
      assert(Number.isFinite(c.speed + c.yaw + c.heading + c.slip))
      if (c.tyres)
        assert(Math.abs(c.tyres.reduce((n, t) => n + t.fz, 0) - 9.81 * mass) < 0.0001)
    }
  }
  run(75, 0, true, false, false, true)
  assert(c.rpm > 5000 && c.speed === 0)
  run(12)
  assert(c.spin > 0)
  run(260)
  run(1, 0, true, false, true, true)
  assert.equal(c.tyres[1].omega, 0)
  assert.equal(c.tyres[3].omega, 0)
  run(55, 0, true, false, true, true)
  assert(c.rpm > 5000)
  run(600, 0, false, true)
  console.log(id, 'reverse', c.reverse, c.speed)
  assert(c.reverse)
  c = chassis()
  run(1200, 1)
  assert(c.turns > 0)
  c = chassis()
  run(300)
  run(120, 0.6)
  assert(c.tyres[2].fz < c.tyres[0].fz)
  for (const scale of [0.25, 0.45, 0.6, 0.75, 1])
    for (const assist of [true, false]) {
      c = chassis()
      for (let j = 0; j < 20; j++)
        run(85, Math.sin(j * 0.78), j % 5 !== 0, j % 8 === 0, j % 9 === 4, j % 7 === 1, assist, scale)
    }
}
// Left tyres on sand, right on tarmac. Under braking the grippier side must pull harder.
for (const mirror of [false, true]) {
  const c = blank()
  c.speed = 22
  c.surfaceGrip = mirror ? [1, 1, 0.6, 0.6] : [0.6, 0.6, 1, 1]
  for (let i = 0; i < 38; i++) integrate(c, 1 / 120, 0, false, true, false, false, true, 0.8, 0, true)
  const [fl, rl, fr, rr] = c.tyres
  const left = Math.abs(fl.fx + rl.fx),
    right = Math.abs(fr.fx + rr.fx)
  console.log({ left, right, yaw: c.yaw })
  assert(mirror ? left > right : right > left)
  assert(mirror ? c.yaw < 0 : c.yaw > 0)
}
// One minute of donuts. Every car, tuned starter included, must keep spinning
// and stay above the 0.5 threshold that shows the counter on screen.
for (const grip of [1, 0.75])
  for (let id = 0; id < tunes.length; id++)
    for (const side of [-1, 1]) {
      const c = blank()
      let turns = 0,
        shown = 0
      for (let i = 0; i < 7200; i++) {
        const before = c.turns
        integrate(c, 1 / 120, side, true, false, false, true, true, grip, id, true)
        if (c.turns > before) turns++
        if (c.circle > 0.5) shown++
      }
      console.log('donuts', id, grip, side, turns, (shown / 7200).toFixed(2))
      assert(turns >= (grip === 1 ? 15 : 13))
      assert(shown > 7200 * 0.9)
    }
