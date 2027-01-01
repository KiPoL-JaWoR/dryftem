// Breakdown, repair at Ziomek's, the tow truck and the podium of a duel, drawn
// with the same people, cars and places as "U Ziomka". service.js, tow.js and
// dual.js keep the times, words, sound and buttons.
import { Puppet, shade } from './Figure.js'
import { Wreck, part } from './Wreck.js'
import { SETS } from './Sets.js'
import { brush, plate, inside, soften, tyre } from './Yard.js'
import { Random, ease, clamp, mix, TAU } from './Motion.js'
const H = 810, GW = 2100, GH = 900, FLOOR = 742, S = 1.55, F = 1.62, INK = '#120d1c'
const { sin, cos, abs, max, min, floor, atan2, PI } = Math
export const HERO = { original: 'Z', skrzatu: 'S', maciek: 'M', maniek: 'A', japczan: 'U', wojt: 'W' }
const part1 = (t, a, b) => ease((t - a) / (b - a))
const fake = { open: 0, wide: 0.3, round: 0, teeth: 0.2, loud: 0 }

// The player's own car. Every wheel, the bonnet and the height are free.
class Patient extends Wreck {
  constructor(model, paint, k) { super(model, k); if (paint) this.color = paint }
  show(g, dir, { lift = 0, tilt = 0, wheels = [1, 1], flat = [0, 0], spin = 0, shadow = 1 } = {}) {
    if (this.dirty) this.body()
    const { gone, color } = this
    g.save(); g.scale(dir, 1); g.lineCap = g.lineJoin = 'round'
    if (shadow) { const s = g.createRadialGradient(0, 0, 10, 0, 0, 235); s.addColorStop(0, `rgba(2,2,12,${0.8 * shadow})`); s.addColorStop(0.75, `rgba(2,2,12,${0.5 * shadow})`); s.addColorStop(1, 'rgba(2,2,12,0)'); g.save(); g.scale(1, 0.09); g.fillStyle = s; g.fillRect(-250, -250, 500, 500); g.restore() }
    for (const x of [-135, 135]) { g.fillStyle = '#08070d'; g.beginPath(); g.arc(x, -27 - lift, 37, PI, 0); g.fill() }
    if (!gone.pipe) { const [x, y] = this.at('pipe'); g.save(); g.translate(x, y + 5 - lift); g.scale(0.7, 0.7); part(g, 'pipe'); g.restore() }
    for (const i of [0, 1]) {
      if (!wheels[i]) { const { disc } = brush(g); disc(i ? 135 : -135, -31 - lift * 0.8, 15, '#7d8797', 1.6); disc(i ? 135 : -135, -31 - lift * 0.8, 5, '#2a2d38', 1); continue }
      g.save(); g.translate(i ? 135 : -135, -31 - lift * 0.8 + 6 * flat[i]); this.wheel(g, flat[i], spin); g.restore()
    }
    g.save(); g.translate(-190, 0); g.rotate(tilt); g.translate(190, -lift); g.rotate(0.006 * this.kick)
    g.drawImage(this.pic[0], -280, -196, 560, 210)
    const hang = (name, turn) => { const [x, y] = this.at(name); g.save(); g.translate(x, y); g.rotate(turn); part(g, name, color); g.restore() }
    if (gone.hood && !gone.hoodOff) hang('hood', -this.lid)
    if (!gone.bumperOff) hang('bumper', gone.bumper ? 0.42 + this.swing * 0.12 : 0)
    if (!gone.rear) hang('rear', 0)
    if (!gone.mirror) hang('mirror', 0)
    this.text(g, dir); g.restore(); g.restore()
  }
  wheel(g, flat, spin) { g.save(); g.scale(1 + 0.1 * flat, 1 - 0.2 * flat); part(g, 'wheel', this.color, spin); if (!this.gone.hub) { g.rotate(spin); g.scale(0.92, 0.92); part(g, 'hub') } g.restore() }
}

// Things held in the hand; drawn around the fist, 0 is the grip.
const gun = (trigger) => (g) => { const { shape, rect, fade, disc } = brush(g); g.translate(trigger * sin(performance.now() / 9) * 1.2, 4); shape([[-5, 16], [5, 16], [6, -4], [-6, -4]], '#22242e', 1.3); shape([[-13, -4, 1], [15, -4, 1], [18, -16], [13, -21, 1], [-13, -21, 1], [-18, -13]], fade(0, -21, 0, -3, '#ff7a4a', '#b32a22'), 1.5); rect(16, -16, 16, 8, fade(0, -16, 0, -8, '#f1f5fb', '#7d8797'), 1.2, 2); disc(-4, -12, 4, '#ffd27a', 1) }
const can = (tip) => (g) => { const { shape, rect, fade, line, word } = brush(g); g.rotate(tip); line([[-9, 2], [-10, -9], [9, -9], [9, 2]], INK, 6); line([[-9, 2], [-10, -9], [9, -9], [9, 2]], '#3f8fd0', 3); shape([[-17, 2, 1], [17, 2, 1], [19, 40, 1], [-19, 40, 1]], fade(-18, 0, 19, 0, '#7cc8ff', '#2f7fc0', '#1d5488'), 1.7); shape([[16, 20, 1], [42, 0], [47, 5], [18, 33, 1]], fade(16, 0, 46, 0, '#4fa4de', '#235f96'), 1.4); g.scale(-1, 1); word('H₂O', 0, 27, 12, '#fff') }
const spare = (car, a) => (g) => { g.translate(6, 26); car.wheel(g, 0, a) }

