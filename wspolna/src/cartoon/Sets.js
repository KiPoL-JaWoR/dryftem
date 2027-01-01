// Places of "Ratujemy tor ASPAL". Every set is 2100 x 900 with the floor from
// about y = 620, painted once and then moved by the camera.
import { brush, tyre, stack, wrench, engine, pegboard, shelf, poster, bench, sign } from './Yard.js'
import { car, lettering } from './Car.js'
import { Random, TAU } from './Motion.js'
import { loop, shade } from './Figure.js'
const INK = '#120d1c', W = 2100, H = 900, { sin, cos, abs, floor } = Math

function floorOf(g, y, a, b, joint = 'rgba(8,4,16,.45)') {
  const { box, fade, line } = brush(g), r = new Random(31)
  box(0, y, W, H - y, fade(0, y, 0, H, a, b)); for (let i = 0; i < 650; i++) box(r.next() * W, y + r.next() * (H - y), 2 + r.next() * 16, 1.4, r.next() < 0.5 ? 'rgba(0,0,0,.16)' : 'rgba(255,248,235,.07)')
  for (let i = -8; i <= 8; i++) line([[W / 2 + i * 190, y], [W / 2 + i * 330, H]], joint, 2.2); for (const q of [0.14, 0.42]) line([[0, y + (H - y) * q], [W, y + (H - y) * q]], joint, 2)
}
function plant(g, x, y, s = 1) {
  const { rect, fade, shape } = brush(g)
  for (let i = 0; i < 13; i++) { const a = -2.8 + i * 0.205, l = (70 + (i * 37) % 40) * s; shape([[x, y - 40 * s], [x + cos(a) * l * 0.5 - 5, y - 48 * s + sin(a) * l * 0.75], [x + cos(a) * l, y - 40 * s + sin(a) * l * 0.62], [x + cos(a) * l * 0.5 + 6, y - 40 * s + sin(a) * l * 0.6]], i % 2 ? '#3f8a55' : '#2c6a48', 1) }
  rect(x - 24 * s, y - 42 * s, 48 * s, 42 * s, fade(x - 24 * s, 0, x + 24 * s, 0, '#c06a3e', '#7a3a28'), 1.6, 4); rect(x - 28 * s, y - 48 * s, 56 * s, 11 * s, '#cf7a48', 1.5, 3)
}
export function pane(g, x, y, w, h, broken = 0) {
  const { rect, fade, shape, line, box } = brush(g)
  rect(x, y, w, h, fade(x, y, x + w, y + h, '#ffffff', '#c3ccda'), 2.2, 4)
  for (const a of [0, 1]) { const px = x + 14 + a * (w / 2 - 5), pw = w / 2 - 23; rect(px, y + 14, pw, h - 28, fade(px, y, px + pw, y + h, '#bfe8f6', '#6fb0cf', '#4d87ab'), 1.4, 2); g.save(); g.beginPath(); g.rect(px, y + 14, pw, h - 28); g.clip(); g.globalAlpha = 0.5; g.fillStyle = '#fff'; g.fill(loop([[px + pw * 0.1, y + h * 0.5, 1], [px + pw * 0.75, y, 1], [px + pw, y, 1], [px + pw * 0.3, y + h * 0.62, 1]])); g.restore() }
  rect(x + w / 2 + 2, y + h * 0.46, 7, 30, '#8d97a8', 1.2, 3)
  if (broken) { const cx = x + w * 0.27, cy = y + h * 0.4; g.globalAlpha = broken; for (let i = 0; i < 11; i++) { const a = i * 0.571, l = 40 + (i * 53) % 90; line([[cx, cy], [cx + cos(a) * l * 0.5 + 6, cy + sin(a) * l * 0.5], [cx + cos(a) * l * 0.6, cy + sin(a) * l]], '#f4fcff', 2.4) } g.globalAlpha = 1 }
}
export function gearbox(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); const { shape, fade, disc, rect } = brush(g)
  shape([[-62, -38, 1], [-34, -30], [-10, -24], [34, -16], [70, -10], [70, 10], [34, 14], [-8, 26], [-34, 32], [-62, 38, 1]], fade(0, -38, 0, 38, '#c4ccd8', '#565e6e'), 1.8); for (let i = 0; i < 5; i++) shape([[-44 + i * 20, -27 + i * 3.4], [-39 + i * 20, -27 + i * 3.4], [-39 + i * 20, 27 - i * 3.4], [-44 + i * 20, 27 - i * 3.4]], 'rgba(30,34,48,.45)', 0)
  shape([[-24, 28], [28, 19], [26, 34], [-22, 40]], '#33394a', 1.4); disc(-60, 0, 12, '#2b2f3c', 1.4); rect(68, -6, 14, 12, '#8b95a6', 1.3); g.restore()
}
function town(g, y, far, near, lit, r) {
  const { box, shape } = brush(g)
  for (let x = -10; x < W; x += 74) { const h = r.between(70, 190); box(x, y - h, 68, h + 10, far); for (let a = 0; a < 4; a++) for (let b = 0; b < h / 24 - 1; b++) if (r.next() < 0.5) box(x + 8 + a * 15, y - h + 10 + b * 24, 9, 12, lit) }
  for (let x = -20; x < W; x += 24) { const h = r.between(26, 70); shape([[x - 19, y + 8], [x - 11, y - h * 0.6], [x, y - h], [x + 12, y - h * 0.6], [x + 19, y + 8]], near, 0) }
}
function windowsSite(g) {
  const { box, rect, fade, line, glow, shape, dark, word } = brush(g), r = new Random(3)
  box(0, 0, W, 620, fade(0, 0, 0, 560, '#5fa8d8', '#bfe0ea', '#ffe3b4')); for (let i = 0; i < 9; i++) { const x = i * 260, y = 90 + (i * 71) % 190; g.globalAlpha = 0.8; shape([[x - 90, y + 14], [x - 50, y - 12], [x, y - 26], [x + 50, y - 14], [x + 100, y + 12], [x, y + 20]], '#fff', 0) } g.globalAlpha = 1
  town(g, 560, '#9db7c4', '#5d8a68', '#dff2f7', r); glow(1500, 260, 700, 420, '#fff0c070')
  // The shell of the house: brick piers, concrete lintel, openings
  const brick = (x, y, w, h) => { box(x, y, w, h, '#a65a42'); for (let b = 0, j = 0; b < h; b += 22, j++) for (let a = -(j % 2) * 28; a < w; a += 56) { const q = Math.max(a, 0); if (q < w) box(x + q + 1, y + b + 1, Math.min(54 + Math.min(a, 0), w - q - 1), 20, ['#b9674a', '#a85a40', '#c4775a', '#9a4f3a'][floor(r.next() * 4)]) } }
  for (const [x, w] of [[0, 180], [560, 200], [1140, 200], [1720, 380]]) { brick(x, 90, w, 540); box(x, 90, 14, 540, 'rgba(40,10,20,.28)'); box(x + w - 10, 90, 10, 540, 'rgba(255,230,200,.22)') }
  brick(0, 500, W, 130); box(0, 40, W, 66, fade(0, 40, 0, 106, '#cfcabf', '#8b867e')); box(0, 0, W, 42, '#b9674a'); box(0, 492, W, 16, '#d8d2c4')
  for (const x of [180, 760]) { box(x, 106, 14, 386, '#f2ead0'); for (let i = 0; i < 9; i++) shape([[x + 4, 110 + i * 43], [x + 22, 116 + i * 43], [x + 20, 140 + i * 43], [x + 4, 146 + i * 43]], '#ffe9a8', 0.8) }
  pane(g, 202, 112, 340, 376); pane(g, 1345, 112, 368, 376)
  // Scaffolding, ladder, spare windows, foam, cement
  for (const x of [1180, 1420, 1690, 1960]) { rect(x, 0, 12, 640, fade(x, 0, x + 12, 0, '#e8edf4', '#7c8596'), 1.4) } for (const y of [70, 330]) { rect(1150, y, 850, 16, '#c9945a', 1.6); line([[1150, y - 60], [2000, y - 60]], '#aeb7c6', 7) } line([[1186, 330], [1426, 86]], '#aeb7c6', 6)
  floorOf(g, 630, '#a79f95', '#5a5360'); for (const [x, d] of [[830, 0], [866, 18], [904, 36]]) { g.save(); g.translate(x, 700); g.transform(1, 0, -0.12, 1, 0, 0); pane(g, 0, -300 + d, 210, 300 - d); g.restore() }
  for (let i = 0; i < 5; i++) { rect(620 + i * 32, 640 - (i % 2) * 6, 22, 66, fade(620 + i * 32, 0, 642 + i * 32, 0, '#ffd04a', '#c98a1c'), 1.5, 4); rect(627 + i * 32, 626 - (i % 2) * 6, 8, 16, '#2a2632', 1.2); word('PIANKA', 631 + i * 32, 676 - (i % 2) * 6, 6, '#7a1f1a') }
  rect(330, 640, 120, 70, '#d9d2c2', 1.8, 8); word('CEMENT', 390, 682, 20, '#5a4a44'); shape([[470, 640], [540, 640], [532, 712], [478, 712]], '#3a3f52', 1.8); dark(1050, 960, 1300, 200, 0.45)
}
function zuzmat(g) {
  const { box, rect, fade, line, glow, word, dark, disc } = brush(g), r = new Random(8)
  box(0, 0, W, 630, fade(0, 0, 0, 630, '#122c3c', '#1d5a62', '#17383f')); for (let x = 0; x < W; x += 70) { box(x, 0, 3, 630, 'rgba(0,0,0,.25)'); box(x + 3, 0, 1.4, 630, 'rgba(180,255,240,.1)') } box(0, 430, W, 10, '#76f0d2'); box(0, 440, W, 190, fade(0, 440, 0, 630, '#1a2c3c', '#0e1826'))
  // Neon name
  for (const [b, c, w] of [[34, '#38ffd8', 9], [10, '#b8fff0', 4]]) { g.save(); g.shadowColor = '#2affd0'; g.shadowBlur = b; g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.font = 'italic 900 118px Arial'; g.textAlign = 'center'; g.strokeText('ZUZMAT', 1010, 168); g.restore() } glow(1010, 130, 520, 240, '#2affd055'); word('SKRZYNIE AUTOMATYCZNE', 1010, 214, 27, '#ffcf6a')
  // Shelves of gearboxes
  for (const x of [60, 1560]) for (let j = 0; j < 4; j++) { rect(x - 8, 150 + j * 92, 440, 9, '#51607a', 1.5); for (let i = 0; i < 3; i++) gearbox(g, x + 74 + i * 142, 112 + j * 92, 0.86 + r.next() * 0.1); for (const a of [-10, 430]) box(x + a, 60, 8, 400, '#2b3548') }
  // Touring on the lift
  for (const x of [560, 950]) { rect(x, 210, 30, 424, fade(x, 0, x + 30, 0, '#ffd34d', '#b9781c'), 2); rect(x - 14, 610, 58, 24, '#2a3040', 1.8) } rect(540, 420, 470, 14, '#39445a', 1.8); g.save(); g.translate(770, 424); g.scale(0.92, 0.92); car(g, { kind: 'touring', color: '#a9b2c0' }); lettering(g, 'ZUZMAT', -10, -58, 22); g.restore(); gearbox(g, 770, 470, 1); line([[770, 500], [770, 630]], '#7c8798', 9); rect(730, 612, 80, 18, '#c23a30', 1.6)
  bench(g, 1090, 520, 400); rect(1170, 398, 142, 96, '#1b2230', 2.2, 6); rect(1179, 406, 124, 78, fade(0, 406, 0, 484, '#0e5a7c', '#0a2a48'), 1); word('✉ ASPAL', 1241, 452, 20, '#ffe08a'); rect(1230, 494, 22, 15, '#2a3040', 1.2)
  floorOf(g, 630, '#3d4c5c', '#121a28'); for (let i = 0; i < 5; i++) tyre(g, 210 + i * 66, 606, 32); glow(1010, 660, 700, 70, '#2affd030'); for (const x of [330, 1300, 1840]) { rect(x - 110, 8, 220, 9, '#e8fffa', 1.2, 4); glow(x, 16, 330, 230, '#9effe860') } dark(1050, 960, 1300, 220, 0.6)
}
function maniek(g) {
  const { box, rect, fade, line, glow, word, dark, disc, shape } = brush(g), r = new Random(15)
  box(0, 0, W, 630, fade(0, 0, 0, 630, '#7a4a2c', '#b5763c', '#6a3c2c')); for (let y = 0, j = 0; y < 440; y += 24, j++) for (let x = -(j % 2) * 30; x < W; x += 60) { g.globalAlpha = 0.28; box(x, y, 58, 22, ['#8a4a2c', '#d08a4a', '#5a2c24'][floor(r.next() * 3)]) } g.globalAlpha = 1
  box(0, 440, W, 190, fade(0, 440, 0, 630, '#ffcc4c', '#c98a24')); for (let x = -40; x < W; x += 80) shape([[x, 470, 1], [x + 36, 440, 1], [x + 72, 440, 1], [x + 36, 470, 1]], '#1c1722', 0); rect(560, 40, 640, 96, fade(0, 40, 0, 136, '#2a1a20', '#150e18'), 2.6, 10); word('HAMULCE U MAŃKA', 880, 88, 50, '#ffcf5a'); word('„NA OKO I NA SŁUCH”', 880, 122, 22, '#fff2d8')
  // A wall of discs and calipers
  for (let i = 0; i < 14; i++) { const x = 90 + (i % 7) * 74, y = 210 + floor(i / 7) * 110 + (i % 2) * 8; line([[x, y - 60], [x, y - 32]], '#3a2a2a', 3); disc(x, y, 34, fade(x - 34, y - 34, x + 34, y + 34, '#e4e9f1', '#6d7686')); g.strokeStyle = 'rgba(20,20,34,.35)'; g.lineWidth = 1.4; for (const q of [20, 25, 30]) { g.beginPath(); g.arc(x, y, q, 0, TAU); g.stroke() } disc(x, y, 13, '#3a3f4c', 1.3); disc(x, y, 5, '#c9d0da', 0.8) }
  pegboard(g, 1240, 150, 420, 230, 12); shelf(g, 1730, 160, 300, 4, 44); poster(g, 1060, 170, 130, 180, -0.04, 0); poster(g, 1080, 372, 0.1, 0.1, 0, 1)
  g.save(); g.translate(840, 640); g.scale(1.22, 1.22); car(g, { kind: 'compact', color: '#d8891c', wheel: '#e8d9a0' }); lettering(g, 'MANIEK', -4, -58, 21); g.restore(); rect(1010, 600, 70, 30, '#c23a30', 1.8)
  floorOf(g, 630, '#6a5a58', '#261c26'); stack(g, 1330, 640, 6, 46); stack(g, 1440, 640, 3, 46); for (let i = 0; i < 3; i++) tyre(g, 560 + i * 5, 690, 0.1); wrench(g, 640, 700, 120, 1.4); for (const x of [420, 1100, 1800]) { rect(x - 120, 6, 240, 10, '#fff6da', 1.3, 4); glow(x, 14, 420, 300, '#ffd9966a') } dark(1050, 960, 1300, 230, 0.55)
}
function bank(g) {
  const { box, rect, fade, line, glow, word, dark, disc, shape } = brush(g)
  box(0, 0, W, 630, fade(0, 0, 0, 630, '#0f3348', '#1f7a74', '#14504f')); for (let x = 0; x < W; x += 150) { rect(x + 8, 210, 134, 400, fade(x, 0, x + 150, 0, 'rgba(255,255,255,.05)', 'rgba(0,0,0,.12)'), 0.8, 6) }
  rect(340, 40, 1160, 122, fade(0, 40, 0, 162, '#101c30', '#070e1c'), 2.8, 12); g.save(); g.shadowColor = '#3affc8'; g.shadowBlur = 18; word('BANK  /  KREDYTY NA ZAKRĘCIE', 920, 122, 58, '#7ef4cc'); g.restore()
  // Rising and falling rates, a strongroom door, the queue ticket
  rect(560, 210, 470, 250, '#0b1524', 2.6, 8); for (let j = 0; j < 14; j++) { const h = 30 + 130 * abs(sin(j * 0.68 + 1)); rect(586 + j * 30, 440 - h, 20, h, fade(0, 440 - h, 0, 440, j % 3 ? '#7ef4cc' : '#ffcf6a', j % 3 ? '#1f8a78' : '#b56a1c'), 1) } line([[590, 400], [700, 320], [800, 360], [900, 270], [1010, 238]], '#ff5a4a', 5); word('RRSO  ???', 960, 238, 18, '#fff')
  disc(1330, 400, 150, fade(1200, 260, 1460, 540, '#e6ecf5', '#6f7a8c'), 3); disc(1330, 400, 122, fade(1200, 260, 1460, 540, '#9aa6b8', '#d9e0ea'), 2); for (let i = 0; i < 12; i++) disc(1330 + 136 * cos(i * TAU / 12), 400 + 136 * sin(i * TAU / 12), 6, '#454e5e', 1); g.strokeStyle = '#39424f'; g.lineWidth = 12; for (let i = 0; i < 3; i++) { const a = i * TAU / 6; g.beginPath(); g.moveTo(1330 - 66 * cos(a), 400 - 66 * sin(a)); g.lineTo(1330 + 66 * cos(a), 400 + 66 * sin(a)); g.stroke() } disc(1330, 400, 24, '#ffcf6a', 2)
  rect(110, 230, 210, 110, '#0b1524', 2.4, 8); word('A 046', 215, 300, 54, '#ff6a4a'); rect(1590, 214, 200, 250, '#f3ead2', 2.2); word('KREDYT', 1690, 262, 36, '#a3271f'); word('CZEKA', 1690, 300, 36, '#a3271f'); word('0% *', 1690, 366, 58, '#1c5a58'); word('* żartowaliśmy', 1690, 440, 17, '#5a4a44')
  floorOf(g, 630, '#5f8f92', '#17343f', 'rgba(6,24,34,.35)'); plant(g, 470, 660, 1.5); plant(g, 1530, 660, 1.5); plant(g, 1950, 660, 1.6)
  for (const x of [120, 230]) { rect(x, 530, 90, 26, '#c2442f', 1.8, 8); rect(x, 450, 90, 74, fade(0, 450, 0, 524, '#d95a40', '#94301f'), 1.8, 12); line([[x + 12, 556], [x + 6, 650]], '#c9d1dc', 6); line([[x + 78, 556], [x + 84, 650]], '#c9d1dc', 6) }
  for (const x of [300, 1000, 1700]) { rect(x - 140, 8, 280, 10, '#f0fffb', 1.2, 4); glow(x, 16, 420, 260, '#baffee60') } dark(1050, 960, 1300, 210, 0.5)
}
function office(g, dim) {
  const { box, rect, fade, line, glow, word, dark, disc, shape } = brush(g), r = new Random(6)
  box(0, 0, W, 420, fade(0, 0, 0, 420, '#d9b98c', '#c79a72')); for (let x = 0; x < W; x += 46) { g.globalAlpha = 0.22; box(x, 0, 20, 420, '#a8704e') } g.globalAlpha = 1
  box(0, 410, W, 220, fade(0, 410, 0, 630, '#8a4f34', '#532a26')); box(0, 402, W, 14, '#b8794a'); for (let x = 0; x < W; x += 118) { rect(x + 12, 436, 94, 170, fade(x, 0, x + 118, 0, '#7a4230', '#965a3c'), 1.4, 4) }
  // Plan of the roundabout, everyone's dream
  rect(690, 60, 480, 316, fade(0, 60, 0, 376, '#6a3f2a', '#44241c'), 3); rect(710, 80, 440, 276, '#efe6c6', 1.4); g.save(); g.beginPath(); g.rect(710, 80, 440, 276); g.clip(); for (let i = 0; i < 12; i++) { box(710 + i * 40, 80, 1, 276, '#d6caa0'); box(710, 80 + i * 28, 440, 1, '#d6caa0') } for (let a = 0; a < 5; a++) line([[930, 210], [930 + 260 * cos(a * TAU / 5 + 0.3), 210 + 190 * sin(a * TAU / 5 + 0.3)]], '#8d8f98', 30); for (let a = 0; a < 5; a++) line([[930 + 90 * cos(a * TAU / 5 + 0.3), 210 + 72 * sin(a * TAU / 5 + 0.3)], [930 + 250 * cos(a * TAU / 5 + 0.3), 210 + 180 * sin(a * TAU / 5 + 0.3)]], '#fff', 2); g.fillStyle = '#8d8f98'; g.beginPath(); g.ellipse(930, 210, 96, 78, 0, 0, TAU); g.fill(); g.fillStyle = '#6fa85c'; g.beginPath(); g.ellipse(930, 210, 56, 44, 0, 0, TAU); g.fill(); shape([[918, 214], [930, 166], [942, 214]], '#c98f5a', 1.2); g.restore(); word('RONDO  /  PLAN', 930, 340, 28, '#5a2c24')
  // Harvest diploma, clock, binders
  rect(420, 90, 214, 160, '#c8953e', 2.6); rect(434, 104, 186, 132, '#fff3d0', 1); word('DOŻYNKI', 527, 158, 32, '#7a2f1e'); word('ZA UDZIAŁ', 527, 200, 20, '#7a2f1e'); disc(600, 222, 12, '#c23a30', 1.2)
  disc(310, 150, 52, '#fff8e8', 3); for (let i = 0; i < 12; i++) disc(310 + 42 * cos(i * TAU / 12), 150 + 42 * sin(i * TAU / 12), 2.4, '#2a2028', 0); line([[310, 150], [310, 118]], '#2a2028', 5); line([[310, 150], [334, 162]], '#2a2028', 4)
  rect(60, 250, 200, 380, fade(60, 0, 260, 0, '#8a5236', '#5e3426'), 2.6); for (let j = 0; j < 4; j++) { rect(74, 264 + j * 90, 172, 80, '#2e1a1c', 1.4); for (let i = 0; i < 9; i++) { const c = r.pick(['#a8342c', '#2f5f8a', '#3b7a55', '#c9962c', '#4a4458']); rect(78 + i * 18.4, 274 + j * 90 + (i % 4 === 3 ? 6 : 0), 16, 68, fade(78 + i * 18.4, 0, 94 + i * 18.4, 0, shade(c, 0.2), shade(c, -0.3)), 1); rect(81 + i * 18.4, 286 + j * 90, 10, 18, '#f3ead2', 0.6) } }
  // Window with blinds
  rect(1270, 60, 420, 300, '#e9dcc0', 3); box(1286, 76, 388, 268, fade(0, 76, 0, 344, dim ? '#1a2048' : '#8fd0ea', dim ? '#3a2c58' : '#e9dcb0')); if (dim) for (let y = 76; y < 344; y += 17) rect(1286, y, 388, 15, fade(0, y, 0, y + 15, '#8a7a72', '#4d4048'), 0.7); else { for (let x = 1286; x < 1674; x += 40) shape([[x, 344], [x + 16, 290 - (x % 7) * 6], [x + 40, 344]], '#5d9a62', 0); for (let y = 76; y < 190; y += 13) rect(1286, y, 388, 10, '#fff6e2', 0.6) }
  plant(g, 1770, 636, 2); plant(g, 1190, 402, 0.7); rect(1880, 200, 160, 430, fade(1880, 0, 2040, 0, '#a8693c', '#7a4428'), 2.6); disc(1900, 430, 8, '#ffcf6a', 1.4); rect(1908, 250, 104, 42, '#ffe7a8', 1.4); word('WÓJT', 1960, 281, 28, '#5a2c24')
  floorOf(g, 630, '#a86a48', '#4a2824', 'rgba(50,16,16,.4)'); for (let i = 0; i < 26; i++) line([[i * 84, 630], [i * 84 + (i - 13) * 46, 900]], 'rgba(60,20,16,.35)', 1.6)
  if (dim) { g.fillStyle = 'rgba(14,8,40,.62)'; g.fillRect(0, 0, W, H); glow(1000, 480, 620, 380, '#ffb85a70') } else { glow(1480, 230, 640, 420, '#ffd98a2e'); dark(1050, 960, 1300, 200, 0.45) }
}
function track(g, night, logo) {
  const { box, rect, fade, line, glow, word, dark, disc, shape } = brush(g), r = new Random(19)
  box(0, 0, W, 560, night ? fade(0, 0, 0, 540, '#040818', '#101a40', '#28285a') : fade(0, 0, 0, 540, '#3f6fb0', '#8fb2d8', '#ffc890', '#ff9a6a')); if (night) for (let i = 0; i < 260; i++) { g.globalAlpha = r.between(0.2, 0.9); disc(r.next() * W, r.next() * 400, r.between(0.6, 1.7), '#fff', 0) } g.globalAlpha = 1
  if (night) { glow(1720, 110, 200, 200, '#dfe8ff70'); disc(1720, 110, 38, '#f2f4ff', 0) } else { glow(1500, 460, 620, 380, '#fff0b880'); disc(1500, 452, 46, '#fff6d8', 0) }
  for (const [c, h, n, y] of [[night ? '#141a3a' : '#7c8aa0', 110, 46, 500], [night ? '#0e1430' : '#4c6e62', 150, 60, 540], [night ? '#080d20' : '#2c5044', 190, 70, 590]]) for (let i = 0; i < n; i++) { const x = r.next() * W, q = h * r.between(0.6, 1.1), b = q * 0.2; shape([[x - b, y + 12, 1], [x - b * 0.4, y - q * 0.42], [x - b * 0.66, y - q * 0.42, 1], [x - b * 0.16, y - q * 0.76], [x, y - q, 1], [x + b * 0.16, y - q * 0.76], [x + b * 0.66, y - q * 0.42, 1], [x + b * 0.4, y - q * 0.42], [x + b, y + 12, 1]], c, 0) }
  // Fence, stand with people, light masts
  for (let x = 0; x < W; x += 60) box(x, 470, 5, 140, night ? '#2a3050' : '#8d97a8'); g.globalAlpha = 0.35; for (let i = -10; i < W / 14; i++) { line([[i * 14, 480], [i * 14 + 120, 600]], '#c9d3e2', 0.9); line([[i * 14 + 120, 480], [i * 14, 600]], '#c9d3e2', 0.9) } g.globalAlpha = 1
  for (let j = 0; j < 4; j++) { rect(1500 + j * 26, 548 - j * 38, 520 - j * 26, 42, fade(0, 548 - j * 38, 0, 590 - j * 38, '#7c8798', '#3f485a'), 1.4); if (!night) for (let i = 0; i < 15; i++) if (r.next() < 0.75) { const x = 1530 + j * 26 + i * 32, y = 540 - j * 38; shape([[x - 9, y + 10], [x - 9, y - 8], [x, y - 14], [x + 9, y - 8], [x + 9, y + 10]], r.pick(['#c23a30', '#2f6f9a', '#e2a52b', '#3b7a55', '#6a45a0', '#e9e2d2']), 1); disc(x, y - 21, 7.5, r.pick(['#e9a67c', '#f0b48c', '#c98a64']), 1) } }
  for (const x of [120, 1980]) { box(x, 60, 12, 560, night ? '#20264a' : '#5f697a'); for (let i = 0; i < 4; i++) rect(x - 46 + i * 28, 34, 24, 30, night ? '#fff4c8' : '#dfe6ef', 1.4); if (night) glow(x, 60, 420, 340, '#fff0b85a') }
  // The gate
  for (const x of [700, 1290]) { rect(x, 200, 52, 430, fade(x, 0, x + 52, 0, '#d8dee8', '#7a8496'), 2.6); for (let i = 0; i < 6; i++) box(x, 380 + i * 42, 52, 21, '#c5303a'); g.strokeStyle = INK; g.lineWidth = 2.6; g.strokeRect(x, 200, 52, 430) }
  rect(660, 120, 722, 130, fade(0, 120, 0, 250, '#262c44', '#0f1426'), 3, 12); g.strokeStyle = '#ffb347'; g.lineWidth = 3; g.strokeRect(672, 132, 698, 106); g.save(); if (night) { g.shadowColor = '#ffb347'; g.shadowBlur = 26 } word('TOR ASPAL', 1021, 206, 76, '#fff6e2'); g.restore(); word('TOMASZOWO   ·   #DRYFTEM', 1021, 230, 19, '#ffbd60')
  if (night) { glow(1021, 190, 460, 190, '#ffb34766'); for (const [x, d] of [[752, 1], [1290, -1]]) { g.save(); g.translate(x, 392); g.scale(d, 1); g.strokeStyle = '#aab4c6'; g.lineWidth = 6; g.strokeRect(0, 0, 262, 232); for (let i = 1; i < 9; i++) line([[i * 29, 0], [i * 29, 232]], '#7c879c', 4); line([[0, 232], [262, 0]], '#7c879c', 4); g.restore() } rect(1000, 500, 42, 40, '#e2a52b', 2.2, 6); g.strokeStyle = '#c9d1dc'; g.lineWidth = 6; g.beginPath(); g.arc(1021, 500, 15, Math.PI, 0); g.stroke() }
  floorOf(g, 612, night ? '#363c5c' : '#9d948e', night ? '#0c1022' : '#4d4656'); for (let i = 0; i < 26; i++) rect(i * 82, 596, 78, 30, i % 2 ? '#e8ebf1' : '#c5303a', 1.8)
  g.save(); g.translate(1050, 800); g.scale(1, 0.2); for (const q of [360, 376, 430, 448]) { g.strokeStyle = 'rgba(10,6,18,.4)'; g.lineWidth = 11; g.beginPath(); g.arc(0, 0, q, 0.2, 5.8); g.stroke() } g.restore(); for (const [x, n] of [[600, 3], [1420, 3], [1500, 2]]) stack(g, x, 640, n, 36); dark(1050, 980, 1300, 200, night ? 0.6 : 0.4)
}
export const SETS = { 1: windowsSite, 2: zuzmat, 3: maniek, 4: bank, 6: (g) => office(g, false), 7: (g) => office(g, true), 8: (g, logo) => track(g, false, logo), 9: (g, logo) => track(g, true, logo) }

