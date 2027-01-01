import { CAST } from './Cast.js'
import { Random, Springs, reach, face, ease, mix, clamp, TAU } from './Motion.js'

// A hero drawn from bones: feet at the origin, about 205 units tall, looking to
// the right. The head has its own scale where the skull is 100 units high.
const { sin, cos, min, max, abs, atan2, hypot, exp } = Math
const INK = '#161120', HEAD = 0.44
const memo = new Map()
export function shade(hex, k, to = k < 0 ? [18, 10, 40] : [255, 240, 214]) {
  const key = hex + k
  if (!memo.has(key)) {
    const a = abs(k), n = parseInt(hex.slice(1), 16)
    memo.set(key, '#' + [n >> 16, (n >> 8) & 255, n & 255].map((v, i) => Math.round(mix(v, to[i], a)).toString(16).padStart(2, '0')).join(''))
  }
  return memo.get(key)
}
// Closed smooth path through [x, y] or [x, y, 1] for a corner.
export function loop(p, closed = true) {
  const q = new Path2D(), n = p.length, at = (i) => p[(i + n) % n]
  q.moveTo(p[0][0], p[0][1])
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i), b = at(i + 1), o = closed || i ? at(i - 1) : a, c = closed || i < n - 2 ? at(i + 2) : b
    const k = 0.17, u = a[2] ? 0 : k, w = b[2] ? 0 : k
    q.bezierCurveTo(a[0] + (b[0] - o[0]) * u, a[1] + (b[1] - o[1]) * u, b[0] - (c[0] - a[0]) * w, b[1] - (c[1] - a[1]) * w, b[0], b[1])
  }
  if (closed) q.closePath()
  return q
}

export class Puppet {
  constructor(id, seed = id.charCodeAt(0)) {
    this.id = id; this.who = CAST[id]; this.rng = new Random(seed * 7919)
    this.face = new Springs(face('calm'), 130, 0.85)
    this.body = new Springs({ lean: 0, bob: 0, shrug: 0, turn: 0, look: 0, lookY: 0, twist: 0, sway: 0 }, 60, 0.75)
    this.hands = new Springs({ rx: 42, ry: -101, ra: 0.05, lx: -36, ly: -84, le: 1, re: 0 }, 70, 0.78)
    this.t = null; this.mood = 'calm'; this.moodUntil = 0; this.blinkAt = 1 + this.rng.next() * 3; this.act = null; this.idleAt = 1 + this.rng.next() * 5
    this.beatAt = 0; this.gesture = 'open'; this.level = 0.85; this.talked = false; this.side = 1; this.flip = 1; this.dart = [0, 0]; this.dartAt = 0
  }
  feel(mood, seconds = 2.5) { if (!face(mood)) return; this.mood = mood; this.moodUntil = (this.t || 0) + seconds }
  play(name, length) { this.act = { name, from: this.t || 0, length } }

  // One moment of life. q: { t, talk, voice, gaze, walk, alarm, drinks }
  live(q) {
    const w = this.who, r = this.rng, t = q.t
    if (this.t === null || t < this.t || t - this.t > 1.5) { this.t = t; this.idleAt = t + r.between(0.4, 5); this.blinkAt = t + r.between(0.5, 4); this.moodUntil = this.beatAt = this.dartAt = 0 }
    const dt = min(0.1, t - this.t)
    this.t = t; const item = (this.item = q.hold ?? w.hold ?? 'bottle')
    const talk = !!q.talk, voice = (talk && q.voice) || { open: 0, wide: 0, round: 0, teeth: 0, loud: 0 }
    if (talk !== this.talked) {
      this.talked = talk; this.act = null; this.idleAt = t + r.between(1.5, 5)
      if (talk) this.feel(r.pick(w.temper), 60); else { this.feel('calm', 0); this.beatAt = 0 }
    }
    if (!talk && t > this.moodUntil) this.mood = q.alarm && r.next() < w.nervous ? r.pick(['fear', 'awkward', 'suspicion']) : r.pick(['calm', 'calm', 'joy', 'doubt', 'smirk', 'tired', 'calm']), (this.moodUntil = t + r.between(2, 5))
    if (!talk && !this.act && t > this.idleAt && !q.walk) {
      const can = ['nod', 'scratch', 'shrug', 'glance']
      if (item === 'tool' || item === 'cuffs' || item === 'tray') can.splice(1, 2)
      if (item === 'bottle' && q.drinks !== false) can.push('drink', 'drink', 'drink')
      if (w.arm === 'rest' && can.length > 2) can.splice(1, 1)
      const name = r.pick(can)
      this.play(name, { nod: 1.5, scratch: 2.7, shrug: 1.5, glance: 2, drink: 4.2, laugh: 2.3, toast: 2.6 }[name])
      this.idleAt = t + this.act.length + r.between(1.5, 6)
    }
    if (this.act && t > this.act.from + this.act.length) this.act = null
    const a = this.act, u = a ? (t - a.from) / a.length : 0, hold = a ? ease(u / 0.22) * ease((1 - u) / 0.22) : 0

    const f = face(this.mood), b = { lean: 0, bob: 0, shrug: 0, turn: 0, look: 0, lookY: 0, twist: 0, sway: 0 }
    const h = { rx: 43, ry: -102, ra: 0.06, lx: -38, ly: -83, le: w.arm === 'rest' ? 0 : 1, re: 0 }
    if (item === 'papers' || item === 'notes') { h.rx = 36; h.ry = -103; h.ra = -0.16 }
    if (item === 'none') { h.rx = 37; h.ry = -84; h.re = 0 }
    if (item === 'phone') { h.rx = 37; h.ry = -84; h.re = 0 }
    if (item === 'wrench') { h.rx = 42; h.ry = -108; h.ra = 0.35 }
    if (item === 'desk') { h.rx = 40; h.ry = -92; h.re = 0; h.lx = -20; h.ly = -88 }
    if (w.arm === 'rest') { h.lx = -9 + sin(t) * 0.6; h.ly = -95 + sin(t * 1.3); b.sway = 0.045 * sin(2 * t) + 0.02 * sin(3 * t) }
    b.sway += 0.012 * sin(t * 0.7 + this.who.sh)

    // Eyes: they dart in small steps and rest on the one who speaks.
    if (t > this.dartAt) { this.dart = [r.between(-0.22, 0.22), r.between(-0.15, 0.15)]; this.dartAt = t + r.between(0.5, 2.2) }
    const gaze = q.gaze ?? 1
    let side = gaze < 0 ? -1 : 1
    if (a?.name === 'glance') { side = u < 0.75 ? -side : side; b.lookY = -0.1 }
    if (a?.name === 'drink' || a?.name === 'toast') side = 1
    if (side !== this.side) { this.side = side; this.blinkAt = min(this.blinkAt, t) }
    this.flip += (side - this.flip) * (1 - exp(-dt * 13))
    b.look = 0.35 + this.dart[0]; b.lookY += this.dart[1] * 0.8 + (q.gazeY || 0)

    if (talk) {
      const loud = voice.loud
      f.open = max(f.open * 0.25, voice.open); f.wide = mix(f.wide * 0.5, voice.wide, 0.7); f.round = voice.round; f.teeth = max(f.teeth * 0.4, voice.teeth)
      f.brow += loud * 0.45 - 0.1; f.nod += 0.13 * loud - 0.05
      b.lean = 0.025 + 0.04 * loud; b.bob = loud * 1.4; b.twist = 0.03 * sin(t * 2.3)
      if (t > this.beatAt && loud > 0.3) { this.gesture = r.pick(['open', 'point', 'chop', 'chest', 'open', 'count']); this.beatAt = t + r.between(0.9, 2.1) }
      const e = loud * 9, beat = sin(t * 9)
      if (w.arm !== 'rest') [h.lx, h.ly, h.le] = { open: [-57 - e * 0.4, -113 - e, 0], point: [-4 + e, -108 - e * 1.3, 1], chop: [4, -106 - e * 0.8 + beat * 5 * loud, 1], chest: [-6, -116 + beat * 2 * loud, 1], count: [-48, -124 + beat * 3 * loud, 0] }[this.gesture]
      h.ry -= e * 0.9; if (item === 'none' || item === 'desk' || item === 'phone') { h.rx = 47 + e * 0.5; h.ry = -108 - e } h.ra += 0.1 * sin(t * 5) * loud; if (w.arm === 'rest') h.rx += e * 0.5
    }
    this.tip = 0; this.palm = talk ? this.gesture : 'rest'
    if (item === 'phone') { h.lx = -15; h.ly = -167 + sin(t * 1.7); h.le = 0; this.palm = 'phone' }
    if (a) switch (a.name) {
      case 'nod': f.nod += 0.16 * hold * (0.5 + 0.5 * sin(u * 19)); break
      case 'scratch': h.lx = mix(h.lx, -13, hold); h.le = 0; h.ly = mix(h.ly, -193, hold) + 2.4 * hold * sin(t * 17); f.tilt += 0.1 * hold; f.skew += 0.6 * hold; this.palm = 'scratch'; break
      case 'shrug': b.shrug = 7 * hold; h.le = 0; h.lx = mix(h.lx, w.arm === 'rest' ? h.lx : -52, hold); h.ly = mix(h.ly, w.arm === 'rest' ? h.ly : -108, hold); h.rx += 8 * hold; f.brow += 0.6 * hold; f.tilt += 0.11 * hold; f.smile -= 0.5 * hold; this.palm = 'open'; break
      case 'laugh': Object.assign(f, face('laugh')); f.open = 0.35 + 0.3 * abs(sin(t * 11)); b.shrug = 3 * hold * abs(sin(t * 11)); b.lean = -0.06 * hold; b.bob = 1.6 * sin(t * 22) * hold; break
      case 'point': h.rx = mix(h.rx, 57, hold); h.ry = mix(h.ry, -138, hold) + 2 * sin(t * 12) * hold; h.re = 1; b.lean = 0.05 * hold; f.slant += 0.4 * hold; break
      case 'slam': { const z = u < 0.3 ? ease(u / 0.3) : u < 0.42 ? 1 - ease((u - 0.3) / 0.12) : 0; h.rx = 46; h.ry = -96 - 74 * z; h.re = 1; Object.assign(f, face('anger')); b.lean = u > 0.36 ? 0.12 * hold : -0.05 * z; break }
      case 'cheer': h.rx = mix(h.rx, 40, hold); h.ry = mix(h.ry, -190 + 7 * sin(t * 13), hold); h.re = 1; if (w.arm !== 'rest') { h.lx = mix(h.lx, -42, hold); h.ly = mix(h.ly, -190 - 7 * sin(t * 13), hold); h.le = 0 } Object.assign(f, face('laugh')); b.bob = 5 * abs(sin(t * 8)) * hold; break
      case 'shh': h.rx = mix(h.rx, 14, hold); h.ry = mix(h.ry, -166, hold); h.re = 1; f.round = 0.8; f.brow = 0.5; break
      case 'toast': h.re = 1; h.rx = mix(h.rx, 55, hold); h.ry = mix(h.ry, -158, hold) + 2 * sin(t * 6) * hold; h.ra = mix(h.ra, 0.22, hold); Object.assign(f, face('joy')); b.lean = 0.05 * hold; break
      case 'drink': {
        // Lift, seal the lips, three swallows, lower, breathe out.
        const lift = ease((u - 0.04) / 0.22) * ease((0.86 - u) / 0.2), sip = ease((u - 0.24) / 0.1) * ease((0.68 - u) / 0.1)
        this.tip = lift; h.re = 1; f.nod -= 0.3 * sip + 0.05 * lift; f.lid = mix(f.lid, 0.25, sip); f.smile = mix(f.smile, 0, lift); f.round = max(f.round, lift * 0.9); f.open = 0.12 * lift; f.brow += 0.25 * sip
        this.gulp = sip * max(0, sin(u * 34)); this.level = max(0.12, this.level - dt * 0.1 * sip)
        if (u > 0.84) { f.open = 0.35 * ease((1 - u) / 0.14); f.lid = 0.4; f.smile = 0.6 }
        break
      }
    }
    if (a?.name !== 'drink') { this.gulp = 0; if (!a && this.level < 0.16 && r.next() < dt * 0.2) this.level = 0.9 }

    if (item === 'mic') { h.rx = talk ? 37 : 52; h.ry = talk ? -126 : -118; h.re = talk ? 1 : 0; h.ra = talk ? -0.5 : 0.5 }
    if (item === 'tray') { h.rx = 42; h.ry = -136 + sin(t * 2.4) * 0.8; h.re = 0; h.ra = 0.03 * sin(t * 3); h.lx = -14; h.ly = -98; h.le = 1 }
    if (item === 'cuffs') { h.rx = 36; h.ry = -84; h.re = 0; h.ra = 0.3; h.lx = 30; h.ly = -81; h.le = 0 }
    // Blinking belongs to the lids alone, so it is not smoothed.
    let lid = 1
    if (t > this.blinkAt) { const k = (t - this.blinkAt) / 0.17; lid = k < 1 ? abs(1 - 2 * k) : 1; if (k >= 1) this.blinkAt = t + (r.next() < 0.18 ? 0.12 : r.between(1.6, 5.2)) }
    this.f = this.face.step(dt, f); this.b = this.body.step(dt, b); this.h = this.hands.step(dt, h, a?.name === 'drink' ? 110 : 70)
    this.lid = lid
    // A blow is posed by the scene itself: a spring would come late
    if (q.pose) { for (const k in this.h) if (k in q.pose) this.h[k] = q.pose[k]; if ('lean' in q.pose) this.b.lean = q.pose.lean; if (q.pose.both) this.palm = 'hold' }
    // Lips follow the voice at once: a spring would come late.
    if (talk) { this.f.open = f.open; this.f.round = f.round }
    this.breath = sin(t * 1.75 + this.who.sh)
    return this
  }