function road(g) {
  const { box, fade, glow, disc, shape, line, rect, dark } = brush(g), r = new Random(23)
  box(0, 0, GW, 600, fade(0, 0, 0, 560, '#1a2350', '#5b3f7c', '#d9657a', '#ffb06a')); glow(1560, 500, 620, 330, '#ffdf9c88'); disc(1560, 486, 44, '#fff0c8', 0)
  for (let i = 0; i < 90; i++) { g.globalAlpha = r.between(0.2, 0.8); disc(r.next() * GW, r.next() * 220, r.between(0.5, 1.5), '#fff', 0) } g.globalAlpha = 1
  for (let i = 0; i < 12; i++) { const x = r.next() * GW, y = r.between(120, 380); g.globalAlpha = 0.34; shape([[x - 170, y + 6], [x - 60, y - 9], [x + 20, y - 16], [x + 110, y - 6], [x + 210, y + 5], [x + 30, y + 11]], fade(0, y - 16, 0, y + 11, '#ffb0a0', '#8a4a80'), 0) } g.globalAlpha = 1
  for (const [c, y, h, n] of [['#4b3a6c', 540, 190, 9], ['#37305c', 562, 130, 11]]) { const p = [[-40, 620, 1]]; for (let i = 0; i <= n; i++) p.push([i * GW / n + r.between(-30, 30), y - h * r.between(0.25, 1)]); p.push([GW + 40, 620, 1]); shape(p, c, 0) }
  for (const [c, h, n, y] of [['#2a2b50', 150, 64, 585], ['#1b2140', 205, 74, 612]]) for (let i = 0; i < n; i++) { const x = r.next() * GW, q = h * r.between(0.6, 1.1), b = q * 0.2; shape([[x - b, y + 12, 1], [x - b * 0.4, y - q * 0.42], [x - b * 0.66, y - q * 0.42, 1], [x - b * 0.16, y - q * 0.76], [x, y - q, 1], [x + b * 0.16, y - q * 0.76], [x + b * 0.66, y - q * 0.42, 1], [x + b * 0.4, y - q * 0.42], [x + b, y + 12, 1]], c, 0) }
  box(0, 604, GW, 40, fade(0, 604, 0, 644, '#3f4a3c', '#2a2f34')); for (let i = 0; i < 260; i++) { const x = r.next() * GW, y = 612 + r.next() * 30; line([[x, y], [x + r.between(-5, 5), y - r.between(6, 18)]], r.pick(['#5a7350', '#3c5444', '#7c8058']), 2) }
  for (let x = 20; x < GW; x += 150) rect(x, 566, 14, 70, fade(x, 0, x + 14, 0, '#aab4c4', '#5c6577'), 1.5); rect(-10, 560, GW + 20, 26, fade(0, 560, 0, 586, '#dfe6f0', '#8d98aa', '#566074'), 2, 4); line([[0, 573], [GW, 573]], 'rgba(20,16,34,.5)', 2.4)
  box(0, 640, GW, 260, fade(0, 640, 0, GH, '#4c4658', '#2c2938', '#1a1826')); for (let i = 0; i < 1700; i++) { const y = 642 + r.next() ** 0.8 * 250; box(r.next() * GW, y, (y - 600) / 26 * r.next(), 1 + (y - 640) / 190, r.next() < 0.55 ? 'rgba(8,4,20,.22)' : 'rgba(245,230,250,.08)') }
  box(0, 654, GW, 7, '#e9dfcf'); for (let x = 30; x < GW; x += 250) shape([[x, 838, 1], [x + 130, 838, 1], [x + 122, 852, 1], [x - 12, 852, 1]], '#e9dfcf', 0); dark(1050, 960, 1400, 170, 0.5)
}

export class Roadside {
  constructor(logo) { this.logo = logo; this.k = 1; this.V = 1440; this.v = 0; this.most = 1.5; this.slow = 0; this.people = new Map(); this.sets = {}; this.bits = []; this.dice = new Random(41) }
  release() { for (const c of Object.values(this.sets)) c.width = c.height = 1; this.sets = {}; this.people.clear(); this.car?.release(); this.car = null; this.bits = [] }
  // The picture takes the shape of the screen, from a phone held upright to 16:9.
  fit(canvas) {
    const r = canvas.getBoundingClientRect(); if (!r.height || !r.width) return
    const V = Math.round(clamp(H * r.width / r.height, 720, 1440)), shown = min(r.width / V, r.height / H), k = clamp(Math.ceil(shown * min(devicePixelRatio || 1, 2) * 4) / 4, 1, this.most), w = Math.round(V * k), h = Math.round(H * k)
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
    if (k !== this.k) { this.k = k; for (const c of Object.values(this.sets)) c.width = c.height = 1; this.sets = {}; if (this.car) { this.car.pic = null; this.car.k = k * S; this.car.dirty = true } }
    this.V = V
  }
  // A slow device gets fewer points.
  pace(dt) { if (dt > 0.2) return; this.slow += (dt - this.slow) * 0.03; if (this.slow > 0.026 && this.most > 1) { this.most = this.most > 1.25 ? 1.25 : 1; this.slow = 0.012 } }
  place(name) {
    if (this.sets[name]) return this.sets[name]
    for (const [n, c] of Object.entries(this.sets)) { c.width = c.height = 1; delete this.sets[n] }
    const [c, g] = plate(GW, GH, this.k)
    if (name === 'garage') inside(g, this.logo, 5); else if (name === 'road') road(g); else SETS[8](g, this.logo)
    return (this.sets[name] = c)
  }
  who(id, n = 0) { const key = id + n; if (!this.people.has(key)) this.people.set(key, new Puppet(id, id.charCodeAt(0) + 9 + n)); return this.people.get(key) }
  person(g, id, x, y, size, dir, q = {}, n = 0) { const p = this.who(id, n); g.save(); g.translate(x, y); g.scale(size * dir, size); p.draw(g, { t: this.v, dir, gaze: 1, drinks: false, ...q }); g.restore(); return p }
  once(key, run) { if (this.done.has(key)) return; this.done.add(key); run() }
  // Lips follow the recording. Without sound they move for as long as the line lasts.
  mouth(lips, on) { const v = lips?.read(this.v); if (v && v.loud > 0.02) { this.heard = this.v; return v } if (!on || this.v - (this.heard ?? -9) < 0.6) return v || fake; const k = max(0, sin(this.v * 13) * 0.6 + sin(this.v * 7.3) * 0.5); return { ...fake, open: k * 0.7, loud: k } }

