// Movement of the drawn characters. Everything runs on real time: the springs
// are stepped at a fixed rate, so 30 and 120 frames a second move alike.
const { sin, cos, min, max, sqrt, acos, atan2, abs, hypot, PI } = Math
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x))
export const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x) }
export const mix = (a, b, k) => a + (b - a) * k

export class Random {
  constructor(seed) { this.s = (seed * 48271) % 2147483647 || 1 }
  next() { this.s = (this.s * 16807) % 2147483647; return this.s / 2147483647 }
  between(a, b) { return a + (b - a) * this.next() }
  pick(list) { return list[Math.floor(this.next() * list.length)] }
}

// A set of numbers that follow their targets with weight and a little overshoot.
export class Springs {
  constructor(rest, stiff = 90, damp = 0.8) { this.x = { ...rest }; this.v = Object.fromEntries(Object.keys(rest).map((k) => [k, 0])); this.k = stiff; this.d = damp }
  step(dt, to, stiff = this.k) {
    const n = max(1, Math.ceil(dt * 120)), h = dt / n, c = 2 * this.d * sqrt(stiff)
    for (const key in this.x) {
      const goal = to[key] ?? 0
      for (let i = 0; i < n; i++) { this.v[key] += h * (stiff * (goal - this.x[key]) - c * this.v[key]); this.x[key] += h * this.v[key] }
    }
    return this.x
  }
}

// Two bones from a to b; bend says to which side the joint goes. The end point
// is pulled back when it is out of reach.
export function reach(ax, ay, bx, by, l1, l2, bend) {
  let dx = bx - ax, dy = by - ay, d = hypot(dx, dy) || 0.001
  const far = l1 + l2 - 0.4
  if (d > far) { dx *= far / d; dy *= far / d; d = far }
  d = max(d, abs(l1 - l2) + 0.5)
  const a = atan2(dy, dx) + bend * acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1))
  return { jx: ax + l1 * cos(a), jy: ay + l1 * sin(a), x: ax + dx, y: ay + dy }
}

// Faces: brow height and slant, how open the eyes are, corners of the mouth…
const rest = { brow: 0, slant: 0, skew: 0, lid: 0.86, squint: 0, smile: 0.1, open: 0, wide: 0, round: 0, teeth: 0, blush: 0, nod: 0, tilt: 0, sweat: 0 }
export const FACES = {
  calm: {},
  joy: { brow: 0.35, squint: 0.35, smile: 0.9, wide: 0.4, blush: 0.4 },
  laugh: { brow: 0.55, squint: 0.95, lid: 0.35, smile: 1, wide: 0.6, open: 0.6, teeth: 1, blush: 0.7, tilt: -0.16 },
  anger: { brow: -0.65, slant: 0.95, squint: 0.4, smile: -0.65, wide: 0.3, teeth: 0.7, nod: 0.08, blush: 0.6 },
  surprise: { brow: 1, lid: 1.25, smile: -0.05, open: 0.4, round: 0.6, tilt: -0.08 },
  shame: { brow: 0.3, slant: -0.6, lid: 0.6, smile: -0.2, blush: 1, nod: 0.16 },
  fear: { brow: 0.8, slant: -0.85, lid: 1.2, smile: -0.6, wide: 0.5, teeth: 0.8, sweat: 1 },
  doubt: { brow: 0.35, skew: 0.9, lid: 0.72, smile: -0.3, tilt: 0.07 },
  suspicion: { brow: -0.35, skew: 0.5, slant: 0.4, lid: 0.5, squint: 0.7, smile: -0.25, nod: 0.05 },
  tired: { brow: 0.15, slant: -0.3, lid: 0.42, smile: -0.3, nod: 0.12 },
  smirk: { brow: 0.05, skew: 0.8, slant: 0.3, squint: 0.5, lid: 0.75, smile: 0.75, blush: 0.2 },
  panic: { brow: 1, slant: -0.9, lid: 1.3, smile: -0.4, open: 0.55, wide: 0.6, teeth: 0.9, sweat: 1, tilt: -0.05 },
  awkward: { brow: 0.55, slant: -0.4, lid: 0.8, smile: 0.35, wide: 0.6, teeth: 0.6, blush: 0.6, sweat: 0.6 },
}
export const face = (name) => ({ ...rest, ...FACES[name] })

// Mouth from the recording itself: loudness opens it, bright sounds stretch it,
// dark ones round it. It only listens; the sound goes its usual way.
export class Voice {
  constructor(audio) {
    this.node = audio.createAnalyser()
    this.node.fftSize = 1024; this.node.smoothingTimeConstant = 0.35
    this.time = new Float32Array(1024); this.bins = new Uint8Array(512)
    this.hz = audio.sampleRate / 1024
    this.out = { open: 0, wide: 0, round: 0, teeth: 0, loud: 0 }; this.peak = 0.08; this.at = 0
  }
  hear(source) { source.connect(this.node) }
  read(t) {
    const o = this.out, dt = clamp(t - this.at, 0, 0.1)
    if (t === this.at) return o
    this.at = t
    this.node.getFloatTimeDomainData(this.time); this.node.getByteFrequencyData(this.bins)
    let sum = 0
    for (const v of this.time) sum += v * v
    const rms = sqrt(sum / this.time.length)
    this.peak = max(0.05, rms, this.peak * Math.exp(-dt * 0.35))
    const band = (a, b) => { let s = 0, i = Math.round(a / this.hz); const n = Math.round(b / this.hz); for (let j = i; j < n; j++) s += this.bins[j]; return s / max(1, n - i) / 255 }
    const low = band(200, 700), mid = band(900, 2600), high = band(3800, 8000), loud = clamp((rms / this.peak - 0.07) * 1.35)
    const hiss = clamp((high * 1.5 - mid * 0.7) * 3) * clamp(loud * 6)
    const to = { loud, open: loud * (1 - 0.7 * hiss), wide: loud ? clamp((mid / (low + 0.02) - 0.62) * 1.9) : 0, round: loud ? clamp((0.55 - mid / (low + 0.02)) * 2.6) : 0, teeth: clamp(hiss + 0.35 * loud) }
    // The lips open quickly and close a little slower.
    for (const k in o) o[k] += (to[k] - o[k]) * (1 - Math.exp(-dt * (to[k] > o[k] ? 34 : 19)))
    return o
  }
}
export const TAU = PI * 2
