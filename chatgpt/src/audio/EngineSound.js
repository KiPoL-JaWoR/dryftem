// Engine sound built from the firing order: every cylinder sends a pressure
// pulse into the manifold, the pipe rings, the silencer takes the top off.
// Short loops at seven engine speeds, under load and on the overrun, are
// rendered once and then only sped up, slowed down and mixed while driving.
import { EXHAUSTS } from './Exhausts.js'
const { PI, max, min, round, exp, tanh, sin, cos, abs, sqrt, floor } = Math
export const RATE = 32000
export const LAYERS = [850, 1300, 2000, 3000, 4300, 5900, 7600]

// Character of each car. pipe: length in metres, rough: difference between
// cylinders, bright: how sharp the pulse is, peaks as in the exhausts.
const CARS = [
  { type: 'r6', pipe: 2.9, rough: 0.07, bright: 1.05, peaks: [[230, 1.2, 2.5], [640, 2, 2.5]] },
  { type: 'r6', pipe: 3.4, rough: 0.06, bright: 0.92, peaks: [[175, 1.2, 3.5], [520, 2, 2]] },
  { type: 'r6', pipe: 3.0, rough: 0.05, bright: 1.35, peaks: [[250, 1.2, 2.5], [930, 2.2, 5], [1700, 2.5, 3.5]] },
  { type: 'r6', pipe: 3.7, rough: 0.08, bright: 0.8, peaks: [[150, 1.1, 3.5], [430, 2, 2]] },
  { type: 'r6', pipe: 3.1, rough: 0.07, bright: 1.1, turbo: true, peaks: [[210, 1.2, 3], [700, 2, 2.5]] },
  { type: 'r4', pipe: 3.2, rough: 0.13, bright: 0.95, peaks: [[120, 1.2, 4], [340, 2, 3.5]] },
  { type: 'r6', pipe: 2.8, rough: 0.09, bright: 1.18, peaks: [[260, 1.2, 2.5], [780, 2.2, 4]] },
  { type: 'r6', pipe: 2.9, rough: 0.05, bright: 1.28, peaks: [[240, 1.2, 3], [860, 2, 4.5], [1500, 2.5, 3]] },
  { type: 'r6', pipe: 3.3, rough: 0.06, bright: 1.0, peaks: [[185, 1.2, 3.5], [560, 2, 3]] },
  { type: 'r6', pipe: 3.4, rough: 0.06, bright: 0.92, peaks: [[175, 1.2, 3.5], [520, 2, 2]] },
  { type: 'r6', pipe: 2.9, rough: 0.1, bright: 0.95, peaks: [[230, 1.2, 2.5], [640, 2, 2.5]] },
]
// Firing order in degrees of the 720 degree cycle: [angle, cylinder, bank].
const ORDER = {
  r4: [1, 3, 4, 2].map((c, i) => [i * 180, c, 0]),
  r6: [1, 5, 3, 6, 2, 4].map((c, i) => [i * 120, c, c > 3 ? 1 : 0]),
  // Cross-plane: even for the crankshaft, uneven for each bank. That is the burble.
  v8: [1, 8, 4, 3, 6, 5, 7, 2].map((c, i) => [i * 90, c, c > 4 ? 1 : 0]),
}
const NAMES = { r4: 'R4', r6: 'R6', v8: 'V8' }
export const isTurbo = (car, s) => !!(s?.turbo || CARS[car]?.turbo)
export const engineName = (car, s) => NAMES[s?.v8 ? 'v8' : CARS[car]?.type || 'r6'] + (isTurbo(car, s) ? ' Turbo' : '')
export function soundKey(car, s, exhaust = s?.exhaust || '') {
  return [CARS[car] ? car : 0, s?.v8 ? 1 : 0, isTurbo(car, s) ? 1 : 0, EXHAUSTS.has(exhaust) ? exhaust : ''].join('|')
}
function recipe(key) {
  const [id, v8, turbo, name] = key.split('|'), car = CARS[id], ex = EXHAUSTS.get(name)
  const type = +v8 ? 'v8' : car.type
  return { ...ex, type, name, pipe: car.pipe * (type === 'v8' ? 1.12 : 1), rough: type === 'v8' ? 0.09 : car.rough, seed: 11 + +id * 7,
    // The turbine swallows part of every pulse and of the ringing.
    bright: (type === 'v8' ? 0.85 : car.bright) * (+turbo ? 0.86 : 1), reflect: ex.reflect * (+turbo ? 0.78 : 1), hiss: ex.hiss + (+turbo ? 0.05 : 0),
    peaks: [...(type === 'v8' ? [[88, 1.1, 5], [310, 1.8, 3]] : car.peaks), ...ex.peaks] }
}

