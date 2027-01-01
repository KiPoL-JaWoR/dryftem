// "Rozwałka": the ring in the garage, the blows, flying parts, the patrol and the
// drive to the station. smash.js keeps the rules, time, points and sound.
import { Puppet, shade, loop } from './Figure.js'
import { car, lettering, KIND } from './Car.js'
import { Wreck, BREAKS, part } from './Wreck.js'
import { Yard, brush, plate, tyre, stack, pegboard, shelf, poster, soften } from './Yard.js'
import { Random, ease, clamp, mix, TAU } from './Motion.js'
const W = 1440, H = 675, CX = 800, GY = 556, S = 1.6, FY = 588, F = 1.5, INK = '#120d1c', { sin, cos, abs, floor, max, min, exp, PI } = Math
export const HERO = { original: 'Z', skrzatu: 'S', maciek: 'M', maniek: 'A', japczan: 'U', wojt: 'W', police: 'P' }
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, any = (a, b) => a + Math.random() * (b - a), one = (l) => l[floor(Math.random() * l.length)]
// Where a blow can land on the car (its own coordinates) and how the arm gets there
const SPOT = { hood: [158, -84, 52, -98, 1.72], front: [208, -52, 47, -74, 2.05], glass: [66, -112, 54, -118, 1.5] }
const AIM = { mirror: 'glass', bumper: 'front', lamp: 'front', crack: 'glass', bumperOff: 'front', hood: 'hood', glass: 'glass', hub: 'front', hoodOff: 'hood' }
const LONG = [66, 50, 62, 62, 68], BOTH = [1, 0, 1, 1, 0]
const TOOL = [
  (g) => { const { shape, fade, word } = brush(g); shape([[-4, 26], [4, 26], [4.4, -44], [12, -50], [13, -68, 1], [6, -58, 1], [-6, -58, 1], [-13, -68, 1], [-12, -50], [-4.4, -44]], fade(-9, 0, 9, 0, '#f4f8fd', '#aeb8c6', '#6d7686'), 1.5); g.save(); g.rotate(-PI / 2); word('46', 14, 3, 8, '#39404e'); g.restore(); shape([[-7, 22], [7, 22], [8, 34], [0, 38], [-8, 34]], fade(-8, 0, 8, 0, '#eef3fa', '#7d8797'), 1.4) },
  (g, f) => { const { shape, fade, disc } = brush(g), a = f.ring * sin(f.v * 90) * 0.1; shape([[-3.4, 18], [3.4, 18], [3, -24], [-3, -24]], fade(-3, 0, 3, 0, '#4a3a34', '#1f1a22'), 1.4); g.translate(0, -24); g.rotate(a); g.save(); g.translate(0, -19); g.scale(1, 1.06); disc(0, 0, 20, fade(-18, -18, 18, 18, '#8d95a6', '#2f3340'), 1.8); disc(0, 0, 15.6, fade(-14, -14, 14, 14, '#1e2029', '#4a4e5c'), 1); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, 12, 3.4, 4.8); g.stroke(); g.restore() },
  (g, f) => { const { shape, fade, line } = brush(g), q = 1 - 0.42 * f.press; shape([[-3, 22], [3, 22], [2.6, -36], [-2.6, -36]], fade(-3, 0, 3, 0, '#f0c07a', '#a9713a'), 1.4); g.translate(0, -34); g.scale(1 + 0.3 * f.press, q); shape([[-6, 0], [-6, -8], [-15, -16], [-17, -30], [17, -30], [15, -16], [6, -8], [6, 0]], fade(-16, 0, 16, 0, '#ff7a5c', '#d8382f', '#8d1e2c'), 1.7); line([[-16, -26], [0, -23], [16, -26]], '#ffb09a', 1.4) },
  (g, f) => { const { shape, fade, rect } = brush(g), q = f.press; rect(-3.2, -46, 6.4, 70, fade(-3, 0, 3, 0, '#e4b270', '#94602f'), 1.4, 3); g.translate(0, -52); g.scale(1 - 0.16 * q, 1 + 0.2 * q); shape([[-21, -11], [-13, -14], [13, -14], [21, -11], [23, 0], [21, 11], [13, 14], [-13, 14], [-21, 11], [-23, 0]], fade(0, -14, 0, 14, '#77718a', '#3a3547', '#1d1a26'), 1.9); rect(-6, -14.5, 12, 29, '#d9473a', 1.1, 2); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(-17, -9, 9, 3) },
  (g, f) => { const { shape, fade, line } = brush(g), b = f.press * 9 + 2.5; shape([[-6, 20], [0, 25], [6, 20], [7.6, -14], [7 + b, -48], [3 + b * 1.7, -72], [-3 + b * 1.7, -71], [-7 + b, -46], [-7.6, -12]], fade(-8, 0, 9, 0, '#f6cf7d', '#d9953f', '#9a5a22'), 1.6); for (let i = 0; i < 6; i++) { const y = 8 - i * 13, x = b * clamp((8 - y) / 70) * 1.3; line([[x - 5, y + 3], [x, y - 1], [x + 5, y - 5]], '#fff0c4', 2.4) } },
]

export class Fight {
  constructor(logo) { this.logo = logo; this.k = 1; this.most = 1.5; this.slow = 0; this.V = W; this.people = new Map(); this.v = 0; this.prev = 0; this.bits = []; this.parts = []; this.cam = { x: 720, z: 1, y: H / 2 } }
  who(id) { if (!this.people.has(id)) this.people.set(id, new Puppet(id, id.charCodeAt(0) + 3)); return this.people.get(id) }
  release() { for (const c of [this.set, this.dim, this.street, this.road, this.puff, ...(this.crowd || []).map((c) => c.pic)]) if (c) c.width = c.height = 1; this.set = this.dim = this.street = this.road = this.puff = null; this.crowd = null; this.wreck?.release(); this.wreck = null; this.people.clear(); this.bits = []; this.parts = [] }
  fit(canvas) {
    const r = canvas.getBoundingClientRect(); if (!r.height) return
    const V = Math.round(clamp(H * r.width / r.height, 720, W)), k = clamp(Math.ceil(r.height * min(devicePixelRatio || 1, 2) / H * 4) / 4, 1, this.most), w = Math.round(V * k), h = Math.round(H * k)
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
    if (k !== this.k) { this.k = k; for (const c of ['set', 'dim', 'street', 'road']) { if (this[c]) this[c].width = 1; this[c] = null } if (this.wreck) { this.wreck.release(); this.wreck.k = k * S; this.wreck.dirty = true } }
    this.V = V
  }
  pace(gap) { if (gap > 200) return; this.slow += (gap - this.slow) * 0.03; if (this.slow > 24 && this.most > 1) { this.most = this.most > 1.25 ? 1.25 : 1; this.slow = 12 } }
  get heavy() { return this.most === 1 && this.slow > 24 }