  draw(g, q) {
    this.live(q)
    const w = this.who, { f, b, h } = this, t = q.t, dir = q.dir || 1, flash = q.flash
    const walk = clamp(q.walk || 0), ph = t * 8.2
    this.g = g; this.flash = flash; this.way = dir
    g.save()
    g.lineJoin = g.lineCap = 'round'
    // Contact shadow
    g.fillStyle = 'rgba(4,4,16,.42)'; g.beginPath(); g.ellipse(-2, 1, 48, 8, 0, 0, TAU); g.fill()
    g.scale(w.tall * 0.5 + 0.5, w.tall)
    const bob = walk * abs(sin(ph)) * 3 - this.breath * 0.5 - b.bob * 0.6, hipY = -91 - bob
    // Legs with planted feet
    for (const s of [-1, 1]) {
      const step = walk ? sin(ph + (s > 0 ? 0 : Math.PI)) : 0, up = walk ? max(0, cos(ph + (s > 0 ? 0 : Math.PI))) : 0
      this.leg(s * 10 - 1, hipY, s * (15 - 7 * walk) + (s > 0 ? q.pose?.step || 0 : 0) + step * 21 * walk, -9 - up * 11 * walk, s < 0)
    }
    g.translate(0, hipY); g.rotate(b.lean + b.sway); g.translate(0, -hipY - bob)
    const sh = w.sh, y0 = -141 - b.shrug * 0.5 - this.breath * 0.7
    const L = [-sh * 0.86, y0 + 5], R = [sh * 0.8, y0 + 5]
    const neck = [1, -148 - b.shrug * 0.25 - this.breath * 0.6]
    this.neck(neck)
    this.torso(y0, dir)
    // Where the lips are, for the bottle
    const nod = f.nod + b.lean * 0.4, m = this.toHead(neck, nod + f.tilt, 25, -17)
    let hx = h.rx, hy = h.ry - b.shrug * 0.3, ha = h.ra
    if (this.tip > 0) {
      const a = mix(ha, -1.62, ease(this.tip)), reachIn = [m[0] - sin(a) * 28.5, m[1] + cos(a) * 28.5]
      const near = ease(this.tip * 1.05); hx = mix(hx, reachIn[0], near) + sin(this.tip * Math.PI) * 9; hy = mix(hy, reachIn[1], near); ha = a
    }
    const behind = this.palm === 'scratch'; this.tool = q.tool
    if (behind) this.arm(L, [h.lx, h.ly], h.le, this.palm)
    this.head(neck, nod, dir)
    if (!behind) this.arm(L, [h.lx, h.ly], h.le, this.palm)
    if (w.wear === 'waiter') this.form(loop([[h.lx - 17, h.ly - 5], [h.lx - 4, h.ly - 9], [h.lx + 2, h.ly - 5], [h.lx + 1, h.ly + 30, 1], [h.lx - 14, h.ly + 33, 1]]), this.fade(h.lx - 16, 0, h.lx + 2, 0, '#c4cddd', '#ffffff'), { ink: 1.1 })
    this.arm(R, [hx, hy], h.re, 'grip', ha)
    g.restore()
  }
  toHead([x, y], a, u, v) { const s = HEAD; return [x + s * (u * cos(a) - v * sin(a)), y + s * (u * sin(a) + v * cos(a))] }