const lowpass = (f, q = 0.71) => { const w = 2 * PI * min(f, RATE * 0.45) / RATE, a = sin(w) / 2 / q, c = cos(w), n = 1 + a; return [(1 - c) / 2 / n, (1 - c) / n, (1 - c) / 2 / n, -2 * c / n, (1 - a) / n] }
const highpass = (f, q = 0.71) => { const w = 2 * PI * f / RATE, a = sin(w) / 2 / q, c = cos(w), n = 1 + a; return [(1 + c) / 2 / n, -(1 + c) / n, (1 + c) / 2 / n, -2 * c / n, (1 - a) / n] }
const peak = (f, q, db) => { const A = 10 ** (db / 40), w = 2 * PI * f / RATE, a = sin(w) / 2 / q, c = cos(w), n = 1 + a / A; return [(1 + a * A) / n, -2 * c / n, (1 - a * A) / n, -2 * c / n, (1 - a / A) / n] }
// Two turns round the loop: the first one settles the filter, the second is kept.
function filter(x, [b0, b1, b2, a1, a2]) {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0
  const n = x.length, out = new Float32Array(n)
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) {
    const v = x[i], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
    x2 = x1; x1 = v; y2 = y1; y1 = y; out[i] = y
  }
  return out
}
function pipe(x, length, back) {
  // Hot gas carries sound at about 520 m/s. The open end sends the pulse back inverted.
  const n = x.length, line = new Float32Array(max(8, round((2 * length / 520) * RATE))), out = new Float32Array(n)
  let k = 0, soft = 0
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) {
    soft += 0.42 * (line[k] - soft)
    const y = x[i] - back * soft
    line[k] = y; k = (k + 1) % line.length; out[i] = y
  }
  return out
}

export function renderLayer(key, rpm, load) {
  const r = recipe(key), order = ORDER[r.type]
  let seed = r.seed * 7919 + rpm + (load ? 1 : 0)
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1
  const spread = r.rough * (1 - r.even), cylinder = Array.from({ length: 9 }, () => 1 + rnd() * spread * 1.6)
  const cycles = max(6, round((0.85 * rpm) / 120)), n = round((cycles * 120 * RATE) / rpm), turn = n / cycles
  const banks = [new Float32Array(n), new Float32Array(n)], flow = new Float32Array(n)
  const rise = (0.00034 + (0.0009 * 900) / rpm) * RATE / r.bright, hump = (turn * 105) / 720
  for (let c = 0; c < cycles; c++) for (const [angle, cyl, bank] of order) {
    const miss = !load && rnd() > 0.72 ? 0.35 : 1
    const force = cylinder[cyl] * (1 + rnd() * (load ? 0.05 : 0.22)) * miss * (load ? 1 : 0.55)
    const at = (c + (angle + rnd() * (load ? 1.2 : 3)) / 720) * turn, first = Math.ceil(at), tail = floor(max(rise * 9, hump))
    for (let i = 0; i < tail; i++) {
      const t = first + i - at, u = t / rise, h = t / hump
      // Blow-down first, then the piston pushes the rest out.
      const p = force * (u * exp(1 - u) + (h < 1 ? 0.24 * sin(PI * h) ** 2 : 0)), k = (((first + i) % n) + n) % n
      banks[bank][k] += p; flow[k] += p
    }
  }
  // The two halves of the manifold meet a little apart; a V8 keeps them unequal.
  const late = round((r.type === 'v8' ? 0.0027 : r.type === 'r6' ? 0.0004 * (1 - r.even) : 0) * RATE), weak = r.type === 'v8' ? 0.62 : 1
  let x = new Float32Array(n), mean = 0
  for (let i = 0; i < n; i++) mean += (x[i] = banks[0][i] + weak * banks[1][(i - late + n) % n]) / n
  let hiss = 0
  for (let i = 0; i < n; i++) { hiss += 0.55 * (rnd() - hiss); x[i] = x[i] - mean + hiss * r.hiss * (0.25 + flow[i]) * (load ? 1.5 : 1.1) }
  x = pipe(x, r.pipe, r.reflect)
  // What leaves the tail pipe is the change of the pressure, not the pressure.
  let last = x[n - 1]
  for (let i = 0; i < n; i++) { const v = x[i]; x[i] = v - 0.93 * last; last = v }
  for (const p of r.peaks) x = filter(x, peak(...p))
  x = filter(x, lowpass(r.cut * (load ? 1 : 0.62) * (0.75 + rpm / 9000)))
  if (r.rattle) {
    // Loose baffles chatter on the strongest pulses.
    let env = 0
    for (let i = 0; i < n; i++) { env = max(abs(x[i]), env * 0.995); if (env > 0) x[i] += r.rattle * rnd() * max(0, abs(x[i]) - 0.55 * env) * 1.6 }
  }
  x = filter(x, highpass(r.thin || 32))
  const level = (y) => { let s = 0; for (const v of y) s += v * v; return sqrt(s / y.length) || 1 }
  const g = r.drive / level(x) * 0.6
  for (let i = 0; i < n; i++) x[i] = tanh(x[i] * g + 0.12 * r.drive) - tanh(0.12 * r.drive)
  x = filter(x, highpass(24))
  const loud = (0.27 * r.level * (load ? 1 : 0.5) * (0.82 + rpm / 20000)) / level(x)
  for (let i = 0; i < n; i++) x[i] = max(-1, min(1, x[i] * loud))
  return { data: x, rpm: (cycles * 120 * RATE) / n, load }
}