  // ---- A new round ----
  roll(who, tool, model) {
    this.id = HERO[who]; this.tool = tool; this.model = model; this.wreck?.release(); this.wreck = new Wreck(model, this.k * S); this.t0 = null; this.age = 0; this.sw = 9; this.bits = []; this.parts = []; this.pend = null; this.done = null; this.word = null; this.stop = 0; this.jolt = 0; this.press = 0; this.ring = 0; this.last = 0; this.combo = 0; this.bustSeen = 0; this.wave = null; this.crush = 0; this.d = 0
    this.street = this.road = null; this.aim = 'hood'; this.fx = this.stand('hood') - 70; this.pose = this.guard(); this.from = this.pose; this.people.clear()
    for (const c of this.crowd || []) if (c.pic) c.pic.width = c.pic.height = 1
    const ids = ['Z', 'S', 'M', 'A', 'U'].filter((i) => i !== this.id); this.crowd = [[1206, 512, 1.16, -1], [1322, 526, 1.22, -1], [108, 520, 1.2, 1], [1410, 512, 1.14, -1]].map(([x, y, s, dir], i) => ({ id: ids[i], x, y, s, dir, seen: -1 }))
  }
  stand(aim) { const [x, , rx, , ra] = this.reachOf(aim); return CX - S * this.wreck.bend([x, -80])[0] - F * (rx + sin(ra) * LONG[this.tool]) }
  reachOf(aim) { const p = SPOT[aim]; return this.tool === 2 ? [p[0], p[1], 55, p[3] + (aim === 'front' ? -6 : 0), aim === 'hood' ? 1.85 : 1.6] : p }
  guard(b = 0) { const w = this.tool; return w === 2 ? { rx: 22, ry: -112 + b, ra: 1.32, re: 0.2, step: 4, lean: -0.05 } : { rx: 33, ry: -142 + b, ra: -0.38, re: 0.1, step: 5, lean: -0.05 } }
  lift() { return this.tool === 2 ? { rx: 12, ry: -114, ra: 1.42, re: 0.4, step: 0, lean: -0.13 } : { rx: 22, ry: -178, ra: this.tool === 3 ? -1.25 : -0.95, re: 0.2, step: 2, lean: this.tool === 3 ? -0.2 : -0.12 } }
  hit(e) { if (this.pend) this.land(this.pend); this.pend = e; this.from = this.pose; this.sw = 0; this.combo = e.combo; this.now = this.reachOf(this.aim) }

  // The moment of contact
  land(e) {
    this.pend = null; const [lx, ly] = SPOT[this.aim], w = this.wreck, power = e.final ? 2 : 0.7 + min(5, e.combo) * 0.09, [bx, by] = w.bend([lx, ly]), x = CX - S * bx, y = GY + S * by
    w.d = e.hp ? 1 - e.hp / e.max : 1; w.hit(lx, ly, power); this.press = 1; this.ring = 1; this.jolt = e.final ? 1 : min(1, 0.4 + e.combo * 0.06); this.stop = e.final ? 0.1 : 0.045; this.spot = [x, y]; this.last = this.v; this.word = { s: e.word, x: x + 84, y: y - 104, at: this.age, a: any(-0.2, 0.12), c: one(['#ffce42', '#ff7a4a', '#8ff0dc']) }
    this.spray(x, y, e); this.dust(x, y, 3)
    for (const [n, name] of BREAKS) if (e.before > n && e.hp <= n && !w.gone[name]) this.snap(name)
    for (const c of this.crowd) { const p = this.who(c.id); if (e.final || (p.t !== null && !p.act && Math.random() < 0.1)) p.play(e.final ? 'cheer' : one(['laugh', 'shrug', 'toast']), e.final ? 3.4 : 1.9) }
    const p = this.who(this.id); p.feel(e.combo > 4 ? 'laugh' : one(['anger', 'anger', 'smirk']), 1.3)
    if (e.final) this.finish(); else { const next = BREAKS.find(([n]) => e.hp > n && e.hp - n < 14); this.aim = (next && AIM[next[1]]) || one(['hood', 'hood', 'front', 'glass'].filter((a) => a !== this.aim || a === 'hood')) }
  }
  fly(n, at, vx, vy, more = {}) { const [x, y] = Array.isArray(at) ? at : this.world(at); this.bits.push({ n, x, y, vx, vy, a: 0, va: any(-7, 7), c: this.wreck.color, floor: GY + any(2, 74), s: S, ...more }); if (this.bits.length > 34) this.bits.splice(this.bits.findIndex((b) => /bolt|spring/.test(b.n)) + 1 || 1, 1) }
  world(name) { const [x, y] = this.wreck.at(name); return [CX - S * x, GY + S * y] }
  bit(k, x, y, vx, vy, s, c, life) { this.parts.push({ k, x, y, vx, vy, s, c, life, age: 0, a: any(0, 6), va: any(-14, 14) }); if (this.parts.length > 260) this.parts.splice(0, this.parts.length - 260) }
  spray(x, y, e) {
    const n = e.final ? 70 : 10 + min(6, e.combo), t = this.tool, s = (k, c, size, life, m = 1) => this.bit(k, x, y, any(-420, 300) * m, any(-520, -60) * m, any(...size), one(c), any(...life))
    for (let i = 0; i < n; i++) {
      if (t === 4) s('crumb', ['#ffd98a', '#e0a04a', '#fff2cc'], [3, 8], [0.7, 1.2], 0.8); else if (t === 2) s('drop', ['#8fdcff', '#c8f1ff', '#5cb4e8'], [3, 7], [0.5, 1], 0.8); else s('spark', ['#fff3b0', '#ffc845', '#ff8a3c'], [1.6, 3.4], [0.2, 0.55], 1.2)
      if (i % 3 === 0) s('flake', [this.wreck.color, shade(this.wreck.color, 0.3), '#c8d0dc'], [3, 8], [0.8, 1.4], 0.8)
    }
    if (t === 0 && Math.random() < 0.3) this.fly('bolt', [x, y], any(-260, 200), any(-520, -300), { s: 1.3 })
    if (t === 1 && !this.egg) { this.egg = true; this.fly('egg', [x, y - 20], -160, -560, { s: 1.5 }) }
  }
  shards(name, n, m = 1) { const [x, y] = this.world(name); for (let i = 0; i < n; i++) this.bit('shard', x + any(-70, 70) * m, y + any(-20, 24), any(-300, 300), any(-420, 40), any(4, 13), one(['#d8f4ff', '#9fd4e8', '#ffffff', '#6fa6c0']), any(0.9, 1.7)) }
  dust(x, y, n, big = 1) { for (let i = 0; i < n; i++) this.bit('dust', x + any(-14, 14) * big, y + any(-8, 8), any(-70, 70) * big, any(-60, -10), any(16, 34) * big, one(['#b9a99a', '#8f8696']), any(0.5, 1)) }
  snap(name) {
    const w = this.wreck; if (w.gone[name]) return
    const [x, y] = name === 'crack' ? this.world('glass') : name === 'hub' || name === 'flat' ? this.world('front') : name === 'bumperOff' ? this.world('bumper') : name === 'hoodOff' ? this.world('hood') : this.world(name)
    if (name === 'bumperOff') this.fly('bumper', [x, y], -190, -260); if (name === 'hub') this.fly('hub', [x, y], -300, -330, { roll: 20 }); if (name === 'rear') { this.fly('rear', [x, y], 170, -230); if (w.wing) this.fly('wing', 'wing', 130, -420) } if (name === 'pipe') this.fly('pipe', [x, y], 60, -120)
    if (name === 'door') { this.fly('door', [x, y], -60, -330, { extra: w.doorX[1] - w.doorX[0], va: 2.2 }); if (w.gone.mirror) this.fly('mirror', 'mirror', -200, -300) } if (name === 'hoodOff') this.fly('hood', [x, y], 120, -640, { va: 5 })
    if (name === 'lamp') { this.shards('lamp', 14, 0.2); this.fly('bolt', [x, y], -180, -300, { s: 1.2 }) } if (name === 'crack') this.shards('glass', 16, 0.5); if (name === 'glass') { this.shards('glass', 44); this.shards('glass2', 34) } if (name === 'flat') this.dust(x, GY, 9, 1.4); if (name === 'hood') { this.dust(x - 90, y + 10, 8, 1.3); this.fly('spring', [x - 90, y], any(-200, 100), -600, { s: 1.3 }) }
    w.set(name); w.kv += 5
  }
  finish() {
    for (const [, name] of BREAKS) this.snap(name)
    const w = this.wreck; this.done = this.age; this.wave = this.age
    this.fly('wheel', 'front', -250, -470, { roll: 32 }); this.fly('wheel', 'back', 270, -540, { roll: 32 }); this.fly('plate', 'plate', 120, -760, { extra: w.sign, va: 8, floor: GY + 48, s: 1.7 }); this.fly('steer', 'glass', -60, -700, { s: 1.5 }); for (let i = 0; i < 5; i++) this.fly(i % 2 ? 'spring' : 'bolt', one(['glass', 'hood', 'door']), any(-420, 420), any(-760, -360), { s: 1.4 })
    w.set('wheels'); for (let i = 0; i < 10; i++) this.dust(CX + any(-320, 320), GY - 10, 2, 2.2)
  }

