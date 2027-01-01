// Sounds of a car that should have stopped: an engine running dry and bare rims.
const { max, min, sin, exp, PI } = Math
export class BreakdownSound {
  constructor(ctx, out) {
    this.ctx = ctx
    const R = ctx.sampleRate
    const loop = (seconds, fill) => {
      const n = Math.round(R * seconds), b = ctx.createBuffer(1, n, R), d = b.getChannelData(0)
      fill(d, n)
      let top = 0
      for (const v of d) top = max(top, Math.abs(v))
      for (let i = 0; i < n; i++) d[i] *= 0.9 / (top || 1)
      const s = ctx.createBufferSource(), g = ctx.createGain()
      s.buffer = b; s.loop = true; g.gain.value = 0
      s.connect(g).connect(out); s.start()
      return { s, g, on: false }
    }
    // Resonances of scraped metal, struck by noise. Repeats are hidden by cross-fading the ends.
    const metal = (d, n, tones, hit) => {
      const two = tones.map(([f, r]) => ({ a: 2 * r * Math.cos(2 * PI * f / R), b: -r * r, g: 1 - r, y: 0, z: 0 }))
      const raw = new Float32Array(n + 2000)
      for (let i = 0; i < raw.length; i++) {
        const x = hit(i)
        for (const q of two) { const v = q.g * x + q.a * q.y + q.b * q.z; q.z = q.y; q.y = v; raw[i] += v }
      }
      for (let i = 0; i < n; i++) { const k = min(1, i / 2000); d[i] = raw[i] * k + (k < 1 ? raw[n + i] * (1 - k) : 0) }
    }
    let grab = 0, hold = 0
    this.grind = loop(2.4, (d, n) => metal(d, n, [[310, 0.992], [740, 0.99], [1260, 0.991], [2350, 0.984]], () => {
      // Dry bearings bind and let go in short, uneven jerks.
      if (--hold < 0) { hold = R * (0.008 + 0.05 * Math.random()); grab = Math.random() ** 2 }
      return (Math.random() * 2 - 1) * (0.15 + grab)
    }))
    // One knock per loop: a loose rod. The rate follows the revs.
    this.knock = loop(0.1, (d, n) => { for (let i = 0; i < n; i++) { const t = i / R; d[i] = (sin(2 * PI * 165 * t) + 0.7 * sin(2 * PI * 880 * t) * exp(-t * 60) + 0.5 * (Math.random() * 2 - 1) * exp(-t * 300)) * exp(-t * 42) * min(1, t * 2500) } })
    this.rim = loop(2.9, (d, n) => metal(d, n, [[1150, 0.988], [2480, 0.99], [3900, 0.988], [5600, 0.982]], (i) => (Math.random() * 2 - 1) * (0.55 + 0.45 * sin(2 * PI * 13 * i / R) * sin(2 * PI * 3.1 * i / R)) + (Math.random() < 0.0006 ? 6 : 0)))
    this.flap = loop(0.2, (d, n) => { let low = 0; for (let i = 0; i < n; i++) { const t = i / R; low += 0.07 * (Math.random() * 2 - 1 - low); d[i] = (low * 2.2 + 0.5 * sin(2 * PI * 62 * t)) * exp(-t * 26) * min(1, t * 900) } })
  }
  set(voice, level, rate) {
    const now = this.ctx.currentTime
    if (level || voice.on) voice.g.gain.setTargetAtTime(level, now, 0.05)
    voice.on = level > 0
    if (level) voice.s.playbackRate.setTargetAtTime(rate, now, 0.05)
  }
  // seize: 0..1, rpm 0 once it has stopped. rims, flat: loudness 0..1. v: speed in m/s.
  update({ seize = 0, rpm = 0, load = 0, rims = 0, flat = 0, v = 0, duck = 1 }) {
    const runs = rpm > 0 ? seize : 0
    this.set(this.grind, runs && (0.05 + 0.34 * runs ** 1.4) * (0.6 + 0.4 * load) * duck, 0.55 + rpm / 5200)
    this.set(this.knock, runs && (0.06 + 0.4 * runs) * (0.55 + 0.45 * load) * duck, max(0.35, rpm / 1200))
    if (!(this.held > this.ctx.currentTime)) this.set(this.rim, 0.34 * rims * duck, 0.62 + min(30, v) * 0.021)
    this.set(this.flap, 0.72 * min(1, flat) * duck, max(0.2, v / (2 * PI * 0.326) * 0.2))
  }
  // Bare steel drops onto the road: three short clangs.
  burst(now) {
    const g = this.rim.g.gain
    g.cancelScheduledValues(now)
    for (const [t, v] of [[0.05, 0.6], [0.16, 0.06], [0.2, 0.45], [0.33, 0.05], [0.37, 0.3], [0.55, 0.1]]) g.linearRampToValueAtTime(v, now + t)
    this.rim.on = true; this.held = now + 0.55
  }
  quiet() { this.update({}) }
  // The moment the engine locks.
  stop() {
    const { ctx } = this, now = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain()
    o.type = 'triangle'; o.frequency.setValueAtTime(210, now); o.frequency.exponentialRampToValueAtTime(38, now + 0.22)
    g.gain.setValueAtTime(0.5, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.45)
    return [o, g, now]
  }
}
