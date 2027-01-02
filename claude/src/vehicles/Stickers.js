// Plates and rear-window stickers. Everything is drawn here, no picture files.
import { PARTNERS, drawPartner } from './Partners.js'
export const PLATE = '#DRYFTEM'
export const STYLES = [
  ['', 'Srebro'],
  ['frame', 'Ramka'],
  ['race', 'Wyścig'],
  ['outline', 'Kontur'],
  ['tape', 'Taśma'],
  ['gold', 'Złoto'],
]
export const TEXTS = [
  ['Ekipa', ['ZIOMEK', 'SZERSZEŃ MAŃKA', 'JAPCZAN', 'SKRZATU', 'MACIEK', 'ZUZMAT', 'KiPoL', 'WÓJT 01', 'DRIFT TAXI']],
  ['#DRYFTEM', ['#DRYFTEM', 'DRYFTEM 01', 'DRYFTEM 02', 'CCG', 'CLASSIC CUSTOMS']],
  ['Tor', ['ASPAL', 'TOMASZOWO', 'BETON 720 M', 'ZONA +500']],
  ['Partnerzy', PARTNERS],
  ['Hasła', ['BOKIEM!', 'BOKIEM DO CELU', 'PROSTO TO NUDA', 'KĄT NIE KŁAMIE', 'OPONY NA RATY', 'DYM TO NIE AWARIA', 'TYŁ MA PIERWSZEŃSTWO', 'KONTRA I GAZ', 'CHOINKA TEŻ LATA', 'JESZCZE JEDNO KÓŁKO']],
]
export const allTexts = TEXTS.flatMap(([, list]) => list)
// Partner marks keep their own drawing; only the colour can change.
export const fits = (text, style) => !PARTNERS.includes(text) || style === '' || style === 'gold'
export const isText = (v) => v === '' || allTexts.includes(v)
export const isStyle = (v) => STYLES.some(([k]) => k === v)

// What a car wears before its owner picks anything.
export const stockSticker = (m) =>
  m.police ? '' : m.taxi ? 'DRIFT TAXI' : m.turbo ? 'SZERSZEŃ MAŃKA' : m.golf ? 'JAPCZAN' : m.chameleon ? 'SKRZATU' : m.team ? 'DRYFTEM 0' + m.team
    : m.wagon ? 'ZUZMAT' : m.owner === 'Wójt' ? 'WÓJT 01' : String(m.owner || PLATE).toUpperCase()

export const W = 1024, H = 400

// Black plate, plain white letters, a thin raised rim.
export function drawPlate(g, w, h) {
  g.fillStyle = '#0b0c0e'; g.fillRect(0, 0, w, h)
  const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#2c2f34'); s.addColorStop(0.5, '#0b0c0e00')
  g.fillStyle = s; g.fillRect(0, 0, w, h)
  g.strokeStyle = '#4a4e55'; g.lineWidth = h * 0.03; g.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9)
  g.fillStyle = '#f4f6f8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold ${h * 0.68}px Arial`
  g.fillText(PLATE, w / 2, h * 0.54, w * 0.9)
}

const metal = (g, y0, y1, stops) => { const f = g.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => f.addColorStop(i / (stops.length - 1), c)); return f }
const SILVER = ['#ffffff', '#dfe6ee', '#aab4c0', '#f6f9fc', '#c5ced8']
const GOLD = ['#fff3c9', '#ffd878', '#c98f2c', '#ffe9a6', '#dba63f']

// Largest size that fits the width, with the letters spaced out by hand.
function letters(g, text, x, y, room, size, font, gap, paint) {
  let px = size
  const width = () => { g.font = font.replace('$', px); return [...text].reduce((a, c) => a + g.measureText(c).width, 0) + gap * px * (text.length - 1) }
  while (width() > room && px > 20) px -= 2
  const full = width(); let at = x - full / 2
  g.textAlign = 'left'; g.textBaseline = 'middle'
  for (const c of text) { paint(c, at, y); at += g.measureText(c).width + gap * px }
  return [full, px]
}

export function drawSticker(g, text, style = '') {
  g.clearRect(0, 0, W, H); if (!text) return
  g.save(); g.lineJoin = 'round'
  const cx = W / 2, cy = H / 2, glow = (c, r) => { g.shadowColor = c; g.shadowBlur = r }
  const fill = (c, x, y) => g.fillText(c, x, y)
  if (PARTNERS.includes(text)) {
    const gold = style === 'gold'
    glow(gold ? '#ffcf6866' : '#dce9ff66', 8); g.fillStyle = gold ? '#ffd26b' : '#eef3f8'; drawPartner(g, text, W, H)
  } else if (style === 'frame') {
    const f = metal(g, cy - 90, cy + 90, SILVER), probe = document.createElement('canvas').getContext('2d')
    const [full] = letters(probe, text, 0, 0, 820, 138, '900 $px Arial', 0.02, () => {})
    glow('#dce9ff88', 16); g.fillStyle = f; g.beginPath(); g.roundRect(cx - full / 2 - 44, cy - 90, full + 88, 180, 12); g.fill()
    g.shadowBlur = 0; g.globalCompositeOperation = 'destination-out'; letters(g, text, cx, cy + 6, 820, 138, '900 $px Arial', 0.02, fill)
  } else if (style === 'race') {
    glow('#dce9ff99', 16); g.fillStyle = metal(g, cy - 80, cy + 50, SILVER)
    const [full] = letters(g, text, cx, cy - 18, 980, 176, 'italic 900 $px Arial', -0.02, fill)
    g.beginPath(); g.moveTo(cx - full / 2 - 10, cy + 96); g.lineTo(cx + full / 2 - 30, cy + 74); g.lineTo(cx + full / 2 + 6, cy + 74); g.lineTo(cx - full / 2 + 60, cy + 108); g.closePath(); g.fill()
  } else if (style === 'outline') {
    glow('#cfe2ffcc', 10); g.strokeStyle = '#f2f7ff'; g.lineWidth = 6
    letters(g, text, cx, cy, 980, 165, '900 $px Arial', 0.05, (c, x, y) => g.strokeText(c, x, y))
  } else if (style === 'tape') {
    g.translate(cx, cy); g.rotate(-0.035); g.translate(-cx, -cy)
    g.fillStyle = '#e9edf2'; g.beginPath(); g.moveTo(30, cy - 72)
    for (let x = 30; x <= W - 30; x += 24) g.lineTo(x, cy - 72 + (x / 24 % 2 ? 3 : 0))
    for (let y = -72, i = 0; y <= 72; y += 18, i++) g.lineTo(W - 30 + (i % 2 ? 9 : 0), cy + y)
    for (let y = 72, i = 0; y >= -72; y -= 18, i++) g.lineTo(30 - (i % 2 ? 9 : 0), cy + y)
    g.fill(); g.fillStyle = '#121418'; letters(g, text, cx, cy + 5, 860, 118, '900 $px Arial', 0.03, fill)
  } else {
    const gold = style === 'gold'
    glow(gold ? '#ffcf6877' : '#dce9ff77', 12); g.fillStyle = metal(g, cy - 66, cy + 66, gold ? GOLD : SILVER)
    const [full] = letters(g, text, cx, cy, 980, 150, 'bold $px Arial', 0.09, fill)
    for (const d of [-1, 1]) g.fillRect(cx - full * 0.19, cy + d * 88 - 2, full * 0.38, 4)
  }
  g.restore()
}