  // ---- The garage ----
  scenery() {
    const [c, g] = plate(W, H, this.k), { box, rect, fade, line, glow, dark, word, disc, shape } = brush(g), r = new Random(31)
    box(0, 0, W, 490, fade(0, 0, 0, 490, '#1c2140', '#3a3350', '#2a2438')); for (let y = 0, j = 0; y < 480; y += 20, j++) for (let x = -(j % 2) * 26; x < W; x += 52) { g.globalAlpha = 0.5; box(x, y, 50, 18, r.pick(['#40395c', '#33365a', '#4c3f58', '#3a3150'])); g.globalAlpha = 0.18; box(x, y, 50, 2, '#c0c0e8') } g.globalAlpha = 1
    for (let i = 0; i < 26; i++) dark(r.next() * W, r.next() * 460, 40 + r.next() * 90, 30 + r.next() * 60, 0.24)
    // Roller door with a row of windows
    rect(352, 60, 780, 424, '#0f0c18', 3); for (let y = 66; y < 478; y += 23) box(362, y, 760, 21.6, fade(0, y, 0, y + 22, '#5d6888', '#343a58')); for (let i = 0; i < 6; i++) rect(388 + i * 122, 136, 100, 42, fade(0, 136, 0, 178, '#141a3a', '#5a3a62'), 2, 3)
    for (const x of [322, 1132]) { rect(x, 0, 30, 484, fade(x, 0, x + 30, 0, '#9a93b4', '#4d4867'), 2); g.save(); g.beginPath(); g.rect(x, 250, 30, 234); g.clip(); for (let i = 0; i < 9; i++) line([[x - 12, 290 + i * 34], [x + 42, 250 + i * 34]], i % 2 ? '#17131f' : '#ffb438', 17); g.restore() }
    pegboard(g, 24, 96, 270, 200, 8); rect(28, 330, 176, 152, fade(0, 330, 0, 482, '#c8372e', '#6b1a20'), 2.4, 4); for (let i = 0; i < 5; i++) { box(34, 356 + i * 25, 164, 2, INK); rect(86, 341 + i * 25, 60, 6, '#dfe4ec', 0.8, 2) } rect(24, 320, 184, 12, '#2c2a3a', 2, 3); poster(g, 226, 318, 74, 98, 0.05, 2)
    shelf(g, 1186, 118, 236, 3, 14); poster(g, 1196, 290, 90, 122, -0.04, 0); stack(g, 1390, 492, 7, 40); stack(g, 262, 494, 4, 38); tyre(g, 1290, 452, 38)
    // Floor: concrete, joints, oil, the taped ring
    box(0, 480, W, 200, fade(0, 480, 0, H, '#4c4860', '#262338')); for (let i = 0; i < 1500; i++) box(r.next() * W, 482 + r.next() * 195, 2 + r.next() * 12, 1.5, r.next() < 0.55 ? 'rgba(6,3,18,.2)' : 'rgba(230,224,250,.07)'); for (let i = -7; i < 8; i++) line([[720 + i * 130, 482], [720 + i * 210, H]], 'rgba(8,4,20,.45)', 2); for (const y of [520, 584]) line([[0, y], [W, y]], 'rgba(8,4,20,.4)', 2); box(0, 476, W, 7, '#14111f')
    g.save(); g.translate(740, 574); g.scale(1, 0.13); g.lineWidth = 15; for (let i = 0; i < 44; i++) { g.strokeStyle = i % 2 ? '#e6a02c' : '#1a1624'; g.beginPath(); g.arc(0, 0, 610, i * TAU / 44, (i + 1) * TAU / 44); g.stroke() } g.restore(); for (const [x, y, q] of [[610, 610, 70], [980, 640, 54], [300, 634, 40]]) { g.globalAlpha = 0.5; shape([[x - q, y], [x - q * 0.3, y - q * 0.16], [x + q * 0.7, y - q * 0.1], [x + q, y + 4], [x + q * 0.2, y + q * 0.17], [x - q * 0.6, y + q * 0.12]], '#0c0916', 0) } g.globalAlpha = 1
    // The neon board
    for (const x of [600, 880]) line([[x, 0], [x, 30]], '#0c0a14', 5); rect(532, 26, 416, 92, fade(0, 26, 0, 118, '#3a1a30', '#1a0f20'), 3, 12); g.strokeStyle = '#ff5e7a'; g.lineWidth = 3; g.shadowColor = '#ff4a6a'; g.shadowBlur = 16 * this.k; g.beginPath(); g.roundRect ? g.roundRect(542, 36, 396, 72, 9) : g.rect(542, 36, 396, 72); g.stroke(); g.shadowColor = '#ff9a3c'; g.shadowBlur = 20 * this.k; word('U ZIOMKA', 740, 92, 58, '#ffd28a'); g.shadowBlur = 0
    for (const x of [430, 1050]) { rect(x - 80, 8, 160, 12, '#2a2836', 2, 4); box(x - 74, 18, 148, 5, '#fff6da'); g.save(); g.globalCompositeOperation = 'lighter'; const q = g.createLinearGradient(0, 20, 0, 600); q.addColorStop(0, 'rgba(255,222,160,.26)'); q.addColorStop(1, 'rgba(255,210,150,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(x - 74, 22); g.lineTo(x + 74, 22); g.lineTo(x + 300, 610); g.lineTo(x - 300, 610); g.fill(); g.restore(); glow(x, 24, 230, 90, '#ffe2a890') }
    glow(740, 570, 620, 90, '#ffd99a50'); glow(740, 90, 420, 170, '#ff6a5a38')
    return c
  }
  haze(g, x, y, r, a, warm) {
    if (!this.puff) { const [c, q] = plate(64, 64, 1), f = q.createRadialGradient(32, 32, 2, 32, 32, 31); f.addColorStop(0, 'rgba(200,204,222,.9)'); f.addColorStop(0.6, 'rgba(170,174,200,.4)'); f.addColorStop(1, 'rgba(160,165,190,0)'); q.fillStyle = f; q.fillRect(0, 0, 64, 64); this.puff = c }
    g.globalAlpha = a; g.drawImage(this.puff, x - r, y - r, r * 2, r * 2); g.globalAlpha = 1
  }
  person(g, id, x, y, s, dir, q) { g.save(); g.translate(x, y); g.scale(s * dir, s); this.who(id).draw(g, { dir, t: this.v, ...q }); g.restore() }
  // The crew at the back wall: drawn in turn, so that they cost little
  audience(g, s) {
    const run = s.bust !== null ? clamp((s.bust - 0.5) / 1.2) : 0; if (run >= 1) return
    let left = this.heavy ? 1 : 2; const k = this.k * 0.9, order = [...this.crowd].sort((a, b) => a.seen - b.seen)
    for (const c of order) if (left && this.age - c.seen > 0.05) {
      left--; c.seen = this.age; c.pic ??= plate(200, 262, k)[0]; const q = c.pic.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, c.pic.width, c.pic.height); q.setTransform(k, 0, 0, k, 0, 0); q.save(); q.translate(100, 246); q.scale(c.s * c.dir, c.s)
      const wild = this.done !== null; this.who(c.id).draw(q, { t: this.v, dir: c.dir, gaze: 1, walk: run > 0 ? 1 : 0, alarm: s.bust !== null }); q.restore(); q.globalCompositeOperation = 'source-atop'; q.fillStyle = wild ? 'rgba(16,8,44,.16)' : 'rgba(16,8,44,.3)'; q.fillRect(0, 0, 200, 262); q.globalCompositeOperation = 'source-over'
    }
    for (const c of this.crowd) if (c.pic) g.drawImage(c.pic, c.x - 100 + (c.x > 700 ? 1 : -1) * run * run * 420, c.y - 246, 200, 262)
  }
  beacon(t) { return calm() ? { c: '#2f7bff', k: 0.55, d: -1 } : (() => { const a = max(0, sin(t * 6.6)) ** 1.6, b = max(0, -sin(t * 6.6)) ** 1.6; return a > b ? { c: '#2f7bff', k: a, d: -1 } : { c: '#ff3346', k: b, d: 1 } })() }

  // ---- One picture ----
  // s: talk {id, voice}, bust seconds or null, hp, max, over
  frame(canvas, now, s) {
    this.fit(canvas); const g = canvas.getContext('2d'), real = this.prev ? clamp((now - this.prev) / 1000, 0, 0.06) : 0; this.prev = now; this.age += real
    // Hit-stop for a few frames, slow motion for the last blow
    let rate = 1; if (this.stop > 0) { this.stop -= real; rate = 0.06 } else if (this.done !== null && s.bust === null) { const u = this.age - this.done; rate = u < 1.1 ? 0.26 : mix(0.26, 1, ease((u - 1.1) / 0.5)) }
    const dt = real * rate; this.v += dt; this.sw += this.done !== null && this.sw > 0.05 ? dt : real; if (this.pend && this.sw >= 0.05) this.land(this.pend)
    this.press *= exp(-dt * 15); this.ring *= exp(-dt * 5); this.jolt *= exp(-real * 9)
    const k = canvas.width / this.V; g.setTransform(k, 0, 0, k, 0, 0); g.lineJoin = g.lineCap = 'round'
    if (s.bust !== null && s.bust >= 1.45) { this.patrol(g, s, real); return }
    const w = this.wreck; w.step(dt); w.crush += ((this.done !== null ? 1 : 0) - w.crush) * (1 - exp(-dt * 16)); if (this.done !== null && w.crush < 0.985) w.dirty = true
    this.fly2(dt)
    // Camera: near the blow, closer when the end is near
    const low = clamp(1 - s.hp / 160), u = this.done !== null ? this.age - this.done : 0, dead = this.done !== null ? ease(u / 0.35) * (1 - ease((u - 1.5) / 0.9)) : 0, scared = s.bust !== null ? ease(s.bust / 0.7) : 0, intro = 1 - ease(this.age / 0.8)
    const narrow = this.V < 1100, z = 1.004 + 0.05 * low + 0.03 * this.jolt + 0.34 * dead + 0.62 * scared + 0.16 * intro, fx = narrow ? 640 + 20 * dead : 720, tx = mix(mix(fx, CX, dead * 0.6), this.fx + 70, scared), ty = mix(H / 2, 400, max(dead * 0.8, scared * 0.9, low * 0.3))
    this.view(g, tx, ty, z, () => {
      this.set ??= this.scenery(); g.drawImage(this.set, 0, 0, W, H); const { glow, box, dark } = brush(g), t = this.v, b = this.beacon(this.age)
      if (sin(t * 27) > 0.94 && sin(t * 0.9) > 0.2) box(534, 28, 412, 88, 'rgba(10,6,20,.45)')
      if (s.bust !== null) { const q = ease(s.bust / 0.6); for (let i = 0; i < 6; i++) glow(438 + i * 122, 157, 76, 46, b.c, b.k * q); glow(740, 300, 760, 330, b.c, 0.4 * b.k * q); glow(740, 484, 420, 26, b.c, b.k * q) }
      this.audience(g, s); dark(CX, GY + 2, 390, 34, 0.7)
      if (w.d > 0.5) for (let i = 0; i < 9; i++) { const q = (t * 0.42 + i / 9) % 1, [x, y] = this.world('hood'); this.haze(g, x - 60 + sin(i * 2.4 + q * 5) * 20 + q * 60, y - q * 270, 20 + q * 70, (1 - q) * min(1, q * 6) * clamp((w.d - 0.46) * 2) * 0.85) }
      g.save(); g.translate(CX + w.kick * 3, GY); g.scale(-S, S); w.draw(g, t); w.text(g, -1); g.restore()
      if (this.done !== null) this.airbag(g, u)
      for (const c of this.bits) this.scrap(g, c)
      this.fighter(g, s, dt)
      this.sparks(g); this.burst(g)
    })
    this.grade(g, 0.5 + 0.18 * max(dead, scared)); this.titles(g, s, u)
    if (this.jolt > 0.85 && this.done !== null && !calm()) { g.fillStyle = `rgba(255,246,220,${(this.jolt - 0.85) * 3.4})`; g.fillRect(0, 0, this.V, H) }
  }
  view(g, x, y, z, draw) {
    const half = this.V / 2 / z, c = this.cam; if (this.age < 0.05) c.x = x; c.x += (clamp(x, half, W - half) - c.x) * 0.16; const cx = clamp(c.x, half, W - half), cy = clamp(y, H / 2 / z, H - H / 2 / z), q = calm() ? 0 : this.jolt ** 2 * 11
    g.save(); g.beginPath(); g.rect(0, 0, this.V, H); g.clip(); g.translate(this.V / 2 + sin(this.age * 91) * q, H / 2 + cos(this.age * 77) * q * 0.7); g.scale(z + q * 0.002, z + q * 0.002); g.translate(-cx, -cy); draw(); g.restore()
  }
  fighter(g, s, dt) {
    const id = this.id, p = this.who(id), u = this.sw, both = BOTH[this.tool] && id !== 'U', bob = sin(this.v * 5.2) * 2.4, rest = this.guard(bob), blend = (a, b, q) => { const o = {}; for (const n in b) o[n] = mix(a[n] ?? b[n], b[n], q); return o }
    let pose, walk = 0
    if (this.done !== null && u > 0.5) { const q = ease((u - 0.5) / 0.4); pose = blend(this.pose, { rx: 34, ry: -188 + 7 * sin(this.v * 9), ra: -0.25 + 0.2 * sin(this.v * 9), re: 1, step: 0, lean: 0 }, q); p.feel('laugh', 1) }
    else if (s.bust !== null) { const q = ease(s.bust / 0.3); pose = blend(this.pose, { rx: 30, ry: -92, ra: 2.5, re: 0, step: 0, lean: -0.08 }, q); p.feel('panic', 1) }
    else if (u < 0.05) { const [, , rx, ry, ra] = this.now; pose = blend(this.from, { rx, ry, ra, re: 0.5, step: 26, lean: 0.17 }, ease(u / 0.05)) }
    else if (u < 0.11) { const [, , rx, ry, ra] = this.now; pose = { rx, ry: ry + sin(u * 300) * 1.4, ra, re: 0.5, step: 26, lean: 0.17 } }
    else if (u < 0.34) pose = blend(this.pose, this.lift(), 1 - exp(-dt * 19)); else pose = blend(this.pose, rest, 1 - exp(-dt * 9))
    this.pose = pose
    // Feet go to where the next blow will need them
    if (this.done === null && s.bust === null && u > 0.1) { const to = this.stand(this.aim), v = (to - this.fx) * (1 - exp(-dt * 13)); this.fx += v; walk = clamp(abs(v / max(dt, 0.001)) / 240) }
    if (this.done !== null && u > 0.6) { const v = (300 - this.fx) * (1 - exp(-dt * 3)); this.fx += v; walk = clamp(abs(v / max(dt, 0.001)) / 200) }
    const hold = both && !(this.done !== null && u > 0.5) ? { ...pose, both: 1, lx: pose.rx - sin(pose.ra) * 17, ly: pose.ry + cos(pose.ra) * 17, le: 0.4 } : pose, talk = s.talk?.id === id, jump = this.done !== null && u > 0.5 ? abs(sin(this.v * 6)) * 12 : 0, turn = s.bust !== null && s.bust > 0.55 ? -1 : 1
    this.person(g, id, this.fx, FY - jump, F, turn, { t: this.v, gaze: 1, talk, voice: talk ? s.talk.voice : null, hold: 'tool', tool: (q) => TOOL[this.tool](q, this), pose: hold, walk, flash: s.bust !== null ? { color: this.beacon(this.age).c, k: this.beacon(this.age).k, side: 1 } : null })
    // The plunger lets go with a stretch
    if (this.tool === 2 && u > 0.11 && u < 0.24 && this.spot) { const [x, y] = this.spot, tip = [this.fx + F * (pose.rx + sin(pose.ra) * 62), FY + F * (pose.ry - cos(pose.ra) * 62)], a = 1 - (u - 0.11) / 0.13; g.strokeStyle = `rgba(220,70,60,${a})`; g.lineWidth = 14 * a; g.beginPath(); g.moveTo(x, y); g.lineTo(...tip); g.stroke() }
  }
  airbag(g, u) { const q = ease((u - 0.75) / 0.12) * (1 - 0.3 * ease((u - 2.4) / 1.6)); if (q <= 0) return; const [x, y0] = this.world('glass'), y = y0 + 18, { shape, fade, line } = brush(g), r = 46 * q; shape([[x - r, y + 6], [x - r * 0.75, y - r * 0.7], [x, y - r], [x + r * 0.8, y - r * 0.66], [x + r, y + 8], [x + r * 0.5, y + r * 0.6], [x - r * 0.6, y + r * 0.58]], fade(0, y - r, 0, y + r, '#ffffff', '#b9c1d6'), 2.4); line([[x - r * 0.5, y - r * 0.2], [x, y - r * 0.05], [x + r * 0.5, y - r * 0.24]], '#98a2ba', 2) }
  fly2(dt) {
    for (const b of this.bits) {
      if (b.still) continue; b.vy += 1500 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; const base = b.floor - (b.roll ? b.roll * b.s : 10)
      if (b.y > base) { b.y = base; if (b.vy > 130) this.dust(b.x, b.floor, 1, 0.7); b.vy *= -0.38; b.vx *= b.roll ? 0.93 : 0.55; b.va = b.roll ? b.vx / (b.roll * b.s) : b.va * 0.4; if (abs(b.vy) < 60) { b.vy = 0; if (!b.roll) { b.vx *= 0.5; const flat = Math.round(b.a / PI) * PI; b.a += (flat - b.a) * 0.4 } if (abs(b.vx) < 6) b.still = !b.roll ? abs(sin(b.a)) < 0.06 : true } }
      if (b.x < 40 || b.x > W - 40) { b.vx *= -0.6; b.x = clamp(b.x, 40, W - 40) }
    }
    for (const p of this.parts) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.k === 'dust') { p.vx *= exp(-dt * 3); continue } p.vy += (p.k === 'crumb' ? 1000 : 1300) * dt; p.a += p.va * dt; if (p.y > GY + 40 && p.vy > 0) { p.vy *= -0.3; p.vx *= 0.6 } }
    this.parts = this.parts.filter((p) => p.age < p.life)
  }
  scrap(g, b) { g.save(); const h = clamp((b.floor - b.y) / 300); g.fillStyle = `rgba(3,2,12,${0.4 * (1 - h)})`; g.beginPath(); g.ellipse(b.x, b.floor + 2, 34 * (1 - 0.5 * h), 6, 0, 0, TAU); g.fill(); g.translate(b.x, b.y); g.rotate(b.a); if (b.n === 'egg') { g.scale(b.s, b.s); const { shape, disc } = brush(g); shape([[-17, 0], [-10, -9], [3, -11], [15, -5], [17, 5], [5, 10], [-9, 9]], '#fffaf0', 1.5); disc(0, -1, 5.5, '#ffb52e', 1) } else { const word = b.n === 'plate'; g.scale(word ? b.s : -b.s, b.s); if (b.n === 'door') g.translate(0, 0); part(g, b.n, b.c, b.extra) } g.restore() }
  sparks(g) {
    for (const p of this.parts) {
      const q = 1 - p.age / p.life
      if (p.k === 'dust') { this.haze(g, p.x, p.y, p.s * (1 + 1.6 * (1 - q)), q * 0.42); continue }
      if (p.k === 'spark') { g.strokeStyle = p.c; g.lineWidth = p.s; g.globalAlpha = min(1, q * 2); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045); g.stroke(); g.globalAlpha = 1; continue }
      g.save(); g.globalAlpha = min(1, q * 3); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; const s = p.s; g.beginPath(); if (p.k === 'shard') { g.moveTo(-s, s * 0.4); g.lineTo(s * 0.2, -s); g.lineTo(s * 0.8, s * 0.6) } else if (p.k === 'drop') g.ellipse(0, 0, s * 0.55, s, 0, 0, TAU); else { g.moveTo(-s * 0.6, -s * 0.4); g.lineTo(s * 0.5, -s * 0.5); g.lineTo(s * 0.6, s * 0.3); g.lineTo(-s * 0.3, s * 0.5) } g.closePath(); g.fill(); g.lineWidth = 0.9; g.strokeStyle = 'rgba(18,13,28,.55)'; if (p.k !== 'drop') g.stroke(); g.restore()
    }
    if (this.wave !== null && this.age - this.wave < 1.6) { const u = this.v - this.last, r = u * 1500, a = max(0, 1 - u * 1.7); if (a > 0) { g.save(); g.translate(CX, GY - 30); g.scale(1, 0.36); g.strokeStyle = `rgba(255,236,190,${a * 0.8})`; g.lineWidth = 26 * a; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); g.restore() } }
  }
  burst(g) {
    const w = this.word; if (!w) return; const u = this.age - w.at, { glow, word } = brush(g), [x, y] = this.spot
    if (u < 0.13) { glow(x, y, 150, 120, '#fff2c0ee', 1 - u / 0.13); const r = 26 + u * 420; g.fillStyle = '#fffbe6'; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * PI / 8 + w.a, q = i % 2 ? r * 0.36 : r * (0.8 + 0.3 * sin(i * 5)); g.lineTo(x + cos(a) * q, y + sin(a) * q) } g.closePath(); g.globalAlpha = 1 - u / 0.13; g.fill(); g.globalAlpha = 1 }
    if (this.tool === 1 && u < 0.3) for (const d of [0, 0.07]) { const q = u - d; if (q > 0) { g.strokeStyle = `rgba(210,232,255,${0.8 * (1 - u / 0.3)})`; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 20 + q * 460, 0, TAU); g.stroke() } }
    if (this.done !== null || u > 0.5) return
    const q = u < 0.09 ? 0.4 + u / 0.09 * 0.8 : 1.2 - 0.2 * ease((u - 0.09) / 0.08), a = 1 - ease((u - 0.34) / 0.16); g.save(); g.globalAlpha = a; g.translate(w.x, w.y - 26 * u); g.rotate(w.a); g.scale(q, q)
    const star = (r, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 26; i++) { const e = i * PI / 13, m = (i % 2 ? 0.7 : 1 + 0.14 * sin(i * 7)) * r; g.lineTo(cos(e) * m * 1.5, sin(e) * m) } g.closePath(); g.fill() }; star(82, INK); star(75, '#fff6dc'); star(62, w.c); g.font = 'italic 900 45px Arial'; g.textAlign = 'center'; g.lineWidth = 9; g.strokeStyle = INK; g.strokeText(w.s, 0, 15); word(w.s, 0, 15, 45, '#fff'); g.restore()
  }
  grade(g, a) { const V = this.V, q = g.createRadialGradient(V / 2, H * 0.5, H * 0.45, V / 2, H * 0.5, V * 0.68); q.addColorStop(0, 'rgba(6,2,20,0)'); q.addColorStop(1, `rgba(6,2,20,${a})`); g.fillStyle = q; g.fillRect(0, 0, V, H) }
  big(g, s, x, y, size, c0, c1) { size = min(size, this.V / s.length * 1.35); g.font = `italic 900 ${size}px Arial`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = size * 0.24; g.strokeStyle = INK; g.strokeText(s, x + 4, y + 6); g.lineWidth = size * 0.09; g.strokeStyle = '#fff4d0'; g.strokeText(s, x, y); const q = g.createLinearGradient(0, y - size * 0.75, 0, y); q.addColorStop(0, c0); q.addColorStop(1, c1); g.fillStyle = q; g.fillText(s, x, y) }
  titles(g, s, u) {
    const V = this.V
    if (this.done !== null) { const q = ease((u - 0.12) / 0.16), back = ease((u - 1.7) / 0.6); if (q > 0) { g.save(); g.translate(V / 2, mix(200, 196, back)); g.rotate(-0.05); const z = (1 + (1 - q) * 1.6) * mix(1, 0.72, back); g.scale(z, z); g.globalAlpha = q; this.big(g, 'FATALITY!', 0, 0, 128, '#ffe07a', '#ff4a3c'); g.restore() } return }
    // Who against what, gone with the first blow
    const i = this.sw > 8 ? ease(this.age / 0.35) * (1 - ease((this.age - 2.6) / 0.4)) : 0
    if (i > 0) for (const [text, y, d, c] of [[this.who(this.id).who.name.toUpperCase(), 208, -1, '#ffb33f'], [this.model.name, 272, 1, '#7fe9da']]) { g.save(); g.translate(V / 2 + d * (1 - i) * V, y); g.transform(1, 0, -0.2, 1, 0, 0); g.fillStyle = 'rgba(12,8,24,.86)'; g.fillRect(-230, -40, 460, 54); g.fillStyle = c; g.fillRect(-230, 10, 460, 5); g.font = 'italic 900 38px Arial'; g.textAlign = 'center'; g.fillStyle = '#fff8ea'; g.fillText(text, 0, 0, 420); g.restore() }
    if (this.combo > 2 && this.sw < 0.9 && s.bust === null) { g.save(); g.translate(28, H - 34); g.globalAlpha = 1 - ease((this.sw - 0.5) / 0.4); const z = 1 + 0.3 * max(0, 1 - this.sw * 9); g.scale(z, z); g.textAlign = 'left'; g.font = 'italic 900 44px Arial'; g.lineWidth = 10; g.strokeStyle = INK; g.strokeText('×' + this.combo, 0, 0); g.fillStyle = this.combo > 9 ? '#ff7a4a' : '#ffce42'; g.fillText('×' + this.combo, 0, 0); g.restore() }
  }

  // ---- The patrol: warning, apology, walk to the car, drive ----
  patrol(g, s, dt) {
    const t = s.bust, b = this.beacon(this.age), V = this.V, id = this.id, { glow } = brush(g), say = (i) => ({ talk: s.talk?.id === i, voice: s.talk?.id === i ? s.talk.voice : null }), flash = { color: b.c, k: b.k * 0.8, side: b.d }
    if (this.bustSeen === 0) { this.bustSeen = 1; const o = this.who('P'), p = this.who(id); o.feel('suspicion', 9); p.feel('panic', 9) }
    if (t > 6) this.who(id).feel(['awkward', 'shame', 'panic', 'fear'][floor(t * 0.9) % 4], 1)
    const cut = [1.45, 3.05, 6.15, 8.75, 10.6].filter((c) => t >= c).at(-1), age = t - cut
    if (cut === 1.45) this.view(g, V < 1100 ? 420 : 560, 400, 1.24 + 0.03 * age, () => {
      this.wreck.step(dt); this.set ??= this.scenery(); g.drawImage(this.set, 0, 0, W, H); glow(740, 300, 760, 330, b.c, 0.4 * b.k); g.save(); g.translate(CX, GY); g.scale(-S, S); this.wreck.draw(g, this.v); this.wreck.text(g, -1); g.restore(); for (const c of this.bits) this.scrap(g, c)
      const u = clamp(age / 1.15), x = mix(-60, 236, u); this.person(g, id, 442, FY, F, -1, { hold: 'none', alarm: true, flash, gaze: 1, pose: { rx: 40, ry: -176 + 2 * sin(t * 23), lx: -36, ly: -176 - 2 * sin(t * 21), le: 0, re: 1 } }); this.person(g, 'P', x, FY + 4, F, 1, { ...say('P'), walk: u < 1 ? min(1, (1 - u) * 7) : 0, flash })
    })
    else if (cut === 3.05) this.near(g, b, age, () => { const m = 720; this.person(g, 'P', m - 150, 330 + 172 * 4.3, 4.3, 1, { ...say('P'), flash }); this.back2(g, id, m + 330, 800, 5.4, -1) })
    else if (cut === 6.15) this.near(g, b, age, () => { this.person(g, 'P', 1010, 330 + 172 * 3, 3, -1, { flash, drinks: false }); g.fillStyle = 'rgba(10,6,30,.34)'; g.fillRect(0, 0, W, H); this.person(g, id, 640, 356 + 172 * 4.6, 4.6, 1, { ...say(id), hold: 'cuffs', flash, pose: { rx: 40, ry: -120 + 2 * sin(t * 3), lx: 34, ly: -117 + 2 * sin(t * 3) } }) })
    else if (cut === 8.75) this.view(g, 720, 380, 1.05 + 0.02 * age, () => {
      this.street ??= Yard.prototype.outside.call({ k: this.k, logo: this.logo }); g.drawImage(this.street, 0, -100, W, 810); glow(1310, 326, 380, 230, b.c, 0.5 * b.k); const u = clamp(age / 1.35), x = mix(330, 860, u)
      if (u < 1) { this.person(g, id, x, 590, 1.42, 1, { ...say(id), hold: 'cuffs', walk: 1, flash, drinks: false }); this.person(g, 'P', x - 118, 596, 1.42, 1, { walk: 1, flash, hold: 'keys', pose: { lx: 34, ly: -128, le: 0 } }) }
      this.squad(g, 940, 632, 1.5, b, u >= 1 ? id : null, say(id), 0)
    })
    else this.drive(g, s, age, b, say)
    // Film bars and a soft cut
    const bar = 34 * ease((t - 1.45) / 0.5); g.fillStyle = '#05040c'; g.fillRect(0, 0, V, bar); g.fillRect(0, H - bar, V, bar); if (age < 0.2) { g.fillStyle = `rgba(5,3,14,${0.9 * (1 - age / 0.2)})`; g.fillRect(0, 0, V, H) }
    if (t >= 12.8) { const q = ease((t - 12.8) / 0.25); g.save(); g.translate(V / 2, 210); g.rotate(-0.03); g.scale(1.5 - 0.5 * q, 1.5 - 0.5 * q); g.globalAlpha = q; this.big(g, 'KONIEC ROZWAŁKI', 0, 0, 92, '#fff4c8', '#7fb6ff'); g.restore() }
  }
  near(g, b, age, draw) {
    if (!this.dim) { this.set ??= this.scenery(); this.dim = soften(this.set, 5) }
    const { glow } = brush(g); this.view(g, 720, H / 2, 1.02 + 0.03 * ease(age / 4), () => { g.drawImage(this.dim, -160, -60, W * 1.25, H * 1.25); glow(b.d < 0 ? 180 : 1260, 260, 760, 520, b.c, 0.42 * b.k); draw(); glow(220, 60, 620, 400, '#ffcf8a20') }); this.grade(g, 0.6)
  }
  back2(...a) { Yard.prototype.back2.apply(this, a) }
  // Patrol car with the driver and, at the rear window, the guest
  squad(g, x, y, s, b, guest, say, spin, look = {}) {
    const { glow } = brush(g), glass = KIND.sedan.glass; g.save(); g.translate(x, y); g.scale(s, s); car(g, { kind: 'sedan', color: '#d3dae6', police: true, lights: true, spin }); lettering(g, 'POLICJA', 6, -47, 21)
    for (const [i, id] of [[0, guest], [1, look.driver]]) if (id) { const w = loop(glass[i]); g.save(); g.clip(w); g.fillStyle = '#101625'; g.fill(w); g.save(); g.translate(i ? 4 : -84, i ? 22 : 17); g.scale(0.76, 0.76); this.who(id).draw(g, { t: this.v, dir: 1, gaze: 1, hold: i ? 'desk' : 'cuffs', talk: !i && say.talk, voice: i ? null : say.voice, drinks: false }); g.restore(); g.globalAlpha = 0.2; g.fillStyle = '#dff3ff'; const e = glass[i][0][0]; g.fill(loop([[e + 24, -90, 1], [e + 54, -134, 1], [e + 66, -134, 1], [e + 36, -90, 1]])); g.restore(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(w) }
    glow(b.d < 0 ? -30 : 0, -150, 90, 60, b.c, b.k); glow(-15, -150, 330, 200, b.c, 0.4 * b.k); glow(290, -50, 190, 60, '#fff0c0aa', 0.8); g.restore()
  }
  drive(g, s, age, b, say) {
    const V = this.V, { box, fade, glow, disc, shape, line, rect, word } = brush(g), go = this.v * 620, r = new Random(5)
    if (!this.road) {
      const [c, q] = plate(W, 330, min(1, this.k)), e = brush(q); e.box(0, 0, W, 330, e.fade(0, 0, 0, 330, '#070d2a', '#2a2358', '#a04a70')); for (let i = 0; i < 160; i++) { q.globalAlpha = r.between(0.2, 0.9); e.disc(r.next() * W, r.next() * 200, r.between(0.5, 1.6), '#fff', 0) } q.globalAlpha = 1; e.glow(1130, 84, 180, 180, '#ffdca088'); e.disc(1130, 84, 34, '#fff0cc', 0); this.road = c
    }
    this.view(g, V < 1100 ? 900 : 720, H / 2, 1.01, () => {
      g.drawImage(this.road, 0, 0, W, 330); const far = go * 0.12, mid = go * 0.42
      for (let i = 0; i < 26; i++) { const x = ((i * 62 - far) % 1612 + 1612) % 1612 - 90, h = 46 + (i * 53) % 88; box(x, 334 - h, 56, h + 40, '#1d183a'); for (let a = 0; a < 3; a++) for (let c = 0; c < h / 22; c++) if ((i * 7 + a * 5 + c * 3) % 4 === 0) box(x + 8 + a * 16, 342 - h + c * 21, 8, 10, '#ffb763') }
      box(0, 330, W, 110, fade(0, 330, 0, 440, '#15182c', '#1f2c2e')); for (let i = 0; i < 16; i++) { const x = ((i * 113 - mid) % 1808 + 1808) % 1808 - 160, h = 90 + (i * 37) % 70; shape([[x - 34, 436], [x - 22, 430 - h * 0.4], [x, 430 - h], [x + 24, 430 - h * 0.42], [x + 36, 436]], i % 2 ? '#12201f' : '#182a28', 0) }
      box(0, 436, W, 240, fade(0, 436, 0, H, '#43415a', '#24223a')); box(0, 436, W, 5, '#a9a6bc'); for (let i = 0; i < 9; i++) { const x = ((i * 210 - go) % 1890 + 1890) % 1890 - 200; shape([[x, 640, 1], [x + 110, 640, 1], [x + 96, 650, 1], [x - 16, 650, 1]], '#e9e3c8', 0) }
      for (let i = 0; i < 5; i++) { const x = ((i * 400 - go) % 2000 + 2000) % 2000 - 200; box(x, 130, 8, 312, '#0e0c18'); box(x - 70, 130, 76, 7, '#0e0c18'); glow(x - 64, 142, 120, 100, '#ffd48aaa'); glow(x - 64, 470, 190, 30, '#ffcf8a66') }
      const sign = 1900 - (age * 620) % 5200; if (sign > -200) { box(sign + 88, 330, 9, 112, '#8d95a5'); rect(sign, 262, 186, 72, '#1e58b8', 3, 6); word('KOMISARIAT', sign + 93, 294, 24, '#fff'); word('2 km →', sign + 93, 322, 22, '#fff') }
      for (let i = 0; i < 26; i++) { const x = ((i * 97 - go * 1.3) % 2500 + 2500) % 2500 - 300; box(x, 446 + (i * 31) % 180, 90, 1.6, 'rgba(235,230,255,.09)') }
      const bob = (a) => sin(this.v * 13 + a) * 1.6; this.squad(g, 330 + sin(this.v * 0.7) * 14, 566 + bob(0), 1.22, b, null, say(this.id), this.v * 14); this.squad(g, 980 + sin(this.v * 0.6 + 1) * 10, 600 + bob(2), 1.5, b, this.id, say(this.id), this.v * 14, { driver: 'P' })
    }); this.grade(g, 0.55)
  }
}
