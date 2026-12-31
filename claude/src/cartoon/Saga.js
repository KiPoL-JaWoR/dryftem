// Director of "Ratujemy tor ASPAL": which place, which shot, who stands where,
// and the pictures of the mini games. Rules, texts, sounds and rewards stay in
// fabula/story.js; it only tells this file what is happening.
import { Yard, brush, plate, soften, stack } from './Yard.js'
import { SETS, part, find, desk, pane, gearbox } from './Sets.js'
import { car, lettering } from './Car.js'
import { shade, loop } from './Figure.js'
import { Random, ease, clamp, mix, TAU } from './Motion.js'
const W = 1440, H = 810, INK = '#120d1c', { sin, cos, abs, floor, max, min, PI } = Math
const MID = 1030 // mini games happen right of the card
const HOLD = { 1: { S: 'none', M: 'none' }, 3: { A: 'wrench' }, 4: { S: 'none', M: 'none', A: 'none', Z: 'none', U: 'desk' }, 6: { S: 'none', M: 'none', A: 'none', Z: 'none', U: 'none', W: 'desk' }, 7: { S: 'none', M: 'none', A: 'none', Z: 'keys', U: 'none', W: 'desk' }, 8: { W: 'papers' }, 9: { W: 'phone', Z: 'phone' } }
const bounce = (u) => (u >= 1 ? 1 : 1 - Math.pow(2, -9 * u) * cos(u * 11))

export class Saga extends Yard {
  constructor(images) { super(images); this.set = {}; this.fx = []; this.dice = new Random(5) }
  // One place at a time: the sharp picture and a soft one for close-ups.
  place(n) {
    if (this.set.n === n) return this.set
    this.drop(); let c
    if (n === 5) { const [a, q] = plate(2100, 900, 1), b = this.outside(); q.drawImage(b, 0, -120, 2100, 1181); b.width = 1; c = a } else if (n === 0) { const [a, q] = plate(2100, 900, 1); super.interior(q); c = a } else { const [a, q] = plate(2100, 900, 1); SETS[n](q, this.logo); c = a }
    this.set = { n, sharp: c, soft: soften(c, 2) }; this.room = this.set.soft; return this.set
  }
  drop() { for (const c of [this.set.sharp, this.set.soft]) if (c) c.width = c.height = 1; this.set = {}; this.room = null }
  release() { this.drop(); super.release(); if (this.home) this.home.width = this.home.height = 1; this.home = null; this.fx = []; this.last = '' }
  refresh() { this.back = null }
  prop(g, s, t) {
    const n = s.chapter, { rect, word, fade, line, glow } = brush(g)
    if (n === 0 || n === 5) return super.prop(g)
    if (n === 1) { rect(470, 742, 500, 22, '#c9945a', 2.6); pane(g, 590, 500, 260, 244); for (const [x, c] of [[500, 0], [890, 1]]) { rect(x, 664, 34, 80, '#ffc23c', 2, 6); rect(x + 11, 642, 12, 24, '#2a2632', 1.6) } line([[520, 764], [490, 830]], '#8a5a30', 14); line([[920, 764], [950, 830]], '#8a5a30', 14) } else if (n === 2) { rect(330, 736, 780, 100, fade(0, 736, 0, 830, '#48566e', '#1c2434'), 3, 6); gearbox(g, 730, 664, 2.3); rect(1000, 700, 60, 36, '#c23a30', 2, 4) } else if (n === 3) { rect(330, 746, 780, 90, fade(0, 746, 0, 830, '#c98a24', '#6a4018'), 3, 6); this.rotor(g, 700, 660, 88, t * 0.3); this.pad(g, 850, 708, 1) } else if (n === 4) { desk(g, 250, 716, 980, '', 1); this.screen(g, 600, 540, 240, 160, () => { word('ZDOLNOŚĆ', 720, 606, 30, '#8ff4ce'); word('???'.slice(0, 1 + floor(t * 2) % 3), 720, 660, 48, '#ffb556') }) } else if (n === 6 || n === 7) { desk(g, 230, 720, 980, ''); this.papers(g, 640, 700); if (n === 7) this.lamp(g, 850, 702, 1.2, t); else rect(820, 668, 46, 36, '#fff6df', 2, 5) } else if (n === 8) this.contract(g, 720, 612, 0.86, -0.05, 9)
  }
  screen(g, x, y, w, h, fill) { const { rect, fade } = brush(g); rect(x + w / 2 - 16, y + h, 32, 26, '#20283a', 2); rect(x + w / 2 - 54, y + h + 20, 108, 10, '#2c3650', 2, 4); rect(x - 10, y - 10, w + 20, h + 20, '#141a28', 2.8, 9); rect(x, y, w, h, fade(0, y, 0, y + h, '#0c2f3c', '#071521'), 1.4, 3); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fill(); g.fillStyle = 'rgba(255,255,255,.05)'; g.fill(loop([[x, y, 1], [x + w * 0.5, y, 1], [x + w * 0.2, y + h, 1], [x, y + h, 1]])); g.restore() }
  papers(g, x, y) { const { rect } = brush(g); for (let i = 0; i < 4; i++) { g.save(); g.translate(x + i * 5, y - i * 4); g.rotate(-0.1 + i * 0.06); rect(-60, -8, 120, 14, i % 2 ? '#fff6df' : '#e2d6b8', 1.6); g.restore() } }
  lamp(g, x, y, s, t) { const { rect, fade, line, glow, shape } = brush(g), f = 0.92 + 0.08 * sin(t * 9) * sin(t * 2.3); rect(x - 40 * s, y - 8, 80 * s, 14, '#2f6a48', 2, 5); line([[x, y - 6], [x + 6 * s, y - 96 * s], [x - 30 * s, y - 150 * s]], '#c8953e', 9 * s); glow(x - 40 * s, y - 60 * s, 420 * s, 260 * s, '#ffcf7a88', f); shape([[x - 100 * s, y - 128 * s], [x - 70 * s, y - 176 * s], [x + 6 * s, y - 176 * s], [x + 30 * s, y - 128 * s]], fade(0, y - 176 * s, 0, y - 128 * s, '#49a070', '#1f5a3c'), 2.4) }
  rotor(g, x, y, r, a, heat = 0) {
    const { disc, fade, glow } = brush(g); g.save(); g.translate(x, y); g.rotate(a); disc(0, 0, r, fade(-r, -r, r, r, '#f0f4fa', '#9aa5b6', '#5d6778'), 3); g.lineWidth = 1.5; g.strokeStyle = 'rgba(30,34,50,.3)'; for (const q of [0.94, 0.86, 0.78, 0.7, 0.62]) { g.beginPath(); g.arc(0, 0, r * q, 0, TAU); g.stroke() }
    for (let i = 0; i < 24; i++) { const b = i * TAU / 24, q = r * (0.66 + (i % 3) * 0.11); disc(q * cos(b), q * sin(b), r * 0.026, '#2a2f3e', 0) } if (heat) { g.globalAlpha = heat; g.lineWidth = r * 0.36; g.strokeStyle = '#ff5a24'; g.beginPath(); g.arc(0, 0, r * 0.79, 0, TAU); g.stroke(); g.globalAlpha = 1 }
    disc(0, 0, r * 0.5, fade(-r / 2, -r / 2, r / 2, r / 2, '#596478', '#262c3b'), 2.4); disc(0, 0, r * 0.18, '#c9d1dc', 2); for (let i = 0; i < 5; i++) disc(r * 0.34 * cos(i * TAU / 5), r * 0.34 * sin(i * TAU / 5), r * 0.05, '#dfe5ee', 1.6); g.restore(); if (heat) glow(x, y, r * 1.8, r * 1.8, '#ff6a2a88', heat)
  }
  pad(g, x, y, s, c = '#ff9a2e') { const { rect, word, fade, shape } = brush(g); g.save(); g.translate(x, y); g.scale(s, s); shape([[-54, 16, 1], [-54, -8], [-40, -20], [40, -20], [54, -8], [54, 16, 1]], fade(0, -20, 0, 16, shade(c, 0.35), c, shade(c, -0.4)), 2.6); rect(-46, 12, 92, 16, fade(0, 12, 0, 28, '#4a4f5e', '#22252f'), 2, 3); rect(-3, 12, 6, 16, '#15171f', 0); word('MANIEK', 0, 5, 16, '#4a1f12'); g.restore() }
  contract(g, x, y, s, a, stamp) {
    const { rect, word, line, disc, fade } = brush(g); g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.save(); g.globalAlpha = 0.35; g.fillStyle = '#000'; g.fillRect(-158, -186, 330, 392); g.restore(); rect(-166, -196, 332, 392, fade(-166, -196, 166, 196, '#fff8e2', '#f1dfae'), 3); g.lineWidth = 2; g.strokeStyle = '#c8953e'; g.strokeRect(-154, -184, 308, 368)
    word('UMOWA DZIERŻAWY', 0, -140, 25, '#5a2c24'); word('ASPAL', 0, -78, 62, '#241a30'); for (let i = 0; i < 6; i++) line([[-124, -48 + i * 17], [i % 3 === 2 ? 40 : 124, -48 + i * 17]], '#b7a678', 3); line([[-120, 156], [-14, 156]], '#7a6a50', 2); if (stamp > 0.6) line([[-112, 150], [-96, 128], [-84, 154], [-66, 130], [-50, 152], [-24, 138]], '#22407e', 3.4)
    if (stamp > 0) { const z = 1 + max(0, 1 - stamp * 7) * 1.6; g.save(); g.translate(52, 92); g.rotate(-0.2); g.scale(z, z); g.globalAlpha = min(1, stamp * 9); g.lineWidth = 6; g.strokeStyle = '#b3271f'; g.strokeRect(-92, -38, 184, 66); word('+ 1 ROK', -2, 11, 38, '#b3271f'); g.restore() } g.restore()
  }

