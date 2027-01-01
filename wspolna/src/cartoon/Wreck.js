// The car that takes the beating: body, glass, doors, lamps, bumpers and wheels
// are separate. Drawn like Car.js: nose to the right, ground at 0, 430 units long.
import { KIND } from './Car.js'
import { shade, loop } from './Figure.js'
import { brush, plate } from './Yard.js'
import { Random, clamp, mix, TAU } from './Motion.js'
const { sin, cos, abs, max, min, exp, PI } = Math, INK = '#120d1c'
const hex = (n) => '#' + n.toString(16).padStart(6, '0')
export function look(m) {
  const kind = m.golf ? 'golf' : m.plate === 'POLICJA' ? 'sedan' : m.wagon ? 'touring' : m.coupe ? 'coupe' : 'compact'
  return { kind, color: m.paint < 0x181818 ? '#2b2f3e' : hex(m.paint), police: m.plate === 'POLICJA', wing: /Maciek|DRYFTEM 0/.test(m.plate), sign: m.plate }
}
// What gives way, and at how many points of 500. 410, 375, 240 and 170 have
// their own sound in smash.js, so the matching part goes at that moment.
export const BREAKS = [[450, 'mirror'], [410, 'bumper'], [396, 'lamp'], [375, 'crack'], [330, 'hub'], [300, 'bumperOff'], [240, 'hood'], [205, 'rear'], [170, 'glass'], [135, 'pipe'], [105, 'flat'], [70, 'door'], [38, 'hoodOff']]