// ---- Hand props and parts for the mini games ----
export function part(g, name, r) {
  const { disc, rect, fade, line, shape, word } = brush(g), steel = (k = r) => fade(-k, -k, k, k, '#f0f4fa', '#7b8597')
  const teeth = (R, n, c) => { g.fillStyle = INK; for (let i = 0; i < n; i++) { g.save(); g.rotate(i * TAU / n); g.fillRect(-R * 0.1, -R * 1.12, R * 0.2, R * 0.24); g.restore() } disc(0, 0, R, c, 1.8) }
  if (name === 'Konwerter') { disc(0, 0, r, fade(-r, -r, r, r, '#6fa5e0', '#23446e'), 2.2); disc(0, 0, r * 0.68, '#1c3354', 1.4); for (let i = 0; i < 14; i++) { g.save(); g.rotate(i * TAU / 14); shape([[0, -r * 0.62], [r * 0.12, -r * 0.42], [r * 0.03, -r * 0.24], [-r * 0.05, -r * 0.42]], '#9cc6ef', 0.8); g.restore() } disc(0, 0, r * 0.2, steel(r * 0.2), 1.4) } else if (name === 'Pompa oleju') { shape([[-r * 0.9, -r * 0.6], [0, -r], [r * 0.9, -r * 0.6], [r * 0.95, r * 0.5], [0, r * 0.95], [-r * 0.95, r * 0.5]], fade(0, -r, 0, r, '#d9a24a', '#7c4f1c'), 2.2); g.save(); g.translate(-r * 0.28, 0); g.scale(0.42, 0.42); teeth(r, 10, steel()); g.restore(); g.save(); g.translate(r * 0.4, 0); g.scale(0.34, 0.34); teeth(r, 8, steel()); g.restore() } else if (name === 'Kosz sprzęgieł') { disc(0, 0, r, fade(-r, -r, r, r, '#c9d1dc', '#4b5464'), 2.2); for (let i = 0; i < 4; i++) disc(0, 0, r * (0.86 - i * 0.15), i % 2 ? '#a8622c' : '#dfe5ee', 1.3); disc(0, 0, r * 0.24, '#20232e', 1.2) } else if (name === 'Przekładnia planetarna') { teeth(r, 18, steel()); disc(0, 0, r * 0.82, '#2a3040', 1.4); for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * TAU / 3); g.translate(0, -r * 0.5); g.scale(0.27, 0.27); teeth(r, 9, '#ffcf6a'); g.restore() } g.save(); g.scale(0.24, 0.24); teeth(r, 9, '#ff8a5a'); g.restore() } else if (name === 'Sterownik') { rect(-r, -r * 0.72, r * 2, r * 1.44, fade(0, -r, 0, r, '#2f9a68', '#0f4a38'), 2.2, 5); for (let i = 0; i < 3; i++) rect(-r * 0.8 + i * r * 0.56, -r * 0.42, r * 0.42, r * 0.5, '#15171f', 1); for (let i = 0; i < 9; i++) line([[-r * 0.8 + i * r * 0.2, r * 0.4], [-r * 0.8 + i * r * 0.2, r * 0.7]], '#ffcf6a', 2.6) } else { shape([[-r, -r * 0.5, 1], [r, -r * 0.5, 1], [r * 0.82, r * 0.55], [-r * 0.82, r * 0.55]], fade(0, -r * 0.5, 0, r * 0.6, '#8d97a8', '#343b4a'), 2.2); for (let i = 0; i < 6; i++) disc(-r * 0.84 + i * r * 0.336, -r * 0.4, 3, '#dfe5ee', 0.8); disc(0, r * 0.22, r * 0.14, '#e2a52b', 1.2) }
}
// What Ziomek finds in the lockers
export function find(g, text, s) {
  const { rect, shape, word, line, disc, fade } = brush(g); g.save(); g.scale(s, s)
  if (text.includes('Pieczątka')) { shape([[-16, 12, 1], [16, 12, 1], [16, 24, 1], [-16, 24, 1]], '#c23a30', 1.6); shape([[-8, 12], [-5, -8], [-11, -20], [0, -28], [11, -20], [5, -8], [8, 12]], fade(-10, 0, 10, 0, '#c98f5a', '#6b4327'), 1.6) } else if (text.includes('Klocki')) { for (const y of [-12, 10]) { rect(-20, y - 7, 40, 15, '#3f4452', 1.5, 4); rect(-16, y - 11, 32, 8, '#d8752c', 1.2, 2) } } else if (text.includes('Ręczny')) { line([[-16, 22], [-6, 6], [14, -22]], INK, 13); line([[-16, 22], [-6, 6], [14, -22]], '#8d97a8', 8); line([[4, -8], [16, -25]], '#1c1a22', 11); disc(17, -27, 4, '#c23a30', 1) } else if (text.includes('Alkomat')) { rect(-13, -24, 26, 48, '#2f6f9a', 1.8, 7); rect(-8, -16, 16, 14, '#c8f7b8', 1); word('ERR', 0, -6, 7, '#7a1f1a'); disc(0, 11, 5, '#ffcf6a', 1) } else { const gold = text.includes('Umowa'); rect(-19, -25, 38, 50, gold ? fade(0, -25, 0, 25, '#fff0b8', '#ffcf5a') : '#fff6df', 1.7); for (let i = 0; i < 5; i++) line([[-12, -4 + i * 5], [i % 2 ? 6 : 12, -4 + i * 5]], '#8b93a6', 1.5); word(gold ? 'ASPAL' : text.includes('Mandat') ? 'MANDAT' : text.includes('kebab') ? 'KEBAB' : 'RACH.', 0, -12, 8.4, '#5a2c24'); if (gold) disc(10, 18, 5, '#c23a30', 1) } g.restore()
}
export function desk(g, x, y, w, label, dark) {
  const { rect, fade, box, line, word } = brush(g)
  rect(x + 14, y, w - 28, 230, dark ? fade(0, y, 0, y + 230, '#14303c', '#0a1822') : fade(0, y, 0, y + 230, '#8a4f30', '#4d2820'), 2.4, 3); for (const a of [0.06, 0.53]) rect(x + w * a + 10, y + 34, w * 0.4 - 10, 170, dark ? '#1b4650' : '#7a4228', 1.6, 5); rect(x, y - 18, w, 24, dark ? fade(0, y - 18, 0, y + 6, '#8ff7dc', '#2f8f86') : fade(0, y - 18, 0, y + 6, '#d9985a', '#8a5030'), 2.4, 5)
  if (label) { rect(x + w / 2 - 130, y + 60, 260, 44, dark ? '#0b1524' : '#ffe7a8', 1.8, 4); word(label, x + w / 2, y + 91, 21, dark ? '#7ef4cc' : '#5a2c24') }
}