  // ---- Camera: x, y and zoom in the picture of the place ----
  view(g, name, cx, cy, z, draw) {
    const V = this.V, half = V / 2 / z
    cx = half * 2 > GW ? GW / 2 : clamp(cx + sin(this.v * 0.5) * 3, half, GW - half); cy = clamp(cy, H / 2 / z, GH - H / 2 / z)
    g.setTransform(this.k, 0, 0, this.k, 0, 0); g.save(); g.beginPath(); g.rect(0, 0, V, H); g.clip(); g.translate(V / 2, H / 2); g.scale(z, z); g.translate(-cx, -cy)
    g.drawImage(this.place(name), 0, 0, GW, GH); draw(); this.scraps(g); g.restore()
    const q = g.createRadialGradient(V / 2, H * 0.46, H * 0.42, V / 2, H * 0.5, max(V, H) * 0.68); q.addColorStop(0, 'rgba(6,2,20,0)'); q.addColorStop(1, 'rgba(6,2,20,.6)'); g.fillStyle = q; g.fillRect(0, 0, V, H)
  }
  // On a narrow screen the camera stays with what matters.
  wide(all, key) { return mix(key, all, clamp((this.V - 760) / 560)) }

  // ---- Small things in the air ----
  toss(n, x, y, vx, vy, more = {}) { this.bits.push({ n, x, y, vx, vy, a: 0, va: this.dice.between(-9, 9), age: 0, life: 9, ground: FLOOR + this.dice.between(6, 60), s: 1, ...more }); if (this.bits.length > 90) this.bits.shift() }
  step(dt) {
    this.v += dt; this.pace(dt)
    for (const b of this.bits) { b.age += dt; b.vy += 1500 * (b.light ?? 1) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; if (b.y > b.ground) { b.y = b.ground; b.vy *= -0.36; b.vx *= 0.6; b.va *= 0.4; if (abs(b.vy) < 60) b.vy = b.va = 0 } }
    this.bits = this.bits.filter((b) => b.age < b.life)
    this.car?.step(dt)
  }
  scraps(g) {
    for (const b of this.bits) {
      g.save(); g.translate(b.x, b.y); g.globalAlpha = min(1, (b.life - b.age) * 3)
      if (b.n === 'spark') { g.globalCompositeOperation = 'lighter'; g.strokeStyle = b.c || '#ffc45a'; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-b.vx * 0.022, -b.vy * 0.022); g.stroke() } else if (b.n === 'paper') { g.rotate(b.a); g.scale(1, cos(b.age * 9 + b.x)); g.fillStyle = b.c; g.fillRect(-6, -4, 12, 8) } else if (b.n === 'rubber') { g.rotate(b.a); brush(g).shape([[-13, -4], [2, -9], [14, -2], [8, 6], [-9, 5]], '#1d1a24', 1.6) } else { g.rotate(b.a); g.scale(b.s * S, b.s * S); part(g, b.n, b.c) }
      g.restore()
    }
  }
  steam(g, x, y, power, n = 15, up = 330) {
    for (let i = 0; i < n; i++) { const u = (this.v * 0.55 + i / n) % 1, r = (16 + 92 * u) * (0.7 + 0.3 * power), px = x + sin(i * 5.1 + u * 4) * 74 * u + 26 * u, py = y - up * power * u ** 0.8, q = g.createRadialGradient(px, py, 0, px, py, r); q.addColorStop(0, `rgba(240,246,255,${0.34 * (1 - u) * min(1, u * 8) * min(1, power * 1.5)})`); q.addColorStop(1, 'rgba(240,246,255,0)'); g.fillStyle = q; g.fillRect(px - r, py - r, 2 * r, 2 * r) }
  }
  star(g, text, x, y, size, age, c = '#ffce42') {
    if (age < 0) return; const u = ease(age / 0.14), out = 1 - ease((age - 0.75) / 0.25); if (out <= 0) return
    g.save(); g.translate(x, y); g.rotate(-0.1); g.scale(size * (0.4 + 0.6 * u + 0.12 * sin(u * PI)), size * (0.4 + 0.6 * u)); g.globalAlpha = out
    const star = (r, f) => { g.fillStyle = f; g.beginPath(); for (let i = 0; i < 26; i++) { const e = i * PI / 13, m = (i % 2 ? 0.7 : 1 + 0.14 * sin(i * 7)) * r; g.lineTo(cos(e) * m * 1.6, sin(e) * m) } g.closePath(); g.fill() }
    star(82, INK); star(75, '#fff6dc'); star(62, c); g.font = 'italic 900 42px Arial'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = INK; g.strokeText(text, 0, 14); g.fillStyle = '#fff'; g.fillText(text, 0, 14); g.restore()
  }
  // ---- Words on the picture ----
  big(g, text, x, y, size, c0, c1, width = this.V * 0.94) {
    g.save(); g.font = `italic 900 ${size}px Arial`; const w = g.measureText(text).width; if (w > width) { size *= width / w; g.font = `italic 900 ${size}px Arial` }
    g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = size * 0.17; g.strokeStyle = INK; g.strokeText(text, x, y); const q = g.createLinearGradient(0, y - size * 0.75, 0, y); q.addColorStop(0, c0); q.addColorStop(1, c1); g.fillStyle = q; g.fillText(text, x, y); g.restore()
  }
  say(g, name, text, age, y = 96) {
    const V = this.V, w = min(1120, V - 48), x = (V - w) / 2, { rect } = brush(g), size = V < 1000 ? 33 : 35, u = ease(age / 0.25)
    g.save(); g.globalAlpha = u; g.translate(0, (1 - u) * -18); g.font = `700 ${size}px Arial`
    const rows = ['']; for (const word of text.split(' ')) { const next = rows.at(-1) + (rows.at(-1) ? ' ' : '') + word; if (g.measureText(next).width > w - 56) rows.push(word); else rows[rows.length - 1] = next }
    const h = 44 + rows.length * size * 1.2; rect(x, y, w, h, 'rgba(10,8,24,.9)', 2, 10); g.fillStyle = '#ffb347'; g.fillRect(x + 2, y + 10, 6, h - 20); g.textAlign = 'left'; g.font = 'italic 900 22px Arial'; g.fillText(name, x + 28, y + 30); g.fillStyle = '#fff'; g.font = `700 ${size}px Arial`; rows.forEach((s, i) => g.fillText(s, x + 28, y + 36 + (i + 0.85) * size * 1.2)); g.restore()
  }

  // ==== 1. Breakdown on the track or on the mountain road ====
  // Ziomek comes to help himself, so his own car is then driven by Skrzatu.
  begin(model, paint, pilot, seed = 1) { this.car?.release(); this.car = model ? new Patient(model, paint, this.k * S) : null; this.people.clear(); this.bits = []; this.done = new Set(); this.pilot = { Z: 'S' }[HERO[pilot] || 'Z'] || HERO[pilot]; this.dice = new Random(seed * 77 + 5); this.heard = -9; this.phase = '' }
  enter(name) { if (this.phase === name) return; this.phase = name; this.done = new Set(); this.bits = []; this.people.clear() }
  broken(g, u, { engine, front, dir, where }) {
    this.enter('broken'); const c = this.car, { disc, glow } = brush(g), stop = part1(u, 0, 1.1), cx = 1010, x = cx - dir * 620 * (1 - stop), axle = cx + dir * (front ? 135 : -135) * S, flat = engine ? [0, 0] : front ? [0, 1] : [1, 0]
    const spin = -(1 - stop) * 14, nose = x + dir * 138 * S, stand = engine ? cx + dir * 420 : cx - dir * (front ? -80 : 80) * S - dir * 420
    if (engine) { c.gone.hood = true; if (u > 1.25) this.once('pop', () => { c.gone.hoodOff = true; c.dirty = true; this.toss('hood', x + dir * 100 * S, FLOOR - 92 * S, dir * 210, -1230, { c: c.color, va: dir * 8, ground: FLOOR + 30, life: 30 }); c.kv -= 9 }); c.lid = mix(0.05, 0.5, part1(u, 0.7, 1.2)) + (u < 1.25 ? 0.04 * sin(u * 50) : 0); if (u < 0.05) c.dirty = true } else if (stop < 1) { if (this.dice.next() < 0.5) this.toss('rubber', axle - dir * 620 * (1 - stop), FLOOR - 30, -dir * this.dice.between(60, 420), -this.dice.between(200, 620), { life: 4 }); for (let i = 0; i < 2; i++) this.toss('spark', axle - dir * 620 * (1 - stop), FLOOR - 6, -dir * this.dice.between(200, 620), -this.dice.between(60, 360), { life: 0.5 }) }
    const focus = engine ? cx + dir * 190 : axle, look = part1(u, 1.1, 2) - part1(u, 2.7, 3.5), V = this.V
    this.view(g, where, mix(this.wide(cx + dir * 60 * (engine ? 1 : -1), mix(focus, stand, 0.35)), focus, 0.7 * look), mix(475, 600, look), mix(0.93, V < 1000 ? 1.25 : 1.45, look), () => {
      const walked = part1(u, 1.6, 3.1), px = mix(cx - dir * 30, stand, walked), to = Math.sign(cx - stand), calls = u > 3.3, p = this.who(this.pilot)
      if (u > 1.5) { this.person(g, this.pilot, px, FLOOR - 34, F, walked < 1 ? -to : to, { walk: walked > 0 && walked < 1 ? 1 : 0, hold: calls ? 'phone' : 'none' }); if (walked >= 1) this.once('see', () => { p.feel(engine ? 'panic' : 'awkward', 2.4); p.play(engine ? 'shrug' : 'scratch', 1.6) }); if (calls) this.once('ring', () => p.feel('awkward', 30)) }
      g.save(); g.translate(x, FLOOR + 2 * sin(u * 26) * (1 - stop)); g.scale(S, S); c.show(g, dir, { flat, spin, tilt: engine ? 0 : dir * 0 + (front ? 0.014 : -0.014) * stop }); g.restore()
      if (engine) { const jet = part1(u, 0.3, 1.3); this.steam(g, nose - dir * 20, FLOOR - 84 * S, 0.5 + 0.7 * jet, 22, 460); glow(nose, FLOOR - 110, 190, 130, '#ffb05a55', jet); for (let i = 0; i < 26 * jet; i++) { const a = (u * 1.3 + i * 0.137) % 1, h = -820 * a + 980 * a * a; disc(nose + sin(i * 9) * 170 * a, FLOOR - 130 + h, 4 - 2 * a, '#a8e4ff', 0) } } else if (stop < 1) this.steam(g, axle - dir * 620 * (1 - stop), FLOOR - 20, 0.5, 9, 120)
    })
    this.star(g, engine ? 'PSSSS!' : 'BACH!', V * (V < 1000 ? 0.5 : 0.66), 250, 1.25, u - (engine ? 1.25 : 0.15), engine ? '#6cc8ff' : '#ff7a4a')
    const in1 = part1(u, 2.5, 2.85), in2 = part1(u, 2.75, 3.1), pop = (k, draw) => { if (k <= 0) return; g.save(); g.translate(V / 2, 190); g.rotate(-0.05); const q = 1.7 - 0.7 * k; g.globalAlpha = k; g.scale(q, q); draw(); g.restore() }
    pop(in1, () => this.big(g, engine ? 'HERBATA' : 'GUMA', 0, 0, 128, '#ffe27a', '#ff9a2e', V * 0.86)); pop(in2, () => this.big(g, engine ? 'GOTOWA!' : 'WYMIĘKŁA!', 0, 118, 112, '#ffffff', '#c9d6ea', V * 0.86))
  }
  countdown(g, left) { const V = this.V, { rect } = brush(g); rect(V / 2 - 175, 706, 350, 56, 'rgba(10,8,24,.88)', 2, 28); this.big(g, 'SERWIS ZA ' + left + ' s', V / 2, 745, 31, '#fff', '#ffd27a') }

  // ==== 2. Repair in the workshop ====
  crowd(g, glad) {
    const ids = ['A', 'U', 'S', 'M'].filter((i) => i !== this.pilot), own = this.pilot
    for (const [id, x, dir, s] of [[ids[0], 560, 1, 1.42], [own, 1530, -1, 1.46], [ids[1], 1680, -1, 1.38], [ids[2], 420, 1, 1.36]]) { const p = this.person(g, id, x, 682, s, dir, { hold: id === 'A' || id === 'M' ? 'wrench' : 'none' }); if (glad) this.once('glad' + id, () => p.play('cheer', 3)) }
  }
  repair(g, t, { engine, front, dir, talk, lips }) {
    this.enter('repair'); const c = this.car, { rect, fade, line, disc, glow } = brush(g), cx = 1050, glad = t > 6.15, voice = this.mouth(lips, talk), V = this.V
    if (engine) {
      const nose = cx + 150 * S, stand = nose + 205, walk = part1(t, 0, 1.35), x = mix(stand + 620, stand, walk), pour = part1(t, 1.7, 2.1) - part1(t, 3.7, 4.05), lidOn = part1(t, 4.25, 5.35), shut = t > 5.45
      c.gone.hood = !shut; c.gone.hoodOff = !(t > 5.3) && !shut; this.once('open', () => { c.dirty = true }); if (t > 5.3 && !shut) c.lid = 0.34 * (1 - part1(t, 5.3, 5.45)); if (shut) this.once('shut', () => { c.dirty = true; c.kv += 11; for (let i = 0; i < 12; i++) this.toss('spark', cx + this.dice.between(95, 205) * S, FLOOR - 88 * S, this.dice.between(-300, 300), -this.dice.between(80, 380), { life: 0.5, c: '#ffe6b0' }) })
      const close = part1(t, 1.3, 2) - part1(t, 5.6, 6.3)
      this.view(g, 'garage', mix(this.wide(cx + 110, nose + 70), nose + 70, close), mix(470, 500, close), mix(0.93, V < 1000 ? 1.1 : 1.35, close), () => {
        this.crowd(g, glad); g.save(); g.translate(cx, FLOOR); g.scale(S, S); c.show(g, 1, {}); g.restore()
        this.steam(g, nose - 20, FLOOR - 84 * S, 0.75 * (1 - part1(t, 3.2, 5)) + 0.35 * pour, 16, 330)
        if (t > 4.25 && t <= 5.3) { g.save(); g.translate(cx + 98 * S, FLOOR - 91 * S - 420 * (1 - lidOn) ** 2); g.scale(S, S); g.rotate(-0.34 - 0.5 * (1 - lidOn) + 0.05 * sin(t * 9) * (1 - lidOn)); part(g, 'hood', c.color); g.restore(); const up = 420 * (1 - lidOn) ** 2; for (const d of [30, 135]) line([[cx + (98 + d * 0.62) * S, FLOOR - 91 * S - up - d * 0.3], [cx + 150 * S, -20]], 'rgba(190,200,220,.75)', 2.4) }
        const bow = pour * 0.13, pz = this.person(g, 'Z', x, FLOOR + 26, F, t > 6.2 ? 1 : -1, { walk: walk < 1 ? 1 : 0, talk, voice, hold: t < 4.1 ? 'tool' : 'none', tool: can(0.72 * pour), pose: t < 4.1 && !(walk < 1) ? { rx: mix(40, 52, pour), ry: mix(-92, -136, pour), ra: 0, re: 0.6 * pour, lean: bow } : undefined })
        if (pour > 0.5) { const a = [x - 84 * F - 16, FLOOR + 30 - 101 * F], b = [nose - 4, FLOOR - 78 * S]; for (let i = 0; i < 3; i++) { g.strokeStyle = ['#2f8fd0', '#8fdcff', '#eafaff'][i]; g.lineWidth = [12, 7, 2.4][i]; g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(b[0] + 10, a[1] + 8, b[0] + sin(t * 30) * 2, b[1]); g.stroke() } for (let i = 0; i < 8; i++) { const q = (t * 2.3 + i * 0.13) % 1; disc(b[0] + sin(i * 7) * 60 * q, b[1] - 90 * q + 140 * q * q, 3.4, '#bfeaff', 0) } }
        if (glad) this.once('joy', () => pz.play('cheer', 2.6))
      })
      this.star(g, 'PSSSS!', V * 0.34, 330, 1, t - 2.1, '#6cc8ff'); this.star(g, 'ŁUP!', V * 0.42, 330, 1.1, t - 5.45)
    } else {
      const at = front ? 1 : 0, ax = cx + dir * (front ? 135 : -135) * S, side = ax < cx ? -1 : 1, stand = ax + side * 142, walk = part1(t, 0, 1.3), x = mix(stand + side * 760, stand, walk), up = part1(t, 1.3, 2.05), down = part1(t, 5.55, 5.85), lift = 36 * (up - down), hub = FLOOR - (31 + lift * 0.8) * S
      const off = t > 3.15, mount = part1(t, 3.75, 4.45), on = t >= 4.45, work = (t > 2.15 && t < 3.1) || (t > 4.55 && t < 5.4), aim = part1(t, 1.95, 2.2) * (1 - part1(t, 3.05, 3.25)) + part1(t, 4.4, 4.6) * (1 - part1(t, 5.35, 5.6)), close = part1(t, 1.5, 2.2) - part1(t, 5.5, 6.2), spareX = stand + side * 128
      const wheels = [1, 1], flat = [0, 0]; if (off && !on) wheels[at] = 0; if (!off) flat[at] = 1
      if (t > 5.8) this.once('land', () => { c.kv += 9; c.sv += 5 })
      if (work && this.dice.next() < 0.8) this.toss('spark', ax + side * 12, hub, side * this.dice.between(-60, 420), -this.dice.between(60, 480), { life: 0.45 })
      if (t > 2.35 && t < 3.1) this.once('b' + floor(t * 5), () => this.toss('bolt', ax + side * 14, hub, side * this.dice.between(60, 300), -this.dice.between(240, 520), { s: 0.9, life: 12 }))
      this.view(g, 'garage', mix(this.wide(cx + side * 90, ax + side * 90), ax + side * 90, close), mix(470, 505, close), mix(0.93, V < 1000 ? 1.15 : 1.4, close), () => {
        this.crowd(g, glad)
        // Trolley jack under the sill
        const jx = ax - side * 88 * S, top = FLOOR - 20 * S - lift * S; if (t > 0.9 && t < 6.6) { const back = (1 - part1(t, 0.9, 1.3) + part1(t, 6.1, 6.6)) * side * -420; g.save(); g.translate(back, 0); rect(jx - 76, FLOOR + 4, 152, 15, fade(0, FLOOR, 0, FLOOR + 20, '#ff6a4a', '#9c231f'), 2, 5); for (const d of [-58, 58]) disc(jx + d, FLOOR + 20, 10, '#20222c', 2); line([[jx - side * 46, FLOOR + 6], [jx, top]], INK, 17); line([[jx - side * 46, FLOOR + 6], [jx, top]], '#e0453a', 10); rect(jx - 21, top - 8, 42, 10, '#8d97a8', 1.8, 3); const pump = 0.25 * sin(t * 15) * (up > 0 && up < 1 ? 1 : 0); g.translate(jx - side * 70, FLOOR + 6); g.rotate(side * (-0.9 + pump)); rect(-4, -150, 8, 150, '#39404f', 1.8, 3); rect(-7, -176, 14, 34, '#ffc23c', 1.8, 5); g.restore() }
        g.save(); g.translate(cx, FLOOR); g.scale(S, S); c.show(g, dir, { lift, wheels, flat, shadow: 1 - 0.3 * up }); g.restore()
        // The old wheel rolls out of the workshop, the new one goes on
        if (off) { const u = t - 3.15, drop = min(1, u / 0.22), ox = ax - side * max(0, u - 0.1) * 330, oy = mix(hub, FLOOR - 24 * S + 30, drop * drop) - abs(sin(u * 7)) * 20 * max(0, 1 - u); if (u < 4) { g.save(); g.translate(ox, oy); g.scale(S, S); c.wheel(g, 1, -side * u * 7); g.restore() } }
        if (walk >= 1 && !on) { const sx = mix(spareX, ax, mount), sy = mix(FLOOR - 4, hub, mount) - sin(mount * PI) * 90; g.save(); g.translate(sx, sy); g.scale(S, S); c.wheel(g, 0, -side * 5 * mount); g.restore() }
        const p = this.person(g, 'Z', x, FLOOR + 30, F, glad ? side : -side, { walk: walk < 1 ? 1 : 0, talk, voice, hold: glad ? 'none' : 'tool', tool: walk < 1 ? spare(c, t * 6) : gun(work ? 1 : 0), pose: glad ? undefined : walk < 1 ? { rx: 40, ry: -84, ra: 0 } : { rx: mix(36, 64, aim), ry: mix(-88, -(FLOOR + 30 - hub) / F, aim), ra: mix(0.5, 0, aim) - PI / 2 + PI / 2, re: 0, lean: 0.3 * aim, lx: mix(-30, 30, aim), ly: mix(-84, -72, aim), le: 0.5 } })
        if (work) glow(ax + side * 12, hub, 90, 90, '#ffd27aaa', 0.6 + 0.4 * sin(t * 60)); if (glad) this.once('joy', () => p.play('cheer', 2.6))
      })
      for (const at of [2.2, 4.6]) this.star(g, 'TRRR!', V * (side < 0 ? 0.64 : 0.36), 320, 1, t - at)
    }
    if (glad) { if (t < 9 && this.dice.next() < 0.6) { const c0 = this.dice.pick(['#ffbf56', '#79f4cc', '#ff5a5a', '#8fb7ff', '#fff']); this.toss('paper', this.dice.between(500, 1600), 120, this.dice.between(-60, 60), 40, { c: c0, light: 0.1, life: 5 }) } const k = part1(t, 6.3, 6.6); g.save(); g.globalAlpha = k; this.big(g, engine ? 'ZNOWU CHŁODNY!' : 'NOWA GUMA!', V / 2, 330, 84 * (1.4 - 0.4 * k), '#c6fff0', '#3fd6a0', V * 0.9); g.restore() }
  }

  // ==== 3. Tow truck ====
  wreckIt() { const c = this.car; Object.assign(c.gone, { bumper: true, lamp: true, crack: true, hood: true, hub: true }); c.d = 0.62; for (const [x, y, p] of [[170, -64, 1.5], [196, -50, 1.3], [120, -72, 1.1], [-60, -50, 0.8]]) c.hit(x, y, p); c.lid = 0.5; c.dirty = true }
  truck(g, tilt, lamps, seats = []) {
    const { rect, shape, fade, glow, word, box, line, disc } = brush(g), t = this.v
    g.save(); g.scale(1, 0.05); const s = g.createRadialGradient(-170, 0, 60, -170, 0, 560); s.addColorStop(0, 'rgba(2,2,12,.8)'); s.addColorStop(1, 'rgba(2,2,12,0)'); g.fillStyle = s; g.fillRect(-800, -700, 1400, 1400); g.restore()
    rect(-470, -74, 700, 24, fade(0, -74, 0, -50, '#3a4052', '#181b28'), 2.4, 3)
    // Cab
    shape([[14, -56, 1], [14, -226, 1], [30, -252], [150, -254], [176, -240], [212, -160], [258, -146], [270, -118], [270, -48, 1]], fade(0, -254, 0, -50, '#ffd05c', '#ff9a2a', '#b8531c'), 2.8); shape([[52, -232, 1], [144, -233], [156, -224], [186, -160, 1], [52, -160, 1]], fade(0, -232, 0, -160, '#20364e', '#5d86a0', '#182434'), 2.2)
    if (seats.length) { const p = new Path2D('M52 -232 L144 -233 L156 -224 L186 -160 L52 -160Z'); g.save(); g.clip(p); seats.forEach((id, i) => this.person(g, id, i ? 84 : 134, 12, 1.08, 1, { hold: 'none' }, i ? 1 : 0)); g.restore() }
    g.globalAlpha = 0.35; shape([[76, -162, 1], [112, -230, 1], [130, -230, 1], [94, -162, 1]], '#e6f6ff', 0); g.globalAlpha = 1
    line([[40, -150], [44, -64]], 'rgba(40,10,10,.6)', 2.4); line([[16, -104], [268, -104]], '#fff3d8', 5); rect(246, -134, 24, 24, lamps ? '#fffbe0' : '#e8eef6', 1.8, 4); if (lamps) glow(290, -122, 260, 90, '#fff0b888'); rect(238, -70, 44, 22, '#20242f', 2, 4); word('POMOC', 122, -134, 21, '#7a2c12'); word('DROGOWA', 122, -113, 21, '#7a2c12')
    const k = max(0, sin(t * 7)) ** 2, q = max(0, -sin(t * 7)) ** 2; rect(58, -272, 92, 20, '#2a2f3c', 2, 5); rect(62, -288, 38, 20, k > 0.3 ? '#ffe0a0' : '#e0861c', 1.8, 6); rect(108, -288, 38, 20, q > 0.3 ? '#ffe0a0' : '#e0861c', 1.8, 6); glow(80, -280, 260, 190, '#ff9a24aa', k); glow(128, -280, 260, 190, '#ff9a24aa', q)
    // Bed, hinged at the cab; its low end reaches the road
    g.save(); g.translate(0, -84); g.rotate(-tilt * 0.13); rect(-640, -12, 646, 20, fade(0, -12, 0, 8, '#ffc04a', '#a4581a'), 2.4, 3); box(-636, -12, 640, 5, '#fff0c0'); for (let i = 0; i < 12; i++) shape([[-628 + i * 54, 8, 1], [-606 + i * 54, 8, 1], [-618 + i * 54, -6, 1], [-636 + i * 54, -6, 1]], '#1a1822', 0); rect(-632, 10, 200, 28, fade(0, 10, 0, 38, '#2a3148', '#141828'), 2, 3); word('CLASSIC CUSTOMS', -532, 31, 19, '#ffe2a6'); rect(-30, -66, 34, 56, '#3a4052', 2.2, 4); disc(-14, -38, 17, '#8d97a8', 2); g.restore()
    for (const x of [-372, -262, 190]) { g.fillStyle = '#08070d'; g.beginPath(); g.arc(x, -42, 54, PI, 0); g.fill(); tyre(g, x, -38, 42) }
  }
  tow(g, t, { talk, lips, where }) {
    this.enter('tow'); this.once('hurt', () => this.wreckIt())
    const c = this.car, { line, glow } = brush(g), V = this.V, come = part1(t, 0.3, 2.3), away = clamp((t - 9.7) / 1.9) ** 2, load = part1(t, 6.3, 9.1), tilt = part1(t, 5.6, 6.3) - part1(t, 9, 9.6), X = 1390 + 1150 * (1 - come) + 1500 * away, voice = this.mouth(lips, talk)
    // Height of the road or of the bed under a point, s from the hinge
    const ground = (s) => { const on = clamp((s + 660) / 40), slope = (84 + 12) - tilt * 0.13 * -s; return on * max(0, slope) }
    const sx = mix(-1010, -322, load), ax = 135 * S, rear = ground(sx - ax), front = ground(sx + ax), carX = away > 0 ? X - 322 : 1390 + sx, carY = FLOOR - (rear + front) / 2, lean = atan2(-(front - rear), 2 * ax), roll = load * 16
    const meet = part1(t, 2.2, 3.5), back = part1(t, 7, 8.5), zx = mix(mix(1330, 820, meet), 1480, back), gone = part1(t, 7.7, 9.5), px = mix(590, 1500, gone), near = part1(t, 2.7, 3.4) - part1(t, 6.1, 6.9), narrow = V < 1000
    this.view(g, where, mix(mix(this.wide(960, 720), this.wide(1120, 1000), part1(t, 6.3, 7.4)), 706, near), mix(470, 520, near), mix(0.92, narrow ? 1.45 : 1.75, near), () => {
      const walker = (id, x, dir, q, n, left = 1) => { g.save(); g.globalAlpha = left; const p = this.person(g, id, x, FLOOR + 24, F, dir, q, n); g.restore(); return p }, seats = back >= 1 ? (gone >= 1 ? ['Z', this.pilot] : ['Z']) : []
      g.save(); g.translate(X, FLOOR + 6 + 1.5 * sin(t * 40) * (come < 1 || away > 0 ? 1 : 0.3)); this.truck(g, tilt, true, seats); g.restore()
      if (t > 5.9 && t < 9.5) line([[carX + 200 * S * cos(lean), carY - 46 * S + 200 * S * sin(lean)], [X - 20, FLOOR - 124]], '#1a1822', 5), line([[carX + 200 * S * cos(lean), carY - 46 * S + 200 * S * sin(lean)], [X - 20, FLOOR - 124]], '#c3ccd8', 2.2)
      g.save(); g.translate(carX, carY); g.rotate(lean); g.scale(S, S); c.show(g, 1, { flat: [0, 1], spin: roll, shadow: 1 - load }); g.restore(); this.steam(g, carX + 160 * S, carY - 88 * S, 0.5, 12, 210)
      if (gone === 0) { const p = walker(this.pilot, px, 1, { hold: 'none' }, 1); this.once('sad', () => p.feel('shame', 7)); if (t > 5.2) this.once('sigh', () => p.play('shrug', 1.5)) }
      if (t > 2.2 && back === 0) { const p = walker('Z', zx, -1, { walk: meet < 1 ? 1 : 0, talk, voice, hold: 'none' }); if (meet >= 1 && !talk && t > 3.2) this.once('shake', () => p.feel('smirk', 3)) }
      // Both walk along the truck and climb into the cab
      if (back > 0 && back < 1) walker('Z', zx, 1, { walk: 1, hold: 'none' }, 0, clamp((1 - back) * 9))
      if (gone > 0 && gone < 1) walker(this.pilot, px, 1, { walk: 1, hold: 'none' }, 1, clamp((1 - gone) * 9))
      if (away > 0) this.steam(g, X - 640, FLOOR - 20, 0.5, 9, 90)
    })
    if (t < 3) { const k = 1 - part1(t, 2.5, 2.9); g.save(); g.globalAlpha = k; this.big(g, 'AUTO UNIERUCHOMIONE', V / 2, 300, 66, '#ffe27a', '#ff8a2e', V * 0.92); g.restore() }
    if (t > 9.9) { const k = part1(t, 10.1, 10.5); g.save(); g.globalAlpha = k; this.big(g, 'JEDZIEMY DO ZIOMKA', V / 2, 300, 68, '#fff', '#ffd27a', V * 0.92); g.restore() }
  }

  // ==== 4. Podium of a duel ====
  podium(g, t, { pair, tie, speaker, lips }) {
    this.enter('podium'); const V = this.V, { rect, fade, word, glow, box } = brush(g), voice = this.mouth(lips, speaker !== '')
    if (t < 7 && this.dice.next() < 0.7) this.toss('paper', this.dice.between(560, 1540), 60, this.dice.between(-70, 70), 60, { c: this.dice.pick(['#ffbf56', '#79f4cc', '#ff5a5a', '#8fb7ff', '#fff']), light: 0.09, life: 7 })
    this.view(g, 'track', 1021, 490, V < 1000 ? 1.05 : 1.12, () => {
      for (const [id, x, dir] of [['P', 560, 1], ['N', 1490, -1]]) this.person(g, id, x, 676, 1.3, dir, {}, 7)
      const steps = tie ? [[900, 78], [1142, 78]] : [[905, 112], [1146, 58]]
      steps.forEach(([x, h], i) => { const y = 772 - h; rect(x - 118, y, 236, h + 30, i && !tie ? fade(0, y, 0, 800, '#d8e0ec', '#7c879c') : fade(0, y, 0, 800, '#ffe27a', '#c9771e'), 2.8, 4); box(x - 116, y, 232, 8, 'rgba(255,255,255,.55)'); word(tie ? '=' : i + 1, x, y + 62 + (i && !tie ? -8 : 10), tie ? 66 : i ? 52 : 74, '#1b1422') })
      pair.forEach((id, i) => { const [x, h] = steps[i], hop = speaker === '' ? max(0, sin(t * 5 + i * 2)) * (i && !tie ? 0 : 16) : 0, talk = speaker === i, p = this.person(g, id, x, 774 - h - hop, 1.5, i ? -1 : 1, { talk, voice, hold: 'none' }, i); this.once('p' + i, () => { if (i && !tie) p.feel('doubt', 4); else p.play('cheer', 4) }); if (speaker !== '' && !talk) this.once('l' + speaker + i, () => p.feel(i ? 'suspicion' : 'smirk', 5)) })
      // The golden rim hangs over the winner, or exactly between the two
      const gx = tie ? 1021 : 905, gy = 276 + 5 * sin(t * 1.7), a = t * 0.9; glow(gx, gy, 200, 200, '#ffcf5acc', 0.7 + 0.2 * sin(t * 3)); g.save(); g.translate(gx, gy); g.scale(1.42, 1.42); g.rotate(a)
      const { disc, shape } = brush(g); disc(0, 0, 33, fade(-30, -30, 30, 30, '#fff3b0', '#ffc22e', '#a8660f'), 2); disc(0, 0, 26, '#2a1a10', 1); for (let i = 0; i < 5; i++) { g.rotate(TAU / 5); shape([[-4, -4, 1], [-8, -26, 1], [8, -26, 1], [4, -4, 1]], fade(0, -26, 0, 0, '#ffe58a', '#d08a1c'), 1) } disc(0, 0, 8, '#fff0b0', 1.4); g.restore()
      if (tie) { g.save(); g.translate(gx, gy); g.rotate(0.2); g.strokeStyle = INK; g.lineWidth = 5; g.setLineDash([12, 9]); g.beginPath(); g.moveTo(0, -62); g.lineTo(0, 62); g.stroke(); g.restore() }
    })
  }
}
