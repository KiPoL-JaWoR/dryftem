// "Drukarka bokiem": the reporter's visit. Text, times and the recording stay in
// workshop.js; this file shows which place, which shot and who does what.
import { Saga } from './Saga.js'
import { brush, plate, soften, stack } from './Yard.js'
import { SETS, pane, desk } from './Sets.js'
import { loop } from './Figure.js'
import { Random, ease, clamp, mix, TAU } from './Motion.js'
const W = 1440, H = 810, INK = '#120d1c', { sin, cos, abs, floor, max, min, PI } = Math
// Second in which every shot begins; the lines themselves begin at 0, 6.5, 12.5…
const CUTS = [[0, 'arrive'], [2.9, 'fan'], [6.5, 'finder'], [9.5, 'memory'], [12.5, 'hello'], [15, 'reporter'], [17.5, 'worry'], [20.6, 'gate'], [23.5, 'angry'], [26.2, 'promise'], [28.5, 'plan'], [30.6, 'table'], [33.5, 'office'], [39.5, 'invoice'], [45.5, 'drift'], [51.5, 'board'], [54, 'print'], [56, 'photo'], [62, 'black'], [65.6, 'end']]
const HOLD = { table: { K: 'none', Z: 'bottle' } }

// What the lips do, read from the recording before it plays. The sound itself
// goes to the loudspeaker untouched.
export class Track {
  async load(audio, url) {
    if (this.busy) return; this.busy = true
    try {
      const sound = await audio.decodeAudioData(await (await fetch(url)).arrayBuffer()), d = sound.getChannelData(0), step = Math.round(sound.sampleRate / 100), n = floor(d.length / step)
      const a = 1 - Math.exp(-TAU * 750 / sound.sampleRate), b = 1 - Math.exp(-TAU * 3400 / sound.sampleRate), all = new Float32Array(n), ratio = new Float32Array(n), hiss = new Float32Array(n); let p = 0, q = 0
      for (let i = 0; i < n; i++) { let s = 0, l = 0, m = 0, h = 0; for (let j = i * step, e = j + step; j < e; j++) { const x = d[j]; p += (x - p) * a; q += (x - q) * b; s += x * x; l += p * p; m += (q - p) ** 2; h += (x - q) ** 2 } all[i] = Math.sqrt(s / step); ratio[i] = Math.sqrt(m / (l + 1e-7)); hiss[i] = Math.sqrt(h / (s + 1e-7)) }
      const top = new Float32Array(n); let v = 0.04; for (let i = 0; i < n; i++) top[i] = v = max(0.04, all[i], v * 0.996); v = 0.04; for (let i = n - 1; i >= 0; i--) { v = max(0.04, all[i], v * 0.996); top[i] = min(top[i], v) }
      this.data = { n, all, ratio, hiss, top }
    } catch { this.busy = false }
  }
  read(t) {
    const d = this.data; if (!d) return { open: 0.35 + 0.35 * sin(t * 17), wide: 0.3, round: 0, teeth: 0.3, loud: 0.5 }
    let loud = 0, r = 0, h = 0, w = 0; const at = Math.round(t * 100); for (let i = -7; i <= 5; i++) { const j = at + i; if (j < 0 || j >= d.n) continue; const k = i < 0 ? 8 + i : 6 - i; w += k; loud += k * d.all[j] / d.top[j]; r += k * d.ratio[j]; h += k * d.hiss[j] }
    if (!w) return { open: 0, wide: 0, round: 0, teeth: 0, loud: 0 }
    loud = clamp((loud / w - 0.06) * 1.5); r /= w; h = clamp((h / w - 0.45) * 3) * clamp(loud * 6)
    return { loud, open: loud * (1 - 0.7 * h), wide: loud ? clamp((r - 0.5) * 1.6) : 0, round: loud ? clamp((0.42 - r) * 3) : 0, teeth: clamp(h + 0.35 * loud) }
  }
}

export class Report extends Saga {
  constructor(images, yard) { super(images); this.yard = yard; this.stage = {}; this.shotAt = '' }
  // Every place is painted once, before the first picture
  prepare() { this.yard.back ??= this.yard.outside(); this.street ??= soften(this.yard.back, 2); for (const n of [1, 2, 8, 'hall']) this.spot(n) }
  spot(n) {
    if (this.stage[n]) return this.stage[n]
    const [c, g] = plate(2100, 900, n === 2 ? 1 : 0.7); if (n === 'hall') hall(g); else SETS[n](g, this.logo)
    return (this.stage[n] = { sharp: c, soft: soften(c, 2) })
  }
  release() { for (const s of Object.values(this.stage)) s.sharp.width = s.sharp.height = s.soft.width = s.soft.height = 1; this.stage = {}; if (this.street) this.street.width = this.street.height = 1; this.street = null; this.shotAt = ''; super.release() }
  refresh() {}
  // In this office the neon fades as a whole
  alive(g, n, t) { if (n !== 2) return super.alive(g, n, t); brush(g).glow(1010, 130, 480, 200, '#2affd066', 0.5 + 0.5 * sin(t * 2.2)); this.sparks2(g, t, 1160, 500, '#a8f4ff') }