  // ---- stories ----
  person(g, id, t, s, x, y, size, dir, more = {}) { return this.cast(g, id, t, s, x, y, size, dir, { gaze: 1, ...more }) }
  // Things that keep moving in every place; coordinates of the set
  alive(g, n, t) {
    const { glow, disc, line, box, shape, word } = brush(g)
    if (n === 1) { g.save(); g.beginPath(); g.rect(772, 106, 368, 386); g.clip(); for (let i = 0; i < 3; i++) { const x = 720 + ((t * (9 + i * 4) + i * 190) % 520), y = 150 + i * 46; g.globalAlpha = 0.85; shape([[x - 60, y + 10], [x - 34, y - 8], [x, y - 18], [x + 34, y - 9], [x + 66, y + 9], [x, y + 14]], '#fff', 0) } g.globalAlpha = 1; for (let i = 0; i < 4; i++) { const x = 780 + ((t * 38 + i * 46) % 420), y = 230 + sin(t + i) * 20 + i * 12, f = sin(t * 9 + i * 2) * 7; line([[x - 11, y - f], [x, y], [x + 11, y - f]], '#2a3146', 2.4) } g.restore(); this.dust(g, t, 1500, 300, '#fff2c0') }
    if (n === 2) { if (sin(t * 23) > 0.8 && sin(t * 0.9) > 0.5) { box(790, 50, 440, 130, 'rgba(8,30,40,.55)') } glow(1010, 130, 480, 200, '#2affd066', 0.5 + 0.5 * sin(t * 2.2)); this.sparks2(g, t, 1160, 500, '#a8f4ff') }
    if (n === 3) { for (const x of [420, 1100, 1800]) glow(x, 40, 380, 280, '#ffd98a3a', 0.6 + 0.4 * sin(t * 1.4 + x)); this.sparks2(g, t, 1700, 520, '#ffd27a') }
    if (n === 4) { box(566, 246, 458, 206, '#0b1524'); for (let j = 0; j < 14; j++) { const h = 30 + 130 * abs(sin(j * 0.68 + 1 + t * 0.32)); box(586 + j * 30, 262, 20, 178, '#0b1524'); box(586 + j * 30, 440 - h, 20, h, j % 3 ? '#4fd6b4' : '#ffb74b') } line(Array.from({ length: 8 }, (_, j) => [592 + j * 58, 350 + 70 * sin(j * 0.9 - t * 0.8)]), '#ff5a4a', 5); box(120, 240, 190, 90, '#0b1524'); word('A 0' + (46 + floor(t / 7) % 50), 215, 300, 54, '#ff6a4a') }
    if (n === 6) this.dust(g, t, 1480, 230, '#fff0c0')
    if (n === 7) { glow(1000, 470, 620, 380, '#ffb85a55', 0.8 + 0.2 * sin(t * 1.7)); this.dust(g, t, 1000, 380, '#ffd9a0') }
    if (n === 8) { for (const x of [660, 1382]) { line([[x, 120], [x, 30]], '#c9d1dc', 6); const p = []; for (let i = 0; i <= 6; i++) p.push([x + i * 17, 34 + sin(t * 5 - i * 0.9) * i * 1.3]); for (let i = 6; i >= 0; i--) p.push([x + i * 17, 84 + sin(t * 5 - i * 0.9) * i * 1.3]); shape(p, x === 660 ? '#ff7a3c' : '#2f9a8a', 2) } for (let i = 0; i < 12; i++) { const x = 1540 + i * 38, u = (t * 0.7 + i * 0.37) % 3; if (u < 0.5) { box(x, 366 - 24 * sin(u * TAU), 3, 16, '#e9a67c'); disc(x + 1, 364 - 24 * sin(u * TAU), 4, '#ffe08a', 0) } } }
    if (n === 9) { for (let i = 0; i < 6; i++) disc(1021 + sin(t * (1.6 + i * 0.4) + i) * 210, 262 + cos(t * (2.1 + i * 0.3) + i * 2) * 26, 2.4, '#ffe9b8', 0); if (sin(t * 17) > 0.86 && sin(t * 0.8) > 0.2) box(676, 136, 690, 98, 'rgba(6,8,24,.6)'); glow(1980, 60, 380, 300, '#fff0b844', 0.7 + 0.3 * sin(t * 2)) }
  }
  dust(g, t, x, y, c) { const { disc } = brush(g); for (let i = 0; i < 26; i++) { const a = i * 2.4; g.globalAlpha = 0.25 + 0.25 * sin(t + i); disc(x + ((i * 97 + t * 13) % 700) - 350, y + ((i * 61 + t * 9) % 380) - 120 + sin(t * 0.7 + a) * 14, 1.6 + (i % 3), c, 0) } g.globalAlpha = 1 }
  sparks2(g, t, x, y, c) { const { line, glow } = brush(g), u = (t * 0.33) % 1; if (u > 0.34) return; glow(x, y, 200, 150, c + '88', 0.6 + 0.4 * sin(t * 60)); for (let i = 0; i < 14; i++) { const a = -2.7 + i * 0.17, v = (t * 2.6 + i * 0.23) % 1, d = 26 + 130 * v, px = x + cos(a) * d, py = y + sin(a) * d + 130 * v * v; line([[px, py], [px + cos(a) * 14, py + sin(a) * 14 + 16 * v]], c, 2.4) } }

