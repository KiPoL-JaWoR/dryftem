// Weather of each route, grip on snow, chains and the question about them.
import { integrate, chassis } from '../arc-drive.js'
import { settings } from '../customs.js'
import { CHAINS, ENOUGH, fitting, hardRoad, isSnowy, roadGrip, roadNote, skiesOf, struggle } from '../src/physics/Conditions.js'
import assert from 'node:assert/strict'
function launch(id, real, easy, track, sky, chains) {
  const grip = roadGrip(track, sky), c = Object.assign(chassis(), { setup: settings(id), easy, chains: chains ? CHAINS : 0, surfaceGrip: track && real ? [grip, grip, grip, grip] : undefined })
  let time = 0, asks = 0
  for (let i = 0; i < 960; i++) {
    integrate(c, 1 / 120, 0, 1, false, false, true, hardRoad(track, sky), grip, id, real, false)
    time = struggle(c, time, 1 / 120)
    if (!asks && time > ENOUGH) asks = i / 120
  }
  return { kmh: c.speed * 3.6, asks }
}
for (const [name, real, easy] of [['easy', 0, 1], ['classic', 0, 0], ['pro', 1, 0]]) for (let id = 0; id < 9; id++) {
  const go = (track, sky, chains) => launch(id, !!real, !!easy, track, sky, chains), at = `${name} ${id}`
  const snow = go(false, 'snow'), chained = go(false, 'snow', true), dry = go(false, 'dry')
  assert(snow.kmh > 38, `${at}: snieg ${snow.kmh}`)
  assert(chained.kmh > snow.kmh * 1.3, `${at}: lancuchy ${chained.kmh} / ${snow.kmh}`)
  assert(dry.kmh > chained.kmh, `${at}: asfalt ${dry.kmh}`)
  // The weakest car does not spin its wheels on packed snow when driven straight.
  if (id !== 3 || real) for (const sky of ['default', 'snow', 'hurricane']) assert(go(false, sky).asks > 0.9 && go(false, sky).asks < 4, `${at}: pytanie, ${sky}`)
  assert(go(true, 'snow').asks > 0, `${at}: pytanie, ASPAL`)
}
// Lists: unique names, a description in the mountains, nothing lost between routes.
for (const track of [true, false]) {
  const list = skiesOf(track), names = list.map(([, n]) => n)
  assert.equal(new Set(names).size, names.length)
  for (const other of [true, false]) for (const [id] of skiesOf(other)) assert(list.some(([x]) => x === fitting(track, id)), id)
}
for (const [id] of skiesOf(false)) assert(roadNote(false, id))
assert(!isSnowy(false, 'dry') && !isSnowy(false, 'drynight') && !isSnowy(false, 'rain') && isSnowy(false, 'hurricane') && !isSnowy(true, 'hurricane') && isSnowy(true, 'snow'))
console.log('warunki: OK')
