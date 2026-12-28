import { integrate, chassis, tunes } from '../drift.js'
import assert from 'node:assert/strict'
for (let id = 0; id < tunes.length; id++) {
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
        assert(Math.abs(c.tyres.reduce((n, t) => n + t.fz, 0) - 9.81 * tunes[id].mass) < 0.0001)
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
  const c = chassis()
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
