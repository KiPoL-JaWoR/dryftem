// "U Ziomka": the yard in front of the garage, the inside of the workshop behind
// the talking heads, and the camera. The dialogue, its order and the sound stay
// in workshop.js; this file only shows them.
import { Puppet, shade, loop } from './Figure.js'
import { car, lettering } from './Car.js'
import { Random, ease, clamp, mix, TAU } from './Motion.js'
const W = 1440, H = 810, INK = '#120d1c', { sin, cos, abs, floor, max, min } = Math
const PLACE = { S: [628, 612, 1], U: [806, 614, -1], A: [1118, 640, -1], Z: [466, 680, 1], M: [972, 682, -1], W: [292, 690, 1] }
const SIZE = 1.42

export function brush(g) {
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h) }
  const fade = (x0, y0, x1, y1, ...c) => { const q = g.createLinearGradient(x0, y0, x1, y1); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q }
  const glow = (x, y, rx, ry, c, a = 1) => { g.save(); g.translate(x, y); g.scale(rx, ry); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, c); q.addColorStop(1, c.slice(0, 7) + '00'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore() }
  const dark = (x, y, rx, ry, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(3,3,14,${a})`); q.addColorStop(1, 'rgba(3,3,14,0)'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore() }
  const shape = (pts, f, ink = 1.5) => { const p = pts instanceof Path2D ? pts : loop(pts); if (ink) { g.strokeStyle = INK; g.lineWidth = ink * 2; g.lineJoin = 'round'; g.stroke(p) } g.fillStyle = f; g.fill(p); return p }
  const rect = (x, y, w, h, f, ink = 1.5, r = 2) => { const p = new Path2D(); p.roundRect ? p.roundRect(x, y, w, h, r) : p.rect(x, y, w, h); return shape(p, f, ink) }
  const line = (pts, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(loop(pts, false)) }
  const disc = (x, y, r, f, ink = 1.5) => { const p = new Path2D(); p.arc(x, y, r, 0, TAU); return shape(p, f, ink) }
  return { box, fade, glow, dark, shape, rect, line, disc, word: (s, x, y, size, c, align = 'center') => { g.font = `italic 900 ${size}px Arial`; g.textAlign = align; g.fillStyle = c; g.fillText(s, x, y) } }
}
export const plate = (w, h, k) => { const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const g = c.getContext('2d'); g.scale(k, k); return [c, g] }

// ---- Things of a workshop, used in the yard and inside ----
export function tyre(g, x, y, r) {
  const { disc } = brush(g), q = g.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.2, x, y, r); q.addColorStop(0, '#4a4854'); q.addColorStop(1, '#16141c')
  disc(x, y, r, q, 1.8); g.strokeStyle = '#5a5866'; g.lineWidth = 1.2; g.setLineDash([3, 4]); g.beginPath(); g.arc(x, y, r * 0.92, 0, TAU); g.stroke(); g.setLineDash([])
  disc(x, y, r * 0.6, brush(g).fade(x - r, y - r, x + r, y + r, '#dfe6ef', '#69707f')); disc(x, y, r * 0.5, '#191722', 0)
  g.strokeStyle = '#aeb7c4'; g.lineWidth = r * 0.12; for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - 0.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + cos(a) * r * 0.54, y + sin(a) * r * 0.54); g.stroke() } disc(x, y, r * 0.13, '#cfd6e0', 1)
}
export function stack(g, x, y, n, r = 34) {
  const { rect, line, fade } = brush(g)
  for (let i = 0; i < n; i++) { const v = y - 17 * (i + 1), d = (i * 7) % 5 - 2; rect(x - r + d, v, r * 2, 16.5, fade(x - r, 0, x + r, 0, '#17151d', '#4a4754', '#201d28'), 1.6, 7); for (let j = -4; j <= 4; j++) line([[x + d + j * r * 0.21, v + 4], [x + d + j * r * 0.21 + 2, v + 12]], '#0e0c13', 1.4) }
  g.save(); g.translate(x, y - 17 * n); g.scale(1, 0.28); g.fillStyle = '#35323e'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.fillStyle = '#0c0a12'; g.beginPath(); g.arc(0, 0, r * 0.6, 0, TAU); g.fill(); g.restore()
}
export function wrench(g, x, y, len, a, c = '#c3ccd8') {
  g.save(); g.translate(x, y); g.rotate(a); const { shape, fade } = brush(g), w = len * 0.05
  shape([[-w, -len * 0.4], [-w * 3, -len * 0.45], [-w * 2.8, -len * 0.55, 1], [-w, -len * 0.5, 1], [w, -len * 0.5, 1], [w * 2.8, -len * 0.55, 1], [w * 3, -len * 0.45], [w, -len * 0.4], [w, len * 0.4], [w * 2.2, len * 0.46], [0, len * 0.54], [-w * 2.2, len * 0.46], [-w, len * 0.4]], fade(-w * 2, 0, w * 2, 0, shade(c, 0.4), shade(c, -0.35)), 1.1); g.restore()
}
export function engine(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); const { rect, disc, line, fade, shape } = brush(g)
  shape([[-60, -38], [-52, -62], [50, -62], [62, -40], [54, 14], [30, 30], [-34, 30], [-58, 10]], fade(0, -60, 0, 30, '#8d96a6', '#3b4050'))
  rect(-50, -78, 100, 20, fade(0, -78, 0, -58, '#d64a36', '#7d1f1c')); for (let i = 0; i < 6; i++) { rect(-46 + i * 16, -86, 9, 10, '#2a2d38', 1); line([[-42 + i * 16, -84], [-30 + i * 11, -96], [10 + i * 6, -92]], '#1a1a22', 2.4) }
  for (let i = 0; i < 4; i++) shape([[-52 + i * 24, -34], [-38 + i * 24, -36], [-36 + i * 24, -8], [-48 + i * 24, 2]], fade(0, -36, 0, 0, '#c9a37a', '#7c5a44'), 1.2)
  disc(56, -20, 20, fade(40, -40, 74, 0, '#a5aebd', '#474d5c')); disc(56, -20, 7, '#1c1a24', 1); line([[56, -40], [82, -30], [72, 6], [44, 8]], '#15141b', 4); g.restore()
}
export function pegboard(g, x, y, w, h, seed) {
  const { rect, box, fade, line } = brush(g), r = new Random(seed)
  rect(x, y, w, h, fade(0, y, 0, y + h, '#8a6a48', '#5b4231'), 2); g.fillStyle = 'rgba(20,8,16,.4)'; for (let a = x + 8; a < x + w; a += 13) for (let b = y + 8; b < y + h; b += 13) g.fillRect(a, b, 2.2, 2.2)
  for (let i = 0; i * 21 < w - 40; i++) wrench(g, x + 20 + i * 21, y + 44 + (i % 2) * 2, 64 - (i % 7) * 6, 0.02 * (r.next() - 0.5))
  for (let i = 0; i * 46 < w - 60; i++) {
    const a = x + 28 + i * 46, b = y + h - 74
    if (i % 4 === 0) { box(a - 3, b, 6, 46, '#a5703a'); rect(a - 16, b - 10, 32, 15, fade(0, b - 10, 0, b + 6, '#8f98a8', '#4a505e'), 1.2) } else if (i % 4 === 1) { rect(a - 5, b + 16, 10, 28, r.next() < 0.5 ? '#d8432f' : '#e2a52b', 1.2, 4); box(a - 1.6, b - 12, 3.2, 28, '#c8d0da') } else if (i % 4 === 2) { line([[a - 9, b - 8], [a, b + 12], [a - 8, b + 42]], '#c3402f', 6); line([[a + 9, b - 8], [a, b + 12], [a + 8, b + 42]], '#c3402f', 6); line([[a - 5, b - 12], [a, b + 8], [a + 5, b - 12]], '#aab3c0', 4) } else { rect(a - 15, b + 2, 30, 24, '#e8b13a', 1.2, 4); rect(a - 6, b + 22, 12, 26, '#25222c', 1.2, 4); box(a + 15, b + 10, 16, 5, '#9aa3b0') }
  }
}
export function shelf(g, x, y, w, rows, seed) {
  const { rect, box, fade, disc } = brush(g), r = new Random(seed), gap = 62
  box(x - 6, y - 40, 7, rows * gap + 20, '#2a3042'); box(x + w - 1, y - 40, 7, rows * gap + 20, '#2a3042')
  for (let j = 0; j < rows; j++) {
    const v = y + j * gap
    for (let a = x + 4; a < x + w - 22;) {
      const n = r.next(), c = r.pick(['#c23a30', '#2e6f8e', '#d8a02c', '#3b7a55', '#6b4a86', '#c9c2b4', '#39415a'])
      if (n < 0.45) { const q = 16 + r.next() * 8, z = 22 + r.next() * 14; rect(a, v - z, q, z, fade(a, 0, a + q, 0, shade(c, 0.18), c, shade(c, -0.4)), 1.1, 2); box(a + 1, v - z * 0.7, q - 2, z * 0.3, '#f3ead2'); a += q + 4 } else if (n < 0.62) { rect(a, v - 20, 34, 20, shade('#a87a4a', -r.next() * 0.3), 1.1); box(a + 12, v - 20, 9, 20, 'rgba(230,205,150,.5)'); a += 38 } else if (n < 0.75) { disc(a + 14, v - 13, 13, fade(a, 0, a + 28, 0, '#c9d1dc', '#5b6270'), 1.1); disc(a + 14, v - 13, 5, '#1a1822', 0.8); a += 32 } else { rect(a, v - 34, 11, 34, fade(a, 0, a + 11, 0, shade(c, 0.25), shade(c, -0.35)), 1.1, 3); rect(a + 3, v - 40, 5, 7, '#1c1a22', 0.8); a += 15 }
    }
    rect(x - 8, v, w + 14, 7, fade(0, v, 0, v + 7, '#5a6480', '#262c3e'), 1.3); g.fillStyle = 'rgba(4,2,14,.35)'; g.fillRect(x, v + 7, w, 9)
  }
}
export function poster(g, x, y, w, h, a, kind) {
  g.save(); g.translate(x, y); g.rotate(a); const { rect, box, word, fade } = brush(g)
  rect(0, 0, w, h, fade(0, 0, 0, h, ...[['#f28a3c', '#7a1f4a'], ['#e9ddc1', '#c9b78e'], ['#1f5f78', '#0f2440']][kind]), 1.4, 1)
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip()
  if (kind === 0) { word('#DRYFTEM', w / 2, h * 0.2, w * 0.17, '#fff3d8'); g.translate(w / 2, h * 0.8); g.rotate(-0.08); g.scale(w / 470, w / 470); car(g, { kind: 'compact', color: '#1d1f2a' }) } else if (kind === 1) { word('GRUDZIEŃ', w / 2, h * 0.17, w * 0.15, '#a3271f'); for (let i = 0; i < 31; i++) word(i + 1, w * 0.14 + (i % 7) * w * 0.12, h * 0.34 + floor(i / 7) * h * 0.13, w * 0.075, i % 7 === 6 ? '#a3271f' : '#2c2430') } else { word('TOR', w / 2, h * 0.26, w * 0.24, '#ffcb5c'); word('ASPAL', w / 2, h * 0.46, w * 0.26, '#fff'); g.strokeStyle = '#ffcb5c'; g.lineWidth = w * 0.035; g.beginPath(); g.ellipse(w / 2, h * 0.72, w * 0.3, h * 0.13, 0.2, 0, TAU); g.stroke() }
  g.restore(); box(w / 2 - 9, -5, 18, 9, 'rgba(240,230,190,.7)'); g.restore()
}
export function bench(g, x, y, w) {
  const { rect, fade, box, line, disc } = brush(g)
  for (const a of [x + 14, x + w - 30]) rect(a, y, 18, 104, fade(a, 0, a + 18, 0, '#3e465c', '#1f2434'))
  rect(x + 40, y + 12, 150, 92, fade(0, y, 0, y + 104, '#c0392d', '#6d1a1c')); for (let i = 0; i < 4; i++) { box(x + 44, y + 32 + i * 21, 142, 1.8, INK); rect(x + 92, y + 20 + i * 21, 46, 5, '#d7dde6', 0.8, 2) }
  rect(x, y - 12, w, 17, fade(0, y - 12, 0, y + 5, '#b57d48', '#6b4327')); for (let i = 0; i < 9; i++) line([[x + 10 + i * w / 9, y - 8], [x + 30 + i * w / 9, y - 7]], 'rgba(60,30,20,.6)', 1.1)
  // Vice, mug, lamp, papers
  rect(x + w - 88, y - 34, 40, 23, fade(0, y - 34, 0, y - 11, '#5a80a8', '#283c56')); rect(x + w - 50, y - 38, 13, 26, '#3c5878'); line([[x + w - 36, y - 25], [x + w - 16, y - 25]], '#aab3c0', 4); rect(x + 212, y - 33, 17, 21, '#e8e2d2', 1.1, 3); disc(x + 232, y - 22, 5, 'rgba(0,0,0,0)', 1); rect(x + 246, y - 16, 40, 4, '#efe7cf', 0.8)
}
export function sign(g, logo, x, y, w, h) {
  const { rect, fade, word, box } = brush(g)
  rect(x, y, w, h, fade(0, y, 0, y + h, '#20263a', '#0c1020'), 2.4, 8); g.strokeStyle = '#ffb347'; g.lineWidth = 2; g.strokeRect(x + 6, y + 6, w - 12, h - 12)
  if (logo.complete && logo.naturalWidth) { g.save(); g.beginPath(); g.arc(x + h / 2 + 4, y + h / 2, h * 0.4, 0, TAU); g.clip(); g.drawImage(logo, x + h * 0.1 + 4, y + h * 0.1, h * 0.8, h * 0.8); g.restore() }
  g.save(); g.shadowColor = '#ff8a3c'; g.shadowBlur = 14; word('Classic Customs Garage', x + (w + h) / 2 - 4, y + h * 0.55, (w - h) * 0.07, '#fff7ea'); word('Custom made 🤘', x + (w + h) / 2, y + h * 0.84, h * 0.23, '#ffbd60'); g.restore()
}
export function inside(g, logo, seed, w = 2100, h = 900) {
  const { box, rect, fade, glow, dark, line, word, disc } = brush(g), r = new Random(seed)
  box(0, 0, w, h, fade(0, 0, 0, h, '#2a3650', '#4a4654', '#2a2634'))
  // Brick wall with old paint
  for (let y = 0, j = 0; y < 610; y += 19, j++) for (let x = -(j % 2) * 24; x < w; x += 48) { const n = r.next(); g.globalAlpha = 0.45; box(x, y, 46, 17, n < 0.3 ? '#4f4560' : n < 0.62 ? '#3d4664' : '#5c4c5a'); g.globalAlpha = 0.25; box(x, y, 46, 2, '#aab0cc') } g.globalAlpha = 1
  box(0, 392, w, 218, fade(0, 392, 0, 610, 'rgba(34,92,98,.78)', 'rgba(17,48,62,.92)')); box(0, 388, w, 6, '#d99a3a')
  for (let i = 0; i < 40; i++) dark(r.next() * w, r.next() * 600, 30 + r.next() * 90, 20 + r.next() * 60, 0.22)
  // Floor
  box(0, 610, w, h - 610, fade(0, 610, 0, h, '#4b4a58', '#1d1b28')); for (let i = 0; i < 700; i++) box(r.next() * w, 612 + r.next() * 290, 2 + r.next() * 16, 1.4, r.next() < 0.5 ? 'rgba(0,0,0,.18)' : 'rgba(220,214,235,.08)'); for (let i = 0; i < 8; i++) line([[i * 290, 612], [i * 290 - 120, h]], 'rgba(8,4,16,.5)', 2.4)
  // Steel beams and lamps
  for (const x of [28, 700, 1396, 2050]) { box(x, 0, 26, 622, fade(x, 0, x + 26, 0, '#e06a3a', '#a8412a', '#6a2320')); g.save(); g.beginPath(); g.rect(x, 470, 26, 150); g.clip(); for (let i = 0; i < 9; i++) line([[x - 10, 480 + i * 22], [x + 36, 460 + i * 22]], i % 2 ? '#16131c' : '#ffc23c', 10); g.restore() }
  // Window to the yard
  rect(1450, 96, 250, 190, fade(0, 96, 0, 286, '#20264e', '#b8586a'), 4); for (let i = 0; i < 9; i++) box(1452 + i * 28, 236 - (i * 37) % 40, 26, 60, '#171a30'); for (const x of [1533, 1616]) box(x, 96, 6, 190, '#2b2433'); box(1450, 188, 250, 6, '#2b2433')
  pegboard(g, 90, 118, 470, 232, seed + 3); shelf(g, 772, 130, 420, 4, seed + 9); poster(g, 1236, 110, 122, 166, -0.03, 0); poster(g, 1242, 300, 96, 118, 0.04, 1); poster(g, 588, 150, 92, 122, 0.05, 2); poster(g, 1760, 130, 130, 178, 0.03, 0)
  shelf(g, 1920, 150, 170, 5, seed + 5); bench(g, 110, 512, 470); bench(g, 1420, 512, 360)
  // Engine on the hoist, tyres on the rack
  line([[1010, 0], [1010, 380]], '#1a1822', 7); line([[1010, 0], [1010, 380]], '#8d95a6', 2.4); line([[960, 470], [1010, 384], [1064, 470]], '#8d95a6', 3); engine(g, 1010, 545, 1.35)
  for (let i = 0; i < 4; i++) tyre(g, 1180 + i * 58, 575, 33); stack(g, 1830, 622, 6, 44); sign(g, logo, 700, 14, 560, 82)
  for (const x of [330, 1010, 1690]) { rect(x - 130, 6, 260, 10, '#fff6da', 1.4, 4); glow(x, 14, 420, 300, '#ffd9966e'); glow(x, 14, 150, 60, '#fff0c8a0') }
  dark(w / 2, h + 60, w * 0.7, 230, 0.6)
}
// Out of focus: made smaller in steps, then stretched. No filters, works everywhere.
export function soften(c, amount) {
  let a = c
  for (let k = 1; k < amount; k *= 2) { const b = document.createElement('canvas'); b.width = max(2, a.width >> 1); b.height = max(2, a.height >> 1); const g = b.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(a, 0, 0, b.width, b.height); a = b }
  return a
}

export class Yard {
  constructor({ logo, exhaust }) { this.logo = logo; this.exhaust = exhaust; this.k = 1; this.most = 1.5; this.slow = 0; this.people = new Map(); this.last = ''; this.sparks = new Random(77) }
  who(id) { if (!this.people.has(id)) this.people.set(id, new Puppet(id)); return this.people.get(id) }
  // Pictures of the scene live only as long as the scene is open.
  release() { for (const c of [this.back, this.front, this.room]) if (c) c.width = c.height = 1; this.back = this.front = this.room = null; this.people.clear(); this.voice = null }
  refresh() { this.back = this.room = null }
  fit(canvas) {
    const r = canvas.getBoundingClientRect(), need = (getComputedStyle(canvas).objectFit === 'cover' ? max : min)(r.width / W, r.height / H) * min(devicePixelRatio || 1, 2), k = clamp(Math.ceil(need * 4) / 4, 1, this.most)
    if (canvas.width !== W * k) { canvas.width = W * k; canvas.height = H * k; if (this.k !== k) this.refresh(); this.k = k }
    canvas.getContext('2d').setTransform(k, 0, 0, k, 0, 0)
  }

  // A device that cannot keep up gets fewer points, then fewer pictures.
  pace(gap) {
    if (gap > 200) return
    this.slow += (gap - this.slow) * 0.03
    if (this.slow > 24 && this.most > 1) { this.most = this.most > 1.25 ? 1.25 : 1; this.slow = 12 }
  }
  get heavy() { return this.most === 1 && this.slow > 24 }

  outside() {
    const [c, g] = plate(W, H, this.k), { box, fade, glow, dark, rect, line, word, shape, disc } = brush(g), r = new Random(11)
    // 1. sky, moon, clouds   2. town, woods, wires
    box(0, 0, W, 470, fade(0, 0, 0, 420, '#070d2a', '#2a2358', '#8f3f68', '#f08a5c'))
    for (let i = 0; i < 230; i++) { g.globalAlpha = r.between(0.2, 0.9); disc(r.next() * W, r.next() * 250, r.between(0.5, 1.5), '#fff', 0) } g.globalAlpha = 1
    for (let i = 0; i < 13; i++) { const x = r.next() * W, y = r.between(150, 330); g.globalAlpha = 0.3; shape([[x - 150, y + 5], [x - 60, y - 7], [x + 10, y - 13], [x + 90, y - 6], [x + 190, y + 4], [x + 40, y + 9]], fade(0, y - 13, 0, y + 9, '#d9688a', '#5a3570'), 0) } g.globalAlpha = 1
    glow(1330, 92, 190, 190, '#ffdca088'); disc(1330, 92, 36, '#fff0cc', 0); g.globalAlpha = 0.25; disc(1320, 84, 8, '#c9a878', 0); disc(1342, 100, 5, '#c9a878', 0); g.globalAlpha = 1
    for (let x = -10; x < W; x += 58) { const h = r.between(50, 135); box(x, 410 - h, 54, h + 40, '#241d42'); for (let a = 0; a < 3; a++) for (let b = 0; b < h / 19 - 1; b++) if (r.next() < 0.45) box(x + 7 + a * 16, 418 - h + b * 19, 8, 10, r.next() < 0.7 ? '#ffb763' : '#8fb7e8') }
    for (let x = -20; x < W; x += 17) { const h = r.between(20, 52); shape([[x - 14, 420], [x - 8, 414 - h * 0.6], [x, 412 - h], [x + 9, 414 - h * 0.6], [x + 14, 420]], '#17142c', 0) }
    for (const x of [52, 1396]) { box(x, 128, 9, 300, '#100c1c'); box(x - 34, 146, 77, 6, '#100c1c'); for (const d of [-30, 0, 30]) box(x + d + 2, 138, 4, 9, '#8d95a6') } for (const d of [-28, 4, 36]) { line([[-60, 170 + d * 0.3], [52 + d, 141], [380, 196], [724, 214], [1060, 196], [1396 + d, 141], [1520, 170]], '#0d0a18', 1.7) }
    // 3. the garage
    box(120, 106, 1116, 324, fade(0, 106, 0, 430, '#46536e', '#2a3148')); for (let x = 120; x < 1236; x += 12) { box(x, 106, 4, 324, 'rgba(10,8,28,.4)'); box(x + 5, 106, 2.4, 324, 'rgba(190,205,240,.13)') }
    for (let i = 0; i < 46; i++) { const x = 124 + r.next() * 1100, y = 116 + r.next() * 110; g.globalAlpha = 0.24; shape([[x, y], [x + 7, y + 3], [x + 5, y + 40 + r.next() * 70], [x + 2, y + 34]], '#a0552f', 0) } g.globalAlpha = 1
    shape([[96, 108, 1], [1262, 108, 1], [1240, 82, 1], [118, 82, 1]], fade(0, 82, 0, 108, '#7382a0', '#39435c'), 2.4); rect(96, 106, 1166, 11, '#1c2234', 1.6); for (const x of [146, 1206]) rect(x, 116, 11, 312, fade(x, 0, x + 11, 0, '#8d97ab', '#454d62'), 1.4)
    // 4. middle bay, open: warm workshop inside
    rect(448, 196, 526, 236, '#120e1a', 2.6); g.save(); g.beginPath(); g.rect(458, 204, 506, 226); g.clip()
    box(458, 204, 506, 226, fade(0, 204, 0, 430, '#8a5a3e', '#d9925a', '#7a4a3c')); for (let y = 204, j = 0; y < 380; y += 11, j++) for (let x = 446 - (j % 2) * 13; x < 970; x += 27) { g.globalAlpha = 0.2; box(x, y, 26, 10, r.next() < 0.5 ? '#5a2f2c' : '#f0b070') } g.globalAlpha = 1
    g.save(); g.translate(478, 222); g.scale(0.44, 0.44); pegboard(g, 0, 0, 380, 220, 4); shelf(g, 760, 34, 300, 4, 21); poster(g, 414, 6, 100, 136, 0.04, 0); poster(g, 540, 20, 86, 110, -0.04, 1); bench(g, -10, 352, 420); engine(g, 600, 360, 1.25); line([[600, -40], [600, 246]], '#1a1822', 6); for (let i = 0; i < 3; i++) tyre(g, 790 + i * 84, 420, 40); g.restore()
    box(458, 412, 506, 20, fade(0, 412, 0, 432, '#5a4038', '#2e2230')); rect(560, 206, 300, 6, '#fff4d2', 1, 3); glow(711, 212, 330, 190, '#ffd08a80'); dark(711, 208, 300, 18, 0.2); g.restore()
    for (let i = 0; i < 3; i++) rect(452, 196 + i * 5, 518, 5, i % 2 ? '#39425a' : '#59647e', 1)
    // 5. closed doors left and right
    for (const [x, name, open] of [[180, '#DRYFTEM', 0], [1000, 'ZUZMAT', 26]]) {
      const w = x === 180 ? 250 : 200; rect(x - 8, 214, w + 16, 218, '#120e1a', 2.4); const n = 15; for (let i = 0; i < n; i++) { const h = (212 - open) / n; box(x, 220 + i * h, w, h - 0.6, fade(0, 220 + i * h, 0, 220 + (i + 1) * h, '#8190ab', '#3b4660')) } if (open) { box(x, 432 - open, w, open, '#ffb565'); glow(x + w / 2, 434, w * 0.7, 60, '#ffa54e88') }
      g.save(); g.translate(x + w / 2, 312); g.rotate(-0.05); g.lineWidth = 8; g.lineJoin = 'round'; g.font = `italic 900 ${x === 180 ? 41 : 39}px Arial`; g.textAlign = 'center'; g.strokeStyle = '#151126'; g.strokeText(name, 0, 0); g.fillStyle = fade(0, -30, 0, 6, x === 180 ? '#ffe27a' : '#c6fff0', x === 180 ? '#ff6a3c' : '#2fa0b8'); g.fillText(name, 0, 0); g.restore()
      rect(x + w / 2 - 26, 196, 52, 9, '#fff0c4', 1.2, 4); glow(x + w / 2, 206, 170, 130, '#ffca7a58')
    }
    sign(g, this.logo, 420, 88, 582, 100); glow(711, 138, 400, 120, '#ff8a3c30')
    // 6. concrete with joints, cracks, oil, donut marks and a puddle
    box(0, 428, W, 390, fade(0, 428, 0, 810, '#5b566c', '#3c3a52', '#1a1828')); for (let i = 0; i < 1800; i++) { const y = 430 + r.next() ** 0.8 * 380; box(r.next() * W, y, (y - 400) / 26 * r.next(), 1 + (y - 430) / 260, r.next() < 0.55 ? 'rgba(8,4,20,.2)' : 'rgba(235,225,250,.07)') }
    for (let i = -7; i <= 7; i++) line([[720 + i * 112, 430], [720 + i * 250, 815]], 'rgba(10,6,22,.5)', 1.8); for (const y of [462, 520, 612, 744]) line([[0, y], [W, y + 2]], 'rgba(10,6,22,.45)', 1.8)
    for (let i = 0; i < 9; i++) { let x = r.next() * W, y = 480 + r.next() * 300; const p = [[x, y]]; for (let j = 0; j < 5; j++) p.push([x += r.between(-28, 34), y += r.between(2, 16)]); line(p, 'rgba(8,4,18,.55)', 1.2) }
    g.save(); g.translate(760, 716); g.scale(1, 0.24); for (const q of [250, 262, 300, 313]) { g.strokeStyle = 'rgba(8,5,16,.34)'; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, q, 0.3 + q * 0.002, 5.7); g.stroke() } g.restore()
    for (const [x, y, q] of [[560, 742, 60], [1010, 540, 46], [330, 508, 38], [1260, 720, 40]]) { g.globalAlpha = 0.6; shape([[x - q, y], [x - q * 0.4, y - q * 0.17], [x + q * 0.6, y - q * 0.13], [x + q, y + 3], [x + q * 0.3, y + q * 0.18], [x - q * 0.6, y + q * 0.14]], '#0f0c1a', 0); g.globalAlpha = 1 }
    shape([[1090, 742], [1150, 728], [1260, 731], [1330, 746], [1290, 764], [1180, 768], [1100, 758]], fade(0, 728, 0, 768, '#d8788a', '#4a3a72', '#1f2448'), 1); line([[1140, 740], [1210, 736], [1280, 742]], 'rgba(255,240,220,.5)', 1.6)
    for (let i = 0; i < 60; i++) { const x = r.next() * W, y = 430 + r.next() * 5; line([[x, y], [x + r.between(-4, 4), y - r.between(5, 14)]], r.next() < 0.5 ? '#3f6a48' : '#28483c', 1.8) }
    glow(711, 450, 360, 74, '#ffb05a78'); glow(300, 444, 200, 40, '#ffc07a3c')
    // 7. cars, tyres, junk
    const put = (x, y, s, o, tag, tx = -10, ty = -58, size = 20) => { const d = o.flip ? -1 : 1; g.save(); g.translate(x, y); g.scale(s * d, s); car(g, o); g.scale(d, 1); if (tag) lettering(g, tag, tx * d, ty, size); g.restore() }
    put(318, 474, 0.66, { kind: 'compact', color: '#262a3a' }, 'Ziomek E36', -4, -58, 19); put(1052, 468, 0.66, { kind: 'touring', color: '#a9b2c0', flip: 1 }, 'ZUZMAT', 6, -58, 22)
    put(120, 578, 0.92, { kind: 'coupe', color: '#c3202c', wing: true }, 'Maciek', -4, -57, 21); put(1306, 566, 0.92, { kind: 'sedan', color: '#cfd6e2', police: true, flip: 1 }, 'POLICJA', 8, -47, 22)
    stack(g, 494, 470, 4, 26); stack(g, 548, 472, 2, 26); tyre(g, 930, 452, 25); rect(868, 436, 40, 34, fade(0, 436, 0, 470, '#c23a30', '#6d1a1c'), 1.6); rect(876, 430, 24, 7, '#2a2430', 1.2)
    return c
  }
  // Dark, soft things right in front of the lens
  near() {
    const [c, g] = plate(W, H, 0.5), { shape, line, rect, fade } = brush(g)
    stack(g, 40, 838, 5, 92); stack(g, 168, 850, 2, 84); rect(1318, 690, 150, 140, fade(1318, 0, 1460, 0, '#3a4c6a', '#141a2a'), 3, 8); rect(1330, 668, 60, 26, '#20283c', 3, 6); line([[1300, 830], [1290, 600], [1330, 470]], '#0c0a16', 9)
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(9,7,24,.62)'; g.fillRect(0, 0, W, H)
    return soften(c, 3)
  }

  beacon(t) { const a = max(0, sin(t * 6.6)) ** 1.6, b = max(0, -sin(t * 6.6)) ** 1.6; return a > b ? { color: '#2f7bff', k: a, side: -1 } : { color: '#ff3346', k: b, side: 1 } }
  // Who does what now: talking, looking, being startled
  cast(g, id, t, s, x, y, size, dir, more = {}) {
    const p = this.who(id), talk = (s.all || s.who === id) && !s.mute, to = s.who && s.who !== id ? PLACE[s.who] || [252, 706, 1] : id === 'W' ? PLACE.S : PLACE.W && s.visit ? PLACE.W : PLACE.S
    const gaze = more.gaze ?? (talk ? 1 : (to[0] - PLACE[id][0]) * PLACE[id][2] || 1)
    g.save(); g.translate(x, y); g.scale(size * dir, size)
    p.draw(g, { t, dir, talk, voice: talk ? s.voice : null, gaze, gazeY: s.sky ? -0.7 : 0, alarm: s.visit, flash: s.flash, walk: more.walk, drinks: !s.sky, hold: more.hold ?? s.holds?.[id] })
    g.restore(); return p
  }
  // After Japczan's punchline the others laugh; between the talks they drink a toast.
  react(s, t) {
    const now = s.who + s.turn
    if (now === this.last) return
    const was = this.last; this.last = now
    if (was.startsWith('U') && !s.who) for (const id of 'ZSMA') { const p = this.who(id); if (p.t !== null) p.play(id === 'M' ? 'shrug' : 'laugh', 2.1 + (id.charCodeAt(0) % 5) * 0.12) }
    if (s.fresh && !s.who && was[0] !== 'U') for (const id of 'ZSMAU') if (this.who(id).t !== null) this.who(id).play('toast', 2.6)
    if (s.who === 'W' || s.sky) for (const id of 'ZSMAU') if (id !== s.who) this.who(id).feel(s.sky ? 'surprise' : ['awkward', 'suspicion', 'doubt', 'smirk'][(id.charCodeAt(0) + s.turn) % 4], 4)
  }
  fire(g, t, x, y, s) {
    const { glow, rect, fade, shape, line, box } = brush(g), f = 0.82 + 0.18 * sin(t * 11) * sin(t * 7.3)
    glow(x, y - 90 * s, 250 * s, 190 * s, '#ff8a3c70', f); glow(x, y + 4, 210 * s, 40 * s, '#ff9a4a80', f)
    for (const [w, h, c, q] of [[25, 92, '#e2431c', 0], [18, 68, '#ff9a24', 1.7], [10, 42, '#ffe88a', 3.1]]) { const a = sin(t * 7 + q) * 9 * s, b = sin(t * 11 + q * 2) * 6 * s, v = y - 84 * s, d = h * s * (0.85 + 0.15 * sin(t * 13 + q)); g.fillStyle = c; g.globalAlpha = 0.92; g.beginPath(); g.moveTo(x - w * s, v); g.bezierCurveTo(x - w * 1.3 * s, v - d * 0.45, x - w * 0.2 * s + b, v - d * 0.5, x + a, v - d); g.bezierCurveTo(x + w * 0.5 * s + b, v - d * 0.55, x + w * 1.3 * s, v - d * 0.4, x + w * s, v); g.fill() } g.globalAlpha = 1
    for (let i = 0; i < 9; i++) { const u = (t * 0.45 + i * 0.137) % 1, q = i * 2.4; g.globalAlpha = 1 - u; box(x + sin(q + u * 7) * (12 + 30 * u) * s, y - (90 + 190 * u) * s, 2.6 * s, 2.6 * s, '#ffc45a') } g.globalAlpha = 1
    rect(x - 31 * s, y - 88 * s, 62 * s, 88 * s, fade(x - 31 * s, 0, x + 31 * s, 0, '#7a3a26', '#a8583a', '#3a1c20'), 1.8, 4); for (const v of [62, 34]) line([[x - 30 * s, y - v * s], [x, y - v * s + 3], [x + 30 * s, y - v * s]], '#33181c', 3); for (let i = 0; i < 5; i++) { g.fillStyle = '#ffb24a'; g.globalAlpha = f; g.beginPath(); g.arc(x + (-20 + i * 10) * s, y - 48 * s + (i % 2) * 5, 2.6 * s, 0, TAU); g.fill() } g.globalAlpha = 1
  }
  table(g, x, y, s) {
    const { fade, shape, rect, dark } = brush(g); g.save(); g.translate(x, y); g.scale(s, s); dark(0, 6, 120, 22, 0.75)
    stack(g, 0, 4, 4, 46); g.fillStyle = INK; g.beginPath(); g.ellipse(0, -72, 84, 19, 0, 0, TAU); g.fill(); g.fillStyle = '#6b3f24'; g.beginPath(); g.ellipse(0, -73, 81, 17, 0, 0, TAU); g.fill(); g.fillStyle = fade(-80, 0, 80, 0, '#8a5530', '#d39358', '#a8693c'); g.beginPath(); g.ellipse(0, -77, 81, 16, 0, 0, TAU); g.fill()
    g.strokeStyle = 'rgba(80,40,20,.5)'; g.lineWidth = 1; for (const q of [0.35, 0.62, 0.86]) { g.beginPath(); g.ellipse(4, -77, 81 * q, 16 * q, 0, 0, TAU); g.stroke() }
    for (const [a, b] of [[-46, -76], [-26, -84], [34, -78]]) this.who('Z').bottle.call({ g, form: Puppet.prototype.form, within: Puppet.prototype.within, fade: Puppet.prototype.fade, level: 0.5 + a * 0.005 }, a, b - 13, 0)
    rect(52, -86, 24, 6, '#262b3a', 1.1); rect(4, -80, 28, 5, '#efe7cf', 1); g.restore()
  }
  grade(g, a = 0.5) { const q = g.createRadialGradient(W / 2, H * 0.46, H * 0.45, W / 2, H * 0.5, W * 0.66); q.addColorStop(0, 'rgba(6,2,20,0)'); q.addColorStop(1, `rgba(6,2,20,${a})`); g.fillStyle = q; g.fillRect(0, 0, W, H) }

  // s: who, turn, scene, visit, entered, mute, sky, voice, fresh
  wide(g, t, s) {
    this.back ??= this.outside(); this.front ??= this.near(); this.react(s, t); const { glow, box, line, disc } = brush(g), f = (s.flash = this.beacon(t))
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip()
    const z = 1.022 + 0.012 * sin(t * 0.13), dx = sin(t * 0.17) * 9, dy = sin(t * 0.11) * 3
    g.translate(720 + dx, 405 + dy); g.scale(z, z); g.translate(-720, -405); g.drawImage(this.back, 0, 0, W, H)
    // Patrol light: beam over the wall, wet concrete and the group
    const sweep = 1240 - 900 * ((t * 1.05) % 1); g.save(); g.beginPath(); g.rect(120, 106, 1116, 324); g.clip(); glow(sweep, 270, 230, 230, f.color, 0.42 * f.k); g.restore()
    glow(1310 + f.side * 14, 426, 90, 60, f.color, f.k); glow(1310, 440, 400, 230, f.color, 0.45 * f.k); glow(1210, 748, 130, 24, f.color, 0.75 * f.k); glow(1290, 640, 330, 90, f.color, 0.32 * f.k); disc(1310 + f.side * 13, 429, 7, `rgba(240,250,255,${f.k})`, 0)
    // Bulbs on a wire, moths, a tube that is about to go
    const sag = (u) => [118 + u * 1130, 176 + 62 * 4 * u * (1 - u) * 0.62 + sin(t * 0.9 + u * 4) * 1.6]; line([0, 0.25, 0.5, 0.75, 1].map(sag), '#0d0a18', 2); for (let i = 1; i < 16; i++) { const [x, y] = sag(i / 16), c = ['#ffd27a', '#ff9a6a', '#8fe8d2'][i % 3]; glow(x, y + 7, 25, 25, c + 'aa', 0.8 + 0.2 * sin(t * 3 + i)); disc(x, y + 6, 3.6, c, 0.8) }
    if (sin(t * 31) > 0.93 && sin(t * 0.7) > 0.3) box(1056, 196, 88, 10, 'rgba(12,8,24,.55)'); for (let i = 0; i < 4; i++) disc(305 + sin(t * (2 + i * 0.6) + i) * 38, 216 + cos(t * (2.7 + i * 0.4) + i * 2) * 15, 1.4, '#ffe9b8', 0)
    this.fire(g, t, 1262, 664, 0.86)
    const walk = clamp((s.now - s.entered) / 2.25)
    this.cast(g, 'S', t, s, PLACE.S[0], PLACE.S[1], SIZE, 1); this.cast(g, 'U', t, s, PLACE.U[0], PLACE.U[1], SIZE, -1); this.cast(g, 'A', t, s, PLACE.A[0], PLACE.A[1], SIZE, -1)
    this.table(g, 718, 700, 1.24); this.cast(g, 'Z', t, s, PLACE.Z[0], PLACE.Z[1], SIZE, 1); this.cast(g, 'M', t, s, PLACE.M[0], PLACE.M[1], SIZE, -1)
    if (s.visit) this.cast(g, 'W', t, s, mix(-110, PLACE.W[0], walk), PLACE.W[1], SIZE, 1, { walk: walk < 1 ? min(1, (1 - walk) * 9) : 0 })
    this.guests?.(g)
    // The nearest plane moves the other way
    g.translate(-dx * 2.4, 0); g.drawImage(this.front, -20, 8, W + 40, H + 10); g.restore(); this.grade(g, 0.55)
  }

  // Talking: two people, a face, over the shoulder, the listener's reaction
  interior(q) { inside(q, this.logo, 5) }
  prop(g) { this.table(g, 720, 1010, 2.9) }
  close(g, t, s) {
    if (!this.room) { const [c, q] = plate(2100, 900, 0.75); this.interior(q); this.room = soften(c, 2) }
    this.react(s, t); s.flash = this.beacon(t); s.flash.k *= s.calm ? 0 : 0.8
    const { glow, box, rect, fade } = brush(g), k = s.shot, left = s.left ?? (k === 'Z' || k === 'S' || k === 'W'), dir = left ? 1 : -1, other = s.listener && s.listener !== k ? s.listener : k === 'Z' ? 'M' : 'Z'
    const n = (s.scene * 3 + s.turn) % 4, age = s.age, cutAt = 3.1
    let type = ['two', 'face', 'shoulder', 'face'][n]; if (n === 1 && age > cutAt) type = 'answer'; if (n === 3 && age > cutAt - 0.6) type = 'two'; if (s.tv) type = 'two'
    const local = (type === 'answer' || (n === 3 && type === 'two')) ? age - cutAt : age, push = 1 + 0.035 * ease(local / 5) + 0.004 * sin(t * 0.9)
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.translate(720, 380); g.scale(push, push); g.translate(-720 + sin(t * 0.6) * 2.4, -380 + sin(t * 0.83) * 1.8)
    // Every speaker has an own part of the workshop behind; closer lens, larger background
    const face = type === 'face' || type === 'answer', near = type === 'answer' ? other : k, zoom = face ? 1.5 : type === 'shoulder' ? 1.22 : 1, at = { Z: 60, S: 500, M: 640, A: 300, U: 560, W: 0 }[near] ?? 380, vw = 1440 / zoom, vh = 810 / zoom, sx = this.room.width / 2100
    g.drawImage(this.room, clamp(at + (face ? 220 : 0) + (local * 5) * dir, 0, 2100 - vw) * sx, (face ? 90 : 40) * sx, vw * sx, vh * sx, -30, -20, W + 60, H + 40)
    const f = s.flash; glow(left ? 1500 : -60, 240, 900, 620, f.color, 0.34 * f.k); glow(1700 - ((t * 1.05) % 1) * 1900, 300, 260, 420, f.color, 0.22 * f.k)
    if (s.tv && this.exhaust.complete && this.exhaust.naturalWidth) { const x = left ? 720 : 96; rect(x, 150, 640, 262, '#14121c', 3, 10); g.drawImage(this.exhaust, x + 12, 162, 616, 238); glow(x + 320, 280, 520, 300, '#9fc4ff30') }
    const head = (id, x, y, size, d) => { const tall = this.who(id).who.tall; this.cast(g, id, t, s, x, y + 170 * size * tall, size, d, { gaze: 1 }) }
    if (type === 'two') { this.cast(g, other, t, s, left ? 1050 : 390, 800, 2.6, -dir, { gaze: 1 }); g.fillStyle = 'rgba(12,8,32,.16)'; g.fillRect(-40, -40, W + 80, H + 80); head(k, left ? 440 : 1000, 360, 4.1, dir) } else if (type === 'shoulder') { head(k, left ? 560 : 880, 372, 4.7, dir); this.back2(g, other, left ? 1200 : 240, 930, 6.4, -dir) } else head(near, near === k ? (left ? 640 : 800) : left ? 800 : 640, 400, 7.6, near === k ? dir : -dir)
    if (type === 'two') this.prop(g, s, t)
    glow(left ? 200 : 1240, 60, 700, 460, '#ffcf8a22'); g.restore(); this.grade(g, 0.62)
    // A soft cut instead of a jump
    if (local < 0.16) { g.fillStyle = `rgba(6,3,16,${0.6 * (1 - local / 0.16)})`; g.fillRect(0, 0, W, H) }
  }
  // Seen from behind, out of the light: hat, ear and shoulders
  back2(g, id, x, y, size, dir) {
    const w = this.who(id).who, { shape, fade, line } = brush(g), c = shade(w.shirt, -0.5), b = this.breath = sin(performance.now() / 700) * 0.6
    g.save(); g.translate(x, y + b); g.scale(size * dir, size)
    shape([[-46, 0], [-44, -26], [-30, -42], [-11, -48], [12, -48], [31, -40], [44, -24], [46, 0]], fade(-46, 0, 46, 0, shade(c, -0.3), c, shade(w.shirt, -0.1)), 0.8); shape([[-10, -42], [-11, -58], [11, -58], [12, -42]], shade(w.skin, -0.55), 0.8)
    const hair = shade(w.hat === 'cap' || w.hat === 'beanie' ? w.cap : w.hair, -0.4)
    shape([[-17, -60], [-20, -76], [-15, -94], [0, -101], [15, -94], [21, -77], [18, -60], [8, -53], [-8, -53]], w.hat === 'bald' ? fade(-18, 0, 20, 0, shade(w.skin, -0.72), shade(w.skin, -0.4)) : shade(w.hair, -0.45), 0.8); if (w.hat === 'bald') shape([[-19, -62], [-21, -78], [-16, -84], [-8, -74], [4, -72], [15, -83], [22, -78], [19, -61], [9, -56], [-9, -56]], fade(-20, 0, 22, 0, shade(w.hair, -0.7), shade(w.hair, -0.45)), 0.7); shape([[19, -78], [24, -80], [24, -70], [20, -66]], shade(w.skin, -0.3), 0.7); if (w.hat !== 'none' && w.hat !== 'bald') { shape([[-20, -72], [-19, -90], [-10, -101], [8, -103], [19, -92], [22, -74], [0, -69]], fade(-20, 0, 22, 0, shade(hair, -0.3), hair, shade(hair, 0.18)), 0.8); line([[1, -102], [2, -86], [1, -70]], shade(hair, -0.4), 0.6) }
    if (w.style === 'swept') for (let i = -3; i < 4; i++) line([[i * 4.6, -98 + i * i * 0.7], [i * 5.4, -78], [i * 3.2, -57]], shade(w.hair, i % 2 ? -0.15 : -0.68), 0.7)
    g.restore()
  }
}