  // Everybody of this chapter in one picture, walking in at the start
  group(g, t, s, more) {
    const n = s.chapter, set = this.place(n), z = 1 + 0.05 * ease(s.age / 5), k = 0.9 * z, host = n === 4 ? 'U' : n === 6 || n === 7 ? 'W' : '', { glow } = brush(g)
    this.react(s, t); s.flash = { color: '#fff', k: 0, side: 1 }
    const cx = 1050 + sin(t * 0.19) * 26, x0 = cx - 720 / k, y0 = 455 - 405 / k
    g.save(); g.scale(k, k); g.translate(-x0, -y0); g.drawImage(set.sharp, 0, 0, 2100, 900); this.alive(g, n, t); more?.(g)
    const all = s.crew.filter((c) => c !== host), many = all.length, size = many > 5 ? 1.86 : 2.12, from = host ? 440 : 1050 - (many - 1) * (many > 5 ? 106 : 118), step = host ? min(190, 640 / max(1, many - 1)) : many > 5 ? 212 : 236
    const spot = all.map((id, i) => ({ id, i, x: from + i * step, y: 800 + (i % 2) * 34 })).sort((a, b) => a.y - b.y)
    if (host) { this.person(g, host, t, s, 1420, 800, 2.2, -1); desk(g, 1130, 690, 560, n === 4 ? 'JAPCZAN / DORADCA' : 'URZĄD GMINY', n === 4); if (n === 4) this.screen(g, 1190, 560, 150, 96, () => brush(g).word('ZDOLNOŚĆ ?', 1265, 616, 19, '#8ff4ce')); else { this.papers(g, 1260, 672); if (n === 7) this.lamp(g, 1590, 676, 0.8, t) } }
    for (const { id, i, x, y } of spot) { const u = s.enter ? clamp((s.sceneAge - i * 0.16) / 1.7) : 1, side = host || x < 1050 ? -1 : 1; this.person(g, id, t, s, mix(x + side * 900, x, ease(u)), y, size, u < 1 ? -side : host ? 1 : x < 1040 ? 1 : -1, { walk: u < 1 && u > 0 ? min(1, (1 - u) * 7) : 0 }) }
    g.restore(); this.near2(g, n, t, cx); this.grade(g, n === 7 || n === 9 ? 0.7 : 0.5)
  }
  near2(g, n, t, cx) { if (n === 4 || n === 6 || n === 7) return; this.front ??= this.near(); g.drawImage(this.front, -30 - (cx - 1050) * 2.4, 14, W + 60, H + 10) }

  // Night, two ends of one phone line
  call(g, t, s) {
    const set = this.place(9), { box, glow, rect, word, line, fade, disc } = brush(g), k = s.shot, open = ease(clamp((s.sceneAge - 0.5) / 0.7)), z = 1.02 + 0.03 * sin(t * 0.1); this.react(s, t); s.flash = { color: '#87d2ff', k: 0.4, side: 1 }
    g.save(); g.scale(0.9 * z, 0.9 * z); g.translate(-(210 + sin(t * 0.15) * 30), -12); g.drawImage(set.sharp, 0, 0, 2100, 900); this.alive(g, 9, t); g.restore()
    g.save(); g.translate(1190, 820); g.scale(1.05, 1.05); car(g, { kind: 'sedan', color: '#f0b838', flip: 1 }); lettering(g, 'GMINA', 6, -46, 26); g.restore()
    glow(500, 380, 420, 420, '#7fc8ff50'); this.person(g, 'W', t, s, 470, 1130, 4.1, 1)
    // Ziomek at home base, in the other half of the picture
    g.save(); g.beginPath(); const e = 1500 - 690 * open; g.moveTo(e + 120, 0); g.lineTo(W + 80, 0); g.lineTo(W + 80, H); g.lineTo(e - 60, H); g.closePath(); g.clip(); box(0, 0, W, H, fade(0, 0, 0, H, '#3a2434', '#1a1020')); this.home ??= (() => { const [c, q] = plate(2100, 900, 0.5); super.interior(q); return soften(c, 2) })()
    g.globalAlpha = 0.75; g.drawImage(this.home, 700, -60, 1500, 640); g.globalAlpha = 1; glow(1130, 200, 560, 420, '#ff9a4a60'); this.person(g, 'Z', t, s, 1130, 1130, 4.1, -1); g.restore(); line([[e + 120, 0], [e - 60, H]], INK, 20); line([[e + 120, 0], [e - 60, H]], '#ffbe53', 8)
    rect(300, 646, 250, 92, 'rgba(6,10,26,.86)', 2, 12); word('03:47', 425, 712, 62, '#ffbe53'); if (open > 0.9) { rect(1010, 660, 340, 66, 'rgba(6,10,26,.86)', 2, 12); word('☎   ZIOMEK', 1180, 706, 36, k === 'Z' ? '#65e4cc' : '#fff') } for (let i = 0; i < 3; i++) { const u = (t * 0.8 + i / 3) % 1; if (s.who) { g.globalAlpha = 1 - u; g.lineWidth = 5; g.strokeStyle = '#ffe08a'; g.beginPath(); g.arc(s.who === 'W' ? 620 : 960, 370, 20 + u * 60, s.who === 'W' ? -0.6 : PI - 0.6, s.who === 'W' ? 0.6 : PI + 0.6); g.stroke(); g.globalAlpha = 1 } } this.grade(g, 0.6)
  }

