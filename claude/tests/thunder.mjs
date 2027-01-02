// Night storm: pace of the flashes, delay of the thunder and the rules of the remarks.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { Storm } from '../src/visual/Thunder.js'
import { ThunderTalk, COOLDOWN } from '../src/audio/ThunderVoice.js'
import { THUNDER_LINES } from '../src/audio/ThunderLines.js'
import { isDark, isWet, roadGrip, fitting, climate } from '../src/physics/Conditions.js'
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647

const storm = new Storm(rng(7)), flashes = [], begun = new Map()
let last = 0, heard = 0
for (let i = 0; i < 120 * 1800; i++) {
  const { begun: b, clap } = storm.step(1 / 120), v = storm.level
  if (b) { assert(!begun.size || storm.time - Math.max(...[...begun.values()].map((x) => x)) > 4.9); begun.set(b.id, storm.time) }
  if (clap) { heard++; const wait = storm.time - begun.get(clap.id); assert(wait >= 0.29 && wait <= 3.05, wait) }
  if (v > last + 0.15) flashes.push(storm.time)
  assert(v >= 0 && v <= 1); last = v
}
assert(begun.size > 130 && begun.size < 260, begun.size); assert(heard >= begun.size - 1)
// Never more than three flashes within any second.
for (let i = 3; i < flashes.length; i++) assert(flashes[i] - flashes[i - 3] > 1, flashes[i])

const all = Object.values(THUNDER_LINES).flat()
assert.equal(all.length, 55); assert.equal(all.filter((l) => l[2]).length, 7); assert.equal(all.filter((l) => l[3]).length, 7)
assert.deepEqual(Object.keys(THUNDER_LINES).sort(), ['japczan', 'maciek', 'maniek', 'original', 'skrzatu', 'wojt'])
for (const [name] of all) assert(fs.statSync(new URL(`../../beta/burza/${name}.mp3`, import.meta.url)).size > 9000, name)

const talk = new ThunderTalk(rng(11))
let yes = 0, rare = 0
for (let i = 0; i < 40000; i++) yes += talk.wants(1e9 + i)
assert(Math.abs(yes / 40000 - 0.4) < 0.015, yes)
talk.started(100); assert(!Array.from({ length: 200 }, () => talk.wants(100 + COOLDOWN - 0.1)).some(Boolean)); assert(Array.from({ length: 200 }, () => talk.wants(100 + COOLDOWN)).some(Boolean))
for (const driver of Object.keys(THUNDER_LINES)) for (const adult of [true, false, undefined]) {
  const t = new ThunderTalk(rng(driver.length * 97 + 5)), normal = THUNDER_LINES[driver].filter((l) => !l[3] && (adult === true || !l[2])).length
  let prev, seen = []
  for (let i = 0; i < 4000; i++) {
    const l = t.line(driver, adult)
    assert(l && (adult === true || !l[2]), driver)
    if (l[3]) { rare++; continue }
    assert(l !== prev || normal === 1); prev = l; seen.push(l)
    if (seen.length === normal) { assert.equal(new Set(seen).size, normal); seen = [] }
  }
}
assert(Math.abs(rare / (4000 * 15) - 0.02) < 0.004, rare)
assert.equal(new ThunderTalk(() => 0).line('nikt', true), null)
assert(isDark('thunder') && isWet('thunder') && roadGrip(true, 'thunder') === roadGrip(true, 'rain') && fitting(false, 'thunder') === 'default' && climate(true, 'thunder').air)
console.log('burza: OK')