const paint = {
  bumper(g, c) { const { shape, line } = brush(g); shape([[-5, -12, 1], [30, -13], [39, -8], [42, 2], [39, 13, 1], [22, 16], [1, 14, 1], [4, 2]], brush(g).fade(0, -12, 0, 16, shade(c, 0.22), shade(c, -0.1), shade(c, -0.5)), 1.8); line([[2, 0], [40, 1]], '#17151d', 3.2); shape([[20, 5], [31, 4], [30, 11], [21, 11]], '#e8eef6', 1.1) },
  rear(g, c) { const { shape, line } = brush(g); shape([[-36, -10], [-28, -13], [15, -12, 1], [11, 0], [13, 11, 1], [-18, 15], [-32, 12, 1]], brush(g).fade(0, -12, 0, 15, shade(c, 0.12), shade(c, -0.2), shade(c, -0.55)), 1.8); line([[-34, 0], [12, 0]], '#17151d', 3.2) },
  hood(g, c) { const { shape, fade, line } = brush(g); shape([[0, -2, 1], [46, 0], [98, 13], [105, 20, 1], [95, 22, 1], [44, 10], [0, 8, 1]], fade(0, 0, 0, 20, shade(c, 0.35), shade(c, -0.2)), 1.8); line([[8, 5], [44, 7], [92, 17]], shade(c, -0.5), 1.2) },
  mirror(g, c) { brush(g).shape([[-9, -6], [9, -7], [11, 5], [-7, 6]], shade(c, 0.05), 1.5) },
  hub(g) { const { disc, fade } = brush(g); disc(0, 0, 20, fade(-18, -18, 18, 18, '#f4f7fc', '#717a8a'), 1.6); g.strokeStyle = '#3a404e'; g.lineWidth = 3; for (let i = 0; i < 6; i++) { g.rotate(TAU / 6); g.beginPath(); g.moveTo(0, -6); g.lineTo(0, -16); g.stroke() } disc(0, 0, 4, '#d8dee8', 1) },
  pipe(g) { const { rect, fade } = brush(g); rect(-34, -4, 60, 6, fade(0, -4, 0, 3, '#aab2c0', '#4b5160'), 1.4, 3); rect(-12, -9, 40, 16, fade(0, -9, 0, 7, '#c6ccd8', '#5b6271'), 1.6, 7) },
  wheel(g, c, spin = 0) {
    const { disc, fade } = brush(g); disc(0, 0, 32, INK, 0); disc(0, 0, 30, '#26242c', 0); g.strokeStyle = '#4b4753'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 26.5, 3.4, 5.4); g.stroke(); disc(0, 0, 21.5, fade(-20, -20, 20, 20, '#eef3fa', '#666e7e'), 0); disc(0, 0, 18.4, '#15131b', 0)
    g.save(); g.rotate(spin); g.strokeStyle = '#b8c0cc'; g.lineWidth = 3.6; for (let i = 0; i < 5; i++) { g.rotate(TAU / 5); g.beginPath(); g.moveTo(0, -3); g.lineTo(-4, -19); g.moveTo(0, -3); g.lineTo(4, -19); g.stroke() } g.restore(); disc(0, 0, 5, '#dbe1ea', 0)
  },
  door(g, c, w = 112) { const { shape, fade, rect, line } = brush(g); shape([[-w / 2, -34, 1], [w / 2, -36, 1], [w / 2 - 3, 4], [w / 2 - 9, 33, 1], [-w / 2 - 6, 33, 1], [-w / 2 - 1, 2]], fade(0, -36, 0, 34, shade(c, 0.35), c, shade(c, -0.5)), 1.9); rect(-w / 2 + 10, -20, 22, 6, shade(c, -0.35), 1); line([[-w / 2, -4], [w / 2 - 4, -5]], shade(c, 0.4), 1.2); g.globalAlpha = 0.2; shape([[-w / 2 + 1, -26], [w / 2 - 3, -28], [w / 2 - 4, -20], [-w / 2 + 1, -18]], '#fff', 0); g.globalAlpha = 1; line([[-w / 2, 20], [w / 2 - 8, 20]], '#17151d', 4); line([[10, -6], [24, 6], [18, 18]], 'rgba(8,3,18,.6)', 1.6) },
  plate(g, c, sign = '') { const { rect, box, word } = brush(g); rect(-48, -12, 96, 24, '#fff4d6', 2, 4); box(-46, -10, 9, 20, '#2a50b8'); word(sign, 5, 5, min(15, 128 / sign.length + 3), '#17131f') },
  steer(g) { g.lineCap = 'round'; for (const [c, w] of [[INK, 9], ['#3a3846', 5]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, 19, 0, TAU); g.moveTo(-18, 0); g.lineTo(18, 0); g.moveTo(0, 0); g.lineTo(0, 18); g.stroke() } },
  spring(g) { for (const [c, w] of [[INK, 6], ['#d9574a', 3.2]]) { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i <= 8; i++) g.lineTo(i % 2 ? 9 : -9, -22 + i * 5.5); g.stroke() } },
  bolt(g) { const { shape, rect } = brush(g); rect(-2, -2, 4, 13, '#8d95a5', 1); shape([[-6, -7, 1], [6, -7, 1], [7, -2, 1], [-7, -2, 1]], '#c8d0dc', 1.1) },
  wing(g, c) { const { shape } = brush(g); shape([[-30, -5], [30, 1], [28, 6], [-30, 3]], shade(c, -0.2), 1.6) },
}
export function part(g, name, color, extra) { g.lineCap = g.lineJoin = 'round'; paint[name](g, color, extra) }