  // ---- the camera ----
  yardAt(g, cx, cy, z, soft) { const w = W / z, h = H / z, b = soft ? this.street : (this.yard.back ??= this.yard.outside()), k = b.width / W; g.drawImage(b, clamp(cx - w / 2, 0, W - w) * k, clamp(cy - h / 2, 0, H - h) * k, w * k, h * k, 0, 0, W, H) }
  setAt(g, n, cx, cy, z, soft, t) { const s = this.spot(n), k = 0.9 * z; g.save(); g.scale(k, k); g.translate(-(cx - 720 / k), -(cy - 405 / k)); g.drawImage(soft ? s.soft : s.sharp, 0, 0, 2100, 900); if (typeof n === 'number' && t !== undefined) this.alive(g, n, t); g.restore() }
  bust(g, id, t, s, x, y, size, dir, more) { return this.person(g, id, t, s, x, y + 170 * size * this.who(id).who.tall, size, dir, more) }
  lamps(g, t) { const f = this.beacon(t), { glow } = brush(g); glow(1500, 240, 900, 620, f.color, 0.3 * f.k); return { ...f, k: f.k * 0.7 } }

  frame(g, t, s) {
    let i = CUTS.length - 1; while (i > 0 && CUTS[i][0] > t) i--
    const [from, name] = CUTS[i], u = t - from, len = (CUTS[i + 1]?.[0] ?? 70) - from
    s.who = s.k === 'C' ? '' : s.k; s.holds = HOLD[name] || { S: 'none', M: 'none', A: name === 'invoice' ? 'notes' : 'none', Z: 'none' }; s.calm = true; s.flash = { color: '#fff', k: 0, side: 1 }; s.turn = i; s.visit = false; s.now = t; s.entered = -9
    if (this.shotAt !== name) { this.shotAt = name; this.enter(name) }
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); this[name](g, t, s, u, len); g.restore()
    if (u < 0.15 && i) { g.fillStyle = `rgba(6,3,16,${0.6 * (1 - u / 0.15)})`; g.fillRect(0, 0, W, H) }
    this.signs(g, t, s, u, name)
  }
  // The mood with which everybody enters a shot
  enter(name) {
    const f = (ids, mood, len = 5) => { for (const id of ids) this.who(id).feel(mood, len) }, p = (ids, act, len) => { for (const id of ids) { const a = this.who(id); a.t ??= 0; a.play(act, len) } }
    const say = { arrive: () => f('SZA', 'surprise'), fan: () => f('S', 'joy', 9), finder: () => { f('S', 'shame'); f('ZA', 'laugh'); p('ZA', 'laugh', 2.8) }, memory: () => f('S', 'awkward', 9), hello: () => { f('K', 'joy', 9); f('Z', 'smirk') }, worry: () => { f('Z', 'doubt', 9); f('K', 'surprise') }, angry: () => f('K', 'anger', 9), promise: () => { f('K', 'anger', 9); f('ZSA', 'joy') }, plan: () => f('K', 'smirk', 9), table: () => { f('K', 'joy', 9); f('W', 'awkward', 9); f('N', 'suspicion', 9); f('ZSMAU', 'joy', 9) }, office: () => { f('M', 'awkward', 7); f('A', 'smirk'); f('K', 'doubt') }, invoice: () => { f('A', 'laugh', 9); f('M', 'shame', 9) }, drift: () => { f('MAK', 'surprise', 3) }, board: () => { f('MA', 'laugh', 4); p('MA', 'cheer', 2.5) }, print: () => f('K', 'surprise'), photo: () => f('K', 'joy', 9), black: () => f('K', 'smirk', 9), end: () => { f('MAZS', 'laugh', 5); p('MA', 'laugh', 4) } }
    say[name]?.()
  }

  // ---- in the yard ----
  crew(g, t, s, more = {}) { for (const [id, x, y, d] of [['S', 690, 640, -1], ['A', 1090, 652, -1], ['Z', 890, 706, -1]]) this.person(g, id, t, s, x, y, 1.72, d, more) }
  arrive(g, t, s, u) {
    const z = 1.12 + 0.05 * ease(u / 3); s.flash = this.lamps(g, t); g.save(); g.translate(720, 450); g.scale(z, z); g.translate(-720, -450); g.drawImage(this.yard.back ??= this.yard.outside(), 0, 0, W, H); this.lamps(g, t); this.fire(g, t, 1290, 640, 0.8); this.crew(g, t, s)
    const v = ease(u / 1.9); this.person(g, 'K', t, s, mix(-60, 430, v), 716, 1.8, 1, { walk: v < 1 ? min(1, (1 - v) * 7) : 0 }); g.restore()
    this.lens(g, t, mix(-420, -130, v), 1); this.grade(g, 0.55)
  }
  fan(g, t, s, u) { this.yardAt(g, 620, 380, 1.9, true); s.flash = this.lamps(g, t); const z = 1 + 0.04 * ease(u / 3.6); g.translate(720, 400); g.scale(z, z); g.translate(-720, -400); this.bust(g, 'S', t, s, 850, 400, 6.4, -1); this.back2(g, 'K', 190, 950, 6.2, 1); this.grade(g, 0.6) }
  // Through the viewfinder
  finder(g, t, s, u) {
    const z = 1.5 + 0.35 * ease((u - 0.4) / 0.9), x = 700 + sin(t * 1.3) * 5, y = 420 + sin(t * 1.7) * 4, { box, word, line, disc } = brush(g)
    s.flash = this.lamps(g, t); g.save(); g.translate(720, 405); g.scale(z, z); g.translate(-x, -y); g.drawImage(this.yard.back ??= this.yard.outside(), 0, 0, W, H); this.person(g, 'A', t, s, 960, 652, 1.72, -1); this.person(g, 'Z', t, s, 480, 660, 1.72, 1); this.person(g, 'S', t, s, 700, 690, 1.86, -1); g.restore()
    box(0, 0, W, H, 'rgba(20,60,70,.12)'); for (let q = 0; q < H; q += 6) box(0, q, W, 1.4, 'rgba(4,8,20,.16)')
    for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) line([[720 + a * 560, 405 + b * 210], [720 + a * 560, 405 + b * 280], [720 + a * 560, 405 + b * 280, 1], [720 + a * 470, 405 + b * 280]], '#eef6ff', 5); line([[690, 405], [750, 405]], '#eef6ffaa', 3); line([[720, 375], [720, 435]], '#eef6ffaa', 3)
    if (sin(t * 6) > -0.3) disc(190, 150, 10, '#ff3b4e', 0); word('REC  00:0' + floor(t), 292, 160, 27, '#fff'); this.grade(g, 0.7)
  }
  // "You only put the windows in for him": the day itself, as Skrzatu sees it
  memory(g, t, s, u) {
    const z = 1.02 + 0.03 * u / 3; this.setAt(g, 1, 1010, 480, z, false, t); const { rect, glow, disc } = brush(g), step = clamp(u / 2.6), x = mix(1010, 800, ease(step)), w = step < 1 ? 0.8 : 0
    this.person(g, 'K', t, { ...s, holds: { K: 'none' } }, 330, 800, 2.3, 1); this.person(g, 'S', t, s, x, 812, 2.35, -1, { walk: w }); g.save(); g.translate(x - 190, 404 + abs(sin(t * 8.2)) * 5 * w); g.rotate(-0.05 + 0.02 * sin(t * 4)); pane(g, 0, 0, 230, 280); g.restore()
    for (const [a, b] of [[x - 186, 560], [x + 34, 574]]) rect(a, b, 26, 32, '#f0b48c', 1.8, 9)
    glow(720, 360, 900, 600, '#ffe2a03c'); this.frameOf(g, '#fff4d8')
  }
  // A soft white edge: it was, or it will be
  frameOf(g, c) { const q = g.createRadialGradient(720, 405, 390, 720, 405, 830); q.addColorStop(0, c + '00'); q.addColorStop(0.55, c + '55'); q.addColorStop(1, c); g.fillStyle = q; g.fillRect(0, 0, W, H) }
  hello(g, t, s, u) { this.yardAt(g, 560, 400, 1.7, true); s.flash = this.lamps(g, t); const z = 1 + 0.03 * u; g.translate(720, 400); g.scale(z, z); g.translate(-720, -400); this.person(g, 'S', t, s, 1240, 830, 2.7, -1); this.person(g, 'Z', t, s, 1000, 880, 3.1, -1); this.bust(g, 'K', t, s, 430, 340, 4.3, 1); this.grade(g, 0.6) }
  reporter(g, t, s, u) { this.yardAt(g, 420, 360, 2.2, true); s.flash = this.lamps(g, t); const z = 1 + 0.045 * ease(u / 2.5); g.translate(640, 400); g.scale(z, z); g.translate(-640, -400); this.bust(g, 'K', t, s, 640, 400, 6.9, 1); this.grade(g, 0.62) }
  worry(g, t, s, u) { this.yardAt(g, 900, 380, 1.9, true); s.flash = this.lamps(g, t); const z = 1 + 0.05 * ease(u / 3); g.translate(800, 400); g.scale(z, z); g.translate(-800, -400); this.bust(g, 'Z', t, s, 890, 390, 5.6, -1); this.back2(g, 'K', 230, 950, 6.4, 1); this.grade(g, 0.66) }
  // The gate of the track, a chain and a padlock that falls shut
  gate(g, t, s, u) {
    const { line, rect, fade, disc, glow, shape } = brush(g), z = 1.12 + 0.05 * ease(u / 3); this.setAt(g, 8, 1010, 440, z, true, t); g.fillStyle = 'rgba(14,10,40,.34)'; g.fillRect(0, 0, W, H)
    for (const d of [-1, 1]) { const x = d < 0 ? 40 : 730; rect(x, 150, 670, 24, '#8d97a8', 2.6, 6); rect(x, 690, 670, 24, '#6d7789', 2.6, 6); for (let i = 0; i < 9; i++) rect(x + 6 + i * 79, 120, 18, 640, fade(x + i * 79, 0, x + 24 + i * 79, 0, '#4a5366', '#b8c1cf', '#525c70'), 2.2, 6) }
    const fall = ease((u - 0.35) / 0.35), sway = sin(t * 5) * 5 * Math.exp(-max(0, u - 0.7) * 1.6)
    for (let i = 0; i < 15; i++) { const a = i / 14, x = 470 + a * 500, y = 380 + sin(a * PI) * 90 * fall + (i % 2) * 4; g.save(); g.translate(x, y); g.rotate((a - 0.5) * -1.1 * fall + (i % 2) * 1.2); g.lineWidth = 15; g.strokeStyle = INK; g.beginPath(); g.ellipse(0, 0, 24, 13, 0, 0, TAU); g.stroke(); g.lineWidth = 9; g.strokeStyle = i % 2 ? '#aeb8c7' : '#dbe2ec'; g.stroke(); g.restore() }
    g.save(); g.translate(720, 478 * fall + 120 * (1 - fall)); g.rotate(sway * 0.02); const shut = ease((u - 0.95) / 0.12), lift = 34 * (1 - shut); g.lineWidth = 32; g.strokeStyle = INK; g.beginPath(); g.arc(0, 6 - lift, 52, PI, 0); g.lineTo(52, 50); g.moveTo(-52, 6 - lift); g.lineTo(-52, 60 - lift); g.stroke(); g.lineWidth = 23; g.strokeStyle = '#c4ccd8'; g.stroke()
    rect(-92, 40, 184, 150, fade(-92, 40, 92, 190, '#ffd25a', '#c8842a', '#8a5520'), 4, 18); disc(0, 104, 17, INK, 0); shape([[-8, 106], [8, 106], [13, 152, 1], [-13, 152, 1]], INK, 0); g.globalAlpha = 0.45; rect(-78, 54, 26, 120, '#fff4c8', 0, 10); g.globalAlpha = 1; g.restore()
    const hit = (u - 1) / 0.45; if (hit > 0 && hit < 1) { glow(720, 560, 420 * hit + 60, 300 * hit + 40, '#ffe9a8', 1 - hit); this.burst(g, 720, 570, hit, '#ffe08a', 14, 330) } this.grade(g, 0.7)
  }
  angry(g, t, s, u) {
    const z = 1 + 0.42 * ease(u / 0.32) + 0.02 * u, j = u < 0.6 ? (0.6 - u) * 16 : 0, { line, word } = brush(g); this.yardAt(g, 420, 340, 2.3, true); g.fillStyle = 'rgba(160,20,30,.28)'; g.fillRect(0, 0, W, H)
    g.globalAlpha = 0.5 * (1 - ease((u - 1.2) / 0.8)); for (let i = 0; i < 34; i++) { const a = i * TAU / 34 + floor(t * 12) * 0.05, r = 430 + (i * 53) % 130; line([[690 + cos(a) * r, 380 + sin(a) * r * 0.72], [690 + cos(a) * 1100, 380 + sin(a) * 900]], '#ffe9c4', 5 + (i % 3) * 4) } g.globalAlpha = 1
    g.save(); g.translate(660 + sin(t * 90) * j, 400 + cos(t * 77) * j); g.scale(z, z); g.translate(-660, -400); this.bust(g, 'K', t, s, 640, 420, 5.9, 1); g.restore()
    if (u < 1.5) { const e = 1 + 0.6 * (1 - ease(u / 0.18)); g.save(); g.translate(1130, 250); g.rotate(0.12); g.scale(e, e); g.lineWidth = 22; g.lineJoin = 'round'; g.strokeStyle = INK; g.font = 'italic 900 170px Arial'; g.textAlign = 'center'; g.strokeText('?!', 0, 50); word('?!', 0, 50, 170, '#ffca55'); g.restore() } this.grade(g, 0.66)
  }
  promise(g, t, s, u) { this.yardAt(g, 600, 420, 1.5, true); s.flash = this.lamps(g, t); const z = 1 + 0.03 * u; g.translate(720, 420); g.scale(z, z); g.translate(-720, -420); this.person(g, 'A', t, s, 1290, 830, 2.6, -1); this.person(g, 'S', t, s, 850, 800, 2.4, -1); this.person(g, 'Z', t, s, 1070, 890, 3, -1); this.bust(g, 'K', t, s, 400, 350, 4.3, 1); this.grade(g, 0.6) }
  plan(g, t, s, u) { this.yardAt(g, 420, 360, 2.1, true); s.flash = this.lamps(g, t); this.bust(g, 'K', t, s, 600, 400, 6.6 + 0.1 * u, 1); const e = ease((u - 1.5) / 0.6); if (e) { g.globalAlpha = e; g.fillStyle = '#f4e9ff'; g.fillRect(0, 0, W, H); g.globalAlpha = 1 } this.grade(g, 0.6) }
  // Everybody at one table. So far only in his head.
  table(g, t, s, u) {
    const { rect, fade, disc, line, glow, box } = brush(g), z = 1.03 + 0.05 * ease(u / 2.9); this.setAt(g, 'hall', 1050, 470, z, false)
    for (let i = 0; i < 26; i++) { const a = t * 0.5 + i * 2.4; g.globalAlpha = 0.35; disc(720 + cos(a) * (180 + i * 24), 210 + sin(a * 0.8 + i) * 190, 9 + (i % 4) * 4, ['#ffd27a', '#ff9ac0', '#8fe8ff'][i % 3], 0) } g.globalAlpha = 1
    const seat = [['A', 120, 1], ['S', 275, 1], ['U', 430, 1], ['K', 600, 1], ['W', 765, -1], ['Z', 930, -1], ['M', 1085, -1]]; for (const [id, x, d] of seat) this.person(g, id, t, s, x, 790, 2.05, d, { hold: id === 'W' ? 'papers' : id === 'K' ? 'none' : 'bottle' })
    rect(40, 566, 1360, 270, fade(0, 566, 0, 810, '#ffffff', '#c6cce0'), 3, 6); for (let i = 0; i < 18; i++) line([[60 + i * 78, 600], [54 + i * 78, 700], [64 + i * 78, 820]], 'rgba(110,116,160,.3)', 4); rect(26, 552, 1388, 26, '#ffffff', 2.6, 8)
    for (let i = 0; i < 7; i++) { const x = 110 + i * 170; g.fillStyle = INK; g.beginPath(); g.ellipse(x, 556, 62, 11, 0, 0, TAU); g.fill(); g.fillStyle = '#f6f8fc'; g.beginPath(); g.ellipse(x, 554, 58, 9, 0, 0, TAU); g.fill(); for (let j = 0; j < 4; j++) disc(x - 24 + j * 15, 547 - (j % 2) * 4, 9, ['#e7c489', '#d9b06c'][j % 2], 1.4); rect(x + 70, 520, 15, 32, 'rgba(210,235,255,.8)', 1.6, 3) }
    glow(720, 330, 900, 520, '#fff0c81c'); this.frameOf(g, '#f4e9ff'); const w = clamp((u - 0.2) / 1.3), x = mix(1640, 1325, ease(w)); this.person(g, 'N', t, s, x, 872, 2.45, -1, { walk: w < 1 ? min(1, (1 - w) * 6) : 0 })
    if (u < 0.35) { g.globalAlpha = 1 - ease(u / 0.35); box(0, 0, W, H, '#f4e9ff'); g.globalAlpha = 1 }
  }

  // ---- in Zuzmat's office. The mail button of the page lies on the screen. ----
  room2(g, t, z = 1, cx = 1010) { this.setAt(g, 2, cx, 450, 1.02 * z, false, t); g.fillStyle = 'rgba(8,14,34,.2)'; g.fillRect(0, 0, W, H) }
  mail(g, t, error) { const { word, glow } = brush(g); this.screen(g, 505, 262, 330, 208, () => { word('POCZTA  /  MACIEK', 670, 304, 23, '#80ffea'); word('1 NOWA WIADOMOŚĆ', 670, 334, 16, '#fff'); if (error) word('BŁĄD  200', 670, 412, 42, sin(t * 9) > -0.5 ? '#ffca55' : '#a8742a') }); glow(670, 370, 420, 280, '#5fe8ff2c', 0.8 + 0.2 * sin(t * 2)) }
  office(g, t, s, u) {
    this.room2(g, t); this.person(g, 'A', t, s, 1290, 790, 2.05, -1); this.person(g, 'M', t, s, 1110, 760, 2.1, -1); desk(g, 330, 560, 830, 'ZUZMAT', 1); this.mail(g, t); this.printer(g, 960, 540, 1, { feed: clamp((u - 3.4) / 2), shake: u > 3 ? 1 : 0, t })
    const v = ease((u - 0.2) / 1.8); this.person(g, 'K', t, s, mix(-150, 205, v), 806, 2.35, 1, { walk: v < 1 && u > 0.2 ? min(1, (1 - v) * 7) : 0 }); this.grade(g, 0.55)
  }
  invoice(g, t, s, u) {
    this.setAt(g, 2, 1010, 430, 1.16, true, t); this.person(g, 'M', t, s, 912, 850, 2.5, 1); desk(g, 230, 590, 760, '', 1); this.mail(g, t); this.printer(g, 380, 570, 0.9, { feed: 1, t })
    const p = this.bust(g, 'A', t, s, 1130, 330, 4.2, -1), e = ease((u - 0.3) / 0.5), { word, rect, line } = brush(g); if (e) { g.save(); g.translate(mix(1000, 250, e), mix(700, 640, e)); g.rotate(-0.09 + 0.02 * sin(t * 2)); g.scale(0.5 + 0.5 * e, 0.5 + 0.5 * e); rect(-170, -130, 340, 230, '#fff6df', 3); word('FAKTURA', 0, -78, 44, '#991c24'); word('WYMIANA SKRZYNI', 0, -36, 25, INK); word('AUTOMAT', 0, -4, 25, INK); for (let i = 0; i < 3; i++) line([[-130, 26 + i * 20], [i === 2 ? 20 : 130, 26 + i * 20]], '#b7a678', 4); g.restore() } this.grade(g, 0.58); return p
  }
  // The printer is off its desk: path of the drift, in canvas points
  path(u) { const a = -0.5 + u * 1.55; return [720 + cos(a) * 430 * min(1, 0.55 + u * 0.16), 690 + sin(a) * 50, -sin(a), cos(a)] }
  drift(g, t, s, u, len) {
    const { disc, line, rect, word, glow } = brush(g), go = max(0, u - 0.4); this.room2(g, t, 1.03 + 0.02 * sin(t * 0.6), 1010 + sin(t * 0.8) * 26); this.mail(g, t, true); g.save(); g.translate(330, 506); g.scale(1, 0.56); desk(g, 0, 0, 760, '', 1); g.restore()
    if (u > 0.8 && !this.wild) { this.wild = 1; for (const id of 'MAK') this.who(id).play('cheer', 4.4) } if (u < 0.5) this.wild = 0
    this.person(g, 'K', t, s, 190, 690, 1.95, 1); this.person(g, 'M', t, s, 1110, 664, 1.85, -1); this.person(g, 'A', t, s, 1290, 690, 1.95, -1)
    for (const d of [-26, 26]) { const p = []; for (let q = max(0, go - 3.4); q < go; q += 0.07) { const [x, y] = this.path(q); p.push([x + d, y + d * 0.24]) } if (p.length > 2) line(p, 'rgba(5,5,14,.72)', 11) }
    for (let i = 26; i > 0; i--) { const q = go - i * 0.06; if (q < 0) continue; const [x, y] = this.path(q), a = i / 26; const q2 = 40 + 90 * a; glow(x + sin(i * 2.1) * 26 * a, y - 14 - 90 * a, q2, q2 * 0.8, '#cfdcec', 0.34 * (1 - a) + 0.04) } g.globalAlpha = 1
    const [x, y, dx, dy] = this.path(go), k = 0.92 + (y - 640) / 420; glow(x, y - 40, 180, 90, '#ff6a3c55'); g.save(); g.translate(x, y); g.rotate(clamp(dx * 0.22 + 0.05 * sin(t * 30), -0.3, 0.3)); g.scale((dy < 0 ? -1 : 1) * (0.72 + 0.28 * abs(dx)), 1); this.printer(g, 0, 0, k * 1.15, { feed: 0.55, shake: 1, red: 1, wheels: t * 24, t, way: dy < 0 ? -1 : 1 }); g.restore()
    for (let i = 0; i < 9; i++) { const v = go - 0.5 - i * 0.55; if (v < 0 || v > 2.4) continue; const [a, b] = this.path(max(0, v * 0 + 0.5 + i * 0.55)); g.save(); g.translate(a + sin(v * 3 + i) * 60, b - 90 - 260 * sin(min(1, v / 1.9) * PI * 0.72)); g.rotate(sin(v * 4 + i) * 0.8); g.scale(1, 0.5 + 0.5 * abs(cos(v * 4 + i))); rect(-30, -40, 60, 80, '#fffdf4', 1.8); word('A4', 0, 10, 26, '#8b93a6'); g.restore() }
    const e = ease((u - 3.7) / 0.35); if (e) { const o = 1 + 0.7 * (1 - e); g.save(); g.globalAlpha = e; g.translate(720, 300); g.rotate(-0.06); g.scale(o, o); g.lineWidth = 26; g.lineJoin = 'round'; g.strokeStyle = INK; g.font = 'italic 900 128px Arial'; g.textAlign = 'center'; g.strokeText('200 PKT', 0, 40); word('200 PKT', 0, 40, 128, '#ffca55'); g.restore(); this.confetti(g, t, u - 3.7) } this.grade(g, 0.55)
  }
  board(g, t, s, u) {
    const { rect, fade, word, disc, glow } = brush(g); this.setAt(g, 2, 1010, 400, 1.2, true, t); this.person(g, 'M', t, s, 160, 850, 2.4, 1); this.person(g, 'A', t, s, 1290, 850, 2.4, -1); const e = ease(u / 0.3), y = -420 * (1 - e) + 8 * sin(u * 16) * Math.exp(-u * 5); g.save(); g.translate(0, y)
    for (const x of [420, 1010]) rect(x, -40, 10, 190, '#8d97a8', 1.6); rect(300, 130, 840, 430, fade(0, 130, 0, 560, '#1c2840', '#0a1020'), 4, 22); for (let i = 0; i < 40; i++) { const [a, b] = i < 14 ? [330 + i * 60, 146] : i < 28 ? [330 + (i - 14) * 60, 544] : i < 34 ? [316, 190 + (i - 28) * 62] : [1124, 190 + (i - 34) * 62]; disc(a, b, 6, (i + floor(t * 8)) % 3 ? '#7a5a24' : '#ffe08a', 0) }
    word('DRUKARKA', 720, 232, 62, '#fff'); word('200 / 200', 720, 330, 92, '#ffca55'); [['LINIA', 100], ['KĄT', 50], ['STYL', 50]].forEach(([n, v], i) => { const q = ease((u - 0.35 - i * 0.28) / 0.3), x = 470 + i * 250; g.globalAlpha = q; rect(x - 108, 372, 216, 140, '#10233c', 2.4, 12); word(n, x, 414, 30, '#80ffea'); word(String(Math.round(v * q)), x, 490, 66, '#fff'); g.globalAlpha = 1 }); g.restore(); glow(720, 320, 640, 380, '#ffd27a30')
    this.confetti(g, t, u + 0.4); this.grade(g, 0.62)
  }
  print(g, t, s, u, len) { const z = 1 + 0.12 * ease(u / len); this.setAt(g, 2, 1240, 520, 1.6, true, t); g.save(); g.translate(720, 460); g.scale(z, z); g.translate(-720, -460); desk(g, -60, 700, 1560, '', 1); this.printer(g, 720, 684, 4, { feed: 0, shake: 1.4, red: 1, t, photo: ease(u / len) * 0.62 }); g.restore(); this.grade(g, 0.6) }
  picture(g, x, y, k, a) {
    const { word, box } = brush(g), i = this.shown; g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k); g.shadowColor = '#0009'; g.shadowBlur = 26; g.shadowOffsetY = 14; box(-473, -299, 946, 598, '#fdf7e5'); g.shadowColor = 'transparent'; if (i?.width) g.drawImage(i, -451, -278, 902, 512); word('ASPAL    /    ZDJĘCIE Z MATERIAŁU ZERO.PL', 0, 275, 24, INK); g.restore()
  }
  photo(g, t, s, u) { const e = ease(u / 0.9); this.setAt(g, 2, 900, 430, 1.2, true, t); this.picture(g, mix(720, 960, e), mix(700, 400, e), mix(0.3, 0.9, e), mix(0.3, 0.025, e)); this.bust(g, 'K', t, s, 235, 360, 4.5, 1); this.grade(g, 0.5) }
  black(g, t, s, u) { this.setAt(g, 2, 760, 420, 1.5, true, t); const z = 1 + 0.03 * u; this.printer(g, 1160, 800, 2.3, { feed: 0.2, shake: 0.5, red: 1, t, smoke: 1 }); g.translate(560, 400); g.scale(z, z); g.translate(-560, -400); this.bust(g, 'K', t, s, 500, 390, 6.2, 1); this.grade(g, 0.6) }
  end(g, t, s, u) {
    this.room2(g, t, 1 + 0.02 * u); this.picture(g, 720, 290, 0.68, -0.02); this.person(g, 'M', t, s, 1110, 800, 2.2, -1); this.person(g, 'A', t, s, 1300, 806, 2.2, -1); this.person(g, 'K', t, s, 235, 806, 2.3, 1); this.printer(g, 700, 694, 1.25, { feed: 0.3, shake: 0.5, red: 1, t, smoke: 1 }); this.grade(g, 0.55)
    const o = ease((u - 3.7) / 0.7); if (o) { g.fillStyle = INK; g.beginPath(); g.rect(0, 0, W, H); g.arc(700, 640, max(0, 1100 * (1 - o)) + 130, 0, TAU, true); g.fill() }
  }

  // ---- things ----
  printer(g, x, y, s, { feed = 0, shake = 0, red = 0, wheels, t = 0, photo = 0, smoke = 0, way = 1 }) {
    const { rect, fade, disc, box, word, glow, shape } = brush(g); g.save(); g.translate(x + sin(t * 71) * shake * 1.2 * s, y - abs(sin(t * 53)) * shake * 1.4 * s); g.scale(s, s)
    if (smoke) for (let i = 0; i < 12; i++) { const h = (t * 46 + i * 21) % 250; const q = 24 + h * 0.34; glow(30 + sin(h * 0.03 + t) * h * 0.18, -80 - h, q, q, '#cbd7e9', 0.4 * (1 - h / 250)) } g.globalAlpha = 1
    if (feed) { g.save(); g.beginPath(); g.rect(-70, -260, 140, 190); g.clip(); g.translate(0, -66 - feed * 108); g.rotate(-0.03); rect(-52, 0, 104, 160, '#fff9de', 1.6); g.scale(way, 1); word('FAKTURA', 0, 32, 19, '#991c24'); word('AUTOMAT', 0, 56, 14, INK); for (let i = 0; i < 3; i++) box(-36, 68 + i * 11, i % 2 ? 50 : 72, 3, '#c9bd94'); g.restore() }
    if (wheels !== undefined) for (const v of [-62, 62]) { g.save(); g.translate(v, -3); g.rotate(wheels); disc(0, 0, 17, '#17151d', 1.6); disc(0, 0, 9, '#c4ccd8', 1); for (let i = 0; i < 5; i++) { g.rotate(TAU / 5); box(-1.2, 0, 2.4, 9, '#3a4152') } g.restore() } else for (const v of [-66, 52]) rect(v, -4, 16, 8, '#1a1d28', 1)
    const b = wheels !== undefined ? -14 : -2; shape([[-88, b, 1], [-94, b - 40], [-84, b - 62], [-70, b - 74], [70, b - 74], [84, b - 62], [94, b - 40], [88, b, 1]], fade(0, b - 74, 0, b, '#eef3fa', '#aab6c8', '#68748a'), 2.2); shape([[-64, b - 74], [64, b - 74], [52, b - 62], [-52, b - 62]], '#252b3a', 1.4); rect(-74, b - 36, 148, 26, fade(0, b - 36, 0, b - 10, '#0f131e', '#2c3446'), 1.8, 5)
    rect(38, b - 56, 38, 14, '#12202c', 1.2, 3); disc(48, b - 49, 3.6, red ? (sin(t * 12) > 0 ? '#ff4a52' : '#7a1f2a') : '#7dffc8', 0.6); disc(60, b - 49, 3, '#ffcf5a', 0.6); if (red) glow(48, b - 49, 46, 34, '#ff4400aa', 0.6 + 0.4 * sin(t * 12)); g.globalAlpha = 0.5; box(-72, b - 66, 70, 4, '#fff'); g.globalAlpha = 1
    g.save(); g.scale(way, 1); word('ZUZMAT', -30 * way, b - 44, 13, '#3a465c'); g.restore()
    if (photo) { g.save(); g.beginPath(); g.rect(-90, b - 20, 180, 200); g.clip(); g.translate(0, b - 20); const h = 92 * photo; g.fillStyle = '#fdf7e5'; g.fillRect(-64, 0, 128, h); if (this.shown?.width) { g.beginPath(); g.rect(-60, 0, 120, h - 3); g.clip(); g.drawImage(this.shown, -60, h - 72, 120, 68) } g.restore() }
    g.restore()
  }
  // The camera of the crew, dark, right in front of us
  lens(g, t, x, dir) {
    const { rect, fade, disc, line, shape } = brush(g), y = sin(t * 1.4) * 3; g.save(); g.translate(x + 170, 560 + y); g.scale(dir * 1.5, 1.5); shape([[-150, 200], [-140, 60], [-86, 20], [-20, 26], [20, 90], [30, 200]], '#0e0b1a', 3); shape([[-110, 20], [-118, -44], [-84, -84], [-38, -76], [-22, -32], [-34, 18]], '#130f20', 3); shape([[-108, -40], [-150, -10], [-160, 54], [-128, 30]], '#130f20', 2)
    rect(-40, -96, 150, 84, fade(0, -96, 0, -12, '#2c3348', '#0d101b'), 3, 8); rect(108, -80, 46, 54, '#171b29', 2.6, 6); rect(-10, -122, 92, 14, '#1c2130', 2.2, 5); line([[0, -96], [0, -112]], INK, 6); line([[72, -96], [72, -112]], INK, 6); disc(-26, -84, 5, sin(t * 7) > 0 ? '#ff3b4e' : '#5a1a24', 1); g.restore()
  }
  signs(g, t, s, u, name) {
    const { rect, box, word, disc } = brush(g), inn = s.n >= 6, tab = (x, y, w, h) => { g.fillStyle = 'rgba(7,6,22,.86)'; g.fill(loop([[x, y, 1], [x + w, y, 1], [x + w - 14, y + h, 1], [x, y + h, 1]])) }
    if (name === 'memory') return
    tab(36, 28, 424, 52); box(36, 28, 8, 52, '#ffca55'); word(inn ? 'ZUZMAT   /   BIURO MAĆKA' : 'U ZIOMKA   /   TOMASZOWO', 244, 62, 23, '#fff'); g.save(); g.translate(W, 0); g.scale(-1, 1); tab(33, 28, 236, 52); g.restore(); disc(1206, 54, 9, sin(t * 7) > 0 ? '#ff5362' : '#9b2939', 0); word('SATYRA   18+', 1306, 62, 22, '#fff')
    const note = (text, x, y, w, c, a = 1) => { const e = ease(u / 0.2); g.save(); g.translate(x, y); g.rotate(-0.03); g.scale(0.7 + 0.3 * e, 0.7 + 0.3 * e); rect(-w / 2, -30, w, 54, c, 3, 4); word(text, 0, 10, 31, INK); g.restore() }
    if (name === 'arrive' && u > 0.4) note('TO ON!', 720, 196, 210, '#fff7e2'); if (name === 'worry') note('CZAS UCIEKA…', 900, 730, 310, '#fff7e2')
    if (s.k === 'C') { g.save(); if (name === 'drift') g.translate(0, 26); g.fillStyle = 'rgba(7,6,22,.88)'; g.fill(loop([[452, 716, 1], [1000, 716, 1], [980, 776, 1], [432, 776, 1]])); const l = s.voice?.loud || 0; for (let i = 0; i < 5; i++) { const h = 6 + 30 * l * (0.5 + 0.5 * abs(sin(t * 13 + i * 1.7))); box(480 + i * 11, 746 - h / 2, 6, h, '#ffca55') } word('GŁOS ZZA KAMERY', 740, 757, 29, '#80ffea'); g.restore() }
    if (t > 62.6) { g.fillStyle = INK; g.fill(loop([[480, 716, 1], [1130, 716, 1], [1110, 780, 1], [460, 780, 1]])); word('BRAK CZARNEGO TUSZU', 795, 760, 38, '#ffb840') }
  }
}