  frame(g, t, s) {
    const n = s.chapter
    s.holds = HOLD[n] || {}; s.calm = n !== 5 && n !== 0; s.scene = n; s.visit = false; s.now = t; s.entered = t - 9
    this.guests = null; g.save()
    if (s.game && s.game.name) this.game(g, t, s)
    else if (s.mode !== 'scene') { s.visit = n >= 6; if (n === 5) this.guests = (q) => this.patrol(q, t, s); super.wide(g, t, { ...s, who: '' }) } else if (n === 9) this.call(g, t, s)
    else {
      const long = s.wide || s.turn === 1 || (s.turn % 5 === 0 && s.age < 2.6)
      if (s.all) { if (s.age > 0.12) this.cheerAll(s, t); this.group(g, t, { ...s, enter: false }, (q) => n === 8 && this.donuts(q, t)); this.confetti(g, t, s.age) } else if (n === 8 && s.stamp && s.age < 1.9) this.signing(g, t, s)
      else if (n === 0 && long) super.wide(g, t, s); else if (n === 5 && long) { this.guests = (q) => this.patrol(q, t, s); super.wide(g, t, s) } else if (long) this.group(g, t, { ...s, enter: s.turn === 1 })
      else { this.place(n); s.left = n === 5 ? s.shot === 'P' : n === 4 ? s.shot !== 'U' : n === 6 || n === 7 ? s.shot !== 'W' : n === 8 ? s.shot === 'W' : undefined; this.close(g, t, s) }
    }
    if (s.mode === 'scene' && !(n === 8)) this.title(g, t, s)
    g.restore()
  }
  patrol(g, t, s) { const u = s.mode === 'scene' && s.turn === 1 ? clamp(s.sceneAge / 2.2) : 1; this.cast(g, 'P', t, s, mix(1330, 1262, ease(u)) - 1010 * ease(u), 706, 1.46, 1, { gaze: 1, walk: u < 1 ? min(1, (1 - u) * 8) : 0 }) }
  signing(g, t, s) {
    const set = this.place(8), { shape, rect, fade, disc, glow } = brush(g), u = s.age; g.drawImage(set.soft, 250 * 0.5, 60, 700, 394, 0, 0, W, H); desk(g, -40, 690, 1520, ''); this.contract(g, 640, 430, 1.5 + 0.05 * u, -0.06, max(0, u - 0.16))
    const y = u < 0.16 ? mix(-260, 0, (u / 0.16) ** 2) : -min(520, (u - 0.16) ** 1.5 * 420); g.save(); g.translate(728, 545 + y); g.rotate(-0.12); shape([[-150, 6, 1], [150, 6, 1], [150, 48, 1], [-150, 48, 1]], fade(0, 6, 0, 48, '#d9503a', '#7a1f1a'), 3); shape([[-56, 8], [-34, -90], [-70, -150], [0, -196], [70, -150], [34, -90], [56, 8]], fade(-60, 0, 60, 0, '#d9a066', '#6b4327'), 3.4)
    shape([[-64, -166], [-78, -200], [-30, -236], [60, -300], [220, -470], [340, -380], [130, -190], [74, -140], [20, -128]], fade(-60, -200, 200, -260, '#f0b48c', '#b5714f'), 3.4); shape([[130, -390], [230, -480], [420, -620], [560, -470], [330, -280], [220, -300]], fade(130, -400, 420, -400, '#213855', '#3d5a7c'), 3.4); for (let i = 0; i < 4; i++) shape([[-72 + i * 6, -196 + i * 20], [-34, -206 + i * 21], [8, -192 + i * 19], [-6, -178 + i * 19], [-60 + i * 5, -178 + i * 20]], '#e9a67c', 2.4); g.restore()
    if (u > 0.16 && u < 0.6) { const q = (u - 0.16) / 0.44; for (let i = 0; i < 18; i++) { const a = i * TAU / 18; g.globalAlpha = 1 - q; disc(728 + cos(a) * (170 + 260 * q), 580 + sin(a) * (60 + 110 * q), 11 * (1 - q) + 2, '#fff0cf', 0) } g.globalAlpha = 1 } this.grade(g, 0.55)
  }
  donuts(g, t) { const { disc } = brush(g), a = t * 1.5; for (let i = 0; i < 16; i++) { const b = a - i * 0.16; g.globalAlpha = 0.3 * (1 - i / 16); disc(1050 + cos(b) * 400, 660 + sin(b) * 34 - i * 2.4, 16 + i * 4, '#eef0f8', 0) } g.globalAlpha = 1; g.save(); g.translate(1050 + cos(a) * 400, 668 + sin(a) * 34); const q = 0.5 + sin(a) * 0.05, f = -sin(a) || 0.01; g.scale(q * (abs(f) < 0.25 ? 0.25 * Math.sign(f) : f), q); car(g, { kind: 'coupe', color: '#f0b838', wing: true, lights: true }); g.restore() }
  cheerAll(s, t) { if (this.cheered === s.turn + '/' + s.sceneAt) return; this.cheered = s.turn + '/' + s.sceneAt; for (const id of s.crew) if (this.who(id).t !== null) this.who(id).play('cheer', 3.4) }
  confetti(g, t, age) { const c = ['#ffbf56', '#79f4cc', '#ff5a5a', '#8fb7ff', '#fff'], fall = min(1, age * 2); for (let i = 0; i < 110; i++) { const x = (i * 131.7) % W + sin(t * 1.7 + i) * 30, y = ((i * 77.3 + t * (120 + (i % 7) * 24)) % (H + 60)) - 40; g.save(); g.globalAlpha = fall; g.translate(x, y); g.rotate(t * 3 + i); g.fillStyle = c[i % 5]; g.fillRect(-6, -4 * abs(cos(t * 5 + i)), 12, 8 * abs(cos(t * 5 + i)) + 1); g.restore() } }
  title(g, t, s) {
    const u = s.sceneAge, { word, box, line } = brush(g); if (u < 0.55) { const q = (1 - ease(u / 0.55)) * H / 2; box(0, 0, W, q + 1, '#060312'); box(0, H - q, W, q + 1, '#060312') }
    if (u > 0.3 && u < 3.4 && s.turn < 2) { const e = ease((u - 0.3) / 0.5) * (1 - ease((u - 2.9) / 0.5)); g.save(); g.translate(-900 * (1 - e), 0); g.fillStyle = 'rgba(7,6,22,.86)'; g.fill(loop([[0, 118, 1], [690, 118, 1], [650, 214, 1], [0, 214, 1]])); g.fillStyle = '#ffbf56'; g.fill(loop([[690, 118, 1], [708, 118, 1], [668, 214, 1], [650, 214, 1]])); g.textAlign = 'left'; g.fillStyle = '#ffbf56'; g.font = 'bold 21px monospace'; g.fillText(n9(s), 46, 150); g.font = 'italic 900 36px Arial'; g.fillStyle = '#fff'; g.fillText(s.title, 46, 192, 580); g.restore() }
  }

  // ---- mini games ----
  scenery(g, n, t, cx = 1050, z = 1.12, soft = true) { const set = this.place(n), k = 0.9 * z; g.save(); g.scale(k, k); g.translate(-(cx - 720 / k) - sin(t * 0.2) * 10, -(430 - 405 / k)); g.drawImage(soft ? set.soft : set.sharp, 0, 0, 2100, 900); this.alive(g, n, t); g.restore() }
  since(at, t, len = 1) { const u = at === undefined ? 9 : (t - at) / len; return u >= 0 && u < 1 ? u : -1 }
  burst(g, x, y, u, c, n = 16, r = 200) { if (u < 0) return; const { disc, line } = brush(g); for (let i = 0; i < n; i++) { const a = i * TAU / n + 0.2, d = r * (1 - (1 - u) ** 3) * (0.6 + 0.4 * ((i * 7) % 5) / 4); g.globalAlpha = 1 - u; line([[x + cos(a) * d * 0.7, y + sin(a) * d * 0.7 + 60 * u * u], [x + cos(a) * d, y + sin(a) * d + 60 * u * u]], c, 7 * (1 - u) + 1) } g.globalAlpha = 1 }
  game(g, t, s) {
    const q = s.game, shake = max(0, 1 - (t - (q.badAt ?? -9)) * 2.6) * 9; if (q.began === undefined) q.began = t
    g.save(); g.translate(sin(t * 71) * shake, cos(t * 57) * shake); this['play_' + q.name](g, t, s, q); g.restore(); this.grade(g, 0.5)
    const u = (t - q.began) / 0.45; if (u < 1 && !q.quiet) { g.fillStyle = '#060312'; g.fill(loop([[-200 + 2100 * ease(u), 0, 1], [W + 400, 0, 1], [W + 400, H, 1], [-500 + 2100 * ease(u), H, 1]])) }
  }
  // Sets a short reaction once, when a counter changes
  once(q, key, value, run) { if (q['_' + key] !== value) { const first = q['_' + key] === undefined; q['_' + key] = value; if (!first || value) run() } }