export class Wreck {
  constructor(model, k = 2) {
    Object.assign(this, look(model)); this.k = k; this.K = KIND[this.kind]; this.T = this.K.tail; this.rng = new Random(model.paint % 9973 + 7); this.gone = {}; this.hits = []; this.d = 0; this.crush = 0; this.kick = 0; this.kv = 0; this.swing = 0; this.sv = 0; this.lid = 0; this.lv = 0; this.age = 0; this.dirty = true
    const n = this.K.door.length; this.doorX = [this.K.door[n - 2], this.K.door[n - 1]]
  }
  release() { if (this.pic) this.pic[0].width = this.pic[0].height = 1; this.pic = null }
  // Everything bends together: nose pushed in, roof pressed, edges uneven.
  bend([x, y, c]) {
    const f = this.d, r = this.crush, n = (a) => sin(a * 0.093 + this.T) * 0.6 + sin(a * 0.21 + 2) * 0.4
    let u = x, v = y
    if (x > 76) { u -= (x - 76) * 0.23 * f; if (y < -62) v += (n(x) * 7 + (x - 76) * 0.05) * f }
    if (y < -96) { const s = clamp((x + 60) / 110); v += (-96 - y) * (0.42 * max(0, f - 0.25) * (0.35 + 0.65 * s) + 0.62 * r); u += n(y * 5) * 5 * f }
    v += n(x * 1.7 + y) * 4.6 * f * clamp(-y / 60) + n(x) * r * 7 * clamp(-y / 60)
    for (const h of this.hits) { const a = x - h.x, b = y - h.y, w = exp(-(a * a + b * b) / 620) * h.p; u -= w * 5; v += w * 4 }
    return [u, v, c]
  }
  at(name) { const [a, b] = this.doorX, p = { bumper: [178, -36], hood: [98, -91], mirror: [70, -91], lamp: [196, -65], rear: [this.T + 26, -37], door: [(a + b) / 2, -56], pipe: [this.T + 50, -14], front: [135, -31], back: [-135, -31], glass: [20, -112], glass2: [-90, -110], wing: [this.T + 16, -116], plate: [212, -42] }[name]; return this.bend(p) }
  hit(x, y, power) { this.hits.push({ x: x + this.rng.between(-16, 12), y: y + this.rng.between(-9, 14), p: power, a: this.rng.next() * 6 }); if (this.hits.length > 26) this.hits.splice(1, 1); this.kv += 7 * power; this.sv += 9 * power; this.lv += this.gone.hood ? 6 * power : 0; this.dirty = true }
  set(name) { this.gone[name] = true; this.dirty = true }
  step(dt) {
    for (let n = max(1, Math.ceil(dt * 120)), h = dt / n; n--;) {
      this.kv += h * (-420 * this.kick - 17 * this.kv); this.kick += h * this.kv; this.sv += h * (-130 * this.swing - 4 * this.sv); this.swing += h * this.sv
      const open = this.gone.hood ? 0.62 : 0; this.lv += h * (150 * (open - this.lid) - 7 * this.lv); this.lid = max(0, this.lid + h * this.lv)
    }
    this.age += dt
  }

