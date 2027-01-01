// Rev counter, boost gauge, temperatures and warning lamps of the HUD.
// Reads the game state, never changes it.
import { SEIZE } from '../physics/Breakdown.js'
const by = (id) => document.getElementById(id)
const clip = (x, a, b) => Math.max(a, Math.min(b, x))
const el = (tag, props = {}, html = '') => Object.assign(document.createElement(tag), { innerHTML: html }, props)

// Scale of the original cluster and where its red field begins.
const e36 = { top: 7, red: 6.5, face: 'bmw' }, e46 = { top: 7, red: 6.5, face: 'bmw' }, golf = { top: 8, red: 6.5, face: 'vw' }
export function cluster(model, setup) {
  const car = model.golf ? golf : /E46/.test(model.name) ? e46 : e36
  // The V8 from the bigger series does not rev as high as the straight six.
  return setup?.v8 ? { ...car, top: 7, red: 6.2 } : car
}
// The game cuts every engine near 7700 rpm. The dial shows that moment where
// the real engine has its limiter, just inside the red field.
export function shownRevs(rpm, { red }) {
  const limit = red * 1000 + 150
  return rpm <= 900 ? rpm : Math.min(limit + 60, 900 + ((rpm - 900) * (limit - 900)) / (7650 - 900))
}
// Manifold pressure in bar: vacuum off the throttle, boost under load.
export const shownBoost = (c, rpm) => (rpm < 300 ? 0 : -0.65 + 0.35 * clip(c.gas || 0, 0, 1) + 1.2 * (c.boost || 0) * clip(rpm / 3600, 0.15, 1) * (c.crash?.turbo ? 0.15 : 1))