  play_search(g, t, s, q) {
    const { rect, fade, word, line, disc, shape, glow } = brush(g); this.scenery(g, 0, t, 900, 1.1); s.holds = { Z: 'none' }
    this.once(q, 'n', q.open.length, () => { const o = q.open.at(-1); this.who('Z').play(o.hit ? 'cheer' : 'shrug', 1.6); this.who('Z').feel(o.hit ? 'joy' : 'doubt', 2) }); this.person(g, 'Z', t, { ...s, who: '' }, 700, 800, 2.35, 1)
    const names = ['Szafka BHP', 'Schowek E36', 'Podnośnik', 'Stare felgi', 'Szuflada', 'Karton Zuzmatu', 'Kurtka Wójta', 'Kosz na faktury']
    for (let i = 0; i < 8; i++) {
      const x = 880 + (i % 4) * 140, y = 330 + floor(i / 4) * 270, o = q.open.find((v) => v.i === i), u = o ? min(1, (t - o.at) / 0.5) : 0, w = !o && q.hover === i ? sin(t * 34) * 3 : 0; rect(x - 72, y + 72, 144, 12, fade(0, y + 72, 0, y + 84, '#c9945a', '#7a4a2c'), 2.2); g.save(); g.translate(x + w, y - (i === 0 ? 18 : 0)); if (q.hover === i && !o) glow(0, 0, 100, 110, '#ffd98a88')
      if (i === 0) { rect(-50, -90, 100, 180, fade(-50, 0, 50, 0, '#4f7a9a', '#26425c'), 2.6, 4); rect(-40, -80, 80, 160, '#141b28', 1.4); g.save(); g.transform(1 - 0.75 * u, 0.12 * u, 0, 1, -42, 0); rect(0, -82, 84, 164, fade(0, 0, 84, 0, '#6d9bbd', '#36586f'), 2, 3); word('BHP', 42, -30, 24, '#ffe27a'); rect(68, -6, 8, 26, '#dfe5ee', 1); g.restore() } else if (i === 1) { rect(-60, -20, 120, 78, '#1a1c28', 2.6, 8); rect(-46, -8, 92, 50, '#0a0c14', 1.4); g.save(); g.translate(0, 44); g.transform(1, 0, 0, 1 - 1.5 * u, 0, 0); rect(-50, -56, 100, 56, fade(0, -56, 0, 0, '#4a5064', '#262a38'), 2, 6); word('E36', 0, -18, 22, '#cfd6e2'); g.restore() } else if (i === 2) { rect(-60, 50, 120, 22, '#c23a30', 2.4, 5); const h = 60 * u; line([[-40, 50], [36, 20 - h]], '#8d97a8', 12); line([[40, 50], [-36, 20 - h]], '#aab4c6', 12); rect(-54, 6 - h, 108, 18, '#e2a52b', 2.4, 4) } else if (i === 3) { for (let j = 0; j < 3; j++) { g.save(); g.translate(j === 2 ? 70 * u : 0, 52 - j * 36 - (j === 2 ? 14 * u : 0)); g.rotate(j === 2 ? u * 0.7 : 0); g.scale(1, 0.42); disc(0, 0, 58, '#aeb7c6', 3); disc(0, 0, 42, '#2a3040', 2); for (let a = 0; a < 5; a++) line([[0, 0], [44 * cos(a * TAU / 5), 44 * sin(a * TAU / 5)]], '#dfe5ee', 9); g.restore() } } else if (i === 4) { rect(-64, -40, 128, 108, fade(0, -40, 0, 68, '#c04a34', '#6d1f1e'), 2.6, 5); for (const [j, yy] of [[1, 30]]) { rect(-54, yy, 108, 30, '#d95a40', 1.6, 3); rect(-18, yy + 11, 36, 7, '#dfe5ee', 1) } rect(-54, -30, 108, 52, '#160c14', 1.4); rect(-54 - 6 * u, -30 + 26 * u, 108 + 12 * u, 50, '#e0664a', 2, 3); rect(-18, -8 + 26 * u, 36, 8, '#dfe5ee', 1) } else if (i === 5) { rect(-58, -34, 116, 100, fade(0, -34, 0, 66, '#d9a566', '#9a6a3a'), 2.6); word('ZUZMAT', 0, 26, 22, '#5a3418'); for (const d of [-1, 1]) { g.save(); g.translate(58 * d, -34); g.rotate(d * (2.3 * u)); shape([[0, 0, 1], [-58 * d, 0, 1], [-58 * d, -5, 1], [0, -5, 1]], '#e6b878', 2.2); g.restore() } } else if (i === 6) { line([[0, -96], [0, -70]], '#8d97a8', 6); g.save(); g.rotate(sin(t * 1.3) * 0.02 + (o ? sin(u * 12) * 0.12 * (1 - u) : 0)); shape([[-22, -74], [22, -74], [54, -40], [64, 40], [44, 46], [38, -4], [40, 82], [-40, 82], [-38, -4], [-44, 46], [-64, 40], [-54, -40]], fade(-60, 0, 60, 0, '#3b5a80', '#1c2f4a'), 2.8); shape([[-14, -74, 1], [14, -74, 1], [0, -20, 1]], '#f2ecd8', 1.6); shape([[-4, -68], [5, -68], [8, -26], [0, -14], [-7, -26]], '#c23a30', 1.2); word('WÓJT', 0, 40, 17, '#ffe7a8'); g.restore() } else { for (let j = 0; j < 4; j++) { g.save(); g.translate(-24 + j * 16, -34 - (j % 2) * 9 - (o ? 34 * sin(min(1, u * 1.2) * PI) : 0)); g.rotate(-0.4 + j * 0.25); rect(-14, -18, 28, 40, '#fff6df', 1.6); g.restore() } shape([[-52, -26, 1], [52, -26, 1], [40, 68], [-40, 68]], fade(-50, 0, 50, 0, '#6d7a90', '#39435a'), 2.6); for (let j = -3; j < 4; j++) line([[j * 13, -20], [j * 10, 62]], 'rgba(10,12,24,.5)', 3) }
      if (o) { const v = bounce(clamp((t - o.at - 0.12) / 0.8)); if (o.hit) { glow(0, -40, 130, 130, '#ffd76aaa', 0.7 + 0.3 * sin(t * 5)); g.save(); g.translate(0, -44); g.rotate(t * 0.5); for (let a = 0; a < 8; a++) { g.rotate(TAU / 8); g.fillStyle = 'rgba(255,224,130,.28)'; g.fill(loop([[0, 0, 1], [-9, -100, 1], [9, -100, 1]])) } g.restore() } g.save(); g.translate(0, -44 * v); g.rotate(sin(t * 2 + i) * 0.06); find(g, o.text, 1.5 * v); g.restore() }
      g.restore(); if (o) this.burst(g, x, y - 40, this.since(o.at, t, 0.6), o.hit ? '#ffd76a' : '#b9c4d6', 12, 110); else { g.globalAlpha = 0.9; rect(x - 58, y + 88, 116, 22, 'rgba(8,10,24,.8)', 0, 6); word(names[i], x, y + 104, 13, '#fff2d8'); g.globalAlpha = 1 }
    }
  }
  play_windows(g, t, s, q) {
    const { rect, fade, word, line, disc, glow, shape, box } = brush(g); this.scenery(g, 1, t, 1260, 1.02); s.holds = { S: 'none', M: 'none', U: 'bottle', A: 'wrench' }
    const x = 850, y = 170, w = 360, h = 400, good = this.since(q.goodAt, t, 0.9), bad = this.since(q.badAt, t, 0.9)
    rect(x - 40, y - 34, w + 80, h + 80, fade(0, y, 0, y + h, '#b8684c', '#8a4632'), 3); for (let j = 0; j < 22; j++) line([[x - 38, y - 34 + j * 22], [x + w + 38, y - 34 + j * 22]], 'rgba(255,220,190,.18)', 2); rect(x, y, w, h, fade(0, y, 0, y + h, '#6fb4de', '#ffe3b4'), 3); shape([[x, y + h], [x + 60, y + h - 60], [x + 150, y + h - 34], [x + 240, y + h - 78], [x + w, y + h - 30], [x + w, y + h]], '#6b9a72', 0)
    this.once(q, 'good', q.count, () => { this.who('S').play('nod', 1); this.who('S').feel('joy', 1.2) }); this.once(q, 'bad', q.miss, () => { this.who('S').feel('anger', 1.6); const k = 'UAMU'[q.miss % 4]; this.who(k).feel('panic', 1.6); this.who(k).play('shrug', 1.4) })
    const seated = good >= 0 && good < 0.55, tilt = seated ? 0 : (q.live ? q.pos : sin(t) * 0.4) * 0.17; g.save(); g.translate(x + w / 2, y + h / 2 + 6 - (seated ? 0 : 10)); g.rotate(tilt); const k = seated ? 1 : 0.95; g.scale(k, k); pane(g, -w / 2 + 6, -h / 2 + 4, w - 12, h - 12, bad >= 0 && q.miss % 4 === 1 ? 1 - bad : 0)
    // Spirit level on the frame
    rect(-110, -h / 2 - 34, 220, 34, fade(0, -h / 2 - 34, 0, -h / 2, '#ffd34d', '#c98a1c'), 2.6, 6); rect(-46, -h / 2 - 28, 92, 22, abs(q.pos) < 0.235 ? '#9af7c8' : '#d8f7a8', 2, 10); disc(-(q.live ? q.pos : 0) * 34, -h / 2 - 17, 8, '#f8fff0', 1.4); for (const d of [-11, 11]) line([[d, -h / 2 - 28], [d, -h / 2 - 6]], '#1c3a2c', 2.4); g.restore()
    if (good >= 0) { for (let i = 0; i < 34; i++) { const a = i / 34, p = a < 0.25 ? [x + a * 4 * w, y] : a < 0.5 ? [x + w, y + (a - 0.25) * 4 * h] : a < 0.75 ? [x + w - (a - 0.5) * 4 * w, y + h] : [x, y + h - (a - 0.75) * 4 * h]; const u = clamp(good * 5 - a * 1.4); if (u > 0) disc(p[0], p[1], (12 + (i % 4) * 4) * bounce(u), '#ffeeb0', 1.4) } this.burst(g, x + w / 2, y + h / 2, good, '#9affd2', 18, 280) }
    if (bad >= 0) { this.burst(g, x + w / 2, y + 60, bad, '#ff8a5a', 14, 240); g.save(); g.translate(x + w / 2, y + h / 2); g.scale(1 + bad * 0.3, 1 + bad * 0.3); g.globalAlpha = 1 - bad; word(['KRZYWO!', 'TRZASK!', 'ŁUP!', 'BUM!'][q.miss % 4], 0, 20, 70, '#ff5a3c'); g.restore() }
    this.person(g, 'S', t, { ...s, who: '' }, 810, 850, 2.3, 1, { gaze: 1 }); const h2 = 'UAMU'[max(0, q.miss) % 4]; this.person(g, h2, t, { ...s, who: '' }, 1310, 850, 2.2, -1)
    for (let i = 0; i < 10; i++) { const X = 800 + i * 48; rect(X, 58, 38, 44, i < q.count ? '#9fe4ff' : 'rgba(10,16,34,.75)', 2.4, 3); if (i < q.count) { line([[X + 19, 58], [X + 19, 102]], '#fff', 4); line([[X + 6, 80], [X + 14, 66]], '#fff', 2.4) } }
  }
  play_gearbox(g, t, s, q) {
    const { rect, fade, word, line, disc, glow } = brush(g); this.scenery(g, 2, t, 1320, 1.02); s.holds = { M: q.shown ? 'papers' : 'wrench' }
    this.once(q, 'good', q.done.length, () => q.done.length && this.who('M').play('nod', 0.9)); this.once(q, 'bad', q.errors, () => { if (q.errors) { this.who('M').feel('anger', 1.8); this.who('M').play('slam', 1) } }); this.person(g, 'M', t, { ...s, who: '' }, 1374, 810, 2.45, -1)
    rect(700, 600, 660, 34, fade(0, 600, 0, 634, '#6d7f9a', '#2c3850'), 3, 5); for (const x of [740, 1290]) rect(x, 634, 34, 190, '#2b3548', 2.4); rect(740, 690, 580, 20, '#39465e', 2.2)
    // Shaft with places for the parts, fitted from the left
    const n = q.order.length, gap = min(118, 470 / n), x0 = 990 - (n - 1) * gap / 2, y = 420; line([[x0 - 70, y], [x0 + (n - 1) * gap + 70, y]], INK, 26); line([[x0 - 70, y], [x0 + (n - 1) * gap + 70, y]], '#9aa5b6', 18); line([[x0 - 70, y - 4], [x0 + (n - 1) * gap + 70, y - 4]], '#e8eef6', 4); for (const a of [x0 - 70, x0 + (n - 1) * gap + 70]) { rect(a - 9, y, 18, 180, '#39465e', 2.4); rect(a - 30, 588, 60, 14, '#4a5a78', 2) }
    for (let i = 0; i < n; i++) { const X = x0 + i * gap, name = q.shown ? q.order[i] : q.done[i]; if (name) { const u = q.shown ? 1 : bounce(clamp((t - q.doneAt[i]) / 0.7)); g.save(); g.translate(X, y - (1 - u) * 330); g.rotate(q.shown ? sin(t + i) * 0.05 : (1 - u) * 2); part(g, name, gap * 0.44); g.restore(); if (!q.shown) this.burst(g, X, y, this.since(q.doneAt[i], t, 0.6), '#ffe08a', 12, 110) } else { g.save(); g.setLineDash([9, 8]); g.lineWidth = 3; g.strokeStyle = i === q.done.length ? '#ffbf56' : 'rgba(200,225,240,.4)'; g.beginPath(); g.arc(X, y, gap * 0.42, 0, TAU); g.stroke(); g.restore(); word(String(i + 1), X, y - gap * 0.52, 24, '#ffe7b0') } }
    if (q.done.length === n && n) glow(990, y, 420, 200, '#7affc455', 0.6 + 0.4 * sin(t * 6)); const bad = this.since(q.badAt, t, 0.9)
    if (bad >= 0) { const X = x0 + q.done.length * gap; this.burst(g, X, y, bad, '#ff7a3c', 20, 190); g.save(); g.globalAlpha = 1 - bad; g.translate(X + 40 * bad, y - 170 * sin(bad * PI) + 160 * bad); g.rotate(bad * 7); disc(0, 0, 30, '#8d97a8', 3); disc(0, 0, 12, '#2a3040', 2); g.restore(); g.save(); g.globalAlpha = 1 - bad; word('ZGRZYT!', X, y - 130, 58, '#ff6a3c'); g.restore() }
    for (let i = 0; i < 3; i++) { rect(850 + i * 100, 96, 84, 60, 'rgba(8,16,30,.82)', 2.4, 8); g.save(); g.globalAlpha = i < q.car ? 1 : 0.3; gearbox(g, 892 + i * 100, 124, 0.46); g.restore(); if (i < q.car) line([[874 + i * 100, 128], [888 + i * 100, 142], [914 + i * 100, 108]], '#79f4cc', 7) } for (let i = 0; i < q.errors; i++) word('✖', 1200 + i * 42, 142, 40, '#ff5a4a')
  }
  play_brakes(g, t, s, q) {
    const { rect, fade, word, line, disc, glow, shape } = brush(g); this.scenery(g, 3, t, 1300, 1.02); s.holds = { A: 'wrench', S: 'none' }; const x = 950, y = 410, r = 190, good = this.since(q.goodAt, t, 0.8), bad = this.since(q.badAt, t, 0.8)
    q.a = q.a === undefined ? q.angle : q.a + (q.angle - q.a) * min(1, (t - (q.was ?? t)) * 16); q.was = t; this.once(q, 'good', q.round, () => { this.who('A').play('cheer', 1.2) }); this.once(q, 'bad', q.badAt ?? 0, () => { if (q.badAt) { this.who('A').play('shrug', 1.3); this.who('S').feel('fear', 1.6) } })
    this.person(g, 'A', t, { ...s, who: s.quip === 'A' ? 'A' : '' }, 1290, 810, 2.5, -1); rect(x - 26, y, 52, 420, fade(x - 26, 0, x + 26, 0, '#3a4358', '#1a2030'), 3); rect(x - 130, 760, 260, 40, '#232a3c', 3, 6); this.rotor(g, x, y, r, good >= 0 ? t * 14 : 0.2, bad >= 0 ? 0.7 * (1 - bad) : 0)
    if (q.live) { g.save(); g.translate(x, y); g.rotate(q.target * PI / 2); const p = 0.6 + 0.4 * sin(t * 7); glow(0, -r - 6, 130, 90, '#3effc0aa', p); g.lineWidth = 12; g.lineCap = 'round'; g.strokeStyle = INK; g.beginPath(); g.arc(0, 0, r + 30, -PI / 2 - 0.36, -PI / 2 + 0.36); g.stroke(); g.lineWidth = 7; g.strokeStyle = '#67fce3'; g.stroke(); shape([[-16, -r - 74, 1], [16, -r - 74, 1], [0, -r - 46, 1]], '#67fce3', 2.4); g.restore() }
    g.save(); g.translate(x, y); g.rotate((q.a ?? 0) * PI / 2); g.translate(0, -r * 0.8 + (good >= 0 ? 8 : 0)); this.pad(g, 0, -10, 1.15); g.restore()
    if (good >= 0) { for (let i = 0; i < 24; i++) { const a = q.goodAngle * PI / 2 - PI / 2 + 0.5 + (i % 6) * 0.12, d = 60 + ((good * 4 + i * 0.17) % 1) * 230; line([[x + cos(a - 0.4) * r + cos(a + 1.2) * d, y + sin(a - 0.4) * r + sin(a + 1.2) * d], [x + cos(a - 0.4) * r + cos(a + 1.2) * (d + 26), y + sin(a - 0.4) * r + sin(a + 1.2) * (d + 26)]], i % 2 ? '#ffd27a' : '#fff6d8', 4) } word('PASUJE!', x, y + r + 118, 60, '#79f4cc') }
    if (bad >= 0) { g.save(); g.globalAlpha = 1 - bad; word('PIIIISK!', x, y - r - 60 - 40 * bad, 58, '#ff5a3c'); g.restore() } for (let i = 0; i < 8; i++) disc(790 + i * 46, 86, 16, i < q.round ? '#79f4cc' : 'rgba(10,12,28,.75)', 3)
    if (q.live) { g.lineWidth = 16; g.strokeStyle = 'rgba(8,8,22,.7)'; g.beginPath(); g.arc(x, y, r + 62, 0, TAU); g.stroke(); g.lineWidth = 9; g.strokeStyle = q.left > 0.35 ? '#ffbf56' : '#ff4a3c'; g.beginPath(); g.arc(x, y, r + 62, -PI / 2, -PI / 2 + TAU * clamp(q.left)); g.stroke() }
  }
  play_bank(g, t, s, q) {
    const { rect, fade, word, line, box, glow } = brush(g); this.scenery(g, 4, t, 1250, 1.02); s.holds = { U: 'desk', M: 'none', A: 'none' }; const max6 = 6, blue = q.blue
    this.once(q, 'step', q.step + '/' + q.gain, () => { if (q.gain === 2) { this.who('U').play('nod', 1.3); this.who('U').feel('joy', 2) } else if (q.gain === 1) { this.who('U').play('scratch', 1.6); this.who('U').feel('suspicion', 2) } else if (q.gain === 0) { this.who('U').feel('surprise', 2); this.who('M').feel('awkward', 2) } })
    this.person(g, 'U', t, { ...s, who: s.quip === 'U' ? 'U' : '' }, 1240, 800, 2.9, -1); desk(g, 790, 600, 640, 'JAPCZAN / DORADCA', 1); this.screen(g, 850, 400, 260, 170, () => { if (blue) { box(850, 400, 260, 170, '#0b45c8'); word(':(', 890, 460, 44, '#fff'); word('STOP 0x0000MANIEK', 980, 510, 19, '#fff'); word('Nie znaleziono poręczyciela', 980, 538, 14, '#fff') } else { word('ZDOLNOŚĆ', 980, 436, 26, '#8ff4ce'); for (let i = 0; i < max6; i++) box(872 + i * 37, 540 - (i + 1) * 12, 28, (i + 1) * 12, i < q.score ? (i < 2 ? '#ff7a4a' : i < 3 ? '#ffcf6a' : '#6af0b8') : 'rgba(160,220,220,.18)'); word(q.score ? q.score + ' / 6' : '???', 980, 480, 34, '#ffb556') } })
    const u = this.since(q.stepAt, t, 1); if (u >= 0 && q.gain !== undefined) { g.save(); g.translate(1000, 300); g.rotate(-0.14); const z = 1 + max(0, 1 - u * 6) * 2; g.scale(z, z); g.globalAlpha = min(1, (1 - u) * 3); const c = q.gain === 2 ? '#3fd69a' : q.gain ? '#ffbf56' : '#ff4a3c'; g.lineWidth = 7; g.strokeStyle = c; g.strokeRect(-150, -46, 300, 78); word(q.gain === 2 ? 'WIARYGODNE' : q.gain ? 'HMMM…' : 'KATALIZATOR?!', 0, 8, 38, c); g.restore() }
    this.person(g, blue ? 'A' : 'M', t, { ...s, who: '' }, 730, 860, 2.5, 1)
  }
  play_cop(g, t, s, q) {
    const { word, glow, rect, line } = brush(g); this.scenery(g, 5, t, 1250, 1.12); const f = (s.flash = this.beacon(t)); s.holds = { Z: 'none' }; glow(1300, 330, 800, 560, f.color, 0.3 * f.k)
    this.once(q, 'step', q.step + '/' + q.gain, () => { if (q.gain) { this.who('P').play('nod', 1.4); this.who('P').feel('smirk', 2.2) } else if (q.gain === 0) { this.who('P').feel('anger', 2); this.who('Z').feel('awkward', 2.4) } })
    this.person(g, 'Z', t, s.quip ? s : { ...s, who: '' }, 800, 850, 2.7, 1); this.person(g, 'P', t, { ...s, who: '' }, 1190, 850, 2.8, -1, { hold: 'notes' }); for (let i = 0; i < 3; i++) { rect(880 + i * 76, 90, 60, 60, 'rgba(8,12,30,.8)', 2.6, 10); if (i < q.score) line([[893 + i * 76, 122], [906 + i * 76, 136], [928 + i * 76, 104]], '#79f4cc', 8); else if (i < q.step) line([[896 + i * 76, 106], [924 + i * 76, 134]], '#ff5a4a', 8) }
    const u = this.since(q.stepAt, t, 1); if (u >= 0 && q.gain !== undefined) { g.save(); g.globalAlpha = 1 - u; word(q.gain ? 'ARGUMENT!' : 'NIE KUPUJĘ', 1000, 260 - 50 * u, 52, q.gain ? '#79f4cc' : '#ff6a4a'); g.restore() }
  }
  play_office(g, t, s, q) {
    const { rect, fade, word, line, box, glow, disc, shape } = brush(g), a = q.anger / 100, who = 'SUAZM'[q.i] || 'S'; this.scenery(g, 6, t, 1150, 1.02); s.holds = { W: 'desk', S: 'none', U: 'none', A: 'wrench', Z: 'keys', M: 'wrench' }; if (a > 0.3) glow(1150, 300, 700, 500, '#ff3a1c', (a - 0.3) * 0.55)
    if (q.anger !== q._anger) { const up = q._anger !== undefined && q.anger > q._anger; if (up) { this.who('W').play('slam', 1); this.who('W').feel('anger', 3); q.badAt = t; q.upAt = t } else if (q._anger !== undefined) { this.who('W').play('nod', 1.2); this.who('W').feel('calm', 2) } q._anger = q.anger } if (a > 0.55 && floor(t * 2) !== q._hot) { q._hot = floor(t * 2); this.who('W').feel(a > 0.75 ? 'anger' : 'suspicion', 0.9) }
    const jit = a > 0.6 ? sin(t * 55) * (a - 0.6) * 10 : 0; this.person(g, 'W', t, { ...s, who: s.quip === 'W' ? 'W' : '' }, 1010 + jit, 800, 2.85, 1); for (let i = 0; i < 10; i++) if (a > 0.35) { const u = (t * 0.9 + i * 0.1) % 1, d = i % 2 ? 1 : -1; g.globalAlpha = (1 - u) * min(1, (a - 0.35) * 2); disc(1010 + d * (56 + u * 110), 280 - u * 90, 9 + u * 26, '#f4f0ff', 0) } g.globalAlpha = 1
    desk(g, 790, 620, 420, 'URZĄD GMINY'); this.papers(g, 900, 602)
    // Gauge of the mayor's patience
    g.save(); g.translate(1010, 190); g.lineWidth = 24; g.strokeStyle = INK; g.beginPath(); g.arc(0, 0, 84, PI, TAU); g.stroke(); g.lineWidth = 16; for (let i = 0; i < 12; i++) { g.strokeStyle = ['#46d09a', '#ffcf5a', '#ff4a34'][floor(i / 4)]; g.beginPath(); g.arc(0, 0, 84, PI + i * PI / 12 + 0.02, PI + (i + 1) * PI / 12 - 0.02); g.stroke() } q.needle = (q.needle ?? a) + (a - (q.needle ?? a)) * 0.12; g.rotate((q.needle - 0.5) * PI + (a > 0.7 ? sin(t * 40) * 0.02 : 0)); shape([[-7, 8], [0, -76, 1], [7, 8]], '#fff', 2.4); disc(0, 0, 11, '#ffbf56', 2.4); g.restore()
    // The friend with a bright idea
    if (q.stopped && !q._shh) { q._shh = 1; this.who(who).play(q.cut ? 'laugh' : 'shh', 1.8) } if (!q.stopped && floor(t * 0.9) !== q._pt) { q._pt = floor(t * 0.9); this.who(who).play('point', 0.8) } this.person(g, who, t, { ...s, who: s.quip === who ? who : '' }, 1310, 850, 2.6, -1, { hold: q.stopped ? 'none' : s.holds[who] }); if (!q.stopped) { const p = 1 + 0.08 * sin(t * 9); g.save(); g.translate(1290, 236); g.scale(p, p); shape([[-46, -34], [46, -34], [46, 26], [10, 26], [-8, 52], [-10, 26], [-46, 26]], '#fff8e8', 3); word('!', 0, 14, 50, '#ff4a34'); g.restore() }
  }
  play_deal(g, t, s, q) {
    const { glow, word, disc } = brush(g); this.scenery(g, 7, t, 1150, 1.02); s.holds = { W: 'desk', Z: 'keys', A: 'wrench' }; const veto = this.since(q.badAt, t, 2.4); if (veto >= 0 && !q._veto) { q._veto = 1; this.who('A').feel('shame', 3); this.who('W').feel('panic', 2.4); this.who('Z').play('point', 2) } if (veto < 0) q._veto = 0
    this.person(g, 'W', t, { ...s, who: s.quip === 'W' ? 'W' : '' }, 1040, 790, 2.7, -1); desk(g, 850, 620, 440, 'URZĄD GMINY'); this.lamp(g, 1210, 606, 0.9, t); this.person(g, 'Z', t, { ...s, who: '', all: veto >= 0 }, 740, 860, 2.6, 1); this.person(g, 'A', t, { ...s, who: '' }, 1350, 870, 2.7, -1); if (veto >= 0) { g.save(); g.globalAlpha = min(1, (1 - veto) * 3); g.translate(1040, 250); g.rotate(-0.08); word('NIEEE!', 0, 0, 100, '#ff5a3c'); g.restore() }
  }
  play_ready(g, t, s, q) {
    const { word, glow } = brush(g); this.scenery(g, 8, t, 1150, 1.02, false); g.save(); g.translate(1060, 690); g.scale(1.3, 1.3); const o = { 0: { kind: 'compact', color: '#262a3a' }, 9: { kind: 'sedan', color: '#cfd6e2', police: true }, 10: { kind: 'coupe', color: '#f0b838', wing: true } }[q.id] || { color: '#262a3a' }; car(g, o); lettering(g, q.id === 9 ? 'POLICJA' : q.id === 10 ? 'WÓJT 01' : 'Ziomek E36', -4, -57, 20); g.restore(); for (let i = 0; i < 6; i++) { const u = (t * 0.7 + i / 6) % 1; g.globalAlpha = 0.4 * (1 - u); brush(g).disc(780 - u * 130, 680 - u * 60, 12 + u * 40, '#eef2fa', 0) } g.globalAlpha = 1; s.holds = { W: 'keys', S: 'none' }; if (q.began === t) this.who('W').feel('smirk', 9); this.person(g, 'W', t, { ...s, who: '' }, 780, 860, 2.6, 1); this.person(g, 'S', t, { ...s, who: '' }, 1370, 850, 2.3, -1)
  }
  play_prizes(g, t, s, q) {
    const { glow, word, rect, shape } = brush(g); this.scenery(g, 0, t, 1000, 1.05); const turn = (kind, x, y, z, on) => { glow(x, y - 60, 330 * z, 190 * z, on ? '#ffdf9a66' : '#6a7a9a30'); g.save(); g.translate(x, y); g.scale(z, z); if (on) { car(g, kind); lettering(g, kind.police ? 'POLICJA' : 'WÓJT 01', -4, kind.police ? -47 : -57, 22) } else { shape([[-218, 0], [-206, -78], [-140, -96], [-90, -142], [20, -146], [90, -98], [196, -84], [216, 0]], '#3a4260', 3); word('?', 0, -40, 80, '#8f9cc0') } g.restore() }
    turn({ kind: 'sedan', color: '#cfd6e2', police: true }, 1010, 470, 0.92, q.done >= 6); turn({ kind: 'coupe', color: '#f0b838', wing: true, lights: true }, 1080, 730, 1.22, q.done >= 9); if (q.done >= 9) this.contract(g, 1340, 360, 0.52, 0.07 + sin(t) * 0.02, 9)
  }
  play_credits(g, t, s, q) { if (t - q.began > 0.15) this.cheerAll({ turn: floor((t - q.began) / 4), sceneAt: q.began, crew: s.crew }, t); s.holds = HOLD[8]; this.group(g, t, { ...s, age: 5, who: '', shot: '', enter: false }, (x) => this.donuts(x, t)); this.confetti(g, t, 1) }
  play_result(g, t, s, q) {
    const n = s.chapter, { glow, disc, word } = brush(g); s.crew = { 0: 'ZSMAU', 1: 'SMU', 2: 'MZ', 3: 'AS', 4: 'UM', 5: 'PZ', 6: 'WZ', 7: 'WZ', 8: 'WZS' }[n].split(''); s.holds = { ...HOLD[n], ...(n === 4 ? { U: 'none' } : n > 5 ? { W: 'papers', Z: 'none' } : {}) }; this.scenery(g, n, t, 1150, 1.06); if (q.good) glow(1050, 430, 560, 460, '#ffdf8a55', 0.7 + 0.3 * sin(t * 3))
    if (t - q.began > 0.15 && q._cheer !== floor((t - q.began) / 3)) { q._cheer = floor((t - q.began) / 3); s.crew.forEach((id, i) => { const p = this.who(id); if (q.good) p.play(i % 2 && q._cheer ? 'laugh' : 'cheer', 2.6); else { p.feel(['shame', 'awkward', 'tired', 'anger'][(i + q._cheer) % 4], 3.2); p.play(['scratch', 'shrug', 'glance'][(i + q._cheer) % 3], 2) } }) }
    const c = s.crew.length, step = min(240, 620 / c); s.crew.forEach((id, i) => this.person(g, id, t, { ...s, who: s.quip === id ? id : '' }, 1050 + (i - (c - 1) / 2) * step, 840 + (i % 2) * 20, 2.6, i < c / 2 ? 1 : -1)); if (q.good) this.confetti(g, t, t - q.began); else for (let i = 0; i < 12; i++) { const u = (t * 0.25 + i / 12) % 1; g.globalAlpha = 0.24 * (1 - u); disc(760 + i * 56 + sin(t + i) * 20, 800 - u * 640, 40 + u * 80, '#3a3448', 0) } g.globalAlpha = 1
  }
}
const n9 = (s) => (s.chapter === 9 ? 'PO NAPISACH' : 'ROZDZIAŁ ' + (s.chapter + 1) + ' / 9')