// Rendered sets by sound key. The work is split up, so the menu never stutters.
const sets = new Map()
export function prepare(key) {
  if (!sets.has(key)) {
    if (sets.size >= 5) sets.delete(sets.keys().next().value)
    sets.set(key, (async () => {
      const list = []
      for (const rpm of LAYERS) for (const load of [1, 0]) {
        list.push(renderLayer(key, rpm, load))
        await new Promise((done) => setTimeout(done, 0))
      }
      return list
    })())
  } else { const set = sets.get(key); sets.delete(key); sets.set(key, set) }
  return sets.get(key)
}

export class EngineVoice {
  constructor(ctx, output) {
    this.ctx = ctx
    this.tone = ctx.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.Q.value = 0.5; this.tone.frequency.value = 2500
    this.tone.connect(output)
    // The ignition cut pulls the pitch down through this node.
    this.detune = ctx.createGain()
    this.key = ''; this.rpm = 900; this.load = 0; this.layers = null
  }
  async use(key) {
    if (key === this.key) return
    this.key = key
    const list = await prepare(key)
    if (this.key !== key) return
    const { ctx } = this, now = ctx.currentTime + 0.02, bus = ctx.createGain()
    bus.gain.setValueAtTime(0, now); bus.gain.linearRampToValueAtTime(1, now + 0.12); bus.connect(this.tone)
    this.drop()
    this.bus = bus
    // All loops start together, so the cylinders of neighbouring ones stay in step.
    this.layers = list.map(({ data, rpm, load }) => {
      const buffer = ctx.createBuffer(1, data.length, RATE), source = ctx.createBufferSource(), gain = ctx.createGain()
      buffer.copyToChannel(data, 0)
      source.buffer = buffer; source.loop = true; source.playbackRate.value = this.rpm / rpm; gain.gain.value = 0
      if (source.detune) this.detune.connect(source.detune)
      source.connect(gain).connect(bus); source.start(now)
      return { source, gain, rpm, load }
    })
    this.drive(this.rpm, this.load, 0.01)
  }
  drive(rpm, load, time = 0.055) {
    this.rpm = rpm; this.load = load
    if (!this.layers) return
    const { ctx } = this, now = ctx.currentTime, power = sqrt(max(0, min(1, load)))
    let i = 0
    while (i < LAYERS.length - 2 && rpm > LAYERS[i + 1]) i++
    const mix = max(0, min(1, Math.log(rpm / LAYERS[i]) / Math.log(LAYERS[i + 1] / LAYERS[i])))
    this.layers.forEach((l, k) => {
      const place = k >> 1, near = place === i ? 1 - mix : place === i + 1 ? mix : 0, want = near * (l.load ? power : 1 - power)
      l.source.playbackRate.setTargetAtTime(rpm / l.rpm, now, time)
      if (want || l.want) { l.gain.gain.setTargetAtTime(want, now, 0.03); l.want = want }
    })
    this.tone.frequency.setTargetAtTime(1500 + rpm * 0.45 + load * 9000, now, 0.05)
  }
  drop() {
    const { bus, layers } = this
    if (!layers) return
    const end = this.ctx.currentTime + 0.2
    bus.gain.cancelScheduledValues(0); bus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04)
    for (const l of layers) { l.source.stop(end); if (l.source.detune) try { this.detune.disconnect(l.source.detune) } catch {} }
    layers[0].source.onended = () => bus.disconnect()
    this.layers = null
  }
  stop() { this.key = ''; this.drop() }
}

