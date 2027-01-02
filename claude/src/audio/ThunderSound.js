// Thunder and heavy rain, made from noise. No recordings.
export class ThunderSound {
  constructor(ac, out) { this.ac = ac; this.out = out; this.claps = [] }
  noise(seconds, fill) {
    const { ac } = this, b = ac.createBuffer(1, ac.sampleRate * seconds, ac.sampleRate), d = b.getChannelData(0)
    fill(d, ac.sampleRate); return b
  }
  // A dry crack, then a roll that swells and breaks several times before it dies.
  clap() {
    return this.noise(6, (d, rate) => {
      const lumps = Array.from({ length: 9 }, (_, i) => [0.12 + i * 0.42 + Math.random() * 0.34, 0.16 + Math.random() * 0.3, 0.35 + Math.random() * 0.65])
      let deep = 0, mid = 0, top = 0
      for (let i = 0; i < d.length; i++) {
        const t = i / rate, n = Math.random() * 2 - 1
        deep += (n - deep) * 0.012; mid += (n - mid) * 0.07; top = n - mid
        let roll = 0.25 * Math.exp(-t * 0.7)
        for (const [at, w, p] of lumps) { const u = (t - at) / w; if (u > -3 && u < 4) roll += p * Math.exp(u < 0 ? -u * u * 5 : -u * 1.1) * Math.exp(-at * 0.42) }
        const crack = Math.exp(-t * 17) + 0.5 * Math.exp(-Math.abs(t - 0.09) * 42) + 0.35 * Math.exp(-Math.abs(t - 0.2) * 30)
        d[i] = Math.tanh((deep * 7.5 * roll + mid * (1.1 * roll + 1.6 * crack) + top * 0.75 * crack) * 1.25) * Math.min(1, t * 900) * Math.min(1, (6 - t) * 2)
      }
    })
  }
  // near 1 is right above the track, 0 far beyond the woods.
  strike(near) {
    const { ac } = this, src = ac.createBufferSource(), tone = ac.createBiquadFilter(), gain = ac.createGain()
    const i = Math.floor(Math.random() * 3)
    src.buffer = this.claps[i] ??= this.clap(); src.playbackRate.value = 0.86 + Math.random() * 0.26
    tone.type = 'lowpass'; tone.frequency.value = 380 + 9000 * near * near; gain.gain.value = 0.36 + 0.42 * near
    src.connect(tone).connect(gain).connect(this.out); src.start()
    this.playing = { src, gain }
    src.onended = () => { gain.disconnect(); if (this.playing?.src === src) this.playing = null }
  }
  rain(level) {
    const { ac } = this
    if (!this.shower) {
      if (!level) return
      const src = ac.createBufferSource(), tone = ac.createBiquadFilter(), gain = (this.shower = ac.createGain())
      src.buffer = this.noise(3, (d) => { let low = 0; for (let i = 0; i < d.length; i++) { const n = Math.random() * 2 - 1; low += (n - low) * 0.3; d[i] = low * 0.8 + (Math.random() < 0.0016 ? n * 0.9 : 0) } })
      src.loop = true; tone.type = 'bandpass'; tone.frequency.value = 2100; tone.Q.value = 0.35; gain.gain.value = 0
      src.connect(tone).connect(gain).connect(this.out); src.start()
    }
    this.shower.gain.setTargetAtTime(level, ac.currentTime, level ? 0.4 : 0.03)
  }
  hush() {
    this.rain(0)
    const p = this.playing; this.playing = null
    if (p) { p.gain.gain.setTargetAtTime(0, this.ac.currentTime, 0.03); p.src.stop(this.ac.currentTime + 0.2) }
  }
}