  body() {
    this.pic ??= plate(560, 210, this.k); const [c, g] = this.pic, { T, K, gone, color, d } = this
    g.setTransform(this.k, 0, 0, this.k, 0, 0); g.clearRect(0, 0, 560, 210); g.translate(280, 196); g.lineCap = g.lineJoin = 'round'
    const { shape, fade, line, box, disc, rect } = brush(g), B = (p) => loop(p.map((q) => this.bend(q))), P = (...p) => p.map((q) => this.bend(q)), dirt = shade(color, -0.35)
    // Engine bay and chassis behind the panels
    shape(B([[84, -88, 1], [140, -86], [196, -68], [204, -30, 1], [181, -28, 1], [172, -58], [135, -74], [100, -62, 1]]), '#1b1a24', 1.6)
    if (gone.hood) { shape(B([[104, -86], [150, -86], [178, -76], [178, -50], [104, -50]]), fade(0, -88, 0, -50, '#8d96a6', '#3b4050'), 1.4); for (let i = 0; i < 4; i++) line(P([112 + i * 14, -86], [118 + i * 14, -94], [150, -84]), i % 2 ? '#c5402f' : '#17151d', 2.6); const [x, y] = this.bend([166, -78]); disc(x, y, 8, '#c9a37a', 1.3) }
    if (this.wing && !gone.rear) { shape(P([T + 8, -92, 1], [T + 20, -92, 1], [T + 14, -114, 1], [T + 4, -114, 1]), '#15151d', 1.4); shape(P([T - 14, -121], [T + 44, -115], [T + 42, -110], [T - 14, -114]), shade(color, -0.2), 1.6) }
    // Cabin with seats behind the glass
    const top = B([...K.roof, [84, -84, 1], [T + 10, -84, 1]]); shape(top, fade(-0, -140, 0, -86, shade(color, 0.3), color, shade(color, -0.2)), 2.2)
    if (K.rails) line(P([-178, -139], [-90, -146], [2, -143]), INK, 4)
    K.glass.forEach((p, i) => {
      const w = B(p); shape(w, '#0c0d18', 1.6); g.save(); g.clip(w)
      const x = p[0][0]; for (const v of [x + 30, x + 78]) shape(B([[v, -88], [v - 5, -108], [v, -121], [v + 14, -121], [v + 20, -108], [v + 24, -88]]), '#3a3448', 1.2); if (i === K.glass.length - 1) line(P([46, -92], [38, -106]), '#4a465a', 3)
      const broken = gone.glass || (gone.crack && i === K.glass.length - 1 && d > 0.5)
      if (!broken) {
        g.globalAlpha = 0.78; g.fillStyle = fade(0, -132, 0, -90, '#22384f', '#5a8098', '#1a2636'); g.fill(w); g.globalAlpha = 0.34; shape(B([[x + 22, -90, 1], [x + 52, -134, 1], [x + 68, -134, 1], [x + 38, -90, 1]]), '#dff3ff', 0); g.globalAlpha = 1
        if (gone.crack || (d > 0.45)) { const [cx, cy] = this.bend([p[2][0] * 0.6 + p[0][0] * 0.4, -112]); for (let j = 0; j < 11; j++) { const a = j * 0.58 + i, l = 18 + (j * 37) % 46; line([[cx, cy], [cx + cos(a) * l * 0.5 + 3, cy + sin(a) * l * 0.4], [cx + cos(a + 0.12) * l, cy + sin(a + 0.12) * l]], 'rgba(226,246,255,.85)', 1.1) } for (const q of [7, 15, 25]) { g.strokeStyle = 'rgba(226,246,255,.55)'; g.lineWidth = 0.9; g.beginPath(); for (let j = 0; j <= 10; j++) g.lineTo(cx + cos(j * 0.63) * q * (1 + 0.2 * sin(j * 5)), cy + sin(j * 0.63) * q); g.stroke() } }
      } else {
        // Teeth of glass left in the frame
        const n = p.length; g.globalAlpha = 0.9; for (let e = 0; e < n; e++) { const a = this.bend(p[e]), b = this.bend(p[(e + 1) % n]), mx = this.bend([(p[0][0] + p[2][0]) / 2 + 12, -108]); for (let j = 0; j < 4; j++) { const u = (j + 0.2) / 4, v = (j + 0.95) / 4, q = 0.16 + 0.24 * abs(sin(j * 7 + e * 3)); g.fillStyle = j % 2 ? '#a9d4e6' : '#7fb0c8'; g.beginPath(); g.moveTo(mix(a[0], b[0], u), mix(a[1], b[1], u)); g.lineTo(mix(a[0], b[0], v), mix(a[1], b[1], v)); g.lineTo(mix(mix(a[0], b[0], (u + v) / 2), mx[0], q), mix(mix(a[1], b[1], (u + v) / 2), mx[1], q)); g.fill() } } g.globalAlpha = 1
      }
      g.restore()
    })
    // One lower body with the arches cut in
    const arch = (x, a, b) => Array.from({ length: 7 }, (_, i) => { const u = mix(a, b, i / 6); return [x + cos(u) * 41, -31 - sin(u) * 41] })
    const nose = gone.hood ? [[104, -90], [112, -76], [186, -62], [200, -58]] : [[84, -92], [140, -89], [200, -74], [212, -60]]
    const low = B([[T + 5, -86], [T + 60, -93], [0, -95], ...nose, [gone.bumperOff ? 196 : 214, -40], [gone.bumperOff ? 190 : 210, -22], [186, -18], [176, -18, 1], ...arch(135, -0.25, PI + 0.25), [94, -17, 1], [-94, -16, 1], ...arch(-135, -0.25, PI + 0.25), [-176, -18, 1], [max(T + 14, -196), -20], [T + (gone.rear ? 14 : 4), -30], [T - (gone.rear ? -10 : 3), -56]])
    shape(low, fade(0, -96, 0, -14, shade(color, 0.42), shade(color, 0.05), color, shade(color, -0.45), shade(color, -0.62)), 2.4)
    g.save(); g.clip(low); g.globalAlpha = 0.5; line(P([T, -79], [0, -86], [205, -74]), shade(color, 0.6), 2.2); g.globalAlpha = 0.24; shape(P([T - 10, -56], [-60, -61], [90, -58], [230, -52], [230, -46], [80, -49], [-60, -52], [T - 10, -48]), '#fff', 0); g.globalAlpha = 1
    if (this.police) { line(P([-300, -54], [-60, -56], [90, -54], [230, -50]), '#1556b8', 22); line(P([-300, -67], [-60, -69], [90, -67], [230, -62]), '#dcf23c', 3.4) }
    line(P([-300, -36], [0, -37], [230, -36]), '#17151d', 5); g.fillStyle = '#17151d'; g.fillRect(-300, -22, 600, 14)
    // Blows: hollow, bright rim, creases and bare metal
    for (const h of this.hits) {
      const [x, y] = this.bend([h.x, h.y]), r = 9 + 11 * h.p, q = g.createRadialGradient(x + 3, y - 3, 1, x, y, r); q.addColorStop(0, 'rgba(6,2,16,.62)'); q.addColorStop(0.7, 'rgba(6,2,16,.3)'); q.addColorStop(1, 'rgba(6,2,16,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2)
      g.strokeStyle = shade(color, 0.6); g.globalAlpha = 0.7; g.lineWidth = 1.7; g.beginPath(); g.arc(x, y, r * 0.8, 0.5, 2.5); g.stroke(); for (let i = 0; i < 3; i++) { const a = h.a + i * 2.1; line([[x + cos(a) * 3, y + sin(a) * 3], [x + cos(a + 0.2) * r * 0.7, y + sin(a + 0.2) * r * 0.6], [x + cos(a) * r * 1.3, y + sin(a) * r * 1.1]], i ? 'rgba(8,3,18,.75)' : '#d9dee6', i ? 1.5 : 1.1) } g.globalAlpha = 1
    }
    if (d > 0.4) { const q = g.createRadialGradient(170, -70, 4, 170, -66, 90); q.addColorStop(0, `rgba(8,4,12,${min(0.75, d * 0.8)})`); q.addColorStop(1, 'rgba(8,4,12,0)'); g.fillStyle = q; g.fillRect(70, -170, 180, 170) }
    g.restore()
    for (const x of K.door.slice(0, -1)) { line(P([x, -90], [x - 2, -56], [x - 8, -22]), 'rgba(8,4,16,.75)', 1.7); shape(P([x + 10, -74], [x + 32, -75], [x + 32, -69], [x + 10, -69]), shade(color, -0.3), 0.9) }
    line(P([K.door.at(-1), -90], [K.door.at(-1) - 2, -56], [K.door.at(-1) - 8, -22]), 'rgba(8,4,16,.75)', 1.7)
    if (gone.door) { const [a, b] = this.doorX, hole = B([[a, -92], [b, -92], [b - 4, -52], [b - 8, -23], [a - 7, -23], [a - 2, -56]]); shape(hole, fade(0, -92, 0, -22, '#151320', '#2a2433'), 2); g.save(); g.clip(hole); shape(B([[a + 14, -24], [a + 8, -92], [a + 24, -96], [a + 32, -52], [a + 66, -48], [a + 68, -30]]), '#574a63', 1.5); line(P([b - 26, -84], [b - 14, -60]), '#4a465a', 4); box(a - 20, -31, 190, 4, '#8d95a5'); g.restore() }
    if (!gone.hood) line(P([98, -89], [150, -85], [197, -73]), 'rgba(8,4,16,.55)', 1.5)
    // Lamps
    shape(P([T - 1, -78, 1], [T + 32, -80, 1], [T + 32, -59, 1], [T - 2, -58, 1]), gone.rear ? '#3a1016' : fade(0, -80, 0, -58, '#ff6a4a', '#b3121c'), 1.3); if (gone.rear) line(P([T + 4, -76], [T + 16, -66], [T + 10, -60]), '#ffb0a0', 1.2)
    shape(P([183, -74], [203, -69], [210, -56], [186, -58]), gone.lamp ? '#15131c' : '#e8f1f8', 1.4); if (gone.lamp) { line(P([190, -66], [201, -52], [198, -44]), '#d8442f', 1.6); line(P([194, -64], [208, -55]), '#cfd6e0', 1.4) } else if (d > 0.1) line(P([186, -70], [196, -64], [206, -60]), '#5a6474', 1.2)
    if (gone.bumperOff) line(P([196, -44], [204, -36], [197, -27]), '#8d95a5', 4); if (gone.rear) line(P([T + 16, -42], [T + 6, -36], [T + 14, -26]), '#8d95a5', 4)
    this.dirty = false
  }

  // Drawn at the place of the car; `t` moves only what hangs loose.
  draw(g, t) {
    const { gone, color } = this; if (this.dirty) this.body()
    g.save(); g.lineCap = g.lineJoin = 'round'
    const s = g.createRadialGradient(0, 0, 10, 0, 0, 235); s.addColorStop(0, 'rgba(2,2,12,.8)'); s.addColorStop(0.75, 'rgba(2,2,12,.55)'); s.addColorStop(1, 'rgba(2,2,12,0)'); g.save(); g.scale(1, 0.09); g.fillStyle = s; g.fillRect(-250, -250, 500, 500); g.restore()
    const sag = gone.wheels ? 23 : 0, flat = gone.flat && !gone.wheels ? 0.045 : 0, hang = (name, a, turn) => { const [x, y] = this.at(a); g.save(); g.translate(x, y); g.rotate(turn); part(g, name, color); g.restore() }
    for (const [n, x] of [['back', -135], ['front', 135]]) { g.fillStyle = '#08070d'; g.beginPath(); g.arc(this.at(n)[0], -27 + sag * 0.7, 37, PI, 0); g.fill(); if (!gone.wheels) { g.save(); g.translate(this.at(n)[0], -31 + (n === 'front' && gone.flat ? 5 : 0)); if (n === 'front' && gone.flat) { g.scale(1.07, 0.86) } part(g, 'wheel', color, 0.3); if (n === 'front' && !gone.hub) { g.scale(0.92, 0.92); part(g, 'hub') } g.restore() } }
    g.save(); g.translate(-190, 0); g.rotate(flat); g.translate(190, sag); g.scale(1 + 0.012 * this.kick, 1 - 0.02 * this.kick); g.rotate(0.006 * this.kick)
    g.drawImage(this.pic[0], -280, -196, 560, 210)
    if (gone.hood && !gone.hoodOff) hang('hood', 'hood', -this.lid)
    if (!gone.bumperOff) hang('bumper', 'bumper', gone.bumper ? 0.42 + this.swing * 0.12 : 0)
    if (!gone.rear) hang('rear', 'rear', 0)
    if (!gone.pipe) { const [x, y] = this.at('pipe'); g.save(); g.translate(x, y + 5); g.scale(0.7, 0.7); part(g, 'pipe'); g.restore() }
    if (gone.mirror) { if (!gone.door) { const [x, y] = this.at('mirror'), a = 0.25 * this.swing; g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = INK; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 20); g.stroke(); g.translate(0, 24); g.rotate(1.1 + a); part(g, 'mirror', color); g.restore() } } else hang('mirror', 'mirror', 0)
    if (this.police && !gone.glass) { const { rect } = brush(g), [x, y] = this.bend([-16, -138]); for (const [d, a, b] of [[-26, '#2f7bff', '#9fd0ff'], [2, '#f23546', '#ffc0c0']]) rect(x + d, y - 13, 25, 11, sin(t * 9) * d > 0 ? b : a, 1.3, 3) }
    g.restore(); g.restore()
  }
  // Words go on last, so that a mirrored car can still be read.
  text(g, dir) { if (this.gone.door || this.gone.wheels) return; const [x, y] = this.at('door'); g.save(); g.translate(x, y + 8); g.rotate(0.05 * this.d); g.scale(dir, 1); g.font = 'italic 900 19px Arial'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = 'rgba(12,6,20,.55)'; const w = this.police ? 'POLICJA' : '#DRYFTEM'; g.strokeText(w, 0, 0); g.fillStyle = '#fff'; g.fillText(w, 0, 0); g.restore() }
}