// A wedding hall from the nineties, ready for a conference
function hall(g) {
  const { box, rect, fade, glow, line, shape, disc, dark, word } = brush(g), r = new Random(12)
  box(0, 0, 2100, 640, fade(0, 0, 0, 640, '#5a2f5c', '#a85a6a', '#e0a070')); for (let x = 0; x < 2100; x += 84) shape([[x, 0, 1], [x + 84, 0, 1], [x + 76, 330], [x + 84, 620, 1], [x, 620, 1], [x + 8, 330]], fade(x, 0, x + 84, 0, '#7a2f4a', '#c9566a', '#8a344e'), 1); for (let x = -60; x < 2100; x += 300) { shape([[x, 0, 1], [x + 300, 0, 1], [x + 270, 90], [x + 150, 150], [x + 30, 90]], fade(0, 0, 0, 150, '#ffd98a', '#c98a3a'), 2.4); disc(x, 26, 20, '#ffe9b0', 1.6) }
  for (const x of [380, 1700]) { rect(x - 120, 190, 240, 300, '#d9b060', 3, 120); rect(x - 104, 206, 208, 268, fade(0, 206, 0, 474, '#1f2a5c', '#e08a6a'), 1.6, 104); for (let i = 0; i < 6; i++) shape([[x - 90 + i * 34, 474], [x - 76 + i * 34, 400 - (i % 3) * 18], [x - 60 + i * 34, 474]], '#1a2a3c', 0) }
  line([[1050, 0], [1050, 90]], '#d9e0ea', 5); disc(1050, 150, 64, fade(990, 90, 1110, 210, '#f4f7ff', '#8a96b8', '#4a5478'), 3); g.save(); g.beginPath(); g.arc(1050, 150, 63, 0, TAU); g.clip(); for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) if (r.next() < 0.7) box(988 + i * 11, 88 + j * 11, 9, 9, ['#fff', '#ffd27a', '#8fe8ff', '#ff9ac0'][floor(r.next() * 4)]); g.restore(); glow(1050, 150, 420, 300, '#ffe9b830')
  for (const x of [700, 1400]) for (let i = 0; i < 5; i++) { const a = x + (i - 2) * 38, b = 250 + abs(i - 2) * 26; line([[a, b + 30], [x, 470]], '#f4e6c8', 1.6); shape([[a - 24, b - 6], [a, b - 36], [a + 24, b - 6], [a + 6, b + 30], [a - 6, b + 30]], ['#ff6a7a', '#ffcf5a', '#6ad8c8', '#ff9a4a', '#a88aff'][i], 1.8); g.globalAlpha = 0.6; disc(a - 9, b - 14, 5, '#fff', 0); g.globalAlpha = 1 }
  box(0, 620, 2100, 280, fade(0, 620, 0, 900, '#b9713f', '#5a2f28')); for (let i = -10; i < 11; i++) line([[1050 + i * 130, 620], [1050 + i * 230, 900]], 'rgba(60,20,20,.4)', 2.4); for (const x of [330, 1050, 1770]) glow(x, 40, 460, 340, '#ffd99638'); dark(1050, 960, 1400, 200, 0.4)
}