  // Filled, shaded and inked shape; the patrol lights catch its edge.
  form(path, fill, { ink = 1.5, inkColor = INK, rim = 0 } = {}) {
    const { g, flash } = this
    if (ink) { g.strokeStyle = inkColor; g.lineWidth = ink * 2; g.stroke(path) }
    g.fillStyle = fill; g.fill(path)
    if (flash && flash.k > 0.03 && rim) {
      g.save(); g.clip(path); g.translate(-flash.side * 0.9, 0); g.strokeStyle = flash.color; g.globalAlpha = flash.k * rim * 0.62; g.globalCompositeOperation = 'lighter'
      g.lineWidth = 2.1; g.stroke(path); g.globalAlpha *= 0.4; g.lineWidth = 6; g.stroke(path); g.restore()
    }
  }
  within(path, draw) { const { g } = this; g.save(); g.clip(path); draw(g); g.restore() }
  fade(x0, y0, x1, y1, ...stops) { const a = this.g.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => a.addColorStop(i / (stops.length - 1), c)); return a }
  line(p, color, width) { const { g } = this; g.strokeStyle = color; g.lineWidth = width; g.stroke(loop(p, false)) }

  // A limb is one outline round two bones, thick at the root.
  limb(ax, ay, jx, jy, bx, by, w0, w1, w2) {
    const u = atan2(jy - ay, jx - ax), v = atan2(by - jy, bx - jx), n = (a, r) => [-sin(a) * r, cos(a) * r]
    let d = v - u; d = atan2(sin(d), cos(d)); const c = u + d / 2, k = 1 / max(0.72, cos(d / 2))
    const [p, q, r] = [n(u, w0), n(c, w1 * k), n(v, w2)]
    return loop([[ax + p[0], ay + p[1]], [mix(ax, jx, 0.5) + mix(p[0], q[0], 0.35) * 1.06, mix(ay, jy, 0.5) + mix(p[1], q[1], 0.35) * 1.06], [jx + q[0], jy + q[1]], [bx + r[0], by + r[1], 1], [bx - r[0], by - r[1], 1], [jx - q[0], jy - q[1]], [mix(ax, jx, 0.5) - mix(p[0], q[0], 0.35) * 1.06, mix(ay, jy, 0.5) - mix(p[1], q[1], 0.35) * 1.06], [ax - p[0], ay - p[1]], [ax - cos(u) * w0 * 0.8, ay - sin(u) * w0 * 0.8]])
  }
  leg(hx, hy, fx, fy, far) {
    const { who: w } = this, k = reach(hx, hy, fx, fy, 41, 42, -1), c = shade(w.trousers, far ? -0.25 : 0)
    // Boot first, the trouser leg falls over it
    const boot = loop([[k.x - 7, k.y - 8], [k.x + 6, k.y - 8], [k.x + 9, k.y - 1], [k.x + 20, k.y + 3], [k.x + 22, k.y + 8.6, 1], [k.x - 8, k.y + 8.6, 1]])
    this.form(boot, this.fade(k.x, k.y - 8, k.x + 6, k.y + 9, '#4b3a34', '#1f1a22'))
    this.g.fillStyle = '#c9c2b4'; this.g.fillRect(k.x - 8.5, k.y + 6.4, 31, 2.6)
    this.line([[k.x + 6, k.y - 2], [k.x + 11, k.y + 0.6]], '#d9c9a8', 1)
    const p = this.limb(hx, hy, k.jx, k.jy, k.x, k.y - 1, 12.5, 10, 9.4)
    this.form(p, this.fade(hx - 12, 0, hx + 13, 0, shade(c, -0.35), c, shade(c, 0.13)))
    this.line([[k.jx - 7, k.jy - 3], [k.jx + 1, k.jy + 1], [k.jx + 8, k.jy - 2]], shade(c, -0.45), 1.1)
    this.line([[k.x - 7, k.y - 9], [k.x + 1, k.y - 6], [k.x + 8, k.y - 9]], shade(c, -0.45), 1)
  }
  neck([x, y]) {
    const { who: w } = this, p = loop([[x - 10, y - 14], [x + 9, y - 12], [x + 12, y + 7], [x - 14, y + 7]])
    this.form(p, this.fade(0, y - 12, 0, y + 8, shade(w.skin, -0.42), shade(w.skin, -0.16)))
    // Adam's apple moves with every swallow
    this.g.fillStyle = shade(w.skin, -0.05); this.g.beginPath(); this.g.ellipse(x + 8.5, y - 1 - 4 * (this.gulp || 0), 2.2, 2.8, 0, 0, TAU); this.g.fill()
  }
  torso(y, dir) {
    const { who: w, g, breath } = this, s = w.sh, c = w.shirt, b = w.belly, z = y + 1
    const p = loop([[-9, z - 6], [-s * 0.72, z - 1], [-s - 1, z + 8], [-s * 0.93, z + 27], [-s * 0.8 - b * 0.25, z + 44], [-s * 0.79, z + 58, 1], [s * 0.78, z + 58, 1], [s * 0.8 + b * 0.75, z + 42], [s * 0.93 + b * 0.35 + breath * 0.4, z + 24], [s + 0.5, z + 8], [s * 0.7, z - 1], [11, z - 6]])
    this.form(p, this.fade(-s, 0, s + 6, 12, shade(c, -0.42), c, shade(c, 0.16)), { ink: 1.7, rim: 0.8 })
    this.within(p, () => {
      const dark = shade(c, -0.36), lite = shade(c, 0.28)
      if (w.wear === 'check') {
        g.globalAlpha = 0.5
        for (let i = -4; i < 5; i++) { this.line([[i * 9 - 2, z - 8], [i * 8.4 + 1, z + 26], [i * 8, z + 60]], i % 2 ? shade(c, -0.5) : w.trim, i % 2 ? 2.6 : 0.8); this.line([[-s - 2, z + 6 + i * 11 + 22], [0, z + 10 + i * 11 + 22], [s + 8, z + 5 + i * 11 + 22]], i % 2 ? shade(c, -0.5) : w.trim, i % 2 ? 2.6 : 0.8) }
        g.globalAlpha = 1
      }
      if (w.wear === 'vest') {
        this.form(loop([[-7, z - 9, 1], [9, z - 9, 1], [13, z + 60, 1], [-4, z + 60, 1]]), this.fade(0, z, 0, z + 60, '#efe5cf', '#b7a88c'), { ink: 0.8 })
        for (const x of [-s * 0.55, s * 0.62]) this.form(loop([[x - 8, z + 30], [x + 8, z + 30], [x + 8, z + 44], [x - 8, z + 44]]), shade(c, -0.14), { ink: 0.7 })
      }
      if (w.wear === 'suit') {
        this.form(loop([[-9, z - 9, 1], [13, z - 9, 1], [6, z + 40, 1]]), this.fade(0, z, 0, z + 38, '#f3f6fb', '#b9c6da'), { ink: 0.8 })
        this.form(loop([[0, z - 4], [5, z - 4], [7.6, z + 27], [4.4, z + 34, 1], [1, z + 27]]), this.fade(0, z, 7, z, shade(w.trim, -0.3), w.trim), { ink: 0.8 })
        for (const d of [-1, 1]) this.form(loop([[2 + d * 9, z - 9, 1], [2 + d * 20, z + 9, 1], [2 + d * 14, z + 13, 1], [5 + d * 1.4, z + 41, 1]]), shade(c, d < 0 ? -0.2 : 0.1), { ink: 0.9 })
        g.fillStyle = '#d8b04a'; for (const v of [45, 53]) { g.beginPath(); g.arc(6, z + v, 1.5, 0, TAU); g.fill() }
      }
      if (w.wear === 'blazer') {
        this.form(loop([[-12, z - 9, 1], [16, z - 9, 1], [11, z + 26], [7, z + 60, 1], [1, z + 60, 1], [-3, z + 26]]), this.fade(0, z, 0, z + 58, '#ffffff', '#b4c0d4'), { ink: 0.8 })
        this.form(loop([[-3, z - 9, 1], [9, z - 9, 1], [4, z + 9, 1]]), shade(w.skin, -0.16), { ink: 0.6 }); for (const v of [16, 28, 40]) { g.fillStyle = '#8d99b0'; g.beginPath(); g.arc(4.6, z + v, 1.1, 0, TAU); g.fill() }
        for (const d of [-1, 1]) this.form(loop([[2 + d * 11, z - 10, 1], [2 + d * 23, z + 8, 1], [2 + d * 17, z + 13, 1], [4 + d * 5, z + 45, 1]]), shade(c, d < 0 ? 0.05 : 0.2), { ink: 0.9 })
        this.line([[-s * 0.7, z + 40], [-s * 0.36, z + 41]], shade(c, 0.35), 1.2)
      }
      if (w.wear === 'waiter') {
        for (const d of [-1, 1]) this.form(loop([[2 + d * 15, z - 8, 1], [2 + d * 24, z + 2, 1], [2 + d * 27, z + 60, 1], [4, z + 60, 1], [4, z + 30, 1]]), shade(w.trim, d < 0 ? 0 : 0.12), { ink: 0.9 })
        for (const v of [36, 45]) { g.fillStyle = '#d8b04a'; g.beginPath(); g.arc(7, z + v, 1.4, 0, TAU); g.fill() }
      }
      if (w.wear === 'uniform') {
        this.form(loop([[-s * 0.72, z + 8], [-s * 0.2, z + 9], [-s * 0.24, z + 21], [-s * 0.68, z + 20]]), shade(c, 0.1), { ink: 0.8 }); g.fillStyle = w.badge; g.beginPath(); g.arc(17, z + 14, 4, 0, TAU); g.fill()
        g.fillStyle = w.trim; g.fillRect(-s - 4, z + 36, s * 2 + 16, 3.4); this.line([[3, z - 6], [5, z + 24], [4, z + 60]], dark, 1.2)
        this.form(loop([[-8, z - 9, 1], [11, z - 9, 1], [3, z + 6, 1]]), '#cfdcef', { ink: 0.8 })
      }
      if (w.wear === 'overall') {
        this.line([[3, z - 6], [5, z + 24], [4, z + 60]], '#c9ccd2', 1.3); this.line([[4.4, z - 6], [6.4, z + 24], [5.4, z + 60]], dark, 0.8)
        g.fillStyle = 'rgba(18,14,20,.35)'; for (const [x, v, r] of [[-14, 40, 7], [17, 47, 5], [-20, 28, 4]]) { g.beginPath(); g.ellipse(x, z + v, r, r * 0.6, 0.5, 0, TAU); g.fill() }
        this.line([[-s, z + 15.5], [0, z + 20], [s + 6, z + 14.5]], w.trim, 0.9)
      }
      if (w.wear === 'hoodie') {
        this.form(loop([[-15, z + 35], [16, z + 35], [22, z + 53], [-21, z + 53]]), shade(c, -0.12), { ink: 0.7 })
        for (const x of [-3, 7]) { this.line([[x, z - 3], [x - 1, z + 8], [x + 0.5, z + 17]], w.trim, 1.4) }
      }
      if (w.wear === 'polo') { this.line([[4, z - 6], [5, z + 13]], dark, 1); for (const v of [1, 8]) { g.fillStyle = '#f2f5ee'; g.beginPath(); g.arc(7, z + v, 1, 0, TAU); g.fill() } }
      // Folds gather at the armpits and over the belt
      this.line([[-s * 0.9, z + 17], [-s * 0.62, z + 23], [-s * 0.4, z + 21]], dark, 1.1); this.line([[s * 0.9, z + 17], [s * 0.64, z + 24], [s * 0.4, z + 23]], dark, 1)
      this.line([[-s * 0.7, z + 50], [-s * 0.3, z + 46], [-s * 0.05, z + 50]], dark, 1); this.line([[s * 0.75 + b * 0.4, z + 46], [s * 0.35, z + 51], [s * 0.1, z + 49]], dark, 1)
      this.line([[s * 0.72, z + 2], [s * 0.92, z + 10], [s * 0.9 + b * 0.3, z + 25]], lite, 1.2)
      // Shadow under the chin
      g.fillStyle = 'rgba(16,8,34,.34)'; g.beginPath(); g.ellipse(2, z - 5, 17, 9, 0, 0, TAU); g.fill()
      g.fillStyle = shade('#2a2326', -0.2); g.fillRect(-s, z + 53, s * 2 + 12, 6); g.fillStyle = '#c8b27a'; g.fillRect(0, z + 53, 8, 5.4)
    })
    if (w.wear === 'polo' || w.wear === 'check' || w.wear === 'uniform') for (const d of [-1, 1]) this.form(loop([[2 + d * 2, z - 5, 1], [2 + d * 14, z - 8], [2 + d * 15, z + 1], [3 + d * 7, z + 5, 1]]), shade(c, d < 0 ? -0.1 : 0.2), { ink: 0.9 })
    if (w.wear === 'overall') for (const d of [-1, 1]) this.form(loop([[2 + d * 2, z - 4, 1], [2 + d * 13, z - 9], [2 + d * 16, z + 1], [3 + d * 8, z + 7, 1]]), shade(c, d < 0 ? -0.25 : 0.08), { ink: 0.9 })
    if (w.wear === 'hoodie') this.form(loop([[-17, z - 4], [-12, z - 12], [2, z - 5], [15, z - 11], [19, z - 3], [9, z + 5], [-6, z + 5]]), this.fade(0, z - 12, 0, z + 5, shade(c, -0.4), shade(c, 0.05)), { ink: 1 })
    if (w.wear === 'waiter') { this.form(loop([[3, z - 1], [-9, z - 7, 1], [-9, z + 5, 1]]), '#a3202c', { ink: 1 }); this.form(loop([[3, z - 1], [15, z - 7, 1], [15, z + 5, 1]]), '#c92a38', { ink: 1 }); g.fillStyle = '#7a1520'; g.fillRect(0.6, z - 3.6, 4.8, 5.4) }
    // The name, always readable
    const tag = w.wear === 'suit' || w.wear === 'waiter'; g.save(); g.translate(tag ? -11 : -1, z + (tag ? 25 : 30)); g.scale(dir, 1); g.textAlign = 'center'
    g.font = `italic 900 ${w.wear === 'waiter' ? 4.7 : tag ? 6.2 : w.wear === 'uniform' ? 8.6 : 10.5}px Arial`
    if (tag) { g.fillStyle = '#efe7cf'; g.fillRect(-12, -7, 24, 9.6); g.fillStyle = INK } else { g.lineWidth = 2.2; g.strokeStyle = shade(c, -0.6); g.strokeText(w.name, 0, 0); g.fillStyle = '#fff8ea' }
    g.fillText(w.name, 0, 0); g.restore()
  }
  arm([ax, ay], [hx, hy], bend, palm, angle = 0) {
    const { who: w, g } = this, c = w.shirt, k = reach(ax, ay, hx, hy, 29, 29, -1), long = w.wear !== 'polo' && w.wear !== 'vest'
    // The elbow swings from one side to the other instead of jumping
    const m = reach(ax, ay, hx, hy, 29, 29, 1), n = clamp(bend); k.jx = mix(k.jx, m.jx, n); k.jy = mix(k.jy, m.jy, n)
    const v = atan2(k.y - k.jy, k.x - k.jx), tint = shade(w.skin, -0.06)
    if (long) {
      const p = this.limb(ax, ay, k.jx, k.jy, k.x - cos(v) * 3, k.y - sin(v) * 3, 9.6, 7.6, 6.2)
      this.form(p, this.fade(ax - 9, ay, ax + 14, ay + 12, shade(c, -0.24), c, shade(c, 0.2)), { rim: 0.8 })
      this.line([[k.jx - cos(v) * 1 - 4, k.jy - 3], [k.jx + 1, k.jy], [k.jx + cos(v) * 5, k.jy + 3]], shade(c, -0.45), 1.1)
      if (w.wear === 'suit' || w.wear === 'blazer') this.line([[k.x - cos(v) * 3 - sin(v) * 5.4, k.y - sin(v) * 3 + cos(v) * 5.4], [k.x - cos(v) * 3 + sin(v) * 5.4, k.y - sin(v) * 3 - cos(v) * 5.4]], '#eef3fa', 2.6)
    } else {
      this.form(this.limb(mix(ax, k.jx, 0.35), mix(ay, k.jy, 0.35), k.jx, k.jy, k.x, k.y, 6.6, 6, 4.6), this.fade(k.jx - 6, 0, k.jx + 7, 6, shade(w.skin, -0.25), tint, shade(w.skin, 0.18)))
      const mx = mix(ax, k.jx, 0.72), my = mix(ay, k.jy, 0.72)
      this.form(this.limb(ax, ay, mix(ax, mx, 0.5), mix(ay, my, 0.5), mx, my, 9.8, 9.2, 8.6), this.fade(ax - 9, ay, ax + 12, ay + 10, shade(c, -0.24), c, shade(c, 0.2)))
    }
    if (palm === 'grip') { const i = this.item
      if (i === 'none' || i === 'desk' || i === 'phone') this.hand(k.x, k.y, v, this.talked ? 'open' : 'rest')
      else { if (i === 'papers') this.papers(k.x, k.y, angle); else if (i === 'notes') this.notes(k.x, k.y, angle); else if (i === 'wrench') this.wrench(k.x, k.y, angle); else if (i === 'tool') { g.save(); g.translate(k.x, k.y); g.rotate(angle); this.tool?.(g); g.restore() } else if (i === 'cuffs') this.cuffs(k.x, k.y); else if (i === 'keys') this.keys(k.x, k.y); else if (i === 'mic') this.mic(k.x, k.y, angle, w); else if (i === 'tray') this.tray(k.x, k.y, angle); else this.bottle(k.x, k.y, angle); this.fist(k.x, k.y, i === 'papers' || i === 'notes' ? 0.1 : angle, true) }
    } else if (palm === 'hold') this.fist(k.x, k.y, this.h.ra, true); else if (palm === 'phone') { this.phone(k.x + 4, k.y, 0.16); this.fist(k.x, k.y, 0.1, true) } else this.hand(k.x, k.y, v, palm)
  }
  fingers(list, width) {
    const { g, who: w } = this
    for (const [color, extra] of [[INK, 2.1], [shade(w.skin, 0.02), 0]]) for (const p of list) { g.strokeStyle = color; g.lineWidth = width + extra; g.stroke(loop(p, false)) }
    for (const p of list) this.line([[p[1][0], p[1][1] - 0.7], [p[2][0], p[2][1] - 0.7]], shade(w.skin, 0.3), 0.7)
  }
  fist(x, y, a, thumb) {
    const { g, who: w } = this
    g.save(); g.translate(x, y); g.rotate(a)
    this.form(loop([[-7, -6], [1, -8], [7, -5], [7.6, 5], [1, 8], [-7, 6]]), this.fade(-7, -7, 7, 8, shade(w.skin, 0.1), shade(w.skin, -0.22)), { ink: 1.1 })
    this.fingers([[[-6, -4], [1, -5], [6.4, -4.4]], [[-6, -0.6], [1, -1.2], [7, -0.9]], [[-6, 2.8], [1, 2.5], [6.6, 2.7]], [[-5, 5.8], [1, 5.9], [5.6, 5.6]]], 3)
    if (thumb) this.fingers([[[-6, 1], [-2.6, -5], [3.4, -7.6]]], 3.2)
    g.restore()
  }
  hand(x, y, a, palm) {
    const { g, who: w } = this
    if (palm === 'chop' || palm === 'rest') { /* relaxed, half closed */ }
    g.save(); g.translate(x, y); g.rotate(a)
    const curl = { rest: 0.75, open: 0.1, point: 1, chop: 0.05, chest: 0.3, count: 1, scratch: 0.55 }[palm] ?? 0.5
    const list = []
    for (let i = 0; i < 4; i++) {
      const straight = (palm === 'point' && i === 0) || (palm === 'count' && i < 2), k = straight ? 0 : curl, y0 = -4 + i * 2.7, s = palm === 'open' ? (i - 1.5) * 1.7 : 0, l = [9.5, 10.6, 10, 8][i]
      list.push([[6, y0], [6 + l * (0.55 - 0.1 * k), y0 + s * 0.5 + k], [6 + l * (1 - 0.72 * k), y0 + s + 4.6 * k]])
    }
    this.fingers(list, 2.9)
    this.form(loop([[-2, -4.4], [4, -6.2], [8.4, -4.6], [8.4, 5], [3, 6.2], [-2, 4.2]]), this.fade(0, -6, 0, 7, shade(w.skin, 0.12), shade(w.skin, -0.2)), { ink: 1.1 })
    this.fingers([[[1.5, -4], [5, -8.4 + 2 * curl], [9.4 - 3 * curl, -9.4 + 5 * curl]]], 3.1)
    g.restore()
  }
  bottle(x, y, a) {
    const { g } = this
    g.save(); g.translate(x, y); g.rotate(a)
    const p = loop([[-6.6, 13, 1], [6.6, 13, 1], [6.8, -5], [5.8, -10], [2.7, -16], [2.5, -27, 1], [-2.5, -27, 1], [-2.7, -16], [-5.8, -10], [-6.8, -5]])
    this.form(p, this.fade(-7, 0, 7, 0, '#4a240c', '#a4581a', '#6b3510'), { ink: 1.2 })
    this.within(p, () => {
      // Beer stays level while the bottle tips
      g.save(); g.rotate(-a); g.fillStyle = 'rgba(255,190,60,.55)'
      const top = 13 - 34 * this.level; g.fillRect(-50, top, 100, 80); g.fillStyle = 'rgba(255,246,214,.85)'; g.fillRect(-50, top - 2.4, 100, 2.8); g.restore()
      g.fillStyle = '#f4e7c6'; g.fillRect(-8, -4, 16, 11); g.fillStyle = '#b63a26'; g.fillRect(-8, -1.4, 16, 5)
      g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(-4.6, -9, 1.7, 21)
    })
    g.fillStyle = '#d9b45a'; g.fillRect(-2.9, -28.5, 5.8, 2.6)
    g.restore()
  }
  phone(x, y, a) {
    const { g } = this
    g.save(); g.translate(x - 5, y - 8); g.rotate(a); this.form(loop([[-5, -15, 1], [5, -15, 1], [5, 15, 1], [-5, 15, 1]]), '#1b2030', { ink: 1.2 }); g.fillStyle = '#7fd8ff'; g.fillRect(-4, -12, 2.2, 22); g.restore()
  }
  wrench(x, y, a) {
    const { g } = this
    g.save(); g.translate(x, y); g.rotate(a); this.form(loop([[-2.6, 22], [2.6, 22], [3, -26], [8, -31], [8, -41, 1], [3, -36, 1], [-3, -36, 1], [-8, -41, 1], [-8, -31], [-3, -26]]), this.fade(-6, 0, 6, 0, '#eef3fa', '#8b95a6'), { ink: 1.2 }); g.restore()
  }
  cuffs(x, y) {
    const { g } = this
    g.lineWidth = 4.6; for (const [c, w] of [[INK, 4.6], ['#dfe6ef', 2.4]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(x - 7, y - 1, 3.4, 8, 0.2, 0, TAU); g.moveTo(x - 10, y + 6); g.lineTo(x - 15, y + 9); g.stroke() }
  }
  mic(x, y, a) {
    const { g } = this
    g.save(); g.translate(x, y); g.rotate(a); this.form(loop([[-3, 17], [3, 17], [3.6, -14], [-3.6, -14]]), this.fade(-3, 0, 3, 0, '#3a3e4e', '#14161f'), { ink: 1.1 })
    this.form(loop([[-6.6, -24], [-5, -33], [0, -36], [5, -33], [6.6, -24], [4, -17], [-4, -17]]), this.fade(-6, -30, 6, -20, '#59607a', '#1b1e2a'), { ink: 1.2 }); for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(210,220,240,.3)'; g.fillRect(-4 + (i % 3) * 3.4, -32 + (i / 3 | 0) * 4, 1.2, 1.2) }
    this.form(loop([[-9, -18, 1], [9, -18, 1], [9, -5, 1], [-9, -5, 1]]), this.fade(-9, 0, 9, 0, '#a5142f', '#e02a48'), { ink: 1.2 }); g.scale(this.way || 1, 1); g.fillStyle = '#fff'; g.font = '900 11px Arial'; g.textAlign = 'center'; g.fillText('0', 0, -7.6); g.restore()
  }
  tray(x, y, a) {
    const { g } = this
    g.save(); g.translate(x, y - 10); g.rotate(a); g.fillStyle = INK; g.beginPath(); g.ellipse(0, 0, 33, 6.4, 0, 0, TAU); g.fill(); g.fillStyle = this.fade(-30, 0, 30, 0, '#8b95a6', '#f4f7fb', '#7c8798'); g.beginPath(); g.ellipse(0, -1, 31, 4.8, 0, 0, TAU); g.fill()
    this.form(loop([[-20, -3, 1], [-18, -15], [-8, -24], [4, -25], [15, -17], [18, -3, 1]]), this.fade(-20, 0, 18, 0, '#9aa5b6', '#ffffff', '#8792a4'), { ink: 1.2 }); this.form(loop([[-4, -25], [-1, -30], [3, -25]]), '#d8b04a', { ink: 0.9 })
    // The famous fork
    this.line([[25, -3], [26, -19]], INK, 3.4); this.line([[25, -3], [26, -19]], '#dfe6ef', 1.9); for (const d of [-3, 0, 3]) { this.line([[26, -19], [26 + d, -22], [26.4 + d, -30]], INK, 2.6); this.line([[26, -19], [26 + d, -22], [26.4 + d, -30]], '#dfe6ef', 1.3) } g.restore()
  }
  keys(x, y) {
    const { g } = this
    g.save(); g.translate(x + 4, y + 9); g.rotate(0.2 * sin(this.t * 5)); g.strokeStyle = '#e8c04a'; g.lineWidth = 2; g.beginPath(); g.arc(0, 3, 5, 0, TAU); g.stroke(); this.form(loop([[-3, 8], [3, 8], [3, 20], [0, 23], [-3, 20]]), '#22242e', { ink: 0.9 }); g.fillStyle = '#cfd6e0'; g.fillRect(3, 8, 2.4, 13); g.restore()
  }
  notes(x, y, a) {
    const { g } = this
    g.save(); g.translate(x + 2, y - 7); g.rotate(a); this.form(loop([[-9, -12, 1], [10, -12, 1], [10, 13, 1], [-9, 13, 1]]), '#fff6df', { ink: 1.1 }); g.fillStyle = '#23305a'; g.fillRect(-9, -13, 19, 4); g.fillStyle = '#8b93a6'; for (let i = 0; i < 4; i++) g.fillRect(-6, -5 + i * 4, 12, 1.1); g.restore()
  }
  papers(x, y, a) {
    const { g } = this
    g.save(); g.translate(x + 3, y - 4); g.rotate(a)
    this.form(loop([[-15, -17, 1], [16, -17, 1], [17, 22, 1], [-14, 22, 1]]), this.fade(0, -17, 0, 22, '#a8733c', '#6f4522'), { ink: 1.2 })
    this.form(loop([[-12, -14, 1], [13, -14, 1], [14, 18, 1], [-11, 18, 1]]), '#fff6df', { ink: 0.6 })
    g.fillStyle = '#33445a'; g.fillRect(-8, -10, 17, 2.6); g.fillStyle = '#8b93a6'; for (let i = 0; i < 6; i++) g.fillRect(-8, -4 + i * 3.6, i % 3 === 2 ? 11 : 18, 1.1)
    g.strokeStyle = '#b8322c'; g.lineWidth = 1.2; g.beginPath(); g.arc(8, 13, 3.6, 0, TAU); g.stroke()
    g.restore()
  }
  head(neck, nod, dir) {
    const { who: w, g, f, b, flip } = this, s = HEAD
    g.save(); g.translate(...neck); g.scale(s, s)
    // Turning to the other side passes through a narrow, frontal view.
    const k = max(0.5, abs(flip)) * (flip < 0 ? -1 : 1), tx = -10 * (1 - abs(flip)) + b.turn
    g.scale(k, 1); g.rotate(nod + f.tilt)
    const o = f.open * 11 + (f.round > 0.4 ? 1.5 : 0), j = w.jaw, skin = w.skin
    const skull = loop([[-20, 4], [-34, -14], [-43, -40], [-44, -66], [-32, -92], [-4, -105], [24, -99], [39, -82], [41, -66], [38, -55], [42, -42], [41 + j * 0.4, -24 + o * 0.4], [36 + j * 0.6, -4 + o], [25, 8 + o], [8 + j * 0.2, 9 + o * 0.9], [-9 - j * 0.4, 2 + o * 0.45]])
    // Ear and hair behind it
    if (w.hat !== 'bald') this.form(loop([[-30, -88], [-46, -70], [-47, -38], [-38, -14], [-27, -16], [-26, -50]]), this.fade(-48, 0, -24, 0, shade(w.hair, -0.4), w.hair), { ink: 2.6 })
    this.form(skull, this.fade(-44, -30, 44, -46, shade(skin, -0.34), shade(skin, -0.04), shade(skin, 0.2)), { ink: 2.7, rim: 0.8 })
    this.within(skull, () => {
      // Planes of the face: side, cheek, jaw, brow
      g.fillStyle = shade(skin, -0.38); g.globalAlpha = 0.42
      g.fill(loop([[-50, -110], [-14, -110], [-18, -70], [-9, -46], [-16, -20], [2, 14 + o], [-50, 20]])); g.fill(loop([[-20, 2 + o * 0.6], [8, 2 + o], [28, 1 + o], [44, -12 + o], [44, 24], [-20, 24]]))
      g.globalAlpha = 0.3 + 0.3 * f.squint; g.fill(loop([[34 + tx * 0.5, -33], [43, -37], [44, -20], [38, -14]]))
      g.globalAlpha = 1
      const soft = (x, y, r, c, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, c.slice(0, 7) + '00'); g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.globalAlpha = 1 }
      soft(3 + tx, -33, 19, '#d8493a', 0.2 + 0.34 * f.blush); soft(40, -32, 10, '#d8493a', 0.16 + 0.3 * f.blush); soft(18, -84, 24, '#fff0d2', 0.3); soft(6 + tx, -40, 11, '#ffe9c6', 0.26)
      this.beard(o, tx)
      // Lines of age and of the smile
      g.globalAlpha = 0.55
      const crease = shade(skin, -0.5), sm = f.smile * 3
      this.line([[14 + tx, -33 - sm * 0.6], [5 + tx - sm, -24], [5 + tx - sm * 0.8, -13 + o * 0.4]], crease, 1.5 + abs(f.smile))
      if (w.lines > 0.4 || f.brow > 0.5) for (const y of [-80, -86.5]) { g.globalAlpha = 0.28 * w.lines + 0.3 * max(0, f.brow); this.line([[2 + tx, y - f.brow * 2], [18, y - 2 - f.brow * 3], [33, y - f.brow * 2]], crease, 1.3) }
      if (f.slant > 0.3) { g.globalAlpha = f.slant * 0.7; this.line([[21 + tx, -70], [22 + tx, -63]], crease, 1.6); this.line([[26 + tx, -70], [25 + tx, -64]], crease, 1.4) }
      g.globalAlpha = 1
    })
    this.form(loop([[-18, -53], [-27, -60], [-34, -53], [-31, -38], [-23, -30], [-18, -36]]), this.fade(-34, 0, -17, 0, shade(skin, -0.2), shade(skin, 0.02)), { ink: 2.2 })
    this.line([[-22, -50], [-28, -53], [-28, -43], [-23, -39]], shade(skin, -0.5), 1.7)
    this.eyes(tx); this.mouth(o, tx); this.nose(tx)
    if (w.beard === 'moustache') this.form(loop([[21 + tx, -27], [31 + tx, -27], [44 + tx * 0.6, -18 - f.smile * 3 + o * 0.15], [36 + tx, -17 + o * 0.1], [27 + tx, -20], [14 + tx, -15 + o * 0.15], [2 + tx, -13 - f.smile * 4 + o * 0.2], [9 + tx, -23]]), this.fade(0, -28, 0, -12, shade(w.hair, 0.22), shade(w.hair, -0.2)), { ink: 1.8 })
    this.brows(tx); this.top(tx, dir * (k < 0 ? -1 : 1)); if (w.glasses) this.glasses(tx)
    if (f.sweat > 0.25) { g.fillStyle = `rgba(190,232,255,${0.85 * min(1, f.sweat)})`; const y = -74 + ((this.t * 14) % 26); g.beginPath(); g.moveTo(-9, y - 7); g.quadraticCurveTo(-4, y + 3, -9, y + 3); g.quadraticCurveTo(-14, y + 3, -9, y - 7); g.fill() }
    g.restore()
  }
  beard(o, tx) {
    const { who: w, g } = this, c = w.hair
    if (w.beard === 'none') return
    const area = w.beard === 'goatee' ? loop([[10 + tx, -8 + o], [25 + tx, -5 + o], [39, -10 + o], [40, 6 + o], [27, 14 + o], [9, 13 + o]]) : loop([[-24, -44], [-17, -40], [-11, -24], [0 + tx, -21], [10 + tx, -27], [30 + tx, -27], [46, -24], [48, 16 + o], [10, 20 + o], [-20, 12]])
    if (w.beard === 'stubble' || w.beard === 'moustache') {
      g.save(); g.clip(area); g.globalAlpha = w.beard === 'stubble' ? 0.3 : 0.16; g.fillStyle = c; g.fillRect(-50, -50, 110, 90); g.globalAlpha = 0.5; g.fillStyle = shade(c, -0.3)
      for (let i = 0; i < 90; i++) g.fillRect(-22 + ((i * 37) % 66), -40 + ((i * 23) % 53) + o * 0.5, 1.1, 1.5)
      g.restore(); return
    }
    g.fillStyle = this.fade(-20, 0, 44, 0, shade(c, -0.4), c, shade(c, 0.16)); g.fill(area)
    g.save(); g.clip(area); g.globalAlpha = 0.6
    for (let i = 0; i < 26; i++) { const x = -22 + i * 2.7, y = -24 + ((i * 17) % 13) + (i < 6 ? -8 : 0); this.line([[x, y], [x + 1.5, y + 9 + o * 0.4], [x + 3.6, y + 18 + o * 0.6]], i % 3 ? shade(c, -0.35) : shade(c, 0.3), 1) }
    g.restore()
  }
  eyes(tx) {
    const { who: w, g, f, b, lid } = this
    if (w.glasses === 'dark') return
    const gone = clamp(f.lid * lid, 0, 1.35)
    for (const [cx, rx, near] of [[9 + tx, 9.4, 1], [32 + tx * 0.6, 7, 0]]) {
      const cy = -53, up = mix(3, -9.6, gone), down = mix(4.6, 1.6, f.squint)
      const p = new Path2D(); p.moveTo(cx - rx, cy + 0.8); p.quadraticCurveTo(cx - rx * 0.1, cy + up * 1.7, cx + rx, cy + 0.2); p.quadraticCurveTo(cx, cy + down * 2, cx - rx, cy + 0.8)
      g.fillStyle = shade(w.skin, -0.3); g.globalAlpha = 0.45; g.beginPath(); g.ellipse(cx, cy - 1, rx * 1.35, 10, 0, 0, TAU); g.fill(); g.globalAlpha = 1
      g.fillStyle = '#f7f2ea'; g.fill(p)
      if (gone > 0.12) this.within(p, () => {
        const ix = cx + b.look * rx * 0.62, iy = cy - 1 + b.lookY * 7
        g.fillStyle = shade(w.eye, -0.45); g.beginPath(); g.arc(ix, iy, 5.3, 0, TAU); g.fill()
        g.fillStyle = w.eye; g.beginPath(); g.arc(ix, iy + 0.5, 4.2, 0, TAU); g.fill(); g.fillStyle = shade(w.eye, 0.35); g.beginPath(); g.ellipse(ix, iy + 2, 2.8, 1.8, 0, 0, TAU); g.fill()
        g.fillStyle = '#0d0a14'; g.beginPath(); g.arc(ix, iy, f.lid > 1.1 ? 1.8 : 2.5, 0, TAU); g.fill()
        g.fillStyle = '#fff'; g.beginPath(); g.arc(ix + 1.7, iy - 2, 1.25, 0, TAU); g.fill()
        g.fillStyle = 'rgba(40,24,60,.32)'; g.fillRect(cx - rx, cy + up * 0.95 - 2, rx * 2, 4)
      })
      // Heavy upper lid with lashes, thin lower one, a bag beneath
      g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.moveTo(cx - rx - 0.8, cy + 1); g.quadraticCurveTo(cx - rx * 0.1, cy + up * 1.7, cx + rx + (near ? 0.4 : 1), cy); g.stroke()
      g.lineWidth = 1; g.beginPath(); g.moveTo(cx - rx, cy + 1); g.quadraticCurveTo(cx, cy + down * 2, cx + rx, cy); g.stroke()
      g.globalAlpha = 0.5; this.line([[cx - rx * 0.9, cy - 5 - gone * 3], [cx, cy - 8.5 - gone * 4], [cx + rx, cy - 5 - gone * 3]], shade(w.skin, -0.55), 1.2)
      this.line([[cx - rx * 0.7, cy + 7], [cx + 1, cy + 9.6 + w.lines], [cx + rx * 0.8, cy + 7]], shade(w.skin, -0.5), 1.1); g.globalAlpha = 1
    }
  }
  brows(tx) {
    const { who: w, f } = this, h = 3.1 * w.brows
    for (const [x0, x1, s, up] of [[-3 + tx, 20 + tx, 1, f.skew], [25 + tx * 0.6, 41, -1, -f.skew * 0.4]]) {
      const y = -67 - f.brow * 6 - up * 5, inner = f.slant * 6.5, a = s > 0 ? y : y + inner, b = s > 0 ? y + inner : y + 1
      this.form(loop([[x0, a + 1.5], [mix(x0, x1, 0.45), (a + b) / 2 - h - 1], [x1, b - h * 0.4], [x1, b + h * 0.55], [mix(x0, x1, 0.45), (a + b) / 2 + h * 0.1]]), shade(w.hair, w.hat === 'bald' ? -0.25 : -0.12), { ink: 0.7, rim: 0 })
    }
  }
  nose(tx) {
    const { who: w, g } = this, [len, wide] = w.nose, x = tx * 1.4, tip = 32 + 9 * len + x, y = -33
    const p = loop([[24 + x * 0.7, -56], [29 + x * 0.8, -48], [tip - 4, y - 7], [tip, y - 1], [tip - 4, y + 5 * wide], [27 + x, y + 5.4 * wide], [18 + x, y + 5 * wide], [14 + x, y - 1 * wide], [19 + x, y - 7]])
    g.fillStyle = this.fade(12 + x, 0, tip, -6, shade(w.skin, -0.24), shade(w.skin, 0.02), shade(w.skin, 0.26)); g.fill(p)
    // Only the lit side and the underside are inked
    g.strokeStyle = INK; g.lineWidth = 2; g.stroke(loop([[27 + x * 0.8, -53], [30 + x * 0.8, -47], [tip - 3.4, y - 7], [tip, y - 1], [tip - 4, y + 5 * wide], [27 + x, y + 5 * wide]], false))
    this.line([[17.5 + x, y - 5], [14 + x, y - 0.5], [18 + x, y + 5 * wide]], shade(w.skin, -0.6), 1.7)
    g.fillStyle = shade(w.skin, -0.72); g.beginPath(); g.ellipse(23.5 + x, y + 4.3 * wide, 3.4, 1.6, -0.15, 0, TAU); g.fill()
    g.fillStyle = 'rgba(255,248,232,.65)'; g.beginPath(); g.ellipse(tip - 6, y - 4, 2.6, 2, 0.6, 0, TAU); g.fill()
  }
  mouth(o, tx) {
    const { who: w, g, f } = this, cx = 25 + tx, cy = -14 + o * 0.25
    const half = 13 * (1 + 0.24 * f.wide + 0.22 * max(0, f.smile) - 0.46 * f.round), l = cx - half, r = cx + half * 0.86, c = -f.smile * 5.6
    const up = -1.6 - f.round * 2.6 - f.open * 2.4, low = 1.2 + f.open * 14 + f.round * 1.8 * (f.open + 0.25) + f.teeth * f.wide * 3.4
    const p = new Path2D(); p.moveTo(l, cy + c); p.quadraticCurveTo(cx - 3, cy + up * 1.6 + max(0, f.smile) * 2.4, r, cy + c * 0.9); p.quadraticCurveTo(cx + 2, cy + low * 2 + max(0, f.smile) * 3, l, cy + c)
    const lip = shade(w.skin, -0.2, [150, 40, 50])
    if (low > 2.4) {
      g.strokeStyle = INK; g.lineWidth = 3.6; g.stroke(p); g.fillStyle = '#4a1220'; g.fill(p)
      this.within(p, () => {
        g.fillStyle = '#c9505a'; g.beginPath(); g.ellipse(cx + 1, cy + low * 1.15 + 3, half * 0.62, 5 + low * 0.2, 0, 0, TAU); g.fill()
        g.fillStyle = '#fbf6e8'; g.fillRect(l, cy + up - 6, r - l, 6.2 + 4.2 * max(f.teeth, 0.45) * (1 - f.round * 0.8))
        if (f.teeth > 0.55) { g.fillRect(l, cy + low - 1.8, r - l, 9); g.fillStyle = 'rgba(70,40,50,.35)'; for (let x = l; x < r; x += 4.4) g.fillRect(x, cy - 6, 0.7, 30) }
      })
    } else { this.line([[l, cy + c], [cx - 2, cy + 0.6 + max(0, f.smile) * 1.6], [r, cy + c * 0.9]], INK, 2.4) }
    // Lower lip catches light
    if (w.beard !== 'full') { g.globalAlpha = 0.75; this.line([[l + half * 0.42, cy + low * 1.02 + 3.4 + f.smile], [cx + 1, cy + low * 1.05 + 5.2 + f.smile * 1.4], [r - half * 0.3, cy + low * 1.02 + 3.4 + f.smile]], lip, 2.6); g.globalAlpha = 1 }
    this.line([[l - 1.5, cy + c - 2], [l - 2.6, cy + c + 0.6], [l - 1, cy + c + 2.6]], shade(w.skin, -0.55), 1.3)
  }
  top(tx, dir) {
    const { who: w, g } = this, c = w.cap || w.hair
    if (w.hat === 'none' && w.style === 'swept') {
      // Combed back from the forehead, higher at the front
      const p = loop([[-46, -44], [-50, -74], [-44, -104], [-20, -122], [12, -127], [36, -119], [45, -102], [40, -90], [27, -94], [8 + tx, -93], [-6 + tx, -88], [-15, -74], [-19, -56], [-29, -60], [-34, -46]])
      this.form(p, this.fade(-44, -60, 40, -118, shade(c, -0.4), c, shade(c, 0.26)), { ink: 2.6, rim: 0.8 })
      this.within(p, () => { for (let i = 0; i < 9; i++) this.line([[42 - i * 5, -93 + i * 1.5], [20 - i * 6, -112 + i * 4], [-26 - i * 2.4, -100 + i * 7], [-46, -66 + i * 5]], i % 2 ? shade(c, 0.36) : shade(c, -0.38), 1.5) })
      return
    }
    if (w.hat === 'none') {
      const p = loop([[-46, -46], [-47, -76], [-38, -104], [-12, -119], [18, -117], [42, -104], [46, -88], [38, -80], [24, -88], [6 + tx, -83], [-9 + tx, -86], [-17, -72], [-20, -58], [-30, -62], [-34, -48]])
      this.form(p, this.fade(-40, -60, 40, -116, shade(c, -0.4), c, shade(c, 0.22)), { ink: 2.6, rim: 0.8 })
      this.within(p, () => { for (let i = 0; i < 13; i++) this.line([[-42 + i * 6, -62 - (i % 4) * 5], [-36 + i * 6.4, -92], [-20 + i * 5.4, -114]], i % 2 ? shade(c, 0.34) : shade(c, -0.4), 1.5) })
      return
    }
    if (w.hat === 'bald') {
      const p = loop([[-20, -56], [-24, -76], [-34, -88], [-46, -72], [-48, -44], [-38, -18], [-29, -28], [-32, -52]])
      this.form(p, this.fade(-48, 0, -20, 0, shade(c, -0.35), c, shade(c, 0.3)), { ink: 2.4 })
      this.within(p, () => { for (let i = 0; i < 6; i++) this.line([[-24 - i * 3.4, -76 + i * 3], [-34 - i * 1.6, -50], [-32 - i, -24]], shade(c, i % 2 ? 0.4 : -0.35), 1.3) })
      g.globalAlpha = 0.75; for (let i = 0; i < 3; i++) this.line([[-30, -95 - i * 2], [0, -108 - i * 2.4], [26 - i * 6, -100 - i * 2]], shade(c, 0.1), 1.7)
      g.globalAlpha = 0.6; g.fillStyle = '#fff3dc'; g.beginPath(); g.ellipse(14, -95, 11, 4.4, 0.2, 0, TAU); g.fill(); g.globalAlpha = 1
      return
    }
    if (w.hat === 'beanie') {
      const p = loop([[-47, -72], [-46, -100], [-24, -123], [6, -127], [32, -114], [43, -92], [43, -76]])
      this.form(p, this.fade(-44, -80, 40, -120, shade(c, -0.4), c, shade(c, 0.25)), { ink: 2.6, rim: 0.8 })
      this.within(p, () => { for (let i = -5; i < 6; i++) this.line([[i * 9, -72], [i * 8.2 - 1, -100], [i * 5 - 1, -126]], shade(c, i % 2 ? -0.35 : 0.14), 1.3) })
      const q = loop([[-49, -84], [-20, -91], [16, -91], [45, -87], [46, -72], [16, -76], [-20, -75], [-49, -67]])
      this.form(q, this.fade(-48, 0, 46, 0, shade(w.trim, -0.4), w.trim, shade(w.trim, 0.3)), { ink: 2.4 })
      this.within(q, () => { for (let i = -9; i < 10; i++) this.line([[i * 5, -92], [i * 5.1, -66]], shade(w.trim, -0.35), 1.1) })
      return
    }
    if (w.hat === 'peak') {
      const p = loop([[-47, -72], [-54, -96], [-46, -112], [-10, -126], [26, -122], [52, -102], [46, -84], [20, -82], [-16, -78]])
      this.form(p, this.fade(-48, -76, 44, -120, shade(c, -0.4), c, shade(c, 0.3)), { ink: 2.6, rim: 0.8 })
      this.form(loop([[-47, -80], [-14, -88], [22, -92], [46, -90], [45, -80], [20, -80], [-14, -75], [-46, -66]]), '#0f1626', { ink: 1.6 })
      g.fillStyle = w.badge; g.beginPath(); g.moveTo(24, -114); g.lineTo(33, -108); g.lineTo(31, -97); g.lineTo(24, -93); g.lineTo(17, -97); g.lineTo(15, -108); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.4; g.stroke()
      this.form(loop([[8, -80], [30, -84], [50, -80], [62, -68], [44, -69], [24, -72], [8, -72]]), this.fade(0, -84, 0, -68, '#3a465e', '#0a0d18'), { ink: 2 })
      return
    }
    // Cap: crown of panels, button, long peak throwing a shadow on the brow
    g.globalAlpha = 0.34; g.fillStyle = '#1c0c30'; g.fill(loop([[-4, -78], [44, -78], [42, -62], [22, -66], [2, -65]])); g.globalAlpha = 1
    const p = loop([[-48, -66], [-49, -92], [-32, -116], [-4, -125], [24, -119], [40, -101], [44, -79], [20, -80], [-14, -76]])
    this.form(p, this.fade(-46, -76, 40, -118, shade(c, -0.42), c, shade(c, 0.28)), { ink: 2.7, rim: 0.8 })
    this.within(p, () => {
      this.line([[-4, -125], [6, -104], [8, -79]], shade(c, -0.4), 1.5); this.line([[-4, -125], [-26, -104], [-32, -70]], shade(c, -0.4), 1.5)
      this.line([[-48, -71], [-14, -81], [20, -85], [46, -84]], shade(c, -0.45), 1.6)
      g.globalAlpha = 0.25; g.fillStyle = '#fff'; g.fill(loop([[14, -117], [30, -111], [38, -94], [28, -96]])); g.globalAlpha = 1
    })
    g.fillStyle = shade(c, -0.2); g.beginPath(); g.ellipse(-4, -125.5, 5, 2.4, 0, 0, TAU); g.fill()
    // Badge with the drift line, kept unmirrored
    g.save(); g.translate(24, -99); g.scale(dir, 1); g.fillStyle = w.badge; g.beginPath(); g.ellipse(0, 0, 9, 8, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.font = 'italic 900 13px Arial'; g.textAlign = 'center'; g.fillText('#', 0, 4.6); g.restore()
    const v = loop([[4, -82], [30, -89], [52, -86], [72, -74], [73, -69], [50, -75], [26, -75], [6, -73]])
    this.form(v, this.fade(0, -90, 6, -68, shade(c, 0.22), shade(c, -0.3)), { ink: 2.5 })
    this.line([[12, -79], [32, -84], [52, -81], [66, -74]], shade(c, 0.36), 1.1)
  }
  glasses(tx) {
    const { who: w, g } = this, dark = w.glasses === 'dark'
    this.line([[-3 + tx, -56], [-26, -54]], INK, 3.4)
    for (const [x, r] of [[9 + tx, 13.5], [34 + tx * 0.6, 10]]) {
      const p = loop([[x - r, -61], [x, -64], [x + r, -61], [x + r * 0.94, -49], [x, -42], [x - r * 0.94, -48]])
      if (dark) { this.form(p, this.fade(x - r, -64, x + r, -42, '#0d1526', '#24405c', '#0b1120'), { ink: 2 }); this.within(p, () => { g.globalAlpha = 0.55; g.fillStyle = '#c8ebff'; g.fill(loop([[x - r * 0.6, -66], [x - r * 0.05, -66], [x - r * 0.6, -40], [x - r * 1.1, -40]])); g.globalAlpha = 1 }) } else {
        g.fillStyle = 'rgba(200,230,255,.16)'; g.fill(p); g.strokeStyle = '#2b2f3d'; g.lineWidth = 2.6; g.stroke(p); g.globalAlpha = 0.5; this.line([[x - r * 0.5, -60], [x - r * 0.75, -50]], '#fff', 1.8); g.globalAlpha = 1
      }
    }
    this.line([[20 + tx, -57], [25 + tx, -58]], INK, 3)
  }
}