const FROM = 0.75 * Math.PI, SWEEP = 1.5 * Math.PI
const at = (k, r, c = 80) => { const a = FROM + SWEEP * k; return [(c + Math.cos(a) * r).toFixed(1), (c + Math.sin(a) * r).toFixed(1)] }
const arc = (a, b, r) => `M${at(a, r)}A${r} ${r} 0 ${(b - a) * SWEEP > Math.PI ? 1 : 0} 1 ${at(b, r)}`
function face({ top, red }, small) {
  let s = `<path class="red" d="${arc(red / top, 1, 73)}"/>`, major = '', minor = ''
  for (let i = 0; i <= top * 2; i++) {
    const k = i / (top * 2), hot = i / 2 >= red
    if (i % 2) minor += `M${at(k, 77)}L${at(k, 71)}`
    else {
      major += `M${at(k, 77)}L${at(k, 67)}`
      const [x, y] = at(k, 55)
      s += `<text x="${x}" y="${y}" class="${hot ? 'hot' : ''}">${i / 2}</text>`
    }
  }
  return s + `<path class="ticks" d="${major}"/><path class="ticks thin" d="${minor}"/>`
}
const svg = (body, box = 160) => `<svg viewBox="0 0 ${box} ${box}">${body}</svg>`
// Standard dashboard symbols, drawn from simple lines.
const lamp = (body) => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`
export const SYMBOLS = {
  engine: lamp('<path d="M24 6v19" stroke-width="5"/><circle cx="24" cy="28" r="4.5" fill="currentColor"/><path d="M28 9h8M28 15h6M28 21h8M4 29c4-4 7-4 10 0M34 29c3-4 6-4 10 0M5 40c5-5 8-5 12 0s8 5 13 0 8-5 13 0"/>'),
  tyre: lamp('<path d="M13 7C5 17 4 27 11 36h26c7-9 6-19-2-29M12 36v5M18 36v5M24 36v5M30 36v5M36 36v5M24 12v11" /><circle cx="24" cy="29.5" r="1.4" fill="currentColor"/>'),
  hand: lamp('<circle cx="24" cy="24" r="13"/><path d="M8 11a20 20 0 0 0 0 26M40 11a20 20 0 0 1 0 26M21 31V17h4.5a4.4 4.4 0 0 1 0 8.8H21"/>'),
}

export function gauges(onAlarm) {
  const meter = by('meter')
  const dial = el('div', { id: 'dial' }), side = el('div', { id: 'dialSide' })
  dial.setAttribute('aria-hidden', 'true')
  const boost = el('div', { id: 'boostDial', hidden: true }, svg(`<path class="back" d="${arc(0, 1, 70)}"/><path class="red" d="${arc(0.88, 1, 70)}"/><path class="ticks" d="M${at(0, 76)}L${at(0, 62)}M${at(0.4, 76)}L${at(0.4, 62)}M${at(0.8, 76)}L${at(0.8, 62)}"/><path class="needle" d="M70 80H146"/><circle class="hub" cx="80" cy="80" r="9"/>`) + '<b>0.0</b><small>BAR</small>')
  boost.title = 'Ciśnienie doładowania'
  const hand = el('div', { id: 'handLamp', hidden: true, title: 'Hamulec ręczny' }, SYMBOLS.hand)
  hand.setAttribute('role', 'img'); hand.setAttribute('aria-label', 'Hamulec ręczny zaciągnięty')
  side.append(boost, hand)
  meter.prepend(dial); meter.append(side)

  const heat = el('div', { id: 'heat', hidden: true })
  const chips = ['LT', 'PT', 'PŁYN'].map((name) => {
    const row = el('div', { className: 'chip' }, `<i>${name}</i><b></b><em></em>`)
    heat.append(row)
    return { row, value: row.querySelector('b'), note: row.querySelector('em'), last: '' }
  })
  by('drive').append(heat)

  const alarms = el('div', { id: 'alarms' })
  const alarm = Object.fromEntries([['engine', 'Przegrzany silnik. Dotknij, żeby wezwać Ziomka'], ['tyre', 'Uszkodzona opona. Dotknij, żeby wezwać Ziomka']].map(([id, label]) => {
    const b = el('button', { type: 'button', hidden: true, title: label, className: id }, SYMBOLS[id])
    b.setAttribute('aria-label', label)
    b.onclick = () => { b.blur(); onAlarm(id) }
    alarms.append(b)
    return [id, b]
  }))
  document.body.append(alarms)

  let drawn = '', needle, last = -1, lastBoost = 99
  const show = (node, on) => { if (node.hidden === on) node.hidden = !on }
  function chip(c, level, text, advice, broken) {
    level = clip(level, 0, 1)
    const step = Math.round(level * 20), hot = level >= 0.7, key = step + text + broken
    if (key === c.last) return
    c.last = key
    c.value.textContent = (hot ? '! ' : '') + text
    c.note.textContent = hot && !broken ? advice : ''
    c.row.style.setProperty('--hue', Math.round(125 * (1 - clip(level / 0.8, 0, 1))))
    c.row.style.setProperty('--grow', (1 + level).toFixed(2))
    c.row.classList.toggle('warm', level >= 0.35 && !hot)
    c.row.classList.toggle('hot', hot)
  }
  return ({ rpm, inside, model, car, hand: pulled, live }) => {
    const spec = cluster(model, car.setup), id = spec.top + '/' + spec.red + spec.face
    if (id !== drawn) {
      drawn = id; last = -1
      dial.className = spec.face
      dial.innerHTML = svg(face(spec) + '<path class="needle" d="M122 80H153"/>')
      needle = dial.querySelector('.needle')
    }
    const revs = shownRevs(rpm, spec), step = Math.round((revs / (spec.top * 1000)) * 270)
    if (step !== last) {
      last = step
      needle.setAttribute('transform', `rotate(${135 + step} 80 80)`)
      dial.classList.toggle('over', revs >= spec.red * 1000)
    }
    meter.classList.toggle('inside', !!inside)
    show(hand, pulled)
    show(boost, !!car.setup?.turbo)
    if (car.setup?.turbo) {
      const bar = Math.round(shownBoost(car, rpm) * 20) / 20
      if (bar !== lastBoost) {
        lastBoost = bar
        boost.querySelector('.needle').setAttribute('transform', `rotate(${135 + 270 * clip((bar + 1) / 2.5, 0, 1)} 80 80)`)
        boost.querySelector('b').textContent = bar.toFixed(1).replace('-0.0', '0.0')
        boost.classList.toggle('on', bar > 0.1)
      }
    }
    // Temperatures: 200°C bursts a tyre, 120°C boils the coolant.
    const worn = !!car.setup?.wear, f = car.fail
    show(heat, worn && live)
    if (worn) {
      for (const i of [0, 1]) {
        const torn = f?.torn >> (i ? 3 : 1) & 1, T = car.rearTemp?.[i] ?? 24, wear = car.rearWear?.[i] || 0
        chip(chips[i], torn ? 1 : Math.max((T - 75) / 125, (wear - 0.55) / 0.4), torn ? (f.bare >> (i ? 3 : 1) & 1 ? 'FELGA' : 'FLAK') : Math.floor(T) + '° · ' + Math.ceil(100 - 100 * wear) + '%', 'WYPROSTUJ AUTO', torn)
      }
      const boiled = f?.boil != null || f?.seized, W = car.water ?? 82
      chip(chips[2], boiled ? 1 : (W - 92) / 28, Math.floor(W) + '°', 'ODPUŚĆ GAZ', boiled)
    }
    const engine = live && !!(f?.seized || f?.boil != null), tyre = live && !!f?.torn
    show(alarm.engine, engine); show(alarm.tyre, tyre)
    alarm.tyre.classList.toggle('bare', !!f?.bare)
    // Seconds until the boiled engine stops.
    const left = f?.seized ? 'STOP' : engine ? Math.ceil(SEIZE - f.boil) + ' s' : ''
    if (left && alarm.engine.dataset.left !== left) alarm.engine.dataset.left = left
  }
}