// Whistle that follows the boost and the sigh of the dump valve.
export class TurboVoice {
  constructor(ctx, output) {
    this.ctx = ctx; this.out = output; this.spool = 0; this.armed = false
    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    this.noise = noise
    this.whine = ctx.createOscillator(); this.gain = ctx.createGain(); this.gain.gain.value = 0
    this.air = ctx.createBufferSource(); this.air.buffer = noise; this.air.loop = true
    this.band = ctx.createBiquadFilter(); this.band.type = 'bandpass'; this.band.Q.value = 7
    this.breath = ctx.createGain(); this.breath.gain.value = 0
    this.whine.frequency.value = this.band.frequency.value = 2200
    this.whine.connect(this.gain).connect(output); this.air.connect(this.band).connect(this.breath).connect(output)
    this.whine.start(); this.air.start()
  }
  update(on, rpm, load, dt, flutter) {
    const goal = on ? load * max(0, min(1, (rpm - 1700) / 3200)) : 0
    this.spool += (goal - this.spool) * (1 - exp(-dt * (goal > this.spool ? 2.4 : 3.2)))
    const s = this.spool, now = this.ctx.currentTime, f = 2100 + 6400 * s
    if (load > 0.6 && s > 0.42) this.armed = true
    else if (this.armed && load < 0.35) { this.armed = false; if (on) this.dump(s, flutter) }
    this.whine.frequency.setTargetAtTime(f, now, 0.05); this.band.frequency.setTargetAtTime(f * 0.93, now, 0.05)
    this.gain.gain.setTargetAtTime(0.014 * s * s * (0.3 + 0.7 * load), now, 0.06); this.breath.gain.setTargetAtTime(0.11 * s * s * (0.25 + 0.75 * load), now, 0.06)
  }
  dump(power, flutter) {
    const { ctx } = this, now = ctx.currentTime, src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), gain = ctx.createGain(), long = flutter ? 0.55 : 0.38
    src.buffer = this.noise; band.type = 'bandpass'; band.Q.value = 1.1
    band.frequency.setValueAtTime(4200, now); band.frequency.exponentialRampToValueAtTime(1100, now + long)
    gain.gain.setValueAtTime(0, now); gain.gain.linearRampToValueAtTime(0.3 * power, now + 0.012)
    if (flutter) for (let k = 0; k < 9; k++) { const t = now + 0.03 + k * 0.055; gain.gain.linearRampToValueAtTime(0.03 * power, t); gain.gain.linearRampToValueAtTime(0.28 * power * 0.84 ** k, t + 0.022) }
    gain.gain.linearRampToValueAtTime(0, now + long + 0.05)
    src.connect(band).connect(gain).connect(this.out); src.start(now, Math.random() * 0.4, long + 0.1)
    src.onended = () => gain.disconnect()
  }
  quiet() { const now = this.ctx.currentTime; this.spool = 0; this.armed = false; this.gain.gain.setTargetAtTime(0, now, 0.03); this.breath.gain.setTargetAtTime(0, now, 0.03) }
}
